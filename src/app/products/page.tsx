
import type { Metadata } from "next";
import Link from "next/link";

import ProductCard from "@/components/ProductCard";
import {
  getCatalogCategories,
  getCatalogProducts,
} from "@/lib/catalog";

export const metadata: Metadata = {
  title: "كل المنتجات",
  description:
    "تصفح منتجات متجر الشيخ شعبان واكتشف الثياب والعبايات والأحذية والإكسسوارات والهدايا.",
};

type SortOption =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "rating";

const sortOptions: {
  value: SortOption;
  label: string;
}[] = [
  { value: "featured", label: "المميزة" },
  { value: "price-asc", label: "الأقل سعرًا" },
  { value: "price-desc", label: "الأعلى سعرًا" },
  { value: "rating", label: "الأعلى تقييمًا" },
];

function isSortOption(value: string | undefined): value is SortOption {
  return sortOptions.some((option) => option.value === value);
}

function buildProductsUrl(
  category: string,
  sort: SortOption
): string {
  const params = new URLSearchParams();

  if (category !== "all") {
    params.set("category", category);
  }

  if (sort !== "featured") {
    params.set("sort", sort);
  }

  const queryString = params.toString();

  return queryString
    ? `/products?${queryString}`
    : "/products";
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    sort?: string;
  }>;
}) {
  const { category, sort } = await searchParams;

  const [allProducts, categories] = await Promise.all([
    getCatalogProducts(),
    getCatalogCategories(),
  ]);

  const activeCategory =
    category &&
    categories.some((item) => item.slug === category)
      ? category
      : "all";

  const activeSort: SortOption = isSortOption(sort)
    ? sort
    : "featured";

  let products =
    activeCategory === "all"
      ? allProducts
      : allProducts.filter(
          (product) => product.category === activeCategory
        );

  switch (activeSort) {
    case "featured":
      products = [...products].sort(
        (a, b) =>
          Number(Boolean(b.featured)) -
          Number(Boolean(a.featured))
      );
      break;

    case "price-asc":
      products = [...products].sort(
        (a, b) => a.price - b.price
      );
      break;

    case "price-desc":
      products = [...products].sort(
        (a, b) => b.price - a.price
      );
      break;

    case "rating":
      products = [...products].sort(
        (a, b) => b.rating - a.rating
      );
      break;
  }

  const activeCategoryName =
    activeCategory === "all"
      ? "كل المنتجات"
      : categories.find(
          (item) => item.slug === activeCategory
        )?.name ?? "كل المنتجات";

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <header className="mb-8">
        <div className="section-kicker">المتجر</div>

        <h1 className="section-title">
          {activeCategoryName}
        </h1>

        <p className="mt-2 text-sm text-ink/60">
          {products.length} منتج
        </p>
      </header>

      {/* Sorting */}
      <section
        aria-label="ترتيب المنتجات"
        className="mb-5"
      >
        <h2 className="mb-3 text-xs font-black text-ink/65">
          ترتيب حسب
        </h2>

        <div className="flex flex-wrap gap-2">
          {sortOptions.map((option) => {
            const selected =
              activeSort === option.value;

            return (
              <Link
                key={option.value}
                href={buildProductsUrl(
                  activeCategory,
                  option.value
                )}
                aria-current={selected ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-xs font-black transition ${
                  selected
                    ? "bg-ink text-cream"
                    : "bg-white text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
                }`}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Database-backed categories */}
      <section
        aria-label="أقسام المنتجات"
        className="mb-8"
      >
        <h2 className="mb-3 text-xs font-black text-ink/65">
          الأقسام
        </h2>

        <div className="flex flex-wrap gap-2">
          <Link
            href={buildProductsUrl("all", activeSort)}
            aria-current={
              activeCategory === "all" ? "page" : undefined
            }
            className={`rounded-full px-4 py-2 text-xs font-black transition ${
              activeCategory === "all"
                ? "bg-ink text-cream"
                : "bg-white text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
            }`}
          >
            الكل
          </Link>

          {categories.map((item) => {
            const selected =
              activeCategory === item.slug;

            return (
              <Link
                key={item.id}
                href={buildProductsUrl(
                  item.slug,
                  activeSort
                )}
                aria-current={selected ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-xs font-black transition ${
                  selected
                    ? "bg-ink text-cream"
                    : "bg-white text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Product results */}
      {products.length === 0 ? (
        <section className="card flex flex-col items-center gap-3 p-10 text-center md:p-12">
          <div className="text-4xl" aria-hidden="true">
            🛍️
          </div>

          <h2 className="text-sm font-black">
            لا توجد منتجات في هذا القسم حاليًا
          </h2>

          <p className="text-xs text-ink/55">
            يمكنك اختيار قسم آخر أو عرض جميع المنتجات.
          </p>

          <Link
            href="/products"
            className="btn-outline mt-2"
          >
            عرض جميع المنتجات
          </Link>
        </section>
      ) : (
        <section aria-label="قائمة المنتجات">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
