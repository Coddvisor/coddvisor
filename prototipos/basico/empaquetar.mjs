// Arma la maqueta en un solo HTML (estilos, scripts y logos adentro), para
// verla en una página publicada sin servidor. Uso, desde la raíz del repositorio:
//   node prototipos/basico/empaquetar.mjs <salida.html> [carpeta de la maqueta] [página]
// Sin carpeta arma esta; con prototipos/basico-amigable arma la versión amigable.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = process.argv[3] ? resolve(process.argv[3]) : dirname(fileURLToPath(import.meta.url));
const salida = resolve(process.argv[2] || join(aqui, 'maqueta.html'));
let html = readFileSync(join(aqui, process.argv[4] || 'index.html'), 'utf8');
const leer = (ruta) => readFileSync(join(aqui, ruta), 'utf8');

html = html.replace(/<link rel="stylesheet" href="((?!https)[^"]+)">/g, (_, ruta) => `<style>\n${leer(ruta)}\n</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, ruta) => `<script>\n${leer(ruta).replace(/<\/script/gi, '<\\/script')}\n</script>`);
html = html.replace(/<link rel="icon"[^>]*>/, '');
html = html.replace(/\.\.\/\.\.\/marca\/logo\/([a-z-]+\.svg)/g, (_, archivo) => `data:image/svg+xml;base64,${Buffer.from(leer(`../../marca/logo/${archivo}`)).toString('base64')}`);
// Las imágenes propias de la maqueta (personajes/…) también van adentro.
html = html.replace(/(["'(])(personajes\/[a-z0-9\/-]+\.(webp|png|jpg|svg))/g, (_, antes, ruta, ext) => `${antes}data:image/${{ jpg: 'jpeg', svg: 'svg+xml' }[ext] || ext};base64,${readFileSync(join(aqui, ruta)).toString('base64')}`);
html = html.replace('<title>', '<title>').replace('</title>', '</title>\n  <meta name="claude:search" content="Maqueta navegable del plan Básico sin RUC de Coddvisor para una bodega de ejemplo, con colores por sección, íconos en baldosas y botones con relieve en la versión amigable. Se abre y se cierra la caja, se anotan gastos y compras y se ven los productos. Sistema de punto de venta para un negocio pequeño, con datos de ejemplo.">');
writeFileSync(salida, html);
console.log(`Listo: ${salida} (${Math.round(html.length / 1024)} KB)`);
