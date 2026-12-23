// La altura desde la que se mira la portada al arrancar (EX-20, EX-22). El enrutador acomoda cada página cuando
// termina de cargar: la sube al principio o, con «Atrás», la deja donde estaba. La portada ya se ve antes de
// eso, y a quien la bajó mientras la lista llegaba se la subiría de golpe.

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
