// El ancho de una página (EX-08, EX-17): la ancha, la común, la angosta, la de entrar y, mientras dura la
// ronda R12, la columna de hoy. Va dentro del Marco, bajo el encabezado de portada si lo hay; los márgenes
// cambian en los cortes comunes, como en la maqueta.
//
// Una Pagina dentro de otra no suma nada: manda la de afuera. Así lo que carga, lo que falla y lo que no
// existe se ponen siempre en su Pagina, y se ven igual en una página que ya la tiene y en una que no
// alcanzó a ponerla (R36).
import { type PropsDePagina, pagina } from "@coddvisor/ui-recetas";
import { createContext, type ReactNode, useContext } from "react";

export interface PropsDeLaPagina extends PropsDePagina {
  readonly children: ReactNode;
}

const YaEnUnaPagina = createContext(false);

export function Pagina({ ancho, children }: PropsDeLaPagina) {
  if (useContext(YaEnUnaPagina)) return children;
  return (
    <YaEnUnaPagina.Provider value={true}>
      <div className={pagina({ ancho })}>{children}</div>
    </YaEnUnaPagina.Provider>
  );
}
