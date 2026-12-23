// Desde dónde se mira una página que ya se ve mientras carga lo suyo (EX-20, EX-22). El enrutador la acomoda
// recién cuando termina de cargar: la sube al principio o, con «Atrás», la deja donde estaba. La portada se ve
// antes de eso, y sin esto saldría a la altura a la que iba la página anterior; y a quien la baja mientras la
// lista llega, se la subiría de golpe.
import { useLayoutEffect } from "react";

/** La dirección que se ve mientras carga, o null. */
let cargando: string | null = null;

/** Para lo que se pinta mientras la página carga: se mira desde arriba. */
export function useDesdeArriba(): void {
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    cargando = window.location.pathname;
  }, []);
}

/** Si el enrutador acomoda la página al terminar de cargar: sí, salvo que la persona ya la haya bajado. */
export function seAcomodaAlTerminar(direccion: string): boolean {
  const yaLaBajo = cargando === direccion && window.scrollY > 0;
  cargando = null;
  return !yaLaBajo;
}
