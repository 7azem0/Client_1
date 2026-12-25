import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import VideoManager from "@/components/admin/VideoManager";

export const dynamic = "force-dynamic";

export default async function AdminVideosPage() {
  await requireAdmin();
  const videos = await prisma.homepageVideo.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return <div className="space-y-6">
    <header><h1 className="text-2xl font-black">فيديوهات الواجهة</h1><p className="mt-1 text-sm text-ink/55">حتى 10 فيديوهات تظهر كشريط في الصفحة الرئيسية. الروابط المدعومة: ملف mp4 مباشر أو YouTube أو Vimeo — اضغط على الفيديو في الواجهة ليُشغَّل داخل نافذة.</p></header>
    <VideoManager videos={videos.map((v) => ({ id: v.id, title: v.title, url: v.url, thumbnailUrl: v.thumbnailUrl, isActive: v.isActive, sortOrder: v.sortOrder }))} maxReached={videos.length >= 10} />
  </div>;
}
