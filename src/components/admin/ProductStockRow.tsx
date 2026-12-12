"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/products";

export default function ProductStockRow({
  id,
  name,
  slug,
  stock,
  price,
  featured,
}: {
  id: string;
  name: string;
  slug: string;
  stock: number;
  price: number;
  featured?: boolean;
}) {
  const router = useRouter();
  const [nextStock, setNextStock] = useState(String(stock));
  const [nextPrice, setNextPrice] = useState(String(price));
  const [isFeatured, setIsFeatured] = useState(!!featured);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  function save(patch: { stock?: number; price?: number; featured?: boolean }) {
    setMsg("");
    startTransition(async () => {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        setMsg("❌ فشل الحفظ");
        return;
      }
      setMsg("✓ تم الحفظ");
      router.refresh();
      setTimeout(() => setMsg(""), 1500);
    });
  }

  return (
    <tr className="hover:bg-stone-50">
      <td className="px-4 py-3">
        <div className="font-black">{name}</div>
        <div className="text-[10px] text-ink/40" dir="ltr">
          {slug}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1.5">
          <input
            className="w-20 rounded-lg border border-stone-200 px-2 py-1.5 text-center text-xs font-bold"
            dir="ltr"
            type="number"
            min={0}
            value={nextStock}
            onChange={(e) => setNextStock(e.target.value)}
          />
          <button
            type="button"
            disabled={pending}
            onClick={() => save({ stock: Number(nextStock) })}
            className="rounded-lg bg-ink px-2.5 py-1.5 text-[10px] font-black text-cream transition hover:bg-gold hover:text-ink disabled:opacity-50"
          >
            حفظ
          </button>
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1.5">
          <input
            className="w-24 rounded-lg border border-stone-200 px-2 py-1.5 text-center text-xs font-bold"
            dir="ltr"
            type="number"
            min={1}
            value={nextPrice}
            onChange={(e) => setNextPrice(e.target.value)}
          />
          <button
            type="button"
            disabled={pending}
            onClick={() => save({ price: Number(nextPrice) })}
            className="rounded-lg bg-ink px-2.5 py-1.5 text-[10px] font-black text-cream transition hover:bg-gold hover:text-ink disabled:opacity-50"
          >
            حفظ
          </button>
        </div>
        <div className="mt-1 text-[10px] text-ink/40">
          المعروض: {formatPrice(price)} ج.م
        </div>
      </td>
      <td className="px-4 py-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setIsFeatured(!isFeatured);
            save({ featured: !isFeatured });
          }}
          className={`rounded-full px-3 py-1.5 text-[10px] font-black transition ${
            isFeatured
              ? "bg-gold text-ink"
              : "bg-stone-200 text-ink/50 hover:bg-stone-300"
          }`}
        >
          {isFeatured ? "مميز ✓" : "غير مميز"}
        </button>
      </td>
      <td className="px-4 py-3 text-[10px] font-bold text-green-700">{msg}</td>
    </tr>
  );
}
