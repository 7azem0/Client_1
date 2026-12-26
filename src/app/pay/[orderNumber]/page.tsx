"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { formatPrice } from "@/lib/products";
import { MANUAL_PAYMENT_DISPLAY_NUMBER } from "@/lib/contact";

type OrderInfo = {
  total: number;
  status: string;
  payment?: string;
};

const PAYMENT_LABELS: Record<string, string> = {
  cod: "الدفع عند الاستلام",
  instapay: "إنستاباي",
  vodafone: "فودافون كاش",
  card: "بطاقة بنكية عبر Paymob",
};

// InstaPay and Vodafone Cash wallet only — never the customer WhatsApp number.
const MANUAL_DESTINATION = MANUAL_PAYMENT_DISPLAY_NUMBER;
const MAX_PROOF_SIZE = 5 * 1024 * 1024;

export default function PayPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = params.orderNumber;

  const [loadingOrder, setLoadingOrder] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [customerReference, setCustomerReference] = useState("");

  const loadOrder = useCallback(async () => {
    setLoadingOrder(true);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.order) {
        setOrder(null);
        setError("تعذر عرض الطلب. قد يكون رابط الوصول منتهيًا أو غير صحيح.");
        return;
      }
      setOrder(data.order);
      setError("");
    } catch {
      setOrder(null);
      setError("تعذر الاتصال بالخادم، حاول مرة أخرى");
    } finally {
      setLoadingOrder(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const method = order?.payment ?? "";
  const awaitingPayment = order?.status === "PENDING_PAYMENT";

  async function startCardPayment() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/payments/paymob/intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || typeof data.checkoutUrl !== "string") {
        throw new Error(data.error || "تعذر بدء الدفع بالبطاقة");
      }
      const checkout = new URL(data.checkoutUrl);
      if (checkout.protocol !== "https:" || !/(^|\.)paymob\.com$/i.test(checkout.hostname)) {
        throw new Error("رابط الدفع غير آمن");
      }
      // Card details are entered only on Paymob-hosted checkout.
      window.location.assign(checkout.toString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر الاتصال ببوابة الدفع");
      setBusy(false);
    }
  }

  async function uploadProof(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      setError("اختر صورة أو ملف PDF لإيصال التحويل");
      return;
    }
    if (file.size > MAX_PROOF_SIZE) {
      setError("حجم الإيصال أكبر من 5 MB");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const form = new FormData();
      form.set("proof", file);
      form.set("customerReference", customerReference);
      const response = await fetch(`/api/payments/manual/${encodeURIComponent(orderNumber)}/proof`, {
        method: "POST",
        body: form,
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "تعذر رفع الإيصال");
      }
      setFile(null);
      setCustomerReference("");
      setNotice("تم إرسال الإيصال بنجاح. سيبقى الطلب بانتظار مراجعة المدير وتأكيد الدفع.");
      await loadOrder();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر رفع الإيصال");
    } finally {
      setBusy(false);
    }
  }

  if (loadingOrder) {
    return <div className="mx-auto max-w-md px-4 py-16"><div className="card p-6 text-center text-sm text-ink/55">جارٍ تحميل الطلب...</div></div>;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="card p-6 text-center">
          <h1 className="text-xl font-black">الدفع غير متاح</h1>
          <p role="alert" className="mt-3 text-sm leading-7 text-red-600">{error}</p>
          <Link href={`/order/${encodeURIComponent(orderNumber)}/access`} className="btn-outline mt-5 inline-flex">استعادة الوصول</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sand text-2xl">🛡️</div>
          <h1 className="mt-4 text-xl font-black">إتمام الدفع</h1>
          <p className="mt-2 text-xs leading-6 text-ink/55">
            رقم الطلب: <span dir="ltr" className="font-black text-gold-dark">{orderNumber}</span>
          </p>
          <div className="mt-4 rounded-xl bg-sand/70 p-4 text-xs font-bold text-ink/70">
            المبلغ: <span className="font-black text-ink">{formatPrice(order.total)} ج.م</span>
            <span className="mx-2">•</span>
            {PAYMENT_LABELS[method] ?? "—"}
          </div>
        </div>

        {error && <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-600">{error}</div>}
        {notice && <div role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-xs font-bold leading-6 text-green-700">{notice}</div>}

        {!awaitingPayment ? (
          <div className="mt-6 text-center">
            <p className="text-sm font-bold text-ink/70">حالة الطلب: {order.status}</p>
            <Link href={`/order/${encodeURIComponent(orderNumber)}`} className="btn-primary mt-5 inline-flex">عرض حالة الطلب</Link>
          </div>
        ) : (
          <>
            {method === "card" && (
              <div className="mt-6 rounded-xl bg-white p-4 text-right text-xs font-bold leading-6 text-ink/70 ring-1 ring-gold/40">
                <div className="mb-2 text-gold-dark">الدفع الآمن بالبطاقة</div>
                سيتم تحويلك إلى صفحة Paymob لاستكمال الدفع. لا نرسل أو نحتفظ ببيانات بطاقتك.
                <button type="button" onClick={startCardPayment} disabled={busy} className="btn-primary mt-4 w-full disabled:opacity-50">
                  {busy ? "جارٍ تحويلك إلى Paymob..." : "متابعة الدفع عبر Paymob"}
                </button>
              </div>
            )}

            {(method === "instapay" || method === "vodafone") && (
              <div className="mt-6 rounded-xl bg-white p-4 text-right text-xs font-bold leading-6 text-ink/70 ring-1 ring-gold/40">
                <div className="mb-2 text-gold-dark">تعليمات {method === "instapay" ? "إنستاباي" : "فودافون كاش"}:</div>
                <ol className="list-decimal pr-5 space-y-1">
                  <li>حوّل المبلغ المذكور إلى الرقم <span dir="ltr" className="font-black">{MANUAL_DESTINATION}</span>.</li>
                  <li>ارفع صورة أو PDF لإيصال التحويل بعد إتمام العملية.</li>
                  <li>لن يتم تأكيد الدفع إلا بعد مراجعة المدير للإيصال.</li>
                </ol>
                <form onSubmit={uploadProof} className="mt-4 space-y-3 border-t border-stone-100 pt-4">
                  <label className="label" htmlFor="proof">إيصال التحويل *</label>
                  <input
                    id="proof"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                    className="input"
                    onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                    required
                  />
                  <p className="text-[11px] font-normal text-ink/45">JPG، PNG، WebP أو PDF — الحد الأقصى 5 MB.</p>
                  <label className="label" htmlFor="customer-reference">رقم عملية التحويل (اختياري)</label>
                  <input
                    id="customer-reference"
                    className="input"
                    dir="ltr"
                    maxLength={100}
                    value={customerReference}
                    onChange={(event) => setCustomerReference(event.target.value)}
                    placeholder="رقم العملية أو المرجع"
                  />
                  <button type="submit" disabled={busy || !file} className="btn-primary w-full disabled:opacity-50">
                    {busy ? "جارٍ إرسال الإيصال..." : "إرسال الإيصال للمراجعة"}
                  </button>
                </form>
              </div>
            )}

            {method === "cod" && (
              <p className="mt-6 rounded-xl bg-sand/70 p-4 text-center text-xs font-bold leading-6 text-gold-dark">
                الدفع نقدًا عند الاستلام. لا حاجة لإتمام دفع الآن.
              </p>
            )}
          </>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/order/${encodeURIComponent(orderNumber)}`} className="text-xs font-bold text-ink/50 hover:text-gold-dark">حالة الطلب</Link>
          <Link href="/" className="text-xs font-bold text-ink/50 hover:text-gold-dark">العودة للمتجر</Link>
        </div>
      </div>
    </div>
  );
}
