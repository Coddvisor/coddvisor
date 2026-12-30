// RF-TAL-08: la huella del texto de cada versión del consentimiento ya
// publicada. La postulación guarda la versión que la persona aceptó, y
// empleo.consentimiento_version guarda la clave de su texto: si ese texto
// cambiara, todas las aceptaciones viejas pasarían a decir otra cosa. Solo se
// suman. Las leen dos pruebas: la del catálogo (aquí, en textos) y la de la
// base migrada (modulos/empleo), que exige una huella para cada clave que la
// tabla nombra, se llame como se llame. La huella se calcula en
// huella-del-texto.ts: este archivo es solo datos, porque lo trae la entrada de
// pruebas y esa la arma Metro para la muestra de la app, que no resuelve «node:».

/** La huella SHA-256 de cada versión publicada de lo que una persona acepta: postular (RF-TAL-08) y Mi gente (RF-TAL-64). Solo se suman. */
export const CONSENTIMIENTOS_CONGELADOS: Readonly<Record<string, string>> = {
  "talento.consentimiento.v1": "20750fb0c4c28392d7f3ce681dd81ef3e4bf7b12b256c567d1e2e7c2c45c5fe4",
  // R45: su fila en la base nace cuando la web ya lo sabe decir (plan, decisión 6).
  "talento.consentimiento.v2": "5b83e7a9755dde1de2c979e5343ac6dffc3367637db6499dca619f2c127da6de",
  // R57 (RF-TAL-64): lo que acepta quien entra a Mi gente. Provisional hasta que lo revise el abogado.
  "talento.permiso_de_mi_gente.v1":
    "269229780fc044d6104b8fba3755bca512fda4b97fea47e961078cde101e63c0",
};
