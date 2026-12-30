// Lo de los avisos de un negocio que usan varias páginas: la ruta de Mis avisos (rutas/avisos.tsx), su pantalla y
// el editor, que bajan aparte (RF-TAL-27).
import type {
  Aviso,
  AvisoEnMisAvisos,
  GrupoDeAvisos,
  MisAvisos,
  PublicacionesDelMes,
} from "@coddvisor/empleo/contratos";
import type { MiNegocio, MisPermisos } from "@coddvisor/identidad/contratos";
import { type ClavesDeFecha, texto } from "@coddvisor/textos";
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

export const rutaDeMisAvisos = (grupo?: GrupoDeAvisos, cursor?: string): string => {
  const q = new URLSearchParams({ ...(grupo ? { grupo } : {}), ...(cursor ? { cursor } : {}) });
  return `/api/talento/avisos${q.size > 0 ? `?${q}` : ""}`;
};

/** De los avisos del negocio, el último publicado que sigue a la vista, o null (RF-TAL-54). */
export const ultimoALaVista = (avisos: readonly AvisoEnMisAvisos[]): AvisoEnMisAvisos | null =>
  avisos
    .filter((a) => a.situacion === "publicado" && !a.vencido)
    .reduce<AvisoEnMisAvisos | null>(
      (ultimo, a) => ((a.publicadoEn ?? "") > (ultimo?.publicadoEn ?? "") ? a : ultimo),
      null,
    );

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

export interface LoCargado {
  readonly lista: MisAvisos;
  readonly permisos: MisPermisos;
  readonly locales: MiNegocio["locales"];
  /** Lo que usó de su plan (RF-TAL-51), o null si no publica en ningún local o no se pudo leer: no se inventa un cero. */
  readonly uso: PublicacionesDelMes | null;
}

/** Lo que la pantalla ya leyó al tocar un filtro: la ruta no lo pide otra vez. Se usa una vez. */
let recienLeido: { readonly grupo: GrupoDeAvisos; readonly datos: LoCargado } | null = null;
export function dejarLeido(grupo: GrupoDeAvisos, datos: LoCargado): void {
  recienLeido = { grupo, datos };
}
/** Lo recién leído, si es de ese filtro; en los dos casos se olvida. */
export function tomarLeido(grupo: GrupoDeAvisos | undefined): LoCargado | null {
  const leido = recienLeido;
  recienLeido = null;
  return leido && leido.grupo === grupo ? leido.datos : null;
}
