
import "server-only";

import { prisma } from "@/lib/prisma";
import { categories as seedCategories, type Product } from "@/lib/products";
import { getProducts, getReviews } from "@/lib/db";

function logFallback(error: unknown): void {
  console.warn(
    "[catalog] PostgreSQL unavailable — serving JSON catalog fallback.",
    error instanceof Error ? error.message : error
  );
}

async function fetchProducts(options?: {
  slug?: string;
  categorySlug?: string;
  featured?: boolean;
}) {
  return prisma.product.findMany({
    where: {
      visibility: "ACTIVE",
      archivedAt: null,
      ...(options?.slug ? { slug: options.slug } : {}),
      ...(options?.featured !== undefined
        ? { featured: options.featured }
        : {}),
      categories: {
        some: {
          category: {
            isActive: true,
            ...(options?.categorySlug
              ? { slug: options.categorySlug }
              : {}),
          },
        },
      },
    },
    include: {
      categories: {
        where: {
          category: { isActive: true },
        },
        include: { category: true },
        orderBy: { sortOrder: "asc" },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
      variants: {
        where: { isActive: true },
        orderBy: [{ size: "asc" }, { color: "asc" }],
      },
      reviews: {
        where: { status: "APPROVED" },
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          user: { select: { fullName: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

function mapProduct(
  record: Awaited<ReturnType<typeof fetchProducts>>[number]
): Product {
  const variants = record.variants.map((variant) => ({
    id: variant.id,
    size: variant.size,
    color: variant.color,
    stock: variant.stock,
  }));

  const image =
    record.images.find((item) => item.isPrimary)?.url ??
    record.images[0]?.url ??
    null;

  const ratings = record.reviews.map((review) => review.rating);
  const averageRating =
    ratings.length > 0
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
      : 0;

  return {
    id: record.id,
    slug: record.slug,
    name: record.name,
    subtitle: record.subtitle ?? "",
    description: record.description ?? "",
    price: Number(record.price),
    compareAtPrice:
      record.compareAtPrice === null
        ? undefined
        : Number(record.compareAtPrice),
    category: record.categories[0]?.category.slug ?? "",
    image,
    sizes: [
      ...new Set(
        variants
          .map((variant) => variant.size)
          .filter((value): value is string => Boolean(value))
      ),
    ],
    colors: [
      ...new Set(
        variants
          .map((variant) => variant.color)
          .filter((value): value is string => Boolean(value))
      ),
    ],
    featured: record.featured,
    stock: variants.reduce((total, variant) => total + variant.stock, 0),
    rating: averageRating,
    reviews: ratings.length,
    variants,
  };
}

export async function getCatalogProducts(options?: {
  categorySlug?: string;
  featured?: boolean;
}): Promise<Product[]> {
  try {
    const records = await fetchProducts(options);
    return records.map(mapProduct);
  } catch (error) {
    // Build-time / database-outage resilience: the JSON catalog keeps the
    // storefront rendering (prerender, CI, Docker builds without a DB).
    logFallback(error);
    let list = await getProducts();
    if (options?.featured !== undefined) {
      list = list.filter((p) => Boolean(p.featured) === options.featured);
    }
    if (options?.categorySlug) {
      list = list.filter((p) => p.category === options.categorySlug);
    }
    return list;
  }
}

export async function getCatalogProduct(
  slug: string
): Promise<Product | null> {
  try {
    const records = await fetchProducts({ slug });
    return records[0] ? mapProduct(records[0]) : null;
  } catch (error) {
    logFallback(error);
    const product = (await getProducts()).find((p) => p.slug === slug);
    return product ?? null;
  }
}

export async function getCatalogReviews(slug: string) {
  try {
    const records = await fetchProducts({ slug });
    const product = records[0];

    if (!product) return [];

    const databaseReviews = product.reviews.map((review) => ({
      id: review.id,
      name: review.user.fullName,
      rating: review.rating,
      comment: review.comment ?? "",
      createdAt: review.createdAt.toISOString(),
    }));
    const moderatedJsonReviews = (await getReviews(slug))
      .filter((review) => review.status === "APPROVED")
      .map((review) => ({
        id: review.id,
        name: review.name,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
      }));
    return [...databaseReviews, ...moderatedJsonReviews].sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt),
    );
  } catch (error) {
    logFallback(error);
    return (await getReviews(slug))
      .filter((review) => review.status === "APPROVED")
      .map((review) => ({
        id: review.id,
        name: review.name,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export async function getCatalogCategories() {
  try {
    return await prisma.category.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
        sortOrder: true,
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  } catch (error) {
    logFallback(error);
    return seedCategories.map((category, index) => ({
      id: category.id,
      name: category.name,
      slug: category.id,
      description: category.desc,
      imageUrl: category.image,
      sortOrder: index,
    }));
  }
}

export type CatalogVideo = {
  id: string;
  title: string;
  url: string;
  thumbnailUrl: string | null;
};

export async function getCatalogVideos(): Promise<CatalogVideo[]> {
  try {
    return await prisma.homepageVideo.findMany({
      where: { isActive: true },
      select: { id: true, title: true, url: true, thumbnailUrl: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 10,
    });
  } catch (error) {
    logFallback(error);
    return [];
  }
}
