// El informe por ola de «pnpm verificar»: qué requerimientos de
// arquitectura/requerimientos/ y de arquitectura/talento/ tienen una prueba
// que corrió y pasó, o su constancia si ninguna prueba automática los puede
// comprobar, y cuáles no.
//
// Corre dos veces en «pnpm verificar»:
// - «--antes», antes de las pruebas: vacía cada .resultados/ (el de la raíz y
//   el de cada paquete), para que solo cuente lo que corra o devuelva la
//   memoria de Turbo en esta verificación.
// - Sin nada, al final: lee lo que dejaron Vitest, Playwright y jest-expo en
//   cada .resultados/ (herramientas/pruebas-corridas.ts, reporter-playwright.ts
//   y reporter-jest.ts) y se lo pasa a requerimientos.ts, que decide. Frena
//   solo por lo que dice su LEEME.
//
// Los flujos de la app (Maestro) no corren en «pnpm verificar»: los corre el
// trabajo «App en Android» de GitHub, y la verificación baja sus resultados
// (herramientas/flujos-corridos.ts) a la carpeta que dice RESULTADOS_DE_FLUJOS,
// fuera de los .resultados/ que «--antes» vacía. Solo con esa variable el
// informe los espera.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta) => readFileSync(ruta, "utf8");

// Los paquetes del monorepo (pnpm-workspace.yaml), con su carpeta y sus tareas.
const grupos = [
  ...leer(join(raiz, "pnpm-workspace.yaml")).matchAll(/^\s*-\s*["']?([\w./-]+)\/\*["']?\s*$/gm),
].map((m) => m[1]);
const paquetes = grupos.flatMap((grupo) => {
  const dir = join(raiz, grupo);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, "package.json")))
    .map((e) => ({
      carpeta: `${grupo}/${e.name}`,
      scripts: JSON.parse(leer(join(dir, e.name, "package.json"))).scripts,
    }));
});

// Cada paquete deja sus resultados en su propia carpeta, para que la memoria de
// Turbo los guarde con sus pruebas (turbo.json); la raíz, en la suya.
const carpetasDeResultados = [".resultados", ...paquetes.map((p) => `${p.carpeta}/.resultados`)];

if (process.argv.includes("--antes")) {
  for (const carpeta of carpetasDeResultados) {
    rmSync(join(raiz, carpeta), { recursive: true, force: true });
  }
  process.exit(0);
}

const { leerPausaDeFlujos, leerPausaVista, RUTA_DE_LA_PAUSA } = await import(
  "./flujos-en-pausa.ts"
);
const {
  CARPETAS,
  comoVanLosFlujos,
  esDeUnModulo,
  informar,
  leerConstancias,
  leerOlas,
  leerRequerimientos,
  leerResultados,
} = await import("./requerimientos.ts");

const carpeta = join(raiz, CARPETAS.sistema);
const deTalento = join(raiz, CARPETAS.talento);

// macOS deja .DS_Store en cada carpeta que abre el Finder. Git ya lo ignora.
const DEL_SISTEMA = new Set([".DS_Store"]);

// 1. Los requerimientos. Una carpeta dentro también se pasa, para que dé falta.
const NO_SON_DE_UN_MODULO = new Set(["LEEME.md", "olas.json", "constancias.json"]);
const requerimientos = [
  ...readdirSync(carpeta, { withFileTypes: true })
    .filter((e) => !NO_SON_DE_UN_MODULO.has(e.name) && !DEL_SISTEMA.has(e.name))
    .map((e) => ({
      ruta: e.isFile() ? e.name : `${e.name}/`,
      texto: e.isFile() ? leer(join(carpeta, e.name)) : "",
    })),
  // Los de Talento conviven con sus demás documentos (arquitectura/talento/CLAUDE.md):
  // de su carpeta se leen solo los archivos con nombre de requerimientos.
  ...readdirSync(deTalento, { withFileTypes: true })
    .filter((e) => e.isFile() && esDeUnModulo(e.name))
    .map((e) => ({ ruta: `${CARPETAS.talento}/${e.name}`, texto: leer(join(deTalento, e.name)) })),
];

// 2. Quién tiene que haber dejado resultados: la raíz, y cada paquete que tiene
// la tarea «pruebas» o la tarea «e2e»; y, si GitHub corrió los flujos de la app,
// cada paquete con la tarea «flujos». El nombre es el que les ponen
// pruebas-corridas.ts, reporter-playwright.ts, reporter-jest.ts y
// flujos-corridos.ts: su carpeta, con «-» en vez de «/».
// La pausa se lee de main, como el candado: una solicitud no se pausa a sí misma.
// Sin origin/main, o sin el archivo en main, no hay pausa: si el trabajo de
// Android sí la vio, faltan sus resultados y el informe frena.
function pausaDeMain() {
  // En GitHub, la verificación usa la pausa que vio el trabajo «App en Android»
  // de la misma corrida (PAUSA_DE_FLUJOS): main pudo cambiarla entretanto.
  const vista = process.env.PAUSA_DE_FLUJOS || undefined;
  if (vista !== undefined && process.env.GITHUB_ACTIONS === "true") {
    try {
      return leerPausaVista(vista);
    } catch (error) {
      console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}\n`);
      process.exit(1);
    }
  }
  let texto;
  try {
    texto = execFileSync("git", ["show", `origin/main:${RUTA_DE_LA_PAUSA}`], {
      cwd: raiz,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
  try {
    return leerPausaDeFlujos(texto);
  } catch (error) {
    console.error(`\n✗ En main, ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
const deFlujos = process.env.RESULTADOS_DE_FLUJOS || undefined;
let flujos;
try {
  flujos = comoVanLosFlujos(paquetes, {
    resultados: deFlujos,
    pausa: pausaDeMain(),
    enGitHub: process.env.GITHUB_ACTIONS === "true",
  });
} catch (error) {
  console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
const esperados = [
  "raiz",
  ...paquetes.flatMap(({ carpeta, scripts }) => {
    const nombre = carpeta.split("/").join("-");
    // «pruebas» la corre Vitest; «e2e», Playwright, que deja su archivo con «-e2e».
    return [scripts?.pruebas ? nombre : null, scripts?.e2e ? `${nombre}-e2e` : null].filter(
      (n) => n !== null,
    );
  }),
  ...flujos.esperados,
];

// 3. Lo que corrió, o lo que devolvió la memoria de Turbo de una corrida con el
// mismo código. sistema/ no deja nada aquí: tiene sus propias reglas.
const corridas = carpetasDeResultados.flatMap((carpeta) => {
  const dir = join(raiz, carpeta);
  return (existsSync(dir) ? readdirSync(dir) : []).map((nombre) => ({
    ruta: `${carpeta}/${nombre}`,
    texto: leer(join(dir, nombre)),
  }));
});

// Los flujos, de la carpeta donde la verificación de GitHub los bajó. Ahí solo
// van archivos «-flujos.json»: otro, de pruebas que ya están arriba, se contaría
// dos veces.
if (deFlujos !== undefined) {
  const dir = resolve(raiz, deFlujos);
  for (const nombre of existsSync(dir) ? readdirSync(dir) : []) {
    if (!nombre.endsWith("-flujos.json")) {
      console.error(
        `\n✗ ${deFlujos}/${nombre} no es un resultado de flujos: en RESULTADOS_DE_FLUJOS solo van los «-flujos.json» que deja herramientas/flujos-corridos.ts.\n`,
      );
      process.exit(1);
    }
    corridas.push({ ruta: `${deFlujos}/${nombre}`, texto: leer(join(dir, nombre)) });
  }
}

// El día más adelantado de la Tierra (UTC+14): una constancia escrita hoy en
// cualquier país no queda «en el futuro» por la zona horaria de quien corre esto.
function hoyEnAlgunLugar() {
  return new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// 4. El informe.
let informe;
try {
  informe = informar(
    leerRequerimientos(requerimientos),
    leerOlas(leer(join(carpeta, "olas.json"))),
    leerResultados(corridas, esperados),
    leerConstancias(leer(join(carpeta, "constancias.json")), hoyEnAlgunLugar()),
  );
} catch (error) {
  console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}

console.log(
  "\nRequerimientos cumplidos, por ola: con una prueba que corrió y pasó, o con su constancia:\n",
);
if (flujos.aviso !== null) console.log(`  ${flujos.aviso}\n`);
for (const { ola, conPrueba, sinPrueba, conConstancia, sinConstancia } of informe.olas) {
  const conPruebaTotal = conPrueba.length + sinPrueba.length;
  const conConstanciaTotal = conConstancia.length + sinConstancia.length;
  // Una ola que ya empezó se muestra siempre, aunque no tenga nada.
  if (conPruebaTotal + conConstanciaTotal === 0 && ola.estado === "pendiente") continue;
  const faltan = ola.requerimientos === "completos" ? "" : ", faltan pasar requerimientos";
  const cuentas = [
    conPruebaTotal > 0 ? `${conPrueba.length} de ${conPruebaTotal} con prueba` : "",
    conConstanciaTotal > 0 ? `${conConstancia.length} de ${conConstanciaTotal} con constancia` : "",
  ].filter(Boolean);
  if (cuentas.length === 0) cuentas.push("sin requerimientos");
  console.log(`  Ola ${ola.ola}, ${ola.nombre} (${ola.estado}${faltan}): ${cuentas.join(" y ")}.`);
  if (sinPrueba.length > 0) console.log(`    Sin prueba: ${sinPrueba.join(", ")}.`);
  // Los que se cumplen con constancia se nombran: uno que no debía estar ahí salta a la vista.
  if (conConstancia.length > 0) console.log(`    Con constancia: ${conConstancia.join(", ")}.`);
  if (sinConstancia.length > 0) console.log(`    Sin constancia: ${sinConstancia.join(", ")}.`);
}

if (informe.faltas.length > 0) {
  console.error("\n✗ El informe encontró esto, y frena la verificación:\n");
  for (const falta of informe.faltas) console.error(`  ${falta}`);
  console.error("\nCómo se escribe cada cosa: arquitectura/requerimientos/LEEME.md.\n");
  process.exit(1);
}
console.log("\nNada frena: ninguna ola cerrada tiene requerimientos sin cumplir.\n");
