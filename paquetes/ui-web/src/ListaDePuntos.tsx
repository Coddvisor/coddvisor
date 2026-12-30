// Una lista corta para leer, con viñeta o con un ícono por punto (R17): lo que la persona hizo en un trabajo, qué
// revisar si su archivo no bajó. No numera ni dice en cuál va: para eso están ListaDePasos y BarraDePasos.
import { listaDePuntos } from "@coddvisor/ui-recetas";
import type { ReactElement } from "react";

export interface PropsDeLaListaDePuntos {
  /** Cada punto, una frase. */
  readonly puntos: readonly string[];
  /** El mismo ícono del catálogo para cada punto, en lugar de la viñeta; decorativo. */
  readonly icono?: ReactElement | undefined;
}

export function ListaDePuntos({ puntos, icono }: PropsDeLaListaDePuntos) {
  const s = listaDePuntos({ conIcono: icono !== undefined });
  return (
    <ul className={s.raiz()}>
      {puntos.map((p, i) => (
        // La llave es su lugar: dos puntos pueden decir lo mismo.
        <li key={i} className={s.punto()}>
          {icono}
          {icono ? <span className={s.texto()}>{p}</span> : p}
        </li>
      ))}
    </ul>
  );
}
