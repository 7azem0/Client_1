import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "الشروط والأحكام",
  description: "شروط الشراء والتوصيل والإرجاع في متجر الشيخ شعبان.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
      <div className="section-kicker">الشروط</div>
      <h1 className="section-title">الشروط والأحكام</h1>

      <div className="mt-8 space-y-5 text-sm leading-8 text-ink/70">
        <div className="card p-6">
          <div className="mb-2 font-black text-ink">الطلب والتأكيد</div>
          <p>
            يُعد إتمام الطلب على الموقع عرضًا ملزمًا للشراء. نؤكد الطلبات
            هاتفيًا أو عبر واتساب قبل الشحن، ونحق لك بالإلغاء قبل خروج الطلب
            من المستودع.
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">الأسعار والدفع</div>
          <p>
            جميع الأسعار بالجنيه المصري وشاملة ما ذُكر في صفحة المنتج. الدفع
            عند الاستلام أو عبر وسائل الدفع المتاحة عند إتمام الطلب — لا
            نحتفظ ببيانات بطاقتك على خوادمنا؛ تُعالج عبر بوابة دفع خارجية
            (انظر{" "}
            <Link href="/privacy" className="font-bold text-gold-dark underline">
              سياسة الخصوصية
            </Link>
            ).
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">الشحن والتوصيل</div>
          <p>
            نوصلك إلى باب بيتك في كل محافظات مصر حسب{" "}
            <Link href="/shipping" className="font-bold text-gold-dark underline">
              صفحة الشحن والتوصيل
            </Link>{" "}
            من حيث التكلفة والمدة.
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">الإرجاع والاستبدال</div>
          <p>
            يحق لك الإرجاع أو الاستبدال خلال 14 يومًا من الاستلام حسب{" "}
            <Link href="/returns" className="font-bold text-gold-dark underline">
              سياسة الإرجاع
            </Link>{" "}
            بشرط أن يكون المنتج بحالته الأصلية.
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">المنتجات والصور</div>
          <p>
            نحرص على دقة أوصاف المنتجات وصورها، وقد تختلف الألوان قليلًا حسب
            شاشة جهازك. جميع المنتجات أصلية ومضمونة الخامة.
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">الملكية والمسؤولية</div>
          <p>
            محتوى هذا الموقع (النصوص والصور والشعار) مملوك للمتجر ولا يجوز
            نسخه دون إذن. يخضع هذه الشروط للقانون المصري، ولأي استفسار تواصل
            معنا عبر{" "}
            <Link href="/contact" className="font-bold text-gold-dark underline">
              صفحة التواصل
            </Link>
            .
          </p>
        </div>

        <p className="text-center text-xs text-ink/45">
          آخر تحديث: نوفمبر 2026
        </p>
      </div>
    </div>
  );
}
