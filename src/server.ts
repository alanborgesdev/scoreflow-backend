import Fastify from "fastify";
import swagger from "@fastify/swagger";
import scalar from "@scalar/fastify-api-reference";
import {
    jsonSchemaTransform,
    serializerCompiler,
    validatorCompiler,
} from "fastify-type-provider-zod";
import { musicasRoutes } from "./routes/musicas-routes.js";
import cors from "@fastify/cors";
import { instrumentosRoutes } from "./routes/instrumentos-routes.js";

const app = Fastify({ logger: true });

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);
await app.register(swagger, {
    openapi: { info: { title: "ScoreFlow API", version: "1.0.0" } },
    transform: jsonSchemaTransform,
});

await app.register(cors, {
    origin: "http://localhost:5173",
    methods: ["GET", "HEAD", "POST", "PUT", "DELETE"],
});
app.register(instrumentosRoutes, { prefix: "/instrumentos" });

await app.register(scalar, { routePrefix: "/docs" });
app.register(musicasRoutes, { prefix: "/musicas" });

app.get("/health", async () => {
    return { status: "ok" };
});

const port = Number(process.env.PORT) || 3000;

try {
    await app.listen({ port, host: "0.0.0.0" });
} catch (error) {
    app.log.error(error);
    process.exit(1);
}
