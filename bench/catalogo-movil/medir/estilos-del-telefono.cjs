// Compila una hoja para el teléfono con el transformador de Metro de Uniwind,
// sin Metro ni aparato: es el mismo programa que Metro corre sobre la hoja de
// la app (uniwind/dist/metro/transformer.cjs). Por dentro le pasa el resultado
// al transformador de Metro; aquí ese paso se reemplaza por uno que devuelve el
// código tal cual, para leerlo y para dárselo a Jest.
//
// No es una puerta pública de Uniwind: su package.json no exporta el
// transformador, así que se carga por su ruta. Si una versión nueva lo mueve,
// esto deja de funcionar. Lo dice el informe.
//
// Uso, desde bench/catalogo-movil/:
//   node medir/estilos-del-telefono.cjs src/global.css ios
// Escribe .estilos-del-telefono/<hoja>.<plataforma>.js.
const fs = require("node:fs");
const path = require("node:path");

const RAIZ = path.resolve(__dirname, "..");
const SALIDA = path.join(RAIZ, ".estilos-del-telefono");

/** El paso de Metro, de mentira: devuelve el código que Uniwind armó. */
function ponerMetroDeMentira() {
  const ruta = require.resolve("metro-transform-worker", { paths: [RAIZ] });
  require.cache[ruta] = {
    id: ruta,
    filename: ruta,
    loaded: true,
    exports: {
      transform: async (_config, _raiz, archivo, datos) => ({
        output: [{ data: { code: datos.toString("utf8"), archivo } }],
      }),
    },
  };
}

/**
 * El JavaScript que Uniwind arma para una hoja en una plataforma: una llamada a
 * Uniwind.__reinit con las clases, las variables y las de cada modo.
 */
async function compilar(hoja, plataforma) {
  if (process.cwd() !== RAIZ) {
    throw new Error(`Uniwind busca la hoja desde donde se corre: corra esto en ${RAIZ}`);
  }
  ponerMetroDeMentira();
  const uniwind = path.dirname(require.resolve("uniwind/package.json", { paths: [RAIZ] }));
  const { transform } = require(path.join(uniwind, "dist/metro/transformer.cjs"));
  const avisos = [];
  const avisar = console.warn;
  const registrar = console.log;
  // Uniwind avisa por la consola lo que no entiende de la hoja: se guarda.
  console.warn = (...partes) => avisos.push(partes.join(" "));
  console.log = (...partes) => avisos.push(partes.join(" "));
  try {
    const resultado = await transform(
      { uniwind: { cssEntryFile: hoja, isExpoProject: false } },
      RAIZ,
      hoja,
      fs.readFileSync(path.join(RAIZ, hoja)),
      { platform: plataforma, type: "module", dev: false },
    );
    return { codigo: resultado.output[0].data.code, avisos };
  } finally {
    console.warn = avisar;
    console.log = registrar;
  }
}

/** Dónde queda guardada la hoja compilada para una plataforma. */
function rutaDeSalida(hoja, plataforma) {
  return path.join(SALIDA, `${path.basename(hoja, ".css")}.${plataforma}.js`);
}

async function escribir(hoja, plataforma) {
  const { codigo, avisos } = await compilar(hoja, plataforma);
  fs.mkdirSync(SALIDA, { recursive: true });
  const destino = rutaDeSalida(hoja, plataforma);
  fs.writeFileSync(destino, codigo);
  return { destino, avisos, bytes: Buffer.byteLength(codigo) };
}

module.exports = { compilar, escribir, rutaDeSalida, RAIZ };

if (require.main === module) {
  const [hoja = "src/global.css", plataforma = "ios"] = process.argv.slice(2);
  escribir(hoja, plataforma).then(
    ({ destino, avisos, bytes }) => {
      console.log(`${path.relative(RAIZ, destino)}: ${bytes} bytes`);
      for (const aviso of avisos) console.log(`  aviso de Uniwind: ${aviso}`);
    },
    (error) => {
      console.error(error);
      process.exit(1);
    },
  );
}
