// Los íconos de Coddvisor (reglas en ../iconos.md):
// - la barra: contorno de 2 en reposo y relleno cuando está elegido, del color del texto (currentColor);
// - los accesos del inicio: llenos, un tono de la marca por ícono con un degradado suave, sobre un cuadrado
//   de esquinas muy redondas. Sin contorno, sin sombras, sin relieve.
// Grilla 24, área viva 20. Los colores salen de paleta.json: este archivo no escribe ninguno a mano.
import { readFileSync } from 'node:fs';

const paleta = JSON.parse(readFileSync(new URL('./paleta.json', import.meta.url), 'utf8'));
const TONOS_CLARO = { amb: paleta.tonos.ambar, azu: paleta.tonos.azul, cel: paleta.tonos.celeste, cob: paleta.tonos.cobalto };
const BLANCO = paleta.blanco;
export const MOSAICO = paleta.mosaico;
const T_OSCURO = { ...TONOS_CLARO, cob: paleta.tonosOscuro.cobalto, azu: paleta.tonosOscuro.azul };

// La barra
const L = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const linea = (d) => `<path d="${d}"/>`;
const lleno = (d) => `<path fill-rule="evenodd" d="${d}"/>`;

// Formas cerradas que se repiten: el contorno y el ámbar del mosaico usan la misma, así calzan.
const F = {
  bolsa: 'M4.5 8.5h15l-1 10.3A2.6 2.6 0 0 1 16 21H8a2.6 2.6 0 0 1-2.5-2.2Z',
  cajaBase: 'M5.5 12h13a2 2 0 0 1 2 1.8l.5 5A2.5 2.5 0 0 1 18.5 21h-13A2.5 2.5 0 0 1 3 18.8l.5-5A2 2 0 0 1 5.5 12Z',
  cuboTapa: 'M12 3 20 7.5 12 12 4 7.5Z',
  persona: 'M3 20a6 6 0 0 1 12 0Z',
  tapaCuaderno: 'M9.5 3h7.5a2.5 2.5 0 0 1 2.5 2.5v13a2.5 2.5 0 0 1-2.5 2.5H9.5Z',
  toldo: 'M3.5 9.5 5 4.5h14l1.5 5a2.83 2.83 0 0 1-5.67 0 2.83 2.83 0 0 1-5.66 0 2.83 2.83 0 0 1-5.67 0Z',
  ticket: 'M8 3h8a2 2 0 0 1 2 2v16l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21V5a2 2 0 0 1 2-2Z',
  nube: 'M7 19h10a4.5 4.5 0 0 0 .9-8.9A6 6 0 0 0 6.3 9.4 4.8 4.8 0 0 0 7 19Z',
  campana: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Z',
};

export const contorno = {
  vender: [linea(F.bolsa), linea('M9 8.5V7a3 3 0 0 1 6 0v1.5')],
  cobrar: [`<circle cx="15" cy="6.5" r="3"/>`, linea('M2.5 14.5h3l3.6-1.8a2.2 2.2 0 0 1 2 0l2.4 1.2a1.4 1.4 0 0 1-.8 2.6H10'), linea('M5.5 20h8.2a2.5 2.5 0 0 0 1.6-.6l5-4.3a1.5 1.5 0 0 0-2-2.2l-3.3 2.6'), linea('M2.5 14.5V20h3v-5.5')],
  caja: [`<rect x="12.5" y="3.5" width="7" height="5" rx="2"/>`, linea('M16 8.5V12'), linea(F.cajaBase), linea('M3.3 16.5h17.4M10.5 18.8h3')],
  gastos: [linea(F.ticket), linea('M9 8h6M9 12h6M9 16h3')],
  productos: [linea('M12 3 20 7.5v9L12 21l-8-4.5v-9Z'), linea('M4 7.5l8 4.5 8-4.5M12 12v9'), linea('M8 5.25l8 4.5v4.5')],
  clientes: [`<circle cx="9" cy="8" r="3.5"/>`, linea('M3 20a6 6 0 0 1 12 0'), linea('M16 4.6a3.5 3.5 0 0 1 0 6.8'), linea('M18 14.4a6 6 0 0 1 3 5.6')],
  negocio: [linea(F.toldo), linea('M5 12.5V18a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18v-5.5'), linea('M10.5 20.5V17a1.5 1.5 0 0 1 3 0v3.5'),
    `<circle cx="7.6" cy="15.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="16.4" cy="15.6" r="1.1" fill="currentColor" stroke="none"/>`],
  mas: [`<rect x="4" y="4" width="6" height="6" rx="2"/>`, `<rect x="14" y="4" width="6" height="6" rx="2"/>`, `<rect x="4" y="14" width="6" height="6" rx="2"/>`, `<rect x="14" y="14" width="6" height="6" rx="2"/>`],
  sinred: [linea('M2.9 9.9a10 10 0 0 1 14.2 0M5.4 12.4a6.5 6.5 0 0 1 9.2 0M7.9 14.9a3 3 0 0 1 4.2 0M10 17.8h.01'), linea('M16.5 15.5l4 4M20.5 15.5l-4 4')],
  enviado: [linea(F.nube), linea('M9.5 14l2 2 3.5-3.5')],
  efectivo: [`<rect x="3" y="6" width="18" height="12" rx="2.5"/>`, `<circle cx="12" cy="12" r="2.5"/>`, linea('M6.5 12h.01M17.5 12h.01')],
  billetera: [`<rect x="4.5" y="2.5" width="10" height="19" rx="2.5"/>`, linea('M8.5 18h2'), linea('M17.5 9a4 4 0 0 1 0 6M20.2 6.8a7.2 7.2 0 0 1 0 10.4')],
  tarjeta: [`<rect x="2.5" y="5" width="19" height="14" rx="2.5"/>`, linea('M2.5 10h19M6 15h4')],
  fiado: [`<rect x="4.5" y="3" width="15" height="18" rx="2.5"/>`, linea('M9.5 3v18'), linea('M14 3v5l1.75-1.2L17.5 8V3'), linea('M12.5 12h4M12.5 15.5h4')],
  recordar: [linea(F.campana), linea('M10 21.5h4')],
  buscar: [`<circle cx="10.5" cy="10.5" r="6.5"/>`, linea('M15.5 15.5l5 5')],
  agregar: [`<circle cx="12" cy="12" r="9"/>`, linea('M12 8v8M8 12h8')],
  escanear: [linea('M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2'), linea('M7.5 12h9')],
  ajustes: [linea('M4 7h8M18 7h2M4 17h2M12 17h8'), `<circle cx="15" cy="7" r="2.5"/>`, `<circle cx="9" cy="17" r="2.5"/>`],
  ayuda: [`<circle cx="12" cy="12" r="9"/>`, linea('M9.6 9.6a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7'), linea('M12 17h.01')],
};

// Relleno del elegido: el contorno engordado hasta el borde exterior del trazo, con los huecos recortados.
// Solo lo llevan los íconos que pueden estar elegidos en la barra o en un menú.
const solido = (d) => `<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`;
export const relleno = {
  vender: [solido(F.bolsa), `<g ${L}>${linea('M9 8.5V7a3 3 0 0 1 6 0v1.5')}</g>`],
  caja: [`<rect x="11.5" y="2.5" width="9" height="7" rx="2.5" fill="currentColor"/><rect x="15" y="9" width="2" height="3" fill="currentColor"/>`,
    `<g fill="currentColor">${lleno('M5.5 11h13a3 3 0 0 1 3 2.7l.2 2.05H2.3l.2-2.05A3 3 0 0 1 5.5 11Z')}${lleno('M2.1 17.25h19.8l.15 1.6A3.3 3.3 0 0 1 18.8 22H5.2a3.3 3.3 0 0 1-3.25-3.15ZM10.5 18.4a.9.9 0 0 0 0 1.8h3a.9.9 0 0 0 0-1.8Z')}</g>`],
  productos: [`<g fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round">${linea('M12 2.2 20.6 7 12 11.8 3.4 7Z')}${linea('M3.4 8.9 11.2 13.3V21.6L4.3 17.7A1.6 1.6 0 0 1 3.4 16.3Z')}${linea('M20.6 8.9 12.8 13.3V21.6l6.9-3.9a1.6 1.6 0 0 0 .9-1.4Z')}</g>`],
  clientes: [`<g fill="currentColor"><circle cx="9" cy="8" r="4.5"/>${lleno('M2 20.2a7 7 0 0 1 14 0 .8.8 0 0 1-.8.8H2.8a.8.8 0 0 1-.8-.8Z')}<circle cx="17.8" cy="7.4" r="2.9"/>${lleno('M17.4 13.3a6.2 6.2 0 0 1 4.6 6.9.8.8 0 0 1-.8.8h-3.5a8.6 8.6 0 0 0-1.6-7.5Z')}</g>`],
  negocio: [solido(F.toldo), `<g fill="currentColor">${lleno('M4 14.3h16V18a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM10.5 22v-4.6a1.5 1.5 0 0 1 3 0V22Z')}</g>`],
  mas: [`<g fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2.5"/><rect x="13" y="3" width="8" height="8" rx="2.5"/><rect x="3" y="13" width="8" height="8" rx="2.5"/><rect x="13" y="13" width="8" height="8" rx="2.5"/></g>`],
  fiado: [`<g fill="currentColor">${lleno('M7 2h1.75v20H7a3.5 3.5 0 0 1-3.5-3.5v-13A3.5 3.5 0 0 1 7 2Z')}${lleno('M10.25 2H17a3.5 3.5 0 0 1 3.5 3.5v13A3.5 3.5 0 0 1 17 22h-6.75ZM14 2v6l1.75-1.2L17.5 8V2ZM12.5 11h4a1 1 0 0 1 0 2h-4a1 1 0 0 1 0-2Zm0 3.5h4a1 1 0 0 1 0 2h-4a1 1 0 0 1 0-2Z')}</g>`],
  efectivo: [`<g fill="currentColor">${lleno('M5 5h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Zm7 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM6.5 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm11 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z')}</g>`],
  // La lupa elegida no se llena: sería una paleta. Se engrosa y la píldora dice que está elegida.
  buscar: [`<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/>${linea('M15.5 15.5l5 5')}</g>`],
};

export function icono(k, elegido = false) {
  if (elegido && relleno[k]) return relleno[k].join('');
  return `<g ${L}>${contorno[k].join('')}</g>`;
}


// Los accesos del inicio
export function acceso(k, { uid = 'a', mosaico = MOSAICO.claro, oscuro = false } = {}) {
  const T = oscuro ? T_OSCURO : TONOS_CLARO;
  const g = (t) => `url(#${uid}-${t})`;
  const defs = `<defs>${Object.entries(T).map(([t, [luz, base]]) => `<linearGradient id="${uid}-${t}" gradientUnits="userSpaceOnUse" x1="4" y1="2" x2="20" y2="22"><stop offset="0" stop-color="${luz}"/><stop offset="1" stop-color="${base}"/></linearGradient>`).join('')}</defs>`;
  // Forma llena hasta el borde exterior: relleno y trazo del mismo degradado.
  const s = (d, t, w = 2) => `<path d="${d}" fill="${g(t)}" stroke="${g(t)}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const f = (d, t) => `<path fill-rule="evenodd" d="${d}" fill="${g(t)}"/>`;
  const raya = (d, color = BLANCO, w = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const circ = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
  // Insignia: un círculo chico con borde del color del mosaico, para que se despegue del objeto.
  const insignia = (cx, cy, t, dentro) => `<circle cx="${cx}" cy="${cy}" r="5" fill="${mosaico}"/>${circ(cx, cy, 4, g(t))}${dentro}`;

  const D = {
    vender: s('M4.5 8.5h15l-1 10.3A2.6 2.6 0 0 1 16 21H8a2.6 2.6 0 0 1-2.5-2.2Z', 'amb') +
      `<path d="M9 9V7a3 3 0 0 1 6 0v2" fill="none" stroke="${g('amb')}" stroke-width="2.2" stroke-linecap="round"/>` + `<path d="M7.2 11.5l.8 7" stroke="${BLANCO}" stroke-opacity="0.55" stroke-width="1.5" stroke-linecap="round"/>`,
    cobrar: s('M4 6h16a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z', 'amb', 1.6) + circ(11, 11.8, 2.6, BLANCO) +
      insignia(18.5, 17.5, 'cel', raya('M18.5 15.6v3.6M16.9 17.7l1.6 1.6 1.6-1.6', BLANCO, 1.5)),
    caja: f('M13.5 2.5h5a2 2 0 0 1 2 2V7a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2Z', 'cel') + `<rect x="15" y="8.5" width="2" height="3" fill="${g('azu')}"/>` +
      f('M5.5 11h13a3 3 0 0 1 3 2.7l.2 2.05H2.3l.2-2.05A3 3 0 0 1 5.5 11Z', 'azu') + f('M2.1 17.25h19.8l.15 1.6A3.3 3.3 0 0 1 18.8 22H5.2a3.3 3.3 0 0 1-3.25-3.15Z', 'azu') + raya('M10.5 19.4h3', BLANCO, 1.8),
    gastos: s('M8 3h8a2 2 0 0 1 2 2v16l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21V5a2 2 0 0 1 2-2Z', 'cel', 1.6) + raya('M9.5 8h5M9.5 11.5h5M9.5 15h3', BLANCO, 1.7),
    productos: `<path d="M12 2.2 20.6 7 12 11.8 3.4 7Z" fill="${T.amb[0]}" stroke="${T.amb[0]}" stroke-width="1" stroke-linejoin="round"/>` +
      `<path d="M3.4 8.9 11.2 13.3V21.6L4.3 17.7A1.6 1.6 0 0 1 3.4 16.3Z" fill="${T.amb[1]}" stroke="${T.amb[1]}" stroke-width="1" stroke-linejoin="round"/>` +
      `<path d="M20.6 8.9 12.8 13.3V21.6l6.9-3.9a1.6 1.6 0 0 0 .9-1.4Z" fill="${T.amb[2]}" stroke="${T.amb[2]}" stroke-width="1" stroke-linejoin="round"/>` + raya('M7.8 4.8l8.4 4.6', BLANCO, 1.6),
    clientes: circ(17.6, 7.6, 3, g('cel')) + f('M17.3 12.8a6.3 6.3 0 0 1 4.9 7.2.9.9 0 0 1-.9.9h-3.6a8.8 8.8 0 0 0-1.9-7.8Z', 'cel') +
      circ(9, 8, 4.3, g('azu')) + f('M2 20.1a7 7 0 0 1 14 0 .9.9 0 0 1-.9.9H2.9a.9.9 0 0 1-.9-.9Z', 'azu'),
    negocio: f('M4 13.5h16V18a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM10.5 22v-4.3a1.5 1.5 0 0 1 3 0V22Z', 'azu') + circ(7.4, 16.6, 1.2, BLANCO) + circ(16.6, 16.6, 1.2, BLANCO) +
      s('M3.5 9.5 5 4.5h14l1.5 5a2.83 2.83 0 0 1-5.67 0 2.83 2.83 0 0 1-5.66 0 2.83 2.83 0 0 1-5.67 0Z', 'amb', 1.6) + raya('M9.17 5v4.3M14.83 5v4.3', BLANCO, 1.3),
    mas: `<rect x="3" y="3" width="8" height="8" rx="2.5" fill="${g('amb')}"/><rect x="13" y="3" width="8" height="8" rx="2.5" fill="${g('cel')}"/><rect x="3" y="13" width="8" height="8" rx="2.5" fill="${g('azu')}"/><rect x="13" y="13" width="8" height="8" rx="2.5" fill="${g('cob')}"/>`,
    sinred: `<path d="M2.6 9.6a10.4 10.4 0 0 1 14.8 0M5.2 12.3a6.7 6.7 0 0 1 9.6 0M7.8 15a3 3 0 0 1 4.4 0" fill="none" stroke="${g('cob')}" stroke-width="2.4" stroke-linecap="round"/>` + circ(10, 18.3, 1.5, g('cob')) +
      insignia(18, 17.5, 'amb', raya('M16.6 16.1l2.8 2.8M19.4 16.1l-2.8 2.8', BLANCO, 1.5)),
    enviado: s('M7 19h10a4.5 4.5 0 0 0 .9-8.9A6 6 0 0 0 6.3 9.4 4.8 4.8 0 0 0 7 19Z', 'cel', 1.6) + raya('M9.4 14l2 2 3.6-3.5', BLANCO, 2),
    efectivo: circ(15.5, 8.8, 5.8, T.amb[0]) + `<circle cx="15.5" cy="8.8" r="3.6" fill="none" stroke="${BLANCO}" stroke-opacity="0.6" stroke-width="1.3"/>` +
      `<circle cx="10" cy="14.2" r="7.4" fill="${g('amb')}" stroke="${mosaico}" stroke-width="1.6"/>` + `<circle cx="10" cy="14.2" r="4.6" fill="none" stroke="${BLANCO}" stroke-opacity="0.6" stroke-width="1.5"/>` +
      `<path d="M6.8 11.6a4 4 0 0 1 2.4-1.7" fill="none" stroke="${BLANCO}" stroke-width="1.4" stroke-linecap="round" stroke-opacity="0.85"/>`,
    billetera: `<rect x="4" y="2" width="11" height="20" rx="3" fill="${g('azu')}"/>` + raya('M8.2 18.2h2.6', BLANCO, 1.8) + `<rect x="6.2" y="4.6" width="6.6" height="10.6" rx="1.5" fill="${BLANCO}" fill-opacity="0.25"/>` +
      `<path d="M17.8 9a4 4 0 0 1 0 6M20.4 6.8a7.2 7.2 0 0 1 0 10.4" fill="none" stroke="${g('cel')}" stroke-width="2.2" stroke-linecap="round"/>`,
    tarjeta: `<rect x="2" y="4.5" width="20" height="15" rx="3" fill="${g('azu')}"/><rect x="2" y="8.5" width="20" height="2.6" fill="${g('cob')}"/>` + `<rect x="5" y="13.6" width="5" height="3.4" rx="1" fill="${T.amb[0]}"/>`,
    fiado: f('M7 2h1.75v20H7a3.5 3.5 0 0 1-3.5-3.5v-13A3.5 3.5 0 0 1 7 2Z', 'cob') + f('M10.25 2H17a3.5 3.5 0 0 1 3.5 3.5v13A3.5 3.5 0 0 1 17 22h-6.75Z', 'azu') +
      `<path d="M14 2h3.5v6.5l-1.75-1.3L14 8.5Z" fill="${g('amb')}"/>` + raya('M12.8 12.5h4.5M12.8 16h3', BLANCO, 1.7),
    recordar: s('M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Z', 'amb', 1.6) + `<path d="M9.8 21h4.4" stroke="${g('amb')}" stroke-width="2.2" stroke-linecap="round"/>`,
    buscar: `<circle cx="10.5" cy="10.5" r="6.4" fill="${T.cel[0]}" fill-opacity="0.55"/>` + `<circle cx="10.5" cy="10.5" r="6.4" fill="none" stroke="${g('cob')}" stroke-width="2.6"/>` +
      `<path d="M15.4 15.4l5.2 5.2" stroke="${g('cob')}" stroke-width="3" stroke-linecap="round"/>` + raya('M7.6 9a3.2 3.2 0 0 1 2.2-1.9', BLANCO, 1.4),
    agregar: circ(12, 12, 9.5, g('amb')) + raya('M12 7.8v8.4M7.8 12h8.4', BLANCO, 2.4),
    escanear: `<path d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5" fill="none" stroke="${g('cob')}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<rect x="6.5" y="10.8" width="11" height="2.4" rx="1.2" fill="${g('amb')}"/>`,
    ajustes: `<path d="M4 7h16M4 17h16" stroke="${g('cob')}" stroke-width="2.4" stroke-linecap="round"/>` + circ(15, 7, 3.3, g('amb')) + circ(9, 17, 3.3, g('cel')),
    ayuda: circ(12, 12, 9.5, g('cel')) + raya('M9.6 9.6a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7', BLANCO, 2.2) + circ(12, 17.2, 1.3, BLANCO),
  };
  return defs + D[k];
}

// El acceso entero: cuadrado de esquinas muy redondas y el dibujo al 56 % del lado. «Más» va en un círculo.
export function mosaicoAcceso(k, { uid, oscuro = false, borde } = {}) {
  const mosaico = oscuro ? MOSAICO.oscuro : MOSAICO.claro;
  const forma = k === 'mas' ? `<circle cx="24" cy="24" r="23.5" fill="${mosaico}"${borde ? ` stroke="${borde}"` : ''}/>` : `<rect x="0.5" y="0.5" width="47" height="47" rx="15" fill="${mosaico}"${borde ? ` stroke="${borde}"` : ''}/>`;
  return forma + `<g transform="translate(10.5 10.5) scale(1.125)">${acceso(k, { uid, mosaico, oscuro })}</g>`;
}

// El orden y los nombres que lee la persona (en la app saldrán del catálogo de textos).
export const nombres = ['vender', 'cobrar', 'caja', 'gastos', 'productos', 'clientes', 'negocio', 'fiado', 'sinred', 'enviado',
  'efectivo', 'billetera', 'tarjeta', 'recordar', 'buscar', 'agregar', 'escanear', 'ajustes', 'ayuda', 'mas'];
