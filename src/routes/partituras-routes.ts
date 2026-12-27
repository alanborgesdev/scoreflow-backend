import { randomUUID } from "node:crypto";
import multipart from "@fastify/multipart";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { prisma } from "../lib/prisma.js";
import { idParams } from "../schemas/musica-schema.js";
import { bucketPartituras, removerArquivos } from "../lib/storage.js";
import {
    partituraCampos,
    partituraParams,
} from "../schemas/partitura-schema.js";
import { baixarPdf, LinkInvalido } from "../lib/baixar-pdf.js";

const TAMANHO_MAXIMO = 10 * 1024 * 1024; // 10 MB

export const partiturasRoutes: FastifyPluginAsyncZod = async (app) => {
    await app.register(multipart, {
        limits: { fileSize: TAMANHO_MAXIMO, files: 1 },
    });

    app.delete(
        "/:id/partituras/:partituraId",
        { schema: { params: partituraParams } },
        async (request, reply) => {
            const { id: musicaId, partituraId } = request.params;
            const partitura = await prisma.partitura.findFirst({
                where: { id: partituraId, musicaId },
            });
            if (!partitura)
                return reply
                    .code(404)
                    .send({ message: "Partitura não encontrada" });

            await removerArquivos([partitura.arquivoUrl]);
            await prisma.partitura.delete({ where: { id: partituraId } });
            return reply.code(204).send();
        },
    );

    // altera só os dados; o PDF continua o mesmo
    app.put(
        "/:id/partituras/:partituraId",
        { schema: { params: partituraParams, body: partituraCampos } },
        async (request, reply) => {
            const { id: musicaId, partituraId } = request.params;
            const partitura = await prisma.partitura.findFirst({
                where: { id: partituraId, musicaId },
            });
            if (!partitura)
                return reply
                    .code(404)
                    .send({ message: "Partitura não encontrada" });

            const instrumento = await prisma.instrumento.findUnique({
                where: { id: request.body.instrumentoId },
            });
            if (!instrumento)
                return reply
                    .code(404)
                    .send({ message: "Instrumento não encontrado" });

            return prisma.partitura.update({
                where: { id: partituraId },
                // null apaga o link quando o campo fica vazio
                data: {
                    ...request.body,
                    fonteUrl: request.body.fonteUrl ?? null,
                },
            });
        },
    );

    app.post(
        "/:id/partituras",
        { schema: { params: idParams } },
        async (request, reply) => {
            const campos: Record<string, unknown> = {};
            let arquivo: Buffer | undefined;

            for await (const parte of request.parts()) {
                if (parte.type === "file") {
                    if (parte.mimetype !== "application/pdf") {
                        return reply
                            .code(400)
                            .send({ message: "Envie um arquivo PDF" });
                    }
                    arquivo = await parte.toBuffer(); // acima de 10 MB responde 413
                } else {
                    campos[parte.fieldname] = parte.value;
                }
            }

            // sem anexo: baixa o PDF do link informado
            if (!arquivo && campos.arquivoLink) {
                try {
                    arquivo = await baixarPdf(
                        String(campos.arquivoLink),
                        TAMANHO_MAXIMO,
                    );
                } catch (erro) {
                    request.log.warn(erro);
                    return reply.code(400).send({
                        message:
                            erro instanceof LinkInvalido
                                ? erro.message
                                : "Não foi possível baixar o arquivo",
                    });
                }
            }

            // o tipo informado pode ser falso: confere o começo do arquivo
            if (!arquivo || arquivo.subarray(0, 5).toString() !== "%PDF-") {
                return reply
                    .code(400)
                    .send({ message: "Envie um arquivo PDF" });
            }

            const dados = partituraCampos.safeParse(campos);
            if (!dados.success) {
                return reply.code(400).send({
                    message:
                        "Confira instrumentoId, fonte, fonteUrl, licenca e credito",
                });
            }

            const musicaId = request.params.id;
            const musica = await prisma.musica.findUnique({
                where: { id: musicaId },
            });
            if (!musica)
                return reply
                    .code(404)
                    .send({ message: "Música não encontrada" });

            const instrumento = await prisma.instrumento.findUnique({
                where: { id: dados.data.instrumentoId },
            });
            if (!instrumento)
                return reply
                    .code(404)
                    .send({ message: "Instrumento não encontrado" });

            const bucket = bucketPartituras();
            const caminho = `${musicaId}/${randomUUID()}.pdf`;
            const { error } = await bucket.upload(caminho, arquivo, {
                contentType: "application/pdf",
            });
            if (error) {
                request.log.error(error);
                return reply
                    .code(502)
                    .send({ message: "Falha ao enviar o arquivo" });
            }

            try {
                const partitura = await prisma.partitura.create({
                    data: {
                        ...dados.data,
                        musicaId,
                        arquivoUrl: bucket.getPublicUrl(caminho).data.publicUrl,
                    },
                });
                return reply.code(201).send(partitura);
            } catch (erro) {
                await bucket.remove([caminho]); // não deixa arquivo órfão
                throw erro;
            }
        },
    );
};
