// Datos cortos en una línea, cada uno con su ícono (R36): bajo la portada de una ficha, su sello, su lugar y
// cuándo se publicó. El ícono es decorativo: lo que se dice está en palabras.
import { lineaDeDatos } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface PropsDeLaLineaDeDatos {
  readonly datos: readonly {
    readonly clave: string;
    readonly icono?: ReactNode;
    readonly dato: ReactNode;
    /** Lo que más importa de la línea. */
    readonly destacado?: boolean;
  }[];
}

export function LineaDeDatos({ datos }: PropsDeLaLineaDeDatos) {
  const s = lineaDeDatos();
  return (
    <ul className={s.raiz()}>
      {datos.map((d) => (
        <li key={d.clave} className={s.dato({ destacado: d.destacado ?? false })}>
          {d.icono}
          <span>{d.dato}</span>
        </li>
      ))}
    </ul>
  );
}
