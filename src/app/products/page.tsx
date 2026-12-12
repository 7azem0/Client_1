import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { categories } from "@/lib/products";
import { getProducts } from "@/lib/db";

export const metadata = {
  title: "كل المنتجات",
};

const labels: Record<string, string> = {
  all: "الكل",
  thobes: "الثياب",
  abayas: "العبايات",
  shoes: "الأحذية",
  accessories: "الإكسسوارات",
  gifts: "الهدايا",
};

const sortLabels: Record<string, string> = {
  featured: "المميزة",
  "price-asc": "الأقل سعرًا",
  "price-desc": "الأعلى سعرًا",
  rating: "الأعلى تقييمًا",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string }>;
}) {
  const { category, sort } = await searchParams;
  const active = category && labels[category] ? category : "all";
  const activeSort = sortLabels[sort ?? ""] ? sort! : "featured";

  const all = await getProducts();
  let list = active === "all" ? all : all.filter((p) => p.category === active);

  if (activeSort === "price-asc") {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (activeSort === "price-desc") {
    list = [...list].sort((a, b) => b.price - a.price);
  } else if (activeSort === "rating") {
    list = [...list].sort((a, b) => b.rating - a.rating);
  }

  function sortHref(s: string): string {
    const params = new URLSearchParams();
    if (active !== "all") params.set("category", active);
    if (s !== "featured") params.set("sort", s);
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <div className="mb-8">
        <div className="section-kicker">المتجر</div>
        <h1 className="section-title">
          {active === "all" ? "كل المنتجات" : labels[active]}
        </h1>
        <p className="mt-2 text-sm text-ink/60">
          {list.length} منتج متاح الآن
        </p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Link
          href={sortHref("featured")}
          className={`rounded-full px-4 py-2 text-xs font-black transition ${
            activeSort === "featured"
              ? "bg-ink text-cream"
              : "bg-white text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
          }`}
        >
          المميزة
        </Link>
        {(
          [
            ["price-asc", "الأقل سعرًا"],
            ["price-desc", "الأعلى سعرًا"],
            ["rating", "الأعلى تقييمًا"],
          ] as const
        ).map(([id, label]) => (
          <Link
            key={id}
            href={sortHref(id)}
            className={`rounded-full px-4 py-2 text-xs font-black transition ${
              activeSort === id
                ? "bg-ink text-cream"
                : "bg-white text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        <Link
          href={sortHref(activeSort)}
          className={`rounded-full px-4 py-2 text-xs font-black transition ${
            active === "all"
              ? "bg-ink text-cream"
              : "bg-white text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
          }`}
        >
          {labels.all}
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={
              activeSort === "featured"
                ? `/products?category=${c.id}`
                : `/products?category=${c.id}&sort=${activeSort}`
            }
            className={`rounded-full px-4 py-2 text-xs font-black transition ${
              active === c.id
                ? "bg-ink text-cream"
                : "bg-white text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
          <div className="text-4xl">🛍️</div>
          <p className="text-sm font-black">لا توجد منتجات في هذا القسم حاليًا</p>
          <p className="text-xs text-ink/55">جرّب قسمًا آخر أو اعرض كل المنتجات</p>
          <Link href="/products" className="btn-outline mt-2">
            عرض كل المنتجات
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
