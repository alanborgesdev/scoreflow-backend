import { afterEach, describe, expect, it, vi } from "vitest";
import { baixarPdf } from "../src/lib/baixar-pdf.js";

const link = "https://www.mutopiaproject.org/ftp/teste.pdf";

// o fetch é simulado: os testes não acessam a internet
function simular(resposta: Response) {
    const fetchFalso = vi.fn().mockResolvedValue(resposta);
    vi.stubGlobal("fetch", fetchFalso);
    return fetchFalso;
}

describe("download do PDF por link", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("baixa de um site permitido", async () => {
        simular(new Response("%PDF-1.4"));

        const arquivo = await baixarPdf(link, 100);

        expect(arquivo.toString()).toBe("%PDF-1.4");
    });

    it.each([
        "http://www.mutopiaproject.org/a.pdf",
        "https://localhost/a.pdf",
        "https://169.254.169.254/dados",
        "https://www.mutopiaproject.org.exemplo.test/a.pdf",
        "isto não é um link",
    ])("recusa %s sem acessar", async (endereco) => {
        const fetchFalso = simular(new Response("%PDF-1.4"));

        await expect(baixarPdf(endereco, 100)).rejects.toThrow("Mutopia");
        expect(fetchFalso).not.toHaveBeenCalled();
    });

    it("recusa redirecionamento para outro site", async () => {
        const fetchFalso = simular(
            new Response(null, {
                status: 302,
                headers: { location: "https://localhost/a.pdf" },
            }),
        );

        await expect(baixarPdf(link, 100)).rejects.toThrow("Mutopia");
        expect(fetchFalso).toHaveBeenCalledOnce();
    });

    it("recusa arquivo grande demais", async () => {
        simular(new Response("a".repeat(101)));

        await expect(baixarPdf(link, 100)).rejects.toThrow("10 MB");
    });
});
