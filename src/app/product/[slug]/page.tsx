import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import AddToCartButton from "@/components/AddToCartButton";
import SizeRecommendation from "@/components/SizeRecommendation";
import ReviewForm from "@/components/ReviewForm";
import ProductCard from "@/components/ProductCard";
import ProductGallery from "@/components/ProductGallery";

import { formatPrice } from "@/lib/products";
import { getSizeChartEntry } from "@/lib/size-recommendation";
import {
  getCatalogProduct,
  getCatalogProducts,
  getCatalogReviews,
} from "@/lib/catalog";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getCatalogProduct(slug);

  if (!product) {
    return {
      title: "المنتج غير موجود | الشيخ شعبان",
    };
  }

  const description =
    product.description?.trim() ||
    product.subtitle?.trim() ||
    `تعرّف على ${product.name} من متجر الشيخ شعبان.`;

  return {
    title: `${product.name} | الشيخ شعبان`,
    description,
    openGraph: {
      title: `${product.name} | الشيخ شعبان`,
      description,
      type: "website",
      images: product.image ? [product.image] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: ProductPageProps) {
  const { slug } = await params;

  const product = await getCatalogProduct(slug);

  if (!product) {
    notFound();
  }

  const [allProducts, reviews] = await Promise.all([
    getCatalogProducts(),
    getCatalogReviews(slug),
  ]);

  const relatedProducts = allProducts
    .filter(
      (item) =>
        item.slug !== product.slug &&
        item.category === product.category
    )
    .slice(0, 4);

  const moreProducts =
    relatedProducts.length > 0
      ? relatedProducts
      : allProducts
          .filter((item) => item.slug !== product.slug)
          .slice(0, 4);

  const discount =
    product.compareAtPrice &&
    product.compareAtPrice > product.price
      ? Math.round(
          (1 - product.price / product.compareAtPrice) * 100
        )
      : null;

  const productUrl = `${
    process.env.SITE_URL ?? "https://noor-store.example"
  }/product/${encodeURIComponent(product.slug)}`;

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || product.subtitle,
    sku: product.slug,
    image: product.image ? [product.image] : undefined,
    brand: {
      "@type": "Brand",
      name: "الشيخ شعبان",
    },
    ...(reviews.length > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: reviews.length,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      priceCurrency: "EGP",
      price: product.price,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: productUrl,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Breadcrumb navigation */}
      <nav
        aria-label="مسار التنقل"
        className="mb-6 flex flex-wrap items-center gap-2 text-xs font-bold text-ink/50"
      >
        <Link href="/" className="hover:text-gold-dark">
          الرئيسية
        </Link>

        <span aria-hidden="true">←</span>

        <Link href="/products" className="hover:text-gold-dark">
          المنتجات
        </Link>

        <span aria-hidden="true">←</span>

        <span className="text-ink/80">{product.name}</span>
      </nav>

      {/* Product information */}
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        {/* Product image album */}
        <div className="relative">
          <ProductGallery
            images={product.images?.length ? product.images : [product.image]}
            alt={product.name}
          />

          {discount !== null && (
            <span className="absolute right-4 top-4 rounded-full bg-gold px-4 py-1.5 text-xs font-black text-ink">
              خصم {discount}%
            </span>
          )}
        </div>

        {/* Product details */}
        <div className="space-y-6">
          <div>
            <div className="text-xs font-black text-gold-dark">
              {product.rating > 0
                ? `${product.rating.toFixed(1)} ★ • ${product.reviews} تقييم`
                : "لا توجد تقييمات بعد"}
            </div>

            <h1 className="mt-2 text-3xl font-black leading-snug md:text-4xl">
              {product.name}
            </h1>

            {product.subtitle && (
              <p className="mt-2 text-sm text-ink/60">
                {product.subtitle}
              </p>
            )}
          </div>

          {/* Price */}
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-black">
              {formatPrice(product.price)}{" "}
              <span className="text-base font-bold text-ink/60">
                ج.م
              </span>
            </span>

            {product.compareAtPrice !== undefined &&
              product.compareAtPrice > product.price && (
                <span className="text-lg text-ink/40 line-through">
                  {formatPrice(product.compareAtPrice)}
                </span>
              )}
          </div>

          {product.wholesalePrice != null && (
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-gold/30 bg-gold/5 px-4 py-3">
              <div>
                <div className="text-sm font-black text-ink">سعر الجملة</div>
                <div className="mt-0.5 text-[11px] text-ink/55">للطلبات بالجملة</div>
              </div>
              <div className="text-xl font-black text-gold-dark">
                {formatPrice(product.wholesalePrice)}{" "}
                <span className="text-xs font-bold text-ink/60">ج.م</span>
              </div>
            </div>
          )}

          {/* Description */}
          {product.description && (
            <p className="border-r-2 border-gold pr-4 text-sm leading-8 text-ink/70">
              {product.description}
            </p>
          )}

          {/* Stock status */}
          <div className="flex items-center gap-2 text-xs font-bold">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                product.stock > 5
                  ? "bg-green-500"
                  : product.stock > 0
                    ? "bg-amber-500"
                    : "bg-red-500"
              }`}
            />

            <span className="text-ink/70">
              {product.stock > 5
                ? "متوفر في المخزون"
                : product.stock > 0
                  ? `بقي ${product.stock} قطع فقط`
                  : "نفدت الكمية"}
            </span>
          </div>

          {/* Add to cart */}
          <AddToCartButton product={product} />

          {/* Size guide */}
          {product.sizes && product.sizes.length > 0 && (
            <details className="group overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-black">
                📏 دليل المقاسات

                <span className="text-gold-dark transition group-open:rotate-180">
                  ▾
                </span>
              </summary>

              <div className="px-4 pb-4">
                <table className="w-full text-center text-xs">
                  <thead>
                    <tr className="text-ink/50">
                      <th className="py-2 font-black">
                        المقاس
                      </th>

                      <th className="py-2 font-black">
                        الوزن التقريبي (كغ)
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-stone-100">
                    {product.sizes.map((size) => {
                      const chart = getSizeChartEntry(size);

                      return (
                        <tr key={size}>
                          <td
                            className="py-2 font-black"
                            dir="ltr"
                          >
                            {size}
                          </td>

                          <td className="py-2 text-ink/70">
                            {chart
                              ? `${chart.weight[0]}–${chart.weight[1]}`
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <p className="mt-2 text-[10px] leading-4 text-ink/45">
                  قياسات تقريبية للقطعة — تحتاج مساعدة في اختيار
                  مقاسك؟ تواصل معنا عبر واتساب وسنساعدك.
                </p>
              </div>
            </details>
          )}

          {/* Delivery information */}
          <div className="rounded-2xl bg-sand/70 p-4 text-xs leading-6 text-ink/65">
            🚚 التوصيل خلال 2-4 أيام عمل داخل القاهرة والجيزة،
            و3-6 أيام لباقي المحافظات. 💳 الدفع عند الاستلام
            متاح لكل المحافظات.
          </div>
        </div>
      </div>

      <SizeRecommendation sizes={product.sizes} category={product.category} />

      {/* Customer reviews */}
      <section className="mt-16">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="section-title">آراء العملاء</h2>

          <span className="text-sm font-bold text-gold-dark">
            {reviews.length} رأي
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            {reviews.length === 0 && (
              <div className="rounded-2xl bg-sand/60 p-6 text-sm text-ink/55">
                لا توجد مراجعات بعد — كن أول من يشارك رأيه في هذا
                المنتج.
              </div>
            )}

            {reviews.map((review) => (
              <div
                key={review.id}
                className="rounded-2xl bg-white p-5 shadow-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-black">
                    {review.name}
                  </div>

                  <div
                    className="text-xs text-gold"
                    aria-label={`${review.rating} من 5`}
                  >
                    {"★".repeat(review.rating)}

                    <span className="text-stone-300">
                      {"★".repeat(5 - review.rating)}
                    </span>
                  </div>
                </div>

                {review.comment && (
                  <p className="mt-2 text-sm leading-7 text-ink/70">
                    {review.comment}
                  </p>
                )}

                <div className="mt-2 text-[11px] text-ink/40">
                  {new Date(review.createdAt).toLocaleDateString(
                    "ar-EG"
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="h-fit">
            <ReviewForm slug={product.slug} />
          </div>
        </div>
      </section>

      {/* Related products */}
      <section className="mt-16">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="section-title">منتجات قد تعجبك</h2>

          <Link
            href={
              product.category
                ? `/products?category=${encodeURIComponent(
                    product.category
                  )}`
                : "/products"
            }
            className="text-sm font-bold text-gold-dark hover:underline"
          >
            عرض الكل ←
          </Link>
        </div>

        {moreProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {moreProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-sand/60 p-6 text-sm text-ink/55">
            لا توجد منتجات أخرى للعرض حاليًا.
          </p>
        )}
      </section>
    </div>
  );
}