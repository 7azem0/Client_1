import type { Metadata } from "next";
import Link from "next/link";
import { whatsappUrl } from "@/lib/contact";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description: "كيف نجمع بياناتك ونحميها في متجر الشيخ شعبان.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
      <div className="section-kicker">الخصوصية</div>
      <h1 className="section-title">سياسة الخصوصية</h1>

      <div className="mt-8 space-y-5 text-sm leading-8 text-ink/70">
        <div className="card p-6">
          <div className="mb-2 font-black text-ink">البيانات التي نجمعها</div>
            <p>
            عند إتمام الطلب نجمع الاسم ورقم الهاتف والعنوان، والبريد
            الإلكتروني (اختياري). بيانات الدفع لا تُخزَّن لدينا — الدفع عند
            الاستلام أو عبر إنستاباي يتم خارج الموقع.
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">كيف نستخدم بياناتك</div>
          <ul className="list-inside list-disc space-y-1">
            <li>تنفيذ الطلب وتشغيله وتوصيله إليك.</li>
            <li>إرسال إشعارات حالة الطلب (واتساب/بريد).</li>
            <li>الدعم بعد البيع والاستبدال والاسترداد.</li>
          </ul>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">مع من نشاركها</div>
          <p>
            لا نبيع بياناتك ولا نشاركها مع طرف ثالث للتسويق — نشاركها فقط مع
            شركة الشحن لتنفيذ التوصيل حين تطلب ذلك.
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">التخزين المحلي</div>
          <p>
            يحتفظ الموقع بسلة التسوق على جهازك (localStorage) لراحتك، ويمكنك
            مسحها في أي وقت بحذف بيانات المتصفح.
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">تواصل معنا</div>
          <p>
            لأي استفسار حول بياناتك راسلنا عبر{" "}
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="font-black text-gold-dark hover:underline"
            >
              واتساب
            </a>{" "}
            أو من{" "}
            <Link href="/contact" className="font-black text-gold-dark hover:underline">
              صفحة التواصل
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
