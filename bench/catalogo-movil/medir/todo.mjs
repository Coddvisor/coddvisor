// Corre la prueba T9 entera y deja su resultado en
// bench/resultados/catalogo-movil.json: cada criterio de la decisión 4 del plan
// («El tema y los primeros componentes de la app») con «pasa» o «falla», lo
// que se midió y con qué orden. El informe que se lee es
// bench/resultados/catalogo-movil.md; este archivo es su evidencia.
//
// Uso, desde bench/catalogo-movil/:  node medir/todo.mjs [--rep=5]
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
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
const { medirLasRecetasDeVerdad } = requerir("./recetas-de-verdad.cjs");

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

// Lo de una corrida anterior no cuenta: cada vez se empieza sin nada.
rmSync(CORRIDAS, { recursive: true, force: true });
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
  };
}

const leer = (ruta) => JSON.parse(readFileSync(ruta, "utf8"));
/** Lo que dejó escrito una corrida, o nada si no llegó a escribirlo. */
const leerSiEsta = (ruta) => (existsSync(ruta) ? leer(ruta) : undefined);
const version = (paquete) => leer(join(RAIZ, "node_modules", paquete, "package.json")).version;
const enOrden = (pruebas) =>
  [...pruebas].sort((a, b) =>
    `${a.archivo} ${a.proyecto ?? ""} ${a.titulo}`.localeCompare(
      `${b.archivo} ${b.proyecto ?? ""} ${b.titulo}`,
    ),
  );

// --- 1. El tema guardado es el que sale hoy de los tokens ---------------------
console.log("1 de 11. El tema, contra los tokens de hoy...");
const revisionDelTema = spawnSync(process.execPath, ["tema/armar-tema.mjs", "--revisar"], {
  cwd: RAIZ,
  encoding: "utf8",
});
if (revisionDelTema.status !== 0) {
  // Medir con un tema viejo daría un resultado que no es de los tokens de hoy.
  console.error(
    "Los tokens cambiaron desde que se armó el tema. Corra «npm run tema» y vuelva a medir.",
  );
  process.exit(1);
}

// --- 2. El tiempo de construir ------------------------------------------------
console.log(`2 de 11. El tiempo de construir, ${repeticiones} veces...`);
// Cuánto trabajo tenía la máquina en el último minuto: si otra sesión mide a la
// vez, la cifra sale más lenta de lo que es.
const [cargaDelEquipo] = loadavg();
const construccion = medirConstruccion({ repeticiones });
const encadenado = construirEncadenado();

console.log("3 de 11. El catálogo mientras se trabaja (storybook dev)...");
const desarrollo = await medirElModoDeDesarrollo();
const desarrolloBien =
  desarrollo.arranca === true &&
  desarrollo.coloresDelOtroModo === true &&
  desarrollo.esquinasConLaVistaAbierta === true &&
  desarrollo.erroresDeConsola.length === 0;

// --- 3. El navegador: Playwright y axe contra el catálogo construido ----------
console.log("4 de 11. Las pruebas del navegador...");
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
})(leerSiEsta(join(CORRIDAS, "navegador.json"))?.suites);

// --- 4. jest-expo, de fábrica y preparado -------------------------------------
console.log("5 de 11. jest-expo de fábrica...");
const jestDeFabrica = correr("jest", [
  "--config",
  "jest.config.cjs",
  "--json",
  "--outputFile=.corridas/jest-de-fabrica.json",
]);
console.log("6 de 11. jest-expo preparado...");
const jestPreparado = correr("jest", [
  "--config",
  "jest.preparado.config.cjs",
  "--json",
  "--outputFile=.corridas/jest-preparado.json",
]);
const pruebasDeJest = (archivo) =>
  (leerSiEsta(join(CORRIDAS, archivo))?.testResults ?? []).flatMap((resultado) =>
    resultado.assertionResults.map((prueba) => ({
      archivo: relative(RAIZ, resultado.name),
      titulo: prueba.fullName,
      paso: prueba.status === "passed",
    })),
  );
const deFabrica = pruebasDeJest("jest-de-fabrica.json");
const preparado = pruebasDeJest("jest-preparado.json");

// --- 5. Los tipos, y lo que queda para el teléfono ----------------------------
console.log("7 de 11. Los tipos con TypeScript...");
const tipos = correr("tsc", []);
// La hoja para Android primero: la de iPhone queda guardada al final, que es la que usa jest-expo.
const hojaDeAndroid = await escribir("src/global.css", "android");
const hojaDelTelefono = await escribir("src/global.css", "ios");
const hojaEncadenada = await escribir("src/global.encadenado.css", "ios");
const iguales =
  readFileSync(hojaDeAndroid.destino, "utf8") === readFileSync(hojaDelTelefono.destino, "utf8");

// --- 6. Lo que explica cómo hay que escribir el tema y las recetas ------------
console.log("8 de 11. El tema de la web tal cual, para el teléfono...");
const temaDeLaWeb = await medirElTemaDeLaWeb();

console.log("9 de 11. El orden de la hoja y cómo se importa el tema...");
const ordenDeLaHoja = await medirElOrdenDeLaHoja();

console.log("10 de 11. Las clases de fábrica de Tailwind que existen con cada tema...");
const clasesDeFabrica = await medirLasClasesDeFabrica();

console.log("11 de 11. Las clases de las recetas de verdad que llegan al teléfono...");
const recetasDeVerdad = await medirLasRecetasDeVerdad();

// --- Cada criterio ------------------------------------------------------------
const cuenta = (pruebas) => {
  const contadas = pruebas.filter((p) => !p.saltada);
  return { pasaron: contadas.filter((p) => p.paso).length, total: contadas.length };
};
const todas = ({ pasaron, total }) => total > 0 && pasaron === total;
/** «pasa» si la orden que corrió esas pruebas terminó bien y pasaron todas. */
const resultado = (ordenes, ...cuentas) =>
  ordenes.every((orden) => orden.salida === 0) && cuentas.every(todas) ? "pasa" : "falla";
const delNavegador = (archivos, proyecto) =>
  cuenta(
    pruebasDelNavegador.filter(
      (p) =>
        archivos.some((archivo) => p.archivo.endsWith(archivo)) &&
        (proyecto === undefined || p.proyecto === proyecto),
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

// El plan no fijó un tope para construir. Se lee el que ya usa la web: lo que
// sus pruebas del navegador esperan a que su catálogo construya y se sirva.
const configuracionDeLaWeb = "paquetes/ui-web/playwright.config.ts";
const esperaDeLaWeb = /webServer:\s*\{[\s\S]*?timeout:\s*([\d_]+)/.exec(
  readFileSync(join(RAIZ, "../..", configuracionDeLaWeb), "utf8"),
)?.[1];
if (!esperaDeLaWeb) throw new Error(`${configuracionDeLaWeb} ya no dice cuánto espera`);
const topeDeLaWebMs = Number(esperaDeLaWeb.replaceAll("_", ""));

// Los modos y las sombras de las recetas: las dos cosas se miran en claro y en oscuro.
const modos = delNavegador(["modos.e2e.ts", "bordes.e2e.ts"], "resuelto");
const esquinas = delNavegador(["esquinas.e2e.ts"], "resuelto");
const axe = delNavegador(["axe.e2e.ts"], "resuelto");
const captura = delNavegador(["captura.e2e.ts"], "resuelto");
const encadenadoEnElNavegador = cuenta(
  pruebasDelNavegador.filter((p) => p.proyecto === "encadenado"),
);
const encadenadoEnElTelefono = deJest(preparado, "encadenado.test.tsx");
const esquinasEnLosDos = delNavegador(["esquinas.e2e.ts"]);
const esquinasEnElTelefono = deJest(preparado, "esquinas.test.tsx");
const fabrica = cuenta(deFabrica);
const todoLoPreparado = cuenta(preparado);
// De fábrica no resuelve className si pasan las dos pruebas que lo dejan escrito.
const deFabricaResuelve = !(jestDeFabrica.salida === 0 && todas(fabrica));

const criterios = [
  {
    criterio: "Claro y oscuro",
    resultado: resultado([navegador], modos),
    orden: "npm run e2e (modos.e2e.ts y bordes.e2e.ts, proyecto «resuelto»)",
    pruebas: modos,
    evidencia:
      "Cada pieza se pinta con el color, la medida y las sombras de los tokens en los dos modos, y el modo pedido manda sobre el del equipo.",
  },
  {
    criterio: "Las esquinas cambiadas con la vista abierta",
    resultado: resultado([navegador], esquinas),
    orden: "npm run e2e (esquinas.e2e.ts, proyecto «resuelto»)",
    pruebas: esquinas,
    evidencia:
      "Las tres escalas, por un toque dentro de la historia y por la barra de Storybook, sin recargar ni volver a montar lo ya dibujado.",
  },
  {
    criterio: "axe",
    resultado: resultado([navegador], axe),
    orden: "npm run e2e (axe.e2e.ts, proyecto «resuelto»)",
    pruebas: axe,
    evidencia: `${construccion.historias} historias por ${tema.modos.length} modos sin faltas de WCAG 2.2 AA, y dos casos de control en que axe sí encuentra la falta puesta a propósito.`,
  },
  {
    criterio: "Una captura a 375",
    resultado: resultado([navegador], captura),
    orden: "npm run e2e (captura.e2e.ts)",
    pruebas: captura,
    evidencia: "Una por modo, sin desplazamiento horizontal, y dos capturas seguidas salen iguales.",
    capturas,
  },
  {
    criterio: "El tiempo de construir",
    // Sin tope en el plan, «pasa» dice poco: construye, y muy por debajo de lo
    // que la web espera a su catálogo. Lo que vale es la cifra.
    resultado: construccion.sinCacheMs < topeDeLaWebMs ? "pasa" : "falla",
    orden: `node medir/tiempo-de-construir.mjs --rep=${repeticiones}`,
    evidencia: `${construccion.sinCacheMs} ms la primera vez y ${construccion.medianaMs} ms de mediana en las ${repeticiones} siguientes, con ${construccion.historias} historias.`,
    tope: `${topeDeLaWebMs} ms: lo que esperan las pruebas del navegador de la web a que su catálogo construya y se sirva (${configuracionDeLaWeb}). El plan no fijó uno.`,
    cifras: { ...construccion, encadenadoMs: encadenado.ms, cargaDelEquipo },
  },
  {
    criterio: "Uniwind entiende «@theme inline reference» y las variables encadenadas",
    resultado: resultado(
      [navegador, jestPreparado],
      encadenadoEnElNavegador,
      encadenadoEnElTelefono,
    ),
    orden: "npm run e2e (proyecto «encadenado») y npm run pruebas:preparado (encadenado.test.tsx)",
    pruebas: { navegador: encadenadoEnElNavegador, telefono: encadenadoEnElTelefono },
    evidencia:
      "La escritura encadenada del tema (tema/tema.movil.encadenado.css) da los mismos colores, medidas, esquinas y sombras que la resuelta, en el navegador y en el programa del teléfono de Uniwind. Un caso de control en cada lado comprueba que la hoja cargada es la encadenada.",
  },
  {
    criterio: "updateCSSVariables repinta lo ya dibujado",
    resultado: resultado([navegador, jestPreparado], esquinasEnLosDos, esquinasEnElTelefono),
    orden:
      "npm run e2e (esquinas.e2e.ts, los dos proyectos) y npm run pruebas:preparado (esquinas.test.tsx)",
    pruebas: { navegador: esquinasEnLosDos, telefono: esquinasEnElTelefono },
    evidencia:
      "En el navegador cambian las mismas piezas, sin volver a montarse. En el programa del teléfono de Uniwind, bajo jest-expo, las piezas montadas se vuelven a dibujar con las esquinas nuevas: React no las vuelve a montar ni a ellas ni a lo que llevan adentro.",
    noSePudoComprobar:
      "En un aparato de verdad (Hermes y la pantalla). Aquí corre el mismo programa de Uniwind para el teléfono, pero sobre Node.",
  },
  {
    criterio: "jest-expo resuelve className",
    resultado: resultado([jestDeFabrica, jestPreparado], fabrica, todoLoPreparado),
    orden: "npm run pruebas:de-fabrica y npm run pruebas:preparado",
    pruebas: { deFabrica: fabrica, preparado: todoLoPreparado },
    evidencia:
      "De fábrica, no: className pasa de largo y Uniwind ni siquiera carga (las dos pruebas de pruebas/de-fabrica lo dejan escrito). Preparado con tres piezas (jest.preparado.config.cjs), sí: cada pieza da el estilo de los tokens en claro y en oscuro.",
    deFabricaResuelve,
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
  // El complemento de React Native Web para Vite trae su propio complemento de React.
  pluginDeReactDeRnw: version("@vitejs/plugin-react"),
  criterios,
  corridas: {
    navegador: { ...navegador, ...cuenta(pruebasDelNavegador) },
    jestDeFabrica: { ...jestDeFabrica, ...fabrica },
    jestPreparado: { ...jestPreparado, ...todoLoPreparado },
    tipos,
  },
  modoDeDesarrollo: {
    ...desarrollo,
    bien: desarrolloBien,
    comoSeCorre: "node medir/modo-de-desarrollo.mjs",
  },
  hojaParaElTelefono: {
    orden: "node medir/estilos-del-telefono.cjs src/global.css ios",
    resueltaBytes: hojaDelTelefono.bytes,
    encadenadaBytes: hojaEncadenada.bytes,
    igualEnAndroidYEnIphone: iguales,
    avisosDeUniwind: [...hojaDelTelefono.avisos, ...hojaEncadenada.avisos, ...hojaDeAndroid.avisos],
  },
  recetasDeVerdad: { orden: "node medir/recetas-de-verdad.cjs", ...recetasDeVerdad },
  temaDeLaWebTalCual: { orden: "node medir/tema-de-la-web.cjs", hojas: temaDeLaWeb },
  ordenDeLaHoja: { orden: "node medir/orden-de-la-hoja.cjs", hojas: ordenDeLaHoja },
  clasesDeFabricaDeTailwind: { orden: "node medir/clases-de-fabrica.mjs", ...clasesDeFabrica },
  pruebas: {
    navegador: enOrden(pruebasDelNavegador),
    jestDeFabrica: enOrden(deFabrica),
    jestPreparado: enOrden(preparado),
  },
};

writeFileSync(join(RESULTADOS, "catalogo-movil.json"), `${JSON.stringify(informe, null, 2)}\n`);

console.log("\nCriterio por criterio:");
for (const { criterio, resultado: como, evidencia } of criterios) {
  console.log(`  ${como === "pasa" ? "PASA " : "FALLA"}  ${criterio}\n         ${evidencia}`);
}
console.log("\nQuedó en bench/resultados/catalogo-movil.json");

const fallas = [
  !desarrolloBien && "el catálogo mientras se trabaja",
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
