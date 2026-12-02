-- CreateEnum
CREATE TYPE "PriorityLevel" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- CreateEnum
CREATE TYPE "FacilityStatus" AS ENUM ('OPERATIONAL', 'UNDER_REVIEW', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "ComplianceRating" AS ENUM ('COMPLIANT', 'REQUIRES_ATTENTION', 'NON_COMPLIANT');

-- CreateEnum
CREATE TYPE "AuditStatus" AS ENUM ('PENDING', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE');

-- CreateEnum
CREATE TYPE "VerifyStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CaseStatus" AS ENUM ('PENDING_REVIEW', 'ACTION_REQUIRED', 'ESCALATED', 'DUE_TODAY', 'RESOLVED', 'CLOSED');

-- CreateTable
CREATE TABLE "Facility" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "facilityType" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "status" "FacilityStatus" NOT NULL DEFAULT 'OPERATIONAL',
    "compliance" "ComplianceRating" NOT NULL DEFAULT 'COMPLIANT',
    "operator" TEXT NOT NULL,
    "licence" TEXT NOT NULL,
    "lastAuditAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Facility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplianceAudit" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "auditType" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "status" "AuditStatus" NOT NULL DEFAULT 'PENDING',
    "auditor" TEXT NOT NULL,
    "result" TEXT,
    "findings" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ComplianceAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentVerification" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "verifyType" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "submittedBy" TEXT NOT NULL,
    "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "status" "VerifyStatus" NOT NULL DEFAULT 'PENDING',
    "checks" JSONB NOT NULL DEFAULT '[]',
    "note" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplianceCase" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "issue" TEXT NOT NULL,
    "responsible" TEXT NOT NULL,
    "severity" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "stage" TEXT NOT NULL,
    "status" "CaseStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "notes" JSONB NOT NULL DEFAULT '[]',
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ComplianceCase_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Facility_code_key" ON "Facility"("code");

-- CreateIndex
CREATE INDEX "Facility_status_idx" ON "Facility"("status");

-- CreateIndex
CREATE INDEX "Facility_compliance_idx" ON "Facility"("compliance");

-- CreateIndex
CREATE UNIQUE INDEX "ComplianceAudit_code_key" ON "ComplianceAudit"("code");

-- CreateIndex
CREATE INDEX "ComplianceAudit_facilityId_idx" ON "ComplianceAudit"("facilityId");

-- CreateIndex
CREATE INDEX "ComplianceAudit_status_idx" ON "ComplianceAudit"("status");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentVerification_code_key" ON "DocumentVerification"("code");

-- CreateIndex
CREATE INDEX "DocumentVerification_ref_idx" ON "DocumentVerification"("ref");

-- CreateIndex
CREATE INDEX "DocumentVerification_status_idx" ON "DocumentVerification"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ComplianceCase_code_key" ON "ComplianceCase"("code");

-- CreateIndex
CREATE INDEX "ComplianceCase_ref_idx" ON "ComplianceCase"("ref");

-- CreateIndex
CREATE INDEX "ComplianceCase_status_idx" ON "ComplianceCase"("status");

-- AddForeignKey
ALTER TABLE "ComplianceAudit" ADD CONSTRAINT "ComplianceAudit_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE CASCADE ON UPDATE CASCADE;
