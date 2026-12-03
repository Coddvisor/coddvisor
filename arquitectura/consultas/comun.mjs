// Lo que comparten las páginas de consulta («Consultar Skills» y «Consultar stack»).
// Solo usa lo que trae Node: no hace falta instalar nada.
// Los colores salen de marca/colores.css y se copian dentro de la página, así el
// archivo se ve bien abierto suelto y un color cambia en un solo lugar.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const AQUI = dirname(fileURLToPath(import.meta.url));
export const RAIZ = join(AQUI, '..', '..');

export const leerJson = (archivo) => JSON.parse(readFileSync(join(AQUI, archivo), 'utf8'));

export const esc = (texto) =>
  String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
export const fecha = (iso) => {
  const [a, m, d] = iso.split('-').map(Number);
  return `${d}-${MESES[m - 1]}-${a}`;
};
export const hoy = () => new Date().toISOString().slice(0, 10);

export const ruta = (absoluta) => relative(RAIZ, absoluta);

const colores = () => readFileSync(join(RAIZ, 'marca', 'colores.css'), 'utf8');

// Estilos de las dos páginas. Todo color sale de un papel de marca/colores.css.
const ESTILO = `
:root {
  --fuente: "Space Grotesk", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --mono: "Space Mono", ui-monospace, Menlo, Consolas, monospace;
  --radio: 14px;
  --sombra: 0 1px 2px rgb(11 24 65 / 6%), 0 4px 16px rgb(11 24 65 / 6%);
  --ambar-texto: var(--ambar-tostado);
  --linea: var(--borde-fuerte);
}
@media (prefers-color-scheme: dark) {
  :root:not([data-tema="claro"]) { --ambar-texto: var(--ambar); }
}
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; scroll-behavior: smooth; }
body { margin: 0; background: var(--fondo); color: var(--tinta); font: 400 16px/1.55 var(--fuente); }
a { color: var(--enlace); }
code, .mono { font-family: var(--mono); font-size: .86em; }
.envoltura { max-width: 1180px; margin: 0 auto; padding-inline: max(16px, env(safe-area-inset-left, 0px)); }
section { padding: 36px 0 8px; }
h1, h2, h3 { line-height: 1.2; margin: 0; letter-spacing: -.01em; text-wrap: balance; }
h2 { font-size: clamp(1.4rem, 3vw, 1.8rem); margin-bottom: 6px; }
h3 { font-size: 1.02rem; }
.lead { color: var(--texto-2); margin: 0 0 20px; max-width: 74ch; }
.etiqueta-seccion { font: 700 .72rem/1 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--resalte); margin-bottom: 10px; display: block; }

.franja { background: var(--cobalto); color: var(--blanco); padding: 40px 0 34px; position: relative; overflow: hidden; }
.franja::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 6px;
  background: linear-gradient(90deg, var(--cobalto) 0 14%, var(--azul-real) 14% 28%, var(--celeste-oscuro) 28% 42%, var(--celeste) 42% 57%, var(--hielo) 57% 71%, var(--ambar-tostado) 71% 85%, var(--ambar) 85%); }
.marca { font: 700 .78rem/1 var(--mono); letter-spacing: .14em; text-transform: uppercase; opacity: .85; }
.marca b { color: var(--ambar); }
.franja h1 { font-size: clamp(1.9rem, 5.5vw, 3.1rem); margin: 12px 0 10px; }
.franja p { margin: 0; max-width: 70ch; color: rgb(255 255 255 / 86%); font-size: 1.05rem; }
.franja .fecha { margin-top: 14px; font: 400 .82rem var(--mono); color: rgb(255 255 255 / 70%); }

.cifras { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.cifra { background: var(--tarjeta); border: 1px solid var(--borde); border-radius: var(--radio); padding: 14px 16px; box-shadow: var(--sombra); }
.cifra .n { font: 700 2rem/1 var(--fuente); display: block; }
.cifra .t { color: var(--texto-2); font-size: .9rem; display: block; margin-top: 6px; }

.chip { display: inline-flex; align-items: center; gap: 6px; font: 600 .78rem/1.2 var(--fuente); padding: 4px 9px; border-radius: 999px; border: 1px solid var(--borde); background: var(--superficie); color: var(--texto-2); white-space: nowrap; }
button.chip { cursor: pointer; }
button.chip[aria-pressed="true"] { background: var(--cobalto); border-color: var(--cobalto); color: var(--blanco); }
@media (prefers-color-scheme: dark) { :root:not([data-tema="claro"]) button.chip[aria-pressed="true"] { background: var(--azul-real); border-color: var(--azul-real); } }
.filtros { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 0 0 14px; }
.filtros .rotulo { font: 700 .72rem/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--texto-3); margin-right: 4px; }
.buscar { font: 400 1rem var(--fuente); padding: 10px 14px; border-radius: 10px; border: 1px solid var(--borde-fuerte); background: var(--tarjeta); color: var(--tinta); width: min(420px, 100%); }
.buscar:focus-visible, button:focus-visible, a:focus-visible { outline: 3px solid var(--celeste); outline-offset: 2px; }

table.tabla { width: 100%; border-collapse: collapse; background: var(--tarjeta); border: 1px solid var(--borde); border-radius: var(--radio); overflow: hidden; font-size: .93rem; }
.tabla th, .tabla td { text-align: left; padding: 9px 12px; border-bottom: 1px solid var(--borde); vertical-align: top; }
.tabla th { font: 700 .72rem/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--texto-3); background: var(--superficie); }
.tabla tr:last-child td { border-bottom: 0; }
.desliza { overflow-x: auto; }
.pie { color: var(--texto-3); font-size: .85rem; padding: 34px 0 48px; }
.oculto { display: none !important; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } * { transition: none !important; } }
`;

export function pagina({ titulo, descripcion, cuerpo, estiloPropio = '', guion = '' }) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap">
<style>
/* Copiado de marca/colores.css al generar la página. */
${colores()}
</style>
<style>${ESTILO}${estiloPropio}</style>
</head>
<body>
${cuerpo}
${guion ? `<script>${guion}</script>` : ''}
</body>
</html>
`;
}

export function franja({ titulo, texto, generado, fuente }) {
  return `<header class="franja"><div class="envoltura">
  <div class="marca">Codd<b>v</b>isor</div>
  <h1>${esc(titulo)}</h1>
  <p>${esc(texto)}</p>
  <div class="fecha">Generado el ${esc(fecha(generado))}  |  Fuente: ${esc(fuente)}</div>
</div></header>`;
}

export function guardar(nombre, html) {
  const destino = join(AQUI, nombre);
  writeFileSync(destino, html);
  return ruta(destino);
}
