// Qué versiones de un documento legal se muestran (RF-TAL-34). Lo usan las páginas que se arman y la marca que le
// dice a la web si hay aviso de privacidad (complemento.ts).
import { IDIOMA } from "@coddvisor/textos";
import type { Documento, DocumentoLegal } from "@coddvisor/textos/documentos";

/** La versión que rige y las que vienen; si ninguna rige todavía, todas. */
export function aLaVista(
  documentos: readonly DocumentoLegal[],
  documento: Documento,
  ahora: Date,
): readonly DocumentoLegal[] {
  // El país es el del catálogo que se sirve: un documento de otro país no se mezcla.
  const pais = new Intl.Locale(IDIOMA).maximize().region;
  const serie = documentos.filter((d) => d.documento === documento && d.pais === pais);
  const rige = serie.findLastIndex((d) => Date.parse(d.rigeDesde) <= ahora.getTime());
  return serie.slice(Math.max(rige, 0));
}
