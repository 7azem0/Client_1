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
  await writeProducts(products);
}
