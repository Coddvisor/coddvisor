// Arma el JavaScript de la versión para las tiendas, sin variante, como la
// armaría quien la publica, y lo revisa («La app arranca», decisión 11). Lo
// llama el trabajo «App en Android» de cimientos.yml:
//
//   pnpm run revisar-tienda
//
// Se arma sin bytecode de Hermes, para leer el texto que el teléfono correría.
// Termina con error si no se pudo armar.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const app = fileURLToPath(new URL("../", import.meta.url));

/** El JavaScript de la versión para las tiendas de una plataforma, como texto. */
export function armarLaDeLasTiendas(plataforma: "android" | "ios"): string {
  const salida = mkdtempSync(join(tmpdir(), "revisar-tienda-"));
  try {
    const { EXPO_PUBLIC_VARIANTE: _, ...entorno } = process.env;
    const corrida = spawnSync(
      "pnpm",
      ["exec", "expo", "export", "--platform", plataforma, "--no-bytecode", "--output-dir", salida],
      { cwd: app, env: { ...entorno, NODE_ENV: "production" }, stdio: "inherit" },
    );
    if (corrida.status !== 0) throw new Error("No se pudo armar la versión para las tiendas.");
    const carpeta = join(salida, "_expo/static/js", plataforma);
    const archivos = readdirSync(carpeta).filter((a) => statSync(join(carpeta, a)).isFile());
    if (archivos.length === 0) throw new Error(`expo export no dejó nada en ${carpeta}.`);
    return archivos.map((a) => readFileSync(join(carpeta, a), "utf8")).join("\n");
  } finally {
    rmSync(salida, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const codigo = armarLaDeLasTiendas("android");
  console.log(
    `La versión para las tiendas pesa ${Math.round(codigo.length / 1024)} KiB de JavaScript.`,
  );
}
