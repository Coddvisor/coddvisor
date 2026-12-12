/* Coddvisor, maquetas amigables: las ilustraciones de cada sección.
   Escenas planas en vectores, con los colores de la marca, sobre una mancha del
   color suave de la sección. Van junto al título y en las pantallas vacías.
   Pesan menos de 1 KB cada una. Las usan la maqueta amigable del Básico sin RUC
   (tema.js) y la maqueta madre amigable (../erp-amigable/tema.js), para que las
   dos se vean iguales. (Cambio del 11-dic-2026: antes vivían dentro de tema.js.) */

(function () {
  'use strict';

  const T = 'var(--palette-cobalt)';
  const B = 'var(--palette-white)';
  const piso = `<ellipse cx="50" cy="83" rx="31" ry="4.5" fill="${T}" opacity=".1"/>`;
  const brillo = (x, y) => `<path d="M${x} ${y - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="var(--palette-amber)"/>`;
  const punto = (x, y, c) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${c}"/>`;
  const ILUSTRA = {
    '#vender': { fondo: 'var(--ambar-fondo)', arte: `${piso}
      <rect x="36" y="21" width="15" height="19" rx="3" fill="var(--palette-sky)"/><rect x="38.5" y="23.5" width="3.5" height="14" rx="1.75" fill="${B}" opacity=".45"/>
      <rect x="54" y="17" width="10" height="23" rx="4" fill="var(--palette-green-300)"/><rect x="56" y="12" width="6" height="6" rx="1.5" fill="${T}"/>
      <circle cx="69" cy="33" r="6.5" fill="var(--palette-red-200)"/><path d="M69 26.5c1-2.5 3-3.5 5-3" stroke="var(--palette-green-800)" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M15 28h8.5l7.5 33h38" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M27 38h55l-6.4 22.4a3 3 0 0 1-2.9 2.2H32.8z" fill="var(--palette-amber)"/><path d="M29.4 41h50.2l-1 3.6H30.2z" fill="${B}" opacity=".3"/>
      <path d="M41 46v10M51 46v10M61 46v10M71 46v10" stroke="var(--palette-amber-toasted)" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="38" cy="72" r="6" fill="${T}"/><circle cx="38" cy="72" r="2.2" fill="${B}"/><circle cx="66" cy="72" r="6" fill="${T}"/><circle cx="66" cy="72" r="2.2" fill="${B}"/>
      ${brillo(84, 22)}${punto(17, 19, 'var(--palette-sky)')}` },
    '#ventas': { fondo: 'var(--azul-fondo)', arte: `${piso}
      <path d="M26 14h40v62l-6.7-4.2-6.6 4.2-6.7-4.2-6.7 4.2-6.6-4.2-6.7 4.2z" fill="${B}" stroke="${T}" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="26" y="14" width="40" height="10" fill="var(--palette-royal-blue)"/><path d="M26 24V14h40v10" fill="none" stroke="${T}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M33 33h18M33 41h12M33 49h15" stroke="var(--palette-night-300)" stroke-width="3.4" stroke-linecap="round"/><path d="M33 59h26" stroke="${T}" stroke-width="3.6" stroke-linecap="round"/>
      <rect x="60" y="62" width="26" height="13" fill="var(--palette-amber)"/><ellipse cx="73" cy="75" rx="13" ry="4" fill="var(--palette-amber-toasted)"/><rect x="60" y="68" width="26" height="1.6" fill="var(--palette-amber-toasted)" opacity=".5"/><ellipse cx="73" cy="62" rx="13" ry="4" fill="var(--palette-amber-light)"/>
      <circle cx="68" cy="20" r="9" fill="var(--palette-green-300)"/><path d="M64 20l3 3 5.5-6" fill="none" stroke="${T}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      ${punto(16, 32, 'var(--palette-amber)')}${punto(86, 44, 'var(--palette-sky)')}` },
    '#caja': { fondo: 'var(--verde-fondo)', arte: `${piso}
      <rect x="29" y="16" width="30" height="17" rx="3.5" fill="${T}"/><rect x="33" y="20" width="22" height="7" rx="1.8" fill="var(--palette-green-300)"/><path d="M36 23.5h6M45 23.5h6" stroke="${T}" stroke-width="2" stroke-linecap="round"/>
      <path d="M23 36h44l5 24H18z" fill="var(--palette-green-300)"/><path d="M24.5 39h41l.7 3.5H23.8z" fill="${B}" opacity=".35"/>
      <rect x="27" y="45" width="9" height="5.5" rx="1.6" fill="${T}"/><rect x="40.5" y="45" width="9" height="5.5" rx="1.6" fill="${T}"/><rect x="54" y="45" width="9" height="5.5" rx="1.6" fill="${T}"/>
      <rect x="22" y="56" width="20" height="10" rx="1.5" fill="var(--palette-green-800)"/><rect x="25" y="53" width="14" height="6" rx="1" fill="${B}"/>
      <rect x="13" y="61" width="66" height="15" rx="3.5" fill="${T}"/><rect x="38" y="66.5" width="16" height="4" rx="2" fill="${B}"/>
      <circle cx="79" cy="27" r="10" fill="var(--palette-amber)"/><circle cx="79" cy="27" r="6" fill="none" stroke="var(--palette-amber-toasted)" stroke-width="2.2"/><circle cx="85" cy="40" r="6" fill="var(--palette-amber-light)"/>
      ${brillo(15, 24)}` },
    '#gastos': { fondo: 'var(--rojo-fondo)', arte: `${piso}
      <rect x="55" y="15" width="19" height="26" rx="2.5" fill="${B}" stroke="${T}" stroke-width="2.4" transform="rotate(8 64 28)"/><path d="M59 23h10M59 29h7M59 35h9" stroke="var(--palette-red-600)" stroke-width="2.2" stroke-linecap="round" transform="rotate(8 64 28)"/>
      <path d="M35 34v-6a12 12 0 0 1 24 0v6" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round"/>
      <path d="M22 34h50l-3.8 39.4a3 3 0 0 1-3 2.6H28.8a3 3 0 0 1-3-2.6z" fill="var(--palette-red-200)"/><path d="M24.6 37.6h4.4l-2.6 30h-3.2z" fill="${B}" opacity=".4"/>
      <rect x="35" y="44" width="24" height="7" rx="3.5" fill="${B}" opacity=".7"/>
      <circle cx="73" cy="69" r="12" fill="var(--palette-amber)"/><circle cx="73" cy="69" r="8" fill="none" stroke="var(--palette-amber-toasted)" stroke-width="1.8"/><rect x="66.5" y="67.4" width="13" height="3.4" rx="1.7" fill="${T}"/>
      ${punto(16, 26, 'var(--palette-sky)')}${punto(84, 36, 'var(--palette-amber)')}` },
    '#productos': { fondo: 'var(--celeste-fondo)', arte: `${piso}
      <path d="M14 76h72" stroke="${T}" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="17" y="46" width="30" height="30" rx="3" fill="var(--palette-sky)"/><rect x="29" y="46" width="6" height="12" fill="var(--palette-sky-deep)"/><rect x="20" y="49" width="4" height="24" rx="2" fill="${B}" opacity=".35"/>
      <rect x="47" y="32" width="30" height="44" rx="3" fill="var(--palette-amber-light)"/><rect x="59" y="32" width="6" height="14" fill="var(--palette-amber)"/><rect x="51" y="62" width="14" height="8" rx="1.5" fill="${B}"/><path d="M54 66h8" stroke="${T}" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="24" y="30" width="16" height="16" rx="3" fill="var(--palette-green-300)"/><rect x="27" y="27" width="10" height="4" rx="1.5" fill="${T}"/>
      <path d="M64 12h14l6 6-12.5 12.5-8.5-8.5z" fill="${B}" stroke="${T}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="74.5" cy="17.5" r="2.2" fill="${T}"/><path d="M70 23.5l3.2 3.2" stroke="var(--palette-red-600)" stroke-width="2.2" stroke-linecap="round"/>
      ${brillo(16, 20)}` },
    '#reportes': { fondo: 'var(--amarillo-fondo)', arte: `${piso}
      <rect x="16" y="18" width="64" height="56" rx="6" fill="${B}" stroke="${T}" stroke-width="2.8"/><path d="M16 28h64" stroke="${T}" stroke-width="2.8"/><circle cx="22" cy="23" r="1.6" fill="var(--palette-red-200)"/><circle cx="27" cy="23" r="1.6" fill="var(--palette-amber)"/><circle cx="32" cy="23" r="1.6" fill="var(--palette-green-300)"/>
      <rect x="26" y="52" width="9" height="15" rx="2" fill="var(--palette-sky)"/><rect x="40" y="45" width="9" height="22" rx="2" fill="var(--palette-amber)"/><rect x="54" y="38" width="9" height="29" rx="2" fill="var(--palette-green-300)"/>
      <path d="M25 46l14-8 12 4 16-11" fill="none" stroke="${T}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="78" cy="66" r="11" fill="var(--palette-green-300)"/><path d="M73 69l5-6 5 6M78 63v10" fill="none" stroke="${T}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      ${brillo(86, 18)}` },
    '#ajustes': { fondo: 'var(--palette-night-50)', arte: `${piso}
      <rect x="20" y="16" width="44" height="64" rx="8" fill="${B}" stroke="${T}" stroke-width="2.8"/>
      <rect x="27" y="27" width="30" height="12" rx="6" fill="var(--palette-green-300)"/><circle cx="51" cy="33" r="4.5" fill="${B}"/>
      <rect x="27" y="45" width="30" height="12" rx="6" fill="var(--palette-sky-light)"/><circle cx="33" cy="51" r="4.5" fill="${B}" stroke="var(--palette-sky)" stroke-width="1.5"/>
      <path d="M28 66h22M28 71h14" stroke="var(--palette-night-300)" stroke-width="2.6" stroke-linecap="round"/>
      <g transform="translate(74 30)"><circle r="11" fill="var(--palette-amber)"/><circle r="4.5" fill="${B}"/><path d="M0-15v5M0 10v5M-15 0h5M10 0h5M-10.6-10.6l3.5 3.5M7.1 7.1l3.5 3.5M-10.6 10.6l3.5-3.5M7.1-7.1l3.5-3.5" stroke="var(--palette-amber)" stroke-width="4" stroke-linecap="round"/></g>
      ${punto(16, 72, 'var(--palette-sky)')}` },
    // Las secciones que solo tiene la maqueta madre (11-dic-2026)
    '#inicio': { fondo: 'var(--ambar-fondo)', arte: `${piso}
      <path d="M18 34h64v42H18z" fill="${B}" stroke="${T}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M14 34l6-14h60l6 14z" fill="var(--palette-amber)"/><path d="M14 34c0 5 4.5 8 9 8s9-3 9-8c0 5 4.5 8 9 8s9-3 9-8c0 5 4.5 8 9 8s9-3 9-8c0 5 4.5 8 9 8s9-3 9-8" fill="var(--palette-amber-light)" stroke="var(--palette-amber-toasted)" stroke-width="2"/>
      <rect x="26" y="50" width="20" height="26" rx="2" fill="var(--palette-sky)"/><circle cx="42" cy="64" r="1.6" fill="${T}"/>
      <rect x="54" y="50" width="20" height="14" rx="2" fill="var(--palette-sky-light)" stroke="${T}" stroke-width="2"/><path d="M58 57h12" stroke="${T}" stroke-width="2" stroke-linecap="round"/>
      ${brillo(86, 16)}${punto(14, 54, 'var(--palette-green-300)')}` },
    '#inventario': { fondo: 'var(--celeste-fondo)', arte: `${piso}
      <path d="M16 30h52M16 54h52M16 78h52" stroke="${T}" stroke-width="3" stroke-linecap="round"/><path d="M18 30v48M66 30v48" stroke="${T}" stroke-width="2.6"/>
      <rect x="22" y="38" width="14" height="16" rx="2" fill="var(--palette-amber-light)"/><rect x="38" y="42" width="12" height="12" rx="2" fill="var(--palette-sky)"/><rect x="52" y="36" width="12" height="18" rx="2" fill="var(--palette-green-300)"/>
      <rect x="22" y="62" width="20" height="16" rx="2" fill="var(--palette-sky)"/><rect x="28" y="62" width="6" height="6" fill="var(--palette-sky-deep)"/><rect x="46" y="64" width="16" height="14" rx="2" fill="var(--palette-amber-light)"/>
      <rect x="66" y="16" width="20" height="26" rx="3" fill="${B}" stroke="${T}" stroke-width="2.4"/><rect x="72" y="13" width="8" height="5" rx="1.5" fill="${T}"/><path d="M70 26l2.5 2.5 4-4M70 34l2.5 2.5 4-4" fill="none" stroke="var(--palette-green-800)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      ${punto(84, 52, 'var(--palette-amber)')}` },
    '#canales': { fondo: 'var(--verde-fondo)', arte: `${piso}
      <rect x="34" y="14" width="30" height="58" rx="6" fill="${T}"/><rect x="37.5" y="20" width="23" height="44" rx="2" fill="${B}"/><path d="M45 68h8" stroke="${B}" stroke-width="2" stroke-linecap="round"/>
      <rect x="41" y="26" width="16" height="10" rx="3" fill="var(--palette-green-300)"/><rect x="41" y="40" width="12" height="8" rx="3" fill="var(--palette-sky-light)"/>
      <path d="M12 34a10 10 0 0 1 10-10h8a10 10 0 0 1 0 20h-6l-6 5v-6a10 10 0 0 1-6-9z" fill="var(--palette-amber)"/><path d="M19 34h12" stroke="${T}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M68 50a9 9 0 0 1 9-9h4a9 9 0 0 1 0 18h-2v5l-6-5a9 9 0 0 1-5-9z" fill="var(--palette-sky)"/><circle cx="75" cy="50" r="1.6" fill="${B}"/><circle cx="80" cy="50" r="1.6" fill="${B}"/>
      ${brillo(84, 22)}` },
    '#clientes': { fondo: 'var(--azul-fondo)', arte: `${piso}
      <circle cx="38" cy="34" r="10" fill="var(--palette-amber-light)"/><path d="M28 32a10 10 0 0 1 20 0c-4-3-12-3-20 0z" fill="${T}"/>
      <path d="M20 76a18 18 0 0 1 36 0z" fill="var(--palette-royal-blue)"/>
      <circle cx="64" cy="40" r="9" fill="var(--palette-amber-light)"/><path d="M55 38a9 9 0 0 1 18-2c-2 4-10 6-18 2z" fill="var(--palette-green-800)"/>
      <path d="M48 76a16 16 0 0 1 32 0z" fill="var(--palette-green-300)"/>
      <path d="M50 18c-2.5-4 -9 -2 -6 3l6 6 6-6c3-5-3.5-7-6-3z" fill="var(--palette-red-200)"/>
      ${punto(84, 30, 'var(--palette-amber)')}${punto(14, 48, 'var(--palette-sky)')}` },
    '#personal': { fondo: 'var(--azul-fondo)', arte: `${piso}
      <rect x="24" y="18" width="40" height="58" rx="6" fill="${B}" stroke="${T}" stroke-width="2.6"/><rect x="38" y="13" width="12" height="8" rx="2" fill="${T}"/>
      <circle cx="44" cy="38" r="9" fill="var(--palette-amber-light)"/><path d="M35 36a9 9 0 0 1 18 0c-4-2-12-2-18 0z" fill="${T}"/><path d="M32 58a12 12 0 0 1 24 0z" fill="var(--palette-royal-blue)"/>
      <path d="M32 65h24M36 70h16" stroke="var(--palette-night-300)" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="74" cy="60" r="11" fill="var(--palette-amber)"/><path d="M74 54v6l4 3" fill="none" stroke="${T}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      ${brillo(80, 22)}` },
    '#control': { fondo: 'var(--palette-night-50)', arte: `${piso}
      <path d="M50 14l26 9v19c0 17-11 29-26 35-15-6-26-18-26-35V23z" fill="var(--palette-royal-blue)"/><path d="M50 20l20 7v15c0 13-8 23-20 28z" fill="${B}" opacity=".2"/>
      <path d="M40 46l7 7 14-15" fill="none" stroke="${B}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      ${brillo(84, 22)}${punto(16, 30, 'var(--palette-amber)')}${punto(82, 62, 'var(--palette-green-300)')}` },
  };

  function ilustracion(base) {
    const i = ILUSTRA[base];
    if (!i) return '';
    return `<svg class="ilustra" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="44" fill="${i.fondo}"/>${i.arte}</svg>`;
  }

  window.ILUSTRACIONES = { ilustracion, claves: Object.keys(ILUSTRA) };
})();
