// Toma capturas a tamaño real de la maqueta con Chrome sin ventana (CDP).
// Uso: node capturar.mjs escenas.json carpeta-salida
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// El perfil de Chrome de cada puerto vive junto a este archivo (el repositorio lo ignora). Pesa unos 160 MB y se borra
// al terminar, también si la corrida se cae o la interrumpen: sin borrarlos, las tandas llenaron el disco (8-dic-2026).
const AQUI = fileURLToPath(new URL('.', import.meta.url));
const PERFIL = AQUI + 'chrome-perfil' + (process.env.PUERTO ? '-' + process.env.PUERTO : '');

const [, , archivoEscenas, salida] = process.argv;
const escenas = JSON.parse(readFileSync(archivoEscenas, 'utf8'));
mkdirSync(salida, { recursive: true });
const ORIGEN = 'http://127.0.0.1:' + (process.env.SERVIDOR || 8765);
const BASE = ORIGEN + '/prototipos/erp/';
const PUERTO = +(process.env.PUERTO || 9333);

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${PUERTO}`,
  '--user-data-dir=' + PERFIL,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-extensions',
  'about:blank'
], { stdio: 'ignore' });

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
// Cierra Chrome, espera a que salga y borra su perfil; después termina con «codigo». Corre una sola vez, la llame el
// final de la corrida, un error que nadie atrapó o una señal (Ctrl+C, kill). Sin esto, una corrida que se caía dejaba
// Chrome vivo y su perfil en el disco. Un «kill -9» no deja limpiar: ese perfil lo borra la próxima corrida del mismo puerto.
let cerrando = null;
const cerrar = (codigo) => cerrando || (cerrando = (async () => {
  try { ws?.close(); } catch { /* ya estaba cerrado */ }
  if (chrome.exitCode === null && chrome.signalCode === null) {
    const salio = new Promise((r) => chrome.once('exit', r));
    chrome.kill();
    if (!(await Promise.race([salio.then(() => true), espera(5000).then(() => false)]))) { chrome.kill('SIGKILL'); await Promise.race([salio, espera(2000)]); }
  }
  // Chrome puede escribir un último archivo mientras se borra: se reintenta
  for (let i = 0; i < 3 && existsSync(PERFIL); i++) {
    try { rmSync(PERFIL, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (err) { if (i === 2) console.error('No se pudo borrar el perfil de Chrome:', PERFIL, err.message); }
    if (existsSync(PERFIL)) await espera(500);
  }
  process.exit(codigo);
})());
process.on('uncaughtException', (err) => { console.error(err); cerrar(1); });
process.on('unhandledRejection', (err) => { console.error(err); cerrar(1); });
for (const [senal, codigo] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) process.on(senal, () => cerrar(codigo));
let lista;
for (let i = 0; i < 50; i++) {
  try { lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json(); if (lista.length) break; } catch { /* aún no */ }
  await espera(200);
}
const pagina = lista.find((t) => t.type === 'page');
ws = new WebSocket(pagina.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let n = 0; const pendientes = new Map(); const errores = []; let fallosRed = 0;
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pendientes.has(m.id)) { pendientes.get(m.id)(m); pendientes.delete(m.id); }
  if (m.method === 'Network.loadingFailed' && !m.params.canceled) fallosRed++;
  if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errores.push(m.params.args.map((a) => a.value || a.description).join(' '));
});
const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; pendientes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluar = async (expr) => {
  const ayudas = "const pausa = (ms) => new Promise(r => setTimeout(r, ms)); const clic = async (sel, ms = 350) => { const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!el) throw new Error('no está: ' + sel); el.click(); await pausa(ms); }; const txt = (sel) => { const el = document.querySelector(sel); return el ? el.textContent.replace(/\\s+/g, ' ').trim() : null; }; const w = pausa; const porTexto = (sel, t) => [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(t)); const escribir = async (sel, t, ms = 250) => { const el = document.querySelector(sel); if (!el) throw new Error('no está: ' + sel); el.focus(); el.value = t; el.dispatchEvent(new Event('input', { bubbles: true })); await pausa(ms); }; const como = async (id) => { C.E.sesion.persona = id; C.guardar(); C.resolver(); await pausa(400); };";
  const r = await cdp('Runtime.evaluate', { expression: `(async () => { ${ayudas} ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) errores.push('setup: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
  return r.result?.result?.value;
};
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });

const informe = [];
for (const s of escenas) {
  const w = s.w || 1440, h = s.h || 900, dpr = s.dpr || (w < 700 ? 2 : 1);
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: w < 700 });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: w < 700 });
  errores.length = 0;
  // Página nueva limpia para cada escena: datos de ejemplo de nuevo
  const listo = async (cond, veces = 80) => {
    for (let i = 0; i < veces; i++) {
      const r = await cdp('Runtime.evaluate', { expression: cond, returnByValue: true });
      if (r.result?.result?.value === true) return true;
      await espera(120);
    }
    return false;
  };
  // Datos limpios: se sale a una página en blanco y se borran desde afuera. Si se borraran con la maqueta
  // abierta, el guardado que hace 150 ms después de arrancar volvería a escribir los datos de la escena anterior.
  await cdp('Page.navigate', { url: 'about:blank' });
  await listo("location.href === 'about:blank' && document.readyState === 'complete'");
  await cdp('Storage.clearDataForOrigin', { origin: ORIGEN, storageTypes: 'local_storage' });
  // Con varias corridas a la vez la página tarda: se espera a que la maqueta esté cargada, no un tiempo fijo.
  // Si un archivo no llegó (el servidor rechazó la conexión) o la página no terminó de armarse, se carga de nuevo.
  for (let intento = 0; intento < 4; intento++) {
    const r = 'r=' + Math.random().toString(36).slice(2);
    fallosRed = 0;
    await cdp('Page.navigate', { url: BASE + '?' + r + '#' + (s.ruta || 'inicio') });
    const bien = await listo("location.search === '?" + r + "' && document.readyState === 'complete' && typeof C !== 'undefined' && !!C.E && !!document.querySelector('#app > *')");
    if (bien && !fallosRed) break;
    await espera(400 + 300 * intento);
  }
  errores.length = 0;
  await espera(350);
  await evaluar(`await document.fonts.ready; return 1;`);
  if (s.oscuro) await evaluar(`C.tema('oscuro'); return 1;`);
  // ANTES: un paso común a todas las escenas de la corrida (por ejemplo, poner otro plan)
  if (process.env.ANTES) { await evaluar(process.env.ANTES); await espera(350); }
  if (s.antes) { await evaluar(s.antes); await espera(s.pausa || 500); }
  const datos = await evaluar(`
    const vw = document.documentElement.clientWidth;
    const fuera = [];
    document.querySelectorAll('#app *, #capas *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > vw + 1 || r.left < -1) && getComputedStyle(el).position !== 'fixed') {
        let p = el.parentElement, cortado = false;
        while (p) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { cortado = true; break; } p = p.parentElement; }
        if (!cortado) fuera.push((el.className && el.className.baseVal === undefined ? el.className : el.tagName) + ' ' + Math.round(r.left) + '-' + Math.round(r.right));
      }
    });
    const cont = document.querySelector('#capas .panel__cuerpo, #capas [class*=cuerpo]') || document.getElementById('contenido');
    return { fuera: fuera.slice(0, 8), alto: cont ? cont.scrollHeight : 0, visible: cont ? cont.clientHeight : 0, titulo: document.title, sinPagina: /No encontramos esa página/.test(document.body.textContent), vacia: !document.querySelector('#app > *') || (document.querySelector('#app').textContent || '').trim().length < 20 };
  `);
  const tomas = Math.min(s.tomas || 1, datos && datos.visible ? Math.ceil(datos.alto / datos.visible) : 1);
  for (let t = 0; t < Math.max(1, tomas); t++) {
    if (t > 0) { await evaluar(`const c = document.querySelector('#capas .panel__cuerpo, #capas [class*=cuerpo]') || document.getElementById('contenido'); c.scrollTop = ${t} * (c.clientHeight - 80); return 1;`); await espera(250); }
    const foto = await cdp('Page.captureScreenshot', { format: 'png' });
    const nombre = `${s.nombre}${t ? '-' + (t + 1) : ''}.png`;
    writeFileSync(`${salida}/${nombre}`, Buffer.from(foto.result.data, 'base64'));
  }
  const revision = s.revisar ? await evaluar(s.revisar) : undefined;
  informe.push({ escena: s.nombre, ...datos, tomas, errores: [...errores], revision });
}
writeFileSync(`${salida}/informe.json`, JSON.stringify(informe, null, 1));
console.log(JSON.stringify(informe.filter((i) => i.errores.length || (i.fuera && i.fuera.length) || i.sinPagina || i.vacia), null, 1));
for (const i of informe) if (i.revision !== undefined) console.log(i.escena, '=>', JSON.stringify(i.revision));
console.log('escenas:', informe.length);
await cerrar(0);
