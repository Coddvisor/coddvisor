// Configuración del sitio. Astro arma páginas HTML estáticas: al visitante no le llega
// ningún programa extra, solo HTML, CSS y el sitio.js de siempre.
import { defineConfig } from 'astro/config';
// Sätteri es el programa con el que Astro 7 convierte el markdown de los artículos en HTML. Viene
// con Astro: package.json lo nombra en la misma versión que pide Astro (pruebas/tablas.test.mjs).
import { satteri } from '@astrojs/markdown-satteri';

// Cada tabla de un artículo (src/articulos/*.md) sale dentro de una caja que se desliza de lado:
// <div class="tabla-caja"><table>…</table></div>. Una tabla más ancha que la columna se mueve
// dentro de su caja en el celular, sin mover la página. Una tabla que cabe se ve igual que sin la
// caja. El estilo de la caja está en public/estilos.css (.tabla-caja).
export const envolverTablas = {
  name: 'envolver-tablas',
  element: {
    filter: ['table'],
    visit(tabla, ctx) {
      // Una tabla que ya está en su caja (escrita a mano en el markdown) no se envuelve otra vez.
      const padre = ctx.parent(tabla);
      const clases = [].concat(padre?.properties?.className ?? []);
      if (padre?.tagName === 'div' && clases.includes('tabla-caja')) return;
      ctx.wrapNode(tabla, { type: 'element', tagName: 'div', properties: { className: ['tabla-caja'] }, children: [] });
    },
  },
};

export default defineConfig({
  site: 'https://www.coddvisor.com',
  // El HTML sale tal cual lo escribimos (con sus comentarios y saltos de línea),
  // para que cualquiera pueda leer el código de la página publicada.
  compressHTML: false,
  // Cada página se publica como /producto/ y no como /producto.html.
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  markdown: { processor: satteri({ hastPlugins: [envolverTablas] }) },
});
