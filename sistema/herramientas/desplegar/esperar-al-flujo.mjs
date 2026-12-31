// Antes de publicar, el repartidor espera a que termine «Desplegar el servicio»
// de esta misma versión. Al unir, los dos flujos arrancan a la vez y, sin
// aprobaciones (arquitectura/propuestas/publicar-al-unir.md), nada fijaría cuál
// sale primero: las pantallas nuevas podrían llamar por unos minutos a algo que
// la función vieja todavía no tiene.
//
// - Si el servicio no corre para esta versión, este cambio no toca lo que
//   publica: sigue sin esperar. Las corridas de una misma unión las crea GitHub
//   juntas, antes de que empiece cualquiera de sus trabajos.
// - Si corre, espera a que termine. Sigue si publicó, o si quedó en gris: casi
//   siempre es que llegó un cambio más nuevo y su propia corrida publica también
//   lo de esta.
// - Si terminó de otra forma (falló, se pasó de tiempo), no publica: termina en
//   rojo y dice qué hacer.
//
// Con «--todas» (lo usa Talento con sus migraciones) no mira solo esta versión:
// espera a toda corrida del otro flujo en main que no haya terminado, y sigue
// solo si la más nueva terminó bien. Un cambio solo de código que llega justo
// después de uno con una migración no tiene migraciones propias, pero sus
// pantallas usan esa tabla. Y una migración cancelada no deja la base al día. Una
// corrida de una solicitud, o de la copia de otra persona, no cuenta: solo ensaya.
//
// Con «--en-verde» (lo usa Talento con «Cimientos del monorepo») mira solo la
// corrida que dejó la unión a main de esta versión, y sigue solo si terminó en
// verde: si falló, se canceló o se saltó, no publica. Una corrida de una
// solicitud con el mismo commit no cuenta: prueba otra mezcla y puede ser de otro
// repositorio. Si la de la unión todavía no aparece, la espera: los cimientos
// corren en cada unión a main. Pregunta cada minuto, no cada 20 segundos: espera
// más que las otras, y el cupo de pedidos del token es de todo el repositorio.
// El 22-dic-2026, Talento publicó #598 y #608 con main en rojo.
//
// Uso (dentro de sistema/, en la máquina de GitHub, sin secretos):
//   node herramientas/desplegar/esperar-al-flujo.mjs desplegar-servicio.yml
//   node herramientas/desplegar/esperar-al-flujo.mjs migraciones-talento.yml --todas
//   node herramientas/desplegar/esperar-al-flujo.mjs cimientos.yml --en-verde
//
// Lee GITHUB_SHA, GITHUB_REPOSITORY, GITHUB_WORKFLOW, GITHUB_API_URL y GH_TOKEN
// (el token de la corrida, que solo necesita leer las corridas: «actions: read»).

import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { nombreDelFlujo } from './sigue-vigente.mjs';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const NOMBRE_DEL_ARCHIVO = /^[a-z0-9-]+\.yml$/;
const VERSION = /^[0-9a-f]{40}$/;
const REPOSITORIO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/**
 * Cada cuánto se pregunta y hasta cuándo se espera. El límite es solo un
 * respaldo: el servicio tiene sus propios tiempos (15 minutos para revisar y 20
 * para publicar), y puede esperar en la fila de la base real a que termine una
 * corrida de las migraciones (15 y 15). Lo normal es que publique en menos de
 * quince minutos. Los cimientos tardan en main de 5 a 9 minutos un día
 * tranquilo, unos 20 con muchas uniones, y hasta 84 en una racha (21-dic-2026).
 * Esperar no cuesta: el repositorio es público. Con «en verde» se pregunta cada
 * minuto (cadaSEnVerde).
 */
export const ESPERA = Object.freeze({ cadaS: 20, cadaSEnVerde: 60, hastaMin: 90 });

/** Las corridas del otro flujo que terminaron sin que haga falta detener esta. Con «en verde», solo «success». */
const DEJAN_SEGUIR = new Set(['success', 'cancelled', 'skipped']);

/** Las opciones de la orden: una a la vez. */
const OPCIONES = ['--todas', '--en-verde'];

/**
 * Lo que dice cuando no publica, para que nadie tenga que adivinar qué hacer.
 * Con «en verde», «lectura» es que no se pudo leer GitHub: los cimientos no
 * fallaron, así que el qué hacer es otro.
 */
function noSePublico({ motivo, esteFlujo, otro, enVerde = false, lectura = false }) {
  if (enVerde) {
    const queHacer = lectura
      ? 'Qué hacer: si GitHub respondió 403 o 404, revise que el trabajo tenga el permiso «actions: read» y que el flujo exista; si fue GitHub o la red por un rato, vuelva a correr esta corrida.'
      : `Qué hacer: si a main llega un cambio más nuevo de lo que publica «${esteFlujo}», no haga nada: su propia corrida publica también esto. Si no, cuando «${otro}» termine en verde en main (si falló por algo pasajero, vuelva a correr esa revisión; si main está roto, arréglelo con otro cambio), lance una corrida nueva: Actions → ${esteFlujo} → Run workflow, rama main.`;
    return `${motivo} No se publicó «${esteFlujo}»: solo se publica una versión con «${otro}» en verde.\n${queHacer}`;
  }
  return `${motivo} No se publicó «${esteFlujo}»: las pantallas nuevas llamarían a una función que todavía no está publicada.\n`
    + `Qué hacer: cuando «${otro}» publique (vuelva a correr la corrida que falló, o la de un cambio más nuevo), lance esta: Actions → ${esteFlujo} → Run workflow, rama main.`;
}

const descripcion = (c) => `«${c.name}» #${c.run_number}`;

/**
 * Espera a que termine la corrida más nueva del otro flujo para esta versión.
 * Devuelve { sigue: true, mensaje } o lanza un error que dice por qué no se
 * publicó. Recibe GitHub y el reloj de afuera, para poder probarlo sin ellos.
 */
export async function esperarAlFlujo({ archivo, otroFlujo = archivo, version, repositorio, esteFlujo, pedir, todas = false, enVerde = false, reloj = Date.now, dormir = esperar, avisar = console.log }) {
  if (todas && enVerde) throw new Error('«--todas» y «--en-verde» no van juntas: una mira las corridas de toda main y la otra, solo las de esta versión.');
  if (!NOMBRE_DEL_ARCHIVO.test(archivo ?? '')) throw new Error(`«${archivo}» no tiene la forma del archivo de un flujo (por ejemplo desplegar-servicio.yml).`);
  if (!VERSION.test(version ?? '')) throw new Error('La versión de esta corrida (GITHUB_SHA) no tiene la forma de una versión de git.');
  if (!REPOSITORIO.test(repositorio ?? '')) throw new Error('Falta GITHUB_REPOSITORY (dueño/repositorio). Lo pone GitHub Actions.');

  const filtro = todas ? 'branch=main&per_page=100' : enVerde ? `head_sha=${version}&event=push&branch=main&per_page=10` : `head_sha=${version}&per_page=10`;
  const ruta = `/repos/${repositorio}/actions/workflows/${archivo}/runs?${filtro}`;
  const limite = reloj() + ESPERA.hastaMin * 60_000;
  const cadaMs = (enVerde ? ESPERA.cadaSEnVerde : ESPERA.cadaS) * 1000;
  let ultimoAviso = '';
  let ultimoError = null;
  // Con «en verde»: si en la última lectura todavía no había corrida.
  let sinCorrida = false;

  for (;;) {
    let corridas = null;
    try {
      corridas = (await pedir(ruta)).workflow_runs;
      if (!Array.isArray(corridas)) throw new Error('GitHub no devolvió la lista de corridas.');
      ultimoError = null;
    } catch (error) {
      // Lo que no se arregla esperando (un permiso que falta, un flujo que no
      // existe) se dice ya. Lo demás es GitHub o la red por un rato: se vuelve a
      // preguntar hasta el límite.
      if (error.definitivo) throw new Error(noSePublico({ motivo: `No se pudo leer en GitHub las corridas de «${otroFlujo}» (${error.message}).`, esteFlujo, otro: otroFlujo, enVerde, lectura: true }), { cause: error });
      ultimoError = error;
      corridas = null;
    }

    // Con «en verde», también aquí: si GitHub no aplicara el filtro (un nombre
    // mal escrito lo ignora sin avisar), una corrida de una solicitud con el
    // mismo commit taparía la de la unión.
    if (corridas && enVerde) corridas = corridas.filter((c) => c.event === 'push' && c.head_branch === 'main');

    // Con «todas», lo mismo: la rama de la copia de otra persona también puede
    // llamarse main. Su ensayo no toca la base real: ni tapa una migración que
    // falló ni frena la publicación.
    if (corridas && todas && corridas.length > 0) {
      corridas = corridas.filter((c) => c.event !== 'pull_request' && c.head_branch === 'main' && c.head_repository?.full_name?.toLowerCase() === repositorio.toLowerCase());
      if (corridas.length === 0) throw new Error(noSePublico({ motivo: `De las últimas corridas de «${otroFlujo}», ninguna es de una unión a main: no se sabe si la base está al día.`, esteFlujo, otro: otroFlujo }));
    }

    if (corridas && todas) {
      const pendiente = corridas.filter((c) => c.status !== 'completed').sort((a, b) => a.run_number - b.run_number)[0];
      if (!pendiente) {
        if (corridas.length === 0) return { sigue: true, mensaje: `«${otroFlujo}» no corrió en main todavía. Sigue sin esperar.` };
        const ultima = corridas.reduce((a, b) => (b.run_number > a.run_number ? b : a));
        if (ultima.conclusion === 'success') return { sigue: true, mensaje: `${descripcion(ultima)} es la última de main y terminó bien. Sigue.` };
        throw new Error(noSePublico({ motivo: `${descripcion(ultima)}, la última de main, terminó en «${ultima.conclusion}» (${ultima.html_url}): la base puede no estar al día.`, esteFlujo, otro: ultima.name }));
      }
      corridas = [pendiente];
    }

    if (corridas && corridas.length === 0) {
      if (!enVerde) return { sigue: true, mensaje: `«${otroFlujo}» no corre para esta versión: este cambio no toca lo que publica. Sigue sin esperar.` };
      // Los cimientos corren en cada unión a main: si su corrida no aparece
      // todavía, se espera. Sin ella no se sabe si esta versión está en verde.
      sinCorrida = true;
      const aviso = `Esperando a que «${otroFlujo}» corra para esta versión (${version.slice(0, 7)}).`;
      if (aviso !== ultimoAviso) avisar(aviso);
      ultimoAviso = aviso;
    } else if (corridas) {
      sinCorrida = false;
      // La corrida más nueva: si se lanzó de nuevo a mano, esa es la que cuenta.
      const corrida = corridas.reduce((a, b) => (b.run_number > a.run_number ? b : a));
      if (corrida.status === 'completed') {
        if (corrida.conclusion === 'success') {
          return { sigue: true, mensaje: enVerde ? `${descripcion(corrida)} terminó en verde en esta versión. Sigue.` : `${descripcion(corrida)} ya publicó esta versión. Sigue.` };
        }
        if (!enVerde && DEJAN_SEGUIR.has(corrida.conclusion)) {
          return { sigue: true, mensaje: `${descripcion(corrida)} terminó en «${corrida.conclusion}» (en gris): casi siempre es que llegó un cambio más nuevo, y su propia corrida publica también lo de esta. Sigue.` };
        }
        const enEsta = enVerde ? ' en esta misma versión' : '';
        throw new Error(noSePublico({ motivo: `${descripcion(corrida)} terminó en «${corrida.conclusion}»${enEsta} (${corrida.html_url}).`, esteFlujo, otro: corrida.name, enVerde }));
      }
      const aviso = `Esperando a ${descripcion(corrida)} (${corrida.status}): ${corrida.html_url}`;
      if (aviso !== ultimoAviso) avisar(aviso);
      ultimoAviso = aviso;
    }

    if (reloj() >= limite) {
      if (ultimoError) {
        throw new Error(noSePublico({ motivo: `No se pudo leer en GitHub las corridas de «${otroFlujo}» durante ${ESPERA.hastaMin} minutos (${ultimoError.message}).`, esteFlujo, otro: otroFlujo, enVerde, lectura: true }));
      }
      const motivo = sinCorrida ? `«${otroFlujo}» no corrió para esta versión en ${ESPERA.hastaMin} minutos.` : `«${otroFlujo}» no terminó en ${ESPERA.hastaMin} minutos.`;
      throw new Error(noSePublico({ motivo, esteFlujo, otro: otroFlujo, enVerde }));
    }
    await dormir(cadaMs);
  }
}

/** Pide a la interfaz de GitHub con el token de la corrida. Solo lee. */
export function crearPedir({ api, token, traer = fetch }) {
  return async (ruta) => {
    const respuesta = await traer(`${api}${ruta}`, {
      headers: {
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
    });
    if (respuesta.ok) return respuesta.json();
    // Pasajero: GitHub caído (5xx) o el cupo de pedidos agotado (429, o 403 con
    // el cupo en cero o con «retry-after»). Cualquier otro 4xx es definitivo: un
    // 403 con cupo es que al trabajo le falta «actions: read».
    const { status, headers } = respuesta;
    const pasajero = status >= 500 || status === 429
      || (status === 403 && (headers.get('x-ratelimit-remaining') === '0' || headers.has('retry-after')));
    const aviso = status === 403 && !pasajero ? ': ¿tiene el trabajo el permiso «actions: read»?' : '';
    throw Object.assign(new Error(`GitHub respondió ${status}${aviso}`), { definitivo: !pasajero });
  };
}

async function principal(archivo, opcion) {
  if (opcion !== undefined && !OPCIONES.includes(opcion)) throw new Error(`No se entiende «${opcion}». Las opciones son ${OPCIONES.join(' y ')}.`);
  if (!NOMBRE_DEL_ARCHIVO.test(archivo ?? '')) throw new Error(`Uso: node herramientas/desplegar/esperar-al-flujo.mjs <archivo del flujo, por ejemplo desplegar-servicio.yml> [${OPCIONES.join(' | ')}]`);
  // Que el otro flujo exista en el repositorio: un nombre mal escrito no encontraría
  // corridas y seguiría sin esperar.
  const otro = nombreDelFlujo(readFileSync(path.join(RAIZ, '.github', 'workflows', archivo), 'utf8'));
  const { mensaje } = await esperarAlFlujo({
    archivo,
    otroFlujo: otro,
    version: process.env.GITHUB_SHA,
    repositorio: process.env.GITHUB_REPOSITORY,
    esteFlujo: process.env.GITHUB_WORKFLOW || 'este flujo',
    todas: opcion === '--todas',
    enVerde: opcion === '--en-verde',
    pedir: crearPedir({ api: process.env.GITHUB_API_URL || 'https://api.github.com', token: process.env.GH_TOKEN }),
  });
  console.log(mensaje);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${mensaje}\n`);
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
