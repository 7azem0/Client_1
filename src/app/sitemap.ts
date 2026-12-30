import type { MetadataRoute } from "next";
import { getCatalogProducts } from "@/lib/catalog";

const BASE = process.env.SITE_URL ?? "https://noor-store.example";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getCatalogProducts();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    {
      url: `${BASE}/products`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...["thobes", "abayas", "shoes", "accessories", "gifts"].map((c) => ({
      url: `${BASE}/products?category=${c}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    { url: `${BASE}/cart`, lastModified: new Date(), priority: 0.3 },
    { url: `${BASE}/contact`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.6 },
    { url: `${BASE}/shipping`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.4 },
    { url: `${BASE}/returns`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.4 },
    { url: `${BASE}/privacy`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${BASE}/terms`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${BASE}/about`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.4 },
  ];

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${BASE}/product/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...productRoutes];
}
