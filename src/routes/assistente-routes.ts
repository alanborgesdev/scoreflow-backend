import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { perguntar } from "../lib/agente.js";
import { perguntaBody } from "../schemas/assistente-schema.js";

export const assistenteRoutes: FastifyPluginAsyncZod = async (app) => {
    app.post("/assistente", { schema: { body: perguntaBody } }, async (request) =>
        perguntar(request.body.pergunta),
    );
};
