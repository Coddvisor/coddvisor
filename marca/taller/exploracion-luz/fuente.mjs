// A dónde puede llegar la luz: la cara y los íconos de la app, de Talento y de la web, con las reglas de luz del gato
// (gato/LEEME.md). Es una exploración para mirar y decidir: nada de esto está aprobado y ningún ícono cambia.
// Uso, desde la raíz del repositorio: node marca/taller/exploracion-luz/fuente.mjs
// Escribe exploracion.svg. Los íconos de hoy se dibujan con sus propios archivos, sin copiarlos.
// Ningún color se escribe aquí: salen de marca/colores.css y de las paletas del taller.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CABEZA, CABEZA_CAJA, EN_CABEZA, OJOS, OJO, PAPEL, EN_PAPEL, FILO_ANCHO, boleta, renglones, circulo, luz, iphone as appHoy } from '../icono-app/fuente.mjs';
import { CAJA, ASA, TAPA, CIERRE, EN_MALETIN, GROSOR, MALETIN, FILO, FONDO_ERP, iphone as talentoHoy } from '../icono-talento/fuente.mjs';
import { forma, banda, mancha, dentro, recorte, filtros } from '../gato/mascota.mjs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const app = JSON.parse(leer('../icono-app/paleta.json'));
const { sombra: SOMBRA, oclusion: OCLUSION, luz: BRILLO } = JSON.parse(leer('../gato/paleta.json')).mascota;
const css = leer('../../colores.css');
const marca = (nombre) => {
  const m = css.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
const COBALTO = marca('cobalto');
const BLANCO = marca('blanco');
const AZUL = marca('azul-real');
const CELESTE_OSCURO = marca('celeste-oscuro');
const AMBAR = marca('ambar');
const HOJA = { texto2: marca('texto-2'), borde: marca('borde'), superficie: marca('superficie') };
// El fondo de una pestaña del navegador en modo oscuro: la superficie oscura de la marca.
const oscuroCss = css.slice(css.indexOf('[data-tema="oscuro"] {'));
const PESTANA_OSCURA = oscuroCss.match(/--superficie:\s*(#[0-9A-Fa-f]{6})/)[1];
// La sombra sobre el azul del fondo, y el tinte del papel en sombra: los dos ya son del ícono de la app.
const NOCHE = app.boleta.filoOscuro;
const PAPEL_SOMBRA = app.boleta.renglon;
const FILO_CLARO = FILO('claro');

// Los difuminados de los íconos, en su lienzo de 100.
const DIF = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 7];
const difuso = (p, n, op, d, mas = '') => `<g opacity="${op}" filter="url(#${p}d${String(n).replace('.', '_')})" ${mas}>${d}</g>`;
const sinSvg = (s) => s.replace(/^<svg[^>]*>/, '').replace('</svg>\n', '').replace(/<title>.*?<\/title>/, '');
const conIds = (s, p) => s.replaceAll('id="', `id="${p}`).replaceAll('url(#', `url(#${p}`);

// --- La cara ---
// Un ojo. Con luz: echa una sombra muy chica sobre la cara y, por dentro, recoge algo de luz abajo, al centro.
const ojo = (p, x, i, conLuz, puntos = true) =>
  (conLuz ? dentro(p, 'cabeza', mancha(p, +(x + 0.6).toFixed(2), OJO.y + 0.9, OJO.r + 0.6, OJO.r + 0.6, SOMBRA, 0.16, 1)) : '') +
  circulo(x, OJO.y, OJO.r, COBALTO) +
  (conLuz ? dentro(p, `ojo${i}`, mancha(p, x, OJO.y + 5.2, 5, 2.6, AZUL, 0.3, 2)) : '') +
  (puntos ? circulo(x + OJO.luz.dx, OJO.y + OJO.luz.dy, OJO.luz.r, BLANCO) : '');
// La cabeza del ícono, en su lienzo. Con luz: luz arriba a la izquierda y sombra abajo a la derecha, las dos suaves.
const cabeza = (p, conLuz, relleno = `url(#${p}gato)`, puntos = true) => `<g transform="${EN_CABEZA}"><path d="${CABEZA}" fill="${relleno}"/>` +
  (conLuz ? dentro(p, 'cabeza', mancha(p, 33, 40, 11, 12, BRILLO, 0.3, 5) + banda(p, 'M82 28V60C82 74 72 82 60 82H42', SOMBRA, 0.2, 9, 5)) : '') +
  OJOS.map((x, i) => ojo(p, x, i, conLuz, puntos)).join('') + '</g>';
// La sombra que la cabeza echa sobre el fondo: cae abajo y a la derecha, y se pierde.
const sombraDeLaCabeza = (p) => `<g transform="translate(2.4 3.6)">${forma(p, CABEZA, NOCHE, 0.5, 3.5, `transform="${EN_CABEZA}"`)}</g>`;

const defs = (p, mas = '') => `<defs>${luz(`${p}fondo`, FONDO_ERP.claro)}${luz(`${p}gato`, app.gato.claro)}${filtros(p, DIF)}` +
  recorte(p, 'cabeza', CABEZA) + OJOS.map((x, i) => `<clipPath id="${p}ojo${i}"><circle cx="${x}" cy="${OJO.y}" r="${OJO.r}"/></clipPath>`).join('') +
  `<clipPath id="${p}enCabeza"><path d="${CABEZA}" transform="${EN_CABEZA}"/></clipPath>${mas}</defs>`;
// El fondo del ícono. Con luz: un resplandor muy suave arriba a la izquierda, de donde viene la luz.
const fondo = (p, conLuz) => `<rect width="100" height="100" fill="url(#${p}fondo)"/>` + (conLuz ? mancha(p, 26, 20, 38, 30, AZUL, 0.22, 7) : '');

// Lo que un objeto oscurece a su alrededor. Sobre el gato, solo la sombra de contacto, corta: más que eso se apila
// con la del ojo y ensucia. Sobre el fondo, y solo si no lleva filo, una sombra azul noche corrida hacia donde cae la luz.
// «silueta» devuelve el contorno del objeto pintado de un color.
const CAE = 'transform="translate(1.2 1.8)"';
const alrededor = (p, silueta, conFilo) => ({
  sobreFondo: conFilo ? '' : difuso(p, 2.5, 0.5, silueta(NOCHE), CAE),
  sobreGato: `<g clip-path="url(#${p}enCabeza)">${difuso(p, 1, 0.3, silueta(OCLUSION), CAE)}</g>`,
});
const icono = (p, objeto, masDefs = '') => defs(p, masDefs) + fondo(p, true) + objeto.halo.sobreFondo + sombraDeLaCabeza(p) + cabeza(p, true) + objeto.halo.sobreGato + objeto.dibujo;

// La cara sola: hoy, con luz, y solo la luz sobre blanco.
export const cara = (p, modo) => defs(p) + (modo === 'soloLuz' ? `<rect width="100" height="100" fill="${HOJA.superficie}"/>` : fondo(p, modo === 'luz')) +
  (modo === 'hoy' ? '' : sombraDeLaCabeza(p)) + cabeza(p, modo !== 'hoy', modo === 'soloLuz' ? BLANCO : undefined);

// --- La cara como ícono de la web: la idea de quien lleva la app, el 17-dic-2026 ---
// La cabeza, al centro del cuadrado y un poco más grande: sin boleta no hace falta dejarle lugar.
const [TX, TY, K, OX, OY] = EN_CABEZA.match(/-?\d*\.?\d+/g).map(Number);
const MEDIO = [(CABEZA_CAJA[0] + CABEZA_CAJA[2]) / 2, (CABEZA_CAJA[1] + CABEZA_CAJA[3]) / 2];
const AL_CENTRO = `translate(50 50.5) scale(1.08) translate(${+(-(TX + K * (MEDIO[0] + OX))).toFixed(3)} ${+(-(TY + K * (MEDIO[1] + OY))).toFixed(3)})`;
export const webCara = (p, puntos) => defs(p) + fondo(p, true) + `<g transform="${AL_CENTRO}">${sombraDeLaCabeza(p)}${cabeza(p, true, undefined, puntos)}</g>`;
// La pestaña del navegador: ahí no entra la luz. La cabeza va plana y de un color, con los ojos huecos.
const hueco = (x) => `M${x - OJO.r} ${OJO.y}a${OJO.r} ${OJO.r} 0 1 0 ${2 * OJO.r} 0a${OJO.r} ${OJO.r} 0 1 0 ${-2 * OJO.r} 0Z`;
const LADO_PESTANA = 74;
export const pestanaCara = (color) => ({
  caja: `${MEDIO[0] - LADO_PESTANA / 2} ${MEDIO[1] - LADO_PESTANA / 2} ${LADO_PESTANA} ${LADO_PESTANA}`,
  dibujo: `<path fill="${color}" fill-rule="evenodd" d="${CABEZA}${OJOS.map(hueco).join('')}"/>`,
});
const pestanaArchivo = leer('./antes/favicon.svg');
export const pestanaHoy = (color) => ({
  caja: pestanaArchivo.match(/viewBox="([^"]+)"/)[1],
  dibujo: `<path fill="${color}" fill-rule="evenodd" d="${pestanaArchivo.match(/ d="([^"]+)"/)[1]}"/>`,
});

// --- El ícono de la app ---
// El papel en sombra hacia abajo y a la derecha: sigue siendo blanco, pero ya no es plano.
const papelDefs = (p) => recorte(p, 'papel', PAPEL) +
  `<linearGradient id="${p}papelLuz" gradientUnits="userSpaceOnUse" x1="58" y1="62" x2="94" y2="106"><stop offset="0" stop-color="${PAPEL_SOMBRA}" stop-opacity="0"/><stop offset="1" stop-color="${PAPEL_SOMBRA}" stop-opacity=".18"/></linearGradient>`;
const boletaConLuz = (p, conFilo) => {
  const silueta = (c) => `<g transform="${EN_PAPEL}"><path d="${PAPEL}" fill="${c}"${conFilo ? ` stroke="${c}" stroke-width="${FILO_ANCHO}" stroke-linejoin="round"` : ''}/></g>`;
  return {
    halo: alrededor(p, silueta, conFilo),
    // La sombra del papel va debajo de los renglones, para no aclarar el oscuro.
    dibujo: `<g transform="${EN_PAPEL}">${boleta('claro', conFilo)}${dentro(p, 'papel', `<rect x="50" y="55" width="50" height="60" fill="url(#${p}papelLuz)"/>`)}${renglones('claro')}</g>`,
  };
};
export const appConLuz = (p, conFilo) => icono(p, boletaConLuz(p, conFilo), papelDefs(p));

// --- El ícono de Talento ---
const maletinDefs = (p) => recorte(p, 'caja', CAJA) + luz(`${p}maletin`, MALETIN('claro').cuerpo) +
  `<linearGradient id="${p}tapaSombra" gradientUnits="userSpaceOnUse" x1="0" y1="77.5" x2="0" y2="83.5"><stop offset="0" stop-color="${FILO_CLARO}" stop-opacity=".18"/><stop offset="1" stop-color="${FILO_CLARO}" stop-opacity="0"/></linearGradient>`;
const maletinConLuz = (p, conFilo) => {
  // Sin filo, el maletín crece un poco para pesar lo mismo que con su borde, y el asa se afina.
  const lugar = conFilo ? EN_MALETIN : `${EN_MALETIN} translate(71 79) scale(1.08) translate(-71 -79)`;
  const asa = conFilo ? GROSOR.asa : 3;
  const silueta = (c) => `<g transform="${lugar}"><path d="${CAJA}" fill="${c}"${conFilo ? ` stroke="${c}" stroke-width="${GROSOR.caja}" stroke-linejoin="round"` : ''}/>` +
    `<path d="${ASA}" fill="none" stroke="${c}" stroke-width="${asa + (conFilo ? 3 : 0)}" stroke-linecap="round"/></g>`;
  const trazo = conFilo ? FILO_CLARO : CELESTE_OSCURO;
  return {
    halo: alrededor(p, silueta, conFilo),
    dibujo: `<g transform="${lugar}">` +
      `<path d="${ASA}" fill="none" stroke="${trazo}" stroke-width="${asa}" stroke-linecap="round"/>` +
      (conFilo ? `<path d="${CAJA}" fill="none" stroke="${FILO_CLARO}" stroke-width="${GROSOR.caja}" stroke-linejoin="round"/>` : '') +
      `<path d="${CAJA}" fill="url(#${p}maletin)"/>` +
      // La caja: un hilo de luz en el borde de arriba, sombra hacia el fondo, y la tapa echa su sombra hacia abajo.
      dentro(p, 'caja', banda(p, 'M56 70.4H86', BLANCO, 0.45, 2, 1) + banda(p, 'M54 89.5H88', CELESTE_OSCURO, 0.4, 5, 2) + `<rect x="50" y="77.5" width="42" height="6" fill="url(#${p}tapaSombra)"/>`) +
      `<path d="${TAPA}" stroke="${trazo}" stroke-width="${GROSOR.tapa}"/>` +
      `<rect ${CIERRE} rx="${GROSOR.cierreRadio}" fill="${FILO_CLARO}" opacity=".4" filter="url(#${p}d0_5)" transform="translate(.5 1)"/>` +
      `<rect ${CIERRE} rx="${GROSOR.cierreRadio}" fill="${BLANCO}"${conFilo ? ` stroke="${FILO_CLARO}" stroke-width="${GROSOR.cierre}"` : ''}/></g>`,
  };
};
export const talentoConLuz = (p, conFilo) => icono(p, maletinConLuz(p, conFilo), maletinDefs(p));

// --- El ícono de la web (la foto de perfil y, en chico, la pestaña): lienzo de 64 ---
// El ícono y la pestaña de antes del 17-dic-2026 se guardan en antes/: marca/logo/ ya tiene los nuevos.
const webArchivo = leer('./antes/coddvisor-icono.svg');
const WEB = {
  trazo: webArchivo.match(/ d="([^"]+)"/)[1],
  cuadro: webArchivo.match(/<rect ([^/]*?) fill=/)[1],
  sube: webArchivo.match(/<g transform="([^"]+)"/)[1],
  ancho: webArchivo.match(/stroke-width="([^"]+)"/)[1],
};
export const webHoy = () => sinSvg(webArchivo.trim() + '\n').replace(/ role="img"[^>]*>/, '>');
const logo = (pintura) => `<g transform="${WEB.sube}"><path d="${WEB.trazo}" fill-rule="evenodd" stroke-linejoin="round" stroke-width="${WEB.ancho}" ${pintura}/></g>`;
// Los ojos del logo son huecos: se ve el fondo. La luz entra por ellos y se posa abajo a la derecha.
const OJOS_WEB = [[22.6, 38], [41.4, 38]];
export const webConLuz = (p) => `<defs>${luz(`${p}cuadro`, [FILO_CLARO, COBALTO])}${luz(`${p}gato`, app.gato.claro)}${filtros(p, DIF)}` +
  `<clipPath id="${p}cuadroC"><rect ${WEB.cuadro}/></clipPath>` +
  `<mask id="${p}logo" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">${logo('fill="white" stroke="white"')}</mask></defs>` +
  `<rect ${WEB.cuadro} fill="url(#${p}cuadro)"/><g clip-path="url(#${p}cuadroC)">` +
  mancha(p, 16, 12, 24, 18, AZUL, 0.2, 5) +
  OJOS_WEB.map(([x, y]) => mancha(p, x, y + 2.8, 4.4, 2.4, AZUL, 0.4, 1.5)).join('') +
  difuso(p, 2, 0.6, logo(`fill="${NOCHE}" stroke="${NOCHE}"`), 'transform="translate(1.4 2.2)"') + '</g>' +
  logo(`fill="url(#${p}gato)" stroke="url(#${p}gato)"`) +
  `<g mask="url(#${p}logo)">${mancha(p, 21, 25, 9, 8, BRILLO, 0.32, 4)}${banda(p, 'M51 20V40C51 47.5 45.5 52 39 52H26', SOMBRA, 0.3, 6, 3)}</g>`;

// --- La hoja ---
const LETRA = 'Geist, system-ui, sans-serif';
const texto = (x, y, t, { tam = 16, peso = 400, color = COBALTO, ancla = 'start' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${LETRA}" font-size="${tam}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}">${t}</text>`;
// Un ícono a un tamaño, con las esquinas que le pone el teléfono.
const RADIO = 22.37;
const pieza = (x, y, lado, id, d, lienzo = 100, radio = RADIO) => `<svg x="${x}" y="${y}" width="${lado}" height="${lado}" viewBox="0 0 ${lienzo} ${lienzo}">` +
  (radio ? `<clipPath id="${id}esq"><rect width="${lienzo}" height="${lienzo}" rx="${radio * lienzo / 100}"/></clipPath><g clip-path="url(#${id}esq)">${d}</g>` : d) + '</svg>';
const CHICOS = [120, 60, 40];

const ALTO = { grande: 300, chicos: 120 };
// Una fila de la hoja: cada columna, el dibujo en grande y debajo sus tamaños chicos, con su medida.
const fila = (y, titulo, nota, columnas, { lienzo = 100, radio = RADIO, chicos = CHICOS } = {}) => {
  let d = texto(60, y, titulo, { tam: 26, peso: 700 }) + texto(60, y + 26, nota, { tam: 16, color: HOJA.texto2 });
  columnas.forEach(([nombre, detalle, dibujo, propio = {}], i) => {
    const x = 60 + i * 450, y0 = y + 52;
    const lienzoC = propio.lienzo ?? lienzo, radioC = propio.radio ?? radio;
    d += pieza(x, y0, ALTO.grande, `g${y}${i}`, dibujo(`g${y}${i}`), lienzoC, radioC);
    let cx = x, pie = y0 + ALTO.grande + 16 + (chicos.length ? ALTO.chicos : -16);
    chicos.forEach((lado, j) => {
      d += pieza(cx, pie - lado, lado, `c${y}${i}${j}`, dibujo(`c${y}${i}${j}`), lienzoC, radioC) + texto(cx + lado / 2, pie + 18, `${lado} px`, { tam: 13, color: HOJA.texto2, ancla: 'middle' });
      cx += lado + 24;
    });
    const base = pie + (chicos.length ? 52 : 34);
    d += texto(x, base, nombre, { tam: 18, peso: 700 }) + texto(x, base + 22, detalle, { tam: 14, color: HOJA.texto2 });
  });
  return d;
};

const VISTO = [
  ['En grande, la luz suma', 'La cara deja de verse recortada, y la boleta y el maletín ganan cuerpo.'],
  ['En chico, con filo se lee como hoy', 'A 40 y 29 px la versión con filo, ya corregida, se lee igual que la de hoy. Sin filo, el maletín pierde el asa.'],
  ['Los dos íconos, con el mismo trato', 'Si se adopta la luz, que sea con filo en los dos: son hermanos, y el maletín lo necesita.'],
  ['La web con la cara de la app', 'Es más amable y es el mismo gato de la app. Pero es cambiar el logo: la cabeza en punta está en el logotipo, y no puede haber dos gatos.'],
  ['Los puntos blancos, según el tamaño', 'En grande dan vida a la mirada. A 32 y 16 px son un píxel suelto: ahí, mejor sin puntos.'],
  ['En la pestaña, sin luz', 'A 16 px va la cabeza plana, de un color. Las orejas en punta de hoy se leen algo mejor en ese tamaño.'],
  ['Lo que pide decidir', 'Los íconos están aprobados (C26 y C27) y la guía de marca no deja cambiar el logo ni ponerle sombras: es una decisión nueva de la fundadora.'],
];

const hoja = () => {
  const W = 1440, H = 3910;
  let d = `<rect width="${W}" height="${H}" fill="${BLANCO}"/>`;
  d += texto(60, 70, 'A dónde puede llegar la luz', { tam: 36, peso: 700 });
  d += texto(60, 102, 'Exploración: la cara y los íconos, con las reglas de luz del gato. Nada de esto está aprobado; los íconos de hoy no cambian.', { tam: 18, color: HOJA.texto2 });
  d += fila(170, '1. La cara', 'El trazo, los ojos y el punto de luz son los de hoy. Solo se suma la luz.', [
    ['Hoy', 'Plana, con el degradado del ícono', (p) => cara(p, 'hoy')],
    ['Con luz', 'Luz y sombra suaves; los ojos, con algo de fondo', (p) => cara(p, 'luz')],
    ['Solo la luz', 'Lo que se sumó, sobre blanco', (p) => cara(p, 'soloLuz')],
  ], { chicos: [] });
  d += fila(650, '2. El ícono de la app', 'Hoy lleva un filo oscuro alrededor de la boleta. Con luz, la boleta se separa por la sombra que deja alrededor.', [
    ['Hoy (aprobado, C26)', 'El de marca/taller/icono-app/', (p) => conIds(sinSvg(appHoy('claro')), p)],
    ['Con luz, con filo', 'El mismo dibujo, más la luz', (p) => appConLuz(p, true)],
    ['Con luz, sin filo', 'La sombra hace el trabajo del filo', (p) => appConLuz(p, false)],
  ]);
  d += fila(1270, '3. El ícono de Talento', 'El mismo gato. El maletín gana tapa, fondo y un asa con cuerpo.', [
    ['Hoy (aprobado, C27)', 'El de marca/taller/icono-talento/', (p) => conIds(sinSvg(talentoHoy('claro')), p)],
    ['Con luz, con filo', 'El mismo dibujo, más la luz', (p) => talentoConLuz(p, true)],
    ['Con luz, sin filo', 'La sombra hace el trabajo del filo', (p) => talentoConLuz(p, false)],
  ]);
  d += fila(1890, '4. El ícono de la web', 'La foto de perfil. Lleva el trazo exacto del logo; la guía de marca hoy no le permite sombras ni brillos.', [
    ['Hoy', 'El de antes del 17-dic-2026 (antes/)', () => webHoy()],
    ['Con luz', 'El mismo trazo, con la luz del gato', (p) => webConLuz(p)],
  ], { lienzo: 64, radio: 0, chicos: [120, 32, 16] });
  d += fila(2510, '5. La web, con la cara de la app', 'La idea: dejar de usar la cabeza del logo y poner en la web la misma cara de la app, con luz. Con o sin los puntos blancos de los ojos.', [
    ['Hoy', 'La cabeza del logo: orejas en punta, ojos huecos', () => webHoy(), { lienzo: 64, radio: 0 }],
    ['La cara, con puntos de luz', 'Los mismos ojos del ícono de la app', (p) => webCara(p, true)],
    ['La cara, sin puntos de luz', 'Queda la luz suave dentro del ojo', (p) => webCara(p, false)],
  ], { chicos: [120, 32, 16] });
  // La pestaña: la cabeza plana, de un color, sobre una pestaña clara y una oscura.
  d += texto(60, 3140, 'En la pestaña del navegador, sin luz', { tam: 20, peso: 700 }) + texto(60, 3164, 'A 32 y 16 px. La de hoy está dibujada sobre una grilla de 16 puntos; la cara nueva habría que ajustarla igual.', { tam: 15, color: HOJA.texto2 });
  [['Hoy', pestanaHoy], ['La cara', pestanaCara]].forEach(([nombre, dibujo], i) => {
    const x = 60 + i * 450;
    [[BLANCO, COBALTO, HOJA.borde], [PESTANA_OSCURA, AMBAR, PESTANA_OSCURA]].forEach(([papel, tinta, borde], j) => {
      const xx = x + j * 200, yy = 3190, g = dibujo(tinta);
      d += `<rect x="${xx}" y="${yy}" width="184" height="96" rx="12" fill="${papel}" stroke="${borde}" stroke-width="2"/>` +
        [[64, 16], [32, 96], [16, 144]].map(([lado, dx]) => `<svg x="${xx + dx}" y="${yy + 48 - lado / 2}" width="${lado}" height="${lado}" viewBox="${g.caja}">${g.dibujo}</svg>`).join('');
    });
    d += texto(x, 3312, nombre, { tam: 18, peso: 700 }) + texto(x + 400, 3312, '64, 32 y 16 px', { tam: 13, color: HOJA.texto2, ancla: 'end' });
  });
  d += texto(60, 3390, 'Lo que se ve', { tam: 26, peso: 700 });
  VISTO.forEach(([titulo, nota], i) => {
    const y = 3436 + i * 62;
    d += `<circle cx="74" cy="${y - 6}" r="14" fill="${COBALTO}"/>` + texto(74, y - 0.5, String(i + 1), { tam: 15, peso: 700, color: BLANCO, ancla: 'middle' }) +
      texto(102, y, titulo, { tam: 19, peso: 700 }) + texto(102, y + 24, nota, { tam: 15, color: HOJA.texto2 });
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>A dónde puede llegar la luz: la cara y los íconos</title>${d}</svg>\n`;
};

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  writeFileSync(new URL('./exploracion.svg', import.meta.url), hoja());
}
