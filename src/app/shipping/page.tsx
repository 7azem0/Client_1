import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "الشحن والتوصيل",
  description: "شحن لكل محافظات مصر — 75 ج.م، ومجاني للطلبات فوق 1500 ج.م.",
};

export default function ShippingPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
      <div className="section-kicker">خدمة العملاء</div>
      <h1 className="section-title">الشحن والتوصيل</h1>

      <div className="mt-8 space-y-5 text-sm leading-8 text-ink/70">
        <div className="card p-6">
          <div className="mb-2 font-black text-ink">💰 تكلفة الشحن</div>
          <ul className="list-inside list-disc space-y-1">
            <li>رسوم الشحن: <b>75 ج.م</b> لأي طلب داخل مصر.</li>
            <li>الشحن <b>مجاني</b> للطلبات بقيمة <b>1500 ج.م</b> أو أكثر.</li>
            <li>الدفع عند الاستلام متاح لكل المحافظات.</li>
          </ul>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">⏱️ مدة التوصيل</div>
          <ul className="list-inside list-disc space-y-1">
            <li>القاهرة والجيزة: <b>2–4 أيام عمل</b>.</li>
            <li>باقي المحافظات: <b>3–6 أيام عمل</b>.</li>
            <li>ستصلك رسالة واتساب/بريد عند كل تغيير في حالة الطلب.</li>
          </ul>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">📦 متابعة الطلب</div>
          <p>
            بعد الطلب تحصل على رقم تتبع تستخدمه في صفحة{" "}
            <Link href="/order" className="font-black text-gold-dark hover:underline">
              متابعة الطلب
            </Link>{" "}
            لمعرفة حالة الشحن لحظة بلحظة.
          </p>
        </div>
      </div>

      <div className="mt-8 flex gap-3">
        <Link href="/returns" className="btn-outline">
          سياسة الإرجاع
        </Link>
        <Link href="/contact" className="btn-primary">
          تواصل معنا
        </Link>
      </div>
    </div>
  );
}
