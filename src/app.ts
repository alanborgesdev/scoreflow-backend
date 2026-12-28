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
import { randomBytes } from "node:crypto";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { authRoutes } from "./routes/auth-routes.js";
import { assistenteRoutes } from "./routes/assistente-routes.js";

type Token = { sub: number; papel: "ADMIN" | "DEMO" };

declare module "@fastify/jwt" {
    interface FastifyJWT {
        payload: Token;
        user: Token;
    }
}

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

    if (process.env.READ_ONLY === "true") {
        app.addHook("onRequest", async (request, reply) => {
            if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
                return reply
                    .code(403)
                    .send({ message: "API em modo somente leitura" });
            }
        });
    }

    await app.register(jwt, {
        secret: process.env.JWT_SECRET || randomBytes(32).toString("hex"),
    });
    await app.register(rateLimit, { global: false });

    app.register(authRoutes, { prefix: "/auth" });

    const rotasAbertas = ["/auth/login", "/auth/visitante", "/assistente"];

    app.addHook("onRequest", async (request, reply) => {
        if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;
        if (rotasAbertas.includes(request.routeOptions.url ?? "")) return;

        try {
            await request.jwtVerify();
        } catch {
            return reply
                .code(401)
                .send({ message: "Faça login para continuar" });
        }

        // só o administrador altera dados
        if (request.user.papel !== "ADMIN") {
            return reply
                .code(403)
                .send({ message: "Modo demonstração: alterações desativadas" });
        }
    });

    app.register(instrumentosRoutes, { prefix: "/instrumentos" });
    app.register(musicasRoutes, { prefix: "/musicas" });
    app.register(partiturasRoutes, { prefix: "/musicas" });
    app.register(assistenteRoutes);

    app.get("/health", async () => {
        return { status: "ok" };
    });

    return app;
}
