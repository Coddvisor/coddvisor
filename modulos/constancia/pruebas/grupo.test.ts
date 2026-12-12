// El grupo de comparación (RF-CST-08), en el dominio. Que la huella salga
// igual en la base y que un negocio que ya existía no entre al sorteo es de
// la base (T10 y T13).
import { assert, describe, it } from "vitest";
import {
  armarResumen,
  cubetaDeLaHuella,
  type DiaDeLaSemana,
  dineroDeHoy,
  enGrupoDeComparacion,
  evaluarSemana,
  reconocimientosVisibles,
} from "./apoyo-grupo.ts";

const enElGrupo = {
  negocioLosMuestra: true,
  personaLosOculta: false,
  revisionLegalHecha: true,
  negocioEnGrupoDeComparacion: true,
};

describe("RF-CST-08: el grupo de comparación", () => {
  it("RF-CST-08: un negocio del grupo de comparación ve el resumen al cerrar la caja y no ve la semana", () => {
    assert.isFalse(reconocimientosVisibles(enElGrupo));
    const dias: DiaDeLaSemana[] = Array.from({ length: 7 }, (_, i) => ({
      fecha: `2026-12-${String(14 + i).padStart(2, "0")}`,
      atiende: i < 6,
      feriado: false,
      cerrado: false,
      antesDelAlta: false,
      situacion: i < 2 ? "completa" : "sin_jornada",
    }));
    const semana = evaluarSemana(
      dias,
      { diasDeReserva: 1, diasMinimosParaEvaluar: 3 },
      "2026-12-15",
    );
    const cifras = {
      cobrado: dineroDeHoy,
      comparacion: null,
      ventasHoy: 3,
      ventasMismoDiaAnterior: null,
    };
    const r = armarResumen({
      momento: "cierre_de_caja",
      soloLoPropio: false,
      propias: cifras,
      deLaSede: cifras,
      meta: null,
      puedeVerMeta: true,
      seAcaba: [],
      semana,
      reconocimientos: enElGrupo,
    });
    assert.deepEqual(
      r.partes.map((p) => p.tipo),
      ["cobrado", "ventas"],
    );
  });

  it("RF-CST-08: un negocio del grupo de comparación sigue en el grupo al mes siguiente", () => {
    // La cubeta y el porcentaje se guardan al asignar: con los mismos datos, el
    // mismo grupo, hoy y en un mes.
    const cubeta = cubetaDeLaHuella("00000c1f9a3b7e2d");
    assert.equal(cubeta, 3103);
    assert.isTrue(enGrupoDeComparacion(cubeta, 3104));
    assert.isFalse(enGrupoDeComparacion(cubeta, 3103));
    assert.equal(cubetaDeLaHuella("00000c1f9a3b7e2d"), cubeta);
  });

  it("RF-CST-08: con 1000 puntos básicos, una de cada diez cubetas queda en el grupo", () => {
    const enGrupo = Array.from({ length: 10_000 }, (_, c) => c).filter((c) =>
      enGrupoDeComparacion(c, 1000),
    );
    assert.lengthOf(enGrupo, 1000);
  });
});
