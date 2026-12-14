// Corre los flujos de la app en el aparato que ya está arrancado, una vez por
// corrida de herramientas/corridas-de-flujos.json, y deja sus resultados en el
// archivo -flujos.json de la app (herramientas/flujos-corridos.ts). Lo llaman
// el trabajo «App en Android» de cimientos.yml y app-iphone.yml:
//
//   node herramientas/flujos-en-el-aparato.mjs <android|ios>
//
// Corre las tres aunque una falle, para que el informe las vea todas, y termina
// con error si alguna falló. Lee la zona que quedó: si no es la de la corrida,
// esa corrida no vale. En el iPhone, cambia la zona de la Mac y vuelve a
// arrancar el simulador que dice SIMULADOR (por confirmar en T31).

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const plataforma = process.argv[2];
if (plataforma !== "android" && plataforma !== "ios") {
  console.error("Uso: node herramientas/flujos-en-el-aparato.mjs <android|ios>");
  process.exit(1);
}
const { leerCorridas, ordenes } = await import("./flujos-en-el-aparato.ts");
const { escribirFlujos } = await import("./flujos-corridos.ts");

const app = "aplicaciones/movil";
const salida = join(process.env.RUNNER_TEMP ?? raiz, "informes-de-maestro");
mkdirSync(salida, { recursive: true });
const corridas = leerCorridas(
  readFileSync(join(raiz, "herramientas/corridas-de-flujos.json"), "utf8"),
);

function correr([programa, ...argumentos]) {
  console.log(`$ ${[programa, ...argumentos].join(" ")}`);
  return spawnSync(programa, argumentos, { cwd: raiz, stdio: "inherit" }).status === 0;
}

let todas = true;
for (const paso of ordenes(plataforma, corridas, { app, salida })) {
  console.log(`\n== ${paso.corrida.nombre} (${paso.corrida.pais}, ${paso.corrida.zona})`);
  const simulador = process.env.SIMULADOR ?? "booted";
  if (plataforma === "ios") correr(["xcrun", "simctl", "shutdown", "all"]);
  // Poner la zona termina bien aunque no cambie: se lee la que quedó.
  correr(paso.zona);
  const [programa, ...argumentos] = paso.comprobar;
  const leida = spawnSync(programa, argumentos, { cwd: raiz, encoding: "utf8" }).stdout ?? "";
  if (!leida.includes(paso.corrida.zona)) {
    console.error(
      `El aparato quedó en «${leida.trim()}», no en ${paso.corrida.zona}: la corrida no vale.`,
    );
    todas = false;
    continue;
  }
  if (plataforma === "ios") {
    correr(["xcrun", "simctl", "boot", simulador]);
    correr(["xcrun", "simctl", "bootstatus", simulador, "-b"]);
  }
  if (!correr(paso.maestro)) todas = false;
}

const informes = ordenes(plataforma, corridas, { app, salida })
  .map((p) => p.informe)
  .filter((informe) => existsSync(informe));
escribirFlujos(resolve(raiz, app), informes);
if (!todas) {
  console.error("\nAlguna corrida de los flujos falló: lo dice el informe de arriba.");
  process.exit(1);
}
