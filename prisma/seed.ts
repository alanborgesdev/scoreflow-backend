import { prisma } from "../src/lib/prisma.js";
import bcrypt from "bcryptjs";

const nomes = [
    "Piano",
    "Violino",
    "Viola",
    "Violoncelo",
    "Contrabaixo",
    "Flauta",
    "Clarinete",
    "Saxofone",
    "Trompete",
    "Violão",
    "Orquestra",
];

try {
    await prisma.instrumento.createMany({
        data: nomes.map((nome) => ({ nome })),
        skipDuplicates: true,
    });
    console.log("Instrumentos cadastrados.");
    const email = process.env.ADMIN_EMAIL;
    const senha = process.env.ADMIN_SENHA;
    if (!email || !senha || senha.length < 8) {
        throw new Error(
            "Configure ADMIN_EMAIL e ADMIN_SENHA com 8 caracteres ou mais",
        );
    }

    const senhaHash = await bcrypt.hash(senha, 12);
    await prisma.admin.upsert({
        where: { email },
        update: { senhaHash },
        create: { email, senhaHash },
    });
    console.log("Admin cadastrado.");
} finally {
    await prisma.$disconnect();
}
