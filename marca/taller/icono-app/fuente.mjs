// El ícono de la app: la cabeza del gato, que muestra una boleta. Desde el 17-dic-2026 esta cabeza es también la del
// logo (C29; logo/fuente.mjs la toma de aquí) y el ícono lleva la luz del gato entero (C30; gato/LEEME.md).
// Uso, desde la raíz del repositorio: node marca/taller/icono-app/fuente.mjs
// Escribe los SVG de esta carpeta. Los PNG salen de ellos (LEEME.md). Lienzo de 100.
// Los colores salen de marca/colores.css y de paleta.json. El blanco y el negro de las máscaras y de la capa de un
// solo color no son colores: dicen qué se ve y qué es hueco.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { forma, banda, mancha, dentro, recorte, filtros, difuso } from '../luz.mjs';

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
// La versión plana, la de antes de la luz (C26, hasta el 17-dic-2026). Queda para las hojas que la comparan con la
// de hoy: la de los caminos de Talento y la exploración de la luz. Ningún archivo de marca/logo/ sale de aquí.
const gatoPlano = (modo) => {
  const m = MODOS[modo];
  return `<g transform="${EN_CABEZA}"><path d="${CABEZA}" fill="url(#gato)"/>${ojos(m.ojo, BLANCO)}</g>` +
    `<g transform="${EN_PAPEL}">${boleta(modo)}</g>`;
};
export const iphonePlano = (modo) => `<defs>${luz('fondo', FONDOS[modo])}${luz('gato', p.gato[modo])}</defs><rect width="100" height="100" fill="url(#fondo)"/>${gatoPlano(modo)}`;

// --- La luz (C30). Las reglas son las del gato entero: gato/LEEME.md, «Las reglas de la luz» ---
const luzDelGato = JSON.parse(leer('../gato/paleta.json')).mascota;
// Los tonos de la luz en cada modo. «rebote» es la luz que el ojo recoge abajo; «noche», la sombra sobre el fondo;
// «papel», la sombra del papel; «resplandor», cuánto se aclara el fondo arriba a la izquierda.
const CON_COLOR = { sombra: luzDelGato.sombra, oclusion: luzDelGato.oclusion, brillo: luzDelGato.luz, rebote: AZUL, noche: p.boleta.filoOscuro, papel: p.boleta.renglon };
const LUCES = {
  claro: { ...CON_COLOR, resplandor: 0.22 },
  // En el oscuro, el fondo es más oscuro que el filo: la sombra de la cabeza lleva su propio tono.
  oscuro: { ...CON_COLOR, noche: p.nocheOscura, resplandor: 0.12 },
  tenido: { ...p.luzTenida, papel: p.boleta.tenidoRenglon, resplandor: 0 },
};
// Los difuminados que usan los íconos, en su lienzo de 100.
export const DIFUMINADOS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 7];
// Un ojo. Con luz: echa una sombra muy chica sobre la cara y, por dentro, recoge algo de luz abajo, al centro.
// «puntos» son los puntos blancos: los íconos de las apps los llevan; el ícono del logo, no.
export const ojoConLuz = (id, x, i, conLuz, puntos, modo = 'claro') =>
  (conLuz ? dentro(id, 'cabeza', mancha(id, +(x + 0.6).toFixed(2), OJO.y + 0.9, OJO.r + 0.6, OJO.r + 0.6, LUCES[modo].sombra, 0.16, 1)) : '') +
  circulo(x, OJO.y, OJO.r, MODOS[modo].ojo) +
  (conLuz ? dentro(id, `ojo${i}`, mancha(id, x, OJO.y + 5.2, 5, 2.6, LUCES[modo].rebote, 0.3, 2)) : '') +
  (puntos ? circulo(x + OJO.luz.dx, OJO.y + OJO.luz.dy, OJO.luz.r, BLANCO) : '');
// La cabeza, en su lugar del ícono. Con luz: luz arriba a la izquierda y sombra abajo a la derecha, las dos suaves.
// «id» es el prefijo de los nombres del dibujo, para que varios puedan vivir en una misma hoja.
export const cabezaConLuz = (id, conLuz, relleno = `url(#${id}gato)`, puntos = true, modo = 'claro') => `<g transform="${EN_CABEZA}"><path d="${CABEZA}" fill="${relleno}"/>` +
  (conLuz ? dentro(id, 'cabeza', mancha(id, 33, 40, 11, 12, LUCES[modo].brillo, 0.3, 5) + banda(id, 'M82 28V60C82 74 72 82 60 82H42', LUCES[modo].sombra, 0.2, 9, 5)) : '') +
  OJOS.map((x, i) => ojoConLuz(id, x, i, conLuz, puntos, modo)).join('') + '</g>';
// La sombra que la cabeza echa sobre el fondo: cae abajo y a la derecha, y se pierde.
export const sombraDeLaCabeza = (id, modo = 'claro') => `<g transform="translate(2.4 3.6)">${forma(id, CABEZA, LUCES[modo].noche, 0.5, 3.5, `transform="${EN_CABEZA}"`)}</g>`;
// Lo que un dibujo con luz necesita tener definido: los degradados, los difuminados y los recortes de la cabeza.
export const defs = (id, mas = '', modo = 'claro') => `<defs>${luz(`${id}fondo`, FONDOS[modo])}${luz(`${id}gato`, p.gato[modo])}${filtros(id, DIFUMINADOS)}` +
  recorte(id, 'cabeza', CABEZA) + OJOS.map((x, i) => `<clipPath id="${id}ojo${i}"><circle cx="${x}" cy="${OJO.y}" r="${OJO.r}"/></clipPath>`).join('') +
  `<clipPath id="${id}enCabeza"><path d="${CABEZA}" transform="${EN_CABEZA}"/></clipPath>${mas}</defs>`;
// El fondo del ícono. Con luz: un resplandor muy suave arriba a la izquierda, de donde viene la luz.
export const fondo = (id, conLuz, modo = 'claro') => `<rect width="100" height="100" fill="url(#${id}fondo)"/>` +
  (conLuz && LUCES[modo].resplandor ? mancha(id, 26, 20, 38, 30, AZUL, LUCES[modo].resplandor, 7) : '');
// Lo que un objeto oscurece sobre el gato: solo la sombra de contacto, corta y corrida hacia donde cae la luz. Más que
// eso se apila con la sombra del ojo y ensucia. «silueta» devuelve el contorno del objeto pintado de un color.
export const CAE = 'transform="translate(1.2 1.8)"';
export const contacto = (id, silueta, modo = 'claro') => `<g clip-path="url(#${id}enCabeza)">${difuso(id, 1, 0.3, silueta(LUCES[modo].oclusion), CAE)}</g>`;
// La boleta con luz: conserva su filo, y el papel se sombrea hacia abajo y a la derecha. La sombra va debajo de los
// renglones, para no aclarar el oscuro.
const papelDefs = (id, modo) => recorte(id, 'papel', PAPEL) +
  `<linearGradient id="${id}papelLuz" gradientUnits="userSpaceOnUse" x1="58" y1="62" x2="94" y2="106"><stop offset="0" stop-color="${LUCES[modo].papel}" stop-opacity="0"/><stop offset="1" stop-color="${LUCES[modo].papel}" stop-opacity=".18"/></linearGradient>`;
const siluetaDeLaBoleta = (c) => `<g transform="${EN_PAPEL}"><path d="${PAPEL}" fill="${c}" stroke="${c}" stroke-width="${FILO_ANCHO}" stroke-linejoin="round"/></g>`;
const boletaConLuz = (id, modo) => `<g transform="${EN_PAPEL}">${boleta(modo)}${dentro(id, 'papel', `<rect x="50" y="55" width="50" height="60" fill="url(#${id}papelLuz)"/>`)}${renglones(modo)}</g>`;
// El gato con su boleta: todo lo que va delante del fondo.
const gato = (modo) => sombraDeLaCabeza('', modo) + cabezaConLuz('', true, undefined, true, modo) + contacto('', siluetaDeLaBoleta, modo) + boletaConLuz('', modo);
const definido = (modo) => defs('', papelDefs('', modo), modo);
const svg = (lado, cuerpo, titulo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" width="1024" height="1024"><title>${titulo}</title>${cuerpo}</svg>\n`;

// iPhone: el cuadrado entero, sin esquinas redondas ni transparencia. El recorte lo hace el teléfono.
export const iphone = (modo) => svg(100, definido(modo) + fondo('', true, modo) + gato(modo), `Ícono de Coddvisor para iPhone, ${modo}`);

// Android: lienzo de 108 con la cara dentro del círculo seguro de 66. La boleta sí sale por abajo.
export const ESCALA_ANDROID = 0.63;
const enAndroid = (d) => `<g transform="translate(54 54) scale(${ESCALA_ANDROID}) translate(-48 -50)">${d}</g>`;
export const android = {
  delante: () => svg(108, definido('claro') + enAndroid(gato('claro')), 'Ícono de Coddvisor para Android, capa de delante'),
  // El fondo lleva el mismo resplandor, agrandado al lienzo de 108.
  fondo: () => svg(108, `${defs('', '', 'claro')}<g transform="scale(${108 / 100})">${fondo('', true, 'claro')}</g>`, 'Ícono de Coddvisor para Android, capa de fondo'),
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
