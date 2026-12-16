// La red de pantallas de Talento.
//
// La maqueta anterior (prototipos/talento, que se publicó en talento.coddvisor.com
// hasta la ronda R9) se va a rehacer con el diseño de la maqueta nueva
// (prototipos/talento-rediseno),
// decidido el 7-dic-2026. Se cambia cómo se ve cada pantalla, no lo que hace.
// Esta prueba es la red para eso: abre Talento en un Chrome de verdad, del ancho
// de un celular, entra con cada cuenta de ejemplo y recorre sus pantallas, y en
// cada una anota lo que la persona puede hacer: sus botones (data-accion), sus
// formularios (data-form) y adónde la lleva (los enlaces #/...). La lista queda
// en pantallas-de-talento.json.
//
// Falla, y dice dónde, si:
// - una pantalla ofrece algo distinto de lo anotado: perdió un botón, un
//   formulario o un enlace, ganó uno, o ahora lleva a otra ruta;
// - la página lanza un error o no encuentra un archivo (un logo, una letra);
// - una ruta de app.js no se abre en ninguna pantalla de la red;
// - una pantalla queda en blanco;
// - un id se repite en los datos de ejemplo (dos avisos «a13», por ejemplo);
// - algo se sale del ancho de un celular de 360 px.
//
// Si un cambio quita o agrega algo a propósito, se vuelve a anotar la lista y la
// diferencia queda a la vista en la solicitud de revisión:
//   ANOTAR=1 node --test herramientas/pantallas-de-talento.test.mjs
//
// Cómo recorre: cambia de cuenta con el «Ver como» del modo de prueba
// ([data-cambio="ver-como"]) y siembra los casos de primer día con su lista
// ([data-cambio="caso-primer-dia"]), como lo haría una persona. Lee el estado de
// window.TalentoAlmacen solo para saber qué avisos y postulaciones hay. El reloj
// queda fijo en FECHA_FIJA y la hora en Lima, para que cada corrida vea los mismos
// días. Lo que se abre en un diálogo todavía no se anota.
//
// Al final recorre cerrar un aviso (R8, RF-TAL-23) tocando como la persona:
// cerrar para corregir y publicar la corrección, Esta vez no a quien tiene
// entrevista, cerrar porque terminó, publicar otra vez, postular de nuevo y
// mover el reloj un día. Ahí sí lee el almacén, para comprobar lo que pasó.
//
// Corre con Chrome (navegador-de-prueba.mjs): sin Chrome, falla y dice cómo seguir.

import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from './navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const LISTA = new URL('./pantallas-de-talento.json', import.meta.url);
const ANOTAR = process.env.ANOTAR === '1';

const FECHA_FIJA = '2026-12-07T15:00:00.000Z';
const ANCHO = 360;
const ALTO = 780;

// Las pantallas sin parte variable. Las que llevan un id (un aviso, una
// postulación) salen del estado de ejemplo, en pasosDeLaCuenta.
const RUTAS_FIJAS = [
  '/',
  '/sitio',
  '/entrar/postulante',
  '/entrar/empresa',
  '/avisos',
  '/novedades',
  '/mi-camino',
  '/perfil',
  '/mis-postulaciones',
  '/guardados',
  '/configuracion',
  '/empresa',
  '/empresa/avisos',
  '/empresa/postulantes',
  '/empresa/datos',
  '/empresa/pagos',
  '/empresa/equipo',
  '/empresa/publicar',
  '/empresa/planes',
  // El panel del equipo de Coddvisor (10-dic-2026). Quien no es del equipo ve que es solo para el equipo.
  '/equipo',
  '/equipo/negocios',
  '/equipo/cola',
  '/equipo/quienes',
];

// Las rutas que son un atajo: no tienen pantalla propia y llevan a otra. «Postulantes», en la barra
// del negocio, abre el tablero del aviso con más gente esperando (o Mis avisos, si no tiene ninguno).
// La red las abre como a las demás y comprueba que lleguen adonde prometen.
const ATAJOS = {
  '/empresa/postulantes': /^\/empresa\/(aviso\/[^/]+|avisos)$/,
};

/** Corre en la página antes que Talento: el reloj queda fijo. */
const RELOJ_FIJO = `(() => {
  const fijo = Date.parse(${JSON.stringify(FECHA_FIJA)});
  const Original = Date;
  class Reloj extends Original {
    constructor(...partes) { if (partes.length === 0) super(fijo); else super(...partes); }
    static now() { return fijo; }
  }
  globalThis.Date = Reloj;
})();`;

// ---------- Lo que corre dentro de la página ----------

/** Espera a que Talento termine de arrancar (carga los CV de ejemplo antes de dibujar). */
function esperarArranque() {
  return new Promise((listo) => {
    const mirar = () => (window.TalentoAlmacen?.estado && document.querySelector('#app')?.childElementCount ? listo(undefined) : setTimeout(mirar, 20));
    mirar();
  });
}

/** Lo que hay en el estado de ejemplo: cuentas, avisos, postulaciones y casos de primer día. */
function leerEjemplo() {
  const A = window.TalentoAlmacen;
  const E = A.estado;
  const opciones = (cambio) => [...document.querySelectorAll(`[data-cambio="${cambio}"] option`)].map((o) => o.value);
  return {
    cuentas: opciones('ver-como').map((id) => ({
      id,
      empresaId: id ? (A.empresaDeCuenta(id)?.id ?? null) : null,
      postulanteId: id ? (A.postulanteDeCuenta(id)?.id ?? null) : null,
    })),
    avisos: E.avisos.map((a) => ({ id: a.id, empresaId: a.empresaId, estado: a.estado })),
    postulaciones: E.postulaciones.map((p) => ({ id: p.id, avisoId: p.avisoId, postulanteId: p.postulanteId, etapa: p.etapa })),
    casos: opciones('caso-primer-dia').filter(Boolean),
    // En cada lista del estado (avisos, postulaciones, negocios...), los ids que aparecen más de una vez.
    repetidos: Object.entries(E).flatMap(([lista, filas]) => {
      if (!Array.isArray(filas)) return [];
      const ids = filas.map((f) => f?.id).filter((id) => id != null);
      return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))].map((id) => `${lista}: «${id}»`);
    }),
  };
}

/** Elige una opción de una lista del modo de prueba, como lo haría la persona, y espera a que la pantalla quede quieta. */
async function elegir(cambio, valor) {
  const lista = document.querySelector(`[data-cambio="${cambio}"]`);
  if (!lista) throw new Error(`No está la lista [data-cambio="${cambio}"] del modo de prueba.`);
  lista.value = valor;
  lista.dispatchEvent(new Event('change', { bubbles: true }));
  for (;;) {
    const antes = location.hash;
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    if (location.hash === antes) return;
  }
}

/** Abre una ruta, espera a que se asiente (una ruta puede llevar a otra) y anota lo que ofrece. */
async function visitar(ruta, conMarco) {
  const destino = `#${ruta}`;
  if (location.hash === destino) {
    dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    const cambio = new Promise((r) => addEventListener('hashchange', r, { once: true }));
    location.hash = destino;
    await cambio;
  }
  for (;;) {
    const antes = location.hash;
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    if (location.hash === antes) break;
  }

  const app = document.getElementById('app');
  const marco = 'header.cabecera, footer.pie, nav.pp-barra';
  // Una ruta con id se anota como patrón: importa que se pueda llegar a un aviso, no a cuál.
  const patron = (href) =>
    href
      .replace(/^#\/(aviso|postular|postulacion|empresa\/aviso|empresa\/postulante)\/[\w-]+/, '#/$1/:id')
      .replace(/\?(.*)$/, (_, consulta) => `?${consulta.split('&').map((par) => par.split('=')[0]).sort().join('&')}`);
  const anotar = (dentro) => {
    const unicos = (selector, leer) => [...new Set([...dentro.querySelectorAll(selector)].map(leer).filter(Boolean))].sort();
    return {
      acciones: unicos('[data-accion]', (n) => n.getAttribute('data-accion')),
      formularios: unicos('form[data-form]', (n) => n.getAttribute('data-form')),
      enlaces: unicos('a[href^="#"]', (n) => patron(n.getAttribute('href'))),
    };
  };

  const pantalla = app.cloneNode(true);
  for (const n of pantalla.querySelectorAll(marco)) n.remove();
  const marcoDeLaPagina = document.createElement('div');
  for (const n of app.querySelectorAll(marco)) marcoDeLaPagina.append(n.cloneNode(true));

  // Lo que se sale del ancho. La página recorta lo que sobra (overflow-x: clip), así que no
  // basta con medirla: se mira cada elemento. Cuenta el que tiene texto o se toca y queda
  // fuera de la pantalla; no cuenta lo que va dentro de una fila que se desliza
  // (overflow-x: auto) ni un adorno sin texto. Se nombra el más profundo de cada rama.
  const ancho = document.documentElement.clientWidth;
  const fuera = (n) => {
    const r = n.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && (r.right > ancho + 1 || r.left < -1);
  };
  const seDesliza = (n) => {
    for (let a = n.parentElement; a && a !== app; a = a.parentElement) {
      const o = getComputedStyle(a).overflowX;
      if (o === 'auto' || o === 'scroll') return true;
    }
    return false;
  };
  const importa = (n) => !n.closest('[aria-hidden="true"]') && (n.textContent.trim() !== '' || n.matches('a, button, input, select, textarea, img'));
  const salidos = new Set([...app.querySelectorAll('*')].filter((n) => fuera(n) && importa(n) && !seDesliza(n)));
  const sobran = [...salidos]
    .filter((n) => ![...n.children].some((h) => salidos.has(h)))
    .slice(0, 5)
    .map((n) => {
      // El elemento con sus clases; si no tiene, el más cercano que sí, para saber dónde buscarlo.
      const describir = (e) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}`;
      const conClase = n.closest('[class]');
      const r = n.getBoundingClientRect();
      return `${conClase && conClase !== n && app.contains(conClase) ? `${describir(conClase)} ` : ''}${describir(n)} (de ${Math.round(r.left)} a ${Math.round(r.right)} px)`;
    });

  return {
    llega: location.hash.slice(1),
    encontrada: !app.textContent.includes('No encontramos esa página'),
    enBlanco: app.textContent.trim() === '',
    sobran,
    huella: anotar(pantalla),
    marco: conMarco ? anotar(marcoDeLaPagina) : null,
  };
}

/** Espera a que la ruta deje de cambiar: una acción puede llevar a otra pantalla. */
async function quieta() {
  for (;;) {
    const antes = location.hash;
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    if (location.hash === antes) return location.hash.slice(1);
  }
}

/** Toca un botón como la persona y devuelve la ruta en que queda. */
async function tocar(selector) {
  const el = document.querySelector(selector);
  if (!el) throw new Error(`No está ${selector} en ${location.hash}.`);
  el.click();
  for (;;) {
    const antes = location.hash;
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    if (location.hash === antes) return location.hash.slice(1);
  }
}

/** Marca una opción (un motivo) como la persona: el cambio le llega a la pantalla. */
function marcar(selector) {
  const el = document.querySelector(selector);
  if (!el) throw new Error(`No está ${selector} en ${location.hash}.`);
  el.checked = true;
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Envía un formulario como si se tocara su botón; antes responde con la primera opción cada pregunta sin responder. */
async function enviar(selector) {
  const f = document.querySelector(selector);
  if (!f) throw new Error(`No está ${selector} en ${location.hash}.`);
  const grupos = new Set([...f.querySelectorAll('input[type="radio"]')].map((i) => i.name));
  for (const n of grupos) if (!f.querySelector(`input[name="${n}"]:checked`)) f.querySelector(`input[name="${n}"]`).checked = true;
  f.requestSubmit();
  for (;;) {
    const antes = location.hash;
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    if (location.hash === antes) return location.hash.slice(1);
  }
}

/**
 * Lo que las visitas de R8 comprueban: los avisos que tocan, lo que lee cada postulación de «Ayudante de panadería»
 * (a1), los mensajes que les llegaron, la de Carlos en el aviso que vence (qc5) y los cupos.
 */
function leerR8() {
  const A = window.TalentoAlmacen;
  const E = A.estado;
  const deA1 = E.postulaciones.filter((p) => p.avisoId === 'a1');
  const aviso = (id) => {
    const a = A.aviso(id);
    return { estado: a.estado, vence: a.vence, publicado: a.publicado, opciones: A.opcionesDe(a).map((o) => o.id) };
  };
  return {
    avisos: { a1: aviso('a1'), a25: aviso('a25') },
    lecturas: Object.fromEntries(deA1.map((p) => [p.id, A.lecturaDe(p)])),
    citaQ2: A.postulacion('q2').entrevista?.situacion ?? null,
    mensajesA1: E.mensajes.filter((m) => deA1.some((p) => p.id === m.postulacionId)).length,
    qc5: A.lecturaDe(A.postulacion('qc5')),
    mensajesQc5: A.mensajesDe('qc5').length,
    usadas: { e1: A.cupoDelMes('e1').usadas, e4: A.cupoDelMes('e4').usadas },
    cupoCarlos: A.cuposDe('p-demo').usados,
    carlosEnA25: E.postulaciones.filter((p) => p.postulanteId === 'p-demo' && p.avisoId === 'a25').map((p) => A.lecturaDe(p)),
  };
}

// ---------- El recorrido ----------

/** Las rutas de cada cuenta: las fijas y las que llevan un id que esa cuenta puede usar. */
function pasosDeLaCuenta(cuenta, ejemplo) {
  const ids = (lista) => [...new Set(lista.map((x) => x.id))];
  const propios = ejemplo.avisos.filter((a) => a.empresaId === cuenta.empresaId);
  const susPostulaciones = ejemplo.postulaciones.filter((p) => p.postulanteId === cuenta.postulanteId);
  const aSusAvisos = ejemplo.postulaciones.filter((p) => propios.some((a) => a.id === p.avisoId));
  // De lo que llega a sus avisos, una postulación por etapa: cada etapa muestra otras acciones.
  const unaPorEtapa = [...new Map(aSusAvisos.map((p) => [p.etapa, p])).values()];
  const primerAviso = ejemplo.avisos[0].id;
  const primeraPostulacion = ejemplo.postulaciones[0].id;
  return [
    ...RUTAS_FIJAS,
    ...(cuenta.empresaId ? ids(propios) : ids(ejemplo.avisos)).map((id) => `/aviso/${id}`),
    ...(cuenta.postulanteId ? ids(ejemplo.avisos.filter((a) => a.estado === 'activo')) : [primerAviso]).map((id) => `/postular/${id}`),
    ...(cuenta.postulanteId ? ids(susPostulaciones) : [primeraPostulacion]).map((id) => `/postulacion/${id}`),
    ...(cuenta.empresaId ? ids(propios) : [primerAviso]).map((id) => `/empresa/aviso/${id}`),
    ...(cuenta.empresaId ? unaPorEtapa.map((p) => p.id) : [primeraPostulacion]).map((id) => `/empresa/postulante/${id}`),
  ];
}

const nombre = (cuentaId) => cuentaId || 'sin-cuenta';

/** @type {{ clave: string, ruta: string, llega: string, encontrada: boolean, enBlanco: boolean, sobran: string[], problemas: string[] }[]} */
const pasos = [];
/** @type {Record<string, { llega?: string, acciones: string[], formularios: string[], enlaces: string[] }>} */
const huellas = {};
/** @type {string[]} */
const alAbrir = [];
/** @type {string[]} */
let repetidos = [];
/** Lo que se leyó del almacén en cada momento de las visitas de R8. */
const r8 = {};
let pagina;
let servidor;

describe('la red de pantallas de Talento', () => {
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    pagina = await abrirChrome({ ancho: ANCHO, alto: ALTO, antes: RELOJ_FIJO, zona: 'America/Lima' });
    await pagina.ir(`${servidor.origen}/prototipos/talento/index.html`);
    await pagina.evaluar(esperarArranque);
    alAbrir.push(...pagina.problemas.splice(0));

    const recorrer = async (cuentaId, rutas, { prefijo = '', conMarco = true } = {}) => {
      await pagina.evaluar(elegir, 'ver-como', cuentaId);
      for (const [i, ruta] of rutas.entries()) {
        const clave = `${prefijo}${nombre(cuentaId)} ${ruta}`;
        const r = await pagina.evaluar(visitar, ruta, conMarco && i === 0).catch((error) => {
          throw new Error(`${clave}: ${error.message}`);
        });
        if (r.marco) huellas[`marco ${nombre(cuentaId)}`] = r.marco;
        // «llega» solo se anota cuando la pantalla no es la pedida: otra ruta, o ninguna.
        const llega = !r.encontrada ? 'No encontramos esa página' : r.llega !== ruta ? r.llega : undefined;
        huellas[clave] = { ...(llega ? { llega } : {}), ...r.huella };
        pasos.push({ clave, ruta, llega: r.llega, encontrada: r.encontrada, enBlanco: r.enBlanco, sobran: r.sobran, problemas: pagina.problemas.splice(0) });
      }
    };

    const ejemplo = await pagina.evaluar(leerEjemplo);
    repetidos = ejemplo.repetidos;
    for (const cuenta of ejemplo.cuentas) await recorrer(cuenta.id, pasosDeLaCuenta(cuenta, ejemplo));

    // Los casos de primer día: cada uno siembra el estado de nuevo (y abre la cuenta del
    // reemplazo) y se mira desde los dos lados: quien empieza y el negocio que lo recibe.
    for (const caso of ejemplo.casos) {
      await pagina.evaluar(elegir, 'caso-primer-dia', caso);
      const { cuentas } = await pagina.evaluar(leerEjemplo);
      const persona = cuentas.find((c) => c.postulanteId === 'p-demo');
      const negocio = cuentas.find((c) => c.empresaId === 'e1');
      const reemplazo = cuentas.find((c) => c.postulanteId === 'p-diego');
      const comoCaso = { prefijo: `caso ${caso}, `, conMarco: false };
      await recorrer(persona.id, [`/postulacion/${caso}`], comoCaso);
      await recorrer(negocio.id, [`/empresa/postulante/${caso}`], comoCaso);
      if (reemplazo) await recorrer(reemplazo.id, ['/mis-postulaciones', '/postulacion/q6'], comoCaso);
    }

    // R8, cerrar un aviso (RF-TAL-23, RF-TAL-12, RF-TAL-08). Empieza de cero y toca como la persona.
    await pagina.evaluar(tocar, '[data-accion="reiniciar"]');
    const enR8 = (momento, cuentaId, rutas) => recorrer(cuentaId, rutas, { prefijo: `r8 ${momento}, `, conMarco: false });
    r8.inicio = await pagina.evaluar(leerR8);
    // Rosa cierra «Ayudante de panadería» para corregirlo: nadie recibe nada y queda en la página de corregir.
    await enR8('cerrar', 'c-emp', ['/empresa/avisos']);
    await pagina.evaluar(tocar, '[data-accion="cerrar-aviso"][data-aviso="a1"]');
    await pagina.evaluar(marcar, 'input[name="motivo-cierre"][value="corregir"]');
    r8.rutaAlCorregir = await pagina.evaluar(tocar, '#cierre-si');
    r8.corrigiendo = await pagina.evaluar(leerR8);
    // Publica la corrección: no gasta y conserva sus fechas.
    await enR8('corregir', 'c-emp', ['/empresa/publicar', '/empresa/avisos', '/empresa/aviso/a1']);
    await pagina.evaluar(visitar, '/empresa/publicar', false);
    for (const paso of ['paso1', 'paso2', 'paso3']) await pagina.evaluar(enviar, `form[data-form="${paso}"]`);
    r8.corregido = await pagina.evaluar(leerR8);
    // Esta vez no a Ana, que tiene una entrevista aceptada: la entrevista se cancela como si la cancelara el negocio.
    await enR8('esta vez no', 'c-emp', ['/empresa/postulante/q2']);
    await pagina.evaluar(tocar, '[data-accion="gesto"][data-gesto="descartado"][data-pid="q2"]');
    await pagina.evaluar(enviar, '#dialogo form[data-form="descarte"]');
    r8.estaVezNo = await pagina.evaluar(leerR8);
    // Rosa lo cierra porque ya terminó: solo quien sigue sin respuesta lo lee cerrado.
    await pagina.evaluar(visitar, '/empresa/avisos', false);
    await pagina.evaluar(tocar, '[data-accion="cerrar-aviso"][data-aviso="a1"]');
    await pagina.evaluar(tocar, '#cierre-si');
    r8.cerrado = await pagina.evaluar(leerR8);
    await enR8('cerrado', 'c-emp', ['/empresa/avisos', '/empresa/aviso/a1']);
    // El minimarket publica otra vez el reparto que había cerrado, y Carlos postula de nuevo.
    await enR8('publicar otra vez', 'c-emp4', ['/empresa/avisos']);
    await pagina.evaluar(tocar, 'input[name="filtro-av"][value="todos"]');
    await pagina.evaluar(tocar, '[data-accion="volver-a-publicar"][data-aviso="a25"]');
    await pagina.evaluar(tocar, '[data-accion="volver-a-publicar-si"]');
    r8.otraVez = await pagina.evaluar(leerR8);
    await enR8('postular otra vez', 'c-post', ['/postulacion/qe4', '/aviso/a25', '/postular/a25']);
    r8.rutaAlPostular = await pagina.evaluar(enviar, 'form[data-form="postular"]');
    r8.postulo = await pagina.evaluar(leerR8);
    // Pasa un día: el aviso de cajero vence y lo de Carlos ahí se lee terminado, sin que nada lo mueva.
    await pagina.evaluar(tocar, '[data-accion="avanzar"][data-dias="1"]');
    r8.unDiaDespues = await pagina.evaluar(leerR8);
    await enR8('un día después', 'c-post', ['/postulacion/qc5', '/mis-postulaciones']);

    if (ANOTAR) writeFileSync(LISTA, escribirLista(huellas));
  });

  after(async () => {
    await pagina?.cerrar();
    await servidor?.cerrar();
  });

  test('ninguna pantalla lanza un error ni deja de encontrar un archivo', () => {
    assert.deepEqual(agrupar([['al abrir', alAbrir], ...pasos.map((p) => [p.clave, p.problemas])]), []);
  });

  test('cada ruta de app.js se abre en al menos una pantalla de la red', () => {
    const app = readFileSync(new URL('../../prototipos/talento/app.js', import.meta.url), 'utf8');
    const tabla = app.slice(app.indexOf('var rutas = ['), app.indexOf('];', app.indexOf('var rutas = [')));
    const rutas = [...tabla.matchAll(/\[\/(\^.*?\$)\/, (\w+)\]/g)].map(([, fuente, vista]) => ({ patron: new RegExp(fuente), vista }));
    assert.ok(rutas.length >= RUTAS_FIJAS.length, 'no se pudo leer la tabla de rutas de app.js');
    const llegaBien = (p) => p.llega === p.ruta || Boolean(ATAJOS[p.ruta]?.test(p.llega));
    const abiertas = pasos.filter((p) => p.encontrada && llegaBien(p)).map((p) => p.ruta);
    const sinAbrir = rutas.filter((r) => !abiertas.some((a) => r.patron.test(a))).map((r) => `${r.patron.source} (${r.vista})`);
    assert.deepEqual(sinAbrir, []);
  });

  test('ningún id se repite en los datos de ejemplo', () => {
    // Dos avisos con el mismo id hacen que uno no se pueda abrir: pasó con «a13» hasta el 7-dic-2026.
    assert.deepEqual(repetidos, []);
  });

  test('ninguna pantalla queda en blanco', () => {
    assert.deepEqual(pasos.filter((p) => p.enBlanco).map((p) => p.clave), []);
  });

  test(`nada se sale del ancho de un celular de ${ANCHO} px`, () => {
    assert.deepEqual(agrupar(pasos.map((p) => [p.clave, p.sobran.length ? [p.sobran.join(', ')] : []])), []);
  });

  test('R8: cerrar para corregir no le avisa a nadie y la corrección no gasta (RF-TAL-23)', () => {
    assert.equal(r8.rutaAlCorregir, '/empresa/publicar');
    assert.equal(r8.corrigiendo.avisos.a1.estado, 'corrigiendo');
    assert.equal(r8.corrigiendo.mensajesA1, r8.inicio.mensajesA1, 'cerrar para corregir no manda mensajes');
    assert.equal(r8.corregido.avisos.a1.estado, 'activo');
    assert.equal(r8.corregido.usadas.e1, r8.inicio.usadas.e1, 'la corrección no gasta una publicación');
    assert.equal(r8.corregido.avisos.a1.vence, r8.inicio.avisos.a1.vence, 'sigue venciendo el mismo día');
    assert.equal(r8.corregido.avisos.a1.publicado, r8.inicio.avisos.a1.publicado);
    assert.deepEqual(r8.corregido.avisos.a1.opciones, r8.inicio.avisos.a1.opciones, 'cada opción conserva su id');
  });

  test('R8: Esta vez no a quien tiene entrevista la cancela como el negocio (RF-TAL-12)', () => {
    assert.equal(r8.corregido.citaQ2, 'aceptada');
    assert.equal(r8.estaVezNo.lecturas.q2, 'descartado');
    assert.equal(r8.estaVezNo.citaQ2, 'cancelada_negocio');
  });

  test('R8: cerrar porque terminó avisa solo a quien sigue sin respuesta (RF-TAL-23)', () => {
    const antes = r8.estaVezNo.lecturas;
    const esperaban = Object.keys(antes).filter((id) => antes[id] === 'nueva');
    assert.ok(esperaban.length > 0, 'el aviso tenía gente sin respuesta');
    assert.equal(r8.cerrado.avisos.a1.estado, 'cerrado');
    for (const id of Object.keys(antes)) assert.equal(r8.cerrado.lecturas[id], antes[id] === 'nueva' ? 'cerrada' : antes[id], id);
    assert.equal(r8.cerrado.mensajesA1 - r8.estaVezNo.mensajesA1, esperaban.length, 'un mensaje por persona que esperaba');
  });

  test('R8: publicar otra vez gasta una publicación y la persona postula de nuevo (RF-TAL-23, RF-TAL-08)', () => {
    assert.equal(r8.otraVez.avisos.a25.estado, 'activo');
    assert.equal(r8.otraVez.usadas.e4, r8.cerrado.usadas.e4 + 1);
    assert.deepEqual(r8.otraVez.carlosEnA25, ['cerrada']);
    assert.match(r8.rutaAlPostular, /^\/postulacion\//);
    assert.deepEqual(r8.postulo.carlosEnA25, ['cerrada', 'nueva'], 'lo de antes queda en su historia');
  });

  test('R8: con el reloj movido, lo que esperaba en un aviso vencido se lee terminado y libera el cupo (RF-TAL-23)', () => {
    assert.equal(r8.postulo.qc5, 'nueva');
    assert.equal(r8.unDiaDespues.qc5, 'aviso_vencido');
    assert.equal(r8.unDiaDespues.cupoCarlos, r8.postulo.cupoCarlos - 1);
    assert.equal(r8.unDiaDespues.mensajesQc5, r8.postulo.mensajesQc5, 'nada corre: a Carlos no le llega un mensaje');
  });

  test('cada pantalla ofrece lo mismo que dice la lista', () => {
    if (ANOTAR) return;
    const anotada = JSON.parse(readFileSync(LISTA, 'utf8'));
    const diferencias = [];
    for (const clave of new Set([...Object.keys(anotada), ...Object.keys(huellas)])) {
      const antes = anotada[clave];
      const ahora = huellas[clave];
      if (!ahora) diferencias.push(`${clave}: la red ya no llega a esta pantalla`);
      else if (!antes) diferencias.push(`${clave}: pantalla nueva, no está en la lista`);
      else {
        if ((antes.llega ?? null) !== (ahora.llega ?? null)) diferencias.push(`${clave}: antes llevaba a ${antes.llega ?? 'la misma ruta'}, ahora a ${ahora.llega ?? 'la misma ruta'}`);
        for (const [campo, uno, varios] of [
          ['acciones', 'el botón', 'los botones'],
          ['formularios', 'el formulario', 'los formularios'],
          ['enlaces', 'el enlace a', 'los enlaces a'],
        ]) {
          const lista = (xs) => `${xs.length === 1 ? uno : varios} ${xs.map((x) => `«${x}»`).join(', ')}`;
          const quito = antes[campo].filter((x) => !ahora[campo].includes(x));
          const agrego = ahora[campo].filter((x) => !antes[campo].includes(x));
          if (quito.length) diferencias.push(`${clave}: ya no tiene ${lista(quito)}`);
          if (agrego.length) diferencias.push(`${clave}: ahora tiene ${lista(agrego)}`);
        }
      }
    }
    assert.deepEqual(diferencias, [], 'Si el cambio es a propósito, anote la lista de nuevo: ANOTAR=1 node --test herramientas/pantallas-de-talento.test.mjs');
  });
});

/**
 * Un mismo problema suele repetirse en muchas pantallas (un logo que falta sale en todas):
 * se dice una vez, con cuántas pantallas y la primera.
 */
function agrupar(porPantalla) {
  const donde = new Map();
  for (const [clave, problemas] of porPantalla) {
    for (const problema of new Set(problemas)) donde.set(problema, [...(donde.get(problema) ?? []), clave]);
  }
  return [...donde].map(([problema, claves]) => `${problema}, en ${claves.length === 1 ? claves[0] : `${claves.length} pantallas (la primera, ${claves[0]})`}`);
}

/** La lista con una línea por campo, para que la diferencia se lea en la solicitud de revisión. */
function escribirLista(datos) {
  const linea = (valor) => JSON.stringify(valor);
  const bloques = Object.entries(datos).map(
    ([clave, h]) => `  ${linea(clave)}: {\n${Object.entries(h).map(([campo, valor]) => `    ${linea(campo)}: ${linea(valor)}`).join(',\n')}\n  }`,
  );
  return `{\n${bloques.join(',\n')}\n}\n`;
}
