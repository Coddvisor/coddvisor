// Coddvisor, maqueta del Básico sin RUC: lo que recibe cada prueba. Archivo común (PLAN.md, «El contrato»): si falta
// algo, se pide al contrato. Cada función habla por CDP con la pestaña de su prueba, que arma correr.mjs; correr.mjs
// también junta los errores de la página, así que ninguna prueba los revisa a mano.
//
// Las pruebas nuevas reciben «p» y usan las funciones del encargo (abrir, tocar, escribir, tecla, ver, noVer, texto,
// evaluar, coleccion, esperar, ancho, tema, capturar, igual, cierto). Las de la persona B reciben el mismo objeto como
// «a» y usan además las suyas (ir, llenar, visible, datos, afirmar, incluye, noIncluye y a.p): se conservan.
//
// Las funciones que esperan lo hacen hasta que la maqueta termina de dibujar (document.body.dataset.listo === 'si'),
// nunca un tiempo fijo.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { inspect, isDeepStrictEqual } from 'node:util';

// El reloj de las pruebas: jueves 10-dic-2026, 3 de la tarde en Lima
export const HOY = '2026-12-10T15:00:00-05:00';
const CLAVE = 'coddvisor-basico-v1';
const CLAVE_HOY = 'coddvisor-basico-hoy';
export const PANTALLAS = [
  ['computadora', 1280, 800],
  ['celular', 375, 812],
];
// Debajo de este ancho Chrome se porta como un teléfono: pantalla táctil y la vista del celular
const ANCHO_CELULAR = 768;
const ESPERA_LISTA = 15_000;
const ESPERA_VER = 3_000;
const ESPERA_CONDICION = 5_000;

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// Teclas por su nombre en inglés, como KeyboardEvent.key: Enter, Escape, Tab, Backspace, Delete, flechas, F1 a F12...
const TECLAS = {
  Enter: { code: 'Enter', keyCode: 13, text: '\r' },
  Escape: { code: 'Escape', keyCode: 27 },
  Tab: { code: 'Tab', keyCode: 9 },
  Backspace: { code: 'Backspace', keyCode: 8 },
  Delete: { code: 'Delete', keyCode: 46 },
  ' ': { code: 'Space', keyCode: 32, text: ' ' },
  ArrowLeft: { code: 'ArrowLeft', keyCode: 37 },
  ArrowUp: { code: 'ArrowUp', keyCode: 38 },
  ArrowRight: { code: 'ArrowRight', keyCode: 39 },
  ArrowDown: { code: 'ArrowDown', keyCode: 40 },
  Home: { code: 'Home', keyCode: 36 },
  End: { code: 'End', keyCode: 35 },
  PageUp: { code: 'PageUp', keyCode: 33 },
  PageDown: { code: 'PageDown', keyCode: 34 },
};
for (let i = 1; i <= 12; i++) TECLAS[`F${i}`] = { code: `F${i}`, keyCode: 111 + i };
const ALIAS = { Space: ' ', Espacio: ' ', Esc: 'Escape', Intro: 'Enter' };
const MODIFICADORES = { Alt: 1, Control: 2, Ctrl: 2, Meta: 4, Cmd: 4, Shift: 8 };

function datosDeTecla(nombre) {
  const partes = nombre.length > 1 ? nombre.split('+') : [nombre];
  const tecla = ALIAS[partes.at(-1)] ?? partes.at(-1);
  let modifiers = 0;
  for (const m of partes.slice(0, -1)) {
    if (!(m in MODIFICADORES)) throw new Error(`p.tecla: no conozco el modificador «${m}»`);
    modifiers |= MODIFICADORES[m];
  }
  let d = TECLAS[tecla];
  if (!d && [...tecla].length === 1) {
    const mayuscula = tecla.toUpperCase();
    const code = /[a-z]/i.test(tecla) ? `Key${mayuscula}` : /\d/.test(tecla) ? `Digit${tecla}` : '';
    d = { code, keyCode: mayuscula.charCodeAt(0), text: tecla };
  }
  if (!d) throw new Error(`p.tecla: no conozco la tecla «${nombre}»`);
  // Con Control, Alt o Meta la tecla no escribe
  const text = modifiers & 7 ? undefined : d.text;
  return { key: tecla, code: d.code, windowsVirtualKeyCode: d.keyCode, nativeVirtualKeyCode: d.keyCode, modifiers, text };
}

// La fuente de una función para correrla en la página, también si se escribió como método: «hacer() {...}»
function fuente(fn) {
  if (typeof fn !== 'function') throw new TypeError('Se esperaba una función para correr en la página');
  const s = fn.toString();
  if (/^(async\s+)?(function\b|\(|[\w$]+\s*=>)/.test(s)) return s;
  return s.startsWith('async ') ? `async function ${s.slice(6)}` : `function ${s}`;
}

const mostrar = (v) => inspect(v, { depth: 6, breakLength: 100, maxArrayLength: 20, maxStringLength: 300 });
// Los caracteres que no se ven (un espacio duro, uno angosto, uno de ancho cero) escritos con su código, para ver por
// qué dos textos que se ven iguales no lo son
const INVISIBLES = /[\u00a0\u2000-\u200f\u202f\u205f\u2060\u3000\ufeff]/g;
const conInvisibles = (v) =>
  typeof v === 'string'
    ? v.replace(INVISIBLES, (c) => `⟨U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}⟩`)
    : Array.isArray(v)
      ? v.map(conInvisibles)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conInvisibles(x)]))
        : v;
const nombreDeArchivo = (t) =>
  String(t)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// El número siguiente para una fila nueva, con el prefijo y el ancho de la muestra (reg-1, reg-2... o r-0001, r-0002...)
function siguienteId(filas, muestra) {
  const [, prefijo, cifras] = String(muestra).match(/^(.*?)(\d+)$/) || [null, `${muestra}-`, '1'];
  let mayor = Number(cifras) - 1;
  for (const f of filas) {
    const m = String(f.id).match(/^(.*?)(\d+)$/);
    if (m && m[1] === prefijo) mayor = Math.max(mayor, Number(m[2]));
  }
  return prefijo + String(mayor + 1).padStart(cifras.length, '0');
}

// ---------- Lo que se instala en cada página de la prueba, antes que la maqueta (no ve nada de este archivo)
function instalarEnPagina() {
  // Lo nativo, antes de que la página lo cambie
  const errorNativo = console.error.bind(console);
  const temporizador = window.setTimeout.bind(window);
  const quitarTemporizador = window.clearTimeout.bind(window);
  // Los temporizadores cortos (hasta 2 s) que la página deja andando: al terminar la prueba se espera a que corran, para
  // que un error que llega un poco después del último paso también cuente
  const cortos = new Set();
  window.setTimeout = function (fn, ms, ...resto) {
    const id = temporizador(
      (...a) => {
        cortos.delete(id);
        return typeof fn === 'function' ? fn(...a) : (0, eval)(String(fn));
      },
      ms,
      ...resto,
    );
    if (!(Number(ms) > 2000)) cortos.add(id);
    return id;
  };
  window.clearTimeout = (id) => {
    cortos.delete(id);
    quitarTemporizador(id);
  };
  // Un error que la página se traga (window.onerror que devuelve true, preventDefault) igual cuenta
  window.addEventListener(
    'error',
    (e) => {
      if (e instanceof ErrorEvent) temporizador(() => e.defaultPrevented && errorNativo(`La página se tragó un error: ${e.message}`), 0);
    },
    true,
  );
  window.addEventListener(
    'unhandledrejection',
    (e) => temporizador(() => e.defaultPrevented && errorNativo(`La página se tragó una promesa rechazada: ${e.reason?.message ?? e.reason}`), 0),
    true,
  );
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
  };
  const norma = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
  const describir = (el) =>
    el.tagName.toLowerCase() +
    (el.id ? `#${el.id}` : '') +
    (typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).join('.')}` : '');
  // Dónde guarda la maqueta: { clave, todo, colecciones }. Acepta la forma plana (una lista por colección) y { version, colecciones }.
  const almacen = (clave) => {
    const k = localStorage.getItem(clave) !== null ? clave : Object.keys(localStorage).find((x) => x.startsWith(clave) && !/-(hoy|prueba)$/.test(x));
    if (!k) return null;
    const todo = JSON.parse(localStorage.getItem(k));
    if (!todo || typeof todo !== 'object') return null;
    return { clave: k, todo, colecciones: todo.colecciones && typeof todo.colecciones === 'object' ? todo.colecciones : todo };
  };
  const textoVisible = () => {
    const campos = [...document.querySelectorAll('input:not([type=hidden]), textarea')].filter(visible).map((c) => c.value);
    return norma(`${document.body ? document.body.innerText : ''} ${campos.join(' ')}`);
  };
  // Lo que se toca: por selector CSS o por el texto que muestra, dentro de «dentro» si se dice
  const paraTocar = (objetivo, dentro) => {
    const cajas = dentro ? [...document.querySelectorAll(dentro)].filter(visible) : [document];
    if (dentro && !cajas.length) return { error: `No encuentro «${dentro}» para tocar «${objetivo}» adentro` };
    const todos = (sel) => cajas.flatMap((c) => [...c.querySelectorAll(sel)]);
    let el = null;
    try {
      const lista = todos(objetivo);
      el = lista.find(visible) || lista[0] || null;
    } catch {
      /* no es un selector: se busca por el texto */
    }
    if (!el) {
      const buscado = norma(objetivo);
      const tocables =
        'a[href], button, summary, label, input, select, textarea, [role=button], [role=tab], [role=radio], [role=checkbox], [role=switch], [role=link], [role=menuitem], [role=option], [data-accion], [onclick], [tabindex]:not([tabindex="-1"])';
      const candidatos = todos(tocables).filter(visible);
      const texto = (c) => norma(c.innerText || (c.type === 'button' || c.type === 'submit' ? c.value : ''));
      const etiqueta = (c) => norma(c.getAttribute('aria-label') || c.getAttribute('title'));
      // Primero el que dice exactamente eso (el de más adentro); si no hay, el texto más corto que lo contiene
      const exactos = candidatos.filter((c) => texto(c) === buscado || etiqueta(c) === buscado);
      const minuscula = buscado.toLowerCase();
      el =
        exactos.find((c) => !exactos.some((o) => o !== c && c.contains(o))) ||
        candidatos.filter((c) => texto(c).toLowerCase().includes(minuscula)).sort((a, b) => texto(a).length - texto(b).length)[0] ||
        null;
    }
    if (!el) return { error: `No encuentro qué tocar: «${objetivo}»${dentro ? ` dentro de «${dentro}»` : ''}` };
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return { error: `«${objetivo}» está desactivado` };
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return { error: `«${objetivo}» no se ve: no se puede tocar` };
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const arriba = document.elementFromPoint(x, y);
    const mismo =
      arriba && (arriba === el || el.contains(arriba) || arriba.contains(el) || (el.labels && [...el.labels].some((l) => l.contains(arriba))));
    if (!mismo) return { error: `«${objetivo}» está tapado por ${arriba ? describir(arriba) : 'nada visible'}` };
    // El toque va en puntos de la pantalla: si el celular achicó la página (más ancha que él), se convierten
    const vv = window.visualViewport || { offsetLeft: 0, offsetTop: 0, scale: 1 };
    return { x: (x - vv.offsetLeft) * vv.scale, y: (y - vv.offsetTop) * vv.scale };
  };
  // Deja el cursor en el campo (por selector, por su etiqueta o su placeholder) con su texto elegido
  const paraEscribir = (objetivo) => {
    let el = null;
    try {
      el = document.querySelector(objetivo);
    } catch {
      /* no es un selector: se busca por su etiqueta */
    }
    if (!el) {
      const buscado = norma(objetivo);
      const etiqueta = [...document.querySelectorAll('label')].find((l) => norma(l.innerText) === buscado);
      el =
        etiqueta?.control ||
        [...document.querySelectorAll('input, textarea, [contenteditable]')].find(
          (c) => norma(c.getAttribute('placeholder')) === buscado || norma(c.getAttribute('aria-label')) === buscado,
        ) ||
        null;
    }
    if (!el) return { error: `No encuentro dónde escribir: «${objetivo}»` };
    if (el.disabled || el.readOnly) return { error: `No se puede escribir en «${objetivo}»: está desactivado` };
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    el.focus();
    if (document.activeElement !== el) return { error: `No se pudo poner el cursor en «${objetivo}»` };
    if (typeof el.select === 'function') el.select();
    else document.execCommand('selectAll');
    return { tieneTexto: Boolean(el.isContentEditable ? el.textContent : el.value) };
  };
  // Verdadero cuando la página terminó de cargar y la maqueta dice que terminó de dibujar
  const asentada = () =>
    new Promise((r) => {
      const fin = () =>
        r(document.readyState === 'complete' && (!document.body || !document.body.hasAttribute('data-listo') || document.body.dataset.listo === 'si'));
      requestAnimationFrame(() => requestAnimationFrame(fin));
      setTimeout(fin, 150);
    });
  // Las pantallas que registra la maqueta, con su archivo, por si nucleo.js no da C.rutas(): se envuelve C.ruta
  // apenas nucleo.js deja window.C, antes de que los módulos registren las suyas
  const rutas = [];
  const quien = () => {
    for (const linea of String(new Error().stack || '').split('\n')) {
      const m = linea.match(/\/([a-z0-9-]+\.js)[:?]/);
      if (m && m[1] !== 'nucleo.js') return m[1];
    }
    return null;
  };
  const envolver = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    const envuelta = (f) =>
      typeof f !== 'function'
        ? f
        : function (patron, def) {
            rutas.push({ patron: String(patron), lista: Boolean(def && def.lista), archivo: quien() });
            return f.apply(this, arguments);
          };
    let ruta = envuelta(obj.ruta);
    Object.defineProperty(obj, 'ruta', { configurable: true, enumerable: true, get: () => ruta, set: (f) => { ruta = envuelta(f); } });
  };
  let C;
  try {
    Object.defineProperty(window, 'C', { configurable: true, get: () => C, set: (v) => { C = v; envolver(v); } });
  } catch {
    /* la página ya tenía su C */
  }
  // Las fechas escritas de otra forma que «Hoy», «Ayer» o 08/12/2026 (EX-19): «mar 8-dic», «8 de diciembre», «08/12/26»
  const CORTOS = 'ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic';
  const MESES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';
  // Con el día de la semana delante o con una raya, el mes corto es fecha; solo con un espacio, «1 set de vasos» no lo
  // es. «Mañana» tampoco se cuenta: también es la mitad del día.
  const DIA_DE_SEMANA = '(?:lun|mar|mi[eé]|jue|vie|s[aá]b|dom)\\.?\\s+';
  const SIN_SET = CORTOS.replace('|set', '');
  const RAYA = '[-\u2010-\u2015]';
  const FECHAS_MAL = [
    // «mar 8-dic», «8-dic», «8–dic-26»
    new RegExp(`(?:${DIA_DE_SEMANA})?\\b\\d{1,2}${RAYA}(?:${CORTOS})\\.?(?:${RAYA}\\d{2,4})?(?![a-záéíóúñ])`, 'gi'),
    // «lun 7 dic», «8 dic», «8 de dic.»
    new RegExp(`${DIA_DE_SEMANA}\\d{1,2}\\s+(?:de\\s+)?(?:${CORTOS})\\.?(?![a-záéíóúñ])`, 'gi'),
    new RegExp(`\\b\\d{1,2}\\s+(?:de\\s+)?(?:${SIN_SET})\\.?(?![a-záéíóúñ])`, 'gi'),
    // «8 de diciembre», «mar 8 de diciembre de 2026»
    new RegExp(`(?:${DIA_DE_SEMANA})?\\b\\d{1,2}\\s+(?:de\\s+)?(?:${MESES})(?![a-záéíóúñ])(?:\\s+(?:de|del)\\s+\\d{4})?`, 'gi'),
    // «dic 8», «mar 8», «8/dic»
    new RegExp(`\\b(?:${SIN_SET.replace('mar|', '')})\\.?\\s+\\d{1,2}\\b(?![:/.,]?\\d)`, 'gi'),
    new RegExp(`\\b(?:lun|mar|mi[eé]|jue|vie|s[aá]b|dom)\\.?\\s+\\d{1,2}\\b(?![:/.,]?\\d)`, 'gi'),
    new RegExp(`\\b\\d{1,2}/(?:${CORTOS})(?![a-záéíóúñ])`, 'gi'),
    // «08/12/26», «8/12/2026», «08/12» sin el año
    /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g,
    /\b(?:0[1-9]|[12]\d|3[01])\/(?:0[1-9]|1[0-2])\b(?![/\d])/g,
    // «08-12-2026», «8.12.2026», «2026-12-08», «2026/12/08»
    /\b\d{1,2}-\d{1,2}-\d{2,4}\b/g,
    /\b\d{1,2}\.\d{1,2}\.\d{4}\b/g,
    /\b\d{4}[-/]\d{1,2}[-/]\d{1,2}\b/g,
    // «hace 3 días», «anteayer»
    /\bhace\s+\d+\s+d[ií]as?(?![a-záéíóúñ])/gi,
    /\banteayer\b/gi,
  ];
  // Lo que se lee: el texto a la vista, el título de la pestaña y los campos (su valor y su ejemplo). El valor de un
  // campo de fecha no: Chrome lo guarda como 2026-12-08 y lo muestra en la forma del país.
  const fechasMal = () => {
    const partes = [document.body ? document.body.innerText : '', document.title];
    for (const c of document.querySelectorAll('input, textarea')) {
      if (!visible(c)) continue;
      if (!/^(date|time|datetime-local|month|week|hidden)$/.test(c.type)) partes.push(c.value);
      if (c.placeholder) partes.push(c.placeholder);
    }
    const texto = partes.join('\n');
    const halladas = new Set();
    for (const re of FECHAS_MAL) for (const m of texto.match(re) || []) if (!/^\d{2}\/\d{2}\/\d{4}$/.test(m)) halladas.add(norma(m));
    return [...halladas].filter((f) => ![...halladas].some((g) => g !== f && g.includes(f)));
  };
  // ¿Se ve de verdad? Mira a sus padres (opacidad, visibilidad), lo lleva a la vista y comprueba que en ese punto está
  // «caja» y no otra cosa (un padre de alto 0 la recorta; una tabla corrida fuera de la pantalla no está ahí)
  const seVe = (el, caja = el) => {
    if (!el || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return false;
    const arriba = document.elementFromPoint(Math.min(r.left + Math.min(r.width / 2, 20), innerWidth - 1), Math.min(r.top + r.height / 2, innerHeight - 1));
    return Boolean(arriba && caja.contains(arriba));
  };
  const enPantalla = (sel) => [...document.querySelectorAll(`main ${sel}, .contenido ${sel}`)];
  // EX-29 en la pantalla de ahora: null si cumple; si no, 'sin-tabla', 'vacio-con-registros' o 'tarjetas'
  const revisarLista = () => {
    if (enPantalla('.lista-cel').some(visible)) return 'tarjetas';
    if (enPantalla('table').some((t) => seVe(t.querySelector('thead th'), t))) return null;
    // Sin registros vale el aviso de vacío (C.vacio), si no hay registros sueltos fuera de una tabla
    const vacio = enPantalla('.vacio').some((v) => seVe(v.querySelector('h2') || v, v));
    const sueltos = enPantalla('li').filter((li) => visible(li) && !li.closest('.vacio, nav, [role="tablist"], [role="menu"], .lateral, .barra')).length;
    if (vacio) return sueltos >= 2 ? 'vacio-con-registros' : null;
    return 'sin-tabla';
  };
  // Las tarjetas que reemplazan a la tabla en el celular no se usan en ninguna pantalla (EX-29)
  const conTarjetas = () => enPantalla('.lista-cel').some(visible);
  // Las direcciones a las que lleva la pantalla (enlaces y filas que se tocan), sin el menú
  const enlaces = () => [...new Set([...enPantalla('a[href^="#"]'), ...enPantalla('[data-ruta]')].map((e) => e.getAttribute('href') || e.dataset.ruta).filter(Boolean))];
  // El tono de cada mosaico de la pantalla, por lo que se ve y no por su clase: se compara su fondo y su ícono con
  // una muestra de cada tono puesta en la misma pantalla (sin variante es «azul»). Uno con el ámbar del botón
  // principal dice «ambar»; uno que no se parece a ninguno, «otro». texto: lo de su celda, para nombrarlo.
  const TONOS = ['entra', 'cuenta', 'sale', 'anulado'];
  const tonoDelMosaico = (m) => {
    const raiz = document.querySelector('.contenido') || document.body;
    const muestras = ['', ...TONOS].map((t) => {
      const x = document.createElement('span');
      x.className = t ? `icono-mosaico icono-mosaico--${t}` : 'icono-mosaico';
      raiz.appendChild(x);
      const e = getComputedStyle(x);
      const r = { tono: t || 'azul', fondo: e.backgroundColor, tinta: e.color };
      x.remove();
      return r;
    });
    const boton = document.querySelector('.contenido .btn-1');
    const ambar = boton ? getComputedStyle(boton).backgroundColor : null;
    const e = getComputedStyle(m);
    const igual = muestras.find((x) => x.fondo === e.backgroundColor && x.tinta === e.color);
    return ambar && (e.backgroundColor === ambar || e.color === ambar) ? 'ambar' : igual ? igual.tono : 'otro';
  };
  const tonosDeMosaicos = () =>
    [...(document.querySelector('.contenido') || document.body).querySelectorAll('.icono-mosaico')].filter(visible).map((m) => {
      const celda = m.closest('.tarjeta, tr, .fila, li') || m.parentElement;
      return { texto: norma(celda.innerText).slice(0, 40), tono: tonoDelMosaico(m) };
    });
  Object.defineProperty(window, '__pruebas', {
    value: { visible, norma, describir, almacen, textoVisible, paraTocar, paraEscribir, asentada, rutas, fechasMal, revisarLista, conTarjetas, enlaces, tonoDelMosaico, tonosDeMosaicos, pendientes: () => cortos.size },
    configurable: true,
  });
}

// El texto de la pantalla con espacios comunes en lugar del duro (U+00A0) y el angosto (U+202F), en cualquier valor
const conEspaciosComunes = (v) =>
  typeof v === 'string'
    ? v.replace(/[\u00a0\u202f]/g, ' ')
    : Array.isArray(v)
      ? v.map(conEspaciosComunes)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conEspaciosComunes(x)]))
        : v;

// Una afirmación que recibe una promesa siempre «se cumpliría»: es que le falta await
function sinPromesa(quien, ...valores) {
  if (valores.some((v) => v && typeof v.then === 'function')) throw new Error(`${quien} recibió una promesa: le falta await a lo que le pasó.`);
}

// Lo que corre al terminar cada prueba: p[AL_TERMINAR]() devuelve sus fallas (correr.mjs la llama)
export const AL_TERMINAR = Symbol('al terminar la prueba');

// ---------- Lo que recibe cada prueba

export async function crearAyudas({ pestana, base, enBlanco, capturas, archivo, vigilarFechas = true }) {
  const vista = { ancho: 1280, tema: 'claro' };
  const rutaBase = new URL(base).pathname;
  const rutaEnBlanco = new URL(enBlanco).pathname;
  const instalar = `(${fuente(instalarEnPagina)})()`;
  await pestana.cdp('Page.addScriptToEvaluateOnNewDocument', { source: instalar });
  await pestana.evaluar(instalar);

  const enPagina = (fn, ...args) => pestana.evaluar(`(${fuente(fn)})(...${JSON.stringify(args)})`);

  // Repite «fn» en la página hasta que devuelva algo verdadero; si no llega, lanza con «queEspera»
  const hasta = async (fn, args, tiempo, queEspera) => {
    const fin = Date.now() + tiempo;
    let ultimo = null;
    for (;;) {
      try {
        const v = await enPagina(fn, ...args);
        if (v) return v;
        ultimo = null;
      } catch (err) {
        // Mientras la página cambia, la evaluación puede caer: se vuelve a intentar
        ultimo = err;
        if (/se cerró/.test(err.message)) throw err;
      }
      if (Date.now() > fin) throw new Error(`No se cumplió en ${tiempo / 1000} s: ${queEspera}${ultimo ? ` (${ultimo.message})` : ''}`);
      await espera(60);
    }
  };

  // Después de cada paso, una fecha mal escrita en la pantalla queda anotada como falla de la prueba (EX-19)
  const anotarFechas = async () => {
    if (!vigilarFechas) return;
    const r = await enPagina((ruta) => (location.pathname === ruta ? { hash: location.hash || '#', fechas: window.__pruebas.fechasMal() } : null), rutaBase).catch(() => null);
    for (const f of r?.fechas || []) {
      pestana.anotar(`EX-19: ${r.hash} en ${vista.ancho < ANCHO_CELULAR ? 'celular' : 'computadora'} muestra la fecha «${f}». Toda fecha dice «Hoy», «Ayer» o 08/12/2026, con C.fecha.`);
    }
  };
  const asentar = async () => {
    await hasta(() => window.__pruebas.asentada(), [], ESPERA_LISTA, 'que la maqueta termine de dibujar (data-listo)');
    await anotarFechas();
  };

  const ir = async (url, condicion, args, queEspera) => {
    const r = await pestana.cdp('Page.navigate', { url });
    if (r.errorText) throw new Error(`No se pudo abrir ${url}: ${r.errorText}`);
    await hasta(condicion, args, ESPERA_LISTA, queEspera);
  };
  const irEnBlanco = () =>
    ir(enBlanco, (ruta) => location.pathname === ruta && document.readyState === 'complete', [rutaEnBlanco], 'la página en blanco');
  const irMaqueta = async (hash) => {
    await ir(
      base + hash,
      (ruta) => location.pathname === ruta && document.readyState === 'complete' && document.body?.dataset.listo === 'si',
      [rutaBase],
      `que la maqueta quede lista en ${hash || base} (document.body.dataset.listo === 'si')`,
    );
    await anotarFechas();
  };

  const pulsar = async (nombre) => {
    const d = datosDeTecla(nombre);
    await pestana.cdp('Input.dispatchKeyEvent', { type: d.text ? 'keyDown' : 'rawKeyDown', ...d });
    await pestana.cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...d, text: undefined });
  };

  // Una tecla sostenida: baja, se repite «veces» como la repite el teclado (event.repeat) y sube
  const sostener = async (nombre, veces) => {
    const d = datosDeTecla(nombre);
    for (let i = 0; i <= veces; i++) await pestana.cdp('Input.dispatchKeyEvent', { type: d.text ? 'keyDown' : 'rawKeyDown', ...d, autoRepeat: i > 0 });
    await pestana.cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...d, text: undefined });
  };

  const fijarAncho = async (px, altoPedido) => {
    const celular = px < ANCHO_CELULAR;
    const alto = altoPedido ?? PANTALLAS.find(([, ancho]) => ancho === px)?.[2] ?? (celular ? 812 : 800);
    await pestana.cdp('Emulation.setDeviceMetricsOverride', { width: px, height: alto, deviceScaleFactor: celular ? 2 : 1, mobile: celular });
    await pestana.cdp('Emulation.setTouchEmulationEnabled', { enabled: celular, maxTouchPoints: celular ? 5 : 1 });
    vista.ancho = px;
  };

  const fijarTema = async (tema) => {
    if (tema !== 'claro' && tema !== 'oscuro') throw new Error(`p.tema: «${tema}» no es «claro» ni «oscuro»`);
    await pestana.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema === 'oscuro' ? 'dark' : 'light' }] });
    await enPagina((t) => {
      if (window.C && typeof window.C.tema === 'function') window.C.tema(t);
      document.documentElement.dataset.tema = t;
    }, tema);
    vista.tema = tema;
  };

  const tocar = async (objetivo, dentro) => {
    const r = await enPagina((o, d) => window.__pruebas.paraTocar(o, d), objetivo, dentro || null);
    if (r.error) throw new Error(r.error);
    await pestana.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
    await pestana.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', buttons: 1, clickCount: 1 });
    await pestana.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', buttons: 0, clickCount: 1 });
    await asentar();
  };

  // Un doble toque de verdad en el punto de lo pedido (en «punto», si se da { x, y }): dos toques seguidos en el mismo
  // lugar, como los da un dedo con apuro. El segundo cae en lo que haya quedado debajo después del primero. Con el
  // ancho de un celular van como toques del dedo; si no, como un doble clic del ratón. Los dos los cuenta el
  // navegador: el segundo llega con event.detail 2. (Revisión independiente del 11-dic-2026: ninguna prueba daba dos
  // toques seguidos en el mismo punto.)
  const dobleToque = async (objetivo, dentro, punto) => {
    const r = punto || (await enPagina((o, d) => window.__pruebas.paraTocar(o, d), objetivo, dentro || null));
    if (r.error) throw new Error(r.error);
    for (const n of [1, 2]) {
      if (vista.ancho < ANCHO_CELULAR) {
        await pestana.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] });
        await pestana.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        await pestana.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
        await pestana.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', buttons: 1, clickCount: n });
        await pestana.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', buttons: 0, clickCount: n });
      }
    }
    await asentar();
  };

  const escribir = async (objetivo, texto) => {
    const r = await enPagina((o) => window.__pruebas.paraEscribir(o), objetivo);
    if (r.error) throw new Error(r.error);
    if (r.tieneTexto) await pulsar('Backspace');
    if (String(texto) !== '') await pestana.cdp('Input.insertText', { text: String(texto) });
    await asentar();
  };

  const texto = async (selector = '#app') => {
    // Espera un momento a que aparezca, como al mirar la pantalla; si no aparece, null
    const fin = Date.now() + ESPERA_VER;
    for (;;) {
      const t = await enPagina((s) => {
        const el = document.querySelector(s);
        return el ? window.__pruebas.norma(el.innerText ?? el.textContent) : null;
      }, selector);
      if (t !== null || Date.now() > fin) return t;
      await espera(60);
    }
  };

  const recargar = async () => {
    await enPagina(() => {
      window.__antesDeRecargar = true;
    });
    await pestana.cdp('Page.reload', { ignoreCache: true });
    await hasta(() => !window.__antesDeRecargar && document.readyState === 'complete' && document.body?.dataset.listo === 'si', [], ESPERA_LISTA, 'que la maqueta vuelva a quedar lista');
    if (vista.tema !== 'claro') await fijarTema(vista.tema);
    await anotarFechas();
  };

  // Lo que las pruebas de B piden a la página con la forma de Playwright: a.p.locator(sel), a.p.click(sel), a.p.reload()
  const localizador = (selector) => ({
    first: () => localizador(selector),
    count: () => enPagina((s) => document.querySelectorAll(s).length, selector),
    click: () => tocar(selector),
    isVisible: () => enPagina((s) => [...document.querySelectorAll(s)].slice(0, 1).some(window.__pruebas.visible), selector),
    innerText: async () => {
      const t = await texto(selector);
      if (t === null) throw new Error(`No está «${selector}»`);
      return t;
    },
    isDisabled: async () => {
      const r = await hasta(
        (s) => {
          const el = document.querySelector(s);
          return el ? { si: Boolean(el.disabled || el.closest('fieldset[disabled]') || el.getAttribute('aria-disabled') === 'true') } : null;
        },
        [selector],
        ESPERA_VER,
        `que aparezca «${selector}»`,
      );
      return r.si;
    },
  });

  await fijarAncho(1280);
  await fijarTema('claro');

  /* El período «Fechas» en un solo campo que, al tocarlo, abre los dos calendarios a la vez, Desde y Hasta (pedido de
     la persona del 11-dic-2026: «Lo de las fechas solo debe ser un input por ejemplo 01/12/2026 - 11/12/2026» y «al
     presionar sobre ese único input debe abrirme los 2 al mismo tiempo»). Estas ayudas lo usan como la persona: tocan
     el campo, las flechas del mes y el día, con toques de verdad (tocar). «dentro»: el selector de .periodo o de algo
     que lo contiene. */
  const leerFechas = (dentro) => enPagina((d) => {
    const base = document.querySelector(d);
    if (!base) return { error: `No veo «${d}» en la pantalla` };
    const caja = base.matches('.periodo') ? base : base.querySelector('.periodo');
    if (!caja) return { error: `«${d}» no tiene el período (.periodo)` };
    const elegida = caja.querySelector(':scope > .pildoras input[type="radio"]:checked');
    const campo = caja.querySelector('[data-periodo-abrir]');
    const paneles = caja.querySelector('[data-periodo-calendarios]');
    const abierto = !!(campo && paneles && campo.getAttribute('aria-expanded') === 'true' && !paneles.hidden);
    const mes = (k) => caja.querySelector(`[data-calendario="${k}"] [data-mes]`)?.dataset.mes ?? null;
    return {
      elegido: elegida ? elegida.value : null,
      desde: caja.dataset.desde ?? null,
      hasta: caja.dataset.hasta ?? null,
      texto: campo ? window.__pruebas.norma(campo.querySelector('[data-periodo-texto]')?.textContent ?? '') : null,
      abierto,
      meses: abierto ? { desde: mes('desde'), hasta: mes('hasta') } : null,
    };
  }, dentro).then((r) => {
    if (r.error) throw new Error(`leerFechas: ${r.error}`);
    return conEspaciosComunes(r);
  });

  // Elige la píldora que elige sus días (la de D.periodos con «elige»), si no está elegida, con un toque de verdad en
  // su píldora, y espera el campo
  const conFechas = async (dentro) => {
    const r = await enPagina((d) => {
      const base = document.querySelector(d);
      const caja = base && (base.matches('.periodo') ? base : base.querySelector('.periodo'));
      if (!caja) return { error: `No veo el período dentro de «${d}»` };
      const id = ((window.D && window.D.periodos) || []).find((x) => x.elige)?.id;
      const radio = id && caja.querySelector(`:scope > .pildoras input[type="radio"][value="${id}"]`);
      if (!radio) return { error: `El período de «${d}» no tiene la píldora que elige sus días` };
      return { id, elegida: radio.checked };
    }, dentro);
    if (r.error) throw new Error(`elegirFechas: ${r.error}`);
    if (!r.elegida) await tocar(`${dentro} .pildoras label:has(input[type="radio"][value="${r.id}"])`);
    await hasta((d) => !!document.querySelector(`${d} [data-periodo-abrir]`), [dentro], ESPERA_CONDICION, 'que aparezca el campo de las fechas');
    await asentar();
  };

  // Abre los calendarios tocando el campo, si están cerrados
  const abrirFechas = async (dentro) => {
    if ((await leerFechas(dentro)).abierto) return;
    await tocar(`${dentro} [data-periodo-abrir]`);
    await hasta((d) => {
      const c = document.querySelector(`${d} [data-periodo-abrir]`);
      const pan = document.querySelector(`${d} [data-periodo-calendarios]`);
      return c && pan && c.getAttribute('aria-expanded') === 'true' && !pan.hidden;
    }, [dentro], ESPERA_CONDICION, 'que se abran los dos calendarios');
  };

  // En el calendario «cual» (desde o hasta), va con las flechas al mes del día y toca el día. Si está apagado, lo dice.
  const tocarDia = async (dentro, cual, dia) => {
    if (cual !== 'desde' && cual !== 'hasta') throw new Error(`tocarDia: «${cual}» no es «desde» ni «hasta»`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dia))) throw new Error(`tocarDia: «${dia}» no es AAAA-MM-DD`);
    await abrirFechas(dentro);
    /* Con un solo calendario (celular y tableta, 11-dic-2026), primero toca la píldora de ese día, Desde o Hasta, si no
       es la que se ve */
    const otroLado = await enPagina((d, c) => {
      const base = document.querySelector(d);
      const caja = base && (base.matches('.periodo') ? base : base.querySelector('.periodo'));
      const lados = caja && caja.querySelector('[data-periodo-lados]');
      if (!lados || getComputedStyle(lados).display === 'none') return false;
      return caja.querySelector('[data-periodo-calendarios]').dataset.lado !== c;
    }, dentro, cual);
    if (otroLado) {
      await tocar(`${dentro} [data-periodo-lados] .pildora:has(input[value="${cual}"])`);
      await hasta((d, c) => document.querySelector(`${d} [data-periodo-calendarios]`)?.dataset.lado === c, [dentro, cual], ESPERA_CONDICION, `que se vea el calendario «${cual}»`);
    }
    const cal = `${dentro} [data-calendario="${cual}"]`;
    const meta = dia.slice(0, 7);
    for (let vueltas = 0; ; vueltas++) {
      const mes = await enPagina((s) => document.querySelector(`${s} [data-mes]`)?.dataset.mes ?? null, cal);
      if (mes === meta) break;
      if (!mes) throw new Error(`tocarDia: el calendario «${cual}» no dice su mes (data-mes)`);
      if (vueltas > 36) throw new Error(`tocarDia: no llegué al mes ${meta} en el calendario «${cual}»`);
      const flecha = meta < mes ? '[data-mes-antes]' : '[data-mes-despues]';
      const apagada = await enPagina((s) => !!document.querySelector(s)?.disabled, `${cal} ${flecha}`);
      if (apagada) throw new Error(`tocarDia: en «${cual}», la flecha para ir a ${meta} está apagada (se ve ${mes})`);
      await tocar(`${cal} ${flecha}`);
    }
    const boton = `${cal} button[data-dia="${dia}"]`;
    const estado = await enPagina((s) => {
      const b = document.querySelector(s);
      return b ? (b.disabled ? 'apagado' : 'ok') : 'no está';
    }, boton);
    if (estado !== 'ok') throw new Error(`tocarDia: el día ${dia} del calendario «${cual}» ${estado === 'apagado' ? 'está apagado' : 'no está'}`);
    await tocar(boton);
  };

  // Elige Desde y Hasta como la persona: la píldora, el campo, cada día en su calendario y «Listo»
  const elegirFechas = async (dentro, desde, hastaDia, { cerrar = true } = {}) => {
    await conFechas(dentro);
    await tocarDia(dentro, 'desde', desde);
    await tocarDia(dentro, 'hasta', hastaDia);
    if (cerrar) {
      await tocar(`${dentro} [data-periodo-listo]`);
      await hasta((d) => document.querySelector(`${d} [data-periodo-abrir]`)?.getAttribute('aria-expanded') === 'false', [dentro], ESPERA_CONDICION, 'que se cierren los calendarios');
    }
    await hasta((d, a, b) => {
      const base = document.querySelector(d);
      const caja = base && (base.matches('.periodo') ? base : base.querySelector('.periodo'));
      return caja && caja.dataset.desde === a && caja.dataset.hasta === b && document.body.dataset.listo === 'si';
    }, [dentro, desde, hastaDia], ESPERA_CONDICION, `que el período diga ${desde} a ${hastaDia}`);
  };

  const p = {
    // Abre la maqueta en «ruta» (#vender si no se dice) con los datos que se piden y el reloj fijo, y espera a que dibuje.
    // datos: 'ejemplo' (los de D.ejemplo), 'cero' (como «Empezar de cero») o un objeto de colecciones, que parte de
    // cero y reemplaza las que trae. reglas: { 'llevar-caja': false } agrega esa fila, vigente desde «hoy».
    async abrir(ruta = '#vender', { datos = 'ejemplo', hoy = HOY, reglas } = {}) {
      const hoyMs = typeof hoy === 'number' ? hoy : Date.parse(hoy);
      if (!Number.isFinite(hoyMs)) throw new Error(`p.abrir: «hoy» no es una fecha: ${hoy}`);
      if (datos !== 'ejemplo' && datos !== 'cero' && (typeof datos !== 'object' || datos === null || Array.isArray(datos))) {
        throw new Error("p.abrir: «datos» es 'ejemplo', 'cero' o un objeto de colecciones");
      }
      const hash = !ruta ? '' : ruta.startsWith('#') ? ruta : `#${ruta}`;
      const nuevas = Object.entries(reglas || {});

      // 1. Desde una página vacía del mismo sitio: nada guardado y el reloj fijo
      await irEnBlanco();
      await enPagina(
        (claveHoy, ms) => {
          localStorage.clear();
          sessionStorage.clear();
          localStorage.setItem(claveHoy, String(ms));
        },
        CLAVE_HOY,
        hoyMs,
      );

      // 2. Lo que no son los datos de ejemplo tal cual: los arma la maqueta misma y se ajustan desde la página vacía
      if (datos !== 'ejemplo' || nuevas.length) {
        await irMaqueta('');
        if (datos !== 'ejemplo') {
          await enPagina(() => {
            window.C.empezarDeCero();
          });
          await hasta(
            (clave) => {
              const a = window.__pruebas.almacen(clave);
              return Boolean(a) && Object.entries(a.colecciones).every(([k, v]) => k === 'reglas' || k === 'medios' || !Array.isArray(v) || v.length === 0);
            },
            [CLAVE],
            ESPERA_LISTA,
            '«Empezar de cero» (C.empezarDeCero) deje las colecciones vacías',
          );
        }
        const armado = await hasta(
          (clave) => {
            const a = window.__pruebas.almacen(clave);
            return a ? { clave: a.clave, todo: a.todo, persona: window.C.persona?.() ?? null, muestra: window.C.nuevoId('reglas') } : null;
          },
          [CLAVE],
          ESPERA_LISTA,
          `que la maqueta guarde sus datos en localStorage['${CLAVE}']`,
        );
        // Lo que vuelve de la página es una copia: las colecciones se toman de nuevo de «todo», que es lo que se guarda
        const colecciones = armado.todo.colecciones && typeof armado.todo.colecciones === 'object' ? armado.todo.colecciones : armado.todo;
        if (typeof datos === 'object') Object.assign(colecciones, structuredClone(datos));
        if (nuevas.length) {
          colecciones.reglas ||= [];
          for (const [regla, valor] of nuevas) {
            const id = siguienteId(colecciones.reglas, armado.muestra);
            colecciones.reglas.push({ id, regla, valor, desde: hoyMs, por: armado.persona, estado: 'activo' });
          }
        }
        await irEnBlanco();
        await enPagina(
          (clave, todo) => {
            localStorage.setItem(clave, todo);
          },
          armado.clave,
          JSON.stringify(armado.todo),
        );
      }

      // 3. La ruta pedida, con el tema que eligió la prueba (la maqueta arranca en el suyo)
      await irMaqueta(hash);
      if (vista.tema !== 'claro') await fijarTema(vista.tema);
      if (nuevas.length) {
        const rigen = await enPagina((nombres) => nombres.map((n) => window.C.regla(n)), nuevas.map(([n]) => n));
        nuevas.forEach(([n, v], i) => {
          if (!isDeepStrictEqual(rigen[i], v)) throw new Error(`p.abrir: la regla «${n}» quedó en ${mostrar(rigen[i])}, no en ${mostrar(v)}. Revise C.regla.`);
        });
      }
    },

    // Toca un elemento como un dedo, por su selector CSS o por el texto que muestra (dentro de «dentro», si se dice);
    // falla si no está, no se ve, está desactivado o algo lo tapa.
    tocar,

    // Dos toques seguidos en el mismo punto: el de lo pedido (como tocar) o { x, y } en puntos de la pantalla, si se da
    // como tercer argumento. El segundo cae en lo que quedó debajo del primero.
    dobleToque,

    // Escribe «texto» en un campo (por selector, por su etiqueta o su placeholder), en lugar de lo que tenía.
    escribir,

    // Pulsa una tecla en lo que tiene el foco: 'Enter', 'Escape', 'Tab', 'ArrowDown', 'F2', 'a', 'Shift+Tab'...
    async tecla(nombre) {
      await pulsar(nombre);
      await asentar();
    },

    // Deja una tecla sostenida en lo que tiene el foco: se repite «veces», como la repite el teclado.
    async sostener(nombre, veces = 3) {
      await sostener(nombre, veces);
      await asentar();
    },

    // Comprueba que «texto» se ve en la pantalla (espera hasta 3 s a que aparezca).
    async ver(buscado) {
      const b = String(buscado).replace(/\s+/g, ' ').trim();
      try {
        await hasta((x) => window.__pruebas.textoVisible().includes(x), [b], ESPERA_VER, '');
      } catch (err) {
        if (/se cerró/.test(err.message)) throw err;
        const hay = await enPagina(() => window.__pruebas.textoVisible()).catch(() => '');
        throw new Error(`No veo «${buscado}» en la pantalla. Se ve: «${hay.slice(0, 300)}${hay.length > 300 ? '…' : ''}»`);
      }
      await anotarFechas();
    },

    // Comprueba que «texto» ya no se ve en la pantalla (espera hasta 3 s a que se vaya).
    async noVer(buscado) {
      const b = String(buscado).replace(/\s+/g, ' ').trim();
      try {
        await hasta((x) => !window.__pruebas.textoVisible().includes(x), [b], ESPERA_VER, '');
      } catch (err) {
        if (/se cerró/.test(err.message)) throw err;
        throw new Error(`Todavía se ve «${buscado}» en la pantalla.`);
      }
      await anotarFechas();
    },

    // Devuelve el texto que se ve del primer elemento con ese selector (#app si no se dice), con los espacios juntados,
    // o null si no aparece en 3 s.
    texto,

    // Corre «fn» en la página con esos argumentos (van como JSON) y devuelve lo que devuelve; si lanza, la prueba falla.
    // En el texto que devuelve, el espacio duro (U+00A0) y el angosto (U+202F) vuelven como espacio común: en la pantalla
    // se ven igual, y «S/ 6.30» se compara con lo que se escribe a mano.
    async evaluar(fn, ...args) {
      return conEspaciosComunes(await enPagina(fn, ...args));
    },

    // Devuelve la colección tal como quedó guardada en localStorage, con todas sus filas (también las «eliminado»).
    async coleccion(nombre) {
      const r = await enPagina(
        (clave, n) => {
          const a = window.__pruebas.almacen(clave);
          if (!a) return { error: 'Todavía no hay datos guardados: abra la maqueta con p.abrir' };
          if (!Array.isArray(a.colecciones[n])) return { error: `No existe la colección «${n}»` };
          return { filas: a.colecciones[n] };
        },
        CLAVE,
        nombre,
      );
      if (r.error) throw new Error(`p.coleccion: ${r.error}`);
      return r.filas;
    },

    // Espera hasta 5 s a que «condicion» (una función que corre en la página, con «args») dé algo verdadero, y lo
    // devuelve; con un número, espera esos milisegundos.
    async esperar(condicion, ...args) {
      const r = typeof condicion === 'number' ? await espera(condicion) : await hasta(condicion, args, ESPERA_CONDICION, fuente(condicion).replace(/\s+/g, ' ').slice(0, 160));
      await anotarFechas();
      return r;
    },

    // Pone la pantalla de ese ancho en px: 1280 es una computadora; 375, un celular (táctil, como un teléfono). «alto»,
    // si hace falta otro que el de siempre: un celular bajo, o uno echado.
    async ancho(px, alto) {
      await fijarAncho(px, alto);
      await asentar();
    },

    // Pone el tema 'claro' u 'oscuro', como lo pide el sistema del teléfono o la computadora y en data-tema.
    async tema(tema) {
      await fijarTema(tema);
      await asentar();
    },

    // El período «Fechas» en un solo campo con los dos calendarios (ver leerFechas, más arriba). elegirFechas(dentro,
    // desde, hasta, { cerrar }): elige la píldora, cada día y «Listo». tocarDia(dentro, 'desde'|'hasta', dia): solo
    // toca ese día (abre si hace falta), sin esperar. leerFechas(dentro): { elegido, desde, hasta, texto, abierto, meses }.
    elegirFechas,
    tocarDia,
    leerFechas,

    // Solo con --capturas: guarda la pantalla en computadora (1280) y celular (375), claro y oscuro, en pruebas/capturas/.
    async capturar(nombre) {
      if (!capturas) return;
      mkdirSync(capturas, { recursive: true });
      const antes = { ...vista };
      for (const [pantalla, px] of PANTALLAS) {
        for (const tema of ['claro', 'oscuro']) {
          await fijarAncho(px);
          await fijarTema(tema);
          await asentar();
          await enPagina(() => document.fonts.ready.then(() => true));
          // Las transiciones del cambio de tema y de ancho duran hasta 200 ms
          await espera(300);
          const foto = await pestana.cdp('Page.captureScreenshot', { format: 'png' });
          const archivoFoto = `${nombreDeArchivo(archivo)}-${nombreDeArchivo(nombre)}-${pantalla}-${tema}.png`;
          writeFileSync(path.join(capturas, archivoFoto), Buffer.from(foto.data, 'base64'));
        }
      }
      await fijarAncho(antes.ancho);
      await fijarTema(antes.tema);
      await asentar();
    },

    // Falla si «a» (lo que hay) no es igual a «b» (lo que se espera), comparando por dentro objetos y listas.
    igual(a, b, mensaje) {
      sinPromesa('p.igual', a, b);
      if (isDeepStrictEqual(a, b)) return;
      const [mb, ma] = [mostrar(b), mostrar(a)];
      const invisibles = /[\u00a0\u2000-\u200f\u202f\u205f\u2060\u3000\ufeff]/.test(mb + ma);
      const [vb, va] = invisibles ? [mostrar(conInvisibles(b)), mostrar(conInvisibles(a))] : [mb, ma];
      const pareceIgual = invisibles && mb.replace(INVISIBLES, ' ') === ma.replace(INVISIBLES, ' ');
      const nota = pareceIgual ? '\n  Se ven iguales, pero no lo son: ⟨U+00A0⟩ es un espacio duro y ⟨U+202F⟩, uno angosto.' : '';
      throw new Error(`${mensaje || 'No es lo que se esperaba'}\n  se esperaba: ${vb}\n  y hay:       ${va}${nota}`);
    },

    // Falla con «mensaje» si «cond» no es verdadera.
    cierto(cond, mensaje) {
      sinPromesa('p.cierto', cond);
      if (!cond) throw new Error(mensaje || 'No se cumplió');
    },

    // ---------- Las de la persona B (sus pruebas las usan con «a.»)

    // La página, con lo que las pruebas de B le piden como en Playwright: locator(sel), click(sel) y reload().
    p: { locator: localizador, click: (selector) => tocar(selector), reload: recargar },

    // Cambia de pantalla dentro de la maqueta abierta, sin volver a cargar los datos.
    async ir(ruta) {
      await enPagina((r) => {
        location.hash = r;
      }, ruta);
      await asentar();
    },

    // Escribe «valor» en el campo de ese selector, en lugar de lo que tenía (como p.escribir).
    llenar: (selector, valor) => escribir(selector, valor),

    // Dice si el primer elemento con ese selector se ve; false si no está.
    visible: (selector) => localizador(selector).isVisible(),

    // Las filas de una colección como las da el núcleo, también las eliminadas.
    async datos(col) {
      return enPagina((c) => window.C.lista(c, { todas: true, todos: true }), col);
    },

    // Falla con «mensaje» si «condicion» no es verdadera (como p.cierto).
    afirmar(condicion, mensaje) {
      sinPromesa('a.afirmar', condicion);
      if (!condicion) throw new Error(mensaje || 'No se cumplió');
    },

    // Falla si «texto» no incluye «parte».
    incluye(textoVisto, parte) {
      sinPromesa('a.incluye', textoVisto, parte);
      if (!String(textoVisto ?? '').includes(parte)) throw new Error(`Esperaba ver «${parte}» y no está.`);
    },

    // Falla si «texto» incluye «parte».
    noIncluye(textoVisto, parte) {
      sinPromesa('a.noIncluye', textoVisto, parte);
      if (String(textoVisto ?? '').includes(parte)) throw new Error(`No debía ver «${parte}».`);
    },
  };

  // Cada llamada que devuelve una promesa queda anotada hasta que termina. Si la prueba no la espera y falla, Node la
  // ve como rechazo sin atender y correr.mjs se la carga a esta prueba. Con await (no .then) el error conserva la línea
  // de la prueba que lo pidió.
  const enCurso = new Set();
  const seguir = (nombre, fn) => (...args) => {
    const r = fn(...args);
    if (!r || typeof r.then !== 'function') return r;
    const llamada = { nombre };
    enCurso.add(llamada);
    return (async () => {
      try {
        return await r;
      } finally {
        enCurso.delete(llamada);
      }
    })();
  };
  for (const [k, v] of Object.entries(p)) if (typeof v === 'function') p[k] = seguir(k, v);
  for (const [k, v] of Object.entries(p.p)) if (typeof v === 'function') p.p[k] = seguir(`p.${k}`, v);

  p[AL_TERMINAR] = async () => {
    const fallas = [];
    if (enCurso.size) {
      const nombres = [...new Set([...enCurso].map((l) => `p.${l.nombre}(...)`))].join(', ');
      fallas.push(`Le falta await: ${nombres} seguía corriendo cuando terminó la prueba.`);
      const fin = Date.now() + ESPERA_LISTA;
      while (enCurso.size && Date.now() < fin) await espera(50);
    }
    // Lo que la página dejó para dentro de poco (hasta 2 s) corre antes de cerrar: si trae un error, cuenta
    const fin = Date.now() + 2500;
    while (Date.now() < fin && (await enPagina(() => window.__pruebas?.pendientes?.() ?? 0).catch(() => 0))) await espera(50);
    await anotarFechas();
    return fallas;
  };
  return p;
}

// Revisa cada pantalla registrada, en computadora y en celular, con los datos de ejemplo: la que dice lista: true
// tiene su tabla con encabezados a la vista (EX-29), ninguna usa tarjetas en vez de la tabla y ninguna muestra una
// fecha escrita de otra forma (EX-19). «alcance»: los archivos de los módulos que se revisan (pdv.js...), o null para
// todos. «conocidas»: direcciones que se visitan además de los patrones sin «:» (#reportes/compras, #gastos/nuevo...).
// Las demás (#ventas/:id, #reportes/compras/<categoría>) se toman de los enlaces de las pantallas visitadas, una de
// cada forma. Devuelve [{ ruta, lista, fallas }].
export async function revisarPantallas(p, { alcance, conocidas }) {
  await p.abrir('#vender');
  const registro = await p.evaluar(() => {
    const vistas = window.__pruebas.rutas;
    const delNucleo = typeof window.C.rutas === 'function' ? window.C.rutas() : null;
    if (!delNucleo) return vistas;
    const lista = Array.isArray(delNucleo) ? delNucleo : Object.entries(delNucleo).map(([patron, def]) => ({ patron, ...def }));
    return lista.map((r) => {
      const patron = String(r.patron ?? r.id ?? r.ruta);
      return { patron, lista: Boolean(r.lista), archivo: r.archivo ?? vistas.find((v) => v.patron === patron)?.archivo ?? null };
    });
  });
  if (!registro.length) {
    return [{ ruta: '(todas)', lista: false, fallas: ['EX-29: no se pudo saber qué pantallas son listas. nucleo.js no da C.rutas() y no se vio ningún C.ruta(...).'] }];
  }
  const enAlcance = registro.filter((r) => !alcance || alcance.has(r.archivo));
  const coincide = (patron, ruta) => {
    const a = patron.split('/');
    const b = ruta.split('/');
    return a.length === b.length && a.every((x, i) => x.startsWith(':') || x === b[i]);
  };
  // A qué patrón pertenece una dirección, si a alguno, y si se le pide tabla. Lo que va después de un patrón sin «:»
  // (#gastos/nuevo) es otra pantalla del mismo módulo: no se le pide tabla, pero sí las fechas.
  const dueno = (ruta) => {
    const exacto = enAlcance.find((r) => r.patron === ruta);
    if (exacto) return { patron: exacto.patron, lista: exacto.lista };
    const conParametro = enAlcance.find((r) => r.patron.includes(':') && coincide(r.patron, ruta));
    if (conParametro) return { patron: conParametro.patron, lista: conParametro.lista };
    const debajo = enAlcance.find((r) => !r.patron.includes(':') && ruta.startsWith(`${r.patron}/`));
    return debajo ? { patron: debajo.patron, lista: false } : null;
  };
  // Una dirección de cada forma: el patrón, cuántas partes tiene y si la última es un id (lleva cifras)
  const forma = (ruta, patron) => `${patron}|${ruta.split('/').length}|${/\d/.test(ruta.split('/').at(-1)) ? 'id' : 'texto'}`;
  const visitas = new Map();
  const formas = new Set();
  const agregar = (ruta, nueva) => {
    const d = dueno(ruta);
    if (!d || visitas.has(ruta)) return;
    const f = forma(ruta, d.patron);
    if (nueva && formas.has(f)) return;
    formas.add(f);
    visitas.set(ruta, d.lista);
  };
  for (const r of enAlcance) if (!r.patron.includes(':')) agregar(r.patron, false);
  for (const c of conocidas) agregar(c, false);

  const resultado = new Map();
  for (const [pantalla, px] of PANTALLAS) {
    await p.ancho(px);
    // Con el ancho nuevo se vuelve a cargar: una pantalla que elige su forma al dibujar se dibuja otra vez
    await p.p.reload();
    const orden = [...visitas.keys()];
    for (let i = 0; i < orden.length; i++) {
      const ruta = orden[i];
      await p.ir(ruta);
      const r = await p.evaluar(() => ({ lista: window.__pruebas.revisarLista(), tarjetas: window.__pruebas.conTarjetas(), fechas: window.__pruebas.fechasMal(), enlaces: window.__pruebas.enlaces() }));
      if (!resultado.has(ruta)) resultado.set(ruta, { ruta, lista: visitas.get(ruta), fallas: [] });
      const fallas = resultado.get(ruta).fallas;
      if (visitas.get(ruta) && r.lista === 'sin-tabla') fallas.push(`EX-29: ${ruta} en ${pantalla} es una lista (lista: true) y no muestra su tabla con encabezados (<table> con <thead><th>). Dibújela con C.tabla.`);
      if (visitas.get(ruta) && r.lista === 'vacio-con-registros') fallas.push(`EX-29: ${ruta} en ${pantalla} muestra el aviso de vacío, pero tiene registros fuera de una tabla. Dibújelos con C.tabla.`);
      if (r.tarjetas) fallas.push(`EX-29: ${ruta} en ${pantalla} usa tarjetas (.lista-cel). En el celular va la misma tabla, con la primera columna fija.`);
      for (const f of r.fechas) fallas.push(`EX-19: ${ruta} en ${pantalla} muestra la fecha «${f}». Toda fecha dice «Hoy», «Ayer» o 08/12/2026, con C.fecha.`);
      // Las direcciones nuevas se buscan en computadora; el celular revisa las mismas
      if (pantalla === PANTALLAS[0][0]) {
        for (const e of r.enlaces) {
          const antes = visitas.size;
          agregar(e, true);
          if (visitas.size > antes) orden.push(e);
        }
      }
    }
  }
  await p.ancho(PANTALLAS[0][1]);
  // Una pantalla con «:» a la que no llevó ninguna de las revisadas no se pudo revisar: no pasa callada
  for (const r of enAlcance.filter((x) => x.patron.includes(':'))) {
    if ([...visitas.keys()].some((v) => coincide(r.patron, v))) continue;
    resultado.set(r.patron, {
      ruta: r.patron,
      lista: r.lista,
      fallas: [`No se pudo revisar ${r.patron}: ninguna pantalla revisada lleva a ella. Agregue una dirección de ejemplo a PANTALLAS_DE_LA_MAQUETA, en correr.mjs.`],
    });
  }
  return [...resultado.values()];
}
