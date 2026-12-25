// Mide cuánto tarda en construirse el catálogo («storybook build»): el reloj
// de pared de la orden entera, varias veces. La primera va sin la caché de
// Storybook (node_modules/.cache); las demás, con ella. También cuenta lo que
// queda construido.
//
// Uso, desde bench/catalogo-movil/:
//   node medir/tiempo-de-construir.mjs --rep=5
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const SALIDA = ".storybook-construido";

/** Los archivos de una carpeta, con su tamaño. */
function archivosDe(carpeta) {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    return entrada.isDirectory() ? archivosDe(ruta) : [{ ruta, bytes: statSync(ruta).size }];
  });
}

/** Una construcción: cuánto tardó la orden entera y cuánto dijo Vite que tardó la vista. */
function construir(entorno = {}, salida = SALIDA) {
  const inicio = performance.now();
  const corrida = spawnSync(
    join(RAIZ, "node_modules/.bin/storybook"),
    ["build", "--output-dir", salida],
    { cwd: RAIZ, encoding: "utf8", env: { ...process.env, ...entorno } },
  );
  const ms = Math.round(performance.now() - inicio);
  if (corrida.status !== 0) {
    throw new Error(`storybook build falló:\n${corrida.stdout}\n${corrida.stderr}`);
  }
  const deVite = /built in ([\d.]+)(ms|s)/.exec(corrida.stdout);
  const vistaMs = deVite ? Math.round(Number(deVite[1]) * (deVite[2] === "s" ? 1000 : 1)) : null;
  return { ms, vistaMs };
}

const mediana = (numeros) => {
  const orden = [...numeros].sort((a, b) => a - b);
  const mitad = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[mitad] : Math.round((orden[mitad - 1] + orden[mitad]) / 2);
};

export function medirConstruccion({ repeticiones = 5 } = {}) {
  rmSync(join(RAIZ, SALIDA), { recursive: true, force: true });
  rmSync(join(RAIZ, "node_modules/.cache"), { recursive: true, force: true });
  const sinCache = construir();
  const conCache = Array.from({ length: repeticiones }, () => construir());

  const archivos = archivosDe(join(RAIZ, SALIDA));
  const pesoDe = (filtro) => archivos.filter(filtro).reduce((suma, a) => suma + a.bytes, 0);
  const indice = JSON.parse(readFileSync(join(RAIZ, SALIDA, "index.json"), "utf8"));
  return {
    orden: `storybook build --output-dir ${SALIDA}`,
    repeticiones,
    sinCacheMs: sinCache.ms,
    conCacheMs: conCache.map((c) => c.ms),
    medianaMs: mediana(conCache.map((c) => c.ms)),
    // Lo que Vite dice que tardó en armar la vista de las historias, sin el resto de Storybook.
    medianaDeLaVistaMs: mediana(conCache.map((c) => c.vistaMs ?? 0)),
    historias: Object.values(indice.entries).filter((e) => e.type === "story").length,
    construido: {
      archivos: archivos.length,
      bytes: pesoDe(() => true),
      // Lo que baja el marco de una historia: su JavaScript y su hoja.
      bytesDeLasHistorias: pesoDe((a) => /assets\/.*\.js$/.test(a.ruta)),
      bytesDeLaHoja: pesoDe((a) => /assets\/.*\.css$/.test(a.ruta)),
    },
  };
}

/** La otra escritura del tema: una sola vez, para dejarla construida y saber si tarda distinto. */
export function construirEncadenado() {
  return construir({ TEMA: "encadenado" }, ".storybook-construido-encadenado");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rep = Number(/^--rep=(\d+)$/.exec(process.argv[2] ?? "")?.[1] ?? 5);
  console.log(JSON.stringify(medirConstruccion({ repeticiones: rep }), null, 2));
}
