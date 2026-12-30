// Los archivos que recorren las pruebas de este paquete que leen todo el repositorio
// (reglas-del-catalogo.test.ts y boton-de-google.test.ts). Cada una se queda con los suyos.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/** La carpeta del repositorio. */
export const RAIZ = join(import.meta.dirname, "..", "..", "..");

/** Los archivos de unas carpetas y sus subcarpetas, con su ruta desde la raíz. */
export function archivosDelCodigo(carpetas: readonly string[], raiz = RAIZ): string[] {
  return carpetas.flatMap((carpeta) =>
    readdirSync(join(raiz, carpeta)).flatMap((nombre) => {
      if (nombre === "node_modules" || nombre.startsWith(".")) return [];
      const ruta = `${carpeta}/${nombre}`;
      return statSync(join(raiz, ruta)).isDirectory() ? archivosDelCodigo([ruta], raiz) : [ruta];
    }),
  );
}
