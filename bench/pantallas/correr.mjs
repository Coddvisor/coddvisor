// Mide cada versión de la pantalla de caja en Chromium: cuándo se ve la lista y
// cuánto tarda cada tecla, cada toque y cada desplazamiento hasta el cuadro pintado.
//
// Uso:
//   node pantallas/correr.mjs --etiqueta=x1 --rep=3
//   comun/con-freno.sh 4 node pantallas/correr.mjs --etiqueta=x4 --rep=5
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { arrancar } from "../comun/servidor.mjs";
import { MARCOS } from "./armar.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
const etiqueta = args.etiqueta ?? "x1";
const rep = Number(args.rep ?? 3);
const marcos = (args.marcos ?? Object.keys(MARCOS).join(",")).split(",");

function resumen(ms) {
  if (ms.length === 0) return null;
  const o = [...ms].sort((a, b) => a - b);
  const p = (q) => +o[Math.min(o.length - 1, Math.floor(q * o.length))].toFixed(1);
  return { n: o.length, p50: p(0.5), p95: p(0.95), max: +o[o.length - 1].toFixed(1) };
}

const { servidor, url } = await arrancar();
const navegador = await chromium.launch();
const salida = { fecha: new Date().toISOString(), chromium: navegador.version(), etiqueta, rep, marcos: {} };

for (const marco of marcos) {
  const muestras = { listo: [], input: [], fila: [], celda: [], scroll: [] };
  for (let i = 0; i < rep; i++) {
    const contexto = await navegador.newContext({ viewport: { width: 1024, height: 900 } });
    const p = await contexto.newPage();
    await p.goto(`${url}/pantallas/dist/${marco}/index.html`);
    await p.waitForFunction(() => window.__listo !== null, null, { timeout: 60_000 });
    muestras.listo.push(await p.evaluate(() => window.__listo));
    // Escribir como una cajera: una tecla cada 150 ms.
    await p.type("input", "pol", { delay: 150 });
    await p.fill("input", "");
    await p.type("input", "azul m", { delay: 150 });
    await p.fill("input", "");
    await p.waitForTimeout(200);
    // Desplazar la lista.
    for (const y of [1200, 9600, 48000, 120000, 2400]) {
      await p.$eval(".lista", (el, v) => { el.scrollTop = v; }, y);
      await p.waitForTimeout(120);
    }
    // Elegir prendas y agregar a la venta.
    for (let k = 0; k < 4; k++) {
      await p.locator(".fila").nth(2 + k).click();
      await p.waitForTimeout(100);
      const celdas = p.locator("button[data-celda]:not([disabled])");
      const n = await celdas.count();
      for (let c = 0; c < Math.min(5, n); c++) {
        await celdas.nth(c).click();
        await p.waitForTimeout(100);
      }
    }
    await p.waitForTimeout(300);
    const medidas = await p.evaluate(() => window.__medidas);
    for (const m of medidas) if (muestras[m.tipo]) muestras[m.tipo].push(m.ms);
    const totalTexto = await p.textContent(".total");
    if (i === 0) console.log(marco, "carrito:", totalTexto);
    await contexto.close();
  }
  salida.marcos[marco] = Object.fromEntries(Object.entries(muestras).map(([k, v]) => [k, resumen(v)]));
  console.log(marco, JSON.stringify(salida.marcos[marco]));
}

await navegador.close();
servidor.close();
mkdirSync(`${RAIZ}resultados`, { recursive: true });
writeFileSync(`${RAIZ}resultados/pantallas-${etiqueta}.json`, JSON.stringify(salida, null, 2));
