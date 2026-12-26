import { prisma } from "../src/lib/prisma.js";

const nomes = [
  "Piano", "Violino", "Viola", "Violoncelo", "Contrabaixo",
  "Flauta", "Clarinete", "Saxofone", "Trompete", "Violão",
  "Orquestra",
];

try {
  await prisma.instrumento.createMany({
    data: nomes.map((nome) => ({ nome })),
    skipDuplicates: true,
  });
  console.log("Instrumentos cadastrados.");
} finally {
  await prisma.$disconnect();
}
