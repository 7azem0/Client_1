import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "من نحن",
  description:
    "الشيخ شعبان — رياض الصالحين: زي إسلامي أصيل منذ 1995 بخبرة تتجاوز 25 عامًا.",
};

const branches = [
  {
    name: "الفرع الأول — الموسكي",
    address: "محل الشيخ شعبان، خلف بنك الإسكندرية، بجوار مسجد الكوثر",
  },
  {
    name: "الفرع الثاني — باب الشعرية",
    address: "شارع الجيش، أمام محطة مترو باب الشعرية",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
      <div className="section-kicker">من نحن</div>
      <h1 className="section-title">الشيخ شعبان — رياض الصالحين</h1>

      <div className="mt-8 space-y-5 text-sm leading-8 text-ink/70">
        <div className="card p-6">
          <div className="mb-2 font-black text-ink">قصتنا</div>
          <p>
            منذ عام 1995 ونحن نخدم عملاءنا بخبرة تتجاوز 25 عامًا في عالم الزي
            الإسلامي: جلاليب رجالية، عبايات، أحذية، إكسسوارات، وهدايا حج وعمرة —
            بخامات مختارة بعناية وأسعار عادلة، من قلب القاهرة إلى باب بيتك في
            كل محافظات مصر.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card p-5 text-center">
            <div className="text-2xl font-black text-gold-dark">1995</div>
            <div className="mt-1 text-xs font-bold text-ink/55">سنة التأسيس</div>
          </div>

          <div className="card p-5 text-center">
            <div className="text-2xl font-black text-gold-dark">+25</div>
            <div className="mt-1 text-xs font-bold text-ink/55">
              عامًا من الخبرة
            </div>
          </div>

          <div className="card p-5 text-center">
            <div className="text-2xl font-black text-gold-dark">27</div>
            <div className="mt-1 text-xs font-bold text-ink/55">
              محافظة نوصلك إليها
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-3 font-black text-ink">فروعنا</div>
          <div className="space-y-3">
            {branches.map((branch) => (
              <div key={branch.name}>
                <div className="font-bold text-ink">{branch.name}</div>
                <div className="text-ink/60">{branch.address}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-2 font-black text-ink">لماذا نحن؟</div>
          <ul className="list-inside list-disc space-y-1">
            <li>خامات أصلية مضمونة الجودة منذ ربع قرن.</li>
            <li>توصيل لكل محافظات مصر والدفع عند الاستلام.</li>
            <li>إرجاع واستبدال سهل خلال 14 يومًا.</li>
            <li>خدمة عملاء عبر واتساب قبل الشراء وبعده.</li>
          </ul>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/products" className="btn-primary">
            تسوّق الآن
          </Link>
          <Link href="/contact" className="btn-outline">
            تواصل معنا
          </Link>
        </div>
      </div>
    </div>
  );
}
