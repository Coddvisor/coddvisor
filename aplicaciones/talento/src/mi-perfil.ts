// El perfil de quien busca trabajo (RF-TAL-08): leerlo, saber si le falta algo para postular y lo que quedó escrito sin
// guardar. Lo usan la ruta de Mi perfil (rutas/perfil.tsx), su pantalla, que baja aparte (RF-TAL-27), postular y la
// cuenta.
import type { MiPerfil, Perfil } from "@coddvisor/empleo/contratos";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { redirect } from "@tanstack/react-router";
import { pedir } from "./cliente.ts";
import { avisarSiQueda } from "./lo-escrito.ts";
import type { Escrito, Guardado } from "./perfil-escrito.ts";
import { conAviso } from "./regreso.ts";

/** Lo que postular pide del perfil, por el nombre de su campo. */
export const PARA_POSTULAR = ["nombre", "fechaNacimiento", "distrito", "celular"] as const;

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

export const CAMPOS = [
  "nombre",
  "fechaNacimiento",
  "distrito",
  "celular",
  "presentacion",
  "experiencia",
] as const;
export type Formulado = Escrito<(typeof CAMPOS)[number]>;
export type EnElServidor = Guardado<(typeof CAMPOS)[number]>;

/** Lo que la persona escribió y todavía no guardó, con lo guardado sobre lo que escribía. */
interface Borrador {
  readonly cuenta: string;
  readonly escrito: Formulado;
  readonly sobre: EnElServidor;
}

/** En la memoria de la página: un recargo o cerrar la pestaña lo borran, y nada queda en el navegador. */
let borrador: Borrador | null = null;

avisarSiQueda(() => borrador !== null);

export const elBorrador = (): Borrador | null => borrador;

export function guardarBorrador(nuevo: Borrador): void {
  borrador = nuevo;
}

/** Al guardar, al salir de la cuenta o al olvidarla: no queda nada escrito de ella. */
export function olvidarBorrador() {
  borrador = null;
}

/** Lo escrito es de quien lo escribió: si entró otra cuenta, no queda. */
export function soloElBorradorDe(cuenta: string): void {
  if (borrador?.cuenta !== cuenta) borrador = null;
}
