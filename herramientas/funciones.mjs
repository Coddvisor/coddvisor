// Revisa la forma de cada función de arquitectura/funciones/ (pnpm funciones,
// y dentro de pnpm verificar). Lee la carpeta, el equipo, los requerimientos y
// las bases, y se los pasa a funciones.ts, que decide. Sale con 1 si hay faltas.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const { codigosDeLasBases, leerEquipo, revisarFunciones } = await import("./funciones.ts");
const { CARPETAS, esDeUnModulo, leerRequerimientos } = await import("./requerimientos.ts");

const raiz = fileURLToPath(new URL("../", import.meta.url));
const carpeta = join(raiz, "arquitectura", "funciones");
const leer = (ruta) => readFileSync(ruta, "utf8");

// macOS deja .DS_Store en cada carpeta que abre el Finder. Git ya lo ignora.
const DEL_SISTEMA = new Set([".DS_Store"]);
// Lo que va arriba de las carpetas de las funciones.
const DE_ARRIBA = new Set(["LEEME.md", "equipo.json", "candado.json"]);

const faltas = [];

let equipo = [];
try {
  equipo = leerEquipo(leer(join(carpeta, "equipo.json")));
} catch (error) {
  faltas.push(
    `arquitectura/funciones/equipo.json: ${error instanceof Error ? error.message : String(error)}`,
  );
}

// Los códigos que existen: los requerimientos (los del sistema y los de
// Talento, en las mismas carpetas que lee el informe por ola) y las reglas de
// las bases.
const requerimientos = Object.values(CARPETAS).flatMap((carpetaDeRequerimientos) =>
  readdirSync(join(raiz, carpetaDeRequerimientos), { withFileTypes: true })
    .filter((e) => e.isFile() && esDeUnModulo(e.name))
    .map((e) => ({
      ruta: `${carpetaDeRequerimientos}/${e.name}`,
      texto: leer(join(raiz, carpetaDeRequerimientos, e.name)),
    })),
);
const dirBases = join(raiz, "arquitectura", "bases");
const bases = readdirSync(dirBases)
  .filter((nombre) => nombre.endsWith(".md"))
  .map((nombre) => ({ ruta: nombre, texto: leer(join(dirBases, nombre)) }));
const codigos = new Set([
  ...leerRequerimientos(requerimientos).requerimientos.map((r) => r.codigo),
  ...codigosDeLasBases(bases),
]);

// Las funciones: una carpeta por función; arriba, solo lo de DE_ARRIBA.
const carpetas = [];
for (const entrada of existsSync(carpeta) ? readdirSync(carpeta, { withFileTypes: true }) : []) {
  if (DEL_SISTEMA.has(entrada.name)) continue;
  if (!entrada.isDirectory()) {
    if (!DE_ARRIBA.has(entrada.name))
      faltas.push(
        `arquitectura/funciones/${entrada.name}: aquí arriba solo van LEEME.md, equipo.json, candado.json y una carpeta por función`,
      );
    continue;
  }
  const dir = join(carpeta, entrada.name);
  carpetas.push({
    nombre: entrada.name,
    archivos: readdirSync(dir, { withFileTypes: true })
      .filter((e) => !DEL_SISTEMA.has(e.name))
      .map((e) => ({
        ruta: e.isFile() ? e.name : `${e.name}/`,
        texto: e.isFile() ? leer(join(dir, e.name)) : "",
      })),
  });
}

// El día más adelantado de la Tierra (UTC+14), como requerimientos.mjs: una
// fecha escrita hoy en cualquier país no queda «en el futuro».
const hoy = new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);

faltas.push(...revisarFunciones(carpetas, equipo, codigos, hoy));

if (faltas.length > 0) {
  console.error(
    `\nLas funciones (arquitectura/funciones/LEEME.md) tienen ${faltas.length} falta${faltas.length === 1 ? "" : "s"}:\n`,
  );
  for (const falta of faltas) console.error(`- ${falta}`);
  console.error("");
  process.exitCode = 1;
} else {
  console.log(
    `Funciones: ${carpetas.length} revisada${carpetas.length === 1 ? "" : "s"}, sin faltas.`,
  );
}
