// Un error dice qué pasó y qué hacer (EX-04), con ícono y texto, nunca solo
// con el color (EX-18). Se anuncia solo al aparecer.
import { avisoDeError } from "@coddvisor/ui-recetas";
import { type ReactNode, useEffect, useRef } from "react";
import { IconoAlerta } from "./Iconos.tsx";

export function AvisoDeError({ children }: { readonly children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // Dentro de un diálogo o un panel puede aparecer fuera de lo que se ve, o detrás del pie: se lleva a la vista.
  useEffect(() => {
    const aviso = ref.current;
    if (aviso?.closest("dialog")) aviso.scrollIntoView({ block: "center" });
  }, []);
  const s = avisoDeError();
  return (
    <div ref={ref} role="alert" className={s.raiz()}>
      <IconoAlerta clase={s.icono()} />
      <div className={s.cuerpo()}>{children}</div>
    </div>
  );
}
