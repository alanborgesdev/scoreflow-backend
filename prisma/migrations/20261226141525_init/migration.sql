-- CreateEnum
CREATE TYPE "Licenca" AS ENUM ('DOMINIO_PUBLICO', 'CC_BY', 'CC_BY_SA');

-- CreateTable
CREATE TABLE "Musica" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "compositor" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Musica_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Instrumento" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,

    CONSTRAINT "Instrumento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Partitura" (
    "id" SERIAL NOT NULL,
    "arquivoUrl" TEXT NOT NULL,
    "fonte" TEXT NOT NULL,
    "licenca" "Licenca" NOT NULL,
    "credito" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "musicaId" INTEGER NOT NULL,
    "instrumentoId" INTEGER NOT NULL,

    CONSTRAINT "Partitura_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Instrumento_nome_key" ON "Instrumento"("nome");

-- AddForeignKey
ALTER TABLE "Partitura" ADD CONSTRAINT "Partitura_musicaId_fkey" FOREIGN KEY ("musicaId") REFERENCES "Musica"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Partitura" ADD CONSTRAINT "Partitura_instrumentoId_fkey" FOREIGN KEY ("instrumentoId") REFERENCES "Instrumento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
