// BD-14 (R11 y R13 de Talento): las puertas que abren sin negocio son una
// lista cerrada, APERTURAS_SIN_NEGOCIO de paquetes/base/verificador.ts, y
// 02-base-de-datos.md la dice a la vista. Si se agrega una puerta a la lista,
// la regla escrita cambia en la misma solicitud (06, «Una regla que estorba se
// cambia, no se salta en silencio»). Vive en la raíz y no en paquetes/base:
// lee la regla escrita, que está fuera de la carpeta del paquete.
import { readFileSync } from "node:fs";
import { assert, describe, it } from "vitest";

const leer = (ruta: string) => readFileSync(new URL(`../${ruta}`, import.meta.url), "utf8");
const NUMEROS = [
  "cero",
  "una",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
  "diez",
  "once",
];

describe("02 BD-14: las puertas que abren sin negocio", () => {
  it("RF-TAL-24, BD-14: 02-base-de-datos.md dice cuántas puertas abren sin negocio, las mismas de APERTURAS_SIN_NEGOCIO", () => {
    const verificador = leer("paquetes/base/verificador.ts");
    const inicio = verificador.indexOf("export const APERTURAS_SIN_NEGOCIO");
    const fin = verificador.indexOf("};", inicio);
    const puertas = [
      ...verificador.slice(inicio, fin).matchAll(/^ {2}"([a-z_]+\.[a-z_]+)":/gm),
    ].map((m) => m[1]);
    assert.isNotEmpty(puertas);
    const doc = leer("arquitectura/bases/02-base-de-datos.md");
    const parrafo = doc.slice(
      doc.indexOf("- `puerta_sin_negocio`"),
      doc.indexOf("Una puerta de la persona empieza"),
    );
    const numero = NUMEROS[puertas.length] ?? String(puertas.length);
    assert.match(
      parrafo,
      new RegExp(`La abren solo ${numero} puertas`),
      `APERTURAS_SIN_NEGOCIO tiene ${puertas.length} y 02-base-de-datos.md dice otro número`,
    );
    assert.match(parrafo, /cifras del equipo/, "02 no nombra las cifras del equipo");
  });
});
