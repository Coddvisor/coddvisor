// La lista y el detalle lado a lado (EX-08, R12 decisión 8): desde la computadora, la lista a la izquierda
// y lo elegido a la derecha, sin perder la lista ni lo que se cargó con «Ver más». Nada va elegido de
// entrada: el lado del detalle dice qué hacer. En el teléfono no hay lado: se ve la lista o, si hay algo
// elegido, solo el detalle.
//
// Lo elegido lo decide quien usa la lista, como una ruta hija de la lista o un dato de la dirección: aquí
// solo llega hecho (detalle) o null. useLadoALado dice si la pantalla tiene ancho para los dos, con el
// corte común de la computadora (--breakpoint-desktop), para que la lista sepa si tocar una cosa la abre
// al lado o en su página.
import { listaYDetalle } from "@coddvisor/ui-recetas";
import { type ReactNode, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { Parrafo } from "./Texto.tsx";
import { Vacio } from "./Vacio.tsx";

export interface ElementoDeLaLista {
  /** Lo que distingue al elemento en la lista, como su id. */
  readonly clave: string;
  readonly nodo: ReactNode;
}

export interface PropsDeListaYDetalle {
  /** Cómo se llama la lista, para el lector de pantalla. */
  readonly nombreDeLaLista: string;
  readonly elementos?: readonly ElementoDeLaLista[];
  /** En vez de los elementos, una lista ya armada con su nombre, como ListaDeFilas. */
  readonly lista?: ReactNode;
  /** Lo que va si la lista no tiene nada: una pantalla vacía. */
  readonly vacio?: ReactNode;
  /** Lo que va al pie de la lista: «Ver más», un error al cargar más. */
  readonly pie?: ReactNode;
  /** Cómo se llama el lado del detalle: «El aviso elegido». */
  readonly nombreDelDetalle: string;
  /** Lo elegido, ya armado, o null si no hay nada elegido. */
  readonly detalle: ReactNode | null;
  /** Qué está elegido: al cambiar, el lado del detalle, que se desplaza aparte, vuelve arriba. */
  readonly claveDelDetalle?: string | undefined;
  /** El detalle son varias piezas sueltas y no lleva barra al pie: van separadas y con aire abajo. */
  readonly detalleEnPiezas?: boolean;
  /**
   * Sin nada elegido, la lista toma todo el ancho, como una tabla, y qué hacer va en una línea debajo.
   */
  readonly listaAncha?: boolean;
  /** Lo que dice el lado del detalle mientras no hay nada elegido. */
  readonly sinElegir: string;
  /** Un ícono del catálogo para el lado sin elegir; decorativo. */
  readonly iconoSinElegir?: ReactNode;
}

export function ListaYDetalle({
  nombreDeLaLista,
  elementos = [],
  lista,
  vacio,
  pie,
  nombreDelDetalle,
  detalle,
  claveDelDetalle,
  detalleEnPiezas,
  sinElegir,
  iconoSinElegir,
  listaAncha = false,
}: PropsDeListaYDetalle) {
  const s = listaYDetalle({
    elegido: detalle !== null,
    enPiezas: detalleEnPiezas,
    anchaSinElegir: listaAncha,
  });
  const lado = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (claveDelDetalle !== undefined && lado.current) lado.current.scrollTop = 0;
  }, [claveDelDetalle]);
  return (
    <div className={s.raiz()}>
      <div className={s.lista()}>
        {lista ? (
          lista
        ) : elementos.length === 0 && vacio ? (
          vacio
        ) : (
          <ul className={s.elementos()} aria-label={nombreDeLaLista}>
            {elementos.map((e) => (
              <li key={e.clave}>{e.nodo}</li>
            ))}
          </ul>
        )}
        {pie}
      </div>
      <aside ref={lado} className={s.detalle()} aria-label={nombreDelDetalle}>
        {detalle ??
          (listaAncha ? (
            <Parrafo tono="suave">{sinElegir}</Parrafo>
          ) : (
            <Vacio titulo={sinElegir} icono={iconoSinElegir} />
          ))}
      </aside>
    </div>
  );
}

/** El corte desde el que la lista y el detalle van lado a lado: el de la computadora, de las medidas. */
function consultaDelLado(): MediaQueryList | null {
  if (typeof window === "undefined") return null;
  const corte = getComputedStyle(document.documentElement)
    .getPropertyValue("--breakpoint-desktop")
    .trim();
  return corte ? window.matchMedia(`(min-width: ${corte})`) : null;
}

function suscribir(avisar: () => void): () => void {
  const consulta = consultaDelLado();
  consulta?.addEventListener("change", avisar);
  return () => consulta?.removeEventListener("change", avisar);
}

/**
 * Lo mismo que useLadoALado, fuera de un componente: para el cargador de una ruta, que no pide la lista si
 * no se va a ver (R12, decisión 8).
 */
export function hayLadoALado(): boolean {
  return consultaDelLado()?.matches ?? false;
}

/** Si la pantalla tiene ancho para la lista y el detalle lado a lado. En el servidor, no. */
export function useLadoALado(): boolean {
  return useSyncExternalStore(suscribir, hayLadoALado, () => false);
}
