/* Talento, una página que no existe: el gato de la marca y su ovillo.
   Es la escena de la página de error del sitio (www.coddvisor.com), con el mismo dibujo y el mismo
   recorrido, para que Coddvisor tenga un solo gato de error. La usan producción (app.js, la vista
   de una página que no existe) y la maqueta (prototipos/talento-rediseno, que carga este mismo
   archivo): un solo dibujo y un solo movimiento. Su estilo vive en la maqueta (estilo.css, «Una
   página que no existe») y llega a producción en la copia de vitrina.css.

   Un recorrido de 36 s que se repite:
     0–10 s   el ovillo rueda y deja el hilo en el piso; el gato lo persigue (con dos saltos).
     10–13 s  lo alcanza, le da un toque y da vueltas sobre sí mismo.
     13–26 s  se echa, cierra los ojos y duerme (salen las «z»).
     21–27 s  llega una luciérnaga y le da vueltas sobre la cabeza; el gato despierta y se para.
     27–33 s  la luciérnaga se va por la derecha y el gato la sigue corriendo; el hilo se recoge.
     33–36 s  pausa corta; el gato vuelve a entrar por la izquierda detrás de un ovillo nuevo.
   El reloj avanza solo mientras la escena se ve y la pestaña está abierta: fuera de la vista no
   gasta batería. Con «reducir movimiento» se dibuja una sola escena quieta: el gato dormido junto
   al ovillo. Es solo adorno: los lectores de pantalla no lo anuncian.

   Lo que ofrece: window.TalentoGatoError.dibujo, el HTML de la escena, y
   window.TalentoGatoError.iniciar(escena), que la mueve. La escena se detiene sola cuando sale de
   la página (al ir a otra pantalla), sin que nadie tenga que apagarla. */
(function () {
  'use strict';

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
        '<div class="gato-error__giro">' +
          '<svg class="gato-error__svg" viewBox="0 0 140 110" focusable="false">' +
            '<ellipse class="gato-error__sombra" cx="70" cy="106" rx="48" ry="4"/>' +
            '<g class="gato-error__arriba">' +
              '<path class="gato-error__cola" d="M30 66C12 64 4 48 12 32"/>' +
              '<path class="gato-error__cola-echada" d="M30 64C8 66 6 80 26 81H64"/>' +
            '</g>' +
            '<rect class="gato-error__pata gato-error__pata--lejos gato-error__pata--a" x="36" y="70" width="11" height="32" rx="5.5"/>' +
            '<rect class="gato-error__pata gato-error__pata--lejos gato-error__pata--b" x="88" y="70" width="11" height="32" rx="5.5"/>' +
            '<rect class="gato-error__pata gato-error__pata--cerca gato-error__pata--b" x="46" y="70" width="11" height="32" rx="5.5"/>' +
            '<rect class="gato-error__pata gato-error__pata--cerca gato-error__pata--a" x="98" y="70" width="11" height="32" rx="5.5"/>' +
            '<g class="gato-error__arriba">' +
              '<rect class="gato-error__cuerpo" x="24" y="48" width="88" height="34" rx="17"/>' +
              // La cabeza es el gato solo del logo (marca/logo/coddvisor-isotipo.svg, C29 de la brújula): la
              // misma figura plana y los mismos ojos huecos, en el mismo lugar de su lienzo de 64. Dentro
              // de ese lugar todo se mide en el lienzo de 100 de la cabeza: los párpados van sobre sus ojos.
              // Ni el trazo ni el lugar se inventan aquí: una prueba los compara con el logo.
              '<g class="gato-error__cabeza">' +
                '<g transform="translate(-0.286 0.044) scale(0.6457)">' +
                  '<path class="gato-error__cara" fill-rule="evenodd" d="M15 59.5V27.5C15 20.5 21 18 26 22.2L39.5 33.7C42 35.8 43.5 36.3 46.5 36.3H53.5C56.5 36.3 58 35.8 60.5 33.7L74 22.2C79 18 85 20.5 85 27.5V59.5C85 75 74 84.5 60 84.5H40C26 84.5 15 75 15 59.5ZM27.2 54a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM54.8 54a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z"/>' +
                  '<g class="gato-error__parpados">' +
                    '<circle cx="36.2" cy="54" r="9.6"/><circle cx="63.8" cy="54" r="9.6"/>' +
                    '<path d="M27.2 54.6q9 7.6 18 0"/><path d="M54.8 54.6q9 7.6 18 0"/>' +
                  '</g>' +
                '</g>' +
              '</g>' +
            '</g>' +
          '</svg>' +
        '</div>' +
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
      var cx = finGato + cw * .72, cy = piso - ch - 34, vx, vy;
      if (t < 23.5) { var k = frena(tramo(t, 21.5, 23.5)); vx = mezcla(W + 30, cx + 46, k); vy = mezcla(piso - ch - 110, cy, k) + Math.sin(t * 6) * 8; }
      else if (t < 27.2) { var a = (t - 23.5) * 2.4; vx = cx + Math.cos(a) * 46; vy = cy + Math.sin(a) * 16 + Math.sin(a * 3) * 4; }
      else { var s = arranca(tramo(t, 27.2, 32.5)); vx = mezcla(cx + Math.cos(3.7 * 2.4) * 46, W + 60, s); vy = cy - 20 * s + Math.sin(t * 5) * 14; }
      var mira = ultimoX !== null && vx < ultimoX ? -1 : 1;
      ultimoX = vx;
      bicho.style.transform = 'translate3d(' + vx.toFixed(1) + 'px,' + vy.toFixed(1) + 'px,0) scaleX(' + mira + ')';
      marcar(bicho, 'gato-error__bicho--ve', entre(t, 21.5, 33));
    }

    var reloj = menos ? QUIETO : 1.2, visible = true, antes = null;
    var tamano = 'ResizeObserver' in window ? new ResizeObserver(function () { medir(); pintar(reloj % CICLO); }) : null;
    var vista = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: .05 }) : null;
    function soltar() { if (tamano) tamano.disconnect(); if (vista) vista.disconnect(); }

    medir();
    pintar(reloj);
    if (tamano) tamano.observe(esc);
    if (menos) return;
    if (vista) vista.observe(esc);
    function cuadro(ahora) {
      if (!esc.isConnected) { soltar(); return; } // la persona se fue a otra pantalla
      if (antes !== null && visible && !document.hidden) reloj += Math.min(.05, (ahora - antes) / 1000);
      antes = ahora;
      pintar(reloj % CICLO);
      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  }

  window.TalentoGatoError = { dibujo: DIBUJO, iniciar: iniciar };
})();
