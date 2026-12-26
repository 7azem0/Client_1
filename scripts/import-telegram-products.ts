import dotenv from "dotenv";

// Load local configuration without logging or persisting connection details.
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

import { prisma } from "../src/lib/prisma";
import productData from "../src/lib/telegram-products.json";
import type { Product } from "../src/lib/products";

const products = productData as Product[];
const apply = process.argv.includes("--apply");

const categoryNames: Record<string, string> = {
  thobes: "الثياب الرجالية",
  abayas: "العبايات",
  shoes: "الأحذية",
  accessories: "الإكسسوارات",
};

function errorCode(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String(error.code);
  }
  return "unknown error";
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set; configure the production connection securely.");
  }

  const slugs = products.map((product) => product.slug);
  const existing = await prisma.product.findMany({
    where: { slug: { in: slugs } },
    select: { slug: true },
  });
  const existingSlugs = new Set(existing.map((product) => product.slug));
  const missing = products.filter((product) => !existingSlugs.has(product.slug));

  console.log(
    `Production connection verified. ${existing.length} imported slugs already exist; ${missing.length} are missing.`,
  );
  if (!apply) {
    console.log("Dry run only. Re-run with --apply to insert the missing products.");
    return;
  }

  let created = 0;
  await prisma.$transaction(async (tx) => {
    for (const seed of missing) {
      // Re-check inside the transaction so a concurrent import cannot create a
      // duplicate or overwrite an existing admin-managed product.
      const duplicate = await tx.product.findUnique({
        where: { slug: seed.slug },
        select: { id: true },
      });
      if (duplicate) continue;

      let category = await tx.category.findUnique({
        where: { slug: seed.category },
      });
      if (!category) {
        category = await tx.category.create({
          data: {
            slug: seed.category,
            name: categoryNames[seed.category] ?? seed.category,
            isActive: true,
          },
        });
      }
      if (!category.isActive) {
        throw new Error(`Category ${seed.category} is inactive; import aborted.`);
      }

      const product = await tx.product.create({
        data: {
          slug: seed.slug,
          name: seed.name,
          subtitle: seed.subtitle || null,
          description: seed.description || null,
          price: seed.price,
          wholesalePrice: null,
          compareAtPrice: null,
          featured: false,
          visibility: "ACTIVE",
          sortOrder: 1000 + products.indexOf(seed),
        },
      });
      await tx.productCategory.create({
        data: { productId: product.id, categoryId: category.id },
      });

      const images = seed.images?.length
        ? seed.images
        : seed.image
          ? [seed.image]
          : [];
      if (images.length > 0) {
        await tx.productImage.createMany({
          data: images.map((url, index) => ({
            productId: product.id,
            url,
            altText: seed.name,
            sortOrder: index,
            isPrimary: index === 0,
          })),
        });
      }

      const variant = await tx.productVariant.create({
        data: {
          productId: product.id,
          size: null,
          color: null,
          stock: seed.stock,
        },
      });
      if (seed.stock > 0) {
        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            type: "INITIAL_STOCK",
            quantity: seed.stock,
            reason: "December 2026 Telegram import",
          },
        });
      }
      created += 1;
    }
  });

  console.log(`Created ${created} missing Telegram products.`);
  console.log(
    "Database import complete. Verify the catalog, then refresh the JSON compatibility cache through the application if needed.",
  );
}

main()
  .catch((error) => {
    // Do not log the connection string or a Prisma error that could contain it.
    console.error(`Telegram production import failed (${errorCode(error)}). Check DATABASE_URL and the schema.`);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await prisma.$disconnect();
    } catch {
      // The client may not have been created when configuration was missing.
    }
  });
