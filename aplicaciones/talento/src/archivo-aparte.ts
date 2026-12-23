// Las pantallas que bajan en su propio archivo (RF-TAL-27) y qué pasa si ese archivo ya no está: la página quedó
// abierta con la versión de antes y se publicó otra. El enrutador recarga la página una sola vez si reconoce el error,
// y lo reconoce por cómo lo dice cada navegador. Por un archivo que ya no existe, la puerta responde la página de
// entrada (archivoDeTalento, en sistema/aplicaciones/repartidor/repartidor.ts), y Safari lo dice de una forma que el
// enrutador no conoce: sin esto, en un iPhone saldría el error, y reintentar no lo arregla.

/** Cómo empieza el error que el enrutador reconoce (isModuleNotFoundError, de TanStack Router). */
const LO_QUE_RECONOCE = "Importing a module script failed";

/** Baja el archivo de una pantalla; si Safari dice que llegó una página en su lugar, lo dice como lo reconoce el enrutador. */
export const siYaNoEsta =
  <T>(bajar: () => Promise<T>) =>
  (): Promise<T> =>
    bajar().catch((e: unknown) => {
      if (!(e instanceof Error && e.message.includes("is not a valid JavaScript MIME type")))
        throw e;
      throw new Error(`${LO_QUE_RECONOCE}: ${e.message}`, { cause: e });
    });
