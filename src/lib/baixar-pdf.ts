// só estes sites: a API nunca acessa um endereço qualquer (proteção contra SSRF)
const SITES_PERMITIDOS = [
    "www.mutopiaproject.org",
    "mutopiaproject.org",
    "www.ibiblio.org",
    "ibiblio.org",
];

export class LinkInvalido extends Error {}

function conferir(endereco: string, base?: URL) {
    let url: URL;
    try {
        url = new URL(endereco, base);
    } catch {
        throw new LinkInvalido("Use um link https da Mutopia");
    }
    if (
        url.protocol !== "https:" ||
        url.port !== "" ||
        !SITES_PERMITIDOS.includes(url.hostname)
    ) {
        throw new LinkInvalido("Use um link https da Mutopia");
    }
    return url;
}

export async function baixarPdf(link: string, tamanhoMaximo: number) {
    let url = conferir(link);
    const signal = AbortSignal.timeout(15_000);

    // no máximo 3 redirecionamentos, e cada destino é conferido
    for (let tentativa = 0; tentativa <= 3; tentativa++) {
        const resposta = await fetch(url, { redirect: "manual", signal });
        const destino = resposta.headers.get("location");

        if (resposta.status >= 300 && resposta.status < 400 && destino) {
            url = conferir(destino, url);
            continue;
        }
        if (!resposta.ok || !resposta.body) break;

        const partes: Uint8Array[] = [];
        let tamanho = 0;
        for await (const parte of resposta.body) {
            tamanho += parte.length;
            if (tamanho > tamanhoMaximo)
                throw new LinkInvalido("O PDF precisa ter até 10 MB");
            partes.push(parte);
        }
        return Buffer.concat(partes);
    }

    throw new LinkInvalido("Não foi possível baixar o arquivo");
}
