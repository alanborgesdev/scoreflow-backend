import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { prisma } from "../lib/prisma.js";
import { idParams, listaQuery, musicaBody } from "../schemas/musica-schema.js";
import { removerArquivos } from "../lib/storage.js";

const naoEncontrada = { message: "Música não encontrada" };

export const musicasRoutes: FastifyPluginAsyncZod = async (app) => {
    app.get("/", { schema: { querystring: listaQuery } }, async (request) => {
        const { busca, compositor, instrumentoId } = request.query;

        return prisma.musica.findMany({
            where: {
                ...(compositor && { compositor }),
                ...(busca && {
                    OR: [
                        { titulo: { contains: busca, mode: "insensitive" } },
                        {
                            compositor: {
                                contains: busca,
                                mode: "insensitive",
                            },
                        },
                    ],
                }),
                ...(instrumentoId && {
                    partituras: { some: { instrumentoId } },
                }),
            },
            orderBy: { titulo: "asc" },
        });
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
        const musica = await prisma.musica.create({ data: request.body });
        return reply.code(201).send(musica);
    });

    app.put(
        "/:id",
        { schema: { params: idParams, body: musicaBody } },
        async (request) =>
            prisma.musica.update({
                where: { id: request.params.id },
                data: request.body,
            }),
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
