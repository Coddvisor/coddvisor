// Corre la medición de bases en Chromium (Playwright) y guarda el resultado en
// bench/resultados/sqlite-<etiqueta>.json.
//
// Uso:
//   node sqlite/correr.mjs --etiqueta=x1
//   comun/con-freno.sh 4 node sqlite/correr.mjs --etiqueta=x4     (CPU a 1/4, página y Worker)
// Opciones: --motores=sqlite-sahpool,pglite-idb  --rep=3
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gzipSync, brotliCompressSync, constants } from "node:zlib";
import { fileURLToPath } from "node:url";
import { arrancar } from "../comun/servidor.mjs";
import { MOTORES } from "./motores.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const RAIZ = fileURLToPath(new URL("..", import.meta.url));

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
const etiqueta = args.etiqueta ?? "x1";
const rep = Number(args.rep ?? 1);
const nombres = (args.motores ?? [...Object.keys(MOTORES), "indexeddb-relaxed", "indexeddb-strict"].join(",")).split(",");

function tamanos(rutas) {
  let crudo = 0, gzip = 0, brotli = 0;
  for (const r of rutas) {
    const b = readFileSync(r);
    crudo += b.length;
    gzip += gzipSync(b, { level: 9 }).length;
    brotli += brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length;
  }
  const kib = (n) => +(n / 1024).toFixed(1);
  return { archivos: rutas.map((r) => r.replace(RAIZ, "")), crudo_kib: kib(crudo), gzip_kib: kib(gzip), brotli_kib: kib(brotli) };
}

const normal = await arrancar();
const aislado = await arrancar({ aislar: true });
const navegador = await chromium.launch();
const version = navegador.version();
const salida = { fecha: new Date().toISOString(), chromium: version, etiqueta, rep, resultados: {} };

for (const motor of nombres) {
  const aislar = MOTORES[motor]?.aislar ?? false;
  const base = aislar ? aislado.url : normal.url;
  salida.resultados[motor] = { descripcion: MOTORES[motor]?.descripcion ?? `IndexedDB a secas, durabilidad ${motor.split("-")[1]}`, corridas: [] };
  for (let i = 0; i < rep; i++) {
    const contexto = await navegador.newContext();
    const pagina = await contexto.newPage();
    const cargados = new Set();
    pagina.on("response", (r) => {
      const u = new URL(r.url());
      if (u.pathname.startsWith("/node_modules/") || u.pathname.startsWith("/sqlite/")) cargados.add(RAIZ + u.pathname.slice(1));
    });
    const errores = [];
    pagina.on("console", (m) => { if (m.type() === "error") errores.push(m.text().slice(0, 300)); });
    try {
      await pagina.goto(`${base}/sqlite/pagina.html`);
      const medir = await pagina.evaluate((m) => window.pedir({ accion: "medir", motor: m }), motor);
      const persistencia = await pagina.evaluate(() => window.persistencia());
      let ida_y_vuelta = null;
      if (!motor.startsWith("indexeddb")) {
        const codigos = (await import("./datos.mjs")).generar().filter((_, k) => k % 50 === 0).map((v) => v.codigo);
        ida_y_vuelta = await pagina.evaluate((c) => window.idaYVuelta(c), codigos);
      }
      // Segunda apertura: la base ya existe (como abrir la caja al día siguiente).
      let arranque = null;
      if (motor !== "sqlite-memoria") {
        await pagina.reload();
        arranque = await pagina.evaluate((m) => window.pedir({ accion: "arrancar", motor: m }), motor);
      }
      const corrida = { ...medir, ida_y_vuelta, arranque, persistencia: { persisted: persistencia.persisted, aislado: persistencia.crossOriginIsolated } };
      if (i === 0) corrida.descarga = tamanos([...cargados].filter((r) => !r.includes("/sqlite/") || r.endsWith(".wasm")));
      salida.resultados[motor].corridas.push(corrida);
      console.log(motor, i, JSON.stringify({ abrir: medir.abrir_ms?.toFixed?.(1), sembrar: medir.sembrar_ms?.toFixed?.(1), codigo: medir.por_codigo?.p50, vender: medir.vender, arranque }));
    } catch (error) {
      salida.resultados[motor].corridas.push({ error: String(error).slice(0, 500), consola: errores });
      console.log(motor, i, "ERROR", String(error).slice(0, 300), errores.slice(0, 3));
    }
    await contexto.close();
  }
}

await navegador.close();
normal.servidor.close();
aislado.servidor.close();
mkdirSync(RAIZ + "resultados", { recursive: true });
writeFileSync(`${RAIZ}resultados/sqlite-${etiqueta}.json`, JSON.stringify(salida, null, 2));
console.log("guardado", `resultados/sqlite-${etiqueta}.json`);
