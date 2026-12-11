// La semana del negocio (RF-CST-03), en el dominio: sin reloj ni base. Los
// casos de declarar un día cerrado (plazo y caja abierta) son de la ruta (T19);
// el de «reducir movimiento» y el de la web y la app, de las pantallas.
import { assert, describe, it } from "vitest";
import {
  type DiaDeLaSemana,
  diaIso,
  diasDeLaSemana,
  evaluarSemana,
  proporcionDelNegocio,
  type ReglasDeLaSemana,
  totalDeSemanasCumplidas,
  umbralDeLaSemana,
  valorVigente,
} from "../dominio/publico.ts";

const reglas: ReglasDeLaSemana = { diasDeReserva: 1, diasMinimosParaEvaluar: 3 };
// La semana del lunes 14 al domingo 20 de diciembre de 2026.
const FECHAS = diasDeLunes("2026-12-14");

function diasDeLunes(lunes: string): string[] {
  const [a, m, d] = lunes.split("-").map(Number) as [number, number, number];
  return Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(a, m - 1, d + i)).toISOString().slice(0, 10),
  );
}

/** Una semana que atiende de lunes a sábado, sin ningún día completo. */
function semana(cambios: Record<number, Partial<DiaDeLaSemana>> = {}): DiaDeLaSemana[] {
  return FECHAS.map((fecha, i) => ({
    fecha,
    atiende: i < 6,
    feriado: false,
    cerrado: false,
    antesDelAlta: false,
    situacion: "sin_jornada" as const,
    ...cambios[i],
  }));
}

const completo = { situacion: "completa" } as const;
const LUN = 0;
const MAR = 1;
const MIE = 2;
const JUE = 3;
const VIE = 4;
const SAB = 5;
const DOM = 6;

describe("RF-CST-03: la semana del negocio", () => {
  it.fails("RF-CST-03: con 5 días completos de lunes a sábado, la semana se cumple con un día de reserva", () => {
    const r = evaluarSemana(
      semana({
        [LUN]: completo,
        [MAR]: completo,
        [MIE]: completo,
        [JUE]: completo,
        [VIE]: completo,
      }),
      reglas,
      null,
    );
    assert.equal(r.diasDeAtencion, 6);
    assert.equal(r.umbral, 5);
    assert.equal(r.completos, 5);
    assert.equal(r.situacion, "cumplida");
  });

  it.fails("RF-CST-03: con un feriado el jueves, la sede atiende 5 días, el umbral es 4 y el jueves no cuenta ni resta", () => {
    const r = evaluarSemana(semana({ [JUE]: { feriado: true } }), reglas, null);
    assert.equal(r.diasDeAtencion, 5);
    assert.equal(r.umbral, 4);
    assert.deepEqual(r.dias[JUE], {
      estado: "neutro",
      fecha: FECHAS[JUE] as string,
      motivo: "feriado",
    });
  });

  it.fails("RF-CST-03: un domingo de campaña con la caja abierta y cerrada suma como día completo", () => {
    const r = evaluarSemana(
      semana({
        [LUN]: completo,
        [MAR]: completo,
        [MIE]: completo,
        [JUE]: completo,
        [DOM]: completo,
      }),
      reglas,
      null,
    );
    assert.equal(r.completos, 5);
    assert.equal(r.diasDeAtencion, 6);
    assert.equal(r.situacion, "cumplida");
  });

  it.fails("RF-CST-03: un día declarado cerrado no cuenta ni resta", () => {
    const r = evaluarSemana(semana({ [MIE]: { cerrado: true } }), reglas, null);
    assert.equal(r.diasDeAtencion, 5);
    assert.deepEqual(r.dias[MIE], {
      estado: "neutro",
      fecha: FECHAS[MIE] as string,
      motivo: "cerrado",
    });
  });

  it.fails("RF-CST-03: un día con jornada completa gana sobre un día neutro", () => {
    const r = evaluarSemana(
      semana({ [MIE]: { cerrado: true, situacion: "completa" } }),
      reglas,
      null,
    );
    assert.equal(r.completos, 1);
    assert.equal(r.dias[MIE]?.estado, "completo");
  });

  it.fails("RF-CST-03: un alta en viernes deja 2 días de atención y la semana no se evalúa", () => {
    const antes = { antesDelAlta: true };
    const r = evaluarSemana(
      semana({
        [LUN]: antes,
        [MAR]: antes,
        [MIE]: antes,
        [JUE]: antes,
        [VIE]: completo,
        [SAB]: completo,
      }),
      reglas,
      null,
    );
    assert.equal(r.diasDeAtencion, 2);
    assert.isFalse(r.evaluable);
    assert.equal(r.situacion, "no_se_evalua");
    assert.deepEqual(r.dias[LUN], {
      estado: "neutro",
      fecha: FECHAS[LUN] as string,
      motivo: "antes_del_alta",
    });
  });

  it.fails("RF-CST-03: un alta en jueves deja 3 días de atención, se evalúa y se cumple con 2", () => {
    const antes = { antesDelAlta: true };
    const r = evaluarSemana(
      semana({ [LUN]: antes, [MAR]: antes, [MIE]: antes, [JUE]: completo, [VIE]: completo }),
      reglas,
      null,
    );
    assert.equal(r.diasDeAtencion, 3);
    assert.equal(r.umbral, 2);
    assert.equal(r.situacion, "cumplida");
  });

  it.fails("RF-CST-03: un feriado regional el lunes no cuenta en la sede de provincia y sí en la de Lima", () => {
    const provincia = evaluarSemana(semana({ [LUN]: { feriado: true } }), reglas, null);
    const lima = evaluarSemana(semana(), reglas, null);
    assert.equal(provincia.diasDeAtencion, 5);
    assert.equal(lima.diasDeAtencion, 6);
  });

  it.fails("RF-CST-03: con 2 días completos el viernes y un umbral de 5, la semana ya no se cumple", () => {
    const r = evaluarSemana(
      semana({ [LUN]: completo, [MAR]: completo }),
      reglas,
      FECHAS[VIE] as string,
    );
    assert.equal(r.situacion, "ya_no_se_cumple");
  });

  it.fails("RF-CST-03: con 2 días completos el miércoles, la semana sigue en curso", () => {
    const r = evaluarSemana(
      semana({ [LUN]: completo, [MAR]: completo }),
      reglas,
      FECHAS[MIE] as string,
    );
    assert.equal(r.situacion, "en_curso");
    assert.equal(r.dias[MIE]?.estado, "pendiente");
    assert.equal(r.dias[JUE]?.estado, "por_venir");
  });

  it.fails("RF-CST-03: un día de atención que ya pasó sin jornada queda sin registro", () => {
    const r = evaluarSemana(semana({ [LUN]: completo }), reglas, FECHAS[MIE] as string);
    assert.equal(r.dias[MAR]?.estado, "sin_registro");
  });

  it.fails("RF-CST-03: con 7 semanas cumplidas y una sin cumplir, el total sigue en 7", () => {
    const sinCumplir = evaluarSemana(semana({ [LUN]: completo }), reglas, null);
    assert.equal(totalDeSemanasCumplidas(7, sinCumplir, false), 7);
    const cumplida = evaluarSemana(
      semana({
        [LUN]: completo,
        [MAR]: completo,
        [MIE]: completo,
        [JUE]: completo,
        [VIE]: completo,
      }),
      reglas,
      null,
    );
    assert.equal(totalDeSemanasCumplidas(7, cumplida, false), 8);
    // Una semana ya contada no vuelve a sumar.
    assert.equal(totalDeSemanasCumplidas(8, cumplida, true), 8);
  });

  it.fails("RF-CST-03: dos sedes con 5 y 4 días completos de 6 suman 9 de 12", () => {
    const cinco = evaluarSemana(
      semana({
        [LUN]: completo,
        [MAR]: completo,
        [MIE]: completo,
        [JUE]: completo,
        [VIE]: completo,
      }),
      reglas,
      null,
    );
    const cuatro = evaluarSemana(
      semana({ [LUN]: completo, [MAR]: completo, [MIE]: completo, [JUE]: completo }),
      reglas,
      null,
    );
    assert.deepEqual(proporcionDelNegocio([cinco, cuatro]), { completos: 9, diasDeAtencion: 12 });
  });

  it.fails("RF-CST-03: el umbral es un día menos que los que atiende, nunca menos de 1", () => {
    assert.equal(umbralDeLaSemana(6, 1), 5);
    assert.equal(umbralDeLaSemana(1, 1), 1);
    assert.equal(umbralDeLaSemana(2, 5), 1);
  });
});

describe("RF-CST-03: las reglas con fecha", () => {
  it.fails("RF-CST-03: la semana empieza el día que fija el país", () => {
    assert.equal(diaIso("2026-12-14"), 1);
    assert.equal(diaIso("2026-12-20"), 7);
    assert.deepEqual(diasDeLaSemana("2026-12-17", 1), FECHAS);
    assert.deepEqual(diasDeLaSemana("2026-12-17", 7), diasDeLunes("2026-12-13"));
  });

  it.fails("RF-CST-03: bajar el umbral a mitad de semana no cumple una semana pasada", () => {
    // El dueño sube la reserva de 1 a 2 desde el miércoles 16.
    const reserva = [
      { desde: "2026-11-01", valor: 1 },
      { desde: "2026-12-16", valor: 2 },
    ];
    // La semana pasada, que terminó el domingo 13, se cuenta con la reserva de entonces.
    assert.equal(valorVigente(reserva, "2026-12-13"), 1);
    // Esta semana se cuenta con la que rige el último día.
    assert.equal(valorVigente(reserva, "2026-12-20"), 2);
    assert.isUndefined(valorVigente(reserva, "2026-10-31"));
    const cuatro = semana({ [LUN]: completo, [MAR]: completo, [MIE]: completo, [JUE]: completo });
    const pasada = evaluarSemana(cuatro, { ...reglas, diasDeReserva: 1 }, null);
    assert.equal(pasada.situacion, "no_cumplida");
  });
});
