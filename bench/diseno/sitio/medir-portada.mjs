// Mide las versiones de la portada (prueba del 2-dic-2026) con la misma vara
// que las pantallas de la app (../medir.mjs): contraste y tamaño de lo que se
// toca (axe-core, WCAG 2.2 AA), la acción principal, lo que se sale a lo ancho,
// el peso y la velocidad con la CPU frenada y una red lenta.
//
// Uso (desde bench/):
//   node diseno/sitio/medir-portada.mjs            3 repeticiones, CPU ÷4, red lenta
//   node diseno/sitio/medir-portada.mjs --rep=5 --freno=6
//
// Cada versión es una carpeta de diseno/sitio/ con su index.html. Escribe
// diseno/resultados/medicion-portada.json.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { arrancar } from "../../comun/servidor.mjs";
import { chromiumLocal, medirPantalla } from "../medir.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const AQUI = fileURLToPath(new URL(".", import.meta.url));

// La acción principal de la portada es «Quiero probarlo»; el botón del
// formulario dice «Quiero ser de los primeros». Vale cualquiera de los dos.
const PRINCIPAL = /^(quiero probarlo|quiero ser de los primeros)/i;
export const VISTAS = {
  computadora: { nombre: "Portada (computadora)", ancho: 1440, alto: 900, angosto: 1024, movil: false, minimo: 24, principal: PRINCIPAL },
  celular: { nombre: "Portada (celular)", ancho: 390, alto: 844, angosto: 360, movil: true, minimo: 24, principal: PRINCIPAL },
};

const versiones = readdirSync(AQUI, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(AQUI, d.name, "index.html")))
  .map((d) => d.name)
  .sort();

const { servidor, url } = await arrancar();
const navegador = await chromium.launch({ executablePath: chromiumLocal() });
const resultado = {
  fecha: new Date().toISOString(),
  chromium: navegador.version(),
  condiciones: { vara: "la de diseno/medir.mjs", nota: "Las letras y fotos que vengan de internet dependen de la red de esta computadora." },
  versiones: {},
};
for (const v of versiones) {
  resultado.versiones[v] = {};
  for (const [clave, p] of Object.entries(VISTAS)) {
    const m = await medirPantalla(navegador, `${url}/diseno/sitio/${v}/index.html`, p);
    resultado.versiones[v][clave] = m;
    console.log(
      `${v.padEnd(22)} ${clave.padEnd(12)} contraste ${String(m.contrasteFallas).padStart(2)}  chicos<${p.minimo} ${String(m.menoresQueElMinimo).padStart(2)}  ` +
        `principal ${m.accionPrincipal ? m.accionPrincipal.alto + "px" : "no hallada"}  ancho ${m.seSaleAlAncho ? "SE SALE" : "ok"}  ` +
        `${m.peso.totalKiB} KiB  mayor pintado ${m.ms.mayorPintado} ms  alto ${m.altoDeLaPagina}px`,
    );
  }
}
await navegador.close();
servidor.close();
mkdirSync(join(AQUI, "..", "resultados"), { recursive: true });
writeFileSync(join(AQUI, "..", "resultados", "medicion-portada.json"), JSON.stringify(resultado, null, 2) + "\n");
console.log("Escrito diseno/resultados/medicion-portada.json");
