import { NextResponse } from "next/server";
import { canAccessOrderRequest } from "@/lib/order-access";
import { PaymentProofError } from "@/lib/payment-proofs";
import { createManualPaymentProof, PaymentServiceError } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await ctx.params;
  if (!(await canAccessOrderRequest(req, orderNumber))) {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }

  try {
    const form = await req.formData();
    const value = form.get("proof");
    if (!value || typeof value === "string") {
      return NextResponse.json({ ok: false, error: "إيصال التحويل مطلوب" }, { status: 400 });
    }
    const reference = form.get("customerReference");
    const result = await createManualPaymentProof(
      orderNumber,
      value as File,
      typeof reference === "string" ? reference : ""
    );
    return NextResponse.json(
      { ok: true, paymentId: result.paymentId, status: result.status },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof PaymentProofError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.status });
    }
    if (err instanceof PaymentServiceError) {
      return NextResponse.json({ ok: false, error: err.code }, { status: err.status });
    }
    console.error("Manual proof upload failed:", err);
    return NextResponse.json({ ok: false, error: "تعذر رفع الإيصال" }, { status: 500 });
  }
}
