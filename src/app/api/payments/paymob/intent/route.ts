import { NextResponse } from "next/server";
import { getOrder } from "@/lib/db";
import { canAccessOrderRequest } from "@/lib/order-access";
import {
  buildPaymobCheckoutUrl,
  createPaymobIntention,
  getPaymobConfig,
  PaymobApiError,
  PaymobConfigurationError,
} from "@/lib/paymob";
import { createPaymobPayment, PaymentServiceError } from "@/lib/payments";

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60 * 1000;
const MAX_ATTEMPTS = 3;

function limited(key: string): boolean {
  const now = Date.now();
  if (attempts.size > 1000) {
    for (const [attemptKey, entry] of attempts) {
      if (entry.resetAt < now) attempts.delete(attemptKey);
    }
  }
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  if (entry.count >= MAX_ATTEMPTS) return true;
  entry.count += 1;
  return false;
}

export async function POST(req: Request) {
  let body: { orderNumber?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "بيانات غير صالحة" }, { status: 400 });
  }
  if (typeof body.orderNumber !== "string" || !body.orderNumber.trim()) {
    return NextResponse.json({ ok: false, error: "رقم الطلب مطلوب" }, { status: 400 });
  }
  const orderNumber = body.orderNumber.trim();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(`${ip}:${orderNumber}`)) {
    return NextResponse.json({ ok: false, error: "حاول مرة أخرى بعد قليل" }, { status: 429 });
  }
  if (!(await canAccessOrderRequest(req, orderNumber))) {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }

  try {
    const order = await getOrder(orderNumber);
    if (!order) return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
    if (order.customer.payment !== "card" || order.status !== "PENDING_PAYMENT") {
      return NextResponse.json({ ok: false, error: "الطلب غير جاهز للدفع بالبطاقة" }, { status: 409 });
    }
    const config = getPaymobConfig();
    const intention = await createPaymobIntention(
      {
        orderNumber: order.orderNumber,
        amount: order.total,
        currency: order.currency,
        items: [
          ...order.items.map((item) => ({
            name: item.name,
            // Paymob validates the listed item amounts against the intention
            // total. Send each line total once, rather than relying on a
            // quantity multiplier with different gateway interpretations.
            amount: item.price * item.qty,
            quantity: 1,
            description: `Order ${order.orderNumber}`,
          })),
          ...(order.shipping > 0
            ? [{ name: "Shipping", amount: order.shipping, quantity: 1, description: "Shipping" }]
            : []),
        ],
        customer: {
          name: order.customer.name,
          phone: order.customer.phone,
          email: order.customer.email ?? "",
          governorate: order.customer.governorate,
          address: order.customer.address,
        },
      },
      config
    );
    await createPaymobPayment(order.orderNumber, {
      paymobOrderId: intention.paymobOrderId,
      intentionId: intention.intentionId,
    });

    return NextResponse.json(
      { ok: true, checkoutUrl: buildPaymobCheckoutUrl(config, intention.clientSecret) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof PaymobConfigurationError) {
      return NextResponse.json(
        { ok: false, error: "الدفع بالبطاقة غير مفعّل حاليًا. تواصل معنا." },
        { status: 503 }
      );
    }
    if (err instanceof PaymobApiError) {
      console.error("Paymob intention error:", err.status);
      return NextResponse.json(
        { ok: false, error: "تعذر بدء الدفع بالبطاقة. حاول مرة أخرى." },
        { status: 502 }
      );
    }
    if (err instanceof PaymentServiceError) {
      return NextResponse.json({ ok: false, error: err.code }, { status: err.status });
    }
    console.error("Paymob intent route failed:", err);
    return NextResponse.json({ ok: false, error: "تعذر بدء الدفع" }, { status: 500 });
  }
}
