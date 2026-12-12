// Lo que el trabajo «App en Android» de GitHub decide antes de compilar nada:
// si corre los flujos de la app, si usa los que guardó main o si no hay app
// (herramientas/correr-flujos.ts). Escribe las líneas para $GITHUB_OUTPUT:
//
//   node herramientas/correr-flujos.mjs <salida de turbo run flujos --dry=json> <huellas de main>
//
// <huellas de main> tiene una línea por resultado de flujos que guardó main:
// «<huella> <número de la corrida>».

import { readFileSync } from "node:fs";

const [enSeco, deMain] = process.argv.slice(2);
if (enSeco === undefined || deMain === undefined) {
  console.error("Uso: node herramientas/correr-flujos.mjs <en-seco.json> <huellas-de-main.txt>");
  process.exit(1);
}
const { decidirFlujos } = await import("./correr-flujos.ts");

const guardadas = new Map(
  readFileSync(deMain, "utf8")
    .split("\n")
    .map((linea) => linea.trim().split(/\s+/))
    .filter(([huella, corrida]) => huella && corrida)
    .map(([huella, corrida]) => [huella, corrida]),
);
const decision = decidirFlujos(readFileSync(enSeco, "utf8"), [...guardadas.keys()]);
const estado = decision.corre ? "corren" : decision.deMain.length > 0 ? "de-main" : "sin-app";

console.log(`corre=${decision.corre}`);
console.log(`estado=${estado}`);
console.log(`de_main=${decision.deMain.map((h) => `${h}:${guardadas.get(h)}`).join(" ")}`);
console.log(`motivo=${decision.motivo}`);
