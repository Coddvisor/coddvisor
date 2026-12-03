// Mide las versiones de la prueba de diseño (2-dic-2026). Por cada pantalla:
// contraste y tamaño de lo que se toca (axe-core, WCAG 2.2 AA), la acción
// principal, lo que se sale a lo ancho, el peso y la velocidad con la CPU
// frenada y una red lenta.
//
// Uso (desde bench/):
//   node diseno/medir.mjs                 3 repeticiones, CPU ÷4, red lenta
//   node diseno/medir.mjs --rep=5 --freno=6
//   node diseno/medir.mjs --solo=actual    solo una versión (a medicion-actual.json)
//   node diseno/medir.mjs --solo=a,b --salida=medicion-letras.json   otro archivo de salida
//   CHROMIUM=/ruta/al/chrome node diseno/medir.mjs
//
// Escribe diseno/resultados/medicion.json. No mide gusto: eso lo decide la
// persona en comparar.html.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { arrancar } from "../comun/servidor.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const AQUI = fileURLToPath(new URL(".", import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
const REP = Number(args.rep ?? 3);
const FRENO = Number(args.freno ?? 4);
// Red lenta: 1.6 Mbps de bajada, 150 ms de ida y vuelta (la misma vara que usa
// Lighthouse para un teléfono).
const RED = { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 };

export const PANTALLAS = {
  "movil-caja": { nombre: "Caja (móvil)", ancho: 375, alto: 812, angosto: 360, movil: true, minimo: 44, principal: /cobrar\s*s\/\s*55\.30/i },
  "movil-cobrar": { nombre: "Cobrar (móvil)", ancho: 375, alto: 812, angosto: 360, movil: true, minimo: 44, principal: /confirmar cobro/i },
  "web-inicio": { nombre: "Inicio (web)", ancho: 1280, alto: 800, angosto: 1024, movil: false, minimo: 24, principal: /^vender$/i },
  "web-ventas": { nombre: "Ventas (web)", ancho: 1280, alto: 800, angosto: 1024, movil: false, minimo: 24, principal: /nueva venta/i },
};

export function chromiumLocal() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const caché = join(homedir(), "Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell");
  return existsSync(caché) ? caché : undefined; // sin ruta, playwright-core busca el suyo
}

const mediana = (v) => {
  const o = v.filter((x) => x != null).sort((a, b) => a - b);
  return o.length ? +o[Math.floor(o.length / 2)].toFixed(0) : null;
};

// Lo que se revisa dentro de la página, sin frenos.
function revisarEnPagina({ minimo, principal }) {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width >= 2 && r.height >= 2 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0;
  };
  const caja = (el) => {
    let r = el.getBoundingClientRect();
    // Una casilla escondida se toca por su etiqueta: vale la caja más grande.
    if (el.labels && el.labels[0]) {
      const l = el.labels[0].getBoundingClientRect();
      if (l.width * l.height > r.width * r.height) r = l;
    }
    return r;
  };
  const texto = (el) => (el.getAttribute("aria-label") || el.innerText || el.value || el.getAttribute("placeholder") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 40);
  const selector = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="checkbox"], [role="radio"], [role="link"], [tabindex]:not([tabindex="-1"])';
  const todos = [...document.querySelectorAll(selector)];
  const interactivos = todos.filter((el) => visible(el) || (el.labels && el.labels[0] && visible(el.labels[0])));
  const chicos = [];
  let minAlto = Infinity;
  let minAncho = Infinity;
  for (const el of interactivos) {
    const r = caja(el);
    minAlto = Math.min(minAlto, r.height);
    minAncho = Math.min(minAncho, r.width);
    if (r.height < minimo || r.width < minimo) chicos.push({ que: texto(el), alto: +r.height.toFixed(1), ancho: +r.width.toFixed(1) });
  }
  const re = new RegExp(principal.fuente, principal.banderas);
  const candidatos = [...document.querySelectorAll('button, a, [role="button"], input[type="submit"]')].filter(visible);
  const elegido = candidatos.find((el) => re.test((el.innerText || el.value || "").trim().replace(/\s+/g, " ")));
  let accion = null;
  if (elegido) {
    const r = elegido.getBoundingClientRect();
    const s = getComputedStyle(elegido);
    accion = { texto: texto(elegido), alto: +r.height.toFixed(1), ancho: +r.width.toFixed(1), fondo: s.backgroundColor, tinta: s.color, dentroDeLaPantalla: r.bottom <= innerHeight && r.top >= 0 };
  }
  const familias = [...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, "")))];
  return {
    titulo: document.title,
    puntoMedio: document.body.innerText.includes("·"),
    interactivos: interactivos.length,
    minAlto: Number.isFinite(minAlto) ? +minAlto.toFixed(1) : null,
    minAncho: Number.isFinite(minAncho) ? +minAncho.toFixed(1) : null,
    menoresQueElMinimo: chicos.length,
    ejemplosChicos: chicos.slice(0, 6),
    accionPrincipal: accion,
    letras: familias,
    altoDeLaPagina: document.documentElement.scrollHeight,
  };
}

async function contexto(navegador, p, ancho = p.ancho) {
  return navegador.newContext({ viewport: { width: ancho, height: p.alto }, isMobile: p.movil, hasTouch: p.movil, deviceScaleFactor: 1, locale: "es-PE" });
}

export async function medirPantalla(navegador, url, p) {
  const salida = {};

  // 1. Revisión sin frenos: axe, tamaños, acción principal.
  {
    const ctx = await contexto(navegador, p);
    const pag = await ctx.newPage();
    await pag.goto(url, { waitUntil: "load" });
    await pag.evaluate(() => document.fonts.ready);
    Object.assign(salida, await pag.evaluate(revisarEnPagina, { minimo: p.minimo, principal: { fuente: p.principal.source, banderas: p.principal.flags } }));
    await pag.addScriptTag({ content: AXE });
    const axe = await pag.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations", "incomplete"] });
      const corto = (v) => ({ regla: v.id, impacto: v.impact, nodos: v.nodes.length, ejemplos: v.nodes.slice(0, 3).map((n) => (n.any[0]?.message || n.failureSummary || "").slice(0, 160)) });
      return {
        violaciones: r.violations.map(corto),
        contrasteSinDecidir: r.incomplete.filter((v) => v.id === "color-contrast").reduce((s, v) => s + v.nodes.length, 0),
      };
    });
    salida.axe = axe;
    salida.contrasteFallas = axe.violaciones.filter((v) => v.regla === "color-contrast").reduce((s, v) => s + v.nodos, 0);
    salida.tamanoFallas = axe.violaciones.filter((v) => v.regla === "target-size").reduce((s, v) => s + v.nodos, 0);
    await ctx.close();
  }

  // 2. ¿Se sale a lo ancho en la pantalla más angosta?
  {
    const ctx = await contexto(navegador, p, p.angosto);
    const pag = await ctx.newPage();
    await pag.goto(url, { waitUntil: "load" });
    await pag.evaluate(() => document.fonts.ready);
    salida.seSaleAlAncho = await pag.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    salida.anchoRevisado = p.angosto;
    await ctx.close();
  }

  // 3. Peso y velocidad con la CPU frenada y red lenta, varias veces.
  const tiempos = { primerPintado: [], mayorPintado: [], letrasListas: [] };
  let peso = null;
  for (let i = 0; i < REP; i++) {
    const ctx = await contexto(navegador, p);
    const pag = await ctx.newPage();
    const cdp = await ctx.newCDPSession(pag);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Network.emulateNetworkConditions", RED);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: FRENO });
    const respuestas = [];
    pag.on("requestfinished", (r) => respuestas.push(r));
    await pag.addInitScript(() => {
      window.__lcp = null;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    const t0 = Date.now();
    await pag.goto(url, { waitUntil: "load", timeout: 120_000 });
    await pag.evaluate(() => document.fonts.ready);
    const letras = Date.now() - t0;
    await pag.waitForTimeout(300);
    const m = await pag.evaluate(() => ({
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null,
      lcp: window.__lcp,
    }));
    tiempos.primerPintado.push(m.fcp);
    tiempos.mayorPintado.push(m.lcp);
    tiempos.letrasListas.push(letras);
    if (i === 0) {
      let total = 0;
      let html = 0;
      let letrasBytes = 0;
      for (const r of respuestas) {
        const s = await r.sizes().catch(() => null);
        if (!s) continue;
        const b = s.responseBodySize + s.responseHeadersSize;
        total += b;
        if (r.resourceType() === "document") html += s.responseBodySize;
        if (r.resourceType() === "font" || /fonts\.(googleapis|gstatic)/.test(r.url())) letrasBytes += b;
      }
      peso = { pedidos: respuestas.length, totalKiB: +(total / 1024).toFixed(1), htmlKiB: +(html / 1024).toFixed(1), letrasKiB: +(letrasBytes / 1024).toFixed(1) };
    }
    await ctx.close();
  }
  salida.peso = peso;
  salida.ms = { primerPintado: mediana(tiempos.primerPintado), mayorPintado: mediana(tiempos.mayorPintado), letrasListas: mediana(tiempos.letrasListas) };
  return salida;
}

async function principal() {
  // Se revisa aquí y no arriba: armar-comparacion.mjs importa este archivo con sus propios argumentos.
  if (args.salida && !/^[a-z0-9-]+\.json$/.test(args.salida)) throw new Error("--salida debe ser un nombre de archivo .json, sin carpetas");
  const carpeta = join(AQUI, "variantes");
  const solo = args.solo ? args.solo.split(",") : null;
  const variantes = readdirSync(carpeta, { withFileTypes: true }).filter((d) => d.isDirectory() && (!solo || solo.includes(d.name))).map((d) => d.name).sort();
  const { servidor, url } = await arrancar();
  const navegador = await chromium.launch({ executablePath: chromiumLocal() });
  const resultado = {
    fecha: new Date().toISOString(),
    chromium: navegador.version(),
    condiciones: { repeticiones: REP, frenoCPU: FRENO, red: "1.6 Mbps, 150 ms", nota: "Las letras de Google Fonts vienen de internet: su tiempo varía con la red de esta computadora." },
    variantes: {},
  };
  for (const v of variantes) {
    resultado.variantes[v] = {};
    for (const [clave, p] of Object.entries(PANTALLAS)) {
      const archivo = join(carpeta, v, `${clave}.html`);
      if (!existsSync(archivo)) {
        resultado.variantes[v][clave] = { falta: true };
        console.log(`${v} ${clave}: falta el archivo`);
        continue;
      }
      const m = await medirPantalla(navegador, `${url}/diseno/variantes/${v}/${clave}.html`, p);
      resultado.variantes[v][clave] = m;
      console.log(
        `${v.padEnd(22)} ${clave.padEnd(13)} contraste ${String(m.contrasteFallas).padStart(2)}  chicos<${p.minimo} ${String(m.menoresQueElMinimo).padStart(2)}  ` +
          `principal ${m.accionPrincipal ? m.accionPrincipal.alto + "px" : "no hallada"}  ancho ${m.seSaleAlAncho ? "SE SALE" : "ok"}  ` +
          `${m.peso.totalKiB} KiB  pintado ${m.ms.primerPintado} ms  letras ${m.ms.letrasListas} ms`,
      );
    }
  }
  await navegador.close();
  servidor.close();
  mkdirSync(join(AQUI, "resultados"), { recursive: true });
  const destino = args.salida ?? (solo ? `medicion-${solo.join("-")}.json` : "medicion.json");
  writeFileSync(join(AQUI, "resultados", destino), JSON.stringify(resultado, null, 2) + "\n");
  console.log(`Escrito diseno/resultados/${destino}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await principal();
