// La meta de constancia (RF-CST-05), en el dominio. Que el vendedor que no ve
// la meta del mes tampoco la reciba es de la ruta y del stream (T21 y T23).
import { assert, describe, it } from "vitest";
import { type DiaDeLaSemana, evaluarMetaDelMes, valorVigente } from "../dominio/publico.ts";

/** Los 31 días de diciembre de 2026 de una sede que atiende de lunes a sábado; el 25 es feriado. */
function diciembre(
  cambios: (fecha: string, dia: number) => Partial<DiaDeLaSemana> = () => ({}),
): DiaDeLaSemana[] {
  return Array.from({ length: 31 }, (_, i) => {
    const fecha = `2026-12-${String(i + 1).padStart(2, "0")}`;
    const atiende = new Date(`${fecha}T00:00:00Z`).getUTCDay() !== 0;
    const feriado = fecha === "2026-12-25";
    const base: DiaDeLaSemana = {
      fecha,
      atiende,
      feriado,
      cerrado: false,
      antesDelAlta: false,
      situacion: atiende && !feriado ? "completa" : "sin_jornada",
    };
    return { ...base, ...cambios(fecha, i + 1) };
  });
}

/** Los días que no se completaron, y los que todavía no llegan desde un día. */
const sinCompletar =
  (dias: number[], desde = 32) =>
  (_: string, dia: number): Partial<DiaDeLaSemana> =>
    dias.includes(dia) || dia >= desde ? { situacion: "sin_jornada" } : {};

describe("RF-CST-05: la meta de constancia", () => {
  it.fails("RF-CST-05: con 3 días de reserva, 26 días de atención y 2 sin completar, le queda 1 de reserva", () => {
    const m = evaluarMetaDelMes([diciembre(sinCompletar([9, 17]))], 3, "2026-12-31");
    assert.equal(m?.diasDeAtencion, 26);
    assert.equal(m?.faltas, 2);
    assert.equal(m?.reservaRestante, 1);
    assert.equal(m?.situacion, "cumplida");
  });

  it.fails("RF-CST-05: dos sedes con 26 días de atención cada una cuentan 52", () => {
    const m = evaluarMetaDelMes([diciembre(), diciembre()], 3, "2026-12-31");
    assert.equal(m?.diasDeAtencion, 52);
  });

  it.fails("RF-CST-05: una sede que abre el día 15 entra con sus días de atención desde el 15", () => {
    const nueva = diciembre((_, dia) => (dia < 15 ? { antesDelAlta: true } : {}));
    const m = evaluarMetaDelMes([nueva], 3, "2026-12-31");
    // Del 15 al 31 atiende 15 días; el 25 es feriado.
    assert.equal(m?.diasDeAtencion, 14);
  });

  it.fails("RF-CST-05: un negocio sin meta de constancia no tiene tarjeta", () => {
    assert.isNull(evaluarMetaDelMes([diciembre()], null, "2026-12-31"));
  });

  it.fails("RF-CST-05: una meta puesta en diciembre sigue puesta en enero, hasta que el dueño la quite", () => {
    const meta = [
      { desde: "2026-12-01", valor: 3 },
      { desde: "2027-02-01", valor: null },
    ];
    assert.equal(valorVigente(meta, "2027-01-15"), 3);
    assert.isNull(valorVigente(meta, "2027-02-10"));
    assert.isNotNull(
      evaluarMetaDelMes([diciembre()], valorVigente(meta, "2027-01-15") ?? null, "2026-12-31"),
    );
  });

  it.fails("RF-CST-05: una meta cambiada a mitad de mes se cuenta con la nueva desde ese momento", () => {
    const meta = [
      { desde: "2026-12-01", valor: 3 },
      { desde: "2026-12-15", valor: 5 },
    ];
    const reserva = valorVigente(meta, "2026-12-20") ?? null;
    const m = evaluarMetaDelMes([diciembre(sinCompletar([9, 17], 20))], reserva, "2026-12-20");
    assert.equal(m?.diasDeReserva, 5);
    assert.equal(m?.reservaRestante, 3);
    assert.equal(m?.situacion, "en_curso");
  });

  it.fails("RF-CST-05: sin días de reserva, la meta lo dice y sigue mostrando los días completos", () => {
    const m = evaluarMetaDelMes([diciembre(sinCompletar([2, 3, 4, 5, 7], 10))], 3, "2026-12-10");
    assert.equal(m?.reservaRestante, 0);
    assert.equal(m?.situacion, "sin_reserva");
    assert.isAbove(m?.completos ?? 0, 0);
  });

  it.fails("RF-CST-05: un domingo de campaña completo compensa un día sin completar", () => {
    const m = evaluarMetaDelMes(
      [
        diciembre((f, dia) =>
          dia === 9
            ? { situacion: "sin_jornada" }
            : f === "2026-12-13"
              ? { situacion: "completa" }
              : {},
        ),
      ],
      3,
      "2026-12-31",
    );
    assert.equal(m?.reservaRestante, 3);
  });
});
