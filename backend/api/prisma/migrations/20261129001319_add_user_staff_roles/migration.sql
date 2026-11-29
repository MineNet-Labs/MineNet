-- AlterTable
ALTER TABLE "User" ADD COLUMN     "staffRoles" TEXT[] DEFAULT ARRAY[]::TEXT[];
