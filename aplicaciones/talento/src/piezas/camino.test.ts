// EX-08 (R12, T48): el camino de una postulación dice en qué etapa va con las cuatro de Talento, y cada
// situación tiene su respuesta. Lo usan Mis postulaciones (compacto) y Una postulación (con sus hitos).
import { SituacionDeEntrevista, SituacionDePostulacion } from "@coddvisor/empleo/contratos";
import { describe, expect, it } from "vitest";
import { ETAPAS, etapaDeHoy, pasosDelCamino } from "./camino.tsx";

describe("RF-TAL-09 y EX-08: el camino de una postulación", () => {
  it("RF-TAL-09 y EX-08: las etapas son cuatro y van en orden: enviada, le interesa, entrevista y respuesta", () => {
    expect(ETAPAS).toEqual(["enviada", "le_interesa", "entrevista", "respuesta"]);
  });

  it("RF-TAL-09 y EX-08: cada situación, con cada entrevista, tiene su etapa o no lleva camino", () => {
    const entrevistas = [null, ...SituacionDeEntrevista.options];
    for (const situacion of SituacionDePostulacion.options)
      for (const entrevista of entrevistas) {
        const etapa = etapaDeHoy({ situacion, entrevista });
        expect(etapa === null || ETAPAS.includes(etapa), `${situacion}, ${entrevista}`).toBe(true);
      }
  });

  it("RF-TAL-09 y EX-08: recién enviada, va en la primera etapa y las demás están por venir", () => {
    expect(pasosDelCamino({ situacion: "enviada", entrevista: null })).toEqual([
      { etapa: "enviada", estado: "actual" },
      { etapa: "le_interesa", estado: "pendiente" },
      { etapa: "entrevista", estado: "pendiente" },
      { etapa: "respuesta", estado: "pendiente" },
    ]);
  });

  it("RF-TAL-09 y EX-08: cuando al negocio le interesa, lo de antes queda hecho", () => {
    expect(pasosDelCamino({ situacion: "me_interesa", entrevista: null })).toEqual([
      { etapa: "enviada", estado: "hecho" },
      { etapa: "le_interesa", estado: "actual" },
      { etapa: "entrevista", estado: "pendiente" },
      { etapa: "respuesta", estado: "pendiente" },
    ]);
  });

  it("RF-TAL-14: con una entrevista propuesta o aceptada, va en la entrevista", () => {
    for (const entrevista of ["propuesta", "aceptada"] as const)
      expect(etapaDeHoy({ situacion: "me_interesa", entrevista }), entrevista).toBe("entrevista");
  });

  it("RF-TAL-14: cuando la entrevista ya fue, espera la respuesta y la entrevista queda hecha", () => {
    expect(pasosDelCamino({ situacion: "me_interesa", entrevista: "realizada" })).toEqual([
      { etapa: "enviada", estado: "hecho" },
      { etapa: "le_interesa", estado: "hecho" },
      { etapa: "entrevista", estado: "hecho" },
      { etapa: "respuesta", estado: "actual" },
    ]);
  });

  it("RF-TAL-14: una entrevista cancelada, o con sus datos borrados, no deja la postulación en la entrevista", () => {
    for (const entrevista of ["cancelada", "olvidada"] as const)
      expect(etapaDeHoy({ situacion: "me_interesa", entrevista }), entrevista).toBe("le_interesa");
  });

  it("RF-TAL-09 y EX-08: sin la entrevista a la mano (la lista no la trae), dice hasta dónde se sabe", () => {
    expect(etapaDeHoy({ situacion: "me_interesa" })).toBe("le_interesa");
  });

  it("RF-TAL-09: la que ya terminó no lleva camino: la pantalla dice lo que pasó", () => {
    for (const situacion of ["para_la_proxima", "esta_vez_no", "retirada", "olvidada"] as const) {
      expect(etapaDeHoy({ situacion, entrevista: "realizada" }), situacion).toBeNull();
      expect(pasosDelCamino({ situacion, entrevista: null }), situacion).toBeNull();
    }
  });
});
