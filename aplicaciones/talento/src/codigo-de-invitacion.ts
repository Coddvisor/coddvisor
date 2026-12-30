// El código de una invitación llega después de «#», que nunca viaja al servidor
// en la dirección: la página lo lee, lo guarda en esta pestaña y lo saca de la
// barra (RF-TAL-18). Un «#» que no tiene la forma de un código es otra cosa
// (el de «Ir al contenido»): no se guarda ni pisa el guardado.
import { FORMA_DEL_CODIGO_DE_INVITACION } from "@coddvisor/identidad/contratos/valores";

/** Dónde se guarda el código mientras la persona entra con Google: solo en esta pestaña. */
export const GUARDADO = "coddvisor.invitacion";
/** El de la invitación al equipo de Coddvisor (RF-TAL-52): aparte, para que una no abra la otra. */
export const GUARDADO_DEL_EQUIPO = "coddvisor.invitacion_al_equipo";

/** El código del enlace: el de la dirección, o el guardado si volvió de Google. */
export function codigoDelEnlace(guardado: string = GUARDADO): string | null {
  const delEnlace = window.location.hash.slice(1);
  if (FORMA_DEL_CODIGO_DE_INVITACION.test(delEnlace)) {
    sessionStorage.setItem(guardado, delEnlace);
    // Fuera de la barra. Solo dentro de otra aplicación se vuelve a escribir, en
    // el enlace para copiar; ver y aceptar la invitación pide su correo.
    history.replaceState(history.state, "", window.location.pathname);
    return delEnlace;
  }
  return sessionStorage.getItem(guardado);
}
