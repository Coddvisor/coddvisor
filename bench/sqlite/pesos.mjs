// Lo que cada motor baja la primera vez, con su JavaScript minificado por
// esbuild 0.28.2 (como quedaría en la caja armada). Guarda resultados/sqlite-pesos.json.
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync, brotliCompressSync, constants } from "node:zlib";
import { fileURLToPath } from "node:url";

const NM = fileURLToPath(new URL("../node_modules/", import.meta.url));
const RES = fileURLToPath(new URL("../resultados/", import.meta.url));
const min = (f) => Buffer.from(buildSync({ entryPoints: [NM + f], bundle: true, minify: true, format: "esm", write: false, logLevel: "silent" }).outputFiles[0].contents);
const crudo = (f) => readFileSync(NM + f);
const kib = (n) => +(n / 1024).toFixed(1);
const gz = (b) => gzipSync(b, { level: 9 }).length;
const br = (b) => brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length;
function pesar(partes) {
  const bs = partes.map(([f, minificar]) => (minificar ? min(f) : crudo(f)));
  return { archivos: partes.map(([f, m]) => (m ? `${f} (minificado)` : f)), crudo_kib: kib(bs.reduce((s, b) => s + b.length, 0)), gzip_kib: kib(bs.reduce((s, b) => s + gz(b), 0)), brotli_kib: kib(bs.reduce((s, b) => s + br(b), 0)) };
}
const S = "@sqlite.org/sqlite-wasm/dist/";
const W = "@journeyapps/wa-sqlite/dist/";
const P = "@electric-sql/pglite/dist/";
const salida = {
  fecha: new Date().toISOString(),
  esbuild: "0.28.2",
  motores: {
    "sqlite oficial, opfs-sahpool": pesar([[S + "sqlite3.wasm", false], [S + "index.mjs", true]]),
    "sqlite oficial, opfs y opfs-wl (suman su Worker auxiliar)": pesar([[S + "sqlite3.wasm", false], [S + "index.mjs", true], [S + "sqlite3-opfs-async-proxy.js", true]]),
    "wa-sqlite síncrono (OPFSCoopSyncVFS)": pesar([[W + "wa-sqlite.wasm", false], [W + "wa-sqlite.mjs", true]]),
    "wa-sqlite asíncrono (IDBBatchAtomicVFS)": pesar([[W + "wa-sqlite-async.wasm", false], [W + "wa-sqlite-async.mjs", true]]),
    "PGlite 0.5.17 (sin su JavaScript)": pesar([[P + "pglite.wasm", false], [P + "pglite.data", false], [P + "initdb.wasm", false]]),
  },
};
for (const [m, v] of Object.entries(salida.motores)) console.log(m, v.crudo_kib, v.gzip_kib, v.brotli_kib);
writeFileSync(RES + "sqlite-pesos.json", JSON.stringify(salida, null, 2));
