# La prueba «pn»: el PIN se puede apagar (regla EX-27). Lo pidió la fundadora el 9-dic-2026. En «Reglas de su tienda»,
# el grupo «El PIN» tiene tres reglas: para cambiar quién vende, para autorizar y para marcar asistencia. Desde el mismo
# 9-dic, de fábrica no se pide, como toda traba (prueba tr): el dueño lo prende. Apagado, se toca el nombre y basta: lo
# hecho queda igual a nombre de quien se tocó, y ningún texto promete un PIN que no se va a pedir.
# Cada escena empieza con la tienda como venía antes, con el PIN y las trabas prendidos (TR.prender(), tr/trabas.js), y
# apaga lo que prueba; las que miran lo de fábrica no prenden nada («fabrica=True»).
# Las ayudas están en pin.js, sobre las de «Su caja» (sc/su-caja.js) y las de las trabas (tr/trabas.js).
# Genera escenas.json.
# Uso, desde prototipos/erp/pruebas: python3 pn/generar.py
import json, os

AQUI = os.path.dirname(os.path.abspath(__file__))
SC = open(os.path.join(AQUI, '..', 'sc', 'su-caja.js'), encoding='utf-8').read()
PN = open(os.path.join(AQUI, 'pin.js'), encoding='utf-8').read()
TR = open(os.path.join(AQUI, '..', 'tr', 'trabas.js'), encoding='utf-8').read()

esc = []


def escena(nombre, antes, revisar, ruta='venta-nueva', fabrica=False, **extra):
    prender = '' if fabrica else 'TR.prender();\n'
    e = {'nombre': nombre, 'ruta': ruta, 'antes': SC + '\n' + PN + '\n' + TR + '\n' + prender + antes, 'revisar': revisar}
    e.update(extra)
    esc.append(e)


CEL = {'w': 390, 'h': 844}
SIN_PIN = r'/\bPIN\b/'

# ---------- Las reglas ----------
# El grupo «El PIN» va después de «La caja», con sus tres reglas en «No», como vienen de fábrica. Desde el 9-dic-2026
# lo dicen también RF-NEG-07 (cambiar quién vende) y RF-VEN-04 (quien autoriza): esas dos ya no llevan «Propuesta»
# (TR.CONFIRMADAS). La de la asistencia no tiene requerimiento todavía y la sigue llevando
REGLAS = 'Pedir el PIN para cambiar quién vende|Pedir el PIN de quien autoriza|Pedir el PIN para marcar asistencia'
escena('pn-reglas', r'''
await como('rq'); await SC.plan('p2'); await SC.ir('ajustes-reglas');
''', r'''
const g = PN.grupos(), i = g.findIndex(x => x.titulo === 'El PIN'), pin = g[i] || { reglas: [] };
const r = { grupos: g.map(x => x.titulo), reglas: pin.reglas, antes: i > 0 ? g[i - 1].titulo : null };
r.ok = i >= 0 && r.antes === 'La caja' && pin.reglas.map(x => x.id).join() === 'pin-vende,pin-autoriza,pin-asistencia'
  && pin.reglas.map(x => x.t).join('|') === '%s'
  && pin.reglas.every(x => x.valor === 'No' && x.nota === 'Como viene de fábrica' && x.propuesta === (TR.CONFIRMADAS.indexOf(x.id) < 0));
return r;
''' % REGLAS, ruta='inicio', fabrica=True)

# Sin asistencia en el plan, la regla de la asistencia no sale: no tendría nada que gobernar
escena('pn-reglas-sin-asistencia', r'''
await como('rq'); await SC.plan('p1'); await SC.ir('ajustes-reglas');
''', r'''
const pin = PN.grupos().find(x => x.titulo === 'El PIN') || { reglas: [] };
const r = { reglas: pin.reglas.map(x => x.id) };
r.ok = r.reglas.join() === 'pin-vende,pin-autoriza';
return r;
''', ruta='inicio')

# El dueño lo prende como cualquier regla: «Cambiar», «Sí» y «Guardar la regla». Rige desde ese momento y tiene Deshacer
escena('pn-reglas-cambiar', r'''
await como('rq'); await SC.plan('p2'); await SC.ir('ajustes-reglas');
await PN.cambiarRegla('pin-vende', 'Sí');
const f = (PN.grupos().find(x => x.titulo === 'El PIN') || { reglas: [] }).reglas.find(x => x.id === 'pin-vende') || {};
window.__x = { valor: C.regla('pin-vende'), fila: f, aviso: SC.aviso() };
''', r'''
const x = window.__x, b = document.querySelector('.toast button');
if (b) { b.click(); await SC.pausa(450); }
const r = Object.assign({}, x, { deshecho: C.regla('pin-vende') });
r.ok = x.valor === true && x.fila.valor === 'Sí' && /^Desde el /.test(x.fila.nota) && /Guardamos la regla/.test(x.aviso) && r.deshecho === false;
return r;
''', ruta='inicio', fabrica=True)

# ---------- Cambiar quién vende ----------
# Con el PIN prendido, tocar un nombre abre el teclado
escena('pn-vende-con', r'''
await SC.quien('lc'); await SC.toque('[data-accion=pdv-quien]', 450);
window.__x = { texto: SC.texto() };
await PN.tocar('dr');
''', r'''
const x = window.__x, r = { texto: x.texto, teclado: PN.teclado() };
r.ok = r.teclado && /Quien vende entra con su PIN de esta caja/.test(x.texto);
return r;
''')

# Sin PIN, tocar el nombre basta: ahora vende Diego y la venta queda a su nombre. El texto ya no nombra el PIN
escena('pn-vende-sin', r'''
PN.apagar('vende');
await SC.quien('lc'); await SC.toque('[data-accion=pdv-quien]', 450);
window.__x = { texto: SC.texto() };
await PN.tocar('dr');
''', r'''
const x = window.__x;
const r = { texto: x.texto, teclado: PN.teclado(), abierta: !!document.querySelector('#pin-caja'), vende: (C.E.borradores.venta || {}).vendedor,
  pdv: (C.E.pdv || {}).vende, aviso: SC.aviso() };
r.ok = !r.teclado && !r.abierta && r.vende === 'dr' && r.pdv === 'dr' && /Ahora vende Diego/.test(r.aviso)
  && /Quien vende toca su nombre/.test(x.texto) && !%s.test(x.texto);
return r;
''' % SIN_PIN)

# En Los Olivos, el PIN de Lucía está en pausa: con PIN, la lista lo dice; sin PIN no importa, y Lucía vende
escena('pn-vende-pausa-con', r'''
await SC.quien('rq'); await SC.sede('oli'); await SC.toque('[data-accion=pdv-quien]', 450);
''', r'''
const f = PN.filasGente(), lc = f.find(t => /Lucía/.test(t)) || '';
const r = { filas: f, lc };
r.ok = /PIN en pausa/.test(lc);
return r;
''')

escena('pn-vende-pausa-sin', r'''
PN.apagar('vende');
await SC.quien('rq'); await SC.sede('oli'); await SC.toque('[data-accion=pdv-quien]', 450);
window.__x = { filas: PN.filasGente() };
await PN.tocar('lc');
''', r'''
const x = window.__x, lc = x.filas.find(t => /Lucía/.test(t)) || '';
const r = { filas: x.filas, lc, teclado: PN.teclado(), vende: (C.E.borradores.venta || {}).vendedor };
r.ok = !!lc && !/PIN/.test(lc) && !r.teclado && r.vende === 'lc';
return r;
''')

# ---------- Autorizar ----------
# Con la traba y el PIN prendidos, una salida de S/ 150 de la caja pide el PIN de quien autoriza: tocar a Diego abre el
# teclado
escena('pn-autoriza-con', r'''
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('salida', { monto: '150', motivo: 'retiro', persona: 'rq' });
window.__x = { dlg: SC.texto() };
await PN.tocar('dr');
''', r'''
const x = window.__x, r = { dlg: x.dlg, teclado: PN.teclado() };
r.ok = r.teclado && /pone su PIN en esta caja\. Queda a nombre de los dos\./.test(x.dlg);
return r;
''')

# Sin PIN, Diego toca su nombre y la salida queda a nombre de los dos. Ni el formulario ni el diálogo nombran el PIN
escena('pn-autoriza-sin', r'''
PN.apagar('autoriza');
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('salida', { monto: '150', motivo: 'retiro', persona: 'rq', ok: false });
window.__x = { form: SC.texto() };
await SC.toque('#sc-ok', 750);
window.__x.dlg = SC.texto(); window.__x.gente = PN.gente(); window.__x.n0 = SC.cuantos() - window.__sc.n;
await PN.tocar('dr', 750);
''', r'''
const x = window.__x, a = window.__sc, m = SC.ultimo();
const r = Object.assign({}, x, { teclado: PN.teclado(), mov: m, n: SC.cuantos() - a.n, dCaja: SC.r2(SC.saldo('caja-gam') - a.gam), filas: SC.filas() });
r.ok = /Hace falta una autorización/.test(x.dlg) && /toca su nombre en esta caja\. Queda a nombre de los dos\./.test(x.dlg) && !%s.test(x.dlg)
  && /pide el visto bueno/.test(x.form) && !%s.test(x.form) && x.gente.indexOf('dr') >= 0 && x.gente.indexOf('lc') < 0 && x.n0 === 0
  && !r.teclado && r.n === 1 && m.tipo === 'retiro' && m.autorizo === 'dr' && r.dCaja === -150 && r.filas.some(t => /Lo autorizó Diego/.test(t));
return r;
''' % (SIN_PIN, SIN_PIN))

# Sin PIN, un descuento que pasa el tope de Lucía: la línea lo dice sin PIN, Diego toca su nombre y el descuento queda
# autorizado por él. La regla se lee «Con el visto bueno del encargado»
escena('pn-descuento-sin', r'''
PN.apagar('autoriza');
await SC.quien('lc');
await SC.toque('[data-accion=pdv-cat][data-valor=todo]', 250);
await SC.toque('[data-accion=pdv-prod][data-id="polo-basico"]', 450);
const cs = [...document.querySelectorAll('#capas [data-clave]')].filter(b => !b.className.includes('--sin'));
if (cs.length) { cs[0].click(); await SC.pausa(450); }
await SC.toque('[data-accion=pdv-linea][data-i="0"]', 500);
const l = C.E.borradores.venta.lineas[0];
window.__x = { linea: SC.texto(), regla: C.textoRegla(C.reglaDef('pasar-tope'), C.regla('pasar-tope')) };
await SC.poner('#ln-desc', String(Math.round(l.precio * l.cant * 0.5 * 100) / 100));
await SC.toque('#ln-ok', 500);
window.__x.dlg = SC.texto();
await PN.tocar('dr', 600);
''', r'''
const x = window.__x, l = C.E.borradores.venta.lineas[0];
const r = Object.assign({}, x, { teclado: PN.teclado(), desc: l.desc, autorizo: l.autorizo, por: l.autorizoPor, aviso: SC.aviso() });
r.ok = !%s.test(x.linea) && /con el visto bueno del encargado/.test(x.linea) && x.regla === 'Con el visto bueno del encargado'
  && /toca su nombre en esta caja/.test(x.dlg) && !%s.test(x.dlg) && !r.teclado && r.desc > 0 && r.autorizo === 'dr'
  && (r.por || []).join() === 'tope' && /Descuento autorizado por Diego/.test(r.aviso);
return r;
''' % (SIN_PIN, SIN_PIN))

# EX-24 sin PIN: Lucía toca «Cerrar la caja» en la caja de Diego, Diego toca su nombre y la cierra él, viendo lo
# esperado. «Su caja» ya no dice que se pone un PIN
escena('pn-cierra-sin', r'''
PN.apagar('autoriza');
await SC.quien('lc'); await SC.abrir();
window.__x = { panel: SC.texto() };
C.cerrarTodo(); await SC.pausa(300);
await SC.menu(); await SC.item('Cerrar la caja');
window.__x.dlg = SC.texto(); window.__x.gente = PN.gente();
await PN.tocar('dr', 750);
''', r'''
const x = window.__x, t = SC.texto();
const r = { panel: x.panel, dlg: x.dlg, gente: x.gente, teclado: PN.teclado(), cierre: SC.titulo(), ve: !!(SC.capa() && SC.capa().querySelector('.vuelto')) && /Debería haber/.test(t) };
await SC.poner('#k-contado', String(C.saldoLugar('caja-gam')));
await SC.toque('#ok-cierre', 900);
const c = C.E.dinero.cierres[C.E.dinero.cierres.length - 1], k = C.E.dinero.cajas['caja-gam'];
r.registro = { quien: c.quien, caja: c.caja, aCiegas: c.aCiegas, abierta: k.abierta };
r.ok = /Lo hace aquí mismo, al tocar «Cerrar la caja»\./.test(x.panel) && !%s.test(x.panel)
  && /La cierra Diego, o quien tiene el permiso «Ver y cerrar todas las cajas», tocando su nombre aquí mismo\./.test(x.dlg) && !%s.test(x.dlg)
  && x.gente[0] === 'dr' && !r.teclado && r.cierre === 'Cerrar la caja de Gamarra' && r.ve
  && c.quien === 'dr' && c.caja === 'caja-gam' && !c.aCiegas && !k.abierta;
return r;
''' % (SIN_PIN, SIN_PIN))

# ---------- La asistencia ----------
KIOSCO = r'''
await como('rq'); await SC.plan('p2'); await SC.ir('asistencia');
C.acciones['as-reloj']({ dataset: { valor: '16:30' } }); await SC.pausa(250);
await SC.toque('[data-accion="as-kiosco"]', 500);
const b = document.querySelector('#capas .pdv-persona:not([disabled])');
window.__x = { texto: SC.texto(), t: b && b.dataset.t, marcas: C.E.asistencia.marcas.length };
b.click(); await SC.pausa(450);
const m = document.querySelector('#capas [data-accion=as-kiosco-marca]');
if (m) { m.click(); await SC.pausa(450); }
'''
# Con el PIN prendido, en el aparato de la tienda se toca el nombre y se escribe el PIN
escena('pn-asistencia-con', KIOSCO, r'''
const x = window.__x, r = { texto: x.texto, teclado: PN.teclado() };
r.ok = r.teclado && /Toque su nombre y escriba su PIN/.test(x.texto);
return r;
''', ruta='inicio')

# Sin PIN, tocar el nombre marca: queda una sola marca con su hora, dice que se marcó tocando el nombre («como»: no
# «pin»), y el aparato sigue abierto para el siguiente. Al marcar, las marcas de ejemplo de ese día pasan a ser de
# verdad (materializar, asistencia.js): por eso se cuenta la marca de ese paso y no el largo de la lista
escena('pn-asistencia-sin', "PN.apagar('asistencia');\n" + KIOSCO, r'''
const x = window.__x, u = C.E.asistencia.marcas[C.E.asistencia.marcas.length - 1] || {};
const iguales = C.E.asistencia.marcas.filter(m => m.t === u.t && m.d === 0 && m.k === u.k).length;
const r = { texto: x.texto, t: x.t, teclado: PN.teclado(), ultima: u, iguales, aviso: SC.aviso(), sigue: !!document.getElementById('as-kiosco') };
r.ok = !r.teclado && u.t === x.t && u.d === 0 && u.como === 'nombre' && iguales === 1 && /marcó su/.test(r.aviso)
  && /Toque su nombre para marcar/.test(x.texto) && !%s.test(x.texto) && r.sigue;
return r;
''' % SIN_PIN, ruta='inicio')

# ---------- La ficha de alguien de su equipo ----------
# «PIN de caja» dice para qué sirve el PIN. Con el PIN para cambiar quién vende, sirve para cambiar de turno; si la
# tienda solo lo pide para autorizar, la ficha no promete el turno
FICHA = r'''
await como('rq'); await SC.plan('p2'); await SC.ir('persona-dr');
'''
REVISA_FICHA = r'''
const t = SC.limpio(document.getElementById('contenido'));
const r = { seccion: /PIN de caja/.test(t), turno: /Con su PIN de 6 números cambia de turno en la caja/.test(t),
  autoriza: /Con su PIN de 6 números autoriza lo que le toca en la caja/.test(t) };
r.ok = %s;
return r;
'''
escena('pn-ficha-con', FICHA, REVISA_FICHA % 'r.seccion && r.turno && !r.autoriza', ruta='inicio')
escena('pn-ficha-solo-autoriza', "PN.apagar('vende');\n" + FICHA, REVISA_FICHA % 'r.seccion && r.autoriza && !r.turno', ruta='inicio')

# ---------- La ayuda de cada pantalla ----------
# «Cómo se usa» cambia con lo que eligió el negocio (LEEME, «Ayuda de cada pantalla»): con el PIN, la de Asistencia dice
# que se escribe el PIN y la de la ficha, que se desbloquea; sin PIN, ninguna lo nombra
AYUDA = r'''
const a = JSON.stringify(C.ayudaDe('asistencia')), f = JSON.stringify(C.ayudaDe('persona-dr'));
const r = { asistencia: /\bPIN\b/.test(a), ficha: /\bPIN\b/.test(f), textos: [a.slice(0, 400), f.slice(0, 400)] };
r.ok = %s;
return r;
'''
escena('pn-ayuda-con', "await como('rq'); await SC.plan('p2');", AYUDA % 'r.asistencia && r.ficha', ruta='inicio')
escena('pn-ayuda-sin', "PN.apagar(); await como('rq'); await SC.plan('p2');", AYUDA % '!r.asistencia && !r.ficha', ruta='inicio')

# ---------- Ningún texto promete un PIN que no se pide ----------
# Con el PIN apagado en las tres reglas, ninguna pantalla del menú lo nombra: ni el día de cada quien en Asistencia, ni
# «PIN de caja» en la ficha de alguien de su equipo, ni la tarea de darle su PIN a un trabajador. «Reglas de su tienda»
# sí, porque ahí se prende, y la bitácora, que cuenta lo que pasó: un PIN que quedó en pausa antes de apagarlo. Con la
# dueña y todo prendido, con el encargado y con la vendedora
for quien, plan in (('rq', 'p4'), ('lc', 'p2'), ('dr', 'p2')):
    escena('pn-sin-textos-%s' % quien, r'''
PN.apagar(); C.E.modulosApagados = {};
await como('%s'); await SC.plan('%s');
const extra = ['ajustes', 'asistencia', 'persona-lc', 'persona-dr'].concat(C.trabajadores ? C.trabajadores({ todos: true }).map(t => 'trabajador-' + t.id) : []);
const rutas = [...new Set(C.filasMenu().map(x => x.h).concat(extra))].filter(h => C.existeRuta(h) && !C.rutaSinPlan(h));
window.__x = { rutas: rutas.length, con: await PN.recorrer(rutas, (h, f) => h === 'bitacora' && /en pausa/.test(f)) };
''' % (quien, plan), r'''
const x = window.__x, r = { rutas: x.rutas, con: x.con };
r.ok = x.rutas > 5 && !x.con.length;
return r;
''', ruta='inicio')

# ---------- Lo que se ve ----------
# En la computadora, el celular y oscuro: el grupo «El PIN» con la regla de autorizar apagada, el diálogo de autorizar
# sin PIN y el aparato de la asistencia sin PIN. La foto se toma después de «antes»; «revisar» confirma lo que se ve
VISTAS = ((1440, 900, False), (390, 844, False), (1440, 900, True), (390, 844, True))


def vistas(nombre, antes, revisar, ruta):
    for w, h, osc in VISTAS:
        escena('%s%s%s' % (nombre, '-cel' if w < 500 else '', '-osc' if osc else ''), antes, revisar, ruta=ruta, w=w, h=h, oscuro=osc)


TITULO_PIN = "[...document.querySelectorAll('#contenido section.bloque h2')].find(x => x.textContent.trim() === 'El PIN')"
vistas('pn-ver-reglas', r'''
PN.apagar('autoriza');
await como('rq'); await SC.plan('p2'); await SC.ir('ajustes-reglas');
const h = %s;
if (h) h.scrollIntoView({ block: 'start' });
await SC.pausa(300);
''' % TITULO_PIN, r'''
const h = %s, b = h ? h.getBoundingClientRect() : null, g = PN.grupos().find(x => x.titulo === 'El PIN') || { reglas: [] };
const r = { arriba: b ? Math.round(b.top) : null, valores: g.reglas.map(x => x.valor) };
r.ok = !!b && b.top >= 0 && b.top < innerHeight / 2 && r.valores.join() === 'Sí,No,Sí';
return r;
''' % TITULO_PIN, 'inicio')

vistas('pn-ver-autoriza-sin', r'''
PN.apagar('autoriza');
await SC.quien('lc'); await SC.abrir(); SC.antes();
await SC.mover('salida', { monto: '150', motivo: 'retiro', persona: 'rq', ok: false });
await SC.toque('#sc-ok', 750);
''', r'''
const t = SC.texto(), r = { texto: t.slice(0, 300), gente: PN.gente() };
r.ok = /toca su nombre en esta caja/.test(t) && !%s.test(t) && r.gente.indexOf('dr') >= 0;
return r;
''' % SIN_PIN, 'venta-nueva')

vistas('pn-ver-asistencia-sin', r'''
PN.apagar('asistencia');
await como('rq'); await SC.plan('p2'); await SC.ir('asistencia');
C.acciones['as-reloj']({ dataset: { valor: '16:30' } }); await SC.pausa(250);
await SC.toque('[data-accion="as-kiosco"]', 500);
''', r'''
const t = SC.texto(), r = { texto: t.slice(0, 200) };
r.ok = /Toque su nombre para marcar/.test(t) && !%s.test(t);
return r;
''' % SIN_PIN, 'inicio')

json.dump(esc, open(os.path.join(AQUI, 'escenas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', len(esc))
