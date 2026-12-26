import type { Metadata } from "next";
import "@fontsource/cairo/400.css";
import "@fontsource/cairo/700.css";
import "@fontsource/cairo/900.css";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { whatsappUrl } from "@/lib/contact";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://noor-store.example"),
  icons: { icon: "/logo.jpg" },
  manifest: "/manifest.webmanifest",
  title: {
    default: "الشيخ شعبان | رياض الصالحين — زي إسلامي منذ 1995",
    template: "%s | الشيخ شعبان",
  },
  description:
    "جلاليب رجالية، زي محجبات، هدايا حج وعمرة وجميع الملابس الإسلامية — متخصصون في الزي الإسلامي من أكثر من 25 عامًا. شحن لكل محافظات مصر.",
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: "الشيخ شعبان — رياض الصالحين",
    title: "الشيخ شعبان | رياض الصالحين — زي إسلامي منذ 1995",
    description:
      "جلاليب رجالية، زي محجبات، هدايا حج وعمرة وجميع الملابس الإسلامية — أكثر من 25 عامًا خبرة. شحن لكل مصر والدفع عند الاستلام.",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "الشيخ شعبان | رياض الصالحين",
    description:
      "جلاليب رجالية، زي محجبات، هدايا حج وعمرة وجميع الملابس الإسلامية — أكثر من 25 عامًا خبرة.",
    images: ["/og.jpg"],
  },
};

const SOCIALS = [
  "https://t.me/alshaikh_shaaban",
  "https://www.tiktok.com/@sheikh.shaaban.eg",
  "https://www.instagram.com/sheikh_shaaban.eg/",
  "https://www.facebook.com/ReSalheen",
];

const organizationLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "الشيخ شعبان — رياض الصالحين",
  alternateName: "Shikh Shaban - Reyad Al-Salheen",
  description:
    "متخصصون في الزي الإسلامي من أكثر من 25 عامًا — جلاليب رجالية، زي محجبات، هدايا حج وعمرة وجميع الملابس الإسلامية.",
  url: process.env.SITE_URL ?? "https://noor-store.example",
  telephone: "+201149496290",
  foundingDate: "1995",
  sameAs: SOCIALS,
  address: [
    {
      "@type": "PostalAddress",
      streetAddress:
        "الموسكي — مكتب الشيخ شعبان، خلف بنك الإسكندرية، بجوار مسجد الكوثر",
      addressLocality: "القاهرة",
      addressCountry: "EG",
    },
    {
      "@type": "PostalAddress",
      streetAddress:
        "باب الشعرية — شارع الجيش، أمام محطة مترو باب الشعرية",
      addressLocality: "القاهرة",
      addressCountry: "EG",
    },
  ],
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+201149496290",
    contactType: "customer service",
    availableLanguage: ["Arabic"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta name="theme-color" content="#171717" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        {/* WhatsApp quick contact */}
        <a
          href={whatsappUrl()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="تواصل معنا عبر واتساب"
          className="fixed bottom-5 left-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_-6px_rgba(37,211,102,0.6)] transition hover:scale-110 active:scale-95"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </a>
      </body>
    </html>
  );
}
