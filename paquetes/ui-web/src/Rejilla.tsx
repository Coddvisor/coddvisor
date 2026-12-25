// Tarjetas en dos columnas (EX-08, R36): una lista con nombre, en dos columnas en la computadora y en una en
// el teléfono. Va donde las cosas se miran y se abren en su página, como los avisos del inicio.
import { rejilla } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface PropsDeLaRejilla {
  /** El nombre de la lista, para quien no la ve. */
  readonly nombre: string;
  readonly elementos: readonly { readonly clave: string; readonly nodo: ReactNode }[];
}

export function Rejilla({ nombre, elementos }: PropsDeLaRejilla) {
  const s = rejilla();
  return (
    <ul aria-label={nombre} className={s.raiz()}>
      {elementos.map((e) => (
        <li key={e.clave} className={s.elemento()}>
          {e.nodo}
        </li>
      ))}
    </ul>
  );
}
