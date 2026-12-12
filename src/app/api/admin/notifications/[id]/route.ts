import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { markNotificationSent } from "@/lib/db";

/** Marks a notification as dispatched after the admin clicked its send button. */
export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const found = await markNotificationSent(id);
  if (!found) {
    return NextResponse.json({ ok: false, error: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
