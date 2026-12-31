// Una tabla (EX-08, EX-18): la primera columna nombra cada fila y queda fija; las columnas secundarias se
// esconden en el teléfono. Si aun así no cabe, se desliza dentro de su caja, que se alcanza con Tab.
// La nota de una fila va en su propio renglón, unida al nombre de su fila (headers): quien no ve la
// tabla la oye con ese nombre, no bajo todas las columnas.
import { celdaConDetalle, tabla } from "@coddvisor/ui-recetas";
import { Fragment, type MouseEvent, type ReactNode, useEffect, useId, useRef } from "react";
import { IconoIr } from "./Iconos.tsx";
import { EnlaceDeLaPagina } from "./navegacion.tsx";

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
  /** Con filasEnAngosto: a dónde lleva la fila, que se toca entera; su primera celda es el enlace. */
  readonly href?: string | undefined;
  /** La fila que está abierta al lado: se marca y se anuncia como la actual. */
  readonly elegida?: boolean | undefined;
  /** Al tocar el enlace, antes de navegar. */
  readonly alTocar?: ((e: MouseEvent<HTMLAnchorElement>) => void) | undefined;
  /** Lo que acompaña al nombre de la fila, debajo de él y fuera del enlace. */
  readonly detalles?: readonly string[] | undefined;
}

export interface PropsDeLaTabla {
  /** El nombre de la tabla, para quien no la ve. */
  readonly nombre: string;
  readonly columnas: readonly ColumnaDeTabla[];
  readonly filas: readonly FilaDeTabla[];
  /**
   * En una caja angosta pasa a filas, una debajo de otra, en vez de deslizarse (EX-29). Manda el ancho de
   * la caja: la misma tabla junto a una ficha abierta va en filas.
   */
  readonly filasEnAngosto?: boolean;
  /** Corta y dentro de una tarjeta: sin caja propia, con las respuestas al centro. Entra entera en el teléfono; si la letra es tan grande que no cabe, va en filas. */
  readonly enTarjeta?: boolean;
  /**
   * Lleva el foco a esa fila: la primera de las que llegaron con «Ver más», o la que se acaba de cambiar (EX-29). Va a su
   * enlace o su botón y, si no tiene, a su nombre. Cada objeto nuevo lo lleva otra vez.
   */
  readonly enfocada?: { readonly id: string } | null | undefined;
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
  /** Sin dato, solo lo que lo explica: lo suave que en el teléfono baja de una columna secundaria. */
  readonly children?: ReactNode;
  readonly detalles?: readonly ReactNode[];
  readonly enElTelefono?: ReactNode;
}) {
  const s = celdaConDetalle();
  return (
    <div className={s.raiz()}>
      {children === undefined ? null : <div className={s.dato()}>{children}</div>}
      {detalles.map((d, i) => (
        // La llave es su lugar: los renglones no se mueven.
        <span key={i} className={s.detalle()}>
          {d}
        </span>
      ))}
      {enElTelefono ? <div className={s.telefono()}>{enElTelefono}</div> : null}
    </div>
  );
}

export function Tabla({
  nombre,
  columnas,
  filas,
  filasEnAngosto = false,
  enTarjeta = false,
  enfocada,
}: PropsDeLaTabla) {
  const base = useId();
  const nombreDe = (f: FilaDeTabla) => `${base}-${f.id}`;
  const suNombre = useRef<HTMLTableCellElement>(null);
  useEffect(() => {
    if (enfocada)
      (suNombre.current?.querySelector<HTMLElement>("a, button") ?? suNombre.current)?.focus();
  }, [enfocada]);
  const enAngosto = filasEnAngosto ? "filas" : "deslizar";
  const s = tabla({ enAngosto, enTarjeta });
  const de = (c: ColumnaDeTabla, i: number) =>
    tabla({ primera: i === 0, secundaria: c.secundaria, accion: c.accion, enAngosto, enTarjeta });
  // Las dos que pueden ir en filas: ahí cada dato lleva delante el título de su columna.
  const puedeIrEnFilas = filasEnAngosto || enTarjeta;
  // En filas, las cajas dejan de ser de tabla y algunos navegadores pierden con eso lo que son: se les dice.
  const papel = (p: string) => (puedeIrEnFilas ? p : undefined);
  const nombreDeLaFila = (f: FilaDeTabla, c: ColumnaDeTabla) => (
    <>
      {f.href ? (
        <EnlaceDeLaPagina
          href={f.href}
          className={s.enlace()}
          aria-current={f.elegida ? "true" : undefined}
          onClick={f.alTocar}
        >
          {f.celdas[c.clave]}
          <IconoIr clase={s.flecha()} />
        </EnlaceDeLaPagina>
      ) : (
        f.celdas[c.clave]
      )}
      {(f.detalles ?? []).map((d) => (
        <span key={d} className={s.detalle()}>
          {d}
        </span>
      ))}
    </>
  );
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: lo que se desliza se alcanza con el teclado (axe).
    <section aria-label={nombre} tabIndex={0} className={s.caja()}>
      <table aria-label={nombre} role={papel("table")} className={s.tabla()}>
        <thead role={papel("rowgroup")} className={s.cabecera()}>
          <tr role={papel("row")} className={s.fila()}>
            {columnas.map((c, i) => (
              <th
                key={c.clave}
                scope="col"
                role={papel("columnheader")}
                className={de(c, i).titulo()}
              >
                {c.accion ? <span className={s.oculto()}>{c.titulo}</span> : c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role={papel("rowgroup")} className={s.cuerpo()}>
          {filas.map((f) => (
            <Fragment key={f.id}>
              <tr
                role={papel("row")}
                className={tabla({
                  enAngosto,
                  enTarjeta,
                  tocable: !!f.href,
                  unida: f.nota ? "arriba" : undefined,
                }).fila()}
              >
                {columnas.map((c, i) =>
                  i === 0 ? (
                    <th
                      key={c.clave}
                      scope="row"
                      role={papel("rowheader")}
                      id={nombreDe(f)}
                      {...(f.id === enfocada?.id ? { ref: suNombre, tabIndex: -1 } : {})}
                      className={de(c, i).celda()}
                    >
                      {nombreDeLaFila(f, c)}
                    </th>
                  ) : (
                    <td key={c.clave} role={papel("cell")} className={de(c, i).celda()}>
                      {puedeIrEnFilas && !c.accion ? (
                        <span className={s.rotulo()}>{c.titulo}</span>
                      ) : null}
                      {f.celdas[c.clave]}
                    </td>
                  ),
                )}
              </tr>
              {f.nota ? (
                <tr role={papel("row")} className={tabla({ enAngosto, unida: "abajo" }).fila()}>
                  <td
                    colSpan={columnas.length}
                    headers={nombreDe(f)}
                    role={papel("cell")}
                    className={tabla({ enAngosto, unida: "abajo" }).nota()}
                  >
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
