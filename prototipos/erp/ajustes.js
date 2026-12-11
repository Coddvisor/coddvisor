/* Coddvisor ERP, maqueta: ajustes, ayuda y privacidad.
   Lo que el negocio cambia aquí es un dato: el sistema real lo guarda en su
   tabla, con quién y cuándo lo cambió. Los textos de privacidad salen del
   catálogo sistema/diseno/textos/es-PE.json (privacidad.*, versión 2026-11-29). */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;

  /* ---------- Datos de Ajustes: en el sistema salen de sus tablas ---------- */
  Object.assign(window.MAQUETA, {
    // El medio con que se cuenta la caja al cerrarla: es el único que no se desactiva (RF-CAJ-01 y RF-CAJ-04)
    medioDeCaja: 'efectivo',
    // Los tipos de medio de cobro que una tienda agrega (RF-CAJ-01). «ej»: un nombre de ejemplo.
    // «operacion»: pide el número de operación al cobrar (RF-VEN-06). «lugar»: a qué tipo de lugar suele caer.
    tiposMedio: [
      { id: 'billetera', t: 'Billetera', d: 'Le pagan desde el celular a su número o con un código QR, como con Yape o Plin.', ej: 'Billetera del banco', icono: 'smartphone', operacion: true, lugar: 'billetera' },
      { id: 'tarjeta', t: 'Tarjeta', d: 'Le pagan con tarjeta, en un lector o con un enlace de pago.', ej: 'Tarjeta con enlace de pago', icono: 'credit-card', lugar: 'banco' },
      { id: 'deposito', t: 'Depósito', d: 'El cliente deposita o transfiere a una cuenta suya.', ej: 'Depósito en agente', icono: 'landmark', operacion: true, lugar: 'banco' },
      { id: 'otro', t: 'Otro', d: 'Cualquier otra forma en que le paguen.', ej: 'Cheque', icono: 'wallet', lugar: 'caja' }
    ],
    // Los lugares donde cae el dinero y que no son una caja (RF-CAJ-01): una cuenta o un aplicativo.
    // «cuenta»: lleva un número de cuenta, que nunca se escribe completo. «nota»: qué anotar para reconocerlo.
    tiposLugar: [
      { id: 'banco', t: 'Cuenta de banco', nombre: 'Cuenta de ahorros', detalle: 'cuenta terminada en 4821', icono: 'landmark', cuenta: true, nota: 'No escriba el número completo de la cuenta: basta con los últimos cuatro.' },
      { id: 'billetera', t: 'Billetera o aplicativo', nombre: 'Billetera del negocio', detalle: 'celular 987 000 999', icono: 'smartphone', nota: 'El celular al que le pagan, o lo que le sirva para distinguirlo.' }
    ],
    // Qué comprobantes entrega cada régimen (RF-TRI-02). Es un dato de la ley, aquí de ejemplo: lo confirma el tributarista.
    emiteRegimen: { 'Nuevo RUS': ['boleta'], 'Régimen Especial (RER)': ['boleta', 'factura'], 'Régimen MYPE Tributario': ['boleta', 'factura'], 'Régimen General': ['boleta', 'factura'] },
    // La historia de la situación tributaria del negocio de ejemplo (RF-TRI-02): cada una con la fecha desde
    // la que rige y el día en que se anotó. «regimen» vacío: todavía sin RUC. Fechas: año, mes (desde 0) y día.
    situacionesAMano: [
      { regimen: null, rige: [2025, 9, 30], anotado: [2025, 9, 30], quien: 'rq' },
      { regimen: 'Nuevo RUS', rige: [2026, 0, 1], anotado: [2025, 11, 28], quien: 'rq' },
      { regimen: 'Régimen MYPE Tributario', rige: [2026, 6, 1], anotado: [2026, 5, 25], quien: 'jq' }
    ]
  });

  /* ---------- Lo cambiado en Ajustes se pone encima de los datos de ejemplo ---------- */
  var ORIGINAL = { pocoStock: D.pocoStock, medios: C.copia(D.medios), lugares: C.copia(D.lugaresDinero), sedes: C.copia(D.sedes) };
  // Los objetos de ejemplo, tal como llegaron: las listas se rearman con ellos mismos
  var PROPIOS = { medios: D.medios.slice(), lugaresDinero: D.lugaresDinero.slice(), sedes: D.sedes.slice(), cajas: D.cajas.slice() };
  // Todos los medios de cobro, también los desactivados. D.medios lleva solo los que se ofrecen al cobrar
  var MEDIOS = D.medios.slice();
  function cambios() { var E = C.E; return E.cambiosAjustes || (E.cambiosAjustes = { medios: {}, lugares: {}, sedes: {} }); }
  function rearmar(lista, items) { lista.length = 0; items.forEach(function (x) { lista.push(x); }); }
  function aplicar() {
    var E = C.E;
    if (!E) return;
    var x = cambios();
    D.pocoStock = E.pocoStock != null ? E.pocoStock : ORIGINAL.pocoStock;
    // Se reemplaza el contenido y no el objeto: las pantallas guardan referencias a él
    [['medios', 'medios'], ['lugaresDinero', 'lugares'], ['sedes', 'sedes']].forEach(function (par) {
      ORIGINAL[par[1]].forEach(function (o, i) {
        var obj = PROPIOS[par[0]][i];
        Object.keys(obj).forEach(function (k) { delete obj[k]; });
        Object.assign(obj, C.copia(o), x[par[1]][o.id] || {});
      });
    });
    // Lo que el negocio agregó en Ajustes se suma a las listas de ejemplo: otra caja en una sede
    // (RF-NEG-03), un medio de cobro o un lugar donde cae el dinero (RF-CAJ-01)
    var mas = function (lista, clave) { return (lista || []).map(function (o) { return Object.assign(C.copia(o), x[clave][o.id] || {}); }); };
    var esCaja = function (l) { return l.tipo === 'caja'; }, modelo = PROPIOS.lugaresDinero.filter(esCaja)[0] || {};
    var cajas = (E.cajasNuevas || []).map(function (c) { return C.copia(c); });
    rearmar(D.cajas, PROPIOS.cajas.concat(cajas));
    rearmar(D.lugaresDinero, PROPIOS.lugaresDinero.filter(esCaja)
      .concat(cajas.map(function (c) { return { id: c.id, nombre: c.nombre, saldo: 0, icono: modelo.icono, tipo: modelo.tipo }; }))
      .concat(PROPIOS.lugaresDinero.filter(function (l) { return !esCaja(l); }), mas(E.lugaresNuevos, 'lugares')));
    // Un medio desactivado no se borra: deja de ofrecerse al cobrar y lo ya cobrado lo sigue nombrando
    MEDIOS = PROPIOS.medios.concat(mas(E.mediosNuevos, 'medios'));
    rearmar(D.medios, MEDIOS.filter(function (m) { return m.estado !== 'inactivo'; }));
  }
  ['cargar', 'reiniciar', 'restaurar'].forEach(function (n) {
    var base = C[n];
    C[n] = function () { var r = base.apply(C, arguments); aplicar(); return r; };
  });
  // C.medio sigue devolviendo lo mismo, y también encuentra un medio desactivado
  var medioActivo = C.medio;
  C.medio = function (id) { return MEDIOS.find(function (m) { return m.id === id; }) || medioActivo(id); };
  // Para las pantallas que suman lo ya cobrado: todos los medios, también los desactivados
  C.mediosTodos = function () { return MEDIOS.slice(); };
  // Después de un cambio, la pantalla se vuelve a pintar sin subir al inicio
  function repintar() {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0;
    C.resolver();
    c = document.getElementById('contenido'); if (c) c.scrollTop = y;
  }

  // Cada cambio queda anotado con quién y cuándo
  function historial() {
    var E = C.E;
    if (!E.historialAjustes) E.historialAjustes = [
      { fecha: C.dia(-3, '18:20'), quien: 'rq', texto: 'Cambió el mensaje para recordar un cobro', icono: 'message' },
      { fecha: C.dia(-120, '09:40'), quien: 'rq', texto: 'Conectó el celular de la tienda a la caja de Los Olivos', icono: 'smartphone' }
    ];
    return E.historialAjustes;
  }
  function anotar(texto, icono) { historial().unshift({ fecha: C.ahora(), quien: C.E.sesion.persona, texto: texto, icono: icono || 'pencil' }); }
  // Otros módulos (Campos a su medida, Sus documentos) anotan aquí sus cambios, aunque nadie haya abierto Ajustes todavía
  C.anotarAjuste = anotar;
  // Cambiar ajustes y reglas es solo del dueño (RF-NEG-05): el contador y el encargado los leen
  function puedeCambiar() { return C.yoPuedo('ajustes'); }
  // Atar un aparato a una caja o desconectarlo (RF-NEG-08): quien tiene el permiso, en sus sedes
  function puedeAparato(sede) {
    var m = C.miembro(C.E.sesion.persona);
    return C.yoPuedo('aparato') && !!m && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0);
  }
  function soloVer() {
    return puedeCambiar() ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Solo quien es dueño del negocio cambia esto. Usted puede verlo.</span></p>';
  }
  function campo(id, rotulo, control, nota) {
    return '<div class="campo"><label for="' + id + '">' + e(rotulo) + '</label>' + control + (nota ? '<p class="campo__nota">' + nota + '</p>' : '') + '<div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div></div>';
  }
  function errorEn(raiz, id, txt) {
    var c = raiz.querySelector('#' + id), m = raiz.querySelector('#' + id + '-msg');
    if (c) c.setAttribute('aria-invalid', String(!!txt));
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    return !!txt;
  }
  function fila(ic, titulo, texto, extra, cls) {
    return '<div class="fila-ajuste' + (cls ? ' ' + cls : '') + '"><span class="tarea__ico">' + C.ic(ic) + '</span><span class="fila-ajuste__texto"><b>' + titulo + '</b>' +
      (texto ? '<span class="suave chico">' + texto + '</span>' : '') + '</span>' + (extra ? '<span class="fila-ajuste__fin">' + extra + '</span>' : '') + '</div>';
  }
  function opciones(lista, sel) { return lista.map(function (x) { return '<option' + (x === sel ? ' selected' : '') + '>' + e(x) + '</option>'; }).join(''); }

  /* ---------- Ajustes: un índice que dice cómo está cada cosa ---------- */
  C.ruta('ajustes', function () {
    var E = C.E, nd = E.negocioDatos, eq = E.equipo, S = E.soporte;
    var activas = eq.filter(function (m) { return m.situacion === 'activa'; }).length, pendientes = eq.filter(function (m) { return m.situacion === 'pendiente'; }).length;
    var tarjeta = function (h, ic, t, txt, est) {
      return '<a class="tarjeta ajuste" href="#' + h + '"><span class="tarea__ico">' + C.ic(ic) + '</span><span class="ajuste__texto"><b>' + e(t) + '</b><span class="medio chico">' + txt + '</span>' +
        (est ? C.estadoHTML(est) : '') + '</span>' + C.ic('chevron-right', 'ic-16 ajuste__chev') + '</a>';
    };
    // Un grupo que se quedó sin tarjetas no se dibuja, ni su título
    var grupo = function (t, html) { return html ? '<section class="bloque"><h2>' + e(t) + '</h2><div class="ajustes">' + html + '</div></section>' : ''; };
    /* Lo que el negocio arma a su gusto (propuesta). Cada tarjeta sale si su pantalla existe, su plan la trae
       y su módulo está prendido. Lo que el plan no trae no se ofrece, ni con candado: los planes se comparan
       solo en «Su plan» (cambio del 8-dic-2026, a pedido de la fundadora) */
    var medida = [['ajustes-campos', 'sliders', 'Campos a su medida', 'Sus propios datos en productos, clientes y ventas.'],
      ['ajustes-plantillas', 'file-text', 'Sus documentos', 'Su logo, sus colores y sus textos en cada documento que entrega.'],
      ['automatizaciones', 'refresh', 'Automatizaciones', 'Tareas que se hacen solas: recordar un cobro, avisar el poco stock o mandarle el resumen del día.'],
      ['integraciones', 'plug', 'Integraciones', 'Conecte Coddvisor con su contador, sus hojas de cálculo y otros sistemas.']]
      .filter(function (x) { return C.existeRuta(x[0]) && !C.rutaSinPlan(x[0]) && !C.moduloApagado(x[0]); })
      .map(function (x) { return tarjeta(x[0], x[1], x[2], x[3]); }).join('');
    var estSoporte = S.acceso && S.acceso.hasta > C.ahora() ? { t: 'Soporte puede entrar hasta el ' + C.fecha(S.acceso.hasta) + ', ' + C.hora(S.acceso.hasta), tono: 'aviso', ic: 'headset' }
      : S.pedido ? { t: 'Le piden permiso para revisar', tono: 'aviso', ic: 'alert' } : null;
    var mediosTxt = C.cuenta(D.medios.length, 'medio de cobro', 'medios de cobro') + ' y ' + C.cuenta(D.lugaresDinero.length, 'lugar', 'lugares') + ' donde guarda su dinero.';
    // Sin aparato: el que se marcó como perdido y la caja recién agregada que todavía no conecta el suyo (RF-NEG-03)
    var sinAparato = D.cajas.filter(function (c) { return (E.cajasPerdidas || {})[c.id] || (!c.aparato && !(E.cajasAparato || {})[c.id]); }).length;
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ titulo: 'Ajustes', bajada: 'Lo que puede cambiar de ' + e(C.negocio().nombre) + '. Cada cambio queda anotado con quién lo hizo y cuándo.' }) + soloVer() +
      grupo('Su negocio',
        tarjeta('ajustes-negocio', 'store', 'Su negocio', e(nd.nombre) + (nd.ruc ? ', RUC <span class="mono">' + e(nd.ruc) + '</span>' : ', sin RUC todavía') + '.',
          nd.ruc ? { t: 'Validado con SUNAT', tono: 'ok', ic: 'circle-check' } : { t: 'Sin RUC: sus ventas quedan anotadas', tono: 'aviso', ic: 'info' }) +
        tarjeta('ajustes-plan', 'layers', 'Su plan', 'Plan ' + e(C.plan().nombre) + ': ' + derechosTxt(C.plan()) + '.', usoHoy().pasa ? { t: 'Hoy pasó el cupo de cajas', tono: 'aviso', ic: 'alert' } : null) +
        tarjeta('ajustes-modulos', 'grid', 'Módulos', 'Prenda lo que usa y apague lo que no. Tiene ' + modulosTxt() + '.',
          modulosApagadosN() ? { t: C.cuenta(modulosApagadosN(), 'módulo apagado', 'módulos apagados'), tono: 'neutro', ic: 'ban' } : null) +
        tarjeta('ajustes-sedes', 'map-pin', 'Sedes y cajas', C.cuenta(D.sedes.length, 'sede', 'sedes') + ' y ' + C.cuenta(D.cajas.length, 'caja', 'cajas') + ': ' + D.sedes.map(function (s) { return e(s.nombre); }).join(' y ') + '.',
          sinAparato ? { t: sinAparato === 1 ? 'Una caja no tiene aparato' : C.numero(sinAparato) + ' cajas no tienen aparato', tono: 'aviso', ic: 'alert' } : null) +
        tarjeta('ajustes-comprobantes', 'file-text', 'Comprobantes', D.comprobantes.filter(function (c) { return c.electronico; }).map(function (c) { return e(c.nombre.toLowerCase()) + ' <span class="mono">' + e(c.serie) + '</span>'; }).join(', ').replace(/^./, function (x) { return x.toUpperCase(); }) + '.') +
        tarjeta('ajustes-tiquetera', 'printer', 'Tiquetera', 'La impresora de tickets de cada caja: el papel, el cajón y una prueba.', C.textoTiquetera ? { t: C.textoTiquetera(), tono: 'neutro', ic: 'printer' } : null) +
        tarjeta('ajustes-dinero', 'wallet', 'Medios de cobro y su dinero', mediosTxt) +
        tarjeta('ajustes-datos', 'download', 'Sus datos', 'Descargue todo su negocio en una hoja de cálculo, cuando quiera y en cualquier plan.',
          E.salida ? { t: 'Se va de Coddvisor: tiene hasta el ' + C.fecha(E.salida.hasta), tono: 'aviso', ic: 'alert' } : null) +
        tarjeta('ajustes-reglas', 'sliders', 'Reglas de su tienda', reglasTxt(), reglasCambiadas() ? { t: C.cuenta(reglasCambiadas(), 'regla cambiada', 'reglas cambiadas'), tono: 'neutro', ic: 'pencil' } : { t: 'Todas como vienen de fábrica', tono: 'neutro', ic: 'check' })) +
      grupo('A su medida', medida) +
      grupo('Avisos',
        tarjeta('ajustes-avisos', 'bell', 'Avisos y mensajes', 'Poco stock desde ' + C.cuenta(D.pocoStock, 'prenda', 'prendas') + ', qué le avisamos en Inicio y el mensaje para recordar un cobro.')) +
      grupo('Seguridad y privacidad',
        tarjeta('seguridad', 'shield-check', 'Su cuenta y seguridad', 'Cómo entra, el código que le llega a su correo y dónde tiene abierta su sesión.') +
        tarjeta('ajustes-privacidad', 'lock', 'Privacidad', 'Qué datos guardamos, para qué, y cómo pedir que los veamos o los borremos.') +
        tarjeta('soporte', 'headset', 'Soporte de Coddvisor', 'Nadie del equipo entra a su negocio sin su permiso.', estSoporte)) +
      '<section class="bloque"><h2>Últimos cambios</h2><div class="tarjeta-plana lista-simple">' + historial().slice(0, 5).map(function (h) {
        return fila(h.icono || 'pencil', e(h.texto), e(C.persona(h.quien).nombre) + ', ' + C.diaHora(h.fecha));
      }).join('') + '</div></section>' +
      '</div>';
    C.pantalla({ titulo: 'Ajustes', activo: 'ajustes', html: html });
  });

  /* ---------- La situación tributaria, con fecha (RF-TRI-02) ----------
     Cada régimen se guarda con la fecha desde la que rige, quién lo anotó y cuándo. Un cambio
     rige desde su fecha y no toca lo anterior, y dos no rigen el mismo día. El plan no cambia. */
  function fechaDe(a) { return new Date(a[0], a[1], a[2]).getTime(); }
  function aISO(ms) { var d = new Date(ms), dos = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  function situaciones() {
    var E = C.E;
    if (!E.situaciones) {
      // Un negocio que todavía no tiene RUC solo tiene su primera situación
      E.situaciones = D.situacionesAMano.filter(function (s) { return E.negocioDatos.ruc || !s.regimen; }).map(function (s, i, lista) {
        var x = { regimen: s.regimen, rige: fechaDe(s.rige), anotado: fechaDe(s.anotado), quien: s.quien };
        if (i) x.de = lista[i - 1].regimen;
        return x;
      });
      // Un régimen guardado antes de que hubiera fechas (un navegador que ya usó la maqueta) entra como un cambio más
      var nd = E.negocioDatos, ult = E.situaciones[E.situaciones.length - 1];
      if (nd.ruc && ult && ult.regimen !== nd.regimen) {
        var h = historial().filter(function (a) { return a.texto === 'Cambió el régimen a ' + nd.regimen; })[0] || { fecha: C.ahora(), quien: E.sesion.persona };
        E.situaciones.push({ regimen: nd.regimen, de: ult.regimen, rige: h.fecha, anotado: h.fecha, quien: h.quien });
      }
    }
    return E.situaciones;
  }
  // Las que valen: una que se deshizo queda en la historia, sin efecto
  function vivas() { return situaciones().filter(function (s) { return !s.sinEfecto; }); }
  function vigente() { return vivas().filter(function (s) { return s.rige <= C.ahora(); }).pop() || null; }
  function programada() { return vivas().filter(function (s) { return s.rige > C.ahora(); })[0] || null; }
  // «el Nuevo RUS», «del Nuevo RUS», «al Nuevo RUS»; sin régimen es vender sin RUC
  function nombreRegimen(r, prep) {
    if (!r) return (prep ? prep + ' ' : '') + 'vender sin RUC';
    return (prep === 'de' ? 'del ' : prep === 'a' ? 'al ' : 'el ') + r;
  }
  function emiteTxt(r) {
    var c = (D.emiteRegimen[r] || []).map(function (id) { return C.tipoComp(id).nombre.toLowerCase(); });
    return c.length ? 'Entrega ' + c.join(' y ') + '.' : '';
  }
  // Lo que cabe en un régimen, si la ley le pone tope (D.limitesRegimen): «Un solo local. Hasta S/ 96,000
  // al año y S/ 8,000 al mes en ventas, y lo mismo en compras.» Cada tope sale de su dato
  var PERIODO = { anio: 'al año', mes: 'al mes' };
  function topesTxt(r) {
    var lim = C.limiteRegimen(r);
    if (!lim) return '';
    var porCifra = {};
    (lim.topes || []).forEach(function (t) { (porCifra[t.cifra] = porCifra[t.cifra] || []).push(C.soles(t.monto) + ' ' + PERIODO[t.periodo]); });
    var cifras = Object.keys(porCifra).map(function (k) { return 'hasta ' + porCifra[k].join(' y ') + ' en ' + k; });
    var t = [lim.sedes ? (lim.sedes === 1 ? 'Un solo local.' : 'Hasta ' + C.cuenta(lim.sedes, 'local', 'locales') + '.') : '',
      cifras.length ? cifras.join(', y ').replace(/^h/, 'H') + '.' : ''].filter(Boolean).join(' ');
    return t;
  }
  // Lo que hoy no cabría en ese régimen, si empezara este mes. Se guarda igual y se avisa (RF-TRI-05)
  function noCabeEn(r) {
    var lim = C.limiteRegimen(r), out = [];
    if (!lim) return out;
    var sedes = C.sedesDelNegocio(), mes = new Date(C.ahora());
    if (lim.sedes && sedes > lim.sedes) out.push('tiene ' + C.cuenta(sedes, 'sede', 'sedes') + ' y permite ' + (lim.sedes === 1 ? 'un solo local' : C.cuenta(lim.sedes, 'local', 'locales')));
    C.cifrasRegimen(r, new Date(mes.getFullYear(), mes.getMonth(), 1).getTime()).forEach(function (x) {
      if (x.parte < x.lim.avisarAl) return;
      out.push('sus ' + x.cifra + (x.periodo === 'anio' ? ' del año' : ' de este mes') + (x.suma > x.tope ? ' ya pasan su tope' : ' están cerca de su tope'));
    });
    return out;
  }
  function historiaRegimen() {
    var puede = puedeCambiar(), vig = vigente(), ultima = vivas().slice(-1)[0];
    return '<section class="bloque" aria-labelledby="t-regimen"><div class="bloque__enc"><h2 id="t-regimen">Cambios de régimen</h2><span class="suave chico">Cada uno rige desde su fecha</span></div>' +
      '<div class="tarjeta-plana lista-simple">' + situaciones().slice().reverse().map(function (s) {
        var primera = s.de === undefined, falta = !s.sinEfecto && s.rige > C.ahora(), quien = e(C.persona(s.quien).nombre);
        var titulo = primera ? (s.regimen ? 'Empezó en ' + nombreRegimen(s.regimen) : 'Empezó sin RUC')
          : (s.sinEfecto ? 'Iba a pasar ' : falta ? 'Pasará ' : 'Pasó ') + nombreRegimen(s.de, 'de') + ' ' + nombreRegimen(s.regimen, 'a');
        var est = s.sinEfecto ? { t: 'Sin efecto: lo deshizo ' + C.persona(s.sinEfecto.quien).nombre + ' el ' + C.fecha(s.sinEfecto.fecha), tono: 'neutro', ic: 'undo' }
          : falta ? { t: 'Todavía no rige', tono: 'aviso', ic: 'clock' } : s === vig ? { t: 'Rige hoy', tono: 'ok', ic: 'circle-check' } : null;
        // Se deshace el paso de un régimen a otro que todavía no rige o que se anotó hoy. Lo que ya rigió
        // se corrige con otro cambio, y haber puesto el RUC no se deshace aquí
        var deshacer = puede && !!s.de && s === ultima && (falta || C.diasHasta(s.anotado) === 0);
        return fila(s.sinEfecto ? 'undo' : falta ? 'calendar' : 'history', e(titulo),
          (s.sinEfecto || primera ? 'Desde el ' : 'Rige desde el ') + C.fecha(s.rige) + '. Lo anotó ' + quien + (C.fecha(s.anotado) !== C.fecha(s.rige) ? ' el ' + C.fecha(s.anotado) : '') + '.' +
          (est ? '<br>' + C.estadoHTML(est) : ''),
          deshacer ? '<button class="btn btn-2" data-accion="regimen-deshacer">' + C.ic('undo') + 'Deshacer</button>' : '');
      }).join('') + '</div>' +
      '<p class="campo__nota">Un cambio rige desde su fecha y no toca lo anterior: lo que vendió antes queda como estaba.' +
        (puede ? ' Se deshace el día en que lo anotó o mientras todavía no rige; después, se corrige con otro cambio. <span class="etiqueta">Propuesta</span>' : '') + '</p></section>';
  }

  /* ---------- Su negocio ---------- */
  C.ruta('ajustes-negocio', function () {
    var nd = C.E.negocioDatos, ver = !puedeCambiar() ? ' disabled' : '';
    var sit = vigente(), prog = programada(), conFecha = !!sit && sit.regimen === nd.regimen;
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Su negocio', bajada: 'Lo que sale en sus comprobantes y lo que usamos para preparar su negocio.' }) + soloVer() +
      (C.meLlegaRegimen() ? C.avisosRegimen().map(function (a) { return '<div class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>' + e(a.titulo) + '.</b> ' + e(a.texto) + '</span></div>'; }).join('') : '') +
      '<form class="tarjeta form-datos" id="form-negocio" novalidate>' +
        campo('n-nombre', 'Nombre del negocio', '<input class="control" id="n-nombre" autocomplete="organization" value="' + e(nd.nombre) + '"' + ver + '>', 'Así lo ven sus clientes en la boleta y en sus mensajes.') +
        (nd.ruc
          ? '<div class="campo"><span class="campo__rotulo">RUC</span><div class="fila-ruc"><span class="mono">' + e(nd.ruc) + '</span>' + C.estadoHTML({ t: 'Validado con SUNAT', tono: 'ok', ic: 'circle-check' }) + '</div>' +
            '<p class="campo__nota">El RUC no se cambia aquí porque ya va en sus comprobantes. Si se equivocó, <a class="enlace" href="#ayuda">escríbanos</a>.</p></div>'
          : campo('n-ruc', 'RUC', '<input class="control mono" id="n-ruc" inputmode="numeric" maxlength="11" placeholder="10000000006"' + ver + '>', 'Con su RUC entrega boletas y, según su régimen, facturas. Sin RUC sus ventas quedan anotadas y no se entrega nada al cliente.')) +
        // Con RUC, el régimen no se cambia como un dato más: lleva la fecha desde la que rige (RF-TRI-02)
        (nd.ruc
          ? '<div class="campo"><span class="campo__rotulo">Régimen tributario</span><div class="fila-ruc"><span>' + e(nd.regimen) + '</span>' +
              (conFecha ? C.estadoHTML({ t: 'Rige desde el ' + C.fecha(sit.rige), tono: 'ok', ic: 'circle-check' }) : '') +
              (ver || prog ? '' : '<button type="button" class="btn btn-2" data-accion="cambiar-regimen">' + C.ic('pencil') + 'Cambiar de régimen</button>') + '</div>' +
            (prog ? '<p class="aviso info">' + C.ic('calendar', 'ic-16') + '<span>Desde el ' + C.fecha(prog.rige) + ' pasa ' + e(nombreRegimen(prog.regimen, 'a')) + '. Hasta entonces sigue en ' + e(nombreRegimen(nd.regimen)) + '.</span></p>' : '') +
            '<p class="campo__nota">' + e(emiteTxt(nd.regimen)) + (ver ? '' : ' Si cambia de régimen, avísele también a su contador. Su plan sigue igual.') + '</p></div>'
          : campo('n-regimen', 'Régimen tributario', '<select class="control" id="n-regimen"' + ver + '>' + opciones(D.regimenes, nd.regimen) + '</select>', 'El que declaró al sacar su RUC. Rige desde el día en que lo guarde aquí.')) +
        campo('n-rubro', 'A qué se dedica', '<select class="control" id="n-rubro"' + ver + '>' + opciones(D.rubros, nd.rubro) + '</select>') +
        '<div class="form-par">' +
          campo('n-distrito', 'Distrito de su primer local', '<input class="control" id="n-distrito" autocomplete="address-level2" value="' + e(nd.distrito || '') + '"' + ver + '>') +
          campo('n-telefono', 'Celular del negocio', '<input class="control mono" id="n-telefono" type="tel" inputmode="tel" autocomplete="tel" value="' + e(nd.telefono || '') + '"' + ver + '>', 'Va en sus comprobantes y en el mensaje para recordar un cobro.') +
        '</div>' +
        (ver ? '' : '<div class="botones"><button class="btn btn-principal" type="submit">Guardar cambios</button></div>') +
      '</form>' + (nd.ruc ? historiaRegimen() : '') + '</div>';
    C.pantalla({
      titulo: 'Su negocio', activo: 'ajustes', html: html,
      alMontar: function (raiz) {
        var f = raiz.querySelector('#form-negocio');
        f.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var v = function (id) { var x = raiz.querySelector('#' + id); return x ? x.value.trim() : ''; };
          var mal = errorEn(raiz, 'n-nombre', v('n-nombre').length < 2 ? 'Escriba el nombre de su negocio.' : '');
          var tel = v('n-telefono').replace(/\s/g, '');
          mal = errorEn(raiz, 'n-telefono', tel && !/^9\d{8}$/.test(tel) ? 'El celular tiene 9 números y empieza con 9.' : '') || mal;
          if (raiz.querySelector('#n-ruc') && v('n-ruc')) mal = errorEn(raiz, 'n-ruc', C.rucValido(v('n-ruc'))) || mal;
          if (mal) { var p = raiz.querySelector('[aria-invalid="true"]'); if (p) p.focus(); return; }
          var regimenAntes = nd.regimen, avisosAntes = C.avisosRegimen().length, rucAntes = nd.ruc;
          nd.nombre = v('n-nombre'); nd.rubro = v('n-rubro'); nd.distrito = v('n-distrito');
          // El régimen solo se elige aquí mientras no hay RUC; después se cambia con su fecha
          if (raiz.querySelector('#n-regimen')) nd.regimen = v('n-regimen');
          nd.telefono = tel ? tel.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : '';
          if (raiz.querySelector('#n-ruc') && v('n-ruc')) nd.ruc = v('n-ruc');
          // Con su RUC empieza una situación tributaria nueva, desde hoy: lo anterior queda sin RUC (RF-TRI-02)
          if (!rucAntes && nd.ruc) situaciones().push({ regimen: nd.regimen, de: null, rige: C.HOY, anotado: C.ahora(), quien: C.E.sesion.persona });
          C.negocio().nombre = nd.nombre;
          anotar(nd.regimen !== regimenAntes ? 'Cambió el régimen a ' + nd.regimen : 'Cambió los datos de su negocio', 'store');
          C.guardar(); C.resolver();
          // Se registra igual y no se bloquea; si algo no cabe en el régimen, se avisa (RF-TRI-05)
          var avisosAhora = C.avisosRegimen().length, noCabe = avisosAhora && (nd.regimen !== regimenAntes || avisosAhora > avisosAntes);
          C.aviso(noCabe ? 'Guardamos el régimen. Hay algo que no cabe en el ' + nd.regimen + ': se lo dejamos arriba y en Inicio.' : 'Guardamos los cambios. Sus próximos comprobantes ya salen así.', { icono: noCabe ? 'alert' : 'circle-check', ms: noCabe ? 4800 : undefined });
        });
      }
    });
  });

  // Cambiar de régimen (RF-TRI-02): a cuál pasa y desde cuándo rige, con el código del correo
  function panelRegimen() {
    var E = C.E, nd = E.negocioDatos, sit = vigente(), elegido = null;
    var ops = D.regimenes.filter(function (r) { return r !== nd.regimen; });
    C.panel({
      titulo: 'Cambiar de régimen',
      html: '<form id="form-regimen" class="bloque" novalidate>' +
        '<p class="medio">Hoy está en ' + e(nombreRegimen(nd.regimen)) + (sit && sit.regimen === nd.regimen ? ', desde el ' + C.fecha(sit.rige) : '') + '.</p>' +
        '<div class="campo"><span class="campo__rotulo" id="rg-rot">¿A qué régimen pasa?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="rg-rot">' + ops.map(function (r, i) {
          var txt = [emiteTxt(r), topesTxt(r)].filter(Boolean).join(' ');
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="false" data-i="' + i + '"><span class="opcion__texto"><b>' + e(r) + '</b>' + (txt ? '<span>' + e(txt) + '</span>' : '') + '</span></button>';
        }).join('') + '</div><div class="campo__msg" id="rg-regimen-msg" aria-live="polite"></div></div>' +
        campo('rg-fecha', '¿Desde cuándo rige?', '<input class="control control-auto" type="date" id="rg-fecha" value="' + aISO(C.HOY) + '">', 'Hoy, un día que ya pasó o uno que viene. Lo que vendió antes de esa fecha queda como estaba.') +
        '<div id="rg-cabe" aria-live="polite"></div>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Su plan no cambia con su régimen. Avísele también a su contador.</span></p>' +
        '</form>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-regimen">Cambiar de régimen</button>',
      alMontar: function (el) {
        var radios = el.querySelectorAll('[role="radio"]');
        radios.forEach(function (b, i) {
          b.addEventListener('click', function () {
            elegido = ops[i];
            radios.forEach(function (x, j) { x.setAttribute('aria-checked', String(j === i)); });
            errorEn(el, 'rg-regimen', '');
            // Si algo no cabe en el régimen nuevo, se dice antes de guardar. No se bloquea (RF-TRI-05)
            var no = noCabeEn(elegido);
            el.querySelector('#rg-cabe').innerHTML = no.length ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>No todo cabe en ' + e(nombreRegimen(elegido)) + ':</b> ' + e(C.listaY(no)) + '. Se guarda igual y nada se detiene: le dejamos el aviso en Inicio.</span></p>' : '';
          });
        });
        el.querySelector('#form-regimen').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var f = el.querySelector('#rg-fecha').value, rige = f ? fechaDe(f.split('-').map(function (n, i) { return i === 1 ? +n - 1 : +n; })) : NaN;
          var mal = errorEn(el, 'rg-regimen', !elegido ? 'Elija a qué régimen pasa.' : '');
          // Dos situaciones no se cruzan: la nueva empieza después de la que rige hoy
          mal = errorEn(el, 'rg-fecha', isNaN(rige) ? 'Elija el día desde el que rige.'
            : sit && rige <= sit.rige ? 'Su régimen de hoy rige desde el ' + C.fecha(sit.rige) + '. Elija un día posterior: dos regímenes no rigen el mismo día.' : '') || mal;
          if (mal) { if (!elegido) radios[0].focus(); else el.querySelector('#rg-fecha').focus(); return; }
          C.dosPasos({ texto: 'Para cambiar el régimen de su negocio, escriba el código que le enviamos a su correo.', boton: 'Cambiar de régimen', fn: function () {
            var antes = nd.regimen, avisosAntes = C.avisosRegimen().length, ya = rige <= C.ahora();
            var s = { regimen: elegido, de: antes, rige: rige, anotado: C.ahora(), quien: E.sesion.persona };
            situaciones().push(s);
            if (ya) nd.regimen = elegido;
            anotar(ya ? 'Cambió el régimen a ' + elegido + ', desde el ' + C.fecha(rige) : 'Anotó que desde el ' + C.fecha(rige) + ' el régimen es ' + elegido, 'store');
            C.guardar(); C.cerrarTodo(); C.resolver();
            // Se registra igual y no se bloquea; si algo no cabe en el régimen, se avisa (RF-TRI-05)
            var avisosAhora = C.avisosRegimen().length, noCabe = ya && avisosAhora && (nd.regimen !== antes || avisosAhora > avisosAntes);
            C.aviso(!ya ? 'Anotado: desde el ' + C.fecha(rige) + ' pasa ' + nombreRegimen(elegido, 'a') + '. Hasta entonces sigue igual.'
              : noCabe ? 'Guardamos el régimen. Hay algo que no cabe en ' + nombreRegimen(elegido) + ': se lo dejamos arriba y en Inicio.'
              : 'Listo: está en ' + nombreRegimen(elegido) + ' desde ' + (C.diasHasta(rige) === 0 ? 'hoy' : 'el ' + C.fecha(rige)) + '. Su plan sigue igual.',
              { icono: noCabe ? 'alert' : 'circle-check', ms: noCabe ? 4800 : undefined, boton: 'Deshacer', fn: function () {
                E.situaciones = situaciones().filter(function (x) { return x !== s; }); nd.regimen = antes; historial().shift(); C.guardar(); C.resolver(); } });
          } });
        });
      }
    });
  }
  Object.assign(C.acciones, {
    'cambiar-regimen': function () { if (puedeCambiar()) panelRegimen(); },
    // Deshacer el último cambio: queda en la historia, sin efecto, y vuelve a regir el anterior
    'regimen-deshacer': function () {
      if (!puedeCambiar()) return;
      var E = C.E, nd = E.negocioDatos, s = vivas().slice(-1)[0];
      if (!s || !s.de) return;
      var antes = nd.regimen;
      s.sinEfecto = { fecha: C.ahora(), quien: E.sesion.persona };
      var vig = vigente(); if (vig && vig.regimen) nd.regimen = vig.regimen;
      anotar('Deshizo el cambio de régimen a ' + s.regimen, 'undo');
      C.guardar(); repintar();
      C.aviso('Deshicimos el cambio: sigue en ' + nombreRegimen(nd.regimen) + '.', { icono: 'undo', boton: 'Deshacer', fn: function () {
        delete s.sinEfecto; nd.regimen = antes; historial().shift(); C.guardar(); repintar(); } });
    }
  });

  /* ---------- Su plan (RF-PLA-01 y 02) ----------
     El plan es un dato aparte del régimen. Sus derechos y su precio también:
     la pantalla los lee, nunca pregunta por el nombre del plan. Si se pasa un
     cupo, se deja seguir y se avisa al dueño el mismo día. Cuatro niveles:
     Básico (gratis), Pro, Premium y Personalizado, a la medida. */
  var DIA_MS = 86400000;
  function planE() {
    var E = C.E;
    if (!E.planPago) E.planPago = { periodo: 'mes', medio: 'tarjeta' };
    if (!E.extrasPlan) E.extrasPlan = {};
    if (!E.pruebasUsadas) E.pruebasUsadas = {};
    if (!E.planHistoria) E.planHistoria = [
      { fecha: C.dia(-400, '09:00'), de: null, a: D.planes[0].id, quien: 'rq' },
      { fecha: C.dia(-180, '10:15'), de: D.planes[0].id, a: E.negocioDatos.plan || D.planDelNegocio, quien: 'rq', periodo: 'mes' }
    ];
    if (!E.pagosPlan) {
      var p = C.planBase();
      E.pagosPlan = [3, 2, 1, 0].map(function (k, i) {
        var f = new Date(C.HOY); f.setDate(D.cobroPlan.dia); f.setMonth(f.getMonth() - k); f.setHours(6, 0, 0, 0);
        return { fecha: f.getTime(), monto: p.precio ? p.precio.mes : 0, concepto: 'Plan ' + p.nombre + ', un mes', factura: 'F001-' + String(2210 + i * 37).padStart(8, '0') };
      }).filter(function (x) { return x.monto > 0 && x.fecha <= C.ahora(); });
    }
    return E;
  }
  function proximoCobro() { var f = new Date(C.HOY); f.setDate(D.cobroPlan.dia); f.setHours(0, 0, 0, 0); if (f.getTime() <= C.HOY) f.setMonth(f.getMonth() + 1); return f.getTime(); }
  function diasDelCiclo() { var f = new Date(proximoCobro()); f.setMonth(f.getMonth() - 1); return Math.round((proximoCobro() - f.getTime()) / DIA_MS); }
  function diasQuedan() { return Math.round((proximoCobro() - C.HOY) / DIA_MS); }
  function precioMes(p, periodo) { return !p.precio ? 0 : periodo === 'anio' ? p.precio.anio / 12 : p.precio.mes; }
  function precioTxt(p, periodo) {
    if (p.aMedida) return 'Lo cotizamos con usted';
    var v = p.precio[periodo || 'mes'];
    return !v ? 'Gratis' : C.soles(v) + (periodo === 'anio' ? ' al año' : ' al mes');
  }
  function ahorro(p) { return p.precio && p.precio.anio ? Math.round((p.precio.mes * 12 - p.precio.anio) * 100) / 100 : 0; }
  function todasLasFunciones(p) { return D.funcionesPlan.every(function (f) { return p.funciones.indexOf(f.id) >= 0; }); }
  function derechoTxt(p, d) {
    var v = p.derechos[d.id];
    if (v == null) return p.aMedida ? d.varios.charAt(0).toUpperCase() + d.varios.slice(1) + ': las que necesite' : 'Sin tope de ' + d.varios;
    return C.cuenta(v, d.uno, d.varios);
  }
  function derechosTxt(p) {
    if (p.aMedida) return 'a la medida de su negocio';
    return D.derechos.slice(0, 2).map(function (d) { return derechoTxt(p, d); }).join(' y ');
  }
  function extrasMes() {
    var x = C.E.extrasPlan || {};
    return D.derechos.reduce(function (a, d) { return a + (d.extra && C.plan().extras ? (x[d.id] || 0) * d.extra.precio : 0); }, 0);
  }
  function usoHoy() {
    var hoy = (C.E.cupoAvisos || []).filter(function (a) { return C.diasHasta(a.fecha) === 0; });
    var cajas = Math.max(C.cajasAbiertas().length, hoy.reduce(function (m, a) { return Math.max(m, a.abiertas); }, 0));
    var mes = new Date(C.HOY).getMonth(), anio = new Date(C.HOY).getFullYear();
    var comp = C.E.ventas.filter(function (v) { var f = new Date(v.fecha); return f.getMonth() === mes && f.getFullYear() === anio && (C.tipoComp(v.comp) || {}).electronico; }).length;
    var mesUso = C.E.usoDelMes || D.usoDelMes || {};
    var u = { cajas: cajas, comprobantes: comp, sedes: C.sedesDelNegocio(), equipo: C.E.equipo.filter(function (m) { return m.situacion === 'activa'; }).length, ia: mesUso.ia || 0, whatsapp: mesUso.whatsapp || 0 };
    u.pasa = cajas > C.derecho('cajas');
    return u;
  }
  // Cuánto se paga hoy (positivo) o se devuelve (negativo) al pasar a otro plan desde hoy
  function diferenciaHoy(nuevo, periodo) {
    var actual = C.planBase(), pp = C.E.planPago.periodo;
    if (periodo === 'anio' && nuevo.precio && nuevo.precio.anio) {
      var credito = precioMes(actual, pp) * diasQuedan() / diasDelCiclo();
      return Math.round((nuevo.precio.anio - credito) * 100) / 100;
    }
    return Math.round((precioMes(nuevo, 'mes') - precioMes(actual, pp)) * diasQuedan() / diasDelCiclo() * 100) / 100;
  }

  C.ruta('ajustes-plan', function () {
    var E = planE(), base = C.planBase(), p = C.plan(), pr = C.prueba(), uso = usoHoy(), puede = puedeCambiar();
    var avisos = (E.cupoAvisos || []).slice().sort(function (a, b) { return b.fecha - a.fecha; });
    var barra = function (d) {
      var n = uso[d.id], tope = C.derecho(d.id), sinTope = tope === Infinity, pasa = !sinTope && n > tope;
      return '<div class="fila-ajuste"><span class="fila-ajuste__texto uso"><b>' + e(d.uso) + '</b>' +
        (sinTope ? '' : '<span class="uso__barra' + (pasa ? ' pasa' : '') + '" role="img" aria-label="' + C.numero(n) + ' de ' + C.numero(tope) + '"><span style="width:' + Math.min(100, Math.round(n / tope * 100)) + '%"></span></span>') +
        '<span class="medio chico">' + (d.porDia ? 'Hoy llegó a ' : 'Tiene ') + C.numero(n) + (sinTope ? '. Su plan no tiene tope.' : ' de ' + C.numero(tope) + (pasa ? '. Pasó el cupo: nada se cortó.' : '.')) + '</span></span></div>';
    };
    var prox = proximoCobro(), medio = D.cobroPlan.medios.find(function (m) { return m[0] === E.planPago.medio; }) || D.cobroPlan.medios[0];
    var montoProx = (base.precio ? (E.planPago.periodo === 'anio' ? 0 : base.precio.mes) : 0) + extrasMes();
    var prog = E.planProgramado;
    var extrasHay = D.derechos.filter(function (d) { return d.extra && (E.extrasPlan[d.id] || 0) > 0; });
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Su plan', bajada: 'Lo que incluye su plan y cuánto usa. Su plan no depende de su régimen: si cambia de régimen, sigue igual.',
        acciones: puede ? '<a class="btn btn-principal" href="#ajustes-plan-cambiar">' + C.ic('layers') + 'Cambiar de plan</a>' : '' }) + soloVer() +
      (pr ? '<p class="aviso info">' + C.ic('clock', 'ic-16') + '<span><b class="peso">Está probando el plan ' + e(p.nombre) + ' gratis hasta el ' + C.fecha(pr.hasta) + '.</b> Después vuelve al plan ' + e(base.nombre) + ' sin cobrarle nada.' +
        (puede ? ' <button class="enlace" data-accion="plan-elegir" data-id="' + p.id + '">Quedarme con el plan ' + e(p.nombre) + '</button> o <button class="enlace" data-accion="plan-fin-prueba">terminar la prueba</button>.' : '') + '</span></p>' : '') +
      (prog ? '<p class="aviso info">' + C.ic('calendar', 'ic-16') + '<span>Desde el ' + C.fecha(prog.desde) + ' pasa al plan ' + e(C.planDe(prog.plan).nombre) + '. Hasta entonces sigue con el plan ' + e(base.nombre) + '.' +
        (puede ? ' <button class="enlace" data-accion="plan-cancelar-cambio">Dejarlo como está</button>' : '') + '</span></p>' : '') +
      (E.pedidoMedida ? '<p class="aviso info">' + C.ic('message', 'ic-16') + '<span>Pidió un plan a su medida el ' + C.fecha(E.pedidoMedida.fecha) + '. Le escribimos por WhatsApp en 1 día hábil con su cotización.</span></p>' : '') +
      '<section class="tarjeta-plana lista-simple">' +
        fila('layers', 'Plan ' + e(base.nombre), e(base.para) + '. ' + e(base.soporte) + '.', '<b class="num">' + e(precioTxt(base, E.planPago.periodo)) + '</b>') +
        (base.precio && base.precio.mes ? fila(medio[2], 'Próximo cobro', 'El ' + C.fecha(prox) + ': ' + (montoProx ? C.soles(montoProx) : 'nada, pagó el año') + ', con ' + e(medio[1].toLowerCase()) + '. Le enviamos su factura al correo.',
          puede ? '<button class="btn btn-2" data-accion="plan-medio">Cambiar cómo paga</button>' : '') :
          fila('circle-check', 'Su plan es gratis', 'No le cobramos nada. Cuando lo necesite, pase a un plan con más cajas, sedes y comprobantes.', '')) +
      '</section>' +
      '<section class="bloque"><h2>Cuánto usa</h2><div class="tarjeta-plana lista-simple">' + D.derechos.map(barra).join('') + '</div></section>' +
      '<section class="bloque"><div class="bloque__enc"><h2>Extras</h2>' + (puede && p.extras ? '<button class="btn btn-2" data-accion="plan-extras">' + C.ic('plus') + 'Agregar extras</button>' : '') + '</div>' +
        '<div class="tarjeta-plana lista-simple">' + (!p.extras ? fila('info', 'Su plan no lleva extras', 'Si necesita más cajas, sedes o comprobantes, ' + (puede ? '<a class="enlace" href="#ajustes-plan-cambiar">vea los otros planes</a>.' : 'pídaselo a quien es dueño.'), '')
          : extrasHay.length ? extrasHay.map(function (d) { var n = E.extrasPlan[d.id]; return fila('plus', n + ' × ' + e(d.extra.t.toLowerCase()), C.soles(n * d.extra.precio) + ' al mes. Ya suma a su cupo.', ''); }).join('')
          : fila('plus', 'Sin extras', 'Sume una caja, una sede o más comprobantes sin cambiar de plan. Se cobran por mes.', '')) + '</div></section>' +
      '<section class="bloque"><h2>Si pasa el cupo de cajas</h2><div class="tarjeta-plana lista-simple">' +
        fila('info', e(C.textoRegla(C.reglaDef('cupo-cajas'), C.regla('cupo-cajas'))) + ((C.reglaDef('cupo-cajas') || {}).propuesto ? ' <span class="etiqueta">Propuesta</span>' : ''),
          'Si abren más cajas de las que incluye su plan, la caja se abre igual y le avisamos el mismo día. No cortamos ni cobramos nada por nuestra cuenta.', '<a class="enlace" href="#ajustes-reglas">Ver las reglas</a>') +
        avisos.map(function (a) {
          return fila('banknote', (C.diasHasta(a.fecha) === 0 ? 'Hoy' : C.diasHasta(a.fecha) === -1 ? 'Ayer' : 'El ' + C.fecha(a.fecha)) + ': ' + C.cuenta(a.abiertas, 'caja abierta', 'cajas abiertas') + ' a la vez',
            'Su plan incluye ' + a.cupo + '. ' + e(C.persona(a.quien).corto) + ' abrió la ' + e(C.lugar(a.caja).nombre.charAt(0).toLowerCase() + C.lugar(a.caja).nombre.slice(1)) + ' a las ' + C.hora(a.fecha) + '.');
        }).join('') + '</div></section>' +
      '<section class="bloque"><h2>Sus pagos a Coddvisor</h2><div class="tarjeta-plana lista-simple">' + (E.pagosPlan.length ? E.pagosPlan.slice().reverse().map(function (x) {
          return fila('receipt', C.fecha(x.fecha) + ': ' + C.soles(x.monto), e(x.concepto) + '. Factura ' + e(x.factura) + '.', '<button class="btn btn-2" data-accion="plan-factura" data-id="' + e(x.factura) + '">' + C.ic('download') + 'Descargar</button>');
        }).join('') : fila('receipt', 'Todavía no hay pagos', 'Cuando pague un plan, sus facturas aparecen aquí.', '')) + '</div></section>' +
      '<section class="bloque"><h2>Cambios de plan</h2><div class="tarjeta-plana lista-simple">' + E.planHistoria.slice().reverse().map(function (h) {
          return fila('history', h.de ? 'Pasó del plan ' + e(C.planDe(h.de).nombre) + ' al plan ' + e(C.planDe(h.a).nombre) : 'Empezó con el plan ' + e(C.planDe(h.a).nombre),
            e(C.persona(h.quien).nombre) + ', ' + C.fecha(h.fecha) + (h.prueba ? '. Prueba gratis de ' + h.prueba + ' días' : '') + (h.desde && h.desde > h.fecha ? '. Vale desde el ' + C.fecha(h.desde) : '') + '.', '');
        }).join('') + '</div></section>' +
      '<p class="suave chico">En la maqueta, los planes, sus derechos y sus precios son de ejemplo. Son datos: cambiarlos no toca el programa.</p>' +
      '</div>';
    C.pantalla({ titulo: 'Su plan', activo: 'ajustes', html: html });
  });

  var vistaPlanes = { periodo: null };
  C.ruta('ajustes-plan-cambiar', function () {
    var E = planE(), base = C.planBase(), puede = puedeCambiar(), periodo = vistaPlanes.periodo || E.planPago.periodo, uso = usoHoy();
    var maxAhorro = Math.max.apply(null, D.planes.map(ahorro));
    var marca = function (si) { return si ? C.ic('check', 'ic-16 ic-ok') : C.ic('minus', 'ic-16 suave'); };
    // El plan de abajo cuyas funciones este también trae: la tarjeta dice «todo lo de ese, y además»
    var hereda = function (p) {
      var i = D.planes.indexOf(p), ant = i > 0 ? D.planes[i - 1] : null;
      return ant && ant.funciones.every(function (f) { return p.funciones.indexOf(f) >= 0; }) ? ant : null;
    };
    var nuevas = function (p) { var h = hereda(p); return D.funcionesPlan.filter(function (f) { return p.funciones.indexOf(f.id) >= 0 && (!h || h.funciones.indexOf(f.id) < 0); }); };
    var tarjeta = function (p) {
      var actual = p.id === base.id, sube = !p.aMedida && precioMes(p, 'mes') > precioMes(base, 'mes');
      var boton = actual ? '<span class="btn btn-2 plan__actual" aria-disabled="true">' + C.ic('check') + 'Su plan</span>'
        : p.aMedida ? '<button class="btn btn-2" data-accion="plan-medida"' + (puede ? '' : ' disabled') + '>' + C.ic('message') + 'Pedir una cotización</button>'
        : '<button class="btn ' + (p.destacado ? 'btn-principal' : 'btn-2') + '" data-accion="plan-elegir" data-id="' + p.id + '"' + (puede ? '' : ' disabled') + '>' + 'Pasar a ' + e(p.nombre) + '</button>';
      var probar = !actual && sube && p.prueba && !E.pruebasUsadas[p.id] && !C.prueba() && puede ? '<button class="enlace chico" data-accion="plan-probar" data-id="' + p.id + '">Probarlo ' + p.prueba + ' días gratis</button>' : '';
      var precio = p.aMedida ? '<b class="plan__precio">A su medida</b><span class="suave chico">Lo cotizamos con usted</span>'
        : !p.precio.mes ? '<b class="plan__precio">Gratis</b><span class="suave chico">Para siempre</span>'
        : '<b class="plan__precio">' + C.soles(p.precio[periodo]) + '</b><span class="suave chico">' + (periodo === 'anio' ? 'al año: ahorra ' + C.soles(ahorro(p)) : 'al mes') + '</span>';
      return '<article class="plan' + (p.destacado ? ' plan--destacado' : '') + (actual ? ' plan--actual' : '') + '" aria-labelledby="plan-' + p.id + '">' +
        (p.destacado ? '<span class="etiqueta plan__cinta">El más completo</span>' : '') +
        '<h3 id="plan-' + p.id + '">' + e(p.nombre) + '</h3><span class="suave chico">' + e(p.para) + '</span>' +
        '<div class="plan__valor">' + precio + '</div>' +
        '<ul class="plan__lista">' + (p.aMedida ? '<li>' + C.ic('check', 'ic-16') + '<span>Las cajas, sedes, comprobantes y personas que necesite</span></li>'
            : D.derechos.map(function (d) { return '<li>' + C.ic('check', 'ic-16') + '<span>' + e(derechoTxt(p, d)) + '</span></li>'; }).join('')) +
          // Un plan que trae todas las funciones lo dice así, sin «Todo lo del plan…» (brújula, 13.2)
          (hereda(p) && !todasLasFunciones(p) ? '<li>' + C.ic('layers', 'ic-16') + '<span>Todo lo del plan ' + e(hereda(p).nombre) + (nuevas(p).length ? ', y además:' : '') + '</span></li>'
            : '<li>' + C.ic('layers', 'ic-16') + '<span>' + e(D.planBasicoTxt) + '</span></li>') +
          // La tarjeta nombra las primeras; el resto está en «Comparar todo, lado a lado»
          (todasLasFunciones(p) && hereda(p) ? [] : nuevas(p)).slice(0, D.planTarjetaMax).map(function (f) { return '<li>' + C.ic('check', 'ic-16') + '<span>' + e(f.t) + '</span></li>'; }).join('') +
          (!(todasLasFunciones(p) && hereda(p)) && nuevas(p).length > D.planTarjetaMax ? '<li>' + C.ic('plus', 'ic-16') + '<button class="enlace" data-accion="plan-comparar">y ' + (nuevas(p).length - D.planTarjetaMax) + ' más</button></li>' : '') +
          '<li>' + C.ic('headset', 'ic-16') + '<span>' + e(p.soporte) + '</span></li></ul>' +
        '<div class="plan__pie">' + boton + probar + '</div></article>';
    };
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['ajustes-plan', 'Su plan'], titulo: 'Cambiar de plan', bajada: 'Cambie cuando quiera. Sus datos y su historia se quedan igual en cualquier plan.' }) + soloVer() +
      '<div class="filtros-fila"><div class="segmento" role="radiogroup" aria-label="Cómo paga">' + [['mes', 'Pago mensual'], ['anio', 'Pago anual']].map(function (x) {
        return '<button role="radio" aria-checked="' + (periodo === x[0]) + '" data-accion="plan-periodo" data-valor="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<span class="suave chico">Pagando por año ahorra hasta ' + C.soles(maxAhorro) + '.</span></div>' +
      '<section class="planes" aria-label="Los planes">' + D.planes.map(tarjeta).join('') + '</section>' +
      '<details class="desplegable bloque" id="planes-comparar"><summary>' + C.ic('list', 'ic-16') + 'Comparar todo, lado a lado' + C.ic('chevron-down', 'ic-16 chev') + '</summary>' +
        '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-planes"><thead><tr><th></th>' + D.planes.map(function (p) { return '<th>' + e(p.nombre) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        '<tr><td>Precio</td>' + D.planes.map(function (p) { return '<td>' + e(precioTxt(p, periodo)) + '</td>'; }).join('') + '</tr>' +
        D.derechos.map(function (d) { return '<tr><td>' + e(d.varios.charAt(0).toUpperCase() + d.varios.slice(1)) + '</td>' + D.planes.map(function (p) { var v = p.derechos[d.id]; return '<td class="num">' + (v == null ? (p.aMedida ? 'A su medida' : 'Sin tope') : C.numero(v)) + '</td>'; }).join('') + '</tr>'; }).join('') +
        // Solo las funciones que cambian de un plan a otro. Si todos las traen, una fila lo dice (brújula, 13.2)
        (D.funcionesPlan.every(function (f) { return D.planes.every(function (p) { return p.funciones.indexOf(f.id) >= 0; }); })
          ? '<tr><td>Todas las funciones</td>' + D.planes.map(function () { return '<td><span class="oculto">Sí</span>' + marca(true) + '</td>'; }).join('') + '</tr>' : '') +
        D.funcionesPlan.filter(function (f) { return D.planes.some(function (p) { return p.funciones.indexOf(f.id) < 0; }); }).map(function (f) { return '<tr><td>' + e(f.t) + '</td>' + D.planes.map(function (p) { var si = p.funciones.indexOf(f.id) >= 0; return '<td><span class="oculto">' + (si ? 'Sí' : 'No') + '</span>' + marca(si) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '<tr><td>Extras</td>' + D.planes.map(function (p) { return '<td>' + (p.extras ? 'Sí' : p.aMedida ? 'Incluidos' : 'No') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Soporte</td>' + D.planes.map(function (p) { return '<td class="chico">' + e(p.soporte) + '</td>'; }).join('') + '</tr>' +
        '</tbody></table></div></div></details>' +
      '<section class="bloque"><h2>En todos los planes</h2><div class="chips">' + D.incluidoEnTodos.map(function (t) { return '<span class="etiqueta">' + C.ic('check', 'ic-16') + e(t) + '</span>'; }).join('') + '</div></section>' +
      '<section class="bloque"><h2>Preguntas</h2><div class="tarjeta-plana lista-simple">' +
        fila('help', '¿Qué pasa con mis datos si bajo de plan?', 'Nada se borra. Si usa más de lo que trae el plan nuevo, todo sigue funcionando y le avisamos.', '') +
        fila('help', '¿Puedo cambiar otra vez?', 'Sí, cuando quiera. Cada cambio queda anotado con su nombre y la hora.', '') +
        fila('help', '¿Cómo me cobran?', 'Por mes o por año, con tarjeta, Yape o transferencia. Le enviamos su factura al correo.', '') +
        fila('help', '¿Y si mi negocio necesita algo distinto?', 'El plan Personalizado se arma con usted: las sedes, cajas y comprobantes que necesite.', '') +
      '</div></section>' +
      '<p class="suave chico">En la maqueta, los planes, sus derechos y sus precios son de ejemplo.</p>' +
      '</div>';
    C.pantalla({ titulo: 'Cambiar de plan', activo: 'ajustes', html: html });
  });

  C.acciones['plan-comparar'] = function () {
    var d = document.getElementById('planes-comparar');
    if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); }
  };

  /* ---------- Módulos: lo que usa, prendido; lo que no usa, apagado (propuesta) ----------
     Cada módulo es un dato: los básicos (D.modulosBase) y las funciones de cada plan
     (D.funcionesPlan). Apagar uno lo saca del menú, de la búsqueda y de Inicio; nada se borra y se
     prende de nuevo cuando quiera. Aquí sale solo lo que trae el plan de hoy, y de eso hablan las
     cuentas y los atajos: lo que el plan no trae no aparece, ni con candado (cambio del 8-dic-2026, a
     pedido de la fundadora). Si un módulo quedó apagado y el plan deja de traerlo, se guarda así y
     vuelve como estaba si el plan lo trae otra vez. */
  function modulosE() { var E = C.E; E.modulosApagados = E.modulosApagados || {}; return E.modulosApagados; }
  // Las pantallas de un módulo, con el nombre y el ícono que llevan en el menú
  function pantallasDe(m) {
    var out = [];
    C.NAV.forEach(function (x) {
      (x.sub || [x]).forEach(function (y) { var mm = C.existeRuta(y.h) && C.moduloDeRuta(y.h); if (mm && mm.id === m.id) out.push(y); });
    });
    return out;
  }
  // Lo que trae el plan de hoy: lo básico y sus funciones. Se pregunta por la función, nunca por el nombre del plan
  function traeSuPlan(m) { return !!m.base || C.tieneFuncion(m.id); }
  function modulosDelPlan() { return C.modulos().filter(function (m) { return traeSuPlan(m) && pantallasDe(m).length; }); }
  // La ayuda de «Módulos» (ayuda-pantallas.js) nombra solo los atajos que se ven: por eso lee esta lista
  C.modulosDelPlan = modulosDelPlan;
  function modulosApagadosN() { var ap = modulosE(); return modulosDelPlan().filter(function (m) { return !m.fijo && ap[m.id]; }).length; }
  function modulosTxt() { var t = modulosDelPlan(); return (t.length - modulosApagadosN()) + ' de ' + t.length + ' prendidos'; }
  function ponerModulo(id, prendido, callado) {
    var ap = modulosE(), m = C.modulos().find(function (x) { return x.id === id; });
    if (!m || m.fijo || !puedeCambiar()) return;
    var antes = ap[id];
    if (prendido) delete ap[id]; else ap[id] = { fecha: C.ahora(), quien: C.E.sesion.persona };
    anotar((prendido ? 'Prendió' : 'Apagó') + ' el módulo «' + m.t + '»', 'grid'); C.guardar(); repintar();
    if (callado) return;
    C.aviso(prendido ? 'Listo. «' + m.t + '» ya está en su menú.' : '«' + m.t + '» salió de su menú. Lo que ya registró sigue guardado.', { icono: prendido ? 'check' : 'ban', boton: 'Deshacer',
      fn: function () { if (antes) ap[id] = antes; else delete ap[id]; anotar('Deshizo el cambio del módulo «' + m.t + '»', 'undo'); C.guardar(); repintar(); } });
  }
  /* Cómo se ve su menú (propuesta del 11-dic-2026): las tres vistas de D.vistas, con la que le recomendamos por su
     régimen. Cambiar de vista no prende ni apaga nada: cambia cuántas filas muestra el menú */
  function vistasHtml(puede) {
    var hoy = C.vista(), rec = C.vistaRecomendada();
    return '<section class="bloque"><div class="bloque__enc"><h2>Cómo se ve su menú</h2><span class="suave chico">Todas traen las mismas funciones. Lo que su menú no muestra lo encuentra en el buscador.</span></div>' +
      '<div class="opciones vistas" role="radiogroup" aria-label="Cómo se ve su menú">' + D.vistas.map(function (v) {
        return '<button class="opcion vista" role="radio" aria-checked="' + (v.id === hoy.id) + '" data-accion="vista-elegir" data-id="' + e(v.id) + '"' + (puede ? '' : ' disabled') + '>' +
          '<b>' + e(v.t) + '</b>' + (v.id === rec ? '<span class="etiqueta">Recomendada para su negocio</span>' : '') +
          '<span class="suave chico">' + e(v.d) + '</span></button>';
      }).join('') + '</div></section>';
  }
  C.ruta('ajustes-modulos', function () {
    var ap = modulosE(), puede = puedeCambiar(), plan = C.plan(), todos = modulosDelPlan();
    var filaMod = function (m) {
      var pant = pantallasDe(m), on = !ap[m.id];
      var ctl = m.fijo ? '<span class="suave chico">Siempre prendido</span>'
        : '<label class="interruptor"><input type="checkbox" data-cambio="modulo" data-id="' + e(m.id) + '"' + (on ? ' checked' : '') + (puede ? '' : ' disabled') +
          ' aria-label="' + e(m.t) + '"><span class="pista"></span></label>';
      return '<div class="fila-ajuste fila-interruptor modulo' + (on ? '' : ' modulo--apagado') + '"><span class="tarea__ico">' + C.ic(pant[0].i) + '</span>' +
        '<span class="fila-ajuste__texto"><b>' + e(m.t) + '</b><span class="suave chico">' + e(m.d) + '</span>' +
        '<span class="modulo__pantallas">' + pant.map(function (y) { return '<span class="etiqueta">' + e(y.t) + '</span>'; }).join('') + '</span></span>' +
        '<span class="fila-ajuste__fin">' + ctl + '</span></div>';
    };
    // Una sección sin módulos no se dibuja: el plan que trae solo lo básico no tiene «Con su plan»
    var seccion = function (titulo, bajada, lista) {
      return lista.length ? '<section class="bloque"><div class="bloque__enc"><h2>' + e(titulo) + '</h2><span class="suave chico">' + e(bajada) + '</span></div>' +
        '<div class="tarjeta-plana lista-simple">' + lista.map(filaMod).join('') + '</div></section>' : '';
    };
    var basicos = todos.filter(function (m) { return m.base; }), suma = todos.filter(function (m) { return !m.base; });
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Módulos', bajada: 'Prenda lo que usa y apague lo que no. Lo apagado sale del menú; lo que ya registró sigue guardado y vuelve cuando lo prenda.' }) + soloVer() +
      '<div class="filtros-fila"><span class="medio">Tiene <b class="peso">' + modulosTxt() + '</b>. <span class="etiqueta">Propuesta</span></span>' +
        // «Dejar solo lo básico» apaga lo que suma su plan: si su plan no suma nada, no tiene qué apagar
        '<span class="botones">' + (suma.length ? '<button class="btn btn-2" data-accion="modulos-basico">' + C.ic('minus') + 'Dejar solo lo básico</button>' : '') +
        '<button class="btn btn-2" data-accion="modulos-todo">' + C.ic('check') + 'Prender todo</button></span></div>' +
      vistasHtml(puede) +
      seccion('Lo básico', 'Lo que usa cualquier tienda', basicos) +
      seccion('Con su plan ' + plan.nombre, 'Lo que suma su plan', suma) +
      '</div>';
    C.pantalla({ titulo: 'Módulos', activo: 'ajustes', html: html });
  });
  Object.assign(C.acciones, {
    'modulo': function (el) { ponerModulo(el.dataset.id, el.checked); },
    'vista-elegir': function (el) { if (el.dataset.id !== C.vista().id) C.ponerVista(el.dataset.id); },
    'modulo-prender': function (el) { ponerModulo(el.dataset.id, true); },
    // Prender todo, o dejar solo lo básico: de una vez, con su Deshacer
    'modulos-todo': function () { variosModulos(function () { return true; }, 'Prendió todos los módulos', 'Listo. Todos sus módulos están prendidos.'); },
    'modulos-basico': function () { variosModulos(function (m) { return !!m.base; }, 'Dejó prendido solo lo básico', 'Listo. Quedó solo lo básico en su menú. Nada se borró.'); }
  });
  // Los atajos tocan solo lo que se ve en «Módulos»: lo que el plan no trae queda como estaba
  function variosModulos(prendido, texto, aviso) {
    if (!puedeCambiar()) return;
    var ap = modulosE(), antes = C.copia(ap);
    modulosDelPlan().forEach(function (m) {
      if (m.fijo) return;
      if (prendido(m)) delete ap[m.id]; else if (!ap[m.id]) ap[m.id] = { fecha: C.ahora(), quien: C.E.sesion.persona };
    });
    anotar(texto, 'grid'); C.guardar(); repintar();
    C.aviso(aviso, { icono: 'grid', boton: 'Deshacer', fn: function () { C.E.modulosApagados = antes; anotar('Deshizo el cambio de sus módulos', 'undo'); C.guardar(); repintar(); } });
  }

  // Elegir un plan: qué cambia, desde cuándo, cómo paga y cuánto, y el código del correo
  function elegirPlan(id) {
    var E = planE(), base = C.planBase(), nuevo = C.planDe(id), uso = usoHoy();
    var periodo = vistaPlanes.periodo || E.planPago.periodo, sube = precioMes(nuevo, 'mes') > precioMes(base, 'mes');
    var desde = sube ? 'hoy' : 'proximo', medio = E.planPago.medio, prox = proximoCobro();
    var cambios = D.derechos.map(function (d) {
      var a = base.derechos[d.id], b = nuevo.derechos[d.id];
      if (a === b) return '';
      var mas = b == null || (a != null && b > a);
      return fila(mas ? 'plus' : 'minus', e(d.varios.charAt(0).toUpperCase() + d.varios.slice(1)), 'De ' + (a == null ? 'sin tope' : C.numero(a)) + ' a ' + (b == null ? 'sin tope' : C.numero(b)) + '.', '');
    }).join('') + D.funcionesPlan.map(function (f) {
      var a = base.funciones.indexOf(f.id) >= 0, b = nuevo.funciones.indexOf(f.id) >= 0;
      return a === b ? '' : fila(b ? 'plus' : 'minus', e(f.t), b ? 'Lo suma.' : 'Lo deja. Lo que ya hizo queda guardado.', '');
    }).join('');
    var pasan = D.derechos.filter(function (d) { var b = nuevo.derechos[d.id]; return b != null && uso[d.id] > b; });
    var extrasSeVan = !nuevo.extras && D.derechos.some(function (d) { return (E.extrasPlan[d.id] || 0) > 0; });
    var radio = function (grupo, val, actual, titulo, texto) {
      return '<button type="button" class="opcion opcion-alta" role="radio" data-grupo="' + grupo + '" data-valor="' + val + '" aria-checked="' + (val === actual) + '"><span class="opcion__texto"><b>' + titulo + '</b><span>' + texto + '</span></span></button>';
    };
    var cuerpo = function () {
      var dif = diferenciaHoy(nuevo, periodo), gratis = !nuevo.precio || !nuevo.precio.mes;
      var hoyTxt = dif > 0 ? 'Paga hoy ' + C.soles(dif) + (periodo === 'anio' ? ' por un año, menos lo que le queda de este mes.' : ' por los ' + diasQuedan() + ' días que faltan para su próximo cobro.')
        : dif < 0 ? 'Le devolvemos ' + C.soles(-dif) + ' por los ' + diasQuedan() + ' días que no usará.' : 'No paga nada hoy.';
      return '<p class="medio">' + e(nuevo.para) + '. ' + e(nuevo.soporte) + '.</p>' +
        (cambios ? '<div class="campo"><span class="campo__rotulo">Lo que cambia</span><div class="tarjeta-plana lista-simple">' + cambios + '</div></div>' : '') +
        (pasan.length ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>' + pasan.map(function (d) { return 'Hoy tiene ' + C.numero(uso[d.id]) + ' ' + (uso[d.id] === 1 ? d.uno : d.varios) + ' y el plan ' + e(nuevo.nombre) + ' trae ' + C.numero(nuevo.derechos[d.id]) + '.'; }).join(' ') +
          ' No se corta nada: todo sigue funcionando y le avisamos cada vez que pase el cupo.</span></p>' : '') +
        (extrasSeVan ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>El plan ' + e(nuevo.nombre) + ' no lleva extras: dejamos de cobrarlos desde el cambio.</span></p>' : '') +
        (gratis ? '' : '<div class="campo"><span class="campo__rotulo" id="r-periodo">Cómo paga</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-periodo">' +
          radio('periodo', 'mes', periodo, 'Cada mes', C.soles(nuevo.precio.mes) + ' al mes.') +
          radio('periodo', 'anio', periodo, 'Una vez al año', C.soles(nuevo.precio.anio) + ' al año: ahorra ' + C.soles(ahorro(nuevo)) + '.') + '</div></div>') +
        '<div class="campo"><span class="campo__rotulo" id="r-desde">Desde cuándo</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-desde">' +
          radio('desde', 'hoy', desde, 'Desde hoy', hoyTxt) +
          radio('desde', 'proximo', desde, 'Desde el ' + C.fecha(prox), 'Hasta entonces sigue con el plan ' + e(base.nombre) + '. No paga nada hoy.') + '</div></div>' +
        (gratis ? '' : '<div class="campo"><span class="campo__rotulo" id="r-medio">Con qué paga</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-medio">' +
          D.cobroPlan.medios.map(function (m) { return radio('medio', m[0], medio, m[1], m[0] === 'transferencia' ? 'Le enviamos la cuenta y la factura al correo.' : 'Se cobra solo cada ' + (periodo === 'anio' ? 'año' : 'mes') + '.'); }).join('') + '</div></div>') +
        '<div class="tarjeta-plana lista-simple">' + fila('receipt', desde === 'hoy' ? hoyTxt : 'Hoy no paga nada', 'Desde el ' + C.fecha(prox) + ': ' + (gratis ? 'nada, es gratis' : C.soles(periodo === 'anio' ? nuevo.precio.anio : nuevo.precio.mes) + (periodo === 'anio' ? ' al año' : ' al mes')) + '.', '') + '</div>' +
        '<p class="suave chico">En la maqueta no se cobra nada.</p>';
    };
    C.panel({
      titulo: (C.prueba() && C.prueba().plan === id ? 'Quedarse con el plan ' : 'Pasar al plan ') + nuevo.nombre,
      html: '<div id="plan-cuerpo" class="plan-cuerpo">' + cuerpo() + '</div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-plan">' + C.ic('layers') + 'Cambiar de plan</button>',
      alMontar: function (el) {
        var caja = el.querySelector('#plan-cuerpo');
        caja.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-grupo]'); if (!b) return;
          if (b.dataset.grupo === 'periodo') periodo = b.dataset.valor;
          if (b.dataset.grupo === 'desde') desde = b.dataset.valor;
          if (b.dataset.grupo === 'medio') medio = b.dataset.valor;
          var y = el.querySelector('.panel__cuerpo').scrollTop;
          caja.innerHTML = cuerpo(); el.querySelector('.panel__cuerpo').scrollTop = y;
          var f = caja.querySelector('[data-grupo="' + b.dataset.grupo + '"][data-valor="' + b.dataset.valor + '"]'); if (f) f.focus();
        });
        el.querySelector('#ok-plan').addEventListener('click', function () {
          C.dosPasos({ texto: 'Para cambiar su plan, escriba el código que le enviamos a su correo.', boton: 'Cambiar de plan', fn: function () {
            var antes = { plan: E.negocioDatos.plan, pago: C.copia(E.planPago), hist: C.copia(E.planHistoria), pagos: C.copia(E.pagosPlan), prog: E.planProgramado || null, prueba: E.prueba ? C.copia(E.prueba) : null, extras: C.copia(E.extrasPlan) };
            var ahora = C.ahora(), dif = diferenciaHoy(nuevo, periodo);
            if (desde === 'hoy') {
              E.negocioDatos.plan = nuevo.id; E.planProgramado = null;
              if (dif > 0) E.pagosPlan.push({ fecha: ahora, monto: dif, concepto: periodo === 'anio' ? 'Plan ' + nuevo.nombre + ', un año' : 'Plan ' + nuevo.nombre + ', ' + diasQuedan() + ' días', factura: 'F001-' + String(2400 + E.pagosPlan.length).padStart(8, '0') });
            } else E.planProgramado = { plan: nuevo.id, desde: prox, periodo: periodo, medio: medio };
            if (!nuevo.extras) E.extrasPlan = {};
            if (E.prueba) E.prueba.terminada = true;
            E.planPago = { periodo: nuevo.precio && nuevo.precio.mes ? periodo : 'mes', medio: medio };
            E.planHistoria.push({ fecha: ahora, de: base.id, a: nuevo.id, quien: C.E.sesion.persona, desde: desde === 'hoy' ? ahora : prox, periodo: periodo });
            C.guardar(); C.cerrarTodo(); vistaPlanes.periodo = null; C.ir('ajustes-plan');
            C.aviso(desde === 'hoy' ? 'Listo: su plan ya es ' + nuevo.nombre + '. Quedó anotado con su nombre y la hora.' : 'Listo: desde el ' + C.fecha(prox) + ' su plan es ' + nuevo.nombre + '.', { icono: 'layers', boton: 'Deshacer', fn: function () {
              E.negocioDatos.plan = antes.plan; E.planPago = antes.pago; E.planHistoria = antes.hist; E.pagosPlan = antes.pagos; E.planProgramado = antes.prog; E.prueba = antes.prueba; E.extrasPlan = antes.extras; C.guardar(); C.resolver(); } });
          } });
        });
      }
    });
  }

  // Extras: sumar cajas, sedes o comprobantes sin cambiar de plan
  function panelExtras() {
    var E = planE(), x = C.copia(E.extrasPlan), lista = D.derechos.filter(function (d) { return d.extra; });
    var total = function () { return lista.reduce(function (a, d) { return a + (x[d.id] || 0) * d.extra.precio; }, 0); };
    C.panel({
      titulo: 'Extras de su plan',
      html: '<p class="medio">Sume lo que le falta sin cambiar de plan. Se cobra cada mes junto con su plan y puede quitarlo cuando quiera.</p>' +
        '<div class="tarjeta-plana lista-simple">' + lista.map(function (d) {
          return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('plus') + '</span><span class="fila-ajuste__texto"><b>' + e(d.extra.t) + '</b><span class="suave chico">' + C.soles(d.extra.precio) + ' al mes cada uno. Su plan trae ' + e(derechoTxt(C.plan(), d)) + '.</span></span>' +
            '<span class="fila-ajuste__fin"><span class="paso"><button type="button" data-extra="' + d.id + '" data-paso="-1" aria-label="Uno menos">' + C.ic('minus', 'ic-16') + '</button><input inputmode="numeric" aria-label="' + e(d.extra.t) + '" id="ex-' + d.id + '" value="' + (x[d.id] || 0) + '" readonly><button type="button" data-extra="' + d.id + '" data-paso="1" aria-label="Uno más">' + C.ic('plus', 'ic-16') + '</button></span></span></div>';
        }).join('') + '</div>' +
        '<p class="medio" id="ex-total" aria-live="polite"></p><p class="suave chico">En la maqueta no se cobra nada.</p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-extras">' + C.ic('check') + 'Guardar los extras</button>',
      alMontar: function (el) {
        var pinta = function () { el.querySelector('#ex-total').textContent = total() ? 'Sus extras suman ' + C.soles(total()) + ' al mes. Desde hoy paga solo por los ' + diasQuedan() + ' días que faltan.' : 'Sin extras.'; };
        pinta();
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-extra]'); if (!b) return;
          var id = b.dataset.extra; x[id] = Math.max(0, Math.min(20, (x[id] || 0) + +b.dataset.paso));
          el.querySelector('#ex-' + id).value = x[id]; pinta();
        });
        el.querySelector('#ok-extras').addEventListener('click', function () {
          C.dosPasos({ texto: 'Para cambiar sus extras, escriba el código que le enviamos a su correo.', boton: 'Guardar', fn: function () {
            var antes = C.copia(E.extrasPlan); E.extrasPlan = x; C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso(total() ? 'Listo: sus extras ya suman a su cupo.' : 'Listo: quitamos sus extras.', { icono: 'plus', boton: 'Deshacer', fn: function () { E.extrasPlan = antes; C.guardar(); C.resolver(); } });
          } });
        });
      }
    });
  }

  // El plan a medida: se cotiza con el negocio
  function panelMedida() {
    var E = planE(), uso = usoHoy(), nd = E.negocioDatos;
    var necesita = ['Varias empresas con un solo acceso', 'Conectar Coddvisor con otro sistema', 'Capacitación en su tienda', 'Una persona asignada a su negocio'];
    C.panel({
      titulo: 'Un plan a su medida',
      html: '<p class="medio">Cuéntenos qué necesita y le enviamos una cotización. Le escribe una persona, no un robot.</p>' +
        '<div class="dos-col dos-col-par">' +
          campo('med-sedes', '¿Cuántas sedes?', '<input class="control" id="med-sedes" inputmode="numeric" value="' + Math.max(uso.sedes, 4) + '">') +
          campo('med-cajas', '¿Cuántas cajas a la vez?', '<input class="control" id="med-cajas" inputmode="numeric" value="' + Math.max(uso.cajas, 8) + '">') +
        '</div>' +
        campo('med-comp', '¿Cuántos comprobantes al mes, más o menos?', '<input class="control" id="med-comp" inputmode="numeric" value="10,000">') +
        '<div class="campo"><span class="campo__rotulo">¿Qué más necesita?</span><div>' + necesita.map(function (t, i) {
          return '<div class="casilla-fila">' + C.casilla('id="med-n' + i + '"' + (i === 3 ? ' checked' : ''), t) + '<label for="med-n' + i + '">' + e(t) + '</label></div>'; }).join('') + '</div></div>' +
        campo('med-texto', 'Cuéntenos algo más (si quiere)', '<textarea class="control" id="med-texto" rows="3" placeholder="Por ejemplo: abrimos dos tiendas más en marzo"></textarea>') +
        campo('med-cel', 'Su celular, para escribirle por WhatsApp', '<input class="control" id="med-cel" inputmode="tel" value="' + e(nd.telefono || '') + '">'),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-medida">' + C.ic('send') + 'Pedir la cotización</button>',
      alMontar: function (el) {
        el.querySelector('#ok-medida').addEventListener('click', function () {
          var cel = el.querySelector('#med-cel').value.replace(/\D/g, '');
          if (cel.length !== 9) { el.querySelector('#med-cel-msg').textContent = 'Escriba un celular de 9 números, por ejemplo 987 654 321.'; el.querySelector('#med-cel').focus(); return; }
          E.pedidoMedida = { fecha: C.ahora(), quien: C.E.sesion.persona, sedes: el.querySelector('#med-sedes').value, cajas: el.querySelector('#med-cajas').value, comprobantes: el.querySelector('#med-comp').value,
            necesita: necesita.filter(function (t, i) { return el.querySelector('#med-n' + i).checked; }), texto: el.querySelector('#med-texto').value, celular: cel };
          C.guardar(); C.cerrarTodo(); C.ir('ajustes-plan');
          C.aviso('Listo. Le escribimos por WhatsApp en 1 día hábil con su cotización.', { icono: 'message', boton: 'Deshacer', fn: function () { delete E.pedidoMedida; C.guardar(); C.resolver(); } });
        });
      }
    });
  }

  Object.assign(C.acciones, {
    'plan-periodo': function (el) { vistaPlanes.periodo = el.dataset.valor; C.resolver(); },
    'plan-elegir': function (el) { if (!puedeCambiar()) return; elegirPlan(el.dataset.id); },
    'plan-extras': function () { if (!puedeCambiar()) return; panelExtras(); },
    'plan-medida': function () { if (!puedeCambiar()) return; panelMedida(); },
    'plan-probar': function (el) {
      var E = planE(), p = C.planDe(el.dataset.id), base = C.planBase();
      var d = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">¿Probar el plan ' + e(p.nombre) + ' gratis?</h2>' +
        '<p class="medio">Durante ' + p.prueba + ' días usa todo lo del plan ' + e(p.nombre) + ', sin pagar nada. Al terminar vuelve solo al plan ' + e(base.nombre) + ', y lo que hizo queda guardado. Si le gusta, se queda con él con un toque.</p>' +
        '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-probar" style="flex:1">Empezar la prueba</button></div></div>', 'dialogo-chico');
      d.querySelector('#ok-probar').addEventListener('click', function () {
        var antes = { prueba: E.prueba ? C.copia(E.prueba) : null, usadas: C.copia(E.pruebasUsadas), hist: C.copia(E.planHistoria) }, ahora = C.ahora();
        E.prueba = { plan: p.id, desde: ahora, hasta: ahora + p.prueba * DIA_MS, de: base.id };
        E.pruebasUsadas[p.id] = true;
        E.planHistoria.push({ fecha: ahora, de: base.id, a: p.id, quien: C.E.sesion.persona, prueba: p.prueba });
        // Si la pidió desde una pantalla que su plan no traía, vuelve a ella ya abierta
        C.guardar(); C.cerrarTodo(); C.ir(el.dataset.volver || 'ajustes-plan');
        C.aviso('Listo: tiene el plan ' + p.nombre + ' hasta el ' + C.fecha(E.prueba.hasta) + '.', { icono: 'layers', boton: 'Deshacer', fn: function () {
          E.prueba = antes.prueba; E.pruebasUsadas = antes.usadas; E.planHistoria = antes.hist; C.guardar(); C.resolver(); } });
      });
    },
    'plan-fin-prueba': function () {
      var E = planE(), antes = C.copia(E.prueba);
      E.prueba.terminada = true; C.guardar(); C.resolver();
      C.aviso('Terminó la prueba: volvió al plan ' + C.planBase().nombre + '.', { icono: 'layers', boton: 'Deshacer', fn: function () { E.prueba = antes; C.guardar(); C.resolver(); } });
    },
    'plan-cancelar-cambio': function () {
      var E = planE(), antes = C.copia(E.planProgramado);
      E.planProgramado = null; C.guardar(); C.resolver();
      C.aviso('Listo: su plan se queda como está.', { icono: 'layers', boton: 'Deshacer', fn: function () { E.planProgramado = antes; C.guardar(); C.resolver(); } });
    },
    'plan-medio': function () {
      var E = planE(), medio = E.planPago.medio;
      C.panel({
        titulo: 'Cómo le paga a Coddvisor',
        html: '<div class="opciones opciones-lista" role="radiogroup" aria-label="Medio de pago">' + D.cobroPlan.medios.map(function (m) {
          return '<button type="button" class="opcion opcion-alta" role="radio" data-valor="' + m[0] + '" aria-checked="' + (m[0] === medio) + '">' + C.ic(m[2]) + '<span class="opcion__texto"><b>' + e(m[1]) + '</b><span>' +
            (m[0] === 'transferencia' ? 'Le enviamos la cuenta y la factura al correo.' : 'Se cobra solo el día ' + D.cobroPlan.dia + ' de cada mes.') + '</span></span></button>'; }).join('') + '</div>' +
          '<p class="suave chico">En la maqueta no se guarda ninguna tarjeta ni se cobra nada.</p>',
        pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ok-medio">Guardar</button>',
        alMontar: function (el) {
          el.addEventListener('click', function (ev) { var b = ev.target.closest('[role=radio]'); if (!b) return; medio = b.dataset.valor; el.querySelectorAll('[role=radio]').forEach(function (k) { k.setAttribute('aria-checked', String(k === b)); }); });
          el.querySelector('#ok-medio').addEventListener('click', function () {
            C.dosPasos({ texto: 'Para cambiar cómo paga, escriba el código que le enviamos a su correo.', boton: 'Guardar', fn: function () {
              var antes = E.planPago.medio; E.planPago.medio = medio; C.guardar(); C.cerrarTodo(); C.resolver();
              C.aviso('Listo: desde su próximo cobro paga con ' + D.cobroPlan.medios.find(function (m) { return m[0] === medio; })[1].toLowerCase() + '.', { icono: 'circle-check', boton: 'Deshacer', fn: function () { E.planPago.medio = antes; C.guardar(); C.resolver(); } });
            } });
          });
        }
      });
    },
    'plan-factura': function (el) { C.aviso('Descargamos la factura ' + el.dataset.id + '. En la maqueta no se baja ningún archivo.', { icono: 'download' }); }
  });

  /* ---------- Sedes y cajas ---------- */
  function prendasEn(sede) {
    return C.E.productos.reduce(function (a, p) { return a + C.variantes(p).reduce(function (b, v) { return b + C.stockVar(p, v.clave, sede); }, 0); }, 0);
  }
  C.ruta('ajustes-sedes', function () {
    var E = C.E, perdidas = E.cajasPerdidas || {}, aparatos = E.cajasAparato || {};
    var tarjetaSede = function (s, nueva) {
      var cajas = D.cajas.filter(function (c) { return c.sede === s.id; });
      var gente = E.equipo.filter(function (m) { return m.situacion === 'activa' && (m.sedes === 'todas' || m.sedes.indexOf(s.id) >= 0); });
      var filaCaja = function (caja) {
        var mio = puedeAparato(s.id);
        if (perdidas[caja.id]) return fila('ban', e(caja.nombre), C.estadoHTML({ t: 'Marcada como perdida el ' + C.fecha(perdidas[caja.id]) + '. Nadie vende con ese aparato.', tono: 'error', ic: 'ban' }),
          mio ? '<button class="btn btn-2" data-accion="conectar-caja" data-id="' + e(caja.id) + '">Conectar otro aparato</button>' : '');
        var ap = aparatos[caja.id] || (caja.aparato ? { nombre: caja.aparato, desde: C.dia(caja.desde, '09:00') } : null), ab = E.dinero.cajas[caja.id];
        // Una caja recién agregada (RF-NEG-03) todavía no tiene aparato
        if (!ap) return fila('monitor', e(caja.nombre), 'Agregada el ' + C.fecha(caja.creada) + '. Todavía no tiene aparato: conecte uno para vender con ella.',
          mio || puedeCambiar() ? '<button class="btn btn-2" data-accion="conectar-caja" data-id="' + e(caja.id) + '">Conectar un aparato</button>' : '');
        return fila(/elular/.test(ap.nombre) ? 'smartphone' : 'monitor', e(caja.nombre), e(ap.nombre) + ', conectado desde el ' + C.fecha(ap.desde) + '.' +
          (ab && ab.abierta ? '<br>' + C.estadoHTML({ t: 'Abierta hoy desde las ' + C.hora(ab.abierta), tono: 'ok', ic: 'circle-check' }) : ''),
          mio ? '<button class="btn btn-2" data-accion="caja-perdida" data-id="' + e(caja.id) + '">' + C.ic('ban') + 'Marcar como perdido</button>' : '');
      };
      var filasCaja = cajas.length ? cajas.map(filaCaja).join('')
        : s.aparato ? fila('smartphone', 'Caja de ' + e(s.nombre), e(s.aparato.nombre) + ', conectado desde el ' + C.fecha(s.aparato.desde) + '.')
        : fila('monitor', 'Sin caja todavía', 'Conecte el aparato con el que van a vender aquí.', puedeAparato(s.id) || C.yoPuedo('ajustes') ? '<button class="btn btn-2" data-accion="conectar-caja" data-id="' + e(s.id) + '">Conectar un aparato</button>' : '');
      return '<section class="tarjeta-plana sede">' +
        '<div class="sede__cab"><span class="tarea__ico">' + C.ic('store') + '</span><span class="fila-ajuste__texto"><b>Sede ' + e(s.nombre) + '</b><span class="suave chico">' + e(s.direccion || 'Sin dirección') + '</span></span>' +
          (nueva ? '' : '<button class="btn btn-2" data-accion="editar-sede" data-id="' + e(s.id) + '">' + C.ic('pencil') + 'Editar</button>') + '</div>' +
        '<div class="lista-simple">' + filasCaja +
          // Otra caja en la misma sede (RF-NEG-03). Una sede recién agregada primero conecta su aparato
          (puedeCambiar() && cajas.length ? fila('plus', 'Otra caja en esta sede', 'Vende a la vez que ' + (cajas.length === 1 ? 'la otra' : 'las otras') + ', sobre el mismo stock.',
            '<button class="btn btn-2" data-accion="agregar-caja" data-id="' + e(s.id) + '">Agregar una caja</button>') : '') +
          fila('users', 'Quién vende aquí', gente.length ? gente.map(function (m) { return e(C.persona(m.id).nombre); }).join(', ') : 'Nadie todavía', '<a class="enlace" href="#equipo">Cambiar</a>') +
          fila('package', 'Stock', nueva ? 'Empieza sin prendas. Registre una compra para esta sede.' : C.cuenta(prendasEn(s.id), 'prenda', 'prendas') + ' en esta sede.', nueva ? '' : '<a class="enlace" href="#productos">Ver productos</a>') +
        '</div></section>';
    };
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Sedes y cajas', acciones: puedeCambiar() ? '<button class="btn btn-2" data-accion="agregar-sede">' + C.ic('plus') + 'Agregar una sede</button>' : '',
        bajada: 'Cada sede tiene su stock y una o más cajas. La caja vive en un aparato: si se pierde o se lo roban, márquelo aquí y nadie más vende con él.' }) + soloVer() +
      (C.meLlegaRegimen() ? C.avisosRegimen().filter(function (a) { return /^sedes-/.test(a.id); }).map(function (a) { return '<div class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>' + e(a.titulo) + '.</b> ' + e(a.texto) + '</span></div>'; }).join('') : '') +
      D.sedes.map(function (s) { return tarjetaSede(s); }).join('') + (E.sedesNuevas || []).map(function (s) { return tarjetaSede(s, true); }).join('') +
      '</div>';
    C.pantalla({ titulo: 'Sedes y cajas', activo: 'ajustes', html: html });
  });

  function panelSede(s) {
    C.panel({
      titulo: s ? 'Editar la sede ' + s.nombre : 'Agregar una sede',
      html: '<form id="form-sede" class="bloque" novalidate>' +
        campo('s-nombre', 'Nombre de la sede', '<input class="control" id="s-nombre" data-foco value="' + e(s ? s.nombre : '') + '" placeholder="Por ejemplo, Mesa Redonda">', 'Así la ve su equipo al vender y al cerrar la caja.') +
        campo('s-dir', 'Dirección', '<input class="control" id="s-dir" autocomplete="street-address" value="' + e(s ? s.direccion : '') + '">') +
        (s ? '' : '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>La sede nueva empieza sin stock y sin caja. Le pasa prendas con una compra y conecta un aparato para vender.</span></p>') +
        '</form>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-sede">' + (s ? 'Guardar' : 'Agregar la sede') + '</button>',
      alMontar: function (el) {
        el.querySelector('#form-sede').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var n = el.querySelector('#s-nombre').value.trim(), d = el.querySelector('#s-dir').value.trim();
          var repetida = D.sedes.concat(C.E.sedesNuevas || []).some(function (x) { return (!s || x.id !== s.id) && C.norm(x.nombre) === C.norm(n); });
          if (errorEn(el, 's-nombre', !n ? 'Escriba el nombre de la sede.' : repetida ? 'Ya tiene una sede con ese nombre.' : '')) { el.querySelector('#s-nombre').focus(); return; }
          if (s) {
            cambios().sedes[s.id] = { nombre: n, direccion: d }; aplicar();
            anotar('Cambió los datos de la sede ' + n, 'store');
          } else {
            (C.E.sedesNuevas = C.E.sedesNuevas || []).push({ id: 'sede-' + Date.now(), nombre: n, direccion: d, creada: C.ahora() });
            anotar('Agregó la sede ' + n, 'store');
          }
          C.guardar(); C.cerrarTodo(); C.resolver();
          var noCabe = !s && C.avisosRegimen().some(function (a) { return /^sedes-/.test(a.id); });
          C.aviso(s ? 'Guardamos la sede ' + n + '.' : 'Agregamos la sede ' + n + '.' + (noCabe ? ' No cabe en el ' + C.E.negocioDatos.regimen + ': ' + (C.meLlegaRegimen() ? 'le dejamos un aviso en Inicio.' : 'le avisamos al dueño.') : ' En la maqueta solo aparece aquí.'), { icono: noCabe ? 'alert' : 'store', ms: noCabe ? 4800 : undefined });
        });
      }
    });
  }

  /* Otra caja en la misma sede (RF-NEG-03): vende a la vez que las demás, sobre el mismo stock.
     El plan dice cuántas cajas se abren a la vez (RF-PLA-02). Si la caja nueva pasa ese cupo, se
     deja agregar y se avisa, como dice la regla «cupo-cajas»; se lee el derecho, nunca el nombre del plan. */
  function panelCaja(s) {
    var E = C.E, enSede = C.cajasDe(s.id), n = enSede.length + 1, cupo = C.derecho('cajas'), total = D.cajas.length + 1, pasa = total > cupo;
    var repetida = function (t) { return D.cajas.some(function (c) { return C.norm(c.nombre) === C.norm(t); }); };
    var sugerido = 'Caja ' + n + ' de ' + s.nombre;
    while (repetida(sugerido)) { n++; sugerido = 'Caja ' + n + ' de ' + s.nombre; }
    C.panel({
      titulo: 'Agregar una caja en ' + s.nombre,
      html: '<form id="form-caja" class="bloque" novalidate>' +
        campo('cj-nombre', 'Nombre de la caja', '<input class="control" id="cj-nombre" data-foco value="' + e(sugerido) + '">', 'Así la ve su equipo al abrirla y al cerrarla.') +
        '<p class="medio">Vende a la vez que ' + (enSede.length === 1 ? 'la otra caja' : 'las otras cajas') + ' de ' + e(s.nombre) + ', sobre el mismo stock. Se abre y se cierra por separado, y el día de la sede las suma todas.</p>' +
        '<p class="aviso info">' + C.ic('smartphone', 'ic-16') + '<span>Empieza sin aparato. Después de agregarla, conecte el aparato con el que van a vender.</span></p>' +
        (pasa ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>Tendrá más cajas que el cupo de su plan.</b> Con esta son ' + C.numero(total) + ' y su plan incluye ' + C.cuenta(cupo, 'caja abierta', 'cajas abiertas') + ' a la vez. ' +
          'Puede agregarla igual: si abren más, la caja se abre y le avisamos el mismo día. No se corta nada. <a class="enlace" href="#ajustes-plan">Ver su plan</a></span></p>' : '') +
        '</form>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-caja">Agregar la caja</button>',
      alMontar: function (el) {
        el.querySelector('#form-caja').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var nombre = el.querySelector('#cj-nombre').value.trim();
          if (errorEn(el, 'cj-nombre', !nombre ? 'Escriba el nombre de la caja.' : repetida(nombre) ? 'Ya tiene una caja con ese nombre.' : '')) { el.querySelector('#cj-nombre').focus(); return; }
          // Crear una caja es de lo delicado (el permiso lo dice en D.permisos): pide el código del correo
          C.dosPasos({ texto: 'Para agregar una caja, escriba el código que le enviamos a su correo.', boton: 'Agregar la caja', fn: function () {
            var caja = { id: 'caja-' + Date.now(), nombre: nombre, sede: s.id, desde: 0, creada: C.ahora(), quien: E.sesion.persona };
            (E.cajasNuevas = E.cajasNuevas || []).push(caja); aplicar();
            anotar('Agregó «' + nombre + '» a la sede ' + s.nombre, 'monitor');
            C.guardar(); C.cerrarTodo(); repintar();
            C.aviso('Agregamos «' + nombre + '» a la sede ' + s.nombre + '.' + (pasa ? ' Son más que el cupo de su plan: le avisamos si abren más de ' + C.numero(cupo) + ' a la vez.' : ' Conecte un aparato para vender con ella.'),
              { icono: pasa ? 'alert' : 'monitor', ms: pasa ? 4800 : undefined, boton: 'Deshacer', fn: function () {
                E.cajasNuevas = E.cajasNuevas.filter(function (c) { return c.id !== caja.id; }); aplicar(); historial().shift(); C.guardar(); repintar(); } });
          } });
        });
      }
    });
  }

  Object.assign(C.acciones, {
    'agregar-caja': function (el) { if (puedeCambiar()) panelCaja(C.sede(el.dataset.id)); },
    'agregar-sede': function () { panelSede(null); },
    'editar-sede': function (el) { panelSede(C.sede(el.dataset.id)); },
    'caja-perdida': function (el) {
      var caja = D.cajas.find(function (c) { return c.id === el.dataset.id; }), ap = (C.E.cajasAparato || {})[caja.id] || { nombre: caja.aparato };
      // Lo que el aparato guardó sin internet y no subió: solo el que venía de ejemplo
      var pend = (C.E.cajasAparato || {})[caja.id] ? [] : (D.aparatoSinSubir[caja.id] || []);
      var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">¿Marcar «' + e(ap.nombre) + '» como perdido o robado?</h2>' +
        '<p class="medio">Desde ese momento no puede vender, subir ventas ni ver los datos de su negocio. Lo que ya subió queda igual: sus ventas, sus cobros y su caja.</p>' +
        (pend.length ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Ese aparato tiene ' + C.cuenta(pend.length, 'venta guardada', 'ventas guardadas') + ' sin internet que todavía no subió. Si intenta subirlas, no se pierden: le llegan a «Por resolver» para que el dueño decida. En la maqueta lo intenta apenas lo marca.</span></p>' : '') +
        '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-2 btn-peligro" id="ok-perdido" style="flex:1">' + C.ic('ban') + 'Marcar como perdido</button></div></div>', 'dialogo-chico');
      dlg.querySelector('h2').focus();
      dlg.querySelector('#ok-perdido').addEventListener('click', function () {
        C.cerrar();
        C.dosPasos({
          texto: 'Para marcar un aparato como perdido, escriba el código que le enviamos a su correo.',
          boton: 'Marcar como perdido',
          fn: function () {
            var E = C.E, f = C.ahora();
            (E.cajasPerdidas = E.cajasPerdidas || {})[caja.id] = f;
            anotar('Marcó como perdido el aparato de la ' + caja.nombre.toLowerCase(), 'ban');
            if (pend.length && !(E.porResolver || []).some(function (x) { return x.tipo === 'aparato' && x.caja === caja.id; })) {
              (E.porResolver = E.porResolver || []).push({ id: 'pr-aparato-' + caja.id, tipo: 'aparato', fecha: f + 60000, caja: caja.id, sede: caja.sede, aparato: ap.nombre, quien: E.sesion.persona,
                ventas: pend.map(function (x) {
                  return { fecha: C.dia(x.dia, x.hora), vendedor: x.vendedor, comp: x.comp, lineas: x.lineas.map(function (l) { var p = C.producto(l[0]); return { p: l[0], v: l[1], cant: l[2], precio: p.precio, costo: p.costo }; }) };
                }) });
            }
            C.guardar(); C.resolver();
            C.aviso('Listo: ese aparato ya no puede entrar.' + (pend.length ? ' Intentó subir ' + C.cuenta(pend.length, 'venta', 'ventas') + ': están en «Por resolver».' : ' Conecte otro para seguir vendiendo.'), { icono: 'ban', boton: 'Conectar otro', fn: function () { conectar(caja.id); } });
          }
        });
      });
    },
    'conectar-caja': function (el) { conectar(el.dataset.id); }
  });

  // Conectar un aparato: se muestra un código que se escribe en el aparato nuevo
  function conectar(id) {
    var letras = 'ACDEFHJKLMNPRTUVWXY3479', cod = '';
    for (var i = 0; i < 6; i++) cod += letras.charAt(Math.floor(Math.random() * letras.length));
    var caja = D.cajas.find(function (c) { return c.id === id; });
    var el = C.dialogo('<div class="dialogo__cuerpo"><span class="sello-ok sello-neutro">' + C.ic('smartphone', 'ic-28') + '</span>' +
      '<h2 tabindex="-1">Conecte el aparato nuevo</h2>' +
      '<p class="medio">En el aparato nuevo, entre a Coddvisor con la cuenta de quien vende y elija «Usar como caja». Le pedirá este código:</p>' +
      '<p class="codigo-grande mono" aria-label="Código ' + cod.split('').join(' ') + '">' + cod.slice(0, 3) + ' ' + cod.slice(3) + '</p>' +
      '<p class="campo__nota">Vale una sola vez y vence en 10 minutos.</p>' +
      (caja ? '<p class="medio chico">Queda atado a la ' + e(caja.nombre.charAt(0).toLowerCase() + caja.nombre.slice(1)) + ', en la sede ' + e(C.sede(caja.sede).nombre) + ': con ese aparato solo se vende ahí.</p>' : '') +
      '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" data-accion="caja-conectada" style="flex:1">Ya lo conecté</button></div>' +
      '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta, «Ya lo conecté» hace como si el aparato hubiera escrito el código.</span></p></div>', 'dialogo-chico');
    el.querySelector('h2').focus();
    C.acciones['caja-conectada'] = function () {
      if (caja) {
        delete (C.E.cajasPerdidas || {})[id];
        (C.E.cajasAparato = C.E.cajasAparato || {})[id] = { nombre: 'Aparato nuevo', desde: C.ahora() };
        anotar('Conectó un aparato nuevo a la ' + caja.nombre.toLowerCase(), 'smartphone');
      } else {
        var s = (C.E.sedesNuevas || []).find(function (x) { return x.id === id; });
        if (s) s.aparato = { nombre: 'Aparato nuevo', desde: C.ahora() };
        anotar('Conectó un aparato a la sede ' + (s ? s.nombre : 'nueva'), 'smartphone');
      }
      C.guardar(); C.cerrarTodo(); C.resolver();
      C.aviso('Aparato conectado. Ya pueden vender con él.', { icono: 'smartphone' });
    };
  }

  /* ---------- Comprobantes ---------- */
  C.ruta('ajustes-comprobantes', function () {
    var E = C.E, nd = E.negocioDatos;
    var nuevas = E.seriesNuevas || [];
    var filaComp = function (c, serie, sede, siguiente) {
      var nota = c.impuesto ? (c.pideRuc ? 'Lleva IGV y pide el RUC del cliente.' : 'Lleva IGV.') : 'Recibo interno: no se envía a SUNAT.';
      return fila('file-text', e(c.nombre) + ' <span class="mono">' + e(serie) + '</span>',
        (sede ? 'Para la sede ' + e(C.sede(sede).nombre) : 'Para todas las sedes') + '. ' + nota +
        '<br>La próxima es <span class="mono nw">' + e(serie + '-' + String(siguiente).padStart(c.digitos, '0')) + '</span>.',
        c.impuesto && !nd.ruc ? '<span class="etiqueta">Necesita RUC</span>' : '');
    };
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Comprobantes', acciones: puedeCambiar() ? '<button class="btn btn-2" data-accion="agregar-serie">' + C.ic('plus') + 'Agregar una serie</button>' : '',
        bajada: 'Qué entrega en cada venta y con qué serie. La numeración sigue sola, sin saltos.' }) + soloVer() +
      '<section class="tarjeta-plana lista-simple">' +
        (nd.ruc ? fila('cloud-check', 'Envío a SUNAT', 'Sus boletas y facturas se envían solas al emitirlas.', C.estadoHTML({ t: 'Conectado', tono: 'ok', ic: 'circle-check' }))
          : fila('cloud-check', 'Envío a SUNAT', 'Cuando agregue su RUC podrá entregar boletas y facturas.', '<a class="btn btn-2" href="#ajustes-negocio">Agregar mi RUC</a>')) +
      '</section>' +
      '<section class="bloque"><h2>Series</h2><div class="tarjeta-plana lista-simple">' +
        D.comprobantes.filter(function (c) { return c.electronico; }).map(function (c) { return filaComp(c, c.serie, null, E.contadores[c.id]); }).join('') +
        nuevas.map(function (n) { return filaComp(C.tipoComp(n.tipo), n.serie, n.sede, 1); }).join('') +
      '</div></section>' +
      '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Un comprobante entregado no se borra. Si se equivocó, abra la venta y elija «Anular la venta».</span></p>' +
      '</div>';
    C.pantalla({ titulo: 'Comprobantes', activo: 'ajustes', html: html });
  });
  C.acciones['agregar-serie'] = function () {
    C.panel({
      titulo: 'Agregar una serie',
      html: '<form id="form-serie" class="bloque" novalidate>' +
        campo('se-tipo', 'Comprobante', '<select class="control" id="se-tipo" data-foco>' + D.comprobantes.filter(function (c) { return c.electronico; }).map(function (c) { return '<option value="' + c.id + '">' + e(c.nombre) + '</option>'; }).join('') + '</select>') +
        campo('se-serie', 'Serie', '<input class="control mono" id="se-serie" maxlength="4" autocapitalize="characters" placeholder="' + e(D.comprobantes[0].serie.slice(0, -1) + '2') + '">', 'Cuatro letras o números. Sirve, por ejemplo, para que cada sede lleve su propia numeración.') +
        campo('se-sede', 'Sede', '<select class="control" id="se-sede"><option value="">Todas las sedes</option>' + D.sedes.map(function (s) { return '<option value="' + s.id + '">' + e(s.nombre) + '</option>'; }).join('') + '</select>') +
        '</form>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-serie">Agregar la serie</button>',
      alMontar: function (el) {
        var tipo = el.querySelector('#se-tipo'), serie = el.querySelector('#se-serie');
        var sugerir = function () { var c = C.tipoComp(tipo.value); serie.placeholder = c.serie.slice(0, -1) + (+c.serie.slice(-1) + 1); };
        tipo.addEventListener('change', sugerir); sugerir();
        el.querySelector('#form-serie').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var c = C.tipoComp(tipo.value), v = serie.value.trim().toUpperCase(), sede = el.querySelector('#se-sede').value;
          var usadas = D.comprobantes.map(function (x) { return x.serie; }).concat((C.E.seriesNuevas || []).map(function (x) { return x.serie; }));
          // La primera letra la dice la serie que ya tiene ese comprobante: es un dato, no una regla escrita aquí
          var msg = !/^[A-Z0-9]{4}$/.test(v) ? 'La serie lleva cuatro letras o números, como ' + serie.placeholder + '.'
            : v.charAt(0) !== c.serie.charAt(0) ? 'Las series de ' + c.nombre.toLowerCase() + ' empiezan con ' + c.serie.charAt(0) + '.'
            : usadas.indexOf(v) >= 0 ? 'Ya usa la serie ' + v + '. Elija otra.' : '';
          if (errorEn(el, 'se-serie', msg)) { serie.focus(); return; }
          (C.E.seriesNuevas = C.E.seriesNuevas || []).push({ tipo: c.id, serie: v, sede: sede || null });
          anotar('Agregó la serie ' + v + ' de ' + c.nombre.toLowerCase(), 'file-text');
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Agregamos la serie ' + v + '. Empieza en el número 1.', { icono: 'file-text' });
        });
      }
    });
  };

  /* ---------- Medios de cobro y su dinero ---------- */
  // Antes de cambiar adónde entra un medio, lo ya cobrado queda donde entró
  function sellarLugares(medio) {
    C.E.ventas.forEach(function (v) { (v.cobros || []).forEach(function (c) { if (c.medio === medio && !c.lugar) c.lugar = C.lugarDe(c.medio, v.sede); }); });
    C.E.compras.forEach(function (k) { (k.pagos || []).forEach(function (p) { if (p.medio === medio && !p.desde) p.desde = C.lugarDe(p.medio, k.sede); }); });
  }
  function destinos(sel) {
    return '<option value="caja"' + (sel === 'caja' ? ' selected' : '') + '>Caja de la sede</option>' +
      D.lugaresDinero.filter(function (l) { return l.tipo !== 'caja'; }).map(function (l) { return '<option value="' + l.id + '"' + (sel === l.id ? ' selected' : '') + '>' + e(l.nombre) + '</option>'; }).join('');
  }
  function pct(n) { return (Math.round(n * 10000) / 100).toLocaleString('es-PE', { maximumFractionDigits: 2 }) + '%'; }
  function nombreDestino(id) { return id === 'caja' ? 'la caja de la sede donde cobra' : C.lugar(id).nombre.replace(/^Cuenta/, 'la cuenta'); }
  C.ruta('ajustes-dinero', function () {
    var ver = !puedeCambiar() ? ' disabled' : '';
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Medios de cobro y su dinero', bajada: 'Con qué le pagan y adónde entra cada sol. Así «Cajas y su dinero» le dice cuánto tiene en cada lugar.' }) + soloVer() +
      // RF-CAJ-01: los medios con que cobra la tienda. Se agregan como dato y ninguno se borra: se desactiva
      '<section class="bloque"><div class="bloque__enc"><h2>Medios de cobro</h2>' + (ver ? '' : '<button class="btn btn-2" data-accion="agregar-medio">' + C.ic('plus') + 'Agregar un medio de cobro</button>') + '</div>' +
      '<div class="tarjeta-plana lista-simple">' + MEDIOS.map(function (m) {
        var activo = m.estado !== 'inactivo', fijo = m.id === D.medioDeCaja;
        var interruptor = '<label class="interruptor"><input type="checkbox" data-cambio="medio-activo" data-id="' + e(m.id) + '"' + (activo ? ' checked' : '') + (fijo || ver ? ' disabled' : '') +
          ' aria-label="Cobrar con ' + e(m.nombre) + '"><span class="pista"></span><span class="suave chico b4-palabra">' + (fijo ? 'Siempre' : activo ? 'Activo' : 'Desactivado') + '</span></label>';
        if (!activo) return fila(m.icono, e(m.nombre), C.estadoHTML({ t: 'Ya no aparece al cobrar', tono: 'neutro', ic: 'ban' }), interruptor, 'fila-medio');
        return fila(m.icono, e(m.nombre), m.comision != null ? 'Le cobran ' + pct(m.comision) + ' por cada venta.' : m.lugar === 'caja' ? 'Entra a la caja de la sede donde cobra.' : 'Sin comisión.',
          (m.comision != null ? '<label class="control-pct"><span class="oculto">Comisión de ' + e(m.nombre.toLowerCase()) + ', en porcentaje</span><input class="control mono" inputmode="decimal" value="' + e(String(Math.round(m.comision * 10000) / 100)) + '" data-cambio="medio-comision" data-id="' + e(m.id) + '"' + ver + '><span>%</span></label>' : '') +
          '<label class="control-pct"><span>Entra a</span><span class="oculto"> lo que cobra con ' + e(m.nombre) + '</span><select class="control control-auto" data-cambio="medio-lugar" data-id="' + e(m.id) + '"' + ver + '>' + destinos(m.lugar) + '</select></label>' + interruptor, 'fila-medio');
      }).join('') + '</div><p class="campo__nota">Si cambia adónde entra un medio, lo que ya cobró se queda donde entró.' + (ver ? ' Un medio desactivado' : ' Si ya no cobra con uno, desactívelo:') + ' deja de aparecer al cobrar y lo que cobró con él queda igual.</p></section>' +
      '<section class="bloque"><div class="bloque__enc"><h2>Dónde guarda su dinero</h2>' + (ver ? '' : '<button class="btn btn-2" data-accion="agregar-lugar">' + C.ic('plus') + 'Agregar un lugar</button>') + '</div>' +
      '<div class="tarjeta-plana lista-simple">' + D.lugaresDinero.map(function (l) {
        var det = l.detalle || (l.tipo === 'caja' ? 'El efectivo de la sede' : '');
        return fila(l.icono, e(l.nombre), (det ? e(det) + '<br>' : '') + 'Hoy tiene <span class="num">' + C.soles(C.saldoLugar(l.id)) + '</span>.',
          l.tipo === 'caja' ? '<a class="enlace" href="#ajustes-sedes">Ver en Sedes y cajas</a>' : (ver ? '' : '<button class="btn btn-2" data-accion="editar-lugar" data-id="' + l.id + '">' + C.ic('pencil') + 'Editar</button>'));
      }).join('') + '</div></section>' +
      '</div>';
    C.pantalla({ titulo: 'Medios de cobro y su dinero', activo: 'ajustes', html: html });
  });
  /* Agregar un lugar o un medio de cobro (RF-CAJ-01). Un medio nuevo, por ejemplo otra billetera,
     se agrega como dato y dice adónde cae su dinero: la caja, una cuenta o un aplicativo. */
  function tipoLugar(id) { return D.tiposLugar.find(function (x) { return x.id === id; }) || D.tiposLugar[0]; }
  // Los campos de un lugar nuevo: los usan «Agregar un lugar» y «Agregar un medio de cobro»
  function camposLugar(pre, tipo) {
    var t = tipoLugar(tipo);
    return '<div class="campo"><span class="campo__rotulo" id="' + pre + '-rot">¿Qué es?</span><div class="opciones" role="radiogroup" aria-labelledby="' + pre + '-rot">' + D.tiposLugar.map(function (x) {
        return '<button type="button" class="opcion" role="radio" data-lugar-tipo="' + x.id + '" aria-checked="' + (x.id === t.id) + '">' + C.ic(x.icono) + e(x.t) + '</button>';
      }).join('') + '</div></div>' +
      campo(pre + '-nombre', 'Nombre del lugar', '<input class="control" id="' + pre + '-nombre" placeholder="Por ejemplo, ' + e(t.nombre) + '">', 'Así aparece en «Cajas y su dinero» y al pagar una compra.') +
      campo(pre + '-detalle', 'Para reconocerlo', '<input class="control" id="' + pre + '-detalle" placeholder="Por ejemplo, ' + e(t.detalle) + '">', e(t.nota)) +
      campo(pre + '-saldo', '¿Cuánto tiene hoy ahí?', '<span class="control-pct"><span>S/</span><input class="control mono" id="' + pre + '-saldo" inputmode="decimal" placeholder="0.00"></span>', 'Si lo deja vacío, empieza en cero.');
  }
  function montarLugar(el, pre) {
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-lugar-tipo]'); if (!b) return;
      el.querySelectorAll('[data-lugar-tipo]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
      var t = tipoLugar(b.dataset.lugarTipo);
      el.querySelector('#' + pre + '-nombre').placeholder = 'Por ejemplo, ' + t.nombre;
      var det = el.querySelector('#' + pre + '-detalle');
      det.placeholder = 'Por ejemplo, ' + t.detalle;
      det.closest('.campo').querySelector('.campo__nota').textContent = t.nota;
    });
  }
  // Lee y revisa los campos: devuelve el lugar, o nada si algo está mal
  function leerLugar(el, pre) {
    var v = function (id) { return el.querySelector('#' + pre + '-' + id).value.trim(); };
    var t = tipoLugar(el.querySelector('[data-lugar-tipo][aria-checked="true"]').dataset.lugarTipo);
    var n = v('nombre'), d = v('detalle'), s = v('saldo') ? C.leerMonto(v('saldo')) : 0;
    var mal = errorEn(el, pre + '-nombre', !n ? 'Escriba un nombre.' : D.lugaresDinero.some(function (l) { return C.norm(l.nombre) === C.norm(n); }) ? 'Ya tiene un lugar con ese nombre.' : '');
    mal = errorEn(el, pre + '-detalle', t.cuenta && /\d{8,}/.test(d.replace(/\s/g, '')) ? 'Escriba solo los últimos cuatro números de la cuenta.' : '') || mal;
    mal = errorEn(el, pre + '-saldo', isNaN(s) || s < 0 ? 'Escriba cuánto tiene, por ejemplo 350.' : '') || mal;
    return mal ? null : { nombre: n, tipo: t.id, icono: t.icono, detalle: d, saldo: Math.round(s * 100) / 100 };
  }
  function enfocarError(el) { var p = el.querySelector('[aria-invalid="true"]'); if (p) p.focus(); }
  function panelLugar() {
    var E = C.E;
    C.panel({
      titulo: 'Agregar un lugar',
      html: '<form id="form-lugar-nuevo" class="bloque" novalidate>' +
        '<p class="medio">Una cuenta o una billetera donde cae su dinero. Las cajas se agregan en <a class="enlace" href="#ajustes-sedes">Sedes y cajas</a>.</p>' +
        camposLugar('lg', D.tiposLugar[0].id) + '</form>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-lugar-nuevo">Agregar el lugar</button>',
      alMontar: function (el) {
        montarLugar(el, 'lg');
        el.querySelector('#form-lugar-nuevo').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var l = leerLugar(el, 'lg');
          if (!l) { enfocarError(el); return; }
          l = Object.assign({ id: 'lugar-' + Date.now(), creado: C.ahora(), quien: E.sesion.persona }, l);
          (E.lugaresNuevos = E.lugaresNuevos || []).push(l); aplicar();
          anotar('Agregó «' + l.nombre + '» a los lugares donde guarda su dinero', l.icono);
          C.guardar(); C.cerrarTodo(); repintar();
          C.aviso('Agregamos «' + l.nombre + '». Ya puede elegirlo en «Entra a».', { icono: l.icono, boton: 'Deshacer', fn: function () {
            E.lugaresNuevos = E.lugaresNuevos.filter(function (x) { return x.id !== l.id; }); aplicar(); historial().shift(); C.guardar(); repintar(); } });
        });
      }
    });
  }
  function panelMedio() {
    var E = C.E, tipo = D.tiposMedio[0], tocoDestino = false, tocoOperacion = false, NUEVO = 'nuevo';
    // Adónde suele caer un medio de ese tipo: el primer lugar de esa clase, o la caja
    var destinoDe = function (t) { var l = D.lugaresDinero.find(function (x) { return x.tipo === t.lugar && x.tipo !== 'caja'; }); return l ? l.id : 'caja'; };
    var rotOperacion = 'Anotar el número de operación al cobrar';
    C.panel({
      titulo: 'Agregar un medio de cobro',
      html: '<form id="form-medio" class="bloque" novalidate>' +
        '<div class="campo"><span class="campo__rotulo" id="md-rot">¿Cómo le pagan?</span><div class="opciones" role="radiogroup" aria-labelledby="md-rot">' + D.tiposMedio.map(function (t) {
          return '<button type="button" class="opcion" role="radio" data-medio-tipo="' + t.id + '" aria-checked="' + (t === tipo) + '">' + C.ic(t.icono) + e(t.t) + '</button>';
        }).join('') + '</div><p class="campo__nota" id="md-tipo-nota" aria-live="polite">' + e(tipo.d) + '</p></div>' +
        campo('md-nombre', 'Nombre', '<input class="control" id="md-nombre" data-foco placeholder="Por ejemplo, ' + e(tipo.ej) + '">', 'Así lo ve quien cobra.') +
        campo('md-lugar', '¿Adónde entra el dinero?', '<select class="control" id="md-lugar">' + destinos(destinoDe(tipo)) + '<option value="' + NUEVO + '">Un lugar nuevo…</option></select>', 'Solo lo que entra a la caja se cuenta al cerrarla.') +
        '<div id="md-nuevo" class="bloque b4-anidado" hidden>' + camposLugar('ml', tipo.lugar) + '</div>' +
        campo('md-comision', 'Comisión por cada venta', '<span class="control-pct"><input class="control mono" id="md-comision" inputmode="decimal" placeholder="0"><span>%</span></span>', 'Si no le cobran comisión, déjelo vacío.') +
        '<div class="campo"><div class="casilla-fila">' + C.casilla('id="md-operacion"' + (tipo.operacion ? ' checked' : ''), rotOperacion) + '<label for="md-operacion">' + rotOperacion + '</label></div>' +
          '<p class="campo__nota">Así el mismo pago no se registra dos veces.</p></div>' +
        '</form>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-medio">Agregar el medio</button>',
      alMontar: function (el) {
        var sel = el.querySelector('#md-lugar'), nuevo = el.querySelector('#md-nuevo'), nombre = el.querySelector('#md-nombre'), oper = el.querySelector('#md-operacion');
        montarLugar(nuevo, 'ml');
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-medio-tipo]'); if (!b) return;
          tipo = D.tiposMedio.find(function (t) { return t.id === b.dataset.medioTipo; });
          el.querySelectorAll('[data-medio-tipo]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
          el.querySelector('#md-tipo-nota').textContent = tipo.d;
          nombre.placeholder = 'Por ejemplo, ' + tipo.ej;
          // Lo que la persona ya eligió no se le cambia
          if (!tocoOperacion) oper.checked = !!tipo.operacion;
          if (!tocoDestino) sel.value = destinoDe(tipo);
        });
        oper.addEventListener('change', function () { tocoOperacion = true; });
        sel.addEventListener('change', function () {
          tocoDestino = true;
          nuevo.hidden = sel.value !== NUEVO;
          if (!nuevo.hidden) {
            var t = nuevo.querySelector('[data-lugar-tipo="' + tipoLugar(tipo.lugar).id + '"]'); if (t) t.click();
            var n = nuevo.querySelector('#ml-nombre'); if (!n.value) n.value = nombre.value.trim();
            n.focus();
          }
        });
        el.querySelector('#form-medio').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var n = nombre.value.trim(), igual = MEDIOS.find(function (m) { return C.norm(m.nombre) === C.norm(n); });
          var comTxt = el.querySelector('#md-comision').value.trim(), com = comTxt ? C.leerMonto(comTxt) : 0;
          var mal = errorEn(el, 'md-nombre', !n ? 'Escriba el nombre del medio.' : !igual ? '' : igual.estado === 'inactivo' ? 'Ya tiene «' + igual.nombre + '», desactivado. Vuelva a activarlo en la lista.' : 'Ya cobra con «' + igual.nombre + '».');
          mal = errorEn(el, 'md-comision', isNaN(com) || com < 0 || com > 20 ? 'Escriba la comisión como un número entre 0 y 20, por ejemplo 3,99.' : '') || mal;
          var lugar = sel.value === NUEVO ? leerLugar(nuevo, 'ml') : null;
          if (mal || (sel.value === NUEVO && !lugar)) { enfocarError(el); return; }
          var sello = Date.now(), ahora = C.ahora(), quien = E.sesion.persona;
          if (lugar) { lugar = Object.assign({ id: 'lugar-' + sello, creado: ahora, quien: quien }, lugar); (E.lugaresNuevos = E.lugaresNuevos || []).push(lugar); }
          var medio = { id: 'medio-' + sello, nombre: n, icono: tipo.icono, tipo: tipo.id, lugar: lugar ? lugar.id : sel.value, creado: ahora, quien: quien };
          if (oper.checked) medio.operacion = true;
          if (com) medio.comision = Math.round(com * 100) / 10000;
          (E.mediosNuevos = E.mediosNuevos || []).push(medio); aplicar();
          anotar('Agregó el medio de cobro ' + n + ': entra a ' + nombreDestino(medio.lugar), tipo.icono);
          C.guardar(); C.cerrarTodo(); repintar();
          C.aviso('Agregamos ' + n + '. Ya aparece al cobrar y entra a ' + nombreDestino(medio.lugar) + '.', { icono: tipo.icono, boton: 'Deshacer', fn: function () {
            E.mediosNuevos = E.mediosNuevos.filter(function (m) { return m.id !== medio.id; });
            if (lugar) E.lugaresNuevos = E.lugaresNuevos.filter(function (l) { return l.id !== lugar.id; });
            aplicar(); historial().shift(); C.guardar(); repintar(); } });
        });
      }
    });
  }

  Object.assign(C.acciones, {
    'agregar-medio': function () { if (puedeCambiar()) panelMedio(); },
    'agregar-lugar': function () { if (puedeCambiar()) panelLugar(); },
    // Nada se borra: un medio que ya no se usa se desactiva y se vuelve a activar cuando haga falta
    'medio-activo': function (el) {
      var m = C.medio(el.dataset.id), on = el.checked, x = cambios().medios;
      if (!puedeCambiar() || m.id === D.medioDeCaja) { el.checked = !on; return; }
      x[m.id] = Object.assign(x[m.id] || {}, { estado: on ? 'activo' : 'inactivo' }); aplicar();
      anotar((on ? 'Volvió a activar' : 'Desactivó') + ' el medio de cobro ' + m.nombre, m.icono);
      C.guardar(); repintar();
      var otra = document.querySelector('[data-cambio="medio-activo"][data-id="' + m.id + '"]'); if (otra) otra.focus({ preventScroll: true });
      C.aviso(on ? 'Activamos ' + m.nombre + '. Ya aparece al cobrar.' : 'Desactivamos ' + m.nombre + '. Ya no aparece al cobrar; lo que cobró con él queda igual.', { icono: m.icono, boton: 'Deshacer', fn: function () {
        x[m.id].estado = on ? 'inactivo' : 'activo'; aplicar(); historial().shift(); C.guardar(); repintar(); } });
    },
    'medio-lugar': function (el) {
      var m = C.medio(el.dataset.id), antes = m.lugar;
      sellarLugares(m.id);
      var x = cambios().medios[m.id] = Object.assign(cambios().medios[m.id] || {}, { lugar: el.value });
      aplicar();
      anotar('Ahora lo que cobra con ' + m.nombre + ' entra a ' + nombreDestino(el.value), 'wallet');
      C.guardar(); C.resolver();
      C.aviso('Desde ahora, lo que cobra con ' + m.nombre + ' entra a ' + nombreDestino(el.value) + '.', { icono: 'wallet', boton: 'Deshacer', fn: function () { x.lugar = antes; aplicar(); C.guardar(); C.resolver(); } });
    },
    'medio-comision': function (el) {
      var m = C.medio(el.dataset.id), v = C.leerMonto(el.value);
      if (isNaN(v) || v < 0 || v > 20) {
        el.setAttribute('aria-invalid', 'true');
        C.aviso('Escriba la comisión como un número entre 0 y 20, por ejemplo 3,99.', { icono: 'alert' });
        return;
      }
      cambios().medios[m.id] = Object.assign(cambios().medios[m.id] || {}, { comision: Math.round(v * 100) / 10000 });
      aplicar(); anotar('Cambió la comisión de ' + m.nombre.toLowerCase() + ' a ' + pct(v / 100), 'credit-card');
      C.guardar(); C.resolver();
      C.aviso('Guardamos la comisión de ' + m.nombre.toLowerCase() + ': ' + pct(v / 100) + '.', { icono: 'credit-card' });
    },
    'editar-lugar': function (el) {
      var l = C.lugar(el.dataset.id);
      C.panel({
        titulo: 'Editar ' + l.nombre,
        html: '<form id="form-lugar" class="bloque" novalidate>' +
          campo('l-nombre', 'Nombre', '<input class="control" id="l-nombre" data-foco value="' + e(l.nombre) + '">', 'Así aparece en «Cajas y su dinero» y al pagar una compra.') +
          campo('l-detalle', 'Para reconocerlo', '<input class="control" id="l-detalle" value="' + e(l.detalle || '') + '" placeholder="Por ejemplo, ' + e(tipoLugar(l.tipo).detalle) + '">', e(tipoLugar(l.tipo).nota)) +
          '</form>',
        pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-lugar">Guardar</button>',
        alMontar: function (p) {
          p.querySelector('#form-lugar').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var n = p.querySelector('#l-nombre').value.trim(), d = p.querySelector('#l-detalle').value.trim();
            if (errorEn(p, 'l-nombre', !n ? 'Escriba un nombre.' : '')) return;
            // Solo una cuenta lleva número que no se escribe completo: el celular de una billetera sí va entero
            if (errorEn(p, 'l-detalle', tipoLugar(l.tipo).cuenta && /\d{8,}/.test(d.replace(/\s/g, '')) ? 'Escriba solo los últimos cuatro números de la cuenta.' : '')) return;
            cambios().lugares[l.id] = { nombre: n, detalle: d }; aplicar();
            anotar('Cambió el nombre de ' + n, 'landmark');
            C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso('Guardamos ' + n + '.', { icono: 'landmark' });
          });
        }
      });
    }
  });

  /* ---------- Reglas de su tienda (RF-REG-01) ----------
     Cada regla nace con su valor de fábrica. El dueño la cambia y queda anotado
     desde cuándo y quién; el resto la ve. Ninguna vive en el programa.
     Una regla sale si su plan trae lo que ella gobierna: «funcion», la función del plan (D.funcionesPlan), y
     «ruta», la pantalla de la que depende, que además tiene que estar prendida en Módulos. Lo que el plan no
     trae no aparece, ni sus reglas (cambio del 8-dic-2026, a pedido de la fundadora). Su valor queda
     guardado y vuelve a salir como estaba si el plan lo trae otra vez. Un grupo sin reglas no se dibuja. */
  function reglaSale(def) {
    return (!def.funcion || C.tieneFuncion(def.funcion)) &&
      (!def.ruta || (C.existeRuta(def.ruta) && !C.rutaSinPlan(def.ruta) && !C.moduloApagado(def.ruta)));
  }
  // Un grupo que junta varias funciones del plan («partes»: [función, nombre]) se nombra con las que el plan trae:
  // con solo las comisiones dice «Comisiones», no «Conteos, reposición y comisiones». «grupo» sigue siendo su id
  function tituloGrupo(g) {
    var l = (g.partes || []).filter(function (p) { return C.tieneFuncion(p[0]); }).map(function (p) { return p[1]; });
    if (!g.partes || !l.length) return g.grupo;
    var t = l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0];
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function gruposReglas() {
    return D.reglas.map(function (g) { return { grupo: g.grupo, titulo: tituloGrupo(g), items: g.items.filter(reglaSale) }; })
      .filter(function (g) { return g.items.length; });
  }
  // Se cuentan las que se ven en «Reglas de su tienda», para que la tarjeta y la pantalla digan lo mismo. La que su
  // dueño devolvió con «Volver al de fábrica» sigue a la fábrica (C.reglaSigueFabrica): no es una regla cambiada
  function reglasCambiadas() {
    var r = C.E.reglas || {};
    return gruposReglas().reduce(function (n, g) {
      return n + g.items.filter(function (def) { return r[def.id] && !C.reglaSigueFabrica(r[def.id]); }).length;
    }, 0);
  }
  function reglasTxt() { return 'Topes de descuento, quién autoriza, desde cuánto se confirma un Yape y cómo se cierra la caja.'; }
  function opcionesRegla(def) { return def.tipo === 'si-no' ? [[true, 'Sí'], [false, 'No']] : def.opciones; }
  // Debajo del valor: «Como viene de fábrica» si nadie la cambió; quién la cambió y desde cuándo; o, si su dueño la
  // devolvió con «Volver al de fábrica», que está como viene de fábrica, desde cuándo y quién la devolvió
  function valorRegla(def) {
    var r = (C.E.reglas || {})[def.id] || {}, deFabrica = !r.quien || r.quien === 'fabrica';
    return '<span class="regla__valor"><b' + (opcionesRegla(def) ? '' : ' class="num"') + '>' + e(C.textoRegla(def, C.regla(def.id))) + '</b>' +
      '<span class="suave chico">' + (deFabrica ? 'Como viene de fábrica' : (C.reglaSigueFabrica(r) ? 'Como viene de fábrica desde el ' : 'Desde el ') + C.fecha(r.desde) + ', ' + e(C.persona(r.quien).nombre)) + '</span></span>';
  }
  C.ruta('ajustes-reglas', function () {
    var cambia = puedeCambiar(), hay = false;
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Reglas de su tienda', bajada: 'Cómo trabaja su tienda. Cada regla viene lista de fábrica y usted la cambia cuando quiera.' }) +
      (cambia ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Solo quien es dueño del negocio cambia las reglas. Usted puede verlas.</span></p>') +
      gruposReglas().map(function (g) {
        return '<section class="bloque"><h2>' + e(g.titulo) + '</h2><div class="tarjeta-plana lista-simple">' + g.items.map(function (def) {
          if (def.propuesto) hay = true;
          return '<div class="fila-ajuste regla"><span class="fila-ajuste__texto"><b>' + e(def.t) + (def.propuesto ? ' <span class="etiqueta">Propuesta</span>' : '') + '</b>' +
            (def.d ? '<span class="suave chico">' + e(def.d) + '</span>' : '') + '</span>' +
            '<span class="fila-ajuste__fin">' + valorRegla(def) +
            (cambia ? '<button class="btn btn-2" data-accion="cambiar-regla" data-id="' + def.id + '" aria-label="Cambiar la regla: ' + e(def.t) + '">' + C.ic('pencil') + 'Cambiar</button>' : '') + '</span></div>';
        }).join('') + '</div></section>';
      }).join('') +
      '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Las tasas de impuestos y los montos que pone la ley no son reglas de su tienda: los fija SUNAT y no se cambian aquí.</span></p>' +
      (hay ? '<p class="suave chico">En la maqueta, «Propuesta» marca una regla que el requerimiento todavía no confirma.</p>' : '') +
      '</div>';
    C.pantalla({ titulo: 'Reglas de su tienda', activo: 'ajustes', html: html });
  });
  C.acciones['cambiar-regla'] = function (el) {
    var def = C.reglaDef(el.dataset.id), actual = C.regla(def.id), elegido = actual, ops = opcionesRegla(def);
    var pctVer = function (v) { return def.tipo === 'pct' ? Math.round(v * 10000) / 100 : v; };
    var cuerpo = ops
      ? '<div class="campo"><span class="campo__rotulo" id="rg-rot">' + e(def.t) + '</span><div class="opciones opciones-regla" role="radiogroup" aria-labelledby="rg-rot">' + ops.map(function (o, i) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (o[0] === actual) + '" data-i="' + i + '">' + e(C.textoOpcion(o)) + '</button>';
        }).join('') + '</div>' + (def.d ? '<p class="campo__nota">' + e(def.d) + '</p>' : '') + '</div>'
      : campo('rg-valor', def.t, '<span class="control-pct">' + (def.tipo === 'monto' ? '<span>S/</span>' : '') +
          '<input class="control mono" id="rg-valor" inputmode="decimal" data-foco value="' + e(String(pctVer(actual))) + '">' +
          (def.tipo === 'pct' ? '<span>%</span>' : def.tipo === 'dias' ? '<span>días</span>' : '') + '</span>', def.d ? e(def.d) : '');
    C.panel({
      titulo: 'Cambiar una regla',
      html: '<form id="form-regla" class="bloque" novalidate>' + cuerpo +
        '<p class="campo__nota">De fábrica: ' + e(C.textoRegla(def, def.fabrica)) + '. El cambio vale desde ahora; lo que ya pasó no se toca.</p>' +
        (actual !== def.fabrica ? '<button type="button" class="btn btn-2" data-fabrica>' + C.ic('undo') + 'Volver al de fábrica</button>' : '') + '</form>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="form-regla">Guardar la regla</button>',
      alMontar: function (p) {
        var radios = p.querySelectorAll('[role="radio"]');
        // «volvio»: tocó «Volver al de fábrica» y después no eligió ni escribió otra cosa. Al guardar, la regla vuelve a
        // seguir a la fábrica. Elegir a mano un valor que coincide con el de fábrica no es volver: es su elección
        var volvio = false;
        var marcar = function (i) { radios.forEach(function (x, j) { x.setAttribute('aria-checked', String(j === i)); }); elegido = ops[i][0]; };
        radios.forEach(function (b, i) { b.addEventListener('click', function () { marcar(i); volvio = false; }); });
        var fab = p.querySelector('[data-fabrica]');
        if (fab) fab.addEventListener('click', function () {
          if (ops) marcar(ops.findIndex(function (o) { return o[0] === def.fabrica; }));
          else { p.querySelector('#rg-valor').value = pctVer(def.fabrica); errorEn(p, 'rg-valor', ''); }
          volvio = true;
        });
        if (!ops) p.querySelector('#rg-valor').addEventListener('input', function () { volvio = false; });
        p.querySelector('#form-regla').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var v = elegido;
          if (!ops) {
            var t = p.querySelector('#rg-valor').value.replace(',', '.').trim(), n = Number(t);
            var tope = def.tipo === 'pct' ? 100 : def.tipo === 'dias' ? 365 : 100000;
            var msg = t === '' || isNaN(n) || n < 0 ? 'Escriba un número, como ' + pctVer(def.fabrica) + '.'
              : n > tope ? 'Escriba un número hasta ' + tope + '.'
              : def.tipo === 'dias' && n % 1 ? 'Escriba días enteros.' : '';
            if (errorEn(p, 'rg-valor', msg)) { p.querySelector('#rg-valor').focus(); return; }
            v = def.tipo === 'pct' ? n / 100 : n;
          }
          // La devuelve a la fábrica: queda con el valor de fábrica tal cual, con quién la devolvió y cuándo, y lo sigue
          // cuando la fábrica cambie (C.reglaSigueFabrica, en nucleo.js)
          if (volvio) v = def.fabrica;
          if (v === actual) { C.cerrarTodo(); return; }
          var E = C.E, antes = E.reglas[def.id];
          E.reglas[def.id] = { valor: v, desde: C.ahora(), quien: E.sesion.persona };
          if (volvio) E.reglas[def.id].sigueFabrica = true;
          anotar((volvio ? 'Volvió la regla «' + def.t + '» al de fábrica: ' : 'Cambió la regla «' + def.t + '»: ') + C.textoRegla(def, v), 'sliders');
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Guardamos la regla. Vale desde ahora.', { icono: 'sliders', boton: 'Deshacer', fn: function () {
            E.reglas[def.id] = antes; anotar('Volvió la regla «' + def.t + '» a ' + C.textoRegla(def, antes.valor), 'undo'); C.guardar(); C.resolver();
          } });
        });
      }
    });
  };

  /* ---------- Avisos y mensajes ---------- */
  function contarPoco(n) {
    var vars = 0, prods = 0;
    C.E.productos.forEach(function (p) {
      var k = C.variantes(p).filter(function (v) { var s = C.stockVar(p, v.clave); return s > 0 && s <= n; }).length;
      if (k) { vars += k; prods++; }
    });
    return { vars: vars, prods: prods };
  }
  function notaPoco(n) {
    var c = contarPoco(n);
    return c.vars ? 'Hoy serían ' + C.cuenta(c.vars, 'talla y color', 'tallas y colores') + ' en ' + C.cuenta(c.prods, 'producto', 'productos') + '.' : 'Hoy no habría ninguna.';
  }
  var VARIABLES = [['cliente', 'Nombre del cliente'], ['monto', 'Lo que debe'], ['fecha', 'Fecha de la compra'], ['negocio', 'Su negocio']];
  function ejemplo(txt) {
    return C.llenarPlantilla(txt, { cliente: 'Carmen', monto: C.soles(79), fecha: C.fecha(C.dia(-6)), negocio: C.negocio().nombre });
  }
  function revisarPlantilla(txt) {
    if (!txt.trim()) return 'Escriba el mensaje.';
    var raras = (txt.match(/\{[^}]*\}/g) || []).filter(function (x) { return !VARIABLES.some(function (v) { return '{' + v[0] + '}' === x; }); });
    if (raras.length) return 'No conocemos ' + raras[0] + '. Use los botones de abajo para poner un dato.';
    if (txt.indexOf('{monto}') < 0) return 'Ponga {monto} para que su cliente sepa cuánto debe.';
    return '';
  }
  C.ruta('ajustes-avisos', function () {
    var E = C.E, av = E.avisos || {}, ver = !puedeCambiar() ? ' disabled' : '';
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Avisos y mensajes', bajada: 'Cuándo le avisamos y qué dice el mensaje que manda a sus clientes.' }) + soloVer() +
      '<section class="bloque"><h2>Poco stock</h2><div class="tarjeta">' +
        '<div class="campo"><label for="poco">Avisarme cuando de una talla y color queden</label>' +
        '<div class="numero-paso"><button class="btn-ico" data-accion="poco-paso" data-paso="-1" aria-label="Uno menos"' + ver + '>' + C.ic('minus') + '</button>' +
        '<input class="control mono" id="poco" inputmode="numeric" value="' + D.pocoStock + '" data-cambio="poco-stock"' + ver + '>' +
        '<button class="btn-ico" data-accion="poco-paso" data-paso="1" aria-label="Uno más"' + ver + '>' + C.ic('plus') + '</button><span class="medio">prendas o menos</span></div>' +
        '<p class="campo__nota" id="poco-nota" aria-live="polite">' + notaPoco(D.pocoStock) + '</p></div>' +
      '</div></section>' +
      '<section class="bloque"><h2>Qué le avisamos en Inicio</h2><div class="tarjeta-plana lista-simple">' + D.avisos.map(function (a) {
        var on = a.fijo || av[a.id] !== false;
        return fila(a.icono, e(a.t), e(a.d), '<label class="interruptor"><input type="checkbox" data-cambio="aviso-inicio" data-id="' + a.id + '"' + (on ? ' checked' : '') + (a.fijo || ver ? ' disabled' : '') +
          ' aria-label="' + e(a.t) + '"><span class="pista"></span>' + (a.fijo ? '<span class="suave chico">Siempre</span>' : '') + '</label>', 'fila-interruptor');
      }).join('') + '</div></section>' +
      '<section class="bloque"><h2>Mensaje para recordar un cobro</h2><form class="tarjeta form-datos" id="form-plantilla" novalidate>' +
        '<div class="campo"><label for="plantilla">El mensaje</label><textarea class="control" id="plantilla" rows="5" maxlength="600"' + ver + '>' + e(E.plantillas.recordatorio) + '</textarea>' +
        '<div class="campo__msg" id="plantilla-msg" aria-live="polite"></div>' +
        '<div class="chips" role="group" aria-label="Poner un dato"><span class="suave chico">Poner:</span>' + VARIABLES.map(function (v) {
          return '<button type="button" class="chip" data-accion="poner-dato" data-dato="' + v[0] + '"' + ver + '>' + e(v[1]) + '</button>';
        }).join('') + '</div></div>' +
        '<div class="campo"><span class="campo__rotulo">Así lo lee Carmen</span><div class="globo-msg" id="plantilla-ejemplo">' + e(ejemplo(E.plantillas.recordatorio)) + '</div>' +
        '<p class="campo__nota">Se manda por WhatsApp desde el celular de quien cobra. Coddvisor no lo envía solo.</p></div>' +
        (ver ? '' : '<div class="botones"><button type="button" class="btn btn-2" data-accion="plantilla-original">Volver al mensaje de Coddvisor</button><button class="btn btn-principal" type="submit">Guardar mensaje</button></div>') +
      '</form></section>' +
      '</div>';
    C.pantalla({
      titulo: 'Avisos y mensajes', activo: 'ajustes', html: html,
      alMontar: function (raiz) {
        var ta = raiz.querySelector('#plantilla'), ej = raiz.querySelector('#plantilla-ejemplo');
        ta.addEventListener('input', function () { ej.textContent = ejemplo(ta.value); errorEn(raiz, 'plantilla', ''); });
        raiz.querySelector('#form-plantilla').addEventListener('submit', function (ev) {
          ev.preventDefault();
          if (errorEn(raiz, 'plantilla', revisarPlantilla(ta.value))) { ta.focus(); return; }
          var antes = E.plantillas.recordatorio;
          E.plantillas.recordatorio = ta.value.trim();
          anotar('Cambió el mensaje para recordar un cobro', 'message');
          C.guardar();
          C.aviso('Guardamos el mensaje. El próximo recordatorio ya sale así.', { icono: 'message', boton: 'Deshacer', fn: function () { E.plantillas.recordatorio = antes; C.guardar(); C.resolver(); } });
        });
      }
    });
  });
  function guardarPoco(n) {
    var E = C.E, inp = document.getElementById('poco');
    if (isNaN(n) || n < 0 || n > 999) { inp.setAttribute('aria-invalid', 'true'); document.getElementById('poco-nota').textContent = 'Escriba un número de 0 a 999.'; return; }
    inp.setAttribute('aria-invalid', 'false');
    E.pocoStock = n; aplicar(); inp.value = n;
    document.getElementById('poco-nota').textContent = notaPoco(n);
    clearTimeout(guardarPoco.t);
    guardarPoco.t = setTimeout(function () { anotar('Ahora le avisamos con ' + C.cuenta(n, 'prenda', 'prendas') + ' o menos', 'bell'); C.guardar(); C.aviso('Guardado. Le avisamos con ' + C.cuenta(n, 'prenda', 'prendas') + ' o menos.', { icono: 'bell' }); }, 700);
  }
  Object.assign(C.acciones, {
    'poco-paso': function (el) { guardarPoco(Math.max(0, D.pocoStock + (+el.dataset.paso))); },
    'poco-stock': function (el) { guardarPoco(parseInt(el.value, 10)); },
    'aviso-inicio': function (el) {
      var a = D.avisos.find(function (x) { return x.id === el.dataset.id; });
      (C.E.avisos = C.E.avisos || {})[a.id] = el.checked;
      anotar((el.checked ? 'Activó' : 'Apagó') + ' el aviso «' + a.t.toLowerCase() + '»', 'bell'); C.guardar();
      C.aviso(el.checked ? 'Le avisaremos cuando ' + a.cuando + '.' : 'Ya no le avisaremos cuando ' + a.cuando + '.', { icono: 'bell' });
    },
    'poner-dato': function (el) {
      var ta = document.getElementById('plantilla'), t = '{' + el.dataset.dato + '}';
      var i = ta.selectionStart != null ? ta.selectionStart : ta.value.length, f = ta.selectionEnd != null ? ta.selectionEnd : i;
      ta.value = ta.value.slice(0, i) + t + ta.value.slice(f);
      ta.focus(); ta.setSelectionRange(i + t.length, i + t.length);
      ta.dispatchEvent(new Event('input'));
    },
    'plantilla-original': function () {
      var ta = document.getElementById('plantilla');
      ta.value = D.plantillas.recordatorio; ta.dispatchEvent(new Event('input')); ta.focus();
      C.aviso('Pusimos el mensaje de Coddvisor. Toque «Guardar mensaje» para quedárselo.', { icono: 'message' });
    }
  });

  /* ---------- Ayuda ---------- */
  function preguntas() {
    var tarjeta = C.medio('tarjeta'), yape = C.medio('yape');
    return [
      ['Vender', [
        ['¿Cómo vendo al crédito?', 'En la venta, elija «Lo paga después» y en cuántos días le paga, sin interés. El cliente queda registrado con su nombre y su celular. La venta queda en «Le deben» hasta que la cobre, y puede recordarle por WhatsApp.', 'venta-nueva'],
        ['¿Cómo cambio una prenda por otra talla?', 'Abra la venta, toque «…» y elija «Devolver o cambiar». El stock se corrige solo.', 'ventas'],
        ['¿Cómo anulo una venta?', 'Abra la venta, toque «…» y elija «Anular la venta». Solo lo hace quien tiene permiso para anular.', 'ventas']
      ]],
      ['Comprar y stock', [
        ['¿Cómo registro la mercadería que llegó?', 'En Compras, toque «Registrar compra». Si la mercadería llega después, guárdela como por recibir y le avisamos para ingresarla.', 'compras'],
        ['¿Cómo cargo muchos productos de una vez?', 'En Productos, elija «Cargar desde una hoja de cálculo». Le mostramos cómo quedan antes de guardarlos.', 'importar'],
        ['¿Cuándo me avisan que queda poco?', 'Cuando de una talla y color quedan ' + C.cuenta(D.pocoStock, 'prenda', 'prendas') + ' o menos. Puede cambiar ese número en Ajustes, Avisos y mensajes.', 'ajustes-avisos']
      ]],
      ['Su dinero', [
        ['¿Cómo cierro la caja?', 'En «Cajas y su dinero», toque «Cerrar» en su caja. Cuente lo que hay y le decimos si falta o sobra.', 'cobros-dinero'],
        ['¿Adónde entra lo que cobro con Yape?', 'Hoy entra a ' + nombreDestino(yape.lugar) + '. Lo cambia en Ajustes, Medios de cobro.', 'ajustes-dinero'],
        ['¿Cuánto me cobran por la tarjeta?', tarjeta.comision != null ? 'Usted anotó ' + pct(tarjeta.comision) + ' por venta. Si su banco se lo cambia, corríjalo en Ajustes, Medios de cobro.' : 'Anote la comisión de su banco en Ajustes, Medios de cobro.', 'ajustes-dinero']
      ]],
      ['Su equipo', [
        ['¿Cómo agrego a alguien que venda?', 'En Su equipo, toque «Invitar». Le llega un enlace que sirve una sola vez y vence en ' + D.invitacionDias + ' días.', 'equipo'],
        ['¿Alguien de Coddvisor puede ver mis ventas?', 'Solo si usted le da permiso, por las horas que elija, y puede cortarlo cuando quiera. Todo lo que mira queda anotado.', 'soporte']
      ]],
      ['Su cuenta', [
        ['Ya no entro a mi correo', 'Escríbanos desde otro correo con su nombre y el de su negocio. Revisamos que sea usted antes de cambiar el correo de su cuenta.', null],
        ['¿Cómo paso a otro negocio?', 'Toque el nombre de su negocio, arriba a la izquierda, y elija «Cambiar de negocio».', 'negocios']
      ]]
    ];
  }
  var qAyuda = '';
  function listaAyuda() {
    var hay = 0;
    var html = preguntas().map(function (g) {
      var items = g[1].filter(function (p) { return !qAyuda || C.coincide(p[0] + ' ' + p[1], qAyuda); });
      hay += items.length;
      if (!items.length) return '';
      return '<section class="bloque"><h2>' + e(g[0]) + '</h2><div class="tarjeta-plana lista-simple">' + items.map(function (p) {
        return '<details class="desplegable pregunta"' + (qAyuda ? ' open' : '') + '><summary><span>' + e(p[0]) + '</span>' + C.ic('chevron-down', 'ic-16 chev') + '</summary>' +
          '<div class="pregunta__resp"><p>' + e(p[1]) + '</p>' + (p[2] ? '<a class="enlace" href="#' + p[2] + '">Ir ahí</a>' : '') + '</div></details>';
      }).join('') + '</div></section>';
    }).join('');
    return hay ? html : '<div class="tarjeta-plana">' + C.vacio({ icono: 'search', titulo: 'No encontramos «' + qAyuda + '»', texto: 'Pruebe con otra palabra, o escríbanos y le responde una persona.' }) + '</div>';
  }
  function contacto() {
    return '<section class="tarjeta contacto">' +
      '<span class="tarea__ico">' + C.ic('headset') + '</span><div class="contacto__texto"><h2>¿Se trabó?</h2><p class="medio">Le responde una persona del equipo de Coddvisor. Si para ayudarle necesitamos mirar su negocio, primero le pedimos permiso.</p></div>' +
      '<div class="botones"><button class="btn btn-2" data-accion="ayuda-whatsapp">' + C.ic('whatsapp') + 'Escribir por WhatsApp</button>' +
      '<a class="btn btn-2" href="mailto:equipo@coddvisor.com">' + C.ic('mail') + 'equipo@coddvisor.com</a></div></section>';
  }
  C.ruta('ayuda', function () {
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ titulo: 'Ayuda', bajada: 'Respuestas cortas a lo que más nos preguntan. Si no la encuentra, le atiende una persona.',
        // Propuesta: lo nuevo de cada mes (ayuda-pantallas.js). Sale solo si esa pantalla existe
        acciones: C.existeRuta('novedades') ? '<a class="btn btn-2" href="#novedades">' + C.ic('bell') + 'Novedades</a>' : '' }) +
      '<div class="control-ico">' + C.ic('search') + '<label class="oculto" for="ayuda-q">Buscar en la ayuda</label><input class="control" id="ayuda-q" type="search" placeholder="Por ejemplo: crédito, caja, talla" value="' + e(qAyuda) + '" data-entrada="ayuda-q"></div>' +
      '<div id="ayuda-lista" class="bloque">' + listaAyuda() + '</div>' + contacto() +
      '<p class="campo__nota">Atajo: en cualquier pantalla, <kbd>Ctrl K</kbd> busca productos, ventas y lo que quiere hacer.</p>' +
      '</div>';
    C.pantalla({ titulo: 'Ayuda', activo: 'ayuda', html: html });
  });
  C.acciones['ayuda-q'] = function (el) { qAyuda = el.value.trim(); document.getElementById('ayuda-lista').innerHTML = listaAyuda(); };
  C.acciones['ayuda-whatsapp'] = function () { C.aviso('En el sistema real se abre WhatsApp con el equipo de Coddvisor.', { icono: 'whatsapp' }); };

  C.ruta('ayuda-entrar', function () {
    var p = [
      ['Olvidé mi contraseña', 'En la pantalla para entrar, toque «Olvidé mi contraseña». Le mandamos un enlace a su correo para poner una nueva.'],
      ['No me llega el código del correo', 'Revise la carpeta de spam o de promociones. Si en 5 minutos no llega, pida otro desde la misma pantalla.'],
      ['Ya no entro a mi correo', 'Escríbanos desde otro correo con su nombre y el de su negocio. Revisamos que sea usted antes de cambiar el correo de su cuenta.'],
      ['Me invitaron a un negocio', 'Abra el enlace de la invitación y entre con el mismo correo al que se la mandaron. El enlace sirve una sola vez.']
    ];
    C.pantallaSola({
      titulo: 'Ayuda para entrar',
      html: C.marcoEntrar(
        '<a class="volver" href="#entrar">' + C.ic('arrow-left', 'ic-16') + 'Volver</a>' +
        '<div class="bloque" style="gap:8px"><h1 tabindex="-1">Ayuda para entrar</h1><p class="bajada">Lo que más nos preguntan antes de entrar.</p></div>' +
        '<div class="lista-simple caja-preguntas">' + p.map(function (x) {
          return '<details class="desplegable pregunta"><summary><span>' + e(x[0]) + '</span>' + C.ic('chevron-down', 'ic-16 chev') + '</summary><div class="pregunta__resp"><p>' + e(x[1]) + '</p></div></details>';
        }).join('') + '</div>' +
        '<p class="medio">¿Sigue trabado? Escríbanos a <a class="enlace" href="mailto:equipo@coddvisor.com">equipo@coddvisor.com</a>.</p>')
    });
  });

  /* ---------- Privacidad: el texto del catálogo ---------- */
  var P = {
    version: '2026-11-29',
    corto: ['Para crear su cuenta guardamos su correo y su nombre. Para abrir su negocio, lo que usted responde en las cuatro preguntas.',
      'Lo usamos para dejarle entrar, cuidar su cuenta y prestarle el servicio. No lo vendemos, no lo prestamos y no le mandamos publicidad.',
      'Lo que su negocio anote sobre sus clientes o su equipo es de su negocio. Lo guardamos por su encargo y no lo usamos para nada más.',
      'Lo que deja en el sitio www.coddvisor.com, como una pregunta en una guía, tiene su propio aviso de privacidad en ese sitio.'],
    secciones: [
      ['Qué guardamos de usted', ['Su correo y su nombre. Si entra con Google, también el enlace a su foto y el número de su cuenta de Google.',
        'Si entra con correo y contraseña, guardamos su contraseña cifrada. Nadie del equipo puede leerla.',
        'A qué negocios entra, con qué rol y desde cuándo. Y cuándo cerró su sesión, si tocó «Salir».']],
      ['Cuando intenta entrar', ['Cuando escribe su contraseña o el código de su correo, o pide abrir un negocio, guardamos una huella de su dirección de internet.',
        'Según el caso, guardamos también una huella de su correo o de su cuenta.',
        'Una huella es un código que sale de ese dato. No es el dato tal cual, pero tampoco lo esconde del todo.',
        'Con las huellas contamos los intentos. Así frenamos a quien prueba contraseñas a la fuerza o pide muchas cuentas.',
        'Para saber que usted es una persona y no un programa, Cloudflare revisa su navegador y su dirección de internet.']],
      ['Qué guardamos de su negocio', ['Su nombre, que es también el de su primer local, y a qué se dedica. Y qué cuenta lo abrió, y cuándo.',
        'Si nos los da, su RUC, su régimen tributario, el distrito de su local y lo que escriba en «¿A qué se dedica?».',
        'Si el negocio es de una persona natural, su RUC lleva dentro su DNI. Y su régimen deja ver en qué rango están sus ingresos del año.']],
      ['Qué tiene que darnos y qué no', ['Sin su correo no podemos crear su cuenta. Sin el nombre de su negocio y a qué se dedica, no podemos abrirlo.',
        'Lo demás es opcional para abrirlo. Sin RUC puede vender y sus ventas quedan anotadas, pero no puede entregar boletas ni facturas.',
        'Si el negocio es suyo, para lo delicado le pedimos además un código que le llega a su correo. Así su cuenta queda protegida aunque alguien sepa su contraseña.']],
      ['En su navegador', ['Usamos cookies solo para que su sesión siga abierta y para ir y volver de Google. No usamos cookies para seguirle.',
        'Mientras abre su negocio, su navegador guarda en esa pestaña el correo y las respuestas que escribió, para no perderlas. Se borran al cerrarla.',
        'Si toca «Más tarde» en «Proteja su negocio», su navegador recuerda cuándo lo tocó, para no preguntarle de nuevo enseguida.']],
      ['Para qué los usamos', ['Para dejarle entrar a su cuenta y a sus negocios, y para que nadie más entre en su lugar.',
        'Para prestarle el servicio: preparar su negocio según lo que hace y saber qué comprobantes puede entregar.',
        'Para responderle cuando nos escribe. Para nada más.',
        'No armamos perfiles de usted. Lo único que se decide solo son los topes de intentos y la revisión de que es una persona.',
        'Si un tope le frena, espere unos minutos y vuelva a intentar. Si sigue, escríbanos y lo revisa una persona del equipo.']],
      ['Quién más los ve', ['Los ve solo el equipo de Coddvisor que atiende las cuentas, y dos empresas cuyos servicios usamos. Ninguna está en el Perú:',
        ['Supabase Pte. Ltd. guarda la base de datos del sistema y las cuentas, en servidores de São Paulo, Brasil.',
          'Cloudflare, Inc., en Estados Unidos, recibe y reparte cada pedido al sistema, y comprueba que quien entra no es un programa.'],
        'Las dos guardan o reciben sus datos por encargo nuestro, y no pueden usarlos para otra cosa.',
        'Con una salvedad: Cloudflare usa también, por su cuenta, las señales de su navegador para mejorar su revisión de que es una persona.',
        'Como cualquier servicio de internet, las dos ven su dirección de internet y la guardan un tiempo en sus registros técnicos.',
        'Supabase anota además cuándo se creó su cuenta y cuándo entró, con su correo y la dirección de internet de donde llegó el pedido.',
        'Si entra con Google, Google sabe que usted entró a Coddvisor. No ve nada de lo que hace aquí.']],
      ['Sus datos fuera del Perú', ['Enviar datos personales a otro país se llama flujo transfronterizo, y la ley pide que se lo digamos (Ley 29733, arts. 15 y 18).',
        'Ni Brasil ni Estados Unidos tienen una declaración de la autoridad peruana de que protegen los datos igual que el Perú.',
        'Por eso tenemos un contrato con Supabase y con Cloudflare. Les pone las mismas obligaciones que la ley nos pone a nosotros (reglamento de la Ley 29733, art. 20.1).']],
      ['Cuánto tiempo los guardamos', ['Los de su cuenta y su negocio, mientras use Coddvisor.',
        'Si pide cerrar su cuenta, dejamos de usar sus datos y los borramos. Lo que hizo dentro de un negocio queda en ese negocio, porque es parte de sus registros.',
        'Cada huella cuenta solo durante cinco minutos o un día. El permiso para abrir un negocio vence a los diez minutos.',
        'Después ya no se usan, pero hoy siguen guardados, igual que el registro de Supabase de cuándo entró. Estamos preparando que se borren solos.',
        'Supabase guarda además una copia de toda la base cada día, durante siete días. Lo que borramos sale de esas copias cuando se reemplazan.']],
      ['Cómo pedir que los veamos, corrijamos o borremos', ['Escríbanos, de preferencia desde el correo de su cuenta, para saber que es usted: <a class="enlace" href="mailto:equipo@coddvisor.com">equipo@coddvisor.com</a>',
        'Puede pedir ver sus datos, corregirlos, borrarlos o que dejemos de usarlos.',
        'Le respondemos en días hábiles: en 8 si pide información y en 20 si pide ver sus datos. Si pide corregirlos, borrarlos o que dejemos de usarlos, en 10 (reglamento de la Ley 29733, art. 69).',
        'Si no le respondemos o no está de acuerdo, puede reclamar ante la Autoridad Nacional de Protección de Datos Personales, del Ministerio de Justicia.']],
      ['Quién es responsable', ['Coddvisor. Correo: <a class="enlace" href="mailto:equipo@coddvisor.com">equipo@coddvisor.com</a>.', 'Sus datos forman el banco de datos personales «Clientes» de Coddvisor.']]
    ]
  };
  // Los textos son del catálogo; solo los enlaces de correo se escriben aquí, sin datos de nadie
  function textoP(t) { return /<a class="enlace" href="mailto:equipo@coddvisor\.com">/.test(t) ? t : e(t); }
  function documentoPrivacidad() {
    var f = P.version.split('-'), fecha = new Date(+f[0], +f[1] - 1, +f[2]).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
    return '<article class="documento">' +
      '<p class="suave chico">Versión del ' + e(fecha) + '.</p>' +
      '<section class="documento__corto"><h2>En corto</h2><ul>' + P.corto.map(function (t) { return '<li>' + e(t) + '</li>'; }).join('') + '</ul></section>' +
      P.secciones.map(function (s) {
        return '<section><h2>' + e(s[0]) + '</h2>' + s[1].map(function (t) {
          return Array.isArray(t) ? '<ul>' + t.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : '<p>' + textoP(t) + '</p>';
        }).join('') + '</section>';
      }).join('') + '</article>';
  }
  C.ruta('privacidad', function () {
    C.pantallaSola({
      titulo: 'Privacidad en Coddvisor',
      html: C.marcoEntrar(
        '<a class="volver" href="#entrar">' + C.ic('arrow-left', 'ic-16') + 'Volver</a>' +
        '<div class="bloque" style="gap:8px"><h1 tabindex="-1">Sus datos en Coddvisor</h1><p class="bajada">Qué guardamos de su cuenta y de su negocio, para qué, quién más lo ve y cómo pedir que lo borremos.</p></div>' +
        documentoPrivacidad()).replace('class="entrar"', 'class="entrar entrar--documento"')
    });
  });
  /* ---------- Sus datos (RF-REP-03 y RF-DAT-03) ----------
     Todo lo del negocio se descarga en una hoja de cálculo, en cualquier plan y
     sin pagar. Lo hace quien tiene el permiso «exportar»; el contador descarga
     sus reportes en Reportes. La tienda que se va tiene unos días para llevarse
     todo; avisar que se va es del dueño principal (RF-NEG-04). */
  function nombreArchivo() {
    var n = C.negocio().nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    var d = new Date(C.ahora()), dos = function (x) { return (x < 10 ? '0' : '') + x; };
    return n + '-' + d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()) + '.xlsx';
  }
  function cuantos(id) {
    var E = C.E;
    var cobros = E.ventas.reduce(function (a, v) { return a + (v.cobros || []).length; }, 0);
    var sedes = D.sedes.reduce(function (a, s) { return a + prendasEn(s.id); }, 0);
    return {
      ventas: C.cuenta(E.ventas.length, 'venta', 'ventas'), cobros: C.cuenta(cobros, 'cobro', 'cobros'), stock: C.cuenta(sedes, 'prenda', 'prendas'),
      movimientos: C.cuenta(E.compras.length + (E.ajustes || []).length, 'compra o ajuste', 'compras y ajustes') + ', más las ventas', costos: C.cuenta(E.productos.length, 'producto', 'productos'),
      caja: C.cuenta(E.dinero.cierres.length, 'cierre', 'cierres') + ' y ' + C.cuenta(E.dinero.mov.length, 'movimiento', 'movimientos'), terceros: C.cuenta(C.clientes().length + C.proveedores().length, 'ficha', 'fichas')
    }[id] || '';
  }
  C.ruta('ajustes-datos', function () {
    var E = C.E, puede = C.yoPuedo('exportar'), sal = E.salida, p = C.principal(), pp = C.persona(p.id);
    var quedan = sal ? Math.max(0, C.diasHasta(sal.hasta)) : 0;
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Sus datos', bajada: 'Todo lo de ' + e(C.negocio().nombre) + ' es suyo. Lo descarga cuando quiera, en cualquier plan y sin pagar nada.' }) +
      (sal ? '<div class="aviso aviso-fila">' + C.ic('alert', 'ic-16') + '<span><b>Su negocio se va de Coddvisor.</b> Tiene hasta el ' + C.fecha(sal.hasta) + ' para descargar todo: ' + (quedan === 1 ? 'le queda 1 día' : 'le quedan ' + quedan + ' días') + '. Lo avisó ' + e(C.persona(sal.quien).nombre) + ' el ' + C.fecha(sal.desde) + '.</span>' +
        (C.soyPrincipal() ? '<button class="btn btn-2" data-accion="quedarse">Me quedo en Coddvisor</button>' : '') + '</div>' : '') +
      (puede ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Descargar todo lo hace el dueño. ' + (C.yoPuedo('reportes') ? 'Sus reportes los descarga en <a href="#reportes">Reportes</a>.' : '') + '</span></p>') +
      '<section class="bloque" aria-labelledby="t-hojas"><div class="bloque__enc"><h2 id="t-hojas">Qué trae el archivo</h2><span class="suave chico">Una hoja por tema. Se abre en Excel o en Google Sheets</span></div>' +
        '<div class="tarjeta-plana lista-simple">' + D.hojasExportar.map(function (h) { return fila(h.icono, e(h.t), e(h.d) + '. ' + e(cuantos(h.id)) + '.'); }).join('') + '</div></section>' +
      (puede ? '<div id="archivo" class="bloque"><button class="btn btn-principal" data-accion="preparar-archivo">' + C.ic('download') + 'Preparar el archivo</button></div>' : '') +
      ((E.exportes || []).length ? '<section class="bloque" aria-labelledby="t-descargas"><h2 id="t-descargas">Descargas anteriores</h2><div class="tarjeta-plana lista-simple">' + E.exportes.slice().reverse().slice(0, 5).map(function (x) {
        return fila('download', e(x.archivo), e(C.persona(x.quien).nombre) + ', ' + C.diaHora(x.fecha).toLowerCase());
      }).join('') + '</div></section>' : '') +
      '<section class="bloque" aria-labelledby="t-irse"><h2 id="t-irse">Si se va de Coddvisor <span class="etiqueta">Propuesto</span></h2><div class="tarjeta-plana">' +
        '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('log-out') + '</span><span class="fila-ajuste__texto"><b>Se lleva todo</b><span class="medio chico">Durante ' + D.diasParaIrse + ' días descarga todo, las veces que quiera. Después borramos los nombres y los documentos de sus clientes y de su equipo: solo quedan cifras sin nombres.</span>' +
          (sal ? '' : C.soyPrincipal() ? '' : '<span class="suave chico">Avisar que el negocio se va lo hace solo ' + (pp.forma === 'a' ? 'la' : 'el') + ' ' + C.nombreRol(p.rol, p.id).toLowerCase() + ' principal, ' + e(pp.nombre) + '.</span>') + '</span>' +
          (!sal && C.soyPrincipal() ? '<span class="fila-ajuste__fin"><button class="btn btn-2" data-accion="avisar-salida">Avisar que se va</button></span>' : '') + '</div></div></section>' +
      '</div>';
    C.pantalla({ titulo: 'Sus datos', activo: 'ajustes', html: html });
  });
  Object.assign(C.acciones, {
    'preparar-archivo': function (el) {
      // Lleva los datos personales de sus clientes: pide el código del correo, como todo lo delicado
      C.dosPasos({ texto: 'El archivo trae los datos de sus clientes y de su equipo. Para prepararlo, escriba el código que le enviamos a su correo.', boton: 'Preparar el archivo', fn: function () {
        var caja = document.getElementById('archivo'); if (!caja) return;
        caja.innerHTML = '<p class="medio" role="status">' + C.ic('refresh', 'ic-16') + ' Preparando el archivo con todo su negocio…</p>';
        setTimeout(function () {
          var x = { archivo: nombreArchivo(), fecha: C.ahora(), quien: C.E.sesion.persona };
          (C.E.exportes = C.E.exportes || []).push(x); C.guardar();
          var c2 = document.getElementById('archivo'); if (!c2) return;
          c2.innerHTML = '<div class="tarjeta-plana"><div class="fila-ajuste"><span class="tarea__ico">' + C.ic('sheet') + '</span><span class="fila-ajuste__texto"><b>' + e(x.archivo) + '</b>' +
            '<span class="suave chico">' + C.cuenta(D.hojasExportar.length, 'hoja', 'hojas') + '. Se abre en Excel o en Google Sheets.</span></span>' +
            '<span class="fila-ajuste__fin"><button class="btn btn-principal" data-accion="descargar-archivo" data-nombre="' + e(x.archivo) + '">' + C.ic('download') + 'Descargar</button></span></div></div>';
          c2.querySelector('button').focus();
        }, 900);
      } });
    },
    'descargar-archivo': function (el) { C.aviso('Descargamos ' + el.dataset.nombre + '. En la maqueta no se baja ningún archivo.', { icono: 'download' }); },
    'avisar-salida': function () {
      var hasta = C.ahora() + D.diasParaIrse * 86400000;
      var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">¿Su negocio se va de Coddvisor?</h2>' +
        '<p class="medio">Hasta el ' + C.fecha(hasta) + ' descarga todo, las veces que quiera. Desde el día siguiente borramos los nombres y los documentos de sus clientes y de su equipo, y solo quedan cifras sin nombres.</p>' +
        '<p class="medio chico">Si cambia de opinión antes de esa fecha, su negocio sigue como estaba.</p>' +
        '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-2 btn-peligro" id="ok-salida" style="flex:1">' + C.ic('log-out') + 'Avisar que se va</button></div></div>', 'dialogo-chico');
      dlg.querySelector('h2').focus();
      dlg.querySelector('#ok-salida').addEventListener('click', function () {
        C.cerrar();
        C.dosPasos({ texto: 'Para avisar que su negocio se va, escriba el código que le enviamos a su correo.', boton: 'Avisar que se va', fn: function () {
          var f = C.ahora();
          C.E.salida = { desde: f, hasta: f + D.diasParaIrse * 86400000, quien: C.E.sesion.persona };
          anotar('Avisó que el negocio se va de Coddvisor', 'log-out');
          C.guardar(); C.resolver();
          C.aviso('Anotado. Tiene hasta el ' + C.fecha(C.E.salida.hasta) + ' para descargar todo.', { icono: 'log-out', boton: 'Deshacer', fn: function () { C.E.salida = null; historial().shift(); C.guardar(); C.resolver(); } });
        } });
      });
    },
    'quedarse': function () {
      var antes = C.E.salida;
      C.E.salida = null; anotar('Decidió quedarse en Coddvisor', 'circle-check');
      C.guardar(); C.resolver();
      C.aviso('Su negocio se queda. Todo sigue como estaba.', { icono: 'circle-check', boton: 'Deshacer', fn: function () { C.E.salida = antes; historial().shift(); C.guardar(); C.resolver(); } });
    }
  });

  C.ruta('ajustes-privacidad', function () {
    var E = C.E, p = C.persona(E.sesion.persona), pedido = E.pedidoBorrar;
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Privacidad', bajada: 'Qué guardamos de su cuenta y de su negocio, para qué, quién más lo ve y cómo pedir que lo borremos.' }) +
      '<section class="tarjeta-plana lista-simple">' +
        fila('download', 'Llevarse los datos de su negocio', 'Ventas, compras, productos, clientes y su equipo, en hojas de cálculo.',
          puedeCambiar() ? '<button class="btn btn-2" data-accion="descargar-todo">' + C.ic('download') + 'Preparar el archivo</button>' : '') +
        fila('user-x', 'Pedir que borremos su cuenta', pedido ? C.estadoHTML({ t: 'Pedido el ' + C.fecha(pedido) + '. Le respondemos a ' + p.correo + ' en 10 días hábiles.', tono: 'neutro', ic: 'clock' })
          : 'Dejamos de usar sus datos y los borramos. Lo que hizo dentro de un negocio queda en ese negocio.',
          pedido ? '' : '<button class="btn btn-2" data-accion="pedir-borrar">Pedirlo</button>') +
      '</section>' +
      '<div class="tarjeta">' + documentoPrivacidad() + '</div>' +
      '</div>';
    C.pantalla({ titulo: 'Privacidad', activo: 'ajustes', html: html });
  });
  Object.assign(C.acciones, {
    'descargar-todo': function () {
      C.aviso('Le preparamos el archivo de ' + C.negocio().nombre + ' y le avisamos aquí cuando esté listo. En la maqueta no se descarga.', { icono: 'download', ms: 8000 });
    },
    'pedir-borrar': function () {
      var p = C.persona(C.E.sesion.persona), dueno = !!C.miembro(p.id) && !!C.rol(C.miembro(p.id).rol).imprescindible;
      var otros = C.imprescindibles(p.id);
      C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">¿Pedir que borremos su cuenta?</h2>' +
        '<p class="medio">Dejamos de usar sus datos y los borramos. Lo que hizo dentro de un negocio queda en ese negocio, porque es parte de sus registros.</p>' +
        (dueno && !otros ? '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span>Usted es la única persona dueña de ' + e(C.negocio().nombre) + '. Antes de borrar su cuenta, dele el rol de dueño a alguien de su equipo, o nadie podrá entrar a cambiar sus ajustes.</span></p>' : '') +
        '<p class="medio">Le respondemos a ' + e(p.correo) + ' en 10 días hábiles.</p>' +
        '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button>' +
        (dueno && !otros ? '<a class="btn btn-2" href="#equipo" style="flex:1">Ir a Su equipo</a>' : '<button class="btn btn-peligro" data-accion="pedir-borrar-si" style="flex:1">Enviar el pedido</button>') + '</div></div>', 'dialogo-chico').querySelector('h2').focus();
    },
    'pedir-borrar-si': function () {
      C.cerrar();
      C.dosPasos({ texto: 'Para pedir que borremos su cuenta, escriba el código de 6 números que le enviamos a su correo.', boton: 'Enviar el pedido', fn: function () {
        C.E.pedidoBorrar = C.ahora(); C.guardar(); C.resolver();
        C.aviso('Recibimos su pedido. Le respondemos en 10 días hábiles.', { icono: 'mail' });
      } });
    }
  });
})();
