// La red de pantallas de Talento.
//
// Producción (prototipos/talento, lo que se publica en talento.coddvisor.com) se
// va a rehacer con el diseño de la maqueta (prototipos/talento-rediseno),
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
// días. Lo que se abre en un diálogo todavía no se recorre.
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
