// El ancho de una página (EX-08, EX-17): la ancha, la angosta, la de entrar y, mientras dura la ronda
// R12, la columna de hoy. Va dentro del Marco, bajo el encabezado de portada si lo hay; los márgenes
// cambian en los cortes comunes, como en la maqueta.
import { type PropsDePagina, pagina } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface PropsDeLaPagina extends PropsDePagina {
  readonly children: ReactNode;
}

export function Pagina({ ancho, children }: PropsDeLaPagina) {
  return <div className={pagina({ ancho })}>{children}</div>;
}
