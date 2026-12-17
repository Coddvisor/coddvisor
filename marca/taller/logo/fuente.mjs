// El logo con la cabeza nueva (C29 de la brújula, 17-dic-2026): el gato del logo toma la cara del ícono de la app.
// Uso, desde la raíz del repositorio: node marca/taller/logo/fuente.mjs
// Cambia la cabeza en los logotipos y en el gato solo de marca/logo/, y escribe el ícono y la pestaña.
// Las letras de «coddvisor» no se tocan. Las imágenes PNG salen después, con imagenes.mjs.
// Ningún color se escribe aquí: cada archivo conserva el suyo, y los del ícono salen de marca/colores.css y de las
// paletas del taller (la del ícono de la app y la del gato).
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CABEZA, CABEZA_CAJA, EN_CABEZA, OJOS, OJO, circulo, luz } from '../icono-app/fuente.mjs';
import { forma, banda, mancha, dentro, recorte, filtros } from '../gato/mascota.mjs';

const LOGO = new URL('../../logo/', import.meta.url);
const leer = (nombre) => readFileSync(new URL(nombre, LOGO), 'utf8');
const css = readFileSync(new URL('../../colores.css', import.meta.url), 'utf8');
const marca = (nombre) => {
  const m = css.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
const COBALTO = marca('cobalto');
const AMBAR = marca('ambar');
const BLANCO = marca('blanco');
const AZUL = marca('azul-real');
const paleta = (ruta) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), 'utf8'));
const app = paleta('../icono-app/paleta.json');
const { sombra: SOMBRA, luz: BRILLO } = paleta('../gato/paleta.json').mascota;
// La sombra sobre el azul del fondo: el filo oscuro del ícono de la app.
const NOCHE = app.boleta.filoOscuro;

// La cabeza plana: el trazo del ícono de la app, de un color y con los ojos huecos. Es la del logotipo, la del gato
// solo y la de cualquier tamaño chico. La luz queda solo para el ícono, que se ve en grande.
const hueco = (x) => `M${+(x - OJO.r).toFixed(2)} ${OJO.y}a${OJO.r} ${OJO.r} 0 1 0 ${2 * OJO.r} 0a${OJO.r} ${OJO.r} 0 1 0 ${-2 * OJO.r} 0Z`;
export const CABEZA_PLANA = CABEZA + OJOS.map(hueco).join('');
export const CAJA = CABEZA_CAJA;

// La caja que ocupaba la cabeza anterior en su lienzo de 64, contando su borde. De ahí sale dónde va la nueva.
// «frente» es la altura de su frente, que en el logotipo coincide con el alto de las letras minúsculas.
const ANTES = { izquierda: 9.4, derecha: 54.6, arriba: 11.9, abajo: 55.6, frente: 24.07 };
const [X0, Y0, X1, Y1] = CABEZA_CAJA;
// La frente de la cabeza nueva, en su propio lienzo: el tramo recto entre las dos orejas.
const FRENTE = +CABEZA.match(/H[\d.]+C[\d.]+ ([\d.]+)/)[1];
const n = (v, cifras = 3) => +v.toFixed(cifras);
const lugar = (escala, x, y) => `translate(${n(x)} ${n(y)}) scale(${n(escala, 4)})`;
// En el logotipo, la cabeza se apoya en la línea de las letras y su frente llega al alto de las minúsculas, como
// antes: así se lee como una letra más. En el horizontal conserva su borde izquierdo; en el vertical, su centro.
const ENTRE_LETRAS = (ANTES.abajo - ANTES.frente) / (Y1 - FRENTE);
export const HORIZONTAL = lugar(ENTRE_LETRAS, ANTES.izquierda - ENTRE_LETRAS * X0, ANTES.abajo - ENTRE_LETRAS * Y1);
export const VERTICAL = lugar(ENTRE_LETRAS, (ANTES.izquierda + ANTES.derecha) / 2 - ENTRE_LETRAS * (X0 + X1) / 2, ANTES.abajo - ENTRE_LETRAS * Y1);
// Sola, ocupa el ancho de la anterior y va al centro de donde estaba. Como es algo más ancha que alta, queda un
// poco más baja; así no se sale de ningún archivo.
const SOLA_ESCALA = (ANTES.derecha - ANTES.izquierda) / (X1 - X0);
export const SOLA = lugar(SOLA_ESCALA, ANTES.izquierda - SOLA_ESCALA * X0, (ANTES.arriba + ANTES.abajo) / 2 - SOLA_ESCALA * (Y0 + Y1) / 2);
export const cabeza = (color, lugar) => `<path fill="${color}" fill-rule="evenodd" transform="${lugar}" d="${CABEZA_PLANA}"/>`;

// Cómo se reconoce la cabeza dentro de un archivo: la anterior, por su trazo; la nueva, por el suyo. Así se puede
// correr dos veces sin daño.
const ANTERIOR = /<path fill="([^"]+)" fill-rule="evenodd" stroke="[^"]+" stroke-width="4\.2" stroke-linejoin="round" d="M11\.5 14\.0L[^"]*"\/>/g;
const ACTUAL = new RegExp(`<path fill="([^"]+)" fill-rule="evenodd" transform="[^"]*" d="${CABEZA.slice(0, 14).replace(/\./g, '\\.')}[^"]*"/>`, 'g');
const cambiar = (nombre, donde) => {
  const antes = leer(nombre);
  const patron = antes.match(ANTERIOR) ? ANTERIOR : ACTUAL;
  const veces = (antes.match(patron) ?? []).length;
  if (veces !== 1) throw new Error(`${nombre}: se esperaba una cabeza y hay ${veces}`);
  writeFileSync(new URL(nombre, LOGO), antes.replace(patron, (_, color) => cabeza(color, donde)));
};
// Las páginas que dibujan el logo sin pasar por un archivo, y cuántas veces. La guía de marca: en la suma, en la
// cuadrícula de construcción y en el logotipo de «El gato se sienta con las letras». La maqueta de la comunidad de
// docs/ lleva el logotipo horizontal en su cabecera, en claro y en oscuro. Ahí también se cambia.
// docs/modelo-canvas/ no está: es la copia de un documento publicado, y cambia cuando se vuelve a publicar.
const PAGINAS = [['../../identidad-de-marca.html', 3], ['../../../docs/propuestas-comunidad/index.html', 2]];
const EN_LOGOTIPO = /scale\(1\.27\)">$/;
const cambiarEnPagina = ([ruta, esperadas]) => {
  const pagina = new URL(ruta, import.meta.url);
  const antes = readFileSync(pagina, 'utf8');
  const patron = antes.match(ANTERIOR) ? ANTERIOR : ACTUAL;
  const veces = (antes.match(patron) ?? []).length;
  if (veces !== esperadas) throw new Error(`${ruta}: se esperaban ${esperadas} cabezas y hay ${veces}`);
  writeFileSync(pagina, antes.replace(patron, (todo, color, lugarEnTexto, entero) => cabeza(color, EN_LOGOTIPO.test(entero.slice(0, lugarEnTexto)) ? HORIZONTAL : SOLA)));
};
const COLORES = ['', '-fondo-oscuro', '-negativo', '-un-color'];
const GATOS = ['', '-fondo-oscuro', '-negativo'].map((color) => `coddvisor-isotipo${color}.svg`);

// --- La cara con luz: la del ícono. Sigue las reglas de luz del gato (gato/LEEME.md) y nació en la exploración del
// 17-dic-2026 (exploracion-luz/), que la toma de aquí ---
// Los difuminados que usa, en el lienzo de 100 del ícono.
export const DIFUMINADOS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 7];
// Un ojo. Con luz: echa una sombra muy chica sobre la cara y, por dentro, recoge algo de luz abajo, al centro.
// «puntos» son los puntos blancos: el ícono no los lleva; los íconos de las apps, sí.
const ojo = (p, x, i, conLuz, puntos = true) =>
  (conLuz ? dentro(p, 'cabeza', mancha(p, +(x + 0.6).toFixed(2), OJO.y + 0.9, OJO.r + 0.6, OJO.r + 0.6, SOMBRA, 0.16, 1)) : '') +
  circulo(x, OJO.y, OJO.r, COBALTO) +
  (conLuz ? dentro(p, `ojo${i}`, mancha(p, x, OJO.y + 5.2, 5, 2.6, AZUL, 0.3, 2)) : '') +
  (puntos ? circulo(x + OJO.luz.dx, OJO.y + OJO.luz.dy, OJO.luz.r, BLANCO) : '');
// La cabeza, en el lugar que tiene en el ícono de la app. Con luz: luz arriba a la izquierda y sombra abajo a la
// derecha, las dos suaves.
export const cabezaConLuz = (p, conLuz, relleno = `url(#${p}gato)`, puntos = true) => `<g transform="${EN_CABEZA}"><path d="${CABEZA}" fill="${relleno}"/>` +
  (conLuz ? dentro(p, 'cabeza', mancha(p, 33, 40, 11, 12, BRILLO, 0.3, 5) + banda(p, 'M82 28V60C82 74 72 82 60 82H42', SOMBRA, 0.2, 9, 5)) : '') +
  OJOS.map((x, i) => ojo(p, x, i, conLuz, puntos)).join('') + '</g>';
// La sombra que la cabeza echa sobre el fondo: cae abajo y a la derecha, y se pierde.
export const sombraDeLaCabeza = (p) => `<g transform="translate(2.4 3.6)">${forma(p, CABEZA, NOCHE, 0.5, 3.5, `transform="${EN_CABEZA}"`)}</g>`;
export const defs = (p, mas = '') => `<defs>${luz(`${p}fondo`, app.fondo.claro)}${luz(`${p}gato`, app.gato.claro)}${filtros(p, DIFUMINADOS)}` +
  recorte(p, 'cabeza', CABEZA) + OJOS.map((x, i) => `<clipPath id="${p}ojo${i}"><circle cx="${x}" cy="${OJO.y}" r="${OJO.r}"/></clipPath>`).join('') +
  `<clipPath id="${p}enCabeza"><path d="${CABEZA}" transform="${EN_CABEZA}"/></clipPath>${mas}</defs>`;
// El fondo del ícono. Con luz: un resplandor muy suave arriba a la izquierda, de donde viene la luz.
export const fondo = (p, conLuz) => `<rect width="100" height="100" fill="url(#${p}fondo)"/>` + (conLuz ? mancha(p, 26, 20, 38, 30, AZUL, 0.22, 7) : '');
// La cara sola, en un cuadrado de 100: la cabeza va al centro y un poco más grande que en el ícono de la app,
// porque sin boleta no hace falta dejarle lugar.
const [TX, TY, K, OX, OY] = EN_CABEZA.match(/-?\d*\.?\d+/g).map(Number);
const MEDIO = [(CABEZA_CAJA[0] + CABEZA_CAJA[2]) / 2, (CABEZA_CAJA[1] + CABEZA_CAJA[3]) / 2];
const AL_CENTRO = `translate(50 50.5) scale(1.08) translate(${+(-(TX + K * (MEDIO[0] + OX))).toFixed(3)} ${+(-(TY + K * (MEDIO[1] + OY))).toFixed(3)})`;
export const caraConLuz = (p, puntos) => defs(p) + fondo(p, true) + `<g transform="${AL_CENTRO}">${sombraDeLaCabeza(p)}${cabezaConLuz(p, true, undefined, puntos)}</g>`;

// El ícono: la foto de perfil. Es la cara con luz, sin los puntos blancos de los ojos, sobre el azul del ícono de
// la app. Conserva el marco de antes: un cuadrado de esquinas redondas dentro del lienzo de 64.
const MARCO = { x: 4, lado: 56, radio: 14 };
export const iconoConLuz = (p = 'i') => caraConLuz(p, false);
const icono = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Coddvisor, ícono"><title>Coddvisor, ícono</title>` +
  `<clipPath id="marco"><rect x="${MARCO.x}" y="${MARCO.x}" width="${MARCO.lado}" height="${MARCO.lado}" rx="${MARCO.radio}"/></clipPath>` +
  `<g clip-path="url(#marco)"><g transform="translate(${MARCO.x} ${MARCO.x}) scale(${MARCO.lado / 100})">${iconoConLuz()}</g></g></svg>\n`;

// La pestaña del navegador: la misma cabeza, dibujada a mano sobre una cuadrícula de 16 para que a ese tamaño los
// bordes salgan nítidos. Los costados y la base caen en líneas enteras, y los ojos son los huecos de 4 puntos de antes.
export const PESTANA = 'M1 10V3.6C1 2.2 2.2 1.7 3.2 2.5L6.3 5.4C6.8 5.85 7.1 6 7.6 6H8.4C8.9 6 9.2 5.85 9.7 5.4L12.8 2.5C13.8 1.7 15 2.2 15 3.6V10C15 13 12.8 15 10 15H6C3.2 15 1 13 1 10Z' +
  'M3 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM9 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z';
const pestana = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="32" height="32"><title>Coddvisor</title>` +
  `<style>@media (prefers-color-scheme:dark){path{fill:${AMBAR}}}</style><path fill="${COBALTO}" fill-rule="evenodd" d="${PESTANA}"/></svg>\n`;

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  for (const color of COLORES) {
    cambiar(`coddvisor-logotipo-horizontal${color}.svg`, HORIZONTAL);
    cambiar(`coddvisor-logotipo-vertical${color}.svg`, VERTICAL);
  }
  for (const nombre of GATOS) cambiar(nombre, SOLA);
  PAGINAS.forEach(cambiarEnPagina);
  writeFileSync(new URL('coddvisor-icono.svg', LOGO), icono());
  writeFileSync(new URL('favicon.svg', LOGO), pestana());
}
