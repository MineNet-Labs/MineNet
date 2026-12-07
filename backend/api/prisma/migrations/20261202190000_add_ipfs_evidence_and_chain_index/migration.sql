-- CreateEnum
CREATE TYPE "StorageVisibility" AS ENUM ('PRIVATE', 'PUBLIC');

-- AlterTable
ALTER TABLE "MineSite" ADD COLUMN     "chainSiteId" BIGINT,
ADD COLUMN     "siteRefBytes32" TEXT;

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "storageProvider" TEXT NOT NULL DEFAULT 'local-legacy',
ADD COLUMN     "cid" TEXT,
ADD COLUMN     "cipherSha256" TEXT,
ADD COLUMN     "wrappedKey" TEXT,
ADD COLUMN     "keyVersion" INTEGER,
ADD COLUMN     "visibility" "StorageVisibility" NOT NULL DEFAULT 'PRIVATE';

-- CreateTable
CREATE TABLE "Evidence" (
    "id" TEXT NOT NULL,
    "anchorHash" TEXT NOT NULL,
    "manifestCid" TEXT NOT NULL,
    "providerCid" TEXT,
    "kind" TEXT NOT NULL,
    "visibility" "StorageVisibility" NOT NULL DEFAULT 'PRIVATE',
    "manifest" JSONB NOT NULL,
    "documentIds" TEXT[],
    "organizationId" TEXT,
    "lotId" TEXT,
    "createdBy" TEXT,
    "anchoredTxHash" TEXT,
    "anchoredContract" TEXT,
    "anchoredFunction" TEXT,
    "anchoredEvent" TEXT,
    "anchoredBlock" BIGINT,
    "anchoredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChainEvent" (
    "id" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "contractName" TEXT NOT NULL,
    "contractAddress" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "blockNumber" BIGINT NOT NULL,
    "txHash" TEXT NOT NULL,
    "logIndex" INTEGER NOT NULL,
    "args" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChainEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MineSite_chainSiteId_key" ON "MineSite"("chainSiteId");

-- CreateIndex
CREATE UNIQUE INDEX "MineSite_siteRefBytes32_key" ON "MineSite"("siteRefBytes32");

-- CreateIndex
CREATE INDEX "Document_keccak256Hash_idx" ON "Document"("keccak256Hash");

-- CreateIndex
CREATE INDEX "Document_cid_idx" ON "Document"("cid");

-- CreateIndex
CREATE UNIQUE INDEX "Evidence_anchorHash_key" ON "Evidence"("anchorHash");

-- CreateIndex
CREATE UNIQUE INDEX "Evidence_manifestCid_key" ON "Evidence"("manifestCid");

-- CreateIndex
CREATE INDEX "Evidence_lotId_idx" ON "Evidence"("lotId");

-- CreateIndex
CREATE INDEX "Evidence_organizationId_idx" ON "Evidence"("organizationId");

-- CreateIndex
CREATE INDEX "Evidence_anchoredTxHash_idx" ON "Evidence"("anchoredTxHash");

-- CreateIndex
CREATE INDEX "ChainEvent_contractName_eventName_idx" ON "ChainEvent"("contractName", "eventName");

-- CreateIndex
CREATE INDEX "ChainEvent_blockNumber_idx" ON "ChainEvent"("blockNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ChainEvent_txHash_logIndex_key" ON "ChainEvent"("txHash", "logIndex");
