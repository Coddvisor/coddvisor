// La página de error de Talento.
//
// Una dirección que no existe en la maqueta armada responde 404 con la página de
// error. Esa página es la misma aplicación de Talento, con su cabecera, su pie
// (y en él los enlaces que pide la ley) y la vista «Esta página no existe». La
// arma empaquetar.py (dist/404.html, desde index.html). La maqueta ya no se
// publica (ronda R9, T48): la prueba la sirve como la serviría un servidor de
// archivos fijos. Dentro de la aplicación, una ruta que no
// existe (#/algo-que-no-esta) muestra la misma vista: un solo diseño para los
// dos casos. El diseño sale de la maqueta (prototipos/talento-rediseno, la
// ruta #no-existe).
//
// La prueba arma Talento en una carpeta temporal con empaquetar.py, la sirve
// como Cloudflare (lo que no está responde 404 con 404.html) y la abre en un
// Chrome del ancho de un celular. Falla si:
// - una dirección que no existe no responde 404, o responde sin la vista de
//   error, sin la cabecera o sin el pie;
// - desde una dirección honda (/a/b/c) la página no encuentra sus estilos, sus
//   letras, sus logos o sus scripts, o lanza un error;
// - algo se sale del ancho del celular;
// - el botón de la vista no lleva a los avisos, en la raíz de Talento;
// - ir a otra pantalla desde la página de error deja a la persona en la
//   dirección que no existe;
// - una ruta que no existe dentro de Talento no muestra la misma vista;
// - la cabeza del gato no es la del gato solo del logo (C29), plana y con los
//   ojos huecos, o sus párpados no caen sobre sus ojos;
// - el gato no se mueve, o sigue moviéndose (gastando batería) cuando la
//   persona ya se fue a otra pantalla;
// - con «reducir movimiento», el gato no se queda dormido y quieto;
// - si gato-error.js no llega a cargar, la página de error no sale.
//
// Necesita python3 (para empaquetar.py) y Chrome (navegador-de-prueba.mjs).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from './navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const ANCHO = 360;
const ALTO = 780;

/** Espera a que Talento termine de arrancar (carga los CV de ejemplo antes de dibujar). */
function esperarArranque() {
  return new Promise((listo) => {
    const mirar = () => (window.TalentoAlmacen?.estado && document.querySelector('#app')?.childElementCount ? listo(undefined) : setTimeout(mirar, 20));
    mirar();
  });
}

/** Lo que muestra la página ahora, para compararlo con lo que pide la prueba. */
async function leerPagina() {
  const respuesta = await fetch(location.href, { cache: 'no-store' });
  return {
    estado: respuesta.status,
    direccion: location.pathname + location.hash,
    titulo: document.querySelector('h1')?.textContent.trim() ?? null,
    esperado: window.TALENTO_DATOS.noExiste.titulo,
    conVista: Boolean(document.querySelector('.no-existe')),
    boton: document.querySelector('.no-existe .btn-1')?.href ?? null,
    conCabecera: Boolean(document.querySelector('.cabecera')),
    conLibro: Boolean(document.querySelector('.pie a[href*="libro-de-reclamaciones"]')),
    seSale: document.documentElement.scrollWidth > window.innerWidth,
    // Los archivos que pidió la página y no encontró. Con 404.html en todo lo que no está, un
    // estilo pedido mal llega como HTML: el navegador lo descarta y la página sale sin estilos.
    noEncontrados: performance.getEntriesByType('resource').filter((e) => e.responseStatus === 404).map((e) => e.name),
    letras: (await document.fonts.load('16px "Space Grotesk"')).length > 0,
  };
}

/** Dónde está el gato y qué hace; cuántas animaciones corren en la escena. */
function leerGato() {
  const gato = document.querySelector('.gato-error__gato');
  return {
    clases: gato?.className ?? null,
    lugar: gato?.style.transform ?? null,
    animaciones: document.getAnimations().filter((a) => a.effect?.target?.closest?.('.gato-error')).length,
  };
}

/** Cuenta, por medio segundo, los cuadros que pide la escena del gato (su función se llama «cuadro»). */
function contarCuadrosDelGato() {
  return new Promise((listo) => {
    const original = window.requestAnimationFrame;
    let cuadros = 0;
    window.requestAnimationFrame = (f) => {
      if (f.name === 'cuadro') cuadros++;
      return original.call(window, f);
    };
    setTimeout(() => {
      window.requestAnimationFrame = original;
      listo(cuadros);
    }, 500);
  });
}

const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

/** Pide la dirección por código, como lo hace Talento al terminar un formulario. */
function irPorCodigo(ruta) {
  location.hash = ruta;
}

describe('la página de error de Talento', () => {
  let carpeta;
  let servidor;
  let pagina;

  before(async () => {
    carpeta = mkdtempSync(join(tmpdir(), 'coddvisor-talento-'));
    const armado = spawnSync('python3', [join(RAIZ, 'prototipos/talento/empaquetar.py'), '--salida', carpeta], { encoding: 'utf8' });
    if (armado.error) throw new Error(`No se pudo correr python3 para armar Talento: ${armado.error.message}`);
    assert.equal(armado.status, 0, `empaquetar.py falló:\n${armado.stdout}${armado.stderr}`);
    servidor = await servirCarpeta(carpeta, { noEncontrada: '404.html' });
    pagina = await abrirChrome({ ancho: ANCHO, alto: ALTO, zona: 'America/Lima' });
  });

  after(async () => {
    await pagina?.cerrar();
    await servidor?.cerrar();
    if (carpeta) rmSync(carpeta, { recursive: true, force: true });
  });

  for (const camino of ['/esto-no-existe', '/a/b/c/un-aviso-viejo']) {
    test(`${camino} responde 404 con la vista de error, la cabecera y el pie`, async () => {
      const antes = pagina.problemas.length;
      await pagina.ir(`${servidor.origen}${camino}`);
      await pagina.evaluar(esperarArranque);
      const r = await pagina.evaluar(leerPagina);
      assert.equal(r.estado, 404);
      assert.equal(r.titulo, r.esperado);
      assert.ok(r.conVista, 'muestra la vista de la página que no existe');
      assert.ok(r.conCabecera, 'lleva la cabecera de Talento');
      assert.ok(r.conLibro, 'lleva el pie, con el libro de reclamaciones');
      assert.deepEqual(r.noEncontrados, [], 'encuentra todo lo que pide');
      assert.ok(r.letras, 'carga Space Grotesk');
      assert.ok(!r.seSale, `nada se sale de ${ANCHO} px`);
      assert.equal(r.boton, `${servidor.origen}/#/`, 'el botón lleva a los avisos, en la raíz');
      // El 404 de la página misma es el que se pidió; cualquier otro problema es una falla.
      const otros = pagina.problemas.slice(antes).filter((p) => !p.includes(`${servidor.origen}${camino}`));
      assert.deepEqual(otros, []);
    });
  }

  test('ir a otra pantalla desde la página de error lleva a la dirección de Talento', async () => {
    await pagina.ir(`${servidor.origen}/esto-no-existe`);
    await pagina.evaluar(esperarArranque);
    // Una pantalla abierta a quien no entró: la de entrar como negocio.
    await pagina.evaluar(irPorCodigo, '#/entrar/empresa');
    let r = null;
    for (let i = 0; i < 100; i++) {
      // Mientras cambia de página, la pregunta puede fallar: se vuelve a hacer.
      r = await pagina.evaluar(leerPagina).catch(() => null);
      if (r?.direccion === '/#/entrar/empresa' && r.conCabecera) break;
      await new Promise((listo) => setTimeout(listo, 50));
    }
    assert.equal(r?.direccion, '/#/entrar/empresa');
    assert.equal(r.estado, 200);
    assert.ok(!r.conVista, 'ya no muestra la página de error');
  });

  test('una ruta que no existe dentro de Talento muestra la misma vista', async () => {
    await pagina.ir(`${servidor.origen}/index.html#/esto-tampoco-existe`);
    await pagina.evaluar(esperarArranque);
    const r = await pagina.evaluar(leerPagina);
    assert.equal(r.estado, 200);
    assert.equal(r.titulo, r.esperado);
    assert.ok(r.conVista);
    assert.ok(r.conCabecera && r.conLibro);
    assert.equal(r.boton, `${servidor.origen}/index.html#/`);
  });

  test('el gato se mueve mientras se ve y se detiene al ir a otra pantalla', async () => {
    // Otra dirección que la de la prueba anterior: si solo cambia lo que va después de #, la página no
    // se vuelve a cargar y ir() esperaría para siempre.
    await pagina.ir(`${servidor.origen}/#/otra-que-no-existe`);
    await pagina.evaluar(esperarArranque);
    const antes = await pagina.evaluar(leerGato);
    await esperar(400);
    const despues = await pagina.evaluar(leerGato);
    assert.notEqual(despues.lugar, antes.lugar, 'el gato cambia de lugar');
    assert.ok(despues.animaciones > 0, 'sus patas y su cola se mueven');
    assert.ok((await pagina.evaluar(contarCuadrosDelGato)) > 0, 'la escena pide cuadros mientras se ve');
    await pagina.evaluar(irPorCodigo, '#/entrar/empresa');
    await esperar(100);
    assert.equal(await pagina.evaluar(contarCuadrosDelGato), 0, 'fuera de la vista, la escena ya no pide cuadros');
  });

  test('la cabeza del gato es la del gato solo del logo (C29), plana y con los ojos huecos', async () => {
    const logo = readFileSync(join(RAIZ, 'marca/logo/coddvisor-isotipo.svg'), 'utf8');
    const [, lugar, trazo] = logo.match(/<path [^>]*transform="([^"]+)" d="([^"]+)"/) ?? [];
    assert.ok(trazo, 'el gato solo del logo ya no se dibuja como esta prueba lo lee');
    // Los ojos del logo son dos huecos redondos: de ahí sale dónde van los párpados.
    const ojos = trazo.split('Z').filter(Boolean).slice(1).map((hueco) => {
      const [, x, y, r] = hueco.match(/^M([\d.]+) ([\d.]+)a([\d.]+) /);
      return { x: Number((Number(x) + Number(r)).toFixed(2)), y: Number(y) };
    });
    // Otra dirección que la de la prueba anterior, para que la página se vuelva a cargar.
    await pagina.ir(`${servidor.origen}/index.html#/la-cabeza-del-gato`);
    await pagina.evaluar(esperarArranque);
    const r = await pagina.evaluar(() => {
      const cara = document.querySelector('.gato-error__cara');
      const estilo = getComputedStyle(cara);
      return {
        lugar: cara.closest('g[transform]')?.getAttribute('transform') ?? null,
        trazo: cara.getAttribute('d'),
        ojos: [...document.querySelectorAll('.gato-error__parpados circle')].map((c) => ({ x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')) })),
        huecos: estilo.fillRule,
        // La cabeza anterior se redondeaba con un borde; esta ya trae sus puntas redondas, y un borde la engordaría.
        borde: estilo.stroke,
      };
    });
    assert.deepEqual(r, { lugar, trazo, ojos, huecos: 'evenodd', borde: 'none' });
  });
});

describe('la página de error de Talento, con «reducir movimiento»', () => {
  let carpeta;
  let servidor;
  let pagina;

  before(async () => {
    carpeta = mkdtempSync(join(tmpdir(), 'coddvisor-talento-'));
    const armado = spawnSync('python3', [join(RAIZ, 'prototipos/talento/empaquetar.py'), '--salida', carpeta], { encoding: 'utf8' });
    if (armado.error) throw new Error(`No se pudo correr python3 para armar Talento: ${armado.error.message}`);
    assert.equal(armado.status, 0, `empaquetar.py falló:\n${armado.stdout}${armado.stderr}`);
    servidor = await servirCarpeta(carpeta, { noEncontrada: '404.html' });
    pagina = await abrirChrome({ ancho: ANCHO, alto: ALTO, zona: 'America/Lima', menosMovimiento: true });
  });

  after(async () => {
    await pagina?.cerrar();
    await servidor?.cerrar();
    if (carpeta) rmSync(carpeta, { recursive: true, force: true });
  });

  test('el gato duerme junto al ovillo y no se mueve nada', async () => {
    await pagina.ir(`${servidor.origen}/esto-no-existe`);
    await pagina.evaluar(esperarArranque);
    const antes = await pagina.evaluar(leerGato);
    await esperar(400);
    const despues = await pagina.evaluar(leerGato);
    assert.match(despues.clases, /gato-error__gato--duerme/);
    assert.equal(despues.lugar, antes.lugar, 'el gato no cambia de lugar');
    assert.equal(despues.animaciones, 0, 'nada se anima');
    assert.equal(await pagina.evaluar(contarCuadrosDelGato), 0, 'la escena no pide cuadros');
  });

  // Va última: borra el archivo del gato del armado.
  test('si el gato no llega a cargar, la página de error sale igual, sin él', async () => {
    unlinkSync(join(carpeta, 'gato-error.js'));
    const antes = pagina.problemas.length;
    await pagina.ir(`${servidor.origen}/sin-gato`);
    await pagina.evaluar(esperarArranque);
    const r = await pagina.evaluar(leerPagina);
    assert.equal(r.titulo, r.esperado);
    assert.ok(r.conVista && r.conCabecera && r.conLibro);
    assert.equal(r.boton, `${servidor.origen}/#/`);
    assert.equal(await pagina.evaluar(() => document.querySelector('.gato-error')), null);
    // Lo único que falla es lo que se borró (y el 404 de la página misma).
    const otros = pagina.problemas.slice(antes).filter((p) => !p.includes('gato-error.js') && !p.includes('/sin-gato'));
    assert.deepEqual(otros, []);
  });
});
