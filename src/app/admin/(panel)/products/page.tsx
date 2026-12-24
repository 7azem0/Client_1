import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import AdminProductsManager from "@/components/admin/AdminProductsManager";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();
  const [records, categories] = await Promise.all([
    prisma.product.findMany({
      where: { archivedAt: null },
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: { orderBy: [{ size: "asc" }, { color: "asc" }] },
        categories: { include: { category: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
    }),
    prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  const products = records.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: Number(product.price),
    featured: product.featured,
    visibility: product.visibility,
    archivedAt: product.archivedAt?.toISOString() ?? null,
    images: product.images.map((image) => ({ url: image.url })),
    variants: product.variants.map((variant) => ({
      id: variant.id, size: variant.size, color: variant.color, stock: variant.stock,
    })),
    categories: product.categories.map((item) => ({
      category: { name: item.category.name, slug: item.category.slug },
    })),
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-black">إدارة المنتجات والمخزون</h1>
        <p className="mt-1 text-sm text-ink/55">
          إدارة كتالوج قاعدة البيانات: إضافة المنتجات وتعديل السعر والصورة والمخزون والظهور بالمتجر.
        </p>
        <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-900">
          تنبيه: مسار إنشاء الطلب الحالي ما زال يخصم المخزون من ملف التوافق JSON، وليس من متغيرات المخزون في PostgreSQL. راجع المخزون بعد الطلبات؛ ترحيل دورة الطلب والمخزون بالكامل إلى قاعدة البيانات ما زال مطلوبًا قبل النشر.
        </p>
      </header>
      <AdminProductsManager products={products} categories={categories} />
    </div>
  );
}
