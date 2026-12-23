// RNF-PRI-03: la lista de quién recibe datos está en el repositorio, con el país
// de cada uno, y nombra a todo servicio que ya recibe datos.
import { readFileSync } from "node:fs";
import { assert, describe, it } from "vitest";

interface Destinatario {
  empresa: string;
  encargado: boolean;
  para: string;
  que_recibe: string;
  pais: string;
  desde: string;
}

const lista = JSON.parse(
  readFileSync(new URL("../arquitectura/consultas/destinatarios.json", import.meta.url), "utf8"),
) as { destinatarios: Destinatario[] };

describe("destinatarios", () => {
  it("RNF-PRI-03: la lista de quién recibe datos incluye a Google, Cloudflare, Supabase, GitHub y Zoho", () => {
    const empresas = lista.destinatarios.map((d) => d.empresa);
    for (const e of ["Google", "Cloudflare", "Supabase", "GitHub", "Zoho"])
      assert.include(empresas, e, `falta ${e}`);
  });

  // El servidor corre en la función «talento» de Supabase desde R9: Fly.io ya
  // no recibe nada (plan de R21, hallazgo 7).
  it("RNF-PRI-03: la lista no nombra a quien ya no recibe datos: Fly.io", () => {
    assert.notInclude(
      lista.destinatarios.map((d) => d.empresa),
      "Fly.io",
    );
  });

  it("RNF-PRI-03: cada destinatario dice para qué, qué recibe y en qué país", () => {
    for (const d of lista.destinatarios) {
      for (const campo of ["para", "que_recibe", "pais", "desde"] as const)
        assert.isNotEmpty(d[campo].trim(), `${d.empresa}: falta ${campo}`);
      assert.isBoolean(d.encargado, d.empresa);
    }
    const empresas = lista.destinatarios.map((d) => d.empresa);
    assert.strictEqual(new Set(empresas).size, empresas.length, "una empresa repetida");
  });
});
