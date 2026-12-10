# La prueba «tr»: las trabas vienen apagadas de fábrica (regla EX-27). Lo pidió la fundadora el 9-dic-2026: «las
# trabas que piden confirmación, desactivadas por defecto, pero que se puedan activar desde configuración», todas.
# Lo que pide la autorización de otra persona (un descuento sobre el tope, anular, sacar dinero, un gasto grande, un
# vale a mano, aprobar un conteo…), el PIN y las aprobaciones a distancia vienen apagados. Cada traba tiene su regla en
# Ajustes, «Reglas de su tienda», para prenderla; las aprobaciones a distancia, en Aprobaciones.
# Las ayudas están en trabas.js, sobre las de «Su caja» (sc/su-caja.js) y las del PIN (pn/pin.js).
# Los recorridos de cada traba están aparte, uno por zona: caja.py (la caja y las ventas), tienda.py (separaciones,
# vales, conteos y ajustes de stock) y otros.py (gastos, puntos, pedidos, traslados, Inicio y notas de crédito). Cada
# uno define agregar(escena) y nombra sus escenas «tr-caja-…», «tr-tienda-…» u «tr-otros-…».
# Genera escenas.json. Uso, desde prototipos/erp/pruebas: python3 tr/generar.py [caja|tienda|otros|base]
# Con una zona, además escribe m-tr-<zona>.json con solo sus escenas, para correrlas solas.
import importlib.util, json, os, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
LEER = lambda *r: open(os.path.join(AQUI, *r), encoding='utf-8').read()
SC, PN, TR = LEER('..', 'sc', 'su-caja.js'), LEER('..', 'pn', 'pin.js'), LEER('trabas.js')

esc = []


def escena(nombre, antes, revisar, ruta='inicio', **extra):
    if any(e['nombre'] == nombre for e in esc):
        raise SystemExit('escena repetida: ' + nombre)
    e = {'nombre': nombre, 'ruta': ruta, 'antes': SC + '\n' + PN + '\n' + TR + '\n' + antes, 'revisar': revisar}
    e.update(extra)
    esc.append(e)


# ---------- Las reglas: todas apagadas de fábrica, y cada una se puede prender ----------
# En «Reglas de su tienda», cada traba dice lo que trae de fábrica: «No se pide, queda anotado» (o «Todo el que puede
# ajustar stock», o «No» en las tres del PIN), con «Como viene de fábrica». Desde el 9-dic-2026 los requerimientos
# dicen lo mismo (RF-VEN-04, RF-REV-04, RF-NEG-07 y la tabla de RF-REG-01): las seis trabas que confirman
# (TR.CONFIRMADAS) ya no llevan la etiqueta «Propuesta», y las demás, que ningún requerimiento confirma, la siguen llevando.
# El plazo para cambios ya no promete una autorización
escena('tr-reglas', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
''', r'''
const mal = [], vistas = {};
Object.keys(TR.DE_FABRICA).forEach(id => {
  const f = TR.fila(id); vistas[id] = f && f.valor;
  if (!f) mal.push(id + ': no sale');
  else if (f.valor !== TR.DE_FABRICA[id] || f.nota !== 'Como viene de fábrica' || f.propuesta !== (TR.CONFIRMADAS.indexOf(id) < 0)) mal.push(id + ': ' + JSON.stringify(f));
});
const plazo = TR.fila('plazo-cambios') || {};
if (/autoriza/i.test(plazo.d || '')) mal.push('plazo-cambios: ' + plazo.d);
const r = { mal: mal, vistas: vistas };
r.ok = !mal.length;
return r;
''')

# Cada traba ofrece la opción que la prende: la que traía de fábrica hasta el 9-dic-2026. Con el PIN apagado, las
# opciones dicen «visto bueno» en vez de «PIN» (EX-27)
escena('tr-reglas-se-prenden', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
const out = {};
for (const id of Object.keys(TR.PRENDIDAS)) {
  const def = C.reglaDef(id);
  if (!def) { out[id] = { falta: true }; continue; }
  const prende = def.tipo === 'si-no' ? 'Sí' : C.textoOpcion((def.opciones || []).find(o => o[0] === TR.PRENDIDAS[id]) || ['', '(sin la opción)']);
  out[id] = { prende: prende, ofrece: await TR.opciones(id) };
}
window.__x = out;
''', r'''
const x = window.__x, mal = Object.keys(x).filter(id => x[id].falta || x[id].ofrece.indexOf(x[id].prende) < 0
  || x[id].ofrece.indexOf(TR.DE_FABRICA[id]) < 0 || /\bPIN\b/.test(x[id].prende));
const r = { mal: mal.map(id => id + ': ' + JSON.stringify(x[id])) };
r.ok = !mal.length;
return r;
''')

# Prender una traba es cambiar su regla: «Cambiar», la opción y «Guardar la regla». Queda a nombre de quien la prendió
# y tiene Deshacer, como toda regla
escena('tr-reglas-prender', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
await PN.cambiarRegla('anular', 'Con el visto bueno del encargado');
window.__x = { valor: C.regla('anular'), fila: TR.fila('anular'), aviso: SC.aviso() };
''', r'''
const x = window.__x, b = document.querySelector('.toast button');
if (b) { b.click(); await SC.pausa(450); }
const r = Object.assign({}, x, { deshecho: C.regla('anular') });
r.ok = x.valor === 'autorizar' && x.fila.valor === 'Con el visto bueno del encargado' && /^Desde el /.test(x.fila.nota) && r.deshecho === 'no';
return r;
''')

# ---------- Los datos guardados antes del cambio ----------
# Una tienda que guardó sus datos cuando las trabas venían prendidas: la regla que nadie tocó («Como viene de fábrica»)
# pasa sola a apagada; la que el dueño eligió se respeta. Se guarda, se recarga la página y se mira
escena('tr-datos-de-antes', r'''
const viejo = { desde: C.dia(-400, '09:00'), quien: 'fabrica' };
C.E.reglas['anular'] = Object.assign({ valor: 'autorizar' }, viejo);
C.E.reglas['vale-a-mano'] = Object.assign({ valor: 'autorizar-reservado' }, viejo);
C.E.reglas['pin-vende'] = Object.assign({ valor: true }, viejo);
C.E.reglas['pasar-tope'] = { valor: 'autorizar', desde: C.dia(-20, '10:00'), quien: 'rq' };
C.guardar(); await pausa(400);
setTimeout(() => location.reload(), 30);
''', r'''
const r = { anular: C.regla('anular'), vale: C.regla('vale-a-mano'), pin: C.regla('pin-vende'), tope: C.regla('pasar-tope'), quien: (C.E.reglas['anular'] || {}).quien };
r.ok = r.anular === 'no' && r.vale === 'no' && r.pin === false && r.tope === 'autorizar' && r.quien === 'fabrica';
return r;
''', pausa=3000)

# ---------- Las aprobaciones a distancia ----------
# Una tienda nueva, que no tocó sus reglas de aprobación: todas vienen apagadas
escena('tr-aprobaciones-de-fabrica', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('aprobaciones');
C.E.control.reglas = {}; C.guardar(); C.resolver(); await pausa(500);
C.acciones['apr-ver-reglas'](); await pausa(600);
''', r'''
const filas = [...document.querySelectorAll('.co-regla')].map(f => ({ t: SC.limpio(f.querySelector('.fila-ajuste__texto > b')),
  valor: SC.limpio(f.querySelector('.regla__valor b')), prendida: !!(f.querySelector('input[type=checkbox]') || {}).checked }));
const r = { filas: filas };
r.ok = filas.length >= 3 && filas.every(f => !f.prendida && /^(Apagada|Hoy no pide permiso)$/.test(f.valor));
return r;
''')

# La tienda de ejemplo sí las usa: su dueña las prendió hace dos semanas, y por eso tiene solicitudes y su historial
escena('tr-aprobaciones-de-ejemplo', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('aprobaciones');
C.acciones['apr-ver-reglas'](); await pausa(600);
''', r'''
const filas = [...document.querySelectorAll('.co-regla')].map(f => ({ t: SC.limpio(f.querySelector('.fila-ajuste__texto > b')),
  valor: SC.limpio(f.querySelector('.regla__valor b')), nota: SC.limpio(f.querySelector('.regla__valor')), prendida: !!(f.querySelector('input[type=checkbox]') || {}).checked }));
const hechos = (C.E.control.hechos || []).map(h => h.que).filter(q => /regla de aprobación/.test(q));
const r = { filas: filas, hechos: hechos };
r.ok = filas.length >= 3 && filas.every(f => f.prendida && /Desde el /.test(f.nota))
  && ['Un ajuste de stock grande', 'Una compra sobre un monto', 'Un gasto sobre un monto'].every(n => hechos.indexOf('Prendió la regla de aprobación «' + n + '»') >= 0);
return r;
''')

# ---------- Ningún texto promete una traba que no está prendida ----------
# Con todo como viene de fábrica, ninguna pantalla del menú nombra el PIN ni el visto bueno, ni dice que algo «lo
# autoriza el dueño», «pide autorización» o que quien contó «no aprueba su propio conteo»: no se va a pedir. Quedan
# las pantallas donde las trabas se prenden, se describen o se cuentan: «Reglas de su tienda», Ajustes (que dice qué
# hay en cada parte), Roles (lo que puede cada rol), Aprobaciones (la tienda de ejemplo las prendió) y la bitácora
for quien in ('rq', 'lc', 'dr'):
    escena('tr-sin-textos-%s' % quien, r'''
C.E.modulosApagados = {};
await como('%s'); await SC.plan('p4');
const extra = ['ajustes', 'asistencia', 'persona-lc', 'persona-dr'].concat(C.trabajadores ? C.trabajadores({ todos: true }).map(t => 'trabajador-' + t.id) : []);
const rutas = [...new Set(C.filasMenu().map(x => x.h).concat(extra))].filter(h => C.existeRuta(h) && !C.rutaSinPlan(h));
const permitidas = ['ajustes-reglas', 'ajustes', 'roles', 'aprobaciones', 'bitacora'];
window.__x = { rutas: rutas.length, con: await TR.recorrer(rutas, (h, f) => permitidas.indexOf(h) >= 0) };
''' % quien, r'''
const x = window.__x, r = { rutas: x.rutas, con: x.con };
r.ok = x.rutas > 5 && !x.con.length;
return r;
''')

# ---------- Lo que une a dos zonas ----------
# «Su caja»: una salida que es un gasto de más del monto de Gastos pide lo que diga la regla «Anotar un gasto grande»,
# la misma que vale en Gastos. De fábrica no pide nada y el gasto queda a nombre de quien lo anotó. Prendida, lo
# autoriza otra persona y el diálogo nombra esa regla, no la de las salidas
GASTO_CAJA = r"""
await SC.quien('lc'); await SC.abrir(); SC.antes();
const g = C.gastosDeCaja(), monto = g.tope + 50;
await SC.mover('salida', { monto: String(monto), motivo: 'gasto', gasto: true, nota: 'Prueba tr: vitrina nueva' });
window.__x = { tope: g.tope, monto: monto, hay: window.__sc.gam, salida: C.regla('salida-autoriza'), pide: TR.pide(), dlg: TR.dialogo(), n0: SC.cuantos() - window.__sc.n };
"""
escena('tr-su-caja-gasto-apagada', GASTO_CAJA, r"""
const x = window.__x, m = SC.ultimo(), r = Object.assign({}, x, { mov: m });
r.ok = x.hay > x.monto && x.salida === 'no' && !x.pide && x.n0 === 1 && m.tipo === 'gasto' && m.monto === x.monto && m.quien === 'lc' && !m.autorizo;
return r;
""")
escena('tr-su-caja-gasto-prendida', "TR.prender(['gasto-autoriza']);\n" + GASTO_CAJA, r"""
const x = window.__x, r = Object.assign({}, x, { sinTeclado: !PN.teclado() });
if (x.pide) await PN.tocar('dr');
const m = SC.ultimo();
r.mov = m; r.n = SC.cuantos() - window.__sc.n;
r.ok = x.hay > x.monto && x.salida === 'no' && x.pide && x.n0 === 0 && /Anotar un gasto grande/.test(x.dlg.texto) && !/Sacar dinero de la caja/.test(x.dlg.texto)
  && x.dlg.gente.indexOf('lc') < 0 && x.dlg.gente.indexOf('dr') >= 0 && r.sinTeclado && r.n === 1 && m.tipo === 'gasto' && m.monto === x.monto && m.autorizo === 'dr';
return r;
""")

# Roles: lo que puede el encargado con el stock, con un conteo y con un descuento depende de reglas que vienen
# apagadas. La casilla dice «Según la regla» y su explicación dice lo que vale hoy: no promete que otra persona
# aprueba lo suyo. Al prender las reglas, la explicación cambia sola.
# Con un conteo pasa lo mismo con quien vende y no tiene el permiso de aprobarlo: de fábrica, quien cuenta aprueba las
# diferencias, también la vendedora. Su casilla dice «Según la regla», no un «no», y su explicación dice lo que vale
# hoy. En su ficha, «Qué puede y qué no puede hacer» lo pone entre lo que puede, con la misma explicación
escena('tr-roles-segun-la-regla', r"""
await como('rq'); await SC.ir('persona-lc');
const li = [...document.querySelectorAll('.permisos-lista li')].find(l => SC.limpio(l).indexOf('Aprobar las diferencias de un conteo') === 0), bl = li && li.querySelector('.explica-dato');
window.__x = { ficha: li ? { puede: li.classList.contains('si'), dice: SC.limpio(li), explica: bl ? bl.dataset.explica : '' } : null };
await SC.ir('roles');
const leer = () => {
  const t = document.querySelector('table.tabla-permisos'), cab = [...t.querySelectorAll('thead th')].map(SC.limpio), col = cab.findIndex(c => /^Encargad/.test(c));
  // La columna del rol que vende y no tiene el permiso de aprobar un conteo: se busca por lo que puede, no por su nombre
  const vende = C.roles().find(r => r.estado !== 'eliminado' && C.puede(r.id, 'vender') && !C.puede(r.id, 'aprobar-conteo')), colVende = vende ? cab.indexOf(vende.nombre) : -1;
  const fila = (nombre, c) => {
    if (c == null) c = col;
    const tr = [...t.querySelectorAll('tbody tr')].find(f => f.cells.length > c && SC.limpio(f.cells[0]).indexOf(nombre) === 0);
    const b = tr && c > 0 && tr.cells[c].querySelector('.explica-dato');
    return { dice: tr && c > 0 ? SC.limpio(tr.cells[c]) : null, explica: b ? b.dataset.explica : '' };
  };
  return { col: col, colVende: colVende, stock: fila('Ingresar mercadería y ajustar stock'), conteo: fila('Aprobar las diferencias de un conteo'), descuento: fila('Dar descuento'),
    conteoVende: fila('Aprobar las diferencias de un conteo', colVende) };
};
window.__x.fabrica = leer();
TR.prender(['ajuste-directo', 'conteo-aprueba', 'pasar-tope']); C.resolver(); await pausa(500);
window.__x.prendida = leer();
""", r"""
const x = window.__x, f = x.fabrica, p = x.prendida, v = x.ficha || {}, r = { fabrica: f, prendida: p, ficha: x.ficha };
const todo = (c) => c.dice + '. ' + c.explica;
// De fábrica nada promete una traba, ni dice lo que solo vale con la regla prendida
r.promesas = [f.stock, f.conteo, f.descuento, f.conteoVende].map(c => TR.promesas(todo(c)).concat((todo(c).match(/no aprueba lo que propuso|No el que él contó|lo aprueba otr[oa]\b[^.]*\.|Para dar más: no se pide/g) || [])));
r.ok = f.col > 0 && f.stock.dice === 'Según la regla' && f.conteo.dice === 'Según la regla'
  && /Hoy: todo el que puede ajustar stock\./.test(f.stock.explica) && /Hoy: no se pide, queda anotado\./.test(f.conteo.explica) && /Si da más: no se pide, queda anotado\./.test(f.descuento.explica)
  && r.promesas.every(l => !l.length)
  && /Hoy: solo el dueño\./.test(p.stock.explica) && /Hoy: con el visto bueno del encargado\./.test(p.conteo.explica) && /Si da más: con el visto bueno del encargado\./.test(p.descuento.explica)
  && f.colVende > 0 && f.colVende !== f.col && f.conteoVende.dice === 'Según la regla' && /Hoy: no se pide, queda anotado\./.test(f.conteoVende.explica)
  && p.conteoVende.dice === 'Según la regla' && /Hoy: con el visto bueno del encargado\./.test(p.conteoVende.explica)
  && v.puede === true && /: según la regla$/.test(v.dice || '') && /Hoy: no se pide, queda anotado\./.test(v.explica || '');
return r;
""", ruta='inicio')

# «El vendedor cambia el precio…» no promete por su cuenta una autorización: remite a la regla que lo decide
escena('tr-reglas-precio-remite', r"""
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
window.__x = { fila: TR.fila('vendedor-precio'), tope: C.reglaDef('pasar-tope').t };
""", r"""
const x = window.__x, d = (x.fila && x.fila.d) || '', r = { fila: x.fila, promesas: TR.promesas(d) };
r.ok = !!x.fila && !r.promesas.length && d.indexOf('«' + x.tope + '»') >= 0;
return r;
""")

# ---------- Para mirar: computadora, celular y oscuro ----------
# «Reglas de su tienda» en el grupo «La caja», con sus trabas en «No se pide, queda anotado», y las reglas de
# Aprobaciones en una tienda nueva, todas apagadas. Las fotos son para revisarlas a ojo
VISTAS = ((1440, 900, False), (390, 844, False), (1440, 900, True), (390, 844, True))


def vistas(nombre, antes, revisar, ruta):
    for w, h, osc in VISTAS:
        escena('%s%s%s' % (nombre, '-cel' if w < 500 else '', '-osc' if osc else ''), antes, revisar, ruta=ruta, w=w, h=h, oscuro=osc)


vistas('tr-ver-reglas', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('ajustes-reglas');
const h = [...document.querySelectorAll('#contenido section.bloque h2')].find(x => x.textContent.trim() === 'La caja');
if (h) h.scrollIntoView({ block: 'start' });
await SC.pausa(300);
''', r'''
const ids = ['salida-autoriza'], r = { filas: ids.map(id => TR.fila(id)) };
r.ok = r.filas.every(f => f && f.valor === 'No se pide, queda anotado' && f.nota === 'Como viene de fábrica');
return r;
''', 'inicio')

vistas('tr-ver-aprobaciones', r'''
await como('rq'); await SC.plan('p4'); await SC.ir('aprobaciones');
C.E.control.reglas = {}; C.guardar(); C.resolver(); await pausa(500);
C.acciones['apr-ver-reglas'](); await pausa(600);
''', r'''
const v = [...document.querySelectorAll('.co-regla .regla__valor b')].map(SC.limpio), r = { valores: v };
r.ok = v.length >= 3 && v.every(x => /^(Apagada|Hoy no pide permiso)$/.test(x));
return r;
''', 'inicio')

# ---------- Los recorridos de cada traba, por zona ----------
for zona in ('caja', 'tienda', 'otros'):
    ruta = os.path.join(AQUI, zona + '.py')
    if os.path.exists(ruta):
        spec = importlib.util.spec_from_file_location('tr_' + zona, ruta)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        antes = len(esc)
        mod.agregar(escena)
        malos = [e['nombre'] for e in esc[antes:] if not e['nombre'].startswith('tr-' + zona + '-')]
        if malos:
            raise SystemExit('en %s.py, escenas sin «tr-%s-»: %s' % (zona, zona, malos))

json.dump(esc, open(os.path.join(AQUI, 'escenas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
if len(sys.argv) > 1:
    z = sys.argv[1]
    sol = [e for e in esc if e['nombre'].startswith('tr-' + z + '-')] if z != 'base' else \
        [e for e in esc if not any(e['nombre'].startswith('tr-' + y + '-') for y in ('caja', 'tienda', 'otros'))]
    json.dump(sol, open(os.path.join(AQUI, '..', 'm-tr-%s.json' % z), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('ok', len(esc), 'y', len(sol), 'en m-tr-%s.json' % z)
else:
    print('ok', len(esc))
