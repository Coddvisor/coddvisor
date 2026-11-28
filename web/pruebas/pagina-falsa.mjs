// Una página falsa para correr en Node los programas de las herramientas gratis (public/herramientas/),
// tal como los recibe el navegador, sin navegador.
//
// Simula solo lo que esos programas usan: buscar un elemento por su selector, leer y escribir texto,
// ocultar, apagar, marcar, escuchar eventos, el reloj y el portapapeles. Cada selector es un elemento
// propio: «[data-r="igv"]» siempre devuelve el mismo, y en él queda lo que el programa escribió.
// Un botón de un toque elegido se pide con `elegidos` («input[name="tasa"]:checked»).
//
// Lo que no simula: el diseño de la página. Para saber si un elemento que el programa escribe existe
// de verdad en la página, `pedidos` guarda cada selector que pidió, y quien prueba lo busca en el
// archivo .astro (ver faltanEnLaPagina).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const HERRAMIENTAS = new URL('../public/herramientas/', import.meta.url);
// Números entre 0 y 1 que parecen al azar y salen siempre en el mismo orden.
const serie = () => { let x = 1; return () => (x = (x * 9301 + 49297) % 233280) / 233280; };
const PAGINAS = new URL('../src/pages/herramientas/', import.meta.url);

/** Corre un programa de public/herramientas/ tal cual lo recibe el navegador, sin página, y devuelve
    su window: ahí deja sus cuentas (window.CoddvisorIgv, window.CoddvisorLaboral...). `ventana` es lo
    que la página le deja antes (CODDVISOR_MINIMAS...). */
export function cargar(archivo, ventana = {}) {
  vm.runInNewContext(readFileSync(new URL(archivo, HERRAMIENTAS), 'utf8'), { window: ventana }, { filename: archivo });
  return ventana;
}

/**
 * Carga una herramienta en una página falsa y la deja lista, ya calculada con lo que trae la página.
 * - archivos: los programas en el orden de la página, de public/herramientas/ («laboral.js», «cts.js»),
 *   o la URL de otro archivo.
 * - formulario: el id del formulario («cts»).
 * - campos: el valor de cada campo por su nombre: texto, o true/false para una casilla.
 * - elegidos: el botón de un toque elegido en cada grupo («regimen: 'pequena'»).
 * - ventana: lo que la página deja en window antes de los programas (CODDVISOR_MINIMAS, ...).
 * - animar: si el número grande cuenta hasta su valor. Sin animar (por defecto) se escribe de una vez,
 *   como para quien pide menos movimiento.
 * - hoy: la fecha y hora del reloj de la persona, como texto ISO. Sin ella, el reloj de la prueba.
 * - ocultos: los selectores que la página trae ocultos («hidden»), como un aviso que sale solo a veces.
 * - azar: la función que hace de Math.random. Sin ella, una serie fija que varía como el azar.
 * - listas: los elementos de un selector que el programa recorre con querySelectorAll, cada uno con su
 *   valor: { '[data-valor]': ['20000', '10000'] } da los elementos [data-valor="20000"] y
 *   [data-valor="10000"], con ese atributo.
 */
export function paginaFalsa({ archivos, formulario, campos = {}, elegidos = {}, ventana = {}, animar = false, hoy, ocultos = [], azar, listas = {} } = {}) {
  const elementos = new Map();
  const pedidos = new Set();
  let ahora = 0;
  let cuadros = [];
  let portapapeles = null;

  function crear(clave) {
    let valor = '';
    const el = {
      // Como en el navegador, lo que se pone en un campo queda como texto: 3 es «3» y null es «».
      get value() { return valor; },
      set value(v) { valor = v == null ? '' : String(v); },
      clave, textContent: '', innerHTML: '', hidden: false, disabled: false, checked: false,
      placeholder: '', style: {}, atributos: {}, oyentes: {}, clases: new Set(), offsetWidth: 50, offsetLeft: 4,
      classList: {
        toggle(c, si) { if (si === undefined ? !el.clases.has(c) : si) el.clases.add(c); else el.clases.delete(c); },
        contains: (c) => el.clases.has(c), add: (c) => el.clases.add(c), remove: (c) => el.clases.delete(c),
      },
      setAttribute(a, v) { el.atributos[a] = String(v); },
      getAttribute(a) { return a in el.atributos ? el.atributos[a] : null; },
      addEventListener(tipo, f) { (el.oyentes[tipo] ||= []).push(f); },
      querySelector: (s) => elemento(clave + ' ' + s),
      querySelectorAll: (s) => [elemento(clave + ' ' + s)],
      // Un elemento falso no está dentro de otro: closest no encuentra nada.
      closest: () => null,
      focus() {},
    };
    return el;
  }
  function elemento(clave) {
    if (!elementos.has(clave)) elementos.set(clave, crear(clave));
    return elementos.get(clave);
  }
  // Un selector de la página: el botón elegido de un grupo, o el elemento con ese selector.
  function buscar(s) {
    pedidos.add(s);
    const grupo = s.match(/^input\[name="([^"]+)"\]:checked$/);
    if (grupo) return elegidos[grupo[1]] == null ? null : { value: elegidos[grupo[1]] };
    return elemento(s);
  }

  for (const s of ocultos) elemento(s).hidden = true;
  const enLista = {};
  for (const [s, valores] of Object.entries(listas)) {
    const atributo = s.slice(1, -1);
    enLista[s] = valores.map((v) => { const el = elemento(`[${atributo}="${v}"]`); el.atributos[atributo] = String(v); return el; });
  }
  const form = elemento('#' + formulario);
  form.querySelector = buscar;
  form.querySelectorAll = (s) => { pedidos.add(s); return enLista[s] || [buscar(s)]; };
  const campo = (nombre) => {
    const el = elemento('campo ' + nombre);
    if (!('puesto' in el)) {
      el.puesto = true;
      const v = campos[nombre];
      if (typeof v === 'boolean') el.checked = v; else if (v != null) el.value = String(v);
    }
    return el;
  };
  form.elements = new Proxy({}, { get: (_, nombre) => (typeof nombre === 'string' ? campo(nombre) : undefined) });

  const document = {
    getElementById: (id) => (id === formulario ? form : null),
    querySelector: buscar,
    querySelectorAll: () => [],
  };
  const window = { ...ventana, matchMedia: () => ({ matches: !animar }), addEventListener() {}, confirm: () => true, alert() {} };
  const RelojBase = Date;
  class Reloj extends RelojBase {
    constructor(...a) { if (a.length || !hoy) super(...a); else super(hoy); }
    static now() { return hoy ? new RelojBase(hoy).getTime() : RelojBase.now(); }
  }
  const contexto = vm.createContext({
    window, document, Date: Reloj, CSS: { escape: (s) => s },
    // El azar sale de una serie fija: varía como en el navegador, pero dos corridas pintan igual.
    Math: Object.assign(Object.create(Math), { random: azar || serie() }),
    navigator: { clipboard: { writeText: (t) => { portapapeles = t; return Promise.resolve(); } } },
    performance: { now: () => ahora },
    requestAnimationFrame: (f) => { cuadros.push(f); },
    setTimeout: () => 0,
    console,
  });
  for (const a of archivos) {
    const ruta = a instanceof URL ? a : new URL(a, HERRAMIENTAS);
    vm.runInContext(readFileSync(ruta, 'utf8'), contexto, { filename: String(ruta) });
  }

  const disparar = (tipo) => (form.oyentes[tipo] || []).forEach((f) => f({ target: form }));
  return {
    window, form, pedidos, elementos,
    /** El elemento de un selector, con lo que el programa dejó escrito en él. */
    de: (s) => elemento(s),
    /** El texto de un resultado: el de [data-r="clave"]. */
    r: (clave) => elemento(`[data-r="${clave}"]`).textContent,
    /** Cambia campos (texto, o true/false en una casilla) y avisa como lo haría el navegador. */
    escribir(cambios) {
      for (const [nombre, v] of Object.entries(cambios)) {
        const el = campo(nombre);
        if (typeof v === 'boolean') el.checked = v; else el.value = String(v);
        (el.oyentes.input || []).forEach((f) => f({ target: el }));
      }
      disparar('input');
    },
    /** Elige botones de un toque y avisa del cambio. */
    elegir(cambios) { Object.assign(elegidos, cambios); disparar('change'); },
    /** Deja pasar el tiempo de las animaciones, cuadro a cuadro. */
    avanzar(ms) {
      const fin = ahora + ms;
      while (ahora < fin) { ahora += 16; const lista = cuadros; cuadros = []; lista.forEach((f) => f(ahora)); }
    },
    /** Toca un botón y devuelve lo que quedó en el portapapeles. */
    async copiar() {
      (elemento('[data-copiar]').oyentes.click || []).forEach((f) => f({}));
      await Promise.resolve();
      return portapapeles;
    },
  };
}

/** Los selectores [data-…] que pidió el programa y que no aparecen en su página .astro. Un atributo con
    su valor cuenta si está escrito tal cual («data-r="igv"») o si la página lo arma («data-sub={b.c}»). */
export function faltanEnLaPagina(pedidos, pagina) {
  const html = readFileSync(new URL(pagina, PAGINAS), 'utf8');
  return [...pedidos].filter((s) => /^\[data-/.test(s)).filter((s) => {
    const m = s.match(/^\[(data-[\w-]+)(?:="([^"]*)")?\]$/);
    if (!m) return false;
    if (m[2] === undefined || html.includes(`${m[1]}={`)) return !new RegExp(`\\s${m[1]}[\\s>=]`).test(html);
    return !html.includes(`${m[1]}="${m[2]}"`);
  });
}
