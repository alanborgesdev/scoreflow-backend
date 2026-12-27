import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import scalar from "@scalar/fastify-api-reference";
import Fastify, { type FastifyServerOptions } from "fastify";
import {
    jsonSchemaTransform,
    serializerCompiler,
    validatorCompiler,
} from "fastify-type-provider-zod";
import { instrumentosRoutes } from "./routes/instrumentos-routes.js";
import { musicasRoutes } from "./routes/musicas-routes.js";
import { partiturasRoutes } from "./routes/partituras-routes.js";

export async function buildApp(options: FastifyServerOptions = {}) {
    const app = Fastify(options);

    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);

    await app.register(swagger, {
        openapi: { info: { title: "ScoreFlow API", version: "1.0.0" } },
        transform: jsonSchemaTransform,
    });
    await app.register(cors, {
        origin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
        methods: ["GET", "HEAD", "POST", "PUT", "DELETE"],
    });
    await app.register(scalar, { routePrefix: "/docs" });

    // sem login ainda: em produção, só leitura
    if (process.env.READ_ONLY === "true") {
        app.addHook("onRequest", async (request, reply) => {
            if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
                return reply
                    .code(403)
                    .send({ message: "API em modo somente leitura" });
            }
        });
    }

    app.register(instrumentosRoutes, { prefix: "/instrumentos" });
    app.register(musicasRoutes, { prefix: "/musicas" });
    app.register(partiturasRoutes, { prefix: "/musicas" });

    app.get("/health", async () => {
        return { status: "ok" };
    });

    return app;
}
