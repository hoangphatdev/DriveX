-- CreateEnum
CREATE TYPE "DepositStatus" AS ENUM ('HELD', 'RELEASED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "LedgerEventType" AS ENUM ('HOLD', 'RELEASE', 'REFUND');

-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "InspectionResult" AS ENUM ('PASS', 'FAIL');

-- CreateEnum
CREATE TYPE "KycStatus" AS ENUM ('NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ChatThreadStatus" AS ENUM ('ACTIVE', 'CLOSED');

-- AlterTable
ALTER TABLE "seller_profiles" ADD COLUMN     "kyc_decided_at" TIMESTAMPTZ,
ADD COLUMN     "kyc_decided_by" UUID,
ADD COLUMN     "kyc_decision_reason" TEXT,
ADD COLUMN     "kyc_status" "KycStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
ADD COLUMN     "kyc_submitted_at" TIMESTAMPTZ;

-- CreateTable
CREATE TABLE "escrow_deposits" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "buyer_id" UUID NOT NULL,
    "seller_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "inspection_id" UUID,
    "asking_price_snapshot" BIGINT NOT NULL,
    "deposit_amount" BIGINT NOT NULL,
    "status" "DepositStatus" NOT NULL DEFAULT 'HELD',
    "expires_at" TIMESTAMPTZ NOT NULL,
    "payment_token_hash" VARCHAR(64) NOT NULL,
    "gateway_ref" VARCHAR(120),
    "idempotency_key" UUID NOT NULL,
    "decision_reason" TEXT,
    "decided_by" UUID,
    "decided_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "escrow_deposits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "escrow_ledger_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "deposit_id" UUID NOT NULL,
    "event_type" "LedgerEventType" NOT NULL,
    "amount" BIGINT NOT NULL,
    "actor_id" UUID,
    "reason" TEXT,
    "gateway_event_id" VARCHAR(160),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "escrow_ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspections" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "deposit_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "buyer_id" UUID NOT NULL,
    "seller_id" UUID NOT NULL,
    "external_ref" VARCHAR(120),
    "scheduled_at" TIMESTAMPTZ NOT NULL,
    "status" "InspectionStatus" NOT NULL DEFAULT 'SCHEDULED',
    "overall_result" "InspectionResult",
    "accident_found" BOOLEAN,
    "flood_found" BOOLEAN,
    "odo_verified" BOOLEAN,
    "findings" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "inspections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_threads" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "buyer_id" UUID NOT NULL,
    "seller_id" UUID NOT NULL,
    "status" "ChatThreadStatus" NOT NULL DEFAULT 'ACTIVE',
    "last_message_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "chat_threads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "thread_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "body" VARCHAR(1000) NOT NULL,
    "read_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "escrow_deposits_inspection_id_key" ON "escrow_deposits"("inspection_id");

-- CreateIndex
CREATE UNIQUE INDEX "escrow_deposits_idempotency_key_key" ON "escrow_deposits"("idempotency_key");

-- CreateIndex
CREATE INDEX "escrow_deposits_seller_id_status_idx" ON "escrow_deposits"("seller_id", "status");

-- CreateIndex
CREATE INDEX "escrow_deposits_status_expires_at_idx" ON "escrow_deposits"("status", "expires_at");

-- CreateIndex
CREATE INDEX "escrow_deposits_buyer_id_created_at_idx" ON "escrow_deposits"("buyer_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "escrow_ledger_entries_gateway_event_id_key" ON "escrow_ledger_entries"("gateway_event_id");

-- CreateIndex
CREATE INDEX "escrow_ledger_entries_deposit_id_created_at_idx" ON "escrow_ledger_entries"("deposit_id", "created_at");

-- CreateIndex
CREATE INDEX "inspections_status_scheduled_at_idx" ON "inspections"("status", "scheduled_at");

-- CreateIndex
CREATE INDEX "inspections_deposit_id_status_idx" ON "inspections"("deposit_id", "status");

-- CreateIndex
CREATE INDEX "chat_threads_seller_id_last_message_at_idx" ON "chat_threads"("seller_id", "last_message_at" DESC);

-- CreateIndex
CREATE INDEX "chat_threads_buyer_id_last_message_at_idx" ON "chat_threads"("buyer_id", "last_message_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "chat_threads_buyer_id_seller_id_listing_id_key" ON "chat_threads"("buyer_id", "seller_id", "listing_id");

-- CreateIndex
CREATE INDEX "chat_messages_thread_id_created_at_idx" ON "chat_messages"("thread_id", "created_at");

-- CreateIndex
CREATE INDEX "seller_profiles_kyc_status_idx" ON "seller_profiles"("kyc_status");

-- AddForeignKey
ALTER TABLE "seller_profiles" ADD CONSTRAINT "seller_profiles_kyc_decided_by_fkey" FOREIGN KEY ("kyc_decided_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escrow_deposits" ADD CONSTRAINT "escrow_deposits_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escrow_deposits" ADD CONSTRAINT "escrow_deposits_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escrow_deposits" ADD CONSTRAINT "escrow_deposits_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escrow_deposits" ADD CONSTRAINT "escrow_deposits_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "car_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escrow_deposits" ADD CONSTRAINT "escrow_deposits_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "inspections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escrow_ledger_entries" ADD CONSTRAINT "escrow_ledger_entries_deposit_id_fkey" FOREIGN KEY ("deposit_id") REFERENCES "escrow_deposits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escrow_ledger_entries" ADD CONSTRAINT "escrow_ledger_entries_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_deposit_id_fkey" FOREIGN KEY ("deposit_id") REFERENCES "escrow_deposits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "car_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_threads" ADD CONSTRAINT "chat_threads_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "car_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_threads" ADD CONSTRAINT "chat_threads_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_threads" ADD CONSTRAINT "chat_threads_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_thread_id_fkey" FOREIGN KEY ("thread_id") REFERENCES "chat_threads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Raw SQL constraints and partial indexes (docs/architecture/database-schema.md §13.3).
ALTER TABLE "escrow_deposits" ADD CONSTRAINT "ck_deposit_terminal"
  CHECK ("status" = 'HELD' OR "decided_at" IS NOT NULL);
ALTER TABLE "escrow_deposits" ADD CONSTRAINT "ck_deposit_refund_reason"
  CHECK ("status" <> 'REFUNDED' OR ("decision_reason" IS NOT NULL AND length(btrim("decision_reason")) > 0));
ALTER TABLE "inspections" ADD CONSTRAINT "ck_inspection_result"
  CHECK ("status" NOT IN ('COMPLETED','FAILED') OR "overall_result" IS NOT NULL);
ALTER TABLE "seller_profiles" ADD CONSTRAINT "ck_kyc_rejected_reason"
  CHECK ("kyc_status" <> 'REJECTED' OR ("kyc_decision_reason" IS NOT NULL AND length(btrim("kyc_decision_reason")) > 0));

-- BR-18: one HELD deposit per buyer + listing (race-safe).
CREATE UNIQUE INDEX "uq_deposit_held_per_buyer_listing"
  ON "escrow_deposits"("buyer_id", "listing_id") WHERE "status" = 'HELD';

-- BR-20: one SCHEDULED inspection per deposit (race-safe).
CREATE UNIQUE INDEX "uq_inspection_scheduled_per_deposit"
  ON "inspections"("deposit_id") WHERE "status" = 'SCHEDULED';
