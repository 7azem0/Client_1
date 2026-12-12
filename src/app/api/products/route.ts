import { NextResponse } from "next/server";
import { getProducts } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  const all = await getProducts();
  const list =
    category && category !== "all"
      ? all.filter((p) => p.category === category)
      : all;

  return NextResponse.json({ ok: true, count: list.length, products: list });
}
