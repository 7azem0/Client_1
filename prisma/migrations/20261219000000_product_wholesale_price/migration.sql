-- Optional administrator-defined wholesale price for each product.
ALTER TABLE "Product"
ADD COLUMN "wholesalePrice" DECIMAL(10, 2);

ALTER TABLE "Product"
ADD CONSTRAINT "Product_wholesalePrice_nonnegative"
CHECK ("wholesalePrice" IS NULL OR "wholesalePrice" >= 0);
