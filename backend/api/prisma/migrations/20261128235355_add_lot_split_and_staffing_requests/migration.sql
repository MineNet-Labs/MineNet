-- AlterTable
ALTER TABLE "MineralLot" ADD COLUMN     "parentLotId" TEXT;

-- CreateTable
CREATE TABLE "StaffingRequest" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "roleCategory" TEXT NOT NULL,
    "availableWorkers" INTEGER NOT NULL,
    "neededWorkers" INTEGER NOT NULL,
    "dailyRateRwf" DOUBLE PRECISION NOT NULL,
    "monthlyBudgetRwf" DOUBLE PRECISION NOT NULL,
    "justification" TEXT NOT NULL,
    "requestedBy" TEXT NOT NULL,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "decidedBy" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StaffingRequest_code_key" ON "StaffingRequest"("code");

-- CreateIndex
CREATE INDEX "StaffingRequest_siteId_idx" ON "StaffingRequest"("siteId");

-- CreateIndex
CREATE INDEX "StaffingRequest_status_idx" ON "StaffingRequest"("status");

-- AddForeignKey
ALTER TABLE "MineralLot" ADD CONSTRAINT "MineralLot_parentLotId_fkey" FOREIGN KEY ("parentLotId") REFERENCES "MineralLot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffingRequest" ADD CONSTRAINT "StaffingRequest_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "MineSite"("id") ON DELETE CASCADE ON UPDATE CASCADE;
