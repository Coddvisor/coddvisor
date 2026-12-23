// El único negocio de una cuenta (RF-TAL-02), donde nadie lo elige en una
// pantalla (Talento): una sesión sin negocio trabaja en el único donde trabaja
// la persona; con dos o más no se elige.
import type { BaseDeLaApp, Portero } from "./portero.ts";
import { negociosDeLaCuenta } from "./rutas-de-la-sesion.ts";

/** El único negocio de la lista de la persona; null con ninguno o con dos o más. */
export function elUnico([uno, otro]: readonly { readonly id: string }[]): string | null {
  return uno && !otro ? uno.id : null;
}

/**
 * El único negocio que ya se buscó para cada lectura de la sesión. La lectura es
 * una por pedido y por aplicación (lectorDeSesion), así que esto tampoco pasa de
 * un pedido a otro ni de una persona a otra.
 */
const yaBuscado = new WeakMap<object, Promise<string | null>>();

/**
 * El lector de la sesión para las rutas que piden un negocio: si la sesión no
 * tiene ninguno, este pedido usa el único de la persona. Así ninguna depende de
 * que GET /api/cuenta, que lo anota, haya respondido antes: la web pide las dos
 * cosas a la vez. Con un negocio ya anotado no consulta nada más. Lo busca una
 * sola vez por pedido: quien publica como primer pedido lo pide tres veces.
 *
 * No escribe la sesión: un pedido que se cruza con una baja, con otro negocio
 * recién abierto o con una sesión trabada no deja nada ni espera a nadie. La
 * ruta abre después el negocio con el portero, que revisa la membresía. Si la
 * base está lenta, el error sube y alFallar responde 503, nunca «no existe».
 */
export function lectorConSuNegocio<
  S extends { readonly cuenta: string; readonly negocioActivo: string | null },
>(d: {
  readonly base: BaseDeLaApp;
  readonly portero: Portero;
  readonly leer: (headers: Headers) => Promise<S | null>;
}): (headers: Headers) => Promise<S | null> {
  return async (headers) => {
    const s = await d.leer(headers);
    if (!s || s.negocioActivo !== null) return s;
    const buscado =
      yaBuscado.get(s) ??
      d.base.enTransaccion(async (tx) =>
        (await d.portero.abrirPersona(tx, s.cuenta)) ? elUnico(await negociosDeLaCuenta(tx)) : null,
      );
    yaBuscado.set(s, buscado);
    // Si la base falló, no se recuerda como «no tiene».
    buscado.catch(() => yaBuscado.delete(s));
    return { ...s, negocioActivo: await buscado };
  };
}
