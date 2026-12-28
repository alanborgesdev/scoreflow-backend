import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { perguntar } from "../lib/agente.js";
import { perguntaBody } from "../schemas/assistente-schema.js";

const limite = {
    max: 5,
    timeWindow: "1 minute",
    errorResponseBuilder: () => ({
        statusCode: 429,
        message: "Muitas perguntas. Aguarde um minuto e tente de novo.",
    }),
};

export const assistenteRoutes: FastifyPluginAsyncZod = async (app) => {
    app.post(
        "/assistente",
        { schema: { body: perguntaBody }, config: { rateLimit: limite } },
        async (request, reply) => {
            try {
                return await perguntar(request.body.pergunta);
            } catch (error) {
                request.log.error(error);
                return reply.code(503).send({
                    message:
                        "O assistente está indisponível agora. Use a busca ou tente mais tarde.",
                });
            }
        },
    );
};
