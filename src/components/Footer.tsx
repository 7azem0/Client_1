import Link from "next/link";

const socials = [
  { href: "https://t.me/alshaikh_shaaban", label: "تيليجرام", icon: "✈️" },
  { href: "https://www.tiktok.com/@sheikh.shaaban.eg", label: "تيك توك", icon: "🎵" },
  { href: "https://www.instagram.com/sheikh_shaaban.eg/", label: "إنستجرام", icon: "📸" },
  { href: "https://www.facebook.com/ReSalheen", label: "فيسبوك", icon: "👥" },
];

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-2 md:px-6 lg:grid-cols-4">
        {/* Brand */}
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpg"
            alt="الشيخ شعبان — رياد الصالحين"
            className="h-20 w-20 rounded-xl object-cover ring-1 ring-gold/40"
          />
          <div className="mt-3 text-lg font-black">الشيخ شعبان — رياد الصالحين</div>
          <p className="mt-2 text-sm leading-7 text-cream/70">
            متخصصون في الزي الإسلامي من أكثر من ٢٥ عامًا — جلاليب رجالية، زي
            محجبات، هدايا حج وعمرة وجميع الملابس الإسلامية.
          </p>
        </div>

        {/* Quick links */}
        <div>
          <div className="mb-4 text-sm font-black text-gold-light">روابط سريعة</div>
          <ul className="space-y-2.5 text-sm text-cream/75">
            <li><Link href="/products" className="hover:text-gold-light">كل المنتجات</Link></li>
            <li><Link href="/products?category=thobes" className="hover:text-gold-light">جلاليب رجالية</Link></li>
            <li><Link href="/products?category=gifts" className="hover:text-gold-light">هدايا حج وعمرة</Link></li>
            <li><Link href="/products?category=abayas" className="hover:text-gold-light">زي محجبات</Link></li>
            <li><Link href="/cart" className="hover:text-gold-light">سلة التسوق</Link></li>
            <li><Link href="/contact" className="hover:text-gold-light">تواصل معنا</Link></li>
            <li><Link href="/shipping" className="hover:text-gold-light">الشحن والتوصيل</Link></li>
            <li><Link href="/returns" className="hover:text-gold-light">سياسة الإرجاع</Link></li>
            <li><Link href="/privacy" className="hover:text-gold-light">سياسة الخصوصية</Link></li>
            <li><Link href="/admin" className="text-gold-light/70 hover:text-gold-light">لوحة التحكم</Link></li>
          </ul>
        </div>

        {/* Branches + contact */}
        <div>
          <div className="mb-4 text-sm font-black text-gold-light">الفروع</div>
          <ul className="space-y-3 text-sm leading-6 text-cream/75">
            <li>
              <span className="font-black text-cream">الفرع الأول:</span>{" "}
              الموسكي — محل الشيخ شعبان، خلف بنك الإسكندرية، بجوار مسجد الكوثر
            </li>
            <li>
              <span className="font-black text-cream">الفرع الثاني:</span>{" "}
              باب الشعرية — شارع الجيش، أمام محطة مترو باب الشعرية
            </li>
          </ul>
          <div className="mt-4 flex flex-col items-start gap-2 text-sm">
            <a
              href="tel:+201149496290"
              dir="ltr"
              className="font-black text-gold-light hover:underline"
            >
              +20 11 49496290
            </a>
            <a
              href="https://wa.me/201149496290"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#25D366] px-4 py-1.5 text-[11px] font-black text-white transition hover:opacity-90"
            >
              💬 تواصل عبر واتساب
            </a>
          </div>
        </div>

        {/* Social + payments */}
        <div>
          <div className="mb-4 text-sm font-black text-gold-light">تابعنا</div>
          <ul className="space-y-2.5 text-sm text-cream/75">
            {socials.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 transition hover:text-gold-light"
                >
                  <span aria-hidden>{s.icon}</span>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="mb-3 mt-6 text-sm font-black text-gold-light">
            المدفوعات
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-black">
            <span className="rounded-full bg-cream/10 px-3 py-1.5 ring-1 ring-cream/20">
              💵 كاش
            </span>
            <span className="rounded-full bg-cream/10 px-3 py-1.5 ring-1 ring-cream/20">
              ⚡ إنستاباي
            </span>
            <span className="rounded-full bg-cream/10 px-3 py-1.5 ring-1 ring-cream/20">
              💬 طلب عبر واتساب
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-cream/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-cream/50 sm:flex-row md:px-6">
          <span>
            © {new Date().getFullYear()} الشيخ شعبان — رياد الصالحين · جميع
            الحقوق محفوظة
          </span>
          <span>منذ 1995 · صُنع في مصر 🇪🇬</span>
        </div>
      </div>
    </footer>
  );
}
