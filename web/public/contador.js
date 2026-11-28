/* Contador de puerta del sitio. Sin librerías.
   Al abrir una página, suma una visita en la base (Supabase, función sitio_anotar_visita).
   Qué manda: la página, el dominio del que llegó (solo el nombre, como google.com), la campaña del
   enlace (?utm_campaign=...), si es celular, tableta o computadora, y si llegó de fuera del sitio.
   Qué NO manda: nada de la persona. No usa cookies ni guarda nada en el navegador.
   No cuenta: robots, recargas de la página, el panel del equipo, ni el sitio abierto fuera de su
   dirección oficial (la computadora de quien programa o una versión de prueba).
   Si la base no responde, no pasa nada: la página ya se mostró.

   Además, señales de cómo se usa cada página (función sitio_anotar_senal), que la base suma por día:
   - si llegó al final de una guía (lo marcado con data-fin-lectura) y con cuántos segundos a la vista;
   - cuánto tiempo estuvo la página a la vista mientras la persona la usaba;
   - si tocó un enlace a WhatsApp, y si escribió algo en la calculadora (data-calculadora), sin
     mandar lo que escribió;
   - cuánto tardó en verse lo principal de la página;
   - y, en la página de error, la dirección que no existe (en vez de contarla como visita).
   Los mínimos y los tramos los decide la base (tabla sitio.senales): aquí solo se mide. */
(function (raiz) {
  'use strict';
  var ROBOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|embedly|lighthouse|headless|python|curl|wget|httpclient|okhttp|axios|node-fetch|go-http|java\/|monitor|uptime|scan/i;
  var RUTAS_SIN_CONTAR = ['/equipo/', '/api/'];
  // Sin tocar, mover ni desplazar la página por este tiempo, ya no cuenta como usarla.
  var QUIETO_MS = 30000;
  var WHATSAPP = /^(?:https?:\/\/)?(?:wa\.me|(?:api|chat|web)\.whatsapp\.com)(?:[/?#]|$)|^whatsapp:/i;

  function dispositivo(ua, movil) {
    if (/iPad|Tablet|PlayBook|Silk|Kindle/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tableta';
    if (movil === true || /Mobi|iPhone|iPod|Android|Windows Phone/i.test(ua)) return 'celular';
    return 'computadora';
  }

  // Solo el dominio, sin «www.»: «https://www.google.com.pe/search?q=...» → «google.com.pe».
  function dominioDe(direccion) {
    var m = /^https?:\/\/([^/?#:]+)/i.exec(direccion || '');
    return m ? m[1].toLowerCase().replace(/^www\./, '').slice(0, 100) : '';
  }

  function campanaDe(busqueda) {
    var m = /[?&]utm_(?:campaign|source)=([^&#]*)/.exec(busqueda || '');
    if (!m) return '';
    try { return decodeURIComponent(m[1].replace(/\+/g, ' ')).slice(0, 120); } catch (e) { return ''; }
  }

  // ¿Esta apertura se mide? No en robots, el panel ni el sitio fuera de su dirección oficial.
  function seMide(e) {
    if (!e.supabase || !e.llave || !e.hostOficial || e.host !== e.hostOficial) return false;
    if (!e.ua || ROBOTS.test(e.ua) || e.automatizado) return false;
    return !RUTAS_SIN_CONTAR.some(function (p) { return e.ruta.indexOf(p) === 0; });
  }

  // Lo que se manda, o null si esta apertura no se cuenta como visita.
  function visita(e) {
    if (!seMide(e) || e.noEncontrada) return null;
    if (e.tipoNavegacion === 'reload') return null;
    var hostReferente = dominioDe(e.referente);
    var interno = hostReferente !== '' && hostReferente === e.host.replace(/^www\./, '');
    // Volver con «atrás» a una página del sitio no es una entrada nueva.
    var entrada = !interno && e.tipoNavegacion !== 'back_forward';
    return {
      p_ruta: e.ruta,
      p_dominio: entrada ? hostReferente : '',
      p_campana: entrada ? campanaDe(e.busqueda) : '',
      p_dispositivo: dispositivo(e.ua, e.movil),
      p_entrada: entrada,
    };
  }

  function esWhatsApp(href) { return WHATSAPP.test(href || ''); }

  // Tiempo a la vista: corre mientras la página se ve y la persona se movió hace poco. Cada pausa
  // larga cuenta hasta `quieto` milisegundos, no más.
  function cronometro(quieto) {
    var total = 0;
    var ultimo = null;
    function hasta(t) { return ultimo === null ? 0 : Math.max(0, Math.min(t - ultimo, quieto)); }
    return {
      mover: function (t) { total += hasta(t); ultimo = t; },
      pausar: function (t) { total += hasta(t); ultimo = null; },
      segundos: function (t) { return Math.round((total + hasta(t)) / 1000); },
    };
  }

  raiz.CoddvisorContador = {
    visita: visita, seMide: seMide, dispositivo: dispositivo, dominioDe: dominioDe, campanaDe: campanaDe,
    esWhatsApp: esWhatsApp, cronometro: cronometro, QUIETO_MS: QUIETO_MS,
  };

  if (typeof document === 'undefined' || !document.body) return;

  function datos() {
    var b = document.body;
    var nav = null;
    try { nav = performance.getEntriesByType('navigation')[0]; } catch (err) {}
    return {
      supabase: b.getAttribute('data-supabase'),
      llave: b.getAttribute('data-supabase-llave'),
      hostOficial: b.getAttribute('data-sitio-host'),
      host: location.host,
      ruta: location.pathname,
      busqueda: location.search,
      referente: document.referrer,
      ua: navigator.userAgent || '',
      movil: navigator.userAgentData ? navigator.userAgentData.mobile : undefined,
      automatizado: navigator.webdriver === true,
      tipoNavegacion: nav ? nav.type : '',
      previa: !!(nav && nav.activationStart > 0),
      noEncontrada: b.hasAttribute('data-no-encontrada'),
    };
  }

  function llamar(e, funcion, cuerpo) {
    try {
      fetch(e.supabase + '/rest/v1/rpc/' + funcion, {
        method: 'POST',
        keepalive: true,
        headers: { apikey: e.llave, 'content-type': 'application/json' },
        body: JSON.stringify(cuerpo),
      }).catch(function () {});
    } catch (err) {}
  }

  function anotar() {
    var e = datos();
    var v = visita(e);
    if (v) llamar(e, 'sitio_anotar_visita', v);
    if (seMide(e)) senales(e);
  }

  function senales(e) {
    var equipo = dispositivo(e.ua, e.movil);
    var ya = {};
    function senal(codigo, valor, unaVez) {
      if (unaVez && ya[codigo]) return;
      ya[codigo] = true;
      llamar(e, 'sitio_anotar_senal', { p_ruta: e.ruta, p_senal: codigo, p_valor: valor == null ? null : valor, p_dispositivo: equipo });
    }
    // En la página de error solo interesa qué dirección pidieron.
    if (e.noEncontrada) { senal('no_encontrada', null, true); return; }

    var ahora = function () { return performance.now(); };
    var reloj = cronometro(QUIETO_MS);
    if (document.visibilityState === 'visible') reloj.mover(ahora());
    var mover = function () { if (document.visibilityState === 'visible') reloj.mover(ahora()); };
    ['scroll', 'pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (t) {
      addEventListener(t, mover, { passive: true, capture: true });
    });
    var ultimoMovimiento = 0;
    addEventListener('pointermove', function () {
      var t = ahora();
      if (t - ultimoMovimiento > 1000) { ultimoMovimiento = t; mover(); }
    }, { passive: true });

    // Qué tan rápido se vio lo principal. No sirve si la página se abrió por detrás o por adelantado.
    var lcp = 0;
    var vistaDesdeElInicio = document.visibilityState === 'visible' && !e.previa;
    try {
      new PerformanceObserver(function (lista) {
        var x = lista.getEntries();
        if (x.length) lcp = x[x.length - 1].startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (err) {}

    // Llegó al final de la guía. Se manda al salir, con todo el tiempo a la vista: la base descarta
    // a quien llegó al final sin leer (menos del mínimo de segundos).
    var vioElFinal = false;
    var fin = document.querySelector('[data-fin-lectura]');
    if (fin && 'IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entradas) {
        if (entradas.some(function (x) { return x.isIntersecting; })) { vioElFinal = true; obs.disconnect(); }
      });
      obs.observe(fin);
    }

    // Al dejar de verse la página: tiempo a la vista, lectura completa y velocidad, una sola vez.
    function salir() {
      reloj.pausar(ahora());
      var segundos = reloj.segundos(ahora());
      senal('tiempo_activo', segundos, true);
      if (vioElFinal) senal('lectura_completa', segundos, true);
      if (vistaDesdeElInicio && lcp > 0) senal('velocidad', Math.round(lcp), true);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') salir(); else reloj.mover(ahora());
    });
    addEventListener('pagehide', salir);

    // Tocó un enlace a WhatsApp (cada vez) o escribió en la calculadora (una vez).
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (a && esWhatsApp(a.getAttribute('href'))) senal('clic_whatsapp', null, false);
    }, true);
    var usoCalculadora = function (ev) {
      if (ev.isTrusted && ev.target && ev.target.closest && ev.target.closest('[data-calculadora]')) senal('calculo', null, true);
    };
    document.addEventListener('input', usoCalculadora, true);
    document.addEventListener('change', usoCalculadora, true);
  }

  // Si el navegador preparó la página por adelantado, se cuenta recién cuando la persona la abre.
  if (document.prerendering) document.addEventListener('prerenderingchange', anotar, { once: true });
  else anotar();
})(typeof window !== 'undefined' ? window : globalThis);
