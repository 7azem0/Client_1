import type { Product } from "./products";
import telegramProductData from "./telegram-products.json";

/**
 * Reviewed products extracted from the public December 2026 Telegram albums.
 * The JSON is kept beside the catalog seed so deployments do not need access
 * to Telegram or to the extraction workspace.
 */
export const telegramProducts = telegramProductData as Product[];
