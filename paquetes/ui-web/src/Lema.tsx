// El lema de una tarjeta: la franja de la marca en pequeño, que solo decora, y una frase corta en rótulo.
import { lema, rotulo } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { Papeles } from "./Papeles.tsx";

export function Lema({ children }: { readonly children: ReactNode }) {
  const s = lema();
  return (
    <div className={s.raiz()}>
      <span aria-hidden="true" className={s.franja()}>
        <Papeles />
      </span>
      <p className={rotulo()}>{children}</p>
    </div>
  );
}
