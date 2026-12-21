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
// - los tonos del gato no son los del taller de la marca, sus ojos no son los
//   de los íconos de las apps, o el párpado no los tapa enteros;
// - el gato no camina en cuatro tiempos (con dos, trota como un perro), o
//   echado no mete las patas bajo el cuerpo;
// - con la escena fuera de la vista, el gato sigue pidiendo cuadros o moviendo
//   las patas (EX-17);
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

  test('EX-17: con la escena fuera de la vista, el gato no pide cuadros y sus patas quedan en pausa', async () => {
    await pagina.ir(`${servidor.origen}/index.html#/el-gato-fuera-de-la-vista`);
    await pagina.evaluar(esperarArranque);
    await esperar(300);
    assert.ok((await pagina.evaluar(contarCuadrosDelGato)) > 0, 'a la vista, la escena pide cuadros');
    // La página se baja hasta que la escena sale de la ventana.
    await pagina.evaluar(() => {
      document.body.style.minHeight = '400vh';
      window.scrollTo(0, document.body.scrollHeight);
    });
    await esperar(300);
    const fuera = await pagina.evaluar(() => ({
      aLaVista: document.querySelector('.gato-error').getBoundingClientRect().bottom > 0,
      andando: document.getAnimations().filter((a) => a.effect?.target?.closest?.('.gato-error') && a.playState === 'running').length,
    }));
    assert.deepEqual(fuera, { aLaVista: false, andando: 0 }, 'fuera de la vista, ningún movimiento del gato sigue andando');
    assert.equal(await pagina.evaluar(contarCuadrosDelGato), 0, 'fuera de la vista, la escena no pide cuadros');
    // Al volver, sigue.
    await pagina.evaluar(() => window.scrollTo(0, 0));
    await esperar(300);
    assert.ok((await pagina.evaluar(contarCuadrosDelGato)) > 0, 'al volver a verse, la escena sigue');
  });

  test('los tonos del gato son los del taller de la marca: ninguno se inventa en el dibujo', async () => {
    const leer = (ruta) => readFileSync(join(RAIZ, ruta), 'utf8');
    const icono = JSON.parse(leer('marca/taller/icono-app/paleta.json'));
    const mascota = JSON.parse(leer('marca/taller/gato/paleta.json')).mascota;
    const marca = (nombre) => leer('marca/colores.css').match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`))[1];
    // Otra dirección que la de la prueba anterior, para que la página se vuelva a cargar.
    await pagina.ir(`${servidor.origen}/#/los-tonos-del-gato`);
    await pagina.evaluar(esperarArranque);
    assert.deepEqual(await pagina.evaluar(() => window.TalentoGatoError.paleta), {
      base: icono.gato.claro,
      sombra: mascota.sombra,
      oclusion: mascota.oclusion,
      luz: mascota.luz,
      ojo: marca('cobalto'),
      punto: marca('blanco'),
    });
  });

  test('los ojos del gato son los de los íconos de las apps, en tres cuartos, y el párpado los tapa enteros', async () => {
    // En el ícono, cada ojo es un disco y, encima, su punto blanco.
    const icono = readFileSync(join(RAIZ, 'marca/logo/app/coddvisor-app-iphone-claro.svg'), 'utf8');
    const [disco, blanco] = [...icono.matchAll(/<circle cx="[\d.]+" cy="([\d.]+)" r="([\d.]+)" fill="(#[0-9A-Fa-f]+)"\/>/g)].map(([, y, r, color]) => ({ y: Number(y), r: Number(r), color }));
    assert.ok(disco && blanco, 'el ícono de la app ya no dibuja sus ojos como esta prueba los lee');
    const r = await pagina.evaluar(() => {
      const leer = (el) => ({ x: Number(el.getAttribute('cx')), y: Number(el.getAttribute('cy')), rx: Number(el.getAttribute('rx') ?? el.getAttribute('r')), ry: Number(el.getAttribute('ry') ?? el.getAttribute('r')), color: el.getAttribute('fill') });
      return {
        ojos: [...document.querySelectorAll('.gato-error__ojo')].map(leer),
        puntos: [...document.querySelectorAll('.gato-error__punto')].map(leer),
        // Solo los dos párpados: dentro del grupo va también la luz de la cara, que los pinta.
        parpados: [...document.querySelectorAll('.gato-error__parpados > ellipse')].map(leer),
      };
    });
    assert.equal(r.ojos.length, 2);
    const [cerca, lejos] = r.ojos;
    // El de cerca es el disco del ícono; el de lejos conserva su alto y se angosta, porque la cabeza va girada.
    assert.deepEqual({ y: cerca.y, rx: cerca.rx, ry: cerca.ry, color: cerca.color }, { y: disco.y, rx: disco.r, ry: disco.r, color: disco.color });
    assert.deepEqual({ y: lejos.y, ry: lejos.ry, color: lejos.color }, { y: disco.y, ry: disco.r, color: disco.color });
    assert.ok(lejos.rx < cerca.rx && lejos.rx >= cerca.rx * 0.6, 'el ojo de lejos se angosta, sin perderse');
    assert.ok(lejos.x > cerca.x, 'el gato mira hacia donde camina, a la derecha');
    // Cada punto blanco va arriba a la derecha de su ojo, como en el ícono, y dentro de él.
    r.puntos.forEach((punto, i) => {
      const ojo = r.ojos[i];
      assert.deepEqual({ y: punto.y, color: punto.color }, { y: blanco.y, color: blanco.color });
      assert.ok(punto.x > ojo.x && punto.x + punto.rx < ojo.x + ojo.rx, 'el punto blanco, arriba a la derecha y dentro del ojo');
      assert.ok(punto.rx <= blanco.r);
    });
    // Cerrado, el párpado pasa al ojo por más de una unidad: con menos, queda un anillo oscuro alrededor.
    assert.equal(r.parpados.length, 2);
    r.parpados.forEach((parpado, i) => {
      const ojo = r.ojos[i];
      assert.deepEqual({ x: parpado.x, y: parpado.y }, { x: ojo.x, y: ojo.y });
      assert.ok(parpado.rx - ojo.rx > 1 && parpado.ry - ojo.ry > 1, 'el párpado tapa el ojo entero');
    });
  });

  test('el gato camina en cuatro tiempos: cada pata hace el mismo paso, un cuarto de ciclo después que la anterior', async () => {
    // Otra dirección, no solo otro # : si no, la página no se vuelve a cargar.
    await pagina.ir(`${servidor.origen}/index.html#/la-caminata-del-gato`);
    await pagina.evaluar(esperarArranque);
    await esperar(300);
    const r = await pagina.evaluar(() => ({
      anda: document.querySelector('.gato-error__gato').classList.contains('gato-error__gato--anda'),
      pasos: [...document.querySelectorAll('.gato-error__paso')].map((paso) => {
        const estilo = getComputedStyle(paso);
        return { nombre: estilo.animationName, dura: parseFloat(estilo.animationDuration), espera: parseFloat(estilo.animationDelay) };
      }),
    }));
    assert.ok(r.anda, 'al empezar, el gato camina detrás del ovillo');
    assert.equal(r.pasos.length, 4, 'cuatro patas');
    assert.equal(new Set(r.pasos.map((p) => p.nombre)).size, 1, 'las cuatro hacen el mismo paso');
    const dura = r.pasos[0].dura;
    const fases = r.pasos.map((p) => Math.round((((p.espera % dura) + dura) % dura) / dura * 100) / 100).sort();
    // Con dos fases serían las diagonales juntas: un trote, que es como camina un perro.
    assert.deepEqual(fases, [0, 0.25, 0.5, 0.75]);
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
    // Echado como una hogaza: las patas se meten bajo el cuerpo, y se ven el muslo, las manos y la cola por el piso.
    const echado = await pagina.evaluar(() => ({
      patas: [...document.querySelectorAll('.gato-error__pata')].map((p) => getComputedStyle(p).opacity),
      echado: getComputedStyle(document.querySelector('.gato-error__echado')).opacity,
    }));
    assert.deepEqual(echado, { patas: ['0', '0', '0', '0'], echado: '1' });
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
