-- CreateEnum
CREATE TYPE "ReportReasonCategory" AS ENUM ('STALE_SOLD', 'WRONG_SPECS', 'SUSPECTED_FRAUD');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'RESOLVED');

-- CreateEnum
CREATE TYPE "ReportResolutionAction" AS ENUM ('DISMISS', 'REQUEUE', 'REJECT');

-- CreateEnum
CREATE TYPE "PriceAlertStatus" AS ENUM ('UNREAD', 'READ');

-- CreateTable
CREATE TABLE "listing_reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reporter_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "reason_category" "ReportReasonCategory" NOT NULL,
    "note" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolution_action" "ReportResolutionAction",
    "resolution_reason" TEXT,
    "resolved_by" UUID,
    "resolved_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_drop_alerts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "buyer_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "old_price" BIGINT NOT NULL,
    "new_price" BIGINT NOT NULL,
    "approval_event_id" UUID NOT NULL,
    "status" "PriceAlertStatus" NOT NULL DEFAULT 'UNREAD',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMPTZ,

    CONSTRAINT "price_drop_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "listing_reports_status_created_at_idx" ON "listing_reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "listing_reports_listing_id_status_idx" ON "listing_reports"("listing_id", "status");

-- CreateIndex
CREATE INDEX "price_drop_alerts_buyer_id_status_created_at_idx" ON "price_drop_alerts"("buyer_id", "status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "price_drop_alerts_listing_id_status_idx" ON "price_drop_alerts"("listing_id", "status");

-- AddForeignKey
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "car_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_drop_alerts" ADD CONSTRAINT "price_drop_alerts_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_drop_alerts" ADD CONSTRAINT "price_drop_alerts_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "car_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Raw SQL constraints and partial indexes (docs/architecture/database-schema.md §12.3).
ALTER TABLE "listing_reports" ADD CONSTRAINT "ck_report_resolution"
  CHECK ("status" = 'OPEN' OR ("resolution_action" IS NOT NULL AND "resolved_at" IS NOT NULL));
ALTER TABLE "listing_reports" ADD CONSTRAINT "ck_report_reject_reason"
  CHECK ("resolution_action" <> 'REJECT' OR ("resolution_reason" IS NOT NULL AND length(btrim("resolution_reason")) > 0));
ALTER TABLE "price_drop_alerts" ADD CONSTRAINT "ck_alert_price_drop"
  CHECK ("new_price" < "old_price");

-- BR-14: one OPEN report per buyer + listing (race-safe).
CREATE UNIQUE INDEX "uq_report_open_per_buyer_listing"
  ON "listing_reports"("reporter_id", "listing_id") WHERE "status" = 'OPEN';

-- BR-16: one UNREAD alert per approved price change (idempotency key + dedupe).
CREATE UNIQUE INDEX "uq_alert_unread_per_event"
  ON "price_drop_alerts"("buyer_id", "listing_id", "approval_event_id") WHERE "status" = 'UNREAD';
