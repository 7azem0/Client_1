import type { Metadata } from "next";
import { WHATSAPP_DISPLAY_NUMBER, whatsappUrl } from "@/lib/contact";

export const metadata: Metadata = {
  title: "تواصل معنا",
  description:
    "فروع الشيخ شعبان — الموسكي وباب الشعرية، الهاتف وواتساب وحساباتنا على مواقع التواصل.",
};

const socials = [
  { href: "https://t.me/alshaikh_shaaban", label: "تيليجرام", icon: "✈️" },
  { href: "https://www.tiktok.com/@sheikh.shaaban.eg", label: "تيك توك", icon: "🎵" },
  { href: "https://www.instagram.com/sheikh_shaaban.eg/", label: "إنستجرام", icon: "📸" },
  { href: "https://www.facebook.com/ReSalheen", label: "فيسبوك", icon: "👥" },
];

const branches = [
  {
    title: "الفرع الأول — الموسكي",
    address:
      "الموسكي — مكتب الشيخ شعبان، خلف بنك الإسكندرية، بجوار مسجد الكوثر",
    map: "https://www.google.com/maps/search/?api=1&query=%D8%A7%D9%84%D9%85%D9%88%D8%B3%D9%83%D9%8A%20%D8%AE%D9%84%D9%81%20%D8%A8%D9%86%D9%83%20%D8%A7%D9%84%D8%A5%D8%B3%D9%83%D9%86%D8%AF%D8%B1%D9%8A%D8%A9%20%D8%A7%D9%84%D9%82%D8%A7%D9%87%D8%B1%D8%A9",
  },
  {
    title: "الفرع الثاني — باب الشعرية",
    address:
      "باب الشعرية — شارع الجيش، أمام محطة مترو باب الشعرية",
    map: "https://www.google.com/maps/search/?api=1&query=%D8%A8%D8%A7%D8%A8%20%D8%A7%D9%84%D8%B4%D8%B9%D8%B1%D9%8A%D8%A9%20%D8%B4%D8%A7%D8%B1%D8%B9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B4%20%D8%A7%D9%84%D9%82%D8%A7%D9%87%D8%B1%D8%A9",
  },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
      <div className="section-kicker">نحن هنا لخدمتك</div>
      <h1 className="section-title">تواصل معنا</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-ink/65">
        متخصصون في الزي الإسلامي من أكثر من ٢٥ عامًا — اسألنا عن المقاسات،
        المتوفر، أو اطلب عبر واتساب وسنرد عليك في أقرب وقت.
      </p>

      {/* Quick contact */}
      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href={whatsappUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full bg-[#25D366] px-6 py-3 text-sm font-black text-white transition hover:opacity-90 active:scale-95"
        >
          💬 واتساب: {WHATSAPP_DISPLAY_NUMBER}
        </a>
        <a
          href="tel:+201149496290"
          dir="ltr"
          className="rounded-full bg-ink px-6 py-3 text-sm font-black text-cream transition hover:bg-gold hover:text-ink active:scale-95"
        >
          📞 +20 11 49496290
        </a>
      </div>

      {/* Branches */}
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {branches.map((b) => (
          <div key={b.title} className="card p-6">
            <div className="text-base font-black">{b.title}</div>
            <p className="mt-2 text-sm leading-7 text-ink/65">{b.address}</p>
            <a
              href={b.map}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block text-xs font-black text-gold-dark hover:underline"
            >
              📍 افتح في الخرائط ←
            </a>
          </div>
        ))}
      </div>

      {/* Social */}
      <div className="mt-10">
        <h2 className="mb-4 text-base font-black">تابعنا</h2>
        <div className="flex flex-wrap gap-3">
          {socials.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white px-5 py-2.5 text-sm font-bold ring-1 ring-stone-200 transition hover:ring-gold"
            >
              <span aria-hidden>{s.icon}</span> {s.label}
            </a>
          ))}
        </div>
      </div>

      {/* Payments note */}
      <div className="mt-10 rounded-2xl bg-sand/70 p-6 text-sm leading-7 text-ink/65">
        <b className="text-ink">طرق الدفع:</b> كاش عند الاستلام · إنستاباي ·
        طلب مباشر عبر واتساب. لا نطلب بيانات بطاقتك عبر واتساب إطلاقًا.
      </div>
    </div>
  );
}
