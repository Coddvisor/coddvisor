// Lo que una pantalla deja dicho siempre a la vista, como un cuidado: «No
// comparta su DNI», «Nunca pague para postular». Con ícono y texto (EX-18).
// No es un error: no se anuncia al aparecer, se lee en su lugar.
import { avisoFijo } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { IconoEscudo } from "./Iconos.tsx";

export function AvisoFijo({ children }: { readonly children: ReactNode }) {
  const s = avisoFijo();
  return (
    <div role="note" className={s.raiz()}>
      <IconoEscudo clase={s.icono()} />
      <div className={s.cuerpo()}>{children}</div>
    </div>
  );
}
