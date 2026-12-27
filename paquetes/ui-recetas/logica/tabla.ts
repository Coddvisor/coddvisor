// El modelo de la tabla (EX-29): lógica pura, sin nada de la web ni del
// teléfono. La usan la tabla de los dos lados, para que una lista de registros
// se comporte igual en la computadora y en el celular.
//
// Una tabla tiene una de dos formas, y lo dice su tipo:
//
// - La tabla entera trae todas sus filas (las líneas de una venta, «Cómo le
//   pagaron»). Puede llevar total al pie, calculado de sus filas y repartido
//   para que las filas sumen lo que se ve: un lote de S/ 100.00 en tres prendas
//   se ve 33.34 + 33.33 + 33.33, nunca 99.99. Lo anulado no cuenta.
// - La tabla por páginas pide una página a la vez a su fuente, con cursor y
//   límite. No lleva fila de total: si su fuente da uno, es el de todas las
//   páginas y va arriba, en su cifra. Nunca se calcula de la página que se ve.
import {
  type Dinero,
  type ModoDeRedondeo,
  type Moneda,
  ok,
  type Result,
  repartirParaMostrar,
  sumarTodos,
} from "@coddvisor/nucleo";
import medidas from "./tabla.datos.json" with { type: "json" };

/** Cuántas filas lleva una página: un dato, el mismo en todas las tablas. */
export const filasPorPagina: number = medidas.filasPorPagina;

/** La parte del ancho de la tabla que puede ocupar su primera columna, a lo más. */
export const primeraColumnaALoMas: number = medidas.primeraColumnaALoMas;

/** De dónde sale el total de una tabla entera: del importe de cada una de sus filas. */
export interface TotalDeSusFilas<Fila> {
  readonly importeDe: (fila: Fila) => Dinero;
  /** Las filas anuladas: se ven tachadas, con su propio redondeo, y el total no las cuenta. */
  readonly anuladaSi?: ((fila: Fila) => boolean) | undefined;
}

/** La tabla que trae todas sus filas. */
export interface TablaEntera<Fila> {
  readonly forma: "entera";
  readonly filas: readonly Fila[];
  /** Si lleva total al pie. Se calcula de sus filas: nadie lo trae de afuera. */
  readonly total?: TotalDeSusFilas<Fila> | undefined;
  readonly fuente?: never;
}

/** Una página de una tabla larga, como la entrega su fuente. */
export interface Pagina<Fila> {
  readonly filas: readonly Fila[];
  /** El lugar de su primera fila entre todas, contando desde 1. */
  readonly desde: number;
  /** Cuántas filas hay entre todas las páginas. */
  readonly de: number;
  /** El cursor de la página de antes y el de la que sigue; null en cada extremo. */
  readonly anterior: string | null;
  readonly siguiente: string | null;
  /** El total de todas las páginas, si la fuente lo da. Va arriba, en su cifra, nunca al pie. */
  readonly total?: Dinero | undefined;
}

/** Lo que se le pide a la fuente: desde dónde y cuántas filas. */
export interface PedidoDePagina {
  /** El cursor que dio la página anterior, o null para la primera. */
  readonly cursor: string | null;
  readonly limite: number;
}

/** De dónde salen las páginas de una tabla larga: una ruta del servidor, o lo que bajó al teléfono. */
export type FuenteDePaginas<Fila> = (pedido: PedidoDePagina) => Promise<Pagina<Fila>>;

/** La tabla que pide sus filas por partes. */
export interface TablaPorPaginas<Fila> {
  readonly forma: "por-paginas";
  readonly fuente: FuenteDePaginas<Fila>;
  /** No calcula un total: la página que se ve no tiene todas las filas. */
  readonly total?: never;
  readonly filas?: never;
}

/** Una tabla es entera o por páginas. */
export type TablaDelModelo<Fila> = TablaEntera<Fila> | TablaPorPaginas<Fila>;

/** Lo que se ve de una tabla entera con total: el importe de cada fila, en su orden, y el total. */
export interface TotalRepartido {
  readonly importes: readonly Dinero[];
  readonly total: Dinero;
}

/**
 * El total de una tabla entera, calculado de sus filas, y el importe de cada fila como se ve:
 * redondeados juntos con el modo del país, para que las filas sumen el total que se ve. Lo anulado
 * lleva su propio redondeo y el total no lo cuenta. Lo guardado no cambia.
 */
export function totalRepartido<Fila>(
  tabla: TablaEntera<Fila> & { readonly total: TotalDeSusFilas<Fila> },
  moneda: Moneda,
  modo: ModoDeRedondeo,
): Result<TotalRepartido, "monedas_distintas" | "fuera_de_rango" | "total_no_sale_de_las_filas"> {
  const { importeDe, anuladaSi } = tabla.total;
  // Lo que diga `anuladaSi` va tal cual al núcleo, que exige un sí o un no: algo que no lo es (una
  // fecha de anulación, por ejemplo) se lanza, en vez de contar la fila como si no estuviera anulada.
  const filas = tabla.filas.map((fila) => ({
    importe: importeDe(fila),
    anulada: anuladaSi === undefined ? false : anuladaSi(fila),
  }));
  const total = sumarTodos(
    moneda,
    filas.filter((fila) => fila.anulada === false).map((fila) => fila.importe),
  );
  if (!total.ok) return total;
  const reparto = repartirParaMostrar(filas, total.value, moneda, modo);
  if (!reparto.ok) return reparto;
  return ok({ importes: reparto.value.filas, total: reparto.value.total });
}

/** Lo que se le pide a la fuente para una página: su cursor y el dato de cuántas filas lleva. */
export function pedidoDePagina(cursor: string | null): PedidoDePagina {
  return { cursor, limite: filasPorPagina };
}

/**
 * Lo que dice la barra al pie de una tabla por páginas: «51 a 100 de 1,480», y a dónde se puede ir.
 * Nunca dice un rango imposible: `desde` no pasa de `hasta`, ni `hasta` de `de`. Una página que llegó
 * sin filas (se quitó lo último mientras la persona paginaba) va con `desde` y `hasta` en cero.
 */
export interface BarraDePaginas {
  readonly desde: number;
  readonly hasta: number;
  readonly de: number;
  /** En los extremos, «Anterior» o «Siguiente» quedan desactivados, no escondidos. */
  readonly hayAnterior: boolean;
  readonly haySiguiente: boolean;
}

/** La barra de una página. Con todo en una sola página no hay barra: devuelve null. */
export function barraDePaginas(pagina: Pagina<unknown>): BarraDePaginas | null {
  if (pagina.anterior === null && pagina.siguiente === null) return null;
  const aDonde = { hayAnterior: pagina.anterior !== null, haySiguiente: pagina.siguiente !== null };
  const cuantas = pagina.filas.length;
  if (cuantas === 0) return { desde: 0, hasta: 0, de: Math.max(pagina.de, 0), ...aDonde };
  const hasta = pagina.desde + cuantas - 1;
  // Si la fuente contó antes de que entrara una fila, mandan las filas que se ven.
  return { desde: pagina.desde, hasta, de: Math.max(pagina.de, hasta), ...aDonde };
}

/**
 * El ancho de la primera columna, la que queda fija: lo que pide su texto, y a lo más la parte del
 * ancho de la tabla que dice la regla. Lo que no cabe baja a un segundo renglón. El tope va en píxeles
 * enteros, hacia abajo, para no pasarse por un píxel partido; lo que pide el texto no se recorta.
 */
export function anchoDeLaPrimeraColumna(anchoDeLaTabla: number, anchoQuePide: number): number {
  if (!(anchoDeLaTabla > 0) || !(anchoQuePide > 0)) return 0;
  return Math.min(anchoQuePide, Math.floor(anchoDeLaTabla * primeraColumnaALoMas));
}
