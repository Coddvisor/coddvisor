/* Talento, una página que no existe: el gato de la marca y su ovillo.
   Hace el mismo recorrido que la escena de la página de error del sitio (www.coddvisor.com). Desde
   el 17-dic-2026 su dibujo es el gato nuevo de la marca: el cuerpo del gato del taller
   (marca/taller/gato/), de perfil, con la cabeza del logo en tres cuartos (C29) y los ojos de los
   íconos de las apps. El sitio sigue con el dibujo anterior hasta que cambie el suyo. La usan
   producción (app.js, la vista de una página que no existe) y la maqueta
   (prototipos/talento-rediseno, que carga este mismo archivo): un solo dibujo y un solo movimiento.
   Su estilo vive en la maqueta (estilo.css, «Una página que no existe») y llega a producción en la
   copia de vitrina.css.

   Un recorrido de 36 s que se repite:
     0–10 s   el ovillo rueda y deja el hilo en el piso; el gato lo persigue (con dos saltos). Camina
              en cuatro tiempos, como un gato: cada pata, un cuarto de ciclo después que la anterior.
     10–13 s  lo alcanza, le da un toque y da vueltas sobre sí mismo.
     13–26 s  se echa como una hogaza, con las patas bajo el cuerpo, cierra los ojos y duerme (salen
              las «z»).
     21–27 s  llega una luciérnaga y le da vueltas sobre la cabeza; el gato despierta y se para.
     27–33 s  la luciérnaga se va por la derecha y el gato la sigue corriendo; el hilo se recoge.
     33–36 s  pausa corta; el gato vuelve a entrar por la izquierda detrás de un ovillo nuevo.
   El reloj avanza solo mientras la escena se ve y la pestaña está abierta: fuera de la vista no
   pide cuadros y sus movimientos quedan en pausa, para no gastar batería. Con «reducir movimiento» se dibuja una sola escena quieta: el gato dormido junto
   al ovillo. Es solo adorno: los lectores de pantalla no lo anuncian.

   Lo que ofrece: window.TalentoGatoError.dibujo, el HTML de la escena, y
   window.TalentoGatoError.iniciar(escena), que la mueve. La escena se detiene sola cuando sale de
   la página (al ir a otra pantalla), sin que nadie tenga que apagarla. */
(function () {
  'use strict';

  // --- El dibujo ---
  // El gato de perfil, dibujado desde la anatomía del gato (marca/taller/gato/LEEME.md, «El gato de perfil»): tronco más
  // largo que alto, con la cruz y la grupa; la pata de adelante gira desde lo alto del omóplato y bajo el cuerpo solo
  // cuelga el antebrazo; la de atrás es una Z (muslo, rodilla, corvejón y pie) que gira desde la cadera; la cola
  // continúa el lomo. Lienzo de 140 x 110; pisa en y = 102; camina hacia la derecha y la luz viene de arriba a la
  // izquierda. Los tonos son los del taller, y una prueba los compara con sus paletas.
  var PALETA = {
    base: ['#FFB04A', '#FF931F', '#F07A0E'], // marca/taller/icono-app/paleta.json, gato.claro
    sombra: '#B83C00', oclusion: '#7A2600', luz: '#FFD27A', // marca/taller/gato/paleta.json, mascota
    ojo: '#0B1841', punto: '#FFFFFF' // marca/colores.css: cobalto y blanco
  };
  var P = 'gato-error-';
  // La cabeza del logo, en tres cuartos: girada unos 30 grados hacia donde camina. La oreja de cerca se corre al
  // centro, con su hombro de cráneo detrás; la de lejos se angosta contra el borde; la frente, los ojos y el mentón
  // se corren hacia adelante. Va en el lienzo de 100 de la cabeza.
  var CABEZA = 'M13.5 60V42C13.5 39.5 14.5 36.5 17.5 34L24 21.5C25 19.4 28.5 19 30.6 21.2L44 34.5C46.3 36.4 48 36.8 50.5 36.8H60C62.5 36.8 63.8 36.2 65.5 34.4L76.8 23.4C78.6 21.4 81.8 21.4 82.6 24.2L85 33V60C85 72 78 84.5 68 84.5H44C28 84.5 13.5 76 13.5 60Z';
  var EN_LIENZO = 'rotate(2 111 43) translate(78.15 8.705) scale(0.657)';
  var A_LA_CABEZA = 'scale(1.52207) translate(-78.15 -8.705) rotate(-2 111 43)';
  // Los ojos de los íconos de las apps, en tres cuartos: el de cerca, redondo y con su radio; el de lejos, más angosto.
  // Cada uno: [x, radio a lo ancho, cuánto se corre el punto blanco, radio del punto]. Alto y radio a lo alto, los del ícono.
  var OJOS = [[49.5, 9, 2.88, 2.3], [73.5, 6.5, 2.1, 2]];
  var OJO = { y: 54, r: 9, dy: -3.06 };
  var TRONCO = 'M96 38C93 42 90.5 47 86 48.5C80 50 74 50.5 68 50.5C61 50.5 55 48.5 48 48.5C41 48.5 36.5 52 36.5 57.5C36.5 63 40 68 46 70.5C50 71.8 53 71.5 57 71.5C68 72 80 76 89 76.5C96 77 102 73.5 104.5 68C106.5 62.5 106.5 58 105 54Z';
  var PATA_ADELANTE = 'M-6.8 8C-7 18 -5.8 28 -5.4 36C-5.2 39 -6 41.4 -6 44C-6 46.4 -4.4 48 -2.2 48H6C7.8 48 9 46.9 9 45.3C9 43 5.8 42.4 5.6 40C5.4 36 6.4 22 6.8 8Z';
  var PATA_ATRAS = 'M-10 0C-10 -5 -6 -8.5 0 -8.5C6 -8.5 10.5 -4.5 10.5 1C10.5 6 14.5 10 14 14.5C13.3 19.5 5.4 22 2.4 27.5C1.6 30.4 1.8 33.6 2 36.4C2.2 38.2 7.8 38.4 7.8 41.2C7.8 42.9 6.6 44 5 44H-4.4C-6.2 44 -7.6 42.7 -7.6 40.8C-7.6 37.6 -8.2 33 -10 29.4C-11 27.4 -9.4 24.6 -7.6 22C-6 19.6 -5.4 18.6 -6.2 16C-7.4 12.5 -9.4 8 -10 0Z';
  var COLA = 'M46.5 48.6C41 48.8 36 50 31 51C24 52.4 18.5 50 15.5 44C12.8 38 12.6 29 15.2 21.5C16.2 18.6 15.2 15.6 12.8 15.2C10.6 14.9 9.6 16.8 8.9 18.6C6 26.5 6 37 9.6 45.6C13.4 54.6 22 58.8 31.5 57.3C37 56.4 42 54.6 46.5 54Z';
  // Las cuatro patas: de dónde gira cada una, su pieza, si es la de cerca, cuánto gira parada (una caminata suavizada
  // y quieta, para que no parezca una mesa) y en qué tiempo de la caminata pisa. El gato camina en cuatro tiempos:
  // atrás, adelante del mismo lado, atrás y adelante del otro.
  var PATAS = [
    { nombre: 'lejos-atras', x: 51, y: 59, d: PATA_ATRAS, cerca: false, parada: -8, tiempo: 1 },
    { nombre: 'lejos-adelante', x: 93.5, y: 53, d: PATA_ADELANTE, cerca: false, parada: -7, tiempo: 2 },
    { nombre: 'cerca-atras', x: 47.5, y: 58, d: PATA_ATRAS, cerca: true, parada: 3, tiempo: 3 },
    { nombre: 'cerca-adelante', x: 90, y: 54, d: PATA_ADELANTE, cerca: true, parada: 4, tiempo: 4 }
  ];
  // Echado, como una hogaza: las patas se meten bajo el cuerpo. Se ven el muslo apoyado, las dos manos y la cola
  // rodeándolo por el piso.
  var MUSLO_ECHADO = 'M40 66C40 60 45.5 56 52 56C59 56 64 60.5 64 66.5C64 72.5 59 76.5 51.5 76.5C45 76.5 40 72 40 66Z';
  var MANO_ECHADA = 'M90 71.5H101C103.8 71.5 106 73.6 106 76.4C106 76.8 105.7 77 105.3 77H90.6C88.6 77 87.6 75.8 87.6 74.4C87.6 72.8 88.6 71.5 90 71.5Z';
  var COLA_ECHADA = 'M39 57C33 60 30.5 66 33 71.5C35 75.5 40 77 46 77H66C68 77 69.5 75.6 69.5 73.8C69.5 72 68 70.8 66 70.8H47C46 70.8 46 66 46 62C46 60 44.5 59 42.5 59Z';

  // Las herramientas de luz del taller: cada sombra es una forma difuminada, recortada a la pieza que la recibe.
  var DIFUMINADOS = [1, 1.5, 1.8, 2, 2.2, 2.4, 3];
  function difuminado(n) { return 'filter="url(#' + P + 'd' + String(n).replace('.', '_') + ')"'; }
  function forma(d, color, op, n, mas) { return '<path d="' + d + '" fill="' + color + '" opacity="' + op + '" ' + difuminado(n) + ' ' + (mas || '') + '/>'; }
  function banda(d, color, op, ancho, n) { return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + ancho + '" stroke-linecap="round" opacity="' + op + '" ' + difuminado(n) + '/>'; }
  function mancha(cx, cy, rx, ry, color, op, n, giro) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + color + '" opacity="' + op + '" ' + difuminado(n) + ' transform="rotate(' + (giro || 0) + ' ' + cx + ' ' + cy + ')"/>'; }
  function dentro(recorte, d, mascara) { return '<g clip-path="url(#' + P + recorte + ')"' + (mascara ? ' mask="url(#' + P + mascara + ')"' : '') + '>' + d + '</g>'; }
  // Una máscara que va de nada a todo entre dos puntos: con ella una pieza o una sombra aparece de a pocos.
  function aparece(nombre, a, b, minimo) {
    return '<linearGradient id="' + P + nombre + '-g" gradientUnits="userSpaceOnUse" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"><stop offset="0" stop-color="white" stop-opacity="' + (minimo || 0) + '"/><stop offset="1" stop-color="white"/></linearGradient>' +
      '<mask id="' + P + nombre + '" maskUnits="userSpaceOnUse" x="-60" y="-60" width="260" height="240"><rect x="-60" y="-60" width="260" height="240" fill="url(#' + P + nombre + '-g)"/></mask>';
  }
  function recorte(nombre, d) { return '<clipPath id="' + P + nombre + '"><path d="' + d + '"/></clipPath>'; }
  // El relleno de todas las piezas: la luz del ícono, extendida al gato entero. Si no llega, queda el ámbar de la marca.
  function relleno(id) { return 'fill="url(#' + P + id + ') currentColor"'; }
  function dedos(xs, y) {
    return xs.map(function (x, i) { return '<path d="M' + x + ' ' + y + 'q' + (i ? 0.4 : -0.4) + ' 1 0 2" fill="none" stroke="' + PALETA.oclusion + '" stroke-width=".7" stroke-linecap="round" opacity=".3"/>'; }).join('');
  }

  function unaPata(pata) {
    var S = PALETA.sombra, O = PALETA.oclusion, B = PALETA.luz;
    var atras = pata.d === PATA_ATRAS, n = pata.nombre, luz;
    if (!pata.cerca) {
      // La de lejos queda bajo el cuerpo: una sombra pareja hasta el pie, la del tronco arriba y la de la pata de cerca.
      var cerca = PATAS[atras ? 2 : 3];
      luz = dentro('pata-' + n, '<path d="' + pata.d + '" fill="' + S + '" opacity=".1"/>' +
        forma(TRONCO, S, 0.5, 3, 'transform="translate(' + (1 - pata.x) + ' ' + (5 - pata.y) + ')"') + forma(TRONCO, O, 0.3, 1.5, 'transform="translate(' + (0.5 - pata.x) + ' ' + (2 - pata.y) + ')"') +
        forma(pata.d, S, 0.3, 2, 'transform="translate(' + (cerca.x - pata.x + 3) + ' ' + (cerca.y - pata.y + 1.5) + ')"'));
    } else if (atras) {
      // El muslo: luz en la cadera, y sombra por su frente, que sigue por la pierna y el pie.
      luz = dentro('pata-' + n, mancha(-3, 2, 6, 6, B, 0.14, 3) + banda('M12.5 5C14 10 12.6 16 5.6 21.5C3.4 25 3.4 32 3.6 37', S, 0.26, 4.5, 2), 'sube-' + n) + dedos([3.2, 5.4], 40.9);
    } else {
      luz = dentro('pata-' + n, banda('M6 20C5.8 28 5.2 34 5.2 40', S, 0.25, 4.5, 1.8), 'sube-' + n) + dedos([4.6, 6.8], 44.9);
    }
    return '<g class="gato-error__pata gato-error__pata--' + (pata.cerca ? 'cerca' : 'lejos') + ' gato-error__pata--' + pata.tiempo + '" transform="translate(' + pata.x + ' ' + pata.y + ')">' +
      // El apoyo: una sombra corta bajo el pie.
      '<ellipse class="gato-error__apoyo" cx="' + (1.5 - (102 - pata.y) * Math.sin(pata.parada * Math.PI / 180)).toFixed(1) + '" cy="' + (102.5 - pata.y) + '" rx="8.5" ry="1.2" opacity="' + (pata.cerca ? 0.9 : 0.6) + '" ' + difuminado(1) + '/>' +
      '<g class="gato-error__paso" transform="rotate(' + pata.parada + ')">' +
        '<defs>' + recorte('pata-' + n, pata.d) + '<linearGradient id="' + P + 'base-' + n + '" href="#' + P + 'base" gradientTransform="translate(' + -pata.x + ' ' + -pata.y + ')"/>' +
          // Las patas de cerca salen del cuerpo sin borde arriba.
          (pata.cerca ? aparece('hombro-' + n, atras ? [-6, -8] : [0, 8], atras ? [-1, 2] : [0, 17]) + aparece('sube-' + n, [0, atras ? -4 : 22], [0, atras ? 8 : 30]) : '') + '</defs>' +
        '<path d="' + pata.d + '" ' + relleno('base-' + n) + (pata.cerca ? ' mask="url(#' + P + 'hombro-' + n + ')"' : '') + '/>' + luz +
      '</g></g>';
  }

  function dibujarGato() {
    var S = PALETA.sombra, O = PALETA.oclusion, B = PALETA.luz;
    var ojos = OJOS.map(function (o) {
      return '<ellipse class="gato-error__ojo" cx="' + o[0] + '" cy="' + OJO.y + '" rx="' + o[1] + '" ry="' + OJO.r + '" fill="' + PALETA.ojo + '"/>' +
        '<circle class="gato-error__punto" cx="' + +(o[0] + o[2]).toFixed(2) + '" cy="' + +(OJO.y + OJO.dy).toFixed(2) + '" r="' + o[3] + '" fill="' + PALETA.punto + '"/>';
    }).join('');
    // El párpado es la misma cara: tapa el ojo pasándolo por más de una unidad, para que no quede un anillo.
    // Lleva también la luz y la sombra de la cara: cerrado, no queda un disco de otro tono.
    var luzDeLaCara = mancha(31, 42, 10, 13, B, 0.22, 3) + banda('M82 38V60C82 73 73 82 61 82H42', S, 0.26, 9, 3);
    var parpado = function (o) { return '<ellipse cx="' + o[0] + '" cy="' + OJO.y + '" rx="' + (o[1] + 1.3) + '" ry="' + (OJO.r + 1.3) + '"'; };
    var parpados = OJOS.map(function (o) { return parpado(o) + ' ' + relleno('base-cabeza') + '/>'; }).join('') +
      '<g clip-path="url(#' + P + 'parpados)">' + luzDeLaCara + '</g>' +
      OJOS.map(function (o) { return '<path d="M' + +(o[0] - o[1]).toFixed(1) + ' 54.6q' + o[1] + ' 7.6 ' + 2 * o[1] + ' 0"/>'; }).join('');
    return '<svg class="gato-error__svg" viewBox="0 0 140 110" focusable="false">' +
      '<defs>' +
        '<linearGradient id="' + P + 'base" gradientUnits="userSpaceOnUse" x1="30" y1="0" x2="100" y2="110">' + PALETA.base.map(function (c, i) { return '<stop offset="' + i / 2 + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient>' +
        '<linearGradient id="' + P + 'base-cabeza" href="#' + P + 'base" gradientTransform="' + A_LA_CABEZA + '"/>' +
        '<linearGradient id="' + P + 'panza" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="77"><stop offset="0" stop-color="' + S + '" stop-opacity="0"/><stop offset="1" stop-color="' + S + '" stop-opacity=".3"/></linearGradient>' +
        DIFUMINADOS.map(function (n) { return '<filter id="' + P + 'd' + String(n).replace('.', '_') + '" filterUnits="userSpaceOnUse" x="-60" y="-60" width="260" height="240"><feGaussianBlur stdDeviation="' + n + '"/></filter>'; }).join('') +
        recorte('tronco', TRONCO) + recorte('cola', COLA) + recorte('cabeza', CABEZA) + recorte('muslo-echado', MUSLO_ECHADO) +
        '<clipPath id="' + P + 'parpados">' + OJOS.map(function (o) { return '<ellipse cx="' + o[0] + '" cy="' + OJO.y + '" rx="' + (o[1] + 1.3) + '" ry="' + (OJO.r + 1.3) + '"/>'; }).join('') + '</clipPath>' +
        // La sombra de la barbilla se pierde hacia atrás; el pliegue del muslo y la sombra bajo el hombro, hacia arriba.
        aparece('barbilla', [86, 0], [99, 0], 0.08) + aparece('pliegue', [0, 52], [0, 68]) + aparece('bajo-el-hombro', [0, 66], [0, 75]) +
      '</defs>' +
      // El suelo: una sombra ancha y muy suave.
      '<ellipse class="gato-error__sombra" cx="70" cy="103.4" rx="40" ry="2.6" opacity=".7" ' + difuminado(3) + '/>' +
      // 1. La cola, detrás de todo: una banda de sombra ancha por dentro y una oclusión chica donde nace.
      '<g class="gato-error__arriba"><g class="gato-error__cola"><path d="' + COLA + '" ' + relleno('base') + '/>' +
        dentro('cola', '<path d="' + COLA + '" fill="' + S + '" opacity=".08"/>' + banda('M46 55.5C38 58.5 24 59 16.5 51.5C12.5 45 11.6 35 14 24', S, 0.2, 4.5, 2.2) + mancha(37.5, 52.5, 2.4, 4, O, 0.3, 1)) +
      '</g></g>' +
      // 2. Las patas de lejos, bajo el cuerpo.
      unaPata(PATAS[0]) + unaPata(PATAS[1]) +
      // 3. El tronco: la panza gira hacia el suelo, el pecho se aleja de la luz, y la cabeza y las patas de cerca le echan su sombra.
      '<g class="gato-error__arriba">' +
        '<g class="gato-error__cuerpo"><path d="' + TRONCO + '" ' + relleno('base') + '/>' +
          dentro('tronco', '<rect x="14" y="56" width="110" height="24" fill="url(#' + P + 'panza)"/>' +
            mancha(52, 51, 10, 3, B, 0.2, 3, 2) + mancha(82, 51, 7, 3, B, 0.18, 3, -8) + banda('M105 56C105.5 63 102.5 71 95 75.5', S, 0.24, 6, 3)) +
          dentro('tronco', forma(CABEZA, S, 0.48, 3, 'transform="translate(3.5 4.5) ' + EN_LIENZO + '"') + forma(CABEZA, O, 0.3, 1.5, 'transform="translate(1.6 2.2) ' + EN_LIENZO + '"'), 'barbilla') +
          '<g class="gato-error__de-pie">' +
            dentro('tronco', forma(PATA_ATRAS, S, 0.36, 2.4, 'transform="translate(' + (PATAS[2].x + 3) + ' ' + (PATAS[2].y + 1.5) + ') rotate(' + PATAS[2].parada + ')"'), 'pliegue') +
            dentro('tronco', forma(PATA_ADELANTE, S, 0.32, 2, 'transform="translate(' + (PATAS[3].x + 3) + ' ' + (PATAS[3].y + 1.5) + ') rotate(' + PATAS[3].parada + ')"'), 'bajo-el-hombro') +
          '</g>' +
        '</g>' +
        // Echado: la mano de lejos, la cola por el piso, el muslo apoyado y la mano de cerca.
        '<g class="gato-error__echado">' +
          '<path d="' + MANO_ECHADA + '" transform="translate(5.5 -0.8)" ' + relleno('base') + '/><path d="' + MANO_ECHADA + '" transform="translate(5.5 -0.8)" fill="' + S + '" opacity=".3"/>' +
          dentro('tronco', forma(MUSLO_ECHADO, S, 0.4, 2.4, 'transform="translate(3 1.5)"')) +
          '<path d="' + COLA_ECHADA + '" ' + relleno('base') + '/>' +
          '<path d="' + MUSLO_ECHADO + '" ' + relleno('base') + '/>' + dentro('muslo-echado', mancha(48, 61, 7, 4, B, 0.16, 3, -10) + banda('M63 62C64.5 68 60.5 75 52 76', S, 0.3, 5, 2.4)) +
          '<path d="' + MANO_ECHADA + '" ' + relleno('base') + '/>' + dedos([101.4, 103.6], 74.2) +
        '</g>' +
      '</g>' +
      // 4. Las patas de cerca.
      unaPata(PATAS[2]) + unaPata(PATAS[3]) +
      // 5. La cabeza, adelantada al pecho, con los ojos de los íconos. Recibe la misma luz que el cuerpo.
      '<g class="gato-error__arriba"><g class="gato-error__cabeza"><g transform="' + EN_LIENZO + '">' +
        '<path class="gato-error__cara" d="' + CABEZA + '" ' + relleno('base-cabeza') + '/>' +
        dentro('cabeza', luzDeLaCara) +
        ojos + '<g class="gato-error__parpados">' + parpados + '</g>' +
      '</g></g></g>' +
    '</svg>';
  }

  var DIBUJO =
    '<div class="gato-error" aria-hidden="true">' +
      '<svg class="gato-error__hilo" preserveAspectRatio="none" focusable="false"><path d=""/></svg>' +
      '<div class="gato-error__ovillo">' +
        '<svg viewBox="-20 -20 40 40" width="48" height="48" focusable="false">' +
          '<circle class="gato-error__bola" r="16"/>' +
          '<g class="gato-error__vueltas">' +
            '<path d="M-13 -6C-4 -12 6 -12 13 -4"/><path d="M-15 2C-5 -5 7 -5 15 4"/>' +
            '<path d="M-12 9C-3 4 6 4 12 11"/><path d="M-4 -15C2 -6 2 6 -3 15"/>' +
          '</g>' +
        '</svg>' +
      '</div>' +
      '<div class="gato-error__gato">' +
        '<div class="gato-error__giro">' + dibujarGato() + '</div>' +
        '<div class="gato-error__zzz"><span>z</span><span>z</span><span>Z</span></div>' +
      '</div>' +
      '<div class="gato-error__bicho">' +
        '<svg viewBox="-12 -10 24 20" width="40" height="34" focusable="false">' +
          '<ellipse class="gato-error__ala" cx="-3" cy="-5" rx="5" ry="3.4"/>' +
          '<ellipse class="gato-error__ala" cx="3" cy="-5" rx="5" ry="3.4"/>' +
          '<ellipse class="gato-error__bicho-cuerpo" cx="0" cy="1" rx="5.5" ry="4.2"/>' +
          '<circle class="gato-error__luz" cx="-4" cy="2" r="3"/>' +
        '</svg>' +
      '</div>' +
      '<div class="gato-error__piso"></div>' +
    '</div>';

  var CICLO = 36;
  // Saltos: [desde, hasta, altura en px]. Los cuatro cortos de 11 a 12.6 s son las vueltas.
  var SALTOS = [[4.4, 5.2, 30], [7.4, 7.95, 14], [10.0, 10.8, 10], [11.1, 11.45, 7], [11.5, 11.85, 7], [11.9, 12.25, 7], [12.3, 12.65, 7]];
  // El momento que se dibuja quieto con «reducir movimiento»: el gato dormido junto al ovillo.
  var QUIETO = 18;

  function lim(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function tramo(t, a, b) { return lim((t - a) / (b - a), 0, 1); }
  function mezcla(a, b, k) { return a + (b - a) * k; }
  function suave(k) { return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function frena(k) { return 1 - Math.pow(1 - k, 3); }
  function arranca(k) { return k * k * k; }
  function entre(t, a, b) { return t >= a && t < b; }

  function iniciar(esc) {
    if (!esc || esc.hasAttribute('data-anda')) return;
    esc.setAttribute('data-anda', '');
    var gato = esc.querySelector('.gato-error__gato');
    var giro = esc.querySelector('.gato-error__giro');
    var ovillo = esc.querySelector('.gato-error__ovillo');
    var bicho = esc.querySelector('.gato-error__bicho');
    var hiloSvg = esc.querySelector('.gato-error__hilo');
    var hilo = hiloSvg.querySelector('path');
    var menos = false;
    try { menos = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* sin matchMedia, se mueve */ }

    var W = 0, H = 0, cw = 0, ch = 0, piso = 0, ultimoX = null;
    function medir() {
      W = esc.clientWidth; H = esc.clientHeight;
      cw = gato.offsetWidth; ch = cw * 110 / 140;
      piso = H - 10;
      hiloSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    }
    function marcar(el, clase, si) { el.classList.toggle(clase, si); }

    function pintar(t) {
      var finOvillo = lim(W * .6, 240, W - 90);
      var finGato = finOvillo - cw * .98;
      var inicio = -cw - 30, salida = W + 40;

      // El gato: dónde está.
      var x;
      if (t < 10) x = mezcla(inicio, finGato, suave(tramo(t, 0, 10)));
      else if (t < 10.8) x = finGato + 8 * Math.sin(Math.PI * tramo(t, 10, 10.8));
      else if (t < 27.2) x = finGato;
      else if (t < 33.5) x = mezcla(finGato, salida, arranca(tramo(t, 27.2, 33)));
      else x = inicio;
      var y = 0;
      SALTOS.forEach(function (s) { if (entre(t, s[0], s[1])) y = -s[2] * Math.sin(Math.PI * tramo(t, s[0], s[1])); });
      gato.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (piso - ch * 102 / 110 + y).toFixed(1) + 'px,0)';
      // La sombra del piso no salta con él: baja, en las unidades del dibujo, lo que el gato sube.
      gato.style.setProperty('--salto', (-y * 140 / Math.max(1, cw)).toFixed(1) + 'px');

      // El gato: qué hace.
      giro.style.setProperty('--dir', (entre(t, 11.25, 11.65) || entre(t, 12.05, 12.45)) ? -1 : 1);
      marcar(gato, 'gato-error__gato--anda', t < 10.8 || entre(t, 11.1, 12.7) || entre(t, 26.8, 28));
      marcar(gato, 'gato-error__gato--corre', entre(t, 28, 33.5));
      marcar(gato, 'gato-error__gato--echado', entre(t, 13.2, 26.4));
      marcar(gato, 'gato-error__gato--duerme', entre(t, 14.2, 25.6));
      marcar(gato, 'gato-error__gato--parpadea', entre(t, 3, 3.14) || entre(t, 8.6, 8.74) || entre(t, 25.75, 25.9) || entre(t, 26.05, 26.2));

      // El ovillo y su hilo: se achica al desenrollarse y se recoge cuando el gato se va.
      var bx;
      if (t < 9.6) bx = mezcla(-40, finOvillo, frena(tramo(t, .4, 9.6)));
      else if (t < 10.3) bx = finOvillo;
      else bx = finOvillo + 14 * frena(tramo(t, 10.3, 11));
      var rodado = bx + 40;
      var tam = mezcla(1, .82, lim(rodado / Math.max(1, finOvillo + 54), 0, 1));
      var desvanece = t > 33.5 ? 0 : 1 - tramo(t, 29.5, 32.5);
      ovillo.style.transform = 'translate3d(' + bx.toFixed(1) + 'px,' + (piso - 48 * tam - 1).toFixed(1) + 'px,0) rotate(' + (rodado / 22 * 57.3).toFixed(1) + 'deg) scale(' + tam.toFixed(3) + ')';
      ovillo.style.opacity = desvanece;
      var puntos = [], fin = bx + 12;
      for (var hx = -20; hx < fin; hx += 10) puntos.push(hx.toFixed(0) + ' ' + (piso - 2 + Math.sin(hx / 37) * 2.2 + Math.sin(hx / 11) * .8).toFixed(1));
      puntos.push(fin.toFixed(0) + ' ' + (piso - 6).toFixed(1));
      hilo.setAttribute('d', 'M' + puntos.join(' L'));
      hiloSvg.style.opacity = desvanece;

      // La luciérnaga: llega, da vueltas sobre la cabeza del gato y se va por la derecha.
      var cx = finGato + cw * .79, cy = piso - ch - 30, vx, vy;
      if (t < 23.5) { var k = frena(tramo(t, 21.5, 23.5)); vx = mezcla(W + 30, cx + 46, k); vy = mezcla(piso - ch - 110, cy, k) + Math.sin(t * 6) * 8; }
      else if (t < 27.2) { var a = (t - 23.5) * 2.4; vx = cx + Math.cos(a) * 46; vy = cy + Math.sin(a) * 16 + Math.sin(a * 3) * 4; }
      else { var s = arranca(tramo(t, 27.2, 32.5)); vx = mezcla(cx + Math.cos(3.7 * 2.4) * 46, W + 60, s); vy = cy - 20 * s + Math.sin(t * 5) * 14; }
      var mira = ultimoX !== null && vx < ultimoX ? -1 : 1;
      ultimoX = vx;
      bicho.style.transform = 'translate3d(' + vx.toFixed(1) + 'px,' + vy.toFixed(1) + 'px,0) scaleX(' + mira + ')';
      marcar(bicho, 'gato-error__bicho--ve', entre(t, 21.5, 33));
    }

    var reloj = menos ? QUIETO : 1.2, visible = true, antes = null, corre = false;
    var tamano = 'ResizeObserver' in window ? new ResizeObserver(function () { medir(); pintar(reloj % CICLO); }) : null;
    var vista = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { visible = es[0].isIntersecting; seguir(); }, { threshold: .05 }) : null;
    function soltar() { if (tamano) tamano.disconnect(); if (vista) vista.disconnect(); document.removeEventListener('visibilitychange', seguir); }
    // Fuera de la vista o con la pestaña oculta, la escena no pide cuadros y sus movimientos quedan en pausa.
    // Vuelve a andar sola cuando se ve otra vez.
    function seguir() {
      if (!esc.isConnected) { soltar(); return; } // la persona se fue a otra pantalla
      if (corre || menos || !visible || document.hidden) return;
      corre = true;
      antes = null;
      esc.classList.remove('gato-error--en-pausa');
      requestAnimationFrame(cuadro);
    }

    medir();
    pintar(reloj);
    if (tamano) tamano.observe(esc);
    if (menos) return;
    function cuadro(ahora) {
      if (!esc.isConnected) { corre = false; soltar(); return; } // la persona se fue a otra pantalla
      if (!visible || document.hidden) { corre = false; esc.classList.add('gato-error--en-pausa'); return; }
      if (antes !== null) reloj += Math.min(.05, (ahora - antes) / 1000);
      antes = ahora;
      pintar(reloj % CICLO);
      requestAnimationFrame(cuadro);
    }
    document.addEventListener('visibilitychange', seguir);
    if (vista) vista.observe(esc);
    seguir();
  }

  window.TalentoGatoError = { dibujo: DIBUJO, iniciar: iniciar, paleta: PALETA };
})();
