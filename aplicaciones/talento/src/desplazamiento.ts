// La altura desde la que se mira la portada al arrancar (EX-20, EX-22). El enrutador acomoda cada página cuando
// termina de cargar: la sube al principio o, con «Atrás», la deja donde estaba. La portada ya se ve antes de
// eso, y a quien la bajó mientras la lista llegaba se la subiría de golpe.
import { TRABAJOS } from "./ancla-de-los-trabajos.ts";

/** La página con la que arrancó la web, hasta que termina de cargar. En las pruebas sin navegador no hay. */
let arrancando: string | null = globalThis.location?.pathname ?? null;

/** Si el enrutador acomoda la página al terminar de cargar: sí, salvo que la persona ya haya bajado la primera. */
export function seAcomodaAlTerminar(direccion: string): boolean {
  const esLaPrimera = arrancando === direccion;
  arrancando = null;
  if (!esLaPrimera || window.scrollY === 0) return true;
  // El enrutador acaba de olvidar que la persona la bajó: sin esto, al volver con «Atrás» saldría arriba.
  document.dispatchEvent(new Event("scroll"));
  return false;
}

/** Si la web se abrió con un enlace a los trabajos. Al recargar o volver, el navegador ya sabe dónde estaba. */
let abiertaPorElEnlace =
  globalThis.location?.hash === `#${TRABAJOS}` &&
  performance.getEntriesByType("navigation").some((n) => "type" in n && n.type === "navigate");

/**
 * Quien abrió «/#trabajos» empieza ahí desde el primer momento, sin esperar la lista: si se bajara al llegar ella, la
 * página saltaría sola (EX-20). El foco va con la vista, para que el teclado siga desde los trabajos y no desde arriba.
 */
export function empezarEnLosTrabajos(): void {
  if (!abiertaPorElEnlace) return;
  abiertaPorElEnlace = false;
  const trabajos = document.getElementById(TRABAJOS);
  trabajos?.scrollIntoView({ block: "start" });
  trabajos?.focus({ preventScroll: true });
}
