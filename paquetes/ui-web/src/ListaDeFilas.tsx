// Una lista de filas (EX-08): las personas de un equipo, las invitaciones, los
// locales. Cada fila dice qué es, sus datos y su situación, y lleva lo que se
// hace con ella. Es una lista de verdad: el lector de pantalla dice cuántas hay.
import { listaDeFilas } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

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
            <span className={s.titulo()}>{f.titulo}</span>
            {(f.detalles ?? []).map((d, i) => (
              <span key={i} className={s.detalle()}>
                {d}
              </span>
            ))}
          </div>
          {f.estado || f.accion ? (
            <div className={s.pie()}>
              {f.estado}
              {f.accion}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
