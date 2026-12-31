// Lo de los avisos de un negocio que usan varias páginas: la ruta de Mis avisos (rutas/avisos.tsx), su pantalla y
// el editor, que bajan aparte (RF-TAL-27).
import type {
  AvisoEnMisAvisos,
  GrupoDeAvisos,
  MisAvisos,
  PublicacionesDelMes,
} from "@coddvisor/empleo/contratos";
import type { MiNegocio, MisPermisos } from "@coddvisor/identidad/contratos";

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

/** Cuánto se espera, en milisegundos, por lo que dice el plan: la página no se queda esperándolo. */
export const ESPERA_DEL_USO_DEL_PLAN = 2_000;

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
