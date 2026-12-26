import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { prisma } from "../lib/prisma.js";

export const instrumentosRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get("/", async () =>
    prisma.instrumento.findMany({ orderBy: { nome: "asc" } }),
  );
};
