// Las pantallas que bajan en su propio archivo (RF-TAL-27) y qué pasa si ese archivo no llega: porque la página quedó
// abierta con la versión de antes y se publicó otra, o porque se cortó la conexión. El enrutador recarga la página una
// sola vez si reconoce el error, y lo reconoce por cómo lo dice cada navegador. Por un archivo que ya no existe, la
// puerta responde la página de entrada (archivoDeTalento, en sistema/aplicaciones/repartidor/repartidor.ts), y Safari
// lo dice de una forma que el enrutador no conoce: sin esto, en un iPhone saldría el error, y reintentar no lo arregla.
import { pedir, SIN_RED } from "./cliente.ts";

/** Cómo empieza el error que el enrutador reconoce (isModuleNotFoundError, de TanStack Router). */
const LO_QUE_RECONOCE = "Importing a module script failed";

/** El último que se pidió no llegó, y hay conexión. */
let falta = false;

/**
 * Baja el archivo de una pantalla. Si no llega porque no hay conexión, lo dice así: recargar dejaría a la persona sin
 * la web, con el error del navegador. No basta con navigator.onLine, que dice que sí con un wifi sin internet. Si hay
 * conexión y Safari dice que llegó una página en su lugar, lo dice como lo reconoce el enrutador.
 */
export const siYaNoEsta =
  <T>(bajar: () => Promise<T>) =>
  (): Promise<T> =>
    bajar().catch(async (e: unknown) => {
      // Cualquier respuesta sirve, también la de quien no entró.
      const { estado } = await pedir("/api/cuenta", { sinCache: true });
      if (estado === 0) throw new Error(SIN_RED, { cause: e });
      falta = true;
      if (!(e instanceof Error && e.message.includes("is not a valid JavaScript MIME type")))
        throw e;
      throw new Error(`${LO_QUE_RECONOCE}: ${e.message}`, { cause: e });
    });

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
