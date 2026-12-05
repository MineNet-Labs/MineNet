-- CreateEnum
CREATE TYPE "DocumentAccessAction" AS ENUM ('VIEW', 'PREVIEW', 'DOWNLOAD', 'PIN', 'DELETE', 'AUDIT_READ');

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "uploadedById" TEXT;

-- AlterTable
ALTER TABLE "Evidence" ADD COLUMN     "createdById" TEXT;

-- CreateTable
CREATE TABLE "DocumentAccessLog" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "evidenceId" TEXT,
    "action" "DocumentAccessAction" NOT NULL,
    "allowed" BOOLEAN NOT NULL,
    "reason" TEXT NOT NULL,
    "userId" TEXT,
    "organizationId" TEXT,
    "roles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ip" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentAccessLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DocumentAccessLog_documentId_createdAt_idx" ON "DocumentAccessLog"("documentId", "createdAt");

-- CreateIndex
CREATE INDEX "DocumentAccessLog_userId_createdAt_idx" ON "DocumentAccessLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "DocumentAccessLog_allowed_createdAt_idx" ON "DocumentAccessLog"("allowed", "createdAt");

-- CreateIndex
CREATE INDEX "Document_uploadedById_idx" ON "Document"("uploadedById");

