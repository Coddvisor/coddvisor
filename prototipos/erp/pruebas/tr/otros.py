# La prueba «tr», zona «otros»: gastos, puntos y sellos, pedidos, traslados, Inicio y notas de crédito (regla EX-27).
# Lo pidió la fundadora el 9-dic-2026: cada traba viene apagada de fábrica y se prende en «Reglas de su tienda».
# generar.py carga este archivo y llama agregar(escena). Por cada traba:
#   «…-apagada»: alguien sin el permiso hace la acción con todo como viene: no sale «Hace falta una autorización», la
#     acción queda hecha a su nombre y el panel de esa acción no promete la traba (ni PIN, ni visto bueno, ni «lo
#     autoriza», ni autorización).
#   «…-prendida»: con TR.prender() y la misma acción, la misma persona: sale el diálogo, ofrece gente y sin teclado (el
#     PIN viene apagado); al tocar a alguien la acción queda hecha a nombre de los dos.
#   «tr-otros-gasto-autoriza-con-pin»: con el PIN de quien autoriza prendido sale el teclado.

# Las ayudas de esta zona: las frases que prometen una traba en un texto, y la fila de Inicio de un conteo
OT = r'''
window.OT = (function () {
  var MAL = /[^.:\n]*(\bPIN\b|visto bueno|\b(?:lo|la|los|las) autoriza\b|autorizaci[oó]n|otra persona)[^.\n]*/gi;
  function promete(t) {
    return (String(t || '').match(MAL) || []).map(function (f) { return f.trim().slice(0, 160); })
      .filter(function (f, i, l) { return f && l.indexOf(f) === i; });
  }
  // La fila de «Por resolver» que lleva a un conteo: { titulo, texto }. Si los avisos están plegados, los abre
  async function filaConteo(id) {
    var sel = '#casos-resolver a[href="#conteo-' + id + '"]';
    if (!document.querySelector(sel)) { var b = document.querySelector('[data-accion="abrir-grupo"][data-tipo="_otras"]'); if (b) { b.click(); await SC.pausa(350); } }
    var a = document.querySelector(sel);
    return a ? { titulo: SC.limpio(a.querySelector('.tarea__texto > b')), texto: SC.limpio(a.querySelector('.tarea__texto > .chico')) } : null;
  }
  function ultimo(l) { return l && l.length ? l[l.length - 1] : null; }
  // Marca como perdido el aparato de una caja, como lo hace la dueña en «Sedes y cajas», con el código de su correo.
  // Lo que ese aparato guardó sin internet llega a «Por resolver» como un caso que decide el dueño
  async function aparatoPerdido(caja) {
    await SC.ir('ajustes-sedes');
    await SC.toque('[data-accion=caja-perdida][data-id="' + caja + '"]', 600); await SC.toque('#ok-perdido', 600);
    var i = document.querySelector('#dos-codigo input');
    if (!i) throw new Error('no pidió el código');
    i.value = '123456'; i.dispatchEvent(new Event('input', { bubbles: true })); await SC.pausa(700);
  }
  // Cambia una regla como lo hace la dueña: «Cambiar», los pasos en su orden y «Guardar la regla». Cada paso:
  // 'fabrica' toca «Volver al de fábrica», { opcion: texto } elige esa opción y { numero: texto } lo escribe en el campo
  async function regla(id, pasos) {
    var b = document.querySelector('[data-accion=cambiar-regla][data-id="' + id + '"]');
    if (!b) throw new Error('sin regla ' + id);
    b.click(); await SC.pausa(450);
    for (var k = 0; k < pasos.length; k++) {
      var p = pasos[k], el;
      if (p === 'fabrica') {
        el = document.querySelector('#capas [data-fabrica]');
        if (!el) throw new Error('la regla ' + id + ' no ofrece «Volver al de fábrica»');
        el.click();
      } else if (p.opcion) {
        el = [].find.call(document.querySelectorAll('#capas [role=radio]'), function (o) { return SC.limpio(o) === p.opcion; });
        if (!el) throw new Error('la regla ' + id + ' no ofrece «' + p.opcion + '»');
        el.click();
      } else {
        el = document.querySelector('#capas #rg-valor');
        if (!el) throw new Error('la regla ' + id + ' no es de número');
        el.value = p.numero; el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      await SC.pausa(150);
    }
    document.querySelector('#capas [form="form-regla"]').click(); await SC.pausa(500);
  }
  // Devuelve una regla a la fábrica: «Cambiar», «Volver al de fábrica» y «Guardar la regla»
  function volverFabrica(id) { return regla(id, ['fabrica']); }
  return { promete: promete, filaConteo: filaConteo, ultimo: ultimo, aparatoPerdido: aparatoPerdido, regla: regla, volverFabrica: volverFabrica };
})();
'''

# Las reglas de esta zona: en qué grupo salen, su nombre, la opción que las prende (la de antes del 9-dic-2026) y
# cuántas opciones ofrecen. Son tres: la del encargado o el que corresponda, la del dueño y «No se pide». «Dar por
# perdido» ofrece dos: no tiene la del encargado, que no le pediría nada a nadie (vea «tr-otros-dar-por-perdido-opciones»)
REGLAS = [
    ('gasto-autoriza', 'La caja', 'Anotar un gasto grande', 'autorizar', 3),
    ('puntos-a-mano', 'Puntos y sellos', 'Sumar o quitar puntos o sellos a mano', 'autorizar-reservado', 3),
    ('cancelar-pagado', 'Pedidos', 'Cancelar un pedido que ya está pagado', 'autorizar', 3),
    ('traslado-perdida', 'Stock', 'Dar por perdidas las prendas de un traslado', 'autorizar-reservado', 3),
    ('dar-por-perdido', 'Cobros', 'Dar por perdido un cobro o un saldo', 'autorizar-reservado', 2),
    ('nota-a-mano', 'Comprobantes y régimen', 'Emitir una nota de crédito a mano', 'nota-credito', 3),
]


def agregar(escena):
    def esc(nombre, antes, revisar, **extra):
        escena(nombre, OT + '\n' + antes, revisar, **extra)

    # ---------- Las seis reglas, en «Reglas de su tienda» ----------
    # Cada una en su grupo, con su nombre, «No se pide, queda anotado» de fábrica, la etiqueta «Propuesta» y sus
    # opciones: la del encargado o el que corresponda (menos en «Dar por perdido»), la del dueño y «No se pide»
    js_reglas = ', '.join("['%s', '%s', '%s', '%s', %d]" % r for r in REGLAS)
    esc('tr-otros-reglas', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
const reglas = [%s], out = {};
const grupos = PN.grupos();
for (const [id, grupo, t, prende, cuantas] of reglas) {
  const g = grupos.find(x => x.reglas.some(y => y.id === id));
  const f = TR.fila(id), def = C.reglaDef(id);
  out[id] = { grupo: g ? g.titulo : null, t: f && f.t, valor: f && f.valor, nota: f && f.nota, propuesta: f && f.propuesta,
    opciones: f ? await TR.opciones(id) : [], fabrica: def && def.fabrica, prende: def ? C.textoOpcion((def.opciones || []).find(o => o[0] === prende) || ['', '']) : '' };
  out[id].esperado = { grupo: grupo, t: t, cuantas: cuantas };
}
window.__x = out;
''' % js_reglas, r'''
const x = window.__x, mal = Object.keys(x).filter(id => { const y = x[id];
  return y.grupo !== y.esperado.grupo || y.t !== y.esperado.t || y.fabrica !== 'no' || y.valor !== TR.APAGADA || y.nota !== 'Como viene de fábrica'
    || !y.propuesta || y.opciones.length !== y.esperado.cuantas || y.opciones.indexOf(TR.APAGADA) < 0 || !y.prende || y.opciones.indexOf(y.prende) < 0; });
const r = { mal: mal.map(id => id + ': ' + JSON.stringify(x[id])) };
r.ok = !mal.length;
return r;
''')

    # ---------- 1. Un gasto grande (gastos.js) ----------
    # Lucía, vendedora, anota un gasto de S/ 350, más que el monto de Gastos (S/ 300)
    gasto = r'''
await como('lc');
const x = window.__x = { movs: C.E.dinero.mov.length };
await clic('[data-accion=ga-anotar]', 500);
x.panel = SC.texto();
await escribir('#g-monto', '350'); await clic('[data-cat=arreglos]', 150); await clic('#ok-gasto', 700);
x.pide = TR.pide(); x.dialogo = TR.dialogo(); x.sinGuardar = C.E.dinero.mov.length === x.movs;
'''
    hecho_gasto = r'''
const m = OT.ultimo(C.E.dinero.mov); x.n = C.E.dinero.mov.length - x.movs;
x.mov = m ? { tipo: m.tipo, monto: m.monto, quien: m.quien, autorizo: m.autorizo || null } : null; x.aviso = SC.aviso();
'''
    esc('tr-otros-gasto-autoriza-apagada', gasto + hecho_gasto, r'''
const x = window.__x, r = Object.assign({}, x, { promete: OT.promete(x.panel) });
r.ok = !x.pide && x.n === 1 && !!x.mov && x.mov.tipo === 'gasto' && x.mov.monto === 350 && x.mov.quien === 'lc' && !x.mov.autorizo && /^Anotó un gasto/.test(x.aviso) && !r.promete.length;
return r;
''', ruta='gastos')

    esc('tr-otros-gasto-autoriza-prendida', "TR.prender(['gasto-autoriza']);\n" + gasto + r'''
if (x.pide) await PN.tocar('dr', 700);
''' + hecho_gasto, r'''
const x = window.__x, d = x.dialogo || {}, r = Object.assign({}, x);
r.ok = x.pide && x.sinGuardar && (d.gente || []).indexOf('dr') >= 0 && !d.teclado && /visto bueno/.test(x.panel)
  && x.n === 1 && !!x.mov && x.mov.quien === 'lc' && x.mov.autorizo === 'dr';
return r;
''', ruta='gastos')

    # Con el PIN de quien autoriza prendido, al tocar a Diego sale el teclado, y su PIN deja el gasto a nombre de los dos
    esc('tr-otros-gasto-autoriza-con-pin', "TR.prender(['gasto-autoriza', 'pin-autoriza']);\n" + gasto + r'''
if (x.pide) { await PN.tocar('dr', 450); x.teclado = PN.teclado(); for (let k = 0; k < 6; k++) await clic('#capas [data-tecla="1"]', 60); await pausa(800); }
''' + hecho_gasto, r'''
const x = window.__x, d = x.dialogo || {}, r = Object.assign({}, x);
r.ok = x.pide && x.sinGuardar && (d.gente || []).indexOf('dr') >= 0 && !d.teclado && x.teclado && /\bPIN\b/.test(x.panel)
  && x.n === 1 && !!x.mov && x.mov.quien === 'lc' && x.mov.autorizo === 'dr';
return r;
''', ruta='gastos')

    # «Ajustes de gastos»: el monto sigue ahí. Con la regla apagada no promete una autorización: dice que hoy no se pide
    # y lleva a «Reglas de su tienda». Prendida, dice quién lo autoriza
    ajustes = r'''
await como('rq'); await clic('[data-accion=ga-ajustes]', 500);
window.__x = { panel: SC.texto(), rotulo: txt('#capas label[for=ga-tope]'), tope: !!document.querySelector('#ga-tope'), enlace: !!document.querySelector('#capas a[href="#ajustes-reglas"]') };
'''
    esc('tr-otros-gasto-autoriza-ajustes-apagada', ajustes, r'''
const x = window.__x, r = Object.assign({}, x, { promete: OT.promete(x.panel) });
r.ok = x.tope && x.enlace && !r.promete.length && /Reglas de su tienda/.test(x.panel);
return r;
''', ruta='gastos')
    esc('tr-otros-gasto-autoriza-ajustes-prendida', "TR.prender(['gasto-autoriza']);\n" + ajustes, r'''
const x = window.__x, r = Object.assign({}, x);
r.ok = x.tope && /visto bueno/.test(x.rotulo) && /lo autoriza el encargado o el dueño/.test(x.panel) && !/\bPIN\b/.test(x.panel);
return r;
''', ruta='gastos')

    # ---------- 2. Puntos y sellos a mano (fidelidad.js) ----------
    # Diego, encargado, le suma 40 puntos a Patricia. Hasta el 9-dic-2026 lo autorizaba el dueño
    puntos = r'''
await SC.plan('p3'); await como('dr');
const x = window.__x = { n: C.fidelidad().mov.length };
C.acciones['pt-ajustar']({ dataset: { id: 'patricia' } }); await pausa(350);
await escribir('#aj-pts', '40');
x.panel = SC.texto();
await clic('#aj-ok', 600);
x.pide = TR.pide(); x.dialogo = TR.dialogo(); x.sinGuardar = C.fidelidad().mov.length === x.n;
'''
    hecho_puntos = r'''
const m = OT.ultimo(C.fidelidad().mov); x.nuevos = C.fidelidad().mov.length - x.n;
x.mov = m ? { cliente: m.cliente, tipo: m.tipo, puntos: m.puntos, quien: m.quien, autorizo: m.autorizo || null } : null; x.aviso = SC.aviso();
'''
    esc('tr-otros-puntos-a-mano-apagada', puntos + hecho_puntos, r'''
const x = window.__x, r = Object.assign({}, x, { promete: OT.promete(x.panel) });
r.ok = !x.pide && x.nuevos === 1 && !!x.mov && x.mov.cliente === 'patricia' && x.mov.tipo === 'ajuste' && x.mov.puntos === 40 && x.mov.quien === 'dr' && !x.mov.autorizo
  && /^Sumó 40 puntos/.test(x.aviso) && !r.promete.length;
return r;
''', ruta='puntos')
    esc('tr-otros-puntos-a-mano-prendida', "TR.prender(['puntos-a-mano']);\n" + puntos + r'''
if (x.pide) await PN.tocar('rq', 600);
''' + hecho_puntos, r'''
const x = window.__x, d = x.dialogo || {}, r = Object.assign({}, x);
r.ok = x.pide && x.sinGuardar && (d.gente || []).indexOf('rq') >= 0 && (d.gente || []).indexOf('dr') < 0 && !d.teclado && /Lo autoriza el dueño/.test(x.panel) && !/\bPIN\b/.test(x.panel)
  && x.nuevos === 1 && !!x.mov && x.mov.puntos === 40 && x.mov.quien === 'dr' && x.mov.autorizo === 'rq';
return r;
''', ruta='puntos')

    # La tarjeta de sellos: la dueña la elige en «Reglas» del programa, y Diego le da un sello a Carmen
    sellos = r'''
await SC.plan('p3');
await clic('#tab-puntos-reglas'); await clic('[data-accion="se-modo"][data-valor="sellos"]', 400); await clic('#se-modo-ok', 500); await clic('#tab-puntos-clientes', 400);
{ const t0 = document.querySelector('.toast'); if (t0) t0.remove(); }
await como('dr');
const x = window.__x = { n: C.fidelidad().sellos.mov.length };
C.acciones['se-ajustar']({ dataset: { id: 'carmen' } }); await pausa(400);
x.panel = SC.texto();
await clic('#sa-ok', 600);
x.pide = TR.pide(); x.dialogo = TR.dialogo(); x.sinGuardar = C.fidelidad().sellos.mov.length === x.n;
'''
    hecho_sellos = r'''
const m = OT.ultimo(C.fidelidad().sellos.mov); x.nuevos = C.fidelidad().sellos.mov.length - x.n;
x.mov = m ? { cliente: m.cliente, sellos: m.sellos, quien: m.quien, autorizo: m.autorizo || null } : null;
'''
    esc('tr-otros-puntos-a-mano-sellos-apagada', sellos + hecho_sellos, r'''
const x = window.__x, r = Object.assign({}, x, { promete: OT.promete(x.panel) });
r.ok = !x.pide && x.nuevos === 1 && !!x.mov && x.mov.cliente === 'carmen' && x.mov.sellos === 1 && x.mov.quien === 'dr' && !x.mov.autorizo && !r.promete.length;
return r;
''', ruta='puntos')
    esc('tr-otros-puntos-a-mano-sellos-prendida', "TR.prender(['puntos-a-mano']);\n" + sellos + r'''
if (x.pide) await PN.tocar('rq', 600);
''' + hecho_sellos, r'''
const x = window.__x, d = x.dialogo || {}, r = Object.assign({}, x);
r.ok = x.pide && x.sinGuardar && (d.gente || []).indexOf('rq') >= 0 && !d.teclado && /Lo autoriza el dueño/.test(x.panel) && !/\bPIN\b/.test(x.panel)
  && x.nuevos === 1 && !!x.mov && x.mov.quien === 'dr' && x.mov.autorizo === 'rq';
return r;
''', ruta='puntos')

    # Las campañas que regalan vales usan la regla «vale-a-mano» (zona «tienda»). Con esa regla en «no», Diego envía ya
    # una campaña programada con vales: no se le pide nada, y ni la campaña ni el aviso prometen una autorización
    esc('tr-otros-campana-vale-apagada', r'''
await SC.plan('p3'); SC.regla('vale-a-mano', 'no'); await como('dr'); C.resolver(); await pausa(450);
const x = window.__x = { antes: SC.limpio(document.getElementById('contenido')) };
await clic('[data-accion="cm-ya"]', 600);
x.pide = TR.pide(); x.capa = SC.texto(); x.aviso = SC.aviso(); x.despues = SC.limpio(document.getElementById('contenido'));
''', r'''
const x = window.__x, r = { pide: x.pide, aviso: x.aviso, promete: OT.promete(x.antes).concat(OT.promete(x.capa), OT.promete(x.aviso), OT.promete(x.despues)) };
r.ok = !x.pide && !r.promete.length;
return r;
''', ruta='campana-C-0004')

    # ---------- 3. Cancelar un pedido ya pagado (canales.js) ----------
    # Lucía cancela el pedido P-0025, que ya está pagado. Hasta el 9-dic-2026 lo autorizaba el encargado
    pedido = r'''
await SC.plan('p3'); await como('lc');
const x = window.__x = {};
await clic('[data-accion=ped-menu]', 400); await clic(porTexto('#capas [role=menuitem]', 'Cancelar el pedido'), 600);
x.pide = TR.pide(); x.dialogo = TR.dialogo();
'''
    hecho_pedido = r'''
x.titulo = SC.titulo(); x.panel = SC.texto();
if (document.querySelector('#o4-ok-canc')) await clic('#o4-ok-canc', 700);
const p = C.ola4().pedidos.find(y => y.id === 'P-0025'), h = OT.ultimo(p.historial);
x.p = { estado: p.estado, devolver: p.devolver || null, texto: h && h.texto, quien: h && h.quien };
'''
    esc('tr-otros-cancelar-pagado-apagada', pedido + hecho_pedido, r'''
const x = window.__x, r = Object.assign({}, x, { promete: OT.promete(x.panel) });
r.ok = !x.pide && x.titulo === 'Cancelar el pedido P-0025' && x.p.estado === 'cancelado' && !!x.p.devolver && x.p.devolver.monto > 0 && !x.p.devolver.autorizo
  && x.p.quien === 'lc' && /^Canceló el pedido/.test(x.p.texto || '') && !r.promete.length;
return r;
''', ruta='pedido-P-0025')
    esc('tr-otros-cancelar-pagado-prendida', "TR.prender(['cancelar-pagado']);\n" + pedido + r'''
if (x.pide) await PN.tocar('dr', 600);
''' + hecho_pedido, r'''
const x = window.__x, d = x.dialogo || {}, r = Object.assign({}, x);
r.ok = x.pide && (d.gente || []).indexOf('dr') >= 0 && !d.teclado && x.p.estado === 'cancelado' && !!x.p.devolver && x.p.devolver.autorizo === 'dr'
  && x.p.quien === 'lc' && /Lo autorizó Diego Ramos/.test(x.p.texto || '');
return r;
''', ruta='pedido-P-0025')

    # ---------- 4. Dar por perdidas las prendas de un traslado (canales.js) ----------
    # Diego, encargado, resuelve la diferencia del traslado T-0013: lo que faltó se perdió. Hasta el 9-dic-2026 lo
    # autorizaba el dueño
    traslado = r'''
await SC.plan('p3'); await como('dr');
const x = window.__x = {};
await clic('[data-accion=tr-resolver]', 600); await clic('#capas [data-v=perdida]', 300);
x.panel = SC.texto(); x.opcion = SC.limpio(document.querySelector('#capas [data-v=perdida]'));
await clic('#tres-ok', 700);
x.pide = TR.pide(); x.dialogo = TR.dialogo(); x.sinGuardar = !C.traslado('T-0013').resuelto;
'''
    hecho_traslado = r'''
const t = C.traslado('T-0013'); x.resuelto = t.resuelto ? { como: t.resuelto.como, quien: t.resuelto.quien, autorizo: t.resuelto.autorizo || null } : null;
'''
    esc('tr-otros-traslado-perdida-apagada', traslado + hecho_traslado, r'''
const x = window.__x, r = Object.assign({}, x, { promete: OT.promete(x.panel) });
r.ok = !x.pide && !!x.resuelto && x.resuelto.como === 'perdida' && x.resuelto.quien === 'dr' && !x.resuelto.autorizo && !r.promete.length;
return r;
''', ruta='traslado-T-0013')
    esc('tr-otros-traslado-perdida-prendida', "TR.prender(['traslado-perdida']);\n" + traslado + r'''
if (x.pide) await PN.tocar('rq', 700);
''' + hecho_traslado, r'''
const x = window.__x, d = x.dialogo || {}, r = Object.assign({}, x);
r.ok = x.pide && x.sinGuardar && (d.gente || []).indexOf('rq') >= 0 && (d.gente || []).indexOf('dr') < 0 && !d.teclado && /visto bueno del dueño/.test(x.opcion)
  && !!x.resuelto && x.resuelto.como === 'perdida' && x.resuelto.quien === 'dr' && x.resuelto.autorizo === 'rq';
return r;
''', ruta='traslado-T-0013')

    # ---------- 5. Dar por perdido un cobro o un saldo (inicio.js, «Por resolver») ----------
    # Diego, encargado, da por perdido el Yape de la venta B001-00000519 que no llegó. Hasta el 9-dic-2026 lo
    # autorizaba el dueño
    perdido = r'''
await como('dr');
const x = window.__x = { movs: C.E.dinero.mov.length };
await clic('[data-accion="resolver-caso"][data-id="pr-B001-00000519"]', 450); await clic('#capas [data-op="perdido"]', 250);
x.panel = SC.texto(); x.nota = txt('#res-pin');
await escribir('#res-motivo', 'No llegó al celular del negocio');
await clic('#ok-res', 700);
x.pide = TR.pide(); x.dialogo = TR.dialogo(); x.sinGuardar = (C.E.porResolver || []).some(k => k.id === 'pr-B001-00000519');
'''
    hecho_perdido = r'''
const k = (C.E.resueltos || []).find(y => y.id === 'pr-B001-00000519'), m = OT.ultimo(C.E.dinero.mov);
x.resuelto = k ? { como: k.resuelto.como, quien: k.resuelto.quien, autorizo: k.resuelto.autorizo || null } : null;
x.n = C.E.dinero.mov.length - x.movs; x.mov = m ? { texto: m.texto, monto: m.monto, quien: m.quien } : null;
'''
    esc('tr-otros-dar-por-perdido-apagada', perdido + hecho_perdido, r'''
const x = window.__x, r = Object.assign({}, x, { promete: OT.promete(x.panel) });
r.ok = !x.pide && !x.nota && !!x.resuelto && x.resuelto.quien === 'dr' && !x.resuelto.autorizo && x.n === 1 && x.mov.texto === 'Cobro que no llegó' && x.mov.quien === 'dr'
  && !r.promete.length;
return r;
''')
    esc('tr-otros-dar-por-perdido-prendida', "TR.prender(['dar-por-perdido']);\n" + perdido + r'''
if (x.pide) await PN.tocar('rq', 700);
''' + hecho_perdido, r'''
const x = window.__x, d = x.dialogo || {}, r = Object.assign({}, x);
r.ok = x.pide && x.sinGuardar && (d.gente || []).indexOf('rq') >= 0 && (d.gente || []).indexOf('dr') < 0 && !d.teclado && /lo autoriza el dueño/i.test(x.nota || '')
  && !/\bPIN\b/.test(x.nota || '') && !!x.resuelto && x.resuelto.quien === 'dr' && x.resuelto.autorizo === 'rq' && x.n === 1;
return r;
''')

    # La regla solo ofrece opciones que hacen algo. «Por resolver» lo ve quien puede autorizar, y a quien ya tiene el
    # permiso que pide la regla no se le pide nada: una opción «del encargado» no le pediría nada a nadie. Quedan la del
    # dueño y «No se pide». Que la del dueño sí le pide al encargado lo prueba «tr-otros-dar-por-perdido-prendida»
    esc('tr-otros-dar-por-perdido-opciones', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
const def = C.reglaDef('dar-por-perdido'), x = window.__x = { ofrece: await TR.opciones('dar-por-perdido') };
// Una opción hace algo si algún rol que ve «Por resolver» (puede autorizar) no tiene el permiso que ella pide
x.sinEfecto = def.opciones.filter(o => o[0] !== 'no' && !C.roles().some(r => C.puede(r.id, 'autorizar') && !C.puede(r.id, o[0]))).map(o => C.textoOpcion(o));
x.dueno = C.textoOpcion(def.opciones.find(o => o[0] === 'autorizar-reservado') || ['', '']);
''', r'''
const x = window.__x, r = Object.assign({}, x);
r.ok = x.ofrece.length === 2 && /dueño/.test(x.dueno) && x.ofrece.indexOf(x.dueno) >= 0 && x.ofrece.indexOf(TR.APAGADA) >= 0
  && !x.sinEfecto.length && !x.ofrece.some(t => /encargado/i.test(t));
return r;
''')

    # Inicio, «Por resolver»: el conteo K-0002 lo contó Diego y espera aprobación. La regla «conteo-aprueba» es de la
    # zona «tienda»: con ella en «no», quien contó lo aprueba, y la fila no dice que lo aprueba otra persona. Prendida,
    # lo dice como antes
    conteo = r'''
await como('dr'); await pausa(250);
window.__x = { fila: await OT.filaConteo('K-0002') };
'''
    esc('tr-otros-conteo-inicio-no', "SC.regla('conteo-aprueba', 'no');\n" + conteo, r'''
const x = window.__x, f = x.fila || {}, r = Object.assign({}, x, { promete: OT.promete((f.titulo || '') + '. ' + (f.texto || '')) });
r.ok = !!x.fila && !r.promete.length && /apruebe/i.test(f.titulo + ' ' + f.texto);
return r;
''')
    esc('tr-otros-conteo-inicio-prendida', "TR.prender(['conteo-aprueba']);\n" + conteo, r'''
const x = window.__x, f = x.fila || {}, r = Object.assign({}, x);
r.ok = !!x.fila && /Lo aprueba otra persona/.test(f.texto || '') && !/\bPIN\b/.test(f.texto || '');
return r;
''')

    # ---------- 6. Una nota de crédito a mano (emitir.js) ----------
    # Lucía, vendedora, corrige la factura F001-00000042 con una nota de S/ 20, que baja lo que debe el cliente. Hasta
    # el 9-dic-2026 la autorizaba el encargado
    nota = r'''
await como('lc');
const x = window.__x = { n: (C.E.o2.notas || []).length };
C.notaAMano('F001-00000042'); await pausa(400); await escribir('#o2-nm-monto', '20');
x.panel = SC.texto();
await clic('#o2-nm-ok', 600);
x.pide = TR.pide(); x.dialogo = TR.dialogo(); x.sinGuardar = (C.E.o2.notas || []).length === x.n;
'''
    hecho_nota = r'''
const n = OT.ultimo(C.E.o2.notas || []); x.nuevas = (C.E.o2.notas || []).length - x.n;
x.nota = n ? { monto: n.monto, quien: n.quien, autorizo: n.autorizo || null } : null;
'''
    esc('tr-otros-nota-a-mano-apagada', nota + hecho_nota, r'''
const x = window.__x, r = Object.assign({}, x, { promete: OT.promete(x.panel) });
r.ok = !x.pide && x.nuevas === 1 && !!x.nota && x.nota.monto === 20 && x.nota.quien === 'lc' && !x.nota.autorizo && !r.promete.length;
return r;
''', ruta='venta-F001-00000042')
    esc('tr-otros-nota-a-mano-prendida', "TR.prender(['nota-a-mano']);\n" + nota + r'''
if (x.pide) await PN.tocar('dr', 600);
''' + hecho_nota, r'''
const x = window.__x, d = x.dialogo || {}, r = Object.assign({}, x);
r.ok = x.pide && x.sinGuardar && (d.gente || []).indexOf('dr') >= 0 && !d.teclado && /la autoriza el encargado o el dueño/.test(x.panel) && !/\bPIN\b/.test(x.panel)
  && x.nuevas === 1 && !!x.nota && x.nota.quien === 'lc' && x.nota.autorizo === 'dr';
return r;
''', ruta='venta-F001-00000042')

    # ---------- 7. Un aparato desconectado con ventas (inicio.js, «Por resolver») ----------
    # No es una traba: cuida la cuenta y sus aparatos, y no se apaga (EX-27). Lo decide el dueño. La dueña marca como
    # perdido el aparato de la caja de Los Olivos, que guardó dos ventas sin internet: el caso llega a «Por resolver».
    # Quien abre el caso intenta resolverlo: si el panel lo deja, escribe el motivo y toca «Resolver»
    aparato = r'''
await OT.aparatoPerdido('caja-oli'); await SC.ir('inicio'); await como('%s');
const ID = 'pr-aparato-caja-oli', caso = (C.E.porResolver || []).find(k => k.id === ID);
const x = window.__x = { ventas: C.E.ventas.length, del: caso ? caso.ventas.length : 0 };
const b = document.querySelector('[data-accion="resolver-caso"][data-id="' + ID + '"]');
x.boton = SC.limpio(b);
await clic(b, 500);
x.panel = SC.texto(); x.nota = txt('#res-pin'); x.deja = !!document.querySelector('#capas #ok-res');
if (x.deja) { await escribir('#res-motivo', 'Lucía confirmó que las hizo antes del robo'); await clic('#ok-res', 700); }
x.pide = TR.pide(); x.dialogo = TR.dialogo();
'''
    hecho_aparato = r'''
const k = (C.E.resueltos || []).find(y => y.id === ID);
x.sigue = (C.E.porResolver || []).some(y => y.id === ID);
x.resuelto = k ? { como: k.resuelto.como, quien: k.resuelto.quien, autorizo: k.resuelto.autorizo || null } : null;
x.nuevas = C.E.ventas.length - x.ventas; x.aviso = SC.aviso();
'''
    # Con el PIN apagado, como viene, Diego (encargado) ve el caso pero no lo decide: no sale «Hace falta una
    # autorización» con los nombres de los dueños para tocarlos en su propia pantalla. El panel dice quién lo decide y
    # que lo hace desde su propia cuenta, sin ofrecerle «Resolver»; el caso sigue en «Por resolver» y nada se suma
    esc('tr-otros-aparato-sin-pin-encargado', aparato % 'dr' + r'''
if (x.pide && !x.dialogo.teclado) await PN.tocar('rq', 700);
''' + hecho_aparato, r'''
const x = window.__x, quien = C.permisoDef('autorizar-reservado').quien, r = Object.assign({}, x, { promete: TR.promesas(x.panel) });
r.ok = x.del > 0 && x.boton === 'Ver' && !x.deja && !x.pide && x.sigue && !x.resuelto && x.nuevas === 0
  && (x.nota || '').indexOf('lo decide ' + quien) >= 0 && /desde su propia cuenta/.test(x.nota || '') && !r.promete.length;
return r;
''')
    # La dueña lo resuelve sin que nadie le pida nada: las ventas se suman y el caso queda a su nombre
    esc('tr-otros-aparato-sin-pin-duena', aparato % 'rq' + hecho_aparato, r'''
const x = window.__x, r = Object.assign({}, x);
r.ok = x.del > 0 && x.boton === 'Resolver' && x.deja && !x.nota && !x.pide && !x.sigue && !!x.resuelto && x.resuelto.quien === 'rq' && !x.resuelto.autorizo
  && x.nuevas === x.del && /^Se sumaron/.test(x.aviso);
return r;
''')
    # Con «Pedir el PIN de quien autoriza» prendida sigue como antes: Diego lo prepara y la dueña pone su PIN en persona.
    # Sale el diálogo con los dueños, sin Diego; al tocar a la dueña sale el teclado, y queda a nombre de los dos
    esc('tr-otros-aparato-con-pin-encargado', "TR.prender(['pin-autoriza']);\n" + aparato % 'dr' + r'''
if (x.pide) { await PN.tocar('rq', 450); x.teclado = PN.teclado(); for (let k = 0; k < 6; k++) await clic('#capas [data-tecla="1"]', 60); await pausa(800); }
''' + hecho_aparato, r'''
const x = window.__x, d = x.dialogo || {}, r = Object.assign({}, x);
r.ok = x.del > 0 && x.boton === 'Resolver' && x.deja && /con su PIN/.test(x.nota || '') && x.pide && (d.gente || []).indexOf('rq') >= 0 && (d.gente || []).indexOf('dr') < 0
  && !d.teclado && x.teclado === true && !x.sigue && !!x.resuelto && x.resuelto.quien === 'dr' && x.resuelto.autorizo === 'rq' && x.nuevas === x.del;
return r;
''')

    # ---------- 8. «Volver al de fábrica» deja la regla siguiendo a la fábrica (ajustes.js y nucleo.js) ----------
    # La dueña prende «Anular una venta» y después la devuelve con «Volver al de fábrica». El control: «Dar una prenda
    # de regalo», que ella prende y después pone a mano en la opción que coincide con la de fábrica: es su elección
    volver = r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
const x = { hoy: C.fecha(C.ahora()), quien: C.persona('rq').nombre, anular: C.reglaDef('anular').t, regalo: C.reglaDef('regalo').t };
await PN.cambiarRegla('anular', 'Con el visto bueno del encargado');
await OT.volverFabrica('anular');
x.devuelta = { regla: C.copia(C.E.reglas['anular']), fila: TR.fila('anular'), hecho: (C.E.historialAjustes || [{}])[0].texto };
await PN.cambiarRegla('regalo', 'Con el visto bueno del encargado');
await PN.cambiarRegla('regalo', TR.APAGADA);
x.aMano = { regla: C.copia(C.E.reglas['regalo']), fila: TR.fila('regalo'), hecho: (C.E.historialAjustes || [{}])[0].texto };
'''
    # La regla devuelta guarda quién la devolvió y cuándo, su fila dice que está como viene de fábrica y desde cuándo,
    # el historial dice que volvió al de fábrica y Ajustes ya no la cuenta como regla cambiada. La elegida a mano sí
    esc('tr-otros-volver-fabrica', volver + r'''
await SC.ir('ajustes');
x.tarjeta = SC.limpio(document.querySelector('a[href="#ajustes-reglas"] .estado'));
window.__x = x;
''', r'''
const x = window.__x, d = x.devuelta, m = x.aMano, r = Object.assign({}, x);
r.ok = d.regla.valor === 'no' && d.regla.quien === 'rq' && C.fecha(d.regla.desde) === x.hoy && d.fila.valor === TR.APAGADA
  && d.fila.nota === 'Como viene de fábrica desde el ' + x.hoy + ', ' + x.quien && d.hecho.indexOf('Volvió la regla «' + x.anular + '» al de fábrica') === 0
  && m.regla.valor === 'no' && m.regla.quien === 'rq' && m.fila.valor === TR.APAGADA && m.fila.nota === 'Desde el ' + x.hoy + ', ' + x.quien
  && m.hecho.indexOf('Cambió la regla «' + x.regalo + '»') === 0 && x.tarjeta === '1 regla cambiada';
return r;
''')
    # La fábrica cambia. Se simula guardando en las dos reglas un valor que ya no es el de fábrica; la puesta al día
    # corre al arrancar, así que se recarga la página (las ayudas no sobreviven: lo de antes viaja en sessionStorage).
    # La regla devuelta sigue a la fábrica y conserva quién la devolvió y cuándo; la elegida a mano no se toca
    esc('tr-otros-volver-fabrica-sigue', volver + r'''
C.E.reglas['anular'].valor = 'autorizar'; C.E.reglas['regalo'].valor = 'autorizar';
sessionStorage.setItem('tr-volver-fabrica', JSON.stringify(x));
C.guardar(); await pausa(400);
setTimeout(() => location.reload(), 30);
''', r'''
const x = JSON.parse(sessionStorage.getItem('tr-volver-fabrica') || 'null') || {}, a = C.E.reglas['anular'], g = C.E.reglas['regalo'];
const fila = (id) => { const b = document.querySelector('[data-accion=cambiar-regla][data-id="' + id + '"]'), f = b && b.closest('.fila-ajuste.regla'); return f ? f.querySelector('.regla__valor').textContent.replace(/\s+/g, ' ').trim() : null; };
const r = { antes: x, anular: a, regalo: g, filaAnular: fila('anular'), filaRegalo: fila('regalo'), fabrica: C.reglaDef('anular').fabrica };
r.ok = !!x.devuelta && r.fabrica === 'no' && a.valor === 'no' && a.quien === 'rq' && a.desde === x.devuelta.regla.desde
  && g.valor === 'autorizar' && g.quien === 'rq' && g.desde === x.aMano.regla.desde
  && /Como viene de fábrica desde el /.test(r.filaAnular || '') && /Desde el /.test(r.filaRegalo || '') && !/fábrica/.test(r.filaRegalo || '');
return r;
''', pausa=3000)
    # Lo mismo con una regla de número: la dueña sube «Tope de descuento del vendedor» a 15 % y lo devuelve con «Volver
    # al de fábrica». Queda con el número de fábrica tal cual y siguiendo a la fábrica
    esc('tr-otros-volver-fabrica-numero', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
const ID = 'tope-vendedor', def = C.reglaDef(ID);
const x = window.__x = { hoy: C.fecha(C.ahora()), quien: C.persona('rq').nombre, t: def.t, fabrica: def.fabrica, deFabrica: C.textoRegla(def, def.fabrica) };
await OT.regla(ID, [{ numero: '15' }]);
x.cambiada = { regla: C.copia(C.E.reglas[ID]), fila: TR.fila(ID) };
await OT.volverFabrica(ID);
x.devuelta = { regla: C.copia(C.E.reglas[ID]), fila: TR.fila(ID), hecho: (C.E.historialAjustes || [{}])[0].texto };
''', r'''
const x = window.__x, c = x.cambiada, d = x.devuelta, r = Object.assign({}, x), junto = t => String(t || '').replace(/\s+/g, ' ');
r.ok = c.regla.valor === 0.15 && !c.regla.sigueFabrica && c.fila.nota === 'Desde el ' + x.hoy + ', ' + x.quien
  && d.regla.valor === x.fabrica && d.regla.sigueFabrica === true && d.regla.quien === 'rq' && junto(d.fila.valor) === junto(x.deFabrica)
  && d.fila.nota === 'Como viene de fábrica desde el ' + x.hoy + ', ' + x.quien && d.hecho === 'Volvió la regla «' + x.t + '» al de fábrica: ' + x.deFabrica;
return r;
''')
    # El control: tocar «Volver al de fábrica» y después elegir o escribir a mano no es volver. Vale lo que eligió, y
    # si coincide con lo de fábrica es su elección: la regla no queda siguiendo a la fábrica
    esc('tr-otros-volver-fabrica-a-mano', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
const tope = C.reglaDef('tope-vendedor'), x = window.__x = { hoy: C.fecha(C.ahora()), quien: C.persona('rq').nombre };
// Toca «Volver al de fábrica» y después elige otra opción: vale la que eligió
await PN.cambiarRegla('anular', 'Con el visto bueno del encargado');
await OT.regla('anular', ['fabrica', { opcion: 'Con el visto bueno del dueño' }]);
x.otra = C.copia(C.E.reglas['anular']);
// Toca «Volver al de fábrica», elige otra y vuelve a elegir a mano la que coincide con la de fábrica
await OT.regla('anular', ['fabrica', { opcion: 'Con el visto bueno del encargado' }, { opcion: TR.APAGADA }]);
x.aMano = { regla: C.copia(C.E.reglas['anular']), fila: TR.fila('anular') };
// Con un número: toca «Volver al de fábrica» y después escribe a mano el número de fábrica
await OT.regla('tope-vendedor', [{ numero: '15' }]);
await OT.regla('tope-vendedor', ['fabrica', { numero: String(Math.round(tope.fabrica * 10000) / 100) }]);
x.numero = { regla: C.copia(C.E.reglas['tope-vendedor']), fila: TR.fila('tope-vendedor') };
''', r'''
const x = window.__x, nota = 'Desde el ' + x.hoy + ', ' + x.quien, r = Object.assign({}, x);
r.ok = x.otra.valor === 'autorizar-reservado' && !x.otra.sigueFabrica
  && x.aMano.regla.valor === 'no' && !x.aMano.regla.sigueFabrica && x.aMano.regla.quien === 'rq' && x.aMano.fila.nota === nota
  && x.numero.regla.valor === C.reglaDef('tope-vendedor').fabrica && !x.numero.regla.sigueFabrica && x.numero.fila.nota === nota;
return r;
''')
