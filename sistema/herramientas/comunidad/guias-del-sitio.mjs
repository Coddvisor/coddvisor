// Las guías que publica el sitio, leídas de sus propios archivos.
//
// Promete: una lista con cada guía del sitio (los artículos de src/articulos y
// las guías de las herramientas de src/datos/herramientas.ts, en Coddvisor/web):
// su código, su dirección, su título, el tema de la comunidad donde quedan sus
// preguntas y la fecha en que se verificó contra la norma (null si no es una
// guía legal).
// Asume: los archivos del sitio dicen su `categoria` con el nombre exacto de un
// tema de src/datos/temas.ts. El sitio mismo no se publica si no es así.
// Lee la copia del sitio que da herramientas/sitio.mjs.
// Falla con un mensaje que dice qué archivo corregir; nunca adivina.
//
// Lo usan el programa que arma las migraciones de la carga del equipo
// (armar-carga.mjs) y su revisión de lo que cambió en el sitio.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { carpetaDelSitio } from '../sitio.mjs';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const CODIGO = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Un valor del encabezado de un artículo: `clave: "valor"` en su propia línea.
function delEncabezado(encabezado, clave, archivo) {
  const linea = encabezado.split('\n').find((l) => l.startsWith(`${clave}:`));
  if (linea === undefined) return null;
  const valor = linea.slice(clave.length + 1).trim();
  const m = /^"(.*)"$/.exec(valor);
  if (m === null) throw new Error(`${archivo}: «${clave}» va entre comillas dobles.`);
  return m[1];
}

// Los temas: cada `nombre` con su `id`, en el orden del archivo.
export function leerTemas(texto) {
  const temas = new Map();
  for (const m of texto.matchAll(/nombre:\s*'([^']+)',\s*id:\s*'([a-z]+)'/g)) temas.set(m[1], m[2]);
  if (temas.size === 0) throw new Error('src/datos/temas.ts del sitio: no se encontró ningún tema.');
  return temas;
}

function temaDe(temas, categoria, archivo) {
  const tema = temas.get(categoria);
  if (tema === undefined) throw new Error(`${archivo}: la categoría «${categoria}» no es un tema de src/datos/temas.ts del sitio.`);
  return tema;
}

function fechaOVacia(valor, archivo) {
  if (valor === null || valor === undefined) return null;
  if (!FECHA.test(valor)) throw new Error(`${archivo}: «verificada» va como AAAA-MM-DD.`);
  return valor;
}

// Un artículo: su encabezado entre las dos primeras líneas «---».
export function leerArticulo(nombre, texto, temas) {
  const archivo = `src/articulos/${nombre} del sitio`;
  const m = /^---\n([\s\S]*?)\n---\n/.exec(texto);
  if (m === null) throw new Error(`${archivo}: no tiene encabezado.`);
  const codigo = nombre.replace(/\.md$/, '');
  if (!CODIGO.test(codigo)) throw new Error(`${archivo}: el nombre no sirve de código.`);
  const titulo = delEncabezado(m[1], 'titulo', archivo);
  const categoria = delEncabezado(m[1], 'categoria', archivo);
  if (titulo === null || categoria === null) throw new Error(`${archivo}: le falta «titulo» o «categoria».`);
  return {
    codigo,
    ruta: `/blog/${codigo}/`,
    titulo,
    tema: temaDe(temas, categoria, archivo),
    verificada: fechaOVacia(delEncabezado(m[1], 'verificada', archivo), archivo),
  };
}

// Las herramientas: cada objeto de la lista, con su `href`, su `guia` (el
// título de su guía), su `categoria` y, si es legal, su `verificada`.
export function leerHerramientas(texto, temas) {
  const archivo = 'src/datos/herramientas.ts del sitio';
  const inicio = texto.indexOf('export const herramientas');
  if (inicio < 0) throw new Error(`${archivo}: no se encontró la lista de herramientas.`);
  const lista = texto.slice(inicio, texto.indexOf('\n];', inicio));
  const guias = [];
  for (const bloque of lista.split(/\n {2}\{\n/).slice(1)) {
    const campo = (clave) => /'([^']*)'/.exec(bloque.split('\n').find((l) => l.trim().startsWith(`${clave}:`)) ?? '')?.[1] ?? null;
    const href = campo('href');
    const titulo = campo('guia');
    const categoria = campo('categoria');
    if (href === null || titulo === null || categoria === null) throw new Error(`${archivo}: a una herramienta le falta href, guia o categoria.`);
    const m = /^\/herramientas\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/.exec(href);
    if (m === null) throw new Error(`${archivo}: «${href}» no es una dirección de herramienta.`);
    guias.push({ codigo: m[1], ruta: href, titulo, tema: temaDe(temas, categoria, archivo), verificada: fechaOVacia(campo('verificada'), archivo) });
  }
  if (guias.length === 0) throw new Error(`${archivo}: no se encontró ninguna herramienta.`);
  return guias;
}

// Todas las guías del sitio, ordenadas por su dirección. Dos con el mismo código
// no pueden ir a la comunidad: el código es la clave de su catálogo.
export function guiasDelSitio(web = carpetaDelSitio('src')) {
  const temas = leerTemas(readFileSync(join(web, 'datos/temas.ts'), 'utf8'));
  const articulos = readdirSync(join(web, 'articulos')).filter((n) => n.endsWith('.md')).sort()
    .map((n) => leerArticulo(n, readFileSync(join(web, 'articulos', n), 'utf8'), temas));
  const herramientas = leerHerramientas(readFileSync(join(web, 'datos/herramientas.ts'), 'utf8'), temas);
  const todas = [...articulos, ...herramientas].sort((a, b) => a.ruta.localeCompare(b.ruta));
  const vistos = new Set();
  for (const g of todas) {
    if (vistos.has(g.codigo)) throw new Error(`Dos guías del sitio tienen el código «${g.codigo}»: el catálogo de la comunidad necesita uno por guía.`);
    vistos.add(g.codigo);
  }
  return todas;
}
