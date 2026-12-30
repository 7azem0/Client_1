import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { categories as seedCategories, products as allSeedProducts } from "../src/lib/products";
import { telegramProducts } from "../src/lib/telegram-products";
import { buildCatalogVariants } from "../src/lib/stock-core";

const baseOnly = process.argv.includes("--base-only");
const telegramSlugs = new Set(telegramProducts.map((product) => product.slug));
const seedProducts = baseOnly
  ? allSeedProducts.filter((product) => !telegramSlugs.has(product.slug))
  : allSeedProducts;

if (baseOnly) {
  console.log("Base-only mode: Telegram products will not be modified.");
}

/**
 * Seeds the PostgreSQL catalog from the canonical TS seed data
 * (categories + the8 store products). Idempotent — safe to re-run:
 * everything uses upsert / ensure-if-missing semantics.
 *
 * Usage: npm run db:seed   (requires DATABASE_URL and `npm run db:migrate`)
 */

type LegacyVariant = {
  id: string;
  size: string | null;
  color: string | null;
  sku: string | null;
  isActive: boolean;
  orderItems: Array<{ id: string }>;
  inventoryMovements: Array<{ id: string }>;
};

function isUntouchedLegacyVariantSet(
  variants: readonly LegacyVariant[],
  seed: { sizes?: readonly string[] }
): boolean {
  const expectedSizes = seed.sizes?.length ? [...seed.sizes] : [null];
  if (variants.length !== expectedSizes.length) return false;
  return variants.every((variant) =>
    variant.color === null &&
    variant.sku === null &&
    variant.isActive &&
    variant.orderItems.length === 0 &&
    variant.inventoryMovements.length === 0 &&
    expectedSizes.filter((size) => size === variant.size).length === 1
  ) && expectedSizes.every((size) =>
    variants.filter((variant) => variant.size === size).length === 1
  );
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
    if (baseOnly) {
      const existing = await prisma.category.findUnique({ where: { slug } });
      if (!existing) {
        await prisma.category.create({
          data: {
            slug,
            name: meta?.name ?? slug,
            description: meta?.desc ?? null,
            imageUrl: meta?.image ?? null,
            sortOrder: index,
          },
        });
      }
    } else {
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
        ...(seed.wholesalePrice !== undefined
          ? { wholesalePrice: seed.wholesalePrice }
          : {}),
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
        wholesalePrice: seed.wholesalePrice ?? null,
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

    // Create the complete album only for a product that does not have images
    // yet. This preserves admin-managed images when the seed is rerun.
    const seedImageUrls = seed.images?.length
      ? seed.images
      : seed.image
        ? [seed.image]
        : [];
    if (seedImageUrls.length > 0) {
      const imageCount = await prisma.productImage.count({
        where: { productId: product.id },
      });
      if (imageCount === 0) {
        for (const [imageIndex, imageUrl] of seedImageUrls.entries()) {
          await prisma.productImage.create({
            data: {
              productId: product.id,
              url: imageUrl,
              sortOrder: imageIndex,
              isPrimary: imageIndex === 0,
              altText: seed.name,
            },
          });
        }
      }
    }

    // Fresh products get every selectable size/color combination. For an
    // untouched legacy size-only set, rebuild only when no order or inventory
    // history could be lost; customized/used variants are always preserved.
    const existingVariants = await prisma.productVariant.findMany({
      where: { productId: product.id },
      include: {
        orderItems: { select: { id: true }, take: 1 },
        inventoryMovements: { select: { id: true }, take: 1 },
      },
    });
    const variantData = (stock: number) => buildCatalogVariants({ ...seed, stock }).map((variant) => ({
      productId: product.id,
      size: variant.size,
      color: variant.color,
      stock: variant.stock,
    }));

    if (existingVariants.length === 0) {
      await prisma.productVariant.createMany({ data: variantData(seed.stock) });
    } else if (
      seed.colors?.length &&
      isUntouchedLegacyVariantSet(existingVariants, seed)
    ) {
      const currentStock = existingVariants.reduce((sum, variant) => sum + variant.stock, 0);
      await prisma.$transaction(async (tx) => {
        await tx.productVariant.deleteMany({
          where: { id: { in: existingVariants.map((variant) => variant.id) } },
        });
        await tx.productVariant.createMany({ data: variantData(currentStock) });
      });
      console.log(`✓ rebuilt legacy variants for ${seed.slug} with colors`);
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
  if (baseOnly) {
    console.log("Base products seeded; Telegram products were left unchanged.");
  } else {
    console.log(
      "Note: data/products.json already holds the same seed — checkout stays in sync."
    );
  }
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
