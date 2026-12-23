// El nombre de cada página y dónde queda el foco (RF-TAL-19, EX-22; WCAG 2.4.2
// y 2.4.3). En una web de una sola página el navegador no hace ninguna de las
// dos cosas: la pestaña se quedaría con el mismo nombre en todas, y quien usa
// un lector de pantalla no sabría que la pantalla cambió.
//
// El nombre sale del título que se ve (el h1), así que una ruta nueva no tiene
// que declarar nada y los dos no pueden decir cosas distintas. El de un aviso
// compartido ya llega pegado por la puerta, con lo que puede viajar
// (RF-TAL-31): para esa página no se pisa.
import { texto } from "@coddvisor/textos";

/** Lo que se necesita del enrutador: avisar cuando una página queda pintada. */
export interface EnrutadorQueSeSigue {
  subscribe(
    evento: "onRendered",
    cb: (e: { toLocation: { pathname: string } }) => void,
  ): () => void;
}

/** Lleva el foco al título de la página. Lo que la página ya enfocó, o un diálogo abierto, mandan. */
function enfocarElTitulo(): void {
  const contenido = document.getElementById("contenido");
  if (!contenido || contenido.contains(document.activeElement)) return;
  if (document.querySelector("dialog[open]")) return;
  const titulo = contenido.querySelector<HTMLElement>("h1");
  titulo?.setAttribute("tabindex", "-1");
  (titulo ?? contenido).focus({ preventScroll: true });
}

/**
 * Si lo que tenía el foco se fue (la página cayó en error, o volvió al reintentar), sigue desde el título y no
 * desde el principio. Quien todavía no tocó nada no perdió ninguno.
 */
export function recuperarElFoco(): void {
  if (document.activeElement === document.body && navigator.userActivation?.hasBeenActive)
    enfocarElTitulo();
}

/** Sigue las páginas que se pintan. Devuelve cómo dejar de seguir. */
export function seguirLaPagina(router: EnrutadorQueSeSigue): () => void {
  const marca = texto("talento.marco.nombre");
  const deLaPuerta = document.title === marca ? null : document.title;
  let primera: string | null = null;
  let anterior: string | null = null;
  return router.subscribe("onRendered", ({ toLocation: { pathname } }) => {
    primera ??= pathname;
    const nombre = document.getElementById("contenido")?.querySelector("h1")?.textContent?.trim();
    if (deLaPuerta !== null && pathname === primera) document.title = deLaPuerta;
    else if (pathname === "/" || !nombre) document.title = marca;
    // «Entre a Coddvisor Talento» ya la dice.
    else
      document.title = nombre.includes(marca)
        ? nombre
        : texto("talento.enlace.pestana", { nombre, marca });

    const cambio = anterior !== null && anterior !== pathname;
    anterior = pathname;
    if (cambio) enfocarElTitulo();
  });
}
