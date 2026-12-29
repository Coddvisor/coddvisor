// La pantalla de un enlace baja apenas la persona lo toca, pasa por él o llega con el teclado (RF-TAL-27, EX-20): al
// abrirla ya está en camino. Vale para todo enlace de la web, también los del menú y los de las filas, que el catálogo
// dibuja sin saber del enrutador. Baja solo la pantalla, nunca sus datos: pedirlos anotaría un acceso, o gastaría una
// lectura, de algo que nadie abrió (RF-TAL-10). Por eso no se usa el `defaultPreload` del enrutador, que pide los dos.
import type { AnyRouter } from "@tanstack/react-router";

/** Cuánto se queda en un enlace quien solo va de paso, en milisegundos: menos que eso, no se baja nada. */
const DE_PASO = 50;

/** El camino de una página de esta web, si el evento cayó en un enlace a ella. */
function caminoDe(e: Event): string | null {
  const enlace =
    e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
  return enlace && enlace.origin === window.location.origin ? enlace.pathname : null;
}

/** Baja la pantalla de los enlaces de la página a medida que la persona llega a ellos. */
export function bajarAlTocar(router: AnyRouter): void {
  let espera: ReturnType<typeof setTimeout> | undefined;
  const bajar = (camino: string) => {
    // Si no llega, no se dice: nadie la abrió todavía. Al abrirla se pide otra vez.
    for (const ruta of router.getMatchedRoutes(camino)[0])
      router.loadRouteChunk(ruta)?.catch(() => {});
  };
  const alLlegar = (e: Event) => {
    clearTimeout(espera);
    const camino = caminoDe(e);
    if (camino !== null) espera = setTimeout(bajar, DE_PASO, camino);
  };
  document.addEventListener("pointerover", alLlegar, { passive: true });
  document.addEventListener("focusin", alLlegar);
  document.addEventListener(
    "touchstart",
    (e) => {
      const camino = caminoDe(e);
      if (camino !== null) bajar(camino);
    },
    { passive: true },
  );
}
