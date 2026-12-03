// Arma la prueba de compatibilidad con React y con preact/compat, y la corre en Chromium.
import { build } from "esbuild";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { arrancar } from "../../comun/servidor.mjs";
import { pesar } from "../armar.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const AQUI = fileURLToPath(new URL(".", import.meta.url));
const COMPAT = { react: "preact/compat", "react-dom": "preact/compat", "react-dom/client": "preact/compat/client", "react/jsx-runtime": "preact/jsx-runtime" };
const alias = { name: "alias", setup(b) { b.onResolve({ filter: /^(react|react-dom|react-dom\/client|react\/jsx-runtime)$/ }, (a) => ({ path: require.resolve(COMPAT[a.path]) })); } };

const resultado = {};
const { servidor, url } = await arrancar();
const navegador = await chromium.launch();
for (const [nombre, plugins] of [["react", []], ["preact-compat", [alias]]]) {
  const dir = `${AQUI}dist/${nombre}`;
  mkdirSync(dir, { recursive: true });
  await build({ entryPoints: [`${AQUI}app.jsx`], bundle: true, minify: true, format: "esm", outfile: `${dir}/app.js`, jsx: "automatic", jsxImportSource: "react", plugins, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" });
  writeFileSync(`${dir}/index.html`, `<!doctype html><meta charset="utf-8"><div id="app"></div><script type="module" src="./app.js"></script>`);
  const p = await navegador.newPage();
  const errores = [];
  p.on("pageerror", (e) => errores.push(String(e).slice(0, 200)));
  await p.goto(`${url}/pantallas/compat/dist/${nombre}/index.html`);
  await p.waitForSelector("#titulo");
  const r = { peso: pesar(readFileSync(`${dir}/app.js`)), apis: await p.evaluate(() => window.__apis) };
  r.i18n_es = await p.textContent("#titulo");
  await p.click("#idioma");
  await p.waitForTimeout(100);
  r.i18n_en = await p.textContent("#titulo");
  r.lista_filas_iniciales = await p.locator(".vfila").count();
  await p.$eval("#lista", (el) => { el.scrollTop = 80000; });
  await p.waitForTimeout(200);
  r.lista_tras_desplazar = await p.locator(".vfila").first().textContent();
  await p.click("#guardar");
  await p.waitForTimeout(100);
  r.form_error_vacio = await p.locator("#error").textContent().catch(() => null);
  await p.fill("#precio", "59.90");
  await p.click("#guardar");
  await p.waitForTimeout(100);
  r.form_enviado = await p.evaluate(() => window.__enviado ?? null);
  await p.click("#transicion");
  await p.waitForTimeout(200);
  r.transicion_mostro_pendiente = await p.evaluate(() => window.__vioPendiente);
  r.errores = errores;
  resultado[nombre] = r;
  console.log(nombre, JSON.stringify(r));
  await p.close();
}
await navegador.close();
servidor.close();
writeFileSync(`${AQUI}../../resultados/compat.json`, JSON.stringify({ fecha: new Date().toISOString(), versiones: { preact: "11.2.0", react: "19.3.1", "react-hook-form": "7.92.0", "@tanstack/react-virtual": "3.14.31", "react-i18next": "18.0.3", i18next: "27.2.10" }, resultado }, null, 2));
