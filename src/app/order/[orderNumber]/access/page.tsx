"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

export default function OrderAccessRecoveryPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = params.orderNumber;
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function recover(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setError(data.error || "تعذر استعادة الوصول");
        return;
      }
      router.push(`/order/${encodeURIComponent(orderNumber)}`);
      router.refresh();
    } catch {
      setError("تعذر الاتصال بالخادم، حاول مرة أخرى");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <form onSubmit={recover} className="card p-6">
        <h1 className="text-xl font-black">استعادة الوصول لطلب ضيف</h1>
        <p className="mt-3 text-sm leading-7 text-ink/60">
          أدخل رقم الهاتف المسجل في الطلب. لن يتم ربط الطلب بحسابك أو تغيير
          ملكيته تلقائيًا.
        </p>
        <label className="label mt-5" htmlFor="recovery-phone">رقم الهاتف</label>
        <input
          id="recovery-phone"
          className="input"
          dir="ltr"
          inputMode="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="01xxxxxxxxx"
          required
        />
        {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-600">{error}</p>}
        <button disabled={busy} className="btn-primary mt-5 w-full disabled:opacity-50">
          {busy ? "جارٍ التحقق..." : "استعادة الوصول"}
        </button>
        <Link href="/" className="mt-5 inline-block text-xs font-bold text-ink/45">العودة للمتجر</Link>
      </form>
    </div>
  );
}
