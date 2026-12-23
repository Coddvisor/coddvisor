// El único negocio de una cuenta (RF-TAL-02), donde nadie lo elige en una
// pantalla (Talento): una sesión sin negocio trabaja en el único donde trabaja
// la persona; con dos o más no se elige.
import type { BaseDeLaApp, Portero, Transaccion } from "./portero.ts";
import { negociosDeLaCuenta } from "./rutas-de-la-sesion.ts";

/** El único negocio donde trabaja la persona que el portero ya abrió; null con ninguno o con dos o más. */
export async function unicoNegocio(tx: Transaccion): Promise<string | null> {
  const [uno, otro] = await negociosDeLaCuenta(tx);
  return uno && !otro ? uno.id : null;
}

/**
 * El lector de la sesión para las rutas que piden un negocio: si la sesión no
 * tiene ninguno, este pedido usa el único de la persona. Así ninguna depende de
 * que GET /api/cuenta, que lo anota, haya respondido antes: la web pide las dos
 * cosas a la vez. Con un negocio ya anotado no consulta nada más.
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
    const negocioActivo = await d.base.enTransaccion(async (tx) =>
      (await d.portero.abrirPersona(tx, s.cuenta)) ? unicoNegocio(tx) : null,
    );
    return { ...s, negocioActivo };
  };
}
