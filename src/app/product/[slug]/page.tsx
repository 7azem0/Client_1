import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCartButton from "@/components/AddToCartButton";
import ReviewForm from "@/components/ReviewForm";
import ProductCard, { ProductImage } from "@/components/ProductCard";
import { formatPrice } from "@/lib/products";
import { getProduct, getProducts, getReviews } from "@/lib/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "منتج غير موجود" };
  return {
    title: product.name,
    description: product.description,
    openGraph: {
      title: `${product.name} | الشيخ شعبان`,
      description: product.subtitle,
      images: product.image ? [{ url: product.image }] : undefined,
      locale: "ar_EG",
      type: "website",
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const all = await getProducts();
  const related = all
    .filter((p) => p.slug !== product.slug && p.category === product.category)
    .slice(0, 4);
  const more = related.length
    ? related
    : all.filter((p) => p.slug !== product.slug).slice(0, 4);
  const reviews = await getReviews(product.slug);

  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : null;

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.slug,
    brand: { "@type": "Brand", name: "الشيخ شعبان" },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviews,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "EGP",
      price: product.price,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: `${process.env.SITE_URL ?? "https://noor-store.example"}/product/${product.slug}`,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }}
      />
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs font-bold text-ink/50">
        <Link href="/" className="hover:text-gold-dark">
          الرئيسية
        </Link>
        <span>←</span>
        <Link href="/products" className="hover:text-gold-dark">
          المنتجات
        </Link>
        <span>←</span>
        <span className="text-ink/80">{product.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-sand shadow-card ring-1 ring-black/5">
          <ProductImage src={product.image} alt={product.name} />
          {discount && (
            <span className="absolute right-4 top-4 rounded-full bg-gold px-4 py-1.5 text-xs font-black text-ink">
              خصم {discount}%
            </span>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <div className="text-xs font-black text-gold-dark">
              {product.rating} ★ • {product.reviews} تقييم
            </div>
            <h1 className="mt-2 text-3xl font-black leading-snug md:text-4xl">
              {product.name}
            </h1>
            <p className="mt-2 text-sm text-ink/60">{product.subtitle}</p>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-black">
              {formatPrice(product.price)}{" "}
              <span className="text-base font-bold text-ink/60">ج.م</span>
            </span>
            {product.compareAtPrice && (
              <span className="text-lg text-ink/40 line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>

          <p className="border-r-2 border-gold pr-4 text-sm leading-8 text-ink/70">
            {product.description}
          </p>

          <div className="flex items-center gap-2 text-xs font-bold">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                product.stock > 5 ? "bg-green-500" : "bg-amber-500"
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

          <AddToCartButton product={product} />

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
                      <th className="py-2 font-black">المقاس</th>
                      <th className="py-2 font-black">محيط الصدر (سم)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {product.sizes.map((s) => {
                      const cm = Number(s);
                      return (
                        <tr key={s}>
                          <td className="py-2 font-black" dir="ltr">
                            {s}
                          </td>
                          <td className="py-2 text-ink/70">
                            {Number.isFinite(cm) && cm > 20
                              ? `≈ ${Math.round(cm * 2.54)}`
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="mt-2 text-[10px] leading-4 text-ink/45">
                  قياسات تقريبية للقطعة — تحتاج مساعدة في اختيار مقاسك؟ تواصل
                  معنا عبر واتساب وسنساعدك فورًا.
                </p>
              </div>
            </details>
          )}

          <div className="rounded-2xl bg-sand/70 p-4 text-xs leading-6 text-ink/65">
            🚚 التوصيل خلال 2-4 أيام عمل داخل القاهرة والجيزة، و3-6 أيام لباقي
            المحافظات. 💳 الدفع عند الاستلام متاح لكل المحافظات.
          </div>
        </div>
      </div>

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
                لا توجد مراجعات بعد — كن أول من يشارك رأيه في هذا المنتج.
              </div>
            )}
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl bg-white p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-black">{r.name}</div>
                  <div className="text-xs text-gold" aria-label={`${r.rating} من 5`}>
                    {"★".repeat(r.rating)}
                    <span className="text-stone-300">
                      {"★".repeat(5 - r.rating)}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-7 text-ink/70">{r.comment}</p>
                <div className="mt-2 text-[11px] text-ink/40">
                  {new Date(r.createdAt).toLocaleDateString("ar-EG")}
                </div>
              </div>
            ))}
          </div>

          <div className="h-fit">
            <ReviewForm slug={product.slug} />
          </div>
        </div>
      </section>

      <section className="mt-16">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="section-title">منتجات قد تعجبك</h2>
          <Link
            href={`/products?category=${product.category}`}
            className="text-sm font-bold text-gold-dark hover:underline"
          >
            عرض الكل ←
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {more.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
