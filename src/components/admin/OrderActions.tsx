"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ACTION_LABELS, type Action } from "@/lib/orderState";

const actionStyles: Record<string, string> = {
  confirm: "bg-ink text-cream hover:bg-gold hover:text-ink",
  pack: "bg-indigo-600 text-white hover:bg-indigo-500",
  ship: "bg-cyan-600 text-white hover:bg-cyan-500",
  deliver: "bg-green-600 text-white hover:bg-green-500",
  cancel: "bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50",
  refund: "bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50",
};

export default function OrderActions({
  orderNumber,
  actions,
}: {
  orderNumber: string;
  actions: Action[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  function run(action: Action) {
    setError("");
    startTransition(async () => {
      const res = await fetch(
        `/api/admin/orders/${orderNumber}/status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, note }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "فشل تنفيذ الإجراء");
        return;
      }
      setNote("");
      router.refresh();
    });
  }

  if (actions.length === 0) {
    return (
      <div className="rounded-xl bg-stone-100 p-4 text-xs font-bold text-ink/50">
        لا توجد إجراءات متاحة في هذه الحالة — الطلب مغلق.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="label" htmlFor="admin-note">
          ملاحظة (اختياري)
        </label>
        <input
          id="admin-note"
          className="input"
          placeholder="مثال: تم الاتصال بالعميل وتأكيد العنوان"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <button
            key={a}
            type="button"
            disabled={pending}
            onClick={() => run(a)}
            className={`rounded-full px-4 py-2.5 text-xs font-black transition disabled:opacity-50 ${
              actionStyles[a] ?? "bg-ink text-cream hover:bg-gold hover:text-ink"
            }`}
          >
            {ACTION_LABELS[a]}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-600">
          {error}
        </div>
      )}

      <p className="text-[11px] leading-5 text-ink/45">
        كل إجراء يحدّث حالة الطلب ويرسل إشعار بريد + واتساب تجريبي للعميل
        (معروض في قسم الإشعارات).
      </p>
    </div>
  );
}
