import { NextResponse } from "next/server";
import { applyAction, type Action } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth/authorization";

const actions = new Set<Action>(["confirm", "pay", "pack", "ship", "deliver", "cancel", "refund"]);

export async function POST(req: Request, ctx: { params: Promise<{ orderNumber: string }> }) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
  }
  const { orderNumber } = await ctx.params;
  let action: Action;
  let note = "";
  try {
    const body = await req.json();
    if (!actions.has(body.action)) return NextResponse.json({ ok: false, error: "إجراء غير صالح." }, { status: 400 });
    action = body.action;
    note = String(body.note ?? "").slice(0, 1000);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }
  const result = await applyAction(orderNumber, action, "admin", { note: note || undefined });
  if (!result.ok) {
    const status = result.error === "ORDER_NOT_FOUND"
      ? 404
      : result.error === "PAYMENT_VERIFICATION_REQUIRED"
        ? 403
        : 409;
    return NextResponse.json({ ok: false, error: result.error }, { status });
  }
  return NextResponse.json({ ok: true, status: result.order!.status });
}
