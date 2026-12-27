import bcrypt from "bcryptjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app.js";

const admin = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock("../src/lib/prisma.js", () => ({ prisma: { admin } }));

// senha inventada, só para o teste
const usuario = {
    id: 1,
    email: "admin@teste.com",
    senhaHash: bcrypt.hashSync("senha-de-teste", 4),
    papel: "ADMIN",
};

describe("login", () => {
    let app: Awaited<ReturnType<typeof buildApp>>;

    beforeAll(async () => {
        app = await buildApp();
        await app.ready();
    });
    afterAll(() => app.close());
    beforeEach(() => vi.resetAllMocks());

    const entrar = (email: string, senha: string) =>
        app.inject({
            method: "POST",
            url: "/auth/login",
            payload: { email, senha },
        });

    it("devolve um token de administrador", async () => {
        admin.findUnique.mockResolvedValue(usuario);

        const resposta = await entrar(usuario.email, "senha-de-teste");

        expect(resposta.statusCode).toBe(200);
        expect(app.jwt.decode(resposta.json().token)).toMatchObject({
            sub: 1,
            papel: "ADMIN",
        });
    });

    it("recusa senha errada", async () => {
        admin.findUnique.mockResolvedValue(usuario);

        const resposta = await entrar(usuario.email, "senha-errada");

        expect(resposta.statusCode).toBe(401);
        expect(resposta.json()).not.toHaveProperty("token");
    });

    it("recusa e-mail que não existe", async () => {
        admin.findUnique.mockResolvedValue(null);

        const resposta = await entrar("ninguem@teste.com", "senha-de-teste");

        expect(resposta.statusCode).toBe(401);
    });
});
