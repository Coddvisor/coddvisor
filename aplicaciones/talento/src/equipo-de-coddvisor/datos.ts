// Lo que lee «Equipo de Coddvisor» (RF-TAL-52, R44): sus tres listas, de a páginas, y qué falta para verlas. Lo usan la
// ruta (rutas/equipo-de-coddvisor.tsx) y la pantalla, que baja aparte (RF-TAL-27).
import type {
  CuentaActual,
  HistorialDelEquipo,
  InvitacionesAlEquipo,
  PersonasDelEquipo,
} from "@coddvisor/identidad/contratos";
import { redirect } from "@tanstack/react-router";
import { pedir, type Respuesta } from "../cliente.ts";
import { type PasoParaEntrar, pasoDeLaApp, type SituacionDeLaApp } from "../estado-del-equipo.ts";

export type Persona = PersonasDelEquipo["filas"][number];
export type Invitacion = InvitacionesAlEquipo["filas"][number];
export type Cambio = HistorialDelEquipo["filas"][number];

export interface Listas {
  readonly personas: PersonasDelEquipo;
  readonly invitaciones: InvitacionesAlEquipo;
  readonly historial: HistorialDelEquipo;
}
export type CualLista = keyof Listas;

export const RUTA = "/api/equipo/personas";
const RUTAS: Readonly<Record<CualLista, string>> = {
  personas: RUTA,
  invitaciones: `${RUTA}/invitaciones`,
  historial: `${RUTA}/historial`,
};
/** Lo más que da el servidor de una vez. */
export const LO_MAS = 100;

/** Una página de una lista. Sin límite, las filas que dice el servidor: son un dato suyo. */
export function leerPagina<C extends CualLista>(
  cual: C,
  { cursor, limite }: { readonly cursor?: string | null; readonly limite?: number } = {},
): Promise<Respuesta<Listas[C]>> {
  const consulta = new URLSearchParams({
    ...(cursor ? { cursor } : {}),
    ...(limite ? { limite: String(limite) } : {}),
  }).toString();
  return pedir<Listas[C]>(`${RUTAS[cual]}${consulta ? `?${consulta}` : ""}`, { sinCache: true });
}

export type EstadoDelEquipoDeCoddvisor =
  | PasoParaEntrar
  /** Es del equipo, y su rol no ve esta parte. */
  | { readonly paso: "sin_su_parte" }
  | { readonly paso: "equipo"; readonly listas: Listas; readonly sumaGente: boolean };

/** Lo que falló de verdad: sin sesión va a entrar; lo demás lo dice la página con su clave. */
function queFallo(r: Respuesta<unknown>): never {
  if (r.estado === 401) throw redirect({ to: "/entrar" });
  throw new Error(r.ok ? "identidad.errores.algo_fallo" : r.clave);
}

export async function estadoDelEquipoDeCoddvisor(): Promise<EstadoDelEquipoDeCoddvisor> {
  const [personas, cuenta] = await Promise.all([
    leerPagina("personas"),
    pedir<CuentaActual>("/api/cuenta", { sinCache: true }),
  ]);
  if (!cuenta.ok) queFallo(cuenta);
  // Un servidor de antes no manda la lista.
  const partes: readonly string[] = cuenta.datos.partesDelEquipo ?? [];
  if (personas.ok) {
    const [invitaciones, historial] = await Promise.all([
      leerPagina("invitaciones"),
      leerPagina("historial"),
    ]);
    if (!invitaciones.ok) queFallo(invitaciones);
    if (!historial.ok) queFallo(historial);
    return {
      paso: "equipo",
      listas: {
        personas: personas.datos,
        invitaciones: invitaciones.datos,
        historial: historial.datos,
      },
      // Invitar, cambiar un rol y devolver el acceso nacen apagados: los enciende un dato (R44, decisión 3).
      sumaGente: partes.includes("sumar_al_equipo"),
    };
  }
  // Sin el código, sin ser del equipo o con un rol que no lo ve, responde que no existe (R13, decisión 6).
  if (personas.estado !== 404) queFallo(personas);
  if (cuenta.datos.entroCon === "codigo") return { paso: "con_google" };
  const app = await pedir<{ situacion: SituacionDeLaApp }>("/api/equipo/segundo-paso");
  if (!app.ok && (app.estado === 403 || app.estado === 404)) return { paso: "fuera" };
  if (!app.ok) queFallo(app);
  // A quien su rol no se lo abre no se le pide el código: lo pediría sin fin.
  if (!partes.includes("quienes")) return { paso: "sin_su_parte" };
  return pasoDeLaApp(app.datos.situacion, false);
}

/** Busca una fila por su correo, página por página: puede no estar entre las que ya se ven. */
export async function buscarPorCorreo<C extends "personas" | "invitaciones">(
  cual: C,
  correo: string,
): Promise<Listas[C]["filas"][number] | null> {
  let cursor: string | null = null;
  do {
    const r: Respuesta<Listas[C]> = await leerPagina(cual, { cursor, limite: LO_MAS });
    if (!r.ok) return null;
    const suya = r.datos.filas.find((f) => f.correo === correo);
    if (suya) return suya;
    cursor = r.datos.cursor;
  } while (cursor);
  return null;
}
