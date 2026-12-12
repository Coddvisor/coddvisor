/* Coddvisor: el equipo en la maqueta amigable, con la biblioteca de personajes
   V1 (personajes/, ver personajes/CHARACTER_GUIDELINES.md): el busto es la
   expresión de siempre y happy, la alegre. Se usan tal cual, sin redibujar,
   recolorear ni recortar. (Cambio del 11-dic-2026: antes eran recortes de la
   hoja v2 en PDF, commit 5d19c863, y antes vectores propios, commit 4c6d2966.) */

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
    daniel: 'personajes/daniel/bust.svg', 'daniel-feliz': 'personajes/daniel/happy.svg',
    felipe: 'personajes/felipe/bust.svg', 'felipe-feliz': 'personajes/felipe/happy.svg',
    diego: 'personajes/diego/bust.svg', 'diego-feliz': 'personajes/diego/happy.svg',
    fernanda: 'personajes/fernanda/bust.svg', 'fernanda-feliz': 'personajes/fernanda/happy.svg',
  };

  /** El busto de una persona, redondo: el de siempre o el feliz. */
  function persona(id, { feliz = false, clase = '' } = {}) {
    const p = PERSONAS[id];
    // Otra maqueta que usa este archivo dice dónde están las imágenes (RUTA_PERSONAJES); empaquetada, ya van adentro
    const src = IMAGEN[feliz ? `${id}-feliz` : id];
    return `<img class="persona persona--${id} ${clase}" src="${src.startsWith('data:') ? src : (window.RUTA_PERSONAJES || '') + src}" alt="${p.nombre}" draggable="false">`;
  }

  window.EQUIPO = { persona, PERSONAS };
})();
