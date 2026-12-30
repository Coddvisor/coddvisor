// Las pestañas de una lista partida en grupos (EX-08, R41): qué grupos hay, cuántos tiene cada uno y cuál se ve.
// Separan lo que ya está en la pantalla: nunca llevan a otra página (EX-22); para eso está PildorasDeEnlaces.
//
// Con el teclado (EX-18): Tab llega a la elegida; las flechas, Inicio y Fin pasan de una a otra y la eligen, y
// Tab otra vez entra a lo que muestra.
import { pestanas as receta } from "@coddvisor/ui-recetas";
import { type KeyboardEvent, type ReactNode, useId, useLayoutEffect, useRef } from "react";

export interface PestanaDeLaLista<C extends string = string> {
  readonly clave: C;
  readonly texto: string;
  /** Cuántos tiene su grupo, ya escrito con el formato del país. */
  readonly cuenta?: string | undefined;
}

export interface PropsDePestanas<C extends string> {
  /** Qué separan, para quien no las ve: «Etapas». */
  readonly nombre: string;
  readonly pestanas: readonly PestanaDeLaLista<C>[];
  readonly elegida: C;
  readonly alElegir: (clave: C) => void;
  /** Lo que muestra la elegida. */
  readonly children: ReactNode;
}

const PASO: Readonly<Record<string, (i: number, n: number) => number>> = {
  ArrowRight: (i, n) => (i + 1) % n,
  ArrowLeft: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (_, n) => n - 1,
};

export function Pestanas<C extends string>({
  nombre,
  pestanas,
  elegida,
  alElegir,
  children,
}: PropsDePestanas<C>) {
  const s = receta();
  const base = useId();
  const lista = useRef<HTMLDivElement>(null);
  // La elegida queda a la vista aunque la fila se deslice. Se mueve solo la fila: la página se queda donde estaba.
  useLayoutEffect(() => {
    const caja = lista.current;
    const suya = caja?.querySelector<HTMLElement>(`[data-clave="${elegida}"]`);
    if (!caja || !suya) return;
    const fin = suya.offsetLeft + suya.offsetWidth;
    if (suya.offsetLeft < caja.scrollLeft) caja.scrollLeft = suya.offsetLeft;
    else if (fin > caja.scrollLeft + caja.clientWidth) caja.scrollLeft = fin - caja.clientWidth;
  }, [elegida]);

  function alTeclear(e: KeyboardEvent<HTMLDivElement>) {
    const mover = PASO[e.key];
    if (!mover) return;
    e.preventDefault();
    const otra =
      pestanas[
        mover(
          pestanas.findIndex((p) => p.clave === elegida),
          pestanas.length,
        )
      ];
    if (!otra) return;
    alElegir(otra.clave);
    lista.current?.querySelector<HTMLElement>(`[data-clave="${otra.clave}"]`)?.focus();
  }

  return (
    <div className={s.raiz()}>
      <div
        ref={lista}
        role="tablist"
        aria-label={nombre}
        className={s.lista()}
        onKeyDown={alTeclear}
      >
        {pestanas.map((p) => (
          <button
            key={p.clave}
            type="button"
            role="tab"
            id={`${base}-${p.clave}`}
            data-clave={p.clave}
            aria-selected={p.clave === elegida}
            aria-controls={`${base}-panel`}
            tabIndex={p.clave === elegida ? 0 : -1}
            className={s.pestana()}
            onClick={() => alElegir(p.clave)}
          >
            {p.texto}
            {p.cuenta === undefined ? null : <span className={s.cuenta()}>{p.cuenta}</span>}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-${elegida}`}
        className={s.panel()}
      >
        {children}
      </div>
    </div>
  );
}
