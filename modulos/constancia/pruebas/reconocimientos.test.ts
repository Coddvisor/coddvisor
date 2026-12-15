// Quién ve los reconocimientos (RF-CST-07), con la bandera que espera la
// revisión del abogado. Esa revisión se acredita con su constancia, no con una
// prueba: aquí solo se comprueba que la bandera esconde los reconocimientos.
import { assert, describe, it } from "vitest";
import {
  type DiaDeLaSemana,
  evaluarSemana,
  reconocimientosVisibles,
  totalDeSemanasCumplidas,
} from "../dominio/publico.ts";

const todo = {
  negocioLosMuestra: true,
  personaLosOculta: false,
  revisionLegalHecha: true,
  negocioEnGrupoDeComparacion: false,
};

describe("RF-CST-07: quién ve los reconocimientos", () => {
  it("RF-CST-07: con el negocio que los muestra y la persona que no los oculta, se ven", () => {
    assert.isTrue(reconocimientosVisibles(todo));
  });

  it("RF-CST-07: el dueño los apaga para todo el negocio y cada persona los oculta para sí", () => {
    assert.isFalse(reconocimientosVisibles({ ...todo, negocioLosMuestra: false }));
    assert.isFalse(reconocimientosVisibles({ ...todo, personaLosOculta: true }));
  });

  it("RF-CST-07: apagarlos un mes y prenderlos no borra nada: el total incluye ese mes", () => {
    const dias: DiaDeLaSemana[] = Array.from({ length: 7 }, (_, i) => ({
      fecha: `2026-12-${String(14 + i).padStart(2, "0")}`,
      atiende: i < 6,
      feriado: false,
      cerrado: false,
      antesDelAlta: false,
      situacion: i < 5 ? "completa" : "sin_jornada",
    }));
    const cumplida = evaluarSemana(dias, { diasDeReserva: 1, diasMinimosParaEvaluar: 3 }, null);
    // Las cuatro semanas con los reconocimientos apagados se siguen contando.
    let total = 7;
    for (let i = 0; i < 4; i++) total = totalDeSemanasCumplidas(total, cumplida, false);
    assert.isFalse(reconocimientosVisibles({ ...todo, negocioLosMuestra: false }));
    assert.isTrue(reconocimientosVisibles(todo));
    assert.equal(total, 11);
  });
});

describe("RF-CST-07: la bandera de la revisión legal", () => {
  it("RF-CST-07: mientras falte la revisión del abogado, nadie ve ningún reconocimiento", () => {
    assert.isFalse(reconocimientosVisibles({ ...todo, revisionLegalHecha: false }));
  });
});
