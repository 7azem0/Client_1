import type { Metadata } from "next";
import Link from "next/link";
import { whatsappUrl } from "@/lib/contact";

export const metadata: Metadata = {
  title: "سياسة الإرجاع",
  description: "إرجاع خلال 14 يومًا بحالة المنتج الأصلية — الاسترداد بنفس وسيلة الدفع.",
};

export default function ReturnsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
      <div className="section-kicker">خدمة العملاء</div>
      <h1 className="section-title">سياسة الإرجاع والاستبدال</h1>

      <div className="mt-8 space-y-5 text-sm leading-8 text-ink/70">
        <div className="card p-6">
          <div className="mb-2 font-black text-ink">⏱️ مهلة الإرجاع</div>
          <p>
            لديك <b>14 يومًا</b> من تاريخ الاستلام لطلب الإرجاع أو الاستبدال
            دون أي رسوم.
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">✅ شروط قبول الإرجاع</div>
          <ul className="list-inside list-disc space-y-1">
            <li>المنتج بحالته الأصلية وغير مستخدم وبكامل ملابسه وملحقاته.</li>
            <li>وجود الفاتورة أو رقم الطلب.</li>
            <li>المنتجات المخصصة (طباعة/تفصيل حسب الطلب) غير قابلة للإرجاع.</li>
            <li>الملابس الداخلية والزيوت العطرية مستثناة لأسباب صحية.</li>
          </ul>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">💵 الاسترداد</div>
          <p>
            بعد وصول المنتج وفحصه نسترد المبلغ <b>بنفس وسيلة الدفع</b> خلال
            3–7 أيام عمل (حسب البنك/المحفظة). رسوم الشحن غير مستردة إلا في
            حال وجود خطأ منّا أو عيب في المنتج.
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">🔁 الاستبدال</div>
          <p>
            تفضّل استبدال المقاس أو اللون؟ تواصل معنا عبر{" "}
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="font-black text-gold-dark hover:underline"
            >
              واتساب
            </a>{" "}
            وسنرتّب الاستبدال بأسرع وقت حسب التوفر.
          </p>
        </div>
      </div>

      <div className="mt-8 flex gap-3">
        <Link href="/shipping" className="btn-outline">
          الشحن والتوصيل
        </Link>
        <Link href="/contact" className="btn-primary">
          تواصل معنا
        </Link>
      </div>
    </div>
  );
}
