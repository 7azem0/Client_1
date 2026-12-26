"use client";
import { useState } from "react";

type Method = { id: string; label: string; hint: string; enabled: boolean };
export default function StoreSettingsForm({ shipping, paymentMethods }: {
  shipping: { freeShippingThreshold: number; flatShipping: number }; paymentMethods: Method[];
}) {
  const [threshold, setThreshold] = useState(String(shipping.freeShippingThreshold));
  const [flat, setFlat] = useState(String(shipping.flatShipping));
  const [methods, setMethods] = useState(paymentMethods);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shipping: { freeShippingThreshold: Number(threshold), flatShipping: Number(flat) },
          paymentMethods: methods.map(({ id, enabled }) => ({ id, enabled })),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) { setMessage(data.error || "فشل حفظ الإعدادات."); return; }
      setMessage("تم حفظ الإعدادات. ستُستخدم القيم الجديدة في حساب الطلبات.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={save} className="space-y-6">
    <section className="rounded-2xl bg-white p-5 shadow-card">
      <h2 className="font-black">إعدادات الشحن</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="text-xs font-bold">حد الشحن المجاني (ج.م)
          <input className="input mt-2" type="number" min="0" value={threshold} onChange={(e) => setThreshold(e.target.value)} required />
        </label>
        <label className="text-xs font-bold">رسوم الشحن الثابتة (ج.م)
          <input className="input mt-2" type="number" min="0" value={flat} onChange={(e) => setFlat(e.target.value)} required />
        </label>
      </div>
    </section>
    <section className="rounded-2xl bg-white p-5 shadow-card">
      <h2 className="font-black">طرق الدفع المتاحة</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {methods.map((method) => <label key={method.id} className="flex items-start gap-3 rounded-xl border border-stone-200 p-4">
          <input type="checkbox" checked={method.enabled} onChange={(e) => setMethods((current) => current.map((item) => item.id === method.id ? { ...item, enabled: e.target.checked } : item))} />
          <span><span className="block text-sm font-black">{method.label}</span><span className="mt-1 block text-xs text-ink/50">{method.hint}</span></span>
        </label>)}
      </div>
      <p className="mt-3 text-[11px] text-ink/45">تظهر البطاقة للعملاء فقط بعد إعداد مفاتيح Paymob الحقيقية على الخادم. لا ترفع مفاتيح أو HMAC secret من هذه الشاشة؛ InstaPay وVodafone Cash يظلان تحويلًا يدويًا مع إيصال ومراجعة.</p>
    </section>
    {message && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm font-bold">{message}</p>}
    <button disabled={busy} className="btn-primary disabled:opacity-50">{busy ? "جارٍ الحفظ..." : "حفظ الإعدادات"}</button>
  </form>;
}
