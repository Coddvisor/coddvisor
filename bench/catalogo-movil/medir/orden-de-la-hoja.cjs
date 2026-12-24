// Dos cosas de cómo se escribe la hoja de la app, que Uniwind no perdona:
//
//   1. El orden. Con el tema antes que Uniwind, Tailwind deja las variables del
//      tema dentro de la capa «theme», debajo de las de cada modo. Con Uniwind
//      antes (el orden de su guía), quedan fuera de toda capa, le ganan a las de
//      cada modo y en el navegador los colores se pierden. Se mira en la hoja
//      compilada y en Chromium, con una caja pintada en cada modo.
//   2. Cómo se importa el tema. Antes de construir, Uniwind compila solo lo que
//      la hoja no importa por ruta. Si el tema, que trae --spacing, se importa
//      por ruta, esa revisión falla.
//
// Compila tres hojas y dice qué pasa con cada una, en el teléfono (el
// transformador de Uniwind) y en el navegador (Tailwind, como lo corre Vite).
//
// Uso, desde bench/catalogo-movil/:  node medir/orden-de-la-hoja.cjs
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { compilar, RAIZ } = require("./estilos-del-telefono.cjs");
const { comoEnElTelefono, entregado, valorDe } = require("./tema-de-la-web.cjs");

const tema = JSON.parse(readFileSync(path.join(RAIZ, "tema/tema.movil.json"), "utf8"));

const HOJAS = {
  "el tema antes que Uniwind (la del catálogo)": "src/global.css",
  "Uniwind antes que el tema": "medir/hojas/uniwind-primero.css",
  "el tema importado por su ruta": "medir/hojas/tema-por-ruta.css",
};

/** Lo que queda después de quitar una capa entera de una hoja ya compilada. */
function sinLaCapa(css, capa) {
  let resto = css;
  for (;;) {
    const inicio = resto.indexOf(`@layer ${capa} {`);
    if (inicio < 0) return resto;
    let abiertas = 0;
    let fin = inicio;
    for (; fin < resto.length; fin++) {
      if (resto[fin] === "{") abiertas += 1;
      if (resto[fin] === "}" && --abiertas === 0) break;
    }
    resto = resto.slice(0, inicio) + resto.slice(fin + 1);
  }
}

async function probar(hoja) {
  const resultado = { hoja };
  // El teléfono: el transformador de Uniwind, que antes revisa la hoja y rehace la suya.
  try {
    const { codigo } = await compilar(hoja, "ios");
    resultado.compilaParaElTelefono = true;
    // En el teléfono, el fondo de la tarjeta en cada modo, contra el de los tokens.
    const datos = entregado(codigo);
    resultado.coloresBienEnElTelefono = tema.modos.every(
      (modo) =>
        valorDe(datos, modo.uniwind, "bg-card", "backgroundColor") ===
        comoEnElTelefono(tema.valores[modo.nombre]["--color-card"]),
    );
  } catch (error) {
    resultado.compilaParaElTelefono = false;
    resultado.error = String(error.message).split("\n")[0];
    return resultado;
  }
  // El navegador: Tailwind, como lo corre @tailwindcss/vite.
  const { compile } = await import("@tailwindcss/node");
  const compilador = await compile(readFileSync(path.join(RAIZ, hoja), "utf8"), {
    base: path.dirname(path.join(RAIZ, hoja)),
    onDependency() {},
  });
  const css = compilador.build(["bg-card"]);
  // Una variable del tema de cada clase: la de un color que cambia con el modo.
  resultado.variablesDelTemaFueraDeSuCapa = /--color-card:\s*unset/.test(sinLaCapa(css, "theme"));
  // Y lo que se ve: la hoja cargada en Chromium, con una caja de esa clase en cada modo.
  resultado.coloresBienEnElNavegador = await coloresEnElNavegador(css);
  return resultado;
}

/** Si una caja con la clase «bg-card» se pinta con el color de los tokens en cada modo. */
async function coloresEnElNavegador(css) {
  const { chromium } = require("@playwright/test");
  const navegador = await chromium.launch();
  try {
    const bien = [];
    for (const modo of tema.modos) {
      const pagina = await navegador.newPage();
      await pagina.setContent(
        `<!doctype html><html class="${modo.uniwind}"><head><style>${css}</style></head><body><div class="bg-card">x</div></body></html>`,
      );
      const visto = await pagina.evaluate(
        () => getComputedStyle(document.querySelector(".bg-card")).backgroundColor,
      );
      const [r, g, b] = tema.valores[modo.nombre]["--color-card"].canales;
      bien.push(visto === `rgb(${r}, ${g}, ${b})`);
      await pagina.close();
    }
    return bien.every(Boolean);
  } finally {
    await navegador.close();
  }
}

async function medirElOrdenDeLaHoja() {
  const resultados = {};
  for (const [nombre, hoja] of Object.entries(HOJAS)) resultados[nombre] = await probar(hoja);
  // La hoja de Uniwind queda como la deja la del catálogo, que es la que usan las demás mediciones.
  await compilar("src/global.css", "ios");
  return resultados;
}

module.exports = { medirElOrdenDeLaHoja };

if (require.main === module) {
  medirElOrdenDeLaHoja().then((resultado) => console.log(JSON.stringify(resultado, null, 2)));
}
