// En qué está una invitación al equipo de Coddvisor para quien ya entró, o si ya no vale (RF-TAL-52, EX-04). Lo de antes de
// entrar está en entrar-a-la-invitacion.tsx.
import type { CuentaActual, InvitacionAlEquipoVista } from "@coddvisor/identidad/contratos";
import { pedir } from "../cliente.ts";
import type { SituacionDeLaApp } from "../estado-del-equipo.ts";
import type { LoQueSigue } from "./entrar-a-la-invitacion.tsx";

export type EstadoDeLaInvitacion =
  /** Entró con un código al correo: el equipo entra solo con Google (RF-TAL-55). */
  | { readonly paso: "con_google"; readonly codigo: string }
  /** Es para otro correo: se dice con cuál entró, no a cuál se envió. Nulo si ese Google no tiene cuenta. */
  | { readonly paso: "otra"; readonly codigo: string; readonly correo: string | null }
  | {
      readonly paso: "aceptar";
      readonly codigo: string;
      readonly vista: InvitacionAlEquipoVista;
      readonly app: SituacionDeLaApp;
    }
  /** Ya la aceptó: qué partes del panel ve. */
  | { readonly paso: "lista"; readonly partes: readonly string[] }
  | { readonly paso: "cerrada"; readonly como: ComoSeCerro };

export type ComoSeCerro = "usada" | "vencida" | "cancelada" | "sin_efecto" | "anterior";

export async function estadoDeLaInvitacion({
  codigo,
  vista,
}: LoQueSigue): Promise<EstadoDeLaInvitacion | { readonly paso: "fallo"; readonly clave: string }> {
  if (vista === "anterior") return { paso: "cerrada", como: vista };
  if (vista === "sin_cuenta") return { paso: "otra", codigo, correo: null };
  const { situacion } = vista;
  if (situacion === "vencida" || situacion === "cancelada" || situacion === "sin_efecto")
    return { paso: "cerrada", como: situacion };
  if (situacion === "aceptada" && !vista.esSuya) return { paso: "cerrada", como: "usada" };
  const cuenta = await pedir<CuentaActual>("/api/cuenta", { sinCache: true });
  if (situacion === "de_otro_correo")
    return { paso: "otra", codigo, correo: cuenta.ok ? cuenta.datos.correo : null };
  if (!cuenta.ok) return { paso: "fallo", clave: cuenta.clave };
  if (situacion === "aceptada")
    return { paso: "lista", partes: cuenta.datos.partesDelEquipo ?? [] };
  if (cuenta.datos.entroCon === "codigo") return { paso: "con_google", codigo };
  const app = await pedir<{ situacion: SituacionDeLaApp }>("/api/cuenta/segundo-paso");
  if (!app.ok) return { paso: "fallo", clave: app.clave };
  return { paso: "aceptar", codigo, vista, app: app.datos.situacion };
}
