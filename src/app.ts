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

export async function buildApp(options: FastifyServerOptions = {}) {
  const app = Fastify(options);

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
  await app.register(scalar, { routePrefix: "/docs" });

  app.register(instrumentosRoutes, { prefix: "/instrumentos" });
  app.register(musicasRoutes, { prefix: "/musicas" });

  app.get("/health", async () => {
    return { status: "ok" };
  });

  return app;
}
