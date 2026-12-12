import { NextResponse } from "next/server";
import { applyAction, type Action } from "@/lib/db";
import { isAdminRequest } from "@/lib/adminAuth";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await ctx.params;

  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
  }

  let action: Action;
  let note = "";
  try {
    const body = await req.json();
    action = body.action as Action;
    note = String(body.note ?? "");
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }

  const result = await applyAction(orderNumber, action, "admin", {
    note: note || undefined,
  });
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.error === "ORDER_NOT_FOUND" ? 404 : 409 }
    );
  }

  return NextResponse.json({ ok: true, status: result.order!.status });
}
