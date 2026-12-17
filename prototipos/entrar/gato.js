/* La entrada de la oficina: la escena del gato.
   Es la cabeza del gato solo del logo (C29 de la brújula), con los ojos de los íconos de las apps (el
   disco azul oscuro y su punto blanco) y con volumen: un degradado ámbar con brillo. Las piezas que
   la hacen vivir son los puntos blancos, que se corren hacia lo que mira, los párpados y dos líneas
   (ojos cerrados y ojos contentos). Su dibujo quieto es gato-quieto.svg. Hasta el 17-dic-2026
   llevaba la cabeza anterior, de orejas en punta, y pupilas ámbar (propuesta-icono/gato.svg, que
   queda como registro).

   Qué hace, y para qué (el porqué de cada movimiento está en LEEME.md):
   - flota muy despacio sobre la tarjeta, como algo que está despierto;
   - mira el campo que tiene el foco, y mientras escribe el correo sigue el texto: el punto blanco de
     cada ojo se corre hacia allí, y vuelve a su lugar del ícono cuando no hay nada que mirar;
   - en la computadora, si ningún campo tiene el foco, mira el puntero;
   - parpadea cada 4 a 7 segundos, a veces dos veces;
   - cierra los ojos mientras escribe la clave oculta, y espía con un ojo si la muestra;
   - inclina la cabeza ante un error y la endereza cuando vuelve a escribir;
   - pone ojos contentos al entrar.

   Lo que nunca hace:
   - demorar el formulario: carga después (defer) y, si no llega, queda su dibujo quieto;
   - moverse sin que se vea: fuera de la vista o con la pestaña oculta no parpadea ni sigue nada;
   - moverse con «reducir movimiento»: queda quieto y sus ánimos cambian de forma, de una vez;
   - pedir cuadros sin parar: solo pide uno cuando el puntero se mueve.

   Lo que escucha de entrar.js: el evento «entrar:animo» con { animo: 'duda' | 'contento' | 'normal' }
   y «entrar:menos-movimiento». Si este archivo no está, entrar.js sigue igual.
   Para las pruebas: window.EntrarGato.estado(), y window.ENTRAR_GATO_RITMO (1 de fábrica) acorta
   la espera entre parpadeos. */
(function () {
  'use strict';

  var escena = document.getElementById('escena');
  if (!escena) return;

  // La cabeza del gato solo de la marca, tal como la dibuja marca/logo/coddvisor-isotipo.svg. MARCO es
  // su lienzo de 64 y LUGAR, dónde va la cabeza en él (SOLA, en marca/taller/logo/fuente.mjs). Dentro,
  // todo se mide en el lienzo de 100 del ícono de la app, de donde sale la cabeza
  // (marca/taller/icono-app/fuente.mjs): el contorno (CABEZA), el centro de cada ojo (OJOS), su radio
  // (OJO), y su punto blanco: dónde va (PUNTOS) y su radio (PUNTO). Ninguno se inventa aquí: dos
  // pruebas los comparan con el logo y con el ícono de la app.
  var MARCO = 'translate(-11.52 -13.9) scale(1.36)';
  var LUGAR = 'translate(-0.286 0.044) scale(0.6457)';
  var CABEZA = 'M15 59.5V27.5C15 20.5 21 18 26 22.2L39.5 33.7C42 35.8 43.5 36.3 46.5 36.3H53.5C56.5 36.3 58 35.8 60.5 33.7' +
    'L74 22.2C79 18 85 20.5 85 27.5V59.5C85 75 74 84.5 60 84.5H40C26 84.5 15 75 15 59.5Z';
  var CAJA = 'translate(15 19.9) scale(70 64.6)';
  var OJOS = [{ x: 36.2, y: 54 }, { x: 63.8, y: 54 }];
  var OJO = 9;
  var PUNTOS = [{ x: 39.08, y: 50.94 }, { x: 66.68, y: 50.94 }];
  var PUNTO = 2.3;
  // Lo que la escena le suma. DESCANSO: dónde queda el punto blanco desde el centro de su ojo cuando no
  // hay nada que mirar (su lugar del ícono). ALCANCE: cuánto puede alejarse de ese centro al mirar,
  // sin tocar el borde del ojo.
  var DESCANSO = { x: 2.88, y: -3.06 };
  var ALCANCE = OJO - PUNTO - 1.2;

  function linea(o, clase, curva) {
    return '<path class="gato__linea ' + clase + '" d="M' + (o.x - 7) + ' ' + (o.y + (curva > 0 ? 0 : 2.7)) + 'q7 ' + curva + ' 14 0"/>';
  }
  // El párpado es la misma cara, con su brillo: dos discos que se cierran juntos.
  function parpado(o, clase) {
    return ['cara', 'brillo'].map(function (tono) {
      return '<circle class="gato__parpado gato__parpado--' + tono + ' ' + clase + '" cx="' + o.x + '" cy="' + o.y + '" r="' + (OJO + 0.6) + '"/>';
    }).join('');
  }
  function punto(o) {
    return '<circle class="gato__punto" cx="' + o.x + '" cy="' + o.y + '" r="' + PUNTO + '"/>';
  }

  var DIBUJO =
    '<svg class="gato" viewBox="0 0 64 64" focusable="false" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="escena-cara" x1="0.15" y1="0" x2="0.85" y2="1">' +
          '<stop offset="0" class="gato__tono-1"/><stop offset="0.5" class="gato__tono-2"/><stop offset="1" class="gato__tono-3"/>' +
        '</linearGradient>' +
        '<radialGradient id="escena-brillo" cx="0.3" cy="0.22" r="0.55">' +
          '<stop offset="0" class="gato__brillo-1"/><stop offset="1" class="gato__brillo-2"/>' +
        '</radialGradient>' +
        // La cara y su brillo, medidos en el lienzo de la cabeza (su caja, de oreja a mentón): los pinta
        // cada párpado, para que cerrado no deje un disco de otro tono.
        '<linearGradient id="escena-cara-fija" href="#escena-cara" gradientUnits="userSpaceOnUse" gradientTransform="' + CAJA + '"/>' +
        '<radialGradient id="escena-brillo-fijo" href="#escena-brillo" gradientUnits="userSpaceOnUse" gradientTransform="' + CAJA + '"/>' +
        // El ojo recoge algo de luz abajo, al centro, como en los íconos.
        '<radialGradient id="escena-ojo" cx="0.5" cy="0.82" r="0.45">' +
          '<stop offset="0" class="gato__ojo-1"/><stop offset="1" class="gato__ojo-2"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<g class="gato__cuerpo">' +
        '<g transform="' + MARCO + '">' +
          '<g class="gato__cabeza">' +
            '<g transform="' + LUGAR + '">' +
              '<path class="gato__cara" d="' + CABEZA + '"/>' +
              '<path class="gato__reflejo" d="' + CABEZA + '"/>' +
              '<circle class="gato__ojo" cx="' + OJOS[0].x + '" cy="' + OJOS[0].y + '" r="' + OJO + '"/>' +
              '<circle class="gato__ojo" cx="' + OJOS[1].x + '" cy="' + OJOS[1].y + '" r="' + OJO + '"/>' +
              '<g class="gato__mirada">' + punto(PUNTOS[0]) + punto(PUNTOS[1]) + '</g>' +
              parpado(OJOS[0], 'gato__parpado--izq') + parpado(OJOS[1], 'gato__parpado--der') +
              linea(OJOS[0], 'gato__linea--cerrado gato__linea--izq', 4.8) +
              linea(OJOS[1], 'gato__linea--cerrado', 4.8) +
              linea(OJOS[0], 'gato__linea--contento', -5.4) +
              linea(OJOS[1], 'gato__linea--contento', -5.4) +
            '</g>' +
          '</g>' +
        '</g>' +
      '</g>' +
    '</svg>';

  escena.innerHTML = DIBUJO;
  var gato = escena.querySelector('.gato');
  var puntos = gato.querySelector('.gato__mirada');

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function menos() {
    return (mq && mq.matches) || document.documentElement.classList.contains('menos-movimiento');
  }

  var visible = true;
  var animo = 'normal';
  var mira = { x: 0, y: 0 };
  var parpadeos = 0;
  var cuadrosPedidos = 0;
  var temporizador = null;
  var pendiente = false;
  var puntero = null;

  function activo() { return visible && !document.hidden && !menos(); }

  function ponerQuieto() {
    gato.classList.toggle('gato--quieto', menos());
    gato.classList.toggle('gato--flota', !menos());
    if (menos()) mirarHacia(0, 0);
  }

  /** Pone la mirada: cuánto se aleja el punto blanco del centro del ojo. Con (0, 0) no mira nada, y el
      punto descansa donde lo pone el ícono. */
  function mirarHacia(x, y) {
    mira = { x: x, y: y };
    var descansa = x === 0 && y === 0;
    puntos.style.setProperty('--mira-x', (descansa ? 0 : x - DESCANSO.x).toFixed(2) + 'px');
    puntos.style.setProperty('--mira-y', (descansa ? 0 : y - DESCANSO.y).toFixed(2) + 'px');
  }

  /** Mira un punto de la pantalla: los puntos blancos van hacia él, sin salir del ojo. */
  function mirarPunto(px, py) {
    if (!activo()) return;
    var r = gato.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height * 0.52; // la altura de los ojos en el gato solo del logo
    var dx = px - cx;
    var dy = py - cy;
    var d = Math.hypot(dx, dy) || 1;
    var k = Math.min(1, d / (r.width * 1.6)) * ALCANCE;
    mirarHacia((dx / d) * k, (dy / d) * k);
  }

  /** Mira un campo; si es de texto, sigue por dónde va lo escrito. */
  function mirarCampo(campo) {
    var r = campo.getBoundingClientRect();
    var x = r.left + r.width / 2;
    if (campo.tagName === 'INPUT' && campo.type !== 'password') {
      var largo = (campo.value || '').length;
      var paso = Math.min(1, largo / 30);
      x = r.left + r.width * (0.12 + 0.76 * paso);
    }
    mirarPunto(x, r.top + r.height / 2);
  }

  function ponerAnimo(nuevo) {
    animo = nuevo;
    gato.setAttribute('data-animo', nuevo);
  }

  /** El ánimo que toca según el campo con el foco: tapa los ojos si escribe una clave oculta. */
  function animoDelFoco() {
    if (animo === 'duda' || animo === 'contento') return;
    var campo = document.activeElement;
    // Un campo que se ocultó al cambiar de paso ya no cuenta, aunque el navegador no avise.
    if (campo && campo.checkVisibility && !campo.checkVisibility()) campo = null;
    var esClave = campo && campo.getAttribute && campo.getAttribute('data-mira') === 'clave';
    var mostrar = campo && campo.hasAttribute && campo.hasAttribute('data-mostrar');
    if (mostrar) {
      var objetivo = document.getElementById(campo.getAttribute('aria-controls'));
      ponerAnimo(objetivo && objetivo.type === 'text' ? 'espia' : 'tapa');
      return;
    }
    if (esClave) {
      ponerAnimo(campo.type === 'password' ? 'tapa' : 'espia');
      return;
    }
    ponerAnimo('normal');
  }

  function alFoco() {
    animoDelFoco();
    var campo = document.activeElement;
    if (campo && campo.matches && campo.matches('input, button, a, select')) mirarCampo(campo);
  }

  // --- El parpadeo ---
  function programarParpadeo() {
    clearTimeout(temporizador);
    temporizador = null;
    if (menos()) return;
    var ritmo = Number(window.ENTRAR_GATO_RITMO) > 0 ? Number(window.ENTRAR_GATO_RITMO) : 1;
    temporizador = setTimeout(function () {
      temporizador = null;
      if (activo() && animo !== 'tapa' && animo !== 'contento') {
        parpadear();
        if (Math.random() < 0.2) setTimeout(parpadear, 260 * ritmo);
      }
      programarParpadeo();
    }, (4000 + Math.random() * 3000) * ritmo);
  }
  function parpadear() {
    if (!activo()) return;
    parpadeos++;
    gato.classList.remove('gato--parpadea');
    void gato.getBoundingClientRect(); // para que la animación vuelva a empezar
    gato.classList.add('gato--parpadea');
  }
  gato.addEventListener('animationend', function (e) {
    if (e.animationName === 'gato-parpadeo') gato.classList.remove('gato--parpadea');
    if (e.animationName === 'gato-entra') gato.classList.remove('gato--entra');
  });

  // --- El puntero: un cuadro por movimiento, y solo si se ve y ningún campo tiene el foco ---
  function cuadro() {
    pendiente = false;
    if (!puntero || !activo()) return;
    var campo = document.activeElement;
    if (campo && campo.matches && campo.matches('input')) return;
    mirarPunto(puntero.x, puntero.y);
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !activo()) return;
    puntero = { x: e.clientX, y: e.clientY };
    if (!pendiente) {
      pendiente = true;
      cuadrosPedidos++;
      requestAnimationFrame(cuadro);
    }
  }, { passive: true });

  // --- Lo que hace la persona ---
  document.addEventListener('focusin', alFoco);
  document.addEventListener('focusout', function () {
    setTimeout(function () {
      if (!document.activeElement || document.activeElement === document.body) {
        animoDelFoco();
        if (activo()) mirarHacia(0, 0);
      }
    }, 0);
  });
  document.addEventListener('input', function (e) {
    if (animo === 'duda') ponerAnimo('normal');
    if (e.target && e.target.matches && e.target.matches('input[data-mira]')) {
      animoDelFoco();
      mirarCampo(e.target);
    }
  });
  document.addEventListener('click', function (e) {
    var boton = e.target && e.target.closest && e.target.closest('[data-mostrar]');
    if (boton) setTimeout(alFoco, 0);
  });
  document.addEventListener('entrar:animo', function (e) {
    var nuevo = e.detail && e.detail.animo;
    if (nuevo === 'normal') {
      ponerAnimo('normal');
      animoDelFoco();
    } else if (nuevo) {
      ponerAnimo(nuevo);
    }
    if (nuevo === 'contento' && activo()) mirarHacia(0, 0);
  });

  // --- Ver o no ver la escena ---
  function alCambiarMovimiento() {
    ponerQuieto();
    programarParpadeo();
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', alCambiarMovimiento);
  document.addEventListener('entrar:menos-movimiento', alCambiarMovimiento);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) mirarHacia(mira.x, mira.y);
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      visible = entradas[0].isIntersecting;
    }, { threshold: 0.05 }).observe(escena);
  }

  // --- Arranque ---
  // entrar.js corre antes que este archivo: si la página abrió en «Ya entró», el gato llega contento.
  ponerAnimo(document.body.getAttribute('data-paso') === 'listo' ? 'contento' : 'normal');
  ponerQuieto();
  if (!menos()) gato.classList.add('gato--entra', 'gato--flota');
  programarParpadeo();
  if (document.activeElement && document.activeElement !== document.body) alFoco();

  window.EntrarGato = {
    estado: function () {
      return {
        animo: animo,
        mira: { x: Number(mira.x.toFixed(2)), y: Number(mira.y.toFixed(2)) },
        parpadeos: parpadeos,
        cuadrosPedidos: cuadrosPedidos,
        visible: visible,
        quieto: gato.classList.contains('gato--quieto'),
        esperandoParpadeo: temporizador !== null,
      };
    },
  };
})();
