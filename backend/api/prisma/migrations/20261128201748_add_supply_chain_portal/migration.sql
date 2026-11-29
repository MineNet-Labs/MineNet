-- CreateEnum
CREATE TYPE "ShipmentStatus" AS ENUM ('PENDING', 'DISPATCHED', 'IN_TRANSIT', 'RECEIVING', 'DELIVERED', 'DELAYED', 'DISCREPANCY');

-- CreateEnum
CREATE TYPE "StockStatus" AS ENUM ('AVAILABLE', 'IN_TRANSIT', 'PENDING', 'RESERVED');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'QUALITY_CHECK', 'COMPLETED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RefineStage" AS ENUM ('INTAKE', 'REFINING', 'QUALITY_TESTING', 'REFINED');

-- CreateEnum
CREATE TYPE "DeclStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REQUIRES_ACTION', 'CLEARED', 'EXPORTED');

-- CreateEnum
CREATE TYPE "ScheduleStatus" AS ENUM ('ACTIVE', 'PAUSED');

-- CreateTable
CREATE TABLE "Shipment" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "lotCode" TEXT NOT NULL,
    "mineralType" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "qtyKg" DOUBLE PRECISION NOT NULL,
    "receivedKg" DOUBLE PRECISION,
    "status" "ShipmentStatus" NOT NULL DEFAULT 'PENDING',
    "carrier" TEXT NOT NULL,
    "vehicle" TEXT NOT NULL,
    "driver" TEXT NOT NULL,
    "sealId" TEXT NOT NULL,
    "departedAt" TIMESTAMP(3),
    "eta" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Shipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShipmentEvent" (
    "id" TEXT NOT NULL,
    "shipmentId" TEXT NOT NULL,
    "status" "ShipmentStatus" NOT NULL,
    "note" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShipmentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockLot" (
    "id" TEXT NOT NULL,
    "lotCode" TEXT NOT NULL,
    "mineralType" TEXT NOT NULL,
    "qtyKg" DOUBLE PRECISION NOT NULL,
    "location" TEXT NOT NULL,
    "status" "StockStatus" NOT NULL DEFAULT 'AVAILABLE',
    "origin" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockLot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessingBatch" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "lotCode" TEXT NOT NULL,
    "mineralType" TEXT NOT NULL,
    "inputT" DOUBLE PRECISION NOT NULL,
    "outputT" DOUBLE PRECISION,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "status" "BatchStatus" NOT NULL DEFAULT 'PENDING',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProcessingBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefineryBatch" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "lotCode" TEXT NOT NULL,
    "processingBatchId" TEXT,
    "mineralType" TEXT NOT NULL,
    "qtyT" DOUBLE PRECISION NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "stage" "RefineStage" NOT NULL DEFAULT 'INTAKE',
    "purityPct" DOUBLE PRECISION,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RefineryBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExportDeclaration" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "lotCode" TEXT NOT NULL,
    "mineralType" TEXT NOT NULL,
    "qtyKg" DOUBLE PRECISION NOT NULL,
    "destination" TEXT NOT NULL,
    "buyer" TEXT NOT NULL,
    "valueUsd" DOUBLE PRECISION NOT NULL,
    "royaltyUsd" DOUBLE PRECISION NOT NULL,
    "royaltyPaid" BOOLEAN NOT NULL DEFAULT false,
    "status" "DeclStatus" NOT NULL DEFAULT 'DRAFT',
    "docs" JSONB NOT NULL DEFAULT '{}',
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExportDeclaration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReportSchedule" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "report" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "nextRunAt" TIMESTAMP(3) NOT NULL,
    "status" "ScheduleStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReportSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Shipment_code_key" ON "Shipment"("code");

-- CreateIndex
CREATE INDEX "Shipment_lotCode_idx" ON "Shipment"("lotCode");

-- CreateIndex
CREATE INDEX "Shipment_status_idx" ON "Shipment"("status");

-- CreateIndex
CREATE INDEX "ShipmentEvent_shipmentId_occurredAt_idx" ON "ShipmentEvent"("shipmentId", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "StockLot_lotCode_key" ON "StockLot"("lotCode");

-- CreateIndex
CREATE INDEX "StockLot_location_idx" ON "StockLot"("location");

-- CreateIndex
CREATE INDEX "StockLot_status_idx" ON "StockLot"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessingBatch_code_key" ON "ProcessingBatch"("code");

-- CreateIndex
CREATE INDEX "ProcessingBatch_lotCode_idx" ON "ProcessingBatch"("lotCode");

-- CreateIndex
CREATE INDEX "ProcessingBatch_status_idx" ON "ProcessingBatch"("status");

-- CreateIndex
CREATE UNIQUE INDEX "RefineryBatch_code_key" ON "RefineryBatch"("code");

-- CreateIndex
CREATE INDEX "RefineryBatch_lotCode_idx" ON "RefineryBatch"("lotCode");

-- CreateIndex
CREATE INDEX "RefineryBatch_stage_idx" ON "RefineryBatch"("stage");

-- CreateIndex
CREATE UNIQUE INDEX "ExportDeclaration_code_key" ON "ExportDeclaration"("code");

-- CreateIndex
CREATE INDEX "ExportDeclaration_lotCode_idx" ON "ExportDeclaration"("lotCode");

-- CreateIndex
CREATE INDEX "ExportDeclaration_status_idx" ON "ExportDeclaration"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ReportSchedule_code_key" ON "ReportSchedule"("code");

-- AddForeignKey
ALTER TABLE "ShipmentEvent" ADD CONSTRAINT "ShipmentEvent_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefineryBatch" ADD CONSTRAINT "RefineryBatch_processingBatchId_fkey" FOREIGN KEY ("processingBatchId") REFERENCES "ProcessingBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
