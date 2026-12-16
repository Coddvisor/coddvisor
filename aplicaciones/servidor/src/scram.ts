// La forma SCRAM-SHA-256 de una contraseña, la que guarda Postgres en pg_authid
// (RFC 5802 y RFC 7677; postgresql.org/docs/17/sql-createrole.html):
//
//   SCRAM-SHA-256$<vueltas>:<sal>$<StoredKey>:<ServerKey>
//
// Si «alter role ... password» recibe un texto con esta forma, Postgres lo
// guarda tal cual, sin volver a cifrarlo. Así la contraseña nunca viaja a la
// base ni queda legible en su registro ni en pg_stat_statements: ahí, a lo más,
// aparece esta forma. Con ella no se saca la contraseña, pero quien la tenga y
// se ponga en medio de una conexión sin certificado revisado puede entrar como
// el rol (RFC 5802, sección 9): se trata como un secreto.
//
// Adaptado de sistema/herramientas/migrador/scram.mjs (R9, T41).
import { createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";

/** Las vueltas de fábrica de Postgres (scram_iterations): con 256 bits al azar, más no protegen más. */
export const VUELTAS_DE_SCRAM = 4096;
const BYTES_DE_LA_SAL = 16;
const BYTES_DE_LA_CLAVE = 32;

// Solo letras y números en minúscula: con ellas la preparación de la contraseña
// que pide SCRAM (SASLprep) no cambia nada, y no hace falta implementarla.
const CONTRASENA_SIMPLE = /^[0-9a-z]+$/;

export const FORMA_SCRAM =
  /^SCRAM-SHA-256\$([1-9][0-9]*):([A-Za-z0-9+/]+={0,2})\$([A-Za-z0-9+/]+={0,2}):([A-Za-z0-9+/]+={0,2})$/;

const hmac = (llave: Buffer, texto: string) => createHmac("sha256", llave).update(texto).digest();

/** El texto que se le da a «alter role ... password» o «create role ... password». */
export function verificadorScram(
  contrasena: string,
  sal: Buffer = randomBytes(BYTES_DE_LA_SAL),
  vueltas: number = VUELTAS_DE_SCRAM,
): string {
  if (!CONTRASENA_SIMPLE.test(contrasena))
    throw new Error("La clave de un rol de entrada lleva solo letras minúsculas y números.");
  if (sal.length === 0) throw new Error("La sal de SCRAM son bytes.");
  const salada = pbkdf2Sync(Buffer.from(contrasena, "utf8"), sal, vueltas, 32, "sha256");
  const guardada = createHash("sha256").update(hmac(salada, "Client Key")).digest();
  const delServidor = hmac(salada, "Server Key");
  return `SCRAM-SHA-256$${String(vueltas)}:${sal.toString("base64")}$${guardada.toString("base64")}:${delServidor.toString("base64")}`;
}

/** Una clave nueva al azar, en hexadecimal: 64 letras y números, sin signos que codificar en una dirección. */
export const claveAlAzar = () => randomBytes(BYTES_DE_LA_CLAVE).toString("hex");
