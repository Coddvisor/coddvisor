// Coddvisor, maqueta del Básico sin RUC: corre las pruebas en Chromium.
// Archivo común (PLAN.md, «Las pruebas»). Desde la raíz del repositorio:
//   SERVIDOR=8144 PUERTO=9444 node prototipos/basico/pruebas/correr.mjs caja gastos
// Sin nombres corre todas. --capturas saca cada pantalla en computadora y en
// celular a pruebas/capturas/. Una prueba falla también si hay un error en la
// consola, y nucleo.js pone uno si un archivo escribe una colección ajena.

import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { ayudas } from './ayudas.js';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, '../../..');
const SERVIDOR = Number(process.env.SERVIDOR || 8144);
const PUERTO = Number(process.env.PUERTO || 9444);
const args = process.argv.slice(2);
const capturas = args.includes('--capturas');
const nombres = args.filter((x) => !x.startsWith('--'));

const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const servidor = createServer((req, res) => {
  const ruta = join(raiz, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!ruta.startsWith(raiz) || !existsSync(ruta) || statSync(ruta).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': tipos[extname(ruta)] || 'application/octet-stream' });
  createReadStream(ruta).pipe(res);
});
await new Promise((r) => servidor.listen(SERVIDOR, '127.0.0.1', r));

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const navegador = await chromium.launch({ args: [`--remote-debugging-port=${PUERTO}`] });
const base = `http://127.0.0.1:${SERVIDOR}`;

const archivos = readdirSync(aqui).filter((f) => f.endsWith('.prueba.js')).map((f) => f.replace('.prueba.js', ''))
  .filter((n) => !nombres.length || nombres.includes(n));

let bien = 0;
let mal = 0;
for (const modulo of archivos) {
  const { default: pruebas } = await import(pathToFileURL(join(aqui, `${modulo}.prueba.js`)));
  console.log(`\n${modulo}`);
  for (const prueba of pruebas) {
    const contexto = await navegador.newContext({ baseURL: base, viewport: prueba.celular ? { width: 390, height: 844 } : { width: 1280, height: 800 } });
    const p = await contexto.newPage();
    const errores = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text()) && !/Failed to load resource/.test(m.text())) errores.push(m.text()); });
    p.on('pageerror', (e) => errores.push(String(e)));
    try {
      await Promise.race([
        prueba.correr(ayudas(p)),
        new Promise((_, no) => setTimeout(() => no(new Error('Tardó más de 20 segundos.')), 20000)),
      ]);
      if (errores.length) throw new Error(`Error en la consola: ${errores[0]}`);
      bien++;
      console.log(`  ✓ ${prueba.req} ${prueba.nombre}`);
    } catch (e) {
      mal++;
      console.log(`  ✗ ${prueba.req} ${prueba.nombre}\n      ${String(e.message).split('\n')[0]}`);
    }
    await contexto.close();
  }
}

if (capturas) {
  const carpeta = join(aqui, 'capturas');
  mkdirSync(carpeta, { recursive: true });
  const rutas = ['#vender', '#ventas', '#caja', '#gastos', '#gastos/nuevo', '#productos', '#productos/pro-1', '#reportes', '#ajustes'];
  for (const [nombre, viewport] of [['compu', { width: 1280, height: 800 }], ['celular', { width: 390, height: 844 }]]) {
    const contexto = await navegador.newContext({ baseURL: base, viewport, deviceScaleFactor: 2 });
    const p = await contexto.newPage();
    await ayudas(p).abrir('#vender');
    for (const ruta of rutas) {
      await p.evaluate((r) => { location.hash = r; }, ruta);
      await p.waitForTimeout(150);
      await p.screenshot({ path: join(carpeta, `${nombre}-${ruta.slice(1).replace('/', '-')}.png`) });
    }
    await contexto.close();
  }
  console.log(`\nCapturas en ${carpeta}`);
}

await navegador.close();
servidor.close();
console.log(`\n${bien} pasan, ${mal} fallan`);
process.exit(mal ? 1 : 0);
