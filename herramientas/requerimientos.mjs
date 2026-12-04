// El informe por ola de «pnpm verificar»: qué requerimientos de
// arquitectura/requerimientos/ tienen una prueba que corrió y pasó, y cuáles no.
//
// Corre dos veces en «pnpm verificar»:
// - «--antes», antes de las pruebas: vacía .resultados/, para que solo cuente lo
//   que corra en esta verificación.
// - Sin nada, al final: lee lo que dejó Vitest en .resultados/
//   (herramientas/pruebas-corridas.ts) y se lo pasa a requerimientos.ts, que
//   decide. Frena solo por lo que dice su LEEME.

import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const resultados = join(raiz, ".resultados");

if (process.argv.includes("--antes")) {
  rmSync(resultados, { recursive: true, force: true });
  process.exit(0);
}

const { informar, leerOlas, leerRequerimientos, leerResultados } = await import(
  "./requerimientos.ts"
);

const carpeta = join(raiz, "arquitectura", "requerimientos");
const leer = (ruta) => readFileSync(ruta, "utf8");

// macOS deja .DS_Store en cada carpeta que abre el Finder. Git ya lo ignora.
const DEL_SISTEMA = new Set([".DS_Store"]);

// 1. Los requerimientos. Una carpeta dentro también se pasa, para que dé falta.
const requerimientos = readdirSync(carpeta, { withFileTypes: true })
  .filter((e) => e.name !== "LEEME.md" && e.name !== "olas.json" && !DEL_SISTEMA.has(e.name))
  .map((e) => ({
    ruta: e.isFile() ? e.name : `${e.name}/`,
    texto: e.isFile() ? leer(join(carpeta, e.name)) : "",
  }));

// 2. Quién tiene que haber dejado resultados: la raíz, y cada paquete del
// monorepo (pnpm-workspace.yaml) que tiene la tarea «pruebas». El nombre es el
// que les pone pruebas-corridas.ts: su carpeta, con «-» en vez de «/».
const grupos = [
  ...leer(join(raiz, "pnpm-workspace.yaml")).matchAll(/^\s*-\s*["']?([\w./-]+)\/\*["']?\s*$/gm),
].map((m) => m[1]);
const esperados = [
  "raiz",
  ...grupos.flatMap((grupo) => {
    const dir = join(raiz, grupo);
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, "package.json")))
      .filter((e) => JSON.parse(leer(join(dir, e.name, "package.json"))).scripts?.pruebas)
      .map((e) => `${grupo}/${e.name}`.split("/").join("-"));
  }),
];

// 3. Lo que corrió. sistema/ no deja nada aquí: tiene sus propias reglas.
const corridas = (existsSync(resultados) ? readdirSync(resultados) : []).map((nombre) => ({
  ruta: `.resultados/${nombre}`,
  texto: leer(join(resultados, nombre)),
}));

// 4. El informe.
let informe;
try {
  informe = informar(
    leerRequerimientos(requerimientos),
    leerOlas(leer(join(carpeta, "olas.json"))),
    leerResultados(corridas, esperados),
  );
} catch (error) {
  console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}

console.log("\nRequerimientos con una prueba que corrió y pasó, por ola:\n");
for (const { ola, conPrueba, sinPrueba } of informe.olas) {
  const total = conPrueba.length + sinPrueba.length;
  if (total === 0) continue;
  const faltan = ola.requerimientos === "completos" ? "" : ", faltan pasar requerimientos";
  console.log(
    `  Ola ${ola.ola}, ${ola.nombre} (${ola.estado}${faltan}): ${conPrueba.length} de ${total} con prueba.`,
  );
  if (sinPrueba.length > 0) console.log(`    Sin prueba: ${sinPrueba.join(", ")}.`);
}

if (informe.faltas.length > 0) {
  console.error("\n✗ El informe encontró esto, y frena la verificación:\n");
  for (const falta of informe.faltas) console.error(`  ${falta}`);
  console.error("\nCómo se escribe cada cosa: arquitectura/requerimientos/LEEME.md.\n");
  process.exit(1);
}
console.log("\nNada frena: ninguna ola cerrada tiene requerimientos sin prueba.\n");
