import type { MetadataRoute } from "next";

const BASE = process.env.SITE_URL ?? "https://noor-store.example";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/cart", "/checkout", "/pay/", "/order/", "/search"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
