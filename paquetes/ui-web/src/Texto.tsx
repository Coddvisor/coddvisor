// Los títulos, los párrafos y la cifra grande: pocos tamaños; se resalta con el peso (EX-17).
import {
  cifra,
  type PropsDeParrafo,
  type PropsDeTitulo,
  parrafo,
  titulo,
} from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export function Titulo({ nivel = 1, children }: { readonly children: ReactNode } & PropsDeTitulo) {
  const Etiqueta = nivel === 2 ? "h2" : "h1";
  return <Etiqueta className={titulo({ nivel })}>{children}</Etiqueta>;
}

export function Parrafo({ tono, children }: { readonly children: ReactNode } & PropsDeParrafo) {
  return <p className={parrafo({ tono })}>{children}</p>;
}

/** Una cifra grande con su unidad: lo que paga un aviso («S/ 1,130.00», «al mes»). */
export function Cifra({
  numero,
  unidad,
}: {
  readonly numero: string;
  readonly unidad?: string | undefined;
}) {
  const s = cifra();
  return (
    <p className={s.raiz()}>
      <span className={s.numero()}>{numero}</span>
      {unidad ? <span className={s.unidad()}>{unidad}</span> : null}
    </p>
  );
}
