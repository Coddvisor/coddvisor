// Cómo se ve Postulantes en la computadora: en lista o en columnas (RF-TAL-49). Lo elige la persona y se recuerda solo
// en este navegador, como la apariencia: no va al servidor ni dice nada de nadie, así que sigue ahí al salir.
export const CLAVE_DE_LA_VISTA = "coddvisor.talento.postulantes";

/** En el orden en que se ofrecen. La primera es la de fábrica. */
export const VISTAS = ["lista", "columnas"] as const;
export type Vista = (typeof VISTAS)[number];

/** Lo elegido solo dura con la página abierta si el navegador no deja guardar. */
let elegida: Vista | null = null;

export const esVista = (v: unknown): v is Vista => VISTAS.some((x) => x === v);

export function vistaElegida(): Vista {
  if (elegida) return elegida;
  try {
    const guardada = localStorage.getItem(CLAVE_DE_LA_VISTA);
    return esVista(guardada) ? guardada : VISTAS[0];
  } catch {
    return VISTAS[0];
  }
}

export function recordarVista(v: Vista) {
  elegida = v;
  try {
    localStorage.setItem(CLAVE_DE_LA_VISTA, v);
  } catch {
    // Sin permiso para guardar, queda solo aquí.
  }
}
