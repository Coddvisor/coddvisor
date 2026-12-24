// Arma el tema del teléfono de la prueba T9 desde los tokens de verdad
// (paquetes/tokens/generado/), que solo se leen. No es el generador de la
// tarea T5: ese lo escribirá paquetes/tokens/generar.ts. Aquí se arma lo justo
// para medir, en dos escrituras:
//
//   tema.movil.css             Como lo decidió el plan (decisión 2): los modos
//                              con los nombres de Uniwind (light y dark), cada
//                              valor ya resuelto y una sola letra por familia.
//   tema.movil.encadenado.css  Lo mismo escrito como la web: las clases leen su
//                              variable con «@theme inline reference» y las
//                              variables se encadenan (--primary lee
//                              --palette-amber). Sirve para medir si Uniwind lo
//                              entiende.
//   tema.movil.json            Lo que leen las historias y las pruebas: los
//                              modos, cada escala de esquinas en píxeles y el
//                              valor que debe verse en cada modo.
//
// Se corre con «node tema/armar-tema.mjs» desde bench/catalogo-movil/.
// Con «--revisar» no escribe: falla si lo guardado no es lo que sale hoy de
// los tokens.
import { readFileSync, writeFileSync } from "node:fs";
import { escalasDeRadio, temas } from "../../../paquetes/tokens/generado/nombres.ts";

const TOKENS = new URL("../../../paquetes/tokens/generado/", import.meta.url);
const AQUI = new URL("./", import.meta.url);

// Uniwind trae dos modos con nombre fijo. El primero de los tokens es el de
// fábrica (claro); si los tokens suman un tercero, esta lista lo dice.
const MODO_DE_UNIWIND = { claro: "light", oscuro: "dark" };
for (const tema of temas) {
  if (!(tema in MODO_DE_UNIWIND)) throw new Error(`El modo «${tema}» no tiene nombre en Uniwind`);
}
const [modoDeFabrica] = temas;
const [escalaDeFabrica] = escalasDeRadio;

/** Los bloques de una hoja generada: selector → (variable → valor). */
function leerBloques(css) {
  const bloques = new Map();
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector, cuerpo] of sinComentarios.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declaraciones = new Map();
    for (const [, nombre, valor] of cuerpo.matchAll(/(--[\w*-]+)\s*:\s*([^;]+);/g)) {
      declaraciones.set(nombre, valor.trim());
    }
    // Lo que va antes del bloque y termina en «;» (un @import) no es su selector.
    bloques.set(selector.split(";").at(-1).trim(), declaraciones);
  }
  return bloques;
}

function bloque(bloques, selector) {
  const encontrado = bloques.get(selector);
  if (!encontrado) throw new Error(`Los tokens ya no traen el bloque «${selector}»`);
  return encontrado;
}

const variables = leerBloques(readFileSync(new URL("variables.css", TOKENS), "utf8"));
const temaWeb = leerBloques(readFileSync(new URL("tema.web.css", TOKENS), "utf8"));

const raiz = bloque(variables, ":root");
/** Lo que cada modo cambia sobre la raíz. El de fábrica no cambia nada. */
const delModo = Object.fromEntries(
  temas.map((tema) => [
    tema,
    tema === modoDeFabrica ? new Map() : bloque(variables, `[data-tema="${tema}"]`),
  ]),
);
/** Lo que cada escala de esquinas cambia sobre la raíz. La de fábrica, nada. */
const deLaEscala = Object.fromEntries(
  escalasDeRadio.map((escala) => [
    escala,
    escala === escalaDeFabrica ? new Map() : bloque(variables, `[data-radio="${escala}"]`),
  ]),
);
/** Qué variable lee cada clase de Tailwind (--color-primary lee --primary). */
const clases = bloque(temaWeb, "@theme inline reference");
/** Lo que la web declara suelto en su tema: los cortes y la letra de fábrica. */
const sueltasDeLaWeb = new Map(
  [...bloque(temaWeb, "@theme")].filter(([nombre]) => nombre !== "--*"),
);

const REFERENCIA = /var\((--[\w-]+)\)/g;

/** El valor con cada var() reemplazado por lo que vale, mirando las capas en orden. */
function resolver(valor, capas, camino = []) {
  return valor.replace(REFERENCIA, (_, nombre) => {
    if (camino.includes(nombre)) throw new Error(`Ciclo: ${[...camino, nombre].join(" → ")}`);
    const capa = capas.find((c) => c.has(nombre));
    if (!capa) throw new Error(`Ningún bloque declara ${nombre}`);
    return resolver(capa.get(nombre), capas, [...camino, nombre]);
  });
}

/** Si el valor, siguiendo su cadena, llega a algo que algún modo cambia. */
function cambiaConElModo(valor, camino = []) {
  return [...valor.matchAll(REFERENCIA)].some(([, nombre]) => {
    if (camino.includes(nombre)) return false;
    if (temas.some((tema) => delModo[tema].has(nombre))) return true;
    return cambiaConElModo(raiz.get(nombre) ?? "", [...camino, nombre]);
  });
}

/** React Native no acepta una lista de letras: queda la primera. */
function unaSolaLetra(valor) {
  const [primera] = valor.split(",");
  return primera.trim();
}

const esLetra = (nombre) => nombre.startsWith("--font-family-");

// --- La escritura resuelta (decisión 2 del plan) -----------------------------

const capasDe = (tema, escala = escalaDeFabrica) => [deLaEscala[escala], delModo[tema], raiz];

/** Cada clave de Tailwind con su valor resuelto en un modo. */
function clavesResueltas(tema) {
  const resueltas = new Map();
  for (const [clave, valor] of [...sueltasDeLaWeb, ...clases]) {
    const esFamilia = [...valor.matchAll(REFERENCIA)].some(([, nombre]) => esLetra(nombre));
    const resuelto = resolver(valor, capasDe(tema));
    resueltas.set(clave, esFamilia ? unaSolaLetra(resuelto) : resuelto);
  }
  return resueltas;
}

const porModo = Object.fromEntries(temas.map((tema) => [tema, clavesResueltas(tema)]));

/** Las claves que nombran una letra, con la lista entera de los tokens. */
const letrasEnteras = [...sueltasDeLaWeb, ...clases]
  .filter(([, valor]) => [...valor.matchAll(REFERENCIA)].some(([, nombre]) => esLetra(nombre)))
  .map(([clave, valor]) => [clave, resolver(valor, capasDe(modoDeFabrica))]);
const clavesDelModo = [...clases.keys()].filter((clave) => cambiaConElModo(clases.get(clave)));
const clavesFijas = [...sueltasDeLaWeb.keys(), ...clases.keys()].filter(
  (clave) => !clavesDelModo.includes(clave),
);
for (const clave of clavesFijas) {
  const valores = new Set(temas.map((tema) => porModo[tema].get(clave)));
  if (valores.size !== 1) throw new Error(`${clave} cambia con el modo y quedó entre las fijas`);
}

// Las variables de los tokens con su nombre de la web. Las recetas leen algunas
// por ese nombre, sin pasar por una clave de Tailwind: var(--primary-edge)
// dentro de una sombra, duration-(--duration-press). Por eso la escritura
// resuelta también las declara, todas, con su valor ya resuelto. Una lista
// escrita a mano de «las que hacen falta» se queda corta: lo encontró la
// revisión de esta prueba.
const variablesDelModo = [...raiz.keys()].filter(
  (nombre) => temas.some((tema) => delModo[tema].has(nombre)) || cambiaConElModo(raiz.get(nombre)),
);
const variablesFijas = [...raiz.keys()].filter((nombre) => !variablesDelModo.includes(nombre));
// Las que ya van como clave de Tailwind con el mismo nombre (--radius-button) no se repiten.
const yaEsClave = (nombre) => clavesFijas.includes(nombre) || clavesDelModo.includes(nombre);
const sueltasFijas = variablesFijas.filter((nombre) => !yaEsClave(nombre));
const sueltasDelModo = variablesDelModo.filter((nombre) => !yaEsClave(nombre));
const conUnaLetra = (nombre, valor) => (esLetra(nombre) ? unaSolaLetra(valor) : valor);
/** El valor de una variable suelta en un modo, ya resuelto. */
const sueltaResuelta = (nombre, tema) =>
  conUnaLetra(nombre, resolver(`var(${nombre})`, capasDe(tema)));

// Uniwind lo pide: sus utilidades del área segura (m-safe-or-4) llaman a
// --spacing(), y Tailwind no compila una hoja que las trae si el tema no
// declara --spacing, el paso de la escala. En los tokens es --space-1. La web
// no lo declara a propósito, para que no existan los pasos fuera de la escala
// (p-5): con él, en el teléfono vuelven a existir. Lo dice el informe.
const PASO_DE_LA_ESCALA = "--space-1";
if (!raiz.has(PASO_DE_LA_ESCALA)) throw new Error(`Los tokens ya no traen ${PASO_DE_LA_ESCALA}`);
const COMENTARIO_DEL_PASO = `/* Uniwind lo pide: sus utilidades del área segura llaman a --spacing(). Es
       ${PASO_DE_LA_ESCALA} de los tokens. Con él vuelven a existir los pasos fuera de la escala. */`;

const AVISO =
  "Armado por bench/catalogo-movil/tema/armar-tema.mjs desde paquetes/tokens/generado/ (variables.css y tema.web.css). No se edita a mano: se cambian los tokens y se corre «node tema/armar-tema.mjs». Es el tema del teléfono de la prueba T9, no el de la tarea T5.";

const declarar = (pares, sangria) =>
  pares.map(([nombre, valor]) => `${sangria}${nombre}: ${valor};`).join("\n");

const temaResuelto = `/* ${AVISO} */

/* Todo va en la capa «theme», y esta hoja se importa antes que Uniwind: así
   Tailwind deja las variables del tema en esa capa, debajo de las de cada modo.
   Si Uniwind va primero, quedan fuera de toda capa y tapan los colores. */
@layer theme {
  /* Lo que no cambia con el modo: cada clase de Tailwind con su valor ya
     resuelto. Las esquinas son las de la escala «${escalaDeFabrica}», la de fábrica: las
     otras se cambian con la app abierta (tema.movil.json). */
  @theme {
    ${COMENTARIO_DEL_PASO}
    --spacing: ${resolver(raiz.get(PASO_DE_LA_ESCALA), capasDe(modoDeFabrica))};
${declarar(
  clavesFijas.map((clave) => [clave, porModo[modoDeFabrica].get(clave)]),
  "    ",
)}
  }

  :root {
    /* Las variables de los tokens con su nombre de la web, para lo que las
       recetas leen por su variable y no por una clase. */
${declarar(
  sueltasFijas.map((nombre) => [nombre, sueltaResuelta(nombre, modoDeFabrica)]),
  "    ",
)}

    /* Lo que cambia con el modo, con los nombres de Uniwind: primero las claves
       de Tailwind y después las variables con su nombre de la web. */
${temas
  .map(
    (tema) => `    @variant ${MODO_DE_UNIWIND[tema]} {
${declarar(
  [
    ...clavesDelModo.map((clave) => [clave, porModo[tema].get(clave)]),
    ...sueltasDelModo.map((nombre) => [nombre, sueltaResuelta(nombre, tema)]),
  ],
  "      ",
)}
    }`,
  )
  .join("\n")}

    /* Solo en el navegador, para el catálogo: la lista entera de los tokens.
       Sin el archivo de la letra, cae a la del sistema, como la web, y no a la
       de fábrica del navegador. En el teléfono queda el nombre solo de arriba. */
    @variant web {
${declarar(
  [
    ...letrasEnteras,
    ...sueltasFijas
      .filter(esLetra)
      .map((nombre) => [nombre, resolver(raiz.get(nombre), capasDe(modoDeFabrica))]),
  ],
  "      ",
)}
    }
  }
}
`;

// --- La escritura encadenada, como la web ------------------------------------

const temaEncadenado = `/* ${AVISO}
   Esta es la escritura encadenada: la misma información que tema.movil.css, escrita como la web. */

/* En la capa «theme» y antes que Uniwind, igual que tema.movil.css. */
@layer theme {
  /* Los cortes y la letra de fábrica, como en tema.web.css. */
  @theme {
${declarar([...sueltasDeLaWeb], "    ")}
  }

  /* Cada clase lee su variable sin copiar el valor, igual que en tema.web.css. */
  @theme inline reference {
    ${COMENTARIO_DEL_PASO}
    --spacing: var(${PASO_DE_LA_ESCALA});
${declarar([...clases], "    ")}
  }

  :root {
    /* Los valores y lo que no cambia con el modo, con sus cadenas. */
${declarar(
  variablesFijas.map((nombre) => [nombre, conUnaLetra(nombre, raiz.get(nombre))]),
  "    ",
)}

    /* Lo que cambia con el modo, con sus cadenas y los nombres de Uniwind. */
${temas
  .map(
    (tema) => `    @variant ${MODO_DE_UNIWIND[tema]} {
${declarar(
  variablesDelModo.map((nombre) => [nombre, delModo[tema].get(nombre) ?? raiz.get(nombre)]),
  "      ",
)}
    }`,
  )
  .join("\n")}

    /* Solo en el navegador, para el catálogo: la lista entera de los tokens. */
    @variant web {
${declarar(
  variablesFijas.filter(esLetra).map((nombre) => [nombre, raiz.get(nombre)]),
  "      ",
)}
    }
  }
}
`;

// --- Lo que leen las historias y las pruebas ---------------------------------

/** Un color de los tokens (#rgb, #rgba, #rrggbb o #rrggbbaa) en sus cuatro canales, o nada. */
function canales(valor) {
  const hex = /^#([0-9a-f]{3,8})$/i.exec(valor)?.[1];
  if (!hex || ![3, 4, 6, 8].includes(hex.length)) return undefined;
  const pares = hex.length <= 4 ? [...hex].map((c) => c + c) : hex.match(/../g);
  const [r, g, b, a = 255] = pares.map((par) => Number.parseInt(par, 16));
  return [r, g, b, a / 255];
}

/** Una medida de los tokens en píxeles, con el rem del navegador y de Uniwind. */
const PIXELES_POR_REM = 16;
function pixeles(valor) {
  const medida = /^(-?[\d.]+)(px|rem)$/.exec(valor);
  if (!medida) return undefined;
  return Number(medida[1]) * (medida[2] === "rem" ? PIXELES_POR_REM : 1);
}

const radios = [...clases.keys()].filter((clave) => clave.startsWith("--radius-"));

const datos = {
  aviso: AVISO,
  modos: temas.map((tema) => ({ nombre: tema, uniwind: MODO_DE_UNIWIND[tema] })),
  // Cada escala de esquinas en píxeles, lista para Uniwind.updateCSSVariables.
  escalasDeRadio: Object.fromEntries(
    escalasDeRadio.map((escala) => [
      escala,
      Object.fromEntries(
        radios.map((clave) => {
          const valor = pixeles(resolver(clases.get(clave), capasDe(modoDeFabrica, escala)));
          if (valor === undefined) throw new Error(`${clave} no está en píxeles ni en rem`);
          return [clave, valor];
        }),
      ),
    ]),
  ),
  // Lo que debe verse: cada clave con su valor de los tokens y, si es un color
  // o una medida, en la forma que comparan las pruebas.
  valores: Object.fromEntries(
    temas.map((tema) => [
      tema,
      Object.fromEntries(
        [
          ...porModo[tema],
          // Y las variables que las recetas leen por su nombre de la web.
          ...sueltasDelModo.map((nombre) => [nombre, sueltaResuelta(nombre, tema)]),
        ].map(([clave, valor]) => [
          clave,
          { valor, canales: canales(valor), pixeles: pixeles(valor) },
        ]),
      ),
    ]),
  ),
  // Las variables que no cambian con el modo y que las recetas leen por su nombre.
  variablesSinClase: Object.fromEntries(
    sueltasFijas.map((nombre) => {
      const valor = sueltaResuelta(nombre, modoDeFabrica);
      return [nombre, { valor, canales: canales(valor), pixeles: pixeles(valor) }];
    }),
  ),
};

const archivos = [
  ["tema.movil.css", temaResuelto],
  ["tema.movil.encadenado.css", temaEncadenado],
  ["tema.movil.json", `${JSON.stringify(datos, null, 2)}\n`],
];

if (process.argv.includes("--revisar")) {
  const viejos = archivos.filter(
    ([nombre, contenido]) => readFileSync(new URL(nombre, AQUI), "utf8") !== contenido,
  );
  if (viejos.length > 0) {
    console.error(
      `El tema guardado ya no es el de los tokens: ${viejos.map(([n]) => n).join(", ")}. Corra «node tema/armar-tema.mjs».`,
    );
    process.exit(1);
  }
  console.log("El tema guardado es el que sale hoy de los tokens.");
} else {
  for (const [nombre, contenido] of archivos) writeFileSync(new URL(nombre, AQUI), contenido);
  console.log(
    `Tema armado: ${clavesFijas.length} claves fijas y ${clavesDelModo.length} por modo; ${sueltasFijas.length} variables con su nombre de la web y ${sueltasDelModo.length} por modo; ${escalasDeRadio.length} escalas de esquinas.`,
  );
}
