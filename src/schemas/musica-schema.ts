import { z } from "zod";

export const musicaBody = z.object({
    titulo: z.string().trim().min(1, "Informe o título"),
    compositor: z.string().trim().min(1, "Informe o compositor"),
});

export const idParams = z.object({
    id: z.coerce.number().int().positive(),
});

export const listaQuery = z.object({
    busca: z.string().trim().optional(),
    instrumentoId: z.coerce.number().int().positive().optional(),
    compositor: z.string().trim().optional(),
});
