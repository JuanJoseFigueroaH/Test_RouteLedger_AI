-- AlterTable: merchants — add timezone column
ALTER TABLE "merchants" ADD COLUMN "timezone" VARCHAR(50) NOT NULL DEFAULT 'America/Bogota';

-- CreateIndex: merchants name index
CREATE INDEX "merchants_name_idx" ON "merchants"("name");

-- CreateIndex: couriers name index
CREATE INDEX "couriers_name_idx" ON "couriers"("name");

-- AlterTable: merchant_rates — restructure from status-based to versioned rates
-- Drop old unique constraint
DROP INDEX IF EXISTS "merchant_rates_merchant_id_status_valid_from_key";

-- Drop old columns
ALTER TABLE "merchant_rates" DROP COLUMN IF EXISTS "status";
ALTER TABLE "merchant_rates" DROP COLUMN IF EXISTS "amount";

-- Add new columns
ALTER TABLE "merchant_rates" ADD COLUMN IF NOT EXISTS "base_amount" DECIMAL(12,2) NOT NULL DEFAULT 0;
ALTER TABLE "merchant_rates" ADD COLUMN IF NOT EXISTS "per_km_amount" DECIMAL(12,2) NOT NULL DEFAULT 0;
ALTER TABLE "merchant_rates" ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;

-- Alter total_cost precision in merchant_rates (no-op if already correct)
-- Note: amount column was already DECIMAL, just changing precision
ALTER TABLE "deliveries" ALTER COLUMN "total_cost" TYPE DECIMAL(12,2);

-- Add new unique constraint for merchant_rates
CREATE UNIQUE INDEX "merchant_rates_merchant_id_version_key" ON "merchant_rates"("merchant_id", "version");

-- CreateIndex: merchant_rates lookup
CREATE INDEX "merchant_rates_merchant_id_valid_from_idx" ON "merchant_rates"("merchant_id", "valid_from");

-- AlterTable: deliveries — add coordinate columns
ALTER TABLE "deliveries" ADD COLUMN IF NOT EXISTS "pickup_lat" DOUBLE PRECISION;
ALTER TABLE "deliveries" ADD COLUMN IF NOT EXISTS "pickup_lng" DOUBLE PRECISION;
ALTER TABLE "deliveries" ADD COLUMN IF NOT EXISTS "delivery_lat" DOUBLE PRECISION;
ALTER TABLE "deliveries" ADD COLUMN IF NOT EXISTS "delivery_lng" DOUBLE PRECISION;

-- CreateIndex: deliveries courier_id + updated_at compound index
CREATE INDEX "deliveries_courier_id_updated_at_idx" ON "deliveries"("courier_id", "updated_at");

-- CreateTable: cost_calculations
CREATE TABLE "cost_calculations" (
    "id" UUID NOT NULL,
    "delivery_id" UUID NOT NULL,
    "merchant_rate_id" UUID NOT NULL,
    "rate_version" INTEGER NOT NULL,
    "terminal_status" "DeliveryStatus" NOT NULL,
    "terminal_event_occurred_at" TIMESTAMP(3) NOT NULL,
    "base_amount" DECIMAL(12,2) NOT NULL,
    "distance_km" DECIMAL(10,3) NOT NULL,
    "per_km_amount" DECIMAL(12,2) NOT NULL,
    "distance_cost" DECIMAL(12,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "night_surcharge_applied" BOOLEAN NOT NULL DEFAULT false,
    "night_surcharge_percent" DECIMAL(5,4) NOT NULL DEFAULT 0,
    "night_surcharge_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_cost" DECIMAL(12,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'COP',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cost_calculations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: cost_calculations unique delivery
CREATE UNIQUE INDEX "cost_calculations_delivery_id_key" ON "cost_calculations"("delivery_id");

-- CreateIndex: cost_calculations indexes
CREATE INDEX "cost_calculations_delivery_id_idx" ON "cost_calculations"("delivery_id");
CREATE INDEX "cost_calculations_terminal_event_occurred_at_idx" ON "cost_calculations"("terminal_event_occurred_at");

-- AddForeignKey: cost_calculations → deliveries
ALTER TABLE "cost_calculations" ADD CONSTRAINT "cost_calculations_delivery_id_fkey" FOREIGN KEY ("delivery_id") REFERENCES "deliveries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: cost_calculations → merchant_rates
ALTER TABLE "cost_calculations" ADD CONSTRAINT "cost_calculations_merchant_rate_id_fkey" FOREIGN KEY ("merchant_rate_id") REFERENCES "merchant_rates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable: user_merchants
CREATE TABLE "user_merchants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_merchants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: user_merchants unique + lookup
CREATE UNIQUE INDEX "user_merchants_user_id_merchant_id_key" ON "user_merchants"("user_id", "merchant_id");
CREATE INDEX "user_merchants_user_id_idx" ON "user_merchants"("user_id");
CREATE INDEX "user_merchants_merchant_id_idx" ON "user_merchants"("merchant_id");

-- AddForeignKey: user_merchants → users (cascade delete)
ALTER TABLE "user_merchants" ADD CONSTRAINT "user_merchants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: user_merchants → merchants (cascade delete)
ALTER TABLE "user_merchants" ADD CONSTRAINT "user_merchants_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
