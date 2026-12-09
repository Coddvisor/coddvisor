/* Coddvisor ERP, maqueta: productos.
   El catálogo, la ficha (stock por talla y color en cada sede, precios,
   movimientos y datos), crear un producto con sus tallas y colores, los
   atributos y la carga desde una hoja de cálculo.
   Ola 3 (tienda.js): la ficha dice el precio por mayor y lo deja cambiar en
   Precios, junto con las promociones que tocan al producto; el stock avisa
   cuántas prendas están separadas, y las etiquetas se imprimen en su pantalla.
   Huecos de las olas 0 y 1 (7-dic-2026):
   - RF-CAT-05: el código de barras de fábrica de cada talla y color, en la ficha
     y en la hoja de carga; avisa si otra prenda ya lo tiene, y el catálogo busca por él.
   - RF-CAT-01: agregar talla o color a un producto que ya tiene stock, repartiendo
     lo que hay por sede (pantalla «nivel-<id>»).
   - RF-CAT-08 y RF-NEG-05: el ajuste de stock queda propuesto y lo aprueba o lo
     rechaza otra persona (pantalla «stock-ajustes»).
   - RF-CAT-09: el costo se corrige con motivo y deja su historia.
   - RF-CAT-03: «costo por completar» y la misma hoja subida dos veces.
   Lo que el plan no trae no aparece (8-dic-2026): sin las promociones no sale el
   precio por mayor; sin «Cambiar precios en lote», ni el enlace ni las casillas
   del catálogo; y los enlaces a pantallas que el plan no trae no salen. Los
   datos se siguen viendo. Los planes se comparan solo en Ajustes, «Su plan». */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;

  /* ======================== Lo que puede variar ======================== */
  Object.assign(D, {
    // RF-CAT-08: por qué se ajusta el stock. El motivo queda escrito en el movimiento.
    // «Uso de la tienda» es la propuesta de consumo interno (D.gruposAjuste, más abajo)
    motivosAjuste: ['Conteo', 'Prenda dañada', 'Se perdió', 'Uso de la tienda', 'Regalo o muestra', 'Otro'],
    // RF-CAT-08 y RF-NEG-05: por qué se rechaza un ajuste que alguien propuso
    motivosRechazoAjuste: ['La prenda apareció', 'Hay que contar de nuevo', 'Era otra talla o color', 'Otro motivo'],
    // RF-CAT-09: por qué se corrige el costo de una prenda
    motivosCosto: ['El proveedor cambió el precio', 'Se anotó mal en la compra', 'Se sumó el flete u otro gasto', 'Otro motivo'],
    // RF-CAT-03 y RF-CAT-09: el motivo que queda anotado al completar un costo que faltaba
    motivoCostoFaltaba: 'Faltaba el costo',
    // RF-CAT-05: cuántas cifras puede tener el código de barras que una prenda trae de fábrica
    largosBarras: [8, 12, 13, 14],
    // Con qué empieza el código que «lee» la cámara de la maqueta (los de fábrica del Perú empiezan así)
    barrasLeidasEmpiezan: '775',
    // Códigos de fábrica de ejemplo: las zapatillas ya los traen en su caja
    barrasFabricaEjemplo: {
      'zapatilla-urbana': { '37|blanco': '7750001337010', '38|blanco': '7750001338017', '39|blanco': '7750001339014', '40|blanco': '7750001340010',
        '41|blanco': '7750001341017', '42|blanco': '7750001342014', '43|blanco': '7750001343011', '40|negro': '7750001340027', '41|negro': '7750001341024' }
    },
    // Ajustes de stock de ejemplo: dos por aprobar y dos ya resueltos. «cant» es lo que sobra o falta.
    ajustesPropuestosEjemplo: [
      { p: 'polo-basico', v: 'M|negro', sede: 'gam', cant: -1, motivo: 'Prenda dañada', nota: 'Llegó con una mancha en la manga', quien: 'lc', cuando: [-1, '18:40'] },
      { p: 'jean-slim', v: '30|azul', sede: 'gam', cant: -1, motivo: 'Se perdió', nota: '', quien: 'dr', cuando: [0, '09:10'] },
      { p: 'gorra-bordada', v: 'negro', sede: 'oli', cant: -2, motivo: 'Conteo', nota: '', quien: 'lc', cuando: [-3, '19:30'],
        resolvio: { situacion: 'rechazado', quien: 'rq', cuando: [-2, '10:15'], motivo: 'Hay que contar de nuevo' } },
      { p: 'polera-capucha', v: 'M|gris', sede: 'gam', cant: -1, motivo: 'Regalo o muestra', nota: 'Para una clienta que compra seguido', quien: 'lc', cuando: [-6, '17:05'],
        resolvio: { situacion: 'aprobado', quien: 'dr', cuando: [-6, '18:20'] } }
    ],
    // Una corrección de costo de ejemplo, para que la historia de la ficha tenga qué mostrar
    costosEjemplo: [{ p: 'polo-basico', antes: 11.8, despues: 12.5, motivo: 'El proveedor cambió el precio', nota: '', quien: 'rq', cuando: [-20, '11:30'] }]
  });

  /* ---------- Propuesta: no está en las olas 0 a 4 ----------
     Lo que se tomó de la referencia para el catálogo (7-dic-2026): cambiar precios en lote, más de un
     código de fábrica por prenda, unir productos repetidos, «Sin foto», merma y consumo interno,
     «Movimientos de stock» y el precio mínimo de cada producto. Todo lo que puede variar es un dato. */
  Object.assign(D, {
    // Merma y consumo interno: los motivos de ajuste que sacan prendas sin venderlas. Cada grupo va a su
    // cuenta en los asientos del contador. Propuesta: la cuenta, y si el consumo lleva IGV, los confirma un contador
    gruposAjuste: [
      { id: 'merma', t: 'Merma', nota: 'Merma: la prenda se dañó o se perdió. Sale del stock a su costo y su contador la anota aparte.', motivos: ['Prenda dañada', 'Se perdió'], cuenta: 'merma' },
      { id: 'consumo', t: 'Consumo interno', nota: 'Consumo interno: la tienda la usa o la regala. Sale del stock a su costo y su contador la anota aparte.', motivos: ['Uso de la tienda', 'Regalo o muestra'], cuenta: 'consumo' }
    ],
    // Los tipos de «Movimientos de stock». «empieza»: cómo empieza el texto del movimiento que deja otro módulo
    tiposMovimiento: [
      { id: 'venta', t: 'Venta', ic: 'receipt' },
      { id: 'devolucion', t: 'Devolución', ic: 'undo' },
      { id: 'compra', t: 'Compra', ic: 'shopping-bag', empieza: ['Entrega del '] },
      { id: 'traslado', t: 'Traslado', ic: 'truck', empieza: ['Traslado ', 'Diferencia del traslado', 'Pasó a ', 'Llegó de '] },
      { id: 'conteo', t: 'Conteo', ic: 'calculator', empieza: ['Conteo', 'Ajuste: conteo'] },
      { id: 'merma', t: 'Merma', ic: 'alert' },
      { id: 'consumo', t: 'Consumo interno', ic: 'store' },
      { id: 'consignacion', t: 'Consignación', ic: 'handshake', empieza: ['Dejó en consignación', 'Recibió en consignación', 'Devolvió a ', 'Recogió de '] },
      { id: 'carga', t: 'Stock inicial', ic: 'upload', empieza: ['Stock inicial', 'Carga desde hoja'] },
      { id: 'union', t: 'Unión de productos', ic: 'copy', empieza: ['Unión: '] },
      { id: 'separo', t: 'Separó tallas o colores', ic: 'layers', empieza: ['Reclasificación'] },
      { id: 'ajuste', t: 'Ajuste', ic: 'sliders' }
    ],
    // Adónde lleva un movimiento que dejó otro módulo: [lo que busca en el texto, la pantalla («$1» es lo que encontró)]
    enlacesMovimiento: [['^(?:Traslado|Diferencia del traslado) (T-\\d+)', 'traslado-$1'], ['^Conteo (K-\\d+)', 'conteo-$1'], ['orden (\\S+)$', 'orden-$1'], ['consignación', 'consignaciones']],
    movimientosDias: 30,        // «Movimientos de stock» abre con los últimos 30 días
    movimientosPorVez: 50,      // cuántos muestra antes de «Ver más»
    // Cambiar precios en lote (función «precios-lote» del plan): qué se le hace al precio
    formasPrecio: [
      { id: 'subir-pct', t: 'Subir %', tipo: 'pct', signo: 1, ejemplo: '10' },
      { id: 'bajar-pct', t: 'Bajar %', tipo: 'pct', signo: -1, ejemplo: '10' },
      { id: 'sumar', t: 'Sumar S/', tipo: 'monto', signo: 1, ejemplo: '5' },
      { id: 'restar', t: 'Restar S/', tipo: 'monto', signo: -1, ejemplo: '5' },
      { id: 'poner', t: 'Poner un precio', tipo: 'fijo', ejemplo: '49.90' }
    ],
    // Cómo se redondea el precio nuevo: al más cercano que termine así. Propuesta
    redondeosPrecio: [
      { id: '90', t: 'Que termine en ,90', termina: 0.9 },
      { id: 'sol', t: 'Al sol', termina: 0 },
      { id: 'no', t: 'Sin redondear', termina: null }
    ],
    redondeoPrecio: '90',
    // Lo más que se sube o se baja de una vez: un error de tipeo no deja los precios por el piso. Propuesta
    topePctPrecio: 100,
    // Productos que parecen repetidos: el mismo código, o todas las palabras del nombre más corto en el otro,
    // en la misma categoría. Las palabras de dos letras y estas no cuentan. Propuesta
    repetidos: { mismaCategoria: true, ignorar: ['con', 'del', 'las', 'los', 'para', 'por'] },
    // El par repetido de ejemplo: la misma gorra, que entró con una hoja de cálculo como si fuera otra
    repetidoEjemplo: { id: 'gorra-bordada-negra', nombre: 'Gorra bordada negra', codigo: 'GOR-BOR', cat: 'accesorios', precio: 34.9, costo: 12,
      ejes: [{ a: 'color', v: ['negro'] }], stock: { negro: { oli: 4 } }, datos: { material: 'Algodón' }, barras: { negro: '7750004401022' }, quien: 'jq', cuando: [-40, '16:20'] },
    // Otro código de fábrica de ejemplo: la misma zapatilla llega también de otro proveedor, con su código
    barrasMasEjemplo: [{ p: 'zapatilla-urbana', v: '40|blanco', c: '7750009134017', prov: 'soldeoro', quien: 'rq', cuando: [-12, '10:40'] }],
    // Un cambio de precios en lote que ya se hizo y otro que espera su fecha, para que la historia tenga qué mostrar
    lotesEjemplo: [
      { forma: 'subir-pct', valor: 7, redondeo: '90', quien: 'rq', cuando: [-25, '09:15'], desde: [-25, '09:15'], cambios: [['polo-basico', 27.9, 29.9], ['blusa-lino', 60.9, 64.9]] },
      { forma: 'subir-pct', valor: 10, redondeo: '90', quien: 'rq', cuando: [-2, '18:30'], desde: [28, '00:00'], programado: true,
        cambios: [['zapatilla-urbana', 159, 174.9], ['sandalia-cuero', 99, 108.9], ['botin-chelsea', 189, 207.9]] }
    ],
    // El precio mínimo de ejemplo: el jean no se vende por menos
    preciosMinimosEjemplo: { 'jean-slim': 79.9 }
  });
  // Las cuentas de la merma y del consumo interno para los asientos del contador. Propuesta: las confirma un contador
  Object.assign(D.cuentas, {
    merma: { n: '659', t: 'Merma de mercadería' },
    consumo: { n: '656', t: 'Mercadería que usó o regaló la tienda' }
  });

  // RF-NEG-05: quien puede ajustar stock lo ajusta, y quien solo vende lo propone. Quién ajusta sin
  // esperar a otro es una regla de la tienda, que guarda el permiso que hace falta, como las reglas que
  // piden un PIN. Sale sola en «Reglas de su tienda». EX-27 (9-dic-2026): viene apagada, en «Todo el que
  // puede ajustar stock»; con «Solo el dueño», lo del encargado espera a que otra persona lo apruebe.
  // Quien no tiene el permiso de ajustar stock propone igual: eso es un permiso, no una traba
  var REGLA_AJUSTE = { id: 'ajuste-directo', t: 'Quién ajusta el stock sin esperar a que otro lo apruebe',
    d: 'El ajuste de los demás queda propuesto: el stock no cambia hasta que otra persona lo aprueba.', tipo: 'opcion', fabrica: 'stock', req: 'RF-NEG-05', propuesto: true,
    opciones: [['autorizar-reservado', 'Solo el dueño'], ['stock', 'Todo el que puede ajustar stock']] };
  (function () {
    var g = D.reglas.find(function (x) { return x.grupo === 'Stock'; });
    if (!g) { g = { grupo: 'Stock', items: [] }; D.reglas.push(g); }
    if (!g.items.some(function (it) { return it.id === REGLA_AJUSTE.id; })) g.items.push(REGLA_AJUSTE);
  })();

  // El estado de estos huecos nace junto con el de la maqueta y vuelve a nacer con «Empezar de cero»
  function extra() {
    var E = C.E;
    if (!E) return null;
    E.reglas = E.reglas || {};
    if (!E.reglas[REGLA_AJUSTE.id]) E.reglas[REGLA_AJUSTE.id] = { valor: REGLA_AJUSTE.fabrica, desde: C.dia(-400, '09:00'), quien: 'fabrica' };
    if (E.catalogoExtra) return E.catalogoExtra;
    var x = E.catalogoExtra = { siguiente: 1, propuestos: [], cargas: [] };
    var prod = function (id) { return E.productos.find(function (p) { return p.id === id; }); };
    var ms = function (c) { return C.dia(c[0], c[1]); };
    Object.keys(D.barrasFabricaEjemplo).forEach(function (id) { var p = prod(id); if (p && !p.barrasFabrica) p.barrasFabrica = C.copia(D.barrasFabricaEjemplo[id]); });
    D.costosEjemplo.forEach(function (c) {
      var p = prod(c.p);
      if (p) (p.costos = p.costos || []).push({ antes: c.antes, despues: c.despues, motivo: c.motivo, nota: c.nota, quien: c.quien, fecha: ms(c.cuando) });
    });
    D.ajustesPropuestosEjemplo.forEach(function (a) {
      var p = prod(a.p);
      if (!p) return;
      var r = a.resolvio, hay = C.stockVar(p, a.v, a.sede) - (r && r.situacion === 'aprobado' ? a.cant : 0);
      x.propuestos.push({ id: 'AJ-' + String(x.siguiente++).padStart(4, '0'), p: a.p, v: a.v, sede: a.sede, hay: hay, cuenta: hay + a.cant, cant: a.cant, motivo: a.motivo, nota: a.nota,
        quien: a.quien, fecha: ms(a.cuando), situacion: r ? r.situacion : 'propuesto', resolvio: r ? { quien: r.quien, fecha: ms(r.cuando), motivo: r.motivo || '' } : null });
      // El que ya se aprobó dejó su movimiento
      if (r && r.situacion === 'aprobado') E.ajustes.push({ p: a.p, v: a.v, cant: a.cant, motivo: 'Ajuste: ' + a.motivo.toLowerCase(), fecha: ms(r.cuando), quien: a.quien, aprobo: r.quien, sede: a.sede });
    });
    C.guardar();
    return x;
  }
  /* Propuesta: lo de precios en lote, uniones y repetidos vive aparte y nace con su versión.
     El par repetido, el otro código de fábrica, el precio mínimo y los lotes de ejemplo se siembran una vez. */
  var VERSION_PR = 1;
  function S() {
    var E = C.E;
    if (!E) return null;
    if (!E.prCatalogo || E.prCatalogo.v !== VERSION_PR) { E.prCatalogo = sembrarPr(E); C.guardar(); }
    aplicarProgramados(E.prCatalogo);
    return E.prCatalogo;
  }
  function sembrarPr(E) {
    var x = { v: VERSION_PR, lotes: [], sigLote: 1, uniones: [], sigUnion: 1, noSon: [] };
    var ms = function (c) { return C.dia(c[0], c[1]); }, r = D.repetidoEjemplo;
    if (!C.producto(r.id)) {
      var p = { id: r.id, nombre: r.nombre, codigo: r.codigo, cat: r.cat, precio: r.precio, costo: r.costo, ejes: C.copia(r.ejes), datos: C.copia(r.datos),
        stock: {}, precios: {}, activo: true, creado: ms(r.cuando), barrasFabrica: C.copia(r.barras) };
      C.variantes(p).forEach(function (v) {
        p.stock[v.clave] = {};
        D.sedes.forEach(function (s) {
          var n = ((r.stock[v.clave] || {})[s.id]) || 0;
          p.stock[v.clave][s.id] = n;
          if (n) E.ajustes.push({ p: p.id, v: v.clave, cant: n, motivo: 'Carga desde hoja de cálculo', fecha: ms(r.cuando), quien: r.quien, sede: s.id });
        });
      });
      E.productos.push(p);
    }
    D.barrasMasEjemplo.forEach(function (b) {
      var p = C.producto(b.p);
      if (!p) return;
      var l = (p.barrasMas = p.barrasMas || {})[b.v] = (p.barrasMas[b.v] || []);
      if (!l.some(function (y) { return y.c === b.c; })) l.push({ c: b.c, prov: b.prov, quien: b.quien, fecha: ms(b.cuando), estado: 'activo' });
    });
    if (!E.preciosMinimos) E.preciosMinimos = C.copia(D.preciosMinimosEjemplo);
    D.lotesEjemplo.forEach(function (l) {
      var lote = { id: 'PL-' + String(x.sigLote++).padStart(4, '0'), forma: l.forma, valor: l.valor, redondeo: l.redondeo, quien: l.quien, fecha: ms(l.cuando), desde: ms(l.desde),
        situacion: l.programado ? 'programado' : 'aplicado', cambios: l.cambios.map(function (c) { return { p: c[0], antes: { precio: c[1], precios: {} }, despues: { precio: c[2], precios: {} } }; }) };
      x.lotes.push(lote);
      if (!l.programado) lote.cambios.forEach(function (c) {
        var p = C.producto(c.p);
        if (p) (p.historiaPrecio = p.historiaPrecio || []).push({ fecha: lote.desde, antes: c.antes.precio, despues: c.despues.precio, quien: lote.quien, lote: lote.id });
      });
    });
    return x;
  }
  var cargar0 = C.cargar;
  C.cargar = function () { cargar0.apply(this, arguments); extra(); S(); };
  var reiniciar0 = C.reiniciar;
  C.reiniciar = function () { var antes = reiniciar0.apply(this, arguments); extra(); S(); C.guardar(); return antes; };

  /* ======================== Ayudas ======================== */
  function vendidas30(p) {
    return C.E.ventas.reduce(function (a, v) {
      if (v.anulada || C.diasHasta(v.fecha) < -29) return a;
      return a + v.lineas.reduce(function (b, l) { return b + (l.p === p.id ? l.cant : 0); }, 0);
    }, 0);
  }
  // Una sola frase: lo que se acabó, lo que queda poco o que hay de todo
  function estadoStock(p, sede) {
    // Propuesta: el que se unió a otro producto queda eliminado, con su enlace al que se quedó
    if (p.estado === 'eliminado') return { t: 'Se unió a otro producto', tono: 'neutro', ic: 'copy' };
    if (!p.activo) return { t: 'Desactivado', tono: 'neutro', ic: 'ban' };
    var vs = C.variantes(p), total = C.stockTotal(p, sede);
    if (!total) return { t: 'Sin stock', tono: 'error', ic: 'ban' };
    var cero = vs.filter(function (v) { return !C.stockVar(p, v.clave, sede); });
    var poco = vs.filter(function (v) { var n = C.stockVar(p, v.clave, sede); return n > 0 && n <= D.pocoStock; });
    var nombre = function (l) { return C.etiquetaVariante(p, l[0].clave).replace(/, /g, ' ') + (l.length > 1 ? ' y ' + (l.length - 1) + ' más' : ''); };
    if (cero.length) return { t: 'Agotado: ' + nombre(cero), tono: 'error', ic: 'ban' };
    if (poco.length) return { t: p.ejes.length ? 'Queda poco: ' + nombre(poco) : (total === 1 ? 'Queda 1' : 'Quedan ' + total), tono: 'aviso', ic: 'alert' };
    return { t: 'Hay de todo', tono: 'ok', ic: 'circle-check' };
  }
  function hayPoco(p) { return C.variantes(p).some(function (v) { return C.stockVar(p, v.clave) <= D.pocoStock; }); }
  function grupos() { var g = []; D.categorias.forEach(function (c) { if (g.indexOf(c.grupo) < 0) g.push(c.grupo); }); return g; }
  function slug(t) { return C.norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x'; }
  function codigoDe(nombre) {
    var p = C.norm(nombre).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && ['con', 'del', 'las', 'los', 'para', 'por'].indexOf(w) < 0; });
    return p.slice(0, 2).map(function (w) { return w.slice(0, 3).toUpperCase(); }).join('-');
  }
  // Un producto con lo mínimo (nombre, categoría, precio y sus tallas y colores), para crearlo sin salir de una compra.
  // El código sale del nombre; la foto, el costo y los demás datos se completan después en su ficha.
  C.crearProductoRapido = function (o) {
    var E = C.E, base = slug(o.nombre), id = base, i = 2;
    while (C.producto(id)) id = base + '-' + i++;
    var raiz = (codigoDe(o.nombre) || 'PROD').toUpperCase(), cod = raiz, j = 2;
    while (E.productos.some(function (x) { return x.codigo === cod; })) cod = raiz + '-' + j++;
    var p = { id: id, nombre: o.nombre.trim(), codigo: cod, cat: o.cat, precio: o.precio, costo: 0, ejes: C.copia(o.ejes || []),
      datos: {}, stock: {}, precios: {}, activo: true, creado: C.ahora() };
    C.variantes(p).forEach(function (v) { p.stock[v.clave] = {}; D.sedes.forEach(function (s) { p.stock[v.clave][s.id] = 0; }); });
    E.productos.push(p);
    return p;
  };
  function usoValor(aid, vid) {
    var a = C.atributo(aid), v = C.valor(aid, vid);
    return C.E.productos.filter(function (p) {
      if (a.separa) return p.ejes.some(function (x) { return x.a === aid && x.v.indexOf(vid) >= 0; });
      return p.datos && p.datos[aid] === v.nombre;
    }).length;
  }
  function usoAtributo(aid) {
    var a = C.atributo(aid);
    return C.E.productos.filter(function (p) { return a.separa ? p.ejes.some(function (x) { return x.a === aid; }) : p.datos && p.datos[aid]; }).length;
  }
  function selectorSede(accion, actual, todas) {
    return '<div class="segmento" role="radiogroup" aria-label="Sede">' +
      (todas ? '<button role="radio" aria-checked="' + (actual === 'todas') + '" data-accion="' + accion + '" data-valor="todas">Todas</button>' : '') +
      D.sedes.map(function (s) { return '<button role="radio" aria-checked="' + (actual === s.id) + '" data-accion="' + accion + '" data-valor="' + s.id + '">' + e(s.nombre) + '</button>'; }).join('') + '</div>';
  }
  function yo() { return C.E.sesion.persona; }
  function primero(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  // En medio de una frase: «hoy a las 12:58», «ayer a las 18:40», «el 01/12/26 a las 19:30»
  function cuandoFue(ms) { var n = C.diasHasta(ms); return (n === 0 ? 'hoy' : n === -1 ? 'ayer' : 'el ' + C.fecha(ms)) + ' a las ' + C.hora(ms); }
  function quienCuando(quien, fecha) { return e(C.persona(quien).nombre) + ' ' + cuandoFue(fecha); }
  // RF-CAT-03: una prenda que llegó sin costo queda «costo por completar» y su ganancia, incompleta
  function sinCosto(p) { return !(p.costo > 0); }
  // El costo y la ganancia los ve quien tiene ese permiso; los precios los cambia quien tiene el de productos
  function veCosto() { return C.veCosto(); }
  function soloLeeHTML(que, permiso) { var d = C.permisoDef(permiso); return '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>' + que + ' quien tiene el permiso «' + e(d ? d.t : '') + '».</span></p>'; }
  // Crear, cargar, duplicar y desactivar productos lo hace quien tiene el permiso «productos»
  function puedeCrear() { return C.yoPuedo('productos'); }
  function sinPermisoCrear(titulo) {
    var d = C.permisoDef('productos');
    C.pantalla({ titulo: titulo, activo: 'productos', html: '<div class="pagina">' + C.encabezado({ volver: ['productos', 'Productos'], titulo: titulo }) +
      '<div class="tarjeta-plana">' + C.vacio({ icono: 'lock', titulo: 'Esto no está en su rol', texto: 'Lo hace quien tiene el permiso «' + (d ? d.t : '') + '». Usted puede ver los productos y su stock.',
        boton: '<a class="btn btn-2" href="#productos">Ver productos</a>' }) + '</div></div>' });
  }
  var POR_COMPLETAR = '<span class="estado aviso">' + C.ic('alert') + '<span>Costo por completar</span></span>';
  // El precio por mayor que se quitó sigue anotado, con su estado: nada se borra
  function mayorDe(p) { return p.mayor && p.mayor.estado !== 'inactivo' ? p.mayor : null; }
  /* Lo que el plan no trae no aparece (cambio del 8-dic-2026). Un enlace a otra pantalla sale solo si esa pantalla se
     abre: existe, viene con el plan, su módulo está prendido y el rol la ve (C.abre). Si no, el dato se sigue viendo y
     el enlace no sale, sin candado. «dondeVer» es el enlace suelto; «entreParentesis», el que cierra una frase */
  function dondeVer(ruta, html) { return C.abre(ruta) ? '<a class="enlace" href="#' + e(ruta) + '">' + html + '</a>' : ''; }
  function entreParentesis(ruta, t) { return C.abre(ruta) ? ' (<a href="#' + e(ruta) + '">' + e(t) + '</a>)' : ''; }

  /* ---------- El código de barras de fábrica (RF-CAT-05) ---------- */
  function barrasFab(p, clave) { return (p.barrasFabrica || {})[clave] || ''; }
  // Propuesta: más de un código de fábrica por talla y color, por ejemplo si la misma prenda llega de otro
  // proveedor con su código. Quitar uno lo deja eliminado, a la vista de quien lo busque: nada se borra
  function masDe(p, clave) { var m = p.barrasMas = p.barrasMas || {}; return (m[clave] = m[clave] || []); }
  function masActivos(p, clave) { return ((p.barrasMas || {})[clave] || []).filter(function (y) { return y.estado !== 'eliminado'; }); }
  // De qué prenda es un código de barras: el de fábrica, otro de fábrica o el de la tienda. «salvo»: la que se está editando.
  // «otro»: es uno de los otros códigos de fábrica. Lo que se unió a otro producto ya no tiene códigos propios, pero la
  // etiqueta de la tienda que ya tenía pegada lleva al que se quedó («unido»: el que se unió)
  C.varianteDeBarras = function (codigo, salvoP, salvoClave) {
    var r = null;
    if (!codigo) return r;
    C.E.productos.some(function (p) {
      return C.variantes(p).some(function (v) {
        if (p.id === salvoP && v.clave === salvoClave) return false;
        if (p.estado === 'eliminado') {
          var q = p.unidoA && C.producto(p.unidoA);
          if (q && C.barras(p, v.clave) === codigo) { r = { p: q, clave: v.clave, fabrica: false, otro: false, unido: p.id }; return true; }
          return false;
        }
        var fab = barrasFab(p, v.clave) === codigo, otro = !fab && masActivos(p, v.clave).some(function (y) { return y.c === codigo; });
        if (fab || otro || C.barras(p, v.clave) === codigo) { r = { p: p, clave: v.clave, fabrica: fab || otro, otro: otro }; return true; }
        return false;
      });
    });
    return r;
  };
  // Propuesta: todos los códigos de barras de una talla y color: [{ c, de: 'tienda' | 'fabrica' | 'otro', prov }]
  C.codigosDeBarras = function (p, clave) {
    if (typeof p === 'string') p = C.producto(p);
    if (!p) return [];
    var l = [{ c: C.barras(p, clave), de: 'tienda' }];
    if (barrasFab(p, clave)) l.push({ c: barrasFab(p, clave), de: 'fabrica' });
    return l.concat(masActivos(p, clave).map(function (y) { return { c: y.c, de: 'otro', prov: y.prov || null }; }));
  };
  function nombreVariante(p, clave) { var t = C.etiquetaVariante(p, clave); return p.nombre + (t ? ', ' + t : ''); }
  // Lo que impide guardar un código de fábrica, en palabras de tienda
  function problemaBarras(codigo, p, clave) {
    if (!/^\d+$/.test(codigo)) return 'El código de barras lleva solo números.';
    if (D.largosBarras.indexOf(codigo.length) < 0) return 'Un código de barras tiene ' + D.largosBarras.slice(0, -1).join(', ') + ' o ' + D.largosBarras[D.largosBarras.length - 1] + ' números. Este tiene ' + codigo.length + '.';
    var de = C.varianteDeBarras(codigo, p && p.id, clave);
    return de ? 'Ese código ya lo tiene ' + nombreVariante(de.p, de.clave) + '. Un código es de una sola prenda.' : '';
  }
  function codigosDe(p) {
    return C.variantes(p).map(function (v) { return barrasFab(p, v.clave) + ' ' + C.barras(p, v.clave) + ' ' + masActivos(p, v.clave).map(function (y) { return y.c; }).join(' '); }).join(' ');
  }

  /* ---------- Una talla o un color que el producto tuvo antes de cambiar de nivel (RF-CAT-01) ----------
     Las ventas, las compras y los movimientos de antes siguen nombrando su talla y color de entonces. */
  var etiqueta0 = C.etiquetaVariante;
  C.etiquetaVariante = function (p, clave) {
    var v = p && p.variantesAntes && p.variantesAntes[clave];
    if (v && !C.variantes(p).some(function (x) { return x.clave === clave; })) return v.t;
    return etiqueta0(p, clave);
  };

  /* ---------- Lo que no está en el stock libre de las sedes (ola 4) ----------
     Lo separado por un pedido de los canales sigue en la sede; lo que está en una feria salió de ella. */
  function clavesDe(p, clave) { return clave != null ? [clave] : C.variantes(p).map(function (v) { return v.clave; }); }
  function porPedidos(p, clave, sede) {
    if (!C.separadas) return 0;
    var sedes = sede && sede !== 'todas' ? [sede] : D.sedes.map(function (s) { return s.id; });
    return clavesDe(p, clave).reduce(function (a, k) { return a + sedes.reduce(function (b, s) { return b + (C.separadas(p.id, k, s) || 0); }, 0); }, 0);
  }
  function enFerias(p, clave) {
    if (!C.enFerias) return 0;
    return clavesDe(p, clave).reduce(function (a, k) { return a + (C.enFerias(p.id, k) || 0); }, 0);
  }

  /* ---------- Quién ajusta el stock (RF-CAT-08 y RF-NEG-05) ----------
     Siempre por permiso, nunca por el nombre del rol. */
  function trabajoEn(sede) { var m = C.miembro(yo()); return !!m && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0); }
  // Propone quien ajusta stock o quien vende; el contador, que solo lee, no
  function puedeProponer() { return C.yoPuedo('stock') || C.yoPuedo('vender'); }
  // Ajusta sin esperar a otro quien tiene el permiso que dice la regla de la tienda
  function ajustaDirecto() { return C.yoPuedo('stock') && C.yoPuedo(C.regla(REGLA_AJUSTE.id)); }
  // Aprueba o rechaza quien ajusta stock y trabaja en esa sede. Lo que uno mismo propuso lo aprueba solo quien
  // ajusta sin esperar a otro: «nadie aprueba lo suyo» es una traba, y la prende la regla de la tienda (EX-27)
  C.puedoAprobarAjuste = function (a) { return C.yoPuedo('stock') && trabajoEn(a.sede) && (a.quien !== yo() || ajustaDirecto()); };
  // Los ajustes propuestos que todavía esperan aprobación, para Inicio y para «Ajustes de stock»
  C.ajustesPorAprobar = function () { var x = extra(); return x ? x.propuestos.filter(function (a) { return a.situacion === 'propuesto'; }) : []; };
  function propuesto(id) { return extra().propuestos.find(function (a) { return a.id === id; }); }
  // «−1 de Polo básico, M, Negro en Gamarra»
  function textoAjuste(a) { var p = C.producto(a.p); return (a.cant > 0 ? '+' : '−') + Math.abs(a.cant) + ' de ' + nombreVariante(p, a.v) + ' en ' + C.sede(a.sede).nombre; }
  C.textoAjustePropuesto = textoAjuste;

  /* ======================== El catálogo ======================== */
  function pasa(p, g) {
    // Propuesta: lo que se unió a otro producto ya no sale en el catálogo; su ficha sigue a mano desde el que se quedó
    if (p.estado === 'eliminado') return false;
    // Un servicio que usa la caja (la comisión de la tarjeta, pdv.js) vive desactivado entre los productos: no es una prenda
    if (g === 'inactivos') return !p.activo && !p.servicio;
    if (!p.activo) return false;
    if (g === 'poco') return hayPoco(p);
    if (g === 'sin-costo') return sinCosto(p);
    if (g === 'sin-foto') return !p.foto;
    if (g.indexOf('g-') === 0) return C.categoria(p.cat).grupo === g.slice(2);
    return true;
  }
  function filtrados() {
    var f = C.E.filtros.productos, sede = f.sede || 'todas';
    var lista = C.E.productos.filter(function (p) {
      if (!pasa(p, f.guardado)) return false;
      // RF-CAT-05: también se encuentra por el código de barras, el de fábrica o el de la tienda
      if (f.q && !C.coincide(p.nombre + ' ' + p.codigo + ' ' + C.categoria(p.cat).nombre + ' ' + codigosDe(p), f.q)) return false;
      return true;
    });
    var orden = {
      nombre: function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); },
      vendidos: function (a, b) { return vendidas30(b) - vendidas30(a); },
      stock: function (a, b) { return C.stockTotal(a, sede) - C.stockTotal(b, sede); },
      ganancia: function (a, b) { return (b.precio - b.costo) - (a.precio - a.costo); }
    };
    return lista.sort(orden[f.orden] || orden.nombre);
  }

  C.ruta('productos', function () {
    var f = C.E.filtros.productos;
    var opt = function (v, t) { return '<option value="' + v + '"' + (f.orden === v ? ' selected' : '') + '>' + e(t) + '</option>'; };
    var html = '<div class="pagina">' +
      // El título es el nombre de su fila del menú, «Catálogo» (EX-22)
      C.encabezado({ titulo: 'Catálogo', acciones: !puedeCrear() ? '' :
        '<a class="btn btn-2" href="#importar">' + C.ic('sheet') + '<span class="solo-compu">Cargar desde hoja de cálculo</span><span class="solo-cel">Cargar</span></a>' +
        '<a class="btn btn-principal" href="#producto-nuevo">' + C.ic('plus') + 'Crear producto</a>' }) +
      avisoPropuestos(C.ajustesPorAprobar()) +
      // Propuesta: en la computadora los filtros bajan de renglón y se ven todos, también «Desactivados» (estilo.css, pr-chips)
      '<div class="chips chips-desliza pr-chips" id="prod-chips" role="group" aria-label="Filtros guardados"></div>' +
      '<div class="filtros">' +
        '<div class="campo"><label for="fp-q">Buscar productos</label><div class="control-ico">' + C.ic('search') +
          '<input class="control" id="fp-q" data-entrada="f-prod" data-campo="q" value="' + e(f.q) + '" placeholder="Nombre, código o código de barras"></div></div>' +
        '<div class="campo"><label for="fp-sede">Stock de</label><select class="control" id="fp-sede" data-cambio="f-prod" data-campo="sede">' +
          '<option value="todas">Todas las sedes</option>' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (f.sede === s.id ? ' selected' : '') + '>' + e(s.nombre) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label for="fp-orden">Ordenar por</label><select class="control" id="fp-orden" data-cambio="f-prod" data-campo="orden">' +
          opt('nombre', 'Nombre') + opt('vendidos', 'Los que más vende') + opt('stock', 'Menos stock primero') + opt('ganancia', 'Más ganancia por prenda') + '</select></div>' +
      '</div>' +
      '<div id="prod-res" class="bloque"></div>' +
    '</div>';
    C.pantalla({ titulo: 'Catálogo', activo: 'productos', html: html });
    pintarCatalogo();
  });

  // Propuesta: los productos marcados en el catálogo para cambiarles el precio en lote
  var selPr = {};
  // La casilla de cada fila dice su nombre a quien usa lector de pantalla, sin sumar texto a la fila
  function casillaPr(attrs, etiqueta) { return '<label class="casilla"><input type="checkbox" ' + attrs + ' aria-label="' + e(etiqueta) + '"><span></span></label>'; }
  function pintarCatalogo() {
    var f = C.E.filtros.productos, sede = f.sede || 'todas', lista = filtrados();
    // Propuesta: «Sin foto» y «Parecen repetidos». Este último, solo para quien crea productos y si hay alguno
    var nRep = puedeCrear() ? parecidos().length : 0, verRep = f.guardado === 'repetidos' && puedeCrear();
    // RF-CAT-03: «Costo por completar» junta las prendas que llegaron sin costo
    var chips = [['todos', 'Todos']].concat(grupos().map(function (g) { return ['g-' + g, g]; }), [['poco', 'Se está acabando']], veCosto() ? [['sin-costo', 'Costo por completar']] : [],
      [['sin-foto', 'Sin foto']], nRep || verRep ? [['repetidos', 'Parecen repetidos']] : [], [['inactivos', 'Desactivados']]);
    var cuentas = { poco: C.E.productos.filter(function (p) { return p.activo && hayPoco(p); }).length, 'sin-costo': C.E.productos.filter(function (p) { return p.activo && sinCosto(p); }).length,
      'sin-foto': C.E.productos.filter(function (p) { return pasa(p, 'sin-foto'); }).length, repetidos: nRep };
    document.getElementById('prod-chips').innerHTML = chips.map(function (c) {
      return '<button class="chip" aria-pressed="' + (f.guardado === c[0]) + '" data-accion="guardado-prod" data-valor="' + e(c[0]) + '">' + e(c[1]) +
        (cuentas[c[0]] ? '<span class="cuenta">' + cuentas[c[0]] + '</span>' : '') + '</button>';
    }).join('');
    var res = document.getElementById('prod-res');
    if (verRep) { res.innerHTML = repetidosHTML(); return; }
    if (!lista.length) {
      res.innerHTML = '<div class="tabla-caja">' + (f.guardado === 'inactivos' && !f.q
        ? C.vacio({ icono: 'circle-check', titulo: 'No tiene productos desactivados', texto: 'Cuando desactive uno, deja de aparecer al vender, pero lo encuentra aquí.' })
        : f.guardado === 'sin-costo' && !f.q
        ? C.vacio({ icono: 'circle-check', titulo: 'Todos sus productos tienen costo', texto: 'Si carga o crea uno sin costo, lo encuentra aquí para completarlo.' })
        : f.guardado === 'sin-foto' && !f.q
        ? C.vacio({ icono: 'circle-check', titulo: 'Todos sus productos tienen foto', texto: 'Con foto, quien vende reconoce la prenda más rápido en la caja.' })
        : C.vacio({ icono: 'search', titulo: 'No hay productos con estos filtros', texto: 'Pruebe con otra palabra o quite los filtros.',
          boton: '<button class="btn btn-2" data-accion="quitar-filtros-prod">' + C.ic('x') + 'Quitar filtros</button>' })) + '</div>';
      return;
    }
    var stockTotal = lista.reduce(function (a, p) { return a + C.stockTotal(p, sede); }, 0);
    var valor = lista.reduce(function (a, p) { return a + C.stockTotal(p, sede) * p.costo; }, 0);
    var faltaCosto = lista.filter(sinCosto).length;
    // RF-CAT-05: si lo que se buscó es un código de barras, se dice de qué talla y color es
    var q = (f.q || '').trim(), deBarras = /^\d{8,14}$/.test(q) ? C.varianteDeBarras(q) : null;
    // Propuesta: el que se unió a otro producto lleva al que se quedó; los otros códigos de fábrica dicen de qué proveedor son
    var otroProv = deBarras && deBarras.otro ? (masActivos(deBarras.p, deBarras.clave).find(function (y) { return y.c === q; }) || {}).prov : null;
    var conSel = puedeCrear() && C.tieneFuncion('precios-lote'), nSel = Object.keys(selPr).length, todos = lista.every(function (p) { return selPr[p.id]; });
    res.innerHTML = (deBarras ? '<p class="aviso info">' + C.ic('barcode', 'ic-16') + '<span>Ese código de barras es de <b>' + e(nombreVariante(deBarras.p, deBarras.clave)) + '</b>' +
        (deBarras.otro ? ', otro código de fábrica' + (otroProv ? ' que trae de ' + e(C.proveedor(otroProv).nombre) : '') + '.' : deBarras.unido ? ', el de su tienda que tenía ' + e(C.producto(deBarras.unido).nombre) + ' antes de unirse.'
          : deBarras.fabrica ? ', el que trae de fábrica.' : ', el de su tienda.') + '</span></p>' : '') +
      '<section class="cifras" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">Productos</span><b>' + C.numero(lista.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Prendas en stock</span><b>' + C.numero(stockTotal) + '</b></div>' +
        (veCosto() ? '<div class="cifra"><span class="rotulo">Lo que le costó ese stock</span><b>' + C.soles(valor) + '</b>' +
          (faltaCosto ? '<span class="estado aviso">' + C.ic('alert') + '<span>Incompleto: ' + (faltaCosto === 1 ? 'a 1 producto le falta' : 'a ' + faltaCosto + ' productos les falta') + ' el costo</span></span>' : '') + '</div>' : '') +
        '<div class="cifra"><span class="rotulo">Se está acabando</span><b>' + C.numero(lista.filter(hayPoco).length) + '</b></div>' +
      '</section>' +
      '<div class="tabla-caja lista-cel">' + (conSel && nSel ? '<div class="barra-lote" role="region" aria-label="Acciones sobre los productos elegidos"><b>' + C.cuenta(nSel, 'producto elegido', 'productos elegidos') + '</b>' +
          '<button class="btn btn-2" style="height:40px" data-accion="pr-lote-elegidos">' + C.ic('percent') + 'Cambiar precios</button>' +
          '<button class="enlace" data-accion="pr-sel-quitar">Quitar selección</button></div>' : '') +
        '<div class="tabla-scroll"><table class="tabla"><thead><tr>' + (conSel ? '<th class="angosta">' + casillaPr('data-cambio="pr-sel-todos"' + (todos ? ' checked' : ''), 'Elegir todos los de esta lista') + '</th>' : '') +
        '<th>Producto</th><th class="col-ancha">Tallas y colores</th><th class="der">Precio</th>' + (veCosto() ? '<th class="der">Gana por prenda</th>' : '') + '<th class="der col-ancha">Vendió en 30 días</th><th class="der">Stock</th><th>Cómo está</th></tr></thead><tbody>' +
      lista.map(function (p) {
        var g = C.ganancia(p.precio, p.costo);
        return '<tr class="clic' + (conSel && selPr[p.id] ? ' elegida' : '') + '" data-accion="abrir-prod" data-id="' + p.id + '">' +
          (conSel ? '<td class="angosta">' + casillaPr('data-cambio="pr-sel" data-id="' + p.id + '"' + (selPr[p.id] ? ' checked' : ''), 'Elegir ' + p.nombre) + '</td>' : '') +
          '<td><div class="prod">' + C.mini(p) + '<div class="doble"><a class="fila-enlace" href="#producto-' + p.id + '">' + e(p.nombre) + '</a><span>' + e(C.categoria(p.cat).nombre) + ', <span class="mono">' + e(p.codigo) + '</span></span></div></div></td>' +
          '<td class="col-ancha">' + e(C.textoEjes(p)) + '</td>' +
          '<td class="der num">' + C.soles(p.precio) + '</td>' +
          (veCosto() ? '<td class="der"><div class="doble" style="align-items:flex-end"><span class="num" style="color:var(--tinta);font-size:var(--t-body)">' + (g ? C.soles(g.monto) : C.falta) + '</span><span>' + (g ? C.pct(g.pct) : sinCosto(p) ? POR_COMPLETAR : '') + '</span></div></td>' : '') +
          '<td class="der num col-ancha">' + C.numero(vendidas30(p)) + '</td>' +
          '<td class="der num peso">' + C.numero(C.stockTotal(p, sede)) + '</td>' +
          '<td class="celda-estado">' + C.estadoHTML(estadoStock(p, sede)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (p) {
        return '<a class="fila-movil" href="#producto-' + p.id + '"><span class="prod">' + C.mini(p) + '<span><b>' + e(p.nombre) + '</b><br><span class="suave chico">' + C.soles(p.precio) + ', ' + C.numero(C.stockTotal(p, sede)) + ' en stock</span><br>' + C.estadoHTML(estadoStock(p, sede)) +
          (veCosto() && sinCosto(p) ? '<br>' + POR_COMPLETAR : '') + '</span></span></a>';
      }).join('') + '</div>' +
      '<div class="paginas"><span>' + C.numero(lista.length) + (lista.length === 1 ? ' producto' : ' productos') + '</span>' +
        '<span class="pr-paginas">' + loteListaHTML() + '<button class="enlace" data-accion="exportar-prod">' + C.ic('download', 'ic-16') + 'Exportar esta lista</button></span></div>' +
    '</div>';
  }
  /* Propuesta: cambiar los precios de toda la lista que se ve. Lo que el plan no trae no aparece (cambio del
     8-dic-2026): sin la función «precios-lote» no sale este enlace, ni las casillas ni la barra de los elegidos
     («conSel», arriba). Los planes se comparan solo en Ajustes, «Su plan» */
  function loteListaHTML() {
    if (!puedeCrear() || !C.tieneFuncion('precios-lote')) return '';
    return '<button class="enlace" data-accion="pr-lote-lista">' + C.ic('percent', 'ic-16') + 'Cambiar precios de esta lista</button>';
  }

  Object.assign(C.acciones, {
    'guardado-prod': function (el) { C.E.filtros.productos.guardado = el.dataset.valor; C.guardar(); pintarCatalogo(); },
    'f-prod': function (el) { C.E.filtros.productos[el.dataset.campo] = el.value; C.guardar(); pintarCatalogo(); },
    'quitar-filtros-prod': function () { Object.assign(C.E.filtros.productos, { guardado: 'todos', q: '' }); C.guardar(); C.resolver(); },
    'abrir-prod': function (el, ev) { if (ev.target.closest('.casilla, a, button')) return; C.ir('producto-' + el.dataset.id); },
    // Propuesta: marcar productos para cambiarles el precio en lote, o tomar toda la lista
    'pr-sel': function (el) { if (el.checked) selPr[el.dataset.id] = 1; else delete selPr[el.dataset.id]; pintarCatalogo(); },
    'pr-sel-todos': function (el) { filtrados().forEach(function (p) { if (el.checked) selPr[p.id] = 1; else delete selPr[p.id]; }); pintarCatalogo(); },
    'pr-sel-quitar': function () { selPr = {}; pintarCatalogo(); },
    'pr-lote-elegidos': function () { irALote(Object.keys(selPr)); },
    'pr-lote-lista': function () { irALote(filtrados().map(function (p) { return p.id; })); },
    'exportar-prod': function () { C.aviso('Se armó la hoja con ' + C.cuenta(filtrados().length, 'producto', 'productos') + ', una fila por talla y color. En el sistema real se descarga.', { icono: 'download' }); }
  });

  /* ======================== La ficha del producto ======================== */
  var vista = { pestana: 'stock', sede: 'todas', mov: 'todas', movN: 30 };
  var fichaId = null;

  C.ruta(/^producto-(.+)$/, function (id) {
    var p = C.producto(id);
    if (!p) { C.rutas['no-existe'](); return; }
    // Un servicio que cobra la caja (la comisión de la tarjeta, pdv.js) no es una prenda: no tiene stock ni se activa
    if (p.servicio) {
      C.pantalla({ titulo: p.nombre, activo: 'productos', html: '<div class="pagina">' + C.encabezado({ volver: ['productos', 'Productos'], titulo: p.nombre }) +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'info', titulo: 'Es un servicio de la caja, no una prenda', texto: 'No tiene stock ni sale en el catálogo. La caja lo suma sola a la venta cuando corresponde.',
          boton: '<a class="btn btn-2" href="#productos">Ver productos</a>' }) + '</div></div>' });
      return;
    }
    if (fichaId !== id) { vista = { pestana: 'stock', sede: 'todas', mov: 'todas', movN: 30 }; fichaId = id; }
    var g = C.ganancia(p.precio, p.costo), total = C.stockTotal(p), est = estadoStock(p);
    var sedesCon = D.sedes.filter(function (s) { return C.stockTotal(p, s.id) > 0; }).length;
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['productos', 'Productos'],
        tituloHTML: '<span class="titulo-prod">' + C.mini(p, 'mini-56') + '<span>' + e(p.nombre) + '</span></span>',
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') +
          '<span class="medio">' + e(C.categoria(p.cat).nombre) + ', código <span class="mono">' + e(p.codigo) + '</span>, ' + e(C.textoEjes(p).toLowerCase()) + '.' +
          (mayorDe(p) && C.tieneFuncion('promos') ? ' Por mayor: desde ' + C.prendas(mayorDe(p).desde) + ', ' + C.soles(mayorDe(p).precio) + ' c/u.' : '') + '</span>',
        // RF-CAT-08 y RF-NEG-05: quien no ajusta sin esperar a otro, propone. El contador, que solo lee, no ve el botón.
        // Propuesta: el que se unió a otro producto ya no se ajusta ni se compra: todo eso pasó al que se quedó
        acciones: p.estado === 'eliminado' ? '' : (puedeProponer() ? '<button class="btn btn-2" data-accion="ajustar-stock" data-id="' + p.id + '">' + C.ic('pencil') + (ajustaDirecto() ? 'Ajustar stock' : 'Proponer un ajuste') + '</button>' : '') +
          '<button class="btn-ico btn-mas" data-accion="menu-prod" data-id="' + p.id + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>' +
          (p.activo && (!C.puedeComprar || C.puedeComprar()) ? '<button class="btn btn-principal" data-accion="comprar-mas" data-id="' + p.id + '">' + C.ic('shopping-bag') + 'Comprar más</button>' : '') }) +
      unidoHTML(p) +
      '<section class="cifras" aria-label="Resumen del producto">' +
        '<div class="cifra"><span class="rotulo">Stock</span><b>' + C.numero(total) + '</b><span class="suave chico">' + (sedesCon === D.sedes.length ? 'en sus ' + D.sedes.length + ' sedes' : sedesCon ? 'en una sede' : 'en ninguna sede') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Precio</span><b>' + C.soles(p.precio) + '</b></div>' +
        // RF-CAT-03: sin costo, la ganancia se muestra incompleta
        (veCosto() ? '<div class="cifra"><span class="rotulo">Le cuesta</span><b>' + (sinCosto(p) ? C.falta : C.soles(p.costo)) + '</b>' + (sinCosto(p) ? POR_COMPLETAR : '<span class="suave chico">en promedio</span>') + '</div>' +
        '<div class="cifra"><span class="rotulo">Gana por prenda</span><b>' + (g ? C.soles(g.monto) : C.falta) + '</b><span class="suave chico">' + (g ? C.pct(g.pct) + ' del precio' : sinCosto(p) ? 'Incompleta: falta el costo' : '') + '</span></div>' : '') +
        '<div class="cifra"><span class="rotulo">Vendió en 30 días</span><b>' + C.numero(vendidas30(p)) + '</b></div>' +
      '</section>' +
      C.pestanas('prod', [['stock', 'Stock'], ['precios', 'Precios'], ['movimientos', 'Movimientos'], ['datos', 'Datos']], vista.pestana) +
      '<div id="prod-pestana" role="tabpanel"></div>' +
    '</div>';
    C.pantalla({ titulo: p.nombre, activo: 'productos', html: html });
    pintarPestana(p);
  });

  // Propuesta: el producto que se unió a otro queda a la vista, eliminado, con el enlace al que se quedó
  function unidoHTML(p) {
    var q = p.estado === 'eliminado' && p.unidoA ? C.producto(p.unidoA) : null;
    if (!q) return '';
    var u = S().uniones.find(function (x) { return x.id === p.union; });
    return '<p class="aviso info">' + C.ic('copy', 'ic-16') + '<span><b>Se unió a <a href="#producto-' + e(q.id) + '">' + e(q.nombre) + '</a>' + (u ? ' ' + cuandoFue(u.fecha) : '') + '.</b> ' +
      'Su stock, sus ventas y sus compras están en ese producto' + (u ? '. Lo unió ' + e(C.persona(u.quien).nombre) : '') + '.</span></p>';
  }
  // Los que se unieron a este producto
  function unidosA(p) { return C.E.productos.filter(function (x) { return x.estado === 'eliminado' && x.unidoA === p.id; }); }

  C.fichaProducto = function (id, pestana) {
    fichaId = id; vista = { pestana: pestana || 'stock', sede: 'todas', mov: 'todas', movN: 30 };
    C.ir('producto-' + id);
  };

  function pintarPestana(p) {
    var cont = document.getElementById('prod-pestana');
    if (!cont) return;
    cont.setAttribute('aria-labelledby', 'tab-prod-' + vista.pestana);
    cont.innerHTML = ({ stock: pStock, precios: pPrecios, movimientos: pMovimientos, datos: pDatos })[vista.pestana](p);
    if (vista.pestana === 'datos') engancharFoto(p);
  }

  function pStock(p) {
    var sede = vista.sede;
    return '<div class="bloque">' +
      avisoPropuestos(C.ajustesPorAprobar().filter(function (a) { return a.p === p.id; }), true) +
      '<div class="bloque__enc">' + selectorSede('ver-sede-stock', sede, true) +
        '<span class="leyenda"><span class="estado aviso">' + C.ic('alert') + '<span>Quedan ' + D.pocoStock + ' o menos</span></span><span class="estado error">' + C.ic('ban') + '<span>Agotado</span></span></span></div>' +
      C.matriz({ p: p, valor: function (k) { return C.stockVar(p, k, sede); }, celda: function (k, n, etq) {
        var cls = n === 0 ? ' cero' : n <= D.pocoStock ? ' poco' : '';
        return '<button class="celda-stock' + cls + '" data-accion="celda-stock" data-id="' + p.id + '" data-clave="' + e(k) + '" aria-haspopup="dialog" aria-label="' + e((etq || p.nombre) + ': ' + n + (n === 0 ? ', agotado' : n <= D.pocoStock ? ', queda poco' : '')) + '">' +
          (n === 0 ? C.ic('ban') : n <= D.pocoStock ? C.ic('alert') : '') + C.numero(n) + '</button>';
      } }) +
      '<p class="suave chico" style="margin:0">Toque una casilla para ver cuánto hay en cada sede, su código, ajustarla o pasarla a otra sede.</p>' +
      separadasHTML(p, sede) + otrosLugaresHTML(p, sede) +
    '</div>';
  }
  // Ola 4: lo que separó un pedido de los canales y lo que hoy está en una feria se ven aparte.
  // El total de arriba no cambia: lo separado está dentro de él y lo de las ferias, fuera.
  function otrosLugaresHTML(p, sede) {
    var ped = porPedidos(p, null, sede), fer = enFerias(p, null);
    // Lo separado y lo que está en ferias se sigue contando aunque el plan ya no traiga los canales; solo el enlace se va
    return (ped ? '<p class="aviso info">' + C.ic('inbox', 'ic-16') + '<span><b>Separado por pedidos: ' + C.prendas(ped) + '.</b> ' + (ped === 1 ? 'Sigue' : 'Siguen') + ' en el stock de la sede hasta que el pedido se entregue. ' + dondeVer('pedidos', 'Ver los pedidos') + '</span></p>' : '') +
      (fer ? '<p class="aviso info">' + C.ic('tent', 'ic-16') + '<span><b>En ferias: ' + C.prendas(fer) + '.</b> ' + (fer === 1 ? 'Salió' : 'Salieron') + ' de sus sedes y no se ' + (fer === 1 ? 'cuenta' : 'cuentan') + ' en el stock de arriba. ' + dondeVer('ferias', 'Ver las ferias') + '</span></p>' : '');
  }
  // RF-CAT-08: lo propuesto que espera a otra persona, en el catálogo y en la ficha de cada producto.
  // Quien no ajusta stock ve solo lo que propuso él
  function misPropuestos(lista) { return C.yoPuedo('stock') ? lista : lista.filter(function (a) { return a.quien === yo(); }); }
  function avisoPropuestos(lista, deProducto) {
    lista = puedeProponer() ? misPropuestos(lista) : [];
    if (!lista.length) return '';
    var uno = lista.length === 1, a = lista[0];
    // A quien ajusta sin esperar a otro no se le dice que lo aprueba otra persona: lo suyo, si espera, lo aprueba él (EX-27)
    var otra = !ajustaDirecto();
    return '<p class="aviso info aviso-fila">' + C.ic('clock', 'ic-16') + '<span>' +
      (deProducto && uno ? 'Hay un ajuste propuesto: <b>' + e((a.cant > 0 ? '+' : '−') + Math.abs(a.cant) + (a.v ? ' de ' + C.etiquetaVariante(C.producto(a.p), a.v) : '') + ' en ' + C.sede(a.sede).nombre) + '</b>, por ' + e(primero(a.motivo)) + '. Lo propuso ' + e(a.quien === yo() ? 'usted' : C.persona(a.quien).corto) + '.'
        : uno ? 'Un ajuste de stock espera ' + (otra ? 'a que otra persona lo apruebe' : 'aprobación') + '.' : lista.length + ' ajustes de stock esperan ' + (otra ? 'a que otra persona los apruebe' : 'aprobación') + '.') +
      ' El stock no cambia hasta entonces.</span><a class="btn btn-2" href="#stock-ajustes">Revisar</a></p>';
  }
  // Ola 3: las prendas separadas siguen en el stock, pero la caja no las vende a otro cliente
  function separadasHTML(p, sede) {
    if (!C.separacionesCon) return '';
    var ss = C.separacionesCon(p.id, null, sede), n = C.reservado(p, null, sede);
    if (!ss.length) return '';
    // El nombre del cliente lleva a su separación solo si el plan trae las separaciones; si no, queda como texto
    return '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>' + (n === 1 ? '1 prenda está separada' : n + ' prendas están separadas') + ' para ' + ss.map(function (s) {
      var quien = e(C.cliente(s.cliente).nombre.split(' ')[0]);
      return C.abre('separacion-' + s.id) ? '<a class="enlace" href="#separacion-' + e(s.id) + '">' + quien + '</a>' : quien;
    }).join(', ') + '. Siguen en el stock, pero la caja no las vende a otro cliente.</span></p>';
  }

  function pPrecios(p) {
    var ve = veCosto(), puede = C.yoPuedo('productos'), g = ve ? C.ganancia(p.precio, p.costo) : null;
    var distintos = Object.keys(p.precios || {}).length;
    // El costado: el precio por mayor y las promociones solo salen si el plan las trae, y «Cómo se calcula», con el
    // costo. Si no queda nada, la pestaña va en una sola columna y no deja un hueco a la derecha
    var lado = mayorHTML(p) + promosHTML(p) +
      (!ve ? '' : '<section class="tarjeta bloque"><h2>Cómo se calcula</h2><p class="medio" style="margin:0">Lo que gana es el precio menos lo que le cuesta. El costo sale del promedio de sus compras: si la última vez pagó más, el costo sube un poco.</p></section>');
    return '<div' + (lado ? ' class="dos-col c1-precios"' : '') + '><div class="bloque">' +
      (puede ? '' : soloLeeHTML('Usted ve los precios. Los cambia', 'productos')) +
      '<section class="tarjeta bloque"><h2>Precio de venta</h2><div class="fila-campos">' +
        '<div class="campo"><label for="pp-precio">Precio</label><input class="control control-monto" id="pp-precio" inputmode="decimal" value="' + e(C.soles(p.precio)) + '" data-cambio="prod-precio" data-id="' + p.id + '" data-campo="precio"' + (puede ? '' : ' disabled') + '><span class="campo__nota">Con IGV incluido.</span></div>' +
        // RF-CAT-09: el costo no se cambia sin decir por qué. Al cambiarlo se pide el motivo y queda en su historia
        (ve ? '<div class="campo"><label for="pp-costo">Le cuesta</label><input class="control control-monto" id="pp-costo" inputmode="decimal" value="' + (sinCosto(p) ? '' : e(C.soles(p.costo))) + '" placeholder="' + e(C.soles(0)) + '" data-cambio="prod-costo" data-id="' + p.id + '"' + (puede ? '' : ' disabled') + '>' +
          (sinCosto(p) ? POR_COMPLETAR : '<span class="campo__nota">Promedio de sus compras. Se rehace con cada compra. Si lo cambia aquí, le pedimos el motivo.</span>') + '</div>' : '') +
        minimoHTML(p, puede) +
      '</div>' +
      (g ? '<p class="ganancia" style="margin:0">' + C.ic(g.monto > 0 ? 'trending-up' : 'alert') + '<span>' + (g.monto > 0 ? 'Gana <b class="num">' + C.soles(g.monto) + '</b> por prenda, el ' + C.pct(g.pct) + ' del precio.' : 'Le cuesta más de lo que la vende.') + '</span></p>'
        : ve && sinCosto(p) ? '<p class="aviso" style="margin:0">' + C.ic('alert', 'ic-16') + '<span>Esta prenda llegó sin costo. Hasta que lo complete, su ganancia se muestra incompleta aquí y en los reportes.</span></p>' : '') +
      '</section>' +
      (p.ejes.length ? '<section class="tarjeta bloque"><div class="bloque__enc"><h2>Precio distinto para algunas tallas o colores</h2>' + (distintos ? '<span class="etiqueta">' + distintos + (distintos === 1 ? ' distinto' : ' distintos') + '</span>' : '') + '</div>' +
        '<p class="medio" style="margin:0">Por ejemplo, la talla XL más cara. Deje vacío para cobrar ' + C.soles(p.precio) + '.</p>' +
        C.matriz({ p: p, valor: function (k) { return (p.precios || {})[k]; }, entrada: 'precio-var', attrs: 'data-id="' + p.id + '"', leer: !puede, totales: false, decimal: true,
          placeholder: C.numero(p.precio), formato: function (n) { return n.toFixed(2); } }) +
      '</section>' : '') + (ve ? costosHTML(p) : '') + historiaPrecioHTML(p) +
      '</div>' + (lado ? '<aside class="bloque">' + lado + '</aside>' : '') + '</div>';
  }

  /* Propuesta: el precio mínimo del producto (C.precioMinimo). La caja lo pide si la regla «Precio mínimo por producto»
     (pdv.js) está prendida, y el precio no se baja de él, ni a mano ni en lote */
  function reglaMinimo() { var hay = D.reglas.some(function (g) { return g.items.some(function (it) { return it.id === 'precio-minimo'; }); }); return hay ? C.regla('precio-minimo') : null; }
  function minimoHTML(p, puede) {
    var min = C.precioMinimo(p.id), r = reglaMinimo(), reglas = C.rutaSinPermiso('ajustes-reglas') ? 'Reglas de su tienda' : '<a href="#ajustes-reglas">Reglas de su tienda</a>';
    return '<div class="campo"><label for="pp-minimo">Precio mínimo</label><input class="control control-monto" id="pp-minimo" inputmode="decimal" autocomplete="off" value="' + (min ? e(C.soles(min)) : '') + '" placeholder="Sin mínimo" data-cambio="prod-minimo" data-id="' + e(p.id) + '"' + (puede ? '' : ' disabled') + '>' +
      '<span class="campo__msg" id="pp-minimo-msg" aria-live="polite"></span>' +
      '<span class="campo__nota">' + (r == null ? 'No se vende por menos que esto.' : r === 'no' ? 'Hoy la caja no lo pide: se prende en ' + reglas + '.' : 'Por menos, la caja pide ' + (C.conPin('autoriza') ? 'un PIN' : 'un visto bueno') + '.') + ' <span class="etiqueta">Propuesta</span></span></div>';
  }
  // Propuesta: cada cambio del precio y del precio mínimo, con el antes, el después, quién y cuándo. Lo programado va arriba
  function historiaPrecioHTML(p) {
    var x = S(), ve = veCosto(), h = (p.historiaPrecio || []).slice().reverse();
    var prog = x.lotes.filter(function (l) { return l.situacion === 'programado'; }).map(function (l) { return { l: l, c: l.cambios.find(function (c) { return c.p === p.id; }) }; }).filter(function (y) { return y.c; });
    var gana = function (a, d) { var ga = C.ganancia(a, p.costo), gd = C.ganancia(d, p.costo); return ve && ga && gd ? ' Con el costo de hoy, la ganancia por prenda pasa de ' + C.soles(ga.monto) + ' a ' + C.soles(gd.monto) + '.' : ''; };
    return '<section class="tarjeta bloque" aria-labelledby="t-hprecio"><h2 id="t-hprecio">Historia del precio</h2>' +
      prog.map(function (y) {
        return '<p class="aviso info" style="margin:0">' + C.ic('calendar-clock', 'ic-16') + '<span><b>Desde el ' + C.fecha(y.l.desde) + ' pasa a ' + C.soles(y.c.despues.precio) + '.</b> ' +
          'Lo programó ' + e(C.persona(y.l.quien).nombre) + ' en un cambio en lote: ' + e(textoLote(y.l)) + '.</span></p>';
      }).join('') +
      (h.length ? '<ol class="hechos">' + h.map(function (y) {
        var l = y.lote ? x.lotes.find(function (k) { return k.id === y.lote; }) : null, min = y.tipo === 'minimo';
        var que = !min ? 'De ' + C.soles(y.antes) + ' a ' + C.soles(y.despues) : y.despues == null ? 'Quitó el precio mínimo, que era ' + C.soles(y.antes)
          : y.antes == null ? 'Precio mínimo: ' + C.soles(y.despues) : 'Precio mínimo: de ' + C.soles(y.antes) + ' a ' + C.soles(y.despues);
        return '<li><span class="suave">' + C.diaHora(y.fecha) + '</span><span><b class="peso">' + que + '</b>' + (l ? ', en un cambio en lote: ' + e(textoLote(l)) : '') + '.<br>' +
          '<span class="suave chico">' + e(C.persona(y.quien).nombre) + '.' + (min ? '' : gana(y.antes, y.despues)) + '</span></span></li>';
      }).join('') + '</ol>'
      : '<p class="medio" style="margin:0">Nadie cambió este precio todavía. Cuando lo cambie, aquí queda el antes, el después, quién y cuándo.</p>') +
    '</section>';
  }

  /* Ola 3: el precio por mayor de este producto. Viene con las promociones del plan, y lo que el plan no trae no
     aparece (cambio del 8-dic-2026): sin ellas no sale esta sección, ni candado ni enlace a los planes. El precio
     por mayor que el producto ya tenía queda guardado como está; la caja no lo aplica (tienda.js, C.mejorPrecio) */
  function mayorHTML(p) {
    if (!C.tieneFuncion('promos')) return '';
    var m = mayorDe(p), quitado = p.mayor && !m ? p.mayor : null, puede = C.yoPuedo('productos');
    if (!puede) return '<section class="tarjeta bloque"><h2>Precio por mayor</h2><p class="medio" style="margin:0">' + (m ? 'Desde ' + C.prendas(m.desde) + ' del mismo modelo, ' + C.soles(m.precio) + ' cada una.' : 'Este producto no tiene precio por mayor.') + '</p></section>';
    return '<section class="tarjeta bloque"><div class="bloque__enc"><h2>Precio por mayor</h2>' + (m ? '<span class="etiqueta">Activo</span>' : '') + '</div>' +
      '<p class="medio" style="margin:0">La caja lo aplica sola cuando el cliente lleva esa cantidad del mismo modelo, en cualquier talla y color.</p>' +
      '<div class="fila-campos">' +
        '<div class="campo"><label for="pm-desde">Desde</label><span class="control-pct"><input class="control mono" id="pm-desde" inputmode="numeric" value="' + (m ? m.desde : '') + '" placeholder="6" data-cambio="prod-mayor" data-id="' + p.id + '"><span>prendas</span></span></div>' +
        '<div class="campo"><label for="pm-precio">Cada una a</label><input class="control control-monto" id="pm-precio" inputmode="decimal" value="' + (m ? e(C.soles(m.precio)) : '') + '" placeholder="' + e(C.soles(p.precio)) + '" data-cambio="prod-mayor" data-id="' + p.id + '"></div>' +
      '</div><div id="pm-msg" aria-live="polite"></div>' +
      (m ? '<button class="enlace" data-accion="quitar-mayor" data-id="' + p.id + '" style="align-self:flex-start">' + C.ic('x', 'ic-16') + 'Quitar el precio por mayor</button>' : '') +
      (quitado ? '<p class="suave chico" style="margin:0">Antes: desde ' + C.prendas(quitado.desde) + ', ' + C.soles(quitado.precio) + ' cada una.' + (quitado.quito ? ' Lo quitó ' + quienCuando(quitado.quito.quien, quitado.quito.fecha) + '.' : '') + '</p>' : '') +
    '</section>';
  }
  // RF-CAT-09: cada corrección del costo, con el antes, el después, quién, cuándo y por qué
  function costosHTML(p) {
    var h = (p.costos || []).slice().reverse();
    return '<section class="tarjeta bloque" aria-labelledby="t-costos"><h2 id="t-costos">Historia del costo</h2>' +
      (h.length ? '<ol class="hechos">' + h.map(function (c) {
        var ga = C.ganancia(p.precio, c.antes), gd = C.ganancia(p.precio, c.despues);
        return '<li><span class="suave">' + C.diaHora(c.fecha) + '</span><span><b class="peso">' + (c.antes > 0 ? 'De ' + C.soles(c.antes) + ' a ' + C.soles(c.despues) : 'Se completó: ' + C.soles(c.despues)) + '</b>, ' + e(primero(c.motivo)) + (c.nota ? ': ' + e(c.nota) : '') + '.<br>' +
          '<span class="suave chico">' + e(C.persona(c.quien).nombre) + '. ' + (ga && gd ? 'Con el precio de hoy, la ganancia por prenda pasó de ' + C.soles(ga.monto) + ' a ' + C.soles(gd.monto) + '.' : gd ? 'Con el precio de hoy, gana ' + C.soles(gd.monto) + ' por prenda.' : '') + '</span></span></li>';
      }).join('') + '</ol>'
      : '<p class="medio" style="margin:0">Nadie corrigió este costo a mano. Si lo cambia, aquí queda el antes, el después, quién lo hizo, cuándo y por qué.</p>') +
    '</section>';
  }
  function promosHTML(p) {
    var t = C.tienda ? C.tienda() : null;
    if (!t || !C.tieneFuncion('promos')) return '';
    var ps = t.promos.filter(function (pr) {
      var k = C.estadoPromo(pr).clave, x = pr.en.split(':');
      return (k === 'vigente' || k === 'programada') && (x[0] === 'cat' ? x[1] === p.cat : x[1] === p.id);
    });
    if (!ps.length) return '';
    return '<section class="tarjeta bloque"><h2>Promociones</h2><div>' + ps.map(function (pr) {
      return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(pr.nombre) + '</b><span class="suave chico">' + e(C.estadoPromo(pr).t) + '</span></span></div>';
    }).join('') + '</div>' + dondeVer('promociones', C.ic('tag', 'ic-16') + 'Ver las promociones') + '</section>';
  }

  /* Los movimientos de stock: de un producto (su ficha) o de toda la tienda («Movimientos de stock», propuesta).
     Cada uno: { fecha, texto, enlace, clave, sede, cant (+ entra, − sale), p, tipo, quien, doc }. «enlace» es el de la
     ficha (ventas y compras); «doc» lleva a lo que lo originó, también cuando lo dejó otro módulo */
  function movimientosDe(soloId) {
    var lista = [], prov = function (c) { return C.proveedor(c.prov).nombre.split(' ').slice(0, 2).join(' '); };
    // Un servicio que vende la caja (la comisión de la tarjeta, pdv.js) no tiene stock: su línea no es un movimiento
    var es = function (id) { var p = C.producto(id); return (!soloId || id === soloId) && !(p && p.servicio); };
    var enHistorial = function (x, empieza) { return (x.historial || []).filter(function (h) { return String(h.texto).indexOf(empieza) === 0; }).pop() || null; };
    C.E.ventas.forEach(function (v) {
      v.lineas.forEach(function (l) {
        if (!es(l.p)) return;
        lista.push({ fecha: v.fecha, texto: 'Venta ' + v.id, enlace: 'venta-' + v.id, clave: l.v, sede: v.sede, cant: -l.cant, p: l.p, tipo: 'venta', quien: v.vendedor || null, doc: 'venta-' + v.id });
        if (v.anulada) {
          var h = v.historial.filter(function (x) { return /^Anulada/.test(x.texto); }).pop();
          lista.push({ fecha: h ? h.fecha : v.fecha, texto: 'Anuló la venta ' + v.id, enlace: 'venta-' + v.id, clave: l.v, sede: v.sede, cant: l.cant, p: l.p, tipo: 'venta', quien: h && h.quien || null, doc: 'venta-' + v.id });
        }
      });
      (v.devoluciones || []).forEach(function (d) {
        var l = v.lineas[d.linea];
        if (l && es(l.p)) lista.push({ fecha: d.fecha, texto: 'Devolución de ' + v.id, enlace: 'venta-' + v.id, clave: l.v, sede: v.sede, cant: d.cant, p: l.p, tipo: 'devolucion', quien: d.quien || null, doc: 'venta-' + v.id });
      });
    });
    C.E.compras.forEach(function (c) {
      if (c.ingreso !== 'hecho') return;
      var ing = enHistorial(c, 'Ingresó'), anu = c.anulada ? enHistorial(c, 'Anulada') : null, doc = (c.importada ? 'importacion-' : 'compra-') + c.id;
      c.lineas.forEach(function (l, i) {
        if (!es(l.p)) return;
        var llega = c.recibido ? c.recibido[i] : l.cant;
        Object.keys(llega || {}).forEach(function (k) {
          if (!+llega[k]) return;
          lista.push({ fecha: c.fechaIngreso || c.fecha + 3600000, texto: 'Compra a ' + prov(c), largo: 'Compra a ' + C.proveedor(c.prov).nombre, enlace: 'compra-' + c.id, clave: k, sede: c.sede, cant: +llega[k], p: l.p, tipo: 'compra', quien: ing && ing.quien || null, doc: doc });
          if (c.anulada) lista.push({ fecha: c.historial[c.historial.length - 1].fecha, texto: 'Anuló la compra a ' + prov(c), largo: 'Anuló la compra a ' + C.proveedor(c.prov).nombre, enlace: 'compra-' + c.id, clave: k, sede: c.sede, cant: -llega[k], p: l.p, tipo: 'compra', quien: anu && anu.quien || null, doc: doc });
        });
      });
    });
    C.E.ajustes.forEach(function (a) {
      if (es(a.p)) lista.push({ fecha: a.fecha, texto: a.motivo, clave: a.v, sede: a.sede, cant: a.cant, p: a.p, tipo: tipoDeAjuste(a.motivo), quien: a.quien || null, doc: docDeAjuste(a) });
    });
    return lista.sort(function (a, b) { return b.fecha - a.fecha; });
  }
  function movimientos(p) { return movimientosDe(p.id); }
  // Propuesta: merma y consumo interno se reconocen por su motivo, también si el ajuste lo aprobó otra persona («Ajuste: …»)
  function grupoDeMotivo(motivo) {
    var t = C.norm(String(motivo || '')).replace(/^ajuste: /, '');
    return D.gruposAjuste.find(function (g) { return g.motivos.some(function (m) { return C.norm(m) === t; }); }) || null;
  }
  // El tipo de un movimiento que no es venta ni compra: por su motivo o por cómo empieza el texto que dejó otro módulo
  function tipoDeAjuste(motivo) {
    var g = grupoDeMotivo(motivo);
    if (g) return g.id;
    var t = D.tiposMovimiento.find(function (k) { return (k.empieza || []).some(function (x) { return String(motivo).indexOf(x) === 0; }); });
    return t ? t.id : 'ajuste';
  }
  function tipoMov(id) { return D.tiposMovimiento.find(function (k) { return k.id === id; }) || D.tiposMovimiento[D.tiposMovimiento.length - 1]; }
  // Adónde lleva un movimiento que no es venta ni compra: el traslado, el conteo o la orden que lo dejó; si no, su producto
  function docDeAjuste(a) {
    var m = String(a.motivo || ''), r = null;
    D.enlacesMovimiento.some(function (x) { var k = m.match(new RegExp(x[0])); if (k) r = x[1].replace('$1', k[1] || ''); return !!k; });
    return r || (a.aprobo ? 'stock-ajustes' : 'producto-' + a.p);
  }
  /* Propuesta: los movimientos de stock de toda la tienda, para «Movimientos de stock» y para otros módulos.
     filtro (todo opcional): { p, sede, tipo, desde, hasta } (desde y hasta en ms, hasta sin incluir).
     Cada uno: { fecha, tipo, texto, doc, p, clave, sede, cant, quien, costo }. «costo» es al costo promedio de hoy;
     quien lo muestra pregunta antes C.veCosto() */
  C.movimientosStock = function (filtro) {
    var f = filtro || {};
    return movimientosDe(f.p || null).filter(function (m) {
      return m.cant && (!f.sede || f.sede === 'todas' || m.sede === f.sede) && (!f.tipo || f.tipo === 'todos' || m.tipo === f.tipo) &&
        (f.desde == null || m.fecha >= f.desde) && (f.hasta == null || m.fecha < f.hasta);
    }).map(function (m) {
      var p = C.producto(m.p);
      return { fecha: m.fecha, tipo: m.tipo, texto: m.largo || m.texto, doc: m.doc, p: m.p, clave: m.clave, sede: m.sede, cant: m.cant, quien: m.quien, costo: p && p.costo > 0 ? r2(Math.abs(m.cant) * p.costo) : null };
    });
  };
  /* Propuesta: los asientos de la merma y del consumo interno, para «Asientos del día» (reportes.js los suma si existe).
     La prenda sale del stock a su costo promedio de hoy y va a la cuenta de su grupo (D.gruposAjuste). Si vuelve (un
     ajuste que suma), el asiento lo revierte. desde y hasta en ms, hasta sin incluir. Las cuentas las confirma un contador */
  C.asientosStock = function (desde, hasta) {
    var K = D.cuentas;
    return C.E.ajustes.filter(function (a) { return a.fecha >= desde && a.fecha < hasta; }).map(function (a) {
      var g = grupoDeMotivo(a.motivo), p = C.producto(a.p);
      if (!g || !p || !(p.costo > 0) || !a.cant || !K[g.cuenta]) return null;
      var m = r2(Math.abs(a.cant) * p.costo), sale = a.cant < 0;
      return { fecha: a.fecha, t: g.t + ': ' + nombreVariante(p, a.v) + ', ' + C.prendas(Math.abs(a.cant)), ruta: 'producto-' + p.id,
        lineas: sale ? [[K[g.cuenta], m, 0], [K.mercaderia, 0, m]] : [[K.mercaderia, m, 0], [K[g.cuenta], 0, m]], revierte: sale ? '' : 'la ' + primero(g.t) + ' de ' + p.nombre };
    }).filter(Boolean);
  };
  function pMovimientos(p) {
    var todos = movimientos(p), lista = todos.filter(function (m) { return vista.mov === 'todas' || m.clave === vista.mov; });
    var entra = lista.filter(function (m) { return m.cant > 0; }).reduce(function (a, m) { return a + m.cant; }, 0);
    var sale = lista.filter(function (m) { return m.cant < 0; }).reduce(function (a, m) { return a - m.cant; }, 0);
    return '<div class="bloque">' +
      '<div class="bloque__enc">' + (p.ejes.length ? '<div class="campo" style="min-width:240px"><label for="mov-var">Talla y color</label><select class="control" id="mov-var" data-cambio="mov-var" data-id="' + p.id + '"><option value="todas">Todas</option>' +
        C.variantes(p).map(function (v) { return '<option value="' + e(v.clave) + '"' + (vista.mov === v.clave ? ' selected' : '') + '>' + e(C.etiquetaVariante(p, v.clave)) + '</option>'; }).join('') + '</select></div>' : '<span></span>') +
        '<p class="medio" style="margin:0">Entraron <b class="num" style="color:var(--correcto)">' + C.numero(entra) + '</b> y salieron <b class="num">' + C.numero(sale) + '</b>.</p></div>' +
      (lista.length ? '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Qué pasó</th><th>Talla y color</th><th>Sede</th><th class="der">Cantidad</th></tr></thead><tbody>' +
        lista.slice(0, vista.movN).map(function (m) {
          return '<tr><td class="num" style="font-size:var(--t-small)">' + C.fecha(m.fecha) + ' ' + C.hora(m.fecha) + '</td>' +
            // La compra importada lleva a su importación («doc»): sin esa pantalla en el plan, el movimiento queda sin enlace
            '<td>' + (m.enlace && C.abre(m.doc || m.enlace) ? '<a href="#' + m.enlace + '">' + e(m.texto) + '</a>' : e(m.texto)) + '</td>' +
            '<td>' + e(C.etiquetaVariante(p, m.clave) || 'Única') + '</td><td>' + e(C.sede(m.sede).nombre) + '</td>' +
            '<td class="der num peso" style="color:' + (m.cant > 0 ? 'var(--correcto)' : 'var(--tinta)') + '">' + (m.cant > 0 ? '+' : '−') + C.numero(Math.abs(m.cant)) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        (lista.length > vista.movN ? '<div class="paginas"><span>' + vista.movN + ' de ' + lista.length + '</span><button class="enlace" data-accion="mov-mas" data-id="' + p.id + '">Ver 30 más</button></div>' : '') + '</div>'
        : C.vacio({ icono: 'history', titulo: 'Sin movimientos', texto: 'Aquí aparece cada venta, compra y ajuste de esta talla y color.' })) +
      // Propuesta: el mismo producto en «Movimientos de stock», con quién hizo cada uno y su tipo
      (C.existeRuta('movimientos') ? '<button class="enlace" data-accion="mov-ver-todos" data-id="' + e(p.id) + '" style="align-self:flex-start">' + C.ic('list', 'ic-16') + 'Ver en Movimientos de stock</button>' : '') +
    '</div>';
  }

  function pDatos(p) {
    // Los datos los cambia quien tiene el permiso de productos; los demás los ven, como los precios
    var descr = C.E.atributos.filter(function (a) { return !a.separa; }), puede = C.yoPuedo('productos'), no = puede ? '' : ' disabled';
    return '<div class="dos-col dos-col-par"><div class="bloque">' +
      '<section class="tarjeta bloque"><h2>Datos del producto</h2>' +
        (puede ? '' : soloLeeHTML('Usted ve los datos. Los cambia', 'productos')) +
        '<div class="campo"><label for="pd-nombre">Nombre</label><input class="control" id="pd-nombre" value="' + e(p.nombre) + '" data-cambio="prod-dato" data-id="' + p.id + '" data-campo="nombre"' + no + '></div>' +
        '<div class="fila-campos"><div class="campo"><label for="pd-cat">Categoría</label><select class="control" id="pd-cat" data-cambio="prod-dato" data-id="' + p.id + '" data-campo="cat"' + no + '>' +
          D.categorias.map(function (c) { return '<option value="' + c.id + '"' + (p.cat === c.id ? ' selected' : '') + '>' + e(c.nombre) + '</option>'; }).join('') + '</select></div>' +
          '<div class="campo"><label for="pd-codigo">Código</label><input class="control mono" id="pd-codigo" value="' + e(p.codigo) + '" data-cambio="prod-dato" data-id="' + p.id + '" data-campo="codigo"' + no + '></div></div>' +
        '<div class="fila-campos">' + descr.map(function (a) {
          return '<div class="campo"><label for="pd-' + a.id + '">' + e(a.nombre) + '</label><select class="control" id="pd-' + a.id + '" data-cambio="prod-desc" data-id="' + p.id + '" data-a="' + a.id + '"' + no + '><option value="">Sin elegir</option>' +
            a.valores.filter(function (v) { return v.activo || (p.datos && p.datos[a.id] === v.nombre); }).map(function (v) { return '<option' + (p.datos && p.datos[a.id] === v.nombre ? ' selected' : '') + '>' + e(v.nombre) + '</option>'; }).join('') + '</select></div>';
        }).join('') + '</div>' +
        // Propuesta: los campos a su medida de la ficha del producto (personalizar.js). Quien no cambia productos solo los ve
        (C.camposFichaHTML ? C.camposFichaHTML('producto', p.id, { soloVer: !puede }) : '') +
        (puede ? '<p class="suave chico" style="margin:0">Cada cambio se guarda solo.</p>' : '') +
        // Propuesta: los productos repetidos que se unieron a este
        (unidosA(p).length ? '<p class="suave chico" style="margin:0">Se le ' + (unidosA(p).length === 1 ? 'unió ' : 'unieron ') + unidosA(p).map(function (x) { return '<a href="#producto-' + e(x.id) + '">' + e(x.nombre) + '</a>'; }).join(', ') +
          '. Sus etiquetas siguen sirviendo en la caja.</p>' : '') +
      '</section>' +
      nivelHTML(p) +
      '</div><div class="bloque">' + fotoHTML(p) + barrasHTML(p) + '</div></div>';
  }
  // Propuesta: la foto se agrega o se cambia desde la ficha. «Sin foto», en el catálogo, junta los que no tienen
  function fotoHTML(p) {
    var puede = C.yoPuedo('productos');
    return '<section class="tarjeta bloque" aria-labelledby="t-pfoto"><h2 id="t-pfoto">Foto</h2><div class="pr-foto">' +
      (puede ? '<label class="soltar foto-producto pr-foto__caja" id="pr-foto-caja" for="pr-foto">' : '<span class="soltar foto-producto pr-foto__caja">') +
        (p.foto ? '<img src="' + e(p.foto) + '" alt="Foto de ' + e(p.nombre) + '">' : C.ic('image', 'ic-28')) +
        (puede ? '<input type="file" id="pr-foto" accept="image/*" data-cambio="pr-foto" data-id="' + e(p.id) + '" aria-label="' + (p.foto ? 'Cambiar la foto' : 'Agregar una foto') + '"></label>' : '</span>') +
      '<span class="pr-foto__texto"><span class="medio">' + (p.foto ? 'Con foto, quien vende reconoce la prenda más rápido.' : 'Todavía no tiene foto. Con foto, quien vende la reconoce más rápido en la caja.') + '</span>' +
        (puede ? '<span class="suave chico">Toque el cuadro o suelte una imagen. Se achica en este equipo.</span>' +
          (p.foto ? '<button class="enlace" data-accion="pr-foto-quitar" data-id="' + e(p.id) + '">' + C.ic('x', 'ic-16') + 'Quitar la foto</button>' : '') : '') +
      '</span></div></section>';
  }
  function engancharFoto(p) {
    var caja = document.getElementById('pr-foto-caja');
    if (!caja) return;
    caja.ondragover = function (ev) { ev.preventDefault(); caja.classList.add('encima'); };
    caja.ondragleave = function () { caja.classList.remove('encima'); };
    caja.ondrop = function (ev) { ev.preventDefault(); caja.classList.remove('encima'); if (ev.dataTransfer.files[0]) ponerFoto(p, ev.dataTransfer.files[0]); };
  }
  function ponerFoto(p, f) {
    if (!C.yoPuedo('productos')) return;
    achicarFoto(f, function (url) {
      var antes = p.foto || null;
      p.foto = url;
      C.guardar(); C.resolver();
      C.aviso((antes ? 'Cambió' : 'Agregó') + ' la foto de ' + p.nombre + '.', { icono: 'image', boton: 'Deshacer', fn: function () { p.foto = antes; C.guardar(); C.resolver(); } });
    });
  }
  // RF-CAT-01: el nivel (sin tallas ni colores, solo talla, solo color, o talla y color) se cambia aunque ya haya stock
  function nivelHTML(p) {
    var puede = C.yoPuedo('productos'), hay = C.stockTotal(p);
    var conColor = p.ejes.some(function (x) { return C.atributo(x.a).tipo === 'color'; });
    var sube = puede && p.ejes.length < 2;
    return '<section class="tarjeta bloque"><div class="bloque__enc"><h2>Tallas y colores</h2>' +
        (p.ejes.length && puede ? '<button class="btn btn-2" data-accion="agregar-valor-prod" data-id="' + p.id + '">' + C.ic('plus') + 'Agregar</button>' : '') + '</div>' +
      (p.ejes.length ? p.ejes.map(function (eje) {
          return '<div class="bloque" style="gap:8px"><span class="rotulo">' + e(C.atributo(eje.a).nombre) + '</span><div class="valores">' + eje.v.map(function (v) { return '<span class="valor">' + C.valorHTML(eje.a, v) + '</span>'; }).join('') + '</div></div>';
        }).join('') : '<p class="medio" style="margin:0">Es uno solo: no lleva talla ni color.</p>') +
      (sube ? '<div class="c1-nivel"><a class="btn btn-2" href="#nivel-' + e(p.id) + '">' + C.ic('layers') + (!p.ejes.length ? 'Separar por talla o color' : conColor ? 'Separar también por talla' : 'Separar también por color') + '</a>' +
        '<span class="suave chico">' + (hay ? 'Tiene ' + C.prendas(hay) + ' en stock: al separar, le pedimos repartirlas.' : 'No tiene stock: se separa sin repartir nada.') + '</span></div>' : '') +
    '</section>';
  }
  // RF-CAT-05: el código de barras que la prenda ya trae de fábrica, al lado del de la tienda
  function barrasHTML(p) {
    var puede = C.yoPuedo('productos'), vs = C.variantes(p), con = vs.filter(function (v) { return barrasFab(p, v.clave); }).length;
    return '<section class="tarjeta bloque" id="pr-barras"><div class="bloque__enc"><h2>Códigos de barras</h2><span class="botones">' +
        (puede ? '<button class="btn btn-2" data-accion="leer-barras" data-id="' + p.id + '" aria-haspopup="dialog">' + C.ic('camera') + 'Leer con la cámara</button>' : '') +
        '<button class="btn btn-2" data-accion="imprimir-etiquetas" data-id="' + p.id + '">' + C.ic('printer') + 'Imprimir etiquetas</button></span></div>' +
      '<p class="medio" style="margin:0">Cada talla y color tiene el de su tienda, que empieza con 20 y sale en sus etiquetas. Si la prenda ya trae uno de fábrica, guárdelo: no hace falta pegarle etiqueta.</p>' +
      '<div class="lista-simple">' + vs.map(function (v, i) {
        var fab = barrasFab(p, v.clave), etq = C.etiquetaVariante(p, v.clave) || 'Única';
        return '<div class="c1-barras"><span class="c1-barras__que"><b class="peso">' + e(etq) + '</b><span class="mono suave chico">' + e(C.codigoVariante(p, v.clave)) + '</span>' +
            '<span class="suave chico">De su tienda: <span class="mono">' + C.barras(p, v.clave) + '</span></span>' +
            // Propuesta: los otros códigos de fábrica de esta talla y color
            masActivos(p, v.clave).map(function (y) {
              return '<span class="suave chico">Otro de fábrica: <span class="mono">' + e(y.c) + '</span>' + (y.prov ? ', de ' + e(C.proveedor(y.prov).nombre) : '') +
                (puede ? ' <button class="enlace chico" data-accion="pr-quitar-codigo" data-id="' + e(p.id) + '" data-clave="' + e(v.clave) + '" data-c="' + e(y.c) + '" aria-label="Quitar el código ' + e(y.c) + '">Quitar</button>' : '') + '</span>';
            }).join('') + '</span>' +
          '<span class="c1-barras__fab"><label class="suave chico" for="cb-' + i + '">De fábrica</label>' +
            (puede ? '<input class="control mono" id="cb-' + i + '" inputmode="numeric" autocomplete="off" value="' + e(fab) + '" placeholder="Sin código" data-cambio="prod-barras" data-id="' + p.id + '" data-clave="' + e(v.clave) + '">'
              : '<span class="mono" id="cb-' + i + '">' + (fab ? e(fab) : C.falta) + '</span>') + '</span>' +
          '<span class="campo__msg c1-barras__msg" aria-live="polite"></span></div>';
      }).join('') + '</div>' +
      '<p class="suave chico" style="margin:0"><span id="cb-cuenta">' + cuentaBarras(p) + '</span>' +
        (puede ? ' Escríbalo, léalo con su lector tocando la casilla o use la cámara del celular.' : '') + '</p>' +
      // Propuesta: la misma prenda con el código de otro proveedor
      (puede ? '<div class="pr-mas"><button class="enlace" data-accion="pr-otro-codigo" data-id="' + e(p.id) + '" aria-haspopup="dialog">' + C.ic('plus', 'ic-16') + 'Agregar otro código de fábrica</button>' +
        '<span class="etiqueta">Propuesta</span></div>' : '') +
    '</section>';
  }
  // Propuesta: otro código de fábrica para la misma talla y color, por ejemplo si llega de otro proveedor con el suyo.
  // Se revisa igual que el primero: un código es de una sola prenda
  function abrirOtroCodigo(p) {
    var vs = C.variantes(p), est = { clave: vs[0].clave };
    C.panel({
      titulo: 'Otro código de fábrica',
      html: '<p class="medio" style="margin:0">Si la misma prenda le llega de otro proveedor con su propio código, guárdelo aquí. La caja y el buscador la encuentran con cualquiera de los dos.</p>' +
        (p.ejes.length ? '<div class="campo"><label for="oc-var">Talla y color</label><select class="control" id="oc-var">' + vs.map(function (v) {
          return '<option value="' + e(v.clave) + '">' + e(C.etiquetaVariante(p, v.clave)) + '</option>'; }).join('') + '</select></div>' : '') +
        '<div class="campo"><label for="oc-c">Código de barras</label><input class="control mono" id="oc-c" inputmode="numeric" autocomplete="off" data-foco placeholder="Escríbalo o léalo con su lector">' +
          '<span class="campo__msg" id="oc-msg" aria-live="polite"></span></div>' +
        '<div class="campo"><label for="oc-prov">¿De qué proveedor? <span class="suave">(opcional)</span></label><select class="control" id="oc-prov"><option value="">No lo sé</option>' +
          C.proveedores().map(function (x) { return '<option value="' + e(x.id) + '">' + e(x.nombre) + '</option>'; }).join('') + '</select></div>',
      pie: '<button class="btn btn-principal" id="oc-ok">' + C.ic('check') + 'Guardar el código</button>',
      alMontar: function (el) {
        var c = el.querySelector('#oc-c'), msg = el.querySelector('#oc-msg'), sv = el.querySelector('#oc-var');
        var limpiar = function () { msg.innerHTML = ''; c.removeAttribute('aria-invalid'); };
        if (sv) sv.addEventListener('change', function () { est.clave = sv.value; limpiar(); });
        c.addEventListener('input', limpiar);
        el.querySelector('#oc-ok').addEventListener('click', function () {
          var v = c.value.replace(/[\s-]+/g, ''), prob = !v ? 'Escriba el código o léalo con su lector.' : problemaBarras(v, p, est.clave);
          if (!prob) { var d = C.varianteDeBarras(v); if (d && d.p.id === p.id && d.clave === est.clave) prob = 'Esta talla y color ya tiene ese código.'; }
          c.value = v;
          if (prob) { c.setAttribute('aria-invalid', 'true'); msg.innerHTML = '<span class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(prob) + '</span></span>'; c.focus(); return; }
          var y = { c: v, prov: el.querySelector('#oc-prov').value || null, quien: yo(), fecha: C.ahora(), estado: 'activo' }, k = est.clave;
          masDe(p, k).push(y);
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Guardado: ' + v + ' también es de ' + (C.etiquetaVariante(p, k) || p.nombre) + '.', { icono: 'barcode', boton: 'Deshacer', fn: function () {
            var l = masDe(p, k); if (l.indexOf(y) >= 0) l.splice(l.indexOf(y), 1); C.guardar(); C.resolver();
          } });
        });
      }
    });
  }
  function cuentaBarras(p) {
    var vs = C.variantes(p), con = vs.filter(function (v) { return barrasFab(p, v.clave); }).length;
    return con ? con + ' de ' + vs.length + ' con código de fábrica.' : vs.length === 1 ? 'Todavía no tiene código de fábrica.' : 'Ninguna tiene código de fábrica todavía.';
  }
  function pintarCuentaBarras(p) { var c = document.getElementById('cb-cuenta'); if (c) c.textContent = cuentaBarras(p); }
  function ponerBarras(p, k, v) { p.barrasFabrica = p.barrasFabrica || {}; p.barrasFabrica[k] = v || ''; }
  // Un código de 13 números con su dígito de control, como el que trae la etiqueta de fábrica.
  // Es lo que «lee» la cámara de la maqueta: sale del producto y de la talla, y no se repite
  function barrasLeidas(p, clave) {
    var base, n = 0, de;
    do {
      var t = p.id + '|' + clave + '|' + n++, h = 0, i;
      for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000000000;
      base = D.barrasLeidasEmpiezan + String(h).padStart(12 - D.barrasLeidasEmpiezan.length, '0');
      var suma = 0;
      for (i = 0; i < 12; i++) suma += +base[i] * (i % 2 ? 3 : 1);
      base += (10 - suma % 10) % 10;
      de = C.varianteDeBarras(base, p.id, clave);
    } while (de);
    return base;
  }

  Object.assign(C.acciones, {
    'pestana-prod': function (valor) { vista.pestana = valor; pintarPestana(C.producto(fichaId)); },
    'ver-sede-stock': function (el) { vista.sede = el.dataset.valor; pintarPestana(C.producto(fichaId)); },
    'mov-var': function (el) { vista.mov = el.value; vista.movN = 30; pintarPestana(C.producto(el.dataset.id)); },
    'mov-mas': function (el) { vista.movN += 30; pintarPestana(C.producto(el.dataset.id)); },
    'comprar-mas': function (el) { C.comprarMas(el.dataset.id); },
    'celda-stock': function (el) {
      var p = C.producto(el.dataset.id), k = el.dataset.clave, ped = porPedidos(p, k), fer = enFerias(p, k), fab = barrasFab(p, k);
      C.burbuja(el, '<div class="bloque" style="gap:12px">' +
        '<b class="peso">' + e(C.etiquetaVariante(p, k) || p.nombre) + '</b>' +
        '<dl class="resumen-filas">' + D.sedes.map(function (s) { return '<dt>' + e(s.nombre) + '</dt><dd class="num">' + C.numero(C.stockVar(p, k, s.id)) + '</dd>'; }).join('') +
          '<dt class="grande">Total</dt><dd class="grande num">' + C.numero(C.stockVar(p, k)) + '</dd>' +
          (C.reservado && C.reservado(p, k) ? '<dt>Separadas</dt><dd class="num">' + C.numero(C.reservado(p, k)) + '</dd>' : '') +
          // Ola 4: aparte del total. Lo separado por pedidos está dentro de él; lo de las ferias, fuera
          (ped ? '<dt>Separado por pedidos</dt><dd class="num">' + C.numero(ped) + '</dd>' : '') +
          (fer ? '<dt>En ferias</dt><dd class="num">' + C.numero(fer) + '</dd>' : '') + '</dl>' +
        '<span class="chico"><span class="mono">' + e(C.codigoVariante(p, k)) + '</span><br><span class="mono suave">' + C.barras(p, k) + '</span>' +
          (fab ? '<br><span class="suave">De fábrica: </span><span class="mono">' + e(fab) + '</span>' : '') +
          masActivos(p, k).map(function (y) { return '<br><span class="suave">Otro de fábrica: </span><span class="mono">' + e(y.c) + '</span>'; }).join('') + '</span>' +
        // Propuesta: el que se unió a otro producto ya no se ajusta ni se pasa de sede
        (p.estado === 'eliminado' ? '' : '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (puedeProponer() ? '<button class="btn btn-2" data-accion="ajustar-stock" data-id="' + p.id + '" data-clave="' + e(k) + '">' + C.ic('pencil') + (ajustaDirecto() ? 'Ajustar' : 'Proponer ajuste') + '</button>' : '') +
        '<button class="btn btn-2" data-accion="pasar-stock" data-id="' + p.id + '" data-clave="' + e(k) + '">' + C.ic('arrow-down-up') + 'Pasar de sede</button></div>') + '</div>');
    },
    'ajustar-stock': function (el) { C.cerrarTodo(); abrirAjuste(C.producto(el.dataset.id), el.dataset.clave); },
    'pasar-stock': function (el) { C.cerrarTodo(); abrirTraslado(C.producto(el.dataset.id), el.dataset.clave); },
    'menu-prod': function (el) {
      var p = C.producto(el.dataset.id);
      C.menu(el, [
        { t: 'Vender este producto', icono: 'receipt', accion: 'vender-a', fn: function () { C.ir('venta-nueva'); } },
        { t: 'Pasar stock a otra sede', icono: 'arrow-down-up', accion: 'pasar-stock', fn: function () { abrirTraslado(p); } },
        { t: 'Imprimir etiquetas', icono: 'printer', fn: function () { C.acciones['imprimir-etiquetas']({ dataset: { id: p.id } }); } }
      ].concat(!puedeCrear() ? [] : [
        { t: 'Duplicar', icono: 'copy', fn: function () { duplicar(p); } },
        '-',
        p.activo ? { t: 'Desactivar', icono: 'ban', fn: function () { activar(p, false); } } : { t: 'Volver a activar', icono: 'refresh', fn: function () { activar(p, true); } }
      ]), 'der');
    },
    'imprimir-etiquetas': function (el) {
      var p = C.producto(el.dataset.id), n = C.stockTotal(p);
      // Ola 3: se eligen y se imprimen en Etiquetas
      if (C.etiquetasDe) { C.etiquetasDe({ producto: p.id, conStock: true }); return; }
      C.aviso('Se mandaron ' + n + ' etiquetas a la impresora, una por prenda en stock.', { icono: 'printer' });
    },
    'prod-mayor': function (el) {
      var p = C.producto(el.dataset.id), raiz = el.closest('section'), antes = p.mayor ? C.copia(p.mayor) : null;
      var dv = raiz.querySelector('#pm-desde').value.trim(), pv = raiz.querySelector('#pm-precio').value.trim();
      var desde = parseInt(dv, 10), precio = C.leerMonto(pv), msg = raiz.querySelector('#pm-msg');
      var error = function (t) { msg.innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(t) + '</span></p>'; };
      msg.innerHTML = '';
      if (!dv || !pv) return;
      if (isNaN(desde) || desde < 2) { error('Desde tiene que ser 2 prendas o más.'); return; }
      if (isNaN(precio) || precio <= 0) { error('Escriba el precio de cada una, por ejemplo ' + C.soles(p.precio * 0.85) + '.'); return; }
      if (precio >= p.precio) { error('Tiene que ser menor que el precio normal, ' + C.soles(p.precio) + '.'); return; }
      p.mayor = { desde: desde, precio: Math.round(precio * 100) / 100, estado: 'activo' };
      C.guardar(); C.resolver();
      C.aviso('Por mayor: desde ' + C.prendas(desde) + ', ' + C.soles(p.mayor.precio) + ' c/u. La caja ya lo aplica.', { icono: 'tag', boton: 'Deshacer', fn: function () { p.mayor = antes; C.guardar(); C.resolver(); } });
    },
    'quitar-mayor': function (el) {
      var p = C.producto(el.dataset.id), antes = p.mayor;
      // Nada se borra: el precio por mayor queda inactivo, con quién lo quitó y cuándo
      p.mayor = Object.assign({}, antes, { estado: 'inactivo', quito: { quien: yo(), fecha: C.ahora() } });
      C.guardar(); C.resolver();
      C.aviso('Quitó el precio por mayor de ' + p.nombre + '.', { icono: 'x', boton: 'Deshacer', fn: function () { p.mayor = antes; C.guardar(); C.resolver(); } });
    },
    'prod-precio': function (el) {
      if (!C.yoPuedo('productos')) { C.resolver(); return; }
      var p = C.producto(el.dataset.id), campo = el.dataset.campo, n = C.leerMonto(el.value), antes = p[campo];
      if (isNaN(n) || n <= 0) { el.value = C.soles(antes); return; }
      // Propuesta: el precio no baja de su mínimo, y cada cambio queda en la historia del precio
      var min = campo === 'precio' ? C.precioMinimo(p.id) : null;
      if (min && Math.round(n * 100) / 100 < min) { el.value = C.soles(antes); C.aviso('El precio mínimo de ' + p.nombre + ' es ' + C.soles(min) + '. Para bajar más el precio, cambie primero el mínimo.', { icono: 'alert' }); return; }
      p[campo] = Math.round(n * 100) / 100;
      var h = campo === 'precio' && p[campo] !== antes ? { fecha: C.ahora(), antes: antes, despues: p[campo], quien: yo() } : null;
      if (h) (p.historiaPrecio = p.historiaPrecio || []).push(h);
      C.guardar(); C.resolver();
      C.aviso('Nuevo precio: ' + C.soles(p[campo]) + '.', { boton: 'Deshacer', fn: function () { p[campo] = antes; if (h && p.historiaPrecio.indexOf(h) >= 0) p.historiaPrecio.splice(p.historiaPrecio.indexOf(h), 1); C.guardar(); C.resolver(); } });
    },
    // Propuesta: el precio mínimo. Vacío lo quita. Queda en la historia del precio
    'prod-minimo': function (el) {
      if (!C.yoPuedo('productos')) { C.resolver(); return; }
      var p = C.producto(el.dataset.id), antes = C.precioMinimo(p.id), txt = el.value.trim(), n = txt ? r2(C.leerMonto(txt)) : null;
      var msg = document.getElementById('pp-minimo-msg');
      var error = function (t) { el.setAttribute('aria-invalid', 'true'); if (msg) msg.innerHTML = '<span class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(t) + '</span></span>'; };
      el.removeAttribute('aria-invalid'); if (msg) msg.innerHTML = '';
      if (txt && !(n > 0)) { error('Escriba un precio, por ejemplo ' + C.soles(r2(p.precio * 0.8)) + '.'); return; }
      if (n != null && n > p.precio) { error('Tiene que ser igual o menor que el precio, ' + C.soles(p.precio) + '.'); return; }
      if (n === antes) { el.value = antes ? C.soles(antes) : ''; return; }
      C.E.preciosMinimos = C.E.preciosMinimos || {};
      // Nada se borra: sin mínimo queda en null, y el cambio, en la historia
      C.E.preciosMinimos[p.id] = n;
      var h = { fecha: C.ahora(), tipo: 'minimo', antes: antes, despues: n, quien: yo() };
      (p.historiaPrecio = p.historiaPrecio || []).push(h);
      C.guardar(); C.resolver();
      C.aviso(n == null ? 'Quitó el precio mínimo de ' + p.nombre + '.' : 'Precio mínimo: ' + C.soles(n) + '.', { icono: 'tag', boton: 'Deshacer', fn: function () {
        C.E.preciosMinimos[p.id] = antes;
        if (p.historiaPrecio.indexOf(h) >= 0) p.historiaPrecio.splice(p.historiaPrecio.indexOf(h), 1);
        C.guardar(); C.resolver();
      } });
    },
    // RF-CAT-09: el costo no cambia sin motivo. Al escribir uno nuevo se pide por qué y queda en su historia
    'prod-costo': function (el) {
      if (!C.yoPuedo('productos') || !veCosto()) { C.resolver(); return; }
      var p = C.producto(el.dataset.id), antes = p.costo || 0, n = Math.round(C.leerMonto(el.value) * 100) / 100;
      var volver = function () { el.value = antes > 0 ? C.soles(antes) : ''; };
      if (isNaN(n) || n <= 0 || n === antes) { volver(); return; }
      abrirCosto(p, n, volver);
    },
    // RF-CAT-05: guarda el código de fábrica de una talla y color. Antes de guardar, avisa si otra prenda ya lo tiene
    'prod-barras': function (el) {
      var p = C.producto(el.dataset.id), k = el.dataset.clave, antes = barrasFab(p, k), v = el.value.replace(/[\s-]+/g, '');
      var msg = el.closest('.c1-barras').querySelector('.c1-barras__msg'), prob = v ? problemaBarras(v, p, k) : '';
      el.value = v;
      el.setAttribute('aria-invalid', String(!!prob));
      msg.innerHTML = prob ? '<span class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(prob) + '</span></span>' : '';
      if (prob || v === antes) return;
      ponerBarras(p, k, v);
      C.guardar(); pintarCuentaBarras(p);
      C.aviso(v ? 'Guardado: ' + v + ' es de ' + (C.etiquetaVariante(p, k) || p.nombre) + '.' : 'Quitó el código de fábrica de ' + (C.etiquetaVariante(p, k) || p.nombre) + '.',
        { icono: 'barcode', boton: 'Deshacer', fn: function () { ponerBarras(p, k, antes); C.guardar(); pintarPestana(p); } });
    },
    'leer-barras': function (el) { abrirLectorBarras(C.producto(el.dataset.id)); },
    // Propuesta: otro código de fábrica para la misma prenda. Quitarlo lo deja eliminado: nada se borra
    'pr-otro-codigo': function (el) { abrirOtroCodigo(C.producto(el.dataset.id)); },
    'pr-quitar-codigo': function (el) {
      var p = C.producto(el.dataset.id), k = el.dataset.clave, y = masActivos(p, k).find(function (z) { return z.c === el.dataset.c; });
      if (!y) return;
      y.estado = 'eliminado'; y.quito = { quien: yo(), fecha: C.ahora() };
      C.guardar(); C.resolver();
      C.aviso('Quitó el código ' + y.c + ' de ' + (C.etiquetaVariante(p, k) || p.nombre) + '.', { icono: 'barcode', boton: 'Deshacer', fn: function () { y.estado = 'activo'; delete y.quito; C.guardar(); C.resolver(); } });
    },
    // Propuesta: la foto desde la ficha
    'pr-foto': function (el) { if (el.files && el.files[0]) ponerFoto(C.producto(el.dataset.id), el.files[0]); },
    'pr-foto-quitar': function (el) {
      var p = C.producto(el.dataset.id), antes = p.foto;
      if (!antes) return;
      p.foto = null;
      C.guardar(); C.resolver();
      C.aviso('Quitó la foto de ' + p.nombre + '.', { icono: 'image', boton: 'Deshacer', fn: function () { p.foto = antes; C.guardar(); C.resolver(); } });
    },
    'precio-var': function (el) {
      if (!C.yoPuedo('productos')) return;
      var p = C.producto(el.dataset.id), n = C.leerMonto(el.value);
      p.precios = p.precios || {};
      if (!isNaN(n) && n > 0) p.precios[el.dataset.clave] = Math.round(n * 100) / 100; else delete p.precios[el.dataset.clave];
      el.classList.toggle('lleno', !isNaN(n) && n > 0);
      C.guardar();
    },
    'prod-dato': function (el) {
      if (!C.yoPuedo('productos')) { C.resolver(); return; }
      var p = C.producto(el.dataset.id), campo = el.dataset.campo, antes = p[campo], v = el.value.trim();
      if (!v) { el.value = antes; return; }
      p[campo] = campo === 'codigo' ? v.toUpperCase() : v;
      C.guardar(); C.resolver();
      C.aviso('Guardado.', { boton: 'Deshacer', fn: function () { p[campo] = antes; C.guardar(); C.resolver(); } });
    },
    'prod-desc': function (el) {
      if (!C.yoPuedo('productos')) { C.resolver(); return; }
      var p = C.producto(el.dataset.id);
      p.datos = p.datos || {};
      if (el.value) p.datos[el.dataset.a] = el.value; else delete p.datos[el.dataset.a];
      C.guardar();
      C.aviso('Guardado.', { ms: 2500 });
    },
    'agregar-valor-prod': function (el) { abrirAgregarValor(C.producto(el.dataset.id)); }
  });

  // RF-CAT-09: corregir el costo a mano pide el motivo. Queda el antes, el después, quién, cuándo y por qué
  function abrirCosto(p, nuevo, volver) {
    var antes = p.costo || 0, faltaba = !(antes > 0), guardado = false;
    var motivos = (faltaba ? [D.motivoCostoFaltaba] : []).concat(D.motivosCosto), otro = D.motivosCosto[D.motivosCosto.length - 1];
    var ga = C.ganancia(p.precio, antes), gd = C.ganancia(p.precio, nuevo);
    C.panel({
      titulo: faltaba ? 'Completar el costo' : 'Cambiar el costo',
      html: '<p class="medio" style="margin:0">' + e(p.nombre) + '. El costo se rehace solo con cada compra. Si lo corrige a mano, queda anotado quién, cuándo y por qué.</p>' +
        '<dl class="resumen-filas">' + (faltaba ? '' : '<dt>Costo de hoy</dt><dd class="num">' + C.soles(antes) + '</dd>') +
          '<dt>Costo nuevo</dt><dd class="num">' + C.soles(nuevo) + '</dd>' +
          (gd ? '<dt class="grande">Gana por prenda</dt><dd class="grande num">' + C.soles(gd.monto) + '</dd>' : '') + '</dl>' +
        (ga && gd ? '<p class="suave chico" style="margin:0">Con el costo de hoy gana ' + C.soles(ga.monto) + ' por prenda.' + (gd.monto <= 0 ? ' Con el nuevo le cuesta más de lo que la vende.' : '') + '</p>' : '') +
        '<div class="campo"><label for="co-motivo">¿Por qué ' + (faltaba ? 'lo completa' : 'cambia') + '?</label><select class="control" id="co-motivo" data-foco>' +
          motivos.map(function (m) { return '<option>' + e(m) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label for="co-nota">Nota <span class="suave" id="co-opcional">(opcional)</span></label><input class="control" id="co-nota" maxlength="80" placeholder="Por ejemplo: subió la tela">' +
          '<span class="campo__msg" id="co-msg" aria-live="polite"></span></div>',
      pie: '<button class="btn btn-principal" id="co-ok">' + C.ic('check') + (faltaba ? 'Guardar el costo' : 'Cambiar el costo') + '</button>',
      alCerrar: function () { if (!guardado) volver(); },
      alMontar: function (el) {
        var motivo = el.querySelector('#co-motivo'), nota = el.querySelector('#co-nota'), msg = el.querySelector('#co-msg');
        // El último motivo de la lista es «otro»: pide decir cuál en la nota
        var pide = function () { return motivo.value === otro; };
        motivo.addEventListener('change', function () { el.querySelector('#co-opcional').textContent = pide() ? '' : '(opcional)'; msg.innerHTML = ''; });
        el.querySelector('#co-ok').addEventListener('click', function () {
          var n = nota.value.trim();
          if (pide() && !n) { msg.innerHTML = '<span class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Escriba el motivo en la nota.</span></span>'; nota.focus(); return; }
          p.costo = nuevo;
          (p.costos = p.costos || []).push({ antes: antes, despues: nuevo, motivo: motivo.value, nota: n, quien: yo(), fecha: C.ahora() });
          guardado = true;
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso((faltaba ? 'Costo completado: ' : 'Nuevo costo: ') + C.soles(nuevo) + '. Quedó en la historia del costo.', { boton: 'Deshacer', fn: function () { p.costo = antes; p.costos.pop(); C.guardar(); C.resolver(); } });
        });
      }
    });
  }

  // RF-CAT-05: leer el código de fábrica con la cámara del celular. En la maqueta la lectura es simulada
  function abrirLectorBarras(p) {
    var vs = C.variantes(p), antes = C.copia(p.barrasFabrica || {}), leidos = 0;
    var faltan = function () { return vs.filter(function (v) { return !barrasFab(p, v.clave); }); };
    var est = { clave: (faltan()[0] || vs[0]).clave };
    C.panel({
      titulo: 'Leer con la cámara',
      html: '<div class="bloque" id="lb-cuerpo"></div>',
      alCerrar: function () {
        pintarPestana(p);
        if (leidos) C.aviso('Guardó ' + C.cuenta(leidos, 'código', 'códigos') + ' de fábrica de ' + p.nombre + '.', { icono: 'barcode', boton: 'Deshacer', fn: function () { p.barrasFabrica = antes; C.guardar(); pintarPestana(p); } });
      },
      alMontar: function (el) {
        var cuerpo = el.querySelector('#lb-cuerpo');
        function pintar(msg) {
          var f = faltan(), ya = barrasFab(p, est.clave);
          cuerpo.innerHTML =
            (p.ejes.length ? '<div class="campo"><label for="lb-var">¿De qué talla y color es la prenda que tiene en la mano?</label><select class="control" id="lb-var">' + vs.map(function (v) {
              return '<option value="' + e(v.clave) + '"' + (v.clave === est.clave ? ' selected' : '') + '>' + e(C.etiquetaVariante(p, v.clave)) + (barrasFab(p, v.clave) ? ' (ya tiene código)' : '') + '</option>'; }).join('') + '</select></div>' : '') +
            '<div class="c1-visor">' + C.ic('scan', 'ic-28') + '<span>Apunte la cámara al código de barras de la etiqueta de fábrica.</span></div>' +
            '<button class="btn btn-principal" id="lb-leer">' + C.ic('camera') + (ya ? 'Leer otra vez' : 'Leer el código') + '</button>' +
            '<div id="lb-msg" aria-live="polite">' + (msg || (ya ? '<p class="estado neutro">' + C.ic('info') + '<span>Ya tiene el código <span class="mono">' + e(ya) + '</span>. Si lee otro, lo cambia.</span></p>' : '')) + '</div>' +
            '<p class="suave chico" style="margin:0">' + (f.length ? (f.length === 1 ? 'Falta 1' : 'Faltan ' + f.length) + ' de ' + vs.length + '.' : vs.length === 1 ? 'Ya tiene su código de fábrica.' : 'Todas tienen su código de fábrica.') +
              ' En esta maqueta la cámara no se prende: el botón hace de lectura.</p>';
          var sv = cuerpo.querySelector('#lb-var');
          if (sv) sv.addEventListener('change', function () { est.clave = sv.value; pintar(); });
          cuerpo.querySelector('#lb-leer').addEventListener('click', function () {
            var cod = barrasLeidas(p, est.clave), etq = C.etiquetaVariante(p, est.clave) || p.nombre;
            ponerBarras(p, est.clave, cod); leidos++;
            C.guardar();
            var sig = faltan()[0];
            if (sig) est.clave = sig.clave;
            pintar('<p class="estado ok">' + C.ic('circle-check') + '<span>Leído: <span class="mono">' + cod + '</span> es de ' + e(etq) + '.' + (sig && p.ejes.length ? ' Sigue ' + e(C.etiquetaVariante(p, sig.clave)) + '.' : '') + '</span></p>');
            cuerpo.querySelector('#lb-leer').focus();
          });
        }
        pintar();
      }
    });
  }

  // RF-CAT-08 y RF-NEG-05: quien ajusta sin esperar a otro guarda el ajuste. Los demás lo proponen
  // y el stock no cambia hasta que otra persona lo aprueba
  function aprobadores(sede) {
    return C.E.equipo.filter(function (m) { return m.situacion === 'activa' && C.puede(m.rol, 'stock') && m.id !== yo() && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0); })
      .map(function (m) { return C.persona(m.id).corto; });
  }
  function enumerar(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' o ' + l[l.length - 1] : l[0] || ''; }
  // Propuesta: los motivos de merma y de consumo interno van juntos, bajo el nombre de su grupo (D.gruposAjuste).
  // El orden de D.motivosAjuste no cambia
  function opcionesMotivo() {
    var hechos = {};
    return D.motivosAjuste.map(function (m) {
      var g = D.gruposAjuste.find(function (x) { return x.motivos.indexOf(m) >= 0; });
      if (!g) return '<option>' + e(m) + '</option>';
      if (hechos[g.id]) return '';
      hechos[g.id] = 1;
      return '<optgroup label="' + e(g.t) + '">' + g.motivos.filter(function (x) { return D.motivosAjuste.indexOf(x) >= 0; }).map(function (x) { return '<option>' + e(x) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  }
  function abrirAjuste(p, clave) {
    var directo = ajustaDirecto(), vs = C.variantes(p);
    var sedes = D.sedes.filter(function (s) { return trabajoEn(s.id); });
    if (!sedes.length) sedes = D.sedes;
    var est = { clave: clave != null ? clave : vs[0].clave, sede: sedes.some(function (s) { return s.id === C.E.sesion.sede; }) ? C.E.sesion.sede : sedes[0].id };
    C.panel({
      titulo: directo ? 'Ajustar stock' : 'Proponer un ajuste de stock',
      html: '<p class="medio" style="margin:0">Cuando cuente y no cuadre, o una prenda se dañe. ' + (directo ? 'El ajuste queda en los movimientos.' : 'Usted lo propone y otra persona lo aprueba: el stock no cambia hasta entonces.') + '</p>' +
        (p.ejes.length ? '<div class="campo"><label for="aj-var">Talla y color</label><select class="control" id="aj-var">' + vs.map(function (v) {
          return '<option value="' + e(v.clave) + '"' + (v.clave === est.clave ? ' selected' : '') + '>' + e(C.etiquetaVariante(p, v.clave)) + '</option>'; }).join('') + '</select></div>' : '') +
        '<div class="campo"><span class="campo__rotulo">Sede</span><div id="aj-sede"></div></div>' +
        '<div class="vuelto"><span class="medio">Según el sistema hay</span><b id="aj-hay"></b></div>' +
        '<div id="aj-quien" aria-live="polite"></div>' +
        '<div class="campo"><label for="aj-cuenta">¿Cuántas contó?</label><input class="control control-monto" id="aj-cuenta" inputmode="numeric" data-foco><div id="aj-dif" aria-live="polite"></div></div>' +
        // Los motivos son un dato de la tienda (D.motivosAjuste), no una lista escrita aquí
        '<div class="campo"><label for="aj-motivo">Motivo</label><select class="control" id="aj-motivo">' + opcionesMotivo() + '</select>' +
          '<span class="campo__nota" id="aj-grupo" aria-live="polite"></span></div>' +
        '<div class="campo"><label for="aj-nota">Nota <span class="suave">(opcional)</span></label><input class="control" id="aj-nota" maxlength="80" placeholder="Por ejemplo: llegó con una mancha"></div>' +
        '<p class="suave chico" id="aj-aprueba" style="margin:0"></p>',
      pie: '<button class="btn btn-principal" id="aj-ok" aria-disabled="true">' + C.ic(directo ? 'check' : 'send') + (directo ? 'Guardar ajuste' : 'Proponer el ajuste') + '</button>',
      alMontar: function (el) {
        var ok = el.querySelector('#aj-ok'), cuenta = el.querySelector('#aj-cuenta');
        function pintarSede() {
          el.querySelector('#aj-sede').innerHTML = sedes.length === 1 ? '<span>' + e(sedes[0].nombre) + '</span>'
            : '<div class="segmento" role="radiogroup" aria-label="Sede">' + sedes.map(function (s) {
              return '<button role="radio" aria-checked="' + (est.sede === s.id) + '" data-sede="' + s.id + '">' + e(s.nombre) + '</button>'; }).join('') + '</div>';
        }
        function revisar() {
          var hay = C.stockVar(p, est.clave, est.sede), txt = cuenta.value.replace(/\D/g, '');
          if (txt !== cuenta.value) cuenta.value = txt;
          el.querySelector('#aj-hay').textContent = C.numero(hay);
          var n = txt === '' ? null : +txt, d = n == null ? 0 : n - hay;
          // Otro ajuste de la misma talla, color y sede que todavía espera
          var ya = C.ajustesPorAprobar().find(function (a) { return a.p === p.id && a.v === est.clave && a.sede === est.sede; });
          var quien = aprobadores(est.sede);
          el.querySelector('#aj-quien').innerHTML = ya ? '<p class="aviso" style="margin:0">' + C.ic('clock', 'ic-16') + '<span><b>Ya hay un ajuste propuesto aquí:</b> ' + (ya.cant > 0 ? '+' : '−') + Math.abs(ya.cant) + ', por ' + e(primero(ya.motivo)) + '. ' +
              (directo ? 'Revíselo antes de ajustar en ' : 'Espere a que se resuelva en ') + '<a href="#stock-ajustes">Ajustes de stock</a>.</span></p>' : '';
          el.querySelector('#aj-aprueba').textContent = directo || ya ? '' : quien.length ? 'Lo puede aprobar ' + enumerar(quien) + '.' : 'Nadie más ajusta stock en esta sede. Pídale al dueño que le dé ese permiso a otra persona.';
          el.querySelector('#aj-dif').innerHTML = n == null ? '' : d === 0 ? '<p class="estado ok">' + C.ic('circle-check') + '<span>Cuadra. No hace falta ajustar.</span></p>'
            : '<p class="estado ' + (d < 0 ? 'aviso' : 'neutro') + '">' + C.ic(d < 0 ? 'minus' : 'plus') + '<span>' + (d < 0 ? (d === -1 ? 'Falta 1' : 'Faltan ' + -d) : (d === 1 ? 'Sobra 1' : 'Sobran ' + d)) + '. ' + (directo ? 'El stock queda en ' : 'Si se aprueba, el stock queda en ') + n + '.</span></p>';
          ok.setAttribute('aria-disabled', String(n == null || d === 0 || (!directo && !!ya)));
          return n == null || (!directo && ya) ? null : d;
        }
        pintarSede(); revisar();
        // Propuesta: la merma y el consumo interno dicen qué pasa con lo que sale
        var mot = el.querySelector('#aj-motivo'), pintarGrupo = function () { var g = grupoDeMotivo(mot.value); el.querySelector('#aj-grupo').innerHTML = g ? e(g.nota) + ' <span class="etiqueta">Propuesta</span>' : ''; };
        mot.addEventListener('change', pintarGrupo); pintarGrupo();
        el.querySelector('#aj-sede').addEventListener('click', function (ev) { var b = ev.target.closest('[data-sede]'); if (!b) return; est.sede = b.dataset.sede; pintarSede(); revisar(); });
        var sv = el.querySelector('#aj-var'); if (sv) sv.addEventListener('change', function () { est.clave = sv.value; revisar(); });
        cuenta.addEventListener('input', revisar);
        ok.addEventListener('click', function () {
          var d = revisar();
          if (!d) { cuenta.focus(); return; }
          var antes = C.copia(p.stock), motivo = el.querySelector('#aj-motivo').value, nota = el.querySelector('#aj-nota').value.trim();
          var signo = (d > 0 ? '+' : '−') + Math.abs(d);
          if (!directo) {
            // Queda propuesto: el stock no se mueve. Lo resuelve otra persona en «Ajustes de stock»
            var x = extra(), hay = C.stockVar(p, est.clave, est.sede);
            var a = { id: 'AJ-' + String(x.siguiente++).padStart(4, '0'), p: p.id, v: est.clave, sede: est.sede, hay: hay, cuenta: hay + d, cant: d, motivo: motivo, nota: nota,
              quien: yo(), fecha: C.ahora(), situacion: 'propuesto', resolvio: null };
            x.propuestos.push(a);
            C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso('Ajuste propuesto: ' + signo + ' en ' + C.sede(est.sede).nombre + '. El stock no cambia hasta que otra persona lo apruebe.', { icono: 'clock', boton: 'Deshacer',
              fn: function () { x.propuestos.splice(x.propuestos.indexOf(a), 1); x.siguiente--; C.guardar(); C.resolver(); } });
            return;
          }
          if (!p.stock[est.clave]) p.stock[est.clave] = {};
          p.stock[est.clave][est.sede] = (p.stock[est.clave][est.sede] || 0) + d;
          C.E.ajustes.push({ p: p.id, v: est.clave, cant: d, motivo: 'Ajuste: ' + motivo.toLowerCase(), nota: nota, fecha: C.ahora(), quien: yo(), sede: est.sede });
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Stock ajustado: ' + signo + ' en ' + C.sede(est.sede).nombre + '.', { boton: 'Deshacer', fn: function () { p.stock = antes; C.E.ajustes.pop(); C.guardar(); C.resolver(); } });
        });
      }
    });
  }

  function abrirTraslado(p, clave) {
    var vs = C.variantes(p), est = { clave: clave != null ? clave : vs[0].clave, de: C.E.sesion.sede, n: 1 };
    var otra = function () { return (D.sedes.find(function (s) { return s.id !== est.de; }) || D.sedes[0]).id; };
    C.panel({
      titulo: 'Pasar a otra sede',
      html: (p.ejes.length ? '<div class="campo"><label for="tr-var">Talla y color</label><select class="control" id="tr-var">' + vs.map(function (v) {
          return '<option value="' + e(v.clave) + '"' + (v.clave === est.clave ? ' selected' : '') + '>' + e(C.etiquetaVariante(p, v.clave)) + '</option>'; }).join('') + '</select></div>' : '') +
        '<div class="campo"><label for="tr-de">Sale de</label><select class="control" id="tr-de">' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === est.de ? ' selected' : '') + '>' + e(s.nombre) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><span class="campo__rotulo">¿Cuántas pasa?</span><div class="paso" style="align-self:flex-start"><button data-d="-1" aria-label="Una menos">' + C.ic('minus', 'ic-16') + '</button><input id="tr-n" inputmode="numeric" value="1" aria-label="Cuántas pasa"><button data-d="1" aria-label="Una más">' + C.ic('plus', 'ic-16') + '</button></div></div>' +
        '<div id="tr-res" aria-live="polite"></div>',
      pie: '<button class="btn btn-principal" id="tr-ok">' + C.ic('arrow-down-up') + 'Pasar</button>',
      alMontar: function (el) {
        var ok = el.querySelector('#tr-ok'), inp = el.querySelector('#tr-n');
        function revisar() {
          var hay = C.stockVar(p, est.clave, est.de), a = otra(), hayA = C.stockVar(p, est.clave, a);
          est.n = Math.max(0, Math.min(hay, parseInt(inp.value, 10) || 0));
          inp.value = est.n;
          el.querySelector('#tr-res').innerHTML = hay ? '<dl class="resumen-filas"><dt>' + e(C.sede(est.de).nombre) + '</dt><dd class="num">' + hay + ' → ' + (hay - est.n) + '</dd><dt>' + e(C.sede(a).nombre) + '</dt><dd class="num">' + hayA + ' → ' + (hayA + est.n) + '</dd></dl>'
            : '<p class="estado neutro">' + C.ic('info') + '<span>En ' + e(C.sede(est.de).nombre) + ' no hay de esta talla y color.</span></p>';
          ok.setAttribute('aria-disabled', String(!est.n));
          ok.innerHTML = C.ic('arrow-down-up') + (est.n ? 'Pasar ' + est.n + ' a ' + e(C.sede(a).nombre) : 'Pasar');
        }
        revisar();
        el.querySelectorAll('[data-d]').forEach(function (b) { b.addEventListener('click', function () { inp.value = (parseInt(inp.value, 10) || 0) + +b.dataset.d; revisar(); }); });
        inp.addEventListener('change', revisar);
        el.querySelector('#tr-de').addEventListener('change', function () { est.de = this.value; revisar(); });
        var sv = el.querySelector('#tr-var'); if (sv) sv.addEventListener('change', function () { est.clave = sv.value; revisar(); });
        ok.addEventListener('click', function () {
          if (!est.n) return;
          var a = otra(), antes = C.copia(p.stock), ahora = C.ahora(), quien = C.E.sesion.persona;
          p.stock[est.clave][est.de] -= est.n;
          p.stock[est.clave][a] = (p.stock[est.clave][a] || 0) + est.n;
          C.E.ajustes.push({ p: p.id, v: est.clave, cant: -est.n, motivo: 'Pasó a ' + C.sede(a).nombre, fecha: ahora, quien: quien, sede: est.de });
          C.E.ajustes.push({ p: p.id, v: est.clave, cant: est.n, motivo: 'Llegó de ' + C.sede(est.de).nombre, fecha: ahora, quien: quien, sede: a });
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Pasó ' + est.n + ' a ' + C.sede(a).nombre + '.', { icono: 'arrow-down-up', boton: 'Deshacer', fn: function () { p.stock = antes; C.E.ajustes.splice(-2, 2); C.guardar(); C.resolver(); } });
        });
      }
    });
  }

  function abrirAgregarValor(p) {
    var opciones = p.ejes.map(function (eje) {
      var a = C.atributo(eje.a);
      return { eje: eje, a: a, faltan: a.valores.filter(function (v) { return v.activo && eje.v.indexOf(v.id) < 0; }) };
    });
    var elegidos = {};
    C.panel({
      titulo: 'Agregar tallas o colores',
      html: '<p class="medio" style="margin:0">Se crean las combinaciones nuevas con stock en cero. Después las llena con una compra.</p>' +
        opciones.map(function (o) {
          return '<div class="campo"><span class="campo__rotulo">' + e(o.a.nombre) + '</span>' + (o.faltan.length ? '<div class="chips">' + o.faltan.map(function (v) {
            return '<button class="chip" aria-pressed="false" data-a="' + o.a.id + '" data-v="' + e(v.id) + '">' + C.valorHTML(o.a.id, v.id) + '</button>'; }).join('') + '</div>'
            : '<span class="suave chico">Ya tiene todos. <a href="#atributos">Cree uno nuevo en Atributos</a>.</span>') + '</div>';
        }).join(''),
      pie: '<button class="btn btn-principal" id="av-ok" aria-disabled="true">' + C.ic('plus') + 'Agregar</button>',
      alMontar: function (el) {
        var ok = el.querySelector('#av-ok');
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-v]'); if (!b) return;
          var k = b.dataset.a + '#' + b.dataset.v;
          if (elegidos[k]) delete elegidos[k]; else elegidos[k] = 1;
          b.setAttribute('aria-pressed', String(!!elegidos[k]));
          ok.setAttribute('aria-disabled', String(!Object.keys(elegidos).length));
        });
        ok.addEventListener('click', function () {
          if (!Object.keys(elegidos).length) return;
          var antes = C.copia({ ejes: p.ejes, stock: p.stock }), antesN = C.variantes(p).length;
          Object.keys(elegidos).forEach(function (k) {
            var x = k.split('#'), eje = p.ejes.find(function (j) { return j.a === x[0]; });
            var orden = C.atributo(x[0]).valores.map(function (v) { return v.id; });
            eje.v.push(x[1]);
            eje.v.sort(function (a, b) { return orden.indexOf(a) - orden.indexOf(b); });
          });
          C.variantes(p).forEach(function (v) { if (!p.stock[v.clave]) { p.stock[v.clave] = {}; D.sedes.forEach(function (s) { p.stock[v.clave][s.id] = 0; }); } });
          var nuevas = C.variantes(p).length - antesN;
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso((nuevas === 1 ? 'Se creó 1 combinación nueva' : 'Se crearon ' + nuevas + ' combinaciones nuevas') + ', con stock en cero.', { boton: 'Deshacer', fn: function () { p.ejes = antes.ejes; p.stock = antes.stock; C.guardar(); C.resolver(); } });
        });
      }
    });
  }

  function activar(p, si) {
    p.activo = si;
    C.guardar(); C.resolver();
    C.aviso(si ? 'Volvió a activar ' + p.nombre + '.' : 'Desactivó ' + p.nombre + '. Ya no aparece al vender; lo encuentra en «Desactivados».', { icono: si ? 'refresh' : 'ban', boton: 'Deshacer', fn: function () { p.activo = !si; C.guardar(); C.resolver(); } });
  }
  function duplicar(p) {
    C.E.borradores.producto = {
      nombre: p.nombre + ' (copia)', cat: p.cat, precio: p.precio, costo: p.costo, codigo: '', codigoTocado: false, varias: p.ejes.length > 0,
      ejes: C.copia(p.ejes), stock: {}, datos: C.copia(p.datos || {}), foto: p.foto || null, nota: ''
    };
    C.guardar(); C.ir('producto-nuevo');
  }

  /* ======================== Ajustes de stock (RF-CAT-08 y RF-NEG-05, olas 0 y 1) ========================
     Lo que alguien propuso espera aquí a quien ajusta stock en esa sede: lo aprueba, y recién ahí cambia
     el stock, o lo rechaza con su motivo. Lo que uno mismo propuso lo aprueba otra persona, salvo que la
     regla de la tienda lo deje ajustar sin esperar a otro (EX-27): entonces lo aprueba él, o lo retira. */
  var vistaAj = 'por-aprobar';
  function filaAjuste(a) {
    var p = C.producto(a.p), mio = a.quien === yo(), puede = C.puedoAprobarAjuste(a), r = a.resolvio, pend = a.situacion === 'propuesto';
    var hoy = C.stockVar(p, a.v, a.sede), signo = (a.cant > 0 ? '+' : '−') + Math.abs(a.cant);
    var estado = pend ? '' : a.situacion === 'aprobado' ? C.estadoHTML({ t: 'Aprobado', tono: 'ok', ic: 'circle-check' })
      : a.situacion === 'rechazado' ? C.estadoHTML({ t: 'Rechazado', tono: 'error', ic: 'ban' }) : C.estadoHTML({ t: 'Retirado', tono: 'neutro', ic: 'undo' });
    return '<div class="tarea"><span class="tarea__ico' + (pend ? ' tono-aviso' : '') + '">' + C.ic(pend ? 'clock' : 'package') + '</span>' +
      '<div class="tarea__texto"><b>' + e(signo + ' de ') + '<a href="#producto-' + e(p.id) + '">' + e(nombreVariante(p, a.v)) + '</a></b>' +
        '<span class="medio chico">' + e(C.sede(a.sede).nombre) + '. ' + e(a.motivo) + (a.nota ? ': ' + e(a.nota) : '') + '.</span>' +
        '<span class="suave chico">Lo propuso ' + (mio ? 'usted' : e(C.persona(a.quien).nombre)) + ' ' + cuandoFue(a.fecha) + '. ' +
          (pend ? 'Hoy hay ' + C.numero(hoy) + '. Si se aprueba, ' + (hoy + a.cant < 0 ? 'no alcanza: hay menos de lo que el ajuste quita.' : 'queda en ' + C.numero(hoy + a.cant) + '.')
            : a.situacion === 'aprobado' ? 'Lo aprobó ' + (mio && r.quien === a.quien ? 'usted ' + cuandoFue(r.fecha) : quienCuando(r.quien, r.fecha)) + '. El stock pasó de ' + C.numero(a.hay) + ' a ' + C.numero(a.cuenta) + '.'
            : a.situacion === 'rechazado' ? 'Lo rechazó ' + quienCuando(r.quien, r.fecha) + ': ' + e(primero(r.motivo)) + (r.nota ? ', ' + e(r.nota) : '') + '. El stock no cambió.'
            : 'Lo retiró ' + cuandoFue(r.fecha) + '. El stock no cambió.') + '</span>' +
        // Lo propio: quien ajusta sin esperar a otro lo aprueba él; a quien la regla hace esperar, se lo aprueba otra persona.
        // Si lo que hay no alcanza, «Aprobar» sale apagado y ya lo explica la línea de arriba: no se le dice que puede
        (pend && mio && puede ? (hoy + a.cant < 0 ? '' : '<span class="estado neutro">' + C.ic('info') + '<span>Usted ajusta stock sin esperar a otra persona: puede aprobarlo.</span></span>')
          : pend && mio ? '<span class="estado neutro">' + C.ic('lock') + '<span>Lo propuso usted: lo aprueba otra persona.</span></span>'
          : pend && !puede && C.yoPuedo('stock') ? '<span class="estado neutro">' + C.ic('lock') + '<span>Usted no trabaja en ' + e(C.sede(a.sede).nombre) + ': lo aprueba alguien de esa sede.</span></span>' : '') +
      '</div>' +
      // Lo propio se retira, no se rechaza. «Aprobar» sale en todo lo que la persona puede aprobar, también en lo suyo
      '<span class="tarea__botones">' + (pend
        ? (mio ? '<button class="btn btn-2" data-accion="ajuste-retirar" data-id="' + a.id + '">' + C.ic('undo') + 'Retirar</button>'
          : puede ? '<button class="btn btn-2" data-accion="ajuste-rechazar" data-id="' + a.id + '" aria-haspopup="dialog">' + C.ic('x') + 'Rechazar</button>' : '') +
          (puede ? '<button class="btn btn-principal" data-accion="ajuste-aprobar" data-id="' + a.id + '"' + (hoy + a.cant < 0 ? ' aria-disabled="true"' : '') + '>' + C.ic('check') + 'Aprobar</button>' : '')
        : estado) + '</span></div>';
  }
  C.ruta('stock-ajustes', function () {
    var x = extra(), veTodo = C.yoPuedo('stock');
    // Quien no ajusta stock ve solo lo que propuso
    var mios = x.propuestos.filter(function (a) { return veTodo || a.quien === yo(); });
    var pend = mios.filter(function (a) { return a.situacion === 'propuesto'; }).sort(function (a, b) { return a.fecha - b.fecha; });
    var res = mios.filter(function (a) { return a.situacion !== 'propuesto'; }).sort(function (a, b) { return b.resolvio.fecha - a.resolvio.fecha; });
    var lista = vistaAj === 'resueltos' ? res : pend;
    var chip = function (v, t, n) { return '<button class="chip" aria-pressed="' + (vistaAj === v) + '" data-accion="ver-ajustes" data-valor="' + v + '">' + e(t) + (n ? '<span class="cuenta">' + n + '</span>' : '') + '</button>'; };
    // A quien ajusta sin esperar a otro (de fábrica, todo el que puede ajustar stock: EX-27) no se le promete
    // que lo suyo espera a otra persona: lo que espera aquí es lo que propusieron los demás
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['productos', 'Productos'], titulo: 'Ajustes de stock',
        bajada: ajustaDirecto() ? 'Lo que alguien propuso espera aquí, y el stock cambia cuando lo aprueba quien ajusta stock en esa sede. Lo que usted ajusta cambia el stock al guardarlo.'
          : 'Lo que alguien propuso espera aquí. El stock cambia recién cuando otra persona lo aprueba: nadie aprueba lo que propuso.' }) +
      (!puedeProponer() ? '<div class="tabla-caja">' + C.vacio({ icono: 'lock', titulo: 'Usted no ve los ajustes de stock', texto: 'Los ve quien vende o quien ajusta stock. Si lo necesita, pídaselo a quien administra el negocio.' }) + '</div>'
        : '<div class="chips" role="group" aria-label="Qué ajustes ver">' + chip('por-aprobar', 'Por aprobar', pend.length) + chip('resueltos', 'Resueltos') + '</div>' +
          (lista.length ? '<div class="tarjeta-plana tareas">' + lista.map(filaAjuste).join('') + '</div>'
            : '<div class="tabla-caja">' + (vistaAj === 'resueltos'
              ? C.vacio({ icono: 'history', titulo: 'Todavía no se resolvió ninguno', texto: 'Aquí queda cada ajuste aprobado, rechazado o retirado, con quién lo resolvió y cuándo.' })
              : C.vacio({ icono: 'circle-check', titulo: 'No hay ajustes por aprobar', texto: veTodo ? 'Cuando alguien proponga un ajuste de stock, lo encuentra aquí.' : 'Cuando proponga un ajuste desde la ficha de un producto, aquí ve si ya lo aprobaron.' })) + '</div>') +
          '<p class="aviso info" style="margin:0">' + C.ic('info', 'ic-16') + '<span>Quién ajusta sin esperar a otro se elige en ' +
            (C.yoPuedo('ajustes') ? '<a href="#ajustes-reglas">Reglas de su tienda</a>' : 'Reglas de su tienda') + '. Hoy: ' + e(primero(C.textoRegla(REGLA_AJUSTE, C.regla(REGLA_AJUSTE.id)))) + '. <span class="etiqueta">Propuesta</span></span></p>') +
    '</div>';
    C.pantalla({ titulo: 'Ajustes de stock', activo: 'stock-ajustes', html: html });
  });
  // Rechazar pide el motivo: quien propuso lo lee en «Resueltos»
  function abrirRechazo(a) {
    var p = C.producto(a.p), otro = D.motivosRechazoAjuste[D.motivosRechazoAjuste.length - 1];
    C.panel({
      titulo: 'Rechazar el ajuste',
      html: '<p class="medio" style="margin:0">' + e(textoAjuste(a)) + ', por ' + e(primero(a.motivo)) + '. Lo propuso ' + e(C.persona(a.quien).nombre) + '. El stock de ' + e(p.nombre) + ' no cambia.</p>' +
        '<div class="campo"><label for="re-motivo">¿Por qué lo rechaza?</label><select class="control" id="re-motivo" data-foco>' +
          D.motivosRechazoAjuste.map(function (m) { return '<option>' + e(m) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label for="re-nota">Nota <span class="suave" id="re-opcional">(opcional)</span></label><input class="control" id="re-nota" maxlength="80" placeholder="Por ejemplo: estaba en el probador">' +
          '<span class="campo__msg" id="re-msg" aria-live="polite"></span></div>',
      pie: '<button class="btn btn-principal" id="re-ok">' + C.ic('x') + 'Rechazar el ajuste</button>',
      alMontar: function (el) {
        var motivo = el.querySelector('#re-motivo'), nota = el.querySelector('#re-nota'), msg = el.querySelector('#re-msg');
        var pide = function () { return motivo.value === otro; };
        motivo.addEventListener('change', function () { el.querySelector('#re-opcional').textContent = pide() ? '' : '(opcional)'; msg.innerHTML = ''; });
        el.querySelector('#re-ok').addEventListener('click', function () {
          var n = nota.value.trim();
          if (pide() && !n) { msg.innerHTML = '<span class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Escriba el motivo en la nota.</span></span>'; nota.focus(); return; }
          a.situacion = 'rechazado'; a.resolvio = { quien: yo(), fecha: C.ahora(), motivo: motivo.value, nota: n };
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Rechazó el ajuste. El stock no cambió y ' + C.persona(a.quien).corto + ' lo ve en «Resueltos».', { icono: 'x', boton: 'Deshacer', fn: function () { a.situacion = 'propuesto'; a.resolvio = null; C.guardar(); C.resolver(); } });
        });
      }
    });
  }
  Object.assign(C.acciones, {
    'ver-ajustes': function (el) { vistaAj = el.dataset.valor; C.resolver(); },
    'ajuste-aprobar': function (el) {
      var a = propuesto(el.dataset.id), p = C.producto(a.p);
      // Se pregunta otra vez por el permiso, por si la pantalla quedó abierta: lo suyo lo aprueba solo quien ajusta sin esperar a otro
      if (!C.puedoAprobarAjuste(a) || a.situacion !== 'propuesto') { C.resolver(); return; }
      var hay = C.stockVar(p, a.v, a.sede), antes = C.copia(p.stock);
      if (hay + a.cant < 0) return;
      if (!p.stock[a.v]) p.stock[a.v] = {};
      p.stock[a.v][a.sede] = hay + a.cant;
      var mov = { p: a.p, v: a.v, cant: a.cant, motivo: 'Ajuste: ' + a.motivo.toLowerCase(), nota: a.nota, fecha: C.ahora(), quien: a.quien, aprobo: yo(), sede: a.sede };
      C.E.ajustes.push(mov);
      a.situacion = 'aprobado'; a.hay = hay; a.cuenta = hay + a.cant; a.resolvio = { quien: yo(), fecha: mov.fecha, motivo: '' };
      C.guardar(); C.resolver();
      C.aviso('Aprobado: ' + textoAjuste(a) + '. El stock quedó en ' + C.numero(a.cuenta) + '.', { boton: 'Deshacer', fn: function () {
        p.stock = antes; C.E.ajustes.splice(C.E.ajustes.indexOf(mov), 1); a.situacion = 'propuesto'; a.resolvio = null; C.guardar(); C.resolver(); } });
    },
    // Se rechaza lo que propuso otra persona, que lee el motivo en «Resueltos»; lo propio se retira
    'ajuste-rechazar': function (el) { var a = propuesto(el.dataset.id); if (a.quien !== yo() && C.puedoAprobarAjuste(a) && a.situacion === 'propuesto') abrirRechazo(a); },
    'ajuste-retirar': function (el) {
      var a = propuesto(el.dataset.id);
      if (a.quien !== yo() || a.situacion !== 'propuesto') return;
      // Nada se borra: el ajuste queda retirado, a la vista en «Resueltos»
      a.situacion = 'retirado'; a.resolvio = { quien: yo(), fecha: C.ahora(), motivo: '' };
      C.guardar(); C.resolver();
      C.aviso('Retiró su ajuste. El stock no cambió.', { icono: 'undo', boton: 'Deshacer', fn: function () { a.situacion = 'propuesto'; a.resolvio = null; C.guardar(); C.resolver(); } });
    }
  });

  /* ======================== Cambiar de nivel con stock (RF-CAT-01, ola 1) ========================
     Un producto que ya tiene stock pasa a separarse por una talla o un color más. Lo que hay se reparte,
     sede por sede, entre las tallas o los colores nuevos, y no deja seguir hasta que cada fila cuadre.
     Queda como una reclasificación que suma cero: sale de lo de antes y entra en lo nuevo. */
  var nv = null;
  // Los atributos que todavía pueden separar a este producto: una talla o el color, lo que no tenga
  function ejesPosibles(p) {
    var conColor = p.ejes.some(function (x) { return C.atributo(x.a).tipo === 'color'; }), conTalla = p.ejes.some(function (x) { return C.atributo(x.a).tipo !== 'color'; });
    return C.E.atributos.filter(function (a) { return a.separa && (a.tipo === 'color' ? !conColor : !conTalla); });
  }
  function nombreEje(a) { return a.tipo === 'color' ? 'color' : 'talla'; }
  // Las tallas o colores de hoy que tienen stock en una sede: son las filas que hay que repartir
  function filasNivel(p, sede) { return C.variantes(p).filter(function (v) { return C.stockVar(p, v.clave, sede) > 0; }); }
  function repartido(sede, clave) { var r = (nv.rep[sede] || {})[clave] || {}; return nv.v.reduce(function (a, v) { return a + (r[v] || 0); }, 0); }
  function faltaNivel(p) {
    var falta = 0, sobra = 0;
    D.sedes.forEach(function (s) { filasNivel(p, s.id).forEach(function (v) { var d = C.stockVar(p, v.clave, s.id) - repartido(s.id, v.clave); if (d > 0) falta += d; else sobra -= d; }); });
    return { falta: falta, sobra: sobra };
  }
  // La clave de la combinación nueva: el color va al final, como en el resto del catálogo
  function claveNueva(p, a, vieja, valor) { return !p.ejes.length ? valor : a.tipo === 'color' ? vieja + '|' + valor : valor + '|' + vieja; }
  // Lo que todavía nombra a las tallas y colores de hoy. Mientras espere, no se separa <Propuesta>
  function pendientesNivel(p) {
    var l = [], sep = C.reservado ? C.reservado(p) : 0, ped = porPedidos(p), fer = enFerias(p);
    var comp = C.E.compras.filter(function (c) { return !c.anulada && c.ingreso === 'pendiente' && c.lineas.some(function (x) { return x.p === p.id; }); }).length;
    // Lo que espera se dice siempre; el enlace a su pantalla, solo si el plan la trae
    if (comp) l.push((comp === 1 ? 'una compra por recibir' : comp + ' compras por recibir') + entreParentesis('compras', 'Compras'));
    if (sep) l.push(C.prendas(sep) + (sep === 1 ? ' separada' : ' separadas') + ' para un cliente' + entreParentesis('separaciones', 'Separaciones'));
    if (ped) l.push(C.prendas(ped) + ' en pedidos por entregar' + entreParentesis('pedidos', 'Pedidos'));
    if (fer) l.push(C.prendas(fer) + ' en una feria' + entreParentesis('ferias', 'Ferias'));
    return l;
  }
  C.ruta(/^nivel-(.+)$/, function (id) {
    var p = C.producto(id);
    if (!p) { C.rutas['no-existe'](); return; }
    var posibles = ejesPosibles(p), puede = C.yoPuedo('productos'), hay = C.stockTotal(p);
    if (!nv || nv.id !== id) {
      var sug = sugerirEjes(p.cat).map(function (x) { return x.a; });
      nv = { id: id, paso: 1, a: ((posibles.find(function (a) { return sug.indexOf(a.id) >= 0; }) || posibles[0] || {}).id) || null, v: [], rep: {} };
    }
    var pasos = ['Elegir qué lo separa', 'Repartir el stock'];
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['producto-' + id, p.nombre], titulo: !p.ejes.length ? 'Separar por talla o color' : 'Separar también por ' + (posibles[0] ? nombreEje(posibles[0]) : 'talla o color'),
        bajada: '<span class="medio">' + e(p.nombre) + ': ' + e(C.textoEjes(p).toLowerCase()) + ', ' + (hay ? C.prendas(hay) + ' en stock' : 'sin stock') + '.</span>' }) +
      (!puede ? '<div class="tabla-caja">' + C.vacio({ icono: 'lock', titulo: 'Usted no cambia los productos', texto: 'Lo hace quien crea y cambia productos. Pídaselo a quien administra el negocio.' }) + '</div>'
        : !posibles.length ? '<div class="tabla-caja">' + C.vacio({ icono: 'circle-check', titulo: 'Ya se separa por talla y por color', texto: 'Para sumar una talla o un color, use «Agregar» en los datos del producto.',
            boton: '<a class="btn btn-2" href="#producto-' + e(id) + '">' + C.ic('arrow-left') + 'Volver al producto</a>' }) + '</div>'
        : (hay ? '<nav class="pasos" aria-label="Pasos"><ol>' + pasos.map(function (t, i) {
            var n = i + 1, cls = n < nv.paso ? 'hecho' : n === nv.paso ? 'actual' : '';
            return '<li class="' + cls + '"' + (n === nv.paso ? ' aria-current="step"' : '') + '><span class="n">' + (n < nv.paso ? C.ic('check', 'ic-16') : n) + '</span>' + e(t) + '</li>';
          }).join('') + '</ol></nav>' : '') +
          '<div id="nv-cuerpo" class="bloque"></div>') +
    '</div>';
    C.pantalla({ titulo: 'Separar ' + p.nombre, activo: 'productos', html: html });
    if (puede && posibles.length) (nv.paso === 2 && hay ? nivel2 : nivel1)(p);
  });
  function nivel1(p) {
    var posibles = ejesPosibles(p), a = C.atributo(nv.a), hay = C.stockTotal(p), esperan = pendientesNivel(p);
    var nombre = nombreEje(a), plural = a.tipo === 'color' ? 'colores' : 'tallas';
    document.getElementById('nv-cuerpo').innerHTML =
      (esperan.length ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>Todavía no se puede separar.</b> Este producto tiene ' + esperan.join(', ') + '. Termine eso primero: así nada queda con una talla o un color que ya no existe. <span class="etiqueta">Propuesta</span></span></p>' : '') +
      '<section class="tarjeta bloque" aria-labelledby="t-nv1"><h2 id="t-nv1">¿Qué lo separa ahora?</h2>' +
        '<p class="medio" style="margin:0">' + (p.ejes.length ? 'Hoy se separa por ' + e(p.ejes.map(function (x) { return nombreEje(C.atributo(x.a)); }).join(' y ')) + '.' : 'Hoy es uno solo: no lleva talla ni color.') +
          ' Se suma una cosa a la vez' + (p.ejes.length ? '.' : ': si necesita talla y color, primero una y después la otra.') + '</p>' +
        (posibles.length > 1 ? '<div class="campo"><span class="campo__rotulo">Se separa por</span><div class="segmento segmento-ancho" role="radiogroup" aria-label="Se separa por">' + posibles.map(function (x) {
          return '<button role="radio" aria-checked="' + (x.id === nv.a) + '" data-accion="nv-eje" data-valor="' + x.id + '">' + e(x.nombre) + '</button>'; }).join('') + '</div></div>' : '') +
        '<div class="campo"><span class="campo__rotulo">¿Qué ' + plural + ' tiene?</span><div class="chips">' + a.valores.filter(function (v) { return v.activo; }).map(function (v) {
          return '<button class="chip" aria-pressed="' + (nv.v.indexOf(v.id) >= 0) + '" data-accion="nv-valor" data-valor="' + e(v.id) + '">' + C.valorHTML(a.id, v.id) + '</button>'; }).join('') + '</div>' +
          '<span class="campo__nota">Marque ' + (a.tipo === 'color' ? 'los' : 'las') + ' que tiene hoy en la tienda. Después puede agregar más. Si falta ' + (a.tipo === 'color' ? 'uno' : 'una') + ', créel' + (a.tipo === 'color' ? 'o' : 'a') + ' en <a href="#atributos">Atributos</a>.</span></div>' +
      '</section>' +
      '<section class="tarjeta bloque" aria-labelledby="t-nv2"><h2 id="t-nv2">Qué pasa al separar</h2><ul class="c1-lista">' +
        '<li>' + (hay ? 'Las ' + C.prendas(hay) + ' que tiene se reparten entre ' + (a.tipo === 'color' ? 'los colores' : 'las tallas') + ', sede por sede. Usted dice cuántas son de cada ' + nombre + '.' : 'No tiene stock: no hay nada que repartir.') + '</li>' +
        '<li>Las ventas, las compras y los movimientos de antes siguen diciendo lo que decían.</li>' +
        '<li>Cada combinación nueva conserva el precio y recibe su código de la tienda. ' + (codigosFab(p) ? 'Los códigos de fábrica se guardan de nuevo: cada ' + nombre + ' trae el suyo.' : '') + '</li>' +
      '</ul></section>' +
      '<div class="c1-fin"><a class="btn btn-2" href="#producto-' + e(p.id) + '">Cancelar</a>' +
        '<button class="btn btn-principal" data-accion="nv-seguir" data-id="' + e(p.id) + '" aria-disabled="' + (!nv.v.length || !!esperan.length) + '">' + (hay ? 'Seguir' + C.ic('arrow-right') : C.ic('layers') + 'Separar el producto') + '</button></div>';
  }
  function codigosFab(p) { return C.variantes(p).filter(function (v) { return barrasFab(p, v.clave); }).length; }
  function estadoFila(d) {
    return d === 0 ? '<span class="estado ok">' + C.ic('circle-check') + '<span>Cuadra</span></span>'
      : d > 0 ? '<span class="estado aviso">' + C.ic('alert') + '<span>' + (d === 1 ? 'Falta 1' : 'Faltan ' + d) + '</span></span>'
      : '<span class="estado error">' + C.ic('alert') + '<span>' + (d === -1 ? 'Sobra 1' : 'Sobran ' + -d) + '</span></span>';
  }
  function resumenNivel(p) {
    var f = faltaNivel(p), listo = !f.falta && !f.sobra;
    var r = document.getElementById('nv-resumen'), ok = document.getElementById('nv-ok');
    if (r) r.innerHTML = listo ? '<span class="estado ok">' + C.ic('circle-check') + '<span>Todo repartido: las cuentas cuadran en cada sede.</span></span>'
      : '<span class="estado ' + (f.sobra ? 'error' : 'aviso') + '">' + C.ic('alert') + '<span>' + [f.falta ? (f.falta === 1 ? 'Falta repartir 1 prenda' : 'Faltan repartir ' + C.numero(f.falta) + ' prendas') : '', f.sobra ? (f.sobra === 1 ? 'sobra 1' : 'sobran ' + C.numero(f.sobra)) + ' en alguna fila' : ''].filter(Boolean).join(' y ') + '.</span></span>';
    if (ok) ok.setAttribute('aria-disabled', String(!listo));
    return listo;
  }
  function nivel2(p) {
    var a = C.atributo(nv.a), orden = a.valores.map(function (v) { return v.id; });
    nv.v.sort(function (x, y) { return orden.indexOf(x) - orden.indexOf(y); });
    var sedes = D.sedes.filter(function (s) { return C.stockTotal(p, s.id) > 0; }), f = 0;
    // Con un solo valor nuevo no hay nada que decidir: todo va ahí
    if (nv.v.length === 1) sedes.forEach(function (s) { nv.rep[s.id] = nv.rep[s.id] || {}; filasNivel(p, s.id).forEach(function (v) { nv.rep[s.id][v.clave] = {}; nv.rep[s.id][v.clave][nv.v[0]] = C.stockVar(p, v.clave, s.id); }); });
    document.getElementById('nv-cuerpo').innerHTML =
      '<p class="medio" style="margin:0">Diga cuántas prendas de cada fila son de cada ' + nombreEje(a) + '. Cada fila tiene que sumar lo que hay hoy: ni una más, ni una menos.</p>' +
      sedes.map(function (s) {
        return '<section class="bloque" aria-labelledby="nv-s-' + s.id + '"><h2 id="nv-s-' + s.id + '">' + e(s.nombre) + ': ' + C.prendas(C.stockTotal(p, s.id)) + '</h2>' +
          '<div class="matriz-caja"><table class="matriz c1-reparto"><thead><tr><th scope="col">' + (p.ejes.length ? 'Hoy tiene' : 'Hoy') + '</th>' +
            nv.v.map(function (v) { return '<th scope="col">' + e(C.valor(a.id, v).nombre) + '</th>'; }).join('') + '<th scope="col" class="total">Por repartir</th></tr></thead><tbody>' +
          filasNivel(p, s.id).map(function (v) {
            var n = C.stockVar(p, v.clave, s.id), r = (nv.rep[s.id] || {})[v.clave] || {}, etq = C.etiquetaVariante(p, v.clave), fila = f++;
            return '<tr data-sede="' + s.id + '" data-clave="' + e(v.clave) + '"><th scope="row"><span class="c1-reparto__fila"><span class="color-fila">' + (p.ejes.length === 1 ? C.valorHTML(p.ejes[0].a, v.clave) : e(etq || 'Sin talla ni color')) + '</span><span class="suave num">' + C.numero(n) + '</span></span></th>' +
              nv.v.map(function (val, c) {
                return '<td><input class="celda-input' + (r[val] ? ' lleno' : '') + '" inputmode="numeric" autocomplete="off" value="' + (r[val] || '') + '" placeholder="0" data-f="' + fila + '" data-c="' + c + '" data-entrada="nv-rep" data-id="' + e(p.id) + '" data-valor="' + e(val) + '"' +
                  ' aria-label="' + e(s.nombre + ', ' + (etq ? etq + ', ' : '') + (a.tipo === 'color' ? '' : 'talla ') + C.valor(a.id, val).nombre) + '"></td>';
              }).join('') + '<td class="total" data-falta>' + estadoFila(n - repartido(s.id, v.clave)) + '</td></tr>';
          }).join('') + '</tbody></table></div></section>';
      }).join('') +
      '<div class="c1-fin"><button class="btn btn-2" data-accion="nv-atras">' + C.ic('arrow-left') + 'Volver a elegir</button>' +
        '<span class="c1-fin__fin"><span id="nv-resumen" aria-live="polite"></span>' +
        '<button class="btn btn-principal" id="nv-ok" data-accion="nv-aplicar" data-id="' + e(p.id) + '" aria-disabled="true">' + C.ic('layers') + 'Separar el producto</button></span></div>';
    resumenNivel(p);
  }
  function aplicarNivel(p) {
    var a = C.atributo(nv.a), viejas = C.variantes(p), ahora = C.ahora(), orden = a.valores.map(function (v) { return v.id; });
    var vals = nv.v.slice().sort(function (x, y) { return orden.indexOf(x) - orden.indexOf(y); });
    var antes = { ejes: p.ejes, stock: p.stock, precios: p.precios, barrasFabrica: p.barrasFabrica, barrasMas: p.barrasMas, variantesAntes: p.variantesAntes }, nMov = C.E.ajustes.length;
    var stock = {}, precios = {}, viejasEtq = Object.assign({}, p.variantesAntes), motivo = 'Reclasificación: se separó por ' + primero(a.nombre), rep = nv.rep, prendas = C.stockTotal(p);
    viejas.forEach(function (v) {
      // Lo de antes conserva su nombre: las ventas y los movimientos viejos lo siguen diciendo
      viejasEtq[v.clave] = { t: etiqueta0(p, v.clave) || 'Sin talla ni color' };
      vals.forEach(function (val) {
        var k = claveNueva(p, a, v.clave, val);
        stock[k] = {};
        D.sedes.forEach(function (s) { stock[k][s.id] = ((rep[s.id] || {})[v.clave] || {})[val] || 0; });
        if (p.precios && p.precios[v.clave] != null) precios[k] = p.precios[v.clave];
      });
      // La reclasificación suma cero: sale de la talla o el color de antes y entra en los nuevos
      D.sedes.forEach(function (s) {
        var n = C.stockVar(p, v.clave, s.id);
        if (!n) return;
        C.E.ajustes.push({ p: p.id, v: v.clave, cant: -n, motivo: motivo, fecha: ahora, quien: yo(), sede: s.id });
        vals.forEach(function (val) { var k = claveNueva(p, a, v.clave, val); if (stock[k][s.id]) C.E.ajustes.push({ p: p.id, v: k, cant: stock[k][s.id], motivo: motivo, fecha: ahora, quien: yo(), sede: s.id }); });
      });
    });
    p.ejes = a.tipo === 'color' ? p.ejes.concat([{ a: a.id, v: vals }]) : [{ a: a.id, v: vals }].concat(p.ejes);
    p.stock = stock; p.precios = precios; p.variantesAntes = viejasEtq;
    // El código de fábrica era de la prenda de antes: cada talla o color nuevo trae el suyo. Los otros códigos de fábrica, igual
    p.barrasFabrica = {}; p.barrasMas = {};
    nv = null;
    C.guardar();
    C.fichaProducto(p.id, 'stock');
    setTimeout(function () {
      C.aviso('Separó ' + p.nombre + ' por ' + nombreEje(a) + (prendas ? ': ' + C.prendas(prendas) + ' repartidas, ni una más ni una menos.' : '.'), { icono: 'layers', boton: 'Deshacer', ms: 9000, fn: function () {
        Object.assign(p, antes);
        if (!antes.variantesAntes) p.variantesAntes = {};
        C.E.ajustes.length = nMov;
        C.guardar(); C.resolver();
      } });
    }, 30);
  }
  Object.assign(C.acciones, {
    'nv-eje': function (el) { nv.a = el.dataset.valor; nv.v = []; nv.rep = {}; C.resolver(); },
    'nv-valor': function (el) {
      var i = nv.v.indexOf(el.dataset.valor);
      if (i >= 0) nv.v.splice(i, 1); else nv.v.push(el.dataset.valor);
      nv.rep = {};
      // Sin volver a pintar, para no perder el foco
      el.setAttribute('aria-pressed', String(i < 0));
      var ok = document.querySelector('[data-accion="nv-seguir"]');
      if (ok) ok.setAttribute('aria-disabled', String(!nv.v.length || !!pendientesNivel(C.producto(nv.id)).length));
    },
    'nv-seguir': function (el) {
      var p = C.producto(el.dataset.id);
      if (!nv.v.length || pendientesNivel(p).length) return;
      if (!C.stockTotal(p)) { aplicarNivel(p); return; }
      nv.paso = 2; C.resolver();
    },
    'nv-atras': function () { nv.paso = 1; C.resolver(); },
    'nv-rep': function (el) {
      var tr = el.closest('tr'), p = C.producto(el.dataset.id), sede = tr.dataset.sede, clave = tr.dataset.clave, txt = el.value.replace(/\D/g, '');
      if (txt !== el.value) el.value = txt;
      var r = nv.rep[sede] = nv.rep[sede] || {}; r = r[clave] = r[clave] || {};
      r[el.dataset.valor] = +txt || 0;
      el.classList.toggle('lleno', !!+txt);
      tr.querySelector('[data-falta]').innerHTML = estadoFila(C.stockVar(p, clave, sede) - repartido(sede, clave));
      resumenNivel(p);
    },
    'nv-aplicar': function (el) { var p = C.producto(el.dataset.id); if (resumenNivel(p)) aplicarNivel(p); }
  });

  /* ======================== Crear un producto ======================== */
  function borradorP() {
    if (!C.E.borradores.producto) C.E.borradores.producto = { nombre: '', cat: '', precio: '', costo: '', codigo: '', codigoTocado: false, varias: true, ejes: [], stock: {}, datos: {}, foto: null, nota: '' };
    return C.E.borradores.producto;
  }
  function falso(b) { return { id: 'nuevo', nombre: b.nombre || 'Producto', codigo: b.codigo || codigoDe(b.nombre) || 'NUEVO', cat: b.cat || D.categorias[0].id, ejes: b.varias ? b.ejes.filter(function (x) { return x.v.length; }) : [], stock: {}, precios: {} }; }
  function sugerirEjes(cat) {
    var c = C.categoria(cat), t = c.grupo === 'Calzado' ? 'talla-calzado' : cat === 'pantalones' ? 'talla-pantalon' : c.grupo === 'Ropa' ? 'talla' : null;
    return (t ? [{ a: t, v: [] }] : []).concat([{ a: 'color', v: [] }]);
  }
  function problemaP(b) {
    if (!b.nombre.trim()) return ['Escriba el nombre.', 'pn-nombre'];
    if (!b.cat) return ['Elija la categoría.', 'pn-cat'];
    if (!(C.leerMonto(b.precio) > 0)) return ['Escriba el precio de venta.', 'pn-precio'];
    if (b.varias) {
      if (!b.ejes.length) return ['Elija si cambia la talla, el color o los dos.', null];
      var vacio = b.ejes.find(function (x) { return !x.v.length; });
      if (vacio) return ['Elija al menos un valor de ' + C.atributo(vacio.a).nombre.toLowerCase() + '.', null];
    }
    return null;
  }

  C.ruta('producto-nuevo', function () {
    if (!puedeCrear()) { sinPermisoCrear('Crear producto'); return; }
    var b = borradorP();
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['productos', 'Productos'], titulo: 'Crear producto',
        bajada: '<span class="guardado" id="guardado">' + C.ic('cloud-check', 'ic-16') + 'Borrador guardado en este equipo</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="t-pnb"><h2 id="t-pnb">Lo básico</h2><div class="pn-basico">' +
          '<label class="soltar foto-producto" id="pn-foto-caja" for="pn-foto"></label>' +
          '<div class="bloque">' +
            '<div class="campo"><label for="pn-nombre">Nombre</label><input class="control" id="pn-nombre" data-foco data-entrada="pn-campo" data-campo="nombre" value="' + e(b.nombre) + '" placeholder="Por ejemplo: Polo cuello V de algodón" autocomplete="off"></div>' +
            '<div class="fila-campos">' +
              '<div class="campo"><label for="pn-cat">Categoría</label><select class="control" id="pn-cat" data-cambio="pn-campo" data-campo="cat"><option value="">Elija la categoría</option>' +
                grupos().map(function (g) { return '<optgroup label="' + e(g) + '">' + D.categorias.filter(function (c) { return c.grupo === g; }).map(function (c) { return '<option value="' + c.id + '"' + (b.cat === c.id ? ' selected' : '') + '>' + e(c.nombre) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></div>' +
              '<div class="campo"><label for="pn-codigo">Código</label><input class="control mono" id="pn-codigo" data-entrada="pn-campo" data-campo="codigo" value="' + e(b.codigo) + '" placeholder="Se arma con el nombre" autocomplete="off"></div>' +
            '</div>' +
          '</div></div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-pnp"><h2 id="t-pnp">Precio y costo</h2><div class="fila-campos">' +
          '<div class="campo"><label for="pn-precio">Precio de venta</label><input class="control control-monto" id="pn-precio" inputmode="decimal" data-entrada="pn-campo" data-campo="precio" value="' + e(b.precio) + '" placeholder="' + e(C.soles(0)) + '"><span class="campo__nota">Con IGV incluido.</span></div>' +
          '<div class="campo"><label for="pn-costo">Le cuesta (opcional)</label><input class="control control-monto" id="pn-costo" inputmode="decimal" data-entrada="pn-campo" data-campo="costo" value="' + e(b.costo) + '" placeholder="' + e(C.soles(0)) + '"><span class="campo__nota">Para saber cuánto gana.</span></div>' +
        '</div><div id="pn-gana" aria-live="polite"></div></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-pnv"><h2 id="t-pnv">Tallas y colores</h2><div id="pn-var" class="bloque"></div></section>' +
        '<details class="tarjeta pn-mas"' + (Object.keys(b.datos).length || b.nota ? ' open' : '') + '><summary><span class="peso">Más datos</span><span class="suave chico">Material, temporada, para quién y una nota. Opcional.</span>' + C.ic('chevron-down', 'ic-16 chev') + '</summary><div class="bloque" style="padding-top:var(--s-4)">' +
          '<div class="fila-campos">' + C.E.atributos.filter(function (a) { return !a.separa; }).map(function (a) {
            return '<div class="campo"><label for="pn-' + a.id + '">' + e(a.nombre) + '</label><select class="control" id="pn-' + a.id + '" data-cambio="pn-desc" data-a="' + a.id + '"><option value="">Sin elegir</option>' +
              a.valores.filter(function (v) { return v.activo; }).map(function (v) { return '<option' + (b.datos[a.id] === v.nombre ? ' selected' : '') + '>' + e(v.nombre) + '</option>'; }).join('') + '</select></div>';
          }).join('') + '</div>' +
          '<div class="campo"><label for="pn-nota">Nota para usted</label><textarea class="control" id="pn-nota" data-entrada="pn-campo" data-campo="nota" placeholder="Por ejemplo: horma pequeña, recomendar una talla más.">' + e(b.nota) + '</textarea></div>' +
        '</div></details>' +
      '</div><aside class="pegado" id="pn-resumen" aria-label="Así queda"></aside></div>' +
    '</div>' +
    '<div class="pie-doc solo-cel" id="pn-pie"></div>';
    C.pantalla({ titulo: 'Crear producto', activo: 'productos', html: html });
    pintarFoto(); pintarGana(); pintarVariantes(); pintarResumenP();
    C.tecla = function (ev) { if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); C.acciones['crear-producto'](); } };
  });

  function pintarFoto() {
    var b = borradorP(), caja = document.getElementById('pn-foto-caja');
    caja.innerHTML = (b.foto ? '<img src="' + e(b.foto) + '" alt="Foto del producto">' : '<span class="vacio__ico">' + C.ic('image', 'ic-28') + '</span><span class="peso">Agregar foto</span><span class="suave chico">Toque o suelte una imagen</span>') +
      '<input type="file" id="pn-foto" accept="image/*" data-cambio="pn-foto">';
    caja.ondragover = function (ev) { ev.preventDefault(); caja.classList.add('encima'); };
    caja.ondragleave = function () { caja.classList.remove('encima'); };
    caja.ondrop = function (ev) { ev.preventDefault(); caja.classList.remove('encima'); if (ev.dataTransfer.files[0]) leerFoto(ev.dataTransfer.files[0]); };
  }
  function leerFoto(f) {
    achicarFoto(f, function (url) { borradorP().foto = url; pintarFoto(); pintarResumenP(); guardado(); });
  }
  // Se achica en el navegador: la foto no sale de este equipo. «listo» recibe la foto achicada
  function achicarFoto(f, listo) {
    if (!/^image\//.test(f.type)) { C.aviso('Ese archivo no es una imagen.', { icono: 'alert' }); return; }
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var lado = 320, c = document.createElement('canvas'), k = Math.max(lado / img.width, lado / img.height);
        c.width = lado; c.height = lado;
        c.getContext('2d').drawImage(img, (lado - img.width * k) / 2, (lado - img.height * k) / 2, img.width * k, img.height * k);
        listo(c.toDataURL('image/jpeg', 0.8));
      };
      img.src = r.result;
    };
    r.readAsDataURL(f);
  }
  function pintarGana() {
    var b = borradorP(), g = C.ganancia(C.leerMonto(b.precio), C.leerMonto(b.costo)), cont = document.getElementById('pn-gana');
    cont.innerHTML = g ? '<p class="ganancia" style="margin:0">' + C.ic(g.monto > 0 ? 'trending-up' : 'alert') + '<span>' + (g.monto > 0 ? 'Gana <b class="num">' + C.soles(g.monto) + '</b> por prenda, el ' + C.pct(g.pct) + ' del precio.' : 'Le cuesta más de lo que lo vende.') + '</span></p>' : '';
  }
  function pintarVariantes() {
    var b = borradorP(), cont = document.getElementById('pn-var');
    var separan = C.E.atributos.filter(function (a) { return a.separa; });
    var html = '<div class="segmento" role="radiogroup" aria-label="¿Viene en varias tallas o colores?">' +
      '<button role="radio" aria-checked="' + b.varias + '" data-accion="pn-varias" data-valor="1">Viene en varias tallas o colores</button>' +
      '<button role="radio" aria-checked="' + !b.varias + '" data-accion="pn-varias" data-valor="0">Es uno solo</button></div>';
    var sede = C.sede(C.E.sesion.sede).nombre, f = falso(b);
    if (b.varias) {
      html += '<div class="campo"><span class="campo__rotulo">¿Qué cambia de uno a otro?</span><div class="chips">' + separan.map(function (a) {
          var on = b.ejes.some(function (x) { return x.a === a.id; });
          var lleno = b.ejes.length >= 2 && !on;
          return '<button class="chip" aria-pressed="' + on + '" data-accion="pn-eje" data-a="' + a.id + '"' + (lleno ? ' disabled title="Hasta dos"' : '') + '>' + (on ? C.ic('check', 'ic-16') : '') + e(a.nombre) + '</button>';
        }).join('') + '</div><span class="campo__nota">Hasta dos, por ejemplo la talla y el color. <a href="#atributos">Ver o crear atributos</a>.</span></div>' +
        b.ejes.map(function (eje) {
          var a = C.atributo(eje.a), activos = a.valores.filter(function (v) { return v.activo; });
          var todas = activos.every(function (v) { return eje.v.indexOf(v.id) >= 0; });
          return '<div class="campo pn-eje"><div class="bloque__enc"><span class="campo__rotulo">' + e(a.nombre) + ': ¿cuáles tiene?</span>' +
            '<span style="display:flex;gap:16px"><button class="enlace" data-accion="pn-todas" data-a="' + a.id + '">' + (todas ? 'Quitar todas' : 'Elegir todas') + '</button>' +
            '<button class="enlace" data-accion="pn-nuevo-valor" data-a="' + a.id + '" aria-haspopup="dialog">' + C.ic('plus', 'ic-16') + 'Otro valor</button></span></div>' +
            '<div class="chips">' + activos.map(function (v) {
              var on = eje.v.indexOf(v.id) >= 0;
              return '<button class="chip vchip" aria-pressed="' + on + '" data-accion="pn-valor" data-a="' + a.id + '" data-v="' + e(v.id) + '">' + C.valorHTML(a.id, v.id) + '</button>';
            }).join('') + '</div></div>';
        }).join('');
      var n = f.ejes.length ? C.variantes(f).length : 0;
      if (n) html += '<p class="aviso info" style="margin:0">' + C.ic('layers', 'ic-16') + '<span>' + (n === 1 ? 'Se crea <b>1</b> combinación. Lleva' : 'Se crean <b>' + n + '</b> combinaciones. Cada una lleva') + ' su stock, su código y su código de barras.</span></p>' +
        '<div class="bloque" style="gap:8px"><div class="bloque__enc"><span class="campo__rotulo">Stock inicial en ' + e(sede) + ' (opcional)</span><span class="suave chico">Si no lo sabe, regístrelo con su primera compra.</span></div>' +
        C.matriz({ p: f, valor: function (k) { return b.stock[k]; }, entrada: 'pn-stock' }) + '</div>';
    } else {
      html += '<div class="campo" style="max-width:240px"><label for="pn-stock-unico">Stock inicial en ' + e(sede) + ' (opcional)</label><input class="control control-monto" id="pn-stock-unico" inputmode="numeric" placeholder="0" value="' + (b.stock[''] || '') + '" data-entrada="pn-stock-unico"></div>';
    }
    cont.innerHTML = html;
  }
  function stockInicial(b) {
    var f = falso(b);
    return C.variantes(f).reduce(function (a, v) { return a + (+b.stock[v.clave] || 0); }, 0);
  }
  function pintarResumenP() {
    var b = borradorP(), f = falso(b), prob = problemaP(b), precio = C.leerMonto(b.precio), g = C.ganancia(precio, C.leerMonto(b.costo));
    if (b.foto) f.foto = b.foto;
    var n = C.variantes(f).length;
    var boton = '<button class="btn btn-principal btn-ancho" data-accion="crear-producto"' + (prob ? ' aria-disabled="true"' : '') + '>' + C.ic('check') + 'Crear producto</button>';
    document.getElementById('pn-resumen').innerHTML = '<section class="tarjeta bloque"><span class="rotulo">Así queda</span>' +
      '<div class="prod">' + C.mini(f, 'mini-56') + '<span class="prod__texto"><b>' + (b.nombre.trim() ? e(b.nombre) : '<span class="suave">Nombre del producto</span>') + '</b><span>' + (b.cat ? e(C.categoria(b.cat).nombre) : 'Sin categoría') + ((b.codigo || codigoDe(b.nombre)) ? ', <span class="mono">' + e(b.codigo || codigoDe(b.nombre)) + '</span>' : '') + '</span></span></div>' +
      '<dl class="resumen-filas">' +
        '<dt>Precio</dt><dd class="num">' + (precio > 0 ? C.soles(precio) : C.falta) + '</dd>' +
        '<dt>Gana por prenda</dt><dd class="num">' + (g ? C.soles(g.monto) : C.falta) + '</dd>' +
        '<dt>Tallas y colores</dt><dd>' + (f.ejes.length ? e(C.textoEjes(f)) + '<br><span class="suave chico">' + n + (n === 1 ? ' combinación' : ' combinaciones') + '</span>' : 'Uno solo') + '</dd>' +
        '<dt>Stock inicial</dt><dd class="num">' + C.numero(stockInicial(b)) + '</dd>' +
      '</dl>' +
      '<div class="bloque solo-compu" style="gap:8px">' + boton + (prob ? '<p class="estado neutro">' + C.ic('info') + '<span>' + e(prob[0]) + '</span></p>' : '<p class="suave chico">Atajo: <kbd>Ctrl</kbd> <kbd>Enter</kbd></p>') + '</div>' +
      '</section><p class="suave chico" style="margin:0">¿Tiene muchos productos? <a href="#importar">Cárguelos desde una hoja de cálculo</a>.</p>';
    document.getElementById('pn-pie').innerHTML = '<div class="fin">' + boton + '</div>' + (prob ? '<div class="guardado">' + C.ic('info', 'ic-16') + e(prob[0]) + '</div>' : '');
  }
  function guardado() { if (C.marcarGuardado) C.marcarGuardado(); else C.guardar(); }

  Object.assign(C.acciones, {
    'pn-campo': function (el) {
      var b = borradorP(), campo = el.dataset.campo;
      b[campo] = el.value;
      if (campo === 'codigo') b.codigoTocado = !!el.value;
      if (campo === 'nombre' && !b.codigoTocado) { b.codigo = ''; document.getElementById('pn-codigo').placeholder = codigoDe(el.value) || 'Se arma con el nombre'; }
      if (campo === 'cat' && b.varias && !b.ejes.some(function (x) { return x.v.length; })) { b.ejes = sugerirEjes(el.value); pintarVariantes(); }
      if (campo === 'precio' || campo === 'costo') pintarGana();
      pintarResumenP(); guardado();
    },
    'pn-desc': function (el) { var b = borradorP(); if (el.value) b.datos[el.dataset.a] = el.value; else delete b.datos[el.dataset.a]; guardado(); },
    'pn-foto': function (el) { if (el.files && el.files[0]) leerFoto(el.files[0]); },
    'pn-varias': function (el) {
      var b = borradorP(); b.varias = el.dataset.valor === '1';
      if (b.varias && !b.ejes.length) b.ejes = b.cat ? sugerirEjes(b.cat) : [];
      pintarVariantes(); pintarResumenP(); guardado();
    },
    'pn-eje': function (el) {
      var b = borradorP(), i = b.ejes.findIndex(function (x) { return x.a === el.dataset.a; });
      if (i >= 0) b.ejes.splice(i, 1); else if (b.ejes.length < 2) b.ejes.push({ a: el.dataset.a, v: [] });
      // El color va segundo: así se lee «M, negro»
      b.ejes.sort(function (x, y) { return (C.atributo(x.a).tipo === 'color') - (C.atributo(y.a).tipo === 'color'); });
      b.stock = {};
      pintarVariantes(); pintarResumenP(); guardado();
    },
    'pn-valor': function (el) {
      var b = borradorP(), eje = b.ejes.find(function (x) { return x.a === el.dataset.a; }), i = eje.v.indexOf(el.dataset.v);
      if (i >= 0) eje.v.splice(i, 1); else {
        var orden = C.atributo(eje.a).valores.map(function (v) { return v.id; });
        eje.v.push(el.dataset.v);
        eje.v.sort(function (x, y) { return orden.indexOf(x) - orden.indexOf(y); });
      }
      pintarVariantes(); pintarResumenP(); guardado();
      var de = document.querySelector('[data-accion="pn-valor"][data-a="' + el.dataset.a + '"][data-v="' + el.dataset.v + '"]');
      if (de) de.focus();
    },
    'pn-todas': function (el) {
      var b = borradorP(), eje = b.ejes.find(function (x) { return x.a === el.dataset.a; });
      var activos = C.atributo(eje.a).valores.filter(function (v) { return v.activo; }).map(function (v) { return v.id; });
      eje.v = activos.every(function (v) { return eje.v.indexOf(v) >= 0; }) ? [] : activos;
      pintarVariantes(); pintarResumenP(); guardado();
    },
    'pn-nuevo-valor': function (el) {
      var a = C.atributo(el.dataset.a), color = a.tipo === 'color';
      C.burbuja(el, '<div class="bloque" style="gap:12px"><b class="peso">Nuevo valor de ' + e(a.nombre.toLowerCase()) + '</b>' +
        '<div class="campo"><label for="nv-nombre">Nombre</label><div style="display:flex;gap:8px">' + (color ? '<input type="color" id="nv-hex" value="#7A6A58" aria-label="Color de la muestra" style="width:48px;height:48px;border:1px solid var(--borde);border-radius:8px;padding:4px;background:var(--tarjeta)">' : '') +
        '<input class="control" id="nv-nombre" placeholder="' + (color ? 'Por ejemplo: Mostaza' : 'Por ejemplo: XXXL') + '" autocomplete="off"></div></div>' +
        '<button class="btn btn-2" data-accion="pn-nuevo-valor-ok" data-a="' + a.id + '">' + C.ic('plus') + 'Agregar</button>' +
        '<span class="suave chico">Queda en el atributo: lo puede usar en otros productos.</span></div>');
      var n = document.getElementById('nv-nombre');
      n.focus();
      n.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); C.acciones['pn-nuevo-valor-ok']({ dataset: { a: a.id } }); } });
    },
    'pn-nuevo-valor-ok': function (el) {
      var a = C.atributo(el.dataset.a), nombre = document.getElementById('nv-nombre').value.trim();
      if (!nombre) { document.getElementById('nv-nombre').focus(); return; }
      var ya = a.valores.find(function (v) { return C.norm(v.nombre) === C.norm(nombre); });
      var b = borradorP(), eje = b.ejes.find(function (x) { return x.a === a.id; });
      if (ya) { ya.activo = true; if (eje.v.indexOf(ya.id) < 0) eje.v.push(ya.id); C.cerrarTodo(); pintarVariantes(); pintarResumenP(); C.aviso('«' + ya.nombre + '» ya existía: quedó elegido.', { icono: 'info' }); return; }
      var v = { id: slug(nombre), nombre: nombre, activo: true };
      while (a.valores.some(function (x) { return x.id === v.id; })) v.id += '-2';
      if (a.tipo === 'color') v.hex = document.getElementById('nv-hex').value;
      a.valores.push(v); eje.v.push(v.id);
      C.cerrarTodo(); pintarVariantes(); pintarResumenP(); guardado();
      C.aviso('Agregó «' + nombre + '» a ' + a.nombre.toLowerCase() + '.', { boton: 'Deshacer', fn: function () { a.valores.pop(); eje.v.splice(eje.v.indexOf(v.id), 1); pintarVariantes(); pintarResumenP(); guardado(); } });
    },
    'pn-stock': function (el) {
      var b = borradorP(), n = C.leerCelda(el);
      if (n) b.stock[el.dataset.clave] = n; else delete b.stock[el.dataset.clave];
      C.sumarMatriz(el.closest('table')); pintarResumenP(); guardado();
    },
    'pn-stock-unico': function (el) {
      var b = borradorP(), n = C.leerCelda(el);
      if (n) b.stock[''] = n; else delete b.stock[''];
      pintarResumenP(); guardado();
    },
    'crear-producto': function () {
      var b = borradorP(), prob = problemaP(b);
      if (prob) {
        var f = prob[1] && document.getElementById(prob[1]);
        if (!f) f = document.getElementById('pn-var');
        if (f) { f.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (f.focus) f.focus({ preventScroll: true }); }
        return;
      }
      var E = C.E, base = slug(b.nombre), id = base, i = 2;
      while (C.producto(id)) id = base + '-' + i++;
      var p = {
        id: id, nombre: b.nombre.trim(), codigo: (b.codigo || codigoDe(b.nombre) || 'PROD').toUpperCase(), cat: b.cat,
        precio: Math.round(C.leerMonto(b.precio) * 100) / 100, costo: C.leerMonto(b.costo) > 0 ? Math.round(C.leerMonto(b.costo) * 100) / 100 : 0,
        ejes: b.varias ? C.copia(b.ejes.filter(function (x) { return x.v.length; })) : [], datos: C.copia(b.datos), stock: {}, precios: {}, activo: true, creado: C.ahora(), foto: b.foto || undefined, nota: b.nota
      };
      var sede = E.sesion.sede, ahora = C.ahora(), total = 0;
      C.variantes(p).forEach(function (v) {
        var n = +b.stock[v.clave] || 0;
        p.stock[v.clave] = {}; D.sedes.forEach(function (s) { p.stock[v.clave][s.id] = s.id === sede ? n : 0; });
        if (n) { total += n; E.ajustes.push({ p: id, v: v.clave, cant: n, motivo: 'Stock inicial', fecha: ahora, quien: E.sesion.persona, sede: sede }); }
      });
      E.productos.push(p);
      E.borradores.producto = null;
      C.guardar();
      C.ir('producto-' + id);
      setTimeout(function () {
        C.aviso('Creó ' + p.nombre + (p.ejes.length ? ' con ' + C.variantes(p).length + (C.variantes(p).length === 1 ? ' combinación' : ' combinaciones') : '') + (total ? ' y ' + total + ' prendas en stock' : '') + '.', { boton: 'Crear otro', fn: function () { C.ir('producto-nuevo'); }, ms: 9000 });
      }, 30);
    }
  });

  /* ======================== Atributos ======================== */
  C.ruta('atributos', function () {
    var E = C.E;
    var grupo = function (titulo, texto, lista) {
      return '<section class="bloque" aria-label="' + e(titulo) + '"><div><h2>' + e(titulo) + '</h2><p class="medio" style="margin:4px 0 0">' + texto + '</p></div><div class="atributos">' +
        lista.map(function (a) {
          var activos = a.valores.filter(function (v) { return v.activo; }), inactivos = a.valores.length - activos.length, uso = usoAtributo(a.id);
          return '<button class="tarjeta atributo" data-accion="editar-atributo" data-id="' + a.id + '" aria-label="Editar ' + e(a.nombre) + '">' +
            '<span class="atributo__enc"><span class="accion__ico">' + C.ic(a.tipo === 'color' ? 'palette' : a.separa ? 'ruler' : 'tag') + '</span>' +
              '<span style="flex:1"><b class="peso" style="font-size:var(--t-card)">' + e(a.nombre) + '</b><br><span class="suave chico">' + activos.length + (activos.length === 1 ? ' valor' : ' valores') + (inactivos ? ', ' + inactivos + ' desactivado' + (inactivos === 1 ? '' : 's') : '') + '. Lo usan ' + uso + (uso === 1 ? ' producto' : ' productos') + '.</span></span>' +
              C.ic('pencil', 'ic-16') + '</span>' +
            '<span class="valores">' + activos.slice(0, 12).map(function (v) { return '<span class="valor">' + C.valorHTML(a.id, v.id) + '</span>'; }).join('') + (activos.length > 12 ? '<span class="valor">y ' + (activos.length - 12) + ' más</span>' : '') + '</span>' +
          '</button>';
        }).join('') + '</div></section>';
    };
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Atributos', bajada: '<span class="medio">Las características de sus productos: tallas, colores, material. Se usan al crear productos y al vender.</span>',
        acciones: '<button class="btn btn-principal" data-accion="nuevo-atributo">' + C.ic('plus') + 'Crear atributo</button>' }) +
      '<div class="bloque" style="gap:var(--s-7)">' +
        grupo('Separan el stock', 'Cada valor lleva su propio stock. Un polo en 4 tallas y 3 colores son 12 combinaciones, cada una con su cantidad y su código.', E.atributos.filter(function (a) { return a.separa; })) +
        grupo('Solo describen', 'Ayudan a buscar y a ordenar, pero no separan el stock.', E.atributos.filter(function (a) { return !a.separa; })) +
      '</div></div>';
    C.pantalla({ titulo: 'Atributos', activo: 'atributos', html: html });
    if (E.abrirNuevoAtributo) { E.abrirNuevoAtributo = false; abrirEditor(null); }
  });

  function abrirEditor(a) {
    var nuevo = !a, ed = a ? C.copia(a) : { id: '', nombre: '', separa: true, tipo: 'lista', valores: [] };
    var panel = C.panel({
      titulo: nuevo ? 'Crear atributo' : 'Editar ' + a.nombre.toLowerCase(),
      html: '<div class="campo"><label for="at-nombre">Nombre</label><input class="control" id="at-nombre" value="' + e(ed.nombre) + '"' + (nuevo ? ' data-foco' : '') + ' placeholder="Por ejemplo: Largo de manga"></div>' +
        (nuevo ? '<div class="bloque" style="gap:4px">' +
          '<label class="interruptor"><input type="checkbox" id="at-separa" checked><span class="pista"></span><span>Separa el stock<br><span class="suave chico">Como la talla: cada valor lleva su cantidad.</span></span></label>' +
          '<label class="interruptor"><input type="checkbox" id="at-color"><span class="pista"></span><span>Es un color<br><span class="suave chico">Cada valor lleva su muestra.</span></span></label></div>'
          : '<p class="etiqueta" style="align-self:flex-start">' + C.ic(ed.separa ? 'layers' : 'tag', 'ic-16') + (ed.separa ? 'Separa el stock' : 'Solo describe') + '</p>') +
        '<div class="campo"><span class="campo__rotulo">Valores</span><div class="editor-valores" id="at-valores"></div>' +
          '<span class="campo__nota">Ordénelos como quiere verlos al vender. Uno que ya no usa se desactiva: deja de aparecer, pero lo vendido no cambia.</span></div>' +
        '<div class="campo"><label for="at-agregar">Agregar valores</label><div style="display:flex;gap:8px"><input class="control" id="at-agregar" placeholder="Uno o varios, separados por comas" autocomplete="off">' +
          '<button class="btn btn-2" id="at-agregar-ok">' + C.ic('plus') + 'Agregar</button></div><div id="at-msj" aria-live="polite"></div></div>',
      pie: '<button class="btn btn-principal" id="at-ok">' + C.ic('check') + (nuevo ? 'Crear atributo' : 'Guardar cambios') + '</button>',
      alMontar: function (el) {
        var lista = el.querySelector('#at-valores');
        function pintar() {
          var color = ed.tipo === 'color';
          lista.innerHTML = ed.valores.length ? ed.valores.map(function (v, i) {
            var uso = a && !nuevo && C.atributo(a.id).valores.some(function (x) { return x.id === v.id; }) ? usoValor(a.id, v.id) : 0;
            return '<div class="editor-valor' + (v.activo ? '' : ' inactivo') + '" data-i="' + i + '">' +
              '<span class="mover"><button data-mover="-1" aria-label="Subir ' + e(v.nombre) + '"' + (i === 0 ? ' disabled' : '') + '>' + C.ic('chevron-up', 'ic-16') + '</button><button data-mover="1" aria-label="Bajar ' + e(v.nombre) + '"' + (i === ed.valores.length - 1 ? ' disabled' : '') + '>' + C.ic('chevron-down', 'ic-16') + '</button></span>' +
              (color ? '<input type="color" value="' + e(v.hex || '#888888') + '" aria-label="Muestra de ' + e(v.nombre) + '" data-hex="' + i + '">' : '<span></span>') +
              '<input type="text" value="' + e(v.nombre) + '" aria-label="Nombre del valor" data-nombre="' + i + '">' +
              '<span class="suave chico" style="white-space:nowrap">' + (uso ? 'En ' + uso : '') + '</span>' +
              '<label class="interruptor" title="' + (v.activo ? 'Activo' : 'Desactivado') + '"><input type="checkbox"' + (v.activo ? ' checked' : '') + ' data-activo="' + i + '" aria-label="' + e(v.nombre) + ' activo"><span class="pista"></span></label>' +
            '</div>';
          }).join('') : '<p class="suave chico" style="margin:0;padding:16px">Todavía no tiene valores. Agréguelos abajo.</p>';
        }
        function agregar() {
          var inp = el.querySelector('#at-agregar'), partes = inp.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean), repetidos = [], n = 0;
          partes.forEach(function (nombre) {
            if (ed.valores.some(function (v) { return C.norm(v.nombre) === C.norm(nombre); })) { repetidos.push(nombre); return; }
            var v = { id: slug(nombre), nombre: nombre, activo: true };
            while (ed.valores.some(function (x) { return x.id === v.id; })) v.id += '-2';
            if (ed.tipo === 'color') v.hex = '#888888';
            ed.valores.push(v); n++;
          });
          inp.value = '';
          el.querySelector('#at-msj').innerHTML = repetidos.length ? '<p class="estado neutro">' + C.ic('info') + '<span>Ya estaba: ' + e(repetidos.join(', ')) + '.</span></p>' : n ? '<p class="estado ok">' + C.ic('circle-check') + '<span>Agregó ' + n + (n === 1 ? ' valor' : ' valores') + '.</span></p>' : '';
          pintar(); inp.focus();
        }
        pintar();
        el.querySelector('#at-agregar-ok').addEventListener('click', agregar);
        el.querySelector('#at-agregar').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); agregar(); } });
        var cc = el.querySelector('#at-color');
        if (cc) cc.addEventListener('change', function () { ed.tipo = cc.checked ? 'color' : 'lista'; ed.valores.forEach(function (v) { if (cc.checked && !v.hex) v.hex = '#888888'; }); pintar(); });
        lista.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-mover]'); if (!b) return;
          var i = +b.closest('.editor-valor').dataset.i, j = i + +b.dataset.mover;
          var x = ed.valores.splice(i, 1)[0]; ed.valores.splice(j, 0, x);
          pintar();
          var otro = lista.querySelector('.editor-valor[data-i="' + j + '"] [data-mover="' + b.dataset.mover + '"]:not([disabled])') || lista.querySelector('.editor-valor[data-i="' + j + '"] [data-mover]:not([disabled])');
          if (otro) otro.focus();
        });
        lista.addEventListener('change', function (ev) {
          var t = ev.target;
          if (t.dataset.activo != null) { ed.valores[+t.dataset.activo].activo = t.checked; pintar(); }
          if (t.dataset.hex != null) ed.valores[+t.dataset.hex].hex = t.value;
          if (t.dataset.nombre != null) { var v = t.value.trim(); if (v) ed.valores[+t.dataset.nombre].nombre = v; else t.value = ed.valores[+t.dataset.nombre].nombre; }
        });
        el.querySelector('#at-ok').addEventListener('click', function () {
          var nom = el.querySelector('#at-nombre');
          ed.nombre = nom.value.trim();
          if (!ed.nombre) { nom.setAttribute('aria-invalid', 'true'); nom.focus(); return; }
          if (!ed.valores.length) { el.querySelector('#at-agregar').focus(); el.querySelector('#at-msj').innerHTML = '<p class="campo__error">' + C.ic('alert', 'ic-16') + '<span>Agregue al menos un valor.</span></p>'; return; }
          var E = C.E;
          if (nuevo) {
            ed.separa = el.querySelector('#at-separa').checked;
            ed.id = slug(ed.nombre);
            while (C.atributo(ed.id)) ed.id += '-2';
            E.atributos.push(ed);
            C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso('Creó el atributo ' + ed.nombre.toLowerCase() + '.', { boton: 'Deshacer', fn: function () { E.atributos.splice(E.atributos.indexOf(ed), 1); C.guardar(); C.resolver(); } });
          } else {
            var i = E.atributos.indexOf(a), antes = a;
            E.atributos[i] = ed;
            C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso('Guardó ' + ed.nombre.toLowerCase() + '.', { boton: 'Deshacer', fn: function () { E.atributos[i] = antes; C.guardar(); C.resolver(); } });
          }
        });
      }
    });
    return panel;
  }
  C.acciones['editar-atributo'] = function (el) { abrirEditor(C.atributo(el.dataset.id)); };
  C.acciones['nuevo-atributo'] = function () { abrirEditor(null); };

  /* ======================== Cargar desde una hoja de cálculo ======================== */
  var EJEMPLO = {
    archivo: 'productos-ejemplo.xlsx',
    // La hoja de ejemplo trae tres errores (una talla en palabras, un precio en letras y un código de barras
    // repetido), las bufandas sin costo (RF-CAT-03) y el código de fábrica de las zapatillas (RF-CAT-05)
    columnas: ['Producto', 'Categoría', 'Talla', 'Color', 'Precio', 'Costo', 'Cantidad', 'Código de barras'],
    filas: [
      ['Short de baño', 'Pantalones', 'S', 'Azul marino', '49.90', '21', '5', ''],
      ['Short de baño', 'Pantalones', 'M', 'Azul marino', '49.90', '21', '8', ''],
      ['Short de baño', 'Pantalones', 'L', 'Azul marino', '49.90', '21', '6', ''],
      ['Short de baño', 'Pantalones', 'M', 'Negro', '49.90', '21', '4', ''],
      ['Camisa a cuadros', 'Polos y blusas', 'M', 'Rojo vino', '74.90', '33', '3', ''],
      ['Camisa a cuadros', 'Polos y blusas', 'L', 'Rojo vino', '74.90', '33', '3', ''],
      ['Camisa a cuadros', 'Polos y blusas', 'Mediano', 'Azul marino', '74.90', '33', '2', ''],
      ['Zapatilla de lona', 'Zapatillas', '38', 'Blanco', '89', '40', '4', '7750002438075'],
      ['Zapatilla de lona', 'Zapatillas', '39', 'Blanco', '89', '40', '5', '7750002439072'],
      ['Zapatilla de lona', 'Zapatillas', '40', 'Blanco', 'ochenta y nueve', '40', '5', '7750002440078'],
      ['Zapatilla de lona', 'Zapatillas', '41', 'Blanco', '89', '40', '3', '7750002439072'],
      ['Bufanda tejida', 'Accesorios', '', 'Gris jaspeado', '29.90', '', '10', ''],
      ['Bufanda tejida', 'Accesorios', '', 'Beige', '29.90', '', '8', '']
    ]
  };
  var CAMPOS = [['nombre', 'Nombre del producto'], ['cat', 'Categoría'], ['talla', 'Talla'], ['color', 'Color'], ['precio', 'Precio'], ['costo', 'Costo'], ['stock', 'Cantidad en stock'], ['barras', 'Código de barras de fábrica'], ['', 'No usar']];
  var SINONIMOS = { producto: 'nombre', nombre: 'nombre', categoria: 'cat', talla: 'talla', color: 'color', precio: 'precio', costo: 'costo', cantidad: 'stock', stock: 'stock',
    'codigo de barras': 'barras', barras: 'barras' };
  var TALLAS_EN_PALABRAS = { pequeno: 'S', chico: 'S', mediano: 'M', grande: 'L', 'extra grande': 'XL' };
  var imp = null;

  function nuevoImp() { return { paso: 1, archivo: null, mapa: [], filas: [], arreglos: {}, sinErrores: false, repetida: null }; }
  // RF-CAT-03: la huella de una hoja, para reconocerla si la suben otra vez. Sale de sus columnas y sus filas
  function huellaHoja(columnas, filas) {
    var t = JSON.stringify([columnas, filas]), h = 0;
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 4294967291;
    return filas.length + '-' + h.toString(36);
  }
  function revisarFilas() {
    var m = {}; imp.mapa.forEach(function (c, i) { if (c) m[c] = i; });
    var dato = function (fila, campo) { return m[campo] != null ? String(fila[m[campo]] || '').trim() : ''; };
    var vistos = {};
    return imp.filas.map(function (fila, n) {
      var ar = imp.arreglos[n] || {};
      var r = { n: n, nombre: dato(fila, 'nombre'), catTxt: dato(fila, 'cat'), tallaTxt: ar.talla || dato(fila, 'talla'), colorTxt: dato(fila, 'color'),
        precioTxt: ar.precio || dato(fila, 'precio'), costo: C.leerMonto(dato(fila, 'costo')), stock: parseInt(dato(fila, 'stock'), 10) || 0, errores: [],
        barras: (ar.barras != null ? ar.barras : dato(fila, 'barras')).replace(/[\s-]+/g, '') };
      // RF-CAT-05: el código de fábrica es de una sola prenda, en la hoja y en la tienda
      if (r.barras) {
        var de = C.varianteDeBarras(r.barras);
        var prob = !/^\d+$/.test(r.barras) ? 'El código de barras «' + r.barras + '» lleva algo que no es un número'
          : D.largosBarras.indexOf(r.barras.length) < 0 ? 'El código de barras ' + r.barras + ' tiene ' + r.barras.length + ' números y no es uno de fábrica'
          : vistos[r.barras] != null ? 'El código de barras ' + r.barras + ' ya está en la fila ' + (vistos[r.barras] + 2) + '. Un código es de una sola prenda'
          : de ? 'El código de barras ' + r.barras + ' ya lo tiene ' + nombreVariante(de.p, de.clave) : '';
        if (prob) r.errores.push({ campo: 'barras', t: prob }); else vistos[r.barras] = n;
      }
      var cat = D.categorias.find(function (c) { return C.norm(c.nombre) === C.norm(r.catTxt); });
      r.cat = cat ? cat.id : null;
      if (!r.nombre) r.errores.push({ campo: 'nombre', t: 'Falta el nombre' });
      if (!cat) r.errores.push({ campo: 'cat', t: 'No reconocemos la categoría «' + r.catTxt + '»' });
      r.precio = C.leerMonto(r.precioTxt);
      if (!(r.precio > 0)) r.errores.push({ campo: 'precio', t: 'El precio «' + r.precioTxt + '» no es un número' });
      if (r.tallaTxt) {
        var cands = C.E.atributos.filter(function (a) { return a.separa && a.tipo !== 'color' && a.valores.some(function (v) { return v.activo && C.norm(v.nombre) === C.norm(r.tallaTxt); }); });
        var pref = cat && cat.grupo === 'Calzado' ? 'talla-calzado' : cat && cat.id === 'pantalones' && /^\d+$/.test(r.tallaTxt) ? 'talla-pantalon' : 'talla';
        var a = cands.find(function (x) { return x.id === pref; }) || cands[0];
        if (a) { r.tallaA = a.id; r.talla = a.valores.find(function (v) { return C.norm(v.nombre) === C.norm(r.tallaTxt); }).id; }
        else r.errores.push({ campo: 'talla', t: 'No reconocemos la talla «' + r.tallaTxt + '»', sugerencia: TALLAS_EN_PALABRAS[C.norm(r.tallaTxt)] });
      }
      if (r.colorTxt) {
        var col = C.atributo('color').valores.find(function (v) { return C.norm(v.nombre) === C.norm(r.colorTxt); });
        if (col) r.color = col.id; else r.errores.push({ campo: 'color', t: 'No reconocemos el color «' + r.colorTxt + '»' });
      }
      return r;
    });
  }
  function armarProductos(filas) {
    var por = {};
    filas.filter(function (r) { return !r.errores.length; }).forEach(function (r) {
      var k = C.norm(r.nombre);
      if (!por[k]) por[k] = { nombre: r.nombre, cat: r.cat, precio: r.precio, costo: 0, ejes: [], stock: {}, barras: {}, filas: 0 };
      var p = por[k];
      // RF-CAT-03: la prenda que llega sin costo se carga igual y queda «costo por completar»
      if (!p.costo && r.costo > 0) p.costo = r.costo;
      var ejes = [];
      if (r.talla) ejes.push([r.tallaA, r.talla]);
      if (r.color) ejes.push(['color', r.color]);
      ejes.forEach(function (x) {
        var eje = p.ejes.find(function (j) { return j.a === x[0]; });
        if (!eje) { eje = { a: x[0], v: [] }; p.ejes.push(eje); }
        if (eje.v.indexOf(x[1]) < 0) eje.v.push(x[1]);
      });
      var clave = ejes.map(function (x) { return x[1]; }).join('|');
      p.stock[clave] = (p.stock[clave] || 0) + r.stock;
      if (r.barras) p.barras[clave] = r.barras;
      p.filas++;
    });
    return Object.keys(por).map(function (k) {
      var p = por[k];
      p.ejes.sort(function (x, y) { return (x.a === 'color') - (y.a === 'color'); });
      p.ejes.forEach(function (eje) { var orden = C.atributo(eje.a).valores.map(function (v) { return v.id; }); eje.v.sort(function (a, b) { return orden.indexOf(a) - orden.indexOf(b); }); });
      return p;
    });
  }

  C.ruta('importar', function () {
    if (!puedeCrear()) { sinPermisoCrear('Cargar productos'); return; }
    if (!imp) imp = nuevoImp();
    var pasos = [['Elegir el archivo'], ['Revisar las columnas'], ['Revisar y cargar']];
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['productos', 'Productos'], titulo: 'Cargar desde una hoja de cálculo',
        bajada: '<span class="medio">Traiga su lista de productos de una vez: una fila por cada talla y color.</span>' }) +
      '<nav class="pasos" aria-label="Pasos"><ol>' + pasos.map(function (p, i) {
        var n = i + 1, cls = n < imp.paso ? 'hecho' : n === imp.paso ? 'actual' : '';
        return '<li class="' + cls + '"' + (n === imp.paso ? ' aria-current="step"' : '') + '><span class="n">' + (n < imp.paso ? C.ic('check', 'ic-16') : n) + '</span>' + e(p[0]) + '</li>';
      }).join('') + '</ol></nav>' +
      '<div id="imp-cuerpo" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Cargar productos', activo: 'productos', html: html });
    // RF-CAT-03: la misma hoja no se carga dos veces. Se dice apenas se elige, antes de crear nada
    if (imp.paso > 1 && imp.repetida) pasoRepetida(); else ({ 1: paso1, 2: paso2, 3: paso3 })[imp.paso]();
  });
  function pasoRepetida() {
    var c = imp.repetida, siguen = c.productos.filter(function (id) { return C.producto(id); });
    document.getElementById('imp-cuerpo').innerHTML =
      '<section class="tarjeta bloque" aria-labelledby="t-rep"><div class="bloque__enc"><h2 id="t-rep">Esta hoja ya se cargó</h2><span class="etiqueta">' + C.ic('sheet', 'ic-16') + e(imp.archivo) + '</span></div>' +
        '<p class="aviso" style="margin:0">' + C.ic('alert', 'ic-16') + '<span><b>No se carga otra vez: así su stock no se duplica.</b> Es la misma hoja, fila por fila, que cargó ' + quienCuando(c.quien, c.fecha) + (c.archivo !== imp.archivo ? ', con el nombre ' + e(c.archivo) : '') + '.</span></p>' +
        '<dl class="resumen-filas"><dt>Filas de la hoja</dt><dd class="num">' + C.numero(imp.filas.length) + '</dd>' +
          '<dt>Productos que creó esa vez</dt><dd class="num">' + C.numero(c.productos.length) + '</dd>' +
          '<dt>Prendas que entraron a ' + e(C.sede(c.sede).nombre) + '</dt><dd class="num">' + C.numero(c.prendas) + '</dd></dl>' +
        (siguen.length ? '<p class="medio" style="margin:0">Lo que creó: ' + siguen.map(function (id) { return '<a href="#producto-' + e(id) + '">' + e(C.producto(id).nombre) + '</a>'; }).join(', ') + '.</p>' : '') +
        '<p class="medio" style="margin:0">Ahora no se creó nada. Si le llegó más mercadería de esos productos, regístrela como una compra. Si la hoja trae productos nuevos, súbalos en una hoja aparte.</p>' +
        '<div class="botones"><button class="btn btn-principal" data-accion="imp-atras">' + C.ic('arrow-left') + 'Elegir otro archivo</button>' +
          (!C.puedeComprar || C.puedeComprar() ? '<a class="btn btn-2" href="#compra-nueva">' + C.ic('shopping-bag') + 'Registrar una compra</a>' : '') + '</div>' +
      '</section>';
  }

  function paso1() {
    document.getElementById('imp-cuerpo').innerHTML =
      '<label class="soltar" id="imp-soltar" for="imp-archivo">' +
        '<span class="vacio__ico">' + C.ic('upload', 'ic-28') + '</span><b class="peso" style="font-size:var(--t-card)"><span class="solo-compu">Suelte aquí su archivo o haga clic para elegirlo</span><span class="solo-cel">Toque para elegir su archivo</span></b>' +
        '<span class="medio">Excel, Google Sheets descargado o CSV. En esta maqueta, cualquier archivo carga el ejemplo.</span>' +
        '<input type="file" id="imp-archivo" accept=".xlsx,.xls,.csv" data-cambio="imp-archivo"></label>' +
      '<div class="tarjeta bloque"><h2>Cómo armar la hoja</h2>' +
        '<p class="medio" style="margin:0">Una fila por cada talla y color. Las columnas pueden estar en cualquier orden y con otros nombres: en el siguiente paso nos dice cuál es cuál. El costo y el código de barras de fábrica pueden ir vacíos: la prenda sin costo se carga igual y queda con «Costo por completar».</p>' +
        '<div class="tabla-caja" style="box-shadow:none"><div class="tabla-scroll"><table class="tabla"><thead><tr>' + EJEMPLO.columnas.map(function (c) { return '<th>' + e(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          EJEMPLO.filas.slice(0, 3).map(function (f) { return '<tr>' + f.map(function (x) { return '<td>' + e(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>' +
        '<div class="botones"><button class="btn btn-principal" data-accion="imp-ejemplo">' + C.ic('sheet') + 'Usar el archivo de ejemplo</button>' +
        '<button class="btn btn-2" data-accion="imp-plantilla">' + C.ic('download') + 'Descargar la plantilla</button></div>' +
      '</div>';
    var z = document.getElementById('imp-soltar');
    z.ondragover = function (ev) { ev.preventDefault(); z.classList.add('encima'); };
    z.ondragleave = function () { z.classList.remove('encima'); };
    z.ondrop = function (ev) { ev.preventDefault(); z.classList.remove('encima'); var f = ev.dataTransfer.files[0]; if (f) empezar(f.name); };
  }
  function empezar(nombre) {
    imp = nuevoImp();
    imp.archivo = nombre;
    imp.filas = C.copia(EJEMPLO.filas);
    imp.columnas = EJEMPLO.columnas.slice();
    imp.mapa = imp.columnas.map(function (c) { return SINONIMOS[C.norm(c)] || ''; });
    // RF-CAT-03: si esta misma hoja ya se cargó, se dice ahora, antes de revisar nada
    imp.huella = huellaHoja(imp.columnas, imp.filas);
    imp.repetida = extra().cargas.find(function (c) { return c.huella === imp.huella; }) || null;
    imp.paso = 2;
    C.resolver();
  }
  function paso2() {
    document.getElementById('imp-cuerpo').innerHTML =
      '<div class="tarjeta bloque"><div class="bloque__enc"><h2>¿Qué tiene cada columna?</h2><span class="etiqueta">' + C.ic('sheet', 'ic-16') + e(imp.archivo) + '</span></div>' +
        '<p class="medio" style="margin:0">Reconocimos las columnas de su archivo. Revise que cada una vaya al lugar correcto.</p>' +
        '<div class="tabla-caja" style="box-shadow:none"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Columna de su archivo</th><th>Primer dato</th><th>Va a</th></tr></thead><tbody>' +
        imp.columnas.map(function (c, i) {
          return '<tr><td class="peso">' + e(c) + '</td><td class="suave">' + e(imp.filas[0][i] || '—') + '</td><td style="min-width:220px"><select class="control" data-cambio="imp-mapa" data-i="' + i + '" aria-label="A dónde va ' + e(c) + '">' +
            CAMPOS.map(function (k) { return '<option value="' + k[0] + '"' + (imp.mapa[i] === k[0] ? ' selected' : '') + '>' + e(k[1]) + '</option>'; }).join('') + '</select></td></tr>';
        }).join('') + '</tbody></table></div></div>' +
        '<div id="imp-falta"></div>' +
        '<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between"><button class="btn btn-2" data-accion="imp-atras">' + C.ic('arrow-left') + 'Elegir otro archivo</button>' +
        '<button class="btn btn-principal" data-accion="imp-seguir">Seguir' + C.ic('arrow-right') + '</button></div>' +
      '</div>';
    faltaColumna();
  }
  function faltaColumna() {
    var falta = ['nombre', 'precio'].filter(function (k) { return imp.mapa.indexOf(k) < 0; });
    var cont = document.getElementById('imp-falta');
    if (cont) cont.innerHTML = falta.length ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Falta elegir la columna de ' + falta.map(function (k) { return CAMPOS.find(function (c) { return c[0] === k; })[1].toLowerCase(); }).join(' y de ') + '.</span></p>' : '';
    return falta.length;
  }
  function paso3() {
    var filas = revisarFilas(), malas = filas.filter(function (r) { return r.errores.length; }), prods = armarProductos(filas);
    var sede = C.sede(C.E.sesion.sede).nombre;
    var prendas = prods.reduce(function (a, p) { return a + Object.keys(p.stock).reduce(function (b, k) { return b + p.stock[k]; }, 0); }, 0);
    var combos = prods.reduce(function (a, p) { return a + Object.keys(p.stock).length; }, 0);
    var html = '<section class="cifras" aria-label="Resumen de la carga">' +
        '<div class="cifra"><span class="rotulo">Productos nuevos</span><b>' + prods.length + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Tallas y colores</span><b>' + combos + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Prendas a ' + e(sede) + '</span><b>' + C.numero(prendas) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Filas para revisar</span><b>' + malas.length + '</b>' + (malas.length ? '<span class="estado error">' + C.ic('alert') + '<span>Corríjalas abajo</span></span>' : '<span class="estado ok">' + C.ic('circle-check') + '<span>Todo en orden</span></span>') + '</div>' +
      '</section>';
    if (malas.length) html += '<section class="tarjeta bloque" aria-labelledby="t-malas"><h2 id="t-malas">Filas para revisar</h2>' +
      '<p class="medio" style="margin:0">No se guarda nada hasta que las corrija o decida cargar sin ellas.</p>' +
      '<div class="lista-simple">' + malas.map(function (r) {
        return r.errores.map(function (er) {
          return '<div class="fila-error"><span class="estado error">' + C.ic('alert') + '<span>Fila ' + (r.n + 2) + ': ' + e(er.t) + '.</span></span><span class="suave chico">' + e(r.nombre) + (r.tallaTxt ? ', ' + e(r.tallaTxt) : '') + (r.colorTxt ? ', ' + e(r.colorTxt) : '') + '</span>' +
            '<span class="fila-error__arreglo">' + (er.campo === 'talla' && er.sugerencia ? '<button class="btn btn-2" data-accion="imp-arreglar" data-n="' + r.n + '" data-campo="talla" data-valor="' + e(er.sugerencia) + '">Usar ' + e(er.sugerencia) + '</button>'
              : er.campo === 'precio' ? '<input class="control control-monto" style="width:140px" inputmode="decimal" placeholder="' + e(C.soles(0)) + '" aria-label="Precio correcto de la fila ' + (r.n + 2) + '" data-cambio="imp-arreglar-input" data-n="' + r.n + '" data-campo="precio">'
              // RF-CAT-05: el código repetido se corrige aquí o la fila entra sin código de fábrica
              : er.campo === 'barras' ? '<span class="c1-arreglo"><input class="control mono" inputmode="numeric" autocomplete="off" placeholder="Código correcto" aria-label="Código de barras correcto de la fila ' + (r.n + 2) + '" data-cambio="imp-arreglar-barras" data-n="' + r.n + '">' +
                '<button class="btn btn-2" data-accion="imp-arreglar" data-n="' + r.n + '" data-campo="barras" data-valor="">Cargar sin código</button></span>' : '') + '</span></div>';
        }).join('');
      }).join('') + '</div></section>';
    // RF-CAT-03: las prendas que llegan sin costo se cargan igual y quedan «costo por completar»
    var sinC = prods.filter(sinCosto);
    if (sinC.length) html += '<p class="aviso" style="margin:0">' + C.ic('alert', 'ic-16') + '<span><b>' + (sinC.length === 1 ? '1 producto llega' : sinC.length + ' productos llegan') + ' sin costo: ' + e(sinC.map(function (p) { return p.nombre; }).join(', ')) + '.</b> ' +
      'Se ' + (sinC.length === 1 ? 'carga' : 'cargan') + ' igual y ' + (sinC.length === 1 ? 'queda' : 'quedan') + ' con «Costo por completar»: su ganancia se muestra incompleta hasta que escriba el costo en su ficha o registre su compra.</span></p>';
    html += '<section class="tarjeta bloque" aria-labelledby="t-crea"><h2 id="t-crea">Se crean estos productos</h2><div class="lista-simple">' + prods.map(function (p) {
      var f = { nombre: p.nombre, cat: p.cat, ejes: p.ejes, stock: {} }, n = Object.keys(p.stock).reduce(function (a, k) { return a + p.stock[k]; }, 0), nb = Object.keys(p.barras).length;
      return '<div style="display:flex;gap:12px;align-items:center;padding:12px 0">' + C.mini(f) + '<span class="prod__texto" style="flex:1"><b>' + e(p.nombre) + '</b><span>' + e(C.categoria(p.cat).nombre) + ', ' + e(C.textoEjes(f).toLowerCase()) +
          (nb ? ', ' + C.cuenta(nb, 'código', 'códigos') + ' de fábrica' : '') + '</span>' + (sinCosto(p) ? POR_COMPLETAR : '') + '</span>' +
        '<span class="der chico"><b class="num peso" style="font-size:var(--t-body)">' + C.soles(p.precio) + '</b><br><span class="suave">' + n + ' en stock</span></span></div>';
    }).join('') + '</div></section>';
    html += '<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between;align-items:center"><button class="btn btn-2" data-accion="imp-atras">' + C.ic('arrow-left') + 'Volver a las columnas</button>' +
      '<span style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">' + (malas.length ? '<button class="enlace" data-accion="imp-cargar" data-sin="1">' + (malas.length === 1 ? 'Cargar sin esa fila' : 'Cargar sin esas ' + malas.length + ' filas') + '</button>' : '') +
      '<button class="btn btn-principal" data-accion="imp-cargar"' + (malas.length ? ' aria-disabled="true"' : '') + '>' + C.ic('upload') + 'Cargar ' + C.cuenta(prods.length, 'producto', 'productos') + '</button></span></div>';
    document.getElementById('imp-cuerpo').innerHTML = html;
  }

  Object.assign(C.acciones, {
    'imp-archivo': function (el) { if (el.files && el.files[0]) empezar(el.files[0].name); },
    'imp-ejemplo': function () { empezar(EJEMPLO.archivo); },
    'imp-plantilla': function () { C.aviso('En el sistema real se descarga la plantilla con las columnas listas.', { icono: 'download' }); },
    'imp-mapa': function (el) { imp.mapa[+el.dataset.i] = el.value; faltaColumna(); },
    'imp-atras': function () { imp.paso = imp.paso === 3 ? 2 : 1; if (imp.paso === 1) imp = nuevoImp(); C.resolver(); },
    'imp-seguir': function () { if (faltaColumna()) return; imp.paso = 3; C.resolver(); },
    'imp-arreglar': function (el) { var a = imp.arreglos[el.dataset.n] = imp.arreglos[el.dataset.n] || {}; a[el.dataset.campo] = el.dataset.valor; paso3(); },
    'imp-arreglar-input': function (el) {
      if (!(C.leerMonto(el.value) > 0)) return;
      var a = imp.arreglos[el.dataset.n] = imp.arreglos[el.dataset.n] || {}; a[el.dataset.campo] = el.value; paso3();
    },
    'imp-arreglar-barras': function (el) {
      var v = el.value.replace(/[\s-]+/g, '');
      if (!v) return;
      var a = imp.arreglos[el.dataset.n] = imp.arreglos[el.dataset.n] || {}; a.barras = v; paso3();
    },
    'imp-cargar': function (el) {
      // RF-CAT-03: una hoja que ya se cargó no crea nada
      if (imp.repetida) { C.resolver(); return; }
      var filas = revisarFilas(), malas = filas.filter(function (r) { return r.errores.length; });
      if (malas.length && !el.dataset.sin) { var f = document.querySelector('.fila-error .btn, .fila-error input'); if (f) f.focus(); return; }
      var E = C.E, sede = E.sesion.sede, ahora = C.ahora(), creados = [], prendas = 0, sinC = 0;
      armarProductos(filas).forEach(function (q) {
        var base = slug(q.nombre), id = base, i = 2;
        while (C.producto(id)) id = base + '-' + i++;
        var p = { id: id, nombre: q.nombre, codigo: codigoDe(q.nombre), cat: q.cat, precio: q.precio, costo: q.costo, ejes: q.ejes, datos: {}, stock: {}, precios: {}, barrasFabrica: q.barras, activo: true, creado: ahora };
        C.variantes(p).forEach(function (v) {
          var n = q.stock[v.clave] || 0;
          p.stock[v.clave] = {}; D.sedes.forEach(function (s) { p.stock[v.clave][s.id] = s.id === sede ? n : 0; });
          if (n) { prendas += n; E.ajustes.push({ p: id, v: v.clave, cant: n, motivo: 'Carga desde hoja de cálculo', fecha: ahora, quien: E.sesion.persona, sede: sede }); }
        });
        if (sinCosto(p)) sinC++;
        E.productos.push(p); creados.push(id);
      });
      // Queda anotada la hoja, con su huella: si la suben otra vez, no se carga de nuevo
      var x = extra(), carga = { huella: imp.huella, archivo: imp.archivo, fecha: ahora, quien: yo(), sede: sede, productos: creados, prendas: prendas };
      x.cargas.push(carga);
      imp = null;
      Object.assign(E.filtros.productos, { guardado: 'todos', q: '' });
      C.guardar(); C.ir('productos');
      setTimeout(function () {
        C.aviso('Cargó ' + C.cuenta(creados.length, 'producto', 'productos') + ' con ' + C.prendas(prendas) + '.' + (sinC ? (sinC === 1 ? ' A 1 le falta el costo: véalo' : ' A ' + sinC + ' les falta el costo: véalos') + ' en «Costo por completar».' : ''), { icono: 'upload', boton: 'Deshacer', ms: 9000, fn: function () {
          E.productos = E.productos.filter(function (p) { return creados.indexOf(p.id) < 0; });
          E.ajustes = E.ajustes.filter(function (a) { return creados.indexOf(a.p) < 0; });
          x.cargas.splice(x.cargas.indexOf(carga), 1);
          C.guardar(); C.resolver();
        } });
      }, 30);
    }
  });

  /* ======================== Propuesta: el precio mínimo y la historia del precio (no está en las olas 0 a 4) ======================== */
  function r2(x) { return Math.round(x * 100) / 100; }
  // El precio mínimo de un producto, o null si no tiene. La caja (pdv.js) lo pide si la regla de la tienda lo dice
  C.precioMinimo = function (id) {
    var m = C.E && C.E.preciosMinimos ? C.E.preciosMinimos[id] : null;
    return m > 0 ? m : null;
  };
  function formaPrecio(id) { return D.formasPrecio.find(function (f) { return f.id === id; }) || D.formasPrecio[0]; }
  function redondeoPrecio(id) { return D.redondeosPrecio.find(function (r) { return r.id === id; }) || D.redondeosPrecio[0]; }
  // El precio nuevo. «valor» es el porcentaje, el monto o el precio. Se redondea al más cercano que termine así
  function precioNuevo(precio, f, valor, red) {
    var x = f.tipo === 'pct' ? precio * (1 + f.signo * valor / 100) : f.tipo === 'monto' ? precio + f.signo * valor : valor;
    if (f.tipo !== 'fijo' && red && red.termina != null) x = Math.round(x - red.termina) + red.termina;
    return r2(x);
  }
  // «subir 7 %, que termine en ,90»
  function textoLote(l) {
    var f = formaPrecio(l.forma), red = redondeoPrecio(l.redondeo);
    var t = f.tipo === 'pct' ? (f.signo > 0 ? 'subir ' : 'bajar ') + C.pct(l.valor / 100) : f.tipo === 'monto' ? (f.signo > 0 ? 'sumar ' : 'restar ') + C.soles(l.valor) : 'poner ' + C.soles(l.valor);
    return t + (f.tipo !== 'fijo' && red.termina != null ? ', ' + primero(red.t) : '');
  }
  // Un lote se aplica entero: cada producto toma su precio nuevo y lo anota en su historia
  function aplicarLote(lote) {
    lote.cambios.forEach(function (c) {
      var p = C.producto(c.p);
      if (!p) return;
      p.precio = c.despues.precio; p.precios = C.copia(c.despues.precios);
      (p.historiaPrecio = p.historiaPrecio || []).push({ fecha: lote.desde, antes: c.antes.precio, despues: c.despues.precio, quien: lote.quien, lote: lote.id });
    });
    lote.situacion = 'aplicado';
  }
  function deshacerLote(lote) {
    lote.cambios.forEach(function (c) {
      var p = C.producto(c.p);
      if (!p) return;
      p.precio = c.antes.precio; p.precios = C.copia(c.antes.precios);
      p.historiaPrecio = (p.historiaPrecio || []).filter(function (h) { return h.lote !== lote.id; });
    });
  }
  // El lote programado se aplica solo cuando llega su fecha
  function aplicarProgramados(x) {
    var hay = false;
    x.lotes.forEach(function (l) { if (l.situacion === 'programado' && l.desde <= C.ahora()) { aplicarLote(l); hay = true; } });
    if (hay) C.guardar();
  }
  // Las fechas de los campos de fecha: «2026-12-04»
  function iso(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deIso(s) { var x = String(s || '').split('-'); return x.length === 3 && +x[0] ? new Date(+x[0], +x[1] - 1, +x[2]).getTime() : null; }
  function mayuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  /* ======================== Cambiar precios en lote (Propuesta: no está en las olas 0 a 4) ========================
     Pantalla «precios-lote». Viene con la función «precios-lote» del plan y la usa quien tiene el permiso de productos.
     Se marcan productos en el catálogo o se toma toda la lista que muestra; se dice qué se le hace al precio y cómo se
     redondea, se ve el antes y el después (la ganancia, solo quien ve costos) y se elige desde cuándo rige: hoy o una
     fecha. Aplicarlo pide el código del correo y deja su Deshacer. Cada producto lo anota en su historia del precio. */
  function borradorLote() {
    var b = C.E.borradores.preciosLote;
    if (!b) b = C.E.borradores.preciosLote = { ids: [], forma: D.formasPrecio[0].id, valor: '', redondeo: D.redondeoPrecio, cuando: 'hoy', fecha: '' };
    return b;
  }
  function irALote(ids) { var b = borradorLote(); b.ids = ids.slice(); C.guardar(); C.ir('precios-lote'); }
  function idsLote() { return borradorLote().ids.filter(function (id) { var p = C.producto(id); return p && p.estado !== 'eliminado'; }); }
  // Lo que le pasa a cada producto: el antes, el después y, si no cambia, por qué. «falta»: todavía no hay valor
  function calcularLote(b) {
    var f = formaPrecio(b.forma), red = redondeoPrecio(b.redondeo), valor = C.leerMonto(b.valor);
    return idsLote().map(function (id) {
      var p = C.producto(id), c = { p: p, antes: { precio: p.precio, precios: C.copia(p.precios || {}) }, despues: { precio: p.precio, precios: C.copia(p.precios || {}) }, no: '' };
      if (!(valor > 0)) { c.no = 'falta'; return c; }
      var nuevo = precioNuevo(p.precio, f, valor, red), min = C.precioMinimo(p.id);
      c.no = !(nuevo > 0) ? 'No cambia: quedaría en ' + C.soles(Math.max(0, nuevo)) + '.' : min && nuevo < min ? 'No cambia: quedaría bajo su mínimo, ' + C.soles(min) + '.' : nuevo === p.precio ? 'Queda igual.' : '';
      if (c.no) return c;
      c.despues.precio = nuevo;
      // Con «Poner un precio», la talla o el color con precio distinto se queda como está
      if (f.tipo !== 'fijo') Object.keys(c.antes.precios).forEach(function (k) { var n = precioNuevo(c.antes.precios[k], f, valor, red); if (n > 0) c.despues.precios[k] = n; });
      return c;
    });
  }
  function problemaLote(b, cambian) {
    var f = formaPrecio(b.forma), v = C.leerMonto(b.valor);
    if (!idsLote().length) return 'Elija los productos en el catálogo.';
    if (!(v > 0)) return f.tipo === 'pct' ? 'Escriba el porcentaje.' : f.tipo === 'fijo' ? 'Escriba el precio nuevo.' : 'Escriba el monto.';
    if (f.tipo === 'pct' && v > D.topePctPrecio) return 'El porcentaje puede ser hasta ' + C.pct(D.topePctPrecio / 100) + '.';
    if (b.cuando === 'fecha' && !(deIso(b.fecha) >= C.dia(1, '00:00'))) return 'Elija una fecha desde mañana.';
    if (!cambian.length) return 'Con esto no cambia ningún precio.';
    return '';
  }
  function nombresLote(l) {
    var n = l.cambios.map(function (c) { var p = C.producto(c.p); return p ? p.nombre : c.p; });
    return n.length > 3 ? n.slice(0, 2).join(', ') + ' y ' + (n.length - 2) + ' más' : n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : n[0] || '';
  }
  // Los cambios en lote de antes y los que esperan su fecha. El programado se puede cancelar
  function lotesHTML(x) {
    var l = x.lotes.slice().reverse().slice(0, 6), puede = C.yoPuedo('productos');
    if (!l.length) return '';
    return '<section class="tarjeta bloque pr-lote__lotes" aria-labelledby="t-pl3"><h2 id="t-pl3">Cambios en lote</h2><div class="lista-simple">' + l.map(function (k) {
      var est = k.situacion === 'programado' ? { t: 'Desde el ' + C.fecha(k.desde), tono: 'aviso', ic: 'calendar-clock' } : k.situacion === 'aplicado' ? { t: 'Aplicado', tono: 'ok', ic: 'circle-check' }
        : k.situacion === 'cancelado' ? { t: 'Cancelado', tono: 'neutro', ic: 'ban' } : { t: 'Se deshizo', tono: 'neutro', ic: 'undo' };
      return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(mayuscula(textoLote(k))) + '</b>' +
          '<span class="suave chico">' + C.cuenta(k.cambios.length, 'producto', 'productos') + ': ' + e(nombresLote(k)) + '.</span>' +
          '<span class="suave chico">' + e(C.persona(k.quien).nombre) + ', ' + cuandoFue(k.fecha) + '.</span></span>' +
        '<span class="botones">' + C.estadoHTML(est) + (k.situacion === 'programado' && puede ? '<button class="enlace" data-accion="pl-cancelar" data-id="' + e(k.id) + '">Cancelar</button>' : '') + '</span></div>';
    }).join('') + '</div></section>';
  }
  C.ruta('precios-lote', function () {
    var x = S();
    if (!C.tieneFuncion('precios-lote')) { C.pantallaSinPlan(D.funcionesPlan.find(function (f) { return f.id === 'precios-lote'; }), 'productos'); return; }
    var ids = idsLote();
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['productos', 'Productos'], titulo: 'Cambiar precios',
        bajada: ids.length ? C.cuenta(ids.length, 'producto elegido', 'productos elegidos') + '. <a href="#productos">Cambiar la lista</a>' : 'Elija en el catálogo los productos que cambian.' }) +
      (ids.length ? '<div class="dos-col pr-lote"><div class="bloque">' +
          '<section class="tarjeta bloque" aria-labelledby="t-pl1"><h2 id="t-pl1">¿Qué le hace al precio?</h2><div id="pl-form" class="bloque"></div></section>' +
          '<section class="bloque pr-lote__vista" aria-labelledby="t-pl2"><div class="bloque__enc"><h2 id="t-pl2">Así quedan</h2><span class="suave chico" id="pl-cuenta" aria-live="polite"></span></div><div id="pl-vista"></div></section>' +
        '</div><aside class="bloque"><section class="tarjeta bloque" id="pl-resumen" aria-label="Lo que cambia"></section>' + lotesHTML(x) + '</aside></div>'
        : '<div class="tabla-caja">' + C.vacio({ icono: 'percent', titulo: 'Todavía no eligió productos', texto: 'En el catálogo, márquelos o use «Cambiar precios de esta lista», abajo de la tabla.',
            boton: '<a class="btn btn-2" href="#productos">' + C.ic('arrow-left') + 'Ir al catálogo</a>' }) + '</div>' + lotesHTML(x)) +
    '</div>';
    C.pantalla({ titulo: 'Cambiar precios', activo: 'productos', html: html });
    if (ids.length) { pintarFormaLote(); pintarVistaLote(); }
  });
  // El formulario se vuelve a pintar al elegir una opción: el foco vuelve a la opción que se tocó
  function enfocarLote(accion, valor) { var x = document.querySelector('#pl-form [data-accion="' + accion + '"][data-valor="' + valor + '"]'); if (x) x.focus(); }
  function pintarFormaLote() {
    var b = borradorLote(), f = formaPrecio(b.forma), cont = document.getElementById('pl-form');
    if (!cont) return;
    cont.innerHTML =
      '<div class="chips" role="group" aria-label="Qué le hace al precio">' + D.formasPrecio.map(function (x) {
        return '<button class="chip" aria-pressed="' + (x.id === b.forma) + '" data-accion="pl-forma" data-valor="' + e(x.id) + '">' + e(x.t) + '</button>'; }).join('') + '</div>' +
      '<div class="campo"><label for="pl-valor">' + (f.tipo === 'pct' ? 'Porcentaje' : f.tipo === 'fijo' ? 'Precio nuevo' : 'Monto') + '</label>' +
        (f.tipo === 'pct' ? '<span class="control-pct"><input class="control" id="pl-valor" inputmode="decimal" autocomplete="off" value="' + e(b.valor) + '" placeholder="' + e(f.ejemplo) + '" data-entrada="pl-valor"><span>%</span></span>'
          : '<input class="control control-monto" id="pl-valor" inputmode="decimal" autocomplete="off" value="' + e(b.valor) + '" placeholder="' + e(C.soles(+f.ejemplo)) + '" data-entrada="pl-valor">') +
        '<span class="campo__nota">' + (f.tipo === 'fijo' ? 'Con IGV incluido. La talla o el color con precio distinto no cambia.' : 'También cambia el precio distinto de una talla o un color.') + '</span></div>' +
      // Las opciones de redondeo van en chips: en el celular bajan de línea sin cortar el texto
      (f.tipo !== 'fijo' ? '<div class="campo"><span class="campo__rotulo">Redondear <span class="etiqueta">Propuesta</span></span><div class="chips" role="group" aria-label="Redondear">' + D.redondeosPrecio.map(function (r) {
          return '<button class="chip" aria-pressed="' + (r.id === b.redondeo) + '" data-accion="pl-redondeo" data-valor="' + e(r.id) + '">' + e(r.t) + '</button>'; }).join('') + '</div>' +
          '<span class="campo__nota">Al precio más cercano que termine así.</span></div>' : '') +
      '<div class="campo"><span class="campo__rotulo">¿Desde cuándo?</span><div class="filtros-fila"><div class="segmento" role="radiogroup" aria-label="Desde cuándo">' +
          '<button role="radio" aria-checked="' + (b.cuando !== 'fecha') + '" data-accion="pl-cuando" data-valor="hoy">Desde hoy</button>' +
          '<button role="radio" aria-checked="' + (b.cuando === 'fecha') + '" data-accion="pl-cuando" data-valor="fecha">Desde una fecha</button></div>' +
        (b.cuando === 'fecha' ? '<input class="control control-auto" type="date" id="pl-fecha" aria-label="Desde qué fecha" min="' + iso(C.dia(1)) + '" value="' + e(b.fecha) + '" data-cambio="pl-fecha">' : '') + '</div>' +
        '<span class="campo__nota">' + (b.cuando === 'fecha' ? 'Hasta esa fecha, la caja cobra el precio de hoy.' : 'La caja cobra el precio nuevo apenas lo cambie.') + '</span></div>';
  }
  function pintarVistaLote() {
    var b = borradorLote(), lista = calcularLote(b), cambian = lista.filter(function (c) { return !c.no; }), ve = veCosto(), prob = problemaLote(b, cambian);
    var vista = document.getElementById('pl-vista'), res = document.getElementById('pl-resumen');
    if (!vista || !res) return;
    var falta = !!lista.length && lista[0].no === 'falta', fecha = b.cuando === 'fecha';
    document.getElementById('pl-cuenta').textContent = falta ? '' : cambian.length === lista.length ? 'Cambian todos' : 'Cambian ' + cambian.length + ' de ' + lista.length;
    var gana = function (c, cual) { var g = C.ganancia(c[cual].precio, c.p.costo); return g ? (g.monto > 0 ? C.soles(g.monto) : '<span class="estado error">Pierde ' + C.soles(-g.monto) + '</span>') : ''; };
    var cambio = function (c) { var d = c.despues.precio - c.antes.precio; return (d > 0 ? '+' : '−') + C.pct(Math.abs(d) / c.antes.precio); };
    // Cada cifra lleva debajo lo que la explica (el cambio, la ganancia de hoy), como en el catálogo: la tabla no se ensancha
    var dos = function (arriba, abajo, suave) { return '<div class="doble" style="align-items:flex-end"><span class="num"' + (suave ? '' : ' style="color:var(--tinta);font-size:var(--t-body)"') + '>' + arriba + '</span>' + (abajo ? '<span>' + abajo + '</span>' : '') + '</div>'; };
    vista.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Producto</th><th class="der">Antes</th><th class="der">Después</th>' +
        (ve ? '<th class="der">Gana por prenda</th>' : '') + '</tr></thead><tbody>' +
      lista.map(function (c) {
        var p = c.p, dist = Object.keys(c.antes.precios).length, no = c.no && !falta;
        return '<tr' + (no ? ' class="pr-no-cambia"' : '') + '><td><div class="prod">' + C.mini(p) + '<div class="doble"><a class="fila-enlace" href="#producto-' + e(p.id) + '">' + e(p.nombre) + '</a>' +
            '<span>' + (no ? e(c.no) : dist ? C.cuenta(dist, 'talla o color', 'tallas o colores') + ' con precio distinto' : e(C.categoria(p.cat).nombre)) + '</span></div></div></td>' +
          '<td class="der num">' + C.soles(c.antes.precio) + '</td>' +
          '<td class="der">' + (falta ? C.falta : no ? dos(C.soles(c.antes.precio), 'Igual', true) : dos('<b class="peso">' + C.soles(c.despues.precio) + '</b>', cambio(c))) + '</td>' +
          (ve ? '<td class="der">' + (sinCosto(p) ? '<span class="suave chico">Falta el costo</span>' : c.no ? dos(gana(c, 'antes'), '', no) : dos(gana(c, 'despues'), 'Hoy ' + gana(c, 'antes'))) + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (c) {
        var no = c.no && !falta;
        return '<div class="fila-movil' + (no ? ' pr-no-cambia' : '') + '"><b class="fila-movil__titulo">' + e(c.p.nombre) + '</b><b class="fila-movil__monto num">' + C.soles(falta || no ? c.antes.precio : c.despues.precio) + '</b>' +
          '<span class="fila-movil__meta suave chico">' + (falta ? 'Precio de hoy' : no ? e(c.no) : 'Antes ' + C.soles(c.antes.precio) + ', ' + cambio(c)) +
          (ve && !sinCosto(c.p) && !c.no ? '. Gana ' + gana(c, 'despues') + ' por prenda' : '') + '</span></div>';
      }).join('') + '</div></div>';
    var conCosto = cambian.filter(function (c) { return c.p.costo > 0; });
    var prom = function (cual) { return conCosto.reduce(function (a, c) { return a + c[cual].precio - c.p.costo; }, 0) / (conCosto.length || 1); };
    var sube = cambian.reduce(function (a, c) { return a + (c.despues.precio - c.antes.precio) / c.antes.precio; }, 0) / (cambian.length || 1);
    res.innerHTML = '<h2>Lo que cambia</h2>' +
      '<dl class="resumen-filas">' +
        '<dt>Productos que cambian</dt><dd class="num">' + (falta ? C.falta : C.numero(cambian.length)) + '</dd>' +
        (!falta && lista.length > cambian.length ? '<dt>No cambian</dt><dd class="num">' + C.numero(lista.length - cambian.length) + '</dd>' : '') +
        (cambian.length ? '<dt>' + (sube >= 0 ? 'Suben' : 'Bajan') + ', en promedio</dt><dd class="num">' + C.pct(Math.abs(sube)) + '</dd>' : '') +
        (ve && conCosto.length ? '<dt class="grande">Gana por prenda</dt><dd class="grande num">' + C.soles(prom('despues')) + '</dd>' : '') +
      '</dl>' +
      (ve && conCosto.length ? '<p class="suave chico" style="margin:0">En promedio. Hoy gana ' + C.soles(prom('antes')) + '.</p>' : '') +
      '<button class="btn btn-principal btn-ancho" data-accion="pl-aplicar"' + (prob ? ' aria-disabled="true"' : '') + '>' + C.ic(fecha ? 'calendar-clock' : 'check') +
        (fecha ? 'Programar ' : 'Cambiar ') + (cambian.length ? C.cuenta(cambian.length, 'precio', 'precios') : 'precios') + '</button>' +
      (prob ? '<p class="estado neutro">' + C.ic('info') + '<span>' + e(prob) + '</span></p>' : '<p class="suave chico" style="margin:0">Le pedimos el código de su correo. Después lo puede deshacer.</p>');
  }
  Object.assign(C.acciones, {
    'pl-forma': function (el) {
      var b = borradorLote(), antes = formaPrecio(b.forma).tipo;
      b.forma = el.dataset.valor;
      // Un porcentaje no sirve como monto ni como precio: al cambiar de tipo se escribe de nuevo
      if (formaPrecio(b.forma).tipo !== antes) b.valor = '';
      C.guardar(); pintarFormaLote(); pintarVistaLote();
      var i = document.getElementById('pl-valor'); if (i) i.focus();
    },
    'pl-valor': function (el) { borradorLote().valor = el.value; C.guardar(); pintarVistaLote(); },
    'pl-redondeo': function (el) { borradorLote().redondeo = el.dataset.valor; C.guardar(); pintarFormaLote(); pintarVistaLote(); enfocarLote('pl-redondeo', el.dataset.valor); },
    'pl-cuando': function (el) {
      var b = borradorLote(); b.cuando = el.dataset.valor; if (b.cuando === 'fecha' && !b.fecha) b.fecha = iso(C.dia(1));
      C.guardar(); pintarFormaLote(); pintarVistaLote();
      // Al elegir «Desde una fecha», el foco va a la fecha; si no, vuelve al botón que tocó
      var f = b.cuando === 'fecha' && document.getElementById('pl-fecha'); if (f) f.focus(); else enfocarLote('pl-cuando', b.cuando);
    },
    'pl-fecha': function (el) { borradorLote().fecha = el.value; C.guardar(); pintarVistaLote(); },
    'pl-aplicar': function () {
      var b = borradorLote(), cambian = calcularLote(b).filter(function (c) { return !c.no; });
      if (problemaLote(b, cambian)) { var i = document.getElementById('pl-valor'); if (i) i.focus(); return; }
      var hoy = b.cuando !== 'fecha', desde = hoy ? C.ahora() : deIso(b.fecha), n = cambian.length;
      C.dosPasos({ texto: 'Para ' + (hoy ? 'cambiar ' : 'programar ') + C.cuenta(n, 'precio', 'precios') + ', escriba el código de 6 números que le enviamos a su correo.', boton: hoy ? 'Cambiar precios' : 'Programar', fn: function () {
        var x = S(), borr = C.copia(b), sel = selPr;
        var lote = { id: 'PL-' + String(x.sigLote++).padStart(4, '0'), forma: b.forma, valor: r2(C.leerMonto(b.valor)), redondeo: b.redondeo, quien: yo(), fecha: C.ahora(), desde: desde, situacion: 'programado',
          cambios: cambian.map(function (c) { return { p: c.p.id, antes: c.antes, despues: c.despues }; }) };
        x.lotes.push(lote);
        if (hoy) aplicarLote(lote);
        C.E.borradores.preciosLote = null; selPr = {};
        C.guardar(); C.cerrarTodo(); C.ir('productos');
        setTimeout(function () {
          C.aviso((hoy ? 'Cambió ' + C.cuenta(n, 'precio', 'precios') + ': la caja ya cobra los nuevos' : 'Programó ' + C.cuenta(n, 'precio', 'precios') + ' desde el ' + C.fecha(desde)) + '. Queda en la historia de cada producto.',
            { icono: 'percent', boton: 'Deshacer', ms: 9000, fn: function () {
              if (lote.situacion === 'aplicado') deshacerLote(lote);
              lote.situacion = 'deshecho';
              C.E.borradores.preciosLote = borr; selPr = sel;
              C.guardar(); C.resolver();
            } });
        }, 30);
      } });
    },
    'pl-cancelar': function (el) {
      var l = S().lotes.find(function (k) { return k.id === el.dataset.id; });
      if (!l || l.situacion !== 'programado') return;
      l.situacion = 'cancelado'; l.cancelo = { quien: yo(), fecha: C.ahora() };
      C.guardar(); C.resolver();
      C.aviso('Canceló el cambio programado: los precios siguen como están.', { icono: 'ban', boton: 'Deshacer', fn: function () { l.situacion = 'programado'; delete l.cancelo; C.guardar(); C.resolver(); } });
    }
  });

  /* ======================== Productos que parecen repetidos (Propuesta: no está en las olas 0 a 4) ========================
     Dos productos con el mismo código, o con casi el mismo nombre en la misma categoría, salen juntos en el catálogo.
     «Unir» deja uno solo: el stock, las ventas y las compras del otro pasan al que se queda, y el otro queda eliminado,
     con su enlace. Pide el código del correo y deja su Deshacer. «No son el mismo» los saca de la lista. */
  function palabras(t) { return C.norm(t).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && D.repetidos.ignorar.indexOf(w) < 0; }); }
  function porQueRepetidos(a, b) {
    if (a.codigo && C.norm(a.codigo) === C.norm(b.codigo)) return 'Tienen el mismo código, ' + a.codigo + '.';
    if (D.repetidos.mismaCategoria && a.cat !== b.cat) return '';
    var pa = palabras(a.nombre), pb = palabras(b.nombre), corto = pa.length <= pb.length ? pa : pb, largo = corto === pa ? pb : pa;
    return corto.length && corto.every(function (w) { return largo.indexOf(w) >= 0; }) ? 'Tienen casi el mismo nombre.' : '';
  }
  function parecidos() {
    // El servicio escondido de la caja no es una prenda: no se une con nada
    var x = S(), l = C.E.productos.filter(function (p) { return p.estado !== 'eliminado' && !p.servicio; }), pares = [];
    for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++) {
      var k = [l[i].id, l[j].id].sort().join('|'), por = x.noSon.indexOf(k) < 0 ? porQueRepetidos(l[i], l[j]) : '';
      if (por) pares.push({ a: l[i], b: l[j], por: por, clave: k });
    }
    return pares;
  }
  function ladoRepetido(p) {
    return '<a class="pr-par__prod" href="#producto-' + e(p.id) + '">' + C.mini(p, 'mini-56') + '<span class="prod__texto"><b>' + e(p.nombre) + '</b>' +
      '<span>' + e(C.categoria(p.cat).nombre) + ', <span class="mono">' + e(p.codigo) + '</span>, ' + C.soles(p.precio) + '</span>' +
      '<span>' + C.prendas(C.stockTotal(p)) + ' en stock, ' + C.numero(vendidas30(p)) + ' vendidas en 30 días</span></span></a>';
  }
  function repetidosHTML() {
    var pares = parecidos();
    if (!pares.length) return '<div class="tabla-caja">' + C.vacio({ icono: 'circle-check', titulo: 'No hay productos que parezcan repetidos',
      texto: 'Si dos productos tienen el mismo código o casi el mismo nombre, aparecen aquí para unirlos en uno.' }) + '</div>';
    return '<p class="aviso info" style="margin:0">' + C.ic('copy', 'ic-16') + '<span>Si son el mismo producto, únalos: el stock, las ventas y las compras quedan en uno solo. <span class="etiqueta">Propuesta</span></span></p>' +
      pares.map(function (x) {
        return '<section class="tarjeta pr-par" aria-label="' + e(x.a.nombre + ' y ' + x.b.nombre) + '"><div class="pr-par__prods">' + ladoRepetido(x.a) + ladoRepetido(x.b) + '</div>' +
          '<div class="pr-par__pie"><span class="estado neutro">' + C.ic('info') + '<span>' + e(x.por) + '</span></span><span class="botones">' +
            '<button class="btn btn-2" data-accion="pr-no-son" data-clave="' + e(x.clave) + '">No son el mismo</button>' +
            '<button class="btn btn-principal" data-accion="pr-unir" data-a="' + e(x.a.id) + '" data-b="' + e(x.b.id) + '" aria-haspopup="dialog">' + C.ic('copy') + 'Unir</button></span></div></section>';
      }).join('');
  }
  // Cuántas líneas de ventas y de compras nombran a un producto
  function lineasDe(id) {
    var v = 0, c = 0;
    C.E.ventas.forEach(function (x) { if (x.lineas.some(function (l) { return l.p === id; })) v++; });
    C.E.compras.forEach(function (x) { if (x.lineas.some(function (l) { return l.p === id; })) c++; });
    return { ventas: v, compras: c };
  }
  // Lo que impide unir: una talla o un color que el que se queda no tiene, o algo que todavía espera
  function problemaUnir(queda, sale) {
    var faltan = C.variantes(sale).filter(function (v) { return !C.variantes(queda).some(function (w) { return w.clave === v.clave; }); });
    if (faltan.length) return '<b>' + e(queda.nombre) + ' no tiene ' + e(faltan.map(function (v) { return C.etiquetaVariante(sale, v.clave) || 'ese modelo sin talla ni color'; }).join(', ')) + '.</b> ' +
      'Agréguelo en sus datos o elija que se quede el otro.';
    var esperan = pendientesNivel(sale), aj = C.ajustesPorAprobar().filter(function (a) { return a.p === sale.id; }).length;
    if (aj) esperan.push((aj === 1 ? 'un ajuste' : aj + ' ajustes') + ' por aprobar' + entreParentesis('stock-ajustes', 'Ajustes de stock'));
    return esperan.length ? '<b>Todavía no se puede unir.</b> ' + e(sale.nombre) + ' tiene ' + esperan.join(', ') + '. Termine eso primero.' : '';
  }
  function abrirUnir(a, b) {
    // Se propone que quede el que más vende y, si venden igual, el más antiguo
    var est = { queda: vendidas30(b) > vendidas30(a) || (vendidas30(b) === vendidas30(a) && (b.creado || 0) < (a.creado || 0)) ? b.id : a.id };
    C.panel({
      titulo: 'Unir productos repetidos',
      html: '<div class="bloque" id="un-cuerpo"></div>',
      pie: '<button class="btn btn-principal" id="un-ok">' + C.ic('copy') + 'Unir</button>',
      alMontar: function (el) {
        var ok = el.querySelector('#un-ok');
        function pintar() {
          var queda = est.queda === a.id ? a : b, sale = queda === a ? b : a, prob = problemaUnir(queda, sale), n = C.stockTotal(sale), l = lineasDe(sale.id);
          var codigos = C.variantes(sale).some(function (v) { return barrasFab(sale, v.clave) || masActivos(sale, v.clave).length; });
          var porSede = D.sedes.filter(function (s) { return C.stockTotal(sale, s.id); }).map(function (s) { return C.numero(C.stockTotal(sale, s.id)) + ' en ' + s.nombre; }).join(' y ');
          el.querySelector('#un-cuerpo').innerHTML =
            '<div class="campo"><span class="campo__rotulo">¿Cuál se queda?</span><div class="pr-elige" role="radiogroup" aria-label="Cuál se queda">' + [a, b].map(function (p) {
              return '<button class="opcion opcion-alta pr-elige__op" role="radio" aria-checked="' + (p === queda) + '" data-queda="' + e(p.id) + '">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b>' +
                '<span>' + C.soles(p.precio) + ', ' + C.prendas(C.stockTotal(p)) + ' en stock, ' + C.numero(vendidas30(p)) + ' vendidas en 30 días</span></span>' + (p === queda ? C.ic('circle-check', 'ic-16') : '') + '</button>';
            }).join('') + '</div></div>' +
            '<section class="bloque" style="gap:8px" aria-labelledby="un-que"><span class="rotulo" id="un-que">Qué pasa al unir</span><ul class="c1-lista">' +
              '<li>' + (n ? 'Sus ' + C.prendas(n) + ' pasan a ' + e(queda.nombre) + ': ' + porSede + '.' : e(sale.nombre) + ' no tiene stock que pasar.') + '</li>' +
              '<li>' + (l.ventas || l.compras ? 'Sus ' + [l.ventas ? C.cuenta(l.ventas, 'venta', 'ventas') : '', l.compras ? C.cuenta(l.compras, 'compra', 'compras') : ''].filter(Boolean).join(' y ') + ' quedan a nombre de ' + e(queda.nombre) + '.' : 'No tiene ventas ni compras que pasar.') + '</li>' +
              '<li>' + (codigos ? 'Sus códigos de barras de fábrica pasan a ' + e(queda.nombre) + '. ' : '') + 'Las etiquetas que ya pegó siguen sirviendo: la caja las reconoce.</li>' +
              (queda.precio !== sale.precio ? '<li>Se queda el precio de ' + e(queda.nombre) + ', ' + C.soles(queda.precio) + '.</li>' : '') +
              '<li>' + e(sale.nombre) + ' queda eliminado, con un enlace a ' + e(queda.nombre) + '. Nada se borra.</li>' +
            '</ul></section>' +
            (prob ? '<p class="aviso" style="margin:0">' + C.ic('alert', 'ic-16') + '<span>' + prob + '</span></p>' : '<p class="suave chico" style="margin:0">Le pedimos el código de su correo. Después lo puede deshacer.</p>');
          ok.setAttribute('aria-disabled', String(!!prob));
        }
        pintar();
        el.querySelector('#un-cuerpo').addEventListener('click', function (ev) { var bt = ev.target.closest('[data-queda]'); if (!bt) return; est.queda = bt.dataset.queda; pintar(); el.querySelector('[data-queda="' + est.queda + '"]').focus(); });
        ok.addEventListener('click', function () {
          var queda = est.queda === a.id ? a : b, sale = queda === a ? b : a;
          if (problemaUnir(queda, sale)) return;
          C.dosPasos({ texto: 'Para unir ' + sale.nombre + ' con ' + queda.nombre + ', escriba el código de 6 números que le enviamos a su correo.', boton: 'Unir', fn: function () { C.cerrarTodo(); unir(queda, sale); } });
        });
      }
    });
  }
  function unir(queda, sale) {
    var x = S(), E = C.E, ahora = C.ahora(), nuevos = [], quien = yo();
    var foto = function (p) { return C.copia({ stock: p.stock, barrasFabrica: p.barrasFabrica || {}, barrasMas: p.barrasMas || {}, activo: p.activo, estado: p.estado, unidoA: p.unidoA, union: p.union }); };
    var antes = { queda: foto(queda), sale: foto(sale) };
    var u = { id: 'UN-' + String(x.sigUnion++).padStart(4, '0'), queda: queda.id, sale: sale.id, fecha: ahora, quien: quien, prendas: 0, ventas: [], compras: [], situacion: 'hecha' };
    // El stock pasa sede por sede: sale del repetido y entra al que se queda, con su movimiento
    C.variantes(sale).forEach(function (v) {
      D.sedes.forEach(function (s) {
        var n = C.stockVar(sale, v.clave, s.id);
        if (!n) return;
        sale.stock[v.clave][s.id] = 0;
        if (!queda.stock[v.clave]) queda.stock[v.clave] = {};
        queda.stock[v.clave][s.id] = (queda.stock[v.clave][s.id] || 0) + n;
        nuevos.push({ p: sale.id, v: v.clave, cant: -n, motivo: 'Unión: pasó a ' + queda.nombre, fecha: ahora, quien: quien, sede: s.id },
          { p: queda.id, v: v.clave, cant: n, motivo: 'Unión: llegó de ' + sale.nombre, fecha: ahora, quien: quien, sede: s.id });
        u.prendas += n;
      });
    });
    // Las ventas y las compras quedan a nombre del que se queda
    E.ventas.forEach(function (v) { v.lineas.forEach(function (l, i) { if (l.p === sale.id) { l.p = queda.id; u.ventas.push([v.id, i]); } }); });
    E.compras.forEach(function (c) { c.lineas.forEach(function (l, i) { if (l.p === sale.id) { l.p = queda.id; u.compras.push([c.id, i]); } }); });
    // Los códigos de fábrica pasan. Si el que se queda ya tiene uno en esa talla y color, el otro queda como otro código
    Object.keys(sale.barrasFabrica || {}).forEach(function (k) {
      var c = sale.barrasFabrica[k];
      if (!c) return;
      if (!barrasFab(queda, k)) ponerBarras(queda, k, c);
      else masDe(queda, k).push({ c: c, prov: null, quien: quien, fecha: ahora, estado: 'activo', de: sale.id });
    });
    Object.keys(sale.barrasMas || {}).forEach(function (k) { masActivos(sale, k).forEach(function (y) { masDe(queda, k).push(Object.assign({}, y, { de: sale.id })); }); });
    sale.barrasFabrica = {}; sale.barrasMas = {};
    Array.prototype.push.apply(E.ajustes, nuevos);
    // Nada se borra: el repetido queda eliminado, con el enlace al que se queda
    sale.estado = 'eliminado'; sale.activo = false; sale.unidoA = queda.id; sale.union = u.id;
    x.uniones.push(u);
    C.guardar();
    C.fichaProducto(queda.id, 'stock');
    setTimeout(function () {
      C.aviso('Unió ' + sale.nombre + ' con ' + queda.nombre + (u.prendas ? ': ' + C.prendas(u.prendas) + ' pasaron a este producto.' : '.'), { icono: 'copy', boton: 'Deshacer', ms: 9000, fn: function () {
        ['queda', 'sale'].forEach(function (k) {
          var p = k === 'queda' ? queda : sale, a = antes[k];
          ['stock', 'barrasFabrica', 'barrasMas', 'activo', 'estado', 'unidoA', 'union'].forEach(function (c) { if (a[c] === undefined) delete p[c]; else p[c] = a[c]; });
        });
        u.ventas.forEach(function (r) { var v = E.ventas.find(function (y) { return y.id === r[0]; }); if (v) v.lineas[r[1]].p = sale.id; });
        u.compras.forEach(function (r) { var c = E.compras.find(function (y) { return y.id === r[0]; }); if (c) c.lineas[r[1]].p = sale.id; });
        nuevos.forEach(function (m) { var i = E.ajustes.indexOf(m); if (i >= 0) E.ajustes.splice(i, 1); });
        u.situacion = 'deshecha';
        C.guardar(); C.resolver();
      } });
    }, 30);
  }
  Object.assign(C.acciones, {
    'pr-unir': function (el) { var a = C.producto(el.dataset.a), b = C.producto(el.dataset.b); if (a && b && puedeCrear()) abrirUnir(a, b); },
    'pr-no-son': function (el) {
      var x = S(), k = el.dataset.clave;
      if (x.noSon.indexOf(k) < 0) x.noSon.push(k);
      C.guardar(); pintarCatalogo();
      C.aviso('Listo: ya no salen como repetidos.', { icono: 'circle-check', boton: 'Deshacer', fn: function () { x.noSon.splice(x.noSon.indexOf(k), 1); C.guardar(); C.resolver(); } });
    }
  });

  /* ======================== Movimientos de stock (Propuesta: no está en las olas 0 a 4) ========================
     Pantalla «movimientos», con cualquier plan: todo lo que entró y salió del stock de la tienda, con su fecha, el
     producto con su talla y color, la sede, el tipo, quién lo hizo y el documento que lo originó. La ve quien ve el
     stock; lo que costó, solo quien ve costos. Descargarla pide el permiso de exportar. */
  function filtroMov() {
    var f = C.E.filtros.prMov;
    if (!f) f = C.E.filtros.prMov = { sede: 'todas', tipo: 'todos', desde: iso(C.dia(1 - D.movimientosDias)), hasta: iso(C.dia(0)), q: '', p: '', ver: 1 };
    return f;
  }
  // Lo que deja ver el filtro, sin contar el tipo: las cifras y los tipos salen de aquí
  function listaMov() {
    var f = filtroMov(), desde = deIso(f.desde), hasta = deIso(f.hasta);
    return C.movimientosStock({ p: f.p || null, sede: f.sede, desde: desde, hasta: hasta == null ? null : hasta + 86400000 }).filter(function (m) {
      var p = C.producto(m.p);
      return p && (f.p || !f.q || C.coincide(p.nombre + ' ' + p.codigo + ' ' + codigosDe(p), f.q));
    });
  }
  // Se abre la pantalla de lo que originó el movimiento solo si existe y el rol la puede abrir
  function abre(ruta) { return C.existeRuta(ruta) && !C.moduloApagado(ruta) && !C.rutaSinPlan(ruta) && !C.rutaSinPermiso(ruta); }
  function signo(n) { return (n > 0 ? '+' : '−') + C.numero(Math.abs(n)); }
  function quienMov(m) { var x = m.quien && D.personas.find(function (k) { return k.id === m.quien; }); return x ? x.corto : ''; }
  C.ruta('movimientos', function () {
    var f = filtroMov(), prod = f.p ? C.producto(f.p) : null, hoy = iso(C.dia(0));
    if (f.p && !prod) f.p = '';
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Movimientos de stock', bajada: 'Todo lo que entró y salió de su stock, quién lo hizo y por qué.',
        acciones: '<button class="btn btn-2" data-accion="mv-exportar">' + C.ic('download') + 'Descargar</button>' }) +
      '<div class="filtros pr-filtros">' +
        '<div class="campo">' + (prod
          ? '<label for="mv-quitar-p">Producto</label><span class="pr-elegido">' + C.mini(prod) + '<b>' + e(prod.nombre) + '</b>' +
            '<button class="btn-ico" id="mv-quitar-p" data-accion="mv-quitar-prod" aria-label="Quitar el producto: ver todos">' + C.ic('x') + '</button></span>'
          : '<label for="mv-q">Producto</label><div class="control-ico">' + C.ic('search') + '<input class="control" id="mv-q" autocomplete="off" data-entrada="mv-f" data-campo="q" value="' + e(f.q) + '" placeholder="Nombre, código o código de barras"></div>') + '</div>' +
        '<div class="campo"><label for="mv-sede">Sede</label><select class="control" id="mv-sede" data-cambio="mv-f" data-campo="sede"><option value="todas">Todas</option>' +
          D.sedes.map(function (s) { return '<option value="' + e(s.id) + '"' + (f.sede === s.id ? ' selected' : '') + '>' + e(s.nombre) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label for="mv-tipo">Tipo</label><select class="control" id="mv-tipo" data-cambio="mv-f" data-campo="tipo"><option value="todos">Todos</option>' +
          D.tiposMovimiento.map(function (k) { return '<option value="' + e(k.id) + '"' + (f.tipo === k.id ? ' selected' : '') + '>' + e(k.t) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label for="mv-desde">Desde</label><input class="control" type="date" id="mv-desde" max="' + hoy + '" value="' + e(f.desde) + '" data-cambio="mv-f" data-campo="desde"></div>' +
        '<div class="campo"><label for="mv-hasta">Hasta</label><input class="control" type="date" id="mv-hasta" max="' + hoy + '" value="' + e(f.hasta) + '" data-cambio="mv-f" data-campo="hasta"></div>' +
      '</div>' +
      '<div id="mv-res" class="bloque"></div>' +
    '</div>';
    C.pantalla({ titulo: 'Movimientos de stock', activo: 'movimientos', html: html });
    pintarMov();
  });
  function pintarMov() {
    var f = filtroMov(), ve = veCosto(), res = document.getElementById('mv-res');
    if (!res) return;
    var lista = listaMov().filter(function (m) { return f.tipo === 'todos' || m.tipo === f.tipo; });
    var entra = lista.reduce(function (a, m) { return a + (m.cant > 0 ? m.cant : 0); }, 0), sale = lista.reduce(function (a, m) { return a + (m.cant < 0 ? -m.cant : 0); }, 0);
    // La merma y el consumo interno se cuentan aparte (D.gruposAjuste)
    var mc = lista.filter(function (m) { return m.cant < 0 && D.gruposAjuste.some(function (g) { return g.id === m.tipo; }); });
    var mcN = mc.reduce(function (a, m) { return a - m.cant; }, 0), mcS = mc.reduce(function (a, m) { return a + (m.costo || 0); }, 0);
    var mcT = D.gruposAjuste.map(function (g, i) { return i ? primero(g.t) : g.t; }).join(' y ');
    var max = D.movimientosPorVez * f.ver, ver = lista.slice(0, max);
    var etq = function (m) { var k = tipoMov(m.tipo); return '<span class="etiqueta">' + C.ic(k.ic, 'ic-16') + e(k.t) + '</span>'; };
    var que = function (m) { return m.doc && m.doc !== 'producto-' + m.p && abre(m.doc) ? '<a href="#' + e(m.doc) + '">' + C.sinCorte(e(m.texto)) + '</a>' : C.sinCorte(e(m.texto)); };
    var color = function (m) { return m.cant > 0 ? 'var(--correcto)' : 'var(--tinta)'; };
    res.innerHTML = '<section class="cifras" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">Entraron</span><b style="color:var(--correcto)">' + C.numero(entra) + '</b><span class="suave chico">prendas</span></div>' +
        '<div class="cifra"><span class="rotulo">Salieron</span><b>' + C.numero(sale) + '</b><span class="suave chico">prendas</span></div>' +
        '<div class="cifra"><span class="rotulo">' + e(mcT) + '</span><b>' + C.numero(mcN) + '</b><span class="suave chico">' + (ve && mcS ? 'Al costo: ' + C.soles(mcS) : 'prendas') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Movimientos</span><b>' + C.numero(lista.length) + '</b></div>' +
      '</section>' +
      (lista.length ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Producto</th><th class="col-ancha">Sede</th><th>Tipo</th><th>Qué pasó</th><th class="col-ancha">Quién</th><th class="der">Cantidad</th>' +
          (ve ? '<th class="der">Al costo</th>' : '') + '</tr></thead><tbody>' +
        ver.map(function (m) {
          var p = C.producto(m.p);
          return '<tr><td><div class="doble"><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.fecha(m.fecha) + '</span><span class="num">' + C.hora(m.fecha) + '</span></div></td>' +
            '<td><div class="doble"><a class="fila-enlace" href="#producto-' + e(p.id) + '">' + e(p.nombre) + '</a><span>' + e(C.etiquetaVariante(p, m.clave) || 'Única') + '</span></div></td>' +
            '<td class="col-ancha">' + e(C.sede(m.sede).nombre) + '</td><td>' + etq(m) + '</td><td>' + que(m) + '</td>' +
            '<td class="col-ancha">' + (quienMov(m) ? e(quienMov(m)) : C.falta) + '</td>' +
            '<td class="der num peso" style="color:' + color(m) + '">' + signo(m.cant) + '</td>' +
            (ve ? '<td class="der num">' + (m.costo != null ? C.soles(m.costo) : C.falta) + '</td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + ver.map(function (m) {
          var p = C.producto(m.p), ir = m.doc && abre(m.doc) ? m.doc : 'producto-' + p.id;
          return '<a class="fila-movil" href="#' + e(ir) + '"><b class="fila-movil__titulo">' + e(nombreVariante(p, m.clave)) + '</b><b class="fila-movil__monto num" style="color:' + color(m) + '">' + signo(m.cant) + '</b>' +
            '<span class="fila-movil__meta suave chico">' + e(tipoMov(m.tipo).t) + ' en ' + e(C.sede(m.sede).nombre) + ', ' + C.diaHora(m.fecha) + (quienMov(m) ? ', ' + e(quienMov(m)) : '') +
              (ve && m.costo != null ? '. Al costo: ' + C.soles(m.costo) : '') + '</span></a>';
        }).join('') + '</div>' +
        '<div class="paginas"><span>' + (lista.length > max ? C.numero(max) + ' de ' + C.numero(lista.length) : C.cuenta(lista.length, 'movimiento', 'movimientos')) + '</span>' +
          (lista.length > max ? '<button class="enlace" data-accion="mv-mas">Ver ' + D.movimientosPorVez + ' más</button>' : '') + '</div></div>'
        : '<div class="tabla-caja">' + C.vacio({ icono: 'history', titulo: 'No hay movimientos con estos filtros', texto: 'Pruebe con otras fechas o quite los filtros.',
            boton: '<button class="btn btn-2" data-accion="mv-quitar">' + C.ic('x') + 'Quitar filtros</button>' }) + '</div>');
  }
  Object.assign(C.acciones, {
    'mv-f': function (el) { var f = filtroMov(); f[el.dataset.campo] = el.value; f.ver = 1; C.guardar(); pintarMov(); },
    'mv-quitar-prod': function () { var f = filtroMov(); f.p = ''; f.ver = 1; C.guardar(); C.resolver(); },
    'mv-quitar': function () { C.E.filtros.prMov = null; filtroMov(); C.guardar(); C.resolver(); },
    'mv-mas': function () { filtroMov().ver++; C.guardar(); pintarMov(); },
    'mv-exportar': function () {
      var n = listaMov().filter(function (m) { var f = filtroMov(); return f.tipo === 'todos' || m.tipo === f.tipo; }).length;
      C.aviso('Se armó la hoja con ' + C.cuenta(n, 'movimiento', 'movimientos') + ', con su fecha, producto, sede, tipo y quién lo hizo. En el sistema real se descarga.', { icono: 'download' });
    },
    // Desde la ficha: el mismo producto en «Movimientos de stock»
    'mov-ver-todos': function (el) { var f = filtroMov(); f.p = el.dataset.id; f.q = ''; f.tipo = 'todos'; f.ver = 1; C.guardar(); C.ir('movimientos'); }
  });

  /* ---------- Propuesta: quién hace lo nuevo del catálogo. Siempre por permiso, nunca por el nombre del rol ---------- */
  Object.assign(D.permisosAcciones, {
    'pr-lote-elegidos': 'productos', 'pr-lote-lista': 'productos', 'pl-aplicar': 'productos', 'pl-cancelar': 'productos',
    'pr-unir': 'productos', 'pr-no-son': 'productos', 'pr-otro-codigo': 'productos', 'pr-quitar-codigo': 'productos', 'pr-foto-quitar': 'productos',
    // Sumar tallas o colores a un producto: el núcleo quita el botón a quien no tiene el permiso y frena el clic
    'agregar-valor-prod': 'productos',
    'mv-exportar': 'exportar'
  });
  Object.assign(D.permisosRutas, {
    'precios-lote': { pide: 'productos', titulo: 'Cambiar precios', activo: 'productos', texto: 'Usted ve los precios en la ficha de cada producto.', boton: ['productos', 'Ver productos'] }
  });
})();
