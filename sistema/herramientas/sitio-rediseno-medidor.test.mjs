// El medidor en vivo de la maqueta del rediseño del sitio
// (prototipos/sitio-rediseno/medir/medidor.js).
//
// Tarea 1 de prototipos/sitio-rediseno/tareas.md. Cuenta, en la página abierta,
// lo que miden los criterios 3 a 14 de la especificación: los tamaños de letra,
// los espacios, las curvaturas de esquina, las sombras, las animaciones que
// corren (a la vista y fuera de ella), las que mueven sombra, desenfoque o
// fondo, las duraciones, los anchos donde cambia el diseño, los objetivos de
// toque, los botones ámbar y el alto en pantallas.
//
// La prueba abre una página de ejemplo en un Chrome del ancho de un celular
// (375 por 812) cuyas cifras se conocen por construcción: no depende del sitio
// de hoy, que cambia. Falla si el medidor cuenta distinto de lo que tiene la
// página, o si deja la página donde estaba.
//
// La portada de hoy se mide aparte, con prototipos/sitio-rediseno/medir/portada-actual.mjs.
//
// Necesita Chrome (navegador-de-prueba.mjs).

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { abrirChrome, servirCarpeta } from './navegador-de-prueba.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const MEDIDOR = readFileSync(join(RAIZ, 'prototipos/sitio-rediseno/medir/medidor.js'), 'utf8');

// Todo va en posición absoluta y sin márgenes por defecto, para que las cifras
// salgan de lo que está escrito aquí y no de las reglas del navegador.
const PAGINA = `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Página de ejemplo del medidor</title>
<style>
:root { --ambar: #FF8F1F; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font: 16px/1.4 sans-serif; height: 4000px; position: relative; }
button, a { font: inherit; }
h1 { position: absolute; top: 10px; left: 10px; font-size: 32px; text-shadow: 0 1px 2px #000; }
p { position: absolute; top: 60px; left: 10px; font-size: 16px; padding: 16px; }
small { position: absolute; top: 120px; left: 10px; display: block; font-size: 12px; padding: 8px; }
.a { position: absolute; top: 160px; left: 10px; width: 80px; height: 40px; margin: 24px; border-radius: 4px; box-shadow: 0 2px 4px #0003; }
.b { position: absolute; top: 160px; left: 150px; width: 80px; height: 40px; border-radius: 12px; box-shadow: 0 2px 4px #0003; }
.pil { position: absolute; top: 260px; left: 10px; width: 80px; height: 24px; border-radius: 9999px; display: flex; gap: 12px; padding: 10px; }
.l1 { position: absolute; top: 320px; left: 10px; width: 20px; height: 20px; background: #000; animation: giro 2s linear infinite; }
.l2 { position: absolute; top: 320px; left: 60px; width: 20px; height: 20px; background: #000; animation: giro 2s linear infinite; }
.l3 { position: absolute; top: 3000px; left: 10px; width: 20px; height: 20px; background: #000; animation: giro 3s linear infinite; }
.s1 { position: absolute; top: 380px; left: 10px; width: 20px; height: 20px; animation: brillo 1.2s 1000; }
.s2 { position: absolute; top: 380px; left: 60px; width: 20px; height: 20px; animation: borroso 1.2s 1000; }
.t1 { position: absolute; top: 440px; left: 10px; width: 20px; height: 20px; transition: opacity .15s; }
.t2 { position: absolute; top: 440px; left: 60px; width: 20px; height: 20px; transition: transform .2s; }
.centrado { position: relative; width: 100px; height: 10px; margin: 0 auto; }
.peq { position: absolute; top: 500px; left: 10px; display: inline-block; width: 20px; height: 20px; }
.btn { position: absolute; left: 10px; width: 44px; height: 44px; border: 0; background: rgb(255, 143, 31); }
#boton { top: 560px; }
.enlace-btn { top: 620px; left: 100px; width: 48px; height: 48px; display: block; background: rgb(255, 143, 31); }
#lejos { top: 3040px; width: 48px; height: 48px; display: block; background: rgb(255, 143, 31); }
@keyframes giro { to { transform: rotate(1turn); } }
@keyframes brillo { from { box-shadow: 0 0 0 #000; } to { box-shadow: 0 0 8px #000; } }
@keyframes borroso { from { filter: blur(0); } to { filter: blur(4px); } }
@media (min-width: 600px) { .a { opacity: 1; } }
@media (min-width: 900px) { .a { opacity: 1; } }
@media (max-width: 599px) { .a { opacity: 1; } }
</style>
<h1>Título</h1>
<p>Texto</p>
<small>Chico</small>
<div class="centrado"></div>
<div class="a"></div><div class="b"></div><div class="pil"></div>
<div class="l1"></div><div class="l2"></div><div class="l3"></div>
<div class="s1"></div><div class="s2"></div>
<div class="t1"></div><div class="t2"></div>
<a class="peq" href="#x"></a>
<button class="btn" id="boton">Ok</button>
<a class="btn enlace-btn" href="#y">Ir</a>
<a class="btn" id="lejos" href="#z">Lejos</a>
`;

describe('el medidor en vivo del rediseño del sitio', () => {
  let carpeta;
  let servidor;
  let pagina;
  let medida;

  before(async () => {
    carpeta = mkdtempSync(join(tmpdir(), 'coddvisor-medidor-'));
    writeFileSync(join(carpeta, 'index.html'), PAGINA);
    servidor = await servirCarpeta(carpeta);
    pagina = await abrirChrome({ ancho: 375, alto: 812 });
    await pagina.ir(`${servidor.origen}/`);
    medida = await pagina.evaluar((fuente) => (0, eval)(fuente), MEDIDOR);
  });

  after(async () => {
    await pagina?.cerrar();
    await servidor?.cerrar();
    if (carpeta) rmSync(carpeta, { recursive: true, force: true });
  });

  test('criterio 3: cuenta los tamaños de letra distintos y los de menos de 13 px', () => {
    assert.deepEqual(medida.tamanosDeLetra.lista, [12, 16, 32]);
    assert.equal(medida.tamanosDeLetra.distintos, 3);
    assert.equal(medida.tamanosDeLetra.menoresDe13, 1);
  });

  test('criterio 5: un margen automático, que solo centra, no es un espacio escrito', () => {
    assert.ok(!medida.espacios.lista.includes(137.5), 'contó el margen que sale de centrar con auto');
  });

  test('criterio 5: cuenta los espacios distintos y dice cuáles no son de la escala', () => {
    assert.deepEqual(medida.espacios.lista, [8, 10, 12, 16, 24]);
    assert.equal(medida.espacios.distintos, 5);
    assert.deepEqual(medida.espacios.fueraDeLaEscala, [10]);
  });

  test('criterio 6: cuenta las curvaturas de esquina distintas, y la píldora es una sola', () => {
    assert.equal(medida.esquinas.distintas, 3);
    assert.deepEqual(medida.esquinas.lista, [4, 12, 'píldora']);
  });

  test('criterio 7: cuenta las piezas con sombra en reposo', () => {
    assert.equal(medida.sombras.piezas, 3);
  });

  test('criterio 9: cuenta los bucles que corren a la vista a la vez (el máximo del recorrido)', () => {
    assert.equal(medida.animaciones.infinitasEnVistaMax, 2);
  });

  test('criterio 8: cuenta los bucles distintos que siguen corriendo mientras no se ven', () => {
    // Los tres bucles de la página corren sin parar: cada uno queda fuera de la vista en algún punto.
    assert.equal(medida.animaciones.infinitasFueraDeVista, 3);
  });

  test('criterio 10: cuenta las animaciones de sombra, desenfoque o fondo', () => {
    assert.equal(medida.animaciones.deSombraDesenfoqueFondo, 2);
  });

  test('criterio 11: cuenta las duraciones distintas, de animaciones y de transiciones', () => {
    assert.deepEqual(medida.duraciones.listaEnMs, [150, 200, 1200, 2000, 3000]);
    assert.equal(medida.duraciones.distintas, 5);
  });

  test('criterio 12: cuenta los anchos distintos donde cambia el diseño', () => {
    assert.deepEqual(medida.anchosDeCorte.lista, [599, 600, 900]);
    assert.equal(medida.anchosDeCorte.distintos, 3);
  });

  test('criterio 13: cuenta los objetivos de toque de menos de 24 px y los botones de menos de 48 px', () => {
    assert.equal(medida.objetivos.menosDe24, 1);
    assert.equal(medida.objetivos.botonesMenosDe48, 1);
  });

  test('criterio 14: cuenta los botones ámbar que se ven a la vez, con el color que dice la marca', () => {
    assert.equal(medida.botonesAmbarMax, 2);
  });

  test('criterio 1: dice el alto de la página en pantallas de 812 px', () => {
    assert.equal(medida.pagina.ancho, 375);
    assert.equal(medida.pagina.alto, 812);
    assert.equal(medida.pagina.altoEnPantallas, 4.9);
  });

  test('solo lee: deja la página arriba, donde estaba', async () => {
    const donde = await pagina.evaluar(() => window.scrollY);
    assert.equal(donde, 0);
  });

  test('si la marca no dice cuál es el ámbar, no inventa uno: lo avisa', async () => {
    const sinAmbar = await pagina.evaluar((fuente) => {
      document.documentElement.style.removeProperty('--ambar');
      document.head.insertAdjacentHTML('beforeend', '<style>:root{--ambar:initial}</style>');
      return (0, eval)(fuente);
    }, MEDIDOR);
    assert.equal(sinAmbar.botonesAmbarMax, null);
    assert.match(sinAmbar.avisos.join(' '), /ámbar/);
  });
});
