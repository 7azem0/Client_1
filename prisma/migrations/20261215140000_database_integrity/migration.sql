
-- Prevent negative inventory.
ALTER TABLE "ProductVariant"
ADD CONSTRAINT "ProductVariant_stock_nonnegative"
CHECK ("stock" >= 0);

-- Prevent negative product prices.
ALTER TABLE "Product"
ADD CONSTRAINT "Product_price_nonnegative"
CHECK ("price" >= 0);

-- Validate order monetary values.
ALTER TABLE "Order"
ADD CONSTRAINT "Order_amounts_nonnegative"
CHECK (
  "subtotal" >= 0
  AND "shippingFee" >= 0
  AND "discount" >= 0
  AND "total" >= 0
);

-- Validate order item quantities and amounts.
ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_quantity_positive"
CHECK ("quantity" > 0);

ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_amounts_nonnegative"
CHECK (
  "unitPrice" >= 0
  AND "lineTotal" >= 0
);

-- Validate payment and refund amounts.
ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_amount_positive"
CHECK ("amount" > 0);

ALTER TABLE "Refund"
ADD CONSTRAINT "Refund_amount_positive"
CHECK ("amount" > 0);

-- Ratings must be between 1 and 5.
ALTER TABLE "Review"
ADD CONSTRAINT "Review_rating_valid"
CHECK ("rating" BETWEEN 1 AND 5);

-- Return quantities must be positive.
ALTER TABLE "ReturnRequestItem"
ADD CONSTRAINT "ReturnRequestItem_quantity_positive"
CHECK ("quantity" > 0);

-- One default address per customer.
CREATE UNIQUE INDEX "Address_one_default_per_user"
ON "Address" ("userId")
WHERE "isDefault" = true;

-- One primary image per product.
CREATE UNIQUE INDEX "ProductImage_one_primary_per_product"
ON "ProductImage" ("productId")
WHERE "isPrimary" = true;

-- Banner end date must be later than its start date.
ALTER TABLE "Banner"
ADD CONSTRAINT "Banner_dates_valid"
CHECK (
  "startsAt" IS NULL
  OR "endsAt" IS NULL
  OR "endsAt" > "startsAt"
);
