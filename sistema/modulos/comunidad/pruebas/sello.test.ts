// El sello «Sale de una guía verificada», puro: cuándo una respuesta lo lleva y
// desde qué día. Lo usan la tarjeta y el hilo, así nunca dicen distinto.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { verificadaDesde, type FuenteDelSello, type ProcedenciaDelSello } from "#modulos/comunidad";

const al = (dia: string | null, cambios: Partial<FuenteDelSello> = {}): FuenteDelSello => ({ verificadaEl: dia, hayVersionNueva: false, archivada: false, ...cambios });
const deEjemplo = (...fuentes: FuenteDelSello[]): ProcedenciaDelSello => ({ origen: "contenido_inicial", guia: null, verificadaEl: null, fuentes });

describe("el sello de una respuesta", () => {
  it("una de ejemplo con todas sus guías verificadas y al día: desde la verificación más vieja que usó", () => {
    assert.equal(verificadaDesde(deEjemplo(al("2026-11-21"))), "2026-11-21");
    assert.equal(verificadaDesde(deEjemplo(al("2026-11-22"), al("2026-11-19"))), "2026-11-19");
  });

  it("sin sello si alguna guía no está verificada, se verificó después o el sitio ya no la publica, o si no tiene guías", () => {
    assert.equal(verificadaDesde(deEjemplo(al("2026-11-21"), al(null))), null);
    assert.equal(verificadaDesde(deEjemplo(al("2026-11-21", { hayVersionNueva: true }))), null);
    assert.equal(verificadaDesde(deEjemplo(al("2026-11-21"), al("2026-11-21", { archivada: true }))), null);
    assert.equal(verificadaDesde(deEjemplo()), null);
  });

  it("la que vino de una guía del sitio, si el equipo la verificó; lo de una persona, nunca", () => {
    const guia = { titulo: "Su lista de clientes", ruta: "/blog/lista-de-clientes/" };
    assert.equal(verificadaDesde({ origen: "guia", guia, verificadaEl: "2026-11-25", fuentes: [] }), "2026-11-25");
    assert.equal(verificadaDesde({ origen: "guia", guia, verificadaEl: null, fuentes: [] }), null);
    assert.equal(verificadaDesde({ origen: "guia", guia: null, verificadaEl: "2026-11-25", fuentes: [] }), null);
    assert.equal(verificadaDesde({ origen: "comunidad", guia: null, verificadaEl: "2026-11-25", fuentes: [al("2026-11-21")] }), null);
  });
});
