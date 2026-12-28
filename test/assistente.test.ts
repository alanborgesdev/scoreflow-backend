import { AIMessage } from "@langchain/core/messages";
import { fakeModel } from "langchain";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app.js";

const { findMany, criarModelo } = vi.hoisted(() => ({
    findMany: vi.fn(),
    criarModelo: vi.fn(),
}));

// nem banco nem Gemini de verdade
vi.mock("../src/lib/prisma.js", () => ({
    prisma: { musica: { findMany } },
}));
vi.mock("@langchain/google", () => ({
    ChatGoogle: vi.fn(function () {
        return criarModelo();
    }),
}));

const musica = { id: 9, titulo: "Prelúdio em Dó maior", compositor: "Bach" };

async function perguntar(pergunta: string) {
    const app = await buildApp();
    return app.inject({
        method: "POST",
        url: "/assistente",
        payload: { pergunta },
    });
}

describe("POST /assistente", () => {
    beforeEach(() => {
        findMany.mockReset().mockResolvedValue([musica]);
        criarModelo.mockReset();
    });

    it("responde sem login com as músicas do banco", async () => {
        criarModelo.mockReturnValue(
            fakeModel()
                .respondWithTools([
                    { name: "buscar_musicas", args: { busca: "Bach" }, id: "1" },
                ])
                .respond(new AIMessage("Achei uma música de Bach.")),
        );

        const resposta = await perguntar("Tem Bach?");

        expect(resposta.statusCode).toBe(200);
        expect(resposta.json()).toEqual({
            resposta: "Achei uma música de Bach.",
            musicas: [musica],
        });
    });

    it("recusa pergunta curta sem chamar o modelo", async () => {
        const resposta = await perguntar("a");

        expect(resposta.statusCode).toBe(400);
        expect(criarModelo).not.toHaveBeenCalled();
    });

    it("devolve 503 quando a IA falha", async () => {
        criarModelo.mockImplementation(() => {
            throw new Error("cota esgotada");
        });

        const resposta = await perguntar("Tem Bach?");

        expect(resposta.statusCode).toBe(503);
    });
});
