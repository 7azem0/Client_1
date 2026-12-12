"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { formatPrice } from "@/lib/products";

type OrderInfo = {
  total: number;
  status: string;
  payment?: string;
};

const PAYMENT_LABELS: Record<string, string> = {
  cod: "الدفع عند الاستلام",
  instapay: "إنستاباي",
  vodafone: "فودافون كاش",
  card: "بطاقة بنكية",
};

export default function PayPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = params.orderNumber;
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<OrderInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/orders/${orderNumber}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d?.ok && d.order && !cancelled) setOrder(d.order);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [orderNumber]);

  const method = order?.payment ?? "";

  async function pay(result: "success" | "fail") {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/payments/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, result }),
      });
      const data = await res.json();
      if (result === "success" && data.ok) {
        router.push(`/order/${orderNumber}`);
        return;
      }
      setError(
        data.error || "فشلت عملية الدفع — يمكنك المحاولة مرة أخرى"
      );
    } catch {
      setError("تعذّر الاتصال ببوابة الدفع");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sand text-2xl">
          🛡️
        </div>
        <h1 className="mt-4 text-xl font-black">بوابة دفع تجريبية</h1>
        <p className="mt-2 text-xs leading-6 text-ink/55">
          محاكاة لبوابة Paymob الحقيقية — اختر نتيجة العملية لاختبار مسار الدفع
          وتحديث حالة الطلب.
        </p>

        <div className="mt-4 rounded-xl bg-sand/70 p-4 text-xs font-bold text-ink/70">
          رقم الطلب:{" "}
          <span className="font-black text-gold-dark" dir="ltr">
            {orderNumber}
          </span>
          {order && (
            <div className="mt-2 text-ink/60">
              المبلغ:{" "}
              <span className="font-black text-ink">
                {formatPrice(order.total)} ج.م
              </span>{" "}
              • {PAYMENT_LABELS[method] ?? "—"}
            </div>
          )}
        </div>

        {method === "instapay" && (
          <div className="mt-4 rounded-xl bg-white p-4 text-right text-xs font-bold leading-6 text-ink/70 ring-1 ring-gold/40">
            <div className="mb-1 text-gold-dark">تعليمات إنستاباي:</div>
            1) افتح إنستاباي وحوّل مبلغ الطلب إلى الرقم{" "}
            <span dir="ltr" className="font-black">01149496290</span>
            <br />
            2) اضغط «✓ تأكيد الدفع بنجاح» بالأسفل لإرسال الطلب للتجهيز.
          </div>
        )}
        {method === "vodafone" && (
          <div className="mt-4 rounded-xl bg-white p-4 text-right text-xs font-bold leading-6 text-ink/70 ring-1 ring-gold/40">
            <div className="mb-1 text-gold-dark">تعليمات فودافون كاش:</div>
            حوّل مبلغ الطلب إلى{" "}
            <span dir="ltr" className="font-black">01149496290</span> ثم اضغط
            «✓ تأكيد الدفع بنجاح».
          </div>
        )}
        {method === "card" && (
          <div className="mt-4 rounded-xl bg-white p-4 text-right text-xs font-bold leading-6 text-ink/70 ring-1 ring-gold/40">
            <div className="mb-1 text-gold-dark">الدفع بالبطاقة:</div>
            هذه بيئة تجريبية تحاكي بوابة الدفع — اضغط «✓ تأكيد الدفع بنجاح»
            لمحاكاة عملية دفع ناجحة.
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-600">
            {error}
          </div>
        )}

        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => pay("success")}
            className="btn-primary w-full disabled:opacity-50"
          >
            {loading ? "جارٍ المعالجة..." : "✓ تأكيد الدفع بنجاح"}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => pay("fail")}
            className="w-full rounded-full border-2 border-red-200 px-7 py-3 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            ✗ محاكاة فشل الدفع
          </button>
        </div>

        <Link
          href="/"
          className="mt-6 inline-block text-xs font-bold text-ink/45 hover:text-gold-dark"
        >
          العودة للمتجر
        </Link>
      </div>
    </div>
  );
}
