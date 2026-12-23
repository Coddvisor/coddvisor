// La orden de «e2e» de un paquete que corre su punta a punta en trozos:
//
//   node herramientas/e2e-en-trozos.mjs <carpeta del paquete> <trozos>
//
// Cada línea lleva adelante el número de su trozo. Termina bien solo si todos
// terminaron bien. Con «--shard=2/3» corre lo de esa máquina, también en trozos;
// con otros argumentos (un archivo, --grep) corre un solo Playwright con ellos. La lógica está en e2e-en-trozos.ts, con su prueba.

import { spawn } from "node:child_process";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { juntarTrozos, numeros, ordenes } from "./e2e-en-trozos.ts";

const [carpeta = ".", cuantos, ...argumentos] = process.argv.slice(2);
const trozos = Number(cuantos);
const todas = ordenes(trozos, argumentos);
const suyos = numeros(trozos, argumentos);

function correr(orden, numero) {
  return new Promise((terminar) => {
    const solo = suyos.length === 0;
    const proceso = spawn("playwright", orden, {
      cwd: resolve(carpeta),
      stdio: solo ? "inherit" : ["ignore", "pipe", "pipe"],
    });
    for (const salida of [proceso.stdout, proceso.stderr]) {
      if (salida) {
        createInterface({ input: salida }).on("line", (linea) =>
          console.log(`[${numero}] ${linea}`),
        );
      }
    }
    proceso.on("error", (error) => {
      console.error(`[${numero}] ${error.message}`);
      terminar(1);
    });
    proceso.on("close", (codigo) => terminar(codigo ?? 1));
  });
}

const salidas = await Promise.all(todas.map((orden, i) => correr(orden, suyos[i])));
if (suyos.length > 0) juntarTrozos(join(resolve(carpeta), "playwright.config.ts"), suyos);
process.exit(salidas.every((codigo) => codigo === 0) ? 0 : 1);
