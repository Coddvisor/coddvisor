// A qué filtro de Mis avisos se vuelve desde un aviso (RF-TAL-51): el último que se vio. Vive en la memoria de la
// página: «Atrás» y recargar ya lo tienen en la dirección, y el menú lleva siempre a los abiertos.
import type { GrupoDeAvisos } from "@coddvisor/empleo/contratos";

const GRUPOS: ReadonlySet<unknown> = new Set<GrupoDeAvisos>([
  "abiertos",
  "por_vencer",
  "cerrados",
  "todos",
]);

/** El filtro que trae la dirección, si es uno de los cuatro. Lo demás es como si no viniera. */
export const grupoPedido = (v: unknown): GrupoDeAvisos | undefined =>
  GRUPOS.has(v) ? (v as GrupoDeAvisos) : undefined;

let ultimo: GrupoDeAvisos | undefined;

export function vioElGrupo(grupo: GrupoDeAvisos | undefined): void {
  ultimo = grupo;
}

/** La dirección de Mis avisos con el filtro que se tenía. */
export const vueltaAMisAvisos = (): string =>
  ultimo === undefined ? "/avisos" : `/avisos?grupo=${ultimo}`;
