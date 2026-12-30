// Elige qué versión de Talento se publica: la más nueva de main con «Cimientos del
// monorepo» en verde. Una unión nueva no cancela a otra; si la última todavía se
// prueba o falló, sale la anterior que sí pasó. El plan, con sus decisiones:
// arquitectura/funciones/2026-12-30-talento-publica-lo-mas-nuevo-en-verde/.
//
// En este orden:
// 1. Lee las corridas de los cimientos en main que dejó una unión o la revisión
//    diaria. De cada versión cuenta la última que terminó de probar.
// 2. Toma la versión más nueva de la historia de main que esté en verde.
// 3. No publica si el archivo del flujo de esa versión no es el que está corriendo:
//    un paso nuevo podría pedir algo que esa versión no tiene.
// 4. No va hacia atrás: tiene que venir después de la última que se intentó publicar,
//    o ser esa misma. Vale también a mano.
// 5. Si arrancó sola, no publica una versión que ya se intentó, ni una en la que no
//    cambió nada de lo que lleva Talento (rutas-de-talento.mjs). A mano, publica.
//
// La última que se intentó está anotada en los despliegues de GitHub, en un entorno que
// no usa nada más. Se anota antes de publicar: dice «se intentó», no «salió bien». Si no
// salió bien, cada corrida lo recuerda.
//
// No publica ni anota nada: solo lee, y deja «publicar» y «version» en las salidas del
// paso. Si no puede leer GitHub o git, falla y no se publica. Del aviso que despertó al
// flujo no toma ningún dato.
//
// Uso (dentro de sistema/, en la máquina de GitHub, sin secretos y con la historia
// completa de main, «fetch-depth: 0»):
//   node herramientas/desplegar/elegir-version.mjs <archivo del flujo> <entorno donde se anota>
//
// Lee GITHUB_REPOSITORY, GITHUB_EVENT_NAME, GITHUB_WORKFLOW_SHA, GITHUB_API_URL y
// GH_TOKEN (el token de la corrida: «actions: read» y «deployments: read»).

import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { crearPedir } from './esperar-al-flujo.mjs';
import { RUTAS_DE_TALENTO } from './rutas-de-talento.mjs';
import { crearGit, nombreDelFlujo, rutasParaGit } from './sigue-vigente.mjs';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const NOMBRE_DEL_ARCHIVO = /^[a-z0-9-]+\.yml$/;
const NOMBRE_DEL_ENTORNO = /^[a-z][a-z-]*$/;
const VERSION = /^[0-9a-f]{40}$/;
const REPOSITORIO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

const CIMIENTOS = 'cimientos.yml';
/** Cómo dice GitHub que algo lo escribió una corrida: el autor o, si pone a la persona que la lanzó, la aplicación. */
const AUTOR = 'github-actions[bot]';
const APLICACION = 'github-actions';
const loEscribioUnaCorrida = (x) => x.creator?.login === AUTOR || x.performed_via_github_app?.slug === APLICACION;
/** Las corridas que prueban una versión de main: la de su unión y la diaria. */
const PRUEBAN_MAIN = ['push', 'schedule'];
/** Cuántas corridas de cada clase, anotaciones y estados se leen: lo más que da GitHub. */
const POR_PAGINA = 100;

const corta = (version) => version.slice(0, 7);
/** Qué hacer con una anotación que no sirve: la herramienta no la puede quitar. */
const QUITAR = (entorno) => `Un administrador tiene que mirar los despliegues de «${entorno}» en GitHub y quitar los que no escribió el flujo.`;

/**
 * Las versiones en verde: de cada una cuenta la última corrida que terminó, también si
 * alguien la repitió. Una que todavía corre, o que se canceló, no terminó de probar nada: no
 * tapa a la que ya pasó.
 */
export function versionesEnVerde(corridas, repositorio) {
  const ultimas = new Map();
  for (const c of corridas) {
    // GitHub ignora sin avisar un filtro mal escrito, y la rama de una copia de otra
    // persona también puede llamarse main: se mira otra vez.
    if (!PRUEBAN_MAIN.includes(c.event) || c.head_branch !== 'main') continue;
    if (c.head_repository?.full_name?.toLowerCase() !== repositorio.toLowerCase()) continue;
    if (c.status !== 'completed' || c.conclusion === 'cancelled') continue;
    const empezo = Date.parse(c.run_started_at);
    if (Number.isNaN(empezo)) throw new Error(`GitHub no dijo cuándo empezó la corrida #${c.run_number} de los cimientos.`);
    const otra = ultimas.get(c.head_sha);
    if (!otra || empezo > otra.empezo) ultimas.set(c.head_sha, { empezo, conclusion: c.conclusion });
  }
  return new Set([...ultimas].filter(([, c]) => c.conclusion === 'success').map(([version]) => version));
}

/** Lee en GitHub las corridas de los cimientos en main. */
async function leerCorridas({ pedir, repositorio }) {
  const listas = await Promise.all(PRUEBAN_MAIN.map(async (evento) => {
    const { workflow_runs: corridas } = await pedir(`/repos/${repositorio}/actions/workflows/${CIMIENTOS}/runs?branch=main&event=${evento}&per_page=${POR_PAGINA}`);
    if (!Array.isArray(corridas)) throw new Error('GitHub no devolvió la lista de corridas de los cimientos.');
    return corridas;
  }));
  // Los cimientos corren en cada unión: una lista vacía es que GitHub no contestó bien.
  if (listas[0].length === 0) throw new Error('GitHub devolvió vacía la lista de corridas de los cimientos en main.');
  return listas.flat();
}

/**
 * La última versión que se intentó publicar y si salió bien, o null si no hay ninguna.
 * Solo cuenta lo que anotó una corrida: cualquiera con permiso de escribir en el
 * repositorio puede crear un despliegue a mano. Si hay anotaciones y ninguna es de una
 * corrida, no se adivina: actuar como la primera vez podría ir hacia atrás.
 */
export async function leerAnotada({ pedir, repositorio, entorno }) {
  const todas = await pedir(`/repos/${repositorio}/deployments?environment=${entorno}&per_page=${POR_PAGINA}`);
  if (!Array.isArray(todas)) throw new Error('GitHub no devolvió la lista de versiones anotadas.');
  const delEntorno = todas.filter((d) => d.environment === entorno);
  if (delEntorno.length === 0) return null;
  const propias = delEntorno.filter(loEscribioUnaCorrida);
  if (propias.length === 0) throw new Error(`Hay anotaciones en «${entorno}», pero ninguna la escribió una corrida: no se sabe cuál fue la última versión. ${QUITAR(entorno)}`);
  const ultima = propias.reduce((a, b) => (b.id > a.id ? b : a));
  if (!VERSION.test(ultima.sha ?? '')) throw new Error(`La última anotación de «${entorno}» no dice una versión de git.`);
  const estados = await pedir(`/repos/${repositorio}/deployments/${ultima.id}/statuses?per_page=${POR_PAGINA}`);
  if (!Array.isArray(estados)) throw new Error('GitHub no dijo cómo terminó la última versión anotada.');
  return { version: ultima.sha, salioBien: estados.find(loEscribioUnaCorrida)?.state === 'success' };
}

/** Lo que contesta git de main: su historia, el archivo del flujo en cada versión y lo que cambió. */
export function crearHistoria({ git, origen }) {
  try {
    git(['fetch', '--quiet', '--no-tags', origen, 'refs/heads/main']);
  } catch (error) {
    throw new Error(`No se pudo leer main en GitHub (${error.message}).`, { cause: error });
  }
  // Sin la historia completa, una versión en verde no se vería y la corrida diría que no hay
  // nada que publicar.
  if (git(['rev-parse', '--is-shallow-repository']).trim() !== 'false') throw new Error('Falta la historia de main: el flujo tiene que bajarla completa («fetch-depth: 0»).');
  // De la más nueva a la más vieja, solo lo que fue la punta de main.
  const versiones = git(['rev-list', '--first-parent', 'FETCH_HEAD']).split('\n').filter(Boolean);
  const lugar = new Map(versiones.map((version, i) => [version, i]));
  return {
    versiones,
    lugar: (version) => lugar.get(version) ?? -1,
    // «ls-tree» no falla si esa versión no tiene el archivo: contesta vacío.
    archivo: (version, ruta) => git(['ls-tree', version, '--', `:(top)${ruta}`]).trim(),
    cambios: (desde, hasta) => git(['diff', '-z', '--name-only', '--no-renames', desde, hasta, '--', ...rutasParaGit([...RUTAS_DE_TALENTO])]).split('\0').filter(Boolean),
  };
}

const comoLanzarla = (nombre) => `Actions → ${nombre} → Run workflow, rama main`;

/**
 * Decide qué se publica. Devuelve la versión, o null, y por qué; y, si el último intento
 * no salió bien, el recordatorio.
 */
export function elegir({ enVerde, anotada, historia, archivo, versionDelFlujo, aMano, nombre, entorno }) {
  const no = (mensaje) => ({
    version: null,
    mensaje,
    recordatorio: anotada && !anotada.salioBien
      ? `La última versión que se intentó publicar (${corta(anotada.version)}) no salió bien, y no se repite sola. Para publicar: ${comoLanzarla(nombre)}.`
      : null,
  });
  if (historia.lugar(versionDelFlujo) < 0) throw new Error(`La versión del flujo que está corriendo (${corta(versionDelFlujo)}) no está en la historia de main.`);

  const version = historia.versiones.find((v) => enVerde.has(v));
  if (!version) return no('Ninguna de las últimas versiones de main tiene los cimientos en verde. Sale la primera que lo esté.');

  const ruta = `.github/workflows/${archivo}`;
  if (historia.archivo(version, ruta) !== historia.archivo(versionDelFlujo, ruta)) {
    return no(`La versión más nueva en verde (${corta(version)}) tiene otro «${archivo}» que el que está corriendo. Sale cuando esté en verde una versión con el mismo.`);
  }

  if (anotada) {
    const lugar = historia.lugar(anotada.version);
    if (lugar < 0) throw new Error(`La última versión anotada (${corta(anotada.version)}) no está en la historia de main: no se sabe si se iría hacia atrás. ${QUITAR(entorno)}`);
    if (historia.lugar(version) > lugar) {
      return no(`La versión más nueva en verde (${corta(version)}) es anterior a la última que se intentó publicar (${corta(anotada.version)}): publicarla sería ir hacia atrás.`);
    }
    if (!aMano) {
      if (version === anotada.version) return no(`La versión más nueva en verde (${corta(version)}) ya se intentó publicar.`);
      if (historia.cambios(anotada.version, version).length === 0) {
        return no(`Entre la última versión que se intentó publicar (${corta(anotada.version)}) y la más nueva en verde (${corta(version)}) no cambió nada de lo que lleva Talento.`);
      }
    }
  }
  return { version, mensaje: `Se publica ${corta(version)}, la versión más nueva de main en verde.`, recordatorio: null };
}

/** Junta todo: lee GitHub y git, y decide. Recibe los dos de afuera, para probarlo sin red. */
export async function elegirVersion({ archivo, entorno, nombre, repositorio, versionDelFlujo, aMano, pedir, git, origen }) {
  if (!NOMBRE_DEL_ENTORNO.test(entorno ?? '')) throw new Error(`«${entorno}» no tiene la forma del nombre de un entorno (por ejemplo talento-version).`);
  if (!REPOSITORIO.test(repositorio ?? '')) throw new Error('Falta GITHUB_REPOSITORY (dueño/repositorio). Lo pone GitHub Actions.');
  if (!VERSION.test(versionDelFlujo ?? '')) throw new Error('GITHUB_WORKFLOW_SHA no tiene la forma de una versión de git. Lo pone GitHub Actions.');
  // Primero GitHub y después git: una versión que ya está en verde ya está en main.
  const [corridas, anotada] = await Promise.all([leerCorridas({ pedir, repositorio }), leerAnotada({ pedir, repositorio, entorno })]);
  const historia = crearHistoria({ git, origen });
  return elegir({ enVerde: versionesEnVerde(corridas, repositorio), anotada, historia, archivo, versionDelFlujo, aMano, nombre, entorno });
}

/** Deja la decisión donde la leen los pasos y los trabajos siguientes. */
export function anotarEleccion({ version, mensaje, recordatorio }, entorno = process.env, escribir = appendFileSync) {
  if (entorno.GITHUB_OUTPUT) escribir(entorno.GITHUB_OUTPUT, `publicar=${version !== null}\nversion=${version ?? ''}\n`);
  else if (entorno.GITHUB_ACTIONS === 'true') throw new Error('Falta GITHUB_OUTPUT: los pasos siguientes no sabrían si publicar. Lo pone GitHub Actions.');
  if (entorno.GITHUB_STEP_SUMMARY) escribir(entorno.GITHUB_STEP_SUMMARY, `${[version === null ? `**No se publica.** ${mensaje}` : mensaje, recordatorio].filter(Boolean).join('\n\n')}\n`);
}

async function principal(archivo, entorno) {
  if (!NOMBRE_DEL_ARCHIVO.test(archivo ?? '') || !NOMBRE_DEL_ENTORNO.test(entorno ?? '')) {
    throw new Error('Uso: node herramientas/desplegar/elegir-version.mjs <archivo del flujo, por ejemplo desplegar-talento-real.yml> <entorno donde se anota, por ejemplo talento-version>');
  }
  const repositorio = process.env.GITHUB_REPOSITORY;
  const aMano = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch';
  const eleccion = await elegirVersion({
    archivo,
    entorno,
    nombre: nombreDelFlujo(readFileSync(path.join(RAIZ, '.github', 'workflows', archivo), 'utf8')),
    repositorio,
    versionDelFlujo: process.env.GITHUB_WORKFLOW_SHA,
    aMano,
    pedir: crearPedir({ api: process.env.GITHUB_API_URL || 'https://api.github.com', token: process.env.GH_TOKEN }),
    git: crearGit(RAIZ),
    origen: `https://github.com/${repositorio}.git`,
  });
  anotarEleccion(eleccion);
  if (eleccion.recordatorio) console.log(`::warning::${eleccion.recordatorio}`);
  if (eleccion.version === null) {
    // Quien la lanzó a mano espera que se publique: si no, se lo dice en rojo.
    if (aMano) throw new Error(`No se publicó nada. ${eleccion.mensaje}`);
    console.log(`::notice::No se publica. ${eleccion.mensaje}`);
  } else console.log(eleccion.mensaje);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await principal(process.argv[2], process.argv[3]);
  } catch (error) {
    // GitHub muestra «::error::» en el resumen de la corrida; el detalle va abajo.
    console.log(`::error::${error.message.split('\n')[0]}`);
    console.error(`\n✘ ${error.message}\n`);
    process.exitCode = 1;
  }
}
