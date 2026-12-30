// Una lista de filas (EX-08): las personas de un equipo, las invitaciones, los
// locales. Cada fila dice qué es, sus datos y su situación, y lleva lo que se
// hace con ella. Es una lista de verdad: el lector de pantalla dice cuántas hay.
//
// Una fila con `href` se toca entera (R12): su título es el enlace, que cubre la fila, y lo que lleva
// encima (una acción) se sigue tocando aparte. El enlace se llama como el título: lo demás de la fila se
// lee después, en su orden.
//
// Con `forma="tarjetas"` (R41) cada fila es su propia tarjeta, con todo en una columna: las de un Tablero.
//
// Con `forma="noticias"` (RF-TAL-63) son las filas de una campana: lo que pasó, con su día a la derecha, y lo que
// falta hacer, con una flecha.
//
// Con `forma="accesos"` (R36) es la lista de lo que hay en otras pantallas, como Mi perfil: va dentro de
// una tarjeta, sin caja propia, y cada fila lleva su ícono y una flecha.
import { listaDeFilas } from "@coddvisor/ui-recetas";
import type { MouseEvent, ReactElement, ReactNode } from "react";
import { IconoIr } from "./Iconos.tsx";
import { EnlaceDeLaPagina } from "./navegacion.tsx";

export interface FilaDeLista {
  /** Lo que distingue a la fila: no se repite en la lista. */
  readonly id: string;
  /** Su nombre: un texto, o el botón o el enlace que la abre. */
  readonly titulo: ReactNode;
  /** Lo que va antes del título, como las iniciales de la persona. Es un adorno: no se anuncia. */
  readonly antes?: ReactNode;
  /** Sus datos, uno por línea, en el texto apagado. */
  readonly detalles?: readonly ReactNode[];
  /** Su situación, en una pastilla. */
  readonly estado?: ReactNode;
  /** Lo que se hace con ella: dos botones como máximo; en una tarjeta de un Tablero, uno por respuesta (R41). */
  readonly accion?: ReactNode;
  /** A dónde lleva la fila, si se toca entera: su título se vuelve el enlace. */
  readonly href?: string | undefined;
  /** La fila que está abierta al lado de la lista: se marca y se anuncia como la actual. */
  readonly elegida?: boolean | undefined;
  /** Al tocar el enlace, antes de navegar. Con preventDefault, quien usa la lista decide qué hacer. */
  readonly alTocar?: ((e: MouseEvent<HTMLAnchorElement>) => void) | undefined;
  /** Una línea al final, a todo el ancho: lo que sigue. */
  readonly nota?: ReactNode;
}

/** Una fila que lleva a otra pantalla: siempre con su destino y su ícono, decorativo. No lleva botones. */
export interface FilaDeAcceso extends Pick<FilaDeLista, "id" | "titulo" | "detalles" | "alTocar"> {
  readonly href: string;
  readonly icono: ReactElement;
}

/** Algo que pasó o que falta hacer: se toca entera. Con `cuando`, dice su día; sin él, lleva la flecha. */
export interface FilaDeNoticia extends Pick<FilaDeLista, "id" | "titulo" | "detalles" | "alTocar"> {
  readonly href: string;
  /** Cuándo pasó, ya escrito, y su instante para quien lo lee con un programa. */
  readonly cuando?: { readonly texto: string; readonly instante: string };
}

export type PropsDeListaDeFilas = {
  /** Cómo se anuncia la lista: el mismo texto que la nombra en la pantalla. */
  readonly nombre: string;
} & (
  | { readonly forma?: "caja" | "tarjetas"; readonly filas: readonly FilaDeLista[] }
  | { readonly forma: "accesos"; readonly filas: readonly FilaDeAcceso[] }
  | { readonly forma: "noticias"; readonly filas: readonly FilaDeNoticia[] }
);

export function ListaDeFilas({ nombre, forma, filas }: PropsDeListaDeFilas) {
  const s = listaDeFilas({ forma });
  return (
    <ul aria-label={nombre} className={s.raiz()}>
      {filas.map(
        (f: FilaDeLista & Pick<FilaDeNoticia, "cuando"> & { readonly icono?: ReactElement }) => (
          <li key={f.id} className={s.fila()}>
            {f.icono ? <span className={s.icono()}>{f.icono}</span> : null}
            <div className={s.cuerpo()}>
              <span className={s.titulo()}>
                {f.antes}
                {f.href ? (
                  <EnlaceDeLaPagina
                    href={f.href}
                    className={s.enlace()}
                    aria-current={f.elegida ? "true" : undefined}
                    onClick={f.alTocar}
                  >
                    {f.titulo}
                  </EnlaceDeLaPagina>
                ) : (
                  f.titulo
                )}
              </span>
              {(f.detalles ?? []).map((d, i) => (
                <span key={i} className={s.detalle()}>
                  {d}
                </span>
              ))}
            </div>
            {f.estado || f.accion ? (
              <div className={s.pie()}>
                {f.estado ? <div className={s.estado()}>{f.estado}</div> : null}
                {f.accion}
              </div>
            ) : null}
            {f.nota ? <p className={s.nota()}>{f.nota}</p> : null}
            {f.cuando ? (
              <time dateTime={f.cuando.instante} className={s.cuando()}>
                {f.cuando.texto}
              </time>
            ) : null}
            {forma === "accesos" || (forma === "noticias" && !f.cuando) ? (
              <IconoIr clase={s.flecha()} />
            ) : null}
          </li>
        ),
      )}
    </ul>
  );
}
