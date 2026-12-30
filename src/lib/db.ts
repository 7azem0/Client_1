import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { prisma } from "./prisma";
import type { Prisma } from "../../generated/prisma/client";
import { products as seedProducts, type Product } from "./products";
import {
  statusMessage,
  type Action,
  type Notification,
  type Order,
  type OrderStatus,
} from "./orderState";
import { sendNotificationEmail } from "./mailer";
import {
  groupStockSelections,
  normalizeStockOption,
  resolveStockVariant,
} from "./stock-core";

/* Re-export shared state machine for server-side callers */
export {
  ACTION_LABELS,
  STATUS_AR,
  allowedActions,
  TRANSITIONS,
} from "./orderState";
export type { Action, Notification, Order, OrderStatus, TimelineEntry, OrderItem } from "./orderState";

const DATA_DIR = path.join(process.cwd(), "data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const NOTIFS_FILE = path.join(DATA_DIR, "notifications.json");

/* --------------------------- Helpers ---------------------------- */

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf8");
}

function uid(): string {
  return crypto.randomUUID();
}

/* --------------------------- Products --------------------------- */
/* JSON catalog helpers remain as a compatibility cache (sitemap,
 * catalog fallback, seed). Live inventory lives in PostgreSQL. */

export async function getProducts(): Promise<Product[]> {
  // Reads must never write to the serverless filesystem. The seed is a safe
  // fallback when the optional JSON compatibility cache is unavailable.
  return readJson<Product[]>(PRODUCTS_FILE, seedProducts);
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  const list = await getProducts();
  return list.find((p) => p.slug === slug);
}

export async function getFeatured(): Promise<Product[]> {
  const list = await getProducts();
  return list.filter((p) => p.featured);
}

/** Overwrites the JSON compatibility catalog (cache refresh). */
export async function writeProducts(list: Product[]): Promise<void> {
  await writeJson(PRODUCTS_FILE, list);
}

export async function updateProduct(
  id: string,
  patch: Partial<Pick<Product, "stock" | "price" | "featured" | "compareAtPrice" | "wholesalePrice">>
): Promise<Product | null> {
  const list = await getProducts();
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  list[idx] = { ...list[idx], ...patch };
  await writeJson(PRODUCTS_FILE, list);
  return list[idx];
}

/* ----------------------------- Orders ---------------------------
 * Orders are stored in PostgreSQL. The storefront's Order shape
 * (src/lib/orderState.ts) is mapped at this seam so every caller —
 * admin pages, APIs, tracking, pay — keeps working unchanged.
 * data/orders.json is legacy: read it via getLegacyJsonOrders() only
 * for the one-shot import (npm run db:orders-import).
 */

const PAYMENT_METHOD_TO_PG: Record<string, "CASH_ON_DELIVERY" | "VODAFONE_CASH" | "INSTAPAY" | "CARD"> = {
  cod: "CASH_ON_DELIVERY",
  vodafone: "VODAFONE_CASH",
  instapay: "INSTAPAY",
  card: "CARD",
  paymob: "CARD",
};

const PAYMENT_METHOD_TO_JSON: Record<string, string> = {
  CASH_ON_DELIVERY: "cod",
  VODAFONE_CASH: "vodafone",
  INSTAPAY: "instapay",
  CARD: "card",
  PAYMOB: "card",
  FAWRY: "cod",
  MANUAL: "cod",
};

function toPgPaymentMethod(payment: string): "CASH_ON_DELIVERY" | "VODAFONE_CASH" | "INSTAPAY" | "CARD" {
  return PAYMENT_METHOD_TO_PG[payment] ?? "CASH_ON_DELIVERY";
}

/** Initial payment status when an order is first persisted. */
function initialPaymentStatus(order: Order): "PENDING" | "PAID" | "REFUNDED" {
  if (order.status === "REFUNDED") return "REFUNDED";
  if (order.paymentRef || order.status === "PAID" || order.status === "DELIVERED") return "PAID";
  return "PENDING";
}

/**
 * Payment status on a status transition. Never regresses: a prepaid order
 * that moves PAID → PACKED keeps paymentStatus PAID; COD is collected on
 * DELIVERY.
 */
function paymentStatusOnTransition(
  current: "PENDING" | "PAID" | "FAILED" | "PARTIALLY_REFUNDED" | "REFUNDED",
  next: OrderStatus
): "PENDING" | "PAID" | "FAILED" | "PARTIALLY_REFUNDED" | "REFUNDED" {
  if (next === "PAID" || next === "DELIVERED") return "PAID";
  if (next === "REFUNDED") return "REFUNDED";
  return current;
}

/** PG enum includes NEW (unused by the app) — map it defensively. */
function fromPgStatus(status: "NEW" | OrderStatus): OrderStatus {
  return status === "NEW" ? "PENDING_CONFIRMATION" : status;
}

/** statusHistory.note stores `${by} — ${note}` so timeline.by round-trips. */
function encodeHistoryNote(by: string, note?: string): string {
  return note ? `${by} — ${note}` : by;
}

function decodeHistoryNote(stored: string | null | undefined): { by: string; note?: string } {
  if (!stored) return { by: "system" };
  const sep = stored.indexOf(" — ");
  if (sep < 0) return { by: stored };
  const by = stored.slice(0, sep);
  const note = stored.slice(sep + 3);
  return note ? { by, note } : { by };
}

const orderInclude = {
  items: { include: { product: true } },
  statusHistory: { orderBy: { createdAt: "asc" as const } },
  payments: { orderBy: { createdAt: "asc" as const } },
};

type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

function rowToOrder(row: OrderRow): Order {
  const createdAt = row.createdAt.toISOString();
  const status = fromPgStatus(row.status);
  const lastPayment = row.payments.length > 0 ? row.payments[row.payments.length - 1] : null;
  const paymentRef = lastPayment?.providerReference ?? undefined;

  let timeline = row.statusHistory.map((entry) => {
    const { by, note } = decodeHistoryNote(entry.note);
    return {
      status: fromPgStatus(entry.newStatus),
      at: entry.createdAt.toISOString(),
      by,
      ...(note ? { note } : {}),
    };
  });
  if (timeline.length === 0) {
    timeline = [{ status, at: createdAt, by: "system" }];
  }

  return {
    orderNumber: row.orderNumber,
    customer: {
      name: row.customerName,
      phone: row.customerPhone,
      ...(row.customerEmail ? { email: row.customerEmail } : {}),
      governorate: row.governorate,
      address: row.street,
      ...(row.deliveryNotes ? { notes: row.deliveryNotes } : {}),
      payment: PAYMENT_METHOD_TO_JSON[row.paymentMethod] ?? "cod",
    },
    items: row.items.map((item) => ({
      slug: item.product?.slug ?? "",
      name: item.productName,
      price: Number(item.unitPrice),
      qty: item.quantity,
      size: item.size,
      color: item.color,
    })),
    subtotal: Number(row.subtotal),
    shipping: Number(row.shippingFee),
    total: Number(row.total),
    currency: row.currency,
    status,
    createdAt,
    updatedAt: row.updatedAt.toISOString(),
    timeline,
    ...(paymentRef ? { paymentRef } : {}),
  };
}

export async function getOrders(): Promise<Order[]> {
  const rows = await prisma.order.findMany({
    include: orderInclude,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(rowToOrder);
}

export async function getOrder(orderNumber: string): Promise<Order | undefined> {
  const row = await prisma.order.findUnique({
    where: { orderNumber },
    include: orderInclude,
  });
  return row ? rowToOrder(row) : undefined;
}

/** Legacy JSON orders (pre-PostgreSQL). Only for scripts/import-orders.ts. */
export async function getLegacyJsonOrders(): Promise<Order[]> {
  const raw = await readJson<Array<Partial<Order> & { orderNumber: string }>>(
    ORDERS_FILE,
    []
  );
  return raw
    .map(normalizeOrder)
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export class CheckoutStockError extends Error {
  slug: string;
  available: number;

  constructor(slug: string, available: number, productName = slug) {
    super(`Insufficient stock for ${productName}`);
    this.name = "CheckoutStockError";
    this.slug = slug;
    this.available = available;
  }
}

export type SaveOrderOptions = {
  /** Checkout only: create the order and deduct stock in one transaction. */
  deductStock?: boolean;
  /** Hashed random capability; only checkout/recovery should supply this. */
  accessToken?: { hash: string; expiresAt: Date };
};

export async function saveOrder(
  order: Order,
  userId: string | null = null,
  options: SaveOrderOptions = {}
): Promise<void> {
  const slugs = [...new Set(order.items.map((item) => item.slug).filter(Boolean))];
  const history =
    order.timeline && order.timeline.length > 0
      ? order.timeline
      : [{ status: order.status, at: order.createdAt, by: "system" }];

  await prisma.$transaction(async (tx) => {
    // Read the catalog and write the order in the same transaction. In
    // particular, do not resolve variant IDs before stock is locked/updated.
    const products = slugs.length
      ? await tx.product.findMany({
          where: { slug: { in: slugs } },
          select: {
            id: true,
            slug: true,
            name: true,
            visibility: true,
            variants: {
              select: { id: true, size: true, color: true, stock: true, isActive: true },
            },
          },
        })
      : [];
    const bySlug = new Map(products.map((product) => [product.slug, product]));

    if (options.deductStock) {
      for (const item of groupStockSelections(order.items)) {
        if (!Number.isInteger(item.qty) || item.qty < 1) {
          throw new CheckoutStockError(item.slug, 0);
        }
        const product = bySlug.get(item.slug);
        if (!product || product.visibility !== "ACTIVE") {
          throw new CheckoutStockError(item.slug, 0);
        }
        const variant = resolveStockVariant(product.variants, item);
        if (!variant) throw new CheckoutStockError(item.slug, 0, product.name);
        if (variant.stock < item.qty) {
          throw new CheckoutStockError(item.slug, variant.stock, product.name);
        }
        // Conditional decrement closes the read/update race between two
        // checkouts; the transaction rolls back the order and all movements
        // if any line cannot be fulfilled.
        const updated = await tx.productVariant.updateMany({
          where: { id: variant.id, stock: { gte: item.qty } },
          data: { stock: { decrement: item.qty } },
        });
        if (updated.count !== 1) {
          throw new CheckoutStockError(item.slug, 0, product.name);
        }
        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            type: "SALE",
            quantity: -item.qty,
            reason: "checkout",
            reference: order.orderNumber,
          },
        });
      }
    }

    await tx.order.create({
      data: {
        orderNumber: order.orderNumber,
        userId,
        status: order.status,
        paymentStatus: initialPaymentStatus(order),
        customerName: order.customer.name,
        customerPhone: order.customer.phone,
        customerEmail: order.customer.email || null,
        governorate: order.customer.governorate,
        street: order.customer.address,
        deliveryNotes: order.customer.notes?.trim() || null,
        paymentMethod: toPgPaymentMethod(order.customer.payment),
        subtotal: order.subtotal,
        shippingFee: order.shipping,
        discount: 0,
        total: order.total,
        currency: order.currency || "EGP",
        accessTokenHash: options.accessToken?.hash ?? null,
        accessTokenExpiresAt: options.accessToken?.expiresAt ?? null,
        createdAt: new Date(order.createdAt),
        updatedAt: new Date(order.updatedAt),
        items: {
          create: order.items.map((item) => {
            const product = bySlug.get(item.slug);
            const size = normalizeStockOption(item.size);
            const color = normalizeStockOption(item.color);
            const variant = product
              ? resolveStockVariant(product.variants, { size, color })
              : undefined;
            return {
              ...(product ? { productId: product.id } : {}),
              ...(variant ? { variantId: variant.id } : {}),
              productName: item.name,
              size,
              color,
              unitPrice: item.price,
              quantity: item.qty,
              lineTotal: item.price * item.qty,
            };
          }),
        },
        statusHistory: {
          create: history.map((entry, idx) => ({
            ...(idx > 0 ? { oldStatus: history[idx - 1].status } : {}),
            newStatus: entry.status,
            note: encodeHistoryNote(entry.by, entry.note),
            createdAt: new Date(entry.at),
          })),
        },
        ...(order.paymentRef
          ? {
              payments: {
                create: [
                  {
                    provider: "MANUAL",
                    method: toPgPaymentMethod(order.customer.payment),
                    amount: order.total,
                    status: initialPaymentStatus(order) === "PAID" ? "PAID" : "PENDING",
                    providerReference: order.paymentRef,
                  },
                ],
              },
            }
          : {}),
      },
    });
  });

  if (options.deductStock) {
    try {
      const { syncCatalogCache } = await import("./sync-catalog-cache");
      await syncCatalogCache();
    } catch (err) {
      console.error("syncCatalogCache failed after checkout:", err);
    }
  }
}

/* ---------------- Checkout catalog + stock (PostgreSQL) ---------- */

export type CheckoutCatalogItem = {
  id: string;
  slug: string;
  name: string;
  price: number;
  stock: number; // total across active variants
  variants: Array<{ id: string; size: string | null; color: string | null; stock: number }>;
};

/** Live catalog for checkout validation: ACTIVE products with variant stock. */
export async function getCheckoutCatalog(
  slugs: string[]
): Promise<Map<string, CheckoutCatalogItem>> {
  const unique = [...new Set(slugs.filter(Boolean))];
  const result = new Map<string, CheckoutCatalogItem>();
  if (unique.length === 0) return result;
  const products = await prisma.product.findMany({
    where: { slug: { in: unique }, visibility: "ACTIVE" },
    select: {
      id: true,
      slug: true,
      name: true,
      price: true,
      variants: {
        where: { isActive: true },
        select: { id: true, size: true, color: true, stock: true },
      },
    },
  });
  for (const p of products) {
    result.set(p.slug, {
      id: p.id,
      slug: p.slug,
      name: p.name,
      price: Number(p.price),
      stock: p.variants.reduce((s, v) => s + v.stock, 0),
      variants: p.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, stock: v.stock })),
    });
  }
  return result;
}

/**
 * Standalone stock adjustment for non-checkout callers. Checkout should use
 * saveOrder(..., { deductStock: true }) so the order and stock commit together.
 * Conditional updates make this helper safe under concurrent adjustments too.
 */
export async function deductStock(
  items: Array<{ slug: string; size?: string | null; color?: string | null; qty: number }>
): Promise<void> {
  const grouped = groupStockSelections(items);
  if (grouped.length === 0) return;

  await prisma.$transaction(async (tx) => {
    for (const item of grouped) {
      if (!Number.isInteger(item.qty) || item.qty < 1) {
        throw new CheckoutStockError(item.slug, 0);
      }
      const product = await tx.product.findUnique({
        where: { slug: item.slug },
        select: {
          name: true,
          visibility: true,
          variants: {
            where: { isActive: true },
            select: { id: true, size: true, color: true, stock: true },
          },
        },
      });
      if (!product || product.visibility !== "ACTIVE") {
        throw new CheckoutStockError(item.slug, 0);
      }
      const variant = resolveStockVariant(product.variants, item);
      if (!variant || variant.stock < item.qty) {
        throw new CheckoutStockError(item.slug, variant?.stock ?? 0, product.name);
      }
      const updated = await tx.productVariant.updateMany({
        where: { id: variant.id, stock: { gte: item.qty } },
        data: { stock: { decrement: item.qty } },
      });
      if (updated.count !== 1) throw new CheckoutStockError(item.slug, 0, product.name);
      await tx.inventoryMovement.create({
        data: {
          variantId: variant.id,
          type: "SALE",
          quantity: -item.qty,
          reason: "stock-adjustment",
          reference: item.slug,
        },
      });
    }
  });

  try {
    const { syncCatalogCache } = await import("./sync-catalog-cache");
    await syncCatalogCache();
  } catch (err) {
    console.error("syncCatalogCache failed after stock deduction:", err);
  }
}

/* ------------------------ State machine ------------------------- */

const TRANSITIONS: Record<OrderStatus, Partial<Record<Action, OrderStatus>>> = {
  PENDING_PAYMENT: { pay: "PAID", cancel: "CANCELLED" },
  PENDING_CONFIRMATION: { confirm: "PROCESSING", cancel: "CANCELLED" },
  PAID: { pack: "PACKED", cancel: "REFUNDED" },
  PROCESSING: { pack: "PACKED", cancel: "REFUNDED" },
  PACKED: { ship: "SHIPPED", cancel: "REFUNDED" },
  SHIPPED: { deliver: "DELIVERED" },
  DELIVERED: { refund: "REFUNDED" },
  CANCELLED: {},
  REFUNDED: {},
};

export async function pushNotifications(order: Order, status: OrderStatus): Promise<void> {
  const msg = statusMessage(status, order);
  if (!msg) return;
  const existing = await readJson<Notification[]>(NOTIFS_FILE, []);
  const now = new Date().toISOString();

  // Email: send for real when SMTP is configured (see mailer.ts), otherwise
  // record as SIMULATED. Missing address on the order → SKIPPED.
  const emailResult = await sendNotificationEmail({
    to: order.customer.email ?? "",
    subject: msg.subject,
    body: msg.body,
  });

  const fresh: Notification[] = [
    {
      id: uid(),
      orderNumber: order.orderNumber,
      channel: "EMAIL",
      to: order.customer.email ?? "",
      subject: msg.subject,
      body: msg.body,
      status: emailResult,
      createdAt: now,
    },
    {
      id: uid(),
      orderNumber: order.orderNumber,
      channel: "WHATSAPP",
      to: order.customer.phone,
      subject: msg.subject,
      body: msg.body,
      // WhatsApp has no API wired up yet — the admin panel's
      // "send via WhatsApp" button dispatches it manually (marks SENT).
      status: "SIMULATED",
      createdAt: now,
    },
  ];
  await writeJson(NOTIFS_FILE, [...existing, ...fresh]);
}

export async function applyAction(
  orderNumber: string,
  action: Action,
  by: string,
  opts: { paymentRef?: string; note?: string } = {}
): Promise<{ ok: boolean; order?: Order; error?: string }> {
  try {
    const applied = await prisma.$transaction(async (tx) => {
      // Serialize admin transitions with payment approval/webhook updates.
      await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "orderNumber" = ${orderNumber} FOR UPDATE`;
      const row = await tx.order.findUnique({
        where: { orderNumber },
        include: orderInclude,
      });
      if (!row) return { ok: false as const, error: "ORDER_NOT_FOUND" };

      const status = fromPgStatus(row.status);

      // Only COD may be marked paid by an administrator's generic action.
      // Card payments require a verified Paymob callback; manual transfers
      // require the dedicated proof-checked approval operation.
      if (action === "pay" && row.paymentMethod !== "CASH_ON_DELIVERY") {
        return { ok: false as const, error: "PAYMENT_VERIFICATION_REQUIRED" };
      }

      // Idempotent pay: already PAID succeeds silently
      if (action === "pay" && status === "PAID") {
        return { ok: true as const, order: rowToOrder(row) };
      }

      const next = TRANSITIONS[status]?.[action];
      if (!next) {
        return { ok: false as const, error: `ILLEGAL_TRANSITION ${status} + ${action}` };
      }

      const now = new Date();
      await tx.order.update({
        where: { id: row.id },
        data: {
          status: next,
          paymentStatus: paymentStatusOnTransition(row.paymentStatus, next),
          updatedAt: now,
          ...(opts.paymentRef
            ? {
                payments: {
                  create: [
                    {
                      provider: "MANUAL",
                      method: row.paymentMethod,
                      amount: Number(row.total),
                      status: next === "PAID" || next === "DELIVERED" ? "PAID" : "PENDING",
                      providerReference: opts.paymentRef,
                    },
                  ],
                },
              }
            : {}),
          statusHistory: {
            create: {
              oldStatus: row.status,
              newStatus: next,
              note: encodeHistoryNote(by, opts.note),
              createdAt: now,
            },
          },
        },
      });

      const fresh = await tx.order.findUnique({
        where: { id: row.id },
        include: orderInclude,
      });
      return { ok: true as const, order: rowToOrder(fresh as OrderRow) };
    });

    if (applied.ok && applied.order) {
      try {
        await pushNotifications(applied.order, applied.order.status);
      } catch (err) {
        console.error("pushNotifications failed:", err);
      }
    }
    return applied;
  } catch (err) {
    console.error("applyAction failed:", err);
    return { ok: false, error: "INTERNAL_ERROR" };
  }
}

function normalizeOrder(o: Partial<Order> & { orderNumber: string }): Order {
  const status = o.status ?? "PENDING_CONFIRMATION";
  const createdAt = o.createdAt ?? new Date().toISOString();
  return {
    ...o,
    status,
    createdAt,
    updatedAt: o.updatedAt ?? createdAt,
    timeline:
      o.timeline && o.timeline.length > 0
        ? o.timeline
        : [{ status, at: createdAt, by: "system" }],
    currency: o.currency ?? "EGP",
  } as Order;
}

/* -------------------------- Notifications ----------------------- */

export async function getNotifications(): Promise<Notification[]> {
  const list = await readJson<Notification[]>(NOTIFS_FILE, []);
  return list.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

/** Marks a notification as dispatched (admin clicked the send button). */
export async function markNotificationSent(id: string): Promise<boolean> {
  const list = await readJson<Notification[]>(NOTIFS_FILE, []);
  const idx = list.findIndex((n) => n.id === id);
  if (idx < 0) return false;
  if (list[idx].status !== "SENT") {
    list[idx] = { ...list[idx], status: "SENT" };
    await writeJson(NOTIFS_FILE, list);
  }
  return true;
}

/* ----------------------------- Reviews -------------------------- */

export type Review = {
  id: string;
  slug: string;
  name: string;
  rating: number; // 1..5
  comment: string;
  createdAt: string;
  status?: "PENDING" | "APPROVED" | "REJECTED";
};

const REVIEWS_FILE = path.join(DATA_DIR, "reviews.json");

export async function getReviews(slug?: string): Promise<Review[]> {
  const list = await readJson<Review[]>(REVIEWS_FILE, []);
  const normalized = list.map((review) => ({
    ...review,
    status: review.status ?? ("APPROVED" as const),
  }));
  const filtered = slug ? normalized.filter((r) => r.slug === slug) : normalized;
  return filtered.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export async function addReview(
  review: Omit<Review, "id" | "createdAt">
): Promise<Review> {
  const list = await readJson<Review[]>(REVIEWS_FILE, []);
  const full: Review = {
    id: uid(),
    createdAt: new Date().toISOString(),
    ...review,
    status: "PENDING",
  };
  await writeJson(REVIEWS_FILE, [...list, full]);
  return full;
}


export async function moderateReview(
  id: string,
  status: "APPROVED" | "REJECTED"
): Promise<boolean> {
  const list = await readJson<Review[]>(REVIEWS_FILE, []);
  const index = list.findIndex((review) => review.id === id);
  if (index < 0) return false;
  list[index] = { ...list[index], status };
  await writeJson(REVIEWS_FILE, list);
  return true;
}
