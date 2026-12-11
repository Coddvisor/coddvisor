/* Coddvisor: el equipo en ilustración plana, para la maqueta amigable.
   Bustos en vectores, sin contornos, con caras simples. Cada uno trae su
   versión feliz (ojos cerrados de alegría) para celebrar. Los ojos van en
   «p-ojos» y la figura en «p-figura», para que estilo.css los mueva. */

(function () {
  'use strict';

  const PELO = '#161827';
  const OJOS = '#0b1841';
  const BOCA = '#8a3b3b';
  const MEJILLA = '#ff9cae';

  function cara({ piel, sombra, feliz, sonrisa }) {
    const ojos = feliz
      ? `<path d="M43 62q5-5.5 10 0M67 62q5-5.5 10 0" fill="none" stroke="${OJOS}" stroke-width="3" stroke-linecap="round"/>`
      : `<g class="p-ojos"><ellipse cx="48" cy="62" rx="3.3" ry="4" fill="${OJOS}"/><ellipse cx="72" cy="62" rx="3.3" ry="4" fill="${OJOS}"/><circle cx="49.2" cy="60.6" r="1.1" fill="#fff"/><circle cx="73.2" cy="60.6" r="1.1" fill="#fff"/></g>`;
    const boca = feliz || sonrisa
      ? `<path d="M51 77q9 9 18 0z" fill="${BOCA}"/><path d="M53.5 77.6h13" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`
      : `<path d="M53 78q7 5 14 0" fill="none" stroke="${BOCA}" stroke-width="2.6" stroke-linecap="round"/>`;
    return `
      <circle cx="31" cy="63" r="6.5" fill="${piel}"/><circle cx="89" cy="63" r="6.5" fill="${piel}"/>
      <circle cx="31" cy="63" r="3" fill="${sombra}"/><circle cx="89" cy="63" r="3" fill="${sombra}"/>
      <ellipse cx="60" cy="60" rx="29.5" ry="33" fill="${piel}"/>
      <circle cx="40" cy="72" r="5" fill="${MEJILLA}" opacity=".35"/><circle cx="80" cy="72" r="5" fill="${MEJILLA}" opacity=".35"/>
      ${ojos}
      <path d="M58 66q2 6 4 0" fill="none" stroke="${sombra}" stroke-width="2.4" stroke-linecap="round"/>
      ${boca}`;
  }
  function cuello(piel, sombra) {
    return `<rect x="51" y="86" width="18" height="14" rx="4" fill="${piel}"/><path d="M51 90q9 6 18 0v-4H51z" fill="${sombra}" opacity=".5"/>`;
  }
  const cejas = (y = 52) => `<path d="M43 ${y}q5-2.6 10 0M67 ${y}q5-2.6 10 0" fill="none" stroke="${PELO}" stroke-width="2.4" stroke-linecap="round"/>`;

  const PERSONAS = {
    daniel: {
      nombre: 'Daniel', fondo: 'var(--palette-sky-light, #bfe8fc)',
      dibujo(feliz) {
        const piel = '#e7b68f', sombra = '#c98d64';
        return `
          <path d="M14 132c0-22 18-34 46-34s46 12 46 34z" fill="#efe6d8"/>
          <path d="M46 98q14 12 28 0" fill="none" stroke="#e0d4c1" stroke-width="5" stroke-linecap="round"/>
          ${cuello(piel, sombra)}
          <path d="M26 66c-6-32 10-52 34-52s42 18 34 52c-2-8-5-14-9-17-3 7-9 9-14 4-4 6-11 7-15 1-5 6-12 6-15 0-4 4-7 6-9 9z" fill="${PELO}"/>
          ${cara({ piel, sombra, feliz })}
          <path d="M29 57C26 31 42 17 60 17c20 0 35 14 31 40-3-6-6-9-9-8-2-4-6-5-9-2-3-5-8-5-11-1-3-5-9-5-11 0-3-4-8-3-10 1-4-2-8 1-12 10z" fill="${PELO}"/>
          <path d="M35 31c-2-11 8-19 17-15 3-9 17-9 19 0 9-4 18 4 15 15-6-5-13-6-17-3-5-4-12-4-16 0-6-2-12-1-18 3z" fill="${PELO}"/>
          ${cejas(53)}
          <rect x="38" y="55" width="19" height="14" rx="3" fill="#fff" fill-opacity=".25" stroke="${PELO}" stroke-width="3"/>
          <rect x="63" y="55" width="19" height="14" rx="3" fill="#fff" fill-opacity=".25" stroke="${PELO}" stroke-width="3"/>
          <path d="M57 60h6" stroke="${PELO}" stroke-width="2.6"/>
          <path d="M55 86q5 3 10 0q-1 5-5 5t-5-5z" fill="${PELO}" opacity=".55"/>`;
      },
    },
    felipe: {
      nombre: 'Felipe', fondo: 'var(--palette-green-100, #ddf3e8)',
      dibujo(feliz) {
        const piel = '#dba47b', sombra = '#bb8459';
        return `
          <path d="M14 132c0-22 18-34 46-34s46 12 46 34z" fill="#7d8b5a"/>
          ${cuello(piel, sombra)}
          <path d="M48 96l12 12 12-12-4-4H52z" fill="${piel}"/>
          <path d="M44 94l16 14-8 6-12-14zM76 94l-16 14 8 6 12-14z" fill="#8f9d6b"/>
          <circle cx="60" cy="118" r="1.8" fill="#e8e2cf"/><circle cx="60" cy="127" r="1.8" fill="#e8e2cf"/>
          ${cara({ piel, sombra, feliz, sonrisa: true })}
          <path d="M29 54c-3-26 12-40 33-40 20 0 34 12 31 36-3-9-9-14-17-15-10-1-22 4-32 2-7 3-12 9-15 17z" fill="${PELO}"/>
          <path d="M46 20c12-8 32-6 42 8-8-4-18-4-28-1z" fill="${PELO}"/>
          ${cejas(51)}
`;
      },
    },
    diego: {
      nombre: 'Diego', fondo: 'var(--palette-night-50, #eef2ff)',
      dibujo(feliz) {
        const piel = '#dfaa80', sombra = '#c0895f';
        return `
          <path d="M14 132c0-22 18-34 46-34s46 12 46 34z" fill="#6e7c97"/>
          ${cuello(piel, sombra)}
          <path d="M48 96l12 12 12-12-4-4H52z" fill="${piel}"/>
          <path d="M44 94l16 14-6 7-13-14zM76 94l-16 14 6 7 13-14z" fill="#5f6c86"/>
          <path d="M50 100l10 9 10-9" fill="none" stroke="#c9d2e3" stroke-width="2.4" stroke-linejoin="round"/>
          <circle cx="60" cy="119" r="1.8" fill="#3d4559"/><circle cx="60" cy="128" r="1.8" fill="#3d4559"/>
          ${cara({ piel, sombra, feliz })}
          <path d="M27 60c-7-20-1-38 13-42 2-8 14-10 20-6 6-6 20-2 22 6 14 4 18 24 11 42-3-8-7-14-13-16-4 6-12 6-16 1-4 5-12 5-16 0-4 5-11 5-15 1-3 4-5 9-6 14z" fill="${PELO}"/>
          ${cejas(52)}
          <path d="M38 56h17l2 5-4 9h-12l-4-9z" fill="#fff" fill-opacity=".22" stroke="#8e94a8" stroke-width="2"/>
          <path d="M65 56h17l1 5-4 9h-12l-4-9z" fill="#fff" fill-opacity=".22" stroke="#8e94a8" stroke-width="2"/>
          <path d="M55 58h10M57 54h6" stroke="#8e94a8" stroke-width="1.8"/>
          <path d="M53 73.5q7-2.5 14 0" fill="none" stroke="${PELO}" stroke-width="2.2" opacity=".4" stroke-linecap="round"/>`;
      },
    },
    fernanda: {
      nombre: 'Fernanda', fondo: 'var(--palette-amber-light, #ffd3a1)',
      dibujo(feliz) {
        const piel = '#ebc29c', sombra = '#cf9b72';
        return `
          <path d="M22 70c-6-36 12-58 38-58s44 22 38 58l6 34c-10 6-22 6-30 2l-2-30H46l-2 30c-8 4-20 4-30-2z" fill="${PELO}"/>
          <path d="M14 132c0-22 18-34 46-34s46 12 46 34z" fill="#ffffff"/>
          <path d="M34 106c6-4 14-6 26-6s20 2 26 6" fill="none" stroke="#eef1f7" stroke-width="3"/>
          ${cuello(piel, sombra)}
          <path d="M50 98l10 16 10-16z" fill="${piel}"/>
          <path d="M42 96l14 18-6 4-12-18zM78 96l-14 18 6 4 12-18z" fill="#f4f6fb"/>
          <path d="M52 101q8 7 16 0" fill="none" stroke="#e0a43a" stroke-width="1.6"/><circle cx="60" cy="105" r="1.8" fill="#e0a43a"/>
          ${cara({ piel, sombra, feliz })}
          <circle cx="31" cy="72" r="4" fill="none" stroke="#e0a43a" stroke-width="2.2"/><circle cx="89" cy="72" r="4" fill="none" stroke="#e0a43a" stroke-width="2.2"/>
          <path d="M29 63C25 35 40 16 60 16s35 19 31 47c-3-9-7-16-12-21-6-5-12-9-16-16l-3-4-3 4c-4 7-10 11-16 16-5 5-9 12-12 21z" fill="${PELO}"/>
          ${cejas(53)}`;
      },
    },
  };

  /** El busto de una persona, sobre su círculo de color. */
  function persona(id, { feliz = false, clase = '' } = {}) {
    const p = PERSONAS[id];
    return `<svg class="persona persona--${id} ${clase}" viewBox="0 0 120 132" role="img" aria-label="${p.nombre}"><circle cx="60" cy="64" r="58" fill="${p.fondo}"/><clipPath id="c-${id}-${feliz ? 1 : 0}"><circle cx="60" cy="64" r="58"/></clipPath><g clip-path="url(#c-${id}-${feliz ? 1 : 0})"><g class="p-figura">${p.dibujo(feliz)}</g></g></svg>`;
  }

  window.EQUIPO = { persona, PERSONAS };
})();
