/* Coddvisor, maqueta madre amigable: lo que cambia del aspecto.
   Las pantallas, los datos y las reglas son los de prototipos/erp/ (la maqueta madre), que se
   cargan de ahí: lo que cambie allá (las vistas del menú, los planes, una pantalla nueva) sale
   igual aquí. Este archivo se carga después de ../erp/nucleo.js y no cambia ningún dato ni
   ninguna regla. Pone lo amigable de la maqueta del Básico sin RUC (prototipos/basico-amigable/):
   - el color de cada sección del menú, como acento, y los íconos de dos tonos;
   - la ilustración de la sección junto al título y en las pantallas vacías (ilustraciones.js);
   - la persona del equipo que guía cada sección y su nota, armada con la ayuda de cada pantalla
     (D.ayudaPantallas), que se cierra con «Entendido» y vuelve con «Cómo se usa»;
   - los primeros pasos en Inicio, que cuentan solo lo que la persona hace (G1 y G5 de fase-0.md);
   - sonidos cortos y suaves, que se silencian desde la franja de arriba;
   - los cuatro diseños (Claro, Hielo, Cálido y Sección suave) y la entrada suave de cada pantalla.
   (Propuesta del 11-dic-2026, a pedido de la persona.) */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;

  /* ---------- Cada sección: su color, su ilustración y quién la guía ----------
     La sección es el grupo del menú completo (C.NAV) al que pertenece la pantalla, así las
     tres vistas del menú se ven iguales. Son datos de esta maqueta. */
  var SECCIONES = {
    inicio: { color: 'ambar', ilustra: '#inicio', guia: 'felipe' },
    ventas: { color: 'ambar', ilustra: '#vender', guia: 'felipe' },
    compras: { color: 'rojo', ilustra: '#gastos', guia: 'diego' },
    productos: { color: 'celeste', ilustra: '#productos', guia: 'fernanda' },
    inventario: { color: 'celeste', ilustra: '#inventario', guia: 'fernanda' },
    canales: { color: 'verde', ilustra: '#canales', guia: 'felipe' },
    clientes: { color: 'azul', ilustra: '#clientes', guia: 'felipe' },
    dinero: { color: 'verde', ilustra: '#caja', guia: 'diego' },
    reportes: { color: 'amarillo', ilustra: '#reportes', guia: 'daniel' },
    personal: { color: 'azul', ilustra: '#personal', guia: 'daniel' },
    control: { color: 'cobalto', ilustra: '#control', guia: 'fernanda' },
    ajustes: { color: 'cobalto', ilustra: '#ajustes', guia: 'fernanda' }
  };
  // Las pantallas que no están en un grupo del menú, por el comienzo de su ruta
  var SUELTAS = [['inicio', 'inicio'], ['ajustes', 'ajustes'], ['ayuda', 'ajustes'], ['novedades', 'ajustes'], ['seguridad', 'ajustes'],
    ['consultas', 'personal'], ['soporte', 'ajustes'], ['producto', 'productos'], ['importar', 'productos'], ['proveedor', 'clientes'],
    ['cliente', 'clientes'], ['venta', 'ventas'], ['compra', 'compras'], ['cobros', 'dinero'], ['reportes', 'reportes']];

  function filaYGrupo(h) {
    var r = null;
    C.NAV.forEach(function (x) {
      (x.sub || [x]).forEach(function (y) {
        if (r) return;
        if (y.h === h || (y.de && h.indexOf(y.de) === 0)) r = { fila: y, grupo: x.sub ? x.g : y.h };
      });
    });
    return r;
  }
  // La sección de una ruta: la de su grupo del menú, o la de su comienzo
  function seccionDe(h) {
    var fg = filaYGrupo(h);
    if (fg && SECCIONES[fg.grupo]) return fg.grupo;
    var s = SUELTAS.find(function (x) { return h === x[0] || h.indexOf(x[0] + '-') === 0; });
    return s ? s[1] : 'ajustes';
  }

  /* ---------- Íconos de dos tonos ----------
     El mismo juego de línea, con un relleno suave del mismo color en la forma principal (la clase
     «t»). Solo los del menú y las alertas; el resto queda como en la maqueta madre. */
  Object.assign(window.ICONOS, {
    house: '<path class="t" d="M4 10.5L12 4l8 6.5V20H4z"/><path d="M3 11l9-7.5L21 11"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-5.5h4V20"/>',
    store: '<path class="t" d="M4 10h16v10H4z"/><path d="M3 9.5L4.5 4h15L21 9.5"/><path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/>',
    'shopping-bag': '<path class="t" d="M4.5 7h15l-1 13a1.5 1.5 0 0 1-1.5 1.4H7a1.5 1.5 0 0 1-1.5-1.4z"/><path d="M4.5 7h15l-1 13a1.5 1.5 0 0 1-1.5 1.4H7a1.5 1.5 0 0 1-1.5-1.4z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
    package: '<path class="t" d="M12 3l8 4.5-8 4.5-8-4.5z"/><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    warehouse: '<path class="t" d="M5 11h14v9H5z"/><path d="M3 9l9-5 9 5v11H3z"/><path d="M7 20v-9h10v9M7 14h10M7 17h10"/>',
    send: '<path class="t" d="M21 3L3 10.5l7 3 3 7z"/><path d="M21 3L3 10.5l7 3 3 7z"/><path d="M10 13.5L21 3"/>',
    users: '<circle class="t" cx="9" cy="8" r="3.5"/><circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6 6 0 0 1 3 5.5"/>',
    wallet: '<rect class="t" x="3" y="7" width="18" height="13" rx="2"/><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 13.5h.01"/><path d="M5 7V5.5A1.5 1.5 0 0 1 6.5 4H17"/>',
    chart: '<rect class="t" x="4" y="13" width="4" height="7" rx="1"/><rect class="t" x="10" y="10" width="4" height="10" rx="1"/><rect class="t" x="16" y="7" width="4" height="13" rx="1"/><path d="M3 21h18"/><path d="M4 10l6-4 4 2 6-5"/>',
    user: '<circle class="t" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    'shield-check': '<path class="t" d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    settings: '<path d="M4 7h2.4M11.6 7H20M4 17h8.4M17.6 17H20"/><circle class="t" cx="9" cy="7" r="2.6"/><circle cx="9" cy="7" r="2.6"/><circle class="t" cx="15" cy="17" r="2.6"/><circle cx="15" cy="17" r="2.6"/>',
    'circle-check': '<circle class="t" cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="9.5"/><path d="M8 12.2l2.7 2.7 5.3-5.6"/>',
    info: '<circle class="t" cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.8h.01"/>'
  });
  window.ICONOS['volume-2'] = '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>';
  window.ICONOS['volume-x'] = '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M22 9l-6 6M16 9l6 6"/>';

  /* ---------- El menú: cada fila con el color de su sección ---------- */
  function pintarMenu() {
    document.querySelectorAll('#app .nav-principal > a, #app .nav-principal > .nav-grupo, #app .lateral__pie > a, #app .pestanas-celular > a').forEach(function (el) {
      var h = el.dataset.id || (el.getAttribute('href') || '').slice(1);
      if (!h) return;
      var s = SECCIONES[el.dataset.id] ? el.dataset.id : seccionDe(h);
      el.dataset.color = SECCIONES[s].color;
      var sub = el.nextElementSibling;
      if (el.classList.contains('nav-grupo') && sub && sub.classList.contains('sub')) sub.querySelectorAll('a').forEach(function (a) { a.dataset.color = SECCIONES[s].color; });
    });
    var lat = document.querySelector('#app .lateral');
    // El logo como en la web: el gato naranja y «coddvisor» en blanco, sobre cobalto (la marca pide el gato ámbar sobre fondo oscuro)
    if (lat && !lat.querySelector('.lateral__marca')) lat.insertAdjacentHTML('afterbegin', '<a class="lateral__marca" href="#inicio" aria-label="Coddvisor, Inicio"><img src="' + C.MARCA + 'logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg" alt=""></a>');
  }

  /* ---------- Junto al título: la ilustración de la sección ----------
     En las pantallas del menú, la ilustración grande; en una ficha o un formulario, la baldosa chica
     con el ícono de su sección, para no repetir la escena en cada paso. */
  function decorarTitulo(h, s) {
    var h1 = document.querySelector('#contenido .pagina > .enc h1, #contenido .enc h1');
    if (!h1 || h1.dataset.amigable) return;
    h1.dataset.amigable = '1';
    var fg = filaYGrupo(h), delMenu = h === 'inicio' || (fg && fg.fila.h === h);
    var sec = SECCIONES[s], arte = delMenu ? window.ILUSTRACIONES.ilustracion(sec.ilustra) : '';
    var ico = fg ? fg.fila.i : null;
    h1.insertAdjacentHTML('afterbegin', arte ? '<span class="seccion-ico" data-color="' + sec.color + '">' + arte + '</span>'
      : ico ? '<span class="seccion-ico seccion-ico--chica" data-color="' + sec.color + '">' + C.ic(ico) + '</span>' : '');
    // Las pantallas vacías llevan la ilustración en grande
    document.querySelectorAll('#contenido .vacio > .vacio__ico').forEach(function (v) {
      var a = window.ILUSTRACIONES.ilustracion(sec.ilustra);
      if (a) v.outerHTML = a;
    });
  }

  /* ---------- El equipo guía cada sección ----------
     La persona de la sección (equipo.js) acompaña la nota de la pantalla y celebra cuando algo sale
     bien. La nota sale de la ayuda de la pantalla: la primera frase dice para qué sirve y las demás,
     cómo se usa. «Entendido» la guarda; «Cómo se usa», arriba a la derecha, abre la ayuda completa. */
  function guia(id) {
    return '<span class="guia">' + window.EQUIPO.persona(id) + window.EQUIPO.persona(id, { feliz: true, clase: 'persona--feliz' }) + '</span>';
  }
  function alegrar() {
    document.querySelectorAll('.guia').forEach(function (g) {
      g.classList.remove('guia--feliz');
      void g.getBoundingClientRect();
      g.classList.add('guia--feliz');
      setTimeout(function () { g.classList.remove('guia--feliz'); }, 1800);
    });
  }
  var LLAVE_NOTAS = 'coddvisor-erp-amigable-notas';
  function cerradas() { try { return JSON.parse(localStorage.getItem(LLAVE_NOTAS)) || {}; } catch (err) { return {}; } }
  function marcar(clave, cerrada) {
    var c = cerradas();
    if (cerrada) c[clave] = true; else delete c[clave];
    try { localStorage.setItem(LLAVE_NOTAS, JSON.stringify(c)); } catch (err) { /* sin almacén: solo por esta vez */ }
  }
  function ponerNota(h, s) {
    var A = C.ayudaDe(h), enc = document.querySelector('#contenido .enc');
    if (!A || !enc || document.querySelector('#contenido .nota')) return;
    var fg = filaYGrupo(h);
    // La nota va en las pantallas del menú y en Inicio; en las fichas queda «Cómo se usa»
    if (h !== 'inicio' && !(fg && fg.fila.h === h)) return;
    var clave = h, frases = (A.frases || []).filter(Boolean);
    if (cerradas()[clave] || !frases.length) return;
    var quien = window.EQUIPO.PERSONAS[SECCIONES[s].guia].nombre;
    enc.insertAdjacentHTML('afterend',
      '<aside class="nota" role="note" aria-label="Para qué sirve esta pantalla">' +
        '<span class="nota__gato" title="' + e(quien) + ' le explica esta pantalla">' + guia(SECCIONES[s].guia) + '</span>' +
        '<div class="nota__cuerpo"><strong>' + e(frases[0]) + '</strong>' +
          '<div class="nota__pie">' +
            (frases.length > 1 ? '<details class="nota__pasos"><summary>Cómo se usa</summary><ol>' + frases.slice(1).map(function (f) { return '<li>' + e(f) + '</li>'; }).join('') + '</ol></details>' : '') +
            (A.video ? '<button type="button" class="enlace nota__video" data-accion="ayuda-pantalla" data-ruta="' + e(h) + '">Ver el video</button>' : '') +
            '<button class="nota__cerrar" data-nota-cerrar>Entendido</button>' +
          '</div></div></aside>');
    var el = document.querySelector('#contenido .nota');
    el.querySelector('[data-nota-cerrar]').onclick = function () {
      marcar(clave, true); sonar('toque');
      el.classList.add('nota--sale');
      setTimeout(function () { el.remove(); }, 120);
    };
  }
  // «Cómo se usa» vuelve a mostrar la nota que se cerró, además de abrir la ayuda completa
  var ayudaPantalla = C.ayudaPantalla;
  C.ayudaPantalla = function (h) { marcar(h == null || h === '' ? C.actual() : h, false); return ayudaPantalla.apply(this, arguments); };

  /* ---------- Primeros pasos, en Inicio (G1 y G5 de fase-0.md) ----------
     Cinco pasos para aprender lo esencial. Cuentan solo lo que la persona hace en la maqueta, no los
     datos de ejemplo: se compara con una foto de los datos tomada la primera vez. Nunca premian la cantidad. */
  function cuenta() {
    var E = C.E;
    return { productos: E.productos.length, ventas: E.ventas.length, compras: E.compras.length,
      gastos: (E.dinero.mov || []).filter(function (m) { return m.tipo === 'gasto'; }).length, cierres: (E.dinero.cierres || []).length };
  }
  var PASOS = [
    { id: 'productos', t: 'Agregue un producto que vende', boton: 'Agregar', ruta: 'producto-nuevo', guia: 'fernanda' },
    { id: 'ventas', t: 'Haga su primera venta', boton: 'Vender', ruta: 'venta-nueva', guia: 'felipe' },
    { id: 'compras', t: 'Registre la mercadería que compró', boton: 'Registrar', ruta: 'compra-nueva', guia: 'diego' },
    { id: 'gastos', t: 'Anote un gasto de su negocio', boton: 'Anotar', ruta: 'gastos', guia: 'diego' },
    { id: 'cierres', t: 'Cierre una caja y vea si cuadra', boton: 'Ir a la caja', ruta: 'cobros-dinero', guia: 'diego' }
  ];
  var LLAVE_PASOS = 'coddvisor-erp-amigable-pasos';
  function leerPasos() { try { return JSON.parse(localStorage.getItem(LLAVE_PASOS)) || null; } catch (err) { return null; } }
  function guardarPasos(x) { try { localStorage.setItem(LLAVE_PASOS, JSON.stringify(x)); } catch (err) { /* sin almacén */ } }
  function estadoPasos() {
    var x = leerPasos();
    if (!x) { x = { foto: cuenta(), hechos: {}, oculto: false }; guardarPasos(x); }
    var hoy = cuenta(), nuevos = [];
    PASOS.forEach(function (p) { if (!x.hechos[p.id] && hoy[p.id] > x.foto[p.id]) { x.hechos[p.id] = true; nuevos.push(p); } });
    if (nuevos.length) guardarPasos(x);
    return { x: x, nuevos: nuevos };
  }
  function ponerPasos(h) {
    if (h !== 'inicio' || document.querySelector('#contenido .am-pasos')) return;
    var st = estadoPasos().x, hechos = PASOS.filter(function (p) { return st.hechos[p.id]; }).length;
    if (st.oculto || hechos === PASOS.length) return;
    var sigue = PASOS.find(function (p) { return !st.hechos[p.id]; });
    var html = '<section class="am-pasos" aria-labelledby="pasos-t"><div class="am-pasos__cabeza"><div><h2 id="pasos-t">Primeros pasos</h2>' +
      '<p>Lo esencial para llevar su negocio aquí. ' + hechos + ' de ' + PASOS.length + ' listos.</p></div>' +
      '<button class="btn-ico" data-pasos-ocultar aria-label="Ocultar los primeros pasos" title="Ocultar">' + C.ic('x') + '</button></div>' +
      '<div class="am-pasos__barra" aria-hidden="true">' + PASOS.map(function (p) { return '<span class="' + (st.hechos[p.id] ? 'hecho' : '') + '"></span>'; }).join('') + '</div>' +
      '<ol class="am-pasos__lista">' + PASOS.map(function (p, i) {
        var hecho = st.hechos[p.id];
        return '<li class="' + (hecho ? 'hecho' : p === sigue ? 'sigue' : '') + '"><span class="am-pasos__marca">' + (hecho ? '✓' : i + 1) + '</span>' +
          (p === sigue ? '<span class="am-pasos__gato">' + guia(p.guia) + '</span>' : '') +
          '<span class="am-pasos__texto">' + e(p.t) + '</span>' +
          (hecho ? '' : '<a class="btn ' + (p === sigue ? 'btn-2' : 'btn-3') + '" href="#' + p.ruta + '">' + e(p.boton) + '</a>') + '</li>';
      }).join('') + '</ol></section>';
    var ancla = document.querySelector('#contenido .nota') || document.querySelector('#contenido .enc');
    if (!ancla) return;
    ancla.insertAdjacentHTML('afterend', html);
    document.querySelector('[data-pasos-ocultar]').onclick = function () {
      var x = leerPasos(); x.oculto = true; guardarPasos(x);
      var p = document.querySelector('#contenido .am-pasos'); if (p) p.remove();
      C.aviso('Listo. Los primeros pasos ya no salen en Inicio.', { icono: 'check' });
    };
  }
  // Un paso que se cumple se celebra con texto, un sonido y la persona feliz, una sola vez (G4)
  function revisarPasos() {
    var r = estadoPasos();
    if (!r.nuevos.length) return;
    var todos = PASOS.every(function (p) { return r.x.hechos[p.id]; });
    setTimeout(function () {
      aviso(todos ? 'Terminó sus primeros pasos. Ya conoce lo esencial de su negocio aquí.' : 'Un paso menos: «' + r.nuevos[0].t + '».', { icono: 'circle-check' });
      sonar('exito');
    }, 900);
  }

  /* ---------- Los sonidos: cortos, suaves y nunca la única señal ----------
     Se generan en el navegador (sin archivos), solo después de un toque de la persona, y se apagan
     con el botón de la franja de arriba. */
  var LLAVE_SONIDO = 'coddvisor-erp-amigable-sonido', conSonido = true, audio = null;
  try { conSonido = localStorage.getItem(LLAVE_SONIDO) !== 'no'; } catch (err) { /* sin almacén */ }
  function tono(f, inicio, dur, vol, forma) {
    var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + inicio;
    o.type = forma || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  var SONIDOS = {
    exito: function () { tono(784, 0, 0.16, 0.07); tono(1046.5, 0.09, 0.22, 0.07); },
    anotado: function () { tono(660, 0, 0.1, 0.05); },
    falta: function () { tono(330, 0, 0.12, 0.05, 'triangle'); tono(262, 0.1, 0.16, 0.05, 'triangle'); },
    toque: function () { tono(1400, 0, 0.03, 0.015); }
  };
  function sonar(cual) {
    if (!conSonido) return;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      SONIDOS[cual]();
    } catch (err) { /* el navegador no deja sonar: sigue en silencio */ }
  }
  // Lo que sale bien de verdad se celebra con texto (lo pone la maqueta madre), un sonido y la persona feliz
  var FIESTA = /cuadr|primeros pasos|Un paso menos|venta (lista|cobrada|hecha)|Listo/i;
  var aviso = C.aviso;
  C.aviso = function (texto) {
    var r = aviso.apply(this, arguments);
    if (FIESTA.test(String(texto))) { sonar('exito'); setTimeout(alegrar, 140); } else sonar('anotado');
    return r;
  };

  /* ---------- Cada pantalla, al dibujarse ---------- */
  var pantalla = C.pantalla;
  C.pantalla = function () {
    var r = pantalla.apply(this, arguments), h = C.actual(), s = seccionDe(h);
    document.documentElement.dataset.seccion = SECCIONES[s].color;
    document.documentElement.style.setProperty('--t-fondo', 'var(--' + SECCIONES[s].color + '-fondo)');
    document.documentElement.style.setProperty('--t-tinta', 'var(--' + SECCIONES[s].color + '-tinta)');
    pintarMenu();
    decorarTitulo(h, s);
    ponerNota(h, s);
    ponerPasos(h);
    return r;
  };

  /* ---------- Los diseños de la maqueta amigable ----------
     Las cuatro variantes limpias de la maqueta amigable del Básico, con la misma llave de diseño. */
  var DISENOS = [['oa', 'Claro'], ['oh', 'Hielo'], ['oc', 'Cálido'], ['os', 'Sección suave']];
  var LLAVE_DISENO = 'coddvisor-erp-amigable-diseno';
  function elegirDiseno(n) {
    if (!DISENOS.some(function (d) { return d[0] === n; })) n = 'oa';
    document.documentElement.dataset.propuesta = n;
    try { localStorage.setItem(LLAVE_DISENO, n); } catch (err) { /* sin almacén */ }
    return n;
  }
  function franja() {
    var acciones = document.querySelector('.prueba__acciones'), n = 'oa';
    try { n = localStorage.getItem(LLAVE_DISENO) || 'oa'; } catch (err) { /* sin almacén */ }
    n = elegirDiseno(n);
    var l = document.createElement('label');
    l.className = 'prueba__diseno';
    l.innerHTML = '<span>Diseño</span><select>' + DISENOS.map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === n ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</select>';
    l.querySelector('select').onchange = function (ev) { elegirDiseno(ev.target.value); sonar('toque'); };
    acciones.insertBefore(l, acciones.firstChild);
    var b = document.createElement('button');
    b.className = 'btn-ico';
    var pintar = function () {
      b.innerHTML = C.ic(conSonido ? 'volume-2' : 'volume-x');
      b.setAttribute('aria-label', conSonido ? 'Silenciar los sonidos' : 'Prender los sonidos');
      b.title = b.getAttribute('aria-label');
    };
    b.onclick = function () {
      conSonido = !conSonido;
      try { localStorage.setItem(LLAVE_SONIDO, conSonido ? 'si' : 'no'); } catch (err) { /* sin almacén */ }
      pintar(); sonar('anotado');
    };
    pintar();
    acciones.insertBefore(b, acciones.querySelector('[data-accion="tema"]'));
    var marca = document.querySelector('.prueba__marca');
    if (marca) marca.lastChild.textContent = 'Maqueta madre amigable';
  }

  var arrancar = C.arrancar;
  C.arrancar = function () {
    franja();
    arrancar.apply(this, arguments);
    // Los pasos se revisan después de cada cambio guardado
    var guardar = C.guardar;
    C.guardar = function () { var r = guardar.apply(this, arguments); revisarPasos(); return r; };
    // Elegir una opción: un clic casi imperceptible
    document.addEventListener('click', function (ev) {
      if (ev.target.closest('[role="radio"], [role="tab"], .opcion, .chip')) sonar('toque');
    });
    // La pantalla entra suave solo al cambiar de pantalla, no cada vez que cambia un dato
    var entrar = function () {
      var c = document.querySelector('#contenido');
      if (!c) return;
      c.removeAttribute('data-entrada'); void c.offsetWidth; c.setAttribute('data-entrada', '');
      setTimeout(function () { var c2 = document.querySelector('#contenido'); if (c2) c2.removeAttribute('data-entrada'); }, 450);
    };
    window.addEventListener('hashchange', function () { setTimeout(entrar, 0); });
    entrar();
  };
})();
