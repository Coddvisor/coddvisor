# La prueba «tr», zona «tienda»: separaciones, vales, conteos y ajustes de stock (regla EX-27, 9-dic-2026). Sus cuatro
# trabas vienen apagadas de fábrica:
#   - «Dar más días o decidir el adelanto» (separar-decide), al decidir el adelanto de una separación vencida y al darle
#     más días a una vigente.
#   - «Crear o anular un vale a mano» (vale-a-mano), que vale también para anular un certificado de regalo.
#   - «Aprobar las diferencias de un conteo» (conteo-aprueba). Apagada, quien contó aprueba su propio conteo: el paso de
#     aprobar (elegir por qué no cuadró) sigue, porque es el que aplica el conteo.
#   - «Quién ajusta el stock sin esperar a que otro lo apruebe» (ajuste-directo): de fábrica, todo el que puede ajustar
#     stock. Quien no tiene ese permiso sigue proponiendo: eso es un permiso, no una traba.
# Cada traba se recorre apagada, con todo como viene, y prendida con TR.prender(), como lo haría el dueño. Con el PIN
# apagado (de fábrica) quien autoriza toca su nombre; «separar-decide» se recorre además con el PIN prendido.
# La gente de la tienda de ejemplo: Rosa (rq) y Jorge (jq) son dueños, Diego (dr) encarga Gamarra y Lucía (lc) vende
# en Gamarra y en Los Olivos.
# La carga tr/generar.py. Uso, desde prototipos/erp/pruebas: python3 tr/generar.py tienda

# Las ayudas de esta zona, delante de cada escena (después de SC, PN y TR): quedan en window.TT
TT = r'''
window.TT = (function () {
  var limpio = SC.limpio;
  // Lo que se ve en la pantalla, sin las capas
  function pantalla() { return limpio(document.getElementById('contenido')); }
  // Las frases que prometen una traba: las de TR.promesas y, además, «autoriza», «autorización» y que otra persona lo
  // aprueba. «Autorizó», lo que ya pasó, no cuenta
  var MAS = /[^.:\n]*(\bautoriza\b|autorizaci|otra persona lo aprueb|recién cuando otra persona)[^.\n]*/gi;
  function promete(t) {
    var l = TR.promesas(t).concat((String(t || '').match(MAS) || []).map(function (f) { return f.trim().slice(0, 160); }));
    return l.filter(function (f, i) { return f && l.indexOf(f) === i; });
  }
  // El último renglón de un historial: { texto, quien }
  function ultimo(h) { return (h || [])[(h || []).length - 1] || {}; }
  // Seis números en el teclado del PIN: en la maqueta sirve cualquiera menos 000000
  async function pin() {
    for (var k = 0; k < 6; k++) { document.querySelector('#capas [data-tecla="1"]').click(); await SC.pausa(60); }
    await SC.pausa(800);
  }
  // Elige el cliente y el monto en «Crear un vale»
  async function llenarVale(cliente, monto) {
    var s = document.querySelector('#vn-cliente');
    if (!s) throw new Error('no está: #vn-cliente');
    s.value = cliente; s.dispatchEvent(new Event('change', { bubbles: true }));
    await SC.poner('#vn-monto', String(monto));
  }
  return { pantalla: pantalla, promete: promete, ultimo: ultimo, pin: pin, llenarVale: llenarVale };
})();
'''


def agregar(escena):
    def esc(nombre, antes, revisar, **extra):
        escena(nombre, TT + antes, revisar, **extra)

    # ---------- Separaciones: «Dar más días o decidir el adelanto» (separar-decide) ----------
    # Apagada: Lucía, que vende y no autoriza, decide el adelanto de la separación vencida de Juana. No sale «Hace falta
    # una autorización»: el adelanto se vuelve un vale, todo a su nombre, y nadie figura como que autorizó. Ni la ficha
    # ni el panel prometen la traba
    esc('tr-tienda-separar-decide-apagada', r'''
await como('lc'); await SC.ir('separacion-S-0010');
window.__x = { sit0: C.separacion('S-0010').situacion, vales: C.tienda().vales.length, ficha: TT.promete(TT.pantalla()) };
await SC.toque('[data-accion="sep-decidir"]', 600);
window.__x.panel = SC.texto();
await SC.toque('#sd-ok', 800);
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, s = C.separacion('S-0010'), res = s.resolucion || {}, h = TT.ultimo(s.historial), v = res.vale ? C.vale(res.vale) : null;
const r = { pide: x.pide, sit: [x.sit0, s.situacion], res: res, ultimo: h, vale: v && { quien: v.quien, origen: v.origen, creado: v.historial[0].texto },
  promete: x.ficha.concat(TT.promete(x.panel)) };
r.ok = !x.pide && x.sit0 === 'vigente' && s.situacion === 'vencida' && res.tipo === 'vale' && res.quien === 'lc' && !res.autorizo
  && h.quien === 'lc' && /^Venció sin recogerla/.test(h.texto) && !/Autoriz/.test(h.texto)
  && !!v && v.quien === 'lc' && !/Autoriz/.test(v.historial[0].texto) && C.tienda().vales.length === x.vales + 1 && !r.promete.length;
return r;
''')

    # Apagada: Lucía le da más días a la separación de Milagros desde el «…». La fecha cambia sin pedir a nadie y el
    # historial lo dice a su nombre
    esc('tr-tienda-separar-dias-apagada', r'''
await como('lc'); await SC.ir('separacion-S-0009');
const s = C.separacion('S-0009');
window.__x = { vence0: s.vence, h0: s.historial.length };
await SC.toque('[data-accion="sep-menu"]', 450); await SC.item('Dar más días');
window.__x.panel = SC.texto();
await SC.toque('#sm-ok', 800);
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, s = C.separacion('S-0009'), h = TT.ultimo(s.historial);
const r = { pide: x.pide, vence: [C.fecha(x.vence0), C.fecha(s.vence)], ultimo: h, promete: TT.promete(x.panel) };
r.ok = !x.pide && s.vence > x.vence0 && s.historial.length === x.h0 + 1 && h.quien === 'lc' && /^Le dio más días/.test(h.texto)
  && !/Autoriz/.test(h.texto) && !r.promete.length;
return r;
''')

    # Prendida: la misma decisión pide el visto bueno de alguien que autoriza. El panel lo dice, el diálogo ofrece a Diego
    # y no a Lucía, sin teclado (el PIN viene apagado), y al tocar a Diego queda a nombre de los dos
    esc('tr-tienda-separar-decide-prendida', r'''
TR.prender(['separar-decide']);
await como('lc'); await SC.ir('separacion-S-0010');
await SC.toque('[data-accion="sep-decidir"]', 600);
window.__x = { panel: SC.texto() };
await SC.toque('#sd-ok', 800);
window.__x.dlg = TR.dialogo(); window.__x.sit1 = C.separacion('S-0010').situacion;
await PN.tocar('dr', 800);
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, s = C.separacion('S-0010'), res = s.resolucion || {}, h = TT.ultimo(s.historial), d = x.dlg || {};
const r = { dlg: d, sit: [x.sit1, s.situacion], res: res, ultimo: h, nota: (x.panel.match(/[^.]*como dice la regla de su tienda/) || [''])[0] };
r.ok = !!x.dlg && d.titulo === 'Hace falta una autorización' && d.gente.indexOf('dr') >= 0 && d.gente.indexOf('lc') < 0 && !d.teclado
  && x.sit1 === 'vigente' && !x.pide && s.situacion === 'vencida' && res.quien === 'lc' && res.autorizo === 'dr'
  && h.quien === 'lc' && /Autorizó Diego Ramos$/.test(h.texto)
  && /Con el visto bueno del encargado, como dice la regla de su tienda/.test(x.panel) && !/\bPIN\b/.test(x.panel);
return r;
''')

    # Prendida y con el PIN: Diego pone su PIN en el teclado y recién entonces se decide
    esc('tr-tienda-separar-decide-con-pin', r'''
TR.prender(['separar-decide', 'pin-autoriza']);
await como('lc'); await SC.ir('separacion-S-0010');
await SC.toque('[data-accion="sep-decidir"]', 600);
window.__x = { panel: SC.texto() };
await SC.toque('#sd-ok', 800);
window.__x.dlg = TR.dialogo();
await PN.tocar('dr', 600);
window.__x.teclado = PN.teclado(); window.__x.sit1 = C.separacion('S-0010').situacion;
await TT.pin();
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, s = C.separacion('S-0010'), res = s.resolucion || {}, d = x.dlg || {};
const r = { dlg: d, teclado: x.teclado, sit: [x.sit1, s.situacion], res: res };
r.ok = !!x.dlg && /pone su PIN en esta caja/.test(d.texto) && !d.teclado && x.teclado && x.sit1 === 'vigente' && !x.pide
  && s.situacion === 'vencida' && res.quien === 'lc' && res.autorizo === 'dr' && /Con el PIN del encargado, como dice la regla de su tienda/.test(x.panel);
return r;
''')

    # ---------- Vales: «Crear o anular un vale a mano» (vale-a-mano) ----------
    # Apagada: Lucía crea un vale a mano para Juana. Queda a su nombre, con su motivo, y nadie figura como que autorizó.
    # Ni Vales ni el panel prometen la traba
    esc('tr-tienda-vale-a-mano-apagada', r'''
await como('lc'); await SC.ir('vales');
window.__x = { n: C.tienda().vales.length, pantalla: TT.promete(TT.pantalla()) };
await SC.toque('[data-accion="vale-crear"]', 600);
window.__x.panel = SC.texto();
await TT.llenarVale('juana', 25);
await SC.toque('#vn-ok', 800);
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, l = C.tienda().vales, v = l[l.length - 1];
const r = { pide: x.pide, n: l.length - x.n, vale: v && { id: v.id, cliente: v.cliente, monto: v.monto, quien: v.quien, origen: v.origen, creado: v.historial[0].texto },
  promete: x.pantalla.concat(TT.promete(x.panel)), panel: x.panel.slice(0, 200) };
r.ok = !x.pide && r.n === 1 && v.cliente === 'juana' && v.monto === 25 && v.quien === 'lc' && v.origen.tipo === 'mano' && !v.origen.autorizo
  && !/Autoriz/.test(v.historial[0].texto) && !r.promete.length;
return r;
''')

    # Prendida: crear el vale pide el visto bueno de un dueño. Ofrece a Rosa y a Jorge, no a Lucía ni a Diego, sin
    # teclado; al tocar a Rosa el vale queda creado por Lucía y autorizado por Rosa
    esc('tr-tienda-vale-a-mano-prendida', r'''
TR.prender(['vale-a-mano']);
await como('lc'); await SC.ir('vales');
window.__x = { n: C.tienda().vales.length };
await SC.toque('[data-accion="vale-crear"]', 600);
window.__x.panel = SC.texto();
await TT.llenarVale('juana', 25);
await SC.toque('#vn-ok', 800);
window.__x.dlg = TR.dialogo(); window.__x.n1 = C.tienda().vales.length - window.__x.n;
await PN.tocar('rq', 800);
''', r'''
const x = window.__x, l = C.tienda().vales, v = l[l.length - 1], d = x.dlg || {};
const r = { dlg: d, n: [x.n1, l.length - x.n], vale: v && { quien: v.quien, origen: v.origen, creado: v.historial[0].texto }, panel: x.panel.slice(0, 200) };
r.ok = !!x.dlg && d.gente.indexOf('rq') >= 0 && d.gente.indexOf('jq') >= 0 && d.gente.indexOf('lc') < 0 && d.gente.indexOf('dr') < 0 && !d.teclado
  && x.n1 === 0 && l.length - x.n === 1 && v.quien === 'lc' && v.origen.autorizo === 'rq' && /Autorizó Rosa Quispe$/.test(v.historial[0].texto)
  && /Con el visto bueno del dueño/.test(x.panel) && !/\bPIN\b/.test(x.panel);
return r;
''')

    # Apagada: Lucía anula el vale de Luis desde el «…». Queda anulado a su nombre, sin que nadie autorice
    esc('tr-tienda-vale-anular-apagada', r'''
await como('lc'); await SC.ir('vale-V-1042');
const v = C.vale('V-1042');
window.__x = { sit0: v.situacion, h0: v.historial.length, pantalla: TT.promete(TT.pantalla()) };
await SC.toque('[data-accion="vale-menu"]', 450); window.__x.menu = SC.items(); await SC.item('Anular el vale');
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, v = C.vale('V-1042'), h = TT.ultimo(v.historial);
const r = { pide: x.pide, sit: [x.sit0, v.situacion], ultimo: h, menu: x.menu, promete: x.pantalla.concat(TT.promete(x.menu.join('. '))) };
r.ok = !x.pide && x.sit0 === 'vigente' && v.situacion === 'anulado' && v.historial.length === x.h0 + 1 && h.quien === 'lc' && /^Anuló el vale/.test(h.texto)
  && !/Autoriz/.test(h.texto) && !r.promete.length;
return r;
''')

    # Prendida: anular el vale pide el visto bueno de un dueño; al tocar a Jorge queda anulado a nombre de los dos
    esc('tr-tienda-vale-anular-prendida', r'''
TR.prender(['vale-a-mano']);
await como('lc'); await SC.ir('vale-V-1042');
await SC.toque('[data-accion="vale-menu"]', 450); await SC.item('Anular el vale');
window.__x = { dlg: TR.dialogo(), sit1: C.vale('V-1042').situacion };
await PN.tocar('jq', 800);
''', r'''
const x = window.__x, v = C.vale('V-1042'), h = TT.ultimo(v.historial), d = x.dlg || {};
const r = { dlg: d, sit: [x.sit1, v.situacion], ultimo: h };
r.ok = !!x.dlg && d.gente.indexOf('rq') >= 0 && d.gente.indexOf('jq') >= 0 && d.gente.indexOf('lc') < 0 && !d.teclado && x.sit1 === 'vigente'
  && v.situacion === 'anulado' && h.quien === 'lc' && /^Anuló el vale.*Autorizó Jorge Quispe$/.test(h.texto);
return r;
''')

    # Apagada, en un certificado de regalo: Lucía lo anula y devuelve lo que se pagó. Sale de la caja a su nombre, sin
    # que nadie autorice
    esc('tr-tienda-cert-anular-apagada', r'''
await como('lc'); await SC.ir('vale-R-1001');
const v = C.vale('R-1001');
window.__x = { sit0: v.situacion, np: v.pagos.length, pantalla: TT.promete(TT.pantalla()) };
await SC.toque('[data-accion="vale-menu"]', 450); window.__x.menu = SC.items(); await SC.item('Anular y devolver');
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, v = C.vale('R-1001'), h = TT.ultimo(v.historial), dev = v.pagos[v.pagos.length - 1] || {};
const r = { pide: x.pide, sit: [x.sit0, v.situacion], devolucion: dev, ultimo: h, promete: x.pantalla.concat(TT.promete(x.menu.join('. '))) };
r.ok = !x.pide && x.sit0 === 'vigente' && v.situacion === 'anulado' && v.pagos.length === x.np + 1 && dev.monto === -100 && dev.quien === 'lc'
  && h.quien === 'lc' && /^Anuló el certificado y devolvió/.test(h.texto) && !/Autoriz/.test(h.texto) && !r.promete.length;
return r;
''')

    # Prendida, en el certificado: pide el visto bueno de un dueño; al tocar a Rosa queda anulado a nombre de los dos
    esc('tr-tienda-cert-anular-prendida', r'''
TR.prender(['vale-a-mano']);
await como('lc'); await SC.ir('vale-R-1001');
await SC.toque('[data-accion="vale-menu"]', 450); await SC.item('Anular y devolver');
window.__x = { dlg: TR.dialogo(), sit1: C.vale('R-1001').situacion };
await PN.tocar('rq', 800);
''', r'''
const x = window.__x, v = C.vale('R-1001'), h = TT.ultimo(v.historial), d = x.dlg || {};
const r = { dlg: d, sit: [x.sit1, v.situacion], ultimo: h };
r.ok = !!x.dlg && d.gente.indexOf('rq') >= 0 && d.gente.indexOf('lc') < 0 && !d.teclado && x.sit1 === 'vigente'
  && v.situacion === 'anulado' && h.quien === 'lc' && /^Anuló el certificado y devolvió.*Autorizó Rosa Quispe$/.test(h.texto);
return r;
''')

    # ---------- Conteos: «Aprobar las diferencias de un conteo» (conteo-aprueba) ----------
    # Apagada: Lucía, que vende y no aprueba conteos, aprueba el conteo que hizo Diego. Elige por qué no cuadró y el stock
    # queda como se contó, a su nombre. Ni Conteos, ni el conteo, ni el panel dicen que quien contó no aprueba lo suyo
    esc('tr-tienda-conteo-aprueba-apagada', r'''
await como('lc'); await SC.ir('conteos');
window.__x = { lista: TT.promete(TT.pantalla()) };
await SC.ir('conteo-K-0002');
window.__x.s0 = C.stockVar(C.producto('zapatilla-urbana'), '41|negro', 'gam'); window.__x.ficha = TT.promete(TT.pantalla());
await SC.toque('[data-accion="ct-aprobar"]', 600);
window.__x.panel = SC.texto();
await SC.toque('#ct-ok', 800);
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, k = C.conteo('K-0002'), h = TT.ultimo(k.historial), it = k.items.find(i => i.p === 'zapatilla-urbana' && i.v === '41|negro');
const s1 = C.stockVar(C.producto('zapatilla-urbana'), '41|negro', 'gam');
const r = { pide: x.pide, sit: k.situacion, aprobo: k.aprobo, ultimo: h, stock: [x.s0, s1], promete: x.lista.concat(x.ficha, TT.promete(x.panel)) };
r.ok = !x.pide && k.situacion === 'aprobado' && !!k.aprobo && k.aprobo.quien === 'lc' && h.quien === 'lc' && /^Aprobó las diferencias/.test(h.texto)
  && !/Lo pidió/.test(h.texto) && it.cuenta !== it.sistema && s1 === Math.max(0, x.s0 + it.cuenta - it.sistema) && !r.promete.length;
return r;
''')

    # Apagada: Diego aprueba el conteo que él mismo contó, sin pedir a nadie
    esc('tr-tienda-conteo-propio-apagada', r'''
await como('dr'); await SC.ir('conteos');
window.__x = { lista: TT.promete(TT.pantalla()) };
await SC.ir('conteo-K-0002');
window.__x.ficha = TT.promete(TT.pantalla());
await SC.toque('[data-accion="ct-aprobar"]', 600);
window.__x.panel = SC.texto();
await SC.toque('#ct-ok', 800);
window.__x.pide = TR.pide();
''', r'''
const x = window.__x, k = C.conteo('K-0002'), h = TT.ultimo(k.historial);
const r = { pide: x.pide, quien: k.quien, sit: k.situacion, aprobo: k.aprobo, ultimo: h, promete: x.lista.concat(x.ficha, TT.promete(x.panel)) };
r.ok = !x.pide && k.quien === 'dr' && k.situacion === 'aprobado' && !!k.aprobo && k.aprobo.quien === 'dr' && h.quien === 'dr'
  && /^Aprobó las diferencias/.test(h.texto) && !/Lo pidió/.test(h.texto) && !r.promete.length;
return r;
''')

    # Prendida: Lucía elige el motivo y el diálogo ofrece a los dueños, no a Diego, que contó, sin teclado. Al tocar a Rosa
    # el conteo queda aprobado por Rosa, a pedido de Lucía. Conteos y el panel dicen que quien contó no aprueba lo suyo
    esc('tr-tienda-conteo-aprueba-prendida', r'''
TR.prender(['conteo-aprueba']);
await como('lc'); await SC.ir('conteos');
window.__x = { lista: TT.pantalla() };
await SC.ir('conteo-K-0002');
await SC.toque('[data-accion="ct-aprobar"]', 600);
window.__x.panel = SC.texto();
await SC.toque('#ct-ok', 800);
window.__x.dlg = TR.dialogo(); window.__x.sit1 = C.conteo('K-0002').situacion;
await PN.tocar('rq', 800);
''', r'''
const x = window.__x, k = C.conteo('K-0002'), h = TT.ultimo(k.historial), d = x.dlg || {};
const r = { dlg: d, sit: [x.sit1, k.situacion], aprobo: k.aprobo, ultimo: h, panel: (x.panel.match(/[^.]*\. Quien contó[^.]*\./) || [''])[0] };
r.ok = !!x.dlg && d.gente.indexOf('rq') >= 0 && d.gente.indexOf('jq') >= 0 && d.gente.indexOf('dr') < 0 && d.gente.indexOf('lc') < 0 && !d.teclado
  && x.sit1 === 'por-aprobar' && k.situacion === 'aprobado' && k.aprobo.quien === 'rq' && h.quien === 'rq' && /Lo pidió Lucía Cáceres$/.test(h.texto)
  && /Con el visto bueno del encargado\. Quien contó no aprueba su propio conteo\./.test(x.panel) && /Quien cuenta no aprueba su propio conteo/.test(x.lista);
return r;
''')

    # Prendida: Diego no aprueba su propio conteo. El diálogo ofrece a los dueños y no a él; al tocar a Jorge queda
    # aprobado por Jorge, a pedido de Diego
    esc('tr-tienda-conteo-propio-prendida', r'''
TR.prender(['conteo-aprueba']);
await como('dr'); await SC.ir('conteo-K-0002');
await SC.toque('[data-accion="ct-aprobar"]', 600);
await SC.toque('#ct-ok', 800);
window.__x = { dlg: TR.dialogo(), sit1: C.conteo('K-0002').situacion };
await PN.tocar('jq', 800);
''', r'''
const x = window.__x, k = C.conteo('K-0002'), h = TT.ultimo(k.historial), d = x.dlg || {};
const r = { dlg: d, sit: [x.sit1, k.situacion], aprobo: k.aprobo, ultimo: h };
r.ok = !!x.dlg && d.gente.indexOf('jq') >= 0 && d.gente.indexOf('dr') < 0 && !d.teclado && x.sit1 === 'por-aprobar'
  && k.situacion === 'aprobado' && k.aprobo.quien === 'jq' && h.quien === 'jq' && /Lo pidió Diego Ramos$/.test(h.texto);
return r;
''')

    # ---------- Ajustes de stock: «Quién ajusta el stock sin esperar a que otro lo apruebe» (ajuste-directo) ----------
    # Apagada (de fábrica, «Todo el que puede ajustar stock»): Diego, que encarga Gamarra y no es dueño, ajusta el stock
    # de una talla y color sin esperar a nadie. El movimiento queda a su nombre y no hay nada por aprobar. Ni el panel ni
    # «Ajustes de stock» le dicen que el stock cambia recién cuando otra persona lo aprueba
    esc('tr-tienda-ajuste-directo-apagada', r'''
await como('dr'); await SC.ir('producto-polo-basico');
const p = C.producto('polo-basico');
window.__x = { boton: SC.limpio(document.querySelector('.enc [data-accion=ajustar-stock]')), movs: C.E.ajustes.length, prop: C.ajustesPorAprobar().length };
await SC.toque('.enc [data-accion=ajustar-stock]', 600);
window.__x.titulo = SC.titulo(); window.__x.panel = SC.texto();
window.__x.clave = document.querySelector('#aj-var').value; window.__x.s0 = C.stockVar(p, window.__x.clave, 'gam');
await SC.poner('#aj-cuenta', String(window.__x.s0 + 1));
await SC.toque('#aj-ok', 800);
window.__x.pide = TR.pide();
await SC.ir('stock-ajustes');
window.__x.bajada = SC.limpio(document.querySelector('.enc__bajada'));
''', r'''
const x = window.__x, p = C.producto('polo-basico'), s1 = C.stockVar(p, x.clave, 'gam'), m = C.E.ajustes[C.E.ajustes.length - 1] || {};
const r = { boton: x.boton, titulo: x.titulo, stock: [x.s0, s1], mov: m, movs: C.E.ajustes.length - x.movs, prop: C.ajustesPorAprobar().length - x.prop,
  bajada: x.bajada, promete: TT.promete(x.panel).concat(TT.promete(x.bajada)) };
r.ok = !x.pide && x.boton === 'Ajustar stock' && x.titulo === 'Ajustar stock' && s1 === x.s0 + 1 && r.movs === 1 && m.quien === 'dr' && m.p === 'polo-basico'
  && m.v === x.clave && !m.aprobo && r.prop === 0 && !!x.bajada && !r.promete.length;
return r;
''')

    # Apagada también: Lucía no tiene el permiso de ajustar stock, así que propone, como siempre. El stock no cambia hasta
    # que otra persona lo apruebe. Es un permiso, no una traba: pasa igual antes y después del cambio
    esc('tr-tienda-ajuste-directo-vendedora-propone', r'''
await como('lc'); await SC.ir('producto-polo-basico');
const p = C.producto('polo-basico');
window.__x = { boton: SC.limpio(document.querySelector('.enc [data-accion=ajustar-stock]')), movs: C.E.ajustes.length, prop: C.ajustesPorAprobar().length };
await SC.toque('.enc [data-accion=ajustar-stock]', 600);
window.__x.titulo = SC.titulo(); window.__x.panel = SC.texto();
window.__x.clave = document.querySelector('#aj-var').value; window.__x.s0 = C.stockVar(p, window.__x.clave, 'gam');
await SC.poner('#aj-cuenta', String(window.__x.s0 + 1));
await SC.toque('#aj-ok', 800);
await SC.ir('stock-ajustes');
window.__x.bajada = SC.limpio(document.querySelector('.enc__bajada'));
''', r'''
const x = window.__x, p = C.producto('polo-basico'), s1 = C.stockVar(p, x.clave, 'gam'), a = C.ajustesPorAprobar().slice(-1)[0] || {};
const r = { boton: x.boton, titulo: x.titulo, stock: [x.s0, s1], propuesto: a, movs: C.E.ajustes.length - x.movs, prop: C.ajustesPorAprobar().length - x.prop, bajada: x.bajada };
r.ok = x.boton === 'Proponer un ajuste' && x.titulo === 'Proponer un ajuste de stock' && s1 === x.s0 && r.movs === 0 && r.prop === 1 && a.quien === 'lc'
  && /otra persona lo aprueba/.test(x.panel) && /recién cuando otra persona lo aprueba/.test(x.bajada);
return r;
''')

    # Prendida («Solo el dueño», como venía): Diego propone el ajuste y el stock no cambia. Rosa lo aprueba en «Ajustes de
    # stock» y recién ahí cambia, con el movimiento a nombre de los dos
    esc('tr-tienda-ajuste-directo-prendida', r'''
TR.prender(['ajuste-directo']);
await como('dr'); await SC.ir('producto-polo-basico');
const p = C.producto('polo-basico');
window.__x = { boton: SC.limpio(document.querySelector('.enc [data-accion=ajustar-stock]')) };
await SC.toque('.enc [data-accion=ajustar-stock]', 600);
window.__x.titulo = SC.titulo(); window.__x.panel = SC.texto();
window.__x.clave = document.querySelector('#aj-var').value; window.__x.s0 = C.stockVar(p, window.__x.clave, 'gam');
await SC.poner('#aj-cuenta', String(window.__x.s0 + 1));
await SC.toque('#aj-ok', 800);
const a = C.ajustesPorAprobar().slice(-1)[0] || {};
window.__x.a = a.id; window.__x.quien = a.quien; window.__x.s1 = C.stockVar(p, window.__x.clave, 'gam');
await SC.ir('stock-ajustes'); window.__x.bajada = SC.limpio(document.querySelector('.enc__bajada'));
await como('rq'); await SC.ir('stock-ajustes');
await SC.toque('[data-accion=ajuste-aprobar][data-id="' + a.id + '"]', 700);
''', r'''
const x = window.__x, p = C.producto('polo-basico'), m = C.E.ajustes[C.E.ajustes.length - 1] || {};
const r = { boton: x.boton, titulo: x.titulo, propuso: [x.a, x.quien], stock: [x.s0, x.s1, C.stockVar(p, x.clave, 'gam')], mov: m, bajada: x.bajada };
r.ok = x.boton === 'Proponer un ajuste' && x.titulo === 'Proponer un ajuste de stock' && x.quien === 'dr' && x.s1 === x.s0 && /otra persona lo aprueba/.test(x.panel)
  && /recién cuando otra persona lo aprueba/.test(x.bajada) && C.stockVar(p, x.clave, 'gam') === x.s0 + 1 && m.quien === 'dr' && m.aprobo === 'rq';
return r;
''')

    # ---------- Lo que uno mismo había propuesto y todavía espera (ajuste-directo) ----------
    # La tienda de ejemplo trae dos ajustes por aprobar: uno de Diego (jean slim, hoy a las 09:10) y uno de Lucía (polo
    # básico, ayer). Quien ajusta sin esperar a otro, según la regla, tampoco espera a otro para lo que él mismo propuso:
    # «Nadie aprueba lo suyo» es una traba, y vale solo para quien la regla hace esperar.
    # Lo que se repite: la propuesta pendiente de quien entró y su fila en «Ajustes de stock» (lo que dice, la frase de
    # estado y los botones), y el aviso del catálogo
    PROPIA = r'''
const a = C.ajustesPorAprobar().find(y => y.quien === C.E.sesion.persona) || {}, p = C.producto(a.p);
const fila = () => {
  const b = document.querySelector('#contenido .tarea [data-accion][data-id="' + a.id + '"]'), t = b && b.closest('.tarea');
  return t ? { dice: SC.limpio(t.querySelector('.tarea__texto')), estado: SC.limpio(t.querySelector('.tarea__texto .estado')),
    botones: [...t.querySelectorAll('.tarea__botones .btn')].map(SC.limpio) } : null;
};
'''
    CATALOGO = r'''
await SC.ir('productos');
window.__x = { aviso: SC.limpio(document.querySelector('#contenido .aviso-fila > span')) };
await SC.ir('stock-ajustes');
'''

    # Apagada (de fábrica): Diego ajusta stock sin esperar a nadie, así que aprueba la propuesta que él mismo dejó. La fila
    # no dice que la aprueba otra persona: dice que puede aprobarla, con «Retirar» y «Aprobar» (lo suyo se retira, no se
    # rechaza). Al aprobarla el stock cambia y queda aprobada a su nombre, sin pedir a nadie. En «Resueltos» él lee «Lo
    # aprobó usted» y la dueña, su nombre. El aviso del catálogo tampoco le dice que lo que espera lo aprueba otra persona
    esc('tr-tienda-ajuste-propio-apagada', "await como('dr');" + CATALOGO + PROPIA + r'''
Object.assign(window.__x, { id: a.id, regla: C.regla('ajuste-directo'), s0: C.stockVar(p, a.v, a.sede), cant: a.cant, movs: C.E.ajustes.length,
  prop: C.ajustesPorAprobar().length, fila: fila() });
C.acciones['ajuste-rechazar']({ dataset: { id: a.id } }); await SC.pausa(350);
window.__x.rechazo = SC.titulo(); C.cerrarTodo(); await SC.pausa(200);
const b = document.querySelector('[data-accion=ajuste-aprobar][data-id="' + a.id + '"]');
window.__x.ofrece = !!b && b.getAttribute('aria-disabled') !== 'true';
if (b) await SC.toque(b, 700);
window.__x.pide = TR.pide(); window.__x.toast = SC.aviso();
const resuelta = async () => {
  await SC.toque('[data-accion=ver-ajustes][data-valor=resueltos]', 500);
  const t = [...document.querySelectorAll('#contenido .tarea')].find(f => f.querySelector('a[href="#producto-' + a.p + '"]'));
  return SC.limpio(t && t.querySelector('.tarea__texto'));
};
window.__x.resuelta = await resuelta();
await como('rq'); window.__x.resueltaDuena = await resuelta();
''', r'''
const x = window.__x, a = C.E.catalogoExtra.propuestos.find(y => y.id === x.id) || {}, p = C.producto(a.p), f = x.fila || {}, res = a.resolvio || {};
const s1 = p ? C.stockVar(p, a.v, a.sede) : null, m = C.E.ajustes[C.E.ajustes.length - 1] || {};
const r = { regla: x.regla, aviso: x.aviso, fila: x.fila, ofrece: x.ofrece, rechazo: x.rechazo, pide: x.pide, toast: x.toast, stock: [x.s0, s1], situacion: a.situacion,
  aprobo: res.quien, mov: { p: m.p, v: m.v, cant: m.cant, quien: m.quien, aprobo: m.aprobo }, movs: C.E.ajustes.length - x.movs,
  prop: C.ajustesPorAprobar().length - x.prop, resuelta: x.resuelta, resueltaDuena: x.resueltaDuena, promete: TT.promete((f.dice || '') + '. ' + x.aviso) };
r.ok = x.regla === 'stock' && a.quien === 'dr' && !/aprueba otra persona/.test(f.dice || 'aprueba otra persona')
  && f.estado === 'Usted ajusta stock sin esperar a otra persona: puede aprobarlo.' && (f.botones || []).join(',') === 'Retirar,Aprobar'
  && x.ofrece && !x.rechazo && !x.pide && x.s0 + x.cant >= 0 && s1 === x.s0 + x.cant && a.situacion === 'aprobado' && res.quien === 'dr'
  && r.movs === 1 && m.p === a.p && m.v === a.v && m.cant === x.cant && m.quien === 'dr' && m.aprobo === 'dr' && r.prop === -1
  && /Lo propuso usted [^.]*\. Lo aprobó usted [^.]*\. El stock pasó de /.test(x.resuelta)
  && /Lo propuso Diego Ramos [^.]*\. Lo aprobó Diego Ramos [^.]*\. El stock pasó de /.test(x.resueltaDuena)
  && /ajustes? de stock esperan? aprobación\./.test(x.aviso) && !/otra persona/.test(x.aviso) && !r.promete.length;
return r;
''')

    # Apagada, y lo que hay ya no alcanza para lo que el ajuste quita: «Aprobar» sale apagado, como en lo que propuso
    # otra persona, y lo explica «no alcanza». La fila no le dice que puede aprobarlo, y tampoco que lo aprueba otra
    # persona. Ni el botón ni la acción cambian el stock: no baja de cero
    esc('tr-tienda-ajuste-propio-no-alcanza', "await como('dr');" + CATALOGO + PROPIA + r'''
p.stock[a.v][a.sede] = 0; C.guardar(); C.resolver(); await SC.pausa(350);
Object.assign(window.__x, { id: a.id, regla: C.regla('ajuste-directo'), cant: a.cant, movs: C.E.ajustes.length, fila: fila() });
const b = document.querySelector('[data-accion=ajuste-aprobar][data-id="' + a.id + '"]');
window.__x.apagado = !!b && b.getAttribute('aria-disabled') === 'true';
if (b) await SC.toque(b, 500);
C.acciones['ajuste-aprobar']({ dataset: { id: a.id } }); await SC.pausa(400);
''', r'''
const x = window.__x, a = C.E.catalogoExtra.propuestos.find(y => y.id === x.id) || {}, p = C.producto(a.p), f = x.fila || {};
const r = { regla: x.regla, quien: a.quien, cant: x.cant, fila: x.fila, apagado: x.apagado, stock: p ? C.stockVar(p, a.v, a.sede) : null, situacion: a.situacion,
  movs: C.E.ajustes.length - x.movs };
r.ok = x.regla === 'stock' && a.quien === 'dr' && x.cant < 0 && /no alcanza/.test(f.dice || '') && !/aprueba otra persona|puede aprobarlo/.test(f.dice || 'aprueba otra persona')
  && !f.estado && (f.botones || []).join(',') === 'Retirar,Aprobar' && x.apagado && r.stock === 0 && a.situacion === 'propuesto' && r.movs === 0;
return r;
''')

    # Lo que no cambia: a quien la regla hace esperar, lo suyo lo aprueba otra persona. La fila lo dice, con su candado, y
    # ofrece solo «Retirar»; el aviso del catálogo también lo dice. Y por si la pantalla quedó abierta de antes, la acción
    # de aprobar vuelve a preguntar: el stock no cambia y el ajuste sigue propuesto
    def sigue_esperando(nombre, entra, regla, quien):
        esc(nombre, entra + CATALOGO + PROPIA + r'''
Object.assign(window.__x, { id: a.id, regla: C.regla('ajuste-directo'), s0: C.stockVar(p, a.v, a.sede), movs: C.E.ajustes.length, fila: fila(),
  ofrece: !!document.querySelector('[data-accion=ajuste-aprobar][data-id="' + a.id + '"]') });
C.acciones['ajuste-aprobar']({ dataset: { id: a.id } }); await SC.pausa(400);
''', r'''
const x = window.__x, a = C.E.catalogoExtra.propuestos.find(y => y.id === x.id) || {}, p = C.producto(a.p), f = x.fila || {};
const r = { regla: x.regla, quien: a.quien, aviso: x.aviso, fila: x.fila, ofrece: x.ofrece, stock: [x.s0, p ? C.stockVar(p, a.v, a.sede) : null], situacion: a.situacion,
  movs: C.E.ajustes.length - x.movs };
r.ok = x.regla === '%s' && a.quien === '%s' && f.estado === 'Lo propuso usted: lo aprueba otra persona.' && (f.botones || []).join(',') === 'Retirar' && !x.ofrece
  && r.stock[1] === x.s0 && a.situacion === 'propuesto' && r.movs === 0 && /ajustes? de stock esperan? a que otra persona los? apruebe\./.test(x.aviso);
return r;
''' % (regla, quien))

    # Prendida («Solo el dueño»): lo que propuso Diego espera a otra persona, como antes
    sigue_esperando('tr-tienda-ajuste-propio-prendida', "TR.prender(['ajuste-directo']);\nawait como('dr');", 'autorizar-reservado', 'dr')
    # De fábrica: Lucía no tiene el permiso de ajustar stock. Lo que propuso espera a otra persona: es un permiso, no una traba
    sigue_esperando('tr-tienda-ajuste-propio-vendedora', "await como('lc');", 'stock', 'lc')

    # La ayuda de «Ajustes de stock» no contradice la pantalla: de fábrica, quien ajusta sin esperar a otro aprueba lo
    # suyo, así que la ayuda no dice que nadie aprueba lo que propuso
    esc('tr-tienda-ajuste-propio-ayuda', "await como('dr'); await SC.ir('stock-ajustes');" + PROPIA + r'''
window.__x = { fila: fila(), frases: ((window.MAQUETA.ayudaPantallas || {})['stock-ajustes'] || {}).frases || [] };
''', r'''
const x = window.__x, f = x.fila || {}, r = Object.assign({}, x);
r.ok = (f.botones || []).indexOf('Aprobar') >= 0 && x.frases.length === 3 && !x.frases.some(t => /Nadie aprueba lo que propuso/i.test(t))
  && x.frases.some(t => /Reglas de su tienda/.test(t));
return r;
''')

    # Inicio: si lo único que espera es lo que propuso Diego, el aviso no lo nombra como si fuera otra persona («…de
    # Diego») ni le ofrece rechazarlo: lo suyo se aprueba o se retira
    esc('tr-tienda-ajuste-propio-inicio', r'''
await como('dr');
C.ajustesPorAprobar().filter(y => y.quien !== 'dr').forEach(y => { y.situacion = 'retirado'; y.resolvio = { situacion: 'retirado', quien: y.quien, fecha: C.ahora() }; });
C.guardar(); C.resolver(); await pausa(350);
const t = [...document.querySelectorAll('#contenido .tarea')].find(f => /ajustes? de stock/.test((f.querySelector('.tarea__texto b') || {}).textContent || ''));
window.__x = { quedan: C.ajustesPorAprobar().map(y => y.quien), titulo: SC.limpio(t && t.querySelector('.tarea__texto b')), texto: SC.limpio(t && t.querySelector('.tarea__texto .medio')) };
''', r'''
const x = window.__x, r = Object.assign({}, x);
r.ok = x.quedan.join(',') === 'dr' && x.titulo === 'Apruebe o retire su ajuste de stock' && !/Diego|rechace/i.test(x.titulo || 'Diego');
return r;
''')
