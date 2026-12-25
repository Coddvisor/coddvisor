// Los documentos legales (RF-TAL-34): la privacidad y los términos de cada parte,
// un archivo por versión, con su registro. Es el texto que entrega el abogado y
// no se reescribe: por eso no va en el catálogo plano ni sigue sus reglas de
// frases cortas (EX-02; decisión 1 del plan de R21).
//
// Promete: todo lo que devuelve está en el registro, con el texto que da su
// huella; cada serie (documento y país) va de la versión 1 en adelante, sin
// saltos, y cada una rige después de la anterior. Lo que no cumple es un error:
// la web no se arma con un documento cambiado. Asume que la carpeta trae
// registro.json y los textos en <idioma-país>/<documento>/<número>.md.
// Usa node:fs: la leen la compilación de la web y las pruebas, nunca una pantalla.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { huellaDelTexto } from "./huella.ts";
import { IDIOMA } from "./idioma.ts";

export { convertirDocumento } from "./convertir.ts";


export const DOCUMENTOS = ["privacidad", "terminos-persona", "terminos-negocio"] as const;
export type Documento = (typeof DOCUMENTOS)[number];

export interface VersionDeDocumento {
  readonly documento: Documento;
  /** ISO 3166-1 de dos letras. */
  readonly pais: string;
  readonly numero: number;
  /** El instante desde el que rige, con su huso: «2027-02-01T00:00:00-05:00». Su fecha escrita es la que se muestra. */
  readonly rigeDesde: string;
  readonly deFondo: boolean;
  /** SHA-256 en hexadecimal del archivo. */
  readonly huella: string;
  /** La clave del catálogo que dice qué cambió: la lleva todo cambio de fondo posterior a la versión 1. */
  readonly queCambio?: string;
}

export interface DocumentoLegal extends VersionDeDocumento {
  readonly texto: string;
}

/** La carpeta de los documentos de verdad. Hasta que el abogado entregue sus textos, su registro está vacío. */
export const CARPETA_DE_DOCUMENTOS = fileURLToPath(new URL("./documentos/", import.meta.url));

const INSTANTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/;

/** Dónde vive el texto de una versión, desde la carpeta de los documentos. El idioma es el del catálogo. */
function archivoDe({ documento, pais, numero }: VersionDeDocumento): string {
  const idioma = IDIOMA.split("-")[0];
  return `${idioma}-${pais}/${documento}/${numero}.md`;
}

/** Todos los .md de la carpeta, con la barra del registro. */
function textosEn(carpeta: string): string[] {
  return readdirSync(carpeta, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".md"))
    .map((f) => relative(carpeta, join(carpeta, f)).split(sep).join("/"));
}

/** Los documentos de una carpeta, en el orden de su serie y su número. */
export function leerDocumentos(carpeta: string = CARPETA_DE_DOCUMENTOS): DocumentoLegal[] {
  const registro = JSON.parse(
    readFileSync(join(carpeta, "registro.json"), "utf8"),
  ) as VersionDeDocumento[];
  const enOrden = [...registro].sort(
    (a, b) =>
      a.documento.localeCompare(b.documento) ||
      a.pais.localeCompare(b.pais) ||
      a.numero - b.numero,
  );
  let anterior: VersionDeDocumento | undefined;
  const leidos = enOrden.map((v) => {
    const nombre = `${v.documento} ${v.pais} ${v.numero}`;
    if (!DOCUMENTOS.includes(v.documento)) throw new Error(`${nombre}: no es un documento`);
    if (!INSTANTE.test(v.rigeDesde) || Number.isNaN(Date.parse(v.rigeDesde)))
      throw new Error(`${nombre}: rigeDesde lleva fecha, hora y huso`);
    const previa =
      anterior?.documento === v.documento && anterior.pais === v.pais ? anterior : undefined;
    if (v.numero !== (previa?.numero ?? 0) + 1)
      throw new Error(`${nombre}: la serie va de la 1 en adelante, sin saltos ni repetidas`);
    if (previa && Date.parse(v.rigeDesde) <= Date.parse(previa.rigeDesde))
      throw new Error(`${nombre}: rige después de la versión anterior`);
    if (v.numero === 1 && !v.deFondo) throw new Error(`${nombre}: la versión 1 es de fondo`);
    if (v.numero > 1 && v.deFondo && !v.queCambio)
      throw new Error(`${nombre}: un cambio de fondo dice su queCambio`);
    anterior = v;
    const ruta = join(carpeta, archivoDe(v));
    if (!existsSync(ruta)) throw new Error(`${nombre}: falta ${archivoDe(v)}`);
    const texto = readFileSync(ruta, "utf8");
    if (huellaDelTexto(texto) !== v.huella)
      throw new Error(
        `${nombre}: el texto no da su huella. Una versión no se edita: escriba la siguiente.`,
      );
    return { ...v, texto };
  });
  const registrados = new Set(enOrden.map(archivoDe));
  const sueltos = textosEn(carpeta).filter((f) => !registrados.has(f));
  if (sueltos.length > 0) throw new Error(`Sin registrar: ${sueltos.join(", ")}`);
  return leidos;
}
