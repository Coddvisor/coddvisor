// En qué está una invitación al equipo de Coddvisor para quien abre su enlace (RF-TAL-52, EX-04). El código llega después de
// «#» y se guarda en esta pestaña mientras la persona entra con Google. A quien no entró solo se le dice cómo está: ni quién
// invita, ni el rol, ni el correo. Lo decide el servidor.
import type { CuentaActual, InvitacionAlEquipoVista } from "@coddvisor/identidad/contratos";
import { pedir } from "../cliente.ts";
import { codigoDelEnlace, GUARDADO_DEL_EQUIPO } from "../codigo-de-invitacion.ts";
import type { SituacionDeLaApp } from "../estado-del-equipo.ts";

export type EstadoDeLaInvitacion =
  | { readonly paso: "sin_codigo" }
  | { readonly paso: "fallo"; readonly clave: string }
  /** Espera respuesta, y quien mira todavía no entró. */
  | { readonly paso: "entrar"; readonly codigo: string }
  /** Entró con un código al correo: el equipo entra solo con Google (RF-TAL-55). */
  | { readonly paso: "con_google"; readonly codigo: string }
  /** Es para otro correo: se dice con cuál entró, no a cuál se envió. */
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

export async function estadoDeLaInvitacion(): Promise<EstadoDeLaInvitacion> {
  const codigo = codigoDelEnlace(GUARDADO_DEL_EQUIPO);
  if (!codigo) return { paso: "sin_codigo" };
  const r = await pedir<InvitacionAlEquipoVista>("/api/equipo/invitacion/ver", {
    metodo: "POST",
    cuerpo: { codigo },
  });
  if (!r.ok) {
    if (r.estado === 400) return { paso: "sin_codigo" };
    // El enlace no es el vigente: se envió otra vez, o nunca fue.
    if (r.estado === 404) return { paso: "cerrada", como: "anterior" };
    return { paso: "fallo", clave: r.clave };
  }
  const vista = r.datos;
  switch (vista.situacion) {
    case "vencida":
    case "cancelada":
    case "sin_efecto":
      return { paso: "cerrada", como: vista.situacion };
    case "aceptada":
      if (!vista.esSuya) return { paso: "cerrada", como: "usada" };
      break;
    case "pendiente":
      if (!vista.esSuya) return { paso: "entrar", codigo };
      break;
    case "de_otro_correo":
      break;
  }
  const cuenta = await pedir<CuentaActual>("/api/cuenta", { sinCache: true });
  if (vista.situacion === "de_otro_correo")
    return { paso: "otra", codigo, correo: cuenta.ok ? cuenta.datos.correo : null };
  if (!cuenta.ok) return { paso: "fallo", clave: cuenta.clave };
  if (vista.situacion === "aceptada")
    return { paso: "lista", partes: cuenta.datos.partesDelEquipo ?? [] };
  if (cuenta.datos.entroCon === "codigo") return { paso: "con_google", codigo };
  const app = await pedir<{ situacion: SituacionDeLaApp }>("/api/cuenta/segundo-paso");
  if (!app.ok) return { paso: "fallo", clave: app.clave };
  return { paso: "aceptar", codigo, vista, app: app.datos.situacion };
}
