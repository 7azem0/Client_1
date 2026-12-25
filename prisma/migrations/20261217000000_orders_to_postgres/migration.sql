-- Order pipeline moves to PostgreSQL (guest checkout + the store's full
-- status machine and payment methods).

-- Guest checkout: storefront orders are not tied to a registered user.
ALTER TABLE "Order" ALTER COLUMN "userId" DROP NOT NULL;

-- The store's state machine (JSON orders) uses three states the original
-- PG enum lacked. PG12+ allows ADD VALUE inside a transaction as long as
-- the new values are not used in the same transaction.
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'PENDING_PAYMENT';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'PAID';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'REFUNDED';

-- Storefront payment methods (data ids: cod/vodafone/instapay/card).
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'VODAFONE_CASH';
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'INSTAPAY';
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'CARD';
