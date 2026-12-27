import { z } from "zod";

export const loginBody = z.object({
  email: z.string().trim().pipe(z.email()),
  senha: z.string().min(1).max(72),
});
