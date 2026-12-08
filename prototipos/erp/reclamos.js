/* Libro de Reclamaciones y vencimientos del negocio.
   Propuesta: no está en las olas 0 a 4.
   «Libro de Reclamaciones» responde «¿A quién le debo una respuesta y cuánto me queda?»: los reclamos
   y las quejas que dejan los clientes, los días hábiles que quedan para responder, el código QR de
   cada sede y la hoja que el cliente llena desde su celular. Un reclamo nunca se borra ni se anula,
   y una respuesta enviada no se edita: se agrega otra.
   «Vencimientos del negocio» responde «¿Qué papel está por vencer?»: la licencia, el certificado de
   Defensa Civil, el contrato de alquiler y los demás, con su fecha, a quién avisa y su historial. */
(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e, VERSION = 1;

  Object.assign(D, {
    /* Las reglas del Libro de Reclamaciones (propuesta: un abogado las confirma antes de usarlas).
       «plazoDias»: en cuántos días hábiles se responde. «avisoDias»: desde cuántos días hábiles antes se
       avisa que un reclamo está por vencer. «guardaAnios»: cuántos años se guarda cada hoja. */
    reglasReclamos: { plazoDias: 15, avisoDias: 5, guardaAnios: 2 },
    // La dirección pública de la hoja. Cada sede tiene la suya: se le agrega el nombre de la sede
    enlaceReclamos: 'modakilla.ejemplo/reclamos',
    // Lo que dice la hoja: reclamo o queja. «sobre»: de qué trata cuando no es de un producto ni de un servicio
    tiposReclamo: [
      { id: 'reclamo', nombre: 'Reclamo', icono: 'file-text', que: 'No está conforme con un producto o con un servicio.' },
      { id: 'queja', nombre: 'Queja', icono: 'message', que: 'No está conforme con la atención que recibió.', sobre: 'la atención' }
    ],
    // Sobre qué es el reclamo
    bienesReclamo: [{ id: 'producto', nombre: 'Un producto', de: 'un producto' }, { id: 'servicio', nombre: 'Un servicio', de: 'un servicio' }],
    // Con qué documento se identifica quien reclama. «largo»: cuántos números tiene
    documentosReclamo: [{ id: 'dni', nombre: 'DNI', largo: 8 }, { id: 'ce', nombre: 'Carné de extranjería' }, { id: 'pasaporte', nombre: 'Pasaporte' }],
    // Lo que el negocio puede ofrecer al responder
    ofrecimientosReclamo: [
      { id: 'cambio', nombre: 'Cambio del producto', hecho: 'el cambio del producto', icono: 'arrow-down-up' },
      { id: 'devolucion', nombre: 'Devolución del dinero', hecho: 'la devolución del dinero', icono: 'undo' },
      { id: 'vale', nombre: 'Vale para otra compra', hecho: 'un vale para otra compra', icono: 'ticket' },
      { id: 'disculpa', nombre: 'Una disculpa', hecho: 'una disculpa', icono: 'message' }
    ],
    // Por dónde sale la respuesta. «dato»: qué dato de la persona usa
    canalesReclamo: [
      { id: 'whatsapp', nombre: 'WhatsApp', por: 'por WhatsApp', icono: 'whatsapp', dato: 'celular' },
      { id: 'correo', nombre: 'Correo', por: 'por correo', icono: 'mail', dato: 'correo' }
    ],
    // Los textos de la hoja y del aviso del mostrador (propuesta: un abogado los confirma)
    textosReclamo: {
      aviso: 'Conforme al Código de Protección y Defensa del Consumidor, este establecimiento tiene un Libro de Reclamaciones a su disposición. Pídalo o lea este código con su celular.',
      vias: 'Presentar un reclamo no le impide acudir a otras vías ni es requisito para denunciar ante INDECOPI.',
      plazo: 'El negocio debe responderle en un plazo máximo de {plazo} días hábiles.',
      datos: 'Sus datos se usan solo para atender este reclamo.'
    },
    /* Los reclamos de ejemplo. «previos»: cuántas hojas tenía ya cada sede este año. «dia»: en días desde hoy.
       «cliente»: si es un cliente del negocio, se busca una venta suya para relacionarla.
       «leido»: [día, hora, quién]. «respuestas»: lo que ya se respondió. */
    reclamosEjemplo: {
      previos: { gam: 3, oli: 1 },
      lista: [
        { sede: 'gam', dia: -45, hora: '11:20', tipo: 'reclamo', bien: 'producto', descripcion: 'Blusa de lino, talla M', monto: 89.9,
          persona: { nombre: 'Rosario Chávez', doc: 'dni', numDoc: '40000011', celular: '987 000 611', correo: '' },
          detalle: 'A la primera lavada la blusa se encogió y perdió el color. Seguí las indicaciones de la etiqueta.',
          pedido: 'Que me cambien la blusa por otra o me devuelvan mi dinero.', leido: [-45, '13:05', 'dr'],
          respuestas: [{ dia: -41, hora: '16:05', quien: 'dr', ofrece: 'cambio', canal: 'whatsapp',
            texto: 'Señora Rosario, lamentamos lo ocurrido. Revisamos la blusa y tiene razón: le cambiamos la prenda por una nueva de la misma talla. Puede pasar por la tienda de Gamarra cuando guste, con su boleta.' }] },
        { sede: 'oli', dia: -36, hora: '17:45', tipo: 'queja', bien: 'servicio', descripcion: 'Atención en la caja', monto: 0,
          persona: { nombre: 'Elmer Paucar', doc: 'dni', numDoc: '40000012', celular: '', correo: 'elmer.paucar@correo.ejemplo' },
          detalle: 'Esperé más de veinte minutos para pagar porque había una sola persona en la caja y nadie me dio una explicación.',
          pedido: 'Que pongan más personal los fines de semana.', leido: [-35, '09:40', 'rq'],
          respuestas: [
            { dia: -33, hora: '10:15', quien: 'rq', ofrece: 'disculpa', canal: 'correo',
              texto: 'Señor Elmer, le pedimos disculpas por la espera. Ese sábado faltó una persona del turno. Ya reforzamos la caja los fines de semana.' },
            { dia: -31, hora: '12:30', quien: 'rq', ofrece: 'vale', canal: 'correo',
              texto: 'Además de la disculpa, le dejamos un vale para su próxima compra en cualquiera de nuestras tiendas. Pídalo en caja con su DNI.' }] },
        { sede: 'gam', dia: -30, hora: '12:30', tipo: 'reclamo', bien: 'servicio', descripcion: 'Arreglo de basta de un pantalón', monto: 25,
          persona: { nombre: 'Yolanda Ccori', doc: 'dni', numDoc: '40000013', celular: '987 000 613', correo: 'yolanda.ccori@correo.ejemplo' },
          detalle: 'Pagué por el arreglo de la basta y me dijeron que estaba en tres días. Volví dos veces y todavía no me lo entregan.',
          pedido: 'Que me entreguen el pantalón arreglado o me devuelvan lo que pagué.', leido: [-29, '10:10', 'dr'] },
        { sede: 'gam', dia: -22, hora: '15:10', tipo: 'reclamo', bien: 'producto', descripcion: 'Zapatilla urbana, talla 42', monto: 159,
          persona: { nombre: 'Hernán Gutiérrez', doc: 'dni', numDoc: '40000014', celular: '987 000 614', correo: '' },
          detalle: 'La zapatilla derecha se despegó de la suela a la semana de uso normal.',
          pedido: 'La devolución de mi dinero.', leido: [-22, '17:30', 'dr'],
          respuestas: [{ dia: -19, hora: '11:40', quien: 'dr', ofrece: 'devolucion', canal: 'whatsapp',
            texto: 'Señor Hernán, revisamos las zapatillas y la falla es de fábrica. Le devolvemos lo que pagó. Acérquese a la tienda de Gamarra con su boleta y su DNI.' }] },
        { sede: 'oli', dia: -18, hora: '18:20', tipo: 'queja', bien: 'servicio', descripcion: 'Atención en el probador', monto: 0,
          persona: { nombre: 'Maribel Salas', doc: 'dni', numDoc: '40000015', celular: '987 000 615', correo: 'maribel.salas@correo.ejemplo' },
          detalle: 'La vendedora me apuró para salir del probador y me habló de mala manera delante de otros clientes.',
          pedido: 'Una disculpa y que capaciten a su personal.', leido: [-17, '09:15', 'rq'] },
        { sede: 'gam', dia: -2, hora: '16:35', tipo: 'reclamo', bien: 'producto', descripcion: 'Una prenda', monto: 0, cliente: 'carmen',
          persona: { nombre: 'Carmen Flores', doc: 'dni', numDoc: '40000001', celular: '987 000 111', correo: '' },
          detalle: 'A los pocos días de uso se descosió. Fui a la tienda a pedir el cambio y me dijeron que sin la etiqueta no lo hacían.',
          pedido: 'Que me cambien la prenda por otra igual.' }
      ]
    },
    /* Los papeles del negocio que vencen. «aviso»: con cuántos días de anticipación avisa, si el dueño no
       dice otra cosa (propuesta). «riesgo»: qué pasa si vence. El dueño agrega los suyos. */
    tiposVencimiento: [
      { id: 'licencia', nombre: 'Licencia de funcionamiento', icono: 'store', aviso: 30, riesgo: 'Sin licencia vigente, la municipalidad puede multar o cerrar el local.' },
      { id: 'defensa-civil', nombre: 'Certificado de Defensa Civil', icono: 'shield-check', aviso: 45, riesgo: 'Lo piden en cada inspección de la municipalidad. El trámite toma semanas.' },
      { id: 'alquiler', nombre: 'Contrato de alquiler', icono: 'key-round', aviso: 60, riesgo: 'Si vence sin renovarse, el dueño del local puede pedirle que lo desocupe.' },
      { id: 'certificado-digital', nombre: 'Certificado digital para emitir comprobantes', icono: 'file-code', aviso: 30, riesgo: 'Si vence, no puede emitir boletas ni facturas electrónicas.' },
      { id: 'extintores', nombre: 'Recarga de extintores', icono: 'refresh', aviso: 15, riesgo: 'Un extintor vencido es una falta en la inspección de Defensa Civil.' },
      { id: 'seguro', nombre: 'Seguro del local', icono: 'shield-check', aviso: 30, riesgo: 'Si vence, un robo o un incendio no queda cubierto.' }
    ],
    // Con cuántos días avisa un papel que el dueño agrega con su propio nombre (propuesta)
    reglasVencimientos: { avisoDias: 30 },
    /* Los vencimientos de ejemplo. «vence»: en días desde hoy. «sede»: vacío es todo el negocio.
       «antes»: las renovaciones pasadas, [vencía, se renovó, quién], en días desde hoy. */
    vencimientosEjemplo: {
      tiposPropios: [{ id: 'marca', nombre: 'Registro de la marca', icono: 'tag', aviso: 90, riesgo: 'Si vence, otro negocio puede registrar su nombre.' }],
      lista: [
        { tipo: 'extintores', sede: 'gam', vence: -6, avisaA: ['rq', 'dr'], doc: 'recarga-extintores-gamarra.pdf', antes: [[-371, -374, 'dr']] },
        { tipo: 'certificado-digital', sede: '', vence: 9, avisaA: ['rq'], doc: 'constancia-certificado-digital.pdf', antes: [[-356, -360, 'rq']] },
        { tipo: 'defensa-civil', sede: 'gam', vence: 18, avisaA: ['rq', 'dr'], doc: 'certificado-defensa-civil-gamarra.pdf' },
        { tipo: 'alquiler', sede: 'gam', vence: 57, avisaA: ['rq'], doc: 'contrato-alquiler-gamarra.pdf', antes: [[-308, -320, 'rq']] },
        { tipo: 'seguro', sede: '', vence: 95, avisaA: ['rq'], doc: 'poliza-seguro-locales.pdf' },
        { tipo: 'licencia', sede: 'oli', vence: 120, avisaA: ['rq'], doc: '', nota: 'Es una licencia temporal: se renueva cada año.' },
        { tipo: 'extintores', sede: 'oli', vence: 150, avisaA: ['rq'], doc: 'recarga-extintores-los-olivos.pdf' },
        { tipo: 'alquiler', sede: 'oli', vence: 240, avisaA: ['rq'], doc: 'contrato-alquiler-los-olivos.pdf' },
        { tipo: 'defensa-civil', sede: 'oli', vence: 330, avisaA: ['rq'], doc: 'certificado-defensa-civil-los-olivos.pdf' },
        { tipo: 'marca', sede: '', vence: 1100, avisaA: ['rq'], doc: 'registro-de-marca.pdf' }
      ]
    }
  });

  /* Los permisos. El libro lo lee y lo responde quien tiene el permiso de reclamos: el encargado en sus
     sedes y el dueño en todas. Los vencimientos los ve ese mismo o quien cambia las reglas del negocio,
     y solo este último los cambia. La hoja que llena el cliente es pública. */
  Object.assign(D.permisosRutas, {
    'reclamos': { pide: 'reclamos', titulo: 'Libro de Reclamaciones', activo: 'reclamos',
      texto: 'Los reclamos y las quejas de los clientes los lee y los responde el encargado o el dueño.', boton: ['inicio', 'Ir a Inicio'] },
    'reclamo-': { pide: 'reclamos', titulo: 'Libro de Reclamaciones', activo: 'reclamos',
      texto: 'Los reclamos y las quejas de los clientes los lee y los responde el encargado o el dueño.', boton: ['inicio', 'Ir a Inicio'] },
    'vencimientos': { pide: { alguno: ['ajustes', 'reclamos'] }, titulo: 'Vencimientos del negocio', activo: 'vencimientos',
      texto: 'Los papeles del negocio y sus fechas los ve el encargado o el dueño.', boton: ['inicio', 'Ir a Inicio'] }
  });
  Object.assign(D.permisosAcciones, {
    'rc-responder': 'reclamos', 'rc-reglas': 'ajustes',
    'vn-agregar': 'ajustes', 'vn-renovar': 'ajustes', 'vn-menu': 'ajustes', 'vn-volver': 'ajustes'
  });

  /* ======================== Lo que usan las dos pantallas ======================== */
  function mayus(t) { t = String(t); return t.charAt(0).toUpperCase() + t.slice(1); }
  function minus(t) { t = String(t); return t.charAt(0).toLowerCase() + t.slice(1); }
  function redondo(n) { return Math.round(n * 100) / 100; }
  function errorEn(el, sel, txt) { el.querySelector(sel).innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : ''; return !!txt; }
  // «lunes, 28 de diciembre», para decirlo dentro de una frase
  function diaLargo(ms) { return minus(C.fechaLarga(ms)); }
  function aISO(ms) { var x = new Date(ms); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); }
  function deISO(t) { var p = String(t || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2], 18).getTime() : NaN; }
  function haySede(id) { return D.sedes.some(function (s) { return s.id === id; }); }
  function nombreSede(id) { return id ? 'Sede ' + C.sede(id).nombre : 'Todo el negocio'; }
  // Las sedes de quien mira: el dueño, todas; el encargado, las suyas
  function misSedes() {
    var m = C.miembro(C.E.sesion.persona);
    return !m ? [] : m.sedes === 'todas' ? D.sedes.map(function (s) { return s.id; }) : m.sedes.filter(haySede);
  }
  // «Rosa», «Rosa y Diego», «Rosa, Diego y Lucía»
  function nombres(ids) {
    var l = ids.map(function (id) { return C.persona(id).corto; });
    return l.length < 2 ? (l[0] || 'nadie') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
  }
  // El filtro por sede: fichas que se acomodan solas en el celular. No sale si quien mira tiene una sola sede
  function filtroSedes(accion, sel, sedes) {
    return sedes.length < 2 ? '' : '<div class="filtros-fila"><div class="chips" role="group" aria-label="Sede">' +
      [['todas', 'Todas las sedes']].concat(sedes.map(function (id) { return [id, C.sede(id).nombre]; })).map(function (x) {
        return '<button class="chip" aria-pressed="' + (sel === x[0]) + '" data-accion="' + accion + '" data-valor="' + e(x[0]) + '">' + e(x[1]) + '</button>'; }).join('') + '</div></div>';
  }
  function abre(ruta) { return !!ruta && C.existeRuta(ruta) && !C.rutaSinPlan(ruta) && !C.rutaSinPermiso(ruta) && !C.moduloApagado(ruta); }

  /* ---------- Los días hábiles: de lunes a viernes, sin los feriados ----------
     Los feriados son los del país (D.feriados, que trae la pantalla de asistencia). Si no están, se cuentan
     solo los fines de semana. */
  function esHabil(ms) {
    var d = new Date(ms), w = d.getDay();
    if (w === 0 || w === 6) return false;
    return !(D.feriados || []).some(function (f) { return f.fecha[0] === d.getFullYear() && f.fecha[1] === d.getMonth() && f.fecha[2] === d.getDate(); });
  }
  // El final del día hábil número n después de una fecha
  function masHabiles(ms, n) {
    var d = new Date(ms);
    d.setHours(23, 59, 0, 0);
    while (n > 0) { d.setDate(d.getDate() + 1); if (esHabil(d.getTime())) n--; }
    return d.getTime();
  }
  // Cuántos días hábiles faltan para una fecha: 0 si es hoy. Si ya pasó, cuántos pasaron, en negativo
  function habilesHasta(ms) {
    var n = C.diasHasta(ms), c = 0, i;
    if (n >= 0) { for (i = 1; i <= n; i++) if (esHabil(C.dia(i, '12:00'))) c++; return c; }
    for (i = n + 1; i <= 0; i++) if (esHabil(C.dia(i, '12:00'))) c++;
    return -c;
  }

  /* ======================== El Libro de Reclamaciones: su estado ======================== */
  function tipoR(id) { return D.tiposReclamo.find(function (t) { return t.id === id; }) || D.tiposReclamo[0]; }
  function bienR(id) { return D.bienesReclamo.find(function (b) { return b.id === id; }) || D.bienesReclamo[0]; }
  function docR(id) { return D.documentosReclamo.find(function (d) { return d.id === id; }) || D.documentosReclamo[0]; }
  function ofreceR(id) { return D.ofrecimientosReclamo.find(function (o) { return o.id === id; }) || D.ofrecimientosReclamo[0]; }
  function canalR(id) { return D.canalesReclamo.find(function (c) { return c.id === id; }); }
  // «Reclamo por un producto», «Queja por la atención»
  function asunto(r) { var t = tipoR(r.tipo); return t.nombre + ' por ' + (t.sobre || bienR(r.bien).de); }
  function enlaceDe(sede) { return D.enlaceReclamos + '/' + C.norm(C.sede(sede).nombre).replace(/\s+/g, '-'); }
  // El número de la hoja: correlativo por sede y por año. Se guarda en el reclamo, como dato
  function numeroNuevo(est, sede, ms) {
    var anio = new Date(ms).getFullYear(), k = sede + '-' + anio;
    est.cont[k] = (est.cont[k] || 0) + 1;
    return sede.toUpperCase().slice(0, 3) + '-' + anio + '-' + ('000' + est.cont[k]).slice(-4);
  }
  // Una respuesta se anexa al reclamo y deja su renglón en el historial. Devuelve lo anexado, para deshacer
  function anexarRespuesta(r, o) {
    var c = canalR(o.canal), resp = { fecha: o.fecha, quien: o.quien, texto: o.texto, ofrece: o.ofrece, canal: c ? c.id : '', a: c ? r.persona[c.dato] : '' };
    var h = { fecha: o.fecha, quien: o.quien, texto: C.persona(o.quien).nombre + ' respondió' + (c ? ' ' + c.por : '') + ' y ofreció ' + ofreceR(o.ofrece).hecho };
    r.respuestas.push(resp); r.historial.push(h);
    return [resp, h];
  }
  function sembrarReclamos() {
    var G = D.reclamosEjemplo, R = D.reglasReclamos, anio = new Date(C.HOY).getFullYear();
    var est = { v: VERSION, plazoDias: R.plazoDias, avisoDias: R.avisoDias, guardaAnios: R.guardaAnios, cont: {}, lista: [] };
    Object.keys(G.previos).forEach(function (s) { est.cont[s + '-' + anio] = G.previos[s]; });
    G.lista.forEach(function (x) {
      var fecha = C.dia(x.dia, x.hora);
      var r = { numero: numeroNuevo(est, x.sede, fecha), sede: x.sede, fecha: fecha, tipo: x.tipo, bien: x.bien, persona: C.copia(x.persona),
        descripcion: x.descripcion, monto: x.monto || 0, detalle: x.detalle, pedido: x.pedido, venta: '', origen: 'qr',
        plazoDias: est.plazoDias, vence: masHabiles(fecha, est.plazoDias), respuestas: [], leido: null,
        historial: [{ fecha: fecha, quien: '', texto: 'Llegó por el código QR de la sede ' + C.sede(x.sede).nombre }] };
      // Si quien reclama es un cliente del negocio, se relaciona con una venta suya de esos días
      if (x.cliente) {
        var v = C.E.ventas.filter(function (y) { var d = C.diasHasta(y.fecha); return !y.anulada && y.cliente === x.cliente && y.sede === x.sede && d < x.dia && d >= x.dia - 25; })
          .sort(function (a, b) { return b.fecha - a.fecha; })[0];
        if (v) {
          var p = v.lineas && v.lineas[0] && C.producto(v.lineas[0].p);
          r.venta = v.id; r.monto = redondo(C.totalVenta(v));
          if (p) r.descripcion = p.nombre;
        }
      }
      if (x.leido) {
        r.leido = { fecha: C.dia(x.leido[0], x.leido[1]), quien: x.leido[2] };
        r.historial.push({ fecha: r.leido.fecha, quien: x.leido[2], texto: 'Lo leyó ' + C.persona(x.leido[2]).nombre });
      }
      (x.respuestas || []).forEach(function (y) { anexarRespuesta(r, { fecha: C.dia(y.dia, y.hora), quien: y.quien, texto: y.texto, ofrece: y.ofrece, canal: y.canal }); });
      est.lista.push(r);
    });
    return est;
  }
  // El libro: sus reglas, el correlativo de cada sede y las hojas. «Empezar de cero» lo vuelve a sembrar
  function S() { var E = C.E; if (!E.reclamos || E.reclamos.v !== VERSION) { E.reclamos = sembrarReclamos(); C.guardar(); } return E.reclamos; }
  C.reclamos = S;

  function reclamo(numero) { return S().lista.find(function (r) { return r.numero === numero; }); }
  function visiblesR() { var s = misSedes(); return S().lista.filter(function (r) { return s.indexOf(r.sede) >= 0; }); }
  /* Cómo va un reclamo: respondido, por responder (con los días hábiles que quedan) o con el plazo vencido.
     Vale la primera respuesta: es la que cumple el plazo. */
  function estadoR(r) {
    if (r.respuestas.length) {
      var u = r.respuestas[0], bien = u.fecha <= r.vence;
      return { clave: 'respondido', t: 'Respondido el ' + C.fecha(u.fecha) + (bien ? '' : ', fuera del plazo'), tono: bien ? 'ok' : 'aviso', ic: 'circle-check', aTiempo: bien };
    }
    var d = C.diasHasta(r.vence), h = habilesHasta(r.vence);
    if (d < 0) return { clave: 'vencido', h: h, t: h < 0 ? 'El plazo venció hace ' + C.cuenta(-h, 'día hábil', 'días hábiles') : 'El plazo venció el ' + C.fecha(r.vence), tono: 'error', ic: 'alert' };
    var pronto = h <= S().avisoDias;
    return { clave: 'pendiente', h: h, pronto: pronto, t: d === 0 ? 'Vence hoy' : h === 1 ? 'Queda 1 día hábil' : 'Quedan ' + h + ' días hábiles', tono: pronto ? 'aviso' : 'neutro', ic: 'clock' };
  }
  function porResponder() {
    return visiblesR().filter(function (r) { return !r.respuestas.length; }).sort(function (a, b) { return a.vence - b.vence; });
  }

  /* ======================== La lista ======================== */
  var vistaR = { tab: 'por', sede: 'todas' };
  function filaReclamo(r) {
    var st = estadoR(r);
    return '<a class="fila-ajuste fila-enlace-bloque rc-fila" href="#reclamo-' + e(r.numero) + '"><span class="tarea__ico' + (st.tono === 'neutro' ? '' : ' tono-' + st.tono) + '">' + C.ic(tipoR(r.tipo).icono) + '</span>' +
      '<span class="fila-ajuste__texto"><span class="rc-nombre"><b>' + e(r.persona.nombre) + '</b>' + (r.leido ? '' : '<span class="etiqueta aviso">Nuevo</span>') + '</span>' +
      '<span class="suave chico">' + e(asunto(r)) + ', <span class="mono">' + e(r.numero) + '</span>. Llegó el ' + C.fecha(r.fecha) + ', ' + e(minus(nombreSede(r.sede))) + '.</span>' +
      '<span class="rc-corte">' + e(r.detalle) + '</span>' + C.estadoHTML(st) + '</span>' +
      '<span class="fila-ajuste__fin">' + (r.monto > 0 ? '<b class="num">' + C.soles(r.monto) + '</b>' : '') + C.ic('chevron-right', 'ic-16') + '</span></a>';
  }
  function tarjetaMostrador() {
    return '<section class="tarjeta bloque" aria-labelledby="rc-t-qr"><h2 id="rc-t-qr">Para su mostrador</h2>' +
      '<p class="medio chico">Su cliente lee el código con el celular, llena la hoja y le llega aquí al momento.</p>' +
      misSedes().map(function (id) {
        var s = C.sede(id);
        return '<div class="rc-sede"><div class="pdv-qr rc-qr">' + (C.qrDibujo ? C.qrDibujo('Código QR del Libro de Reclamaciones de la sede ' + s.nombre) : '') + '</div>' +
          '<div class="rc-sede__texto"><b class="peso">Sede ' + e(s.nombre) + '</b><span class="mono chico rc-enlace">' + e(enlaceDe(id)) + '</span>' +
            '<span class="rc-sede__mas"><button class="enlace chico" data-accion="rc-copiar" data-sede="' + e(id) + '">Copiar el enlace</button>' +
            '<a class="enlace chico" href="#libro-reclamaciones-' + e(id) + '">Ver la hoja</a></span></div>' +
          '<button class="btn btn-2 btn-ancho" data-accion="rc-imprimir" data-sede="' + e(id) + '" aria-label="Imprimir el aviso para el mostrador de la sede ' + e(s.nombre) + '">' + C.ic('printer') + 'Imprimir el aviso</button></div>';
      }).join('') + '</section>';
  }
  function tarjetaReglas() {
    var s = S();
    return '<section class="tarjeta bloque" aria-labelledby="rc-t-reglas"><div class="bloque__enc"><h2 id="rc-t-reglas">Las reglas del libro</h2><span class="etiqueta">Propuesta</span></div>' +
      '<ul class="hechos"><li><span class="suave">Plazo</span><span>Responde en ' + C.cuenta(s.plazoDias, 'día hábil', 'días hábiles') + ', desde el día siguiente al reclamo.</span></li>' +
      '<li><span class="suave">Aviso</span><span>Le avisamos cuando a un reclamo le quedan ' + C.cuenta(s.avisoDias, 'día hábil', 'días hábiles') + ' o menos.</span></li>' +
      '<li><span class="suave">Se guarda</span><span>Cada hoja queda guardada ' + C.cuenta(s.guardaAnios, 'año', 'años') + '. Ninguna se borra ni se anula.</span></li></ul>' +
      '<p class="suave chico">Un abogado confirma estos plazos antes de usarlos.</p>' +
      '<button class="btn btn-2" data-accion="rc-reglas">' + C.ic('sliders') + 'Cambiar las reglas</button></section>';
  }

  /* Libro de Reclamaciones: «¿A quién le debo una respuesta y cuánto me queda?».
     Propuesta: no está en las olas 0 a 4. */
  C.ruta('reclamos', function () {
    var s = S(), sedes = misSedes(), todos = visiblesR().filter(function (r) { return vistaR.sede === 'todas' || r.sede === vistaR.sede; });
    if (vistaR.sede !== 'todas' && sedes.indexOf(vistaR.sede) < 0) { vistaR.sede = 'todas'; todos = visiblesR(); }
    var pend = todos.filter(function (r) { return !r.respuestas.length; }).sort(function (a, b) { return a.vence - b.vence; });
    var resp = todos.filter(function (r) { return r.respuestas.length; }).sort(function (a, b) { return b.respuestas[0].fecha - a.respuestas[0].fecha; });
    var vencidos = pend.filter(function (r) { return estadoR(r).clave === 'vencido'; }), enPlazo = pend.filter(function (r) { return estadoR(r).clave === 'pendiente'; });
    var aTiempo = resp.filter(function (r) { return estadoR(r).aTiempo; }), primero = enPlazo[0];
    var lista = vistaR.tab === 'por' ? pend : vistaR.tab === 'resp' ? resp : todos.slice().sort(function (a, b) { return b.fecha - a.fecha; });
    var vacio = vistaR.tab === 'por' ? { icono: 'circle-check', titulo: 'No tiene reclamos por responder', texto: 'Cuando un cliente llene la hoja desde su celular, aparece aquí con los días que le quedan.' }
      : vistaR.tab === 'resp' ? { icono: 'message', titulo: 'Todavía no ha respondido ningún reclamo', texto: 'Los que responda quedan aquí, con lo que ofreció y cuándo.' }
      : { icono: 'file-text', titulo: 'Su libro está vacío', texto: 'Imprima el aviso con el código QR y péguelo en su mostrador. Lo que llegue aparece aquí.' };
    C.pantalla({ titulo: 'Libro de Reclamaciones', activo: 'reclamos', html: '<div class="pagina">' +
      C.encabezado({ titulo: 'Libro de Reclamaciones', bajada: 'Los reclamos y las quejas de sus clientes, y cuánto le queda para responder cada uno.' }) +
      '<section class="cifras" aria-label="Cómo va su libro">' +
        '<div class="cifra"><span class="rotulo">Por responder</span><b class="num">' + C.numero(pend.length) + '</b>' +
          (vencidos.length ? C.estadoHTML({ t: vencidos.length === 1 ? 'A uno ya se le pasó el plazo' : 'A ' + vencidos.length + ' ya se les pasó el plazo', tono: 'error', ic: 'alert' })
            : C.estadoHTML({ t: pend.length ? 'Todos dentro del plazo' : 'Está al día', tono: 'ok', ic: 'circle-check' })) + '</div>' +
        '<div class="cifra"><span class="rotulo">El que vence primero</span><b>' + (primero ? e(mayus(diaLargo(primero.vence))) : 'Ninguno') + '</b>' +
          (primero ? C.estadoHTML(estadoR(primero)) : '<span class="suave chico">No hay reclamos con plazo corriendo</span>') + '</div>' +
        '<div class="cifra"><span class="rotulo">Respondidos</span><b class="num">' + C.numero(resp.length) + '</b><span class="suave chico">' +
          (!resp.length ? 'Todavía ninguno' : aTiempo.length === resp.length ? 'Todos dentro del plazo' : C.numero(aTiempo.length) + ' de ' + C.numero(resp.length) + ' dentro del plazo') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Plazo para responder</span><b>' + C.cuenta(s.plazoDias, 'día hábil', 'días hábiles') + '</b><span class="suave chico">Desde el día siguiente <span class="etiqueta">Propuesta</span></span></div>' +
      '</section>' +
      '<div class="dos-col"><div class="bloque">' +
        C.pestanas('reclamos', [['por', 'Por responder' + (pend.length ? ' (' + pend.length + ')' : '')], ['resp', 'Respondidos' + (resp.length ? ' (' + resp.length + ')' : '')], ['todos', 'Todos']], vistaR.tab) +
        filtroSedes('rc-sede', vistaR.sede, sedes) +
        (lista.length ? '<div class="tarjeta-plana lista-simple">' + lista.map(filaReclamo).join('') + '</div>' : '<div class="tarjeta-plana">' + C.vacio(vacio) + '</div>') +
      '</div><aside class="pegado">' + tarjetaMostrador() + tarjetaReglas() + '</aside></div></div>' });
  });

  /* ======================== Un reclamo, con su línea de tiempo ======================== */
  function respuestaHTML(x) {
    var c = canalR(x.canal), o = ofreceR(x.ofrece);
    return '<article class="rc-resp"><div class="rc-resp__cab"><b class="peso">' + e(C.persona(x.quien).nombre) + '</b>' +
      '<span class="suave chico">' + C.fecha(x.fecha) + ', ' + C.hora(x.fecha) + (c ? '. Enviada ' + e(c.por) + ' a ' + e(x.a) : '. Queda anotada en el libro') + '</span></div>' +
      '<span class="etiqueta">' + C.ic(o.icono, 'ic-16') + e('Ofrece: ' + minus(o.nombre)) + '</span><p>' + e(x.texto) + '</p></article>';
  }
  /* Un reclamo completo: lo que pasó, lo que pide, sus respuestas y su historial.
     Propuesta: no está en las olas 0 a 4. */
  C.ruta(/^reclamo-(.+)$/, function (numero) {
    var r = reclamo(numero), volver = ['reclamos', 'Libro de Reclamaciones'];
    if (!r || misSedes().indexOf(r.sede) < 0) {
      C.pantalla({ titulo: 'Libro de Reclamaciones', activo: 'reclamos', html: '<div class="pagina">' + C.encabezado({ volver: volver, titulo: 'Libro de Reclamaciones' }) +
        '<div class="tarjeta-plana">' + C.vacio(r ? { icono: 'lock', titulo: 'Este reclamo es de otra sede', texto: 'Usted ve y responde los reclamos de sus sedes. Este lo responde quien está a cargo de la ' + e(minus(nombreSede(r.sede))) + '.' }
          : { icono: 'search', titulo: 'No encontramos ese reclamo', texto: 'Revise el número. En el libro están todas las hojas que llegaron.' }) + '</div></div>' });
      return;
    }
    // La primera vez que alguien lo abre queda anotado
    if (!r.leido) {
      r.leido = { fecha: C.ahora(), quien: C.E.sesion.persona };
      r.historial.push({ fecha: r.leido.fecha, quien: r.leido.quien, texto: 'Lo leyó ' + C.persona(r.leido.quien).nombre });
      C.guardar();
    }
    var s = S(), st = estadoR(r), t = tipoR(r.tipo), p = r.persona, doc = docR(p.doc), ya = r.respuestas.length > 0;
    var datos = [['Monto que reclama', r.monto > 0 ? C.soles(r.monto) : 'No indicó un monto']];
    if (r.venta) datos.push(['Venta relacionada', abre('venta-' + r.venta) ? '<a class="enlace" href="#venta-' + e(r.venta) + '">' + e(r.venta) + '</a>' : '<span class="mono">' + e(r.venta) + '</span>']);
    else if (r.boleta) datos.push(['Boleta que indicó', '<span class="mono">' + e(r.boleta) + '</span>, no está entre sus ventas']);
    var quien = [['Nombre', e(p.nombre)], [e(doc.nombre), '<span class="mono">' + e(p.numDoc) + '</span>']];
    if (p.celular) quien.push(['Celular', e(p.celular)]);
    if (p.correo) quien.push(['Correo', e(p.correo)]);
    if (p.domicilio) quien.push(['Dirección', e(p.domicilio)]);
    var botonResp = '<button class="btn ' + (ya ? 'btn-2' : 'btn-principal') + '" data-accion="rc-responder" data-id="' + e(r.numero) + '">' + C.ic(ya ? 'plus' : 'send') + (ya ? 'Agregar otra respuesta' : 'Responder') + '</button>';
    C.pantalla({ titulo: t.nombre + ' ' + r.numero, activo: 'reclamos', html: '<div class="pagina">' +
      C.encabezado({ volver: volver, titulo: t.nombre + ' ' + r.numero,
        acciones: '<button class="btn btn-2" data-accion="rc-hoja" data-id="' + e(r.numero) + '">' + C.ic('download') + 'Descargar la hoja</button>' + botonResp,
        bajada: 'De ' + e(p.nombre) + '. Llegó el ' + e(diaLargo(r.fecha)) + ' a las ' + C.hora(r.fecha) + ', por el código QR de la ' + e(minus(nombreSede(r.sede))) + '.' }) +
      '<div class="dos-col"><div class="bloque">' +
        '<section class="tarjeta bloque" aria-labelledby="rc-t-que"><div class="rol-cab"><span class="tarea__ico">' + C.ic(t.icono) + '</span><div><span class="rotulo">' + e(asunto(r)) + '</span><h2 id="rc-t-que">' + e(r.descripcion) + '</h2></div></div>' +
          '<div class="rc-parte"><h3 class="rotulo">Qué pasó</h3><p>' + e(r.detalle) + '</p></div>' +
          '<div class="rc-parte"><h3 class="rotulo">Qué pide</h3><p>' + e(r.pedido) + '</p></div>' +
          '<dl class="resumen-filas resumen-izq">' + datos.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl></section>' +
        '<section class="tarjeta bloque" aria-labelledby="rc-t-resp"><div class="bloque__enc"><h2 id="rc-t-resp">' + (r.respuestas.length > 1 ? 'Sus respuestas' : 'Su respuesta') + '</h2>' + C.estadoHTML(st) + '</div>' +
          (ya ? '<div class="lista-simple rc-respuestas">' + r.respuestas.map(respuestaHTML).join('') + '</div><p class="suave chico">Una respuesta enviada no se cambia ni se borra. Si ofrece algo más, agregue otra.</p>'
            : '<p class="medio">Todavía no le responde. ' + (st.clave === 'vencido' ? 'El plazo ya pasó: respóndale hoy.' : 'Tiene hasta el ' + e(diaLargo(r.vence)) + '.') + '</p>') + '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="rc-t-hist"><h2 id="rc-t-hist">Historial</h2><ul class="hechos">' +
          r.historial.slice().sort(function (a, b) { return b.fecha - a.fecha; }).map(function (h) {
            return '<li><span class="num suave chico">' + C.fecha(h.fecha) + ', ' + C.hora(h.fecha) + '</span><span>' + e(h.texto) + '</span></li>'; }).join('') + '</ul></section>' +
      '</div><aside class="pegado">' +
        '<section class="tarjeta bloque" aria-labelledby="rc-t-plazo"><div class="bloque__enc"><h2 id="rc-t-plazo">El plazo</h2><span class="etiqueta">Propuesta</span></div>' +
          '<div class="vuelto rc-plazo"><span>' + (ya ? 'Respondió el' : st.clave === 'vencido' ? 'Venció el' : 'Vence el') + '</span><b class="num">' + C.fecha(ya ? r.respuestas[0].fecha : r.vence) + '</b></div>' +
          C.estadoHTML(st) +
          '<p class="suave chico">Son ' + C.cuenta(r.plazoDias, 'día hábil', 'días hábiles') + ' desde el día siguiente al reclamo: hasta el ' + e(diaLargo(r.vence)) + '. Un abogado confirma este plazo.</p></section>' +
        '<section class="tarjeta bloque" aria-labelledby="rc-t-quien"><h2 id="rc-t-quien">Quien reclama</h2>' +
          '<dl class="resumen-filas resumen-izq">' + quien.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>' +
          '<p class="suave chico">Sus datos se usan solo para responderle. La hoja se guarda ' + C.cuenta(s.guardaAnios, 'año', 'años') + '.</p></section>' +
      '</aside></div></div>' });
  });

  /* ---------- Responder: el texto, qué se ofrece y por dónde sale ---------- */
  function responder(r) {
    var p = r.persona, canales = D.canalesReclamo.filter(function (c) { return !!p[c.dato]; }), st = estadoR(r);
    var est = { ofrece: '', canal: canales.length ? canales[0].id : '' };
    var notaCanal = function () { var c = canalR(est.canal); return c ? 'Sale ' + c.por + ' a ' + p[c.dato] + '.' : 'No dejó celular ni correo: la respuesta queda anotada en el libro y se le entrega en la tienda.'; };
    C.panel({
      titulo: r.respuestas.length ? 'Agregar otra respuesta' : 'Responder el reclamo',
      html: (r.respuestas.length ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Lo que ya respondió no se cambia. Esta respuesta se suma debajo.</span></p>' : '') +
        '<dl class="resumen-filas resumen-izq"><dt>De</dt><dd>' + e(p.nombre) + '</dd><dt>Pide</dt><dd>' + e(r.pedido) + '</dd><dt>Plazo</dt><dd>' + C.estadoHTML(st) + '</dd></dl>' +
        '<div class="campo"><label for="rc-texto">Su respuesta</label><textarea class="control" id="rc-texto" rows="6" data-foco placeholder="Cuéntele qué revisó y qué le ofrece."></textarea><div id="rc-error-texto"></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="rc-r-ofrece">¿Qué le ofrece?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="rc-r-ofrece">' +
          D.ofrecimientosReclamo.map(function (o) { return '<button type="button" class="opcion" role="radio" aria-checked="false" data-ofrece="' + e(o.id) + '">' + C.ic(o.icono) + '<span>' + e(o.nombre) + '</span></button>'; }).join('') +
          '</div><div id="rc-error-ofrece"></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="rc-r-canal">¿Por dónde se la envía?</span>' +
          (canales.length > 1 ? '<div class="segmento" role="radiogroup" aria-labelledby="rc-r-canal">' + canales.map(function (c) {
            return '<button type="button" role="radio" aria-checked="' + (c.id === est.canal) + '" data-canal="' + e(c.id) + '">' + C.ic(c.icono, 'ic-16') + e(c.nombre) + '</button>'; }).join('') + '</div>' : '') +
          '<span class="campo__nota" id="rc-nota-canal">' + e(notaCanal()) + '</span></div>' +
        '<p class="campo__nota">Una respuesta enviada no se edita ni se borra.</p>',
      pie: '<button class="btn btn-principal" id="rc-ok-responder">' + C.ic('send') + 'Enviar la respuesta</button>',
      alMontar: function (el) {
        el.querySelector('.panel__cuerpo').addEventListener('click', function (ev) {
          var o = ev.target.closest('[data-ofrece]'), c = ev.target.closest('[data-canal]');
          if (o) { est.ofrece = o.dataset.ofrece; el.querySelectorAll('[data-ofrece]').forEach(function (x) { x.setAttribute('aria-checked', String(x === o)); }); errorEn(el, '#rc-error-ofrece', ''); }
          if (c) { est.canal = c.dataset.canal; el.querySelectorAll('[data-canal]').forEach(function (x) { x.setAttribute('aria-checked', String(x === c)); }); el.querySelector('#rc-nota-canal').textContent = notaCanal(); }
        });
        el.querySelector('#rc-ok-responder').addEventListener('click', function () {
          var texto = el.querySelector('#rc-texto').value.trim();
          var m1 = errorEn(el, '#rc-error-texto', texto.length < 10 ? 'Escriba su respuesta.' : ''), m2 = errorEn(el, '#rc-error-ofrece', est.ofrece ? '' : 'Elija qué le ofrece.');
          if (m1) { el.querySelector('#rc-texto').focus(); return; }
          if (m2) return;
          var c = canalR(est.canal), puesto = anexarRespuesta(r, { fecha: C.ahora(), quien: C.E.sesion.persona, texto: texto, ofrece: est.ofrece, canal: est.canal });
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso((c ? 'Envió la respuesta ' + c.por + ' a ' + p.nombre + '.' : 'La respuesta quedó anotada en el libro.') + ' El reclamo ' + r.numero + ' queda respondido.', { icono: c ? c.icono : 'circle-check', boton: 'Deshacer', fn: function () {
            var i = r.respuestas.indexOf(puesto[0]), j = r.historial.indexOf(puesto[1]);
            if (i >= 0) r.respuestas.splice(i, 1);
            if (j >= 0) r.historial.splice(j, 1);
            C.guardar(); C.resolver();
          } });
        });
      }
    });
  }

  /* ---------- El aviso del mostrador, con el código QR de la sede ---------- */
  function avisoMostrador(sede) {
    var s = C.sede(sede), n = C.E.negocioDatos;
    var el = C.dialogo('<div class="dialogo__cuerpo"><div class="bloque__enc"><h2 tabindex="-1">El aviso para su mostrador</h2><span class="etiqueta">Propuesta</span></div>' +
      '<p class="medio chico">Sale en una hoja A4. Péguelo donde su cliente lo vea al pagar. Un abogado confirma el texto.</p>' +
      '<div class="rc-aviso"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="rc-aviso__cuerpo">' +
        '<b class="rc-aviso__titulo">Libro de Reclamaciones</b><p>' + e(D.textosReclamo.aviso) + '</p>' +
        '<div class="pdv-qr">' + (C.qrDibujo ? C.qrDibujo('Código QR del Libro de Reclamaciones') : '') + '</div><span class="mono chico rc-enlace">' + e(enlaceDe(sede)) + '</span>' +
        '<span class="suave chico">' + e(n.nombre) + ', RUC ' + e(n.ruc) + '. Sede ' + e(s.nombre) + ': ' + e(s.direccion) + '.</span></div></div></div>' +
      // Los botones van abajo, fuera de lo que se desplaza: siempre a la vista
      '<div class="panel__pie"><button class="btn btn-2" data-accion="cerrar-capa">Cerrar</button><button class="btn btn-principal" id="rc-ok-imprimir">' + C.ic('printer') + 'Imprimir</button></div>', 'dialogo-chico');
    el.querySelector('#rc-ok-imprimir').addEventListener('click', function () {
      C.cerrarTodo();
      C.aviso('Mandamos a imprimir el aviso de la sede ' + s.nombre + '.', { icono: 'printer' });
    });
    el.querySelector('h2').focus();
  }

  /* ---------- Las reglas del libro: el plazo, el aviso y cuánto se guarda ---------- */
  function cambiarReglas() {
    var s = S();
    var campo = function (id, rotulo, valor, nota) {
      return '<div class="campo"><label for="' + id + '">' + rotulo + '</label><input class="control control-auto" id="' + id + '" inputmode="numeric" value="' + valor + '">' +
        '<span class="campo__nota">' + nota + '</span><div id="' + id + '-error"></div></div>';
    };
    C.panel({
      titulo: 'Las reglas del libro',
      html: '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Estos plazos son una propuesta. Un abogado los confirma antes de usarlos. <span class="etiqueta">Propuesta</span></span></p>' +
        campo('rc-plazo', 'En cuántos días hábiles responde', s.plazoDias, 'Vale para los reclamos que lleguen desde hoy. Los que ya llegaron conservan su plazo.') +
        campo('rc-aviso', 'Avisar cuando queden cuántos días hábiles', s.avisoDias, 'El aviso sale en Inicio y en el libro.') +
        campo('rc-guarda', 'Cuántos años se guarda cada hoja', s.guardaAnios, 'Pasado ese tiempo la hoja sigue en el libro: no se borra sola.'),
      pie: '<button class="btn btn-principal" id="rc-ok-reglas">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        el.querySelector('#rc-ok-reglas').addEventListener('click', function () {
          var n = function (id) { return parseInt(el.querySelector('#' + id).value, 10); }, a = n('rc-plazo'), b = n('rc-aviso'), c = n('rc-guarda');
          var m1 = errorEn(el, '#rc-plazo-error', !(a >= 1 && a <= 60) ? 'Escriba de 1 a 60 días.' : ''), m2 = errorEn(el, '#rc-aviso-error', !(b >= 0 && b <= 60) ? 'Escriba de 0 a 60 días.' : ''),
            m3 = errorEn(el, '#rc-guarda-error', !(c >= 1 && c <= 20) ? 'Escriba de 1 a 20 años.' : '');
          if (m1 || m2 || m3) return;
          var antes = { plazoDias: s.plazoDias, avisoDias: s.avisoDias, guardaAnios: s.guardaAnios };
          s.plazoDias = a; s.avisoDias = b; s.guardaAnios = c;
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Guardó las reglas del libro.', { boton: 'Deshacer', fn: function () { Object.assign(s, antes); C.guardar(); C.resolver(); } });
        });
      }
    });
  }

  /* ======================== La hoja que llena el cliente ======================== */
  // La constancia que se lleva el cliente: los datos del negocio, su número y lo que escribió
  function constancia(r) {
    var n = C.E.negocioDatos, sd = C.sede(r.sede), p = r.persona;
    var filas = [['Fecha', C.fecha(r.fecha) + ', ' + C.hora(r.fecha)], ['De', e(p.nombre) + ', ' + e(docR(p.doc).nombre) + ' ' + e(p.numDoc)], ['Es', e(asunto(r))],
      ['Sobre', e(r.descripcion) + (r.monto > 0 ? ', ' + C.soles(r.monto) : '')], ['Qué pasó', e(r.detalle)], ['Qué pide', e(r.pedido)], ['Le responden', 'A más tardar el ' + e(diaLargo(r.vence))]];
    return '<div class="papel"><div class="papel__cuerpo"><div class="papel__neg"><div><b>' + e(n.nombre) + '</b><br><span class="suave">RUC ' + e(n.ruc) + '. Sede ' + e(sd.nombre) + ': ' + e(sd.direccion) + '</span></div>' +
      '<div class="papel__tipo"><b>Hoja de reclamación</b><br><span class="mono">' + e(r.numero) + '</span></div></div>' +
      '<dl class="resumen-filas resumen-izq">' + filas.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl></div></div>';
  }
  /* La hoja de reclamación: una página sola, sin menú, que el cliente abre al leer el código QR.
     Lo que envía entra a la lista del negocio. Propuesta: no está en las olas 0 a 4. */
  function hojaPublica(sedeId) {
    var sede = haySede(sedeId) ? sedeId : D.sedes[0].id, sd = C.sede(sede), n = C.E.negocioDatos, T = D.textosReclamo;
    var est = { tipo: D.tiposReclamo[0].id, bien: D.bienesReclamo[0].id };
    var maqueta = '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta: esta hoja la ve su cliente en su celular. Lo que envía entra a la lista del negocio. ' +
      '<a class="enlace" href="#reclamos">Ver el Libro de Reclamaciones</a></span></p>';
    var marco = function (cuerpo) {
      return '<div class="entrar entrar--documento"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="entrar__cuerpo"><div class="entrar__caja" id="rc-hoja">' + cuerpo + '</div></div>' +
        '<footer class="entrar__pie"><span>Coddvisor, hecho en el Perú</span></footer></div>';
    };
    var negocio = '<section class="tarjeta rc-hoja__negocio"><div class="rol-cab"><span class="tarea__ico">' + C.ic('store') + '</span><div><b class="peso">' + e(n.nombre) + '</b>' +
      '<span class="suave chico">RUC ' + e(n.ruc) + '</span><span class="suave chico">Sede ' + e(sd.nombre) + ': ' + e(sd.direccion) + '</span></div></div>' +
      '<span class="suave chico">' + e(C.fechaLarga(C.ahora())) + '</span></section>';
    if (C.moduloApagado('reclamos')) {
      C.pantallaSola({ titulo: 'Libro de Reclamaciones', html: marco('<div class="bloque rc-hoja__cab"><span class="rotulo">Libro de Reclamaciones</span><h1 tabindex="-1">Hoja de reclamación</h1></div>' + negocio +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'file-text', titulo: 'Pida el Libro de Reclamaciones en la tienda', texto: 'Este negocio lo tiene en su mostrador. Pídalo a quien lo atiende.' }) + '</div>') });
      return;
    }
    var s = S();
    var campo = function (id, rotulo, control, nota) {
      return '<div class="campo"><label for="' + id + '">' + rotulo + '</label>' + control + (nota ? '<span class="campo__nota">' + nota + '</span>' : '') + '<div id="' + id + '-error"></div></div>';
    };
    var form = '<form class="bloque" id="rc-form" novalidate>' +
      '<section class="tarjeta bloque" aria-labelledby="rc-h-t1"><h2 id="rc-h-t1">Sus datos</h2>' +
        campo('rc-h-nombre', 'Nombre y apellidos', '<input class="control" id="rc-h-nombre" autocomplete="name" data-foco>') +
        '<div class="form-par">' + campo('rc-h-doc', 'Documento', '<select class="control" id="rc-h-doc">' + D.documentosReclamo.map(function (d) { return '<option value="' + e(d.id) + '">' + e(d.nombre) + '</option>'; }).join('') + '</select>') +
          campo('rc-h-num', 'Número del documento', '<input class="control mono" id="rc-h-num" inputmode="numeric" autocomplete="off">') + '</div>' +
        '<div class="form-par">' + campo('rc-h-celular', 'Celular', '<input class="control" id="rc-h-celular" type="tel" inputmode="tel" autocomplete="tel">') +
          campo('rc-h-correo', 'Correo', '<input class="control" id="rc-h-correo" type="email" inputmode="email" autocomplete="email">') + '</div>' +
        '<div id="rc-h-contacto-error"></div><p class="campo__nota">Deje al menos uno de los dos: por ahí le llega la respuesta.</p>' +
        campo('rc-h-domicilio', 'Dirección (si quiere)', '<input class="control" id="rc-h-domicilio" autocomplete="street-address">') +
      '</section>' +
      '<section class="tarjeta bloque" aria-labelledby="rc-h-t2"><h2 id="rc-h-t2">Qué compró o contrató</h2>' +
        '<div class="campo"><span class="campo__rotulo" id="rc-h-r-bien">¿Fue un producto o un servicio?</span><div class="segmento" role="radiogroup" aria-labelledby="rc-h-r-bien">' +
          D.bienesReclamo.map(function (b) { return '<button type="button" role="radio" aria-checked="' + (b.id === est.bien) + '" data-bien="' + e(b.id) + '">' + e(b.nombre) + '</button>'; }).join('') + '</div></div>' +
        campo('rc-h-desc', '¿Qué fue?', '<input class="control" id="rc-h-desc" placeholder="Por ejemplo: casaca denim, talla M">') +
        '<div class="form-par">' + campo('rc-h-monto', 'Monto que reclama (si aplica)', '<input class="control" id="rc-h-monto" inputmode="decimal" placeholder="0.00">') +
          campo('rc-h-boleta', 'Número de su boleta (si la tiene)', '<input class="control mono" id="rc-h-boleta" autocomplete="off" placeholder="B001-00000123">') + '</div>' +
      '</section>' +
      '<section class="tarjeta bloque" aria-labelledby="rc-h-t3"><h2 id="rc-h-t3">Qué pasó</h2>' +
        '<div class="campo"><span class="campo__rotulo" id="rc-h-r-tipo">¿Es un reclamo o una queja?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="rc-h-r-tipo">' +
          D.tiposReclamo.map(function (t) { return '<button type="button" class="opcion rc-opcion" role="radio" aria-checked="' + (t.id === est.tipo) + '" data-tipo="' + e(t.id) + '">' + C.ic(t.icono) +
            '<span class="rc-opcion__texto"><b class="peso">' + e(t.nombre) + '</b><span class="suave chico">' + e(t.que) + '</span></span></button>'; }).join('') + '</div></div>' +
        campo('rc-h-detalle', 'Cuente qué pasó', '<textarea class="control" id="rc-h-detalle" rows="4"></textarea>') +
        campo('rc-h-pedido', '¿Qué pide?', '<textarea class="control" id="rc-h-pedido" rows="3" placeholder="Por ejemplo: que me cambien la prenda"></textarea>') +
      '</section>' +
      '<p class="suave chico">' + e(T.vias) + ' ' + e(T.plazo.replace('{plazo}', s.plazoDias)) + ' ' + e(T.datos) + '</p>' +
      '<button class="btn btn-principal btn-ancho" type="submit">' + C.ic('send') + 'Enviar mi reclamo</button></form>';
    C.pantallaSola({
      titulo: 'Hoja de reclamación',
      html: marco('<div class="bloque rc-hoja__cab"><span class="rotulo">Libro de Reclamaciones</span><h1 tabindex="-1">Hoja de reclamación</h1>' +
        '<p class="bajada">Cuéntenos qué pasó. Le toma dos minutos y le damos su número al terminar.</p></div>' + negocio + form + maqueta),
      alMontar: function (el) {
        var marcar = function (attr, b) { el.querySelectorAll('[' + attr + ']').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); }); };
        el.querySelector('#rc-form').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-bien]'), t = ev.target.closest('[data-tipo]');
          if (b) { est.bien = b.dataset.bien; marcar('data-bien', b); }
          if (t) { est.tipo = t.dataset.tipo; marcar('data-tipo', t); }
        });
        el.querySelector('#rc-form').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var v = function (id) { return el.querySelector('#' + id).value.trim(); };
          var nombre = v('rc-h-nombre'), doc = docR(v('rc-h-doc')), num = v('rc-h-num'), cel = v('rc-h-celular'), correo = v('rc-h-correo'), desc = v('rc-h-desc'), detalle = v('rc-h-detalle'), pedido = v('rc-h-pedido');
          var monto = C.leerMonto(v('rc-h-monto')), boleta = v('rc-h-boleta').toUpperCase();
          var malCorreo = correo && !/^\S+@\S+\.\S+$/.test(correo);
          var malos = [
            errorEn(el, '#rc-h-nombre-error', nombre.split(/\s+/).length < 2 ? 'Escriba su nombre y su apellido.' : '') && 'rc-h-nombre',
            errorEn(el, '#rc-h-num-error', !num ? 'Escriba el número de su documento.' : doc.largo && !new RegExp('^\\d{' + doc.largo + '}$').test(num) ? 'El ' + doc.nombre + ' tiene ' + doc.largo + ' números.' : '') && 'rc-h-num',
            errorEn(el, '#rc-h-contacto-error', !cel && !correo ? 'Deje su celular o su correo.' : malCorreo ? 'Revise su correo: le falta algo.' : '') && (malCorreo ? 'rc-h-correo' : 'rc-h-celular'),
            errorEn(el, '#rc-h-desc-error', desc ? '' : 'Escriba qué compró o contrató.') && 'rc-h-desc',
            errorEn(el, '#rc-h-detalle-error', detalle.length < 10 ? 'Cuente qué pasó, con sus palabras.' : '') && 'rc-h-detalle',
            errorEn(el, '#rc-h-pedido-error', pedido ? '' : 'Escriba qué pide.') && 'rc-h-pedido'
          ].filter(Boolean);
          if (malos.length) { el.querySelector('#' + malos[0]).focus(); return; }
          var ahora = C.ahora(), venta = boleta ? C.E.ventas.find(function (x) { return x.id === boleta; }) : null;
          var r = { numero: numeroNuevo(s, sede, ahora), sede: sede, fecha: ahora, tipo: est.tipo, bien: est.bien,
            persona: { nombre: nombre, doc: doc.id, numDoc: num, celular: cel, correo: correo, domicilio: v('rc-h-domicilio') },
            descripcion: desc, monto: monto > 0 ? redondo(monto) : 0, detalle: detalle, pedido: pedido, venta: venta ? venta.id : '', boleta: venta ? '' : boleta, origen: 'qr',
            plazoDias: s.plazoDias, vence: masHabiles(ahora, s.plazoDias), respuestas: [], leido: null,
            historial: [{ fecha: ahora, quien: '', texto: 'Llegó por el código QR de la sede ' + sd.nombre }] };
          s.lista.push(r); C.guardar();
          var caja = el.querySelector('#rc-hoja'), copia = cel ? 'su WhatsApp' : 'su correo';
          caja.innerHTML = '<span class="sello-ok">' + C.ic('check', 'ic-28') + '</span>' +
            '<div class="bloque rc-hoja__cab"><h1 tabindex="-1">Recibimos su ' + e(tipoR(r.tipo).nombre.toLowerCase()) + '</h1>' +
            '<p class="bajada">Su número es <b class="mono peso">' + e(r.numero) + '</b>. Guárdelo. ' + e(n.nombre) + ' le responde a más tardar el ' + e(diaLargo(r.vence)) + '. Le mandamos una copia a ' + copia + '.</p></div>' +
            constancia(r) +
            '<div class="botones"><button class="btn btn-2" data-accion="rc-constancia" data-id="' + e(r.numero) + '">' + C.ic('download') + 'Descargar la constancia</button>' +
            '<button class="btn btn-2" data-accion="rc-otra">' + C.ic('plus') + 'Llenar otra hoja</button></div>' +
            '<p class="suave chico">' + e(T.vias) + ' <span class="etiqueta">Propuesta</span></p>' + maqueta;
          el.querySelector('.entrar').scrollTop = 0;
          caja.querySelector('h1').focus({ preventScroll: true });
        });
      }
    });
  }
  C.ruta('libro-reclamaciones', function () { hojaPublica(C.E.sesion.sede); });
  C.ruta(/^libro-reclamaciones-(.+)$/, function (sede) { hojaPublica(sede); });

  /* ======================== Vencimientos del negocio: su estado ======================== */
  function sembrarVencimientos() {
    var G = D.vencimientosEjemplo, n = 1;
    var est = { v: VERSION, sig: 1, tiposPropios: G.tiposPropios.map(function (t) { return Object.assign({ estado: 'activo' }, C.copia(t)); }), lista: [] };
    var tipos = D.tiposVencimiento.concat(est.tiposPropios);
    est.lista = G.lista.map(function (x) {
      var t = tipos.find(function (y) { return y.id === x.tipo; }) || tipos[0];
      return { id: 'v' + (n++), tipo: t.id, sede: x.sede, vence: C.dia(x.vence, '18:00'), avisaDias: t.aviso, avisaA: x.avisaA.slice(), doc: x.doc || '', nota: x.nota || '', estado: 'activo',
        historial: (x.antes || []).map(function (a) { return { vence: C.dia(a[0], '18:00'), renovado: C.dia(a[1], '11:00'), quien: a[2], doc: '' }; }) };
    });
    est.sig = n;
    return est;
  }
  // Los vencimientos: los tipos que agregó el negocio y cada papel con su fecha y su historial
  function SV() { var E = C.E; if (!E.vencimientos || E.vencimientos.v !== VERSION) { E.vencimientos = sembrarVencimientos(); C.guardar(); } return E.vencimientos; }
  C.vencimientos = SV;

  function tiposV(todos) { return D.tiposVencimiento.concat(SV().tiposPropios).filter(function (t) { return todos || !t.estado || t.estado === 'activo'; }); }
  function tipoV(id) { var l = D.tiposVencimiento.concat(SV().tiposPropios); return l.find(function (t) { return t.id === id; }) || l[0]; }
  function vencimiento(id) { return SV().lista.find(function (v) { return v.id === id; }); }
  // Lo que ve cada quien: lo de sus sedes y lo que es de todo el negocio
  function visiblesV() { var s = misSedes(); return SV().lista.filter(function (v) { return v.estado !== 'eliminado' && (!v.sede || s.indexOf(v.sede) >= 0); }); }
  function cuandoV(ms) {
    var d = C.diasHasta(ms);
    return d < -1 ? 'Venció hace ' + -d + ' días' : d === -1 ? 'Venció ayer' : d === 0 ? 'Vence hoy' : d === 1 ? 'Vence mañana' : 'Vence en ' + d + ' días';
  }
  function estadoV(v) {
    var d = C.diasHasta(v.vence);
    if (d < 0) return { clave: 'vencido', orden: 0, t: cuandoV(v.vence), tono: 'error', ic: 'alert' };
    if (d <= v.avisaDias) return { clave: 'pronto', orden: 1, t: cuandoV(v.vence), tono: 'aviso', ic: 'clock' };
    return { clave: 'aldia', orden: 2, t: 'Al día: vence el ' + C.fecha(v.vence), tono: 'ok', ic: 'circle-check' };
  }
  // Quiénes pueden recibir el aviso: la gente activa que puede ver esta pantalla
  function avisables() {
    return C.E.equipo.filter(function (m) { return m.situacion === 'activa' && (C.puede(m.rol, 'ajustes') || C.puede(m.rol, 'reclamos')); }).map(function (m) { return m.id; });
  }

  /* ======================== La pantalla de vencimientos ======================== */
  var vistaV = { sede: 'todas' };
  function filaVencimiento(v) {
    var t = tipoV(v.tipo), st = estadoV(v), apagado = v.estado !== 'activo';
    return '<div class="fila-ajuste' + (apagado ? ' vn-apagado' : '') + '"><span class="tarea__ico' + (apagado || st.clave === 'aldia' ? '' : ' tono-' + st.tono) + '">' + C.ic(t.icono) + '</span>' +
      '<span class="fila-ajuste__texto"><button class="vn-abrir" data-accion="vn-ver" data-id="' + e(v.id) + '">' + e(t.nombre) + '</button>' +
        '<span class="suave chico">' + e(nombreSede(v.sede)) + '. Avisa ' + C.cuenta(v.avisaDias, 'día', 'días') + ' antes a ' + e(nombres(v.avisaA)) + '.</span>' +
        (apagado ? C.estadoHTML({ t: 'Ya no aplica', tono: 'neutro', ic: 'ban' }) : C.estadoHTML(st)) +
        (!apagado && st.clave !== 'aldia' && t.riesgo ? '<span class="suave chico">' + e(t.riesgo) + '</span>' : '') + '</span>' +
      '<span class="fila-ajuste__fin">' + (apagado ? '<button class="btn btn-2" data-accion="vn-volver" data-id="' + e(v.id) + '">' + C.ic('undo') + 'Volver a usar</button>'
        : '<button class="btn ' + (st.clave === 'vencido' ? 'btn-principal' : 'btn-2') + '" data-accion="vn-renovar" data-id="' + e(v.id) + '">' + C.ic('check') + 'Ya lo renové</button>' +
          '<button class="btn-ico" data-accion="vn-menu" data-id="' + e(v.id) + '" aria-haspopup="menu" aria-label="Más opciones de ' + e(t.nombre) + '">' + C.ic('ellipsis') + '</button>') + '</span></div>';
  }
  /* Vencimientos del negocio: «¿Qué papel está por vencer?». Propuesta: no está en las olas 0 a 4. */
  C.ruta('vencimientos', function () {
    var sedes = misSedes();
    if (vistaV.sede !== 'todas' && sedes.indexOf(vistaV.sede) < 0) vistaV.sede = 'todas';
    var todos = visiblesV().filter(function (v) { return vistaV.sede === 'todas' || v.sede === vistaV.sede || !v.sede; });
    var activos = todos.filter(function (v) { return v.estado === 'activo'; }).map(function (v) { return { v: v, st: estadoV(v) }; })
      .sort(function (a, b) { return a.st.orden - b.st.orden || a.v.vence - b.v.vence; });
    var fuera = todos.filter(function (v) { return v.estado === 'inactivo'; });
    var cuenta = function (clave) { return activos.filter(function (x) { return x.st.clave === clave; }).length; };
    var venc = cuenta('vencido'), pronto = cuenta('pronto'), bien = cuenta('aldia');
    var prox = activos.filter(function (x) { return x.st.clave !== 'vencido'; })[0];
    var puede = C.puedeAccion('vn-agregar'), d = C.permisoDef('ajustes');
    C.pantalla({ titulo: 'Vencimientos del negocio', activo: 'vencimientos', html: '<div class="pagina">' +
      C.encabezado({ titulo: 'Vencimientos del negocio', acciones: '<button class="btn btn-principal" data-accion="vn-agregar">' + C.ic('plus') + 'Agregar un vencimiento</button>',
        bajada: 'Los papeles de su negocio que tienen fecha. Le avisamos antes de que venzan.' }) +
      (puede ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Usted ve los vencimientos de sus sedes. Cambiarlos pide el permiso «' + e(d ? d.t : '') + '».</span></p>') +
      '<section class="cifras" aria-label="Cómo van sus vencimientos">' +
        '<div class="cifra"><span class="rotulo">Vencidos</span><b class="num">' + C.numero(venc) + '</b>' + C.estadoHTML(venc ? { t: 'Renuévelos cuanto antes', tono: 'error', ic: 'alert' } : { t: 'Ninguno', tono: 'ok', ic: 'circle-check' }) + '</div>' +
        '<div class="cifra"><span class="rotulo">Por vencer</span><b class="num">' + C.numero(pronto) + '</b>' + C.estadoHTML(pronto ? { t: 'Ya están avisando', tono: 'aviso', ic: 'clock' } : { t: 'Ninguno', tono: 'ok', ic: 'circle-check' }) + '</div>' +
        '<div class="cifra"><span class="rotulo">Al día</span><b class="num">' + C.numero(bien) + '</b><span class="suave chico">De ' + C.cuenta(activos.length, 'papel', 'papeles') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">El próximo</span><b class="num">' + (prox ? C.fecha(prox.v.vence) : 'Ninguno') + '</b><span class="suave chico">' + (prox ? e(tipoV(prox.v.tipo).nombre) + ', ' + e(minus(cuandoV(prox.v.vence))) : 'No hay nada por vencer') + '</span></div>' +
      '</section>' +
      filtroSedes('vn-sede', vistaV.sede, sedes) +
      (activos.length ? '<div class="tarjeta-plana lista-simple">' + activos.map(function (x) { return filaVencimiento(x.v); }).join('') + '</div>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'calendar-clock', titulo: 'Todavía no anota ningún vencimiento', texto: 'Agregue su licencia, su certificado de Defensa Civil o su contrato de alquiler, y le avisamos antes de que venzan.',
          boton: '<button class="btn btn-principal" data-accion="vn-agregar">' + C.ic('plus') + 'Agregar un vencimiento</button>' }) + '</div>') +
      (fuera.length ? '<details class="desplegable"><summary>' + C.ic('ban', 'ic-16') + 'Lo que ya no aplica (' + fuera.length + ')' + C.ic('chevron-down', 'ic-16 chev') + '</summary>' +
        '<div class="tarjeta-plana lista-simple">' + fuera.map(filaVencimiento).join('') + '</div></details>' : '') +
      '</div>' });
  });

  // Un vencimiento, con su documento y sus renovaciones anteriores
  function verVencimiento(v) {
    var t = tipoV(v.tipo), st = estadoV(v);
    var filas = [['Sede', e(nombreSede(v.sede))], ['Avisa', C.cuenta(v.avisaDias, 'día', 'días') + ' antes'], ['A quién avisa', e(nombres(v.avisaA))],
      ['Documento', v.doc ? '<span class="mono">' + e(v.doc) + '</span>' : 'Sin documento adjunto']];
    if (v.nota) filas.push(['Nota', e(v.nota)]);
    C.panel({
      titulo: t.nombre,
      html: '<div class="vuelto"><span>' + (st.clave === 'vencido' ? 'Venció el' : 'Vence el') + '</span><b class="num">' + C.fecha(v.vence) + '</b></div>' +
        (v.estado === 'activo' ? C.estadoHTML(st) : C.estadoHTML({ t: 'Ya no aplica', tono: 'neutro', ic: 'ban' })) + (t.riesgo ? '<p class="medio chico">' + e(t.riesgo) + '</p>' : '') +
        '<dl class="resumen-filas resumen-izq">' + filas.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>' +
        '<div class="campo"><span class="campo__rotulo">Renovaciones anteriores</span>' + (v.historial.length ? '<ul class="hechos">' + v.historial.slice().sort(function (a, b) { return b.renovado - a.renovado; }).map(function (h) {
          return '<li><span class="num suave chico">' + C.fecha(h.renovado) + '</span><span>' + e(C.persona(h.quien).nombre) + ' lo renovó. Antes vencía el ' + C.fecha(h.vence) + '.' +
            (h.doc ? ' <span class="suave chico">Documento de entonces: <span class="mono">' + e(h.doc) + '</span></span>' : '') + '</span></li>'; }).join('') + '</ul>'
          : '<p class="suave chico">Todavía no se renueva desde que lo anotó.</p>') + '</div>',
      pie: v.estado === 'activo' && C.puedeAccion('vn-renovar') ? '<button class="btn btn-principal" data-accion="vn-renovar" data-id="' + e(v.id) + '">' + C.ic('check') + 'Ya lo renové</button>' : ''
    });
  }
  // El documento adjunto, de mentira: en la maqueta queda el nombre del archivo
  function adjunto(el, sel, est, nombre) {
    var pintar = function () {
      el.querySelector(sel).innerHTML = est.doc
        ? '<div class="fila-ajuste"><span class="fila-ajuste__texto">' + C.estadoHTML({ t: 'Documento adjunto', tono: 'ok', ic: 'file-text' }) + '<span class="suave chico mono">' + e(est.doc) + '</span></span><button type="button" class="btn btn-2" data-doc="quitar">' + C.ic('x') + 'Quitar</button></div>'
        : '<button type="button" class="btn btn-2" data-doc="poner">' + C.ic('upload') + 'Adjuntar el documento</button>';
    };
    pintar();
    el.querySelector(sel).addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-doc]'); if (!b) return;
      est.doc = b.dataset.doc === 'poner' ? nombre() : '';
      pintar();
    });
  }
  function archivoDe(t, sede) { return C.norm(t.nombre + (sede ? ' ' + C.sede(sede).nombre : '')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + new Date(C.HOY).getFullYear() + '.pdf'; }

  // «Ya lo renové»: pide la fecha nueva. La anterior queda en el historial
  function renovar(v) {
    var t = tipoV(v.tipo), est = { doc: '' }, base = new Date(Math.max(v.vence, C.HOY));
    base.setFullYear(base.getFullYear() + 1);
    C.cerrarTodo();
    C.panel({
      titulo: 'Ya lo renové',
      html: '<p class="aviso info">' + C.ic('history', 'ic-16') + '<span><b>' + e(t.nombre) + '</b>, ' + e(minus(nombreSede(v.sede))) + '. ' + (C.diasHasta(v.vence) < 0 ? 'Venció' : 'Vence') + ' el ' + C.fecha(v.vence) + '. Esa fecha queda en su historial.</span></p>' +
        '<div class="campo"><label for="vn-nueva">¿Hasta cuándo vale ahora?</label><input class="control" id="vn-nueva" type="date" data-foco min="' + aISO(C.dia(1)) + '" value="' + aISO(base.getTime()) + '"><div id="vn-nueva-error"></div></div>' +
        '<div class="campo"><span class="campo__rotulo">El documento nuevo (si lo tiene)</span><div id="vn-doc"></div></div>',
      pie: '<button class="btn btn-principal" id="vn-ok-renovar">' + C.ic('check') + 'Guardar la fecha nueva</button>',
      alMontar: function (el) {
        adjunto(el, '#vn-doc', est, function () { return archivoDe(t, v.sede); });
        el.querySelector('#vn-ok-renovar').addEventListener('click', function () {
          var nueva = deISO(el.querySelector('#vn-nueva').value);
          if (errorEn(el, '#vn-nueva-error', isNaN(nueva) ? 'Elija la fecha nueva.' : C.diasHasta(nueva) <= 0 ? 'Elija una fecha de mañana en adelante.' : nueva <= v.vence ? 'La fecha nueva tiene que ser posterior al ' + C.fecha(v.vence) + '.' : '')) return;
          var antes = { vence: v.vence, doc: v.doc }, h = { vence: v.vence, renovado: C.ahora(), quien: C.E.sesion.persona, doc: v.doc };
          v.historial.push(h); v.vence = nueva;
          if (est.doc) v.doc = est.doc;
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Renovó ' + minus(t.nombre) + '. Ahora vence el ' + C.fecha(nueva) + '.', { boton: 'Deshacer', fn: function () {
            var i = v.historial.indexOf(h); if (i >= 0) v.historial.splice(i, 1);
            v.vence = antes.vence; v.doc = antes.doc; C.guardar(); C.resolver();
          } });
        });
      }
    });
  }

  // Agregar un vencimiento o cambiar uno: qué es, de qué sede, cuándo vence, cuánto antes avisa y a quién
  function editarVencimiento(v) {
    var s = SV(), nuevo = !v, R = D.reglasVencimientos, est = { doc: v ? v.doc : '' }, gente = avisables();
    var marcados = v ? v.avisaA : [(C.principal() || C.E.equipo[0]).id];
    C.panel({
      titulo: nuevo ? 'Agregar un vencimiento' : 'Cambiar un vencimiento',
      html: '<div class="campo"><label for="vn-tipo">¿Qué papel es?</label><select class="control" id="vn-tipo">' +
          tiposV(!nuevo).map(function (t) { return '<option value="' + e(t.id) + '"' + (v && v.tipo === t.id ? ' selected' : '') + '>' + e(t.nombre) + '</option>'; }).join('') +
          '<option value="">Otro papel</option></select></div>' +
        '<div class="campo" id="vn-otro-caja" hidden><label for="vn-otro">¿Cómo se llama?</label><input class="control" id="vn-otro" placeholder="Por ejemplo: carné de sanidad"><div id="vn-otro-error"></div></div>' +
        '<div class="campo"><label for="vn-sede">¿De qué sede es?</label><select class="control" id="vn-sede">' +
          D.sedes.map(function (x) { return '<option value="' + e(x.id) + '"' + (v && v.sede === x.id ? ' selected' : '') + '>' + e(x.nombre) + '</option>'; }).join('') +
          '<option value=""' + (!v || !v.sede ? ' selected' : '') + '>Todo el negocio</option></select></div>' +
        '<div class="form-par"><div class="campo"><label for="vn-fecha">¿Cuándo vence?</label><input class="control" id="vn-fecha" type="date" value="' + (v ? aISO(v.vence) : '') + '"></div>' +
          '<div class="campo"><label for="vn-dias">Avisar cuántos días antes</label><input class="control" id="vn-dias" inputmode="numeric" value="' + (v ? v.avisaDias : tiposV()[0].aviso) + '"></div></div>' +
        '<div id="vn-fecha-error"></div><p class="campo__nota">Los días de anticipación de cada papel son una propuesta: cámbielos a su gusto. <span class="etiqueta">Propuesta</span></p>' +
        '<div class="campo"><span class="campo__rotulo">¿A quién le avisa?</span><div id="vn-gente">' + gente.map(function (id) {
          return '<label class="fila-casilla"><input type="checkbox" data-persona="' + e(id) + '"' + (marcados.indexOf(id) >= 0 ? ' checked' : '') + '><span>' + e(C.persona(id).nombre) + '</span></label>'; }).join('') + '</div><div id="vn-gente-error"></div></div>' +
        '<div class="campo"><span class="campo__rotulo">El documento (si lo tiene)</span><div id="vn-doc"></div></div>' +
        '<div class="campo"><label for="vn-nota">Nota (si quiere)</label><input class="control" id="vn-nota" value="' + e(v ? v.nota : '') + '"></div>',
      pie: '<button class="btn btn-principal" id="vn-ok-editar">' + C.ic('check') + (nuevo ? 'Agregar' : 'Guardar') + '</button>',
      alMontar: function (el) {
        var sel = el.querySelector('#vn-tipo'), otro = el.querySelector('#vn-otro-caja');
        var tipoElegido = function () { return sel.value ? tipoV(sel.value) : { nombre: el.querySelector('#vn-otro').value.trim() || 'documento' }; };
        adjunto(el, '#vn-doc', est, function () { return archivoDe(tipoElegido(), el.querySelector('#vn-sede').value); });
        sel.addEventListener('change', function () {
          otro.hidden = !!sel.value;
          el.querySelector('#vn-dias').value = sel.value ? tipoV(sel.value).aviso : R.avisoDias;
          if (!sel.value) el.querySelector('#vn-otro').focus();
        });
        el.querySelector('#vn-ok-editar').addEventListener('click', function () {
          var nombre = el.querySelector('#vn-otro').value.trim(), fecha = deISO(el.querySelector('#vn-fecha').value), dias = parseInt(el.querySelector('#vn-dias').value, 10);
          var aQuien = Array.prototype.slice.call(el.querySelectorAll('[data-persona]:checked')).map(function (x) { return x.dataset.persona; });
          var repetido = !sel.value && tiposV(true).some(function (t) { return C.norm(t.nombre) === C.norm(nombre); });
          var m1 = !sel.value && errorEn(el, '#vn-otro-error', !nombre ? 'Escriba cómo se llama el papel.' : repetido ? 'Ya tiene un papel con ese nombre: elíjalo de la lista.' : '');
          var m2 = errorEn(el, '#vn-fecha-error', isNaN(fecha) ? 'Elija cuándo vence.' : !(dias >= 0 && dias <= 365) ? 'Escriba de 0 a 365 días de anticipación.' : '');
          var m3 = errorEn(el, '#vn-gente-error', aQuien.length ? '' : 'Elija al menos a una persona.');
          if (m1 || m2 || m3) return;
          var tipoNuevo = null, antes = v ? C.copia(v) : null;
          if (!sel.value) { tipoNuevo = { id: 'p' + (s.sig++), nombre: nombre, icono: 'file-text', aviso: dias, riesgo: '', estado: 'activo' }; s.tiposPropios.push(tipoNuevo); }
          var datos = { tipo: tipoNuevo ? tipoNuevo.id : sel.value, sede: el.querySelector('#vn-sede').value, vence: fecha, avisaDias: dias, avisaA: aQuien, doc: est.doc, nota: el.querySelector('#vn-nota').value.trim() };
          if (nuevo) { v = Object.assign({ id: 'v' + (s.sig++), estado: 'activo', historial: [] }, datos); s.lista.push(v); } else Object.assign(v, datos);
          C.guardar(); C.cerrarTodo(); C.resolver();
          var t = tipoV(v.tipo);
          C.aviso(nuevo ? 'Agregó ' + minus(t.nombre) + '. Le avisamos ' + C.cuenta(dias, 'día', 'días') + ' antes del ' + C.fecha(fecha) + '.' : 'Guardó los cambios de ' + minus(t.nombre) + '.', { boton: 'Deshacer', fn: function () {
            if (antes) Object.assign(v, antes); else v.estado = 'eliminado';
            if (tipoNuevo) tipoNuevo.estado = 'eliminado';
            C.guardar(); C.resolver();
          } });
        });
      }
    });
  }
  function estadoDeVencimiento(v, estado, texto, icono) {
    var antes = v.estado;
    v.estado = estado; C.guardar(); C.resolver();
    C.aviso(texto, { icono: icono, boton: 'Deshacer', fn: function () { v.estado = antes; C.guardar(); C.resolver(); } });
  }

  /* ======================== Las acciones ======================== */
  Object.assign(C.acciones, {
    'pestana-reclamos': function (valor) { vistaR.tab = valor; C.resolver(); },
    'rc-sede': function (el) { vistaR.sede = el.dataset.valor; C.resolver(); },
    'rc-copiar': function (el) {
      var url = enlaceDe(el.dataset.sede);
      if (navigator.clipboard) navigator.clipboard.writeText('https://' + url).catch(function () {});
      C.aviso('Copiamos el enlace de la sede ' + C.sede(el.dataset.sede).nombre + '. Péguelo donde quiera.', { icono: 'copy' });
    },
    'rc-imprimir': function (el) { avisoMostrador(el.dataset.sede); },
    'rc-reglas': function () { cambiarReglas(); },
    'rc-responder': function (el) {
      var r = reclamo(el.dataset.id);
      if (r && misSedes().indexOf(r.sede) >= 0) responder(r);
    },
    'rc-hoja': function (el) { C.aviso('Descargamos la hoja ' + el.dataset.id + ' en PDF.', { icono: 'download' }); },
    'rc-constancia': function (el) { C.aviso('Descargamos su constancia ' + el.dataset.id + ' en PDF.', { icono: 'download' }); },
    'rc-otra': function () { C.resolver(); },
    'vn-sede': function (el) { vistaV.sede = el.dataset.valor; C.resolver(); },
    'vn-agregar': function () { editarVencimiento(null); },
    'vn-ver': function (el) { var v = vencimiento(el.dataset.id); if (v) verVencimiento(v); },
    'vn-renovar': function (el) { var v = vencimiento(el.dataset.id); if (v) renovar(v); },
    'vn-volver': function (el) {
      var v = vencimiento(el.dataset.id);
      if (v) estadoDeVencimiento(v, 'activo', 'Volvió a usar ' + minus(tipoV(v.tipo).nombre) + '.', 'undo');
    },
    'vn-menu': function (el) {
      var v = vencimiento(el.dataset.id);
      if (!v) return;
      var t = tipoV(v.tipo);
      C.menu(el, [
        { t: 'Ver el detalle', icono: 'eye', fn: function () { verVencimiento(v); } },
        { t: 'Cambiar', icono: 'pencil', fn: function () { editarVencimiento(v); } },
        '-',
        { t: 'Ya no aplica', icono: 'ban', fn: function () { estadoDeVencimiento(v, 'inactivo', 'Marcó que ' + minus(t.nombre) + ' ya no aplica. Deja de avisar y queda guardado abajo.', 'ban'); } }
      ], 'der');
    }
  });

  /* ======================== Lo que no puede esperar, para Inicio ======================== */
  /* Devuelve [{ id, tono, icono, titulo, texto, ruta, boton }]: los reclamos con el plazo vencido y los que
     están por vencer, de las sedes de quien mira y solo si puede responderlos. */
  C.avisosReclamos = function () {
    var l = [];
    if (!C.yoPuedo('reclamos') || C.moduloApagado('reclamos')) return l;
    var pend = porResponder().map(function (r) { return { r: r, st: estadoR(r) }; });
    var venc = pend.filter(function (x) { return x.st.clave === 'vencido'; }), pronto = pend.filter(function (x) { return x.st.clave === 'pendiente' && x.st.pronto; });
    var de = function (x) { return 'El ' + x.r.numero + ', de ' + x.r.persona.nombre; };
    if (venc.length) l.push({ id: 'reclamos-vencidos', tono: 'error', icono: 'message',
      titulo: venc.length === 1 ? 'Un reclamo pasó su plazo sin respuesta' : C.numero(venc.length) + ' reclamos pasaron su plazo sin respuesta',
      texto: venc.length === 1 ? de(venc[0]) + ', debió responderse el ' + C.fecha(venc[0].r.vence) + '. Respóndalo hoy.' : 'El más antiguo debió responderse el ' + C.fecha(venc[0].r.vence) + '. Respóndalos hoy.',
      ruta: venc.length === 1 ? 'reclamo-' + venc[0].r.numero : 'reclamos', boton: 'Responder' });
    if (pronto.length) l.push({ id: 'reclamos-pronto', tono: 'aviso', icono: 'message',
      titulo: pronto.length === 1 ? 'A un reclamo le ' + minus(pronto[0].st.t).replace(/^vence hoy$/, 'vence el plazo hoy') : C.numero(pronto.length) + ' reclamos están por vencer',
      texto: pronto.length === 1 ? de(pronto[0]) + '. Tiene hasta el ' + diaLargo(pronto[0].r.vence) + '.' : 'Al primero le ' + minus(pronto[0].st.t).replace(/^vence hoy$/, 'vence el plazo hoy') + '.',
      ruta: pronto.length === 1 ? 'reclamo-' + pronto[0].r.numero : 'reclamos', boton: 'Responder' });
    if (!l.length && pend.length) l.push({ id: 'reclamos-nuevos', tono: '', icono: 'message',
      titulo: pend.length === 1 ? 'Tiene un reclamo por responder' : 'Tiene ' + C.numero(pend.length) + ' reclamos por responder',
      texto: 'Al primero le ' + minus(pend[0].st.t) + '.', ruta: pend.length === 1 ? 'reclamo-' + pend[0].r.numero : 'reclamos', boton: 'Ver' });
    return l;
  };
  /* Devuelve [{ id, tono, icono, titulo, texto, ruta, boton }]: los papeles vencidos y los que están por
     vencer, de las sedes de quien mira. Le llega a quien el papel dice que avisa, y a quien cambia las reglas. */
  C.avisosVencimientos = function () {
    var l = [];
    if (!C.cumple({ alguno: ['ajustes', 'reclamos'] }) || C.moduloApagado('vencimientos')) return l;
    var yo = C.E.sesion.persona, todo = C.yoPuedo('ajustes');
    var mios = visiblesV().filter(function (v) { return v.estado === 'activo' && (todo || v.avisaA.indexOf(yo) >= 0); }).map(function (v) { return { v: v, st: estadoV(v), t: tipoV(v.tipo) }; })
      .sort(function (a, b) { return a.v.vence - b.v.vence; });
    var frase = function (x) { return x.t.nombre + (x.v.sede ? ' de ' + C.sede(x.v.sede).nombre : '') + ': ' + minus(x.st.t); };
    [['vencido', 'error', 'ya vencieron'], ['pronto', 'aviso', 'están por vencer']].forEach(function (g) {
      var m = mios.filter(function (x) { return x.st.clave === g[0]; });
      if (!m.length) return;
      l.push({ id: 'vencimientos-' + g[0], tono: g[1], icono: 'calendar-clock',
        titulo: m.length === 1 ? m[0].t.nombre + (m[0].v.sede ? ' de ' + C.sede(m[0].v.sede).nombre : '') + ' ' + minus(m[0].st.t) : C.numero(m.length) + ' papeles del negocio ' + g[2],
        texto: m.length === 1 ? (m[0].t.riesgo || 'Renuévelo y anote la fecha nueva.') : m.slice(0, 3).map(frase).join('. ') + '.',
        ruta: 'vencimientos', boton: 'Ver' });
    });
    return l;
  };
})();
