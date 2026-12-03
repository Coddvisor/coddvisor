// Resume los JSON de resultados/ en tablas Markdown para el informe.
// Para cada motor toma la mediana de las corridas (p50 de cada corrida).
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const R = fileURLToPath(new URL("resultados/", import.meta.url));
const leer = (n) => (existsSync(R + n) ? JSON.parse(readFileSync(R + n, "utf8")) : null);
const med = (xs) => {
  const o = xs.filter((x) => typeof x === "number").sort((a, b) => a - b);
  return o.length ? o[Math.floor(o.length / 2)] : null;
};
const f = (x, d = 1) => (x === null || x === undefined ? "—" : Number(x).toFixed(d));

function tablaSqlite(...archivos) {
  const motores = {};
  for (const a of archivos) {
    const j = leer(a);
    if (!j) continue;
    for (const [m, v] of Object.entries(j.resultados)) motores[m] = v;
  }
  const filas = ["| Motor | Abrir (ms) | Sembrar 5,000 (ms) | Por código p50 (ms) | Prefijo p50 | Contiene p50 | FTS p50 | Grilla p50 | Vender p50 (ms) | Vender p95 (ms) | Reabrir hasta 1.ª consulta (ms) | Ida y vuelta p50 (ms) |", "|---|---|---|---|---|---|---|---|---|---|---|---|"];
  for (const [m, v] of Object.entries(motores)) {
    const c = v.corridas.filter((x) => !x.error);
    if (c.length === 0) {
      filas.push(`| ${m} | error: ${v.corridas[0]?.error?.slice(0, 80)} |`);
      continue;
    }
    const g = (fn) => med(c.map(fn));
    filas.push(`| ${m} | ${f(g((x) => x.abrir_ms), 0)} | ${f(g((x) => x.sembrar_ms), 0)} | ${f(g((x) => x.por_codigo?.p50), 2)} | ${f(g((x) => x.prefijo?.p50), 2)} | ${f(g((x) => x.contiene?.p50), 2)} | ${f(g((x) => x.fts?.p50), 2)} | ${f(g((x) => x.grilla?.p50), 2)} | ${f(g((x) => x.vender?.p50))} | ${f(g((x) => x.vender?.p95))} | ${f(g((x) => x.arranque ? x.arranque.abrir_ms + x.arranque.primera_consulta_ms : null), 0)} | ${f(g((x) => x.ida_y_vuelta?.p50), 2)} |`);
  }
  return filas.join("\n");
}

function tablaDescarga(...archivos) {
  const filas = ["| Motor | Archivos | Crudo (KiB) | gzip (KiB) | brotli (KiB) |", "|---|---|---|---|---|"];
  const vistos = new Set();
  for (const a of archivos) {
    const j = leer(a);
    if (!j) continue;
    for (const [m, v] of Object.entries(j.resultados)) {
      const d = v.corridas.find((x) => x.descarga)?.descarga;
      if (!d || vistos.has(m)) continue;
      vistos.add(m);
      filas.push(`| ${m} | ${d.archivos.length} | ${d.crudo_kib} | ${d.gzip_kib} | ${d.brotli_kib} |`);
    }
  }
  return filas.join("\n");
}

function tablaPantallas(archivo) {
  const j = leer(archivo);
  const pesos = leer("pantallas-pesos.json")?.pesos ?? {};
  if (!j) return "(sin datos)";
  const filas = ["| Versión | JavaScript gzip (KiB) | JavaScript brotli (KiB) | Lista visible (ms) | Tecla p50 / p95 (ms) | Elegir prenda p50 / p95 (ms) | Agregar a la venta p50 / p95 (ms) | Desplazar p50 / p95 (ms) |", "|---|---|---|---|---|---|---|---|"];
  for (const [m, v] of Object.entries(j.marcos)) {
    const par = (x) => (x ? `${f(x.p50)} / ${f(x.p95)}` : "—");
    filas.push(`| ${m} | ${pesos[m]?.gzip_kib ?? "—"} | ${pesos[m]?.brotli_kib ?? "—"} | ${f(v.listo?.p50, 0)} | ${par(v.input)} | ${par(v.fila)} | ${par(v.celda)} | ${par(v.scroll)} |`);
  }
  return filas.join("\n");
}

function tablaDurabilidad() {
  const j = leer("durabilidad.json");
  if (!j) return "(sin datos)";
  const filas = ["| Modo | Cierres | Ventas confirmadas | Perdidas | A medias | Base dañada | Errores al abrir |", "|---|---|---|---|---|---|---|"];
  for (const [m, v] of Object.entries(j.modos)) filas.push(`| ${m} | ${v.ciclos} | ${v.confirmadas} | ${v.perdidas} | ${v.incompletas} | ${v.integridad_mala} | ${v.errores.length} |`);
  return filas.join("\n");
}

const que = process.argv[2] ?? "todo";
if (que === "todo" || que === "sqlite") {
  console.log("### Sin freno\n\n" + tablaSqlite("sqlite-x1.json", "sqlite-x1-pglite.json"));
  console.log("\n### Freno 4x\n\n" + tablaSqlite("sqlite-x4.json", "sqlite-x4-pglite.json"));
  console.log("\n### Descarga\n\n" + tablaDescarga("sqlite-x1.json", "sqlite-x1-pglite.json"));
}
if (que === "todo" || que === "pantallas") {
  console.log("\n### Pantallas sin freno\n\n" + tablaPantallas("pantallas-x1.json"));
  console.log("\n### Pantallas freno 4x\n\n" + tablaPantallas("pantallas-x4.json"));
}
if (que === "todo" || que === "durabilidad") console.log("\n### Durabilidad\n\n" + tablaDurabilidad());
