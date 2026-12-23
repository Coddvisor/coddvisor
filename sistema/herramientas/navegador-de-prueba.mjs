// Un Chrome sin ventana para las pruebas que tienen que mirar una página de
// verdad, como las de la maqueta de Talento (maqueta-y-requerimientos.test.mjs).
//
// Se maneja por el protocolo de depuración de Chrome con el WebSocket que ya
// trae Node: no se instala ninguna librería. Cada vez arranca con un perfil
// nuevo, vacío, que se borra al cerrar, así que ninguna corrida ve lo que dejó
// otra (ni el almacenamiento del navegador ni lo guardado de la persona).
//
// Busca Chrome o Chromium donde se instalan; la variable CHROME puede decir
// otra ruta. GitHub ya lo trae en sus máquinas de revisión.

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';

const DONDE_SE_INSTALA = {
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium'],
  linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
  win32: [
    join(process.env.PROGRAMFILES ?? '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    join(process.env['PROGRAMFILES(X86)'] ?? '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ],
};

/** La ruta de Chrome en este equipo, o null si no está. */
export function buscarChrome() {
  if (process.env.CHROME) return existsSync(process.env.CHROME) ? process.env.CHROME : null;
  return (DONDE_SE_INSTALA[process.platform] ?? []).find((ruta) => existsSync(ruta)) ?? null;
}

export const SIN_CHROME =
  'Esta prueba abre la página en Chrome y no lo encontró en este equipo. Instale Google Chrome, o diga dónde está con la variable CHROME (CHROME=/ruta/a/chrome npm run verificar).';

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

/**
 * Sirve una carpeta en 127.0.0.1, en un puerto libre, solo para este equipo.
 * Nada fuera de la carpeta se puede pedir.
 * Con `noEncontrada` (un archivo de la carpeta, como «404.html»), lo que no está
 * responde 404 con ese archivo, como Cloudflare con "not_found_handling": "404-page".
 */
export function servirCarpeta(carpeta, { noEncontrada } = {}) {
  const raiz = resolve(carpeta);
  const responder = (respuesta, estado, archivo) => {
    const datos = readFileSync(archivo);
    respuesta.writeHead(estado, { 'content-type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    respuesta.end(datos);
  };
  const servidor = createServer((pedido, respuesta) => {
    const camino = decodeURIComponent(new URL(pedido.url ?? '/', 'http://local').pathname);
    let archivo = resolve(join(raiz, camino));
    if (archivo !== raiz && !archivo.startsWith(raiz + sep)) {
      respuesta.writeHead(403).end();
      return;
    }
    try {
      if (statSync(archivo).isDirectory()) archivo = join(archivo, 'index.html');
      responder(respuesta, 200, archivo);
    } catch {
      try {
        if (!noEncontrada) throw new Error('sin página de error');
        responder(respuesta, 404, join(raiz, noEncontrada));
      } catch {
        respuesta.writeHead(404).end();
      }
    }
  });
  return new Promise((listo) => {
    servidor.listen(0, '127.0.0.1', () => {
      const { port } = /** @type {import('node:net').AddressInfo} */ (servidor.address());
      listo({ origen: `http://127.0.0.1:${port}`, cerrar: () => new Promise((fin) => servidor.close(() => fin(undefined))) });
    });
  });
}

/**
 * Arranca Chrome sin ventana con una pestaña del tamaño pedido.
 * `antes` es código que corre en la página antes que el de ella (por ejemplo,
 * para fijar el reloj); `zona`, la zona horaria; `menosMovimiento`, que la
 * página crea que la persona pidió «reducir movimiento».
 * Devuelve la pestaña: ir(url), evaluar(funcion, ...argumentos), captura(completa),
 * problemas (los errores y los archivos que no se encontraron, en orden) y cerrar().
 */
export async function abrirChrome({ ancho, alto, antes, zona, menosMovimiento }) {
  const ejecutable = buscarChrome();
  if (!ejecutable) throw new Error(SIN_CHROME);
  const perfil = mkdtempSync(join(tmpdir(), 'coddvisor-chrome-'));
  const argumentos = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${perfil}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--disable-gpu',
    '--mute-audio',
    // Chrome ignora en silencio los cambios de dirección después de unos doscientos en diez
    // segundos. Una prueba que recorre cientos de pantallas los pasa: sin esto, se queda esperando.
    '--disable-ipc-flooding-protection',
    'about:blank',
  ];
  // Las máquinas Linux de GitHub no dejan a Chrome armar su caja aislada. Solo
  // abre páginas de este repositorio, servidas en este mismo equipo.
  if (process.platform === 'linux' && process.env.CI) argumentos.unshift('--no-sandbox');
  const proceso = spawn(ejecutable, argumentos, { stdio: ['ignore', 'ignore', 'pipe'] });
  // Al terminar se suelta su canal de salida: el ayudante de Chrome que reporta fallas puede
  // quedar vivo y retenerlo, y entonces el proceso de la prueba no terminaría nunca.
  const terminado = new Promise((fin) => proceso.once('exit', fin)).then(() => proceso.stderr.destroy());

  let ws;
  try {
    const direccion = await new Promise((listo, fallo) => {
      let salida = '';
      const plazo = setTimeout(() => fallo(new Error(`Chrome no respondió en 30 s.\n${salida.slice(-800)}`)), 30_000);
      proceso.stderr.on('data', (trozo) => {
        salida += trozo;
        const encontrado = /DevTools listening on (ws:\/\/\S+)/.exec(salida);
        if (encontrado) {
          clearTimeout(plazo);
          listo(encontrado[1]);
        }
      });
      proceso.once('exit', (codigo) => {
        clearTimeout(plazo);
        fallo(new Error(`Chrome se cerró al arrancar (código ${codigo}).\n${salida.slice(-800)}`));
      });
    });
    ws = new WebSocket(direccion);
    await new Promise((listo, fallo) => {
      ws.addEventListener('open', listo, { once: true });
      ws.addEventListener('error', () => fallo(new Error('No se pudo hablar con Chrome.')), { once: true });
    });
  } catch (error) {
    proceso.kill();
    await terminado;
    rmSync(perfil, { recursive: true, force: true });
    throw error;
  }

  let siguiente = 1;
  const pendientes = new Map();
  const oyentes = new Set();
  ws.addEventListener('message', (evento) => {
    const mensaje = JSON.parse(String(evento.data));
    if (mensaje.id) {
      const esperando = pendientes.get(mensaje.id);
      pendientes.delete(mensaje.id);
      if (mensaje.error) esperando?.fallo(new Error(`${esperando.metodo}: ${mensaje.error.message}`));
      else esperando?.listo(mensaje.result);
      return;
    }
    for (const oyente of oyentes) oyente(mensaje);
  });
  const enviar = (metodo, parametros = {}, sessionId = undefined) =>
    new Promise((listo, fallo) => {
      const id = siguiente++;
      pendientes.set(id, { listo, fallo, metodo });
      ws.send(JSON.stringify({ id, method: metodo, params: parametros, sessionId }));
    });

  const { targetId } = await enviar('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await enviar('Target.attachToTarget', { targetId, flatten: true });
  const pestana = (metodo, parametros) => enviar(metodo, parametros, sessionId);

  /** @type {string[]} */
  const problemas = [];
  oyentes.add((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      problemas.push(`Error en la página: ${d.exception?.description ?? d.text}`);
    } else if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'assert')) {
      problemas.push(`console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      problemas.push(`${m.params.entry.text}${m.params.entry.url ? ` (${m.params.entry.url})` : ''}`);
    }
  });

  await pestana('Page.enable');
  await pestana('Runtime.enable');
  await pestana('Log.enable');
  await pestana('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: true });
  if (zona) await pestana('Emulation.setTimezoneOverride', { timezoneId: zona });
  if (menosMovimiento) await pestana('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (antes) await pestana('Page.addScriptToEvaluateOnNewDocument', { source: antes });

  return {
    problemas,
    async ir(url) {
      const cargada = new Promise((listo) => {
        const oyente = (m) => {
          if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') {
            oyentes.delete(oyente);
            listo(undefined);
          }
        };
        oyentes.add(oyente);
      });
      const r = await pestana('Page.navigate', { url });
      if (r.errorText) throw new Error(`No abrió ${url}: ${r.errorText}`);
      await cargada;
    },
    /**
     * Corre `funcion` en la página con estos argumentos y devuelve lo que devuelva (como JSON).
     * Si no termina en 30 s, falla: una espera sin fin dejaría colgada la revisión entera.
     */
    async evaluar(funcion, ...argumentos) {
      let plazo;
      const sinRespuesta = new Promise((_, fallo) => {
        plazo = setTimeout(() => fallo(new Error(`La página no terminó en 30 s (${funcion.name || 'función sin nombre'}).`)), 30_000);
      });
      const r = await Promise.race([
        pestana('Runtime.evaluate', { expression: `(${funcion})(...${JSON.stringify(argumentos)})`, awaitPromise: true, returnByValue: true }),
        sinRespuesta,
      ]).finally(() => clearTimeout(plazo));
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    /** La imagen PNG de lo que se ve; con `completa`, de la página entera, aunque no quepa en la ventana. */
    async captura(completa = false) {
      let parametros = { format: 'png' };
      if (completa) {
        const { cssContentSize } = await pestana('Page.getLayoutMetrics');
        const clip = { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 };
        parametros = { format: 'png', captureBeyondViewport: true, clip };
      }
      const { data } = await pestana('Page.captureScreenshot', parametros);
      return Buffer.from(data, 'base64');
    },
    async cerrar() {
      // Chrome puede cerrarse antes de contestar: no se espera la respuesta, se espera que termine.
      enviar('Browser.close').catch(() => {});
      const plazo = setTimeout(() => proceso.kill(), 10_000);
      await terminado;
      clearTimeout(plazo);
      ws.close();
      rmSync(perfil, { recursive: true, force: true, maxRetries: 3 });
    },
  };
}
