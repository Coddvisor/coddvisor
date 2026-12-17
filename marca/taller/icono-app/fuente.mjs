// El ícono de la app: la cabeza del gato con luz suave, que muestra una boleta. Desde el 17-dic-2026 esta cabeza es
// también la del logo (C29; logo/fuente.mjs la toma de aquí).
// Uso, desde la raíz del repositorio: node marca/taller/icono-app/fuente.mjs
// Escribe los SVG de esta carpeta. Los PNG salen de ellos (LEEME.md). Lienzo de 100.
// Los colores salen de marca/colores.css y de paleta.json. El blanco y el negro de las máscaras y de la capa de un
// solo color no son colores: dicen qué se ve y qué es hueco.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const p = JSON.parse(leer('./paleta.json'));
const css = leer('../../colores.css');
const oscuro = css.slice(css.indexOf('[data-tema="oscuro"] {'));
const marca = (nombre, texto = css) => {
  const m = texto.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
const COBALTO = marca('cobalto');
const AZUL = marca('azul-real');
const BLANCO = marca('blanco');
const FONDOS = { ...p.fondo, oscuro: [marca('hielo', oscuro), marca('superficie', oscuro)] };

export const CABEZA = 'M15 59.5V27.5C15 20.5 21 18 26 22.2L39.5 33.7C42 35.8 43.5 36.3 46.5 36.3H53.5C56.5 36.3 58 35.8 60.5 33.7L74 22.2C79 18 85 20.5 85 27.5V59.5C85 75 74 84.5 60 84.5H40C26 84.5 15 75 15 59.5Z';
// El papel sigue bajo el borde, para que ningún recorte muestre dónde termina.
export const PAPEL = 'M55 150V65.500Q55 64.500 56 63.800L60.200 60.700Q61 60.100 61.800 60.700L66.200 64Q67 64.600 67.800 64L72.200 60.700Q73 60.100 73.800 60.700L78.200 64Q79 64.600 79.800 64L84.200 60.700Q85 60.100 85.800 60.700L90 63.800Q91 64.500 91 65.500V150Z';
// La caja del dibujo de la cabeza (de oreja a mentón), en su propio lienzo: de ahí salen los puntos de su luz.
export const CABEZA_CAJA = [15, 19.9, 85, 84.5];
export const EN_CABEZA = 'translate(43.5 45.5) scale(.98) translate(-50 -51.5)';
export const EN_PAPEL = 'rotate(7 73 84)';
// El ancho del filo de la boleta: la mitad queda por fuera del papel.
export const FILO_ANCHO = 6;
export const OJOS = [36.2, 63.8];
// Cada ojo, en el lienzo de la cabeza: su altura, su radio y el punto de luz (corrido arriba a la derecha).
export const OJO = { y: 54, r: 9, luz: { dx: 2.88, dy: -3.06, r: 2.3 } };
// Hacia dónde va la luz de los degradados, en fracciones de la caja de cada pieza: de arriba a la izquierda hacia abajo.
export const LUZ = { x1: 0.15, y1: 0, x2: 0.8, y2: 1 };
const RENGLONES = [[71.5, 23], [82, 15], [92.5, 23]];

const fraccion = (n) => String(n).replace(/^0\./, '.');
export const luz = (id, tonos) => `<linearGradient id="${id}" x1="${fraccion(LUZ.x1)}" y1="${LUZ.y1}" x2="${fraccion(LUZ.x2)}" y2="${LUZ.y2}">${tonos.map((c, i) => `<stop offset="${i / (tonos.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
export const circulo = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
// Los dos ojos, en el lienzo de la cabeza. Con «luz», llevan su punto de luz; sin ella, son solo el círculo (las máscaras).
export const ojos = (color, luz) => OJOS.map((x) => circulo(x, OJO.y, OJO.r, color) + (luz ? circulo(x + OJO.luz.dx, OJO.y + OJO.luz.dy, OJO.luz.r, luz) : '')).join('');
const renglon = ([y, ancho], c) => `<rect x="61.5" y="${y}" width="${ancho}" height="6" rx="3" fill="${c}"/>`;

const MODOS = {
  claro: { ojo: COBALTO, filo: p.boleta.filo, papel: BLANCO, tintas: [AZUL, p.boleta.renglon, COBALTO] },
  oscuro: { ojo: COBALTO, filo: p.boleta.filoOscuro, papel: BLANCO, tintas: [AZUL, p.boleta.renglon, COBALTO] },
  tenido: { ojo: p.boleta.filoTenido, filo: p.boleta.filoTenido, papel: p.boleta.tenidoPapel, tintas: [p.boleta.tenidoRenglon, p.boleta.tenidoRenglon, p.boleta.tenidoTinta] },
};

// Los tres renglones de la boleta, solos.
export const renglones = (modo = 'claro') => RENGLONES.map((r, i) => renglon(r, MODOS[modo].tintas[i])).join('');
// La boleta sola, en el lienzo del ícono y sin girar: su filo, su papel y sus tres renglones. «conFilo» en falso la
// deja sin el borde oscuro (lo usa exploracion-luz/).
export const boleta = (modo = 'claro', conFilo = true) => {
  const m = MODOS[modo];
  return (conFilo ? `<path d="${PAPEL}" fill="none" stroke="${m.filo}" stroke-width="${FILO_ANCHO}" stroke-linejoin="round"/>` : '') +
    `<path d="${PAPEL}" fill="${m.papel}"/>${renglones(modo)}`;
};
const gato = (modo) => {
  const m = MODOS[modo];
  return `<g transform="${EN_CABEZA}"><path d="${CABEZA}" fill="url(#gato)"/>${ojos(m.ojo, BLANCO)}</g>` +
    `<g transform="${EN_PAPEL}">${boleta(modo)}</g>`;
};
const svg = (lado, cuerpo, titulo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" width="1024" height="1024"><title>${titulo}</title>${cuerpo}</svg>\n`;

// iPhone: el cuadrado entero, sin esquinas redondas ni transparencia. El recorte lo hace el teléfono.
export const iphone = (modo) => svg(100, `<defs>${luz('fondo', FONDOS[modo])}${luz('gato', p.gato[modo])}</defs><rect width="100" height="100" fill="url(#fondo)"/>${gato(modo)}`, `Ícono de Coddvisor para iPhone, ${modo}`);

// Android: lienzo de 108 con la cara dentro del círculo seguro de 66. La boleta sí sale por abajo.
export const ESCALA_ANDROID = 0.63;
const enAndroid = (d) => `<g transform="translate(54 54) scale(${ESCALA_ANDROID}) translate(-48 -50)">${d}</g>`;
export const android = {
  delante: () => svg(108, `<defs>${luz('gato', p.gato.claro)}</defs>${enAndroid(gato('claro'))}`, 'Ícono de Coddvisor para Android, capa de delante'),
  fondo: () => svg(108, `<defs>${luz('fondo', FONDOS.claro)}</defs><rect width="108" height="108" fill="url(#fondo)"/>`, 'Ícono de Coddvisor para Android, capa de fondo'),
  // Un solo color: los ojos y los renglones son huecos. El teléfono le pone el color.
  unColor: () => svg(108, `<defs><mask id="cara" maskUnits="userSpaceOnUse" x="-50" y="-50" width="250" height="250"><rect x="-50" y="-50" width="250" height="250" fill="white"/><g transform="${EN_CABEZA}">${ojos('black')}</g><path transform="${EN_PAPEL}" d="${PAPEL}" fill="black" stroke="black" stroke-width="6" stroke-linejoin="round"/></mask><mask id="papel" maskUnits="userSpaceOnUse" x="-50" y="-50" width="250" height="250"><rect x="-50" y="-50" width="250" height="250" fill="white"/>${RENGLONES.map((r) => renglon(r, 'black')).join('')}</mask></defs>` +
    enAndroid(`<g mask="url(#cara)"><path transform="${EN_CABEZA}" d="${CABEZA}" fill="white"/></g><g transform="${EN_PAPEL}"><path d="${PAPEL}" fill="white" mask="url(#papel)"/></g>`), 'Ícono de Coddvisor para Android, un solo color'),
};

// Escribe solo si se corre este archivo, no si otro lo importa (icono-talento/ toma de aquí el gato).
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  // Los seis van a marca/logo/app/ desde que la fundadora los aprobó (C26); aquí quedan la fuente y los tonos.
  const guardar = (nombre, texto) => writeFileSync(new URL(`../../logo/app/coddvisor-app-${nombre}.svg`, import.meta.url), texto);
  for (const modo of Object.keys(MODOS)) guardar(`iphone-${modo}`, iphone(modo));
  guardar('android-delante', android.delante());
  guardar('android-fondo', android.fondo());
  guardar('android-un-color', android.unColor());
}
