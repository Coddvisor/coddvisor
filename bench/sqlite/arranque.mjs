// ¿opfs-sahpool borra la base si su arranque falla? Se crea una base con 100 ventas,
// se simula un error pasajero al abrir un archivo durante la instalación del VFS, y
// se vuelve a abrir. Con y sin preserveOnInitFailure (SQLite 3.54.1).
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { arrancar } from "../comun/servidor.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const { servidor, url } = await arrancar();
const navegador = await chromium.launch();
const salida = { fecha: new Date().toISOString(), sqlite: "3.54.1-build1", casos: {} };
for (const preservar of ["0", "1"]) {
  const ctx = await navegador.newContext();
  const p = await ctx.newPage();
  await p.goto(`${url}/sqlite/arranque.html`);
  const crear = await p.evaluate(([a, b]) => window.paso(a, b), ["crear", preservar]);
  const fallar = await p.evaluate(([a, b]) => window.paso(a, b), ["fallar", preservar]);
  const contar = await p.evaluate(([a, b]) => window.paso(a, b), ["contar", preservar]);
  const nombre = preservar === "1" ? "con preserveOnInitFailure" : "por omisión";
  salida.casos[nombre] = { crear, fallar, despues: contar };
  console.log(nombre, JSON.stringify(salida.casos[nombre]));
  await ctx.close();
}
await navegador.close();
servidor.close();
writeFileSync(`${RAIZ}resultados/arranque-fallido.json`, JSON.stringify(salida, null, 2));
