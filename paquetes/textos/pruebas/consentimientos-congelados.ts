// RF-TAL-08: la huella del texto de cada versión del consentimiento ya
// publicada. La postulación guarda la versión que la persona aceptó, y
// empleo.consentimiento_version guarda la clave de su texto: si ese texto
// cambiara, todas las aceptaciones viejas pasarían a decir otra cosa. Solo se
// suman. Las leen dos pruebas: la del catálogo (aquí, en textos) y la de la
// base migrada (modulos/empleo), que exige una huella para cada clave que la
// tabla nombra, se llame como se llame. La huella se calcula en
// huella-del-texto.ts: este archivo es solo datos, porque lo trae la entrada de
// pruebas y esa la arma Metro para la muestra de la app, que no resuelve «node:».

/** La huella SHA-256 del texto de cada versión del consentimiento ya publicada. Solo se suman. */
export const CONSENTIMIENTOS_CONGELADOS: Readonly<Record<string, string>> = {
  "talento.consentimiento.v1": "20750fb0c4c28392d7f3ce681dd81ef3e4bf7b12b256c567d1e2e7c2c45c5fe4",
  // R45: su fila en la base nace cuando la web ya lo sabe decir (plan, decisión 6).
  "talento.consentimiento.v2": "fa087c4fb607e2fe6828aed464ac13b8d4732ea8ac178c695c911be2254d6871",
};
