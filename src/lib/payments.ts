import "server-only";

import { randomUUID } from "node:crypto";
import { prisma } from "./prisma";
import type { Prisma } from "../../generated/prisma/client";
import { getOrder, pushNotifications } from "./db";
import {
  discardPaymentProof,
  isPaymentProofMetadata,
  readPaymentProof,
  savePaymentProof,
  validatePaymentProofBuffer,
  type PaymentProofMetadata,
  type PaymentProofMimeType,
} from "./payment-proofs";
import {
  paymobBoolean,
  toPiasters,
  verifyPaymobTransactionHmac,
  type PaymobConfig,
} from "./paymob";
import type { Order, OrderStatus } from "./orderState";

export class PaymentServiceError extends Error {
  code: string;
  status: number;

  constructor(code: string, status = 409, message = code) {
    super(message);
    this.name = "PaymentServiceError";
    this.code = code;
    this.status = status;
  }
}

export type PaymentAttemptView = {
  id: string;
  provider: string;
  method: string;
  status: string;
  amount: number;
  providerReference: string | null;
  createdAt: string;
  proof?: {
    originalName: string;
    mimeType: PaymentProofMimeType;
    size: number;
  };
  customerReference?: string;
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function scalar(value: unknown): string {
  return value === null || value === undefined || typeof value === "object"
    ? ""
    : String(value);
}

function jsonObject(value: unknown): Prisma.JsonObject {
  const record = asRecord(value);
  return record as Prisma.JsonObject;
}

function jsonPrimitive(value: unknown): Prisma.JsonValue {
  if (value === null) return null;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  return null;
}

async function lockOrderById(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
  await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
}

async function lockOrderByNumber(tx: Prisma.TransactionClient, orderNumber: string): Promise<void> {
  await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "orderNumber" = ${orderNumber} FOR UPDATE`;
}

async function notifyOrder(orderNumber: string, status: OrderStatus): Promise<void> {
  try {
    const order = await getOrder(orderNumber);
    if (order) await pushNotifications(order, status);
  } catch (err) {
    // A notification outage must not roll back a verified payment.
    console.error("Payment notification failed:", err);
  }
}

export async function getPaymentAttempts(orderNumber: string): Promise<PaymentAttemptView[]> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: { id: true },
  });
  if (!order) return [];
  const payments = await prisma.payment.findMany({
    where: { orderId: order.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      provider: true,
      method: true,
      status: true,
      amount: true,
      providerReference: true,
      createdAt: true,
      metadata: true,
    },
  });
  return payments.map((payment) => {
    const metadata = asRecord(payment.metadata);
    const proof = isPaymentProofMetadata(metadata) ? metadata : null;
    const customerReference = scalar(metadata.customerReference);
    return {
      id: payment.id,
      provider: payment.provider,
      method: payment.method,
      status: payment.status,
      amount: Number(payment.amount),
      providerReference: payment.providerReference,
      createdAt: payment.createdAt.toISOString(),
      ...(proof
        ? {
            proof: {
              originalName: proof.originalName,
              mimeType: proof.mimeType,
              size: proof.size,
            },
          }
        : {}),
      ...(customerReference ? { customerReference } : {}),
    };
  });
}

export async function getPaymentProof(paymentId: string): Promise<{
  orderNumber: string;
  fileName: string;
  mimeType: PaymentProofMimeType;
} | null> {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: {
      provider: true,
      metadata: true,
      order: { select: { orderNumber: true } },
    },
  });
  if (!payment || payment.provider !== "MANUAL") return null;
  const metadata = asRecord(payment.metadata);
  if (
    !isPaymentProofMetadata(metadata) ||
    scalar(asRecord(metadata).orderNumber) !== payment.order.orderNumber
  ) return null;
  return {
    orderNumber: payment.order.orderNumber,
    fileName: metadata.fileName,
    mimeType: metadata.mimeType,
  };
}

export async function createPaymobPayment(
  orderNumber: string,
  intention: { paymobOrderId: string; intentionId: string }
): Promise<{ paymentId: string }> {
  if (!intention.paymobOrderId || !intention.intentionId) {
    throw new PaymentServiceError("INVALID_PAYMOB_INTENTION", 502);
  }
  const payment = await prisma.$transaction(async (tx) => {
    await lockOrderByNumber(tx, orderNumber);
    const order = await tx.order.findUnique({
      where: { orderNumber },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentStatus: true,
        paymentMethod: true,
        total: true,
        currency: true,
      },
    });
    if (!order) throw new PaymentServiceError("ORDER_NOT_FOUND", 404);
    if (order.paymentMethod !== "CARD" && order.paymentMethod !== "PAYMOB") {
      throw new PaymentServiceError("CARD_PAYMENT_NOT_SELECTED", 400);
    }
    if (order.status !== "PENDING_PAYMENT" || ["PAID", "REFUNDED"].includes(order.paymentStatus)) {
      throw new PaymentServiceError("ORDER_NOT_AWAITING_PAYMENT");
    }
    return tx.payment.create({
      data: {
        orderId: order.id,
        provider: "PAYMOB",
        method: "CARD",
        amount: order.total,
        status: "PENDING",
        providerReference: intention.paymobOrderId,
        idempotencyKey: `paymob-intention:${order.id}:${intention.paymobOrderId}`,
        metadata: {
          orderNumber: order.orderNumber,
          intentionId: intention.intentionId,
          paymobOrderId: intention.paymobOrderId,
          amountPiasters: toPiasters(order.total),
          currency: order.currency,
        } satisfies Prisma.JsonObject,
      },
      select: { id: true },
    });
  });
  return { paymentId: payment.id };
}

export async function createManualPaymentProof(
  orderNumber: string,
  file: File,
  customerReference = ""
): Promise<{ paymentId: string; status: "PENDING" }> {
  const existing = await prisma.order.findUnique({
    where: { orderNumber },
    select: {
      id: true,
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      total: true,
    },
  });
  if (!existing) throw new PaymentServiceError("ORDER_NOT_FOUND", 404);
  if (!["INSTAPAY", "VODAFONE_CASH"].includes(existing.paymentMethod)) {
    throw new PaymentServiceError("MANUAL_PAYMENT_NOT_SELECTED", 400);
  }
  if (existing.status !== "PENDING_PAYMENT" || ["PAID", "REFUNDED"].includes(existing.paymentStatus)) {
    throw new PaymentServiceError("ORDER_NOT_AWAITING_PAYMENT");
  }

  let proof: PaymentProofMetadata | null = null;
  try {
    proof = await savePaymentProof(file);
    const reference = customerReference.trim().slice(0, 100);
    const payment = await prisma.$transaction(async (tx) => {
      // Re-check after the file write so a concurrent approval cannot be
      // bypassed by an upload that started earlier.
      await lockOrderById(tx, existing.id);
      const order = await tx.order.findUnique({
        where: { id: existing.id },
        select: {
          status: true,
          paymentStatus: true,
          paymentMethod: true,
          total: true,
        },
      });
      if (!order || order.status !== "PENDING_PAYMENT" || ["PAID", "REFUNDED"].includes(order.paymentStatus)) {
        throw new PaymentServiceError("ORDER_NOT_AWAITING_PAYMENT");
      }
      if (!["INSTAPAY", "VODAFONE_CASH"].includes(order.paymentMethod)) {
        throw new PaymentServiceError("MANUAL_PAYMENT_NOT_SELECTED", 400);
      }
      // A new proof replaces an earlier pending attempt. The old private file
      // remains only in the payment history and is never publicly served.
      await tx.payment.updateMany({
        where: { orderId: existing.id, provider: "MANUAL", status: "PENDING" },
        data: { status: "FAILED" },
      });
      const attempt = randomUUID();
      return tx.payment.create({
        data: {
          orderId: existing.id,
          provider: "MANUAL",
          method: order.paymentMethod,
          amount: order.total,
          status: "PENDING",
          providerReference: `MANUAL-${attempt}`,
          idempotencyKey: `manual-proof:${existing.id}:${attempt}`,
          metadata: {
            ...proof,
            orderNumber,
            ...(reference ? { customerReference: reference } : {}),
          } satisfies Prisma.JsonObject,
        },
        select: { id: true, status: true },
      });
    });
    return { paymentId: payment.id, status: "PENDING" };
  } catch (err) {
    if (proof) await discardPaymentProof(proof.fileName);
    throw err;
  }
}

export async function confirmManualPayment(
  orderNumber: string,
  paymentId: string,
  adminId: string
): Promise<{ ok: true; order: Order; alreadyApproved: boolean }> {
  let resultingStatus: OrderStatus = "PAID";
  let alreadyApproved = false;
  try {
    await prisma.$transaction(async (tx) => {
      await lockOrderByNumber(tx, orderNumber);
      const order = await tx.order.findUnique({
        where: { orderNumber },
        select: {
          id: true,
          status: true,
          paymentStatus: true,
          paymentMethod: true,
          total: true,
        },
      });
      if (!order) throw new PaymentServiceError("ORDER_NOT_FOUND", 404);
      const payment = await tx.payment.findFirst({
        where: { id: paymentId, orderId: order.id },
        select: {
          id: true,
          provider: true,
          method: true,
          status: true,
          amount: true,
          metadata: true,
        },
      });
      if (!payment) throw new PaymentServiceError("PAYMENT_NOT_FOUND", 404);
      if (payment.provider !== "MANUAL" || payment.method !== order.paymentMethod) {
        throw new PaymentServiceError("INVALID_MANUAL_PAYMENT");
      }
      const proofMetadata = payment.metadata;
      if (!isPaymentProofMetadata(proofMetadata) || scalar(asRecord(proofMetadata).orderNumber) !== orderNumber) {
        throw new PaymentServiceError("PAYMENT_PROOF_REQUIRED");
      }
      try {
        const contents = await readPaymentProof(proofMetadata.fileName);
        if (
          contents.byteLength !== proofMetadata.size ||
          validatePaymentProofBuffer(contents, proofMetadata.mimeType) !== proofMetadata.mimeType
        ) {
          throw new PaymentServiceError("PAYMENT_PROOF_REQUIRED");
        }
      } catch (err) {
        if (err instanceof PaymentServiceError) throw err;
        throw new PaymentServiceError("PAYMENT_PROOF_REQUIRED");
      }
      if (toPiasters(payment.amount) !== toPiasters(order.total)) {
        throw new PaymentServiceError("PAYMENT_AMOUNT_MISMATCH");
      }
      if (payment.status === "PAID" && order.status === "PAID") {
        alreadyApproved = true;
        return;
      }
      if (payment.status !== "PENDING" || order.status !== "PENDING_PAYMENT") {
        throw new PaymentServiceError("PAYMENT_NOT_PENDING");
      }
      if (["PAID", "REFUNDED"].includes(order.paymentStatus)) {
        throw new PaymentServiceError("ORDER_PAYMENT_ALREADY_CLOSED");
      }

      const now = new Date();
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          metadata: {
            ...jsonObject(payment.metadata),
            confirmedBy: adminId,
            confirmedAt: now.toISOString(),
          } satisfies Prisma.JsonObject,
        },
      });
      await tx.payment.updateMany({
        where: {
          orderId: order.id,
          id: { not: payment.id },
          provider: "MANUAL",
          status: "PENDING",
        },
        data: { status: "FAILED" },
      });
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          paymentStatus: "PAID",
          updatedAt: now,
          statusHistory: {
            create: {
              oldStatus: order.status,
              newStatus: "PAID",
              changedById: adminId,
              note: "admin — تم مراجعة إيصال التحويل وتأكيد الدفع",
              createdAt: now,
            },
          },
        },
      });
    });
  } catch (err) {
    if (err instanceof PaymentServiceError) throw err;
    throw new PaymentServiceError("PAYMENT_UPDATE_FAILED", 500);
  }

  const order = await getOrder(orderNumber);
  if (!order) throw new PaymentServiceError("ORDER_NOT_FOUND", 404);
  resultingStatus = order.status;
  if (!alreadyApproved) await notifyOrder(orderNumber, resultingStatus);
  return { ok: true, order, alreadyApproved };
}

function sanitizePaymobCallback(obj: Record<string, unknown>): Prisma.JsonObject {
  const order = asRecord(obj.order);
  const source = asRecord(obj.source_data);
  const claims = asRecord(obj.payment_key_claims);
  // Do not persist billing/shipping data, gateway response data, full card
  // details, or the client secret. Only correlation/status fields are kept.
  return {
    id: jsonPrimitive(obj.id),
    success: jsonPrimitive(obj.success),
    pending: jsonPrimitive(obj.pending),
    amount_cents: jsonPrimitive(obj.amount_cents),
    currency: jsonPrimitive(obj.currency),
    integration_id: jsonPrimitive(obj.integration_id),
    created_at: jsonPrimitive(obj.created_at),
    error_occured: jsonPrimitive(obj.error_occured),
    order: {
      id: jsonPrimitive(order.id),
      merchant_order_id: jsonPrimitive(order.merchant_order_id),
    },
    source_data: {
      sub_type: jsonPrimitive(source.sub_type),
      type: jsonPrimitive(source.type),
    },
    payment_key_claims: {
      order_id: jsonPrimitive(claims.order_id),
      amount_cents: jsonPrimitive(claims.amount_cents),
      currency: jsonPrimitive(claims.currency),
      integration_id: jsonPrimitive(claims.integration_id),
    },
  } satisfies Prisma.JsonObject;
}

function isBooleanValue(value: unknown): boolean {
  return typeof value === "boolean" || value === "true" || value === "false";
}

export type PaymobWebhookResult = {
  status: number;
  body: Record<string, unknown>;
};

export async function processPaymobWebhook(
  body: unknown,
  suppliedHmac: string | null,
  config: PaymobConfig
): Promise<PaymobWebhookResult> {
  const envelope = asRecord(body);
  const obj = asRecord(envelope.obj);
  if (envelope.type !== "TRANSACTION" || Object.keys(obj).length === 0) {
    return { status: 400, body: { ok: false, error: "INVALID_CALLBACK" } };
  }
  if (!verifyPaymobTransactionHmac(obj, suppliedHmac, config.hmacSecret)) {
    return { status: 401, body: { ok: false, error: "INVALID_HMAC" } };
  }

  const transactionId = scalar(obj.id);
  const orderObject = asRecord(obj.order);
  const paymobOrderId = scalar(orderObject.id);
  const claims = asRecord(obj.payment_key_claims);
  const extras = asRecord(claims.extra);
  const merchantOrderId = scalar(orderObject.merchant_order_id) || scalar(extras.orderNumber);
  const claimsOrderNumber = scalar(extras.orderNumber);
  if (claimsOrderNumber && claimsOrderNumber !== merchantOrderId) {
    return { status: 409, body: { ok: false, error: "PAYMENT_REFERENCE_MISMATCH" } };
  }
  if (!transactionId || !paymobOrderId || !merchantOrderId) {
    return { status: 400, body: { ok: false, error: "INVALID_CALLBACK" } };
  }
  const requiredBooleanFields = [
    "success",
    "pending",
    "error_occured",
    "is_refunded",
    "is_voided",
    "is_auth",
    "is_capture",
  ] as const;
  if (requiredBooleanFields.some((field) => !isBooleanValue(obj[field]))) {
    // Missing status flags must not default to false: in particular, an
    // incomplete success payload must never mark an order paid.
    return { status: 400, body: { ok: false, error: "INVALID_CALLBACK" } };
  }

  try {
    let payment = await prisma.payment.findUnique({
      where: { providerReference: paymobOrderId },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            paymentStatus: true,
            paymentMethod: true,
            total: true,
            currency: true,
          },
        },
      },
    });

    // This fallback is only for an intentionally imported/legacy intention
    // whose provider reference was not saved. It still requires an exact
    // merchant reference and a signed Paymob order ID in payment metadata.
    if (!payment) {
      const legacyOrder = await prisma.order.findUnique({
        where: { orderNumber: merchantOrderId },
        include: { payments: true },
      });
      const candidate = legacyOrder?.payments.find((item) => {
        const metadata = asRecord(item.metadata);
        return (
          item.provider === "PAYMOB" &&
          (item.method === "CARD" || item.method === "PAYMOB") &&
          scalar(metadata.paymobOrderId) === paymobOrderId &&
          scalar(metadata.orderNumber) === merchantOrderId
        );
      });
      if (candidate && legacyOrder) {
        payment = await prisma.payment.findUnique({
          where: { id: candidate.id },
          include: {
            order: {
              select: {
                id: true,
                orderNumber: true,
                status: true,
                paymentStatus: true,
                paymentMethod: true,
                total: true,
                currency: true,
              },
            },
          },
        });
      }
    }
    if (!payment) return { status: 404, body: { ok: false, error: "PAYMENT_NOT_FOUND" } };

    const order = payment.order;
    const metadata = asRecord(payment.metadata);
    if (
      payment.provider !== "PAYMOB" ||
      (payment.method !== "CARD" && payment.method !== "PAYMOB") ||
      (order.paymentMethod !== "CARD" && order.paymentMethod !== "PAYMOB") ||
      order.orderNumber !== merchantOrderId ||
      scalar(metadata.orderNumber) !== merchantOrderId ||
      scalar(metadata.paymobOrderId) !== paymobOrderId
    ) {
      return { status: 409, body: { ok: false, error: "PAYMENT_REFERENCE_MISMATCH" } };
    }
    if (
      Number(obj.integration_id) !== config.cardIntegrationId ||
      (claims.integration_id !== undefined && Number(claims.integration_id) !== config.cardIntegrationId)
    ) {
      return { status: 409, body: { ok: false, error: "PAYMENT_INTEGRATION_MISMATCH" } };
    }
    if (claims.order_id !== undefined && scalar(claims.order_id) !== paymobOrderId) {
      return { status: 409, body: { ok: false, error: "PAYMENT_REFERENCE_MISMATCH" } };
    }
    const expectedPiasters = toPiasters(order.total);
    if (
      Number(obj.amount_cents) !== expectedPiasters ||
      toPiasters(payment.amount) !== expectedPiasters ||
      scalar(obj.currency) !== order.currency ||
      (claims.amount_cents !== undefined && Number(claims.amount_cents) !== expectedPiasters) ||
      (claims.currency !== undefined && scalar(claims.currency) !== order.currency) ||
      (orderObject.amount_cents !== undefined && Number(orderObject.amount_cents) !== expectedPiasters)
    ) {
      return { status: 409, body: { ok: false, error: "PAYMENT_AMOUNT_OR_CURRENCY_MISMATCH" } };
    }

    const success = paymobBoolean(obj.success);
    const pending = paymobBoolean(obj.pending);
    const errorOccurred = paymobBoolean(obj.error_occured);
    const refunded = paymobBoolean(obj.is_refunded);
    const voided = paymobBoolean(obj.is_voided);
    const authorizationOnly = paymobBoolean(obj.is_auth) && !paymobBoolean(obj.is_capture);
    const shouldMarkPaid = success && !pending && !errorOccurred && !refunded && !voided && !authorizationOnly;
    const shouldMarkFailed = !pending && (!success || errorOccurred);
    const shouldHandleRefund = refunded || voided;

    let duplicate = false;
    let shouldNotifyPaid = false;
    let reconciliationRequired = false;
    await prisma.$transaction(async (tx) => {
      await lockOrderById(tx, order.id);
      const currentOrder = await tx.order.findUnique({
        where: { id: order.id },
        select: { id: true, status: true, paymentStatus: true },
      });
      const currentPayment = await tx.payment.findUnique({
        where: { id: payment.id },
        select: { id: true, status: true, metadata: true },
      });
      if (!currentOrder || !currentPayment) {
        throw new PaymentServiceError("PAYMENT_NOT_FOUND", 404);
      }

      const inserted = await tx.paymentWebhookEvent.createMany({
        data: {
          provider: "PAYMOB",
          providerEventId: transactionId,
          eventType: "TRANSACTION",
          payload: sanitizePaymobCallback(obj),
          paymentId: currentPayment.id,
        },
        skipDuplicates: true,
      });
      if (inserted.count === 0) {
        duplicate = true;
        return;
      }

      const now = new Date();
      // The payment ledger and the order state are related but not identical.
      // Record a verified successful attempt even if the order was cancelled
      // or already paid by another attempt; flag that case for reconciliation
      // instead of reopening the order or losing the money trail.
      const orderCanBePaid =
        currentOrder.status === "PENDING_PAYMENT" &&
        (currentOrder.paymentStatus === "PENDING" || currentOrder.paymentStatus === "FAILED");
      const canRecordPaid = currentPayment.status === "PENDING" || currentPayment.status === "FAILED";

      if (shouldMarkPaid && canRecordPaid) {
        reconciliationRequired = !orderCanBePaid;
        await tx.payment.update({
          where: { id: currentPayment.id },
          data: {
            status: "PAID",
            providerReference: paymobOrderId,
            metadata: {
              ...jsonObject(currentPayment.metadata),
              transactionId,
              paidAt: now.toISOString(),
              ...(reconciliationRequired
                ? {
                    reconciliationRequired: true,
                    orderStatusAtCallback: currentOrder.status,
                    orderPaymentStatusAtCallback: currentOrder.paymentStatus,
                  }
                : {}),
            } satisfies Prisma.JsonObject,
          },
        });
        if (orderCanBePaid) {
          await tx.order.update({
            where: { id: currentOrder.id },
            data: {
              status: "PAID",
              paymentStatus: "PAID",
              updatedAt: now,
              statusHistory: {
                create: {
                  oldStatus: currentOrder.status,
                  newStatus: "PAID",
                  note: "paymob — تم تأكيد الدفع عبر callback موقّع",
                  createdAt: now,
                },
              },
            },
          });
          shouldNotifyPaid = true;
        }
      } else if (
        shouldHandleRefund &&
        (currentPayment.status === "PAID" || currentPayment.status === "PARTIALLY_REFUNDED")
      ) {
        const refundedAmount = Number(obj.refunded_amount_cents);
        const partial = Number.isFinite(refundedAmount) && refundedAmount > 0 && refundedAmount < expectedPiasters;
        const refundStatus = partial ? "PARTIALLY_REFUNDED" : "REFUNDED";
        const otherPaidPayment = await tx.payment.findFirst({
          where: {
            orderId: currentOrder.id,
            id: { not: currentPayment.id },
            status: { in: ["PAID", "PARTIALLY_REFUNDED"] },
          },
          select: { id: true },
        });
        reconciliationRequired = Boolean(otherPaidPayment);
        await tx.payment.update({
          where: { id: currentPayment.id },
          data: {
            status: refundStatus,
            metadata: {
              ...jsonObject(currentPayment.metadata),
              transactionId,
              ...(reconciliationRequired ? { reconciliationRequired: true } : {}),
            } satisfies Prisma.JsonObject,
          },
        });
        if (!otherPaidPayment) {
          await tx.order.update({
            where: { id: currentOrder.id },
            data: { paymentStatus: refundStatus, updatedAt: now },
          });
        }
      } else if (shouldMarkFailed && currentPayment.status === "PENDING") {
        await tx.payment.update({
          where: { id: currentPayment.id },
          data: {
            status: "FAILED",
            metadata: { ...jsonObject(currentPayment.metadata), transactionId } satisfies Prisma.JsonObject,
          },
        });
        if (orderCanBePaid) {
          await tx.order.update({
            where: { id: currentOrder.id },
            data: { paymentStatus: "FAILED", updatedAt: now },
          });
        }
      }

      const event = await tx.paymentWebhookEvent.findUnique({
        where: { provider_providerEventId: { provider: "PAYMOB", providerEventId: transactionId } },
        select: { id: true },
      });
      if (event) {
        await tx.paymentWebhookEvent.update({
          where: { id: event.id },
          data: { processedAt: now, processingError: null },
        });
      }
    });

    if (duplicate) return { status: 200, body: { ok: true, duplicate: true } };
    if (shouldNotifyPaid) await notifyOrder(order.orderNumber, "PAID");
    if (reconciliationRequired) {
      console.warn(`Paymob payment ${payment.id} requires order reconciliation`);
    }
    return {
      status: 200,
      body: {
        ok: true,
        duplicate: false,
        ...(reconciliationRequired ? { reconciliationRequired: true } : {}),
      },
    };
  } catch (err) {
    if (err instanceof PaymentServiceError) {
      return { status: err.status, body: { ok: false, error: err.code } };
    }
    console.error("Paymob webhook processing failed:", err);
    return { status: 500, body: { ok: false, error: "PAYMENT_UPDATE_FAILED" } };
  }
}
