import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";
import { buildApp } from "../src/app.js";

const musica = vi.hoisted(() => ({
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
}));

const partitura = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("../src/lib/prisma.js", () => ({ prisma: { musica, partitura } }));

const minueto = { id: 1, titulo: "Minueto", compositor: "Bach" };

describe("rotas de músicas", () => {
    let app: Awaited<ReturnType<typeof buildApp>>;

    beforeAll(async () => {
        app = await buildApp();
    });
    afterAll(() => app.close());
    beforeEach(() => vi.resetAllMocks());

    it("lista as músicas", async () => {
        musica.findMany.mockResolvedValue([minueto]);

        const resposta = await app.inject({ method: "GET", url: "/musicas" });

        expect(resposta.statusCode).toBe(200);
        expect(resposta.json()).toEqual([minueto]);
    });

    it("cadastra uma música", async () => {
        musica.create.mockResolvedValue(minueto);

        const resposta = await app.inject({
            method: "POST",
            url: "/musicas",
            payload: { titulo: " Minueto ", compositor: "Bach" },
        });

        expect(resposta.statusCode).toBe(201);
        expect(musica.create).toHaveBeenCalledWith({
            data: { titulo: "Minueto", compositor: "Bach" },
        });
    });

    it("recusa campos vazios", async () => {
        const resposta = await app.inject({
            method: "POST",
            url: "/musicas",
            payload: { titulo: "   ", compositor: "" },
        });

        expect(resposta.statusCode).toBe(400);
        expect(musica.create).not.toHaveBeenCalled();
    });

    it("responde 404 para música inexistente", async () => {
        musica.findUnique.mockResolvedValue(null);

        const resposta = await app.inject({
            method: "GET",
            url: "/musicas/999",
        });

        expect(resposta.statusCode).toBe(404);
    });

    it("bloqueia escrita no modo somente leitura", async () => {
        vi.stubEnv("READ_ONLY", "true");
        const somenteLeitura = await buildApp();

        const resposta = await somenteLeitura.inject({
            method: "DELETE",
            url: "/musicas/1",
        });

        expect(resposta.statusCode).toBe(403);
        expect(musica.delete).not.toHaveBeenCalled();
        await somenteLeitura.close();
        vi.unstubAllEnvs();
    });

    it("responde 404 ao excluir música inexistente", async () => {
        partitura.findMany.mockResolvedValue([]);
        musica.delete.mockRejectedValue({ code: "P2025" });

        const resposta = await app.inject({
            method: "DELETE",
            url: "/musicas/999",
        });

        expect(resposta.statusCode).toBe(404);
    });
});
