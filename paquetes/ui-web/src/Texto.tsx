// Los títulos y los párrafos: pocos tamaños; se resalta con el peso (EX-17).
import { type PropsDeParrafo, type PropsDeTitulo, parrafo, titulo } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export function Titulo({ nivel = 1, children }: { readonly children: ReactNode } & PropsDeTitulo) {
  const Etiqueta = nivel === 2 ? "h2" : "h1";
  return <Etiqueta className={titulo({ nivel })}>{children}</Etiqueta>;
}

/** `id` sirve para que un control lo nombre como su ayuda (`aria-describedby`). */
export function Parrafo({
  tono,
  id,
  children,
}: { readonly children: ReactNode; readonly id?: string } & PropsDeParrafo) {
  return (
    <p id={id} className={parrafo({ tono })}>
      {children}
    </p>
  );
}
