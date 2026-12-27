import bcrypt from "bcryptjs";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { prisma } from "../lib/prisma.js";
import { loginBody } from "../schemas/auth-schema.js";
import type { FastifyRequest } from "fastify";

// usado quando o e-mail não existe, para a resposta demorar o mesmo tempo
const HASH_FALSO = bcrypt.hashSync("senha-que-ninguem-usa", 12);

const limiteLogin = {
    max: 5,
    timeWindow: "1 minute",
    // IP real do visitante, informado pelo Cloudflare na frente do Render
    keyGenerator: (request: FastifyRequest) =>
        String(request.headers["cf-connecting-ip"] ?? request.ip),
};

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
    app.post(
        "/login",
        {
            schema: { body: loginBody },
            config: { rateLimit: limiteLogin },
        },
        async (request, reply) => {
            const { email, senha } = request.body;
            const admin = await prisma.admin.findUnique({ where: { email } });
            const confere = await bcrypt.compare(
                senha,
                admin?.senhaHash ?? HASH_FALSO,
            );

            if (!admin || !confere) {
                return reply
                    .code(401)
                    .send({ message: "E-mail ou senha inválidos" });
            }

            const token = app.jwt.sign(
                { sub: admin.id, papel: admin.papel },
                { expiresIn: "8h" },
            );
            return { token };
        },
    );

    // entrada sem senha: o token DEMO não consegue alterar nada
    app.post("/visitante", { config: { rateLimit: limiteLogin } }, async () => {
        const token = app.jwt.sign(
            { sub: 0, papel: "DEMO" },
            { expiresIn: "1h" },
        );
        return { token };
    });
};
