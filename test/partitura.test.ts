import { describe, expect, it } from "vitest";
import { partituraCampos } from "../src/schemas/partitura-schema.js";

const dados = {
    instrumentoId: "1",
    fonte: "Mutopia",
    licenca: "DOMINIO_PUBLICO",
    credito: "Ryan Prince",
};

describe("link da fonte", () => {
    it("é opcional", () => {
        expect(partituraCampos.parse(dados).fonteUrl).toBeUndefined();
        expect(
            partituraCampos.parse({ ...dados, fonteUrl: "" }).fonteUrl,
        ).toBeUndefined();
    });

    it("aceita endereço https", () => {
        const fonteUrl = "https://www.mutopiaproject.org/";
        expect(partituraCampos.parse({ ...dados, fonteUrl }).fonteUrl).toBe(
            fonteUrl,
        );
    });

    it("recusa outros tipos de link", () => {
        const resultado = partituraCampos.safeParse({
            ...dados,
            fonteUrl: "javascript:alert(1)",
        });
        expect(resultado.success).toBe(false);
    });
});
