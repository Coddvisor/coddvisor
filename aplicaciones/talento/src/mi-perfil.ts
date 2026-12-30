// Leer Mi perfil y lo que se escribe en él sin guardar (RF-TAL-08). Va aparte de su pantalla, que baja sola
// (rutas/pantalla-de-perfil.tsx): postular pregunta si el perfil está completo, y salir de la cuenta borra lo
// escrito, sin descargar la pantalla.
import type { MiPerfil, Perfil } from "@coddvisor/empleo/contratos";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { redirect } from "@tanstack/react-router";
import { pedir } from "./cliente.ts";
import { avisarSiQueda } from "./lo-escrito.ts";
import type { Escrito, Guardado } from "./perfil-escrito.ts";
import { conAviso } from "./regreso.ts";

/** Lo que postular pide del perfil, por el nombre de su campo (RF-TAL-08). */
export const PARA_POSTULAR = ["nombre", "fechaNacimiento", "distrito", "celular"] as const;
export type ParaPostular = (typeof PARA_POSTULAR)[number];

/** Si el perfil tiene lo que postular pide. */
export const perfilCompleto = (p: Perfil | null): p is Perfil =>
  p !== null && PARA_POSTULAR.every((c) => p[c] !== null && p[c] !== "");

/** El perfil de la persona (null si todavía no lo arma), o a entrar si no hay sesión, con su aviso. */
export async function miPerfil(aviso?: string): Promise<Perfil | null> {
  const r = await pedir<MiPerfil>("/api/talento/perfil");
  if (r.ok) return r.datos.perfil;
  if (r.estado === 401 || r.estado === 403)
    throw redirect({ to: "/entrar", search: conAviso(aviso) });
  throw new Error(r.clave);
}

/** De quién es la sesión ahora mismo: otra pestaña pudo cambiarla. */
export const quienEntro = () => pedir<CuentaActual>("/api/cuenta", { sinCache: true });

/** Lo que la persona escribió y todavía no guardó, con lo guardado sobre lo que escribía. */
export interface Borrador {
  readonly cuenta: string;
  readonly escrito: Escrito;
  readonly sobre: Guardado;
}

/** En la memoria de la página: un recargo o cerrar la pestaña lo borran, y nada queda en el navegador. */
let borrador: Borrador | null = null;
avisarSiQueda(() => borrador !== null);

/** El de esa cuenta. En una computadora compartida puede haber ya uno de otra: ese no se lee ni se toca. */
export const elBorrador = (cuenta: string): Borrador | null =>
  borrador?.cuenta === cuenta ? borrador : null;

export function guardarBorrador(nuevo: Borrador) {
  borrador = nuevo;
}

/** Lo de esa cuenta ya se guardó: no queda. Lo que otra esté escribiendo, sí. */
export function soltarBorrador(cuenta: string) {
  if (borrador?.cuenta === cuenta) borrador = null;
}

/** Entró esa cuenta: lo que escribió otra no queda. */
export function soloElBorradorDe(cuenta: string) {
  if (borrador?.cuenta !== cuenta) borrador = null;
}

/** Al salir de la cuenta o al olvidarla: no queda nada escrito de ella. */
export function olvidarBorrador() {
  borrador = null;
}
