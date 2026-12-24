
import { NextResponse } from "next/server";
import { getCatalogProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const featuredParam = searchParams.get("featured");

    const products = await getCatalogProducts({
      ...(category && category !== "all"
        ? { categorySlug: category }
        : {}),
      ...(featuredParam === "true"
        ? { featured: true }
        : featuredParam === "false"
          ? { featured: false }
          : {}),
    });

    return NextResponse.json({
      ok: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Public products API failed:", error);

    return NextResponse.json(
      { ok: false, error: "تعذّر تحميل المنتجات حاليًا" },
      { status: 500 }
    );
  }
}
