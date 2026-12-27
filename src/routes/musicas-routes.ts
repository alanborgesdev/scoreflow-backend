import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { prisma } from "../lib/prisma.js";
import { idParams, listaQuery, musicaBody } from "../schemas/musica-schema.js";
import { removerArquivos } from "../lib/storage.js";

const naoEncontrada = { message: "Música não encontrada" };
const duplicada = { message: "Essa música já está cadastrada" };

// ignora maiúsculas e minúsculas; idAtual evita comparar a música com ela mesma
async function jaExiste(titulo: string, compositor: string, idAtual?: number) {
    const igual = await prisma.musica.findFirst({
        where: {
            titulo: { equals: titulo, mode: "insensitive" },
            compositor: { equals: compositor, mode: "insensitive" },
            ...(idAtual && { id: { not: idAtual } }),
        },
    });
    return Boolean(igual);
}

export const musicasRoutes: FastifyPluginAsyncZod = async (app) => {
    app.get("/", { schema: { querystring: listaQuery } }, async (request) => {
        const { busca, compositor, instrumentoId, pagina, limite } =
            request.query;
        const contem = { contains: busca, mode: "insensitive" as const };
        const where = {
            ...(compositor && { compositor }),
            ...(busca && { OR: [{ titulo: contem }, { compositor: contem }] }),
            ...(instrumentoId && { partituras: { some: { instrumentoId } } }),
        };

        const [musicas, total] = await Promise.all([
            prisma.musica.findMany({
                where,
                orderBy: [{ titulo: "asc" }, { id: "asc" }],
                skip: (pagina - 1) * limite,
                take: limite,
                include: { _count: { select: { partituras: true } } },
            }),
            prisma.musica.count({ where }),
        ]);

        return {
            musicas: musicas.map(({ _count, ...musica }) => ({
                ...musica,
                totalPartituras: _count.partituras,
            })),
            total,
            pagina,
            totalPaginas: Math.max(1, Math.ceil(total / limite)),
        };
    });

    app.get("/compositores", async () => {
        const musicas = await prisma.musica.findMany({
            distinct: ["compositor"],
            select: { compositor: true },
            orderBy: { compositor: "asc" },
        });
        return musicas.map((musica) => musica.compositor);
    });

    app.get(
        "/:id",
        { schema: { params: idParams } },
        async (request, reply) => {
            const musica = await prisma.musica.findUnique({
                where: { id: request.params.id },
                include: { partituras: { include: { instrumento: true } } },
            });

            if (!musica) return reply.code(404).send(naoEncontrada);
            return musica;
        },
    );

    app.post("/", { schema: { body: musicaBody } }, async (request, reply) => {
        const { titulo, compositor } = request.body;
        if (await jaExiste(titulo, compositor))
            return reply.code(409).send(duplicada);

        const musica = await prisma.musica.create({ data: request.body });
        return reply.code(201).send(musica);
    });

    app.put(
        "/:id",
        { schema: { params: idParams, body: musicaBody } },
        async (request, reply) => {
            const { id } = request.params;
            const { titulo, compositor } = request.body;
            if (await jaExiste(titulo, compositor, id))
                return reply.code(409).send(duplicada);

            return prisma.musica.update({ where: { id }, data: request.body });
        },
    );

    app.delete(
        "/:id",
        { schema: { params: idParams } },
        async (request, reply) => {
            const partituras = await prisma.partitura.findMany({
                where: { musicaId: request.params.id },
            });
            await removerArquivos(
                partituras.map((partitura) => partitura.arquivoUrl),
            );
            await prisma.musica.delete({ where: { id: request.params.id } });
            return reply.code(204).send();
        },
    );

    app.setErrorHandler((error: { code?: string }, _request, reply) => {
        if (error.code === "P2025") return reply.code(404).send(naoEncontrada);
        throw error;
    });
};
