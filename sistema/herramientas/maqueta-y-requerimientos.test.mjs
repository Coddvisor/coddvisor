// La maqueta y el prototipo de Talento dicen lo mismo que los requerimientos (R12, solicitud 1).
//
// En seis puntos la maqueta del rediseño (prototipos/talento-rediseno) contradecía un requerimiento
// aprobado, y el prototipo (prototipos/talento) en algunos también. Manda el requerimiento: esta prueba
// abre las dos en un Chrome de verdad y comprueba cada punto, con su control, que demuestra que la
// prueba ve lo que busca (si el control falla, la prueba no sirve).
//
//   1. La tarjeta de la lista pública no dice qué negocio está detrás; el aviso sí (RF-TAL-07).
//   2. Postulantes no abre ninguna ficha sola y avisa que abrir una gasta una lectura (RF-TAL-10).
//   3. Postulantes no tiene «Ordenar por» ni «N de M requisitos» (RF-TAL-21).
//   4. Cada ruta, con cada papel y en computadora y en celular, dice «Coddvisor Talento», la línea de
//      servicio privado, en la cabecera, y el libro de reclamaciones (RF-TAL-19).
//   5. Responder a una persona no ofrece «Deshacer» (RF-TAL-12).
//   6. Retirar una postulación no ofrece «Deshacer» (RF-TAL-09).
//
// Un caso que hoy falla porque la maqueta o el prototipo contradicen el requerimiento va marcado
// `todo`: node:test lo corre y lo cuenta como falla esperada. La tarea que lo corrige le quita la marca.
//
// Corre con Chrome (navegador-de-prueba.mjs): sin Chrome, falla y dice cómo seguir.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from './navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
// La clave con que la maqueta guarda su estado se lee de la maqueta: escrita aquí, quedaría vieja.
const CLAVE_MAQUETA = /'(talento-maqueta-\d+)'/.exec(readFileSync(`${RAIZ}prototipos/talento-rediseno/nucleo.js`, 'utf8'))?.[1];

const LINEA_PRIVADA = 'Servicio privado de Coddvisor. No es del Estado.';
const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));


let servidor;
let nav;
let n = 0;

/** Abre la maqueta con su papel y su vista, sin la bienvenida, y va a la ruta. */
async function maqueta({ rol, vista = 'compu', ruta = '' }) {
  n++;
  await nav.ir(`${servidor.origen}/prototipos/talento-rediseno/index.html?n=${n}`);
  await nav.evaluar(
    ([clave, r, v]) => localStorage.setItem(clave, JSON.stringify({ rol: r, bienvenida: false, vista: v, tema: 'claro' })),
    [CLAVE_MAQUETA, rol, vista],
  );
  await nav.ir(`${servidor.origen}/prototipos/talento-rediseno/index.html?m=${n}#${ruta}`);
  await esperar(500);
}

/** Toca el primer elemento que cumple el selector, como lo hace una persona. */
const tocar = async (selector) => {
  const hubo = await nav.evaluar((s) => {
    const el = document.querySelector(s);
    el?.click();
    return Boolean(el);
  }, selector);
  assert.ok(hubo, `No hay nada que tocar en ${selector}`);
  await esperar(350);
};

/** El aviso flotante que quedó en pantalla, o null. */
const avisoFlotante = () => nav.evaluar(() => document.querySelector('#capas .toast')?.textContent ?? null);

before(async () => {
  assert.ok(CLAVE_MAQUETA, 'No encontré la clave de la maqueta en prototipos/talento-rediseno/nucleo.js.');
  servidor = await servirCarpeta(RAIZ);
  nav = await abrirChrome({ ancho: 1280, alto: 860, zona: 'America/Lima' });
});

after(async () => {
  await nav?.cerrar();
  await servidor?.cerrar();
});

describe('R12: la maqueta dice lo que los requerimientos (sección 5)', () => {
  test('control: el aviso dice el negocio, así que la prueba ve el nombre de un negocio cuando está', async () => {
    await maqueta({ rol: 'visita', ruta: 'aviso-a1' });
    const dice = await nav.evaluar(() => {
      const aviso = window.C.aviso('a1');
      return document.getElementById('app').innerText.includes(window.C.neg(aviso.negocio).nombre);
    });
    assert.ok(dice, 'el aviso a1 no dice su negocio: la prueba no puede distinguir la tarjeta del aviso');
  });

  test('RF-TAL-07: la tarjeta de la lista pública no dice qué negocio está detrás', async () => {
    for (const rol of ['visita', 'persona']) {
      await maqueta({ rol, ruta: 'avisos' });
      const filtradas = await nav.evaluar(() => {
        const nombres = window.D.negocios.map((x) => x.nombre);
        return [...document.querySelectorAll('article.av')]
          .filter((t) => nombres.some((nombre) => t.innerText.includes(nombre)))
          .map((t) => t.querySelector('.av__puesto')?.innerText);
      });
      assert.deepEqual(filtradas, [], `${rol}: estas tarjetas dicen el negocio`);
    }
  });

  test('control: la ficha de una persona se ve cuando se abre, así que la prueba la distingue', async () => {
    await maqueta({ rol: 'negocio', ruta: 'postulantes-a1' });
    await tocar('[data-accion="ver-q"]');
    assert.ok(await nav.evaluar(() => Boolean(document.querySelector('.ficha-lado .ficha'))), 'abrir una fila no abre su ficha');
  });

  test('RF-TAL-10: Postulantes no abre ninguna ficha sola y avisa que abrir una gasta una lectura', async () => {
    await maqueta({ rol: 'negocio', ruta: 'postulantes-a1' });
    const { ficha, aviso } = await nav.evaluar(() => ({
      ficha: Boolean(document.querySelector('.ficha-lado .ficha, .ficha')),
      aviso: /lectura/i.test(document.getElementById('principal').innerText),
    }));
    assert.equal(ficha, false, 'hay una ficha abierta sin que nadie la pidiera');
    assert.equal(aviso, true, 'la lista no dice que abrir una ficha gasta una lectura del día');
  });

  test('RF-TAL-21: Postulantes no tiene «Ordenar por» ni «N de M requisitos»', async () => {
    await maqueta({ rol: 'negocio', ruta: 'postulantes-a1' });
    const lista = await nav.evaluar(() => ({
      orden: Boolean(document.querySelector('[data-cambio="orden-q"]')) || /ordenar/i.test(document.getElementById('principal').innerText),
      conteo: /\d+ de \d+ requisitos/i.test(document.getElementById('principal').innerText),
    }));
    assert.deepEqual(lista, { orden: false, conteo: false }, 'la lista ordena o cuenta requisitos');
    await tocar('[data-accion="ver-q"]');
    const ficha = await nav.evaluar(() => /\d+ de \d+\s*\n?.*requisit|Requisitos\s*\n?\s*\d+ de \d+/i.test(document.querySelector('.ficha')?.innerText ?? ''));
    assert.equal(ficha, false, 'la ficha cuenta los requisitos cumplidos');
  });

  test('control: una ruta de cada papel se abre, así que el recorrido de RF-TAL-19 no pasa vacío', async () => {
    for (const rol of ['visita', 'persona', 'negocio']) {
      await maqueta({ rol });
      const hay = await nav.evaluar(() => document.querySelector('.cab-v') !== null && document.querySelector('.pie-v') !== null);
      assert.ok(hay, `${rol}: la página no tiene cabecera y pie`);
    }
  });

  test('RF-TAL-19: cada ruta, con cada papel y en cada vista, dice «Coddvisor Talento», la línea privada y el libro', async () => {
    const faltas = [];
    for (const rol of ['visita', 'persona', 'negocio']) {
      for (const vista of ['compu', 'cel']) {
        await maqueta({ rol, vista });
        const rutas = await nav.evaluar((r) => Object.entries(window.C.RUTAS).filter(([, d]) => d.roles.includes(r)).map(([nombre, d]) => (d.p ? `${nombre}-${d.p}` : nombre)), rol);
        for (const ruta of rutas) {
          await nav.evaluar((h) => { location.hash = h; }, ruta);
          await esperar(250);
          const dice = await nav.evaluar((linea) => {
            const cab = document.querySelector('.cab-v');
            const pie = document.querySelector('.pie-v');
            return {
              nombre: /Coddvisor\s*Talento/.test(cab?.innerText ?? ''),
              linea: (cab?.innerText ?? '').includes(linea),
              libro: Boolean(pie?.querySelector('a.libro')),
            };
          }, LINEA_PRIVADA);
          const lo_que_falta = Object.entries(dice).filter(([, ok]) => !ok).map(([k]) => k);
          if (lo_que_falta.length) faltas.push(`${rol}/${vista}/${ruta}: ${lo_que_falta.join(', ')}`);
        }
      }
    }
    assert.deepEqual(faltas, []);
  });

  test('control: quitar un aviso de guardados sí ofrece «Deshacer», así que la prueba lo ve cuando está', async () => {
    await maqueta({ rol: 'persona', ruta: 'guardados' });
    await tocar('[data-accion="guardar"][aria-pressed="true"]');
    assert.match((await avisoFlotante()) ?? '', /Deshacer/);
  });

  test('RF-TAL-12: responder a una persona no ofrece «Deshacer»', async () => {
    const ofrecen = [];
    await maqueta({ rol: 'negocio', ruta: 'postulantes-a1' });
    await tocar('[data-accion="ver-q"]');
    await tocar('.ficha-lado [data-accion="interesa"]');
    if (/Deshacer/.test((await avisoFlotante()) ?? '')) ofrecen.push('Le interesa');
    // Quien recibió la respuesta sale de Nuevos y su ficha se cierra: se abre la de otra persona.
    await tocar('[data-accion="ver-q"]');
    await tocar('.ficha-lado [data-accion="no-sigue"]');
    await tocar('[data-accion="no-sigue-si"]');
    if (/Deshacer/.test((await avisoFlotante()) ?? '')) ofrecen.push('No sigue');
    assert.deepEqual(ofrecen, [], 'estas respuestas ofrecen Deshacer');
  });

  test('RF-TAL-09: retirar una postulación no ofrece «Deshacer»', async () => {
    await maqueta({ rol: 'persona', ruta: 'postulacion-p1' });
    await tocar('[data-accion="retirar"]');
    await tocar('[data-accion="retirar-si"]');
    const aviso = (await avisoFlotante()) ?? '';
    assert.match(aviso, /Retiró/, 'el retiro no se hizo');
    assert.doesNotMatch(aviso, /Deshacer/);
  });
});

// ---------- Las bases sobre la maqueta (EX-08, EX-17, EX-18, EX-26) ----------
//
// Mide la maqueta tal como la ve una persona: cada ruta de cada papel, en computadora y en celular. Las
// medidas comunes salen de paquetes/tokens/fuente (los radios, los tiempos y los pesos con nombre): escritas
// aquí quedarían viejas el día que cambien. La letra es la de Talento (plan de R12, decisión 1).

const TOKENS = new URL('../../paquetes/tokens/fuente/', import.meta.url);
const leerJson = (nombre) => JSON.parse(readFileSync(new URL(nombre, TOKENS), 'utf8'));
const MEDIDAS = leerJson('medidas.json');
const PRIMITIVOS = leerJson('primitivos.json');
const valor = (nodo) => nodo.$value.value ?? nodo.$value;
const escala = (clave) => valor(PRIMITIVOS['radius-scale'][clave.replace(/^\{radius-scale\.|\}$/g, '')]);

/** Los radios con nombre, en px (999 es la píldora). El círculo del avatar se pide con 50 %. */
const RADIOS = [...new Set(['control', 'button', 'panel', 'card', 'check', 'pill'].map((k) => escala(MEDIDAS.radius[k].$value)))];
/** Los tiempos con nombre, en ms. */
const TIEMPOS = [...new Set(Object.values(MEDIDAS.duration).filter((d) => d?.$value).map((d) => d.$value.value))];
/** Los pesos con nombre. */
const PESOS = Object.values(PRIMITIVOS.font.weight).filter((w) => w?.$value).map((w) => String(w.$value));
/** Los tamaños de letra con nombre, en px. */
const TAMANOS = [...new Set(Object.values(MEDIDAS.font.size).filter((t) => t?.$value).map((t) => t.$value.value * 16))];
const LETRAS_DE_TALENTO = ['Space Grotesk', 'Space Mono'];
const TOQUE = 48;
const TOQUE_EN_UNA_FRASE = 24;

/**
 * Corre en la página: mide lo que cuelga de `raiz` y devuelve las faltas de cada regla, cada una con la
 * pieza que la comete («etiqueta.clase»). Un enlace dentro de una frase (en línea) se mide aparte de lo que
 * se toca.
 */
function medir(raiz, reglas) {
  const { RADIOS, TIEMPOS, PESOS, TAMANOS, LETRAS, TOQUE, TOQUE_FRASE } = reglas;
  const faltas = { toque: [], sombra: [], subrayado: [], letra: [], peso: [], tamano: [], radio: [], movimiento: [] };
  const pieza = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/).join('.')}` : '');
  // Una sombra de verdad se corre o se desenfoca. Un anillo (sin correr ni desenfocar) es un borde, y una
  // línea hacia adentro, como el borde tostado del botón principal, tampoco es una sombra (EX-17).
  const sombraReal = (texto) =>
    texto.replace(/(?:rgba?|color)\([^)]*\)/g, '').split(/,(?![^(]*\))/).some((parte) => {
      const [x, y, desenfoque] = parte.replace('inset', '').trim().split(/\s+/).map(parseFloat);
      if (parte.includes('inset')) return desenfoque > 0;
      return x !== 0 || y !== 0 || desenfoque > 0;
    });
  for (const e of document.querySelector(raiz).querySelectorAll('*')) {
    const c = getComputedStyle(e);
    const caja = e.getBoundingClientRect();
    if (!caja.width || !caja.height || c.visibility === 'hidden' || (caja.width <= 1 && caja.height <= 1)) continue;
    const tieneTexto = [...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim());
    const enOverlay = Boolean(e.closest('#capas, [role="dialog"], [role="menu"], .flota'));
    if (c.boxShadow !== 'none' && !enOverlay && sombraReal(c.boxShadow)) faltas.sombra.push(pieza(e));
    if (tieneTexto) {
      if (!PESOS.includes(c.fontWeight)) faltas.peso.push(`${pieza(e)}=${c.fontWeight}`);
      // La firma «Coddvisor Talento» es un logotipo: su tamaño sale de la proporción del logo, no de la escala.
      if (!TAMANOS.includes(parseFloat(c.fontSize)) && !e.closest('.cab-v__marca')) faltas.tamano.push(`${pieza(e)}=${parseFloat(c.fontSize)}px`);
      const letra = c.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      if (!LETRAS.includes(letra)) faltas.letra.push(`${pieza(e)}=${letra}`);
    }
    const radio = c.borderTopLeftRadius;
    if (radio !== '0px' && radio !== '50%' && !RADIOS.includes(parseFloat(radio))) faltas.radio.push(`${pieza(e)}=${radio}`);
    const tiempos = c.transitionDuration.split(',').map((t) => Math.round(parseFloat(t) * (t.includes('ms') ? 1 : 1000)));
    const propiedades = c.transitionProperty.split(',').map((p) => p.trim());
    if (tiempos.some((t) => t > 0 && !TIEMPOS.includes(t))) faltas.movimiento.push(`${pieza(e)} dura ${c.transitionDuration}`);
    const quietas = new Set(['opacity', 'transform', 'color', 'background-color', 'border-color', 'box-shadow', 'fill', 'stroke', 'outline-color', 'text-decoration-color']);
    if (tiempos.some((t) => t > 0) && propiedades.some((p) => !quietas.has(p))) faltas.movimiento.push(`${pieza(e)} mueve ${c.transitionProperty}`);
    if (e.matches('a[href], button, input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea, summary')) {
      const enFrase = c.display === 'inline' && e.closest('p, li, dd, td');
      const minimo = enFrase ? TOQUE_FRASE : TOQUE;
      if (caja.height < minimo - 0.5) faltas.toque.push(`${pieza(e)}=${Math.round(caja.height)}px «${e.innerText.trim().slice(0, 24)}»`);
      if (enFrase && e.matches('a[href]') && !c.textDecorationLine.includes('underline')) faltas.subrayado.push(pieza(e));
    }
  }
  return faltas;
}

/** Cada ruta de cada papel, en cada vista, medida una vez: los casos de abajo leen de aquí. */
async function medirLaMaqueta() {
  const reglas = { RADIOS, TIEMPOS, PESOS, TAMANOS, LETRAS: LETRAS_DE_TALENTO, TOQUE, TOQUE_FRASE: TOQUE_EN_UNA_FRASE };
  const todo = { pantallas: [], pestanas: [] };
  for (const rol of ['visita', 'persona', 'negocio']) {
    for (const vista of ['compu', 'cel']) {
      await maqueta({ rol, vista });
      const rutas = await nav.evaluar((r) => Object.entries(window.C.RUTAS).filter(([, d]) => d.roles.includes(r)).map(([nombre, d]) => (d.p ? `${nombre}-${d.p}` : nombre)), rol);
      for (const ruta of rutas) {
        await nav.evaluar((h) => { location.hash = h; }, ruta);
        await esperar(250);
        const donde = `${rol}/${vista}/${ruta}`;
        todo.pantallas.push({ donde, faltas: await nav.evaluar(medir, '#app', reglas) });
        if (vista === 'cel') {
          todo.pestanas.push({
            donde,
            ...(await nav.evaluar(() => {
              const pestanas = [...document.querySelectorAll('.tabs-cel > *')];
              return { marcadas: pestanas.filter((p) => p.matches('[aria-current]')).length, ultima: pestanas.at(-1)?.innerText.trim() ?? '' };
            })),
          });
        }
      }
    }
  }
  return todo;
}

/** Junta una regla de todas las pantallas: cada pieza una vez, con la primera pantalla donde sale. */
const faltasDe = (medidas, regla) => {
  const piezas = new Map();
  for (const { donde, faltas } of medidas.pantallas) for (const f of faltas[regla]) if (!piezas.has(f)) piezas.set(f, donde);
  return [...piezas].map(([pieza, donde]) => `${pieza} (${donde})`);
};

describe('R12: la maqueta cumple las bases (EX-08, EX-17, EX-18, EX-26)', () => {
  let medidas;
  before(async () => {
    medidas = await medirLaMaqueta();
  });

  test('control: la medición ve una sombra, un peso, un radio, un tamaño, un toque chico y un enlace sin subrayar cuando están', async () => {
    await maqueta({ rol: 'visita', ruta: 'avisos' });
    await nav.evaluar(() => {
      document.body.insertAdjacentHTML('beforeend', '<div id="control"><p><a href="#x" style="font-weight:700;text-decoration:none">enlace</a></p><button style="height:20px;border-radius:14px;box-shadow:0 4px 8px #000;font-size:17px;font-family:serif;transition:width 300ms">x</button></div>');
    });
    const reglas = { RADIOS, TIEMPOS, PESOS, TAMANOS, LETRAS: LETRAS_DE_TALENTO, TOQUE, TOQUE_FRASE: TOQUE_EN_UNA_FRASE };
    const faltas = await nav.evaluar(medir, '#control', reglas);
    for (const regla of Object.keys(faltas)) assert.ok(faltas[regla].length > 0, `la medición no vio una falta de «${regla}» puesta a propósito`);
  });

  test('EX-08, EX-18: lo que se toca mide 48 px de alto, las píldoras también', () => {
    assert.deepEqual(faltasDe(medidas, 'toque'), []);
  });

  test('EX-17: nada lleva sombra en reposo', () => {
    assert.deepEqual(faltasDe(medidas, 'sombra'), []);
  });

  test('EX-18: un enlace dentro de una frase va subrayado', () => {
    assert.deepEqual(faltasDe(medidas, 'subrayado'), []);
  });

  test('EX-17: las letras, los pesos y los tamaños son los comunes', () => {
    assert.deepEqual([...faltasDe(medidas, 'letra'), ...faltasDe(medidas, 'peso'), ...faltasDe(medidas, 'tamano')], []);
  });

  test('EX-17: los radios son los comunes', () => {
    assert.deepEqual(faltasDe(medidas, 'radio'), []);
  });

  test('EX-17: los movimientos son los comunes: pocos tiempos, y solo forma, opacidad y color', () => {
    assert.deepEqual(faltasDe(medidas, 'movimiento'), []);
  });

  test('EX-26: en el celular hay una sola pestaña marcada, y la última es la cuenta', () => {
    const faltas = medidas.pestanas
      .filter((p) => p.marcadas !== 1 || !/cuenta|entrar/i.test(p.ultima))
      .map((p) => `${p.donde}: ${p.marcadas} marcadas, la última dice «${p.ultima}»`);
    assert.deepEqual(faltas, []);
  });
});

// ---------- El prototipo (prototipos/talento): lo que se publica en talento.coddvisor.com ----------

const FALLA_PROTOTIPO = { todo: 'el prototipo contradice el requerimiento: lo corrige R12, solicitud 1' };
const PANTALLAS = JSON.parse(readFileSync(new URL('./pantallas-de-talento.json', import.meta.url), 'utf8'));

/** Abre el prototipo con la cuenta de ejemplo que pide y va a la ruta. */
async function prototipo({ cuenta = '', ruta = '/' }) {
  n++;
  await nav.ir(`${servidor.origen}/prototipos/talento/index.html?n=${n}#${ruta}`);
  await esperar(300);
  await nav.evaluar((id) => {
    const ver = document.querySelector('[data-cambio="ver-como"]');
    if (ver && ver.value !== id) {
      ver.value = id;
      ver.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, cuenta);
  await nav.evaluar((r) => { location.hash = r; }, ruta);
  await esperar(900);
}

/** El aviso flotante del prototipo, o null si no se ve. */
const flotante = () => nav.evaluar(() => {
  const f = document.getElementById('flotante');
  return f && !f.hidden ? f.textContent : null;
});

describe('R12: el prototipo dice lo que los requerimientos (sección 5)', () => {
  test('RF-TAL-07: la tarjeta de la lista pública no dice qué negocio está detrás', FALLA_PROTOTIPO, async () => {
    await prototipo({ ruta: '/' });
    const dicen = await nav.evaluar(() => {
      const negocios = [...document.body.innerText.matchAll(/Sea parte de ([^\n]+)/g)].map((m) => m[1]);
      return negocios;
    });
    assert.deepEqual(dicen, [], 'las tarjetas dicen «Sea parte de…» con el negocio');
  });

  test('RF-TAL-10: la lista de postulantes avisa que abrir una ficha gasta una lectura', FALLA_PROTOTIPO, async () => {
    await prototipo({ cuenta: 'c-emp', ruta: '/empresa/aviso/a1' });
    assert.ok(await nav.evaluar(() => /lectura/i.test(document.body.innerText)), 'la lista no dice que abrir una ficha gasta una lectura del día');
  });

  test('RF-TAL-21: la lista de postulantes no tiene «Ordenar por» ni «N de M requisitos»', async () => {
    await prototipo({ cuenta: 'c-emp', ruta: '/empresa/aviso/a1' });
    const hay = await nav.evaluar(() => ({ orden: /ordenar/i.test(document.body.innerText), conteo: /\d+ de \d+ requisit/i.test(document.body.innerText) }));
    assert.deepEqual(hay, { orden: false, conteo: false });
  });

  test('RF-TAL-19: cada pantalla de la red, sin cuenta, de la persona y del negocio, dice «Coddvisor Talento», la línea privada y el libro', FALLA_PROTOTIPO, async () => {
    const rutas = Object.keys(PANTALLAS)
      .map((k) => k.split(' '))
      .filter(([cuenta]) => ['sin-cuenta', 'c-post', 'c-emp'].includes(cuenta))
      .map(([cuenta, ruta]) => ({ cuenta: cuenta === 'sin-cuenta' ? '' : cuenta, ruta }));
    const faltas = [];
    let abierta = null;
    for (const { cuenta, ruta } of rutas) {
      if (abierta !== cuenta) {
        await prototipo({ cuenta, ruta });
        abierta = cuenta;
      } else {
        await nav.evaluar((r) => { location.hash = r; }, ruta);
        await esperar(150);
      }
      const dice = await nav.evaluar((linea) => {
        const cab = document.querySelector('header')?.innerText ?? '';
        return { nombre: /Coddvisor Talento/.test(cab), linea: cab.includes(linea), libro: Boolean(document.querySelector('a[href*="libro-de-reclamaciones"]')) };
      }, LINEA_PRIVADA);
      const falta = Object.entries(dice).filter(([, ok]) => !ok).map(([k]) => k);
      if (falta.length) faltas.push(`${cuenta || 'sin-cuenta'} ${ruta}: ${falta.join(', ')}`);
    }
    assert.deepEqual(faltas, []);
  });

  test('RF-TAL-12: responder a una persona no ofrece «Deshacer»', FALLA_PROTOTIPO, async () => {
    await prototipo({ cuenta: 'c-emp', ruta: '/empresa/postulante/q3' });
    await tocar('[data-accion="gesto"][data-gesto="interesa"]');
    assert.doesNotMatch((await flotante()) ?? '', /Deshacer/);
  });

  test('RF-TAL-09: retirar una postulación no ofrece «Deshacer»', FALLA_PROTOTIPO, async () => {
    await prototipo({ cuenta: 'c-post', ruta: '/postulacion/q1' });
    await tocar('[data-accion="retirar"]');
    await nav.evaluar(() => {
      const f = document.querySelector('form[data-form="retiro"]');
      f.querySelector('input[type=radio]').checked = true;
      f.requestSubmit();
    });
    await esperar(350);
    const aviso = (await flotante()) ?? '';
    assert.match(aviso, /Retiró/, 'el retiro no se hizo');
    assert.doesNotMatch(aviso, /Deshacer/);
  });
});
