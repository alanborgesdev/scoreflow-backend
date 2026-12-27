import { z } from "zod";

export const partituraCampos = z.object({
    instrumentoId: z.coerce.number().int().positive(),
    fonte: z.string().trim().min(1),
    licenca: z.enum(["DOMINIO_PUBLICO", "CC_BY", "CC_BY_SA"]),
    credito: z.string().trim().min(1),
});

export const partituraParams = z.object({
    id: z.coerce.number().int().positive(),
    partituraId: z.coerce.number().int().positive(),
});
