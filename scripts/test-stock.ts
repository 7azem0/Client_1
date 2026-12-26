import assert from "node:assert/strict";
import {
  buildCatalogVariants,
  groupStockSelections,
  normalizeStockOption,
  resolveStockVariant,
} from "../src/lib/stock-core";

const variants = [
  { id: "small", size: "S", color: null, stock: 4 },
  { id: "large", size: "L", color: null, stock: 3 },
  { id: "large-black", size: "L", color: "black", stock: 2 },
];

assert.equal(resolveStockVariant(variants, { size: "S", color: null })?.id, "small");
assert.equal(resolveStockVariant(variants, { size: "L", color: "black" })?.id, "large-black");
assert.equal(resolveStockVariant(variants, { size: "L", color: null }), undefined);
assert.equal(resolveStockVariant(variants, { size: "XL", color: null }), undefined);
assert.equal(
  resolveStockVariant([{ id: "single", size: null, color: null, stock: 8 }], {})?.id,
  "single"
);
assert.equal(
  resolveStockVariant([{ id: "inactive", size: null, color: null, stock: 8, isActive: false }], {})?.id,
  undefined
);

const grouped = groupStockSelections([
  { slug: "shirt", size: " M ", color: "", qty: 1 },
  { slug: "shirt", size: "M", color: null, qty: 2 },
  { slug: "shirt", size: "M", color: "black", qty: 1 },
]);
assert.equal(grouped.length, 2);
assert.equal(grouped[0].qty, 3);
assert.equal(grouped[0].size, "M");
assert.equal(grouped[0].color, null);
assert.equal(normalizeStockOption("  "), null);

const colorVariants = buildCatalogVariants({
  colors: ["black", "white", "red"],
  stock: 8,
});
assert.equal(colorVariants.length, 3);
assert.equal(colorVariants.reduce((sum, variant) => sum + variant.stock, 0), 8);
assert.equal(
  resolveStockVariant(
    colorVariants.map((variant, index) => ({ ...variant, id: String(index) })),
    { color: "white" }
  )?.color,
  "white"
);
const sizeColorVariants = buildCatalogVariants({
  sizes: ["S", "M"],
  colors: ["black", "white"],
  stock: 8,
});
assert.equal(sizeColorVariants.length, 4);
assert.equal(sizeColorVariants.reduce((sum, variant) => sum + variant.stock, 0), 8);
assert.equal(
  sizeColorVariants.find((variant) => variant.size === "M" && variant.color === "white")?.stock,
  2
);

console.log("Stock helper tests passed");
