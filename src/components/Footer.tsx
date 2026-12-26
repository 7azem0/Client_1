
import Image from "next/image";
import Link from "next/link";
import { whatsappUrl } from "@/lib/contact";

const socials = [
  {
    href: "https://t.me/alshaikh_shaaban",
    label: "تيليجرام",
    icon: "✈",
  },
  {
    href: "https://www.tiktok.com/@sheikh.shaaban.eg",
    label: "تيك توك",
    icon: "♪",
  },
  {
    href: "https://www.instagram.com/sheikh_shaaban.eg/",
    label: "إنستجرام",
    icon: "◎",
  },
  {
    href: "https://www.facebook.com/ReSalheen",
    label: "فيسبوك",
    icon: "f",
  },
];

const quickLinks = [
  { href: "/products", label: "كل المنتجات" },
  { href: "/products?category=thobes", label: "جلاليب رجالية" },
  { href: "/products?category=gifts", label: "هدايا حج وعمرة" },
  { href: "/products?category=abayas", label: "زي محجبات" },
  { href: "/cart", label: "سلة التسوق" },
  { href: "/contact", label: "تواصل معنا" },
  { href: "/shipping", label: "الشحن والتوصيل" },
  { href: "/privacy", label: "سياسة الخصوصية" },
  { href: "/terms", label: "الشروط والأحكام" },
  { href: "/about", label: "من نحن" },
];

const branches = [
  {
    name: "الفرع الأول — الموسكي",
    address:
      "مكتب الشيخ شعبان، خلف بنك الإسكندرية، بجوار مسجد الكوثر",
  },
  {
    name: "الفرع الثاني — باب الشعرية",
    address: "شارع الجيش، أمام محطة مترو باب الشعرية",
  },
];

const contactPhone = "+201149496290";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-5 text-base font-black text-gold-light">
      {children}
    </h2>
  );
}

export default function Footer() {
  return (
    <footer
      dir="rtl"
      className="relative mt-20 overflow-hidden bg-ink text-cream"
    >
      {/* Decorative top border */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-l from-transparent via-gold to-transparent"
      />

      {/* Main footer */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:gap-10 lg:py-16">

        {/* Brand */}
        <div className="flex flex-col items-start">
          <Link
            href="/"
            aria-label="العودة إلى الصفحة الرئيسية"
            className="group inline-flex items-center gap-4 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-light"
          >
            <Image
              src="/logo.jpg"
              alt="شعار الشيخ شعبان — رياض الصالحين"
              width={80}
              height={80}
              className="h-20 w-20 rounded-2xl object-cover ring-1 ring-gold/50 transition duration-300 group-hover:ring-gold-light"
            />

            <div>
              <h2 className="text-lg font-black leading-relaxed text-cream">
                الشيخ شعبان
              </h2>
              <p className="text-sm font-semibold text-gold-light">
                رياض الصالحين
              </p>
            </div>
          </Link>

          <p className="mt-5 max-w-sm text-sm leading-8 text-cream/70">
            متخصصون في الزي الإسلامي من أكثر من ٢٥ عامًا — جلاليب رجالية،
            زي محجبات، هدايا حج وعمرة وجميع الملابس الإسلامية.
          </p>

          <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-2 text-xs font-bold text-gold-light">
            <span aria-hidden="true">✦</span>
            الجودة والثقة منذ 1995
          </span>
        </div>

        {/* Quick links */}
        <nav aria-label="روابط سريعة">
          <SectionTitle>روابط سريعة</SectionTitle>

          <ul className="grid grid-cols-1 gap-3 text-sm text-cream/70">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="group inline-flex items-center gap-2 transition-colors duration-200 hover:text-gold-light focus-visible:text-gold-light"
                >
                  <span
                    aria-hidden="true"
                    className="text-xs text-gold/70 transition-transform duration-200 group-hover:-translate-x-1"
                  >
                    ←
                  </span>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Branches and contact */}
        <div>
          <SectionTitle>فروعنا</SectionTitle>

          <div className="space-y-5">
            {branches.map((branch) => (
              <div key={branch.name}>
                <h3 className="mb-1.5 text-sm font-black text-cream">
                  {branch.name}
                </h3>
                <p className="text-sm leading-7 text-cream/65">
                  {branch.address}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-7 border-t border-cream/10 pt-6">
            <h3 className="mb-4 text-sm font-black text-gold-light">
              تواصل معنا
            </h3>

            <a
              href={`tel:${contactPhone}`}
              dir="ltr"
              className="inline-flex rounded-md text-lg font-black text-cream transition-colors hover:text-gold-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-light"
            >
              +20 11 49496290
            </a>

            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="تواصل معنا عبر واتساب (يفتح في نافذة جديدة)"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-xs font-black text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#20bd5a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span aria-hidden="true">◉</span>
              تواصل عبر واتساب
            </a>
          </div>
        </div>

        {/* Social and payments */}
        <div>
          <SectionTitle>تابعنا على مواقع التواصل</SectionTitle>

          <ul className="grid grid-cols-2 gap-3">
            {socials.map((social) => (
              <li key={social.href}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${social.label} (يفتح في نافذة جديدة)`}
                  className="group flex items-center gap-2.5 rounded-xl border border-cream/10 bg-cream/[0.04] px-3 py-3 text-sm text-cream/75 transition-all duration-200 hover:border-gold/40 hover:bg-gold/10 hover:text-gold-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-light"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold/10 text-base font-black text-gold-light transition-colors group-hover:bg-gold/20"
                  >
                    {social.icon}
                  </span>
                  <span className="font-semibold">{social.label}</span>
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-8 border-t border-cream/10 pt-6">
            <h3 className="mb-4 text-sm font-black text-gold-light">
              طرق الدفع
            </h3>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-cream/15 bg-cream/[0.05] px-4 py-2 text-xs font-bold text-cream/80">
                💵 الدفع نقدًا
              </span>

              <span className="rounded-full border border-cream/15 bg-cream/[0.05] px-4 py-2 text-xs font-bold text-cream/80">
                ⚡ إنستاباي
              </span>
            </div>

            <a
              href="https://t.me/alshaikh_shaaban"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block text-xs font-bold leading-6 text-gold-light underline hover:text-cream"
            >
              زوروا صفحة التليجرام
            </a>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-cream/10 bg-black/20">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-center text-xs text-cream/50 sm:flex-row sm:px-8 sm:text-right">
          <p>
            © {new Date().getFullYear()} الشيخ شعبان — رياض الصالحين.
            جميع الحقوق محفوظة.
          </p>

          <p className="font-semibold">
            منذ 1995 <span aria-hidden="true">·</span> صُنع في مصر 🇪🇬
          </p>

          <p>
            تصميم وتطوير{" "}
            <a
              href="https://clicktech-eg.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-gold-light transition hover:text-cream"
            >
              Clicktech
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
