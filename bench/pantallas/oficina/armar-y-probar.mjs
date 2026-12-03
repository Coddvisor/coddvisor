// Arma la pantalla de la oficina con React 19 y con preact/compat, mide el peso
// (JavaScript y CSS de Tailwind) y prueba en Chromium que todo funcione.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { arrancar } from "../../comun/servidor.mjs";
import { pesar } from "../armar.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const AQUI = fileURLToPath(new URL(".", import.meta.url));
const RAIZ = fileURLToPath(new URL("../../", import.meta.url));
const COMPAT = { react: "preact/compat", "react-dom": "preact/compat", "react-dom/client": "preact/compat/client", "react/jsx-runtime": "preact/jsx-runtime" };
const alias = { name: "alias", setup(b) { b.onResolve({ filter: /^(react|react-dom|react-dom\/client|react\/jsx-runtime)$/ }, (a) => ({ path: require.resolve(COMPAT[a.path]) })); } };

// Tailwind 4: el CSS que sale de las clases de app.jsx.
mkdirSync(`${AQUI}dist`, { recursive: true });
execFileSync(`${RAIZ}node_modules/.bin/tailwindcss`, ["-i", `${AQUI}estilos.css`, "-o", `${AQUI}dist/estilos.css`, "--minify", "--cwd", AQUI], { stdio: "ignore" });
const css = pesar(readFileSync(`${AQUI}dist/estilos.css`));

const resultado = { fecha: new Date().toISOString(), tailwind_css: css, versiones: {}, motores: {} };
for (const p of ["react", "preact", "react-hook-form", "@tanstack/react-query", "zustand", "@radix-ui/react-dialog", "@radix-ui/react-select", "class-variance-authority", "clsx", "tailwind-merge", "lucide-react", "tailwindcss"]) {
  resultado.versiones[p] = JSON.parse(readFileSync(`${RAIZ}node_modules/${p}/package.json`, "utf8")).version;
}
const { servidor, url } = await arrancar();
const navegador = await chromium.launch();
for (const [nombre, plugins] of [["react", []], ["preact-compat", [alias]]]) {
  const dir = `${AQUI}dist/${nombre}`;
  mkdirSync(dir, { recursive: true });
  const r = await build({ entryPoints: [`${AQUI}app.jsx`], bundle: true, minify: true, format: "esm", outfile: `${dir}/app.js`, jsx: "automatic", jsxImportSource: "react", plugins, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error", metafile: true });
  copyFileSync(`${AQUI}dist/estilos.css`, `${dir}/estilos.css`);
  writeFileSync(`${dir}/index.html`, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../../../../../marca/colores.css"><link rel="stylesheet" href="./estilos.css"><div id="app"></div><script type="module" src="./app.js"></script>`);
  const entradas = r.metafile.outputs[Object.keys(r.metafile.outputs)[0]].inputs;
  const porPaquete = {};
  for (const [f, v] of Object.entries(entradas)) {
    const m = f.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
    const k = m ? m[1] : "propio";
    porPaquete[k] = (porPaquete[k] ?? 0) + v.bytesInOutput;
  }
  const p = await navegador.newPage();
  const errores = [];
  p.on("pageerror", (e) => errores.push(String(e).slice(0, 200)));
  await p.goto(`${url}/pantallas/oficina/dist/${nombre}/index.html`);
  const prueba = {};
  try {
    await p.waitForSelector("#productos", { timeout: 5000 });
    prueba.lista = await p.textContent("#productos");
    await p.click("#abrir");
    await p.waitForSelector("#dialogo", { timeout: 3000 });
    prueba.dialogo_abre = true;
    await p.click("#guardar");
    prueba.validacion = await p.textContent("#error").catch(() => null);
    await p.fill("#nombre", "Jean slim");
    await p.click("#categoria");
    await p.click("#op-jeans", { timeout: 3000 });
    prueba.select_elige = await p.textContent("#categoria");
    await p.click("#guardar");
    await p.waitForFunction(() => document.querySelector("#productos")?.textContent.includes("Jean slim"), null, { timeout: 3000 });
    prueba.guardado_y_lista_actualizada = await p.textContent("#productos");
    prueba.dialogo_cerrado = (await p.$("#dialogo")) === null;
  } catch (e) {
    prueba.fallo = String(e).slice(0, 200);
  }
  prueba.errores = errores;
  resultado.motores[nombre] = { peso_js: pesar(readFileSync(`${dir}/app.js`)), bytes_minificados_por_paquete: porPaquete, prueba };
  console.log(nombre, JSON.stringify({ peso: resultado.motores[nombre].peso_js, prueba }));
  await p.close();
}
console.log("tailwind css", JSON.stringify(css));
await navegador.close();
servidor.close();
writeFileSync(`${RAIZ}resultados/oficina-stack-propuesto.json`, JSON.stringify(resultado, null, 2));
