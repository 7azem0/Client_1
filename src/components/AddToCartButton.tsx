"use client";

import { useState } from "react";
import { useCart } from "@/lib/cart";
import { formatPrice, type Product } from "@/lib/products";

const WA_NUMBER = "201149496290";

export default function AddToCartButton({ product }: { product: Product }) {
  const add = useCart((s) => s.add);
  const [size, setSize] = useState(product.sizes?.[0]);
  const [color, setColor] = useState(product.colors?.[0]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  function handleAdd() {
    add({
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.image,
      size,
      color,
      qty,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="space-y-5">
      {product.sizes && product.sizes.length > 0 && (
        <div>
          <div className="label">المقاس</div>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`min-w-11 rounded-xl border px-3.5 py-2 text-sm font-bold transition ${
                  size === s
                    ? "border-ink bg-ink text-cream"
                    : "border-stone-200 bg-white hover:border-gold"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {product.colors && product.colors.length > 0 && (
        <div>
          <div className="label">اللون</div>
          <div className="flex flex-wrap gap-2">
            {product.colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                  color === c
                    ? "border-ink bg-ink text-cream"
                    : "border-stone-200 bg-white hover:border-gold"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="label">الكمية</div>
        <div className="inline-flex items-center rounded-xl border border-stone-200 bg-white">
          <button
            type="button"
            className="h-11 w-11 text-lg font-black text-ink/70 hover:text-gold-dark"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="إنقاص"
          >
            −
          </button>
          <span className="w-10 text-center text-sm font-black">{qty}</span>
          <button
            type="button"
            className="h-11 w-11 text-lg font-black text-ink/70 hover:text-gold-dark"
            onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
            aria-label="زيادة"
          >
            +
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={handleAdd}
        disabled={product.stock === 0}
        className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-40"
      >
        {product.stock === 0 ? "نفدت الكمية" : added ? "تمت الإضافة ✓" : "أضف إلى السلة"}
      </button>

      {product.stock > 0 && (
        <button
          type="button"
          onClick={() => {
            const lines = [
              `طلب من الموقع: ${product.name}`,
              `الرابط: ${window.location.origin}/product/${product.slug}`,
              size ? `المقاس: ${size}` : "",
              color ? `اللون: ${color}` : "",
              `الكمية: ${qty}`,
              `الإجمالي: ${formatPrice(product.price * qty)} ج.م`,
            ].filter(Boolean);
            window.open(
              `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`,
              "_blank",
              "noopener"
            );
          }}
          className="w-full rounded-full border-2 border-[#25D366] bg-white px-7 py-3 text-sm font-bold text-[#128C7E] transition hover:bg-[#25D366] hover:text-white active:scale-[0.97]"
        >
          💬 اطلب عبر واتساب مباشرة
        </button>
      )}

      <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold text-ink/60">
        <div className="rounded-xl bg-sand/70 px-2 py-3">🚚 شحن سريع</div>
        <div className="rounded-xl bg-sand/70 px-2 py-3">↩️ إرجاع 14 يوم</div>
        <div className="rounded-xl bg-sand/70 px-2 py-3">🔒 دفع آمن</div>
      </div>
    </div>
  );
}
