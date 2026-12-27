// La huella con que se congela un texto que alguien acepta o puede reclamar: el
// de cada versión del consentimiento (RF-TAL-08) y el de cada documento legal
// (RF-TAL-34). Usa node:crypto, así que vive fuera de las entradas de la web y
// de las pruebas: esa la arma Metro para la muestra de la app.
import { createHash } from "node:crypto";

/** La huella SHA-256 de un texto, en hexadecimal. */
export const huellaDelTexto = (t: string): string =>
  createHash("sha256").update(t, "utf8").digest("hex");
