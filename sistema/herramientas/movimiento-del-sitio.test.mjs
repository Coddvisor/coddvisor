// Un acuerdo con el sitio (herramientas/acuerdos-con-el-sitio.mjs): los tiempos y la
// curva de movimiento son los mismos en los dos lados (EX-17, EX-20).
//
// Promete, sobre las hojas y los estilos escritos en las páginas del sitio:
// - cada --duracion-* y --curva-* que define existe en diseno/medidas.css con el
//   mismo valor;
// - cada uno que usa, con var(), lo define: borrar una definición no pasa callado.
// El sistema puede tener alguno que el sitio no use: uno nuevo entra aquí primero y
// el sitio lo copia después.
//
// No mira lo que un programa escriba al correr, ni un tiempo suelto dentro de una
// transición: eso lo cuidan las pruebas del propio sitio.
//
// Cambiar un valor pide dos solicitudes, como todo acuerdo
// (arquitectura/propuestas/sitio-en-su-repositorio.md): la de aquí cambia
// medidas.css y hace que esta prueba acepte también el valor viejo; unida esa, el
// sitio copia el nuevo, y recién entonces se quita el viejo de aquí.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, test } from 'node:test';
import { carpetaDelSitio } from './sitio.mjs';

const MEDIDAS = new URL('../diseno/medidas.css', import.meta.url);
/** Donde el sitio escribe estilos: sus hojas sueltas y las de sus componentes y páginas. */
const CARPETAS_DEL_SITIO = ['public', 'src'];
const CON_ESTILOS = /\.(css|astro|html)$/;

/**
 * Los trozos de CSS de un archivo, sin sus comentarios. De una página solo se leen
 * <style> y style="…": fuera de ahí, un «/*» de su programa (una ruta con comodín)
 * se tomaría por el comienzo de un comentario y taparía media página.
 */
const trozosDeCss = (ruta, texto) =>
  (ruta.endsWith('.css')
    ? [texto]
    : [...texto.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>|\sstyle=(?:"([^"]*)"|'([^']*)')/g)].map((m) => m[1] ?? m[2] ?? m[3])
  ).map((css) => css.replace(/\/\*[\s\S]*?\*\//g, ''));

// El nombre va al principio de una declaración: «.mapa--curva-norte:hover» es una clase.
const DEFINE = /(?:^|[;{])\s*(--(?:duracion|curva)-[^\s:;{}()]+)\s*:([^;{}]*)/g;
const USA = /var\(\s*(--(?:duracion|curva)-[^\s,()]+)/g;

/** Las medidas que define un CSS: [nombre, valor]. «200 ms» no es «200ms»: el navegador no lo entiende. */
const definiciones = (css) =>
  [...css.matchAll(DEFINE)].map(([, nombre, valor]) => [nombre, valor.trim().replace(/\s*([(),])\s*/g, '$1')]);

/** Lo que le falta o le sobra al sitio frente al sistema. `archivos` es [ruta, texto]. */
function diferencias(archivos, delSistema) {
  const trozos = archivos.flatMap(([ruta, texto]) => trozosDeCss(ruta, texto).map((css) => [ruta, css]));
  const definidas = new Set(trozos.flatMap(([, css]) => definiciones(css).map(([nombre]) => nombre)));
  return trozos.flatMap(([ruta, css]) => [
    ...definiciones(css)
      .filter(([nombre, valor]) => delSistema.get(nombre) !== valor)
      .map(([nombre, valor]) => `${ruta}: ${nombre}: ${valor} (el sistema dice ${delSistema.get(nombre) ?? 'que no existe'})`),
    ...[...css.matchAll(USA)]
      .filter(([, nombre]) => !definidas.has(nombre))
      .map(([, nombre]) => `${ruta}: usa ${nombre} y ninguna hoja del sitio lo define`),
  ]);
}

describe('los tiempos de movimiento del sitio son los del sistema (EX-17, EX-20)', () => {
  // La revisión misma, con hojas de muestra: se sabe que ve la falla aunque el sitio de hoy no la tenga.
  test('la revisión ve cada forma de separarse y no se confunde con lo que no es CSS', () => {
    const sistema = new Map([['--duracion-panel', '200ms'], ['--curva-salida', 'cubic-bezier(0.2,0.8,0.2,1)']]);
    const base = ['base.css', ':root { --duracion-panel: 200ms; --curva-salida: cubic-bezier(0.2, 0.8, 0.2, 1) }'];
    const conBase = (ruta, texto) => diferencias([base, [ruta, texto]], sistema).length;

    assert.equal(conBase('a.css', '/* --duracion-panel: 1s */ .mapa--curva-norte:hover { color: red }'), 0);
    assert.equal(conBase('a.astro', '<!-- --duracion-panel: 1s -->\n// --duracion-panel: 1s\n<p>texto</p>'), 0);
    assert.equal(conBase('a.css', '@media (min-width: 1px) { :root{--duracion-panel:240ms} }'), 1);
    assert.equal(conBase('a.css', '.a { --duracion-panel: 200 ms }'), 1);
    assert.equal(conBase('a.css', '.a { --duracion-lenta: 200ms }'), 1);
    assert.equal(conBase('a.astro', "---\nimport.meta.glob('../*.md')\n---\n<div style=\"--duracion-panel:900ms\"></div>\n<style>/* fin */</style>"), 1);
    assert.equal(conBase('a.astro', '<style is:global>:global(:root){--duracion-panel:900ms}</style>'), 1);
    assert.equal(diferencias([['a.css', '.a { transition-duration: var(--duracion-panel, 900ms) }']], sistema).length, 1);
  });

  test('el sitio define y usa solo los tiempos y la curva de diseno/medidas.css', () => {
    const raiz = carpetaDelSitio();
    const delSistema = new Map(definiciones(trozosDeCss('medidas.css', readFileSync(MEDIDAS, 'utf8'))[0]));
    const archivos = CARPETAS_DEL_SITIO.flatMap((carpeta) =>
      readdirSync(join(raiz, carpeta), { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && CON_ESTILOS.test(e.name))
        .map((e) => join(e.parentPath, e.name)))
      .map((ruta) => [relative(raiz, ruta), readFileSync(ruta, 'utf8')]);
    const nombres = archivos.flatMap(([ruta, texto]) => trozosDeCss(ruta, texto).flatMap((css) => definiciones(css).map(([n]) => n)));
    // Sin esto, un sitio que movió sus medidas a otro lado pasaría sin haber comparado nada.
    assert.ok(nombres.some((n) => n.startsWith('--duracion-')), 'no se encontraron los tiempos del sitio');
    assert.ok(nombres.some((n) => n.startsWith('--curva-')), 'no se encontró la curva del sitio');
    assert.deepEqual(diferencias(archivos, delSistema), []);
  });
});
