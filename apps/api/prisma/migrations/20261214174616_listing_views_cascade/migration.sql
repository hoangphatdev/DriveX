-- DropForeignKey
ALTER TABLE "listing_views" DROP CONSTRAINT "listing_views_listing_id_fkey";

-- AddForeignKey
ALTER TABLE "listing_views" ADD CONSTRAINT "listing_views_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "car_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
