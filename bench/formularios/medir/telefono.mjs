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
// datos-de-prueba.json. La carga es una por sistema: tiene que durar más que el
// tiempo entre dos teclas de Maestro, o JavaScript nunca se atrasa. En el
// emulador de Android llega una tecla cada 130 ms como mucho, y con 100 ms de
// carga JavaScript no se atrasaba. En el simulador de iPhone llegan mucho más
// seguidas.
//
// Escribe ../resultados/formularios-iphone.json o formularios-android.json.
//
//   node medir/telefono.mjs ios --aparato=<UDID del simulador>
//   node medir/telefono.mjs android --aparato=<serie del emulador>
//
// Mientras Maestro corre, anota la carga de la computadora cada 15 segundos: con
// la máquina ocupada en otra cosa, los milisegundos salen inflados, y el
// resultado tiene que decir con qué carga se midió cada caso.
//
// Corre por tandas: de cada versión del formulario, una con los casos sin carga
// y otra con los de carga. Si una tanda se corta (un emulador se desconecta de a
// ratos), la intenta otra vez: hasta tres intentos. El resultado dice qué día y
// a qué hora se midió cada tanda.
//
// Con --esperar-calma=20, antes de cada tanda espera hasta 20 minutos a que la
// computadora se desocupe. Si no se desocupa, no mide esa tanda y termina sin
// escribir el resultado: lo anterior queda como estaba. Así, medir o no medir
// depende de la carga, nunca de las cifras.
// Con --versiones=rhf,tanstack mide solo esas versiones, y con
// --partes=con-carga (o sin-carga), solo esa parte. Lo demás lo relee de lo que
// dejó la corrida anterior (salida/): sirve para repetir la tanda que cayó con
// la computadora cargada.
// Con --releer no mide nada: relee todo y escribe el resultado otra vez. No pide
// el aparato si ya hay un resultado, que dice dónde se midió.
// Con --solo=funciona o --solo=escribir prueba solo esos flujos, sin escribir el
// resultado. Sirve para ver que los flujos corren; deja lo suyo aparte, en
// salida/maestro-<sistema>-prueba, sin tocar lo medido.
//
// Una opción que no conoce la rechaza: mal escrita, mediría todo y pisaría lo
// anterior.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { cpus, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CAMPOS, ERRORES, TEXTOS_DEL_FORMULARIO } from "../comun/definicion.ts";

const carpeta = fileURLToPath(new URL("../", import.meta.url));
const raizDelRepositorio = join(carpeta, "../..");
const datos = JSON.parse(readFileSync(join(carpeta, "medir/datos-de-prueba.json"), "utf8"));
const APP = "com.coddvisor.bench.formularios";
const VARIANTES = ["a-mano", "rhf", "tanstack", "tanstack-por-campo"];

const plataforma = process.argv[2];
// Una opción mal escrita no se pasa por alto: mediría todo y pisaría lo anterior.
const CON_VALOR = ["aparato", "solo", "versiones", "partes", "esperar-calma"];
const SIN_VALOR = ["releer"];
for (const argumento of process.argv.slice(3)) {
  const [nombre, valor] = argumento.startsWith("--") ? argumento.slice(2).split("=") : [];
  // Una opción con «=» y sin valor tampoco vale: «--esperar-calma=» no esperaría.
  const vale =
    valor === undefined ? SIN_VALOR.includes(nombre) : valor !== "" && CON_VALOR.includes(nombre);
  if (!vale) {
    console.error(
      `No se entiende «${argumento}». Las opciones son ${CON_VALOR.map((o) => `--${o}=…`).join(", ")} y ${SIN_VALOR.map((o) => `--${o}`).join(", ")}.`,
    );
    process.exit(1);
  }
}
const opcion = (nombre) =>
  process.argv.find((a) => a.startsWith(`--${nombre}=`))?.slice(nombre.length + 3);
const aparato =
  opcion("aparato") ?? (plataforma === "ios" ? process.env.SIMULADOR : process.env.ANDROID_SERIAL);
const solo = opcion("solo");
const releer = process.argv.includes("--releer");
const soloVersiones = opcion("versiones")?.split(",") ?? null;
const soloPartes = opcion("partes")?.split(",") ?? null;
const minutosDeEspera = Number(opcion("esperar-calma") ?? 0);
// Al releer no hace falta el aparato: el resultado anterior ya dice dónde se midió.
if ((plataforma !== "ios" && plataforma !== "android") || (!aparato && !releer)) {
  console.error("Uso: node medir/telefono.mjs ios|android --aparato=<UDID o serie>");
  process.exit(1);
}
const PARTES = ["sin-carga", "con-carga"];
for (const [pedidas, validas] of [
  [solo === undefined ? null : [solo], ["funciona", "escribir"]],
  [soloVersiones, VARIANTES],
  [soloPartes, PARTES],
]) {
  const mal = (pedidas ?? []).filter((nombre) => !validas.includes(nombre));
  if (mal.length > 0) {
    console.error(`No existe «${mal.join("», «")}». Vale: ${validas.join(", ")}.`);
    process.exit(1);
  }
}
if (!Number.isFinite(minutosDeEspera) || minutosDeEspera < 0) {
  console.error("--esperar-calma pide los minutos que se puede esperar, por ejemplo --esperar-calma=20.");
  process.exit(1);
}
/** Los milisegundos de trabajo de más por tecla de los casos con carga, en este sistema. */
const cargaDeLaPrueba = datos.cargaMs[plataforma];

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

const horaDeAhora = () => new Date().toTimeString().slice(0, 8);
/** El día, como lo dice el reloj de la computadora: 2026-12-23. */
const diaDe = (fecha) =>
  [fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
const UN_DIA = 24 * 3600;
const enSegundos = (hora) => {
  const [h, m, seg] = hora.split(":").map(Number);
  return h * 3600 + m * 60 + seg;
};
/**
 * Los segundos entre dos horas del mismo registro. Los registros de Maestro
 * traen la hora sin el día: si la segunda parece anterior, es que pasó la
 * medianoche.
 */
const segundosEntre = (desde, hasta) => (hasta - desde + UN_DIA) % UN_DIA;
/** Qué tan lejos están dos horas, también de un lado y otro de la medianoche. */
const distanciaEntre = (una, otra) => {
  const lejos = Math.abs(enSegundos(una) - enSegundos(otra));
  return Math.min(lejos, UN_DIA - lejos);
};
/** La carga de la computadora: el promedio del último minuto de los programas que esperan procesador. */
const cargaDeAhora = () => Math.round(loadavg()[0] * 100) / 100;

/**
 * Los núcleos rápidos de la máquina. Una Mac con procesador de Apple los dice
 * aparte de los lentos; en otra computadora valen todos.
 */
function contarNucleosRapidos() {
  const dicho = spawnSync("sysctl", ["-n", "hw.perflevel0.logicalcpu"], { encoding: "utf8" });
  const cuantos = Number.parseInt(dicho.stdout ?? "", 10);
  return dicho.status === 0 && cuantos > 0 ? cuantos : cpus().length;
}
/**
 * Con más programas esperando procesador que núcleos rápidos, lo que se mide
 * puede caer en un núcleo lento o esperar su turno: la máquina está cargada.
 */
const limiteDeCarga = contarNucleosRapidos();

const pausa = (ms) => new Promise((listo) => setTimeout(listo, ms));
/**
 * Con --esperar-calma, espera a que la computadora se desocupe, hasta los
 * minutos pedidos. Devuelve la carga con que se empieza, o nada si se acabó la
 * espera y sigue ocupada. Sin --esperar-calma no espera.
 */
async function esperarLaCalma() {
  if (minutosDeEspera === 0) return cargaDeAhora();
  const hasta = Date.now() + minutosDeEspera * 60_000;
  let avisado = false;
  while (cargaDeAhora() > limiteDeCarga) {
    if (Date.now() >= hasta) return null;
    if (!avisado) {
      console.log(
        `La computadora está ocupada (carga ${cargaDeAhora()}): se espera hasta ${minutosDeEspera} minutos a que baje a ${limiteDeCarga}.`,
      );
      avisado = true;
    }
    await pausa(15_000);
  }
  return cargaDeAhora();
}

/** Corre Maestro y, mientras tanto, anota la carga de la computadora. */
async function correrAnotandoLaCarga(programa, argumentos) {
  console.log(`$ ${[programa, ...argumentos].join(" ")}`);
  const muestras = [];
  const anotar = () => muestras.push({ hora: horaDeAhora(), carga: cargaDeAhora() });
  anotar();
  const reloj = setInterval(anotar, 15_000);
  const status = await new Promise((listo) => {
    const hijo = spawn(programa, argumentos, {
      cwd: carpeta,
      stdio: "inherit",
      env: { ...process.env, MAESTRO_DISABLE_UPDATE_CHECK: "true", MAESTRO_CLI_NO_ANALYTICS: "1" },
    });
    hijo.on("close", (codigo) => listo(codigo ?? 1));
    hijo.on("error", () => listo(1));
  });
  clearInterval(reloj);
  anotar();
  return { status, muestras };
}

// Los casos: qué versión, cuándo valida, si se envió antes, cómo es el campo y cómo se escribe.
const casosDeEscribir = [];
for (const variante of VARIANTES) {
  const base = { variante, control: "controlado", carga: 0, como: "despacio" };
  casosDeEscribir.push({ ...base, validar: "al-enviar", enviarAntes: "no" });
  casosDeEscribir.push({ ...base, validar: "al-enviar", enviarAntes: "si" });
  casosDeEscribir.push({ ...base, validar: "al-cambiar", enviarAntes: "no" });
  for (const control of ["controlado", "no-controlado"]) {
    for (const carga of [0, cargaDeLaPrueba]) {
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
  caso.parte = caso.carga > 0 ? "con-carga" : "sin-carga";
  // De corrido se escribe más, para que el resumen de los milisegundos tenga más teclas.
  caso.texto = datos.paraEscribir.repeat(
    caso.como === "corrido" ? datos.vecesDeCorridoEnElTelefono : 1,
  );
});
/** La etiqueta del campo donde se escribe, como la dice el catálogo. */
const etiquetaDelCampo = frase(CAMPOS.find((c) => c.nombre === datos.campoDondeSeEscribe).etiqueta);
const casosDeFunciona = VARIANTES.map((variante, i) => ({ id: `f${i}`, variante }));

/** Las tandas: de cada versión, una con los casos sin carga y otra con los de carga. */
const tandas = VARIANTES.flatMap((variante) =>
  PARTES.map((parte) => ({
    nombre: `${variante}-${parte}`,
    variante,
    parte,
    deFunciona:
      solo === "escribir" || parte !== "sin-carga"
        ? []
        : casosDeFunciona.filter((c) => c.variante === variante),
    deEscribir:
      solo === "funciona"
        ? []
        : casosDeEscribir.filter((c) => c.variante === variante && c.parte === parte),
  })),
).filter((tanda) => tanda.deFunciona.length + tanda.deEscribir.length > 0);
/** Si una tanda se mide en esta corrida, o se relee de la anterior. */
const seMide = (tanda) =>
  !releer &&
  (soloVersiones === null || soloVersiones.includes(tanda.variante)) &&
  (soloPartes === null || soloPartes.includes(tanda.parte));

/** Escribe el flujo de una tanda: los casos de una versión, uno tras otro. */
function armarFlujo(deFunciona, deEscribir, archivo) {
  const v = datos.validos;
  const pasos = [];
  {
    for (const caso of deFunciona) {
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
  {
    for (const caso of deEscribir) {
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
    'name: "T4: una tanda de casos"',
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
  writeFileSync(join(carpeta, archivo), yaml);
}

function instalar() {
  if (!aparato) {
    console.error("No hay un resultado anterior que diga dónde se midió: pase --aparato.");
    process.exit(1);
  }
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

/**
 * Lo que imprimieron los flujos de una tanda, por caso. Se suma a lo de las
 * otras tandas. Solo vale lo de los casos de esa tanda.
 */
const porCaso = {};
let delAparato = null;
/** La hora del registro más nuevo que se leyó: es la fecha del resultado. */
let ultimaMedicion = null;
function leerRegistro(registro, casos) {
  if (!existsSync(registro)) return;
  const escrito = statSync(registro).mtime;
  if (ultimaMedicion === null || escrito > ultimaMedicion) ultimaMedicion = escrito;
  // Cuánto tardó Maestro en escribir el texto de corrido: de ahí sale cada cuánto llega una tecla.
  let empezoAEscribir = null;
  let tardoEnEscribir = null;
  for (const linea of readFileSync(registro, "utf8").split("\n")) {
    const escribe = /^(\d\d:\d\d:\d\d)\.(\d{3}) .*Input text \$\{TEXTO\} (RUNNING|COMPLETED)$/.exec(linea);
    if (escribe !== null) {
      const ahora = enSegundos(escribe[1]) + Number(escribe[2]) / 1000;
      if (escribe[3] === "RUNNING") empezoAEscribir = ahora;
      else if (empezoAEscribir !== null) {
        tardoEnEscribir = Math.round(segundosEntre(empezoAEscribir, ahora) * 1000) / 1000;
      }
      continue;
    }
    const dicho = linea.split("JsConsole: ")[1];
    if (dicho === undefined) continue;
    // Cada línea del registro de Maestro empieza con su hora.
    const hora = /^\d\d:\d\d:\d\d/.test(linea) ? linea.slice(0, 8) : null;
    const [que, ...resto] = dicho.split(" ");
    if (que === "APARATO") {
      delAparato = JSON.parse(resto.join(" "));
      continue;
    }
    const [caso, ...valor] = resto;
    if (!casos.has(caso)) continue;
    const de = (porCaso[caso] ??= { errores: {} });
    if (que === "MEDIDO") {
      de.medido = JSON.parse(valor.join(" "));
      de.hora = hora;
      // Lo último que Maestro escribió de corrido antes de leer es lo de este caso.
      de.tardoEnEscribir = tardoEnEscribir;
      empezoAEscribir = null;
      tardoEnEscribir = null;
    } else if (que === "ESCRITO") de.escrito = valor.join(" ");
    else if (que === "ENVIADO") de.enviado = valor.join(" ");
    else if (que === "ERROR") de.errores[valor[0]] = valor.slice(1).join(" ");
  }
}

const resumen = ([cuantas, mediana, p95, maximo]) => ({ cuantas, mediana, p95, maximo });

const destino = join(
  raizDelRepositorio,
  "bench/resultados",
  plataforma === "ios" ? "formularios-iphone.json" : "formularios-android.json",
);
/** Dónde se midió, según el resultado anterior: al releer no hace falta el aparato. */
function dondeSeMidio() {
  if (!existsSync(destino)) return null;
  return JSON.parse(readFileSync(destino, "utf8")).donde ?? null;
}
const donde = (releer ? dondeSeMidio() : null) ?? instalar();
// Las pruebas con --solo van aparte: no pisan lo que dejó una medición.
const depuracion = join(
  carpeta,
  `salida/maestro-${plataforma}${solo === undefined ? "" : "-prueba"}`,
);
/** El día en que empezó una tanda guardada sin él: sale de cuándo se escribió su registro. */
function diaDeLaFicha(guardada, registro) {
  const termino = statSync(registro).mtime;
  // Si empezó antes de la medianoche y terminó después, empezó el día anterior.
  if (enSegundos(guardada.desde) > enSegundos(guardada.hasta)) {
    termino.setDate(termino.getDate() - 1);
  }
  return diaDe(termino);
}
const INTENTOS = 3;
/** `hechas` son las tandas que valieron, medidas ahora o releídas, cada una con su hora y su carga. */
const corrida = { status: 0, hechas: [] };
for (const tanda of tandas) {
  const carpetaDeLaTanda = join(depuracion, tanda.nombre);
  const registro = join(carpetaDeLaTanda, "maestro.log");
  // La hora y la carga de cada tanda quedan junto a su registro, para poder releerlas.
  const ficha = join(carpetaDeLaTanda, "tanda.json");
  const casos = [...tanda.deFunciona, ...tanda.deEscribir];
  const ids = new Set(casos.map((c) => c.id));
  // La tanda está entera cuando cada caso dejó su dato.
  const entera = () =>
    tanda.deFunciona.every((c) => porCaso[c.id]?.enviado !== undefined) &&
    tanda.deEscribir.every((c) => porCaso[c.id]?.medido !== undefined);
  if (!seMide(tanda)) {
    leerRegistro(registro, ids);
    if (existsSync(ficha) && existsSync(registro)) {
      const guardada = JSON.parse(readFileSync(ficha, "utf8"));
      const { version, parte, dia = diaDeLaFicha(guardada, registro), ...resto } = guardada;
      corrida.hechas.push({ version, parte, dia, ...resto });
    }
    continue;
  }
  const flujo = `salida/tanda-${tanda.nombre}.yaml`;
  armarFlujo(tanda.deFunciona, tanda.deEscribir, flujo);
  for (let intento = 1; intento <= INTENTOS; intento += 1) {
    const cargaAlEmpezar = await esperarLaCalma();
    if (cargaAlEmpezar === null) {
      // Sin la máquina libre no se mide: lo anterior queda como estaba.
      const faltan = tandas.slice(tandas.indexOf(tanda)).filter(seMide);
      console.error(
        `\n✗ La computadora no se desocupó en ${minutosDeEspera} minutos. No se midió: ${faltan.map((t) => t.nombre).join(", ")}. El resultado no se escribe; lo ya medido queda en salida/.`,
      );
      process.exit(2);
    }
    // Lo anterior de esta tanda se borra recién cuando se la va a medir.
    for (const caso of casos) delete porCaso[caso.id];
    rmSync(carpetaDeLaTanda, { recursive: true, force: true });
    const dia = diaDe(new Date());
    const desde = horaDeAhora();
    const una = await correrAnotandoLaCarga("maestro", [
      "--udid",
      aparato,
      "test",
      "--debug-output",
      carpetaDeLaTanda,
      "--flatten-debug-output",
      flujo,
    ]);
    leerRegistro(registro, ids);
    if (una.status === 0 && entera()) {
      // Solo cuenta el intento que valió.
      const hecha = {
        version: tanda.variante,
        parte: tanda.parte,
        dia,
        desde,
        hasta: horaDeAhora(),
        intentos: intento,
        cargaAlEmpezar,
        muestras: una.muestras,
      };
      writeFileSync(ficha, JSON.stringify(hecha));
      corrida.hechas.push(hecha);
      break;
    }
    if (intento === INTENTOS) corrida.status = 1;
    else {
      console.log(
        `La tanda «${tanda.nombre}» se cortó: se repite (intento ${intento + 1} de ${INTENTOS}).`,
      );
    }
  }
}
/** La carga anotada más cerca de la hora de un caso, entre las de su tanda. Nada, si no se anotó. */
const cargaDelCaso = (caso, hora) => {
  const muestras =
    corrida.hechas.find((t) => t.version === caso.variante && t.parte === caso.parte)?.muestras ?? [];
  if (hora === null || hora === undefined || muestras.length === 0) return null;
  const distancia = (m) => distanciaEntre(m.hora, hora);
  return muestras.reduce((cerca, m) => (distancia(m) < distancia(cerca) ? m : cerca)).carga;
};
/** Todas las cargas anotadas, sin repetir las de un mismo día y una misma hora. */
const muestras = [
  ...new Map(
    corrida.hechas.flatMap((t) => t.muestras.map((m) => [`${t.dia} ${m.hora}`, m])),
  ).values(),
];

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
  const elCaso = {
    variante: caso.variante,
    validar: caso.validar,
    momento: caso.enviarAntes === "si" ? "después de un envío con errores" : "antes de enviar",
    campo: caso.control,
    cargaMs: caso.carga,
    comoSeEscribe: caso.como === "corrido" ? "todo de corrido" : "letra por letra",
    letras: caso.texto.length,
  };
  if (visto?.medido === undefined) {
    alEscribir.push({ ...elCaso, medido: false });
    continue;
  }
  const m = visto.medido;
  alEscribir.push({
    ...elCaso,
    medidoALas: visto.hora ?? null,
    cargaDeLaMaquina: cargaDelCaso(caso, visto.hora),
    // Solo al escribir de corrido: letra por letra, Maestro manda cada letra aparte.
    segundosQueTardoMaestroEnEscribir: caso.como === "corrido" ? (visto.tardoEnEscribir ?? null) : null,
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

// Pasaron si ninguna tanda medida ahora se quedó sin intentos y cada caso, medido o releído, dejó su dato.
const pasaron =
  corrida.status === 0 &&
  Object.values(funciona).every((r) => r.funciona) &&
  alEscribir.every((m) => m.medido !== false);

const resultado = {
  fecha: (ultimaMedicion ?? new Date()).toISOString(),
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
      `Con carga, cada tecla ocupa a JavaScript ${cargaDeLaPrueba} ms de más, para ver si el campo pierde letras cuando JavaScript no da abasto. JavaScript se atrasó de verdad si la espera desde el evento crece: si no, las teclas llegaron más espaciadas que la carga.`,
    tandas:
      "De cada versión se mide una tanda con los casos sin carga y otra con los de carga. Cada una dice qué día empezó, entre qué horas se midió, en cuántos intentos y con qué carga de la computadora empezó.",
  },
  cargaDeLaMaquina:
    muestras.length === 0
      ? null
      : {
          comoSeMide:
            "El promedio del último minuto de los programas que esperan procesador, anotado cada 15 segundos mientras corría Maestro. Con más carga que núcleos rápidos, lo medido puede caer en un núcleo lento o esperar su turno.",
          nucleos: cpus().length,
          nucleosRapidos: limiteDeCarga,
          minima: Math.min(...muestras.map((m) => m.carga)),
          maxima: Math.max(...muestras.map((m) => m.carga)),
          muestras,
        },
  tandas: corrida.hechas.map(({ muestras: _, ...tanda }) => tanda),
  funciona,
  alEscribir,
  todosLosFlujosPasaron: pasaron,
  tandasRepetidas: corrida.hechas.reduce((suma, t) => suma + t.intentos - 1, 0),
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
      "carga de la máquina": m.cargaDeLaMaquina,
      "ms (mediana)": m.milisegundosPorTecla.hastaDibujar.mediana,
      "ms (p95)": m.milisegundosPorTecla.hastaDibujar.p95,
      "espera (mediana)": m.milisegundosPorTecla.desdeElEvento.mediana,
    })),
);
for (const [variante, r] of Object.entries(funciona)) {
  console.log(`${variante}: ${r.funciona ? "funciona" : `FALLA ${JSON.stringify(r.fallas)}`}`);
}
if (solo === undefined) {
  writeFileSync(destino, `${JSON.stringify(resultado, null, 2)}\n`);
  console.log(`Escrito: ${destino}`);
}
process.exit(pasaron ? 0 : 1);
