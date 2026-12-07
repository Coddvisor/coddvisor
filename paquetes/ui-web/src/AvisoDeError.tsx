// Un error dice qué pasó y qué hacer (EX-04), con ícono y texto, nunca solo
// con el color (EX-18). Se anuncia solo al aparecer.
import { avisoDeError } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { IconoAlerta } from "./Iconos.tsx";

export function AvisoDeError({ children }: { readonly children: ReactNode }) {
  const s = avisoDeError();
  return (
    <div role="alert" className={s.raiz()}>
      <IconoAlerta clase={s.icono()} />
      <div className={s.cuerpo()}>{children}</div>
    </div>
  );
}
