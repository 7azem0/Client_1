-- CreateTable
CREATE TABLE "HomepageVideo" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "thumbnailUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "HomepageVideo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HomepageVideo_isActive_sortOrder_idx" ON "HomepageVideo"("isActive", "sortOrder");
