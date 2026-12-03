// Arma cada versión de la pantalla con esbuild 0.28.2, minificada y en modo
// producción, y anota su peso (crudo, gzip 9 y brotli 11).
import { build } from "esbuild";
import { transformAsync } from "@babel/core";
import { compile } from "svelte/compiler";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { gzipSync, brotliCompressSync, constants } from "node:zlib";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const AQUI = fileURLToPath(new URL(".", import.meta.url));
const require = createRequire(import.meta.url);

const babelJsx = (plugins, presets = []) => ({
  name: "babel",
  setup(b) {
    b.onLoad({ filter: /app\.jsx$/ }, async ({ path }) => {
      const r = await transformAsync(readFileSync(path, "utf8"), { filename: path, babelrc: false, configFile: false, parserOpts: { plugins: ["jsx"] }, plugins, presets });
      return { contents: r.code, loader: presets.length ? "js" : "jsx" };
    });
  },
});

const svelte = {
  name: "svelte",
  setup(b) {
    b.onLoad({ filter: /\.svelte$/ }, ({ path }) => ({ contents: compile(readFileSync(path, "utf8"), { filename: path, generate: "client", dev: false }).js.code, loader: "js" }));
  },
};

const alias = (mapa) => ({
  name: "alias",
  setup(b) {
    b.onResolve({ filter: new RegExp(`^(${Object.keys(mapa).map((k) => k.replace("/", "\\/")).join("|")})$`) }, (a) => ({ path: require.resolve(mapa[a.path]) }));
  },
});

const PREACT_COMPAT = { react: "preact/compat", "react-dom": "preact/compat", "react-dom/client": "preact/compat/client", "react/jsx-runtime": "preact/jsx-runtime" };

export const MARCOS = {
  "sin-marco": { entrada: "sin-marco/app.js" },
  preact: { entrada: "preact/app.jsx", jsxImportSource: "preact" },
  "preact-compat": { entrada: "react/app.jsx", jsxImportSource: "react", plugins: [alias(PREACT_COMPAT)] },
  react: { entrada: "react/app.jsx", jsxImportSource: "react" },
  "react-compiler": { entrada: "react/app.jsx", jsxImportSource: "react", plugins: [babelJsx([["babel-plugin-react-compiler", { target: "19" }]])] },
  svelte: { entrada: "svelte/app.js", plugins: [svelte], conditions: ["svelte", "browser", "production"] },
  solid: { entrada: "solid/app.jsx", plugins: [babelJsx([], [["babel-preset-solid", { generate: "dom" }]])], conditions: ["solid", "browser", "production"] },
};

const kib = (n) => +(n / 1024).toFixed(1);
export function pesar(buf) {
  return { crudo_kib: kib(buf.length), gzip_kib: kib(gzipSync(buf, { level: 9 }).length), brotli_kib: kib(brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pesos = {};
  for (const [marco, c] of Object.entries(MARCOS)) {
    const salida = `${AQUI}dist/${marco}`;
    rmSync(salida, { recursive: true, force: true });
    mkdirSync(salida, { recursive: true });
    await build({
      entryPoints: [`${AQUI}${c.entrada}`],
      bundle: true,
      minify: true,
      format: "esm",
      target: "es2022",
      outfile: `${salida}/app.js`,
      jsx: "automatic",
      jsxImportSource: c.jsxImportSource,
      plugins: c.plugins ?? [],
      conditions: c.conditions,
      define: { "process.env.NODE_ENV": '"production"' },
      logLevel: "warning",
    });
    copyFileSync(`${AQUI}comun/medir.js`, `${salida}/medir.js`);
    writeFileSync(`${salida}/index.html`, readFileSync(`${AQUI}comun/pagina.html`, "utf8").replace("MARCO", marco));
    pesos[marco] = pesar(readFileSync(`${salida}/app.js`));
    console.log(marco, pesos[marco]);
  }
  mkdirSync(`${AQUI}../resultados`, { recursive: true });
  writeFileSync(`${AQUI}../resultados/pantallas-pesos.json`, JSON.stringify({ fecha: new Date().toISOString(), esbuild: "0.28.2", pesos }, null, 2));
}
