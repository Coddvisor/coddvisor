// RF-TAL-08: la huella con que se congela el texto de cada versión del
// consentimiento (consentimientos-congelados.ts). Usa node:crypto, así que vive
// fuera de la entrada de pruebas: esa la arma Metro para la muestra de la app.
import { createHash } from "node:crypto";

/** La huella SHA-256 de un texto, en hexadecimal. */
export const huellaDelTexto = (t: string): string =>
  createHash("sha256").update(t, "utf8").digest("hex");
