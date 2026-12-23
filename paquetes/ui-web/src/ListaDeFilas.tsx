// Una lista de filas (EX-08): las personas de un equipo, las invitaciones, los
// locales. Cada fila dice qué es, sus datos y su situación, y lleva lo que se
// hace con ella. Es una lista de verdad: el lector de pantalla dice cuántas hay.
//
// Una fila con `href` se toca entera (R12): su título es el enlace, que cubre la fila, y lo que lleva
// encima (una acción) se sigue tocando aparte. El enlace se llama como el título: lo demás de la fila se
// lee después, en su orden.
import { listaDeFilas } from "@coddvisor/ui-recetas";
import type { MouseEvent, ReactNode } from "react";
import { EnlaceDeLaPagina } from "./navegacion.tsx";

export interface FilaDeLista {
  /** Lo que distingue a la fila: no se repite en la lista. */
  readonly id: string;
  /** Su nombre: un texto, o el botón o el enlace que la abre. */
  readonly titulo: ReactNode;
  /** Sus datos, uno por línea, en el texto apagado. */
  readonly detalles?: readonly ReactNode[];
  /** Su situación, en una pastilla. */
  readonly estado?: ReactNode;
  /** Lo que se hace con ella: dos botones como máximo. */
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

export function ListaDeFilas({
  nombre,
  filas,
}: {
  /** Cómo se anuncia la lista: el mismo texto que la nombra en la pantalla. */
  readonly nombre: string;
  readonly filas: readonly FilaDeLista[];
}) {
  const s = listaDeFilas();
  return (
    <ul aria-label={nombre} className={s.raiz()}>
      {filas.map((f) => (
        <li key={f.id} className={s.fila()}>
          <div className={s.cuerpo()}>
            <span className={s.titulo()}>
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
        </li>
      ))}
    </ul>
  );
}
