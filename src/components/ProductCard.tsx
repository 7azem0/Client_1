import Link from "next/link";
import { formatPrice, type Product } from "@/lib/products";

export function ProductImage({
  src,
  alt,
  className = "",
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={src}
        alt={alt}
        className={`h-full w-full object-cover ${className}`}
        loading="lazy"
      />
    );
  }
  return (
    <div
      className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-sand to-stone-200 ${className}`}
      aria-label={alt}
    >
      <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden>
        <rect x="8" y="8" width="56" height="56" rx="8" stroke="#B8963E" strokeWidth="2" />
        <path d="M20 44 L36 20 L52 44 Z" stroke="#B8963E" strokeWidth="2" fill="none" />
        <circle cx="36" cy="40" r="6" stroke="#B8963E" strokeWidth="2" />
      </svg>
    </div>
  );
}

export default function ProductCard({ product }: { product: Product }) {
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : null;

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group card overflow-hidden transition-all hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-sand">
        <div
          className={`h-full w-full transition duration-500 group-hover:scale-105 ${
            product.stock === 0 ? "opacity-60 saturate-50" : ""
          }`}
        >
          <ProductImage src={product.image} alt={product.name} />
        </div>
        {discount && product.stock > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-gold px-3 py-1 text-[11px] font-black text-ink">
            خصم {discount}%
          </span>
        )}
        {product.stock === 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[11px] font-bold text-cream">
            نفدت الكمية
          </span>
        )}
        {product.stock <= 5 && product.stock > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[11px] font-bold text-cream">
            بقي {product.stock} فقط
          </span>
        )}
      </div>

      <div className="space-y-1.5 p-4">
        <div className="text-[11px] font-bold text-gold-dark">
          {product.rating} ★ ({product.reviews} تقييم)
        </div>
        <h3 className="line-clamp-1 text-sm font-black md:text-base">
          {product.name}
        </h3>
        <p className="line-clamp-1 text-xs text-ink/55">{product.subtitle}</p>
        <div className="flex items-baseline gap-2 pt-1">
          <span className="text-lg font-black">
            {formatPrice(product.price)}{" "}
            <span className="text-xs font-bold text-ink/60">ج.م</span>
          </span>
          {product.compareAtPrice && (
            <span className="text-xs text-ink/40 line-through">
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
        </div>
        {product.wholesalePrice != null && (
          <div className="flex items-center justify-between gap-2 border-t border-stone-100 pt-2 text-[11px]">
            <span className="font-bold text-ink/55">سعر الجملة</span>
            <span className="font-black text-gold-dark">
              {formatPrice(product.wholesalePrice)}{" "}
              <span className="text-[10px] font-bold text-ink/50">ج.م</span>
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
