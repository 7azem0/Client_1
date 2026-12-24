
import type { Metadata } from "next";
import Link from "next/link";

import ProductCard from "@/components/ProductCard";
import {
  getCatalogCategories,
  getCatalogProducts,
} from "@/lib/catalog";

export const metadata: Metadata = {
  title: "بحث",
  description:
    "ابحث في منتجات الشيخ شعبان — الثياب، العبايات، الأحذية، الإكسسوارات والهدايا.",
};

/**
 * Normalize Arabic and English text to make search more forgiving.
 * Examples:
 * أ / إ / آ -> ا
 * ة -> ه
 * ى -> ي
 */
function normalizeSearchText(value: string): string {
  return value
    .toLocaleLowerCase("ar")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const query = (q ?? "").trim().slice(0, 100);
  const normalizedQuery = normalizeSearchText(query);

  const [products, categories] = await Promise.all([
    getCatalogProducts(),
    getCatalogCategories(),
  ]);

  const categoryNames = new Map(
    categories.map((category) => [
      category.slug,
      category.name,
    ])
  );

  const results =
    normalizedQuery.length === 0
      ? []
      : products.filter((product) => {
          const categoryName =
            categoryNames.get(product.category) ?? "";

          const searchableContent = normalizeSearchText(
            [
              product.name,
              product.subtitle,
              product.description,
              product.slug,
              categoryName,
            ].join(" ")
          );

          return searchableContent.includes(normalizedQuery);
        });

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <header className="mb-8">
        <div className="section-kicker">بحث</div>

        <h1 className="section-title">
          {query
            ? `نتائج البحث عن «${query}»`
            : "ابحث في المتجر"}
        </h1>

        <p className="mt-2 text-sm text-ink/60">
          ابحث عن المنتج أو القسم الذي تريده.
        </p>
      </header>

      <form
        action="/search"
        method="get"
        role="search"
        className="mb-10 max-w-xl"
      >
        <div className="relative">
          <input
            type="search"
            name="q"
            defaultValue={query}
            maxLength={100}
            placeholder="مثال: ثوب، عباية، هدية، مسبحة..."
            aria-label="ابحث عن منتج"
            className="input ps-11"
            autoFocus={!query}
          />

          <button
            type="submit"
            aria-label="بحث"
            className="absolute inset-y-0 start-0 flex w-11 items-center justify-center text-ink/45 transition hover:text-gold-dark"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>
        </div>
      </form>

      {!query && (
        <section className="card p-8 text-center md:p-12">
          <div className="mb-3 text-4xl" aria-hidden="true">
            🔎
          </div>

          <h2 className="text-base font-black">
            ماذا تبحث عنه؟
          </h2>

          <p className="mt-2 text-sm text-ink/55">
            اكتب اسم المنتج أو كلمة مرتبطة به لعرض النتائج.
          </p>

          <Link
            href="/products"
            className="btn-outline mt-5 inline-flex"
          >
            تصفح جميع المنتجات
          </Link>
        </section>
      )}

      {query && results.length > 0 && (
        <section>
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-sm font-black">
              نتائج البحث
            </h2>

            <p className="text-sm text-ink/55">
              {results.length} نتيجة
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {results.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}
          </div>
        </section>
      )}

      {query && results.length === 0 && (
        <section className="card flex flex-col items-center gap-3 p-10 text-center md:p-12">
          <div className="text-4xl" aria-hidden="true">
            🔎
          </div>

          <h2 className="text-sm font-black">
            لا توجد نتائج لـ «{query}»
          </h2>

          <p className="max-w-md text-xs leading-6 text-ink/55">
            لم نعثر على منتجات مطابقة لعبارة البحث.
            جرّب كلمات أخرى أو تصفح الأقسام المتاحة.
          </p>

          <Link
            href="/products"
            className="btn-outline mt-2"
          >
            عرض جميع المنتجات
          </Link>
        </section>
      )}
    </main>
  );
}
