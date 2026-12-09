/* Coddvisor ERP, maqueta: asistencia, horarios y vacaciones.
   Propuesta: no está en las olas 0 a 4 ni tiene requerimiento escrito. Lo que aquí se decide
   (la tolerancia de tardanza, desde cuándo cuenta una hora de más, quién corrige una marca y
   quién aprueba un permiso) es una propuesta para conversarla con los dueños.
   Aquí viven tres pantallas del menú «Personal»:
   - Asistencia: cada quien marca con su PIN; quien tiene el permiso ve el día, el mes, las
     correcciones y el registro que pide la norma.
   - Horarios: la semana de cada sede, turno por turno, con sus avisos.
   - Vacaciones y permisos: los saldos, los pedidos y quién estará fuera.
   La base (los trabajadores, sus regímenes y los plazos de ley) está en personal.js.
   Otros módulos llaman a C.resumenAsistencia (la planilla) y a C.avisosAsistencia (Inicio). */
(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e, L = D.leyLaboral, VERSION = 1, DIA = 86400000, MIN = 60000;
  var PROP = '<span class="etiqueta">Propuesta</span>';

  /* ---------- Los datos: lo que puede variar no va en el código ---------- */
  Object.assign(D, {
    // Los turnos con que nace una tienda. «de» y «a»: la hora de entrada y la de salida. «refrigerio»: los
    // minutos de refrigerio, que no se pagan, desde «refrigerioDe». «corto»: la letra con que sale en el
    // celular. «descanso»: ese día no se trabaja. El negocio los cambia y suma los suyos en Horarios, «Turnos».
    turnos: [
      { id: 'manana', nombre: 'Mañana', corto: 'M', de: '09:00', a: '15:00', refrigerio: 0 },
      { id: 'tarde', nombre: 'Tarde', corto: 'T', de: '14:00', a: '20:00', refrigerio: 0 },
      { id: 'completo', nombre: 'Completo', corto: 'C', de: '10:00', a: '19:00', refrigerio: 60, refrigerioDe: '13:00' },
      { id: 'descanso', nombre: 'Descanso', corto: 'D', descanso: true }
    ],
    // A qué hora atiende cada sede: con eso se avisa cuando un tramo del día queda sin nadie
    atencionSedes: { gam: { de: '09:00', a: '20:00' }, oli: { de: '10:00', a: '19:00' } },
    // Las reglas de la asistencia (propuesta). «toleranciaMin»: minutos después de su hora en que todavía
    // no es tardanza. «extraDesdeMin»: desde cuántos minutos después de su salida cuenta como hora de más.
    // «pinDigitos»: el largo del PIN. «diasAtras»: desde cuándo hay marcas de ejemplo. «diasSinSalida»: cuántos
    // días atrás se busca una salida sin marcar. «semanasFuera»: cuántas semanas muestra «Quién estará fuera».
    // «pedirConDias»: con cuántos días de anticipo abre el formulario de pedir días.
    // «horasDePrueba»: las horas que la maqueta ofrece para ver el día en otro momento.
    asistencia: { toleranciaMin: 10, extraDesdeMin: 30, pinDigitos: 6, diasAtras: 35, diasSinSalida: 7, semanasFuera: 6, pedirConDias: 7,
      horasDePrueba: ['08:50', '11:20', '13:30', '16:30', '20:30'] },
    // Las cuatro marcas del día, en su orden. «boton»: lo que dice el botón. «pin»: para qué se pide el PIN
    // («Escriba su PIN para…»). «hecho»: lo que dice el aviso al terminar.
    tiposMarca: [
      { id: 'entrada', nombre: 'Entrada', boton: 'Marcar mi entrada', pin: 'marcar su entrada', hecho: 'marcó su entrada', icono: 'log-in' },
      { id: 'sale', nombre: 'Salida a refrigerio', boton: 'Salir a refrigerio', pin: 'salir a refrigerio', hecho: 'salió a refrigerio', icono: 'pause' },
      { id: 'vuelve', nombre: 'Vuelta de refrigerio', boton: 'Volver de refrigerio', pin: 'volver de refrigerio', hecho: 'volvió de refrigerio', icono: 'play' },
      { id: 'salida', nombre: 'Salida', boton: 'Marcar mi salida', pin: 'marcar su salida', hecho: 'marcó su salida', icono: 'log-out' }
    ],
    // Los motivos más comunes de una corrección: se tocan para no escribirlos
    motivosCorreccion: ['Olvidó marcar', 'Marcó a otra hora', 'El aparato no tenía internet'],
    // Lo que una persona puede pedir. «unidades»: si se pide por días, por horas o de las dos formas.
    // «pago»: si esos días se pagan. «saldo»: se resta de sus días de vacaciones. «adjunto»: lleva un
    // documento. «motivo»: el motivo es obligatorio. «corto»: su letra en la grilla del mes. «estado»: cómo
    // se pinta su celda. «suma»: en qué cuenta entra del resumen que lee la planilla.
    tiposAusencia: [
      { id: 'vacaciones', nombre: 'Vacaciones', icono: 'sun', corto: 'V', estado: 'vacaciones', unidades: ['dias'], pago: true, saldo: true, suma: 'diasVacaciones',
        texto: 'Días completos. Se restan de sus días de vacaciones.' },
      { id: 'permiso-pago', nombre: 'Permiso con pago', icono: 'calendar', corto: 'P', estado: 'permiso', unidades: ['dias', 'horas'], pago: true, motivo: true, suma: 'diasPermisoConPago',
        texto: 'Por días o por horas. No se descuenta del sueldo.' },
      { id: 'permiso-sin-pago', nombre: 'Permiso sin pago', icono: 'calendar', corto: 'P', estado: 'permiso', unidades: ['dias', 'horas'], pago: false, motivo: true, suma: 'diasPermisoSinPago',
        texto: 'Por días o por horas. Se descuenta del sueldo de ese mes.' },
      { id: 'medico', nombre: 'Descanso médico', icono: 'file-text', corto: 'M', estado: 'permiso', unidades: ['dias'], pago: true, adjunto: 'certificado-medico.pdf', suma: 'diasMedico',
        texto: 'Los días que indica el médico. Lleva su certificado.' }
    ],
    // Cómo se dice cada situación de un pedido. «hecho»: cómo empieza la frase de quién lo respondió
    situacionesSolicitud: [
      { id: 'pendiente', t: 'Por aprobar', tono: 'aviso', ic: 'clock' }, { id: 'aprobada', t: 'Aprobado', tono: 'ok', ic: 'circle-check', hecho: 'Lo aprobó' },
      { id: 'rechazada', t: 'Rechazado', tono: 'error', ic: 'ban', hecho: 'Lo rechazó' }, { id: 'anulada', t: 'Anulado', tono: 'neutro', ic: 'x', hecho: 'Lo anuló' }
    ],
    // Los feriados del país: [año, mes (0 = enero), día]. En el sistema real salen de su tabla, con vigencia.
    feriados: [
      { fecha: [2026, 10, 1], nombre: 'Todos los Santos' }, { fecha: [2026, 11, 8], nombre: 'Inmaculada Concepción' },
      { fecha: [2026, 11, 9], nombre: 'Batalla de Ayacucho' }, { fecha: [2026, 11, 25], nombre: 'Navidad' }, { fecha: [2027, 0, 1], nombre: 'Año Nuevo' }
    ],
    // El mensaje con que se avisa el horario por WhatsApp. Cada persona recibe el suyo.
    plantillaHorario: 'Hola, {nombre}. Este es su horario en {negocio}, sede {sede}, del {desde} al {hasta}:\n{dias}\nSi no puede algún día, avise con tiempo a {quien}.',
    /* La asistencia de ejemplo. «patron»: el horario habitual de cada quien, de lunes a domingo. «proxima»:
       la semana que viene, a medio armar («igual»: su horario habitual; quien no está, todavía no tiene).
       «casos»: lo que se sale de lo normal; «d» es el día contado desde hoy. «correcciones»: marcas que
       alguien corrigió, con su motivo. «solicitudes»: vacaciones y permisos. «avisados»: los horarios que
       ya se avisaron por WhatsApp. */
    asistenciaEjemplo: {
      patron: {
        dr: ['completo', 'completo', 'completo', 'completo', 'completo', 'completo', 'descanso'],
        lc: ['manana', 'manana', 'tarde', 'descanso', 'manana', 'manana', 'manana'],
        cs: ['tarde', 'tarde', 'tarde', 'tarde', 'tarde', 'tarde', 'descanso'],
        mh: ['completo', 'completo', 'completo', 'descanso', 'completo', 'completo', 'completo'],
        af: ['manana', 'manana', 'descanso', 'completo', 'manana', 'completo', 'manana']
      },
      proxima: { dr: ['completo', 'completo', 'completo', 'completo', 'completo', 'completo', 'completo'], lc: 'igual', cs: 'igual' },
      casos: [
        { t: 'lc', d: -3, entrada: '09:12' }, { t: 'lc', d: -10, entrada: '09:25' }, { t: 'lc', d: -18, entrada: '09:17' },
        { t: 'lc', d: -6, entrada: '09:41' }, { t: 'lc', d: -13, salida: '16:10' }, { t: 'lc', d: -14, salida: '13:02' },
        { t: 'af', d: -15, falta: true }, { t: 'af', d: 0, entrada: '09:27' }, { t: 'cs', d: -1, sinSalida: true },
        { t: 'mh', d: -12, entrada: '10:22' }, { t: 'mh', d: -11, sinSalida: true },
        { t: 'dr', d: -6, salida: '20:40' }, { t: 'dr', d: -13, salida: '21:05' }
      ],
      correcciones: [
        { t: 'lc', d: -6, k: 'entrada', hora: '09:02', por: 'dr', hecha: [-6, '18:20'], motivo: 'Llegó a su hora y abrió la tienda conmigo. Se olvidó de marcar al entrar.' },
        { t: 'mh', d: -11, k: 'salida', hora: '19:05', por: 'rq', hecha: [-10, '10:15'], motivo: 'Olvidó marcar al salir. Cerró su caja a las 19:05.' }
      ],
      solicitudes: [
        { t: 'dr', tipo: 'vacaciones', desde: -760, hasta: -731, pedida: [-800, '10:00'], por: 'dr', situacion: 'aprobada', resolvio: 'rq', resuelta: [-798, '09:30'] },
        { t: 'dr', tipo: 'vacaciones', desde: -395, hasta: -366, pedida: [-430, '11:20'], por: 'dr', situacion: 'aprobada', resolvio: 'rq', resuelta: [-429, '08:40'] },
        { t: 'mh', tipo: 'vacaciones', desde: -30, hasta: -26, pedida: [-45, '12:10'], por: 'rq', situacion: 'aprobada', resolvio: 'rq', resuelta: [-45, '12:10'] },
        { t: 'lc', tipo: 'permiso-pago', desde: -20, hasta: -20, motivo: 'Matrimonio de mi prima en Huaral.', pedida: [-24, '19:10'], por: 'lc', situacion: 'rechazada', resolvio: 'dr', resuelta: [-23, '09:15'],
          respuesta: 'Es sábado de campaña y ese día no podemos quedarnos sin vendedora. Veamos otro día.' },
        { t: 'lc', tipo: 'permiso-pago', unidad: 'horas', desde: -14, hasta: -14, de: '13:00', a: '15:00', motivo: 'Cita médica de mi mamá.', pedida: [-16, '15:20'], por: 'lc', situacion: 'aprobada', resolvio: 'dr', resuelta: [-16, '17:02'] },
        { t: 'mh', tipo: 'vacaciones', desde: -11, hasta: -5, pedida: [-33, '16:30'], por: 'rq', situacion: 'anulada', resolvio: 'rq', resuelta: [-14, '11:00'],
          respuesta: 'Milagros cambió la fecha: las toma en diciembre.' },
        { t: 'af', tipo: 'medico', desde: -4, hasta: -3, motivo: 'Gripe fuerte, con fiebre.', adjunto: 'certificado-medico.pdf', pedida: [-4, '08:20'], por: 'rq', situacion: 'aprobada', resolvio: 'rq', resuelta: [-4, '08:20'] },
        { t: 'mh', tipo: 'vacaciones', desde: 3, hasta: 9, pedida: [-14, '11:05'], por: 'rq', situacion: 'aprobada', resolvio: 'rq', resuelta: [-14, '11:05'] },
        { t: 'lc', tipo: 'permiso-sin-pago', desde: 7, hasta: 7, motivo: 'Trámite en el colegio de mi hermano.', pedida: [-1, '18:40'], por: 'lc', situacion: 'pendiente' },
        { t: 'dr', tipo: 'vacaciones', desde: 38, hasta: 44, motivo: 'Viaje con la familia a Huancayo.', pedida: [-2, '20:15'], por: 'dr', situacion: 'pendiente' }
      ],
      avisados: [{ sede: 'gam', quien: 'dr', fecha: [-6, '19:30'], a: ['dr', 'lc'] }, { sede: 'oli', quien: 'rq', fecha: [-6, '20:05'], a: ['mh', 'af'] }]
    }
  });
  // Qué permiso pide cada acción que cambia algo. Marcar la asistencia propia y pedir días no piden ninguno.
  Object.assign(D.permisosAcciones, {
    'as-corregir': 'asistencia', 'as-corr-guardar': 'asistencia', 'as-descargar': 'asistencia', 'as-menu-hoy': 'asistencia',
    'ho-celda': 'horarios', 'ho-copiar': 'horarios', 'ho-avisar': 'horarios', 'ho-avisar-enviar': 'horarios', 'ho-turnos': 'horarios', 'ho-turnos-guardar': 'horarios', 'ho-ir-prox': 'horarios',
    'va-aprobar': 'aprobar-permisos', 'va-rechazar': 'aprobar-permisos', 'va-anular': 'aprobar-permisos'
  });

  /* ---------- Fechas, horas y piezas que se repiten ---------- */
  var fSem = new Intl.DateTimeFormat(D.idioma, { weekday: 'short' }), fMesC = new Intl.DateTimeFormat(D.idioma, { month: 'short' }),
    fMesL = new Intl.DateTimeFormat(D.idioma, { month: 'long', year: 'numeric' });
  function sinPunto(s) { return s.replace(/\./g, ''); }
  function mayus(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function minus(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function sem(n) { return sinPunto(fSem.format(new Date(C.dia(n)))).toLowerCase(); }
  function numDia(n) { return new Date(C.dia(n)).getDate(); }
  function mesDe(n) { return new Date(C.dia(n)).getMonth(); }
  // «vie 4 de dic»
  function diaTxt(n) { return sem(n) + ' ' + numDia(n) + ' de ' + sinPunto(fMesC.format(new Date(C.dia(n)))).toLowerCase(); }
  function lejos(n) { return n < -180 || n > 300; }
  // «el vie 11 de dic», «del lun 7 al dom 13 de dic»; lo que queda lejos, con su año
  function rangoTxt(a, b) {
    if (lejos(a) || lejos(b)) return a === b ? 'el ' + C.fecha(C.dia(a)) : 'del ' + C.fecha(C.dia(a)) + ' al ' + C.fecha(C.dia(b));
    if (a === b) return 'el ' + diaTxt(a);
    return 'del ' + (mesDe(a) === mesDe(b) ? sem(a) + ' ' + numDia(a) : diaTxt(a)) + ' al ' + diaTxt(b);
  }
  function cuandoDia(n) { return n === 0 ? 'hoy' : n === -1 ? 'ayer' : n === 1 ? 'mañana' : 'el ' + diaTxt(n); }
  function minDe(hm) { var p = String(hm).split(':'); return +p[0] * 60 + +p[1]; }
  function hhmm(min) { return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
  // «8 h», «45 min», «1 h 10 min»
  function dur(min) { min = Math.round(min); var h = Math.floor(min / 60), m = min % 60; return h && m ? h + ' h ' + m + ' min' : h ? h + ' h' : m + ' min'; }
  function iso(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deIso(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12, 0).getTime(); }
  // El lunes de la semana de un día, contado desde hoy
  function lunesDe(n) { return n - (new Date(C.dia(n)).getDay() + 6) % 7; }
  function siete(l0) { return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return l0 + i; }); }
  function diasDelMes(anio, mes) { var l = [], d = new Date(anio, mes, 1); while (d.getMonth() === mes) { l.push(C.diasHasta(d.getTime())); d.setDate(d.getDate() + 1); } return l; }
  function listaY(n) { return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : (n[0] || ''); }
  function yoId() { return C.E.sesion.persona; }
  function opt(v, t, sel) { return '<option value="' + e(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + e(t) + '</option>'; }
  function chip(accion, valor, texto, activo, n) {
    return '<button class="chip" aria-pressed="' + activo + '" data-accion="' + accion + '" data-valor="' + e(valor) + '">' + e(texto) + (n != null ? '<span class="cuenta">' + n + '</span>' : '') + '</button>';
  }
  function cifra(r, v, sub) { return '<div class="cifra"><span class="rotulo">' + r + '</span><b>' + v + '</b>' + (sub ? '<span class="suave chico">' + sub + '</span>' : '') + '</div>'; }
  function error(cont, texto) { cont.innerHTML = texto ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(texto) + '</span></p>' : ''; return false; }
  function cargoSede(t) { return e(C.cargoDe(t)) + ' en ' + e(C.sede(t.sede).nombre); }
  function quienHTML(t, sub) { return '<span class="avatar">' + e(t.iniciales) + '</span><span class="as-fila__texto"><b>' + e(t.nombre) + '</b><span class="suave chico">' + sub + '</span></span>'; }
  // La pantalla de quien no trabaja en la tienda ni tiene el permiso: dice por qué está vacía
  function sinNada(titulo, activo, icono, t, texto) {
    C.pantalla({ titulo: titulo, activo: activo, html: '<div class="pagina">' + C.encabezado({ titulo: titulo }) + '<div class="tarjeta-plana">' + C.vacio({ icono: icono, titulo: t, texto: texto }) + '</div></div>' });
  }
  function elPermiso(id) { var p = C.permisoDef(id); return 'el permiso «' + (p ? p.t : id) + '»'; }
  var FER = null;
  function feriado(n) {
    if (!FER) { FER = {}; D.feriados.forEach(function (f) { FER[C.diasHasta(new Date(f.fecha[0], f.fecha[1], f.fecha[2]).getTime())] = f.nombre; }); }
    return FER[n] || '';
  }

  /* ---------- El estado: C.E.asistencia, sembrado con pereza ---------- */
  // La hora de la maqueta: la del reloj, o la que se eligió para ver el día en otro momento
  function ahora() { var a = C.E.asistencia; return a && a.reloj ? C.dia(0, a.reloj) : C.ahora(); }
  function sembrar() {
    var X = D.asistenciaEjemplo, gente = C.trabajadores();
    /* «marcas»: el libro de marcas; solo se anexa, y una corrección es una marca nueva que apunta a la
       anterior. «manual»: quién ya marcó hoy a mano; los demás llevan hoy las marcas de su turno hasta esta
       hora. «semanas»: el turno de cada quien, por el lunes de cada semana. «turnos»: los turnos del negocio. */
    var a = { v: VERSION, n: 0, sol: 0, desde: -D.asistencia.diasAtras, reloj: null, turnos: C.copia(D.turnos), semanas: {}, marcas: [], manual: {},
      solicitudes: [], avisados: {}, descargas: [] };
    C.E.asistencia = a;
    X.solicitudes.forEach(function (s) {
      a.solicitudes.push({ id: 'SP-' + String(++a.sol).padStart(4, '0'), t: s.t, tipo: s.tipo, unidad: s.unidad || 'dias', desde: s.desde, hasta: s.hasta, de: s.de || '', a: s.a || '',
        motivo: s.motivo || '', adjunto: s.adjunto || '', pedida: C.dia(s.pedida[0], s.pedida[1]), por: s.por, situacion: s.situacion, estado: 'activo',
        resolvio: s.resolvio || '', resuelta: s.resuelta ? C.dia(s.resuelta[0], s.resuelta[1]) : null, respuesta: s.respuesta || '' });
    });
    // Las semanas pasadas y esta, con el horario habitual; la próxima, a medio armar
    for (var l0 = lunesDe(a.desde); l0 <= lunesDe(0) + 7; l0 += 7) {
      var s = {};
      gente.forEach(function (t) {
        var p = l0 > lunesDe(0) ? X.proxima[t.id] : X.patron[t.id], ing = C.diasHasta(t.ingreso);
        if (p === 'igual') p = X.patron[t.id];
        if (p) s[t.id] = p.map(function (id, i) { return l0 + i < ing ? null : id; });
      });
      a.semanas[l0] = s;
    }
    for (var n = a.desde; n < 0; n++) gente.forEach(function (t) { plan(t, n).forEach(function (m) { a.marcas.push(nueva(t, n, m.k, m.hora, { sede: t.sede })); }); });
    X.correcciones.forEach(function (c) {
      var t = C.trabajador(c.t), m0 = t && efectivas(t, c.d)[c.k];
      if (t) a.marcas.push(nueva(t, c.d, c.k, C.dia(c.d, c.hora), { sede: t.sede, como: 'correccion', corrige: m0 ? m0.id : null, por: c.por, motivo: c.motivo, hecha: C.dia(c.hecha[0], c.hecha[1]) }));
    });
    X.avisados.forEach(function (v) { a.avisados[lunesDe(0) + '|' + v.sede] = { fecha: C.dia(v.fecha[0], v.fecha[1]), quien: v.quien, a: v.a.slice(), cambios: 0 }; });
    return a;
  }
  function S() { var E = C.E; if (!E.asistencia || E.asistencia.v !== VERSION) { E.asistencia = sembrar(); C.guardar(); } return E.asistencia; }
  // Lo que se hace lleva su Deshacer: se guarda una foto del estado y se vuelve a ella
  function foto() { return C.copia(S()); }
  function restaurar(f) { C.E.asistencia = f; C.guardar(); }
  var MIAS = ['asistencia', 'horarios', 'vacaciones'];
  // Vuelve a dibujar la pantalla en su sitio, sin subirla al inicio. «cerrar»: además cierra paneles y menús
  function repintar(cerrar) {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0, r = C.actual(), foco = document.activeElement && document.activeElement.id;
    if (cerrar) C.cerrarTodo();
    if (MIAS.indexOf(r) >= 0 && !C.rutaSinPlan(r) && !(C.moduloApagado && C.moduloApagado(r))) { C.rutas[r](); C.moverMarcas(document, true); } else if (cerrar) C.resolver();
    c = document.getElementById('contenido'); if (c) c.scrollTop = y;
    // La pestaña que se acaba de tocar conserva el foco
    var el = foco && c && c.querySelector('#' + foco); if (el) el.focus({ preventScroll: true });
  }
  function hecho(texto, f, icono) {
    C.guardar(); repintar(true);
    C.aviso(texto, { icono: icono || 'circle-check', boton: 'Deshacer', fn: function () { restaurar(f); repintar(true); } });
  }

  /* ---------- Turnos, ausencias y marcas: lo que preguntan las pantallas ---------- */
  function turno(id) { return S().turnos.find(function (x) { return x.id === id; }) || null; }
  // Los turnos que se ofrecen al armar el horario: los que el negocio no dejó de usar
  function turnosDeHoy() { return S().turnos.filter(function (x) { return x.estado !== 'inactivo'; }); }
  function turnoDe(tid, n) { var l0 = lunesDe(n), s = S().semanas[l0], l = s && s[tid]; return l && l[n - l0] ? turno(l[n - l0]) : null; }
  function minutosTurno(tu) { return !tu || tu.descanso ? 0 : minDe(tu.a) - minDe(tu.de) - (tu.refrigerio || 0); }
  function textoTurno(tu) { return tu.descanso ? tu.nombre : tu.nombre + ', de ' + tu.de + ' a ' + tu.a; }
  function tipoMarca(id) { return D.tiposMarca.find(function (x) { return x.id === id; }) || D.tiposMarca[0]; }
  function tipoAus(id) { return D.tiposAusencia.find(function (x) { return x.id === id; }) || D.tiposAusencia[0]; }
  function solicitudesDe(tid) { return S().solicitudes.filter(function (s) { return s.t === tid && s.estado === 'activo'; }); }
  function aprobadas(tid) { return solicitudesDe(tid).filter(function (s) { return s.situacion === 'aprobada'; }); }
  // La ausencia aprobada que cubre un día entero, y el permiso por horas de ese día
  function ausenciaDe(tid, n) { return aprobadas(tid).find(function (s) { return s.unidad === 'dias' && s.desde <= n && n <= s.hasta; }) || null; }
  function horasPermiso(tid, n) { return aprobadas(tid).find(function (s) { return s.unidad === 'horas' && s.desde === n; }) || null; }
  function pendienteDe(tid, n) { return solicitudesDe(tid).find(function (s) { return s.situacion === 'pendiente' && s.desde <= n && n <= s.hasta; }) || null; }
  // Si ese día le toca trabajar: tiene turno, no descansa y no está de vacaciones ni con permiso
  function trabaja(t, n) { var tu = turnoDe(t.id, n); return tu && !tu.descanso && !ausenciaDe(t.id, n) && n >= C.diasHasta(t.ingreso) ? tu : null; }

  // Un número fijo entre 0 y 1 para cada trabajador, día y marca: el ejemplo sale igual cada vez
  function azar(tid, n, i) {
    var k = tid + '|' + n + '|' + i, s = 7;
    for (var j = 0; j < k.length; j++) s = (s * 31 + k.charCodeAt(j)) % 2147483647;
    s = (s * 16807) % 2147483647;
    return (s % 1000) / 1000;
  }
  // Lo que alguien marca en un día de ejemplo, según su turno y los casos que se salen de lo normal: [{ k, hora }]
  function plan(t, n) {
    var tu = trabaja(t, n), caso = D.asistenciaEjemplo.casos.find(function (c) { return c.t === t.id && c.d === n; }) || {};
    if (!tu || caso.falta) return [];
    var l = [], ent = caso.entrada ? minDe(caso.entrada) : minDe(tu.de) - 6 + Math.round(azar(t.id, n, 1) * 9);
    var sal = caso.sinSalida ? null : caso.salida ? minDe(caso.salida) : minDe(tu.a) + 1 + Math.round(azar(t.id, n, 4) * 8);
    l.push(['entrada', ent]);
    if (tu.refrigerio && tu.refrigerioDe) {
      var sale = minDe(tu.refrigerioDe) + Math.round(azar(t.id, n, 2) * 5), vuelve = sale + tu.refrigerio - Math.round(azar(t.id, n, 3) * 4);
      if (sal == null || sal > vuelve) l.push(['sale', sale], ['vuelve', vuelve]);
    }
    if (sal != null) l.push(['salida', sal]);
    return l.map(function (x) { return { k: x[0], hora: C.dia(n, hhmm(x[1])) }; });
  }
  function nueva(t, n, k, hora, mas) {
    var a = S();
    return Object.assign({ id: 'm' + (++a.n), t: t.id, d: n, k: k, hora: hora, sede: C.E.sesion.sede, como: 'pin' }, mas || {});
  }
  var indice = { ref: null, len: -1, por: {} };
  function guardadas(tid, n) {
    var a = S();
    if (indice.ref !== a.marcas || indice.len !== a.marcas.length) {
      indice = { ref: a.marcas, len: a.marcas.length, por: {} };
      a.marcas.forEach(function (m) { var k = m.t + '|' + m.d; (indice.por[k] = indice.por[k] || []).push(m); });
    }
    return indice.por[tid + '|' + n] || [];
  }
  // Todas las marcas de un día, también las que una corrección dejó atrás. Hoy, quien no marcó a mano lleva
  // las de su turno hasta esta hora: así la maqueta se ve viva a cualquier hora del día.
  function marcasDe(t, n) {
    if (n !== 0) return guardadas(t.id, n);
    var l = S().manual[t.id] ? guardadas(t.id, 0) : plan(t, 0).map(function (m) { return { id: 'hoy-' + t.id + '-' + m.k, t: t.id, d: 0, k: m.k, hora: m.hora, sede: t.sede, como: 'pin' }; });
    return l.filter(function (m) { return m.hora <= ahora(); });
  }
  // Las que valen: de cada tipo, la última que ninguna corrección reemplazó
  function efectivas(t, n) {
    var l = marcasDe(t, n), atras = {}, r = {};
    l.forEach(function (m) { if (m.corrige) atras[m.corrige] = true; });
    l.forEach(function (m) { if (!atras[m.id]) r[m.k] = m; });
    return r;
  }
  // La primera vez que alguien marca hoy a mano, sus marcas de ejemplo de hoy pasan al libro
  function materializar(t) {
    var a = S();
    if (a.manual[t.id]) return;
    plan(t, 0).filter(function (m) { return m.hora <= ahora(); }).forEach(function (m) { a.marcas.push(nueva(t, 0, m.k, m.hora, { sede: t.sede })); });
    a.manual[t.id] = true;
  }
  /* Un día de un trabajador: su turno, sus marcas y cómo quedó. «estado»: asistio, tarde, falta, descanso,
     libre (sin turno), vacaciones, permiso, futuro, espera (hoy, todavía no le toca o está en su tolerancia),
     no-llega (hoy, ya debía estar) o nada (todavía no trabajaba o no hay datos). «tarde», «min» y «extra»: minutos. */
  function dia(t, n) {
    var r = { t: t, n: n, turno: turnoDe(t.id, n), aus: ausenciaDe(t.id, n), horas: horasPermiso(t.id, n), feriado: feriado(n), m: {}, min: 0, tarde: 0, extra: 0, sinSalida: false };
    var cese = t.cese != null ? C.diasHasta(t.cese) : null;
    if (n < C.diasHasta(t.ingreso) || (cese != null && n > cese) || n < S().desde) { r.estado = 'nada'; return r; }
    r.m = efectivas(t, n);
    var tu = r.turno && !r.turno.descanso ? r.turno : null, ent = r.m.entrada, sal = r.m.salida, tol = D.asistencia.toleranciaMin * MIN;
    if (ent) {
      if (tu && ent.hora > C.dia(n, tu.de) + tol) r.tarde = Math.round((ent.hora - C.dia(n, tu.de)) / MIN);
      var fin = sal ? sal.hora : n === 0 ? ahora() : null;
      if (fin != null) r.min = Math.max(0, Math.round((fin - ent.hora - (r.m.sale ? (r.m.vuelve ? r.m.vuelve.hora : fin) - r.m.sale.hora : 0)) / MIN));
      if (tu && sal && sal.hora - C.dia(n, tu.a) >= D.asistencia.extraDesdeMin * MIN) r.extra = Math.round((sal.hora - C.dia(n, tu.a)) / MIN);
      r.sinSalida = !sal && n < 0;
      r.estado = r.tarde ? 'tarde' : 'asistio';
    } else if (r.aus) r.estado = tipoAus(r.aus.tipo).estado;
    else if (!tu) r.estado = r.turno ? 'descanso' : 'libre';
    else if (n > 0) r.estado = 'futuro';
    else if (n === 0) r.estado = ahora() <= C.dia(0, tu.de) + tol ? 'espera' : ahora() < C.dia(0, tu.a) ? 'no-llega' : 'falta';
    else r.estado = 'falta';
    return r;
  }
  function trabajo(d) { return d.estado === 'asistio' || d.estado === 'tarde'; }
  // Cómo se dice el estado de un día: siempre con su ícono y su palabra
  function estadoDia(d) {
    var m = d.m, tu = d.turno;
    if (trabajo(d) && d.n === 0) {
      if (m.salida) return { t: 'Salió a las ' + C.hora(m.salida.hora), tono: 'neutro', ic: 'log-out' };
      if (m.sale && !m.vuelve) return { t: 'En refrigerio desde las ' + C.hora(m.sale.hora), tono: 'neutro', ic: 'pause' };
      return d.tarde ? { t: 'Llegó a las ' + C.hora(m.entrada.hora) + ', ' + dur(d.tarde) + ' tarde', tono: 'aviso', ic: 'clock' } : { t: 'Llegó a las ' + C.hora(m.entrada.hora), tono: 'ok', ic: 'circle-check' };
    }
    if (d.estado === 'asistio') return d.sinSalida ? { t: 'No marcó su salida', tono: 'aviso', ic: 'alert' } : { t: 'Asistió', tono: 'ok', ic: 'circle-check' };
    if (d.estado === 'tarde') return { t: 'Tarde, ' + dur(d.tarde), tono: 'aviso', ic: 'clock' };
    if (d.estado === 'falta') return { t: d.n === 0 ? 'No vino' : 'Falta', tono: 'error', ic: 'user-x' };
    if (d.estado === 'descanso') return { t: 'Descanso', tono: 'neutro', ic: 'moon' };
    if (d.estado === 'vacaciones' || d.estado === 'permiso') return { t: tipoAus(d.aus.tipo).nombre + (d.n === 0 ? ' hasta el ' + diaTxt(d.aus.hasta) : ''), tono: 'neutro', ic: tipoAus(d.aus.tipo).icono };
    if (d.estado === 'futuro') return { t: 'Le toca trabajar', tono: 'neutro', ic: 'calendar' };
    if (d.estado === 'espera') return { t: 'Entra a las ' + tu.de, tono: 'neutro', ic: 'clock' };
    if (d.estado === 'no-llega') return { t: 'No ha llegado. Entraba a las ' + tu.de, tono: 'error', ic: 'alert' };
    return { t: d.estado === 'libre' ? 'Sin turno' : 'Sin datos', tono: 'neutro', ic: 'minus' };
  }
  // Una hora del día; si la corrigieron, la de antes queda al lado, tachada
  function horaHTML(d, k) {
    var m = d.m[k];
    if (!m) return C.falta;
    if (m.como !== 'correccion') return C.hora(m.hora);
    var antes = m.corrige ? marcasDe(d.t, d.n).find(function (x) { return x.id === m.corrige; }) : null;
    return (antes ? '<s class="as-antes">' + C.hora(antes.hora) + '</s> ' : '') + '<span title="Corregida: ' + e(m.motivo) + '">' + C.hora(m.hora) + '</span>';
  }
  /* El resumen de un mes de un trabajador (mes: 0 a 11). Lo lee la planilla. Los días que todavía no
     llegan solo cuentan en vacaciones y permisos, que ya están aprobados. */
  C.resumenAsistencia = function (id, anio, mes) {
    var t = C.trabajador(id);
    var r = { dias: 0, faltas: 0, tardanzas: 0, minutosTarde: 0, horasExtra: 0, diasVacaciones: 0, diasPermisoSinPago: 0,
      diasPermisoConPago: 0, diasMedico: 0, horasPermisoSinPago: 0, feriadosTrabajados: 0, minutosExtra: 0, minutosTrabajados: 0 };
    if (!t) return r;
    diasDelMes(anio, mes).forEach(function (n) {
      var d = dia(t, n);
      if (trabajo(d)) {
        r.dias++; r.minutosTrabajados += d.min; r.minutosExtra += d.extra;
        if (d.tarde) { r.tardanzas++; r.minutosTarde += d.tarde; }
        if (d.feriado) r.feriadosTrabajados++;
      } else if (d.estado === 'falta') r.faltas++;
      else if (d.aus && d.estado !== 'nada') r[tipoAus(d.aus.tipo).suma]++;
      if (d.horas && !tipoAus(d.horas.tipo).pago) r.horasPermisoSinPago += Math.round((minDe(d.horas.a) - minDe(d.horas.de)) / 6) / 10;
    });
    r.horasExtra = Math.round(r.minutosExtra / 6) / 10;
    return r;
  };
  // Las salidas que alguien olvidó marcar en los últimos días
  function sinSalidaDe(gente) {
    var l = [];
    gente.forEach(function (t) { for (var n = -1; n >= -D.asistencia.diasSinSalida; n--) { var d = dia(t, n); if (d.sinSalida) l.push(d); } });
    return l;
  }
  // Las sedes cuyo personal ve quien usa la sesión, y la gente de esas sedes
  function misSedes() { return C.sedesDePersonal(); }
  function miGente() { var s = misSedes(); return C.trabajadores().filter(function (t) { return s.indexOf(t.sede) >= 0; }); }
  // Nadie corrige ni aprueba lo suyo: lo hace otra persona con el permiso
  function esMio(t) { var yo = C.miTrabajador(); return !!yo && yo.id === t.id; }
  function yoCorrijo(t) { return C.yoPuedo('asistencia') && misSedes().indexOf(t.sede) >= 0 && !esMio(t); }
  function yoApruebo(t) { return C.yoPuedo('aprobar-permisos') && misSedes().indexOf(t.sede) >= 0 && !esMio(t); }

  /* ---------- Marcar: cada quien, en persona y con su PIN ---------- */
  // Lo que le toca marcar ahora a alguien, en orden: lo primero va en el botón grande
  function pasos(t) {
    var d = dia(t, 0), m = d.m, tu = d.turno && !d.turno.descanso ? d.turno : null;
    if (m.salida) return [];
    if (!m.entrada) return ['entrada'];
    if (m.sale && !m.vuelve) return ['vuelve'];
    if (m.vuelve || !tu || !tu.refrigerio) return ['salida'];
    return ahora() < C.dia(0, tu.refrigerioDe || tu.de) + (tu.refrigerio + 60) * MIN ? ['sale', 'salida'] : ['salida', 'sale'];
  }
  // El teclado del PIN, con las mismas piezas que el del punto de venta. Si la tienda no lo pide (regla «Pedir el PIN para
  // marcar asistencia», EX-27), tocar el nombre basta: se marca sin teclado
  function pedirPin(t, k, alOk) {
    if (!C.conPin('asistencia')) { alOk(); return; }
    var n = D.asistencia.pinDigitos, pin = '', tm = tipoMarca(k), ceros = new Array(n + 1).join('0');
    var dlg = C.dialogo('<div class="dialogo__cuerpo" id="as-pin"></div>', 'dialogo-chico pdv-dialogo'), el = dlg.querySelector('#as-pin');
    function pintar(msg) {
      var puntos = '';
      for (var i = 0; i < n; i++) puntos += '<i class="' + (i < pin.length ? 'lleno' : '') + '"></i>';
      el.innerHTML = '<div class="bloque__enc"><span></span><button class="btn-ico" data-accion="cerrar-capa" aria-label="Cerrar">' + C.ic('x') + '</button></div>' +
        '<div class="pin-cab"><span class="avatar avatar-48">' + e(t.iniciales) + '</span><h2 tabindex="-1">Hola, ' + e(t.corto) + '</h2>' +
        '<p class="medio chico">Escriba su PIN de ' + n + ' números para ' + e(tm.pin) + '. Son las ' + C.hora(ahora()) + '.</p></div>' +
        '<div class="pin-puntos" aria-label="' + pin.length + ' de ' + n + ' números">' + puntos + '</div>' +
        '<div aria-live="polite">' + (msg ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(msg) + '</span></p>' : '') + '</div>' +
        '<div class="teclado" role="group" aria-label="Teclado del PIN">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'borrar'].map(function (x) {
          if (!x) return '<span></span>';
          return x === 'borrar' ? '<button data-tecla="borrar" aria-label="Borrar">' + C.ic('arrow-left') + '</button>' : '<button data-tecla="' + x + '" class="num">' + x + '</button>';
        }).join('') + '</div>' +
        '<p class="suave chico pin-nota">' + C.ic('info', 'ic-16') + '<span>En la maqueta sirve cualquier PIN de ' + n + ' números. Con ' + ceros + ' se ve el error.</span></p>';
      var h = el.querySelector('h2'); if (h) h.focus();
    }
    function tecla(x) {
      if (x === 'borrar') pin = pin.slice(0, -1); else if (pin.length < n) pin += x;
      if (pin.length < n) { pintar(); return; }
      if (pin === ceros) { pin = ''; pintar('Ese PIN no es. Escríbalo otra vez.'); return; }
      pintar();
      setTimeout(function () { if (el.isConnected) { C.cerrar(); alOk(); } }, 160);
    }
    el.addEventListener('click', function (ev) { var b = ev.target.closest('[data-tecla]'); if (b) tecla(b.dataset.tecla); });
    dlg.addEventListener('keydown', function (ev) {
      if (/^\d$/.test(ev.key)) { ev.preventDefault(); tecla(ev.key); } else if (ev.key === 'Backspace') { ev.preventDefault(); tecla('borrar'); }
    });
    pintar();
  }
  // Marca con la hora de este momento y la sede del aparato. «despues»: qué se vuelve a dibujar
  function marcar(t, k, despues) {
    despues = despues || function () { repintar(true); };
    pedirPin(t, k, function () {
      var f = foto(), hora = ahora(), tm = tipoMarca(k);
      materializar(t);
      // «como» dice cómo se marcó: con su PIN o, si la tienda no lo pide, tocando su nombre (EX-27)
      S().marcas.push(nueva(t, 0, k, hora, { como: C.conPin('asistencia') ? 'pin' : 'nombre' }));
      C.guardar(); despues();
      C.aviso(t.corto + ' ' + tm.hecho + ' a las ' + C.hora(hora) + '.', { icono: tm.icono, boton: 'Deshacer', fn: function () { restaurar(f); despues(); } });
    });
  }
  /* Marcar en la tienda: el aparato del mostrador. Cualquiera de la sede toca su nombre y escribe su PIN,
     también quien no tiene cuenta en el sistema. El panel se queda abierto para el siguiente. */
  var kiosco = null;
  function abrirKiosco() {
    kiosco = null;
    C.panel({ titulo: 'Marcar en la tienda', html: '<div id="as-kiosco" class="bloque as-kiosco"></div>', alMontar: pintarKiosco, alCerrar: function () { kiosco = null; } });
  }
  function pintarKiosco() {
    var el = document.getElementById('as-kiosco'); if (!el) return;
    var sede = C.sede(C.E.sesion.sede), gente = C.trabajadores({ sede: sede.id }), t = kiosco && C.trabajador(kiosco), ps = t ? pasos(t) : [];
    if (t && ps.length > 1) {
      el.innerHTML = '<button class="enlace" data-accion="as-kiosco-volver">' + C.ic('arrow-left', 'ic-16') + 'Otra persona</button>' +
        '<div class="pin-cab"><span class="avatar avatar-48">' + e(t.iniciales) + '</span><h2>' + e(t.corto) + ', ¿qué va a marcar?</h2></div>' +
        ps.map(function (k, i) { var tm = tipoMarca(k); return '<button class="btn ' + (i ? 'btn-2' : 'btn-principal') + ' btn-ancho" data-accion="as-kiosco-marca" data-k="' + k + '">' + C.ic(tm.icono) + e(tm.nombre) + '</button>'; }).join('');
      return;
    }
    kiosco = null;
    el.innerHTML = '<p class="medio">Sede ' + e(sede.nombre) + '. ' + (C.conPin('asistencia') ? 'Toque su nombre y escriba su PIN' : 'Toque su nombre para marcar') + '. Aquí marca también quien no tiene cuenta en el sistema.</p>' +
      (gente.length ? '<div class="pdv-gente">' + gente.map(function (x) {
        var d = dia(x, 0), p = pasos(x), tm = p.length ? tipoMarca(p[0]) : null, est = estadoDia(d);
        return '<button class="pdv-persona" data-accion="as-kiosco-elegir" data-t="' + x.id + '"' + (tm ? '' : ' disabled') + '><span class="avatar">' + e(x.iniciales) + '</span>' +
          '<span class="prod__texto"><b>' + e(x.nombre) + '</b><span>' + e(est.t) + '</span></span>' +
          (tm ? '<span class="estado neutro">' + C.ic(tm.icono) + '<span>' + e(tm.nombre) + '</span></span>' : '<span class="estado ok">' + C.ic('circle-check') + '<span>Listo por hoy</span></span>') + '</button>';
      }).join('') + '</div>' : C.vacio({ icono: 'users', titulo: 'En esta sede todavía no trabaja nadie', texto: 'Registre a su personal y aquí saldrá su nombre.' })) + relojHTML();
  }
  function despuesKiosco() { kiosco = null; pintarKiosco(); repintar(false); }
  // Solo en la maqueta: ver el día a otra hora, para probar cada botón
  function relojHTML() {
    var a = S();
    return '<p class="suave chico as-reloj-maqueta">En la maqueta son las ' + C.hora(ahora()) + '. Pruebe otra hora: ' + D.asistencia.horasDePrueba.map(function (h) {
      return a.reloj === h ? '<b>' + h + '</b>' : '<button class="enlace" data-accion="as-reloj" data-valor="' + h + '">' + h + '</button>';
    }).join(', ') + (a.reloj ? ' o <button class="enlace" data-accion="as-reloj" data-valor="">la hora de verdad</button>' : '') + '.</p>';
  }

  /* ---------- Pantalla: Asistencia. Propuesta: no está en las olas 0 a 4 ---------- */
  // «mes»: 0 es este mes y -1 el anterior. «quien»: de quién es el registro que se ve. Las pestañas no son rutas: el plan cierra la ruta entera.
  var vistaA = { pestana: null, sede: 'todas', mes: 0, quien: null };
  function mesDeVista() {
    var d = new Date(C.dia(0)); d.setDate(1); d.setMonth(d.getMonth() + vistaA.mes);
    return { anio: d.getFullYear(), mes: d.getMonth(), nombre: mayus(fMesL.format(d)) };
  }
  // Hasta qué mes atrás hay marcas del mes entero
  function mesMinimo() {
    var d = new Date(C.dia(S().desde)), h = new Date(C.dia(0)), k = (d.getFullYear() - h.getFullYear()) * 12 + d.getMonth() - h.getMonth();
    return Math.min(0, d.getDate() > 1 ? k + 1 : k);
  }
  function navMes() {
    return '<div class="as-mes-nav"><button class="btn-ico" data-accion="as-mes" data-valor="-1" aria-label="Mes anterior"' + (vistaA.mes <= mesMinimo() ? ' disabled' : '') + '>' + C.ic('chevron-left') + '</button>' +
      '<b>' + e(mesDeVista().nombre) + '</b><button class="btn-ico" data-accion="as-mes" data-valor="1" aria-label="Mes siguiente"' + (vistaA.mes >= 0 ? ' disabled' : '') + '>' + C.ic('chevron-right') + '</button></div>';
  }
  function chipsSede(accion, actual, conTodas) {
    var s = misSedes();
    if (s.length < 2) return '';
    return '<div class="chips" role="group" aria-label="Sede">' + (conTodas ? chip(accion, 'todas', 'Todas las sedes', actual === 'todas') : '') +
      s.map(function (id) { return chip(accion, id, C.sede(id).nombre, actual === id); }).join('') + '</div>';
  }
  function horasTxt(min) { return String(Math.round(min / 6) / 10).replace('.', ',') + ' h'; }
  function hayRuta(h) { return !!C.rutas[h] || C.patrones.some(function (p) { return p[0].test(h); }); }
  function genteVista() { var g = miGente(); return vistaA.sede === 'todas' ? g : g.filter(function (t) { return t.sede === vistaA.sede; }); }
  function reglasHTML() {
    return '<p class="suave chico">Es tardanza llegar más de ' + D.asistencia.toleranciaMin + ' min después de su hora. Cuenta como hora de más quedarse ' + D.asistencia.extraDesdeMin +
      ' min o más después de su salida. ' + PROP + '</p>';
  }
  // Lo que no fue trabajo en el mes: «Además: 5 días de vacaciones y 1 día de permiso sin pago.»
  function ademas(r) {
    var p = D.tiposAusencia.filter(function (x) { return r[x.suma]; }).map(function (x) { return C.cuenta(r[x.suma], 'día', 'días') + ' de ' + minus(x.nombre); });
    return p.length ? '<p class="medio chico">Además: ' + e(listaY(p)) + '.</p>' : '';
  }
  function cifrasMes(r) {
    return '<section class="cifras" aria-label="Resumen del mes">' + cifra('Días trabajados', r.dias) + cifra('Tardanzas', r.tardanzas, r.tardanzas ? dur(r.minutosTarde) + ' en total' : '') +
      cifra('Faltas', r.faltas) + cifra('Horas de más', horasTxt(r.minutosExtra)) + '</section>' + ademas(r);
  }
  // Las marcas de un mes, día por día, del más reciente al más antiguo: es el registro de asistencia
  function tablaDias(t, anio, mes) {
    var dias = diasDelMes(anio, mes).filter(function (n) { return n <= 0; }).map(function (n) { return dia(t, n); }).filter(function (d) { return d.estado !== 'nada'; }).reverse();
    if (!dias.length) return '<div class="tarjeta-plana">' + C.vacio({ icono: 'calendar', titulo: 'Sin marcas en este mes', texto: e(t.corto) + ' todavía no trabajaba aquí.' }) + '</div>';
    function refr(d) { return d.m.sale ? horaHTML(d, 'sale') + ' a ' + (d.m.vuelve ? horaHTML(d, 'vuelve') : C.falta) : C.falta; }
    function turnoTxt(d) { return d.turno ? (d.turno.descanso ? e(d.turno.nombre) : e(d.turno.nombre) + ', ' + d.turno.de + ' a ' + d.turno.a) : C.falta; }
    function estado(d) {
      return C.estadoHTML(estadoDia(d)) + (d.horas ? '<br><span class="suave chico">' + e(tipoAus(d.horas.tipo).nombre) + ' de ' + d.horas.de + ' a ' + d.horas.a + '</span>' : '');
    }
    return '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Día</th><th>Turno</th><th>Entrada</th><th>Refrigerio</th><th>Salida</th>' +
      '<th class="der">Trabajó</th><th class="der">De más</th><th>Estado</th></tr></thead><tbody>' + dias.map(function (d) {
        var tr = trabajo(d);
        return '<tr><td><span class="doble"><b class="num">' + e(mayus(diaTxt(d.n))) + '</b>' + (d.feriado ? '<span>Feriado: ' + e(d.feriado) + '</span>' : '') + '</span></td><td>' + turnoTxt(d) + '</td>' +
          '<td class="num">' + horaHTML(d, 'entrada') + '</td><td class="num">' + refr(d) + '</td><td class="num">' + horaHTML(d, 'salida') + '</td>' +
          '<td class="num der">' + (tr && (d.m.salida || d.n === 0) ? dur(d.min) : C.falta) + '</td><td class="num der">' + (d.extra ? dur(d.extra) : C.falta) + '</td><td>' + estado(d) + '</td></tr>';
      }).join('') + '</tbody></table></div><div class="filas">' + dias.map(function (d) {
        var tr = trabajo(d);
        return '<div class="fila-movil"><span class="fila-movil__titulo">' + e(mayus(diaTxt(d.n))) + '</span><span class="fila-movil__monto num">' + (tr && (d.m.salida || d.n === 0) ? dur(d.min) : '') + '</span>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoDia(d)) + '</span>' +
          (tr ? '<span class="fila-movil__meta suave chico num">Entrada ' + horaHTML(d, 'entrada') + (d.m.sale ? ', refrigerio ' + refr(d) : '') + ', salida ' + horaHTML(d, 'salida') + (d.extra ? ', ' + dur(d.extra) + ' de más' : '') + '</span>'
            : d.turno && !d.turno.descanso ? '<span class="fila-movil__meta suave chico">Turno: ' + turnoTxt(d) + '</span>' : '') + '</div>';
      }).join('') + '</div></div>';
  }
  // Mi día: la hora, el botón grande y los pasos
  function miDia(t) {
    var d = dia(t, 0), ps = pasos(t), tu = d.turno && !d.turno.descanso ? d.turno : null, sede = C.sede(C.E.sesion.sede);
    var que = d.aus ? (tipoAus(d.aus.tipo).saldo ? 'Hoy está de vacaciones.' : 'Hoy tiene ' + minus(tipoAus(d.aus.tipo).nombre) + '.')
      : tu ? 'Su turno de hoy: ' + minus(textoTurno(tu)) + ', en ' + C.sede(t.sede).nombre + '.' : d.turno ? 'Hoy descansa.' : 'Hoy no tiene turno.';
    var toca = tu ? { entrada: tu.de, sale: tu.refrigerioDe, vuelve: tu.refrigerioDe ? hhmm(minDe(tu.refrigerioDe) + tu.refrigerio) : '', salida: tu.a } : {};
    var lista = D.tiposMarca.filter(function (k) { return k.id === 'entrada' || k.id === 'salida' || d.m[k.id] || (tu && tu.refrigerio); });
    var conEstado = trabajo(d) || d.estado === 'no-llega' || d.estado === 'falta';
    return '<section class="tarjeta as-yo" aria-label="Mi día">' +
      '<div class="as-yo__hora"><span class="rotulo">' + e(C.fechaLarga(C.dia(0))) + '</span><b>' + C.hora(ahora()) + '</b><span class="medio">' + e(que) + '</span>' + (conEstado ? C.estadoHTML(estadoDia(d)) : '') + '</div>' +
      '<div class="as-yo__marcar">' + (ps.length
        ? '<button class="btn btn-principal as-marcar" data-accion="as-marcar" data-k="' + ps[0] + '">' + C.ic(tipoMarca(ps[0]).icono) + e(tipoMarca(ps[0]).boton) + '</button>' +
          (ps[1] ? '<button class="enlace" data-accion="as-marcar" data-k="' + ps[1] + '">O ' + e(minus(tipoMarca(ps[1]).boton)) + '</button>' : '') +
          '<span class="suave chico">' + (C.conPin('asistencia') ? 'Se le pide su PIN. ' : '') + 'Queda con la hora y con la sede donde marca: ' + e(sede.nombre) + '.</span>'
        : '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span><b>Listo por hoy.</b> Trabajó ' + dur(d.min) + '.</span></p>') + '</div>' +
      '<ol class="as-pasos" aria-label="Sus marcas de hoy">' + lista.map(function (k) {
        var m = d.m[k.id];
        return '<li class="as-paso' + (m ? ' hecho' : '') + '"><span class="rotulo">' + C.ic(m ? 'circle-check' : k.icono, 'ic-16') + e(k.nombre) + '</span><b>' + (m ? horaHTML(d, k.id) : C.falta) + '</b>' +
          (m ? (k.id === 'entrada' && d.tarde ? '<span class="estado aviso">' + C.ic('clock') + '<span>' + dur(d.tarde) + ' tarde</span></span>'
              : k.id === 'salida' && d.extra ? '<span class="chico">' + dur(d.extra) + ' de más</span>' : '<span class="chico">Marcada</span>')
            : '<span class="chico">' + (toca[k.id] ? 'Le toca a las ' + toca[k.id] : 'Sin marcar') + '</span>') + '</li>';
      }).join('') + '</ol></section>';
  }
  function miMes(t) {
    var m = mesDeVista(), r = C.resumenAsistencia(t.id, m.anio, m.mes);
    return '<div class="as-controles"><h2>Mi mes</h2>' + navMes() + '</div>' + cifrasMes(r) + reglasHTML() + '<h2>Mis marcas</h2>' + tablaDias(t, m.anio, m.mes);
  }
  // Quien revisa la asistencia y además marca la suya: su día en un renglón, encima de las pestañas
  function miBarra(t) {
    var d = dia(t, 0), ps = pasos(t), tm = ps.length ? tipoMarca(ps[0]) : null;
    return '<section class="tarjeta-plana as-barra" aria-label="Mi asistencia de hoy"><span class="avatar">' + e(t.iniciales) + '</span>' +
      '<span class="as-fila__texto"><b>Su día, ' + e(t.corto) + '</b><span class="suave chico">' + e(estadoDia(d).t) + '</span></span>' +
      (tm ? '<button class="btn btn-principal" data-accion="as-marcar" data-k="' + ps[0] + '">' + C.ic(tm.icono) + e(tm.boton) + '</button>'
        : '<span class="estado ok">' + C.ic('circle-check') + '<span>Listo por hoy</span></span>') + '</section>';
  }
  function tabHoy() {
    var gente = genteVista();
    if (!gente.length) {
      return '<div class="tarjeta-plana">' + C.vacio({ icono: 'users', titulo: 'Todavía no hay personal aquí', texto: 'Registre a quienes trabajan con usted y aquí verá quién llegó.',
        boton: '<a class="btn btn-2" href="#personal">' + C.ic('users') + 'Ir a su personal</a>' }) + '</div>';
    }
    var dias = gente.map(function (t) { return dia(t, 0); }), orden = ['no-llega', 'falta', 'espera'];
    function son(l) { return dias.filter(function (d) { return l.indexOf(d.estado) >= 0; }); }
    var llegaron = son(['asistio', 'tarde']), tarde = son(['tarde']), fuera = son(['vacaciones', 'permiso']), ya = son(['no-llega', 'falta']);
    var faltan = son(orden).sort(function (a, b) { return orden.indexOf(a.estado) - orden.indexOf(b.estado); });
    function fila(d) {
      var t = d.t;
      return '<div class="as-fila">' + quienHTML(t, cargoSede(t) + (d.turno && !d.turno.descanso ? '. ' + e(textoTurno(d.turno)) : '')) + '<span class="as-fila__fin">' + C.estadoHTML(estadoDia(d)) +
        '<button class="btn-ico" data-accion="as-menu-hoy" data-t="' + t.id + '" aria-haspopup="menu" aria-label="Más opciones de ' + e(t.nombre) + '">' + C.ic('ellipsis') + '</button></span></div>';
    }
    function grupo(titulo, l) {
      return l.length ? '<section class="as-grupo"><h2 class="rotulo">' + titulo + ' (' + l.length + ')</h2><div class="tarjeta-plana lista-simple">' + l.map(fila).join('') + '</div></section>' : '';
    }
    return chipsSede('as-sede', vistaA.sede, true) +
      '<section class="cifras" aria-label="Hoy">' + cifra('Llegaron', llegaron.length + ' de ' + (llegaron.length + faltan.length)) + cifra('Llegaron tarde', tarde.length) +
        cifra('Faltan por llegar', faltan.length, ya.length ? C.cuenta(ya.length, 'ya debía estar', 'ya debían estar') : '') + cifra('De vacaciones o con permiso', fuera.length) + '</section>' +
      sinSalidaDe(gente).map(function (d) {
        return '<div class="aviso aviso-fila">' + C.ic('alert', 'ic-16') + '<span><b>' + e(d.t.corto) + ' no marcó su salida ' + e(cuandoDia(d.n)) + '.</b> Entró a las ' + C.hora(d.m.entrada.hora) +
          (d.turno && !d.turno.descanso ? ' y su turno terminaba a las ' + d.turno.a : '') + '. Sin la salida, ese día no suma horas.</span>' +
          (yoCorrijo(d.t) ? '<button class="btn btn-2" data-accion="as-corregir" data-t="' + d.t.id + '" data-n="' + d.n + '" data-k="salida">' + C.ic('pencil') + 'Corregir</button>' : '') + '</div>';
      }).join('') +
      grupo('Faltan por llegar', faltan) + grupo('Llegaron tarde', tarde) + grupo('Llegaron a su hora', son(['asistio'])) + grupo('De vacaciones o con permiso', fuera) + grupo('Descansan hoy', son(['descanso', 'libre']));
  }
  // Una celda del mes: su letra o su visto. «cal»: en el calendario del celular lleva además el número del día
  function celda(d, cal) {
    var est = d.estado, cls = 'as-c', txt = '', num = cal ? '<small>' + numDia(d.n) + '</small>' : '';
    if (est === 'nada') return '<span class="as-c">' + num + '</span>';
    if (est === 'asistio') { cls += ' as-c-asistio' + (d.sinSalida ? ' as-c-ojo' : ''); txt = C.ic('check'); }
    else if (est === 'tarde') { cls += ' as-c-tarde'; txt = 'T'; }
    else if (est === 'falta') { cls += ' as-c-falta'; txt = 'F'; }
    else if (est === 'descanso') { cls += ' as-c-descanso'; txt = 'D'; }
    else if (est === 'vacaciones' || est === 'permiso') { cls += ' as-c-' + est; txt = e(tipoAus(d.aus.tipo).corto); }
    else if (est !== 'libre') cls += ' as-c-nada';
    if (d.n === 0) cls += ' as-c-hoy';
    var dice = mayus(diaTxt(d.n)) + ': ' + estadoDia(d).t;
    return '<button class="' + cls + '" data-accion="as-dia" data-t="' + d.t.id + '" data-n="' + d.n + '" aria-haspopup="dialog" aria-label="' + e(d.t.nombre + ', ' + dice) + '" title="' + e(dice) + '">' + txt + num + '</button>';
  }
  function leyendaMes() {
    function it(cls, txt, nombre) { return '<span><span class="as-c ' + cls + '">' + txt + '</span>' + nombre + '</span>'; }
    return '<div class="as-leyenda" aria-label="Qué significa cada celda">' + it('as-c-asistio', C.ic('check'), 'Asistió') + it('as-c-tarde', 'T', 'Tarde') + it('as-c-falta', 'F', 'Falta') + it('as-c-descanso', 'D', 'Descanso') +
      it('as-c-vacaciones', 'V', 'Vacaciones') + it('as-c-permiso', 'P', 'Permiso') + it('as-c-permiso', 'M', 'Descanso médico') + it('as-c-asistio as-c-ojo', C.ic('check'), 'No marcó su salida') + '</div>';
  }
  function tabMes() {
    var m = mesDeVista(), dias = diasDelMes(m.anio, m.mes), tot = { dias: 0, tardanzas: 0, faltas: 0, minutosExtra: 0 };
    // Quien todavía no trabajaba aquí ese mes no sale en la lista
    var gente = genteVista().filter(function (t) { return C.diasHasta(t.ingreso) <= dias[dias.length - 1]; });
    var filas = gente.map(function (t) {
      var r = C.resumenAsistencia(t.id, m.anio, m.mes);
      Object.keys(tot).forEach(function (k) { tot[k] += r[k]; });
      return { t: t, r: r, d: dias.map(function (n) { return dia(t, n); }) };
    });
    var controles = '<div class="as-controles">' + navMes() + chipsSede('as-sede', vistaA.sede, true) + '</div>';
    if (!gente.length) return controles + '<div class="tarjeta-plana">' + C.vacio({ icono: 'users', titulo: 'Todavía no hay personal aquí', texto: 'Cuando registre a su personal, aquí verá su mes día por día.' }) + '</div>';
    // Con varias sedes a la vista, bajo el nombre va la sede; con una sola, el puesto
    var variasSedes = vistaA.sede === 'todas' && misSedes().length > 1;
    function clsDia(n) { var w = new Date(C.dia(n)).getDay(); return (w === 0 || w === 6 ? ' as-finde' : '') + (n === 0 ? ' as-hoy' : '') + (feriado(n) ? ' as-fer' : ''); }
    var ancho = '<div class="tabla-caja as-mes-ancho"><div class="tabla-scroll"><table class="as-mes"><thead><tr><th class="as-mes__quien" scope="col">Trabajador</th>' +
      dias.map(function (n) { return '<th scope="col" class="' + clsDia(n).trim() + '"' + (feriado(n) ? ' title="Feriado: ' + e(feriado(n)) + '"' : '') + '><span>' + sem(n).charAt(0).toUpperCase() + '</span>' + numDia(n) + '</th>'; }).join('') +
      '<th class="as-tot" scope="col">Días</th><th class="as-tot" scope="col">Tarde</th><th class="as-tot" scope="col">Faltas</th><th class="as-tot" scope="col">De más</th></tr></thead><tbody>' +
      filas.map(function (f) {
        return '<tr><th class="as-mes__quien" scope="row"><b>' + e(f.t.nombre) + '</b><span class="suave">' + e(variasSedes ? C.sede(f.t.sede).nombre : C.cargoDe(f.t)) + '</span></th>' +
          f.d.map(function (d) { return '<td class="' + clsDia(d.n).trim() + '">' + celda(d) + '</td>'; }).join('') +
          '<td class="as-tot">' + f.r.dias + '</td><td class="as-tot">' + f.r.tardanzas + '</td><td class="as-tot">' + f.r.faltas + '</td><td class="as-tot">' + horasTxt(f.r.minutosExtra) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><th class="as-mes__quien" scope="row">Total</th><td colspan="' + dias.length + '"></td><td class="as-tot">' + tot.dias + '</td><td class="as-tot">' + tot.tardanzas +
      '</td><td class="as-tot">' + tot.faltas + '</td><td class="as-tot">' + horasTxt(tot.minutosExtra) + '</td></tr></tfoot></table></div></div>';
    var hueco = (new Date(C.dia(dias[0])).getDay() + 6) % 7, cab = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (x) { return '<span class="as-cal__d" aria-hidden="true">' + x + '</span>'; }).join('');
    var cel = '<div class="as-mes-cel">' + filas.map(function (f) {
      return '<section class="tarjeta as-mes-tarjeta" aria-label="' + e(f.t.nombre) + '"><div class="persona-celda"><span class="avatar">' + e(f.t.iniciales) + '</span><span class="prod__texto"><b>' + e(f.t.nombre) + '</b><span>' + cargoSede(f.t) + '</span></span></div>' +
        '<div class="as-cal">' + cab + new Array(hueco + 1).join('<span></span>') + f.d.map(function (d) { return celda(d, true); }).join('') + '</div>' +
        '<p class="medio chico">' + C.cuenta(f.r.dias, 'día trabajado', 'días trabajados') + ', ' + C.cuenta(f.r.tardanzas, 'tardanza', 'tardanzas') + ', ' + C.cuenta(f.r.faltas, 'falta', 'faltas') + ', ' + horasTxt(f.r.minutosExtra) + ' de más.</p></section>';
    }).join('') + '</div>';
    return controles + leyendaMes() + ancho + cel + reglasHTML();
  }
  function correcciones(gente) {
    var ids = gente.map(function (t) { return t.id; });
    return S().marcas.filter(function (m) { return m.como === 'correccion' && ids.indexOf(m.t) >= 0; }).sort(function (a, b) { return b.hecha - a.hecha; });
  }
  function tabCorrecciones() {
    var l = correcciones(genteVista());
    return chipsSede('as-sede', vistaA.sede, true) +
      '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Corregir no borra la marca: la deja tachada y pone la nueva al lado, con quién la cambió, cuándo y por qué. Nadie corrige sus propias marcas. ' + PROP + '</span></p>' +
      (l.length ? '<div class="tarjeta-plana lista-simple">' + l.map(function (m) {
        var t = C.trabajador(m.t), antes = m.corrige ? S().marcas.find(function (x) { return x.id === m.corrige; }) : null;
        return '<article class="as-corr"><div class="as-fila">' + quienHTML(t, e(tipoMarca(m.k).nombre) + ' del ' + e(diaTxt(m.d))) +
          '<span class="as-fila__fin as-cambio">' + (antes ? '<s class="as-antes" aria-label="Antes decía ' + C.hora(antes.hora) + '">' + C.hora(antes.hora) + '</s>' : '<span class="suave chico">No había marcado</span>') +
          C.ic('arrow-right', 'ic-16') + '<b>' + C.hora(m.hora) + '</b></span></div>' +
          '<p class="medio chico">«' + e(m.motivo) + '»</p><p class="suave chico">La corrigió ' + e(C.persona(m.por).nombre) + ' ' + e(cuandoDia(C.diasHasta(m.hecha))) + ' a las ' + C.hora(m.hecha) + '.</p></article>';
      }).join('') + '</div>' : '<div class="tarjeta-plana">' + C.vacio({ icono: 'pencil', titulo: 'Nadie ha corregido una marca', texto: 'Si alguien olvida marcar, corrija su hora aquí. Queda escrito quién lo hizo y por qué.' }) + '</div>');
  }
  function tabRegistro() {
    var gente = genteVista(), m = mesDeVista(), a = S();
    var controles = '<div class="as-controles">' + navMes() + chipsSede('as-sede', vistaA.sede, true) + '</div>';
    if (!gente.length) return controles + '<div class="tarjeta-plana">' + C.vacio({ icono: 'file-text', titulo: 'Todavía no hay personal aquí', texto: 'El registro se arma solo con las marcas de su personal.' }) + '</div>';
    var t = gente.find(function (x) { return x.id === vistaA.quien; }) || gente[0], r = C.resumenAsistencia(t.id, m.anio, m.mes);
    vistaA.quien = t.id;
    return '<p class="aviso info">' + C.ic('shield-check', 'ic-16') + '<span>Este es el registro de asistencia que pide la norma: la entrada y la salida de cada persona, día por día. Se guarda ' +
        C.cuenta(L.plazos.asistenciaAnios, 'año', 'años') + ' y nadie lo puede borrar. Si SUNAFIL lo pide, descargue el mes.</span></p>' + controles +
      '<div class="chips chips-desliza" role="group" aria-label="Trabajador">' + gente.map(function (x) { return chip('as-quien', x.id, x.nombre, x.id === t.id); }).join('') + '</div>' +
      '<div class="persona-celda"><span class="avatar avatar-48">' + e(t.iniciales) + '</span><span class="prod__texto"><b>' + e(t.nombre) + '</b><span>' + cargoSede(t) + '. Documento ' + e(t.doc) + '. Entró el ' + C.fecha(t.ingreso) + '.</span></span></div>' +
      cifrasMes(r) + tablaDias(t, m.anio, m.mes) +
      (a.descargas.length ? '<section class="tarjeta bloque"><h2>Lo que se descargó</h2><ul class="hechos">' + a.descargas.slice().reverse().slice(0, 5).map(function (x) {
        return '<li><span class="num suave chico">' + C.diaHora(x.fecha) + '</span><span>' + e(C.persona(x.quien).nombre) + ' descargó ' + e(minus(x.mes)) + ', ' + e(x.sede) + ': ' + C.cuenta(x.n, 'trabajador', 'trabajadores') + '.</span></li>';
      }).join('') + '</ul></section>' : '');
  }
  C.ruta('asistencia', function () {
    var yo = C.miTrabajador(), jefe = C.yoPuedo('asistencia');
    S();
    if (!yo && !jefe) {
      return sinNada('Asistencia', 'asistencia', 'clock', 'Aquí no hay nada para usted',
        'Esta pantalla es de quien trabaja en la tienda y marca su asistencia, y de quien la revisa. Su rol no trae ' + e(elPermiso('asistencia')) + '.');
    }
    var tabs = (jefe ? [['hoy', 'Hoy'], ['mes', 'Mes'], ['correcciones', 'Correcciones'], ['registro', 'Registro']] : []).concat(yo ? [['mia', 'Mi asistencia']] : []);
    if (!tabs.some(function (x) { return x[0] === vistaA.pestana; })) vistaA.pestana = tabs[0][0];
    if (misSedes().indexOf(vistaA.sede) < 0) vistaA.sede = 'todas';
    vistaA.mes = Math.max(mesMinimo(), Math.min(0, vistaA.mes));
    var p = vistaA.pestana, titulo = jefe ? 'Asistencia' : 'Mi asistencia';
    var acciones = '<button class="btn btn-2" data-accion="as-kiosco">' + C.ic('fingerprint') + 'Marcar en la tienda</button>' +
      (p === 'correcciones' ? '<button class="btn btn-principal" data-accion="as-corregir">' + C.ic('pencil') + 'Corregir una marca</button>' : '') +
      (p === 'registro' ? '<button class="btn btn-principal" data-accion="as-descargar">' + C.ic('download') + 'Descargar el mes</button>' : '');
    var cuerpo = p === 'hoy' ? tabHoy() : p === 'mes' ? tabMes() : p === 'correcciones' ? tabCorrecciones() : p === 'registro' ? tabRegistro() : miDia(yo) + miMes(yo);
    C.pantalla({ titulo: titulo, activo: 'asistencia', html: '<div class="pagina">' +
      C.encabezado({ titulo: titulo, bajada: jefe ? 'Quién llegó, quién falta y qué hay que corregir. Cada quien marca en persona' + (C.conPin('asistencia') ? ', con su PIN.' : '.') : 'Marque su entrada y su salida, y vea cómo va su mes.', acciones: acciones }) +
      (jefe && yo && p !== 'mia' ? miBarra(yo) : '') + (tabs.length > 1 ? C.pestanas('as', tabs, p) : '') +
      '<div class="bloque"' + (tabs.length > 1 ? ' role="tabpanel"' : '') + '>' + cuerpo + '</div>' + relojHTML() + '</div>' });
  });

  /* Corregir una marca: se elige de quién, qué día y cuál; se escribe la hora nueva y el motivo, que es
     obligatorio. La marca anterior no se toca: la corrección es una marca nueva que apunta a ella. */
  function abrirCorregir(o) {
    var gente = miGente().filter(yoCorrijo);
    if (!gente.length) { C.aviso('No hay marcas que usted pueda corregir: las suyas las corrige otra persona.', { icono: 'info' }); return; }
    var t0 = gente.find(function (t) { return t.id === o.t; }) || gente[0], n0 = o.n != null ? o.n : 0, k0 = o.k || 'entrada';
    C.panel({ titulo: 'Corregir una marca',
      html: '<div class="campo"><label for="as-c-quien">De quién</label><select class="control" id="as-c-quien" data-cambio="as-corr-cambia">' + gente.map(function (t) { return opt(t.id, t.nombre, t0.id); }).join('') + '</select></div>' +
        '<div class="fila-campos"><div class="campo"><label for="as-c-dia">Qué día</label><input class="control" type="date" id="as-c-dia" data-cambio="as-corr-cambia" value="' + iso(C.dia(n0)) + '" min="' + iso(C.dia(S().desde)) + '" max="' + iso(C.dia(0)) + '"></div>' +
        '<div class="campo"><label for="as-c-marca">Qué marca</label><select class="control" id="as-c-marca" data-cambio="as-corr-cambia">' + D.tiposMarca.map(function (k) { return opt(k.id, k.nombre, k0); }).join('') + '</select></div></div>' +
        '<div id="as-c-hoy"></div>' +
        '<div class="campo"><label for="as-c-hora">La hora correcta</label><input class="control control-auto num" type="time" id="as-c-hora" data-foco></div>' +
        '<div class="campo"><label for="as-c-motivo">Por qué se corrige</label><div class="chips">' + D.motivosCorreccion.map(function (x) { return '<button type="button" class="chip" data-accion="as-corr-motivo" data-valor="' + e(x) + '">' + e(x) + '</button>'; }).join('') + '</div>' +
          '<textarea class="control" id="as-c-motivo" rows="3" maxlength="240" placeholder="Por ejemplo: llegó a su hora y se olvidó de marcar"></textarea><span class="campo__nota">Es obligatorio y queda en el registro, con su nombre.</span></div>' +
        '<div id="as-c-error" aria-live="polite"></div>',
      pie: '<button class="btn btn-principal" data-accion="as-corr-guardar">Guardar la corrección</button><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button>',
      alMontar: pintarCorregir });
  }
  function leeCorregir() {
    var q = document.getElementById('as-c-quien'), d = document.getElementById('as-c-dia');
    if (!q || !d) return null;
    var t = C.trabajador(q.value), n = d.value ? C.diasHasta(deIso(d.value)) : null;
    return { t: t, n: n, k: document.getElementById('as-c-marca').value, hora: document.getElementById('as-c-hora').value, motivo: document.getElementById('as-c-motivo').value.trim() };
  }
  // Lo que dice hoy el registro de ese día: para corregir sabiendo qué hay
  function pintarCorregir() {
    var x = leeCorregir(), el = document.getElementById('as-c-hoy');
    if (!x || !el) return;
    if (x.n == null || x.n > 0 || x.n < S().desde) { el.innerHTML = '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Elija un día entre el ' + C.fecha(C.dia(S().desde)) + ' y hoy.</span></p>'; return; }
    var d = dia(x.t, x.n), m = d.m[x.k];
    el.innerHTML = '<div class="tarjeta-plana as-corr"><span class="rotulo">Lo que dice el registro ' + e(cuandoDia(x.n).replace(/^el /, 'del ').replace(/^(hoy|ayer|mañana)$/, 'de $1')) + '</span>' +
      '<dl class="resumen-filas">' + D.tiposMarca.map(function (k) { return '<dt>' + (k.id === x.k ? '<b>' + e(k.nombre) + '</b>' : e(k.nombre)) + '</dt><dd class="num">' + (d.m[k.id] ? horaHTML(d, k.id) : 'Sin marcar') + '</dd>'; }).join('') + '</dl>' +
      '<span class="suave chico">' + (d.turno ? 'Turno: ' + e(textoTurno(d.turno)) + '.' : 'Ese día no tenía turno.') + (m ? '' : ' ' + e(tipoMarca(x.k).nombre) + ': no la marcó.') + '</span></div>';
  }
  function guardarCorregir() {
    var x = leeCorregir(), err = document.getElementById('as-c-error');
    if (!x) return;
    if (!yoCorrijo(x.t)) return error(err, 'Las marcas de ' + x.t.corto + ' las corrige otra persona.');
    if (x.n == null || x.n > 0 || x.n < S().desde) return error(err, 'Elija un día entre el ' + C.fecha(C.dia(S().desde)) + ' y hoy.');
    if (x.n < C.diasHasta(x.t.ingreso)) return error(err, x.t.corto + ' todavía no trabajaba aquí ese día.');
    if (!x.hora) return error(err, 'Escriba la hora correcta.');
    if (x.motivo.length < 4) return error(err, 'Escriba por qué se corrige: queda en el registro.');
    var hora = C.dia(x.n, x.hora), f = foto();
    if (hora > ahora()) return error(err, 'Esa hora todavía no llega.');
    if (x.n === 0) materializar(x.t);
    var ef = efectivas(x.t, x.n), ids = D.tiposMarca.map(function (k) { return k.id; }), i = ids.indexOf(x.k), mal = null;
    if (ef[x.k] && ef[x.k].hora === hora) { restaurar(f); return error(err, 'Esa es la hora que ya tiene.'); }
    ids.forEach(function (id, j) {
      if (!ef[id] || j === i || mal) return;
      if (j < i && ef[id].hora >= hora) mal = minus(tipoMarca(x.k).nombre) + ' no puede ser antes de la ' + minus(tipoMarca(id).nombre) + ', que fue a las ' + C.hora(ef[id].hora) + '.';
      if (j > i && ef[id].hora <= hora) mal = minus(tipoMarca(x.k).nombre) + ' no puede ser después de la ' + minus(tipoMarca(id).nombre) + ', que fue a las ' + C.hora(ef[id].hora) + '.';
    });
    if (mal) { restaurar(f); return error(err, 'La ' + mal); }
    S().marcas.push(nueva(x.t, x.n, x.k, hora, { sede: x.t.sede, como: 'correccion', corrige: ef[x.k] ? ef[x.k].id : null, por: yoId(), motivo: x.motivo, hecha: ahora() }));
    vistaA.pestana = 'correcciones';
    hecho('Corrigió la ' + minus(tipoMarca(x.k).nombre) + ' de ' + x.t.corto + ' del ' + diaTxt(x.n) + ': ' + C.hora(hora) + '.', f, 'pencil');
  }
  Object.assign(C.acciones, {
    'pestana-as': function (v) { vistaA.pestana = v; repintar(false); },
    'as-marcar': function (el) { var t = C.miTrabajador(); if (t) marcar(t, el.dataset.k); },
    'as-kiosco': function () { abrirKiosco(); },
    'as-kiosco-elegir': function (el) {
      var t = C.trabajador(el.dataset.t), ps = t ? pasos(t) : [];
      if (!ps.length) return;
      if (ps.length > 1) { kiosco = t.id; pintarKiosco(); } else marcar(t, ps[0], despuesKiosco);
    },
    'as-kiosco-marca': function (el) { var t = kiosco && C.trabajador(kiosco); if (t) marcar(t, el.dataset.k, despuesKiosco); },
    'as-kiosco-volver': function () { kiosco = null; pintarKiosco(); },
    // Solo en la maqueta: al cambiar la hora, el día vuelve a empezar y lo que se marcó hoy a mano se retira
    'as-reloj': function (el) {
      var a = S();
      a.marcas = a.marcas.filter(function (m) { return m.d !== 0; });
      a.manual = {}; a.reloj = el.dataset.valor || null;
      C.guardar(); pintarKiosco(); repintar(false);
    },
    'as-sede': function (el) { vistaA.sede = el.dataset.valor; repintar(false); },
    'as-mes': function (el) { vistaA.mes += +el.dataset.valor; repintar(false); },
    'as-quien': function (el) { vistaA.quien = el.dataset.valor; repintar(false); },
    'as-dia': function (el) {
      var t = C.trabajador(el.dataset.t), n = +el.dataset.n, d = dia(t, n);
      var filas = D.tiposMarca.filter(function (k) { return d.m[k.id]; }).map(function (k) { return '<dt>' + e(k.nombre) + '</dt><dd class="num">' + horaHTML(d, k.id) + '</dd>'; }).join('') +
        (trabajo(d) && (d.m.salida || n === 0) ? '<dt>Trabajó</dt><dd class="num">' + dur(d.min) + '</dd>' : '') + (d.extra ? '<dt>De más</dt><dd class="num">' + dur(d.extra) + '</dd>' : '');
      C.burbuja(el, '<div><b>' + e(t.nombre) + '</b><br><span class="suave chico">' + e(mayus(diaTxt(n))) + (d.feriado ? '. Feriado: ' + e(d.feriado) : '') + '</span></div>' + C.estadoHTML(estadoDia(d)) +
        (d.turno ? '<span class="medio chico">Turno: ' + e(textoTurno(d.turno)) + '</span>' : '') +
        (d.horas ? '<span class="medio chico">' + e(tipoAus(d.horas.tipo).nombre) + ' de ' + d.horas.de + ' a ' + d.horas.a + '</span>' : '') +
        (filas ? '<dl class="resumen-filas">' + filas + '</dl>' : '') +
        (yoCorrijo(t) && n <= 0 ? '<button class="btn btn-2" data-accion="as-corregir" data-t="' + t.id + '" data-n="' + n + '">' + C.ic('pencil') + 'Corregir una marca</button>' : ''));
    },
    'as-menu-hoy': function (el) {
      var t = C.trabajador(el.dataset.t);
      C.menu(el, [
        yoCorrijo(t) ? { t: 'Corregir una marca de hoy', icono: 'pencil', accion: 'as-corregir', fn: function () { abrirCorregir({ t: t.id, n: 0 }); } } : null,
        { t: 'Ver su mes', icono: 'calendar', fn: function () { vistaA.pestana = 'registro'; vistaA.quien = t.id; repintar(true); } },
        hayRuta('trabajador-' + t.id) ? { t: 'Ver su ficha', icono: 'user', fn: function () { C.ir('trabajador-' + t.id); } } : null
      ].filter(Boolean), 'der');
    },
    'as-corregir': function (el) { var d = el.dataset; C.cerrarTodo(); abrirCorregir({ t: d.t, n: d.n != null ? +d.n : null, k: d.k }); },
    'as-corr-cambia': function () { pintarCorregir(); },
    'as-corr-motivo': function (el) { var m = document.getElementById('as-c-motivo'); if (m) { m.value = el.dataset.valor + '. '; m.focus(); } },
    'as-corr-guardar': function () { guardarCorregir(); },
    'as-descargar': function () {
      var a = S(), f = foto(), m = mesDeVista(), n = genteVista().length;
      if (!n) { C.aviso('No hay nadie en el registro de este mes.', { icono: 'info' }); return; }
      a.descargas.push({ fecha: ahora(), quien: yoId(), mes: m.nombre, sede: vistaA.sede === 'todas' ? 'todas las sedes' : 'sede ' + C.sede(vistaA.sede).nombre, n: n });
      hecho('Descargó el registro de ' + minus(m.nombre) + ': ' + C.cuenta(n, 'trabajador', 'trabajadores') + '. En la maqueta no baja ningún archivo.', f, 'download');
    }
  });

  /* ---------- Pantalla: Horarios. Propuesta: no está en las olas 0 a 4 ---------- */
  // «semana»: 0 es esta y 1 la próxima. «sede»: la sede cuya semana se ve
  var vistaH = { semana: 0, sede: null };
  function genteSede(sede) { return C.trabajadores({ sede: sede }); }
  function listaSemana(l0, tid) { var s = S().semanas[l0]; return (s && s[tid]) || null; }
  function tieneHorario(sede, l0) { return genteSede(sede).some(function (t) { var l = listaSemana(l0, t.id); return !!l && l.some(Boolean); }); }
  // Los minutos de trabajo de alguien en una semana, sin el refrigerio ni los días que estará fuera
  function minutosSemana(t, l0) { return siete(l0).reduce(function (s, n) { return s + (ausenciaDe(t.id, n) ? 0 : minutosTurno(turnoDe(t.id, n))); }, 0); }
  // Los tramos del día en que la sede atiende y no hay nadie: [[desde, hasta]], en minutos
  function huecos(sede, n) {
    var at = D.atencionSedes[sede];
    if (!at) return [];
    var fin = minDe(at.a), p = minDe(at.de), l = [];
    genteSede(sede).map(function (t) { return trabaja(t, n); }).filter(Boolean).map(function (tu) { return [minDe(tu.de), minDe(tu.a)]; })
      .sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) { if (x[0] > p) l.push([p, Math.min(x[0], fin)]); p = Math.max(p, x[1]); });
    if (p < fin) l.push([p, fin]);
    return l.filter(function (x) { return x[1] > x[0]; });
  }
  function intervalo(x) { return 'de ' + hhmm(x[0]) + ' a ' + hhmm(x[1]); }
  function listaDias(l) { return listaY(l.map(function (n) { return 'el ' + sem(n) + ' ' + numDia(n); })); }
  // Lo que el sistema ve en el horario de una semana: se calcula, nadie lo escribe
  function avisosSemana(sede, l0) {
    var l = [], max = L.jornada.horasSemana, nombre = e(C.sede(sede).nombre), at = D.atencionSedes[sede], por = {}, orden = [];
    if (!tieneHorario(sede, l0)) return l;
    genteSede(sede).forEach(function (t) {
      var min = minutosSemana(t, l0), ing = C.diasHasta(t.ingreso), dias = siete(l0).filter(function (n) { return n >= ing; });
      if (min > max * 60) l.push({ tono: 'error', icono: 'alert', texto: '<b>' + e(t.nombre) + ' tiene ' + horasTxt(min) + ' en la semana.</b> La jornada no pasa de ' + max + ' horas: lo demás se paga como horas extra.' });
      if (dias.length === 7 && dias.every(function (n) { return trabaja(t, n); })) l.push({ tono: 'error', icono: 'moon', texto: '<b>' + e(t.nombre) + ' no tiene día de descanso.</b> Le toca al menos uno en la semana.' });
      var sin = dias.filter(function (n) { return n >= 0 && !turnoDe(t.id, n) && !ausenciaDe(t.id, n); });
      if (sin.length) l.push({ tono: 'aviso', icono: 'calendar', texto: '<b>A ' + e(t.corto) + ' le falta turno</b> ' + e(listaDias(sin)) + '.' });
    });
    siete(l0).filter(function (n) { return n >= 0; }).forEach(function (n) {
      huecos(sede, n).forEach(function (x) {
        var k = at && x[0] === minDe(at.de) && x[1] === minDe(at.a) ? 'todo' : intervalo(x);
        if (!por[k]) { por[k] = []; orden.push(k); }
        por[k].push(n);
      });
    });
    orden.forEach(function (k) {
      l.push({ tono: 'aviso', icono: 'store', texto: k === 'todo' ? '<b>' + nombre + ' se queda sin nadie</b> ' + e(listaDias(por[k])) + '.' : '<b>' + nombre + ' se queda sin nadie ' + k + '</b>: ' + e(listaDias(por[k])) + '.' });
    });
    var av = S().avisados[l0 + '|' + sede];
    if (av && av.cambios) l.push({ tono: 'aviso', icono: 'whatsapp', texto: '<b>El horario cambió después de avisarlo.</b> ' + C.cuenta(av.cambios, 'turno cambió', 'turnos cambiaron') + ': avise otra vez.' });
    var fer = siete(l0).filter(function (n) { return n >= 0 && feriado(n); });
    if (fer.length) l.push({ tono: '', icono: 'calendar', texto: '<b>' + e(mayus(listaDias(fer))) + (fer.length > 1 ? ' son feriados.' : ' es feriado.') + '</b> Quien trabaja un feriado cobra más por ese día: confírmelo con su contador.' });
    return l;
  }
  function avisosHTML(l) {
    return l.length ? '<div class="as-grupo">' + l.map(function (x) {
      return '<p class="aviso' + (x.tono === 'error' ? ' error' : x.tono === 'aviso' ? '' : ' info') + '">' + C.ic(x.icono, 'ic-16') + '<span>' + x.texto + '</span></p>';
    }).join('') + '</div>' : '';
  }
  // Una celda de la semana. Quien arma el horario la toca y elige el turno; lo que ya pasó no se cambia
  function celdaTurno(t, n, puede) {
    var tu = turnoDe(t.id, n), au = ausenciaDe(t.id, n), hp = horasPermiso(t.id, n), pasado = n < 0, quien = t.corto + ', ' + diaTxt(n) + ': ';
    if (n < C.diasHasta(t.ingreso)) return '<span class="as-turno as-turno-nada" title="Todavía no trabajaba aquí"></span>';
    if (au) {
      var ta = tipoAus(au.tipo);
      return '<span class="as-turno as-turno-fuera' + (pasado ? ' as-turno-pasado' : '') + '" title="' + e(quien + ta.nombre + ', ' + rangoTxt(au.desde, au.hasta)) + '"><b>' + e(ta.nombre) + '</b><i>' + e(ta.corto) + '</i></span>';
    }
    var cambia = puede && !pasado, dice = quien + (tu ? textoTurno(tu) : 'sin turno');
    var dentro = tu ? '<b>' + e(tu.nombre) + '</b>' + (hp ? '<small>Permiso ' + hp.de + ' a ' + hp.a + '</small>' : tu.descanso ? '' : '<small>' + tu.de + ' a ' + tu.a + '</small>') + '<i>' + e(tu.corto) + '</i>'
      : '<b>Sin turno</b><i>' + (cambia ? '+' : '–') + '</i>';
    var cls = 'as-turno' + (tu ? (tu.descanso ? ' as-turno-descanso' : '') : ' as-turno-vacio') + (pasado ? ' as-turno-pasado' : '');
    return cambia ? '<button class="' + cls + '" data-accion="ho-celda" data-t="' + t.id + '" data-n="' + n + '" aria-haspopup="menu" aria-label="' + e(dice) + '. Cambiar" title="' + e(dice) + '">' + dentro + '</button>'
      : '<span class="' + cls + '" title="' + e(dice) + '">' + dentro + '</span>';
  }
  function grilla(sede, l0, puede) {
    var gente = genteSede(sede), dias = siete(l0), max = L.jornada.horasSemana * 60;
    function hoy(n) { return n === 0 ? ' class="as-hoy"' : ''; }
    return '<div class="tabla-caja"><table class="as-sem"><thead><tr><th class="as-sem__quien" scope="col">Trabajador</th>' +
      dias.map(function (n) {
        return '<th scope="col"' + hoy(n) + '>' + e(sem(n)) + '<b>' + numDia(n) + '</b>' + (feriado(n) ? '<small title="' + e(feriado(n)) + '"><span class="solo-compu">Feriado</span><span class="solo-cel">Fer.</span></small>' : '') + '</th>';
      }).join('') + '<th class="as-sem__horas" scope="col">Horas</th></tr></thead><tbody>' +
      gente.map(function (t) {
        var min = minutosSemana(t, l0);
        return '<tr><th class="as-sem__quien" scope="row"><span class="persona-celda"><span class="avatar">' + e(t.iniciales) + '</span><span><b>' + e(t.corto) + '</b><span class="suave chico">' + e(C.cargoDe(t)) + '</span></span></span></th>' +
          dias.map(function (n) { return '<td' + hoy(n) + '>' + celdaTurno(t, n, puede) + '</td>'; }).join('') +
          '<td class="as-sem__horas">' + (min > max ? '<span class="estado error">' + C.ic('alert') + '<span>' + horasTxt(min) + '</span></span>' : horasTxt(min)) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><th class="as-sem__quien" scope="row">En tienda</th>' +
      dias.map(function (n) {
        var c = gente.filter(function (t) { return trabaja(t, n); }).length, h = n >= 0 ? huecos(sede, n) : [];
        return '<td' + hoy(n) + '>' + (h.length ? '<span class="estado aviso" title="Sin nadie ' + e(h.map(intervalo).join(' y ')) + '">' + C.ic('alert') + '<span>' + c + '</span></span>' : c) + '</td>';
      }).join('') + '<td class="as-sem__horas"></td></tr></tfoot></table></div>';
  }
  // Qué es cada letra: en el celular la celda solo lleva la letra del turno
  function leyendaTurnos() {
    return '<div class="as-leyenda" aria-label="Los turnos">' + turnosDeHoy().map(function (tu) {
      return '<span><span class="as-c as-c-descanso">' + e(tu.corto) + '</span>' + e(textoTurno(tu)) + (tu.refrigerio ? ', con ' + tu.refrigerio + ' min de refrigerio' : '') + '</span>';
    }).join('') + '</div>';
  }
  // Mi horario: esta semana y la próxima, para quien no arma horarios
  function miHorario(t) {
    function tarjeta(l0, titulo) {
      var l = listaSemana(l0, t.id), hay = !!l && l.some(Boolean);
      return '<section class="tarjeta bloque"><div class="bloque__enc"><h2>' + titulo + '</h2><span class="suave chico">' + e(mayus(rangoTxt(l0, l0 + 6))) + '</span></div>' +
        (hay ? '<ul class="hechos">' + siete(l0).map(function (n) {
          var tu = turnoDe(t.id, n), au = ausenciaDe(t.id, n);
          return '<li><span class="num chico ' + (n === 0 ? 'peso' : 'suave') + '">' + e(mayus(sem(n)) + ' ' + numDia(n)) + (n === 0 ? ', hoy' : '') + '</span><span>' +
            (au ? e(tipoAus(au.tipo).nombre) : tu ? e(textoTurno(tu)) : 'Sin turno') + (feriado(n) ? ' <span class="suave chico">Feriado</span>' : '') + '</span></li>';
        }).join('') + '</ul><p class="medio chico">' + horasTxt(minutosSemana(t, l0)) + ' en la semana.</p>'
          : '<p class="medio">Todavía no le ponen horario para esta semana. Cuando esté listo, le avisan por WhatsApp.</p>') + '</section>';
    }
    return '<div class="dos-col dos-col-par">' + tarjeta(lunesDe(0), 'Mi horario de esta semana') + tarjeta(lunesDe(0) + 7, 'La próxima semana') + '</div>';
  }
  C.ruta('horarios', function () {
    var yo = C.miTrabajador(), puede = C.yoPuedo('horarios'), a = S();
    if (!yo && !puede) {
      return sinNada('Horarios', 'horarios', 'calendar', 'Aquí no hay nada para usted',
        'Esta pantalla es de quien trabaja en la tienda y de quien arma los horarios. Su rol no trae ' + e(elPermiso('horarios')) + '.');
    }
    var sedes = puede ? misSedes() : [yo.sede];
    if (sedes.indexOf(vistaH.sede) < 0) vistaH.sede = sedes.indexOf(C.E.sesion.sede) >= 0 ? C.E.sesion.sede : sedes[0];
    var sede = vistaH.sede, nombre = C.sede(sede).nombre, l0 = lunesDe(0) + 7 * vistaH.semana, gente = genteSede(sede), hay = tieneHorario(sede, l0), av = a.avisados[l0 + '|' + sede];
    var acciones = puede ? '<button class="btn btn-2" data-accion="ho-turnos">' + C.ic('sliders') + 'Turnos</button>' +
      (gente.length ? '<button class="btn btn-2" data-accion="ho-copiar">' + C.ic('copy') + 'Copiar la semana pasada</button>' : '') +
      (hay ? '<button class="btn btn-principal" data-accion="ho-avisar">' + C.ic('whatsapp') + 'Avisar el horario por WhatsApp</button>' : '') : '';
    var controles = '<div class="as-controles"><div class="segmento" role="group" aria-label="Semana">' + [[0, 'Esta semana'], [1, 'La próxima']].map(function (x) {
      return '<button type="button" aria-pressed="' + (vistaH.semana === x[0]) + '" data-accion="ho-semana" data-valor="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>' + (puede ? chipsSede('ho-sede', sede, false) : '') + '</div>';
    var cuerpo;
    if (!gente.length) {
      cuerpo = '<div class="tarjeta-plana">' + C.vacio({ icono: 'users', titulo: 'En ' + nombre + ' todavía no trabaja nadie', texto: 'Registre a su personal y aquí podrá armar su horario.',
        boton: puede ? '<a class="btn btn-2" href="#personal">' + C.ic('users') + 'Ir a su personal</a>' : '' }) + '</div>';
    } else if (!hay && !puede) {
      cuerpo = '<div class="tarjeta-plana">' + C.vacio({ icono: 'calendar', titulo: (vistaH.semana ? 'La próxima semana' : 'Esta semana') + ' todavía no tiene horario', texto: 'Cuando lo armen, lo verá aquí.' }) + '</div>';
    } else {
      var l = avisosSemana(sede, l0), sinProx = puede && vistaH.semana === 0 && !tieneHorario(sede, l0 + 7);
      cuerpo = (!hay ? '<div class="aviso aviso-fila">' + C.ic('calendar', 'ic-16') + '<span><b>' + (vistaH.semana ? 'La próxima semana' : 'Esta semana') + ' todavía no tiene horario en ' + e(nombre) +
          '.</b> Copie la semana pasada y cambie solo lo que haga falta, o toque cada día y elija su turno.</span><button class="btn btn-2" data-accion="ho-copiar">' + C.ic('copy') + 'Copiar la semana pasada</button></div>' : '') +
        (sinProx ? '<div class="aviso aviso-fila">' + C.ic('calendar', 'ic-16') + '<span><b>La próxima semana todavía no tiene horario en ' + e(nombre) + '.</b> Ármelo con tiempo para que su gente se organice.</span>' +
          '<button class="btn btn-2" data-accion="ho-ir-prox">' + C.ic('arrow-right') + 'Armar la próxima semana</button></div>' : '') +
        (hay && !l.some(function (x) { return x.tono; }) ? '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span><b>El horario está completo.</b> Nadie pasa de ' + L.jornada.horasSemana +
          ' horas, todos tienen su descanso y ' + e(nombre) + ' siempre tiene a alguien.</span></p>' : '') + avisosHTML(l) +
        '<div class="as-controles"><h2>' + e(nombre) + ', ' + e(rangoTxt(l0, l0 + 6)) + '</h2>' + (hay ? (av
          ? '<span class="estado ok">' + C.ic('whatsapp') + '<span>Avisado ' + e(cuandoDia(C.diasHasta(av.fecha))) + ' a ' + C.cuenta(av.a.length, 'persona', 'personas') + ', por ' + e(C.persona(av.quien).corto) + '</span></span>'
          : '<span class="estado neutro">' + C.ic('whatsapp') + '<span>Todavía no se avisa</span></span>') : '') + '</div>' +
        grilla(sede, l0, puede) + leyendaTurnos() +
        '<p class="suave chico">' + (puede ? 'Toque un día para cambiar su turno. ' : '') + 'La jornada no pasa de ' + L.jornada.horasSemana + ' horas a la semana y a cada quien le toca al menos un día de descanso. El refrigerio no cuenta como trabajo. ' +
          'Las vacaciones y los permisos aprobados salen solos. ' + e(L.aviso) + '</p>';
    }
    C.pantalla({ titulo: 'Horarios', activo: 'horarios', html: '<div class="pagina">' +
      C.encabezado({ titulo: 'Horarios', bajada: puede ? 'Quién trabaja cada día, en qué turno. El sistema avisa si alguien se pasa de horas o si la tienda se queda sola.' : 'Su horario y el de su sede.', acciones: acciones }) +
      (!puede && yo ? miHorario(yo) : '') + controles + cuerpo + '</div>' });
  });
  function ponerTurno(t, n, id) {
    var a = S(), l0 = lunesDe(n), antes = turnoDe(t.id, n), f = foto();
    if ((antes ? antes.id : null) === id) return;
    var s = a.semanas[l0] = a.semanas[l0] || {}, l = s[t.id] = s[t.id] || [null, null, null, null, null, null, null];
    l[n - l0] = id;
    var av = a.avisados[l0 + '|' + t.sede]; if (av) av.cambios++;
    hecho(id ? t.corto + ', ' + diaTxt(n) + ': ' + minus(textoTurno(turno(id))) + '.' : 'Quitó el turno de ' + t.corto + ' del ' + diaTxt(n) + '.', f, 'calendar');
  }
  // Copia a la semana que se ve los turnos de la anterior. En la semana en curso, solo de hoy en adelante
  function copiarSemana() {
    var a = S(), sede = vistaH.sede, l0 = lunesDe(0) + 7 * vistaH.semana, f = foto(), n = 0, usados = turnosDeHoy().map(function (x) { return x.id; });
    if (!tieneHorario(sede, l0 - 7)) { C.aviso('La semana pasada no tiene horario en ' + C.sede(sede).nombre + '.', { icono: 'info' }); return; }
    var s = a.semanas[l0] = a.semanas[l0] || {};
    genteSede(sede).forEach(function (t) {
      var de = listaSemana(l0 - 7, t.id), ing = C.diasHasta(t.ingreso);
      if (!de) return;
      var l = s[t.id] = s[t.id] || [null, null, null, null, null, null, null];
      de.forEach(function (id, i) {
        // No se copia lo que ya pasó, ni un día en que todavía no trabajaba, ni un turno que el negocio dejó de usar
        if (l0 + i < 0 || l0 + i < ing || !id || l[i] === id || usados.indexOf(id) < 0) return;
        l[i] = id; n++;
      });
    });
    if (!n) { C.guardar(); C.aviso((vistaH.semana ? 'La próxima semana' : 'Esta semana') + ' ya está igual que la pasada.', { icono: 'info' }); return; }
    var av = a.avisados[l0 + '|' + sede]; if (av) av.cambios += n;
    hecho('Copió la semana pasada en ' + C.sede(sede).nombre + ': ' + C.cuenta(n, 'turno', 'turnos') + (vistaH.semana ? '' : ', de hoy en adelante') + '.', f, 'copy');
  }
  // El mensaje que recibe cada persona con su horario
  function mensajeHorario(t, l0) {
    var dias = siete(l0).map(function (n) {
      var au = ausenciaDe(t.id, n), tu = turnoDe(t.id, n);
      return mayus(sem(n)) + ' ' + numDia(n) + ': ' + (au ? minus(tipoAus(au.tipo).nombre) : tu ? (tu.descanso ? minus(tu.nombre) : tu.de + ' a ' + tu.a + (tu.refrigerio ? ', con ' + tu.refrigerio + ' min de refrigerio' : '')) : 'sin turno') +
        (feriado(n) ? ' (feriado)' : '');
    }).join('\n');
    return C.llenarPlantilla(D.plantillaHorario, { nombre: t.corto, negocio: C.negocio().nombre, sede: C.sede(t.sede).nombre, desde: diaTxt(l0), hasta: diaTxt(l0 + 6), dias: dias, quien: C.persona(yoId()).corto });
  }
  var avisar = null;   // a quiénes se avisa el horario y de quién se ve el mensaje
  function abrirAvisar() {
    var sede = vistaH.sede, l0 = lunesDe(0) + 7 * vistaH.semana;
    var con = genteSede(sede).filter(function (t) { var l = listaSemana(l0, t.id); return !!l && l.some(Boolean) && t.celular; }).map(function (t) { return t.id; });
    avisar = { sede: sede, l0: l0, a: con, ver: con[0] || null };
    C.panel({ titulo: 'Avisar el horario por WhatsApp', html: '<div id="ho-avisar" class="bloque"></div>',
      pie: '<button class="btn btn-principal" data-accion="ho-avisar-enviar" id="ho-avisar-btn"></button><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button>',
      alMontar: pintarAvisar, alCerrar: function () { avisar = null; } });
  }
  function pintarAvisar() {
    var el = document.getElementById('ho-avisar'), b = document.getElementById('ho-avisar-btn');
    if (!el || !b || !avisar) return;
    var t = avisar.ver ? C.trabajador(avisar.ver) : null;
    el.innerHTML = '<p class="medio">Cada persona recibe en su WhatsApp su horario ' + e(rangoTxt(avisar.l0, avisar.l0 + 6)) + '. Toque un nombre para quitarlo o ponerlo.</p>' +
      '<div class="chips" role="group" aria-label="A quién se avisa">' + genteSede(avisar.sede).map(function (x) {
        return '<button type="button" class="chip" aria-pressed="' + (avisar.a.indexOf(x.id) >= 0) + '" data-accion="ho-avisar-quien" data-valor="' + x.id + '"' + (x.celular ? '' : ' disabled title="No tiene celular registrado"') + '>' + e(x.corto) + '</button>';
      }).join('') + '</div>' +
      (t ? '<div class="campo"><span class="campo__rotulo">Así lo lee ' + e(t.corto) + ', en el ' + e(t.celular) + '</span><div class="globo-msg">' + e(mensajeHorario(t, avisar.l0)) + '</div></div>'
        : '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Elija al menos a una persona.</span></p>') +
      '<p class="suave chico">En la maqueta no se envía ningún mensaje.</p>';
    b.innerHTML = C.ic('whatsapp') + 'Enviar a ' + C.cuenta(avisar.a.length, 'persona', 'personas');
    b.disabled = !avisar.a.length;
  }
  // Los turnos del negocio: se cambian aquí, no en el código
  function fichaTurno(tu, i) {
    var id = 'ho-t' + i;
    function campo(c, rotulo, tipo, valor, mas) {
      return '<div class="campo"><label for="' + id + '-' + c + '">' + rotulo + '</label><input class="control' + (tipo === 'text' ? '' : ' num') + '" type="' + tipo + '" id="' + id + '-' + c + '" data-c="' + c + '" value="' + e(valor) + '"' + (mas || '') + '></div>';
    }
    return '<fieldset class="tarjeta-plana as-turno-ed" data-id="' + e(tu.id || '') + '"' + (tu.descanso ? ' data-descanso="1"' : '') + '><legend>' + e(tu.nombre || 'Turno nuevo') + '</legend>' +
      (tu.descanso ? campo('nombre', 'Nombre', 'text', tu.nombre, ' maxlength="18"') + '<span class="suave chico">Ese día no se trabaja. Este turno se usa siempre.</span>'
        : '<div class="fila-campos">' + campo('nombre', 'Nombre', 'text', tu.nombre || '', ' maxlength="18"') + campo('de', 'Entra', 'time', tu.de || '') + campo('a', 'Sale', 'time', tu.a || '') +
          campo('refrigerio', 'Refrigerio, en minutos', 'number', tu.refrigerio || 0, ' min="0" step="5" inputmode="numeric"') + campo('refrigerioDe', 'Refrigerio desde', 'time', tu.refrigerioDe || '') + '</div>' +
          '<label class="interruptor"><input type="checkbox" data-c="usa"' + (tu.estado !== 'inactivo' ? ' checked' : '') + '><span class="pista"></span><span>Se usa al armar horarios</span></label>') + '</fieldset>';
  }
  function abrirTurnos() {
    C.panel({ titulo: 'Turnos',
      html: '<p class="medio">Los turnos con que arma sus horarios. El refrigerio no se paga y dura ' + L.jornada.refrigerioMin + ' minutos o más. ' + PROP + '</p>' +
        '<div id="ho-turnos" class="bloque">' + S().turnos.map(fichaTurno).join('') + '</div>' +
        '<button class="btn btn-2" data-accion="ho-turno-nuevo">' + C.ic('plus') + 'Agregar un turno</button><div id="ho-turnos-error" aria-live="polite"></div>',
      pie: '<button class="btn btn-principal" data-accion="ho-turnos-guardar">Guardar los turnos</button><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button>' });
  }
  function guardarTurnos() {
    var a = S(), err = document.getElementById('ho-turnos-error'), f = foto(), nuevos = [], mal = '', letras = {};
    Array.prototype.forEach.call(document.querySelectorAll('#ho-turnos .as-turno-ed'), function (fs) {
      function v(c) { var x = fs.querySelector('[data-c="' + c + '"]'); return x ? (x.type === 'checkbox' ? x.checked : x.value.trim()) : ''; }
      var viejo = a.turnos.find(function (x) { return x.id === fs.dataset.id; }) || {}, nombre = v('nombre');
      if (mal) return;
      if (!nombre) { mal = 'Póngale nombre a cada turno.'; return; }
      if (fs.dataset.descanso) { nuevos.push(Object.assign({}, viejo, { nombre: nombre })); return; }
      var de = v('de'), al = v('a'), r = Math.max(0, Math.round(+v('refrigerio') || 0)), rd = v('refrigerioDe');
      if (!de || !al || minDe(al) <= minDe(de)) { mal = nombre + ': la salida va después de la entrada.'; return; }
      if (r && r < L.jornada.refrigerioMin) { mal = nombre + ': el refrigerio dura ' + L.jornada.refrigerioMin + ' minutos o más. Si no hay refrigerio, ponga 0.'; return; }
      if (r && (!rd || minDe(rd) <= minDe(de) || minDe(rd) + r >= minDe(al))) { mal = nombre + ': el refrigerio va dentro del turno. Diga desde qué hora.'; return; }
      nuevos.push({ id: viejo.id || 't' + (++a.n), nombre: nombre, corto: viejo.corto || '', de: de, a: al, refrigerio: r, refrigerioDe: r ? rd : '', estado: v('usa') ? 'activo' : 'inactivo' });
    });
    if (mal) { restaurar(f); return error(err, mal); }
    // Cada turno lleva su letra para el celular: la primera de su nombre que esté libre
    nuevos.forEach(function (tu) { if (tu.corto) letras[tu.corto] = true; });
    nuevos.forEach(function (tu) {
      if (tu.corto) return;
      tu.corto = tu.nombre.toUpperCase().replace(/[^A-ZÑ0-9]/g, '').split('').find(function (x) { return !letras[x]; }) || '?';
      letras[tu.corto] = true;
    });
    a.turnos = nuevos;
    hecho('Guardó los turnos.', f, 'sliders');
  }
  Object.assign(C.acciones, {
    'ho-semana': function (el) { vistaH.semana = +el.dataset.valor; repintar(false); },
    'ho-sede': function (el) { vistaH.sede = el.dataset.valor; repintar(false); },
    'ho-ir-prox': function () { vistaH.semana = 1; repintar(false); },
    'ho-celda': function (el) {
      var t = C.trabajador(el.dataset.t), n = +el.dataset.n, act = turnoDe(t.id, n);
      C.menu(el, [{ titulo: t.corto + ', ' + diaTxt(n) }].concat(turnosDeHoy().map(function (tu) {
        return { t: textoTurno(tu), icono: tu.descanso ? 'moon' : 'clock', marca: !!act && act.id === tu.id, fn: function () { ponerTurno(t, n, tu.id); } };
      }), act ? ['-', { t: 'Quitar el turno', icono: 'x', fn: function () { ponerTurno(t, n, null); } }] : []));
    },
    'ho-copiar': function () { copiarSemana(); },
    'ho-avisar': function () { abrirAvisar(); },
    'ho-avisar-quien': function (el) {
      if (!avisar) return;
      var id = el.dataset.valor, i = avisar.a.indexOf(id);
      if (i >= 0) { avisar.a.splice(i, 1); if (avisar.ver === id) avisar.ver = avisar.a[0] || null; } else { avisar.a.push(id); avisar.ver = id; }
      pintarAvisar();
    },
    'ho-avisar-enviar': function () {
      if (!avisar || !avisar.a.length) return;
      var a = S(), f = foto(), n = avisar.a.length;
      a.avisados[avisar.l0 + '|' + avisar.sede] = { fecha: ahora(), quien: yoId(), a: avisar.a.slice(), cambios: 0 };
      hecho('Avisó el horario a ' + C.cuenta(n, 'persona', 'personas') + ' por WhatsApp. En la maqueta no se envía nada.', f, 'whatsapp');
    },
    'ho-turnos': function () { abrirTurnos(); },
    'ho-turno-nuevo': function () {
      var c = document.getElementById('ho-turnos');
      if (!c) return;
      c.insertAdjacentHTML('beforeend', fichaTurno({ id: '', nombre: '', de: '09:00', a: '13:00', refrigerio: 0 }, c.children.length));
      var i = c.lastElementChild.querySelector('input'); if (i) i.focus();
    },
    'ho-turnos-guardar': function () { guardarTurnos(); }
  });

  /* ---------- Pantalla: Vacaciones y permisos. Propuesta: no está en las olas 0 a 4 ---------- */
  // «filtro»: qué pedidos se ven en la lista de quien aprueba
  var vistaV = { pestana: null, filtro: 'pendientes' };
  function situacion(id) { return D.situacionesSolicitud.find(function (x) { return x.id === id; }) || D.situacionesSolicitud[0]; }
  function diasDe(s) { return s.hasta - s.desde + 1; }
  function cuantoTxt(s) { return s.unidad === 'horas' ? dur(minDe(s.a) - minDe(s.de)) : C.cuenta(diasDe(s), 'día', 'días'); }
  function cuandoTxt(s) { return s.unidad === 'horas' ? rangoTxt(s.desde, s.desde) + ', de ' + s.de + ' a ' + s.a : rangoTxt(s.desde, s.hasta); }
  function corto(t) { return t.corto; }
  /* Los días de vacaciones de alguien. Gana los de su régimen por cada año de trabajo cumplido. «tomados»: los
     aprobados que ya pasaron o corren hoy. «programados»: los aprobados que vienen. «juntando»: lo que lleva
     del año en curso, que todavía no puede tomar. «aniversario»: cuándo cumple su próximo año. */
  function saldo(t) {
    var porAnio = C.regimenLaboral(t.regimen).vacaciones, ing = new Date(t.ingreso), hoy = new Date(C.dia(0)), anios = hoy.getFullYear() - ing.getFullYear();
    var ult = new Date(t.ingreso); ult.setFullYear(ing.getFullYear() + anios);
    if (ult.getTime() > hoy.getTime()) { anios--; ult.setFullYear(ult.getFullYear() - 1); }
    var prox = new Date(ult.getTime()); prox.setFullYear(prox.getFullYear() + 1);
    var r = { porAnio: porAnio, anios: anios, ganados: anios * porAnio, tomados: 0, programados: 0, pedidos: 0, aniversario: prox.getTime(),
      juntando: Math.floor(porAnio * (hoy.getTime() - ult.getTime()) / (prox.getTime() - ult.getTime())) };
    solicitudesDe(t.id).forEach(function (s) {
      if (!tipoAus(s.tipo).saldo) return;
      if (s.situacion === 'pendiente') r.pedidos += diasDe(s);
      if (s.situacion !== 'aprobada') return;
      var pasados = Math.max(0, Math.min(s.hasta, 0) - s.desde + 1);
      r.tomados += pasados; r.programados += diasDe(s) - pasados;
    });
    r.porTomar = r.ganados - r.tomados - r.programados;
    return r;
  }
  // Lo que conviene saber antes de aprobar: sus días, quién más estará fuera y quién queda en la tienda
  function pistas(s) {
    var t = C.trabajador(s.t), l = [], sede = C.sede(t.sede).nombre;
    if (tipoAus(s.tipo).saldo) {
      var sa = saldo(t), d = diasDe(s);
      l.push(d > sa.porTomar ? { tono: 'aviso', ic: 'alert', t: 'Pide ' + C.cuenta(d, 'día', 'días') + ' y le quedan ' + Math.max(0, sa.porTomar) + ' por tomar. Si lo aprueba, adelanta ' + C.cuenta(d - Math.max(0, sa.porTomar), 'día', 'días') + '.' }
        : { tono: 'neutro', ic: 'info', t: 'Le quedan ' + C.cuenta(sa.porTomar, 'día', 'días') + ' por tomar.' });
    }
    var otros = genteSede(t.sede).filter(function (x) { return x.id !== t.id && aprobadas(x.id).some(function (o) { return o.unidad === 'dias' && o.desde <= s.hasta && s.desde <= o.hasta; }); });
    if (otros.length) l.push({ tono: 'aviso', ic: 'users', t: 'En esas fechas también estará fuera ' + listaY(otros.map(corto)) + '.' });
    else if (diasDe(s) === 1 && s.desde >= 0) {
      var q = genteSede(t.sede).filter(function (x) { return x.id !== t.id && trabaja(x, s.desde); });
      l.push(!tieneHorario(t.sede, lunesDe(s.desde)) ? { tono: 'neutro', ic: 'calendar', t: 'Esa semana todavía no tiene horario.' }
        : q.length ? { tono: 'neutro', ic: 'users', t: 'Ese día trabajan en ' + sede + ': ' + listaY(q.map(corto)) + '.' } : { tono: 'aviso', ic: 'alert', t: 'Ese día no hay nadie más en ' + sede + '.' });
    }
    return l;
  }
  // Un pedido en su tarjeta. «mio»: lo ve quien lo pidió, sin su nombre arriba
  function tarjetaSol(s, mio) {
    var t = C.trabajador(s.t), ta = tipoAus(s.tipo), sit = situacion(s.situacion), pend = s.situacion === 'pendiente', propio = esMio(t), puedo = yoApruebo(t);
    var botones = '';
    if (pend && puedo && !mio) {
      botones = '<button class="btn btn-2" data-accion="va-rechazar" data-id="' + s.id + '">' + C.ic('ban') + 'Rechazar</button><button class="btn btn-principal" data-accion="va-aprobar" data-id="' + s.id + '">' + C.ic('check') + 'Aprobar</button>';
    } else if (pend && propio) botones = '<button class="btn btn-2" data-accion="va-retirar" data-id="' + s.id + '">' + C.ic('undo') + 'Retirar mi pedido</button>';
    else if (s.situacion === 'aprobada' && s.hasta >= 0 && puedo && !mio) botones = '<button class="btn btn-2" data-accion="va-anular" data-id="' + s.id + '">' + C.ic('x') + 'Anular</button>';
    return '<article class="tarjeta as-sol" aria-label="' + e(ta.nombre + ' de ' + t.nombre) + '">' +
      (mio ? '<div class="as-fila"><span class="as-fila__texto"><b>' + e(ta.nombre) + ', ' + e(cuantoTxt(s)) + '</b><span class="medio chico">' + e(mayus(cuandoTxt(s))) + '</span></span><span class="as-fila__fin">' + C.estadoHTML(sit) + '</span></div>'
        : '<div class="as-fila">' + quienHTML(t, cargoSede(t)) + '<span class="as-fila__fin">' + C.estadoHTML(sit) + '</span></div>' +
          '<div class="as-sol__que">' + C.ic(ta.icono) + '<span><b>' + e(ta.nombre) + ', ' + e(cuantoTxt(s)) + '</b><br><span class="medio">' + e(mayus(cuandoTxt(s))) + '</span></span></div>') +
      (s.motivo ? '<p class="medio chico">«' + e(s.motivo) + '»</p>' : '') +
      (ta.adjunto ? '<div class="as-adjunto chico">' + C.ic('file-text', 'ic-16') + (s.adjunto ? '<span class="mono">' + e(s.adjunto) + '</span><button class="enlace" data-accion="va-adjunto">Ver</button>' : '<span class="suave">Falta el certificado médico</span>') + '</div>' : '') +
      '<p class="suave chico">' + (s.por === s.t ? 'Lo pidió ' : 'Lo registró ' + e(C.persona(s.por).corto) + ' ') + e(cuandoDia(C.diasHasta(s.pedida))) + ' a las ' + C.hora(s.pedida) + '.' +
        (s.resuelta && s.situacion !== 'pendiente' && s.resuelta !== s.pedida ? ' ' + e(sit.hecho) + ' ' + e(C.persona(s.resolvio).corto) + ' ' + e(cuandoDia(C.diasHasta(s.resuelta))) + '.' : '') + '</p>' +
      (s.respuesta ? '<p class="aviso info">' + C.ic('message', 'ic-16') + '<span>' + e(s.respuesta) + '</span></p>' : '') +
      (pend && !mio ? pistas(s).map(function (x) { return C.estadoHTML(x); }).join('') : '') +
      (pend && propio && !mio ? '<span class="suave chico">Su propio pedido lo aprueba otra persona. ' + PROP + '</span>' : '') +
      (botones ? '<div class="botones">' + botones + '</div>' : '') + '</article>';
  }
  function tabSolicitudes() {
    var ids = miGente().map(function (t) { return t.id; }), todas = S().solicitudes.filter(function (s) { return s.estado === 'activo' && ids.indexOf(s.t) >= 0; });
    var filtros = [['pendientes', 'Por aprobar', ['pendiente']], ['aprobadas', 'Aprobadas', ['aprobada']], ['cerradas', 'Rechazadas y anuladas', ['rechazada', 'anulada']], ['todas', 'Todas', null]];
    var fl = filtros.find(function (x) { return x[0] === vistaV.filtro; }) || filtros[0];
    function de(x) { return todas.filter(function (s) { return !x[2] || x[2].indexOf(s.situacion) >= 0; }); }
    var l = de(fl).sort(function (a, b) { return fl[0] === 'pendientes' ? a.pedida - b.pedida : b.desde - a.desde; });
    return '<div class="chips chips-desliza" role="group" aria-label="Qué pedidos ver">' + filtros.map(function (x) { return chip('va-filtro', x[0], x[1], x[0] === fl[0], x[0] === 'pendientes' ? de(x).length : null); }).join('') + '</div>' +
      (l.length ? '<div class="as-sols">' + l.map(function (s) { return tarjetaSol(s, false); }).join('') + '</div>'
        : '<div class="tarjeta-plana">' + (fl[0] === 'pendientes' ? C.vacio({ icono: 'circle-check', titulo: 'No tiene pedidos por aprobar', texto: 'Cuando alguien pida vacaciones o un permiso, lo verá aquí y en Inicio.' })
          : C.vacio({ icono: 'calendar', titulo: 'No hay pedidos en esta lista', texto: 'Aquí queda todo lo que su gente pidió, con quién lo aprobó o lo rechazó.' })) + '</div>');
  }
  function tabSaldos() {
    var gente = miGente();
    if (!gente.length) return '<div class="tarjeta-plana">' + C.vacio({ icono: 'users', titulo: 'Todavía no hay personal aquí', texto: 'Cuando registre a su personal, aquí verá los días de cada quien.' }) + '</div>';
    var filas = gente.map(function (t) { return { t: t, s: saldo(t), reg: C.regimenLaboral(t.regimen) }; });
    function junta(f) { return f.s.juntando + ' de ' + f.s.porAnio + ', cumple su año el ' + C.fecha(f.s.aniversario); }
    return '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Trabajador</th><th>Régimen</th><th class="der">Ganados</th><th class="der">Tomados</th><th class="der">Programados</th>' +
      '<th class="der">Por tomar</th><th>Va juntando</th></tr></thead><tbody>' + filas.map(function (f) {
        return '<tr><td><span class="doble"><b>' + e(f.t.nombre) + '</b><span>' + cargoSede(f.t) + '. Entró el ' + C.fecha(f.t.ingreso) + '</span></span></td>' +
          '<td><span class="doble">' + e(f.reg.nombre) + '<span>' + f.reg.vacaciones + ' días al año</span></span></td><td class="num der">' + f.s.ganados + '</td><td class="num der">' + f.s.tomados + '</td>' +
          '<td class="num der">' + (f.s.programados || C.falta) + '</td><td class="num der"><b>' + C.cuenta(Math.max(0, f.s.porTomar), 'día', 'días') + '</b>' + (f.s.porTomar < 0 ? '<br><span class="suave chico">Adelantó ' + -f.s.porTomar + '</span>' : '') + '</td>' +
          '<td class="num">' + junta(f) + '</td></tr>';
      }).join('') + '</tbody></table></div><div class="filas">' + filas.map(function (f) {
        return '<div class="fila-movil"><span class="fila-movil__titulo">' + e(f.t.nombre) + '</span><span class="fila-movil__monto num">' + C.cuenta(Math.max(0, f.s.porTomar), 'día', 'días') + '</span>' +
          '<span class="fila-movil__meta suave chico">Por tomar. Ganó ' + f.s.ganados + ', tomó ' + f.s.tomados + (f.s.programados ? ' y tiene ' + f.s.programados + ' programados' : '') + '. ' + e(f.reg.nombre) + ': ' + f.reg.vacaciones + ' días al año.</span>' +
          '<span class="fila-movil__meta suave chico">Va juntando ' + junta(f) + '.</span></div>';
      }).join('') + '</div></div>' + notaSaldo();
  }
  function notaSaldo() {
    return '<p class="suave chico">Los días se ganan al cumplir cada año de trabajo, según el régimen de cada quien. Lo que va juntando todavía no se puede tomar; si usted lo aprueba antes, es un adelanto. ' + PROP + ' ' + e(L.aviso) + '</p>';
  }
  // Quién estará fuera: una pista de semanas por persona, con lo aprobado y lo que falta aprobar
  function tabFuera() {
    var semanas = D.asistencia.semanasFuera, l0 = lunesDe(0), dias = semanas * 7, fin = l0 + dias - 1;
    var filas = miGente().map(function (t) {
      return { t: t, s: solicitudesDe(t.id).filter(function (s) { return (s.situacion === 'aprobada' || s.situacion === 'pendiente') && s.hasta >= 0 && s.desde <= fin; }).sort(function (a, b) { return a.desde - b.desde; }) };
    }).filter(function (f) { return f.s.length; });
    if (!filas.length) return '<div class="tarjeta-plana">' + C.vacio({ icono: 'calendar', titulo: 'Nadie estará fuera en las próximas ' + semanas + ' semanas', texto: 'Aquí verá las vacaciones y los permisos que vienen, para armar sus horarios con tiempo.' }) + '</div>';
    var cab = '';
    for (var i = 0; i < semanas; i++) cab += '<span>' + e(diaTxt(l0 + 7 * i).split(' ').slice(1).join(' ').replace(' de ', ' ')) + '</span>';
    return '<section class="tarjeta bloque as-linea" style="--semanas:' + semanas + ';--dias:' + dias + '" aria-label="Las próximas ' + semanas + ' semanas">' +
      '<div class="as-linea__fila" aria-hidden="true"><span class="rotulo">Semana del</span><div class="as-linea__semanas">' + cab + '</div></div>' +
      filas.map(function (f) {
        return '<div class="as-linea__fila"><span class="persona-celda"><span class="avatar">' + e(f.t.iniciales) + '</span><span class="prod__texto"><b>' + e(f.t.nombre) + '</b><span>' + e(C.sede(f.t.sede).nombre) + '</span></span></span>' +
          '<div class="as-linea__pista" role="img" aria-label="' + e(f.s.map(function (s) { return tipoAus(s.tipo).nombre + ' ' + cuandoTxt(s); }).join('; ')) + '">' + f.s.map(function (s) {
            return '<span class="as-linea__barra' + (s.situacion === 'pendiente' ? ' pend' : '') + '" style="grid-column:' + (Math.max(s.desde, l0) - l0 + 1) + ' / ' + (Math.min(s.hasta, fin) - l0 + 2) + '" title="' + e(tipoAus(s.tipo).nombre + ', ' + cuandoTxt(s)) + '"></span>';
          }).join('') + '<span class="as-linea__hoy" style="grid-column:' + (1 - l0) + '"></span></div></div>';
      }).join('') +
      '<div class="as-leyenda"><span><span class="as-linea__clave"></span>Aprobado</span><span><span class="as-linea__clave pend"></span>Por aprobar</span><span><span class="as-linea__clave hoy"></span>Hoy</span></div>' +
      '<p class="suave chico">Se ven las próximas ' + semanas + ' semanas. Lo que viene después está en «Pedidos».</p></section>' +
      '<div class="tarjeta-plana lista-simple">' + filas.map(function (f) {
        return f.s.map(function (s) {
          return '<div class="as-fila">' + quienHTML(f.t, e(tipoAus(s.tipo).nombre) + ', ' + e(cuantoTxt(s)) + ': ' + e(cuandoTxt(s))) + '<span class="as-fila__fin">' + C.estadoHTML(situacion(s.situacion)) + '</span></div>';
        }).join('');
      }).join('') + '</div>';
  }
  // Mis días: lo que ve cada trabajador de sus vacaciones y de lo que pidió
  function misDias(t) {
    var sa = saldo(t), reg = C.regimenLaboral(t.regimen), l = solicitudesDe(t.id).slice().sort(function (a, b) { return b.pedida - a.pedida; });
    return '<section class="cifras" aria-label="Mis vacaciones">' + cifra('Por tomar', C.cuenta(Math.max(0, sa.porTomar), 'día', 'días'), sa.porTomar < 0 ? 'Adelantó ' + -sa.porTomar : '') +
        cifra('Ganados', sa.ganados, C.cuenta(sa.anios, 'año cumplido', 'años cumplidos')) + cifra('Tomados', sa.tomados) + (sa.programados ? cifra('Programados', sa.programados) : '') +
        cifra('Va juntando', sa.juntando + ' de ' + sa.porAnio, 'Cumple su año el ' + C.fecha(sa.aniversario)) + '</section>' +
      '<p class="suave chico">Gana ' + reg.vacaciones + ' días de vacaciones por cada año de trabajo cumplido. Lo que va juntando lo puede tomar cuando cumpla su año. ' + PROP + ' ' + e(L.aviso) + '</p>' +
      '<h2>Mis pedidos</h2>' + (l.length ? '<div class="as-sols">' + l.map(function (s) { return tarjetaSol(s, true); }).join('') + '</div>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'calendar', titulo: 'Todavía no ha pedido nada', texto: 'Pida sus vacaciones o un permiso. Le avisamos cuando lo aprueben.',
          boton: '<button class="btn btn-2" data-accion="va-pedir">' + C.ic('plus') + 'Pedir días</button>' }) + '</div>');
  }
  C.ruta('vacaciones', function () {
    var yo = C.miTrabajador(), jefe = C.yoPuedo('aprobar-permisos');
    S();
    if (!yo && !jefe) {
      return sinNada('Vacaciones y permisos', 'vacaciones', 'calendar-clock', 'Aquí no hay nada para usted',
        'Esta pantalla es de quien trabaja en la tienda y pide sus días, y de quien los aprueba. Su rol no trae ' + e(elPermiso('aprobar-permisos')) + '.');
    }
    var tabs = (jefe ? [['solicitudes', 'Pedidos'], ['saldos', 'Días de cada quien'], ['fuera', 'Quién estará fuera']] : []).concat(yo ? [['mias', 'Mis días']] : []);
    if (!tabs.some(function (x) { return x[0] === vistaV.pestana; })) vistaV.pestana = tabs[0][0];
    var p = vistaV.pestana, cuerpo = p === 'solicitudes' ? tabSolicitudes() : p === 'saldos' ? tabSaldos() : p === 'fuera' ? tabFuera() : misDias(yo);
    C.pantalla({ titulo: 'Vacaciones y permisos', activo: 'vacaciones', html: '<div class="pagina">' +
      C.encabezado({ titulo: 'Vacaciones y permisos', bajada: jefe ? 'Lo que pide su gente, los días de cada quien y quién estará fuera.' : 'Sus días de vacaciones y lo que ha pedido.',
        acciones: '<button class="btn btn-principal" data-accion="va-pedir">' + C.ic('plus') + (jefe ? 'Registrar días' : 'Pedir días') + '</button>' }) +
      (tabs.length > 1 ? C.pestanas('va', tabs, p) : '') + '<div class="bloque"' + (tabs.length > 1 ? ' role="tabpanel"' : '') + '>' + cuerpo + '</div></div>' });
  });

  /* Pedir días. Quien trabaja pide lo suyo y espera la respuesta. Quien aprueba puede registrar lo de alguien
     de su equipo, que queda aprobado de una vez; lo suyo también espera a otra persona. */
  var formV = null;
  // El primer día libre desde «n»: el formulario no abre encima de otro pedido de la misma persona
  function diaLibre(id, n) {
    var l = solicitudesDe(id).filter(function (s) { return s.situacion === 'pendiente' || s.situacion === 'aprobada'; });
    while (l.some(function (s) { return s.desde <= n && n <= s.hasta; })) n++;
    return n;
  }
  function abrirPedir() {
    var yo = C.miTrabajador(), jefe = C.yoPuedo('aprobar-permisos'), gente = jefe ? miGente() : [];
    if (yo && !gente.some(function (t) { return t.id === yo.id; })) gente.unshift(yo);
    if (!gente.length) { C.aviso('Todavía no hay personal a quien registrarle días.', { icono: 'info' }); return; }
    var quien = yo ? yo.id : gente[0].id, primero = iso(C.dia(diaLibre(quien, D.asistencia.pedirConDias)));
    formV = { ids: gente.map(function (t) { return t.id; }), t: quien, tipo: D.tiposAusencia[0].id, unidad: 'dias',
      desde: primero, hasta: primero, de: '09:00', a: '11:00', motivo: '', adjunto: '' };
    C.panel({ titulo: jefe ? 'Registrar días' : 'Pedir días', html: '<div id="va-form" class="bloque"></div>',
      pie: '<button class="btn btn-principal" data-accion="va-enviar" id="va-enviar"></button><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button>',
      alMontar: pintarPedir, alCerrar: function () { formV = null; } });
  }
  function leerPedir() {
    if (!formV) return;
    ['t', 'desde', 'hasta', 'de', 'a', 'motivo'].forEach(function (c) { var x = document.getElementById('va-' + c); if (x) formV[c] = x.value; });
    if (formV.unidad === 'horas') formV.hasta = formV.desde;
  }
  // El pedido que saldría del formulario, o el texto de lo que falta
  function armarPedir() {
    var f = formV, t = C.trabajador(f.t), ta = tipoAus(f.tipo), yo = C.miTrabajador(), propio = !!yo && yo.id === t.id;
    var desde = f.desde ? C.diasHasta(deIso(f.desde)) : null, hasta = f.unidad === 'horas' ? desde : f.hasta ? C.diasHasta(deIso(f.hasta)) : null;
    if (desde == null || hasta == null) return { mal: 'Elija las fechas.' };
    if (hasta < desde) return { mal: 'El último día va después del primero.' };
    if (propio && desde < 0 && !ta.adjunto) return { mal: 'Lo que ya pasó no se pide: hable con ' + C.permisoDef('aprobar-permisos').quien + '.' };
    if (desde < S().desde) return { mal: 'Elija una fecha desde el ' + C.fecha(C.dia(S().desde)) + '.' };
    if (desde < C.diasHasta(t.ingreso)) return { mal: t.corto + ' todavía no trabajaba aquí ese día.' };
    if (f.unidad === 'horas' && (!f.de || !f.a || minDe(f.a) <= minDe(f.de))) return { mal: 'La hora de vuelta va después de la de salida.' };
    if (ta.motivo && f.motivo.trim().length < 4) return { mal: 'Escriba el motivo: quien aprueba lo va a leer.' };
    var choca = solicitudesDe(t.id).find(function (s) { return (s.situacion === 'pendiente' || s.situacion === 'aprobada') && s.desde <= hasta && desde <= s.hasta; });
    if (choca) return { mal: 'Ya hay un pedido para esas fechas: ' + minus(tipoAus(choca.tipo).nombre) + ' ' + cuandoTxt(choca) + '.' };
    return { t: t, propio: propio, s: { t: t.id, tipo: ta.id, unidad: f.unidad, desde: desde, hasta: hasta, de: f.unidad === 'horas' ? f.de : '', a: f.unidad === 'horas' ? f.a : '', motivo: f.motivo.trim(), adjunto: ta.adjunto ? f.adjunto : '' } };
  }
  function resumenPedir() {
    var el = document.getElementById('va-resumen'), b = document.getElementById('va-enviar');
    if (!el || !b || !formV) return;
    var x = armarPedir(), jefe = C.yoPuedo('aprobar-permisos'), ta = tipoAus(formV.tipo), yo = C.miTrabajador();
    b.textContent = (yo && yo.id === formV.t) || !jefe ? 'Enviar el pedido' : 'Registrar';
    if (x.mal) { el.innerHTML = '<p class="suave chico">' + e(x.mal) + '</p>'; return; }
    var sa = ta.saldo ? saldo(x.t) : null, d = diasDe(x.s);
    el.innerHTML = '<div class="tarjeta-plana as-corr"><span class="rotulo">' + (x.propio ? 'Lo que pide' : 'Lo que registra') + '</span><b>' + e(ta.nombre) + ', ' + e(cuantoTxt(x.s)) + '</b><span class="medio chico">' + e(mayus(cuandoTxt(x.s))) + '. ' +
      (ta.pago ? 'Se paga.' : 'Se descuenta del sueldo.') + '</span>' +
      (sa ? C.estadoHTML(d > sa.porTomar ? { tono: 'aviso', ic: 'alert', t: (x.propio ? 'Le quedan ' : 'A ' + x.t.corto + ' le quedan ') + C.cuenta(Math.max(0, sa.porTomar), 'día', 'días') + ' por tomar. Lo demás sería un adelanto.' }
        : { tono: 'neutro', ic: 'info', t: (x.propio ? 'Le quedarían ' : 'A ' + x.t.corto + ' le quedarían ') + C.cuenta(sa.porTomar - d, 'día', 'días') + ' por tomar.' }) : '') +
      '<span class="suave chico">' + (x.propio ? 'Lo aprueba ' + e(C.permisoDef('aprobar-permisos').quien) + '. Le avisamos cuando responda.' : 'Queda aprobado de una vez, porque lo registra usted. ' + PROP) + '</span></div>';
  }
  function pintarPedir() {
    var el = document.getElementById('va-form');
    if (!el || !formV) return;
    var f = formV, ta = tipoAus(f.tipo), yo = C.miTrabajador(), min = iso(C.dia(S().desde));
    if (ta.unidades.indexOf(f.unidad) < 0) f.unidad = ta.unidades[0];
    el.innerHTML = (f.ids.length > 1 ? '<div class="campo"><label for="va-t">Para quién</label><select class="control" id="va-t" data-cambio="va-form">' + f.ids.map(function (id) {
        var t = C.trabajador(id); return opt(id, yo && yo.id === id ? 'Para mí' : t.nombre, f.t);
      }).join('') + '</select></div>' : '') +
      '<div class="campo"><span class="campo__rotulo" id="va-r-tipo">Qué pide</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="va-r-tipo">' + D.tiposAusencia.map(function (x) {
        return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (x.id === f.tipo) + '" data-accion="va-tipo" data-valor="' + x.id + '">' + C.ic(x.icono) + '<span class="opcion__texto"><b>' + e(x.nombre) + '</b><span>' + e(x.texto) + '</span></span></button>';
      }).join('') + '</div></div>' +
      (ta.unidades.length > 1 ? '<div class="campo"><span class="campo__rotulo" id="va-r-uni">Por cuánto</span><div class="segmento" role="radiogroup" aria-labelledby="va-r-uni">' + [['dias', 'Días completos'], ['horas', 'Unas horas']].map(function (x) {
        return '<button type="button" role="radio" aria-checked="' + (x[0] === f.unidad) + '" data-accion="va-unidad" data-valor="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div></div>' : '') +
      (f.unidad === 'horas'
        ? '<div class="campo"><label for="va-desde">Qué día</label><input class="control" type="date" id="va-desde" data-cambio="va-form" min="' + min + '" value="' + e(f.desde) + '"></div>' +
          '<div class="fila-campos"><div class="campo"><label for="va-de">Sale a las</label><input class="control num" type="time" id="va-de" data-cambio="va-form" value="' + e(f.de) + '"></div>' +
          '<div class="campo"><label for="va-a">Vuelve a las</label><input class="control num" type="time" id="va-a" data-cambio="va-form" value="' + e(f.a) + '"></div></div>'
        : '<div class="fila-campos"><div class="campo"><label for="va-desde">Primer día</label><input class="control" type="date" id="va-desde" data-cambio="va-form" min="' + min + '" value="' + e(f.desde) + '"></div>' +
          '<div class="campo"><label for="va-hasta">Último día</label><input class="control" type="date" id="va-hasta" data-cambio="va-form" min="' + min + '" value="' + e(f.hasta) + '"></div></div>') +
      '<div class="campo"><label for="va-motivo">Motivo' + (ta.motivo ? '' : ' <span class="suave">(si quiere)</span>') + '</label><textarea class="control" id="va-motivo" rows="2" maxlength="240" data-cambio="va-form">' + e(f.motivo) + '</textarea></div>' +
      (ta.adjunto ? '<div class="campo"><span class="campo__rotulo">Certificado médico</span><div class="as-adjunto">' + (f.adjunto
        ? C.ic('file-text', 'ic-16') + '<span class="mono chico">' + e(f.adjunto) + '</span><button class="enlace" data-accion="va-adjuntar">Quitar</button>'
        : '<button class="btn btn-2" data-accion="va-adjuntar">' + C.ic('upload') + 'Adjuntar el certificado</button>') + '</div><span class="campo__nota">Una foto o un PDF. En la maqueta no se sube ningún archivo.</span></div>' : '') +
      '<div id="va-resumen" aria-live="polite"></div><div id="va-error" aria-live="polite"></div>';
    resumenPedir();
  }
  function enviarPedir() {
    leerPedir();
    var x = armarPedir(), a = S(), jefe = C.yoPuedo('aprobar-permisos');
    if (x.mal) return error(document.getElementById('va-error'), x.mal);
    var f = foto(), ya = !x.propio && jefe && yoApruebo(x.t), ta = tipoAus(x.s.tipo);
    a.solicitudes.push(Object.assign(x.s, { id: 'SP-' + String(++a.sol).padStart(4, '0'), pedida: ahora(), por: yoId(), situacion: ya ? 'aprobada' : 'pendiente', estado: 'activo',
      resolvio: ya ? yoId() : '', resuelta: ya ? ahora() : null, respuesta: '' }));
    if (x.propio && C.miTrabajador()) vistaV.pestana = 'mias'; else { vistaV.pestana = 'solicitudes'; vistaV.filtro = ya ? 'aprobadas' : 'pendientes'; }
    hecho(ya ? 'Registró ' + minus(ta.nombre) + ' para ' + x.t.corto + ': ' + cuantoTxt(x.s) + ', ' + cuandoTxt(x.s) + '.' : 'Pedido enviado. Lo aprueba ' + C.permisoDef('aprobar-permisos').quien + '.', f, ta.icono);
  }
  // Un motivo obligatorio antes de rechazar o de anular: la persona lo va a leer
  function pedirMotivo(o) {
    var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">' + e(o.titulo) + '</h2><p class="medio">' + e(o.texto) + '</p>' +
      '<div class="campo"><label for="va-resp">Motivo</label><textarea class="control" id="va-resp" rows="3" maxlength="240"></textarea></div><div id="va-resp-error" aria-live="polite"></div>' +
      '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="va-resp-ok">' + e(o.boton) + '</button></div></div>', 'dialogo-chico');
    var ta = dlg.querySelector('textarea');
    ta.focus();
    dlg.querySelector('#va-resp-ok').addEventListener('click', function () {
      var m = ta.value.trim();
      if (m.length < 4) { error(dlg.querySelector('#va-resp-error'), 'Escriba el motivo: ' + o.falta); return; }
      o.alOk(m);
    });
  }
  function solicitud(id) { return S().solicitudes.find(function (s) { return s.id === id; }); }
  function resolver(id, sit, respuesta, texto, icono) {
    var f = foto(), s = solicitud(id);
    s.situacion = sit; s.resolvio = yoId(); s.resuelta = ahora(); s.respuesta = respuesta || '';
    hecho(texto, f, icono);
  }
  Object.assign(C.acciones, {
    'pestana-va': function (v) { vistaV.pestana = v; repintar(false); },
    'va-filtro': function (el) { vistaV.filtro = el.dataset.valor; repintar(false); },
    'va-pedir': function () { abrirPedir(); },
    'va-form': function () { leerPedir(); resumenPedir(); error(document.getElementById('va-error'), ''); },
    'va-tipo': function (el) { leerPedir(); formV.tipo = el.dataset.valor; pintarPedir(); },
    'va-unidad': function (el) { leerPedir(); formV.unidad = el.dataset.valor; pintarPedir(); },
    'va-adjuntar': function () { leerPedir(); formV.adjunto = formV.adjunto ? '' : tipoAus(formV.tipo).adjunto; pintarPedir(); },
    'va-adjunto': function () { C.aviso('En la maqueta no se abre el archivo. En el sistema verá la foto o el PDF del certificado.', { icono: 'file-text' }); },
    'va-enviar': function () { enviarPedir(); },
    'va-aprobar': function (el) {
      var s = solicitud(el.dataset.id), t = s && C.trabajador(s.t);
      if (!s || s.situacion !== 'pendiente') return;
      if (!yoApruebo(t)) { C.aviso('Este pedido lo aprueba otra persona.', { icono: 'lock' }); return; }
      resolver(s.id, 'aprobada', '', 'Aprobó ' + minus(tipoAus(s.tipo).nombre) + ' de ' + t.corto + ': ' + cuandoTxt(s) + '. Ya sale en su horario.', 'circle-check');
    },
    'va-rechazar': function (el) {
      var s = solicitud(el.dataset.id), t = s && C.trabajador(s.t);
      if (!s || s.situacion !== 'pendiente') return;
      if (!yoApruebo(t)) { C.aviso('Este pedido lo responde otra persona.', { icono: 'lock' }); return; }
      pedirMotivo({ titulo: 'Rechazar el pedido de ' + t.corto, texto: tipoAus(s.tipo).nombre + ', ' + cuantoTxt(s) + ': ' + cuandoTxt(s) + '.', boton: 'Rechazar el pedido', falta: t.corto + ' lo va a leer.',
        alOk: function (m) { resolver(s.id, 'rechazada', m, 'Rechazó el pedido de ' + t.corto + '. Le llega su motivo.', 'ban'); } });
    },
    // Quien pidió algo lo puede retirar mientras nadie lo haya respondido
    'va-retirar': function (el) {
      var s = solicitud(el.dataset.id), t = s && C.trabajador(s.t);
      if (!s || s.situacion !== 'pendiente' || !esMio(t)) return;
      resolver(s.id, 'anulada', 'Lo retiró quien lo pidió.', 'Retiró su pedido. Queda en su lista como anulado.', 'undo');
    },
    'va-anular': function (el) {
      var s = solicitud(el.dataset.id), t = s && C.trabajador(s.t);
      if (!s) return;
      if (s.situacion !== 'aprobada' || !yoApruebo(t)) { C.aviso('Este pedido lo anula quien puede aprobarlo.', { icono: 'lock' }); return; }
      pedirMotivo({ titulo: 'Anular lo aprobado a ' + t.corto, texto: tipoAus(s.tipo).nombre + ', ' + cuantoTxt(s) + ': ' + cuandoTxt(s) + '. Sus días vuelven a su saldo y a su horario.', boton: 'Anular', falta: t.corto + ' lo va a leer.',
        alOk: function (m) { resolver(s.id, 'anulada', m, 'Anuló ' + minus(tipoAus(s.tipo).nombre) + ' de ' + t.corto + '. Queda en la lista como anulado.', 'x'); } });
    }
  });

  /* ---------- Lo que no puede esperar: lo lee Inicio ---------- */
  // Ya viene filtrado por el permiso y por las sedes de quien usa la sesión
  C.avisosAsistencia = function () {
    var l = [];
    if (!C.E.sesion || !C.E.sesion.persona || C.rutaSinPlan('asistencia') || (C.moduloApagado && C.moduloApagado('asistencia'))) return l;
    if (C.yoPuedo('aprobar-permisos')) {
      var p = S().solicitudes.filter(function (s) { var t = C.trabajador(s.t); return s.estado === 'activo' && s.situacion === 'pendiente' && !!t && yoApruebo(t); });
      if (p.length === 1) {
        var t1 = C.trabajador(p[0].t), ta = tipoAus(p[0].tipo);
        l.push({ id: 'as-aprobar', tono: 'aviso', icono: 'calendar-clock', titulo: t1.corto + ' pidió ' + (ta.saldo ? minus(ta.nombre) : 'un ' + minus(ta.nombre)), texto: mayus(cuantoTxt(p[0])) + ', ' + cuandoTxt(p[0]) + '. Espera su respuesta.', ruta: 'vacaciones', boton: 'Revisar' });
      } else if (p.length) {
        l.push({ id: 'as-aprobar', tono: 'aviso', icono: 'calendar-clock', titulo: p.length + ' pedidos de vacaciones o permiso por aprobar',
          texto: 'De ' + listaY(p.map(function (s) { return C.trabajador(s.t).corto; }).filter(function (x, i, v) { return v.indexOf(x) === i; })) + '. Esperan su respuesta.', ruta: 'vacaciones', boton: 'Revisar' });
      }
    }
    if (C.yoPuedo('asistencia')) {
      // Solo las que puede corregir: la suya la corrige otra persona
      sinSalidaDe(miGente().filter(yoCorrijo)).forEach(function (d) {
        l.push({ id: 'as-salida-' + d.t.id + '-' + d.n, tono: 'aviso', icono: 'log-out', titulo: d.t.corto + ' no marcó su salida ' + cuandoDia(d.n),
          texto: 'Entró a las ' + C.hora(d.m.entrada.hora) + '. Corrija su salida para que ese día sume sus horas.', ruta: 'asistencia', boton: 'Corregir' });
      });
    }
    if (C.yoPuedo('horarios')) {
      misSedes().forEach(function (sede) {
        if (genteSede(sede).length && !tieneHorario(sede, lunesDe(0) + 7)) {
          l.push({ id: 'as-horario-' + sede, tono: 'aviso', icono: 'calendar', titulo: 'La próxima semana no tiene horario en ' + C.sede(sede).nombre,
            texto: 'Ármelo con tiempo y avíselo a su gente por WhatsApp.', ruta: 'horarios', boton: 'Armar' });
        }
      });
    }
    return l;
  };
})();
