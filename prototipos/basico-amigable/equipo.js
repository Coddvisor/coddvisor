/* Coddvisor: el equipo y el gato en ilustración plana.
   Vectores sin contornos, caras simples y colores planos. Cada persona se
   dibuja por capas (pelo de atrás, cabeza, cara, pelo de adelante y
   accesorios) en un mismo espacio de 120 × 132, que se usa para el busto y
   para la cabeza del cuerpo entero. El pelo arranca siempre de un casquete que
   cubre el borde de la cabeza, así no quedan huecos entre el pelo y la piel.
   Sigue la hoja de personajes v2: estatura y hombros como datos (Daniel 100 %
   y 100 %, Felipe y Diego 96 % y 114 %, Fernanda 90 % y 100 %), una misma
   línea de suelo y escala, y grupos separados: p-cabello, p-cabeza,
   p-expresion, p-accesorios, p-torso y p-extremidades.
   Vistas: busto, y cuerpo entero de frente, de perfil y de espalda, con la
   estatura de cada uno. Los ojos van en «p-ojos» y la figura en «p-figura»,
   para que estilo.css los mueva. */

(function () {
  'use strict';

  const PELO = '#161827';
  const OJOS = '#0b1841';
  const BOCA = '#8a3b3b';
  const MEJILLA = '#ff9cae';

  // ---------- Las personas: sus rasgos ----------
  const PERSONAS = {
    daniel: {
      nombre: 'Daniel', estatura: 1, hombros: 1, fondo: 'var(--palette-sky-light, #bfe8fc)',
      piel: '#e7b68f', sombra: '#c98d64', ropa: '#efe6d8', ropaHonda: '#e0d4c1', pantalon: '#2c3c80', zapato: '#f7f9fc', suela: '#a7b0c6',
      cuello: 'redondo', pelo: 'despeinado', lentes: 'negros', perilla: true,
      rasgos: ['Pelo negro, ondulado y despeinado, con flequillo irregular', 'Lentes negros rectangulares', 'Perilla suave', 'Polo crema, pantalón azul y calzado claro', 'El más alto; complexión alta y delgada'],
      paleta: [['Polo crema', 'ropa'], ['Pantalón azul', 'pantalon'], ['Cabello', 'pelo'], ['Piel', 'piel'], ['Perilla', 'sombra'], ['Calzado', 'zapato']],
    },
    felipe: {
      nombre: 'Felipe', estatura: 0.96, hombros: 1.14, fondo: 'var(--palette-green-100, #ddf3e8)',
      piel: '#dba47b', sombra: '#bb8459', ropa: '#7d8b5a', ropaHonda: '#8f9d6b', boton: '#e8e2cf', pantalon: '#c9b38a', zapato: '#5b3a24', suela: '#3a2416',
      cuello: 'camisa', pelo: 'lado', sonrisa: true,
      rasgos: ['Pelo negro corto, peinado de lado', 'Sonrisa amable', 'Camisa verde oliva con cuello, pantalón beige y zapatos marrones', 'Le sigue a Daniel en estatura', 'Complexión media; torso más ancho'],
      paleta: [['Piel', 'piel'], ['Cabello', 'pelo'], ['Camisa', 'ropa'], ['Cuello', 'ropaHonda'], ['Pantalón', 'pantalon'], ['Zapatos', 'zapato']],
    },
    diego: {
      nombre: 'Diego', estatura: 0.96, hombros: 1.14, fondo: 'var(--palette-night-50, #eef2ff)',
      piel: '#dfaa80', sombra: '#c0895f', ropa: '#6e7c97', ropaHonda: '#5f6c86', boton: '#3d4559', pantalon: '#1c2a66', zapato: '#161827', suela: '#3a476b',
      cuello: 'camisa', pelo: 'rizado', lentes: 'metal', bigote: true, bolsillos: true,
      rasgos: ['Pelo negro ondulado y voluminoso', 'Lentes metálicos finos de doble puente', 'Bigote ralo', 'Camisa azul grisácea con cuello y bolsillos, pantalón y calzado oscuros', 'Misma anchura de hombros que Felipe'],
      paleta: [['Piel', 'piel'], ['Cabello', 'pelo'], ['Camisa', 'ropa'], ['Detalle', 'ropaHonda'], ['Pantalón', 'pantalon'], ['Zapatos', 'zapato']],
    },
    fernanda: {
      nombre: 'Fernanda', estatura: 0.9, hombros: 1, fondo: 'var(--palette-amber-light, #ffd3a1)',
      piel: '#ebc29c', sombra: '#cf9b72', ropa: '#ffffff', ropaHonda: '#eef1f7', pantalon: '#161827', zapato: '#161827', suela: '#3a476b',
      cuello: 'blusa', pelo: 'melena', aretes: true, cadena: true,
      rasgos: ['Pelo negro en capas hasta los hombros, con ondas y raya al medio', 'Aros y cadenita dorados', 'Camisa blanca, pantalón oscuro y calzado negro', 'La de menor estatura; complexión delgada, como Daniel'],
      paleta: [['Piel', 'piel'], ['Cabello', 'pelo'], ['Camisa', 'ropa'], ['Detalle', 'ropaHonda'], ['Pantalón', 'pantalon'], ['Zapatos', 'zapato']],
    },
  };
  const ORO = '#e0a43a';

  // ---------- La cabeza de frente ----------
  function ojos(feliz) {
    return feliz
      ? `<path d="M43 62q5-5.5 10 0M67 62q5-5.5 10 0" fill="none" stroke="${OJOS}" stroke-width="3" stroke-linecap="round"/>`
      : `<g class="p-ojos"><ellipse cx="48" cy="62" rx="3.3" ry="4" fill="${OJOS}"/><ellipse cx="72" cy="62" rx="3.3" ry="4" fill="${OJOS}"/><circle cx="49.2" cy="60.6" r="1.1" fill="#fff"/><circle cx="73.2" cy="60.6" r="1.1" fill="#fff"/></g>`;
  }
  function boca(p, feliz) {
    return feliz || p.sonrisa
      ? `<path d="M51 77q9 9 18 0z" fill="${BOCA}"/><path d="M53.5 77.6h13" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`
      : `<path d="M53 78q7 5 14 0" fill="none" stroke="${BOCA}" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  const cejas = (y) => `<path d="M43 ${y}q5-2.6 10 0M67 ${y}q5-2.6 10 0" fill="none" stroke="${PELO}" stroke-width="2.4" stroke-linecap="round"/>`;
  // El casquete: la mitad de arriba de una elipse un poco mayor que la cabeza.
  const casquete = (rx = 31.5, ry = 38, y = 60) => `<path d="M${60 - rx} ${y}A${rx} ${ry} 0 0 1 ${60 + rx} ${y}Z" fill="${PELO}"/>`;

  // Rizos: círculos que se pisan sobre un casquete, así el borde se ve rizado
  // y nunca queda un hueco contra la cabeza.
  function rizos(lista) { return lista.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${PELO}"/>`).join(''); }
  const RIZOS_ARRIBA = [[30, 46, 8], [31, 35, 9], [37, 25, 9.5], [46, 18, 10], [57, 14, 10.5], [68, 15, 10], [78, 20, 9.5], [86, 29, 9], [90, 40, 8.5], [91, 50, 7]];
  const RIZOS_FLEQUILLO = [[38, 40, 7], [47, 36, 7.5], [57, 35, 7.5], [67, 36, 7.5], [76, 39, 7], [83, 44, 6]];

  // Lo que va detrás de la cabeza (de frente).
  function peloAtras(p) {
    switch (p.pelo) {
      case 'despeinado': return `${casquete(32, 38, 60)}<path d="M26 66c-6-32 10-52 34-52s42 18 34 52c-2-8-5-14-9-17-3 7-9 9-14 4-4 6-11 7-15 1-5 6-12 6-15 0-4 4-7 6-9 9z" fill="${PELO}"/>`;
      case 'lado': return casquete(31.5, 37, 58);
      case 'rizado': return `${casquete(33, 40, 62)}${rizos(RIZOS_ARRIBA)}`;
      case 'melena': return `<path d="M21 68C15 32 34 13 60 13s45 19 39 55c3 10 5 20 3 30 4 4 6 8 4 12-6 2-12 0-15-4-6 2-12 0-14-4l-1-26H44l-1 26c-2 4-8 6-14 4-3 4-9 6-15 4-2-4 0-8 4-12-2-10 0-20 3-30z" fill="${PELO}"/>`;
      default: return casquete();
    }
  }
  // Lo que va delante de la cara (de frente): el flequillo de cada uno.
  function peloAdelante(p) {
    switch (p.pelo) {
      case 'despeinado': return `<path d="M29 57C26 31 42 17 60 17c20 0 35 14 31 40-3-6-6-9-9-8-2-4-6-5-9-2-3-5-8-5-11-1-3-5-9-5-11 0-3-4-8-3-10 1-4-2-8 1-12 10z" fill="${PELO}"/><path d="M35 31c-2-11 8-19 17-15 3-9 17-9 19 0 9-4 18 4 15 15-6-5-13-6-17-3-5-4-12-4-16 0-6-2-12-1-18 3z" fill="${PELO}"/>`;
      case 'lado': return `<path d="M28.5 50C29 31 43 21 62 21c18 0 30 10 29.5 27-5-6-13-9-21-9-10 0-20 3-28 1-6 2-11 5-13.5 10z" fill="${PELO}"/><path d="M48 25c10-11 34-10 42 4-9-5-22-5-32 0z" fill="${PELO}"/>`;
      case 'rizado': return `<path d="M28.5 54C28 34 42 24 60 24s32 10 31.5 30c-4-6-10-10-16-11H45c-6 1-12 5-16.5 11z" fill="${PELO}"/>${rizos(RIZOS_FLEQUILLO)}`;
      case 'melena': return `<path d="M28.5 68C25 38 40 20 60 20s35 18 31.5 48c-3-10-7-18-13-24-7-6-13-11-16.5-18L60 22l-2 4c-3.5 7-9.5 12-16.5 18-6 6-10 14-12.5 24z" fill="${PELO}"/>`;
      default: return '';
    }
  }
  function lentes(p) {
    if (p.lentes === 'negros') return `<rect x="38" y="55" width="19" height="14" rx="3" fill="#fff" fill-opacity=".25" stroke="${PELO}" stroke-width="3"/><rect x="63" y="55" width="19" height="14" rx="3" fill="#fff" fill-opacity=".25" stroke="${PELO}" stroke-width="3"/><path d="M57 60h6" stroke="${PELO}" stroke-width="2.6"/>`;
    if (p.lentes === 'metal') return `<path d="M38 56h17l2 5-4 9h-12l-4-9z" fill="#fff" fill-opacity=".22" stroke="#8e94a8" stroke-width="2"/><path d="M65 56h17l1 5-4 9h-12l-4-9z" fill="#fff" fill-opacity=".22" stroke="#8e94a8" stroke-width="2"/><path d="M55 58h10M57 54h6" stroke="#8e94a8" stroke-width="1.8"/>`;
    return '';
  }
  /** La cabeza de frente, en el espacio de 120 × 132. */
  function cabeza(p, feliz) {
    const { piel, sombra } = p;
    return `
      <g class="p-cabello p-cabello--atras">${peloAtras(p)}</g>
      <g class="p-cabeza"><circle cx="31" cy="63" r="6.5" fill="${piel}"/><circle cx="89" cy="63" r="6.5" fill="${piel}"/>
      <circle cx="31" cy="63" r="3" fill="${sombra}"/><circle cx="89" cy="63" r="3" fill="${sombra}"/>
      <ellipse cx="60" cy="60" rx="29.5" ry="33" fill="${piel}"/>
      <circle cx="40" cy="72" r="5" fill="${MEJILLA}" opacity=".35"/><circle cx="80" cy="72" r="5" fill="${MEJILLA}" opacity=".35"/>
      <path d="M58 66q2 6 4 0" fill="none" stroke="${sombra}" stroke-width="2.4" stroke-linecap="round"/></g>
      <g class="p-expresion">${ojos(feliz)}${boca(p, feliz)}
      ${p.bigote ? `<path d="M53 73.5q7-2.5 14 0" fill="none" stroke="${PELO}" stroke-width="2.2" opacity=".4" stroke-linecap="round"/>` : ''}
      ${p.perilla ? `<path d="M55 86q5 3 10 0q-1 5-5 5t-5-5z" fill="${PELO}" opacity=".55"/>` : ''}
      </g>
      <g class="p-cabello">${peloAdelante(p)}</g>
      <g class="p-expresion">${cejas(p.pelo === 'lado' ? 51 : p.pelo === 'rizado' ? 52 : 53)}</g>
      <g class="p-accesorios">${lentes(p)}
      ${p.aretes ? `<circle cx="31" cy="72" r="4" fill="none" stroke="${ORO}" stroke-width="2.2"/><circle cx="89" cy="72" r="4" fill="none" stroke="${ORO}" stroke-width="2.2"/>` : ''}</g>`;
  }

  // ---------- El busto ----------
  function ropaBusto(p) {
    const cuelloPiel = `<rect x="51" y="86" width="18" height="14" rx="4" fill="${p.piel}"/><path d="M51 90q9 6 18 0v-4H51z" fill="${p.sombra}" opacity=".5"/>`;
    const hombros = `<path d="M14 132c0-22 18-34 46-34s46 12 46 34z" fill="${p.ropa}"/>`;
    if (p.cuello === 'redondo') return `${hombros}<path d="M46 98q14 12 28 0" fill="none" stroke="${p.ropaHonda}" stroke-width="5" stroke-linecap="round"/>${cuelloPiel}`;
    if (p.cuello === 'blusa') return `${hombros}<path d="M34 106c6-4 14-6 26-6s20 2 26 6" fill="none" stroke="${p.ropaHonda}" stroke-width="3"/>${cuelloPiel}<path d="M50 98l10 16 10-16z" fill="${p.piel}"/><path d="M42 96l14 18-6 4-12-18zM78 96l-14 18 6 4 12-18z" fill="#f4f6fb"/>${p.cadena ? `<path d="M52 101q8 7 16 0" fill="none" stroke="${ORO}" stroke-width="1.6"/><circle cx="60" cy="105" r="1.8" fill="${ORO}"/>` : ''}`;
    return `${hombros}${cuelloPiel}<path d="M48 96l12 12 12-12-4-4H52z" fill="${p.piel}"/><path d="M44 94l16 14-8 6-12-14zM76 94l-16 14 8 6 12-14z" fill="${p.ropaHonda}"/><circle cx="60" cy="118" r="1.8" fill="${p.boton}"/><circle cx="60" cy="127" r="1.8" fill="${p.boton}"/>`;
  }
  /** El busto de una persona, sobre su círculo de color. */
  function persona(id, { feliz = false, clase = '' } = {}) {
    const p = PERSONAS[id];
    const capas = p.pelo === 'melena' ? capasMelena(p, feliz) : `${ropaBusto(p)}${cabeza(p, feliz)}`;
    const clip = `c-${id}-${feliz ? 1 : 0}`;
    return `<svg class="persona persona--${id} ${clase}" viewBox="0 0 120 132" role="img" aria-label="${p.nombre}"><circle cx="60" cy="64" r="58" fill="${p.fondo}"/><clipPath id="${clip}"><circle cx="60" cy="64" r="58"/></clipPath><g clip-path="url(#${clip})"><g class="p-figura">${capas}</g></g></svg>`;
  }
  // La melena va detrás de los hombros y el flequillo, delante de la cara.
  function capasMelena(p, feliz) {
    return `${peloAtras(p)}${ropaBusto(p)}${cabeza(p, feliz).replace(peloAtras(p), '')}`;
  }

  // ---------- El cuerpo entero (200 × 400; los pies en y = 372) ----------
  // La cabeza del busto se pone encima con translate(25 6) scale(1.25).
  const CABEZA = 'translate(25 6) scale(1.25)';
  function cuelloFrente(p) {
    if (p.cuello === 'redondo') return `<path d="M84 148q16 14 32 0" fill="none" stroke="${p.ropaHonda}" stroke-width="5" stroke-linecap="round"/>`;
    if (p.cuello === 'blusa') return `<path d="M88 146l12 20 12-20z" fill="${p.piel}"/><path d="M80 144l16 22-7 5-14-21zM120 144l-16 22 7 5 14-21z" fill="#f4f6fb"/>${p.cadena ? `<path d="M90 150q10 9 20 0" fill="none" stroke="${ORO}" stroke-width="1.6"/><circle cx="100" cy="155" r="2" fill="${ORO}"/>` : ''}`;
    return `<path d="M88 146l12 14 12-14z" fill="${p.piel}"/><path d="M82 144l18 16-8 7-14-17zM118 144l-18 16 8 7 14-17z" fill="${p.ropaHonda}"/><circle cx="100" cy="182" r="2.2" fill="${p.boton}"/><circle cx="100" cy="204" r="2.2" fill="${p.boton}"/><circle cx="100" cy="226" r="2.2" fill="${p.boton}"/>`;
  }
  // El ancho de cada uno: el torso y los brazos crecen con los hombros; las
  // piernas, la mitad. Todo alrededor del centro (x = 100), sin deformar la cabeza.
  const ancho = (f) => `translate(100 0) scale(${f} 1) translate(-100 0)`;
  function bolsillos(p) {
    if (!p.bolsillos) return '';
    return `<rect x="74" y="168" width="18" height="16" rx="2.5" fill="${p.ropaHonda}"/><rect x="108" y="168" width="18" height="16" rx="2.5" fill="${p.ropaHonda}"/>
      <path d="M73 166h20v7l-10 3-10-3zM107 166h20v7l-10 3-10-3z" fill="${p.ropa}" stroke="${p.ropaHonda}" stroke-width="1.6"/>
      <circle cx="83" cy="171" r="1.6" fill="${p.boton}"/><circle cx="117" cy="171" r="1.6" fill="${p.boton}"/>`;
  }
  function cuerpoFrente(p, espalda) {
    const piernas = 1 + (p.hombros - 1) * 0.5;
    return `
      <ellipse cx="100" cy="373" rx="46" ry="5" fill="#0b1841" opacity=".08"/>
      <g class="p-extremidades p-piernas" transform="${ancho(piernas)}">
        <rect x="75" y="256" width="24" height="106" rx="10" fill="${p.pantalon}"/><rect x="101" y="256" width="24" height="106" rx="10" fill="${p.pantalon}"/>
        <rect x="64" y="356" width="36" height="15" rx="7.5" fill="${p.zapato}"/><rect x="100" y="356" width="36" height="15" rx="7.5" fill="${p.zapato}"/>
        <rect x="64" y="366" width="36" height="5" rx="2.5" fill="${p.suela}"/><rect x="100" y="366" width="36" height="5" rx="2.5" fill="${p.suela}"/>
      </g>
      <rect x="90" y="116" width="20" height="36" rx="6" fill="${p.piel}"/>
      <g transform="${ancho(p.hombros)}">
        <g class="p-extremidades p-brazos">
          <g transform="rotate(7 60 160)"><rect x="49" y="152" width="23" height="92" rx="11.5" fill="${p.ropaHonda}"/></g>
          <g transform="rotate(-7 140 160)"><rect x="128" y="152" width="23" height="92" rx="11.5" fill="${p.ropaHonda}"/></g>
        </g>
        <g class="p-torso">
          <path d="M60 178c0-22 18-34 40-34s40 12 40 34c0 30-4 58-6 86a10 10 0 0 1-10 9H76a10 10 0 0 1-10-9c-2-28-6-56-6-86z" fill="${p.ropa}"/>
          ${espalda ? '' : `${cuelloFrente(p)}${bolsillos(p)}`}
        </g>
      </g>
      <g class="p-extremidades p-manos">
        <circle cx="${100 - (100 - 49.3) * p.hombros}" cy="247" r="10" fill="${p.piel}"/><circle cx="${100 + (150.7 - 100) * p.hombros}" cy="247" r="10" fill="${p.piel}"/>
      </g>`;
  }
  function frente(p, feliz) {
    return `${p.pelo === 'melena' ? `<g transform="${CABEZA}">${peloAtras(p)}</g>` : ''}${cuerpoFrente(p)}<g transform="${CABEZA}">${p.pelo === 'melena' ? cabeza(p, feliz).replace(peloAtras(p), '') : cabeza(p, feliz)}</g>`;
  }
  // De espalda: el pelo cubre la cabeza y se ven las orejas.
  function nucaPelo(p) {
    const base = `<circle cx="31" cy="63" r="6.5" fill="${p.piel}"/><circle cx="89" cy="63" r="6.5" fill="${p.piel}"/><ellipse cx="60" cy="60" rx="29.5" ry="33" fill="${p.piel}"/>`;
    switch (p.pelo) {
      case 'melena': return `${base}<path d="M21 68C15 32 34 13 60 13s45 19 39 55c3 10 5 20 3 30 4 4 6 8 4 12-6 2-12 0-15-4-5 3-11 3-15 0-4 3-11 3-15 0-4 3-11 3-15 0-4 3-11 3-15 0-3 4-9 6-15 4-2-4 0-8 4-12-2-10 0-20 3-30z" fill="${PELO}"/>`;
      case 'despeinado': return `${base}${peloAtras(p)}<path d="M29 64C28 40 42 25 60 25s32 15 31 39c-2 12-8 20-14 24-6-4-11-5-17-5s-11 1-17 5c-6-4-12-12-14-24z" fill="${PELO}"/>`;
      case 'rizado': return `${base}${peloAtras(p)}<path d="M29 64C28 40 42 24 60 24s32 16 31 40c-2 12-8 20-14 23-6-4-11-5-17-5s-11 1-17 5c-6-3-12-11-14-23z" fill="${PELO}"/>${rizos([[32, 62, 7], [36, 72, 7], [44, 80, 7], [54, 84, 7], [66, 84, 7], [76, 80, 7], [84, 72, 7], [88, 62, 7]])}`;
      default: return `${base}${peloAtras(p)}<path d="M29.5 62C29 39 43 24 60 24s31 15 30.5 38c-2 11-7 18-13 22-6-3-11-4-17-4s-11 1-17 4c-6-4-11-11-13-22z" fill="${PELO}"/>`;
    }
  }
  function espalda(p) {
    return `${cuerpoFrente(p, true)}<rect x="90" y="116" width="20" height="30" rx="6" fill="${p.sombra}" opacity=".35"/><g transform="${CABEZA}">${nucaPelo(p)}</g>`;
  }
  // De perfil, mirando a la derecha.
  function cabezaPerfil(p) {
    const lent = p.lentes === 'negros'
      ? `<rect x="71" y="55" width="15" height="13" rx="3" fill="#fff" fill-opacity=".25" stroke="${PELO}" stroke-width="3"/><path d="M71 59H52" stroke="${PELO}" stroke-width="2.6"/>`
      : p.lentes === 'metal' ? `<path d="M72 56h13l1 5-3 8h-9l-3-8z" fill="#fff" fill-opacity=".22" stroke="#8e94a8" stroke-width="2"/><path d="M72 58H52" stroke="#8e94a8" stroke-width="1.8"/>` : '';
    let pelo;
    switch (p.pelo) {
      case 'despeinado': pelo = `<path d="M86 52C88 32 74 18 56 18 36 18 25 32 27 56c1 12 5 22 12 28 3-10 5-18 10-24 10-4 22-8 37-8z" fill="${PELO}"/><path d="M34 30c0-12 12-18 22-14 6-6 18-4 22 4 6 2 9 8 8 14-8-6-18-8-28-6-9-4-18-2-24 2z" fill="${PELO}"/><path d="M86 50c2 4 1 8-2 10-1-4-3-6-6-7z" fill="${PELO}"/>`; break;
      case 'rizado': pelo = `<path d="M86 52C88 32 74 18 56 18 36 18 25 32 27 56c1 12 5 22 12 28 3-10 5-18 10-24 10-4 22-8 37-8z" fill="${PELO}"/>${rizos([[30, 60, 8], [29, 48, 8.5], [32, 36, 9], [40, 25, 9.5], [52, 18, 10], [64, 17, 10], [75, 22, 9], [83, 31, 8], [87, 42, 7], [34, 72, 7], [40, 80, 6]])}`; break;
      case 'lado': pelo = `<path d="M87 46C86 28 73 19 57 19 38 19 27 32 28 54c1 10 4 18 9 24 3-10 6-17 11-22 12-6 24-10 39-10z" fill="${PELO}"/><path d="M60 20c12-6 26-2 30 10-8-4-18-4-26-1z" fill="${PELO}"/>`; break;
      case 'melena': pelo = `<path d="M86 54C88 32 74 16 56 16 35 16 22 32 24 58c1 18 1 34 4 46-3 4-2 8 2 10 6 1 10-2 12-5 6 3 13 1 15-3-3-14-4-28-4-46 8-8 20-12 33-10z" fill="${PELO}"/>`; break;
      default: pelo = '';
    }
    return `
      <ellipse cx="60" cy="60" rx="27" ry="33" fill="${p.piel}"/>
      <path d="M84 60c5 1 7 5 6 8-1 3-4 3-6 2z" fill="${p.piel}"/>
      <circle cx="80" cy="73" r="4.5" fill="${MEJILLA}" opacity=".35"/>
      ${pelo}
      <circle cx="51" cy="63" r="6.5" fill="${p.piel}"/><circle cx="51" cy="63" r="3" fill="${p.sombra}"/>
      <g class="p-ojos"><ellipse cx="78" cy="62" rx="2.8" ry="4" fill="${OJOS}"/></g>
      <path d="M74 52q4-2 8 0" fill="none" stroke="${PELO}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M78 79q4 2 7-1" fill="none" stroke="${BOCA}" stroke-width="2.4" stroke-linecap="round"/>
      ${p.bigote ? `<path d="M80 74.5q4-1 7 0" stroke="${PELO}" stroke-width="2" opacity=".4" stroke-linecap="round"/>` : ''}
      ${p.perilla ? `<path d="M78 88q4 1 6-1q0 4-3 4t-3-3z" fill="${PELO}" opacity=".55"/>` : ''}
      ${p.aretes ? `<circle cx="51" cy="72" r="4" fill="none" stroke="${ORO}" stroke-width="2.2"/>` : ''}
      ${lent}`;
  }
  function perfil(p) {
    return `
      <ellipse cx="100" cy="373" rx="40" ry="5" fill="#0b1841" opacity=".08"/>
      <rect x="86" y="258" width="22" height="104" rx="9" fill="${p.pantalon}" transform="rotate(-4 97 262)"/>
      <rect x="96" y="258" width="22" height="104" rx="9" fill="${p.pantalon}" transform="rotate(5 107 262)"/>
      <rect x="84" y="356" width="42" height="15" rx="7.5" fill="${p.zapato}" transform="rotate(-3 105 362)"/><rect x="100" y="356" width="40" height="15" rx="7.5" fill="${p.zapato}" transform="rotate(4 120 362)"/>
      <rect x="92" y="116" width="18" height="36" rx="6" fill="${p.piel}"/>
      <g class="p-torso" transform="translate(102 0) scale(${1 + (p.hombros - 1) * 0.6} 1) translate(-102 0)"><path d="M78 186c0-26 10-40 24-40s24 14 24 40v78a10 10 0 0 1-10 10H88a10 10 0 0 1-10-10z" fill="${p.ropa}"/>${p.bolsillos ? `<rect x="108" y="168" width="12" height="16" rx="2.5" fill="${p.ropaHonda}"/>` : ''}</g>
      ${p.cuello === 'camisa' ? `<path d="M100 146l12 10-6 6-8-10z" fill="${p.ropaHonda}"/>` : ''}
      ${p.cadena ? `<path d="M104 150q6 6 10 2" fill="none" stroke="${ORO}" stroke-width="1.6"/>` : ''}
      <g transform="rotate(-6 100 156)"><rect x="90" y="150" width="22" height="92" rx="11" fill="${p.ropaHonda}"/><circle cx="101" cy="246" r="10" fill="${p.piel}"/></g>
      <g transform="${CABEZA}">${cabezaPerfil(p)}</g>`;
  }
  /** El cuerpo entero: vista 'frente', 'perfil' o 'espalda'. La altura sigue la estatura. */
  function figura(id, vista = 'frente', { feliz = false } = {}) {
    const p = PERSONAS[id];
    const dibujo = vista === 'perfil' ? perfil(p) : vista === 'espalda' ? espalda(p) : frente(p, feliz);
    return `<svg class="figura figura--${id}" viewBox="0 0 200 400" role="img" aria-label="${p.nombre}, ${vista}"><g class="p-figura" transform="translate(${100 - 100 * p.estatura} ${400 - 400 * p.estatura}) scale(${p.estatura})">${dibujo}</g></svg>`;
  }

  // ---------- El gato: la cabeza del isotipo, con cuerpo ----------
  const AMBAR = '#ff8f1f';
  const AMBAR_HONDO = '#e87a12';
  const AMBAR_CLARO = '#ffd3a1';
  const GATO_CABEZA = 'M11.5 14.0L26.0 26.17H38.0L52.5 14.0V40.0A13.5 13.5 0 0 1 39.0 53.5H25.0A13.5 13.5 0 0 1 11.5 40.0Z';
  function cabezaGato({ feliz = false, ojo = '#fff' } = {}) {
    const o = feliz
      ? `<path d="M16.6 41.5q6-7.5 12 0M35.4 41.5q6-7.5 12 0" fill="none" stroke="${ojo}" stroke-width="3" stroke-linecap="round"/>`
      : `<g class="p-ojos"><circle cx="22.6" cy="39.2" r="8" fill="${ojo}"/><circle cx="41.4" cy="39.2" r="8" fill="${ojo}"/></g>`;
    return `<path d="${GATO_CABEZA}" fill="${AMBAR}" stroke="${AMBAR}" stroke-width="4.2" stroke-linejoin="round"/>${o}`;
  }
  /** El gato: vista 'cabeza', 'frente', 'perfil' o 'espalda'. */
  function gato(vista = 'cabeza', { feliz = false } = {}) {
    if (vista === 'cabeza') return `<svg class="gato" viewBox="0 0 64 64" role="img" aria-label="El gato de Coddvisor"><g transform="translate(-11.52 -13.9) scale(1.36)">${cabezaGato({ feliz })}</g></svg>`;
    const sombra = `<ellipse cx="100" cy="252" rx="52" ry="5" fill="#0b1841" opacity=".08"/>`;
    let dibujo;
    if (vista === 'perfil') {
      dibujo = `${sombra}
        <path d="M58 236c-20 2-30-14-24-30 4-10 14-12 20-6" fill="none" stroke="${AMBAR_HONDO}" stroke-width="13" stroke-linecap="round"/>
        <path d="M60 248c-6-34 4-80 40-86 30-4 46 22 44 50-1 18-6 30-12 36z" fill="${AMBAR}"/>
        <ellipse cx="124" cy="216" rx="14" ry="24" fill="${AMBAR_CLARO}"/>
        <ellipse cx="128" cy="246" rx="14" ry="7" fill="${AMBAR_CLARO}"/><ellipse cx="96" cy="247" rx="14" ry="6" fill="${AMBAR_HONDO}"/>
        <g transform="translate(66 52) scale(2.1)"><path d="M14 14l11 12h12l9-12v26a13.5 13.5 0 0 1-13.5 13.5h-6A13.5 13.5 0 0 1 13 40z" fill="${AMBAR}" stroke="${AMBAR}" stroke-width="4.2" stroke-linejoin="round"/><g class="p-ojos"><circle cx="37" cy="39" r="6.5" fill="#fff"/></g></g>`;
    } else if (vista === 'espalda') {
      dibujo = `${sombra}
        <path d="M100 236c0-30 34-34 40-62 3-14-4-26-14-26" fill="none" stroke="${AMBAR_HONDO}" stroke-width="13" stroke-linecap="round"/>
        <path d="M58 248c-8-40 4-104 42-104s50 64 42 104z" fill="${AMBAR}"/>
        <path d="M100 160v80" stroke="${AMBAR_HONDO}" stroke-width="4" stroke-linecap="round" opacity=".35"/>
        <ellipse cx="78" cy="248" rx="16" ry="6" fill="${AMBAR_HONDO}"/><ellipse cx="122" cy="248" rx="16" ry="6" fill="${AMBAR_HONDO}"/>
        <g transform="translate(36 34) scale(2)"><path d="${GATO_CABEZA}" fill="${AMBAR}" stroke="${AMBAR}" stroke-width="4.2" stroke-linejoin="round"/><path d="M16 20l7 6M48 20l-7 6" stroke="${AMBAR_HONDO}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/></g>`;
    } else {
      dibujo = `${sombra}
        <path d="M138 232c22 2 32-16 24-32-5-10-14-11-20-5" fill="none" stroke="${AMBAR_HONDO}" stroke-width="13" stroke-linecap="round"/>
        <path d="M58 248c-8-40 4-104 42-104s50 64 42 104z" fill="${AMBAR}"/>
        <ellipse cx="100" cy="208" rx="22" ry="30" fill="${AMBAR_CLARO}"/>
        <ellipse cx="82" cy="246" rx="15" ry="8" fill="${AMBAR_CLARO}"/><ellipse cx="118" cy="246" rx="15" ry="8" fill="${AMBAR_CLARO}"/>
        <g transform="translate(36 34) scale(2)">${cabezaGato({ feliz })}</g>`;
    }
    return `<svg class="gato gato--cuerpo" viewBox="0 0 200 260" role="img" aria-label="El gato de Coddvisor, ${vista}"><g class="p-figura">${dibujo}</g></svg>`;
  }

  window.EQUIPO = { persona, figura, gato, PERSONAS };
})();
