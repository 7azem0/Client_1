import type { Metadata } from "next";
import ProductCard from "@/components/ProductCard";
import { categories } from "@/lib/products";
import { getProducts } from "@/lib/db";

export const metadata: Metadata = {
  title: "بحث",
  description: "ابحث في منتجات الشيخ شعبان — جلاليب، عبايات، هدايا حج وعمرة.",
};

/** Normalize Arabic text so أ/إ/آ→ا, ة→ه, ى→ي and ignore harakat. */
function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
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
  const query = (q ?? "").slice(0, 100);
  const nq = norm(query);

  const all = await getProducts();
  const results =
    nq.length === 0
      ? []
      : all.filter((p) => {
          const catName =
            categories.find((c) => c.id === p.category)?.name ?? "";
          const haystack = norm(
            `${p.name} ${p.subtitle} ${p.description} ${catName} ${p.slug}`
          );
          return haystack.includes(nq);
        });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <div className="mb-8">
        <div className="section-kicker">بحث</div>
        <h1 className="section-title">
          {query ? `نتائج البحث عن «${query}»` : "ابحث في المتجر"}
        </h1>
      </div>

      <form action="/search" method="get" className="mb-8 max-w-xl">
        <div className="relative">
          <input
            type="search"
            name="q"
            defaultValue={query}
            maxLength={100}
            placeholder="مثال: جلابية، عباية، هدية، مسبحة…"
            className="input ps-11"
            autoFocus={!query}
          />
          <button
            type="submit"
            aria-label="بحث"
            className="absolute inset-y-0 start-0 flex w-11 items-center justify-center text-ink/45 transition hover:text-gold-dark"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>
        </div>
      </form>

      {query && results.length === 0 && (
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
          <div className="text-4xl">🔎</div>
          <p className="text-sm font-black">لا توجد نتائج لـ «{query}»</p>
          <p className="text-xs text-ink/55">
            جرّب كلمة مختلفة أو تصفّح كل المنتجات
          </p>
          <a href="/products" className="btn-outline mt-2">
            عرض كل المنتجات
          </a>
        </div>
      )}

      {results.length > 0 && (
        <>
          <p className="mb-4 text-sm text-ink/55">
            {results.length} نتيجة
          </p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {results.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
