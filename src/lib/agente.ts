import { ChatGoogle } from "@langchain/google";
import { createAgent, tool } from "langchain";
import { z } from "zod";
import { prisma } from "./prisma.js";

// somente leitura: o agente não recebe nenhuma ferramenta que altere dados
const buscarMusicas = tool(
    async ({ busca, instrumento }) => {
        const contem = (texto: string) => ({
            contains: texto,
            mode: "insensitive" as const,
        });
        const musicas = await prisma.musica.findMany({
            where: {
                ...(busca && {
                    OR: [{ titulo: contem(busca) }, { compositor: contem(busca) }],
                }),
                ...(instrumento && {
                    partituras: {
                        some: { instrumento: { nome: contem(instrumento) } },
                    },
                }),
            },
            select: { id: true, titulo: true, compositor: true },
            orderBy: { titulo: "asc" },
            take: 10,
        });
        // o primeiro item vai para o modelo, o segundo fica para a API
        return [JSON.stringify(musicas), musicas];
    },
    {
        name: "buscar_musicas",
        description:
            "Busca no catálogo do ScoreFlow. Sem filtros, lista as primeiras músicas.",
        schema: z.object({
            busca: z
                .string()
                .optional()
                .describe("Uma palavra do título ou o sobrenome do compositor"),
            instrumento: z
                .string()
                .optional()
                .describe("Nome do instrumento em português, como Piano"),
        }),
        responseFormat: "content_and_artifact",
    },
);

const instrucoes = `Você é o assistente de busca do ScoreFlow, um catálogo de partituras.
Sempre use a ferramenta buscar_musicas antes de responder.
Cite somente músicas devolvidas pela ferramenta. Se não vier nenhuma, diga que não encontrou.
Não responda assuntos fora do catálogo.
Responda em português, em texto simples e curto.`;

type Musica = { id: number; titulo: string; compositor: string };

export async function perguntar(
    pergunta: string,
    model = new ChatGoogle({ model: "gemini-3.5-flash-lite", maxRetries: 1 }),
) {
    const agente = createAgent({
        model,
        tools: [buscarMusicas],
        systemPrompt: instrucoes,
    });
    const { messages } = await agente.invoke(
        { messages: [{ role: "user", content: pergunta }] },
        { recursionLimit: 8, signal: AbortSignal.timeout(30_000) },
    );

    // os links vêm do banco, não do texto do modelo
    const encontradas = new Map<number, Musica>();
    for (const mensagem of messages) {
        if (mensagem.type !== "tool") continue;
        const { artifact } = mensagem as { artifact?: Musica[] };
        for (const musica of artifact ?? []) encontradas.set(musica.id, musica);
    }

    return {
        resposta: messages.at(-1)?.text ?? "",
        musicas: [...encontradas.values()],
    };
}
