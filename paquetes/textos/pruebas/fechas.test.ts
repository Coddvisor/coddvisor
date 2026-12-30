// EX-19: las fechas las escribe el formateador con el patrón del país, que le
// llega como dato. En el Perú, 19/11/2026: día y mes en dos cifras y año en
// cuatro; en Chile, 19-11-2026. Junto a un registro, «Hoy» y «Ayer», contados
// con el día del local en su zona horaria, nunca con la hora del aparato, y
// «ahora» llega siempre como dato. Intl solo dice el año, el mes, el día, la hora
// y el minuto en la zona del local: el orden y los separadores salen del formato.
import { assert, describe, it } from "vitest";
import { conFecha as conFechaDePruebas, formatoDe as formatoDePruebas } from "../pruebas.ts";
import {
  conFecha,
  conFechaEnPalabras,
  cualDia,
  diaEn,
  fechaCompleta,
  fechaEnPalabras,
  formatoDe,
  hora,
  hoyEn,
  IDIOMA,
} from "../publico.ts";

const LIMA = "America/Lima";
const SANTIAGO = "America/Santiago";
const PERU = formatoDe("PE");
const CHILE = formatoDePruebas("CL");
/** El 10/12/2026 a las 10:00 de Lima. */
const AHORA = new Date("2026-12-10T15:00:00Z");

const CLAVES = { hoy: "talento.fecha.hoy", ayer: "talento.fecha.ayer", otro: "talento.fecha.otro" };
const MOMENTO = {
  hoy: "talento.momento.hoy",
  ayer: "talento.momento.ayer",
  otro: "talento.momento.otro",
};

describe("las fechas (EX-19)", () => {
  it("EX-19: la fecha completa lleva día y mes en dos cifras y año en cuatro", () => {
    assert.strictEqual(fechaCompleta("2026-11-19T15:00:00Z", LIMA, PERU), "19/11/2026");
    assert.strictEqual(fechaCompleta("2026-03-08T15:00:00Z", LIMA, PERU), "08/03/2026");
  });

  it("EX-19: la fecha y la hora salen en la zona del local, no en la del aparato", () => {
    // Las 23:30 del 09/12 en Lima ya son el 10/12 en UTC.
    const noche = "2026-12-10T04:30:00Z";
    assert.strictEqual(fechaCompleta(noche, LIMA, PERU), "09/12/2026");
    assert.strictEqual(hora(noche, LIMA), "23:30");
    assert.strictEqual(fechaCompleta(noche, "UTC", PERU), "10/12/2026");
    assert.strictEqual(diaEn(noche, LIMA), "2026-12-09");
  });

  it("EX-19: el orden y el separador salen del formato del país: Chile escribe 11-12-2026", () => {
    assert.strictEqual(fechaCompleta("2026-12-11T15:00:00Z", SANTIAGO, CHILE), "11-12-2026");
    assert.strictEqual(fechaCompleta("2026-12-11T15:00:00Z", SANTIAGO, PERU), "11/12/2026");
    // Un país que escribe el año primero, como dato: nada del código lo sabe.
    const asi = { ...PERU, fecha: { orden: ["anio", "mes", "dia"], separador: "." } } as const;
    assert.strictEqual(fechaCompleta("2026-12-11T15:00:00Z", LIMA, asi), "2026.12.11");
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
    assert.strictEqual(cualDia("2026-09-06T05:00:00Z", SANTIAGO, santiago), "ayer");
  });

  it("EX-19: una frase con fecha elige su clave entera según el día", () => {
    const frase = (iso: string) => conFecha(CLAVES, iso, LIMA, PERU, AHORA);
    assert.strictEqual(frase("2026-12-10T14:00:00Z"), "Hoy");
    assert.strictEqual(frase("2026-12-09T14:00:00Z"), "Ayer");
    assert.strictEqual(frase("2026-12-08T14:00:00Z"), "08/12/2026");
  });

  it("EX-19: sin clave para ayer, ayer va con su fecha completa", () => {
    const sinAyer = { hoy: CLAVES.hoy, otro: CLAVES.otro };
    assert.strictEqual(conFecha(sinAyer, "2026-12-09T14:00:00Z", LIMA, PERU, AHORA), "09/12/2026");
  });

  it("EX-19: el momento junta el día y la hora en la zona del local", () => {
    const m = (iso: string) => conFecha(MOMENTO, iso, LIMA, PERU, AHORA);
    assert.strictEqual(m("2026-12-10T14:05:00Z"), "Hoy, 09:05");
    assert.strictEqual(m("2026-12-10T04:30:00Z"), "Ayer, 23:30");
    assert.strictEqual(m("2026-12-08T22:15:00Z"), "08/12/2026, 17:15");
  });

  it("EX-19: hoyEn cuenta el día de hoy del local con el «ahora» que se le da", () => {
    assert.strictEqual(hoyEn(LIMA, AHORA), "2026-12-10");
    assert.strictEqual(hoyEn("Asia/Tokyo", AHORA), "2026-12-11");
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
      const escrita = fechaCompleta(instante, LIMA, PERU);
      assert.match(escrita, /^\d{2}\/\d{2}\/\d{4}$/, escrita);
    }
  });
});

describe("EX-19: «Hoy» y «Ayer» al cruzar la medianoche del local", () => {
  /**
   * Con «ahora» a las 00:30 del día 13 del local: las 23:59 del 12 son «Ayer»,
   * las 00:01 del 13 son «Hoy», y el 11 va con su fecha. Los instantes salen de
   * la hora de pared del local y de su desfase respecto de UTC ese día.
   */
  function enChile(desfase: number, mes: string): string[] {
    const aUtc = (dia: string, hhmm: string) =>
      new Date(new Date(`2027-${mes}-${dia}T${hhmm}:00Z`).getTime() - desfase * 3_600_000);
    const ahora = aUtc("13", "00:30");
    return [aUtc("12", "23:59"), aUtc("13", "00:01"), aUtc("11", "12:00")].map((instante) =>
      conFechaDePruebas(CLAVES, instante, SANTIAGO, CHILE, ahora),
    );
  }

  it("EX-19: en Lima, a las 00:30 del 13, las 23:59 del 12 son «Ayer», las 00:01 son «Hoy» y el 11 es «11/12/2026»", () => {
    const ahora = new Date("2026-12-13T05:30:00Z");
    assert.strictEqual(conFecha(CLAVES, "2026-12-13T04:59:00Z", LIMA, PERU, ahora), "Ayer");
    assert.strictEqual(conFecha(CLAVES, "2026-12-13T05:01:00Z", LIMA, PERU, ahora), "Hoy");
    assert.strictEqual(conFecha(CLAVES, "2026-12-11T17:00:00Z", LIMA, PERU, ahora), "11/12/2026");
  });

  it("EX-19: con el aparato en otra zona, «Hoy» sigue siendo el día de Lima", () => {
    const zonaDelAparato = process.env.TZ;
    const ahora = new Date("2026-12-13T05:30:00Z");
    const desfases = new Set<number>();
    try {
      for (const tz of ["America/Lima", "Asia/Tokyo", "Pacific/Auckland", "America/Los_Angeles"]) {
        process.env.TZ = tz;
        desfases.add(new Date(ahora).getTimezoneOffset());
        assert.strictEqual(conFecha(CLAVES, "2026-12-13T04:59:00Z", LIMA, PERU, ahora), "Ayer", tz);
        assert.strictEqual(conFecha(CLAVES, "2026-12-13T05:01:00Z", LIMA, PERU, ahora), "Hoy", tz);
        assert.strictEqual(
          conFecha(CLAVES, "2026-12-11T17:00:00Z", LIMA, PERU, ahora),
          "11/12/2026",
          tz,
        );
        assert.strictEqual(fechaCompleta("2026-12-13T04:59:00Z", LIMA, PERU), "12/12/2026", tz);
        assert.strictEqual(hora("2026-12-13T04:59:00Z", LIMA), "23:59", tz);
      }
    } finally {
      if (zonaDelAparato === undefined) delete process.env.TZ;
      else process.env.TZ = zonaDelAparato;
    }
    // Si el aparato no cambió de zona, la prueba no probaría nada.
    assert.isAbove(desfases.size, 1, "el aparato no cambió de zona");
  });

  it("EX-19: en Chile, en enero (UTC-3) y en julio (UTC-4), la medianoche del local es la suya", () => {
    // Enero: hora de verano, UTC-3. Julio: hora de invierno, UTC-4.
    assert.deepStrictEqual(enChile(-3, "01"), ["Ayer", "Hoy", "11-01-2027"]);
    assert.deepStrictEqual(enChile(-4, "07"), ["Ayer", "Hoy", "11-07-2027"]);
  });
});

describe("las fechas en palabras de Talento (EX-19)", () => {
  it("EX-19: dice el día de la semana, el día y el mes, y el año solo si no es el actual", () => {
    assert.strictEqual(
      fechaEnPalabras("2026-12-27T15:00:00Z", LIMA, AHORA),
      "domingo 27 de diciembre",
    );
    assert.strictEqual(
      fechaEnPalabras("2027-01-01T15:00:00Z", LIMA, AHORA),
      "viernes 1 de enero de 2027",
    );
    assert.strictEqual(
      fechaEnPalabras("2025-12-27T15:00:00Z", LIMA, AHORA),
      "sábado 27 de diciembre de 2025",
    );
  });

  it("EX-19: el día, la semana y el año son los del local, no los del aparato", () => {
    // A las 23:30 del 31/12 en Lima, en UTC ya es 1 de enero.
    const noche = "2027-01-01T04:30:00Z";
    assert.strictEqual(fechaEnPalabras(noche, LIMA, AHORA), "jueves 31 de diciembre");
    assert.strictEqual(fechaEnPalabras(noche, "UTC", AHORA), "viernes 1 de enero de 2027");
  });

  it("EX-19: en una frase elige hoy, ayer u otro día, como la de cifras", () => {
    const vencio = {
      hoy: "talento.avisos.vencio_hoy",
      ayer: "talento.avisos.vencio_ayer",
      otro: "talento.avisos.vencio_el",
    };
    const dice = (iso: string) => conFechaEnPalabras(vencio, iso, LIMA, AHORA);
    assert.strictEqual(dice("2026-12-10T12:00:00Z"), "Venció hoy");
    assert.strictEqual(dice("2026-12-09T12:00:00Z"), "Venció ayer");
    assert.strictEqual(dice("2026-12-06T12:00:00Z"), "Venció el domingo 6 de diciembre");
  });
});
