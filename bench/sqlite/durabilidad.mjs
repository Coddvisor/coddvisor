// Prueba de cierre brusco: vende sin parar, mata el navegador entero con SIGKILL
// (todos sus procesos a la vez) en un momento al azar, lo vuelve a abrir y revisa:
// - que la base esté íntegra (PRAGMA integrity_check),
// - que TODA venta cuya confirmación llegó a este programa siga ahí,
// - que no haya ventas a medias (sin sus 3 líneas o sin su comando).
//
// Simula cerrar la app a la fuerza o que el sistema la mate. No simula un corte de
// batería: en Linux lo escrito queda en la memoria del sistema operativo aunque el
// proceso muera.
//
// Uso: node sqlite/durabilidad.mjs --ciclos=20 --modos=sahpool-delete,indexeddb-strict
import { createRequire } from "node:module";
import { readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { arrancar } from "../comun/servidor.mjs";
import { azar } from "./datos.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
const ciclos = Number(args.ciclos ?? 20);
const modos = (args.modos ?? "sahpool-delete,sahpool-truncate,sahpool-persist,sahpool-wal,indexeddb-strict,indexeddb-relaxed").split(",");
const r = azar(2026);
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

function arbolDe(pid) {
  const hijos = new Map();
  for (const p of readdirSync("/proc")) {
    if (!/^\d+$/.test(p)) continue;
    try {
      const ppid = Number(readFileSync(`/proc/${p}/stat`, "utf8").split(") ")[1].split(" ")[1]);
      if (!hijos.has(ppid)) hijos.set(ppid, []);
      hijos.get(ppid).push(Number(p));
    } catch {}
  }
  const todos = [];
  const pila = [pid];
  while (pila.length) {
    const x = pila.pop();
    todos.push(x);
    pila.push(...(hijos.get(x) ?? []));
  }
  return todos;
}

function pidDelNavegador(dir) {
  for (const p of readdirSync("/proc")) {
    if (!/^\d+$/.test(p)) continue;
    try {
      const cmd = readFileSync(`/proc/${p}/cmdline`, "utf8");
      if (cmd.includes(`--user-data-dir=${dir}`) && !cmd.includes("--type=")) return Number(p);
    } catch {}
  }
  return null;
}

async function abrirPagina(dir, url, alAvisar) {
  const contexto = await chromium.launchPersistentContext(dir, { headless: true });
  const pagina = contexto.pages()[0] ?? (await contexto.newPage());
  await pagina.exposeFunction("avisar", alAvisar);
  await pagina.goto(url);
  return contexto;
}

const { servidor, url } = await arrancar();
const salida = { fecha: new Date().toISOString(), ciclos, modos: {} };

for (const modo of modos) {
  const dir = join(tmpdir(), `coddvisor-dur-${modo}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const estado = { confirmadas: 0, perdidas: 0, incompletas: 0, integridad_mala: 0, errores: [], ciclos: 0, ventas_finales: 0 };
  for (let c = 0; c < ciclos; c++) {
    let ack = 0;
    let lista = null;
    let error = null;
    const ctx = await abrirPagina(dir, `${url}/sqlite/durabilidad.html?modo=${modo}`, (d) => {
      if (d.tipo === "confirmada") ack = Math.max(ack, d.n);
      else if (d.tipo === "lista") lista = d.desde;
      else if (d.tipo === "error") error = d.error;
    });
    const inicio = Date.now();
    while (lista === null && error === null && Date.now() - inicio < 30_000) await dormir(20);
    if (error) {
      estado.errores.push(`ciclo ${c}: ${error}`);
      await ctx.close();
      continue;
    }
    await dormir(300 + Math.floor(r() * 1500));
    const pid = pidDelNavegador(dir);
    const pids = pid ? arbolDe(pid) : [];
    for (const p of pids) try { process.kill(p, "SIGKILL"); } catch {}
    ctx.close().catch(() => {});
    await dormir(800);
    const confirmadasEsteCiclo = ack - lista;

    // Volver a abrir y revisar.
    let revision = null;
    const ctx2 = await abrirPagina(dir, `${url}/sqlite/durabilidad.html?modo=${modo}&revisar=1`, (d) => {
      if (d.tipo === "revision") revision = d;
      else if (d.tipo === "error") error = d.error;
    });
    const t0 = Date.now();
    while (revision === null && error === null && Date.now() - t0 < 30_000) await dormir(20);
    await ctx2.close();
    if (!revision) {
      estado.errores.push(`ciclo ${c}: no se pudo revisar: ${error}`);
      continue;
    }
    const presentes = new Set(revision.ventas);
    let perdidas = 0;
    for (let n = 1; n <= ack; n++) if (!presentes.has(n)) perdidas++;
    estado.ciclos++;
    estado.confirmadas += confirmadasEsteCiclo;
    estado.perdidas += perdidas;
    estado.incompletas += revision.incompletas;
    if (revision.integridad !== "ok" && revision.integridad !== "no aplica") estado.integridad_mala++;
    estado.ventas_finales = revision.ventas.length;
    console.log(modo, c, { confirmadas: confirmadasEsteCiclo, ack, guardadas: revision.ventas.length, perdidas, incompletas: revision.incompletas, integridad: revision.integridad });
  }
  salida.modos[modo] = estado;
  rmSync(dir, { recursive: true, force: true });
}

servidor.close();
mkdirSync(RAIZ + "resultados", { recursive: true });
writeFileSync(`${RAIZ}resultados/durabilidad.json`, JSON.stringify(salida, null, 2));
console.log(JSON.stringify(salida.modos, null, 2));
