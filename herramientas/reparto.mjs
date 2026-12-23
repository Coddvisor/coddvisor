// El reparto de «pnpm verificar» entre varias máquinas (cimientos.yml). La
// lógica está en reparto.ts, con su prueba.
//
// - «matriz»: las partes, en una línea, para la matriz del flujo.
// - «falta-navegador <parte>»: «si» o «no», si su punta a punta va a correr.
//   Solo dice «no» si la memoria tiene todos sus resultados.
// - «pnpm verificar:parte <id>»: corre las órdenes de una parte y junta sus
//   resultados en .turbo/resultados-de-parte/, que el flujo sube. Va por pnpm
//   para que «turbo», «biome» y «tsc» se encuentren.
// - «vigente <carpeta>»: termina bien si esa memoria de Turbo todavía sirve.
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
  enSeco,
  juntar,
  NACIO,
  nacimiento,
  partes,
  partirVerificar,
  sinEsperas,
  sinMemoria,
  TURBO_DE_REPARTO,
  VIGENCIA_H,
  vigente,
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

// El turbo.json de las máquinas, escrito desde el de siempre.
function escribirTurbo() {
  mkdirSync(join(raiz, dirname(TURBO_DE_REPARTO)), { recursive: true });
  const deSiempre = readFileSync(join(raiz, "turbo.json"), "utf8");
  writeFileSync(join(raiz, TURBO_DE_REPARTO), sinEsperas(deSiempre));
}

// Turbo lista «e2e» también en los paquetes que no la tienen («<NONEXISTENT>»):
// esos no cuentan. Si Turbo falla o no se entiende, falta: ante la duda, se instala.
function laTieneLaMemoria(orden) {
  const { status, stdout } = spawnSync(enSeco(orden), {
    cwd: raiz,
    shell: true,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    const { tasks } = JSON.parse(stdout.slice(stdout.indexOf("{")));
    const suyas = tasks.filter((t) => t.task === "e2e" && t.command !== "<NONEXISTENT>");
    return status === 0 && suyas.length > 0 && suyas.every((t) => t.cache.status === "HIT");
  } catch {
    return false;
  }
}

function faltaNavegador(id) {
  const parte = todas.find((p) => p.id === id);
  if (!parte) {
    console.error(`«${id}» no es una parte.`);
    return 2;
  }
  escribirTurbo();
  const deE2e = parte.ordenes.filter((orden) => orden.startsWith("turbo run e2e "));
  console.log(deE2e.every(laTieneLaMemoria) ? "no" : "si");
  return 0;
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
const nacioEn = (carpeta) =>
  existsSync(join(carpeta, NACIO)) ? readFileSync(join(carpeta, NACIO), "utf8") : undefined;

function esVigente(carpeta) {
  if (!carpeta) {
    console.error("Use: node herramientas/reparto.mjs vigente <carpeta con la memoria bajada>");
    return 2;
  }
  const sirve = vigente(nacioEn(carpeta), Math.floor(Date.now() / 1000));
  if (!sirve) console.log(`Esa memoria no sirve: no tiene fecha, o pasó de ${VIGENCIA_H} horas.`);
  return sirve ? 0 : 1;
}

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
  const nacieron = bajadas.map((bajada) => nacimiento(nacioEn(join(carpeta, bajada))));
  if (nacieron.includes(null)) {
    console.log("No se guarda memoria: la de alguna parte no dice cuándo nació.");
    return 0;
  }
  const destino = resolve(raiz, process.env.TURBO_CACHE_DIR ?? join(".turbo", "cache"));
  for (const bajada of bajadas) cpSync(join(carpeta, bajada), destino, { recursive: true });
  // La más vieja manda: la memoria junta no puede parecer más nueva de lo que es.
  writeFileSync(join(destino, NACIO), String(Math.min(...nacieron)));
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
  "falta-navegador": faltaNavegador,
  correr,
  vigente: esVigente,
  memoria: juntarMemoria,
  juntar: juntarPartes,
};
const orden = ordenes[process.argv[2]];
if (!orden) {
  console.error(
    "Use: node herramientas/reparto.mjs matriz | falta-navegador <parte> | correr <parte> | vigente <carpeta> | memoria <carpeta> | juntar <carpeta>",
  );
  process.exit(2);
}
process.exit(orden(process.argv[3]));
