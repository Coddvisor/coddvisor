// Lo que el trabajo «App en Android» de GitHub decide antes de compilar nada:
// si corre los flujos de la app, si usa los que guardó main o si no hay app
// (herramientas/correr-flujos.ts). Escribe las líneas para $GITHUB_OUTPUT:
//
//   node herramientas/correr-flujos.mjs <salida de turbo run flujos --dry=json> <huellas de main> [sin-app]
//
// <huellas de main> tiene una línea por resultado de flujos que guardó main:
// «<huella> <número de la corrida>».

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const [enSeco, deMain, sinApp] = process.argv.slice(2);
if (enSeco === undefined || deMain === undefined) {
  console.error("Uso: node herramientas/correr-flujos.mjs <en-seco.json> <huellas-de-main.txt>");
  process.exit(1);
}
const { decidirFlujos, huellasDeFlujos } = await import("./correr-flujos.ts");
const { leerPausaDeFlujos, RUTA_DE_LA_PAUSA } = await import("./flujos-en-pausa.ts");

// La pausa, de main, como el candado: una solicitud no se pausa a sí misma.
// Sin origin/main o sin el archivo en main, no hay pausa. Una pausa mal escrita frena.
let textoDeLaPausa;
try {
  textoDeLaPausa = execFileSync("git", ["show", `origin/main:${RUTA_DE_LA_PAUSA}`], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
} catch {
  textoDeLaPausa = undefined;
}
const pausa = textoDeLaPausa === undefined ? null : leerPausaDeFlujos(textoDeLaPausa);

// GitHub las lista de la más nueva a la más vieja: con la misma huella, se queda
// la más nueva.
const guardadas = new Map();
for (const linea of readFileSync(deMain, "utf8").split("\n")) {
  const [huella, corrida] = linea.trim().split(/\s+/);
  if (huella && corrida && !guardadas.has(huella)) guardadas.set(huella, corrida);
}
const texto = readFileSync(enSeco, "utf8");
const decision = decidirFlujos(texto, [...guardadas.keys()], pausa, sinApp !== "sin-app");
const huellas = huellasDeFlujos(texto) ?? [];
const estado = decision.corre
  ? "corren"
  : decision.deMain.length > 0
    ? "de-main"
    : huellas.length > 0
      ? "en-pausa"
      : pausa !== null && sinApp !== "sin-app"
        ? "en-pausa"
        : "sin-app";

// Cada valor en una sola línea: un salto de línea escribiría otra salida.
const linea = (texto) => String(texto).replace(/[\r\n]+/g, " ");
console.log(`corre=${decision.corre}`);
console.log(`estado=${estado}`);
console.log(`de_main=${decision.deMain.map((h) => `${h}:${guardadas.get(h)}`).join(" ")}`);
console.log(`motivo=${linea(decision.motivo)}`);
console.log(`huellas=${huellas.join(" ")}`);
// La pausa que vio este trabajo, en una línea: la verificación usa esta misma.
console.log(`pausa=${JSON.stringify(pausa)}`);
