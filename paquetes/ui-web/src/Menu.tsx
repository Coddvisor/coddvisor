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
//
// El botón y su panel son dos piezas (BotonDelMenu y PanelDelMenu) unidas por useMenu. Casi siempre van
// juntas, con Menu. El Marco las separa: el botón va en la cabecera oscura y el panel justo después, para
// que tome los colores de la página y no los de la cabecera (RF-TAL-59).
import { menu, type PropsDeMenu } from "@coddvisor/ui-recetas";
import {
  type FocusEvent,
  Fragment,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EnlaceDeLaPagina, esClicSimple } from "./navegacion.tsx";

export type ElementoDelMenu =
  | {
      readonly texto: string;
      /** Lleva a otra página. */
      readonly href: string;
      /** La fila de la página donde está la persona (EX-26). */
      readonly actual?: boolean | undefined;
      /** Al tocarlo para ir ahí, antes de navegar; no con Ctrl, que abre otra pestaña. */
      readonly alTocar?: (() => void) | undefined;
      readonly icono?: ReactNode;
      /** En la computadora no sale: ahí es una pestaña de la cabecera, y nada va dos veces (EX-22). */
      readonly soloEnElCelular?: boolean | undefined;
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

/** La lista bajo su botón, o encima si el botón está en la mitad de abajo de la pantalla. */
function ubicar(p: HTMLElement, b: HTMLElement) {
  // En píxeles enteros: medio píxel deja lo que se toca en 47,99 de alto.
  const r = b.getBoundingClientRect();
  const ancho = document.documentElement.clientWidth;
  p.style.setProperty("left", "auto");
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
}

/** Si alguna caja de arriba corta lo que se sale de ella, como la de una tabla que se desliza. */
function enCajaQueRecorta(e: HTMLElement): boolean {
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(p);
    if (overflowX !== "visible" || overflowY !== "visible") return true;
  }
  return false;
}

/** Si el navegador conoce el atributo popover. Fuera del navegador (al armar el HTML), se da por sí. */
function conocePopover(): boolean {
  return typeof HTMLElement === "undefined" || Object.hasOwn(HTMLElement.prototype, "popover");
}

/** Lo que une al botón con su panel, estén juntos o no. */
export interface ControlDelMenu {
  readonly id: string;
  readonly abierto: boolean;
  /** Si el panel va en la capa de arriba del navegador (popover). */
  readonly encima: boolean;
  readonly boton: RefObject<HTMLButtonElement | null>;
  readonly ponerPanel: (e: HTMLDivElement | null) => void;
  readonly cerrar: () => void;
  readonly alternar: () => void;
  readonly alPerderElFoco: (e: FocusEvent) => void;
}

/** Un menú: su botón y su panel. `separado` si el panel no va junto al botón: sin popover, va fijo en la pantalla. */
export function useMenu({
  separado = false,
}: {
  readonly separado?: boolean;
} = {}): ControlDelMenu {
  const [encima] = useState(conocePopover);
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);
  // Con estado y no con una referencia: el panel puede llegar después, cuando se sabe quién entró.
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const ponerPanel = useCallback((e: HTMLDivElement | null) => {
    setPanel(e);
    // Sin panel (salió de la cuenta en otra pestaña) no queda abierto para quien entre después.
    if (e === null) setAbierto(false);
  }, []);

  const cerrar = () => {
    if (encima) {
      if (panel?.matches(":popover-open")) panel.hidePopover();
    } else setAbierto(false);
  };

  // Con popover: el navegador abre y cierra; aquí se ubica la lista y se sigue si está abierta.
  useEffect(() => {
    if (!encima || !panel) return;
    const antes = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open" || !boton.current) return;
      ubicar(panel, boton.current);
    };
    const despues = (e: Event) => {
      const abre = (e as ToggleEvent).newState === "open";
      setAbierto(abre);
      // Al cerrar con el foco dentro de la lista, o perdido, vuelve al botón.
      const foco = document.activeElement;
      if (!abre && (foco === null || foco === document.body || panel.contains(foco)))
        boton.current?.focus();
    };
    panel.addEventListener("beforetoggle", antes);
    panel.addEventListener("toggle", despues);
    return () => {
      panel.removeEventListener("beforetoggle", antes);
      panel.removeEventListener("toggle", despues);
    };
  }, [encima, panel]);

  // Abierta, se cierra si la página se mueve (con popover), o con Escape y al tocar fuera (sin popover).
  useEffect(() => {
    if (!abierto || !panel) return;
    if (encima) {
      const alMoverse = () => {
        if (panel.matches(":popover-open")) panel.hidePopover();
      };
      window.addEventListener("scroll", alMoverse, { passive: true, capture: true });
      return () => window.removeEventListener("scroll", alMoverse, { capture: true });
    }
    // Lejos de su botón, o en una caja que la recortaría (una tabla), va fija en la pantalla y sigue su botón.
    const b = boton.current;
    const fija = b !== null && (separado || enCajaQueRecorta(b));
    if (fija) {
      panel.style.setProperty("position", "fixed");
      ubicar(panel, b);
    }
    const alMoverse = () => setAbierto(false);
    const alTocarFuera = (e: PointerEvent) => {
      const donde = e.target as Node;
      if (!b?.contains(donde) && !panel.contains(donde)) setAbierto(false);
    };
    const alEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      b?.focus();
    };
    document.addEventListener("pointerdown", alTocarFuera);
    document.addEventListener("keydown", alEscape);
    if (fija) window.addEventListener("scroll", alMoverse, { passive: true, capture: true });
    return () => {
      window.removeEventListener("scroll", alMoverse, { capture: true });
      document.removeEventListener("pointerdown", alTocarFuera);
      document.removeEventListener("keydown", alEscape);
    };
  }, [abierto, encima, panel, separado]);

  return {
    id,
    abierto,
    encima,
    boton,
    ponerPanel,
    cerrar,
    alternar: () => setAbierto((a) => !a),
    alPerderElFoco: (e) => {
      // Con Tab se puede salir de la lista: abierta, taparía la fila siguiente (EX-18). Un instante
      // después, cuando el foco ya llegó, para que el navegador no lo devuelva al botón.
      const destino = e.relatedTarget;
      if (destino && !boton.current?.contains(destino) && !panel?.contains(destino))
        setTimeout(cerrar, 0);
    },
  };
}

/** El botón que abre el menú. */
export function BotonDelMenu({
  control: c,
  etiqueta,
  boton,
  forma,
  marcado,
}: Pick<PropsDelMenu, "etiqueta" | "boton" | "forma" | "marcado"> & {
  readonly control: ControlDelMenu;
}) {
  const s = menu({ forma, encima: c.encima });
  return (
    <button
      ref={c.boton}
      type="button"
      className={s.boton()}
      aria-expanded={c.abierto}
      aria-controls={c.id}
      aria-current={marcado ? "page" : undefined}
      popoverTarget={c.encima ? c.id : undefined}
      onClick={c.encima ? undefined : c.alternar}
      onBlur={c.alPerderElFoco}
    >
      {etiqueta ? <span className={s.oculto()}>{etiqueta}</span> : null}
      {boton}
    </button>
  );
}

/** El panel del menú: el título y los grupos de su lista. */
export function PanelDelMenu({
  control: c,
  titulo,
  grupos,
  forma,
  region,
}: Pick<PropsDelMenu, "titulo" | "grupos" | "forma"> & {
  readonly control: ControlDelMenu;
  /** Su nombre como región de la página, si va fuera de la región de su botón. */
  readonly region?: string | undefined;
}) {
  const s = menu({ forma, encima: c.encima });
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: no se toca; solo oye que el foco se fue.
    <div
      ref={c.ponerPanel}
      id={c.id}
      {...(region ? { role: "region", "aria-label": region } : {})}
      popover={c.encima ? "auto" : undefined}
      data-abierto={!c.encima && c.abierto ? "" : undefined}
      className={s.panel()}
      onBlur={c.alPerderElFoco}
    >
      {titulo ? <p className={s.titulo()}>{titulo}</p> : null}
      {grupos.map((grupo, i) => (
        <Fragment key={grupo.map((e) => e.texto).join("|")}>
          {i > 0 ? <hr className={s.separador()} /> : null}
          <ul className={s.lista()}>
            {grupo.map((e) => (
              <li
                key={e.texto}
                className={"href" in e && e.soloEnElCelular ? s.sitioDelCelular() : s.sitio()}
              >
                {"href" in e ? (
                  <EnlaceDeLaPagina
                    href={e.href}
                    aria-current={e.actual ? "true" : undefined}
                    className={s.elemento()}
                    onClick={(clic) => {
                      if (esClicSimple(clic)) e.alTocar?.();
                      c.cerrar();
                    }}
                  >
                    {e.icono}
                    {e.texto}
                  </EnlaceDeLaPagina>
                ) : (
                  <button
                    type="button"
                    className={s.elemento()}
                    onClick={() => {
                      c.cerrar();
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
  );
}

export function Menu({ etiqueta, boton, titulo, grupos, forma, marcado }: PropsDelMenu) {
  const control = useMenu();
  return (
    <div className={menu({ forma, encima: control.encima }).raiz()}>
      <BotonDelMenu
        control={control}
        etiqueta={etiqueta}
        boton={boton}
        forma={forma}
        marcado={marcado}
      />
      <PanelDelMenu control={control} titulo={titulo} grupos={grupos} forma={forma} />
    </div>
  );
}
