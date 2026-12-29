// Lo que falta hacer (EX-15, R51): cada fila lleva su ícono, qué pasa, hasta cuándo y un solo botón. Es una lista de
// verdad: el lector de pantalla dice cuántas hay. Varias filas pueden decir «Revisar»: con el nombre del botón lee
// además el título y los datos de la suya.
import { listaDeTareas } from "@coddvisor/ui-recetas";
import { cloneElement, type ReactElement, type ReactNode, useId } from "react";

/** Algo por hacer. */
export interface TareaPorHacer {
  /** Lo que distingue a la fila: no se repite en la lista. */
  readonly id: string;
  /** Qué pasa. */
  readonly titulo: ReactNode;
  /** Dónde y hasta cuándo, uno por línea, en el texto apagado. */
  readonly detalles?: readonly ReactNode[];
  /** Decorativo. */
  readonly icono: ReactElement;
  /** El único botón de la fila: un verbo. */
  readonly accion: ReactElement<{ readonly "aria-describedby"?: string }>;
  /** Tiene plazo o frena algo: su ícono va en el color de aviso. Lo que apura lo dice también el texto. */
  readonly apura?: boolean;
}

export interface PropsDeListaDeTareas {
  /** Cómo se anuncia la lista: el mismo texto que la nombra en la pantalla. */
  readonly nombre: string;
  readonly tareas: readonly TareaPorHacer[];
}

export function ListaDeTareas({ nombre, tareas }: PropsDeListaDeTareas) {
  const base = useId();
  const s = listaDeTareas();
  return (
    <ul aria-label={nombre} className={s.raiz()}>
      {tareas.map((t) => (
        <li key={t.id} className={s.fila()}>
          <span className={s.icono({ apura: t.apura })}>{t.icono}</span>
          <div id={`${base}-${t.id}`} className={s.cuerpo()}>
            <span className={s.titulo()}>{t.titulo}</span>
            {(t.detalles ?? []).map((d, i) => (
              <span key={i} className={s.detalle()}>
                {d}
              </span>
            ))}
          </div>
          <div className={s.pie()}>
            {cloneElement(t.accion, { "aria-describedby": `${base}-${t.id}` })}
          </div>
        </li>
      ))}
    </ul>
  );
}
