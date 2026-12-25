// ¿Qué clases de fábrica de Tailwind existen con cada tema? La web no trae
// ninguna (paquetes/tokens/LEEME.md: «Tailwind no trae nada propio»). Uniwind
// pide declarar --spacing, y con él vuelven los pasos de espacio fuera de la
// escala. Aquí se cuenta cuáles, compilando una lista de clases con cada tema.
//
// Uso, desde bench/catalogo-movil/:  node medir/clases-de-fabrica.mjs
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { compile } from "@tailwindcss/node";

const requerir = createRequire(import.meta.url);
const { compilar } = requerir("./estilos-del-telefono.cjs");
const { entregado } = requerir("./tema-de-la-web.cjs");

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const BASE = fileURLToPath(new URL("../src/", import.meta.url));
// La misma lista, pedida a mano en una hoja, para compilarla como la compila el teléfono.
const HOJA_DEL_TELEFONO = "medir/hojas/clases-de-fabrica.css";

/**
 * Uniwind guarda dentro de node_modules/uniwind/ una hoja con la lista de las
 * variables del último tema que construyó, y «@import "uniwind"» lee esa. Aquí
 * se compila con Tailwind a secas, sin el complemento de Uniwind que la
 * rehace: se le pide con su orden de terminal, para la hoja del catálogo.
 */
function rehacerLaHojaDeUniwind() {
  const orden = spawnSync(
    "node_modules/.bin/uniwind",
    ["generate-artifacts", "--css", "src/global.css"],
    { cwd: RAIZ, encoding: "utf8" },
  );
  if (orden.status !== 0) throw new Error(`uniwind generate-artifacts falló:\n${orden.stderr}`);
}

// Dos clases de los tokens, de control, y una de cada familia de fábrica.
const CLASES = {
  "p-4": "un paso de la escala de los tokens",
  "bg-primary": "un color de los tokens",
  "p-5": "un paso de espacio fuera de la escala",
  "h-9": "una altura fuera de la escala",
  "mt-7": "un margen fuera de la escala",
  "bg-red-500": "un color de fábrica",
  "rounded-lg": "una esquina de fábrica",
  "text-xl": "un tamaño de letra de fábrica",
  "shadow-md": "una sombra de fábrica",
  "md:p-4": "un corte de pantalla de fábrica",
};

const HOJAS = {
  "el tema de la web": `@import "tailwindcss/utilities.css" layer(utilities);
@import "../../../paquetes/tokens/generado/tema.web.css";`,
  "el tema del teléfono con Uniwind": `@import "coddvisor-bench-catalogo-movil/tema.movil.css";
@import "tailwindcss/utilities.css" layer(utilities);
@import "uniwind";`,
  // El reinicio de la web (--*: initial) delante del tema, y todo antes que Uniwind.
  "el tema del teléfono con el reinicio delante": `@import "coddvisor-bench-catalogo-movil/reinicio.css";
@import "coddvisor-bench-catalogo-movil/tema.movil.css";
@import "tailwindcss/utilities.css" layer(utilities);
@import "uniwind";`,
  // Con el tema de fábrica de Tailwind entero, como en la guía de Uniwind.
  "el tema del teléfono con el Tailwind de fábrica": `@import "tailwindcss";
@import "coddvisor-bench-catalogo-movil/tema.movil.css";
@import "uniwind";`,
};

/** Las clases de la lista que quedan en la hoja compilada para el teléfono, con el transformador de Uniwind. */
async function enElTelefono() {
  const pedidas = /@source inline\("([^"]+)"\)/.exec(
    readFileSync(new URL(`../${HOJA_DEL_TELEFONO}`, import.meta.url), "utf8"),
  )?.[1];
  if (pedidas?.split(" ").sort().join(" ") !== Object.keys(CLASES).sort().join(" ")) {
    throw new Error(`${HOJA_DEL_TELEFONO} ya no pide las mismas clases que este programa`);
  }
  const { codigo } = await compilar(HOJA_DEL_TELEFONO, "ios");
  const { stylesheet } = entregado(codigo);
  return Object.fromEntries(Object.keys(CLASES).map((clase) => [clase, clase in stylesheet]));
}

export async function medirLasClasesDeFabrica() {
  // Primero el teléfono: su compilación rehace la hoja de Uniwind para otra hoja.
  const telefono = await enElTelefono();
  rehacerLaHojaDeUniwind();
  const resultado = {};
  for (const [nombre, hoja] of Object.entries(HOJAS)) {
    const compilador = await compile(hoja, { base: BASE, onDependency() {} });
    resultado[nombre] = Object.fromEntries(
      Object.keys(CLASES).map((clase) => {
        const selector = `.${clase.replace(":", "\\:")}`;
        return [clase, compilador.build([clase]).includes(`${selector} {`)];
      }),
    );
  }
  resultado["el tema del teléfono, en la hoja compilada para el teléfono"] = telefono;
  return { clases: CLASES, existe: resultado };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await medirLasClasesDeFabrica(), null, 2));
}
