// Los archivos que recorren las pruebas de este paquete que leen todo el repositorio
// (reglas-del-catalogo.test.ts y boton-de-google.test.ts). Cada una se queda con los suyos.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

/** La carpeta del repositorio. */
export const RAIZ = join(import.meta.dirname, "..", "..", "..");

/** El ambiente sin las variables de git: en un gancho apuntan a otro repositorio o a otra carpeta. */
export const sinVariablesDeGit = (): NodeJS.ProcessEnv =>
  Object.fromEntries(Object.entries(process.env).filter(([nombre]) => !nombre.startsWith("GIT_")));

/**
 * Los archivos de unas carpetas y sus subcarpetas, con su ruta desde la raíz: los que sigue git y los nuevos
 * que no ignora. Los lista git para no entrar en lo que se genera solo (dist/, test-results/ y lo demás de
 * .gitignore): otra corrida puede borrarlo entre el listado y la lectura, y la prueba fallaría con ENOENT.
 * Quien lee un archivo de esta lista no atrapa ese error: aquí sí querría decir que falta algo.
 */
export function archivosDelCodigo(carpetas: readonly string[], raiz = RAIZ): string[] {
  // git no avisa si una carpeta no existe: contesta vacío, y la prueba pasaría sin revisar nada.
  for (const carpeta of carpetas)
    if (!existsSync(join(raiz, carpeta))) throw new Error(`no existe la carpeta ${carpeta}`);
  return (
    execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", ...carpetas],
      { cwd: raiz, encoding: "utf8", env: sinVariablesDeGit() },
    )
      .split("\0")
      // Lo que empieza con punto no es código del producto (.storybook/).
      .filter((ruta) => ruta !== "" && !/(^|\/)\./.test(ruta))
      // git sigue nombrando un archivo borrado hasta que se guarda el cambio.
      .filter((ruta) => existsSync(join(raiz, ruta)))
  );
}
