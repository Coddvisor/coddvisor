// Quien vuelve a esta pestaña puede haber cambiado de cuenta en otra: se lee quién mira otra vez, para que
// el marco no siga diciendo el nombre de la primera (raiz.tsx).

/** Lo que de `document` y de `window` se usa: la prueba pone los suyos. */
export interface DeLaPagina {
  readonly documento: EventTarget & { readonly visibilityState: string };
  readonly ventana: EventTarget;
}

/** Escucha que la persona vuelve a la pestaña. Devuelve cómo dejar de escuchar. */
export function seguirElRegreso(
  router: { invalidate(): Promise<void> },
  { documento, ventana }: DeLaPagina = { documento: document, ventana: window },
): () => void {
  const alVolver = () => {
    if (documento.visibilityState === "visible") void router.invalidate();
  };
  documento.addEventListener("visibilitychange", alVolver);
  ventana.addEventListener("focus", alVolver);
  return () => {
    documento.removeEventListener("visibilitychange", alVolver);
    ventana.removeEventListener("focus", alVolver);
  };
}
