// El lema de una tarjeta: la franja de la marca en pequeño, que solo decora, y una frase corta en rótulo.
import { lema, rotulo } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export function Lema({ children }: { readonly children: ReactNode }) {
  const s = lema();
  const papeles = [s.papel1, s.papel2, s.papel3, s.papel4, s.papel5, s.papel6, s.papel7];
  return (
    <div className={s.raiz()}>
      <span aria-hidden="true" className={s.franja()}>
        {papeles.map((papel) => (
          <span key={papel()} className={papel()} />
        ))}
      </span>
      <p className={rotulo()}>{children}</p>
    </div>
  );
}
