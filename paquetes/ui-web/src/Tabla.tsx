// Una tabla (EX-08, EX-18): la primera columna nombra cada fila y queda fija; las columnas secundarias se
// esconden en el teléfono. Si aun así no cabe, se desliza dentro de su caja, que se alcanza con Tab.
import { tabla } from "@coddvisor/ui-recetas";
import { Fragment, type ReactNode } from "react";

export interface ColumnaDeTabla {
  readonly clave: string;
  readonly titulo: string;
  /** Se esconde por debajo de 760 px. */
  readonly secundaria?: boolean;
  /** La columna de los botones de la fila: angosta, y su título solo lo oye quien no la ve. */
  readonly accion?: boolean;
}

export interface FilaDeTabla {
  readonly id: string;
  readonly celdas: Readonly<Record<string, ReactNode>>;
  /** Una aclaración de la fila, a todo el ancho debajo de ella. */
  readonly nota?: ReactNode;
}

export interface PropsDeLaTabla {
  /** El nombre de la tabla, para quien no la ve. */
  readonly nombre: string;
  readonly columnas: readonly ColumnaDeTabla[];
  readonly filas: readonly FilaDeTabla[];
}

export function Tabla({ nombre, columnas, filas }: PropsDeLaTabla) {
  const de = (c: ColumnaDeTabla, i: number) =>
    tabla({ primera: i === 0, secundaria: c.secundaria, accion: c.accion });
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: lo que se desliza se alcanza con el teclado (axe).
    <section aria-label={nombre} tabIndex={0} className={tabla().caja()}>
      <table aria-label={nombre} className={tabla().tabla()}>
        <thead>
          <tr className={tabla().fila()}>
            {columnas.map((c, i) => (
              <th key={c.clave} scope="col" className={de(c, i).titulo()}>
                {c.accion ? <span className={tabla().oculto()}>{c.titulo}</span> : c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <Fragment key={f.id}>
              <tr className={f.nota ? undefined : tabla().fila()}>
                {columnas.map((c, i) =>
                  i === 0 ? (
                    <th key={c.clave} scope="row" className={de(c, i).celda()}>
                      {f.celdas[c.clave]}
                    </th>
                  ) : (
                    <td key={c.clave} className={de(c, i).celda()}>
                      {f.celdas[c.clave]}
                    </td>
                  ),
                )}
              </tr>
              {f.nota ? (
                <tr className={tabla().fila()}>
                  <td colSpan={columnas.length} className={tabla().nota()}>
                    {f.nota}
                  </td>
                </tr>
              ) : null}
            </Fragment>
          ))}
        </tbody>
      </table>
    </section>
  );
}
