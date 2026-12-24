import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import BannerManager from "@/components/admin/BannerManager";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  await requireAdmin();
  const banners = await prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return <div className="space-y-6">
    <header><h1 className="text-2xl font-black">محتوى واجهة المتجر</h1><p className="mt-1 text-sm text-ink/55">إدارة صور وعناوين البانرات التي تظهر في واجهة المتجر الرئيسية.</p></header>
    <BannerManager banners={banners.map((b) => ({ id: b.id, title: b.title, imageUrl: b.imageUrl, linkUrl: b.linkUrl ?? "", isActive: b.isActive, sortOrder: b.sortOrder }))} />
  </div>;
}
