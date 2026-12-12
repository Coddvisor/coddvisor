// EX-19: las fechas las escribe el formateador del idioma y el país. En el
// Perú, 19/11/2026: día y mes en dos cifras y año en cuatro. Junto a un
// registro, «Hoy» y «Ayer», contados con el día del local en su zona horaria,
// nunca con la hora del aparato. Una frase con fecha tiene una clave para cada
// caso.
import { assert, describe, it } from "vitest";
import { conFecha, cualDia, diaEn, fechaCompleta, hora, IDIOMA } from "../publico.ts";

const LIMA = "America/Lima";
/** El 10/12/2026 a las 10:00 de Lima. */
const AHORA = new Date("2026-12-10T15:00:00Z");

const CLAVES = { hoy: "talento.fecha.hoy", ayer: "talento.fecha.ayer", otro: "talento.fecha.otro" };

describe("las fechas (EX-19)", () => {
  it("EX-19: la fecha completa lleva día y mes en dos cifras y año en cuatro", () => {
    assert.strictEqual(fechaCompleta("2026-11-19T15:00:00Z", LIMA), "19/11/2026");
    assert.strictEqual(fechaCompleta("2026-03-08T15:00:00Z", LIMA), "08/03/2026");
  });

  it("EX-19: la fecha y la hora salen en la zona del local, no en la del aparato", () => {
    // Las 23:30 del 09/12 en Lima ya son el 10/12 en UTC.
    const noche = "2026-12-10T04:30:00Z";
    assert.strictEqual(fechaCompleta(noche, LIMA), "09/12/2026");
    assert.strictEqual(hora(noche, LIMA), "23:30");
    assert.strictEqual(fechaCompleta(noche, "UTC"), "10/12/2026");
    assert.strictEqual(diaEn(noche, LIMA), "2026-12-09");
  });

  it("EX-19: hoy y ayer se cuentan con el día del local", () => {
    assert.strictEqual(cualDia("2026-12-10T05:00:00Z", LIMA, AHORA), "hoy");
    assert.strictEqual(cualDia("2026-12-10T04:59:00Z", LIMA, AHORA), "ayer");
    assert.strictEqual(cualDia("2026-12-09T05:00:00Z", LIMA, AHORA), "ayer");
    assert.strictEqual(cualDia("2026-12-09T04:59:00Z", LIMA, AHORA), "otro");
    // Lo que viene, también con su fecha, salvo que sea hoy.
    assert.strictEqual(cualDia("2026-12-11T04:59:00Z", LIMA, AHORA), "hoy");
    assert.strictEqual(cualDia("2026-12-11T05:00:00Z", LIMA, AHORA), "otro");
  });

  it("EX-19: ayer cruza el mes y el año", () => {
    const primeroDeEnero = new Date("2027-01-01T15:00:00Z");
    assert.strictEqual(cualDia("2026-12-31T20:00:00Z", LIMA, primeroDeEnero), "ayer");
    const primeroDeMarzo = new Date("2027-03-01T15:00:00Z");
    assert.strictEqual(cualDia("2027-02-28T20:00:00Z", LIMA, primeroDeMarzo), "ayer");
  });

  it("EX-19: hoy y ayer son días del calendario, también cuando cambia la hora de verano", () => {
    // Madrid vuelve de UTC+2 a UTC+1 el 25/10/2026: las 00:30 de ese día ya son «hoy».
    const madrid = new Date("2026-10-25T12:00:00Z");
    assert.strictEqual(cualDia("2026-10-24T22:30:00Z", "Europe/Madrid", madrid), "hoy");
    assert.strictEqual(cualDia("2026-10-24T21:30:00Z", "Europe/Madrid", madrid), "ayer");
    // Santiago adelanta la hora el 06/09/2026: ese día dura 23 horas.
    const santiago = new Date("2026-09-07T15:00:00Z");
    assert.strictEqual(cualDia("2026-09-06T05:00:00Z", "America/Santiago", santiago), "ayer");
  });

  it("EX-19: una frase con fecha elige su clave entera según el día", () => {
    assert.strictEqual(conFecha(CLAVES, "2026-12-10T14:00:00Z", LIMA, {}, AHORA), "Hoy");
    assert.strictEqual(conFecha(CLAVES, "2026-12-09T14:00:00Z", LIMA, {}, AHORA), "Ayer");
    assert.strictEqual(conFecha(CLAVES, "2026-12-08T14:00:00Z", LIMA, {}, AHORA), "08/12/2026");
  });

  it("EX-19: sin clave para ayer, ayer va con su fecha completa", () => {
    const sinAyer = { hoy: CLAVES.hoy, otro: CLAVES.otro };
    assert.strictEqual(conFecha(sinAyer, "2026-12-09T14:00:00Z", LIMA, {}, AHORA), "09/12/2026");
  });

  it("EX-19: el momento junta el día y la hora en la zona del local", () => {
    const momento = {
      hoy: "talento.momento.hoy",
      ayer: "talento.momento.ayer",
      otro: "talento.momento.otro",
    };
    assert.strictEqual(conFecha(momento, "2026-12-10T14:05:00Z", LIMA, {}, AHORA), "Hoy, 09:05");
    assert.strictEqual(conFecha(momento, "2026-12-10T04:30:00Z", LIMA, {}, AHORA), "Ayer, 23:30");
    assert.strictEqual(
      conFecha(momento, "2026-12-08T22:15:00Z", LIMA, {}, AHORA),
      "08/12/2026, 17:15",
    );
  });

  it("EX-19: el país del catálogo tiene una sola zona; con varias, cada respuesta debe traer la de su local", () => {
    // Talento cuenta hoy y ayer con la zona del país del catálogo
    // (aplicaciones/talento/src/pais.ts, zonaDelDia), porque las respuestas del
    // servidor todavía no traen la de su local. Vale mientras el país tenga una.
    const pais = new Intl.Locale(IDIOMA).maximize().region;
    const lugar = new Intl.Locale(`und-${pais}`) as Intl.Locale & { getTimeZones?: () => string[] };
    assert.lengthOf(lugar.getTimeZones?.() ?? [], 1);
  });

  it("EX-19: nunca «8 de diciembre», «mar 8-dic» ni el año en dos cifras", () => {
    for (const instante of ["2026-12-08T14:00:00Z", "2026-01-31T14:00:00Z"]) {
      const escrita = fechaCompleta(instante, LIMA);
      assert.match(escrita, /^\d{2}\/\d{2}\/\d{4}$/, escrita);
    }
  });
});
