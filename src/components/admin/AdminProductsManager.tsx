"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type ProductRow = {
  id: string; name: string; slug: string; price: number; wholesalePrice: number | null; featured: boolean;
  visibility: "ACTIVE" | "HIDDEN"; archivedAt: string | null;
  images: { url: string }[];
  variants: { id: string; size: string | null; color: string | null; stock: number }[];
  categories: { category: { name: string; slug: string } }[];
};
type CategoryOption = { id: string; name: string; slug: string };

export default function AdminProductsManager({
  products: initialProducts, categories,
}: { products: ProductRow[]; categories: CategoryOption[] }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: "", slug: "", description: "", price: "", wholesalePrice: "", stock: "0",
    imageUrl: "", categorySlug: "", categoryName: "", newCategorySlug: "", size: "", color: "",
  });

  async function createProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    startTransition(async () => {
      const response = await fetch("/api/admin/products", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          wholesalePrice: form.wholesalePrice === "" ? null : Number(form.wholesalePrice),
          stock: Number(form.stock),
          featured: false,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) { setMessage(data.error || "فشل إنشاء المنتج."); return; }
      setForm({ name: "", slug: "", description: "", price: "", wholesalePrice: "", stock: "0", imageUrl: "", categorySlug: "", categoryName: "", newCategorySlug: "", size: "", color: "" });
      setMessage("تمت إضافة المنتج.");
      router.refresh();
    });
  }

  async function updateProduct(productId: string, patch: Record<string, unknown>) {
    setMessage("");
    const response = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await response.json();
    if (!response.ok || !data.ok) { setMessage(data.error || "فشل تحديث المنتج."); return; }
    setMessage("تم حفظ التعديلات.");
    router.refresh();
  }

  async function archiveProduct(product: ProductRow) {
    if (!window.confirm(`إخفاء المنتج «${product.name}» من المتجر؟ لن يتم حذف سجلات الطلبات.`)) return;
    const response = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok || !data.ok) { setMessage(data.error || "فشل إخفاء المنتج."); return; }
    setMessage("تم إخفاء المنتج مع الاحتفاظ بسجلاته.");
    router.refresh();
  }

  return (
    <div className="space-y-8" dir="rtl">
      <section className="rounded-2xl bg-white p-5 shadow-card md:p-6">
        <h2 className="text-lg font-black">إضافة منتج جديد</h2>
        <p className="mt-1 text-xs text-ink/55">أدخل البيانات الأساسية. يمكن تعديل الأسعار والمخزون والصورة بعد الإضافة.</p>
        <form onSubmit={createProduct} className="mt-5 grid gap-4 md:grid-cols-2">
          <Field label="اسم المنتج" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
          <Field label="الرابط (Slug) — اختياري" value={form.slug} onChange={(v) => setForm({ ...form, slug: v })} />
          <Field label="السعر بالجنيه" type="number" value={form.price} onChange={(v) => setForm({ ...form, price: v })} required />
          <Field label="سعر الجملة بالجنيه (اختياري)" type="number" value={form.wholesalePrice} onChange={(v) => setForm({ ...form, wholesalePrice: v })} />
          <Field label="المخزون المبدئي" type="number" value={form.stock} onChange={(v) => setForm({ ...form, stock: v })} />
          <Field label="رابط الصورة" value={form.imageUrl} onChange={(v) => setForm({ ...form, imageUrl: v })} />
          <label className="block text-xs font-bold text-ink/70">التصنيف *
            <select className="input mt-2" value={form.categorySlug} onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}>
              <option value="">بدون تصنيف</option>
              {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
            </select>
          </label>
          <Field label="اسم تصنيف جديد (اختياري)" value={form.categoryName} onChange={(v) => setForm({ ...form, categoryName: v, categorySlug: "" })} />
          <Field label="رابط التصنيف الجديد (اختياري)" value={form.newCategorySlug} onChange={(v) => setForm({ ...form, newCategorySlug: v })} />
          <Field label="المقاس (اختياري)" value={form.size} onChange={(v) => setForm({ ...form, size: v })} />
          <Field label="اللون (اختياري)" value={form.color} onChange={(v) => setForm({ ...form, color: v })} />
          <label className="block text-xs font-bold text-ink/70 md:col-span-2">الوصف
            <textarea className="input mt-2 min-h-24" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <div className="md:col-span-2">
            <button disabled={busy} className="btn-primary disabled:opacity-50">{busy ? "جارٍ الحفظ..." : "إضافة المنتج"}</button>
          </div>
        </form>
      </section>

      {message && <div role="status" className="rounded-xl bg-amber-50 p-3 text-sm font-bold text-ink">{message}</div>}

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div><h2 className="text-lg font-black">كتالوج المنتجات</h2><p className="text-xs text-ink/55">{initialProducts.length} منتج</p></div>
        </div>
        {initialProducts.map((product) => (
          <ProductEditor key={product.id} product={product} onSave={updateProduct} onArchive={archiveProduct} />
        ))}
        {initialProducts.length === 0 && <div className="rounded-2xl bg-white p-10 text-center text-sm text-ink/50">لا توجد منتجات في قاعدة البيانات.</div>}
      </section>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: {
  label: string; value: string; onChange: (value: string) => void; type?: "text" | "number"; required?: boolean;
}) {
  return <label className="block text-xs font-bold text-ink/70">{label}
    <input className="input mt-2" type={type} value={value} required={required} min={type === "number" ? 0 : undefined}
      onChange={(e) => onChange(e.target.value)} />
  </label>;
}

function ProductEditor({ product, onSave, onArchive }: {
  product: ProductRow;
  onSave: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onArchive: (product: ProductRow) => Promise<void>;
}) {
  const [name, setName] = useState(product.name);
  const [price, setPrice] = useState(String(product.price));
  const [wholesalePrice, setWholesalePrice] = useState(product.wholesalePrice == null ? "" : String(product.wholesalePrice));
  const [imageUrl, setImageUrl] = useState(product.images[0]?.url ?? "");
  const [featured, setFeatured] = useState(product.featured);
  const [newSize, setNewSize] = useState("");
  const [newColor, setNewColor] = useState("");
  const [newStock, setNewStock] = useState("0");
  const [stocks, setStocks] = useState<Record<string, string>>(
    Object.fromEntries(product.variants.map((v) => [v.id, String(v.stock)])),
  );
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

  async function saveChanges() {
    await onSave(product.id, {
      name,
      price: Number(price),
      wholesalePrice: wholesalePrice === "" ? null : Number(wholesalePrice),
      imageUrl,
      featured,
      variants: product.variants.map((v) => ({ id: v.id, stock: Number(stocks[v.id]) })),
      newVariants: newSize.trim() || newColor.trim()
        ? [{ size: newSize.trim(), color: newColor.trim(), stock: Number(newStock) }]
        : [],
    });
    setNewSize("");
    setNewColor("");
    setNewStock("0");
  }

  return (
    <article className="rounded-2xl bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-black">{product.name}</div>
          <div className="mt-1 text-[11px] text-ink/45" dir="ltr">{product.slug}</div>
          <div className="mt-2 flex flex-wrap gap-2 text-[10px]">
            <span className={`rounded-full px-2.5 py-1 font-bold ${product.visibility === "ACTIVE" ? "bg-green-100 text-green-800" : "bg-stone-100 text-stone-600"}`}>{product.visibility === "ACTIVE" ? "ظاهر بالمتجر" : "مخفي"}</span>
            <span className="rounded-full bg-sand px-2.5 py-1 font-bold">المخزون: {totalStock}</span>
            {product.categories.map((c) => <span key={c.category.slug} className="rounded-full bg-sand px-2.5 py-1">{c.category.name}</span>)}
          </div>
        </div>
        <button type="button" onClick={() => onArchive(product)} className="rounded-full border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50">إخفاء المنتج</button>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <Field label="اسم المنتج" value={name} onChange={setName} />
        <Field label="السعر بالجنيه" type="number" value={price} onChange={setPrice} />
        <Field label="سعر الجملة بالجنيه (اختياري)" type="number" value={wholesalePrice} onChange={setWholesalePrice} />
        <Field label="رابط الصورة الرئيسية" value={imageUrl} onChange={setImageUrl} />
      </div>
      {product.variants.length > 0 && (
        <div className="mt-4 rounded-xl bg-stone-50 p-3">
          <div className="mb-2 text-xs font-black">المخزون حسب المتغير</div>
          <div className="flex flex-wrap gap-3">
            {product.variants.map((variant) => (
              <label key={variant.id} className="flex items-center gap-2 text-xs">
                <span>{[variant.size, variant.color].filter(Boolean).join(" / ") || "الافتراضي"}</span>
                <input className="w-20 rounded-lg border border-stone-200 p-2 text-center" type="number" min={0}
                  value={stocks[variant.id] ?? "0"} onChange={(e) => setStocks({ ...stocks, [variant.id]: e.target.value })} />
              </label>
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 grid gap-3 rounded-xl border border-dashed border-stone-300 p-3 md:grid-cols-3">
        <Field label="إضافة مقاس جديد" value={newSize} onChange={setNewSize} />
        <Field label="إضافة لون جديد" value={newColor} onChange={setNewColor} />
        <Field label="مخزون المتغير الجديد" type="number" value={newStock} onChange={setNewStock} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> منتج مميز</label>
        <button type="button" onClick={saveChanges} className="rounded-full bg-ink px-4 py-2 text-xs font-black text-white hover:bg-gold hover:text-ink">حفظ التعديلات</button>
        <button type="button" onClick={() => onSave(product.id, { visibility: product.visibility === "ACTIVE" ? "HIDDEN" : "ACTIVE" })}
          className="rounded-full border border-stone-200 px-4 py-2 text-xs font-bold">{product.visibility === "ACTIVE" ? "إخفاء مؤقت" : "إظهار بالمتجر"}</button>
      </div>
    </article>
  );
}
