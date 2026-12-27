import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

// criado só quando usado: sem as chaves, o resto da API continua funcionando
export function bucketPartituras() {
    const url = process.env.SUPABASE_URL;
    const chave = process.env.SUPABASE_SECRET_KEY;
    if (!url || !chave)
        throw new Error("Configure SUPABASE_URL e SUPABASE_SECRET_KEY");
    return createClient(url, chave).storage.from("partituras");
}

export async function removerArquivos(urls: string[]) {
    if (urls.length === 0) return;
    // o caminho no bucket é o trecho da URL depois do nome dele
    const caminhos = urls.map((url) => url.split("/public/partituras/")[1]);
    const { error } = await bucketPartituras().remove(caminhos);
    if (error) throw error;
}
