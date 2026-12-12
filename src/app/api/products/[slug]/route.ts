import { NextResponse } from "next/server";
import { getProduct } from "@/lib/db";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const { slug } = await ctx.params;
  const product = await getProduct(slug);
  if (!product) {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, product });
}
