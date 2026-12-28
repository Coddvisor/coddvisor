// Las pantallas que bajan en su propio archivo (RF-TAL-27) y qué pasa si ese archivo no llega: porque la página quedó
// abierta con la versión de antes y se publicó otra, o porque se cortó la conexión. El enrutador recarga la página una
// sola vez si reconoce el error, y lo reconoce por cómo lo dice cada navegador. Por un archivo que ya no existe, la
// puerta responde la página de entrada (archivoDeTalento, en sistema/aplicaciones/repartidor/repartidor.ts), y Safari
// lo dice de una forma que el enrutador no conoce: sin esto, en un iPhone saldría el error, y reintentar no lo arregla.
import type { ReactNode } from "react";
import { pedir, SIN_RED } from "./cliente.ts";
import { quedaAlgoEscrito } from "./lo-escrito.ts";

/** Cómo empieza el error que el enrutador reconoce (isModuleNotFoundError, de TanStack Router). */
const LO_QUE_RECONOCE = "Importing a module script failed";

/** El archivo de una pantalla no llegó, con conexión: la página lo dice así, no como un error nuestro (estados.tsx). */
export class PantallaQueNoBajo extends Error {}

/** El último que se pidió no llegó, y hay conexión. */
let falta = false;

/**
 * Baja el archivo de una pantalla. Si no llega porque no hay conexión, lo dice así: recargar dejaría a la persona sin
 * la web, con el error del navegador. No basta con navigator.onLine, que dice que sí con un wifi sin internet. Si hay
 * conexión, lo dice con las palabras del navegador, que son las que reconoce el enrutador; las de Safari cuando llegó
 * una página en su lugar no las reconoce, y se le dicen como sí.
 */
export const siYaNoEsta =
  <T>(bajar: () => Promise<T>) =>
  (): Promise<T> =>
    bajar().catch(async (e: unknown) => {
      // Cualquier respuesta sirve, también la de quien no entró.
      const { estado } = await pedir("/api/cuenta", { sinCache: true });
      if (estado === 0) throw new Error(SIN_RED, { cause: e });
      falta = true;
      const dice = e instanceof Error ? e.message : String(e);
      // Hay algo escrito sin guardar: el enrutador recargaría la página solo, y se perdería. Dicho con otras palabras no
      // lo reconoce, y la página ofrece volver a guardarlo antes de intentar otra vez.
      if (quedaAlgoEscrito()) throw new PantallaQueNoBajo("no bajó", { cause: e });
      const llegoUnaPagina = dice.includes("is not a valid JavaScript MIME type");
      throw new PantallaQueNoBajo(llegoUnaPagina ? `${LO_QUE_RECONOCE}: ${dice}` : dice, {
        cause: e,
      });
    });

/** Una pantalla que baja en su propio archivo: `preload` la trae y, cuando ya llegó, no queda nada que traer. */
interface PantallaAparte {
  readonly preload?: (() => Promise<unknown> | undefined) | undefined;
}

/**
 * La ruta que le arma algo a su pantalla (sus datos, su portada) sigue bajándola aparte: así el enrutador la trae
 * junto con los datos, y al pasar por su enlace (al-tocar.ts). Sin esto llegaría recién al pintarse. Una pantalla
 * a la que no hay que armarle nada va directo en `component`.
 */
export function conSuPantalla<C extends () => ReactNode>(pantalla: PantallaAparte, armada: C) {
  return Object.assign(armada, { preload: async () => void (await pantalla.preload?.()) });
}

/**
 * «Intentar otra vez»: lee la página otra vez y, si hay conexión y su archivo sigue sin llegar, la recarga. Safari no
 * vuelve a pedir en la misma página un archivo que falló, y el enrutador recarga una sola vez por pestaña: sin esto,
 * la segunda vez el botón no haría nada. No da vueltas: recarga una vez por cada toque.
 */
export async function intentarOtraVez(leer: () => Promise<void>): Promise<void> {
  falta = false;
  await leer();
  if (falta) window.location.reload();
}
