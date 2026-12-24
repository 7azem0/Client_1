
import { NextResponse } from "next/server";
import {
  getCatalogProduct,
  getCatalogReviews,
} from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = await getCatalogProduct(slug);

    if (!product) {
      return NextResponse.json(
        { ok: false, error: "المنتج غير موجود" },
        { status: 404 }
      );
    }

    const reviews = await getCatalogReviews(slug);

    return NextResponse.json({
      ok: true,
      product,
      reviews,
    });
  } catch (error) {
    console.error("Public product detail API failed:", error);

    return NextResponse.json(
      { ok: false, error: "تعذّر تحميل المنتج حاليًا" },
      { status: 500 }
    );
  }
}
