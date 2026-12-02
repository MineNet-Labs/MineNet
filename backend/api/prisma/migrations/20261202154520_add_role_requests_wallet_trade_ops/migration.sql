-- CreateEnum
CREATE TYPE "TradeContractStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'AWAITING_SIGNATURES', 'ACTIVE', 'PARTIALLY_FULFILLED', 'FULFILLED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "TradeOrderStatus" AS ENUM ('AWAITING_CONFIRMATION', 'CONFIRMED', 'PROCESSING', 'PARTIALLY_FULFILLED', 'DISPATCHED', 'DELIVERED', 'COMPLETED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "PaymentObligationState" AS ENUM ('PENDING', 'OVERDUE', 'MANUAL_RECORD', 'PARTIALLY_PAID', 'RECONCILED', 'ADJUSTMENT');

-- CreateTable
CREATE TABLE "RoleRequest" (
    "id" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "orgName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "docs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "details" JSONB,
    "welcomed" BOOLEAN NOT NULL DEFAULT false,
    "decidedBy" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoleRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayrollWallet" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "balanceRwf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "autoPay" BOOLEAN NOT NULL DEFAULT false,
    "payDay" INTEGER NOT NULL DEFAULT 28,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayrollWallet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WalletFunding" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "amountRwf" DOUBLE PRECISION NOT NULL,
    "source" TEXT NOT NULL,
    "txHash" TEXT,
    "fundedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WalletFunding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TradeContract" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "contractType" TEXT NOT NULL,
    "counterparty" TEXT NOT NULL,
    "mineralType" TEXT NOT NULL,
    "qtyKg" DOUBLE PRECISION NOT NULL,
    "totalUsd" DOUBLE PRECISION NOT NULL,
    "termEnds" TIMESTAMP(3) NOT NULL,
    "status" "TradeContractStatus" NOT NULL DEFAULT 'DRAFT',
    "offerId" TEXT,
    "sellerSigned" BOOLEAN NOT NULL DEFAULT false,
    "buyerSigned" BOOLEAN NOT NULL DEFAULT false,
    "paymentTerms" TEXT NOT NULL,
    "incoterm" TEXT NOT NULL,
    "dispute" TEXT,
    "events" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TradeContract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TradeOrder" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "buyer" TEXT NOT NULL,
    "mineralType" TEXT NOT NULL,
    "qtyKg" DOUBLE PRECISION NOT NULL,
    "fulfilledKg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalUsd" DOUBLE PRECISION NOT NULL,
    "status" "TradeOrderStatus" NOT NULL DEFAULT 'AWAITING_CONFIRMATION',
    "dueAt" TIMESTAMP(3) NOT NULL,
    "milestone" TEXT NOT NULL DEFAULT 'Confirmation',
    "deliveries" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TradeOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentObligation" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "milestone" TEXT NOT NULL,
    "payer" TEXT NOT NULL,
    "payee" TEXT NOT NULL,
    "amountUsd" DOUBLE PRECISION NOT NULL,
    "paidUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "state" "PaymentObligationState" NOT NULL DEFAULT 'PENDING',
    "method" TEXT,
    "reference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentObligation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RoleRequest_walletAddress_idx" ON "RoleRequest"("walletAddress");

-- CreateIndex
CREATE INDEX "RoleRequest_status_idx" ON "RoleRequest"("status");

-- CreateIndex
CREATE UNIQUE INDEX "PayrollWallet_organizationId_key" ON "PayrollWallet"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "WalletFunding_code_key" ON "WalletFunding"("code");

-- CreateIndex
CREATE INDEX "WalletFunding_walletId_idx" ON "WalletFunding"("walletId");

-- CreateIndex
CREATE UNIQUE INDEX "TradeContract_code_key" ON "TradeContract"("code");

-- CreateIndex
CREATE INDEX "TradeContract_status_idx" ON "TradeContract"("status");

-- CreateIndex
CREATE UNIQUE INDEX "TradeOrder_code_key" ON "TradeOrder"("code");

-- CreateIndex
CREATE INDEX "TradeOrder_contractId_idx" ON "TradeOrder"("contractId");

-- CreateIndex
CREATE INDEX "TradeOrder_status_idx" ON "TradeOrder"("status");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentObligation_code_key" ON "PaymentObligation"("code");

-- CreateIndex
CREATE INDEX "PaymentObligation_orderId_idx" ON "PaymentObligation"("orderId");

-- CreateIndex
CREATE INDEX "PaymentObligation_state_idx" ON "PaymentObligation"("state");

-- AddForeignKey
ALTER TABLE "WalletFunding" ADD CONSTRAINT "WalletFunding_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "PayrollWallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TradeOrder" ADD CONSTRAINT "TradeOrder_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "TradeContract"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentObligation" ADD CONSTRAINT "PaymentObligation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "TradeOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
