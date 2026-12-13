// El reparto de «pnpm verificar» entre varias máquinas (cimientos.yml). La
// lógica está en reparto.ts, con su prueba.
//
// - «matriz»: las partes, en una línea, para la matriz del flujo.
// - «turbo»: escribe el turbo.json de las máquinas y dice dónde quedó.
// - «pnpm verificar:parte <id>»: corre las órdenes de una parte y junta sus
//   resultados en .turbo/resultados-de-parte/, que el flujo sube. Va por pnpm
//   para que «turbo», «biome» y «tsc» se encuentren.
// - «memoria <carpeta>»: con la memoria de Turbo que se bajó de cada parte,
//   arma una sola. Si falta la de alguna, no arma ninguna.
// - «juntar <carpeta>»: con lo que se bajó de todas las partes, deja cada
//   .resultados/ como si hubiera corrido en una sola máquina y corre lo que
//   «verificar» corre después de las pruebas (el informe por ola).

import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  juntar,
  partes,
  partirVerificar,
  sinEsperas,
  sinMemoria,
  TURBO_DE_REPARTO,
} from "./reparto.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const DE_LA_PARTE = join(".turbo", "resultados-de-parte");
const PREFIJO = "resultados-de-parte-";
const { verificar } = JSON.parse(readFileSync(join(raiz, "package.json"), "utf8")).scripts;
const todas = partes(verificar);

// Las hojas de resultados de una carpeta: la de la raíz y la de cada paquete.
const hojasDe = (carpeta) =>
  globSync("**/.resultados/*.json", { cwd: carpeta, exclude: ["**/node_modules/**"] });

function correrOrden(orden) {
  console.log(`\n$ ${orden}`);
  return spawnSync(orden, { cwd: raiz, shell: true, stdio: "inherit" }).status ?? 1;
}

// El turbo.json de las máquinas, escrito desde el de siempre; dice dónde quedó.
function escribirTurbo() {
  mkdirSync(join(raiz, dirname(TURBO_DE_REPARTO)), { recursive: true });
  const deSiempre = readFileSync(join(raiz, "turbo.json"), "utf8");
  writeFileSync(join(raiz, TURBO_DE_REPARTO), sinEsperas(deSiempre));
  return TURBO_DE_REPARTO;
}

function correr(id) {
  const parte = todas.find((p) => p.id === id);
  if (!parte) {
    console.error(`«${id}» no es una parte. Son: ${todas.map((p) => p.id).join(", ")}.`);
    return 2;
  }
  escribirTurbo();
  for (const orden of parte.ordenes) {
    const salida = correrOrden(orden);
    if (salida !== 0) return salida;
  }
  rmSync(join(raiz, DE_LA_PARTE), { recursive: true, force: true });
  for (const hoja of hojasDe(raiz)) {
    cpSync(join(raiz, hoja), join(raiz, DE_LA_PARTE, hoja));
  }
  return 0;
}

// Una memoria a medias (una parte se cortó por tiempo, o la cancelaron) taparía
// la completa de una unión anterior, que es la que usan las solicitudes. Sin
// armar nada, el flujo no sube nada y esa sigue siendo la más nueva.
function juntarMemoria(carpeta) {
  if (!carpeta) {
    console.error("Use: node herramientas/reparto.mjs memoria <carpeta con lo que se bajó>");
    return 2;
  }
  const bajadas = existsSync(carpeta) ? readdirSync(carpeta) : [];
  const faltan = sinMemoria(bajadas, todas);
  if (faltan.length > 0) {
    console.log(`No se guarda memoria: faltó la de «${faltan.join(", ")}».`);
    return 0;
  }
  const destino = resolve(raiz, process.env.TURBO_CACHE_DIR ?? join(".turbo", "cache"));
  for (const bajada of bajadas) cpSync(join(carpeta, bajada), destino, { recursive: true });
  return 0;
}

function juntarPartes(carpeta) {
  if (!carpeta) {
    console.error("Use: node herramientas/reparto.mjs juntar <carpeta con lo que se bajó>");
    return 2;
  }
  const hojas = globSync(`${PREFIJO}*`, { cwd: carpeta }).flatMap((bajada) =>
    hojasDe(join(carpeta, bajada)).map((ruta) => ({
      parte: bajada.slice(PREFIJO.length),
      ruta,
      texto: readFileSync(join(carpeta, bajada, ruta), "utf8"),
    })),
  );
  for (const [ruta, texto] of juntar(hojas, todas)) {
    mkdirSync(dirname(join(raiz, ruta)), { recursive: true });
    writeFileSync(join(raiz, ruta), texto);
  }
  for (const orden of partirVerificar(verificar).despues) {
    const salida = correrOrden(orden);
    if (salida !== 0) return salida;
  }
  return 0;
}

const ordenes = {
  matriz: () => {
    console.log(JSON.stringify(todas.map(({ id, nombre }) => ({ id, nombre }))));
    return 0;
  },
  turbo: () => {
    console.log(escribirTurbo());
    return 0;
  },
  correr,
  memoria: juntarMemoria,
  juntar: juntarPartes,
};
const orden = ordenes[process.argv[2]];
if (!orden) {
  console.error(
    "Use: node herramientas/reparto.mjs matriz | turbo | correr <parte> | memoria <carpeta> | juntar <carpeta>",
  );
  process.exit(2);
}
process.exit(orden(process.argv[3]));
