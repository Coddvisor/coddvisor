/* Coddvisor ERP, maqueta: Personal > Trabajadores.
   Propuesta: no está en las olas 0 a 4 ni tiene requerimiento escrito. Lo que aquí se decide
   se conversa con dueños y con un contador antes de construirlo.
   Dibuja la lista de trabajadores, el alta guiada, la ficha de cada uno y «¿Cuánto cuesta
   contratar?». La base (lo que manda la ley laboral, los trabajadores de ejemplo y las cuentas
   del sueldo) está en personal.js. Aquí se agregan los documentos, el historial y los cambios
   con su «rige desde»: nada se borra ni se pisa, cada cambio es una línea nueva. El sueldo es
   un dato sensible (RNF-PRI-05): lo ve quien tiene el permiso y queda anotado quién lo abrió. */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e, L = D.leyLaboral;
  var HORA = 3600000, DIA = 86400000;
  var PROP = '<span class="etiqueta">Propuesta</span>';
  // Quién abre la lista: quien lleva al personal, quien revisa la asistencia o quien ve los sueldos
  var PIDE = { alguno: ['personal', 'asistencia', 'ver-sueldos'] };
  // Las líneas del historial que piden un contrato firmado
  var PIDEN_FIRMA = ['ingreso', 'renovacion', 'contrato'];
  var PASOS = [['quien', 'Quién es'], ['puesto', 'Puesto y sede'], ['contrato', 'Contrato y régimen'], ['sueldo', 'Sueldo y pensión'], ['resumen', 'Revise y guarde']];
  var vista = { sede: 'todas', situacion: 'activo' };

  /* ---------- Los datos de estas pantallas ----------
     En el sistema real salen de sus tablas, con vigencia. Lo que es una decisión de negocio
     lleva la marca «Propuesta» en la pantalla. */
  Object.assign(D, {
    // Los papeles que se guardan de cada trabajador. «si»: solo se pide cuando ese dato del trabajador
    // es cierto. «porContrato»: se pide uno nuevo con cada contrato y con cada renovación.
    // «archivo»: con qué empieza el nombre del adjunto de ejemplo.
    documentosTrabajador: [
      { id: 'contrato', nombre: 'Contrato firmado', archivo: 'contrato', porContrato: true, texto: 'Con la firma de los dos. Cada renovación se firma y se guarda también.' },
      { id: 'dni', nombre: 'Copia del DNI', archivo: 'dni', texto: 'Por los dos lados.' },
      { id: 'asignacion', nombre: 'Declaración de asignación familiar', archivo: 'asignacion-familiar', si: 'hijos', texto: 'Con el DNI o la partida de sus hijos. Es lo que sustenta ese pago.' }
    ],
    // El documento con que se identifica a un trabajador y cuántos números lleva; y los de un celular
    documentoTrabajador: { nombre: 'DNI', digitos: 8 },
    celularDigitos: 9,
    // Lo que se ofrece al fijar cuánto dura un contrato con fecha de fin, en meses (propuesta)
    plazosContrato: [3, 6, 12],
    // Lo que estas pantallas agregan a cada tipo de contrato de personal.js. «jornadaParcial»: no le
    // rige el sueldo mínimo completo. «mesesSugeridos»: el plazo que sale marcado (propuesta).
    contratoExtras: { plazo: { mesesSugeridos: 3 }, parcial: { jornadaParcial: true, mesesSugeridos: 6 } },
    // El tipo de contrato que sale marcado en el alta (propuesta)
    contratoSugerido: 'plazo',
    // El periodo de prueba, en meses (por confirmar con el contador)
    periodoPruebaMeses: 3,
    // Para las cuentas de ejemplo. «diasMes»: el valor de un día es el sueldo del mes entre estos días.
    // «liquidacionHoras»: en cuántas horas se paga la liquidación después del último día.
    // «noHabiles»: los días de la semana que no son hábiles (0 = domingo). Los feriados no se cuentan aquí.
    cuentasLaborales: { diasMes: 30, liquidacionHoras: 48, noHabiles: [0, 6] },
    // Hasta cuántos días adelante se acepta la fecha en que alguien empieza o en que rige un cambio (propuesta)
    personalDiasAdelante: 60,
    // Los documentos y la historia de cada trabajador de ejemplo. «docs»: los papeles que ya entregó.
    // «historia»: [día contado desde hoy, qué pasó, sus datos]. Los días de «hasta» también se cuentan desde hoy.
    personalFichas: {
      dr: { docs: ['contrato', 'dni', 'asignacion'], historia: [
        [-1130, 'ingreso', { cargo: 'Vendedor', sede: 'gam', sueldo: 1500, contrato: 'plazo', hasta: -766 }],
        [-765, 'contrato', { de: 'plazo', a: 'indefinido' }],
        [-400, 'puesto', { de: 'Vendedor', a: 'Encargado de tienda' }],
        [-400, 'sueldo', { de: 1500, a: 1900 }],
        [-155, 'sueldo', { de: 1900, a: 2200 }]] },
      lc: { docs: ['contrato', 'dni'], historia: [
        [-95, 'ingreso', { cargo: 'Vendedor', sede: 'gam', sueldo: 1130, contrato: 'plazo', hasta: -4 }],
        [-64, 'sueldo', { de: 1130, a: 1230, nota: 'Subió el sueldo mínimo.' }],
        [-6, 'renovacion', { hasta: 26 }]] },
      mh: { docs: ['contrato', 'dni'], historia: [
        [-410, 'ingreso', { cargo: 'Vendedor', sede: 'gam', sueldo: 1130, contrato: 'indefinido' }],
        [-230, 'sede', { de: 'gam', a: 'oli' }],
        [-64, 'sueldo', { de: 1130, a: 1300, nota: 'Subió el sueldo mínimo.' }]] },
      af: { docs: ['contrato', 'dni'], historia: [
        [-160, 'ingreso', { cargo: 'Cajero', sede: 'oli', sueldo: 1250, contrato: 'plazo', hasta: 205 }],
        [-64, 'sueldo', { de: 1250, a: 1350 }]] },
      cs: { docs: [], historia: [
        [-2, 'ingreso', { cargo: 'Almacenero', sede: 'gam', sueldo: 1230, contrato: 'plazo', hasta: 88 }]] },
      pv: { docs: ['contrato', 'dni'], historia: [
        [-300, 'ingreso', { cargo: 'Vendedor', sede: 'oli', sueldo: 1130, contrato: 'plazo', hasta: -121 }],
        [-125, 'renovacion', { hasta: -40 }],
        [-64, 'sueldo', { de: 1130, a: 1230, nota: 'Subió el sueldo mínimo.' }],
        [-40, 'cese', { motivo: 'fin-contrato' }]] }
    }
  });
  // La base no se cambia: lo que le falta a cada tipo de contrato se le suma desde aquí
  D.tiposContrato.forEach(function (c) { Object.assign(c, D.contratoExtras[c.id] || {}); });

  // Quién abre cada pantalla y quién hace cada cambio. Cada quien abre su propia ficha: lo resuelve la ruta.
  Object.assign(D.permisosRutas, {
    'personal': { pide: PIDE, titulo: 'Trabajadores', activo: 'personal', texto: 'Su ficha, con su contrato y su sueldo, sí la puede ver.', boton: ['trabajador-yo', 'Ver mi ficha'] },
    'trabajador-nuevo': { pide: 'personal', titulo: 'Agregar trabajador', activo: 'personal', texto: 'Agregar a alguien al personal es contratarlo.', boton: ['personal', 'Ver los trabajadores'] }
  });
  Object.assign(D.permisosAcciones, {
    'ta-nuevo': 'personal', 'ta-menu': 'personal', 'ta-puesto': 'personal', 'ta-sueldo': 'personal', 'ta-renovar': 'personal', 'ta-cese': 'personal',
    'ta-recontratar': 'personal', 'ta-tregistro': 'personal', 'ta-baja': 'personal', 'ta-pin': 'personal', 'ta-adjuntar': 'personal',
    'ta-quitar-doc': 'personal', 'ta-cancelar-cambio': 'personal', 'ta-costo': { alguno: ['personal', 'ver-sueldos'] }
  });

  /* ---------- Fechas y formatos ---------- */
  var fPct = new Intl.NumberFormat(D.idioma || 'es-PE', { style: 'percent', maximumFractionDigits: 2 });
  function pct(n) { return fPct.format(n || 0); }
  function redondo(n) { return Math.round(n * 100) / 100; }
  function menos(n) { return '−' + C.soles(n); }
  function minus(t) { t = String(t || ''); return t.charAt(0).toLowerCase() + t.slice(1); }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function aISO(ms) { var d = new Date(ms); return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  function deISO(s, hhmm) {
    var p = String(s || '').split('-'), h = (hhmm || '09:00').split(':');
    return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2], +h[0], +h[1]).getTime() : NaN;
  }
  function dia0(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function masDias(ms, n) { var d = new Date(ms); d.setDate(d.getDate() + n); return d.getTime(); }
  // El mismo día del mes, «n» meses después; si ese mes es más corto, su último día
  function masMeses(ms, n) {
    var d = new Date(ms), dia = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return d.getTime();
  }
  function mesesCompletos(desde, hasta) { var n = 0; desde = dia0(desde); hasta = dia0(hasta); while (masMeses(desde, n + 1) <= hasta) n++; return n; }
  // «3 años y 1 mes», «2 meses», «5 días»
  function lapso(desde, hasta) {
    var m = mesesCompletos(desde, hasta), a = Math.floor(m / 12), r = m % 12;
    if (!m) return C.cuenta(Math.max(0, Math.round((dia0(hasta) - dia0(desde)) / DIA)), 'día', 'días');
    return (a ? C.cuenta(a, 'año', 'años') : '') + (a && r ? ' y ' : '') + (r ? C.cuenta(r, 'mes', 'meses') : '');
  }
  // El día hábil número «n» después de una fecha. Sin feriados: en la maqueta solo se saltan los fines de semana
  function habilDespues(ms, n) {
    var d = dia0(ms), no = D.cuentasLaborales.noHabiles;
    while (n > 0) { d = masDias(d, 1); if (no.indexOf(new Date(d).getDay()) < 0) n--; }
    return d;
  }
  function errorCampo(txt) { return '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>'; }
  function avisoError(txt) { return '<p class="aviso error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>'; }

  /* ---------- El estado: lo que estas pantallas le suman a cada trabajador ----------
     «docs»: los papeles adjuntos, uno por línea. «historial»: cada cambio, con su «rige desde».
     «faltaFirma»: el último contrato o renovación todavía no tiene su papel firmado.
     «tregistroFecha» y «bajaFecha»: qué día se hizo cada trámite. «pin»: si ya tiene su PIN de asistencia. */
  function yo() { return C.E.sesion.persona; }
  function docDef(id) { return D.documentosTrabajador.find(function (d) { return d.id === id; }) || D.documentosTrabajador[0]; }
  function archivoDe(t, def) { return def.archivo + '-' + C.norm(t.nombre).replace(/[^a-z0-9]+/g, '-') + '.pdf'; }
  function linea(tipo, desde, datos, quien, anotado) {
    return Object.assign({ tipo: tipo, desde: desde, anotado: anotado == null ? desde : anotado, quien: quien || '' }, datos || {});
  }
  function completar(t) {
    var F = D.personalFichas[t.id] || {}, anota = (C.principal() || {}).id || '';
    if (!t.historial) {
      t.historial = (F.historia || [[C.diasHasta(t.ingreso), 'ingreso', { cargo: t.cargo, sede: t.sede, sueldo: t.sueldo, contrato: t.contrato }]]).map(function (x) {
        var d = Object.assign({}, x[2]);
        if (d.hasta != null) d.hasta = C.dia(d.hasta, '18:00');
        return linea(x[1], C.dia(x[0], '09:00'), d, anota);
      });
    }
    if (!t.docs) {
      t.docs = [];
      (F.docs || []).forEach(function (id) {
        var def = docDef(id);
        // Cada contrato y cada renovación tiene su papel firmado
        var fechas = def.porContrato ? t.historial.filter(function (h) { return PIDEN_FIRMA.indexOf(h.tipo) >= 0; }).map(function (h) { return h.desde; }) : [t.ingreso];
        fechas.forEach(function (f) { t.docs.push({ tipo: id, archivo: archivoDe(t, def), fecha: f + HORA, quien: anota, estado: 'activo' }); });
      });
    }
    if (t.faltaFirma == null) t.faltaFirma = !(F.docs || []).some(function (id) { return docDef(id).porContrato; });
    if (t.tregistroFecha === undefined) t.tregistroFecha = t.tregistro === 'listo' ? t.ingreso : null;
    if (t.bajaFecha === undefined) t.bajaFecha = t.bajaTregistro === 'listo' && t.cese ? habilDespues(t.cese, L.plazos.tregistroBaja) : null;
  }
  // Un cambio programado empieza a regir cuando llega su día
  function aplicarVencidos(t) {
    (t.historial || []).forEach(function (h) {
      if (h.pendiente && !h.anulado && dia0(h.desde) <= C.HOY) { Object.assign(t, h.cambios || {}); h.pendiente = false; }
    });
  }
  // A quien le falta su historial o sus papeles (los de ejemplo, o alguien que agregó otra pantalla) se le completan
  function S() {
    var R = C.rrhh(), cambio = false;
    R.trabajadores.forEach(function (t) {
      if (!t.historial || !t.docs) { completar(t); cambio = true; }
      aplicarVencidos(t);
    });
    if (cambio) C.guardar();
    return R;
  }
  function restaurar(t, antes) { Object.keys(t).forEach(function (k) { delete t[k]; }); Object.assign(t, antes); }
  // Vuelve a pintar la pantalla sin moverla de donde estaba
  function refrescar(sel) {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0;
    C.guardar(); C.resolver();
    var c2 = document.getElementById('contenido'); if (c2) c2.scrollTop = y;
    var f = sel && document.querySelector(sel); if (f) f.focus({ preventScroll: true });
  }

  /* ---------- Quién ve qué ---------- */
  function esMio(t) { var m = C.miTrabajador(); return !!m && m.id === t.id; }
  function veLista() { return C.cumple(PIDE); }
  function puedeCambiar() { return C.yoPuedo('personal'); }
  // La ficha de otro la abre quien abre la lista y, si su rol es de sedes, solo la de su gente
  function veFicha(t) { return esMio(t) || (veLista() && C.sedesDePersonal().indexOf(t.sede) >= 0); }
  // El documento completo, sus papeles y su pensión: quien lleva al personal, quien ve los sueldos y uno mismo.
  // Quien solo revisa la asistencia ve con quién trabaja, su puesto y su contrato (propuesta)
  function veTodo(t) { return esMio(t) || puedeCambiar() || C.veSueldos(); }
  function misSedes() { return C.sedesDePersonal(); }
  function visibles() { var s = misSedes(); return C.trabajadores({ todos: true }).filter(function (t) { return s.indexOf(t.sede) >= 0; }); }

  /* ---------- Lo que se pregunta de un trabajador ---------- */
  function activo(t) { return t.situacion === 'activo'; }
  function cargoTxt(t, cargo) { return C.cargoDe({ cargo: cargo || '', forma: t.forma }); }
  function cargos() { var l = D.cargos.slice(); C.rrhh().trabajadores.forEach(function (x) { if (x.cargo && l.indexOf(x.cargo) < 0) l.push(x.cargo); }); return l; }
  function motivoCese(id) { return D.motivosCese.find(function (m) { return m.id === id; }) || { id: id, nombre: 'Dejó de trabajar' }; }
  function pension(id) { return L.pensiones.find(function (p) { return p.id === id; }) || L.pensiones[0]; }
  function medioSueldo(id) { return D.mediosSueldo.find(function (m) { return m.id === id; }) || D.mediosSueldo[0]; }
  function nGrat() { return L.fechas.gratificacion.length; }
  function empresa() { return C.rrhh().empresa; }
  function regimenSinRemype() { return L.regimenes.find(function (r) { return !r.remype; }) || L.regimenes[0]; }
  // El régimen que le toca a quien empieza ese día: el del negocio; quien entró antes de que el negocio
  // se inscribiera en el REMYPE queda en el régimen general
  function regimenPara(ingreso) {
    var em = empresa(), r = C.regimenLaboral(em.regimen);
    return r.remype && em.remype != null && ingreso < em.remype ? regimenSinRemype() : r;
  }
  function plazoAltaTexto() { var n = L.plazos.tregistroAlta; return n ? 'hasta ' + C.cuenta(n, 'día', 'días') + ' después de que empieza' : 'el mismo día que empieza a trabajar'; }
  function plazoBajaTexto() { var n = L.plazos.tregistroBaja; return n === 1 ? 'el primer día hábil después de su último día' : C.cuenta(n, 'día hábil', 'días hábiles') + ' después de su último día'; }
  function situacionEstado(t) {
    if (!activo(t)) return { t: 'Ya no trabaja desde el ' + C.fecha(t.cese), tono: 'neutro', ic: 'user-x' };
    if (C.diasHasta(t.ingreso) > 0) return { t: C.cuando(t.ingreso, 'Empieza', 'Empezó'), tono: 'neutro', ic: 'clock' };
    return { t: 'Sigue trabajando', tono: 'ok', ic: 'circle-check' };
  }
  function estadoContrato(t) {
    if (!activo(t)) return { t: 'Terminó el ' + C.fecha(t.cese), tono: 'neutro', ic: 'ban' };
    if (!t.hasta) return { t: 'No vence', tono: 'neutro', ic: 'circle-check' };
    var falta = C.diasHasta(t.hasta);
    if (falta < 0) return { t: C.cuando(t.hasta, 'Vence', 'Venció'), tono: 'error', ic: 'alert' };
    if (falta <= D.avisoFinContratoDias) return { t: falta >= 7 ? 'Vence el ' + C.fecha(t.hasta) + ', en ' + falta + ' días' : C.cuando(t.hasta, 'Vence', 'Venció'), tono: 'aviso', ic: 'calendar-clock' };
    return { t: 'Vence el ' + C.fecha(t.hasta), tono: 'neutro', ic: 'calendar' };
  }
  function limiteBaja(t) { return habilDespues(t.cese, L.plazos.tregistroBaja); }
  function diasTardeAlta(t) { return -C.diasHasta(t.ingreso) - L.plazos.tregistroAlta; }
  function estadoTregistro(t) {
    if (!activo(t)) return t.bajaTregistro === 'pendiente' ? { t: 'Falta su baja', tono: C.HOY > limiteBaja(t) ? 'error' : 'aviso', ic: 'alert' } : { t: 'Con su baja', tono: 'neutro', ic: 'circle-check' };
    if (t.tregistro === 'pendiente') return { t: 'Falta registrar', tono: diasTardeAlta(t) > 0 ? 'error' : 'aviso', ic: 'alert' };
    return { t: 'Registrado', tono: 'ok', ic: 'circle-check' };
  }
  function renovaciones(t) { return t.historial.filter(function (h) { return h.tipo === 'renovacion' && !h.anulado; }); }
  function docsDe(t, tipo) { return t.docs.filter(function (d) { return d.tipo === tipo && d.estado !== 'eliminado'; }).sort(function (a, b) { return b.fecha - a.fecha; }); }
  function docsQueTocan(t) { return D.documentosTrabajador.filter(function (d) { return !d.si || !!t[d.si]; }); }
  // El papel que vale hoy, o nada si falta
  function docListo(t, def) { var d = docsDe(t, def.id)[0]; return d && !(def.porContrato && t.faltaFirma) ? d : null; }
  function finPrueba(t) { return masMeses(t.ingreso, D.periodoPruebaMeses); }

  /* ---------- Las cuentas ---------- */
  // Lo que cuesta al año alguien con ese sueldo en un régimen. Cada parte sale de los datos de la ley:
  // doce sueldos, la salud de cada mes, las gratificaciones con su extra y la CTS (el sueldo más la
  // parte de las gratificaciones que le toca a cada mes). Las vacaciones son días pagados dentro de los doce sueldos.
  function costoAnual(reg, sueldo, hijos) {
    var t = { sueldo: sueldo, hijos: !!hijos, regimen: reg.id };
    var bruto = C.sueldoBruto(t), salud = C.aportesDe(t)[0];
    var grat = redondo(bruto * reg.gratificacion * nGrat() * (1 + reg.bono));
    var cts = redondo((bruto + bruto * reg.gratificacion * nGrat() / 12) * reg.cts);
    var anio = redondo(bruto * 12 + salud.soles * 12 + grat + cts);
    return { reg: reg, bruto: bruto, salud: salud, grat: grat, cts: cts, vacaciones: redondo(bruto * reg.vacaciones / D.cuentasLaborales.diasMes), anio: anio, mes: redondo(anio / 12) };
  }
  // Lo usan estas pantallas y lo puede usar la planilla: C.costoLaboral(régimen, sueldo, tieneHijos)
  C.costoLaboral = costoAnual;
  // Lo que le toca al dejar de trabajar: una cuenta de ejemplo que confirma el contador (propuesta).
  // Vacaciones: lo ganado desde su último aniversario. Gratificación y CTS: los meses completos del periodo en curso.
  function liquidacion(t, ultimo) {
    var reg = C.regimenLaboral(t.regimen), bruto = C.sueldoBruto(t), fin = masDias(dia0(ultimo), 1), ing = dia0(t.ingreso), l = [];
    var mv = mesesCompletos(ing, fin) % 12;
    l.push({ id: 'vacaciones', nombre: 'Vacaciones que no tomó', detalle: C.cuenta(reg.vacaciones, 'día', 'días') + ' al año, por ' + mv + ' de 12 meses',
      soles: redondo(bruto * reg.vacaciones / D.cuentasLaborales.diasMes * mv / 12) });
    if (reg.gratificacion) {
      var per = 12 / nGrat(), d = new Date(ultimo);
      var mg = Math.min(per, mesesCompletos(Math.max(ing, new Date(d.getFullYear(), Math.floor(d.getMonth() / per) * per, 1).getTime()), fin));
      l.push({ id: 'gratificacion', nombre: 'Gratificación de este periodo', detalle: mg + ' de ' + per + ' meses' + (reg.bono ? ', con su extra de ' + pct(reg.bono) : ''),
        soles: redondo(bruto * reg.gratificacion * mg / per * (1 + reg.bono)) });
    }
    if (reg.cts) {
      // El periodo de la CTS empieza el primer día del mes en que se deposita la anterior
      var cortes = [];
      L.fechas.cts.forEach(function (f) { [0, -1].forEach(function (a) { cortes.push(new Date(new Date(ultimo).getFullYear() + a, f[0], 1).getTime()); }); });
      var corte = Math.max.apply(null, cortes.filter(function (c) { return c <= dia0(ultimo); }));
      var porPeriodo = 12 / L.fechas.cts.length, mc = Math.min(porPeriodo, mesesCompletos(Math.max(ing, corte), fin));
      l.push({ id: 'cts', nombre: 'CTS de este periodo', detalle: mc + ' de ' + porPeriodo + ' meses',
        soles: redondo((bruto + bruto * reg.gratificacion * nGrat() / 12) * reg.cts * mc / 12) });
    }
    return { lineas: l, total: redondo(l.reduce(function (a, x) { return a + x.soles; }, 0)), sinExtras: !reg.gratificacion && !reg.cts };
  }
  // Lo que gana, lo que se le descuenta, lo que recibe y lo que le cuesta al negocio
  function cuentaSueldoHTML(t) {
    return '<dl class="resumen-filas">' +
      '<dt>Sueldo</dt><dd class="num">' + C.soles(t.sueldo) + '</dd>' +
      (t.hijos ? '<dt>Asignación familiar</dt><dd class="num">' + C.soles(C.asignacionFamiliar()) + '</dd>' : '') +
      C.descuentosDe(t).map(function (d) { return '<dt>' + e(d.nombre) + ' (' + pct(d.pct) + ')</dt><dd class="num">' + menos(d.soles) + '</dd>'; }).join('') +
      '<dt class="grande">Recibe en la mano</dt><dd class="grande num">' + C.soles(C.sueldoNeto(t)) + '</dd></dl>' +
      '<dl class="resumen-filas">' +
      C.aportesDe(t).map(function (a) { return '<dt>' + e(a.nombre) + (a.fijo ? ', cuota fija' : ' (' + pct(a.pct) + ')') + ': lo pone el negocio</dt><dd class="num">' + C.soles(a.soles) + '</dd>'; }).join('') +
      '<dt class="grande">Le cuesta al mes</dt><dd class="grande num">' + C.soles(C.costoDe(t)) + '</dd></dl>';
  }

  /* ---------- Lo que no puede esperar ----------
     C.avisosPersonal (personal.js) trae el T-Registro pendiente y los contratos por vencer. Aquí se suma
     la baja en el T-Registro de quien ya no trabaja. Las dos listas las usa esta pantalla y las puede usar Inicio. */
  C.avisosTrabajadores = function () {
    var l = [], sedes = misSedes();
    if (!puedeCambiar()) return l;
    S();
    C.trabajadores({ todos: true }).forEach(function (t) {
      if (sedes.indexOf(t.sede) < 0 || activo(t) || t.bajaTregistro !== 'pendiente') return;
      var limite = limiteBaja(t), tarde = C.HOY > limite;
      l.push({ id: 'baja-' + t.id, tono: tarde ? 'error' : 'aviso', icono: 'user-x', titulo: 'Dé de baja a ' + t.corto + ' en el T-Registro',
        texto: (tarde ? 'El plazo venció el ' + C.fecha(limite) + '.' : 'Tiene hasta el ' + C.fecha(limite) + '.') + ' Pasado ese día hay multa.', ruta: 'trabajador-' + t.id, boton: 'Ver' });
    });
    return l;
  };
  function tareasHTML(l, rotulo) {
    if (!l.length) return '';
    return '<section class="tarjeta-plana tareas" aria-label="' + e(rotulo) + '">' + l.map(function (a) {
      return '<div class="tarea"><span class="tarea__ico' + (a.tono ? ' tono-' + a.tono : '') + '">' + C.ic(a.icono) + '</span>' +
        '<div class="tarea__texto"><b>' + e(a.titulo) + '</b><span class="medio chico">' + e(a.texto) + '</span></div>' +
        (a.botonHTML || '<a class="btn btn-2" href="#' + e(a.ruta) + '">' + e(a.boton) + '</a>') + '</div>';
    }).join('') + '</section>';
  }

  /* ======================== La lista de trabajadores ========================
     Propuesta: no está en las olas 0 a 4. Arriba, lo que no puede esperar; para quien ve sueldos,
     cuánta gente tiene, cuánto paga y cuánto le cuesta; abajo, el régimen laboral del negocio. */
  function avatar(t) { return '<span class="avatar' + (activo(t) ? '' : ' avatar-apagado') + '">' + e(t.iniciales) + '</span>'; }
  function contratoCorto(t) {
    var est = estadoContrato(t);
    return '<div class="doble">' + e(C.tipoContrato(t.contrato).nombre) + (est.tono !== 'neutro' ? C.estadoHTML(est) : '<span>' + e(t.hasta ? est.t : 'Desde el ' + C.fecha(t.ingreso)) + '</span>') + '</div>';
  }
  function listaFiltrada() {
    return visibles().filter(function (t) { return (vista.situacion === 'activo') === activo(t) && (vista.sede === 'todas' || t.sede === vista.sede); });
  }
  function pintarCifras() {
    var caja = document.getElementById('ta-cifras');
    if (!caja) return;
    var l = visibles().filter(function (t) { return activo(t) && (vista.sede === 'todas' || t.sede === vista.sede); });
    var suma = function (fn) { return l.reduce(function (a, t) { return a + fn(t); }, 0); };
    var porSede = misSedes().map(function (s) { return [C.sede(s).nombre, l.filter(function (t) { return t.sede === s; }).length]; }).filter(function (x) { return x[1]; });
    var conTodo = suma(function (t) { return costoAnual(C.regimenLaboral(t.regimen), t.sueldo, t.hijos).mes; });
    // A quien lleva al personal se le habla de su gente; a quien solo mira las cuentas, del negocio
    var suyo = puedeCambiar();
    caja.innerHTML = '<section class="cifras" aria-label="El personal en cifras">' +
      '<div class="cifra"><span class="rotulo">' + (suyo ? 'Trabajan con usted' : 'Trabajan en el negocio') + (vista.sede === 'todas' ? '' : ' en ' + e(C.sede(vista.sede).nombre)) + '</span><b>' + C.cuenta(l.length, 'persona', 'personas') + '</b>' +
        (vista.sede === 'todas' && porSede.length > 1 ? '<span class="suave chico">' + porSede.map(function (x) { return x[1] + ' en ' + e(x[0]); }).join(', ') + '</span>' : '') + '</div>' +
      '<div class="cifra"><span class="rotulo">' + (suyo ? 'Paga en sueldos al mes' : 'Sueldos al mes') + '</span><b>' + C.soles(suma(C.sueldoBruto)) + '</b><span class="suave chico">Con la asignación familiar</span></div>' +
      '<div class="cifra"><span class="rotulo">' + (suyo ? 'Le cuesta en total al mes' : 'Costo total al mes') + '</span><b>' + C.soles(suma(C.costoDe)) + '</b><span class="suave chico">Con los aportes de salud.' + (redondo(conTodo) > redondo(suma(C.costoDe)) ? ' Con gratificaciones y CTS, ' + C.soles(conTodo) + ' en promedio' : '') + '</span></div>' +
      '</section>';
  }
  function pintarLista() {
    var caja = document.getElementById('ta-lista');
    if (!caja) return;
    var l = listaFiltrada(), siguen = vista.situacion === 'activo';
    if (!l.length) {
      caja.innerHTML = '<div class="tabla-caja">' + C.vacio(siguen
        ? { icono: 'users', titulo: vista.sede === 'todas' ? 'Todavía no tiene trabajadores' : 'Nadie trabaja en esta sede todavía', texto: 'Agregue a quien trabaja con usted: su contrato, su sueldo y sus papeles quedan en un solo lugar.',
            boton: '<button class="btn btn-2" data-accion="ta-nuevo">' + C.ic('user-plus') + 'Agregar trabajador</button>' }
        : { icono: 'user-x', titulo: 'Nadie ha dejado de trabajar', texto: 'Cuando alguien deja de trabajar con usted, su ficha y su historia quedan aquí. Nada se borra.' }) + '</div>';
      return;
    }
    caja.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr>' +
      '<th>Trabajador</th><th class="col-ancha">Sede</th><th>' + (siguen ? 'Contrato' : 'Trabajó') + '</th><th class="col-ancha">Régimen</th><th class="der">' + (siguen ? 'Sueldo' : 'Último sueldo') + '</th><th>T-Registro</th></tr></thead><tbody>' +
      l.map(function (t) {
        return '<tr class="clic" data-accion="ta-abrir" data-id="' + e(t.id) + '">' +
          '<td><div class="persona-celda">' + avatar(t) + '<div class="doble"><a class="fila-enlace" href="#trabajador-' + e(t.id) + '">' + e(t.nombre) + '</a><span>' + e(C.cargoDe(t)) + '</span></div></div></td>' +
          '<td class="col-ancha">' + e(C.sede(t.sede).nombre) + '</td>' +
          '<td>' + (siguen ? contratoCorto(t) : '<div class="doble">' + e(motivoCese(t.motivoCese).nombre) + '<span>Del ' + C.fecha(t.ingreso) + ' al ' + C.fecha(t.cese) + '</span></div>') + '</td>' +
          '<td class="col-ancha">' + e(C.regimenLaboral(t.regimen).nombre) + '</td>' +
          '<td class="der num">' + C.sueldoHTML(t) + '</td>' +
          '<td>' + C.estadoHTML(estadoTregistro(t)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + l.map(function (t) {
        var ec = estadoContrato(t), et = estadoTregistro(t);
        return '<a class="fila-movil fila-persona" href="#trabajador-' + e(t.id) + '">' + avatar(t) +
          '<b class="fila-movil__titulo">' + e(t.nombre) + '</b>' +
          '<span class="fila-movil__meta suave chico">' + e(C.cargoDe(t)) + ' en ' + e(C.sede(t.sede).nombre) + ', ' + e(minus(C.regimenLaboral(t.regimen).nombre)) + '</span>' +
          '<span class="fila-movil__meta suave chico">' + (siguen ? e(C.tipoContrato(t.contrato).nombre) + (t.hasta ? ', ' + e(minus(ec.t)) : '') : e(motivoCese(t.motivoCese).nombre) + ' el ' + C.fecha(t.cese)) + (C.veSueldoDe(t) ? '. Sueldo ' + C.soles(t.sueldo) : '') + '</span>' +
          (et.tono !== 'ok' && et.tono !== 'neutro' ? '<span class="fila-movil__estado">' + C.estadoHTML(et) + '</span>' : '') + '</a>';
      }).join('') + '</div></div>';
  }
  function regimenHTML() {
    var em = empresa(), r = C.regimenLaboral(em.regimen), gen = regimenSinRemype();
    var antes = C.trabajadores().filter(function (t) { return r.remype && em.remype != null && t.ingreso < em.remype && !C.regimenLaboral(t.regimen).remype; });
    return '<section class="tarjeta ta-regimen" aria-labelledby="t-ta-regimen">' +
      '<div class="bloque"><span class="rotulo">El régimen laboral de su negocio</span><h2 id="t-ta-regimen">' + e(r.nombre) + '</h2>' +
        '<p class="medio">' + (r.remype && em.remype != null ? 'Inscrito en el REMYPE como ' + e(minus(r.nombre)) + ' desde el ' + C.fecha(em.remype) + '. ' : 'Su negocio no está inscrito en el REMYPE. ') + e(r.texto) + '</p></div>' +
      '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>' + (r.remype && em.remype != null
          ? '<b>Inscribirse en el REMYPE antes de contratar es lo que más ahorra.</b> Usted ya está inscrito: a quien contrate hoy le toca el régimen de ' + e(minus(r.nombre)) + '.'
          : '<b>Inscríbase en el REMYPE antes de contratar.</b>') + ' Quien entra antes se queda en el ' + e(minus(gen.nombre)) + ', con todos sus pagos.' +
        (antes.length ? ' Por eso ' + e(antes.map(function (t) { return t.corto; }).join(' y ')) + (antes.length === 1 ? ' sigue' : ' siguen') + ' en el ' + e(minus(gen.nombre)) + '.' : '') + '</span></p>' +
      '</section>';
  }
  C.ruta('personal', function () {
    S();
    var puede = puedeCambiar(), veS = C.veSueldos(), sedes = misSedes();
    if (vista.sede !== 'todas' && sedes.indexOf(vista.sede) < 0) vista.sede = 'todas';
    if (veS) C.anotarSueldo(null, 'Trabajadores');
    var deSede = sedes.length < D.sedes.length;
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Trabajadores',
        bajada: puede ? 'Su gente, su contrato y lo que no puede esperar.' : deSede ? 'Las personas de ' + e(sedes.length === 1 ? 'la sede ' + C.sede(sedes[0]).nombre : 'sus sedes') + '.' : 'Quién trabaja en el negocio y con qué contrato.',
        acciones: '<button class="btn btn-2" data-accion="ta-costo">' + C.ic('calculator') + '¿Cuánto cuesta contratar?</button>' +
          '<button class="btn btn-principal" data-accion="ta-nuevo">' + C.ic('user-plus') + 'Agregar trabajador</button>' }) +
      tareasHTML(C.avisosPersonal().concat(C.avisosTrabajadores()), 'Lo que no puede esperar') +
      (veS ? '<div id="ta-cifras"></div>' : '') +
      '<div class="filtros-fila">' +
        '<div class="segmento" role="group" aria-label="Mostrar">' + [['activo', 'Siguen trabajando'], ['cesado', 'Ya no trabajan']].map(function (f) {
          return '<button aria-pressed="' + (vista.situacion === f[0]) + '" data-accion="ta-filtro" data-campo="situacion" data-valor="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
        (sedes.length > 1 ? '<div class="chips" role="group" aria-label="Sede">' + [['todas', 'Todas las sedes']].concat(sedes.map(function (s) { return [s, C.sede(s).nombre]; })).map(function (f) {
          return '<button class="chip" aria-pressed="' + (vista.sede === f[0]) + '" data-accion="ta-filtro" data-campo="sede" data-valor="' + e(f[0]) + '">' + e(f[1]) + '</button>'; }).join('') + '</div>' : '') +
      '</div>' +
      '<div id="ta-lista"></div>' +
      (puede || veS ? regimenHTML() : '') +
      '</div>';
    C.pantalla({ titulo: 'Trabajadores', activo: 'personal', html: html });
    pintarCifras(); pintarLista();
  });

  /* ======================== La ficha de un trabajador ========================
     Propuesta: no está en las olas 0 a 4. Cada quien abre la suya, solo para leer. El sueldo lo ve quien
     tiene el permiso, y queda anotado. Cada cambio de sueldo, puesto, sede o contrato es una línea
     nueva del historial con su «rige desde». */
  var ICONO_LINEA = { ingreso: 'user-plus', sueldo: 'banknote', puesto: 'tag', sede: 'store', contrato: 'file-text', renovacion: 'calendar-clock', cese: 'user-x' };
  function textoLinea(t, h) {
    var ve = C.veSueldoDe(t);
    if (h.tipo === 'ingreso') return 'Empezó como ' + minus(cargoTxt(t, h.cargo)) + ' en la sede ' + C.sede(h.sede).nombre + ', con contrato ' + minus(C.tipoContrato(h.contrato).nombre) +
      (h.hasta ? ' hasta el ' + C.fecha(h.hasta) : '') + (ve && h.sueldo ? '. Sueldo: ' + C.soles(h.sueldo) : '');
    if (h.tipo === 'sueldo') return (ve ? 'Sueldo: de ' + C.soles(h.de) + ' a ' + C.soles(h.a) : 'Cambió su sueldo') + (h.nota ? '. ' + h.nota.replace(/\.$/, '') : '');
    if (h.tipo === 'puesto') return 'Puesto: de ' + minus(cargoTxt(t, h.de)) + ' a ' + minus(cargoTxt(t, h.a));
    if (h.tipo === 'sede') return 'Sede: de ' + C.sede(h.de).nombre + ' a ' + C.sede(h.a).nombre;
    if (h.tipo === 'contrato') return 'Contrato: pasó de «' + minus(C.tipoContrato(h.de).nombre) + '» a «' + minus(C.tipoContrato(h.a).nombre) + '»';
    if (h.tipo === 'renovacion') return 'Contrato renovado hasta el ' + C.fecha(h.hasta);
    if (h.tipo === 'cese') return 'Dejó de trabajar: ' + minus(motivoCese(h.motivo).nombre);
    return '';
  }
  function programados(t, tipos) { return t.historial.filter(function (h) { return h.pendiente && !h.anulado && tipos.indexOf(h.tipo) >= 0; }); }
  function programadoHTML(t, tipos) {
    return programados(t, tipos).map(function (h) {
      return '<p class="aviso info">' + C.ic('calendar-clock', 'ic-16') + '<span><b>Desde el ' + C.fecha(h.desde) + '.</b> ' + e(textoLinea(t, h)) + '. ' +
        '<button type="button" class="enlace chico" data-accion="ta-cancelar-cambio" data-id="' + e(t.id) + '" data-n="' + t.historial.indexOf(h) + '">Cancelar este cambio</button></span></p>';
    }).join('');
  }
  // Lo que le falta a su ficha, con el botón para resolverlo
  function faltantes(t) {
    var l = [], id = e(t.id);
    var boton = function (accion, ic, txt, extra) { return '<button class="btn btn-2" data-accion="' + accion + '" data-id="' + id + '"' + (extra || '') + '>' + C.ic(ic) + txt + '</button>'; };
    if (activo(t) && t.tregistro === 'pendiente') {
      var n = diasTardeAlta(t);
      l.push({ tono: n > 0 ? 'error' : 'aviso', icono: 'alert', titulo: 'Registre a ' + t.corto + ' en el T-Registro',
        texto: (n > 0 ? 'Debió hacerse hace ' + C.cuenta(n, 'día', 'días') + '. Hágalo hoy.' : 'Se hace ' + plazoAltaTexto() + '.') + ' Sin ese registro hay multa.', botonHTML: boton('ta-tregistro', 'check', 'Ya lo registré') });
    }
    if (!activo(t) && t.bajaTregistro === 'pendiente') {
      var lim = limiteBaja(t), tarde = C.HOY > lim;
      l.push({ tono: tarde ? 'error' : 'aviso', icono: 'user-x', titulo: 'Dé de baja a ' + t.corto + ' en el T-Registro',
        texto: (tarde ? 'El plazo venció el ' + C.fecha(lim) + '.' : 'Tiene hasta el ' + C.fecha(lim) + ': ' + plazoBajaTexto() + '.') + ' Pasado ese día hay multa.', botonHTML: boton('ta-baja', 'check', 'Ya di la baja') });
    }
    var falta = activo(t) && t.hasta ? C.diasHasta(t.hasta) : null;
    if (falta != null && falta <= D.avisoFinContratoDias) {
      l.push({ tono: falta < 0 ? 'error' : 'aviso', icono: 'calendar-clock', titulo: 'Su contrato ' + (falta < 0 ? 'venció' : 'vence pronto'),
        texto: C.cuando(t.hasta, 'Vence', 'Venció') + '. Decida si lo renueva o si termina ese día.', botonHTML: boton('ta-renovar', 'calendar-clock', 'Renovar') });
    }
    if (activo(t)) docsQueTocan(t).forEach(function (def) {
      if (docListo(t, def)) return;
      l.push({ tono: '', icono: 'file-text', titulo: 'Falta: ' + minus(def.nombre), texto: def.porContrato && docsDe(t, def.id).length ? 'Falta el de su último contrato o renovación.' : def.texto,
        botonHTML: boton('ta-adjuntar', 'upload', 'Adjuntar', ' data-doc="' + def.id + '"') });
    });
    // Sin PIN para marcar (EX-27), no hay PIN que darle
    if (activo(t) && t.pin === 'pendiente' && C.conPin('asistencia')) {
      l.push({ tono: '', icono: 'key-round', titulo: 'Dele su PIN para marcar asistencia', texto: 'Con su PIN marca su entrada y su salida en la tienda.', botonHTML: boton('ta-pin', 'check', 'Ya se lo di') });
    }
    return l;
  }
  function datosHTML(t, todo) {
    var m = t.cuenta ? C.miembro(t.id) : null, doc = D.documentoTrabajador, empezo = C.diasHasta(t.ingreso);
    var sistema = !t.cuenta || !m ? 'No entra al sistema. Igual marca su asistencia y recibe su boleta.'
      : m.situacion === 'activa' ? 'Entra con su cuenta, como ' + C.nombreRol(m.rol, m.id).toLowerCase() + '.' : 'Tiene una cuenta, pero hoy no está activa.';
    return '<section class="tarjeta bloque" aria-labelledby="t-ta-datos"><h2 id="t-ta-datos">Sus datos</h2><dl class="resumen-filas resumen-izq">' +
      '<dt>' + e(doc.nombre) + '</dt><dd class="mono">' + e(todo ? t.doc : '•••• ' + String(t.doc).slice(-4)) + '</dd>' +
      '<dt>Celular</dt><dd>' + (t.celular ? e(t.celular) : C.falta) + '</dd>' +
      '<dt>Puesto</dt><dd>' + e(C.cargoDe(t)) + '</dd>' +
      '<dt>Sede</dt><dd>' + e(C.sede(t.sede).nombre) + '</dd>' +
      '<dt>' + (empezo > 0 ? 'Empieza' : 'Empezó') + '</dt><dd>' + C.fecha(t.ingreso) + (empezo < 0 ? '. ' + (activo(t) ? 'Lleva ' : 'Trabajó ') + e(lapso(t.ingreso, activo(t) ? C.HOY : t.cese)) + (!activo(t) ? '' : puedeCambiar() && !esMio(t) ? ' con usted' : ' en el negocio') : '') + '</dd>' +
      '<dt>En el sistema</dt><dd>' + e(sistema) + (m && !C.rutaSinPermiso('equipo') ? ' <a href="#persona-' + e(t.id) + '">Ver su cuenta</a>' : '') + '</dd></dl>' +
      // Los datos propios del negocio («Campos a su medida», personalizar.js), para quien ve todos sus datos
      (todo && C.camposFichaHTML ? C.camposFichaHTML('trabajador', t.id, { soloVer: !C.yoPuedo('personal') }) : '') +
      programadoHTML(t, ['puesto', 'sede']) + '</section>';
  }
  function contratoHTML(t) {
    var tc = C.tipoContrato(t.contrato), reg = C.regimenLaboral(t.regimen), ren = renovaciones(t), em = empresa(), fin = finPrueba(t);
    var antesRemype = !reg.remype && C.regimenLaboral(em.regimen).remype && em.remype != null && t.ingreso < em.remype;
    return '<section class="tarjeta bloque" aria-labelledby="t-ta-contrato"><h2 id="t-ta-contrato">Contrato</h2><dl class="resumen-filas resumen-izq">' +
      '<dt>Tipo</dt><dd>' + e(tc.nombre) + '<br><span class="suave">' + e(tc.texto) + '</span></dd>' +
      '<dt>Desde</dt><dd>' + C.fecha(t.ingreso) + '</dd>' +
      '<dt>Hasta</dt><dd>' + (activo(t) && t.hasta ? C.estadoHTML(estadoContrato(t)) : activo(t) ? 'Sin fecha de fin' : C.fecha(t.cese) + '. ' + e(motivoCese(t.motivoCese).nombre) + '.') + '</dd>' +
      '<dt>Renovaciones</dt><dd>' + (ren.length ? ren.length + ': ' + ren.map(function (h) { return 'el ' + C.fecha(h.desde) + ', hasta el ' + C.fecha(h.hasta); }).join('; ') : 'Ninguna') + '</dd>' +
      '<dt>Régimen</dt><dd>' + e(reg.nombre) + '<br><span class="suave">' + e(reg.texto) + (antesRemype ? ' Entró antes de que su negocio se inscribiera en el REMYPE, el ' + C.fecha(em.remype) + ': por eso sigue en este régimen.' : '') + '</span></dd>' +
      (activo(t) && fin > C.HOY ? '<dt>Periodo de prueba</dt><dd>Hasta el ' + C.fecha(fin) + ' ' + PROP + '</dd>' : '') +
      '</dl></section>';
  }
  function tregistroHTML(t) {
    var id = e(t.id), alta = t.tregistro === 'listo';
    var fila = function (titulo, nota, est, boton) {
      return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + titulo + '</b><span class="suave chico">' + nota + '</span></span><span class="fila-ajuste__fin">' + C.estadoHTML(est) + boton + '</span></div>';
    };
    return '<section class="tarjeta bloque" aria-labelledby="t-ta-treg"><h2 id="t-ta-treg">T-Registro</h2><div class="lista-simple">' +
      fila('Su alta', alta ? 'Registrado el ' + C.fecha(t.tregistroFecha || t.ingreso) + '.' : 'Se registra ' + e(plazoAltaTexto()) + '.',
        alta ? { t: 'Registrado', tono: 'ok', ic: 'circle-check' } : { t: 'Falta registrar', tono: diasTardeAlta(t) > 0 ? 'error' : 'aviso', ic: 'alert' },
        alta || !activo(t) ? '' : '<button class="btn btn-2" data-accion="ta-tregistro" data-id="' + id + '">' + C.ic('check') + 'Ya lo registré</button>') +
      (activo(t) ? '' : fila('Su baja', t.bajaTregistro === 'listo' ? 'Dada el ' + C.fecha(t.bajaFecha || t.cese) + '.' : 'Se da ' + e(plazoBajaTexto()) + ': hasta el ' + C.fecha(limiteBaja(t)) + '.',
        estadoTregistro(t), t.bajaTregistro === 'listo' ? '' : '<button class="btn btn-2" data-accion="ta-baja" data-id="' + id + '">' + C.ic('check') + 'Ya di la baja</button>')) +
      '</div><p class="campo__nota">El T-Registro se llena en la página de SUNAT. Aquí queda anotado que ya lo hizo, y cuándo.</p></section>';
  }
  function documentosHTML(t) {
    return '<section class="tarjeta bloque" aria-labelledby="t-ta-docs"><div class="bloque__enc"><h2 id="t-ta-docs">Documentos</h2>' + PROP + '</div><div class="lista-simple">' +
      docsQueTocan(t).map(function (def) {
        var d = docListo(t, def), antes = docsDe(t, def.id).length - (d ? 1 : 0), attrs = ' data-id="' + e(t.id) + '" data-doc="' + def.id + '"';
        return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('file-text') + '</span><span class="fila-ajuste__texto"><b>' + e(def.nombre) + '</b>' +
          '<span class="suave chico">' + (d ? e(d.archivo) + ', del ' + C.fecha(d.fecha) : e(def.texto)) + (antes > 0 ? (d ? '. Hay ' : ' Falta el último. Hay ') + C.cuenta(antes, 'anterior guardado', 'anteriores guardados') + '.' : '') + '</span></span>' +
          '<span class="fila-ajuste__fin">' + C.estadoHTML(d ? { t: 'Listo', tono: 'ok', ic: 'circle-check' } : { t: 'Falta', tono: 'aviso', ic: 'clock' }) +
          (d ? '<button type="button" class="enlace chico" data-accion="ta-quitar-doc"' + attrs + '>Quitar</button>' : activo(t) ? '<button class="btn btn-2" data-accion="ta-adjuntar"' + attrs + '>' + C.ic('upload') + 'Adjuntar</button>' : '') + '</span></div>';
      }).join('') + '</div><p class="campo__nota">En la maqueta el archivo es de ejemplo. Un papel que se quita no se borra: deja de valer.</p></section>';
  }
  function liquidacionFilas(q) {
    return '<dl class="resumen-filas">' + q.lineas.map(function (x) {
      return '<dt>' + e(x.nombre) + '<br><span class="suave">' + e(x.detalle) + '</span></dt><dd class="num">' + C.soles(x.soles) + '</dd>'; }).join('') +
      '<dt class="grande">Le toca</dt><dd class="grande num">' + C.soles(q.total) + '</dd></dl>';
  }
  function sueldoFichaHTML(t) {
    if (!C.veSueldoDe(t)) {
      return '<section class="tarjeta bloque" aria-labelledby="t-ta-sueldo"><h2 id="t-ta-sueldo">Sueldo</h2><p class="aviso info">' + C.ic('lock', 'ic-16') +
        '<span>El sueldo de cada persona lo ve quien tiene el permiso «' + e(C.permisoDef('ver-sueldos').t) + '».</span></p></section>';
    }
    C.anotarSueldo(t, 'Ficha del trabajador');
    var reg = C.regimenLaboral(t.regimen), k = costoAnual(reg, t.sueldo, t.hijos), cobra = medioSueldo(t.cobra);
    return '<section class="tarjeta bloque" aria-labelledby="t-ta-sueldo"><div class="bloque__enc"><h2 id="t-ta-sueldo">' + (activo(t) ? 'Sueldo' : 'Su último sueldo') + '</h2>' +
        (C.quienVioHTML ? C.quienVioHTML('sueldo', t.id, 'Quién vio su sueldo') : '') + '</div>' +
      cuentaSueldoHTML(t) + programadoHTML(t, ['sueldo']) +
      '<p class="campo__nota">' + (reg.gratificacion || reg.cts ? 'En el ' + e(minus(reg.nombre)) + ' además paga gratificaciones y CTS: con eso le cuesta ' + C.soles(k.mes) + ' al mes en promedio. ' : '') +
        'Cómo cobra: ' + e(cobra.nombre) + '. ' + e(L.aviso) + '</p></section>';
  }
  function liquidacionHTML(t) {
    if (activo(t) || !t.liquidacion || !C.veSueldoDe(t)) return '';
    return '<section class="tarjeta bloque" aria-labelledby="t-ta-liq"><div class="bloque__enc"><h2 id="t-ta-liq">Su liquidación</h2>' + PROP + '</div>' + liquidacionFilas(t.liquidacion) +
      '<p class="campo__nota">Es una cuenta de ejemplo: la confirma su contador antes de pagarla.</p></section>';
  }
  function pensionHTML(t) {
    var p = pension(t.pension), c = (p.comisiones || []).find(function (x) { return x.id === t.comision; });
    var total = C.descuentosDe(t).reduce(function (a, x) { return a + x.soles; }, 0);
    return '<section class="tarjeta bloque" aria-labelledby="t-ta-pension"><h2 id="t-ta-pension">Pensión</h2><dl class="resumen-filas resumen-izq">' +
      '<dt>Sistema</dt><dd>' + e(p.nombre) + '<br><span class="suave">' + e(p.texto) + '</span></dd>' +
      (c ? '<dt>Comisión</dt><dd>' + e(c.nombre) + '<br><span class="suave">' + e(c.texto) + '</span></dd>' : '') +
      (C.veSueldoDe(t) ? '<dt>Se le descuenta</dt><dd>' + C.soles(total) + ' al mes</dd>' : '') + '</dl>' +
      (p.comisiones ? '<p class="campo__nota">Lo que se le descuenta se paga a su AFP a más tardar el día hábil ' + L.plazos.afpDiaHabil + ' del mes siguiente.</p>' : '') + '</section>';
  }
  function historialHTML(t) {
    var l = t.historial.map(function (h, i) { return { h: h, i: i }; }).sort(function (a, b) { return b.h.desde - a.h.desde || b.i - a.i; });
    return '<section class="tarjeta bloque" aria-labelledby="t-ta-hist"><h2 id="t-ta-hist">Historial</h2><ol class="ta-historia">' + l.map(function (x) {
      var h = x.h, otroDia = C.diasHasta(h.anotado) !== C.diasHasta(h.desde);
      return '<li' + (h.anulado ? ' class="ta-anulada"' : '') + '>' + C.ic(ICONO_LINEA[h.tipo] || 'history', 'ic-16') + '<span><b>' + e(textoLinea(t, h)) + '</b>' +
        '<span class="suave chico">' + (h.anulado ? 'Se canceló antes de empezar. Iba a regir desde el ' : h.pendiente ? 'Programado: rige desde el ' : 'Rige desde el ') + C.fecha(h.desde) + '.' +
        (h.quien ? ' Lo anotó ' + e(C.persona(h.quien).nombre) + (otroDia ? ' el ' + C.fecha(h.anotado) : '') + '.' : '') + '</span></span></li>';
    }).join('') + '</ol><p class="campo__nota">Cada cambio es una línea nueva. Lo anterior no se borra ni se pisa.</p></section>';
  }
  // Su asistencia, sus vacaciones y sus boletas, solo si quien mira abre esas pantallas (C.abre): que existan, que el
  // plan las traiga, que el negocio las tenga prendidas y que su rol lo deje entrar. Lo que el plan no trae no se
  // ofrece ni lleva candado (cambio del 8-dic-2026). Si no queda ninguna, el bloque no sale
  function enlacesHTML(t) {
    var l = [['asistencia', 'clock', 'Asistencia'], ['vacaciones', 'calendar-clock', 'Vacaciones y permisos'], ['planilla', 'banknote', 'Boletas de pago'],
      ['contrato-' + t.id, 'file-text', 'Contrato y documentos'], ['adelantos', 'hand-coins', 'Adelantos y préstamos']]
      .filter(function (x) { return C.abre(x[0]); });
    if (!l.length) return '';
    return '<section class="tarjeta bloque" aria-labelledby="t-ta-mas"><h2 id="t-ta-mas">Más de ' + e(t.corto) + '</h2><div class="opciones">' + l.map(function (x) {
      return '<a class="opcion" href="#' + x[0] + '">' + C.ic(x[1]) + '<span>' + e(x[2]) + '</span></a>'; }).join('') + '</div></section>';
  }
  C.ruta(/^trabajador-(.+)$/, function (id) {
    S();
    var t = id === 'yo' ? C.miTrabajador() : C.trabajador(id);
    if (id === 'yo' && !t) {
      C.pantalla({ titulo: 'Mi ficha', activo: 'personal', html: '<div class="pagina">' + C.encabezado({ volver: ['inicio', 'Inicio'], titulo: 'Mi ficha' }) +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'user', titulo: 'Usted no está en la lista de trabajadores', texto: 'Aquí ve su contrato y su sueldo quien trabaja en el negocio con un contrato.' }) + '</div></div>' });
      return;
    }
    if (!t || t.estado === 'eliminado') { C.rutas['no-existe'](); return; }
    // Cada quien abre su ficha. La de otro, quien lleva al personal, revisa la asistencia o ve los sueldos; y solo la de su gente
    if (!veFicha(t)) {
      C.pantallaSinPermiso(PIDE, { titulo: 'Trabajador', activo: 'personal', volver: veLista() ? ['personal', 'Trabajadores'] : null,
        texto: veLista() ? 'Usted ve a las personas de sus sedes.' : 'Su ficha sí la puede ver.',
        boton: veLista() ? ['personal', 'Ver los trabajadores'] : C.miTrabajador() ? ['trabajador-yo', 'Ver mi ficha'] : null });
      return;
    }
    var mio = esMio(t), todo = veTodo(t), puede = puedeCambiar();
    var html = '<div class="pagina">' +
      C.encabezado({ volver: veLista() ? ['personal', 'Trabajadores'] : ['inicio', 'Inicio'], tituloHTML: e(t.nombre) + (mio ? ' <span class="suave">(usted)</span>' : ''),
        acciones: '<button class="btn-ico btn-mas" data-accion="ta-menu" data-id="' + e(t.id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>',
        bajada: C.estadoHTML(situacionEstado(t)) + '<span class="ta-bajada">' + e(C.cargoDe(t)) + ' en la sede ' + e(C.sede(t.sede).nombre) + '.</span>' }) +
      // Lo que falta, con su botón, para quien lleva al personal; los demás lo ven en cada sección
      (puede ? tareasHTML(faltantes(t), 'Lo que falta') : '') +
      '<div class="dos-col dos-col-par"><div class="bloque">' +
        datosHTML(t, todo) + contratoHTML(t) + (todo ? tregistroHTML(t) + documentosHTML(t) : '') +
      '</div><div class="bloque">' +
        sueldoFichaHTML(t) + liquidacionHTML(t) + (todo ? pensionHTML(t) : '') + historialHTML(t) + enlacesHTML(t) +
      '</div></div></div>';
    C.pantalla({ titulo: t.nombre, activo: 'personal', html: html });
  });

  /* ---------- Los cambios: puesto o sede, sueldo, contrato y dejar de trabajar ----------
     Propuesta. Cada uno deja su línea en el historial y se puede deshacer. */
  function campoDesde(id, t) {
    return '<div class="campo"><label for="' + id + '">Rige desde</label><input class="control control-auto" type="date" id="' + id + '" value="' + aISO(Math.max(C.HOY, t.ingreso)) + '" min="' + aISO(t.ingreso) + '" max="' + aISO(masDias(C.HOY, D.personalDiasAdelante)) + '">' +
      '<span class="campo__nota">Si pone un día que todavía no llega, el cambio queda programado.</span><div id="' + id + '-error" class="campo__msg"></div></div>';
  }
  function leerDesde(el, id, t) {
    var ms = deISO(el.querySelector('#' + id).value, '09:00'), err = '';
    if (isNaN(ms)) err = 'Elija desde qué día rige.';
    else if (dia0(ms) < dia0(t.ingreso)) err = 'No puede regir antes del día en que empezó, el ' + C.fecha(t.ingreso) + '.';
    else if (C.diasHasta(ms) > D.personalDiasAdelante) err = 'Elija un día dentro de los próximos ' + D.personalDiasAdelante + ' días.';
    el.querySelector('#' + id + '-error').innerHTML = err ? errorCampo(err) : '';
    return err ? null : ms;
  }
  // Anota las líneas y, si ya rigen, cambia la ficha. «lineas»: [{ tipo, datos, cambios }]
  function registrarCambio(t, lineas, desde, texto) {
    var antes = C.copia(t), futuro = dia0(desde) > C.HOY;
    lineas.forEach(function (l) {
      t.historial.push(linea(l.tipo, desde, Object.assign({}, l.datos, futuro ? { pendiente: true, cambios: l.cambios } : {}), yo(), C.ahora()));
      if (!futuro) Object.assign(t, l.cambios);
    });
    C.cerrarTodo(); refrescar();
    C.aviso(texto + (futuro ? ' Empieza el ' + C.fecha(desde) + '.' : ''), { boton: 'Deshacer', fn: function () { restaurar(t, antes); refrescar(); } });
  }
  function panelPuesto(t) {
    var sede = t.sede;
    C.panel({
      titulo: 'Puesto y sede de ' + t.corto,
      html: '<div class="campo"><label for="ta-p-cargo">Puesto</label><select class="control" id="ta-p-cargo">' +
          cargos().map(function (c) { return '<option value="' + e(c) + '"' + (c === t.cargo ? ' selected' : '') + '>' + e(cargoTxt(t, c)) + '</option>'; }).join('') + '<option value="">Otro puesto</option></select>' +
          '<input class="control" id="ta-p-otro" maxlength="40" placeholder="Escriba el puesto" aria-label="Otro puesto" hidden><div id="ta-p-cargo-error" class="campo__msg"></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-ta-p-sede">Sede</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-ta-p-sede" id="ta-p-sede">' +
          D.sedes.map(function (s) { return '<button type="button" role="radio" aria-checked="' + (s.id === sede) + '" data-valor="' + s.id + '">' + C.ic('store', 'ic-16') + e(s.nombre) + '</button>'; }).join('') + '</div></div>' +
        campoDesde('ta-p-desde', t) +
        '<p class="campo__nota">Lo de antes queda en su historial.</p><div id="ta-p-error" aria-live="polite"></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ta-p-ok">' + C.ic('check') + 'Guardar el cambio</button>',
      alMontar: function (el) {
        var sel = el.querySelector('#ta-p-cargo'), otro = el.querySelector('#ta-p-otro'), grupo = el.querySelector('#ta-p-sede');
        sel.addEventListener('change', function () { otro.hidden = sel.value !== ''; if (!otro.hidden) otro.focus(); });
        grupo.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-valor]'); if (!b) return;
          sede = b.dataset.valor;
          grupo.querySelectorAll('[data-valor]').forEach(function (k) { k.setAttribute('aria-checked', String(k === b)); });
        });
        el.querySelector('#ta-p-ok').addEventListener('click', function () {
          var cargo = sel.value || otro.value.trim().replace(/\s+/g, ' '), lineas = [];
          el.querySelector('#ta-p-cargo-error').innerHTML = cargo.length < 2 ? errorCampo('Escriba el puesto.') : '';
          if (cargo.length < 2) { otro.focus(); return; }
          var desde = leerDesde(el, 'ta-p-desde', t);
          if (desde == null) return;
          if (cargo !== t.cargo) lineas.push({ tipo: 'puesto', datos: { de: t.cargo, a: cargo }, cambios: { cargo: cargo } });
          if (sede !== t.sede) lineas.push({ tipo: 'sede', datos: { de: t.sede, a: sede }, cambios: { sede: sede } });
          el.querySelector('#ta-p-error').innerHTML = lineas.length ? '' : avisoError('Es el mismo puesto y la misma sede de hoy. Cambie uno de los dos.');
          if (!lineas.length) return;
          registrarCambio(t, lineas, desde, 'Listo: ' + t.corto + ' ' + (dia0(desde) > C.HOY ? 'pasará a ser ' : 'es ') + minus(cargoTxt(t, cargo)) + ' en ' + C.sede(sede).nombre + '.');
        });
      }
    });
  }
  // Si a ese contrato le rige el sueldo mínimo completo y el sueldo queda por debajo, lo dice
  function bajoMinimo(contrato, monto) {
    return !C.tipoContrato(contrato).jornadaParcial && monto < C.rmv() ? 'En jornada completa no se paga menos que el sueldo mínimo: ' + C.soles(C.rmv()) + '.' : '';
  }
  function panelSueldo(t) {
    C.panel({
      titulo: 'Sueldo de ' + t.corto,
      html: '<p class="medio">Hoy gana <b class="peso num">' + C.soles(t.sueldo) + '</b> al mes' + (t.hijos ? ', más ' + C.soles(C.asignacionFamiliar()) + ' de asignación familiar' : '') + '.</p>' +
        '<div class="campo"><label for="ta-s-monto">Sueldo nuevo</label><input class="control control-monto" id="ta-s-monto" inputmode="decimal" autocomplete="off" data-foco placeholder="' + e(C.soles(t.sueldo)) + '">' +
          '<div id="ta-s-monto-error" class="campo__msg"></div></div>' +
        campoDesde('ta-s-desde', t) +
        '<div id="ta-s-cuenta" class="bloque" aria-live="polite"></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ta-s-ok">' + C.ic('check') + 'Guardar el sueldo</button>',
      alMontar: function (el) {
        var inp = el.querySelector('#ta-s-monto'), caja = el.querySelector('#ta-s-cuenta');
        inp.addEventListener('input', function () {
          var m = C.leerMonto(inp.value);
          if (!(m > 0)) { caja.innerHTML = ''; return; }
          var n = Object.assign({}, t, { sueldo: m });
          caja.innerHTML = '<div class="tarjeta-plana ta-caja"><dl class="resumen-filas">' +
            '<dt>Recibe en la mano<br><span class="suave">Hoy, ' + C.soles(C.sueldoNeto(t)) + '</span></dt><dd class="num">' + C.soles(C.sueldoNeto(n)) + '</dd>' +
            '<dt>A usted le cuesta al mes<br><span class="suave">Hoy, ' + C.soles(C.costoDe(t)) + '</span></dt><dd class="num">' + C.soles(C.costoDe(n)) + '</dd></dl></div>' +
            (m < t.sueldo ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Para bajar un sueldo hace falta el acuerdo por escrito del trabajador. Véalo antes con su contador.</span></p>' : '');
        });
        el.querySelector('#ta-s-ok').addEventListener('click', function () {
          var m = redondo(C.leerMonto(inp.value)), err = !(m > 0) ? 'Escriba el sueldo nuevo.' : m === t.sueldo ? 'Es el mismo sueldo de hoy.' : bajoMinimo(t.contrato, m);
          el.querySelector('#ta-s-monto-error').innerHTML = err ? errorCampo(err) : '';
          inp.setAttribute('aria-invalid', String(!!err));
          if (err) { inp.focus(); return; }
          var desde = leerDesde(el, 'ta-s-desde', t);
          if (desde == null) return;
          registrarCambio(t, [{ tipo: 'sueldo', datos: { de: t.sueldo, a: m }, cambios: { sueldo: m } }], desde, 'Listo: el sueldo de ' + t.corto + ' ' + (dia0(desde) > C.HOY ? 'será' : 'es') + ' ' + C.soles(m) + '.');
        });
      }
    });
  }
  function textoMeses(n) { return n % 12 ? C.cuenta(n, 'mes', 'meses') : C.cuenta(n / 12, 'año', 'años'); }
  function panelRenovar(t) {
    var tc = C.tipoContrato(t.contrato), sinFin = D.tiposContrato.find(function (c) { return !c.conFin; }), n = renovaciones(t).length;
    if (!tc.conFin || !t.hasta) { C.aviso('Su contrato no tiene fecha de fin: no hace falta renovarlo.', { icono: 'info' }); return; }
    var est = { plazo: String(tc.mesesSugeridos || D.plazosContrato[0]) };
    var nueva = function (el) { return est.plazo === 'sin' ? null : est.plazo === 'otra' ? deISO(el.querySelector('#ta-r-fecha').value, '18:00') : masMeses(t.hasta, +est.plazo); };
    C.panel({
      titulo: 'Renovar el contrato de ' + t.corto,
      html: '<p class="medio">Su contrato ' + e(minus(tc.nombre)) + ' ' + (C.diasHasta(t.hasta) < 0 ? 'venció' : 'vence') + ' el <b class="peso">' + C.fecha(t.hasta) + '</b>. ' + (n ? 'Lleva ' + C.cuenta(n, 'renovación', 'renovaciones') + '.' : 'Todavía no se ha renovado.') + '</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-ta-r">¿Hasta cuándo lo renueva?</span><div class="chips" role="group" aria-labelledby="r-ta-r" id="ta-r-plazo">' +
          D.plazosContrato.map(function (m) { return '<button type="button" class="chip" aria-pressed="' + (String(m) === est.plazo) + '" data-valor="' + m + '">' + e(textoMeses(m)) + ' más</button>'; }).join('') +
          '<button type="button" class="chip" aria-pressed="false" data-valor="otra">Otra fecha</button>' +
          (sinFin ? '<button type="button" class="chip" aria-pressed="false" data-valor="sin">' + e(sinFin.nombre) + '</button>' : '') + '</div>' +
          '<input class="control control-auto" type="date" id="ta-r-fecha" aria-label="Nueva fecha de fin" min="' + aISO(masDias(t.hasta, 1)) + '" value="' + aISO(masMeses(t.hasta, D.plazosContrato[0])) + '" hidden>' +
          '<span class="campo__nota" id="ta-r-nota"></span><div id="ta-r-error" class="campo__msg"></div></div>' +
        '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Firme la renovación antes de que venza. Si la persona sigue trabajando con el contrato vencido, pasa a ser un contrato sin fecha de fin. Confírmelo con su contador.</span></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ta-r-ok">' + C.ic('check') + 'Renovar</button>',
      alMontar: function (el) {
        var grupo = el.querySelector('#ta-r-plazo'), fecha = el.querySelector('#ta-r-fecha'), nota = el.querySelector('#ta-r-nota');
        function pintar() {
          grupo.querySelectorAll('[data-valor]').forEach(function (k) { k.setAttribute('aria-pressed', String(k.dataset.valor === est.plazo)); });
          fecha.hidden = est.plazo !== 'otra';
          var f = nueva(el);
          nota.textContent = est.plazo === 'sin' ? 'Deja de tener fecha de fin. ' + sinFin.texto : isNaN(f) ? '' : 'Termina el ' + C.fecha(f) + '. Le avisamos ' + D.avisoFinContratoDias + ' días antes.';
        }
        grupo.addEventListener('click', function (ev) { var b = ev.target.closest('[data-valor]'); if (b) { est.plazo = b.dataset.valor; pintar(); if (!fecha.hidden) fecha.focus(); } });
        fecha.addEventListener('change', pintar);
        pintar();
        el.querySelector('#ta-r-ok').addEventListener('click', function () {
          var f = nueva(el), err = f != null && (isNaN(f) || f <= t.hasta) ? 'Elija un día después del ' + C.fecha(t.hasta) + '.' : '';
          el.querySelector('#ta-r-error').innerHTML = err ? errorCampo(err) : '';
          if (err) return;
          var antes = C.copia(t);
          if (f == null) { t.historial.push(linea('contrato', C.ahora(), { de: t.contrato, a: sinFin.id }, yo())); t.contrato = sinFin.id; t.hasta = null; }
          else { t.historial.push(linea('renovacion', C.ahora(), { hasta: f }, yo())); t.hasta = f; }
          t.faltaFirma = true;
          C.cerrarTodo(); refrescar();
          C.aviso((f == null ? 'El contrato de ' + t.corto + ' ya no tiene fecha de fin.' : 'El contrato de ' + t.corto + ' quedó renovado hasta el ' + C.fecha(f) + '.') + ' Falta adjuntar el papel firmado.',
            { icono: 'calendar-clock', boton: 'Deshacer', fn: function () { restaurar(t, antes); refrescar(); } });
        });
      }
    });
  }
  function panelCese(t) {
    var est = { motivo: '' }, m = t.cuenta ? C.miembro(t.id) : null;
    C.panel({
      titulo: t.corto + ' dejó de trabajar',
      html: '<div class="campo"><span class="campo__rotulo" id="r-ta-c-motivo">¿Por qué?</span><div class="opciones" role="radiogroup" aria-labelledby="r-ta-c-motivo" id="ta-c-motivo">' +
          D.motivosCese.map(function (x) { return '<button type="button" class="opcion" role="radio" aria-checked="false" data-valor="' + e(x.id) + '">' + e(x.nombre) + '</button>'; }).join('') + '</div>' +
          '<div id="ta-c-consulte" aria-live="polite"></div><div id="ta-c-motivo-error" class="campo__msg"></div></div>' +
        '<div class="campo"><label for="ta-c-dia">Su último día de trabajo</label><input class="control control-auto" type="date" id="ta-c-dia" value="' + aISO(C.HOY) + '" min="' + aISO(Math.min(t.ingreso, C.HOY)) + '" max="' + aISO(C.HOY) + '">' +
          '<span class="campo__nota">Se registra cuando ya pasó. Si todavía no es su último día, vuelva ese día.</span><div id="ta-c-dia-error" class="campo__msg"></div></div>' +
        '<div id="ta-c-liq" class="bloque"></div>' +
        (m && m.situacion === 'activa' ? '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>' + e(t.corto) + ' entra al sistema con su cuenta. Su acceso no se corta aquí: dele de baja en «Su equipo».</span></p>' : ''),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ta-c-ok">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        var grupo = el.querySelector('#ta-c-motivo'), dia = el.querySelector('#ta-c-dia'), caja = el.querySelector('#ta-c-liq');
        function ultimo() { var ms = deISO(dia.value, '18:00'); return isNaN(ms) || dia0(ms) > C.HOY || dia0(ms) < Math.min(dia0(t.ingreso), C.HOY) ? null : ms; }
        function pintar() {
          var ms = ultimo();
          if (ms == null) { caja.innerHTML = ''; return; }
          var q = liquidacion(t, ms), lim = habilDespues(ms, L.plazos.tregistroBaja);
          caja.innerHTML = '<section class="tarjeta-plana ta-caja bloque" aria-labelledby="t-ta-c-liq"><div class="bloque__enc"><h3 id="t-ta-c-liq">Liquidación de ejemplo</h3>' + PROP + '</div>' +
              (C.veSueldoDe(t) ? liquidacionFilas(q) : '<p class="medio chico">Los montos los ve quien tiene el permiso «' + e(C.permisoDef('ver-sueldos').t) + '».</p>') +
              '<p class="campo__nota">' + (q.sinExtras ? 'En el régimen de ' + e(minus(C.regimenLaboral(t.regimen).nombre)) + ' no hay gratificación ni CTS. ' : '') +
                'La confirma su contador y se paga dentro de las ' + D.cuentasLaborales.liquidacionHoras + ' horas después de su último día. El sueldo de sus últimos días va en la planilla del mes. Si le quedan vacaciones de años anteriores, se suman.</p></section>' +
            '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>Dé su baja en el T-Registro a más tardar el ' + e(minus(C.fechaLarga(lim))) + '.</b> Es ' + e(plazoBajaTexto()) + '. Pasado ese día hay multa.</span></p>';
        }
        grupo.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-valor]'); if (!b) return;
          est.motivo = b.dataset.valor;
          grupo.querySelectorAll('[data-valor]').forEach(function (k) { k.setAttribute('aria-checked', String(k === b)); });
          var mot = motivoCese(est.motivo);
          el.querySelector('#ta-c-consulte').innerHTML = mot.consulte ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>' + e(mot.consulte) + '</span></p>' : '';
          el.querySelector('#ta-c-motivo-error').innerHTML = '';
        });
        dia.addEventListener('change', pintar);
        pintar();
        el.querySelector('#ta-c-ok').addEventListener('click', function () {
          var ms = ultimo();
          el.querySelector('#ta-c-motivo-error').innerHTML = est.motivo ? '' : errorCampo('Elija por qué dejó de trabajar.');
          el.querySelector('#ta-c-dia-error').innerHTML = ms == null ? errorCampo(dia0(t.ingreso) < C.HOY ? 'Elija su último día: entre el ' + C.fecha(t.ingreso) + ' y hoy.' : 'Elija su último día. No puede ser después de hoy.') : '';
          if (!est.motivo || ms == null) return;
          var antes = C.copia(t), q = liquidacion(t, ms);
          // Lo que estaba programado para después ya no empieza
          t.historial.forEach(function (h) { if (h.pendiente && !h.anulado) h.anulado = true; });
          t.historial.push(linea('cese', ms, { motivo: est.motivo }, yo(), C.ahora()));
          Object.assign(t, { situacion: 'cesado', cese: ms, motivoCese: est.motivo, bajaTregistro: 'pendiente', bajaFecha: null, liquidacion: { lineas: q.lineas, total: q.total, estado: 'propuesta' } });
          C.cerrarTodo(); refrescar();
          C.aviso(t.corto + ' quedó como «Ya no trabaja». Falta su baja en el T-Registro.', { icono: 'user-x', boton: 'Deshacer', fn: function () { restaurar(t, antes); refrescar(); } });
        });
      }
    });
  }
  // «Ya lo registré» y «Ya di la baja»: se anota qué día se hizo
  function pedirFecha(o) {
    var el = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">' + e(o.titulo) + '</h2><p class="medio">' + e(o.texto) + '</p>' +
      '<div class="campo"><label for="ta-f-dia">' + e(o.rotulo) + '</label><input class="control control-auto" type="date" id="ta-f-dia" value="' + aISO(C.HOY) + '" min="' + aISO(o.min) + '" max="' + aISO(C.HOY) + '">' +
        '<div id="ta-f-dia-error" class="campo__msg"></div></div>' +
      '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ta-f-ok">' + C.ic('check') + e(o.boton) + '</button></div></div>', 'dialogo-chico');
    el.querySelector('h2').focus();
    el.querySelector('#ta-f-ok').addEventListener('click', function () {
      var ms = deISO(el.querySelector('#ta-f-dia').value, '12:00');
      if (isNaN(ms) || dia0(ms) > C.HOY || dia0(ms) < dia0(o.min)) { el.querySelector('#ta-f-dia-error').innerHTML = errorCampo('Elija el día en que lo hizo: entre el ' + C.fecha(o.min) + ' y hoy.'); return; }
      C.cerrar(); o.fn(ms);
    });
  }
  function deFicha(el) { S(); return C.trabajador(el.dataset.id); }

  Object.assign(C.acciones, {
    'ta-abrir': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('trabajador-' + el.dataset.id); },
    'ta-filtro': function (el) {
      vista[el.dataset.campo] = el.dataset.valor;
      el.parentNode.querySelectorAll('[data-valor]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); });
      pintarCifras(); pintarLista();
    },
    'ta-nuevo': function (el) {
      S();
      C.E.altaTrabajador = borrador(el && el.dataset.sueldo ? { sueldo: el.dataset.sueldo, hijos: el.dataset.hijos === 'si' } : null);
      C.guardar(); C.cerrarTodo(); C.ir('trabajador-nuevo');
    },
    'ta-costo': function () { panelCosto(); },
    'ta-menu': function (el) {
      var t = deFicha(el), items = [{ titulo: t.nombre }];
      if (activo(t)) {
        items.push({ t: 'Cambiar puesto o sede', icono: 'store', accion: 'ta-puesto', fn: function () { panelPuesto(t); } });
        items.push({ t: 'Cambiar el sueldo', icono: 'banknote', accion: 'ta-sueldo', fn: function () { panelSueldo(t); } });
        if (C.tipoContrato(t.contrato).conFin && t.hasta) items.push({ t: 'Renovar el contrato', icono: 'calendar-clock', accion: 'ta-renovar', fn: function () { panelRenovar(t); } });
        items.push('-', { t: 'Registrar que dejó de trabajar', icono: 'user-x', accion: 'ta-cese', fn: function () { panelCese(t); } });
      } else {
        items.push({ t: 'Volver a contratar', icono: 'user-plus', accion: 'ta-recontratar', fn: function () {
          C.E.altaTrabajador = borrador({ doc: t.doc, nombre: t.nombre, celular: t.celular || '', forma: t.forma || '', cargo: t.cargo, sede: t.sede, pension: t.pension, comision: t.comision || '', cobra: t.cobra, hijos: !!t.hijos });
          C.guardar(); C.ir('trabajador-nuevo');
        } });
      }
      C.menu(el, items, 'der');
    },
    'ta-renovar': function (el) { panelRenovar(deFicha(el)); },
    'ta-tregistro': function (el) {
      var t = deFicha(el);
      pedirFecha({ titulo: '¿Qué día registró a ' + t.corto + '?', texto: 'Queda anotado en su ficha. Guarde la constancia que le da SUNAT.', rotulo: 'Día del registro en el T-Registro', boton: 'Ya lo registré', min: Math.min(t.ingreso, C.HOY), fn: function (ms) {
        var antes = C.copia(t), tarde = Math.round((dia0(ms) - dia0(t.ingreso)) / DIA) - L.plazos.tregistroAlta;
        t.tregistro = 'listo'; t.tregistroFecha = ms; refrescar();
        C.aviso(t.corto + ' quedó con su registro en el T-Registro' + (tarde > 0 ? ', ' + C.cuenta(tarde, 'día', 'días') + ' después del plazo' : '') + '.', { boton: 'Deshacer', fn: function () { restaurar(t, antes); refrescar(); } });
      } });
    },
    'ta-baja': function (el) {
      var t = deFicha(el);
      pedirFecha({ titulo: '¿Qué día dio la baja de ' + t.corto + '?', texto: 'Queda anotado en su ficha. Guarde la constancia que le da SUNAT.', rotulo: 'Día de la baja en el T-Registro', boton: 'Ya di la baja', min: t.cese, fn: function (ms) {
        var antes = C.copia(t);
        t.bajaTregistro = 'listo'; t.bajaFecha = ms; refrescar();
        C.aviso(t.corto + ' quedó con su baja en el T-Registro.', { boton: 'Deshacer', fn: function () { restaurar(t, antes); refrescar(); } });
      } });
    },
    'ta-pin': function (el) {
      var t = deFicha(el);
      t.pin = 'listo'; refrescar();
      C.aviso('Listo: ' + t.corto + ' ya tiene su PIN.', { icono: 'key-round', boton: 'Deshacer', fn: function () { t.pin = 'pendiente'; refrescar(); } });
    },
    'ta-adjuntar': function (el) {
      var t = deFicha(el), def = docDef(el.dataset.doc), antes = C.copia(t);
      t.docs.push({ tipo: def.id, archivo: archivoDe(t, def), fecha: C.ahora(), quien: yo(), estado: 'activo' });
      if (def.porContrato) t.faltaFirma = false;
      refrescar();
      C.aviso('Quedó adjunto: ' + minus(def.nombre) + '. En la maqueta el archivo es de ejemplo.', { icono: 'file-text', boton: 'Deshacer', fn: function () { restaurar(t, antes); refrescar(); } });
    },
    'ta-quitar-doc': function (el) {
      var t = deFicha(el), def = docDef(el.dataset.doc), d = docsDe(t, def.id)[0];
      if (!d) return;
      var antes = C.copia(t);
      d.estado = 'eliminado';
      if (def.porContrato) t.faltaFirma = true;
      refrescar();
      C.aviso('Ese papel ya no vale en su ficha: ' + minus(def.nombre) + '.', { icono: 'file-text', boton: 'Deshacer', fn: function () { restaurar(t, antes); refrescar(); } });
    },
    'ta-cancelar-cambio': function (el) {
      var t = deFicha(el), h = t.historial[+el.dataset.n];
      if (!h || !h.pendiente) return;
      h.anulado = true; refrescar();
      C.aviso('Ese cambio ya no empieza. Queda en el historial como cancelado.', { boton: 'Deshacer', fn: function () { h.anulado = false; refrescar(); } });
    },
    'ta-alta-atras': function () {
      var a = C.E.altaTrabajador, form = document.getElementById('ta-alta');
      if (!a) return;
      if (form) leerPaso(form, a);
      a.paso = Math.max(0, a.paso - 1); C.guardar(); C.resolver();
    }
  });

  /* ======================== Agregar trabajador: el alta guiada ========================
     Propuesta: no está en las olas 0 a 4. Cinco pasos cortos, uno a la vista. El régimen lo propone el
     sistema según el negocio y el día en que la persona empieza; el sueldo no baja del mínimo en jornada
     completa. Al guardar va a su ficha, con lo que falta hacer ese día. */
  function borrador(pre) {
    var tc = C.tipoContrato(D.contratoSugerido);
    return Object.assign({ paso: 0, doc: '', nombre: '', celular: '', cuenta: '', forma: '', cargo: '', otro: false, cargoOtro: '', sede: C.E.sesion.sede, ingreso: aISO(C.HOY),
      contrato: tc.id, meses: tc.mesesSugeridos || D.plazosContrato[0], hasta: '', regimen: '', sueldo: String(C.rmv()), hijos: false,
      pension: L.pensiones[0].id, comision: '', cobra: D.mediosSueldo[0].id }, pre || {});
  }
  // Quien ya entra al sistema y todavía no está en la lista de trabajadores
  function enlazables() {
    var ya = C.rrhh().trabajadores.filter(function (t) { return t.estado !== 'eliminado' && activo(t); }).map(function (t) { return t.id; });
    return C.E.equipo.filter(function (m) { return (m.situacion === 'activa' || m.situacion === 'suspendida') && ya.indexOf(m.id) < 0 && D.personas.some(function (p) { return p.id === m.id; }); });
  }
  function ingresoAlta(a) { return deISO(a.ingreso, '09:00'); }
  function hastaAlta(a) {
    if (!C.tipoContrato(a.contrato).conFin) return null;
    return a.meses ? masDias(masMeses(dia0(ingresoAlta(a)), a.meses), -1) + 18 * HORA : deISO(a.hasta, '18:00');
  }
  function regimenAlta(a) { return a.regimen ? C.regimenLaboral(a.regimen) : regimenPara(ingresoAlta(a)); }
  function cargoAlta(a) { return a.otro ? a.cargoOtro : a.cargo; }
  function sueldoAlta(a) { var m = C.leerMonto(a.sueldo); return m > 0 ? redondo(m) : 0; }
  function comisionesDe(p) { return pension(p).comisiones || []; }
  // Un trabajador de prueba con lo que lleva el borrador, para sacar sus cuentas
  function pruebaAlta(a) { return { sueldo: sueldoAlta(a), hijos: !!a.hijos, regimen: regimenAlta(a).id, pension: a.pension, comision: a.comision }; }
  function radio(valor, actual, tituloHTML, nota, ico) {
    return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (valor === actual) + '" data-valor="' + e(valor) + '">' + (ico ? C.ic(ico) : '') +
      '<span class="opcion__texto"><b class="ta-opcion-cab">' + tituloHTML + '</b>' + (nota || []).map(function (n) { return '<span>' + e(n) + '</span>'; }).join('') + '</span></button>';
  }
  function chica(valor, actual, texto, ico) {
    return '<button type="button" class="opcion" role="radio" aria-checked="' + (valor === actual) + '" data-valor="' + e(valor) + '">' + (ico ? C.ic(ico) : '') + '<span>' + e(texto) + '</span></button>';
  }
  function notaIngreso(a) {
    var ms = ingresoAlta(a), n = isNaN(ms) ? 0 : C.diasHasta(ms);
    return n < 0 ? 'Empezó hace ' + C.cuenta(-n, 'día', 'días') + '. Si todavía no está en el T-Registro, regístrelo hoy.' : 'El T-Registro se hace ' + plazoAltaTexto() + '.';
  }
  function cuentaAltaHTML(a) {
    var p = pruebaAlta(a);
    if (!p.sueldo) return '';
    return '<div class="tarjeta-plana ta-caja bloque">' + cuentaSueldoHTML(p) + '</div>';
  }
  var CUERPO = {
    quien: function (a) {
      var doc = D.documentoTrabajador, l = enlazables();
      return '<div class="bloque"><h2>¿Quién es?</h2><p class="medio">Sus datos, como figuran en su ' + e(doc.nombre) + '.</p></div>' +
        '<div class="form-par">' +
          '<div class="campo"><label for="ta-doc">' + e(doc.nombre) + '</label><input class="control mono" id="ta-doc" inputmode="numeric" autocomplete="off" maxlength="' + doc.digitos + '" value="' + e(a.doc) + '" data-foco><div id="ta-doc-error" class="campo__msg"></div></div>' +
          '<div class="campo"><label for="ta-cel">Celular (si quiere)</label><input class="control" id="ta-cel" inputmode="tel" autocomplete="off" maxlength="14" value="' + e(a.celular) + '"><div id="ta-cel-error" class="campo__msg"></div></div>' +
        '</div>' +
        '<div class="campo"><label for="ta-nombre">Nombres y apellidos</label><input class="control" id="ta-nombre" autocomplete="off" maxlength="80" value="' + e(a.nombre) + '"><div id="ta-nombre-error" class="campo__msg"></div></div>' +
        (l.length ? '<div class="campo"><label for="ta-cuenta">¿Ya entra al sistema con su cuenta?</label><select class="control" id="ta-cuenta"><option value="">No, todavía no</option>' +
          l.map(function (m) { return '<option value="' + e(m.id) + '"' + (a.cuenta === m.id ? ' selected' : '') + '>' + e(C.persona(m.id).nombre + ', ' + C.nombreRol(m.rol, m.id).toLowerCase()) + '</option>'; }).join('') + '</select>' +
          '<span class="campo__nota">Si la enlaza, esa persona ve su propia ficha al entrar. Quien no entra al sistema igual marca su asistencia y recibe su boleta.</span></div>'
          : '<p class="campo__nota">Si después quiere que venda o que lleve una sede, invítela desde «Su equipo».</p>');
    },
    puesto: function (a) {
      var cargo = cargoAlta(a), m = cargo ? C.cargoDe({ cargo: cargo, forma: '' }) : '', f = cargo ? C.cargoDe({ cargo: cargo, forma: 'a' }) : '';
      var maxDia = aISO(masDias(C.HOY, D.personalDiasAdelante));
      return '<h2>Puesto, sede y fecha en que empieza</h2>' +
        '<div class="campo"><span class="campo__rotulo" id="r-ta-cargo">Puesto</span><div class="opciones" role="radiogroup" aria-labelledby="r-ta-cargo" data-ta="cargo">' +
          cargos().map(function (c) { return chica(c, a.otro ? null : a.cargo, c); }).join('') + chica('', a.otro ? '' : null, 'Otro puesto', 'plus') + '</div>' +
          (a.otro ? '<input class="control" id="ta-cargo-otro" maxlength="40" aria-label="Otro puesto" placeholder="Por ejemplo: planchador" value="' + e(a.cargoOtro) + '">' : '') +
          '<div id="ta-cargo-otro-error" class="campo__msg"></div></div>' +
        (m && m !== f ? '<div class="campo"><span class="campo__rotulo" id="r-ta-forma">¿Cómo se dice su puesto?</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-ta-forma" data-ta="forma">' +
          [['', m], ['a', f]].map(function (x) { return '<button type="button" role="radio" aria-checked="' + (a.forma === x[0]) + '" data-valor="' + x[0] + '">' + e(x[1]) + '</button>'; }).join('') + '</div></div>' : '') +
        '<div class="campo"><span class="campo__rotulo" id="r-ta-sede">Sede</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-ta-sede" data-ta="sede">' +
          D.sedes.map(function (s) { return '<button type="button" role="radio" aria-checked="' + (a.sede === s.id) + '" data-valor="' + s.id + '">' + C.ic('store', 'ic-16') + e(s.nombre) + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo"><label for="ta-ingreso">Empieza a trabajar el</label><input class="control control-auto" type="date" id="ta-ingreso" value="' + e(a.ingreso) + '" max="' + maxDia + '">' +
          '<span class="campo__nota" id="ta-ingreso-nota">' + e(notaIngreso(a)) + '</span><div id="ta-ingreso-error" class="campo__msg"></div></div>';
    },
    contrato: function (a) {
      var tc = C.tipoContrato(a.contrato), em = empresa(), suyo = regimenPara(ingresoAlta(a)), elegido = regimenAlta(a), hasta = hastaAlta(a);
      var sueldo = sueldoAlta(a) || C.rmv(), base = C.regimenLaboral(em.regimen);
      var porque = suyo.id === base.id
        ? (base.remype ? 'Su negocio está inscrito en el REMYPE como ' + minus(base.nombre) + ': a quien empieza ese día le toca este régimen.' : 'Su negocio no está inscrito en el REMYPE: le toca el ' + minus(base.nombre) + '.')
        : 'Empezó antes de que su negocio se inscribiera en el REMYPE, el ' + C.fecha(em.remype) + ': le toca el ' + minus(suyo.nombre) + '.';
      return '<h2>Contrato y régimen</h2>' +
        '<div class="campo"><span class="campo__rotulo" id="r-ta-contrato">Tipo de contrato</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-ta-contrato" data-ta="contrato">' +
          D.tiposContrato.map(function (c) { return radio(c.id, a.contrato, e(c.nombre), [c.texto]); }).join('') + '</div></div>' +
        (tc.conFin ? '<div class="campo"><span class="campo__rotulo" id="r-ta-meses">¿Cuánto dura? ' + PROP + '</span><div class="chips" role="group" aria-labelledby="r-ta-meses" data-ta="meses">' +
          D.plazosContrato.map(function (m) { return '<button type="button" class="chip" aria-pressed="' + (a.meses === m) + '" data-valor="' + m + '">' + e(textoMeses(m)) + '</button>'; }).join('') +
          '<button type="button" class="chip" aria-pressed="' + !a.meses + '" data-valor="0">Otra fecha</button></div>' +
          (a.meses ? '' : '<input class="control control-auto" type="date" id="ta-hasta" aria-label="Fecha de fin del contrato" value="' + e(a.hasta) + '" min="' + e(a.ingreso) + '">') +
          '<span class="campo__nota">' + (hasta && !isNaN(hasta) ? 'Termina el ' + C.fecha(hasta) + '. ' : '') + 'Le avisamos ' + D.avisoFinContratoDias + ' días antes de que venza.</span><div id="ta-hasta-error" class="campo__msg"></div></div>' : '') +
        '<div class="campo"><span class="campo__rotulo" id="r-ta-regimen">Régimen laboral</span><p class="medio chico">' + e(porque) + '</p>' +
          '<div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-ta-regimen" data-ta="regimen">' + L.regimenes.map(function (r) {
            var k = costoAnual(r, sueldo, a.hijos);
            return radio(r.id, elegido.id, e(r.nombre) + (r.id === suyo.id ? '<span class="etiqueta ok">El que le toca</span>' : ''),
              [r.texto, 'Con un sueldo de ' + C.soles(sueldo) + ' le cuesta ' + C.soles(k.mes) + ' al mes, en promedio.']);
          }).join('') + '</div>' +
          (elegido.id !== suyo.id ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Eligió un régimen distinto al que le toca. Hágalo solo si su contador se lo indicó.</span></p>' : '') +
          '<span class="campo__nota">' + e(L.aviso) + '</span></div>';
    },
    sueldo: function (a) {
      var rmv = L.rmv, d = new Date(rmv.desde[0], rmv.desde[1], rmv.desde[2]).getTime(), parcial = C.tipoContrato(a.contrato).jornadaParcial, com = comisionesDe(a.pension);
      return '<h2>Sueldo y pensión</h2>' +
        '<div class="campo"><label for="ta-sueldo">Sueldo al mes</label><input class="control control-monto" id="ta-sueldo" inputmode="decimal" autocomplete="off" value="' + e(a.sueldo) + '">' +
          '<span class="campo__nota">El sueldo mínimo es ' + C.soles(rmv.soles) + ' desde el ' + C.fecha(d) + ' (' + e(rmv.norma) + '). ' + (parcial ? 'A tiempo parcial se paga en proporción a las horas.' : 'En jornada completa no se paga menos.') + '</span>' +
          '<div id="ta-sueldo-error" class="campo__msg"></div></div>' +
        '<label class="fila-casilla"><input type="checkbox" id="ta-hijos"' + (a.hijos ? ' checked' : '') + '><span>Tiene hijos menores de edad, o que siguen estudiando. <span class="suave">Suma ' + C.soles(C.asignacionFamiliar()) + ' de asignación familiar.</span></span></label>' +
        '<div class="campo"><span class="campo__rotulo" id="r-ta-pension">Pensión</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-ta-pension" data-ta="pension">' +
          L.pensiones.map(function (p) {
            var suma = p.partes.reduce(function (s, x) { return s + x.pct; }, 0);
            return radio(p.id, a.pension, e(p.nombre), [p.texto + '. Se le descuenta ' + pct(suma) + ' de lo que gana' + (p.comisiones ? ', más la comisión.' : '.')]);
          }).join('') + '</div></div>' +
        (com.length ? '<div class="campo"><span class="campo__rotulo" id="r-ta-comision">La comisión de su AFP</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-ta-comision" data-ta="comision">' +
          com.map(function (c) { return radio(c.id, a.comision, e(c.nombre) + (c.pct ? ' (' + pct(c.pct) + ')' : ''), [c.texto]); }).join('') + '</div></div>' : '') +
        '<div class="campo"><span class="campo__rotulo" id="r-ta-cobra">¿Cómo cobra?</span><div class="opciones" role="radiogroup" aria-labelledby="r-ta-cobra" data-ta="cobra">' +
          D.mediosSueldo.map(function (m) { return chica(m.id, a.cobra, m.nombre, m.icono); }).join('') + '</div></div>' +
        '<div id="ta-cuenta-sueldo" aria-live="polite">' + cuentaAltaHTML(a) + '</div>';
    },
    resumen: function (a) {
      var p = pruebaAlta(a), ing = ingresoAlta(a), hasta = hastaAlta(a), tc = C.tipoContrato(a.contrato), pen = pension(a.pension), com = comisionesDe(a.pension).find(function (c) { return c.id === a.comision; });
      var n = C.diasHasta(ing), cuando = n === 0 ? 'hoy' : n < 0 ? 'cuanto antes' : 'el ' + C.fecha(ing);
      var paso = function (ic, t, d) { return '<li class="primer-paso"><span class="tarea__ico">' + C.ic(ic) + '</span><span><b>' + e(t) + '</b><span class="medio chico">' + e(d) + '</span></span></li>'; };
      return '<h2>Revise y guarde</h2>' +
        '<dl class="resumen-filas resumen-izq tarjeta-plana ta-caja">' +
          '<dt>Nombre</dt><dd>' + e(a.nombre) + '</dd><dt>' + e(D.documentoTrabajador.nombre) + '</dt><dd class="mono">' + e(a.doc) + '</dd>' +
          '<dt>Puesto</dt><dd>' + e(C.cargoDe({ cargo: cargoAlta(a), forma: a.forma })) + ' en la sede ' + e(C.sede(a.sede).nombre) + '</dd>' +
          '<dt>' + (n > 0 ? 'Empieza' : 'Empezó') + '</dt><dd>' + C.fecha(ing) + '</dd>' +
          '<dt>Contrato</dt><dd>' + e(tc.nombre) + (hasta ? ', hasta el ' + C.fecha(hasta) : '') + '</dd>' +
          '<dt>Régimen</dt><dd>' + e(regimenAlta(a).nombre) + '</dd>' +
          '<dt>Sueldo</dt><dd>' + C.soles(p.sueldo) + (p.hijos ? ', más ' + C.soles(C.asignacionFamiliar()) + ' de asignación familiar' : '') + '</dd>' +
          '<dt>Recibe en la mano</dt><dd>' + C.soles(C.sueldoNeto(p)) + '</dd><dt>Le cuesta al mes</dt><dd>' + C.soles(C.costoDe(p)) + '</dd>' +
          '<dt>Pensión</dt><dd>' + e(pen.nombre) + (com ? ', ' + e(minus(com.nombre)) : '') + '</dd>' +
          '<dt>Cobra</dt><dd>' + e(medioSueldo(a.cobra).nombre) + '</dd></dl>' +
        '<div class="bloque"><h3>Lo que falta hacer ' + e(cuando) + '</h3><ol class="primeros-pasos">' +
          paso('alert', 'Regístrelo en el T-Registro', 'Se hace ' + plazoAltaTexto() + (n < 0 ? ': si todavía no lo hizo, hágalo hoy' : '') + '. Sin ese registro hay multa.') +
          paso('file-text', 'Firme el contrato', 'Con la firma de los dos. Guarde una copia en su ficha.') +
          (C.conPin('asistencia') ? paso('key-round', 'Dele su PIN para marcar asistencia', 'Con su PIN marca su entrada y su salida en la tienda.') : '') +
          (a.hijos ? paso('users', 'Pídale la declaración de asignación familiar', docDef('asignacion').texto) : '') +
        '</ol><p class="campo__nota">Todo esto queda en su ficha como pendiente, con un botón para marcarlo cuando esté hecho.</p></div>';
    }
  };
  function leerPaso(raiz, a) {
    var v = function (id) { var x = raiz.querySelector('#' + id); return x ? x.value.trim() : null; }, x;
    if ((x = v('ta-doc')) != null) a.doc = x.replace(/\D/g, '');
    if ((x = v('ta-nombre')) != null) a.nombre = x.replace(/\s+/g, ' ');
    if ((x = v('ta-cel')) != null) a.celular = x;
    if ((x = v('ta-cuenta')) != null) a.cuenta = x;
    if ((x = v('ta-cargo-otro')) != null) a.cargoOtro = x.replace(/\s+/g, ' ');
    if ((x = v('ta-ingreso')) != null) a.ingreso = x;
    if ((x = v('ta-hasta')) != null) a.hasta = x;
    if ((x = v('ta-sueldo')) != null) a.sueldo = x;
    var h = raiz.querySelector('#ta-hijos'); if (h) a.hijos = h.checked;
  }
  // Lo que le falta a un paso: { campo, texto }. Sin campo, el aviso va al pie del paso
  function validarPaso(a, cual) {
    var doc = D.documentoTrabajador;
    if (cual === 'quien') {
      if (!a.doc) return { campo: 'ta-doc', texto: 'Escriba el ' + doc.nombre + ' de la persona.' };
      if (a.doc.length !== doc.digitos) return { campo: 'ta-doc', texto: 'El ' + doc.nombre + ' tiene ' + doc.digitos + ' números. Revise que estén todos.' };
      var ya = C.rrhh().trabajadores.find(function (t) { return t.estado !== 'eliminado' && activo(t) && t.doc === a.doc; });
      if (ya) return { campo: 'ta-doc', texto: 'Ese ' + doc.nombre + ' es de ' + ya.nombre + ', que ya está en su lista.' };
      var cel = a.celular.replace(/\D/g, '');
      if (cel && cel.length !== D.celularDigitos) return { campo: 'ta-cel', texto: 'El celular tiene ' + D.celularDigitos + ' números. Si no lo sabe, déjelo vacío.' };
      if (a.nombre.length < 3 || a.nombre.indexOf(' ') < 0) return { campo: 'ta-nombre', texto: 'Escriba sus nombres y sus apellidos.' };
    }
    if (cual === 'puesto') {
      if (a.otro && a.cargoOtro.length < 2) return { campo: 'ta-cargo-otro', texto: 'Escriba el puesto.' };
      if (!cargoAlta(a)) return { texto: 'Elija su puesto.' };
      var ing = ingresoAlta(a);
      if (isNaN(ing)) return { campo: 'ta-ingreso', texto: 'Elija el día en que empieza a trabajar.' };
      if (C.diasHasta(ing) > D.personalDiasAdelante) return { campo: 'ta-ingreso', texto: 'Elija un día dentro de los próximos ' + D.personalDiasAdelante + ' días. Si empieza después, agréguelo más cerca de la fecha.' };
    }
    if (cual === 'contrato' && C.tipoContrato(a.contrato).conFin) {
      var hasta = hastaAlta(a);
      if (isNaN(hasta) || hasta <= ingresoAlta(a)) return { campo: 'ta-hasta', texto: 'Elija el día en que termina el contrato, después del ' + C.fecha(ingresoAlta(a)) + '.' };
    }
    if (cual === 'sueldo') {
      var m = sueldoAlta(a), bajo = m ? bajoMinimo(a.contrato, m) : '';
      if (!m) return { campo: 'ta-sueldo', texto: 'Escriba cuánto gana al mes.' };
      if (bajo) return { campo: 'ta-sueldo', texto: bajo };
      if (comisionesDe(a.pension).length && !a.comision) return { texto: 'Elija la comisión de su AFP. Si no la sabe, pregúntele a la persona: está en su estado de cuenta.' };
    }
    return null;
  }
  function inicialesDe(nombre) {
    var p = nombre.split(' '), b = p.length > 3 ? p[2] : p[1] || p[0].slice(1);
    return (p[0].charAt(0) + (b || '').charAt(0)).toUpperCase();
  }
  function guardarAlta(a) {
    var R = S(), per = a.cuenta ? D.personas.find(function (p) { return p.id === a.cuenta; }) : null, n = R.trabajadores.length + 1, cel = a.celular.replace(/\D/g, '');
    var usado = function (id) { return R.trabajadores.some(function (x) { return x.id === id; }); };
    // Quien vuelve a trabajar tiene una ficha nueva: la anterior queda como estaba
    if (per && usado(per.id)) per = null;
    while (usado('t' + n)) n++;
    var ing = ingresoAlta(a), hasta = hastaAlta(a), tc = C.tipoContrato(a.contrato), sueldo = sueldoAlta(a);
    var t = { id: per ? per.id : 't' + n, cuenta: !!per, nombre: a.nombre, corto: per ? per.corto : a.nombre.split(' ')[0], iniciales: per ? per.iniciales : inicialesDe(a.nombre), forma: a.forma || '',
      doc: a.doc, celular: cel ? cel.replace(/(\d{3})(?=\d)/g, '$1 ') : '', cargo: cargoAlta(a), sede: a.sede, ingreso: ing, contrato: tc.id, hasta: hasta,
      regimen: regimenAlta(a).id, sueldo: sueldo, hijos: !!a.hijos, pension: a.pension, comision: comisionesDe(a.pension).length ? a.comision : '', cobra: a.cobra,
      tregistro: 'pendiente', tregistroFecha: null, cese: null, motivoCese: '', bajaTregistro: '', bajaFecha: null, situacion: 'activo', estado: 'activo',
      docs: [], faltaFirma: true, pin: 'pendiente' };
    t.historial = [linea('ingreso', ing, Object.assign({ cargo: t.cargo, sede: t.sede, sueldo: sueldo, contrato: tc.id }, hasta ? { hasta: hasta } : {}), yo(), C.ahora())];
    R.trabajadores.push(t);
    C.E.altaTrabajador = null; C.guardar();
    C.ir('trabajador-' + t.id);
    C.aviso(t.corto + ' ya está en su lista. Falta su registro en el T-Registro.', { icono: 'user-plus', boton: 'Deshacer', fn: function () {
      R.trabajadores.splice(R.trabajadores.indexOf(t), 1); C.E.altaTrabajador = a; C.guardar(); C.ir('trabajador-nuevo');
    } });
  }
  C.ruta('trabajador-nuevo', function () {
    S();
    if (!C.E.altaTrabajador) C.E.altaTrabajador = borrador();
    var a = C.E.altaTrabajador;
    a.paso = Math.max(0, Math.min(PASOS.length - 1, a.paso || 0));
    var cual = PASOS[a.paso][0], ultimo = a.paso === PASOS.length - 1;
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['personal', 'Trabajadores'], titulo: 'Agregar trabajador' }) +
      '<div class="avance"><span class="rotulo">Paso ' + (a.paso + 1) + ' de ' + PASOS.length + ': ' + e(minus(PASOS[a.paso][1])) + '</span><div class="avance__barra" aria-hidden="true">' +
        PASOS.map(function (x, i) { return '<i class="' + (i <= a.paso ? 'hecho' : '') + '"></i>'; }).join('') + '</div></div>' +
      '<form class="tarjeta bloque" id="ta-alta" novalidate>' + CUERPO[cual](a) +
        '<div id="ta-alta-error" aria-live="polite"></div>' +
        '<div class="botones ta-pasos">' +
          (a.paso > 0 ? '<button type="button" class="btn btn-2" data-accion="ta-alta-atras">' + C.ic('arrow-left') + 'Atrás</button>' : '') +
          '<button type="submit" class="btn btn-principal">' + (ultimo ? C.ic('check') + 'Guardar trabajador' : 'Siguiente' + C.ic('arrow-right')) + '</button></div>' +
      '</form></div>';
    C.pantalla({ titulo: 'Agregar trabajador', activo: 'personal', html: html, alMontar: function (raiz) {
      var form = raiz.querySelector('#ta-alta');
      // Elegir una opción guarda lo escrito, cambia el borrador y vuelve a pintar el paso sin moverlo
      form.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-valor]'), g = b && b.closest('[data-ta]');
        if (!g) return;
        leerPaso(form, a);
        var campo = g.dataset.ta, v = b.dataset.valor;
        if (campo === 'cargo') { a.otro = v === ''; if (v) a.cargo = v; }
        else if (campo === 'meses') a.meses = +v;
        else a[campo] = v;
        if (campo === 'pension') a.comision = comisionesDe(v).length ? (comisionesDe(v).some(function (c) { return c.id === a.comision; }) ? a.comision : comisionesDe(v)[0].id) : '';
        refrescar(campo === 'cargo' && a.otro ? '#ta-cargo-otro' : campo === 'meses' && !a.meses ? '#ta-hasta' : '[data-ta="' + campo + '"] [data-valor="' + v + '"]');
      });
      form.addEventListener('input', function (ev) {
        if (ev.target.id !== 'ta-sueldo' && ev.target.id !== 'ta-hijos') return;
        leerPaso(form, a); C.guardar();
        form.querySelector('#ta-cuenta-sueldo').innerHTML = cuentaAltaHTML(a);
      });
      form.addEventListener('change', function (ev) {
        if (ev.target.id === 'ta-ingreso') { leerPaso(form, a); C.guardar(); form.querySelector('#ta-ingreso-nota').textContent = notaIngreso(a); }
        if (ev.target.id === 'ta-hasta') { leerPaso(form, a); refrescar('#ta-hasta'); }
        if (ev.target.id === 'ta-cuenta') {
          leerPaso(form, a);
          var per = a.cuenta && D.personas.find(function (p) { return p.id === a.cuenta; });
          if (per) { a.nombre = per.nombre; a.forma = per.forma || ''; }
          refrescar('#ta-cuenta');
        }
      });
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        leerPaso(form, a);
        var err = validarPaso(a, cual);
        form.querySelectorAll('.campo__msg').forEach(function (x) { x.innerHTML = ''; });
        form.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
        form.querySelector('#ta-alta-error').innerHTML = '';
        C.guardar();
        if (err) {
          var inp = err.campo && form.querySelector('#' + err.campo), caja = err.campo && form.querySelector('#' + err.campo + '-error');
          if (caja) caja.innerHTML = errorCampo(err.texto); else form.querySelector('#ta-alta-error').innerHTML = avisoError(err.texto);
          if (inp) { inp.setAttribute('aria-invalid', 'true'); inp.focus(); }
          return;
        }
        if (!ultimo) { a.paso++; C.guardar(); C.resolver(); return; }
        guardarAlta(a);
      });
    } });
  });

  /* ======================== ¿Cuánto cuesta contratar? ========================
     Propuesta: no está en las olas 0 a 4. El dueño escribe un sueldo y si la persona tiene hijos, y ve
     lado a lado lo que cuesta al mes y al año en cada régimen. Todo sale de los datos de la ley. */
  function costosHTML(sueldo, hijos) {
    var suyo = regimenPara(C.ahora());
    return '<div class="ta-costos">' + L.regimenes.map(function (r) {
      var k = costoAnual(r, sueldo, hijos);
      return '<article class="tarjeta-plana ta-costo' + (r.id === suyo.id ? ' ta-costo--suyo' : '') + '" aria-label="' + e(r.nombre) + '">' +
        '<div class="ta-costo__cab"><h3>' + e(r.nombre) + '</h3>' + (r.id === suyo.id ? '<span class="etiqueta ok">El de su negocio</span>' : '') + '</div>' +
        '<div class="ta-costo__total"><b class="num">' + C.soles(k.mes) + '</b><span class="medio chico">al mes, en promedio</span>' +
        '<span class="medio chico num">' + C.soles(k.anio) + ' al año</span></div>' +
        '<dl class="resumen-filas">' +
          '<dt>Sueldo' + (hijos ? ' y asignación familiar' : '') + '</dt><dd class="num">' + C.soles(k.bruto) + '</dd>' +
          '<dt>Salud: ' + e(k.salud.nombre) + '</dt><dd class="num">' + C.soles(k.salud.soles) + '</dd>' +
          '<dt>Gratificaciones</dt><dd class="num">' + (k.grat ? C.soles(k.grat / 12) : 'No paga') + '</dd>' +
          '<dt>CTS</dt><dd class="num">' + (k.cts ? C.soles(k.cts / 12) : 'No paga') + '</dd>' +
          '<dt>Vacaciones</dt><dd class="num">' + C.cuenta(r.vacaciones, 'día', 'días') + '</dd>' +
        '</dl></article>';
    }).join('') + '</div>';
  }
  function panelCosto() {
    S();
    var base = C.regimenLaboral(empresa().regimen), hijos = false;
    C.panel({
      titulo: '¿Cuánto cuesta contratar?',
      html: '<p class="medio">Escriba el sueldo que piensa pagar. Así ve lo que le cuesta de verdad en cada régimen laboral.</p>' +
        '<div class="form-par"><div class="campo"><label for="ta-k-sueldo">Sueldo al mes</label><input class="control control-monto" id="ta-k-sueldo" inputmode="decimal" autocomplete="off" data-foco value="' + e(String(C.rmv())) + '">' +
          '<span class="campo__nota">El sueldo mínimo es ' + C.soles(C.rmv()) + '.</span></div>' +
          '<label class="fila-casilla"><input type="checkbox" id="ta-k-hijos"><span>Tiene hijos menores de edad, o que siguen estudiando. <span class="suave">Suma ' + C.soles(C.asignacionFamiliar()) + ' de asignación familiar.</span></span></label></div>' +
        '<div id="ta-k-res" aria-live="polite"></div>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>' + (base.remype ? '<b>A quien contrate hoy le toca el régimen de ' + e(minus(base.nombre)) + '</b>, porque su negocio ya está inscrito en el REMYPE. ' : '<b>Su negocio no está inscrito en el REMYPE:</b> a quien contrate hoy le toca el ' + e(minus(base.nombre)) + '. ') +
          'Quien entra antes de esa inscripción se queda en el ' + e(minus(regimenSinRemype().nombre)) + '.</span></p>' +
        '<p class="campo__nota">Cada monto es por mes. Las gratificaciones y la CTS se pagan dos veces al año: aquí van repartidas en los doce meses. Las vacaciones son días pagados que ya están dentro del sueldo. ' + e(L.aviso) + '</p>',
      pie: puedeCambiar() ? '<button class="btn btn-2" data-accion="cerrar-capa">Cerrar</button><button class="btn btn-principal" id="ta-k-ok" data-accion="ta-nuevo">' + C.ic('user-plus') + 'Agregar trabajador</button>' : '',
      alMontar: function (p) {
        p.classList.add('ta-panel-ancho');
        var inp = p.querySelector('#ta-k-sueldo'), caja = p.querySelector('#ta-k-res'), ok = p.querySelector('#ta-k-ok');
        function pintar() {
          var m = C.leerMonto(inp.value);
          caja.innerHTML = m > 0 ? costosHTML(redondo(m), hijos) : '<p class="medio chico">Escriba un sueldo para ver las cuentas.</p>';
          if (ok) { ok.dataset.sueldo = m > 0 ? String(redondo(m)) : String(C.rmv()); ok.dataset.hijos = hijos ? 'si' : 'no'; }
        }
        inp.addEventListener('input', pintar);
        p.querySelector('#ta-k-hijos').addEventListener('change', function (ev) { hijos = ev.target.checked; pintar(); });
        pintar();
      }
    });
  }
})();
