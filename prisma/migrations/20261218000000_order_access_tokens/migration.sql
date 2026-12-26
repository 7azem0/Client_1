-- Private guest access for order tracking and payment proof submission.
-- Only a SHA-256 hash is stored; the random token is sent to the browser once.
ALTER TABLE "Order"
  ADD COLUMN "accessTokenHash" TEXT,
  ADD COLUMN "accessTokenExpiresAt" TIMESTAMPTZ(6);

CREATE UNIQUE INDEX "Order_accessTokenHash_key"
  ON "Order"("accessTokenHash");
