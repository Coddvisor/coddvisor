// RF-TAL-08: la huella del texto de cada versión del consentimiento ya
// publicada. La postulación guarda la versión que la persona aceptó, y
// empleo.consentimiento_version guarda la clave de su texto: si ese texto
// cambiara, todas las aceptaciones viejas pasarían a decir otra cosa. Solo se
// suman. Las leen dos pruebas: la del catálogo (aquí, en textos) y la de la
// base migrada (modulos/empleo), que exige una huella para cada clave que la
// tabla nombra, se llame como se llame.
import { createHash } from "node:crypto";

/** La huella SHA-256 del texto de cada versión del consentimiento ya publicada. Solo se suman. */
export const CONSENTIMIENTOS_CONGELADOS: Readonly<Record<string, string>> = {
  "talento.consentimiento.v1": "20750fb0c4c28392d7f3ce681dd81ef3e4bf7b12b256c567d1e2e7c2c45c5fe4",
};

/** La huella SHA-256 de un texto, en hexadecimal. */
export const huellaDelTexto = (t: string): string =>
  createHash("sha256").update(t, "utf8").digest("hex");
