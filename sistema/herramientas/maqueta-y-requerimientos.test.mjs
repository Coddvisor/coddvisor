// La maqueta de Talento (prototipos/talento-rediseno) y el prototipo que está en
// talento.coddvisor.com (prototipos/talento) dicen lo mismo que los requerimientos
// aprobados. Son los seis puntos de la sección 5 de R12
// (arquitectura/talento/rondas/r12-la-web-con-el-diseno-aprobado/especificacion.md):
// donde una pantalla contradice un requerimiento, manda el requerimiento.
//
// La maqueta cumple además las bases (arquitectura/bases/04-experiencia.md): lo que se
// toca, las sombras, los enlaces, las medidas con nombre y la pestaña marcada. Esas
// medidas se leen de paquetes/tokens, para no copiar aquí ningún número.
//
// Cada caso abre la página en Chrome, como la persona, y devuelve sus faltas: una
// lista vacía es que cumple. Cada uno trae su control, que pone la falta en la
// página y comprueba que el caso la ve: sin él, una clase que cambia de nombre
// dejaría el caso en verde sin mirar nada.
//
// Lo que todavía no se corrige va como FALLA ESPERADA, con la tarea que lo arregla.
// La marca también se cuida: si el caso ya cumple, falla y pide quitarla.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from './navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta) => readFileSync(`${RAIZ}${ruta}`, 'utf8');

/** Los textos de la web de verdad: las dos pantallas dicen lo mismo, con las mismas palabras. */
const TEXTOS = JSON.parse(leer('paquetes/textos/catalogo/es-PE/talento.json'));
/** La línea de servicio privado (RF-TAL-19). */
const LINEA_PRIVADA = TEXTOS['talento.marco.linea_privada'];
/** Lo que se dice antes de abrir una ficha (RF-TAL-10). */
const GASTA_LECTURA = TEXTOS['talento.postulantes.gasta'];
/** La clave del estado guardado sube de número con la maqueta: se lee de ella. */
const CLAVE_MAQUETA = /'(talento-maqueta-\d+)'/.exec(leer('prototipos/talento-rediseno/nucleo.js'))?.[1];

const CELULAR = { ancho: 360, alto: 780 };
const COMPUTADORA = { ancho: 1280, alto: 860 };

/** Las pantallas del prototipo, de su red (pantallas-de-talento.json): «cuenta ruta», con su id de ejemplo. */
const PANTALLAS_DEL_PROTOTIPO = Object.entries(JSON.parse(leer('sistema/herramientas/pantallas-de-talento.json')))
  .filter(([clave, v]) => /^\S+ \/\S*$/.test(clave) && !v.llega)
  .map(([clave]) => clave.split(' '))
  // El sitio de Coddvisor dibujado para dar contexto: no es una página de Talento.
  .filter(([, ruta]) => ruta !== '/sitio')
  .map(([cuenta, ruta]) => ({ cuenta: cuenta === 'sin-cuenta' ? '' : cuenta, ruta }));

/**
 * Las medidas comunes, en píxeles, de las variables que genera paquetes/tokens (EX-17). El archivo
 * trae primero las de fábrica y después las otras dos escalas de radios: valen las de fábrica.
 */
const MEDIDAS = (() => {
  const css = leer('paquetes/tokens/generado/variables.css');
  const todas = new Map();
  for (const [, nombre, valor] of css.matchAll(/--([\w-]+):\s*([^;]+);/g)) if (!todas.has(nombre)) todas.set(nombre, valor.trim());
  const valor = (nombre) => {
    const v = todas.get(nombre);
    const otra = /^var\(--([\w-]+)\)$/.exec(v)?.[1];
    if (otra) return valor(otra);
    return v.endsWith('rem') ? Number.parseFloat(v) * 16 : Number.parseFloat(v);
  };
  const grupo = (patron) => [...new Set([...todas.keys()].filter((n) => patron.test(n)).map(valor))].sort((a, b) => a - b);
  return {
    alto: valor('size-touch'),
    minimo: valor('size-touch-min'),
    letras: grupo(/^font-size-/),
    pesos: grupo(/^font-weight-/),
    radios: grupo(/^radius-(?!scale)/),
    tiempos: grupo(/^duration-/),
    curva: todas.get('ease-ui'),
  };
})();

// ---------- Cómo se anota un caso ----------

/**
 * Un caso que devuelve sus faltas. Con `hasta`, es una falla esperada hasta esa tarea:
 * pasa mientras haya faltas y falla cuando ya no las hay, para que nadie olvide la marca.
 * `por` dice qué faltas se esperan: otra distinta, como un botón que no se encontró, sí
 * rompe la prueba. Con FALTAS=1 las escribe todas.
 */
function caso(nombre, { hasta, por } = {}, buscarFaltas) {
  test(hasta ? `${nombre} (falla esperada hasta ${hasta})` : nombre, async () => {
    const faltas = await buscarFaltas();
    if (process.env.FALTAS && faltas.length) console.log(`${nombre}\n  ${faltas.join('\n  ')}`);
    if (!hasta) return assert.deepEqual(faltas, []);
    assert.notEqual(faltas.length, 0, `Ya cumple: quite la marca «hasta: ${hasta}» de este caso.`);
    assert.deepEqual(faltas.filter((f) => !por.test(f)), [], 'Faltas que no son las que se esperan.');
  });
}

// ---------- Lo que corre dentro de la página ----------

/** Ayudas que los casos usan dentro de la página. Se cargan una vez, antes que la página. */
const AYUDAS = `globalThis.__ver = {
  visible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect(), e = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && e.visibility !== 'hidden' && e.opacity !== '0';
  },
  plano: (t) => String(t ?? '').replace(/\\s+/g, ' ').trim(),
  quieta: async () => {
    for (;;) {
      const antes = location.hash;
      await new Promise((r) => setTimeout(r, 0));
      await new Promise((r) => requestAnimationFrame(() => r()));
      if (location.hash === antes) return;
    }
  },
};`;

/** RF-TAL-07: ninguna tarjeta de la lista dice qué negocio está detrás. */
function tarjetasConNegocio(selector, nombres) {
  const tarjetas = [...document.querySelectorAll(selector)].filter(globalThis.__ver.visible);
  if (!tarjetas.length) return [`no hay ninguna tarjeta (${selector}) en ${location.hash}`];
  return tarjetas.flatMap((t) => nombres.filter((n) => globalThis.__ver.plano(t.innerText).includes(n)).map((n) => `${location.hash}: una tarjeta dice «${n}»`));
}

/** RF-TAL-10: la lista de postulantes no trae ninguna ficha abierta, y antes de abrir dice que gasta una lectura. */
function postulantesSinAbrir(ficha, gasta) {
  const { visible, plano } = globalThis.__ver;
  const faltas = [];
  if ([...document.querySelectorAll(ficha)].some(visible)) faltas.push(`${location.hash}: hay una ficha abierta sin tocarla`);
  const pagina = plano(document.querySelector('#app').innerText);
  if (!pagina.includes(gasta)) faltas.push(`${location.hash}: no dice que abrir una ficha gasta una lectura`);
  return faltas;
}

/** RF-TAL-21: nada ordena ni puntúa a quien postula. */
function puntajeUOrden() {
  const { plano } = globalThis.__ver;
  const textos = [document.querySelector('#app'), document.querySelector('#capas')].filter(Boolean).map((n) => plano(n.innerText)).join(' ');
  const faltas = [];
  if (document.querySelector('[data-cambio="orden-q"]') || /Ordenar por/i.test(textos)) faltas.push(`${location.hash}: ofrece ordenar a las personas`);
  for (const patron of [/\d+ de \d+ requisitos?/i, /Requisitos \d+ de \d+/i, /como usted busca: \d+ de \d+/i]) {
    const halla = patron.exec(textos);
    if (halla) faltas.push(`${location.hash}: «${halla[0]}» es un puntaje`);
  }
  return faltas;
}

/** RF-TAL-19: la firma entera, la línea privada en la cabecera y el libro de reclamaciones, a la vista. */
function marcoCompleto(donde, linea) {
  const { visible, plano } = globalThis.__ver;
  const faltas = [];
  const cabecera = [...document.querySelectorAll('header.cab-v, header.cabecera')].find(visible);
  if (!cabecera) return [`${donde}: no tiene cabecera`];
  const firma = cabecera.querySelector('.cab-v__marca, .marca');
  const conLogotipo = [...firma.querySelectorAll('img')].some((i) => visible(i) && i.src.includes('logotipo'));
  const dice = `${conLogotipo ? 'Coddvisor ' : ''}${[...firma.querySelectorAll('span')].filter((s) => visible(s) && !s.childElementCount).map((s) => plano(s.textContent)).join(' ')}`;
  if (!/Coddvisor Talento/.test(plano(dice))) faltas.push(`${donde}: la firma dice «${plano(dice)}»`);
  if (!/Coddvisor Talento/.test(firma.getAttribute('aria-label') ?? '')) faltas.push(`${donde}: la firma se lee en voz alta «${firma.getAttribute('aria-label')}»`);
  if (firma.getBoundingClientRect().left < 0 || [...cabecera.querySelectorAll('a, button')].some((b) => visible(b) && b.getBoundingClientRect().right > innerWidth + 1)) faltas.push(`${donde}: la cabecera se sale del ancho`);
  const seTapan = [...firma.parentElement.children].filter((n) => n !== firma && visible(n)).some((n) => n.getBoundingClientRect().left < firma.getBoundingClientRect().right - 1);
  if (seTapan) faltas.push(`${donde}: la firma se tapa con lo que sigue`);
  if (!plano(cabecera.innerText).includes(linea)) faltas.push(`${donde}: la cabecera no lleva la línea de servicio privado`);
  const libro = [...document.querySelectorAll('footer a')].find((a) => visible(a) && /libro-de-reclamaciones/.test(a.href));
  if (!libro) faltas.push(`${donde}: no lleva el libro de reclamaciones`);
  return faltas;
}

/** Lo que dice el mensaje pasajero y si ofrece volver atrás. */
function mensajePasajero(esperado) {
  const { plano } = globalThis.__ver;
  // Puede estar entrando todavía, casi transparente: basta con que ocupe su lugar.
  const m = [...document.querySelectorAll('.toast, #flotante')].find((n) => n.getBoundingClientRect().width > 1);
  if (!m) return [`no salió el mensaje «${esperado}»`];
  const faltas = [];
  if (!plano(m.innerText).includes(esperado)) faltas.push(`el mensaje no dice «${esperado}», dice «${plano(m.innerText)}»`);
  if ([...m.querySelectorAll('button')].some((b) => /deshacer/i.test(b.textContent))) faltas.push(`«${esperado}» ofrece Deshacer`);
  return faltas;
}

/** Cuando ya se respondió, ningún botón de la ficha lo deshace con otro nombre. */
function vueltasAtras(donde) {
  return [...document.querySelectorAll('#app button, #capas button')]
    // El mensaje pasajero tiene su propio caso.
    .filter((b) => globalThis.__ver.visible(b) && !b.closest('.toast, #flotante'))
    .map((b) => globalThis.__ver.plano(b.innerText))
    .filter((t) => /deshacer|volver a considerar/i.test(t))
    .map((t) => `${donde}: «${t}» deshace una respuesta que ya llegó`);
}

/**
 * Las bases en lo que se ve ahora: una falta por cada pieza, sin repetir.
 * Quedan fuera cuatro dibujos, que no son pantalla: la firma, que mide lo que su logotipo; el cartel,
 * que se imprime; el gato de la página de error, con su propia excepción en EX-17, y lo que va en un SVG.
 */
function faltasDeBases(donde, medidas) {
  const { visible } = globalThis.__ver;
  const faltas = { toque: [], sombra: [], enlace: [], letra: [], radio: [], movimiento: [], pestana: [] };
  const DIBUJOS = '.marca-producto, .cartel, .gato-error, svg';
  const FLOTA = '.menu, .panel, .dialogo, .toast, .velo';
  const raices = [...document.querySelectorAll('#app, #capas, #fuera')];
  const nombre = (el) => `${el.tagName.toLowerCase()}${[...el.classList].map((c) => `.${c}`).join('')}${el.dataset.accion ? `[${el.dataset.accion}]` : ''}`;
  const anotar = (regla, el, que) => {
    const falta = `${donde}: ${nombre(el)} ${que}`;
    if (!faltas[regla].includes(falta)) faltas[regla].push(falta);
  };
  const todos = raices.flatMap((r) => [...r.querySelectorAll('*')]).filter((el) => visible(el) && !el.closest(DIBUJOS));
  // Un enlace que se estira sobre su tarjeta o su celda se toca en toda ella.
  const estirado = (el) => {
    const e = getComputedStyle(el, '::after');
    return e.content !== 'none' && e.position === 'absolute' ? el.offsetParent : null;
  };
  const tieneForma = (el) => {
    const e = getComputedStyle(el);
    return e.backgroundColor !== 'rgba(0, 0, 0, 0)' || e.borderTopWidth !== '0px' || e.boxShadow !== 'none';
  };
  // Una palabra enlazada dentro de una frase mide lo que la frase.
  const enFrase = (el) => getComputedStyle(el).display === 'inline' && [...el.parentNode.childNodes].some((n) => n !== el && n.nodeType === 3 && n.textContent.trim());
  const proximo = (v, lista) => lista.some((x) => Math.abs(x - v) < 0.05);

  for (const el of todos) {
    const e = getComputedStyle(el);
    // EX-18 y EX-08: lo que se toca.
    if (el.matches('a, button, select, textarea, summary, input:not([type=checkbox]):not([type=radio]), label:has(input)') && !enFrase(el)) {
      const caja = (estirado(el) ?? el).getBoundingClientRect();
      if (caja.height < medidas.alto - 0.5) anotar('toque', el, `mide ${Math.round(caja.height)} px de alto`);
      if (caja.width < medidas.minimo) anotar('toque', el, `mide ${Math.round(caja.width)} px de ancho`);
    }
    // EX-17: las sombras, también las de sus adornos.
    for (const parte of [null, '::before', '::after']) {
      const p = parte ? getComputedStyle(el, parte) : e;
      if (parte && p.content === 'none') continue;
      const capas = p.boxShadow === 'none' ? [] : p.boxShadow.split(/,(?![^(]*\))/);
      if (capas.some((c) => !c.includes('inset')) && !el.matches(FLOTA) && el !== document.activeElement) anotar('sombra', el, `lleva sombra en reposo (${p.boxShadow.slice(0, 60)})`);
    }
    // EX-18: un enlace suelto se subraya. Un botón, una tarjeta, un menú o una fila con su título se reconocen por su forma.
    if (el.matches('a, .enlace, summary') && el.innerText?.trim() && !el.closest('nav, .menu') && !el.querySelector('b, h3, img, .avatar') && !tieneForma(el)) {
      const tarjeta = estirado(el);
      const enTarjeta = tarjeta && getComputedStyle(tarjeta).borderTopWidth !== '0px';
      if (!enTarjeta && !e.textDecorationLine.includes('underline')) anotar('enlace', el, `no va subrayado («${el.innerText.trim().slice(0, 30)}»)`);
    }
    // EX-17: letras, tamaños y pesos.
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || el.matches('input, select, textarea')) {
      const px = Number.parseFloat(e.fontSize);
      if (!/^"?Space (Grotesk|Mono)/.test(e.fontFamily)) anotar('letra', el, `usa la letra ${e.fontFamily}`);
      if (!proximo(px, medidas.letras)) anotar('letra', el, `mide ${px} px`);
      if (!proximo(Number(e.fontWeight), medidas.pesos)) anotar('letra', el, `pesa ${e.fontWeight}`);
    }
    // EX-17: radios. Un círculo es redondo del todo, y el del foco es una medida aparte.
    if (el !== document.activeElement) for (const r of [e.borderTopLeftRadius, e.borderTopRightRadius, e.borderBottomLeftRadius, e.borderBottomRightRadius]) {
      if (r !== '0px' && r !== '50%' && !proximo(Number.parseFloat(r), medidas.radios)) anotar('radio', el, `tiene un radio de ${r}`);
    }
    // EX-17: movimientos.
    const mueve = (tiempos, curvas, que) => {
      for (const t of tiempos.split(', ')) {
        const ms = t.endsWith('ms') ? Number.parseFloat(t) : Number.parseFloat(t) * 1000;
        if (ms && !proximo(ms, medidas.tiempos)) anotar('movimiento', el, `${que} en ${ms} ms`);
      }
      if (/[1-9]/.test(tiempos)) for (const c of curvas.split(/, (?=[a-z])/)) if (c !== medidas.curva) anotar('movimiento', el, `${que} con la curva ${c}`);
    };
    for (const parte of [null, '::before', '::after']) {
      const p = parte ? getComputedStyle(el, parte) : e;
      if (parte && p.content === 'none') continue;
      mueve(p.transitionDuration, p.transitionTimingFunction, 'cambia');
      if (/[1-9]/.test(p.transitionDuration)) for (const que of p.transitionProperty.split(', ')) if (/width|height|margin|padding|^(all|top|left|right|bottom|inset)$/.test(que)) anotar('movimiento', el, `mueve ${que}`);
      if (p.animationName !== 'none') {
        mueve(p.animationDuration, p.animationTimingFunction, 'se anima');
        if (p.animationIterationCount !== '1') anotar('movimiento', el, 'se anima sin parar');
      }
    }
  }
  // EX-26: siempre una pestaña marcada, y solo una.
  for (const barra of document.querySelectorAll('.tabs-cel')) {
    if (!visible(barra)) continue;
    const marcadas = barra.querySelectorAll('[aria-current="page"]').length;
    if (marcadas !== 1) anotar('pestana', barra, `tiene ${marcadas} pestañas marcadas`);
  }
  return faltas;
}

/**
 * EX-17 en lo que no se ve en reposo, como el estilo bajo el puntero: en la hoja, todo tiempo y toda curva
 * salen de una medida con nombre. El gato de la página de error tiene su excepción.
 */
function movimientosSueltos(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ''))
    .split('\n')
    .flatMap((linea, i) => (/gato-/.test(linea) ? [] : [...linea.matchAll(/(?<![\w.-])(?<!--m-[\w-]+: )(\d*\.?\d+m?s)\b|ease-in-out|ease-in|ease-out|\blinear\b(?!-)/g)].map((h) => `estilo.css:${i + 1}: «${h[0]}» suelto`)));
}

// ---------- Cómo se maneja cada una ----------

/** Abre la maqueta de cero con un rol y una ruta. `estado` cambia lo guardado. */
async function abrirMaqueta(nav, origen, rol, ruta, estado = {}) {
  await nav.ir(`${origen}/prototipos/talento-rediseno/index.html?${Math.random()}#no-existe`);
  await nav.evaluar(
    (clave, e) => localStorage.setItem(clave, JSON.stringify(e)),
    CLAVE_MAQUETA,
    { rol, bienvenida: false, vista: 'compu', tema: 'claro', ...estado },
  );
  await nav.ir(`${origen}/prototipos/talento-rediseno/index.html?${Math.random()}#${ruta}`);
}

/** Cambia de rol y de ruta sin volver a cargar la página. */
async function irEnMaqueta(nav, rol, ruta) {
  await nav.evaluar(
    async (r, h) => {
      window.C.cerrarTodo();
      window.C.E.rol = r;
      window.C.E.eq.codigo = true;
      window.C.ir(h);
      await globalThis.__ver.quieta();
    },
    rol,
    ruta,
  );
}

/** Abre el prototipo con sus datos de ejemplo. */
async function abrirPrototipo(nav, origen) {
  await nav.ir(`${origen}/prototipos/talento/index.html?${Math.random()}`);
  await nav.evaluar(
    () =>
      new Promise((listo) => {
        const mirar = () => (window.TalentoAlmacen?.estado && document.querySelector('#app')?.childElementCount ? listo(undefined) : setTimeout(mirar, 20));
        mirar();
      }),
  );
  await nav.evaluar(async () => {
    document.querySelector('[data-accion="reiniciar"]').click();
    await globalThis.__ver.quieta();
  });
}

/** Entra con una cuenta de ejemplo («» es sin cuenta) y abre una ruta. */
async function irEnPrototipo(nav, cuenta, ruta) {
  await nav.evaluar(
    async (c, r) => {
      const ver = document.querySelector('[data-cambio="ver-como"]');
      if (ver.value !== c) {
        ver.value = c;
        ver.dispatchEvent(new Event('change', { bubbles: true }));
        await globalThis.__ver.quieta();
      }
      location.hash = r;
      await globalThis.__ver.quieta();
    },
    cuenta,
    ruta,
  );
}

/** Toca, en orden, lo que tocaría la persona. Falla si algo no está. */
async function tocar(nav, ...selectores) {
  await nav.evaluar(async (lista) => {
    for (const s of lista) {
      const el = [...document.querySelectorAll(s)].find(globalThis.__ver.visible);
      if (!el) throw new Error(`No está ${s} en ${location.hash}.`);
      el.click();
      await globalThis.__ver.quieta();
    }
  }, selectores);
}

// ---------- Los casos ----------

describe('la maqueta de Talento dice lo que los requerimientos', () => {
  let servidor, celular, computadora;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    celular = await abrirChrome({ ...CELULAR, antes: AYUDAS, zona: 'America/Lima' });
    computadora = await abrirChrome({ ...COMPUTADORA, antes: AYUDAS, zona: 'America/Lima' });
  });
  after(async () => {
    await celular?.cerrar();
    await computadora?.cerrar();
    await servidor?.cerrar();
  });
  const cadaUna = () => [celular, computadora];
  const nombres = (nav) => nav.evaluar(() => window.D.negocios.flatMap((n) => [n.nombre, n.corto]));

  test('la maqueta guarda su estado con una clave que esta prueba encuentra', () => assert.ok(CLAVE_MAQUETA));

  caso('RF-TAL-07: la tarjeta de la lista pública no dice qué negocio está detrás', {}, async () => {
    const faltas = [];
    for (const [rol, ruta] of [['visita', 'avisos'], ['persona', 'avisos'], ['persona', 'guardados']]) {
      await abrirMaqueta(computadora, servidor.origen, rol, ruta);
      faltas.push(...(await computadora.evaluar(tarjetasConNegocio, '.av', await nombres(computadora))));
    }
    return faltas;
  });
  test('RF-TAL-07: buscar el nombre de un negocio no encuentra sus avisos, ni en la lista ni en el buscador rápido', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'visita', 'avisos');
    const halla = await computadora.evaluar(() => {
      const { C, D } = window;
      const porNombre = D.negocios.flatMap((n) => C.filtrar({ ...C.E.filtro, atajos: [], q: n.nombre }).map((a) => `${n.nombre}: ${a.puesto}`));
      C.A.paleta();
      const rapido = [...document.querySelectorAll('.paleta__item')].map((i) => i.innerText).filter((t) => D.negocios.some((n) => t.includes(n.nombre) && !/Negocio,/.test(t)));
      return { porNombre, rapido, filas: document.querySelectorAll('.paleta__item').length };
    });
    assert.ok(halla.filas > 0);
    assert.deepEqual([halla.porNombre, halla.rapido], [[], []]);
  });
  test('RF-TAL-07: el aviso abierto sí dice el negocio, con su insignia', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'visita', 'aviso-a1');
    const cabeza = await computadora.evaluar(() => document.querySelector('.det__cab').innerText);
    assert.match(cabeza, /Panadería/);
    assert.match(cabeza, /RUC verificado/);
  });
  test('RF-TAL-07, control: una tarjeta que dice el negocio es una falta', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'visita', 'avisos');
    await computadora.evaluar(() => document.querySelector('.av').append(`Sea parte de ${window.D.negocios[0].nombre}`));
    assert.notDeepEqual(await computadora.evaluar(tarjetasConNegocio, '.av', await nombres(computadora)), []);
  });

  caso('RF-TAL-10: Postulantes no abre ninguna ficha sola y dice que abrir una gasta una lectura', {}, async () => {
    const faltas = [];
    for (const nav of cadaUna()) {
      for (const pestanaQ of ['nuevo', 'interesa', 'todos']) {
        await abrirMaqueta(nav, servidor.origen, 'negocio', 'postulantes-a1', { pestanaQ });
        faltas.push(...(await nav.evaluar(postulantesSinAbrir, '.ficha', GASTA_LECTURA)));
      }
    }
    return faltas;
  });
  test('RF-TAL-10: cambiar de pestaña, responder o volver a Postulantes tampoco abre a nadie', async () => {
    const abierta = () => computadora.evaluar(() => document.querySelector('.ficha h2')?.innerText ?? null);
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1');
    await tocar(computadora, '[data-accion="ver-q"]');
    const quien = await abierta();
    assert.ok(quien);
    // Al responder sigue a la vista la misma persona, que ya se abrió: nunca la siguiente.
    await tocar(computadora, '[data-accion="interesa"]');
    assert.equal(await abierta(), quien);
    await tocar(computadora, '[data-accion="pestana-q"][data-v="entrevista"]');
    assert.equal(await abierta(), null);
    await tocar(computadora, '[data-accion="ver-q"]');
    await irEnMaqueta(computadora, 'negocio', 'panel');
    await irEnMaqueta(computadora, 'negocio', 'postulantes-a1');
    assert.equal(await abierta(), null);
  });
  test('RF-TAL-10, control: tocar a una persona sí abre su ficha, y abierta sola es una falta', async () => {
    for (const nav of cadaUna()) {
      await abrirMaqueta(nav, servidor.origen, 'negocio', 'postulantes-a1');
      await tocar(nav, '[data-accion="ver-q"]');
      const faltas = await nav.evaluar(postulantesSinAbrir, '.ficha', 'Una frase que nadie escribió.');
      assert.equal(faltas.length, 2, String(faltas));
    }
  });

  caso('RF-TAL-21: nada ordena ni puntúa a quien postula, y va primero quien postuló al último', {}, async () => {
    const faltas = [];
    for (const bandeja of ['lista', 'columnas']) {
      await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1', { bandeja, pestanaQ: 'todos' });
      faltas.push(...(await computadora.evaluar(puntajeUOrden)));
      faltas.push(
        ...(await computadora.evaluar((cual) => {
          const grupos = cual === 'lista' ? [document.querySelector('.bandeja .lista')] : [...document.querySelectorAll('.cols .col')];
          return grupos.flatMap((g) => {
            const dias = [...g.querySelectorAll('button[data-id]')].map((b) => window.C.E.postulantes.find((p) => p.id === b.dataset.id).hace);
            return dias.some((d, i) => i && d < dias[i - 1]) ? [`${cual}: no va de la más reciente a la más antigua (días: ${dias})`] : [];
          });
        }, bandeja)),
      );
    }
    // Y la ficha abierta tampoco cuenta los requisitos.
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1');
    await tocar(computadora, '[data-accion="ver-q"]');
    faltas.push(...(await computadora.evaluar(puntajeUOrden)));
    return faltas;
  });
  test('RF-TAL-21, control: un «2 de 3 requisitos» y un «Ordenar por» son dos faltas', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'mis-avisos');
    assert.deepEqual(await computadora.evaluar(puntajeUOrden), []);
    await computadora.evaluar(() => document.querySelector('#app main').append('Ordenar por. 2 de 3 requisitos.'));
    assert.equal((await computadora.evaluar(puntajeUOrden)).length, 2);
  });

  caso('RF-TAL-19: cada pantalla, con cada papel, lleva la firma entera, la línea privada y el libro', {}, async () => {
    const faltas = [];
    for (const [nav, { ancho }] of [[celular, CELULAR], [computadora, COMPUTADORA]]) {
      await abrirMaqueta(nav, servidor.origen, 'visita', 'avisos');
      const pantallas = await nav.evaluar(() => Object.entries(window.C.RUTAS).flatMap(([ruta, r]) => r.roles.map((rol) => [rol, r.p ? `${ruta}-${r.p}` : ruta])));
      assert.ok(pantallas.length > 25, `solo encontré ${pantallas.length} pantallas`);
      for (const [rol, ruta] of pantallas) {
        await irEnMaqueta(nav, rol, ruta);
        faltas.push(...(await nav.evaluar(marcoCompleto, `${ancho} px, ${rol}, ${ruta}`, LINEA_PRIVADA)));
      }
      // Antes de dar su código, el equipo de Coddvisor ve una sola pantalla.
      await abrirMaqueta(nav, servidor.origen, 'equipo', 'cifras');
      faltas.push(...(await nav.evaluar(marcoCompleto, `${ancho} px, equipo sin código`, LINEA_PRIVADA)));
    }
    return faltas;
  });
  test('RF-TAL-19, control: sin el libro, con media firma o sin la línea, son faltas', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'avisos');
    await celular.evaluar(() => {
      document.querySelector('footer .libro').remove();
      for (const s of document.querySelectorAll('.cab-v__marca span:not(.marca-producto)')) s.remove();
    });
    const faltas = await celular.evaluar(marcoCompleto, 'control', 'Una línea que nadie escribió.');
    for (const falta of ['el libro', 'la firma dice', 'línea de servicio privado']) assert.ok(faltas.some((f) => f.includes(falta)), `${falta}: ${faltas}`);
  });

  caso('RF-TAL-12: responder a una persona no ofrece «Deshacer»', {}, async () => {
    const faltas = [];
    const desdeCero = () => abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1');
    await desdeCero();
    await tocar(computadora, '[data-accion="ver-q"]', '[data-accion="interesa"]');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'que le interesa')));
    await desdeCero();
    await tocar(computadora, '[data-accion="ver-q"]', '[data-accion="no-sigue"]', '[data-accion="no-sigue-si"]');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Respuesta enviada a')));
    await desdeCero();
    await tocar(computadora, '[data-cambio="elegir-todos"]', '[data-accion="lote-no"]', '[data-accion="no-sigue-si"]');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Respuesta enviada a')));
    // Quien ya recibió su respuesta: la ficha tampoco la deshace con otro botón.
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1', { pestanaQ: 'no' });
    await tocar(computadora, '[data-accion="ver-q"]');
    faltas.push(...(await computadora.evaluar(vueltasAtras, 'la ficha de quien no sigue')));
    return faltas;
  });
  caso('RF-TAL-09: retirar una postulación no ofrece «Deshacer»', {}, async () => {
    await abrirMaqueta(computadora, servidor.origen, 'persona', 'postulacion-p1');
    await tocar(computadora, '[data-accion="retirar"]', '[data-accion="retirar-si"]');
    return computadora.evaluar(mensajePasajero, 'Retiró su postulación');
  });
  test('RF-TAL-09 y RF-TAL-12, control: un mensaje que sí se deshace es una falta', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'persona', 'avisos');
    // Quitar un guardado no le llega a nadie: ese sí lleva «Deshacer» (decisión 10 del plan).
    await tocar(computadora, '.av [data-accion="guardar"][aria-pressed="true"]');
    assert.deepEqual(await computadora.evaluar(mensajePasajero, 'Lo quitó de guardados'), ['«Lo quitó de guardados» ofrece Deshacer']);
    await computadora.evaluar(() => document.querySelector('#app main').append(Object.assign(document.createElement('button'), { textContent: 'Volver a considerar' })));
    assert.equal((await computadora.evaluar(vueltasAtras, 'control')).length, 1);
  });
});

describe('la maqueta de Talento cumple las bases', () => {
  let servidor, celular, computadora;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    celular = await abrirChrome({ ...CELULAR, antes: AYUDAS, zona: 'America/Lima' });
    computadora = await abrirChrome({ ...COMPUTADORA, antes: AYUDAS, zona: 'America/Lima' });
  });
  after(async () => {
    await celular?.cerrar();
    await computadora?.cerrar();
    await servidor?.cerrar();
  });

  /** Recorre una vez cada pantalla, con cada papel y en los dos tamaños, y cada menú, panel y diálogo que abre. */
  let recorrido;
  const recorrer = () => (recorrido ??= (async () => {
    const todas = { toque: [], sombra: [], enlace: [], letra: [], radio: [], movimiento: [], pestana: [] };
    let capas = 0;
    const sumar = (faltas) => { for (const [regla, l] of Object.entries(faltas)) todas[regla].push(...l); };
    for (const [nav, { ancho }] of [[celular, CELULAR], [computadora, COMPUTADORA]]) {
      const vistos = new Set();
      await abrirMaqueta(nav, servidor.origen, 'visita', 'avisos');
      const pantallas = await nav.evaluar(() => Object.entries(window.C.RUTAS).flatMap(([ruta, r]) => r.roles.map((rol) => [rol, r.p ? `${ruta}-${r.p}` : ruta])));
      const abrir = async (rol, ruta, estado) => {
        await abrirMaqueta(nav, servidor.origen, rol, rol === 'equipo' && !estado ? 'cifras' : ruta, estado);
        if (rol === 'equipo' && !estado) await irEnMaqueta(nav, rol, ruta);
        await nav.evaluar(() => { window.print = () => {}; window.open = () => null; });
      };
      for (const [rol, ruta, estado] of [...pantallas, ['negocio', 'postulantes-a1', { bandeja: 'columnas' }], ['negocio', 'postulantes-a1', { selQ: 'q2' }]]) {
        await abrir(rol, ruta, estado);
        const donde = `${ancho} px, ${rol}, ${ruta}`;
        sumar(await nav.evaluar(faltasDeBases, donde, MEDIDAS));
        const acciones = await nav.evaluar(() => [...new Set([...document.querySelectorAll('#app [data-accion]')].filter(globalThis.__ver.visible).map((b) => b.dataset.accion))]);
        for (const accion of acciones) {
          // Cada acción se prueba una vez por papel: lo que abre no depende de la pantalla.
          if (accion === 'salir' || vistos.has(`${rol} ${accion}`)) continue;
          vistos.add(`${rol} ${accion}`);
          await abrir(rol, ruta, estado);
          const abrio = await nav.evaluar(async (a) => {
            [...document.querySelectorAll(`#app [data-accion="${a}"]`)].find(globalThis.__ver.visible)?.click();
            await globalThis.__ver.quieta();
            return !!document.querySelector('#capas > *, #fuera > *');
          }, accion);
          if (!abrio) continue;
          capas += 1;
          sumar(await nav.evaluar(faltasDeBases, `${donde}, al tocar «${accion}»`, MEDIDAS));
        }
      }
    }
    assert.ok(capas > 30, `solo abrí ${capas} menús, paneles y diálogos`);
    return todas;
  })());

  const reglas = [
    ['EX-08 y EX-18: lo que se toca mide 48 px de alto', 'toque', /px de (alto|ancho)$/],
    ['EX-17: nada lleva sombra en reposo', 'sombra', /sombra en reposo/],
    ['EX-18: un enlace va subrayado', 'enlace', /no va subrayado/],
    ['EX-17: las letras, sus tamaños y sus pesos son los comunes', 'letra', /mide [\d.]+ px$|pesa \d+$|usa la letra/],
    ['EX-17: los radios son los comunes', 'radio', /tiene un radio/],
    ['EX-17: los movimientos son los comunes', 'movimiento', /cambia (en|con)|se anima|mueve |suelto$/],
    ['EX-26: en el celular hay siempre una pestaña marcada, y solo una', 'pestana', /pestañas marcadas/],
  ];
  for (const [nombre, regla, por] of reglas) {
    caso(nombre, {}, async () => {
      const faltas = (await recorrer())[regla];
      return regla === 'movimiento' ? [...faltas, ...movimientosSueltos(leer('prototipos/talento-rediseno/estilo.css'))] : faltas;
    });
  }

  test('las bases, control: una pieza mal hecha sale en cada regla', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'avisos');
    const antes = await celular.evaluar(faltasDeBases, 'control', MEDIDAS);
    await celular.evaluar(() => {
      const mala = document.createElement('a');
      mala.className = 'mala';
      mala.href = '#avisos';
      mala.textContent = 'Un enlace mal hecho';
      mala.style.cssText = 'display:inline-block;height:20px;text-decoration:none;font:700 15px Arial;border-radius:3px;transition:width 300ms linear;background:none';
      const sombra = document.createElement('div');
      sombra.className = 'mala';
      sombra.textContent = 'Una caja con sombra';
      sombra.style.boxShadow = '0 1px 2px black';
      document.querySelector('#app main').append(mala, sombra);
      for (const t of document.querySelectorAll('.tabs-cel [aria-current]')) t.removeAttribute('aria-current');
    });
    const despues = await celular.evaluar(faltasDeBases, 'control', MEDIDAS);
    for (const regla of Object.keys(despues)) {
      const nuevas = despues[regla].filter((f) => !antes[regla].includes(f));
      assert.ok(nuevas.length > 0, `la regla «${regla}» no vio la pieza mala`);
    }
    assert.equal(movimientosSueltos('.a { transition: color 180ms var(--ease); }\n.b { animation: x var(--m-in) linear; }').length, 2);
    assert.deepEqual(movimientosSueltos(':root { --m-in: 150ms; }\n.a { transition: color var(--m-in) var(--ease); }\n.gato-error__ala { animation: x .09s linear; }\n.f { background: linear-gradient(90deg, red, blue); }'), []);
  });
});

describe('el prototipo de talento.coddvisor.com dice lo que los requerimientos', () => {
  let servidor, celular, computadora;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    celular = await abrirChrome({ ...CELULAR, antes: AYUDAS, zona: 'America/Lima' });
    computadora = await abrirChrome({ ...COMPUTADORA, antes: AYUDAS, zona: 'America/Lima' });
  });
  after(async () => {
    await celular?.cerrar();
    await computadora?.cerrar();
    await servidor?.cerrar();
  });
  const cadaUna = () => [celular, computadora];
  const nombres = (nav) => nav.evaluar(() => window.TalentoAlmacen.estado.empresas.map((e) => e.nombre));
  const FICHA = '.persona-grande, [data-deslizar]';

  caso('RF-TAL-07: la tarjeta de la lista pública no dice qué negocio está detrás', {}, async () => {
    const faltas = [];
    await abrirPrototipo(computadora, servidor.origen);
    for (const [cuenta, ruta] of [['', '/'], ['c-post', '/'], ['c-post', '/guardados']]) {
      // La cuenta de ejemplo no guardó ninguno: se guarda el primero de la lista.
      if (ruta === '/guardados') await tocar(computadora, '.av [data-accion="guardar-aviso"]');
      await irEnPrototipo(computadora, cuenta, ruta);
      faltas.push(...(await computadora.evaluar(tarjetasConNegocio, '.av', await nombres(computadora))));
    }
    return faltas;
  });
  test('RF-TAL-07: buscar el nombre de un negocio no encuentra sus avisos', async () => {
    await abrirPrototipo(computadora, servidor.origen);
    await irEnPrototipo(computadora, '', '/');
    const buscar = (q) =>
      computadora.evaluar(async (texto) => {
        const campo = document.querySelector('#buscar-q');
        campo.value = texto;
        campo.form.requestSubmit();
        await globalThis.__ver.quieta();
        return { puesto: document.querySelector('#buscar-q').value, avisos: document.querySelectorAll('.av').length };
      }, q);
    // «Don Pancho» es de un minimarket con avisos abiertos; ningún puesto lo lleva.
    assert.deepEqual(await buscar('Don Pancho'), { puesto: 'Don Pancho', avisos: 0 });
    // Control: la misma búsqueda sí encuentra por el puesto.
    assert.ok((await buscar('caja')).avisos > 0);
  });
  test('RF-TAL-07: el aviso abierto sí dice el negocio', async () => {
    await abrirPrototipo(computadora, servidor.origen);
    await irEnPrototipo(computadora, '', '/aviso/a1');
    const dice = await computadora.evaluar(() => document.querySelector('#app main, #app').innerText.includes(window.TalentoAlmacen.empresa(window.TalentoAlmacen.aviso('a1').empresaId).nombre));
    assert.ok(dice);
  });

  caso('RF-TAL-10: Postulantes no abre ninguna ficha sola y dice que abrir una gasta una lectura', {}, async () => {
    const faltas = [];
    for (const nav of cadaUna()) {
      await abrirPrototipo(nav, servidor.origen);
      await irEnPrototipo(nav, 'c-emp', '/empresa/aviso/a1');
      faltas.push(...(await nav.evaluar(postulantesSinAbrir, FICHA, GASTA_LECTURA)));
    }
    return faltas;
  });

  caso('RF-TAL-21: nada ordena ni puntúa a quien postula, y va primero quien postuló al último', {}, async () => {
    const faltas = [];
    await abrirPrototipo(computadora, servidor.origen);
    await irEnPrototipo(computadora, 'c-emp', '/empresa/aviso/a1');
    faltas.push(...(await computadora.evaluar(puntajeUOrden)));
    faltas.push(
      ...(await computadora.evaluar(() =>
        [...document.querySelectorAll('.columna-tablero')].flatMap((c) => {
          const dias = [...c.querySelectorAll('[data-accion="ver"]')].map((b) => window.TalentoAlmacen.postulacion(b.dataset.pid).fecha);
          return dias.some((d, i) => i && d > dias[i - 1]) ? [`${c.getAttribute('aria-label')}: no va de la más reciente a la más antigua (${dias})`] : [];
        }),
      )),
    );
    return faltas;
  });

  caso('RF-TAL-19: cada pantalla, con cada cuenta, lleva la firma entera, la línea privada y el libro', {}, async () => {
    const faltas = [];
    assert.ok(PANTALLAS_DEL_PROTOTIPO.length > 60, `solo encontré ${PANTALLAS_DEL_PROTOTIPO.length} pantallas`);
    for (const [nav, { ancho }] of [[celular, CELULAR], [computadora, COMPUTADORA]]) {
      await abrirPrototipo(nav, servidor.origen);
      for (const { cuenta, ruta } of PANTALLAS_DEL_PROTOTIPO) {
        await irEnPrototipo(nav, cuenta, ruta);
        faltas.push(...(await nav.evaluar(marcoCompleto, `${ancho} px, ${cuenta || 'sin cuenta'}, ${ruta}`, LINEA_PRIVADA)));
      }
    }
    return faltas;
  });

  caso('RF-TAL-12: responder a una persona no ofrece «Deshacer»', {}, async () => {
    const faltas = [];
    const nuevaDeA1 = async () => {
      await abrirPrototipo(computadora, servidor.origen);
      const pid = await computadora.evaluar(() => window.TalentoAlmacen.postulacionesDeAviso('a1').find((p) => window.TalentoAlmacen.lecturaDe(p) === 'nueva').id);
      await irEnPrototipo(computadora, 'c-emp', `/empresa/postulante/${pid}`);
      return pid;
    };
    const gesto = (cual) => `#app [data-accion="gesto"][data-gesto="${cual}"]`;
    const enviar = (form) => computadora.evaluar(async (s) => {
      const f = document.querySelector(s);
      const motivo = f.querySelector('input[name="motivo"]');
      if (motivo) motivo.checked = true;
      for (const c of f.querySelectorAll('[required]')) if (!c.value) c.value = 'Rosa';
      f.requestSubmit();
      await globalThis.__ver.quieta();
    }, `#dialogo form[data-form="${form}"]`);
    await nuevaDeA1();
    await tocar(computadora, gesto('interesa'));
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Le avisamos a')));
    await tocar(computadora, gesto('entrevista'));
    await enviar('entrevista');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Le enviamos la invitación a')));
    await nuevaDeA1();
    await tocar(computadora, gesto('reserva'));
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Le ofrecimos a')));
    await nuevaDeA1();
    await tocar(computadora, gesto('descartado'));
    faltas.push(...(await computadora.evaluar(() => (/puede deshacerlo/.test(document.querySelector('#dialogo').innerText) ? ['el diálogo de «Esta vez no» promete deshacerlo'] : []))));
    await enviar('descarte');
    faltas.push(...(await computadora.evaluar(mensajePasajero, 'Le enviamos un mensaje amable a')));
    faltas.push(...(await computadora.evaluar(vueltasAtras, 'la ficha de quien no sigue')));
    await irEnPrototipo(computadora, 'c-emp', '/empresa/aviso/a1');
    faltas.push(...(await computadora.evaluar(vueltasAtras, 'el tablero')));
    return faltas;
  });
  caso('RF-TAL-09: retirar una postulación no ofrece «Deshacer»', {}, async () => {
    await abrirPrototipo(computadora, servidor.origen);
    await irEnPrototipo(computadora, 'c-post', '/postulacion/q1');
    await tocar(computadora, '#app [data-accion="retirar"]');
    await computadora.evaluar(async () => {
      const f = document.querySelector('#dialogo form[data-form="retiro"]');
      f.querySelector('input[name="motivo"]').checked = true;
      f.requestSubmit();
      await globalThis.__ver.quieta();
    });
    return computadora.evaluar(mensajePasajero, 'Retiró su postulación');
  });
});
