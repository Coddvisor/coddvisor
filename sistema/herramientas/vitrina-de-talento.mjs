// Copia a producción los estilos de la vitrina de Talento: la portada y la
// lista de avisos, tal como las dibuja la maqueta del rediseño.
//
// La fundadora pidió el 7-dic-2026 que producción (prototipos/talento) sea
// idéntica a la maqueta (prototipos/talento-rediseno), no parecida. Copiar a
// mano cada regla se desvía con el primer cambio de la maqueta; por eso esta
// herramienta toma de prototipos/talento-rediseno/estilo.css las reglas de las
// piezas de la vitrina y las escribe en prototipos/talento/vitrina.css, entre
// dos marcas. Lo que está fuera de las marcas (la cabecera y lo que solo
// producción necesita) se escribe a mano.
//
// Cómo copia:
// - Solo las reglas cuyas clases son todas piezas de la vitrina (CLASES), y
//   las reglas de base de la maqueta, las que no llevan clase (letras,
//   títulos, enlaces, el foco, los temas).
// - Pone «.vitrina » delante de cada selector, para no tocar las pantallas de
//   producción que todavía no se rehacen (etapas 2b, 2c y 3).
// - Los cortes de pantalla de la maqueta (@container app) son aquí cortes de
//   la ventana (@media): en producción la aplicación ocupa toda la ventana.
// - Las animaciones llevan «v-» delante, para no chocar con las de producción.
//
// Uso, desde sistema/: node herramientas/vitrina-de-talento.mjs
// La prueba vitrina-de-talento.test.mjs falla si la copia quedó vieja.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
export const MAQUETA = `${RAIZ}prototipos/talento-rediseno/estilo.css`;
export const VITRINA = `${RAIZ}prototipos/talento/vitrina.css`;
export const DESDE = '/* ---------- Copia de la maqueta: la escribe sistema/herramientas/vitrina-de-talento.mjs, no se edita a mano ---------- */';
export const HASTA = '/* ---------- Fin de la copia ---------- */';

/** Las piezas de la vitrina, con los nombres de clase de la maqueta. */
export const CLASES = new Set(`btn btn-1 btn-2 btn-3 btn-chico btn-ancho btn-ico enlace ic ic-16 ic-24 entrada con-ico oculto suave medio
chico peso rotulo nw pildoras pildoras__marca cuenta fichas ficha-t avatar avatar-40 pagina cifra tarjeta etiqueta ok aviso marca etiquetas
estado neutro error sello-mini banda-v banda-v__dentro portada-v portada-v__rejilla portada-v__texto bajada buscador resalte flota flota__cab
flota__cuerpo flota__pago flota__pie msg pasos-h h a cifras-v que-busca filtros-fila resultado maestro lista-av av av__pago av__puesto
av__resumen av__neg av__meta av__senal av__acc det det__cab det__pago det__resumen fotos foto dibujo pie-det fin det-lado neg-mini vacio ojo
con-sello sello-franja ocultar-cel solo-cel lejos campo rotulo-campo ayuda prefijo casilla bloque bloques bl escalera req tareas sellos
fichas-casillas panel panel__enc panel__cuerpo panel__pie velo cerrando rejilla-av
pagina-angosta volver aviso-s info espejo persona-f doble dato datos bloque__enc zona-caja mapa mapa-fondo mapa-calles mapa-zona
mapa-escala opcion-sede caminos
enc enc__bajada enc__acciones barra-meta tarjeta-plana lista fila-p fila-p__fin sigue hitos-mini
dos-col pegado hitos hito hito__punto chat chat__msgs chat__escribir plantillas mio sistema enlace-peligro fila-botones
fila-c cuadro grande soltar encima trabajos trabajo doc doc__acc lista-sedes sede-fila__nom pagina-entrar o-sep fila-ayuda fila-boton avatar-56 como error-campo rejilla-2
acciones accion principal cifras cifra-c pendiente mini-cifras tabla-caja tabla-scroll tabla num der cuenta-t menu menu__titulo
dialogo opciones lee
no-existe no-existe__escena no-existe__texto no-existe__nota gato-error gato-error__piso gato-error__hilo gato-error__ovillo gato-error__bola
gato-error__vueltas gato-error__gato gato-error__giro gato-error__svg gato-error__sombra gato-error__arriba gato-error__cola gato-error__cola-echada
gato-error__pata gato-error__pata--lejos gato-error__pata--cerca gato-error__pata--2 gato-error__pata--3 gato-error__pata--4 gato-error__paso gato-error__apoyo gato-error__de-pie gato-error__echado gato-error--en-pausa gato-error__cuerpo gato-error__cabeza
gato-error__cara gato-error__parpados gato-error__zzz gato-error__bicho gato-error__ala gato-error__bicho-cuerpo gato-error__luz
gato-error__bicho--ve gato-error__gato--anda gato-error__gato--corre gato-error__gato--echado gato-error__gato--duerme gato-error__gato--parpadea
dos-iguales grafico-eq hoy lista-eq sin-barra caso-eq botones-eq pendientes-eq
btn-discreto abre tabla-eq lista-inv quiebra enlace-inv enlace-inv__texto enlace-inv__botones botones-panel panel-eq campo-corto ver-mas`.split(/\s+/));

// Las reglas de base de la maqueta que no llevan clase: van con su selector de producción.
const BASE = new Map([
  [':root, [data-tema]', '.vitrina, .vitrina [data-tema]'],
  [':root[data-tema="claro"]', ':root[data-tema="claro"]'],
  ['[data-tema="oscuro"] [data-tema="claro"]', '.vitrina [data-tema="oscuro"] [data-tema="claro"]'],
  ['[data-tema="oscuro"]', '.vitrina [data-tema="oscuro"]'],
  ['[data-tema]', '.vitrina [data-tema]'],
  ['*', '.vitrina, .vitrina *'],
  ['h1, h2, h3, p', '.vitrina h1, .vitrina h2, .vitrina h3, .vitrina p'],
  ['button, input, select, textarea', '.vitrina button, .vitrina input, .vitrina select, .vitrina textarea'],
  ['img, svg', '.vitrina img, .vitrina svg'],
  ['a', '.vitrina a'],
  [':focus-visible', '.vitrina :focus-visible'],
]);

// Las animaciones que usa la vitrina, con su nombre en producción. Si la maqueta
// declara dos con el mismo nombre, vale la primera: la segunda («aparece» con
// rebote) es la entrada de la tarjeta flotante, que la vitrina no copia, y el
// velo de los paneles necesita el fundido de la primera.
const ANIMACIONES = { flota: 'v-flota', respira: 'v-respira', aparece: 'v-aparece', baja: 'v-baja', entraDerecha: 'v-entra-derecha', saleDerecha: 'v-sale-derecha', entraAbajo: 'v-entra-abajo',
  'gato-paso': 'v-gato-paso', 'gato-trote': 'v-gato-trote', 'gato-cola': 'v-gato-cola', 'gato-sueno': 'v-gato-sueno', 'gato-zeta': 'v-gato-zeta',
  'gato-aleteo': 'v-gato-aleteo', 'gato-brilla': 'v-gato-brilla' };

// Lo que es del armazón de la maqueta (su marco, su franja de prueba, su cabecera) no se copia.
const DEL_ARMAZON = /#app|#fuera|#marco|#capas|#escenario|body|html|\.shell-v|\.cab-v|\.pie-v|\.tabs-cel|\.prueba/;

// Parte el texto en piezas de primer nivel: { cabeza, cuerpo }.
function piezas(texto) {
  const out = [];
  let i = 0;
  while (i < texto.length) {
    const abre = texto.indexOf('{', i);
    if (abre === -1) break;
    let hondo = 1, j = abre + 1;
    while (j < texto.length && hondo) { if (texto[j] === '{') hondo++; else if (texto[j] === '}') hondo--; j++; }
    out.push({ cabeza: texto.slice(i, abre).trim(), cuerpo: texto.slice(abre + 1, j - 1) });
    i = j;
  }
  return out;
}
function partirSelectores(s) {
  const r = [];
  let n = 0, actual = '';
  for (const c of s) {
    if (c === '(' || c === '[') n++;
    if (c === ')' || c === ']') n--;
    if (c === ',' && n === 0) { r.push(actual); actual = ''; } else actual += c;
  }
  r.push(actual);
  return r.map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean);
}
// Una regla sin clases (h1, un enlace, el foco) es base de la maqueta y también se copia;
// :root no, porque dentro de la vitrina no hay raíz.
function esDeLaVitrina(sel) {
  if (DEL_ARMAZON.test(sel) || sel.includes(':root')) return false;
  const clases = [...sel.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map((m) => m[1]);
  return clases.every((c) => CLASES.has(c));
}
function declaraciones(cuerpo) {
  let s = cuerpo.trim().replace(/\s+/g, ' ');
  for (const [k, v] of Object.entries(ANIMACIONES)) s = s.replace(new RegExp(`\\b${k}\\b(?= var| \\.?\\d|;|$)`, 'g'), v);
  return s.replace(/(\d+(?:\.\d+)?)cqw/g, '$1vw');
}
function emitir(lista, sangria, vistas) {
  let out = '';
  for (const p of lista) {
    if (p.cabeza.startsWith('@keyframes')) {
      const nombre = p.cabeza.split(/\s+/)[1];
      if (ANIMACIONES[nombre] && !vistas.has(nombre)) {
        vistas.add(nombre);
        out += `${sangria}@keyframes ${ANIMACIONES[nombre]} { ${declaraciones(p.cuerpo)} }\n`;
      }
      continue;
    }
    if (p.cabeza.startsWith('@container') || p.cabeza.startsWith('@media')) {
      const dentro = emitir(piezas(p.cuerpo), sangria + '  ', vistas);
      if (dentro.trim()) out += `${sangria}${p.cabeza.replace(/^@container app/, '@media')} {\n${dentro}${sangria}}\n`;
      continue;
    }
    if (p.cabeza.startsWith('@')) continue;
    const cabeza = p.cabeza.replace(/\s+/g, ' ');
    const selectores = BASE.has(cabeza) && !sangria ? [BASE.get(cabeza)] : partirSelectores(cabeza).filter(esDeLaVitrina).map((s) => `.vitrina ${s}`);
    if (selectores.length) out += `${sangria}${selectores.join(', ')} { ${declaraciones(p.cuerpo)} }\n`;
  }
  return out;
}

/** Las reglas de la vitrina sacadas del estilo de la maqueta, listas para ir entre DESDE y HASTA. */
export function copiaDeLaMaqueta(cssMaqueta) {
  const sinComentarios = cssMaqueta.replace(/\/\*[\s\S]*?\*\//g, '');
  return emitir(piezas(sinComentarios), '', new Set());
}

/** Lo que hay hoy entre las marcas de vitrina.css. */
export function copiaActual(cssVitrina) {
  const a = cssVitrina.indexOf(DESDE), b = cssVitrina.indexOf(HASTA);
  if (a === -1 || b === -1 || b < a) throw new Error('vitrina.css no tiene las marcas de la copia');
  return cssVitrina.slice(a + DESDE.length + 1, b);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const vitrina = readFileSync(VITRINA, 'utf8');
  const a = vitrina.indexOf(DESDE), b = vitrina.indexOf(HASTA);
  if (a === -1 || b === -1) throw new Error('vitrina.css no tiene las marcas de la copia');
  const nueva = vitrina.slice(0, a + DESDE.length) + '\n' + copiaDeLaMaqueta(readFileSync(MAQUETA, 'utf8')) + vitrina.slice(b);
  writeFileSync(VITRINA, nueva);
  console.log(nueva === vitrina ? 'vitrina.css ya estaba al día.' : 'vitrina.css copiada de la maqueta.');
}
