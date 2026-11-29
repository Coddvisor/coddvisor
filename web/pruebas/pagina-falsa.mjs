// Una página falsa para correr en Node los programas de las herramientas gratis (public/herramientas/),
// tal como los recibe el navegador, sin navegador.
//
// Simula solo lo que esos programas usan: buscar un elemento por su selector, leer y escribir texto,
// ocultar, apagar, marcar, escuchar eventos, guardar en el navegador (localStorage), el reloj y el
// portapapeles. Cada selector es un elemento propio: «[data-r="igv"]» siempre devuelve el mismo, y en
// él queda lo que el programa escribió. Un botón de un toque elegido se pide con `elegidos`
// («input[name="tasa"]:checked»). Los eventos salen como en el navegador: al tocar un botón de un toque
// o una casilla, «input» y después «change»; al escribir, solo «input».
//
// Lo que no simula: el diseño de la página. Un elemento falso no está dentro de otro (closest no
// encuentra nada) y no tiene padre. Para saber si lo que el programa busca existe de verdad en la
// página, `pedidos` guarda cada selector y cada campo que pidió, y faltanEnLaPagina los busca en el
// archivo .astro.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const HERRAMIENTAS = new URL('../public/herramientas/', import.meta.url);
const PAGINAS = new URL('../src/pages/herramientas/', import.meta.url);
// Números entre 0 y 1 que parecen al azar y salen siempre en el mismo orden.
const serie = () => { let x = 1; return () => (x = (x * 9301 + 49297) % 233280) / 233280; };

/** Corre programas de public/herramientas/ tal cual los recibe el navegador, sin página, y devuelve
    su window: ahí dejan sus cuentas (window.CoddvisorIgv, window.CoddvisorLaboral...). `archivos` es
    uno o la lista en el orden de la página: «['montos.js', 'igv-cuenta.js']». `ventana` es lo que la
    página les deja antes (CODDVISOR_MINIMAS...). */
export function cargar(archivos, ventana = {}) {
  const contexto = vm.createContext({ window: ventana });
  for (const archivo of [].concat(archivos)) {
    vm.runInContext(readFileSync(new URL(archivo, HERRAMIENTAS), 'utf8'), contexto, { filename: archivo });
  }
  return ventana;
}

/** Lo que el navegador guarda para una página (localStorage), sobre un objeto: el mismo objeto en dos
    páginas falsas es abrir la página otra vez. */
export function guardadoFalso(datos = {}) {
  return {
    datos,
    getItem: (k) => (Object.prototype.hasOwnProperty.call(datos, k) ? datos[k] : null),
    setItem: (k, v) => { datos[k] = String(v); },
    removeItem: (k) => { delete datos[k]; },
  };
}

/**
 * Carga una herramienta en una página falsa y la deja lista, ya calculada con lo que trae la página.
 * - archivos: los programas en el orden de la página, de public/herramientas/ («laboral.js», «cts.js»),
 *   o la URL de otro archivo.
 * - formulario: el id del formulario («cts»).
 * - campos: el valor de cada campo por su nombre: texto, o true/false para una casilla.
 * - elegidos: el botón de un toque elegido en cada grupo («regimen: 'pequena'»).
 * - ventana: lo que la página deja en window antes de los programas (CODDVISOR_MINIMAS, CODDVISOR_PERIODO...).
 * - animar: si el número grande cuenta hasta su valor. Sin animar (por defecto) se escribe de una vez,
 *   como para quien pide menos movimiento.
 * - hoy: la fecha y hora del reloj de la persona, como texto ISO. Sin ella, el reloj de la prueba.
 * - ocultos: los selectores que la página trae ocultos («hidden»), como un aviso que sale solo a veces.
 * - azar: la función que hace de Math.random. Sin ella, una serie fija que varía como el azar.
 * - listas: los elementos de un selector que el programa recorre con querySelectorAll, cada uno con su
 *   valor: { '[data-valor]': ['20000', '10000'] } da los elementos [data-valor="20000"] y
 *   [data-valor="10000"], con ese atributo. Si además son campos del formulario, su nombre:
 *   { '[data-valor]': { valores: [...], nombre: (v) => 'd' + v } }.
 *   Los campos del formulario, para recorrerlo (form.elements[0], length), son los de `campos` y los
 *   de las listas con nombre.
 * - ids: los ids de la página, además del formulario, que el programa busca con getElementById.
 * - guardado: lo que el navegador ya tenía guardado (guardadoFalso). Sin él, nada.
 */
export function paginaFalsa({ archivos, formulario, campos = {}, elegidos = {}, ventana = {}, animar = false, hoy,
  ocultos = [], azar, listas = {}, ids = [], guardado = guardadoFalso() } = {}) {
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
      querySelector: (s) => { pedidos.add(clave + ' ' + s); return elemento(clave + ' ' + s); },
      querySelectorAll: (s) => { pedidos.add(clave + ' ' + s); return [elemento(clave + ' ' + s)]; },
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
  const enLista = {}, porNombre = {};
  for (const [s, def] of Object.entries(listas)) {
    const { valores, nombre } = Array.isArray(def) ? { valores: def } : def;
    const atributo = s.slice(1, -1);
    enLista[s] = valores.map((v) => {
      const el = elemento(`[${atributo}="${v}"]`);
      el.atributos[atributo] = String(v);
      if (nombre) { el.name = nombre(v); porNombre[el.name] = el; }
      return el;
    });
  }
  const form = elemento('#' + formulario);
  form.querySelector = buscar;
  form.querySelectorAll = (s) => { pedidos.add(s); return enLista[s] || [buscar(s)]; };
  const campo = (nombre) => {
    if (porNombre[nombre]) return porNombre[nombre];
    const el = elemento('campo ' + nombre);
    if (!('puesto' in el)) {
      el.puesto = true;
      el.name = nombre;
      const v = campos[nombre];
      if (typeof v === 'boolean') el.checked = v; else if (v != null) el.value = String(v);
    }
    return el;
  };
  // Los campos por su nombre, y en orden para recorrerlos: los de `campos` y los de las listas.
  const nombres = Object.keys(campos).concat(Object.keys(porNombre));
  form.elements = new Proxy({}, {
    get: (_, k) => {
      if (typeof k !== 'string') return undefined;
      if (k === 'length') return nombres.length;
      if (/^\d+$/.test(k)) return nombres[k] === undefined ? undefined : campo(nombres[k]);
      pedidos.add('name=' + k);
      return campo(k);
    },
    // forEach y some recorren solo las posiciones que existen.
    has: (_, k) => typeof k === 'string' && (/^\d+$/.test(k) ? Number(k) < nombres.length : nombres.includes(k)),
  });
  // Borrar el formulario: cada campo vuelve a quedar vacío y cada casilla, sin marcar.
  form.reset = () => nombres.forEach((n) => { const el = campo(n); el.value = ''; el.checked = false; });
  const oyentesDoc = {};

  const document = {
    getElementById: (id) => {
      if (id === formulario) { pedidos.add('#' + id); return form; }
      if (ids.includes(id)) { pedidos.add('#' + id); return elemento('#' + id); }
      return null;
    },
    querySelector: buscar,
    querySelectorAll: (s) => [buscar(s)],
    addEventListener: (tipo, f) => { (oyentesDoc[tipo] ||= []).push(f); },
  };
  const window = {
    ...ventana, localStorage: guardado,
    matchMedia: () => ({ matches: !animar }), addEventListener() {}, confirm: () => true, alert() {},
  };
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

  const disparar = (tipo, target = form) => (form.oyentes[tipo] || []).forEach((f) => f({ target }));
  return {
    window, form, pedidos, elementos, guardado,
    /** El elemento de un selector, con lo que el programa dejó escrito en él. */
    de: (s) => elemento(s),
    /** El texto de un resultado: el de [data-r="clave"]. */
    r: (clave) => elemento(`[data-r="${clave}"]`).textContent,
    /** Cambia campos (texto, o true/false en una casilla) y avisa como lo haría el navegador: «input»,
        y además «change» si se marcó o desmarcó una casilla. */
    escribir(cambios) {
      let casilla = false;
      for (const [nombre, v] of Object.entries(cambios)) {
        const el = campo(nombre);
        if (typeof v === 'boolean') { el.checked = v; casilla = true; } else el.value = String(v);
        (el.oyentes.input || []).forEach((f) => f({ target: el }));
      }
      disparar('input');
      if (casilla) disparar('change');
    },
    /** Elige botones de un toque y avisa como el navegador: «input» y después «change». */
    elegir(cambios) { Object.assign(elegidos, cambios); disparar('input'); disparar('change'); },
    /** Un evento sobre el formulario con su propio objetivo, para lo que necesita saber dónde se tocó. */
    evento(tipo, target) { disparar(tipo, target); },
    /** Un evento de la página entera, como «guia:paso», con su dato. */
    eventoDePagina(tipo, detail) { (oyentesDoc[tipo] || []).forEach((f) => f({ detail })); },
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

/**
 * Lo que pidió el programa y no está en su página .astro. Revisa:
 * - los atributos «[data-x]» y «[data-x="valor"]»;
 * - los campos por su nombre (form.elements.sueldo, «input[name="tasa"]») y los ids («#ig-especial»);
 * - las clases («.costo-res»);
 * - un elemento dentro de otro, cuando el de afuera es un [data-…]: «[data-fila="gana"] b» pide un <b>
 *   dentro de ese elemento, y «[data-nuevo] [data-n="nombre"]», que los dos existan.
 * Lo que la página arma con una expresión («data-sub={b.c}», «name={`d${c}`}») no está escrito tal cual:
 * `armados` dice qué valores salen de ahí ({ 'data-sub': ['20000', ...] }). Los selectores más
 * compuestos no se revisan.
 */
export function faltanEnLaPagina(pedidos, pagina, armados = {}) {
  const html = readFileSync(new URL(pagina, PAGINAS), 'utf8');
  const existe = (atributo, valor) => {
    if (valor === undefined) return new RegExp(`\\s${atributo}[\\s>=/]`).test(html);
    if (html.includes(`${atributo}="${valor}"`)) return true;
    return (armados[atributo] || []).includes(valor) && html.includes(`${atributo}={`);
  };
  const clase = (c) => new RegExp(`class="(?:[^"]*\\s)?${c.replace(/[-]/g, '\\-')}(?:\\s[^"]*)?"`).test(html);
  // El hijo tiene que estar entre la etiqueta que abre el elemento de afuera y la primera que la cierra.
  const dentro = (atributo, valor, hijo) => {
    const attr = (valor === undefined ? atributo : `${atributo}="${valor}"`).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = new RegExp(`<(\\w+)\\b[^>]*\\s${attr}(?=[\\s>/])[^>]*>`).exec(html);
    if (!m) return false;
    const resto = html.slice(m.index + m[0].length);
    const cierra = resto.indexOf(`</${m[1]}>`);
    return new RegExp(`<${hijo}[\\s>]`).test(cierra < 0 ? resto : resto.slice(0, cierra));
  };
  const SIMPLE = /^\[(data-[\w-]+)(?:="([^"]*)")?\]$/;
  return [...pedidos].filter((s) => {
    let m;
    if ((m = s.match(SIMPLE))) return !existe(m[1], m[2]);
    if ((m = s.match(/^name=(.+)$/)) || (m = s.match(/^input\[name="([^"]+)"\](?::checked)?$/))) return !existe('name', m[1]);
    if ((m = s.match(/^#([\w-]+)$/))) return !existe('id', m[1]);
    if ((m = s.match(/^\.([\w-]+)$/))) return !clase(m[1]);
    if ((m = s.match(/^\[(data-[\w-]+)(?:="([^"]*)")?\] ([a-z]+)$/))) return !existe(m[1], m[2]) || !dentro(m[1], m[2], m[3]);
    if ((m = s.match(/^\[(data-[\w-]+)(?:="([^"]*)")?\] \[(data-[\w-]+)(?:="([^"]*)")?\]$/))) return !existe(m[1], m[2]) || !existe(m[3], m[4]);
    return false;
  });
}
