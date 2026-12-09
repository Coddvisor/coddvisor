# La prueba «et»: la tienda arma sus etiquetas (EX-28). Lo pidió la fundadora el 9-dic-2026: «Las etiquetas que se usan para
# las prendas también deben ser configurables, es decir colocar como quieren que se vea, quitar cosas o agregar, el
# tamaño, etc.» Un diseño de etiqueta tiene nombre, tamaño, qué lleva, en qué orden y cómo se ve cada cosa. La tienda
# guarda varios y en «Etiquetas» elige con cuál imprime; el diseño se cambia en su pantalla («etiqueta-<id>»), que es
# hija de «Etiquetas» (EX-22) y pide el permiso de crear modelos y precios. Las ayudas están en etiquetas.js.
# Genera escenas.json. Uso, desde prototipos/erp/pruebas: python3 et/generar.py
# Para correrla: cp et/escenas.json m-z-et.json; SERVIDOR=8766 PUERTO=<puerto> node capturar.mjs m-z-et.json cap-et
import json, os

AQUI = os.path.dirname(os.path.abspath(__file__))
ET = open(os.path.join(AQUI, 'etiquetas.js'), encoding='utf-8').read()

esc = []


def escena(nombre, antes, revisar, ruta='etiquetas', recarga=False, **extra):
    """«recarga»: el «antes» vuelve a cargar la página, y «revisar» corre en la página nueva con las ayudas otra vez."""
    if any(e['nombre'] == nombre for e in esc):
        raise SystemExit('escena repetida: ' + nombre)
    if not nombre.startswith('et-'):
        raise SystemExit('escena sin «et-»: ' + nombre)
    e = {'nombre': nombre, 'ruta': ruta, 'antes': ET + '\n' + antes, 'revisar': (ET + '\n' if recarga else '') + revisar}
    if recarga:
        e['pausa'] = 3000
    e.update(extra)
    esc.append(e)


# Lo que se mira: en la computadora y en el celular, de día y de noche
VISTAS = ((1440, 900, False), (390, 844, False), (1440, 900, True), (390, 844, True))


def vistas(nombre, antes, revisar, ruta='etiquetas', cuales=VISTAS, **extra):
    for w, h, osc in cuales:
        escena(nombre + ('-cel' if w < 500 else '') + ('-osc' if osc else ''), antes, revisar, ruta, w=w, h=h, oscuro=osc, **extra)


# Lo que lleva una etiqueta de fábrica, que es lo que la etiqueta llevaba hasta el 9-dic-2026
DE_FABRICA = 'nombre,variante,precio,barras'

# ---------- Lo que viene de fábrica ----------
# Lo que una etiqueta puede llevar, los diseños de fábrica (uno por cada tamaño de hoy) y los límites son datos. La
# tienda nace con esos diseños, imprime con el primero, y «Etiquetas» los ofrece con su nombre, su tamaño y lo que
# llevan. La vista previa dibuja el que está en uso, a escala (5 px por milímetro). Ya no están los tres tamaños ni
# las tres casillas de antes
escena('et-de-fabrica', r'''
await como('rq'); await ET.ir('etiquetas');
''', r'''
const D = MAQUETA, mal = [];
const ids = (D.camposEtiqueta || []).map(c => c.id);
['tienda', 'nombre', 'variante', 'precio', 'barras', 'codigo', 'categoria', 'texto'].forEach(id => { if (ids.indexOf(id) < 0) mal.push('falta el campo ' + id); });
(D.camposEtiqueta || []).forEach(c => { if (!c.t || !c.de) mal.push('el campo ' + c.id + ' no dice su nombre o de dónde sale'); });
const fab = D.disenosEtiqueta || [];
if (fab.length !== D.tamanosEtiqueta.length) mal.push('hay ' + fab.length + ' diseños de fábrica y ' + D.tamanosEtiqueta.length + ' tamaños');
D.tamanosEtiqueta.forEach(t => { if (!fab.some(d => d.tam === t.id)) mal.push('ningún diseño de fábrica mide ' + t.id); });
const L = D.limitesEtiqueta || {};
['anchoMin', 'anchoMax', 'altoMin', 'altoMax', 'nombreLargo', 'textoLargo', 'disenos'].forEach(k => { if (!(L[k] > 0)) mal.push('falta el límite ' + k); });
if ((D.letrasEtiqueta || []).map(l => l.id).join() !== 'chica,mediana,grande') mal.push('las letras: ' + (D.letrasEtiqueta || []).map(l => l.id).join());
if ((D.alineacionesEtiqueta || []).map(l => l.id).join() !== 'izquierda,centro') mal.push('las alineaciones: ' + (D.alineacionesEtiqueta || []).map(l => l.id).join());
const act = ET.activos(), usa = ET.estado().usa;
if (act.length !== fab.length) mal.push('la tienda tiene ' + act.length + ' diseños');
fab.forEach(f => {
  const d = ET.diseno(f.id), t = D.tamanosEtiqueta.find(y => y.id === f.tam);
  if (!d || d.nombre !== f.nombre || d.tam !== f.tam || d.ancho !== t.ancho || d.alto !== t.alto) mal.push('no está el de fábrica ' + f.id);
  else if (ET.lleva(f.id).join() !== '%(fab)s') mal.push(f.id + ' lleva ' + ET.lleva(f.id).join());
});
if (!fab.length || usa !== fab[0].id) mal.push('se imprime con ' + usa);
// «Etiquetas» ofrece cada diseño con su nombre, su tamaño y, en corto, lo que lleva; el que está en uso, elegido
const ops = ET.opciones();
if (ops.length !== fab.length) mal.push('«Etiquetas» ofrece ' + ops.length + ' diseños');
fab.forEach(f => {
  const o = ops.find(y => y.id === f.id), t = D.tamanosEtiqueta.find(y => y.id === f.tam);
  if (!o) return mal.push('«Etiquetas» no ofrece ' + f.id);
  if (o.texto.indexOf(f.nombre) < 0 || o.texto.indexOf(t.ancho + ' × ' + t.alto + ' mm') < 0) mal.push(f.id + ' dice «' + o.texto + '»');
  if (!/precio/.test(o.texto) || !/código de barras/.test(o.texto)) mal.push(f.id + ' no dice lo que lleva: «' + o.texto + '»');
  if (o.elegido !== (f.id === usa)) mal.push(f.id + (o.elegido ? ' sale elegido' : ' no sale elegido'));
});
const grupo = document.querySelector('#contenido [role=radiogroup]');
if (!grupo || !grupo.querySelector('[data-accion="et-diseno"]')) mal.push('los diseños no están en un grupo de opciones');
// La vista previa: el diseño en uso, con la primera prenda, a escala
const q = ET.etq('.et-previa'), p = C.E.productos[0];
if (!q) mal.push('no hay vista previa');
else {
  if (q.campos.join() !== '%(fab)s') mal.push('la vista previa lleva ' + q.campos.join());
  if (q.mm.join() !== '30,20' || q.px.join() !== '150,100') mal.push('la vista previa mide ' + q.mm.join('×') + ' mm y ' + q.px.join('×') + ' px');
  if (q.textos.nombre !== p.nombre || q.textos.precio !== C.soles(p.precio).replace(/\s+/g, ' ') ||!/^\d{13}$/.test(q.textos.barras || '')) mal.push('la vista previa dice ' + JSON.stringify(q.textos));
  if (!q.dentro || !q.proporcion) mal.push('la vista previa sale cortada o deformada');
}
// Lo de antes ya no está, y quien tiene el permiso ve cómo cambiar el diseño y cómo crear uno
if (document.querySelector('[data-accion="et-tam"], [data-cambio="et-lleva"]')) mal.push('siguen los tamaños o las casillas de antes');
const cambiar = document.querySelector('#contenido a[href="#etiqueta-' + usa + '"]');
if (!cambiar || ET.limpio(cambiar) !== 'Cambiar este diseño') mal.push('falta «Cambiar este diseño»');
if (ET.limpio(document.querySelector('#contenido [data-accion="etq-crear"]')) !== 'Crear un diseño') mal.push('falta «Crear un diseño»');
if (!ET.propuesta()) mal.push('lo nuevo no lleva «Propuesta»');
if (ET.ambar() !== 1) mal.push('botones ámbar: ' + ET.ambar());
return { ok: !mal.length, mal: mal, opciones: ops, vista: q };
''' % {'fab': DE_FABRICA})

# Los tres diseños de fábrica entran en su tamaño con la prenda de muestra: ninguno avisa que no entra, y la prueba,
# que lo mide por su cuenta, tampoco lo ve cortado
escena('et-de-fabrica-entran', r'''
await como('rq');
const x = window.__x = {};
for (const f of (MAQUETA.disenosEtiqueta || [])) {
  await ET.ir('etiqueta-' + f.id);
  x[f.id] = { h1: ET.h1(), avisa: ET.visible('#etq-no-entra'), cortada: ET.desborda('#etq-vista'), sinBarras: ET.visible('#etq-sin-barras'), etq: ET.etq('#etq-vista') };
}
''', r'''
const x = window.__x || {}, ids = Object.keys(x), mal = [];
ids.forEach(id => {
  const y = x[id], f = MAQUETA.disenosEtiqueta.find(d => d.id === id);
  if (y.h1 !== f.nombre) mal.push(id + ': el título dice «' + y.h1 + '»');
  if (y.avisa || y.cortada) mal.push(id + ': no entra de fábrica');
  if (y.sinBarras) mal.push(id + ': avisa que no lleva código de barras');
  if (!y.etq || !y.etq.proporcion || !y.etq.dentro || y.etq.escala !== 5) mal.push(id + ': la vista previa no está a escala: ' + JSON.stringify(y.etq));
});
return { ok: ids.length === 3 && !mal.length, mal: mal, vistas: x };
''', 'inicio')

# Un nombre largo no saca de la etiqueta al código de barras. Lo que cambia con cada prenda va en un solo renglón y,
# si no entra, se corta con puntos suspensivos: la etiqueta de fábrica más chica sale entera con el producto de nombre
# más largo del catálogo, con su código de barras completo y de un alto que la lectora lee
escena('et-nombre-largo', r'''
await como('rq'); await ET.ir('etiquetas');
const p = C.E.productos.slice().sort((a, b) => b.nombre.length - a.nombre.length)[0];
C.etiquetasDe({ producto: p.id, conStock: true }); await ET.pausa(650);
const caja = ET.el('.et-previa .etq'), n = caja.querySelector('[data-campo="nombre"]'), b = caja.querySelector('[data-campo="barras"]');
const rc = caja.getBoundingClientRect(), rb = b ? b.getBoundingClientRect() : null, rn = n.getBoundingClientRect();
window.__x = { producto: p.nombre, largo: p.nombre.length, usa: ET.estado().usa, etq: ET.etq('.et-previa'), dice: ET.limpio(n),
  renglones: Math.round(rn.height / parseFloat(getComputedStyle(n).lineHeight)),
  barrasDentro: !!rb && rb.top >= rc.top - 1 && rb.bottom <= rc.bottom + 1 && rb.left >= rc.left - 1 && rb.right <= rc.right + 1,
  barrasAlto: b ? Math.round(b.querySelector('svg').getBoundingClientRect().height) : 0, minimo: MAQUETA.barrasEtiqueta.alto * 5,
  seSale: caja.scrollHeight > caja.clientHeight + 1 };
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), q = x.etq || {};
r.ok = x.usa === 'colgar' && x.largo >= 24 && x.dice === x.producto && x.renglones === 1 && x.barrasDentro === true && x.barrasAlto >= x.minimo - 1 && x.seSale === false &&
  (q.campos || []).join() === '%(fab)s' && q.mm.join() === '30,20' && q.dentro === true && q.proporcion === true;
return r;
''' % {'fab': DE_FABRICA})

# Elegir con cuál se imprime: queda elegido, la vista previa pasa a ese diseño y «Cambiar este diseño» lleva al suyo
escena('et-elegir', r'''
await como('rq'); await ET.ir('etiquetas');
await ET.elegir('calzado');
window.__x = { usa: ET.estado().usa, etq: ET.etq('.et-previa'), elegidos: ET.opciones().filter(o => o.elegido).map(o => o.id),
  cambiar: (document.querySelector('#contenido a[href^="#etiqueta-"]') || {}).hash || null };
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.usa === 'calzado' && !!x.etq && x.etq.mm.join() === '60,40' && x.etq.proporcion && x.etq.dentro && x.etq.campos.join() === '%(fab)s' &&
  x.elegidos.join() === 'calzado' && x.cambiar === '#etiqueta-calzado';
return r;
''' % {'fab': DE_FABRICA})

# ---------- Qué lleva y en qué orden ----------
# Quitar una cosa la saca de la vista previa al instante y queda guardado; el aviso lo dice y trae «Deshacer» (EX-11)
escena('et-campo-quitar', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { antes: ET.etq('#etq-vista').campos };
await ET.prender('precio', false);
x.sin = ET.etq('#etq-vista').campos; x.guardado = ET.campo('colgar', 'precio').on; x.aviso = ET.aviso();
await ET.deshacer();
x.deshecho = ET.etq('#etq-vista').campos; x.guardadoDeshecho = ET.campo('colgar', 'precio').on; x.casilla = ET.interruptor('precio').checked;
await ET.prender('variante', false);
x.sinVariante = ET.etq('#etq-vista').campos; x.casillaVariante = ET.interruptor('variante').checked;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = (x.antes || []).join() === '%(fab)s' && (x.sin || []).join() === 'nombre,variante,barras' && x.guardado === false && /precio/i.test(x.aviso || '') &&
  (x.deshecho || []).join() === '%(fab)s' && x.guardadoDeshecho === true && x.casilla === true &&
  (x.sinVariante || []).join() === 'nombre,precio,barras' && x.casillaVariante === false;
return r;
''' % {'fab': DE_FABRICA}, 'etiqueta-colgar')

# Agregar una cosa la pone en la vista previa, con su valor: el nombre de la tienda, el código del producto y su
# categoría. La vista previa lleva lo mismo que quedó guardado, en el mismo orden
escena('et-campo-agregar', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = {};
for (const c of ['tienda', 'codigo', 'categoria']) await ET.prender(c, true);
x.etq = ET.etq('#etq-vista'); x.lleva = ET.lleva('colgar'); x.aviso = ET.aviso();
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), p = C.E.productos[0], t = (x.etq || {}).textos || {};
r.espera = { tienda: C.negocio().nombre, codigo: p.codigo, categoria: C.categoria(p.cat).nombre };
r.ok = !!x.etq && ['tienda', 'codigo', 'categoria', 'nombre', 'variante', 'precio', 'barras'].every(c => x.etq.campos.indexOf(c) >= 0) &&
  x.etq.campos.join() === (x.lleva || []).join() && t.tienda === r.espera.tienda && (t.codigo || '').indexOf(r.espera.codigo) >= 0 &&
  t.categoria === r.espera.categoria && !!x.aviso;
return r;
''', 'etiqueta-colgar')

# Subir y bajar con botones cambia el orden en la vista previa y en lo guardado. Son botones de verdad, con su nombre
# («Subir el precio»), y el foco se queda en el mismo botón: sirve con el teclado. El primero no sube y el último no baja
escena('et-campo-orden', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { antes: ET.etq('#etq-vista').campos };
x.topes = [ET.mover('nombre', -1).disabled, ET.mover('barras', 1).disabled, ET.mover('nombre', 1).disabled, ET.mover('barras', -1).disabled];
const b = ET.mover('precio', -1);
x.boton = { tag: b.tagName, tab: b.tabIndex, nombre: b.getAttribute('aria-label'), baja: ET.mover('precio', 1).getAttribute('aria-label') };
b.focus(); b.click(); await ET.pausa(380);
x.sube = ET.etq('#etq-vista').campos; x.guardado = ET.lleva('colgar'); x.aviso = ET.aviso();
const f = document.activeElement;
x.foco = f && f.dataset ? [f.dataset.accion, f.dataset.id, f.dataset.d].join(' ') : '';
x.filas = [...document.querySelectorAll('#etq-campos [data-accion="etq-mover"][data-d="1"]')].map(y => y.dataset.id);
ET.mover('nombre', 1).click(); await ET.pausa(380);
x.baja = ET.etq('#etq-vista').campos;
// Hasta arriba: al llegar, «Subir» ya no se puede y el foco no se pierde
ET.mover('variante', -1).focus(); ET.mover('variante', -1).click(); await ET.pausa(380);
ET.mover('variante', -1).focus(); ET.mover('variante', -1).click(); await ET.pausa(380);
x.arriba = ET.etq('#etq-vista').campos; x.subirQuieto = ET.mover('variante', -1).disabled;
const g = document.activeElement;
x.focoArriba = g && g.dataset ? [g.dataset.accion, g.dataset.id].join(' ') : '';
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = (x.antes || []).join() === '%(fab)s' && (x.topes || []).join() === 'true,true,false,false' &&
  x.boton.tag === 'BUTTON' && x.boton.tab >= 0 && /^Subir /.test(x.boton.nombre || '') && /precio/i.test(x.boton.nombre) && /^Bajar /.test(x.boton.baja || '') &&
  (x.sube || []).join() === 'nombre,precio,variante,barras' && (x.guardado || []).join() === 'nombre,precio,variante,barras' && !!x.aviso &&
  x.foco === 'etq-mover precio -1' && (x.filas || []).join() === 'nombre,precio,variante,barras' &&
  (x.baja || []).join() === 'precio,nombre,variante,barras' &&
  (x.arriba || []).join() === 'variante,precio,nombre,barras' && x.subirQuieto === true && x.focoArriba === 'etq-mover variante';
return r;
''' % {'fab': DE_FABRICA}, 'etiqueta-colgar')

# El tamaño de la letra de cada cosa (chica, mediana o grande) y la negrita se ven en la vista previa y quedan guardados
escena('et-letra', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const cs = (c) => getComputedStyle(ET.el('#etq-vista .etq__campo[data-campo="' + c + '"]'));
const x = window.__x = { tams: {}, guardado: {} };
for (const l of ['chica', 'mediana', 'grande']) { await ET.letra('nombre', l); x.tams[l] = parseFloat(cs('nombre').fontSize); x.guardado[l] = ET.campo('colgar', 'nombre').letra; }
x.elegida = ET.letraElegida('nombre'); x.aviso = ET.aviso();
x.pesoAntes = +cs('variante').fontWeight; x.negAntes = ET.campo('colgar', 'variante').negrita;
await ET.negrita('variante');
x.pesoCon = +cs('variante').fontWeight; x.negCon = ET.campo('colgar', 'variante').negrita;
x.pulsado = ET.el('#etq-campos [data-accion="etq-negrita"][data-id="variante"]').getAttribute('aria-pressed');
await ET.negrita('variante');
x.pesoSin = +cs('variante').fontWeight; x.negSin = ET.campo('colgar', 'variante').negrita;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), t = x.tams || {}, g = x.guardado || {};
r.ok = t.chica > 0 && t.chica < t.mediana && t.mediana < t.grande && g.chica === 'chica' && g.mediana === 'mediana' && g.grande === 'grande' &&
  x.elegida === 'grande' && !!x.aviso && x.negAntes === false && x.pesoAntes < 600 && x.negCon === true && x.pesoCon >= 600 && x.pulsado === 'true' &&
  x.negSin === false && x.pesoSin === x.pesoAntes;
return r;
''', 'etiqueta-colgar')

# El texto suyo se escribe ahí mismo. Sin texto todavía no sale en la etiqueta; al escribir, la vista previa lo
# muestra al instante, y al salir del campo queda guardado. Su largo máximo es un dato
escena('et-texto', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { sinCampo: !document.querySelector('#etq-texto') };
await ET.prender('texto', true);
x.hayCampo = !!document.querySelector('#etq-texto'); x.vacio = ET.etq('#etq-vista').campos.indexOf('texto');
const t = ET.el('#etq-texto'), frase = 'Cambios hasta 7 días con su boleta';
x.largo = +t.getAttribute('maxlength'); x.rotulo = !!(t.labels && t.labels.length) || !!t.getAttribute('aria-label');
t.focus(); t.value = frase; t.dispatchEvent(new Event('input', { bubbles: true })); await ET.pausa(250);
x.alEscribir = ET.etq('#etq-vista').textos.texto;
t.dispatchEvent(new Event('change', { bubbles: true })); await ET.pausa(400);
x.guardado = ET.diseno('colgar').texto; x.alGuardar = ET.etq('#etq-vista').textos.texto; x.aviso = ET.aviso(); x.frase = frase;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.sinCampo === true && x.hayCampo === true && x.vacio === -1 && x.largo > 0 && x.largo === (MAQUETA.limitesEtiqueta || {}).textoLargo && x.rotulo === true &&
  x.alEscribir === x.frase && x.guardado === x.frase && x.alGuardar === x.frase && !!x.aviso;
return r;
''', 'etiqueta-colgar')

# La alineación: a la izquierda o al centro
escena('et-alineacion', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { antes: ET.etq('#etq-vista').alinea, elegida: ET.alineaElegida() };
await ET.alinea('centro');
x.centro = ET.etq('#etq-vista').alinea; x.guardado = ET.diseno('colgar').alinea; x.pulsada = ET.alineaElegida(); x.aviso = ET.aviso();
await ET.alinea('izquierda');
x.izquierda = ET.etq('#etq-vista').alinea; x.guardadoIzq = ET.diseno('colgar').alinea;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), izq = (a) => a === 'left' || a === 'start';
r.ok = izq(x.antes) && x.elegida === 'izquierda' && x.centro === 'center' && x.guardado === 'centro' && x.pulsada === 'centro' && !!x.aviso &&
  izq(x.izquierda) && x.guardadoIzq === 'izquierda';
return r;
''', 'etiqueta-colgar')

# ---------- El tamaño ----------
# Uno de la lista: la vista previa cambia de medida, a escala, y el resumen de arriba lo dice
escena('et-tamano-lista', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { antes: ET.etq('#etq-vista'), elegidoAntes: ET.tamElegido(), ofrece: [...document.querySelectorAll('#contenido [data-accion="etq-tam"]')].map(b => b.dataset.id) };
await ET.tam('mediana');
x.despues = ET.etq('#etq-vista'); x.d = ET.medida('colgar'); x.elegido = ET.tamElegido(); x.aviso = ET.aviso();
x.encabezado = ET.limpio(document.querySelector('#contenido .enc'));
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = !!x.antes && x.antes.mm.join() === '30,20' && x.antes.px.join() === '150,100' && x.elegidoAntes === 'chica' &&
  (x.ofrece || []).join() === MAQUETA.tamanosEtiqueta.map(t => t.id).concat('otro').join() &&
  !!x.despues && x.despues.mm.join() === '50,30' && x.despues.px.join() === '250,150' && x.despues.proporcion && x.despues.dentro &&
  JSON.stringify(x.d) === JSON.stringify({ tam: 'mediana', ancho: 50, alto: 30 }) && x.elegido === 'mediana' && /50 × 30 mm/.test(x.aviso || '') &&
  /50 × 30 mm/.test(x.encabezado || '');
return r;
''', 'etiqueta-colgar')

# El suyo: «Otro tamaño» muestra el ancho y el alto en milímetros, con la medida que ya tenía. Se perdona el formato
# («25 mm», «40,5»: EX-13)
escena('et-tamano-propio', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { sinOtro: !document.querySelector('#etq-ancho') && !document.querySelector('#etq-alto') };
await ET.tam('otro');
x.campos = [ET.el('#etq-ancho').value, ET.el('#etq-alto').value]; x.alElegir = ET.medida('colgar'); x.elegido = ET.tamElegido();
x.rotulos = [ET.el('#etq-ancho'), ET.el('#etq-alto')].map(i => ET.limpio(i.labels && i.labels[0]));
await ET.poner('#etq-ancho', '45'); await ET.poner('#etq-alto', '25 mm');
x.despues = ET.etq('#etq-vista'); x.d = ET.medida('colgar'); x.aviso = ET.aviso();
await ET.poner('#etq-ancho', '40,5');
x.coma = ET.medida('colgar').ancho; x.errores = [ET.error('etq-ancho'), ET.error('etq-alto')];
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.sinOtro === true && (x.campos || []).join() === '30,20' && JSON.stringify(x.alElegir) === JSON.stringify({ tam: 'otro', ancho: 30, alto: 20 }) && x.elegido === 'otro' &&
  /ancho/i.test(x.rotulos[0]) && /alto/i.test(x.rotulos[1]) &&
  !!x.despues && x.despues.mm.join() === '45,25' && x.despues.px.join() === '225,125' && x.despues.proporcion &&
  JSON.stringify(x.d) === JSON.stringify({ tam: 'otro', ancho: 45, alto: 25 }) && /45 × 25 mm/.test(x.aviso || '') && x.coma === 40.5 && x.errores.join('') === '';
return r;
''', 'etiqueta-colgar')

# Un número que no vale: el campo dice por qué, con sus límites (que son datos), y no se guarda ni cambia la vista previa
escena('et-tamano-invalido', r'''
await como('rq'); await ET.ir('etiqueta-colgar'); await ET.tam('otro');
const L = MAQUETA.limitesEtiqueta || {}, x = window.__x = { casos: [], limites: L };
const casos = [['ancho', String(L.anchoMin - 1), true], ['ancho', String(L.anchoMax + 1), true], ['ancho', 'abc', false], ['ancho', '', false],
  ['alto', '0', true], ['alto', String(L.altoMax + 5), true], ['alto', '-20', true]];
for (const [campo, valor, numero] of casos) {
  await ET.poner('#etq-' + campo, valor);
  x.casos.push({ campo: campo, valor: valor, numero: numero, error: ET.error('etq-' + campo), invalido: ET.el('#etq-' + campo).getAttribute('aria-invalid'),
    d: ET.medida('colgar'), mm: ET.etq('#etq-vista').mm.join() });
}
await ET.poner('#etq-ancho', '40'); await ET.poner('#etq-alto', '25');
x.bien = { errores: [ET.error('etq-ancho'), ET.error('etq-alto')], d: ET.medida('colgar'), invalido: ET.el('#etq-ancho').getAttribute('aria-invalid'), mm: ET.etq('#etq-vista').mm.join() };
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), L = x.limites || {}, mal = [];
(x.casos || []).forEach(c => {
  const min = String(L[c.campo + 'Min']), max = String(L[c.campo + 'Max']);
  if (!c.error) mal.push(c.campo + ' «' + c.valor + '»: el campo no dice nada');
  else if (c.error.indexOf(min) < 0 || c.error.indexOf(max) < 0) mal.push(c.campo + ' «' + c.valor + '»: no dice los límites: ' + c.error);
  if (c.invalido !== 'true') mal.push(c.campo + ' «' + c.valor + '»: el campo no queda marcado');
  if (c.d.ancho !== 30 || c.d.alto !== 20 || c.mm !== '30,20') mal.push(c.campo + ' «' + c.valor + '»: se guardó ' + JSON.stringify(c.d) + ' o cambió la vista previa (' + c.mm + ')');
});
const b = x.bien || {};
if ((b.errores || ['x']).join('') !== '' || b.invalido === 'true') mal.push('con un número que sí vale, el campo sigue en error');
if (JSON.stringify(b.d) !== JSON.stringify({ tam: 'otro', ancho: 40, alto: 25 }) || b.mm !== '40,25') mal.push('el número que sí vale no se guardó: ' + JSON.stringify(b));
r.mal = mal; r.ok = (x.casos || []).length === 7 && !mal.length;
return r;
''', 'etiqueta-colgar')

# ---------- Los avisos, en su lugar y sin bloquear ----------
# «No entra todo»: sale cuando lo que lleva no entra en ese tamaño y propone quitar algo o un tamaño más grande. No
# bloquea: lo elegido queda guardado. Con un tamaño más grande, se va. La prueba mide por su cuenta si entra
escena('et-no-entra', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { deFabrica: ET.visible('#etq-no-entra'), cortaDeFabrica: ET.desborda('#etq-vista') };
for (const c of ['tienda', 'categoria', 'codigo']) await ET.prender(c, true);
for (const c of ['tienda', 'categoria', 'codigo', 'variante']) await ET.letra(c, 'grande');
x.lleno = ET.visible('#etq-no-entra'); x.texto = ET.limpio(document.querySelector('#etq-no-entra')); x.corta = ET.desborda('#etq-vista');
x.guardado = ET.lleva('colgar').length; x.rol = (document.querySelector('#etq-no-entra') || document.body).getAttribute('role');
await ET.tam('calzado');
x.grande = ET.visible('#etq-no-entra'); x.cortaGrande = ET.desborda('#etq-vista');
await ET.tam('chica');
x.otraVez = ET.visible('#etq-no-entra');
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.deFabrica === false && x.cortaDeFabrica === false && x.lleno === true && x.corta === true && /quit/i.test(x.texto || '') && /tamaño más grande/i.test(x.texto || '') &&
  x.guardado === 7 && x.grande === false && x.cortaGrande === false && x.otraVez === true;
return r;
''', 'etiqueta-colgar')

# Sin código de barras: avisa que la caja no podrá leer esa etiqueta con la lectora y que la prenda se busca por su
# nombre. No bloquea: queda guardado sin él. Al volver a ponerlo, el aviso se va
escena('et-sin-barras', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { con: ET.visible('#etq-sin-barras') };
await ET.prender('barras', false);
x.sin = ET.visible('#etq-sin-barras'); x.texto = ET.limpio(document.querySelector('#etq-sin-barras')); x.guardado = ET.campo('colgar', 'barras').on;
x.etq = ET.etq('#etq-vista').campos;
await ET.prender('barras', true);
x.otraVez = ET.visible('#etq-sin-barras'); x.etqCon = ET.etq('#etq-vista').campos;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.con === false && x.sin === true && /lectora/i.test(x.texto || '') && /nombre/i.test(x.texto || '') && x.guardado === false &&
  (x.etq || ['barras']).indexOf('barras') < 0 && x.otraVez === false && (x.etqCon || []).indexOf('barras') >= 0;
return r;
''', 'etiqueta-colgar')

# ---------- Varios diseños: crear, llamar, usar y eliminar ----------
# «Crear un diseño» hace uno igual al que está en uso, con un nombre que no se repite, y abre su pantalla. No cambia
# con cuál se imprime. Se le pone nombre ahí mismo y «Etiquetas» lo ofrece con ese nombre
escena('et-crear', r'''
await como('rq'); await ET.ir('etiquetas');
const x = window.__x = { antes: ET.activos().length };
await ET.clic('#contenido [data-accion="etq-crear"]', 650);
x.ruta = C.actual(); x.despues = ET.activos().length;
const id = x.ruta.replace(/^etiqueta-/, ''), d = ET.diseno(id);
x.nuevo = d ? { nombre: d.nombre, medida: ET.medida(id), lleva: ET.lleva(id), fabrica: d.fabrica || null } : null;
x.repite = d ? ET.activos().filter(y => y.nombre === d.nombre).length : 0;
x.h1 = ET.h1(); x.usa = ET.estado().usa; x.aviso = ET.aviso(); x.volver = (document.querySelector('.enc__volver') || {}).hash || null;
await ET.poner('#etq-nombre', 'Etiqueta de zapatos');
x.renombrado = d && d.nombre; x.h1Despues = ET.h1(); x.titulo = document.title;
await ET.ir('etiquetas');
x.lista = ET.opciones();
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), n = x.nuevo || {};
const fabricas = (MAQUETA.disenosEtiqueta || []).map(d => d.id);
r.ok = x.antes === 3 && x.despues === 4 && /^etiqueta-.+/.test(x.ruta || '') && fabricas.indexOf(x.ruta.replace(/^etiqueta-/, '')) < 0 &&
  !!n.nombre && x.repite === 1 && JSON.stringify(n.medida) === JSON.stringify({ tam: 'chica', ancho: 30, alto: 20 }) && (n.lleva || []).join() === '%(fab)s' && n.fabrica === null &&
  x.h1 === n.nombre && x.usa === 'colgar' && (x.aviso || '').indexOf(n.nombre) >= 0 && x.volver === '#etiquetas' &&
  x.renombrado === 'Etiqueta de zapatos' && x.h1Despues === 'Etiqueta de zapatos' && (x.titulo || '').indexOf('Etiqueta de zapatos') >= 0 &&
  (x.lista || []).length === 4 && x.lista.some(o => o.texto.indexOf('Etiqueta de zapatos') >= 0);
return r;
''' % {'fab': DE_FABRICA})

# Crear se deshace desde el aviso: el diseño nuevo deja de ofrecerse (queda guardado como eliminado) y vuelve a «Etiquetas»
escena('et-crear-deshacer', r'''
await como('rq'); await ET.ir('etiquetas');
await ET.clic('#contenido [data-accion="etq-crear"]', 650);
const x = window.__x = { ruta: C.actual(), con: ET.activos().length };
await ET.deshacer(); await ET.pausa(300);
x.rutaDespues = C.actual(); x.sin = ET.activos().length; x.guardados = (ET.estado().disenos || []).length; x.lista = ET.opciones().length;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = /^etiqueta-/.test(x.ruta || '') && x.con === 4 && x.rutaDespues === 'etiquetas' && x.sin === 3 && x.guardados === 4 && x.lista === 3;
return r;
''')

# El nombre: vacío o repetido (sin mirar mayúsculas ni tildes), el campo lo dice y no se guarda. Su largo es un dato
escena('et-nombre-invalido', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { largo: +ET.el('#etq-nombre').getAttribute('maxlength'), valor: ET.el('#etq-nombre').value };
await ET.poner('#etq-nombre', '   ');
x.vacio = { error: ET.error('etq-nombre'), nombre: ET.diseno('colgar').nombre, invalido: ET.el('#etq-nombre').getAttribute('aria-invalid') };
await ET.poner('#etq-nombre', 'ADHESIVA');
x.repetido = { error: ET.error('etq-nombre'), nombre: ET.diseno('colgar').nombre, invalido: ET.el('#etq-nombre').getAttribute('aria-invalid') };
await ET.poner('#etq-nombre', 'Colgante de cartón');
x.bien = { error: ET.error('etq-nombre'), nombre: ET.diseno('colgar').nombre, h1: ET.h1(), aviso: ET.aviso() };
await ET.deshacer();
x.deshecho = { nombre: ET.diseno('colgar').nombre, h1: ET.h1() };
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.largo > 0 && x.largo === (MAQUETA.limitesEtiqueta || {}).nombreLargo && x.valor === 'Para colgar' &&
  !!x.vacio.error && x.vacio.nombre === 'Para colgar' && x.vacio.invalido === 'true' &&
  !!x.repetido.error && x.repetido.nombre === 'Para colgar' && x.repetido.invalido === 'true' &&
  x.bien.error === '' && x.bien.nombre === 'Colgante de cartón' && x.bien.h1 === 'Colgante de cartón' && /Colgante de cartón/.test(x.bien.aviso || '') &&
  x.deshecho.nombre === 'Para colgar' && x.deshecho.h1 === 'Para colgar';
return r;
''', 'etiqueta-colgar')

# «Usar este diseño» es el botón ámbar del diseño que no está en uso: desde ahí se imprime con él. El que ya está
# en uso lo dice y no trae el botón. Se deshace desde el aviso
escena('et-usar', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { enUso: { boton: !!document.querySelector('[data-accion="etq-usar"]'), dice: ET.visible('#etq-en-uso'), ambar: ET.ambar() } };
await ET.ir('etiqueta-adhesiva');
x.antes = ET.estado().usa; x.boton = ET.limpio(document.querySelector('#contenido [data-accion="etq-usar"]')); x.ambar = ET.ambar(); x.dice = ET.visible('#etq-en-uso');
x.esAmbar = !!document.querySelector('#contenido .btn-principal[data-accion="etq-usar"]');
await ET.clic('#contenido [data-accion="etq-usar"]', 550);
x.usa = ET.estado().usa; x.sigueBoton = !!document.querySelector('[data-accion="etq-usar"]'); x.diceDespues = ET.visible('#etq-en-uso'); x.aviso = ET.aviso();
await ET.deshacer();
x.deshecho = ET.estado().usa; x.botonDeshecho = !!document.querySelector('[data-accion="etq-usar"]');
await ET.clic('#contenido [data-accion="etq-usar"]', 550);
await ET.ir('etiquetas');
x.elegidos = ET.opciones().filter(o => o.elegido).map(o => o.id); x.etq = ET.etq('.et-previa').mm.join();
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), u = x.enUso || {};
r.ok = u.boton === false && u.dice === true && u.ambar === 0 && x.antes === 'colgar' && x.boton === 'Usar este diseño' && x.esAmbar === true && x.ambar === 1 && x.dice === false &&
  x.usa === 'adhesiva' && x.sigueBoton === false && x.diceDespues === true && /Adhesiva/.test(x.aviso || '') &&
  x.deshecho === 'colgar' && x.botonDeshecho === true && (x.elegidos || []).join() === 'adhesiva' && x.etq === '50,30';
return r;
''', 'etiqueta-colgar')

# Eliminar un diseño que no está en uso: deja de ofrecerse y su fila sigue guardada con estado «eliminado» (nada se
# borra). Vuelve a «Etiquetas», y el aviso trae «Deshacer»
escena('et-eliminar', r'''
await como('rq'); await ET.ir('etiqueta-calzado');
const x = window.__x = { antes: ET.activos().length };
await ET.clic('#contenido [data-accion="etq-eliminar"]', 650);
x.ruta = C.actual(); x.activos = ET.activos().map(d => d.id); x.fila = (ET.diseno('calzado') || {}).estado; x.total = (ET.estado().disenos || []).length;
x.menu = document.querySelectorAll('#capas [role=menuitem]').length;
x.lista = ET.opciones().map(o => o.id); x.aviso = ET.aviso(); x.usa = ET.estado().usa;
await ET.deshacer();
x.deshecho = ET.activos().map(d => d.id); x.listaDeshecha = ET.opciones().map(o => o.id); x.filaDeshecha = (ET.diseno('calzado') || {}).estado;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.antes === 3 && x.ruta === 'etiquetas' && (x.activos || []).join() === 'colgar,adhesiva' && x.fila === 'eliminado' && x.total === 3 && x.menu === 0 &&
  (x.lista || []).join() === 'colgar,adhesiva' && /Caja de calzado/.test(x.aviso || '') && x.usa === 'colgar' &&
  (x.deshecho || []).join() === 'colgar,adhesiva,calzado' && (x.listaDeshecha || []).join() === 'colgar,adhesiva,calzado' && x.filaDeshecha !== 'eliminado';
return r;
''', 'etiqueta-calzado')

# El que está en uso no se elimina sin elegir otro: al tocar «Eliminar este diseño» pregunta con cuál se imprime
# ahora y no elimina nada hasta que se elige. Al elegir, elimina uno y pasa al otro; «Deshacer» devuelve los dos
escena('et-eliminar-en-uso', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = {};
await ET.clic('#contenido [data-accion="etq-eliminar"]', 500);
x.alTocar = { usa: ET.estado().usa, estado: ET.diseno('colgar').estado || 'activo', ruta: C.actual(), activos: ET.activos().length };
const filas = [...document.querySelectorAll('#capas [role=menuitem]')];
x.ofrece = filas.map(ET.limpio); x.pregunta = ET.limpio(document.querySelector('#capas .menu__titulo'));
const b = filas.find(y => ET.limpio(y).indexOf('Adhesiva') >= 0);
if (!b) throw new Error('no ofrece elegir otro diseño: ' + x.ofrece.join(', '));
b.click(); await ET.pausa(650);
x.despues = { usa: ET.estado().usa, estado: ET.diseno('colgar').estado, ruta: C.actual(), aviso: ET.aviso(), elegidos: ET.opciones().filter(o => o.elegido).map(o => o.id) };
await ET.deshacer();
x.deshecho = { usa: ET.estado().usa, estado: ET.diseno('colgar').estado || 'activo', lista: ET.opciones().length };
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), a = x.alTocar || {}, d = x.despues || {}, h = x.deshecho || {};
r.ok = a.usa === 'colgar' && a.estado === 'activo' && a.ruta === 'etiqueta-colgar' && a.activos === 3 &&
  (x.ofrece || []).length === 2 && x.ofrece.some(t => /Adhesiva/.test(t)) && x.ofrece.some(t => /Caja de calzado/.test(t)) && !x.ofrece.some(t => /Para colgar/.test(t)) && !!x.pregunta &&
  d.usa === 'adhesiva' && d.estado === 'eliminado' && d.ruta === 'etiquetas' && /Para colgar/.test(d.aviso || '') && /Adhesiva/.test(d.aviso || '') && (d.elegidos || []).join() === 'adhesiva' &&
  h.usa === 'colgar' && h.estado === 'activo' && h.lista === 3;
return r;
''', 'etiqueta-colgar')

# El último no se elimina: siempre queda al menos un diseño. Su pantalla no ofrece eliminarlo y dice por qué; y si
# alguien llama la acción, tampoco lo elimina
escena('et-eliminar-ultimo', r'''
await como('rq');
ET.estado().disenos.forEach(d => { if (d.id !== 'colgar') d.estado = 'eliminado'; });
C.guardar(); await ET.ir('etiqueta-colgar');
const x = window.__x = { boton: !!document.querySelector('#contenido [data-accion="etq-eliminar"]:not([disabled])'), nota: ET.limpio(document.querySelector('#etq-eliminar-nota')) };
try { C.acciones['etq-eliminar'](document.querySelector('[data-accion="etq-eliminar"]') || document.querySelector('#contenido h1')); } catch (err) { x.error = String(err); }
await ET.pausa(450);
x.sigue = ET.activos().map(d => d.id); x.usa = ET.estado().usa; x.menu = document.querySelectorAll('#capas [role=menuitem]').length; x.ruta = C.actual();
await ET.ir('etiquetas');
x.lista = ET.opciones().map(o => o.id);
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.boton === false && !!x.nota && !x.error && (x.sigue || []).join() === 'colgar' && x.usa === 'colgar' && x.menu === 0 && x.ruta === 'etiqueta-colgar' &&
  (x.lista || []).join() === 'colgar';
return r;
''', 'inicio')

# Un diseño eliminado ya no abre su pantalla
escena('et-eliminado-no-existe', r'''
await como('rq');
ET.diseno('calzado').estado = 'eliminado'; C.guardar();
await ET.ir('etiqueta-calzado');
''', r'''
const r = { ruta: C.actual(), editor: !!document.querySelector('#etq-campos, #etq-vista'), noExiste: /No encontramos esa página/.test(document.getElementById('contenido').textContent) };
r.ok = r.ruta === 'etiqueta-calzado' && !r.editor && r.noExiste;
return r;
''', 'inicio')

# «Volver a como viene de fábrica», en los diseños de fábrica: quieto si nada cambió; después de cambiar, devuelve el
# nombre, el tamaño, lo que lleva, las letras y la alineación, y se deshace. Un diseño creado por la tienda no lo trae
escena('et-fabrica', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const bf = () => document.querySelector('#contenido [data-accion="etq-fabrica"]');
const x = window.__x = { hay: !!bf(), quieto: bf() ? bf().disabled : null };
await ET.prender('precio', false); await ET.tam('mediana'); await ET.alinea('centro'); await ET.letra('nombre', 'chica'); await ET.poner('#etq-nombre', 'Mi colgante');
ET.mover('barras', -1).click(); await ET.pausa(380);
x.cambiado = bf() ? bf().disabled : null;
await ET.clic('#contenido [data-accion="etq-fabrica"]', 550);
const d = ET.diseno('colgar');
x.vuelve = { nombre: d.nombre, medida: ET.medida('colgar'), alinea: d.alinea, lleva: ET.lleva('colgar'), letra: ET.campo('colgar', 'nombre').letra,
  etq: ET.etq('#etq-vista'), quieto: bf() ? bf().disabled : null, aviso: ET.aviso(), h1: ET.h1(), campo: ET.el('#etq-nombre').value, elegido: ET.tamElegido() };
await ET.deshacer();
x.deshecho = { nombre: ET.diseno('colgar').nombre, tam: ET.diseno('colgar').tam, lleva: ET.lleva('colgar'), alinea: ET.diseno('colgar').alinea };
await ET.ir('etiquetas'); await ET.clic('#contenido [data-accion="etq-crear"]', 650);
x.enNuevo = { ruta: C.actual(), hay: !!bf() };
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), v = x.vuelve || {}, h = x.deshecho || {};
const letra = ((MAQUETA.camposEtiqueta || []).find(c => c.id === 'nombre') || {}).letra;
r.ok = x.hay === true && x.quieto === true && x.cambiado === false &&
  v.nombre === 'Para colgar' && JSON.stringify(v.medida) === JSON.stringify({ tam: 'chica', ancho: 30, alto: 20 }) && v.alinea === 'izquierda' && (v.lleva || []).join() === '%(fab)s' &&
  !!letra && v.letra === letra && !!v.etq && v.etq.mm.join() === '30,20' && v.etq.campos.join() === '%(fab)s' && v.quieto === true && !!v.aviso && v.h1 === 'Para colgar' &&
  v.campo === 'Para colgar' && v.elegido === 'chica' &&
  h.nombre === 'Mi colgante' && h.tam === 'mediana' && (h.lleva || []).join() === 'nombre,barras,variante' && h.alinea === 'centro' &&
  /^etiqueta-/.test(x.enNuevo.ruta) && x.enNuevo.hay === false;
return r;
''' % {'fab': DE_FABRICA}, 'etiqueta-colgar')

# Los diseños tienen un tope, que es un dato: al llegar, «Crear un diseño» ya no se ofrece y la pantalla dice por qué
escena('et-tope', r'''
await como('rq'); await ET.ir('etiquetas');
const L = MAQUETA.limitesEtiqueta || {}, x = window.__x = { tope: L.disenos, creados: 0 };
for (let i = 0; i < 40 && document.querySelector('#contenido [data-accion="etq-crear"]'); i++) {
  await ET.clic('#contenido [data-accion="etq-crear"]', 450); x.creados++; await ET.ir('etiquetas', 400);
}
x.activos = ET.activos().length; x.boton = !!document.querySelector('#contenido [data-accion="etq-crear"]'); x.nota = ET.limpio(document.querySelector('#et-tope'));
x.nombres = ET.activos().map(d => d.nombre); x.lista = ET.opciones().length;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.tope > 3 && x.creados === x.tope - 3 && x.activos === x.tope && x.boton === false && (x.nota || '').indexOf(String(x.tope)) >= 0 &&
  new Set(x.nombres).size === x.nombres.length && x.lista === x.tope;
return r;
''')

# ---------- Imprimir ----------
# El aviso de imprimir nombra el diseño y su tamaño. La vista previa usa la primera prenda de la lista, como antes,
# y sigue bien después de cambiar una cantidad
escena('et-imprimir', r'''
await como('rq'); C.etiquetasDe({ producto: 'zapatilla-urbana', conStock: true }); await ET.pausa(650);
const x = window.__x = { items: document.querySelectorAll('.et-item').length, etq: ET.etq('.et-previa') };
const celda = ET.el('.et-item .celda-input');
celda.focus(); celda.value = '3'; celda.dispatchEvent(new Event('input', { bubbles: true })); await ET.pausa(350);
x.trasCantidad = ET.etq('.et-previa');
x.boton = ET.limpio(document.querySelector('#contenido .enc [data-accion="et-imprimir"]'));
await ET.clic('#contenido .enc [data-accion="et-imprimir"]', 450);
x.aviso1 = ET.aviso();
await ET.elegir('adhesiva');
await ET.clic('#contenido .enc [data-accion="et-imprimir"]', 450);
x.aviso2 = ET.aviso();
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), q = x.etq || {}, t = x.trasCantidad || {};
r.ok = x.items === 1 && (q.textos || {}).nombre === 'Zapatilla urbana' && (q.campos || []).join() === '%(fab)s' &&
  (t.campos || []).join() === '%(fab)s' && (t.mm || []).join() === '30,20' && t.dentro === true && t.proporcion === true &&
  /^Imprimir \d+ etiquetas$/.test(x.boton || '') &&
  /Para colgar/.test(x.aviso1 || '') && /30 × 20 mm/.test(x.aviso1) && /\d+ etiquetas/.test(x.aviso1) &&
  /Adhesiva/.test(x.aviso2 || '') && /50 × 30 mm/.test(x.aviso2);
return r;
''' % {'fab': DE_FABRICA})

# Lo que se ve es lo que se imprime: la vista previa del diseño y la de «Etiquetas» dibujan la misma etiqueta
escena('et-misma-etiqueta', r'''
await como('rq'); await ET.ir('etiqueta-adhesiva');
await ET.prender('tienda', true); await ET.prender('texto', true); await ET.poner('#etq-texto', 'Hecho en el Perú'); await ET.alinea('centro');
ET.mover('precio', -1).click(); await ET.pausa(380);
const x = window.__x = { diseno: ET.etq('#etq-vista') };
await ET.clic('#contenido [data-accion="etq-usar"]', 550); await ET.ir('etiquetas');
x.etiquetas = ET.etq('.et-previa');
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = !!x.diseno && !!x.etiquetas && ET.igual(x.diseno, x.etiquetas) && x.diseno.campos.join() === 'tienda,nombre,precio,variante,barras,texto' && x.diseno.alinea === 'center' &&
  x.diseno.textos.texto === 'Hecho en el Perú';
return r;
''', 'etiqueta-adhesiva')

# ---------- Se guarda solo ----------
# Cada cambio se guarda al momento: al volver a entrar, el diseño y su vista previa siguen como quedaron
escena('et-guarda', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
await ET.prender('precio', false); await ET.prender('texto', true); await ET.poner('#etq-texto', 'Hecho en el Perú');
await ET.tam('otro'); await ET.poner('#etq-ancho', '45'); await ET.poner('#etq-alto', '28');
await ET.letra('nombre', 'grande'); await ET.negrita('variante'); await ET.alinea('centro'); await ET.poner('#etq-nombre', 'Colgante de cartón');
ET.mover('variante', -1).click(); await ET.pausa(380);
sessionStorage.setItem('et-guarda', JSON.stringify(ET.etq('#etq-vista')));
await ET.pausa(500); setTimeout(() => location.reload(), 30);
''', r'''
const antes = JSON.parse(sessionStorage.getItem('et-guarda') || 'null'), d = ET.diseno('colgar') || {}, q = ET.etq('#etq-vista');
const r = { ruta: C.actual(), nombre: d.nombre, medida: ET.medida('colgar'), lleva: ET.lleva('colgar'), texto: d.texto, alinea: d.alinea,
  letra: (ET.campo('colgar', 'nombre') || {}).letra, negrita: (ET.campo('colgar', 'variante') || {}).negrita, antes: antes, despues: q, h1: ET.h1(),
  campos: { nombre: ET.el('#etq-nombre').value, ancho: ET.el('#etq-ancho').value, alto: ET.el('#etq-alto').value, texto: ET.el('#etq-texto').value,
    precio: ET.interruptor('precio').checked, letra: ET.letraElegida('nombre'), alinea: ET.alineaElegida(), tam: ET.tamElegido() } };
r.ok = r.ruta === 'etiqueta-colgar' && r.nombre === 'Colgante de cartón' && r.h1 === 'Colgante de cartón' && JSON.stringify(r.medida) === JSON.stringify({ tam: 'otro', ancho: 45, alto: 28 }) &&
  r.lleva.join() === 'variante,nombre,barras,texto' && r.texto === 'Hecho en el Perú' && r.alinea === 'centro' && r.letra === 'grande' && r.negrita === true &&
  !!antes && ET.igual(antes, q) && q.mm.join() === '45,28' && q.campos.join() === 'variante,nombre,barras,texto' &&
  JSON.stringify(r.campos) === JSON.stringify({ nombre: 'Colgante de cartón', ancho: '45', alto: '28', texto: 'Hecho en el Perú', precio: false, letra: 'grande', alinea: 'centro', tam: 'otro' });
return r;
''', 'etiqueta-colgar', recarga=True)

# Una tienda con datos guardados de antes (un tamaño y tres casillas) conserva lo que eligió: su diseño en uso es el
# de ese tamaño, con lo que tenía marcado. Los otros diseños quedan como vienen de fábrica
escena('et-datos-de-antes', r'''
await como('rq');
C.E.tienda.etiquetas = { tam: 'mediana', lleva: { precio: false, variante: true, codigo: false }, items: [{ p: 'jean-slim', cant: { '28|azul': 2 } }] };
C.guardar(); await ET.pausa(500); setTimeout(() => location.reload(), 30);
''', r'''
const s = ET.estado(), d = s.usa ? ET.diseno(s.usa) : null, q = ET.etq('.et-previa');
const r = { usa: s.usa, medida: d && ET.medida(d.id), lleva: d && ET.lleva(d.id), otros: ET.activos().filter(y => y.id !== s.usa).map(y => y.id + ': ' + ET.lleva(y.id).join()),
  etq: q, lista: ET.opciones(), items: (s.items || []).length };
r.ok = s.usa === 'adhesiva' && JSON.stringify(r.medida) === JSON.stringify({ tam: 'mediana', ancho: 50, alto: 30 }) && r.lleva.join() === 'nombre,variante' &&
  r.otros.join(' | ') === 'colgar: %(fab)s | calzado: %(fab)s' && !!q && q.mm.join() === '50,30' && q.campos.join() === 'nombre,variante' &&
  q.textos.nombre === 'Jean slim de mujer' && r.lista.length === 3 && r.lista.filter(o => o.elegido).map(o => o.id).join() === 'adhesiva' && r.items === 1;
return r;
''' % {'fab': DE_FABRICA}, 'etiquetas', recarga=True)

# Otra tienda de antes, con el tamaño de calzado y todo marcado: imprime con «Caja de calzado», como viene de fábrica
escena('et-datos-de-antes-calzado', r'''
await como('rq');
C.E.tienda.etiquetas = { tam: 'calzado', lleva: { precio: true, variante: true, codigo: true }, items: [] };
C.guardar(); await ET.pausa(500); setTimeout(() => location.reload(), 30);
''', r'''
const s = ET.estado(), d = s.usa ? ET.diseno(s.usa) : null, q = ET.etq('.et-previa');
const r = { usa: s.usa, medida: d && ET.medida(d.id), lleva: d && ET.lleva(d.id), etq: q, activos: ET.activos().length };
r.ok = s.usa === 'calzado' && JSON.stringify(r.medida) === JSON.stringify({ tam: 'calzado', ancho: 60, alto: 40 }) && r.lleva.join() === '%(fab)s' &&
  !!q && q.mm.join() === '60,40' && q.campos.join() === '%(fab)s' && r.activos === 3;
return r;
''' % {'fab': DE_FABRICA}, 'etiquetas', recarga=True)

# ---------- Quién ----------
# Quien no tiene el permiso de crear modelos y precios (la vendedora) elige con cuál imprime e imprime, como hoy. No
# se le ofrece «Cambiar este diseño» ni «Crear un diseño» (EX-22), la pantalla del diseño no se le abre, cada acción
# que cambia un diseño pide el permiso, y si alguien las llama igual, no cambian nada
ACCIONES = ['etq-crear', 'etq-usar', 'etq-eliminar', 'etq-fabrica', 'etq-campo', 'etq-mover', 'etq-letra', 'etq-negrita', 'etq-tam', 'etq-alinea',
            'etq-nombre', 'etq-medida', 'etq-texto']
escena('et-sin-permiso', r'''
await como('lc'); await ET.ir('etiquetas');
const x = window.__x = { ruta: C.actual(), h1: ET.h1(), lista: ET.opciones().map(o => o.id), cambiar: !!document.querySelector('#contenido a[href^="#etiqueta-"]'),
  crear: !!document.querySelector('[data-accion="etq-crear"]'), etq: (ET.etq('.et-previa') || {}).campos };
await ET.elegir('adhesiva'); x.elige = ET.estado().usa;
C.etiquetasDe({ producto: 'polo-basico', conStock: true }); await ET.pausa(650);
await ET.clic('#contenido .enc [data-accion="et-imprimir"]', 450); x.imprime = ET.aviso();
await ET.ir('etiqueta-adhesiva');
x.pantalla = { vacio: ET.limpio(document.querySelector('#contenido .vacio h2')), editor: !!document.querySelector('#etq-campos, #etq-vista, #etq-nombre'),
  marcada: ET.marcada(), volver: (document.querySelector('.enc__volver') || {}).hash || null };
const acciones = %(acciones)s, antes = JSON.stringify(ET.estado().disenos);
x.pide = {}; acciones.forEach(a => { x.pide[a] = C.puedeAccion(a); });
x.existen = acciones.filter(a => typeof C.acciones[a] === 'function').length;
const falso = { dataset: { id: 'precio', d: '1', letra: 'grande' }, checked: false, value: 'Otra cosa', id: 'etq-ancho', getAttribute: () => null, closest: () => null };
['etq-campo', 'etq-nombre', 'etq-medida', 'etq-texto', 'etq-eliminar', 'etq-crear', 'etq-usar'].forEach(a => { try { C.acciones[a](falso); } catch (err) { /* se niega */ } });
await ET.pausa(400);
x.igual = JSON.stringify(ET.estado().disenos) === antes; x.activos = ET.activos().length; x.usa = ET.estado().usa; x.rutaFinal = C.actual();
''' % {'acciones': json.dumps(ACCIONES)}, r'''
const x = window.__x || {}, r = Object.assign({}, x), p = x.pantalla || {};
r.ok = x.ruta === 'etiquetas' && x.h1 === 'Etiquetas' && (x.lista || []).join() === 'colgar,adhesiva,calzado' && x.cambiar === false && x.crear === false &&
  (x.etq || []).join() === '%(fab)s' && x.elige === 'adhesiva' && /Adhesiva/.test(x.imprime || '') &&
  p.vacio === 'Esto no está en su rol' && p.editor === false && p.marcada === 'etiquetas' && p.volver === '#etiquetas' &&
  x.existen === %(n)d && Object.keys(x.pide || {}).length === %(n)d && Object.keys(x.pide).every(a => x.pide[a] === false) &&
  x.igual === true && x.activos === 3 && x.usa === 'adhesiva' && x.rutaFinal === 'etiqueta-adhesiva';
return r;
''' % {'fab': DE_FABRICA, 'n': len(ACCIONES)})

# El encargado sí tiene el permiso: ve «Cambiar este diseño» y «Crear un diseño», y la pantalla del diseño se le abre
escena('et-con-permiso', r'''
await como('dr'); await ET.ir('etiquetas');
const x = window.__x = { cambiar: (document.querySelector('#contenido a[href^="#etiqueta-"]') || {}).hash || null, crear: !!document.querySelector('#contenido [data-accion="etq-crear"]') };
await ET.clic('#contenido a[href^="#etiqueta-"]', 600);
x.ruta = C.actual(); x.editor = !!document.querySelector('#etq-campos') && !!document.querySelector('#etq-vista .etq'); x.h1 = ET.h1();
await ET.prender('precio', false); x.cambia = (ET.campo('colgar', 'precio') || {}).on;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x);
r.ok = x.cambiar === '#etiqueta-colgar' && x.crear === true && x.ruta === 'etiqueta-colgar' && x.editor === true && x.h1 === 'Para colgar' && x.cambia === false;
return r;
''')

# ---------- Un lugar, un camino y un nombre (EX-22) ----------
# La pantalla del diseño es hija de «Etiquetas»: el menú sigue marcando «Etiquetas», tiene cómo volver, no tiene fila
# propia en el menú ni tarjeta en Ajustes, y trae su «Cómo se usa». Un diseño que no existe no abre nada
escena('et-camino', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const v = document.querySelector('#contenido .enc__volver');
const x = window.__x = { marcada: ET.marcada(), grupo: ET.limpio(document.querySelector('.nav-grupo.dentro')), volver: v ? v.hash : null, volverTexto: ET.limpio(v), h1: ET.h1(),
  titulo: document.title, ayuda: !!document.querySelector('#contenido [data-accion="ayuda-pantalla"]'), ayudaDe: !!(C.ayudaDe && C.ayudaDe('etiqueta-colgar')),
  ayudaPropia: !!(MAQUETA.ayudaPantallas || {})['etiqueta-'], filas: C.filasMenu().filter(f => /^etiqueta-/.test(f.h)).length, propuesta: ET.propuesta(), ambar: ET.ambar(),
  punto: ET.puntoMedio(),
  // Es de lo mismo que «Etiquetas»: su mismo módulo y, si un día la trae un plan, su misma función del plan
  modulo: (C.moduloDeRuta('etiqueta-colgar') || {}).id || null, moduloMadre: (C.moduloDeRuta('etiquetas') || {}).id || null,
  funcion: (C.funcionDeRuta('etiqueta-colgar') || {}).id || null, funcionMadre: (C.funcionDeRuta('etiquetas') || {}).id || null };
await ET.ir('ajustes'); x.enAjustes = document.querySelectorAll('#contenido a[href^="#etiqueta"]').length;
await ET.ir('etiqueta-no-hay'); x.noHay = /No encontramos esa página/.test(document.getElementById('contenido').textContent);
// Con el módulo apagado, la pantalla del diseño tampoco se abre: es parte de «Etiquetas»
C.E.modulosApagados = Object.assign({}, C.E.modulosApagados, { etiquetas: true }); C.guardar();
await ET.ir('etiqueta-colgar'); x.apagado = { editor: !!document.querySelector('#etq-campos'), modulo: !!C.moduloApagado('etiqueta-colgar') };
delete C.E.modulosApagados.etiquetas; C.guardar(); await ET.ir('etiquetas');
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), a = x.apagado || {};
r.ok = x.marcada === 'etiquetas' && x.grupo === 'Productos' && x.volver === '#etiquetas' && x.volverTexto === 'Etiquetas' && x.h1 === 'Para colgar' && /Para colgar/.test(x.titulo || '') &&
  x.ayuda === true && x.ayudaDe === true && x.ayudaPropia === true && x.filas === 0 && x.propuesta === true && x.ambar <= 1 && x.punto === false &&
  x.modulo === 'etiquetas' && x.moduloMadre === 'etiquetas' && x.funcion === x.funcionMadre &&
  x.enAjustes === 0 && x.noHay === true && a.editor === false && a.modulo === true;
return r;
''', 'etiqueta-colgar')

# El buscador la encuentra por otras palabras («diseño de etiqueta», «tamaño de etiqueta») y muestra el nombre de su
# fila, «Etiquetas», que es adonde lleva
escena('et-buscador', r'''
await como('rq');
const x = window.__x = {};
for (const q of ['diseño de etiqueta', 'tamaño de etiqueta', 'etiquetas']) {
  await ET.ir('inicio'); C.paleta(); await ET.pausa(300);
  const i = ET.el('#paleta-q'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); await ET.pausa(300);
  let g = ''; const ir = [];
  [...document.querySelectorAll('.paleta__lista > *')].forEach(el => { if (el.classList.contains('paleta__grupo')) g = ET.limpio(el); else if (g === 'Ir a') ir.push(el); });
  const nombres = ir.map(b => ET.limpio(b.querySelector('span')));
  const b = ir.find(y => ET.limpio(y.querySelector('span')) === 'Etiquetas');
  if (b) { b.click(); await ET.pausa(500); }
  x[q] = { nombres: nombres, abre: b ? C.actual() : null };
  C.cerrarTodo();
}
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), qs = ['diseño de etiqueta', 'tamaño de etiqueta', 'etiquetas'];
r.ok = qs.every(q => x[q] && x[q].nombres.join() === 'Etiquetas' && x[q].abre === 'etiquetas');
return r;
''', 'inicio')

# ---------- En el celular y con un tamaño grande ----------
# En el celular (390 de ancho), en «Etiquetas»: nada se sale, y la vista previa de cada diseño conserva su proporción
# y entra entera. Con el tamaño más grande que se permite se achica entera: no se corta ni se deforma
escena('et-cel-etiquetas', r'''
await como('rq'); await ET.ir('etiquetas');
const x = window.__x = { barra: ET.barra(), porDiseno: {} };
for (const id of ['colgar', 'adhesiva', 'calzado']) {
  await ET.elegir(id); ET.ver('.et-previa'); await ET.pausa(250);
  x.porDiseno[id] = ET.etq('.et-previa');
}
const L = MAQUETA.limitesEtiqueta, d = ET.diseno('calzado');
d.tam = 'otro'; d.ancho = L.anchoMax; d.alto = L.altoMax; C.guardar(); C.resolver(); await ET.pausa(550);
ET.ver('.et-previa'); await ET.pausa(250);
x.maximo = ET.etq('.et-previa'); x.limites = [L.anchoMax, L.altoMax]; x.ancho = document.documentElement.clientWidth; x.desborde = ET.desborde();
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), mal = [];
Object.keys(x.porDiseno || {}).forEach(id => { const q = x.porDiseno[id]; if (!q || !q.proporcion || !q.dentro || q.px[0] > x.ancho) mal.push(id + ': ' + JSON.stringify(q)); });
const m = x.maximo;
if (!m || !m.proporcion || !m.dentro || m.mm.join() !== (x.limites || []).join() || !(m.escala < 5) || m.px[0] > x.ancho) mal.push('el más grande: ' + JSON.stringify(m));
r.mal = mal; r.ok = (x.barra || []).join() === 'Productos' && Object.keys(x.porDiseno || {}).length === 3 && !mal.length && x.desborde <= 1;
return r;
''', w=390, h=844)

# En el celular, en el diseño: las opciones y la vista previa se ven a la vez (el cambio se ve al instante), nada se
# sale, los botones de subir y bajar miden lo que pide un dedo (24 por 24 o más, EX-18) y funcionan, y la vista
# previa del tamaño más grande se achica entera
escena('et-cel-diseno', r'''
await como('rq'); await ET.ir('etiqueta-calzado');
const x = window.__x = { barra: ET.barra(), vista: ET.visible('#etq-vista .etq'), opciones: ET.visible('#etq-campos'), etq: ET.etq('#etq-vista'), desborde: ET.desborde() };
const m = ET.mover('precio', -1).getBoundingClientRect(); x.mover = [Math.round(m.width), Math.round(m.height)];
const i = ET.interruptor('precio').closest('label').getBoundingClientRect(); x.interruptor = [Math.round(i.width), Math.round(i.height)];
ET.mover('precio', -1).click(); await ET.pausa(400); x.orden = ET.etq('#etq-vista').campos;
// Con las opciones de abajo a la vista, la etiqueta sigue en pantalla
ET.ver('#contenido [data-accion="etq-alinea"]'); await ET.pausa(300);
const r0 = ET.el('#etq-vista .etq').getBoundingClientRect(), c0 = document.getElementById('contenido').getBoundingClientRect();
x.seVe = r0.height > 20 && r0.top >= c0.top - 1 && r0.bottom <= c0.bottom + 1;
document.getElementById('contenido').scrollTop = 0; await ET.pausa(200);
const L = MAQUETA.limitesEtiqueta;
await ET.tam('otro'); await ET.poner('#etq-ancho', String(L.anchoMax)); await ET.poner('#etq-alto', String(L.altoMax));
x.maximo = ET.etq('#etq-vista'); x.limites = [L.anchoMax, L.altoMax]; x.desbordeMaximo = ET.desborde(); x.ancho = document.documentElement.clientWidth;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), q = x.etq || {}, m = x.maximo || {};
r.ok = (x.barra || []).join() === 'Productos' && x.vista === true && x.opciones === true && q.proporcion === true && q.dentro === true && q.px[0] <= x.ancho && x.desborde <= 1 &&
  x.mover[0] >= 24 && x.mover[1] >= 24 && x.interruptor[0] >= 24 && x.interruptor[1] >= 24 && (x.orden || []).join() === 'nombre,precio,variante,barras' && x.seVe === true &&
  m.proporcion === true && m.dentro === true && (m.mm || []).join() === (x.limites || []).join() && m.escala < 5 && x.desbordeMaximo <= 1;
return r;
''', 'etiqueta-calzado', w=390, h=844)

# En la computadora, el tamaño más grande que se permite: en el diseño se ve entero sin bajar, y en «Etiquetas», que
# tiene menos lugar, se achica entero. Nunca cortado ni deformado
escena('et-grande-compu', r'''
await como('rq'); await ET.ir('etiqueta-colgar'); await ET.tam('otro');
const L = MAQUETA.limitesEtiqueta;
await ET.poner('#etq-ancho', String(L.anchoMax)); await ET.poner('#etq-alto', String(L.altoMax));
document.getElementById('contenido').scrollTop = 0; await ET.pausa(250);
const r0 = ET.el('#etq-vista .etq').getBoundingClientRect(), c0 = document.getElementById('contenido').getBoundingClientRect();
const x = window.__x = { etq: ET.etq('#etq-vista'), limites: [L.anchoMax, L.altoMax], entera: r0.top >= c0.top - 1 && r0.bottom <= c0.bottom + 1 };
await ET.ir('etiquetas');
x.enEtiquetas = ET.etq('.et-previa'); x.desborde = ET.desborde();
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), a = x.etq || {}, b = x.enEtiquetas || {};
r.ok = (a.mm || []).join() === (x.limites || []).join() && a.proporcion === true && a.dentro === true && x.entera === true &&
  (b.mm || []).join() === (x.limites || []).join() && b.proporcion === true && b.dentro === true && b.escala < 5 && x.desborde <= 1;
return r;
''', 'etiqueta-colgar')

# ---------- Lo que se mira ----------
# «Etiquetas» con prendas en la lista: con qué etiqueta, la vista previa y los botones
vistas('et-ver-etiquetas', r'''
await como('rq'); C.etiquetasDe({ producto: 'zapatilla-urbana', conStock: true }); await ET.pausa(700);
''', r'''
const r = { h1: ET.h1(), etq: ET.etq('.et-previa'), ambar: ET.ambar(), punto: ET.puntoMedio(), lista: ET.opciones().length, desborde: ET.desborde(), propuesta: ET.propuesta() };
r.ok = r.h1 === 'Etiquetas' && !!r.etq && r.etq.proporcion && r.etq.dentro && r.ambar === 1 && !r.punto && r.lista === 3 && r.desborde <= 1 && r.propuesta;
return r;
''', tomas=3)

# «Etiquetas» en el celular, bajando hasta «Cómo se imprimen»
vistas('et-ver-etiquetas-abajo', r'''
await como('rq'); await ET.ir('etiquetas'); await ET.elegir('adhesiva');
ET.ver('#contenido [data-accion="et-diseno"]', 'arriba'); await ET.pausa(300);
''', r'''
const r = { etq: ET.etq('.et-previa'), lista: ET.opciones().length, desborde: ET.desborde() };
r.ok = !!r.etq && r.etq.proporcion && r.etq.dentro && r.etq.mm.join() === '50,30' && r.lista === 3 && r.desborde <= 1;
return r;
''', cuales=((390, 844, False), (390, 844, True)))

# El diseño de fábrica que está en uso: el nombre, el tamaño, qué lleva y en qué orden, la alineación y la vista previa
vistas('et-ver-diseno', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
''', r'''
const r = { h1: ET.h1(), etq: ET.etq('#etq-vista'), ambar: ET.ambar(), punto: ET.puntoMedio(), desborde: ET.desborde(), propuesta: ET.propuesta(),
  avisos: [ET.visible('#etq-no-entra'), ET.visible('#etq-sin-barras')] };
r.ok = r.h1 === 'Para colgar' && !!r.etq && r.etq.proporcion && r.etq.dentro && r.ambar <= 1 && !r.punto && r.desborde <= 1 && r.propuesta && r.avisos.join() === 'false,false';
return r;
''', 'etiqueta-colgar', tomas=3)

# Un diseño de la tienda que no está en uso, con otro tamaño, texto suyo y los dos avisos a la vista: no entra todo
# y no lleva código de barras. También un ancho que no vale, con lo que dice su campo
vistas('et-ver-diseno-avisos', r'''
await como('rq'); await ET.ir('etiquetas'); await ET.clic('#contenido [data-accion="etq-crear"]', 650);
await ET.poner('#etq-nombre', 'Colgante de temporada');
for (const c of ['tienda', 'categoria', 'codigo', 'texto']) await ET.prender(c, true);
await ET.poner('#etq-texto', 'Cambios hasta 7 días con su boleta');
for (const c of ['tienda', 'nombre']) await ET.letra(c, 'grande');
await ET.prender('barras', false); await ET.alinea('centro');
await ET.tam('otro'); await ET.poner('#etq-ancho', '500');
document.getElementById('contenido').scrollTop = 0; await ET.pausa(300);
''', r'''
const r = { h1: ET.h1(), etq: ET.etq('#etq-vista'), ambar: ET.ambar(), avisos: [ET.visible('#etq-no-entra'), ET.visible('#etq-sin-barras')], error: ET.error('etq-ancho'),
  desborde: ET.desborde(), punto: ET.puntoMedio(), usar: !!document.querySelector('#contenido .btn-principal[data-accion="etq-usar"]') };
r.ok = r.h1 === 'Colgante de temporada' && !!r.etq && r.etq.proporcion && r.etq.dentro && r.ambar === 1 && r.usar && r.avisos.join() === 'true,true' && !!r.error && r.desborde <= 1 && !r.punto;
return r;
''', tomas=3)

# Lo que ve la vendedora, que no tiene el permiso: «Etiquetas» sin los botones del diseño, y la pantalla del diseño cerrada
vistas('et-ver-sin-permiso', r'''
await como('lc'); await ET.ir('etiquetas');
''', r'''
const r = { h1: ET.h1(), lista: ET.opciones().length, cambiar: !!document.querySelector('#contenido a[href^="#etiqueta-"]'), crear: !!document.querySelector('[data-accion="etq-crear"]'), etq: ET.etq('.et-previa') };
r.ok = r.h1 === 'Etiquetas' && r.lista === 3 && !r.cambiar && !r.crear && !!r.etq && r.etq.dentro;
return r;
''', cuales=((1440, 900, False), (390, 844, False)))
vistas('et-ver-sin-permiso-diseno', r'''
await como('lc'); await ET.ir('etiqueta-colgar');
''', r'''
const r = { vacio: ET.limpio(document.querySelector('#contenido .vacio h2')), texto: ET.limpio(document.querySelector('#contenido .vacio p')), editor: !!document.querySelector('#etq-campos') };
r.ok = r.vacio === 'Esto no está en su rol' && !r.editor && r.texto.indexOf(C.permisoDef('productos').t) >= 0;
return r;
''', 'etiqueta-colgar', cuales=((1440, 900, False),))

# La pregunta al eliminar el diseño que está en uso: con cuál se imprime ahora
vistas('et-ver-eliminar-en-uso', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const b = ET.ver('#contenido [data-accion="etq-eliminar"]'); await ET.pausa(250);
b.click(); await ET.pausa(500);
''', r'''
const r = { ofrece: [...document.querySelectorAll('#capas [role=menuitem]')].map(ET.limpio), pregunta: ET.limpio(document.querySelector('#capas .menu__titulo')) };
r.ok = r.ofrece.length === 2 && !!r.pregunta;
return r;
''', 'etiqueta-colgar', cuales=((1440, 900, False), (390, 844, False)))

# ---------- Lo que una revisión aparte encontró (9-dic-2026) ----------
# «Deshacer» devuelve solo lo que su cambio hizo. Con el aviso de un cambio todavía a la vista, la persona va a
# «Etiquetas» y elige otro diseño: deshacer quita la negrita y no le cambia con cuál imprime. El «Deshacer» de un
# cambio que sí movió con cuál se imprime («Usar este diseño») lo sigue devolviendo
escena('et-deshacer-solo-lo-suyo', r'''
await como('rq'); await ET.ir('etiqueta-colgar');
const x = window.__x = { era: ET.campo('colgar', 'nombre').negrita };
await ET.negrita('nombre');
x.cambio = { negrita: ET.campo('colgar', 'nombre').negrita, aviso: ET.aviso() };
await ET.ir('etiquetas', 450);
x.sigue = ET.aviso();
await ET.elegir('adhesiva');
x.elegido = { usa: ET.estado().usa, aviso: ET.aviso() };
await ET.deshacer();
x.deshecho = { usa: ET.estado().usa, negrita: ET.campo('colgar', 'nombre').negrita, marcado: (ET.opciones().find(o => o.elegido) || {}).id, ruta: C.actual() };
await ET.ir('etiqueta-calzado'); await ET.clic('#contenido [data-accion="etq-usar"]', 550);
x.usar = ET.estado().usa;
await ET.deshacer();
x.usarDeshecho = ET.estado().usa;
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), c = x.cambio || {}, g = x.elegido || {}, h = x.deshecho || {};
r.ok = x.era === false && c.negrita === true && !!c.aviso && x.sigue === c.aviso && g.usa === 'adhesiva' && g.aviso === c.aviso &&
  h.usa === 'adhesiva' && h.negrita === false && h.marcado === 'adhesiva' && h.ruta === 'etiquetas' &&
  x.usar === 'calzado' && x.usarDeshecho === 'adhesiva';
return r;
''')

# El texto suyo a medio escribir no queda a medias: si la persona sale de la pantalla sin confirmar el campo (en el
# celular nadie sale del campo antes de tocar atrás), queda guardado limpio, como si lo hubiera confirmado, lo que hay
# en memoria es lo guardado y el aviso ofrece deshacerlo
escena('et-texto-al-salir', r'''
await como('rq'); await ET.ir('etiqueta-calzado');
await ET.prender('texto', true);
const guardado = () => { try { return JSON.parse(localStorage.getItem('coddvisor-erp-maqueta-v' + MAQUETA.version)).tienda.etiquetas.disenos.find(d => d.id === 'calzado').texto; } catch (err) { return 'no se pudo leer: ' + err.message; } };
const c = ET.el('#etq-texto'), x = window.__x = { antes: { memoria: ET.diseno('calzado').texto, guardado: guardado() } };
c.focus(); c.value = '   Cambios   en 7 dias   ';
c.dispatchEvent(new Event('input', { bubbles: true })); await ET.pausa(250);
x.escribe = { foco: document.activeElement === c, etiqueta: (ET.etq('#etq-vista').textos || {}).texto };
await ET.ir('etiquetas', 600);
x.sale = { ruta: C.actual(), memoria: ET.diseno('calzado').texto, guardado: guardado(), aviso: ET.aviso(), lleva: ET.campo('calzado', 'texto').on };
await ET.deshacer(); await ET.pausa(300);
x.deshecho = { memoria: ET.diseno('calzado').texto, guardado: guardado(), lleva: ET.campo('calzado', 'texto').on };
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), a = x.antes || {}, s = x.sale || {}, h = x.deshecho || {};
r.ok = a.memoria === '' && a.guardado === '' && x.escribe.foco === true && x.escribe.etiqueta === 'Cambios en 7 dias' &&
  s.ruta === 'etiquetas' && s.memoria === 'Cambios en 7 dias' && s.guardado === 'Cambios en 7 dias' && /nuevo texto suyo/.test(s.aviso || '') && s.lleva === true &&
  h.memoria === '' && h.guardado === '' && h.lleva === true;
return r;
''')

# «Volver a como viene de fábrica» queda quieto cuando ya no queda nada por volver, también si otro diseño tomó su
# nombre de fábrica: vuelve todo menos el nombre, el botón se apaga y la acción no hace nada ni avisa
escena('et-fabrica-nombre-tomado', r'''
await como('rq'); await ET.ir('etiqueta-colgar'); await ET.poner('#etq-nombre', 'Uno');
await ET.ir('etiqueta-adhesiva'); await ET.poner('#etq-nombre', 'Para colgar');
await ET.ir('etiqueta-colgar');
const bf = () => document.querySelector('#contenido [data-accion="etq-fabrica"]');
const x = window.__x = { nombres: [ET.diseno('colgar').nombre, ET.diseno('adhesiva').nombre], soloNombre: bf() ? bf().disabled : null };
await ET.alinea('centro');
x.cambiado = bf() ? bf().disabled : null;
bf().disabled = false; await ET.clic('#contenido [data-accion="etq-fabrica"]', 550);
x.vuelve = { nombre: ET.diseno('colgar').nombre, alinea: ET.diseno('colgar').alinea, apagado: bf() ? bf().disabled : null, aviso: ET.aviso() };
// Otra vez, aunque el botón esté apagado: la acción no hace nada ni avisa
const t = document.querySelector('.toast'); if (t) t.remove();
C.acciones['etq-fabrica'](bf()); await ET.pausa(400);
x.otraVez = { aviso: ET.aviso(), nombre: ET.diseno('colgar').nombre, alinea: ET.diseno('colgar').alinea };
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), v = x.vuelve || {}, o = x.otraVez || {};
r.ok = (x.nombres || []).join() === 'Uno,Para colgar' && x.soloNombre === true && x.cambiado === false &&
  v.nombre === 'Uno' && v.alinea === 'izquierda' && v.apagado === true && !!v.aviso &&
  o.aviso === '' && o.nombre === 'Uno' && o.alinea === 'izquierda';
return r;
''', 'etiqueta-colgar')

# Dos diseños no se ven con el mismo nombre: lo que no se ve y llega al pegar un texto (los espacios de ancho cero y
# sus parientes) se quita al guardar el nombre, y un nombre que solo se distingue por eso se rechaza como repetido
escena('et-nombre-invisible', r'''
await como('rq'); await ET.ir('etiqueta-colgar'); await ET.poner('#etq-nombre', 'Uno');
await ET.ir('etiqueta-adhesiva');
const x = window.__x = { repetidos: [] };
for (const c of ['\u200b', '\u200c', '\u200d', '\u2060', '\ufeff']) {
  await ET.poner('#etq-nombre', 'Uno' + c);
  const a = { con: 'U+' + c.charCodeAt(0).toString(16), error: ET.error('etq-nombre'), nombre: ET.diseno('adhesiva').nombre };
  await ET.poner('#etq-nombre', 'U' + c + 'no');
  a.enMedio = { error: ET.error('etq-nombre'), nombre: ET.diseno('adhesiva').nombre };
  x.repetidos.push(a);
}
await ET.poner('#etq-nombre', '\u200bDos\u200d \u2060 tallas\ufeff');
const n = ET.diseno('adhesiva').nombre;
x.limpio = { error: ET.error('etq-nombre'), nombre: n, largo: n.length, campo: ET.el('#etq-nombre').value, h1: ET.h1() };
''', r'''
const x = window.__x || {}, r = Object.assign({}, x), l = x.limpio || {};
r.ok = (x.repetidos || []).length === 5 && x.repetidos.every(a => !!a.error && a.nombre === 'Adhesiva' && !!a.enMedio.error && a.enMedio.nombre === 'Adhesiva') &&
  l.error === '' && l.nombre === 'Dos tallas' && l.largo === 10 && l.campo === 'Dos tallas' && l.h1 === 'Dos tallas';
return r;
''', 'etiqueta-adhesiva')

json.dump(esc, open(os.path.join(AQUI, 'escenas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', len(esc))
