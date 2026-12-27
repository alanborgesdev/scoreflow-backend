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
    findFirst: vi.fn(),
    count: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
}));

const partitura = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("../src/lib/prisma.js", () => ({ prisma: { musica, partitura } }));

const minueto = { id: 1, titulo: "Minueto", compositor: "Bach" };

describe("rotas de músicas", () => {
    let app: Awaited<ReturnType<typeof buildApp>>;

    let auth: { authorization: string };

    beforeAll(async () => {
        app = await buildApp();
        await app.ready();
        auth = {
            authorization: `Bearer ${app.jwt.sign({ sub: 1, papel: "ADMIN" })}`,
        };
    });
    afterAll(() => app.close());
    beforeEach(() => vi.resetAllMocks());

    it("lista as músicas", async () => {
        musica.findMany.mockResolvedValue([
            { ...minueto, _count: { partituras: 2 } },
        ]);
        musica.count.mockResolvedValue(11);

        const resposta = await app.inject({ method: "GET", url: "/musicas" });

        expect(resposta.statusCode).toBe(200);
        expect(resposta.json()).toEqual({
            musicas: [{ ...minueto, totalPartituras: 2 }],
            total: 11,
            pagina: 1,
            totalPaginas: 2,
        });
    });

    it("cadastra uma música", async () => {
        musica.create.mockResolvedValue(minueto);

        const resposta = await app.inject({
            method: "POST",
            url: "/musicas",
            headers: auth,
            payload: { titulo: " Minueto ", compositor: "Bach" },
        });

        expect(resposta.statusCode).toBe(201);
        expect(musica.create).toHaveBeenCalledWith({
            data: { titulo: "Minueto", compositor: "Bach" },
        });
    });

    it("recusa música repetida", async () => {
        musica.findFirst.mockResolvedValue(minueto);

        const resposta = await app.inject({
            method: "POST",
            url: "/musicas",
            headers: auth,
            payload: { titulo: "minueto", compositor: "BACH" },
        });

        expect(resposta.statusCode).toBe(409);
        expect(musica.create).not.toHaveBeenCalled();
    });

    it("recusa campos vazios", async () => {
        const resposta = await app.inject({
            method: "POST",
            url: "/musicas",
            headers: auth,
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
            headers: auth,
        });

        expect(resposta.statusCode).toBe(404);
    });

    it("usuário demonstração recebe 403 ao tentar alterar", async () => {
        const entrada = await app.inject({
            method: "POST",
            url: "/auth/visitante",
        });
        const demo = { authorization: `Bearer ${entrada.json().token}` };
        const rotas = [
            ["POST", "/musicas"],
            ["PUT", "/musicas/1"],
            ["DELETE", "/musicas/1"],
            ["POST", "/musicas/1/partituras"],
            ["DELETE", "/musicas/1/partituras/1"],
        ] as const;

        for (const [method, url] of rotas) {
            const resposta = await app.inject({ method, url, headers: demo });
            expect(resposta.statusCode, `${method} ${url}`).toBe(403);
        }
        expect(musica.create).not.toHaveBeenCalled();
        expect(musica.delete).not.toHaveBeenCalled();
    });

    it("visitante não altera nada", async () => {
        const rotas = [
            ["POST", "/musicas"],
            ["PUT", "/musicas/1"],
            ["DELETE", "/musicas/1"],
            ["POST", "/musicas/1/partituras"],
            ["DELETE", "/musicas/1/partituras/1"],
        ] as const;

        for (const [method, url] of rotas) {
            const resposta = await app.inject({ method, url });
            expect(resposta.statusCode, `${method} ${url}`).toBe(401);
        }
    });
});
