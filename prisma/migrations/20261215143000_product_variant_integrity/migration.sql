
-- Prevent empty or whitespace-only variant options.
ALTER TABLE "ProductVariant"
ADD CONSTRAINT "ProductVariant_size_nonblank"
CHECK ("size" IS NULL OR BTRIM("size") <> '');

ALTER TABLE "ProductVariant"
ADD CONSTRAINT "ProductVariant_color_nonblank"
CHECK ("color" IS NULL OR BTRIM("color") <> '');

-- Prevent duplicate size/colour combinations per product.
-- NULL values are treated as empty strings.
-- Case and surrounding whitespace are normalized.
CREATE UNIQUE INDEX "ProductVariant_unique_options_per_product"
ON "ProductVariant" (
  "productId",
  LOWER(BTRIM(COALESCE("size", ''))),
  LOWER(BTRIM(COALESCE("color", '')))
);

-- Comparison prices cannot be negative.
ALTER TABLE "Product"
ADD CONSTRAINT "Product_compareAtPrice_nonnegative"
CHECK ("compareAtPrice" IS NULL OR "compareAtPrice" >= 0);
