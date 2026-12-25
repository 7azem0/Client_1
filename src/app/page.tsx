import Link from "next/link";

import ProductCard from "@/components/ProductCard";
import VideoWidget from "@/components/VideoWidget";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/products";
import {
  getCatalogProducts,
  getCatalogCategories,
  getCatalogVideos,
} from "@/lib/catalog";

// Re-render periodically so admin edits (banner, products, settings)
// appear on the homepage without a redeploy.
export const revalidate = 300;

export default async function HomePage() {
  const now = new Date();
  const [featuredProducts, allProducts, categories, videos, activeBanner] =
    await Promise.all([
      getCatalogProducts({ featured: true }),
      getCatalogProducts(),
      getCatalogCategories(),
      getCatalogVideos(),
      prisma.banner
        .findFirst({
          where: {
            isActive: true,
            AND: [
              { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
              { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
            ],
          },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        })
        .catch(() => null),
    ]);

  const minPriceByCategory = new Map<string, number>();

  for (const product of allProducts) {
    const currentMinimum = minPriceByCategory.get(
      product.category
    );

    if (
      currentMinimum === undefined ||
      product.price < currentMinimum
    ) {
      minPriceByCategory.set(
        product.category,
        product.price
      );
    }
  }

  const visibleCategories = categories.slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="pattern-bg relative overflow-hidden bg-sand">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-sand" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:px-6 md:py-20">
          <div className="relative z-10">
            <div className="mb-4 inline-block rounded-full bg-white px-4 py-1.5 text-xs font-black text-gold-dark ring-1 ring-gold/30">
              {activeBanner?.title ?? "✨ منذ ١٩٩٥ • أكثر من ٢٥ عامًا خبرة"}
            </div>

            <h1 className="animate-fade-up text-4xl font-black leading-[1.4] md:text-6xl [animation-delay:80ms]">
              <span className="block">أناقة تليق بك،</span>
              <span className="mt-4 block text-gold-dark">
                وتفاصيل تُحسّ
              </span>
            </h1>

            <p className="mt-5 max-w-md animate-fade-up text-sm leading-8 text-ink/70 [animation-delay:160ms] md:text-base">
              جلاليب رجالية، زي محجبات، هدايا حج وعمرة —
              وجميع الملابس الإسلامية. اطلب الآن ونوصلك إلى
              باب بيتك في كل محافظات مصر.
            </p>

            <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:240ms]">
              <Link href="/products" className="btn-primary">
                تسوّق الآن
              </Link>

              <Link
                href="/products?category=gifts"
                className="btn-outline"
              >
                علب الهدايا
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-5 text-xs font-bold text-ink/60">
              <span>🚚 شحن لكل المحافظات</span>
              <span>↩️ إرجاع خلال 14 يومًا</span>
              <span>💳 الدفع عند الاستلام</span>
            </div>
          </div>

          {/* Hero image */}
          <div className="relative animate-fade-up [animation-delay:200ms]">
            <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-br from-gold/25 to-transparent blur-2xl" />

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeBanner?.imageUrl ?? "/products/hero.jpg"}
              alt={activeBanner?.title ?? "ثوب فاخر داخل علبة هدية"}
              className="relative aspect-[4/3] w-full rounded-[2rem] object-cover shadow-card ring-1 ring-black/5"
            />

            <div className="absolute -top-4 left-4 hidden rounded-2xl bg-white px-4 py-2.5 shadow-card ring-1 ring-black/5 md:block">
              <div className="text-[11px] font-black text-gold-dark">
                ⭐ 4.9 / 5
              </div>

              <div className="text-[10px] font-bold text-ink/55">
                تقييم عملائنا
              </div>
            </div>

            <div className="absolute -bottom-5 right-4 hidden rounded-2xl bg-ink px-4 py-2.5 text-cream shadow-card md:block">
              <div className="text-[11px] font-black text-gold-light">
                🚚 شحن مجاني
              </div>

              <div className="text-[10px] font-bold text-cream/70">
                للطلبات فوق 1500 ج.م
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section className="border-b border-stone-200/70 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 text-center md:grid-cols-4 md:px-6">
          {[
            ["📦", "شحن سريع", "لكل محافظات مصر"],
            ["↩️", "إرجاع سهل", "خلال 14 يومًا"],
            ["🔒", "دفع آمن", "محافظات وبطاقات"],
            ["💬", "دعم واتساب", "رد خلال ساعات"],
          ].map(([icon, title, subtitle]) => (
            <div key={title} className="space-y-1">
              <div className="text-2xl">{icon}</div>

              <div className="text-sm font-black">
                {title}
              </div>

              <div className="text-[11px] text-ink/55">
                {subtitle}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main categories */}
      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <div className="section-kicker">
              الأقسام الرئيسية
            </div>

            <h2 className="section-title">
              تسوّق حسب القسم
            </h2>
          </div>

          <Link
            href="/products"
            className="text-sm font-bold text-gold-dark hover:underline"
          >
            عرض الكل ←
          </Link>
        </div>

        {visibleCategories.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {visibleCategories.map((category) => {
              const minimumPrice =
                minPriceByCategory.get(category.slug);

              const categoryImage =
                category.imageUrl ??
                allProducts.find(
                  (product) =>
                    product.category === category.slug &&
                    product.image
                )?.image ??
                "/products/hero.jpg";

              return (
                <Link
                  key={category.id}
                  href={`/products?category=${encodeURIComponent(
                    category.slug
                  )}`}
                  className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand shadow-card"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={categoryImage}
                    alt={category.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    loading="lazy"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0 p-5 text-cream">
                    <div className="text-lg font-black md:text-xl">
                      {category.name}
                    </div>

                    {category.description && (
                      <div className="mt-0.5 text-[11px] text-cream/80">
                        {category.description}
                      </div>
                    )}

                    {minimumPrice !== undefined && (
                      <div className="mt-3 inline-block rounded-full bg-cream px-3.5 py-1.5 text-[11px] font-black text-ink transition group-hover:bg-gold">
                        تبدأ من {formatPrice(minimumPrice)} ج.م
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl bg-sand/60 p-6 text-sm text-ink/55">
            لا توجد أقسام متاحة حاليًا.
          </div>
        )}
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <div className="section-kicker">
              الأكثر طلبًا
            </div>

            <h2 className="section-title">
              منتجات مختارة
            </h2>
          </div>

          <Link
            href="/products"
            className="text-sm font-bold text-gold-dark hover:underline"
          >
            كل المنتجات ←
          </Link>
        </div>

        {featuredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-sand/60 p-6 text-sm text-ink/55">
            لا توجد منتجات مختارة حاليًا.
          </div>
        )}
      </section>

      {/* Homepage videos (admin-managed, up to 10) */}
      <VideoWidget videos={videos} />

      {/* Testimonials */}
      <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6">
        <div className="mb-8">
          <div className="section-kicker">
            آراء عملائنا
          </div>

          <h2 className="section-title">
            يثقون بنا منذ سنوات
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              name: "أحمد م.",
              city: "القاهرة",
              text: "جلابية الخامة ممتازة والتغليف يجنن — وصلت خلال يومين للمنزل. تعامل راقٍ جدًا.",
            },
            {
              name: "فاطمة ع.",
              city: "الإسكندرية",
              text: "طلبت عباية وهدية عيد — الجودة أغلى من السعر بكتير، والتعامل عبر واتساب سريع.",
            },
            {
              name: "محمود س.",
              city: "المنصورة",
              text: "هدية الحج والعمرة عجبت أهلي جدًا. أول مرة أطلب أونلاين من غير قلق، الدفع عند الاستلام مريح.",
            },
          ].map((testimonial) => (
            <figure
              key={testimonial.name}
              className="card flex flex-col p-6"
            >
              <div
                className="text-sm text-gold"
                aria-label="5 من 5"
              >
                ★★★★★
              </div>

              <blockquote className="mt-3 flex-1 text-sm leading-7 text-ink/70">
                «{testimonial.text}»
              </blockquote>

              <figcaption className="mt-4 text-xs font-black">
                {testimonial.name}{" "}
                <span className="font-bold text-ink/45">
                  — {testimonial.city}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Gift call to action */}
      <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-12 text-cream md:px-12 md:py-16">
          <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-gold/20 blur-2xl" />

          <div className="absolute -bottom-20 right-0 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />

          <div className="relative max-w-xl space-y-4">
            <div className="text-xs font-black tracking-widest text-gold-light">
              هدية تُذكر
            </div>

            <h2 className="text-3xl font-black leading-snug md:text-4xl">
              علب هدايا فاخرة جاهزة للإهداء
            </h2>

            <p className="text-sm leading-7 text-cream/70">
              ثوب + مسبحة + عدّاد داخل علبة بتفاصيل ذهبية —
              اطلبها الآن ونوصلها لمن تحب مع بطاقة إهداء مجانًا.
            </p>

            <Link
              href="/products?category=gifts"
              className="btn-gold"
            >
              تصفّح الهدايا
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}