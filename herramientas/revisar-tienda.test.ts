// La revisión de la versión para las tiendas («La app arranca», decisión 11):
// el JavaScript que va a una tienda no lleva la pantalla de muestra, ni Chile,
// ni los textos de Talento. Aquí se prueba con textos armados a mano; la tarea
// «revisar-tienda» de la app la corre sobre lo que arma Expo, en GitHub.

import { assert, describe, it } from "vitest";
import { faltasDeLaTienda, type LoQueNoVa, loQueNoVaEnLaTienda } from "./revisar-tienda.ts";

const MUESTRA = ["muestra-pantalla"];

describe("EX-19: revisar-tienda", () => {
  const prohibido = loQueNoVaEnLaTienda({ muestra: MUESTRA });
  const marcas = (que: string) => prohibido.find((p) => p.que === que)?.marcas ?? [];

  it("EX-19: frena una versión con la muestra", () => {
    const codigo = 'var a=1;r.createElement(V,{testID:"muestra-pantalla"});';
    assert.deepStrictEqual(faltasDeLaTienda(codigo, prohibido), [
      "La versión para las tiendas lleva la pantalla de muestra: «muestra-pantalla».",
    ]);
  });

  it("EX-19: frena una versión con Chile: su zona o su formato de pruebas", () => {
    assert.include(marcas("un país de pruebas"), "America/Santiago");
    // El Perú es del producto: su zona no se frena.
    assert.notInclude(marcas("un país de pruebas"), "America/Lima");
    const faltas = faltasDeLaTienda('const z="America/Santiago";', prohibido);
    assert.lengthOf(faltas, 1);
    assert.match(faltas[0] ?? "", /^La versión para las tiendas lleva un país de pruebas:/);
  });

  it("EX-19: frena una versión con los textos de Talento, por sus claves", () => {
    assert.include(marcas("los textos de Talento"), "talento.fecha.hoy");
    const faltas = faltasDeLaTienda('t["talento.fecha.hoy"]="Hoy";', prohibido);
    assert.lengthOf(faltas, 1);
    assert.match(faltas[0] ?? "", /^La versión para las tiendas lleva los textos de Talento:/);
  });

  it("EX-19: deja pasar una versión sin nada de eso, aunque diga «Hoy» o lleve al Perú", () => {
    const codigo = 'const z="America/Lima",t={"formato.dato.falta":"—"},h="Hoy";';
    assert.deepStrictEqual(faltasDeLaTienda(codigo, prohibido), []);
  });

  it("EX-19: nombra cada cosa que encuentra, una vez, con hasta tres marcas", () => {
    const codigo = '"muestra-pantalla" "talento.fecha.hoy" "talento.fecha.ayer" "America/Santiago"';
    const faltas = faltasDeLaTienda(codigo, prohibido);
    assert.lengthOf(faltas, 3);
  });

  it("EX-19: una revisión sin marcas no revisaría nada: es un error", () => {
    const vacio: LoQueNoVa[] = [{ que: "la pantalla de muestra", marcas: [] }];
    assert.throws(() => faltasDeLaTienda("x", vacio), /no tiene marcas/);
    assert.throws(() => loQueNoVaEnLaTienda({ muestra: [] }), /no tiene marcas/);
  });

  it("EX-19: el control: una versión que no lleva una marca de cada cosa no prueba que se buscó bien", () => {
    assert.deepStrictEqual(
      faltasDeLaTienda('"muestra-pantalla" "talento.fecha.hoy" "America/Santiago"', prohibido, {
        control: true,
      }),
      [],
    );
    assert.deepStrictEqual(faltasDeLaTienda('"muestra-pantalla"', prohibido, { control: true }), [
      "La versión de pruebas no lleva ninguna marca de un país de pruebas: la revisión de la de las tiendas no vale.",
      "La versión de pruebas no lleva ninguna marca de los textos de Talento: la revisión de la de las tiendas no vale.",
    ]);
  });
});
