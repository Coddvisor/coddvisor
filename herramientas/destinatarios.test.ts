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
  it("RNF-PRI-03: la lista de quién recibe datos incluye a Google, Cloudflare, Supabase, GitHub, Zoho y Resend", () => {
    const empresas = lista.destinatarios.map((d) => d.empresa);
    for (const e of ["Google", "Cloudflare", "Supabase", "GitHub", "Zoho", "Resend"])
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

  // R47: los códigos para entrar con el correo. Tiene que estar antes del primer correo.
  it("RNF-PRI-03: Resend dice su país, y que recibe el correo y el código, no el nombre", () => {
    const resend = lista.destinatarios.find((d) => d.empresa === "Resend");
    assert.strictEqual(resend?.pais, "Estados Unidos");
    assert.match(resend?.que_recibe ?? "", /El correo de quien pide un código y el código/);
    assert.match(resend?.que_recibe ?? "", /Nunca su nombre/);
  });

  // R44: las invitaciones al equipo de Coddvisor. También, antes del primer correo.
  it("RNF-PRI-03: Resend dice que recibe las invitaciones al equipo, con el nombre de quien invita y de quien fue invitado", () => {
    const resend = lista.destinatarios.find((d) => d.empresa === "Resend");
    assert.match(resend?.para ?? "", /invitación al equipo de Coddvisor \(RF-TAL-52\)/);
    assert.match(
      resend?.que_recibe ?? "",
      /De una invitación: el correo y el nombre de la persona invitada, el nombre de quien la invita/,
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
