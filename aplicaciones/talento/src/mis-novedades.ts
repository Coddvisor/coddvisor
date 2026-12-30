// Dónde está Novedades y dónde se lee, de a una página (RF-TAL-63): la primera la pide la ruta (rutas/novedades.tsx) y
// las que siguen, su pantalla, que baja aparte (RF-TAL-27). La página es una; lo que lee, de cada lado (RF-TAL-59).
import { cuentaDe, negocioDe } from "./al-volver.ts";
import type { OpcionesDelPedido } from "./cliente.ts";

export const NOVEDADES = "/novedades";

/** Los lados que tienen novedades. */
export type LadoConNovedades = "persona" | "negocio";

const DONDE = {
  persona: "/api/talento/mis-novedades",
  negocio: "/api/talento/negocio/novedades",
} as const satisfies Readonly<Record<LadoConNovedades, string>>;

export const rutaDeNovedades = (lado: LadoConNovedades, cursor?: string) =>
  DONDE[lado] + (cursor ? `?cursor=${encodeURIComponent(cursor)}` : "");
export const rutaDeVistas = (lado: LadoConNovedades) => `${DONDE[lado]}/vistas`;
export const rutaDeLaCuenta = (lado: LadoConNovedades) => `${DONDE[lado]}/cuenta`;

/**
 * De quién es el pedido, según la huella de quien mira: si en otra pestaña entró otra cuenta, o la misma pasó a otro
 * negocio, el servidor no entrega ni marca lo de la otra.
 */
export const deQuien = (
  lado: LadoConNovedades,
  huella: string,
): Pick<OpcionesDelPedido, "deLaCuenta" | "delNegocio"> => ({
  deLaCuenta: cuentaDe(huella),
  ...(lado === "negocio" ? { delNegocio: negocioDe(huella) } : {}),
});
