// RF-TAL-11 y RF-TAL-14: un número de la política (las horas que el negocio ve el celular, los días
// para proponer una entrevista) se dice en singular cuando es uno: «una hora» y «el próximo día»,
// nunca «1 horas» ni «1 días». La política la cambia un administrador, así que un valor de 1 es
// posible y la pantalla no puede dar por hecho que son varias.
import { texto } from "@coddvisor/textos";
import { assert, describe, it } from "vitest";
import { textoDelFallo } from "./fallo.ts";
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
  it("RF-TAL-11: las horas de la política se dicen «una hora» cuando es una", () => {
    const una = texto("talento.entrevista.celular_al_aceptar_una_hora");
    const varias = texto("talento.entrevista.celular_al_aceptar", { horas: "24" });
    assert.match(una, /hasta una hora despu[eé]s/u);
    assert.notMatch(una, /\b1 horas\b/u);
    assert.match(varias, /hasta 24 horas despu[eé]s/u);
    const vista = texto("talento.celular_visto.texto_una_hora");
    assert.match(vista, /hasta una hora despu[eé]s/u);
    assert.notMatch(vista, /\b1 horas\b/u);
    assert.match(texto("talento.celular_visto.texto", { horas: "24" }), /hasta 24 horas/u);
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
