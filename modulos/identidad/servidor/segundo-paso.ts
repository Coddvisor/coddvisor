// El segundo paso del equipo de Coddvisor (RF-TAL-06, decisión D4): Google y
// además un código de una app (TOTP, RFC 6238). El secreto se guarda cifrado
// con una llave del entorno (AES-256-GCM, atado a la cuenta); el código lo
// revisa el servidor, y la base anota el paso usado para que no valga dos veces.
import { Buffer } from "node:buffer";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const PERIODO = 30;
const DIGITOS = 6;
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32(bytes: Uint8Array): string {
  let bits = 0;
  let valor = 0;
  let salida = "";
  for (const b of bytes) {
    valor = (valor << 8) | b;
    bits += 8;
    while (bits >= 5) {
      salida += BASE32[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) salida += BASE32[(valor << (5 - bits)) & 31];
  return salida;
}

/** El código de un paso (HOTP, RFC 4226). */
export function codigoDelPaso(secreto: Uint8Array, paso: number): string {
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(paso));
  const h = createHmac("sha1", secreto).update(contador).digest();
  const corte = (h[h.length - 1] ?? 0) & 0x0f;
  const numero = (h.readUInt32BE(corte) & 0x7fffffff) % 10 ** DIGITOS;
  return numero.toString().padStart(DIGITOS, "0");
}

export const pasoDe = (ms: number) => Math.floor(ms / 1000 / PERIODO);

/**
 * El paso que corresponde al código, entre el anterior, el de ahora y el
 * siguiente, y siempre posterior al último usado. null si no corresponde.
 */
export function pasoDelCodigo(
  secreto: Uint8Array,
  codigo: string,
  ahoraMs: number,
  ultimoUsado: number,
): number | null {
  if (!/^\d{6}$/.test(codigo)) return null;
  const ahora = pasoDe(ahoraMs);
  let hallado: number | null = null;
  for (const paso of [ahora - 1, ahora, ahora + 1]) {
    const esperado = Buffer.from(codigoDelPaso(secreto, paso));
    if (timingSafeEqual(esperado, Buffer.from(codigo)) && paso > ultimoUsado) hallado = paso;
  }
  return hallado;
}

const llaveDe = (llave: string) => createHash("sha256").update(llave, "utf8").digest();

/** Cifra el secreto, atado a la cuenta: el mismo texto en otra cuenta no abre. */
export function cifrar(secreto: Uint8Array, llave: string, cuenta: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", llaveDe(llave), iv);
  c.setAAD(Buffer.from(cuenta, "utf8"));
  const cifrado = Buffer.concat([c.update(secreto), c.final()]);
  return ["v1", iv, c.getAuthTag(), cifrado]
    .map((p) => (typeof p === "string" ? p : p.toString("base64url")))
    .join(".");
}

export function descifrar(texto: string, llave: string, cuenta: string): Uint8Array {
  const [version, iv, etiqueta, cifrado] = texto.split(".");
  if (version !== "v1" || !iv || !etiqueta || !cifrado)
    throw new Error("segundo paso: secreto ilegible");
  const d = createDecipheriv("aes-256-gcm", llaveDe(llave), Buffer.from(iv, "base64url"));
  d.setAAD(Buffer.from(cuenta, "utf8"));
  d.setAuthTag(Buffer.from(etiqueta, "base64url"));
  return Buffer.concat([d.update(Buffer.from(cifrado, "base64url")), d.final()]);
}

export const secretoNuevo = (): Uint8Array => randomBytes(20);

/** La dirección que lee la app de códigos. */
export function direccionOtpauth(secreto: Uint8Array, emisor: string, etiqueta: string): string {
  const e = encodeURIComponent(emisor);
  return `otpauth://totp/${e}:${encodeURIComponent(etiqueta)}?secret=${base32(secreto)}&issuer=${e}&algorithm=SHA1&digits=${DIGITOS}&period=${PERIODO}`;
}

/** Lee un secreto en base32, como lo lee la app de códigos. */
export function deBase32(texto: string): Uint8Array {
  let bits = 0;
  let valor = 0;
  const salida: number[] = [];
  for (const letra of texto.replace(/=+$/, "").toUpperCase()) {
    const i = BASE32.indexOf(letra);
    if (i < 0) throw new Error("base32 inválido");
    valor = (valor << 5) | i;
    bits += 5;
    if (bits >= 8) {
      salida.push((valor >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Uint8Array.from(salida);
}
