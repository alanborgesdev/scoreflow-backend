-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('ADMIN', 'DEMO');

-- AlterTable
ALTER TABLE "Admin" ADD COLUMN     "papel" "Papel" NOT NULL DEFAULT 'ADMIN';
