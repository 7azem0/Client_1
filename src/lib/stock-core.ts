export type StockVariant = {
  id: string;
  size: string | null;
  color: string | null;
  stock: number;
  isActive?: boolean;
};

export type StockSelection = {
  slug: string;
  size?: string | null;
  color?: string | null;
  qty: number;
};

export function normalizeStockOption(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

/** Group duplicate cart lines without conflating size or color variants. */
export function groupStockSelections(items: readonly StockSelection[]): StockSelection[] {
  const grouped = new Map<string, StockSelection>();
  for (const item of items) {
    const selection = {
      slug: item.slug,
      size: normalizeStockOption(item.size),
      color: normalizeStockOption(item.color),
      qty: Number(item.qty),
    };
    const key = JSON.stringify([selection.slug, selection.size, selection.color]);
    const existing = grouped.get(key);
    grouped.set(key, {
      ...selection,
      qty: (existing?.qty ?? 0) + selection.qty,
    });
  }
  return [...grouped.values()];
}

/**
 * Resolve the one active variant represented by a cart line.
 *
 * A product with one active variant remains checkout-compatible when no
 * option was selected. With multiple variants, an omitted option is not
 * guessed: the customer must provide enough size/color information to make
 * the selection unambiguous.
 */
export type CatalogVariantSeed = {
  sizes?: readonly string[];
  colors?: readonly string[];
  stock: number;
};

/**
 * Build one database variant for every selectable size/color combination.
 * Stock is split evenly (with the remainder assigned deterministically), so
 * the sum always equals the product's seed stock.
 */
export function buildCatalogVariants(
  product: CatalogVariantSeed
): Array<{ size: string | null; color: string | null; stock: number }> {
  const sizes = product.sizes
    ?.map(normalizeStockOption)
    .filter((value): value is string => value !== null) ?? [];
  const colors = product.colors
    ?.map(normalizeStockOption)
    .filter((value): value is string => value !== null) ?? [];
  const sizeValues: Array<string | null> = sizes.length > 0 ? sizes : [null];
  const colorValues: Array<string | null> = colors.length > 0 ? colors : [null];
  const combinations = sizeValues.flatMap((size) =>
    colorValues.map((color) => ({ size, color }))
  );
  const totalStock = Number.isFinite(product.stock)
    ? Math.max(0, Math.floor(product.stock))
    : 0;
  const base = Math.floor(totalStock / combinations.length);
  let remainder = totalStock - base * combinations.length;

  return combinations.map((combination) => {
    const extra = remainder > 0 ? 1 : 0;
    if (extra) remainder -= 1;
    return { ...combination, stock: base + extra };
  });
}

export function resolveStockVariant<T extends StockVariant>(
  variants: readonly T[],
  selection: Pick<StockSelection, "size" | "color">
): T | undefined {
  const active = variants.filter((variant) => variant.isActive !== false);
  const size = normalizeStockOption(selection.size);
  const color = normalizeStockOption(selection.color);

  if (size === null && color === null) {
    if (active.length === 1) return active[0];
    const defaults = active.filter((variant) => variant.size === null && variant.color === null);
    return defaults.length === 1 ? defaults[0] : undefined;
  }

  const matches = active.filter((variant) =>
    (size === null || variant.size === size) &&
    (color === null || variant.color === color)
  );
  return matches.length === 1 ? matches[0] : undefined;
}
