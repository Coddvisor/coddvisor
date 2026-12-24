// La medición en el aparato: un simulador de iPhone o un emulador de Android,
// con la app en su versión final (medir/construir.mjs) y Maestro manejándola.
// Para cada versión del formulario:
//
//   1. comprueba que valida y envía, con las frases del catálogo;
//   2. cuenta cuántas veces se vuelve a dibujar cada parte por tecla, letra
//      por letra: antes de enviar, después de un envío con errores y validando
//      en cada cambio;
//   3. mide cuánto tarda cada tecla con el campo controlado y sin controlar,
//      sin carga y con trabajo de más por tecla, y revisa que lo escrito
//      llegue entero.
//
// Lo que se escribe, en qué campo, cuántas veces y cuánta es la carga está en
// datos-de-prueba.json.
//
// Escribe ../resultados/formularios-iphone.json o formularios-android.json.
//
//   node medir/telefono.mjs ios --aparato=<UDID del simulador>
//   node medir/telefono.mjs android --aparato=<serie del emulador>
//
// Con --solo=funciona o --solo=escribir corre una sola parte, sin escribir el resultado.
// Con --releer no mide: vuelve a leer lo que dejó la última corrida de Maestro
// (salida/) y escribe el resultado otra vez.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CAMPOS, ERRORES, TEXTOS_DEL_FORMULARIO } from "../comun/definicion.ts";

const carpeta = fileURLToPath(new URL("../", import.meta.url));
const raizDelRepositorio = join(carpeta, "../..");
const datos = JSON.parse(readFileSync(join(carpeta, "medir/datos-de-prueba.json"), "utf8"));
const APP = "com.coddvisor.bench.formularios";
const VARIANTES = ["a-mano", "rhf", "tanstack", "tanstack-por-campo"];

const plataforma = process.argv[2];
const opcion = (nombre) =>
  process.argv.find((a) => a.startsWith(`--${nombre}=`))?.slice(nombre.length + 3);
const aparato =
  opcion("aparato") ?? (plataforma === "ios" ? process.env.SIMULADOR : process.env.ANDROID_SERIAL);
const solo = opcion("solo");
const releer = process.argv.includes("--releer");
if ((plataforma !== "ios" && plataforma !== "android") || !aparato) {
  console.error("Uso: node medir/telefono.mjs ios|android --aparato=<UDID o serie>");
  process.exit(1);
}

const catalogo = Object.assign(
  {},
  ...["identidad", "talento"].map((espacio) =>
    JSON.parse(
      readFileSync(
        join(raizDelRepositorio, `paquetes/textos/catalogo/es-PE/${espacio}.json`),
        "utf8",
      ),
    ),
  ),
);
const frase = (clave) => {
  if (catalogo[clave] === undefined) throw new Error(`La clave «${clave}» no está en el catálogo`);
  return catalogo[clave];
};

function correr(programa, argumentos, { seguir = false, guardar = false } = {}) {
  console.log(`$ ${[programa, ...argumentos].join(" ")}`);
  const corrida = spawnSync(programa, argumentos, {
    cwd: carpeta,
    encoding: "utf8",
    stdio: guardar ? ["ignore", "pipe", "inherit"] : "inherit",
    env: { ...process.env, MAESTRO_DISABLE_UPDATE_CHECK: "true", MAESTRO_CLI_NO_ANALYTICS: "1" },
  });
  if (corrida.status !== 0 && !seguir) {
    console.error(`\n✗ Falló: ${[programa, ...argumentos].join(" ")}`);
    process.exit(1);
  }
  return corrida;
}

// Los casos: qué versión, cuándo valida, si se envió antes, cómo es el campo y cómo se escribe.
const casosDeEscribir = [];
for (const variante of VARIANTES) {
  const base = { variante, control: "controlado", carga: 0, como: "despacio" };
  casosDeEscribir.push({ ...base, validar: "al-enviar", enviarAntes: "no" });
  casosDeEscribir.push({ ...base, validar: "al-enviar", enviarAntes: "si" });
  casosDeEscribir.push({ ...base, validar: "al-cambiar", enviarAntes: "no" });
  for (const control of ["controlado", "no-controlado"]) {
    for (const carga of [0, datos.cargaMs]) {
      casosDeEscribir.push({
        variante,
        control,
        carga,
        como: "corrido",
        validar: "al-enviar",
        enviarAntes: "no",
      });
    }
  }
}
casosDeEscribir.forEach((caso, i) => {
  caso.id = `e${i}`;
  // De corrido se escribe más, para que el resumen de los milisegundos tenga más teclas.
  caso.texto = datos.paraEscribir.repeat(
    caso.como === "corrido" ? datos.vecesDeCorridoEnElTelefono : 1,
  );
});
/** La etiqueta del campo donde se escribe, como la dice el catálogo. */
const etiquetaDelCampo = frase(CAMPOS.find((c) => c.nombre === datos.campoDondeSeEscribe).etiqueta);
const casosDeFunciona = VARIANTES.map((variante, i) => ({ id: `f${i}`, variante }));

function armarFlujo() {
  const v = datos.validos;
  const pasos = [];
  if (solo !== "escribir") {
    for (const caso of casosDeFunciona) {
      pasos.push({
        archivo: "../flujos/funciona.yaml",
        env: {
          CASO: caso.id,
          VARIANTE: caso.variante,
          RUC: v.ruc,
          RAZON_SOCIAL: v.razonSocial,
          CORREO: v.correo,
          CELULAR: v.celular,
          SUELDO: v.sueldo,
          PRESENTACION: v.presentacion,
          ROL: v.rol,
          UNIDAD: v.unidad,
          OFICIO_1: v.oficios[0],
          OFICIO_2: v.oficios[1],
        },
      });
    }
  }
  if (solo !== "funciona") {
    for (const caso of casosDeEscribir) {
      pasos.push({
        archivo: "../flujos/escribir.yaml",
        env: {
          CASO: caso.id,
          VARIANTE: caso.variante,
          VALIDAR: caso.validar,
          CONTROL: caso.control,
          CARGA: String(caso.carga),
          ENVIAR_ANTES: caso.enviarAntes,
          COMO: caso.como,
          CAMPO: datos.campoDondeSeEscribe,
          TEXTO: caso.texto,
        },
      });
    }
  }
  const yaml = [
    `appId: ${APP}`,
    'name: "T4: todos los casos"',
    "---",
    ...pasos.map(
      (p) =>
        `- runFlow:\n    file: ${p.archivo}\n    env:\n${Object.entries(p.env)
          .map(([nombre, valor]) => `      ${nombre}: ${JSON.stringify(valor)}`)
          .join("\n")}`,
    ),
    "",
  ].join("\n");
  mkdirSync(join(carpeta, "salida"), { recursive: true });
  writeFileSync(join(carpeta, "salida/todos-los-casos.yaml"), yaml);
}

function instalar() {
  if (plataforma === "ios") {
    const app = join(carpeta, "dist/ios/Formularios.app");
    if (!existsSync(app)) {
      console.error("Falta la app compilada: corra primero «npm run iphone:construir».");
      process.exit(1);
    }
    if (!releer) {
      correr("xcrun", ["simctl", "bootstatus", aparato, "-b"]);
      correr("xcrun", ["simctl", "install", aparato, app]);
    }
    const lista = JSON.parse(
      correr("xcrun", ["simctl", "list", "devices", "-j"], { guardar: true }).stdout,
    );
    for (const [sistema, aparatos] of Object.entries(lista.devices)) {
      const este = aparatos.find((a) => a.udid === aparato);
      if (este) {
        const modelo = este.deviceTypeIdentifier.split(".").pop().replaceAll("-", " ");
        // «iOS-27-3» es iOS 27.3.
        const [nombreDelSistema, ...numeros] = sistema.split(".").pop().split("-");
        return `Simulador de ${modelo}, ${nombreDelSistema} ${numeros.join(".")}`;
      }
    }
    return "Simulador de iPhone";
  }
  const apk = join(carpeta, "dist/android/formularios.apk");
  if (!existsSync(apk)) {
    console.error("Falta la app compilada: corra primero «npm run android:construir».");
    process.exit(1);
  }
  if (!releer) correr("adb", ["-s", aparato, "install", "-r", apk]);
  const dato = (nombre) =>
    correr("adb", ["-s", aparato, "shell", "getprop", nombre], { guardar: true }).stdout.trim();
  return `Emulador de Android ${dato("ro.build.version.release")} (${dato("ro.product.model")}, ${dato("ro.product.cpu.abi")})`;
}

/** Lo que imprimieron los flujos, por caso. */
function leerRegistro(registro) {
  const porCaso = {};
  let delAparato = null;
  for (const linea of readFileSync(registro, "utf8").split("\n")) {
    const dicho = linea.split("JsConsole: ")[1];
    if (dicho === undefined) continue;
    const [que, ...resto] = dicho.split(" ");
    if (que === "APARATO") {
      delAparato = JSON.parse(resto.join(" "));
      continue;
    }
    const [caso, ...valor] = resto;
    const de = (porCaso[caso] ??= { errores: {} });
    if (que === "MEDIDO") de.medido = JSON.parse(valor.join(" "));
    else if (que === "ESCRITO") de.escrito = valor.join(" ");
    else if (que === "ENVIADO") de.enviado = valor.join(" ");
    else if (que === "ERROR") de.errores[valor[0]] = valor.slice(1).join(" ");
  }
  return { porCaso, delAparato };
}

const resumen = ([cuantas, mediana, p95, maximo]) => ({ cuantas, mediana, p95, maximo });

const donde = instalar();
const depuracion = join(carpeta, `salida/maestro-${plataforma}`);
let corrida = { status: 0 };
if (!releer) {
  armarFlujo();
  rmSync(depuracion, { recursive: true, force: true });
  corrida = correr(
    "maestro",
    [
      "--udid",
      aparato,
      "test",
      "--debug-output",
      depuracion,
      "--flatten-debug-output",
      "salida/todos-los-casos.yaml",
    ],
    { seguir: true },
  );
}
const { porCaso, delAparato } = leerRegistro(join(depuracion, "maestro.log"));

const funciona = {};
for (const caso of solo === "escribir" ? [] : casosDeFunciona) {
  const visto = porCaso[caso.id] ?? { errores: {} };
  const fallas = [];
  for (const [campo, cual] of Object.entries(datos.alEnviarVacio)) {
    const esperado = frase(ERRORES[cual]);
    if (visto.errores[campo] !== esperado) {
      fallas.push({ campo, visto: visto.errores[campo] ?? null, esperado });
    }
  }
  if (visto.errores.aviso !== frase(TEXTOS_DEL_FORMULARIO.faltan)) {
    fallas.push({ campo: "aviso", visto: visto.errores.aviso ?? null });
  }
  let enviado = null;
  try {
    enviado = JSON.parse(visto.enviado ?? "null");
  } catch {
    // Lo que no se entiende cuenta como no enviado.
  }
  if (JSON.stringify(enviado) !== JSON.stringify(datos.enviado)) {
    fallas.push({ campo: "enviado", visto: visto.enviado ?? null, esperado: datos.enviado });
  }
  funciona[caso.variante] = { funciona: fallas.length === 0, fallas };
}

const alEscribir = [];
for (const caso of solo === "funciona" ? [] : casosDeEscribir) {
  const visto = porCaso[caso.id];
  if (visto?.medido === undefined) {
    alEscribir.push({ ...caso, medido: false });
    continue;
  }
  const m = visto.medido;
  alEscribir.push({
    variante: caso.variante,
    validar: caso.validar,
    momento: caso.enviarAntes === "si" ? "después de un envío con errores" : "antes de enviar",
    campo: caso.control,
    cargaMs: caso.carga,
    comoSeEscribe: caso.como === "corrido" ? "todo de corrido" : "letra por letra",
    letras: caso.texto.length,
    cambiosQueRecibioJavaScript: m.teclas,
    llegoCompleto: visto.escrito === caso.texto,
    escrito: visto.escrito ?? null,
    dibujos: { formulario: m.formulario, elCampo: m.campo, losOtrosNueve: m.otros },
    dibujosPorTecla: {
      formulario: m.formulario / m.teclas,
      elCampo: m.campo / m.teclas,
      losOtrosNueve: m.otros / m.teclas,
    },
    teclasSinDibujar: m.sinDibujar,
    milisegundosPorTecla: {
      hastaDibujar: resumen(m.demora),
      enElManejador: resumen(m.manejador),
      desdeElEvento: resumen(m.espera),
    },
  });
}

// Al releer no hay corrida de Maestro que diga si pasó: vale que cada caso haya dejado su dato.
const pasaron = releer
  ? Object.values(funciona).every((r) => r.funciona) && alEscribir.every((m) => m.medido !== false)
  : corrida.status === 0;

const resultado = {
  fecha: statSync(join(depuracion, "maestro.log")).mtime.toISOString(),
  donde,
  app: delAparato,
  maquina: `${cpus()[0]?.model}, ${cpus().length} núcleos`,
  maestro: correr("maestro", ["--version"], { guardar: true }).stdout.trim().split("\n").pop(),
  comoSeMide: {
    dibujos:
      `Cada componente suma uno cada vez que React lo dibuja. Maestro escribe en «${etiquetaDelCampo}» y la app divide entre los cambios de texto que recibió.`,
    milisegundos:
      "Desde que JavaScript recibe el cambio hasta que React termina de dibujar el campo. No incluye lo que tarda el aparato en pintar.",
    desdeElEvento:
      "La hora que trae el evento de React Native contra el reloj de JavaScript al recibirlo: lo que esperó la tecla antes de llegar a JavaScript.",
    carga:
      `Con carga, cada tecla ocupa a JavaScript ${datos.cargaMs} ms de más, para ver si el campo pierde letras cuando JavaScript no da abasto.`,
  },
  funciona,
  alEscribir,
  todosLosFlujosPasaron: pasaron,
};

console.table(
  alEscribir
    .filter((m) => m.medido !== false)
    .map((m) => ({
      versión: m.variante,
      valida: m.validar,
      momento: m.momento,
      campo: m.campo,
      carga: m.cargaMs,
      escribe: m.comoSeEscribe,
      cambios: m.cambiosQueRecibioJavaScript,
      formulario: m.dibujos.formulario,
      "el campo": m.dibujos.elCampo,
      "otros 9": m.dibujos.losOtrosNueve,
      completo: m.llegoCompleto,
      "ms (mediana)": m.milisegundosPorTecla.hastaDibujar.mediana,
      "ms (p95)": m.milisegundosPorTecla.hastaDibujar.p95,
    })),
);
for (const [variante, r] of Object.entries(funciona)) {
  console.log(`${variante}: ${r.funciona ? "funciona" : `FALLA ${JSON.stringify(r.fallas)}`}`);
}
if (solo === undefined) {
  const nombre = plataforma === "ios" ? "formularios-iphone.json" : "formularios-android.json";
  const destino = join(raizDelRepositorio, "bench/resultados", nombre);
  writeFileSync(destino, `${JSON.stringify(resultado, null, 2)}\n`);
  console.log(`Escrito: ${destino}`);
}
const todoBien =
  pasaron &&
  Object.values(funciona).every((r) => r.funciona) &&
  alEscribir.every((m) => m.medido !== false);
process.exit(todoBien ? 0 : 1);
