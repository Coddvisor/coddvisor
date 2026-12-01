/* Talento, capa «fluida» (la pareja de fluido.css): barra de lectura, cabecera con sombra al bajar,
   entrada de cada pantalla, aparición de lo que está más abajo y cifras que cuentan.
   No toca app.js: mira el contenedor #app cuando se vuelve a dibujar. Si se quita este archivo
   (y fluido.css), el prototipo funciona igual. Respeta prefers-reduced-motion. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  var app = document.getElementById('app');
  if (!app) return;
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  raiz.classList.add('fl-js');

  // ---------- Barra de lectura y sombra de la cabecera ----------
  var barra = document.createElement('div');
  barra.className = 'fl-progreso';
  barra.setAttribute('aria-hidden', 'true');
  document.body.appendChild(barra);
  var esperando = false;
  function medir() {
    esperando = false;
    var alto = raiz.scrollHeight - window.innerHeight, y = window.scrollY || window.pageYOffset;
    barra.style.setProperty('--leido', alto > 0 ? Math.min(1, y / alto).toFixed(4) : '0');
    raiz.classList.toggle('fl-abajo', y > 8);
  }
  window.addEventListener('scroll', function () { if (!esperando) { esperando = true; window.requestAnimationFrame(medir); } }, { passive: true });
  window.addEventListener('resize', medir);

  // ---------- Entrada de cada pantalla ----------
  var temporizador = null;
  function entrada() {
    if (reducido) return;
    app.setAttribute('data-entrada', '');
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { app.removeAttribute('data-entrada'); }, 1300);
  }
  window.addEventListener('hashchange', function () { entrada(); medir(); });

  // ---------- Lo que está más abajo aparece al llegar ----------
  var SELECTOR = 'main .tarjeta, main .paso-portada, main .rejilla-tarjetas > *, .portada ~ * .tarjeta, .portada ~ * .paso-portada';
  var observador = null;
  if (!reducido && 'IntersectionObserver' in window) {
    observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visto'); observador.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  }
  function preparar() {
    if (!observador) return;
    var alto = window.innerHeight, n = 0;
    Array.prototype.forEach.call(app.querySelectorAll(SELECTOR), function (el) {
      if (el.hasAttribute('data-aparece') || el.closest('dialog')) return;
      var r = el.getBoundingClientRect();
      if (r.top > alto * 0.95) {
        el.setAttribute('data-aparece', '');
        el.style.setProperty('--d', ((n++ % 3) * 0.07).toFixed(2) + 's');
        observador.observe(el);
      }
    });
  }

  // ---------- Cifras que cuentan ----------
  function contar() {
    if (reducido) return;
    Array.prototype.forEach.call(app.querySelectorAll('.cifras-portada .cifra'), function (el) {
      if (el.getAttribute('data-conto')) return;
      el.setAttribute('data-conto', '1');
      var fin = parseInt(el.textContent, 10);
      if (!isFinite(fin) || fin < 2 || String(fin) !== el.textContent.trim()) return;
      var inicio = null, duracion = 900;
      function paso(t) {
        if (inicio === null) inicio = t;
        var k = Math.min(1, (t - inicio) / duracion), suave = 1 - Math.pow(1 - k, 3);
        el.textContent = String(Math.round(fin * suave));
        if (k < 1) window.requestAnimationFrame(paso); else el.textContent = String(fin);
      }
      el.textContent = '0';
      window.requestAnimationFrame(paso);
    });
  }

  // Cada vez que app.js dibuja una pantalla nueva dentro de #app.
  var pendiente = false;
  new MutationObserver(function () {
    if (pendiente) return;
    pendiente = true;
    window.requestAnimationFrame(function () { pendiente = false; preparar(); contar(); medir(); });
  }).observe(app, { childList: true });

  // La primera pantalla ya está dibujada cuando este archivo carga.
  entrada(); preparar(); contar(); medir();
})();
