import { NextResponse } from "next/server";
import { applyAction, getOrder } from "@/lib/db";

/**
 * Simulated payment gateway (stands in for Paymob/Stripe webhooks).
 * POST { orderNumber, result: "success" | "fail" }
 */
export async function POST(req: Request) {
  let orderNumber = "";
  let result = "";
  try {
    const body = await req.json();
    orderNumber = String(body.orderNumber ?? "");
    result = String(body.result ?? "");
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }

  if (!orderNumber || !["success", "fail"].includes(result)) {
    return NextResponse.json(
      { ok: false, error: "orderNumber and result(success|fail) required" },
      { status: 400 }
    );
  }

  const order = await getOrder(orderNumber);
  if (!order) {
    return NextResponse.json({ ok: false, error: "ORDER_NOT_FOUND" }, { status: 404 });
  }

  if (result === "fail") {
    return NextResponse.json({
      ok: false,
      result: "fail",
      error: "فشلت عملية الدفع (محاكاة) — يمكنك المحاولة مرة أخرى",
    });
  }

  // Success — acts like a signed gateway webhook
  const paymentRef = `SIM-${Date.now().toString(36).toUpperCase()}`;
  const applied = await applyAction(orderNumber, "pay", "gateway", { paymentRef });
  if (!applied.ok) {
    return NextResponse.json({ ok: false, error: applied.error }, { status: 409 });
  }

  return NextResponse.json({
    ok: true,
    result: "success",
    status: applied.order!.status,
    paymentRef,
  });
}
