# La prueba «tr», zona «caja»: la caja y las ventas (regla EX-27, 9-dic-2026). Sus trabas: pasar el tope de descuento
# (en la caja y en una cotización), anular una venta, devolver dinero, aceptar un cambio fuera de plazo, dar una prenda
# de regalo y sacar dinero de la caja. Cada una viene apagada de fábrica: Lucía, la vendedora, que no tiene el permiso
# de autorizar, hace la acción sin preparar nada, nadie le pide autorización, lo hecho queda anotado a su nombre y el
# panel no promete una traba. Prendida (TR.prender, como lo haría la dueña), sale «Hace falta una autorización» con la
# gente que puede, sin teclado porque el PIN viene apagado; Diego toca su nombre y lo hecho queda a nombre de los dos.
# Con el PIN prendido, el descuento de la caja trae el teclado.
# generar.py llama agregar(escena); las ayudas de esta zona van en window.TRC, delante de cada «antes».

TRC = r'''
window.TRC = (function () {
  var p = SC.pausa, limpio = SC.limpio;
  // Lo que promete una traba en un panel: el PIN, el visto bueno, «lo autoriza» o una autorización. Lo que ya pasó
  // («Autorizó Diego») no es una promesa
  var PROMETE = /[^.:\n]*(\bPIN\b|visto bueno|\b(?:lo|la|los|las) autoriza\b|autorizaci)[^.\n]*/gi;
  function promete(t) { return (String(t || '').match(PROMETE) || []).map(function (f) { return f.trim().slice(0, 160); }); }
  // Agrega un polo a la venta (la primera talla y color con stock) y abre el panel de su línea
  async function linea() {
    await SC.toque('[data-accion=pdv-cat][data-valor=todo]', 250);
    await SC.toque('[data-accion=pdv-prod][data-id="polo-basico"]', 450);
    var cs = [].filter.call(document.querySelectorAll('#capas [data-clave]'), function (b) { return b.className.indexOf('--sin') < 0; });
    if (cs.length) { cs[0].click(); await p(450); }
    await SC.toque('[data-accion=pdv-linea][data-i="0"]', 500);
  }
  // Un descuento de esa parte del precio en la línea: { panel, pide, dlg }
  async function descuento(parte) {
    await linea();
    var l = C.E.borradores.venta.lineas[0], panel = SC.texto();
    await SC.poner('#ln-desc', String(Math.round(l.precio * l.cant * parte * 100) / 100));
    await SC.toque('#ln-ok', 600);
    return { panel: panel, pide: TR.pide(), dlg: TR.dialogo() };
  }
  // Cobra la venta con tarjeta y devuelve la venta guardada
  async function cobrar() {
    await SC.toque('[data-accion=pdv-cobrar]', 650);
    await SC.toque('#capas [data-medio=tarjeta]', 450);
    await SC.toque('#confirmar-cobro', 900);
    return C.E.ventas[C.E.ventas.length - 1];
  }
  // Un ítem del menú «…» de una venta
  async function menuVenta(t) {
    await SC.toque('[data-accion="menu-venta"]', 400);
    var b = [].find.call(document.querySelectorAll('#capas button, #capas [role=menuitem]'), function (x) { return limpio(x).indexOf(t) >= 0; });
    if (!b) throw new Error('el menú de la venta no tiene: ' + t);
    b.click(); await p(550);
  }
  // La venta pagada más reciente de esta sede que ya pasó el plazo para cambios, sin cambios ni devoluciones, con una
  // prenda que tiene otra talla o color al mismo precio y con stock: { id, i }
  function vieja() {
    var plazo = C.regla('plazo-cambios'), sede = C.E.sesion.sede;
    var vs = C.E.ventas.filter(function (v) {
      return !v.anulada && v.sede === sede && C.estadoVenta(v).t === 'Pagada' && -C.diasHasta(v.fecha) > plazo && !(v.devoluciones || []).length && !(v.cambios || []).length;
    });
    for (var k = vs.length - 1; k >= 0; k--) {
      var v = vs[k], i = v.lineas.findIndex(function (l) {
        var pr = C.producto(l.p);
        return pr && !pr.servicio && !l.cargo && C.variantes(pr).some(function (x) { return x.clave !== l.v && C.stockVar(pr, x.clave, v.sede) > 0 && C.precioVar(pr, x.clave) === C.precioVar(pr, l.v); });
      });
      if (i >= 0) return { id: v.id, i: i };
    }
    throw new Error('no hay una venta vieja que se pueda cambiar');
  }
  // Las líneas del historial de una venta desde una posición
  function hist(id, desde) { return C.venta(id).historial.slice(desde || 0).map(function (h) { return { t: h.texto, q: h.quien }; }); }
  return { promete: promete, linea: linea, descuento: descuento, cobrar: cobrar, menuVenta: menuVenta, vieja: vieja, hist: hist };
})();
'''


def agregar(escena):
    def caja(nombre, antes, revisar, ruta='venta-nueva', **extra):
        escena(nombre, TRC + '\n' + antes, revisar, ruta=ruta, **extra)

    # ---------- Las reglas de la zona ----------
    # Las seis trabas vienen en «No se pide, queda anotado». Las cuatro que su requerimiento confirma desde el
    # 9-dic-2026 (TR.CONFIRMADAS: RF-VEN-04 y RF-REV-04) ya no llevan la etiqueta «Propuesta»; el regalo y la salida de
    # dinero, que no tienen requerimiento, sí. «Aceptar un cambio fuera de plazo» es una regla nueva, justo después del
    # plazo, y el plazo ya no promete una autorización
    caja('tr-caja-reglas', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
''', r'''
const PIN_O_NO = [['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']];
const ids = ['pasar-tope', 'anular', 'devolver-dinero', 'cambio-fuera-plazo', 'regalo', 'salida-autoriza'];
const mal = [], defs = {}, filas = {};
ids.forEach(id => {
  const d = C.reglaDef(id), f = TR.fila(id); defs[id] = d; filas[id] = f;
  if (!d) { mal.push(id + ': no existe'); return; }
  const propuesta = TR.CONFIRMADAS.indexOf(id) < 0;
  if (d.fabrica !== 'no' || !!d.propuesto !== propuesta) mal.push(id + ': ' + JSON.stringify({ fabrica: d.fabrica, propuesto: d.propuesto }));
  if (!f || f.valor !== 'No se pide, queda anotado' || f.nota !== 'Como viene de fábrica' || f.propuesta !== propuesta) mal.push(id + ' en pantalla: ' + JSON.stringify(f));
});
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
['pasar-tope', 'anular', 'regalo', 'salida-autoriza'].forEach(id => { if (defs[id] && !igual(defs[id].opciones, PIN_O_NO)) mal.push(id + ': opciones ' + JSON.stringify(defs[id].opciones)); });
if (defs['devolver-dinero'] && !igual(defs['devolver-dinero'].opciones, PIN_O_NO.concat([['nunca', 'Esta tienda no devuelve dinero']]))) mal.push('devolver-dinero: opciones');
const fp = defs['cambio-fuera-plazo'];
if (fp && !igual({ t: fp.t, d: fp.d, tipo: fp.tipo, req: fp.req, opciones: fp.opciones },
  { t: 'Aceptar un cambio fuera de plazo', d: 'Un cambio o una devolución después del plazo.', tipo: 'opcion', req: 'RF-REV-04', opciones: PIN_O_NO })) mal.push('cambio-fuera-plazo: ' + JSON.stringify(fp));
const g = MAQUETA.reglas.find(x => x.items.some(it => it.id === 'plazo-cambios')) || { items: [] }, i = g.items.findIndex(it => it.id === 'plazo-cambios');
const tras = (g.items[i + 1] || {}).id;
if (tras !== 'cambio-fuera-plazo') mal.push('después del plazo va: ' + tras);
const plazo = C.reglaDef('plazo-cambios');
if (plazo.d !== 'Fuera de plazo, el sistema lo avisa.') mal.push('plazo-cambios: ' + plazo.d);
const sd = C.reglaDef('salida-desde');
if (sd.fabrica !== 100) mal.push('salida-desde: ' + sd.fabrica);
const r = { mal: mal, grupo: g.grupo, filas: filas };
r.ok = !mal.length;
return r;
''', ruta='inicio')

    # ---------- Pasar el tope de descuento, en la caja ----------
    # Lucía da la mitad de descuento a un polo (su tope es 10 %): nadie le pide nada, el descuento queda en la línea y la
    # venta queda a su nombre, sin «autorizado por». El panel de la línea no promete una autorización
    caja('tr-caja-pasar-tope-apagada', r'''
await SC.quien('lc');
window.__x = await TRC.descuento(0.5);
const l = C.E.borradores.venta.lineas[0];
window.__x.linea = { desc: l.desc, esperado: Math.round(l.precio * l.cant * 0.5 * 100) / 100, autorizo: l.autorizo || null };
if (!window.__x.pide) { const v = await TRC.cobrar(); window.__x.venta = { id: v.id, vendedor: v.vendedor, desc: v.lineas[0].desc, hist: TRC.hist(v.id) }; }
''', r'''
const x = window.__x, v = x.venta || {};
const r = { pide: x.pide, promete: TRC.promete(x.panel), linea: x.linea, venta: v };
r.ok = !x.pide && !r.promete.length && x.linea.desc > 0 && Math.abs(x.linea.desc - x.linea.esperado) < 0.005 && !x.linea.autorizo
  && v.vendedor === 'lc' && Math.abs(v.desc - x.linea.esperado) < 0.005 && !(v.hist || []).some(h => /autoriz/i.test(h.t));
return r;
''')

    # «Queda anotado a su nombre» se cumple (arreglo del 9-dic-2026): con la regla apagada, al cobrar, el historial de
    # la venta dice que Lucía pasó su tope, con las dos cifras y la prenda, a su nombre. Nadie autorizó, y la ficha de la
    # venta lo muestra con su nombre
    caja('tr-caja-pasar-tope-anotado', r'''
await SC.quien('lc');
window.__x = await TRC.descuento(0.5);
if (!window.__x.pide) {
  const v = await TRC.cobrar(); C.cerrarTodo();
  window.__x.venta = { id: v.id, vendedor: v.vendedor, hist: TRC.hist(v.id) };
  location.hash = '#venta-' + v.id; await SC.pausa(800);
  window.__x.ficha = [...document.querySelectorAll('section[aria-labelledby=t-hist] li')].map(SC.limpio);
}
''', r'''
const x = window.__x, v = x.venta || {}, h = v.hist || [], t = h.filter(k => /tope/i.test(k.t));
const r = { pide: x.pide, promesa: (x.panel.match(/Si Lucía pasa su tope[^.]*\./) || [''])[0], venta: v, tope: t, ficha: (x.ficha || []).filter(f => /tope/i.test(f)) };
r.ok = !x.pide && /queda anotado a su nombre/.test(r.promesa) && v.vendedor === 'lc'
  && t.length === 1 && t[0].t === 'Pasó su tope de 10%: descuento de 50% en Polo básico de algodón' && t[0].q === 'lc'
  && !h.some(k => /autoriz/i.test(k.t))
  && r.ficha.length === 1 && /^Pasó su tope de 10%: descuento de 50% en Polo básico de algodón\s*Lucía Cáceres,/.test(r.ficha[0]);
return r;
''')

    # También bajando el precio: Lucía pone el polo a la mitad, sin descuento. El historial lleva el cambio de precio,
    # con las dos cifras, y que pasó su tope, las dos cosas a su nombre
    caja('tr-caja-pasar-tope-precio-anotado', r'''
await SC.quien('lc');
await TRC.linea();
const l = C.E.borradores.venta.lineas[0], lista = l.precio, mitad = Math.round(lista * 50) / 100;
await SC.poner('#ln-precio', String(mitad));
await SC.toque('#ln-ok', 600);
window.__x = { pide: TR.pide(), lista: lista, mitad: mitad };
if (!window.__x.pide) { const v = await TRC.cobrar(); window.__x.venta = { vendedor: v.vendedor, precio: v.lineas[0].precio, desc: v.lineas[0].desc, hist: TRC.hist(v.id) }; }
''', r'''
const x = window.__x, v = x.venta || {}, h = v.hist || [];
const r = { pide: x.pide, lista: x.lista, mitad: x.mitad, venta: v };
r.ok = !x.pide && v.vendedor === 'lc' && v.precio === x.mitad && !v.desc
  && h.some(k => /^Cambió el precio de Polo básico de algodón: de /.test(k.t) && k.q === 'lc')
  && h.filter(k => /tope/i.test(k.t)).length === 1 && h.some(k => k.t === 'Pasó su tope de 10%: descuento de 50% en Polo básico de algodón' && k.q === 'lc')
  && !h.some(k => /autoriz/i.test(k.t));
return r;
''')

    # Lo que no pasa el tope no lo dice: Lucía descuenta justo su tope (10 %), y Diego, el encargado, que no tiene tope,
    # descuenta la mitad. Ninguna de las dos ventas habla del tope
    caja('tr-caja-tope-sin-pasar', r'''
await SC.quien('lc');
const a = await TRC.descuento(0.1), v1 = a.pide ? null : await TRC.cobrar();
C.cerrarTodo(); await SC.pausa(300);
await SC.quien('dr');
const b = await TRC.descuento(0.5), v2 = b.pide ? null : await TRC.cobrar();
const de = v => v && { vendedor: v.vendedor, desc: v.lineas[0].desc, bruto: v.lineas[0].precio * v.lineas[0].cant, hist: TRC.hist(v.id) };
window.__x = { pide: [a.pide, b.pide], lucia: de(v1), diego: de(v2), topeDiego: C.topeDescuento(C.miembro('dr').rol) };
''', r'''
const x = window.__x, l = x.lucia || {}, d = x.diego || {};
const r = Object.assign({}, x);
r.ok = !x.pide[0] && !x.pide[1] && l.vendedor === 'lc' && l.desc > 0 && Math.abs(l.desc / l.bruto - 0.1) < 0.0005
  && d.vendedor === 'dr' && x.topeDiego == null && Math.abs(d.desc / d.bruto - 0.5) < 0.0005
  && !(l.hist || []).concat(d.hist || []).some(k => /tope|autoriz/i.test(k.t));
return r;
''')

    # Cuenta la venta como se cobra: Lucía pone S/ 5.98 de descuento a dos polos (10 %, justo su tope) y después quita
    # uno. El descuento ya es 20 % de la prenda que queda, y el historial dice que pasó su tope, con esa cifra
    caja('tr-caja-pasar-tope-al-cobrar', r'''
await SC.quien('lc');
await TRC.linea(); C.cerrarTodo(); await SC.pausa(250);
await SC.toque('[data-accion=pdv-mas][data-i="0"]', 300);
await SC.toque('[data-accion=pdv-linea][data-i="0"]', 500);
const l = C.E.borradores.venta.lineas[0], desc = Math.round(l.precio * l.cant * 10) / 100;
await SC.poner('#ln-desc', String(desc));
await SC.toque('#ln-ok', 600);
window.__x = { pide: TR.pide(), con2: { cant: l.cant, desc: l.desc, bruto: l.precio * l.cant } };
await SC.toque('[data-accion=pdv-menos][data-i="0"]', 300);
if (!window.__x.pide) { const v = await TRC.cobrar(); window.__x.venta = { vendedor: v.vendedor, cant: v.lineas[0].cant, desc: v.lineas[0].desc, bruto: v.lineas[0].precio * v.lineas[0].cant, hist: TRC.hist(v.id) }; }
''', r'''
const x = window.__x, v = x.venta || {}, h = v.hist || [];
const r = { pide: x.pide, con2: x.con2, venta: v };
r.ok = !x.pide && x.con2.cant === 2 && Math.abs(x.con2.desc / x.con2.bruto - 0.1) < 0.0005 && v.vendedor === 'lc' && v.cant === 1 && Math.abs(v.desc / v.bruto - 0.2) < 0.0005
  && h.filter(k => /tope/i.test(k.t)).length === 1 && h.some(k => k.t === 'Pasó su tope de 10%: descuento de 20% en Polo básico de algodón' && k.q === 'lc')
  && !h.some(k => /autoriz/i.test(k.t));
return r;
''')

    # Lo que la caja baja sola no es un descuento de quien vende: con seis polos entra la promoción de la tienda, que
    # baja mucho más de 10 %. Lucía no tocó nada, y el historial no dice que pasó su tope ni que cambió el precio
    caja('tr-caja-promo-no-es-tope', r'''
await SC.quien('lc');
await TRC.linea(); C.cerrarTodo(); await SC.pausa(250);
for (let k = 0; k < 5; k++) await SC.toque('[data-accion=pdv-mas][data-i="0"]', 250);
const l = C.E.borradores.venta.lineas[0];
window.__x = { linea: { cant: l.cant, precio: l.precio, lista: C.precioVar(C.producto(l.p), l.v), manual: !!l.manual, desc: l.desc || 0, promo: l.promo ? l.promo.t : null } };
const v = await TRC.cobrar();
window.__x.venta = { vendedor: v.vendedor, cant: v.lineas[0].cant, precio: v.lineas[0].precio, desc: v.lineas[0].desc, hist: TRC.hist(v.id) };
''', r'''
const x = window.__x, l = x.linea, v = x.venta || {}, h = v.hist || [];
const r = { linea: l, baja: 1 - (v.precio * v.cant - v.desc) / (l.lista * v.cant), venta: v };
r.ok = l.cant === 6 && !l.manual && !l.desc && !!l.promo && r.baja > 0.1 && v.vendedor === 'lc' && v.cant === 6
  && h.some(k => /^La caja aplicó /.test(k.t)) && !h.some(k => /tope|autoriz/i.test(k.t)) && !h.some(k => /^Cambió el precio/.test(k.t));
return r;
''')

    # Prendida: el panel dice que pasar el tope se hace con el visto bueno del encargado; al guardar sale el diálogo,
    # sin teclado, con Diego y sin Lucía. Diego toca su nombre: el descuento queda autorizado por él, a nombre de los dos
    # (y el historial no dice además que «pasó su tope»: ya dice quién lo autorizó)
    caja('tr-caja-pasar-tope-prendida', r'''
TR.prender(['pasar-tope']);
await SC.quien('lc');
window.__x = await TRC.descuento(0.5);
if (window.__x.pide) await PN.tocar('dr', 600);
const l = C.E.borradores.venta.lineas[0];
window.__x.linea = { desc: l.desc, autorizo: l.autorizo || null, por: l.autorizoPor || [] };
window.__x.aviso = SC.aviso();
if (l.autorizo) { const v = await TRC.cobrar(); window.__x.venta = { vendedor: v.vendedor, hist: TRC.hist(v.id) }; }
''', r'''
const x = window.__x, d = x.dlg || {}, v = x.venta || {};
const r = { pide: x.pide, dlg: d, panel: x.panel.slice(0, 300), linea: x.linea, aviso: x.aviso, venta: v };
r.ok = x.pide && /Hace falta una autorización/.test(d.titulo || '') && (d.gente || []).indexOf('dr') >= 0 && (d.gente || []).indexOf('lc') < 0 && !d.teclado
  && /con el visto bueno del encargado/.test(x.panel) && x.linea.desc > 0 && x.linea.autorizo === 'dr' && x.linea.por.join() === 'tope'
  && /Descuento autorizado por Diego\. Queda a nombre de los dos\./.test(x.aviso)
  && v.vendedor === 'lc' && (v.hist || []).some(h => /^Descuento sobre el tope, autorizado por Diego/.test(h.t) && h.q === 'lc')
  && !(v.hist || []).some(h => /Pasó su tope/.test(h.t));
return r;
''')

    # Con el PIN prendido también: el panel lo dice, y al tocar a Diego sale el teclado. Con su PIN, queda autorizado
    caja('tr-caja-pasar-tope-con-pin', r'''
TR.prender(['pasar-tope', 'pin-autoriza']);
await SC.quien('lc');
window.__x = await TRC.descuento(0.5);
if (window.__x.pide) {
  await PN.tocar('dr', 450); window.__x.teclado = PN.teclado();
  for (let k = 0; k < 6 && window.__x.teclado; k++) { document.querySelector('#capas [data-tecla="1"]').click(); await SC.pausa(60); }
  await SC.pausa(750);
}
const l = C.E.borradores.venta.lineas[0];
window.__x.linea = { desc: l.desc, autorizo: l.autorizo || null };
''', r'''
const x = window.__x, d = x.dlg || {};
const r = { pide: x.pide, dlg: d, teclado: x.teclado, panel: x.panel.slice(0, 300), linea: x.linea };
r.ok = x.pide && !d.teclado && x.teclado && /con el PIN del encargado/.test(x.panel) && /pone su PIN/.test(d.texto || '') && x.linea.autorizo === 'dr';
return r;
''')

    # ---------- Pasar el tope de descuento, en una cotización ----------
    # Lucía cotiza siete polos con 15 % de descuento (su tope es 10 %): la nota no promete una autorización, se guarda
    # sin pedir nada y queda a su nombre, con el 15 %
    COT = r'''
await como('lc'); C.ir('cotizacion-nueva'); await pausa(600);
await clic('#q-elegir'); await escribir('#qc-q', 'Ram'); await clic('#qc-lista [data-cli]');
await escribir('#q-buscar', 'polo'); await clic('#q-sug .sugerencia');
const cs = [...document.querySelectorAll('#q-lineas [data-l="0"] .celda-input')]; cs[0].value = '7'; cs[0].dispatchEvent(new Event('input', { bubbles: true }));
const dq = document.querySelector('#q-desc'); dq.value = '15'; dq.dispatchEvent(new Event('change', { bubbles: true })); await pausa(350);
window.__x = { nota: txt('#q-desc-nota'), pantalla: SC.limpio(document.getElementById('contenido')), n: C.E.gestion.cotizaciones.length };
await clic('#q-resumen [data-accion="q-guardar"]', 600);
window.__x.pide = TR.pide(); window.__x.dlg = TR.dialogo();
'''
    caja('tr-caja-pasar-tope-cot-apagada', COT, r'''
const x = window.__x, q = C.E.gestion.cotizaciones[0] || {}, despues = SC.limpio(document.getElementById('contenido'));
const r = { pide: x.pide, nota: x.nota, promete: TRC.promete(x.nota + ' ' + x.pantalla).concat(TRC.promete(despues)), n: C.E.gestion.cotizaciones.length - x.n,
  q: { id: q.id, desc: q.descPct, autorizo: q.autorizo || null, vendedor: q.vendedor } };
r.ok = !x.pide && !r.promete.length && /Pasa su tope de 10/.test(x.nota || '') && r.n === 1 && q.descPct === 0.15 && !q.autorizo && q.vendedor === 'lc';
return r;
''', ruta='inicio')

    # «Queda anotado a su nombre» se cumple también aquí (arreglo del 9-dic-2026): el historial de la cotización dice
    # que Lucía pasó su tope, con las dos cifras, a su nombre, y la ficha lo muestra
    caja('tr-caja-pasar-tope-cot-anotado', COT + r'''
await pausa(300);
window.__x.ficha = [...document.querySelectorAll('section[aria-labelledby=t-hist] li')].map(SC.limpio);
''', r'''
const x = window.__x, q = C.E.gestion.cotizaciones[0] || {}, h = (q.historial || []).map(k => ({ t: k.texto, q: k.quien })), t = h.filter(k => /tope/i.test(k.t));
const r = { pide: x.pide, nota: x.nota, q: { id: q.id, desc: q.descPct, autorizo: q.autorizo || null, vendedor: q.vendedor }, hist: h, ficha: (x.ficha || []).filter(f => /tope/i.test(f)) };
r.ok = !x.pide && /queda anotado a su nombre/.test(x.nota || '') && q.descPct === 0.15 && !q.autorizo && q.vendedor === 'lc'
  && t.length === 1 && t[0].t === 'Pasó su tope de 10%: descuento de 15% en la cotización' && t[0].q === 'lc' && !h.some(k => /autoriz/i.test(k.t))
  && r.ficha.length === 1 && /^Pasó su tope de 10%: descuento de 15% en la cotización\s*Lucía Cáceres,/.test(r.ficha[0]);
return r;
''', ruta='inicio')

    # La cotización a medio armar que se guarda sola al abrir otra también lo dice: Lucía deja la suya con 15 % sin
    # guardar y abre para cambiar un borrador suyo. La que tenía a medias queda guardada, con «pasó su tope» a su nombre
    ARMAR = COT[:COT.index("await clic('#q-resumen")]
    caja('tr-caja-pasar-tope-cot-a-medias', ARMAR + r'''
const otra = C.E.gestion.cotizaciones.find(q => q.vendedor === 'lc' && q.situacion === 'borrador');
window.__x.otra = otra.id;
location.hash = '#cotizacion-' + otra.id; await pausa(700);
await clic('[data-accion="cot-editar"]', 700);
window.__x.aviso = SC.aviso();
''', r'''
const x = window.__x, q = C.E.gestion.cotizaciones[0] || {}, h = (q.historial || []).map(k => ({ t: k.texto, q: k.quien }));
const r = { aviso: x.aviso, n: C.E.gestion.cotizaciones.length - x.n, q: { id: q.id, desc: q.descPct, autorizo: q.autorizo || null, vendedor: q.vendedor }, hist: h };
r.ok = r.n === 1 && q.id !== x.otra && /quedó guardada como/.test(x.aviso || '') && q.descPct === 0.15 && !q.autorizo && q.vendedor === 'lc'
  && h.some(k => k.t === 'Creada' && k.q === 'lc') && h.filter(k => /tope/i.test(k.t)).length === 1
  && h.some(k => k.t === 'Pasó su tope de 10%: descuento de 15% en la cotización' && k.q === 'lc');
return r;
''', ruta='inicio')

    # Guardarla otra vez no lo repite, y otra cifra sí queda dicha: Lucía abre su cotización para cambiarla y la guarda
    # igual (sigue una sola línea del tope); después sube el descuento a 20 % y el historial lo dice, también a su nombre
    caja('tr-caja-pasar-tope-cot-otra-vez', COT + r'''
await pausa(300);
const q = C.E.gestion.cotizaciones[0], topes = () => q.historial.filter(k => /tope/i.test(k.texto)).map(k => k.texto);
window.__x.uno = topes();
await clic('[data-accion="cot-editar"]', 700);
await clic('#q-resumen [data-accion="q-guardar"]', 700);
window.__x.dos = topes();
await clic('[data-accion="cot-editar"]', 700);
const d2 = document.querySelector('#q-desc'); d2.value = '20'; d2.dispatchEvent(new Event('change', { bubbles: true })); await pausa(350);
await clic('#q-resumen [data-accion="q-guardar"]', 700);
window.__x.tres = topes(); window.__x.desc = q.descPct; window.__x.hist = q.historial.map(k => ({ t: k.texto, q: k.quien }));
''', r'''
const x = window.__x, uno = 'Pasó su tope de 10%: descuento de 15% en la cotización', otro = 'Pasó su tope de 10%: descuento de 20% en la cotización';
const r = { pide: x.pide, uno: x.uno, dos: x.dos, tres: x.tres, desc: x.desc, hist: x.hist };
r.ok = !x.pide && x.desc === 0.2 && x.uno.join('|') === uno && x.dos.join('|') === uno && x.tres.join('|') === uno + '|' + otro
  && x.hist.filter(k => k.t === 'Cambió la cotización').length === 2 && x.hist.every(k => k.q === 'lc') && !x.hist.some(k => /autoriz/i.test(k.t));
return r;
''', ruta='inicio')

    # ---------- La venta que nace de una cotización ----------
    # De la ficha de la cotización a la caja: Lucía marca que ya se la entregó al cliente y la pasa a venta
    A_CAJA = r'''
await pausa(300);
const q = C.E.gestion.cotizaciones[0];
await clic('[data-accion="cot-menu"]', 400);
const item = [...document.querySelectorAll('[role=menuitem]')].find(b => /entregué en mano/.test(SC.limpio(b)));
if (!item) throw new Error('el menú de la cotización no tiene «Ya se la entregué en mano»');
item.click(); await pausa(700);
await clic('[data-accion="cot-pasar"]', 900);
if (document.querySelector('#capas #cp-hay')) await clic('#capas #cp-hay', 900);
if (document.querySelector('#capas #cp-ok')) await clic('#capas #cp-ok', 900);
window.__x.cot = { id: q.id, desc: q.descPct, autorizo: q.autorizo || null, hist: q.historial.map(k => k.texto) };
'''
    COBRAR = r'''
const b = C.E.borradores.venta || { lineas: [] };
window.__x.caja = { cotizacion: b.cotizacion, vendedor: b.vendedor, lineas: b.lineas.map(l => ({ p: l.p, cant: l.cant, precio: l.precio, lista: C.precioVar(C.producto(l.p), l.v), desc: l.desc || 0, autorizo: l.autorizo || null })) };
if (b.lineas.length) { const v = await TRC.cobrar(); window.__x.venta = { vendedor: v.vendedor, hist: TRC.hist(v.id) }; }
'''
    # Lucía cotiza dos polos con 15 %, se la entrega al cliente, la pasa a la caja y la cobra. El descuento llega
    # repartido a la venta, y su historial dice una vez que pasó su tope, con el descuento que cotizó y a su nombre. El
    # precio es el de la lista: nadie lo cambió, y el historial no dice que lo cambiaron
    caja('tr-caja-pasar-tope-cot-venta', COT.replace("cs[0].value = '7'", "cs[0].value = '2'") + A_CAJA + COBRAR, r'''
const x = window.__x, c = x.caja || { lineas: [] }, v = x.venta || {}, h = v.hist || [], l = c.lineas[0] || {};
const r = { pide: x.pide, cot: x.cot, caja: c, venta: v };
r.ok = !x.pide && x.cot.desc === 0.15 && !x.cot.autorizo && c.cotizacion === x.cot.id && c.vendedor === 'lc' && c.lineas.length === 1
  && l.p === 'polo-basico' && l.cant === 2 && l.precio === l.lista && Math.abs(l.desc / (l.precio * l.cant) - 0.15) < 0.0005 && !l.autorizo && v.vendedor === 'lc'
  && h.filter(k => /tope/i.test(k.t)).length === 1 && h.some(k => k.t === 'Pasó su tope de 10%: descuento de 15% en la cotización ' + x.cot.id && k.q === 'lc')
  && h.some(k => k.t === 'Viene de la cotización ' + x.cot.id) && !h.some(k => /autoriz/i.test(k.t)) && !h.some(k => /^Cambió el precio/.test(k.t));
return r;
''', ruta='inicio')

    # El precio por mayor que puso la cotización no es un descuento de quien vende: Lucía cotiza siete polos, que
    # salen al precio por mayor (más de 10 % debajo de la lista), con 5 % de descuento, dentro de su tope. Ni la
    # cotización ni la venta dicen que pasó su tope, y la venta no dice que ella cambió el precio
    caja('tr-caja-cot-venta-por-mayor', COT.replace("dq.value = '15'", "dq.value = '5'") + A_CAJA + COBRAR, r'''
const x = window.__x, c = x.caja || { lineas: [] }, v = x.venta || {}, h = v.hist || [], l = c.lineas[0] || {};
const r = { pide: x.pide, nota: x.nota, cot: x.cot, caja: c, venta: v, baja: l.lista ? 1 - l.precio / l.lista : null };
r.ok = !x.pide && x.cot.desc === 0.05 && !x.cot.autorizo && !x.cot.hist.some(t => /tope/i.test(t)) && c.cotizacion === x.cot.id && c.vendedor === 'lc'
  && c.lineas.length >= 1 && c.lineas.every(k => k.p === 'polo-basico' && k.precio < k.lista && k.desc > 0 && !k.autorizo) && r.baja > 0.1 && v.vendedor === 'lc'
  && h.some(k => k.t === 'Viene de la cotización ' + x.cot.id) && !h.some(k => /tope|autoriz/i.test(k.t)) && !h.some(k => /^Cambió el precio/.test(k.t));
return r;
''', ruta='inicio')

    # Lo que se cambia en la caja cuenta como en cualquier venta: la cotización de dos polos va sin descuento, y ya en la
    # caja Lucía le pone a la prenda 50 % de descuento. El historial de la venta dice que pasó su tope en esa prenda
    caja('tr-caja-cot-venta-descuento-en-caja', COT.replace("cs[0].value = '7'", "cs[0].value = '2'").replace("dq.value = '15'", "dq.value = '0'") + A_CAJA + r'''
await SC.toque('[data-accion=pdv-linea][data-i="0"]', 500);
const l0 = C.E.borradores.venta.lineas[0];
await SC.poner('#ln-desc', String(Math.round(l0.precio * l0.cant * 50) / 100));
await SC.toque('#ln-ok', 600);
window.__x.pide2 = TR.pide();
''' + COBRAR, r'''
const x = window.__x, c = x.caja || { lineas: [] }, v = x.venta || {}, h = v.hist || [], l = c.lineas[0] || {};
const r = { pide: x.pide, pide2: x.pide2, cot: x.cot, caja: c, venta: v };
r.ok = !x.pide && !x.pide2 && x.cot.desc === 0 && !x.cot.hist.some(t => /tope/i.test(t)) && c.cotizacion === x.cot.id && c.vendedor === 'lc' && c.lineas.length === 1
  && l.cant === 2 && l.precio === l.lista && Math.abs(l.desc / (l.precio * l.cant) - 0.5) < 0.0005 && v.vendedor === 'lc'
  && h.filter(k => /tope/i.test(k.t)).length === 1 && h.some(k => k.t === 'Pasó su tope de 10%: descuento de 50% en Polo básico de algodón' && k.q === 'lc')
  && !h.some(k => /autoriz/i.test(k.t)) && !h.some(k => /^Cambió el precio/.test(k.t));
return r;
''', ruta='inicio')

    # El precio que sí se cambió a mano en la cotización sigue quedando anotado en la venta, con las dos cifras y a
    # nombre de quien vendió: Lucía cotiza dos polos a S/ 20.00 cada uno, sin descuento, la pasa a la caja y la cobra
    caja('tr-caja-cot-venta-precio-a-mano', COT.replace("cs[0].value = '7'", "cs[0].value = '2'").replace("dq.value = '15'", "dq.value = '0'")
         .replace("window.__x = { nota:", "const pq = document.querySelector('#q-precio-0'); pq.value = '20'; pq.dispatchEvent(new Event('change', { bubbles: true })); await pausa(350);\nwindow.__x = { nota:") + A_CAJA + COBRAR, r'''
const x = window.__x, c = x.caja || { lineas: [] }, v = x.venta || {}, h = v.hist || [], l = c.lineas[0] || {};
const r = { pide: x.pide, cot: x.cot, caja: c, venta: v };
r.ok = !x.pide && x.cot.desc === 0 && c.cotizacion === x.cot.id && c.vendedor === 'lc' && c.lineas.length === 1 && l.cant === 2 && l.precio === 20 && l.lista > 20 && !l.desc
  && v.vendedor === 'lc' && h.filter(k => /^Cambió el precio/.test(k.t)).length === 1
  && h.some(k => /^Cambió el precio de Polo básico de algodón: de S\/\s*29\.90 a S\/\s*20\.00$/.test(k.t) && k.q === 'lc') && !h.some(k => /autoriz/i.test(k.t));
return r;
''', ruta='inicio')

    # ---------- La cotización de una persona y la venta de otra ----------
    # Otra persona sigue con la misma cotización: entra y abre su ficha
    def sigue(quien):
        return "await como('%s'); await pausa(300); C.ir('cotizacion-' + C.E.gestion.cotizaciones[0].id); C.resolver(); await pausa(700);\n" % quien
    DOS_POLOS = COT.replace("cs[0].value = '7'", "cs[0].value = '2'")
    PERSONAS = r'''
const x = window.__x, c = x.caja || { lineas: [] }, v = x.venta || {}, h = v.hist || [], l = c.lineas[0] || {};
const q = C.E.gestion.cotizaciones.find(k => k.id === (x.cot || {}).id) || {}, hq = (q.historial || []).map(k => ({ t: k.texto, q: k.quien }));
const topes = { lc: C.topeDescuento(C.miembro('lc').rol), dr: C.topeDescuento(C.miembro('dr').rol) };
const r = { pide: x.pide, topes: topes, cot: { id: q.id, vendedor: q.vendedor, desc: q.descPct, autorizo: q.autorizo || null, hist: hq }, caja: c, venta: v };
const base = !x.pide && topes.lc === 0.1 && topes.dr == null && q.descPct === 0.15 && !q.autorizo && c.cotizacion === q.id && c.lineas.length === 1 && l.cant === 2
  && Math.abs(l.desc / (l.precio * l.cant) - 0.15) < 0.0005 && !l.autorizo && h.some(k => k.t === 'Viene de la cotización ' + q.id) && !h.some(k => /autoriz/i.test(k.t));
'''
    # El descuento que cotizó quien no tiene tope no se le anota a quien vende: Diego, el encargado, cotiza dos polos
    # con 15 % y pasa la cotización a la caja, donde vende Lucía (su tope es 10 %), como viene en los datos de ejemplo.
    # La venta queda a nombre de Lucía, y ni la cotización ni la venta dicen que alguien pasó su tope: ella no puso
    # ese descuento
    caja('tr-caja-cot-venta-de-otro', DOS_POLOS.replace("await como('lc');", "await como('dr');") + A_CAJA + COBRAR, PERSONAS + r'''
r.ok = base && q.vendedor === 'dr' && !hq.some(k => /tope/i.test(k.t)) && c.vendedor === 'lc' && v.vendedor === 'lc' && !h.some(k => /tope/i.test(k.t));
return r;
''', ruta='inicio')

    # Y al revés, quien pasó su tope en la cotización queda dicho en la venta aunque la venda otra persona: Lucía cotiza
    # con 15 %, y Diego la pasa a la caja, toca su nombre en «¿Quién vende ahora?» y la cobra. La venta es de Diego, y
    # su historial dice que Lucía pasó su tope en esa cotización, a nombre de Lucía
    caja('tr-caja-cot-venta-la-vende-otro', DOS_POLOS + sigue('dr') + A_CAJA + r'''
await clic('#pdv-quien', 500);
await clic('#capas .pdv-persona[data-id="dr"]', 700);
''' + COBRAR, PERSONAS + r'''
r.ok = base && q.vendedor === 'lc' && hq.filter(k => /tope/i.test(k.t)).length === 1 && c.vendedor === 'dr' && v.vendedor === 'dr'
  && h.filter(k => /tope/i.test(k.t)).length === 1 && h.some(k => k.t === 'Pasó su tope de 10%: descuento de 15% en la cotización ' + q.id && k.q === 'lc');
return r;
''', ruta='inicio')

    # Vale quien la guardó al final, como con la autorización: Lucía cotiza con 15 % (queda dicho en la cotización),
    # Diego la abre y la guarda con el mismo descuento, y Lucía la pasa a la caja y la cobra. El encargado dejó ese
    # descuento: la venta no dice que Lucía pasó su tope. El historial de la cotización conserva lo que pasó
    caja('tr-caja-cot-venta-otro-la-guardo', DOS_POLOS + sigue('dr') + r'''
await clic('[data-accion="cot-editar"]', 700);
await clic('#q-resumen [data-accion="q-guardar"]', 700);
window.__x.pide = window.__x.pide || TR.pide();
''' + sigue('lc') + A_CAJA + COBRAR, PERSONAS + r'''
r.ok = base && q.vendedor === 'lc' && hq.filter(k => /tope/i.test(k.t)).length === 1 && hq.some(k => k.t === 'Pasó su tope de 10%: descuento de 15% en la cotización' && k.q === 'lc')
  && hq.some(k => k.t === 'Cambió la cotización' && k.q === 'dr') && c.vendedor === 'lc' && v.vendedor === 'lc' && !h.some(k => /tope/i.test(k.t));
return r;
''', ruta='inicio')

    # Prendida, la venta que nace de una cotización autorizada dice quién autorizó el descuento y no dice además que
    # alguien «pasó su tope»: Diego autoriza el 15 % de Lucía al guardar la cotización, y ella la pasa a la caja y la cobra
    caja('tr-caja-cot-venta-autorizada', "TR.prender(['pasar-tope']);\n" + DOS_POLOS + r'''
if (window.__x.pide) await PN.tocar('dr', 700);
''' + A_CAJA + COBRAR, r'''
const x = window.__x, c = x.caja || { lineas: [] }, v = x.venta || {}, h = v.hist || [], l = c.lineas[0] || {};
const r = { pide: x.pide, cot: x.cot, caja: c, venta: v };
r.ok = x.pide && x.cot.desc === 0.15 && x.cot.autorizo === 'dr' && !x.cot.hist.some(t => /Pasó su tope/.test(t)) && c.cotizacion === x.cot.id && c.vendedor === 'lc'
  && c.lineas.length === 1 && l.autorizo === 'dr' && v.vendedor === 'lc' && h.filter(k => /autorizado por/.test(k.t)).length === 1
  && h.some(k => /^Descuento sobre el tope.*, autorizado por Diego Ramos$/.test(k.t) && k.q === 'lc') && !h.some(k => /Pasó su tope/.test(k.t));
return r;
''', ruta='inicio')

    # Prendida: la nota dice que al guardar se pide la autorización; sale el diálogo sin teclado, Diego toca su nombre y
    # la cotización queda con el 15 % autorizado por él, a nombre de Lucía (y no dice además que «pasó su tope»)
    caja('tr-caja-pasar-tope-cot-prendida', "TR.prender(['pasar-tope']);\n" + COT + r'''
if (window.__x.pide) await PN.tocar('dr', 700);
''', r'''
const x = window.__x, q = C.E.gestion.cotizaciones[0] || {}, d = x.dlg || {};
const r = { pide: x.pide, dlg: d, nota: x.nota, n: C.E.gestion.cotizaciones.length - x.n, q: { id: q.id, desc: q.descPct, autorizo: q.autorizo || null, vendedor: q.vendedor, hist: (q.historial || []).map(h => h.texto) } };
r.ok = x.pide && (d.gente || []).indexOf('dr') >= 0 && (d.gente || []).indexOf('lc') < 0 && !d.teclado && /se pide la autorización/.test(x.nota || '')
  && r.n === 1 && q.descPct === 0.15 && q.autorizo === 'dr' && q.vendedor === 'lc' && r.q.hist.some(t => /autorizado por Diego/.test(t))
  && !r.q.hist.some(t => /Pasó su tope/.test(t));
return r;
''', ruta='inicio')

    # ---------- Anular una venta ----------
    # Lucía anula una venta pagada de hoy: el panel no dice con qué se anula, nadie le pide nada y la venta queda
    # anulada, con el motivo y a su nombre
    ANULAR = r'''
await como('lc'); await pausa(300);
const id = location.hash.replace('#venta-', '');
await TRC.menuVenta('Anular la venta');
window.__x = { id: id, panel: SC.texto(), h: C.venta(id).historial.length };
await escribir('#motivo-anular', 'Prueba tr: se cobró dos veces');
await clic('[data-accion="anular-ok"]', 700);
window.__x.pide = TR.pide(); window.__x.dlg = TR.dialogo();
'''
    caja('tr-caja-anular-apagada', ANULAR, r'''
const x = window.__x, v = C.venta(x.id), h = TRC.hist(x.id, x.h), a = h.find(k => /^Anulada:/.test(k.t)) || {};
const r = { pide: x.pide, promete: TRC.promete(x.panel), anulada: !!v.anulada, anulacion: a };
r.ok = !x.pide && !r.promete.length && r.anulada && a.t === 'Anulada: Prueba tr: se cobró dos veces' && a.q === 'lc';
return r;
''', ruta='venta-ejemplo-pagada')

    caja('tr-caja-anular-prendida', "TR.prender(['anular']);\n" + ANULAR + r'''
if (window.__x.pide) await PN.tocar('dr', 800);
''', r'''
const x = window.__x, v = C.venta(x.id), d = x.dlg || {}, h = TRC.hist(x.id, x.h), a = h.find(k => /^Anulada:/.test(k.t)) || {};
const r = { pide: x.pide, dlg: d, panel: x.panel.slice(0, 400), anulada: !!v.anulada, anulacion: a };
r.ok = x.pide && (d.gente || []).indexOf('dr') >= 0 && (d.gente || []).indexOf('lc') < 0 && !d.teclado
  && /Anular se hace con el visto bueno del encargado/.test(x.panel) && r.anulada && /^Anulada: Prueba tr: se cobró dos veces\. Autorizó Diego/.test(a.t || '') && a.q === 'lc';
return r;
''', ruta='venta-ejemplo-pagada')

    # ---------- Devolver dinero ----------
    # Lucía devuelve una prenda de una venta pagada de hoy y le da su dinero al cliente: sin pedir nada, la devolución
    # queda hecha y a su nombre
    DEVOLVER = r'''
await como('lc'); await pausa(300);
const id = location.hash.replace('#venta-', ''), v0 = C.venta(id);
await TRC.menuVenta('Devolver o cambiar');
await clic('#capas [data-d="1"][data-i="0"]', 300); await clic('#capas [data-modo="dinero"]', 400);
window.__x = { id: id, panel: SC.texto(), h: v0.historial.length, dev: (v0.devoluciones || []).length, cobros: v0.cobros.length, fuera: -C.diasHasta(v0.fecha) > C.regla('plazo-cambios') };
await clic('#ok-dev', 800);
window.__x.pide = TR.pide(); window.__x.dlg = TR.dialogo();
'''
    caja('tr-caja-devolver-dinero-apagada', DEVOLVER, r'''
const x = window.__x, v = C.venta(x.id), h = TRC.hist(x.id, x.h), dev = v.cobros.slice(x.cobros).filter(c => c.tipo === 'devolucion');
const r = { pide: x.pide, fuera: x.fuera, promete: TRC.promete(x.panel), devoluciones: (v.devoluciones || []).length - x.dev, dinero: dev.map(c => c.monto), hist: h };
r.ok = !x.pide && !x.fuera && !r.promete.length && r.devoluciones === 1 && dev.length === 1 && dev[0].monto < 0
  && h.some(k => /^Devolvieron 1 prenda/.test(k.t) && k.q === 'lc') && !h.some(k => /autoriz/i.test(k.t));
return r;
''', ruta='venta-ejemplo-pagada')

    caja('tr-caja-devolver-dinero-prendida', "TR.prender(['devolver-dinero']);\n" + DEVOLVER + r'''
if (window.__x.pide) await PN.tocar('dr', 900);
''', r'''
const x = window.__x, v = C.venta(x.id), d = x.dlg || {}, h = TRC.hist(x.id, x.h);
const r = { pide: x.pide, dlg: d, panel: x.panel.slice(0, 500), devoluciones: (v.devoluciones || []).length - x.dev, hist: h };
r.ok = x.pide && !x.fuera && (d.gente || []).indexOf('dr') >= 0 && (d.gente || []).indexOf('lc') < 0 && !d.teclado
  && /Devolver dinero se hace con el visto bueno del encargado/.test(x.panel) && r.devoluciones === 1
  && h.some(k => /^La devolución de dinero la autorizó Diego/.test(k.t) && k.q === 'lc');
return r;
''', ruta='venta-ejemplo-pagada')

    # ---------- Aceptar un cambio fuera de plazo ----------
    # Lucía cambia de talla una prenda de una venta que ya pasó el plazo: el aviso dice que pasó el plazo, sin prometer
    # una autorización; nadie le pide nada y el cambio queda hecho, anotado fuera de plazo y a su nombre
    FUERA = r'''
await como('lc');
const vj = TRC.vieja(), v0 = C.venta(vj.id);
location.hash = '#venta-' + vj.id; await pausa(800);
await TRC.menuVenta('Devolver o cambiar');
await clic('#capas [data-d="1"][data-i="' + vj.i + '"]', 400);
window.__x = { id: vj.id, panel: SC.texto(), h: v0.historial.length, cambios: (v0.cambios || []).length, dias: -C.diasHasta(v0.fecha) };
await clic('#ok-dev', 800);
window.__x.pide = TR.pide(); window.__x.dlg = TR.dialogo();
'''
    caja('tr-caja-cambio-fuera-plazo-apagada', FUERA, r'''
const x = window.__x, v = C.venta(x.id), h = TRC.hist(x.id, x.h), plazo = C.regla('plazo-cambios');
const r = { pide: x.pide, dias: x.dias, promete: TRC.promete(x.panel), avisa: /pasó el plazo de 7 días para cambios/.test(x.panel), cambios: (v.cambios || []).length - x.cambios, hist: h };
r.ok = !x.pide && x.dias > plazo && !r.promete.length && r.avisa && r.cambios === 1
  && h.some(k => k.t === 'Fuera del plazo de 7 días' && k.q === 'lc') && h.some(k => /^Cambió 1 /.test(k.t) && k.q === 'lc');
return r;
''', ruta='inicio')

    caja('tr-caja-cambio-fuera-plazo-prendida', "TR.prender(['cambio-fuera-plazo']);\n" + FUERA + r'''
if (window.__x.pide) await PN.tocar('dr', 900);
''', r'''
const x = window.__x, v = C.venta(x.id), d = x.dlg || {}, h = TRC.hist(x.id, x.h);
const r = { pide: x.pide, dlg: d, panel: x.panel.slice(0, 300), cambios: (v.cambios || []).length - x.cambios, hist: h };
r.ok = x.pide && /aceptar un cambio fuera de plazo/.test(d.texto || '') && (d.gente || []).indexOf('dr') >= 0 && (d.gente || []).indexOf('lc') < 0 && !d.teclado
  && /pasó el plazo de 7 días para cambios\. Puede seguir con el visto bueno del encargado\./.test(x.panel) && r.cambios === 1
  && h.some(k => /^Fuera del plazo de 7 días, autorizado por Diego/.test(k.t) && k.q === 'lc');
return r;
''', ruta='inicio')

    # ---------- Dos autorizaciones seguidas: cada una queda con su persona (arreglo del 9-dic-2026) ----------
    # Lucía devuelve el dinero de una venta que ya pasó el plazo. La tienda pide el visto bueno del encargado para
    # aceptar el cambio fuera de plazo y el de la dueña para devolver dinero: Diego da el primero y Rosa el segundo. El
    # historial dice quién autorizó cada cosa, y ninguna de las dos personas se pierde ni carga con lo de la otra
    DOS = r'''
await como('lc');
const vj = TRC.vieja(), v0 = C.venta(vj.id);
location.hash = '#venta-' + vj.id; await pausa(800);
await TRC.menuVenta('Devolver o cambiar');
await clic('#capas [data-d="1"][data-i="' + vj.i + '"]', 400); await clic('#capas [data-modo="dinero"]', 400);
window.__x = { id: vj.id, h: v0.historial.length, dev: (v0.devoluciones || []).length, dlgs: [] };
await clic('#ok-dev', 800);
'''
    TOCAR = r'''
for (const q of %s) { if (!TR.pide()) break; window.__x.dlgs.push(TR.dialogo()); await PN.tocar(q, 900); }
window.__x.queda = TR.pide();
window.__x.ficha = [...document.querySelectorAll('section[aria-labelledby=t-hist] li')].map(SC.limpio);
'''
    caja('tr-caja-dos-autorizaciones', "TR.prender(['cambio-fuera-plazo']); SC.regla('devolver-dinero', 'autorizar-reservado');\n" + DOS + TOCAR % "['dr', 'rq']", r'''
const x = window.__x, v = C.venta(x.id), h = TRC.hist(x.id, x.h), d = x.dlgs;
const r = { dialogos: d.map(k => ({ texto: k.texto.slice(0, 150), gente: k.gente })), queda: x.queda, devoluciones: (v.devoluciones || []).length - x.dev, hist: h, ficha: (x.ficha || []).filter(f => /autoriz/i.test(f)) };
// La nota de crédito de la devolución guarda un solo nombre: el de quien autorizó devolver el dinero, que es lo que la nota documenta
const n = (C.E.o2.notas || []).filter(k => k.venta === x.id).pop() || {};
r.nota = { id: n.id, quien: n.quien, autorizo: n.autorizo || null, hist: (n.historial || []).map(k => k.texto) };
r.ok = d.length === 2 && !x.queda && /aceptar un cambio fuera de plazo/.test(d[0].texto) && d[0].gente.indexOf('dr') >= 0
  && /Para devolver /.test(d[1].texto) && d[1].gente.indexOf('rq') >= 0 && d[1].gente.indexOf('dr') < 0 && r.devoluciones === 1
  && h.some(k => k.t === 'Fuera del plazo de 7 días, autorizado por Diego Ramos' && k.q === 'lc')
  && h.some(k => k.t === 'La devolución de dinero la autorizó Rosa Quispe' && k.q === 'lc')
  && h.filter(k => /autoriz/i.test(k.t)).length === 2
  && n.quien === 'lc' && n.autorizo === 'rq' && r.nota.hist.some(k => /^Emitida: .*\. Autorizó Rosa Quispe$/.test(k))
  && r.ficha.some(f => /^Fuera del plazo de 7 días, autorizado por Diego Ramos\s*Lucía Cáceres,/.test(f))
  && r.ficha.some(f => /^La devolución de dinero la autorizó Rosa Quispe\s*Lucía Cáceres,/.test(f));
return r;
''', ruta='inicio')

    # Si un paso no pidió nada, no nombra a nadie. Solo el plazo pide: Diego queda en «fuera del plazo» y de la
    # devolución de dinero no se dice quién la autorizó, porque nadie la autorizó
    caja('tr-caja-dos-pasos-solo-plazo', "TR.prender(['cambio-fuera-plazo']);\n" + DOS + TOCAR % "['dr', 'rq']", r'''
const x = window.__x, v = C.venta(x.id), h = TRC.hist(x.id, x.h), d = x.dlgs;
const r = { dialogos: d.map(k => k.texto.slice(0, 150)), queda: x.queda, devoluciones: (v.devoluciones || []).length - x.dev, hist: h };
r.ok = d.length === 1 && !x.queda && /aceptar un cambio fuera de plazo/.test(d[0].texto) && r.devoluciones === 1
  && h.some(k => k.t === 'Fuera del plazo de 7 días, autorizado por Diego Ramos' && k.q === 'lc')
  && h.some(k => /^Devolvieron 1 prenda/.test(k.t) && k.q === 'lc') && h.filter(k => /autoriz/i.test(k.t)).length === 1;
return r;
''', ruta='inicio')

    # Solo devolver dinero pide: «fuera del plazo» queda sin nombre, a cuenta de Lucía, y Diego queda en la devolución
    caja('tr-caja-dos-pasos-solo-dinero', "TR.prender(['devolver-dinero']);\n" + DOS + TOCAR % "['dr', 'rq']", r'''
const x = window.__x, v = C.venta(x.id), h = TRC.hist(x.id, x.h), d = x.dlgs;
const r = { dialogos: d.map(k => k.texto.slice(0, 150)), queda: x.queda, devoluciones: (v.devoluciones || []).length - x.dev, hist: h };
r.ok = d.length === 1 && !x.queda && /Para devolver /.test(d[0].texto) && r.devoluciones === 1
  && h.some(k => k.t === 'Fuera del plazo de 7 días' && k.q === 'lc')
  && h.some(k => k.t === 'La devolución de dinero la autorizó Diego Ramos' && k.q === 'lc') && h.filter(k => /autoriz/i.test(k.t)).length === 1;
return r;
''', ruta='inicio')

    # Lo mismo en la nota de crédito a mano que devuelve dinero (emitir.js): emitir la nota lo autoriza Diego y devolver
    # el dinero, Rosa. La nota queda autorizada por Diego, y la devolución de dinero, por Rosa, en la nota y en la venta
    caja('tr-caja-nota-dos-autorizaciones', r'''
TR.prender(['nota-a-mano']); SC.regla('devolver-dinero', 'autorizar-reservado');
await como('lc'); await pausa(300);
const id = location.hash.replace('#venta-', ''), v0 = C.venta(id);
const x = window.__x = { id: id, h: v0.historial.length, n: (C.E.o2.notas || []).length, cobros: v0.cobros.length, dlgs: [] };
C.notaAMano(id); await pausa(400); await escribir('#o2-nm-monto', '20');
x.panel = SC.texto();
await clic('#o2-nm-ok', 700);
for (const q of ['dr', 'rq']) { if (!TR.pide()) break; x.dlgs.push(TR.dialogo()); await PN.tocar(q, 900); }
x.queda = TR.pide();
x.ficha = [...document.querySelectorAll('section[aria-labelledby=t-hist] li')].map(SC.limpio);
''', r'''
const x = window.__x, v = C.venta(x.id), notas = C.E.o2.notas || [], n = notas[notas.length - 1] || {}, d = x.dlgs;
const hn = (n.historial || []).map(k => ({ t: k.texto, q: k.quien })), hv = TRC.hist(x.id, x.h), dev = v.cobros.slice(x.cobros).filter(c => c.tipo === 'devolucion');
const r = { dialogos: d.map(k => ({ texto: k.texto.slice(0, 150), gente: k.gente })), queda: x.queda, nuevas: notas.length - x.n,
  nota: { id: n.id, venta: n.venta, monto: n.monto, quien: n.quien, autorizo: n.autorizo || null, dinero: n.dinero }, histNota: hn, histVenta: hv, dinero: dev.map(c => c.monto),
  ficha: (x.ficha || []).filter(f => /autoriz/i.test(f)) };
r.ok = d.length === 2 && !x.queda && /emitir una nota de crédito/.test(d[0].texto) && d[0].gente.indexOf('dr') >= 0
  && /Para devolver /.test(d[1].texto) && d[1].gente.indexOf('rq') >= 0 && d[1].gente.indexOf('dr') < 0
  && r.nuevas === 1 && n.venta === x.id && n.monto === 20 && n.quien === 'lc' && n.autorizo === 'dr' && dev.length === 1 && dev[0].monto === -20
  && hn.some(k => /^Emitida: .*\. Autorizó Diego Ramos$/.test(k.t) && k.q === 'lc')
  && hn.some(k => k.t === 'La devolución de dinero la autorizó Rosa Quispe' && k.q === 'lc')
  && hv.some(k => k.t === 'La devolución de dinero la autorizó Rosa Quispe' && k.q === 'lc')
  && !hn.concat(hv).some(k => /Autorizó Rosa|autorizó Diego/.test(k.t))
  && r.ficha.some(f => /^La devolución de dinero la autorizó Rosa Quispe\s*Lucía Cáceres,/.test(f));
return r;
''', ruta='venta-ejemplo-pagada')

    # Un paso que no pidió nada no nombra a nadie: emitir la nota no pide autorización (como viene de fábrica) y
    # devolver el dinero sí. Diego autoriza el dinero. La nota no dice que alguien la autorizó, y la devolución de
    # dinero queda a nombre de Diego, en la nota y en la venta. En la ficha de la nota tampoco sale «autorizó»
    caja('tr-caja-nota-solo-dinero', r'''
TR.prender(['devolver-dinero']);
await como('lc'); await pausa(300);
const id = location.hash.replace('#venta-', ''), v0 = C.venta(id);
const x = window.__x = { id: id, h: v0.historial.length, n: (C.E.o2.notas || []).length, cobros: v0.cobros.length, dlgs: [], notaRegla: C.regla('nota-a-mano') };
C.notaAMano(id); await pausa(400); await escribir('#o2-nm-monto', '20');
await clic('#o2-nm-ok', 700);
for (const q of ['dr', 'rq']) { if (!TR.pide()) break; x.dlgs.push(TR.dialogo()); await PN.tocar(q, 900); }
x.queda = TR.pide();
const n = (C.E.o2.notas || [])[(C.E.o2.notas || []).length - 1];
await como('rq'); location.hash = '#nota-' + n.id; await pausa(800);
x.cabecera = SC.limpio(document.querySelector('.enc') || document.getElementById('contenido')).slice(0, 400);
''', r'''
const x = window.__x, v = C.venta(x.id), notas = C.E.o2.notas || [], n = notas[notas.length - 1] || {}, d = x.dlgs;
const hn = (n.historial || []).map(k => ({ t: k.texto, q: k.quien })), hv = TRC.hist(x.id, x.h), dev = v.cobros.slice(x.cobros).filter(c => c.tipo === 'devolucion');
const r = { reglaNota: x.notaRegla, dialogos: d.map(k => ({ texto: k.texto.slice(0, 150), gente: k.gente })), queda: x.queda, nuevas: notas.length - x.n,
  nota: { id: n.id, venta: n.venta, monto: n.monto, quien: n.quien, autorizo: n.autorizo || null, dinero: n.dinero }, histNota: hn, histVenta: hv, dinero: dev.map(c => c.monto), cabecera: x.cabecera };
r.ok = x.notaRegla === 'no' && d.length === 1 && !x.queda && /Para devolver /.test(d[0].texto) && d[0].gente.indexOf('dr') >= 0
  && r.nuevas === 1 && n.venta === x.id && n.monto === 20 && n.quien === 'lc' && !n.autorizo && dev.length === 1 && dev[0].monto === -20
  && hn.some(k => /^Emitida: /.test(k.t) && !/autoriz/i.test(k.t) && k.q === 'lc')
  && hn.some(k => k.t === 'La devolución de dinero la autorizó Diego Ramos' && k.q === 'lc')
  && hv.some(k => k.t === 'La devolución de dinero la autorizó Diego Ramos' && k.q === 'lc')
  && hn.concat(hv).filter(k => /autoriz/i.test(k.t)).length === 2
  && /La emitió Lucía Cáceres\./.test(x.cabecera) && !/, autorizó /.test(x.cabecera);
return r;
''', ruta='venta-ejemplo-pagada')

    # ---------- Dar una prenda de regalo ----------
    # Lucía da un polo de regalo: el panel dice que queda anotado a su nombre, el botón es «Dar de regalo», nadie le
    # pide nada y la prenda va a precio 0 con su motivo, a su nombre
    REGALO = r'''
await SC.quien('lc');
await TRC.linea();
await SC.toque('#ln-regalo', 500);
window.__x = { panel: SC.texto(), boton: SC.limpio(document.querySelector('#rg-ok')) };
await SC.toque('#capas [data-motivo]', 200);
await SC.toque('#rg-ok', 600);
window.__x.pide = TR.pide(); window.__x.dlg = TR.dialogo();
'''
    caja('tr-caja-regalo-apagada', REGALO, r'''
const x = window.__x, l = C.E.borradores.venta.lineas[0] || {}, g = l.regalo || {};
const r = { pide: x.pide, boton: x.boton, promete: TRC.promete(x.panel), precio: l.precio, regalo: g, aviso: SC.aviso() };
r.ok = !x.pide && !r.promete.length && x.boton === 'Dar de regalo' && l.precio === 0 && !!g.motivo && g.quien === 'lc' && !g.autorizo
  && /^Va de regalo: /.test(r.aviso) && !/Autorizó/.test(r.aviso);
return r;
''')

    caja('tr-caja-regalo-prendida', "TR.prender(['regalo']);\n" + REGALO + r'''
if (window.__x.pide) await PN.tocar('dr', 600);
''', r'''
const x = window.__x, l = C.E.borradores.venta.lineas[0] || {}, g = l.regalo || {}, d = x.dlg || {};
const r = { pide: x.pide, dlg: d, boton: x.boton, panel: x.panel.slice(0, 400), regalo: g, aviso: SC.aviso() };
r.ok = x.pide && (d.gente || []).indexOf('dr') >= 0 && (d.gente || []).indexOf('lc') < 0 && !d.teclado
  && /da su visto bueno/.test(x.panel) && x.boton === 'Pedir autorización' && l.precio === 0 && g.quien === 'lc' && g.autorizo === 'dr' && /Autorizó Diego/.test(r.aviso);
return r;
''')

    # Al cobrar, el regalo queda en el historial de la venta con su motivo y lo que vale, a nombre de Lucía, sin
    # «Autorizó». Y un regalo no es un descuento sobre el tope: tiene su regla y su línea, y el historial no habla del tope
    caja('tr-caja-regalo-anotado', r'''
await SC.quien('lc');
await TRC.linea(); C.cerrarTodo(); await SC.pausa(250);
await SC.toque('[data-accion=pdv-mas][data-i="0"]', 300);
await SC.toque('[data-accion=pdv-linea][data-i="0"]', 500);
await SC.toque('#ln-regalo', 500);
await SC.toque('#capas [data-motivo]', 200);
await SC.toque('#rg-ok', 600);
window.__x = { pide: TR.pide() };
if (!window.__x.pide) {
  const v = await TRC.cobrar();
  window.__x.venta = { vendedor: v.vendedor, lineas: v.lineas.map(l => ({ cant: l.cant, precio: l.precio, regalo: l.regalo ? l.regalo.motivo : null })), hist: TRC.hist(v.id) };
}
''', r'''
const x = window.__x, v = x.venta || {}, h = v.hist || [], ls = v.lineas || [];
const r = { pide: x.pide, venta: v };
r.ok = !x.pide && v.vendedor === 'lc' && ls.length === 2 && ls.some(l => l.regalo && l.precio === 0 && l.cant === 1) && ls.some(l => !l.regalo && l.precio > 0 && l.cant === 1)
  && h.some(k => /^De regalo: 1 prenda de Polo básico de algodón, .+\. Vale S\/\s*29\.90$/.test(k.t) && k.q === 'lc')
  && !h.some(k => /autoriz|tope/i.test(k.t));
return r;
''')

    # ---------- Sacar dinero de la caja ----------
    # Lucía saca S/ 150 de la caja de Gamarra (la regla pedía desde S/ 100): el formulario no promete nada, nadie le pide
    # nada y la salida queda a su nombre, sin «Lo autorizó»
    SALIDA = r'''
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('salida', { monto: '150', motivo: 'retiro', persona: 'rq', ok: false });
window.__x = { form: SC.texto() };
await SC.toque('#sc-ok', 750);
window.__x.pide = TR.pide(); window.__x.dlg = TR.dialogo();
'''
    caja('tr-caja-salida-autoriza-apagada', SALIDA, r'''
const x = window.__x, a = window.__sc, m = SC.ultimo(), f = SC.filas();
const r = { pide: x.pide, promete: TRC.promete(x.form), n: SC.cuantos() - a.n, mov: m, dCaja: SC.r2(SC.saldo('caja-gam') - a.gam), filas: f };
r.ok = !x.pide && !r.promete.length && r.n === 1 && m.tipo === 'retiro' && m.quien === 'lc' && !m.autorizo && r.dCaja === -150
  && f.some(t => /Salida: se lo llevó Rosa/.test(t)) && !f.some(t => /Lo autorizó/.test(t));
return r;
''')

    caja('tr-caja-salida-autoriza-prendida', "TR.prender(['salida-autoriza']);\n" + SALIDA + r'''
if (window.__x.pide) await PN.tocar('dr', 800);
''', r'''
const x = window.__x, a = window.__sc, m = SC.ultimo(), f = SC.filas(), d = x.dlg || {};
const r = { pide: x.pide, dlg: d, form: x.form.slice(0, 300), n: SC.cuantos() - a.n, mov: m, filas: f };
r.ok = x.pide && (d.gente || []).indexOf('dr') >= 0 && (d.gente || []).indexOf('lc') < 0 && !d.teclado && /pide el visto bueno del encargado/.test(x.form)
  && r.n === 1 && m.tipo === 'retiro' && m.quien === 'lc' && m.autorizo === 'dr' && f.some(t => /Lo autorizó Diego/.test(t));
return r;
''')

    # Con la regla prendida, una salida menor que el monto no pide nada: el formulario dice desde cuánto se pide, y los
    # S/ 50 de Lucía salen a su nombre, sin «Lo autorizó»
    caja('tr-caja-salida-menor-no-pide', "TR.prender(['salida-autoriza']);\n" + r'''
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('salida', { monto: '50', motivo: 'retiro', persona: 'rq', ok: false });
window.__x = { form: SC.texto(), desde: +C.regla('salida-desde') };
await SC.toque('#sc-ok', 750);
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, a = window.__sc, m = SC.ultimo();
const r = { pide: x.pide, desde: x.desde, form: x.form.slice(0, 220), n: SC.cuantos() - a.n, mov: m };
r.ok = !x.pide && x.desde === 100 && /Desde S\/\s*100\.00 pide el visto bueno del encargado/.test(x.form)
  && r.n === 1 && m.tipo === 'retiro' && m.monto === 50 && m.quien === 'lc' && !m.autorizo;
return r;
''')

    # ---------- El monto de la salida no promete una autorización (arreglo del 9-dic-2026) ----------
    # Con todo de fábrica, la regla del monto no dice que una salida «pide autorización»: dice desde cuánto es grande, y
    # que qué pasa con ella lo dice la regla «Sacar dinero de la caja», que viene en «No se pide, queda anotado». Va
    # justo debajo de ella, y ninguna regla de «La caja» promete una traba mientras todo viene de fábrica. El panel para
    # cambiar el monto lleva el mismo título y la misma nota, y tampoco promete
    caja('tr-caja-salida-desde-no-promete', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
await SC.toque('[data-accion=cambiar-regla][data-id="salida-desde"]', 500);
window.__x = { panel: SC.texto() };
''', r'''
const x = window.__x, f = TR.fila('salida-desde') || {}, arriba = TR.fila('salida-autoriza') || {};
const sec = [...document.querySelectorAll('#contenido section.bloque')].find(s => SC.limpio(s.querySelector('h2')) === 'La caja');
const filas = sec ? [...sec.querySelectorAll('.fila-ajuste.regla')] : [];
const ids = filas.map(k => (k.querySelector('[data-accion=cambiar-regla]') || { dataset: {} }).dataset.id), i = ids.indexOf('salida-desde');
const frase = k => SC.limpio(k.querySelector('.fila-ajuste__texto > b')).replace(/\s*Propuesta$/, '') + '. ' + SC.limpio(k.querySelector('.fila-ajuste__texto > span'));
const promete = filas.map((k, j) => [ids[j], TR.promesas(frase(k))]).filter(k => k[1].length);
const r = { fila: f, arriba: arriba, orden: ids, promete: promete, propias: TR.promesas(f.t + '. ' + f.d).concat(TRC.promete(f.t + '. ' + f.d)),
  panel: (x.panel || '').slice(0, 260), panelPromete: TR.promesas(x.panel).concat(TRC.promete(x.panel)) };
r.ok = !!f.t && !r.propias.length && !/autoriz|\bPIN\b|visto bueno/i.test(f.t + ' ' + f.d) && f.t === 'Desde cuánto una salida de dinero es grande'
  && !!arriba.t && f.d.indexOf('la regla «' + arriba.t + '»') >= 0
  && (x.panel || '').indexOf(f.t) >= 0 && (x.panel || '').indexOf(f.d) >= 0 && !r.panelPromete.length
  && (f.valor || '').replace(/\s+/g, ' ') === 'S/ 100.00' && f.nota === 'Como viene de fábrica' && f.propuesta
  && arriba.valor === 'No se pide, queda anotado' && i > 0 && ids[i - 1] === 'salida-autoriza' && filas.length >= 4 && !promete.length;
return r;
''', ruta='inicio')
