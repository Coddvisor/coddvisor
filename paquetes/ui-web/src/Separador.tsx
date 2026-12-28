// La línea entre dos caminos para lo mismo, con su palabra en el medio: «o con su correo». Las líneas solo
// decoran; lo que se lee es la palabra.
import { separador } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export function Separador({ children }: { readonly children: ReactNode }) {
  const s = separador();
  return (
    <div className={s.raiz()}>
      <span aria-hidden="true" className={s.linea()} />
      <span>{children}</span>
      <span aria-hidden="true" className={s.linea()} />
    </div>
  );
}
