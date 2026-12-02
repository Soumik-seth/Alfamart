-- CreateTable
CREATE TABLE "GiftHamper" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "compareAtPrice" DECIMAL(10,2),
    "imageUrl" TEXT NOT NULL,
    "imagePublicId" TEXT,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GiftHamper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftHamperItem" (
    "id" TEXT NOT NULL,
    "hamperId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "GiftHamperItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GiftHamper_slug_key" ON "GiftHamper"("slug");

-- CreateIndex
CREATE INDEX "GiftHamper_isActive_idx" ON "GiftHamper"("isActive");

-- CreateIndex
CREATE INDEX "GiftHamper_isFeatured_idx" ON "GiftHamper"("isFeatured");

-- CreateIndex
CREATE INDEX "GiftHamperItem_productId_idx" ON "GiftHamperItem"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "GiftHamperItem_hamperId_productId_key" ON "GiftHamperItem"("hamperId", "productId");

-- AddForeignKey
ALTER TABLE "GiftHamperItem" ADD CONSTRAINT "GiftHamperItem_hamperId_fkey" FOREIGN KEY ("hamperId") REFERENCES "GiftHamper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftHamperItem" ADD CONSTRAINT "GiftHamperItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
