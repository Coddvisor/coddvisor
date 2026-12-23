// Corre la prueba T9 entera y deja su resultado en
// bench/resultados/catalogo-movil.json: cada criterio de la decisión 4 del plan
// («El tema y los primeros componentes de la app») con «pasa» o «falla», lo
// que se midió y con qué orden. El informe que se lee es
// bench/resultados/catalogo-movil.md; este archivo es su evidencia.
//
// Uso, desde bench/catalogo-movil/:  node medir/todo.mjs [--rep=5]
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus, loadavg, platform, release, totalmem } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { medirLasClasesDeFabrica } from "./clases-de-fabrica.mjs";
import { medirElModoDeDesarrollo } from "./modo-de-desarrollo.mjs";
import { construirEncadenado, medirConstruccion } from "./tiempo-de-construir.mjs";

const requerir = createRequire(import.meta.url);
const { escribir } = requerir("./estilos-del-telefono.cjs");
const { medirElTemaDeLaWeb } = requerir("./tema-de-la-web.cjs");
const { medirElOrdenDeLaHoja } = requerir("./orden-de-la-hoja.cjs");

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const RESULTADOS = fileURLToPath(new URL("../../resultados/", import.meta.url));
const CORRIDAS = join(RAIZ, ".corridas");
const repeticiones = Number(
  process.argv.map((a) => /^--rep=(\d+)$/.exec(a)?.[1]).find(Boolean) ?? 5,
);

if (process.cwd() !== RAIZ.replace(/\/$/, "")) {
  console.error(`Corra esto desde ${RAIZ}: Uniwind busca su hoja desde donde se corre.`);
  process.exit(1);
}
mkdirSync(CORRIDAS, { recursive: true });

/** Corre una orden de node_modules/.bin y dice cómo salió. */
function correr(programa, argumentos, entorno = {}) {
  const inicio = performance.now();
  const corrida = spawnSync(join(RAIZ, "node_modules/.bin", programa), argumentos, {
    cwd: RAIZ,
    encoding: "utf8",
    env: { ...process.env, ...entorno },
  });
  return {
    orden: [programa, ...argumentos].join(" "),
    salida: corrida.status,
    ms: Math.round(performance.now() - inicio),
    texto: `${corrida.stdout}\n${corrida.stderr}`,
  };
}

const leer = (ruta) => JSON.parse(readFileSync(ruta, "utf8"));
const version = (paquete) => leer(join(RAIZ, "node_modules", paquete, "package.json")).version;

// --- 1. El tema guardado es el que sale hoy de los tokens ---------------------
console.log("1 de 10. El tema, contra los tokens de hoy...");
const revisionDelTema = spawnSync(process.execPath, ["tema/armar-tema.mjs", "--revisar"], {
  cwd: RAIZ,
  encoding: "utf8",
});
const temaAlDia = revisionDelTema.status === 0;

// --- 2. El tiempo de construir ------------------------------------------------
console.log(`2 de 10. El tiempo de construir, ${repeticiones} veces...`);
// Cuánto trabajo tenía la máquina en el último minuto: si otra sesión mide a la
// vez, la cifra sale más lenta de lo que es.
const [cargaDelEquipo] = loadavg();
const construccion = medirConstruccion({ repeticiones });
const encadenado = construirEncadenado();

// --- 3. El navegador: Playwright y axe contra el catálogo construido ----------
console.log("3 de 10. El catálogo mientras se trabaja (storybook dev)...");
const desarrollo = await medirElModoDeDesarrollo();

console.log("4 de 10. Las pruebas del navegador...");
const navegador = correr("playwright", ["test"]);
const pruebasDelNavegador = [];
(function recoger(grupos) {
  for (const grupo of grupos ?? []) {
    for (const caso of grupo.specs ?? []) {
      for (const prueba of caso.tests) {
        pruebasDelNavegador.push({
          archivo: caso.file,
          titulo: caso.title,
          proyecto: prueba.projectName,
          paso: prueba.status === "expected",
          saltada: prueba.status === "skipped",
        });
      }
    }
    recoger(grupo.suites);
  }
})(leer(join(CORRIDAS, "navegador.json")).suites);

// --- 4. jest-expo, de fábrica y preparado -------------------------------------
console.log("5 de 10. jest-expo de fábrica...");
const jestDeFabrica = correr("jest", [
  "--config",
  "jest.config.cjs",
  "--json",
  "--outputFile=.corridas/jest-de-fabrica.json",
]);
console.log("6 de 10. jest-expo preparado...");
const jestPreparado = correr("jest", [
  "--config",
  "jest.preparado.config.cjs",
  "--json",
  "--outputFile=.corridas/jest-preparado.json",
]);
const pruebasDeJest = (archivo) =>
  leer(join(CORRIDAS, archivo)).testResults.flatMap((resultado) =>
    resultado.assertionResults.map((prueba) => ({
      archivo: relative(RAIZ, resultado.name),
      titulo: prueba.fullName,
      paso: prueba.status === "passed",
    })),
  );
const deFabrica = pruebasDeJest("jest-de-fabrica.json");
const preparado = pruebasDeJest("jest-preparado.json");

// --- 5. Los tipos, y lo que queda para el teléfono ----------------------------
console.log("7 de 10. Los tipos con TypeScript...");
const tipos = correr("tsc", []);
// La hoja para Android primero: la de iPhone queda guardada al final, que es la que usa jest-expo.
const hojaDeAndroid = await escribir("src/global.css", "android");
const hojaDelTelefono = await escribir("src/global.css", "ios");
const hojaEncadenada = await escribir("src/global.encadenado.css", "ios");
const iguales =
  readFileSync(hojaDeAndroid.destino, "utf8") === readFileSync(hojaDelTelefono.destino, "utf8");

// --- 6. El tema de la web, tal cual -------------------------------------------
console.log("8 de 10. El tema de la web tal cual, para el teléfono...");
const temaDeLaWeb = await medirElTemaDeLaWeb();

console.log("9 de 10. El orden de la hoja y cómo se importa el tema...");
const ordenDeLaHoja = await medirElOrdenDeLaHoja();

console.log("10 de 10. Las clases de fábrica de Tailwind que existen con cada tema...");
const clasesDeFabrica = await medirLasClasesDeFabrica();

// --- Cada criterio ------------------------------------------------------------
const cuenta = (pruebas) => {
  const contadas = pruebas.filter((p) => !p.saltada);
  return { pasaron: contadas.filter((p) => p.paso).length, total: contadas.length };
};
const todas = ({ pasaron, total }) => total > 0 && pasaron === total;
const resultado = (...cuentas) => (cuentas.every(todas) ? "pasa" : "falla");
const delNavegador = (archivo, proyecto) =>
  cuenta(
    pruebasDelNavegador.filter(
      (p) => p.archivo.endsWith(archivo) && (proyecto === undefined || p.proyecto === proyecto),
    ),
  );
const deJest = (pruebas, archivo) => cuenta(pruebas.filter((p) => p.archivo.endsWith(archivo)));

const tema = leer(join(RAIZ, "tema/tema.movil.json"));
const capturas = tema.modos.map((modo) => {
  const nombre = `catalogo-movil-375-${modo.nombre}.png`;
  const png = readFileSync(join(RESULTADOS, nombre));
  return {
    archivo: `bench/resultados/${nombre}`,
    ancho: png.readUInt32BE(16),
    alto: png.readUInt32BE(20),
    bytes: statSync(join(RESULTADOS, nombre)).size,
  };
});

// El plan no fijó un tope para construir. Se toma el que ya usa la web: sus
// pruebas del navegador esperan hasta dos minutos a que el catálogo construya
// y se sirva (paquetes/ui-web/playwright.config.ts, webServer.timeout).
const TOPE_DE_LA_WEB_MS = 120_000;

const modos = delNavegador("modos.e2e.ts", "resuelto");
const esquinas = delNavegador("esquinas.e2e.ts", "resuelto");
const axe = delNavegador("axe.e2e.ts", "resuelto");
const captura = delNavegador("captura.e2e.ts", "resuelto");
const encadenadoEnElNavegador = cuenta(pruebasDelNavegador.filter((p) => p.proyecto === "encadenado"));
const encadenadoEnElTelefono = deJest(preparado, "encadenado.test.tsx");
const esquinasEnElTelefono = deJest(preparado, "esquinas.test.tsx");
const clasesEnElTelefono = deJest(preparado, "clases.test.tsx");
const modoEnElTelefono = deJest(preparado, "modo.test.tsx");
const fabrica = cuenta(deFabrica);

const criterios = [
  {
    criterio: "Claro y oscuro",
    resultado: resultado(modos),
    orden: "npm run e2e (pruebas-navegador/modos.e2e.ts, proyecto «resuelto»)",
    pruebas: modos,
    evidencia:
      "Cada pieza se pinta con el color y la medida de los tokens en los dos modos, y el modo pedido manda sobre el del equipo.",
  },
  {
    criterio: "Las esquinas cambiadas con la vista abierta",
    resultado: resultado(esquinas),
    orden: "npm run e2e (pruebas-navegador/esquinas.e2e.ts, proyecto «resuelto»)",
    pruebas: esquinas,
    evidencia:
      "Las tres escalas, por un toque dentro de la historia y por la barra de Storybook, sin recargar ni volver a montar lo ya dibujado.",
  },
  {
    criterio: "axe",
    resultado: resultado(axe),
    orden: "npm run e2e (pruebas-navegador/axe.e2e.ts, proyecto «resuelto»)",
    pruebas: axe,
    evidencia: `${construccion.historias} historias por ${tema.modos.length} modos sin faltas de WCAG 2.2 AA, y dos casos de control en que axe sí encuentra la falta puesta a propósito.`,
  },
  {
    criterio: "Una captura a 375",
    resultado: resultado(captura),
    orden: "npm run e2e (pruebas-navegador/captura.e2e.ts)",
    pruebas: captura,
    evidencia: "Una por modo, sin desplazamiento horizontal, y dos capturas seguidas salen iguales.",
    capturas,
  },
  {
    criterio: "El tiempo de construir",
    resultado: construccion.sinCacheMs < TOPE_DE_LA_WEB_MS ? "pasa" : "falla",
    orden: `node medir/tiempo-de-construir.mjs --rep=${repeticiones}`,
    evidencia: `${construccion.sinCacheMs} ms la primera vez y ${construccion.medianaMs} ms de mediana en las ${repeticiones} siguientes, con ${construccion.historias} historias.`,
    tope: `${TOPE_DE_LA_WEB_MS} ms: lo que esperan las pruebas del navegador de la web a que su catálogo construya y se sirva. El plan no fijó uno.`,
    cifras: { ...construccion, encadenadoMs: encadenado.ms, cargaDelEquipo },
  },
  {
    criterio: "Uniwind entiende «@theme inline reference» y las variables encadenadas",
    resultado: resultado(encadenadoEnElNavegador, encadenadoEnElTelefono),
    orden:
      "npm run e2e (proyecto «encadenado») y npm run pruebas:preparado (pruebas/preparado/encadenado.test.tsx)",
    pruebas: { navegador: encadenadoEnElNavegador, telefono: encadenadoEnElTelefono },
    evidencia:
      "La escritura encadenada del tema (tema/tema.movil.encadenado.css) da los mismos colores, medidas y esquinas que la resuelta, en el navegador y en el programa del teléfono de Uniwind.",
  },
  {
    criterio: "updateCSSVariables repinta lo ya dibujado",
    resultado: resultado(delNavegador("esquinas.e2e.ts"), esquinasEnElTelefono),
    orden:
      "npm run e2e (pruebas-navegador/esquinas.e2e.ts, los dos proyectos) y npm run pruebas:preparado (pruebas/preparado/esquinas.test.tsx)",
    pruebas: { navegador: delNavegador("esquinas.e2e.ts"), telefono: esquinasEnElTelefono },
    evidencia:
      "En el navegador cambian las mismas piezas, sin volver a montarse. En el programa del teléfono de Uniwind, bajo jest-expo, las piezas montadas se vuelven a dibujar con las esquinas nuevas y se montan una sola vez.",
    noSePudoComprobar:
      "En un aparato de verdad (Hermes y la pantalla). Aquí corre el mismo programa de Uniwind para el teléfono, pero sobre Node.",
  },
  {
    criterio: "jest-expo resuelve className",
    resultado: resultado(clasesEnElTelefono, modoEnElTelefono, cuenta(preparado)),
    orden: "npm run pruebas:de-fabrica y npm run pruebas:preparado",
    pruebas: {
      deFabrica: fabrica,
      preparado: { clases: clasesEnElTelefono, modo: modoEnElTelefono, todas: cuenta(preparado) },
    },
    evidencia:
      "De fábrica, no: className pasa de largo y Uniwind ni siquiera carga (las dos pruebas de pruebas/de-fabrica lo dejan escrito). Preparado con tres piezas (jest.preparado.config.cjs), sí: cada pieza da el estilo de los tokens en claro y en oscuro.",
    deFabricaResuelve: false,
  },
];

const informe = {
  prueba: "T9: el catálogo del teléfono en el navegador, con Storybook, React Native Web y Uniwind",
  tarea: "T2 de «El tema y los primeros componentes de la app» (EX-17, EX-18)",
  fecha: new Date().toLocaleDateString("sv-SE"),
  equipo: {
    procesador: cpus()[0]?.model,
    nucleos: cpus().length,
    memoriaGB: Math.round(totalmem() / 2 ** 30),
    sistema: `${platform()} ${release()}`,
    node: process.version,
  },
  versiones: Object.fromEntries(
    [
      "storybook",
      "@storybook/react-native-web-vite",
      "vite-plugin-rnw",
      "vite",
      "tailwindcss",
      "@tailwindcss/vite",
      "uniwind",
      "react",
      "react-dom",
      "react-native",
      "react-native-web",
      "expo",
      "jest-expo",
      "jest",
      "@testing-library/react-native",
      "@playwright/test",
      "@axe-core/playwright",
      "typescript",
    ].map((paquete) => [paquete, version(paquete)]),
  ),
  // Uniwind lleva por dentro su propio Tailwind, con el que compila para el teléfono.
  tailwindDentroDeUniwind: leer(
    join(RAIZ, "node_modules/uniwind/node_modules/@tailwindcss/node/package.json"),
  ).version,
  temaAlDiaConLosTokens: temaAlDia,
  criterios,
  corridas: {
    navegador: { orden: navegador.orden, salida: navegador.salida, ms: navegador.ms, ...cuenta(pruebasDelNavegador) },
    jestDeFabrica: { orden: jestDeFabrica.orden, salida: jestDeFabrica.salida, ms: jestDeFabrica.ms, ...fabrica },
    jestPreparado: { orden: jestPreparado.orden, salida: jestPreparado.salida, ms: jestPreparado.ms, ...cuenta(preparado) },
    tipos: { orden: tipos.orden, salida: tipos.salida, ms: tipos.ms },
  },
  modoDeDesarrollo: { ...desarrollo, comoSeCorre: "node medir/modo-de-desarrollo.mjs" },
  hojaParaElTelefono: {
    orden: "node medir/estilos-del-telefono.cjs src/global.css ios",
    resueltaBytes: hojaDelTelefono.bytes,
    encadenadaBytes: hojaEncadenada.bytes,
    igualEnAndroidYEnIphone: iguales,
    avisosDeUniwind: [...hojaDelTelefono.avisos, ...hojaEncadenada.avisos, ...hojaDeAndroid.avisos],
  },
  temaDeLaWebTalCual: { orden: "node medir/tema-de-la-web.cjs", hojas: temaDeLaWeb },
  ordenDeLaHoja: { orden: "node medir/orden-de-la-hoja.cjs", hojas: ordenDeLaHoja },
  clasesDeFabricaDeTailwind: { orden: "node medir/clases-de-fabrica.mjs", ...clasesDeFabrica },
  pruebas: { navegador: pruebasDelNavegador, jestDeFabrica: deFabrica, jestPreparado: preparado },
};

writeFileSync(join(RESULTADOS, "catalogo-movil.json"), `${JSON.stringify(informe, null, 2)}\n`);

console.log("\nCriterio por criterio:");
for (const { criterio, resultado: como, evidencia } of criterios) {
  console.log(`  ${como === "pasa" ? "PASA " : "FALLA"}  ${criterio}\n         ${evidencia}`);
}
console.log(`\nQuedó en bench/resultados/catalogo-movil.json`);

const fallas = [
  !temaAlDia && "el tema guardado no es el de los tokens",
  !(desarrollo.arranca && desarrollo.coloresDelOtroModo && desarrollo.esquinasConLaVistaAbierta) &&
    "el catálogo mientras se trabaja",
  navegador.salida !== 0 && "las pruebas del navegador",
  jestDeFabrica.salida !== 0 && "jest-expo de fábrica",
  jestPreparado.salida !== 0 && "jest-expo preparado",
  tipos.salida !== 0 && "los tipos",
  ...criterios.filter((c) => c.resultado !== "pasa").map((c) => `el criterio «${c.criterio}»`),
].filter(Boolean);
if (fallas.length > 0) {
  console.error(`\nFalló: ${fallas.join(", ")}.`);
  process.exit(1);
}
