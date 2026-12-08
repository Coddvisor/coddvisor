/* Coddvisor ERP, maqueta: la tienda de ropa completa (ola 3).
   Lo que una tienda de ropa y calzado necesita además de vender y comprar:
   la separación con adelanto, el vale, las etiquetas con código de barras,
   las promociones y el precio por mayor (la caja los aplica sola), las
   comisiones de los vendedores, el conteo por partes y la reposición por
   modelo y color.
   Los requerimientos de la ola 3 todavía no están escritos: solo existe la
   tabla de arquitectura/bases/07-primer-alcance.md. Cada plazo, porcentaje o
   decisión de negocio que se tomó aquí sale marcado «Propuesta» en pantalla.
   Lo que puede variar vive abajo, en MAQUETA, o en las reglas de la tienda. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA, DIA = 86400000;
  var PROPUESTA = ' <span class="etiqueta">Propuesta</span>';

  /* ---------- Los datos que pueden variar ---------- */
  Object.assign(D, {
    // Los tipos de promoción. «campos»: lo que pide cada uno al crearla.
    tiposPromocion: [
      { id: 'porcentaje', t: 'Porcentaje de descuento', d: 'Por ejemplo, 20 % en sandalias.', icono: 'percent', campos: ['en', 'pct'] },
      { id: 'lleva-paga', t: 'Lleva varias y paga menos', d: 'Por ejemplo, lleva 3 y paga 2.', icono: 'layers', campos: ['en', 'lleva'] },
      { id: 'precio-especial', t: 'Precio especial', d: 'Un producto a un precio fijo por unos días.', icono: 'tag', campos: ['producto', 'precio'] }
    ],
    // Por qué se crea un vale a mano: siempre con autorización (regla «vale-a-mano»)
    motivosVale: ['Compensar un reclamo', 'Regalo a un buen cliente', 'Cambio sin la prenda a mano', 'Otro motivo'],
    // Por qué se anula una separación antes de su fecha
    motivosAnularSeparacion: ['El cliente ya no la quiere', 'Se separó por error', 'Otro motivo'],
    // Por qué un conteo no cuadró: se elige al aprobar las diferencias
    motivosConteo: ['Prendas que no aparecen', 'Error al recibir una compra', 'Error en una venta o un cambio', 'Prendas dañadas', 'Otro motivo'],
    // Los tamaños de etiqueta que imprime la tienda, en milímetros
    tamanosEtiqueta: [
      { id: 'chica', t: 'Chica', d: '30 × 20 mm, para colgar', ancho: 30, alto: 20 },
      { id: 'mediana', t: 'Mediana', d: '50 × 30 mm, adhesiva', ancho: 50, alto: 30 },
      { id: 'calzado', t: 'Caja de calzado', d: '60 × 40 mm, adhesiva', ancho: 60, alto: 40 }
    ],
    // Las zonas de cada sede, para contar por partes. Las arma el negocio; un producto puede estar en una sola zona por sede.
    zonas: [
      { id: 'gam-calzado', sede: 'gam', t: 'Vitrina de calzado', productos: ['zapatilla-urbana', 'sandalia-cuero', 'botin-chelsea'] },
      { id: 'gam-mujer', sede: 'gam', t: 'Percheros de mujer', productos: ['vestido-floral', 'blusa-lino', 'jean-slim'] },
      { id: 'gam-mesa', sede: 'gam', t: 'Mesa de polos y poleras', productos: ['polo-basico', 'polera-capucha', 'casaca-denim'] },
      { id: 'gam-caja', sede: 'gam', t: 'Junto a la caja', productos: ['medias-pack', 'gorra-bordada', 'correa-cuero'] },
      { id: 'oli-calzado', sede: 'oli', t: 'Pared de calzado', productos: ['zapatilla-urbana', 'sandalia-cuero', 'botin-chelsea'] },
      { id: 'oli-ropa', sede: 'oli', t: 'Ropa y accesorios', productos: ['polo-basico', 'jean-slim', 'casaca-denim', 'vestido-floral', 'polera-capucha', 'blusa-lino', 'medias-pack', 'gorra-bordada', 'correa-cuero'] }
    ],
    // Los mensajes de WhatsApp de esta ola. Se cambiarían como los demás, en Avisos y mensajes.
    plantillasTienda: {
      separacion: 'Hola, {cliente}. Le escribimos de {negocio}. Sus prendas separadas lo esperan en nuestra tienda de {sede} hasta el {fecha}. Le falta pagar {monto}. ¡Lo esperamos!',
      vale: 'Hola, {cliente}. Le escribimos de {negocio}. Tiene un vale de {monto} para usar en nuestra tienda hasta el {fecha}. Su código es {codigo}.'
    },
    // El vale como forma de pago: no entra dinero a ningún lugar, se descuenta del saldo del vale
    medioVale: { id: 'vale', nombre: 'Vale', icono: 'ticket', lugar: 'vale' },
    // Comisión de ejemplo de cada persona y de cada categoría. El dueño las cambia en Comisiones.
    comisionesEjemplo: {
      porVendedor: { rq: 0, jq: 0, dr: 0.02, lc: 0.03, pv: 0.03 },
      porCategoria: { polos: 0.03, pantalones: 0.03, casacas: 0.03, vestidos: 0.03, zapatillas: 0.02, sandalias: 0.02, botines: 0.02, accesorios: 0.05 }
    },
    // Precio por mayor de ejemplo: desde cuántas prendas del mismo modelo y a cuánto cada una
    mayorEjemplo: { 'polo-basico': { desde: 6, precio: 24.9 }, 'medias-pack': { desde: 12, precio: 15.9 }, 'jean-slim': { desde: 4, precio: 79.9 } },
    // Cuántas semanas de ventas mira la reposición para saber cuánto vende cada modelo y color
    semanasHistoria: 4,
    // Desde cuántos días de venta que le quedan un modelo y color sale en rojo o en ámbar
    reponerAlerta: { rojo: 7, ambar: 14 },
    // El descuento más alto que acepta una promoción
    promoTopePct: 0.7,
    // La comisión más alta que acepta una persona o una categoría
    comisionTopePct: 0.5,
    // En qué categoría de gasto entra el pago de una comisión
    comisionGasto: 'Sueldos y propinas',
    // Los atajos de días al separar y al dar más días (el último atajo es siempre el plazo máximo)
    separarAtajosDias: [3, 7],
    // Hasta qué hora se guarda lo separado el día que vence
    horaVenceSeparacion: '20:00'
  });

  /* ---------- Propuesta: cupones, packs y certificados de regalo ----------
     No está en las olas 0 a 4: se tomó de la referencia (cuarta tanda). Vienen con la función
     «cupones» del plan; sin ella no aparecen. Lo que puede variar vive aquí. */
  Object.assign(window.MAQUETA, {
    // La función del plan que trae cupones, packs y certificados (D.funcionesPlan)
    funcionCupones: 'cupones',
    // El pack, un tipo de promoción más: «N prendas por S/ X». «funcion»: la función del plan que lo trae
    tipoPack: { id: 'pack', t: 'Pack de varias prendas', d: 'Por ejemplo, 3 polos por S/ 50.', icono: 'package', campos: ['en', 'cant', 'precio'], funcion: 'cupones' },
    // Cuántas prendas lleva un pack: lo mínimo, lo máximo y con cuántas empieza un pack nuevo
    packPrendas: { min: 2, max: 12, sugerido: 3 },
    // El código de un cupón: de cuántas letras o números
    cuponCodigo: { min: 4, max: 16 },
    // Un cupón nuevo: cuántos días dura y cuántas veces lo usa cada cliente, si nadie lo cambia
    cuponNuevo: { dias: 30, porCliente: 1 },
    // El certificado de regalo: los montos que se ofrecen, el menor y el mayor, y la letra con que empieza su código
    certificadoMontos: [50, 100, 150, 200],
    certificadoLimites: { minimo: 20, maximo: 2000 },
    certificadoLetra: 'R'
  });
  // El pack entra a la lista de tipos de promoción
  if (!D.tiposPromocion.some(function (x) { return x.id === D.tipoPack.id; })) D.tiposPromocion.push(D.tipoPack);
  // Los mensajes de WhatsApp del cupón y del certificado, junto a los de esta ola
  Object.assign(D.plantillasTienda, {
    cupon: 'Hola. Le escribimos de {negocio}. Con el código {codigo} tiene {descuento}. Vale hasta el {fecha}. ¡Lo esperamos!',
    certificado: 'Hola, {para}. {de} le regaló un certificado de {monto} para usar en {negocio} hasta el {fecha}. Su código es {codigo}.'
  });
  // La versión de los datos de ejemplo de esta propuesta: si cambia, se siembran de nuevo (sembrarTP)
  var VERSION_TP = 1;

  // Las reglas de esta ola. Salen solas en Ajustes, «Reglas de su tienda», y el dueño las cambia.
  // «funcion»: la función del plan que trae lo que la regla gobierna (D.funcionesPlan). Sin ella la regla no
  // tiene nada que gobernar, y Ajustes no debería mostrarla (lo que el plan no trae no aparece)
  var REGLAS_OLA3 = [
    { grupo: 'Separaciones y vales', items: [
      { id: 'separar-adelanto', funcion: 'separar', t: 'Adelanto mínimo para separar', d: 'Una parte del total de las prendas que se separan.', tipo: 'pct', fabrica: 0.3, req: 'Ola 3', propuesto: true },
      { id: 'separar-plazo', funcion: 'separar', t: 'Plazo máximo para recoger lo separado', d: 'Hasta esa fecha las prendas no se venden a otro cliente.', tipo: 'dias', fabrica: 15, req: 'Ola 3', propuesto: true },
      { id: 'separar-aviso', funcion: 'separar', t: 'Cuándo una separación vence pronto', d: 'Desde esos días antes, sale en la lista para recordarle al cliente.', tipo: 'dias', fabrica: 3, req: 'Ola 3', propuesto: true },
      { id: 'separar-vencida', funcion: 'separar', t: 'Qué se propone si no la recoge a tiempo', d: 'Las prendas vuelven a la venta. Quien autoriza decide el adelanto.', tipo: 'opcion', fabrica: 'vale', req: 'Ola 3', propuesto: true,
        opciones: [['vale', 'Se le da un vale por el adelanto'], ['devolver', 'Se le devuelve el adelanto'], ['queda', 'El adelanto queda para la tienda']] },
      { id: 'separar-decide', funcion: 'separar', t: 'Dar más días o decidir el adelanto', tipo: 'opcion', fabrica: 'autorizar', req: 'Ola 3', propuesto: true,
        opciones: [['autorizar', 'Con el PIN del encargado'], ['autorizar-reservado', 'Con el PIN del dueño']] },
      { id: 'vale-vigencia', funcion: 'separar', t: 'Cuánto dura un vale', d: 'Desde el día en que se crea.', tipo: 'dias', fabrica: 90, req: 'Ola 3', propuesto: true },
      { id: 'vale-aviso', funcion: 'separar', t: 'Cuándo un vale vence pronto', d: 'Desde esos días antes, sale en la lista para recordarle al cliente.', tipo: 'dias', fabrica: 30, req: 'Ola 3', propuesto: true },
      { id: 'vale-a-mano', funcion: 'separar', t: 'Crear o anular un vale a mano', d: 'Un vale sin una devolución ni una separación detrás.', tipo: 'opcion', fabrica: 'autorizar-reservado', req: 'Ola 3', propuesto: true,
        opciones: [['autorizar', 'Con el PIN del encargado'], ['autorizar-reservado', 'Con el PIN del dueño']] } ] },
    // «partes»: el título nombra solo lo que el plan trae (ajustes.js, tituloGrupo)
    { grupo: 'Conteos, reposición y comisiones', partes: [['conteos', 'conteos'], ['reposicion', 'reposición'], ['comisiones', 'comisiones']], items: [
      { id: 'conteo-aprueba', funcion: 'conteos', t: 'Aprobar las diferencias de un conteo', d: 'Quien contó no aprueba su propio conteo.', tipo: 'opcion', fabrica: 'aprobar-conteo', req: 'Ola 3', propuesto: true,
        opciones: [['aprobar-conteo', 'Con el PIN del encargado'], ['autorizar-reservado', 'Con el PIN del dueño']] },
      { id: 'reponer-semanas', funcion: 'reposicion', t: 'Para cuántas semanas de venta se repone', d: 'La reposición sugiere lo que falta para vender ese tiempo.', tipo: 'opcion', fabrica: 4, req: 'Ola 3', propuesto: true,
        opciones: [[2, '2 semanas'], [3, '3 semanas'], [4, '4 semanas'], [6, '6 semanas'], [8, '8 semanas']] },
      { id: 'comision-periodo', funcion: 'comisiones', t: 'Cada cuánto se pagan las comisiones', tipo: 'opcion', fabrica: 'quincena', req: 'Ola 3', propuesto: true,
        opciones: [['quincena', 'Cada quincena'], ['mes', 'Cada mes']] } ] }
  ];
  REGLAS_OLA3.forEach(function (g) { if (!D.reglas.some(function (x) { return x.grupo === g.grupo; })) D.reglas.push(g); });
  // Propuesta: reglas que se tomaron de la referencia (cupones, packs y certificados de regalo)
  (function (grupo, items) {
    var g = D.reglas.find(function (x) { return x.grupo === grupo; });
    if (!g) { g = { grupo: grupo, items: [] }; D.reglas.push(g); }
    items.forEach(function (it) { if (!g.items.some(function (y) { return y.id === it.id; })) g.items.push(it); });
  })('Separaciones y vales', [
    { id: 'certificado-vigencia', funcion: D.funcionCupones, t: 'Cuánto dura un certificado de regalo', d: 'Desde el día en que se vende. La fecha sale impresa en el certificado.', tipo: 'dias', fabrica: 365, propuesto: true }
  ]);

  // Los íconos que faltaban, con los trazos de Lucide
  var NUEVOS = {
    'ticket': '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    'percent': '<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    'clipboard-list': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    'package-check': '<path d="m16 16 2 2 4-4"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/><path d="m7.5 4.27 9 5.15"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" x2="12" y1="22" y2="12"/>',
    'camera': '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    'hourglass': '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
    'pause': '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    'play': '<polygon points="6 3 20 12 6 21 6 3"/>'
  };
  Object.keys(NUEVOS).forEach(function (k) { if (!window.ICONOS[k]) window.ICONOS[k] = NUEVOS[k]; });

  /* ---------- Ayudas ---------- */
  function r2(n) { return Math.round(n * 100) / 100; }
  function T() {
    var E = C.E;
    if (!E) return null;
    // Una regla de esta ola que falte en un estado guardado antes nace con su valor de fábrica
    E.reglas = E.reglas || {};
    REGLAS_OLA3.forEach(function (g) { g.items.forEach(function (it) { if (!E.reglas[it.id]) E.reglas[it.id] = { valor: it.fabrica, desde: C.dia(-400, '09:00'), quien: 'fabrica' }; }); });
    if (!E.tienda) { E.tienda = sembrar(E); C.guardar(); }
    // Propuesta: cupones, packs y certificados de regalo. Sus datos de ejemplo se suman aparte (sembrarTP)
    if (E.tienda.tp !== VERSION_TP) { sembrarTP(E.tienda, E); C.guardar(); }
    return E.tienda;
  }
  C.tienda = T;
  // El estado de esta ola nace junto con el de la maqueta, antes de pintar la primera pantalla
  var cargar0 = C.cargar;
  C.cargar = function () { cargar0.apply(this, arguments); T(); };
  var reiniciar0 = C.reiniciar;
  C.reiniciar = function () { var antes = reiniciar0.apply(this, arguments); T(); C.guardar(); return antes; };

  function campo(id, rotulo, control, nota) {
    return '<div class="campo"><label for="' + id + '">' + rotulo + '</label>' + control + (nota ? '<p class="campo__nota">' + nota + '</p>' : '') + '<div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div></div>';
  }
  function errorEn(raiz, id, txt) {
    var c = raiz.querySelector('#' + id), m = raiz.querySelector('#' + id + '-msg');
    if (c) c.setAttribute('aria-invalid', String(!!txt));
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + C.sinCorte(e(txt)) + '</span></p>' : '';
    if (txt && c && c.focus) c.focus();
    return !!txt;
  }
  function fila(ic, titulo, texto, fin, tono) {
    return '<div class="fila-ajuste"><span class="tarea__ico' + (tono ? ' tono-' + tono : '') + '">' + C.ic(ic) + '</span><span class="fila-ajuste__texto"><b>' + titulo + '</b>' +
      (texto ? '<span class="suave chico">' + texto + '</span>' : '') + '</span>' + (fin ? '<span class="fila-ajuste__fin">' + fin + '</span>' : '') + '</div>';
  }
  function historialHTML(h) {
    return '<section class="tarjeta bloque" aria-labelledby="t-hist"><h2 id="t-hist">Historial</h2><ol class="lista-simple" style="list-style:none;margin:0;padding:0">' +
      h.slice().reverse().map(function (x) {
        return '<li style="display:flex;gap:12px;padding:10px 0">' + C.ic('history', 'ic-16') + '<span style="flex:1">' + e(x.texto) + '<br><span class="suave chico">' + e(C.persona(x.quien).nombre) + ', ' + C.fecha(x.fecha) + ' a las ' + C.hora(x.fecha) + '</span></span></li>';
      }).join('') + '</ol></section>';
  }
  function chip(accion, valor, texto, activo, n) {
    return '<button class="chip" aria-pressed="' + activo + '" data-accion="' + accion + '" data-valor="' + valor + '">' + e(texto) + (n != null ? '<span class="cuenta">' + n + '</span>' : '') + '</button>';
  }
  function opt(v, t, sel) { return '<option value="' + e(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + e(t) + '</option>'; }
  function primero(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function nombreCorto(id) { return C.cliente(id).nombre.split(' ')[0]; }
  function lineaTotal(l) { return l.cant * l.precio - (l.desc || 0) - (l.descPromo || 0); }
  function totalLineas(ls) { return r2(ls.reduce(function (a, l) { return a + lineaTotal(l); }, 0)); }
  function prendas(ls) { return ls.reduce(function (a, l) { return a + l.cant; }, 0); }
  function textoPrenda(l) { var p = C.producto(l.p); return p.nombre + (l.v ? ', ' + C.etiquetaVariante(p, l.v) : ''); }
  function aISO(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deISO(s) { var x = String(s).split('-'); return new Date(+x[0], +x[1] - 1, +x[2]).getTime(); }
  // Quien tiene el permiso que pide la regla lo hace sin PIN; si no, otra persona pone el suyo
  function basta(valor) { var m = C.miembro(C.E.sesion.persona); return valor === 'no' || !!(m && C.puede(m.rol, valor)); }
  function autorizarSiHace(o) {
    var valor = o.valor || C.regla(o.regla);
    if (!o.ajeno && basta(valor)) { o.alOk(null); return; }
    C.autorizar(Object.assign({ quien: C.E.sesion.persona }, o));
  }
  function textoRegla(id) { return C.textoRegla(C.reglaDef(id), C.regla(id)); }
  // Las funciones que dependen del plan del negocio (RF-PLA-02): se leen por su derecho, nunca por el nombre del plan.
  // Qué pantalla pide qué función es un dato («rutas» en D.funcionesPlan) y nucleo.js muestra la página del plan.
  function sinPlan(funcion) { return !C.tieneFuncion(funcion); }

  /* ---------- Los datos de ejemplo de esta ola ---------- */
  function sembrar(E) {
    var t = { siguiente: { separacion: 11, vale: 1044, conteo: 4, promo: 6 }, separaciones: [], vales: [], promos: [], conteos: [],
      comisiones: { modo: 'vendedor', porVendedor: C.copia(D.comisionesEjemplo.porVendedor), porCategoria: C.copia(D.comisionesEjemplo.porCategoria), ganan: {}, pagos: [] },
      etiquetas: { tam: 'chica', lleva: { precio: true, variante: true, codigo: true }, items: [] } };
    var prod = function (id) { return E.productos.find(function (p) { return p.id === id; }); };
    function linea(pid, clave, cant, precio) { var p = prod(pid); return { p: pid, v: clave, cant: cant || 1, precio: precio || C.precioVar(p, clave), costo: p.costo, desc: 0 }; }
    function vivas(f) { return E.ventas.filter(function (v) { return !v.anulada && !(v.devoluciones || []).length && v.cobros.length === 1 && v.cobros[0].monto > 0 && f(v); }); }
    function nota(v, fecha, texto, quien) { v.historial.push({ fecha: fecha, texto: texto, quien: quien }); }

    // Por categoría, ganan los que hoy ganan por persona
    Object.keys(t.comisiones.porVendedor).forEach(function (id) { t.comisiones.ganan[id] = t.comisiones.porVendedor[id] > 0; });
    // Precio por mayor de algunos productos
    Object.keys(D.mayorEjemplo).forEach(function (id) { var p = prod(id); if (p && !p.mayor) p.mayor = C.copia(D.mayorEjemplo[id]); });

    // Promociones: una vigente en todas las sedes, una por sede, una que terminó y una que viene
    t.promos = [
      { id: 'P-01', nombre: 'Verano en sandalias', tipo: 'porcentaje', en: 'cat:sandalias', pct: 0.2, desde: C.dia(-5, '00:00'), hasta: C.dia(10, '23:59'), sedes: 'todas', situacion: 'activa', fecha: C.dia(-6, '19:10'), quien: 'rq' },
      { id: 'P-02', nombre: 'Medias: lleva 3 y paga 2', tipo: 'lleva-paga', en: 'p:medias-pack', lleva: 3, paga: 2, desde: C.dia(-12, '00:00'), hasta: C.dia(25, '23:59'), sedes: ['gam'], situacion: 'activa', fecha: C.dia(-13, '18:30'), quien: 'rq' },
      { id: 'P-03', nombre: 'Polo básico a S/ 26.90', tipo: 'precio-especial', en: 'p:polo-basico', precio: 26.9, desde: C.dia(-3, '00:00'), hasta: C.dia(4, '23:59'), sedes: ['oli'], situacion: 'activa', fecha: C.dia(-4, '20:00'), quien: 'jq' },
      { id: 'P-04', nombre: 'Cyber de noviembre', tipo: 'porcentaje', en: 'cat:casacas', pct: 0.15, desde: C.dia(-26, '00:00'), hasta: C.dia(-22, '23:59'), sedes: 'todas', situacion: 'activa', fecha: C.dia(-28, '10:00'), quien: 'rq' },
      { id: 'P-05', nombre: 'Navidad en vestidos', tipo: 'porcentaje', en: 'cat:vestidos', pct: 0.1, desde: C.dia(8, '00:00'), hasta: C.dia(21, '23:59'), sedes: 'todas', situacion: 'activa', fecha: C.dia(-1, '21:15'), quien: 'rq' }
    ];
    t.promos.forEach(function (pr) { pr.historial = [{ fecha: pr.fecha, texto: 'Creó la promoción', quien: pr.quien }]; });
    // Las ventas de esos días ya llevan su promoción, como las hubiera hecho la caja
    E.ventas.forEach(function (v) {
      if (v.anulada || (v.devoluciones || []).length || v.cobros.length !== 1) return;
      var cambio = false;
      v.lineas.forEach(function (l) {
        var p = prod(l.p);
        t.promos.forEach(function (pr) {
          if (pr.tipo === 'lleva-paga' || v.fecha < pr.desde || v.fecha > pr.hasta || (pr.sedes !== 'todas' && pr.sedes.indexOf(v.sede) < 0) || !aplica(pr, p)) return;
          var precio = pr.tipo === 'porcentaje' ? r2(l.precio * (1 - pr.pct)) : pr.precio;
          if (precio < l.precio) { l.promo = { id: pr.id, t: pr.nombre, antes: l.precio }; l.precio = precio; cambio = true; }
        });
      });
      if (cambio) v.cobros[0].monto = r2(C.totalVenta(v));
    });

    // Separaciones: vigentes, una que vence pronto, una vencida sin decidir, una entregada, una anulada y una que terminó en vale
    function sep(o) {
      var s = Object.assign({ celular: C.cliente(o.cliente).celular || '', situacion: 'vigente', historial: [] }, o);
      s.historial.unshift({ fecha: s.fecha, texto: 'Separó ' + C.prendas(prendas(s.lineas)) + ' con un adelanto de ' + C.soles(s.pagos[0].monto) + ', en ' + C.medio(s.pagos[0].medio).nombre.toLowerCase(), quien: s.vendedor });
      s.pagos.slice(1).forEach(function (x) { if (x.monto > 0) s.historial.push({ fecha: x.fecha, texto: 'Pagó ' + C.soles(x.monto) + ' a cuenta, en ' + C.medio(x.medio).nombre.toLowerCase(), quien: x.quien || s.vendedor }); });
      t.separaciones.push(s);
      return s;
    }
    sep({ id: 'S-0008', fecha: C.dia(-9, '17:40'), cliente: 'carmen', sede: 'gam', vendedor: 'lc',
      lineas: [linea('vestido-floral', 'S|beige'), linea('sandalia-cuero', '37|camel')],
      pagos: [{ medio: 'yape', monto: 60, fecha: C.dia(-9, '17:44'), operacion: '771203', tipo: 'adelanto' }], vence: C.dia(6, '20:00') });
    var s9 = sep({ id: 'S-0009', fecha: C.dia(-13, '12:15'), cliente: 'milagros', sede: 'gam', vendedor: 'dr',
      lineas: [linea('casaca-denim', 'M|celeste')],
      pagos: [{ medio: 'efectivo', monto: 45, fecha: C.dia(-13, '12:18'), tipo: 'adelanto' }, { medio: 'yape', monto: 30, fecha: C.dia(-6, '18:02'), operacion: '552918', tipo: 'abono', quien: 'lc' }], vence: C.dia(2, '20:00') });
    s9.historial.push({ fecha: C.dia(-2, '10:30'), texto: 'Le recordó por WhatsApp', quien: 'dr' });
    sep({ id: 'S-0010', fecha: C.dia(-16, '16:30'), cliente: 'juana', sede: 'oli', vendedor: 'lc',
      lineas: [linea('botin-chelsea', '41|negro')],
      pagos: [{ medio: 'efectivo', monto: 60, fecha: C.dia(-16, '16:33'), tipo: 'adelanto' }], vence: C.dia(-1, '20:00') });
    // Una anulada: devolvieron el adelanto en efectivo
    var s7 = sep({ id: 'S-0007', fecha: C.dia(-24, '11:05'), cliente: 'juana', sede: 'gam', vendedor: 'dr',
      lineas: [linea('polera-capucha', 'M|gris')],
      pagos: [{ medio: 'efectivo', monto: 25, fecha: C.dia(-24, '11:07'), tipo: 'adelanto' }], vence: C.dia(-14, '20:00') });
    s7.pagos.push({ medio: 'efectivo', monto: -25, fecha: C.dia(-20, '15:40'), tipo: 'devolucion', quien: 'dr' });
    s7.situacion = 'anulada';
    s7.resolucion = { tipo: 'devolver', medio: 'efectivo', motivo: 'El cliente ya no la quiere', fecha: C.dia(-20, '15:40'), quien: 'dr' };
    s7.historial.push({ fecha: C.dia(-20, '15:40'), texto: 'Anuló la separación: el cliente ya no la quiere. Le devolvió ' + C.soles(25) + ' en efectivo', quien: 'dr' });
    // Una entregada: una venta de Luis empezó como separación
    var vl = vivas(function (x) { var n = C.diasHasta(x.fecha); return x.cliente === 'luis' && n <= -4 && n >= -20 && C.totalVenta(x) >= 60; })[0];
    if (vl) {
      var tot = C.totalVenta(vl), ade = Math.ceil(tot * 0.4), f0 = vl.fecha - 5 * DIA, c0 = vl.cobros[0];
      var s6 = sep({ id: 'S-0006', fecha: f0, cliente: 'luis', sede: vl.sede, vendedor: vl.vendedor,
        lineas: vl.lineas.map(function (l) { return C.copia(l); }),
        pagos: [{ medio: 'efectivo', monto: ade, fecha: f0 + 120000, tipo: 'adelanto' }], vence: f0 + 15 * DIA });
      s6.situacion = 'entregada'; s6.venta = vl.id; s6.entregada = vl.fecha;
      s6.historial.push({ fecha: vl.fecha, texto: 'Cobró ' + C.soles(tot - ade) + ' y entregó las prendas. Venta ' + vl.id, quien: vl.cobro || vl.vendedor });
      vl.cobros = [{ medio: 'efectivo', monto: ade, fecha: f0 + 120000, tipo: 'adelanto' }, { medio: c0.medio, monto: r2(tot - ade), fecha: c0.fecha, operacion: c0.operacion }];
      vl.separacion = 'S-0006';
      vl.historial.unshift({ fecha: f0, texto: 'Separada con un adelanto de ' + C.soles(ade) + ' (S-0006)', quien: vl.vendedor });
    }
    // Una que venció y terminó en vale; el vale ya se usó en parte
    var s4 = sep({ id: 'S-0004', fecha: C.dia(-40, '13:20'), cliente: 'carmen', sede: 'gam', vendedor: 'lc',
      lineas: [linea('blusa-lino', 'S|rosa'), linea('polo-basico', 'M|blanco')],
      pagos: [{ medio: 'yape', monto: 50, fecha: C.dia(-40, '13:22'), operacion: '640117', tipo: 'adelanto' }], vence: C.dia(-25, '20:00') });
    s4.situacion = 'vencida';
    s4.resolucion = { tipo: 'vale', vale: 'V-1043', fecha: C.dia(-24, '10:05'), quien: 'rq' };
    s4.historial.push({ fecha: C.dia(-24, '10:05'), texto: 'Venció sin recogerla. El adelanto se dio como el vale ' + codigoVale(1043), quien: 'rq' });

    // Vales
    function vale(o) {
      var v = Object.assign({ usos: [], situacion: 'vigente', historial: [] }, o);
      v.codigo = codigoVale(+v.id.slice(2));
      v.vence = v.vence || v.fecha + C.regla('vale-vigencia') * DIA;
      v.historial.unshift({ fecha: v.fecha, texto: 'Se creó el vale por ' + C.soles(v.monto) + ', ' + primero(textoOrigen(v)), quien: v.quien });
      t.vales.push(v);
      return v;
    }
    function usar(v, venta, monto) {
      var c = venta.cobros[0];
      venta.cobros = [{ medio: 'vale', monto: monto, fecha: c.fecha, vale: v.id }].concat(c.monto - monto > 0.004 ? [{ medio: c.medio, monto: r2(c.monto - monto), fecha: c.fecha, operacion: c.operacion }] : []);
      nota(venta, c.fecha, 'Pagó ' + C.soles(monto) + ' con el vale ' + v.codigo, venta.cobro || venta.vendedor);
      v.usos.push({ venta: venta.id, monto: monto, fecha: c.fecha, quien: venta.cobro || venta.vendedor });
      v.historial.push({ fecha: c.fecha, texto: 'Se usó ' + C.soles(monto) + ' en la venta ' + venta.id, quien: venta.cobro || venta.vendedor });
    }
    vale({ id: 'V-1038', cliente: 'juana', monto: 15, fecha: C.dia(-100, '12:00'), vence: C.dia(-10, '23:59'), quien: 'rq', origen: { tipo: 'mano', motivo: 'Regalo a un buen cliente', autorizo: 'rq' } });
    var v40 = vale({ id: 'V-1040', cliente: 'juana', monto: 19.9, fecha: C.dia(-28, '16:40'), quien: 'dr', origen: { tipo: 'mano', motivo: 'Cambio sin la prenda a mano', autorizo: 'rq' } });
    var vj = vivas(function (x) { var n = C.diasHasta(x.fecha); return x.cliente === 'juana' && n >= -26 && n <= -5 && C.totalVenta(x) >= 19.9; })[0];
    if (vj) usar(v40, vj, 19.9);
    // Una devolución sin dinero de Milagros terminó en vale
    var vm = vivas(function (x) { var n = C.diasHasta(x.fecha); return x.cliente === 'milagros' && n >= -12 && n <= -4 && x.lineas[0].precio >= 29.9; })[0];
    if (vm) {
      var l0 = vm.lineas[0], fd = vm.fecha + 2 * DIA, monto = r2(l0.precio - ((l0.desc || 0) / l0.cant));
      vm.devoluciones.push({ linea: 0, cant: 1, monto: monto, motivo: 'No le quedó bien', fecha: fd });
      vm.cobros.push({ medio: 'vale', monto: -monto, fecha: fd, tipo: 'devolucion', vale: 'V-1041' });
      nota(vm, fd, 'Devolvieron 1 prenda: no le quedó bien. Se dio el vale ' + codigoVale(1041), 'lc');
      vale({ id: 'V-1041', cliente: 'milagros', monto: monto, fecha: fd, quien: 'lc', origen: { tipo: 'devolucion', ref: vm.id, motivo: 'No le quedó bien' } });
    }
    vale({ id: 'V-1042', cliente: 'luis', monto: 20, fecha: C.dia(-3, '17:25'), quien: 'dr', origen: { tipo: 'mano', motivo: 'Compensar un reclamo', autorizo: 'rq' } });
    var v43 = vale({ id: 'V-1043', cliente: 'carmen', monto: 50, fecha: C.dia(-24, '10:05'), quien: 'rq', origen: { tipo: 'separacion', ref: 'S-0004' } });
    var vc = vivas(function (x) { var n = C.diasHasta(x.fecha); return x.cliente === 'carmen' && n >= -22 && n <= -4 && C.totalVenta(x) >= 40; })[0];
    if (vc) usar(v43, vc, 30);

    // Comisiones: la quincena de hace dos ya se pagó (las quincenas van de la más nueva a la más vieja)
    var q1 = periodos('quincena')[2];
    if (q1) ['lc', 'dr'].forEach(function (id) {
      var c = comisionDe(id, q1, t.comisiones, E);
      if (c.monto > 0) t.comisiones.pagos.push({ periodo: q1.id, persona: id, monto: c.monto, fecha: q1.hasta + DIA + 10 * 3600000, quien: 'rq', lugar: 'caja-gam' });
    });

    // Conteos: uno aprobado, uno por aprobar y uno que se está contando
    function items(pids, sede, cuenta) {
      var r = [];
      pids.forEach(function (pid) { var p = prod(pid); C.variantes(p).forEach(function (v) { var s = C.stockVar(p, v.clave, sede); r.push({ p: pid, v: v.clave, sistema: s, cuenta: cuenta(pid, v.clave, s) }); }); });
      return r;
    }
    t.conteos.push({ id: 'K-0001', sede: 'oli', alcance: { tipo: 'categoria', id: 'accesorios' }, quien: 'lc', inicio: C.dia(-8, '19:05'), fin: C.dia(-8, '19:40'), situacion: 'aprobado',
      items: items(['medias-pack', 'gorra-bordada', 'correa-cuero'], 'oli', function (pid, k, s) { return (pid === 'medias-pack' && k === 'negro') || (pid === 'gorra-bordada' && k === 'beige') ? Math.max(0, s - 1) : s; }),
      aprobo: { quien: 'rq', fecha: C.dia(-8, '20:10'), motivo: 'Prendas que no aparecen' },
      historial: [{ fecha: C.dia(-8, '19:05'), texto: 'Empezó a contar', quien: 'lc' }, { fecha: C.dia(-8, '19:40'), texto: 'Terminó de contar', quien: 'lc' }, { fecha: C.dia(-8, '20:10'), texto: 'Aprobó las diferencias: prendas que no aparecen', quien: 'rq' }] });
    t.conteos[0].items.forEach(function (it) {
      var d = it.cuenta - it.sistema;
      if (!d) return;
      var p = prod(it.p);
      p.stock[it.v] = p.stock[it.v] || {};
      p.stock[it.v].oli = it.cuenta;
      E.ajustes.push({ p: it.p, v: it.v, cant: d, motivo: 'Conteo K-0001: prendas que no aparecen', fecha: C.dia(-8, '20:10'), quien: 'rq', sede: 'oli' });
    });
    t.conteos.push({ id: 'K-0002', sede: 'gam', alcance: { tipo: 'zona', id: 'gam-calzado' }, quien: 'dr', inicio: C.dia(0, '08:40'), fin: C.dia(0, '09:25'), situacion: 'por-aprobar',
      items: items(['zapatilla-urbana', 'sandalia-cuero', 'botin-chelsea'], 'gam', function (pid, k, s) {
        if (pid === 'botin-chelsea') return null;
        if (pid === 'sandalia-cuero') return k.indexOf('negro') >= 0 ? s : null;
        if (k === '41|negro') return Math.max(0, s - 1);
        if (k === '38|blanco') return s + 1;
        return s;
      }),
      historial: [{ fecha: C.dia(0, '08:40'), texto: 'Empezó a contar', quien: 'dr' }, { fecha: C.dia(0, '09:25'), texto: 'Terminó de contar. Una parte quedó sin contar', quien: 'dr' }] });
    t.conteos.push({ id: 'K-0003', sede: 'gam', alcance: { tipo: 'categoria', id: 'polos' }, quien: 'lc', inicio: C.dia(0, '11:10'), situacion: 'contando',
      items: items(['polo-basico', 'blusa-lino'], 'gam', function (pid, k, s) { return pid === 'polo-basico' && k.indexOf('S|') === 0 ? s : null; }),
      historial: [{ fecha: C.dia(0, '11:10'), texto: 'Empezó a contar', quien: 'lc' }] });
    return t;
  }

  /* ---------- El dinero ----------
     Hasta que el núcleo lo haga solo (va como parche en el informe): el vale es una forma de
     pago que no mueve dinero, y el adelanto de una separación sin entregar entra a su caja
     el día que se cobra. */
  var medio0 = C.medio;
  C.medio = function (id) { return id === D.medioVale.id ? D.medioVale : medio0(id); };
  var movs0 = C.movimientosDinero;
  C.movimientosDinero = function (desde) {
    var r = movs0(desde).filter(function (m) { return m.lugar !== D.medioVale.lugar; }), t = T();
    if (t) t.separaciones.forEach(function (s) {
      if (s.venta) return; // entregada: sus pagos ya son cobros de la venta
      s.pagos.forEach(function (pg) {
        if (pg.fecha < desde || pg.medio === D.medioVale.id) return;
        r.push({ fecha: pg.fecha, lugar: C.lugarDe(pg.medio, s.sede), monto: pg.monto, tipo: pg.monto < 0 ? 'devolucion' : 'cobro',
          texto: (pg.monto < 0 ? 'Devolvió el adelanto de ' : pg.tipo === 'abono' ? 'Abono a ' : 'Adelanto de ') + s.id,
          sub: C.cliente(s.cliente).nombre + ', ' + C.medio(pg.medio).nombre.toLowerCase(), ruta: 'separacion-' + s.id, quien: pg.quien || s.vendedor });
      });
    });
    return r.sort(function (a, b) { return b.fecha - a.fecha; });
  };

  /* ---------- Las prendas separadas no se venden a otro ---------- */
  function vigente(s) { return s.situacion === 'vigente' && s.vence >= C.ahora(); }
  C.reservado = function (p, clave, sede, salvo) {
    var t = T(); if (!t) return 0;
    var pid = typeof p === 'string' ? p : p.id;
    return t.separaciones.reduce(function (a, s) {
      if (s === salvo || !vigente(s) || (sede && sede !== 'todas' && s.sede !== sede)) return a;
      return a + s.lineas.reduce(function (b, l) { return b + (l.p === pid && (clave == null || l.v === clave) ? l.cant : 0); }, 0);
    }, 0);
  };
  C.disponible = function (p, clave, sede) { return C.stockVar(p, clave, sede) - C.reservado(p, clave, sede); };
  C.disponibleTotal = function (p, sede) { return C.stockTotal(p, sede) - C.reservado(p, null, sede); };
  // Las separaciones vigentes que guardan una prenda
  C.separacionesCon = function (pid, clave, sede) {
    var t = T(); if (!t) return [];
    return t.separaciones.filter(function (s) { return vigente(s) && (!sede || sede === 'todas' || s.sede === sede) && s.lineas.some(function (l) { return l.p === pid && (clave == null || l.v === clave); }); });
  };

  /* ---------- Precios: promociones y precio por mayor ---------- */
  function aplica(pr, p) {
    // Propuesta: un pack puede juntar varios productos que el dueño elige
    if (pr.en === 'lista') return (pr.productos || []).indexOf(p.id) >= 0;
    var x = pr.en.split(':'); return x[0] === 'cat' ? p.cat === x[1] : p.id === x[1];
  }
  function estadoPromo(pr, ms) {
    ms = ms || C.ahora();
    if (pr.situacion === 'pausada') return { t: 'En pausa', tono: 'neutro', ic: 'pause', clave: 'pausada' };
    if (pr.situacion === 'terminada' || pr.hasta < ms) return { t: 'Terminó el ' + C.fecha(Math.min(pr.hasta, pr.terminada || pr.hasta)), tono: 'neutro', ic: 'circle-check', clave: 'terminada' };
    if (pr.desde > ms) return { t: 'Empieza el ' + C.fecha(pr.desde), tono: 'neutro', ic: 'calendar', clave: 'programada' };
    return { t: 'Vigente, ' + C.cuando(pr.hasta, 'termina', 'terminó'), tono: 'ok', ic: 'circle-check', clave: 'vigente' };
  }
  C.estadoPromo = estadoPromo;
  C.promosVigentes = function (sede) {
    var t = T(); if (!t || sinPlan('promos')) return [];
    return t.promos.filter(function (pr) { return estadoPromo(pr).clave === 'vigente' && (pr.sedes === 'todas' || pr.sedes.indexOf(sede) >= 0); });
  };
  // El mejor precio de una prenda: el de la lista, una promoción o el precio por mayor.
  // Una prenda lleva una sola promoción: la que más le conviene al cliente.
  C.mejorPrecio = function (p, clave, cantModelo, sede) {
    var base = C.precioVar(p, clave), mejor = { precio: base, base: base, promo: null };
    if (sinPlan('promos')) return mejor;
    function prueba(precio, promo) { if (precio < mejor.precio - 0.004) mejor = { precio: r2(precio), base: base, promo: promo }; }
    C.promosVigentes(sede).forEach(function (pr) {
      if (!aplica(pr, p)) return;
      if (pr.tipo === 'porcentaje') prueba(base * (1 - pr.pct), { id: pr.id, t: pr.nombre });
      if (pr.tipo === 'precio-especial') prueba(pr.precio, { id: pr.id, t: pr.nombre });
    });
    if (p.mayor && p.mayor.estado !== 'inactivo' && cantModelo >= p.mayor.desde) prueba(p.mayor.precio, { mayor: true, t: 'Por mayor, desde ' + p.mayor.desde });
    return mejor;
  };
  // Pone a cada línea de la caja su mejor precio. Una línea con el precio cambiado a mano se respeta.
  C.preciosCaja = function (lineas, sede) {
    var porModelo = {};
    lineas.forEach(function (l) { porModelo[l.p] = (porModelo[l.p] || 0) + l.cant; });
    lineas.forEach(function (l) {
      delete l.descPromo;
      var p = C.producto(l.p);
      if (l.manual) { delete l.promo; l.base = C.precioVar(p, l.v); return; }
      var m = C.mejorPrecio(p, l.v, porModelo[l.p], sede);
      l.precio = m.precio; l.auto = m.precio; l.base = m.base;
      if (m.promo) l.promo = m.promo; else delete l.promo;
    });
    // Lleva y paga menos: si al cliente le conviene más que el precio que ya tiene
    C.promosVigentes(sede).filter(function (pr) { return pr.tipo === 'lleva-paga'; }).forEach(function (pr) {
      var ls = lineas.filter(function (l) { return !l.manual && !l.descPromo && aplica(pr, C.producto(l.p)); });
      var unidades = [];
      ls.forEach(function (l) { for (var k = 0; k < l.cant; k++) unidades.push({ l: l, precio: l.base }); });
      var gratis = Math.floor(unidades.length / pr.lleva) * (pr.lleva - pr.paga);
      if (!gratis) return;
      unidades.sort(function (a, b) { return a.precio - b.precio; });
      var regalo = unidades.slice(0, gratis);
      var con = unidades.reduce(function (a, u) { return a + u.precio; }, 0) - regalo.reduce(function (a, u) { return a + u.precio; }, 0);
      var sin = ls.reduce(function (a, l) { return a + l.cant * l.precio; }, 0);
      if (con >= sin - 0.004) return;
      ls.forEach(function (l) { l.precio = l.base; l.auto = l.base; l.promo = { id: pr.id, t: pr.nombre }; });
      regalo.forEach(function (u) { u.l.descPromo = r2((u.l.descPromo || 0) + u.precio); });
    });
    // Propuesta: los packs y el cupón de la venta
    aplicarPacks(lineas, sede);
    enCaja(lineas);
  };
  // Lo que dice una línea sobre su precio: qué promoción usó y cuánto costaba antes
  C.notaPrecio = function (l) {
    if (!l.promo) return '';
    if (l.descPromo) return e(l.promo.t) + ': −' + C.soles(l.descPromo);
    var antes = l.base || l.promo.antes;
    return e(l.promo.t) + (antes && antes > l.precio ? ', antes ' + C.soles(antes) : '');
  };
  // Cuánto le falta para el precio por mayor, cuando está cerca
  C.pistaMayor = function (p, cantModelo) {
    if (sinPlan('promos') || !p.mayor || p.mayor.estado === 'inactivo' || cantModelo >= p.mayor.desde || cantModelo < Math.max(2, p.mayor.desde - 3)) return '';
    var falta = p.mayor.desde - cantModelo;
    return 'Por mayor desde ' + p.mayor.desde + ': ' + C.soles(p.mayor.precio) + ' c/u. Le ' + (falta === 1 ? 'falta 1' : 'faltan ' + falta);
  };
  C.totalLineas = totalLineas;

  /* ---------- Vales ---------- */
  var LETRAS = 'ACDEFGHJKMNPQRTWXY3479';
  function codigoVale(n) {
    var s = (n * 7919 + 104729) % 1000003, x = '';
    for (var i = 0; i < 4; i++) { x += LETRAS[s % LETRAS.length]; s = Math.floor(s / LETRAS.length) + i * 13; }
    return 'V' + n + '-' + x;
  }
  function barrasVale(v) {
    // Propuesta: el certificado de regalo lleva su propio prefijo, para que no choque con el vale del mismo número
    var base = (esCert(v) ? '28' : '29') + String(+v.id.slice(2)).padStart(10, '0'), suma = 0;
    for (var j = 0; j < 12; j++) suma += +base[j] * (j % 2 ? 3 : 1);
    return base + ((10 - (suma % 10)) % 10);
  }
  function textoOrigen(v) {
    var o = v.origen || {};
    if (o.tipo === 'devolucion') return 'Por una devolución de la venta ' + o.ref;
    if (o.tipo === 'separacion') return 'Por el adelanto de la separación ' + o.ref;
    if (o.tipo === 'certificado') return 'Certificado de regalo de ' + o.de;
    return 'A mano: ' + primero(o.motivo || 'otro motivo');
  }
  // El uso de una venta anulada no cuenta: el saldo vuelve al vale
  C.saldoVale = function (v) { return r2(v.monto - v.usos.reduce(function (a, u) { return a + (u.anulado ? 0 : u.monto); }, 0)); };
  C.estadoVale = function (v) {
    var saldo = C.saldoVale(v);
    if (v.situacion === 'anulado') return { t: 'Anulado', tono: 'neutro', ic: 'ban', clave: 'anulado' };
    if (saldo <= 0.004) return { t: 'Usado', tono: 'neutro', ic: 'circle-check', clave: 'usado' };
    if (v.vence < C.ahora()) return { t: 'Venció el ' + C.fecha(v.vence), tono: 'neutro', ic: 'hourglass', clave: 'vencido' };
    if (C.diasHasta(v.vence) <= C.regla('vale-aviso')) return { t: 'Vigente, ' + C.cuando(v.vence, 'vence', 'venció'), tono: 'aviso', ic: 'clock', clave: 'pronto' };
    return { t: 'Vigente hasta el ' + C.fecha(v.vence), tono: 'ok', ic: 'circle-check', clave: 'vigente' };
  };
  function usable(v) { var k = C.estadoVale(v).clave; return k === 'vigente' || k === 'pronto'; }
  C.vale = function (id) { var t = T(); return t ? t.vales.find(function (v) { return v.id === id; }) : null; };
  C.valePorCodigo = function (q) {
    var x = String(q || '').toUpperCase().replace(/[\s-]/g, '');
    if (!x) return null;
    return T().vales.find(function (v) { return v.codigo.replace(/-/g, '') === x || v.id.replace(/-/g, '') === x || barrasVale(v) === x; }) || null;
  };
  C.valesDe = function (cliente) { return T().vales.filter(function (v) { return v.cliente === cliente && usable(v); }); };
  C.crearVale = function (o) {
    var t = T(), n = t.siguiente.vale++, ahora = C.ahora();
    var v = { id: 'V-' + n, codigo: codigoVale(n), cliente: o.cliente, monto: r2(o.monto), usos: [], origen: o.origen, fecha: ahora,
      vence: C.dia(C.regla('vale-vigencia'), '23:59'), situacion: 'vigente', quien: o.quien || C.E.sesion.persona, historial: [] };
    v.historial.push({ fecha: ahora, texto: 'Se creó el vale por ' + C.soles(v.monto) + ', ' + primero(textoOrigen(v)) + (o.origen.autorizo ? '. Autorizó ' + C.persona(o.origen.autorizo).nombre : ''), quien: v.quien });
    t.vales.push(v); C.guardar();
    return v;
  };
  C.usarVale = function (id, monto, ventaId, quien) {
    var v = C.vale(id); if (!v) return;
    v.usos.push({ venta: ventaId, monto: r2(monto), fecha: C.ahora(), quien: quien || C.E.sesion.persona });
    v.historial.push({ fecha: C.ahora(), texto: 'Se usó ' + C.soles(monto) + ' en la venta ' + ventaId, quien: quien || C.E.sesion.persona });
  };
  // Al anular una venta pagada con vale, su uso se marca anulado y el saldo vuelve al vale. Nada se borra.
  // ventas.js las llama al anular y en su «Deshacer». Devuelven el uso tocado, o null si no había.
  function usoDe(v, ventaId, anulado) { return v ? v.usos.find(function (u) { return u.venta === ventaId && !!u.anulado === anulado; }) : null; }
  C.anularUsoVale = function (valeId, ventaId) {
    var v = C.vale(valeId), u = usoDe(v, ventaId, false); if (!u) return null;
    u.anulado = true; u.anuladoEl = C.ahora();
    v.historial.push({ fecha: u.anuladoEl, texto: 'Se anuló la venta ' + ventaId + ': vuelven ' + C.soles(u.monto) + ' al vale', quien: C.E.sesion.persona });
    C.guardar(); return u;
  };
  C.reponerUsoVale = function (valeId, ventaId) {
    var v = C.vale(valeId), u = usoDe(v, ventaId, true); if (!u) return null;
    delete u.anulado; delete u.anuladoEl;
    v.historial.push({ fecha: C.ahora(), texto: 'Se deshizo la anulación de la venta ' + ventaId + ': se vuelve a usar ' + C.soles(u.monto), quien: C.E.sesion.persona });
    C.guardar(); return u;
  };
  // Elegir un vale en la caja: se escanea o se escribe su código, o se toca uno del cliente.
  // Propuesta (cupones, packs y certificados): con una venta armada, el mismo panel recibe el código de un cupón
  // y dice cuánto baja. Sin la función del plan es solo el panel del vale: el cupón no se nombra.
  // El certificado de regalo es al portador: lo usa cualquier cliente, porque ya se pagó.
  C.elegirVale = function (o) {
    var propios = o.cliente && o.cliente !== 'publico' ? C.valesDe(o.cliente) : [];
    var b = C.E.borradores ? C.E.borradores.venta : null, conCu = !!(b && b.lineas && b.lineas.length) && conCupones(), cuAhora = conCu && b.cupon ? cupon(b.cupon.id) : null;
    C.panel({
      titulo: conCu ? 'Usar un vale o un cupón' : 'Usar un vale',
      html: (cuAhora ? cuponEnVentaHTML(cuAhora, b) : '') +
        campo('vl-codigo', conCu ? 'Código del vale o del cupón' : 'Código del vale', '<div class="control-ico">' + C.ic('scan') + '<input class="control mono" id="vl-codigo" autocomplete="off" data-foco placeholder="Por ejemplo, V1043-…"></div>',
          conCu ? 'Escanéelo o escriba el código de su vale o de su cupón.' : 'Escanéelo o escriba el código que está en el vale.') +
        (propios.length ? '<div class="campo"><span class="campo__rotulo">Los vales de ' + e(C.cliente(o.cliente).nombre) + '</span><div class="sugerencias pdv-clientes">' + propios.map(function (v) {
          return '<button class="sugerencia" data-vale="' + e(v.id) + '">' + C.ic('ticket') + '<span class="prod__texto"><b>' + C.soles(C.saldoVale(v)) + ' de saldo</b><span><span class="mono">' + e(v.codigo) + '</span>, ' + e(primero(C.estadoVale(v).t)) + '</span></span></button>';
        }).join('') + '</div></div>' : (o.cliente && o.cliente !== 'publico' ? '<p class="medio chico">' + e(C.cliente(o.cliente).nombre) + ' no tiene vales vigentes.</p>' : '')) +
        '<p class="suave chico">Si el vale cubre más que la venta, el resto queda en el vale para otra compra.</p>',
      pie: '<button class="btn btn-principal" id="vl-ok">' + C.ic('check') + (conCu ? 'Usar este código' : 'Usar este vale') + '</button>',
      alMontar: function (el) {
        function listo(v) {
          var que = esCert(v) ? 'Ese certificado' : 'Ese vale';
          if (!usable(v)) { errorEn(el, 'vl-codigo', que + ' ya no se puede usar: ' + primero(C.estadoVale(v).t) + '.'); return; }
          // El certificado de regalo es al portador: queda a nombre del cliente de la venta
          if (esCert(v)) { v.cliente = o.cliente || 'publico'; C.guardar(); C.cerrar(); o.alOk(v); return; }
          if (o.cliente && o.cliente !== 'publico' && v.cliente !== o.cliente) { errorEn(el, 'vl-codigo', 'Ese vale es de ' + C.cliente(v.cliente).nombre + '. Cambie el cliente de la venta para usarlo.'); return; }
          C.cerrar(); o.alOk(v);
        }
        var inp = el.querySelector('#vl-codigo'), msg = el.querySelector('#vl-codigo-msg');
        el.querySelector('#vl-ok').addEventListener('click', function () {
          var q = inp.value.trim(), v = C.valePorCodigo(q), cu = !v && conCu ? C.cuponPorCodigo(q) : null;
          if (!q) { errorEn(el, 'vl-codigo', conCu ? 'Escriba o escanee el código del vale o del cupón.' : 'Escriba o escanee el código del vale.'); return; }
          if (cu) { usarCupon(el, cu, b); return; }
          if (!v) { errorEn(el, 'vl-codigo', conCu ? 'No encontramos un vale ni un cupón con ese código. Revíselo con el cliente.' : 'No encontramos un vale con ese código. Revíselo con el cliente.'); return; }
          listo(v);
        });
        // Al escribir el código de un cupón, dice cuánto baja en esta venta antes de usarlo
        if (conCu) inp.addEventListener('input', function () {
          var cu = C.valePorCodigo(inp.value) ? null : C.cuponPorCodigo(inp.value);
          inp.removeAttribute('aria-invalid'); msg.innerHTML = '';
          if (!cu || (b.cupon && b.cupon.id === cu.id)) return;
          var r = previaCupon(cu, b);
          msg.innerHTML = r.error ? '<p class="campo__error">' + C.ic('alert', 'ic-16') + '<span>' + e(r.error) + '</span></p>'
            : '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span>' + e(textoCupon(cu)) + '. En esta venta baja <b class="num">' + C.soles(r.desc) + '</b>.</span></p>';
        });
        var sin = el.querySelector('#vl-sin-cupon');
        if (sin) sin.addEventListener('click', function () { quitarCupon(b); });
        inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); el.querySelector('#vl-ok').click(); } });
        el.querySelectorAll('[data-vale]').forEach(function (b) { b.addEventListener('click', function () { listo(C.vale(b.dataset.vale)); }); });
      }
    });
  };

  /* ======================== Separaciones con adelanto (ola 3) ========================
     El cliente deja prendas con un adelanto. No se venden a otro hasta su fecha. Al
     recogerlas paga lo que falta y la separación se vuelve una venta. Si no vuelve, las
     prendas regresan a la venta y quien autoriza decide qué pasa con el adelanto. */
  function pagado(s) { return r2(s.pagos.reduce(function (a, x) { return a + x.monto; }, 0)); }
  function totalSep(s) { return totalLineas(s.lineas); }
  function faltaSep(s) { return Math.max(0, r2(totalSep(s) - pagado(s))); }
  C.separacion = function (id) { var t = T(); return t ? t.separaciones.find(function (s) { return s.id === id; }) : null; };
  function textoResolucion(r) {
    r = r || {};
    if (r.tipo === 'vale') return 'el adelanto se dio como el vale ' + (C.vale(r.vale) ? C.vale(r.vale).codigo : r.vale);
    if (r.tipo === 'devolver') return 'se devolvió el adelanto en ' + C.medio(r.medio).nombre.toLowerCase();
    if (r.tipo === 'queda') return 'el adelanto quedó para la tienda';
    return '';
  }
  function textoVencida(tipo) {
    return { vale: 'el adelanto se le da como vale', devolver: 'se le devuelve el adelanto', queda: 'el adelanto queda para la tienda' }[tipo || C.regla('separar-vencida')];
  }
  C.estadoSeparacion = function (s) {
    if (s.situacion === 'anulada') return { t: 'Anulada', tono: 'neutro', ic: 'ban', clave: 'anulada' };
    if (s.situacion === 'entregada') return { t: 'Entregada', tono: 'ok', ic: 'circle-check', clave: 'entregada' };
    if (s.situacion === 'vencida') return { t: 'Venció: ' + textoResolucion(s.resolucion), tono: 'neutro', ic: 'hourglass', clave: 'vencida' };
    if (s.vence < C.ahora()) return { t: 'Venció, falta decidir el adelanto', tono: 'error', ic: 'alert', clave: 'vencida', decidir: true };
    if (C.diasHasta(s.vence) <= C.regla('separar-aviso')) return { t: C.cuando(s.vence, 'Vence', 'Venció'), tono: 'aviso', ic: 'clock', clave: 'pronto' };
    return { t: C.cuando(s.vence, 'Vence', 'Venció'), tono: 'neutro', ic: 'hand-coins', clave: 'vigente' };
  };
  C.separacionesPorDecidir = function () { var t = T(); return t ? t.separaciones.filter(function (s) { return C.estadoSeparacion(s).decidir; }) : []; };

  // Separar desde la caja: o = { lineas, cliente, vendedor, sede, alListo(separacion, cobro) }
  C.abrirSeparar = function (o) {
    var total = totalLineas(o.lineas), n = prendas(o.lineas);
    var pct = C.regla('separar-adelanto'), plazo = C.regla('separar-plazo');
    var minimo = Math.min(total, Math.ceil(total * pct * 10) / 10);
    var clientes = C.clientes().filter(function (c) { return c.id !== 'publico'; });
    var cli0 = o.cliente && o.cliente !== 'publico' ? o.cliente : '';
    var dias = D.separarAtajosDias.concat(plazo).filter(function (d, i, a) { return d <= plazo && a.indexOf(d) === i; });
    C.panel({
      titulo: 'Separar ' + C.prendas(n),
      html: '<div class="vuelto"><span class="medio">Total de las prendas</span><b>' + C.soles(total) + '</b></div>' +
        '<ul class="sep-prendas">' + o.lineas.map(function (l) {
          return '<li><span>' + l.cant + ' × ' + e(textoPrenda(l)) + '</span><span class="num">' + C.soles(lineaTotal(l)) + '</span></li>';
        }).join('') + '</ul>' +
        campo('sp-cliente', 'Cliente', '<select class="control" id="sp-cliente">' + opt('', 'Elija un cliente', cli0) +
          clientes.map(function (c) { return opt(c.id, c.nombre, cli0); }).join('') + opt('nuevo', 'Otro cliente, nuevo', cli0) + '</select>') +
        '<div id="sp-nuevo" hidden>' + campo('sp-nombre', 'Nombre del cliente nuevo', '<input class="control" id="sp-nombre" autocomplete="off" placeholder="Nombre y apellido">') + '</div>' +
        campo('sp-cel', 'Celular', '<input class="control" id="sp-cel" inputmode="tel" autocomplete="off" placeholder="987 654 321" value="' + e(cli0 ? C.cliente(cli0).celular || '' : '') + '">', 'Para avisarle por WhatsApp antes de que venza.') +
        campo('sp-adelanto', 'Adelanto', '<input class="control control-monto" id="sp-adelanto" inputmode="decimal" value="' + e(C.soles(minimo)) + '">' +
          '<div class="chips sep-chips">' + [['Mínimo', minimo], ['La mitad', Math.max(minimo, Math.ceil(total * 5) / 10)], ['Todo', total]].filter(function (x, i, a) { return a.findIndex(function (y) { return y[1] === x[1]; }) === i; }).map(function (x) {
            return '<button type="button" class="chip" data-monto="' + x[1] + '">' + e(x[0]) + ', ' + C.soles(x[1]) + '</button>';
          }).join('') + '</div>',
          'El mínimo es el ' + C.pct(pct) + ' del total.' + PROPUESTA) +
        campo('sp-vence', 'Se la guardamos hasta', '<input type="date" class="control" id="sp-vence" min="' + aISO(C.dia(1)) + '" max="' + aISO(C.dia(plazo)) + '" value="' + aISO(C.dia(plazo)) + '">' +
          '<div class="chips sep-chips">' + dias.map(function (d) { return '<button type="button" class="chip" data-dias="' + d + '">' + C.cuenta(d, 'día', 'días') + '</button>'; }).join('') + '</div>',
          'Hasta ' + C.cuenta(plazo, 'día', 'días') + '. Hasta esa fecha nadie más se la lleva.' + PROPUESTA) +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Si no la recoge a tiempo, las prendas vuelven a la venta y ' + textoVencida() + '. Dígaselo al cliente.</span></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="sp-ok"></button>',
      alMontar: function (el) {
        var sel = el.querySelector('#sp-cliente'), ade = el.querySelector('#sp-adelanto'), ok = el.querySelector('#sp-ok'), fv = el.querySelector('#sp-vence');
        // En el celular el botón dice «Cobrar S/ …»: el adelanto está escrito justo arriba y así entra entero
        function boton() { var m = C.leerMonto(ade.value); ok.innerHTML = C.ic('banknote') + (isNaN(m) ? 'Cobrar el adelanto' : 'Cobrar<span class="solo-compu">&nbsp;el adelanto de</span> ' + C.soles(m)); }
        sel.addEventListener('change', function () {
          el.querySelector('#sp-nuevo').hidden = sel.value !== 'nuevo';
          if (sel.value && sel.value !== 'nuevo') el.querySelector('#sp-cel').value = C.cliente(sel.value).celular || '';
          if (sel.value === 'nuevo') el.querySelector('#sp-nombre').focus();
        });
        ade.addEventListener('input', boton);
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-monto]'); if (b) { ade.value = C.soles(+b.dataset.monto); boton(); return; }
          var d = ev.target.closest('[data-dias]'); if (d) fv.value = aISO(C.dia(+d.dataset.dias));
        });
        boton();
        ok.addEventListener('click', function () {
          var cli = sel.value, nombre = (el.querySelector('#sp-nombre').value || '').trim(), cel = el.querySelector('#sp-cel').value.trim();
          var m = C.leerMonto(ade.value), vence = fv.value ? deISO(fv.value) : NaN;
          var mal = errorEn(el, 'sp-cliente', !cli ? 'Elija a quién le separa las prendas.' : '') ||
            (cli === 'nuevo' && errorEn(el, 'sp-nombre', !nombre ? 'Escriba el nombre del cliente.' : '')) ||
            errorEn(el, 'sp-cel', cel.replace(/\D/g, '').length < 7 ? 'Escriba su celular: así le avisa antes de que venza.' : '') ||
            errorEn(el, 'sp-adelanto', isNaN(m) ? 'Escriba el adelanto en soles, por ejemplo ' + C.soles(minimo) + '.' : m < minimo - 0.004 ? 'El adelanto mínimo es ' + C.soles(minimo) + ', el ' + C.pct(pct) + ' del total.' : m > total + 0.004 ? 'El adelanto no puede pasar el total, ' + C.soles(total) + '.' : '') ||
            errorEn(el, 'sp-vence', isNaN(vence) || vence < C.dia(1) || vence > C.dia(plazo) ? 'Elija una fecha entre mañana y dentro de ' + C.cuenta(plazo, 'día', 'días') + '.' : '');
          if (mal) return;
          if (cli === 'nuevo') {
            var E = C.E; E.clientesNuevos = E.clientesNuevos || [];
            var c = { id: 'cli-' + Date.now(), nombre: nombre, celular: cel }; E.clientesNuevos.push(c); cli = c.id;
          }
          m = r2(m);
          C.abrirCobro({ total: m, titulo: 'Cobrar el adelanto de ' + C.soles(m), cliente: cli, quien: o.vendedor, sinCredito: true, alConfirmar: function (r) {
            var s = crearSeparacion(o, cli, cel, C.dia(C.diasHasta(vence), D.horaVenceSeparacion), r);
            if (o.alListo) o.alListo(s, r);
          } });
        });
      }
    });
  };
  function crearSeparacion(o, cli, cel, vence, r) {
    var t = T(), quien = C.E.sesion.persona, ahora = C.ahora(), n = prendas(o.lineas);
    var s = { id: 'S-' + String(t.siguiente.separacion++).padStart(4, '0'), fecha: ahora, cliente: cli, celular: cel, sede: o.sede, vendedor: o.vendedor,
      lineas: o.lineas.map(function (l) {
        var x = { p: l.p, v: l.v, cant: l.cant, precio: l.precio, costo: l.costo, desc: r2((l.desc || 0) + (l.descPromo || 0)) };
        if (l.promo) x.promo = { id: l.promo.id, t: l.promo.t, mayor: l.promo.mayor, antes: l.base, desc: r2(l.descPromo || (l.base - l.precio) * l.cant) };
        if (l.autorizo) x.autorizo = l.autorizo;
        return x;
      }),
      pagos: r.cobros.map(function (c) { var x = Object.assign({}, c, { tipo: 'adelanto', quien: quien }); delete x.porConfirmar; return x; }),
      vence: vence, situacion: 'vigente', historial: [] };
    s.historial.push({ fecha: ahora, texto: 'Separó ' + C.prendas(n) + ' con un adelanto de ' + C.soles(pagado(s)) + ', en ' + r.cobros.map(function (c) { return C.medio(c.medio).nombre.toLowerCase(); }).join(' y ') + '. Se las guardamos hasta el ' + C.fecha(vence), quien: o.vendedor });
    t.separaciones.push(s); C.guardar();
    return s;
  }
  // Lo que ve la caja al terminar de separar
  C.separacionLista = function (s, r, alNueva) {
    var el = C.dialogo('<div class="dialogo__cuerpo pdv-lista">' +
      '<span class="sello-ok">' + C.ic('circle-check', 'ic-28') + '</span>' +
      '<h2 tabindex="-1">Separó ' + C.prendas(prendas(s.lineas)) + '</h2>' +
      (r && r.vuelto > 0 ? '<div class="pdv-vuelto"><span>Su vuelto</span><b class="num">' + C.soles(r.vuelto) + '</b></div>' : '') +
      '<p class="medio">Cobró el adelanto de ' + C.soles(pagado(s)) + '. Faltan ' + C.soles(faltaSep(s)) + '. Se las guardamos a ' + e(C.cliente(s.cliente).nombre) + ' hasta el ' + e(primero(C.fechaLarga(s.vence))) + '.</p>' +
      '<div class="pdv-lista__botones"><button class="btn btn-2" data-sl="imprimir">' + C.ic('printer') + 'Constancia</button>' +
        '<button class="btn btn-2" data-sl="whatsapp">' + C.ic('whatsapp') + 'Por WhatsApp</button></div>' +
      '<button class="btn btn-principal btn-ancho" data-sl="nueva">' + C.ic('plus') + 'Nueva venta</button>' +
      '<a class="enlace" href="#separacion-' + e(s.id) + '" style="align-self:center">Ver la separación ' + e(s.id) + '</a></div>', 'dialogo-chico pdv-dialogo');
    el.querySelector('[data-sl="nueva"]').focus();
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-sl]'); if (!b) return;
      if (b.dataset.sl === 'nueva') { C.cerrar(); if (alNueva) alNueva(); }
      if (b.dataset.sl === 'imprimir') C.aviso('Se mandó la constancia de ' + s.id + ' a la tiquetera. Lleva lo que separó, el adelanto y la fecha.', { icono: 'printer' });
      if (b.dataset.sl === 'whatsapp') { C.cerrar(); recordar(s); }
    });
  };

  /* ---------- La lista ---------- */
  var vistaS = { filtro: 'vigentes', q: '' };
  var FILTROS_SEP = [['vigentes', 'Vigentes'], ['pronto', 'Vencen pronto'], ['vencidas', 'Vencidas'], ['entregadas', 'Entregadas'], ['anuladas', 'Anuladas'], ['todas', 'Todas']];
  function enFiltroSep(s, f) {
    var k = C.estadoSeparacion(s).clave;
    return f === 'todas' || (f === 'vigentes' && (k === 'vigente' || k === 'pronto')) || (f === 'pronto' && k === 'pronto') ||
      (f === 'vencidas' && k === 'vencida') || (f === 'entregadas' && k === 'entregada') || (f === 'anuladas' && k === 'anulada');
  }
  C.ruta('separaciones', function () {
    var t = T(), vivas = t.separaciones.filter(function (s) { return s.situacion === 'vigente'; });
    var decidir = C.separacionesPorDecidir();
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Separaciones', bajada: 'Prendas que un cliente dejó con un adelanto. No se venden a otro hasta su fecha.',
        acciones: '<a class="btn btn-principal" href="#venta-nueva">' + C.ic('store') + 'Separar desde la caja</a>' }) +
      '<section class="cifras" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">Vigentes</span><b>' + C.numero(vivas.length - decidir.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Adelantos que tiene</span><b>' + C.soles(vivas.reduce(function (a, s) { return a + pagado(s); }, 0)) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Falta cobrar</span><b>' + C.soles(vivas.reduce(function (a, s) { return a + faltaSep(s); }, 0)) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Prendas guardadas</span><b>' + C.numero(vivas.filter(vigente).reduce(function (a, s) { return a + prendas(s.lineas); }, 0)) + '</b></div>' +
      '</section>' +
      (decidir.length ? '<p class="aviso error aviso-fila">' + C.ic('alert', 'ic-16') + '<span>' + (decidir.length === 1 ? 'Una separación venció' : decidir.length + ' separaciones vencieron') + ' y falta decidir qué pasa con el adelanto. Sus prendas ya volvieron a la venta.</span>' +
        '<button class="btn btn-2" data-accion="sep-filtro" data-valor="vencidas">Verlas</button></p>' : '') +
      '<div class="chips chips-desliza" id="sep-chips" role="group" aria-label="Qué separaciones ver"></div>' +
      '<div class="filtros filtros-uno"><div class="campo"><label for="sep-q">Buscar separaciones</label><div class="control-ico">' + C.ic('search') +
        '<input class="control" id="sep-q" data-entrada="sep-q" value="' + e(vistaS.q) + '" placeholder="Cliente, número o prenda"></div></div></div>' +
      '<div id="sep-res" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Separaciones', activo: 'separaciones', html: html });
    pintarSeparaciones();
  });
  function pintarSeparaciones() {
    var t = T(), todas = t.separaciones.slice().sort(function (a, b) { return b.fecha - a.fecha; });
    document.getElementById('sep-chips').innerHTML = FILTROS_SEP.map(function (f) {
      var n = todas.filter(function (s) { return enFiltroSep(s, f[0]); }).length;
      return chip('sep-filtro', f[0], f[1], vistaS.filtro === f[0], f[0] === 'todas' ? null : n);
    }).join('');
    var lista = todas.filter(function (s) {
      return enFiltroSep(s, vistaS.filtro) && (!vistaS.q || C.coincide([s.id, C.cliente(s.cliente).nombre, s.celular].concat(s.lineas.map(textoPrenda)).join(' '), vistaS.q));
    });
    // Las que vencen primero, arriba
    if (vistaS.filtro !== 'todas' && vistaS.filtro !== 'entregadas' && vistaS.filtro !== 'anuladas') lista.sort(function (a, b) { return a.vence - b.vence; });
    var res = document.getElementById('sep-res');
    if (!lista.length) {
      res.innerHTML = '<div class="tabla-caja">' + (vistaS.q ? C.vacio({ icono: 'search', titulo: 'No hay separaciones con «' + vistaS.q + '»', texto: 'Pruebe con el nombre del cliente o el número.' })
        : C.vacio({ icono: 'hand-coins', titulo: { vigentes: 'No hay separaciones vigentes', pronto: 'Ninguna vence pronto', vencidas: 'No hay separaciones vencidas', entregadas: 'Todavía no se entregó ninguna', anuladas: 'No hay separaciones anuladas', todas: 'Todavía no hay separaciones' }[vistaS.filtro],
          texto: 'Para separar, arme la venta en la caja y toque «Separar». El cliente deja un adelanto y las prendas lo esperan.', boton: '<a class="btn btn-2" href="#venta-nueva">' + C.ic('store') + 'Ir a la caja</a>' })) + '</div>';
      return;
    }
    res.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Número</th><th>Cliente</th><th>Prendas</th><th class="der">Pagó</th><th class="der">Falta</th><th>Estado</th></tr></thead><tbody>' +
      lista.map(function (s) {
        var est = C.estadoSeparacion(s), p0 = C.producto(s.lineas[0].p), n = prendas(s.lineas);
        return '<tr class="clic" data-accion="abrir-separacion" data-id="' + e(s.id) + '">' +
          '<td><div class="doble"><a class="fila-enlace mono" href="#separacion-' + e(s.id) + '">' + e(s.id) + '</a><span>' + e(C.sede(s.sede).nombre) + ', ' + C.fecha(s.fecha) + '</span></div></td>' +
          '<td><div class="doble"><span style="color:var(--tinta);font-size:var(--t-small)">' + e(C.cliente(s.cliente).nombre) + '</span><span class="num">' + e(s.celular || '') + '</span></div></td>' +
          '<td><div class="doble"><span style="color:var(--tinta);font-size:var(--t-small)">' + e(p0.nombre) + '</span><span>' + (n > 1 ? C.prendas(n) + ' en total' : e(C.etiquetaVariante(p0, s.lineas[0].v) || '1 prenda')) + '</span></div></td>' +
          '<td class="der num">' + C.soles(pagado(s)) + '</td>' +
          '<td class="der num peso">' + (s.situacion === 'vigente' ? C.soles(faltaSep(s)) : '—') + '</td>' +
          '<td class="celda-estado">' + C.estadoHTML(est) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (s) {
        return '<a class="fila-movil" href="#separacion-' + e(s.id) + '"><b class="fila-movil__titulo">' + e(C.cliente(s.cliente).nombre) + '</b><b class="fila-movil__monto num">' + (s.situacion === 'vigente' ? 'Falta ' + C.soles(faltaSep(s)) : C.soles(totalSep(s))) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(C.estadoSeparacion(s)) + '</span><span class="fila-movil__meta suave chico"><span class="mono">' + e(s.id) + '</span>, ' + C.prendas(prendas(s.lineas)) + ', ' + e(C.sede(s.sede).nombre) + '</span></a>';
      }).join('') + '</div></div>';
  }

  /* ---------- La ficha ---------- */
  C.ruta(/^separacion-(.+)$/, function (id) {
    var s = C.separacion(id);
    if (!s) { C.rutas['no-existe'](); return; }
    // Abrir el adelanto de un cliente queda anotado (RNF-PRI-05)
    if (C.anotarConsulta) C.anotarConsulta('adelanto', s.cliente, 'Separación ' + s.id);
    var est = C.estadoSeparacion(s), cli = C.cliente(s.cliente), total = totalSep(s), pag = pagado(s), falta = faltaSep(s), viva = s.situacion === 'vigente';
    var acciones = (viva && !est.decidir ? '<button class="btn btn-2" data-accion="sep-recordar" data-id="' + e(s.id) + '">' + C.ic('whatsapp') + 'Recordar</button>' : '') +
      '<button class="btn-ico btn-mas" data-accion="sep-menu" data-id="' + e(s.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>' +
      (viva && !est.decidir ? '<button class="btn btn-principal" data-accion="sep-entregar" data-id="' + e(s.id) + '">' + C.ic('package-check') + (falta > 0 ? 'Cobrar ' + C.soles(falta) + ' y entregar' : 'Entregar') + '</button>' : '') +
      (est.decidir ? '<button class="btn btn-principal" data-accion="sep-decidir" data-id="' + e(s.id) + '">' + C.ic('hand-coins') + 'Decidir el adelanto</button>' : '');
    var vale = s.resolucion && s.resolucion.vale ? C.vale(s.resolucion.vale) : null;
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['separaciones', 'Separaciones'], tituloHTML: '<span class="mono" style="font-size:.9em">' + e(s.id) + '</span>', acciones: acciones,
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') + '<span class="medio">Separada por ' + e(cli.nombre) + ' el ' + C.fecha(s.fecha) + ' en ' + e(C.sede(s.sede).nombre) + '. Atendió ' + e(C.persona(s.vendedor).nombre) + '.</span>' }) +
      '<div class="dos-col"><div class="bloque">' +
        (est.decidir ? '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span>Venció el ' + C.fecha(s.vence) + ' y ' + e(nombreCorto(s.cliente)) + ' no vino. Las prendas ya volvieron a la venta. Falta decidir qué pasa con el adelanto de ' + C.soles(pag) + '; su tienda propone que ' + textoVencida() + '.</span></p>' : '') +
        '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-doc"><thead><tr><th>Prenda</th><th class="der">Cantidad</th><th class="der">Precio</th><th class="der">Importe</th></tr></thead><tbody>' +
        s.lineas.map(function (l) {
          var p = C.producto(l.p);
          return '<tr><td><a class="prod" href="#producto-' + e(p.id) + '" style="text-decoration:none">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + (l.v ? e(C.etiquetaVariante(p, l.v)) + ', ' : '') + '<span class="mono">' + e(C.codigoVariante(p, l.v)) + '</span></span>' +
            (l.promo ? '<span class="estado ok" style="font-size:13px">' + C.ic('tag') + '<span>' + C.notaPrecio(l) + '</span></span>' : '') +
            (l.desc && !l.promo ? '<span class="suave chico">Descuento ' + C.soles(l.desc) + '</span>' : '') + '</span></a></td>' +
            '<td class="der num">' + l.cant + '</td><td class="der num">' + C.soles(l.precio) + '</td><td class="der num peso">' + C.soles(lineaTotal(l)) + '</td></tr>';
        }).join('') + '</tbody><tfoot>' +
          '<tr><td colspan="3" class="der">Total</td><td class="der num">' + C.soles(total) + '</td></tr>' +
          '<tr><td colspan="3" class="der medio">Pagó</td><td class="der num">−' + C.soles(Math.max(0, pag)) + '</td></tr>' +
          (viva ? '<tr><td colspan="3" class="der">Falta</td><td class="der num" style="font-size:18px">' + C.soles(falta) + '</td></tr>' : '') +
        '</tfoot></table></div></div>' +
        '<section class="tarjeta bloque" aria-labelledby="t-pagos"><div class="bloque__enc"><h2 id="t-pagos">Pagos</h2>' + (viva && falta > 0 ? '<span class="num peso">Falta ' + C.soles(falta) + '</span>' : '') + '</div>' +
          '<div class="lista-simple">' + s.pagos.map(function (x) {
            var m = C.medio(x.medio), t = x.monto < 0 ? 'Devolvió el adelanto en ' + m.nombre.toLowerCase() : (x.tipo === 'abono' ? 'Abono en ' : 'Adelanto en ') + m.nombre.toLowerCase();
            return '<div class="sep-pago">' + C.ic(x.monto < 0 ? 'undo' : m.icono) + '<span style="flex:1">' + e(t) + '<br><span class="suave chico">' + (x.operacion ? 'Operación <span class="mono">' + e(x.operacion) + '</span>, ' : '') + C.fecha(x.fecha) + ', ' + C.hora(x.fecha) + '</span></span>' +
              '<b class="num peso">' + (x.monto < 0 ? '−' + C.soles(-x.monto) : C.soles(x.monto)) + '</b></div>';
          }).join('') + '</div></section>' +
        historialHTML(s.historial) +
      '</div>' +
      '<aside class="pegado">' +
        '<section class="tarjeta bloque"><h2>' + e(cli.nombre) + '</h2><dl class="resumen-filas">' +
          '<dt>Celular</dt><dd class="num">' + e(s.celular || '—') + '</dd>' +
          '<dt>' + (viva ? 'Se la guardamos hasta' : 'Era hasta') + '</dt><dd>' + C.fecha(s.vence) + '</dd>' +
          '<dt>Sede</dt><dd>' + e(C.sede(s.sede).nombre) + '</dd>' +
          '<dt>Atendió</dt><dd>' + e(C.persona(s.vendedor).nombre) + '</dd>' +
          (s.venta ? '<dt>Venta</dt><dd><a class="enlace mono" href="#venta-' + e(s.venta) + '">' + e(s.venta) + '</a></dd>' : '') +
          (vale ? '<dt>Vale</dt><dd><a class="enlace mono" href="#vale-' + e(vale.id) + '">' + e(vale.id) + '</a></dd>' : '') +
        '</dl></section>' +
        '<div class="ganancia">' + C.ic(viva && !est.decidir ? 'lock' : 'package') + '<span>' + (viva && !est.decidir
          ? 'Las prendas están separadas en ' + e(C.sede(s.sede).nombre) + '. Siguen en su stock, pero la caja no las vende a otro cliente.'
          : s.situacion === 'entregada' ? 'Se entregaron el ' + C.fecha(s.entregada) + '. Salieron del stock con la venta.'
          : 'Las prendas volvieron a la venta.') + '</span></div>' +
        '<p class="aviso info">' + C.ic('file-text', 'ic-16') + '<span>Con la boleta electrónica, el adelanto lleva su comprobante al cobrarlo y la boleta final lo descuenta.' + PROPUESTA + '</span></p>' +
      '</aside></div></div>';
    C.pantalla({ titulo: s.id, activo: 'separaciones', html: html });
  });

  /* ---------- Lo que se hace con una separación ---------- */
  function recordar(s) {
    var texto = C.llenarPlantilla(D.plantillasTienda.separacion, { cliente: nombreCorto(s.cliente), negocio: C.negocio().nombre, sede: C.sede(s.sede).nombre, fecha: C.fecha(s.vence), monto: C.soles(faltaSep(s)) });
    C.panel({
      titulo: 'Recordar a ' + C.cliente(s.cliente).nombre,
      html: '<div class="vuelto"><span class="medio">Le falta pagar</span><b>' + C.soles(faltaSep(s)) + '</b></div>' +
        '<div class="campo"><label for="sr-texto">Mensaje</label><textarea class="control" id="sr-texto" rows="6">' + e(texto) + '</textarea>' +
        '<span class="campo__nota">Puede cambiarlo antes de enviar.</span></div>' +
        '<p class="medio chico">Se abre WhatsApp con el mensaje listo para ' + e(s.celular || 'su cliente') + '. Usted lo envía.</p>',
      pie: '<button class="btn btn-principal" id="sr-ok">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>',
      alMontar: function (el) {
        el.querySelector('#sr-ok').addEventListener('click', function () {
          s.historial.push({ fecha: C.ahora(), texto: 'Le recordó por WhatsApp', quien: C.E.sesion.persona });
          C.guardar(); C.cerrarTodo();
          if (C.actual() === 'separacion-' + s.id) C.resolver();
          C.aviso('Listo. Anotamos que le recordó hoy a las ' + C.hora(C.ahora()) + '.', { icono: 'whatsapp' });
        });
      }
    });
  }
  // ¿Las prendas siguen libres para esta separación? Sirve al dar más días o al entregar una vencida
  function faltanPrendas(s) {
    return s.lineas.filter(function (l) {
      var p = C.producto(l.p);
      return C.stockVar(p, l.v, s.sede) - C.reservado(p, l.v, s.sede, s) < l.cant;
    });
  }
  // El comprobante de la venta que nace de una separación: como en la caja, sale de los datos. Con RUC, el
  // comprobante que pide RUC, si el régimen lo da (C.comprobantesPermitidos, en pdv.js); sin RUC, el que no lo pide.
  function compSeparacion(s) {
    var cli = C.cliente(s.cliente), modo = C.modoVenta();
    if (modo === 'talonario') return 'talonario';
    if (modo !== 'electronica') return 'anotada';
    var dan = C.comprobantesPermitidos ? C.comprobantesPermitidos() : D.comprobantes.filter(function (c) { return c.electronico; });
    return (dan.find(function (c) { return !!c.pideRuc === !!cli.ruc; }) || dan.find(function (c) { return !c.pideRuc; }) || dan[0]).id;
  }
  // Antes de cobrar, lo mismo que valida la caja: el DNI de la boleta grande y el número del talonario
  function pedirTalonario(s, seguir) {
    C.panel({
      titulo: 'Número de la boleta de talonario',
      html: '<p class="medio">Entregue su boleta de papel por ' + C.soles(totalLineas(s.lineas)) + ' y anote su número. La regla de su tienda lo pide.</p>' +
        campo('se-talonario', 'Número de su boleta de talonario', '<input class="control mono" id="se-talonario" inputmode="numeric" autocomplete="off" data-foco placeholder="Por ejemplo, 001-000245">'),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="se-tal-ok">' + C.ic('arrow-right') + 'Seguir</button>',
      alMontar: function (el) {
        el.querySelector('#se-tal-ok').addEventListener('click', function () {
          var n = el.querySelector('#se-talonario').value.trim();
          if (errorEn(el, 'se-talonario', C.faltaTalonario({ talonario: n }))) return;
          C.cerrar(); seguir(n);
        });
      }
    });
  }
  function entregar(s) {
    var falta = faltaSep(s), sin = faltanPrendas(s), comp = compSeparacion(s), tipo = C.tipoComp(comp), cli = C.cliente(s.cliente);
    function seguir(talonario) {
      if (falta <= 0) { hacerVenta(s, [], null, comp, talonario); return; }
      C.abrirCobro({ total: falta, titulo: 'Cobrar ' + C.soles(falta) + ' y entregar', cliente: s.cliente, quien: s.vendedor, sinCredito: true, alConfirmar: function (r) { hacerVenta(s, r.cobros, r, comp, talonario); } });
    }
    if (sin.length && C.estadoSeparacion(s).decidir) {
      C.aviso('Ya no hay ' + textoPrenda(sin[0]) + ' en ' + C.sede(s.sede).nombre + ': se vendió cuando la separación venció.', { icono: 'alert', ms: 6000 });
      return;
    }
    if (C.faltaDoc && C.faltaDoc(tipo, cli, totalLineas(s.lineas))) {
      C.aviso('Una ' + primero(tipo.nombre) + ' de más de ' + C.soles(tipo.pideDocDesde) + ' lleva el DNI del cliente. Agréguelo en la ficha de ' + cli.nombre + ' y vuelva a entregar.',
        { icono: 'user', ms: 8000, boton: 'Ver su ficha', fn: function () { C.ir('cliente-' + s.cliente); } });
      return;
    }
    if (C.faltaTalonario && C.faltaTalonario({ talonario: '' })) { pedirTalonario(s, seguir); return; }
    seguir();
  }
  function hacerVenta(s, cobros, r, comp, talonario) {
    var E = C.E, quien = E.sesion.persona, ahora = C.ahora();
    comp = comp || compSeparacion(s);
    var v = C.nuevaVentaBase({ comp: comp, fecha: ahora, cliente: s.cliente, vendedor: s.vendedor, sede: s.sede, lineas: s.lineas.map(function (l) { return C.copia(l); }) });
    if (comp === 'talonario' && talonario) v.talonario = talonario;
    if (E.contadores[comp] == null) E.contadores[comp] = 1;
    v.numero = E.contadores[comp]++;
    v.id = C.numeroVenta(v);
    v.cobro = quien; v.separacion = s.id; v.caja = C.sede(s.sede).caja;
    v.cobros = s.pagos.filter(function (x) { return x.monto > 0; }).map(function (x) { return { medio: x.medio, monto: x.monto, fecha: x.fecha, operacion: x.operacion, tipo: 'adelanto' }; }).concat(cobros);
    v.historial = [{ fecha: s.fecha, texto: 'Separada con un adelanto (' + s.id + ')', quien: s.vendedor },
      { fecha: ahora, texto: 'Entregada' + (cobros.length ? ': cobró ' + C.soles(cobros.reduce(function (a, c) { return a + c.monto; }, 0)) + ' con ' + cobros.map(function (c) { return C.medio(c.medio).nombre.toLowerCase(); }).join(' y ') : ''), quien: quien }];
    E.porResolver = E.porResolver || [];
    v.lineas.forEach(function (l) {
      var p = C.producto(l.p);
      if (p.stock[l.v]) p.stock[l.v][s.sede] = (p.stock[l.v][s.sede] || 0) - l.cant;
    });
    cobros.forEach(function (c) { if (c.porConfirmar) E.porResolver.push({ id: 'pr-' + Date.now() + '-c', tipo: 'por-confirmar', fecha: ahora, venta: v.id, monto: c.monto, quien: quien }); });
    E.ventas.push(v);
    s.situacion = 'entregada'; s.venta = v.id; s.entregada = ahora;
    s.historial.push({ fecha: ahora, texto: 'Entregó las prendas. Venta ' + v.id, quien: quien });
    C.guardar(); C.resolver();
    var tipo = C.tipoComp(comp);
    var el = C.dialogo('<div class="dialogo__cuerpo pdv-lista">' +
      '<span class="sello-ok">' + C.ic('package-check', 'ic-28') + '</span><h2 tabindex="-1">Entregó las prendas</h2>' +
      (r && r.vuelto > 0 ? '<div class="pdv-vuelto"><span>Su vuelto</span><b class="num">' + C.soles(r.vuelto) + '</b></div>' : '') +
      '<p class="medio">La separación ' + e(s.id) + ' ahora es la ' + e(primero(tipo.nombre)) + ' <span class="mono">' + e(v.id) + '</span>, por ' + C.soles(C.totalVenta(v)) + '. Incluye los adelantos.</p>' +
      (tipo.electronico ? '<div class="pdv-lista__botones"><button class="btn btn-2" data-sv="imprimir">' + C.ic('printer') + 'Imprimir</button><button class="btn btn-2" data-sv="whatsapp">' + C.ic('whatsapp') + 'Por WhatsApp</button></div>' : '') +
      '<a class="btn btn-principal btn-ancho" href="#venta-' + e(v.id) + '">' + C.ic('receipt') + 'Ver la venta</a></div>', 'dialogo-chico pdv-dialogo');
    el.querySelector('h2').focus();
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-sv]'); if (!b) return;
      C.aviso(b.dataset.sv === 'imprimir' ? 'Se mandó la ' + primero(tipo.nombre) + ' ' + v.id + ' a la tiquetera.' : 'Se abre WhatsApp con el comprobante para ' + (s.celular || 'su cliente') + '.', { icono: b.dataset.sv === 'imprimir' ? 'printer' : 'whatsapp' });
    });
  }
  // Qué pasa con el adelanto: al vencer o al anular. o = { situacion, motivo, titulo, boton }
  function decidirAdelanto(s, o) {
    var monto = pagado(s), est = { tipo: C.regla('separar-vencida'), medio: s.pagos[0] ? s.pagos[0].medio : 'efectivo' };
    if (monto <= 0) est.tipo = 'queda';
    var ops = [['vale', 'ticket', 'Darle un vale por ' + C.soles(monto), 'Lo usa en otra compra hasta el ' + C.fecha(C.dia(C.regla('vale-vigencia'))) + '.'],
      ['devolver', 'undo', 'Devolverle ' + C.soles(monto), 'Sale hoy de la caja o del medio que elija.'],
      ['queda', 'store', 'El adelanto queda para la tienda', 'Solo si se lo avisó al separar.']];
    var pideMotivo = o.situacion === 'anulada';
    C.panel({
      titulo: o.titulo,
      html: '<div class="vuelto"><span class="medio">Adelanto que pagó</span><b>' + C.soles(monto) + '</b></div>' +
        (pideMotivo ? campo('sd-motivo', '¿Por qué se anula?', '<select class="control" id="sd-motivo">' + D.motivosAnularSeparacion.map(function (m) { return opt(m, m, ''); }).join('') + '</select>') : '') +
        '<div class="campo"><span class="campo__rotulo" id="sd-rot">¿Qué pasa con el adelanto?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="sd-rot">' + ops.map(function (x) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (est.tipo === x[0]) + '" data-tipo="' + x[0] + '">' + C.ic(x[1]) + '<span><b class="peso">' + e(x[2]) + '</b>' +
            (x[0] === C.regla('separar-vencida') ? ' <span class="etiqueta">Lo propone su tienda</span>' : '') + '<br><span class="suave chico">' + e(x[3]) + '</span></span></button>';
        }).join('') + '</div></div>' +
        '<div id="sd-medio"' + (est.tipo === 'devolver' ? '' : ' hidden') + '>' + campo('sd-medio-sel', '¿Cómo se lo devuelve?', '<select class="control" id="sd-medio-sel">' + D.medios.map(function (m) { return opt(m.id, m.nombre, est.medio); }).join('') + '</select>') + '</div>' +
        (basta(C.regla('separar-decide')) ? '' : '<p class="campo__nota">' + C.ic('lock', 'ic-16') + ' ' + e(textoRegla('separar-decide')) + ', como dice la regla de su tienda.</p>'),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="sd-ok">' + C.ic('check') + e(o.boton) + '</button>',
      alMontar: function (el) {
        el.querySelectorAll('[data-tipo]').forEach(function (b) {
          b.addEventListener('click', function () {
            est.tipo = b.dataset.tipo;
            el.querySelectorAll('[data-tipo]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
            el.querySelector('#sd-medio').hidden = est.tipo !== 'devolver';
          });
        });
        el.querySelector('#sd-ok').addEventListener('click', function () {
          var motivo = pideMotivo ? el.querySelector('#sd-motivo').value : '', medio = el.querySelector('#sd-medio-sel').value;
          autorizarSiHace({ accion: (pideMotivo ? 'anular ' : 'decidir el adelanto de ') + s.id, regla: 'separar-decide', alOk: function (aut) {
            C.cerrarTodo();
            aplicarDecision(s, { tipo: est.tipo, medio: medio, motivo: motivo, autorizo: aut, situacion: o.situacion });
          } });
        });
      }
    });
  }
  function aplicarDecision(s, o) {
    var t = T(), quien = C.E.sesion.persona, ahora = C.ahora(), monto = pagado(s);
    var antes = { situacion: s.situacion, resolucion: s.resolucion, pagos: s.pagos.length, historial: s.historial.length }, vale = null;
    var res = { tipo: o.tipo, fecha: ahora, quien: quien, autorizo: o.autorizo || undefined, motivo: o.motivo || undefined };
    if (o.tipo === 'vale' && monto > 0) { vale = C.crearVale({ cliente: s.cliente, monto: monto, origen: { tipo: 'separacion', ref: s.id, autorizo: o.autorizo } }); res.vale = vale.id; }
    if (o.tipo === 'devolver' && monto > 0) { s.pagos.push({ medio: o.medio, monto: -monto, fecha: ahora, tipo: 'devolucion', quien: quien }); res.medio = o.medio; }
    s.situacion = o.situacion; s.resolucion = res;
    s.historial.push({ fecha: ahora, texto: (o.situacion === 'anulada' ? 'Anuló la separación: ' + primero(o.motivo) + '. ' : 'Venció sin recogerla. ') + textoResolucion(res).charAt(0).toUpperCase() + textoResolucion(res).slice(1) +
      (o.autorizo ? '. Autorizó ' + C.persona(o.autorizo).nombre : ''), quien: quien });
    C.guardar(); C.resolver();
    C.aviso(o.tipo === 'vale' ? 'Listo. Se creó el vale ' + vale.codigo + ' por ' + C.soles(monto) + '.' : o.tipo === 'devolver' ? 'Listo. Devuelva ' + C.soles(monto) + ' en ' + C.medio(o.medio).nombre.toLowerCase() + '.' : 'Listo. El adelanto quedó para la tienda.',
      { icono: o.tipo === 'vale' ? 'ticket' : 'circle-check', boton: 'Deshacer', fn: function () {
        s.situacion = antes.situacion; s.resolucion = antes.resolucion; s.pagos.length = antes.pagos; s.historial.length = antes.historial;
        if (vale) { t.vales.splice(t.vales.indexOf(vale), 1); t.siguiente.vale--; }
        C.guardar(); C.resolver();
      } });
  }
  function masDias(s) {
    var plazo = C.regla('separar-plazo'), atajos = D.separarAtajosDias, dias = atajos.concat(plazo).filter(function (d, i, a) { return d <= plazo && a.indexOf(d) === i; });
    C.panel({
      titulo: 'Dar más días a ' + s.id,
      html: '<p class="medio">Hoy ' + (s.vence < C.ahora() ? 'está vencida desde el ' + C.fecha(s.vence) : 'vence el ' + C.fecha(s.vence)) + '. Las prendas vuelven a quedar separadas hasta la nueva fecha.</p>' +
        campo('sm-vence', 'Nueva fecha', '<input type="date" class="control" id="sm-vence" min="' + aISO(C.dia(1)) + '" max="' + aISO(C.dia(plazo)) + '" value="' + aISO(C.dia(Math.min(atajos[atajos.length - 1], plazo))) + '">' +
          '<div class="chips sep-chips">' + dias.map(function (d) { return '<button type="button" class="chip" data-dias="' + d + '">' + C.cuenta(d, 'día', 'días') + ' más</button>'; }).join('') + '</div>',
          'Hasta ' + C.cuenta(plazo, 'día', 'días') + ' desde hoy.' + PROPUESTA),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="sm-ok">' + C.ic('calendar') + 'Guardar la fecha</button>',
      alMontar: function (el) {
        var fv = el.querySelector('#sm-vence');
        el.addEventListener('click', function (ev) { var d = ev.target.closest('[data-dias]'); if (d) fv.value = aISO(C.dia(+d.dataset.dias)); });
        el.querySelector('#sm-ok').addEventListener('click', function () {
          var nueva = fv.value ? deISO(fv.value) : NaN;
          if (errorEn(el, 'sm-vence', isNaN(nueva) || nueva < C.dia(1) || nueva > C.dia(plazo) ? 'Elija una fecha entre mañana y dentro de ' + C.cuenta(plazo, 'día', 'días') + '.' : '')) return;
          var sin = faltanPrendas(s);
          if (sin.length) { errorEn(el, 'sm-vence', 'Ya no hay ' + textoPrenda(sin[0]) + ' libre en ' + C.sede(s.sede).nombre + ': se vendió o la separó otro cliente.'); return; }
          autorizarSiHace({ accion: 'dar más días a ' + s.id, regla: 'separar-decide', alOk: function (aut) {
            var antes = s.vence, h = s.historial.length;
            s.vence = C.dia(C.diasHasta(nueva), D.horaVenceSeparacion);
            s.historial.push({ fecha: C.ahora(), texto: 'Le dio más días: ahora vence el ' + C.fecha(s.vence) + (aut ? '. Autorizó ' + C.persona(aut).nombre : ''), quien: C.E.sesion.persona });
            C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso('Listo. Ahora vence el ' + C.fecha(s.vence) + '.', { icono: 'calendar', boton: 'Deshacer', fn: function () { s.vence = antes; s.historial.length = h; C.guardar(); C.resolver(); } });
          } });
        });
      }
    });
  }
  function abono(s) {
    var falta = faltaSep(s);
    C.panel({
      titulo: 'Recibir un pago a cuenta',
      html: '<div class="vuelto"><span class="medio">Le falta pagar</span><b>' + C.soles(falta) + '</b></div>' +
        campo('sa-monto', '¿Cuánto paga ahora?', '<input class="control control-monto" id="sa-monto" inputmode="decimal" data-foco value="">', 'Si paga todo, mejor toque «Cobrar y entregar».'),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="sa-ok">' + C.ic('banknote') + 'Cobrar</button>',
      alMontar: function (el) {
        el.querySelector('#sa-ok').addEventListener('click', function () {
          var m = C.leerMonto(el.querySelector('#sa-monto').value);
          if (errorEn(el, 'sa-monto', isNaN(m) || m <= 0 ? 'Escriba cuánto paga, en soles.' : m > falta + 0.004 ? 'No puede pasar lo que falta, ' + C.soles(falta) + '.' : '')) return;
          m = r2(m);
          C.abrirCobro({ total: m, titulo: 'Cobrar ' + C.soles(m) + ' a cuenta', cliente: s.cliente, quien: s.vendedor, sinCredito: true, alConfirmar: function (r) {
            var quien = C.E.sesion.persona, n = s.pagos.length, h = s.historial.length;
            r.cobros.forEach(function (c) { var x = Object.assign({}, c, { tipo: 'abono', quien: quien }); delete x.porConfirmar; s.pagos.push(x); });
            s.historial.push({ fecha: C.ahora(), texto: 'Pagó ' + C.soles(m) + ' a cuenta, en ' + r.cobros.map(function (c) { return C.medio(c.medio).nombre.toLowerCase(); }).join(' y '), quien: quien });
            C.guardar(); C.resolver();
            C.aviso('Recibió ' + C.soles(m) + '. Ahora faltan ' + C.soles(faltaSep(s)) + '.', { icono: 'hand-coins', boton: 'Deshacer', fn: function () { s.pagos.length = n; s.historial.length = h; C.guardar(); C.resolver(); } });
          } });
        });
      }
    });
  }
  Object.assign(C.acciones, {
    'sep-filtro': function (el) { vistaS.filtro = el.dataset.valor; if (document.getElementById('sep-res')) pintarSeparaciones(); else C.ir('separaciones'); },
    'sep-q': function (el) { vistaS.q = el.value.trim(); pintarSeparaciones(); },
    'abrir-separacion': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('separacion-' + el.dataset.id); },
    'sep-recordar': function (el) { recordar(C.separacion(el.dataset.id)); },
    'sep-entregar': function (el) { entregar(C.separacion(el.dataset.id)); },
    'sep-decidir': function (el) { decidirAdelanto(C.separacion(el.dataset.id), { situacion: 'vencida', titulo: 'Decidir el adelanto', boton: 'Confirmar' }); },
    'sep-menu': function (el) {
      var s = C.separacion(el.dataset.id), est = C.estadoSeparacion(s), viva = s.situacion === 'vigente', items = [];
      if (viva && !est.decidir && faltaSep(s) > 0) items.push({ t: 'Recibir un pago a cuenta', icono: 'hand-coins', fn: function () { abono(s); } });
      if (viva) items.push({ t: 'Dar más días', icono: 'calendar', fn: function () { masDias(s); } });
      if (est.decidir) items.push({ t: 'Vino tarde: cobrar y entregar', icono: 'package-check', fn: function () { entregar(s); } },
        { t: 'Recordarle por WhatsApp', icono: 'whatsapp', fn: function () { recordar(s); } });
      items.push({ t: 'Imprimir la constancia', icono: 'printer', fn: function () { C.aviso('Se mandó la constancia de ' + s.id + ' a la tiquetera.', { icono: 'printer' }); } });
      if (viva && !est.decidir) items.push('-', { t: 'Anular la separación', icono: 'ban', fn: function () { decidirAdelanto(s, { situacion: 'anulada', titulo: 'Anular ' + s.id, boton: 'Anular la separación' }); } });
      C.menu(el, items, 'der');
    }
  });

  /* ======================== Vales (ola 3) ========================
     Saldo a favor de un cliente. Nace de una devolución sin dinero, de una separación
     vencida o a mano con autorización. Se usa como forma de pago en la caja. */
  var vistaV = { filtro: 'vigentes', q: '' };
  // Propuesta: «Certificados de regalo» junta los que se vendieron, en cualquier estado
  var FILTROS_VALE = [['vigentes', 'Vigentes'], ['pronto', 'Vencen pronto'], ['usados', 'Usados'], ['vencidos', 'Vencidos'], ['anulados', 'Anulados'], ['certificados', 'Certificados de regalo'], ['todos', 'Todos']];
  // Los filtros que se ven. Sin la función del plan que los vende, el de certificados sale solo si ya vendió
  // alguno: lo registrado no se esconde, pero un filtro vacío ofrecería lo que su plan no trae
  function filtrosVale(todos) { return FILTROS_VALE.filter(function (f) { return f[0] !== 'certificados' || conCupones() || todos.some(esCert); }); }
  // «Vender un certificado de regalo»: solo con la función del plan que lo trae
  function botonCert() { return conCupones() ? '<button class="btn btn-2" data-accion="cert-vender">' + C.ic('ticket') + 'Vender un certificado de regalo</button>' : ''; }
  function enFiltroVale(v, f) {
    var k = C.estadoVale(v).clave;
    return f === 'todos' || (f === 'vigentes' && (k === 'vigente' || k === 'pronto')) || (f === 'pronto' && k === 'pronto') ||
      (f === 'usados' && k === 'usado') || (f === 'vencidos' && k === 'vencido') || (f === 'anulados' && k === 'anulado') || (f === 'certificados' && esCert(v));
  }
  function origenHTML(v) {
    var o = v.origen || {};
    if (o.tipo === 'certificado') return 'Es un certificado de regalo de ' + e(o.de) + ' para ' + e(o.para);
    if (o.tipo === 'devolucion') return 'Por una devolución de la venta <a class="enlace mono" href="#venta-' + e(o.ref) + '">' + e(o.ref) + '</a>';
    if (o.tipo === 'separacion') return 'Por el adelanto de la separación <a class="enlace mono" href="#separacion-' + e(o.ref) + '">' + e(o.ref) + '</a>';
    return 'A mano: ' + e(primero(o.motivo || 'otro motivo')) + (o.autorizo ? '. Autorizó ' + e(C.persona(o.autorizo).nombre) : '');
  }
  C.ruta('vales', function () {
    var t = T(), usables = t.vales.filter(usable), mes = new Date(C.ahora()); mes.setDate(1); mes.setHours(0, 0, 0, 0);
    var usadoMes = t.vales.reduce(function (a, v) { return a + v.usos.filter(function (u) { return !u.anulado && u.fecha >= mes.getTime(); }).reduce(function (b, u) { return b + u.monto; }, 0); }, 0);
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Vales', bajada: 'Saldo a favor de sus clientes. En la caja se usa como forma de pago.',
        acciones: botonCert() + '<button class="btn btn-principal" data-accion="vale-crear">' + C.ic('plus') + 'Crear un vale</button>' }) +
      '<section class="cifras" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">Vales vigentes</span><b>' + C.numero(usables.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Saldo por usar</span><b>' + C.soles(usables.reduce(function (a, v) { return a + C.saldoVale(v); }, 0)) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Vencen en ' + C.cuenta(C.regla('vale-aviso'), 'día', 'días') + '</span><b>' + C.soles(usables.filter(function (v) { return C.estadoVale(v).clave === 'pronto'; }).reduce(function (a, v) { return a + C.saldoVale(v); }, 0)) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Usado este mes</span><b>' + C.soles(usadoMes) + '</b></div>' +
      '</section>' +
      '<div class="chips chips-desliza" id="vale-chips" role="group" aria-label="Qué vales ver"></div>' +
      '<div class="filtros filtros-uno"><div class="campo"><label for="vale-q">Buscar vales</label><div class="control-ico">' + C.ic('search') +
        '<input class="control" id="vale-q" data-entrada="vale-q" value="' + e(vistaV.q) + '" placeholder="Cliente o código"></div></div></div>' +
      '<div id="vale-res" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Vales', activo: 'vales', html: html });
    pintarVales();
  });
  function pintarVales() {
    var t = T(), todos = t.vales.slice().sort(function (a, b) { return b.fecha - a.fecha; }), filtros = filtrosVale(todos);
    // Un filtro que ya no se ve (el plan cambió) vuelve al de fábrica
    if (!filtros.some(function (f) { return f[0] === vistaV.filtro; })) vistaV.filtro = 'vigentes';
    document.getElementById('vale-chips').innerHTML = filtros.map(function (f) {
      return chip('vale-filtro', f[0], f[1], vistaV.filtro === f[0], f[0] === 'todos' ? null : todos.filter(function (v) { return enFiltroVale(v, f[0]); }).length);
    }).join('');
    var lista = todos.filter(function (v) { return enFiltroVale(v, vistaV.filtro) && (!vistaV.q || C.coincide(v.id + ' ' + v.codigo + ' ' + C.cliente(v.cliente).nombre + (esCert(v) ? ' ' + v.origen.para + ' ' + v.origen.de : ''), vistaV.q)); });
    var res = document.getElementById('vale-res');
    if (!lista.length) {
      res.innerHTML = '<div class="tabla-caja">' + (vistaV.q ? C.vacio({ icono: 'search', titulo: 'No hay vales con «' + vistaV.q + '»', texto: 'Pruebe con el nombre del cliente o el código del vale.' })
        : vistaV.filtro === 'certificados' ? C.vacio({ icono: 'ticket', titulo: 'Todavía no vendió certificados de regalo',
          texto: 'Alguien paga un monto y se lleva un certificado para regalar. Quien lo recibe lo usa en la caja como un vale.',
          boton: botonCert() })
        : C.vacio({ icono: 'ticket', titulo: { vigentes: 'No hay vales vigentes', pronto: 'Ningún vale vence pronto', usados: 'Todavía no se usó ningún vale entero', vencidos: 'No hay vales vencidos', anulados: 'No hay vales anulados', todos: 'Todavía no hay vales' }[vistaV.filtro],
          texto: 'Un vale nace de una devolución sin dinero, de una separación que venció o a mano.' })) + '</div>';
      return;
    }
    res.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Código</th><th>Cliente</th><th>De dónde viene</th><th class="der">Saldo</th><th>Estado</th></tr></thead><tbody>' +
      lista.map(function (v) {
        return '<tr class="clic" data-accion="abrir-vale" data-id="' + e(v.id) + '">' +
          '<td><div class="doble"><a class="fila-enlace mono" href="#vale-' + e(v.id) + '">' + e(v.codigo) + '</a><span>Creado el ' + C.fecha(v.fecha) + '</span></div></td>' +
          '<td>' + e(titularVale(v)) + '</td>' +
          '<td class="medio">' + e(textoOrigen(v)) + '</td>' +
          '<td class="der"><div class="doble"><span class="num peso" style="color:var(--tinta);font-size:var(--t-small)">' + C.soles(C.saldoVale(v)) + '</span><span class="num">de ' + C.soles(v.monto) + '</span></div></td>' +
          '<td class="celda-estado">' + C.estadoHTML(C.estadoVale(v)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (v) {
        return '<a class="fila-movil" href="#vale-' + e(v.id) + '"><b class="fila-movil__titulo">' + e(titularVale(v)) + '</b><b class="fila-movil__monto num">' + C.soles(C.saldoVale(v)) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(C.estadoVale(v)) + '</span><span class="fila-movil__meta suave chico"><span class="mono">' + e(v.codigo) + '</span>, ' + e(primero(textoOrigen(v))) + '</span></a>';
      }).join('') + '</div></div>';
  }
  // El vale impreso: lo que el cliente se lleva
  function papelVale(v) {
    if (esCert(v)) return papelCert(v);
    var neg = C.negocio(), cod = barrasVale(v);
    return '<div class="papel vale-papel" aria-label="El vale impreso"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="papel__cuerpo">' +
      '<div class="papel__neg"><div><b>' + e(neg.nombre) + '</b><span class="suave chico" style="display:block">Vale para usar en la tienda</span></div>' +
        '<div class="papel__tipo"><b class="peso">Vale</b><span class="suave chico" style="display:block">Del ' + C.fecha(v.fecha) + '</span></div></div>' +
      '<div class="vale-papel__saldo"><span class="medio chico">Saldo a favor de ' + e(C.cliente(v.cliente).nombre) + '</span><b class="num">' + C.soles(C.saldoVale(v)) + '</b></div>' +
      '<div class="vale-papel__barras">' + C.barrasSVG(cod) + '<span class="mono">' + e(v.codigo) + '</span></div>' +
      '<p class="chico medio">Vence el ' + C.fecha(v.vence) + '. Se usa en una o en varias compras hasta gastar el saldo. No se cambia por dinero.' + '</p>' +
    '</div></div>';
  }
  // Dónde se usó un vale (o un certificado de regalo), venta por venta
  function usosHTML(v) {
    return '<section class="tarjeta bloque" aria-labelledby="t-usos"><h2 id="t-usos">Dónde se usó</h2>' +
      (v.usos.length ? '<div class="lista-simple">' + v.usos.map(function (u) {
        // Un uso de una venta anulada se queda en la lista, tachado y con su estado: el saldo ya volvió al vale
        return '<div class="sep-pago">' + C.ic(u.anulado ? 'ban' : 'receipt') + '<span style="flex:1"><a class="enlace mono" href="#venta-' + e(u.venta) + '">' + e(u.venta) + '</a>' +
          (u.anulado ? ' ' + C.estadoHTML({ t: 'Venta anulada, el saldo volvió', tono: 'neutro', ic: 'undo' }) : '') +
          '<br><span class="suave chico">' + C.fecha(u.fecha) + ', ' + C.hora(u.fecha) + '. Cobró ' + e(C.persona(u.quien).corto) + (u.anulado ? '. Se anuló el ' + C.fecha(u.anuladoEl) : '') + '</span></span>' +
          (u.anulado ? '<s class="num suave">' + C.soles(u.monto) + '</s>' : '<b class="num peso">' + C.soles(u.monto) + '</b>') + '</div>';
      }).join('') + '</div>' : '<p class="medio">Todavía no se usó. En la caja, toque «Usar un vale» y escanee su código.</p>') +
    '</section>';
  }
  C.ruta(/^vale-(.+)$/, function (id) {
    var v = C.vale(id);
    if (!v) { C.rutas['no-existe'](); return; }
    if (esCert(v)) { fichaCert(v); return; }
    var est = C.estadoVale(v), ok = usable(v);
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['vales', 'Vales'], tituloHTML: '<span class="mono" style="font-size:.9em">' + e(v.codigo) + '</span>',
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') + '<span class="medio">Vale de ' + e(C.cliente(v.cliente).nombre) + ' por ' + C.soles(v.monto) + ', creado el ' + C.fecha(v.fecha) + '.</span>',
        acciones: '<button class="btn btn-2" data-accion="vale-imprimir" data-id="' + e(v.id) + '">' + C.ic('printer') + 'Imprimir</button>' +
          (ok ? '<button class="btn btn-2" data-accion="vale-whatsapp" data-id="' + e(v.id) + '">' + C.ic('whatsapp') + 'Enviar</button>' : '') +
          (ok ? '<button class="btn-ico btn-mas" data-accion="vale-menu" data-id="' + e(v.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>' : '') +
          (ok ? '<button class="btn btn-principal" data-accion="vale-usar" data-id="' + e(v.id) + '">' + C.ic('store') + 'Usar en una venta</button>' : '') }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="cifras" aria-label="El saldo">' +
          '<div class="cifra"><span class="rotulo">Saldo</span><b>' + C.soles(C.saldoVale(v)) + '</b></div>' +
          '<div class="cifra"><span class="rotulo">Valía</span><b>' + C.soles(v.monto) + '</b></div>' +
          '<div class="cifra"><span class="rotulo">' + (v.vence < C.ahora() ? 'Venció' : 'Vence') + '</span><b>' + C.fecha(v.vence) + '</b></div>' +
        '</section>' +
        '<section class="tarjeta bloque"><h2>De dónde viene</h2><p class="medio">' + origenHTML(v) + '.</p></section>' +
        usosHTML(v) +
        historialHTML(v.historial) +
      '</div><aside class="pegado">' + papelVale(v) +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Un vale dura ' + e(textoRegla('vale-vigencia')) + ' desde que se crea. Se cambia en Reglas de su tienda.' + PROPUESTA + '</span></p>' +
      '</aside></div></div>';
    C.pantalla({ titulo: v.codigo, activo: 'vales', html: html });
  });
  function crearValeAMano() {
    var clientes = C.clientes().filter(function (c) { return c.id !== 'publico'; });
    C.panel({
      titulo: 'Crear un vale',
      html: '<p class="medio">Para dar saldo a un cliente sin una devolución detrás. ' + e(textoRegla('vale-a-mano')) + '.</p>' +
        campo('vn-cliente', 'Cliente', '<select class="control" id="vn-cliente">' + opt('', 'Elija un cliente', '') + clientes.map(function (c) { return opt(c.id, c.nombre, ''); }).join('') + '</select>') +
        campo('vn-monto', 'Monto', '<input class="control control-monto" id="vn-monto" inputmode="decimal" placeholder="' + e(C.soles(0)) + '">') +
        campo('vn-motivo', 'Motivo', '<select class="control" id="vn-motivo">' + D.motivosVale.map(function (m) { return opt(m, m, ''); }).join('') + '</select>') +
        '<p class="campo__nota">Vence el ' + C.fecha(C.dia(C.regla('vale-vigencia'))) + ', a los ' + e(textoRegla('vale-vigencia')) + '.' + PROPUESTA + '</p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="vn-ok">' + C.ic('ticket') + 'Crear el vale</button>',
      alMontar: function (el) {
        el.querySelector('#vn-ok').addEventListener('click', function () {
          var cli = el.querySelector('#vn-cliente').value, m = C.leerMonto(el.querySelector('#vn-monto').value), motivo = el.querySelector('#vn-motivo').value;
          if (errorEn(el, 'vn-cliente', !cli ? 'Elija para quién es el vale.' : '') || errorEn(el, 'vn-monto', isNaN(m) || m <= 0 ? 'Escriba el monto del vale, en soles.' : '')) return;
          autorizarSiHace({ accion: 'crear un vale de ' + C.soles(m) + ' para ' + C.cliente(cli).nombre, regla: 'vale-a-mano', alOk: function (aut) {
            var v = C.crearVale({ cliente: cli, monto: m, origen: { tipo: 'mano', motivo: motivo, autorizo: aut || C.E.sesion.persona } }), t = T();
            C.cerrarTodo(); C.ir('vale-' + v.id);
            C.aviso('Creó el vale ' + v.codigo + ' por ' + C.soles(v.monto) + '.', { icono: 'ticket', boton: 'Deshacer', fn: function () {
              t.vales.splice(t.vales.indexOf(v), 1); t.siguiente.vale--; C.guardar(); C.ir('vales');
            } });
          } });
        });
      }
    });
  }
  Object.assign(C.acciones, {
    'vale-filtro': function (el) { vistaV.filtro = el.dataset.valor; pintarVales(); },
    'vale-q': function (el) { vistaV.q = el.value.trim(); pintarVales(); },
    'abrir-vale': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('vale-' + el.dataset.id); },
    'vale-crear': function () { crearValeAMano(); },
    'vale-imprimir': function (el) { var v = C.vale(el.dataset.id); C.aviso('Se mandó ' + (esCert(v) ? 'el certificado ' : 'el vale ') + v.codigo + ' a la tiquetera.', { icono: 'printer' }); },
    'vale-whatsapp': function (el) {
      var v = C.vale(el.dataset.id), cli = C.cliente(v.cliente);
      if (esCert(v)) { enviarCert(v); return; }
      var texto = C.llenarPlantilla(D.plantillasTienda.vale, { cliente: nombreCorto(v.cliente), negocio: C.negocio().nombre, monto: C.soles(C.saldoVale(v)), fecha: C.fecha(v.vence), codigo: v.codigo });
      C.panel({ titulo: 'Enviar el vale', html: '<div class="campo"><label for="vw-texto">Mensaje</label><textarea class="control" id="vw-texto" rows="5">' + e(texto) + '</textarea></div>' +
          '<p class="medio chico">Se abre WhatsApp con el mensaje listo para ' + e(cli.celular || 'su cliente') + '. Usted lo envía.</p>',
        pie: '<button class="btn btn-principal" id="vw-ok">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>',
        alMontar: function (p) { p.querySelector('#vw-ok').addEventListener('click', function () {
          v.historial.push({ fecha: C.ahora(), texto: 'Lo envió por WhatsApp', quien: C.E.sesion.persona }); C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Listo. Quedó anotado en el historial del vale.', { icono: 'whatsapp' });
        }); } });
    },
    'vale-usar': function (el) {
      var v = C.vale(el.dataset.id), E = C.E;
      // El borrador de venta es de la caja (pdv.js); esta copia solo corre si la caja no lo expone
      var b = C.borradorVenta ? C.borradorVenta() : E.borradores.venta || (E.borradores.venta = { cliente: 'publico', comp: 'boleta', vendedor: E.sesion.persona, lineas: [], nota: '' });
      // Propuesta: el certificado de regalo es al portador y se suma a la venta que esté armada, con su cliente
      if (esCert(v)) v.cliente = b.cliente;
      else if (b.cliente !== v.cliente && b.lineas.length && b.cliente !== 'publico') { C.aviso('En la caja hay una venta a medio armar para ' + C.cliente(b.cliente).nombre + '. Termínela o póngala en espera primero.', { icono: 'info' }); return; }
      b.cliente = v.cliente; b.vale = { id: v.id };
      C.guardar(); C.ir('venta-nueva');
      setTimeout(function () { C.aviso((esCert(v) ? 'El certificado ' : 'El vale ') + v.codigo + ' se aplica al cobrar: ' + C.soles(C.saldoVale(v)) + ' de saldo.', { icono: 'ticket' }); }, 30);
    },
    'vale-menu': function (el) {
      var v = C.vale(el.dataset.id);
      if (esCert(v)) { menuCert(el, v); return; }
      C.menu(el, [
        { t: 'Imprimir', icono: 'printer', fn: function () { C.acciones['vale-imprimir'](el); } },
        '-',
        { t: 'Anular el vale', icono: 'ban', fn: function () {
          autorizarSiHace({ accion: 'anular el vale ' + v.codigo, regla: 'vale-a-mano', alOk: function (aut) {
            var h = v.historial.length;
            v.situacion = 'anulado';
            v.historial.push({ fecha: C.ahora(), texto: 'Anuló el vale con ' + C.soles(C.saldoVale(v)) + ' de saldo' + (aut ? '. Autorizó ' + C.persona(aut).nombre : ''), quien: C.E.sesion.persona });
            C.guardar(); C.resolver();
            C.aviso('Anuló el vale ' + v.codigo + '.', { icono: 'ban', boton: 'Deshacer', fn: function () { v.situacion = 'vigente'; v.historial.length = h; C.guardar(); C.resolver(); } });
          } });
        } }
      ], 'der');
    }
  });

  /* ======================== Etiquetas con código de barras (ola 3) ========================
     Se eligen las prendas por talla y color, cuántas etiquetas de cada una y el tamaño.
     Cada etiqueta lleva el código de barras que lee la caja. Imprimir es de mentira. */
  var EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  var EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  var EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
  var PARIDAD = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  // Las barras de un código de 13 números (EAN-13): 95 módulos, las guardas más largas
  C.barrasSVG = function (codigo) {
    var d = String(codigo), bits = '101', par = PARIDAD[+d[0]], i;
    for (i = 1; i <= 6; i++) bits += (par[i - 1] === 'L' ? EAN_L : EAN_G)[+d[i]];
    bits += '01010';
    for (i = 7; i <= 12; i++) bits += EAN_R[+d[i]];
    bits += '101';
    var rects = '';
    for (var k = 0; k < bits.length; k++) {
      if (bits[k] !== '1') continue;
      var guarda = k < 3 || (k >= 45 && k < 50) || k >= 92;
      rects += '<rect x="' + k + '" y="0" width="1" height="' + (guarda ? 30 : 26) + '"/>';
    }
    return '<svg class="barras" viewBox="0 0 95 30" preserveAspectRatio="none" aria-hidden="true">' + rects + '</svg>';
  };
  function et() { var t = T(); return t.etiquetas; }
  function nEtiquetas() { return et().items.reduce(function (a, it) { return a + Object.keys(it.cant).reduce(function (b, k) { return b + (+it.cant[k] || 0); }, 0); }, 0); }
  function itemDe(pid) {
    var x = et().items.find(function (it) { return it.p === pid; });
    if (!x) { x = { p: pid, cant: {} }; et().items.unshift(x); }
    return x;
  }
  // Desde otra pantalla: las etiquetas de un producto o de lo que llegó en una compra
  C.etiquetasDe = function (o) {
    var E = et();
    if (o.compra) {
      var c = C.compra(o.compra);
      c.lineas.forEach(function (l) { var it = itemDe(l.p); Object.keys(l.cant).forEach(function (k) { it.cant[k] = (+l.cant[k] || 0); }); });
      E.desde = c.id;
    }
    if (o.producto) {
      var it = itemDe(o.producto), p = C.producto(o.producto), sede = C.E.sesion.sede;
      if (o.conStock && !Object.keys(it.cant).length) C.variantes(p).forEach(function (v) { var n = Math.max(0, C.stockVar(p, v.clave, sede)); if (n) it.cant[v.clave] = n; });
    }
    C.guardar(); C.ir('etiquetas');
  };
  C.ruta('etiquetas', function () {
    var E = et(), n = nEtiquetas(), tam = D.tamanosEtiqueta.find(function (x) { return x.id === E.tam; }) || D.tamanosEtiqueta[0];
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Etiquetas', bajada: 'Elija las prendas por talla y color, cuántas etiquetas de cada una y el tamaño. Cada etiqueta lleva el código de barras que lee la caja.',
        acciones: '<button class="btn btn-2" data-accion="et-compra" aria-haspopup="menu">' + C.ic('truck') + 'Desde una compra</button>' +
          '<button class="btn btn-principal" data-accion="et-imprimir"' + (n ? '' : ' disabled') + '>' + C.ic('printer') + 'Imprimir ' + C.cuenta(n, 'etiqueta', 'etiquetas') + '</button>' }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-label="Agregar prendas"><div class="et-busca">' +
          '<div class="campo"><label for="et-q">Agregar un producto</label><div class="control-ico">' + C.ic('scan') +
            '<input class="control" id="et-q" autocomplete="off" data-entrada="et-q" placeholder="Busque o escanee una etiqueta vieja"></div></div>' +
          '<button class="btn btn-2" data-accion="et-camara">' + C.ic('camera') + 'Escanear con la cámara</button></div>' +
          '<div id="et-sug" class="sugerencias pdv-clientes" role="listbox" aria-label="Productos"></div></section>' +
        (E.items.length ? E.items.map(function (it, i) {
          var p = C.producto(it.p), sub = Object.keys(it.cant).reduce(function (a, k) { return a + (+it.cant[k] || 0); }, 0);
          return '<section class="tarjeta bloque et-item"><div class="bloque__enc"><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span><span class="mono">' + e(p.codigo) + '</span>, ' + C.soles(p.precio) + '</span></span></div>' +
              '<span class="et-item__fin"><span class="suave chico" id="et-sub-' + i + '">' + C.cuenta(sub, 'etiqueta', 'etiquetas') + '</span>' +
              '<button class="btn-ico" data-accion="et-quitar" data-i="' + i + '" aria-label="Quitar ' + e(p.nombre) + '">' + C.ic('x') + '</button></span></div>' +
            C.matriz({ p: p, valor: function (k) { return +it.cant[k] || 0; }, entrada: 'et-cant', attrs: 'data-i="' + i + '"' }) +
            '<div class="chips"><button class="enlace chico" data-accion="et-stock" data-i="' + i + '">' + C.ic('layers', 'ic-16') + 'Una por prenda en stock de ' + e(C.sede(C.E.sesion.sede).nombre) + '</button>' +
              '<button class="enlace chico" data-accion="et-cero" data-i="' + i + '">' + C.ic('x', 'ic-16') + 'Poner todo en cero</button></div></section>';
        }).join('') : '<div class="tabla-caja">' + C.vacio({ icono: 'barcode', titulo: 'Elija qué etiquetas imprimir', texto: 'Busque un producto, escanee una etiqueta vieja o cargue lo que llegó en una compra.',
          boton: '<button class="btn btn-2" data-accion="et-compra" aria-haspopup="menu">' + C.ic('truck') + 'Desde una compra</button>' }) + '</div>') +
      '</div><aside class="pegado">' +
        '<section class="tarjeta bloque"><h2>Cómo se imprimen</h2>' +
          '<div class="campo"><span class="campo__rotulo" id="et-tam-rot">Tamaño</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="et-tam-rot">' + D.tamanosEtiqueta.map(function (x) {
            return '<button class="opcion" role="radio" aria-checked="' + (x.id === tam.id) + '" data-accion="et-tam" data-valor="' + x.id + '"><span><b class="peso">' + e(x.t) + '</b> <span class="suave chico">' + e(x.d) + '</span></span></button>';
          }).join('') + '</div></div>' +
          '<div class="campo"><span class="campo__rotulo">Qué lleva, además del nombre</span>' +
            [['precio', 'El precio'], ['variante', 'La talla y el color'], ['codigo', 'El código de barras']].map(function (x) {
              return '<div class="casilla-fila">' + C.casilla('id="et-' + x[0] + '" data-cambio="et-lleva" data-valor="' + x[0] + '"' + (E.lleva[x[0]] ? ' checked' : ''), x[1]) + '<label for="et-' + x[0] + '">' + e(x[1]) + '</label></div>';
            }).join('') + '</div>' +
          '<div class="campo"><span class="campo__rotulo">Vista previa</span><div class="et-previa">' + etiquetaHTML(tam) + '</div></div>' +
          // Un solo botón ámbar por pantalla (EX-10): el del encabezado. Este es el mismo, en secundario, junto a la vista previa.
          '<button class="btn btn-2 btn-ancho" data-accion="et-imprimir"' + (n ? '' : ' disabled') + '>' + C.ic('printer') + 'Imprimir ' + C.cuenta(n, 'etiqueta', 'etiquetas') + '</button>' +
        '</section></aside></div></div>';
    C.pantalla({ titulo: 'Etiquetas', activo: 'etiquetas', html: html });
  });
  // La etiqueta de muestra: la primera prenda elegida, o el producto más vendido
  function etiquetaHTML(tam) {
    var E = et(), it = E.items[0], p = it ? C.producto(it.p) : C.E.productos[0];
    var clave = it ? (Object.keys(it.cant).find(function (k) { return +it.cant[k] > 0; }) || C.variantes(p)[0].clave) : C.variantes(p)[0].clave;
    var cod = C.barras(p, clave);
    return '<div class="etq" style="--etq-ancho:' + tam.ancho + ';--etq-alto:' + tam.alto + '" aria-label="Etiqueta de ' + e(p.nombre) + '">' +
      '<b class="etq__nombre">' + e(p.nombre) + '</b>' +
      (E.lleva.variante && clave ? '<span class="etq__var">' + e(C.etiquetaVariante(p, clave)) + '</span>' : '') +
      (E.lleva.precio ? '<b class="etq__precio">' + C.soles(C.precioVar(p, clave)) + '</b>' : '') +
      (E.lleva.codigo ? '<span class="etq__barras">' + C.barrasSVG(cod) + '<span class="mono">' + e(cod) + '</span></span>' : '') +
    '</div>';
  }
  function pintarSugerenciasEt(q) {
    var caja = document.getElementById('et-sug');
    if (!caja) return;
    var lista = q ? C.E.productos.filter(function (p) { return p.activo && C.coincide(p.nombre + ' ' + p.codigo + ' ' + C.categoria(p.cat).nombre, q); }).slice(0, 6) : [];
    caja.innerHTML = lista.map(function (p) {
      return '<button class="sugerencia" data-accion="et-agregar" data-id="' + e(p.id) + '">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + '</span></span></button>';
    }).join('') + (q && !lista.length ? '<p class="suave chico" style="padding:8px">No encontramos «' + e(q) + '».</p>' : '');
  }
  function porCodigoEt(q) {
    // Propuesta: también por los otros códigos de fábrica; la etiqueta de un producto que se unió a otro lleva al que quedó (productos.js)
    if (C.varianteDeBarras) { var h = C.varianteDeBarras(q); return h ? { p: h.p, clave: h.clave } : null; }
    for (var k = 0; k < C.E.productos.length; k++) {
      var p = C.E.productos[k], v = C.variantes(p).find(function (x) { return C.barras(p, x.clave) === q || (p.barrasFabrica || {})[x.clave] === q; });
      if (v) return { p: p, clave: v.clave };
    }
    return null;
  }
  function sumarUna(p, clave, como) {
    var it = itemDe(p.id); it.cant[clave] = (+it.cant[clave] || 0) + 1;
    C.guardar(); C.resolver();
    var q = document.getElementById('et-q'); if (q) q.focus();
    C.aviso(como + ' ' + p.nombre + (clave ? ', ' + C.etiquetaVariante(p, clave) : '') + '. Sumamos una etiqueta.', { icono: 'barcode', ms: 2600 });
  }
  Object.assign(C.acciones, {
    'et-q': function (el) {
      var q = el.value.trim();
      if (/^\d+$/.test(q) && (D.largosBarras || [13]).indexOf(q.length) >= 0) { var h = porCodigoEt(q); if (h) { sumarUna(h.p, h.clave, 'Leímos'); return; } }
      pintarSugerenciasEt(q);
    },
    'et-agregar': function (el) { itemDe(el.dataset.id); C.guardar(); C.resolver(); var x = document.querySelector('.et-item .celda-input'); if (x) x.focus(); },
    'et-camara': function () {
      var ps = C.E.productos.filter(function (p) { return p.activo; }), p = ps[Math.floor(Math.random() * ps.length)], vs = C.variantes(p), v = vs[Math.floor(Math.random() * vs.length)];
      sumarUna(p, v.clave, 'La cámara leyó');
    },
    'et-cant': function (el) {
      var it = et().items[+el.dataset.i], n = C.leerCelda(el);
      if (n) it.cant[el.dataset.clave] = n; else delete it.cant[el.dataset.clave];
      C.sumarMatriz(el.closest('table'));
      var sub = Object.keys(it.cant).reduce(function (a, k) { return a + (+it.cant[k] || 0); }, 0), tot = nEtiquetas();
      document.getElementById('et-sub-' + el.dataset.i).textContent = C.cuenta(sub, 'etiqueta', 'etiquetas');
      document.querySelectorAll('[data-accion="et-imprimir"]').forEach(function (b) { b.disabled = !tot; b.innerHTML = C.ic('printer') + 'Imprimir ' + C.cuenta(tot, 'etiqueta', 'etiquetas'); });
      var tam = D.tamanosEtiqueta.find(function (x) { return x.id === et().tam; }) || D.tamanosEtiqueta[0];
      document.querySelector('.et-previa').innerHTML = etiquetaHTML(tam);
      C.guardar();
    },
    'et-quitar': function (el) {
      var E = et(), i = +el.dataset.i, it = E.items.splice(i, 1)[0];
      C.guardar(); C.resolver();
      C.aviso('Quitó ' + C.producto(it.p).nombre + ' de la lista.', { icono: 'x', boton: 'Deshacer', fn: function () { E.items.splice(i, 0, it); C.guardar(); C.resolver(); } });
    },
    'et-stock': function (el) {
      var it = et().items[+el.dataset.i], p = C.producto(it.p), sede = C.E.sesion.sede, antes = it.cant;
      it.cant = {};
      C.variantes(p).forEach(function (v) { var n = Math.max(0, C.stockVar(p, v.clave, sede)); if (n) it.cant[v.clave] = n; });
      C.guardar(); C.resolver();
      C.aviso('Puso una etiqueta por prenda en stock de ' + p.nombre + '.', { icono: 'layers', boton: 'Deshacer', fn: function () { it.cant = antes; C.guardar(); C.resolver(); } });
    },
    'et-cero': function (el) {
      var it = et().items[+el.dataset.i], antes = it.cant;
      it.cant = {}; C.guardar(); C.resolver();
      C.aviso('Puso en cero las etiquetas de ' + C.producto(it.p).nombre + '.', { icono: 'x', boton: 'Deshacer', fn: function () { it.cant = antes; C.guardar(); C.resolver(); } });
    },
    'et-tam': function (el) { et().tam = el.dataset.valor; C.guardar(); C.resolver(); },
    'et-lleva': function (el) { et().lleva[el.dataset.valor] = el.checked; C.guardar(); C.resolver(); },
    'et-compra': function (el) {
      var compras = C.E.compras.filter(function (c) { return !c.anulada; }).slice(0, 6);
      C.menu(el, [{ titulo: 'Las etiquetas de lo que llegó' }].concat(compras.map(function (c) {
        return { t: C.proveedor(c.prov).nombre + ', ' + C.fecha(c.fecha) + ', ' + C.prendas(C.prendasCompra(c)), icono: c.ingreso === 'pendiente' ? 'clock' : 'truck', fn: function () {
          C.etiquetasDe({ compra: c.id });
          C.aviso('Cargamos ' + C.cuenta(C.prendasCompra(c), 'etiqueta', 'etiquetas') + ': una por cada prenda de la compra.', { icono: 'truck' });
        } };
      })), 'der');
    },
    'et-imprimir': function () {
      var E = et(), n = nEtiquetas(), tam = D.tamanosEtiqueta.find(function (x) { return x.id === E.tam; }) || D.tamanosEtiqueta[0];
      if (!n) return;
      E.ultima = { fecha: C.ahora(), n: n, quien: C.E.sesion.persona };
      C.guardar();
      C.aviso('Se mandaron ' + C.cuenta(n, 'etiqueta', 'etiquetas') + ' de ' + tam.d.split(',')[0] + ' a la impresora de etiquetas.', { icono: 'printer', boton: 'Vaciar la lista', ms: 9000, fn: function () {
        var antes = E.items; E.items = []; C.guardar(); C.resolver();
        C.aviso('Vació la lista de etiquetas.', { icono: 'x', boton: 'Deshacer', fn: function () { E.items = antes; C.guardar(); C.resolver(); } });
      } });
    }
  });

  /* ======================== Promociones y precio por mayor (ola 3) ========================
     La lista de promociones, con su estado y lo que se vendió con cada una, y los productos
     con precio por mayor. Crear una promoción: «promocion-nueva». La caja aplica las dos
     solas (C.preciosCaja). Crear, pausar o terminar pide el permiso «productos». */
  var vistaP = { filtro: 'vigentes' }, nuevaP = null;
  var FILTROS_PROMO = [['vigentes', 'Vigentes'], ['programadas', 'Por empezar'], ['pausadas', 'En pausa'], ['terminadas', 'Terminadas'], ['todas', 'Todas']];
  function enFiltroPromo(pr, f) {
    if (pr.situacion === 'eliminada') return false;
    var k = estadoPromo(pr).clave;
    return f === 'todas' || (f === 'vigentes' && k === 'vigente') || (f === 'programadas' && k === 'programada') || (f === 'pausadas' && k === 'pausada') || (f === 'terminadas' && k === 'terminada');
  }
  function textoEn(en) { var x = en.split(':'); return x[0] === 'cat' ? primero(C.categoria(x[1]).nombre) : C.producto(x[1]).nombre; }
  // Propuesta: un pack puede ir en varios productos que el dueño elige: «Polo básico y Short», o «A, B y 3 más»
  function textoEnPromo(pr) {
    if (pr.en !== 'lista') return textoEn(pr.en);
    var ns = (pr.productos || []).map(function (id) { var p = C.producto(id); return p ? p.nombre : ''; }).filter(Boolean);
    return ns.length > 2 ? ns.slice(0, 2).join(', ') + ' y ' + (ns.length - 2) + ' más' : ns.join(' y ') || 'los productos que elija';
  }
  function textoPromo(pr) {
    if (pr.tipo === 'porcentaje') return C.pct(pr.pct) + ' en ' + textoEnPromo(pr);
    if (pr.tipo === 'lleva-paga') return 'Lleva ' + pr.lleva + ' y paga ' + pr.paga + ', en ' + textoEnPromo(pr);
    if (pr.tipo === D.tipoPack.id) return pr.cant + ' prendas por ' + C.soles(pr.precio) + ', en ' + textoEnPromo(pr);
    return textoEnPromo(pr) + ' a ' + C.soles(pr.precio);
  }
  function textoSedes(s) { return s === 'todas' ? 'Todas las sedes' : s.map(function (id) { return C.sede(id).nombre; }).join(' y '); }
  // Lo que se vendió con una promoción: prendas y cuánto se descontó
  function usoPromo(pr) {
    var r = { ventas: 0, prendas: 0, desc: 0 };
    C.E.ventas.forEach(function (v) {
      if (v.anulada) return;
      var usa = false;
      v.lineas.forEach(function (l) {
        if (!l.promo || l.promo.id !== pr.id) return;
        usa = true; r.prendas += l.cant;
        r.desc += l.promo.desc != null ? l.promo.desc : (l.promo.antes ? (l.promo.antes - l.precio) * l.cant : 0);
      });
      if (usa) r.ventas++;
    });
    r.desc = r2(r.desc);
    return r;
  }
  C.ruta('promociones', function () {
    var puede = C.yoPuedo('promociones'), mayor = C.E.productos.filter(function (p) { return p.activo && p.mayor && p.mayor.estado !== 'inactivo'; });
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Promociones', bajada: 'La caja las aplica sola. Si una prenda entra en dos, lleva la que más le conviene al cliente.' + PROPUESTA,
        acciones: puede ? '<a class="btn btn-principal" href="#promocion-nueva">' + C.ic('plus') + 'Crear promoción</a>' : '' }) +
      pestanasPromos('promociones') +
      '<div class="chips chips-desliza" id="pr-chips" role="group" aria-label="Qué promociones ver"></div>' +
      '<div id="pr-res"></div>' +
      '<section class="bloque" aria-labelledby="t-mayor"><div class="bloque__enc"><h2 id="t-mayor">Precio por mayor</h2><span class="suave chico">Se pone en la ficha de cada producto, en Precios</span></div>' +
        mayorHTML(mayor) + '</section></div>';
    C.pantalla({ titulo: 'Promociones', activo: 'promociones', html: html });
    pintarPromos();
  });
  function pintarPromos() {
    var t = T(), puede = C.yoPuedo('promociones');
    var todas = t.promos.filter(function (pr) { return pr.situacion !== 'eliminada'; }).sort(function (a, b) { return b.desde - a.desde; });
    document.getElementById('pr-chips').innerHTML = FILTROS_PROMO.map(function (f) {
      var n = todas.filter(function (pr) { return enFiltroPromo(pr, f[0]); }).length;
      return chip('pr-filtro', f[0], f[1], vistaP.filtro === f[0], f[0] === 'todas' ? null : n);
    }).join('');
    var lista = todas.filter(function (pr) { return enFiltroPromo(pr, vistaP.filtro); }), res = document.getElementById('pr-res');
    if (!lista.length) {
      res.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: 'tag',
        titulo: { vigentes: 'No hay promociones vigentes', programadas: 'Ninguna promoción está por empezar', pausadas: 'Ninguna promoción está en pausa', terminadas: 'Todavía no terminó ninguna', todas: 'Todavía no hay promociones' }[vistaP.filtro],
        texto: 'Una promoción lleva su descuento, sus fechas y sus sedes. La caja la aplica sola.',
        boton: puede ? '<a class="btn btn-2" href="#promocion-nueva">' + C.ic('plus') + 'Crear promoción</a>' : '' }) + '</div>';
      return;
    }
    res.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Promoción</th><th>Dónde</th><th>Fechas</th><th class="der">Se vendió</th><th>Estado</th>' +
      (puede ? '<th><span class="oculto">Acciones</span></th>' : '') + '</tr></thead><tbody>' +
      lista.map(function (pr) {
        var u = usoPromo(pr);
        return '<tr><td style="min-width:180px"><div class="doble"><span style="color:var(--tinta);font-weight:500">' + e(pr.nombre) + '</span><span>' + e(textoPromo(pr)) + '</span></div></td>' +
          '<td>' + e(textoSedes(pr.sedes)) + '</td>' +
          '<td style="min-width:150px">' + rangoFechas(pr.desde, pr.hasta) + '</td>' +
          '<td class="der"><div class="doble"><span class="num" style="color:var(--tinta)">' + C.prendas(u.prendas) + '</span><span class="num">' + (u.desc ? 'Descontó ' + C.soles(u.desc) : '') + '</span></div></td>' +
          '<td class="celda-estado">' + C.estadoHTML(estadoPromo(pr)) + '</td>' +
          (puede ? '<td class="der"><button class="btn-ico btn-mas" data-accion="pr-menu" data-id="' + e(pr.id) + '" aria-haspopup="menu" aria-label="Más acciones de ' + e(pr.nombre) + '">' + C.ic('ellipsis') + '</button></td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (pr) {
        var u = usoPromo(pr), tag = puede ? 'button' : 'div';
        return '<' + tag + ' class="fila-movil"' + (puede ? ' data-accion="pr-menu" data-id="' + e(pr.id) + '" aria-haspopup="menu"' : '') + '><b class="fila-movil__titulo">' + e(pr.nombre) + '</b><b class="fila-movil__monto num">' + C.prendas(u.prendas) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoPromo(pr)) + '</span><span class="fila-movil__meta suave chico">' + e(textoPromo(pr)) + ', ' + e(primero(textoSedes(pr.sedes))) + '</span></' + tag + '>';
      }).join('') + '</div></div>';
  }
  // «1 al 8 de diciembre» si es el mismo mes; si no, «29 de noviembre al 14 de diciembre»
  function rangoFechas(d, h) {
    var a = new Date(d), b = new Date(h);
    var mismo = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
    return (mismo ? String(a.getDate()) : C.diaMes(d)) + ' al ' + C.diaMes(h);
  }
  function mayorHTML(lista) {
    if (!lista.length) return '<div class="tabla-caja">' + C.vacio({ icono: 'layers', titulo: 'Ningún producto tiene precio por mayor', texto: 'Póngalo en la ficha del producto, en Precios: desde cuántas prendas del mismo modelo y a cuánto cada una.' }) + '</div>';
    return '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Producto</th><th class="der">Precio normal</th><th class="der">Desde</th><th class="der">Por mayor</th></tr></thead><tbody>' +
      lista.map(function (p) {
        return '<tr class="clic" data-accion="pr-mayor" data-id="' + e(p.id) + '"><td><a class="prod" href="#producto-' + e(p.id) + '" style="text-decoration:none">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span class="mono">' + e(p.codigo) + '</span></span></a></td>' +
          '<td class="der num">' + C.soles(p.precio) + '</td><td class="der num">' + C.prendas(p.mayor.desde) + '</td><td class="der num peso">' + C.soles(p.mayor.precio) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (p) {
        return '<a class="fila-movil" href="#producto-' + e(p.id) + '"><b class="fila-movil__titulo">' + e(p.nombre) + '</b><b class="fila-movil__monto num">' + C.soles(p.mayor.precio) + '</b>' +
          '<span class="fila-movil__meta suave chico">Desde ' + C.prendas(p.mayor.desde) + ' del mismo modelo. Normal, ' + C.soles(p.precio) + '</span></a>';
      }).join('') + '</div></div>';
  }
  function cambiarPromo(pr, cambio, texto, aviso) {
    var antes = C.copia(pr);
    cambio(pr);
    pr.historial.push({ fecha: C.ahora(), texto: texto, quien: C.E.sesion.persona });
    C.guardar(); C.resolver();
    C.aviso(aviso, { icono: 'tag', boton: 'Deshacer', fn: function () { Object.keys(pr).forEach(function (k) { delete pr[k]; }); Object.assign(pr, antes); C.guardar(); C.resolver(); } });
  }
  Object.assign(C.acciones, {
    'pr-filtro': function (el) { vistaP.filtro = el.dataset.valor; pintarPromos(); },
    'pr-mayor': function (el, ev) { if (ev && ev.target.closest('a')) return; C.fichaProducto ? C.fichaProducto(el.dataset.id, 'precios') : C.ir('producto-' + el.dataset.id); },
    'pr-menu': function (el) {
      var pr = T().promos.find(function (x) { return x.id === el.dataset.id; }), k = estadoPromo(pr).clave, items = [];
      if (k === 'vigente' || k === 'programada') {
        items.push({ t: 'Poner en pausa', icono: 'pause', fn: function () { cambiarPromo(pr, function (x) { x.situacion = 'pausada'; }, 'La puso en pausa', 'Puso en pausa «' + pr.nombre + '». La caja deja de aplicarla.'); } });
        items.push({ t: 'Terminarla ahora', icono: 'circle-check', fn: function () { cambiarPromo(pr, function (x) { x.situacion = 'terminada'; x.terminada = C.ahora(); x.hasta = Math.min(x.hasta, C.ahora()); }, 'La terminó antes de su fecha', 'Terminó «' + pr.nombre + '».'); } });
      }
      if (k === 'pausada') items.push({ t: 'Seguir con la promoción', icono: 'play', fn: function () { cambiarPromo(pr, function (x) { x.situacion = 'activa'; }, 'La sacó de la pausa', '«' + pr.nombre + '» vuelve a la caja.'); } });
      // Una promoción de un tipo que el plan no trae (un pack, sin la función de los packs) sigue en la lista,
      // pero no se copia: la copia sería una promoción que su plan no crea
      if (conTipo(tipoDe(pr.tipo))) items.push({ t: 'Hacer una copia', icono: 'copy', fn: function () {
        nuevaP = { nombre: pr.nombre, tipo: pr.tipo, en: pr.en, pct: pr.pct ? String(r2(pr.pct * 100)) : '', lleva: pr.lleva || 3, paga: pr.paga || 2, precio: pr.precio ? String(pr.precio) : '',
          cant: pr.cant || D.packPrendas.sugerido, productos: (pr.productos || []).slice(),
          desde: aISO(C.HOY), hasta: aISO(C.HOY + Math.max(1, Math.round((pr.hasta - pr.desde) / DIA) - 1) * DIA), sedes: pr.sedes === 'todas' ? D.sedes.map(function (s) { return s.id; }) : pr.sedes.slice() };
        C.ir('promocion-nueva');
      } });
      if (k === 'terminada') items.push('-', { t: 'Quitar de la lista', icono: 'x', fn: function () { cambiarPromo(pr, function (x) { x.situacion = 'eliminada'; }, 'La quitó de la lista', 'Quitó «' + pr.nombre + '» de la lista.'); } });
      C.menu(el, items, 'der');
    }
  });

  /* ---------- Crear una promoción ---------- */
  // Los tipos que trae el plan. Un tipo con «funcion» (el pack) sale solo si el plan trae esa función:
  // se pregunta por la función, nunca por el nombre del plan
  function tipoDe(id) { return D.tiposPromocion.find(function (x) { return x.id === id; }); }
  function conTipo(x) { return !!x && (!x.funcion || C.tieneFuncion(x.funcion)); }
  function borradorPromo() {
    if (!nuevaP) nuevaP = { nombre: '', tipo: 'porcentaje', en: '', pct: '', lleva: 3, paga: 2, precio: '', desde: aISO(C.HOY), hasta: aISO(C.HOY + 6 * DIA), sedes: D.sedes.map(function (s) { return s.id; }) };
    // Propuesta: el pack lleva cuántas prendas y, si es de varios productos, cuáles. Un borrador de antes no los trae.
    if (nuevaP.cant == null) nuevaP.cant = D.packPrendas.sugerido;
    if (!nuevaP.productos) nuevaP.productos = [];
    return nuevaP;
  }
  function leerPromo(b) {
    return { nombre: b.nombre.trim(), tipo: b.tipo, en: b.en, pct: r2(C.leerMonto(b.pct)) / 100, lleva: parseInt(b.lleva, 10), paga: parseInt(b.paga, 10), precio: r2(C.leerMonto(b.precio)),
      cant: parseInt(b.cant, 10), productos: (b.productos || []).slice(),
      desde: b.desde ? deISO(b.desde) : NaN, hasta: b.hasta ? deISO(b.hasta) + DIA - 60000 : NaN, sedes: b.sedes.length === D.sedes.length ? 'todas' : b.sedes.slice() };
  }
  function productosDe(en, productos) {
    if (!en) return [];
    if (en === 'lista') return (productos || []).map(function (id) { return C.producto(id); }).filter(Boolean);
    var x = en.split(':');
    return x[0] === 'cat' ? C.E.productos.filter(function (p) { return p.activo && p.cat === x[1]; }) : [C.producto(x[1])];
  }
  C.ruta('promocion-nueva', function () {
    if (!C.yoPuedo('promociones')) {
      C.pantalla({ titulo: 'Crear promoción', activo: 'promociones', html: '<div class="pagina">' + C.encabezado({ volver: ['promociones', 'Promociones'], titulo: 'Crear promoción' }) +
        '<div class="tabla-caja">' + C.vacio({ icono: 'lock', titulo: 'Crear promociones pide permiso para cambiar precios', texto: 'Puede ver las promociones vigentes. Para crear una, pídale el permiso a quien administra el negocio.' }) + '</div></div>' });
      return;
    }
    // Un tipo que el plan no trae ni sale. El borrador lleva siempre uno que se puede elegir: el de una copia o
    // el de antes de cambiar de plan vuelve al primero. Siempre hay uno, porque los tipos sin «funcion» vienen
    // con las promociones, y sin ellas esta pantalla no abre
    var b = borradorPromo(), tipos = D.tiposPromocion.filter(conTipo);
    if (!conTipo(tipoDe(b.tipo))) { b.tipo = tipos[0].id; if (b.en === 'lista') b.en = ''; }
    var html = '<div class="pagina">' + C.encabezado({ volver: ['promociones', 'Promociones'], titulo: 'Crear promoción' }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="t-pn1"><h2 id="t-pn1">Qué promoción es</h2>' +
          campo('prn-nombre', 'Nombre', '<input class="control" id="prn-nombre" data-entrada="prn-campo" data-campo="nombre" value="' + e(b.nombre) + '" placeholder="Por ejemplo, Verano en sandalias" autocomplete="off"' + (b.nombre ? '' : ' data-foco') + '>', 'Así la ve su equipo en la caja.') +
          '<div class="campo"><span class="campo__rotulo" id="r-prn-tipo">Tipo</span><div class="opciones" role="radiogroup" aria-labelledby="r-prn-tipo" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">' + tipos.map(function (x) {
            return '<button class="opcion opcion-alta" role="radio" aria-checked="' + (b.tipo === x.id) + '" data-accion="prn-tipo" data-valor="' + x.id + '">' + C.ic(x.icono) + '<span><b class="peso">' + e(x.t) + '</b><br><span class="suave chico">' + e(x.d) + '</span></span></button>';
          }).join('') + '</div></div>' +
          '<div id="prn-campos" class="bloque"></div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-pn2"><h2 id="t-pn2">Cuándo y dónde</h2>' +
          '<div class="fila-campos">' +
            campo('prn-desde', 'Desde', '<input class="control" type="date" id="prn-desde" data-cambio="prn-campo" data-campo="desde" value="' + e(b.desde) + '" min="' + aISO(C.HOY) + '">') +
            campo('prn-hasta', 'Hasta', '<input class="control" type="date" id="prn-hasta" data-cambio="prn-campo" data-campo="hasta" value="' + e(b.hasta) + '" min="' + aISO(C.HOY) + '">') + '</div>' +
          '<div class="campo"><span class="campo__rotulo" id="r-prn-sedes">En qué sedes</span><div class="chips" role="group" aria-labelledby="r-prn-sedes">' + D.sedes.map(function (s) {
            return chip('prn-sede', s.id, s.nombre, b.sedes.indexOf(s.id) >= 0);
          }).join('') + '</div><div class="campo__msg" id="prn-sedes-msg" aria-live="polite"></div></div>' +
        '</section>' +
      '</div><aside class="pegado">' +
        '<section class="tarjeta bloque" aria-labelledby="t-pn3"><h2 id="t-pn3">Así se ve en la caja</h2><div id="prn-previa" class="bloque"></div></section>' +
        '<button class="btn btn-principal btn-ancho" data-accion="prn-guardar">' + C.ic('check') + 'Crear promoción</button>' +
      '</aside></div></div>';
    C.pantalla({ titulo: 'Crear promoción', activo: 'promociones', html: html });
    pintarCamposPromo(); pintarPreviaPromo();
  });
  function opcionesEn(sel, soloProductos, conLista) {
    var ps = C.E.productos.filter(function (p) { return p.activo; });
    return '<option value="">' + (soloProductos ? 'Elija el producto' : 'Elija una categoría o un producto') + '</option>' +
      (conLista ? opt('lista', 'Varios productos, que usted elige', sel) : '') +
      (soloProductos ? '' : '<optgroup label="Categorías">' + D.categorias.map(function (c) { return opt('cat:' + c.id, c.nombre, sel); }).join('') + '</optgroup>') +
      '<optgroup label="Productos">' + ps.map(function (p) { return opt('p:' + p.id, p.nombre, sel); }).join('') + '</optgroup>';
  }
  function pintarCamposPromo() {
    var b = borradorPromo(), cont = document.getElementById('prn-campos');
    if (!cont) return;
    var h;
    if (b.tipo === 'precio-especial') {
      if (b.en.indexOf('p:') !== 0) b.en = '';
      var p = b.en ? C.producto(b.en.slice(2)) : null;
      h = campo('prn-en', 'Producto', '<select class="control" id="prn-en" data-cambio="prn-campo" data-campo="en">' + opcionesEn(b.en, true) + '</select>') +
        campo('prn-precio', 'Precio especial', '<span class="control-pct"><span>S/</span><input class="control mono" id="prn-precio" inputmode="decimal" data-entrada="prn-campo" data-campo="precio" value="' + e(b.precio) + '" placeholder="0.00"></span>',
          p ? 'Su precio normal es ' + C.soles(p.precio) + '.' : '');
    } else if (b.tipo === D.tipoPack.id) {
      // Propuesta: el pack mezcla modelos, tallas y colores de una categoría, de un producto o de los productos que elija
      h = campo('prn-en', 'En qué', '<select class="control" id="prn-en" data-cambio="prn-campo" data-campo="en">' + opcionesEn(b.en, false, true) + '</select>', 'Puede mezclar modelos, tallas y colores.');
      if (b.en === 'lista') h += '<div class="campo"><span class="campo__rotulo" id="r-prn-prods">Los productos del pack</span><div class="chips" role="group" aria-labelledby="r-prn-prods">' +
        C.E.productos.filter(function (q) { return q.activo; }).map(function (q) { return chip('prn-pack-prod', q.id, q.nombre, b.productos.indexOf(q.id) >= 0); }).join('') +
        '</div><div class="campo__msg" id="prn-prods-msg" aria-live="polite"></div></div>';
      h += '<div class="fila-campos">' + campo('prn-cant', 'Cuántas prendas', '<input class="control mono" id="prn-cant" inputmode="numeric" data-entrada="prn-campo" data-campo="cant" value="' + e(b.cant) + '">') +
        campo('prn-precio', 'Por', '<span class="control-pct"><span>S/</span><input class="control mono" id="prn-precio" inputmode="decimal" data-entrada="prn-campo" data-campo="precio" value="' + e(b.precio) + '" placeholder="0.00"></span>') + '</div>' +
        '<p class="suave chico">Entran primero las de mayor precio, que es lo que más le conviene al cliente.' + PROPUESTA + '</p>';
    } else {
      h = campo('prn-en', 'En qué', '<select class="control" id="prn-en" data-cambio="prn-campo" data-campo="en">' + opcionesEn(b.en) + '</select>', 'Una categoría entera o un solo producto, en todas sus tallas y colores.');
      if (b.tipo === 'porcentaje') h += campo('prn-pct', 'Descuento', '<span class="control-pct"><input class="control mono" id="prn-pct" inputmode="decimal" data-entrada="prn-campo" data-campo="pct" value="' + e(b.pct) + '" placeholder="20"><span>%</span></span>');
      else h += '<div class="fila-campos">' + campo('prn-lleva', 'Lleva', '<input class="control mono" id="prn-lleva" inputmode="numeric" data-entrada="prn-campo" data-campo="lleva" value="' + e(b.lleva) + '">') +
        campo('prn-paga', 'Paga', '<input class="control mono" id="prn-paga" inputmode="numeric" data-entrada="prn-campo" data-campo="paga" value="' + e(b.paga) + '">') + '</div>' +
        '<p class="suave chico">Puede mezclar tallas y colores. Lo que no paga es lo de menor precio.</p>';
    }
    cont.innerHTML = h;
  }
  // Las promociones que tocan las mismas prendas en los mismos días
  function cruces(pr) {
    var ps = productosDe(pr.en, pr.productos).map(function (p) { return p.id; });
    return T().promos.filter(function (x) {
      if (x.situacion === 'eliminada' || x.situacion === 'terminada' || x.hasta < C.ahora() || x.hasta < pr.desde || x.desde > pr.hasta) return false;
      var sedes = pr.sedes === 'todas' ? D.sedes.map(function (s) { return s.id; }) : pr.sedes;
      if (x.sedes !== 'todas' && !x.sedes.some(function (s) { return sedes.indexOf(s) >= 0; })) return false;
      return productosDe(x.en, x.productos).some(function (p) { return ps.indexOf(p.id) >= 0; });
    });
  }
  function pintarPreviaPromo() {
    var b = borradorPromo(), cont = document.getElementById('prn-previa');
    if (!cont) return;
    var ps = productosDe(b.en, b.productos);
    if (!ps.length) { cont.innerHTML = '<p class="suave">' + (b.en === 'lista' ? 'Elija los productos del pack.' : b.en ? 'Esa categoría todavía no tiene productos.' : 'Elija en qué es la promoción para ver cómo queda.') + '</p>'; return; }
    var pr = leerPromo(b), p = ps[0], base = p.precio, nombre = e(pr.nombre || 'Su promoción'), h = '', precio = null;
    var linea = function (cant, unit, total, nota) {
      return '<div class="prn-linea"><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span class="num">' + cant + ' × ' + C.soles(unit) + '</span>' +
        '<span class="estado ok" style="font-size:13px">' + C.ic('tag') + '<span>' + nota + '</span></span></span></div><b class="num peso">' + C.soles(total) + '</b></div>';
    };
    if (pr.tipo === 'lleva-paga') {
      if (pr.lleva >= 2 && pr.paga >= 1 && pr.paga < pr.lleva) h = linea(pr.lleva, base, (pr.paga) * base, nombre + ': −' + C.soles((pr.lleva - pr.paga) * base));
      else h = '<p class="suave">Escriba cuántas lleva y cuántas paga.</p>';
    } else if (pr.tipo === D.tipoPack.id) {
      // Propuesta: el pack con las prendas de mayor precio, que es donde más baja. Con las más baratas puede no convenir.
      var caro = ps.reduce(function (a, q) { return q.precio > a.precio ? q : a; }), barato = ps.reduce(function (a, q) { return q.precio < a.precio ? q : a; });
      p = caro; base = caro.precio;
      if (pr.cant >= D.packPrendas.min && pr.cant <= D.packPrendas.max && pr.precio > 0 && pr.precio < r2(base * pr.cant)) {
        h = linea(pr.cant, base, pr.precio, nombre + ': −' + C.soles(r2(base * pr.cant - pr.precio)));
        if (r2(barato.precio * pr.cant) <= pr.precio) h += '<p class="suave chico">Con ' + pr.cant + ' de ' + e(barato.nombre) + ' el pack no baja nada: la caja cobra el precio normal.</p>';
        if (C.veCosto()) {
          var costo = ps.reduce(function (a, q) { return Math.max(a, q.costo || 0); }, 0), unit = r2(pr.precio / pr.cant);
          h += unit > costo ? '<div class="ganancia">' + C.ic('trending-up') + '<span>Cada prenda del pack sale a ' + C.soles(unit) + '. Gana desde ' + C.soles(unit - costo) + ' por prenda.</span></div>'
            : '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span>Cada prenda sale a ' + C.soles(unit) + ': vende por debajo de lo que le costaron (hasta ' + C.soles(costo) + ').</span></p>';
        }
      } else h = '<p class="suave">' + (!(pr.cant >= D.packPrendas.min && pr.cant <= D.packPrendas.max) ? 'Escriba cuántas prendas lleva el pack: de ' + D.packPrendas.min + ' a ' + D.packPrendas.max + '.'
        : 'Escriba un precio menor que ' + C.soles(r2(base * pr.cant)) + ', lo que cuestan ' + pr.cant + ' de ' + e(caro.nombre) + '.') + '</p>';
    } else {
      precio = pr.tipo === 'porcentaje' ? r2(base * (1 - pr.pct)) : pr.precio;
      if (precio > 0 && precio < base) h = linea(1, precio, precio, nombre + ', antes ' + C.soles(base));
      else { h = '<p class="suave">' + (pr.tipo === 'porcentaje' ? 'Escriba el descuento.' : 'Escriba un precio menor que el normal.') + '</p>'; precio = null; }
    }
    if (precio != null && C.veCosto()) {
      var gana = r2(precio - p.costo);
      h += gana > 0 ? '<div class="ganancia">' + C.ic('trending-up') + '<span>Gana ' + C.soles(gana) + ' por prenda. Sin la promoción, ' + C.soles(base - p.costo) + '.</span></div>'
        : '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span>Con ese precio vende por debajo de lo que le costó (' + C.soles(p.costo) + ').</span></p>';
    }
    var stock = ps.reduce(function (a, q) { return a + C.disponibleTotal(q); }, 0);
    h += '<p class="suave chico">Hoy tiene ' + C.prendas(stock) + ' que entran en la promoción' + (ps.length > 1 ? ', de ' + C.cuenta(ps.length, 'producto', 'productos') : '') + '.</p>';
    var cr = isNaN(pr.desde) || isNaN(pr.hasta) ? [] : cruces(pr);
    if (cr.length) h += '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Se cruza con «' + e(cr[0].nombre) + '»' + (cr.length > 1 ? ' y ' + C.cuenta(cr.length - 1, 'promoción más', 'promociones más') : '') + '. A cada prenda la caja le aplica la de mejor precio para el cliente.</span></p>';
    cont.innerHTML = h;
  }
  Object.assign(C.acciones, {
    'prn-campo': function (el) {
      var b = borradorPromo();
      b[el.dataset.campo] = el.value;
      errorEn(document, el.id, '');
      if (el.dataset.campo === 'en' && (b.tipo === 'precio-especial' || b.tipo === D.tipoPack.id)) { pintarCamposPromo(); }
      pintarPreviaPromo();
    },
    'prn-tipo': function (el) {
      var b = borradorPromo();
      b.tipo = el.dataset.valor;
      // «Varios productos» es solo del pack
      if (b.tipo !== D.tipoPack.id && b.en === 'lista') b.en = '';
      el.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]').forEach(function (x) { x.setAttribute('aria-checked', String(x === el)); });
      pintarCamposPromo(); pintarPreviaPromo();
    },
    'prn-sede': function (el) {
      var b = borradorPromo(), id = el.dataset.valor, i = b.sedes.indexOf(id);
      if (i >= 0) b.sedes.splice(i, 1); else b.sedes.push(id);
      el.setAttribute('aria-pressed', String(i < 0));
      document.getElementById('prn-sedes-msg').innerHTML = '';
      pintarPreviaPromo();
    },
    'prn-guardar': function () {
      var b = borradorPromo(), pr = leerPromo(b), raiz = document.querySelector('.pagina'), ps = productosDe(b.en, b.productos), p = ps[0];
      // Si el plan cambió con la pantalla abierta (terminó una prueba gratis), un tipo que ya no trae no se crea:
      // la pantalla se arma de nuevo con los tipos de hoy
      if (!conTipo(tipoDe(b.tipo))) { C.resolver(); C.aviso('Ese tipo de promoción ya no se puede crear. Elija otro.', { icono: 'info' }); return; }
      if (errorEn(raiz, 'prn-nombre', pr.nombre ? '' : 'Póngale un nombre a la promoción.')) return;
      if (errorEn(raiz, 'prn-en', b.en ? '' : (b.tipo === 'precio-especial' ? 'Elija el producto.' : 'Elija en qué es la promoción.'))) return;
      if (pr.tipo === 'porcentaje' && errorEn(raiz, 'prn-pct', !(pr.pct > 0) ? 'Escriba el descuento, por ejemplo 20.' : pr.pct > D.promoTopePct ? 'El descuento más alto es ' + C.pct(D.promoTopePct) + '.' : '')) return;
      if (pr.tipo === 'lleva-paga') {
        if (errorEn(raiz, 'prn-lleva', !(pr.lleva >= 2) ? 'Escriba cuántas lleva: 2 o más.' : '')) return;
        if (errorEn(raiz, 'prn-paga', !(pr.paga >= 1) || pr.paga >= pr.lleva ? 'Paga tiene que ser menos que lleva.' : '')) return;
      }
      if (pr.tipo === 'precio-especial' && errorEn(raiz, 'prn-precio', !(pr.precio > 0) ? 'Escriba el precio especial.' : pr.precio >= p.precio ? 'Tiene que ser menor que el precio normal, ' + C.soles(p.precio) + '.' : '')) return;
      // Propuesta: el pack baja algo en las prendas de mayor precio y no más que el tope de las promociones
      if (pr.tipo === D.tipoPack.id) {
        if (!ps.length) { errorEn(raiz, b.en === 'lista' ? 'prn-prods' : 'prn-en', b.en === 'lista' ? 'Elija al menos un producto.' : 'Esa categoría todavía no tiene productos.'); return; }
        var caro = ps.reduce(function (a, q) { return q.precio > a.precio ? q : a; }), normal = r2(caro.precio * pr.cant), pk = D.packPrendas;
        if (errorEn(raiz, 'prn-cant', !(pr.cant >= pk.min && pr.cant <= pk.max) ? 'Escriba cuántas prendas: de ' + pk.min + ' a ' + pk.max + '.' : '')) return;
        if (errorEn(raiz, 'prn-precio', !(pr.precio > 0) ? 'Escriba el precio del pack.' : pr.precio >= normal ? 'Tiene que ser menor que ' + C.soles(normal) + ', lo que cuestan ' + pr.cant + ' de ' + caro.nombre + '.'
          : 1 - pr.precio / normal > D.promoTopePct + 0.0001 ? 'El pack baja más del ' + C.pct(D.promoTopePct) + ', el descuento más alto. Póngale desde ' + C.soles(Math.ceil(normal * (1 - D.promoTopePct) * 10) / 10) + '.' : '')) return;
      }
      if (errorEn(raiz, 'prn-desde', isNaN(pr.desde) ? 'Elija desde qué día.' : '')) return;
      if (errorEn(raiz, 'prn-hasta', isNaN(pr.hasta) ? 'Elija hasta qué día.' : pr.hasta < pr.desde ? 'Tiene que ser el mismo día o después del inicio.' : '')) return;
      if (!b.sedes.length) { document.getElementById('prn-sedes-msg').innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Elija al menos una sede.</span></p>'; return; }
      var t = T(), n = t.siguiente.promo++, ahora = C.ahora();
      var nueva = { id: 'P-' + String(n).padStart(2, '0'), nombre: pr.nombre, tipo: pr.tipo, en: pr.en, desde: pr.desde, hasta: pr.hasta, sedes: pr.sedes, situacion: 'activa', fecha: ahora, quien: C.E.sesion.persona,
        historial: [{ fecha: ahora, texto: 'Creó la promoción', quien: C.E.sesion.persona }] };
      if (pr.tipo === 'porcentaje') nueva.pct = pr.pct;
      if (pr.tipo === 'lleva-paga') { nueva.lleva = pr.lleva; nueva.paga = pr.paga; }
      if (pr.tipo === 'precio-especial') nueva.precio = pr.precio;
      if (pr.tipo === D.tipoPack.id) { nueva.cant = pr.cant; nueva.precio = pr.precio; if (pr.en === 'lista') nueva.productos = pr.productos.slice(); }
      t.promos.push(nueva); nuevaP = null; C.guardar();
      var prog = estadoPromo(nueva).clave === 'programada';
      vistaP.filtro = prog ? 'programadas' : 'vigentes';
      C.ir('promociones');
      C.aviso('Creó «' + nueva.nombre + '». ' + (prog ? 'La caja la aplica desde el ' + C.fecha(nueva.desde) + '.' : 'La caja ya la aplica.'), { icono: 'tag', boton: 'Deshacer', fn: function () {
        t.promos.splice(t.promos.indexOf(nueva), 1); if (t.siguiente.promo === n + 1) t.siguiente.promo = n; C.guardar(); C.resolver();
      } });
    }
  });

  /* ======================== Comisiones (ola 3) ========================
     Lo que gana cada vendedor: un porcentaje de lo que vende, menos lo que le devuelven,
     por persona o por categoría. Se paga por periodo y el pago queda como un gasto.
     Ver las de todos, cambiar los porcentajes y pagar pide el permiso «ajustes» (falta
     uno propio, va en el informe). Quien no lo tiene ve solo las suyas. */
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  function periodos(modo) {
    var r = [], d = new Date(C.HOY), y = d.getFullYear(), m = d.getMonth();
    for (var k = 0; k < 4; k++) {
      var mm = m - k, yy = y;
      while (mm < 0) { mm += 12; yy--; }
      var id = yy + '-' + String(mm + 1).padStart(2, '0'), fin = new Date(yy, mm + 1, 0).getDate(), nom = MESES[mm];
      if (modo === 'mes') r.push({ id: id, desde: new Date(yy, mm, 1).getTime(), hasta: new Date(yy, mm, fin, 23, 59).getTime(), t: nom.charAt(0).toUpperCase() + nom.slice(1) + ' de ' + yy });
      else {
        r.push({ id: id + '-2', desde: new Date(yy, mm, 16).getTime(), hasta: new Date(yy, mm, fin, 23, 59).getTime(), t: 'Del 16 al ' + fin + ' de ' + nom });
        r.push({ id: id + '-1', desde: new Date(yy, mm, 1).getTime(), hasta: new Date(yy, mm, 15, 23, 59).getTime(), t: 'Del 1 al 15 de ' + nom });
      }
    }
    return r.filter(function (p) { return p.desde <= C.HOY; }).slice(0, 3);
  }
  function pctDe(persona, pid, cfg) {
    if (cfg.modo === 'categoria') return (cfg.ganan || {})[persona] ? (cfg.porCategoria[(C.producto(pid) || {}).cat] || 0) : 0;
    return cfg.porVendedor[persona] || 0;
  }
  function ganaComision(persona, cfg) { return cfg.modo === 'categoria' ? !!(cfg.ganan || {})[persona] : (cfg.porVendedor[persona] || 0) > 0; }
  // El periodo de antes: la quincena o el mes que termina justo antes de que empiece este
  function periodoAnterior(per) {
    var d = new Date(per.desde - DIA), yy = d.getFullYear(), mm = d.getMonth(), fin = new Date(yy, mm + 1, 0).getDate(), nom = MESES[mm];
    var id = yy + '-' + String(mm + 1).padStart(2, '0');
    if (per.id.length <= 7) return { id: id, desde: new Date(yy, mm, 1).getTime(), hasta: new Date(yy, mm, fin, 23, 59).getTime(), t: nom.charAt(0).toUpperCase() + nom.slice(1) + ' de ' + yy };
    return d.getDate() >= 16 ? { id: id + '-2', desde: new Date(yy, mm, 16).getTime(), hasta: new Date(yy, mm, fin, 23, 59).getTime(), t: 'Del 16 al ' + fin + ' de ' + nom }
      : { id: id + '-1', desde: new Date(yy, mm, 1).getTime(), hasta: new Date(yy, mm, 15, 23, 59).getTime(), t: 'Del 1 al 15 de ' + nom };
  }
  // Propuesta: si en un periodo le devuelven más comisión de la que gana, lo que queda en contra no se pierde ni se
  // le cobra: se descuenta de su comisión del periodo siguiente. Un periodo pagado no deja nada en contra.
  function enContraAntes(persona, per, cfg, E) {
    var ant = periodoAnterior(per);
    var primera = E.ventas.reduce(function (a, v) { return v.vendedor === persona && v.fecha < a ? v.fecha : a; }, Infinity);
    if (ant.hasta < primera || pagoDe(cfg, ant, persona)) return 0;
    return comisionDe(persona, ant, cfg, E).enContra;
  }
  // Lo vendido en el periodo, menos lo devuelto en el periodo (de ventas suyas, de cualquier fecha)
  function comisionDe(persona, per, cfg, E) {
    E = E || C.E;
    var r = { ventas: [], vendido: 0, devuelto: 0, monto: 0 };
    E.ventas.forEach(function (v) {
      if (v.vendedor !== persona || v.anulada) return;
      if (v.fecha >= per.desde && v.fecha <= per.hasta) {
        var imp = 0, com = 0;
        v.lineas.forEach(function (l) { var x = l.cant * l.precio - (l.desc || 0); imp += x; com += x * pctDe(persona, l.p, cfg); });
        r.ventas.push({ v: v, imp: r2(imp), com: r2(com) }); r.vendido += imp; r.monto += com;
      }
      (v.devoluciones || []).forEach(function (d) {
        if (d.fecha < per.desde || d.fecha > per.hasta) return;
        var l = v.lineas[d.linea] || v.lineas[0];
        r.devuelto += d.monto; r.monto -= d.monto * pctDe(persona, l.p, cfg);
      });
    });
    r.vendido = r2(r.vendido); r.devuelto = r2(r.devuelto); r.base = r2(r.vendido - r.devuelto);
    // «arrastre»: lo que quedó en contra del periodo anterior (cero o negativo). «enContra»: lo que pasa al siguiente.
    r.arrastre = r2(enContraAntes(persona, per, cfg, E));
    var neto = r2(r.monto + r.arrastre);
    r.monto = Math.max(0, neto); r.enContra = Math.min(0, neto);
    return r;
  }
  function pagoDe(cfg, per, persona) { return cfg.pagos.find(function (x) { return x.periodo === per.id && x.persona === persona; }); }
  function estadoComision(c, per, pago) {
    if (pago) return { t: 'Pagada el ' + C.fecha(pago.fecha), tono: 'ok', ic: 'circle-check', clave: 'pagada' };
    if (per.hasta >= C.ahora()) return { t: 'En curso', tono: 'neutro', ic: 'clock', clave: 'curso' };
    if (c.monto > 0) return { t: 'Por pagar', tono: 'aviso', ic: 'hand-coins', clave: 'pagar' };
    if (c.enContra < 0) return { t: 'Le queda en contra ' + C.soles(-c.enContra), tono: 'aviso', ic: 'arrow-down-left', clave: 'contra' };
    return { t: 'Sin comisión', tono: 'neutro', ic: 'minus', clave: 'nada' };
  }
  // Quiénes venden: los que tienen el permiso de vender, activos o con ventas en el periodo
  function vendedores(cfg, per) {
    return C.E.equipo.filter(function (m) {
      if (!C.puede(m.rol, 'vender') || m.situacion === 'pendiente') return false;
      return m.situacion === 'activa' || C.E.ventas.some(function (v) { return v.vendedor === m.id && v.fecha >= per.desde && v.fecha <= per.hasta; });
    }).map(function (m) { return m.id; });
  }
  var vistaC = { per: null };
  C.ruta('comisiones', function () {
    var t = T(), cfg = t.comisiones, modo = C.regla('comision-periodo'), pers = periodos(modo), todos = C.yoPuedo('comisiones');
    // Abrir las comisiones de todos queda anotado (RNF-PRI-05); mirar la propia, no
    if (todos && C.anotarConsulta) C.anotarConsulta('comision', null, 'Comisiones');
    var per = pers.find(function (p) { return p.id === vistaC.per; });
    if (!per) {
      per = pers[0];
      if (todos) {
        var pend = pers.find(function (p) { return p.hasta < C.ahora() && vendedores(cfg, p).some(function (id) { return ganaComision(id, cfg) && !pagoDe(cfg, p, id) && comisionDe(id, p, cfg).monto > 0; }); });
        if (pend) per = pend;
      }
      vistaC.per = per.id;
    }
    var chips = '<div class="chips chips-desliza" role="group" aria-label="Qué periodo ver">' + pers.map(function (p) {
      return chip('com-per', p.id, p.t + (p.hasta >= C.ahora() ? ', en curso' : ''), p.id === per.id);
    }).join('') + '</div>';
    if (!todos) { misComisiones(cfg, per, chips); return; }
    var gente = vendedores(cfg, per), ganan = gente.filter(function (id) { return ganaComision(id, cfg) || pagoDe(cfg, per, id); }), no = gente.filter(function (id) { return ganan.indexOf(id) < 0; });
    var filas = ganan.map(function (id) { var c = comisionDe(id, per, cfg), pg = pagoDe(cfg, per, id); return { id: id, c: c, pago: pg, est: estadoComision(c, per, pg), monto: pg ? pg.monto : c.monto }; });
    var suma = function (f) { return filas.reduce(function (a, x) { return a + f(x); }, 0); };
    var porPagar = suma(function (x) { return x.est.clave === 'pagar' ? x.monto : 0; });
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Comisiones', bajada: 'Lo que gana cada vendedor por lo que vende, menos lo que le devuelven. ' + (modo === 'mes' ? 'Se paga cada mes.' : 'Se paga cada quincena.') + PROPUESTA }) +
      chips +
      '<section class="cifras" aria-label="Resumen del periodo">' +
        '<div class="cifra"><span class="rotulo">Vendieron</span><b>' + C.soles(suma(function (x) { return x.c.vendido; })) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Les devolvieron</span><b>' + C.soles(suma(function (x) { return x.c.devuelto; })) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Comisiones</span><b>' + C.soles(suma(function (x) { return x.monto; })) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">' + (per.hasta >= C.ahora() ? 'Se pagan el' : 'Falta pagar') + '</span><b>' + (per.hasta >= C.ahora() ? C.diaMes(per.hasta + DIA) : C.soles(porPagar)) + '</b></div>' +
      '</section>' +
      '<div class="dos-col"><div class="bloque">' +
        (filas.length ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Persona</th><th class="der">Vendió</th><th class="der">Comisión</th><th>Estado</th></tr></thead><tbody>' +
          filas.map(function (x) {
            return '<tr><td><div class="doble"><span class="nw" style="color:var(--tinta)">' + e(C.persona(x.id).nombre) + '</span><span class="nw">' + C.cuenta(x.c.ventas.length, 'venta', 'ventas') + '</span></div></td>' +
              '<td class="der"><div class="doble"><span class="num" style="color:var(--tinta)">' + C.soles(x.c.vendido) + '</span><span class="nw">' + (x.c.devuelto ? 'Le devolvieron ' + C.soles(x.c.devuelto) : 'Sin devoluciones') + '</span></div></td>' +
              '<td class="der"><div class="doble"><span class="num peso" style="color:var(--tinta)">' + C.soles(x.monto) + '</span><span class="nw">' + (cfg.modo === 'categoria' ? 'Por categoría' : C.pct(cfg.porVendedor[x.id] || 0) + ' de lo vendido') + '</span>' +
                (x.c.arrastre < 0 && !x.pago ? '<span class="nw">Descuenta ' + C.soles(-x.c.arrastre) + ' en contra</span>' : '') + '</div></td>' +
              '<td class="celda-estado">' + (x.est.clave === 'pagar' ? '<button class="btn btn-2" data-accion="com-pagar" data-id="' + x.id + '" aria-label="Pagar la comisión de ' + e(C.persona(x.id).nombre) + '">' + C.ic('hand-coins') + 'Pagar</button>' : C.estadoHTML(x.est)) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="filas">' + filas.map(function (x) {
            var tag = x.est.clave === 'pagar' ? 'button' : 'div';
            return '<' + tag + ' class="fila-movil"' + (tag === 'button' ? ' data-accion="com-pagar" data-id="' + x.id + '"' : '') + '><b class="fila-movil__titulo">' + e(C.persona(x.id).nombre) + '</b><b class="fila-movil__monto num">' + C.soles(x.monto) + '</b>' +
              '<span class="fila-movil__estado">' + C.estadoHTML(x.est) + '</span><span class="fila-movil__meta suave chico">Vendió ' + C.soles(x.c.vendido) + (x.c.devuelto ? ', le devolvieron ' + C.soles(x.c.devuelto) : '') + (x.c.arrastre < 0 && !x.pago ? '. Descuenta ' + C.soles(-x.c.arrastre) + ' en contra' : '') + (tag === 'button' ? '. Toque para pagar' : '') + '</span></' + tag + '>';
          }).join('') + '</div></div>'
        : '<div class="tabla-caja">' + C.vacio({ icono: 'hand-coins', titulo: 'Nadie gana comisión todavía', texto: 'Ponga el porcentaje de cada persona en «Cómo se calcula».' }) + '</div>') +
        (filas.some(function (x) { return !x.pago && (x.c.arrastre < 0 || x.c.enContra < 0); }) ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Si en un periodo le devuelven más de lo que vende, la comisión queda en contra. No se le cobra: se descuenta de su comisión del periodo siguiente.' + PROPUESTA + '</span></p>' : '') +
        (no.length ? '<p class="suave chico">' + e(no.map(function (id) { return C.persona(id).corto; }).join(' y ')) + (no.length === 1 ? ' no gana' : ' no ganan') + ' comisión. Se cambia en «Cómo se calcula».</p>' : '') +
        pagosHTML(cfg) +
      '</div><aside class="pegado">' + configHTML(cfg) + '</aside></div></div>';
    C.pantalla({ titulo: 'Comisiones', activo: 'comisiones', html: html });
  });
  function pagosHTML(cfg) {
    var ps = cfg.pagos.slice().sort(function (a, b) { return b.fecha - a.fecha; }).slice(0, 8);
    if (!ps.length) return '';
    return '<section class="tarjeta bloque" aria-labelledby="t-com-pagos"><h2 id="t-com-pagos">Lo último que pagó</h2><div class="lista-simple">' + ps.map(function (x) {
      var per = periodos(x.periodo.length > 7 ? 'quincena' : 'mes').find(function (p) { return p.id === x.periodo; });
      return '<div class="sep-pago">' + C.ic('hand-coins') + '<span style="flex:1">' + e(C.persona(x.persona).nombre) + '<br><span class="suave chico">' + (per ? e(per.t) + ', ' : '') + 'pagó ' + e(C.persona(x.quien).corto) + ' el ' + C.fecha(x.fecha) + ' de ' + e(C.lugar(x.lugar).nombre) + '</span></span><b class="num peso">' + C.soles(x.monto) + '</b></div>';
    }).join('') + '</div></section>';
  }
  // Cambiar las comisiones toca la plata de su equipo: se arma un borrador y se guarda con el código del correo.
  // Cada cambio queda anotado con quién y cuándo (cfg.cambios).
  function borradorCom() {
    var cfg = T().comisiones;
    if (!vistaC.cfg) vistaC.cfg = { modo: cfg.modo, porVendedor: C.copia(cfg.porVendedor), porCategoria: C.copia(cfg.porCategoria), ganan: C.copia(cfg.ganan || {}) };
    return vistaC.cfg;
  }
  // Lo que cambia entre lo guardado y el borrador, en frases para el historial
  function cambiosCom(cfg, b) {
    var r = [];
    if (b.modo !== cfg.modo) r.push(b.modo === 'categoria' ? 'La comisión pasa a depender de lo que se vende' : 'Cada persona pasa a tener su porcentaje');
    Object.keys(b.porVendedor).forEach(function (id) { var a = cfg.porVendedor[id] || 0, n = b.porVendedor[id] || 0; if (a !== n) r.push('Comisión de ' + C.persona(id).nombre + ': de ' + C.pct(a) + ' a ' + C.pct(n)); });
    Object.keys(b.porCategoria).forEach(function (id) { var a = cfg.porCategoria[id] || 0, n = b.porCategoria[id] || 0; if (a !== n) r.push('Comisión en ' + primero(C.categoria(id).nombre) + ': de ' + C.pct(a) + ' a ' + C.pct(n)); });
    Object.keys(b.ganan).forEach(function (id) { if (!!b.ganan[id] !== !!(cfg.ganan || {})[id]) r.push(C.persona(id).nombre + (b.ganan[id] ? ' gana comisión' : ' ya no gana comisión')); });
    return r;
  }
  function configHTML(cfg0) {
    var cfg = vistaC.cfg || cfg0, cambios = vistaC.cfg ? cambiosCom(cfg0, vistaC.cfg) : [];
    var gente = C.E.equipo.filter(function (m) { return m.situacion === 'activa' && C.puede(m.rol, 'vender'); });
    var fila = function (tipo, id, nombre, v) {
      return '<div class="fila-ajuste fila-interruptor"><span class="fila-ajuste__texto"><b>' + e(nombre) + '</b></span><span class="fila-ajuste__fin"><label class="control-pct"><span class="oculto">Comisión de ' + e(nombre) + ', en porcentaje</span>' +
        '<input class="control mono" inputmode="decimal" value="' + e(String(r2(v * 100))) + '" data-cambio="com-pct" data-tipo="' + tipo + '" data-id="' + id + '"><span>%</span></label></span></div>';
    };
    return '<section class="tarjeta bloque" aria-labelledby="t-com-cfg"><h2 id="t-com-cfg">Cómo se calcula</h2>' +
      '<div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="t-com-cfg">' + [['vendedor', 'Por persona'], ['categoria', 'Por categoría']].map(function (x) {
        return '<button role="radio" aria-checked="' + (cfg.modo === x[0]) + '" data-accion="com-modo" data-valor="' + x[0] + '">' + e(x[1]) + '</button>';
      }).join('') + '</div>' +
      (cfg.modo === 'vendedor'
        ? '<p class="suave chico">Un porcentaje de lo que vende cada persona. Con 0 %, no gana comisión.</p><div>' + gente.map(function (m) { return fila('vendedor', m.id, C.persona(m.id).nombre, cfg.porVendedor[m.id] || 0); }).join('') + '</div>'
        : '<p class="suave chico">Un porcentaje según lo que se vende. Ganan solo las personas marcadas.</p><div>' + D.categorias.map(function (c) { return fila('categoria', c.id, c.nombre, cfg.porCategoria[c.id] || 0); }).join('') + '</div>' +
          '<div class="campo"><span class="campo__rotulo">Quiénes ganan comisión</span>' + gente.map(function (m) {
            return '<div class="casilla-fila">' + C.casilla('id="com-g-' + m.id + '" data-cambio="com-gana" data-id="' + m.id + '"' + (cfg.ganan[m.id] ? ' checked' : ''), C.persona(m.id).nombre) + '<label for="com-g-' + m.id + '">' + e(C.persona(m.id).nombre) + '</label></div>';
          }).join('') + '</div>') +
      '<p class="suave chico">Se calcula sobre lo vendido, menos lo devuelto en el mismo periodo. Un cambio vale para lo que todavía no se pagó.' + PROPUESTA + '</p>' +
      (cambios.length ? '<div class="aviso">' + C.ic('pencil', 'ic-16') + '<span>' + (cambios.length === 1 ? 'Un cambio sin guardar: ' : C.cuenta(cambios.length, 'cambio', 'cambios') + ' sin guardar: ') + e(cambios.map(primero).join('; ')) + '. La tabla cambia al guardarlos.</span></div>' +
        '<div class="botones"><button class="btn btn-2" data-accion="com-descartar">Descartar</button><button class="btn btn-principal" data-accion="com-guardar" style="flex:1">' + C.ic('check') + 'Guardar los cambios</button></div>' : '') +
      ((cfg0.cambios || []).length ? '<div class="campo"><span class="campo__rotulo">Los últimos cambios</span><div class="lista-simple">' + cfg0.cambios.slice(-3).reverse().map(function (x) {
          return '<div class="sep-pago">' + C.ic('history', 'ic-16') + '<span style="flex:1" class="chico">' + e(x.texto) + '<br><span class="suave">' + e(C.persona(x.quien).nombre) + ', ' + C.fecha(x.fecha) + ' a las ' + C.hora(x.fecha) + '</span></span></div>';
        }).join('') + '</div></div>' : '') +
      '<a class="enlace chico" href="#ajustes-reglas">' + C.ic('sliders', 'ic-16') + 'Cada cuánto se paga: ' + e(primero(textoRegla('comision-periodo'))) + '</a></section>';
  }
  // Lo que ve quien no tiene el permiso: solo lo suyo
  function misComisiones(cfg, per, chips) {
    var yo = C.E.sesion.persona, c = comisionDe(yo, per, cfg), pg = pagoDe(cfg, per, yo), est = estadoComision(c, per, pg), monto = pg ? pg.monto : c.monto;
    var html = '<div class="pagina">' + C.encabezado({ titulo: 'Sus comisiones', bajada: 'Lo que gana por lo que vende, menos lo que le devuelven.' });
    if (!ganaComision(yo, cfg) && !pg) {
      html += '<div class="tabla-caja">' + C.vacio({ icono: 'hand-coins', titulo: 'Usted no gana comisión por ahora', texto: 'Si cree que es un error, consúltelo con quien administra el negocio.' }) + '</div></div>';
      C.pantalla({ titulo: 'Sus comisiones', activo: 'comisiones', html: html });
      return;
    }
    var lista = c.ventas.slice().sort(function (a, b) { return b.v.fecha - a.v.fecha; }), ver = lista.slice(0, 12);
    html += chips +
      '<section class="cifras" aria-label="Su periodo">' +
        '<div class="cifra"><span class="rotulo">Vendió</span><b>' + C.soles(c.vendido) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Le devolvieron</span><b>' + C.soles(c.devuelto) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Su comisión' + (cfg.modo === 'vendedor' ? ', ' + C.pct(cfg.porVendedor[yo] || 0) : '') + '</span><b>' + C.soles(monto) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Estado</span><b style="font-size:var(--t-body)">' + C.estadoHTML(est.clave === 'curso' ? { t: 'Se paga el ' + C.diaMes(per.hasta + DIA), tono: 'neutro', ic: 'clock' } : est) + '</b></div>' +
      '</section>' +
      (!pg && (c.arrastre < 0 || c.enContra < 0) ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>' +
        (c.arrastre < 0 ? 'Del periodo anterior le quedaron ' + C.soles(-c.arrastre) + ' en contra: se descuentan de esta comisión. ' : '') +
        (c.enContra < 0 ? 'Le queda en contra ' + C.soles(-c.enContra) + ': no se le cobra, se descuenta de su comisión del periodo siguiente.' : '') + PROPUESTA + '</span></p>' : '') +
      (lista.length ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Venta</th><th>Cliente</th><th class="der">Importe</th><th class="der">Su comisión</th></tr></thead><tbody>' +
          ver.map(function (x) {
            return '<tr><td><div class="doble"><a class="fila-enlace mono" href="#venta-' + e(x.v.id) + '">' + e(x.v.id) + '</a><span>' + C.diaHora(x.v.fecha) + '</span></div></td><td>' + e(C.cliente(x.v.cliente).nombre) + '</td>' +
              '<td class="der num">' + C.soles(x.imp) + '</td><td class="der num peso">' + C.soles(x.com) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="filas">' + ver.map(function (x) {
            return '<a class="fila-movil" href="#venta-' + e(x.v.id) + '"><b class="fila-movil__titulo">' + e(C.cliente(x.v.cliente).nombre) + '</b><b class="fila-movil__monto num">' + C.soles(x.com) + '</b><span class="fila-movil__meta suave chico"><span class="mono">' + e(x.v.id) + '</span>, ' + C.diaHora(x.v.fecha) + ', ' + C.soles(x.imp) + '</span></a>';
          }).join('') + '</div></div>' +
          (lista.length > ver.length ? '<p class="suave chico">Y ' + C.cuenta(lista.length - ver.length, 'venta más', 'ventas más') + ' en el periodo.</p>' : '')
        : '<div class="tabla-caja">' + C.vacio({ icono: 'receipt', titulo: 'No vendió en este periodo', texto: 'Lo que venda en la caja suma a su comisión.' }) + '</div>') +
      '</div>';
    C.pantalla({ titulo: 'Sus comisiones', activo: 'comisiones', html: html });
  }
  function pagarComision(persona) {
    var t = T(), cfg = t.comisiones, per = periodos(C.regla('comision-periodo')).find(function (p) { return p.id === vistaC.per; }), c = comisionDe(persona, per, cfg), nom = C.persona(persona).nombre;
    var def = C.sede(C.E.sesion.sede).caja;
    C.panel({
      titulo: 'Pagar la comisión de ' + C.persona(persona).corto,
      html: '<dl class="resumen-filas"><dt>Periodo</dt><dd>' + e(per.t) + '</dd><dt>Vendió</dt><dd class="num">' + C.soles(c.vendido) + '</dd>' +
          '<dt>Le devolvieron</dt><dd class="num">' + (c.devuelto ? '−' + C.soles(c.devuelto) : '—') + '</dd>' +
          (c.arrastre < 0 ? '<dt>En contra del periodo anterior</dt><dd class="num">−' + C.soles(-c.arrastre) + '</dd>' : '') +
          '<dt>Comisión</dt><dd class="num peso">' + C.soles(c.monto) + '</dd></dl>' +
        campo('cp-de', '¿De dónde sale el dinero?', '<select class="control" id="cp-de" data-foco>' + D.lugaresDinero.map(function (l) { return opt(l.id, l.nombre + ', tiene ' + C.soles(C.saldoLugar(l.id)), def); }).join('') + '</select>',
          'Queda como un gasto en ' + e(primero(D.comisionGasto)) + ', con su nota.'),
      pie: '<button class="btn btn-principal" id="cp-ok">' + C.ic('check') + 'Pagar ' + C.soles(c.monto) + '</button>',
      alMontar: function (el) {
        el.querySelector('#cp-ok').addEventListener('click', function () {
          var de = el.querySelector('#cp-de').value;
          if (errorEn(el, 'cp-de', c.monto > C.saldoLugar(de) + 0.005 ? 'En ' + C.lugar(de).nombre + ' hay ' + C.soles(C.saldoLugar(de)) + '. Elija otro lugar.' : '')) return;
          var ahora = C.ahora();
          var m = { tipo: 'gasto', fecha: ahora, lugar: de, monto: c.monto, cat: D.comisionGasto, nota: 'Comisión de ' + nom + ', ' + primero(per.t), quien: C.E.sesion.persona };
          var pg = { periodo: per.id, persona: persona, monto: c.monto, fecha: ahora, quien: C.E.sesion.persona, lugar: de };
          C.E.dinero.mov.push(m); cfg.pagos.push(pg); C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Pagó ' + C.soles(c.monto) + ' de comisión a ' + nom + '. Salió de ' + C.lugar(de).nombre + '.', { icono: 'hand-coins', boton: 'Deshacer', fn: function () {
            C.E.dinero.mov.splice(C.E.dinero.mov.indexOf(m), 1); cfg.pagos.splice(cfg.pagos.indexOf(pg), 1); C.guardar(); C.resolver();
          } });
        });
      }
    });
  }
  Object.assign(C.acciones, {
    'com-per': function (el) { vistaC.per = el.dataset.valor; C.resolver(); },
    'com-pagar': function (el) { pagarComision(el.dataset.id); },
    // Los tres cambian el borrador; nada vale hasta «Guardar los cambios»
    'com-modo': function (el) {
      var b = borradorCom();
      if (b.modo === el.dataset.valor) return;
      b.modo = el.dataset.valor; C.resolver();
    },
    'com-pct': function (el) {
      var b = borradorCom(), mapa = el.dataset.tipo === 'categoria' ? b.porCategoria : b.porVendedor, id = el.dataset.id, antes = mapa[id] || 0, n = C.leerMonto(el.value), tope = r2(D.comisionTopePct * 100);
      if (isNaN(n) || n < 0 || n > tope) { el.value = String(r2(antes * 100)); C.aviso('Escriba un porcentaje entre 0 y ' + tope + '.', { icono: 'alert' }); return; }
      mapa[id] = r2(n) / 100; C.resolver();
    },
    'com-gana': function (el) { borradorCom().ganan[el.dataset.id] = el.checked; C.resolver(); },
    'com-descartar': function () { vistaC.cfg = null; C.resolver(); },
    'com-guardar': function () {
      var cfg = T().comisiones, b = vistaC.cfg; if (!b) return;
      var cambios = cambiosCom(cfg, b); if (!cambios.length) { vistaC.cfg = null; C.resolver(); return; }
      C.dosPasos({ texto: 'Para cambiar las comisiones de su equipo, escriba el código que le enviamos a su correo.', boton: 'Guardar', fn: function () {
        var antes = { modo: cfg.modo, porVendedor: cfg.porVendedor, porCategoria: cfg.porCategoria, ganan: cfg.ganan }, ahora = C.ahora(), quien = C.E.sesion.persona;
        cfg.cambios = cfg.cambios || []; var n = cfg.cambios.length;
        Object.assign(cfg, { modo: b.modo, porVendedor: b.porVendedor, porCategoria: b.porCategoria, ganan: b.ganan });
        cambios.forEach(function (t) { cfg.cambios.push({ fecha: ahora, quien: quien, texto: t }); });
        vistaC.cfg = null; C.guardar(); C.resolver();
        C.aviso(cambios.length === 1 ? cambios[0] + '.' : 'Guardó ' + C.cuenta(cambios.length, 'cambio', 'cambios') + ' en las comisiones.', { icono: 'sliders', boton: 'Deshacer', fn: function () {
          Object.assign(cfg, antes); cfg.cambios.length = n; C.guardar(); C.resolver();
        } });
      } });
    }
  });

  /* ======================== Conteo por partes (ola 3) ========================
     Se cuenta una parte de la tienda cada vez: una categoría, una zona o la sede entera.
     Se cuenta sin ver lo que dice el sistema. Lo que no se cuenta queda como está. Las
     diferencias las aprueba otra persona, con su motivo, según la regla «conteo-aprueba». */
  C.conteo = function (id) { var t = T(); return t ? t.conteos.find(function (k) { return k.id === id; }) : null; };
  function zona(id) { return D.zonas.find(function (z) { return z.id === id; }) || { t: id, productos: [] }; }
  function textoAlcance(a) { return a.tipo === 'categoria' ? C.categoria(a.id).nombre : a.tipo === 'zona' ? zona(a.id).t : 'Toda la sede'; }
  function productosAlcance(a, sede) {
    var ps = C.E.productos.filter(function (p) { return p.activo; });
    if (a.tipo === 'categoria') return ps.filter(function (p) { return p.cat === a.id; });
    if (a.tipo === 'zona') return zona(a.id).productos.map(C.producto).filter(Boolean);
    return ps;
  }
  function contados(k) { return k.items.filter(function (it) { return it.cuenta != null; }).length; }
  function diferencias(k) { return k.items.filter(function (it) { return it.cuenta != null && it.cuenta !== it.sistema; }); }
  function estadoConteo(k) {
    if (k.situacion === 'anulado') return { t: 'Anulado', tono: 'neutro', ic: 'ban', clave: 'anulado' };
    if (k.situacion === 'aprobado') return { t: 'Aprobado', tono: 'ok', ic: 'circle-check', clave: 'aprobado' };
    if (k.situacion === 'por-aprobar') return diferencias(k).length ? { t: 'Por aprobar', tono: 'aviso', ic: 'alert', clave: 'por-aprobar' } : { t: 'Cuadra, por cerrar', tono: 'ok', ic: 'check', clave: 'por-aprobar' };
    return { t: 'Contando', tono: 'neutro', ic: 'clock', clave: 'contando' };
  }
  C.conteosPorAprobar = function () { var t = T(); return t ? t.conteos.filter(function (k) { return k.situacion === 'por-aprobar'; }) : []; };
  function puedeContar() { return C.yoPuedo('stock') || C.yoPuedo('vender'); }

  C.ruta('conteos', function () {
    var t = T(), lista = t.conteos.filter(function (k) { return k.situacion !== 'anulado'; }).sort(function (a, b) {
      var o = { contando: 0, 'por-aprobar': 1, aprobado: 2 };
      return (o[a.situacion] - o[b.situacion]) || b.inicio - a.inicio;
    });
    var porAprobar = C.conteosPorAprobar();
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Conteos', bajada: 'Cuente una parte de la tienda cada vez: una categoría, una zona o la sede entera. Lo que no cuenta queda como está.',
        acciones: puedeContar() ? '<button class="btn btn-principal" data-accion="ct-nuevo">' + C.ic('plus') + 'Empezar un conteo</button>' : '' }) +
      (porAprobar.length ? '<p class="aviso info aviso-fila">' + C.ic('info', 'ic-16') + '<span>' + (porAprobar.length === 1 ? 'Un conteo terminó y espera' : porAprobar.length + ' conteos terminaron y esperan') + ' que alguien apruebe sus diferencias. El stock no cambia hasta entonces.</span>' +
        '<a class="btn btn-2" href="#conteo-' + e(porAprobar[0].id) + '">Revisar</a></p>' : '') +
      (lista.length ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Número</th><th>Qué se contó</th><th>Quién</th><th>Avance</th><th class="der">Diferencias</th><th>Estado</th></tr></thead><tbody>' +
          lista.map(function (k) {
            var n = contados(k), d = diferencias(k);
            return '<tr class="clic" data-accion="abrir-conteo" data-id="' + e(k.id) + '"><td><div class="doble"><a class="fila-enlace mono" href="#conteo-' + e(k.id) + '">' + e(k.id) + '</a><span>' + C.diaHora(k.inicio) + '</span></div></td>' +
              '<td><div class="doble"><span style="color:var(--tinta)">' + e(textoAlcance(k.alcance)) + '</span><span>' + e(C.sede(k.sede).nombre) + '</span></div></td>' +
              '<td>' + e(C.persona(k.quien).nombre) + '</td>' +
              '<td><div class="ct-avance"><span class="medidor"><i class="' + (n === k.items.length ? 'lleno' : '') + '" style="width:' + Math.round(n / (k.items.length || 1) * 100) + '%"></i></span><span class="num chico">' + n + ' de ' + k.items.length + '</span></div></td>' +
              '<td class="der num">' + (k.situacion === 'contando' ? '—' : d.length ? C.prendas(d.reduce(function (a, it) { return a + Math.abs(it.cuenta - it.sistema); }, 0)) : 'Ninguna') + '</td>' +
              '<td class="celda-estado">' + C.estadoHTML(estadoConteo(k)) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="filas">' + lista.map(function (k) {
            return '<a class="fila-movil" href="#conteo-' + e(k.id) + '"><b class="fila-movil__titulo">' + e(textoAlcance(k.alcance)) + '</b><b class="fila-movil__monto num">' + contados(k) + ' de ' + k.items.length + '</b>' +
              '<span class="fila-movil__estado">' + C.estadoHTML(estadoConteo(k)) + '</span><span class="fila-movil__meta suave chico"><span class="mono">' + e(k.id) + '</span>, ' + e(C.sede(k.sede).nombre) + ', ' + e(C.persona(k.quien).corto) + '</span></a>';
          }).join('') + '</div></div>'
        : '<div class="tabla-caja">' + C.vacio({ icono: 'calculator', titulo: 'Todavía no hay conteos', texto: 'Empiece por una parte chica, como la vitrina de calzado. Se cuenta en minutos y no hace falta cerrar la tienda.',
            boton: puedeContar() ? '<button class="btn btn-2" data-accion="ct-nuevo">' + C.ic('plus') + 'Empezar un conteo</button>' : '' }) + '</div>') +
      '<p class="suave chico">Se cuenta sin ver lo que dice el sistema, para no contar lo que uno espera. Quien cuenta no aprueba su propio conteo.' + PROPUESTA + '</p>' +
    '</div>';
    C.pantalla({ titulo: 'Conteos', activo: 'conteos', html: html });
  });

  function nuevoConteo() {
    var m = C.miembro(C.E.sesion.persona), sedes = D.sedes.filter(function (s) { return !m || m.sedes === 'todas' || m.sedes.indexOf(s.id) >= 0; });
    var est = { sede: sedes.some(function (s) { return s.id === C.E.sesion.sede; }) ? C.E.sesion.sede : sedes[0].id, tipo: 'zona', id: '' };
    C.panel({
      titulo: 'Empezar un conteo',
      html: campo('cn-sede', 'Sede', '<select class="control" id="cn-sede">' + sedes.map(function (s) { return opt(s.id, s.nombre, est.sede); }).join('') + '</select>') +
        '<div class="campo"><span class="campo__rotulo" id="r-cn-tipo">Qué va a contar</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-cn-tipo" id="cn-tipo">' +
          [['zona', 'Una zona'], ['categoria', 'Una categoría'], ['sede', 'Toda la sede']].map(function (x) { return '<button role="radio" aria-checked="' + (est.tipo === x[0]) + '" data-tipo="' + x[0] + '">' + e(x[1]) + '</button>'; }).join('') + '</div></div>' +
        '<div id="cn-que"></div>' +
        '<p class="suave chico">Cuente sin mirar el sistema. Las prendas separadas también se cuentan: siguen en la tienda.</p>',
      pie: '<button class="btn btn-principal" id="cn-ok">' + C.ic('calculator') + 'Empezar a contar</button>',
      alMontar: function (el) {
        function que() {
          var c = el.querySelector('#cn-que');
          if (est.tipo === 'sede') { est.id = ''; c.innerHTML = '<p class="medio">Se cuenta todo lo que hay en ' + e(C.sede(est.sede).nombre) + ': ' + C.cuenta(productosAlcance({ tipo: 'sede' }).length, 'producto', 'productos') + '. Puede hacerlo en partes y terminar otro día.</p>'; return; }
          var ops = est.tipo === 'zona' ? D.zonas.filter(function (z) { return z.sede === est.sede; }).map(function (z) { return [z.id, z.t + ', ' + C.cuenta(z.productos.length, 'producto', 'productos')]; })
            : D.categorias.map(function (x) { return [x.id, x.nombre]; });
          if (!ops.some(function (o) { return o[0] === est.id; })) est.id = ops.length ? ops[0][0] : '';
          c.innerHTML = ops.length ? campo('cn-id', est.tipo === 'zona' ? 'Zona' : 'Categoría', '<select class="control" id="cn-id">' + ops.map(function (o) { return opt(o[0], o[1], est.id); }).join('') + '</select>',
              est.tipo === 'zona' ? 'Las zonas de cada sede se arman en Ajustes.' + PROPUESTA : '')
            : '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Esta sede todavía no tiene zonas. Cuente por categoría.</span></p>';
          var s = c.querySelector('#cn-id'); if (s) s.addEventListener('change', function () { est.id = s.value; });
        }
        que();
        el.querySelector('#cn-sede').addEventListener('change', function (ev) { est.sede = ev.target.value; que(); });
        el.querySelector('#cn-tipo').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-tipo]'); if (!b) return;
          est.tipo = b.dataset.tipo;
          el.querySelectorAll('#cn-tipo [data-tipo]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
          que();
        });
        el.querySelector('#cn-ok').addEventListener('click', function () {
          if (est.tipo !== 'sede' && !est.id) return;
          var alc = est.tipo === 'sede' ? { tipo: 'sede' } : { tipo: est.tipo, id: est.id }, t = T();
          var ya = t.conteos.find(function (k) { return k.situacion === 'contando' && k.sede === est.sede && k.alcance.tipo === alc.tipo && k.alcance.id === alc.id; });
          if (ya) { C.cerrarTodo(); C.ir('conteo-' + ya.id); C.aviso('Ese conteo ya estaba empezado. Siga desde donde quedó.', { icono: 'calculator' }); return; }
          var ps = productosAlcance(alc, est.sede);
          if (!ps.length) { C.aviso('Ahí no hay productos para contar.', { icono: 'alert' }); return; }
          var n = t.siguiente.conteo++, ahora = C.ahora(), yo = C.E.sesion.persona, items = [];
          ps.forEach(function (p) { C.variantes(p).forEach(function (v) { items.push({ p: p.id, v: v.clave, sistema: C.stockVar(p, v.clave, est.sede), cuenta: null }); }); });
          var k = { id: 'K-' + String(n).padStart(4, '0'), sede: est.sede, alcance: alc, quien: yo, inicio: ahora, situacion: 'contando', items: items, historial: [{ fecha: ahora, texto: 'Empezó a contar', quien: yo }] };
          t.conteos.push(k); C.guardar(); C.cerrarTodo(); C.ir('conteo-' + k.id);
        });
      }
    });
  }

  C.ruta(/^conteo-(.+)$/, function (id) {
    var k = C.conteo(id);
    if (!k) { C.rutas['no-existe'](); return; }
    var est = estadoConteo(k), n = contados(k), total = k.items.length, contando = k.situacion === 'contando', yo = C.E.sesion.persona;
    var acciones = (k.situacion !== 'aprobado' && k.situacion !== 'anulado' ? '<button class="btn-ico btn-mas" data-accion="ct-menu" data-id="' + e(k.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>' : '') +
      (contando ? '<button class="btn btn-principal" data-accion="ct-terminar" data-id="' + e(k.id) + '"' + (n ? '' : ' disabled') + '>' + C.ic('check') + 'Terminar y revisar</button>' : '') +
      (k.situacion === 'por-aprobar' ? '<button class="btn btn-2" data-accion="ct-volver" data-id="' + e(k.id) + '">' + C.ic('calculator') + 'Seguir contando</button>' +
        '<button class="btn btn-principal" data-accion="ct-aprobar" data-id="' + e(k.id) + '">' + C.ic('check') + (diferencias(k).length ? 'Aprobar las diferencias' : 'Cerrar el conteo') + '</button>' : '');
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['conteos', 'Conteos'], tituloHTML: e(textoAlcance(k.alcance)) + ' <span class="mono suave" style="font-size:.6em">' + e(k.id) + '</span>', acciones: acciones,
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') + '<span class="medio">' + e(C.sede(k.sede).nombre) + '. ' + ((k.contaron || [k.quien]).length > 1 ? 'Contaron ' + e((k.contaron).map(function (id) { return C.persona(id).nombre; }).join(' y ')) : 'Contó ' + e(C.persona(k.quien).nombre)) + ', desde el ' + C.fecha(k.inicio) + ' a las ' + C.hora(k.inicio) + '.</span>' }) +
      (contando ? contandoHTML(k) : revisionHTML(k)) +
      historialHTML(k.historial) + '</div>';
    C.pantalla({ titulo: k.id, activo: 'conteos', html: html });
    if (contando && k.quien !== yo && !C.yoPuedo('stock')) C.aviso('Este conteo lo empezó ' + C.persona(k.quien).corto + '. Si sigue usted, queda a nombre de los dos.', { icono: 'info' });
  });
  function avanceHTML(k) {
    var n = contados(k), total = k.items.length;
    return '<div class="ct-avance"><span class="medidor"><i class="' + (n === total ? 'lleno' : '') + '" style="width:' + Math.round(n / (total || 1) * 100) + '%"></i></span><span class="num chico">' + n + ' de ' + total + ' contados</span></div>';
  }
  function contandoHTML(k) {
    var ps = [];
    k.items.forEach(function (it) { if (ps.indexOf(it.p) < 0) ps.push(it.p); });
    return '<section class="tarjeta bloque" aria-label="Cómo contar"><div class="ct-busca">' +
        '<div class="campo"><label for="ct-lector">Escanee cada prenda</label><div class="control-ico">' + C.ic('scan') +
          '<input class="control" id="ct-lector" autocomplete="off" inputmode="numeric" data-entrada="ct-lector" data-id="' + e(k.id) + '" placeholder="Con el lector, suma una"></div></div>' +
        '<button class="btn btn-2" data-accion="ct-camara" data-id="' + e(k.id) + '">' + C.ic('camera') + 'Escanear con la cámara</button></div>' +
        '<div id="ct-avance">' + avanceHTML(k) + '</div>' +
        '<p class="suave chico">O escriba cuántas hay en cada casillero. Uno en blanco es uno que no contó y queda como está. Si no hay ninguna, escriba 0.</p>' +
      '</section>' +
      ps.map(function (pid) {
        // Lo vendido que espera al cliente (ventas.js) ya salió del stock pero sigue en la tienda: no se cuenta
        var p = C.producto(pid), sep = C.reservado(p, null, k.sede), pe = C.porEntregarDe ? C.porEntregarDe(pid, null, k.sede) : 0;
        return '<section class="tarjeta bloque"><div class="bloque__enc"><div class="prod">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span><span class="mono">' + e(p.codigo) + '</span>' + (sep ? ', ' + C.cuenta(sep, 'prenda separada', 'prendas separadas') + ': cuéntelas también' : '') +
          (pe ? ', ' + C.cuenta(pe, 'prenda por entregar', 'prendas por entregar') + ': no las cuente, ya están vendidas' : '') + '</span></span></div></div>' +
          C.matriz({ p: p, totales: false, valor: function (kv) { var it = itemConteo(k, pid, kv); return it && it.cuenta != null ? it.cuenta : 0; },
            celda: function (kv, v, etq) {
              var it = itemConteo(k, pid, kv), c = it ? it.cuenta : null;
              return '<input class="celda-input' + (c != null ? ' lleno' : '') + '" inputmode="numeric" autocomplete="off" value="' + (c == null ? '' : c) + '" placeholder="—" aria-label="' + e(p.nombre + (etq ? ', ' + etq : '')) + '" data-entrada="ct-cant" data-id="' + e(k.id) + '" data-p="' + e(pid) + '" data-clave="' + e(kv) + '">';
            } }) + '</section>';
      }).join('');
  }
  function itemConteo(k, pid, clave) { return k.items.find(function (it) { return it.p === pid && it.v === clave; }); }
  function revisionHTML(k) {
    var d = diferencias(k), n = contados(k), sin = k.items.filter(function (it) { return it.cuenta == null; }), ver = C.veCosto();
    var mas = d.reduce(function (a, it) { return a + Math.max(0, it.cuenta - it.sistema); }, 0), menos = d.reduce(function (a, it) { return a + Math.max(0, it.sistema - it.cuenta); }, 0);
    var cMas = d.reduce(function (a, it) { return a + Math.max(0, it.cuenta - it.sistema) * C.producto(it.p).costo; }, 0), cMenos = d.reduce(function (a, it) { return a + Math.max(0, it.sistema - it.cuenta) * C.producto(it.p).costo; }, 0);
    var textoCosto = [cMas ? 'sobran ' + C.soles(cMas) : '', cMenos ? 'faltan ' + C.soles(cMenos) : ''].filter(Boolean).join(' y ') + (cMas && cMenos ? (Math.abs(cMas - cMenos) < 0.005 ? '; en total, cuadra' : '; en total, ' + (cMas > cMenos ? 'sobran ' : 'faltan ') + C.soles(Math.abs(cMas - cMenos))) : '');
    var porProd = {};
    sin.forEach(function (it) { porProd[it.p] = (porProd[it.p] || 0) + 1; });
    return '<section class="cifras" aria-label="Resumen del conteo">' +
        '<div class="cifra"><span class="rotulo">Contó</span><b>' + n + ' de ' + k.items.length + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Cuadran</span><b>' + (n - d.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Sobran</span><b>' + C.prendas(mas) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Faltan</span><b>' + C.prendas(menos) + '</b></div>' +
      '</section>' +
      (d.length ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Prenda</th><th class="der">El sistema decía</th><th class="der">Contó</th><th class="der">Diferencia</th></tr></thead><tbody>' +
          d.map(function (it) {
            var p = C.producto(it.p), df = it.cuenta - it.sistema;
            return '<tr><td><a class="prod" href="#producto-' + e(p.id) + '" style="text-decoration:none">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.etiquetaVariante(p, it.v) || 'Sin tallas ni colores') + '</span></span></a></td>' +
              '<td class="der num">' + it.sistema + '</td><td class="der num">' + it.cuenta + '</td>' +
              '<td class="der">' + C.estadoHTML({ t: (df > 0 ? '+' : '−') + Math.abs(df), tono: df > 0 ? 'ok' : 'error', ic: df > 0 ? 'plus' : 'minus' }) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="filas">' + d.map(function (it) {
            var p = C.producto(it.p), df = it.cuenta - it.sistema;
            return '<div class="fila-movil"><b class="fila-movil__titulo">' + e(p.nombre) + '</b><b class="fila-movil__monto num">' + (df > 0 ? '+' : '−') + Math.abs(df) + '</b>' +
              '<span class="fila-movil__meta suave chico">' + e(C.etiquetaVariante(p, it.v)) + '. El sistema decía ' + it.sistema + ', contó ' + it.cuenta + '</span></div>';
          }).join('') + '</div></div>'
        : '<div class="tabla-caja">' + C.vacio({ icono: 'circle-check', titulo: 'Todo lo que contó cuadra', texto: 'El stock queda igual. ' + (k.situacion === 'aprobado' ? '' : 'Cierre el conteo para dejarlo anotado.') }) + '</div>') +
      (ver && d.length ? '<div class="ganancia">' + C.ic('calculator') + '<span>Al costo, en mercadería: ' + textoCosto + '.</span></div>' : '') +
      (k.aprobo ? '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span>Aprobó ' + e(C.persona(k.aprobo.quien).nombre) + ' el ' + C.fecha(k.aprobo.fecha) + (k.aprobo.motivo ? ': ' + e(primero(k.aprobo.motivo)) : '') + '. El stock ya quedó como se contó.</span></p>' : '') +
      (sin.length ? '<section class="tarjeta bloque" aria-labelledby="t-sin"><h2 id="t-sin">Sin contar: quedan como están</h2><p class="medio">' + Object.keys(porProd).map(function (pid) {
          var p = C.producto(pid), tot = C.variantes(p).length;
          return e(p.nombre) + (porProd[pid] === tot ? ', entero' : ', ' + porProd[pid] + ' de ' + tot);
        }).join('; ') + '.</p></section>' : '');
  }
  function aprobarConteo(k) {
    var d = diferencias(k), yo = C.E.sesion.persona, est = { motivo: D.motivosConteo[0] };
    function aplicar(autorizo) {
      var antes = {}, ahora = C.ahora(), nAj = C.E.ajustes.length, quien = autorizo || yo, situ = k.situacion;
      d.forEach(function (it) {
        var p = C.producto(it.p);
        if (!antes[p.id]) antes[p.id] = C.copia(p.stock);
        p.stock[it.v] = p.stock[it.v] || {};
        p.stock[it.v][k.sede] = Math.max(0, (p.stock[it.v][k.sede] || 0) + it.cuenta - it.sistema);
        C.E.ajustes.push({ p: p.id, v: it.v, cant: it.cuenta - it.sistema, motivo: 'Conteo ' + k.id + ': ' + primero(est.motivo), fecha: ahora, quien: quien, sede: k.sede });
      });
      k.situacion = 'aprobado';
      k.aprobo = { quien: quien, fecha: ahora, motivo: d.length ? est.motivo : null };
      k.historial.push({ fecha: ahora, texto: d.length ? 'Aprobó las diferencias: ' + primero(est.motivo) + (autorizo ? '. Lo pidió ' + C.persona(yo).nombre : '') : 'Cerró el conteo: todo cuadra', quien: quien });
      C.guardar(); C.cerrarTodo(); C.resolver();
      C.aviso(d.length ? 'Listo. El stock de ' + C.sede(k.sede).nombre + ' quedó como se contó.' : 'Cerró el conteo. El stock queda igual.', { icono: 'check', boton: 'Deshacer', fn: function () {
        Object.keys(antes).forEach(function (pid) { C.producto(pid).stock = antes[pid]; });
        C.E.ajustes.splice(nAj); k.situacion = situ; delete k.aprobo; k.historial.pop(); C.guardar(); C.resolver();
      } });
    }
    var pedir = function () { autorizarSiHace({ accion: 'aprobar el conteo ' + k.id, regla: 'conteo-aprueba', ajeno: (k.contaron || [k.quien]).indexOf(yo) >= 0, quien: k.quien, excluir: k.contaron || [k.quien], alOk: aplicar }); };
    if (!d.length) { pedir(); return; }
    C.panel({
      titulo: 'Aprobar las diferencias',
      html: '<p class="medio">El stock de ' + e(C.sede(k.sede).nombre) + ' queda como se contó, en ' + C.cuenta(d.length, 'casillero', 'casilleros') + '. Lo que se vendió mientras contaban se respeta.</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-ct-mot">¿Por qué no cuadró?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-ct-mot">' + D.motivosConteo.map(function (m, i) {
          return '<button class="opcion" role="radio" aria-checked="' + (i === 0) + '" data-motivo="' + e(m) + '"><span>' + e(m) + '</span></button>';
        }).join('') + '</div></div>' +
        '<p class="suave chico">' + e(textoRegla('conteo-aprueba')) + '. Quien contó no aprueba su propio conteo.</p>',
      pie: '<button class="btn btn-principal" id="ct-ok">' + C.ic('check') + 'Aprobar</button>',
      alMontar: function (el) {
        el.querySelector('[aria-labelledby="r-ct-mot"]').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-motivo]'); if (!b) return;
          est.motivo = b.dataset.motivo;
          el.querySelectorAll('[data-motivo]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        });
        el.querySelector('#ct-ok').addEventListener('click', function () { C.cerrar(); pedir(); });
      }
    });
  }
  // Lo esperado de un casillero se lee cuando se cuenta, no al empezar: lo vendido antes de contarlo no da una
  // diferencia falsa. Y cada persona que cuenta queda anotada: ninguna aprueba sin el PIN de otra.
  function anotarConteo(k, it) {
    if (it.cuenta == null) it.sistema = C.stockVar(C.producto(it.p), it.v, k.sede);
    k.contaron = k.contaron || [k.quien];
    if (k.contaron.indexOf(C.E.sesion.persona) < 0) k.contaron.push(C.E.sesion.persona);
  }
  function sumarConteo(k, it, como) {
    anotarConteo(k, it);
    it.cuenta = (it.cuenta || 0) + 1;
    C.guardar(); C.resolver();
    var p = C.producto(it.p);
    C.aviso(como + ' ' + p.nombre + (it.v ? ', ' + C.etiquetaVariante(p, it.v) : '') + '. Van ' + it.cuenta + '.', { icono: 'scan', ms: 2600 });
    var q = document.getElementById('ct-lector'); if (q) q.focus();
  }
  Object.assign(C.acciones, {
    'ct-nuevo': function () { nuevoConteo(); },
    'abrir-conteo': function (el, ev) { if (ev && ev.target.closest('a')) return; C.ir('conteo-' + el.dataset.id); },
    'ct-cant': function (el) {
      var k = C.conteo(el.dataset.id), it = itemConteo(k, el.dataset.p, el.dataset.clave), txt = el.value.trim();
      if (!it) return;
      if (txt === '') it.cuenta = null;
      else { var n = parseInt(txt.replace(/\D/g, ''), 10); if (isNaN(n)) return; anotarConteo(k, it); it.cuenta = n; }
      el.classList.toggle('lleno', it.cuenta != null);
      document.getElementById('ct-avance').innerHTML = avanceHTML(k);
      var b = document.querySelector('[data-accion="ct-terminar"]'); if (b) b.disabled = !contados(k);
      C.guardar();
    },
    'ct-lector': function (el) {
      var q = el.value.trim();
      if (!(/^\d+$/.test(q) && (D.largosBarras || [13]).indexOf(q.length) >= 0)) return;
      var k = C.conteo(el.dataset.id), it = k.items.find(function (x) { return C.barras(C.producto(x.p), x.v) === q || (C.producto(x.p).barrasFabrica || {})[x.v] === q ||
        (C.codigosDeBarras ? C.codigosDeBarras(x.p, x.v).some(function (y) { return y.c === q; }) : false); });
      el.value = '';
      if (!it) { C.aviso('Esa prenda no es parte de este conteo. Déjela aparte.', { icono: 'alert' }); return; }
      sumarConteo(k, it, 'Leímos');
    },
    'ct-camara': function (el) {
      var k = C.conteo(el.dataset.id), it = k.items[Math.floor(Math.random() * k.items.length)];
      sumarConteo(k, it, 'La cámara leyó');
    },
    'ct-terminar': function (el) {
      var k = C.conteo(el.dataset.id), sin = k.items.length - contados(k), ahora = C.ahora();
      k.situacion = 'por-aprobar'; k.fin = ahora;
      k.historial.push({ fecha: ahora, texto: 'Terminó de contar' + (sin ? '. ' + (sin === 1 ? 'Un casillero quedó' : sin + ' casilleros quedaron') + ' sin contar' : ''), quien: C.E.sesion.persona });
      C.guardar(); C.resolver(); window.scrollTo(0, 0);
      C.aviso(diferencias(k).length ? 'Terminó. Revise las diferencias antes de aprobarlas.' : 'Terminó. Todo lo que contó cuadra.', { icono: 'check', boton: 'Deshacer', fn: function () { k.situacion = 'contando'; delete k.fin; k.historial.pop(); C.guardar(); C.resolver(); } });
    },
    'ct-volver': function (el) {
      var k = C.conteo(el.dataset.id);
      k.situacion = 'contando'; delete k.fin;
      k.historial.push({ fecha: C.ahora(), texto: 'Volvió a contar', quien: C.E.sesion.persona });
      C.guardar(); C.resolver();
    },
    'ct-aprobar': function (el) { aprobarConteo(C.conteo(el.dataset.id)); },
    'ct-menu': function (el) {
      var k = C.conteo(el.dataset.id);
      C.menu(el, [{ t: 'Anular el conteo', icono: 'ban', fn: function () {
        var situ = k.situacion;
        k.situacion = 'anulado'; k.historial.push({ fecha: C.ahora(), texto: 'Anuló el conteo. El stock no cambió', quien: C.E.sesion.persona });
        C.guardar(); C.ir('conteos');
        C.aviso('Anuló el conteo ' + k.id + '. El stock no cambió.', { icono: 'ban', boton: 'Deshacer', fn: function () { k.situacion = situ; k.historial.pop(); C.guardar(); C.resolver(); } });
      } }], 'der');
    }
  });

  /* ======================== Reposición (ola 3) ========================
     Por modelo y color: cuánto se vende por semana, cuánto queda, para cuántos días alcanza
     y cuánto pedir para las semanas de la regla «reponer-semanas». Las prendas separadas no
     cuentan como disponibles; lo que ya viene en camino, sí. «Armar la compra» deja lo
     sugerido en una compra nueva del proveedor. Pide el permiso «stock». */
  var vistaR = { sede: 'todas', semanas: null, todo: false };
  function ejeColor(p) { return (p.ejes || []).findIndex(function (x) { var a = C.atributo(x.a); return a && a.tipo === 'color'; }); }
  function proveedorDe(pid) {
    var c = C.E.compras.filter(function (x) { return !x.anulada && x.lineas.some(function (l) { return l.p === pid; }); }).sort(function (a, b) { return b.fecha - a.fecha; })[0];
    if (c) return c.prov;
    var pr = C.proveedores().find(function (x) { return (x.vende || []).indexOf(pid) >= 0; });
    return pr ? pr.id : null;
  }
  function filasReposicion(sede, semanas) {
    var desde = C.HOY - D.semanasHistoria * 7 * DIA, vend = {}, camino = {};
    var enSede = function (s) { return sede === 'todas' || s === sede; };
    C.E.ventas.forEach(function (v) {
      if (v.anulada || v.fecha < desde || !enSede(v.sede)) return;
      v.lineas.forEach(function (l, i) {
        var dev = (v.devoluciones || []).filter(function (d) { return d.linea === i; }).reduce(function (a, d) { return a + d.cant; }, 0);
        var k = l.p + '#' + l.v; vend[k] = (vend[k] || 0) + l.cant - dev;
      });
    });
    C.E.compras.forEach(function (c) {
      if (c.anulada || c.ingreso !== 'pendiente' || !enSede(c.sede)) return;
      c.lineas.forEach(function (l) { Object.keys(l.cant).forEach(function (k) { camino[l.p + '#' + k] = (camino[l.p + '#' + k] || 0) + (+l.cant[k] || 0); }); });
    });
    var filas = [];
    C.E.productos.filter(function (p) { return p.activo; }).forEach(function (p) {
      var ic = ejeColor(p), grupos = {};
      C.variantes(p).forEach(function (v) { var col = ic >= 0 ? v.valores[ic] : ''; (grupos[col] = grupos[col] || []).push(v); });
      Object.keys(grupos).forEach(function (col) {
        var f = { p: p, color: col, ic: ic, vendidas: 0, quedan: 0, camino: 0, pedir: 0, tallas: [] };
        grupos[col].forEach(function (v) {
          var k = p.id + '#' + v.clave, sv = vend[k] || 0, disp = Math.max(0, C.disponible(p, v.clave, sede)), cam = camino[k] || 0;
          var meta = Math.ceil(sv / D.semanasHistoria * semanas), falta = Math.max(0, meta - disp - cam);
          f.vendidas += sv; f.quedan += disp; f.camino += cam; f.pedir += falta;
          if (falta) f.tallas.push({ clave: v.clave, n: falta, t: v.valores.filter(function (x, i) { return i !== ic; }).map(function (x, i2) { var ejes = p.ejes.filter(function (y, j) { return j !== ic; }); return C.valor(ejes[i2].a, x).nombre; }).join(' ') });
        });
        f.semanal = f.vendidas / D.semanasHistoria;
        f.dias = f.semanal > 0 ? Math.floor((f.quedan + f.camino) / (f.semanal / 7)) : null;
        f.prov = proveedorDe(p.id);
        filas.push(f);
      });
    });
    return filas;
  }
  function tonoDias(f) {
    if (f.dias == null) return { t: f.quedan ? 'No se vendió' : 'Sin stock ni ventas', tono: 'neutro', ic: 'minus' };
    var t = f.dias === 0 ? 'Se acabó' : f.dias > 99 ? 'Más de 3 meses' : C.cuenta(f.dias, 'día', 'días');
    return { t: t, tono: f.dias <= D.reponerAlerta.rojo ? 'error' : f.dias <= D.reponerAlerta.ambar ? 'aviso' : 'ok', ic: f.dias <= D.reponerAlerta.ambar ? 'alert' : 'circle-check' };
  }
  C.ruta('reposicion', function () {
    if (!C.yoPuedo('stock')) {
      C.pantalla({ titulo: 'Reposición', activo: 'reposicion', html: '<div class="pagina">' + C.encabezado({ titulo: 'Reposición' }) +
        '<div class="tabla-caja">' + C.vacio({ icono: 'lock', titulo: 'La reposición pide permiso para ingresar mercadería', texto: 'Si ve que algo se está acabando, avíselo a quien hace las compras.' }) + '</div></div>' });
      return;
    }
    var regla = +C.regla('reponer-semanas'), semanas = vistaR.semanas || regla;
    var filas = filasReposicion(vistaR.sede, semanas), pedir = filas.filter(function (f) { return f.pedir > 0; });
    var lista = (vistaR.todo ? filas : pedir).slice().sort(function (a, b) { return (a.dias == null ? 1e9 : a.dias) - (b.dias == null ? 1e9 : b.dias) || b.pedir - a.pedir; });
    var provs = [];
    lista.forEach(function (f) { if (provs.indexOf(f.prov) < 0) provs.push(f.prov); });
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Reposición', bajada: 'Cuánto vende cada modelo y color por semana, para cuántos días le alcanza y cuánto pedir para ' + C.cuenta(semanas, 'semana', 'semanas') + ' de venta.' + PROPUESTA }) +
      '<div class="filtros-fila rp-filtros">' +
        '<div class="chips chips-desliza" role="group" aria-label="Sede">' + [['todas', 'Todas las sedes']].concat(D.sedes.map(function (s) { return [s.id, s.nombre]; })).map(function (x) { return chip('rp-sede', x[0], x[1], vistaR.sede === x[0]); }).join('') + '</div>' +
        '<div class="campo"><label for="rp-semanas">Pedir para</label><select class="control control-auto" id="rp-semanas" data-cambio="rp-semanas">' + C.reglaDef('reponer-semanas').opciones.map(function (o) { return opt(o[0], o[1] + (+o[0] === regla ? ', la de su tienda' : ''), semanas); }).join('') + '</select></div>' +
      '</div>' +
      '<section class="cifras" aria-label="Resumen">' +
        '<div class="cifra"><span class="rotulo">Se acaban en ' + C.cuenta(D.reponerAlerta.rojo, 'día', 'días') + '</span><b>' + C.numero(filas.filter(function (f) { return f.dias != null && f.dias <= D.reponerAlerta.rojo; }).length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Modelos y colores por pedir</span><b>' + C.numero(pedir.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Prendas por pedir</span><b>' + C.numero(pedir.reduce(function (a, f) { return a + f.pedir; }, 0)) + '</b></div>' +
        (C.veCosto() ? '<div class="cifra"><span class="rotulo">Al costo, más o menos</span><b>' + C.soles(pedir.reduce(function (a, f) { return a + f.pedir * f.p.costo; }, 0)) + '</b></div>' : '') +
      '</section>' +
      '<div class="chips" role="group" aria-label="Qué ver">' + chip('rp-todo', '', 'Lo que hay que pedir', !vistaR.todo, pedir.length) + chip('rp-todo', '1', 'Todos los modelos y colores', vistaR.todo, filas.length) + '</div>' +
      (lista.length ? provs.map(function (pid) {
        var fs = lista.filter(function (f) { return f.prov === pid; }), pr = pid ? C.proveedor(pid) : null, n = fs.reduce(function (a, f) { return a + f.pedir; }, 0);
        return '<section class="bloque" aria-label="' + e(pr ? pr.nombre : 'Sin proveedor') + '"><div class="bloque__enc"><h2>' + e(pr ? pr.nombre : 'Sin proveedor') + '</h2>' +
            (pr && n ? '<span class="botones">' + (C.armarOrden ? '<button class="btn btn-2" data-accion="rp-orden" data-prov="' + e(pid) + '">' + C.ic('package-check') + 'Armar orden de compra</button>' : '') +
              '<button class="btn btn-2" data-accion="rp-armar" data-prov="' + e(pid) + '">' + C.ic('truck') + 'Armar la compra, ' + C.prendas(n) + '</button></span>' : '') + '</div>' +
          '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Modelo y color</th><th class="der">Vende por semana</th><th class="der">Le quedan</th><th>Le alcanza</th><th class="der">Pedir</th></tr></thead><tbody>' +
            fs.map(function (f) {
              return '<tr><td><a class="prod" href="#producto-' + e(f.p.id) + '" style="text-decoration:none">' + C.mini(f.p) + '<span class="prod__texto"><b>' + e(f.p.nombre) + '</b><span>' + e(f.color ? C.valor(f.p.ejes[f.ic].a, f.color).nombre : 'Un solo color') + '</span></span></a></td>' +
                '<td class="der num">' + C.numero(Math.round(f.semanal * 10) / 10) + '</td>' +
                '<td class="der"><div class="doble"><span class="num" style="color:var(--tinta)">' + C.numero(f.quedan) + '</span><span>' + (f.camino ? C.numero(f.camino) + ' en camino' : '') + '</span></div></td>' +
                '<td class="celda-estado">' + C.estadoHTML(tonoDias(f)) + '</td>' +
                '<td class="der"><div class="doble"><span class="num peso" style="color:var(--tinta)">' + (f.pedir ? C.numero(f.pedir) : '—') + '</span><span>' + e(textoTallas(f)) + '</span></div></td></tr>';
            }).join('') + '</tbody></table></div>' +
          '<div class="filas">' + fs.map(function (f) {
            return '<a class="fila-movil" href="#producto-' + e(f.p.id) + '"><b class="fila-movil__titulo">' + e(f.p.nombre) + (f.color ? ', ' + e(primero(C.valor(f.p.ejes[f.ic].a, f.color).nombre)) : '') + '</b><b class="fila-movil__monto num">' + (f.pedir ? 'Pedir ' + f.pedir : '—') + '</b>' +
              '<span class="fila-movil__estado">' + C.estadoHTML(tonoDias(f)) + '</span><span class="fila-movil__meta suave chico">Vende ' + C.numero(Math.round(f.semanal * 10) / 10) + ' por semana, le quedan ' + f.quedan + (textoTallas(f) ? '. ' + e(textoTallas(f)) : '') + '</span></a>';
          }).join('') + '</div></div></section>';
      }).join('')
      : '<div class="tabla-caja">' + C.vacio({ icono: 'circle-check', titulo: 'No hace falta pedir nada', texto: 'Con lo que tiene y lo que viene en camino, le alcanza para ' + C.cuenta(semanas, 'semana', 'semanas') + ' de venta.' }) + '</div>') +
      '<p class="suave chico">Mira las ventas de las últimas ' + C.cuenta(D.semanasHistoria, 'semana', 'semanas') + ', menos lo devuelto. Las prendas separadas no cuentan como disponibles.' + PROPUESTA + '</p>' +
    '</div>';
    C.pantalla({ titulo: 'Reposición', activo: 'reposicion', html: html });
  });
  // «S: 4, M: 6»; vacío si el modelo no tiene tallas (solo color o una sola variante)
  function textoTallas(f) {
    return f.tallas.filter(function (x) { return x.t; }).map(function (x) { return x.t + ': ' + x.n; }).join(', ');
  }
  function armarCompra(prov) {
    var E = C.E, semanas = vistaR.semanas || +C.regla('reponer-semanas'), pr = C.proveedor(prov);
    var fs = filasReposicion(vistaR.sede, semanas).filter(function (f) { return f.prov === prov && f.pedir > 0; });
    var b = E.borradores.compra;
    if (b && b.prov && b.prov !== prov && b.lineas.some(function (l) { return C.prendasLinea(l) > 0; })) {
      var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">Tiene otra compra a medio registrar</h2><p class="medio">Es de ' + e(C.proveedor(b.prov).nombre) + '. Termínela o vacíela antes de armar la de ' + e(pr.nombre) + '.</p>' +
        '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="rp-ver" style="flex:1">' + C.ic('truck') + 'Ver esa compra</button></div></div>', 'dialogo-chico');
      dlg.querySelector('#rp-ver').addEventListener('click', function () { C.cerrarTodo(); C.ir('compra-nueva'); });
      return;
    }
    // El borrador de compra es de compras.js: si lo expone, se usa el suyo, con sus valores de fábrica.
    // Si no, esta copia (los mismos valores que compras.js tiene hoy).
    b = C.borradorCompra ? C.borradorCompra()
      : (b || (E.borradores.compra = { prov: prov, comp: 'Factura', serie: '', fecha: aISO(C.HOY), pago: pr.plazo ? 'credito' : 'contado', plazo: pr.plazo || 30, medio: 'transferencia', desde: 'banco', lineas: [], llego: 'no', llega: 3, sede: vistaR.sede !== 'todas' ? vistaR.sede : E.sesion.sede }));
    b.prov = prov;
    if (vistaR.sede !== 'todas') b.sede = vistaR.sede;
    var n = 0;
    fs.forEach(function (f) {
      var l = b.lineas.find(function (x) { return x.p === f.p.id; });
      if (!l) { l = { p: f.p.id, cant: {}, costo: f.p.costo }; b.lineas.push(l); }
      f.tallas.forEach(function (x) { l.cant[x.clave] = Math.max(+l.cant[x.clave] || 0, x.n); n += x.n; });
    });
    C.guardar(); C.ir('compra-nueva');
    C.aviso('Armamos la compra con ' + pr.nombre + ': ' + C.prendas(n) + '. Revise las cantidades y el costo antes de guardarla.', { icono: 'truck', ms: 8000 });
  }
  Object.assign(C.acciones, {
    'rp-sede': function (el) { vistaR.sede = el.dataset.valor; C.resolver(); },
    'rp-todo': function (el) { vistaR.todo = !!el.dataset.valor; C.resolver(); },
    'rp-semanas': function (el) { vistaR.semanas = +el.value; C.resolver(); },
    'rp-armar': function (el) { armarCompra(el.dataset.prov); },
    // Propuesta: el mismo pedido, pero como orden de compra (gestion.js). No mueve stock ni dinero.
    'rp-orden': function (el) {
      var prov = el.dataset.prov, semanas = vistaR.semanas || +C.regla('reponer-semanas'), lineas = [];
      filasReposicion(vistaR.sede, semanas).filter(function (f) { return f.prov === prov && f.pedir > 0; }).forEach(function (f) {
        var l = lineas.find(function (x) { return x.p === f.p.id; });
        if (!l) { l = { p: f.p.id, cant: {}, costo: f.p.costo }; lineas.push(l); }
        f.tallas.forEach(function (x) { l.cant[x.clave] = Math.max(+l.cant[x.clave] || 0, x.n); });
      });
      C.armarOrden({ prov: prov, sede: vistaR.sede, origen: 'reposicion', lineas: lineas });
    }
  });

  /* ======================== Propuesta: cupones, packs y certificados de regalo ========================
     No está en las olas 0 a 4: se tomó de la referencia (cuarta tanda). Ola sugerida: la 3, junto a las
     promociones y los vales. Vienen con la función «cupones» del plan (D.funcionCupones). Sin ella no
     aparecen: ni la pestaña, ni el botón, ni el tipo de promoción, ni el campo de la caja. Los planes se
     comparan en un solo lugar, Ajustes, «Su plan» (cambio del 8-dic-2026, a pedido de la fundadora). Lo
     que ya se registró queda: los certificados vendidos se ven en Vales y se canjean, porque ya se pagaron.
     - El cupón: un código que el cliente dice en la caja. Se escribe en el panel de «Usar un vale»
       (C.elegirVale) y la caja lo descuenta de las prendas que no tienen otra promoción (C.preciosCaja).
     - El pack: un tipo de promoción, «N prendas por S/ X». La caja lo aplica sola.
     - El certificado de regalo: un vale que se vende. Entra dinero, pero no es una venta: el comprobante
       sale cuando se canjea, por lo que se lleve. Propuesta: que lo confirme un contador. */
  function conCupones() { return C.tieneFuncion(D.funcionCupones); }
  /* Sin la función del plan, una pantalla de cupones abierta con su enlace directo (un marcador, una prueba
     gratis que terminó) dice qué es y desde qué plan viene: la página del plan del núcleo. Hace falta aquí
     porque las rutas «promocion-…» son de la función de las promociones (datos.js), y el núcleo no las cierra solo */
  function pantallaSinCupones() {
    C.pantallaSinPlan(D.funcionesPlan.find(function (x) { return x.id === D.funcionCupones; }), C.actual());
  }
  function esCert(v) { return !!v && !!v.origen && v.origen.tipo === 'certificado'; }
  function codigoCert(n) { return D.certificadoLetra + codigoVale(n).slice(1); }
  // A nombre de quién se ve un vale: el certificado de regalo es al portador, se ve para quién es
  function titularVale(v) { return esCert(v) && (!v.cliente || v.cliente === 'publico') ? 'Para ' + v.origen.para : C.cliente(v.cliente).nombre; }

  /* ---------- Los datos de ejemplo de esta propuesta ----------
     Dos cupones (uno vigente y uno vencido) con sus usos, un pack y un certificado de regalo sin usar.
     Se siembra lo que falte. Los usos van en ventas de la dueña (no gana comisión), en efectivo, a público
     general, sin promoción ni descuento y de antes de anteayer (los cierres de ayer y anteayer ya se contaron). */
  function sembrarTP(t, E) {
    t.tp = VERSION_TP;
    t.siguiente.cupon = t.siguiente.cupon || 1;
    t.siguiente.certificado = t.siguiente.certificado || 1001;
    if (!t.cupones) {
      t.cupones = [];
      var nuevo = function (o) {
        var cu = Object.assign({ id: 'CU-' + String(t.siguiente.cupon++).padStart(4, '0'), en: 'todo', minimo: 0, topeTotal: null, topeCliente: null, estado: 'activo', situacion: 'activo', quien: 'rq', historial: [] }, o);
        cu.historial.push({ fecha: cu.fecha, texto: 'Creó el cupón', quien: cu.quien });
        t.cupones.push(cu);
        return cu;
      };
      var usar = function (cu, n) {
        var tope = Math.min(cu.hasta, C.dia(-3, '23:59'));
        E.ventas.filter(function (v) {
          return v.vendedor === 'rq' && v.cliente === 'publico' && !v.anulada && !(v.devoluciones || []).length && !v.separacion && v.ejemplo !== 'fidelidad' &&
            v.cobros.length === 1 && v.cobros[0].medio === 'efectivo' && v.fecha >= cu.desde && v.fecha <= tope &&
            !v.lineas.some(function (l) { return l.promo || l.desc; }) && C.totalVenta(v) >= cu.minimo;
        }).sort(function (a, b) { return b.fecha - a.fecha; }).slice(0, n).forEach(function (v) {
          var base = C.totalVenta(v), desc = r2(cu.tipo === 'pct' ? base * cu.valor : Math.min(cu.valor, base)), resto = desc;
          v.lineas.forEach(function (l, i) {
            var parte = i === v.lineas.length - 1 ? resto : r2(desc * l.cant * l.precio / base);
            resto = r2(resto - parte);
            l.desc = r2((l.desc || 0) + parte);
            l.promo = { id: cu.id, t: 'Cupón ' + cu.codigo, antes: l.precio, desc: parte };
          });
          v.cobros[0].monto = r2(C.totalVenta(v));
          (v.historial = v.historial || []).push({ fecha: v.fecha, texto: 'La caja aplicó Cupón ' + cu.codigo, quien: v.vendedor });
        });
      };
      var verano = nuevo({ codigo: 'VERANO10', tipo: 'pct', valor: 0.1, minimo: 80, topeTotal: 100, desde: C.dia(-12, '00:00'), hasta: C.dia(24, '23:59'), fecha: C.dia(-13, '18:20') });
      verano.historial.push({ fecha: C.dia(-12, '09:05'), texto: 'Lo compartió por WhatsApp', quien: 'rq' });
      var aniversario = nuevo({ codigo: 'ANIVERSARIO', tipo: 'monto', valor: 20, minimo: 150, topeTotal: 50, desde: C.dia(-30, '00:00'), hasta: C.dia(-25, '23:59'), fecha: C.dia(-31, '19:10') });
      usar(verano, 2); usar(aniversario, 1);
    }
    if (!t.promos.some(function (pr) { return pr.tipo === D.tipoPack.id; })) {
      var creado = C.dia(-1, '18:30');
      t.promos.push({ id: 'P-' + String(t.siguiente.promo++).padStart(2, '0'), nombre: '3 polos por S/ 50', tipo: D.tipoPack.id, en: 'lista', productos: ['polo-basico'], cant: 3, precio: 50,
        desde: C.dia(0, '00:00'), hasta: C.dia(12, '23:59'), sedes: 'todas', situacion: 'activa', fecha: creado, quien: 'rq', historial: [{ fecha: creado, texto: 'Creó la promoción', quien: 'rq' }] });
    }
    if (!t.vales.some(esCert)) {
      var n = t.siguiente.certificado++, vendido = C.dia(-6, '17:25');
      t.vales.push({ id: D.certificadoLetra + '-' + n, codigo: codigoCert(n), cliente: 'publico', monto: 100, usos: [], fecha: vendido, vence: C.dia(C.regla('certificado-vigencia') - 6, '23:59'),
        origen: { tipo: 'certificado', para: 'Andrea Salas', de: 'Martín Salas', mensaje: '¡Feliz cumpleaños, hermana!', celular: '987 654 321' }, sede: 'gam',
        pagos: [{ medio: 'efectivo', monto: 100, fecha: vendido, tipo: 'certificado', quien: 'dr' }], situacion: 'vigente', quien: 'dr',
        historial: [{ fecha: vendido, texto: 'Vendió el certificado de regalo por ' + C.soles(100) + ', en efectivo', quien: 'dr' }] });
    }
  }

  /* ---------- El dinero del certificado ----------
     Entra el día que se vende y sale si se anula y se devuelve. No es una venta: no lleva comprobante. */
  var movsTP = C.movimientosDinero;
  C.movimientosDinero = function (desde) {
    var r = movsTP(desde), t = T();
    if (t) t.vales.forEach(function (v) {
      if (!esCert(v)) return;
      (v.pagos || []).forEach(function (pg) {
        if (pg.fecha < desde) return;
        r.push({ fecha: pg.fecha, lugar: C.lugarDe(pg.medio, pg.sede || v.sede), monto: pg.monto, tipo: pg.monto < 0 ? 'devolucion' : 'cobro',
          texto: (pg.monto < 0 ? 'Devolvió el certificado ' : 'Certificado de regalo ') + v.codigo, sub: 'Para ' + v.origen.para + ', ' + C.medio(pg.medio).nombre.toLowerCase(),
          ruta: 'vale-' + v.id, quien: pg.quien || v.quien });
      });
    });
    return r.sort(function (a, b) { return b.fecha - a.fecha; });
  };

  /* ---------- El cupón: buscarlo, contarlo y revisarlo ---------- */
  function cupon(id) { var t = T(); return t && t.cupones ? t.cupones.find(function (c) { return c.id === id; }) || null : null; }
  function normalCodigo(q) { return String(q || '').toUpperCase().replace(/[\s-]/g, ''); }
  // El cupón con ese código (sin importar mayúsculas, espacios ni guiones). Uno quitado de la lista ya no se encuentra.
  C.cuponPorCodigo = function (q) {
    var x = normalCodigo(q), t = T();
    if (!x || !t || !t.cupones) return null;
    return t.cupones.find(function (c) { return c.estado !== 'eliminado' && c.codigo === x; }) || null;
  };
  function enCupon(cu, p) { if (cu.en === 'todo') return true; var x = cu.en.split(':'); return x[0] === 'cat' ? p.cat === x[1] : p.id === x[1]; }
  // Cuántas veces se usó: las ventas que no se anularon y las separaciones vigentes que lo llevan
  function usosCupon(cu) {
    var r = { ventas: [], veces: 0, desc: 0, vendido: 0, porCliente: {} };
    C.E.ventas.forEach(function (v) {
      if (v.anulada) return;
      var d = 0, usa = false;
      v.lineas.forEach(function (l) { if (l.promo && l.promo.id === cu.id) { usa = true; d += l.promo.desc || 0; } });
      if (!usa) return;
      r.ventas.push({ v: v, desc: r2(d) }); r.veces++; r.desc += d; r.vendido += C.totalVenta(v);
      if (v.cliente && v.cliente !== 'publico') r.porCliente[v.cliente] = (r.porCliente[v.cliente] || 0) + 1;
    });
    T().separaciones.forEach(function (s) {
      if (s.venta || !vigente(s) || !s.lineas.some(function (l) { return l.promo && l.promo.id === cu.id; })) return;
      r.veces++;
      if (s.cliente && s.cliente !== 'publico') r.porCliente[s.cliente] = (r.porCliente[s.cliente] || 0) + 1;
    });
    r.desc = r2(r.desc); r.vendido = r2(r.vendido);
    return r;
  }
  function estadoCupon(cu, u) {
    var ms = C.ahora();
    if (cu.situacion === 'pausado') return { t: 'En pausa', tono: 'neutro', ic: 'pause', clave: 'pausado' };
    if (cu.situacion === 'terminado') return { t: 'Terminó el ' + C.fecha(cu.terminado || cu.hasta), tono: 'neutro', ic: 'circle-check', clave: 'terminado' };
    if (cu.hasta < ms) return { t: 'Venció el ' + C.fecha(cu.hasta), tono: 'neutro', ic: 'clock', clave: 'vencido' };
    if (cu.desde > ms) return { t: 'Empieza el ' + C.fecha(cu.desde), tono: 'neutro', ic: 'calendar', clave: 'programado' };
    u = u || usosCupon(cu);
    if (cu.topeTotal && u.veces >= cu.topeTotal) return { t: 'Se usó las ' + C.numero(cu.topeTotal) + ' veces', tono: 'neutro', ic: 'circle-check', clave: 'agotado' };
    return { t: 'Vigente, ' + C.cuando(cu.hasta, 'vence', 'venció'), tono: 'ok', ic: 'circle-check', clave: 'vigente' };
  }
  C.estadoCupon = function (cu) { return estadoCupon(cu); };
  function textoDescuento(cu) { return cu.tipo === 'pct' ? C.pct(cu.valor) : C.soles(cu.valor); }
  function textoEnCupon(en) { return en === 'todo' ? 'toda la tienda' : textoEn(en); }
  // «10 % menos en toda la tienda, en compras desde S/ 80.00»
  function textoCupon(cu) { return textoDescuento(cu) + ' menos en ' + textoEnCupon(cu.en) + (cu.minimo ? ', en compras desde ' + C.soles(cu.minimo) : ''); }
  function textoPorCliente(cu) { return cu.topeCliente ? C.cuenta(cu.topeCliente, 'vez', 'veces') + ' por cliente' : 'Sin límite por cliente'; }
  function textoUsos(cu, u) { return cu.topeTotal ? C.numero(u.veces) + ' de ' + C.numero(cu.topeTotal) : C.cuenta(u.veces, 'vez', 'veces'); }
  // ¿Se puede usar el cupón en estas líneas? Devuelve { error } o { lineas, base, desc }.
  // Propuesta: el cupón no se suma a una promoción ni a un descuento a mano; la compra mínima es la de toda la venta.
  function revisarCupon(cu, cliente, lineas) {
    // Un cupón que quedó en una venta a medio armar cuando el plan cambió: la caja lo quita. El aviso no
    // nombra planes, porque los planes se comparan solo en Ajustes
    if (!conCupones()) return { error: 'La caja ya no acepta cupones.' };
    var u = usosCupon(cu), k = estadoCupon(cu, u).clave;
    if (k === 'pausado') return { error: 'El cupón ' + cu.codigo + ' está en pausa.' };
    if (k === 'terminado') return { error: 'El cupón ' + cu.codigo + ' ya terminó.' };
    if (k === 'vencido') return { error: 'El cupón ' + cu.codigo + ' venció el ' + C.fecha(cu.hasta) + '.' };
    if (k === 'programado') return { error: 'El cupón ' + cu.codigo + ' empieza el ' + C.fecha(cu.desde) + '.' };
    if (k === 'agotado') return { error: 'El cupón ' + cu.codigo + ' ya se usó las ' + C.numero(cu.topeTotal) + ' veces que permite.' };
    if (cu.topeCliente) {
      if (!cliente || cliente === 'publico') return { error: 'Este cupón vale ' + C.cuenta(cu.topeCliente, 'vez', 'veces') + ' por cliente. Elija primero el cliente de la venta.' };
      if ((u.porCliente[cliente] || 0) >= cu.topeCliente) return { error: C.cliente(cliente).nombre + ' ya usó este cupón' + (cu.topeCliente > 1 ? ' las ' + cu.topeCliente + ' veces que permite' : '') + '.' };
    }
    var total = totalLineas(lineas);
    if (cu.minimo && total < cu.minimo - 0.004) return { error: 'La compra suma ' + C.soles(total) + '. El cupón pide desde ' + C.soles(cu.minimo) + '.' };
    var entran = lineas.filter(function (l) { return enCupon(cu, C.producto(l.p)); });
    if (!entran.length) return { error: 'El cupón es para ' + textoEnCupon(cu.en) + '. Ninguna prenda de esta venta entra.' };
    var libres = entran.filter(function (l) { return !l.manual && !l.promo && !l.desc && !l.descPromo; });
    if (!libres.length) return { error: 'Las prendas que entran ya tienen una promoción o un descuento. El cupón no se suma.' };
    var base = totalLineas(libres);
    return { lineas: libres, base: base, desc: r2(cu.tipo === 'pct' ? base * cu.valor : Math.min(cu.valor, base)) };
  }

  /* ---------- Precios: el pack y el cupón (C.preciosCaja los llama después de las otras promociones) ---------- */
  // Propuesta: entran al pack primero las prendas de mayor precio, que es lo que más le conviene al cliente.
  // Se aplica solo si sale más barato que como estaban (con su promoción o su precio por mayor).
  function aplicarPacks(lineas, sede) {
    if (!conCupones()) return;
    C.promosVigentes(sede).filter(function (pr) { return pr.tipo === D.tipoPack.id && pr.cant >= 2 && pr.precio > 0; }).forEach(function (pr) {
      var ls = lineas.filter(function (l) { return !l.manual && !l.desc && !l.descPromo && aplica(pr, C.producto(l.p)); });
      var unidades = [];
      ls.forEach(function (l) { for (var k = 0; k < l.cant; k++) unidades.push({ l: l, precio: l.precio }); });
      var packs = Math.floor(unidades.length / pr.cant);
      if (!packs) return;
      unidades.sort(function (a, b) { return b.precio - a.precio; });
      var dentro = unidades.slice(0, packs * pr.cant), antes = dentro.reduce(function (a, u) { return a + u.precio; }, 0);
      var ahorro = r2(antes - packs * pr.precio);
      if (ahorro <= 0.004) return;
      // El ahorro se reparte entre las líneas del pack según lo que costaban sus prendas
      var porLinea = [];
      dentro.forEach(function (u) {
        var x = porLinea.find(function (y) { return y.l === u.l; });
        if (!x) { x = { l: u.l, suma: 0 }; porLinea.push(x); }
        x.suma += u.precio;
      });
      var resto = ahorro;
      porLinea.forEach(function (x, i) {
        var l = x.l, parte = i === porLinea.length - 1 ? resto : r2(ahorro * x.suma / antes), tenia = l.cant * l.precio;
        resto = r2(resto - parte);
        l.precio = l.base; l.auto = l.base;
        l.descPromo = r2(l.cant * l.base - tenia + parte);
        l.promo = { id: pr.id, t: pr.nombre };
      });
    });
  }
  // El borrador de la caja, si estas líneas son suyas (la caja pasa sus líneas sin las prendas de regalo)
  function borradorDe(lineas) {
    var b = C.E && C.E.borradores ? C.E.borradores.venta : null;
    if (!b || !b.lineas) return null;
    if (!lineas.length) return b.lineas.every(function (l) { return l.regalo; }) ? b : null;
    return lineas.every(function (l) { return b.lineas.indexOf(l) >= 0; }) ? b : null;
  }
  function enCaja(lineas) {
    var b = borradorDe(lineas);
    if (!b) return;
    // El certificado de regalo es al portador: queda a nombre del cliente de la venta
    var v = b.vale ? C.vale(b.vale.id) : null;
    if (esCert(v) && v.cliente !== b.cliente) { v.cliente = b.cliente; C.guardar(); }
    if (!b.cupon) return;
    if (!b.lineas.length) { delete b.cupon; C.guardar(); return; }
    var cu = cupon(b.cupon.id), r = cu ? revisarCupon(cu, b.cliente, lineas) : { error: 'Ya no existe.' };
    if (r.error) {
      delete b.cupon; C.guardar();
      setTimeout(function () { C.aviso('Quitamos el cupón ' + (cu ? cu.codigo : '') + ' de la venta. ' + r.error, { icono: 'ticket', ms: 7000 }); }, 0);
      return;
    }
    var resto = r.desc;
    r.lineas.forEach(function (l, i) {
      var parte = i === r.lineas.length - 1 ? resto : r2(r.desc * lineaTotal(l) / r.base);
      resto = r2(resto - parte);
      l.descPromo = parte; l.promo = { id: cu.id, t: 'Cupón ' + cu.codigo };
    });
  }

  /* ---------- El cupón en el panel «Usar un vale» de la caja ---------- */
  function repintarCaja() { if (document.getElementById('pdv') && C.acciones['pdv-ver-venta']) C.acciones['pdv-ver-venta']({ dataset: { valor: '1' } }); }
  function cuponEnVentaHTML(cu, b) {
    var baja = r2(b.lineas.reduce(function (a, l) { return a + (l.promo && l.promo.id === cu.id ? l.descPromo || 0 : 0); }, 0));
    return '<div class="tp-cupon-venta">' + C.ic('ticket') + '<span><b>Cupón <span class="mono">' + e(cu.codigo) + '</span> en esta venta</b><span class="chico">Baja ' + C.soles(baja) + '.</span></span>' +
      '<button class="enlace chico" id="vl-sin-cupon">Quitar</button></div>';
  }
  // Cuánto bajaría el cupón en esta venta, sin usarlo todavía. Los precios de la venta quedan como estaban.
  function previaCupon(cu, b) {
    var antes = b.cupon, lineas = b.lineas.filter(function (l) { return !l.regalo; }), sede = C.E.sesion.sede;
    delete b.cupon;
    C.preciosCaja(lineas, sede);
    var r = revisarCupon(cu, b.cliente, lineas);
    if (antes) { b.cupon = antes; C.preciosCaja(lineas, sede); }
    return r;
  }
  function usarCupon(el, cu, b) {
    var antes = b.cupon, lineas = b.lineas.filter(function (l) { return !l.regalo; });
    delete b.cupon;
    C.preciosCaja(lineas, C.E.sesion.sede);
    var r = revisarCupon(cu, b.cliente, lineas);
    if (r.error) { if (antes) b.cupon = antes; errorEn(el, 'vl-codigo', r.error); return; }
    b.cupon = { id: cu.id };
    C.guardar(); C.cerrar(); repintarCaja();
    C.aviso('Se usa el cupón ' + cu.codigo + ': baja ' + C.soles(r.desc) + '.', { icono: 'ticket', boton: 'Deshacer', fn: function () {
      if (antes) b.cupon = antes; else delete b.cupon;
      C.guardar(); repintarCaja();
    } });
  }
  function quitarCupon(b) {
    var antes = b.cupon, cu = cupon(antes.id);
    delete b.cupon; C.guardar(); C.cerrar(); repintarCaja();
    C.aviso('Quitó el cupón ' + (cu ? cu.codigo : '') + ' de esta venta.', { icono: 'ticket', boton: 'Deshacer', fn: function () { b.cupon = antes; C.guardar(); repintarCaja(); } });
  }

  /* ---------- Certificados de regalo: vender, ver, imprimir, mandar y anular ----------
     Propuesta: no está en las olas 0 a 4. Se venden en Vales. Se canjean con «Usar un vale» en la caja. */
  function pagadoCert(v) { return r2((v.pagos || []).reduce(function (a, pg) { return a + pg.monto; }, 0)); }
  function crearCertificado(o, r) {
    var t = T(), n = t.siguiente.certificado++, ahora = C.ahora(), quien = C.E.sesion.persona;
    var v = { id: D.certificadoLetra + '-' + n, codigo: codigoCert(n), cliente: 'publico', monto: o.monto, usos: [], fecha: ahora, vence: C.dia(C.regla('certificado-vigencia'), '23:59'),
      origen: { tipo: 'certificado', para: o.para, de: o.de, mensaje: o.mensaje, celular: o.celular }, sede: C.E.sesion.sede,
      pagos: r.cobros.map(function (c) { var x = Object.assign({}, c, { tipo: 'certificado', quien: quien, fecha: c.fecha || ahora }); delete x.porConfirmar; return x; }),
      situacion: 'vigente', quien: quien, historial: [] };
    v.historial.push({ fecha: ahora, texto: 'Vendió el certificado de regalo por ' + C.soles(v.monto) + ', en ' + r.cobros.map(function (c) { return C.medio(c.medio).nombre.toLowerCase(); }).join(' y '), quien: quien });
    t.vales.push(v); C.guardar();
    return v;
  }
  function venderCertificado() {
    // Sin la función del plan el botón no sale (botonCert). Si el plan cambió con la pantalla abierta, se arma de nuevo, ya sin él
    if (!conCupones()) { C.resolver(); return; }
    var lim = D.certificadoLimites, vence = C.dia(C.regla('certificado-vigencia'), '23:59');
    C.panel({
      titulo: 'Vender un certificado de regalo',
      html: campo('cr-monto', 'Monto', '<input class="control control-monto" id="cr-monto" inputmode="decimal" autocomplete="off" data-foco placeholder="' + e(C.soles(0)) + '">', 'Desde ' + C.soles(lim.minimo) + ' hasta ' + C.soles(lim.maximo) + '.' + PROPUESTA) +
        '<div class="chips" role="group" aria-label="Montos de siempre">' + D.certificadoMontos.map(function (m) { return '<button class="chip" aria-pressed="false" data-cr-monto="' + m + '">' + C.soles(m) + '</button>'; }).join('') + '</div>' +
        '<div class="fila-campos">' +
          campo('cr-para', 'Para quién', '<input class="control" id="cr-para" autocomplete="off" maxlength="40" placeholder="Por ejemplo, Andrea">') +
          campo('cr-de', 'De parte de quién', '<input class="control" id="cr-de" autocomplete="off" maxlength="40" placeholder="Por ejemplo, Martín">') + '</div>' +
        campo('cr-mensaje', 'Mensaje, si quiere', '<input class="control" id="cr-mensaje" autocomplete="off" maxlength="80" placeholder="Por ejemplo, ¡Feliz cumpleaños!">', 'Sale impreso en el certificado.') +
        campo('cr-cel', 'Celular de quien lo recibe, si quiere', '<input class="control" id="cr-cel" inputmode="tel" autocomplete="off" placeholder="987 654 321">', 'Para mandárselo por WhatsApp.') +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Entra como dinero, no como venta: la boleta sale cuando se canjea. Vence el ' + C.fecha(vence) + '.' + PROPUESTA + ' Confírmelo con su contador.</span></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="cr-ok">' + C.ic('banknote') + 'Cobrar</button>',
      alMontar: function (el) {
        var monto = el.querySelector('#cr-monto'), ok = el.querySelector('#cr-ok');
        function boton() {
          var m = C.leerMonto(monto.value);
          ok.innerHTML = C.ic('banknote') + 'Cobrar' + (isNaN(m) || m <= 0 ? '' : ' ' + C.soles(m));
          el.querySelectorAll('[data-cr-monto]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.crMonto === r2(m))); });
        }
        monto.addEventListener('input', boton);
        el.addEventListener('click', function (ev) { var b = ev.target.closest('[data-cr-monto]'); if (b) { monto.value = String(b.dataset.crMonto); errorEn(el, 'cr-monto', ''); boton(); } });
        boton();
        ok.addEventListener('click', function () {
          var m = C.leerMonto(monto.value), val = function (id) { return el.querySelector('#' + id).value.trim(); };
          var para = val('cr-para'), de = val('cr-de'), mensaje = val('cr-mensaje'), cel = val('cr-cel');
          var mal = errorEn(el, 'cr-monto', isNaN(m) || m <= 0 ? 'Elija o escriba el monto del certificado.' : m < lim.minimo ? 'El monto más bajo es ' + C.soles(lim.minimo) + '.' : m > lim.maximo ? 'El monto más alto es ' + C.soles(lim.maximo) + '.' : '') ||
            errorEn(el, 'cr-para', !para ? 'Escriba para quién es el certificado.' : '') ||
            errorEn(el, 'cr-de', !de ? 'Escriba de parte de quién es.' : '') ||
            errorEn(el, 'cr-cel', cel && cel.replace(/\D/g, '').length < 7 ? 'Revise el celular: le faltan números.' : '');
          if (mal) return;
          m = r2(m);
          C.abrirCobro({ total: m, titulo: 'Cobrar el certificado de ' + C.soles(m), cliente: 'publico', quien: C.E.sesion.persona, sinCredito: true, alConfirmar: function (r) {
            var v = crearCertificado({ monto: m, para: para, de: de, mensaje: mensaje, celular: cel }, r), t = T(), n = +v.id.split('-')[1];
            C.ir('vale-' + v.id);
            C.aviso('Vendió el certificado ' + v.codigo + ' por ' + C.soles(m) + '.' + (r.vuelto > 0 ? ' Su vuelto: ' + C.soles(r.vuelto) + '.' : ''), { icono: 'ticket', boton: 'Deshacer', fn: function () {
              t.vales.splice(t.vales.indexOf(v), 1); if (t.siguiente.certificado === n + 1) t.siguiente.certificado = n; C.guardar(); C.ir('vales');
            } });
          } });
        });
      }
    });
  }
  // El certificado impreso: lo que se lleva quien lo regala
  function papelCert(v) {
    var o = v.origen, cod = barrasVale(v);
    return '<div class="papel vale-papel" aria-label="El certificado impreso"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="papel__cuerpo">' +
      '<div class="papel__neg"><div><b>' + e(C.negocio().nombre) + '</b><span class="suave chico" style="display:block">Para usar en la tienda</span></div>' +
        '<div class="papel__tipo"><b class="peso">Certificado de regalo</b><span class="suave chico" style="display:block">Del ' + C.fecha(v.fecha) + '</span></div></div>' +
      '<div class="tp-cert-para"><span><span class="suave chico">Para</span><b>' + e(o.para) + '</b></span><span><span class="suave chico">De parte de</span><b>' + e(o.de) + '</b></span></div>' +
      (o.mensaje ? '<p class="tp-cert-mensaje">«' + e(o.mensaje) + '»</p>' : '') +
      '<div class="vale-papel__saldo"><span class="medio chico">Vale por</span><b class="num">' + C.soles(C.saldoVale(v)) + '</b></div>' +
      '<div class="vale-papel__barras">' + C.barrasSVG(cod) + '<span class="mono">' + e(v.codigo) + '</span></div>' +
      '<p class="chico medio">Vence el ' + C.fecha(v.vence) + '. Se usa en una o en varias compras hasta gastar el saldo. No se cambia por dinero.</p>' +
    '</div></div>';
  }
  function fichaCert(v) {
    // Enviarlo, anularlo y usarlo en una venta es de quien vende: quien solo lee (el contador) lo ve y lo imprime
    var o = v.origen, est = C.estadoVale(v), ok = usable(v) && C.yoPuedo('vender');
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['vales', 'Vales'], tituloHTML: '<span class="mono" style="font-size:.9em">' + e(v.codigo) + '</span>',
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') + '<span class="medio">Certificado de regalo para ' + e(o.para) + ' por ' + C.soles(v.monto) + ', vendido el ' + C.fecha(v.fecha) + '.</span>',
        acciones: '<button class="btn btn-2" data-accion="vale-imprimir" data-id="' + e(v.id) + '">' + C.ic('printer') + 'Imprimir</button>' +
          (ok ? '<button class="btn btn-2" data-accion="vale-whatsapp" data-id="' + e(v.id) + '">' + C.ic('whatsapp') + 'Enviar</button>' : '') +
          (ok ? '<button class="btn-ico btn-mas" data-accion="vale-menu" data-id="' + e(v.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>' : '') +
          (ok ? '<button class="btn btn-principal" data-accion="vale-usar" data-id="' + e(v.id) + '">' + C.ic('store') + 'Usar en una venta</button>' : '') }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="cifras" aria-label="El saldo">' +
          '<div class="cifra"><span class="rotulo">Saldo</span><b>' + C.soles(C.saldoVale(v)) + '</b></div>' +
          '<div class="cifra"><span class="rotulo">Valía</span><b>' + C.soles(v.monto) + '</b></div>' +
          '<div class="cifra"><span class="rotulo">' + (v.vence < C.ahora() ? 'Venció' : 'Vence') + '</span><b>' + C.fecha(v.vence) + '</b></div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-cert-venta"><h2 id="t-cert-venta">Cómo se vendió</h2><div class="lista-simple">' +
          fila('user', 'Para ' + e(o.para), 'De parte de ' + e(o.de) + (o.celular ? '. Celular ' + e(o.celular) : '')) +
          (o.mensaje ? fila('message', 'Su mensaje', '«' + e(o.mensaje) + '»') : '') +
          (v.pagos || []).map(function (pg) {
            var m = C.medio(pg.medio);
            return fila(pg.monto < 0 ? 'undo' : m.icono || 'banknote', (pg.monto < 0 ? 'Devolvió ' : 'Pagó ') + C.soles(Math.abs(pg.monto)) + ' en ' + e(m.nombre.toLowerCase()),
              C.fecha(pg.fecha) + ', ' + C.hora(pg.fecha) + '. ' + (pg.monto < 0 ? 'Salió de ' : 'Entró a ') + e(C.lugar(C.lugarDe(pg.medio, pg.sede || v.sede)).nombre) + '. Lo hizo ' + e(C.persona(pg.quien || v.quien).corto));
          }).join('') + '</div>' +
          '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Entró como dinero, no como venta: no se emitió boleta. El comprobante sale cuando se canjea, por lo que se lleve.' + PROPUESTA + ' Confírmelo con su contador.</span></p>' +
        '</section>' +
        usosHTML(v) +
        historialHTML(v.historial) +
      '</div><aside class="pegado">' + papelCert(v) +
        // La regla gobierna los certificados que se venden. Sin la función del plan no se venden más, y la regla
        // no se ofrece: este certificado ya tiene su fecha, arriba
        (conCupones() ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Un certificado dura ' + e(textoRegla('certificado-vigencia')) + ' desde que se vende. Se cambia en Reglas de su tienda.' + PROPUESTA + '</span></p>' : '') +
      '</aside></div></div>';
    C.pantalla({ titulo: v.codigo, activo: 'vales', html: html });
  }
  function enviarCert(v) {
    var o = v.origen;
    var texto = C.llenarPlantilla(D.plantillasTienda.certificado, { para: o.para.split(' ')[0], de: o.de, monto: C.soles(C.saldoVale(v)), negocio: C.negocio().nombre, fecha: C.fecha(v.vence), codigo: v.codigo });
    C.panel({ titulo: 'Enviar el certificado', html: '<div class="campo"><label for="vw-texto">Mensaje</label><textarea class="control" id="vw-texto" rows="5">' + e(texto) + '</textarea></div>' +
        '<p class="medio chico">Se abre WhatsApp con el mensaje listo para ' + e(o.celular || 'quien lo recibe') + '. Usted lo envía.</p>',
      pie: '<button class="btn btn-principal" id="vw-ok">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>',
      alMontar: function (p) { p.querySelector('#vw-ok').addEventListener('click', function () {
        v.historial.push({ fecha: C.ahora(), texto: 'Lo envió por WhatsApp', quien: C.E.sesion.persona }); C.guardar(); C.cerrarTodo(); C.resolver();
        C.aviso('Listo. Quedó anotado en el historial del certificado.', { icono: 'whatsapp' });
      }); } });
  }
  // Anular: si nadie lo usó, se devuelve lo que pagó. Si ya se usó una parte, el saldo se pierde. Propuesta.
  function anularCert(v) {
    var usado = v.usos.some(function (u) { return !u.anulado; }), pg0 = v.pagos[0], devuelve = !usado && pg0 && pagadoCert(v) > 0;
    autorizarSiHace({ accion: 'anular el certificado ' + v.codigo + (devuelve ? ' y devolver ' + C.soles(v.monto) : ''), regla: 'vale-a-mano', alOk: function (aut) {
      var h = v.historial.length, np = v.pagos.length, ahora = C.ahora();
      v.situacion = 'anulado';
      if (devuelve) v.pagos.push({ medio: pg0.medio, monto: -v.monto, fecha: ahora, tipo: 'devolucion', sede: C.E.sesion.sede, quien: C.E.sesion.persona });
      v.historial.push({ fecha: ahora, texto: (devuelve ? 'Anuló el certificado y devolvió ' + C.soles(v.monto) + ' en ' + C.medio(pg0.medio).nombre.toLowerCase() : 'Anuló el certificado con ' + C.soles(C.saldoVale(v)) + ' de saldo') +
        (aut ? '. Autorizó ' + C.persona(aut).nombre : ''), quien: C.E.sesion.persona });
      C.guardar(); C.resolver();
      C.aviso('Anuló el certificado ' + v.codigo + (devuelve ? '. Devuelva ' + C.soles(v.monto) + ' en ' + C.medio(pg0.medio).nombre.toLowerCase() + '.' : '.'), { icono: 'ban', boton: 'Deshacer', fn: function () {
        v.situacion = 'vigente'; v.pagos.length = np; v.historial.length = h; C.guardar(); C.resolver();
      } });
    } });
  }
  function menuCert(el, v) {
    var usado = v.usos.some(function (u) { return !u.anulado; });
    C.menu(el, [
      { t: 'Imprimir', icono: 'printer', fn: function () { C.acciones['vale-imprimir'](el); } },
      '-',
      { t: usado ? 'Anular el certificado' : 'Anular y devolver ' + C.soles(v.monto), icono: usado ? 'ban' : 'undo', fn: function () { anularCert(v); } }
    ], 'der');
  }

  /* ---------- Cupones: una pestaña de Promociones ----------
     Propuesta: no está en las olas 0 a 4 (ola sugerida: la 3). Crear, pausar y terminar pide el permiso
     «promociones», como las promociones. Nada se borra: «Quitar de la lista» cambia su estado. */
  var vistaCu = { filtro: 'vigentes' }, nuevoCu = null;
  var FILTROS_CUPON = [['vigentes', 'Vigentes'], ['programados', 'Por empezar'], ['pausados', 'En pausa'], ['terminados', 'Terminados'], ['todos', 'Todos']];
  function enFiltroCupon(k, f) {
    return f === 'todos' || (f === 'vigentes' && k === 'vigente') || (f === 'programados' && k === 'programado') || (f === 'pausados' && k === 'pausado') ||
      (f === 'terminados' && (k === 'terminado' || k === 'vencido' || k === 'agotado'));
  }
  // Sin la función del plan no hay pestaña de cupones, y con una sola pestaña no hace falta la fila
  function pestanasPromos(activa) { return conCupones() ? C.pestanas('promos', [['promociones', 'Promociones'], ['cupones', 'Cupones']], activa) : ''; }
  C.acciones['pestana-promos'] = function (v) { C.ir(v === 'cupones' ? 'promocion-cupones' : 'promociones'); };
  // El cupón como lo ve su cliente
  function tarjetaCupon(cu) {
    return '<div class="papel tp-cupon" aria-label="El cupón"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="papel__cuerpo">' +
      '<span class="suave chico">' + e(C.negocio().nombre) + '</span>' +
      '<b class="tp-cupon__desc">' + (cu.valor > 0 ? e(textoDescuento(cu)) + ' menos' : 'Su descuento') + '</b>' +
      '<span class="medio chico">En ' + e(textoEnCupon(cu.en)) + (cu.minimo > 0 ? ', en compras desde ' + C.soles(cu.minimo) : '') + '.</span>' +
      '<span class="tp-cupon__codigo mono">' + e(cu.codigo || 'SUCODIGO') + '</span>' +
      '<span class="suave chico">' + (isNaN(cu.hasta) ? '' : 'Vale hasta el ' + C.fecha(cu.hasta) + '. ') + 'Dígalo en la caja.</span>' +
    '</div></div>';
  }
  C.ruta('promocion-cupones', function () {
    if (!conCupones()) { pantallaSinCupones(); return; }
    var puede = C.yoPuedo('promociones');
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Promociones', bajada: 'Un código que su cliente dice en la caja. Se escribe donde dice «Usar un vale».' + PROPUESTA,
        acciones: puede ? '<a class="btn btn-principal" href="#promocion-cupon-nuevo">' + C.ic('plus') + 'Crear cupón</a>' : '' }) +
      pestanasPromos('cupones') +
      '<div class="chips chips-desliza" id="cu-chips" role="group" aria-label="Qué cupones ver"></div><div id="cu-res"></div></div>';
    C.pantalla({ titulo: 'Cupones', activo: 'promociones', html: html });
    pintarCupones();
  });
  function pintarCupones() {
    var t = T(), puede = C.yoPuedo('promociones');
    var todos = t.cupones.filter(function (cu) { return cu.estado !== 'eliminado'; }).map(function (cu) { var u = usosCupon(cu); return { cu: cu, u: u, est: estadoCupon(cu, u) }; })
      .sort(function (a, b) { return b.cu.desde - a.cu.desde; });
    document.getElementById('cu-chips').innerHTML = FILTROS_CUPON.map(function (f) {
      return chip('cu-filtro', f[0], f[1], vistaCu.filtro === f[0], f[0] === 'todos' ? null : todos.filter(function (x) { return enFiltroCupon(x.est.clave, f[0]); }).length);
    }).join('');
    var lista = todos.filter(function (x) { return enFiltroCupon(x.est.clave, vistaCu.filtro); }), res = document.getElementById('cu-res');
    if (!lista.length) {
      res.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: 'ticket',
        titulo: { vigentes: 'No hay cupones vigentes', programados: 'Ningún cupón está por empezar', pausados: 'Ningún cupón está en pausa', terminados: 'Todavía no terminó ningún cupón', todos: 'Todavía no hay cupones' }[vistaCu.filtro],
        texto: 'Un cupón lleva su código, su descuento y sus fechas. Se comparte por WhatsApp y su cliente lo dice en la caja.',
        boton: puede ? '<a class="btn btn-2" href="#promocion-cupon-nuevo">' + C.ic('plus') + 'Crear cupón</a>' : '' }) + '</div>';
      return;
    }
    res.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cupón</th><th>Descuento</th><th>Fechas</th><th class="der">Se usó</th><th>Estado</th>' +
      (puede ? '<th><span class="oculto">Acciones</span></th>' : '') + '</tr></thead><tbody>' +
      lista.map(function (x) {
        var cu = x.cu;
        return '<tr class="clic" data-accion="cu-abrir" data-id="' + e(cu.id) + '"><td><div class="doble"><a class="fila-enlace mono" href="#promocion-cupon-' + e(cu.id) + '">' + e(cu.codigo) + '</a><span>' + e(textoPorCliente(cu)) + '</span></div></td>' +
          '<td style="min-width:200px"><div class="doble"><span style="color:var(--tinta)">' + e(textoDescuento(cu)) + ' en ' + e(textoEnCupon(cu.en)) + '</span><span>' + (cu.minimo ? 'Desde ' + C.soles(cu.minimo) : 'Sin compra mínima') + '</span></div></td>' +
          '<td style="min-width:150px">' + rangoFechas(cu.desde, cu.hasta) + '</td>' +
          '<td class="der"><div class="doble"><span class="num" style="color:var(--tinta)">' + e(textoUsos(cu, x.u)) + '</span><span class="num">' + (x.u.desc ? 'Bajó ' + C.soles(x.u.desc) : '') + '</span></div></td>' +
          '<td class="celda-estado">' + C.estadoHTML(x.est) + '</td>' +
          (puede ? '<td class="der"><button class="btn-ico btn-mas" data-accion="cu-menu" data-id="' + e(cu.id) + '" aria-haspopup="menu" aria-label="Más acciones del cupón ' + e(cu.codigo) + '">' + C.ic('ellipsis') + '</button></td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + lista.map(function (x) {
        var cu = x.cu;
        return '<a class="fila-movil" href="#promocion-cupon-' + e(cu.id) + '"><b class="fila-movil__titulo mono">' + e(cu.codigo) + '</b><b class="fila-movil__monto num">' + e(textoUsos(cu, x.u)) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(x.est) + '</span><span class="fila-movil__meta suave chico">' + e(textoDescuento(cu)) + ' en ' + e(textoEnCupon(cu.en)) + (cu.minimo ? ', desde ' + C.soles(cu.minimo) : '') + '</span></a>';
      }).join('') + '</div></div>';
  }
  // La ficha de un cupón: lo que dejó, cómo funciona, dónde se usó y su historial
  C.ruta(/^promocion-cupon-(CU-\d+)$/, function (id) {
    // Primero el plan y después lo demás, en el mismo orden que el núcleo (C.resolver). El cupón sigue guardado
    if (!conCupones()) { pantallaSinCupones(); return; }
    var cu = cupon(id);
    if (!cu || cu.estado === 'eliminado') { C.rutas['no-existe'](); return; }
    var u = usosCupon(cu), est = estadoCupon(cu, u), puede = C.yoPuedo('promociones'), vivo = est.clave === 'vigente' || est.clave === 'programado';
    var en = textoEnCupon(cu.en);
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['promocion-cupones', 'Cupones'], tituloHTML: '<span class="mono">' + e(cu.codigo) + '</span>',
        bajada: C.estadoHTML(est).replace('class="estado', 'style="font-size:16px;margin-right:8px" class="estado') + '<span class="medio">' + e(textoCupon(cu)) + '.</span>',
        acciones: (vivo ? '<button class="btn btn-2" data-accion="cu-compartir" data-id="' + e(cu.id) + '">' + C.ic('whatsapp') + 'Compartir</button>' : '') +
          (puede ? '<button class="btn-ico btn-mas" data-accion="cu-menu" data-id="' + e(cu.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>' : '') }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="cifras" aria-label="Lo que dejó">' +
          '<div class="cifra"><span class="rotulo">Se usó</span><b>' + e(textoUsos(cu, u)) + '</b></div>' +
          '<div class="cifra"><span class="rotulo">Bajó en total</span><b>' + C.soles(u.desc) + '</b></div>' +
          '<div class="cifra"><span class="rotulo">Se vendió con él</span><b>' + C.soles(u.vendido) + '</b></div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-cu-reglas"><h2 id="t-cu-reglas">Cómo funciona</h2><div class="lista-simple">' +
          fila('percent', 'Baja ' + e(textoDescuento(cu)), cu.tipo === 'pct' ? 'De lo que suman las prendas que entran' : 'De la compra, sin pasar lo que suman las prendas que entran') +
          fila('tag', 'En ' + e(en), 'No se suma a una promoción ni a un descuento a mano.' + PROPUESTA) +
          fila('banknote', cu.minimo ? 'En compras desde ' + C.soles(cu.minimo) : 'Sin compra mínima', cu.minimo ? 'Cuenta todo lo que suma la venta' : '') +
          fila('calendar', 'Del ' + C.fecha(cu.desde) + ' al ' + C.fecha(cu.hasta), '') +
          fila('users', cu.topeTotal ? C.cuenta(cu.topeTotal, 'vez', 'veces') + ' en total' : 'Sin límite en total', textoPorCliente(cu) + (cu.topeCliente ? '. La caja pide el cliente de la venta' : '')) +
        '</div></section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-cu-usos"><h2 id="t-cu-usos">Dónde se usó</h2>' +
          (u.ventas.length ? '<div class="lista-simple">' + u.ventas.slice().sort(function (a, b) { return b.v.fecha - a.v.fecha; }).map(function (x) {
            return '<div class="sep-pago">' + C.ic('receipt') + '<span style="flex:1"><a class="enlace mono" href="#venta-' + e(x.v.id) + '">' + e(x.v.id) + '</a>' +
              '<br><span class="suave chico">' + C.fecha(x.v.fecha) + ', ' + C.hora(x.v.fecha) + '. ' + e(C.cliente(x.v.cliente).nombre) + '. Vendió ' + C.soles(C.totalVenta(x.v)) + '</span></span>' +
              '<b class="num peso">−' + C.soles(x.desc) + '</b></div>';
          }).join('') + '</div>' : '<p class="medio">Todavía nadie lo usó. En la caja, toque «Usar un vale» y escriba el código.</p>') +
        '</section>' +
        historialHTML(cu.historial) +
      '</div><aside class="pegado">' + tarjetaCupon(cu) + '</aside></div></div>';
    C.pantalla({ titulo: cu.codigo, activo: 'promociones', html: html });
  });
  function cambiarCupon(cu, cambio, texto, aviso) {
    var antes = C.copia(cu), enFicha = location.hash === '#promocion-cupon-' + cu.id;
    cambio(cu);
    cu.historial.push({ fecha: C.ahora(), texto: texto, quien: C.E.sesion.persona });
    C.guardar();
    if (enFicha && cu.estado === 'eliminado') C.ir('promocion-cupones'); else C.resolver();
    C.aviso(aviso, { icono: 'ticket', boton: 'Deshacer', fn: function () {
      Object.keys(cu).forEach(function (k) { delete cu[k]; }); Object.assign(cu, antes); C.guardar();
      if (enFicha) C.ir('promocion-cupon-' + cu.id); else C.resolver();
    } });
  }
  function compartirCupon(cu) {
    var texto = C.llenarPlantilla(D.plantillasTienda.cupon, { negocio: C.negocio().nombre, codigo: cu.codigo, descuento: textoCupon(cu), fecha: C.fecha(cu.hasta) });
    C.panel({ titulo: 'Compartir el cupón', html: '<div class="campo"><label for="cw-texto">Mensaje</label><textarea class="control" id="cw-texto" rows="5">' + e(texto) + '</textarea></div>' +
        '<p class="medio chico">Se abre WhatsApp con el mensaje listo. Usted elige a quién se lo manda: un cliente, un grupo o su estado.</p>',
      pie: '<button class="btn btn-principal" id="cw-ok">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>',
      alMontar: function (p) { p.querySelector('#cw-ok').addEventListener('click', function () {
        cu.historial.push({ fecha: C.ahora(), texto: 'Lo compartió por WhatsApp', quien: C.E.sesion.persona }); C.guardar(); C.cerrarTodo(); C.resolver();
        C.aviso('Listo. Quedó anotado en el historial del cupón.', { icono: 'whatsapp' });
      }); } });
  }

  /* ---------- Crear un cupón ---------- */
  function borradorCupon() {
    if (!nuevoCu) nuevoCu = { codigo: '', tipo: 'pct', valor: '', minimo: '', en: 'todo', desde: aISO(C.HOY), hasta: aISO(C.HOY + D.cuponNuevo.dias * DIA), topeTotal: '', topeCliente: String(D.cuponNuevo.porCliente) };
    return nuevoCu;
  }
  function leerCupon(b) {
    var tope = function (x) { x = String(x || '').trim(); return x ? (/^\d+$/.test(x) ? parseInt(x, 10) : NaN) : null; };
    var valor = C.leerMonto(b.valor), minimo = String(b.minimo || '').trim() ? C.leerMonto(b.minimo) : 0;
    return { codigo: normalCodigo(b.codigo), tipo: b.tipo, valor: b.tipo === 'pct' ? r2(valor) / 100 : r2(valor), minimo: isNaN(minimo) ? NaN : r2(minimo), en: b.en,
      desde: b.desde ? deISO(b.desde) : NaN, hasta: b.hasta ? deISO(b.hasta) + DIA - 60000 : NaN, topeTotal: tope(b.topeTotal), topeCliente: tope(b.topeCliente) };
  }
  function opcionesCupon(sel) {
    return opt('todo', 'Toda la tienda', sel) +
      '<optgroup label="Categorías">' + D.categorias.map(function (c) { return opt('cat:' + c.id, c.nombre, sel); }).join('') + '</optgroup>' +
      '<optgroup label="Productos">' + C.E.productos.filter(function (p) { return p.activo; }).map(function (p) { return opt('p:' + p.id, p.nombre, sel); }).join('') + '</optgroup>';
  }
  C.ruta('promocion-cupon-nuevo', function () {
    // Primero el plan y después el rol, como en el núcleo (C.resolver)
    if (!conCupones()) { pantallaSinCupones(); return; }
    var enc = C.encabezado({ volver: ['promocion-cupones', 'Cupones'], titulo: 'Crear cupón' });
    if (!C.yoPuedo('promociones')) {
      C.pantalla({ titulo: 'Crear cupón', activo: 'promociones', html: '<div class="pagina">' + enc +
        '<div class="tabla-caja">' + C.vacio({ icono: 'lock', titulo: 'Crear cupones pide el permiso de las promociones', texto: 'Puede ver los cupones vigentes. Para crear uno, pídale el permiso a quien administra el negocio.' }) + '</div></div>' });
      return;
    }
    var b = borradorCupon(), cc = D.cuponCodigo;
    var html = '<div class="pagina">' + enc +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="t-cn1"><h2 id="t-cn1">El cupón</h2>' +
          campo('cn-codigo', 'Código', '<div class="control-ico">' + C.ic('ticket') + '<input class="control mono" id="cn-codigo" data-entrada="cn-campo" data-campo="codigo" value="' + e(b.codigo) + '" placeholder="Por ejemplo, VERANO10" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="' + cc.max + '"' + (b.codigo ? '' : ' data-foco') + '></div>',
            'De ' + cc.min + ' a ' + cc.max + ' letras o números, sin espacios. Es lo que su cliente dice en la caja.') +
          '<div class="campo"><span class="campo__rotulo" id="r-cn-tipo">Cómo baja</span><div class="segmento" role="radiogroup" aria-labelledby="r-cn-tipo">' +
            '<button role="radio" aria-checked="' + (b.tipo === 'pct') + '" data-accion="cn-tipo" data-valor="pct">Un porcentaje</button>' +
            '<button role="radio" aria-checked="' + (b.tipo === 'monto') + '" data-accion="cn-tipo" data-valor="monto">Unos soles</button></div></div>' +
          '<div id="cn-valor-campo"></div>' +
          '<div class="fila-campos">' +
            campo('cn-minimo', 'Desde cuánto se compra', '<span class="control-pct"><span>S/</span><input class="control mono" id="cn-minimo" inputmode="decimal" data-entrada="cn-campo" data-campo="minimo" value="' + e(b.minimo) + '" placeholder="0.00"></span>', 'Vacío: sin compra mínima.') +
            campo('cn-en', 'En qué prendas', '<select class="control" id="cn-en" data-cambio="cn-campo" data-campo="en">' + opcionesCupon(b.en) + '</select>') +
          '</div>' +
        '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-cn2"><h2 id="t-cn2">Hasta cuándo y cuántas veces</h2>' +
          '<div class="fila-campos">' +
            campo('cn-desde', 'Desde', '<input class="control" type="date" id="cn-desde" data-cambio="cn-campo" data-campo="desde" value="' + e(b.desde) + '" min="' + aISO(C.HOY) + '">') +
            campo('cn-hasta', 'Hasta', '<input class="control" type="date" id="cn-hasta" data-cambio="cn-campo" data-campo="hasta" value="' + e(b.hasta) + '" min="' + aISO(C.HOY) + '">') + '</div>' +
          '<div class="fila-campos">' +
            campo('cn-total', 'Cuántas veces en total', '<input class="control mono" id="cn-total" inputmode="numeric" data-entrada="cn-campo" data-campo="topeTotal" value="' + e(b.topeTotal) + '" placeholder="Sin límite">', 'Vacío: sin límite.') +
            campo('cn-cliente', 'Cuántas veces por cliente', '<input class="control mono" id="cn-cliente" inputmode="numeric" data-entrada="cn-campo" data-campo="topeCliente" value="' + e(b.topeCliente) + '" placeholder="Sin límite">', 'Con un límite, la caja pide el cliente de la venta.' + PROPUESTA) +
          '</div>' +
        '</section>' +
      '</div><aside class="pegado">' +
        '<section class="tarjeta bloque" aria-labelledby="t-cn3"><h2 id="t-cn3">Así lo ve su cliente</h2><div id="cn-previa" class="bloque"></div></section>' +
        '<button class="btn btn-principal btn-ancho" data-accion="cn-guardar">' + C.ic('check') + 'Crear cupón</button>' +
      '</aside></div></div>';
    C.pantalla({ titulo: 'Crear cupón', activo: 'promociones', html: html });
    pintarValorCupon(); pintarPreviaCupon();
  });
  function pintarValorCupon() {
    var b = borradorCupon(), cont = document.getElementById('cn-valor-campo');
    if (!cont) return;
    cont.innerHTML = b.tipo === 'pct'
      ? campo('cn-valor', 'Cuánto baja', '<span class="control-pct"><input class="control mono" id="cn-valor" inputmode="decimal" data-entrada="cn-campo" data-campo="valor" value="' + e(b.valor) + '" placeholder="10"><span>%</span></span>', 'De lo que suman las prendas que entran.')
      : campo('cn-valor', 'Cuánto baja', '<span class="control-pct"><span>S/</span><input class="control mono" id="cn-valor" inputmode="decimal" data-entrada="cn-campo" data-campo="valor" value="' + e(b.valor) + '" placeholder="20.00"></span>', 'De una vez, en la compra.');
  }
  function pintarPreviaCupon() {
    var b = borradorCupon(), cont = document.getElementById('cn-previa');
    if (!cont) return;
    var cu = leerCupon(b), h = tarjetaCupon(cu);
    if (cu.valor > 0) {
      var ej = Math.max(100, cu.minimo || 0), baja = r2(cu.tipo === 'pct' ? ej * cu.valor : Math.min(cu.valor, ej));
      h += '<div class="ganancia">' + C.ic('ticket') + '<span>Una compra de ' + C.soles(ej) + ' baja ' + C.soles(baja) + ' y paga ' + C.soles(ej - baja) + '.</span></div>';
    }
    h += '<p class="suave chico">No se suma a una promoción: baja solo las prendas que no tienen otra.' + PROPUESTA + '</p>';
    cont.innerHTML = h;
  }

  /* ---------- Las acciones de esta propuesta ---------- */
  Object.assign(C.acciones, {
    'cu-filtro': function (el) { vistaCu.filtro = el.dataset.valor; pintarCupones(); },
    'cu-abrir': function (el, ev) { if (ev && ev.target.closest('a, button')) return; C.ir('promocion-cupon-' + el.dataset.id); },
    'cu-compartir': function (el) { compartirCupon(cupon(el.dataset.id)); },
    'cu-menu': function (el) {
      var cu = cupon(el.dataset.id), k = estadoCupon(cu).clave, items = [];
      if (k === 'vigente' || k === 'programado') {
        items.push({ t: 'Poner en pausa', icono: 'pause', fn: function () { cambiarCupon(cu, function (x) { x.situacion = 'pausado'; }, 'Lo puso en pausa', 'Puso en pausa el cupón ' + cu.codigo + '. La caja ya no lo acepta.'); } });
        items.push({ t: 'Terminarlo ahora', icono: 'circle-check', fn: function () { cambiarCupon(cu, function (x) { x.situacion = 'terminado'; x.terminado = C.ahora(); }, 'Lo terminó antes de su fecha', 'Terminó el cupón ' + cu.codigo + '.'); } });
      }
      if (k === 'pausado') items.push({ t: 'Seguir con el cupón', icono: 'play', fn: function () { cambiarCupon(cu, function (x) { x.situacion = 'activo'; }, 'Lo sacó de la pausa', 'El cupón ' + cu.codigo + ' vuelve a la caja.'); } });
      if (k === 'vigente' || k === 'programado') items.push({ t: 'Compartir por WhatsApp', icono: 'whatsapp', fn: function () { compartirCupon(cu); } });
      items.push({ t: 'Hacer una copia', icono: 'copy', fn: function () {
        nuevoCu = { codigo: '', tipo: cu.tipo, valor: String(cu.tipo === 'pct' ? r2(cu.valor * 100) : cu.valor), minimo: cu.minimo ? String(cu.minimo) : '', en: cu.en,
          desde: aISO(C.HOY), hasta: aISO(C.HOY + Math.max(1, Math.round((cu.hasta - cu.desde) / DIA) - 1) * DIA), topeTotal: cu.topeTotal ? String(cu.topeTotal) : '', topeCliente: cu.topeCliente ? String(cu.topeCliente) : '' };
        C.ir('promocion-cupon-nuevo');
      } });
      if (k === 'terminado' || k === 'vencido' || k === 'agotado') items.push('-', { t: 'Quitar de la lista', icono: 'x', fn: function () { cambiarCupon(cu, function (x) { x.estado = 'eliminado'; }, 'Lo quitó de la lista', 'Quitó el cupón ' + cu.codigo + ' de la lista.'); } });
      C.menu(el, items, 'der');
    },
    'cn-campo': function (el) {
      var b = borradorCupon();
      if (el.dataset.campo === 'codigo') { var limpio = el.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (limpio !== el.value) el.value = limpio; }
      b[el.dataset.campo] = el.value;
      errorEn(document, el.id, '');
      pintarPreviaCupon();
    },
    'cn-tipo': function (el) {
      var b = borradorCupon();
      b.tipo = el.dataset.valor; b.valor = '';
      el.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]').forEach(function (x) { x.setAttribute('aria-checked', String(x === el)); });
      pintarValorCupon(); pintarPreviaCupon();
    },
    'cn-guardar': function () {
      var b = borradorCupon(), cu = leerCupon(b), raiz = document.querySelector('.pagina'), t = T(), cc = D.cuponCodigo;
      var repetido = t.cupones.some(function (x) { return x.estado !== 'eliminado' && x.codigo === cu.codigo; }), deVale = !!C.valePorCodigo(cu.codigo);
      if (errorEn(raiz, 'cn-codigo', !cu.codigo ? 'Escriba el código, por ejemplo VERANO10.' : cu.codigo.length < cc.min || cu.codigo.length > cc.max ? 'El código lleva de ' + cc.min + ' a ' + cc.max + ' letras o números.' :
        repetido ? 'Ya hay un cupón ' + cu.codigo + '. Use otro código.' : deVale ? 'Ese código es de un vale. Use otro.' : '')) return;
      if (errorEn(raiz, 'cn-valor', cu.tipo === 'pct' ? (!(cu.valor > 0) ? 'Escriba cuánto baja, por ejemplo 10.' : cu.valor > D.promoTopePct ? 'El descuento más alto es ' + C.pct(D.promoTopePct) + '.' : '')
        : (!(cu.valor > 0) ? 'Escriba cuánto baja, en soles.' : cu.minimo > 0 && cu.valor >= cu.minimo ? 'Tiene que ser menos que la compra mínima, ' + C.soles(cu.minimo) + '.' : ''))) return;
      if (errorEn(raiz, 'cn-minimo', isNaN(cu.minimo) || cu.minimo < 0 ? 'Escriba la compra mínima en soles, o déjelo vacío.' : '')) return;
      if (errorEn(raiz, 'cn-desde', isNaN(cu.desde) ? 'Elija desde qué día.' : '')) return;
      if (errorEn(raiz, 'cn-hasta', isNaN(cu.hasta) ? 'Elija hasta qué día.' : cu.hasta < cu.desde ? 'Tiene que ser el mismo día o después del inicio.' : cu.hasta < C.ahora() ? 'Tiene que ser hoy o después.' : '')) return;
      if (errorEn(raiz, 'cn-total', cu.topeTotal !== null && !(cu.topeTotal >= 1) ? 'Escriba un número entero, o déjelo vacío.' : '')) return;
      if (errorEn(raiz, 'cn-cliente', cu.topeCliente !== null && !(cu.topeCliente >= 1) ? 'Escriba un número entero, o déjelo vacío.' : cu.topeTotal && cu.topeCliente > cu.topeTotal ? 'No puede pasar las veces en total.' : '')) return;
      var n = t.siguiente.cupon++, ahora = C.ahora(), quien = C.E.sesion.persona;
      var nuevo = Object.assign({ id: 'CU-' + String(n).padStart(4, '0') }, cu, { estado: 'activo', situacion: 'activo', fecha: ahora, quien: quien, historial: [{ fecha: ahora, texto: 'Creó el cupón', quien: quien }] });
      t.cupones.push(nuevo); nuevoCu = null; C.guardar();
      var prog = estadoCupon(nuevo).clave === 'programado';
      C.ir('promocion-cupon-' + nuevo.id);
      C.aviso('Creó el cupón ' + nuevo.codigo + '. ' + (prog ? 'Se puede usar desde el ' + C.fecha(nuevo.desde) + '.' : 'Ya se puede usar en la caja.'), { icono: 'ticket', boton: 'Deshacer', fn: function () {
        t.cupones.splice(t.cupones.indexOf(nuevo), 1); if (t.siguiente.cupon === n + 1) t.siguiente.cupon = n; C.guardar(); C.ir('promocion-cupones');
      } });
    },
    'cert-vender': function () { venderCertificado(); },
    'prn-pack-prod': function (el) {
      var b = borradorPromo(), id = el.dataset.valor, i = b.productos.indexOf(id);
      if (i >= 0) b.productos.splice(i, 1); else b.productos.push(id);
      el.setAttribute('aria-pressed', String(i < 0));
      var m = document.getElementById('prn-prods-msg'); if (m) m.innerHTML = '';
      pintarPreviaPromo();
    }
  });
  // Lo que pide cada acción nueva (el núcleo quita el botón a quien no puede)
  Object.assign(D.permisosAcciones, { 'cu-menu': 'promociones', 'cn-guardar': 'promociones', 'cu-compartir': { alguno: ['promociones', 'vender'] }, 'cert-vender': 'vender' });
  /* Crear un cupón es una pantalla restringida: sin el permiso, el núcleo muestra su candado y quita el botón que lleva ahí.
     Sin la función del plan no pide nada: así manda la página del plan (pantallaSinCupones), que va antes que el rol
     en el núcleo, y no la del rol, que llevaría a los cupones con «Ver los cupones» */
  Object.assign(D.permisosRutas, {
    'promocion-cupon-nuevo': { get pide() { return conCupones() ? 'promociones' : null; }, titulo: 'Crear cupón', activo: 'promociones', volver: ['promocion-cupones', 'Cupones'],
      texto: 'Puede ver los cupones y cuánto se usó cada uno.', boton: ['promocion-cupones', 'Ver los cupones'] }
  });
  // Para otros módulos (va como parche en el informe): si una promoción entra en un producto, y su texto
  C.promoAplica = function (pr, p) { return aplica(pr, p); };
  C.textoPromo = function (pr) { return textoPromo(pr); };
})();
