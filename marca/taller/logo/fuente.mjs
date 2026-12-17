// El logo con la cabeza nueva (C29 de la brújula, 17-dic-2026): el gato del logo toma la cara del ícono de la app.
// Uso, desde la raíz del repositorio: node marca/taller/logo/fuente.mjs
// Cambia la cabeza en los logotipos y en el gato solo de marca/logo/, y escribe el ícono y la pestaña.
// Las letras de «coddvisor» no se tocan. Las imágenes PNG salen después, con imagenes.mjs.
// Ningún color se escribe aquí: cada archivo conserva el suyo, y los nuevos salen de marca/colores.css.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CABEZA, CABEZA_CAJA, OJOS, OJO } from '../icono-app/fuente.mjs';
import { webCara } from '../exploracion-luz/fuente.mjs';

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

// La cabeza plana: el trazo del ícono de la app, de un color y con los ojos huecos. Es la del logotipo, la del gato
// solo y la de cualquier tamaño chico. La luz queda solo para el ícono, que se ve en grande.
const hueco = (x) => `M${+(x - OJO.r).toFixed(2)} ${OJO.y}a${OJO.r} ${OJO.r} 0 1 0 ${2 * OJO.r} 0a${OJO.r} ${OJO.r} 0 1 0 ${-2 * OJO.r} 0Z`;
export const CABEZA_PLANA = CABEZA + OJOS.map(hueco).join('');
export const CAJA = CABEZA_CAJA;

// La caja que ocupaba la cabeza anterior en su lienzo de 64, contando su borde. La nueva ocupa el mismo ancho: así
// no se sale de ningún archivo ni se acerca a las letras. Como es algo más ancha que alta, queda un poco más baja.
const ANTES = { izquierda: 9.4, derecha: 54.6, arriba: 11.9, abajo: 55.6 };
const [X0, Y0, X1, Y1] = CABEZA_CAJA;
const ESCALA = (ANTES.derecha - ANTES.izquierda) / (X1 - X0);
const n = (v, cifras = 3) => +v.toFixed(cifras);
// En el logotipo, la cabeza se apoya en la línea de las letras, como antes. Sola, va al centro de donde estaba.
const APOYADA = `translate(${n(ANTES.izquierda - ESCALA * X0)} ${n(ANTES.abajo - ESCALA * Y1)}) scale(${n(ESCALA, 4)})`;
const AL_CENTRO = `translate(${n(ANTES.izquierda - ESCALA * X0)} ${n((ANTES.arriba + ANTES.abajo) / 2 - ESCALA * (Y0 + Y1) / 2)}) scale(${n(ESCALA, 4)})`;
const cabeza = (color, lugar) => `<path fill="${color}" fill-rule="evenodd" transform="${lugar}" d="${CABEZA_PLANA}"/>`;

// Cómo se reconoce la cabeza dentro de un archivo: la anterior, por su trazo; la nueva, por el suyo. Así se puede
// correr dos veces sin daño.
const ANTERIOR = /<path fill="(#[0-9A-Fa-f]{6})" fill-rule="evenodd" stroke="#[0-9A-Fa-f]{6}" stroke-width="4\.2" stroke-linejoin="round" d="M11\.5 14\.0L[^"]*"\/>/g;
const ACTUAL = new RegExp(`<path fill="(#[0-9A-Fa-f]{6})" fill-rule="evenodd" transform="[^"]*" d="${CABEZA.slice(0, 14).replace(/\./g, '\\.')}[^"]*"/>`, 'g');
const cambiar = (nombre, lugar) => {
  const antes = leer(nombre);
  const patron = antes.match(ANTERIOR) ? ANTERIOR : ACTUAL;
  const veces = (antes.match(patron) ?? []).length;
  if (veces !== 1) throw new Error(`${nombre}: se esperaba una cabeza y hay ${veces}`);
  writeFileSync(new URL(nombre, LOGO), antes.replace(patron, (_, color) => cabeza(color, lugar)));
};

const LOGOTIPOS = ['horizontal', 'vertical'].flatMap((forma) => ['', '-fondo-oscuro', '-negativo', '-un-color'].map((color) => `coddvisor-logotipo-${forma}${color}.svg`));
const GATOS = ['', '-fondo-oscuro', '-negativo'].map((color) => `coddvisor-isotipo${color}.svg`);

// El ícono: la foto de perfil. Es la cara con luz, sin los puntos blancos de los ojos, sobre el azul del ícono de
// la app. Conserva el marco de antes: un cuadrado de esquinas redondas dentro del lienzo de 64.
const MARCO = { x: 4, lado: 56, radio: 14 };
export const iconoConLuz = (p = 'i') => webCara(p, false);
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
  for (const nombre of LOGOTIPOS) cambiar(nombre, APOYADA);
  for (const nombre of GATOS) cambiar(nombre, AL_CENTRO);
  writeFileSync(new URL('coddvisor-icono.svg', LOGO), icono());
  writeFileSync(new URL('favicon.svg', LOGO), pestana());
}
