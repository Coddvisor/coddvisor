// El botón del catálogo. Una vista lleva un solo botón principal, el ámbar
// (EX-10); lo demás es secundario, discreto o enlace. Ocupado, no se toca dos veces, lo
// anuncia (aria-busy) y muestra su ícono de espera sin apagarse (EX-20). No
// lleva disabled mientras trabaja: apagado soltaría el foco, y quien usa
// teclado volvería al principio de la página (WCAG 2.4.3).
import { boton, botonEnEspera, enlaceEnFrase, type PropsDeBoton } from "@coddvisor/ui-recetas";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { IconoEspera } from "./Iconos.tsx";

/**
 * La forma del botón y su ícono. El discreto no lleva relleno ni subrayado: se reconoce por su ícono, así
 * que sin él no compila (EX-18, R36), y mide siempre lo de su palabra. En los demás, el ícono es opcional.
 */
type FormaDelBoton =
  | { readonly intent: "discreto"; readonly icono: ReactElement; readonly ancho?: "propio" }
  | {
      readonly intent?: Exclude<PropsDeBoton["intent"], "discreto">;
      readonly icono?: ReactNode;
      readonly ancho?: PropsDeBoton["ancho"];
    };

export type PropsDelBoton = Omit<ComponentProps<"button">, "className" | "style"> &
  FormaDelBoton & {
    /** Mientras espera una respuesta: queda quieto y lo anuncia. */
    readonly cargando?: boolean | undefined;
    /**
     * Lo que se lee en su lugar mientras todavía no se puede tocar: «Puede pedir otro en 0:42». Conserva su
     * sitio y su foco. Cambia cada segundo sin anunciarse: quien usa un lector lo oye al pasar por él.
     */
    readonly espera?: string | undefined;
  };

export function Boton({
  intent,
  ancho,
  cargando = false,
  espera,
  icono,
  type = "button",
  disabled,
  onClick,
  children,
  ...resto
}: PropsDelBoton) {
  return (
    <button
      {...resto}
      type={type}
      // Trabajando manda cargando, aunque la pantalla además lo pida apagado.
      disabled={!cargando && espera === undefined && disabled === true}
      aria-disabled={cargando || espera !== undefined || undefined}
      aria-busy={cargando || undefined}
      // Frenar el clic frena también el envío del formulario, con Enter incluido.
      onClick={(e) => {
        if (cargando || espera !== undefined) return e.preventDefault();
        onClick?.(e);
      }}
      className={espera === undefined ? boton({ intent, ancho }) : botonEnEspera({ ancho })}
    >
      {cargando ? <IconoEspera /> : espera === undefined ? icono : null}
      {espera ?? children}
    </button>
  );
}

export type PropsDelBotonEnlace = Omit<ComponentProps<"a">, "className" | "style"> & FormaDelBoton;

/** Lo que lleva a otra página con la forma de un botón. Lo envuelve createLink del enrutador. */
export function BotonEnlace({ intent, ancho, icono, children, ...resto }: PropsDelBotonEnlace) {
  return (
    <a {...resto} className={boton({ intent, ancho })}>
      {icono}
      {children}
    </a>
  );
}

/**
 * Un enlace dentro de una frase, o suelto y sin ícono: subrayado, porque nada más dice que se toca (EX-18).
 * Lo que va suelto con su ícono y su palabra es el botón discreto.
 */
export function Enlace({ children, ...resto }: Omit<ComponentProps<"a">, "className" | "style">) {
  return (
    <a {...resto} className={boton({ intent: "enlace" })}>
      {children}
    </a>
  );
}

/** Un enlace dentro de una frase, del tamaño de su frase: «use el libro de reclamaciones». */
export function EnlaceEnFrase({
  children,
  ...resto
}: Omit<ComponentProps<"a">, "className" | "style">) {
  return (
    <a {...resto} className={enlaceEnFrase()}>
      {children}
    </a>
  );
}
