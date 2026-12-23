// Cómo se ve Talento: claro, oscuro o igual que el dispositivo (RF-TAL-43). Lo elige la persona en «Mi cuenta» y se
// guarda solo en este navegador: no va al servidor ni dice nada de ella, así que sigue ahí al salir de la cuenta y al
// olvidar sus datos. Los estilos leen el atributo data-tema de la página (paquetes/tokens); sin él, siguen solos al
// dispositivo. Antes de pintar lo pone antes-de-pintar.js; aquí se cambia con la página ya abierta.
import { useSyncExternalStore } from "react";

/** Dónde se guarda. La misma clave de antes-de-pintar.js: lo comprueba apariencia.test.ts. */
export const CLAVE = "coddvisor.talento.apariencia";

/** Las opciones, en el orden en que se muestran. La primera es la de fábrica (EX-18). */
export const APARIENCIAS = ["claro", "oscuro", "dispositivo"] as const;
export type Apariencia = (typeof APARIENCIAS)[number];

/** Lo que el navegador pinta de suyo (el fondo antes de los estilos, las barras) con cada una. */
export const ESQUEMA: Readonly<Record<Apariencia, string>> = {
  claro: "light",
  oscuro: "dark",
  dispositivo: "light dark",
};

export interface EstadoDeLaApariencia {
  readonly elegida: Apariencia;
  /** false si el navegador no dejó guardarla: dura hasta recargar o cerrar la página. */
  readonly guardada: boolean;
}

const DE_FABRICA: EstadoDeLaApariencia = { elegida: APARIENCIAS[0], guardada: true };
let estado = DE_FABRICA;
const oyentes = new Set<() => void>();

const esApariencia = (v: unknown): v is Apariencia => APARIENCIAS.some((a) => a === v);

function leer(): Apariencia {
  try {
    const guardada = localStorage.getItem(CLAVE);
    return esApariencia(guardada) ? guardada : DE_FABRICA.elegida;
  } catch {
    return DE_FABRICA.elegida;
  }
}

function poner(nuevo: EstadoDeLaApariencia) {
  estado = nuevo;
  const raiz = document.documentElement;
  if (nuevo.elegida === "dispositivo") raiz.removeAttribute("data-tema");
  else raiz.setAttribute("data-tema", nuevo.elegida);
  const color = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (color) color.content = ESQUEMA[nuevo.elegida];
  for (const avisar of oyentes) avisar();
}

export const laApariencia = (): EstadoDeLaApariencia => estado;

/** Cambia cómo se ve la página, ahora mismo, y lo guarda en este dispositivo. */
export function elegir(elegida: Apariencia) {
  let guardada = true;
  try {
    localStorage.setItem(CLAVE, elegida);
  } catch {
    guardada = false;
  }
  poner({ elegida, guardada });
}

/** Aplica lo guardado y sigue lo que se elija en otra pestaña. Devuelve cómo dejar de seguir. */
export function seguirLaApariencia(): () => void {
  const releer = () => {
    // Lo que no se pudo guardar solo vive aquí: releer lo perdería.
    if (estado.guardada) poner({ elegida: leer(), guardada: true });
  };
  poner({ elegida: leer(), guardada: true });
  window.addEventListener("storage", releer);
  // Al volver con «atrás», la página puede salir de la memoria del navegador sin haber oído el cambio.
  window.addEventListener("pageshow", releer);
  return () => {
    window.removeEventListener("storage", releer);
    window.removeEventListener("pageshow", releer);
    estado = DE_FABRICA;
  };
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  return () => void oyentes.delete(avisar);
}

/** La elección, para la pantalla que la muestra. */
export const useApariencia = (): EstadoDeLaApariencia =>
  useSyncExternalStore(suscribir, laApariencia, () => DE_FABRICA);
