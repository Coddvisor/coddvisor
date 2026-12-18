// Lo que una pantalla deja dicho siempre a la vista: un cuidado («No comparta su DNI», «Nunca pague para
// postular»), algo que falta o algo que ya está. Con ícono y texto (EX-18): cada tono trae su ícono, y nunca
// se lee solo por el color. No es un error: no se anuncia al aparecer, se lee en su lugar.
import { avisoFijo, type PropsDeAvisoFijo } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { IconoAlerta, IconoCorrecto, IconoEscudo } from "./Iconos.tsx";

const ICONOS = { cuidado: IconoEscudo, aviso: IconoAlerta, correcto: IconoCorrecto } as const;

export function AvisoFijo({
  tono = "cuidado",
  children,
}: { readonly children: ReactNode } & PropsDeAvisoFijo) {
  const s = avisoFijo({ tono });
  const Icono = ICONOS[tono];
  return (
    <div role="note" className={s.raiz()}>
      <Icono clase={s.icono()} />
      <div className={s.cuerpo()}>{children}</div>
    </div>
  );
}
