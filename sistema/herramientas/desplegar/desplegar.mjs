// Las partes del despliegue de la función «servicio» que no son una sola orden
// de la CLI de Supabase. Lo corre el flujo «Desplegar el servicio» de GitHub
// Actions (.github/workflows/desplegar-servicio.yml), a mano, desde main y con la
// aprobación de un administrador. Nadie despliega desde su computadora
// (donde-corre-el-sistema.md, decisión 8).
//
// Uso (dentro de sistema/, con las variables del entorno «base-real»):
//   node herramientas/desplegar/desplegar.mjs revisar     las variables, antes de tocar nada
//   node herramientas/desplegar/desplegar.mjs secretos    que los secretos ya estén en Supabase
//   node herramientas/desplegar/desplegar.mjs guardar     las variables, en los secretos de la función
//   node herramientas/desplegar/desplegar.mjs comprobar   la función desplegada: la puerta, la región,
//                                                         y por el Worker, la base (por la comunidad)
//                                                         y que /api del panel ya no llega a la función
//
// Cada orden lee solo lo que usa: «revisar» y «guardar», todas las variables y
// la llave secreta de Turnstile; «secretos», el proyecto; «comprobar», el
// proyecto, la región, el origen del panel y, si está, el de la comunidad. Así el flujo le da la llave secreta
// solo a los dos pasos que la guardan.
//
// Ninguna parte escribe un valor en la salida: solo nombres. La mayoría de lo que
// guarda no son secretos, pero tampoco hace falta mostrarlo; el secreto que carga
// (la llave secreta de Turnstile) lo tapa además GitHub en el registro.

import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerConfiguracion, leerLaComunidad, normalizarOrigen, VARIABLES, VARIABLES_DE_LA_COMUNIDAD } from '../../aplicaciones/servicio/configuracion.ts';
import {
  COMPROBACION, COMPROBACION_POR_EL_REPARTIDOR, DEL_ENTORNO, FORMA_DE_LA_REGION, FORMA_DEL_PROYECTO,
  NUNCA_LOS_CARGA_EL_FLUJO, SECRETOS_QUE_CARGA_EL_FLUJO, SECRETOS_QUE_DEBEN_ESTAR, SUPABASE, VARIABLES_OPCIONALES_QUE_CARGA_EL_FLUJO, VARIABLES_QUE_CARGA_EL_FLUJO,
} from './configuracion.mjs';
import { direccionDeLaFuncion, direccionDelProyecto } from './supabase.ts';

// Lo que va en el archivo para «supabase secrets set»: sin espacios, comillas ni
// barras, para que se lea igual que se escribió.
const VALOR_SIMPLE = /^[^\s"'\\`$]+$/;

// Para revisar las variables con las mismas reglas que el servicio al arrancar,
// los secretos (que este flujo no tiene) se completan con valores que solo
// tienen la forma correcta. Nunca salen de esta revisión.
const SOLO_LA_FORMA = {
  [VARIABLES.numeroDeLaLlaveDelPortero]: '1',
  [VARIABLES.secretoDeLaLlaveDelPortero]: Buffer.alloc(32).toString('base64'),
  [VARIABLES.secretoDelWorker]: 'x'.repeat(32),
};

export { direccionDelProyecto };

/** Lee una variable sin espacios alrededor, y anota en `faltas` si no está. */
const lectorDe = (entorno, faltas) => (nombre, que = 'la variable') => {
  const v = entorno[nombre]?.trim() ?? '';
  if (v === '') faltas.push(`Falta ${que} ${nombre} en el entorno base-real.`);
  return v;
};

/**
 * Lo que necesitan todas las órdenes: el proyecto y la región. Devuelve los dos
 * y lo que falta o no sirve, sin repetir ningún valor.
 */
export function revisarElProyecto(entorno) {
  const faltas = [];
  const leer = lectorDe(entorno, faltas);
  const proyecto = leer(DEL_ENTORNO.proyecto);
  const region = leer(DEL_ENTORNO.region);
  if (proyecto !== '' && !FORMA_DEL_PROYECTO.test(proyecto)) faltas.push(`${DEL_ENTORNO.proyecto} debe ser el identificador del proyecto: 20 letras minúsculas y números.`);
  if (region !== '' && !FORMA_DE_LA_REGION.test(region)) faltas.push(`${DEL_ENTORNO.region} debe ser el nombre de una región, como la de la base (por ejemplo, xx-nombre-1).`);
  return { proyecto, region, faltas };
}

/**
 * Lo que necesita «comprobar»: el proyecto, la región, el origen del panel
 * (https://app.coddvisor.com) y, si está en base-real, el de la comunidad
 * (https://comunidad.coddvisor.com), leído como lo lee el servicio: por ella
 * se comprueba que la función llega a la base por el Worker.
 */
export function revisarLaComprobacion(entorno) {
  const { proyecto, region, faltas } = revisarElProyecto(entorno);
  const origen = lectorDe(entorno, faltas)(VARIABLES.origenDelPanel);
  if (origen !== '') {
    let bien = false;
    try {
      const u = new URL(origen);
      bien = u.protocol === 'https:' && u.origin === origen;
    } catch {
      bien = false;
    }
    if (!bien) faltas.push(`${VARIABLES.origenDelPanel} debe ser el origen del panel, con https y sin camino ni barra al final.`);
  }
  const escrita = entorno[VARIABLES_DE_LA_COMUNIDAD.origen]?.trim() ?? '';
  const comunidad = escrita === '' ? null : normalizarOrigen(escrita);
  if (escrita !== '' && comunidad === null) faltas.push(`${VARIABLES_DE_LA_COMUNIDAD.origen} debe ser el origen de la comunidad, con https y sin camino ni barra al final.`);
  return { proyecto, region, origen, comunidad, faltas };
}

/**
 * Revisa las variables del entorno de GitHub antes de tocar nada. Devuelve el
 * proyecto, la región, lo que se va a guardar y la lista de lo que falta o no
 * sirve, sin repetir ningún valor. Es la revisión de «revisar» y «guardar»: la
 * única que lee la llave secreta de Turnstile. Las de la comunidad son
 * opcionales: se guardan solo las que están, revisadas como las revisa el servicio.
 */
export function revisarVariables(entorno) {
  const { proyecto, region, faltas } = revisarElProyecto(entorno);
  const leer = lectorDe(entorno, faltas);

  const valores = {};
  const cargados = [
    ...VARIABLES_QUE_CARGA_EL_FLUJO.map((nombre) => [nombre, 'la variable']),
    ...SECRETOS_QUE_CARGA_EL_FLUJO.map((nombre) => [nombre, 'el secreto']),
  ];
  for (const [nombre, que] of cargados) {
    if (NUNCA_LOS_CARGA_EL_FLUJO.includes(nombre)) {
      faltas.push(`${nombre} es un secreto o tiene su propio camino: este flujo no lo guarda.`);
      continue;
    }
    const v = leer(nombre, que);
    if (v !== '' && !VALOR_SIMPLE.test(v)) faltas.push(`${nombre} no puede llevar espacios, comillas ni barras invertidas.`);
    valores[nombre] = v;
  }
  for (const nombre of VARIABLES_OPCIONALES_QUE_CARGA_EL_FLUJO) {
    if (NUNCA_LOS_CARGA_EL_FLUJO.includes(nombre)) {
      faltas.push(`${nombre} es un secreto o tiene su propio camino: este flujo no lo guarda.`);
      continue;
    }
    const v = entorno[nombre]?.trim() ?? '';
    if (v === '') continue;
    if (!VALOR_SIMPLE.test(v)) faltas.push(`${nombre} no puede llevar espacios, comillas ni barras invertidas.`);
    valores[nombre] = v;
  }

  // Todo lo de Supabase Auth es del mismo proyecto que se despliega.
  if (FORMA_DEL_PROYECTO.test(proyecto)) {
    const auth = `${direccionDelProyecto(proyecto)}${SUPABASE.caminoDeAuth}`;
    const esperado = {
      [VARIABLES.emisorDelPase]: auth,
      [VARIABLES.direccionDeLasCuentas]: auth,
      [VARIABLES.llavesDelPase]: `${auth}${SUPABASE.caminoDeLasLlaves}`,
    };
    for (const [nombre, debe] of Object.entries(esperado)) {
      if (valores[nombre] !== '' && valores[nombre] !== debe) {
        faltas.push(`${nombre} debe ser exactamente la dirección de Auth del proyecto ${DEL_ENTORNO.proyecto} (ver la guía, herramientas/desplegar/LEEME.md).`);
      }
    }
  }

  // Y las mismas reglas con que el servicio revisa su entorno al arrancar: con
  // el país de la comunidad pide también su origen y el del sitio.
  if (faltas.length === 0) {
    const r = leerConfiguracion({ ...valores, ...SOLO_LA_FORMA });
    if (!r.ok) faltas.push(...r.error);
    const comunidad = leerLaComunidad(valores);
    if (!comunidad.ok) faltas.push(...comunidad.error);
  }
  return { proyecto, region, valores, faltas };
}

/** El archivo que lee «supabase secrets set --env-file». */
export function archivoDeVariables(valores) {
  return `${Object.entries(valores).map(([nombre, valor]) => `${nombre}="${valor}"`).join('\n')}\n`;
}

/** Corre la CLI de Supabase sin pasarle ningún valor por la línea de órdenes. */
function correrLaCli(argumentos) {
  const r = spawnSync('supabase', argumentos, { env: process.env, encoding: 'utf8' });
  if (r.error?.code === 'ENOENT') throw new Error('No se encontró la CLI de Supabase (supabase).');
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error((r.stderr || `supabase terminó con el código ${String(r.status)}`).trim());
  return r.stdout;
}

/** Guarda las variables en los secretos de las funciones, por un archivo que solo este programa lee. */
export async function guardarVariables({ proyecto, valores, correr = correrLaCli }) {
  const carpeta = await mkdtemp(path.join(tmpdir(), 'coddvisor-despliegue-'));
  const archivo = path.join(carpeta, 'variables.env');
  try {
    await writeFile(archivo, archivoDeVariables(valores), { mode: 0o600 });
    // --yes: la CLI pide confirmar antes de cambiar el proyecto, y aquí no hay a quién preguntarle.
    correr(['secrets', 'set', '--project-ref', proyecto, '--env-file', archivo, '--yes']);
  } finally {
    await rm(carpeta, { recursive: true, force: true });
  }
  return Object.keys(valores);
}

/** Los secretos que faltan en Supabase. La CLI devuelve nombres y huellas, nunca valores. */
export function secretosQueFaltan({ proyecto, correr = correrLaCli }) {
  const salida = correr(['secrets', 'list', '--project-ref', proyecto, '--output', 'json']);
  let lista;
  try {
    lista = JSON.parse(salida);
  } catch {
    throw new Error('La CLI de Supabase no devolvió la lista de secretos en JSON.');
  }
  if (!Array.isArray(lista)) throw new Error('La CLI de Supabase no devolvió una lista de secretos.');
  const hay = new Set(lista.map((s) => s?.name));
  return SECRETOS_QUE_DEBEN_ESTAR.filter((nombre) => !hay.has(nombre));
}

const dormirDeVerdad = (ms) => new Promise((listo) => { setTimeout(listo, ms); });

/**
 * Llama a la función desplegada como lo haría cualquiera desde afuera, sin el
 * secreto del Worker, pidiendo la región. Tiene que responder 403 con
 * «sin_repartidor» y decir que corrió en esa región. Devuelve lo que vio, o
 * lanza un error que dice qué pasó.
 */
export async function comprobar({ proyecto, region, pedir = fetch, dormir = dormirDeVerdad, informar = console.log }) {
  const direccion = `${direccionDeLaFuncion(proyecto)}${COMPROBACION.ruta}`;
  let ultimo = 'no respondió';
  for (let intento = 1; intento <= COMPROBACION.intentos; intento += 1) {
    if (intento > 1) await dormir(COMPROBACION.esperaEntreIntentosMs);
    let r;
    try {
      r = await pedir(direccion, { headers: { [SUPABASE.pedirRegion]: region }, redirect: 'manual', signal: AbortSignal.timeout(COMPROBACION.esperaPorRespuestaMs) });
    } catch (error) {
      ultimo = `no respondió (${error.message})`;
      informar(`Intento ${String(intento)}: la función ${ultimo}.`);
      continue;
    }
    const corrio = r.headers.get(SUPABASE.regionEnQueCorrio) ?? '(sin el encabezado)';
    let error = null;
    try {
      error = (await r.json())?.error ?? null;
    } catch {
      error = null;
    }
    informar(`Intento ${String(intento)}: respondió ${String(r.status)}, ${SUPABASE.regionEnQueCorrio}: ${corrio}.`);
    if (r.status === COMPROBACION.estadoEsperado && error === COMPROBACION.errorEsperado) {
      if (corrio !== region) {
        throw new Error(`La función corrió en «${corrio}», no en «${region}». Revise que el proyecto esté en esa región y que ${SUPABASE.pedirRegion} llegue.`);
      }
      return { estado: r.status, region: corrio };
    }
    // Atendió sin pedir el secreto: la versión desplegada no tiene la puerta. Esperar no lo arregla.
    if (r.status < 400 || (r.status === COMPROBACION.estadoEsperado && error !== COMPROBACION.errorEsperado)) {
      throw new Error(`La función respondió ${String(r.status)} a un pedido sin el secreto del Worker: tenía que negarlo con ${String(COMPROBACION.estadoEsperado)} «${COMPROBACION.errorEsperado}». No la abra al público.`);
    }
    ultimo = `respondió ${String(r.status)}`;
  }
  throw new Error(
    `Después de ${String(COMPROBACION.intentos)} intentos, la función ${ultimo}. Si es 500 o 503, lo más común es que no arranque ` +
    `por su entorno: en Supabase, Edge Functions → servicio → Logs dice qué variable revisar.`);
}

/**
 * Lo que respondió un pedido: su estado, la región en que corrió la función (si
 * llegó a ella), su tipo y su error, si es JSON. La región la dice el Worker con
 * la suya a quien la pregunta (en la comunidad, desde el 22-dic-2026); el Worker
 * de antes dejaba pasar la de Supabase, como el de antes del corte en /api del
 * panel.
 */
async function leerLaRespuesta(r) {
  const tipo = (r.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  let error = null;
  try {
    error = tipo === 'application/json' ? ((await r.json())?.error ?? null) : null;
  } catch {
    error = null;
  }
  if (tipo !== 'application/json') {
    try {
      await r.body?.cancel();
    } catch {
      // Si no se puede soltar, se suelta solo al terminar el programa.
    }
  }
  const corrio = r.headers.get(COMPROBACION_POR_EL_REPARTIDOR.comunidad.regionDelWorker) ?? r.headers.get(SUPABASE.regionEnQueCorrio);
  return { estado: r.status, corrio, tipo, error };
}

/**
 * Pide una dirección por el Worker hasta que responde algo que no es un 502,
 * 503 o 504, con su espera entre intentos. Devuelve lo que respondió, o
 * { sinRespuesta } con lo que vio si nunca respondió: decide quien la llama.
 */
async function pedirPorElWorker({ direccion, init, que, pedir, dormir, informar }) {
  const C = COMPROBACION_POR_EL_REPARTIDOR;
  let ultimo = 'no respondió';
  for (let intento = 1; intento <= C.intentos; intento += 1) {
    if (intento > 1) await dormir(C.esperaEntreIntentosMs);
    let r;
    try {
      r = await pedir(direccion, { ...init, redirect: 'manual', signal: AbortSignal.timeout(C.esperaPorRespuestaMs) });
    } catch (error) {
      ultimo = `no respondió (${error.message})`;
      informar(`${que}, intento ${String(intento)}: ${ultimo}.`);
      continue;
    }
    const leida = await leerLaRespuesta(r);
    informar(`${que}, intento ${String(intento)}: respondió ${String(leida.estado)}, la función corrió en: ${leida.corrio ?? '(no lo dice)'}.`);
    if (!C.sigueIntentando.includes(leida.estado)) return leida;
    ultimo = `respondió ${String(leida.estado)}`;
  }
  return { sinRespuesta: `después de ${String(C.intentos)} intentos, ${direccion} ${ultimo}` };
}

/** Lo que revisar cuando una dirección no responde por el Worker, o responde sin llegar a la función. */
const REVISE_EL_DOMINIO = 'Revise que el dominio esté en el Worker (herramientas/repartidor/LEEME.md, pasos 6, 7 y 8.5) y que Cloudflare no le pida a la máquina de GitHub que pruebe que es una persona';

/**
 * Qué hacer según lo que respondió la página de la comunidad, cuando no es la
 * página. null si está bien. Solo se llama con lo que llegó a la función (trae
 * la región de Supabase): lo que no llegó es un aviso (comprobarPorElRepartidor).
 */
function queDiceLaComunidad({ estado, corrio, tipo, error }, region) {
  const C = COMPROBACION_POR_EL_REPARTIDOR.comunidad;
  if (C.estados.includes(estado) && tipo === C.tipo) {
    if (corrio !== region) {
      return `Por el Worker, la función corrió en «${corrio ?? '(sin el encabezado)'}», no en «${region}»: el Worker pide otra región. Corra «Desplegar el repartidor» con «conservar» después de revisar ${DEL_ENTORNO.region}.`;
    }
    return null;
  }
  if (estado === COMPROBACION.estadoEsperado && error === COMPROBACION.errorEsperado) {
    return 'El Worker llegó a la función, pero ella no reconoce su secreto: corra «Desplegar el repartidor» con «nuevo» (herramientas/repartidor/LEEME.md, paso 5) y después esta comprobación otra vez.';
  }
  if (estado >= 500) {
    return `Por la comunidad, la función respondió ${String(estado)}: arranca, pero no llega a la base. ` +
      'Lo más común: falta aplicar a la base una migración que trae main (corra «Migraciones a la base real»), ' +
      `${VARIABLES.direccionDeLaBase} no sirve (corra otra vez «Contraseña de la entrada») o la conexión con verify-full no reconoce el certificado de la base. ` +
      'En Supabase, Edge Functions → servicio → Logs dice cuál.';
  }
  return null;
}

/**
 * Lo que respondió la función por la comunidad sin leer la base ni fallar en
 * ella (no atiende la comunidad, u otra cosa): un aviso, porque la base no
 * quedó comprobada. null si no es el caso.
 */
function avisoDeLaComunidad({ estado, tipo, error }) {
  const C = COMPROBACION_POR_EL_REPARTIDOR.comunidad;
  if (C.estados.includes(estado) && tipo === C.tipo) return null;
  if (tipo === 'application/json') {
    return `Por la comunidad, la función respondió ${String(estado)}${error === null ? '' : ` «${error}»`} en JSON: no atiende la comunidad, así que esta corrida no comprobó que la función llegue a la base por el Worker. ` +
      `Revise ${Object.values(VARIABLES_DE_LA_COMUNIDAD).filter((n) => n !== VARIABLES_DE_LA_COMUNIDAD.baseDelSitio && n !== VARIABLES_DE_LA_COMUNIDAD.clavePublicaDelSitio).join(', ')} en base-real y el paso 8 de herramientas/repartidor/LEEME.md.`;
  }
  return `Por la comunidad, la función respondió ${String(estado)} con ${tipo === '' ? 'ningún tipo' : tipo}, y se esperaba ${C.estados.join(' o ')} con una página (html): esta corrida no comprobó que la función llegue a la base por el Worker.`;
}

/**
 * Por el Worker, como cualquiera desde afuera y sin ningún secreto
 * (COMPROBACION_POR_EL_REPARTIDOR):
 *   1. Con la comunidad: pide una página que lee la base, con una cookie de
 *      Coddvisor para que el Worker no la sirva de lo guardado, y le pregunta al
 *      Worker en qué región corrió la función (desde el 22-dic-2026 quita la de
 *      Supabase y la dice con la suya). Tiene que salir
 *      como página, con 200 o 404, y en la región de la base: entonces la
 *      función llega a la base por el Worker. Lanza solo si la función
 *      respondió y falló en la base (500 o más), corrió en otra región o no
 *      reconoce el secreto del Worker. Si la página no llegó a la función (la
 *      dirección no responde, todavía no está conectada o la responde el Worker
 *      solo), o si la función no atiende la comunidad, lo dice como aviso: la
 *      base no quedó comprobada, y lo que falta lo arregla el repartidor, que
 *      espera a este flujo para publicar. Sin la comunidad, también un aviso.
 *   2. El panel: /api tiene que responder 410 «no_disponible». Si no, es un
 *      aviso: si llegó a la función (trae la región de Supabase), es el Worker de
 *      antes del corte; si no respondió, el dominio. Los dos los exige
 *      «Desplegar el repartidor», que publica después de este flujo.
 * Este flujo termina en rojo solo por lo que es de la función: si fuera por lo
 * del Worker o de sus dominios, el repartidor, que espera a que este termine
 * bien, no podría publicar el arreglo.
 * Supabase Auth ya no se prueba aquí: desde que se retiró la entrada vieja,
 * ninguna ruta pública llega a él. Devuelve la región en que corrió la función
 * (null sin la comunidad), si /api del panel ya está cortada y los avisos.
 */
export async function comprobarPorElRepartidor({ origen, comunidad = null, region, pedir = fetch, dormir = dormirDeVerdad, informar = console.log }) {
  const C = COMPROBACION_POR_EL_REPARTIDOR;
  const avisos = [];
  let corrio = null;
  if (comunidad === null) {
    avisos.push(
      `Sin ${VARIABLES_DE_LA_COMUNIDAD.origen} en base-real, ninguna página pública lee la base por el Worker: esta corrida no comprobó que la función llegue a la base por él. ` +
      'Solo comprobó, directo, que la función arranca, niega lo que no viene del Worker y corre en la región de la base.');
  } else {
    const leida = await pedirPorElWorker({
      direccion: `${comunidad}${C.comunidad.ruta}`,
      init: { method: 'GET', headers: { accept: C.comunidad.tipo, cookie: C.comunidad.cookie, [C.comunidad.preguntarRegion]: 'si' } },
      que: 'Por la comunidad', pedir, dormir, informar,
    });
    if ('sinRespuesta' in leida || leida.corrio === null) {
      const visto = 'sinRespuesta' in leida ? leida.sinRespuesta : `${comunidad}${C.comunidad.ruta} respondió ${String(leida.estado)} sin llegar a la función`;
      avisos.push(`Por la comunidad, ${visto}: esta corrida no comprobó que la función llegue a la base por el Worker. Si la comunidad ya está conectada, ${REVISE_EL_DOMINIO.charAt(0).toLowerCase()}${REVISE_EL_DOMINIO.slice(1)}.`);
    } else {
      const mal = queDiceLaComunidad(leida, region);
      if (mal !== null) throw new Error(mal);
      const aviso = avisoDeLaComunidad(leida);
      if (aviso === null) corrio = leida.corrio;
      else avisos.push(aviso);
    }
  }
  const panel = await pedirPorElWorker({ direccion: `${origen}${C.panel.ruta}`, init: { method: 'GET', headers: { accept: 'application/json' } }, que: 'Por el panel', pedir, dormir, informar });
  const cortada = !('sinRespuesta' in panel) && panel.estado === C.panel.estado && panel.error === C.panel.error;
  if ('sinRespuesta' in panel) {
    avisos.push(`Por el panel, ${panel.sinRespuesta}. ${REVISE_EL_DOMINIO}. Lo exige «Desplegar el repartidor».`);
  } else if (!cortada && panel.corrio === null) {
    avisos.push(
      `Por el Worker, ${origen}${C.panel.ruta} respondió ${String(panel.estado)}${panel.error === null ? '' : ` «${panel.error}»`}, y tenía que responder ${String(C.panel.estado)} «${C.panel.error}». ` +
      `${REVISE_EL_DOMINIO}. Lo exige «Desplegar el repartidor».`);
  } else if (!cortada) {
    avisos.push(
      `El Worker publicado todavía lleva ${origen}/api a la función (respondió ${String(panel.estado)}): es el de antes del corte de la entrada vieja. ` +
      '«Desplegar el repartidor» espera a este flujo, publica el corte y lo exige en su comprobación. Si ya publicó y este aviso sigue, avise.');
  }
  return { region: corrio, cortada, avisos };
}

async function principal(orden) {
  // Cada orden revisa solo lo que lee: la llave secreta de Turnstile no hace falta para mirar ni comprobar.
  const revision = orden === 'revisar' || orden === 'guardar' ? revisarVariables(process.env)
    : orden === 'comprobar' ? revisarLaComprobacion(process.env)
      : revisarElProyecto(process.env);
  const { proyecto, region, faltas } = revision;
  if (faltas.length > 0) throw new Error(`Revise el entorno base-real:\n  - ${faltas.join('\n  - ')}`);
  switch (orden) {
    case 'revisar':
      console.log(`Las variables están completas: ${Object.keys(revision.valores).join(', ')}.`);
      return;
    case 'secretos': {
      const faltan = secretosQueFaltan({ proyecto });
      if (faltan.length > 0) {
        throw new Error(`Faltan en los secretos de Supabase: ${faltan.join(', ')}. Cada uno lo guarda su ceremonia (herramientas/desplegar/LEEME.md); sin ellos la función no arranca.`);
      }
      console.log(`Los secretos están en Supabase: ${SECRETOS_QUE_DEBEN_ESTAR.join(', ')}.`);
      return;
    }
    case 'guardar':
      console.log(`Guardadas en los secretos de la función: ${(await guardarVariables({ proyecto, valores: revision.valores })).join(', ')}.`);
      return;
    case 'comprobar': {
      const r = await comprobar({ proyecto, region });
      console.log(`La función niega lo que no viene del Worker (${String(r.estado)}) y corre en ${r.region}.`);
      const p = await comprobarPorElRepartidor({ origen: revision.origen, comunidad: revision.comunidad, region });
      // GitHub muestra «::warning::» como aviso en el resumen de la corrida.
      for (const aviso of p.avisos) console.log(`::warning::${aviso}`);
      const base = p.region === null ? 'sin comprobar la base por el Worker (lo dice el aviso)' : `por el Worker y la comunidad, la función llega a la base y corre en ${p.region}`;
      const panel = p.cortada ? '/api del panel ya no llega a la función' : 'el corte de /api del panel sin confirmar (lo dice el aviso; lo exige «Desplegar el repartidor»)';
      console.log(`Listo: ${base}; ${panel}. Supabase Auth ya no se prueba por el Worker: desde que se retiró la entrada vieja, ninguna ruta pública llega a él.`);
      return;
    }
    default:
      throw new Error('Uso: node herramientas/desplegar/desplegar.mjs revisar | secretos | guardar | comprobar');
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  principal(process.argv[2]).catch((error) => {
    console.error(`\n✘ ${error.message}\n`);
    process.exitCode = 1;
  });
}
