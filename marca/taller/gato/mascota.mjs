// El gato entero, dibujado con las reglas del ícono de la app (C26): la misma cabeza, los mismos ojos y la misma luz.
// Es una propuesta para calcar y corregir: el dibujo final lo hace la persona que lleva la app (C25 de la brújula).
// Uso, desde la raíz del repositorio: node marca/taller/gato/mascota.mjs
// Escribe mascota.svg, la hoja para elegir. Lienzo de cada gato: 240 x 260, suelo en 244.
// Ningún color se escribe aquí: salen de marca/colores.css y de las paletas del ícono.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CABEZA, CABEZA_CAJA, OJOS, OJO, LUZ, luz, boleta, iphone as iconoApp } from '../icono-app/fuente.mjs';
import { maletin, iphone as iconoTalento } from '../icono-talento/fuente.mjs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const icono = JSON.parse(leer('../icono-app/paleta.json'));
const css = leer('../../colores.css');
const oscuroCss = css.slice(css.indexOf('[data-tema="oscuro"] {'));
const marca = (nombre, texto = css) => {
  const m = texto.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
const COBALTO = marca('cobalto');
const TOSTADO = marca('ambar-tostado');
const BLANCO = marca('blanco');
const HOJA = { texto2: marca('texto-2'), borde: marca('borde'), tintaOscuro: marca('tinta', oscuroCss), texto2Oscuro: marca('texto-2', oscuroCss) };

// Una sola luz para todo el gato, como la del ícono: el degradado claro del ícono, extendido sobre el lienzo entero
// con la misma dirección (LUZ). El cuerpo, las ancas y la cola llevan encima un tinte plano un poco más hondo:
// así se separan de la cabeza y de las patas sin ninguna línea.
const TONOS = icono.gato.claro;
const LIENZO = [240, 260];
const DESDE = [LIENZO[0] * LUZ.x1, LIENZO[1] * LUZ.y1], HASTA = [LIENZO[0] * LUZ.x2, LIENZO[1] * LUZ.y2];
const TINTE = 0.22;
const degradado = (id, transformar = '') => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${DESDE[0]}" y1="${DESDE[1]}" x2="${HASTA[0]}" y2="${HASTA[1]}"${transformar && ` gradientTransform="${transformar}"`}>` +
  TONOS.map((c, i) => `<stop offset="${i / (TONOS.length - 1)}" stop-color="${c}"/>`).join('') + '</linearGradient>';

// Las seis caras de siempre (las de bocetos.svg), para poder comparar.
export const ANIMOS = ['atento', 'contento', 'pensando', 'preocupado', 'dormido', 'celebrando'];
// ojo: cómo está el ojo. mirada: hacia dónde mira, en radios de ojo. giro: cuánto se ladea la cabeza.
// orejas: cuántos grados caen hacia afuera.
const CARA = {
  atento: { ojo: 'abierto', mirada: [0, 0], giro: 0, orejas: 0 },
  contento: { ojo: 'feliz', mirada: [0, 0], giro: 4, orejas: 0 },
  pensando: { ojo: 'abierto', mirada: [0.3, -0.32], giro: -8, orejas: 0 },
  preocupado: { ojo: 'preocupado', mirada: [-0.25, -0.2], giro: 0, orejas: 20 },
  dormido: { ojo: 'cerrado', mirada: [0, 0], giro: 0, orejas: 8 },
  celebrando: { ojo: 'feliz', mirada: [0, 0], giro: 0, orejas: 0 },
};

const [CX0, CY0, CX1, CY1] = CABEZA_CAJA;
const CENTRO = [(CX0 + CX1) / 2, (CY0 + CY1) / 2];
// La cabeza mide 1.45 veces la del ícono: unos 100 de ancho, algo menos de la mitad del alto del gato sentado.
const ESCALA = 1.45;
// El grosor de los trazos de los ojos cerrados, en el lienzo de la cabeza: el de los renglones de la boleta (6), algo menos.
const TRAZO = 5;

// La cabeza del ícono con las orejas caídas: cada oreja gira hacia afuera sobre su base. Los números salen del trazo
// del ícono (CABEZA); no se copia ninguno.
const N = CABEZA.match(/-?\d+(?:\.\d+)?/g).map(Number);
const girar = ([x, y], [px, py], grados) => {
  const a = (grados * Math.PI) / 180, dx = x - px, dy = y - py;
  return [px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a)].map((v) => +v.toFixed(2));
};
const trazoCabeza = (grados) => {
  if (!grados) return CABEZA;
  const izq = [[N[0], N[2]], [N[3], N[4]], [N[5], N[6]], [N[7], N[8]]].map((p) => girar(p, [N[9], N[10]], -grados));
  const der = [[N[24], N[25]], [N[26], N[27]], [N[28], N[29]], [N[30], N[31]]].map((p) => girar(p, [N[22], N[23]], grados));
  const P = (p) => p.join(' ');
  return `M${N[0]} ${N[1]}L${P(izq[0])}C${P(izq[1])} ${P(izq[2])} ${P(izq[3])}L${N[9]} ${N[10]}C${N.slice(11, 17).join(' ')}H${N[17]}C${N.slice(18, 24).join(' ')}` +
    `L${P(der[0])}C${P(der[1])} ${P(der[2])} ${P(der[3])}L${N[30]} ${N[32]}C${N.slice(33, 39).join(' ')}H${N[39]}C${N.slice(40, 46).join(' ')}Z`;
};

// Un ojo, en el lienzo de la cabeza. Sin boca, sin nariz, sin bigotes: como el ícono, el gato habla con los ojos.
const ojo = (id, x, i, { ojo: estado, mirada: [mx, my] }) => {
  const { y, r, luz: brillo } = OJO;
  if (estado === 'feliz') return `<path d="M${x - r} ${y + 2}Q${x} ${y - r * 1.25} ${x + r} ${y + 2}" fill="none" stroke="${COBALTO}" stroke-width="${TRAZO}" stroke-linecap="round"/>`;
  if (estado === 'cerrado') return `<path d="M${x - r} ${y - 1}Q${x} ${y + r * 0.95} ${x + r} ${y - 1}" fill="none" stroke="${COBALTO}" stroke-width="${TRAZO}" stroke-linecap="round"/>`;
  const cx = x + mx * r, cy = y + my * r;
  const lleno = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COBALTO}"/><circle cx="${cx + brillo.dx}" cy="${cy + brillo.dy}" r="${brillo.r}" fill="${BLANCO}"/>`;
  if (estado !== 'preocupado') return lleno;
  // Preocupado: un párpado suave corta el ojo por fuera; por dentro casi no lo toca. Lo demás lo dicen las orejas.
  const dentro = i === 0 ? 1 : -1, alto = (lado) => (lado === dentro ? cy - r * 1.05 : cy - r * 0.4);
  const corte = `M${cx - r - 2} ${alto(-1)}L${cx + r + 2} ${alto(1)}V${cy + r + 2}H${cx - r - 2}Z`;
  return `<clipPath id="${id}parpado${i}"><path d="${corte}"/></clipPath><g clip-path="url(#${id}parpado${i})">${lleno}</g>`;
};

// La cabeza, con su centro en (x, y). Su degradado lleva la transformación al revés, para que la luz sea la del gato entero.
const cabeza = (id, x, y, cara, escala = ESCALA) => {
  const va = `translate(${x} ${y}) rotate(${cara.giro}) scale(${escala}) translate(${-CENTRO[0]} ${-CENTRO[1]})`;
  const vuelve = `translate(${CENTRO[0]} ${CENTRO[1]}) scale(${1 / escala}) rotate(${-cara.giro}) translate(${-x} ${-y})`;
  return `<defs>${degradado(`${id}cab`, vuelve)}</defs><g transform="${va}">` +
    `<path d="${trazoCabeza(cara.orejas)}" fill="url(#${id}cab)"/>${OJOS.map((x0, i) => ojo(id, x0, i, cara)).join('')}</g>`;
};

// Las piezas. «hondo» suma el tinte encima.
const hondo = (forma) => forma(`url(#ID)`) + forma(TOSTADO, TINTE);
const relleno = (d) => (color, op = 1) => `<path d="${d}" fill="${color}" opacity="${op}"/>`;
const elipse = (x, y, rx, ry) => (color, op = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}" opacity="${op}"/>`;
const trazo = (d, ancho) => (color, op = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" opacity="${op}"/>`;
// Una pata o un brazo de un punto a otro: una cápsula sin tinte, como la cabeza.
const brazo = (x1, y1, x2, y2, ancho) => trazo(`M${x1} ${y1}L${x2} ${y2}`, ancho)('url(#ID)');
const cola = (d, ancho = 16) => hondo(trazo(d, ancho));
const sombra = (x, ancho) => `<ellipse cx="${x}" cy="246" rx="${ancho}" ry="5" fill="${COBALTO}" opacity=".12"/>`;

// Sentado de frente: ancas anchas a los lados, patas delanteras largas al centro, la cabeza tapa el borde del cuerpo.
const CUERPO = 'M78 128C64 160 58 196 60 222Q62 244 88 244H152Q178 244 180 222C182 196 176 160 162 128Z';
const tronco = () => hondo(relleno(CUERPO)) + hondo(elipse(82, 224, 26, 22)) + hondo(elipse(158, 224, 26, 22));
const patas = (y = 160, luz = 6, alza = 0) => brazo(120 - luz / 2 - 9, y + 9 - alza, 120 - luz / 2 - 9, 235 - alza, 18) + brazo(120 + luz / 2 + 9, y + 9, 120 + luz / 2 + 9, 235, 18);
const ALTO = 92;
const sentado = (id, cara, { delante = '', colaD = 'M160 238C204 246 222 206 202 176', patasD = patas(), y = ALTO } = {}) =>
  sombra(120, 70) + cola(colaD) + tronco() + patasD + cabeza(id, 120, y, cara) + delante;

const POSES = {
  atento: (id, c) => sentado(id, c),
  contento: (id, c) => sentado(id, c),
  // Pensando: un antebrazo corto, del hombro a la barbilla.
  pensando: (id, c) => sentado(id, c, { delante: brazo(152, 162, 138, 132, 22) }),
  // Preocupado: las orejas caen, la cabeza se hunde, la cola se aprieta contra las patas.
  preocupado: (id, c) => sentado(id, c, { y: ALTO + 6, colaD: 'M150 240C176 248 192 240 186 224', patasD: patas(164, 4) }),
  // Dormido: echado como un pan, con la cola alrededor.
  dormido: (id, c) => sombra(124, 84) + cola('M204 236C222 222 214 200 198 198', 15) + hondo(relleno('M54 226C54 186 92 164 134 164C180 164 210 190 210 224Q210 244 190 244H72Q54 244 54 226Z')) +
    brazo(70, 238, 100, 238, 14) + brazo(106, 239, 136, 239, 12) + cabeza(id, 96, 192, c, 1.25),
  // Celebrando: sentado, sin saltar: los ojos contentos y la cola alzada con la punta en gancho.
  celebrando: (id, c) => sentado(id, c, { colaD: 'M158 236C182 200 188 156 180 126C176 110 162 108 160 120' }),
};

// Un gato con una cara. «id» separa los degradados cuando hay varios gatos en la misma hoja.
const conId = (id, d) => `<defs>${degradado(id)}</defs>` + d.replaceAll('url(#ID)', `url(#${id})`);
export const gato = (animo = 'atento', id = 'g') => conId(id, POSES[animo](id, CARA[animo]));

// Con lo que lleva en la mano: la boleta (la app del negocio) o el maletín (Talento).
export const conBoleta = (id = 'b') => conId(id, sentado(id, CARA.atento, {
  delante: `<clipPath id="${id}corte"><rect x="0" y="0" width="240" height="214"/></clipPath><g clip-path="url(#${id}corte)"><g transform="translate(122 156) rotate(-5) scale(1.45) translate(-73 -60)">${boleta('claro')}</g></g>` +
    brazo(100, 212, 100, 212, 24) + brazo(146, 210, 146, 210, 24),
}));
// El maletín cuelga de una pata por el asa, sin tocar el suelo. La cola pasa al otro lado.
export const conMaletin = (id = 'm') => conId(id, sentado(id, CARA.contento, {
  colaD: 'M80 238C36 246 18 206 38 176',
  delante: brazo(150, 150, 170, 180, 20) + maletin(id, 'claro', 'translate(172 182) rotate(-3) scale(1.4) translate(-71 -60)') + brazo(172, 184, 172, 184, 22),
}));

// Lo que se usa de 32 px para abajo: solo la cabeza del ícono, en color plano y sin punto de luz.
export const enChico = () => `<g transform="translate(120 130) scale(2.6) translate(${-CENTRO[0]} ${-CENTRO[1]})"><path d="${CABEZA}" fill="${TONOS[1]}"/>${OJOS.map((x) => `<circle cx="${x}" cy="${OJO.y}" r="${OJO.r}" fill="${COBALTO}"/>`).join('')}</g>`;

// La hoja para elegir.
const LETRA = 'Geist, system-ui, sans-serif';
const texto = (x, y, t, { tam = 16, peso = 400, color = COBALTO, ancla = 'start' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${LETRA}" font-size="${tam}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}">${t}</text>`;
const en = (x, y, escala, d) => `<g transform="translate(${x} ${y}) scale(${escala})">${d}</g>`;
const sinSvg = (s) => s.replace(/^<svg[^>]*>/, '').replace('</svg>\n', '').replace(/<title>.*?<\/title>/, '');

const REGLAS = [
  ['La cabeza es la del ícono', 'El mismo trazo y las mismas orejas. Mide algo menos de la mitad del gato.'],
  ['Habla con los ojos y las orejas', 'Sin boca, nariz ni bigotes. Ojos llenos con un punto de luz arriba a la derecha.'],
  ['Una sola luz, sin líneas', 'El degradado del ícono cubre al gato entero, de arriba a la izquierda hacia abajo.'],
  ['Un tinte separa', 'Cuerpo, ancas y cola llevan un tinte plano más hondo; cabeza y patas, no.'],
  ['Todo redondo', 'Patas como cápsulas, cola de trazo grueso con punta redonda. Ninguna esquina.'],
  ['Los objetos llevan filo', 'La boleta y el maletín, con su borde oscuro; el gato nunca.'],
];

const hoja = () => {
  const W = 1440;
  let d = `<rect width="${W}" height="2010" fill="${BLANCO}"/>`;
  d += texto(60, 74, 'El gato del ícono, entero', { tam: 40, peso: 700 });
  d += texto(60, 108, 'Propuesta para calcar y corregir (C25). Sale de las reglas del ícono de la app (C26).', { tam: 18, color: HOJA.texto2 });
  // Las reglas, a la izquierda; el gato grande, a la derecha: sobre el azul del ícono y sobre blanco.
  REGLAS.forEach(([t, s], i) => {
    const y = 176 + i * 74;
    d += `<circle cx="74" cy="${y - 6}" r="14" fill="${COBALTO}"/>` + texto(74, y - 0.5, String(i + 1), { tam: 15, peso: 700, color: BLANCO, ancla: 'middle' });
    d += texto(102, y, t, { tam: 20, peso: 700 }) + texto(102, y + 26, s, { tam: 16, color: HOJA.texto2 });
  });
  d += `<defs>${luz('fondoHoja', icono.fondo.claro)}</defs><rect x="760" y="140" width="300" height="420" rx="28" fill="url(#fondoHoja)"/>` + en(770, 170, 1.2, gato('atento', 'g0'));
  d += `<rect x="1080" y="140" width="300" height="420" rx="28" fill="none" stroke="${HOJA.borde}" stroke-width="2"/>` + en(1090, 170, 1.2, gato('atento', 'g1'));
  // Las seis caras, sobre claro y sobre cobalto.
  const fila = (y, fondo, tinta) => {
    let f = fondo ? `<rect y="${y - 30}" width="${W}" height="350" fill="${fondo}"/>` : '';
    ANIMOS.forEach((a, i) => {
      const x = 40 + i * 230;
      f += en(x, y, 0.88, gato(a, `c${y}${i}`)) + texto(x + 106, y + 262, a, { tam: 16, peso: 600, color: tinta, ancla: 'middle' });
    });
    return f;
  };
  d += texto(60, 640, 'Las seis caras', { tam: 26, peso: 700 });
  d += fila(670, '', COBALTO) + fila(1010, COBALTO, HOJA.tintaOscuro);
  // Con lo que lleva cada app, junto a su ícono, y los tamaños chicos.
  d += texto(60, 1390, 'Con lo que lleva cada app, y en chico', { tam: 26, peso: 700 });
  d += en(40, 1420, 1, conBoleta()) + texto(160, 1700, 'Con la boleta: la app del negocio', { tam: 16, peso: 600, ancla: 'middle' });
  d += en(300, 1420, 1, conMaletin()) + texto(420, 1700, 'Con el maletín: Talento', { tam: 16, peso: 600, ancla: 'middle' });
  const ico = (x, y, lado, cuerpo, id) => `<svg x="${x}" y="${y}" width="${lado}" height="${lado}" viewBox="0 0 100 100"><clipPath id="${id}"><rect width="100" height="100" rx="22.37"/></clipPath><g clip-path="url(#${id})">${sinSvg(cuerpo)}</g></svg>`;
  d += ico(620, 1460, 120, iconoApp('claro'), 'icoA') + ico(620, 1600, 120, iconoTalento('claro').replaceAll('id="', 'id="t').replaceAll('url(#', 'url(#t'), 'icoT');
  d += texto(680, 1740, 'Sus íconos', { tam: 16, peso: 600, ancla: 'middle' });
  [[96, 'g96'], [48, 'g48'], [32, 'g32'], [24, 'g24']].forEach(([lado, id], i) => {
    const x = 820 + i * 140, y = 1560 - lado / 2, chico = lado <= 32;
    const caja = (dy, d1) => `<svg x="${x}" y="${y + dy}" width="${lado}" height="${lado * 260 / 240}" viewBox="0 0 240 260">${d1}</svg>`;
    d += caja(0, chico ? enChico() : gato('atento', id)) + caja(150, chico ? enChico() : gato('contento', id + 'c'));
    d += texto(x + lado / 2, 1800, `${lado} px`, { tam: 16, peso: 600, ancla: 'middle' });
  });
  d += texto(1100, 1830, 'De 32 px para abajo, solo la cabeza, plana', { tam: 14, color: HOJA.texto2, ancla: 'middle' });
  d += texto(60, 1900, 'Lo que no se sabe: si se reconoce de lejos como el gato del ícono (se prueba con personas), y cómo se mueve.', { tam: 16, color: HOJA.texto2 });
  d += texto(60, 1928, 'Las expresiones salen solo de los ojos, la cabeza y las patas; «preocupado» depende de las orejas y hay que mirarla en chico.', { tam: 16, color: HOJA.texto2 });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="2010" viewBox="0 0 ${W} 2010"><title>El gato del ícono, entero: reglas, caras y tamaños</title>${d}</svg>\n`;
};

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  writeFileSync(new URL('./mascota.svg', import.meta.url), hoja());
}
