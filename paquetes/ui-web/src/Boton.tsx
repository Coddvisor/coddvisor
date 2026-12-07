// El botón del catálogo. Una vista lleva un solo botón principal, el ámbar
// (EX-10); lo demás es secundario o enlace. Ocupado, no se toca dos veces, lo
// anuncia (aria-busy) y muestra su ícono de espera sin apagarse (EX-20).
import { boton, type PropsDeBoton } from "@coddvisor/ui-recetas";
import type { ComponentProps, ReactNode } from "react";
import { IconoEspera } from "./Iconos.tsx";

export interface PropsDelBoton
  extends Omit<ComponentProps<"button">, "className" | "style">,
    PropsDeBoton {
  /** Mientras espera una respuesta: queda quieto y lo anuncia. */
  readonly cargando?: boolean | undefined;
  readonly icono?: ReactNode;
}

export function Boton({
  intent,
  ancho,
  cargando = false,
  icono,
  type = "button",
  disabled,
  children,
  ...resto
}: PropsDelBoton) {
  return (
    <button
      {...resto}
      type={type}
      disabled={disabled === true || cargando}
      aria-busy={cargando || undefined}
      className={boton({ intent, ancho })}
    >
      {cargando ? <IconoEspera /> : icono}
      {children}
    </button>
  );
}

export interface PropsDelBotonEnlace
  extends Omit<ComponentProps<"a">, "className" | "style">,
    PropsDeBoton {
  readonly icono?: ReactNode;
}

/** Lo que lleva a otra página con la forma de un botón. Lo envuelve createLink del enrutador. */
export function BotonEnlace({ intent, ancho, icono, children, ...resto }: PropsDelBotonEnlace) {
  return (
    <a {...resto} className={boton({ intent, ancho })}>
      {icono}
      {children}
    </a>
  );
}

/** Un enlace suelto o dentro de una frase: subrayado (EX-18). */
export function Enlace({ children, ...resto }: Omit<ComponentProps<"a">, "className" | "style">) {
  return (
    <a {...resto} className={boton({ intent: "enlace" })}>
      {children}
    </a>
  );
}
