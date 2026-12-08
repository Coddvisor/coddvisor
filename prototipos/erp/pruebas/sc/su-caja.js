/* «Su caja» en el punto de venta (prueba sc). Lo pidió la fundadora el 8-dic-2026.
   generar.py pega este archivo en el «antes» de cada escena: deja en window.SC lo que se repite, y «revisar»
   lo usa. Cada revisión devuelve { ok, ... }: ok es falso si algo no está como se pidió. Las cuentas se
   comparan al céntimo (r2), nunca «más o menos». */
window.SC = (function () {
  function p(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function r2(x) { return Math.round(x * 100) / 100; }
  function limpio(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  async function toque(sel, ms) {
    var el = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (!el) throw new Error('no está: ' + sel);
    el.click(); await p(ms == null ? 350 : ms);
  }
  async function poner(sel, t) {
    var el = document.querySelector(sel);
    if (!el) throw new Error('no está: ' + sel);
    el.focus(); el.value = t; el.dispatchEvent(new Event('input', { bubbles: true })); await p(200);
  }
  // Entra como esa persona y vende ella: la venta empieza de nuevo, con quien entró como vendedora
  async function quien(id) {
    C.E.sesion.persona = id; C.E.borradores.venta = null; if (C.E.pdv) C.E.pdv.vende = null;
    C.guardar(); if (location.hash !== '#venta-nueva') location.hash = '#venta-nueva'; else C.resolver();
    await p(550);
  }
  async function plan(x) { C.E.negocioDatos.plan = x; C.E.prueba = null; C.guardar(); C.resolver(); await p(350); }
  async function sede(x) { C.E.sesion.sede = x; C.guardar(); C.resolver(); await p(450); }
  async function ir(h) { location.hash = '#' + h; await p(700); }
  function regla(id, v) { C.E.reglas[id] = { valor: v, desde: C.ahora(), quien: 'rq' }; C.guardar(); }
  async function abrir() { await toque('#pdv-caja', 600); }
  async function menu() { await toque('[data-accion=pdv-menu]', 450); return items(); }
  function items() { return [].map.call(document.querySelectorAll('[role=menuitem]'), function (x) { return limpio(x); }); }
  async function item(t) {
    var b = [].find.call(document.querySelectorAll('[role=menuitem]'), function (x) { return limpio(x).indexOf(t) >= 0; });
    if (!b) throw new Error('el menú no tiene: ' + t);
    b.click(); await p(550);
  }
  // Llena «Entrada de dinero» o «Salida de dinero». o: { monto, motivo, gasto (id o true: el primero), persona, lugar, nota, ok }
  async function mover(lado, o) {
    await toque(lado === 'entrada' ? '#sc-entrada' : '#sc-salida', 550);
    await llenar(o);
  }
  async function llenar(o) {
    if (o.monto != null) await poner('#sc-monto', String(o.monto));
    if (o.motivo) await toque('#capas [data-motivo="' + o.motivo + '"]', 250);
    if (o.gasto === true) await toque('#capas [data-gasto]', 200);
    else if (o.gasto) await toque('#capas [data-gasto="' + o.gasto + '"]', 200);
    if (o.persona) await toque('#capas [data-persona="' + o.persona + '"]', 200);
    if (o.lugar != null) { var s = document.querySelector('#sc-lugar'); if (!s) throw new Error('no está: #sc-lugar'); s.value = o.lugar; s.dispatchEvent(new Event('change', { bubbles: true })); await p(150); }
    if (o.nota != null) await poner('#sc-nota', o.nota);
    if (o.ok !== false) await toque('#sc-ok', 750);
  }
  // El PIN de otra persona: cualquier PIN de 6 números sirve en la maqueta
  async function pin(q) {
    var per = document.querySelector('#capas .pdv-persona' + (q ? '[data-id="' + q + '"]' : ''));
    if (!per) throw new Error('sin persona ' + q);
    per.click(); await p(300);
    for (var k = 0; k < 6; k++) { document.querySelector('#capas [data-tecla="1"]').click(); await p(60); }
    await p(750);
  }
  function ultimo() { return C.E.dinero.mov[C.E.dinero.mov.length - 1]; }
  function cuantos() { return C.E.dinero.mov.length; }
  function saldo(id) { return r2(C.saldoLugar(id)); }
  // Un monto como lo escribe la pantalla, con espacios comunes (C.soles separa con un espacio que no se corta)
  function soles(n) { return C.soles(n).replace(/\s+/g, ' '); }
  function capa() { var d = [].slice.call(document.querySelectorAll('#capas .panel, #capas .dialogo')).pop(); return d || null; }
  function texto() { return limpio(capa()); }
  function titulo() { var d = capa(), h = d && d.querySelector('h2, .panel__titulo'); return limpio(h); }
  function errores() { return [].map.call(document.querySelectorAll('#capas .campo__error'), limpio); }
  function aviso() { return limpio(document.querySelector('.toast')); }
  // Las filas de «Entradas y salidas de dinero»
  var FILAS = '#sc-panel section[aria-labelledby="sc-t-movs"] .fila-ajuste';
  function filas() { return [].map.call(document.querySelectorAll(FILAS), limpio); }
  // Un número escrito como en la pantalla («−S/ 1,234.50») a número con signo
  function num(t) { var n = +String(t).replace(/[^\d.]/g, ''); return /^\s*[−-]/.test(t) ? -n : n; }
  // «Ventas del turno» como la muestra el panel: { titulo, cuenta, filas: [[medio, ventas, monto]], total, vacio }
  var VENTAS = '#sc-panel section[aria-labelledby="sc-t-ventas"]';
  function ventas() {
    var s = document.querySelector(VENTAS);
    if (!s) return null;
    var filas = [], total = null, c = s.querySelector('.bloque__enc > span'), q = s.querySelector(':scope > p');
    [].forEach.call(s.querySelectorAll('dl dt'), function (dt) {
      var dd = limpio(dt.nextElementSibling);
      if (dt.classList.contains('grande')) { total = num(dd); return; }
      filas.push([limpio(dt.firstChild), num(limpio(dt.querySelector('span'))), num(dd)]);
    });
    return { titulo: limpio(s.querySelector('h3')), cuenta: c ? num(limpio(c)) : 0, filas: filas, total: total, vacio: limpio(q) };
  }
  // Lo que debería decir, sacado de las ventas y no de pdv.js: las de la caja desde que empezó el turno, sin las anuladas
  // («quien»: solo las suyas). Cada medio suma todos sus cobros menos las devoluciones: un cobro corregido y el que lo
  // quita se anulan entre sí. El total es lo cobrado (C.cobrado) más lo que falta cobrar (C.porCobrar)
  function esperadas(caja, quien) {
    var desde = C.inicioTurno(caja), por = {}, pc = [0, 0], dev = [0, 0], cobros = 0, vale = (MAQUETA.medioVale || {}).id;
    var vs = C.E.ventas.filter(function (v) { return (v.caja || C.sede(v.sede).caja) === caja && v.fecha >= desde && !v.anulada && (!quien || v.vendedor === quien); });
    vs.forEach(function (v) {
      var neto = {};
      (v.cobros || []).forEach(function (c) {
        if (c.tipo === 'devolucion') { dev[0]++; dev[1] += c.monto; } else neto[c.medio] = (neto[c.medio] || 0) + c.monto;
      });
      Object.keys(neto).forEach(function (k) { if (r2(neto[k]) > 0) { var x = por[k] || (por[k] = [0, 0]); x[0]++; x[1] += neto[k]; } });
      cobros += C.cobrado(v);
      if (C.porCobrar(v) > 0) { pc[0]++; pc[1] += C.porCobrar(v); }
    });
    // En el orden de los medios, lo que no esté en esa lista después y el vale al final
    var orden = C.mediosTodos().map(function (m) { return m.id; }).filter(function (k) { return por[k] && k !== vale; });
    Object.keys(por).forEach(function (k) { if (orden.indexOf(k) < 0 && k !== vale) orden.push(k); });
    if (vale && por[vale]) orden.push(vale);
    var filas = orden.map(function (k) { return [C.medio(k).nombre, por[k][0], r2(por[k][1])]; })
      .concat(pc[0] ? [['Por cobrar', pc[0], r2(pc[1])]] : [], dev[0] ? [['Devoluciones', dev[0], r2(dev[1])]] : []);
    return { n: vs.length, ids: vs.map(function (v) { return v.id; }), filas: filas, cobros: r2(cobros), porCobrar: r2(pc[1]), total: r2(cobros + pc[1]) };
  }
  // Una fila de ventas() o de esperadas() por su nombre: [nombre, ventas, monto], o ceros si no está
  function filaDe(x, nombre) { return (x && x.filas.find(function (f) { return f[0] === nombre; })) || [nombre, 0, 0]; }
  // Para la captura: la sección arriba del panel
  function verVentas() { var s = document.querySelector(VENTAS); if (s) s.scrollIntoView({ block: 'start' }); return p(250); }
  // Las filas de una lista de definiciones: [[rótulo, número con signo]]
  function filasDl(dl) {
    var r = [], dts = dl ? dl.querySelectorAll('dt') : [];
    [].forEach.call(dts, function (dt) { r.push([limpio(dt), num(limpio(dt.nextElementSibling))]); });
    return r;
  }
  // El contraste del texto con su fondo (WCAG): el primer fondo que no es transparente, subiendo
  function color(s) {
    var n = (s.match(/[\d.]+/g) || ['0', '0', '0']).map(Number);
    if (/^color\(srgb/.test(s)) n = n.slice(0, 3).map(function (v) { return v * 255; }).concat(n.length > 3 ? [n[3]] : []);
    return n;
  }
  function lum(c) {
    var a = c.slice(0, 3).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function fondo(el) {
    for (; el; el = el.parentElement) { var c = color(getComputedStyle(el).backgroundColor); if (c.length < 4 || c[3] > 0.5) return c; }
    return [255, 255, 255];
  }
  function contraste(el) {
    if (typeof el === 'string') el = document.querySelector(el);
    if (!el) return 0;
    var a = lum(color(getComputedStyle(el).color)), b = lum(fondo(el));
    return r2((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
  }
  // Recuerda un momento para comparar después (sobrevive al cambio de pantalla, no a una recarga)
  function antes(extra) {
    window.__sc = Object.assign({ n: cuantos(), gam: saldo('caja-gam'), gam2: saldo('caja-gam-2'), oli: saldo('caja-oli'), banco: saldo('banco'), yape: saldo('yape'), cierres: C.E.dinero.cierres.length }, extra || {});
    return window.__sc;
  }
  return { pausa: p, r2: r2, limpio: limpio, toque: toque, poner: poner, quien: quien, plan: plan, sede: sede, ir: ir, regla: regla, abrir: abrir, menu: menu,
    items: items, item: item, mover: mover, llenar: llenar, pin: pin, ultimo: ultimo, cuantos: cuantos, saldo: saldo, soles: soles, capa: capa, texto: texto,
    titulo: titulo, errores: errores, aviso: aviso, filas: filas, FILAS: FILAS, num: num, filasDl: filasDl, contraste: contraste, antes: antes,
    VENTAS: VENTAS, ventas: ventas, esperadas: esperadas, filaDe: filaDe, verVentas: verVentas };
})();
