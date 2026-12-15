// Un menú (EX-08): el de la cuenta en la cabecera, el de la última pestaña del teléfono y el de cada
// fila de una tabla. Es el patrón de divulgación: un botón que dice si está abierto (aria-expanded) y
// qué abre (aria-controls), y una lista de enlaces o botones que se recorre con Tab. Escape la cierra y
// devuelve el foco al botón; elegir algo o tocar fuera también la cierra (EX-18).
//
// Con el atributo popover del navegador, la lista va en la capa de arriba: el navegador la abre con el
// botón (popovertarget) y la cierra con Escape o al tocar fuera. Al abrir se ubica bajo el botón, o
// encima si el botón está en la mitad de abajo de la pantalla, y se cierra si la página se mueve. Un
// navegador anterior a 2023 no conoce popover: ahí la lista se abre dentro de la página, junto a su
// botón, y este programa hace lo que haría el navegador.
import { menu, type PropsDeMenu } from "@coddvisor/ui-recetas";
import { Fragment, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { EnlaceDeLaPagina } from "./navegacion.tsx";

export type ElementoDelMenu =
  | {
      readonly texto: string;
      /** Lleva a otra página. */
      readonly href: string;
      readonly icono?: ReactNode;
    }
  | {
      readonly texto: string;
      /** Hace algo aquí mismo, como salir. */
      readonly alElegir: () => void;
      readonly icono?: ReactNode;
    };

export interface PropsDelMenu extends Pick<PropsDeMenu, "forma"> {
  /**
   * El nombre del botón, solo para quien no lo ve, si el botón no lleva texto: «Su cuenta». Va como texto
   * oculto y no como aria-label, para que lo que se ve en el botón (unas iniciales) no choque con él.
   */
  readonly etiqueta?: string | undefined;
  /** Lo que se ve en el botón: unas iniciales, un ícono, o un ícono y un texto. */
  readonly boton: ReactNode;
  /** Lo que va arriba de la lista, como el nombre de la persona. */
  readonly titulo?: string | undefined;
  /** Los grupos de la lista, con una línea entre uno y otro. */
  readonly grupos: readonly (readonly ElementoDelMenu[])[];
  /** Si el botón es la pestaña de la página donde está la persona (EX-26). */
  readonly marcado?: boolean | undefined;
}

/** Si el navegador conoce el atributo popover. Fuera del navegador (al armar el HTML), se da por sí. */
function conocePopover(): boolean {
  return typeof HTMLElement === "undefined" || Object.hasOwn(HTMLElement.prototype, "popover");
}

export function Menu({ etiqueta, boton, titulo, grupos, forma, marcado }: PropsDelMenu) {
  const [encima] = useState(conocePopover);
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const s = menu({ forma, encima });

  const cerrar = () => {
    if (encima) {
      if (panel.current?.matches(":popover-open")) panel.current.hidePopover();
    } else setAbierto(false);
  };

  // Con popover: el navegador abre y cierra; aquí se ubica la lista y se sigue si está abierta.
  useEffect(() => {
    const p = panel.current;
    const b = botonRef.current;
    if (!encima || !p || !b) return;
    const antes = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open") return;
      // En píxeles enteros: medio píxel deja lo que se toca en 47,99 de alto.
      const r = b.getBoundingClientRect();
      const ancho = document.documentElement.clientWidth;
      p.style.setProperty("right", `${Math.max(0, Math.round(ancho - r.right))}px`);
      if (r.top > window.innerHeight / 2) {
        p.style.setProperty("top", "auto");
        p.style.setProperty(
          "bottom",
          `calc(${Math.round(window.innerHeight - r.top)}px + var(--space-2))`,
        );
      } else {
        p.style.setProperty("bottom", "auto");
        p.style.setProperty("top", `calc(${Math.round(r.bottom)}px + var(--space-2))`);
      }
    };
    const despues = (e: Event) => {
      const abre = (e as ToggleEvent).newState === "open";
      setAbierto(abre);
      // Al cerrar con el foco dentro de la lista, o perdido, vuelve al botón.
      const foco = document.activeElement;
      if (!abre && (foco === null || foco === document.body || p.contains(foco))) b.focus();
    };
    p.addEventListener("beforetoggle", antes);
    p.addEventListener("toggle", despues);
    return () => {
      p.removeEventListener("beforetoggle", antes);
      p.removeEventListener("toggle", despues);
    };
  }, [encima]);

  // Abierta, se cierra si la página se mueve (con popover), o con Escape y al tocar fuera (sin popover).
  useEffect(() => {
    if (!abierto) return;
    if (encima) {
      const alMoverse = () => {
        if (panel.current?.matches(":popover-open")) panel.current.hidePopover();
      };
      window.addEventListener("scroll", alMoverse, { passive: true, capture: true });
      return () => window.removeEventListener("scroll", alMoverse, { capture: true });
    }
    const alTocarFuera = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAbierto(false);
    };
    const alEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      botonRef.current?.focus();
    };
    document.addEventListener("pointerdown", alTocarFuera);
    document.addEventListener("keydown", alEscape);
    return () => {
      document.removeEventListener("pointerdown", alTocarFuera);
      document.removeEventListener("keydown", alEscape);
    };
  }, [abierto, encima]);

  return (
    <div ref={raiz} className={s.raiz()}>
      <button
        ref={botonRef}
        type="button"
        className={s.boton()}
        aria-expanded={abierto}
        aria-controls={id}
        aria-current={marcado ? "page" : undefined}
        popoverTarget={encima ? id : undefined}
        onClick={encima ? undefined : () => setAbierto((a) => !a)}
      >
        {etiqueta ? <span className={s.oculto()}>{etiqueta}</span> : null}
        {boton}
      </button>
      <div
        ref={panel}
        id={id}
        popover={encima ? "auto" : undefined}
        data-abierto={!encima && abierto ? "" : undefined}
        className={s.panel()}
      >
        {titulo ? <p className={s.titulo()}>{titulo}</p> : null}
        {grupos.map((grupo, i) => (
          <Fragment key={grupo.map((e) => e.texto).join("|")}>
            {i > 0 ? <hr className={s.separador()} /> : null}
            <ul className={s.lista()}>
              {grupo.map((e) => (
                <li key={e.texto}>
                  {"href" in e ? (
                    <EnlaceDeLaPagina href={e.href} className={s.elemento()} onClick={cerrar}>
                      {e.icono}
                      {e.texto}
                    </EnlaceDeLaPagina>
                  ) : (
                    <button
                      type="button"
                      className={s.elemento()}
                      onClick={() => {
                        cerrar();
                        e.alElegir();
                      }}
                    >
                      {e.icono}
                      {e.texto}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
