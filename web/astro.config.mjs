// Configuración del sitio. Astro arma páginas HTML estáticas: al visitante no le llega
// ningún programa extra, solo HTML, CSS y el sitio.js de siempre.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
// Sätteri es el programa con el que Astro 7 convierte el markdown de los artículos en HTML. Viene
// con Astro: package.json lo nombra en la misma versión que pide Astro (pruebas/tablas.test.mjs).
import { satteri } from '@astrojs/markdown-satteri';

// Cada tabla de un artículo (src/articulos/*.md) sale dentro de una caja que se desliza de lado:
// <div class="tabla-caja"><table>…</table></div>. Una tabla más ancha que la columna se mueve
// dentro de su caja en el celular, sin mover la página. Una tabla que cabe se ve igual que sin la
// caja. El estilo de la caja está en public/estilos.css (.tabla-caja).
// Sätteri deja pasar tal cual el HTML escrito a mano en el markdown: este paso no lo ve. Una tabla
// escrita en HTML va en su caja a mano; una tabla de markdown, nunca, porque saldría en dos cajas.
// pruebas/tablas.test.mjs falla en los dos casos.
export const envolverTablas = {
  name: 'envolver-tablas',
  element: {
    filter: ['table'],
    visit(tabla, ctx) {
      ctx.wrapNode(tabla, { type: 'element', tagName: 'div', properties: { className: ['tabla-caja'] }, children: [] });
    },
  },
};

// «S/» y su número van siempre en la misma línea, y el número y su «%» también. En el celular,
// «vendió S/ 2,800» se partía en «vendió S/» al final de una línea y «2,800» al principio de la
// otra, y «el 25 %» en «el 25» y «%». Al terminar de armar el sitio, ese espacio pasa a ser uno que
// no se parte (&nbsp;), en todas las páginas: las guías, sus encabezados y fuentes, y las
// herramientas. Así nadie tiene que acordarse de escribirlo en cada guía.
// Solo se cambia el texto que se lee. No se tocan las etiquetas ni sus atributos (un valor de
// formulario no cambia), ni lo que va dentro de <script>, <style>, <textarea>, <pre> o <code>.
// Lo que las calculadoras escriben en el navegador, con sitio.js o public/herramientas/, no pasa
// por aquí. pruebas/con-su-numero.test.mjs cuida todo esto.
// Los símbolos de moneda que escriben las guías: los soles y, en la de Yape y Plin, los dólares.
// Una guía con otra moneda suma aquí su símbolo.
export const MONEDAS = ['S/', 'US$'];
const SIN_TOCAR = /<(script|style|textarea|pre|code)\b[\s\S]*?<\/\1\s*>/gi;
const literal = (texto) => texto.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
// Un símbolo pegado a una letra no es moneda: «US/ 5» no tiene soles.
const MONEDA_Y_ESPACIO = new RegExp(`(?<![\\w/$])(${MONEDAS.map(literal).join('|')})[ \\t\\r\\n]+`, 'g');
const CIFRA_Y_ESPACIO = /(\d)[ \t\r\n]+%/g;
const unirEnTexto = (trozo) =>
  trozo.split(/(<[^>]*>)/).map((parte, i) => (i % 2 ? parte
    : parte.replace(MONEDA_Y_ESPACIO, '$1&nbsp;').replace(CIFRA_Y_ESPACIO, '$1&nbsp;%'))).join('');

export function unirConSuNumero(html) {
  let salida = '';
  let desde = 0;
  for (const bloque of html.matchAll(SIN_TOCAR)) {
    salida += unirEnTexto(html.slice(desde, bloque.index)) + bloque[0];
    desde = bloque.index + bloque[0].length;
  }
  return salida + unirEnTexto(html.slice(desde));
}

const paginasHtml = (carpeta) =>
  readdirSync(carpeta, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? paginasHtml(join(carpeta, e.name)) : e.name.endsWith('.html') ? [join(carpeta, e.name)] : []);

export const unirAlArmar = {
  name: 'con-su-numero',
  hooks: {
    'astro:build:done': ({ dir, logger }) => {
      let cambiadas = 0;
      for (const archivo of paginasHtml(fileURLToPath(dir))) {
        const antes = readFileSync(archivo, 'utf8');
        const despues = unirConSuNumero(antes);
        if (despues !== antes) {
          writeFileSync(archivo, despues);
          cambiadas++;
        }
      }
      logger.info(`«S/» y «%» quedaron junto a su número en ${cambiadas} ${cambiadas === 1 ? 'página' : 'páginas'}.`);
    },
  },
};

export default defineConfig({
  site: 'https://www.coddvisor.com',
  integrations: [unirAlArmar],
  // El HTML sale tal cual lo escribimos (con sus comentarios y saltos de línea),
  // para que cualquiera pueda leer el código de la página publicada.
  compressHTML: false,
  // Cada página se publica como /producto/ y no como /producto.html.
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  markdown: { processor: satteri({ hastPlugins: [envolverTablas] }) },
});
