import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

// criado só quando usado: sem as chaves, o resto da API continua funcionando
export function bucketPartituras() {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) throw new Error("Configure SUPABASE_URL e SUPABASE_SECRET_KEY");
  return createClient(url, chave).storage.from("partituras");
}
