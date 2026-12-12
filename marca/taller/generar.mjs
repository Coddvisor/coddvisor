// Genera las hojas del Taller Coddvisor en SVG. Uso: node generar.mjs <carpeta-destino>
// Los colores se leen de marca/colores.css: el script no escribe ninguno a mano.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { mancha as manchaIcono, recortado as recortadoIcono, nombresMancha, nombresRecortado, opacidadFondo } from './iconos/fuente.mjs';

const out = process.argv[2];
if (!out) throw new Error('Falta la carpeta de destino');
mkdirSync(out, { recursive: true });

const css = readFileSync(new URL('../colores.css', import.meta.url), 'utf8');
const bloque = (inicio) => {
  const desde = css.indexOf(inicio);
  if (desde < 0) throw new Error(`No se encontró «${inicio}» en marca/colores.css`);
  return css.slice(desde, css.indexOf('}', desde));
};
const leer = (texto, nombre) => {
  const m = texto.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
const claro = bloque(':root {');
const oscuro = bloque('[data-tema="oscuro"] {');
const C = {
  cobalto: leer(claro, 'cobalto'), ambar: leer(claro, 'ambar'), azul: leer(claro, 'azul-real'), celeste: leer(claro, 'celeste'),
  ambarTostado: leer(claro, 'ambar-tostado'), celesteOscuro: leer(claro, 'celeste-oscuro'), hielo: leer(claro, 'hielo'),
  celesteClaro: leer(claro, 'celeste-claro'), ambarClaro: leer(claro, 'ambar-claro'), ambarHondo: leer(claro, 'ambar-hondo'),
  tinta: leer(claro, 'tinta'), texto2: leer(claro, 'texto-2'), texto3: leer(claro, 'texto-3'), bordeFuerte: leer(claro, 'borde-fuerte'),
  borde: leer(claro, 'borde'), superficie: leer(claro, 'superficie'), fondo: leer(claro, 'fondo'), tarjeta: leer(claro, 'tarjeta'),
  fondoOsc: leer(oscuro, 'fondo'), tarjetaOsc: leer(oscuro, 'tarjeta'), bordeOsc: leer(oscuro, 'borde'),
  tintaOsc: leer(oscuro, 'tinta'), texto2Osc: leer(oscuro, 'texto-2'),
};
const T = 'font-family="Space Grotesk, Geist, sans-serif"';
const G = 'font-family="Geist, system-ui, sans-serif"';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (x, y, s, { size = 16, fill = C.tinta, weight = 400, font = G, anchor = 'start' } = {}) =>
  `<text x="${x}" y="${y}" ${font} font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
const svg = (w, h, body, titulo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n<title>${esc(titulo)}</title>\n${body}\n</svg>\n`;
const gato = (x, y, size, fill) =>
  `<g transform="translate(${x} ${y}) scale(${size / 64})"><g transform="translate(-11.52 -13.9) scale(1.36)"><path fill="${fill}" fill-rule="evenodd" stroke="${fill}" stroke-width="4.2" stroke-linejoin="round" d="M11.5 14.0L26.0 26.17H38.0L52.5 14.0V40.0A13.5 13.5 0 0 1 39.0 53.5H25.0A13.5 13.5 0 0 1 11.5 40.0ZM14.6 39.2a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM33.4 39.2a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z"/></g></g>`;
const encabezado = (w, titulo, sub) =>
  `<rect width="${w}" height="132" fill="${C.cobalto}"/>${gato(48, 34, 64, C.ambar)}` +
  txt(136, 74, titulo, { size: 34, weight: 700, font: T, fill: C.tintaOsc }) +
  txt(136, 106, sub, { size: 17, fill: C.texto2Osc });

// Grilla de un ícono de 24 a una escala dada, con su área viva de 20.
function grillaIcono(x, y, s, { lineas = true, keylines = false, fondo = C.tarjeta, borde = C.borde } = {}) {
  const L = 24 * s;
  let b = `<g id="grilla-${s}x" transform="translate(${x} ${y})">`;
  b += `<rect width="${L}" height="${L}" fill="${fondo}" stroke="${borde}"/>`;
  b += `<path d="M0 0H${L}V${L}H0Z M${2 * s} ${2 * s}V${22 * s}H${22 * s}V${2 * s}Z" fill="${C.ambarClaro}" fill-opacity="0.35" fill-rule="evenodd"/>`;
  if (lineas) {
    let d = '';
    for (let i = 1; i < 24; i++) d += `M${i * s} 0V${L}M0 ${i * s}H${L}`;
    b += `<path d="${d}" stroke="${borde}" stroke-width="${s >= 10 ? 1 : 0.5}"/>`;
  }
  b += `<rect x="${2 * s}" y="${2 * s}" width="${20 * s}" height="${20 * s}" fill="none" stroke="${C.ambarTostado}" stroke-width="${s >= 10 ? 2 : 1}"/>`;
  if (keylines) {
    const k = `fill="none" stroke="${C.celesteOscuro}" stroke-width="2" stroke-dasharray="8 6"`;
    b += `<circle cx="${12 * s}" cy="${12 * s}" r="${10 * s}" ${k}/>`;
    b += `<rect x="${3 * s}" y="${3 * s}" width="${18 * s}" height="${18 * s}" rx="${2 * s}" ${k}/>`;
    b += `<rect x="${2 * s}" y="${4 * s}" width="${20 * s}" height="${16 * s}" rx="${2 * s}" ${k}/>`;
    b += `<rect x="${4 * s}" y="${2 * s}" width="${16 * s}" height="${20 * s}" rx="${2 * s}" ${k}/>`;
    b += `<path d="M${12 * s} 0V${L}M0 ${12 * s}H${L}" stroke="${C.azul}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  }
  return b + '</g>';
}

// 1. Marca
{
  const W = 1440, H = 1340;
  let b = `<rect width="${W}" height="${H}" fill="${C.fondo}"/>` + encabezado(W, 'Taller Coddvisor: la marca', 'Los colores, las letras, los radios y los tiempos de movimiento que ya existen. Todo lo nuevo sale de aquí.');
  const fila = (y, titulo, items, fondo = C.fondo, tinta = C.tinta, t2 = C.texto2) => {
    let r = txt(48, y, titulo, { size: 22, weight: 700, font: T, fill: tinta });
    items.forEach(([n, hex, nota], i) => {
      const x = 48 + i * 170;
      r += `<rect x="${x}" y="${y + 20}" width="150" height="96" rx="12" fill="${hex}" stroke="${C.bordeFuerte}" stroke-opacity="0.5"/>`;
      r += txt(x, y + 140, n, { size: 15, weight: 500, fill: tinta });
      r += txt(x, y + 160, hex, { size: 14, fill: t2 });
      if (nota) r += txt(x, y + 179, nota, { size: 13, fill: t2 });
    });
    return r;
  };
  b += fila(184, 'Los cuatro colores de la marca', [
    ['Cobalto', C.cobalto, 'tinta, seriedad'], ['Ámbar', C.ambar, 'acción principal'], ['Azul real', C.azul, 'lo que se toca'], ['Celeste', C.celeste, 'gráficos, sobre oscuro'],
  ]);
  b += fila(404, 'Derivados', [
    ['Ámbar tostado', C.ambarTostado, 'ámbar sobre claro'], ['Celeste oscuro', C.celesteOscuro, 'trazos sobre claro'], ['Hielo', C.hielo, 'fondos suaves'],
    ['Celeste claro', C.celesteClaro, 'solo la franja'], ['Ámbar claro', C.ambarClaro, 'solo la franja'], ['Ámbar hondo', C.ambarHondo, 'botón presionado'],
  ]);
  b += fila(624, 'Neutros del modo claro', [
    ['Fondo', C.fondo], ['Superficie', C.superficie], ['Tarjeta', C.tarjeta], ['Borde', C.borde], ['Borde fuerte', C.bordeFuerte], ['Texto 2', C.texto2], ['Tinta', C.tinta],
  ]);
  b += `<rect x="0" y="830" width="${W}" height="230" fill="${C.fondoOsc}"/>`;
  b += fila(870, 'Neutros del modo oscuro', [
    ['Fondo', C.fondoOsc], ['Tarjeta', C.tarjetaOsc], ['Borde', C.bordeOsc], ['Texto 2', C.texto2Osc], ['Tinta', C.tintaOsc],
  ], C.fondoOsc, C.tintaOsc, C.texto2Osc);
  // Proporción 6/3/1
  b += txt(48, 1104, 'De cada diez partes: seis neutras, tres de cobalto y una de color vivo', { size: 20, weight: 700, font: T });
  b += `<rect x="48" y="1122" width="480" height="28" fill="${C.superficie}" stroke="${C.borde}"/><rect x="528" y="1122" width="240" height="28" fill="${C.cobalto}"/><rect x="768" y="1122" width="80" height="28" fill="${C.ambar}"/>`;
  // Letras, radios y tiempos
  b += txt(48, 1196, 'Space Grotesk: el logo y las piezas de marca', { size: 22, weight: 700, font: T });
  b += txt(48, 1228, 'Geist: todas las pantallas del sistema, pesos 400 y 500. Cifras: S/ 1,284.50', { size: 18 });
  b += txt(900, 1104, 'Radios', { size: 20, weight: 700, font: T });
  [8, 12, 20].forEach((r, i) => { b += `<rect x="${900 + i * 92}" y="1122" width="76" height="56" rx="${r}" fill="${C.hielo}" stroke="${C.celesteOscuro}"/>` + txt(900 + i * 92 + 38, 1156, `${r}`, { size: 15, anchor: 'middle' }); });
  b += txt(900, 1214, 'Movimiento', { size: 20, weight: 700, font: T });
  ['Presionar 90 ms, abrir 200 ms, cerrar 120 ms.', 'Una sola curva: (0.2, 0.8, 0.2, 1).', 'En el mostrador nada pasa de 200 ms.', 'La celebración de un hito espera la regla C17.']
    .forEach((l, i) => { b += txt(900, 1240 + i * 20, l, { size: 15, fill: C.texto2 }); });
  b += txt(48, 1300, 'El gato del logo no se estira, no se gira ni se recolorea. El gato ilustrado de los personajes es una versión aparte.', { size: 15, fill: C.texto3 });
  writeFileSync(path.join(out, '01-marca.svg'), svg(W, H, b, 'Taller Coddvisor: la marca'));
}

// 2. La grilla de la Mancha
let uidN = 0;
const uid = () => `h${uidN++}`;
const mancha = (k, x, y, tam, color, activo = false, oscuro = false) =>
  `<svg x="${x}" y="${y}" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="${color}" color="${color}">${manchaIcono(k, activo, uid(), oscuro ? opacidadFondo.oscuro : opacidadFondo.claro)}</svg>`;
const recorte = (k, x, y, tam, oscuro = false) =>
  `<svg x="${x}" y="${y}" width="${tam}" height="${tam}" viewBox="0 0 48 48">${recortadoIcono(k, oscuro ? 'oscuro' : 'claro', uid())}</svg>`;
const parrafos = (X, y0, notas, paso, ancho = 84) => {
  let b = '';
  notas.forEach(([t, d], i) => {
    const y = y0 + i * paso;
    b += txt(X, y, t, { size: 19, weight: 700, font: T });
    const palabras = d.split(' '); let linea = '', yy = y + 26;
    for (const p of palabras) { if ((linea + ' ' + p).length > ancho) { b += txt(X, yy, linea.trim(), { size: 15, fill: C.texto2 }); yy += 20; linea = ''; } linea += ' ' + p; }
    b += txt(X, yy, linea.trim(), { size: 15, fill: C.texto2 });
  });
  return b;
};
{
  const W = 1440, H = 1130, s = 20;
  let b = `<rect width="${W}" height="${H}" fill="${C.fondo}"/>` + encabezado(W, 'La grilla de la Mancha', 'Un ícono mide 24. Dos valores del mismo color: el frente entero y el fondo más suave. Reglas en iconos.md.');
  b += grillaIcono(48, 180, s, { keylines: true });
  b += `<g opacity="0.85">${mancha('fiado', 48, 180, 24 * s, C.tinta)}</g>`;
  b += parrafos(600, 200, [
    ['Dos valores del mismo color', 'El frente entero y el fondo al 50 % en claro y al 42 % en oscuro: profundidad con un solo color. En el cuaderno, el lomo es el fondo.'],
    ['El elegido, en ámbar', 'Cuando el ícono está elegido, su fondo pasa a un degradado ámbar y va dentro de la píldora. El frente no cambia.'],
    ['Nada en punta', 'Radio de 3 en las formas grandes y de 1.5 en las chicas. Los bordes caen en números enteros de la grilla.'],
    ['Huecos de 1.6 o más', 'Todo recorte y toda separación entre el frente y el fondo, para que no se cierren a 16 px.'],
    ['Cada uno distinto a 16 px', 'Dos íconos nunca comparten silueta. Si a 16 px se confunden, se cambia uno.'],
    ['Las cuatro guías', 'Círculo de 20, cuadrado de 18, ancho de 20 por 16 y alto de 16 por 20. Una forma redonda toca el círculo; una cuadrada, el cuadrado.'],
    ['En Figma, sin pluma', 'Rectángulos y círculos; Unir (Union) para sumarlos; Restar (Subtract) para los huecos; luego el radio de las esquinas.'],
  ], 98);
  b += txt(48, 920, 'La grilla a tamaño real, para copiar en cada ícono', { size: 18, weight: 700, font: T });
  b += grillaIcono(48, 940, 1, { lineas: false });
  b += grillaIcono(96, 940, 2, { lineas: true });
  b += grillaIcono(168, 940, 4, { lineas: true });
  b += txt(600, 920, 'El juego a 24 y a 16, en claro y en oscuro', { size: 18, weight: 700, font: T });
  b += `<rect x="600" y="940" width="380" height="120" rx="12" fill="${C.fondo}" stroke="${C.borde}"/><rect x="996" y="940" width="380" height="120" rx="12" fill="${C.fondoOsc}"/>`;
  [[C.tinta, 616, false], [C.tintaOsc, 1012, true]].forEach(([color, x0, oscuro]) => {
    nombresMancha.forEach((k, i) => {
      b += mancha(k, x0 + i * 50, 960, 24, color, i === 0, oscuro);
      b += mancha(k, x0 + 4 + i * 50, 1020, 16, color, false, oscuro);
    });
  });
  b += txt(48, 1100, 'El juego completo de esta hoja está en iconos/: un SVG por ícono, listo para la app.', { size: 15, fill: C.texto3 });
  writeFileSync(path.join(out, '02-grilla-de-iconos.svg'), svg(W, H, b, 'La grilla de la Mancha'));
}

// 3. Tablero de los primeros 20 íconos
{
  const nombres = ['Vender', 'Cobrar', 'Caja', 'Gastos', 'Productos', 'Clientes', 'Mi negocio', 'Más', 'Sin internet', 'Enviado',
    'Efectivo', 'Billetera del celular', 'Tarjeta', 'Fiado', 'Recordar', 'Buscar', 'Agregar', 'Escanear', 'Ajustes', 'Ayuda'];
  const W = 1440, H = 1300, s = 5, col = 5, cw = 264, ch = 190;
  let b = `<rect width="${W}" height="${H}" fill="${C.fondo}"/>` + encabezado(W, 'Los primeros 20 íconos: la caja y la barra de abajo', 'Dibuja cada uno en su casilla. Cuando estén los 20, se prueban abajo a tamaño real, en claro y en oscuro.');
  nombres.forEach((n, i) => {
    const x = 48 + (i % col) * cw, y = 172 + Math.floor(i / col) * ch;
    b += grillaIcono(x, y, s, { lineas: true });
    b += txt(x, y + 24 * s + 26, `${String(i + 1).padStart(2, '0')}  ${n}`, { size: 16, weight: 500 });
  });
  const y0 = 172 + 4 * ch + 20;
  b += txt(48, y0, 'Prueba a tamaño real: pega aquí los 20 íconos en cada fila', { size: 20, weight: 700, font: T });
  [['Claro', C.fondo, C.borde, C.tinta], ['Oscuro', C.fondoOsc, C.bordeOsc, C.tintaOsc]].forEach(([modo, bg, bd, tinta], m) => {
    const yy = y0 + 24 + m * 150;
    b += `<rect x="48" y="${yy}" width="${W - 96}" height="136" rx="12" fill="${bg}" stroke="${bd}"/>`;
    b += txt(68, yy + 30, modo, { size: 15, weight: 500, fill: tinta });
    [16, 20, 24, 28].forEach((t, j) => {
      const fy = yy + 52 + (j % 2) * 40, fx = 68 + Math.floor(j / 2) * 640;
      b += txt(fx, fy + t / 2 + 5, `${t}`, { size: 13, fill: tinta });
      for (let k = 0; k < 20; k++) b += `<rect x="${fx + 36 + k * (t + 4)}" y="${fy}" width="${t}" height="${t}" fill="none" stroke="${bd}" stroke-dasharray="2 2"/>`;
    });
  });
  writeFileSync(path.join(out, '03-tablero-de-iconos.svg'), svg(W, H, b, 'Los primeros 20 íconos'));
}

// 4. Hoja de modelo del personaje
{
  const W = 1600, H = 900;
  let b = `<rect width="${W}" height="${H}" fill="${C.fondo}"/>` + encabezado(W, 'Hoja de modelo: el gato ilustrado', 'Dibuja el mismo personaje desde cuatro lados. Las líneas guía mantienen la misma altura de orejas, ojos y pies en todas las vistas.');
  const vistas = ['De frente', 'Tres cuartos', 'De perfil', 'De espaldas'];
  const guias = [['Punta de las orejas', 240], ['Línea de los ojos', 380], ['Base de la cabeza', 470], ['Mitad del cuerpo', 610], ['Suelo', 760]];
  guias.forEach(([n, y]) => {
    b += `<path d="M200 ${y}H${W - 40}" stroke="${n === 'Suelo' ? C.tinta : C.celesteOscuro}" stroke-width="${n === 'Suelo' ? 2 : 1}" stroke-dasharray="${n === 'Suelo' ? '' : '8 6'}"/>`;
    b += txt(40, y + 5, n, { size: 14, fill: C.texto2 });
  });
  vistas.forEach((v, i) => {
    const x = 220 + i * 340;
    b += `<rect x="${x}" y="190" width="320" height="600" rx="12" fill="none" stroke="${C.borde}"/>`;
    b += `<path d="M${x + 160} 190V790" stroke="${C.borde}" stroke-dasharray="4 6"/>`;
    b += txt(x + 160, 830, v, { size: 18, weight: 700, font: T, anchor: 'middle' });
  });
  b += txt(40, 870, 'Altura total: unas tres cabezas y media. Si cambias la proporción, cambia también las guías aquí, para que todas las hojas la sigan.', { size: 15, fill: C.texto3 });
  writeFileSync(path.join(out, '04-hoja-de-modelo.svg'), svg(W, H, b, 'Hoja de modelo del gato'));
}

// 5. Hoja de expresiones
{
  const W = 1440, H = 1060;
  const ex = [['Atento', 'Esperando: mira a la persona.'], ['Contento', 'Algo salió bien.'], ['Pensando', 'Mientras carga o calcula.'],
    ['Preocupado, sin asustar', 'Un aviso. Nunca miedo ni culpa.'], ['Dormido', 'Sin internet: la venta igual se guarda.'], ['Celebrando', 'Un hito que pasa pocas veces.']];
  let b = `<rect width="${W}" height="${H}" fill="${C.fondo}"/>` + encabezado(W, 'Hoja de expresiones', 'Las seis caras que pide la app. La cabeza se queda igual: cambian los ojos, las orejas y la postura.');
  ex.forEach(([n, d], i) => {
    const x = 48 + (i % 3) * 456, y = 172 + Math.floor(i / 3) * 430;
    b += `<rect x="${x}" y="${y}" width="432" height="340" rx="16" fill="${C.tarjeta}" stroke="${C.borde}"/>`;
    b += `<circle cx="${x + 216}" cy="${y + 180}" r="110" fill="none" stroke="${C.celesteOscuro}" stroke-dasharray="8 6"/>`;
    b += `<path d="M${x + 216} ${y + 40}V${y + 320}M${x + 76} ${y + 180}H${x + 356}" stroke="${C.borde}" stroke-dasharray="4 6"/>`;
    b += txt(x, y + 372, n, { size: 20, weight: 700, font: T });
    b += txt(x, y + 398, d, { size: 15, fill: C.texto2 });
  });
  writeFileSync(path.join(out, '05-hoja-de-expresiones.svg'), svg(W, H, b, 'Hoja de expresiones'));
}

// 6. Marcos de la vitrina
{
  const escenas = [['Bienvenida', 'La primera vez que abre la app'], ['Sin ventas todavía', 'La lista de ventas vacía'], ['Sin gastos todavía', 'La lista de gastos vacía'],
    ['Sin productos todavía', 'El catálogo vacío'], ['Sin clientes todavía', 'La lista de clientes vacía'], ['Sin internet', 'La venta quedó guardada y se enviará sola'],
    ['Algo salió mal', 'Un error que no es culpa de ella'], ['Primera venta', 'Hito: una sola vez'], ['Semana cumplida', 'Hito semanal'],
    ['Mes cerrado', 'Hito: sabe cuánto ganó'], ['Guía para sacar el RUC', 'Acompaña el trámite'], ['Catálogo público vacío', 'Lo que ve antes de compartirlo']];
  const W = 1440, fw = 320, fh = 240, rowH = 336, H = 200 + Math.ceil(escenas.length / 2) * rowH + 40;
  let b = `<rect width="${W}" height="${H}" fill="${C.fondo}"/>` + encabezado(W, 'La vitrina: el kit de ilustraciones', 'Cada escena se dibuja una vez y se revisa en claro y en oscuro. En vector, sin texto dentro, de unos 20 KiB.');
  escenas.forEach(([n, d], i) => {
    const x = 48 + (i % 2) * 696, y = 172 + Math.floor(i / 2) * rowH;
    b += txt(x, y, `${String(i + 1).padStart(2, '0')}  ${n}`, { size: 19, weight: 700, font: T });
    b += txt(x, y + 22, d, { size: 14, fill: C.texto2 });
    b += `<rect x="${x}" y="${y + 36}" width="${fw}" height="${fh}" rx="12" fill="${C.fondo}" stroke="${C.bordeFuerte}"/>`;
    b += `<rect x="${x + fw + 16}" y="${y + 36}" width="${fw}" height="${fh}" rx="12" fill="${C.fondoOsc}" stroke="${C.bordeOsc}"/>`;
    b += txt(x + 12, y + 36 + fh - 12, 'Claro', { size: 13, fill: C.texto3 });
    b += txt(x + fw + 28, y + 36 + fh - 12, 'Oscuro', { size: 13, fill: C.texto2Osc });
  });
  writeFileSync(path.join(out, '06-vitrina.svg'), svg(W, H, b, 'La vitrina'));
}
// 7. La grilla del Recortado
{
  const W = 1440, H = 1100, s = 10;
  let b = `<rect width="${W}" height="${H}" fill="${C.fondo}"/>` + encabezado(W, 'La grilla del Recortado', 'Para la vitrina, de 40 px para arriba. Papel recortado con una sola luz, volumen y sombra de piso. Reglas en iconos.md.');
  const L = 48 * s;
  let d = ''; for (let i = 1; i < 48; i++) d += `M${i * s} 0V${L}M0 ${i * s}H${L}`;
  b += `<g transform="translate(48 180)"><rect width="${L}" height="${L}" fill="${C.tarjeta}" stroke="${C.borde}"/>`;
  b += `<path d="M0 0H${L}V${L}H0Z M${4 * s} ${4 * s}V${44 * s}H${44 * s}V${4 * s}Z" fill="${C.ambarClaro}" fill-opacity="0.35" fill-rule="evenodd"/>`;
  b += `<path d="${d}" stroke="${C.borde}" stroke-width="0.5"/>`;
  b += `<rect x="${4 * s}" y="${4 * s}" width="${40 * s}" height="${40 * s}" fill="none" stroke="${C.ambarTostado}" stroke-width="2"/>`;
  b += `<path d="M${24 * s} 0V${L}M0 ${24 * s}H${L}" stroke="${C.azul}" stroke-width="1.5" stroke-dasharray="4 4"/></g>`;
  b += `<g opacity="0.9">${recorte('negocio', 48, 180, L)}</g>`;
  b += parrafos(600, 200, [
    ['Una sola luz', 'Viene de arriba a la izquierda para todo el ícono: el degradado se mide sobre la grilla entera, no pieza por pieza. Lo de abajo a la derecha queda más oscuro.'],
    ['Tres tonos por material', 'Luz, base y sombra del mismo color, nunca hacia el gris. Salen de iconos/paleta.json, que propone los tokens de ilustración.'],
    ['Oclusión y sombra de piso', 'Una franja oscura donde una pieza se apoya en otra y una sombra de piso suave, corrida a la derecha. En oscuro, sin sombra de piso.'],
    ['Una sola cámara', 'De frente y un poco desde arriba: lo que tiene tapa la muestra como una franja más clara.'],
    ['Lo claro lleva borde', 'El papel y las franjas blancas llevan un tono crema o un borde fino, para no perderse sobre el fondo blanco.'],
    ['Nada que parezca una cara', 'Si las ventanas y la puerta forman una cara, se cambian: la tienda lleva una vitrina, no dos ojos.'],
  ], 100);
  b += txt(48, 760, 'El juego en claro y en oscuro, a 72 px', { size: 18, weight: 700, font: T });
  b += `<rect x="48" y="780" width="660" height="140" rx="12" fill="${C.fondo}" stroke="${C.borde}"/><rect x="732" y="780" width="660" height="140" rx="12" fill="${C.fondoOsc}"/>`;
  [[false, 64], [true, 748]].forEach(([oscuro, x0]) => {
    nombresRecortado.forEach((k, i) => { b += recorte(k, x0 + i * 106, 814, 72, oscuro); });
  });
  b += txt(48, 960, 'Cada ícono de esta hoja está en iconos/, en claro y en oscuro.', { size: 15, fill: C.texto3 });
  writeFileSync(path.join(out, '07-grilla-recortado.svg'), svg(W, H, b, 'La grilla del Recortado'));
}

// 8. El juego, un SVG por ícono
{
  const carpeta = path.join(out, 'iconos');
  mkdirSync(carpeta, { recursive: true });
  const solo = (vb, cuerpo) => `<svg xmlns="http://www.w3.org/2000/svg" width="${vb}" height="${vb}" viewBox="0 0 ${vb} ${vb}">${cuerpo}</svg>\n`;
  for (const k of nombresMancha) {
    writeFileSync(path.join(carpeta, `mancha-${k}.svg`), solo(24, manchaIcono(k, false, `mancha-${k}`)));
    writeFileSync(path.join(carpeta, `mancha-${k}-elegido.svg`), solo(24, manchaIcono(k, true, `mancha-${k}-elegido`)));
  }
  for (const k of nombresRecortado) for (const m of ['claro', 'oscuro']) {
    writeFileSync(path.join(carpeta, `recortado-${k}-${m}.svg`), solo(48, recortadoIcono(k, m, `recortado-${k}-${m}`)));
  }
}

console.log('listo');
