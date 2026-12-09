/* Un lugar, un camino y un nombre (prueba cm). Revisa la regla EX-22 de arquitectura/bases/04-experiencia.md,
   que la fundadora pidió el 8-dic-2026: en Dinero, «Cobros y pagos» y «Cajas y su dinero» abrían la misma pantalla,
   con pestañas que repetían el menú y tres nombres para un solo lugar.
   generar.py pega este archivo en el «antes» de cada escena: deja en window.CM las revisiones, y «revisar» las
   llama. Cada una devuelve { ok, n, malas }: ok es falso si algo se repite.
   - menu: por cada fila que el menú le muestra a quien mira,
     1. cambiar de pestaña nunca cambia la fila marcada: una pestaña no lleva a otra fila del menú;
     2. el título (la pestaña del navegador y el de la pantalla) dice el nombre de su fila;
     3. dos filas no llevan al mismo lugar ni se llaman igual;
     4. una fila no abre una pantalla que dice que no está en su rol: lo que no se abre no se ofrece;
     5. el «…» del encabezado no lleva a otra fila de su mismo grupo, que el menú ya muestra al lado, y si lleva
        a una fila de otro grupo la llama como ella. Lee lo que el «…» ofrece sin hacerlo: guarda la lista que
        recibe C.menu y busca en cada opción a qué pantalla va (C.ir).
   - buscador: en «Ir a», cada lugar sale una vez, con el nombre de su fila del menú, y no abre una pantalla
     que dice que no está en su rol.
   - ayuda: «Vea también» nombra cada pantalla del menú como el menú.
   - grupos: ningún grupo del menú pasa de nueve filas para quien mira (EX-25, 9-dic-2026: Productos llegó a diez
     filas, con el catálogo y también todo lo del stock). Que cada fila sea del trabajo de su grupo no lo ve esta
     prueba: lo ve el revisor, leyendo la fila con el nombre del grupo delante.
   - barra: en el celular, la barra de abajo marca dónde está usted, como el menú de la computadora (EX-26,
     9-dic-2026: Traslados pasó a Inventario y la barra se quedó sin ninguna pestaña marcada). Marca la pestaña
     que se llama como el grupo de la fila marcada; si ese grupo no tiene pestaña, o la pantalla no tiene fila
     (Ajustes, Ayuda), marca «Más». Siempre una, y solo una. */
window.CM = (function () {
  function pausa(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // Sin tildes, sin mayúsculas y sin espacios de más: «Catálogo» y «catalogo» son el mismo nombre
  function norm(t) { return (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function dice(texto, nombre) { return norm(texto).indexOf(norm(nombre)) >= 0; }
  // El saludo de Inicio no es un título de lugar: ahí manda la pestaña del navegador
  var SALUDO = /^(buenos dias|buenas tardes|buenas noches|hola)\b/;
  var SIN_ROL = /no esta en su rol|no tiene permiso para ver/;
  function marcada() { var a = document.querySelector('.nav a[aria-current="page"]'); return a ? a.getAttribute('href').slice(1) : ''; }
  function titulo() { return document.title.replace(/^Coddvisor \| /, ''); }
  function h1() { var h = document.querySelector('#contenido h1'); return h ? h.textContent : null; }
  async function abrir(h) { location.hash = h; await pausa(380); C.cerrarTodo && C.cerrarTodo(); return C.actual(); }
  function fin(malas, extra) { return Object.assign({ ok: !malas.length, n: malas.length, malas: malas.slice(0, 40) }, extra || {}); }

  // Las opciones de un «…»: se aprieta el botón con C.menu cambiado por uno que solo las guarda, y se devuelve
  function opcionesDe(b) {
    var lista = null, menu0 = C.menu;
    C.menu = function (el, items) { lista = items; };
    try { b.click(); } finally { C.menu = menu0; }
    return (lista || []).filter(function (o) { return o && typeof o === 'object' && typeof o.fn === 'function'; });
  }

  async function menu() {
    var malas = [], filas = C.filasMenu(), destinos = {}, nombres = {}, porRuta = {};
    filas.forEach(function (x) { porRuta[x.h] = x; });
    for (var i = 0; i < filas.length; i++) {
      var f = filas[i], d = await abrir(f.h), m0 = marcada();
      // 3. Dos filas, un mismo lugar o un mismo nombre
      if (destinos[d]) malas.push('«' + f.t + '» y «' + destinos[d] + '» llevan al mismo lugar (' + d + ')');
      destinos[d] = f.t;
      if (nombres[norm(f.t)]) malas.push('dos filas se llaman «' + f.t + '»');
      nombres[norm(f.t)] = true;
      // 2. El título dice el nombre de su fila
      var t = titulo(), cab = h1();
      if (!dice(t, f.t)) malas.push(f.h + ': la pestaña del navegador dice «' + t + '» y el menú «' + f.t + '»');
      if (cab !== null && !SALUDO.test(norm(cab)) && !dice(cab, f.t)) malas.push(f.h + ': el título dice «' + cab.trim() + '» y el menú «' + f.t + '»');
      // 4. Lo que no se abre no se ofrece
      var vacio = document.querySelector('#contenido .vacio h2');
      if (vacio && SIN_ROL.test(norm(vacio.textContent))) malas.push(f.h + ': el menú ofrece una pantalla que dice «' + vacio.textContent.trim() + '»');
      // 5. El «…» del encabezado no repite su grupo, y llama a cada fila como el menú
      [].forEach.call(document.querySelectorAll('#contenido .enc [aria-haspopup="menu"]'), function (b) {
        opcionesDe(b).forEach(function (o) {
          var va = String(o.fn).match(/C\.ir\('([a-z0-9-]+)'\)/), y = va && porRuta[va[1]];
          if (!y || y.h === f.h) return;
          if (y.grupo === f.grupo) malas.push(f.h + ': el «…» ofrece «' + o.t + '», que ya es la fila «' + y.t + '» de su mismo grupo');
          else if (norm(o.t) !== norm(y.t)) malas.push(f.h + ': el «…» dice «' + o.t + '» y el menú «' + y.t + '»');
        });
      });
      C.cerrarTodo && C.cerrarTodo();
      // 1. Ninguna pestaña lleva a otra fila del menú
      var tabs = [].map.call(document.querySelectorAll('#contenido .pestanas [role="tab"]'), function (b) { return b.id; });
      for (var k = 0; k < tabs.length; k++) {
        await abrir(f.h);
        var b = document.getElementById(tabs[k]);
        if (!b) continue;
        b.click(); await pausa(320);
        var m1 = marcada();
        if (m1 !== m0) malas.push(f.h + ': la pestaña «' + b.textContent.trim() + '» lleva a otra fila del menú (' + (m1 || C.actual()) + ')');
      }
    }
    return fin(malas, { filas: filas.length });
  }

  async function buscador() {
    var malas = [], porDestino = {}, filas = C.filasMenu(), nombreFila = {};
    // El lugar al que lleva cada fila, después de su redirección si la tiene
    for (var i = 0; i < filas.length; i++) nombreFila[await abrir(filas[i].h)] = filas[i].t;
    await abrir('inicio');
    C.paleta(); await pausa(250);
    var ir = [], g = '';
    [].forEach.call(document.querySelectorAll('.paleta__lista > *'), function (el) {
      if (el.classList.contains('paleta__grupo')) g = el.textContent.trim();
      else if (g === 'Ir a' && el.dataset.i != null) ir.push({ i: el.dataset.i, t: el.querySelector('span').textContent.trim() });
    });
    for (var k = 0; k < ir.length; k++) {
      await abrir('inicio');
      C.paleta(); await pausa(200);
      var b = document.querySelector('.paleta__lista [data-i="' + ir[k].i + '"]');
      if (!b) { malas.push('«Ir a» ' + ir[k].t + ': no está'); continue; }
      b.click(); await pausa(420);
      var d = C.actual(), vacio = document.querySelector('#contenido .vacio h2');
      (porDestino[d] = porDestino[d] || []).push(ir[k].t);
      if (vacio && SIN_ROL.test(norm(vacio.textContent))) malas.push('«Ir a» ' + ir[k].t + ' abre una pantalla que dice «' + vacio.textContent.trim() + '»');
      if (nombreFila[d] && !dice(ir[k].t, nombreFila[d])) malas.push('«Ir a» dice «' + ir[k].t + '» y el menú «' + nombreFila[d] + '» (' + d + ')');
    }
    Object.keys(porDestino).forEach(function (d) {
      if (porDestino[d].length > 1) malas.push('«Ir a» lleva a ' + d + ' desde ' + porDestino[d].length + ' filas: ' + porDestino[d].join(', '));
    });
    C.cerrarTodo();
    return fin(malas, { opciones: ir.length });
  }

  async function ayuda() {
    var malas = [], filas = C.filasMenu(), vistas = 0;
    for (var i = 0; i < filas.length; i++) {
      var h = filas[i].h;
      if (!C.ayudaDe || !C.ayudaDe(h)) continue;
      await abrir(h);
      C.ayudaPantalla(h); await pausa(220);
      [].forEach.call(document.querySelectorAll('.ayuda-ver a.opcion'), function (a) {
        var r = a.getAttribute('href').slice(1), n = C.nombreDe(r);
        vistas++;
        if (n && a.textContent.trim() !== n) malas.push(h + ': «Vea también» dice «' + a.textContent.trim() + '» y el menú «' + n + '»');
      });
      C.cerrarTodo(); await pausa(80);
    }
    return fin(malas, { enlaces: vistas });
  }

  // EX-25: más de nueve filas ya no se leen de un vistazo. El tope es la regla, no un dato del negocio
  var TOPE_FILAS = 9;
  function grupos() {
    var malas = [], por = {};
    C.filasMenu().forEach(function (x) { if (x.grupo) (por[x.grupo] = por[x.grupo] || []).push(x.t); });
    var cuantas = Object.keys(por).map(function (g) { return g + ' ' + por[g].length; });
    Object.keys(por).forEach(function (g) {
      if (por[g].length > TOPE_FILAS) malas.push('«' + g + '» tiene ' + por[g].length + ' filas, más de ' + TOPE_FILAS + ': ' + por[g].join(', '));
    });
    return fin(malas, { grupos: cuantas });
  }

  // EX-26: lo que la barra del celular marca en la pantalla que se ve. Devuelve la lista de lo que está mal
  function pestanas() { return [].slice.call(document.querySelectorAll('.pestanas-celular a, .pestanas-celular button')); }
  function barraAqui(r) {
    var tabs = pestanas(), marcadas = tabs.filter(function (b) { return b.hasAttribute('aria-current'); });
    var fila = marcada(), f = C.filasMenu().find(function (x) { return x.h === fila; }), grupo = f ? (f.grupo || f.t) : '';
    var suya = tabs.find(function (b) { return b.tagName === 'A' && norm(b.textContent) === norm(grupo); });
    var espera = suya ? suya.textContent.trim() : 'Más', nombres = marcadas.map(function (b) { return b.textContent.trim(); });
    if (marcadas.length !== 1) return [r + ': la barra marca ' + marcadas.length + ' pestañas' + (nombres.length ? ' (' + nombres.join(', ') + ')' : '') + ' y la pantalla es de «' + espera + '»'];
    if (nombres[0] !== espera) return [r + ': la barra marca «' + nombres[0] + '» y la pantalla es de «' + espera + '»'];
    return [];
  }
  // Cada fila del menú y, si se piden, otras pantallas: lo que se abre desde «Más» y la ficha de algo de cada grupo.
  // Una pantalla que ocupa todo, como la caja del punto de venta, no tiene la barra: no hay qué marcar, y se nombra
  async function barra(extra) {
    var malas = [], sinBarra = [], rutas = C.filasMenu().map(function (x) { return x.h; }).concat(extra || []);
    for (var i = 0; i < rutas.length; i++) {
      await abrir(rutas[i]);
      if (!pestanas().length) sinBarra.push(rutas[i]); else malas = malas.concat(barraAqui(rutas[i]));
    }
    return fin(malas, { pantallas: rutas.length, sinBarra: sinBarra });
  }

  return { menu: menu, buscador: buscador, ayuda: ayuda, grupos: grupos, barra: barra, barraAqui: barraAqui };
})();
