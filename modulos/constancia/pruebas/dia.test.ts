// Qué hace que un día cuente (RF-CST-02), en el dominio: sin reloj ni base.
// Los casos que piden la base (el cierre a nombre del encargado, el evento
// entregado dos veces y el cambio de hora con la zona congelada) están en las
// pruebas de base de la tarea T8.
import { assert, describe, it } from "vitest";
import {
  type Cierre,
  type EntradaDelDia,
  evaluarDia,
  evaluarLlegada,
  fechaDeLaVenta,
  type ReglasDeLlegada,
  type Turno,
} from "../dominio/publico.ts";

// Lima está cinco horas detrás de UTC. La semana es la del lunes 14 de diciembre.
const LIMA = -300;
const reglas: ReglasDeLlegada = { horasDeReparacion: 72, minutosDeDesfaseTolerado: 5 };
const corte = 5 * 60;

/** El instante de una hora local de Lima. */
function en(fecha: string, hora: string): number {
  const [a, m, d] = fecha.split("-").map(Number) as [number, number, number];
  const [h, min] = hora.split(":").map(Number) as [number, number];
  return Date.UTC(a, m - 1, d, h, min) - LIMA * 60_000;
}

function cierre(fecha: string, hora: string, cambios: Partial<Cierre> = {}): Cierre {
  return {
    instante: en(fecha, hora),
    llegada: "a_tiempo",
    requiereExplicacion: false,
    tieneExplicacion: false,
    estaCuadrado: true,
    ...cambios,
  };
}

function turno(
  fecha: string,
  hora: string,
  fin: Cierre | null,
  ventas: readonly number[] = [],
): Turno {
  return {
    fechaJornada: fecha,
    apertura: { instante: en(fecha, hora), llegada: "a_tiempo" },
    cierre: fin,
    ventas,
  };
}

function dia(fecha: string, cambios: Partial<EntradaDelDia>): EntradaDelDia {
  return {
    fecha,
    turnos: [],
    ventasSinTurno: [],
    desfaseMinutos: LIMA,
    minutoDeCorte: corte,
    ...cambios,
  };
}

describe("RF-CST-02: qué hace que un día cuente, con caja", () => {
  it.fails("RF-CST-02: una caja que cierra dentro de la tolerancia cuenta y queda cuadrada", () => {
    // Abierta a las 9:00 y cerrada a las 20:00, S/ 539.70 contados de S/ 540.
    const r = evaluarDia(
      dia("2026-12-15", {
        turnos: [turno("2026-12-15", "09:00", cierre("2026-12-15", "20:00"))],
      }),
    );
    assert.equal(r.situacion, "completa");
    assert.isTrue(r.estaCuadrada);
    assert.isFalse(r.porArrastre);
  });

  it.fails("RF-CST-02: una diferencia explicada cuenta y no queda cuadrada; sin explicación, no cuenta", () => {
    // S/ 520 contados de S/ 540, fuera de la tolerancia.
    const conExplicacion = cierre("2026-12-15", "20:00", {
      requiereExplicacion: true,
      tieneExplicacion: true,
      estaCuadrado: false,
    });
    const r = evaluarDia(
      dia("2026-12-15", { turnos: [turno("2026-12-15", "09:00", conExplicacion)] }),
    );
    assert.equal(r.situacion, "completa");
    assert.isFalse(r.estaCuadrada);

    const sinExplicacion = { ...conExplicacion, tieneExplicacion: false };
    const s = evaluarDia(
      dia("2026-12-15", { turnos: [turno("2026-12-15", "09:00", sinExplicacion)] }),
    );
    assert.equal(s.situacion, "pendiente");
  });

  it.fails("RF-CST-02: con dos cajas abiertas el martes y una sola cerrada, el martes no cuenta", () => {
    const r = evaluarDia(
      dia("2026-12-15", {
        turnos: [
          turno("2026-12-15", "09:00", cierre("2026-12-15", "20:00")),
          turno("2026-12-15", "10:00", null),
        ],
      }),
    );
    assert.equal(r.situacion, "pendiente");
  });

  it.fails("RF-CST-02: una caja del sábado a las 18:00 cerrada el domingo a la 1:00 cuenta solo el sábado", () => {
    const t = turno("2026-12-19", "18:00", cierre("2026-12-20", "01:00"));
    assert.equal(evaluarDia(dia("2026-12-19", { turnos: [t] })).situacion, "completa");
    assert.equal(evaluarDia(dia("2026-12-20", { turnos: [t] })).situacion, "sin_jornada");
  });

  it.fails("RF-CST-02: una caja del lunes con ventas el martes y cerrada el martes cuenta los dos días", () => {
    const t = turno("2026-12-14", "09:00", cierre("2026-12-15", "20:00"), [
      en("2026-12-14", "11:00"),
      en("2026-12-15", "15:00"),
    ]);
    assert.equal(evaluarDia(dia("2026-12-14", { turnos: [t] })).situacion, "completa");
    const martes = evaluarDia(dia("2026-12-15", { turnos: [t] }));
    assert.equal(martes.situacion, "completa");
    assert.isTrue(martes.porArrastre);
  });

  it.fails("RF-CST-02: una caja del lunes cerrada el martes a las 10:00 sin ventas el martes cuenta solo el lunes", () => {
    const t = turno("2026-12-14", "09:00", cierre("2026-12-15", "10:00"), [
      en("2026-12-14", "11:00"),
    ]);
    assert.equal(evaluarDia(dia("2026-12-14", { turnos: [t] })).situacion, "completa");
    assert.equal(evaluarDia(dia("2026-12-15", { turnos: [t] })).situacion, "sin_jornada");
  });

  it.fails("RF-CST-02: una venta a las 0:30 antes de la hora de corte es todavía del sábado", () => {
    const venta = en("2026-12-20", "00:30");
    assert.equal(fechaDeLaVenta(venta, LIMA, corte), "2026-12-19");
    assert.equal(fechaDeLaVenta(en("2026-12-20", "05:00"), LIMA, corte), "2026-12-20");
    const t = turno("2026-12-19", "18:00", cierre("2026-12-20", "01:00"), [venta]);
    assert.equal(evaluarDia(dia("2026-12-19", { turnos: [t] })).situacion, "completa");
    assert.equal(evaluarDia(dia("2026-12-20", { turnos: [t] })).situacion, "sin_jornada");
  });

  it.fails("RF-CST-02: una caja abierta y cerrada sin ninguna venta cuenta", () => {
    const r = evaluarDia(
      dia("2026-12-15", {
        turnos: [turno("2026-12-15", "09:00", cierre("2026-12-15", "20:00"), [])],
      }),
    );
    assert.equal(r.situacion, "completa");
  });

  it.fails("RF-CST-02: un día sin ninguna caja ni venta queda sin jornada", () => {
    assert.equal(evaluarDia(dia("2026-12-15", {})).situacion, "sin_jornada");
  });
});

describe("RF-CST-02: lo que sube tarde", () => {
  const apertura = en("2026-12-14", "09:00");
  const cierreDelLunes = en("2026-12-14", "20:00");

  it.fails("RF-CST-02: un cierre que llega el mismo día llega a tiempo", () => {
    const llegada = evaluarLlegada(
      {
        fechaJornada: "2026-12-14",
        instanteEquipo: cierreDelLunes,
        instanteLlegada: cierreDelLunes + 1_000,
        desde: apertura,
        desfaseMinutos: LIMA,
      },
      reglas,
    );
    assert.equal(llegada, "a_tiempo");
  });

  it.fails("RF-CST-02: un cierre sin conexión del lunes que sube el martes repara el lunes", () => {
    const llegada = evaluarLlegada(
      {
        fechaJornada: "2026-12-14",
        instanteEquipo: cierreDelLunes,
        instanteLlegada: en("2026-12-15", "09:00"),
        desde: apertura,
        desfaseMinutos: LIMA,
      },
      reglas,
    );
    assert.equal(llegada, "repara");
    const t = turno("2026-12-14", "09:00", cierre("2026-12-14", "20:00", { llegada }));
    assert.equal(evaluarDia(dia("2026-12-14", { turnos: [t] })).situacion, "completa");
  });

  it.fails("RF-CST-02: un cierre que sube cuatro días después queda fuera de la ventana y el día no cambia", () => {
    const llegada = evaluarLlegada(
      {
        fechaJornada: "2026-12-14",
        instanteEquipo: cierreDelLunes,
        instanteLlegada: en("2026-12-18", "09:00"),
        desde: apertura,
        desfaseMinutos: LIMA,
      },
      reglas,
    );
    assert.equal(llegada, "fuera_de_ventana");
    // El día sigue como estaba: con la caja abierta.
    const t = turno("2026-12-14", "09:00", cierre("2026-12-14", "20:00", { llegada }));
    assert.equal(evaluarDia(dia("2026-12-14", { turnos: [t] })).situacion, "pendiente");
  });

  it.fails("RF-CST-02: una hora del equipo 20 minutos posterior a la llegada no es creíble y no repara", () => {
    const llegadaAlServidor = en("2026-12-15", "09:00");
    const llegada = evaluarLlegada(
      {
        fechaJornada: "2026-12-14",
        instanteEquipo: llegadaAlServidor + 20 * 60_000,
        instanteLlegada: llegadaAlServidor,
        desde: apertura,
        desfaseMinutos: LIMA,
      },
      reglas,
    );
    assert.equal(llegada, "hora_no_creible");
  });

  it.fails("RF-CST-02: una hora del equipo 3 minutos posterior a la llegada se tolera y repara", () => {
    const llegadaAlServidor = en("2026-12-15", "09:00");
    const llegada = evaluarLlegada(
      {
        fechaJornada: "2026-12-14",
        instanteEquipo: llegadaAlServidor + 3 * 60_000,
        instanteLlegada: llegadaAlServidor,
        desde: apertura,
        desfaseMinutos: LIMA,
      },
      reglas,
    );
    assert.equal(llegada, "repara");
  });

  it.fails("RF-CST-02: una hora del equipo anterior a la apertura de su turno no es creíble", () => {
    const llegada = evaluarLlegada(
      {
        fechaJornada: "2026-12-14",
        instanteEquipo: apertura - 60_000,
        instanteLlegada: en("2026-12-14", "20:00"),
        desde: apertura,
        desfaseMinutos: LIMA,
      },
      reglas,
    );
    assert.equal(llegada, "hora_no_creible");
  });
});

describe("RF-CST-02: qué hace que un día cuente, sin caja", () => {
  it.fails("RF-CST-02: sin caja, un jueves con una venta cuenta", () => {
    const r = evaluarDia(
      dia("2026-12-17", { ventasSinTurno: [{ fecha: "2026-12-17", llegada: "a_tiempo" }] }),
    );
    assert.equal(r.situacion, "completa");
    assert.isNull(r.estaCuadrada);
  });

  it.fails("RF-CST-02: sin caja, un jueves sin ventas queda sin jornada", () => {
    const r = evaluarDia(
      dia("2026-12-17", { ventasSinTurno: [{ fecha: "2026-12-16", llegada: "a_tiempo" }] }),
    );
    assert.equal(r.situacion, "sin_jornada");
  });

  it.fails("RF-CST-02: sin caja, una venta que llega fuera de la ventana no cuenta", () => {
    const r = evaluarDia(
      dia("2026-12-17", {
        ventasSinTurno: [{ fecha: "2026-12-17", llegada: "fuera_de_ventana" }],
      }),
    );
    assert.equal(r.situacion, "sin_jornada");
  });

  it.fails("RF-CST-02: si la caja se prende a mitad del día, vale cualquiera de las dos reglas", () => {
    // Vendió sin caja en la mañana; prendió la caja y la dejó abierta.
    const r = evaluarDia(
      dia("2026-12-17", {
        turnos: [turno("2026-12-17", "14:00", null)],
        ventasSinTurno: [{ fecha: "2026-12-17", llegada: "a_tiempo" }],
      }),
    );
    assert.equal(r.situacion, "completa");
  });
});
