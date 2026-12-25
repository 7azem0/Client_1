"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Video = { id: string; title: string; url: string; thumbnailUrl: string | null; isActive: boolean; sortOrder: number };

function thumbnailFor(video: Video): string | null {
  if (video.thumbnailUrl) return video.thumbnailUrl;
  const match = video.url.match(/youtu\.be\/([\w-]{6,})/) ||
    video.url.match(/[?&]v=([\w-]{6,})/) ||
    video.url.match(/\/embed\/([\w-]{6,})/) ||
    video.url.match(/\/shorts\/([\w-]{6,})/);
  if (match) return `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`;
  return null;
}

export default function VideoManager({ videos, maxReached }: { videos: Video[]; maxReached: boolean }) {
  const router = useRouter();
  const [title, setTitle] = useState(""); const [url, setUrl] = useState(""); const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, url, thumbnailUrl }) });
      const data = await response.json();
      if (!response.ok || !data.ok) { setMessage(data.error || "فشل إضافة الفيديو."); return; }
      setTitle(""); setUrl(""); setThumbnailUrl(""); setMessage("تمت إضافة الفيديو."); router.refresh();
    } finally { setBusy(false); }
  }

  async function patch(id: string, values: Record<string, unknown>) {
    const response = await fetch(`/api/admin/videos/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
    const data = await response.json();
    if (!response.ok || !data.ok) { setMessage(data.error || "فشل تحديث الفيديو."); return; }
    router.refresh();
  }
  async function remove(id: string) {
    if (!window.confirm("حذف هذا الفيديو؟")) return;
    const response = await fetch(`/api/admin/videos/${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok || !data.ok) { setMessage(data.error || "فشل الحذف."); return; }
    router.refresh();
  }

  return <div className="space-y-6">
    <form onSubmit={create} className="grid gap-3 rounded-2xl bg-white p-5 shadow-card md:grid-cols-2">
      <label className="text-xs font-bold">عنوان الفيديو<input className="input mt-2" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} /></label>
      <label className="text-xs font-bold">رابط الفيديو (mp4 / YouTube / Vimeo)<input className="input mt-2" value={url} onChange={(e) => setUrl(e.target.value)} required placeholder="https://..." dir="ltr" /></label>
      <label className="text-xs font-bold md:col-span-2">رابط صورة مصغّرة (اختياري — تُستخدم صورة يوتيوب تلقائيًا)<input className="input mt-2" value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} placeholder="https://..." dir="ltr" /></label>
      <button disabled={busy || maxReached} className="btn-primary w-fit disabled:opacity-50">{busy ? "جارٍ الإضافة..." : "إضافة فيديو"}</button>
      {message && <p className="self-center text-xs font-bold">{message}</p>}
      {maxReached && <p className="self-center text-xs font-bold text-gold-dark">تم الوصول للحد الأقصى (10 فيديوهات) — احذف واحدًا لإضافة آخر.</p>}
    </form>
    <div className="grid gap-4 md:grid-cols-3">
      {videos.map((video) => { const thumb = thumbnailFor(video); return <article key={video.id} className="space-y-3 rounded-2xl bg-white p-4 shadow-card">
        <div className="aspect-video overflow-hidden rounded-xl bg-ink">
          {thumb
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={thumb} alt={video.title} className="h-full w-full object-cover" />
            : <div className="flex h-full w-full items-center justify-center text-cream">▶</div>}
        </div>
        <div className="font-black">{video.title}</div><div className="break-all text-[10px] text-ink/45" dir="ltr">{video.url}</div>
        <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={video.isActive} onChange={(e) => patch(video.id, { isActive: e.target.checked })} /> نشط</label>
        <div className="flex flex-wrap gap-2"><button onClick={() => patch(video.id, { sortOrder: video.sortOrder - 1 })} className="rounded-full border px-3 py-1.5 text-xs">ترتيب لأعلى</button><button onClick={() => patch(video.id, { sortOrder: video.sortOrder + 1 })} className="rounded-full border px-3 py-1.5 text-xs">ترتيب لأسفل</button><button onClick={() => remove(video.id)} className="rounded-full border border-red-200 px-3 py-1.5 text-xs text-red-700">حذف</button></div>
      </article>; })}
      {!videos.length && <p className="text-sm text-ink/45">لم تتم إضافة فيديوهات بعد.</p>}
    </div>
  </div>;
}
