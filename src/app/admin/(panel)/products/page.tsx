import { getProducts } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";
import ProductStockRow from "@/components/admin/ProductStockRow";

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await getProducts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black">المنتجات والمخزون</h1>
        <p className="mt-1 text-sm text-ink/55">
          {products.length} منتج — عدّل المخزون والسعر والميزة مباشرة
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
        <table className="w-full min-w-[720px] text-right text-xs">
          <thead className="bg-sand/60 text-[11px] font-black text-ink/60">
            <tr>
              <th className="px-4 py-3">المنتج</th>
              <th className="px-4 py-3">المخزون</th>
              <th className="px-4 py-3">السعر (ج.م)</th>
              <th className="px-4 py-3">مميز</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {products.map((p) => (
              <ProductStockRow
                key={p.id}
                id={p.id}
                name={p.name}
                slug={p.slug}
                stock={p.stock}
                price={p.price}
                featured={p.featured}
              />
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] leading-5 text-ink/45">
        التغييرات تنعكس فورًا على صفحات المتجر (المخزون يُقرأ من الخادم في كل
        طلب).
      </p>
    </div>
  );
}
