/* Coddvisor: el equipo en la maqueta amigable, tal como está en la hoja de
   personajes v2 (personajes/hoja-1 a hoja-4). Los bustos se recortaron de esa
   hoja, redondos y con fondo transparente: el normal y el feliz de cada uno.
   (Cambio del 11-dic-2026: antes se dibujaban en vectores; la persona pidió
   usar la hoja tal cual. La versión en vectores está en el historial, commit
   4c6d2966.) */

(function () {
  'use strict';

  const PERSONAS = {
    daniel: { nombre: 'Daniel' },
    felipe: { nombre: 'Felipe' },
    diego: { nombre: 'Diego' },
    fernanda: { nombre: 'Fernanda' },
  };
  // Las rutas van escritas enteras para que empaquetar.mjs las meta en el HTML.
  const IMAGEN = {
    daniel: 'personajes/daniel.webp', 'daniel-feliz': 'personajes/daniel-feliz.webp',
    felipe: 'personajes/felipe.webp', 'felipe-feliz': 'personajes/felipe-feliz.webp',
    diego: 'personajes/diego.webp', 'diego-feliz': 'personajes/diego-feliz.webp',
    fernanda: 'personajes/fernanda.webp', 'fernanda-feliz': 'personajes/fernanda-feliz.webp',
  };

  /** El busto de una persona, redondo: el normal o el feliz. */
  function persona(id, { feliz = false, clase = '' } = {}) {
    const p = PERSONAS[id];
    return `<img class="persona persona--${id} ${clase}" src="${IMAGEN[feliz ? `${id}-feliz` : id]}" alt="${p.nombre}" draggable="false">`;
  }

  window.EQUIPO = { persona, PERSONAS };
})();
