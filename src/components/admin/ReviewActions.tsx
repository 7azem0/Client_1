"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReviewActions({ id, status }: { id: string; status: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function moderate(next: "APPROVED" | "REJECTED") {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/reviews/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) { window.alert(data.error || "تعذّر تحديث التقييم."); return; }
      router.refresh();
    } finally { setBusy(false); }
  }
  return <div className="mt-4 flex gap-2">
    <button disabled={busy || status === "APPROVED"} onClick={() => moderate("APPROVED")} className="rounded-full bg-green-700 px-4 py-2 text-xs font-black text-white disabled:opacity-40">اعتماد</button>
    <button disabled={busy || status === "REJECTED"} onClick={() => moderate("REJECTED")} className="rounded-full border border-red-200 px-4 py-2 text-xs font-black text-red-700 disabled:opacity-40">رفض</button>
  </div>;
}
