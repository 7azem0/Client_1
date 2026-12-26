import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/authorization";
import { confirmManualPayment, PaymentServiceError } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ orderNumber: string }> }
) {
  const user = await getRequestUser(req);
  if (user?.role !== "ADMIN") {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
  }
  const { orderNumber } = await ctx.params;
  let body: { paymentId?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }
  if (typeof body.paymentId !== "string" || !body.paymentId.trim()) {
    return NextResponse.json({ ok: false, error: "PAYMENT_NOT_FOUND" }, { status: 404 });
  }

  try {
    const result = await confirmManualPayment(orderNumber, body.paymentId.trim(), user.id);
    return NextResponse.json({ ok: true, status: result.order.status });
  } catch (err) {
    if (err instanceof PaymentServiceError) {
      return NextResponse.json({ ok: false, error: err.code }, { status: err.status });
    }
    console.error("Manual payment approval failed:", err);
    return NextResponse.json({ ok: false, error: "PAYMENT_UPDATE_FAILED" }, { status: 500 });
  }
}
