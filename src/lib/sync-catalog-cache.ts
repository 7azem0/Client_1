import "server-only";
import { getCatalogProducts } from "@/lib/catalog";
import { writeProducts } from "@/lib/db";

/**
 * Transitional compatibility layer: the current checkout/order pipeline still
 * reads data/products.json. Keep that cache aligned with the authoritative
 * PostgreSQL catalogue after admin mutations.
 */
export async function syncCatalogCache(): Promise<void> {
  const products = await getCatalogProducts();
  try {
    await writeProducts(products);
  } catch (error) {
    // Vercel functions have a read-only filesystem. PostgreSQL remains the
    // authoritative catalog, so a cache-write failure must not fail an admin
    // mutation or checkout after the database transaction has succeeded.
    console.warn(
      "Catalog cache could not be written; PostgreSQL remains authoritative.",
      error instanceof Error ? error.message : error,
    );
  }
}
