// La maqueta de Talento (prototipos/talento-rediseno) dice lo mismo que los
// requerimientos aprobados. (Cambio del 23-dic-2026: antes también se revisaba el
// prototipo anterior, prototipos/talento, que ya no se publica ni se cambia.) Son los seis puntos de la sección 5 de R12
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

/** Los textos de la web de verdad: la maqueta dice lo mismo, con las mismas palabras. */
const TEXTOS = {
  ...JSON.parse(leer('paquetes/textos/catalogo/es-PE/talento.json')),
  ...JSON.parse(leer('paquetes/textos/catalogo/es-PE/talento-negocio.json')),
  ...JSON.parse(leer('paquetes/textos/catalogo/es-PE/talento-cuenta.json')),
};
const TEXTOS_DE_IDENTIDAD = JSON.parse(leer('paquetes/textos/catalogo/es-PE/identidad.json'));
/** La línea de servicio privado (RF-TAL-19). */
const LINEA_PRIVADA = TEXTOS['talento.marco.linea_privada'];
/** Lo que se dice antes de abrir una ficha (RF-TAL-10). */
const GASTA_LECTURA = TEXTOS['talento.postulantes.gasta'];
/** Lo único que ofrece «Deshacer» en la maqueta: cosas propias de quien las toca. */
const MAQUETA_DESHACE = ['cv-borrar-y-empezar', 'guardar', 'quitar-busqueda', 'quitarTrabajo', 'renovar', 'sede-quitar'];
/** La clave del estado guardado sube de número con la maqueta: se lee de ella. */
const CLAVE_MAQUETA = /'(talento-maqueta-\d+)'/.exec(leer('prototipos/talento-rediseno/nucleo.js'))?.[1];

const CELULAR = { ancho: 360, alto: 780 };
const COMPUTADORA = { ancho: 1280, alto: 860 };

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
  // Que una persona lo pueda leer: ni tapado, ni transparente, ni recortado a un punto.
  hojaCon: (raiz, texto) => [...raiz.querySelectorAll('*')].filter((n) => globalThis.__ver.plano(n.textContent).includes(texto)).pop(),
  seLee(raiz, texto) {
    const v = globalThis.__ver;
    const hoja = v.hojaCon(raiz, texto);
    if (!hoja || !v.visible(hoja) || !hoja.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const e = getComputedStyle(hoja);
    if (/, 0\\)$/.test(e.color) || Number.parseFloat(e.fontSize) < 10) return false;
    for (let n = hoja; n && n !== document.body; n = n.parentElement) {
      const suyo = getComputedStyle(n), caja = n.getBoundingClientRect();
      if (suyo.clipPath !== 'none' || /^rect\\(/.test(suyo.clip) || (suyo.overflow === 'hidden' && (caja.width <= 1 || caja.height <= 1))) return false;
    }
    return true;
  },
  plano: (t) => String(t ?? '').replace(/\\s+/g, ' ').trim(),
  // EX-18, el botón discreto: un ícono y su palabra en el gris del texto, sin relleno, sin borde y sin subrayado, de
  // 48 px de alto. Devuelve lo que le falta para serlo: sin su ícono, más bajo o en azul, es un enlace suelto y se subraya.
  leFaltaParaDiscreto(el, alto) {
    const v = globalThis.__ver, e = getComputedStyle(el), falta = [];
    if (![...el.querySelectorAll('svg')].some(v.visible)) falta.push('no lleva ícono');
    if (!v.plano(el.innerText)) falta.push('no lleva su palabra');
    if (e.textDecorationLine.includes('underline')) falta.push('va subrayado');
    if (e.backgroundColor !== 'rgba(0, 0, 0, 0)' || e.borderTopWidth !== '0px' || e.boxShadow !== 'none') falta.push('lleva relleno o borde');
    if (el.getBoundingClientRect().height < alto - 0.5) falta.push('mide ' + Math.round(el.getBoundingClientRect().height) + ' px de alto');
    const muestra = el.appendChild(document.createElement('i'));
    muestra.style.color = 'var(--texto-2)';
    if (e.color !== getComputedStyle(muestra).color) falta.push('no va en el gris del texto');
    muestra.remove();
    return falta;
  },
  // Quieta: la ruta ya no cambia y ningún panel sigue saliendo. Un panel que se cierra tarda hasta 160 ms en irse
  // del todo; si la prueba sigue antes, el panel nuevo convive con el viejo y sus mismos «id» se leen del viejo.
  // Se espera la condición (que no quede ninguno), no un tiempo.
  quieta: async () => {
    for (;;) {
      const antes = location.hash;
      await new Promise((r) => setTimeout(r, 0));
      await new Promise((r) => requestAnimationFrame(() => r()));
      if (location.hash === antes && !document.querySelector('.cerrando')) return;
    }
  },
};`;

/** RF-TAL-07: ninguna tarjeta de la lista dice qué negocio está detrás: ni su nombre, ni su insignia, ni en voz alta. */
function tarjetasConNegocio(selector, nombres) {
  const { plano, visible } = globalThis.__ver;
  const igual = (t) => plano(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const tarjetas = [...document.querySelectorAll(selector)].filter(visible);
  if (!tarjetas.length) return [`no hay ninguna tarjeta (${selector}) en ${location.hash}`];
  return tarjetas.flatMap((t) => {
    const voz = [t, ...t.querySelectorAll('*')].flatMap((n) => ['aria-label', 'title', 'alt'].map((x) => n.getAttribute(x) ?? ''));
    // Cada texto por separado: pegados, «ayer» y «RUC» se leerían «ayerRUC».
    const suelto = [t, ...t.querySelectorAll('*')].flatMap((n) => [...n.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent));
    const dice = igual([t.innerText, ...suelto, ...voz].join(' '));
    const faltas = nombres.filter((n) => dice.includes(igual(n))).map((n) => `${location.hash}: una tarjeta dice «${n}»`);
    if (/\bruc\b|verificad/.test(dice)) faltas.push(`${location.hash}: una tarjeta lleva la insignia del negocio`);
    return faltas;
  });
}

/** RF-TAL-10: la lista de postulantes no trae ninguna ficha abierta, y antes de abrir dice que gasta una lectura. */
async function postulantesSinAbrir(ficha, gasta) {
  const { visible, seLee, hojaCon } = globalThis.__ver;
  const faltas = [];
  const app = document.querySelector('#app');
  // Algunas piezas aparecen al llegar a ellas: se baja hasta la frase y se espera a que termine de entrar.
  hojaCon(app, gasta)?.scrollIntoView({ block: 'center', behavior: 'instant' });
  for (let i = 0; i < 60 && hojaCon(app, gasta) && !seLee(app, gasta); i++) await new Promise((listo) => setTimeout(listo, 20));
  if ([...document.querySelectorAll(ficha)].some(visible)) faltas.push(`${location.hash}: hay una ficha abierta sin tocarla`);
  if (!seLee(app, gasta)) faltas.push(`${location.hash}: no dice que abrir una ficha gasta una lectura`);
  return faltas;
}

/** RF-TAL-21: nada ordena ni puntúa a quien postula. */
function puntajeUOrden() {
  const { plano } = globalThis.__ver;
  const textos = [document.querySelector('#app'), document.querySelector('#capas')].filter(Boolean).map((n) => plano(n.innerText)).join(' ');
  const faltas = [];
  const ordena = [...document.querySelectorAll('#app select, #app [data-accion*="orden"]')].some((n) => /orden|requisito|puntaj/i.test(`${n.getAttribute('data-cambio')} ${n.getAttribute('data-accion')} ${n.textContent}`));
  if (ordena || /Ordenar (por|a)\b/i.test(textos)) faltas.push(`${location.hash}: ofrece ordenar a las personas`);
  for (const patron of [/\d+ de \d+ requisitos?/i, /(requisitos?|cumple|completó|busca):? (con )?\d+ de \d+/i, /\d+ ?% (de )?(coincid|compatib|afin)/i, /puntaje|mejor(es)? candidat/i]) {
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
  if (!globalThis.__ver.seLee(cabecera, linea)) faltas.push(`${donde}: la cabecera no lleva la línea de servicio privado`);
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
async function vueltasAtras(donde) {
  await new Promise((listo) => setTimeout(listo, 50));
  return [...document.querySelectorAll('#app button, #capas button')]
    // El mensaje pasajero tiene su propio caso.
    .filter((b) => globalThis.__ver.visible(b) && !b.closest('.toast, #flotante'))
    .map((b) => globalThis.__ver.plano(b.innerText))
    .filter((t) => /deshacer|volver a considerar|cambiar (mi|la|su) respuesta|anular/i.test(t))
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
      if (/drop-shadow/.test(p.filter) && !el.matches(FLOTA)) anotar('sombra', el, 'lleva con un filtro una sombra en reposo');
      if (capas.some((c) => !c.includes('inset')) && !el.matches(FLOTA) && el !== document.activeElement) anotar('sombra', el, `lleva sombra en reposo (${p.boxShadow.slice(0, 60)})`);
    }
    // EX-18: un enlace suelto se subraya. Un botón, una tarjeta, un menú o una fila con su título se reconocen por su forma,
    // y un botón discreto, por su ícono, su palabra y sus 48 px (cambio del 23-dic-2026, R36).
    if (el.matches('a, .enlace, summary') && el.innerText?.trim() && !el.closest('nav, .menu') && !el.querySelector('b, h3, img, .avatar') && !tieneForma(el)) {
      const tarjeta = estirado(el);
      const enTarjeta = tarjeta && getComputedStyle(tarjeta).borderTopWidth !== '0px';
      const discreto = globalThis.__ver.leFaltaParaDiscreto(el, medidas.alto).length === 0;
      if (!enTarjeta && !discreto && !e.textDecorationLine.includes('underline')) anotar('enlace', el, `no va subrayado («${el.innerText.trim().slice(0, 30)}»)`);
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
    // Si la pantalla tiene su propia pestaña, es esa la marcada.
    const { C } = window, ruta = C?.leer().ruta;
    const suyas = [...barra.querySelectorAll('a')].filter((a) => C?.leer(a.getAttribute('href').slice(1)).ruta === ruta);
    if (suyas.length && !suyas.some((a) => a.hasAttribute('aria-current'))) anotar('pestana', barra, 'no tiene la suya entre las pestañas marcadas');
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

/** Trae la lista entera: toca «Ver más» hasta que el botón se va. Una lista corta no lo tiene. Corre dentro de la página. */
async function hastaElFinal(accion) {
  for (let i = 0; i < 50; i++) {
    const mas = document.querySelector(`#app [data-accion="${accion}"]`);
    if (!mas) return;
    mas.click();
    await globalThis.__ver.quieta();
  }
  throw new Error(`«${accion}» no se va en ${location.hash}: la lista no termina.`);
}

/** Le da a la pantalla de la maqueta un ancho exacto, sin cambiar el de la ventana. Corre dentro de la página. */
async function anchoDelMarco(ancho) {
  const marco = document.getElementById('marco');
  marco.style.width = `${ancho}px`;
  // El marco lleva borde: se le suma lo que haga falta para que su contenido mida lo pedido.
  marco.style.width = `${ancho + (marco.offsetWidth - marco.clientWidth)}px`;
  await globalThis.__ver.quieta();
}

/** Abre la maqueta de cero con su pantalla de un ancho exacto. */
async function abrirEnMarco(nav, origen, rol, ruta, { ancho = 1440, tema = 'claro' } = {}) {
  await abrirMaqueta(nav, origen, rol, ruta, { vista: ancho < 760 ? 'cel' : 'compu', tema });
  await nav.evaluar(anchoDelMarco, ancho);
}

/** Lo que se lee de la primera pieza a la vista. «» si no hay ninguna. */
const leerDe = (nav, selector) => nav.evaluar((s) => {
  const el = [...document.querySelectorAll(s)].find(globalThis.__ver.visible);
  return el ? globalThis.__ver.plano(el.innerText) : '';
}, selector);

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
    for (const nav of cadaUna()) for (const [rol, ruta] of [['visita', 'avisos'], ['persona', 'avisos'], ['persona', 'guardados']]) {
      await abrirMaqueta(nav, servidor.origen, rol, ruta);
      await nav.evaluar(hastaElFinal, 'mas-trabajos');
      faltas.push(...(await nav.evaluar(tarjetasConNegocio, '.av', await nombres(nav))));
    }
    // La portada de la visita tampoco nombra ningún negocio. Sí dice «su RUC»: les habla a quienes tienen uno.
    await abrirMaqueta(computadora, servidor.origen, 'visita', 'avisos');
    const portada = await computadora.evaluar(() => document.querySelector('.portada-v').innerText);
    faltas.push(...(await nombres(computadora)).filter((n) => portada.includes(n)).map((n) => `la portada dice «${n}»`));
    // La tarjeta de ejemplo del Inicio la ve quien ya entró y todavía no postula: sale de un aviso de la lista.
    await abrirMaqueta(computadora, servidor.origen, 'persona', 'avisos', { postulaciones: [] });
    faltas.push(...(await computadora.evaluar(tarjetasConNegocio, '.flota', await nombres(computadora))));
    return faltas;
  });
  test('RF-TAL-07: buscar el nombre de un negocio no encuentra sus avisos, ni en la lista ni en el buscador rápido', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'visita', 'avisos');
    const halla = await computadora.evaluar(() => {
      const { C, D } = window;
      // Desde R31 la lista no se busca escribiendo: solo se elige un oficio y un distrito de su lista (RF-TAL-40). Ningún campo
      // recibe un nombre de negocio, y si uno llega como oficio o como distrito, no es de la lista y no trae ningún aviso.
      const campos = [...document.querySelectorAll('#app form[role="search"] input:not([type="hidden"]), #app form[role="search"] textarea')].map((c) => c.id);
      const porNombre = D.negocios.flatMap((n) => [n.nombre, n.corto].flatMap((q) => [{ oficio: q }, { distrito: q }].flatMap((f) => C.filtrar(f).map((a) => `${q}: ${a.puesto}`))));
      C.A.paleta();
      const rapido = [...document.querySelectorAll('.paleta__item')].map((i) => i.innerText).filter((t) => D.negocios.some((n) => t.includes(n.nombre) && !/Negocio,/.test(t)));
      return { campos, porNombre, rapido, filas: document.querySelectorAll('.paleta__item').length };
    });
    assert.ok(halla.filas > 0);
    // El único campo que se escribe es el del distrito, y solo ofrece distritos de la lista oficial.
    assert.deepEqual(halla.campos, ['bl-distrito']);
    assert.deepEqual([halla.porNombre, halla.rapido], [[], []]);
  });
  test('RF-TAL-07: el aviso abierto sí dice el negocio, con su insignia', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'visita', 'aviso-a1');
    const cabeza = await computadora.evaluar(() => document.querySelector('.det__cab').innerText);
    assert.match(cabeza, /Panadería/);
    assert.match(cabeza, /RUC activo y habido/);
  });
  test('RF-TAL-31: el cartel lleva el nombre del negocio, salvo con RUC de persona natural', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1');
    const nombreEnElCartel = await computadora.evaluar(() => {
      const { C, D } = window;
      // Un aviso de cada negocio: el nombre sale según su RUC, no según si ya se verificó.
      return D.negocios.map((n) => {
        const aviso = D.avisos.find((a) => a.negocio === n.id);
        if (!aviso) return null;
        C.A.cartel({ dataset: { id: aviso.id } });
        const lleva = Boolean([...document.querySelectorAll('#cartel')].at(-1)?.querySelector('.cartel__nombre'));
        return { negocio: n.id, personaNatural: Boolean(n.rucDePersonaNatural), lleva };
      }).filter(Boolean);
    });
    // Los datos de la maqueta traen los dos casos, para que la regla se vea.
    assert.ok(nombreEnElCartel.some((c) => c.personaNatural));
    assert.ok(nombreEnElCartel.some((c) => !c.personaNatural));
    assert.deepEqual(nombreEnElCartel.filter((c) => c.lleva === c.personaNatural), []);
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
  test('RF-TAL-10: sin abrirla, ni la lista, ni las columnas ni el buscador rápido nombran a quien postula; abierta, su tarjeta sí', async () => {
    for (const bandeja of ['lista', 'columnas']) {
      await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1', { bandeja, pestanaQ: 'todos' });
      const hallados = await computadora.evaluar(() => {
        const { C } = window;
        const antes = document.querySelector('#app').innerText;
        // El buscador rápido muestra pocos resultados: cada nombre se escribe, como lo haría la persona.
        C.A.paleta();
        const campo = document.querySelector('.paleta input');
        const buscar = (texto) => {
          campo.value = texto;
          campo.dispatchEvent(new Event('input', { bubbles: true }));
          return [...document.querySelectorAll('.paleta__item')].map((i) => i.innerText);
        };
        if (!buscar('Mis avisos').length) throw new Error('El buscador rápido no encuentra ni una pantalla.');
        const nombradas = C.E.postulantes.filter((p) => antes.includes(p.nombre)).map((p) => p.id);
        return {
          sinAbrir: C.E.postulantes.filter((p) => p.abierta == null && nombradas.includes(p.id)).map((p) => p.nombre),
          enElBuscador: C.E.postulantes.filter((p) => buscar(p.nombre).length).map((p) => p.nombre),
          abiertasConNombre: nombradas.length,
        };
      });
      assert.deepEqual([hallados.sinAbrir, hallados.enElBuscador], [[], []], bandeja);
      assert.ok(hallados.abiertasConNombre > 0, `${bandeja}: ninguna tarjeta abierta dice el nombre`);
    }
  });
  test('RF-TAL-10: si el aviso tiene varias opciones de pago, cada fila dice a cuál postuló; con una, ninguna', async () => {
    const LAS_DOS = [
      'Postuló a S/ 1,250 a S/ 1,450 al mes, 48 horas por semana, en 6 días',
      'Postuló a S/ 80 por día, 24 horas por semana, en 3 días',
    ];
    // innerText: solo cuenta lo que se ve. El espacio que no se corta de «S/» se iguala.
    const lasFilas = (nav) => nav.evaluar(() => [...document.querySelectorAll('.pl__btn, .tarjeta-q__abrir')]
      .map((f) => f.innerText.replace(/\s+/g, ' ')));
    for (const nav of cadaUna()) for (const bandeja of ['lista', 'columnas']) {
      const donde = `${bandeja}, ${nav === celular ? 'celular' : 'computadora'}`;
      await abrirMaqueta(nav, servidor.origen, 'negocio', 'postulantes-a1', { bandeja, pestanaQ: 'todos' });
      const filas = await lasFilas(nav);
      assert.ok(filas.length > 0, donde);
      assert.deepEqual(filas.filter((f) => LAS_DOS.filter((o) => f.includes(o)).length !== 1), [], donde);
      assert.ok(LAS_DOS.every((o) => filas.some((f) => f.includes(o))), `${donde}: todas dicen la misma`);
      await nav.evaluar(() => { const a = window.C.aviso('a1'); a.opciones = a.opciones.slice(0, 1); window.C.render(); });
      assert.deepEqual((await lasFilas(nav)).filter((f) => f.includes('Postuló a')), [], `${donde}: con una sola opción`);
    }
  });
  test('RF-TAL-10: volver a cargar la página tampoco abre a nadie', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1', { selQ: 'q2' });
    assert.equal(await computadora.evaluar(() => document.querySelectorAll('.ficha').length), 0);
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
            const dias = [...g.querySelectorAll('[data-accion^="ver-q"]')].map((b) => window.C.E.postulantes.find((p) => p.id === b.dataset.id).hace);
            return dias.some((d, i) => i && d < dias[i - 1]) ? [`${cual}: no va de la más reciente a la más antigua (días: ${dias})`] : [];
          });
        }, bandeja)),
      );
    }
    // Están todas, página por página: no se esconde a nadie por lo que le falta.
    await abrirMaqueta(computadora, servidor.origen, 'negocio', 'postulantes-a1', { pestanaQ: 'todos' });
    await computadora.evaluar(hastaElFinal, 'mas-postulaciones');
    faltas.push(...(await computadora.evaluar(() => {
      const ve = new Set([...document.querySelectorAll('.bandeja .lista button[data-id]')].map((b) => b.dataset.id));
      return window.C.E.postulantes.filter((p) => (p.aviso ?? 'a1') === 'a1' && !ve.has(p.id)).map((p) => `la lista esconde a ${p.nombre}`);
    })));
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
    // También desde la tarjeta, sin abrir la ficha.
    await desdeCero();
    await tocar(computadora, '[data-accion="responder-q"]', '[data-accion="para-la-proxima"]');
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
    const faltas = await computadora.evaluar(mensajePasajero, 'Retiró su postulación');
    return [...faltas, ...(await computadora.evaluar(vueltasAtras, 'la postulación retirada'))];
  });
  test('RF-TAL-09 y RF-TAL-12, control: un mensaje que sí se deshace es una falta', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'persona', 'avisos');
    // Quitar un guardado no le llega a nadie: ese sí lleva «Deshacer» (decisión 10 del plan).
    await tocar(computadora, '.av [data-accion="guardar"][aria-pressed="true"]');
    assert.deepEqual(await computadora.evaluar(mensajePasajero, 'Lo quitó de guardados'), ['«Lo quitó de guardados» ofrece Deshacer']);
    await computadora.evaluar(() => document.querySelector('#app main').append(Object.assign(document.createElement('button'), { textContent: 'Volver a considerar' })));
    assert.equal((await computadora.evaluar(vueltasAtras, 'control')).length, 1);
  });

  // ---------- RF-TAL-30: indispensable, suma o se enseña aquí ----------

  /** Lo que se lee de una pieza. «» si no está o no se pinta; una que todavía está entrando ya cuenta. */
  const texto = (nav, selector) => nav.evaluar((s) => {
    const el = document.querySelector(s);
    return el?.checkVisibility() ? globalThis.__ver.plano(el.innerText) : '';
  }, selector);
  /** El valor de un campo; una casilla dice si está marcada. */
  const valor = (nav, selector) => nav.evaluar((s) => {
    const el = document.querySelector(s);
    return el.type === 'checkbox' ? el.checked : el.value;
  }, selector);
  /** Escribe o elige en un campo como lo haría la persona; una casilla o un botón de opción se tocan. */
  const elegir = (nav, selector, que = '') => nav.evaluar(async (s, v) => {
    const el = document.querySelector(s);
    if (!el) throw new Error(`No está ${s} en ${location.hash}.`);
    if (el.type === 'checkbox' || el.type === 'radio') el.click();
    else {
      el.value = v;
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    }
    await globalThis.__ver.quieta();
  }, selector, que);
  const enQue = (nav) => nav.evaluar(() => location.hash);
  /** Los requisitos que el editor ofrece, con los grupos de cada uno. */
  const ofrecidos = (nav) => nav.evaluar(() => [...document.querySelectorAll('#pb-reqs select')]
    .map((s) => ({ codigo: s.dataset.k, grupos: [...s.options].map((o) => o.value).filter(Boolean), elegido: s.value })));
  const abrirPublicar = async (nav, oficio) => {
    await abrirMaqueta(nav, servidor.origen, 'negocio', 'publicar');
    await elegir(nav, '#pb-oficio', oficio);
    await elegir(nav, 'input[name="pb-sede"][value="s1"]');
  };
  /** Pasa de paso en paso con sus botones, como la persona, hasta el que se pide (R12, T91). */
  const irAlPaso = async (nav, n) => {
    const enCual = () => nav.evaluar(() => window.C.E.borrador.paso || 1);
    for (let en = await enCual(); en !== n; en = await enCual()) {
      const otro = en < n ? en + 1 : en - 1;
      await tocar(nav, `#app [data-accion="pub-paso"][data-paso="${otro}"]`);
      assert.equal(await enCual(), otro, `no pasó del ${en} al ${otro}`);
    }
  };
  const publicar = async (nav) => { await irAlPaso(nav, 3); await tocar(nav, 'button[form="form-pub"]'); };

  test('R12: publicar va en tres pasos; sin el puesto no avanza, «Atrás» no borra y lo que falta lleva a su paso', async () => {
    await abrirPublicar(celular, 'cocina');
    assert.match(await texto(celular, '.pasos-pub'), /Paso 1 de 3/);
    assert.equal(await texto(celular, 'label[for="pb-min"]'), '');
    await tocar(celular, '#app [data-accion="pub-paso"][data-paso="2"]');
    assert.match(await texto(celular, '.pasos-pub'), /Paso 1 de 3/);
    await elegir(celular, '#pb-puesto', 'Ayudante de cocina');
    await elegir(celular, '#pb-nopide');
    await irAlPaso(celular, 2);
    assert.equal(await texto(celular, 'label[for="pb-puesto"]'), '');
    await elegir(celular, '#pb-horario', 'De 8:00 a 16:00, de lunes a sábado');
    await irAlPaso(celular, 1);
    assert.equal(await valor(celular, '#pb-puesto'), 'Ayudante de cocina');
    await publicar(celular);
    assert.match(await texto(celular, '.pasos-pub'), /Paso 2 de 3/);
    assert.equal(await celular.evaluar(() => document.querySelector('#pb-min').getAttribute('aria-invalid')), 'true');
    for (const n of [1, 2, 3]) {
      if (n < 3) await irAlPaso(celular, n);
      else { await elegir(celular, '#pb-min', '1500'); await irAlPaso(celular, 3); }
      assert.deepEqual(Object.values(await celular.evaluar(faltasDeBases, `publicar, paso ${n}`, MEDIDAS)).flat(), []);
    }
  });

  test('RF-TAL-48: elegir un puesto llena su oficio y sus tareas, no borra las que se escribieron, y arriba dice cuántas quedan', async () => {
    await abrirMaqueta(celular, servidor.origen, 'negocio', 'publicar');
    assert.match(await texto(celular, '#pub-quedan'), /Le quedan? \d+ publicaci/);
    await elegir(celular, '#pb-puesto', 'Cajero');
    assert.equal(await valor(celular, '#pb-oficio'), 'caja');
    assert.match(await valor(celular, '#pb-funciones'), /Cobrar y dar vuelto/);
    assert.match(await celular.evaluar(() => document.querySelector('#pub-prev').textContent), /Cuadrar la caja al cierre/);
    await elegir(celular, 'input[name="frecuente"][value="Almacenero"]');
    assert.equal(await valor(celular, '#pb-puesto'), 'Almacenero');
    assert.match(await valor(celular, '#pb-funciones'), /Recibir mercadería/);
    await elegir(celular, '#pb-funciones', 'Abrir el almacén');
    await elegir(celular, 'input[name="frecuente"][value="Cajero"]');
    assert.equal(await valor(celular, '#pb-oficio'), 'caja');
    assert.equal(await valor(celular, '#pb-funciones'), 'Abrir el almacén');
    await tocar(celular, '#pub-tareas [data-accion="pub-usar-tareas"]');
    assert.match(await valor(celular, '#pb-funciones'), /Cobrar y dar vuelto/);
    assert.equal(await texto(celular, '#pub-tareas'), '');
  });

  test('RF-TAL-30: el editor ofrece los requisitos del oficio y los comunes, cada uno en sus grupos, y no deja escribir otros', async () => {
    await abrirPublicar(celular, 'cocina');
    const cocina = await ofrecidos(celular);
    const codigos = cocina.map((r) => r.codigo);
    assert.ok(codigos.includes('atender_clientes') && codigos.includes('usar_freidora_o_plancha'));
    assert.ok(!codigos.includes('licencia_de_moto') && !codigos.includes('servir_mesas'));
    assert.deepEqual(cocina.find((r) => r.codigo === 'carne_de_sanidad').grupos, ['indispensable', 'suma']);
    assert.deepEqual(cocina.find((r) => r.codigo === 'recetas_de_la_casa').grupos, ['ensena']);
    assert.ok(cocina.every((r) => r.elegido === ''), 'ningún requisito viene marcado');
    assert.equal(await celular.evaluar(() => !!document.querySelector('#pb-req-nuevo')), false);
    const cuantos = {};
    for (const oficio of ['tienda', 'cocina', 'mesas', 'caja', 'reparto', 'almacen', 'limpieza', 'panaderia', 'ventas', 'otro']) {
      await elegir(celular, '#pb-oficio', oficio);
      cuantos[oficio] = (await ofrecidos(celular)).length;
    }
    assert.deepEqual(cuantos, { tienda: 7, cocina: 8, mesas: 9, caja: 8, reparto: 8, almacen: 8, limpieza: 7, panaderia: 8, ventas: 9, otro: 4 });
  });

  test('RF-TAL-30: no publica sin marcar nada ni decir que no pide; con «No pido nada en especial», la persona lee que no pide', async () => {
    await abrirPublicar(celular, 'cocina');
    await elegir(celular, '#pb-puesto', 'Ayudante de cocina');
    await elegir(celular, '#pb-min', '1500');
    await elegir(celular, '#pb-horario', 'De 8:00 a 16:00, de lunes a sábado');
    await publicar(celular);
    assert.equal(await enQue(celular), '#publicar');
    assert.match(await texto(celular, '#pub-reqs-aviso'), /Marque al menos un requisito o toque «No pido nada en especial»/);
    await elegir(celular, '#pb-nopide');
    await publicar(celular);
    assert.equal(await enQue(celular), '#mis-avisos');
    const id = await celular.evaluar(() => window.C.E.avisos.at(-1).id);
    await irEnMaqueta(celular, 'persona', `aviso-${id}`);
    assert.match(await texto(celular, '#app .det'), /No pide requisitos en especial/);
  });

  test('RF-TAL-30: marcar quita «No pido», el indispensable dice a quién deja fuera y no hay un cuarto', async () => {
    await abrirPublicar(celular, 'cocina');
    await elegir(celular, '#pb-nopide');
    await elegir(celular, '#pb-req-carne_de_sanidad', 'indispensable');
    assert.equal(await valor(celular, '#pb-nopide'), false);
    assert.equal(await texto(celular, '#pb-fuera-carne_de_sanidad'), 'Deja fuera a quien todavía no lo saca.');
    await elegir(celular, '#pb-req-atender_clientes', 'suma');
    assert.equal(await texto(celular, '#pb-fuera-atender_clientes'), '');
    await elegir(celular, '#pb-req-fines_de_semana', 'indispensable');
    await elegir(celular, '#pb-req-sacar_cuentas', 'indispensable');
    await elegir(celular, '#pb-req-higiene_al_preparar', 'indispensable');
    assert.equal(await valor(celular, '#pb-req-higiene_al_preparar'), '', 'el cuarto no queda indispensable');
    assert.match(await texto(celular, '#pub-reqs-aviso'), /Como máximo 3 indispensables/);
    await elegir(celular, '#pb-req-higiene_al_preparar', 'ensena');
    assert.equal(await valor(celular, '#pb-req-higiene_al_preparar'), 'ensena');
    assert.deepEqual(Object.values(await celular.evaluar(faltasDeBases, 'publicar con requisitos marcados', MEDIDAS)).flat(), []);
    await elegir(celular, '#pb-nopide');
    assert.ok((await ofrecidos(celular)).every((r) => r.elegido === ''), '«No pido» desmarca lo demás');
    assert.match(await texto(celular, '#pub-reqs-aviso'), /Desmarcamos/);
  });

  test('RF-TAL-30: cambiar de oficio desmarca lo que no es del nuevo y lo dice', async () => {
    await abrirPublicar(celular, 'cocina');
    await elegir(celular, '#pb-req-usar_freidora_o_plancha', 'indispensable');
    await elegir(celular, '#pb-req-atender_clientes', 'suma');
    await elegir(celular, '#pb-oficio', 'mesas');
    assert.match(await texto(celular, '#pub-reqs-aviso'), /Saber usar freidora o plancha/);
    assert.equal(await valor(celular, '#pb-req-atender_clientes'), 'suma');
    await elegir(celular, '#pb-oficio', 'cocina');
    assert.equal(await valor(celular, '#pb-req-usar_freidora_o_plancha'), '');
  });

  test('RF-TAL-30: la persona ve los tres grupos en el aviso y antes de postular, y puede postular; lo publicado antes no dice nada', async () => {
    for (const nav of cadaUna()) {
      await abrirMaqueta(nav, servidor.origen, 'persona', 'aviso-a8');
      const detalle = await texto(nav, '#app .det');
      for (const parte of ['Indispensable', 'Carné de sanidad vigente', 'Suma', 'Se enseña aquí']) assert.ok(detalle.includes(parte), parte);
      assert.doesNotMatch(detalle, /Ya lo tengo|Ya lo tiene|Ya completó/);
      await tocar(nav, '#app [data-accion="postular"]');
      const panel = await texto(nav, '#capas .panel .pide');
      for (const parte of ['Indispensable', 'Carné de sanidad vigente', 'Suma', 'Se enseña aquí']) assert.ok(panel.includes(parte), parte);
      assert.ok(await nav.evaluar(() => document.querySelector('[data-accion="enviar-postulacion"]')?.checkVisibility()));
      await abrirMaqueta(nav, servidor.origen, 'persona', 'aviso-a17');
      assert.doesNotMatch(await texto(nav, '#app .det'), /Qué le piden|requisitos en especial/);
      await abrirMaqueta(nav, servidor.origen, 'persona', 'aviso-a12');
      assert.match(await texto(nav, '#app .det'), /No pide requisitos en especial/);
    }
  });

  test('«Cambiar» una frase que excluye la cambia donde se escribió', async () => {
    await abrirMaqueta(celular, servidor.origen, 'negocio', 'publicar');
    await elegir(celular, '#pb-resumen', 'Pedimos buena presencia.');
    await elegir(celular, '#pb-funciones', 'Atender con buena presencia');
    await tocar(celular, '#pub-frases [data-accion="frase-cambio"]');
    assert.equal(await valor(celular, '#pb-resumen'), 'Pedimos trato amable con el cliente.');
    assert.equal(await valor(celular, '#pb-funciones'), 'Atender con trato amable con el cliente');
    assert.equal(await texto(celular, '#pub-frases'), '');
  });

  test('RF-TAL-21: ninguna frase le promete al negocio qué requisitos tiene cada persona', async () => {
    for (const [rol, ruta] of [['negocio', 'panel'], ['visita', 'entrar-negocio']]) {
      await abrirMaqueta(celular, servidor.origen, rol, ruta);
      const dice = await texto(celular, '#app');
      assert.ok(dice, ruta);
      assert.doesNotMatch(dice, /tiene (los|todos los) (\d+ )?requisitos|postulantes con sus requisitos/i, ruta);
    }
  });

  // ---------- RF-TAL-31: el aviso que viaja ----------

  const abrirCartel = async (nav, id) => {
    await abrirMaqueta(nav, servidor.origen, 'negocio', 'mis-avisos');
    await nav.evaluar(async (i) => {
      window.C.A.cartel({ dataset: { id: i } });
      await globalThis.__ver.quieta();
    }, id);
  };
  /** El cartel y la dirección de un aviso al que se le cambia algo, sin salir de la página. */
  const cartelCon = (nav, id, cambios) => nav.evaluar(async (i, c) => {
    const { C } = window, a = C.aviso(i);
    Object.assign(a, c);
    delete a.direccion;
    C.cerrarTodo();
    C.A.cartel({ dataset: { id: i } });
    await globalThis.__ver.quieta();
    return { dice: globalThis.__ver.plano(document.getElementById('cartel').innerText), direccion: C.direccion(a) };
  }, id, cambios);

  test('RF-TAL-31: el cartel lleva la dirección que se lee, el sueldo con sus horas, el distrito y las frases del pie, sin poder quitar el sueldo', async () => {
    for (const nav of cadaUna()) {
      await abrirCartel(nav, 'a1');
      const cartel = await texto(nav, '#cartel');
      for (const parte of ['Buscamos gente', 'Ayudante de panadería', 'S/ 1,250', 'al mes', '48 horas por semana, en 6 días', 'Los Olivos', 'Postular no le cuesta nada.', LINEA_PRIVADA, 'empieza con talento.coddvisor.com', 'Panadería Trigo Dorado']) {
        assert.ok(cartel.includes(parte), parte);
      }
      assert.match(cartel, /talento\.coddvisor\.com\/aviso\/ayudante-de-panaderia-los-olivos-[2-9a-hjkmnp-z]{6}/);
      assert.doesNotMatch(cartel, /De 4:00 a 12:00|Turno de madrugada/, 'el aviso de verdad no guarda el horario ni el turno');
      assert.equal(await nav.evaluar(() => !!document.querySelector('[data-cambio="cartel-sueldo"]')), false);
      assert.deepEqual(await nav.evaluar(() => [...document.querySelectorAll('#capas .panel__pie .btn')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent)), [], 'un botón del pie se sale');
      assert.match(await texto(nav, '#capas .dialogo'), /Quien vea el cartel sabrá que el aviso es de este local\. Si su local es también su casa, piénselo antes de pegarlo\./);
      for (const hoja of ['a4', 'a5']) {
        await elegir(nav, `#capas input[name="tam"][value="${hoja}"]`);
        assert.deepEqual(await nav.evaluar(() => {
          const c = document.getElementById('cartel');
          return [c.scrollHeight - c.clientHeight, c.scrollWidth - c.clientWidth].map((sobra) => Math.max(0, sobra - 1));
        }), [0, 0], `en ${hoja} se corta`);
      }
    }
  });

  test('RF-TAL-31: un celular, un documento, un correo o un enlace no salen en el cartel ni en la dirección; con RUC de persona natural no hay nombre', async () => {
    await abrirCartel(celular, 'a1');
    for (const puesto of ['Cajera 987 654 321', 'Cajera (01) 234-5678', 'Cajera DNI 45.678.912', 'Escriba a cajas@ejemplo.com', 'Cajera wa.me/ejemplo', 'Cajera forms.gle/abc']) {
      const { dice, direccion } = await cartelCon(celular, 'a1', { puesto });
      assert.ok(!dice.includes(puesto) && dice.includes('Panadería'), puesto);
      assert.match(direccion, /\/aviso\/panaderia-los-olivos-[2-9a-hjkmnp-z]{6}$/, puesto);
    }
    assert.ok((await cartelCon(celular, 'a1', { puesto: 'Cajera de 7:00 a 15:00' })).dice.includes('Cajera de 7:00 a 15:00'));
    const otro = await cartelCon(celular, 'a1', { puesto: 'Llamar al 987654321', oficio: 'otro' });
    assert.ok(otro.dice.includes('Se necesita personal'));
    assert.match(otro.direccion, /\/aviso\/personal-los-olivos-/);
    await abrirCartel(celular, 'a3');
    const natural = await texto(celular, '#cartel');
    assert.ok(natural.includes('Ayudante de ferretería'));
    assert.doesNotMatch(natural, /Tornillo/);
  });

  test('RF-TAL-31: compartir lleva la dirección que se lee, y un aviso que no está a la vista no ofrece cartel', async () => {
    await abrirMaqueta(celular, servidor.origen, 'persona', 'aviso-a1');
    await tocar(celular, '#app [data-accion="compartir"]');
    assert.match(await texto(celular, '.toast'), /talento\.coddvisor\.com\/aviso\/ayudante-de-panaderia-los-olivos-/);
    await abrirMaqueta(celular, servidor.origen, 'negocio', 'mis-avisos');
    const menu = (id) => celular.evaluar(async (i) => {
      window.C.cerrarMenu();
      const boton = document.querySelector('#app').appendChild(Object.assign(document.createElement('button'), { textContent: '…' }));
      boton.dataset.id = i;
      window.C.A['menu-aviso'](boton);
      await globalThis.__ver.quieta();
      return globalThis.__ver.plano(document.querySelector('.menu').textContent);
    }, id);
    assert.match(await menu('a1'), /Imprimir el cartel/);
    for (const id of ['a11', 'a12', 'a13']) assert.doesNotMatch(await menu(id), /Imprimir el cartel/, id);
  });

  // ---------- RF-TAL-32: los locales del negocio ----------
  const abrirLocales = (nav) => abrirMaqueta(nav, servidor.origen, 'negocio', 'locales');
  const locales = (nav) => nav.evaluar(() => window.C.E.sedes.filter((x) => x.negocio === window.D.negocioSesion)
    .map((x) => ({ id: x.id, nombre: x.nombre, direccion: x.direccion, distrito: x.distrito, provincia: x.provincia, estado: x.estado ?? '', revisada: !!x.direccionRevisada })));
  const editarLocal = (nav, id) => tocar(nav, `#app [data-accion="sede-editar"][data-id="${id}"]`);
  const guardarLocal = (nav) => tocar(nav, '#capas button[form="form-sede"]');
  /** Los distritos que la lista ofrece para lo que se escribe. */
  const hallar = async (nav, letras) => {
    await elegir(nav, '#sd-dist', letras);
    return nav.evaluar(() => [...document.querySelectorAll('#sd-dist-lista [data-accion="distrito-elegir"]')].map((b) => b.textContent.trim()));
  };
  const elegirDistrito = async (nav, letras, id) => {
    await elegir(nav, '#sd-dist', letras);
    await tocar(nav, `#sd-dist-lista [data-id="${id}"]`);
  };

  // RF-TAL-54 (R46). La vista previa y el aviso son la misma pieza: se comparan palabra por palabra.
  test('RF-TAL-54: Mi negocio muestra la ficha, cómo se ve, el RUC, los locales y qué ve cada persona, sin nada que Talento no tenga', async () => {
    for (const nav of cadaUna()) {
      await abrirMaqueta(nav, servidor.origen, 'negocio', 'mi-negocio');
      const pantalla = await texto(nav, '#principal');
      for (const parte of ['Nombre del negocio', '¿A qué se dedica?', 'Desde qué año (opcional)', '¿Cuántas personas trabajan? (opcional)', 'Le quedan', 'Así ven su negocio quienes postulan', 'RUC activo y habido', 'INVERSIONES TRIGO DORADO E.I.R.L.', 'Local principal', 'Av. Los Trigales 245', 'Qué ve cada persona, y cuándo', 'La dirección exacta']) assert.ok(pantalla.includes(parte), parte);
      for (const parte of ['Un día de trabajo', 'Lo que ofrece', 'Coddvisor ERP', 'Fotos']) assert.ok(!pantalla.includes(parte), parte);
      assert.equal(await nav.evaluar(() => document.querySelectorAll('#principal .btn-1').length), 1);
      const [giros, tamanos] = await nav.evaluar(() => ['#mn-giro', '#mn-personas'].map((s) => [...document.querySelectorAll(`${s} option`)].slice(1).map((o) => o.textContent)));
      const deLaBase = (lista) => Object.keys(TEXTOS).filter((k) => k.startsWith(`talento.negocio.${lista}.`)).map((k) => TEXTOS[k]).sort();
      assert.deepEqual([...giros].sort(), deLaBase('giros'));
      assert.deepEqual([...tamanos].sort(), deLaBase('tamanos'));
      const previa = await texto(nav, '#mn-vista');
      await abrirMaqueta(nav, servidor.origen, 'persona', 'aviso-a1');
      assert.equal(await texto(nav, '#principal section.quien-es'), previa);
    }
  });

  test('RF-TAL-54: con RUC de una persona no sale su nombre ni una frase, y quien no administra no cambia nada', async () => {
    for (const nav of cadaUna()) {
      await abrirMaqueta(nav, servidor.origen, 'negocio', 'mi-negocio-persona');
      const previa = await texto(nav, '#mn-vista');
      assert.ok(previa.includes('Negocio de una persona con RUC') && previa.includes('Ferretería') && !previa.includes('Tornillo'), previa);
      assert.equal(await nav.evaluar(() => document.querySelectorAll('#mn-frase').length), 0);
      await abrirMaqueta(nav, servidor.origen, 'persona', 'aviso-a4');
      assert.ok(!(await texto(nav, '#principal')).includes('Tornillo'));
      await abrirMaqueta(nav, servidor.origen, 'negocio', 'mi-negocio-encargado');
      assert.equal(await nav.evaluar(() => document.querySelectorAll('#principal :is(input, select, textarea, .btn-1)').length), 0);
    }
  });

  test('RF-TAL-54, RF-TAL-04: Mi negocio dice cuando su RUC ya no figura activo y habido, y qué hacer', async () => {
    for (const nav of cadaUna()) {
      await abrirMaqueta(nav, servidor.origen, 'negocio', 'mi-negocio');
      await nav.evaluar(async () => { window.C.A['ver-pausado'](); window.C.ir('mi-negocio'); await globalThis.__ver.quieta(); });
      const pantalla = await texto(nav, '#principal');
      assert.ok(pantalla.includes('No figura activo y habido') && pantalla.includes('Regularícelo en la SUNAT'), pantalla);
    }
  });

  test('RF-TAL-54: un nombre nuevo espera, se cancela, y el equipo lo aprueba o dice por qué no', async () => {
    for (const nav of cadaUna()) {
      await abrirMaqueta(nav, servidor.origen, 'negocio', 'mi-negocio');
      await nav.evaluar(() => { const i = document.getElementById('mn-nombre'); i.value = 'Trigo Dorado Panadería'; i.dispatchEvent(new Event('input', { bubbles: true })); });
      assert.ok((await texto(nav, '#mn-vista')).includes('Trigo Dorado Panadería'), 'la vista previa no sigue lo que se escribe');
      await nav.evaluar(() => document.getElementById('form-neg').requestSubmit());
      const espera = await texto(nav, '#principal .ficha-espera');
      assert.ok(espera.includes('Panadería Trigo Dorado') && espera.includes('Trigo Dorado Panadería'), espera);
      await tocar(nav, '#principal [data-accion="cancelar-ficha"]');
      assert.equal(await nav.evaluar(() => document.querySelectorAll('#principal .ficha-espera').length), 0);
      await abrirMaqueta(nav, servidor.origen, 'equipo', 'cola');
      const cola = await texto(nav, '#principal');
      for (const parte of ['Cambió su nombre o su frase', 'Restaurante Sabores del Norte', 'Sabores del Norte Restobar', 'GRUPO GASTRONOMICO SABORES DEL NORTE S.A.C.']) assert.ok(cola.includes(parte), parte);
      const motivos = Object.keys(TEXTOS).filter((k) => k.startsWith('talento.negocio.motivos.')).map((k) => TEXTOS[k]).sort();
      assert.deepEqual(await nav.evaluar(() => [...window.D.motivosDeLaFicha].sort()), motivos);
    }
  });

  test('RF-TAL-32: «Sus locales» está en el menú y dice nombre, dirección, distrito y provincia; Mi negocio los nombra y, como Equipo, lleva allí sin repetir la lista que se cambia', async () => {
    for (const nav of cadaUna()) {
      await abrirLocales(nav);
      const pantalla = await texto(nav, '#app');
      for (const parte of ['Sus locales', 'Local principal', 'Av. Los Trigales 245', 'Los Olivos, Lima', 'Tienda de Comas', 'Mercado Los Jazmines, puesto 112', 'Comas, Lima']) assert.ok(pantalla.includes(parte), parte);
      for (const ruta of ['mi-negocio', 'equipo']) {
        await abrirMaqueta(nav, servidor.origen, 'negocio', ruta);
        assert.equal(await nav.evaluar(() => document.querySelectorAll('#app .sede-fila').length), 0, `${ruta} no lleva su propia lista`);
        assert.ok(await nav.evaluar(() => !!document.querySelector('#app a[href="#locales"]')?.checkVisibility()), `${ruta} lleva a Sus locales`);
      }
    }
    for (const nav of cadaUna()) {
      await abrirLocales(nav);
      await tocar(nav, '[data-accion="menu-cuenta"]');
      assert.ok(await nav.evaluar(() => !!document.querySelector('#capas a[href="#locales"]')?.checkVisibility()), 'está en el menú de la cuenta');
    }
  });

  test('RF-TAL-32: el distrito se elige de la lista, sin tildes, por una parte o por un nombre conocido, con su provincia', async () => {
    await abrirLocales(celular);
    await tocar(celular, '#app [data-accion="sede-nueva"]');
    assert.ok((await hallar(celular, 'sjl')).some((t) => t.startsWith('San Juan de Lurigancho, Lima')));
    assert.ok((await hallar(celular, 'gamarra')).some((t) => t.startsWith('La Victoria, Lima')));
    assert.ok((await hallar(celular, 'martin de por')).some((t) => t.startsWith('San Martín de Porres, Lima')));
    const dos = await hallar(celular, 'independ');
    for (const t of ['Independencia, Lima', 'Independencia, Huaraz']) assert.ok(dos.includes(t), t);
    assert.deepEqual(await hallar(celular, 'zzzz'), []);
    assert.match(await texto(celular, '#sd-dist-lista'), /No hallamos ese distrito/);
    await elegir(celular, '#sd-nombre', 'Taller');
    await elegir(celular, '#sd-dir', 'Jr. Las Flores 12');
    await guardarLocal(celular);
    assert.equal((await locales(celular)).length, 2, 'escrito a mano no se acepta');
    assert.match(await texto(celular, '#capas'), /Elija su distrito de la lista/);
    await elegirDistrito(celular, 'huaraz', 'independencia-huaraz');
    assert.equal(await valor(celular, '#sd-dist'), 'Independencia, Huaraz');
    await guardarLocal(celular);
    assert.deepEqual((await locales(celular)).at(-1), { id: (await locales(celular)).at(-1).id, nombre: 'Taller', direccion: 'Jr. Las Flores 12', distrito: 'Independencia', provincia: 'Huaraz', estado: '', revisada: false });
    assert.ok((await texto(celular, '#app')).includes('Independencia, Huaraz'));
  });

  test('RF-TAL-32: «Complete este dato» se va al escribir, y dos locales activos no llevan el mismo nombre', async () => {
    await abrirLocales(celular);
    await tocar(celular, '#app [data-accion="sede-nueva"]');
    await guardarLocal(celular);
    assert.match(await texto(celular, '#capas'), /Complete este dato/);
    await elegir(celular, '#sd-nombre', '  tienda   de COMAS ');
    assert.equal(await celular.evaluar(() => !!document.querySelector('#sd-nombre').closest('.campo').querySelector('.error-campo')), false);
    await elegir(celular, '#sd-dir', 'Jr. Las Flores 12');
    await elegirDistrito(celular, 'comas', 'comas');
    await guardarLocal(celular);
    assert.equal((await locales(celular)).length, 2);
    assert.match(await texto(celular, '#capas'), /Ya tiene un local con ese nombre/);
  });

  test('RF-TAL-32: con dos locales ninguno viene marcado; el que se suma desde el aviso queda elegido y lo escrito sigue', async () => {
    await abrirMaqueta(celular, servidor.origen, 'negocio', 'publicar');
    assert.equal(await celular.evaluar(() => document.querySelectorAll('input[name="pb-sede"]').length), 2);
    assert.equal(await celular.evaluar(() => document.querySelectorAll('input[name="pb-sede"]:checked').length), 0);
    await elegir(celular, '#pb-puesto', 'Ayudante de cocina');
    await elegir(celular, '#pb-min', '1300');
    await elegir(celular, '#pb-oficio', 'cocina');
    await elegir(celular, '#pb-nopide');
    await elegir(celular, '#pb-horario', 'De 6:00 a 14:00, de lunes a sábado');
    const antes = await celular.evaluar(() => window.C.E.avisos.length);
    await publicar(celular);
    assert.equal(await enQue(celular), '#publicar');
    assert.equal(await celular.evaluar(() => window.C.E.avisos.length), antes);
    await tocar(celular, '#app [data-accion="sede-nueva"]');
    await elegir(celular, '#sd-nombre', 'Taller');
    await elegir(celular, '#sd-dir', 'Jr. Las Flores 12');
    await elegirDistrito(celular, 'gamarra', 'la-victoria-lima');
    await guardarLocal(celular);
    assert.equal(await enQue(celular), '#publicar');
    assert.equal(await valor(celular, '#pb-puesto'), 'Ayudante de cocina');
    const nuevo = (await locales(celular)).at(-1);
    assert.equal(await celular.evaluar(() => document.querySelector('input[name="pb-sede"]:checked')?.value), nuevo.id);
    await publicar(celular);
    assert.equal(await enQue(celular), '#mis-avisos');
    assert.equal(await celular.evaluar(() => window.C.E.avisos.at(-1).sede), nuevo.id);
  });

  test('RF-TAL-32: con un solo local el aviso dice dónde se trabajará sin pedir que se elija', async () => {
    await abrirMaqueta(celular, servidor.origen, 'negocio', 'publicar');
    await celular.evaluar(() => { window.C.sede('s2').estado = 'inactivo'; window.C.render(); });
    assert.equal(await celular.evaluar(() => document.querySelectorAll('input[name="pb-sede"]').length), 0);
    await elegir(celular, '#pb-puesto', 'Ayudante de cocina');
    await irAlPaso(celular, 2);
    const donde = await texto(celular, '#pub-donde');
    for (const parte of ['Local principal', 'Av. Los Trigales 245', 'Los Olivos, Lima']) assert.ok(donde.includes(parte), parte);
  });

  test('RF-TAL-32: corregir la dirección dice antes lo que trae y quita la revisada; con una entrevista en el local se rechaza y el nombre sí cambia', async () => {
    await abrirLocales(celular);
    await editarLocal(celular, 's1');
    await elegir(celular, '#sd-dir', 'Av. Los Trigales 999');
    await guardarLocal(celular);
    assert.match(await texto(celular, '#capas'), /Ana Torres tiene una entrevista en este local/);
    assert.equal((await locales(celular))[0].direccion, 'Av. Los Trigales 245');
    await elegir(celular, '#sd-dir', 'Av. Los Trigales 245');
    await elegir(celular, '#sd-nombre', 'La panadería');
    await guardarLocal(celular);
    assert.equal((await locales(celular))[0].nombre, 'La panadería');

    // Una llamada no ocurre en el local: no impide corregir.
    await celular.evaluar(() => { window.C.E.postulantes.find((x) => x.nombre === 'Ana Torres').cita.modo = 'llamada'; window.C.render(); });
    await editarLocal(celular, 's1');
    await elegirDistrito(celular, 'comas', 'comas');
    await elegir(celular, '#sd-ubi', '');
    await guardarLocal(celular);
    const antes = await texto(celular, '#sd-antes');
    for (const parte of ['deja de estar revisado', 'por llamada', '1 aviso abierto', 'postulantes', 'imprimir el cartel']) assert.ok(antes.includes(parte), parte);
    assert.equal((await locales(celular))[0].distrito, 'Los Olivos', 'todavía no se guardó');
    await guardarLocal(celular);
    assert.deepEqual((await locales(celular))[0], { id: 's1', nombre: 'La panadería', direccion: 'Av. Los Trigales 245', distrito: 'Comas', provincia: 'Lima', estado: '', revisada: false });
    await irEnMaqueta(celular, 'persona', 'postulacion-p1');
    assert.match(await texto(celular, '#app'), /El distrito de este puesto cambió\. Antes: Los Olivos, Lima\. Ahora: Comas, Lima\./);
  });

  test('RF-TAL-32, la prueba espera: tras guardar un local, el panel que se cierra ya salió antes de abrir el siguiente', async () => {
    // Un panel que se cierra tarda en salir (sale por la derecha). Si la prueba sigue sin esperarlo, el siguiente panel
    // convive con él y «#sd-dist», «#sd-dir» y «#sd-antes» se leen del viejo: la prueba toca lo que ya se fue.
    await abrirLocales(celular);
    await editarLocal(celular, 's1');
    await elegir(celular, '#sd-nombre', 'La panadería');
    await guardarLocal(celular);
    assert.equal(await celular.evaluar(() => document.querySelectorAll('#capas .cerrando').length), 0, 'el panel que se cerró sigue en pantalla');
    await editarLocal(celular, 's1');
    assert.equal(await celular.evaluar(() => document.querySelectorAll('#capas #sd-dist').length), 1, 'dos paneles de local a la vez');
  });

  test('RF-TAL-32: quitar dice todo lo que lo impide; el quitado sigue a la vista y vuelve', async () => {
    await abrirLocales(celular);
    await editarLocal(celular, 's1');
    await tocar(celular, '#capas [data-accion="sede-quitar"]');
    const impide = await texto(celular, '#capas .dialogo');
    for (const parte of ['1 aviso abierto', 'Ayudante de panadería', 'Ana Torres']) assert.ok(impide.includes(parte), parte);
    assert.equal((await locales(celular))[0].estado, '');

    await celular.evaluar(() => { const { C } = window; C.cerrarTodo(); C.E.avisos.filter((a) => a.sede === 's2').forEach((a) => { a.estado = 'cerrado'; }); C.render(); });
    await editarLocal(celular, 's2');
    await tocar(celular, '#capas [data-accion="sede-quitar"][data-id="s2"]');
    assert.equal((await locales(celular))[1].estado, 'inactivo');
    assert.match(await texto(celular, '#locales-quitados'), /Tienda de Comas[\s\S]*Quitado/);
    await tocar(celular, '#app [data-accion="sede-volver"]');
    assert.equal((await locales(celular))[1].estado, '');

    // El último activo no se quita.
    await abrirLocales(celular);
    await celular.evaluar(() => { const { C } = window; C.sede('s2').estado = 'inactivo'; C.E.avisos.filter((a) => a.negocio === 'trigo').forEach((a) => { a.estado = 'cerrado'; }); C.E.postulantes.forEach((x) => { delete x.cita; x.etapa = 'nuevo'; }); C.render(); });
    await editarLocal(celular, 's1');
    await tocar(celular, '#capas [data-accion="sede-quitar"]');
    assert.match(await texto(celular, '#capas .dialogo'), /Es su único local/);
    assert.equal((await locales(celular))[0].estado, '');
  });

  test('RF-TAL-32: el aviso, la lista y el cartel dicen el distrito con su provincia', async () => {
    for (const [rol, ruta] of [['visita', 'avisos'], ['visita', 'aviso-a1']]) {
      await abrirMaqueta(celular, servidor.origen, rol, ruta);
      assert.ok((await texto(celular, '#app')).includes('Los Olivos, Lima'), ruta);
    }
    await abrirCartel(celular, 'a1');
    assert.ok((await texto(celular, '#cartel')).includes('Los Olivos, Lima'));
  });

  // ---------- Lo que halló la revisión ----------

  test('RF-TAL-30: «Esta vez no» solo propone como motivo un indispensable que le falta', async () => {
    const dialogo = async (id, abierta = true) => {
      await abrirMaqueta(celular, servidor.origen, 'negocio', 'postulantes-a1');
      return celular.evaluar(async (i, abrirAntes) => {
        if (abrirAntes) window.C.A['ver-q-panel']({ dataset: { id: i } });
        await globalThis.__ver.quieta();
        window.C.A['no-sigue']({ dataset: { id: i } });
        await globalThis.__ver.quieta();
        return {
          motivo: document.querySelector('#capas input[name="motivo"]:checked').value,
          apagado: document.querySelector('#capas input[value="requisito"]').disabled,
          faltan: [...document.querySelectorAll('#req-q option')].map((o) => o.textContent),
        };
      }, id, abierta);
    };
    // q2 tiene los dos indispensables: lo que solo suma o se enseña no es un motivo.
    assert.deepEqual(await dialogo('q2'), { motivo: 'otra', apagado: true, faltan: [] });
    assert.deepEqual(await dialogo('q3'), { motivo: 'requisito', apagado: false, faltan: ['Carné de sanidad vigente'] });
    // Sin abrir su postulación, lo que le falta no se sabe: decirlo la abriría a medias sin contar para el tope (RF-TAL-10).
    assert.deepEqual(await dialogo('q3', false), { motivo: 'otra', apagado: true, faltan: [] });
  });

  test('RF-TAL-30: el perfil no pide marcar lo que solo se enseña en el local', async () => {
    await abrirMaqueta(celular, servidor.origen, 'persona', 'perfil');
    const ofrece = await celular.evaluar(() => [...document.querySelectorAll('#app input[name="tiene"]')].map((i) => i.value));
    assert.ok(ofrece.includes('Carné de sanidad vigente'));
    for (const solo of ['Conocer la carta del local', 'Preparar las recetas y salsas de la casa']) assert.ok(!ofrece.includes(solo), solo);
  });

  test('RF-TAL-32: un aviso de un local quitado no vuelve a la vista ahí, y al copiarlo se confirma el local', async () => {
    await abrirMaqueta(celular, servidor.origen, 'negocio', 'mis-avisos');
    await celular.evaluar(async () => {
      const { C } = window;
      C.E.avisos.filter((a) => a.sede === 's2').forEach((a) => { a.estado = 'cerrado'; });
      C.sede('s2').estado = 'inactivo';
      C.A['volver-a-publicar']({ dataset: { id: 'a2' } });
      await globalThis.__ver.quieta();
    });
    assert.match(await texto(celular, '#capas .dialogo'), /Tienda de Comas está quitado/);
    assert.deepEqual(Object.values(await celular.evaluar(faltasDeBases, 'publicar otra vez en un local quitado', MEDIDAS)).flat(), []);
    assert.deepEqual(await celular.evaluar(() => [...document.querySelectorAll('#capas .dialogo .btn')].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > innerWidth).map((b) => b.textContent)), [], 'un botón se sale');
    await celular.evaluar(async () => { window.C.A['volver-a-publicar-si']({ dataset: { id: 'a2' } }); await globalThis.__ver.quieta(); });
    assert.equal(await celular.evaluar(() => window.C.aviso('a2').estado), 'cerrado');
    await tocar(celular, '#capas [data-accion="duplicar"]');
    assert.equal(await enQue(celular), '#publicar');
    assert.equal(await celular.evaluar(() => document.querySelectorAll('input[name="pb-sede"]:checked').length), 0, 'queda uno solo, y aun así se confirma');
    const antes = await celular.evaluar(() => window.C.E.avisos.length);
    await publicar(celular);
    assert.equal(await celular.evaluar(() => window.C.E.avisos.length), antes);
    assert.match(await texto(celular, '#pub-donde'), /está quitado/);
    await elegir(celular, 'input[name="pb-sede"][value="s1"]');
    await publicar(celular);
    assert.equal(await celular.evaluar(() => window.C.E.avisos.at(-1).sede), 's1');
  });

  test('RF-TAL-31: con un puesto de 120 letras el cartel no se corta, y el puesto no admite más', async () => {
    await abrirPublicar(celular, 'panaderia');
    assert.equal(await celular.evaluar(() => document.querySelector('#pb-puesto').maxLength), 120);
    const largo = 'Ayudante de panadería y pastelería para el turno de madrugada con experiencia en masas, hornos, decoración y despachos';
    for (const nav of cadaUna()) {
      await abrirCartel(nav, 'a1');
      for (const puesto of [largo.slice(0, 61), largo.padEnd(120, 'W').slice(0, 120), 'W'.repeat(120)]) {
        await cartelCon(nav, 'a1', { puesto, sede: 's6', pago: { min: 1250, max: 1650, por: 'mes' } });
        for (const hoja of ['a5', 'a4']) {
          await elegir(nav, `#capas input[name="tam"][value="${hoja}"]`);
          assert.deepEqual(await nav.evaluar(() => {
            const c = document.getElementById('cartel');
            const sobra = [c.scrollHeight - c.clientHeight, c.querySelector('.cartel__pie').getBoundingClientRect().bottom - c.getBoundingClientRect().bottom];
            return sobra.map((x) => (x <= 1 ? 0 : x));
          }), [0, 0], `${puesto.length} letras en ${hoja}`);
        }
      }
    }
  });

  test('RF-TAL-32: mover el punto del mapa lejos cuenta como cambiar de dirección', async () => {
    await abrirLocales(celular);
    await editarLocal(celular, 's1');
    await elegir(celular, '#sd-ubi', '-11.9000, -77.0200');
    await guardarLocal(celular);
    assert.match(await texto(celular, '#sd-antes'), /Ana Torres tiene una entrevista en este local/);
    assert.equal(await celular.evaluar(() => window.C.sede('s1').punto[0]), -11.9684);
    // Sin cita en el local: se dice antes y quita la revisada. Quitar el punto y poner otro no la conserva.
    await celular.evaluar(() => { const { C } = window; C.cerrarTodo(); C.E.postulantes.find((x) => x.nombre === 'Ana Torres').cita.modo = 'llamada'; C.sede('s1').punto = null; C.render(); });
    await editarLocal(celular, 's1');
    await elegir(celular, '#sd-ubi', '-11.9000, -77.0200');
    await guardarLocal(celular);
    assert.match(await texto(celular, '#sd-antes'), /deja de estar revisado/);
    await guardarLocal(celular);
    assert.equal((await locales(celular))[0].revisada, false);
  });

  test('RF-TAL-32: a un local que nunca se revisó no se le dice que deja de estarlo', async () => {
    await abrirLocales(celular);
    await editarLocal(celular, 's2');
    await elegir(celular, '#sd-dir', 'Mercado Los Jazmines, puesto 114');
    await guardarLocal(celular);
    const antes = await texto(celular, '#sd-antes');
    assert.doesNotMatch(antes, /revisad/);
    assert.match(antes, /Este cambio se verá en/);
  });

  test('RF-TAL-31: un aviso cerrado o pausado no tiene cartel, y Inicio no lo ofrece', async () => {
    await abrirMaqueta(celular, servidor.origen, 'negocio', 'panel');
    // Desde R51 (RF-TAL-58), Inicio lleva solo lo que ya existe: el cartel se imprime desde su aviso.
    assert.equal(await celular.evaluar(() => document.querySelectorAll('#app [data-accion="cartel"]').length), 0);
    // Con el aviso a la vista el cartel sí abre: sin esto, lo de abajo pasaría aunque nunca abriera.
    const abreCartel = (id) => celular.evaluar(async (i) => { window.C.A.cartel({ dataset: { id: i } }); await globalThis.__ver.quieta(); const abre = !!document.getElementById('cartel'); window.C.cerrarTodo(); await globalThis.__ver.quieta(); return abre; }, id);
    for (const id of ['a1', 'a2']) assert.equal(await abreCartel(id), true, id);
    await celular.evaluar(async () => { const { C } = window; C.aviso('a1').estado = 'cerrado'; C.aviso('a2').estado = 'pausado'; C.ir('mis-avisos'); await globalThis.__ver.quieta(); });
    for (const id of ['a1', 'a2']) assert.equal(await abreCartel(id), false, id);
  });

  test('RF-TAL-58, EX-07, EX-31: Inicio va claro, con dos accesos, tres cifras y un renglón por aviso, el más urgente primero', async () => {
    for (const nav of cadaUna()) {
      await abrirMaqueta(nav, servidor.origen, 'negocio', 'panel');
      const ve = await nav.evaluar(() => {
        const { C } = window, $ = (s) => [...document.querySelectorAll(`#app ${s}`)];
        return {
          portadas: $('.banda-v').length, accesos: $('.accion').length, principales: $('.accion.principal').length, cifras: $('.cifra-c').length,
          nuevos: Number($('.cifra-c .cifra')[1].textContent), enMisAvisos: C.misAvisos().reduce((t, a) => t + (a.id === 'a1' ? C.E.postulantes.filter((x) => x.aviso === 'a1' && x.etapa === 'nuevo').length : a.cifras.sinRespuesta || 0), 0),
          renglones: $('.pendiente').filter((x) => x.innerText.includes('su respuesta')).map((x) => x.innerText.replace(/\s+/g, ' ')), fechas: [C.fecha(7), C.fecha(8)],
        };
      });
      assert.deepEqual([ve.portadas, ve.accesos, ve.principales, ve.cifras], [0, 2, 1, 3]);
      assert.equal(ve.nuevos, 5);
      assert.equal(ve.nuevos, ve.enMisAvisos);
      assert.equal(ve.renglones.length, 2);
      assert.ok(ve.renglones[0].includes('2 personas esperan su respuesta Limpieza del local.') && ve.renglones[0].includes(ve.fechas[0]), ve.renglones[0]);
      assert.ok(ve.renglones[1].includes('3 personas esperan su respuesta Ayudante de panadería.') && ve.renglones[1].includes(ve.fechas[1]), ve.renglones[1]);
    }
  });

  test('RF-TAL-32: un local de otra provincia no sale cerca de una casa de Lima ni con kilómetros', async () => {
    await abrirMaqueta(celular, servidor.origen, 'persona', 'aviso-a1');
    for (const s of ['.det__datos', '.det .bloques .tareas + p']) assert.match(await texto(celular, `#app ${s}`), /Los Olivos, Lima/, s);
    await irEnMaqueta(celular, 'persona', 'postulaciones');
    assert.match(await texto(celular, '#app .fila-p[href="#postulacion-p1"] p'), /Los Olivos, Lima/);
    await celular.evaluar(() => {
      const { C } = window;
      Object.assign(C.sede('s1'), { distrito: 'Independencia', provincia: 'Huaraz' });
      C.E.postulaciones = C.E.postulaciones.filter((x) => x.aviso !== 'a1'); // para ver el diálogo de postular
    });
    await irEnMaqueta(celular, 'persona', 'aviso-a1');
    assert.doesNotMatch(await texto(celular, '#app .det'), /\d km/);
    await tocar(celular, '#app [data-accion="postular"]');
    assert.doesNotMatch(await texto(celular, '#capas .espejo'), /km del local/);
    // Desde R31 no hay «Cerca de mi casa»: la lista se filtra por el distrito que se elige, con su provincia, y un local de
    // Huaraz no sale en el filtro de Independencia, Lima ni lleva kilómetros de una casa de Lima.
    await celular.evaluar(async () => { const { C } = window; C.cerrarTodo(); C.ir('avisos-distrito=independencia-lima'); await globalThis.__ver.quieta(); });
    assert.doesNotMatch(await texto(celular, '#app .lista-av'), /Independencia, Huaraz|Ayudante de panadería/);
    assert.doesNotMatch(await texto(celular, '#app .lista-av'), /\d km/);
  });

  test('«Cambiar» una frase dentro de un beneficio cambia también su ficha', async () => {
    await abrirMaqueta(celular, servidor.origen, 'negocio', 'publicar');
    await elegir(celular, '#pb-puesto', 'Ayudante');
    await irAlPaso(celular, 2);
    await elegir(celular, '#pb-ben-nuevo', 'Bono por buena presencia');
    await tocar(celular, '#app [data-accion="ben-agregar"]');
    await tocar(celular, '#pub-frases [data-accion="frase-cambio"]');
    const fichas = await celular.evaluar(() => [...document.querySelectorAll('#app [data-accion="ben-toggle"]')].map((b) => b.dataset.v));
    assert.ok(fichas.includes('Bono por trato amable con el cliente') && !fichas.includes('Bono por buena presencia'), fichas.join(' | '));
    assert.equal(await texto(celular, '#pub-frases'), '');
  });

  test('RF-TAL-30: sin elegir el oficio no publica', async () => {
    await abrirMaqueta(celular, servidor.origen, 'negocio', 'publicar');
    await elegir(celular, 'input[name="pb-sede"][value="s1"]');
    await elegir(celular, '#pb-puesto', 'Ayudante');
    await elegir(celular, '#pb-min', '1500');
    await elegir(celular, '#pb-horario', 'De 8:00 a 16:00, de lunes a sábado');
    await elegir(celular, '#pb-nopide');
    await publicar(celular);
    assert.equal(await enQue(celular), '#publicar');
    assert.equal(await celular.evaluar(() => document.querySelector('#pb-oficio').getAttribute('aria-invalid')), 'true');
    assert.match(await texto(celular, '#pub-chequeo'), /El oficio/);
  });

  test('RF-TAL-30: los avisos de ejemplo usan el catálogo de su oficio, con sus grupos y el tope', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'avisos');
    assert.deepEqual(await celular.evaluar(() => {
      const { D } = window;
      return D.avisos.flatMap((a) => {
        const faltas = a.requisitos.filter((x) => {
          const r = D.requisitos.find((y) => y.codigo === x.r);
          return !r || !r.grupos.includes(x.g) || (r.oficios.length && !r.oficios.includes(a.oficio));
        }).map((x) => `${a.id}: ${x.r} en ${x.g}`);
        if (a.requisitos.filter((x) => x.g === 'indispensable').length > D.indispensablesPorAviso) faltas.push(`${a.id}: más indispensables que el tope`);
        if (a.noPide && a.requisitos.length) faltas.push(`${a.id}: no pide y pide`);
        return faltas;
      });
    }), []);
  });
});

/**
 * Decisión 10 del plan: «Deshacer» solo donde a nadie le llegó nada. La lista es cerrada: uno nuevo se suma aquí
 * a propósito, después de comprobar que ninguna otra persona se entera ni pierde nada.
 */
describe('«Deshacer» solo donde a nadie le llegó nada (RF-TAL-09, RF-TAL-12)', () => {
  /** La acción (la clave del objeto) que contiene cada mensaje con «Deshacer». */
  const conDeshacer = (codigo, patron) => {
    let accion = '';
    return codigo.split('\n').flatMap((linea) => {
      accion = /^ {2}function (\w+)/.exec(linea)?.[1] ?? /^ {4}'?([\w-]+)'?(?:: (?:async )?(?:function|\()|\()/.exec(linea)?.[1] ?? accion;
      return patron.test(linea) ? [accion] : [];
    });
  };
  const EN_LA_MAQUETA = /Deshacer'/;
  test('en la maqueta', () => {
    const hay = ['persona', 'cv', 'negocio', 'equipo', 'nucleo'].flatMap((f) => conDeshacer(leer(`prototipos/talento-rediseno/${f}.js`), EN_LA_MAQUETA));
    assert.deepEqual(hay.sort(), MAQUETA_DESHACE);
  });
  test('control: uno nuevo sale en la lista', () => {
    assert.deepEqual(conDeshacer("    invitar: (el) => {\n      C.toast('Listo.', { accion: 'Deshacer', fn });\n    },", EN_LA_MAQUETA), ['invitar']);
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
      for (const [rol, ruta, estado] of [...pantallas, ['negocio', 'postulantes-a1', { bandeja: 'columnas' }]]) {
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
    // Entre el celular y la computadora hay tabletas y ventanas a medias: cada pantalla, sin abrir sus capas.
    for (const ancho of [600, 1000]) {
      const medio = await abrirChrome({ ancho, alto: 860, antes: AYUDAS, zona: 'America/Lima' });
      try {
        await abrirMaqueta(medio, servidor.origen, 'visita', 'avisos');
        const pantallas = await medio.evaluar(() => Object.entries(window.C.RUTAS).flatMap(([ruta, r]) => r.roles.map((rol) => [rol, r.p ? `${ruta}-${r.p}` : ruta])));
        for (const [rol, ruta] of pantallas) {
          await irEnMaqueta(medio, rol, ruta);
          await medio.evaluar(() => document.activeElement?.blur());
          sumar(await medio.evaluar(faltasDeBases, `${ancho} px, ${rol}, ${ruta}`, MEDIDAS));
        }
      } finally {
        await medio.cerrar();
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
    // El botón discreto pasa sin subrayado; sin su ícono, sin su palabra, más bajo que 48 px o en azul, no (EX-18, R36).
    await abrirMaqueta(celular, servidor.origen, 'visita', 'avisos');
    const discretos = await celular.evaluar((medidas) => {
      const icono = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M0 0h24"/></svg>';
      return [['bueno', 48, `${icono}Volver`], ['sin-icono', 48, 'Volver'], ['sin-palabra', 48, icono], ['bajo', 40, `${icono}Volver`], ['azul', 48, `Ver los avisos${icono}`]].map(([clase, alto, dentro]) => {
        const a = Object.assign(document.createElement('a'), { className: clase, href: '#avisos', innerHTML: dentro });
        a.style.cssText = `display:inline-flex;align-items:center;gap:8px;height:${alto}px;text-decoration:none;color:var(${clase === 'azul' ? '--enlace' : '--texto-2'})`;
        document.querySelector('#app main').append(a);
        return [clase, globalThis.__ver.leFaltaParaDiscreto(a, medidas.alto)];
      });
    }, MEDIDAS);
    assert.deepEqual(discretos, [['bueno', []], ['sin-icono', ['no lleva ícono']], ['sin-palabra', ['no lleva su palabra']], ['bajo', ['mide 40 px de alto']], ['azul', ['no va en el gris del texto']]]);
    const sinSubrayar = (await celular.evaluar(faltasDeBases, 'control', MEDIDAS)).enlace.filter((f) => /a\.(bueno|sin-icono|bajo|azul) /.test(f));
    assert.deepEqual(sinSubrayar.map((f) => /a\.([\w-]+)/.exec(f)[1]), ['sin-icono', 'bajo', 'azul']);
    assert.equal(movimientosSueltos('.a { transition: color 180ms var(--ease); }\n.b { animation: x var(--m-in) linear; }').length, 2);
    assert.deepEqual(movimientosSueltos(':root { --m-in: 150ms; }\n.a { transition: color var(--m-in) var(--ease); }\n.gato-error__ala { animation: x .09s linear; }\n.f { background: linear-gradient(90deg, red, blue); }'), []);
  });
});

/**
 * Responde la pantalla del CV que está abierta, como lo haría la persona, y sigue. Corre dentro de la página.
 * `antes` es lo que contesta a «¿Ha trabajado antes?»; en «Mi primer trabajo» contesta que sí a todo.
 */
async function responderCv(antes, otroTrabajo) {
  const app = document.querySelector('#app');
  const todos = (s) => [...app.querySelectorAll(s)];
  const radios = todos('input[type=radio]');
  if (radios.length) {
    const quiere = radios[0].name === 'antes' ? antes : ['vender', 'atender', 'organizar', 'preparar'].includes(radios[0].name) ? 'si' : null;
    (radios.find((r) => r.value === quiere) ?? radios[0]).click();
  }
  todos('input[type=checkbox]').slice(0, 2).forEach((c) => c.click());
  for (const t of todos('input[type=text], input[type=tel]')) {
    t.value = t.id === 'cv-nombre' ? 'Rosa Quispe Huamán' : t.type === 'tel' ? '987654321' : 'Preparé las salsas de la casa';
    t.dispatchEvent(new Event('input', { bubbles: true }));
  }
  for (const s of todos('select')) { s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); }
  const agregar = app.querySelector('[data-accion="cv-otro-trabajo"]');
  if (agregar && otroTrabajo) agregar.click();
  else (app.querySelector('form') ? app.querySelector('form').requestSubmit() : app.querySelector('.btn-1').click());
  await globalThis.__ver.quieta();
}

describe('el CV a toques de la maqueta (RF-TAL-29)', () => {
  let servidor, celular;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    celular = await abrirChrome({ ...CELULAR, antes: AYUDAS, zona: 'America/Lima' });
  });
  after(async () => {
    await celular?.cerrar();
    await servidor?.cerrar();
  });

  /** Recorre las pantallas de un camino hasta el final y le pasa cada una a `mirar`. */
  async function recorrerCv(nav, { antes, otroTrabajo = false, tema = 'claro', mirar }) {
    await abrirMaqueta(nav, servidor.origen, 'visita', 'cv-inicio', { tema });
    const vistas = [];
    for (let k = 0; k < 80; k += 1) {
      const paso = await nav.evaluar(() => location.hash);
      vistas.push(paso);
      await mirar?.(paso);
      if (paso === '#cv-listo') return vistas;
      await nav.evaluar(responderCv, antes, otroTrabajo && !vistas.includes('#cv-oficio-1'));
    }
    throw new Error(`El CV no terminó: ${vistas.join(' ')}`);
  }

  /** Una sola pregunta, un solo botón ámbar y su avance, en cada pantalla (EX-10). */
  function faltasDelPaso(donde) {
    const { visible } = globalThis.__ver;
    const faltas = [];
    const ambar = [...document.querySelectorAll('#app .btn-1')].filter(visible).length;
    if (ambar > 1) faltas.push(`${donde}: ${ambar} botones ámbar`);
    const titulos = [...document.querySelectorAll('#app h1')].filter(visible).length;
    if (titulos !== 1) faltas.push(`${donde}: ${titulos} títulos`);
    const campos = [...document.querySelectorAll('#app form input, #app form select')].filter(visible);
    const grupos = new Set(campos.filter((c) => c.type !== 'text' && c.type !== 'tel').map((c) => c.name || c.id));
    const sueltos = campos.filter((c) => c.type === 'text' || c.type === 'tel' || c.tagName === 'SELECT');
    if (grupos.size + (sueltos.length > 2 ? 2 : sueltos.length) > 3) faltas.push(`${donde}: más de una pregunta en la misma pantalla`);
    const rotulo = document.querySelector('#app .cv-cab .rotulo')?.textContent ?? '';
    if (!/^(Pregunta \d+ de \d+|Último paso)$/.test(rotulo)) faltas.push(`${donde}: no dice cuánto falta («${rotulo}»)`);
    if (!/^Atrás/.test(document.querySelector('#app .cv-cab a')?.textContent.trim() ?? '')) faltas.push(`${donde}: no tiene «Atrás»`);
    return faltas;
  }

  const CAMINOS = [
    ['con trabajo, en claro', { antes: 'si', otroTrabajo: true, tema: 'claro' }],
    ['con trabajo, en oscuro', { antes: 'si', tema: 'oscuro' }],
    ['mi primer trabajo, en claro', { antes: 'no', tema: 'claro' }],
    ['mi primer trabajo, en oscuro', { antes: 'no', tema: 'oscuro' }],
  ];
  for (const [nombre, camino] of CAMINOS) {
    caso(`RF-TAL-29, EX-10, EX-18: cada pantalla del CV a 360 px (${nombre}) cumple las bases`, {}, async () => {
      const faltas = [];
      let vistas = 0;
      const mirar = async (paso) => {
        vistas += 1;
        const donde = `360 px, ${nombre}, ${paso}`;
        const f = await celular.evaluar(faltasDeBases, donde, MEDIDAS);
        faltas.push(...Object.values(f).flat(), ...(paso === '#cv-inicio' || paso === '#cv-listo' ? [] : await celular.evaluar(faltasDelPaso, donde)));
        faltas.push(...(await celular.evaluar(marcoCompleto, donde, LINEA_PRIVADA)));
      };
      await recorrerCv(celular, { ...camino, mirar });
      assert.ok(vistas >= 14, `solo vi ${vistas} pantallas`);
      return faltas;
    });
  }

  test('RF-TAL-29: Atrás no pierde lo escrito, y el CV no trae lo que no debe', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'cv-nombre');
    await celular.evaluar(() => { location.hash = 'cv-inicio'; });
    await recorrerCv(celular, { antes: 'si' });
    const dice = await celular.evaluar(async () => {
      location.hash = 'cv-nombre';
      await globalThis.__ver.quieta();
      return document.querySelector('#cv-nombre').value;
    });
    assert.equal(dice, 'Rosa Quispe Huamán');
    const hoja = await celular.evaluar(async () => {
      location.hash = 'cv-revisa';
      await globalThis.__ver.quieta();
      return document.querySelector('.cv-hoja').textContent;
    });
    assert.deepEqual(hoja.match(/\bDNI\b|años de edad|nacimiento|estado civil|\bsexo\b|puntaje|\bfoto\b/gi) ?? [], []);
    assert.match(hoja, /Celular: 987654321/);
  });

  test('RF-TAL-29: el celular solo sale si se escribió', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'cv-revisa');
    const hoja = await celular.evaluar(async () => {
      const e = window.C.cvEstado();
      Object.assign(e, { antes: 'si', nombre: 'Luis Ramos', celular: '' });
      window.C.render();
      return document.querySelector('.cv-hoja').textContent;
    });
    assert.ok(!hoja.includes('Celular'), hoja);
    assert.ok(hoja.includes('Luis Ramos'));
  });

  test('RF-TAL-29: seis tareas por trabajo, dos propias de 120 letras y tres trabajos', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'cv-inicio');
    const r = await celular.evaluar(async () => {
      const C = window.C, e = C.cvEstado(), D = window.D;
      const ir = async (h) => { location.hash = h; await globalThis.__ver.quieta(); };
      Object.assign(e, { antes: 'si' });
      e.trabajos[0].oficio = 'cocina';
      await ir('cv-tareas-0');
      for (const c of document.querySelectorAll('#app input[type=checkbox]')) c.click();
      const marcadas = e.trabajos[0].tareas.length;
      const cuenta = document.querySelector('[data-cv-cuenta]').textContent;
      const propias = [...document.querySelectorAll('#app input[type=text]')];
      propias[0].value = 'a'.repeat(300);
      propias[0].dispatchEvent(new Event('input', { bubbles: true }));
      const largo = e.trabajos[0].propias[0].length;
      const tope = D.cv.topes;
      for (let i = 0; i < 4; i += 1) { if (e.trabajos.length < tope.trabajos) e.trabajos.push({ oficio: 'caja', lugar: '', tiempo: '', tareas: [], propias: ['', ''] }); }
      await ir('cv-tareas-2');
      const siguiente = [...window.C.cvEstado().trabajos].length;
      document.querySelector('#app form').requestSubmit();
      await globalThis.__ver.quieta();
      return { marcadas, cuenta, campos: propias.length, largo, trabajos: siguiente, despues: location.hash, maxlength: propias[0].maxLength };
    });
    assert.equal(r.marcadas, 6);
    assert.equal(r.cuenta, 'Lleva 6 de 6.');
    assert.equal(r.campos, 2);
    assert.equal(r.largo, 0, 'con seis ya elegidas no se puede escribir otra');
    assert.equal(r.maxlength, 120);
    assert.equal(r.trabajos, 3);
    assert.equal(r.despues, '#cv-estudios', 'con tres trabajos ya no ofrece agregar otro');
  });

  test('RF-TAL-29: «Mi primer trabajo» no pregunta estudios ni nombra a la familia', async () => {
    const visto = [];
    await recorrerCv(celular, { antes: 'no', mirar: async (paso) => visto.push([paso, await celular.evaluar(() => document.querySelector('#app main').textContent)]) });
    assert.ok(!visto.some(([paso]) => paso === '#cv-estudios'));
    assert.deepEqual(visto.map(([paso]) => paso).slice(1, 5), ['#cv-antes', '#cv-vender', '#cv-tareas-vender', '#cv-atender']);
    const texto = visto.map(([, t]) => t).join(' ');
    assert.deepEqual(texto.match(/estudi|madre|padre|\bhij[oa]s?\b|abuel|famili|cuid[ée] a /gi) ?? [], []);
    const cuatroNo = await celular.evaluar(async () => {
      const e = window.C.cvEstado();
      Object.assign(e, { antes: 'no', pn: { vender: 'no', atender: 'no', organizar: 'no', preparar: 'no' }, pnTareas: [], propias: ['', ''], nombre: 'Luis Ramos' });
      window.C.render();
      location.hash = 'cv-revisa';
      await globalThis.__ver.quieta();
      return [...document.querySelectorAll('.cv-hoja h3')].map((h) => h.textContent);
    });
    assert.deepEqual(cuatroNo, ['Trabajo que busca', 'Horarios en que puede trabajar', '¿Quiere agregar algo?'], 'sin secciones vacías ni estudios');
  });

  test('RF-TAL-29: guardar en este teléfono, que se actualice solo y que Borrar lo quite', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'cv-listo');
    await celular.evaluar(async () => {
      Object.assign(window.C.cvEstado(), { antes: 'si', nombre: 'Rosa Quispe' });
      window.C.render();
    });
    assert.equal(await celular.evaluar(() => localStorage.getItem('talento-maqueta-cv-guardado')), null, 'sin tocarlo no queda nada');
    const linea = await celular.evaluar(() => document.querySelector('#app main').textContent);
    assert.match(linea, /Si el celular es prestado, no lo guarde\./);
    await tocar(celular, '[data-accion="cv-guardar"]');
    assert.ok(await celular.evaluar(() => document.querySelector('[data-accion="cv-borrar"]').offsetHeight >= 48), 'guardado, Borrar está a la vista');
    assert.match(await celular.evaluar(() => localStorage.getItem('talento-maqueta-cv-guardado')), /Rosa Quispe/);
    await celular.evaluar(async () => {
      location.hash = 'cv-nombre';
      await globalThis.__ver.quieta();
      const n = document.querySelector('#cv-nombre');
      n.value = 'Rosa Quispe Huamán';
      n.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.match(await celular.evaluar(() => localStorage.getItem('talento-maqueta-cv-guardado')), /Rosa Quispe Huamán/);
    await celular.evaluar(async () => { location.hash = 'cv-listo'; await globalThis.__ver.quieta(); });
    await tocar(celular, '[data-accion="cv-borrar"]');
    assert.equal(await celular.evaluar(() => localStorage.getItem('talento-maqueta-cv-guardado')), null);
  });

  test('RF-TAL-29: con uno guardado, al entrar lo dice y deja seguir o borrar', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'cv-inicio');
    await celular.evaluar(() => localStorage.setItem('talento-maqueta-cv-guardado', JSON.stringify({ antes: 'si', nombre: 'Rosa Quispe' })));
    await celular.ir(`${servidor.origen}/prototipos/talento-rediseno/index.html?${Math.random()}#cv-inicio`);
    const dice = await celular.evaluar(() => document.querySelector('#app main').textContent);
    assert.match(dice, /Tiene un CV guardado en este teléfono/);
    assert.match(dice, /Seguir con mi CV/);
    await tocar(celular, '[data-accion="cv-borrar-y-empezar"]');
    assert.equal(await celular.evaluar(() => localStorage.getItem('talento-maqueta-cv-guardado')), null);
  });

  test('RF-TAL-29, EX-12: desde la revisión corrige una parte y vuelve a ella', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'cv-inicio');
    const donde = await celular.evaluar(async () => {
      Object.assign(window.C.cvEstado(), { antes: 'si', nombre: 'Rosa Quispe', distrito: 'Comas' });
      location.hash = 'cv-revisa';
      await globalThis.__ver.quieta();
      const pasos = [];
      document.querySelector('#app [data-accion="cv-corregir"][data-paso="nombre"]').click();
      for (let k = 0; k < 5 && location.hash !== '#cv-revisa'; k += 1) {
        await globalThis.__ver.quieta();
        pasos.push([location.hash, document.querySelector('#app .btn-1').textContent]);
        document.querySelector('#app form').requestSubmit();
        await globalThis.__ver.quieta();
      }
      return pasos;
    });
    assert.deepEqual(donde, [['#cv-nombre', 'Seguir'], ['#cv-distrito', 'Seguir'], ['#cv-celular', 'Volver a mi CV']]);
  });

  test('RF-TAL-29, EX-11, EX-12: «Deshacer» devuelve solo el trabajo quitado, y volver al mismo oficio no borra sus tareas', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'cv-inicio');
    const r = await celular.evaluar(async () => {
      const cv = () => window.C.cvEstado();
      const uno = (oficio, tareas) => ({ oficio, lugar: '', tiempo: '', tareas, propias: ['', ''] });
      Object.assign(cv(), { antes: 'si', nombre: 'Rosa', trabajos: [uno('cocina', ['a', 'b']), uno('caja', ['c'])] });
      location.hash = 'cv-revisa';
      await globalThis.__ver.quieta();
      document.querySelector('#app [data-accion="cv-quitar-trabajo"][data-i="0"]').click();
      await globalThis.__ver.quieta();
      const quitado = cv().trabajos.map((t) => t.oficio);
      cv().trabajos[0].lugar = 'Bodega';
      [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Deshacer').click();
      await globalThis.__ver.quieta();
      const devuelto = cv().trabajos.map((t) => [t.oficio, t.lugar]);
      location.hash = 'cv-oficio-0';
      await globalThis.__ver.quieta();
      const elegir = (v) => document.querySelector(`#app input[type="radio"][value="${v}"]`).click();
      elegir('caja');
      const conOtro = cv().trabajos[0].tareas.length;
      elegir('cocina');
      return { quitado, devuelto, conOtro, deVuelta: cv().trabajos[0].tareas };
    });
    assert.deepEqual(r, { quitado: ['caja'], devuelto: [['cocina', ''], ['caja', 'Bodega']], conOtro: 0, deVuelta: ['a', 'b'] });
  });

  test('RF-TAL-29: sin nombre no baja el PDF y lleva a esa pregunta; con nombre, dice qué hacer si no baja', async () => {
    await abrirMaqueta(celular, servidor.origen, 'visita', 'cv-listo');
    await celular.evaluar(() => { Object.assign(window.C.cvEstado(), { antes: 'si', nombre: '' }); });
    await tocar(celular, '[data-accion="cv-bajar"]');
    assert.equal(await celular.evaluar(() => location.hash), '#cv-nombre');
    await celular.evaluar(async () => { window.C.cvEstado().nombre = 'Rosa Quispe'; location.hash = 'cv-listo'; await globalThis.__ver.quieta(); });
    await tocar(celular, '[data-accion="cv-bajar"]');
    const dice = await celular.evaluar(() => document.querySelector('#app main').textContent);
    assert.match(dice, /se llama «CV-Rosa-Quispe\.pdf»/);
    assert.match(dice, /¿No se bajó\?/);
  });

  test('RF-TAL-29: la maqueta dice lo mismo que la web: las tarjetas y las opciones del Perú, y las preguntas del catálogo', async () => {
    const pe = JSON.parse(leer('paquetes/paises/pe/cv.json'));
    const frases = (lista) => lista.map((x) => x.texto);
    const d = await celular.evaluar(() => window.D.cv);
    assert.deepEqual(d.tarjetas, Object.fromEntries(Object.entries(pe.oficios).map(([k, v]) => [k, frases(v)])));
    assert.deepEqual(d.generales, frases(pe.generales));
    assert.deepEqual([d.tiempos, d.estudios, d.horarios], [frases(pe.tiempos), frases(pe.estudios), frases(pe.horarios)]);
    assert.deepEqual(Object.fromEntries([...d.oficios, d.otro].map((o) => [o.v, o.t])), pe.nombres);
    assert.deepEqual(d.primer.map((p) => [p.k, p.pregunta, p.tarjetas]), pe.primerTrabajo.map((p) => [p.codigo, p.pregunta, frases(p.tareas)]));
    // Cada pregunta y cada botón, con las palabras del catálogo del CV.
    const catalogo = JSON.parse(leer('paquetes/textos/catalogo/es-PE/talento-cv.json'));
    const maqueta = leer('prototipos/talento-rediseno/cv.js');
    const claves = Object.keys(catalogo).filter((k) => k.startsWith('talento.cv.final.') || /\.(pregunta|pregunta_otro|falta|se_salta|consejo|en_blanco|volver_a_mi_cv|agregar|no|quitar|repasar|seguir|bajar|boton|borrar|borrado|borrado_aqui|quitado|prestado)$/.test(k));
    assert.ok(claves.length > 30, `solo ${claves.length} claves`);
    assert.deepEqual(claves.filter((k) => !maqueta.includes(catalogo[k])).map((k) => `${k}: ${catalogo[k]}`), []);
    // Y la puerta del inicio.
    const inicio = leer('prototipos/talento-rediseno/persona.js');
    for (const k of ['cv', 'cv_texto', 'cv_boton']) assert.ok(inicio.includes(TEXTOS[`talento.inicio.${k}`]), k);
  });

  test('RF-TAL-29: las tarjetas no nombran a nadie de la familia, ni cuentan a quién se cuidó', async () => {
    const tarjetas = await celular.evaluar(() => {
      const d = window.D.cv;
      return [...Object.values(d.tarjetas).flat(), ...d.generales, ...d.primer.flatMap((p) => [p.pregunta, p.titulo, ...p.tarjetas])];
    });
    assert.ok(tarjetas.length > 80);
    assert.deepEqual(tarjetas.filter((t) => /madre|padre|\bhij[oa]s?\b|abuel|famili|cuid[ée] a |\bniñ|enferm|\btío|\bprim[oa]\b/i.test(t)), []);
    assert.ok(tarjetas.every((t) => t.split(/\s+/).length <= 25), 'cada tarjeta cabe en 25 palabras');
  });
});

/**
 * RF-TAL-40 en la maqueta (R31 T1): la lista pública se busca con dos campos, «Oficio» y «Distrito», y Mis avisos
 * trae una página y «Ver más avisos». Lo demás que dibujaba la maqueta (texto libre, «Toda Lima», atajos,
 * «Más filtros», «Ordenar por») sale de la pantalla: la especificación lo deja fuera. Los filtros de Mis avisos volvieron
 * con R43 (RF-TAL-51).
 * Se mira a 375 px, el ancho de la tarea, y en computadora. Ninguna espera es un tiempo fijo: se espera la condición.
 */
describe('la lista pública y Mis avisos de la maqueta (RF-TAL-40)', () => {
  // A 375 px. La barra de la maqueta (Ver como, Pantallas, Notas) no cabe en una ventana de 375: Chrome la ensancha a unos 420
  // y la pantalla se vería más ancha de lo que es. Por eso el «celular» es la ventana de una computadora con el marco del
  // celular de la maqueta, de 375 px de contenido, que es lo que la pantalla ve. Lo que mide el marco lo comprueba una prueba.
  const ANCHO_DEL_CELULAR = 375;
  let servidor, celular, computadora;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    celular = await abrirChrome({ ancho: 1024, alto: 900, antes: AYUDAS, zona: 'America/Lima' });
    computadora = await abrirChrome({ ...COMPUTADORA, antes: AYUDAS, zona: 'America/Lima' });
  });
  after(async () => {
    await celular?.cerrar();
    await computadora?.cerrar();
    await servidor?.cerrar();
  });
  const cadaUna = () => [celular, computadora];

  /** Los avisos que se ven ahora, en su orden, por su identificador. */
  const aLaVista = (nav) => nav.evaluar(() => [...document.querySelectorAll('#app .lista-av .av .av__puesto a')].map((a) => a.dataset.id));
  /** Los avisos que la lista muestra de principio a fin, con «Ver más avisos» si hace falta. */
  const ids = async (nav) => {
    await nav.evaluar(hastaElFinal, 'mas-trabajos');
    return aLaVista(nav);
  };
  const texto = (nav, selector) => nav.evaluar((s) => {
    const el = document.querySelector(s);
    return el?.checkVisibility() ? globalThis.__ver.plano(el.innerText) : '';
  }, selector);
  const enQue = (nav) => nav.evaluar(() => location.hash);
  /** Elige en el campo de oficio, como lo haría la persona. */
  const elegirOficio = (nav, valor) => nav.evaluar(async (v) => {
    const campo = document.querySelector('#bl-oficio');
    if (!campo) throw new Error(`No está el campo «Oficio» en ${location.hash}.`);
    campo.value = v;
    campo.dispatchEvent(new Event('change', { bubbles: true }));
    await globalThis.__ver.quieta();
  }, valor);
  /** Escribe unas letras en el campo de distrito y devuelve lo que la lista ofrece. */
  const escribirDistrito = (nav, letras) => nav.evaluar(async (l) => {
    const campo = document.querySelector('#bl-distrito');
    if (!campo) throw new Error(`No está el campo «Distrito» en ${location.hash}.`);
    campo.value = l;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    await globalThis.__ver.quieta();
    return [...document.querySelectorAll('#bl-distrito-lista [data-accion="lista-distrito"]')].map((b) => ({ id: b.dataset.id, texto: b.textContent.trim() }));
  }, letras);
  const elegirDistrito = async (nav, letras, id) => {
    const ofrecidos = await escribirDistrito(nav, letras);
    assert.ok(ofrecidos.some((o) => o.id === id), `«${letras}» no ofrece ${id}: ${JSON.stringify(ofrecidos)}`);
    await tocar(nav, `#bl-distrito-lista [data-id="${id}"]`);
  };
  /** Abre la maqueta; en el celular, con el marco de 375 px de contenido. */
  const abrir = async (nav, rol, ruta) => {
    await abrirMaqueta(nav, servidor.origen, rol, ruta, nav === celular ? { vista: 'cel' } : {});
    if (nav === celular) await nav.evaluar(anchoDelMarco, ANCHO_DEL_CELULAR);
  };
  /** Abre la lista con una dirección: así la abre quien recibe el enlace. */
  const abrirLista = (nav, direccion = 'avisos', rol = 'visita') => abrir(nav, rol, direccion);
  const visibles = (nav) => nav.evaluar(() => window.C.E.avisos.filter((a) => !a.estado).map((a) => a.id));

  test('RF-TAL-40: el buscador son dos campos con su nombre, «Oficio» y «Distrito», y ningún otro', async () => {
    for (const nav of cadaUna()) for (const rol of ['visita', 'persona']) {
      await abrirLista(nav, 'avisos', rol);
      const buscador = await nav.evaluar(() => {
        const f = document.querySelector('#app form[role="search"]');
        if (!f) return null;
        const campos = [...f.querySelectorAll('input:not([type="hidden"]), select, textarea')].filter(globalThis.__ver.visible);
        const rotulo = (c) => globalThis.__ver.plano(f.querySelector(`label[for="${c.id}"]`)?.innerText);
        return { campos: campos.map((c) => [c.tagName.toLowerCase(), c.id, rotulo(c)]), opciones: [...(f.querySelector('#bl-oficio')?.options ?? [])].map((o) => [o.value, o.textContent.trim()]) };
      });
      assert.ok(buscador, `${rol}: la lista no trae su buscador`);
      assert.deepEqual(buscador.campos, [['select', 'bl-oficio', 'Oficio'], ['input', 'bl-distrito', 'Distrito']], `${rol}: ${JSON.stringify(buscador.campos)}`);
      // Los oficios son los del catálogo (los nueve de Talento y «Otro oficio»), sin escribirlos a mano.
      const catalogo = await nav.evaluar(() => [['', 'Todos los oficios'], ...window.D.cv.oficios.map((o) => [o.v, o.t]), ['otro', 'Otro oficio']]);
      assert.deepEqual(buscador.opciones, catalogo);
    }
  });

  test('RF-TAL-40: lo que la especificación deja fuera ya no está en la lista pública', async () => {
    const fuera = ['Puesto u oficio', 'Toda Lima', 'Cerca de mi casa', 'Más filtros', 'Ordenar por', '¿Qué busca hoy?'];
    for (const nav of cadaUna()) for (const rol of ['visita', 'persona']) {
      await abrirLista(nav, 'avisos', rol);
      const dice = await texto(nav, '#app');
      assert.deepEqual(fuera.filter((t) => dice.includes(t)), [], `${rol}: la pantalla todavía dice lo que R31 deja fuera`);
      const controles = await nav.evaluar(() => [...document.querySelectorAll('#app [data-accion="atajo"], #app [data-accion="mas-filtros"], #app [data-cambio="orden"], #app [data-cambio="tipo"], #app input[name="q"], #app input[type="search"]')].map((n) => n.outerHTML.slice(0, 60)));
      assert.deepEqual(controles, [], `${rol}: quedan controles de lo que R31 deja fuera`);
    }
  });

  test('RF-TAL-40: elegir un oficio deja solo sus avisos, del más nuevo al más viejo, y la dirección lo guarda', async () => {
    for (const nav of cadaUna()) {
      await abrirLista(nav);
      assert.equal(await texto(nav, '#lista-titulo'), 'Trabajos publicados');
      assert.equal(await texto(nav, '#lista-resultado'), '', 'sin filtro no hay nada que decir');
      await elegirOficio(nav, 'cocina');
      assert.equal(await enQue(nav), '#avisos-oficio=cocina');
      assert.deepEqual(await ids(nav), ['a15', 'a8']);
      assert.equal(await texto(nav, '#lista-titulo'), 'Trabajos publicados', 'el oficio solo no cambia el título');
      assert.equal(await texto(nav, '#lista-resultado b'), 'Cocina');
      await elegirOficio(nav, 'otro');
      assert.deepEqual(await ids(nav), ['a6', 'a10']);
      assert.equal(await texto(nav, '#lista-resultado b'), 'Otro oficio');
    }
  });

  test('RF-TAL-40: elegir un distrito de la lista deja solo sus avisos y el título lo dice', async () => {
    for (const nav of cadaUna()) {
      await abrirLista(nav);
      const ofrecidos = await escribirDistrito(nav, 'com');
      assert.deepEqual(ofrecidos.map((o) => o.texto), ['Comas, Lima']);
      await tocar(nav, '#bl-distrito-lista [data-id="comas"]');
      assert.equal(await enQue(nav), '#avisos-distrito=comas');
      assert.deepEqual(await ids(nav), ['a3', 'a4', 'a2']);
      assert.equal(await texto(nav, '#lista-titulo'), 'Trabajos en Comas, Lima');
      assert.equal(await texto(nav, '#lista-resultado b'), 'Todos los oficios en Comas, Lima');
      assert.equal(await nav.evaluar(() => document.querySelector('#bl-distrito').value), 'Comas, Lima', 'el campo conserva lo elegido');
    }
  });

  test('RF-TAL-40: el oficio y el distrito se combinan, y el resultado dice con qué filtro está', async () => {
    for (const nav of cadaUna()) {
      await abrirLista(nav);
      await elegirOficio(nav, 'cocina');
      await elegirDistrito(nav, 'san mar', 'san-martin-de-porres');
      assert.equal(await enQue(nav), '#avisos-oficio=cocina&distrito=san-martin-de-porres');
      assert.deepEqual(await ids(nav), ['a15', 'a8']);
      assert.equal(await texto(nav, '#lista-titulo'), 'Trabajos en San Martín de Porres, Lima');
      assert.equal(await texto(nav, '#lista-resultado b'), 'Cocina en San Martín de Porres, Lima');
      assert.match(await texto(nav, '#lista-resultado b'), /^[^\d]*$/, 'no dice cuántos hay en total');
      // Quitar el distrito dejando escrito nada: queda el oficio.
      await nav.evaluar(async () => {
        const campo = document.querySelector('#bl-distrito');
        campo.value = '';
        campo.dispatchEvent(new Event('input', { bubbles: true }));
        await globalThis.__ver.quieta();
      });
      assert.equal(await enQue(nav), '#avisos-oficio=cocina');
    }
  });

  test('RF-TAL-40: sin avisos con ese filtro, la página lo dice y «Quitar los filtros» devuelve la lista', async () => {
    for (const nav of cadaUna()) {
      await abrirLista(nav, 'avisos-oficio=cocina&distrito=comas');
      assert.deepEqual(await ids(nav), []);
      assert.equal(await texto(nav, '#lista-resultado b'), 'Cocina en Comas, Lima', 'dice con qué filtro está');
      const vacia = await texto(nav, '#lista-vacia');
      assert.ok(vacia.includes('Todavía no hay avisos con ese filtro'), vacia);
      assert.ok(vacia.includes('Quitar los filtros'), vacia);
      assert.equal(await nav.evaluar(() => document.querySelectorAll('#app [data-accion="quitar-filtros"]').length), 1, 'una sola salida, no dos botones iguales');
      await tocar(nav, '#lista-vacia [data-accion="quitar-filtros"]');
      assert.equal(await enQue(nav), '#avisos');
      assert.deepEqual((await ids(nav)).sort(), (await visibles(nav)).sort());
      assert.equal(await texto(nav, '#lista-titulo'), 'Trabajos publicados');
      assert.equal(await nav.evaluar(() => [document.querySelector('#bl-oficio').value, document.querySelector('#bl-distrito').value]).then((v) => v.join('|')), '|');
    }
  });

  test('RF-TAL-40: con avisos, «Quitar los filtros» también está a la mano', async () => {
    await abrirLista(celular, 'avisos-oficio=cocina');
    assert.deepEqual(await ids(celular), ['a15', 'a8']);
    await tocar(celular, '#lista-resultado [data-accion="quitar-filtros"]');
    assert.equal(await enQue(celular), '#avisos');
  });

  test('RF-TAL-40: dos distritos con el mismo nombre no se mezclan: la lista los distingue por su provincia', async () => {
    for (const nav of cadaUna()) {
      await abrirLista(nav);
      const ofrecidos = await escribirDistrito(nav, 'independ');
      assert.deepEqual(ofrecidos.map((o) => o.texto).sort(), ['Independencia, Huaraz', 'Independencia, Lima']);
      await tocar(nav, '#bl-distrito-lista [data-id="independencia-lima"]');
      assert.deepEqual(await ids(nav), ['a9', 'a10']);
      // El local pasa a Huaraz: el filtro de Lima ya no lo trae y el de Huaraz sí.
      await nav.evaluar(async () => { Object.assign(window.C.sede('s7'), { provincia: 'Huaraz' }); window.C.ir('avisos-distrito=independencia-lima'); await globalThis.__ver.quieta(); });
      assert.deepEqual(await ids(nav), []);
      await nav.evaluar(async () => { window.C.ir('avisos-distrito=independencia-huaraz'); await globalThis.__ver.quieta(); });
      assert.deepEqual(await ids(nav), ['a9', 'a10']);
      assert.equal(await texto(nav, '#lista-titulo'), 'Trabajos en Independencia, Huaraz');
    }
  });

  test('RF-TAL-40: un aviso cuyo local no tiene distrito de la lista sale sin filtro y no sale al filtrar por distrito', async () => {
    await abrirLista(computadora);
    await computadora.evaluar(async () => { Object.assign(window.C.sede('s5'), { distrito: 'Pueblo nuevo', provincia: '' }); window.C.ir('avisos'); await globalThis.__ver.quieta(); });
    assert.ok((await ids(computadora)).includes('a7'));
    await computadora.evaluar(async () => { window.C.ir('avisos-distrito=santiago-de-surco'); await globalThis.__ver.quieta(); });
    assert.deepEqual(await ids(computadora), ['a5', 'a6']);
  });

  test('RF-TAL-40: la lista pública trae una página y «Ver más avisos» hasta el último, cada aviso una vez', async () => {
    for (const nav of cadaUna()) {
      await abrirLista(nav);
      const pagina = await nav.evaluar(() => window.D.paginaDeTrabajos);
      const primera = await aLaVista(nav);
      assert.equal(primera.length, pagina);
      await tocar(nav, '#app [data-accion="mas-trabajos"]');
      const segunda = await aLaVista(nav);
      assert.deepEqual(segunda.slice(0, pagina), primera, 'lo que ya se veía queda en su lugar');
      assert.equal(await nav.evaluar(() => document.activeElement?.dataset.id), segunda[pagina], 'el foco sigue en el primero que llegó');
      const todos = await ids(nav);
      assert.deepEqual([...todos].sort(), (await visibles(nav)).sort());
      // Otro filtro es otra lista: vuelve a su primera página.
      await elegirOficio(nav, 'cocina');
      await elegirOficio(nav, '');
      assert.deepEqual(await aLaVista(nav), primera);
    }
  });

  test('RF-TAL-40: un oficio o un distrito que no existe no rompe la lista: se muestra sin él y se dice', async () => {
    for (const nav of cadaUna()) {
      await abrirLista(nav, 'avisos-oficio=zzz&distrito=nada');
      const dice = await texto(nav, '#lista-aviso');
      assert.match(dice, /oficio/i);
      assert.match(dice, /distrito/i);
      assert.equal(await enQue(nav), '#avisos', 'la dirección queda sin lo que no existe');
      assert.equal(await texto(nav, '#lista-titulo'), 'Trabajos publicados');
      assert.deepEqual((await ids(nav)).sort(), (await visibles(nav)).sort());
      await abrirLista(nav, 'avisos-oficio=zzz&distrito=comas');
      assert.deepEqual(await ids(nav), ['a3', 'a4', 'a2']);
      assert.match(await texto(nav, '#lista-aviso'), /oficio/i);
      assert.doesNotMatch(await texto(nav, '#lista-aviso'), /distrito/i);
      assert.equal(await enQue(nav), '#avisos-distrito=comas');
    }
  });

  test('RF-TAL-40: quien abre la dirección ve la misma lista, y «Atrás» vuelve a la que veía', async () => {
    for (const nav of cadaUna()) {
      await abrirLista(nav);
      await elegirOficio(nav, 'cocina');
      const soloOficio = await ids(nav);
      await elegirDistrito(nav, 'san mar', 'san-martin-de-porres');
      const direccion = await enQue(nav);
      const completa = await ids(nav);
      // Otra persona recibe el enlace por WhatsApp.
      await abrirLista(nav, direccion.slice(1));
      assert.deepEqual(await ids(nav), completa);
      assert.equal(await nav.evaluar(() => [document.querySelector('#bl-oficio').value, document.querySelector('#bl-distrito').value].join('|')), 'cocina|San Martín de Porres, Lima');
      // «Atrás»: espera la condición (que la dirección cambie), no un tiempo.
      await abrirLista(nav);
      await elegirOficio(nav, 'cocina');
      await elegirDistrito(nav, 'san mar', 'san-martin-de-porres');
      await nav.evaluar(async () => {
        const cambio = new Promise((listo) => addEventListener('hashchange', () => listo(undefined), { once: true }));
        history.back();
        await cambio;
        await globalThis.__ver.quieta();
      });
      assert.equal(await enQue(nav), '#avisos-oficio=cocina');
      assert.deepEqual(await ids(nav), soloOficio);
      assert.equal(await nav.evaluar(() => document.querySelector('#bl-oficio').value), 'cocina');
    }
  });

  /** Lo que cabe en el marco: el marco mide lo pedido y ningún control de la pantalla se sale por un lado. */
  const cabeEnElMarco = (selectores) => {
    const marco = document.getElementById('marco'), m = marco.getBoundingClientRect(), { visible } = globalThis.__ver;
    const fuera = [...document.querySelectorAll(selectores)].filter(visible).filter((n) => { const r = n.getBoundingClientRect(); return r.left < m.left - 0.5 || r.right > m.right + 0.5; });
    return { ancho: marco.clientWidth, desborda: document.getElementById('app').scrollWidth > document.getElementById('app').clientWidth, fuera: fuera.map((n) => `${n.tagName.toLowerCase()}.${[...n.classList].join('.')}#${n.id}`) };
  };

  test('RF-TAL-40: a 375 px la lista cabe, y los dos campos se leen y se tocan', async () => {
    for (const direccion of ['avisos', 'avisos-oficio=cocina&distrito=san-martin-de-porres', 'avisos-oficio=cocina&distrito=comas', 'avisos-oficio=zzz&distrito=nada']) {
      await abrirLista(celular, direccion);
      const medidas = await celular.evaluar(cabeEnElMarco, '#app h1, #app h2, #app label, #app select, #app input, #app .av, #app .vacio, #app .aviso-s, #app [data-accion="quitar-filtros"], #app [data-accion="quitar-distrito"]');
      assert.equal(medidas.ancho, ANCHO_DEL_CELULAR);
      assert.deepEqual([medidas.desborda, medidas.fuera], [false, []], direccion);
      const campos = await celular.evaluar(() => ['#bl-oficio', '#bl-distrito'].map((s) => { const c = document.querySelector(s), r = c.getBoundingClientRect(); return { visible: globalThis.__ver.visible(c), alto: r.height, ancho: r.width }; }));
      for (const c of campos) assert.ok(c.visible && c.alto >= 48 && c.ancho > 200, `${direccion}: ${JSON.stringify(c)}`);
    }
    // La lista de distritos que se abre al escribir también cabe.
    await abrirLista(celular);
    await escribirDistrito(celular, 'san');
    const abierta = await celular.evaluar(cabeEnElMarco, '#bl-distrito-lista .btn');
    assert.deepEqual([abierta.desborda, abierta.fuera], [false, []]);
  });

  test('RF-TAL-40: al quitar los atajos de la lista, ninguna pantalla queda con un botón sin quien lo atienda', async () => {
    await abrirLista(computadora);
    const pantallas = await computadora.evaluar(() => Object.entries(window.C.RUTAS).flatMap(([ruta, r]) => r.roles.map((rol) => [rol, r.p ? `${ruta}-${r.p}` : ruta])));
    const huerfanas = [];
    // La postulación cerrada de la maqueta (p4) es la que ofrecía «Ver avisos sin experiencia», un atajo que ya no existe.
    for (const [rol, ruta] of [...pantallas, ['persona', 'postulacion-p4']]) {
      await irEnMaqueta(computadora, rol, ruta);
      const sin = await computadora.evaluar(() => [...new Set([...document.querySelectorAll('#app [data-accion], #capas [data-accion]')].map((b) => b.dataset.accion))].filter((a) => !window.C.A[a]));
      if (sin.length) huerfanas.push(`${rol} ${ruta}: ${sin.join(', ')}`);
    }
    assert.deepEqual(huerfanas, [], 'un botón que no hace nada: se dibuja una acción que ninguna parte de la maqueta atiende');
  });

  test('RF-TAL-40: la postulación cerrada lleva a la lista de avisos sin prometer un atajo que la lista ya no tiene', async () => {
    for (const nav of cadaUna()) {
      await abrir(nav, 'persona', 'postulacion-p4');
      const salida = await nav.evaluar(() => {
        const b = [...document.querySelectorAll('#app .tarjeta a.btn[href="#avisos"], #app .tarjeta button.btn')].find((x) => globalThis.__ver.visible(x) && x.closest('section')?.querySelector('h2')?.textContent.includes('se cerró'));
        return b ? { etiqueta: globalThis.__ver.plano(b.textContent), enlace: b.getAttribute('href'), etiquetaDeAccion: b.dataset.accion ?? null } : null;
      });
      assert.ok(salida, 'la postulación cerrada no ofrece una salida a la lista');
      assert.equal(salida.enlace, '#avisos', 'la salida es un enlace a la lista, no una acción que filtra');
      assert.equal(salida.etiqueta, 'Ver los avisos');
      await tocar(nav, '#app a.btn[href="#avisos"]');
      assert.equal(await enQue(nav), '#avisos');
      assert.equal(await texto(nav, '#lista-titulo'), 'Trabajos publicados');
    }
  });

  // ---------- Mis avisos ----------
  /** Los avisos de la tabla de Mis avisos, por su identificador. */
  const filas = (nav) => nav.evaluar(() => [...document.querySelectorAll('#app tbody tr a[href^="#postulantes-"]')].map((a) => a.getAttribute('href').slice('#postulantes-'.length)));

  test('RF-TAL-40: Mis avisos trae una página y «Ver más avisos» hasta el último, cada aviso una vez', async () => {
    for (const nav of cadaUna()) {
      await abrir(nav, 'negocio', 'mis-avisos');
      const total = await nav.evaluar(() => window.C.E.avisos.filter((a) => a.negocio === window.D.negocioSesion).length);
      const pagina = await nav.evaluar(() => window.D.paginaDeAvisos);
      assert.ok(pagina >= 1 && pagina < total, `la maqueta necesita más avisos (${total}) que una página (${pagina}) para mostrar «Ver más»`);
      await tocar(nav, '#app label:has(input[name="filtro-av"][value="todos"])');
      const primera = await filas(nav);
      assert.equal(primera.length, pagina);
      assert.equal(await texto(nav, '#app [data-accion="mas-avisos"]'), 'Ver más avisos');
      // Del más nuevo al más viejo.
      assert.deepEqual(primera, ['a1', 'a12', 'a13']);
      await tocar(nav, '#app [data-accion="mas-avisos"]');
      const todos = await filas(nav);
      assert.deepEqual(todos, ['a1', 'a12', 'a13', 'a2', 'a11']);
      assert.equal(new Set(todos).size, total, 'cada aviso, una vez, también el más antiguo');
      assert.equal(await texto(nav, '#app [data-accion="mas-avisos"]'), '', 'en la última página ya no hay «Ver más»');
    }
  });

  test('RF-TAL-51: Mis avisos se filtra, y cada filtro dice cuántos tiene, contados todos', async () => {
    const elegir = (nav, v) => tocar(nav, `#app label:has(input[name="filtro-av"][value="${v}"])`);
    for (const nav of cadaUna()) {
      await abrir(nav, 'negocio', 'mis-avisos');
      const suyos = await nav.evaluar(() => window.C.E.avisos.filter((a) => a.negocio === window.D.negocioSesion).map((a) => ({ id: a.id, estado: a.estado ?? '', vence: a.vence })));
      const esAbierto = (a) => ['', 'pausado'].includes(a.estado);
      const espera = { abiertos: suyos.filter(esAbierto), por_vencer: suyos.filter((a) => !a.estado && a.vence <= 5), cerrados: suyos.filter((a) => !esAbierto(a)), todos: suyos };
      assert.ok(espera.abiertos.length && espera.cerrados.length && espera.por_vencer.length, 'los datos de la maqueta muestran cada filtro con algo');
      const cuentas = await nav.evaluar(() => Object.fromEntries([...document.querySelectorAll('#app input[name="filtro-av"]')].map((i) => [i.value, Number(i.closest('label').querySelector('.cuenta').textContent)])));
      assert.deepEqual(cuentas, Object.fromEntries(Object.entries(espera).map(([v, l]) => [v, l.length])));
      assert.equal(await nav.evaluar(() => document.querySelector('#app input[name="filtro-av"]:checked').value), 'abiertos', 'al entrar, los abiertos');
      for (const v of ['por_vencer', 'cerrados']) {
        await elegir(nav, v);
        const ids = new Set(espera[v].map((a) => a.id));
        const vistos = await filas(nav);
        assert.ok(vistos.length > 0 && vistos.every((id) => ids.has(id)), `${v}: ${vistos}`);
      }
    }
  });

  test('RF-TAL-40: Mis avisos vuelve a su primera página al volver', async () => {
    for (const nav of cadaUna()) {
      await abrir(nav, 'negocio', 'mis-avisos');
      await tocar(nav, '#app label:has(input[name="filtro-av"][value="todos"])');
      await tocar(nav, '#app [data-accion="mas-avisos"]');
      assert.equal((await filas(nav)).length, 5);
      await irEnMaqueta(nav, 'negocio', 'panel');
      await irEnMaqueta(nav, 'negocio', 'mis-avisos');
      await tocar(nav, '#app label:has(input[name="filtro-av"][value="todos"])');
      assert.equal((await filas(nav)).length, await nav.evaluar(() => window.D.paginaDeAvisos));
    }
  });

  test('RF-TAL-40: a 375 px Mis avisos, con su «Ver más avisos», cabe y el botón se toca', async () => {
    await abrir(celular, 'negocio', 'mis-avisos');
    await tocar(celular, '#app label:has(input[name="filtro-av"][value="todos"])');
    // La tabla se desliza de lado dentro de su caja, como en todo Mis avisos de hoy: se mide la caja, no cada columna.
    const medir = () => celular.evaluar(cabeEnElMarco, '#app h1, #app [data-accion="mas-avisos"], #app .tabla-caja');
    const antes = await medir();
    assert.equal(antes.ancho, ANCHO_DEL_CELULAR);
    assert.deepEqual([antes.desborda, antes.fuera], [false, []]);
    const boton = await celular.evaluar(() => { const r = document.querySelector('#app [data-accion="mas-avisos"]').getBoundingClientRect(); return { alto: r.height, ancho: r.width }; });
    assert.ok(boton.alto >= 48 && boton.ancho >= 48, JSON.stringify(boton));
    // EX-29: en el teléfono «Postulantes» se esconde, y lo que dice baja bajo el puesto.
    const enElPuesto = await celular.evaluar(() => {
      const fila = document.querySelector('#app tbody tr'), se = (e) => e.getClientRects().length > 0;
      return { columna: se(fila.querySelector('.cuenta-t')), dice: fila.querySelector('.solo-cel').innerText, total: fila.querySelector('.cuenta-t').textContent };
    });
    assert.equal(enElPuesto.columna, false);
    assert.ok(enElPuesto.dice.startsWith(`${enElPuesto.total} postulante`), enElPuesto.dice);
    await tocar(celular, '#app [data-accion="mas-avisos"]');
    const despues = await medir();
    assert.deepEqual([despues.desborda, despues.fuera], [false, []]);
  });
});

// ---------- Las cuatro pantallas de primer nivel (R36) ----------

/**
 * Las cuatro pantallas, con cada cuenta que las ve: su nombre, el papel, la ruta y sus botones discretos.
 * Eran cinco: «Mi cuenta» salió de la ronda y conserva el diseño de producción (FA, 2026-12-23, R39). Lo suyo se
 * mira en su propio grupo, «Mi cuenta de la maqueta».
 */
const CUATRO_PANTALLAS = [
  ['Inicio, sin cuenta', 'visita', 'avisos', []],
  ['Inicio, de quien busca trabajo', 'persona', 'avisos', []],
  ['Inicio, de un negocio', 'negocio', 'avisos', []],
  ['La ficha del trabajo, sin cuenta', 'visita', 'aviso-a1', ['Volver a los trabajos', 'Reportar este aviso']],
  ['La ficha del trabajo, de quien ya postuló', 'persona', 'aviso-a3', ['Volver a los trabajos', 'Reportar este aviso']],
  ['La ficha del trabajo, para su negocio', 'negocio', 'aviso-a1', ['Volver a Mis avisos']],
  ['Postulantes', 'negocio', 'postulantes-a1', ['Volver al aviso']],
  ['Postulantes, de otro aviso', 'negocio', 'postulantes-a2', ['Volver al aviso']],
  ['Registre su negocio', 'persona', 'abrir-negocio', ['Volver a su cuenta']],
  ['Registre su negocio, de quien ya tiene uno', 'negocio', 'abrir-negocio', ['Volver a su cuenta']],
];

/** La portada cobalto abre la pantalla y la franja la cierra, con la línea de 2 px que la separa (guía de marca). */
function portadaConFranja(donde, oscuro) {
  const { visible } = globalThis.__ver;
  const portada = document.querySelector('.portada-cap');
  if (!visible(portada)) return [`${donde}: no abre con la portada`];
  const faltas = [];
  const titulos = [...document.querySelectorAll('#app h1')].filter(visible);
  if (titulos.length !== 1 || !portada.contains(titulos[0])) faltas.push(`${donde}: su único título no está en la portada`);
  const franjas = [...document.querySelectorAll('#app .franja-v')].filter(visible);
  const franja = franjas[0];
  if (franjas.length !== 1 || portada.nextElementSibling !== franja) return [...faltas, `${donde}: la franja no cierra la portada`];
  if (franja.clientHeight !== 4) faltas.push(`${donde}: la franja mide ${franja.clientHeight} px`);
  const muestra = franja.appendChild(document.createElement('i'));
  muestra.style.color = `var(${oscuro ? '--borde-control' : '--fondo'})`;
  const color = getComputedStyle(muestra).color, e = getComputedStyle(franja);
  muestra.remove();
  // Sobre una página clara, la línea va arriba y es del color de la página; sobre una oscura, arriba y abajo.
  for (const [lado, ancho, suyo] of [['arriba', e.borderTopWidth, e.borderTopColor], ['abajo', e.borderBottomWidth, e.borderBottomColor]]) {
    const lleva = lado === 'arriba' || oscuro;
    if (ancho !== (lleva ? '2px' : '0px') || (lleva && suyo !== color)) faltas.push(`${donde}: la línea de ${lado} de la franja mide ${ancho}, de color ${suyo}`);
  }
  return faltas;
}

/** Cada botón discreto que la pantalla tiene que traer, por su palabra, y el libro del pie. */
function losDiscretos(donde, palabras, medidas) {
  const { visible, plano, leFaltaParaDiscreto } = globalThis.__ver;
  return [...palabras, 'Libro de reclamaciones'].flatMap((palabra) => {
    const el = [...document.querySelectorAll('#app a, #app button')].find((b) => visible(b) && plano(b.innerText) === palabra);
    if (!el) return [`${donde}: falta el botón discreto «${palabra}»`];
    return leFaltaParaDiscreto(el, medidas.alto).map((f) => `${donde}: «${palabra}» no es un botón discreto, ${f}`);
  });
}

/** Un enlace subrayado que no va dentro de una frase. */
function enlacesSueltos(donde) {
  const { visible, plano } = globalThis.__ver;
  const enFrase = (el) => [...el.parentNode.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  return [...document.querySelectorAll('#app a, #app button, #app summary')]
    .filter((el) => visible(el) && !enFrase(el) && [el, ...el.querySelectorAll('*')].some((n) => getComputedStyle(n).textDecorationLine.includes('underline')))
    .map((el) => `${donde}: «${plano(el.innerText).slice(0, 40)}» es un enlace suelto subrayado`);
}

/** Un ámbar como mucho. En la computadora ningún botón pasa del ancho del panel; en el teléfono el ámbar va a todo el ancho. */
function losBotones(donde, telefono) {
  const { visible, plano } = globalThis.__ver;
  const ANCHO_DEL_PANEL = 360;
  const ambar = [...document.querySelectorAll('#app .btn-1')].filter(visible);
  const faltas = ambar.length > 1 ? [`${donde}: ${ambar.length} botones ámbar`] : [];
  for (const b of telefono ? ambar : [...document.querySelectorAll('.portada-cap .btn, #principal .btn')].filter(visible)) {
    const ancho = Math.round(b.getBoundingClientRect().width), caja = getComputedStyle(b.parentElement);
    const suCaja = b.parentElement.clientWidth - Number.parseFloat(caja.paddingLeft) - Number.parseFloat(caja.paddingRight);
    if (telefono && ancho < suCaja - 1) faltas.push(`${donde}: «${plano(b.innerText)}» mide ${ancho} px y no va a todo el ancho`);
    if (!telefono && ancho > ANCHO_DEL_PANEL) faltas.push(`${donde}: «${plano(b.innerText)}» mide ${ancho} px, a todo el ancho`);
  }
  return faltas;
}

/** Tocar cualquier punto de cada pieza lleva a su destino: las cuatro esquinas y el centro. */
function seTocaEntera(donde, selector) {
  const { visible, plano } = globalThis.__ver;
  const piezas = [...document.querySelectorAll(selector)].filter(visible);
  if (!piezas.length) return [`${donde}: no hay ${selector}`];
  return piezas.flatMap((p) => {
    p.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = p.getBoundingClientRect(), d = 6;
    const puntos = [[r.left + d, r.top + d], [r.right - d, r.top + d], [r.left + d, r.bottom - d], [r.right - d, r.bottom - d], [r.left + r.width / 2, r.top + r.height / 2]];
    const destino = p.matches('a, button') ? p : p.querySelector('a, button');
    const muertos = puntos.filter(([x, y]) => !destino || document.elementFromPoint(x, y)?.closest('a, button') !== destino);
    return muertos.length ? [`${donde}: «${plano(p.innerText).slice(0, 40)}» no se toca en ${muertos.length} de 5 puntos`] : [];
  });
}

/** La firma, la portada, el contenido y el pie empiezan y terminan en el mismo borde. */
function mismosBordes(donde, ancho) {
  const { visible } = globalThis.__ver;
  const caja = (s) => {
    const el = [...document.querySelectorAll(s)].find(visible);
    if (!el) return null;
    const r = el.getBoundingClientRect(), e = getComputedStyle(el), marco = document.getElementById('app').getBoundingClientRect().left;
    return [Math.round(r.left + Number.parseFloat(e.paddingLeft) - marco), Math.round(r.right - Number.parseFloat(e.paddingRight) - marco)];
  };
  const cajas = { 'la portada': caja('.portada-cap .banda-v__dentro'), 'el contenido': caja('#principal .pagina'), 'el pie': caja('.pie-v__dentro') };
  const faltas = Object.entries(cajas).filter(([, c]) => !c || c[0] !== cajas['la portada']?.[0] || c[1] !== cajas['la portada']?.[1]).map(([que, c]) => `${donde}: ${que} va de ${c?.join(' a ')} y no comparte el borde`);
  const firma = Math.round(document.querySelector('.cab-v__marca').getBoundingClientRect().left - document.getElementById('app').getBoundingClientRect().left);
  if (firma !== cajas['la portada']?.[0]) faltas.push(`${donde}: la firma empieza en ${firma} y no comparte el borde`);
  if (ancho >= 1240 && cajas['el contenido'] && cajas['el contenido'][1] - cajas['el contenido'][0] !== 1176) faltas.push(`${donde}: el contenido mide ${cajas['el contenido'][1] - cajas['el contenido'][0]} px y no 1176, como en las demás pantallas (EX-33)`);
  return faltas;
}

/** Lo que se sale de la pantalla y los botones que cortan su texto. Lo que va en una caja que se desplaza no cuenta. */
function desbordes(donde) {
  const { visible, plano } = globalThis.__ver;
  const app = document.getElementById('app'), marco = app.getBoundingClientRect();
  const seDesplaza = (el) => {
    for (let n = el.parentElement; n && n !== app; n = n.parentElement) if (!n.matches('[data-rollo], .shell-v') && getComputedStyle(n).overflowX !== 'visible') return true;
    return false;
  };
  return [...app.querySelectorAll('*')].filter((el) => visible(el) && !el.closest('svg, .oculto')).flatMap((el) => {
    const r = el.getBoundingClientRect(), quien = `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} «${plano(el.innerText).slice(0, 30)}»`;
    if ((r.right > marco.right + 1 || r.left < marco.left - 1) && !seDesplaza(el)) return [`${donde}: ${quien} se sale de la pantalla`];
    return el.matches('.btn, .btn-discreto') && el.scrollWidth > el.clientWidth + 1 ? [`${donde}: ${quien} corta su texto`] : [];
  });
}

/** Lo que se toca y mide menos de 48 px de ancho. Una palabra dentro de una frase mide lo que la frase (EX-18). */
function controlesAngostos(donde, alto) {
  const { visible, plano } = globalThis.__ver;
  const enFrase = (el) => getComputedStyle(el).display === 'inline' && [...el.parentNode.childNodes].some((n) => n !== el && n.nodeType === 3 && n.textContent.trim());
  const estirado = (el) => {
    const e = getComputedStyle(el, '::after');
    return e.content !== 'none' && e.position === 'absolute' ? el.offsetParent : el;
  };
  return [...document.querySelectorAll('#app :is(a, button, select, textarea, summary, input:not([type=checkbox]):not([type=radio]), label:has(input))')]
    .filter((el) => visible(el) && !enFrase(el))
    .map((el) => [el, estirado(el).getBoundingClientRect().width])
    .filter(([, ancho]) => ancho < alto - 0.5)
    .map(([el, ancho]) => `${donde}: «${el.ariaLabel || plano(el.innerText)}» mide ${ancho.toFixed(1)} px de ancho`);
}

/** El contraste AA de cada texto con el fondo que tiene detrás: 4,5 a 1, o 3 a 1 si es grande (EX-18). */
function contrastesBajos(donde) {
  const { visible, plano } = globalThis.__ver;
  const canales = (c) => {
    const n = c.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number);
    return [...(c.startsWith('color(') ? n.slice(0, 3).map((x) => x * 255) : n.slice(0, 3)), n[3] ?? 1];
  };
  const sobre = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const luz = (c) => c.slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const fondoDe = (el) => {
    // La píldora elegida lleva detrás la marca que viaja, que no es su padre.
    const marca = el.closest('.pildoras label:has(input:checked)')?.parentElement.querySelector('.pildoras__marca');
    if (marca) return canales(getComputedStyle(marca).backgroundColor);
    const capas = [];
    for (let n = el; n; n = n.parentElement) {
      const c = canales(getComputedStyle(n).backgroundColor);
      if (c[3]) capas.push(c);
      if (c[3] === 1) break;
    }
    return capas.reduceRight((b, a) => sobre(a, b), [255, 255, 255, 1]);
  };
  const faltas = [...document.querySelectorAll('#app *')]
    .filter((el) => visible(el) && !el.closest('svg, .oculto, .marca-producto, [disabled]') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
    .flatMap((el) => {
      const e = getComputedStyle(el), fondo = fondoDe(el), px = Number.parseFloat(e.fontSize);
      const [clara, oscura] = [luz(sobre(canales(e.color), fondo)), luz(fondo)].sort((a, b) => b - a);
      const razon = (clara + 0.05) / (oscura + 0.05), pide = px >= 24 || (px >= 18.66 && Number(e.fontWeight) >= 700) ? 3 : 4.5;
      return razon + 0.005 < pide ? [`${donde}: «${plano(el.innerText).slice(0, 30)}» tiene un contraste de ${razon.toFixed(2)} a 1`] : [];
    });
  return [...new Set(faltas)];
}

describe('las cuatro pantallas de primer nivel de la maqueta (R36)', () => {
  let servidor, nav;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    // Una sola ventana, más ancha que la pantalla más ancha: el ancho de cada caso lo pone el marco.
    nav = await abrirChrome({ ancho: 1500, alto: 900, antes: AYUDAS, zona: 'America/Lima', menosMovimiento: true });
  });
  after(async () => {
    await nav?.cerrar();
    await servidor?.cerrar();
  });

  const COMPU = 1440, TELEFONO = 375;
  const abrir = (rol, ruta, opciones) => abrirEnMarco(nav, servidor.origen, rol, ruta, opciones);
  /** Abre cada pantalla con cada cuenta y junta las faltas que `mirar` encuentra. */
  const enLasCuatro = async (opciones, mirar) => {
    const faltas = [];
    for (const [nombre, rol, ruta, discretos] of CUATRO_PANTALLAS) {
      await abrir(rol, ruta, opciones);
      const sigue = await nav.evaluar(() => window.C.E.rol);
      if (sigue !== rol) { faltas.push(`${nombre}: la maqueta no la dibuja para «${rol}»`); continue; }
      const donde = `${nombre}, a ${opciones.ancho ?? COMPU} px${opciones.tema === 'oscuro' ? ', en oscuro' : ''}`;
      faltas.push(...(await mirar(donde, discretos)));
    }
    return faltas;
  };
  const leer = (selector) => leerDe(nav, selector);

  caso('R36: cada pantalla abre con su portada, y la franja la cierra con la línea que la separa del cobalto', {}, async () => {
    const faltas = [];
    for (const tema of ['claro', 'oscuro']) for (const ancho of [COMPU, TELEFONO]) {
      faltas.push(...(await enLasCuatro({ ancho, tema }, (donde) => nav.evaluar(portadaConFranja, donde, tema === 'oscuro'))));
    }
    return faltas;
  });

  caso('EX-18, R36: volver, reportar y el libro son botones discretos', {}, async () => {
    const faltas = [];
    for (const ancho of [COMPU, TELEFONO]) faltas.push(...(await enLasCuatro({ ancho }, (donde, discretos) => nav.evaluar(losDiscretos, donde, discretos, MEDIDAS))));
    return faltas;
  });

  caso('EX-18, R36: ninguna de las cuatro pantallas tiene un enlace suelto subrayado', {}, () =>
    enLasCuatro({}, (donde) => nav.evaluar(enlacesSueltos, donde)));

  caso('EX-10, R36: un solo botón ámbar, del ancho de su texto en la computadora y a todo el ancho en el teléfono', {}, async () => [
    ...(await enLasCuatro({}, (donde) => nav.evaluar(losBotones, donde, false))),
    ...(await enLasCuatro({ ancho: TELEFONO }, (donde) => nav.evaluar(losBotones, donde, true))),
  ]);

  caso('R36: la tarjeta de un trabajo y una postulación se tocan enteras', {}, async () => {
    const faltas = [];
    for (const ancho of [COMPU, TELEFONO]) {
      for (const [rol, ruta, selector] of [['visita', 'avisos', '.av'], ['negocio', 'postulantes-a1', '.pl:has(.pl__btn):not(:has(.btn-responder))']]) {
        await abrir(rol, ruta, { ancho });
        faltas.push(...(await nav.evaluar(seTocaEntera, `${ruta}, a ${ancho} px`, selector)));
      }
    }
    // En el teléfono cada postulación va de borde a borde (EX-29).
    faltas.push(...(await nav.evaluar(() => {
      const marco = document.getElementById('app').getBoundingClientRect();
      return [...document.querySelectorAll('.pl')].map((p) => p.getBoundingClientRect()).filter((r) => Math.abs(r.left - marco.left) > 1 || Math.abs(r.right - marco.right) > 1).slice(0, 1).map((r) => `la fila mide ${Math.round(r.width)} px y no llega a los bordes`);
    })));
    return faltas;
  });

  test('R36: el sueldo se lee igual en la tarjeta y en la ficha: la cifra grande, la moneda y los céntimos chicos, y la unidad', async () => {
    for (const ruta of ['avisos', 'aviso-a1']) for (const ancho of [COMPU, TELEFONO]) {
      await abrir('visita', ruta, { ancho });
      const sueldos = await nav.evaluar(() => [...document.querySelectorAll('#app .op__monto')].filter(globalThis.__ver.visible).map((m) => {
        const px = (n) => Number.parseFloat(getComputedStyle(n).fontSize);
        return { dice: globalThis.__ver.plano(m.innerText), cifra: Math.min(...[...m.querySelectorAll('.cifra')].map(px)), resto: Math.max(...[...m.querySelectorAll('small')].map(px)), horas: getComputedStyle(m.parentElement.querySelector('.op__detalle')).fontWeight };
      }));
      assert.ok(sueldos.length > 1, ruta);
      for (const s of sueldos) {
        assert.match(s.dice, /^S\/ [\d,]+\.\d\d( a [\d,]+\.\d\d)? (al mes|por día|por hora)$/, ruta);
        assert.ok(s.cifra >= s.resto * 1.4, `${ruta}: la cifra mide ${s.cifra} y el resto ${s.resto}`);
        assert.equal(s.horas, '400');
      }
    }
  });

  caso('R36: la firma, la portada, el contenido y el pie comparten el borde', {}, async () => {
    const faltas = [];
    for (const ancho of [COMPU, 768, TELEFONO]) faltas.push(...(await enLasCuatro({ ancho }, (donde) => nav.evaluar(mismosBordes, donde, ancho))));
    return faltas;
  });

  caso('EX-33: la firma, el menú y los botones de la cabecera no se mueven al ir de una pantalla a otra', {}, async () => {
    const faltas = [];
    const LADOS = [['visita', ['avisos', 'entrar-negocio', 'entrar', 'aviso-a1']], ['negocio', ['mis-avisos', 'postulantes-a1', 'panel', 'abrir-negocio']]];
    for (const ancho of [COMPU, 1200, 1024, 768, TELEFONO]) for (const [rol, rutas] of LADOS) {
      let primera;
      for (const ruta of rutas) {
        await abrir(rol, ruta, { ancho });
        const cab = await nav.evaluar(() => {
          const { visible } = globalThis.__ver;
          return JSON.stringify([...document.querySelectorAll('.cab-v :is(a, button)')].filter(visible).map((x) => Math.round(x.getBoundingClientRect().left)));
        });
        primera ??= { ruta, cab };
        if (cab !== primera.cab) faltas.push(`a ${ancho} px, ${rol}: en ${ruta} la cabecera va en ${cab} y en ${primera.ruta} en ${primera.cab}`);
      }
    }
    return faltas;
  });

  caso('EX-17, EX-18, R36: de 320 a 1440 px nada se sale y lo que se toca mide 48 px; a 320, 375 y 1440 las cuatro cumplen las bases', {}, async () => {
    const faltas = [];
    for (const ancho of [320, 360, TELEFONO, 390, 768, 1024, COMPU]) faltas.push(...(await enLasCuatro({ ancho }, async (donde) => [
      ...(await nav.evaluar(desbordes, donde)),
      ...(await nav.evaluar(controlesAngostos, donde, MEDIDAS.alto)),
      ...([320, TELEFONO, COMPU].includes(ancho) ? Object.values(await nav.evaluar(faltasDeBases, donde, MEDIDAS)).flat() : []),
    ])));
    return faltas;
  });

  caso('EX-17: a 320 px, la página de cada negocio y Guardados caben, con sus tarjetas de aviso', {}, async () => {
    const faltas = [];
    for (const [rol, ruta] of [['visita', 'negocio-trigo'], ['visita', 'negocio-tornillo'], ['persona', 'guardados']]) {
      await abrir(rol, ruta, { ancho: 320 });
      assert.ok(await nav.evaluar(() => document.querySelectorAll('.rejilla-av .av').length), ruta);
      faltas.push(...(await nav.evaluar(() => {
        const limite = document.querySelector('.pagina').getBoundingClientRect().right - Number.parseFloat(getComputedStyle(document.querySelector('.pagina')).paddingRight);
        return [...document.querySelectorAll('.rejilla-av > *')].map((x) => x.getBoundingClientRect().right - limite).filter((x) => x > 0.5).map((x) => `una tarjeta se sale ${Math.round(x)} px`);
      })).map((f) => `${ruta}: ${f}`));
      // Cada cuánto se paga empieza en el renglón de su importe, y «al mes» no se parte. «De subvención al mes» sí puede seguir abajo.
      faltas.push(...(await nav.evaluar(() => [...document.querySelectorAll('.rejilla-av .av__pago')].flatMap((m) => {
        const cifra = [...m.querySelector('b').getClientRects()].at(-1), texto = m.querySelector('span').firstChild;
        const palabras = [...texto.data.matchAll(/\S+/g)].map((p) => {
          const r = document.createRange();
          r.setStart(texto, p.index); r.setEnd(texto, p.index + p[0].length);
          return r.getBoundingClientRect();
        });
        const junto = palabras[0].top < cifra.bottom && palabras[0].bottom > cifra.top && palabras.at(-1).top === palabras.at(-2).top;
        return junto && m.scrollWidth <= m.clientWidth + 1 ? [] : [`«${globalThis.__ver.plano(m.innerText)}» deja solo cada cuánto se paga`];
      }))).map((f) => `${ruta}: ${f}`));
    }
    return faltas;
  });

  caso('EX-17, R36: la tarjeta de las opciones de pago tiene sus cuatro esquinas redondas, también para su negocio', {}, async () => {
    const faltas = [];
    for (const rol of ['visita', 'negocio']) {
      await abrir(rol, 'aviso-a1');
      // Lo que se pinta en la esquina de abajo: si el pie tapa la curva, ahí está el pie y no la página.
      faltas.push(...(await nav.evaluar((r) => {
        const caja = document.querySelector('.det-cap__der'), c = caja.getBoundingClientRect();
        return [...caja.children].filter((h) => {
          const e = getComputedStyle(h), b = h.getBoundingClientRect();
          return Math.abs(b.bottom - c.bottom) < 2 && e.backgroundColor !== 'rgba(0, 0, 0, 0)' && Number.parseFloat(e.borderBottomLeftRadius) < 1;
        }).map((h) => `${r}: «${h.className}» tapa las esquinas de abajo`);
      }, rol)));
    }
    return faltas;
  });

  caso('EX-17, R36: en la computadora «Publicar» conserva su palabra y no se pega al menú', {}, async () => {
    const faltas = [];
    for (const ancho of [760, 980, 1024, 1200, COMPU]) for (const ruta of ['postulantes-a1', 'mis-avisos', 'panel']) {
      await abrir('negocio', ruta, { ancho });
      const cab = await nav.evaluar(() => {
        const { visible, plano } = globalThis.__ver, boton = document.querySelector('.cab-v .btn-publicar');
        const ultimo = [...document.querySelectorAll('.cab-v__nav a')].filter(visible).pop();
        const cortados = [...document.querySelectorAll('.cab-v__nav a, .cab-v .btn-publicar')].filter((x) => visible(x) && x.scrollWidth > x.clientWidth + 1).map((x) => plano(x.innerText));
        return { dice: plano(boton.innerText), aire: ultimo ? document.querySelector('.cab-v__fin').getBoundingClientRect().left - ultimo.getBoundingClientRect().right : 99, cortados };
      });
      if (cab.dice !== 'Publicar') faltas.push(`a ${ancho} px, ${ruta}: el botón dice «${cab.dice}»`);
      if (cab.aire < 8) faltas.push(`a ${ancho} px, ${ruta}: el menú y los botones quedan a ${cab.aire.toFixed(1)} px`);
      faltas.push(...cab.cortados.map((t) => `a ${ancho} px, ${ruta}: «${t}» se corta`));
    }
    return faltas;
  });

  test('EX-22, R41: la pantalla se llama «Postulantes» en el menú, en la barra del teléfono y en su título, y los planes están en la cuenta', async () => {
    const nombre = 'Postulantes';
    await abrir('negocio', 'postulantes-a1');
    assert.equal(await leer('.portada-cap h1'), nombre);
    assert.equal(await leer('.cab-v__nav [aria-current="page"]'), nombre);
    assert.match(await nav.evaluar(() => document.title), new RegExp(`^${nombre}`));
    await nav.evaluar(() => { window.C.A['menu-cuenta'](document.querySelector('.cab-v [data-accion="menu-cuenta"]')); });
    assert.equal(await nav.evaluar(() => [...document.querySelectorAll('.menu a[href="#planes"]')].length), 1);
    await abrir('negocio', 'postulantes-a1', { ancho: TELEFONO });
    assert.equal(await leer('.tabs-cel [aria-current="page"]'), nombre);
    const nombres = await nav.evaluar(() => Object.values(window.C.RUTAS).map((r) => r.t));
    assert.ok(nombres.includes(nombre) && !nombres.includes('Quienes postulan'), nombres.join(', '));
  });

  caso('EX-19, R36: «al mes» va siempre en el renglón de su importe, también con un sueldo que va de uno a otro', {}, async () => {
    const faltas = [];
    let rangos = 0;
    for (const ancho of [320, 360, TELEFONO, 760, 900, 1024, COMPU]) for (const [rol, ruta] of [['visita', 'avisos'], ['visita', 'aviso-a1']]) {
      await abrir(rol, ruta, { ancho });
      if (ruta === 'avisos') await nav.evaluar(hastaElFinal, 'mas-trabajos');
      const montos = await nav.evaluar(() => [...document.querySelectorAll('#app .op__monto')].filter(globalThis.__ver.visible).map((m) => {
        const cifras = [...m.querySelectorAll('.cifra')], c = cifras.at(-1).getBoundingClientRect(), por = [...m.querySelectorAll('small')].at(-1).getBoundingClientRect();
        return { dice: globalThis.__ver.plano(m.innerText), rango: cifras.length > 1, juntos: por.top < c.bottom && por.bottom > c.top, sale: m.scrollWidth > m.clientWidth + 1 && getComputedStyle(m).display !== 'inline' };
      }));
      rangos += montos.filter((m) => m.rango).length;
      faltas.push(...montos.filter((m) => !m.juntos || m.sale).map((m) => `a ${ancho} px, ${ruta}: «${m.dice}» ${m.sale ? 'no cabe' : 'deja solo cada cuánto se paga'}`));
    }
    assert.ok(rangos > 6, 'la maqueta trae un sueldo que va de uno a otro');
    return faltas;
  });

  test('R36: los tres pasos de la portada empiezan en la misma línea', async () => {
    await abrir('visita', 'avisos');
    const lados = await nav.evaluar(() => [...document.querySelectorAll('.pasos-cap li p')].map((p) => Math.round(p.getBoundingClientRect().left * 10) / 10));
    assert.equal(lados.length, 3);
    assert.equal(new Set(lados).size, 1, lados.join(', '));
  });

  test('R36: el título de Trabajos publicados y «Ver el aviso» miden como el lienzo', async () => {
    const letra = (s) => nav.evaluar((x) => getComputedStyle(document.querySelector(x)).fontSize, s);
    for (const [ancho, titulo] of [[COMPU, '24px'], [TELEFONO, '20px']]) {
      await abrir('visita', 'avisos', { ancho });
      assert.equal(await letra('#lista-titulo'), titulo);
      assert.equal(await letra('.av-cap__ver'), '16px');
    }
  });

  test('R36: el registro manda a sumar locales donde la maqueta los tiene, «Sus locales»', async () => {
    await abrir('persona', 'abrir-negocio');
    const donde = /«([^»]+)»/.exec(await leer('.registro-cap__nota'))?.[1];
    assert.equal(donde, await nav.evaluar(() => window.C.RUTAS.locales.t));
  });

  test('R36: la cuenta sigue a un toque en la barra de abajo cuando la cabecera de un teléfono no la muestra', async () => {
    for (const [rol, ancho] of [['persona', 320], ['negocio', 320], ['negocio', TELEFONO]]) {
      await abrir(rol, 'cuenta', { ancho });
      assert.equal(await nav.evaluar(() => [...document.querySelectorAll('.cab-v [data-accion="menu-cuenta"]')].some(globalThis.__ver.visible)), false, `${rol}, a ${ancho} px`);
      await tocar(nav, '.tabs-cel [data-accion="menu-cuenta"]');
      // El menú aparece de a poco: se espera a que termine de verse, no un tiempo.
      const menu = await nav.evaluar(async () => {
        const m = document.querySelector('.menu');
        await Promise.all(m.getAnimations().map((x) => x.finished));
        return globalThis.__ver.visible(m) ? globalThis.__ver.plano(m.innerText) : '';
      });
      assert.match(menu, /Mi cuenta.*Salir/, `${rol}, a ${ancho} px`);
    }
  });

  caso('EX-18, R36: el contraste es AA en claro y en oscuro', {}, async () => {
    const faltas = [];
    for (const tema of ['claro', 'oscuro']) faltas.push(...(await enLasCuatro({ tema }, (donde) => nav.evaluar(contrastesBajos, donde))));
    return faltas;
  });

  test('R36, control: una pantalla mal hecha sale en cada revisión', async () => {
    await abrir('visita', 'avisos');
    const malas = await nav.evaluar(() => {
      const principal = document.querySelector('#principal .pagina');
      principal.insertAdjacentHTML('beforeend', `<p><a class="mala" href="#avisos" style="text-decoration:underline">Un enlace suelto</a></p>
        <button class="btn btn-1 mala" style="width:900px">Uno</button><button class="btn btn-1 mala">Dos</button><button class="btn-ico mala" style="width:44px">X</button>
        <p class="mala" style="width:3000px;color:#ccc;background:#fff">Un texto que se sale y no se lee</p>`);
      document.querySelector('.portada-cap').insertAdjacentHTML('afterend', '<p>Algo entre la portada y la franja</p>');
      principal.style.paddingLeft = '3px';
    });
    assert.equal(malas, undefined);
    const ve = async (funcion, ...datos) => (await nav.evaluar(funcion, 'control', ...datos)).join('\n');
    assert.match(await ve(portadaConFranja, false), /la franja no cierra la portada/);
    assert.match(await ve(losDiscretos, ['Uno'], MEDIDAS), /«Uno» no es un botón discreto, no lleva ícono/);
    assert.match(await ve(enlacesSueltos), /«Un enlace suelto» es un enlace suelto subrayado/);
    assert.match(await ve(losBotones, false), /botones ámbar[\s\S]*«Uno» mide 900 px, a todo el ancho/);
    assert.match(await ve(mismosBordes, 1440), /el contenido va de .* no comparte el borde/);
    assert.match(await ve(desbordes), /«Un texto que se sale y no se l» se sale de la pantalla/);
    assert.match(await ve(controlesAngostos, MEDIDAS.alto), /«X» mide 44\.0 px de ancho/);
    assert.match(await ve(contrastesBajos), /«Un texto que se sale y no se l» tiene un contraste de 1\.6/);
    assert.match(await ve(seTocaEntera, 'p.mala'), /no se toca en 5 de 5 puntos/);
  });

  caso('R36: con veinte opciones de pago, «Postular» sigue a la vista y la tarjeta cuenta las que no muestra', {}, async () => {
    const faltas = [];
    for (const ancho of [COMPU, TELEFONO]) {
      await abrir('visita', 'aviso-a1', { ancho });
      const ficha = await nav.evaluar(async () => {
        const a = window.C.aviso('a1');
        a.opciones = Array.from({ length: 20 }, (_, i) => ({ ...a.opciones[1], min: 80 + i }));
        window.C.render();
        await globalThis.__ver.quieta();
        const marco = document.getElementById('app').getBoundingClientRect(), b = document.querySelector('#app [data-accion="postular"]').getBoundingClientRect();
        return { enVista: b.top >= marco.top && b.bottom <= marco.bottom, opciones: document.querySelectorAll('.det__opciones .op').length };
      });
      assert.equal(ficha.opciones, 20, 'la ficha trae todas las opciones');
      if (!ficha.enVista) faltas.push(`a ${ancho} px, «Postular» quedó fuera de la vista`);
    }
    for (const [cuantas, resto] of [[20, 'y 17 opciones más'], [4, 'y 1 opción más'], [3, '']]) {
      await abrir('visita', 'avisos');
      const tarjeta = await nav.evaluar(async (n) => {
        const id = document.querySelector('#app .av a[data-id]').dataset.id, a = window.C.aviso(id);
        a.opciones = Array.from({ length: n }, (_, i) => ({ min: 80 + i, por: 'dia', horasSemana: 24, dias: 3, personas: 1 }));
        window.C.render();
        await globalThis.__ver.quieta();
        const t = document.querySelector('#app .av');
        return { filas: t.querySelectorAll('.op').length, dice: /y \d+ opci[oó]n(es)? más/.exec(globalThis.__ver.plano(t.innerText))?.[0] ?? '' };
      }, cuantas);
      if (tarjeta.filas !== 3 || tarjeta.dice !== resto) faltas.push(`con ${cuantas} opciones la tarjeta muestra ${tarjeta.filas} y dice «${tarjeta.dice}»`);
    }
    return faltas;
  });

  caso('RF-TAL-07, R36: el aviso de una persona con RUC no dice su nombre, dice «Negocio de una persona con RUC»', {}, async () => {
    const faltas = [];
    for (const [rol, ruta] of [['visita', 'aviso-a3'], ['persona', 'aviso-a4'], ['visita', 'negocio-tornillo']]) {
      await abrir(rol, ruta);
      if (rol === 'persona') await tocar(nav, '#app [data-accion="postular"]');
      const dice = await nav.evaluar(() => {
        const n = window.C.neg('tornillo');
        const todo = ['#app', '#capas'].map((x) => document.querySelector(x)).filter(Boolean).map((x) => globalThis.__ver.plano(x.innerText)).join(' ');
        return { nombra: [n.nombre, n.corto].filter((x) => todo.includes(x)), persona: todo.includes('Negocio de una persona con RUC') };
      });
      faltas.push(...dice.nombra.map((n) => `${rol}, ${ruta}: dice «${n}»`));
      if (!dice.persona) faltas.push(`${rol}, ${ruta}: no dice que es de una persona`);
    }
    // Control: el de una empresa sí dice su nombre.
    await abrir('visita', 'aviso-a1');
    assert.match(await leer('.portada-cap'), /Panadería Trigo Dorado/);
    return faltas;
  });

  caso('RF-TAL-07, R36: ninguna pantalla de quien busca trabajo ni sus novedades nombran a una persona con RUC', {}, async () => {
    const faltas = [];
    await abrir('persona', 'avisos');
    const pantallas = await nav.evaluar(() => Object.entries(window.C.RUTAS).flatMap(([ruta, r]) => r.roles.filter((rol) => ['visita', 'persona'].includes(rol)).map((rol) => [rol, r.p ? `${ruta}-${r.p}` : ruta])));
    assert.ok(pantallas.length > 12);
    const suya = await nav.evaluar(() => window.C.E.postulaciones.find((p) => window.C.neg(window.C.aviso(p.aviso).negocio).rucDePersonaNatural)?.id);
    assert.ok(suya, 'la maqueta trae una postulación al aviso de una persona con RUC');
    const nombrada = () => nav.evaluar(() => {
      const todo = ['#app', '#capas'].map((x) => document.querySelector(x)).filter(Boolean).map((x) => globalThis.__ver.plano(x.innerText)).join(' ');
      return window.D.negocios.filter((n) => n.rucDePersonaNatural).flatMap((n) => [n.nombre, n.corto, n.duena, n.duena.split(' ')[0]]).filter((x) => new RegExp(`(^|\\P{L})${x}(\\P{L}|$)`, 'u').test(todo));
    });
    for (const [rol, ruta] of [...pantallas, ['persona', `postulacion-${suya}`], ['persona', 'novedades']]) {
      await abrir(rol, ruta === 'novedades' ? 'avisos' : ruta);
      if (ruta === 'novedades') await tocar(nav, '#app [data-accion="novedades"]');
      // El mensaje que le escribió el negocio va firmado, y la firma tampoco lo nombra.
      if (ruta === `postulacion-${suya}`) await nav.evaluar(async (id) => {
        window.C.E.postulaciones.find((p) => p.id === id).chat = [{ de: 'negocio', t: 'Gracias por postular.', dias: 0, hora: '9:12' }];
        window.C.render();
        await globalThis.__ver.quieta();
      }, suya);
      faltas.push(...(await nombrada()).map((n) => `${rol}, ${ruta}: dice «${n}»`));
    }
    return faltas;
  });

  test('RF-TAL-17, R36: «Reportar este aviso» pregunta el motivo de la lista cerrada, sin texto libre, y dice que se recibió', async () => {
    const T = (clave) => TEXTOS[`talento.reportes.${clave}`];
    const motivos = Object.keys(TEXTOS).filter((k) => k.startsWith('talento.reportes.motivos.')).map((k) => TEXTOS[k]);
    assert.equal(motivos.length, 6);
    // Sin cuenta, con cuenta y quien ya postuló: reportar no pide entrar.
    for (const [rol, ruta] of [['visita', 'aviso-a1'], ['persona', 'aviso-a2'], ['persona', 'aviso-a3']]) {
      await abrir(rol, ruta);
      const dialogo = () => nav.evaluar(() => {
        const d = document.querySelector('#capas .dialogo');
        const visibles = [...document.querySelectorAll('.btn-1')].filter(globalThis.__ver.visible);
        return d && { botones: [...d.querySelectorAll('.panel__pie button')].map((b) => globalThis.__ver.plano(b.innerText)), ambarDentro: d.querySelectorAll('.btn-1').length, ambar: visibles.length, pildoras: d.querySelectorAll('.pildoras input[type=radio]').length, titulo: globalThis.__ver.plano(d.querySelector('h2').innerText), dice: globalThis.__ver.plano(d.innerText), motivos: [...d.querySelectorAll('label:has(input[type=radio])')].map((l) => globalThis.__ver.plano(l.innerText)), elegidos: d.querySelectorAll('input:checked').length, escribir: d.querySelectorAll('textarea, input:not([type=radio])').length };
      });
      const alBoton = (texto) => nav.evaluar(async (t) => {
        [...document.querySelectorAll('#app .btn-discreto, #capas .dialogo button')].find((b) => globalThis.__ver.plano(b.innerText) === t).click();
        await globalThis.__ver.quieta();
      }, texto);
      await alBoton(T('boton'));
      const abierto = await dialogo();
      assert.ok(abierto, `${rol}, ${ruta}: «${T('boton')}» no abre nada`);
      assert.equal(abierto.titulo, T('titulo'));
      assert.ok(abierto.dice.includes(T('texto')));
      assert.deepEqual([abierto.motivos, abierto.elegidos, abierto.escribir], [motivos, 0, 0]);
      // Como en la web (R12, T55): los motivos en píldoras, y el diálogo sin botón ámbar. El de la página es el único a la vista (EX-10).
      assert.equal(abierto.pildoras, motivos.length, 'los motivos no van en píldoras');
      assert.deepEqual(abierto.botones, [T('volver'), T('si')]);
      assert.equal(abierto.ambarDentro, 0, 'el diálogo lleva un botón ámbar');
      assert.ok(abierto.ambar <= 1, `${rol}, ${ruta}: ${abierto.ambar} botones ámbar a la vez`);
      await alBoton(T('si'));
      assert.ok((await dialogo())?.dice.includes(T('elija')), 'sin elegir el motivo no se envía, y lo dice');
      await tocar(nav, '#capas .dialogo label:has(input[type=radio])');
      assert.equal((await dialogo()).elegidos, 1);
      await alBoton(T('si'));
      assert.equal(await dialogo(), null);
      assert.equal(await leer('#capas .toast span'), T('recibido'));
    }
  });

  caso('EX-18, RF-TAL-17, R36: cada motivo de «Reportar este aviso» cabe en su píldora, y la elegida se rellena entera', {}, async () => {
    const faltas = [];
    for (const ancho of [320, TELEFONO, COMPU]) {
      await abrir('visita', 'aviso-a1', { ancho });
      await tocar(nav, '#app [data-accion="reportar-aviso"]');
      const pildoras = await nav.evaluar(async () => {
        const cuerpo = document.querySelector('#capas .dialogo .panel__cuerpo').getBoundingClientRect(), vistas = [];
        for (const l of document.querySelectorAll('#capas .dialogo label:has(input[type=radio])')) {
          l.click();
          await globalThis.__ver.quieta();
          const r = l.getBoundingClientRect(), marca = document.querySelector('#capas .pildoras__marca');
          vistas.push({ dice: globalThis.__ver.plano(l.innerText).slice(0, 30), alto: r.height, sale: r.left < cuerpo.left || r.right > cuerpo.right || l.scrollWidth > l.clientWidth + 1 || l.scrollHeight > l.clientHeight + 1, rellena: !!marca && marca.offsetWidth === l.offsetWidth && marca.offsetHeight === l.offsetHeight });
        }
        return vistas;
      });
      if (pildoras.length !== 6) faltas.push(`a ${ancho} px hay ${pildoras.length} motivos`);
      for (const p of pildoras) {
        if (p.sale) faltas.push(`a ${ancho} px, «${p.dice}» se sale de su píldora o del diálogo`);
        if (p.alto < MEDIDAS.alto - 0.5) faltas.push(`a ${ancho} px, «${p.dice}» mide ${p.alto} px de alto`);
        if (!p.rellena) faltas.push(`a ${ancho} px, «${p.dice}» elegida no se rellena entera`);
      }
    }
    return faltas;
  });

  caso('EX-18, R36: a 320 y a 375 px ningún botón de un diálogo corta su texto', {}, async () => {
    const faltas = [];
    for (const ancho of [320, TELEFONO]) for (const [rol, ruta, accion, id] of [['visita', 'aviso-a1', 'reportar-aviso'], ['negocio', 'cuenta', 'olvidarme'], ['persona', 'cuenta', 'cerrar-cuenta'], ['negocio', 'postulantes-a1', 'no-sigue', 'q2'], ['negocio', 'postulantes-a1', 'invitar', 'q2'], ['negocio', 'postulantes-a1', 'responder-q', 'q5']]) {
      await abrir(rol, ruta, { ancho });
      const cortados = await nav.evaluar(async (a, i) => {
        window.C.A[a]({ dataset: { id: i } });
        await globalThis.__ver.quieta();
        const botones = [...document.querySelectorAll('#capas .dialogo .btn')];
        if (!botones.length) throw new Error(`«${a}» no abre su diálogo.`);
        return botones.map((b) => [globalThis.__ver.plano(b.innerText), b.scrollWidth > b.clientWidth + 1]);
      }, accion, id);
      faltas.push(...cortados.filter(([, corta]) => corta).map(([t]) => `a ${ancho} px, «${t}» no cabe en su botón`));
    }
    return faltas;
  });

  caso('RF-TAL-08, R36: el panel de postular no elige por la persona y pide aceptar lo que el negocio verá', {}, async () => {
    await abrir('persona', 'aviso-a8');
    await tocar(nav, '#app [data-accion="postular"]');
    const faltas = [];
    const panel = () => leer('#capas .panel');
    const cuantas = () => nav.evaluar(() => window.C.E.postulaciones.length);
    const antes = await cuantas();
    if (await nav.evaluar(() => !!document.querySelector('#capas input[name="opcion-pago"]:checked'))) faltas.push('hay una opción elegida sola');
    await tocar(nav, '[data-accion="enviar-postulacion"]');
    if ((await cuantas()) !== antes) return [...faltas, 'se envió sin elegir la opción y sin aceptar'];
    if (!(await panel()).includes('Elija una opción.')) faltas.push('no dice qué falta al enviar sin elegir');
    if (!(await panel()).includes('Para postular, marque que acepta.')) faltas.push('no dice qué falta al enviar sin aceptar');
    // Con las dos respuestas, la postulación sale con la opción elegida.
    await tocar(nav, '#capas input[name="opcion-pago"][value="1"]', '#capas #acepta-postular');
    await nav.evaluar(() => { for (const t of document.querySelectorAll('#capas [data-pregunta]')) t.value = 'Sí.'; });
    await tocar(nav, '[data-accion="enviar-postulacion"]');
    if ((await cuantas()) !== antes + 1 || (await nav.evaluar(() => window.C.E.postulaciones.at(-1).opcion)) !== 1) faltas.push('no se envió con la opción elegida: se quedó sin elegir');
    return faltas;
  });

  /** Escribe en un campo como la persona, letra a letra o de golpe: la página recibe su «input». */
  const escribir = (id, v) => nav.evaluar(async (i, t) => {
    const c = document.getElementById(i);
    c.value = t;
    c.dispatchEvent(new Event('input', { bubbles: true }));
    await globalThis.__ver.quieta();
  }, id, v);
  const enviar = (formulario) => nav.evaluar(async (f) => { document.querySelector(`form[data-enviar="${f}"]`).requestSubmit(); await globalThis.__ver.quieta(); }, formulario);
  /** Lo que el registro dice después de enviarlo: cada campo marcado con su texto, la caja de abajo, dónde quedó el foco y en qué pantalla está. */
  const loQueDice = () => nav.evaluar(() => {
    const { plano } = globalThis.__ver;
    return {
      campos: Object.fromEntries([...document.querySelectorAll('#app form [aria-invalid="true"]')].map((c) => [c.id, plano(c.closest('.campo').querySelector('.error-campo')?.innerText ?? '')])),
      caja: plano(document.querySelector('#abrir-error, #ruc-error')?.innerText ?? ''),
      foco: document.activeElement.id,
      ruta: location.hash,
    };
  });
  const llenarRegistro = async (ruc) => {
    for (const [id, v] of [['rn-ruc', ruc], ['rn-nombre', 'Bodega La Esperanza'], ['rn-direccion', 'Av. Túpac Amaru 100'], ['rn-distrito', 'comas']]) await escribir(id, v);
    await tocar(nav, '[data-accion="registro-distrito-elegir"][data-id="comas"]');
  };

  caso('RF-TAL-02, R36: el registro muestra mientras se escribe cómo lo verá quien busca trabajo, también con el RUC de una persona', {}, async () => {
    await abrir('persona', 'abrir-negocio');
    const faltas = [];
    const vista = async (esperado, cuando) => {
      const dice = await leer('.registro-cap__vista .tarjeta');
      if (!dice.includes(esperado)) faltas.push(`${cuando}, la vista dice «${dice}» y no «${esperado}»`);
    };
    await escribir('rn-nombre', 'Bodega La Esperanza');
    await vista('Bodega La Esperanza', 'al escribir el nombre');
    await escribir('rn-distrito', 'San Juan');
    await vista('San Juan', 'al escribir el distrito');
    // Los cinco comienzos de un RUC: solo 20 es una empresa (paquetes/paises/pe/ruc.ts). Cada uno con su dígito bien puesto.
    for (const [ruc, esperado] of [['10123456781', 'Negocio de una persona con RUC'], ['15123456782', 'Negocio de una persona con RUC'], ['16123456789', 'Negocio de una persona con RUC'], ['17123456785', 'Negocio de una persona con RUC'], ['20123456786', 'Bodega La Esperanza']]) {
      await abrir('persona', 'abrir-negocio');
      await llenarRegistro(ruc);
      await vista(esperado, `con un RUC que empieza en ${ruc.slice(0, 2)}`);
      await vista('Comas', 'al elegir el distrito de la lista');
      await enviar('abrir-negocio');
      const { campos, ruta } = await loQueDice();
      if (campos['rn-ruc'] || ruta !== '#cuenta') faltas.push(`no acepta el RUC que empieza en ${ruc.slice(0, 2)}: ${JSON.stringify(campos)}`);
    }
    // Control: uno que no existe sí se rechaza, y dice por qué. Este tiene bien su último número: falla solo por su comienzo.
    await abrir('persona', 'abrir-negocio');
    await llenarRegistro('30123456781');
    await enviar('abrir-negocio');
    assert.deepEqual((await loQueDice()).campos, { 'rn-ruc': TEXTOS_DE_IDENTIDAD['identidad.errores.ruc_mal_escrito'] });
    return faltas;
  });

  test('R36, R29: hay una sola pantalla para registrar un negocio, y el menú «Pantallas» lleva a ella', async () => {
    await abrir('persona', 'avisos');
    const rutas = await nav.evaluar(() => Object.entries(window.C.RUTAS).filter(([, r]) => /registr/i.test(r.t)).map(([ruta]) => ruta));
    assert.deepEqual(rutas, ['abrir-negocio']);
    // Quien escribe la pantalla la escribe una vez: un formulario, y el RUC con un solo nombre en los datos.
    const codigo = ['datos', 'nucleo', 'persona', 'negocio', 'equipo'].map((f) => readFileSync(`${RAIZ}prototipos/talento-rediseno/${f}.js`, 'utf8')).join('\n');
    assert.equal(codigo.match(/<form[^>]*data-enviar="(abrir|registrar)-negocio"/g)?.length, 1);
    // En el menú «Pantallas» aparece una vez (aparte, el caso del tope).
    const menu = await nav.evaluar(async () => {
      document.querySelector('[data-accion="pantallas"]').click();
      await globalThis.__ver.quieta();
      const lleva = [...document.querySelectorAll('.menu a, .menu button')].filter((x) => x.getAttribute('href') === '#abrir-negocio' || x.dataset.ir === 'abrir-negocio');
      lleva[0]?.click();
      await globalThis.__ver.quieta();
      return lleva.length;
    });
    assert.equal(menu, 1);
    assert.equal(await nav.evaluar(() => location.hash), '#abrir-negocio');
    assert.equal(await leer('h1'), TEXTOS['talento.abrir.titulo']);
    // Los rótulos son los de producción.
    await abrir('persona', 'abrir-negocio');
    const rotulos = await nav.evaluar(() => [...document.querySelectorAll('.registro-cap .campo > label')].map((x) => globalThis.__ver.plano(x.innerText)));
    assert.deepEqual(rotulos, ['ruc', 'razon_social', 'local_nombre', 'direccion', 'distrito'].map((k) => TEXTOS[`talento.abrir.${k}`]));
    assert.equal(await leer('.registro-cap [type="submit"]'), TEXTOS['talento.abrir.enviar']);
  });

  test('RF-TAL-02, R29: el registro dice qué falta y qué está mal con los textos de producción, y no borra lo escrito', async () => {
    const { 'talento.abrir.errores.obligatorio': COMPLETE, 'talento.abrir.errores.faltan': FALTAN } = TEXTOS;
    const de = (k) => TEXTOS_DE_IDENTIDAD[`identidad.errores.${k}`];
    for (const [rol, ancho] of [['persona', COMPU], ['negocio', TELEFONO]]) {
      // Vacío: marca los cuatro que faltan (el local ya trae «Mi local»), lo dice abajo y lleva al primero.
      await abrir(rol, 'abrir-negocio', { ancho });
      await enviar('abrir-negocio');
      assert.deepEqual(await loQueDice(), { campos: { 'rn-ruc': COMPLETE, 'rn-nombre': COMPLETE, 'rn-direccion': COMPLETE, 'rn-distrito': COMPLETE }, caja: FALTAN, foco: 'rn-ruc', ruta: '#abrir-negocio' });
      // Al escribir, la marca de ese campo se va.
      await escribir('rn-nombre', 'Bodega');
      assert.equal((await loQueDice()).campos['rn-nombre'], undefined);
      // Mal escrito: junto al campo, con el foco en él y lo demás como estaba.
      for (const ruc of ['20000000198', '2000000019', 'veinte mil']) {
        await llenarRegistro(ruc);
        await enviar('abrir-negocio');
        assert.deepEqual(await loQueDice(), { campos: { 'rn-ruc': de('ruc_mal_escrito') }, caja: '', foco: 'rn-ruc', ruta: '#abrir-negocio' }, ruc);
        assert.deepEqual(await nav.evaluar(() => ['rn-ruc', 'rn-nombre', 'rn-direccion', 'rn-distrito'].map((i) => document.getElementById(i).value)), [ruc, 'Bodega La Esperanza', 'Av. Túpac Amaru 100', 'Comas, Lima']);
      }
      // El RUC de otro negocio, también con guiones: el error es de la cuenta, no del campo.
      await escribir('rn-ruc', '20-00000012-5');
      await enviar('abrir-negocio');
      const deOtro = await loQueDice();
      assert.deepEqual([deOtro.campos, deOtro.caja, deOtro.ruta], [{}, de('identificador_con_otro_negocio'), '#abrir-negocio']);
      // El distrito escrito a mano, sin elegirlo de la lista (RF-TAL-32).
      await escribir('rn-distrito', 'Comas');
      await enviar('abrir-negocio');
      assert.deepEqual(await loQueDice(), { campos: { 'rn-distrito': 'Elija su distrito de la lista.' }, caja: '', foco: 'rn-distrito', ruta: '#abrir-negocio' });
    }
  });

  test('RF-TAL-02, R29: el registro para en el tope de negocios por cuenta, y registrar deja el negocio sin avisos', async () => {
    await abrir('persona', 'cuenta');
    await nav.evaluar(async () => { window.C.A['ver-tope-negocios'](); await globalThis.__ver.quieta(); });
    await llenarRegistro('20123456786');
    await enviar('abrir-negocio');
    const dice = await loQueDice();
    assert.deepEqual([dice.campos, dice.caja, dice.ruta], [{}, TEXTOS_DE_IDENTIDAD['identidad.errores.tope_de_negocios'], '#abrir-negocio']);
    // Debajo del tope, con espacios y guiones: vuelve a Mi cuenta, que lleva a Mi negocio, con el RUC limpio y la opción de corregirlo.
    await abrir('persona', 'abrir-negocio');
    const antes = await nav.evaluar(() => window.C.E.negociosAbiertos);
    await llenarRegistro(' 20 12345678-6 ');
    await enviar('abrir-negocio');
    assert.equal((await loQueDice()).ruta, '#cuenta');
    assert.equal(await nav.evaluar(() => window.C.E.negociosAbiertos), antes + 1);
    await irEnMaqueta(nav, 'negocio', 'mi-negocio');
    const suyo = await leer('#principal');
    for (const t of ['20123456786', TEXTOS['talento.cuenta.corregir_ruc']]) assert.ok(suyo.includes(t), t);
    // Mis avisos y Postulantes, sin ningún aviso, dicen qué hacer; ninguna muestra los de antes.
    for (const [ruta, titulo] of [['mis-avisos', 'Mis avisos'], ['postulantes-a1', 'Postulantes']]) for (const ancho of [COMPU, TELEFONO, 320]) {
      await irEnMaqueta(nav, 'negocio', ruta);
      await nav.evaluar(anchoDelMarco, ancho);
      assert.equal(await leer('#app h1'), titulo);
      assert.match(await leer('#app .vacio'), /Todavía no tiene avisos.*Publicar un aviso/);
      assert.equal(await nav.evaluar(() => document.querySelectorAll('#app .btn-1:not(.btn-publicar), #app tbody tr, #app .pl').length), 1);
      assert.deepEqual(await nav.evaluar(desbordes, `${titulo}, a ${ancho} px`), []);
    }
  });

  test('RF-TAL-02, R29: el RUC se corrige mientras no haya enviado ningún aviso, desde Mi negocio (R46; antes, también desde Mi cuenta)', async () => {
    const CORREGIR = TEXTOS['talento.cuenta.corregir_ruc'];
    const ofrecen = async () => {
      const hay = [];
      for (const ruta of ['cuenta', 'mi-negocio']) {
        await irEnMaqueta(nav, 'negocio', ruta);
        if (await nav.evaluar(() => [...document.querySelectorAll('#principal a[href="#corregir-ruc"]')].some(globalThis.__ver.visible))) hay.push(ruta);
      }
      return hay;
    };
    // Con avisos enviados no se ofrece, y la dirección escrita a mano lleva a Mi negocio.
    await abrir('negocio', 'cuenta');
    assert.deepEqual(await ofrecen(), []);
    await irEnMaqueta(nav, 'negocio', 'corregir-ruc');
    assert.equal(await nav.evaluar(() => location.hash), '#mi-negocio');
    assert.equal(await leer('#app form[data-enviar="corregir-ruc"]'), '');
    // Recién registrado, sí.
    await nav.evaluar(async () => { window.C.A['ver-corregir-ruc'](); await globalThis.__ver.quieta(); });
    assert.deepEqual(await ofrecen(), ['mi-negocio']);
    await irEnMaqueta(nav, 'negocio', 'corregir-ruc');
    assert.equal(await leer('h1'), CORREGIR);
    const actual = await nav.evaluar(() => window.C.E.ruc);
    assert.ok((await leer('#principal')).includes(TEXTOS['talento.corregir_ruc.texto'].replace('{ruc}', actual)));
    for (const [ruc, error] of [['', TEXTOS['talento.abrir.errores.obligatorio']], ['20000000198', TEXTOS_DE_IDENTIDAD['identidad.errores.ruc_mal_escrito']], ['20000000125', TEXTOS_DE_IDENTIDAD['identidad.errores.identificador_con_otro_negocio']]]) {
      await escribir('cr-ruc', ruc);
      await enviar('corregir-ruc');
      assert.deepEqual(await loQueDice(), { campos: { 'cr-ruc': error }, caja: '', foco: 'cr-ruc', ruta: '#corregir-ruc' });
    }
    await escribir('cr-ruc', '20000000117');
    await enviar('corregir-ruc');
    assert.equal((await loQueDice()).ruta, '#mi-negocio');
    assert.ok((await leer('#principal')).includes('20000000117'));
    // Publicar con un RUC que no está en la lista de la SUNAT: lo dice y lleva a corregirlo.
    await nav.evaluar(async () => { window.C.A['ver-ruc-no-figura'](); await new Promise((r) => setTimeout(r, 200)); await globalThis.__ver.quieta(); });
    assert.ok((await leer('#principal')).includes(TEXTOS['talento.errores.ruc_no_encontrado']));
    assert.equal(await leer('#principal .aviso-s a[href="#corregir-ruc"]'), CORREGIR);
  });

  test('RF-TAL-04, R29: «Un aviso pausado por el RUC» muestra lo mismo desde cero que después de ver un negocio recién registrado', async () => {
    const hacer = (accion) => nav.evaluar(async (a) => { window.C.A[a](); await new Promise((r) => setTimeout(r, 200)); await globalThis.__ver.quieta(); }, accion);
    const SIN_AVISOS = /Todavía no tiene avisos/;
    // Cada camino por el que la maqueta deja a Rosa con su negocio recién registrado, sin avisos.
    const caminos = {
      'Corregir mi RUC': () => hacer('ver-corregir-ruc'),
      'Publicar con un RUC que no figura': () => hacer('ver-ruc-no-figura'),
      'cerrar el aviso y Corregir mi RUC': async () => { await nav.evaluar(() => { window.C.aviso('a1').estado = 'cerrado'; }); await hacer('ver-corregir-ruc'); },
      'registrar el negocio': async () => { await abrir('persona', 'abrir-negocio'); await llenarRegistro('20123456786'); await enviar('abrir-negocio'); },
    };
    /** Lo que se lee después de pedir el aviso pausado: en Postulantes, Mis avisos, Mi cuenta y Publicar. */
    const pausado = async () => {
      await hacer('ver-pausado');
      assert.equal(await nav.evaluar(() => location.hash), '#postulantes-a1');
      const dice = [await leer('#principal')];
      for (const ruta of ['mis-avisos', 'cuenta', 'publicar']) { await irEnMaqueta(nav, 'negocio', ruta); dice.push(await leer('#principal')); }
      await irEnMaqueta(nav, 'negocio', 'postulantes-a1');
      return dice;
    };
    for (const ancho of [COMPU, TELEFONO]) {
      await abrir('negocio', 'panel', { ancho });
      const desdeCero = await pausado();
      assert.match(desdeCero[0], /Está pausado porque su RUC dejó de figurar activo y habido\..*Publicar otra vez/);
      assert.ok(await nav.evaluar(() => document.querySelectorAll('#app .pl').length) > 1);
      for (const [camino, recorrer] of Object.entries(caminos)) {
        await abrir('negocio', 'panel', { ancho });
        await recorrer();
        await irEnMaqueta(nav, 'negocio', 'postulantes-a1');
        assert.match(await leer('#principal'), SIN_AVISOS, `${camino}: el negocio recién registrado no tiene avisos`);
        await nav.evaluar(anchoDelMarco, ancho);
        assert.deepEqual(await pausado(), desdeCero, `${camino}, a ${ancho} px`);
        await tocar(nav, '#app [data-accion="publicar-otra-vez"]');
        assert.equal(await leer('#app [data-accion="publicar-otra-vez"]'), '', camino);
      }
    }
  });

  test('RF-TAL-04, R29: la razón social de la SUNAT va debajo del nombre, y nunca con el RUC de una persona natural', async () => {
    await abrir('visita', 'avisos');
    const negocios = await nav.evaluar(() => window.D.negocios.map((n) => ({ id: n.id, razon: n.razonSocial ?? null, ruc: n.ruc, persona: !!n.rucDePersonaNatural, aviso: window.C.E.avisos.find((a) => a.negocio === n.id && !a.estado)?.id })));
    const deEmpresa = negocios.filter((n) => n.razon), dePersona = negocios.filter((n) => n.persona);
    assert.ok(deEmpresa.length > 1 && dePersona.length);
    assert.deepEqual(dePersona.map((n) => n.razon), dePersona.map(() => null), 'los datos de una persona natural no traen razón social');
    const ROTULO = TEXTOS['talento.publico.razon_social'].replace('{nombre}', '');
    for (const n of negocios) for (const ruta of [`negocio-${n.id}`, ...(n.aviso ? [`aviso-${n.aviso}`] : [])]) {
      await irEnMaqueta(nav, 'visita', ruta);
      const dice = await nav.evaluar((rotulo) => {
        const cab = document.querySelector('.portada-cap, .neg-cab'), { plano } = globalThis.__ver;
        const parrafo = [...cab.querySelectorAll('p')].find((x) => plano(x.innerText).startsWith(rotulo));
        return { pantalla: plano(document.querySelector('#app').innerText).includes(rotulo), parrafo: parrafo ? plano(parrafo.innerText) : null, antes: parrafo ? plano(parrafo.previousElementSibling.innerText) : null, nombre: window.C.nombreDe(window.C.neg(location.hash.startsWith('#negocio-') ? location.hash.slice(9) : window.C.aviso(location.hash.slice(7)).negocio)) };
      }, ROTULO.trim());
      if (!n.razon || !n.ruc) assert.equal(dice.pantalla, false, ruta);
      else {
        assert.equal(dice.parrafo, ROTULO + n.razon, ruta);
        if (ruta.startsWith('aviso-')) assert.equal(dice.antes, dice.nombre, `${ruta}: va justo debajo del nombre`);
      }
    }
  });

  caso('R36: la portada del Inicio lleva a su cuenta a quien ya entró, y a «Para negocios» a quien no', {}, async () => {
    const faltas = [];
    for (const rol of ['negocio', 'persona']) {
      await abrir(rol, 'avisos');
      if (!(await nav.evaluar(() => [...document.querySelectorAll('.portada-cap a.btn')].some((b) => b.hash === '#cuenta' && globalThis.__ver.plano(b.innerText) === 'Ir a su cuenta')))) faltas.push(`${rol}: con un negocio o sin él, la portada no lleva a «Ir a su cuenta»`);
    }
    // Quien no entró va a «Para negocios», como el enlace del menú (FA, 2026-12-22).
    await abrir('visita', 'avisos');
    assert.equal(await leer('.portada-cap h1'), 'Encuentre gente para su negocio.');
    const [portada, menu] = await nav.evaluar(() => [document.querySelector('.portada-cap a.btn-1').hash, [...document.querySelectorAll('.cab-v__nav a')].find((a) => a.textContent === 'Para negocios').hash]);
    assert.equal(portada, menu);
    return faltas;
  });

  caso('R36: en Novedades, tocar la fila de la pantalla donde ya se está cierra el panel, como tocar la de otra', {}, async () => {
    const faltas = [];
    // Con el teclado o con el dedo: al cerrarse el panel, el foco vuelve a la campana.
    const abrirNovedades = () => nav.evaluar(async () => {
      const campana = document.querySelector('#app [data-accion="novedades"]');
      campana.focus();
      campana.click();
      await globalThis.__ver.quieta();
      return [...document.querySelectorAll('#capas .panel a.fila-p')].map((a) => a.hash);
    });
    const tocarFila = (i) => nav.evaluar(async (n) => {
      document.querySelectorAll('#capas .panel a.fila-p')[n].click();
      await globalThis.__ver.quieta();
      return { capas: document.querySelectorAll('#capas > *').length, ruta: location.hash, enLaCampana: document.activeElement.dataset.accion === 'novedades' };
    }, i);
    for (const rol of ['persona', 'negocio']) for (const ancho of [COMPU, TELEFONO]) {
      await abrir(rol, 'avisos', { ancho });
      const destinos = await abrirNovedades();
      assert.equal(destinos.length, 5, rol);
      for (const [i, destino] of destinos.entries()) {
        await irEnMaqueta(nav, rol, 'avisos');
        await abrirNovedades();
        const { enLaCampana: _, ...desdeOtra } = await tocarFila(i);
        assert.deepEqual(desdeOtra, { capas: 0, ruta: destino }, `${rol}: desde otra pantalla`);
        await abrirNovedades();
        const enLaMisma = await tocarFila(i);
        if (enLaMisma.capas) faltas.push(`${rol}, a ${ancho} px: en ${destino}, su fila deja el panel abierto`);
        else assert.deepEqual(enLaMisma, { capas: 0, ruta: destino, enLaCampana: true }, rol);
      }
    }
    return faltas;
  });

  caso('RF-TAL-13, EX-04, R36: enviar un mensaje vacío dice qué falta junto al campo, de los dos lados', {}, async () => {
    const faltas = [], ESCRIBA = TEXTOS['talento.conversacion.escriba_algo'];
    // La persona; el negocio con la ficha al lado; y con la ficha en un panel, que es como se abre en el teléfono.
    const lados = [
      ['persona', 'postulacion-p1', COMPU, []], ['persona', 'postulacion-p1', TELEFONO, []],
      ['negocio', 'postulantes-a1', COMPU, ['.pl__btn']], ['negocio', 'postulantes-a1', TELEFONO, ['.pl__btn']],
    ];
    const conversacion = (hacer, valor) => nav.evaluar(async (que, v) => {
      const { plano, visible, quieta } = globalThis.__ver;
      const formulario = () => [...document.querySelectorAll('.chat__escribir')].filter(visible).pop();
      if (que === 'enviar') { formulario().t.value = v; document.activeElement.blur(); formulario().querySelector('[type="submit"]').click(); }
      if (que === 'escribir') { formulario().t.value = v; formulario().t.dispatchEvent(new Event('input', { bubbles: true })); }
      if (que === 'plantilla') formulario().closest('.chat').querySelector('.plantillas button').click();
      await quieta();
      const f = formulario(), error = f.closest('.chat').querySelector('.error-campo');
      return { dice: error && visible(error) ? plano(error.innerText) : '', marcado: f.t.getAttribute('aria-invalid') === 'true', enElCampo: document.activeElement === f.t, mensajes: f.closest('.chat').querySelectorAll('.msg').length, valor: f.t.value };
    }, hacer, valor);
    for (const [rol, ruta, ancho, abrirla] of lados) {
      await abrir(rol, ruta, { ancho });
      await tocar(nav, ...abrirla);
      const donde = `${rol}, a ${ancho} px`, { mensajes } = await conversacion();
      for (const vacio of ['', '   ']) {
        const queda = await conversacion('enviar', vacio);
        if (queda.dice !== ESCRIBA || !queda.marcado || !queda.enElCampo) { faltas.push(`${donde}: «${vacio}» deja ${JSON.stringify(queda)}`); continue; }
        assert.equal(queda.mensajes, mensajes, `${donde}: un mensaje vacío no se envía`);
        // Al escribir, o al elegir una frase lista, el error se va: ya no es cierto.
        const { dice, marcado } = vacio ? await conversacion('plantilla') : await conversacion('escribir', 'Hola');
        assert.deepEqual({ dice, marcado }, { dice: '', marcado: false }, donde);
      }
      // Con algo escrito, sale.
      const enviado = await conversacion('enviar', 'Hola, buenos días.');
      assert.deepEqual([enviado.mensajes, enviado.dice, enviado.valor], [mensajes + 1, '', ''], donde);
    }
    return faltas;
  });

  test('R36: a quien ya entró, la portada del Inicio le muestra su tarjeta al lado del saludo, sin tapar nada', async () => {
    await abrir('persona', 'avisos');
    const cajas = await nav.evaluar(() => ['.portada-cap', '.portada-cap .portada-v__texto', '.portada-cap .flota'].map((s) => {
      const r = document.querySelector(s).getBoundingClientRect();
      return { arriba: r.top, derecha: r.right, abajo: r.bottom, izquierda: r.left };
    }));
    const [portada, saludo, tarjeta] = cajas;
    assert.ok(tarjeta.izquierda >= saludo.derecha, `la tarjeta empieza en ${tarjeta.izquierda} y el saludo termina en ${saludo.derecha}`);
    assert.ok(tarjeta.arriba >= portada.arriba && tarjeta.abajo <= portada.abajo, `la tarjeta va de ${tarjeta.arriba} a ${tarjeta.abajo} y la portada de ${portada.arriba} a ${portada.abajo}`);
  });

  test('RF-TAL-49: cada postulación está en una sola etapa, y juntas suman la lista, en pestañas y en columnas', async () => {
    const ETAPAS = ['Nuevos', 'Me interesan', 'Entrevista', 'Para la próxima', 'Esta vez no'];
    const conCuenta = (selector) => nav.evaluar((s) => [...document.querySelectorAll(s)].map((n) => {
      const cuenta = n.querySelector('.cuenta').textContent;
      return [globalThis.__ver.plano(n.textContent).slice(0, -cuenta.length).trim(), Number(cuenta)];
    }), selector);
    await abrir('negocio', 'postulantes-a1');
    const [[todos, total], ...pestanas] = await conCuenta('#app .pestanas [role="tab"]');
    assert.equal(todos, 'Todas');
    assert.deepEqual(pestanas.map(([t]) => t), ETAPAS);
    assert.equal(pestanas.reduce((t, [, n]) => t + n, 0), total);
    await tocar(nav, '#app [data-accion="modo-bandeja"][data-v="columnas"]');
    assert.deepEqual(await conCuenta('#app .col h3'), pestanas);
    const tarjetas = await nav.evaluar(() => [...document.querySelectorAll('#app .col')].map((c) => c.querySelectorAll('.tarjeta-q').length));
    assert.deepEqual(tarjetas, pestanas.map(([, n]) => n));
    // Cerradas solo aparece si hay alguien: quien esperaba cuando el aviso se cerró (RF-TAL-23).
    await nav.evaluar(async () => {
      window.C.E.postulantes.filter((p) => p.etapa === 'nuevo').forEach((p) => { p.etapa = 'cerrada'; });
      window.C.render();
      await globalThis.__ver.quieta();
    });
    assert.deepEqual((await conCuenta('#app .col h3')).map(([t]) => t), [...ETAPAS, 'Cerradas']);
  });

  test('RF-TAL-49, RF-TAL-12: «Responder» solo está en una ya abierta a la que le queda una respuesta, y la pasa a su etapa', async () => {
    await abrir('negocio', 'postulantes-a1', { ancho: COMPU });
    await tocar(nav, '#app [data-accion="modo-bandeja"][data-v="columnas"]');
    const conResponder = () => nav.evaluar(() => [...document.querySelectorAll('#app [data-accion="responder-q"]')].map((b) => window.C.E.postulantes.find((p) => p.id === b.dataset.id)).map((p) => [p.abierta != null, p.etapa]));
    assert.deepEqual(await conResponder(), [[true, 'interesa'], [true, 'entrevista']]);
    // Se abre una nueva: su tarjeta dice quién es y ya se puede responder.
    await tocar(nav, '#app .col [data-accion="ver-q-panel"]');
    await nav.evaluar(async () => { window.C.cerrarTodo(); await globalThis.__ver.quieta(); });
    const cuentas = () => nav.evaluar(() => [...document.querySelectorAll('#app .col .cuenta')].slice(0, 2).map((c) => Number(c.textContent)));
    const [nuevos, interesan] = await cuentas();
    const quien = await nav.evaluar(() => window.C.E.postulantes.find((p) => p.etapa === 'nuevo' && p.abierta != null).nombre);
    assert.ok((await leer('#app .col')).includes(quien));
    await tocar(nav, '#app .col [data-accion="responder-q"]');
    assert.equal(await leer('#capas .dialogo h2'), `Responder a ${quien}`);
    const respuestas = await nav.evaluar(() => [...document.querySelectorAll('#capas .dialogo .tres button')].map((b) => b.textContent));
    assert.deepEqual(respuestas, ['me_interesa', 'para_la_proxima', 'esta_vez_no'].map((t) => TEXTOS[`talento.postulante.${t}`]));
    await tocar(nav, '#capas .dialogo [data-accion="interesa"]');
    assert.deepEqual(await cuentas(), [nuevos - 1, interesan + 1]);
  });

  test('RF-TAL-49: desde Postulantes se cambia a otro aviso, y en el teléfono no se ofrecen columnas', async () => {
    await abrir('negocio', 'postulantes-a1');
    await nav.evaluar(async () => {
      const s = document.querySelector('#aviso-q');
      s.value = 'a2';
      s.dispatchEvent(new Event('change', { bubbles: true }));
      await globalThis.__ver.quieta();
    });
    assert.equal(await nav.evaluar(() => location.hash), '#postulantes-a2');
    await abrir('negocio', 'postulantes-a1', { ancho: TELEFONO });
    assert.equal(await leer('#app [data-accion="modo-bandeja"]'), '');
    assert.ok(await leer('#app .pestanas'));
  });

  test('R36: el total de quienes postulan es uno solo, con la suya: la bajada, «Todas», las filas, Mis avisos e Inicio', async () => {
    await abrir('negocio', 'postulantes-a1');
    const bajada = Number(/(\d+) postulantes/.exec(await leer('#app .enc__bajada'))?.[1]);
    const todos = Number(await leer('#app [data-accion="pestana-q"][data-v="todos"] .cuenta'));
    await nav.evaluar(hastaElFinal, 'mas-postulaciones');
    const filas = await nav.evaluar(() => document.querySelectorAll('#app .lista-q .pl').length);
    await abrir('negocio', 'mis-avisos');
    const enAvisos = Number(await nav.evaluar(() => document.querySelector('#app tbody a[href="#postulantes-a1"]').closest('tr').querySelector('.cuenta-t').textContent));
    await abrir('negocio', 'panel');
    const enInicio = await nav.evaluar(() => {
      const { C, D } = window, deOtros = C.E.avisos.filter((a) => a.negocio === D.negocioSesion && a.id !== 'a1').reduce((t, a) => t + a.cifras.postulan, 0);
      return Number(document.getElementById('inicio-postularon').textContent) - deOtros;
    });
    assert.ok(filas > 0);
    assert.deepEqual({ bajada, todos, enAvisos, enInicio }, { bajada: filas, todos: filas, enAvisos: filas, enInicio: filas });
  });

  caso('R36: Postulantes trae «Es suya» sin poder abrirla, «Ver más postulaciones» y la pantalla vacía', {}, async () => {
    const faltas = [];
    await abrir('negocio', 'postulantes-a1');
    const suya = await nav.evaluar(() => {
      const f = [...document.querySelectorAll('#app .pl')].find((p) => p.innerText.includes('Es suya'));
      return f && { dice: globalThis.__ver.plano(f.innerText), botones: f.querySelectorAll('a, button, input').length };
    });
    if (!suya) faltas.push('ninguna fila dice «Es suya»');
    else if (suya.botones || !suya.dice.includes('Usted postuló a este aviso antes de sumarse al negocio.')) faltas.push(`«Es suya» se puede abrir o no dice por qué no: ${JSON.stringify(suya)}`);
    const filas = () => nav.evaluar(() => document.querySelectorAll('#app .pl__btn').length);
    const deInicio = await filas(), todas = await nav.evaluar(() => window.C.E.postulantes.filter((p) => p.aviso === 'a1').length);
    if (deInicio === todas) faltas.push('la primera página trae todas y no ofrece «Ver más postulaciones»');
    else {
      await tocar(nav, '#app [data-accion="mas-postulaciones"]');
      if ((await filas()) !== todas || (await leer('#app [data-accion="mas-postulaciones"]'))) faltas.push('«Ver más postulaciones» no trae el resto');
    }
    // El aviso del tope va una sola vez (RF-TAL-10), también con todas las filas.
    assert.equal(await nav.evaluar(() => document.querySelector('#app').innerText.split('cuenta para el tope de hoy de su plan').length - 1), 1);
    await nav.evaluar(async () => {
      window.C.E.postulantes = [];
      const a = window.C.aviso('a1');
      a.cifras = { vistas: 0, postulan: 0 };
      window.C.ir('postulantes-a1');
      await globalThis.__ver.quieta();
    });
    if (!(await leer('#principal')).includes('Todavía nadie postula a este aviso. Cuando alguien lo haga, aparecerá aquí.')) faltas.push('la pantalla vacía no dice que todavía nadie postula');
    return faltas;
  });

  caso('RF-TAL-10, R36: nada del lado del negocio nombra a quien postula mientras no abra su postulación', {}, async () => {
    const faltas = [];
    const nombra = async (donde) => faltas.push(...(await nav.evaluar((d) => {
      const dice = [...document.querySelectorAll('#app, #capas, #fuera')].map((x) => `${x.innerText} ${[...x.querySelectorAll('[aria-label], [title]')].map((n) => `${n.ariaLabel} ${n.title}`).join(' ')}`).join(' ');
      return window.C.E.postulantes.filter((p) => p.abierta == null).flatMap((p) => [p.nombre, p.nombre.split(' ')[0]].filter((n) => new RegExp(`(^|[^\\p{L}])${n}(?![\\p{L}])`, 'u').test(dice)).slice(0, 1).map((n) => `${d}: nombra a ${n}`));
    }, donde)));
    await abrir('negocio', 'panel');
    const rutas = await nav.evaluar(() => Object.entries(window.C.RUTAS).filter(([, r]) => r.roles.includes('negocio')).map(([ruta, r]) => (r.p ? `${ruta}-${r.p}` : ruta)));
    assert.ok(rutas.length > 8);
    for (const ruta of rutas) {
      await abrir('negocio', ruta);
      await nombra(ruta);
    }
    await abrir('negocio', 'panel');
    await tocar(nav, '[data-accion="novedades"]');
    await nombra('Novedades');
    return faltas;
  });
});

/** Cada tarjeta de la pantalla, con su título. */
const titulosDeTarjetas = () => [...document.querySelectorAll('#principal > .pagina > section')].filter(globalThis.__ver.visible).map((t) => globalThis.__ver.plano(t.querySelector('h2')?.innerText));

describe('Mi cuenta de la maqueta conserva el diseño de producción (FA, 2026-12-23, R39)', () => {
  let servidor, nav;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    nav = await abrirChrome({ ancho: 1500, alto: 900, antes: AYUDAS, zona: 'America/Lima', menosMovimiento: true });
  });
  after(async () => {
    await nav?.cerrar();
    await servidor?.cerrar();
  });

  const COMPU = 1440, TELEFONO = 375;
  const abrir = (rol, ruta, opciones) => abrirEnMarco(nav, servidor.origen, rol, ruta, opciones);
  const leer = (selector) => leerDe(nav, selector);

  // El orden es el que la maqueta ya tenía en main. R39 dice otro para «Escríbanos» y falta que FA elija (R36, aclaraciones).
  test('R39: sin portada, una tarjeta por tema y en una columna, en el orden que ya tenía, y «Escríbanos» con lo que pide', async () => {
    for (const ancho of [COMPU, TELEFONO]) {
      await abrir('persona', 'cuenta', { ancho });
      assert.equal(await nav.evaluar(() => document.querySelectorAll('.portada-cap').length), 0);
      assert.equal(await leer('#principal h1'), TEXTOS['talento.menu.mi_cuenta']);
      assert.deepEqual(await nav.evaluar(titulosDeTarjetas), ['Cómo le avisamos', 'Quién ve su perfil', TEXTOS['talento.cuenta.como_entra'], TEXTOS['talento.apariencia.titulo'], 'Escríbanos', 'Sus datos']);
      const lados = await nav.evaluar(() => [...document.querySelectorAll('#principal > .pagina > section')].map((t) => { const r = t.getBoundingClientRect(); return `${Math.round(r.left)} a ${Math.round(r.right)}`; }));
      assert.equal(new Set(lados).size, 1, lados.join(', '));
    }
    const carta = await nav.evaluar(() => {
      const { plano } = globalThis.__ver, f = document.getElementById('cuenta-contacto');
      return { rotulos: [...f.querySelectorAll('label')].map((l) => plano(l.innerText)), asuntos: [...f.asunto.options].map((o) => o.text), cuenta: plano(f.querySelector('[data-cuenta]').innerText), libro: plano(f.querySelector('a').innerText), boton: plano(f.querySelector('[type="submit"]').innerText) };
    });
    assert.deepEqual(carta, { rotulos: ['¿Sobre qué?', 'Su mensaje'], asuntos: ['Una consulta', 'Algo no funciona', 'Una sugerencia', 'Un aviso o un negocio sospechoso', 'Cerrar mi negocio en Talento'], cuenta: '0 de 1000', libro: 'libro de reclamaciones', boton: 'Enviar mensaje' });
  });

  test('RF-TAL-02, RF-TAL-16: con un negocio trae las tarjetas de la web, en su orden y con sus textos', async () => {
    const T = (clave) => TEXTOS[`talento.${clave}`];
    for (const ancho of [COMPU, TELEFONO]) {
      await abrir('negocio', 'cuenta', { ancho });
      assert.equal(await nav.evaluar(() => document.querySelectorAll('.portada-cap').length), 0);
      assert.equal(await leer('#principal .enc'), `${T('menu.mi_cuenta')} ${T('cuenta.bajada')}`);
      assert.deepEqual(await nav.evaluar(titulosDeTarjetas), ['cuenta.como_entra', 'cuenta.su_negocio', 'cuenta.busca_trabajo', 'apariencia.titulo', 'olvidarme.titulo'].map(T));
      const [entra, negocio, busca, , olvidar] = await nav.evaluar(() => [...document.querySelectorAll('#principal > .pagina > section')].map((t) => globalThis.__ver.plano(t.innerText)));
      const { correo, nombre } = await nav.evaluar(() => {
        const { C, D } = window, n = C.neg(D.negocioSesion);
        return { correo: C.E.equipo.find((x) => x.nombre === n.duena).correo, nombre: n.nombre };
      });
      for (const dice of [T('cuenta.con_google'), correo, T('cuenta.sin_contrasena')]) assert.ok(entra.includes(dice), dice);
      // Los datos del negocio están en Mi negocio: aquí, la fila que lleva, con su nombre (R46).
      assert.deepEqual(await nav.evaluar(() => [...document.querySelectorAll('#principal a[href="#mi-negocio"]')].map((a) => globalThis.__ver.plano(a.innerText))), [`${T('negocio.titulo')} ${nombre}`]);
      assert.ok(negocio.includes(T('cuenta.negocio_listo')));
      assert.ok(!negocio.includes(T('cuenta.sin_negocio_titulo')));
      // El único ámbar de la pantalla (EX-10).
      assert.deepEqual(await nav.evaluar(() => [...document.querySelectorAll('#principal .btn-1')].map((b) => [globalThis.__ver.plano(b.innerText), b.hash])), [[T('cuenta.ir_a_inicio'), '#panel']]);
      assert.equal(busca, [T('cuenta.busca_trabajo'), T('cuenta.busca_trabajo_texto'), T('cuenta.mi_perfil'), T('cuenta.mis_postulaciones')].join(' '));
      assert.equal(olvidar, [T('olvidarme.titulo'), T('olvidarme.texto'), T('olvidarme.boton')].join(' '));
      // «Salir» cierra la pantalla, después de las tarjetas. EX-18 lo nombra como botón discreto.
      assert.equal(await leer('#principal > .pagina > :last-child'), T('cuenta.salir'));
      assert.deepEqual(await nav.evaluar(losDiscretos, `a ${ancho} px`, [T('cuenta.salir')], MEDIDAS), []);
    }
    await tocar(nav, '#app [data-accion="olvidarme"]');
    const pregunta = await leer('#capas .dialogo');
    for (const clave of ['confirmar_titulo', 'se_borra', 'no_se_borra', 'no_se_deshace', 'si']) assert.ok(pregunta.includes(T(`olvidarme.${clave}`)), clave);
  });

  // Lo mismo que pide la web en aplicaciones/talento/pruebas-e2e/cuenta.e2e.ts.
  caso('EX-08 y EX-18: con un negocio, cada botón llena su tarjeta en el teléfono y en la computadora mide lo suyo', {}, async () => {
    const faltas = [], T = (clave) => TEXTOS[`talento.${clave}`];
    const botones = ['cuenta.ir_a_inicio', 'cuenta.mi_perfil', 'cuenta.mis_postulaciones', 'olvidarme.boton'].map(T);
    for (const ancho of [320, TELEFONO, COMPU]) {
      await abrir('negocio', 'cuenta', { ancho });
      const hay = await nav.evaluar(() => [...document.querySelectorAll('#principal > .pagina > section .btn')].map((b) => {
        const t = b.closest('section'), e = getComputedStyle(t);
        return { dice: globalThis.__ver.plano(b.innerText), mide: Math.round(b.getBoundingClientRect().width), caben: Math.round(t.clientWidth - Number.parseFloat(e.paddingLeft) - Number.parseFloat(e.paddingRight)) };
      }));
      assert.deepEqual(hay.map((b) => b.dice), botones);
      const mal = ({ mide, caben }) => (ancho === COMPU ? mide >= caben * 0.75 : Math.abs(mide - caben) > 1);
      faltas.push(...hay.filter(mal).map(({ dice, mide, caben }) => `a ${ancho} px: «${dice}» mide ${mide} px en una tarjeta de ${caben}`));
    }
    return faltas;
  });

  caso('EX-17: con un negocio, el correo con el que entra no se sale de su tarjeta, tampoco uno largo', {}, async () => {
    const faltas = [];
    for (const ancho of [320, 360, TELEFONO, COMPU]) for (const largo of ['', 'panaderia.trigo.dorado.losolivos@example.com']) {
      await abrir('negocio', 'cuenta', { ancho });
      const { correo, llega, termina } = await nav.evaluar(async (otro) => {
        const { C, D } = window, duena = C.E.equipo.find((x) => x.nombre === C.neg(D.negocioSesion).duena);
        if (otro) { duena.correo = otro; C.render(); await globalThis.__ver.quieta(); }
        const p = [...document.querySelectorAll('#principal section p')].find((x) => x.textContent === duena.correo), t = p.closest('section'), texto = document.createRange();
        texto.selectNodeContents(p);
        return { correo: duena.correo, llega: Math.round(texto.getBoundingClientRect().right), termina: Math.round(t.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(t).paddingRight)) };
      }, largo);
      if (llega > termina) faltas.push(`a ${ancho} px: «${correo}» llega a ${llega} px y su tarjeta termina en ${termina}`);
    }
    return faltas;
  });

  caso('EX-17 y EX-18: con negocio y sin él, cabe de 320 a 1440 px y se lee en claro y en oscuro', {}, async () => {
    const faltas = [];
    for (const rol of ['persona', 'negocio']) for (const ancho of [320, TELEFONO, 768, COMPU]) for (const tema of ['claro', 'oscuro']) {
      await abrir(rol, 'cuenta', { ancho, tema });
      const donde = `${rol}, a ${ancho} px, en ${tema}`;
      faltas.push(...(await nav.evaluar(desbordes, donde)), ...(await nav.evaluar(controlesAngostos, donde, MEDIDAS.alto)), ...(await nav.evaluar(contrastesBajos, donde)), ...Object.values(await nav.evaluar(faltasDeBases, donde, MEDIDAS)).flat());
    }
    return faltas;
  });

  test('RF-TAL-16: olvidar los datos y cerrar la cuenta terminan: el diálogo se cierra y dice qué pasaría', async () => {
    for (const [rol, accion, boton] of [['negocio', 'olvidarme', TEXTOS['talento.olvidarme.si']], ['persona', 'cerrar-cuenta', 'Cerrar mi cuenta']]) {
      await abrir(rol, 'cuenta');
      await tocar(nav, `#app [data-accion="${accion}"]`);
      const queda = await nav.evaluar(async (t) => {
        [...document.querySelectorAll('#capas .dialogo button')].find((b) => globalThis.__ver.plano(b.innerText) === t).click();
        await globalThis.__ver.quieta();
        return !!document.querySelector('#capas .dialogo');
      }, boton);
      assert.equal(queda, false, `${rol}: «${boton}» deja el diálogo abierto`);
      assert.match(await leer('#capas .toast span'), /^En la maqueta no se (borra|cierra) nada\. En el sistema, /);
    }
  });

  caso('RF-TAL-43: Mi cuenta trae «Apariencia» con negocio y sin él, y la página cambia al tocarla', {}, async () => {
    const T = (clave) => TEXTOS[`talento.apariencia.${clave}`];
    const faltas = [];
    const tarjeta = () => nav.evaluar(() => {
      const { plano } = globalThis.__ver, caja = document.querySelector('#principal [name="apariencia"]')?.closest('section');
      return caja && { titulo: plano(caja.querySelector('h2').innerText), leyenda: plano(caja.querySelector('legend').textContent), opciones: [...caja.querySelectorAll('label')].map((l) => plano(l.innerText)), elegida: caja.querySelector('input:checked').value, ayuda: plano(caja.querySelector('p').innerText), tema: document.documentElement.dataset.tema, foco: document.activeElement.value };
    });
    for (const rol of ['persona', 'negocio']) for (const ancho of [COMPU, TELEFONO]) {
      await abrir(rol, 'cuenta', { ancho });
      const alAbrir = await tarjeta();
      if (!alAbrir) { faltas.push(`${rol}, a ${ancho} px: Mi cuenta no trae «${T('titulo')}»`); continue; }
      const { foco: _, ...dice } = alAbrir;
      assert.deepEqual(dice, { titulo: T('titulo'), leyenda: T('leyenda'), opciones: [T('claro'), T('oscuro'), T('dispositivo')], elegida: 'claro', ayuda: T('claro_ayuda'), tema: 'claro' }, rol);
      // El dispositivo de la prueba está en claro.
      for (const [valor, tema] of [['oscuro', 'oscuro'], ['dispositivo', 'claro']]) {
        await tocar(nav, `#principal label:has([name="apariencia"][value="${valor}"])`);
        const { elegida, ayuda, tema: puesto, foco } = await tarjeta();
        assert.deepEqual({ elegida, ayuda, puesto, foco }, { elegida: valor, ayuda: T(`${valor}_ayuda`), puesto: tema, foco: valor }, rol);
      }
    }
    return faltas;
  });

  caso('EX-12: cambiar un ajuste de Mi cuenta no borra lo que ya escribió en «Escríbanos»', {}, async () => {
    const faltas = [], MENSAJE = 'Hola, tengo una duda larga';
    const ajustes = { 'la apariencia': '#principal label:has([name="apariencia"][value="oscuro"])', 'quién ve su perfil': '#principal label:has([name="quien-ve"][value="verificados"])', 'el modo, desde la franja': '#prueba [data-accion="tema"]' };
    const carta = () => nav.evaluar(() => { const f = document.getElementById('cuenta-contacto'); return [f.mensaje.value, f.asunto.selectedIndex, globalThis.__ver.plano(f.querySelector('[data-cuenta]').textContent).split(' ')[0]]; });
    for (const cual of Object.keys(ajustes)) {
      await abrir('persona', 'cuenta');
      await nav.evaluar((texto) => {
        const f = document.getElementById('cuenta-contacto');
        f.asunto.selectedIndex = 1;
        f.mensaje.value = texto;
        f.mensaje.dispatchEvent(new Event('input', { bubbles: true }));
      }, MENSAJE);
      await tocar(nav, ajustes[cual]);
      const queda = await carta();
      if (queda.join('|') !== [MENSAJE, 1, MENSAJE.length].join('|')) faltas.push(`cambiar ${cual} deja «Escríbanos» en ${JSON.stringify(queda)}`);
    }
    // Lo escrito es de esa visita a la pantalla: después de entrar con otra cuenta, el cuadro está vacío.
    await irEnMaqueta(nav, 'negocio', 'cuenta');
    await irEnMaqueta(nav, 'persona', 'cuenta');
    assert.deepEqual(await carta(), ['', 0, '0']);
    return faltas;
  });
});

describe('la privacidad, los términos y olvidar en la maqueta (R21, T86 a T88)', () => {
  let servidor, nav;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    nav = await abrirChrome({ ancho: 1500, alto: 900, antes: AYUDAS, zona: 'America/Lima', menosMovimiento: true });
  });
  after(async () => {
    await nav?.cerrar();
    await servidor?.cerrar();
  });

  const abrir = (rol, ruta, estado) => abrirMaqueta(nav, servidor.origen, rol, ruta, estado);
  const leer = (selector) => leerDe(nav, selector);
  const PRIVACIDAD = 'https://talento.coddvisor.com/privacidad/';
  const TERMINOS = 'https://talento.coddvisor.com/terminos/';
  /** Sin haber aceptado, o con un cambio de fondo sobre lo ya aceptado. */
  const SIN_ACEPTAR = { terminos: { rigen: { persona: 1, negocio: 1 }, acepto: { persona: 0, negocio: 0 } } };
  const CON_CAMBIO = { terminos: { rigen: { persona: 2, negocio: 2 }, acepto: { persona: 1, negocio: 1 } } };
  const estado = () => nav.evaluar(() => window.C.E.terminos.acepto);
  /** La casilla de los términos en lo que se ve: en un panel o diálogo, o en la pantalla. */
  const casillaDeTerminos = () => nav.evaluar(() => {
    const c = [...document.querySelectorAll('#capas [data-terminos], #app [data-terminos]')].find((x) => globalThis.__ver.visible(x.closest('label')));
    if (!c) return null;
    const bloque = c.closest('.terminos');
    return { parte: c.dataset.terminos, marcada: c.checked, dice: globalThis.__ver.plano(bloque.innerText), enlaces: [...bloque.querySelectorAll('a')].map((a) => a.href) };
  });

  test('RF-TAL-34: el pie de cada pantalla enlaza el aviso de privacidad y los términos de Talento', async () => {
    for (const [rol, ruta] of [['visita', 'avisos'], ['visita', 'aviso-a1'], ['visita', 'entrar'], ['visita', 'cv'], ['persona', 'cuenta'], ['persona', 'perfil'], ['negocio', 'panel'], ['negocio', 'publicar'], ['equipo', 'cifras'], ['visita', 'no-existe']]) {
      await abrir(rol, ruta);
      const pie = await nav.evaluar(() => [...document.querySelectorAll('footer.pie-v a')].filter(globalThis.__ver.visible).map((a) => a.href));
      for (const enlace of [PRIVACIDAD, TERMINOS]) assert.ok(pie.includes(enlace), `${rol}, ${ruta}: el pie no enlaza ${enlace}`);
    }
  });

  test('RF-TAL-34: la entrada lleva la privacidad antes del botón de Google y ya no da los términos por aceptados', async () => {
    for (const ruta of ['entrar', 'entrar-negocio']) {
      await abrir('visita', ruta);
      const { antes, texto } = await nav.evaluar((href) => {
        const enlace = [...document.querySelectorAll('.pagina-entrar a')].find((a) => a.href === href && globalThis.__ver.visible(a));
        const google = document.querySelector('.pagina-entrar [data-accion="entrar-google"]');
        return { antes: !!enlace && !!(enlace.compareDocumentPosition(google) & Node.DOCUMENT_POSITION_FOLLOWING), texto: globalThis.__ver.plano(document.querySelector('.pagina-entrar').innerText) };
      }, PRIVACIDAD);
      assert.ok(antes, `${ruta}: no enlaza la privacidad antes del botón de Google`);
      assert.doesNotMatch(texto, /Al entrar acepta/);
    }
  });

  test('RF-TAL-34, RF-TAL-08: al postular, la casilla de los términos va sin marcar, aparte del consentimiento, y sin ella no sale', async () => {
    await abrir('persona', 'aviso-a2', SIN_ACEPTAR);
    await tocar(nav, '#app [data-accion="postular"]');
    const casilla = await casillaDeTerminos();
    assert.deepEqual([casilla?.parte, casilla?.marcada, casilla?.enlaces], ['persona', false, [TERMINOS]]);
    assert.doesNotMatch(casilla.dice, /Qué cambió/);
    // Cada versión se dice una sola vez: la de los términos, en su casilla.
    assert.match(await leer('#capas .panel .version-consentimiento'), /versión 3 de su texto\.$/);
    assert.equal((await leer('#capas .panel')).match(/versión 1\b/g)?.length, 1, 'la versión de los términos se dice dos veces');
    assert.match(casilla.dice, /versión 1/);
    const cuantas = () => nav.evaluar(() => window.C.E.postulaciones.length);
    const antes = await cuantas();
    await nav.evaluar(() => { for (const t of document.querySelectorAll('#capas [data-pregunta]')) t.value = 'Sí.'; document.querySelector('#capas input[name="opcion-pago"]')?.click(); });
    await tocar(nav, '#capas #acepta-postular', '[data-accion="enviar-postulacion"]');
    assert.equal(await cuantas(), antes, 'salió sin aceptar los términos');
    assert.match(await leer('#capas .panel'), /Para postular, acepte los términos\./);
    await tocar(nav, '#capas [data-terminos]', '[data-accion="enviar-postulacion"]');
    assert.equal(await cuantas(), antes + 1);
    assert.deepEqual(await estado(), { persona: 1, negocio: 0 });
  });

  caso('EX-17, R21: al postular en un teléfono, ninguna casilla encima su texto con lo que sigue', {}, async () => {
    await abrirEnMarco(nav, servidor.origen, 'persona', 'aviso-a2', { ancho: 360 });
    await nav.evaluar(async (e) => { window.C.E.terminos = e; }, CON_CAMBIO.terminos);
    await tocar(nav, '#app [data-accion="postular"]');
    return nav.evaluar(() => [...document.querySelectorAll('#capas .panel label.casilla')].filter((l) => l.scrollHeight > l.clientHeight + 1).map((l) => `«${globalThis.__ver.plano(l.innerText).slice(0, 40)}» mide ${l.clientHeight} px y su texto ${l.scrollHeight}`));
  });

  test('RF-TAL-34: quien ya aceptó no ve la casilla, y ante un cambio de fondo una línea dice qué cambió', async () => {
    await abrir('persona', 'aviso-a2');
    await tocar(nav, '#app [data-accion="postular"]');
    assert.equal(await casillaDeTerminos(), null);
    assert.match(await leer('#capas .panel .version-consentimiento'), /versión 3 .*versión 1/);
    await abrir('persona', 'aviso-a2', CON_CAMBIO);
    await tocar(nav, '#app [data-accion="postular"]');
    assert.match((await casillaDeTerminos()).dice, /Qué cambió: .*versión 2/);
  });

  test('RF-TAL-34: publicar un aviso pide al negocio aceptar sus términos', async () => {
    await abrir('negocio', 'mis-avisos', { ...SIN_ACEPTAR });
    await nav.evaluar(async () => {
      window.C.A.duplicar({ dataset: { id: 'a1' } });
      window.C.E.borrador.paso = 3;
      window.C.render();
      await globalThis.__ver.quieta();
    });
    const casilla = await casillaDeTerminos();
    assert.deepEqual([casilla?.parte, casilla?.marcada, casilla?.enlaces], ['negocio', false, [TERMINOS]]);
    const cuantos = () => nav.evaluar(() => window.C.E.avisos.length);
    const antes = await cuantos();
    await tocar(nav, '#app [type="submit"][form="form-pub"]');
    assert.equal(await cuantos(), antes, 'se publicó sin aceptar los términos');
    assert.match(await leer('#app #form-pub'), /Para publicar, acepte los términos\./);
    await tocar(nav, '#app [data-terminos]', '#app [type="submit"][form="form-pub"]');
    // Con el cupo del plan lleno, primero pregunta si publica uno más.
    if (await leer('#capas .dialogo')) await tocar(nav, '#capas [data-accion="publicar-suelta"]');
    assert.equal(await cuantos(), antes + 1);
    assert.deepEqual(await estado(), { persona: 0, negocio: 1 });
  });

  test('RF-TAL-34: publicar otra vez, un aviso que terminó o uno pausado, también lo pide', async () => {
    for (const situacion of ['cerrado', 'pausado']) {
      await abrir('negocio', 'mis-avisos', CON_CAMBIO);
      const accion = situacion === 'cerrado' ? 'volver-a-publicar' : 'publicar-otra-vez';
      await nav.evaluar(async (s, a) => {
        window.C.aviso('a1').estado = s;
        window.C.A[a]({ dataset: { id: 'a1' } });
        await globalThis.__ver.quieta();
      }, situacion, accion);
      const casilla = await casillaDeTerminos();
      assert.deepEqual([casilla?.parte, casilla?.marcada], ['negocio', false], situacion);
      assert.match(casilla.dice, /Qué cambió: /);
      const si = `#capas [data-accion="${accion}-si"]`;
      await tocar(nav, si);
      assert.equal(await nav.evaluar(() => window.C.aviso('a1').estado), situacion, 'volvió sin aceptar');
      await tocar(nav, '#capas [data-terminos]', si);
      assert.equal(await nav.evaluar(() => window.C.aviso('a1').estado ?? null), null);
      assert.deepEqual(await estado(), { persona: 1, negocio: 2 });
    }
  });

  const PREGUNTA = '¿Borrar también la dirección de sus locales?';
  const olvidar = async () => tocar(nav, '#app [data-accion="olvidarme"]', '#capas [data-accion="olvidarme-si"]');
  const tarjetas = () => nav.evaluar(titulosDeTarjetas);

  test('RF-TAL-16: después de olvidar, la única persona ve aparte la pregunta por sus locales, con lo que se va y lo que queda', async () => {
    await abrir('negocio', 'cuenta');
    assert.ok(!(await tarjetas()).includes(PREGUNTA), 'pregunta antes de que pida olvidar');
    await olvidar();
    assert.ok((await tarjetas()).includes(PREGUNTA));
    const dice = await leer('#principal .olvidar-locales');
    const { locales, avisos, citas, razon, ruc } = await nav.evaluar(() => {
      const { C, D } = window, n = C.neg(D.negocioSesion), suyos = C.E.avisos.filter((a) => a.negocio === n.id && a.estado !== 'cerrado' && a.estado !== 'vencido');
      return { locales: C.sedes(n.id).map((s) => s.nombre), avisos: suyos.length, citas: C.E.postulantes.filter((x) => x.etapa === 'entrevista' && x.cita && x.cita.modo !== 'llamada' && x.cita.dias >= 0 && suyos.some((a) => a.id === x.aviso)).length, razon: n.nombre, ruc: C.E.ruc };
    });
    assert.ok(avisos > 0 && citas > 0);
    for (const parte of [...locales, `Se cierran ${avisos} avisos`, citas === 1 ? 'se cancela 1 cita' : `se cancelan ${citas} citas`, razon, ruc, 'copias de cada noche', 'unos 57 días', 'más si dejan de salir', 'impreso o compartido', 'Esto no se puede deshacer.']) assert.ok(dice.includes(parte), `no dice «${parte}»: ${dice}`);
    await tocar(nav, '#app [data-accion="locales-dejar"]');
    assert.ok(!(await tarjetas()).includes(PREGUNTA));
  });

  /** El elemento con el foco: qué dice y si se ve entero, sin el aviso flotante encima. */
  const enfocado = () => nav.evaluar(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return { dice: '', aLaVista: false };
    const r = e.getBoundingClientRect(), encima = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { dice: globalThis.__ver.plano(e.innerText), aLaVista: r.top >= 0 && r.bottom <= innerHeight && !!encima && (e === encima || e.contains(encima)) };
  });

  test('RF-TAL-16, EX-18: la pregunta por los locales y lo que se responde quedan a la vista y con el foco', async () => {
    for (const ancho of [360, 1280]) {
      for (const respuesta of ['locales-borrar', 'locales-dejar']) {
        await abrirEnMarco(nav, servidor.origen, 'negocio', 'cuenta', { ancho });
        await olvidar();
        assert.deepEqual(await enfocado(), { dice: PREGUNTA, aLaVista: true }, `a ${ancho} px`);
        await tocar(nav, `#app [data-accion="${respuesta}"]`);
        assert.deepEqual(await enfocado(), { dice: 'Su negocio', aLaVista: true }, `${respuesta} a ${ancho} px`);
      }
    }
  });

  test('RF-TAL-16: un negocio que ya quedó sin locales no vuelve a recibir la pregunta', async () => {
    await abrir('negocio', 'cuenta');
    await olvidar();
    await tocar(nav, '#app [data-accion="locales-borrar"]');
    await olvidar();
    assert.ok(!(await tarjetas()).includes(PREGUNTA), 'ofrece borrar locales que ya se borraron');
  });

  test('RF-TAL-16: con otra persona en el negocio, olvidar no pregunta por los locales', async () => {
    await abrir('negocio', 'cuenta');
    await nav.evaluar(() => { window.C.E.equipo.push({ nombre: 'Luis Ramos', correo: 'luis.ejemplo@gmail.com', papel: 'Revisa postulantes' }); });
    await olvidar();
    assert.ok(!(await tarjetas()).includes(PREGUNTA));
  });

  caso('RF-TAL-32, EX-08: Mi cuenta de un negocio sin locales dice que sume uno para publicar, y cabe', {}, async () => {
    await abrir('negocio', 'cuenta');
    await olvidar();
    await tocar(nav, '#app [data-accion="locales-borrar"]');
    const dice = await leer('#principal');
    assert.ok(dice.includes('Sume un local para publicar avisos.'), dice);
    assert.ok(!(await nav.evaluar(() => window.D.sedes.some((s) => s.negocio === window.D.negocioSesion && document.querySelector('#principal').innerText.includes(s.direccion)))), 'todavía muestra una dirección');
    assert.deepEqual(await nav.evaluar(() => [...document.querySelectorAll('#principal .btn-1')].map((b) => globalThis.__ver.plano(b.innerText))), ['Sumar un local']);
    const faltas = [];
    for (const ancho of [320, 1440]) {
      await abrirEnMarco(nav, servidor.origen, 'negocio', 'cuenta', { ancho });
      await nav.evaluar(async () => { window.C.E.sinLocales = true; window.C.E.pideOlvido = true; window.C.render(); await globalThis.__ver.quieta(); });
      faltas.push(...(await nav.evaluar(desbordes, `a ${ancho} px`)), ...Object.values(await nav.evaluar(faltasDeBases, `a ${ancho} px`, MEDIDAS)).flat());
    }
    await tocar(nav, '#app [data-accion="sede-nueva"]');
    assert.match(await leer('#capas .panel'), /local/i);
    return faltas;
  });

  test('R21: el menú «Pantallas» lleva a la casilla, al cambio en los términos y a un negocio sin locales', async () => {
    for (const [accion, ver] of [['ver-postular-sin-aceptar', '#capas [data-terminos="persona"]'], ['ver-publicar-sin-aceptar', '#app [data-terminos="negocio"]'], ['ver-cambio-terminos', '#capas [data-terminos="persona"]'], ['ver-sin-locales', '#principal [data-accion="sede-nueva"]']]) {
      await abrir('visita', 'avisos');
      await tocar(nav, '#prueba [data-accion="pantallas"]', `[data-accion="${accion}"]`);
      await nav.evaluar(async () => { await new Promise((listo) => setTimeout(listo, 200)); await globalThis.__ver.quieta(); });
      assert.ok(await nav.evaluar((s) => !!document.querySelector(s), ver), accion);
    }
  });
});

describe('el equipo de Coddvisor se invita desde el panel, en la maqueta (R44, T35)', () => {
  let servidor, celular, computadora;
  before(async () => {
    servidor = await servirCarpeta(RAIZ);
    celular = await abrirChrome({ ...CELULAR, ancho: 375, antes: AYUDAS, zona: 'America/Lima' });
    computadora = await abrirChrome({ ...COMPUTADORA, antes: AYUDAS, zona: 'America/Lima' });
  });
  after(async () => {
    await celular?.cerrar();
    await computadora?.cerrar();
    await servidor?.cerrar();
  });

  const CORREO = 'rocio.salinas.ejemplo@gmail.com';
  /** Abre «Equipo de Coddvisor» de cero, como quien administra, en uno de sus casos. */
  async function abrirEquipo(nav, caso = '') {
    await abrirMaqueta(nav, servidor.origen, 'equipo', 'cifras');
    await nav.evaluar(async (c) => {
      window.C.A['ver-equipo']({ dataset: { caso: c } });
      // Los casos de invitar abren su panel un momento después.
      if (['tope', 'sin_correo', 'en_espera', 'sin_red'].includes(c)) while (!document.querySelector('.panel-eq')) await new Promise((r) => setTimeout(r, 10));
      await globalThis.__ver.quieta();
    }, caso);
  }
  const abrirInvitacion = (nav, caso, rol = 'visita') => abrirMaqueta(nav, servidor.origen, rol, `invitacion-equipo-${caso}`);
  /** Escribe en los campos del formulario que está abierto y lo envía. */
  const enviar = (nav, campos = {}) => nav.evaluar(async (valores) => {
    const f = [...document.querySelectorAll('#capas form, #app main form')].pop();
    for (const [campo, valor] of Object.entries(valores)) f.elements[campo].value = valor;
    f.dispatchEvent(new Event('input', { bubbles: true }));
    f.requestSubmit();
    await globalThis.__ver.quieta();
  }, campos);
  const panel = (nav) => leerDe(nav, '#capas .panel-eq');
  const pagina = (nav) => leerDe(nav, '#app main');
  const persona = (nav, id) => tocar(nav, `#app .abre[data-id="${id}"]`);
  const ofrece = (nav, accion) => nav.evaluar((a) => [...document.querySelectorAll(`#app main [data-accion="${a}"], #capas [data-accion="${a}"]`)].some(globalThis.__ver.visible), accion);

  test('RF-TAL-52: solo quien administra ve la fila y la pantalla', async () => {
    await abrirMaqueta(computadora, servidor.origen, 'equipo', 'cifras');
    for (const [como, laVe] of [['lucia', true], ['diego', false], ['marta', false]]) {
      const [fila, dice] = await computadora.evaluar(async (c) => {
        Object.assign(window.C.E.eq, { como: c, codigo: true });
        window.C.ir('quienes');
        await globalThis.__ver.quieta();
        window.C.render();
        return [!!document.querySelector('.cab-v__nav a[href="#quienes"]'), document.querySelector('#app main').innerText];
      }, como);
      assert.equal(fila, laVe, como);
      assert.equal(dice.includes('Invitar a alguien'), laVe, como);
      assert.equal(dice.includes('@gmail.com'), laVe, `${como}: no recibe el correo de nadie`);
    }
  });

  test('RF-TAL-52: invitar muestra el correo como se escribió antes de pedir el código, y el enlace una sola vez', async () => {
    await abrirEquipo(celular);
    await tocar(celular, '[data-accion="eq-invitar"]');
    await enviar(celular, { nombre: '', correo: 'rocio' });
    assert.match(await panel(celular), /Escriba el nombre de la persona\..*Escriba un correo, por ejemplo nombre@gmail\.com\./);
    await enviar(celular, { nombre: 'Rocío Salinas', correo: CORREO });
    assert.match(await panel(celular), /Revise antes de enviar.*rocio\.salinas\.ejemplo.*@gmail\.com.*la persona no podrá aceptar.*Su código de la app/);
    await enviar(celular, { codigo: '12' });
    assert.match(await panel(celular), /Escriba los 6 números/);
    await enviar(celular, { codigo: '123456' });
    assert.match(await panel(celular), /talento\.coddvisor\.com\/equipo\/invitacion#.*no se vuelve a mostrar/);
    // Después, ni la lista ni su panel lo muestran, y el mismo código ya no sirve.
    await tocar(celular, '.panel-eq [data-accion="cerrar"]', '[data-lista="invitaciones"]');
    const id = await celular.evaluar((c) => window.C.E.eq.invitaciones.find((v) => v.correo === c).id, CORREO);
    await persona(celular, id);
    assert.doesNotMatch(await panel(celular), /https?:/);
    await tocar(celular, '.panel-eq [data-accion="eq-reenviar"]');
    await enviar(celular, { codigo: '123456' });
    assert.match(await panel(celular), /ya se usó/);
  });

  test('RF-TAL-52: a quien ya está se le ofrece lo suyo antes de pedir el código, y no nace otra invitación', async () => {
    for (const [correo, dice, accion] of [
      ['camila.soto.ejemplo@gmail.com', /ya tiene una invitación sin aceptar/, 'eq-reenviar'],
      ['Diego.Salas.ejemplo@gmail.com', /ya es del equipo/, 'eq-rol'],
      ['tomas.arce.ejemplo@gmail.com', /se le quitó el acceso/, 'eq-devolver'],
    ]) {
      await abrirEquipo(celular);
      const cuantas = () => celular.evaluar(() => window.C.E.eq.invitaciones.length);
      const antes = await cuantas();
      await tocar(celular, '[data-accion="eq-invitar"]');
      await enviar(celular, { nombre: 'Alguien', correo });
      // Se dice antes de pedir el código: el que se escriba después no llega ya usado.
      assert.match(await panel(celular), dice);
      assert.equal(await cuantas(), antes);
      await tocar(celular, `.panel-eq [data-accion="${accion}"]`);
      assert.match(await panel(celular), /Su código de la app/);
      // Resuelto por ahí, «Invitar a alguien» vuelve a abrir en blanco.
      await enviar(celular, { ...(accion === 'eq-rol' ? { rol: 'lector' } : {}), codigo: '123456' });
      if (await ofrece(celular, 'cerrar')) await tocar(celular, '.panel-eq [data-accion="cerrar"]');
      await tocar(celular, '#app [data-accion="eq-invitar"]');
      assert.equal(await celular.evaluar(() => document.querySelector('#eq-correo').value), '', accion);
    }
  });

  test('RF-TAL-52: el tope, el correo apagado y sin internet dicen qué pasó y qué hacer', async () => {
    for (const [caso, dice, invitadas] of [
      ['tope', /10 invitaciones.*Podrá enviar otra desde el 08\/12\/2026/, 0],
      ['sin_correo', /El correo no salió\. La invitación vale igual/, 1],
      ['sin_red', /No hay internet/, 0],
    ]) {
      await abrirEquipo(celular, caso);
      const cuantas = () => celular.evaluar(() => window.C.E.eq.invitaciones.length);
      const antes = await cuantas();
      await enviar(celular);
      await enviar(celular, { codigo: '123456' });
      assert.match(await panel(celular), dice, caso);
      assert.equal(await cuantas() - antes, invitadas, caso);
      if (invitadas) continue;
      // Lo que impidió enviar queda a la vista, no debajo del pie, y el código no se gastó.
      const [abajo, pie, usado] = await celular.evaluar(() => [document.querySelector('.panel-eq .aviso-s.error').getBoundingClientRect().bottom, document.querySelector('.panel-eq .panel__pie').getBoundingClientRect().top, window.C.E.eq.codigoUsado]);
      assert.ok(abajo <= pie + 1, `${caso}: el aviso termina en ${abajo} y el pie empieza en ${pie}`);
      assert.equal(usado, '', caso);
    }
  });

  test('RF-TAL-52: con la app recién preparada no se da ningún acceso, y cada panel dice desde cuándo', async () => {
    await abrirEquipo(celular, 'en_espera');
    const espera = async (donde) => {
      assert.match(await panel(celular), /podrá dar accesos desde el 09\/12\/2026/, donde);
      assert.equal(await celular.evaluar(() => document.querySelectorAll('.panel-eq form').length), 0, donde);
      await tocar(celular, '.panel-eq [data-accion="cerrar"]');
    };
    await espera('invitar');
    for (const [id, accion] of [['diego', 'eq-rol'], ['tomas', 'eq-devolver'], ['ines', 'eq-confirmar'], ['camila', 'eq-reenviar']]) {
      await persona(celular, id);
      await tocar(celular, `.panel-eq [data-accion="${accion}"]`);
      await espera(accion);
    }
  });

  test('EX-12 y EX-18, R44: cerrar el panel no borra lo escrito ni pierde el foco, y la fila entera abre a la persona', async () => {
    await abrirEquipo(computadora);
    await tocar(computadora, '[data-accion="eq-invitar"]');
    await computadora.evaluar(() => { const f = document.querySelector('#eq-invitar'); f.elements.nombre.value = 'Rocío Salinas'; f.elements.nombre.dispatchEvent(new Event('input', { bubbles: true })); });
    await tocar(computadora, '.panel-eq [data-accion="cerrar"]');
    // Un clic de verdad deja el foco en el botón; el de la prueba, no.
    await computadora.evaluar(() => document.querySelector('[data-accion="eq-invitar"]').focus());
    await tocar(computadora, '[data-accion="eq-invitar"]');
    assert.equal(await computadora.evaluar(() => document.querySelector('#eq-nombre').value), 'Rocío Salinas');
    // Enviada, la lista se dibujó otra vez debajo: el foco vuelve igual al botón que abrió el panel.
    await enviar(computadora, { correo: CORREO });
    await enviar(computadora, { codigo: '123456' });
    await tocar(computadora, '.panel-eq [data-accion="cerrar"]');
    assert.equal(await computadora.evaluar(() => document.activeElement.dataset.accion), 'eq-invitar');
    const abre = await computadora.evaluar(async () => {
      const celda = document.querySelector('.abre[data-id="diego"]').closest('tr').lastElementChild.getBoundingClientRect();
      const encima = document.elementFromPoint(celda.x + celda.width / 2, celda.y + celda.height / 2);
      return encima.closest('.abre')?.dataset.id;
    });
    assert.equal(abre, 'diego');
  });

  test('RF-TAL-52: antes de encenderse no ofrece invitar, cambiar un rol ni devolver un acceso; corregir y quitar, sí', async () => {
    await abrirEquipo(celular, 'apagado');
    assert.equal(await ofrece(celular, 'eq-invitar'), false);
    assert.match(await pagina(celular), /todavía no se pueden hacer desde aquí/);
    await persona(celular, 'diego');
    assert.deepEqual([await ofrece(celular, 'eq-rol'), await ofrece(celular, 'eq-nombre'), await ofrece(celular, 'eq-quitar')], [false, true, true]);
    await tocar(celular, '.panel-eq [data-accion="eq-quitar"]', '[data-accion="eq-quitar-si"]');
    await persona(celular, 'diego');
    assert.equal(await ofrece(celular, 'eq-devolver'), false);
  });

  test('RF-TAL-52: nadie se cambia el rol ni se quita, un lugar fijo no se mueve, y el panel dice por qué', async () => {
    await abrirEquipo(celular);
    for (const [id, porQue] of [['lucia', /Este es usted/], ['patricia', /es fijo/]]) {
      await persona(celular, id);
      assert.match(await panel(celular), porQue);
      assert.deepEqual([await ofrece(celular, 'eq-rol'), await ofrece(celular, 'eq-quitar'), await ofrece(celular, 'eq-nombre')], [false, false, true], id);
      await tocar(celular, '.panel-eq [data-accion="cerrar"]');
    }
  });

  test('RF-TAL-52: quitar el acceso no pide código, vale en lo siguiente que abre, y devolverlo espera a que confirmen su app', async () => {
    await abrirEquipo(celular);
    await persona(celular, 'diego');
    await tocar(celular, '.panel-eq [data-accion="eq-quitar"]');
    assert.equal(await celular.evaluar(() => document.querySelectorAll('.dialogo input').length), 0);
    await tocar(celular, '[data-accion="eq-quitar-si"]');
    const comoDiego = () => celular.evaluar(async () => {
      const { eq } = window.C.E, antes = { como: eq.como, codigo: eq.codigo };
      Object.assign(eq, { como: 'diego', codigo: false }); window.C.ir('cola'); await globalThis.__ver.quieta(); window.C.render();
      const dice = globalThis.__ver.plano(document.querySelector('#app main').innerText);
      Object.assign(eq, antes); window.C.ir('quienes'); await globalThis.__ver.quieta(); window.C.render();
      return dice;
    });
    assert.match(await comoDiego(), /Esta cuenta no está en el equipo/);
    await persona(celular, 'diego');
    await tocar(celular, '.panel-eq [data-accion="eq-devolver"]');
    await enviar(celular, { codigo: '123456' });
    assert.match(await panel(celular), /Diego ya puede entrar con su Google y revisar los avisos.*Falta confirmar su app.*Rol Revisor/);
    await tocar(celular, '.panel-eq [data-accion="eq-confirmar"]');
    // Con Enter sale el único botón que envía: el que confirma. El que quita la app se toca a propósito.
    assert.deepEqual(await celular.evaluar(() => [...document.querySelectorAll('.panel-eq button')].filter((b) => b.type === 'submit' && b.form).map((b) => b.innerText)), ['Sí, es la misma']);
    await enviar(celular, { codigo: '654321' });
    assert.equal(await celular.evaluar(() => window.C.E.eq.personas.find((p) => p.id === 'diego').situacion), 'activo');
    assert.match(await comoDiego(), /La cola/);
  });

  test('RF-TAL-52: si dos cambian a la misma persona, vale la primera y la otra ve cómo quedó', async () => {
    await abrirEquipo(celular, 'a_la_vez');
    await persona(celular, 'diego');
    await tocar(celular, '.panel-eq [data-accion="eq-rol"]');
    await enviar(celular, { rol: 'administrador', codigo: '123456' });
    assert.match(await panel(celular), /Patricia Luna cambió a esta persona hace un momento\. Lo que usted eligió no se guardó.*Rol Solo cifras/);
    await abrirEquipo(celular, 'a_la_vez');
    await persona(celular, 'camila');
    await tocar(celular, '.panel-eq [data-accion="eq-cancelar"]');
    assert.match(await panel(celular), /Camila Soto aceptó hace un momento, así que la invitación no se canceló.*Falta confirmar su app/);
    await tocar(celular, '.panel-eq [data-accion="cerrar"]');
    assert.equal(await celular.evaluar(() => document.activeElement.dataset.id), 'camila');
  });

  test('RF-TAL-52: si la app no era de esa persona, se quita y tiene que preparar otra', async () => {
    await abrirEquipo(celular);
    await persona(celular, 'ines');
    await tocar(celular, '.panel-eq [data-accion="eq-confirmar"]');
    await celular.evaluar(() => { document.querySelector('#eq-codigo').value = '123456'; });
    await tocar(celular, '.panel-eq [data-accion="eq-no-es"]');
    await persona(celular, 'ines');
    assert.match(await panel(celular), /La app que había se quitó/);
  });

  test('RF-TAL-52: una invitación cancelada se va con su nombre y su correo, también del historial', async () => {
    await abrirEquipo(celular);
    assert.match(await pagina(celular), /Invitó a Óscar Medina/);
    await persona(celular, 'oscar');
    await tocar(celular, '.panel-eq [data-accion="eq-cancelar"]');
    const dice = await pagina(celular);
    assert.doesNotMatch(dice, /Óscar|oscar\.medina/);
    assert.match(dice, /Canceló una invitación.*Invitó a una persona como Administrador/);
  });

  test('RF-TAL-52: sin haber entrado, o con otra cuenta, no se dice quién invita, el rol ni el correo invitado', async () => {
    for (const [caso, rol] of [['entrar', 'visita'], ['otra', 'persona'], ['sin_cuenta', 'visita'], ['vencida', 'visita'], ['cancelada', 'visita'], ['usada', 'visita'], ['anterior', 'visita']]) {
      await abrirInvitacion(celular, caso, rol);
      const dice = await pagina(celular);
      assert.doesNotMatch(dice, /Lucía|Patricia|Camila|camila|Revisor|Administrador|Solo cifras/, caso);
      assert.ok(dice.length > 60, `${caso}: no dice qué hacer`);
    }
  });

  test('RF-TAL-52: entra con Google, prepara su app, acepta y lee qué falta y quién lo da, sin la hora que le van a preguntar', async () => {
    await abrirInvitacion(celular, 'entrar');
    await tocar(celular, '#app main [data-accion="inv-google"]');
    assert.match(await pagina(celular), /Le invita Lucía Paredes.*Su rol Revisor/);
    await tocar(celular, '#app main [data-ir="invitacion-equipo-clave"]');
    await enviar(celular, { codigo: '123456' });
    const dice = await pagina(celular);
    assert.match(dice, /Ya es del equipo, Camila Falta que Lucía Paredes o Patricia Luna confirme/);
    assert.doesNotMatch(dice, /\d:\d\d/);
    // En la lista, ya no como invitación, sino como alguien a quien confirmar.
    await celular.evaluar(async () => { window.C.A['ver-equipo']({ dataset: {} }); await globalThis.__ver.quieta(); });
    assert.match(await pagina(celular), /Camila Soto camila\.soto\.ejemplo@gmail\.com Falta confirmar su app/);
    assert.equal(await celular.evaluar(() => window.C.E.eq.invitaciones.some((v) => v.id === 'camila')), false);
  });

  /** Cada pantalla y cada panel, en el celular y en la computadora: las bases, que nada se salga y un solo botón ámbar. */
  caso('EX-08, EX-10, EX-17 y EX-18, R44: cada caso del equipo y de la invitación cumple las bases', {}, async () => {
    const abrirPanel = (id, ...acciones) => async (nav) => { await abrirEquipo(nav); await persona(nav, id); if (acciones.length) await tocar(nav, ...acciones.map((a) => `.panel-eq [data-accion="${a}"]`)); };
    const casos = {
      ...Object.fromEntries(['', 'apagado', 'solo', 'tope', 'en_espera'].map((c) => [`equipo ${c}`, (nav) => abrirEquipo(nav, c)])),
      revisar: async (nav) => { await abrirEquipo(nav, 'sin_correo'); await enviar(nav); },
      enlace: async (nav) => { await abrirEquipo(nav, 'sin_correo'); await enviar(nav); await enviar(nav, { codigo: '123456' }); },
      persona: abrirPanel('diego'), rol: abrirPanel('diego', 'eq-rol'), nombre: abrirPanel('diego', 'eq-nombre'), quitar: abrirPanel('diego', 'eq-quitar'),
      devolver: abrirPanel('tomas', 'eq-devolver'), confirmar: abrirPanel('ines', 'eq-confirmar'), invitacion: abrirPanel('oscar'), reenviar: abrirPanel('oscar', 'eq-reenviar'),
      ...Object.fromEntries(['correo', 'entrar', 'app', 'clave', 'codigo', 'lista', 'otra', 'sin_cuenta', 'vencida', 'cancelada', 'usada', 'anterior'].map((c) => [`invitación ${c}`, (nav) => abrirInvitacion(nav, c)])),
    };
    const recorrer = async (nav, ancho) => {
      const faltas = [];
      for (const [nombre, abrir] of Object.entries(casos)) {
        await abrir(nav);
        const donde = `${ancho} px, ${nombre}`;
        faltas.push(...Object.values(await nav.evaluar(faltasDeBases, donde, MEDIDAS)).flat());
        faltas.push(...await nav.evaluar((d) => {
          const { visible } = globalThis.__ver;
          const capa = [...document.querySelectorAll('#capas .panel, #capas .dialogo')].pop();
          const vista = capa ?? document.querySelector('#app main');
          const ambar = [...vista.querySelectorAll('.btn-1')].filter(visible).length;
          return [
            ...(ambar > (capa ? 0 : 1) ? [`${d}: ${ambar} botones ámbar`] : []),
            ...[...vista.querySelectorAll('.btn, .abre, dd, .correo-escrito, .enlace-inv__texto')].filter((x) => visible(x) && x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map((x) => `${d}: «${x.innerText.slice(0, 30)}» se sale`),
            ...(document.querySelector('#app .shell-v').scrollWidth > document.querySelector('#app .shell-v').clientWidth + 1 ? [`${d}: la página se desliza de lado`] : []),
          ];
        }, donde));
      }
      return faltas;
    };
    return (await Promise.all([recorrer(celular, 375), recorrer(computadora, 1280)])).flat();
  });
});
