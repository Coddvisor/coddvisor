// El ícono de Coddvisor Talento: el mismo gato del ícono de la app, con una señal de trabajo en lugar de la boleta.
// Uso, desde la raíz del repositorio: node marca/taller/icono-talento/fuente.mjs
// Escribe la hoja para comparar los caminos (caminos.svg). Lienzo de 100, como icono-app/.
// El gato sale de icono-app/fuente.mjs, para que haya uno solo. Los colores, de marca/colores.css, de
// icono-app/paleta.json y de paleta.json.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CABEZA, EN_CABEZA, ojos, luz, circulo, iphonePlano, cabezaConLuz, sombraDeLaCabeza, defs as definir, fondo as fondoConLuz, contacto } from '../icono-app/fuente.mjs';
import { banda, dentro, recorte, dif } from '../luz.mjs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const p = JSON.parse(leer('./paleta.json'));
const erp = JSON.parse(leer('../icono-app/paleta.json'));
const css = leer('../../colores.css');
const oscuroCss = css.slice(css.indexOf('[data-tema="oscuro"] {'));
const marca = (nombre, texto = css) => {
  const m = texto.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
export const COBALTO = marca('cobalto');
const HOJA = { fondo: marca('fondo'), texto2: marca('texto-2'), texto3: marca('texto-3'), borde: marca('borde'), superficie: marca('superficie'), tintaOscuro: marca('tinta', oscuroCss) };
export const BLANCO = marca('blanco');
export const CELESTE = marca('celeste');
const CELESTE_OSCURO = marca('celeste-oscuro');
export const FONDO_ERP = { ...erp.fondo, oscuro: [marca('hielo', oscuroCss), marca('superficie', oscuroCss)] };

// El gato, con su luz y sus ojos. «sube» lo levanta cuando la señal va debajo de la cara.
const gato = (id, { tonos, ojo, sube = 0 }) =>
  `<defs>${luz(`${id}gato`, tonos)}</defs><g transform="translate(0 ${-sube}) ${EN_CABEZA}"><path d="${CABEZA}" fill="url(#${id}gato)"/>${ojos(ojo, BLANCO)}</g>`;

// El maletín: la caja, el asa, la línea de la tapa y el cierre.
export const CAJA = 'M57 68H85Q90 68 90 73V85Q90 90 85 90H57Q52 90 52 85V73Q52 68 57 68Z';
// La caja del dibujo de la caja del maletín, sin el filo: de ahí salen los puntos de su luz.
export const CAJA_BORDES = [52, 68, 90, 90];
export const ASA = 'M63.5 69V63.5Q63.5 60 67 60H75Q78.5 60 78.5 63.5V69';
export const TAPA = 'M52.5 77.5H89.5';
export const CIERRE = 'x="67" y="74.5" width="8" height="6"';
export const EN_MALETIN = 'rotate(-6 71 79) translate(71 80) scale(1.12) translate(-71 -79)';
// Los grosores del maletín: el filo del asa, el de la caja, la línea de la tapa, y el borde y el radio del cierre.
export const GROSOR = { asa: 4.6, caja: 6, tapa: 2.4, cierre: 2, cierreRadio: 1.8 };

// Cada señal se dibuja con un filo oscuro debajo, como la boleta, para que se separe del gato y del fondo.
const SENAL = {
  // A. El maletín, abajo a la derecha, donde el ícono de la app lleva la boleta.
  maletin: (id, { cuerpo, filo, cierre }) => `<defs>${luz(`${id}maletin`, cuerpo)}</defs><g transform="${EN_MALETIN}">` +
    `<path d="${ASA}" fill="none" stroke="${filo}" stroke-width="${GROSOR.asa}" stroke-linecap="round"/>` +
    `<path d="${CAJA}" fill="none" stroke="${filo}" stroke-width="${GROSOR.caja}" stroke-linejoin="round"/><path d="${CAJA}" fill="url(#${id}maletin)"/>` +
    `<path d="${TAPA}" stroke="${filo}" stroke-width="${GROSOR.tapa}"/><rect ${CIERRE} rx="${GROSOR.cierreRadio}" fill="${cierre}" stroke="${filo}" stroke-width="${GROSOR.cierre}"/></g>`,
  // B. El fotocheck colgado del cuello, con una persona sin rasgos.
  gafete: (id, { filo }) => {
    const tarjeta = 'M37 65H55Q59 65 59 69V92Q59 96 55 96H37Q33 96 33 92V69Q33 65 37 65Z';
    return `<defs><clipPath id="${id}tarjeta"><path d="${tarjeta}"/></clipPath></defs><g transform="rotate(-5 46 80) translate(46 81) scale(1.12) translate(-46 -80)">` +
      `<rect x="42" y="57" width="8" height="10" rx="2" fill="${CELESTE}" stroke="${filo}" stroke-width="2.4"/>` +
      `<path d="${tarjeta}" fill="none" stroke="${filo}" stroke-width="6" stroke-linejoin="round"/><path d="${tarjeta}" fill="${BLANCO}"/>` +
      `<rect x="33" y="65" width="26" height="8" fill="${CELESTE}" clip-path="url(#${id}tarjeta)"/><rect x="41.5" y="67.6" width="9" height="2.6" rx="1.3" fill="${filo}"/>` +
      `${circulo(46, 80.5, 4.6, COBALTO)}<path d="M37.8 92.5Q37.8 86 46 86Q54.2 86 54.2 92.5Z" fill="${COBALTO}"/></g>`;
  },
  // C. El cuello de la camisa y la corbata: listo para la entrevista.
  corbata: (id, { filo }) => {
    const ala = (s) => `M${43.5 - s * 1} 72L${43.5 - s * 15} 67L${43.5 - s * 10} 87Z`;
    const nudo = 'M39.6 71H47.4L46.2 78H40.8Z';
    const corbata = 'M40.8 78H46.2L51.5 92.5L43.5 99.5L35.5 92.5Z';
    const conFilo = (d, relleno) => `<path d="${d}" fill="none" stroke="${filo}" stroke-width="5" stroke-linejoin="round"/><path d="${d}" fill="${relleno}"/>`;
    return conFilo(ala(1), BLANCO) + conFilo(ala(-1), BLANCO) + conFilo(corbata, CELESTE) + conFilo(nudo, CELESTE);
  },
};

// El filo es el mismo de la boleta del ícono de la app.
export const FILO = (modo) => (modo === 'oscuro' ? erp.boleta.filoOscuro : erp.boleta.filo);
export const MALETIN = (modo) => (modo === 'tenido'
  ? { cuerpo: p.tenido.maletin, filo: erp.boleta.filoTenido, cierre: erp.boleta.tenidoPapel }
  : { cuerpo: [p.maletin.luz, CELESTE, p.maletin.base], filo: FILO(modo), cierre: BLANCO });

// Los cuatro caminos. Cada uno devuelve el fondo y el dibujo para un modo (claro u oscuro).
export const CAMINOS = {
  maletin: {
    letra: 'A', nombre: 'El maletín',
    dice: ['El mismo dibujo del ícono de la app:', 'cambia la boleta por un maletín celeste.'],
    dibujo: (id, modo) => ({ fondo: FONDO_ERP[modo], cuerpo: gato(id, { tonos: erp.gato[modo], ojo: modo === 'tenido' ? erp.boleta.filoTenido : COBALTO }) + SENAL.maletin(id, MALETIN(modo)) }),
  },
  gafete: {
    letra: 'B', nombre: 'El fotocheck',
    dice: ['El gato lleva colgado su fotocheck:', 'ya consiguió el trabajo.'],
    dibujo: (id, modo) => ({ fondo: FONDO_ERP[modo], cuerpo: gato(id, { tonos: erp.gato[modo], ojo: COBALTO, sube: 6 }) + SENAL.gafete(id, { filo: FILO(modo) }) }),
  },
  corbata: {
    letra: 'C', nombre: 'Cuello y corbata',
    dice: ['El gato se arregló para la entrevista:', 'camisa blanca y corbata celeste.'],
    dibujo: (id, modo) => {
      const c = SENAL.corbata(id, { filo: FILO(modo) });
      return { fondo: FONDO_ERP[modo], cuerpo: gato(id, { tonos: erp.gato[modo], ojo: COBALTO, sube: 7 }) + c };
    },
  },
  invertido: {
    letra: 'D', nombre: 'Los colores al revés',
    dice: ['Fondo ámbar y gato cobalto, al revés', 'que el de la app, con un maletín blanco.'],
    dibujo: (id, modo) => ({
      fondo: p.invertido.fondo[modo],
      cuerpo: gato(id, { tonos: p.invertido.gato, ojo: p.invertido.ojo }) + SENAL.maletin(id, { cuerpo: [BLANCO, BLANCO], filo: COBALTO, cierre: p.invertido.ojo }),
    }),
  },
};

// El ícono entero, cuadrado de 100, sin recorte: el teléfono pone las esquinas.
export const icono = (camino, modo, id = '') => {
  const { fondo, cuerpo } = CAMINOS[camino].dibujo(id, modo);
  return `<defs>${luz(`${id}fondo`, fondo)}</defs><rect width="100" height="100" fill="url(#${id}fondo)"/>${cuerpo}`;
};

// El ícono de la app (el de la boleta), con sus ids cambiados para que no choquen en la hoja.
const erpEn = (modo, id) => iphonePlano(modo)
  .replaceAll('id="fondo"', `id="${id}fondo"`).replaceAll('url(#fondo)', `url(#${id}fondo)`)
  .replaceAll('id="gato"', `id="${id}gato"`).replaceAll('url(#gato)', `url(#${id}gato)`);

// ---------- La hoja para comparar ----------
// Cada ícono va recortado como lo recorta un iPhone (esquinas de 22.37 % del lado).
// «A 48 puntos» es dibujarlo a 96 píxeles de la hoja: así se ve en la pantalla de un teléfono de dos píxeles por punto.
const LETRA = 'Space Grotesk, Geist, system-ui, sans-serif';
let n = 0;
const colocar = (x, y, lado, dentro) => {
  const id = `r${n++}`;
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${lado}" height="${lado}" rx="${lado * 0.2237}"/></clipPath><g clip-path="url(#${id})"><svg x="${x}" y="${y}" width="${lado}" height="${lado}" viewBox="0 0 100 100">${dentro}</svg></g>`;
};
const texto = (x, y, t, { tam = 16, peso = 400, color = COBALTO, ancla = 'start' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${LETRA}" font-size="${tam}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}">${t}</text>`;

const hoja = () => {
  const COL = 280, IZQ = 200, ANCHO = IZQ + COL * 5 + 40;
  const filas = { titulo: 0, grande: 150, nombre: 420, chico: 520, telefono: 700 };
  const cols = ['erp', ...Object.keys(CAMINOS)];
  const ALTO = 1320;
  const cx = (i) => IZQ + i * COL + COL / 2;
  const dib = (c, modo) => (c === 'erp' ? erpEn(modo, `e${n}`) : icono(c, modo, `t${n}`));
  let s = `<rect width="${ANCHO}" height="${ALTO}" fill="${HOJA.fondo}"/>`;
  s += texto(40, 56, 'El ícono de Coddvisor Talento: cuatro caminos', { tam: 32, peso: 600 });
  s += texto(40, 92, 'El mismo gato del ícono de la app, con una señal de trabajo en lugar de la boleta. A la izquierda de cada fila, el de la app, para comparar.', { tam: 17, color: HOJA.texto2 });
  // Rótulos de las filas
  const rotulo = (y, a, b) => texto(40, y, a, { tam: 15, peso: 600 }) + texto(40, y + 22, b, { tam: 14, color: HOJA.texto3 });
  s += rotulo(filas.grande + 60, 'En grande', 'claro y oscuro');
  s += rotulo(filas.chico + 30, 'A 48 puntos', 'o 96 píxeles, el tamaño');
  s += texto(40, filas.chico + 74, 'real en el teléfono', { tam: 14, color: HOJA.texto3 });
  s += rotulo(filas.telefono + 60, 'Los dos juntos', 'en la pantalla de inicio,');
  s += texto(40, filas.telefono + 104, 'de día y de noche', { tam: 14, color: HOJA.texto3 });
  cols.forEach((c, i) => {
    const x = cx(i);
    if (i > 0) s += `<line x1="${IZQ + i * COL}" y1="${filas.grande - 20}" x2="${IZQ + i * COL}" y2="${ALTO - 40}" stroke="${HOJA.borde}"/>`;
    // En grande: claro arriba a la izquierda, oscuro un poco más abajo a la derecha
    s += colocar(x - 118, filas.grande, 150, dib(c, 'claro'));
    s += colocar(x - 2, filas.grande + 70, 120, dib(c, 'oscuro'));
    const titulo = c === 'erp' ? 'El de la app del negocio' : `${CAMINOS[c].letra}. ${CAMINOS[c].nombre}`;
    s += texto(x, filas.nombre, titulo, { tam: 19, peso: 600, ancla: 'middle' });
    const dice = c === 'erp' ? ['El gato con la boleta,', 'para comparar.'] : CAMINOS[c].dice;
    dice.forEach((l, k) => { s += texto(x, filas.nombre + 26 + k * 20, l, { tam: 14, color: HOJA.texto2, ancla: 'middle' }); });
    // A 48 px (96 de la hoja), claro y oscuro
    s += `<rect x="${x - 122}" y="${filas.chico}" width="118" height="150" rx="16" fill="${HOJA.superficie}"/><rect x="${x + 4}" y="${filas.chico}" width="118" height="150" rx="16" fill="${p.hoja.pantallaNoche}"/>`;
    s += colocar(x - 111, filas.chico + 27, 96, dib(c, 'claro'));
    s += colocar(x + 15, filas.chico + 27, 96, dib(c, 'oscuro'));
    // Los dos juntos: el de la app y el camino, con su nombre debajo, sobre un fondo de pantalla
    if (c !== 'erp') {
      const par = (y, modo, fondo, tinta) => {
        let t = `<rect x="${x - 125}" y="${y}" width="250" height="190" rx="18" fill="${fondo}"/>`;
        t += colocar(x - 108, y + 26, 96, dib('erp', modo)) + colocar(x + 12, y + 26, 96, dib(c, modo));
        t += texto(x - 60, y + 148, 'Coddvisor', { tam: 15, color: tinta, ancla: 'middle' }) + texto(x + 60, y + 148, 'Talento', { tam: 15, color: tinta, ancla: 'middle' });
        return t;
      };
      s += par(filas.telefono, 'claro', p.hoja.pantallaDia, COBALTO);
      s += par(filas.telefono + 210, 'oscuro', p.hoja.pantallaNoche, HOJA.tintaOscuro);
    }
  });
  s += texto(40, ALTO - 20, 'Hoja de trabajo. Sale de marca/taller/icono-talento/fuente.mjs. La aprobación final es de la fundadora.', { tam: 13, color: HOJA.texto3 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${ALTO}" width="${ANCHO}" height="${ALTO}"><title>Ícono de Coddvisor Talento: cuatro caminos</title>${s}</svg>\n`;
};

// ---------- El juego completo del camino elegido: A, el maletín (elegido el 15-dic-2026) ----------
const svg = (lado, cuerpo, titulo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" width="1024" height="1024"><title>${titulo}</title>${cuerpo}</svg>\n`;

// --- La luz (C30). Las reglas son las del gato entero: gato/LEEME.md, «Las reglas de la luz» ---
// El maletín con luz: conserva su filo. Lleva un hilo de luz en el borde de arriba y sombra hacia el fondo; la tapa y
// el cierre echan su sombra hacia abajo. En el modo teñido, la sombra es un gris del ícono de la app.
const fondoDelMaletin = (modo) => (modo === 'tenido' ? erp.luzTenida.sombra : CELESTE_OSCURO);
const maletinDefs = (modo) => recorte('', 'caja', CAJA) + luz('maletin', MALETIN(modo).cuerpo) +
  `<linearGradient id="tapaSombra" gradientUnits="userSpaceOnUse" x1="0" y1="77.5" x2="0" y2="83.5"><stop offset="0" stop-color="${MALETIN(modo).filo}" stop-opacity=".18"/><stop offset="1" stop-color="${MALETIN(modo).filo}" stop-opacity="0"/></linearGradient>`;
const siluetaDelMaletin = (c) => `<g transform="${EN_MALETIN}"><path d="${CAJA}" fill="${c}" stroke="${c}" stroke-width="${GROSOR.caja}" stroke-linejoin="round"/>` +
  `<path d="${ASA}" fill="none" stroke="${c}" stroke-width="${GROSOR.asa + 3}" stroke-linecap="round"/></g>`;
const maletinConLuz = (modo) => {
  const { filo, cierre } = MALETIN(modo);
  return `<g transform="${EN_MALETIN}">` +
    `<path d="${ASA}" fill="none" stroke="${filo}" stroke-width="${GROSOR.asa}" stroke-linecap="round"/>` +
    `<path d="${CAJA}" fill="none" stroke="${filo}" stroke-width="${GROSOR.caja}" stroke-linejoin="round"/><path d="${CAJA}" fill="url(#maletin)"/>` +
    dentro('', 'caja', banda('', 'M56 70.4H86', BLANCO, 0.45, 2, 1) + banda('', 'M54 89.5H88', fondoDelMaletin(modo), 0.4, 5, 2) + '<rect x="50" y="77.5" width="42" height="6" fill="url(#tapaSombra)"/>') +
    `<path d="${TAPA}" stroke="${filo}" stroke-width="${GROSOR.tapa}"/>` +
    `<rect ${CIERRE} rx="${GROSOR.cierreRadio}" fill="${filo}" opacity=".4" ${dif('', 0.5)} transform="translate(.5 1)"/>` +
    `<rect ${CIERRE} rx="${GROSOR.cierreRadio}" fill="${cierre}" stroke="${filo}" stroke-width="${GROSOR.cierre}"/></g>`;
};
// El gato con su maletín: todo lo que va delante del fondo.
const conLuz = (modo) => sombraDeLaCabeza('', modo) + cabezaConLuz('', true, undefined, true, modo) + contacto('', siluetaDelMaletin, modo) + maletinConLuz(modo);
const definido = (modo) => definir('', maletinDefs(modo), modo);

// iPhone: el cuadrado entero, sin esquinas redondas ni transparencia. El recorte lo hace el teléfono.
export const iphone = (modo) => svg(100, definido(modo) + fondoConLuz('', true, modo) + conLuz(modo), `Ícono de Coddvisor Talento para iPhone, ${modo}`);

// Android: lienzo de 108. A diferencia del de la app, el maletín no sale del recorte: una esquina cortada
// lo haría parecer roto. Por eso todo el dibujo, gato y maletín, entra en el círculo de 72 que muestra el
// teléfono, y la cara queda dentro del círculo seguro de 66.
export const ESCALA_ANDROID = 0.58;
const enAndroid = (d) => `<g transform="translate(54 54) scale(${ESCALA_ANDROID}) translate(-52 -54)">${d}</g>`;
const CUBRE = 'x="-50" y="-50" width="250" height="250"';
export const android = {
  delante: () => svg(108, definido('claro') + enAndroid(conLuz('claro')), 'Ícono de Coddvisor Talento para Android, capa de delante'),
  // El fondo lleva el mismo resplandor, agrandado al lienzo de 108.
  fondo: () => svg(108, `${definir('', '', 'claro')}<g transform="scale(${108 / 100})">${fondoConLuz('', true, 'claro')}</g>`, 'Ícono de Coddvisor Talento para Android, capa de fondo'),
  // Un solo color: los ojos, la tapa, el cierre y el filo alrededor del maletín son huecos. El teléfono le pone el color.
  unColor: () => svg(108, `<defs><mask id="cara" maskUnits="userSpaceOnUse" ${CUBRE}><rect ${CUBRE} fill="white"/><g transform="${EN_CABEZA}">${ojos('black')}</g>` +
    `<g transform="${EN_MALETIN}"><path d="${CAJA}" fill="black" stroke="black" stroke-width="6" stroke-linejoin="round"/><path d="${ASA}" fill="none" stroke="black" stroke-width="8.6" stroke-linecap="round"/></g></mask>` +
    `<mask id="caja" maskUnits="userSpaceOnUse" ${CUBRE}><rect ${CUBRE} fill="white"/><path d="${TAPA}" stroke="black" stroke-width="2.4"/><rect ${CIERRE} rx="1.8" fill="white" stroke="black" stroke-width="2"/></mask></defs>` +
    enAndroid(`<g mask="url(#cara)"><path d="${CABEZA}" transform="${EN_CABEZA}" fill="white"/></g><g transform="${EN_MALETIN}"><path d="${ASA}" fill="none" stroke="white" stroke-width="4.6" stroke-linecap="round"/><path d="${CAJA}" fill="white" mask="url(#caja)"/></g>`), 'Ícono de Coddvisor Talento para Android, un solo color'),
};

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  // La hoja de los caminos se queda aquí; los seis del ícono van a marca/logo/app/ desde que la fundadora los aprobó (C27).
  writeFileSync(new URL('./caminos.svg', import.meta.url), hoja());
  const guardar = (nombre, texto) => writeFileSync(new URL(`../../logo/app/coddvisor-talento-app-${nombre}.svg`, import.meta.url), texto);
  for (const modo of ['claro', 'oscuro', 'tenido']) guardar(`iphone-${modo}`, iphone(modo));
  guardar('android-delante', android.delante());
  guardar('android-fondo', android.fondo());
  guardar('android-un-color', android.unColor());
}
