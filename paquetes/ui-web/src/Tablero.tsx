// Un tablero (EX-08, R41): una columna por grupo, lado a lado, cada una con su nombre y cuántos tiene. Solo
// acomoda: lo de cada columna es una ListaDeFilas con `forma="tarjetas"`, o una frase si no hay nadie.
//
// Es de la computadora: en el teléfono las columnas no caben, y va la lista con sus Pestanas. Si aun así no caben
// todas, se desliza el tablero y no la página; por eso se alcanza con Tab (EX-18).
import { tablero } from "@coddvisor/ui-recetas";
import { type ReactNode, useId } from "react";

export interface ColumnaDelTablero {
  readonly clave: string;
  readonly titulo: string;
  /** Cuántos tiene en total, ya escrito con el formato del país. */
  readonly cuenta: string;
  readonly contenido: ReactNode;
}

export interface PropsDelTablero {
  /** Cómo se llama el tablero, para quien no lo ve. */
  readonly nombre: string;
  readonly columnas: readonly ColumnaDelTablero[];
}

export function Tablero({ nombre, columnas }: PropsDelTablero) {
  const s = tablero();
  const base = useId();
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: lo que se desliza se alcanza con el teclado (axe).
    <section aria-label={nombre} tabIndex={0} className={s.raiz()}>
      {columnas.map((c) => (
        <section key={c.clave} aria-labelledby={`${base}-${c.clave}`} className={s.columna()}>
          <h2 id={`${base}-${c.clave}`} className={s.cabecera()}>
            <span>{c.titulo}</span> <span className={s.cuenta()}>{c.cuenta}</span>
          </h2>
          {c.contenido}
        </section>
      ))}
    </section>
  );
}
