// El planificador del aviso suave (RF-CST-06). Que el teléfono los programe,
// los cancele y pida el permiso de verdad es de la app (T24 a T26); que ningún
// texto hable de perder, del catálogo de textos (T29).
import { assert, describe, it } from "vitest";
import {
  type DiaDeLaSemana,
  diferenciaDeAvisos,
  type EstadoParaAvisos,
  evaluarSemana,
  planDeAvisos,
  type ReglasDeAvisos,
  type SedeParaAvisos,
  type TurnoParaAvisos,
} from "../dominio/publico.ts";

// Lima está cinco horas detrás de UTC. La semana es la del lunes 14 de diciembre.
const LIMA = -300;
function en(fecha: string, hora: string): number {
  const [a, m, d] = fecha.split("-").map(Number) as [number, number, number];
  const [h, min] = hora.split(":").map(Number) as [number, number];
  return Date.UTC(a, m - 1, d, h, min) - LIMA * 60_000;
}

const reglas: ReglasDeAvisos = {
  minutosDeMargen: 30,
  topeDeCierrePorDia: 1,
  topeSemanalCompartido: 2,
  diasSinAvanzar: 3,
  diasProgramados: 7,
  minutoDeLosAvisosDelDia: 10 * 60,
  limiteTecnico: 40,
};

const centro: SedeParaAvisos = {
  sedeId: "centro",
  nombreDelNegocio: "Tienda de prueba",
  nombreDeLaSede: "Centro",
  llevaCaja: true,
  minutoDeCierre: 20 * 60,
  desfaseMinutos: LIMA,
};

function turno(fecha: string, cambios: Partial<TurnoParaAvisos> = {}): TurnoParaAvisos {
  return {
    turnoId: `t-${fecha}`,
    sedeId: "centro",
    fechaJornada: fecha,
    abiertoEnEsteTelefono: true,
    cerrado: false,
    ...cambios,
  };
}

/** La semana de la sede, con los primeros dias completos y hoy. */
function semana(completos: number, hoy: string) {
  const dias: DiaDeLaSemana[] = Array.from({ length: 7 }, (_, i) => ({
    fecha: `2026-12-${String(14 + i).padStart(2, "0")}`,
    atiende: i < 6,
    feriado: false,
    cerrado: false,
    antesDelAlta: false,
    situacion: i < completos ? "completa" : "sin_jornada",
  }));
  return evaluarSemana(dias, { diasDeReserva: 1, diasMinimosParaEvaluar: 3 }, hoy);
}

function estado(cambios: Partial<EstadoParaAvisos> = {}): EstadoParaAvisos {
  return {
    ahora: en("2026-12-15", "10:00"),
    finDeLaSemana: en("2026-12-21", "00:00"),
    sedes: [centro],
    turnos: [],
    semanas: [],
    pasos: [],
    apagados: new Set(),
    sonadosEstaSemana: 0,
    ...cambios,
  };
}

const deCierre = (plan: ReturnType<typeof planDeAvisos>) => plan.filter((a) => a.tipo === "cierre");

describe("RF-CST-06: el aviso de cierre", () => {
  it.fails("RF-CST-06: con la hora de cierre a las 20:00 y la caja abierta, a las 20:30 le avisa a quien la abrió, con su sede", () => {
    const plan = planDeAvisos(estado({ turnos: [turno("2026-12-15")] }), reglas);
    const aviso = plan.find((a) => a.id === "cierre:t-2026-12-15:2026-12-15");
    assert.equal(aviso?.instante, en("2026-12-15", "20:30"));
    assert.equal(aviso?.sede, "Centro");
    assert.equal(aviso?.negocio, "Tienda de prueba");
    assert.equal(aviso?.claveDeTexto, "constancia.aviso.cierre");
  });

  it.fails("RF-CST-06: con la caja cerrada a las 19:50, a las 20:30 no suena nada", () => {
    const plan = planDeAvisos(estado({ turnos: [turno("2026-12-15", { cerrado: true })] }), reglas);
    assert.lengthOf(deCierre(plan), 0);
  });

  it.fails("RF-CST-06: con la caja cerrada desde otro teléfono, al sincronizar se cancela el aviso pendiente", () => {
    const antes = planDeAvisos(estado({ turnos: [turno("2026-12-15")] }), reglas);
    const despues = planDeAvisos(
      estado({ turnos: [turno("2026-12-15", { cerrado: true })] }),
      reglas,
    );
    const programados = antes.map((a) => a.id);
    const { cancelar, programar } = diferenciaDeAvisos(programados, despues);
    assert.sameMembers(cancelar, programados);
    assert.lengthOf(programar, 0);
  });

  it.fails("RF-CST-06: el aviso de cierre le llega solo al teléfono de quien abrió la caja", () => {
    const plan = planDeAvisos(
      estado({ turnos: [turno("2026-12-15", { abiertoEnEsteTelefono: false })] }),
      reglas,
    );
    assert.lengthOf(deCierre(plan), 0);
  });

  it.fails("RF-CST-06: una caja olvidada abierta cuatro días avisa una vez cada uno de esos días", () => {
    const plan = planDeAvisos(
      estado({ ahora: en("2026-12-14", "10:00"), turnos: [turno("2026-12-14")] }),
      reglas,
    );
    const fechas = deCierre(plan).map((a) => a.id.split(":")[2]);
    for (const f of ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17"]) {
      assert.equal(fechas.filter((x) => x === f).length, 1, f);
    }
  });

  it.fails("RF-CST-06: si la hora de cierre ya pasó, el aviso empieza el día siguiente", () => {
    const plan = planDeAvisos(
      estado({ ahora: en("2026-12-15", "21:00"), turnos: [turno("2026-12-15")] }),
      reglas,
    );
    assert.equal(deCierre(plan)[0]?.instante, en("2026-12-16", "20:30"));
  });

  it.fails("RF-CST-06: dos cajas abiertas el mismo día en este teléfono dan un solo aviso de cierre ese día", () => {
    const plan = planDeAvisos(
      estado({
        turnos: [turno("2026-12-15"), turno("2026-12-15", { turnoId: "t-otra" })],
      }),
      reglas,
    );
    assert.lengthOf(
      deCierre(plan).filter((a) => a.instante === en("2026-12-15", "20:30")),
      1,
    );
  });

  it.fails("RF-CST-06: sin hora de cierre elegida ni aprendida, no hay aviso de cierre", () => {
    const plan = planDeAvisos(
      estado({ sedes: [{ ...centro, minutoDeCierre: null }], turnos: [turno("2026-12-15")] }),
      reglas,
    );
    assert.lengthOf(deCierre(plan), 0);
  });

  it.fails("RF-CST-06: un negocio que no lleva la caja no tiene aviso de cierre", () => {
    const plan = planDeAvisos(
      estado({ sedes: [{ ...centro, llevaCaja: false }], turnos: [turno("2026-12-15")] }),
      reglas,
    );
    assert.lengthOf(deCierre(plan), 0);
  });

  it.fails("RF-CST-06: el instante usa el desfase de la sede, no la zona del teléfono", () => {
    const plan = planDeAvisos(estado({ turnos: [turno("2026-12-15")] }), reglas);
    // Las 20:30 de Lima son la 1:30 UTC del día siguiente.
    assert.equal(deCierre(plan)[0]?.instante, Date.UTC(2026, 11, 16, 1, 30));
  });
});

describe("RF-CST-06: los avisos de la semana y de primeros pasos", () => {
  it.fails("RF-CST-06: con 4 días completos de 6, el sábado suena que hoy cumple su semana si cierra la caja", () => {
    const plan = planDeAvisos(
      estado({
        ahora: en("2026-12-17", "21:00"),
        semanas: [{ sedeId: "centro", semana: semana(4, "2026-12-17") }],
      }),
      reglas,
    );
    const aviso = plan.find((a) => a.tipo === "semana");
    assert.equal(aviso?.id, "semana:centro:2026-12-19");
    assert.equal(aviso?.instante, en("2026-12-19", "10:00"));
    assert.equal(aviso?.sede, "Centro");
  });

  it.fails("RF-CST-06: con la semana ya cumplida, o si ya no se puede cumplir, no suena", () => {
    const cumplida = planDeAvisos(
      estado({
        ahora: en("2026-12-18", "21:00"),
        semanas: [{ sedeId: "centro", semana: semana(5, "2026-12-18") }],
      }),
      reglas,
    );
    assert.lengthOf(
      cumplida.filter((a) => a.tipo === "semana"),
      0,
    );
    const imposible = planDeAvisos(
      estado({
        ahora: en("2026-12-18", "09:00"),
        semanas: [{ sedeId: "centro", semana: semana(2, "2026-12-18") }],
      }),
      reglas,
    );
    assert.lengthOf(
      imposible.filter((a) => a.tipo === "semana"),
      0,
    );
  });

  it.fails("RF-CST-06: un negocio nuevo que no avanza en 3 días recibe un aviso que nombra el paso siguiente", () => {
    const plan = planDeAvisos(
      estado({
        pasos: [
          {
            negocioId: "n1",
            nombreDelNegocio: "Tienda de prueba",
            desfaseMinutos: LIMA,
            ultimoAvance: "2026-12-14",
            pasoSiguiente: "constancia.paso.primera_venta",
          },
        ],
      }),
      reglas,
    );
    const aviso = plan.find((a) => a.tipo === "primeros_pasos");
    assert.equal(aviso?.instante, en("2026-12-17", "10:00"));
    assert.equal(aviso?.paso, "constancia.paso.primera_venta");
  });

  it.fails("RF-CST-06: con 2 avisos de la semana y de primeros pasos esta semana, el tercero no suena y el de cierre sí", () => {
    const plan = planDeAvisos(
      estado({
        ahora: en("2026-12-17", "11:00"),
        turnos: [turno("2026-12-17")],
        semanas: [{ sedeId: "centro", semana: semana(4, "2026-12-17") }],
        sonadosEstaSemana: 2,
      }),
      reglas,
    );
    assert.lengthOf(
      plan.filter((a) => a.tipo === "semana"),
      0,
    );
    assert.isAbove(deCierre(plan).length, 0);
  });

  it.fails("RF-CST-06: si la persona apaga el aviso de la semana, el de cierre sigue", () => {
    const plan = planDeAvisos(
      estado({
        ahora: en("2026-12-17", "11:00"),
        turnos: [turno("2026-12-17")],
        semanas: [{ sedeId: "centro", semana: semana(4, "2026-12-17") }],
        apagados: new Set(["semana"]),
      }),
      reglas,
    );
    assert.lengthOf(
      plan.filter((a) => a.tipo === "semana"),
      0,
    );
    assert.isAbove(deCierre(plan).length, 0);
  });
});

describe("RF-CST-06: el plan de avisos", () => {
  it.fails("RF-CST-06: una persona que trabaja en dos negocios recibe cada aviso con su negocio y su sede", () => {
    const otro: SedeParaAvisos = {
      ...centro,
      sedeId: "norte",
      nombreDelNegocio: "Bodega de prueba",
      nombreDeLaSede: "Norte",
    };
    const plan = planDeAvisos(
      estado({
        sedes: [centro, otro],
        turnos: [turno("2026-12-15"), turno("2026-12-15", { turnoId: "t-norte", sedeId: "norte" })],
        // El tope de cierre es por sede y por día: cada negocio tiene el suyo.
      }),
      reglas,
    );
    const hoy = deCierre(plan).filter((a) => a.instante === en("2026-12-15", "20:30"));
    assert.sameDeepMembers(
      hoy.map((a) => [a.negocio, a.sede]),
      [
        ["Tienda de prueba", "Centro"],
        ["Bodega de prueba", "Norte"],
      ],
    );
  });

  it.fails("RF-CST-06: el plan nunca pasa el límite técnico de avisos programados", () => {
    const plan = planDeAvisos(
      estado({ ahora: en("2026-12-14", "10:00"), turnos: [turno("2026-12-14")] }),
      { ...reglas, limiteTecnico: 3 },
    );
    assert.lengthOf(plan, 3);
    assert.equal(plan[0]?.instante, en("2026-12-14", "20:30"));
  });

  it.fails("RF-CST-06: planear dos veces da lo mismo, y reconciliar con lo programado no cambia nada", () => {
    const e = estado({ turnos: [turno("2026-12-15")] });
    const plan = planDeAvisos(e, reglas);
    assert.deepEqual(planDeAvisos(e, reglas), plan);
    const { cancelar, programar } = diferenciaDeAvisos(
      plan.map((a) => a.id),
      plan,
    );
    assert.lengthOf(cancelar, 0);
    assert.lengthOf(programar, 0);
  });
});
