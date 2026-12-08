/* Lo que el plan no trae no aparece (prueba sp). generar.py pega este archivo en el «antes» de
   cada escena: deja en window.SP las revisiones, y «revisar» las llama con el plan de la escena.
   Cada revisión devuelve { ok, n, malas }: ok es falso si algo de otro plan se ve.
   Lo único que habla de otros planes es «Su plan» y «Cambiar de plan», en Ajustes. Una pantalla que
   el plan no trae, abierta con su enlace directo, puede explicarlo: ahí solo se revisa el menú. */
window.SP = (function () {
  var PLANES = ['ajustes-plan', 'ajustes-plan-cambiar'];
  var LOCK = 'M7 11V7a5 5 0 0 1 10 0v4';
  var TEXTO = /[^.\n]*(viene con el plan|vienen con el plan|no está en su plan|no están en su plan|esto viene con|hoy tiene el plan)[^.\n]*/i;
  var EXTRA = ['inicio', 'ajustes', 'ajustes-modulos', 'ajustes-reglas', 'ajustes-sedes', 'ajustes-datos', 'ajustes-comprobantes',
    'ajustes-avisos', 'ajustes-tiquetera', 'ajustes-plan', 'ajustes-plan-cambiar', 'ajustes-campos', 'ajustes-plantillas',
    'automatizaciones', 'integraciones', 'integracion-celular', 'ayuda', 'novedades', 'seguridad', 'importar',
    'venta-nueva', 'compra-nueva', 'producto-nuevo', 'producto-polo-basico', 'cliente-carmen', 'proveedores',
    'promocion-cupones', 'promocion-nueva', 'precios-lote', 'pedidos-internos', 'importacion-nueva', 'cotizacion-nueva',
    'oc-nueva', 'trabajador-nuevo', 'campana-nueva', 'separaciones', 'vales', 'traslado-nuevo', 'guia-nueva'];
  function pausa(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // Las pantallas del menú, las de EXTRA y las fichas: las últimas 30 ventas, 10 compras y 8 clientes
  function rutas() {
    var l = [];
    C.NAV.forEach(function (x) { (x.sub || [x]).forEach(function (y) { l.push(y.h); }); });
    var fichas = (C.E.ventas || []).slice(-30).map(function (v) { return 'venta-' + v.id; })
      .concat((C.E.compras || []).slice(-10).map(function (c) { return 'compra-' + c.id; }))
      .concat(C.clientes().filter(function (c) { return c.id !== 'publico'; }).slice(0, 8).map(function (c) { return 'cliente-' + c.id; }));
    return l.concat(EXTRA, fichas).filter(function (h, i, t) { return t.indexOf(h) === i && C.existeRuta(h); });
  }
  function sinPlan(h) { return !!C.rutaSinPlan(h); }
  // La pantalla que explica lo que el plan no trae, abierta con su enlace directo (C.pantallaSinPlan)
  function respaldo() { return !!document.querySelector('#contenido > .pagina.pagina-estrecha > .tarjeta.sin-plan'); }
  function candados(raiz) {
    return raiz ? [].filter.call(raiz.querySelectorAll('svg'), function (s) { return s.innerHTML.indexOf(LOCK) >= 0; }).length : 0;
  }
  function textoDe(sel) { var el = document.querySelector(sel); return el ? el.innerText : ''; }
  // Lo que se ve en una pantalla: el menú sin candados, y fuera de «Su plan» ningún enlace, título ni texto de otro plan
  function mirar(h, malas) {
    var n = document.querySelectorAll('.nav__candado').length;
    if (n) malas.push(h + ': ' + n + ' candado(s) en el menú');
    if (PLANES.indexOf(h) >= 0 || sinPlan(h) || respaldo()) return;
    [].forEach.call(document.querySelectorAll('#app a[href^="#"], #capas a[href^="#"]'), function (a) {
      var r = a.getAttribute('href').slice(1);
      if (r && sinPlan(r)) malas.push(h + ': enlace a ' + r);
    });
    var m = (textoDe('#app') + '\n' + textoDe('#capas')).match(TEXTO);
    if (m) malas.push(h + ': «' + m[0].trim().slice(0, 100) + '»');
    [].forEach.call(document.querySelectorAll('[title*="en su plan"], [aria-label*="en su plan"]'), function (x) {
      malas.push(h + ': título «' + (x.getAttribute('title') || x.getAttribute('aria-label')) + '»');
    });
  }
  async function conPlan(id) { C.E.negocioDatos.plan = id; C.E.prueba = null; C.resolver(); await pausa(220); }
  function fin(malas, extra) {
    var r = { ok: malas.length === 0, n: malas.length, malas: malas.slice(0, 60) };
    return Object.assign(r, extra || {});
  }
  return {
    // Cada pantalla, en la computadora. Con un plan que no lo trae todo, además se cuentan los
    // candados de la pantalla y se comparan con los del Premium: los de más son del plan.
    pantallas: async function (plan) {
      var malas = [], hechas = 0, todo = ['p3', 'p4'].indexOf(plan) >= 0;
      await conPlan(plan);
      for (var h of rutas()) {
        location.hash = h; await pausa(260);
        var cur = C.actual(); hechas++;
        mirar(cur, malas);
        if (todo || sinPlan(cur) || respaldo() || PLANES.indexOf(cur) >= 0) continue;
        var a = candados(document.getElementById('contenido'));
        await conPlan('p3');
        var b = candados(document.getElementById('contenido'));
        await conPlan(plan);
        if (a > b) malas.push(cur + ': ' + (a - b) + ' candado(s) que con el Premium no salen');
      }
      return fin(malas, { pantallas: hechas });
    },
    // El buscador, «Crear», el menú angosto y «Cómo se usa» de cada pantalla
    menus: async function (plan) {
      var malas = [], ok = [], no = [], noPar = [], okPar = [];
      await conPlan(plan);
      // Cada fila del menú con su grupo: «Compras» de Reportes no es «Compras» del buscador
      C.NAV.forEach(function (x) { (x.sub || [x]).forEach(function (y) {
        (sinPlan(y.h) ? no : ok).push(y.t);
        (sinPlan(y.h) ? noPar : okPar).push(y.t + '|' + (x.sub ? x.t : ''));
      }); });
      // Dos filas con el mismo nombre son un mismo lugar (EX-22): «Usted debe» es la sencilla o la completa del
      // plan. Si una de las dos está en el plan, su nombre se puede ver
      noPar = noPar.filter(function (p) { return okPar.indexOf(p) < 0; });
      var ajeno = function (t) { return no.indexOf(t) >= 0 && ok.indexOf(t) < 0; };
      location.hash = 'inicio'; await pausa(300);
      C.paleta(); await pausa(250);
      [].forEach.call(document.querySelectorAll('.paleta__item'), function (b) {
        var s = b.querySelector('span:not(.fin)'), f = b.querySelector('.fin');
        var t = s ? s.textContent.trim() : '', d = f ? f.textContent.trim() : '';
        if (noPar.indexOf(t + '|' + d) >= 0 || /en su plan/i.test(t)) malas.push('buscador: ' + t + (d ? ' (' + d + ')' : ''));
      });
      C.cerrarTodo(); await pausa(100);
      var bc = document.querySelector('[data-accion="menu-crear"]');
      if (bc) {
        C.acciones['menu-crear'](bc); await pausa(200);
        [].forEach.call(document.querySelectorAll('#capas .menu button'), function (b) {
          var t = b.textContent.trim();
          if (ajeno(t) || /en su plan/i.test(t)) malas.push('crear: ' + t);
        });
        C.cerrarTodo(); await pausa(100);
      }
      // El menú angosto, de solo íconos: cada grupo abre su lista al lado
      var grupos = [].slice.call(document.querySelectorAll('.nav-grupo'));
      for (var g of grupos) {
        var rot = g.querySelector('span');
        if (!rot) continue;
        rot.style.display = 'none';
        C.acciones['nav-grupo'](g); await pausa(150);
        var gt = (C.NAV.find(function (x) { return x.g === g.dataset.id; }) || {}).t || '';
        [].forEach.call(document.querySelectorAll('#capas .menu button'), function (b) {
          var t = b.textContent.trim();
          if (noPar.indexOf(t + '|' + gt) >= 0 || /en su plan/i.test(t)) malas.push('menú angosto, ' + g.dataset.id + ': ' + t);
        });
        C.cerrarTodo(); rot.style.display = ''; await pausa(80);
      }
      // «Cómo se usa»: «Vea también» no lleva a lo que el plan no trae
      for (var h of rutas()) {
        if (sinPlan(h) || !C.ayudaDe(h)) continue;
        C.ayudaPantalla(h); await pausa(120);
        [].forEach.call(document.querySelectorAll('#capas a[href^="#"]'), function (a) {
          var r = a.getAttribute('href').slice(1);
          if (sinPlan(r)) malas.push('ayuda de ' + h + ': enlace a ' + r);
        });
        if (candados(document.getElementById('capas'))) malas.push('ayuda de ' + h + ': candado');
        C.cerrarTodo(); await pausa(60);
      }
      return fin(malas);
    },
    /* La caja, una venta, su devolución y los comprobantes: «Separar», «Usar un vale», el menú «…» de la
       caja, «Emitir guía de remisión», «Un vale» al devolver y el enlace de cada guía salen solo si el
       plan los trae. Con un plan que sí los trae se exige que salgan: así la prueba no pasa sin mirar */
    caja: async function (plan) {
      var malas = [], vistas = 0;
      await conPlan(plan);
      var hay = function (sel) { return !!document.querySelector(sel); };
      var debe = function (que, trae, sale) {
        vistas++;
        if (trae && !sale) malas.push(que + ': no sale y su plan lo trae');
        if (!trae && sale) malas.push(que + ': sale y su plan no lo trae');
      };
      var opciones = function () { return [].map.call(document.querySelectorAll('#capas [role=menuitem]'), function (b) { return b.textContent.trim(); }); };
      var pulsar = async function (sel, ms) { var b = document.querySelector(sel); if (!b) throw new Error('no está: ' + sel); b.click(); await pausa(ms || 400); };
      // La caja con una prenda
      C.E.borradores.venta = null; if (C.E.pdv) C.E.pdv.vende = null; C.guardar();
      location.hash = 'venta-nueva'; await pausa(500);
      await pulsar('[data-accion=pdv-cat][data-valor=todo]', 250);
      await pulsar('[data-accion=pdv-prod][data-id="polo-basico"]', 450);
      var cs = [].filter.call(document.querySelectorAll('#capas [data-clave]'), function (b) { return b.className.indexOf('--sin') < 0; });
      if (cs.length) { cs[0].click(); await pausa(450); }
      if (!(C.E.borradores.venta && C.E.borradores.venta.lineas.length)) throw new Error('la caja no tomó la prenda');
      debe('caja, «Separar»', !sinPlan('separaciones'), hay('[data-accion="pdv-separar"]'));
      debe('caja, «Usar un vale»', !sinPlan('vales'), hay('[data-accion="pdv-vale"]'));
      C.acciones['pdv-menu'](document.querySelector('[data-accion="pdv-menu"]')); await pausa(250);
      var m = opciones();
      debe('menú de la caja, «Usar un vale»', !sinPlan('vales'), m.indexOf('Usar un vale') >= 0);
      debe('menú de la caja, «Separaciones»', !sinPlan('separaciones'), m.indexOf('Separaciones') >= 0);
      debe('menú de la caja, «Promociones de hoy»', !sinPlan('promociones'), m.indexOf('Promociones de hoy') >= 0);
      C.cerrarTodo(); C.E.borradores.venta = null; C.guardar(); await pausa(100);
      // Una venta pagada con comprobante electrónico: su menú «…» y la devolución
      var v = C.E.ventas.slice().reverse().find(function (x) {
        return !x.anulada && C.tipoComp(x.comp) && C.tipoComp(x.comp).electronico && C.cobrado(x) > 0.005;
      });
      if (!v) throw new Error('no hay una venta electrónica pagada');
      location.hash = 'venta-' + v.id; await pausa(450);
      C.acciones['menu-venta'](document.querySelector('[data-accion="menu-venta"][data-id="' + v.id + '"]')); await pausa(250);
      m = opciones();
      debe('menú de la venta, «Emitir guía de remisión»', !sinPlan('guia-nueva'), m.indexOf('Emitir guía de remisión') >= 0);
      var dev = [].find.call(document.querySelectorAll('#capas [role=menuitem]'), function (b) { return b.textContent.trim() === 'Devolver o cambiar'; });
      if (!dev) throw new Error('el menú de la venta no trae «Devolver o cambiar»');
      dev.click(); await pausa(450);
      debe('devolución, «Un vale»', !sinPlan('vales'), hay('#capas [data-modo="vale"]'));
      C.cerrarTodo(); await pausa(150);
      // Los comprobantes: una guía emitida sigue en la lista; su enlace, solo si el plan trae las guías
      location.hash = 'comprobantes'; await pausa(500);
      var guias = [].filter.call(document.querySelectorAll('#contenido tbody tr'), function (tr) { return /Guía de remisión/.test(tr.textContent); });
      if (!guias.length) throw new Error('la primera página de comprobantes no trae guías');
      guias.forEach(function (tr) {
        debe('comprobantes, enlace de la guía ' + tr.textContent.trim().slice(0, 13), !sinPlan('guia-nueva'), tr.hasAttribute('data-accion') && !!tr.querySelector('button.o2-num'));
      });
      return fin(malas, { revisadas: vistas });
    },
    // En el celular: «Más» y las pestañas de abajo
    celular: async function (plan) {
      var malas = [];
      await conPlan(plan);
      location.hash = 'inicio'; await pausa(300);
      [].forEach.call(document.querySelectorAll('.pestanas-celular a[href^="#"]'), function (a) {
        var r = a.getAttribute('href').slice(1);
        if (sinPlan(r)) malas.push('pestaña: ' + r);
      });
      C.acciones['mas-celular'](); await pausa(300);
      [].forEach.call(document.querySelectorAll('#capas a[href^="#"]'), function (a) {
        var r = a.getAttribute('href').slice(1);
        if (sinPlan(r)) malas.push('más: ' + r);
      });
      var n = candados(document.getElementById('capas'));
      if (n) malas.push('más: ' + n + ' candado(s)');
      return fin(malas);
    }
  };
})();
