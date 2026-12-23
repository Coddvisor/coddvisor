// Bocetos del gato ilustrado: tres caminos, seis expresiones, tres poses. Lienzo de 240 x 260, suelo en 244.
// Quedan como registro: el 23-dic-2026 se eligió el cuarto camino, el gato del ícono (C31 de la brújula; mascota.mjs).
// El dibujo final lo hace la persona que lleva la app (C25).
// Uso, desde la raíz del repositorio: node marca/taller/gato/fuente.mjs
// Los colores salen de marca/colores.css y de paleta.json: ninguno se escribe a mano.
import { readFileSync, writeFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const paleta = JSON.parse(leer('./paleta.json'));
const css = leer('../../colores.css');
const marca = (nombre) => {
  const m = css.match(new RegExp(`--${nombre}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`Falta --${nombre} en marca/colores.css`);
  return m[1];
};
export const C = {
  ambar: marca('ambar'), hondo: marca('ambar-hondo'), tostado: marca('ambar-tostado'), claro: marca('ambar-claro'),
  cobalto: marca('cobalto'), azul: marca('azul-real'), celeste: marca('celeste'), blanco: marca('blanco'),
  crema: paleta.crema, lengua: paleta.lengua,
};
export const ANIMOS = ['atento','contento','pensando','preocupado','dormido','celebrando'];
const A = {
  atento:     { ojo:'abierto', mx:0, my:0, oreja:0, giro:0, boca:'quieta' },
  contento:   { ojo:'feliz', mx:0, my:0, oreja:0, giro:0, boca:'sonrisa' },
  pensando:   { ojo:'abierto', mx:.6, my:-.75, oreja:0, giro:-7, boca:'lado' },
  preocupado: { ojo:'abierto', mx:-.15, my:.55, oreja:1, giro:0, boca:'triste', ceja:1 },
  dormido:    { ojo:'dormido', mx:0, my:0, oreja:.35, giro:0, boca:'quieta' },
  celebrando: { ojo:'feliz', mx:0, my:0, oreja:0, giro:0, boca:'abierta' },
};
const pose = a => a === 'dormido' ? 'echado' : a === 'celebrando' ? 'celebra' : 'sentado';
const E = (cx,cy,rx,ry,f,x='') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${x}/>`;
const P = (d,f,x='') => `<path d="${d}" fill="${f}" ${x}/>`;
const L = (d,c,w,x='') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const cola = (d,c,w,punta) => `<g class="cola">${L(d,c,w)}${punta||''}</g>`;

function ojos(a, xs, y, rx, ry, w, chispa, cejas = true) {
  const e = A[a];
  return xs.map((x,i) => {
    if (e.ojo === 'feliz')   return L(`M${x-rx} ${y+ry*.3}Q${x} ${y-ry*1.05} ${x+rx} ${y+ry*.3}`, C.cobalto, w);
    if (e.ojo === 'dormido') return L(`M${x-rx} ${y}Q${x} ${y+ry*.95} ${x+rx} ${y}`, C.cobalto, w);
    const s = chispa, dx = -rx*.28 + e.mx*rx*.75, dy = -ry*.3 + e.my*ry*.28;
    return `<g class="ojo" style="transform-origin:${x}px ${y}px">${E(x,y,rx,ry,C.cobalto)}${E(x+dx,y+dy,rx*s,rx*s,C.blanco)}${E(x+dx+rx*.5,y+dy+ry*.62,rx*s*.42,rx*s*.42,C.blanco,'opacity=".75"')}</g>`;
  }).join('') + (e.ceja && cejas ? L(`M${xs[0]-rx} ${y-ry-5}L${xs[0]+rx*.7} ${y-ry-12}`, C.tostado, w*.8) + L(`M${xs[1]+rx} ${y-ry-5}L${xs[1]-rx*.7} ${y-ry-12}`, C.tostado, w*.8) : '');
}
function boca(a, x, y, k, w) {
  const t = A[a].boca, c = C.cobalto;
  if (t === 'abierta') return P(`M${x-9*k} ${y}Q${x} ${y+3*k} ${x+9*k} ${y}Q${x+8*k} ${y+14*k} ${x} ${y+14*k}Q${x-8*k} ${y+14*k} ${x-9*k} ${y}Z`, c) + E(x, y+10.5*k, 4.6*k, 3*k, C.lengua);
  if (t === 'sonrisa') return L(`M${x-11*k} ${y}Q${x-6*k} ${y+8*k} ${x} ${y}Q${x+6*k} ${y+8*k} ${x+11*k} ${y}`, c, w);
  if (t === 'triste')  return L(`M${x-6*k} ${y+5*k}Q${x} ${y-1*k} ${x+6*k} ${y+5*k}`, c, w);
  if (t === 'lado')    return L(`M${x-3*k} ${y+3*k}Q${x+3*k} ${y+4*k} ${x+7*k} ${y}`, c, w);
  return L(`M${x-7*k} ${y+1*k}Q${x-3.5*k} ${y+5*k} ${x} ${y}Q${x+3.5*k} ${y+5*k} ${x+7*k} ${y+1*k}`, c, w);
}

/* A. La mancha: la cabeza exacta del logo, con cuerpo. Sin boca: habla con ojos, orejas y cola. */
function mancha(a) {
  const e = A[a], p = pose(a), ox = e.oreja*3, oy = e.oreja*7;
  const cab = (dy) => `<g class="cabeza" transform="translate(${120-32*2.65} ${dy}) scale(2.65) rotate(${e.giro} 32 50)">` +
    `<path d="M${11.5-ox} ${14+oy}L26 26.17H38L${52.5+ox} ${14+oy}L52.5 31V40A13.5 13.5 0 0 1 39 53.5H25A13.5 13.5 0 0 1 11.5 40V31Z" fill="${C.ambar}" stroke="${C.ambar}" stroke-width="4.2" stroke-linejoin="round"/>` +
    ojos(a,[22.6,41.4],39.2,6.4,6.4,2.5,.34,false) + `</g>`;
  if (p === 'echado') return cola('M196 226C222 222 220 196 200 196', C.hondo, 17) + P('M44 226C44 176 84 156 128 156C176 156 206 184 206 222Q206 244 184 244H62Q44 244 44 226Z', C.hondo) + `<g transform="translate(-22 88)">${cab(0)}</g>` + P('M128 244a12 12 0 0 1 0-20h26a10 10 0 0 1 0 20Z', C.ambar);
  if (p === 'celebra') return cola('M160 222C198 226 212 196 196 166', C.hondo, 17) + L('M92 170C70 158 58 140 52 116', C.hondo, 24) + L('M148 170C170 158 182 140 188 116', C.hondo, 24) + P('M86 140C76 165 72 195 72 222Q72 232 82 232H158Q168 232 168 222C168 195 164 165 154 140Z', C.hondo) + E(98,236,19,9,C.ambar) + E(142,236,19,9,C.ambar) + E(51,112,13,13,C.ambar)+E(189,112,13,13,C.ambar) + `<g transform="translate(0 6)">${cab(0)}</g>`;
  return cola('M160 230C206 238 220 204 200 176', C.hondo, 17) + P('M88 138C74 165 66 195 66 222Q66 244 88 244H152Q174 244 174 222C174 195 166 165 152 138Z', C.hondo) + P('M92 244a10 10 0 0 1 0-20h14a10 10 0 0 1 10 10v10ZM148 244a10 10 0 0 0 0-20h-14a10 10 0 0 0-10 10v10Z', C.ambar) + cab(6);
}

/* B. El de la tienda: un gato de verdad, atigrado, con pecho claro y pañuelo azul. */
function tienda(a) {
  const e = A[a], p = pose(a), ox = e.oreja*3, oy = e.oreja*7, K = 2.75, tx = 120-32*K, ty = 0;
  const oi = (s) => `<g transform="translate(32 0) scale(${s} 1)">${P(`M${17.6+ox} ${20+oy}L17.6 29L10.5 27.200Z`, C.claro, `stroke="${C.claro}" stroke-width="2.200" stroke-linejoin="round"`)}</g>`;
  const cab = `<g class="cabeza" transform="rotate(${e.giro} 120 140)"><g transform="translate(${tx} ${ty}) scale(${K})">` +
    `<path d="M${11.5-ox} ${14+oy}L26 26.17H38L${52.5+ox} ${14+oy}L52.5 31V40A13.5 13.5 0 0 1 39 53.5H25A13.5 13.5 0 0 1 11.5 40V31Z" fill="${C.ambar}" stroke="${C.ambar}" stroke-width="4.2" stroke-linejoin="round"/>` + oi(-1) + oi(1) + `</g>` +
    (e.ceja ? '' : L('M120 71V83M107 71L108.500 80M133 71L131.500 80', C.tostado, 5)) + L('M61 118L70 119M65 130L73 128M179 118L170 119M175 130L167 128', C.tostado, 4.500) +
    P('M120 112C130 112 146 120 146 132C146 144 133 149 120 149C107 149 94 144 94 132C94 120 110 112 120 112Z', C.crema) +
    ojos(a,[92,148],106,13.500,13.500,5,.34) +
    P('M113.500 120Q120 117.500 126.500 120Q126 126 120 128.500Q114 126 113.500 120Z', C.tostado) + boca(a,120,131,.95,3) + `</g>`;
  const panuelo = P('M84 143C100 152 140 152 156 143L158 152C142 164 98 164 82 152Z', C.azul) + P('M106 157Q120 161 134 157L121 178Q120 179.500 119 178Z', C.azul);
  const rayas = L('M196 206L207 212M206 187L215 196', C.tostado, 5);
  if (p === 'echado') return cola('M190 232C216 236 226 214 210 202', C.ambar, 15) + P('M46 226C46 182 88 162 130 162C176 162 208 188 208 222Q208 244 186 244H66Q46 244 46 226Z', C.ambar) + L('M160 170L156 184M180 180L174 193M196 197L188 207', C.tostado, 5) + P('M122 244a10 10 0 0 1 0-20h34a10 10 0 0 1 0 20Z', C.claro) + `<g transform="translate(-26 92)">${cab}</g>`;
  if (p === 'celebra') return cola('M156 224C196 226 210 196 198 162', C.ambar, 15) + L('M96 168C74 158 60 140 54 118', C.ambar, 21) + L('M144 168C166 158 180 140 186 118', C.ambar, 21) + E(53,113,12,12,C.claro) + E(187,113,12,12,C.claro) + P('M88 136C78 165 76 195 76 220Q76 234 88 234H152Q164 234 164 220C164 195 162 165 152 136Z', C.ambar) + P('M120 158C134 158 142 178 142 202C142 222 132 232 120 232C108 232 98 222 98 202C98 178 106 158 120 158Z', C.crema) + E(98,237,18,8.5,C.claro)+E(142,237,18,8.5,C.claro) + panuelo + cab;
  return cola('M162 234C202 242 222 214 206 182', C.ambar, 15) + P('M88 136C76 166 68 192 68 220Q68 244 90 244H150Q172 244 172 220C172 192 164 166 152 136Z', C.ambar) + L('M74 198L86 201M71 212L83 213M166 198L154 201M169 212L157 213', C.tostado, 5) + P('M120 156C134 156 141 172 141 192C141 204 134 210 120 210C106 210 99 204 99 192C99 172 106 156 120 156Z', C.crema) + L('M120 214V240', C.tostado, 3, 'opacity=".55"') + P('M94 244a9.500 9.500 0 0 1 0-19h13a10 10 0 0 1 10 10v9ZM146 244a9.500 9.500 0 0 0 0-19h-13a10 10 0 0 0-10 10v9Z', C.claro) + panuelo + cab;
}

/* C. El ayudante: cabezón y redondo, con mandil. Dos cabezas de alto. */
function ayudante(a) {
  const e = A[a], p = pose(a), r = e.oreja*26;
  const oreja = (s) => `<g transform="translate(120 0) scale(${s} 1) rotate(${r} 46 60)">${P('M22 54C28 34 42 22 56 22C66 34 70 54 68 78Z', C.ambar, `stroke="${C.ambar}" stroke-width="6" stroke-linejoin="round"`)}${P('M38 50C43 40 49 35 55 34C59 42 61 52 60 63Z', C.claro)}</g>`;
  const cab = `<g class="cabeza" transform="rotate(${e.giro*.8} 120 150)">` + oreja(-1) + oreja(1) +
    P('M120 42C168 42 196 66 196 102C196 140 164 158 120 158C76 158 44 140 44 102C44 66 72 42 120 42Z', C.ambar) +
    E(68,122,12,7.500,C.claro) + E(172,122,12,7.500,C.claro) + P('M114.500 111Q120 109 125.500 111Q125 116 120 118Q115 116 114.500 111Z', C.tostado) + boca(a,120,120.500,1.05,3.4) +
    ojos(a,[84,156],104,10.500,11.500,4.600,.36) + `</g>`;
  const mandil = (y=0) => `<g transform="translate(0 ${y})">` + P('M96 152H144V176C154 180 160 188 160 200V224Q160 230 154 230H86Q80 230 80 224V200C80 188 86 180 96 176Z', C.azul) + P('M102 196H138V206Q138 216 128 216H112Q102 216 102 206Z', C.celeste) + `</g>`;
  if (p === 'echado') return cola('M186 234C214 238 224 216 208 204', C.ambar, 18) + P('M50 226C50 186 88 170 130 170C174 170 204 190 204 222Q204 244 182 244H70Q50 244 50 226Z', C.ambar) + L('M164 178C176 196 178 222 172 240', C.azul, 9) + P('M170 182C176 168 190 166 192 174C193 182 182 186 172 184C184 190 184 200 176 200C168 199 168 190 170 182Z', C.azul) + `<g transform="translate(-20 86)">${cab}</g>`;
  if (p === 'celebra') return cola('M152 222C190 226 208 202 198 176', C.ambar, 18) + L('M92 178C72 172 56 162 44 146', C.ambar, 22) + L('M148 178C168 172 184 162 196 146', C.ambar, 22) + P('M84 150Q76 180 76 212Q76 234 98 234H142Q164 234 164 212Q164 180 156 150Z', C.ambar) + mandil(-2) + E(98,236,18,9,C.claro)+E(142,236,18,9,C.claro) + cab + E(42,142,13,13,C.ambar)+E(198,142,13,13,C.ambar);
  return cola('M158 232C198 240 218 212 202 188', C.ambar, 18) + P('M84 148Q72 180 72 216Q72 244 98 244H142Q168 244 168 216Q168 180 156 148Z', C.ambar) + mandil(0) + E(98,237,19,8.500,C.claro)+E(142,237,19,8.500,C.claro) + L('M78 170C67 182 65 196 70 208', C.ambar, 17)+L('M162 170C173 182 175 196 170 208', C.ambar, 17) + cab;
}
export const CAMINOS = { a:mancha, b:tienda, c:ayudante };
export const gato = (k, animo='atento', size=240, extra='') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 260" width="${size}" height="${Math.round(size*260/240)}" ${extra}>${CAMINOS[k](animo)}</svg>`;

const NOMBRES = { a: 'A. La mancha', b: 'B. El de la tienda', c: 'C. El ayudante' };
const hoja = () => {
  const W = 1440, H = 1760;
  const letra = 'font-family="Geist, system-ui, sans-serif"';
  let d = `<rect width="${W}" height="${H / 2}" fill="${C.blanco}"/><rect y="${H / 2}" width="${W}" height="${H / 2}" fill="${C.cobalto}"/>`;
  for (const [fondo, tinta] of [[0, C.cobalto], [1, C.blanco]]) {
    Object.keys(CAMINOS).forEach((camino, fila) => ANIMOS.forEach((animo, col) => {
      const x = 30 + col * 234, y = fondo * (H / 2) + 24 + fila * 284;
      d += `<g transform="translate(${x} ${y}) scale(.88)">${CAMINOS[camino](animo)}</g>`;
      d += `<text x="${x + 106}" y="${y + 252}" ${letra} font-size="15" font-weight="600" text-anchor="middle" fill="${tinta}">${col ? animo : `${NOMBRES[camino]}, ${animo}`}</text>`;
    }));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>Bocetos del gato: tres caminos y seis expresiones</title>${d}</svg>\n`;
};
if (process.argv[1]?.endsWith('gato/fuente.mjs')) writeFileSync(new URL('./bocetos.svg', import.meta.url), hoja());
