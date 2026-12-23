// Corre los flujos de la app en el aparato que ya está arrancado, una vez por
// corrida de herramientas/corridas-de-flujos.json, y deja sus resultados en el
// archivo -flujos.json de la app (herramientas/flujos-corridos.ts). Lo llaman
// el trabajo «App en Android» de cimientos.yml y app-iphone.yml:
//
//   node herramientas/flujos-en-el-aparato.mjs <android|ios>
//
// Corre las tres aunque una falle, para que el informe las vea todas, y termina
// con error si alguna falló. Lee la zona que quedó: si no es la de la corrida,
// esa corrida no vale. En el iPhone, en GitHub, cambia la zona de la Mac y
// vuelve a arrancar el simulador que dice SIMULADOR (por confirmar en T31). En
// la computadora de quien trabaja no toca la zona ni pide su clave: corre solo
// las corridas de la zona de esa Mac, en el simulador que ya está abierto, y
// dice cuáles quedan para GitHub.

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
const { corridasDeAqui, entornoDeMaestro, esLaZona, leerCorridas, ordenes, zonaQueQuedo } =
  await import("./flujos-en-el-aparato.ts");
const { escribirFlujos } = await import("./flujos-corridos.ts");

const app = "aplicaciones/movil";
const salida = join(process.env.RUNNER_TEMP ?? raiz, "informes-de-maestro");
mkdirSync(salida, { recursive: true });
const todas = leerCorridas(
  readFileSync(join(raiz, "herramientas/corridas-de-flujos.json"), "utf8"),
);
// Solo GitHub le cambia la zona a su Mac, que es de usar y tirar.
const aqui = plataforma === "ios" && process.env.GITHUB_ACTIONS !== "true";
let corridas = todas;
if (aqui) {
  const leida = spawnSync("readlink", ["/etc/localtime"], { encoding: "utf8" }).stdout ?? "";
  const { corren, quedan } = corridasDeAqui(todas, leida);
  for (const corrida of quedan) {
    console.log(
      `Queda para GitHub: ${corrida.nombre} (${corrida.zona}). Aquí no se cambia la zona de la Mac.`,
    );
  }
  if (corren.length === 0) {
    console.error(
      `Ninguna corrida es de la zona de esta Mac («${leida.trim()}»): no hay nada que correr aquí.`,
    );
    process.exit(1);
  }
  corridas = corren;
}
const opciones = { app, salida, sinCambiarLaZona: aqui };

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
for (const paso of ordenes(plataforma, corridas, opciones)) {
  console.log(`\n== ${paso.corrida.nombre} (${paso.corrida.pais}, ${paso.corrida.zona})`);
  const simulador = process.env.SIMULADOR ?? "booted";
  const reinicia = plataforma === "ios" && paso.zona.length > 0;
  if (reinicia) correr(["xcrun", "simctl", "shutdown", "all"]);
  // Poner la zona termina bien aunque no cambie, y en la Mac de GitHub termina
  // antes de que cambie: se lee la que quedó, y se espera un segundo entre una
  // lectura y la siguiente. Sin zona que poner, alcanza con una lectura.
  if (paso.zona.length > 0) correr(paso.zona);
  const [programa, ...argumentos] = paso.comprobar;
  const leida = zonaQueQuedo(
    paso.corrida.zona,
    () => spawnSync(programa, argumentos, { cwd: raiz, encoding: "utf8" }).stdout ?? "",
    () => spawnSync("sleep", ["1"]),
    paso.zona.length > 0 ? undefined : 1,
  );
  if (!esLaZona(leida, paso.corrida.zona)) {
    console.error(
      `El aparato quedó en «${leida}», no en ${paso.corrida.zona}: la corrida no vale.`,
    );
    pasaron = false;
    continue;
  }
  if (reinicia) {
    correr(["xcrun", "simctl", "boot", simulador]);
    correr(["xcrun", "simctl", "bootstatus", simulador, "-b"]);
  }
  if (!correr(paso.maestro, entornoDeMaestro(plataforma, process.env))) pasaron = false;
}

const informes = ordenes(plataforma, corridas, opciones)
  .map((p) => p.informe)
  .filter((informe) => existsSync(informe));
escribirFlujos(resolve(raiz, app), informes);
if (!pasaron) {
  console.error("\nAlguna corrida de los flujos falló: lo dice el informe de arriba.");
  process.exit(1);
}
