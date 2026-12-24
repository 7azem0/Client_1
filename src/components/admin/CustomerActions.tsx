"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CustomerActions({ id, isActive }: { id: string; isActive: boolean }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function toggle() {
    if (busy) return;
    const next = !isActive;
    if (!window.confirm(next ? "إعادة تفعيل حساب العميل؟" : "تعطيل حساب العميل وإلغاء جلساته الحالية؟")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/customers/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: next }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) { window.alert(data.error || "فشل تحديث الحساب."); return; }
      router.refresh();
    } finally { setBusy(false); }
  }
  return <button disabled={busy} onClick={toggle} className="rounded-full border border-stone-200 px-3 py-1.5 text-[10px] font-bold disabled:opacity-50">{busy ? "..." : isActive ? "تعطيل" : "تفعيل"}</button>;
}
