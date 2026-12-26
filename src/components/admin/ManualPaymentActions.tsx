"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type ManualPayment = {
  id: string;
  status: string;
  providerReference: string | null;
  customerReference?: string;
  proof?: { originalName: string; mimeType: string; size: number };
};

export default function ManualPaymentActions({
  orderNumber,
  payment,
}: {
  orderNumber: string;
  payment: ManualPayment;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function approve() {
    setError("");
    startTransition(async () => {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderNumber)}/payments/approve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentId: payment.id }),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setError(data.error || "فشل تأكيد الدفع");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-black">إيصال الدفع اليدوي</h3>
        <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-black text-amber-800">
          {payment.status === "PENDING" ? "بانتظار المراجعة" : payment.status}
        </span>
      </div>
      {payment.proof ? (
        <div className="mt-3 text-xs leading-6 text-ink/65">
          <p>{payment.proof.originalName} • {Math.ceil(payment.proof.size / 1024)} KB</p>
          <a
            href={`/api/admin/payments/${payment.id}/proof`}
            className="mt-1 inline-block font-black text-gold-dark underline"
            target="_blank"
            rel="noreferrer"
          >
            عرض/تنزيل الإيصال
          </a>
        </div>
      ) : (
        <p className="mt-3 text-xs text-red-600">لا يوجد إيصال مرفق لهذه المحاولة.</p>
      )}
      {payment.customerReference && (
        <p className="mt-2 text-xs text-ink/60">مرجع العميل: <span dir="ltr">{payment.customerReference}</span></p>
      )}
      {payment.providerReference && (
        <p className="mt-1 text-[11px] text-ink/45" dir="ltr">{payment.providerReference}</p>
      )}
      {payment.status === "PENDING" && payment.proof && (
        <button
          type="button"
          onClick={approve}
          disabled={pending}
          className="btn-primary mt-4 w-full disabled:opacity-50"
        >
          {pending ? "جارٍ التأكيد..." : "مراجعة الإيصال وتأكيد الدفع"}
        </button>
      )}
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-xs font-bold text-red-600">{error}</p>}
      <p className="mt-3 text-[11px] leading-5 text-ink/45">
        تأكيد الدفع يتم فقط بعد التحقق من وجود الإيصال ومطابقة المبلغ وطريقة الدفع.
      </p>
    </div>
  );
}
