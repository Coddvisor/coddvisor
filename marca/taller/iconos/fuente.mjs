// Los íconos de Coddvisor: Mancha (interfaz) y Recortado (vitrina). Reglas en ../iconos.md.
// Recortado (vitrina, grilla 48, área viva 4 a 44) y Mancha (interfaz, grilla 24, área viva 2 a 22).

import { readFileSync } from 'node:fs';

// Los colores salen de paleta.json: este archivo no escribe ninguno a mano.
const paleta = JSON.parse(readFileSync(new URL('./paleta.json', import.meta.url), 'utf8'));
const modo = (m) => ({
  amb: m.ambar, cob: m.cobalto, cel: m.celeste, cre: m.crema, pap: m.papel, borde: m.borde,
  sombra: m.sombra, sombraOp: m.opacidadSombra, oclusion: m.oclusion, brillo: m.brillo,
});
export const P = { claro: modo(paleta.claro), oscuro: modo(paleta.oscuro) };
const OCL = paleta.oclusionColor;
const RANURA = paleta.ranura;
const BLANCO = paleta.brilloColor;
const [ELEGIDO_LUZ, ELEGIDO_SOMBRA] = paleta.mancha.elegido;
export const opacidadFondo = paleta.mancha.opacidadFondo;

// Una sola luz para todo el ícono: el degradado se mide en la grilla, no en cada pieza.
const lin = (id, [luz, , sombra]) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="6" y1="4" x2="42" y2="44"><stop offset="0" stop-color="${luz}"/><stop offset="1" stop-color="${sombra}"/></linearGradient>`;
// Esferas: degradado radial con el brillo arriba a la izquierda.
const rad = (id, [luz, base, sombra]) =>
  `<radialGradient id="${id}" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="${luz}"/><stop offset="0.55" stop-color="${base}"/><stop offset="1" stop-color="${sombra}"/></radialGradient>`;

export function recortado(nombre, modoVista = 'claro', uid = 'r') {
  const c = P[modoVista];
  const g = (m) => `url(#${uid}-${m})`;
  const defs = `<defs>${['amb', 'cob', 'cel', 'cre', 'pap'].map((m) => lin(`${uid}-${m}`, c[m])).join('')}${['amb', 'cel'].map((m) => rad(`${uid}-${m}R`, c[m])).join('')}` +
    `<radialGradient id="${uid}-piso"><stop offset="0" stop-color="${c.sombra}" stop-opacity="${c.sombraOp}"/><stop offset="1" stop-color="${c.sombra}" stop-opacity="0"/></radialGradient></defs>`;
  // La luz viene de arriba a la izquierda: la sombra de piso se corre a la derecha.
  const piso = (rx = 15) => (c.sombraOp ? `<ellipse cx="25.5" cy="44" rx="${rx}" ry="2.6" fill="${g('piso')}"/>` : '');
  const ocl = (d) => `<path d="${d}" fill="${OCL}" opacity="${c.oclusion}"/>`;
  const brillo = (d, w = 1.4) => `<path d="${d}" fill="none" stroke="${BLANCO}" stroke-width="${w}" stroke-linecap="round" opacity="${c.brillo}"/>`;
  const F = {
    vender: () =>
      piso(14) +
      `<path d="M10.5 17h27a2 2 0 0 1 2 2.2l-2 20.3A4.5 4.5 0 0 1 33 44H15a4.5 4.5 0 0 1-4.5-4L8.5 19.2A2 2 0 0 1 10.5 17Z" fill="${g('amb')}"/>` +
      `<path d="M10.5 17h27a2 2 0 0 1 2 2v2.2h-31V19a2 2 0 0 1 2-2Z" fill="${c.amb[2]}"/>` +
      ocl('M8.6 21.2h30.8v1.2H8.6Z') +
      brillo('M11 17.7h26', 1) + brillo('M12.2 25.5l1.3 13.5') +
      `<path d="M18 24V13.5a6 6 0 0 1 12 0V24" fill="none" stroke="${g('cob')}" stroke-width="3.4" stroke-linecap="round"/>` +
      `<circle cx="18" cy="24.5" r="2.5" fill="${g('cob')}"/><circle cx="30" cy="24.5" r="2.5" fill="${g('cob')}"/>` +
      `<circle cx="17.2" cy="23.7" r="1.2" fill="${BLANCO}" opacity="0.45"/><circle cx="29.2" cy="23.7" r="1.2" fill="${BLANCO}" opacity="0.45"/>`,
    caja: () =>
      piso(17) +
      `<defs><clipPath id="${uid}-ranura"><rect x="0" y="0" width="48" height="14.2"/></clipPath></defs>` +
      `<rect x="13" y="25.6" width="9" height="4" rx="1" fill="${g('cre')}"/>` +
      `<rect x="10" y="13" width="28" height="16" rx="5" fill="${g('cob')}"/>` +
      `<rect x="15" y="17.5" width="18" height="4.5" rx="1.6" fill="${g('cel')}"/>` + brillo('M16.6 19h5', 1) +
      `<circle cx="18.5" cy="25.2" r="1.3" fill="${c.cre[0]}"/><circle cx="24" cy="25.2" r="1.3" fill="${c.cre[0]}"/><circle cx="29.5" cy="25.2" r="1.3" fill="${c.cre[0]}"/>` +
      `<rect x="18" y="13" width="12" height="2" rx="1" fill="${RANURA}"/>` +
      `<g clip-path="url(#${uid}-ranura)"><circle cx="24" cy="10.5" r="5.5" fill="${g('ambR')}"/>` + brillo('M21 8.4a3.6 3.6 0 0 1 2.6-1.8', 1.2) + `</g>` +
      `<path d="M6 28h36v9a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6Z" fill="${g('cel')}"/>` +
      ocl('M6 28h36v1.8H6Z') +
      `<rect x="19" y="34.5" width="10" height="2.8" rx="1.4" fill="${g('cob')}"/>` +
      brillo('M8.6 31.8v5'),
    productos: () =>
      piso(16) +
      `<rect x="8" y="18" width="32" height="25" rx="4" fill="${g('cre')}"/>` +
      `<path d="M9 8.5h30l3.5 5.5h-37Z" fill="${c.cre[0]}" stroke="${c.cre[2]}" stroke-opacity="0.5" stroke-width="0.8" stroke-linejoin="round"/>` +
      `<rect x="5.5" y="14" width="37" height="6.5" rx="2" fill="${g('cre')}"/>` +
      ocl('M8 20.5h32v2.4H8Z') +
      `<path d="M21.6 8.5h4.8l.6 5.5h-6Z" fill="${c.cob[0]}"/><rect x="21" y="14" width="6" height="29" fill="${g('cob')}"/>` +
      `<rect x="10.5" y="26.5" width="8" height="6" rx="1.5" fill="${BLANCO}" opacity="0.92"/><path d="M12.3 28.7h4.4M12.3 30.5h2.8" stroke="${c.cob[1]}" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>` +
      brillo('M6.8 15.4h13', 1) + brillo('M10 24.5v14'),
    clientes: () => {
      const atras = 'M25 42.5v-3a9 9 0 0 1 18 0v3a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 25 42.5Z';
      const frente = 'M6 42.5V39a10 10 0 0 1 20 0v3.5a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 6 42.5Z';
      return piso(18) +
        `<defs><clipPath id="${uid}-atras"><path d="${atras}"/></clipPath></defs>` +
        `<path d="${atras}" fill="${g('cel')}"/><circle cx="34" cy="23.5" r="5.6" fill="${g('celR')}"/>` +
        `<g clip-path="url(#${uid}-atras)"><path d="${frente}" transform="translate(2.2 0)" fill="${OCL}" opacity="${c.oclusion}"/></g>` +
        `<path d="${frente}" fill="${g('amb')}"/><circle cx="16" cy="20.5" r="7" fill="${g('ambR')}"/>` +
        brillo('M9.6 35a7.5 7.5 0 0 1 3.6-3.3', 1.5);
    },
    fiado: () =>
      piso(15) +
      `<rect x="10.5" y="8" width="29" height="36" rx="5" fill="${c.pap[2]}"/>` +
      `<path d="M38 11.5v28M13.5 42.6h22" stroke="${c.pap[0]}" stroke-width="0.8" fill="none" opacity="0.9"/>` +
      `<path d="M28.5 39h4v5.5l-2-1.5-2 1.5Z" fill="${g('amb')}"/>` +
      `<rect x="8" y="6" width="29" height="36" rx="5" fill="${g('cel')}"/>` +
      `<path d="M13 6h4v36h-4a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5Z" fill="${g('cob')}"/>` +
      `<circle cx="12.5" cy="15" r="1.7" fill="${c.pap[0]}"/><circle cx="12.5" cy="33" r="1.7" fill="${c.pap[0]}"/>` +
      `<rect x="20" y="13" width="12" height="8" rx="2" fill="${BLANCO}" opacity="0.95"/><path d="M22.5 16h7M22.5 18.4h4.5" stroke="${c.cob[1]}" stroke-width="1.2" stroke-linecap="round" opacity="0.7"/>` +
      brillo('M19.5 7.6h13', 1) + brillo('M35.4 10v6', 1),
    negocio: () => {
      const toldo = [
        ['M10 7.5H15.6L13.2 19A3.6 3.6 0 0 1 6 19Z', 'amb'], ['M15.6 7.5H21.2L20.4 19A3.6 3.6 0 0 1 13.2 19Z', 'pap'],
        ['M21.2 7.5H26.8L27.6 19A3.6 3.6 0 0 1 20.4 19Z', 'amb'], ['M26.8 7.5H32.4L34.8 19A3.6 3.6 0 0 1 27.6 19Z', 'pap'],
        ['M32.4 7.5H38L42 19A3.6 3.6 0 0 1 34.8 19Z', 'amb'],
      ];
      const cuerpo = 'M11 19h26a3 3 0 0 1 3 3v21H8V22a3 3 0 0 1 3-3Z';
      return piso(18) +
        `<defs><clipPath id="${uid}-cuerpo"><path d="${cuerpo}"/></clipPath></defs>` +
        `<path d="${cuerpo}" fill="${g('cre')}"/>` +
        `<g clip-path="url(#${uid}-cuerpo)" transform="translate(0 0)"><g transform="translate(0 2.4)" fill="${OCL}" opacity="${c.oclusion}">${toldo.map(([d]) => `<path d="${d}"/>`).join('')}</g></g>` +
        `<rect x="11" y="26" width="14.5" height="10.5" rx="2" fill="${g('cel')}"/>` +
        `<rect x="14" y="31.6" width="4.2" height="3.6" rx="0.8" fill="${c.cre[0]}"/><circle cx="21.4" cy="33" r="2.1" fill="${g('ambR')}"/>` +
        brillo('M13.4 33.4l3.6-5.6', 1.2) +
        `<rect x="10" y="36.4" width="16.5" height="2.2" rx="1.1" fill="${c.pap[1]}"/>` +
        `<path d="M29 43V31.5a3.5 3.5 0 0 1 7 0V43Z" fill="${g('cob')}"/><circle cx="33.8" cy="37.6" r="1.2" fill="${c.amb[1]}"/>` +
        toldo.map(([d, m]) => m === 'pap' ? `<path d="${d}" fill="${c.cre[0]}" stroke="${c.borde}" stroke-width="0.75"/>` : `<path d="${d}" fill="${g('amb')}"/>`).join('') +
        `<rect x="9" y="5" width="30" height="3.4" rx="1.7" fill="${g('cob')}"/>` + brillo('M11 5.9h26', 0.9);
    },
  };
  return defs + F[nombre]();
}

// Mancha v4: frente entero y fondo a menos opacidad del mismo color. El elegido pinta el fondo de ámbar.
// La opacidad del fondo depende del modo (paleta.json): 0.5 en claro (3.3 a 1) y 0.42 en oscuro (3.8 a 1).
export function mancha(nombre, activo = false, uid = 'm', op = opacidadFondo.claro) {
  const defs = activo ? `<defs><linearGradient id="${uid}-a" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop offset="0" stop-color="${ELEGIDO_LUZ}"/><stop offset="1" stop-color="${ELEGIDO_SOMBRA}"/></linearGradient></defs>` : '';
  const pinta = activo ? `fill="url(#${uid}-a)"` : `fill="currentColor" opacity="${op}"`;
  const fondo = (d) => `<path fill-rule="evenodd" d="${d}" ${pinta}/>`;
  const frente = (d) => `<path fill-rule="evenodd" d="${d}" fill="currentColor"/>`;
  const F = {
    vender: () => fondo('M8.5 9.5V6.5a3.5 3.5 0 0 1 7 0v3h-2v-3a1.5 1.5 0 0 0-3 0v3Z') +
      frente('M4 8h16l-1.3 10.5A3 3 0 0 1 15.7 21H8.3a3 3 0 0 1-3-2.5Z'),
    caja: () => fondo('M6 3h12a3 3 0 0 1 3 3v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3Zm3.5 3.1a.9.9 0 0 0 0 1.8h5a.9.9 0 0 0 0-1.8Z') +
      frente('M4.5 13h15v5a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3Zm5.6 3a.8.8 0 0 0 0 1.6h3.8a.8.8 0 0 0 0-1.6Z'),
    productos: () => `<path d="M12 2.6 20.6 6.9 12 11.2 3.4 6.9Z" ${pinta} stroke="${activo ? `url(#${uid}-a)` : 'currentColor'}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<g fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3.4 9.4 11 13.2v7.8l-7.6-3.8Z"/><path d="M20.6 9.4 13 13.2v7.8l7.6-3.8Z"/></g>`,
    clientes: () => fondo('M17 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm-.5 8A5.7 5.7 0 0 1 22 19a1.5 1.5 0 0 1-1.5 1.5H17.3a8.3 8.3 0 0 0-.8-7.5Z') +
      `<circle cx="9" cy="7.5" r="3.8" fill="currentColor"/>` + frente('M2.5 19.5a6.5 6.5 0 0 1 13 0A1.5 1.5 0 0 1 14 21H4a1.5 1.5 0 0 1-1.5-1.5Z'),
    fiado: () => fondo('M7 2h1.6v19.5H7a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm-.7 5.9a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8Zm0 9.5a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8Z') +
      frente('M10.2 2H17a3 3 0 0 1 3 3v13.5a3 3 0 0 1-3 3h-6.8ZM14.4 2v5.2l1.3-1.1 1.3 1.1V2Zm-1.6 9a.8.8 0 0 0 0 1.6h4a.8.8 0 0 0 0-1.6Z'),
    negocio: () => fondo('M3 9 4.6 4.2A1.8 1.8 0 0 1 6.3 3h11.4a1.8 1.8 0 0 1 1.7 1.2L21 9a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z') +
      frente('M4.5 13.4a4.6 4.6 0 0 0 4.5-.9 4.6 4.6 0 0 0 6 0 4.6 4.6 0 0 0 4.5.9V19a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 19Zm5.5 8.1h4V18a2 2 0 0 0-4 0Z'),
    mas: () => fondo('M15.5 3h3A2.5 2.5 0 0 1 21 5.5v3a2.5 2.5 0 0 1-2.5 2.5h-3A2.5 2.5 0 0 1 13 8.5v-3A2.5 2.5 0 0 1 15.5 3ZM5.5 13h3a2.5 2.5 0 0 1 2.5 2.5v3A2.5 2.5 0 0 1 8.5 21h-3A2.5 2.5 0 0 1 3 18.5v-3A2.5 2.5 0 0 1 5.5 13Z') +
      frente('M5.5 3h3A2.5 2.5 0 0 1 11 5.5v3A2.5 2.5 0 0 1 8.5 11h-3A2.5 2.5 0 0 1 3 8.5v-3A2.5 2.5 0 0 1 5.5 3ZM15.5 13h3a2.5 2.5 0 0 1 2.5 2.5v3a2.5 2.5 0 0 1-2.5 2.5h-3a2.5 2.5 0 0 1-2.5-2.5v-3a2.5 2.5 0 0 1 2.5-2.5Z'),
  };
  return defs + F[nombre]();
}

export const nombresRecortado = ['vender', 'caja', 'productos', 'clientes', 'fiado', 'negocio'];
export const nombresMancha = ['vender', 'caja', 'productos', 'clientes', 'fiado', 'negocio', 'mas'];
