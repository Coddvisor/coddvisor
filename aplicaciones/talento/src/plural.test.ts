// RF-TAL-11 y RF-TAL-14: un número de la política (las horas que el negocio ve el celular, los días
// para proponer una entrevista) se dice en singular cuando es uno: «una hora» y «el próximo día»,
// nunca «1 horas» ni «1 días». La política la cambia un administrador, así que un valor de 1 es
// posible y la pantalla no puede dar por hecho que son varias.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { textoDelFallo } from "./fallo.ts";
import { HorasDelCelular, horasEnFrase } from "./piezas/horas-del-celular.tsx";
import { claveSegunCantidad } from "./plural.ts";

const CLAVES = { una: "una", varias: "varias" };

describe("RF-TAL-11: la clave según la cantidad", () => {
  it("RF-TAL-11: uno elige la frase en singular", () => {
    assert.strictEqual(claveSegunCantidad("1", CLAVES), "una");
    assert.strictEqual(claveSegunCantidad(1, CLAVES), "una");
  });

  it("RF-TAL-11: cualquier otro número elige la frase en plural, también el cero y los miles", () => {
    for (const n of ["0", "2", "24", "1,000", "10", 24]) {
      assert.strictEqual(claveSegunCantidad(n, CLAVES), "varias", String(n));
    }
  });
});

describe("RF-TAL-11: el celular que ve el negocio, en singular y en plural", () => {
  // La pantalla Una postulación pinta estos dos párrafos con HorasDelCelular: si volviera a pasar el
  // número a mano, con 1 saldría «1 horas» o «hasta 1 después de la entrevista», y estas pruebas caen.
  const PARRAFOS = [
    "talento.entrevista.celular_al_aceptar",
    "talento.celular_visto.texto",
  ] as const;
  const html = (clave: (typeof PARRAFOS)[number], horas: number) =>
    renderToStaticMarkup(createElement(HorasDelCelular, { clave, horas }));

  it("RF-TAL-11: con una hora de la política, los dos párrafos dicen «una hora»", () => {
    for (const clave of PARRAFOS) {
      const dice = html(clave, 1);
      assert.match(dice, /hasta una hora despu[eé]s de la entrevista/u, clave);
      assert.notMatch(dice, /\b1 horas?\b/u, clave);
    }
  });

  it("RF-TAL-11: con varias horas dicen cuántas, y con 24 no cambia lo de antes", () => {
    for (const clave of PARRAFOS) {
      assert.match(html(clave, 24), /hasta 24 horas despu[eé]s de la entrevista/u, clave);
      assert.match(html(clave, 2), /hasta 2 horas despu[eé]s/u, clave);
    }
  });

  it("RF-TAL-11: la frase de las horas elige entre «una hora» y «{horas} horas»", () => {
    assert.strictEqual(horasEnFrase(1), "una hora");
    assert.strictEqual(horasEnFrase(48), "48 horas");
  });
});

describe("RF-TAL-14: el plazo para proponer una entrevista, en singular y en plural", () => {
  const CLAVE = "talento.errores.entrevista_fuera_de_plazo";

  it("RF-TAL-14: con 1 día no dice «1 días»", () => {
    const dice = textoDelFallo({ clave: CLAVE, detalle: ["1"] });
    assert.notMatch(dice, /\b1 d[ií]as\b/u);
    assert.match(dice, /dentro del pr[oó]ximo d[ií]a/u);
  });

  it("RF-TAL-14: con varios días dice cuántos", () => {
    assert.match(textoDelFallo({ clave: CLAVE, detalle: ["7"] }), /pr[oó]ximos 7 d[ií]as/u);
  });

  it("RF-TAL-14: sin el dato, sigue diciendo la frase en plural sin número escrito", () => {
    assert.notMatch(textoDelFallo({ clave: CLAVE }), /\b1 d[ií]as\b/u);
  });
});

describe("RF-TAL-18 y RF-NEG-15: una app de códigos que espera dice desde cuándo dará accesos", () => {
  const clave = "identidad.errores.app_en_espera";

  it("RF-TAL-18, RF-NEG-15 y EX-19: otro día, con el día, el mes, el año y la hora", () => {
    const dice = textoDelFallo({ clave, detalle: ["2027-01-21T15:00:00Z"] });
    assert.match(dice, /21\/01\/2027/u);
    assert.match(dice, /10:00/u);
  });

  it("RF-TAL-18, RF-NEG-15 y EX-19: hoy mismo, solo con la hora", () => {
    const dice = textoDelFallo({ clave, detalle: [new Date().toISOString()] });
    assert.match(dice, /hoy/u);
    assert.notMatch(dice, /\{/u);
  });

  it("RF-TAL-18, RF-NEG-15 y EX-04: sin la fecha también se entiende, sin un hueco a la vista", () => {
    assert.notMatch(textoDelFallo({ clave }), /\{/u);
  });
});
