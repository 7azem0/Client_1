import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { categories as seedCategories, products as seedProducts } from "../src/lib/products";

/**
 * Seeds the PostgreSQL catalog from the canonical TS seed data
 * (categories + the8 store products). Idempotent — safe to re-run:
 * everything uses upsert / ensure-if-missing semantics.
 *
 * Usage: npm run db:seed   (requires DATABASE_URL and `npm run db:migrate`)
 */

function buildVariants(product: {
  sizes?: string[];
  stock: number;
}): { size: string | null; stock: number }[] {
  const sizes = product.sizes ?? [];
  if (sizes.length === 0) return [{ size: null, stock: product.stock }];
  const base = Math.floor(product.stock / sizes.length);
  let remainder = product.stock - base * sizes.length;
  return sizes.map((size) => {
    const stock = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    return { size, stock };
  });
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set — check your .env file.");
  }

  // ---- Categories: union of the categories list + every product's category
  const categoryMeta = new Map<string, { name: string; desc: string; image: string | null }>(
    seedCategories.map((c) => [c.id, { name: c.name, desc: c.desc, image: c.image }])
  );
  const categorySlugs = [
    ...new Set([
      ...seedCategories.map((c) => c.id),
      ...seedProducts.map((p) => p.category),
    ]),
  ];

  for (const [index, slug] of categorySlugs.entries()) {
    const meta = categoryMeta.get(slug);
    await prisma.category.upsert({
      where: { slug },
      update: { name: meta?.name ?? slug, sortOrder: index },
      create: {
        slug,
        name: meta?.name ?? slug,
        description: meta?.desc ?? null,
        imageUrl: meta?.image ?? null,
        sortOrder: index,
      },
    });
  }
  console.log(`✓ ${categorySlugs.length} categories`);

  // ---- Products (+ category link, primary image, variants)
  for (const [index, seed] of seedProducts.entries()) {
    const product = await prisma.product.upsert({
      where: { slug: seed.slug },
      update: {
        name: seed.name,
        subtitle: seed.subtitle,
        description: seed.description,
        price: seed.price,
        compareAtPrice: seed.compareAtPrice ?? null,
        featured: Boolean(seed.featured),
        sortOrder: index,
      },
      create: {
        slug: seed.slug,
        name: seed.name,
        subtitle: seed.subtitle,
        description: seed.description,
        price: seed.price,
        compareAtPrice: seed.compareAtPrice ?? null,
        featured: Boolean(seed.featured),
        sortOrder: index,
      },
    });

    // category link (products must have ≥1 link to appear in the catalog)
    const category = await prisma.category.findUnique({
      where: { slug: seed.category },
    });
    if (category) {
      await prisma.productCategory.upsert({
        where: {
          productId_categoryId: { productId: product.id, categoryId: category.id },
        },
        update: {},
        create: { productId: product.id, categoryId: category.id },
      });
    }

    // primary image (only if the product has none yet)
    if (seed.image) {
      const imageCount = await prisma.productImage.count({
        where: { productId: product.id },
      });
      if (imageCount === 0) {
        await prisma.productImage.create({
          data: {
            productId: product.id,
            url: seed.image,
            isPrimary: true,
            altText: seed.name,
          },
        });
      }
    }

    // variants with split stock (only if the product has none yet)
    const variantCount = await prisma.productVariant.count({
      where: { productId: product.id },
    });
    if (variantCount === 0) {
      await prisma.productVariant.createMany({
        data: buildVariants(seed).map((variant) => ({
          productId: product.id,
          size: variant.size,
          stock: variant.stock,
        })),
      });
    }
  }
  console.log(`✓ ${seedProducts.length} products (with images + variants)`);

  const [productTotal, categoryTotal] = await Promise.all([
    prisma.product.count(),
    prisma.category.count(),
  ]);
  console.log(
    `Catalog ready: ${productTotal} products, ${categoryTotal} categories.`
  );
  console.log(
    "Note: data/products.json already holds the same seed — checkout stays in sync."
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
