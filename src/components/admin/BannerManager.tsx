"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Banner = { id: string; title: string; imageUrl: string; linkUrl: string; isActive: boolean; sortOrder: number };

export default function BannerManager({ banners }: { banners: Banner[] }) {
  const router = useRouter();
  const [title, setTitle] = useState(""); const [imageUrl, setImageUrl] = useState(""); const [linkUrl, setLinkUrl] = useState("");
  const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/banners", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, imageUrl, linkUrl }) });
      const data = await response.json();
      if (!response.ok || !data.ok) { setMessage(data.error || "فشل إضافة البانر."); return; }
      setTitle(""); setImageUrl(""); setLinkUrl(""); setMessage("تمت إضافة البانر."); router.refresh();
    } finally { setBusy(false); }
  }

  async function patch(id: string, values: Record<string, unknown>) {
    const response = await fetch(`/api/admin/banners/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
    const data = await response.json();
    if (!response.ok || !data.ok) { setMessage(data.error || "فشل تحديث البانر."); return; }
    router.refresh();
  }
  async function remove(id: string) {
    if (!window.confirm("حذف هذا البانر؟")) return;
    const response = await fetch(`/api/admin/banners/${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok || !data.ok) { setMessage(data.error || "فشل الحذف."); return; }
    router.refresh();
  }

  return <div className="space-y-6">
    <form onSubmit={create} className="grid gap-3 rounded-2xl bg-white p-5 shadow-card md:grid-cols-2">
      <label className="text-xs font-bold">عنوان البانر<input className="input mt-2" value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
      <label className="text-xs font-bold">رابط الصورة<input className="input mt-2" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} required /></label>
      <label className="text-xs font-bold md:col-span-2">رابط الانتقال (اختياري)<input className="input mt-2" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} /></label>
      <button disabled={busy} className="btn-primary w-fit disabled:opacity-50">{busy ? "جارٍ الإضافة..." : "إضافة بانر"}</button>
      {message && <p className="self-center text-xs font-bold">{message}</p>}
    </form>
    <div className="grid gap-4 md:grid-cols-2">
      {banners.map((banner) => <article key={banner.id} className="overflow-hidden rounded-2xl bg-white shadow-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={banner.imageUrl} alt={banner.title} className="aspect-[16/7] w-full object-cover" />
        <div className="space-y-3 p-4">
          <div className="font-black">{banner.title}</div><div className="break-all text-[10px] text-ink/45">{banner.imageUrl}</div>
          <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={banner.isActive} onChange={(e) => patch(banner.id, { isActive: e.target.checked })} /> نشط</label>
          <div className="flex flex-wrap gap-2"><button onClick={() => patch(banner.id, { sortOrder: banner.sortOrder - 1 })} className="rounded-full border px-3 py-1.5 text-xs">ترتيب لأعلى</button><button onClick={() => patch(banner.id, { sortOrder: banner.sortOrder + 1 })} className="rounded-full border px-3 py-1.5 text-xs">ترتيب لأسفل</button><button onClick={() => remove(banner.id)} className="rounded-full border border-red-200 px-3 py-1.5 text-xs text-red-700">حذف</button></div>
        </div>
      </article>)}
      {!banners.length && <p className="text-sm text-ink/45">لم تتم إضافة بانرات بعد.</p>}
    </div>
  </div>;
}
