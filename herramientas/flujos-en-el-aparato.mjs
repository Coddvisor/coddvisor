// Corre los flujos de la app en el aparato que ya está arrancado, una vez por
// corrida de herramientas/corridas-de-flujos.json, y deja sus resultados en el
// archivo -flujos.json de la app (herramientas/flujos-corridos.ts). Lo llaman
// el trabajo «App en Android» de cimientos.yml y app-iphone.yml:
//
//   node herramientas/flujos-en-el-aparato.mjs <android|ios>
//
// Corre las tres aunque una falle, para que el informe las vea todas, y termina
// con error si alguna falló. Lee la zona que quedó: si no es la de la corrida,
// esa corrida no vale. En el iPhone usa el simulador que dice SIMULADOR o, sin
// él, el que esté abierto, y le pone la zona solo a él: no toca la hora de la
// Mac ni pide su clave.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const plataforma = process.argv[2];
if (plataforma !== "android" && plataforma !== "ios") {
  console.error("Uso: node herramientas/flujos-en-el-aparato.mjs <android|ios>");
  process.exit(1);
}
const {
  entornoDeMaestro,
  esLaZona,
  leerCorridas,
  ordenes,
  permisoDelEnlace,
  quitarLaZona,
  zonaQueQuedo,
} = await import("./flujos-en-el-aparato.ts");
const { escribirFlujos } = await import("./flujos-corridos.ts");

const app = "aplicaciones/movil";
// Una carpeta nueva cada vez: un informe viejo no pasa por el de hoy.
const salida = mkdtempSync(join(process.env.RUNNER_TEMP ?? tmpdir(), "informes-de-maestro-"));
const corridas = leerCorridas(
  readFileSync(join(raiz, "herramientas/corridas-de-flujos.json"), "utf8"),
);
const simulador = process.env.SIMULADOR ?? "booted";
const pasos = ordenes(plataforma, corridas, { app, salida, simulador });

function correr([programa, ...argumentos], entorno = {}) {
  console.log(`$ ${[programa, ...argumentos].join(" ")}`);
  return (
    spawnSync(programa, argumentos, {
      cwd: raiz,
      stdio: "inherit",
      env: { ...process.env, ...entorno },
    }).status === 0
  );
}

let pasaron = true;
if (plataforma === "ios") correr(permisoDelEnlace(simulador));
for (const paso of pasos) {
  console.log(`\n== ${paso.corrida.nombre} (${paso.corrida.pais}, ${paso.corrida.zona})`);
  // Poner la zona termina bien aunque no cambie: se lee la que quedó, y se
  // espera un segundo entre una lectura y la siguiente.
  correr(paso.zona);
  const [programa, ...argumentos] = paso.comprobar;
  const leida = zonaQueQuedo(
    paso.corrida.zona,
    () => spawnSync(programa, argumentos, { cwd: raiz, encoding: "utf8" }).stdout ?? "",
    () => spawnSync("sleep", ["1"]),
  );
  if (!esLaZona(leida, paso.corrida.zona)) {
    console.error(
      `El aparato quedó en «${leida}», no en ${paso.corrida.zona}: la corrida no vale.`,
    );
    pasaron = false;
    continue;
  }
  if (!correr(paso.maestro, entornoDeMaestro(plataforma, process.env))) pasaron = false;
}
if (plataforma === "ios") correr(quitarLaZona(simulador));

escribirFlujos(
  resolve(raiz, app),
  pasos.map((p) => p.informe).filter((informe) => existsSync(informe)),
);
if (!pasaron) {
  console.error("\nAlguna corrida de los flujos falló: lo dice el informe de arriba.");
  process.exit(1);
}
