import { z } from "zod";

export const perguntaBody = z.object({
    pergunta: z.string().trim().min(3).max(200),
});
