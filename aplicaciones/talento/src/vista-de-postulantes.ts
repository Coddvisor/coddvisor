// Cómo se ve Postulantes en la computadora: en lista o en columnas (RF-TAL-49). Lo elige la persona y se recuerda solo
// en este navegador, como la apariencia: no va al servidor ni dice nada de nadie, así que sigue ahí al salir.
import { hayLadoALado } from "@coddvisor/ui-web";

export const CLAVE_DE_LA_VISTA = "coddvisor.talento.postulantes";

/** En el orden en que se ofrecen. La primera es la de fábrica. */
export const VISTAS = ["lista", "columnas"] as const;
export type FormaDeVer = (typeof VISTAS)[number];

/** Lo elegido solo dura con la página abierta si el navegador no deja guardar. */
let elegida: FormaDeVer | null = null;

export const esVista = (v: unknown): v is FormaDeVer => VISTAS.some((x) => x === v);

export function vistaElegida(): FormaDeVer {
  if (elegida) return elegida;
  try {
    const guardada = localStorage.getItem(CLAVE_DE_LA_VISTA);
    return esVista(guardada) ? guardada : VISTAS[0];
  } catch {
    return VISTAS[0];
  }
}

export function recordarVista(v: FormaDeVer) {
  elegida = v;
  try {
    localStorage.setItem(CLAVE_DE_LA_VISTA, v);
  } catch {
    // Sin permiso para guardar, queda solo aquí.
  }
}

/** Si se ven las de todas las etapas juntas: en la lista, y en el teléfono, donde las columnas no caben. */
export const seVenTodas = () => !hayLadoALado() || vistaElegida() === "lista";
