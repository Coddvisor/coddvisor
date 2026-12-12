// Coddvisor, maqueta del Básico sin RUC: corre las pruebas en Chrome sin ventana, por CDP con el WebSocket de Node,
// sin instalar nada. Archivo común (PLAN.md, «Las pruebas»). Desde la raíz del repositorio, con sus puertos:
//   SERVIDOR=8144 PUERTO=9444 node prototipos/basico/pruebas/correr.mjs [nombres...] [--capturas]
//
// Sin nombres corre todos los pruebas/*.prueba.js; «caja» corre pruebas/caja.prueba.js. Con --capturas, p.capturar()
// guarda la pantalla de la prueba y, al final, se saca cada pantalla de la maqueta; todo en computadora y en celular,
// claro y oscuro, en pruebas/capturas/. Sale con 1 si algo falla: una aserción, un error o una excepción en la consola
// de la página, una promesa rechazada sin atender, un archivo de la maqueta que no carga (404) o un nombre de prueba
// que no empieza con su requerimiento («RF-XXX-00:», «RNF-XXX-00:»), «Propuesta:» o «Base:».
//
// Cada prueba es { nombre: 'RF-CAJ-02: ...', async prueba(p) {...} }, o como las escribió la persona B:
// { req: 'RF-CAJ-02', nombre: '...', celular?, async correr(a) {...} }. Corre en una pestaña nueva, con el almacén del
// sitio vacío, y la pestaña se cierra al terminar: una prueba no contagia a la siguiente. Lo que recibe está en ayudas.js.
import { execFileSync, spawn } from 'node:child_process';
import { createReadStream, existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { AL_TERMINAR, crearAyudas, PANTALLAS, revisarPantallas } from './ayudas.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const MAQUETA = path.dirname(AQUI);
const RAIZ = path.resolve(MAQUETA, '..', '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const REQUERIMIENTOS = path.join(RAIZ, 'arquitectura', 'requerimientos');
const CAPTURAS = path.join(AQUI, 'capturas');
// Las pantallas que --capturas saca al final, además de las que pide cada prueba con p.capturar()
const PANTALLAS_DE_LA_MAQUETA = [
  '#vender',
  '#ventas',
  '#reportes/ventas',
  '#reportes/compras',
  '#reportes/mas-vendido',
  '#caja',
  '#gastos',
  '#gastos/nuevo',
  '#productos',
  '#productos/nuevo',
  '#ajustes',
];
// Una página vacía del mismo sitio: desde ella se deja localStorage como lo pide la prueba antes de abrir la maqueta
const EN_BLANCO = '/__pruebas/en-blanco';
const LIMITE_PRUEBA = 60_000;
// La computadora de las pruebas está en Tokio a propósito: la maqueta debe contar los días en la zona del país (con
// Intl), nunca en la de la computadora. Con la computadora en Lima ese error no se vería.
const ZONA_DE_LA_COMPUTADORA = 'Asia/Tokyo';
const NOMBRE_VALIDO = /^(?:(RN?F-[A-Z]{3}-\d{2})|Propuesta|Base): [\p{L}\p{N}«"(¿¡]/u;

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

function salirAntes(texto) {
  console.error(texto);
  process.exit(1);
}

// ---------- Lo que se pide
const argumentos = process.argv.slice(2);
const CON_CAPTURAS = argumentos.includes('--capturas');
const banderasMalas = argumentos.filter((a) => a.startsWith('-') && a !== '--capturas');
if (banderasMalas.length) salirAntes(`No conozco ${banderasMalas.join(', ')}. La única bandera es --capturas.`);
const SERVIDOR = Number(process.env.SERVIDOR);
const PUERTO = Number(process.env.PUERTO);
if (!Number.isInteger(SERVIDOR) || !Number.isInteger(PUERTO) || SERVIDOR <= 0 || PUERTO <= 0 || SERVIDOR === PUERTO) {
  salirAntes(
    'Diga sus dos puertos, distintos: SERVIDOR=8144 PUERTO=9444 node prototipos/basico/pruebas/correr.mjs\n' +
      'Cada persona y cada ayudante tiene los suyos (PLAN.md, «Con ayudantes en paralelo»): dos corridas con el mismo puerto se pisan.',
  );
}
const ORIGEN = `http://127.0.0.1:${SERVIDOR}`;
const BASE = `${ORIGEN}/${path.relative(RAIZ, MAQUETA).split(path.sep).join('/')}/`;
// El perfil de Chrome de cada puerto vive junto a este archivo (el repositorio lo ignora) y se borra al terminar,
// también si la corrida se cae o la interrumpen: sin borrarlos, las tandas del ERP llenaron el disco (8-dic-2026).
const PERFIL = path.join(AQUI, `chrome-perfil-${PUERTO}`);

const disponibles = readdirSync(AQUI)
  .filter((a) => a.endsWith('.prueba.js'))
  .sort();
const pedidos = argumentos.filter((a) => !a.startsWith('-')).map((a) => `${path.basename(a).replace(/\.prueba\.js$/, '')}.prueba.js`);
const elegidos = pedidos.length ? [...new Set(pedidos)] : disponibles;
const noEstan = elegidos.filter((a) => !disponibles.includes(a));
if (noEstan.length) {
  salirAntes(`No existe ${noEstan.map((a) => `pruebas/${a}`).join(', ')}. Hay: ${disponibles.join(', ') || 'ninguna'}.`);
}
if (!elegidos.length) salirAntes('No hay pruebas que correr: falta pruebas/*.prueba.js.');

// ---------- Los nombres: el requerimiento tiene que existir en arquitectura/requerimientos/
const leidos = new Map();
function revisarNombre(nombre) {
  if (typeof nombre !== 'string' || !NOMBRE_VALIDO.test(nombre)) {
    return 'El nombre debe empezar con el código de su requerimiento («RF-XXX-00: » o «RNF-XXX-00: »), con «Propuesta: » o con «Base: ».';
  }
  const codigo = nombre.match(NOMBRE_VALIDO)[1];
  if (!codigo) return null;
  const archivo = path.join(REQUERIMIENTOS, `${codigo.slice(0, -3)}.md`);
  // Lo que está dentro de un comentario <!-- --> no cuenta como encabezado
  if (!leidos.has(archivo)) leidos.set(archivo, existsSync(archivo) ? readFileSync(archivo, 'utf8').replace(/<!--[\s\S]*?-->/g, '') : null);
  const texto = leidos.get(archivo);
  if (texto === null) return `No existe ${path.relative(RAIZ, archivo)}: revise el código ${codigo}.`;
  if (!new RegExp(`^## ${codigo}\\b`, 'm').test(texto)) {
    return `${codigo} no está en ${path.relative(RAIZ, archivo)}. Si no sale de un requerimiento, nómbrela «Propuesta: ».`;
  }
  return null;
}

// ---------- Se cargan los archivos antes de abrir nada: un archivo roto ya es una falla
const archivos = [];
for (const archivo of elegidos) {
  const entrada = { archivo, pruebas: [], falla: null };
  try {
    const modulo = await import(pathToFileURL(path.join(AQUI, archivo)).href);
    const lista = modulo.default;
    if (!Array.isArray(lista)) throw new Error('Debe exportar «export default [{ nombre, async prueba(p) {...} }, ...]».');
    if (!lista.length) throw new Error('No trae ninguna prueba.');
    lista.forEach((t, i) => {
      // La forma de la persona B: el código va aparte, en «req»
      const nombre = t?.req != null ? `${t.req}: ${t?.nombre ?? ''}` : t?.nombre;
      const fn = t?.prueba ?? t?.correr;
      entrada.pruebas.push({
        nombre: typeof nombre === 'string' ? nombre : `(prueba ${i + 1} sin nombre)`,
        fn,
        celular: Boolean(t?.celular),
        problema: revisarNombre(nombre),
        sinFuncion: typeof fn !== 'function',
      });
    });
  } catch (err) {
    entrada.falla = `No se pudo cargar: ${err.message}`;
  }
  archivos.push(entrada);
}

// ---------- Cierre: Chrome, su perfil y el servidor, una sola vez, termine como termine la corrida
let chrome = null;
let servidor = null;
const pestanas = new Set();
let actual = null; // la prueba que corre: recibe los errores de Node que nadie atrapó
let cerrando = null;
const vaciar = (flujo) => new Promise((r) => (flujo.writableLength ? flujo.write('', () => r()) : r()));
let codigoDeSalida = 0;
const cerrar = (codigo) => {
  codigoDeSalida = Math.max(codigoDeSalida, codigo);
  return cerrando || (cerrando = cerrarUnaVez());
};
const cerrarUnaVez = async () => {
  for (const p of pestanas) {
    try {
      p.ws.close();
    } catch {
      /* ya estaba cerrada */
    }
  }
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
    const salio = new Promise((r) => chrome.once('exit', r));
    chrome.kill();
    if (!(await Promise.race([salio.then(() => true), espera(5000).then(() => false)]))) {
      chrome.kill('SIGKILL');
      await Promise.race([salio, espera(2000)]);
    }
  }
  // Chrome puede escribir un último archivo mientras se borra: se reintenta
  for (let i = 0; i < 3 && existsSync(PERFIL); i++) {
    try {
      rmSync(PERFIL, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch (err) {
      if (i === 2) console.error('No se pudo borrar el perfil de Chrome:', PERFIL, err.message);
    }
    if (existsSync(PERFIL)) await espera(500);
  }
  if (servidor) {
    servidor.closeAllConnections();
    servidor.close();
  }
  await Promise.all([vaciar(process.stdout), vaciar(process.stderr)]);
  process.exit(codigoDeSalida);
};
process.on('uncaughtException', (err) => {
  console.error(err);
  cerrar(1);
});
process.on('unhandledRejection', (err) => {
  if (actual) actual.fallas.push(`Promesa rechazada sin atender en la prueba: ${err?.message || err}. Revise que cada llamada a p lleve await.`);
  else {
    console.error(err);
    cerrar(1);
  }
});
for (const [senal, codigo] of [
  ['SIGINT', 130],
  ['SIGTERM', 143],
  ['SIGHUP', 129],
]) {
  process.on(senal, () => cerrar(codigo));
}

// ---------- El servidor estático: la raíz del repositorio, para que cargue ../../paquetes/tokens/...
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};
function servir(pedido, respuesta) {
  const url = new URL(pedido.url, ORIGEN);
  const sinCache = { 'cache-control': 'no-store' };
  if (url.pathname === EN_BLANCO) {
    respuesta.writeHead(200, { ...sinCache, 'content-type': TIPOS['.html'] });
    respuesta.end('<!doctype html><meta charset="utf-8"><title>Preparando la prueba</title>');
    return;
  }
  let ruta;
  try {
    ruta = path.join(RAIZ, decodeURIComponent(url.pathname));
  } catch {
    respuesta.writeHead(400, sinCache).end();
    return;
  }
  if (ruta !== RAIZ && !ruta.startsWith(RAIZ + path.sep)) {
    respuesta.writeHead(403, sinCache).end();
    return;
  }
  let datos = statSync(ruta, { throwIfNoEntry: false });
  if (datos?.isDirectory()) {
    if (!url.pathname.endsWith('/')) {
      respuesta.writeHead(301, { ...sinCache, location: `${url.pathname}/${url.search}` }).end();
      return;
    }
    ruta = path.join(ruta, 'index.html');
    datos = statSync(ruta, { throwIfNoEntry: false });
  }
  if (!datos?.isFile()) {
    // Chrome pide el ícono de la pestaña por su cuenta: que falte no es un error de la maqueta
    respuesta.writeHead(url.pathname === '/favicon.ico' ? 204 : 404, sinCache).end();
    return;
  }
  respuesta.writeHead(200, { ...sinCache, 'content-type': TIPOS[path.extname(ruta).toLowerCase()] || 'application/octet-stream' });
  createReadStream(ruta).pipe(respuesta);
}

const puertoLibre = (puerto) =>
  new Promise((r) => {
    const s = net.createServer();
    s.once('error', () => r(false));
    s.listen(puerto, '127.0.0.1', () => s.close(() => r(true)));
  });

// ---------- Una pestaña de Chrome por prueba, con su conexión CDP y los problemas que ve en la página
class Pestana {
  static async abrir() {
    const respuesta = await fetch(`http://127.0.0.1:${PUERTO}/json/new?about:blank`, { method: 'PUT' });
    const objetivo = await respuesta.json();
    const ws = new WebSocket(objetivo.webSocketDebuggerUrl);
    await new Promise((ok, mal) => {
      ws.addEventListener('open', ok, { once: true });
      ws.addEventListener('error', () => mal(new Error('No se pudo conectar con la pestaña de Chrome')), { once: true });
    });
    const pestana = new Pestana(objetivo.id, ws);
    pestanas.add(pestana);
    await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map((m) => pestana.cdp(m)));
    await pestana.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
    await pestana.cdp('Emulation.setTimezoneOverride', { timezoneId: ZONA_DE_LA_COMPUTADORA });
    await pestana.cdp('Storage.clearDataForOrigin', { origin: ORIGEN, storageTypes: 'all' });
    await pestana.cdp('Emulation.setLocaleOverride', { locale: 'es-PE' });
    // Las ventanas que abra la página (un ticket) se conectan apenas nacen: sus errores cuentan para la prueba
    await pestana.cdp('Target.setDiscoverTargets', { discover: true });
    await pestana.cdp('Page.bringToFront');
    return pestana;
  }

  constructor(id, ws) {
    this.id = id;
    this.ws = ws;
    this.n = 0;
    this.pendientes = new Map();
    this.excepciones = new Map();
    this.otros = new Set();
    this.urls = new Map();
    this.ventanas = new Set();
    this.cerrada = false;
    ws.addEventListener('message', (ev) => this.recibir(JSON.parse(ev.data)));
    ws.addEventListener('close', () => {
      this.cerrada = true;
      for (const { mal } of this.pendientes.values()) mal(new Error('La pestaña de Chrome se cerró'));
      this.pendientes.clear();
    });
  }

  cdp(method, params = {}, sessionId) {
    if (this.cerrada) return Promise.reject(new Error('La pestaña de Chrome se cerró'));
    return new Promise((ok, mal) => {
      const id = ++this.n;
      this.pendientes.set(id, { ok, mal, method });
      this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  // Corre una expresión en la página y devuelve su valor; si la página lanza, lanza aquí con su mensaje
  async evaluar(expression) {
    const r = await this.cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error(`En la página: ${this.limpiar(d.exception?.description || d.exception?.value || d.text)}`);
    }
    return r.result?.value;
  }

  limpiar(texto) {
    return String(texto ?? '')
      .split(ORIGEN)
      .join('')
      .split('\n')
      .slice(0, 4)
      .join('\n');
  }

  recibir(m) {
    if (m.id) {
      const p = this.pendientes.get(m.id);
      if (!p) return;
      this.pendientes.delete(m.id);
      if (m.error) p.mal(new Error(`${p.method}: ${m.error.message}`));
      else p.ok(m.result);
      return;
    }
    const q = m.params;
    // De la red solo cuentan los archivos de la maqueta: una letra de otro sitio que no llega (sin internet) no es su error
    const propio = (url) => [ORIGEN, `http://localhost:${SERVIDOR}`, `http://[::1]:${SERVIDOR}`].some((o) => String(url || '').startsWith(`${o}/`));
    switch (m.method) {
      case 'Target.targetCreated':
        // Una ventana que abrió la página: se conecta, y al terminar la prueba se cierra
        if (q.targetInfo.type === 'page' && q.targetInfo.openerId === this.id && !this.ventanas.has(q.targetInfo.targetId)) {
          this.ventanas.add(q.targetInfo.targetId);
          this.cdp('Target.attachToTarget', { targetId: q.targetInfo.targetId, flatten: true }).catch(() => {});
        }
        break;
      case 'Target.attachedToTarget':
        // Sus errores y su red cuentan para esta prueba
        for (const metodo of ['Runtime.enable', 'Log.enable', 'Network.enable', 'Runtime.runIfWaitingForDebugger']) this.cdp(metodo, {}, q.sessionId).catch(() => {});
        break;
      case 'Runtime.exceptionThrown': {
        const d = q.exceptionDetails;
        const texto = this.limpiar(d.exception?.description || d.exception?.value || d.text);
        const lugar = d.url ? ` (${this.limpiar(d.url)}:${d.lineNumber + 1})` : '';
        const enPromesa = /in promise/i.test(d.text || '');
        this.excepciones.set(`${m.sessionId || ''}${d.exceptionId}`, `${enPromesa ? 'Promesa rechazada sin atender' : 'Excepción en la página'}: ${texto}${lugar}`);
        break;
      }
      case 'Runtime.exceptionRevoked':
        // Una promesa rechazada que alguien atendió después
        this.excepciones.delete(`${m.sessionId || ''}${q.exceptionId}`);
        break;
      case 'Runtime.consoleAPICalled':
        if (q.type === 'error' || q.type === 'assert') {
          const args = q.args.map((a) => a.value ?? a.unserializableValue ?? a.description ?? a.type).join(' ');
          this.otros.add(`Error en la consola: ${this.limpiar(args)}`);
        }
        break;
      case 'Log.entryAdded':
        // Los de la red se cuentan abajo, con su dirección
        if (q.entry.level === 'error' && q.entry.source !== 'network') this.otros.add(`Error en la consola: ${this.limpiar(q.entry.text)}`);
        break;
      case 'Network.requestWillBeSent':
        this.urls.set(q.requestId, q.request.url);
        break;
      case 'Network.responseReceived':
        if (q.response.status >= 400 && propio(q.response.url)) this.otros.add(`No carga (${q.response.status}): ${this.limpiar(q.response.url)}`);
        break;
      case 'Network.loadingFailed': {
        const url = this.urls.get(q.requestId);
        if (!q.canceled && propio(url)) this.otros.add(`No carga: ${this.limpiar(url)} (${q.errorText})`);
        break;
      }
    }
  }

  // Anota un problema que vio una ayuda (una fecha mal escrita, EX-19): la prueba falla como con un error de la consola
  anotar(texto) {
    this.otros.add(texto);
  }

  problemas() {
    return [...this.excepciones.values(), ...this.otros];
  }

  async cerrar() {
    pestanas.delete(this);
    // Las ventanas que abrió la página se cierran con ella: no siguen escribiendo en la prueba siguiente
    for (const id of this.ventanas) await fetch(`http://127.0.0.1:${PUERTO}/json/close/${id}`).catch(() => {});
    if (this.cerrada) return;
    const cerro = new Promise((r) => this.ws.addEventListener('close', r, { once: true }));
    try {
      await fetch(`http://127.0.0.1:${PUERTO}/json/close/${this.id}`);
    } catch {
      /* Chrome ya no está */
    }
    if (!(await Promise.race([cerro.then(() => true), espera(2000).then(() => false)]))) this.ws.close();
  }
}

// ---------- Una prueba
function textoDeFalla(err) {
  const mensaje = err?.message ? err.message : String(err);
  const lugar = String(err?.stack || '')
    .split('\n')
    .map((l) => l.match(/\/([^/]+\.prueba\.js):(\d+)/))
    .find(Boolean);
  return lugar ? `${mensaje} (${lugar[1]}:${lugar[2]})` : mensaje;
}

// Corre «fn(p)» en una pestaña nueva y devuelve sus fallas: lo que lanzó y lo que la página dejó en la consola
async function enPestanaNueva(archivo, fn, { vigilarFechas = true } = {}) {
  const fallas = [];
  let pestana = null;
  let p = null;
  actual = { fallas };
  try {
    pestana = await Pestana.abrir();
    p = await crearAyudas({
      pestana,
      base: BASE,
      enBlanco: ORIGEN + EN_BLANCO,
      capturas: CON_CAPTURAS ? CAPTURAS : null,
      archivo: archivo.replace(/\.prueba\.js$/, ''),
      vigilarFechas,
    });
    let reloj;
    const limite = new Promise((_, mal) => {
      reloj = setTimeout(() => mal(new Error(`La prueba tardó más de ${LIMITE_PRUEBA / 1000} s y se cortó. Revise si espera algo que nunca aparece.`)), LIMITE_PRUEBA);
    });
    try {
      await Promise.race([Promise.resolve().then(() => fn(p)), limite]);
    } finally {
      clearTimeout(reloj);
    }
  } catch (err) {
    fallas.unshift(textoDeFalla(err));
  }
  // Los await que faltaron, lo que la página dejó para dentro de poco y las fechas de la última pantalla
  if (p) fallas.push(...(await p[AL_TERMINAR]().catch(() => [])));
  // Los errores que la página manda un poco después del último paso
  await espera(150);
  if (pestana) {
    fallas.push(...pestana.problemas());
    await pestana.cerrar();
  }
  actual = null;
  return fallas;
}

// ---------- La corrida
// Un Chrome que quedó de una corrida que murió de golpe (kill -9) se reconoce por su perfil, que es solo de esta
// corrida y este puerto: se cierra, y se borra el perfil
async function cerrarChromeQueQuedo() {
  if (!existsSync(PERFIL)) return;
  let lineas = [];
  try {
    lineas = execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' }).split('\n');
  } catch {
    /* sin ps no se puede saber: se sigue */
  }
  // Solo procesos de la aplicación Chrome (el principal y sus ayudantes), nunca otro que nombre ese perfil
  const aplicacion = CHROME.slice(0, CHROME.indexOf('.app/') + 5);
  const quedaron = lineas
    .map((l) => l.trim().match(/^(\d+)\s+(.*)$/))
    .filter((m) => m && m[2].startsWith(aplicacion) && m[2].includes(`--user-data-dir=${PERFIL}`))
    .map((m) => Number(m[1]))
    .filter((pid) => pid && pid !== process.pid);
  for (const pid of quedaron) {
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      /* ya no estaba */
    }
  }
  if (quedaron.length) await espera(1500);
  for (const pid of quedaron) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      /* ya cerró */
    }
  }
  rmSync(PERFIL, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

const resumen = [];
const hayQueCorrer = archivos.some((a) => !a.falla && a.pruebas.some((t) => !t.sinFuncion));
if (hayQueCorrer) {
  await cerrarChromeQueQuedo();
  if (!(await puertoLibre(PUERTO))) {
    salirAntes(`El puerto de Chrome ${PUERTO} está ocupado: otra corrida lo usa. Espere a que termine o use otro puerto.`);
  }
  servidor = http.createServer(servir);
  try {
    await new Promise((ok, mal) => {
      servidor.once('error', mal);
      servidor.listen(SERVIDOR, '127.0.0.1', ok);
    });
  } catch (err) {
    servidor = null;
    salirAntes(
      err.code === 'EADDRINUSE' ? `El puerto del servidor ${SERVIDOR} está ocupado: otra corrida lo usa.` : `No se pudo abrir el servidor: ${err.message}`,
    );
  }
  chrome = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${PUERTO}`,
      `--user-data-dir=${PERFIL}`,
      '--lang=es-PE',
      '--accept-lang=es-PE,es',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--disable-extensions',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  chrome.once('error', (err) => {
    console.error(`No se pudo abrir Chrome (${CHROME}): ${err.message}`);
    cerrar(1);
  });
  let listo = false;
  for (let i = 0; i < 75 && !listo; i++) {
    try {
      listo = (await fetch(`http://127.0.0.1:${PUERTO}/json/version`)).ok;
    } catch {
      await espera(200);
    }
  }
  if (!listo) {
    console.error(`Chrome no respondió en el puerto ${PUERTO}.`);
    await cerrar(1);
  }
  console.log(`Maqueta en ${BASE}, Chrome en el puerto ${PUERTO}${CON_CAPTURAS ? ', con capturas' : ''}.`);
}

for (const a of archivos) {
  console.log(`\n${a.archivo}`);
  const cuenta = { archivo: a.archivo, pasaron: 0, total: 0 };
  resumen.push(cuenta);
  if (a.falla) {
    cuenta.total = 1;
    console.log(`  ✗ ${a.falla}`);
    continue;
  }
  for (const t of a.pruebas) {
    cuenta.total++;
    const inicio = Date.now();
    // Con el nombre mal escrito la prueba igual corre, para saber si lo demás anda, pero no pasa
    const fallas = t.problema ? [t.problema] : [];
    if (t.sinFuncion) fallas.push('Le falta «async prueba(p) {...}».');
    else {
      fallas.push(
        ...(await enPestanaNueva(a.archivo, async (p) => {
          if (t.celular) await p.ancho(PANTALLAS[1][1]);
          await t.fn(p);
        })),
      );
    }
    const tiempo = `${((Date.now() - inicio) / 1000).toFixed(1)} s`;
    if (fallas.length) {
      console.log(`  ✗ ${t.nombre} (${tiempo})`);
      for (const f of fallas) console.log(`      ${f.split('\n').join('\n      ')}`);
    } else {
      cuenta.pasaron++;
      console.log(`  ✓ ${t.nombre} (${tiempo})`);
    }
  }
}

// Cada pantalla de los módulos que se probaron, en computadora y en celular, con los datos de ejemplo: la que se
// registró con lista: true muestra su tabla con encabezados (EX-29) y ninguna escribe una fecha de otra forma (EX-19).
// Con «caja gastos», solo las de caja.js y gastos.js; sin nombres de módulo (base, recorridos...), todas.
if (servidor && hayQueCorrer) {
  const modulos = elegidos.map((a) => a.replace(/\.prueba\.js$/, '')).filter((m) => existsSync(path.join(MAQUETA, `${m}.js`)));
  const alcance = modulos.length ? new Set(modulos.map((m) => `${m}.js`)) : null;
  const nombre = 'pantallas: tablas (EX-29) y fechas (EX-19)';
  console.log(`\n${nombre}`);
  const cuenta = { archivo: nombre, pasaron: 0, total: 0 };
  resumen.push(cuenta);
  const inicio = Date.now();
  let revisadas = [];
  const fallas = await enPestanaNueva(
    'pantallas',
    async (p) => {
      revisadas = await revisarPantallas(p, { alcance, conocidas: PANTALLAS_DE_LA_MAQUETA });
    },
    { vigilarFechas: false },
  );
  for (const r of revisadas) {
    cuenta.total++;
    const marca = r.lista ? ' (lista)' : '';
    if (r.fallas.length) {
      console.log(`  ✗ ${r.ruta}${marca}`);
      for (const f of r.fallas) console.log(`      ${f}`);
    } else {
      cuenta.pasaron++;
      console.log(`  ✓ ${r.ruta}${marca}`);
    }
  }
  // Lo que la página dejó en la consola mientras se revisaba, o lo que no dejó revisar, va aparte
  if (fallas.length || !revisadas.length) {
    cuenta.total++;
    console.log(revisadas.length ? '  ✗ Errores de la página durante la revisión' : '  ✗ No se pudo revisar ninguna pantalla');
    for (const f of fallas) console.log(`      ${f.split('\n').join('\n      ')}`);
  }
  console.log(`  (${((Date.now() - inicio) / 1000).toFixed(1)} s)`);
}

// Con --capturas, cada pantalla de la maqueta con los datos de ejemplo, en sus cuatro vistas
if (CON_CAPTURAS && servidor) {
  console.log('\ncapturas de las pantallas');
  const cuenta = { archivo: 'capturas de las pantallas', pasaron: 0, total: 1 };
  resumen.push(cuenta);
  const fallas = await enPestanaNueva(
    'pantallas',
    async (p) => {
      await p.abrir('#vender');
      for (const ruta of PANTALLAS_DE_LA_MAQUETA) {
        await p.ir(ruta);
        await p.capturar(ruta.slice(1));
      }
    },
    { vigilarFechas: false },
  );
  if (fallas.length) {
    console.log('  ✗ Al sacar las capturas');
    for (const f of fallas) console.log(`      ${f.split('\n').join('\n      ')}`);
  } else {
    cuenta.pasaron = 1;
    console.log(`  ✓ ${PANTALLAS_DE_LA_MAQUETA.length} pantallas en ${path.relative(RAIZ, CAPTURAS)}/`);
  }
}

const pasaron = resumen.reduce((s, r) => s + r.pasaron, 0);
const total = resumen.reduce((s, r) => s + r.total, 0);
console.log('\nPor archivo:');
for (const r of resumen) console.log(`  ${r.archivo}: ${r.pasaron} de ${r.total} pasaron`);
const fallaron = total - pasaron;
if (fallaron) console.log(`\n${fallaron === 1 ? 'Falló 1' : `Fallaron ${fallaron}`} de ${plural(total, 'prueba', 'pruebas')}; pasaron ${pasaron}.`);
else console.log(total === 1 ? '\nPasó la prueba.' : `\nPasaron las ${total} pruebas.`);
await cerrar(fallaron ? 1 : 0);
