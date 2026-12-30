// Las cifras de arriba (EX-07, EX-30, R51): de una a cuatro, en una sola caja partida por líneas. Cada una dice su rótulo,
// su número y, si hace falta, una nota: un enlace corto, un estado o un dato. Es una lista: el lector de pantalla dice
// cuántas hay y lee cada rótulo antes de su número.
import { bandaDeCifras } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface CifraDeLaBanda {
  /** Lo que la distingue en la lista. */
  readonly id: string;
  readonly rotulo: string;
  /** El número, ya escrito con el formato del país. */
  readonly valor: string;
  /** Lo que la acompaña: un enlace, una pastilla en forma de texto o un dato corto. */
  readonly nota?: ReactNode;
}

export interface PropsDeBandaDeCifras {
  /** Cómo se anuncia la lista. */
  readonly nombre: string;
  readonly cifras: readonly CifraDeLaBanda[];
}

export function BandaDeCifras({ nombre, cifras }: PropsDeBandaDeCifras) {
  const s = bandaDeCifras();
  return (
    <ul aria-label={nombre} className={s.raiz()}>
      {cifras.map((c) => (
        <li key={c.id} className={s.cifra()}>
          <span className={s.rotulo()}>{c.rotulo}</span>
          <span className={s.numero()}>{c.valor}</span>
          {c.nota ? <span className={s.nota()}>{c.nota}</span> : null}
        </li>
      ))}
    </ul>
  );
}
