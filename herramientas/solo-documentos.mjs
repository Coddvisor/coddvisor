// El camino corto de una solicitud de solo documentos (cimientos.yml). La
// lógica está en solo-documentos.ts, con su prueba.
//
// - «revisar»: termina bien solo si todo lo que cambió la solicitud son
//   documentos. Corre sobre la unión que arma GitHub (HEAD) y la compara con
//   su primer padre, la rama base: cimientos.yml lo corre solo si es main.
// - «pruebas»: dentro de «pnpm verificar:documentos», en vez de las tareas de
//   Turbo. Corre las pruebas de los paquetes sin memoria y pone
//   en su lugar los resultados de main de los demás, para el informe por ola.

import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, globSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { paquetesSinMemoria, soloDocumentos } from "./solo-documentos.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
// Donde cimientos.yml baja los resultados de la última corrida buena de main.
const DE_MAIN = join(raiz, ".turbo", "resultados-de-main");

function revisar() {
  // Sin juntar los cambios de nombre: mover un archivo de código a un documento
  // también muestra la ruta de la que salió.
  const rutas = execFileSync(
    "git",
    ["diff", "--name-only", "--no-renames", "-z", "HEAD^1", "HEAD"],
    { cwd: raiz, encoding: "utf8" },
  )
    .split("\0")
    .filter(Boolean);
  const si = soloDocumentos(rutas);
  console.log(si ? "Solo cambian documentos." : "Cambia algo más que documentos: se revisa todo.");
  return si ? 0 : 1;
}

function pruebas() {
  const hojas = globSync("*/**/.resultados/*.json", { cwd: DE_MAIN });
  if (hojas.length === 0) {
    console.error(`No hay resultados de main en ${DE_MAIN}: corra «pnpm verificar».`);
    return 1;
  }
  // Primero los de main y después lo que corre aquí, que reemplaza el suyo.
  for (const hoja of hojas) {
    const destino = join(raiz, hoja);
    if (!existsSync(dirname(dirname(destino)))) continue;
    mkdirSync(dirname(destino), { recursive: true });
    cpSync(join(DE_MAIN, hoja), destino);
  }
  const { tasks } = JSON.parse(readFileSync(join(raiz, "turbo.json"), "utf8"));
  const filtros = paquetesSinMemoria(tasks).map((paquete) => `--filter=${paquete}`);
  if (filtros.length === 0) return 0;
  // --only: sin las pruebas de los paquetes de los que dependen, que no cambiaron.
  return (
    spawnSync("turbo", ["run", "pruebas", "--only", ...filtros], { cwd: raiz, stdio: "inherit" })
      .status ?? 1
  );
}

const ordenes = { revisar, pruebas };
const orden = ordenes[process.argv[2]];
if (!orden) {
  console.error("Use: node herramientas/solo-documentos.mjs revisar | pruebas");
  process.exit(2);
}
process.exit(orden());
