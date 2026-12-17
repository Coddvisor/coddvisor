// El gato del ícono, entero: la mascota, dibujada desde el ícono de la app (C26). Es una propuesta para calcar y
// corregir; el dibujo final lo hace la persona que lleva la app (C25 de la brújula).
// Uso, desde la raíz del repositorio: node marca/taller/gato/mascota.mjs
// Escribe mascota.svg, la hoja del proceso. Lienzo del gato: 240 x 260. Las reglas de luz y de unión están en LEEME.md.
// Ningún color se escribe aquí: salen de marca/colores.css, de la paleta del ícono y de paleta.json. El blanco y el
// negro de las máscaras no son colores: dicen qué se ve y qué no.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CABEZA, CABEZA_CAJA, OJOS, OJO, LUZ } from '../icono-app/fuente.mjs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const icono = JSON.parse(leer('../icono-app/paleta.json'));
const propia = JSON.parse(leer('./paleta.json')).mascota;
const css = leer('../../colores.css');
const oscuroCss = css.slice(css.indexOf('[data-tema="oscuro"] {'));
const marca = (nombre, texto = css) => {
  const m = texto.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
const COBALTO = marca('cobalto');
const BLANCO = marca('blanco');
const HOJA = { guia: marca('azul-real'), texto2: marca('texto-2'), borde: marca('borde'), superficie: marca('superficie'), tintaOscuro: marca('tinta', oscuroCss) };

// Los tres valores del gato. La base es el degradado del ícono. La sombra y la oclusión no son la base con gris: son
// más oscuras y tiran al rojo. La luz es más clara y tira al amarillo.
const BASE = icono.gato.claro;
const { sombra: SOMBRA, oclusion: OCLUSION, luz: BRILLO } = propia;

const LIENZO = [240, 260];
// Todo lo que pisa termina cerca de aquí. Lo de más lejos pisa un poco más arriba.
const SUELO = 245;
// El gato se dibuja 8 a la derecha y se corre, para que quede centrado con la cola.
const CORRE = -8;

const [CX0, CY0, CX1, CY1] = CABEZA_CAJA;
const CENTRO = [(CX0 + CX1) / 2, (CY0 + CY1) / 2];
// La cabeza del ícono: dónde va, cuánto mide y cuánto se ladea.
const CAB = { x: 108, y: 91, escala: 1.45, giro: 3 };
const enCabeza = (dx = 0, dy = 0) => `translate(${CAB.x + dx} ${CAB.y + dy}) rotate(${CAB.giro}) scale(${CAB.escala}) translate(${-CENTRO[0]} ${-CENTRO[1]})`;

// Las piezas. Todas llevan el mismo relleno, así que donde no hay sombra no se ve dónde termina una y empieza otra.
// El tronco: el pecho se adelanta bajo la barbilla y el lomo nace detrás de la mejilla.
const TRONCO = 'M80 120C66 134 60 152 64 172C68 194 70 216 72 236Q73 242 80 242H186C204 242 212 232 210 212C208 186 194 162 172 146C160 136 154 128 150 118Z';
// El anca: un huevo apoyado atrás, con el frente levantado para dejar salir la pata.
const ANCA = 'M146 176C158 158 188.5 158 198.5 175.25C205 186.5 211 200 211 214C211 226 208 236 203 241Q199 245 194 245H188C181 243 175 238 169 235C162 232 154 231 150 226C139 211 138 192 146 176Z';
// La pata de atrás asoma por debajo del anca.
const PATA_ATRAS = 'M160 245C156 245 153 242 153 239C153 235 155 233 158 231C165 227 176 229 184 234C190 238 192 242 190 245Z';
// Las patas de adelante, de una pieza con su pie: finas en la muñeca, anchas en el pie. Arriba se pierden en el pecho.
const PATA_LEJOS = 'M68 160C68 186 71 206 71 220C71 229 68 231 68 236C68 240 71 243 75 243H98C102 243 105 240 105 236C105 231 102 229 102 220C102 206 101 188 105 166Z';
const PATA_CERCA = 'M106 150C104 178 108 205 108 222C108 231 105 233 105 239C105 243 108 246 112 246H145C149 246 152 243 152 239C152 233 149 231 149 222C149 205 150 180 146 152Z';
// La cola nace debajo del anca, corre pegada a ella y sube afinándose.
const COLA = 'M170 238C192 244 220 242 230 222C238 204 236 184 228 172C223 165 216 166 217 173C218 178 222 184 223 196C225 214 216 230 196 232C186 233 178 232 170 230Z';
const PIEZAS = [COLA, TRONCO, PATA_LEJOS, PATA_ATRAS, ANCA, PATA_CERCA];

// --- Herramientas de luz ---
const DIFUMINADOS = [0.5, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7];
const idDif = (n) => String(n).replace('.', '_');
// Una forma difuminada: su borde decrece solo. Un degradado que termina en transparente igual deja borde; esto no.
const dif = (p, n) => `filter="url(#${p}d${idDif(n)})"`;
const forma = (p, d, color, op, n, mas = '') => `<path d="${d}" fill="${color}" opacity="${op}" ${dif(p, n)} ${mas}/>`;
const banda = (p, d, color, op, ancho, n) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" opacity="${op}" ${dif(p, n)}/>`;
const mancha = (p, cx, cy, rx, ry, color, op, n, giro = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}" opacity="${op}" ${dif(p, n)} transform="rotate(${giro} ${cx} ${cy})"/>`;
// Se difumina primero y se recorta después: así el difuminado no se sale de la pieza.
const dentro = (p, recorte, d, mascara = '') => `<g clip-path="url(#${p}${recorte})"${mascara && ` mask="url(#${p}${mascara})"`}>${d}</g>`;
// Una máscara que va de nada a todo entre dos puntos: con ella una sombra o una pieza aparece de a pocos.
// «huecos» son las piezas que van delante: debajo de ellas la sombra no se dibuja, para que no se transparente.
const aparece = (p, nombre, [x1, y1], [x2, y2], minimo = 0, huecos = []) =>
  `<linearGradient id="${p}${nombre}g" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="white" stop-opacity="${minimo}"/><stop offset="1" stop-color="white"/></linearGradient>` +
  `<mask id="${p}${nombre}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="300"><rect x="-20" y="-20" width="300" height="300" fill="url(#${p}${nombre}g)"/>${huecos.map((d) => `<path d="${d}" fill="black"/>`).join('')}</mask>`;
const recorte = (p, nombre, ...ds) => `<clipPath id="${p}${nombre}">${ds.map((d) => `<path d="${d}"/>`).join('')}</clipPath>`;
// La luz del ícono, de arriba a la izquierda hacia abajo, extendida al gato entero para que todas las piezas la compartan.
const luzDelIcono = (id, vuelve = '') => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${LIENZO[0] * LUZ.x1}" y1="${LIENZO[1] * LUZ.y1}" x2="${LIENZO[0] * LUZ.x2}" y2="${LIENZO[1] * LUZ.y2}"${vuelve && ` gradientTransform="${vuelve}"`}>` +
  BASE.map((c, i) => `<stop offset="${i / (BASE.length - 1)}" stop-color="${c}"/>`).join('') + '</linearGradient>';
const VUELVE_CABEZA = `translate(${CENTRO[0]} ${CENTRO[1]}) scale(${1 / CAB.escala}) rotate(${-CAB.giro}) translate(${-CAB.x} ${-CAB.y})`;

// Los filtros de difuminado que usa un dibujo. Cada uno se nombra con «p» y su medida.
const filtros = (p, medidas = DIFUMINADOS) => medidas.map((n) => `<filter id="${p}d${idDif(n)}" filterUnits="userSpaceOnUse" x="-40" y="-40" width="340" height="340"><feGaussianBlur stdDeviation="${n}"/></filter>`).join('');
// Las herramientas de luz, para otros dibujos del taller (exploracion-luz/).
export { forma, banda, mancha, dentro, aparece, recorte, filtros };

const defs = (p) => '<defs>' + luzDelIcono(`${p}base`) + luzDelIcono(`${p}cab`, VUELVE_CABEZA) + filtros(p) +
  recorte(p, 'tronco', TRONCO) + recorte(p, 'cuerpo', TRONCO, ANCA, PATA_ATRAS) + recorte(p, 'anca', ANCA) + recorte(p, 'atras', PATA_ATRAS) +
  recorte(p, 'lejos', PATA_LEJOS) + recorte(p, 'pecho', TRONCO, PATA_LEJOS) + recorte(p, 'cerca', PATA_CERCA) + recorte(p, 'cola', COLA) +
  // Las patas de adelante aparecen de a pocos desde el hombro; la sombra entre ellas y la que echa la de cerca, también.
  aparece(p, 'barbilla', [68, 0], [100, 0], 0.35) + aparece(p, 'hombroLejos', [0, 164], [0, 204]) + aparece(p, 'hombroCerca', [0, 158], [0, 178]) +
  aparece(p, 'entre', [0, 166], [0, 214], 0, [PATA_LEJOS, PATA_CERCA]) + aparece(p, 'echada', [0, 160], [0, 184], 0, [PATA_CERCA]) + aparece(p, 'despacio', [0, 166], [0, 214]) +
  // El pliegue del anca va abajo y adelante. Arriba, donde el anca mira a la luz, no hay pliegue.
  aparece(p, 'pliegue', [176, 172], [146, 212]) +
  // Abajo, el tronco se oscurece de a pocos: gira hacia el suelo.
  `<linearGradient id="${p}panza" gradientUnits="userSpaceOnUse" x1="0" y1="176" x2="0" y2="${SUELO}"><stop offset="0" stop-color="${SOMBRA}" stop-opacity="0"/><stop offset="1" stop-color="${SOMBRA}" stop-opacity=".18"/></linearGradient>` +
  '</defs>';

const base = (p, d, mas = '') => `<path d="${d}" fill="url(#${p}base)" ${mas}/>`;
// Los dedos: dos rayitas finas, una curvada hacia cada lado y sin difuminar. Son el único trazo del gato.
const dedos = (p, xs, y, alto) => xs.map((x, i) => `<path d="M${x} ${y}q${i ? 1.2 : -1.2} ${alto / 2} 0 ${alto}" fill="none" stroke="${OCLUSION}" stroke-width="1.3" stroke-linecap="round" opacity=".28"/>`).join('');
const LUZ_CABEZA = (p) => `<clipPath id="${p}cabeza"><path d="${CABEZA}"/></clipPath><g clip-path="url(#${p}cabeza)">` +
  mancha(p, 33, 41, 9, 13, BRILLO, 0.22, 5) + banda(p, 'M82 38V60C82 74 72 82 60 82H42', SOMBRA, 0.26, 9, 4) + '</g>';
const cabeza = (p, conLuz = false) => `<g transform="${enCabeza()}"><path d="${CABEZA}" fill="url(#${p}cab)"/>${conLuz ? LUZ_CABEZA(p) : ''}` +
  OJOS.map((x) => `<circle cx="${x}" cy="${OJO.y}" r="${OJO.r}" fill="${COBALTO}"/><circle cx="${x + OJO.luz.dx}" cy="${OJO.y + OJO.luz.dy}" r="${OJO.luz.r}" fill="${BLANCO}"/>`).join('') + '</g>';

// El suelo: una sombra ancha y suave, y bajo cada apoyo una corta que cae a la derecha con un núcleo fino justo debajo.
const apoyo = (p, cx, y, rx) => mancha(p, cx + 3, y, rx, 1.8, COBALTO, 0.3, 1.5) + mancha(p, cx + 1, y - 0.6, rx * 0.8, 0.9, COBALTO, 0.4, 0.5);
const suelo = (p) => mancha(p, 148, SUELO + 1.5, 88, 5, COBALTO, 0.16, 4) +
  apoyo(p, 87, 243.5, 17) + apoyo(p, 129, 246.5, 21) + apoyo(p, 176, 245.5, 19) +
  // La cola solo toca el suelo donde nace; más allá, su sombra es ancha y tenue.
  mancha(p, 204, 244.5, 8, 1.5, COBALTO, 0.26, 1.5) + mancha(p, 220, 245.5, 13, 3, COBALTO, 0.1, 3.5);

// El gato terminado. «p» separa los nombres cuando hay varios gatos en una misma hoja.
export const gato = (p = 'g', { cabezaConLuz = true } = {}) => `<g transform="translate(${CORRE} 0)">${defs(p)}${suelo(p)}` +
  // 1. La cola, detrás de todo. El cuerpo le echa sombra donde nace, y esa sombra se pierde al alejarse.
  base(p, COLA) + dentro(p, 'cola',
    forma(p, TRONCO, SOMBRA, 0.5, 4, 'transform="translate(6 2)"') + forma(p, ANCA, SOMBRA, 0.5, 4, 'transform="translate(6 2)"') +
    banda(p, 'M170 241C192 247 223 245 233 223C241 205 239 185 231 172', SOMBRA, 0.36, 7, 2.5)) +
  // 2. El tronco. Abajo gira hacia el suelo, el lomo se aleja de la luz y la cabeza le echa su sombra.
  base(p, TRONCO) + dentro(p, 'tronco',
    `<rect x="96" y="170" width="150" height="80" fill="url(#${p}panza)"/>` +
    banda(p, 'M158 136C174 146 188 160 196 176', SOMBRA, 0.3, 14, 6)) +
  dentro(p, 'tronco', forma(p, CABEZA, SOMBRA, 0.46, 5, `transform="${enCabeza(4, 9)}"`) + forma(p, CABEZA, OCLUSION, 0.34, 2, `transform="${enCabeza(1.5, 3.5)}"`), 'barbilla') +
  // 3. Entre las dos patas de adelante, la panza queda a oscuras. Arriba esa sombra se pierde: las patas salen del pecho.
  dentro(p, 'tronco', forma(p, 'M99 150C98 190 99 220 101 244H114C111 220 110 190 112 150Z', OCLUSION, 0.38, 3) + mancha(p, 153, 240, 6, 7, OCLUSION, 0.36, 2.5), 'entre') +
  // 4. La pata de lejos, con su lado derecho en sombra.
  `<g mask="url(#${p}hombroLejos)">` + base(p, PATA_LEJOS) + dentro(p, 'lejos',
    banda(p, 'M105 168C101 190 100 208 102 224', SOMBRA, 0.32, 12, 3.5) +
    dedos(p, [81, 91], 235.5, 5)) + '</g>' +
  dentro(p, 'pecho', mancha(p, 78, 176, 7, 34, BRILLO, 0.28, 7)) +
  // 5. La pata de atrás: el anca le echa sombra encima.
  base(p, PATA_ATRAS) + dentro(p, 'atras', forma(p, ANCA, OCLUSION, 0.4, 3, 'transform="translate(1 4)"') + mancha(p, 166, 239, 9, 3, BRILLO, 0.1, 2.5) + dedos(p, [164], 237.5, 4.5)) +
  // 6. El pliegue donde el anca se apoya en el tronco.
  dentro(p, 'tronco', forma(p, ANCA, SOMBRA, 0.44, 5, 'transform="translate(-5 -2)"'), 'pliegue') +
  // 7. El anca: luz arriba, y una banda de sombra metida un poco hacia adentro, para que el borde recoja luz del suelo.
  base(p, ANCA) + dentro(p, 'anca',
    mancha(p, 176, 186, 20, 10, BRILLO, 0.2, 7, 20) +
    banda(p, 'M195 170C203 182 207 200 205 216C203 230 196 237 186 239C177 240 168 235 160 231', SOMBRA, 0.34, 16, 6)) +
  // 8. La sombra que la pata de cerca echa a su derecha, sobre el anca y la pata de atrás.
  dentro(p, 'cuerpo', forma(p, PATA_CERCA, SOMBRA, 0.42, 4, 'transform="translate(7 3)"') + forma(p, PATA_CERCA, OCLUSION, 0.2, 1.5, 'transform="translate(2.5 1)"'), 'echada') +
  // 9. La pata de cerca: luz a la izquierda, sombra a la derecha, la muñeca apenas marcada.
  `<g mask="url(#${p}hombroCerca)">` + base(p, PATA_CERCA) + '</g>' + dentro(p, 'cerca',
    banda(p, 'M108 168C107 188 109 206 110 224', BRILLO, 0.26, 8, 4) + banda(p, 'M148 164C151 184 150 206 150 226', SOMBRA, 0.3, 13, 4), 'despacio') +
  dedos(p, [121, 135], 238, 5.5) +
  // 10. La cabeza del ícono. Su trazo y sus ojos no cambian; recibe la misma luz suave que el cuerpo.
  cabeza(p, cabezaConLuz) + '</g>';

// Los pasos del proceso, para la hoja.
const todas = (color) => PIEZAS.map((d) => `<path d="${d}" fill="${color}"/>`).join('') + `<path d="${CABEZA}" transform="${enCabeza()}" fill="${color}"/>`;
export const silueta = (color = COBALTO) => `<g transform="translate(${CORRE} 0)">${todas(color)}</g>`;
export const plano = (p = 'pl') => `<g transform="translate(${CORRE} 0)"><defs>${luzDelIcono(`${p}base`)}${luzDelIcono(`${p}cab`, VUELVE_CABEZA)}</defs>` +
  PIEZAS.map((d) => base(p, d)).join('') + cabeza(p) + '</g>';
export const construccion = () => silueta(HOJA.borde) +
  `<g fill="none" stroke="${HOJA.guia}" stroke-width="1.2" stroke-dasharray="4 3" transform="translate(${CORRE} 0)">` +
  `<rect x="${CAB.x - 51}" y="${CAB.y - 47}" width="102" height="94" rx="20" transform="rotate(${CAB.giro} ${CAB.x} ${CAB.y})"/>` +
  '<ellipse cx="86" cy="184" rx="24" ry="58"/><ellipse cx="176" cy="206" rx="34" ry="36"/>' +
  `<ellipse cx="87" cy="${SUELO - 8}" rx="18" ry="7"/><ellipse cx="128" cy="${SUELO - 7}" rx="22" ry="9"/><ellipse cx="176" cy="${SUELO - 6}" rx="20" ry="6"/>` +
  `<path d="M108 30C112 100 120 170 128 ${SUELO}" stroke-dasharray="0"/><path d="M172 238C214 242 236 206 222 170" stroke-dasharray="0"/></g>`;
// Solo las sombras y las luces, sobre blanco: se ve cómo decrece cada una.
export const soloLuz = (p = 'sl') => gato(p).replaceAll(`url(#${p}base)`, BLANCO).replaceAll(`url(#${p}cab)`, BLANCO);

// --- La hoja ---
const LETRA = 'Geist, system-ui, sans-serif';
const texto = (x, y, t, { tam = 16, peso = 400, color = COBALTO, ancla = 'start' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${LETRA}" font-size="${tam}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}">${t}</text>`;
const en = (x, y, escala, d) => `<g transform="translate(${x} ${y}) scale(${escala})">${d}</g>`;
const ventana = (x, y, ancho, alto, caja, d) => `<svg x="${x}" y="${y}" width="${ancho}" height="${alto}" viewBox="${caja}">${d}</svg>`;

const hoja = () => {
  const W = 1440, H = 2010;
  let d = `<rect width="${W}" height="${H}" fill="${BLANCO}"/>`;
  d += texto(60, 70, 'El gato del ícono, entero', { tam: 36, peso: 700 });
  d += texto(60, 102, 'Propuesta para calcar y corregir (C25). La cabeza es la del ícono de la app (C26): el mismo trazo y los mismos ojos.', { tam: 18, color: HOJA.texto2 });
  const pasos = [
    ['1. Construcción', 'Óvalos y líneas de postura', construccion()],
    ['2. Silueta', 'Se lee sin ningún detalle', silueta()],
    ['3. Un solo color', 'Todas las piezas, el mismo relleno', plano()],
    ['4. Solo la luz', 'Cada sombra decrece y se pierde', soloLuz()],
  ];
  pasos.forEach(([titulo, nota, dibujo], i) => {
    const x = 40 + i * 345;
    d += `<rect x="${x}" y="140" width="325" height="400" rx="20" fill="${HOJA.superficie}"/>` + en(x + 18, 160, 1.25, dibujo) +
      texto(x + 20, 512, titulo, { peso: 700, tam: 18 }) + texto(x + 20, 532, nota, { tam: 14, color: HOJA.texto2 });
  });
  d += `<defs><linearGradient id="azul" x1="${LUZ.x1}" y1="${LUZ.y1}" x2="${LUZ.x2}" y2="${LUZ.y2}">${icono.fondo.claro.map((c, i) => `<stop offset="${i}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
  d += `<rect x="40" y="580" width="520" height="560" rx="28" fill="url(#azul)"/>` + en(60, 600, 2, gato('az')) + texto(300, 1120, 'Sobre el azul del ícono', { ancla: 'middle', color: HOJA.tintaOscuro, peso: 600 });
  d += `<rect x="600" y="580" width="520" height="560" rx="28" fill="none" stroke="${HOJA.borde}" stroke-width="2"/>` + en(620, 600, 2, gato('bl')) + texto(860, 1120, 'Sobre blanco', { ancla: 'middle', peso: 600 });
  [[120, 700], [60, 880], [40, 1010]].forEach(([lado, y], i) => {
    d += ventana(1230 - lado / 2, y, lado, lado * LIENZO[1] / LIENZO[0], `0 0 ${LIENZO[0]} ${LIENZO[1]}`, gato(`ch${i}`)) + texto(1230, y + lado * LIENZO[1] / LIENZO[0] + 18, `${lado} px`, { ancla: 'middle', tam: 14, peso: 600 });
  });
  // De cerca: dónde se une cada parte.
  d += texto(60, 1200, 'De cerca: cómo se une cada parte', { tam: 26, peso: 700 });
  const cerca = [
    ['La cabeza y el pecho', 'La sombra es nítida junto a la barbilla y se pierde hacia abajo', '40 96 130 100'],
    ['Las patas y el pecho', 'Arriba no hay borde: las patas salen del pecho', '46 150 130 100'],
    ['El anca, la pata y la cola', 'El pliegue es fuerte abajo y se pierde arriba', '120 160 130 100'],
  ];
  cerca.forEach(([titulo, nota, caja], i) => {
    const x = 40 + i * 460;
    d += `<rect x="${x}" y="1230" width="440" height="${440 * 100 / 130}" rx="20" fill="${HOJA.superficie}"/>` + ventana(x, 1230, 440, 440 * 100 / 130, caja, gato(`c${i}`)) +
      texto(x + 4, 1600, titulo, { peso: 700, tam: 18 }) + texto(x + 4, 1622, nota, { tam: 14, color: HOJA.texto2 });
  });
  // Las reglas, cortas. Las largas están en LEEME.md.
  const reglas = [
    ['Una sola luz', 'Arriba a la izquierda, la del ícono. Todas las piezas comparten el mismo degradado.'],
    ['Tres valores', 'La base, la sombra y la oclusión. La sombra tira al rojo; nunca es gris ni marrón.'],
    ['La sombra decrece', 'Nítida junto a lo que la echa, se ablanda y se pierde al alejarse.'],
    ['La oclusión es chica', 'Lo más oscuro va solo donde dos partes se tocan o tocan el suelo.'],
    ['Bordes que se pierden', 'Donde no hay sombra no hay borde: así las partes son un solo cuerpo.'],
    ['Difuminar y después recortar', 'Cada sombra es una forma difuminada, recortada a la pieza que la recibe.'],
  ];
  d += texto(60, 1700, 'Las reglas', { tam: 26, peso: 700 });
  reglas.forEach(([titulo, nota], i) => {
    const x = 60 + (i % 2) * 690, y = 1746 + Math.floor(i / 2) * 76;
    d += `<circle cx="${x + 14}" cy="${y - 6}" r="14" fill="${COBALTO}"/>` + texto(x + 14, y - 0.5, String(i + 1), { tam: 15, peso: 700, color: BLANCO, ancla: 'middle' }) +
      texto(x + 42, y, titulo, { tam: 19, peso: 700 }) + texto(x + 42, y + 25, nota, { tam: 15, color: HOJA.texto2 });
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>El gato del ícono, entero: proceso, uniones y reglas</title>${d}</svg>\n`;
};

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  writeFileSync(new URL('./mascota.svg', import.meta.url), hoja());
}
