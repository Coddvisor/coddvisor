// El resumen al cerrar la caja, o en el resumen del día sin caja (RF-CST-01).
// Aquí se arma; la pantalla, en Android, iPhone y la web, es de la tarea T27.
import { type Dinero, dineroATexto, dineroDesdeTexto } from "@coddvisor/nucleo";
import { assert, describe, it } from "vitest";
import {
  armarResumen,
  type CifrasDelDia,
  type DiaDeLaSemana,
  type EntradaDelResumen,
  evaluarSemana,
  type ParteDelResumen,
} from "../dominio/publico.ts";

function soles(texto: string): Dinero {
  const r = dineroDesdeTexto("PEN", texto);
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

const dias: DiaDeLaSemana[] = Array.from({ length: 7 }, (_, i) => ({
  fecha: `2026-12-${String(14 + i).padStart(2, "0")}`,
  atiende: i < 6,
  feriado: false,
  cerrado: false,
  antesDelAlta: false,
  situacion: i < 2 ? "completa" : "sin_jornada",
}));
const semana = evaluarSemana(dias, { diasDeReserva: 1, diasMinimosParaEvaluar: 3 }, "2026-12-15");

const deLaSede: CifrasDelDia = {
  cobrado: soles("1284.5000"),
  comparacion: { sentido: "sube", porcentaje: 12 },
  ventasHoy: 23,
  ventasMismoDiaAnterior: 19,
};

function entrada(cambios: Partial<EntradaDelResumen> = {}): EntradaDelResumen {
  return {
    momento: "cierre_de_caja",
    soloLoPropio: false,
    propias: deLaSede,
    deLaSede,
    meta: { faltante: soles("271.0000") },
    puedeVerMeta: true,
    seAcaba: ["Casaca negra talla M"],
    semana,
    reconocimientos: {
      negocioLosMuestra: true,
      personaLosOculta: false,
      revisionLegalHecha: true,
      negocioEnGrupoDeComparacion: false,
    },
    ...cambios,
  };
}

function parte<T extends ParteDelResumen["tipo"]>(
  partes: readonly ParteDelResumen[],
  tipo: T,
): Extract<ParteDelResumen, { tipo: T }> | undefined {
  return partes.find((p): p is Extract<ParteDelResumen, { tipo: T }> => p.tipo === tipo);
}

describe("RF-CST-01: el resumen al cerrar la caja", () => {
  it("RF-CST-01: dice lo cobrado con su comparación y que hoy registró 23 ventas, 4 más que el martes pasado", () => {
    const r = armarResumen(entrada());
    const cobrado = parte(r.partes, "cobrado");
    assert.equal(cobrado && dineroATexto(cobrado.cobrado), "1284.5000");
    assert.deepEqual(cobrado?.comparacion, { sentido: "sube", porcentaje: 12 });
    assert.deepEqual(parte(r.partes, "ventas"), { tipo: "ventas", cantidad: 23, diferencia: 4 });
    assert.deepEqual(parte(r.partes, "se_acaba")?.productos, ["Casaca negra talla M"]);
    assert.equal(parte(r.partes, "semana")?.semana.completos, 2);
  });

  it("RF-CST-01: un negocio sin meta del mes no ve la meta", () => {
    const r = armarResumen(entrada({ meta: null }));
    assert.isUndefined(parte(r.partes, "meta"));
  });

  it("RF-CST-01: si el martes pasado no hubo caja, dice que todavía no hay con qué comparar", () => {
    const sinComparar: CifrasDelDia = {
      ...deLaSede,
      comparacion: null,
      ventasMismoDiaAnterior: null,
    };
    const r = armarResumen(entrada({ deLaSede: sinComparar, propias: sinComparar }));
    assert.isNull(parte(r.partes, "cobrado")?.comparacion);
    assert.deepEqual(parte(r.partes, "ventas"), { tipo: "ventas", cantidad: 23, diferencia: null });
  });

  it("RF-CST-01: con los reconocimientos apagados, el resumen sigue apareciendo sin la semana", () => {
    const r = armarResumen(
      entrada({
        reconocimientos: {
          negocioLosMuestra: false,
          personaLosOculta: false,
          revisionLegalHecha: true,
          negocioEnGrupoDeComparacion: false,
        },
      }),
    );
    assert.isDefined(parte(r.partes, "cobrado"));
    assert.isUndefined(parte(r.partes, "semana"));
  });

  it("RF-CST-01: un vendedor que cierra su turno ve solo lo que cobró y vendió él", () => {
    const suyas: CifrasDelDia = {
      cobrado: soles("310.0000"),
      comparacion: null,
      ventasHoy: 6,
      ventasMismoDiaAnterior: 5,
    };
    const r = armarResumen(entrada({ soloLoPropio: true, propias: suyas, puedeVerMeta: false }));
    assert.equal(r.alcance, "propio");
    const cobrado = parte(r.partes, "cobrado");
    assert.equal(cobrado && dineroATexto(cobrado.cobrado), "310.0000");
    assert.deepEqual(parte(r.partes, "ventas"), { tipo: "ventas", cantidad: 6, diferencia: 1 });
  });

  it("RF-CST-01: un vendedor no ve la meta del mes salvo que el dueño se lo permita", () => {
    const sinPermiso = armarResumen(entrada({ soloLoPropio: true, puedeVerMeta: false }));
    assert.isUndefined(parte(sinPermiso.partes, "meta"));
    const conPermiso = armarResumen(entrada({ soloLoPropio: true, puedeVerMeta: true }));
    const meta = parte(conPermiso.partes, "meta");
    assert.equal(meta && dineroATexto(meta.faltante), "271.0000");
  });

  it("RF-CST-01: un negocio sin caja ve lo cobrado y su semana en el resumen del día", () => {
    const r = armarResumen(entrada({ momento: "resumen_del_dia" }));
    assert.equal(r.momento, "resumen_del_dia");
    assert.isDefined(parte(r.partes, "cobrado"));
    assert.isDefined(parte(r.partes, "semana"));
  });
});
