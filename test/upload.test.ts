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

const prisma = vi.hoisted(() => ({
    musica: { findUnique: vi.fn() },
    instrumento: { findUnique: vi.fn() },
    partitura: { create: vi.fn() },
}));
const bucket = vi.hoisted(() => ({
    upload: vi.fn(),
    remove: vi.fn(),
    getPublicUrl: vi.fn(),
}));

// banco e Storage simulados: nada é gravado de verdade
vi.mock("../src/lib/prisma.js", () => ({ prisma }));
vi.mock("../src/lib/storage.js", () => ({
    bucketPartituras: () => bucket,
    removerArquivos: vi.fn(),
}));

describe("envio de partitura", () => {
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
    beforeEach(() => {
        vi.resetAllMocks();
        prisma.musica.findUnique.mockResolvedValue({ id: 1 });
        prisma.instrumento.findUnique.mockResolvedValue({ id: 2 });
        prisma.partitura.create.mockResolvedValue({ id: 10 });
        bucket.upload.mockResolvedValue({ error: null });
        bucket.getPublicUrl.mockReturnValue({
            data: { publicUrl: "https://exemplo.test/partitura.pdf" },
        });
    });

    function enviar(conteudo: string, tipo = "application/pdf") {
        const form = new FormData();
        form.set("instrumentoId", "2");
        form.set("fonte", "Mutopia");
        form.set("licenca", "DOMINIO_PUBLICO");
        form.set("credito", "Editor de teste");
        form.set("arquivo", new Blob([conteudo], { type: tipo }), "teste.pdf");

        return app.inject({
            method: "POST",
            url: "/musicas/1/partituras",
            headers: auth,
            payload: form,
        });
    }

    it("salva um PDF válido", async () => {
        const resposta = await enviar("%PDF-1.4 conteudo");

        expect(resposta.statusCode).toBe(201);
        expect(bucket.upload).toHaveBeenCalledOnce();
        expect(prisma.partitura.create).toHaveBeenCalledOnce();
    });

    it("salva um PDF a partir do link", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(new Response("%PDF-1.4 conteudo")),
        );
        const form = new FormData();
        form.set("instrumentoId", "2");
        form.set("fonte", "Mutopia");
        form.set("licenca", "DOMINIO_PUBLICO");
        form.set("credito", "Editor de teste");
        form.set("arquivoLink", "https://www.mutopiaproject.org/ftp/a.pdf");

        const resposta = await app.inject({
            method: "POST",
            url: "/musicas/1/partituras",
            headers: auth,
            payload: form,
        });

        expect(resposta.statusCode).toBe(201);
        expect(bucket.upload).toHaveBeenCalledOnce();
        vi.unstubAllGlobals();
    });

    it("recusa arquivo de outro tipo", async () => {
        const resposta = await enviar("texto", "text/plain");

        expect(resposta.statusCode).toBe(400);
        expect(bucket.upload).not.toHaveBeenCalled();
    });

    it("recusa arquivo que só finge ser PDF", async () => {
        const resposta = await enviar("isto não é um PDF");

        expect(resposta.statusCode).toBe(400);
        expect(bucket.upload).not.toHaveBeenCalled();
    });

    it("recusa PDF acima de 10 MB", async () => {
        const resposta = await enviar("%PDF-" + "a".repeat(10 * 1024 * 1024));

        expect(resposta.statusCode).toBe(413);
        expect(bucket.upload).not.toHaveBeenCalled();
    });

    it("apaga o arquivo se o banco falhar", async () => {
        prisma.partitura.create.mockRejectedValue(
            new Error("banco fora do ar"),
        );

        const resposta = await enviar("%PDF-1.4 conteudo");

        expect(resposta.statusCode).toBe(500);
        expect(bucket.remove).toHaveBeenCalledOnce();
    });
});
