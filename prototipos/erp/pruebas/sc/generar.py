# La prueba «sc»: «Su caja» en el punto de venta, que pidió la fundadora el 8-dic-2026. Al tocar el nombre de la
# caja se ve solo esa caja: sus ventas del turno, por medio de pago; se anota el dinero que entra o sale aparte de las
# ventas, y la cierra quien la abrió o quien tiene «Ver y cerrar todas las cajas». Quien lleva caja igual ve «Cerrar la
# caja»: si está a nombre de otra persona, esa persona la cierra ahí, con su PIN si la tienda lo prende (EX-24 y EX-27).
# Las ayudas están en su-caja.js.
# Genera escenas.json.
# Uso, desde prototipos/erp/pruebas: python3 sc/generar.py
import json, os

AQUI = os.path.dirname(os.path.abspath(__file__))
SC = open(os.path.join(AQUI, 'su-caja.js'), encoding='utf-8').read()
TR = open(os.path.join(AQUI, '..', 'tr', 'trabas.js'), encoding='utf-8').read()

esc = []


# Desde el 9-dic-2026 las trabas y el PIN vienen apagados (EX-27, prueba tr). La escena que prueba uno prendido lo
# prende primero, como lo haría el dueño: «prender» nombra las reglas (TR.prender, tr/trabas.js)
def escena(nombre, antes, revisar, ruta='venta-nueva', prender=None, **extra):
    pre = SC + '\n' + (TR + '\nTR.prender(' + json.dumps(prender) + ');\n' if prender else '')
    e = {'nombre': nombre, 'ruta': ruta, 'antes': pre + antes, 'revisar': revisar}
    e.update(extra)
    esc.append(e)


CEL = {'w': 390, 'h': 844}

# ---------- Por dónde se entra ----------
# Lucía cuenta a ciegas y vende en la caja de Gamarra, que abrió Diego: ve lo suyo, sin totales. Ve «Cerrar la caja» y
# el panel le dice que la cierra Diego ahí mismo (EX-24). De fábrica no se pide el PIN (EX-27): «Lo hace aquí mismo»;
# con el PIN prendido, «Pone su PIN aquí mismo»
ANTES_CABECERA = r'''
await SC.quien('lc'); await SC.abrir();
'''
CABECERA = r'''
const p = document.getElementById('sc-panel'), t = SC.texto(), b = document.getElementById('pdv-caja');
const r = { titulo: SC.titulo(), vuelto: !!document.querySelector('#sc-panel .vuelto'), debe: /Debería haber/.test(t),
  entrada: !!document.querySelector('#sc-entrada'), salida: !!document.querySelector('#sc-salida'), cerrar: !!document.querySelector('#sc-cerrar'),
  laCierra: /La cierra Diego, que la abrió, o quien tiene el permiso «Ver y cerrar todas las cajas»\. {QUIEN} aquí mismo, al tocar «Cerrar la caja»\./.test(t), vacio: /Usted no anotó entradas ni salidas en este turno/.test(t), taxi: /Taxi/.test(t),
  nombre: /A nombre de\s*Diego/.test(t), vende: /Vende ahora\s*Lucía Cáceres/.test(t), popup: b && b.getAttribute('aria-haspopup'), etiqueta: b && b.getAttribute('aria-label'),
  movs: SC.limpio(document.querySelector('#sc-t-movs')), ventas: (SC.ventas() || {}).titulo, nota: /Aquí ve lo suyo: sus ventas y lo que anotó usted\./.test(t) };
r.etiquetaPanel = document.querySelector('#capas .panel').getAttribute('aria-labelledby');
r.ok = !!p && r.titulo === 'Su caja' && r.etiquetaPanel === 'sc-titulo' && !r.vuelto && !r.debe && r.entrada && r.salida && r.cerrar && r.laCierra && r.vacio && !r.taxi && r.nombre
  && r.vende && r.popup === 'dialog' && /Diego/.test(r.etiqueta || '') && r.movs === 'Entradas y salidas de dinero' && r.ventas === 'Sus ventas del turno' && r.nota;
return r;
'''
escena('sc-lc-cabecera', ANTES_CABECERA, CABECERA.replace('{QUIEN}', 'Lo hace'))
escena('sc-lc-cabecera-pin', ANTES_CABECERA, CABECERA.replace('{QUIEN}', 'Pone su PIN'), prender=['pin-autoriza'])

escena('sc-lc-menu', r'''
await SC.quien('lc'); window.__items = await SC.menu();
''', r'''
const it = window.__items || [];
await SC.item('Su caja');
const r = { items: it, su: it.some(x => /Su caja/.test(x)), gasto: it.some(x => /Anotar un gasto de la caja/.test(x)), cerrar: it.some(x => /Cerrar la caja/.test(x)),
  panel: !!document.getElementById('sc-panel'), titulo: SC.titulo() };
r.ok = r.su && r.gasto && r.cerrar && r.panel && r.titulo === 'Su caja';
return r;
''')

# Diego, que la abrió y ve lo esperado: «Debería haber», su cuenta, lo de todos en el turno y «Cerrar la caja»
escena('sc-dr-ve', r'''
await SC.quien('dr'); await SC.abrir();
''', r'''
const v = document.querySelector('#sc-panel .vuelto b'), t = SC.texto();
const filas = SC.filasDl(document.querySelector('#sc-panel section[aria-label="Lo que debería haber"] dl'));
const r = { vuelto: SC.limpio(v), esperado: SC.soles(C.saldoLugar('caja-gam')), filas, suma: SC.r2(filas.reduce((a, f) => a + f[1], 0)),
  cerrar: !!document.querySelector('#sc-cerrar'), taxi: /Taxi para traer la mercadería/.test(t), nota: /Aquí ve lo suyo/.test(t), vende: /Vende ahora/.test(t),
  ventas: (SC.ventas() || {}).titulo };
C.cerrarTodo(); await SC.pausa(300);
r.items = await SC.menu();
r.ok = r.vuelto === r.esperado && Math.abs(r.suma - C.saldoLugar('caja-gam')) < 0.005 && r.cerrar && r.taxi && !r.nota && !r.vende && r.items.some(x => /Cerrar la caja/.test(x))
  && r.ventas === 'Ventas del turno';
return r;
''')

# ---------- Las ventas del turno ----------
# Lo pidió la fundadora al ver el panel como Lucía: las ventas del turno, por medio de pago. Todo se compara con
# SC.esperadas, que las cuenta desde los datos y no desde pdv.js

# Rosa ve lo esperado: todas las ventas de la caja, cada medio con cuántas ventas y cuánto, y el total, que es la suma
# de los cobros del turno. Va entre los botones y las entradas y salidas, que se llaman así y dicen que son aparte
escena('sc-rq-ventas', r'''
await SC.quien('rq'); await SC.abrir(); await SC.verVentas();
''', r'''
const s = SC.ventas(), d = SC.esperadas('caja-gam'), t = SC.texto();
const nodos = ['.sc-botones', SC.VENTAS, '#sc-panel section[aria-labelledby="sc-t-movs"]'].map(q => document.querySelector(q));
const r = { vista: s, esperado: d, debe: /Debería haber/.test(t), movs: SC.limpio(document.querySelector('#sc-t-movs')), aparte: /Aparte de las ventas\./.test(t),
  orden: nodos.every(Boolean) && !!(nodos[0].compareDocumentPosition(nodos[1]) & 4) && !!(nodos[1].compareDocumentPosition(nodos[2]) & 4), suma: SC.r2(s.filas.reduce((a, f) => a + f[2], 0)) };
r.ok = s.titulo === 'Ventas del turno' && d.n >= 3 && d.filas.length >= 3 && s.cuenta === d.n && JSON.stringify(s.filas) === JSON.stringify(d.filas)
  && d.porCobrar === 0 && s.total === d.cobros && s.total === r.suma && r.debe && r.orden && r.movs === 'Entradas y salidas de dinero' && r.aparte;
return r;
''')

# Lucía cuenta a ciegas: ve sus ventas, con sus montos (también el efectivo) y su total; no ve «Debería haber» ni las
# ventas de Diego en esa caja
escena('sc-lc-ventas', r'''
await SC.quien('lc'); await SC.abrir(); await SC.verVentas();
''', r'''
const s = SC.ventas(), suyas = SC.esperadas('caja-gam', 'lc'), todas = SC.esperadas('caja-gam'), t = SC.texto(), ef = C.medio('efectivo').nombre;
const deDiego = C.E.ventas.filter(v => todas.ids.indexOf(v.id) >= 0 && v.vendedor === 'dr').map(v => v.id);
const r = { vista: s, suyas, deDiego, debe: /Debería haber/.test(t), vuelto: !!document.querySelector('#sc-panel .vuelto'), nota: /Aquí ve lo suyo: sus ventas y lo que anotó usted\./.test(t) };
r.ok = s.titulo === 'Sus ventas del turno' && suyas.n >= 3 && s.cuenta === suyas.n && JSON.stringify(s.filas) === JSON.stringify(suyas.filas) && s.total === suyas.total
  && SC.filaDe(s, ef)[2] > 0 && SC.filaDe(s, ef)[2] === SC.filaDe(suyas, ef)[2]
  && deDiego.length > 0 && suyas.ids.every(id => deDiego.indexOf(id) < 0) && s.cuenta === todas.n - deDiego.length && s.total < todas.total
  && !r.debe && !r.vuelto && r.nota;
return r;
''')

# Una venta pagada con dos medios, cobrada en el punto de venta: cuenta una vez arriba y en los dos medios, cada uno con su parte
escena('sc-dos-medios', r'''
await SC.quien('rq'); await SC.abrir(); window.__x = { antes: SC.ventas() }; C.cerrarTodo(); await SC.pausa(300);
await SC.toque('[data-accion=pdv-cat][data-valor=todo]', 250);
await SC.toque('[data-accion=pdv-prod][data-id="jean-slim"]', 450);
const cs = [...document.querySelectorAll('#capas [data-clave]')].filter(b => !b.className.includes('--sin'));
if (cs.length) { cs[0].click(); await SC.pausa(450); }
await SC.toque('[data-accion=pdv-cobrar]', 650);
await SC.toque('#capas [data-medio=efectivo]', 450);
await SC.toque('#capas [data-dos="1"]', 450);
const m2 = document.querySelector('#medio2'); m2.value = 'tarjeta'; m2.dispatchEvent(new Event('change', { bubbles: true })); await SC.pausa(400);
const mo = document.querySelector('#monto2'); mo.value = '50'; mo.dispatchEvent(new Event('change', { bubbles: true })); await SC.pausa(450);
window.__x.n0 = C.E.ventas.length;
await SC.toque('#confirmar-cobro', 900);
window.__x.venta = C.E.ventas.length > window.__x.n0 ? C.E.ventas[C.E.ventas.length - 1].id : null;
C.cerrarTodo(); await SC.pausa(300);
await SC.abrir(); await SC.verVentas();
''', r'''
const x = window.__x, v = C.venta(x.venta), s = SC.ventas(), d = SC.esperadas('caja-gam');
const ef = C.medio('efectivo').nombre, ta = C.medio('tarjeta').nombre;
const parte = (m) => SC.r2(v.cobros.filter(c => c.medio === m).reduce((a, c) => a + c.monto, 0));
const mas = (n, i) => SC.r2(SC.filaDe(s, n)[i] - SC.filaDe(x.antes, n)[i]);
const r = { venta: v && { id: v.id, caja: v.caja, cobros: v.cobros.map(c => [c.medio, c.monto]), total: C.totalVenta(v) }, antes: x.antes, vista: s };
r.ok = !!v && v.caja === 'caja-gam' && v.cobros.length === 2 && parte('tarjeta') === 50 && parte('efectivo') > 0
  && s.cuenta === x.antes.cuenta + 1 && mas(ef, 1) === 1 && mas(ef, 2) === parte('efectivo') && mas(ta, 1) === 1 && mas(ta, 2) === 50
  && SC.r2(s.total - x.antes.total) === SC.r2(C.totalVenta(v)) && JSON.stringify(s.filas) === JSON.stringify(d.filas) && s.total === d.total;
return r;
''')

# Lo que cambia una venta después: un cobro corregido de efectivo a Yape cuenta en Yape, la anulada no cuenta, lo que
# quedó por cobrar y lo devuelto van en su fila, y todo suma el total. Lo mismo para Rosa y, solo lo suyo, para Lucía
escena('sc-ventas-casos', r'''
const desde = C.inicioTurno('caja-gam'), f = C.ahora();
const lc = C.E.ventas.filter(v => (v.caja || C.sede(v.sede).caja) === 'caja-gam' && v.fecha >= desde && !v.anulada && v.vendedor === 'lc' && v.cobros.length === 1);
const efe = lc.filter(v => v.cobros[0].medio === 'efectivo'), otra = lc.filter(v => v.cobros[0].medio !== 'efectivo');
const corr = efe[0], dev = efe[1], anul = efe[2], debe = otra[0];
// Como lo deja «Corregir cómo le pagaron»: el cobro queda marcado, sale del efectivo y entra a Yape
const c0 = corr.cobros[0]; c0.corregido = true;
corr.cobros.push({ medio: 'efectivo', monto: -c0.monto, fecha: f, tipo: 'reemplazo' }, { medio: 'yape', monto: c0.monto, fecha: f, tipo: 'reemplazo' });
(dev.devoluciones = dev.devoluciones || []).push({ linea: 0, cant: 1, monto: 30, motivo: 'Prueba sc', fecha: f });
dev.cobros.push({ medio: 'efectivo', monto: -30, fecha: f, tipo: 'devolucion' });
anul.anulada = true;
debe.cobros[0].monto = SC.r2(debe.cobros[0].monto - 20);
window.__x = { corr: corr.id, dev: dev.id, anul: anul.id, debe: debe.id };
C.guardar();
await SC.quien('rq'); await SC.abrir(); await SC.verVentas();
''', r'''
const x = window.__x, rq = SC.ventas(), dRq = SC.esperadas('caja-gam');
await SC.quien('lc'); await SC.abrir();
const lc = SC.ventas(), dLc = SC.esperadas('caja-gam', 'lc'), yp = C.medio('yape').nombre, ef = C.medio('efectivo').nombre;
const bien = (s, d) => s.cuenta === d.n && JSON.stringify(s.filas) === JSON.stringify(d.filas) && s.total === d.total && s.total === SC.r2(s.filas.reduce((a, f) => a + f[2], 0));
const fin = (s) => s.filas.slice(-2).map(f => f[0]).join();
const r = { x, rq, dRq, lc, dLc };
r.ok = !!(x.corr && x.dev && x.anul && x.debe) && bien(rq, dRq) && bien(lc, dLc) && dRq.ids.indexOf(x.anul) < 0 && dLc.ids.indexOf(x.anul) < 0
  && SC.filaDe(rq, 'Por cobrar').join() === 'Por cobrar,1,20' && SC.filaDe(rq, 'Devoluciones').join() === 'Devoluciones,1,-30'
  && SC.filaDe(lc, 'Por cobrar').join() === 'Por cobrar,1,20' && SC.filaDe(lc, 'Devoluciones').join() === 'Devoluciones,1,-30'
  && fin(rq) === 'Por cobrar,Devoluciones' && fin(lc) === 'Por cobrar,Devoluciones' && SC.filaDe(lc, yp)[1] === 2 && SC.filaDe(lc, ef)[1] === 1;
return r;
''')

# Un turno nuevo empieza sin ventas: Diego cierra la caja y la vuelve a abrir. Lucía lee que ella no tiene.
# La maqueta vive el 4-dic con la hora de la computadora, y las ventas de ejemplo de ese día en Gamarra van de
# 09:44 a 15:47: cerrar «ahora» en la mañana dejaba las de la tarde dentro del turno nuevo, y la escena fallaba
# antes de las 15:47 (9-dic-2026). Diego cierra a las 20:00, después de la última venta, como se cierra un día
escena('sc-ventas-vacio', r'''
await SC.quien('dr'); await SC.abrir();
window.__x = { antes: SC.ventas() };
C.ahora = function () { return C.dia(0, '20:00'); };
await SC.toque('#sc-cerrar', 700);
await SC.poner('#k-contado', String(C.saldoLugar('caja-gam')));
await SC.toque('#ok-cierre', 900);
C.cerrarTodo(); await SC.pausa(300);
await SC.abrir();
await SC.toque(SC.capa().querySelector('[data-accion=abrir-caja]'), 600);
await SC.toque('#ok-abrir', 800);
C.cerrarTodo(); await SC.pausa(300);
await SC.abrir();
''', r'''
const x = window.__x, dr = SC.ventas(), ab = C.E.dinero.cajas['caja-gam'] || {};
await SC.quien('lc'); await SC.abrir();
const lc = SC.ventas();
const r = { antes: x.antes && x.antes.cuenta, dr, lc, abierta: !!ab.abierta, desde: C.hora(C.inicioTurno('caja-gam')) };
r.ok = r.antes > 0 && r.abierta && dr.titulo === 'Ventas del turno' && dr.cuenta === 0 && !dr.filas.length && dr.total === null && dr.vacio === 'Todavía no hay ventas en este turno.'
  && lc.titulo === 'Sus ventas del turno' && lc.cuenta === 0 && !lc.filas.length && lc.vacio === 'Todavía no tiene ventas en este turno.';
return r;
''')

# Con los montos tapados, cada monto de la sección se tapa; cuántas ventas se sigue leyendo
escena('sc-ventas-tapados', r'''
await SC.quien('lc'); C.taparMontos(true); await SC.pausa(300); await SC.abrir(); await SC.verVentas();
''', r'''
const dd = [...document.querySelectorAll(SC.VENTAS + ' dd')];
const r = { dd: dd.length, tapados: dd.filter(x => x.querySelector('.monto[data-tapa]')).length, cuenta: SC.limpio(document.querySelector(SC.VENTAS + ' .bloque__enc > span')),
  marca: document.documentElement.getAttribute('data-montos') };
r.ok = r.marca === 'ocultos' && r.dd >= 3 && r.tapados === r.dd && /^\d+ ventas$/.test(r.cuenta) && !document.querySelector(SC.VENTAS + ' .bloque__enc .monto');
return r;
''')

# ---------- Entrada de dinero ----------
escena('sc-lc-entrada-afuera', r'''
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('entrada', { monto: '50', motivo: 'sencillo' });
''', r'''
const a = window.__sc, m = SC.ultimo(), f = SC.filas(), av = SC.aviso();
const r = { dCaja: SC.r2(SC.saldo('caja-gam') - a.gam), dBanco: SC.r2(SC.saldo('banco') - a.banco), dYape: SC.r2(SC.saldo('yape') - a.yape), n: SC.cuantos() - a.n, mov: m, filas: f, aviso: av };
r.ok = r.dCaja === 50 && r.dBanco === 0 && r.dYape === 0 && r.n === 1 && m.tipo === 'entrada' && m.lugar === 'caja-gam' && m.quien === 'lc' && m.motivo === 'sencillo' && m.cuenta === 'aporte'
  && f.length === 1 && /Entrada: sencillo para el vuelto/.test(f[0]) && /\+S\/ 50\.00/.test(f[0]) && /Lucía/.test(f[0])
  && /Anotó una entrada de S\/ 50\.00/.test(av) && !/quedan/i.test(av);
return r;
''')

# Del banco a la caja: sale de uno y entra en la otra, al céntimo
escena('sc-dr-entrada-banco', r'''
await SC.quien('dr'); await SC.abrir(); SC.antes();
await SC.mover('entrada', { monto: '120.50', motivo: 'sencillo', lugar: 'banco' });
''', r'''
const a = window.__sc, m = SC.ultimo(), f = SC.filas(), av = SC.aviso();
const r = { dCaja: SC.r2(SC.saldo('caja-gam') - a.gam), dBanco: SC.r2(SC.saldo('banco') - a.banco), dYape: SC.r2(SC.saldo('yape') - a.yape), n: SC.cuantos() - a.n, mov: m, filas: f, aviso: av };
r.ok = r.dCaja === 120.5 && r.dBanco === -120.5 && r.dYape === 0 && r.n === 1 && m.tipo === 'pase' && m.de === 'banco' && m.a === 'caja-gam' && m.quien === 'dr'
  && f.some(x => /\+S\/ 120\.50/.test(x)) && /En la caja quedan/.test(av);
return r;
''')

# «Lo puso el dueño»: viene de afuera (no pregunta de dónde) y pide quién lo puso, entre los dueños
escena('sc-dr-entrada-dueno', r'''
await SC.quien('dr'); await SC.abrir(); SC.antes();
await SC.mover('entrada', { monto: '80', motivo: 'dueno', ok: false });
window.__x = { lugarOculto: document.querySelector('#sc-lugar-campo').hidden, personas: [...document.querySelectorAll('#capas [data-persona]')].map(b => b.dataset.persona) };
await SC.toque('#sc-ok', 500);
window.__x.err = SC.errores(); window.__x.n = SC.cuantos() - window.__sc.n;
await SC.llenar({ persona: 'rq' });
''', r'''
const x = window.__x, m = SC.ultimo(), f = SC.filas();
const r = Object.assign({}, x, { mov: m, filas: f, n2: SC.cuantos() - window.__sc.n, dCaja: SC.r2(SC.saldo('caja-gam') - window.__sc.gam) });
r.ok = x.lugarOculto && x.personas.join() === 'rq,jq' && x.err.some(t => /Elija quién lo puso/.test(t)) && x.n === 0 && r.n2 === 1
  && m.tipo === 'entrada' && m.persona === 'rq' && m.motivo === 'dueno' && r.dCaja === 80 && f.some(t => /Entrada: lo puso Rosa/.test(t));
return r;
''')

# ---------- Salida de dinero ----------
# «Un gasto» con Gastos en el plan: lleva su tipo y sale en Gastos
escena('sc-lc-gasto-p2', r'''
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('salida', { monto: '20', motivo: 'gasto', ok: false });
window.__x = { tipos: [...document.querySelectorAll('#capas [data-gasto]')].map(b => b.dataset.gasto), nota: SC.limpio(document.querySelector('#sc-gasto-campo .campo__nota')) };
await SC.llenar({ gasto: true, nota: 'Prueba sc: escoba nueva' });
''', r'''
const a = window.__sc, m = SC.ultimo(), x = window.__x;
const r = Object.assign({}, x, { mov: m, aviso: SC.aviso(), dCaja: SC.r2(SC.saldo('caja-gam') - a.gam), plan: C.E.negocioDatos.plan });
C.cerrarTodo(); C.E.sesion.persona = 'rq'; C.guardar(); await SC.ir('gastos'); await SC.toque('#tab-gastos-lista', 700);
r.enGastos = /Prueba sc: escoba nueva/.test(SC.limpio(document.getElementById('contenido')));
r.ok = r.plan === 'p2' && x.tipos.length > 0 && /Queda en Gastos/.test(x.nota) && m.tipo === 'gasto' && !!m.tipoId && m.lugar === 'caja-gam' && m.quien === 'lc' && r.dCaja === -20 && r.enGastos;
return r;
''')

# En Básico no hay Gastos: el gasto sale de la caja con la lista de siempre, sin tipo de Gastos
escena('sc-lc-gasto-p1', r'''
await SC.plan('p1'); await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('salida', { monto: '12', motivo: 'gasto', ok: false });
window.__x = { tipos: [...document.querySelectorAll('#capas [data-gasto]')].map(b => b.dataset.gasto), nota: !!document.querySelector('#sc-gasto-campo .campo__nota') };
await SC.llenar({ gasto: 'Bolsas y empaques', nota: 'Prueba sc: bolsas' });
''', r'''
const a = window.__sc, m = SC.ultimo(), x = window.__x, av = SC.aviso();
const r = Object.assign({}, x, { mov: m, aviso: av, dCaja: SC.r2(SC.saldo('caja-gam') - a.gam), plan: C.E.negocioDatos.plan, gastos: C.tieneFuncion('gastos'), filas: SC.filas() });
r.ok = r.plan === 'p1' && !r.gastos && x.tipos.join('|') === MAQUETA.gastos.join('|') && !x.nota && m.tipo === 'gasto' && m.cat === 'Bolsas y empaques' && !m.tipoId
  && r.dCaja === -12 && !/Ya sale en Gastos/.test(av) && r.filas.some(t => /12\.00/.test(t));
return r;
''')

# Con la regla prendida, desde S/ 100 se pide el PIN de otra persona: Lucía no se autoriza a sí misma y la salida queda
# con quien autorizó
escena('sc-lc-salida-pin', r'''
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('salida', { monto: '150', motivo: 'retiro', persona: 'rq' });
window.__x = { dlg: SC.texto(), gente: [...document.querySelectorAll('#capas .pdv-persona')].map(b => b.dataset.id), n0: SC.cuantos() - window.__sc.n };
''', r'''
const x = window.__x, a = window.__sc;
await SC.pin('dr');
const m = SC.ultimo(), f = SC.filas();
const r = Object.assign({}, x, { mov: m, filas: f, dCaja: SC.r2(SC.saldo('caja-gam') - a.gam), n: SC.cuantos() - a.n });
r.ok = /Hace falta una autorización/.test(x.dlg) && /sacar S\/ 150\.00 de la caja de Gamarra/.test(x.dlg) && x.gente.indexOf('lc') < 0 && x.gente.indexOf('dr') >= 0 && x.n0 === 0
  && r.n === 1 && m.tipo === 'retiro' && m.autorizo === 'dr' && m.persona === 'rq' && m.cuenta === 'retiro' && r.dCaja === -150
  && f.some(t => /Salida: se lo llevó Rosa/.test(t) && /Lo autorizó Diego/.test(t));
return r;
''', prender=['salida-autoriza', 'pin-autoriza'])

# Por debajo del monto no pide nada; con la regla en «No se pide» tampoco, y queda anotada igual
escena('sc-lc-salida-sin-pin', r'''
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('salida', { monto: '99.99', motivo: 'otro', nota: 'Prueba sc: recarga del celular' });
window.__x = { sinPin: !document.querySelector('#pin-autoriza'), n1: SC.cuantos() - window.__sc.n, m1: SC.ultimo() };
SC.regla('salida-autoriza', 'no');
await SC.mover('salida', { monto: '150', motivo: 'otro', nota: 'Prueba sc: compra de focos' });
window.__x.sinPin2 = !document.querySelector('#pin-autoriza'); window.__x.n2 = SC.cuantos() - window.__sc.n;
''', r'''
const x = window.__x, m = SC.ultimo(), f = SC.filas();
const r = Object.assign({}, x, { mov: m, filas: f, dCaja: SC.r2(SC.saldo('caja-gam') - window.__sc.gam) });
r.ok = x.sinPin && x.n1 === 1 && x.m1.tipo === 'salida' && !x.m1.autorizo && x.sinPin2 && x.n2 === 2 && m.tipo === 'salida' && !m.autorizo
  && r.dCaja === SC.r2(-99.99 - 150) && f.some(t => /recarga del celular/.test(t)) && f.some(t => /compra de focos/.test(t));
return r;
''')

# Nunca sale más de lo que hay; a ciegas no se dice cuánto hay. «Otro» sin nota no se anota
escena('sc-lc-sin-saldo', r'''
await SC.quien('lc'); await SC.abrir(); SC.antes();
const hay = C.saldoLugar('caja-gam');
await SC.mover('salida', { monto: String(Math.ceil(hay) + 500), motivo: 'otro', nota: '' });
window.__x = { err: SC.errores(), n: SC.cuantos() - window.__sc.n };
''', r'''
const x = window.__x;
await SC.llenar({ monto: '10', nota: '' });
x.err2 = SC.errores(); x.n2 = SC.cuantos() - window.__sc.n;
await SC.llenar({ nota: 'Prueba sc: propina del cargador' });
const m = SC.ultimo();
const r = Object.assign({}, x, { mov: m, dCaja: SC.r2(SC.saldo('caja-gam') - window.__sc.gam) });
r.ok = x.n === 0 && x.err.some(t => /no alcanza para sacar eso/.test(t)) && !x.err.some(t => /S\//.test(t)) && x.err.some(t => /la nota es obligatoria/.test(t))
  && x.n2 === 0 && !x.err2.some(t => /alcanza/.test(t)) && x.err2.some(t => /Escriba para qué salió/.test(t))
  && m.tipo === 'salida' && m.nota === 'Prueba sc: propina del cargador' && r.dCaja === -10;
return r;
''')

# Diego ve cuánto hay. Depositar en el banco es un pase: sale de la caja y entra al banco
escena('sc-dr-banco', r'''
await SC.quien('dr'); await SC.abrir(); SC.antes();
const hay = C.saldoLugar('caja-gam');
await SC.mover('salida', { monto: String(Math.ceil(hay) + 500), motivo: 'banco' });
window.__x = { err: SC.errores(), n: SC.cuantos() - window.__sc.n, hay: SC.soles(hay), opciones: [...document.querySelectorAll('#sc-lugar option')].map(o => o.value),
  lugarVisible: !document.querySelector('#sc-lugar-campo').hidden };
''', r'''
const x = window.__x, a = window.__sc;
await SC.llenar({ monto: '100', lugar: 'banco' });
const m = SC.ultimo();
const r = Object.assign({}, x, { mov: m, sinPin: !document.querySelector('#pin-autoriza'), dCaja: SC.r2(SC.saldo('caja-gam') - a.gam), dBanco: SC.r2(SC.saldo('banco') - a.banco) });
r.ok = x.n === 0 && x.err.some(t => t.indexOf('En la caja de Gamarra hay ' + x.hay + '. No alcanza.') >= 0) && x.lugarVisible && x.opciones.join() === 'banco'
  && r.sinPin && m.tipo === 'pase' && m.de === 'caja-gam' && m.a === 'banco' && r.dCaja === -100 && r.dBanco === 100;
return r;
''')

# «Deshacer», en el aviso, quita lo recién anotado
escena('sc-deshacer', r'''
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('entrada', { monto: '25', motivo: 'sencillo' });
window.__x = { n1: SC.cuantos() - window.__sc.n, filas1: SC.filas().length };
await SC.toque('.toast button', 600);
''', r'''
const x = window.__x, a = window.__sc;
const r = Object.assign({}, x, { n2: SC.cuantos() - a.n, dCaja: SC.r2(SC.saldo('caja-gam') - a.gam), filas2: SC.filas().length, panel: !!document.getElementById('sc-panel') });
r.ok = x.n1 === 1 && x.filas1 === 1 && r.n2 === 0 && r.dCaja === 0 && r.filas2 === 0 && r.panel;
return r;
''')

# Con la caja cerrada: lo dice, no ofrece mover dinero y deja abrirla desde ahí
escena('sc-dr-cerrada', r'''
C.E.dinero.cajas['caja-gam'] = { abierta: null, cerrada: C.ahora(), quien: 'dr' }; C.guardar();
await SC.quien('dr'); await SC.abrir();
''', r'''
const t = SC.texto(), b = SC.capa().querySelector('[data-accion=abrir-caja]');
const r = { estado: /Cerrada/.test(t), nota: /está cerrada/.test(t), abrir: !!b, entrada: !!document.querySelector('#sc-entrada'), turno: !!document.querySelector('#sc-t-movs'),
  etiqueta: document.getElementById('pdv-caja').getAttribute('aria-label') };
await SC.toque(b, 600);
r.panelAbrir = !!document.querySelector('#ok-abrir');
await SC.toque('#ok-abrir', 800);
r.abierta = !!(C.E.dinero.cajas['caja-gam'] || {}).abierta;
r.ok = r.estado && r.nota && r.abrir && !r.entrada && !r.turno && /cerrada/.test(r.etiqueta || '') && r.panelAbrir && r.abierta;
return r;
''')

# ---------- Quién cierra ----------
# En su caja de Los Olivos, Lucía sí la cierra, a ciegas
escena('sc-lc-su-caja-oli', r'''
C.E.sesion.sede = 'oli'; C.guardar(); await SC.quien('lc');
window.__items = await SC.menu(); document.body.click(); await SC.pausa(250);
await SC.abrir();
''', r'''
const t = SC.texto();
const r = { items: window.__items, nombre: SC.limpio(document.getElementById('pdv-caja-nombre')), cerrar: !!document.querySelector('#sc-cerrar'), laCierra: /La cierra/.test(t),
  vuelto: !!document.querySelector('#sc-panel .vuelto') };
await SC.toque('#sc-cerrar', 700);
const tc = SC.texto(); r.ciego = /cuente el efectivo de la caja/.test(tc) && !SC.capa().querySelector('.vuelto'); r.cierre = tc.slice(0, 160);
r.ok = r.items.some(x => /Cerrar la caja/.test(x)) && /Los Olivos/.test(r.nombre) && r.cerrar && !r.laCierra && !r.vuelto && r.ciego;
return r;
''')

# EX-24: Lucía toca «Cerrar la caja» en la caja de Diego. Salen quienes la pueden cerrar, sacados de los datos del equipo:
# quien la abrió primero. Con el PIN de Diego, el cierre es de Diego, que ve lo esperado. Lucía sigue vendiendo y la abre
escena('sc-lc-cierra-ajena', r'''
await SC.quien('lc'); window.__items = await SC.menu(); await SC.item('Cerrar la caja');
''', r'''
const ab = C.E.dinero.cajas['caja-gam'], t = SC.texto();
const puedenCerrar = (ab, actor, sede) => C.E.equipo.filter(m => m.situacion === 'activa' && m.id !== actor && C.puede(m.rol, 'caja') && (m.id === ab.quien || C.puede(m.rol, 'cajas-todas')) && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0)).map(m => m.id).sort((x, y) => (y === ab.quien) - (x === ab.quien));
const esperada = puedenCerrar(ab, 'lc', 'gam');
const r = { items: window.__items, titulo: SC.titulo(), gente: [...document.querySelectorAll('#capas .pdv-persona')].map(b => b.dataset.id), esperada,
  texto: /Está a nombre de Diego desde las 08:55\. La cierra Diego, o quien tiene el permiso «Ver y cerrar todas las cajas», con su PIN aquí mismo\./.test(t),
  turno: /Al cerrarla termina el turno de Diego\. Quien siga vendiendo la abre a su nombre\./.test(t), panel0: !!document.querySelector('#ok-cierre'), cierres0: C.E.dinero.cierres.length };
await SC.pin('dr');
const tc = SC.texto(); r.cierre = SC.titulo(); r.ve = !!SC.capa().querySelector('.vuelto') && /Debería haber/.test(tc);
await SC.poner('#k-contado', String(C.saldoLugar('caja-gam')));
await SC.toque('#ok-cierre', 900);
const c = C.E.dinero.cierres[C.E.dinero.cierres.length - 1], k = C.E.dinero.cajas['caja-gam'];
r.registro = { quien: c.quien, caja: c.caja, aCiegas: c.aCiegas, abierta: k.abierta, nombre: k.quien };
r.vende = (C.E.borradores.venta || {}).vendedor;
C.cerrarTodo(); await SC.pausa(300); await SC.abrir();
r.abrir = !!SC.capa().querySelector('[data-accion=abrir-caja]');
r.ok = r.items.some(x => /Cerrar la caja/.test(x)) && r.titulo === 'Cerrar la caja de Gamarra' && esperada[0] === 'dr' && esperada.length > 1 && esperada.indexOf('lc') < 0 && r.gente.join() === esperada.join()
  && r.texto && r.turno && !r.panel0 && r.cierre === 'Cerrar la caja de Gamarra' && r.ve
  && C.E.dinero.cierres.length === r.cierres0 + 1 && c.quien === 'dr' && c.caja === 'caja-gam' && !c.aCiegas && !k.abierta && k.quien === 'dr' && r.vende === 'lc' && r.abrir;
return r;
''', prender=['pin-autoriza'])

# Con un PIN equivocado no se cierra nada: sigue abierta a nombre de Diego
escena('sc-lc-cierra-pin-mal', r'''
window.__c0 = C.E.dinero.cierres.length;
await SC.quien('lc'); await SC.abrir(); await SC.toque('#sc-cerrar', 600);
document.querySelector('#capas .pdv-persona[data-id="dr"]').click(); await SC.pausa(300);
for (let k = 0; k < 6; k++) { document.querySelector('#capas [data-tecla="0"]').click(); await SC.pausa(60); }
await SC.pausa(500);
''', r'''
const k = C.E.dinero.cajas['caja-gam'];
const r = { error: /Ese PIN no es/.test(SC.texto()), panel: !!document.querySelector('#ok-cierre'), cierres: C.E.dinero.cierres.length, abierta: !!k.abierta, nombre: k.quien };
r.ok = r.error && !r.panel && r.cierres === window.__c0 && r.abierta && r.nombre === 'dr';
return r;
''', prender=['pin-autoriza'])

# Quien no la abrió y no puede cerrar todas no sale: con la caja a nombre de Rosa y Diego como vendedor, Diego no está
escena('sc-lc-cierra-solo-quien-puede', r'''
C.E.dinero.cajas['caja-gam'].quien = 'rq'; C.E.equipo.find(m => m.id === 'dr').rol = 'vendedor'; C.guardar(); C.resolver(); await SC.pausa(300);
await SC.quien('lc'); await SC.abrir(); await SC.toque('#sc-cerrar', 600);
''', r'''
const puedenCerrar = (ab, actor, sede) => C.E.equipo.filter(m => m.situacion === 'activa' && m.id !== actor && C.puede(m.rol, 'caja') && (m.id === ab.quien || C.puede(m.rol, 'cajas-todas')) && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0)).map(m => m.id).sort((x, y) => (y === ab.quien) - (x === ab.quien));
const r = { titulo: SC.titulo(), gente: [...document.querySelectorAll('#capas .pdv-persona')].map(b => b.dataset.id), texto: /Está a nombre de Rosa desde las 08:55/.test(SC.texto()) };
r.esperada = puedenCerrar(C.E.dinero.cajas['caja-gam'], 'lc', 'gam');
r.ok = r.titulo === 'Cerrar la caja de Gamarra' && r.gente.join() === r.esperada.join() && r.gente[0] === 'rq' && r.gente.indexOf('dr') < 0 && r.gente.indexOf('lc') < 0 && r.texto;
return r;
''')

# Quien puede cerrar todas las cajas la cierra sin pedir otro PIN, aunque la haya abierto Diego
escena('sc-rq-cierra-directo', r'''
await SC.quien('rq'); window.__items = await SC.menu(); await SC.item('Cerrar la caja');
''', r'''
const r = { items: window.__items, panel: !!document.querySelector('#ok-cierre'), gente: document.querySelectorAll('#capas .pdv-persona').length, titulo: SC.titulo() };
r.ok = r.items.some(x => /Cerrar la caja/.test(x)) && r.panel && r.gente === 0 && r.titulo === 'Cerrar la caja de Gamarra';
return r;
''')

# «Cajas y su dinero»: sin «Ver y cerrar todas las cajas», la suya abierta y las cerradas de sus sedes
escena('sc-lc-cajas', r'''
await como('lc');
''', r'''
const nombres = [...document.querySelectorAll('.lugar__nombre')].map(SC.limpio);
const cerrar = [...document.querySelectorAll('[data-accion=cerrar-caja]')].map(b => b.dataset.id);
const abrir = [...document.querySelectorAll('[data-accion=abrir-caja]')].map(b => b.dataset.id);
const r = { nombres, cerrar, abrir, titulo: document.title, cierres0: C.E.dinero.cierres.length };
C.cerrarCaja('caja-gam', { quien: 'lc' }); await SC.pausa(400);
r.panel = !!document.querySelector('#ok-cierre'); r.cierres1 = C.E.dinero.cierres.length;
r.dialogo = SC.titulo(); r.gente = [...document.querySelectorAll('#capas .pdv-persona')].map(b => b.dataset.id);
const puedenCerrar = (ab, actor, sede) => C.E.equipo.filter(m => m.situacion === 'activa' && m.id !== actor && C.puede(m.rol, 'caja') && (m.id === ab.quien || C.puede(m.rol, 'cajas-todas')) && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0)).map(m => m.id).sort((x, y) => (y === ab.quien) - (x === ab.quien));
r.esperada = puedenCerrar(C.E.dinero.cajas['caja-gam'], 'lc', 'gam');
r.ok = nombres.indexOf('Caja de Gamarra') < 0 && nombres.indexOf('Caja 2 de Gamarra') >= 0 && nombres.indexOf('Caja de Los Olivos') >= 0
  && cerrar.join() === 'caja-oli' && abrir.join() === 'caja-gam-2' && r.titulo === 'Coddvisor | Cajas y su dinero'
  && r.dialogo === 'Cerrar la caja de Gamarra' && r.gente.join() === r.esperada.join() && r.gente[0] === 'dr' && !r.panel && r.cierres1 === r.cierres0;
return r;
''', ruta='cobros-dinero')

escena('sc-dr-cajas', r'''
await como('dr');
''', r'''
const nombres = () => [...document.querySelectorAll('.lugar__nombre')].map(SC.limpio);
const cerrar = () => [...document.querySelectorAll('[data-accion=cerrar-caja]')].map(b => b.dataset.id).sort().join();
const r = { dr: nombres(), drCerrar: cerrar() };
await como('rq'); r.rq = nombres(); r.rqCerrar = cerrar();
const todas = ['Caja de Gamarra', 'Caja 2 de Gamarra', 'Caja de Los Olivos'];
r.ok = todas.every(n => r.dr.indexOf(n) >= 0 && r.rq.indexOf(n) >= 0) && r.drCerrar === 'caja-gam,caja-oli' && r.rqCerrar === 'caja-gam,caja-oli';
return r;
''', ruta='cobros-dinero')

# Con la regla que deja ver lo esperado, Lucía ve el saldo de cada lugar que le sale, pero no el total del negocio:
# la caja de Gamarra, que abrió Diego, no sale y no puede contar en lo que se le muestra. Diego, que ve todas, sí
escena('sc-lc-cajas-regla', r'''
SC.regla('cajero-esperado', true); await como('lc');
''', r'''
const ver = () => {
  const tarjetas = [...document.querySelectorAll('.lugar')];
  const total = document.querySelector('.total-dinero b');
  return { nombres: tarjetas.map(t => SC.limpio(t.querySelector('.lugar__nombre'))), conSaldo: tarjetas.filter(t => t.querySelector('.lugar__saldo')).length,
    saldos: tarjetas.map(t => SC.num(SC.limpio(t.querySelector('.lugar__saldo')))),
    total: total ? SC.num(SC.limpio(total)) : null, semana: /Lo que viene en 7 días/.test(SC.limpio(document.getElementById('contenido'))) };
};
const r = { lc: ver() };
r.lc.suma = SC.r2(r.lc.saldos.reduce((a, n) => a + n, 0));
await como('dr'); r.dr = ver(); r.dr.suma = SC.r2(r.dr.saldos.reduce((a, n) => a + n, 0));
r.negocio = SC.r2(C.cuantoTiene());
r.ok = r.lc.total === null && !r.lc.semana && r.lc.nombres.indexOf('Caja de Gamarra') < 0 && r.lc.nombres.length >= 3 && r.lc.conSaldo === r.lc.nombres.length
  && r.dr.nombres.indexOf('Caja de Gamarra') >= 0 && r.dr.conSaldo === r.dr.nombres.length && r.dr.total === r.negocio && Math.abs(r.dr.suma - r.dr.total) < 0.005;
return r;
''', ruta='cobros-dinero')

# ---------- Todo suma: el cierre, el día y el contador ----------
escena('sc-cierre', r'''
await SC.quien('dr'); await SC.abrir();
await SC.mover('entrada', { monto: '50', motivo: 'sencillo' });
await SC.mover('salida', { monto: '30', motivo: 'otro', nota: 'Prueba sc: agua para la tienda' });
window.__x = { debe: SC.limpio(document.querySelector('#sc-panel .vuelto b')) };
await SC.toque('#sc-cerrar', 700);
''', r'''
const x = window.__x, filas = SC.filasDl(SC.capa().querySelector('dl.resumen-filas'));
const v = SC.limpio(SC.capa().querySelector('.vuelto b')), esperado = C.saldoLugar('caja-gam');
const de = (t) => (filas.find(f => f[0] === t) || [])[1];
const r = { filas, vuelto: v, debeSuCaja: x.debe, esperado: SC.soles(esperado), suma: SC.r2(filas.reduce((a, f) => a + f[1], 0)), titulo: SC.titulo() };
r.ok = de('Entradas') === 50 && de('Salidas') === -30 && v === SC.soles(esperado) && x.debe === v && Math.abs(r.suma - esperado) < 0.005 && /Cerrar la caja de Gamarra/.test(r.titulo);
return r;
''')

escena('sc-dia-abierta', r'''
await SC.quien('dr'); await SC.abrir();
await SC.mover('entrada', { monto: '50', motivo: 'sencillo' });
await SC.mover('salida', { monto: '30', motivo: 'otro', nota: 'Prueba sc: agua' });
C.cerrarTodo(); C.E.sesion.persona = 'rq'; C.guardar(); await SC.ir('dia-0-gam');
''', r'''
const t = SC.limpio(document.getElementById('contenido'));
const r = { tiene: /Entradas de S\/ 50\.00 y salidas de S\/ 30\.00/.test(t), titulo: document.title };
await SC.ir('dia-1-gam'); r.ayer = /Entradas de S\/|salidas de S\//.test(SC.limpio(document.getElementById('contenido')));
r.ok = r.tiene && !r.ayer;
return r;
''')

escena('sc-dia-cerrada', r'''
await SC.quien('dr'); await SC.abrir();
await SC.mover('entrada', { monto: '40', motivo: 'sencillo' });
await SC.mover('salida', { monto: '25', motivo: 'retiro', persona: 'rq' });
await SC.toque('#sc-cerrar', 700);
await SC.poner('#k-contado', String(C.saldoLugar('caja-gam')));
await SC.toque('#ok-cierre', 900);
window.__x = { cierre: C.E.dinero.cierres[C.E.dinero.cierres.length - 1] };
C.cerrarTodo(); C.E.sesion.persona = 'rq'; C.guardar(); await SC.ir('dia-0-gam');
''', r'''
const x = window.__x, t = SC.limpio(document.getElementById('contenido'));
const r = { cierre: x.cierre, tiene: /Entradas de S\/ 40\.00 y salidas de S\/ 25\.00/.test(t), abierta: !!(C.E.dinero.cajas['caja-gam'] || {}).abierta };
r.ok = !!x.cierre && x.cierre.caja === 'caja-gam' && x.cierre.entradas === 40 && x.cierre.salidas === 25 && r.tiene && !r.abierta;
return r;
''')

# El contador: lo que puso y lo que se llevó el dueño van a sus cuentas (propuestas); un pase al banco no deja asiento
escena('sc-contable', r'''
await SC.quien('dr'); await SC.abrir();
await SC.mover('entrada', { monto: '80', motivo: 'dueno', persona: 'rq' });
await SC.mover('salida', { monto: '60', motivo: 'retiro', persona: 'rq' });
window.__x = { antesDelPase: C.E.dinero.mov.length };
await SC.mover('salida', { monto: '35', motivo: 'banco', lugar: 'banco' });
C.cerrarTodo(); C.E.sesion.persona = 'rq'; C.guardar(); await SC.ir('reportes-asientos');
''', r'''
const filas = [...document.querySelectorAll('section[aria-labelledby=t-cuentas] tbody tr')].map(SC.limpio);
const cabs = [...document.querySelectorAll('.tabla-asientos tr.asiento__cab')].map(SC.limpio);
const de = (n) => filas.find(f => f.indexOf(n + ' ') === 0) || '';
const r = { aporte: de('50'), retiro: de('14'), propias: cabs.filter(t => /Entrada|Salida/.test(t)), banco: cabs.filter(t => /depositó/i.test(t)),
  cuadra: /Cuadra/.test(SC.limpio(document.querySelector('.cifras'))), titulo: document.title };
r.ok = /Lo que puso el dueño/.test(r.aporte) && /Propuesta/.test(r.aporte) && /80\.00/.test(r.aporte) && /Lo que se llevó el dueño/.test(r.retiro) && /Propuesta/.test(r.retiro) && /60\.00/.test(r.retiro)
  && cabs.some(t => /Entrada: lo puso Rosa/.test(t)) && cabs.some(t => /Salida: se lo llevó Rosa/.test(t)) && !r.banco.length && r.cuadra;
return r;
''')

# Las reglas nuevas en Ajustes, con lo que viene de fábrica, y el permiso en «Roles y permisos». Desde el 9-dic-2026,
# sacar dinero viene en «No se pide, queda anotado»: las trabas vienen apagadas (EX-27). Por eso la segunda ya no
# promete una autorización en su nombre: dice desde cuánto una salida «es grande», y qué pasa con ella lo dice la primera
escena('sc-ajustes', r'''
await SC.ir('ajustes-reglas');
''', r'''
const t = SC.limpio(document.getElementById('contenido'));
const r = { sale: /Sacar dinero de la caja/.test(t), desde: /Desde cuánto una salida de dinero es grande/.test(t) && !/Desde cuánto una salida de dinero pide autorización/.test(t), fabrica: [C.regla('salida-autoriza'), +C.regla('salida-desde')] };
await SC.ir('roles'); const t2 = SC.limpio(document.getElementById('contenido'));
r.permiso = /Ver y cerrar todas las cajas/.test(t2); r.solo = /Solo la suya/.test(t2);
// Su lugar: en «Vender y la caja», justo después de «Ver lo esperado antes de contar la caja», antes de las otras propuestas
const filas = [...document.querySelectorAll('.tabla-permisos tbody tr')].map(f => f.classList.contains('grupo') ? '#' + SC.limpio(f) : SC.limpio(f.querySelector('td')));
const i = filas.findIndex(x => /^Ver y cerrar todas las cajas/.test(x));
r.anterior = filas[i - 1]; r.grupo = filas.slice(0, i).filter(x => x[0] === '#').pop();
r.ok = r.sale && r.desde && r.fabrica[0] === 'no' && r.fabrica[1] === 100 && r.permiso && r.solo
  && /^Ver lo esperado antes de contar la caja/.test(r.anterior || '') && r.grupo === '#Vender y la caja';
return r;
''', ruta='ajustes-reglas')

# ---------- En el celular, en oscuro y en Básico ----------
escena('sc-cel-lc', r'''
await SC.quien('lc');
const b = document.getElementById('pdv-caja').getBoundingClientRect();
window.__x = { boton: [Math.round(b.left), Math.round(b.right), Math.round(b.width)] };
await SC.abrir();
''', r'''
const x = window.__x, p = document.querySelector('#capas .panel').getBoundingClientRect();
const r = Object.assign({}, x, { panel: [Math.round(p.left), Math.round(p.right)], titulo: SC.titulo() });
r.ok = x.boton[2] > 0 && x.boton[0] >= 0 && x.boton[1] <= 390 && r.panel[0] >= 0 && r.panel[1] <= 390 && r.titulo === 'Su caja';
return r;
''', **CEL)

escena('sc-cel-dr-salida', r'''
await SC.quien('dr'); await SC.abrir();
await SC.mover('salida', { monto: '40', motivo: 'banco', ok: false });
''', r'''
const top = SC.capa();
const r = { lugar: !document.querySelector('#sc-lugar-campo').hidden, opciones: [...document.querySelectorAll('#sc-lugar option')].map(o => o.value),
  ancho: Math.round(document.querySelector('#sc-ok').getBoundingClientRect().right),
  // El panel de arriba se nombra con su propio título, aunque «Su caja» siga abajo
  titulos: document.querySelectorAll('#panel-titulo').length, nombra: SC.limpio(document.getElementById(top.getAttribute('aria-labelledby'))), paneles: document.querySelectorAll('#capas .panel').length };
r.ok = r.lugar && r.opciones.join() === 'banco' && r.ancho <= 390 && r.titulos === 1 && r.nombra === 'Salida de dinero' && r.paneles === 2;
return r;
''', **CEL)

escena('sc-cel-lc-errores', r'''
await SC.quien('lc'); await SC.abrir();
await SC.mover('salida', { monto: '99999', motivo: 'otro', nota: '' });
''', r'''
const e = SC.errores();
const r = { errores: e, contraste: SC.contraste('#capas .campo__error') };
r.ok = e.length === 2 && r.contraste >= 4.5;
return r;
''', **CEL)

escena('sc-oscuro-dr', r'''
await SC.quien('dr'); await SC.abrir();
await SC.mover('entrada', { monto: '50', motivo: 'sencillo' });
await SC.mover('salida', { monto: '30', motivo: 'otro', nota: 'Prueba sc: agua' });
''', r'''
const mas = [...document.querySelectorAll(SC.FILAS + ' .texto-ok')][0], menos = [...document.querySelectorAll(SC.FILAS + ' .fila-ajuste__fin:not(.texto-ok)')][0];
const r = { tema: document.documentElement.getAttribute('data-tema'), filas: SC.filas().length, cMas: SC.contraste(mas), cMenos: SC.contraste(menos), cVuelto: SC.contraste('#sc-panel .vuelto b') };
r.ok = r.tema === 'oscuro' && r.filas >= 3 && r.cMas >= 4.5 && r.cMenos >= 4.5 && r.cVuelto >= 4.5;
return r;
''', oscuro=True)

escena('sc-oscuro-lc-entrada', r'''
await SC.quien('lc'); await SC.abrir();
await SC.mover('entrada', { monto: '30', motivo: 'dueno', ok: false });
''', r'''
const chip = document.querySelector('#capas [data-motivo="dueno"]');
const r = { tema: document.documentElement.getAttribute('data-tema'), personas: [...document.querySelectorAll('#capas [data-persona]')].length, marcado: chip.getAttribute('aria-checked'), cChip: SC.contraste(chip) };
r.ok = r.tema === 'oscuro' && r.personas === 2 && r.marcado === 'true' && r.cChip >= 4.5;
return r;
''', oscuro=True)

escena('sc-oscuro-cel-dr', r'''
await SC.quien('dr'); await SC.abrir();
''', r'''
const r = { tema: document.documentElement.getAttribute('data-tema'), vuelto: SC.limpio(document.querySelector('#sc-panel .vuelto b')), c: SC.contraste('#sc-panel .vuelto b') };
r.ok = r.tema === 'oscuro' && r.vuelto === SC.soles(C.saldoLugar('caja-gam')) && r.c >= 4.5;
return r;
''', oscuro=True, **CEL)

# Las ventas del turno, como se ven: dentro del ancho, cada monto en el renglón de su medio y todo legible
def vista_ventas(oscuro):
    return r'''
const sec = document.querySelector(SC.VENTAS), dts = [...sec.querySelectorAll('dl dt')], dds = [...sec.querySelectorAll('dl dd')], b = sec.getBoundingClientRect();
const r = { tema: document.documentElement.getAttribute('data-tema'), filas: dts.length, caja: [Math.round(b.left), Math.round(b.right)], ancho: innerWidth, vista: SC.ventas(),
  juntos: dts.every((dt, i) => Math.abs(dt.getBoundingClientRect().top - dds[i].getBoundingClientRect().top) < 4),
  c: [SC.contraste(dts[0]), SC.contraste(dts[0].querySelector('span')), SC.contraste(dds[0]), SC.contraste(sec.querySelector('dd.grande')), SC.contraste(sec.querySelector('.bloque__enc > span'))] };
r.ok = r.filas >= 4 && b.left >= 0 && b.right <= innerWidth && r.juntos && r.c.every(x => x >= 4.5)''' + (" && r.tema === 'oscuro'" if oscuro else '') + r''';
return r;
'''


escena('sc-cel-rq-ventas', r'''
await SC.quien('rq'); await SC.abrir(); await SC.verVentas();
''', vista_ventas(False), **CEL)

escena('sc-cel-lc-ventas', r'''
await SC.quien('lc'); await SC.abrir(); await SC.verVentas();
''', vista_ventas(False), **CEL)

escena('sc-oscuro-rq-ventas', r'''
await SC.quien('rq'); await SC.abrir(); await SC.verVentas();
''', vista_ventas(True), oscuro=True)

escena('sc-oscuro-lc-ventas', r'''
await SC.quien('lc'); await SC.abrir(); await SC.verVentas();
''', vista_ventas(True), oscuro=True)

escena('sc-p1-lc', r'''
await SC.plan('p1'); await SC.quien('lc'); window.__items = await SC.menu(); document.body.click(); await SC.pausa(250);
await SC.abrir();
''', r'''
const r = { plan: C.E.negocioDatos.plan, items: window.__items, panel: !!document.getElementById('sc-panel'), entrada: !!document.querySelector('#sc-entrada') };
r.ok = r.plan === 'p1' && r.items.some(x => /Su caja/.test(x)) && r.panel && r.entrada;
return r;
''')

escena('sc-p1-cel-dueno', r'''
await SC.plan('p1'); await SC.quien('rq'); await SC.abrir();
await SC.mover('salida', { monto: '15', motivo: 'gasto', ok: false });
''', r'''
const r = { plan: C.E.negocioDatos.plan, tipos: [...document.querySelectorAll('#capas [data-gasto]')].length, nota: !!document.querySelector('#sc-gasto-campo .campo__nota') };
r.ok = r.plan === 'p1' && r.tipos === MAQUETA.gastos.length && !r.nota;
return r;
''', **CEL)

json.dump(esc, open(os.path.join(AQUI, 'escenas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', len(esc))
