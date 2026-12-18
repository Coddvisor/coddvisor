// Lo que la cuenta puede hacer en el negocio activo (RF-TAL-18, RF-NEG-05), para
// esconder lo que su rol no deja. Quien decide es la base: esconder solo evita
// ofrecer un botón que va a responder «sin permiso».
//
// Si el negocio activo responde 404 y la sesión todavía lo tiene elegido, la
// cuenta ya no es parte de él (la suspendieron o la dieron de baja): se dice
// «Ya no tiene acceso a este negocio», nunca «no existe». Sin negocio elegido,
// a su cuenta, que ofrece registrar uno.
import type { CuentaActual, MisPermisos } from "@coddvisor/identidad/contratos";
import { redirect } from "@tanstack/react-router";
import { pedir } from "./cliente.ts";

/** La clave que la página de error dice con su propio paso: ir a su cuenta. */
export const YA_NO_TIENE_ACCESO = "talento.errores.ya_no_tiene_acceso";

/** El negocio activo respondió 404: o ya no tiene acceso, o no eligió ninguno. */
export async function sinNegocio(): Promise<never> {
  const c = await pedir<CuentaActual>("/api/cuenta");
  if (!c.ok && c.estado === 401) throw redirect({ to: "/entrar" });
  if (c.ok && c.datos.negocioActivo) {
    // Leer la cuenta pudo elegirle el negocio recién: se pregunta otra vez
    // antes de decirle que no tiene acceso.
    const r = await pedir("/api/negocio", { sinCache: true });
    if (!r.ok) throw new Error(r.estado === 404 ? YA_NO_TIENE_ACCESO : r.clave);
  }
  throw redirect({ to: "/cuenta" });
}

/** Los permisos de la cuenta en el negocio activo. */
export async function misPermisos(): Promise<MisPermisos> {
  const r = await pedir<MisPermisos>("/api/negocio/permisos", { sinCache: true });
  if (r.ok) return r.datos;
  if (r.estado === 401) throw redirect({ to: "/entrar" });
  if (r.estado === 404) return sinNegocio();
  throw new Error(r.clave);
}

/** Si tiene el permiso: en todo el negocio, o en ese local si se dice cuál. */
export function puede(p: MisPermisos, codigo: string, localId?: string | null): boolean {
  return p.permisos.some(
    (x) =>
      x.codigo === codigo &&
      (x.locales === null ||
        localId === undefined ||
        (localId !== null && x.locales.includes(localId))),
  );
}

/** Si tiene el permiso en todo el negocio, no solo en algunos locales. */
export function puedeEnTodo(p: MisPermisos, codigo: string): boolean {
  return p.permisos.some((x) => x.codigo === codigo && x.locales === null);
}

/** El permiso de publicar avisos: lo piden las pantallas y el menú (el botón «Publicar»). */
export const PUBLICAR_AVISOS = "talento.publicar_avisos";

/** El permiso de ver quién postuló a un aviso. */
export const REVISAR_POSTULANTES = "talento.revisar_postulantes";

/** Los permisos que abren la pantalla de su equipo. */
export const VE_SU_EQUIPO = ["identidad.invitar", "identidad.administrar"] as const;

export const veSuEquipo = (p: MisPermisos) => VE_SU_EQUIPO.some((c) => puede(p, c));
