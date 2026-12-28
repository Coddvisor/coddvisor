// Lo que piden a la vez la ruta de Postulantes y su pantalla (RF-TAL-10): la lista de un aviso, sus opciones
// publicadas y en qué va una postulación. La ruta va con el programa y la pantalla baja aparte (RF-TAL-27).
import type { Aviso, FichaPublica, Seguimiento } from "@coddvisor/empleo/contratos";
import { olvidarOperacion, pedir, type Respuesta } from "./cliente.ts";

/** Lo que la pantalla le dice a su portada, que va con la ruta. */
export interface DeLaPortada {
  readonly puesto: string;
  readonly volver: { readonly texto: string; readonly href: string };
}

export const rutaDeLaLista = (aviso: string, cursor?: string) =>
  `/api/talento/negocio/avisos/${aviso}/postulaciones${
    cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""
  }`;

/**
 * Las opciones con su identificador: el aviso del negocio no lo trae, y su ficha pública sí. Solo existe con
 * el aviso publicado: si no, o si no llega, la fila no dice la opción. No cuenta como visita ni gasta lecturas.
 */
export async function opcionesPublicadas(aviso: Aviso): Promise<FichaPublica["opciones"]> {
  if (aviso.situacion !== "publicado") return [];
  const r = await pedir<FichaPublica>(`/api/talento/publico/avisos/${aviso.id}`);
  return r.ok ? (r.datos.opciones ?? []) : [];
}

/**
 * En qué va: su entrevista y lo que pasó. No la abre otra vez: ni gasta una lectura ni anota otro acceso.
 * Leído, ya se sabe si una invitación sin respuesta salió: su número no se usa más.
 */
export async function leerSeguimiento(id: string): Promise<Respuesta<Seguimiento>> {
  const r = await pedir<Seguimiento>(`/api/talento/negocio/postulaciones/${id}/seguimiento`, {
    sinCache: true,
  });
  if (r.ok) olvidarOperacion(`invitar:${id}`);
  return r;
}

export const rutaDeMensajes = (id: string) => `/api/talento/negocio/postulaciones/${id}/mensajes`;
