// Adónde va el foco al quitar algo de una lista (EX-18, WCAG 2.4.3): al «Quitar» de lo que quedó en su lugar;
// si era lo último, al de antes; si no queda nada, a donde diga la lista. Sin esto, el botón que se tocó
// desaparece y quien usa teclado vuelve al principio de la página.
import { type RefObject, useEffect, useRef } from "react";

/** La marca de cada botón que quita, para hallar al que sigue. */
export const QUITAR = "data-quitar";

export function useFocoAlQuitar(
  caja: RefObject<HTMLElement | null>,
  siNoQueda: RefObject<HTMLElement | null>,
) {
  const lugar = useRef<number | null>(null);
  useEffect(() => {
    if (lugar.current === null) return;
    const quedan = caja.current?.querySelectorAll<HTMLElement>(`[${QUITAR}]`) ?? [];
    const cual = Math.min(lugar.current, quedan.length - 1);
    lugar.current = null;
    (quedan[cual] ?? siNoQueda.current)?.focus();
  });
  return (i: number) => {
    lugar.current = i;
  };
}
