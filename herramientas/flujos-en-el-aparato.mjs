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
// él, el único que esté abierto, y le pone la zona solo a él: no toca la hora de
// la Mac ni pide su clave.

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
const { correrLasCorridas, leerCorridas, simuladorAbierto } = await import(
  "./flujos-en-el-aparato.ts"
);
const { escribirFlujos } = await import("./flujos-corridos.ts");

/** El simulador que dice SIMULADOR o, sin él, el único que esté abierto. */
function elSimulador() {
  if (process.env.SIMULADOR) return process.env.SIMULADOR;
  try {
    return simuladorAbierto(leer(["xcrun", "simctl", "list", "devices", "booted", "-j"]));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

function leer([programa, ...argumentos]) {
  return spawnSync(programa, argumentos, { cwd: raiz, encoding: "utf8" }).stdout ?? "";
}

const app = "aplicaciones/movil";
const { pasaron, informes } = correrLasCorridas({
  plataforma,
  corridas: leerCorridas(readFileSync(join(raiz, "herramientas/corridas-de-flujos.json"), "utf8")),
  app,
  // Una carpeta nueva cada vez: un informe viejo no pasa por el de hoy.
  salida: mkdtempSync(join(process.env.RUNNER_TEMP ?? tmpdir(), "informes-de-maestro-")),
  simulador: plataforma === "ios" ? elSimulador() : undefined,
  entorno: process.env,
  aparato: {
    correr([programa, ...argumentos], entorno = {}) {
      console.log(`$ ${[programa, ...argumentos].join(" ")}`);
      const opciones = { cwd: raiz, stdio: "inherit", env: { ...process.env, ...entorno } };
      return spawnSync(programa, argumentos, opciones).status === 0;
    },
    leer,
    esperar: () => spawnSync("sleep", ["1"]),
    leerInforme: (ruta) => (existsSync(ruta) ? readFileSync(ruta, "utf8") : null),
    decir: (texto) => console.log(texto),
  },
});

escribirFlujos(resolve(raiz, app), informes);
if (!pasaron) {
  console.error("\nAlguna corrida de los flujos falló: lo dice el informe de arriba.");
  process.exit(1);
}
