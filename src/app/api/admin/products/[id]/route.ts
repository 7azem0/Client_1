import { NextResponse } from "next/server";
import { updateProduct } from "@/lib/db";
import { isAdminRequest } from "@/lib/adminAuth";

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;

  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
  }

  let patch: { stock?: number; price?: number; featured?: boolean };
  try {
    patch = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }

  const clean: Parameters<typeof updateProduct>[1] = {};
  if (typeof patch.stock === "number" && patch.stock >= 0) {
    clean.stock = Math.floor(patch.stock);
  }
  if (typeof patch.price === "number" && patch.price > 0) {
    clean.price = patch.price;
  }
  if (typeof patch.featured === "boolean") {
    clean.featured = patch.featured;
  }
  if (Object.keys(clean).length === 0) {
    return NextResponse.json({ ok: false, error: "No valid fields" }, { status: 400 });
  }

  const product = await updateProduct(id, clean);
  if (!product) {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, product });
}
