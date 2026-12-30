// RF-TAL-08: la postulación guarda la versión del consentimiento que la persona
// aceptó (empleo.consentimiento_version guarda la clave de su texto). Si el
// texto de una versión ya publicada cambiara, todas las aceptaciones viejas
// pasarían a decir otra cosa, y ante un reclamo no se podría probar qué aceptó
// la persona. Por eso el texto de cada versión queda congelado aquí por su
// huella: cambiar la redacción exige una versión nueva (v2, v3...), con su
// fila en la base, y sumar su huella en consentimientos-congelados.ts. Lo mismo pide RF-TAL-34 para la
// privacidad y los términos.
import { assert, describe, it } from "vitest";
import { huellaDelTexto as huella } from "../huella.ts";
import { todas } from "../publico.ts";
import { CONSENTIMIENTOS_CONGELADOS as CONGELADAS } from "./consentimientos-congelados.ts";

const VERSION = /^talento\.(consentimiento|permiso_de_mi_gente)\.v\d+$/;

describe("RF-TAL-08, RF-TAL-64: el texto de cada versión del consentimiento no cambia", () => {
  const catalogo = todas();
  const versiones = Object.keys(catalogo).filter((c) => VERSION.test(c));

  it("RF-TAL-08: cada versión congelada sigue en el catálogo con el mismo texto", () => {
    for (const [clave, esperada] of Object.entries(CONGELADAS)) {
      const t = catalogo[clave];
      assert.isDefined(t, `${clave} ya no está en el catálogo: una versión aceptada no se borra`);
      assert.strictEqual(
        huella(t as string),
        esperada,
        `El texto de ${clave} cambió. Una versión aceptada no se edita: escriba una versión nueva.`,
      );
    }
  });

  it("RF-TAL-08: toda versión del consentimiento del catálogo tiene su huella congelada", () => {
    for (const clave of versiones)
      assert.property(CONGELADAS, clave, `${clave} no tiene su huella congelada en esta prueba`);
  });
});
