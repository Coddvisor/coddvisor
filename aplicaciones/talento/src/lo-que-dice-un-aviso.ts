// Lo que Mis avisos y el editor dicen de un aviso: su estado, su local y qué falta. Va aparte de
// avisos-del-negocio.ts porque aquel lo trae la ruta, que baja con toda la web, y esto solo lo usan dos pantallas
// que bajan al abrirlas (RF-TAL-27).
import type { Aviso } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import type { ClavesDeFecha } from "@coddvisor/textos";
import { texto } from "@coddvisor/textos/negocio";
import { fraseEnPalabras } from "./formato.ts";

/** El nombre de cada situación del aviso, en el catálogo. */
const SITUACIONES: Readonly<Record<Aviso["situacion"], string>> = {
  borrador: "talento.situaciones.borrador",
  en_revision: "talento.situaciones.en_revision",
  publicado: "talento.situaciones.publicado",
  pausado: "talento.situaciones.pausado",
  rechazado: "talento.situaciones.rechazado",
  cerrado: "talento.situaciones.cerrado",
};

const VENCIO: ClavesDeFecha = {
  hoy: "talento.avisos.vencio_hoy",
  ayer: "talento.avisos.vencio_ayer",
  otro: "talento.avisos.vencio_el",
};

/** El estado de un aviso en palabras, el mismo en Mis avisos y en su página: uno vencido lo dice, nunca «Abierto». */
export const estadoDelAviso = (a: Aviso, vencido: boolean, zona?: string): string =>
  vencido && a.venceEn ? fraseEnPalabras(VENCIO, a.venceEn, zona) : texto(SITUACIONES[a.situacion]);

/** Si a un aviso que estuvo a la vista ya se le pasó su fecha. Mis avisos no lo usa: ahí lo dice el servidor. */
export const yaVencio = (a: Aviso): boolean =>
  (a.situacion === "publicado" || a.situacion === "pausado") &&
  a.venceEn !== null &&
  Date.parse(a.venceEn) <= Date.now();

/** Los avisos que ya salieron a la vista: pueden tener quienes postulan. */
export const CON_POSTULACIONES: ReadonlySet<Aviso["situacion"]> = new Set([
  "publicado",
  "pausado",
  "cerrado",
]);

/** El local de un aviso, si el negocio tiene más de uno: con uno solo no hace falta decirlo. */
export function localDelAviso(locales: MiNegocio["locales"], a: Aviso): string {
  if (locales.length < 2) return "";
  return locales.find((l) => l.id === a.establecimientoId)?.nombre ?? "";
}

/** Lo que el negocio tiene que saber de un aviso que no está a la vista. */
export function notaDelAviso(a: Aviso, publica: boolean): string | null {
  if (a.situacion === "en_revision") return texto("talento.avisos.en_revision_texto");
  // Quien no publica en ese local se entera de lo que pasó, sin pedirle lo que no puede hacer.
  if (a.situacion === "pausado")
    return texto(publica ? "talento.avisos.pausado_texto" : "talento.avisos.pausado_sin_publicar");
  if (a.situacion === "rechazado" && a.motivoDelEquipo)
    return texto(
      publica ? "talento.avisos.rechazado_texto" : "talento.avisos.rechazado_sin_publicar",
      {
        motivo: texto(`talento.motivos_del_equipo.${a.motivoDelEquipo}`),
      },
    );
  return null;
}
