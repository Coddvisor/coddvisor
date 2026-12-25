// Una tabla (EX-08, EX-18): la primera columna nombra cada fila y queda fija; las columnas secundarias se
// esconden en el teléfono. Si aun así no cabe, se desliza dentro de su caja, que se alcanza con Tab.
// La nota de una fila va en su propio renglón, unida al nombre de su fila (headers): quien no ve la
// tabla la oye con ese nombre, no bajo todas las columnas.
import { celdaConDetalle, tabla } from "@coddvisor/ui-recetas";
import { Fragment, type ReactNode, useId } from "react";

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

/**
 * Una celda de dos renglones: el dato (un enlace, una cifra) y, debajo, lo que lo explica. `enElTelefono` es lo
 * que en la tabla ancha va en una columna secundaria: ahí la columna no se ve, y esto sí.
 */
export function CeldaConDetalle({
  children,
  detalles = [],
  enElTelefono,
}: {
  readonly children: ReactNode;
  readonly detalles?: readonly string[];
  readonly enElTelefono?: ReactNode;
}) {
  const s = celdaConDetalle();
  return (
    <div className={s.raiz()}>
      <div className={s.dato()}>{children}</div>
      {detalles.map((d) => (
        <span key={d} className={s.detalle()}>
          {d}
        </span>
      ))}
      {enElTelefono ? <div className={s.telefono()}>{enElTelefono}</div> : null}
    </div>
  );
}

export function Tabla({ nombre, columnas, filas }: PropsDeLaTabla) {
  const base = useId();
  const nombreDe = (f: FilaDeTabla) => `${base}-${f.id}`;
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
                    <th key={c.clave} scope="row" id={nombreDe(f)} className={de(c, i).celda()}>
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
                  <td colSpan={columnas.length} headers={nombreDe(f)} className={tabla().nota()}>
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
