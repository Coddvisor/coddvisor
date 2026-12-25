// La medición en el navegador (Chromium, con Playwright). Sirve la página ya
// armada (dist/web, de «npm run web:construir») y, para cada versión del
// formulario:
//
//   1. comprueba que funciona: enviar vacío muestra el error de cada campo con
//      la frase del catálogo, y enviar lleno entrega lo que sale del esquema;
//   2. cuenta cuántas veces se vuelve a dibujar cada parte por tecla, antes de
//      enviar, después de un envío con errores y validando en cada cambio;
//   3. mide cuánto tarda cada tecla en JavaScript, sin freno y con el
//      procesador frenado;
//   4. pesa lo que baja cada versión.
//
// Escribe ../resultados/formularios-web.json.
//
//   node medir/web.mjs [--veces=5] [--freno=4]
//
// Lo que se escribe, en qué campo y cuántas veces está en datos-de-prueba.json.

import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { cpus } from "node:os";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright-core";
import { CAMPOS, ERRORES, TEXTOS_DEL_FORMULARIO } from "../comun/definicion.ts";

const carpeta = fileURLToPath(new URL("../", import.meta.url));
const raizDelRepositorio = join(carpeta, "../..");
const sitio = join(carpeta, "dist/web");
const datos = JSON.parse(readFileSync(join(carpeta, "medir/datos-de-prueba.json"), "utf8"));
const opcion = (nombre, deFabrica) => {
  const dada = process.argv.find((a) => a.startsWith(`--${nombre}=`));
  return dada === undefined ? deFabrica : Number(dada.split("=")[1]);
};
const FRENO = opcion("freno", 4);
// Cuántas veces seguidas se escribe el texto de la prueba en el campo.
const VECES = opcion("veces", datos.vecesEnElNavegador);
const TEXTO = datos.paraEscribir.repeat(VECES);
if (!existsSync(join(sitio, ".vite/manifest.json"))) {
  console.error("Falta la página armada: corra primero «npm run web:construir».");
  process.exit(1);
}
const VARIANTES = ["a-mano", "rhf", "rhf-registro", "tanstack", "tanstack-por-campo"];
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };

// El catálogo de verdad, para comparar lo que se ve con su frase.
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

function servir() {
  const servidor = createServer((pedido, respuesta) => {
    const ruta = normalize(new URL(pedido.url, "http://x").pathname);
    const archivo = join(sitio, ruta === "/" ? "index.html" : ruta);
    try {
      if (!archivo.startsWith(sitio)) throw new Error("fuera de la carpeta");
      const cuerpo = readFileSync(archivo);
      respuesta.writeHead(200, {
        "content-type": TIPOS[extname(archivo)] ?? "text/plain",
        // Con la página aislada, el reloj del navegador mide de a 0.005 ms y no de a 0.1 ms.
        "cross-origin-opener-policy": "same-origin",
        "cross-origin-embedder-policy": "require-corp",
      });
      respuesta.end(cuerpo);
    } catch {
      respuesta.writeHead(404).end();
    }
  });
  return new Promise((listo) => {
    servidor.listen(0, "127.0.0.1", () =>
      listo({ servidor, origen: `http://127.0.0.1:${servidor.address().port}` }),
    );
  });
}

/** Lo que baja una versión y no baja la página sin ella: sus archivos, con su peso. */
function pesar() {
  const manifiesto = JSON.parse(readFileSync(join(sitio, ".vite/manifest.json"), "utf8"));
  const alcanza = (clave, vistos = new Set()) => {
    if (vistos.has(clave)) return vistos;
    vistos.add(clave);
    for (const otra of manifiesto[clave]?.imports ?? []) alcanza(otra, vistos);
    return vistos;
  };
  const entrada = Object.keys(manifiesto).find((clave) => manifiesto[clave].isEntry);
  const peso = (claves) => {
    const archivos = [...claves].map((clave) => {
      const cuerpo = readFileSync(join(sitio, manifiesto[clave].file));
      return { archivo: manifiesto[clave].file, bytes: cuerpo.length, gzip: gzipSync(cuerpo).length };
    });
    return {
      bytes: archivos.reduce((suma, a) => suma + a.bytes, 0),
      gzip: archivos.reduce((suma, a) => suma + a.gzip, 0),
      archivos,
    };
  };
  // Cada versión del formulario baja aparte: es una entrada que la página pide después.
  const dinamica = (nombre) =>
    Object.keys(manifiesto).find(
      (clave) => manifiesto[clave].isDynamicEntry && clave.endsWith(`${nombre}.tsx`),
    );
  // Lo que baja la página con cualquier versión, y lo que suma el formulario a mano.
  const deLaPagina = alcanza(entrada);
  const aMano = alcanza(dinamica("a-mano"));
  const base = new Set([...deLaPagina, ...aMano]);
  const sin = (claves, ya) => [...claves].filter((clave) => !ya.has(clave));
  return {
    pagina: peso(deLaPagina),
    "a-mano": peso(sin(aMano, deLaPagina)),
    // Lo propio de cada librería: lo que no trae ya la página con el formulario a mano.
    rhf: peso(sin(alcanza(dinamica("con-rhf")), base)),
    "rhf-registro": peso(sin(alcanza(dinamica("con-rhf-registro")), base)),
    // Las dos formas de dar las reglas a TanStack Form bajan lo mismo.
    tanstack: peso(sin(alcanza(dinamica("con-tanstack")), base)),
  };
}

const errorDe = (pagina, campo) => pagina.getByTestId(`error-${campo}`);
/** La etiqueta del campo donde se escribe, como la dice el catálogo. */
const etiquetaDelCampo = frase(CAMPOS.find((c) => c.nombre === datos.campoDondeSeEscribe).etiqueta);

/** Enviar vacío muestra cada error con su frase; enviar lleno entrega lo del esquema. */
async function comprobar(pagina, origen, variante) {
  await pagina.goto(`${origen}/?variante=${variante}`);
  await pagina.getByTestId("enviar").click();
  const fallas = [];
  for (const [campo, cual] of Object.entries(datos.alEnviarVacio)) {
    const visto = (await errorDe(pagina, campo).textContent({ timeout: 3000 }).catch(() => null))?.trim();
    const esperado = frase(ERRORES[cual]);
    if (visto !== esperado) fallas.push({ campo, visto, esperado });
  }
  const aviso = (await pagina.getByTestId("aviso").textContent({ timeout: 3000 }).catch(() => null))?.trim();
  if (aviso !== frase(TEXTOS_DEL_FORMULARIO.faltan)) fallas.push({ campo: "aviso", visto: aviso });
  // Dónde queda el foco después del envío que falla: el nombre del campo, o nada si se quedó en el botón.
  await pagina.waitForTimeout(200);
  const focoTrasElEnvioVacio = await pagina.evaluate(
    () => document.activeElement?.getAttribute("name") ?? null,
  );

  // Los nombres de las tres opciones del teclado, como quedaron en la página.
  const opciones = {};
  for (const campo of CAMPOS.filter((c) => c.tipo === "texto")) {
    opciones[campo.nombre] = await pagina.getByTestId(`campo-${campo.nombre}`).evaluate((e) => ({
      inputmode: e.getAttribute("inputmode"),
      autocomplete: e.getAttribute("autocomplete"),
      enterkeyhint: e.getAttribute("enterkeyhint"),
    }));
    const pedido = {
      inputmode: campo.inputMode,
      autocomplete: campo.autoComplete,
      enterkeyhint: campo.enterKeyHint,
    };
    if (JSON.stringify(opciones[campo.nombre]) !== JSON.stringify(pedido)) {
      fallas.push({ campo: campo.nombre, visto: opciones[campo.nombre], esperado: pedido });
    }
  }

  const v = datos.validos;
  for (const campo of ["ruc", "razonSocial", "correo", "celular", "sueldo", "presentacion"]) {
    await pagina.getByTestId(`campo-${campo}`).fill(v[campo]);
  }
  await pagina.getByTestId("campo-rol").selectOption(v.rol);
  await pagina.getByTestId(`campo-unidad-${v.unidad}`).check();
  for (const oficio of v.oficios) await pagina.getByTestId(`campo-oficios-${oficio}`).check();
  await pagina.getByTestId("campo-acepta").check();
  const quedan = await pagina.locator('[data-testid^="error-"]').count();
  if (quedan !== 0) fallas.push({ campo: "al corregir", visto: `${quedan} errores a la vista` });
  await pagina.getByTestId("enviar").click();
  const enviado = await pagina.getByTestId("enviado").textContent({ timeout: 3000 }).catch(() => null);
  if (enviado === null || JSON.stringify(JSON.parse(enviado)) !== JSON.stringify(datos.enviado)) {
    fallas.push({ campo: "enviado", visto: enviado, esperado: datos.enviado });
  }
  return { funciona: fallas.length === 0, fallas, focoTrasElEnvioVacio, opciones };
}

/** Escribe en un campo y devuelve lo que se dibujó y lo que tardó, por tecla. */
async function escribir(pagina, origen, { variante, validar, despuesDeEnviar, freno }) {
  await pagina.goto(`${origen}/?variante=${variante}&validar=${validar}`);
  const cdp = await pagina.context().newCDPSession(pagina);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: freno });
  if (despuesDeEnviar) {
    await pagina.getByTestId("enviar").click();
    // Con «register», React Hook Form lleva el foco al primer campo con error
    // cuando termina de revisar: se espera a que termine antes de elegir el campo.
    await pagina.getByTestId("aviso").waitFor();
    await pagina.waitForTimeout(200);
  }
  const campo = datos.campoDondeSeEscribe;
  await pagina.getByTestId(`campo-${campo}`).focus();
  await pagina.evaluate(() => window.medicion.reiniciar());
  await pagina.keyboard.type(TEXTO, { delay: 40 });
  const medido = await pagina.evaluate(() => window.medicion.leer());
  const escrito = await pagina.getByTestId(`campo-${campo}`).inputValue();
  const conElFoco = await pagina.evaluate(() => document.activeElement?.getAttribute("name"));
  const erroresALaVista = await pagina.locator('[data-testid^="error-"]').count();
  await cdp.detach();
  const teclas = medido.teclas;
  const otros = Object.entries(medido.dibujos)
    .filter(([nombre]) => nombre.startsWith("campo:") && nombre !== `campo:${campo}`)
    .reduce((suma, [, veces]) => suma + veces, 0);
  return {
    variante,
    validar,
    momento: despuesDeEnviar ? "después de un envío con errores" : "antes de enviar",
    freno,
    teclas,
    llegoCompleto: escrito === TEXTO && teclas === TEXTO.length && conElFoco === campo,
    dibujosPorTecla: {
      formulario: (medido.dibujos.formulario ?? 0) / teclas,
      elCampo: (medido.dibujos[`campo:${campo}`] ?? 0) / teclas,
      losOtrosNueve: otros / teclas,
    },
    erroresALaVista,
    teclasSinDibujar: medido.sinDibujar,
    milisegundosPorTecla: {
      hastaDibujar: medido.demora,
      enElManejador: medido.manejador,
      desdeElEvento: medido.espera,
    },
  };
}

const { servidor, origen } = await servir();
const navegador = await chromium.launch();
const resultado = {
  fecha: new Date().toISOString(),
  donde: "Chromium, sin ventana, manejado con Playwright; la página es la versión final (vite build)",
  navegador: navegador.version(),
  maquina: `${cpus()[0]?.model}, ${cpus().length} núcleos`,
  comoSeMide: {
    dibujos:
      `Cada componente suma uno cada vez que React lo dibuja. Se escriben ${TEXTO.length} letras, una por una, en «${etiquetaDelCampo}», y se divide entre las teclas.`,
    milisegundos:
      "Desde que JavaScript recibe el cambio hasta que React termina de dibujar el campo. No incluye lo que tarda el navegador en pintar.",
    freno: `Con freno, Chromium corre ${FRENO} veces más lento (Emulation.setCPUThrottlingRate). No equivale a ningún teléfono.`,
  },
  funciona: {},
  alEscribir: [],
  peso: pesar(),
};
try {
  const contexto = await navegador.newContext({ viewport: { width: 375, height: 800 } });
  const pagina = await contexto.newPage();
  await pagina.goto(`${origen}/`);
  resultado.relojFino = await pagina.evaluate(() => globalThis.crossOriginIsolated === true);
  const errores = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  for (const variante of VARIANTES) {
    resultado.funciona[variante] = await comprobar(pagina, origen, variante);
    for (const freno of [1, FRENO]) {
      for (const [validar, despuesDeEnviar] of [
        ["al-enviar", false],
        ["al-enviar", true],
        ["al-cambiar", false],
      ]) {
        resultado.alEscribir.push(
          await escribir(pagina, origen, { variante, validar, despuesDeEnviar, freno }),
        );
      }
    }
  }
  resultado.erroresDeLaPagina = errores;
} finally {
  await navegador.close();
  servidor.close();
}

const destino = join(raizDelRepositorio, "bench/resultados/formularios-web.json");
writeFileSync(destino, `${JSON.stringify(resultado, null, 2)}\n`);
console.log(`Escrito: ${destino} (${statSync(destino).size} bytes)`);
for (const variante of VARIANTES) {
  console.log(`${variante}: ${resultado.funciona[variante].funciona ? "funciona" : "FALLA"}`);
}
console.table(
  resultado.alEscribir.map((m) => ({
    versión: m.variante,
    valida: m.validar,
    momento: m.momento,
    freno: m.freno,
    formulario: m.dibujosPorTecla.formulario,
    "el campo": m.dibujosPorTecla.elCampo,
    "los otros 9": m.dibujosPorTecla.losOtrosNueve,
    errores: m.erroresALaVista,
    "sin dibujar": m.teclasSinDibujar,
    "ms (mediana)": m.milisegundosPorTecla.hastaDibujar.mediana,
    "ms (p95)": m.milisegundosPorTecla.hastaDibujar.p95,
    "ms manejador": m.milisegundosPorTecla.enElManejador.mediana,
  })),
);
const incompletos = resultado.alEscribir.filter((m) => !m.llegoCompleto);
if (incompletos.length > 0) {
  console.error(`Lo escrito no llegó entero en ${incompletos.length} casos:`, incompletos);
  process.exit(1);
}
if (!VARIANTES.every((v) => resultado.funciona[v].funciona) || resultado.erroresDeLaPagina.length > 0) {
  console.error(JSON.stringify({ funciona: resultado.funciona, errores: resultado.erroresDeLaPagina }, null, 2));
  process.exit(1);
}
