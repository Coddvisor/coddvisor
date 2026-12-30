// Los mensajes de una postulación que se leen antes de pintarla (RF-TAL-13): los piden la ruta de la persona y la del
// negocio, y los muestra conversacion.tsx, que baja con sus pantallas (RF-TAL-27).
import type { Conversacion } from "@coddvisor/empleo/contratos";
import { pedir } from "./cliente.ts";
import type { Fallo } from "./fallo.ts";

/** Lo que trae la página al abrirse: la primera página de mensajes, o por qué no llegó. */
export type PrimeraPagina =
  | { readonly ok: true; readonly datos: Conversacion }
  | { readonly ok: false; readonly fallo: Fallo };

/** La primera página de la conversación, para el cargador de la ruta. Un fallo se dice en la tarjeta. */
export async function primerosMensajes(ruta: string): Promise<PrimeraPagina> {
  const r = await pedir<Conversacion>(ruta, { sinCache: true });
  return r.ok ? { ok: true, datos: r.datos } : { ok: false, fallo: r };
}

/** Dónde se leen y se escriben, según de qué lado se mira. */
export const RUTA_DE_LOS_MENSAJES = {
  persona: (id: string) => `/api/talento/mis-postulaciones/${id}/mensajes`,
  negocio: (id: string) => `/api/talento/negocio/postulaciones/${id}/mensajes`,
} as const;
