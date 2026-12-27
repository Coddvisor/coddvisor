// Lo que NO debe compilar del modelo de la tabla (EX-29). Lo revisa tsc: si
// alguna línea llega a compilar, la marca @ts-expect-error sobra y la revisión
// de tipos falla. No se ejecuta.
import type { Dinero } from "@coddvisor/nucleo";
import type {
  FuenteDePaginas,
  Pagina,
  PedidoDePagina,
  TablaDelModelo,
  TablaEntera,
  TablaPorPaginas,
} from "../publico.ts";

interface Venta {
  readonly numero: string;
  readonly importe: Dinero;
}
declare const ventas: readonly Venta[];
declare const fuente: FuenteDePaginas<Venta>;

// La tabla entera puede llevar total, calculado de sus filas.
export const entera: TablaEntera<Venta> = {
  forma: "entera",
  filas: ventas,
  total: { importeDe: (venta) => venta.importe },
};
// La tabla por páginas pide sus filas a su fuente.
export const porPaginas: TablaPorPaginas<Venta> = { forma: "por-paginas", fuente };

// Su total, si lo hay, llega de la fuente con la página.
declare const total: Dinero;
export const paginaConTotal: Pagina<Venta> = {
  filas: ventas,
  desde: 1,
  de: 1480,
  anterior: null,
  siguiente: "51",
  total,
};

export const conTotalDeSuPagina: TablaPorPaginas<Venta> = {
  forma: "por-paginas",
  fuente,
  // @ts-expect-error una tabla por páginas no calcula su total de la página que se ve
  total: { importeDe: (venta: Venta) => venta.importe },
};

export const conLasFilasEnLaMano: TablaPorPaginas<Venta> = {
  forma: "por-paginas",
  fuente,
  // @ts-expect-error ni recibe todas sus filas: las pide por partes
  filas: ventas,
};

// @ts-expect-error una tabla es entera o por páginas, y lo dice
export const sinForma: TablaDelModelo<Venta> = { filas: ventas };

// @ts-expect-error la tabla entera lleva sus filas, no una fuente
export const enteraConFuente: TablaEntera<Venta> = { forma: "entera", fuente };

// El negocio sale de la sesión, nunca del pedido (de la revisión adversaria del 26-dic-2026).
// @ts-expect-error el pedido de una página no lleva negocio
export const pedidoConNegocio: PedidoDePagina = { cursor: null, limite: 50, tenantId: "x" };
