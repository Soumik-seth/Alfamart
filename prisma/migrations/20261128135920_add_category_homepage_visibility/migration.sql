-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "showOnHomepage" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Category_showOnHomepage_idx" ON "Category"("showOnHomepage");
