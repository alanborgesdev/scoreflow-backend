import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app.js";

const prisma = vi.hoisted(() => ({
    partitura: { findFirst: vi.fn(), update: vi.fn() },
    instrumento: { findUnique: vi.fn() },
}));
vi.mock("../src/lib/prisma.js", () => ({ prisma }));

const dados = {
    instrumentoId: 2,
    fonte: "Mutopia",
    fonteUrl: "",
    licenca: "DOMINIO_PUBLICO",
    credito: "Editor de teste",
};

describe("edição de partitura", () => {
    let app: Awaited<ReturnType<typeof buildApp>>;

    beforeAll(async () => {
        app = await buildApp();
        await app.ready();
    });
    afterAll(() => app.close());
    beforeEach(() => {
        vi.resetAllMocks();
        prisma.partitura.findFirst.mockResolvedValue({ id: 10 });
        prisma.instrumento.findUnique.mockResolvedValue({ id: 2 });
        prisma.partitura.update.mockResolvedValue({ id: 10 });
    });

    const editar = (payload: object, papel: "ADMIN" | "DEMO" = "ADMIN") =>
        app.inject({
            method: "PUT",
            url: "/musicas/1/partituras/10",
            headers: { authorization: `Bearer ${app.jwt.sign({ sub: 1, papel })}` },
            payload,
        });

    it("salva os dados e apaga o link vazio", async () => {
        const resposta = await editar(dados);

        expect(resposta.statusCode).toBe(200);
        expect(prisma.partitura.update).toHaveBeenCalledWith({
            where: { id: 10 },
            data: { ...dados, fonteUrl: null },
        });
    });

    it("responde 404 para partitura de outra música", async () => {
        prisma.partitura.findFirst.mockResolvedValue(null);

        const resposta = await editar(dados);

        expect(resposta.statusCode).toBe(404);
        expect(prisma.partitura.update).not.toHaveBeenCalled();
    });

    it("recusa link que não é http", async () => {
        const resposta = await editar({ ...dados, fonteUrl: "javascript:alert(1)" });

        expect(resposta.statusCode).toBe(400);
        expect(prisma.partitura.update).not.toHaveBeenCalled();
    });

    it("bloqueia o visitante", async () => {
        const resposta = await editar(dados, "DEMO");

        expect(resposta.statusCode).toBe(403);
        expect(prisma.partitura.update).not.toHaveBeenCalled();
    });
});
