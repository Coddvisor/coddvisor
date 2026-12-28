// RF-TAL-29 (R17, decisión 8): bajar el PDF. Se arma aquí y se le entrega al navegador como una descarga: no sale
// ningún pedido, así que funciona sin red.
import { texto } from "@coddvisor/textos/cv";
import type { CvDePais } from "./datos.ts";
import type { Documento } from "./modelo.ts";
import { armarPdf } from "./pdf.ts";
import { rotulosDelPdf } from "./textos.ts";

/** Lo que un sistema de archivos no acepta en un nombre, y los espacios, que un chat parte. */
const NO_VAN_EN_UN_NOMBRE = /[^A-Za-z0-9]+/g;

/**
 * El nombre del archivo: «CV-Rosa-Quispe-Huaman.pdf». Va sin tildes ni eñes, solo aquí: donde el nombre de un archivo no
 * las admite, el navegador lo llama «download», sin .pdf, y no se puede abrir.
 */
export const nombreDelArchivo = (nombre: string): string => {
  const enAscii = nombre.normalize("NFD").replace(/\p{M}/gu, "");
  const partes = enAscii.replace(NO_VAN_EN_UN_NOMBRE, "-").replace(/^-+|-+$/g, "");
  return `${texto("talento.cv.listo.archivo", { nombre: partes }).replace(/-+$/, "")}.pdf`;
};

/** Cuánto se guarda el archivo en la memoria: en un teléfono lento la descarga empieza después del toque. */
const LO_QUE_TARDA_EN_BAJAR = 60_000;

/** Cuánto después de tocar «Bajar» se entiende que la página se fue por el PDF, y no porque la persona salió. */
const LO_QUE_TARDA_EN_ABRIRSE = 2_000;
let bajadoEn = Number.NEGATIVE_INFINITY;
/** Si se acaba de bajar el PDF. */
export const recienBajado = () => performance.now() - bajadoEn < LO_QUE_TARDA_EN_ABRIRSE;

/** Le entrega el PDF al navegador y devuelve con qué nombre. Si bajó o no, el navegador no lo dice. */
export function bajarElPdf(doc: Documento, datos: CvDePais): string {
  const archivo = nombreDelArchivo(doc.nombre);
  const bytes = armarPdf(doc, rotulosDelPdf(texto), datos.hoja);
  const direccion = URL.createObjectURL(
    new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" }),
  );
  const enlace = document.createElement("a");
  enlace.href = direccion;
  enlace.download = archivo;
  document.body.append(enlace);
  bajadoEn = performance.now();
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(direccion), LO_QUE_TARDA_EN_BAJAR);
  return archivo;
}
