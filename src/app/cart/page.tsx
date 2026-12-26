"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cartKey, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/products";
import { whatsappUrl } from "@/lib/contact";

export default function CartPage() {
  const items = useCart((s) => s.items);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);

  // Cart lives in localStorage (absent during SSR) — render a neutral
  // skeleton until mount so server and client HTML match exactly.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shipping = subtotal === 0 || subtotal >= 1500 ? 0 : 75;
  const total = subtotal + shipping;

  if (!mounted) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-sand" />
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="h-28 animate-pulse rounded-2xl bg-white shadow-card" />
            <div className="h-28 animate-pulse rounded-2xl bg-white shadow-card" />
          </div>
          <div className="h-64 animate-pulse rounded-2xl bg-white shadow-card" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-6xl">🛒</div>
        <h1 className="mt-4 text-2xl font-black">سلتك فارغة</h1>
        <p className="mt-2 text-sm text-ink/60">
          ابدأ التسوق وأضف ما يعجبك — الشحن مجاني فوق 1500 ج.م.
        </p>
        <Link href="/products" className="btn-primary mt-8">
          تصفّح المنتجات
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <h1 className="section-title mb-8">سلة التسوق</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => {
            const key = cartKey(item);
            return (
              <div key={key} className="card flex gap-4 p-4">
                <Link
                  href={`/product/${item.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sand"
                >
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xl">
                      ✨
                    </div>
                  )}
                </Link>

                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/product/${item.slug}`}
                        className="text-sm font-black hover:text-gold-dark"
                      >
                        {item.name}
                      </Link>
                      <div className="mt-1 text-[11px] font-bold text-ink/50">
                        {item.size && `المقاس: ${item.size}`}
                        {item.size && item.color && " • "}
                        {item.color && `اللون: ${item.color}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(key)}
                      className="text-xs font-bold text-ink/40 hover:text-red-500"
                    >
                      حذف
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-stone-200 bg-white">
                      <button
                        type="button"
                        className="h-9 w-9 font-black text-ink/60 hover:text-gold-dark"
                        onClick={() => setQty(key, item.qty - 1)}
                        aria-label="إنقاص"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-black">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        className="h-9 w-9 font-black text-ink/60 hover:text-gold-dark"
                        onClick={() => setQty(key, item.qty + 1)}
                        aria-label="زيادة"
                      >
                        +
                      </button>
                    </div>
                    <div className="text-sm font-black">
                      {formatPrice(item.price * item.qty)}{" "}
                      <span className="text-[11px] text-ink/50">ج.م</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="h-fit space-y-4 rounded-2xl bg-white p-6 shadow-card">
          <h2 className="text-base font-black">ملخص الطلب</h2>

          {/* Free-shipping progress */}
          <div className="rounded-xl bg-sand/80 p-3">
            <div className="text-[11px] font-bold leading-5 text-gold-dark">
              {shipping === 0 && subtotal > 0
                ? "🎉 حصلت على شحن مجاني!"
                : `أضف بقيمة ${formatPrice(Math.max(1500 - subtotal, 0))} ج.م للحصول على شحن مجاني`}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-gold transition-all duration-700"
                style={{
                  width: `${Math.min((subtotal / 1500) * 100, 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-ink/70">
              <span>المجموع الفرعي</span>
              <span className="font-bold">{formatPrice(subtotal)} ج.م</span>
            </div>
            <div className="flex justify-between text-ink/70">
              <span>الشحن</span>
              <span className="font-bold">
                {shipping === 0 ? "مجاني ✓" : `${shipping} ج.م`}
              </span>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-black">
              <span>الإجمالي</span>
              <span>{formatPrice(total)} ج.م</span>
            </div>
          </div>

          <Link href="/checkout" className="btn-primary w-full">
            إتمام الشراء
          </Link>
          <button
            type="button"
            onClick={() => {
              const lines = [
                "طلب من السلة عبر الموقع:",
                ...items.map(
                  (i) =>
                    `- ${i.name} ×${i.qty}${i.size ? ` (مقاس ${i.size})` : ""} — ${formatPrice(i.price * i.qty)} ج.م`
                ),
                `الإجمالي: ${formatPrice(total)} ج.م`,
                `${window.location.origin}/cart`,
              ];
              window.open(
                whatsappUrl(lines.join("\n")),
                "_blank",
                "noopener"
              );
            }}
            className="w-full rounded-full border-2 border-[#25D366] bg-white px-7 py-3 text-sm font-bold text-[#128C7E] transition hover:bg-[#25D366] hover:text-white active:scale-[0.97]"
          >
            💬 اطلب السلة عبر واتساب
          </button>
          <Link
            href="/products"
            className="block w-full text-center text-xs font-bold text-ink/50 hover:text-gold-dark"
          >
            متابعة التسوق
          </Link>
        </div>
      </div>
    </div>
  );
}
