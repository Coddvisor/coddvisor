// La tabla del catálogo (EX-29): los registros de un período, del más nuevo al
// más viejo. La primera columna dice qué es cada fila y, junto con la del
// monto, queda fija cuando la tabla no cabe: lo demás corre de lado. Cada
// encabezado dice a qué columna es (`th scope`), y la tabla lleva su nombre.
// Con `alAbrir`, la celda de la primera columna es un botón: con el teclado
// también se abre la ficha. Lo apagado y lo marcado se dicen con atributos que
// la receta pinta; la pantalla nunca escribe un color.
import { tabla } from "@coddvisor/ui-recetas";
import { type ReactNode, useRef } from "react";
import { Boton } from "./Boton.tsx";

export interface ColumnaDeTabla<F> {
  readonly id: string;
  readonly encabezado: ReactNode;
  readonly celda: (fila: F) => ReactNode;
  /** Los importes van a la derecha. */
  readonly alineada?: "derecha";
  /** Queda fija al final cuando la tabla corre de lado: el importe principal. La primera siempre queda fija al inicio. */
  readonly fija?: boolean;
}

export interface PaginasDeTabla {
  /** «1 a 50 de 55 pagos». */
  readonly texto: string;
  readonly anterior: string;
  readonly siguiente: string;
  readonly hayAnterior: boolean;
  readonly haySiguiente: boolean;
  readonly alAnterior: () => void;
  readonly alSiguiente: () => void;
}

export interface PropsDeTabla<F> {
  /** Cómo se anuncia la tabla: el mismo texto que la nombra en la pantalla. */
  readonly nombre: string;
  /** La primera es la que dice qué es cada fila: es el encabezado de su fila. */
  readonly columnas: readonly ColumnaDeTabla<F>[];
  readonly filas: readonly F[];
  /** Lo que distingue a la fila: no se repite. */
  readonly idDeFila: (fila: F) => string;
  /** Una fila apagada conserva su lugar (un pago anulado): su importe va tachado. */
  readonly apagada?: (fila: F) => boolean;
  /**
   * Lo que oye quien usa un lector de pantalla junto al importe de una fila
   * apagada («anulada»): el tachado no se anuncia (EX-29).
   */
  readonly textoApagada?: string;
  /** La fila que se marca un momento: el pago recién guardado. */
  readonly marcada?: string | null;
  /** Tocar la fila abre su ficha. Con teclado, el botón de la primera columna. */
  readonly alAbrir?: (fila: F) => void;
  readonly paginas?: PaginasDeTabla;
}

export function Tabla<F>({
  nombre,
  columnas,
  filas,
  idDeFila,
  apagada,
  textoApagada,
  marcada,
  alAbrir,
  paginas,
}: PropsDeTabla<F>) {
  const s = tabla();
  const [primera, ...otras] = columnas;
  // Al cambiar de página, la vista sube a la tabla y el foco va a ella (EX-29).
  const raiz = useRef<HTMLDivElement>(null);
  if (primera === undefined) return null;
  const alPagina = (cambiar: () => void) => () => {
    cambiar();
    raiz.current?.focus();
    raiz.current?.scrollIntoView?.({ block: "start" });
  };
  // El importe principal es la columna fija del final.
  const delImporte = columnas.find((c) => c.fija === true)?.id;
  const fijaDe = (c: ColumnaDeTabla<F>) => (c.fija === true ? "fin" : undefined);
  return (
    <div ref={raiz} tabIndex={-1} className={s.raiz()}>
      {/* Corre de lado cuando no cabe: con el teclado se enfoca para poder correrla (WCAG 2.1.1). */}
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: una región que se desplaza tiene que poder enfocarse. */}
      <div className={s.desplazable()} tabIndex={0}>
        <table aria-label={nombre} className={s.tabla()}>
          <thead>
            <tr>
              <th scope="col" data-fija="inicio" className={s.encabezado()}>
                {primera.encabezado}
              </th>
              {otras.map((c) => (
                <th
                  key={c.id}
                  scope="col"
                  data-fija={fijaDe(c)}
                  data-alineada={c.alineada}
                  className={s.encabezado()}
                >
                  {c.encabezado}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => {
              const id = idDeFila(f);
              return (
                // Tocar cualquier celda abre la ficha; con teclado, el botón de la primera.
                <tr
                  key={id}
                  data-apagada={apagada?.(f) === true ? "true" : undefined}
                  data-marcada={marcada === id ? "true" : undefined}
                  className={s.fila()}
                  onClick={alAbrir ? () => alAbrir(f) : undefined}
                >
                  <th scope="row" data-fija="inicio" className={s.celda()}>
                    {alAbrir ? <Boton intent="enlace">{primera.celda(f)}</Boton> : primera.celda(f)}
                  </th>
                  {otras.map((c) => (
                    <td
                      key={c.id}
                      data-fija={fijaDe(c)}
                      data-alineada={c.alineada}
                      className={s.celda()}
                    >
                      {c.celda(f)}
                      {c.id === delImporte && textoApagada && apagada?.(f) === true ? (
                        <span className="sr-only">{textoApagada}</span>
                      ) : null}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {paginas ? (
        <div className={s.pie()}>
          <span aria-live="polite" className={s.texto()}>
            {paginas.texto}
          </span>
          <div className={s.paginas()}>
            <Boton
              intent="secundario"
              disabled={!paginas.hayAnterior}
              onClick={alPagina(paginas.alAnterior)}
            >
              {paginas.anterior}
            </Boton>
            <Boton
              intent="secundario"
              disabled={!paginas.haySiguiente}
              onClick={alPagina(paginas.alSiguiente)}
            >
              {paginas.siguiente}
            </Boton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
