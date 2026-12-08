/* Coddvisor ERP, maqueta: planilla y boletas de pago.
   Propuesta: no está en las olas 0 a 4. Lo que más ayuda no es calcular fórmulas sino evitar
   multas: una planilla mensual simple con su boleta y su acuse, el calendario de lo que se
   declara y se paga, y los archivos para la PLAME y para los aportes a las AFP. Cada línea
   guarda sobre cuánto se calculó, con qué porcentaje y qué norma lo pide.
   Tres pantallas: «Planilla» (las planillas, el calendario y mis boletas), el mes
   (planilla-AAAA-MM) y la boleta de pago (boleta-pago-AAAA-MM-id).
   La base (la ley laboral, los trabajadores y sus cálculos) está en personal.js. */
(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e, L = D.leyLaboral;
  var VERSION = 2;
  var PROPUESTA = ' <span class="etiqueta pl-etq">Propuesta</span>';
  // «El quinto día hábil»: cómo se dice un número de orden
  var ORDINAL = ['', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];
  // Lo que se ve en esta visita: la pestaña y las filas abiertas. No se guarda.
  var vista = { pestana: '', abierta: {} };

  /* ======================== Los datos de la planilla ======================== */
  Object.assign(window.MAQUETA, {
    planilla: {
      // El sueldo del mes se reparte sobre estos días, tenga el mes los que tenga
      diasMes: 30,
      // Con qué categoría de gasto sale el dinero de la planilla
      gasto: 'Sueldos y propinas',
      // Cuándo paga el negocio (propuesta). «dia»: el día del mes; 0 es el último. «hora»: a qué hora
      // se da por pagado en el ejemplo. Si cae en día no hábil, se mueve según «siNoEsHabil.pago».
      pago: { dia: 0, hora: '17:00' },
      // De qué lugar se propone sacar el dinero según cómo cobra cada quien. «caja»: la caja de su sede
      lugarDePago: { transferencia: 'banco', yape: 'yape', efectivo: 'caja' },
      // Cómo se dice, en una frase, el medio por el que cobra cada quien
      comoCobra: { transferencia: 'por depósito', yape: 'por Yape', efectivo: 'en efectivo' },
      // Con cuántos días de anticipación se avisa en Inicio, y desde cuántos el aviso es urgente (propuesta)
      avisarDias: 15, urgenteDias: 5,
      // Desde cuántos días antes se puede marcar «Ya lo hice» en algo que se hace fuera del sistema (propuesta)
      anticipoDias: 45,
      // Hasta cuántos días hacia adelante mira el calendario (propuesta)
      calendarioDias: 240,
      // Lo que se suma o se resta a mano. «signo»: 1 suma, -1 resta. «afecto»: entra a la base sobre la que
      // se calculan la pensión y la salud. «porFalta»: propone un día de sueldo por cada falta o día de
      // permiso sin pago. «porHora»: dice las horas de más que marca la asistencia.
      conceptos: [
        { id: 'bono', nombre: 'Bono', signo: 1, afecto: true, texto: 'Un pago extra, por ejemplo por una buena campaña.' },
        { id: 'horas', nombre: 'Horas de más', signo: 1, afecto: true, porHora: true, texto: 'Las horas que trabajó fuera de su horario.', norma: 'D.S. 007-2002-TR' },
        { id: 'comision', nombre: 'Comisión por ventas', signo: 1, afecto: true, texto: 'Lo que ganó por lo que vendió.' },
        { id: 'reintegro', nombre: 'Reintegro', signo: 1, afecto: true, texto: 'Algo que se le pagó de menos en un mes anterior.' },
        { id: 'adelanto', nombre: 'Adelanto de sueldo', signo: -1, afecto: false, texto: 'Dinero que ya le entregó, a cuenta de su sueldo.' },
        { id: 'faltas', nombre: 'Descuento por faltas y tardanzas', signo: -1, afecto: true, porFalta: true, texto: 'Los días o las horas que no trabajó sin permiso.' },
        { id: 'de-mas', nombre: 'Descuento por pago de más', signo: -1, afecto: false, texto: 'Algo que se le pagó de más en un mes anterior.' },
        { id: 'quinta', nombre: 'Retención de renta de quinta', signo: -1, afecto: false, texto: 'La calcula su contador. Coddvisor todavía no la calcula.', norma: 'Ley del Impuesto a la Renta, art. 75' }
      ],
      // La pensión cuyos aportes se pagan aparte, a las AFP. Lo demás (ONP y salud) se paga al declarar la PLAME.
      pensionAparte: 'afp',
      // El día del mes siguiente en que vence la PLAME, según el último dígito del RUC. Es de ejemplo:
      // SUNAT publica el cronograma de cada año.
      plameDia: { 0: 15, 1: 16, 2: 17, 3: 17, 4: 18, 5: 18, 6: 21, 7: 21, 8: 22, 9: 22 },
      // Si la fecha cae en día no hábil: 1, pasa al día hábil siguiente; -1, se adelanta al anterior
      siNoEsHabil: { plame: 1, cts: 1, gratificacion: -1, pago: -1 },
      // Qué meses cubre cada gratificación y cada depósito de CTS, en el mismo orden que
      // leyLaboral.fechas: [primer mes, último mes] (0 = enero)
      semestres: { gratificacion: [[0, 5], [6, 11]], cts: [[10, 3], [4, 9]] },
      // Los feriados: no cuentan como día hábil. [año, mes (0 = enero), día]
      feriados: [[2026, 9, 8], [2026, 10, 1], [2026, 11, 8], [2026, 11, 9], [2026, 11, 25], [2027, 0, 1], [2027, 3, 1], [2027, 3, 2],
        [2027, 4, 1], [2027, 5, 7], [2027, 5, 29], [2027, 6, 23], [2027, 6, 28], [2027, 6, 29]],
      // Los sueldos mínimos de antes, para las planillas de esos meses. El de hoy está en leyLaboral.rmv
      rmvAntes: [{ soles: 1130, desde: [2025, 0, 1], norma: 'D.S. 006-2024-TR' }],
      // La norma que pide cada línea de la planilla. Las confirma un contador.
      normas: { asignacion: 'Ley 25129', onp: 'D.L. 19990', afp: 'D.S. 054-97-EF', essalud: 'Ley 26790', sis: 'D.S. 013-2013-PRODUCE',
        gratificacion: 'Ley 27735', bonificacion: 'Ley 30334', cts: 'D.S. 001-97-TR', boleta: 'D.S. 001-98-TR', plame: 'D.S. 018-2007-TR' },
      // Lo que se descarga para declarar y para qué sirve cada archivo
      archivos: {
        plame: { nombre: 'el archivo de la PLAME', texto: 'Trae lo que ganó y los días de cada trabajador, para cargarlo en la PLAME de SUNAT.' },
        afp: { nombre: 'el archivo de los aportes a las AFP', texto: 'Trae el aporte de cada afiliado, para cargarlo en el portal de las AFP.' }
      },
      // La renta de quinta: el sistema avisa si a alguien le toca, pero no la calcula (propuesta).
      // «uit»: la unidad impositiva del año. «libres»: cuántas no pagan.
      quinta: { uit: 5500, libres: 7 },
      // Cómo se entrega una boleta y cómo consta que el trabajador la recibió
      entregas: { whatsapp: 'por WhatsApp', impresa: 'impresa' },
      acuses: { sistema: 'en el sistema', enlace: 'desde el enlace de WhatsApp', firma: 'con su firma en la copia impresa' },
      /* El ejemplo. «hace»: cuántos meses antes de este mes. «sueldos»: lo que ganaba entonces quien
         después recibió un aumento. «conceptos»: [trabajador, concepto, monto, nota, día del mes].
         «sinDeclarar» y «sinPagarAfp»: lo que todavía falta. «sinAcuse»: quién no confirmó su boleta.
         «impresa»: a quién se le entregó en papel. «asistencia»: los días trabajados, las faltas y las
         tardanzas de los meses que el módulo de asistencia no tiene enteros. */
      ejemplo: {
        quien: 'rq',
        meses: [
          { hace: 3, sueldos: { lc: 1130, pv: 1130 } },
          { hace: 2, conceptos: [['dr', 'horas', 96.8, 'Ocho horas de más por el inventario', 24]] },
          { hace: 1, conceptos: [['af', 'faltas', 45, 'Faltó un día sin avisar', 20], ['mh', 'bono', 100, 'Por la campaña de la semana de ofertas', 27]],
            sinDeclarar: true, sinPagarAfp: true, sinAcuse: ['lc', 'af'], impresa: ['af'] },
          { hace: 0, abierta: true, conceptos: [['lc', 'comision', 85.4, 'Por lo que vendió el mes pasado', 2]] }
        ],
        asistencia: {
          3: { dr: { dias: 26 }, lc: { dias: 26, tardanzas: 1 }, mh: { dias: 26 }, af: { dias: 26 }, pv: { dias: 26 } },
          2: { dr: { dias: 27 }, lc: { dias: 26 }, mh: { dias: 27 }, af: { dias: 26, tardanzas: 1 }, pv: { dias: 21 } },
          1: { dr: { dias: 25 }, lc: { dias: 26, tardanzas: 2 }, mh: { dias: 22, tardanzas: 1 }, af: { dias: 24, faltas: 1 } }
        }
      }
    }
  });
  var P = D.planilla;

  /* ======================== Los permisos ========================
     Calcular, cerrar y pagar es del permiso «planilla». Quien tiene «ver-sueldos» lee todo y descarga. */
  var VER = { alguno: ['planilla', 'ver-sueldos'] };
  ['pl-concepto', 'pl-concepto-quitar', 'pl-cerrar', 'pl-reabrir', 'pl-pagar', 'pl-grati-pagar', 'pl-entregar', 'pl-entregar-todas',
    'pl-acuse-papel', 'pl-recordar', 'pl-hecho'].forEach(function (a) { D.permisosAcciones[a] = 'planilla'; });
  D.permisosAcciones['pl-descargar'] = VER;
  Object.assign(D.permisosRutas, {
    'planilla-': { pide: VER, titulo: 'Planilla', activo: 'planilla', texto: 'Sus boletas de pago están en «Planilla», en «Mis boletas».', boton: ['planilla', 'Ver mis boletas'] }
  });
  function veTodo() { return C.cumple(VER); }

  /* ======================== Ayudas ======================== */
  function r2(n) { return Math.round(n * 100) / 100; }
  function suma(l, fn) { return l.reduce(function (a, x) { return a + (fn ? fn(x) : x.soles); }, 0); }
  function num(v) { return Array.isArray(v) ? v.length : +v || 0; }
  function yo() { return C.E.sesion.persona; }
  function may(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function minus(t) { return /^[A-ZÁÉÍÓÚÑ]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
  function enLista(xs) { return xs.length > 1 ? xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1] : (xs[0] || ''); }
  function nombres(filas) { return enLista(filas.map(function (f) { return f.corto; })); }
  var fPct = new Intl.NumberFormat(D.idioma, { style: 'percent', maximumFractionDigits: 2 });
  var fMes = new Intl.DateTimeFormat(D.idioma, { month: 'long' }), fMesCorto = new Intl.DateTimeFormat(D.idioma, { month: 'short' });
  function pct(n) { return fPct.format(n || 0); }
  // Vuelve a pintar la pantalla sin perder el lugar donde estaba
  function repintar() { var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0; C.resolver(); var c2 = document.getElementById('contenido'); if (c2) c2.scrollTop = y; }
  function campo(id, rotulo, control, nota) {
    return '<div class="campo"><label for="' + id + '">' + rotulo + '</label>' + control + (nota ? '<p class="campo__nota">' + nota + '</p>' : '') + '<div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div></div>';
  }
  function errorEn(raiz, id, txt) {
    var c = raiz.querySelector('#' + id), m = raiz.querySelector('#' + id + '-msg');
    if (c) c.setAttribute('aria-invalid', String(!!txt));
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    if (txt && c && c.focus) c.focus();
    return !!txt;
  }
  function opt(v, t, sel) { return '<option value="' + e(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + e(t) + '</option>'; }
  // En cada pantalla con cifras de ley: son de ejemplo y las confirma el contador
  function avisoLey() { return '<p class="pl-ley">' + C.ic('info', 'ic-16') + '<span>' + e(L.aviso) + '</span></p>'; }

  /* ---------- Los meses: un periodo es «AAAA-MM» ---------- */
  function per(anio, mes) { return anio + '-' + String(mes + 1).padStart(2, '0'); }
  function partes(p) { var x = String(p).split('-'); return { anio: +x[0], mes: +x[1] - 1 }; }
  function mover(p, n) { var x = partes(p), d = new Date(x.anio, x.mes + n, 1); return per(d.getFullYear(), d.getMonth()); }
  function periodoDe(t) { var d = new Date(t); return per(d.getFullYear(), d.getMonth()); }
  function mesesEntre(a, b) { var x = partes(a), y = partes(b); return (y.anio - x.anio) * 12 + y.mes - x.mes; }
  function nombreMes(p) { var x = partes(p); return fMes.format(new Date(x.anio, x.mes, 1)).toLowerCase(); }
  function mesLargo(p) { return may(nombreMes(p)) + ' de ' + partes(p).anio; }
  function mesCorto(t) { return fMesCorto.format(new Date(t)).toLowerCase().replace('.', ''); }

  /* ---------- Los días hábiles ---------- */
  function ms(anio, mes, dia, hhmm) { var d = new Date(anio, mes, dia), h = (hhmm || '12:00').split(':'); d.setHours(+h[0], +h[1], 0, 0); return d.getTime(); }
  function aHora(t, hhmm) { var d = new Date(t), h = hhmm.split(':'); d.setHours(+h[0], +h[1], 0, 0); return d.getTime(); }
  function correr(t, n) { var d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }
  function esHabil(t) {
    var d = new Date(t), w = d.getDay();
    // Los feriados de la planilla y, si está, los del módulo de asistencia (D.feriados)
    var fer = P.feriados.concat((D.feriados || []).map(function (f) { return f.fecha || []; }));
    return w !== 0 && w !== 6 && !fer.some(function (f) { return f[0] === d.getFullYear() && f[1] === d.getMonth() && f[2] === d.getDate(); });
  }
  // El día hábil más cercano: hacia adelante (1) o hacia atrás (-1)
  function alHabil(t, paso) { while (!esHabil(t)) t = correr(t, paso || 1); return t; }
  function masHabiles(t, n) { while (n > 0) { t = correr(t, 1); if (esHabil(t)) n--; } return t; }
  function habilDelMes(anio, mes, n) { return masHabiles(alHabil(ms(anio, mes, 1), 1), n - 1); }

  /* ---------- Cuándo vence cada cosa ---------- */
  function digitoRuc() { return String((C.E.negocioDatos || {}).ruc || '0').slice(-1); }
  // El día en que el negocio paga la planilla de un mes (propuesta: el último día hábil)
  function diaPago(p) {
    var x = partes(p), fin = new Date(x.anio, x.mes + 1, 0).getDate();
    return aHora(alHabil(ms(x.anio, x.mes, P.pago.dia ? Math.min(P.pago.dia, fin) : fin), P.siNoEsHabil.pago), P.pago.hora);
  }
  function diaPagoTxt() { return P.pago.dia ? 'Se paga el ' + P.pago.dia + ' de cada mes, o el día hábil ' + (P.siNoEsHabil.pago < 0 ? 'anterior' : 'siguiente') + '.' : 'Se paga el último día hábil de cada mes.'; }
  function venceBoletas(pl) { return masHabiles(pl.pagada || diaPago(pl.periodo), L.plazos.boletaDiasHabiles); }
  function venceAfp(p) { var x = partes(mover(p, 1)); return habilDelMes(x.anio, x.mes, L.plazos.afpDiaHabil); }
  function vencePlame(p) { var x = partes(mover(p, 1)); return alHabil(ms(x.anio, x.mes, P.plameDia[digitoRuc()] || 15), P.siNoEsHabil.plame); }
  function venceDe(que, anio, f) { return alHabil(ms(anio, f[0], f[1]), P.siNoEsHabil[que]); }
  function vencTxt(t) { var n = C.diasHasta(t); return n === 0 ? 'vence hoy' : (n < 0 ? 'venció el ' : 'vence el ') + C.diaMes(t); }
  function faltanTxt(t) { var n = C.diasHasta(t); return n > 1 ? 'Faltan ' + n + ' días' : n === 1 ? 'Es mañana' : n === 0 ? 'Es hoy' : 'Ya pasó'; }

  /* ======================== El cálculo ========================
     Sale de los datos: el sueldo mínimo del mes, la asignación familiar, la pensión y la salud de
     personal.js, y el régimen de cada contrato para la gratificación y la CTS. */
  function rmvDe(p) {
    var x = partes(p), dia = ms(x.anio, x.mes, 1);
    return [L.rmv].concat(P.rmvAntes).filter(function (r) { return ms(r.desde[0], r.desde[1], r.desde[2]) <= dia; })
      .sort(function (a, b) { return ms(b.desde[0], b.desde[1], b.desde[2]) - ms(a.desde[0], a.desde[1], a.desde[2]); })[0] || L.rmv;
  }
  // Los conceptos que se anotan a mano. El adelanto de sueldo no, si existe «Adelantos y préstamos»: ahí se da y aquí se descuenta solo
  function conceptosAMano() { return P.conceptos.filter(function (c) { return !(c.id === 'adelanto' && C.descuentosPersonal); }); }
  function conceptoDef(id) { return P.conceptos.find(function (c) { return c.id === id; }) || P.conceptos[0]; }
  function pensionDef(id) { return L.pensiones.find(function (x) { return x.id === id; }) || L.pensiones[0]; }
  function pensionTxt(f) {
    var p = pensionDef(f.pension), c = (p.comisiones || []).find(function (x) { return x.id === f.comision; });
    return p.nombre + (c ? ', ' + minus(c.nombre) : '');
  }
  function medioSueldo(id) { return D.mediosSueldo.find(function (m) { return m.id === id; }) || D.mediosSueldo[0]; }
  function cobraTxt(id) { return P.comoCobra[id] || minus(medioSueldo(id).nombre); }
  function lugarDe(medio, sede) { var l = P.lugarDePago[medio] || 'banco'; return l === 'caja' ? C.sede(sede).caja : l; }
  // Quién estuvo en la planilla de un mes: quien ya había entrado y no se había ido
  function trabajadoresDe(p) {
    var x = partes(p), ini = ms(x.anio, x.mes, 1, '00:00'), fin = ms(x.anio, x.mes + 1, 0, '23:59');
    return C.trabajadores({ todos: true }).filter(function (t) { return t.ingreso <= fin && (!t.cese || t.cese >= ini); });
  }
  // Los días del mes que se le pagan: todos, o desde que entró y hasta que se fue
  function diasDe(t, p) {
    var x = partes(p), ini = ms(x.anio, x.mes, 1, '00:00'), fin = ms(x.anio, x.mes + 1, 0, '23:59'), M = P.diasMes, d = M;
    if (t.ingreso > ini) d -= Math.min(M, new Date(t.ingreso).getDate() - 1);
    if (t.cese && t.cese < fin) d -= Math.max(0, M - Math.min(M, new Date(t.cese).getDate()));
    return Math.max(0, d);
  }
  /* Los días trabajados, las faltas, las tardanzas y las horas de más del mes. Los da el módulo de
     asistencia (C.resumenAsistencia(id, año, mes), con 0 = enero). Sus marcas de ejemplo empiezan a
     mitad de un mes: un mes se lee de ahí solo si el anterior también tiene marcas, es decir, si está
     entero. Los demás, y todos si ese módulo no está, salen del ejemplo de la planilla. */
  var conMarcas = {};
  function hayMarcas(p) {
    if (conMarcas[p] == null) {
      var x = partes(p);
      conMarcas[p] = typeof C.resumenAsistencia === 'function' && C.trabajadores({ todos: true }).some(function (t) {
        try { var r = C.resumenAsistencia(t.id, x.anio, x.mes) || {}; return num(r.dias) + num(r.faltas) > 0; } catch (err) { return false; }
      });
    }
    return conMarcas[p];
  }
  function asistenciaDe(t, p, dias) {
    var x = partes(p), r = null, real = hayMarcas(p) && hayMarcas(mover(p, -1));
    if (real) { try { r = C.resumenAsistencia(t.id, x.anio, x.mes); } catch (err) { r = null; } }
    if (!r) { real = false; r = (P.ejemplo.asistencia[mesesEntre(p, periodoDe(C.HOY))] || {})[t.id] || {}; }
    var faltas = num(r.faltas);
    return { real: real, dias: r.dias != null ? num(r.dias) : Math.max(0, dias - faltas), faltas: faltas, tardanzas: num(r.tardanzas), horasExtra: num(r.horasExtra),
      sinPago: num(r.diasPermisoSinPago), conPago: num(r.diasPermisoConPago), vacaciones: num(r.diasVacaciones), medico: num(r.diasMedico), feriados: num(r.feriadosTrabajados) };
  }
  // Lo que dice la asistencia de alguien en un mes, en una frase
  function asistenciaTxt(a) {
    var l = [C.cuenta(num(a.dias), 'día trabajado', 'días trabajados')];
    [['faltas', 'falta', 'faltas'], ['tardanzas', 'tardanza', 'tardanzas'], ['horasExtra', 'hora de más', 'horas de más'], ['vacaciones', 'día de vacaciones', 'días de vacaciones'],
      ['medico', 'día de descanso médico', 'días de descanso médico'], ['conPago', 'día de permiso con pago', 'días de permiso con pago'],
      ['sinPago', 'día de permiso sin pago', 'días de permiso sin pago'], ['feriados', 'feriado trabajado', 'feriados trabajados']
    ].forEach(function (k) { if (num(a[k[0]])) l.push(C.cuenta(num(a[k[0]]), k[1], k[2])); });
    return enLista(l);
  }
  // Los días del mes que no trabajó y no se pagan: las faltas y los permisos sin pago
  function sinPagar(a) { return num(a.faltas) + num(a.sinPago); }
  // Cuántos meses completos trabajó entre dos meses. «anio» es el año del último mes:
  // si el primero es mayor que el último, el tramo empieza el año anterior.
  function mesesCompletos(t, anio, m0, m1) {
    var n = 0, a0 = m0 > m1 ? anio - 1 : anio, total = (m1 - m0 + 12) % 12 + 1;
    for (var i = 0; i < total; i++) {
      var ini = ms(a0, m0 + i, 1, '23:59'), fin = ms(a0, m0 + i + 1, 0, '00:00');
      if (t.ingreso <= ini && (!t.cese || t.cese >= fin)) n++;
    }
    return n;
  }
  function vecesTxt(v) { return v === 1 ? 'Un sueldo' : v === 0.5 ? 'Medio sueldo' : pct(v) + ' del sueldo'; }
  // La gratificación del mes, si ese mes se paga y su régimen la trae: [gratificación, bonificación]
  function gratiDe(t, p, base) {
    var x = partes(p), i = L.fechas.gratificacion.findIndex(function (f) { return f[0] === x.mes; }), reg = C.regimenLaboral(t.regimen);
    if (i < 0 || !reg.gratificacion || t.cese) return [];
    var sem = P.semestres.gratificacion[i], total = (sem[1] - sem[0] + 12) % 12 + 1, meses = mesesCompletos(t, x.anio, sem[0], sem[1]);
    if (!meses) return [];
    var g = r2(reg.gratificacion * base * meses / total), como = vecesTxt(reg.gratificacion) + ', ' + meses + ' de ' + total + ' meses';
    var l = [{ id: 'gratificacion', nombre: 'Gratificación de ' + nombreMes(p), base: base, como: como, frase: como + ', sobre ' + C.soles(base), soles: g, norma: P.normas.gratificacion }];
    if (reg.bono) l.push({ id: 'bonificacion', nombre: 'Bonificación extraordinaria', base: g, pct: reg.bono, como: pct(reg.bono), frase: pct(reg.bono) + ' de ' + C.soles(g), soles: r2(g * reg.bono), norma: P.normas.bonificacion });
    return l;
  }
  // Lo que se deposita de CTS en una de sus fechas: parte del sueldo, más un sexto de la gratificación
  function ctsDe(t, anio, i) {
    var reg = C.regimenLaboral(t.regimen), sem = P.semestres.cts[i], f = L.fechas.cts[i];
    var meses = mesesCompletos(t, sem[1] <= f[0] ? anio : anio - 1, sem[0], sem[1]);
    if (!reg.cts || !meses) return 0;
    var bruto = C.sueldoBruto(t);
    return r2(reg.cts * (bruto + reg.gratificacion * bruto / 6) * meses / 12);
  }
  // Los conceptos a mano de un trabajador en un mes
  function conceptosDe(p, tid) { return S().conceptos.filter(function (c) { return c.estado === 'activo' && c.periodo === p && (!tid || c.t === tid); }); }
  // Una fila de la planilla: todo lo de un trabajador en un mes, línea por línea
  function calcular(t, p, o) {
    o = o || {};
    var M = P.diasMes, rmv = rmvDe(p), dias = diasDe(t, p), parte = dias / M, completo = dias >= M, sueldoMes = o.sueldo || t.sueldo;
    var asigMes = t.hijos ? r2(rmv.soles * L.asignacionFamiliar.pct) : 0, deDias = dias + ' de ' + M + ' días';
    var gana = [{ id: 'sueldo', nombre: 'Sueldo', base: sueldoMes, como: deDias, frase: completo ? 'El mes completo' : deDias + ' de ' + C.soles(sueldoMes),
      soles: r2(sueldoMes * parte), afecto: true }], resta = [];
    if (asigMes) gana.push({ id: 'asignacion', nombre: 'Asignación familiar', nota: 'Sobre el sueldo mínimo', base: rmv.soles, pct: L.asignacionFamiliar.pct,
      como: pct(L.asignacionFamiliar.pct) + (completo ? '' : ', ' + deDias), frase: pct(L.asignacionFamiliar.pct) + ' de ' + C.soles(rmv.soles) + (completo ? '' : ', ' + deDias),
      soles: r2(asigMes * parte), afecto: true, norma: P.normas.asignacion });
    conceptosDe(p, t.id).forEach(function (c) {
      var d = conceptoDef(c.concepto);
      (d.signo > 0 ? gana : resta).push({ id: d.id, cid: c.id, nombre: d.nombre + (c.de ? ', ajuste de ' + nombreMes(c.de) : ''), nota: c.nota, como: 'A mano', frase: 'Anotado a mano',
        soles: c.monto, afecto: d.afecto, aMano: true, norma: d.norma || '' });
    });
    // Los adelantos de sueldo y las cuotas de préstamos que se dieron en «Adelantos y préstamos» (contratos.js).
    // Ese dinero ya salió: aquí solo se descuenta, y no paga pensión ni salud
    if (C.descuentosPersonal) C.descuentosPersonal(t.id, p).forEach(function (x) {
      var adelanto = x.tipo === 'adelanto';
      resta.push({ id: x.tipo, nombre: adelanto ? 'Adelanto de sueldo' : 'Cuota de préstamo', nota: x.texto, como: adelanto ? 'Ya entregado' : 'Cuota',
        frase: adelanto ? 'Ya se lo entregó' : 'La cuota del mes', soles: x.monto, afecto: false, norma: '' });
    });
    function af(x) { return x.afecto; }
    var afecta = r2(suma(gana.filter(af)) - suma(resta.filter(af))), ganado = r2(suma(gana) - suma(resta.filter(af)));
    var desc = C.descuentosDe(t, afecta).map(function (x) {
      return { id: x.id, nombre: x.nombre, base: x.base, pct: x.pct, como: pct(x.pct), frase: pct(x.pct) + ' de ' + C.soles(x.base), soles: x.soles, norma: P.normas[t.pension] || '' };
    });
    var ap = C.aportesDe(t, afecta).map(function (x) {
      return x.fijo ? { id: x.id, nombre: x.nombre, como: 'Cuota fija', frase: 'Cuota fija al mes', soles: x.soles, norma: P.normas[x.id] || '' }
        : { id: x.id, nombre: x.nombre, base: x.base, pct: x.pct, como: pct(x.pct), frase: pct(x.pct) + ' de ' + C.soles(x.base), soles: x.soles, norma: P.normas[x.id] || '' };
    });
    var grati = gratiDe(t, p, r2(sueldoMes + asigMes));
    var descuentos = r2(suma(desc)), aportes = r2(suma(ap)), otras = r2(suma(resta.filter(function (x) { return !x.afecto; }))), gratiTotal = r2(suma(grati));
    return { t: t.id, nombre: t.nombre, corto: t.corto, iniciales: t.iniciales, cargo: C.cargoDe(t), sede: t.sede, doc: t.doc, celular: t.celular, ingreso: t.ingreso, cuenta: !!t.cuenta,
      regimen: t.regimen, pension: t.pension, comision: t.comision, cobra: t.cobra, dias: dias, asis: asistenciaDe(t, p, dias), sueldoMes: sueldoMes,
      sueldo: gana[0].soles, asignacion: asigMes ? gana[1].soles : 0, gana: gana, resta: resta, desc: desc, ap: ap, grati: grati,
      suma: r2(suma(gana.filter(function (x) { return x.aMano; }))), restas: r2(suma(resta)), afecta: afecta, ganado: ganado, descuentos: descuentos, aportes: aportes, otras: otras,
      neto: r2(ganado - descuentos - otras), gratiTotal: gratiTotal, costo: r2(ganado + aportes + gratiTotal) };
  }
  // Las filas de una planilla: fijas si ya se cerró; si no, se calculan con lo de hoy
  function filasDe(pl) { return pl.filas || trabajadoresDe(pl.periodo).map(function (t) { return calcular(t, pl.periodo); }); }
  function totalesDe(pl, filas) {
    filas = filas || filasDe(pl);
    var t = { gente: filas.length, neto: 0, grati: 0, pensiones: 0, aportes: 0, costo: 0, otras: 0, aparte: 0 };
    filas.forEach(function (f) {
      t.neto += f.neto; t.grati += f.gratiTotal; t.pensiones += f.descuentos; t.aportes += f.aportes; t.costo += f.costo; t.otras += f.otras;
      if (f.pension === P.pensionAparte) t.aparte += f.descuentos;
    });
    Object.keys(t).forEach(function (k) { t[k] = r2(t[k]); });
    t.recibe = r2(t.neto + t.grati);
    // Con la PLAME se paga la salud y la pensión que no va aparte
    t.plame = r2(t.pensiones - t.aparte + t.aportes);
    return t;
  }

  /* ======================== El estado ========================
     C.E.planilla: las planillas de cada mes, los conceptos a mano y lo que se marcó como hecho.
     Una planilla cerrada guarda sus filas: sus números ya no cambian. */
  function S() {
    var E = C.E;
    if (!E.planilla || E.planilla.v !== VERSION) {
      E.planilla = { v: VERSION, planillas: [], conceptos: [], hechas: {}, sig: 1 };
      sembrar(E.planilla);
      C.guardar();
    }
    return E.planilla;
  }
  function sembrar(s) {
    var X = P.ejemplo, hoyP = periodoDe(C.HOY), quien = X.quien;
    X.meses.forEach(function (m) {
      var p = mover(hoyP, -m.hace), x = partes(p), mes = nombreMes(p);
      (m.conceptos || []).forEach(function (c) {
        s.conceptos.push({ id: 'k' + s.sig++, periodo: p, t: c[0], concepto: c[1], monto: c[2], nota: c[3] || '', de: '', fecha: ms(x.anio, x.mes, c[4] || 15, '11:20'), quien: quien, estado: 'activo' });
      });
      var pl = { periodo: p, estado: 'abierta', cerrada: null, cerro: '', pagada: null, pago: '', filas: null, pagos: {}, boletas: {}, grati: {}, declarada: null, afp: null,
        historial: [{ fecha: ms(x.anio, x.mes, 1, '06:00'), texto: 'Se abrió la planilla de ' + mes, quien: '' }] };
      s.planillas.push(pl);
      if (m.abierta) return;
      var pago = diaPago(p), cierre = aHora(alHabil(correr(pago, -2), -1), '19:20');
      pl.filas = trabajadoresDe(p).map(function (t) { return calcular(t, p, { sueldo: (m.sueldos || {})[t.id] }); });
      pl.estado = 'pagada'; pl.cerrada = cierre; pl.cerro = quien; pl.pagada = pago; pl.pago = quien;
      var tot = totalesDe(pl, pl.filas);
      pl.historial.push({ fecha: cierre, texto: 'Cerró la planilla: ' + C.soles(tot.recibe) + ' para ' + C.cuenta(tot.gente, 'persona', 'personas'), quien: quien });
      pl.historial.push({ fecha: pago, texto: 'Pagó la planilla', quien: quien });
      pl.filas.forEach(function (f, i) {
        var imp = (m.impresa || []).indexOf(f.t) >= 0, sin = (m.sinAcuse || []).indexOf(f.t) >= 0;
        pl.pagos[f.t] = { fecha: pago, medio: f.cobra, lugar: lugarDe(f.cobra, f.sede) };
        pl.boletas[f.t] = { entregada: imp ? aHora(masHabiles(pago, 1), '10:15') : pago + 70 * 60000, como: imp ? 'impresa' : 'whatsapp',
          acuse: sin ? null : aHora(masHabiles(pago, 1), '08:40') + i * 23 * 60000, acuseComo: sin ? '' : imp ? 'firma' : f.cuenta ? 'sistema' : 'enlace' };
      });
      pl.historial.push({ fecha: pago + 70 * 60000, texto: 'Entregó las boletas', quien: quien });
      if (!m.sinPagarAfp && tot.aparte > 0) {
        pl.afp = { fecha: aHora(alHabil(correr(venceAfp(p), -1), -1), '11:10'), quien: quien, lugar: 'banco' };
        pl.historial.push({ fecha: pl.afp.fecha, texto: 'Pagó los aportes a las AFP: ' + C.soles(tot.aparte), quien: quien });
      }
      if (!m.sinDeclarar) {
        pl.declarada = { fecha: aHora(alHabil(correr(vencePlame(p), -3), -1), '10:30'), quien: quien, lugar: 'banco' };
        pl.historial.push({ fecha: pl.declarada.fecha, texto: 'Declaró la PLAME y pagó ' + C.soles(tot.plame), quien: quien });
      }
    });
    // La CTS que ya venció está depositada
    fechasCts(s).forEach(function (o) {
      if (C.diasHasta(o.vence) < 0) s.hechas[o.id] = { fecha: aHora(alHabil(correr(o.vence, -3), -1), '12:05'), quien: quien, lugar: 'banco' };
    });
  }
  function planilla(p) { return S().planillas.find(function (pl) { return pl.periodo === p; }); }
  function ordenadas() { return S().planillas.slice().sort(function (a, b) { return a.periodo < b.periodo ? 1 : -1; }); }
  // Adónde va lo que se corrige de un mes cerrado: al primer mes que todavía se puede cambiar
  function destinoDe(p) { var q = mover(p, 1), pl = planilla(q); while (pl && pl.estado !== 'abierta') { q = mover(q, 1); pl = planilla(q); } return q; }
  function reemplazar(pl, antes) { var l = S().planillas, i = l.indexOf(pl); if (i >= 0) l[i] = antes; }
  // El historial de una planilla solo se anexa; deshacer quita la anotación que se acaba de hacer
  function anotar(pl, texto) { var h = { fecha: C.ahora(), texto: texto, quien: yo() }; pl.historial.push(h); return h; }
  function desanotar(pl, h) { var i = pl ? pl.historial.indexOf(h) : -1; if (i >= 0) pl.historial.splice(i, 1); }
  // El dinero sale de un lugar como un gasto, con su nota (igual que una comisión)
  function sacar(lugar, monto, nota) {
    var m = { tipo: 'gasto', fecha: C.ahora(), lugar: lugar, monto: r2(monto), cat: P.gasto, nota: nota, quien: yo() };
    C.E.dinero.mov.push(m);
    return m;
  }
  function devolver(movs) { movs.forEach(function (m) { var i = C.E.dinero.mov.indexOf(m); if (i >= 0) C.E.dinero.mov.splice(i, 1); }); }
  // De dónde sale el dinero: lo que hay en cada lugar lo ve solo quien ve los saldos
  function lugaresHTML(id, sel) {
    var ve = C.veSaldos();
    return '<select class="control" id="' + id + '">' + D.lugaresDinero.map(function (l) { return opt(l.id, l.nombre + (ve ? ', hay ' + C.soles(C.saldoLugar(l.id)) : ''), sel); }).join('') + '</select>';
  }
  function noAlcanza(lugar, monto) {
    return monto > C.saldoLugar(lugar) + 0.005 ? 'En ' + C.lugar(lugar).nombre + ' hay ' + C.soles(C.saldoLugar(lugar)) + ' y salen ' + C.soles(monto) + '. Elija otro lugar o pase dinero antes.' : '';
  }

  /* ======================== Lo que hay que hacer y cuándo ========================
     El calendario: boletas, PLAME, aportes a las AFP, gratificación y CTS, cada una con su fecha. */
  function fechasCts(s) {
    var l = [], anio0 = new Date(C.HOY).getFullYear(), primera = (s || S()).planillas.reduce(function (a, pl) { return pl.periodo < a ? pl.periodo : a; }, periodoDe(C.HOY));
    var desde = ms(partes(primera).anio, partes(primera).mes, 1, '00:00'), hasta = correr(C.HOY, P.calendarioDias);
    [anio0 - 1, anio0, anio0 + 1].forEach(function (anio) {
      L.fechas.cts.forEach(function (f, i) {
        var vence = venceDe('cts', anio, f);
        if (vence < desde || vence > hasta) return;
        var gente = C.trabajadores().map(function (t) { return { corto: t.corto, soles: ctsDe(t, anio, i) }; }).filter(function (x) { return x.soles > 0; });
        if (gente.length) l.push({ id: 'cts-' + per(anio, f[0]), periodo: per(anio, f[0]), vence: vence, gente: gente, monto: r2(suma(gente)) });
      });
    });
    return l;
  }
  function obligaciones() {
    var s = S(), l = [], hasta = correr(C.HOY, P.calendarioDias);
    s.planillas.forEach(function (pl) {
      var p = pl.periodo, mes = nombreMes(p), filas = filasDe(pl), t = totalesDe(pl, filas), pagada = pl.estado === 'pagada', fija = pl.estado !== 'abierta';
      var sinEnt = filas.filter(function (f) { return !(pl.boletas[f.t] || {}).entregada; }), sinAc = filas.filter(function (f) { var b = pl.boletas[f.t]; return b && b.entregada && !b.acuse; });
      var entregas = filas.map(function (f) { return (pl.boletas[f.t] || {}).entregada || 0; });
      l.push({ id: 'boletas-' + p, tipo: 'boletas', periodo: p, vence: venceBoletas(pl), icono: 'file-text', titulo: 'Entregar las boletas de ' + mes,
        texto: !pagada ? 'Dentro de ' + C.cuenta(L.plazos.boletaDiasHabiles, 'día hábil', 'días hábiles') + ' después de pagar.'
          : sinEnt.length ? 'Falta entregar ' + C.cuenta(sinEnt.length, 'boleta', 'boletas') + ': ' + nombres(sinEnt) + '.'
          : sinAc.length ? 'Entregadas. Falta que ' + (sinAc.length === 1 ? 'confirme ' : 'confirmen ') + nombres(sinAc) + '.' : 'Entregadas y confirmadas.',
        hecho: pagada && !sinEnt.length ? { fecha: Math.max.apply(null, entregas) } : null, espera: !pagada, ruta: 'planilla-' + p, boton: 'Entregar', sinAcuse: pagada && !sinEnt.length ? sinAc : [] });
      l.push({ id: 'plame-' + p, tipo: 'plame', periodo: p, vence: vencePlame(p), icono: 'landmark', monto: t.plame, titulo: 'Declarar la PLAME de ' + mes,
        texto: 'Su RUC termina en ' + digitoRuc() + '. Con ella paga la salud y la ONP: ' + C.soles(t.plame) + '.', hecho: pl.declarada, espera: !fija, marca: fija, ruta: 'planilla-' + p });
      var aparte = filas.filter(function (f) { return f.pension === P.pensionAparte; });
      if (aparte.length) l.push({ id: 'afp-' + p, tipo: 'afp', periodo: p, vence: venceAfp(p), icono: 'hand-coins', monto: t.aparte, titulo: 'Pagar los aportes a las AFP de ' + mes,
        texto: 'De ' + nombres(aparte) + ': ' + C.soles(t.aparte) + '. Vence el ' + (ORDINAL[L.plazos.afpDiaHabil] || L.plazos.afpDiaHabil + '.º') + ' día hábil del mes siguiente.',
        hecho: pl.afp, espera: !fija, marca: fija, ruta: 'planilla-' + p });
      var g = filas.filter(function (f) { return f.gratiTotal > 0; });
      if (g.length) {
        var x = partes(p), f0 = L.fechas.gratificacion.find(function (f) { return f[0] === x.mes; }), pagos = g.map(function (f) { return (pl.grati[f.t] || {}).fecha || 0; });
        l.push({ id: 'grati-' + p, tipo: 'grati', periodo: p, vence: venceDe('gratificacion', x.anio, f0), icono: 'banknote', monto: r2(suma(g, function (f) { return f.gratiTotal; })), gente: g,
          titulo: 'Pagar la gratificación de ' + mes, texto: nombres(g) + ': ' + C.soles(suma(g, function (f) { return f.gratiTotal; })) + '. No lleva descuentos de pensión.',
          hecho: pagos.every(Boolean) ? { fecha: Math.max.apply(null, pagos) } : null, ruta: 'planilla-' + p, boton: 'Pagar' });
      }
    });
    fechasCts().forEach(function (o) {
      var cerca = C.diasHasta(o.vence) <= P.anticipoDias;
      l.push({ id: o.id, tipo: 'cts', periodo: o.periodo, vence: o.vence, icono: 'wallet', monto: o.monto, gente: o.gente, titulo: 'Depositar la CTS de ' + nombreMes(o.periodo),
        texto: nombres(o.gente) + ': ' + C.soles(o.monto) + '. Va a su cuenta de CTS, no a su mano.', hecho: s.hechas[o.id] || null, marca: cerca, espera: !cerca });
    });
    // La gratificación que viene y que todavía no tiene planilla
    var anio0 = new Date(C.HOY).getFullYear();
    [anio0, anio0 + 1].forEach(function (anio) {
      L.fechas.gratificacion.forEach(function (f) {
        var p = per(anio, f[0]), vence = venceDe('gratificacion', anio, f);
        if (planilla(p) || vence < C.HOY || vence > hasta) return;
        var g = C.trabajadores().filter(function (t) { return C.regimenLaboral(t.regimen).gratificacion > 0; });
        if (g.length) l.push({ id: 'grati-' + p, tipo: 'grati', periodo: p, vence: vence, icono: 'banknote', titulo: 'Pagar la gratificación de ' + nombreMes(p),
          texto: 'A ' + nombres(g) + '. Se paga con la planilla de ' + nombreMes(p) + '.', hecho: null, espera: true });
      });
    });
    return l.sort(function (a, b) { return a.vence - b.vence; });
  }
  // El estado de una fecha. «conDia»: el día ya está a la vista, así que dice cuánto falta
  function estadoObl(o, conDia) {
    if (o.hecho) return { t: (o.tipo === 'boletas' ? 'Entregadas el ' : 'Hecho el ') + C.fecha(o.hecho.fecha), tono: 'ok', ic: 'circle-check' };
    var n = C.diasHasta(o.vence);
    if (n < 0) return { t: may(C.cuando(o.vence, 'vence', 'venció')), tono: 'error', ic: 'alert' };
    return { t: conDia && n > 1 ? 'Faltan ' + n + ' días' : may(C.cuando(o.vence, 'vence', 'venció')), tono: n <= P.urgenteDias ? 'aviso' : 'neutro', ic: n <= P.urgenteDias ? 'clock' : 'calendar' };
  }
  function tonoDe(vence) { var n = C.diasHasta(vence); return n < 0 ? 'error' : n <= P.urgenteDias ? 'aviso' : ''; }
  // Lo que falta hacer: lo que vence pronto o ya venció, y las boletas que nadie confirmó.
  // «todo»: también lo que vence más adelante.
  function pendientes(todo) {
    var l = [];
    S().planillas.forEach(function (pl) {
      var p = pl.periodo, mes = nombreMes(p), dp = diaPago(p), n = C.diasHasta(dp), t = totalesDe(pl);
      if (pl.estado === 'cerrada') l.push({ id: 'pl-pagar-' + p, periodo: p, corto: 'pagar la planilla', tono: tonoDe(dp), icono: 'banknote', vence: dp,
        titulo: 'Pague la planilla de ' + mes + ': ' + C.soles(t.neto), texto: 'Ya está cerrada. A su gente le toca cobrar el ' + C.diaMes(dp) + '.', ruta: 'planilla-' + p, boton: 'Pagar' });
      else if (pl.estado === 'abierta' && (todo || n <= P.urgenteDias)) l.push({ id: 'pl-cerrar-' + p, periodo: p, corto: 'cerrar la planilla', tono: tonoDe(dp), icono: 'calculator', vence: dp,
        titulo: 'Cierre y pague la planilla de ' + mes, texto: 'A su gente le toca cobrar el ' + C.diaMes(dp) + '.', ruta: 'planilla-' + p, boton: 'Ver' });
    });
    obligaciones().forEach(function (o) {
      var mes = nombreMes(o.periodo);
      if (o.sinAcuse && o.sinAcuse.length) l.push({ id: 'pl-acuse-' + o.periodo, periodo: o.periodo, corto: 'que ' + (o.sinAcuse.length === 1 ? 'confirme ' : 'confirmen ') + nombres(o.sinAcuse), tono: 'aviso', icono: 'file-text', vence: o.vence,
        titulo: (o.sinAcuse.length === 1 ? '1 persona no ha confirmado' : o.sinAcuse.length + ' personas no han confirmado') + ' su boleta de ' + mes,
        texto: 'Falta ' + nombres(o.sinAcuse) + '. El acuse es su constancia de que la entregó.', ruta: 'planilla-' + o.periodo, boton: 'Ver' });
      if (o.hecho || o.espera || (!todo && C.diasHasta(o.vence) > P.avisarDias)) return;
      var a = { id: 'pl-' + o.id, periodo: o.periodo, tono: tonoDe(o.vence), icono: o.icono, vence: o.vence, ruta: o.ruta || 'planilla', boton: o.boton || 'Ver', texto: o.texto };
      if (o.tipo === 'plame') { a.titulo = 'Declare la planilla de ' + mes + ': ' + vencTxt(o.vence); a.corto = 'declarar la PLAME'; }
      if (o.tipo === 'afp') { a.titulo = 'Pague los aportes a las AFP de ' + mes + ': ' + vencTxt(o.vence); a.corto = 'pagar los aportes a las AFP'; }
      if (o.tipo === 'boletas') { a.titulo = 'Entregue las boletas de ' + mes + ': ' + vencTxt(o.vence); a.corto = 'entregar las boletas'; }
      if (o.tipo === 'grati') { a.titulo = 'Pague la gratificación de ' + (o.gente.length === 1 ? o.gente[0].corto : C.cuenta(o.gente.length, 'persona', 'personas')) + ' antes del ' + C.diaMes(o.vence); a.corto = 'pagar la gratificación'; }
      if (o.tipo === 'cts') { a.titulo = 'Deposite la CTS de ' + nombres(o.gente) + ': ' + vencTxt(o.vence); a.corto = 'depositar la CTS'; a.ruta = 'planilla'; }
      l.push(a);
    });
    return l.sort(function (a, b) { return a.vence - b.vence; });
  }
  /* Lo que no puede esperar, para Inicio: solo para quien calcula y paga la planilla, y solo si el
     plan la trae. [{ id, tono, icono, titulo, texto, ruta, boton }] */
  C.avisosPlanilla = function () {
    if (!C.yoPuedo('planilla') || !C.tieneFuncion('planilla')) return [];
    return pendientes().map(function (a) { return { id: a.id, tono: a.tono, icono: a.icono, titulo: a.titulo, texto: a.texto, ruta: a.ruta, boton: a.boton }; });
  };
  // El calendario de la planilla, para quien quiera mostrarlo en otra pantalla: [{ id, tipo, periodo, vence, titulo, texto, monto, hecho }].
  // Trae montos: solo lo recibe quien calcula la planilla o ve los sueldos.
  C.calendarioPlanilla = function () {
    if (!veTodo() || !C.tieneFuncion('planilla')) return [];
    return obligaciones().map(function (o) { return { id: o.id, tipo: o.tipo, periodo: o.periodo, vence: o.vence, titulo: o.titulo, texto: o.texto, monto: o.monto || 0, hecho: o.hecho ? o.hecho.fecha : null }; });
  };
  // En qué va la planilla de un mes ('abierta', 'cerrada' o 'pagada'), o null si ese mes no tiene planilla.
  // La usa el flujo de caja de gastos.js para no contar dos veces un sueldo ya pagado
  C.estadoPlanilla = function (p) { var pl = C.tieneFuncion('planilla') ? planilla(p) : null; return pl ? pl.estado : null; };
  // Las boletas de un trabajador, de la más nueva a la más vieja: [{ periodo, mes, neto, pagada, entregada, acuse, ruta }].
  // Solo las recibe el propio trabajador o quien ve los sueldos.
  C.boletasDe = function (id) {
    var t = C.trabajador(id);
    if (!t || !C.veSueldoDe(t) || !C.tieneFuncion('planilla')) return [];
    return boletasDe(id).map(function (x) {
      return { periodo: x.pl.periodo, mes: mesLargo(x.pl.periodo), neto: r2(x.f.neto + x.f.gratiTotal), pagada: x.pl.pagada, entregada: x.b.entregada || null, acuse: x.b.acuse || null, ruta: 'boleta-pago-' + x.pl.periodo + '-' + id };
    });
  };
  function boletasDe(id) {
    return ordenadas().filter(function (pl) { return pl.estado === 'pagada'; }).map(function (pl) {
      var f = (pl.filas || []).find(function (x) { return x.t === id; });
      return f ? { pl: pl, f: f, b: pl.boletas[id] || {} } : null;
    }).filter(Boolean);
  }
  function estadoPl(pl) {
    if (pl.estado === 'pagada') return { t: 'Pagada el ' + C.fecha(pl.pagada), tono: 'ok', ic: 'circle-check' };
    if (pl.estado === 'cerrada') return { t: 'Cerrada, por pagar', tono: 'aviso', ic: 'lock' };
    return { t: 'Abierta', tono: 'neutro', ic: 'pencil' };
  }
  function estadoBoleta(b) {
    if (!b || !b.entregada) return { t: 'Por entregar', tono: 'aviso', ic: 'clock' };
    if (!b.acuse) return { t: 'Entregada, sin confirmar', tono: 'aviso', ic: 'clock' };
    return { t: 'Confirmó el ' + C.fecha(b.acuse), tono: 'ok', ic: 'circle-check' };
  }

  /* ======================== Planilla: las planillas, el calendario y mis boletas ========================
     Propuesta: no está en las olas 0 a 4. Quien calcula la planilla o ve los sueldos ve todo;
     los demás, solo sus boletas. */
  C.ruta('planilla', function () {
    var ve = veTodo(), mio = C.miTrabajador(), tabs = [];
    if (ve) tabs.push(['planillas', 'Planillas'], ['calendario', 'Calendario']);
    if (mio) tabs.push(['mias', 'Mis boletas']);
    var tab = tabs.some(function (x) { return x[0] === vista.pestana; }) ? vista.pestana : (tabs[0] || [''])[0];
    var cuerpo = tab === 'planillas' ? planillasHTML() : tab === 'calendario' ? calendarioHTML() : tab === 'mias' ? misBoletasHTML(mio)
      : '<div class="tarjeta-plana">' + C.vacio({ icono: 'file-text', titulo: 'Aquí no hay boletas suyas', texto: 'Usted no está en la planilla de este negocio. La planilla la ve quien tiene el permiso «' + e((C.permisoDef('planilla') || {}).t || '') + '».' }) + '</div>';
    C.pantalla({ titulo: 'Planilla', activo: 'planilla', html: '<div class="pagina">' +
      C.encabezado({ titulo: ve ? 'Planilla' : 'Mis boletas de pago', bajada: ve ? 'Lo que paga a su gente cada mes, lo que se declara y cuándo vence.' : mio ? 'Lo que le pagaron cada mes, línea por línea.' : '' }) +
      (tabs.length > 1 ? C.pestanas('planilla', tabs, tab) : '') + '<div class="bloque">' + cuerpo + '</div></div>' });
  });
  C.acciones['pestana-planilla'] = function (v) { vista.pestana = v; C.resolver(); };

  function tareaHTML(a) {
    return '<div class="tarea"><span class="tarea__ico' + (a.tono ? ' tono-' + a.tono : '') + '">' + C.ic(a.icono) + '</span>' +
      '<div class="tarea__texto"><b>' + e(a.titulo) + '</b><span class="medio chico">' + e(a.texto) + '</span></div>' +
      '<span class="tarea__botones"><a class="btn btn-2" href="#' + e(a.ruta) + '">' + e(C.yoPuedo('planilla') ? a.boton : 'Ver') + '</a></span></div>';
  }
  function planillasHTML() {
    var lista = ordenadas(), pend = pendientes(), actual = lista.find(function (pl) { return pl.estado !== 'pagada'; }) || lista[0];
    if (!actual) return '<div class="tarjeta-plana">' + C.vacio({ icono: 'banknote', titulo: 'Todavía no hay planillas', texto: 'La primera se abre sola el primer día del mes, con las personas de «Trabajadores».' }) + '</div>';
    var ta = totalesDe(actual), dp = diaPago(actual.periodo), mes = nombreMes(actual.periodo), todos = pendientes(true), futuro = mover(lista[0].periodo, 1);
    // Los ajustes que ya esperan a la planilla que todavía no se abre
    var ajustes = conceptosDe(futuro), xf = partes(futuro);
    function falta(pl) {
      var x = todos.filter(function (a) { return a.periodo === pl.periodo; }).map(function (a) { return a.corto; });
      return x.length ? C.estadoHTML({ t: may(enLista(x)), tono: 'aviso', ic: 'clock' }) : C.estadoHTML({ t: 'Todo listo', tono: 'ok', ic: 'circle-check' });
    }
    return '<section class="cifras" aria-label="La planilla de ' + e(mes) + '">' +
        '<div class="cifra"><span class="rotulo">Recibe su gente en ' + e(mes) + '</span><b>' + C.soles(ta.recibe) + '</b><span class="suave chico">' + C.cuenta(ta.gente, 'persona', 'personas') + (ta.grati ? ', con la gratificación' : '') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Le cuesta en total</span><b>' + C.soles(ta.costo) + '</b><span class="suave chico">Con pensiones y aportes</span></div>' +
        '<div class="cifra"><span class="rotulo">' + (actual.estado === 'pagada' ? 'Se pagó' : 'Se paga') + '</span><b>' + e(may(C.diaMes(actual.pagada || dp))) + '</b><span class="suave chico">' + (actual.estado === 'pagada' ? 'Ya está pagada' : faltanTxt(dp)) + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Falta hacer</span><b>' + (pend.length ? C.cuenta(pend.length, 'cosa', 'cosas') : 'Nada') + '</b><span class="suave chico">' + (pend.length ? 'En los próximos ' + P.avisarDias + ' días' : 'Está al día') + '</span></div>' +
      '</section>' +
      (pend.length ? '<section class="bloque" aria-labelledby="pl-t-falta"><h2 id="pl-t-falta">Lo que no puede esperar</h2><div class="tarjeta-plana tareas">' + pend.map(tareaHTML).join('') + '</div></section>' : '') +
      '<section class="bloque" aria-labelledby="pl-t-meses"><div class="bloque__enc"><h2 id="pl-t-meses">Sus planillas</h2><span class="suave chico">' + e(diaPagoTxt()) + PROPUESTA + '</span></div>' +
        '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Mes</th><th>Estado</th><th class="der col-ancha">Personas</th><th class="der">Recibe su gente</th><th class="der">Costo total</th><th>Falta hacer</th></tr></thead><tbody>' +
        (ajustes.length ? '<tr><td class="nw"><div class="doble"><b class="peso">' + e(mesLargo(futuro)) + '</b><span>Se abre el ' + e(C.diaMes(ms(xf.anio, xf.mes, 1))) + '</span></div></td><td class="nw">' + C.estadoHTML({ t: 'Todavía no se abre', tono: 'neutro', ic: 'clock' }) + '</td><td class="der col-ancha">' + C.falta + '</td><td class="der">' + C.falta + '</td><td class="der">' + C.falta + '</td><td>' + C.cuenta(ajustes.length, 'ajuste anotado', 'ajustes anotados') + '</td></tr>' : '') +
        lista.map(function (pl) {
          var t = totalesDe(pl);
          return '<tr><td class="nw"><div class="doble"><a class="fila-enlace" href="#planilla-' + pl.periodo + '">' + e(mesLargo(pl.periodo)) + '</a><span>' + (pl.estado === 'pagada' ? 'Se pagó el ' + C.fecha(pl.pagada) : 'Se paga el ' + C.fecha(diaPago(pl.periodo))) + '</span></div></td>' +
            '<td class="nw">' + C.estadoHTML(estadoPl(pl)) + '</td><td class="der num col-ancha">' + t.gente + '</td><td class="der num peso">' + C.soles(t.recibe) + '</td><td class="der num">' + C.soles(t.costo) + '</td><td>' + falta(pl) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + lista.map(function (pl) {
          var t = totalesDe(pl);
          return '<a class="fila-movil" href="#planilla-' + pl.periodo + '"><b class="fila-movil__titulo">' + e(mesLargo(pl.periodo)) + '</b><b class="fila-movil__monto num">' + C.soles(t.recibe) + '</b>' +
            '<span class="fila-movil__meta suave chico">' + C.cuenta(t.gente, 'persona', 'personas') + '. Le cuesta ' + C.soles(t.costo) + '</span>' +
            '<span class="fila-movil__estado">' + C.estadoHTML(estadoPl(pl)) + '</span><span class="fila-movil__estado">' + falta(pl) + '</span></a>';
        }).join('') + '</div></div>' +
        (ajustes.length ? '<p class="suave chico solo-cel pl-sin-margen">' + e(mesLargo(futuro)) + ' todavía no se abre y ya tiene ' + C.cuenta(ajustes.length, 'ajuste anotado', 'ajustes anotados') + '.</p>' : '') +
      '</section>' + avisoLey();
  }

  /* ---------- El calendario ---------- */
  function obligacionHTML(o) {
    var d = new Date(o.vence), n = C.diasHasta(o.vence), tono = o.hecho ? ' tono-ok' : n < 0 ? ' tono-error' : n <= P.urgenteDias ? ' tono-aviso' : '';
    var boton = o.hecho || o.espera ? ''
      : o.marca ? (C.yoPuedo('planilla') ? '<button class="btn btn-2" data-accion="pl-hecho" data-id="' + e(o.id) + '">' + C.ic('check') + 'Ya lo hice</button>' : '')
      : o.ruta ? '<a class="btn btn-2" href="#' + e(o.ruta) + '">' + e(C.yoPuedo('planilla') && o.boton || 'Ver') + '</a>' : '';
    return '<div class="tarea"><span class="tarea__ico pl-dia' + tono + '"><b>' + d.getDate() + '</b><small>' + e(mesCorto(o.vence)) + '</small></span>' +
      '<div class="tarea__texto"><b>' + e(o.titulo) + '</b><span class="medio chico">' + e(o.texto) + '</span>' + C.estadoHTML(estadoObl(o, true)) + '</div>' +
      '<span class="tarea__botones">' + boton + '</span></div>';
  }
  function calendarioHTML() {
    var l = obligaciones(), hechas = l.filter(function (o) { return o.hecho; }).sort(function (a, b) { return b.vence - a.vence; });
    var vencidas = l.filter(function (o) { return !o.hecho && C.diasHasta(o.vence) < 0; }), vienen = l.filter(function (o) { return !o.hecho && C.diasHasta(o.vence) >= 0; });
    var grupo = function (id, titulo, lista, nota) {
      return lista.length ? '<section class="bloque" aria-labelledby="' + id + '"><div class="bloque__enc"><h2 id="' + id + '">' + titulo + '</h2>' + (nota ? '<span class="suave chico">' + nota + '</span>' : '') + '</div><div class="tarjeta-plana tareas">' + lista.map(obligacionHTML).join('') + '</div></section>' : '';
    };
    return (vencidas.length ? '<p class="aviso error">' + C.ic('alert') + '<span><b>' + C.cuenta(vencidas.length, 'fecha ya venció', 'fechas ya vencieron') + '.</b> Mientras antes lo haga, menor es la multa.</span></p>' : '') +
      grupo('pl-t-venc', 'Ya venció', vencidas) +
      grupo('pl-t-viene', 'Lo que viene', vienen, 'Hoy es ' + e(minus(C.fechaLarga(C.HOY)))) +
      (!vencidas.length && !vienen.length ? '<div class="tarjeta-plana">' + C.vacio({ icono: 'calendar', titulo: 'No tiene nada por vencer', texto: 'Cuando se abra la planilla del mes, sus fechas aparecen aquí.' }) + '</div>' : '') +
      grupo('pl-t-hecho', 'Ya hecho', hechas.slice(0, 8), hechas.length > 8 ? 'Lo último de ' + hechas.length : '') +
      '<p class="pl-ley">' + C.ic('info', 'ic-16') + '<span>Su negocio paga el último día hábil del mes.' + PROPUESTA + ' La PLAME vence según el último dígito de su RUC, que es ' + e(digitoRuc()) +
        ': el cronograma de aquí es de ejemplo y SUNAT publica el de cada año. ' + e(L.aviso) + '</span></p>';
  }

  /* ---------- Mis boletas ---------- */
  function misBoletasHTML(t) {
    var l = boletasDe(t.id), sin = l.filter(function (x) { return x.b.entregada && !x.b.acuse; }), ult = l[0], abierta = ordenadas().find(function (pl) { return pl.estado !== 'pagada'; });
    if (!l.length) return '<div class="tarjeta-plana">' + C.vacio({ icono: 'file-text', titulo: 'Todavía no tiene boletas', texto: 'Su primera boleta aparece aquí cuando le paguen' + (abierta ? ': le toca cobrar el ' + e(C.diaMes(diaPago(abierta.periodo))) : '') + '.' }) + '</div>';
    return '<section class="cifras" aria-label="Sus pagos">' +
        '<div class="cifra"><span class="rotulo">Su último pago</span><b>' + C.soles(ult.f.neto + ult.f.gratiTotal) + '</b><span class="suave chico">' + e(may(nombreMes(ult.pl.periodo))) + ', el ' + C.fecha(ult.pl.pagada) + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Boletas por confirmar</span><b>' + (sin.length || 'Ninguna') + '</b><span class="suave chico">' + (sin.length ? 'Confirme que las recibió' : 'Está al día') + '</span></div>' +
        (abierta ? '<div class="cifra"><span class="rotulo">Su próximo pago</span><b>' + e(may(C.diaMes(diaPago(abierta.periodo)))) + '</b><span class="suave chico">La planilla de ' + e(nombreMes(abierta.periodo)) + '</span></div>' : '') +
      '</section>' +
      '<section class="bloque" aria-labelledby="pl-t-mias"><h2 id="pl-t-mias">Mis boletas</h2><div class="tabla-caja lista-simple">' + l.map(function (x) {
        var p = x.pl.periodo, pago = x.pl.pagos[t.id] || {};
        return '<div class="fila-ajuste"><span class="tarea__ico' + (x.b.acuse ? ' tono-ok' : ' tono-aviso') + '">' + C.ic('file-text') + '</span>' +
          '<span class="fila-ajuste__texto"><a class="enlace" href="#boleta-pago-' + p + '-' + e(t.id) + '">' + e(mesLargo(p)) + '</a>' +
            '<span class="suave chico">Recibió ' + C.soles(x.f.neto + x.f.gratiTotal) + ' el ' + C.fecha(x.pl.pagada) + ', ' + e(cobraTxt(pago.medio || x.f.cobra)) + '</span></span>' +
          '<span class="fila-ajuste__fin">' + C.estadoHTML(x.b.acuse ? { t: 'Confirmó el ' + C.fecha(x.b.acuse), tono: 'ok', ic: 'circle-check' } : x.b.entregada ? { t: 'Por confirmar', tono: 'aviso', ic: 'clock' } : { t: 'Se la entregan pronto', tono: 'neutro', ic: 'clock' }) +
            (x.b.entregada && !x.b.acuse ? '<button class="btn btn-2" data-accion="pl-acuse" data-p="' + p + '" data-id="' + e(t.id) + '">' + C.ic('check') + 'Recibí mi boleta</button>' : '') + '</span></div>';
      }).join('') + '</div></section>' +
      '<p class="pl-ley">' + C.ic('info', 'ic-16') + '<span>Al confirmar queda anotado el día y la hora. Solo usted y quien lleva la planilla ven sus boletas.</span></p>';
  }

  /* ======================== El mes ========================
     Propuesta: no está en las olas 0 a 4. Lo que recibe cada quien, línea por línea, y los cinco
     pasos del mes: revisar, cerrar, pagar, entregar las boletas y descargar lo que se declara. */
  // Una línea: qué, sobre cuánto, qué porcentaje, cuánto y qué norma. En el celular, la cuenta va en una frase.
  function lineaHTML(x, o) {
    o = o || {};
    return '<div class="pl-linea">' +
      '<span class="pl-linea__que">' + e(x.nombre) + (x.nota ? '<small>' + e(x.nota) + '</small>' : '') +
        (x.norma ? '<small class="pl-en-papel">' + e(x.norma) + '</small>' : '') +
        '<small class="solo-cel">' + e([x.frase, x.norma].filter(Boolean).join('. ')) + '</small>' +
        (o.quitar && x.cid ? '<button class="enlace chico" data-accion="pl-concepto-quitar" data-id="' + e(x.cid) + '">Quitar</button>' : '') + '</span>' +
      '<span class="num solo-compu">' + (x.base != null ? C.soles(x.base) : C.falta) + '</span>' +
      '<span class="solo-compu">' + e(x.como || '') + '</span>' +
      '<b class="num">' + (o.resta ? '−' : '') + C.soles(x.soles) + '</b>' +
      '<span class="pl-linea__norma solo-compu">' + (x.norma ? e(x.norma) : C.falta) + '</span></div>';
  }
  function grupoHTML(titulo, lineas, o, total) {
    if (!lineas.length) return '';
    return '<div class="pl-grupo"><h3>' + e(titulo) + '</h3>' +
      (!o.enc ? '' : '<div class="pl-linea pl-linea-enc solo-compu"><span>Qué</span><span class="num">Sobre cuánto</span><span>Porcentaje</span><span class="num">Cuánto</span><span class="pl-linea__norma">Norma</span></div>') +
      lineas.map(function (x) { return lineaHTML(x, o); }).join('') +
      '<div class="pl-linea pl-linea-total"><span class="pl-linea__que">' + e(total[0]) + '</span><b class="num">' + total[1] + '</b></div></div>';
  }
  // Todo lo de un trabajador en el mes, en cuatro grupos
  function detalleHTML(f, o) {
    o = o || {};
    return grupoHTML('Lo que gana', f.gana, { quitar: o.quitar, enc: true }, ['Gana en el mes', C.soles(suma(f.gana))]) +
      grupoHTML('Lo que se le descuenta', f.resta.concat(f.desc), { resta: true, quitar: o.quitar }, ['Se le descuenta', '−' + C.soles(f.restas + f.descuentos)]) +
      grupoHTML('Gratificación', f.grati, {}, ['Recibe aparte, sin descuentos', C.soles(f.gratiTotal)]) +
      grupoHTML('Lo que aporta el negocio', f.ap, {}, ['No se le descuenta al trabajador', C.soles(f.aportes)]);
  }
  // Un paso del mes: su número, qué es, y su estado o su botón
  function pasoHTML(n, o) {
    var est = o.hecho ? { t: 'Hecho', tono: 'ok', ic: 'circle-check' } : o.botones ? null : o.ahora ? { t: 'Ahora', tono: 'neutro', ic: 'arrow-right' } : { t: 'Después', tono: 'neutro', ic: 'clock' };
    return '<div class="tarea"><span class="tarea__ico pl-n' + (o.hecho ? ' tono-ok' : '') + '" aria-hidden="true">' + n + '</span>' +
      '<div class="tarea__texto"><b>' + e(o.titulo) + '</b><span class="medio chico">' + o.texto + '</span></div>' +
      '<span class="tarea__botones">' + (est ? C.estadoHTML(est) : '') + (o.botones || '') + '</span></div>' + (o.dentro || '');
  }
  function historialHTML(h) {
    return '<section class="tarjeta bloque" aria-labelledby="pl-t-hist"><h2 id="pl-t-hist">Historial</h2><ol class="lista-simple pl-historial">' +
      h.slice().reverse().map(function (x) {
        return '<li>' + C.ic('history', 'ic-16') + '<span>' + e(x.texto) + '<br><span class="suave chico">' + e(x.quien ? C.persona(x.quien).nombre : 'Coddvisor') + ', ' + C.fecha(x.fecha) + ' a las ' + C.hora(x.fecha) + '</span></span></li>';
      }).join('') + '</ol></section>';
  }
  // Cuánto recibe de gratificación cada vez, más o menos, para saber si pasa el tope de la renta de quinta
  function gratiAnual(f) { var reg = C.regimenLaboral(f.regimen); return r2(reg.gratificacion * (f.sueldoMes + (f.dias ? f.asignacion / f.dias * P.diasMes : 0)) * (1 + reg.bono)); }

  C.ruta(/^planilla-(\d{4}-\d{2})$/, function (p) {
    var pl = planilla(p);
    if (!pl) { C.rutas['no-existe'](); return; }
    var mes = nombreMes(p), filas = filasDe(pl), t = totalesDe(pl, filas), abierta = pl.estado === 'abierta', cerrada = pl.estado === 'cerrada', pagada = pl.estado === 'pagada';
    var puede = C.yoPuedo('planilla'), dp = diaPago(p), obl = obligaciones().filter(function (o) { return o.periodo === p; });
    var oPlame = obl.find(function (o) { return o.tipo === 'plame'; }), oAfp = obl.find(function (o) { return o.tipo === 'afp'; }), oGrati = obl.find(function (o) { return o.tipo === 'grati'; }), oBol = obl.find(function (o) { return o.tipo === 'boletas'; });
    var sinEnt = filas.filter(function (f) { return !(pl.boletas[f.t] || {}).entregada; }), sinAc = filas.filter(function (f) { var b = pl.boletas[f.t]; return b && b.entregada && !b.acuse; });
    var gratiFalta = oGrati && !oGrati.hecho, destino = destinoDe(p), declarado = !!(oPlame.hecho && (!oAfp || oAfp.hecho));
    // Un solo botón ámbar: lo que toca ahora. La gratificación va primero porque vence antes de fin de mes
    var ambar = gratiFalta ? 'grati' : abierta ? 'cerrar' : cerrada ? 'pagar' : sinEnt.length ? 'entregar' : '';
    function btn(cual, attrs, texto) { return '<button class="btn ' + (ambar === cual ? 'btn-principal' : 'btn-2') + '" ' + attrs + '>' + texto + '</button>'; }
    C.anotarSueldo(null, 'Planilla de ' + mes);

    var porMedio = D.mediosSueldo.map(function (m) { var n = filas.filter(function (f) { return f.cobra === m.id; }).length; return n ? n + ' ' + cobraTxt(m.id) : ''; }).filter(Boolean);
    var salio = []; Object.keys(pl.pagos).forEach(function (k) { var n = C.lugar(pl.pagos[k].lugar).nombre; if (salio.indexOf(n) < 0) salio.push(n); });
    var faltaMes = C.diasHasta(ms(partes(p).anio, partes(p).mes + 1, 0));
    // Quién faltó o tuvo permiso sin pago y todavía no lleva su descuento: el sistema avisa, la dueña decide
    var sinDesc = !abierta ? [] : filas.filter(function (f) { return sinPagar(f.asis) > 0 && !conceptosDe(p, f.t).some(function (c) { return conceptoDef(c.concepto).porFalta; }); });

    var descarga = function (que) { return '<button class="btn btn-2" data-accion="pl-descargar" data-que="' + que + '" data-p="' + p + '">' + C.ic('download') + 'Descargar</button>'; };
    var hecho = function (o) { return puede && !o.hecho && o.marca ? '<button class="btn btn-2" data-accion="pl-hecho" data-id="' + e(o.id) + '">' + C.ic('check') + 'Ya lo hice</button>' : ''; };
    var dentro = function (o, titulo, que) {
      return '<div class="tarea b2-dentro"><div class="tarea__texto"><b>' + e(titulo) + '</b><span class="medio chico">' + e(o.texto) + '</span>' + C.estadoHTML(estadoObl(o)) + '</div>' +
        '<span class="tarea__botones">' + descarga(que) + hecho(o) + '</span></div>';
    };
    var pasos = '<section class="bloque" aria-labelledby="pl-t-pasos"><h2 id="pl-t-pasos">Los pasos del mes</h2><div class="tarjeta-plana tareas">' +
      pasoHTML(1, { titulo: 'Revise lo que recibe cada quien', hecho: !abierta, ahora: abierta,
        texto: abierta ? C.cuenta(t.gente, 'persona', 'personas') + '. Agregue los bonos, adelantos o descuentos del mes.' +
            (sinDesc.length ? ' A ' + nombres(sinDesc) + (sinDesc.length > 1 ? ' les falta el descuento por los días que no trabajaron.' : ' le falta el descuento por los días que no trabajó.') : '')
          : 'Revisada: ' + C.cuenta(t.gente, 'persona', 'personas') + '.',
        botones: abierta && puede ? '<button class="btn btn-2" data-accion="pl-concepto" data-p="' + p + '">' + C.ic('plus') + 'Agregar un concepto</button>' : '' }) +
      pasoHTML(2, { titulo: 'Cierre la planilla', hecho: !abierta, ahora: abierta,
        texto: abierta ? 'Fija los números del mes. Después, lo que se corrija va como ajuste al mes siguiente.' + (faltaMes > P.urgenteDias ? ' A ' + e(mes) + ' le faltan ' + faltaMes + ' días: lo que pase después de cerrar ya no entra.' : '')
          : 'La cerró ' + e(C.persona(pl.cerro).corto) + ' el ' + C.fecha(pl.cerrada) + '. Sus números ya no cambian.',
        botones: abierta && puede ? btn('cerrar', 'data-accion="pl-cerrar" data-p="' + p + '"', C.ic('lock') + 'Cerrar la planilla')
          : cerrada && puede ? '<button class="btn btn-2" data-accion="pl-reabrir" data-p="' + p + '">' + C.ic('undo') + 'Reabrir</button>' : '' }) +
      pasoHTML(3, { titulo: 'Pague a su gente', hecho: pagada, ahora: cerrada,
        texto: pagada ? 'Pagó ' + C.soles(t.neto) + ' el ' + C.fecha(pl.pagada) + '. Salió de: ' + e(salio.join(', ')) + '.'
          : C.soles(t.neto) + ' para ' + C.cuenta(t.gente, 'persona', 'personas') + ': ' + e(enLista(porMedio)) + '. Les toca cobrar el ' + e(C.diaMes(dp)) + '.',
        botones: cerrada && puede ? btn('pagar', 'data-accion="pl-pagar" data-p="' + p + '"', C.ic('banknote') + 'Pagar ' + C.soles(t.neto)) : '' }) +
      pasoHTML(4, { titulo: 'Entregue las boletas', hecho: pagada && !sinEnt.length, ahora: pagada,
        texto: !pagada ? 'Tiene ' + C.cuenta(L.plazos.boletaDiasHabiles, 'día hábil', 'días hábiles') + ' después de pagar. Cada persona confirma que la recibió.'
          : sinEnt.length ? 'Falta entregar ' + C.cuenta(sinEnt.length, 'boleta', 'boletas') + ': ' + e(vencTxt(oBol.vence)) + '.'
          : sinAc.length ? 'Entregadas. Falta que ' + (sinAc.length === 1 ? 'confirme ' : 'confirmen ') + e(nombres(sinAc)) + '.' : 'Entregadas y confirmadas por todos.',
        botones: pagada && sinEnt.length && puede ? btn('entregar', 'data-accion="pl-entregar-todas" data-p="' + p + '"', C.ic('whatsapp') + 'Enviar todas por WhatsApp') : '' }) +
      pasoHTML(5, { titulo: 'Descargue lo que se declara', hecho: declarado, ahora: !abierta,
        texto: abierta ? 'El archivo de la PLAME y el de los aportes a las AFP salen cuando cierre la planilla.' : declarado ? 'Declarado y pagado. Los archivos siguen aquí por si se los piden.' : 'Los archivos salen de esta planilla, listos para cargarlos. Marque «Ya lo hice» cuando declare y pague.',
        dentro: abierta ? '' : dentro(oPlame, 'La PLAME de ' + mes, 'plame') + (oAfp ? dentro(oAfp, 'Los aportes a las AFP', 'afp') : '') }) +
      '</div></section>';

    var grati = '';
    if (oGrati) {
      grati = '<section class="bloque" aria-labelledby="pl-t-grati"><div class="bloque__enc"><h2 id="pl-t-grati">Gratificación de ' + e(mes) + '</h2><span class="suave chico">Se paga aparte, hasta el ' + e(C.diaMes(oGrati.vence)) + '</span></div><div class="tabla-caja lista-simple">' +
        filas.filter(function (f) { return f.gratiTotal > 0; }).map(function (f) {
          var g = pl.grati[f.t];
          return '<div class="fila-ajuste"><span class="tarea__ico' + (g ? ' tono-ok' : '') + '">' + C.ic('banknote') + '</span><span class="fila-ajuste__texto"><b>' + e(f.nombre) + '</b>' +
            '<span class="suave chico">' + f.grati.map(function (x) { return e(x.nombre) + ': ' + e(minus(x.frase)) + ' = ' + C.soles(x.soles); }).join('. ') + '.</span></span>' +
            '<span class="fila-ajuste__fin"><b class="num">' + C.soles(f.gratiTotal) + '</b>' + C.estadoHTML(g ? { t: 'Pagada el ' + C.fecha(g.fecha), tono: 'ok', ic: 'circle-check' } : estadoObl(oGrati)) +
            (!g && puede ? btn('grati', 'data-accion="pl-grati-pagar" data-p="' + p + '" data-id="' + e(f.t) + '"', C.ic('banknote') + 'Pagar') : '') + '</span></div>';
        }).join('') + '</div></section>';
    }

    var boletas = !pagada ? '' : '<section class="bloque" aria-labelledby="pl-t-bol"><div class="bloque__enc"><h2 id="pl-t-bol">Boletas y acuses</h2><span class="suave chico">Por WhatsApp va con un enlace para confirmar.' + PROPUESTA + '</span></div><div class="tabla-caja lista-simple">' +
      filas.map(function (f) {
        var b = pl.boletas[f.t] || {}, attrs = 'data-p="' + p + '" data-id="' + e(f.t) + '"';
        var texto = !b.entregada ? 'Recibió ' + C.soles(f.neto) + ' ' + cobraTxt(f.cobra) + '. Celular ' + f.celular
          : 'Se le entregó ' + P.entregas[b.como] + ' el ' + C.fecha(b.entregada) + (b.acuse ? '. Confirmó ' + P.acuses[b.acuseComo || 'sistema'] + ', a las ' + C.hora(b.acuse) : '. Todavía no confirma');
        var bot = !puede ? '' : !b.entregada ? '<button class="btn btn-2" data-accion="pl-entregar" ' + attrs + ' data-como="whatsapp">' + C.ic('whatsapp') + 'Por WhatsApp</button><button class="btn btn-2" data-accion="pl-entregar" ' + attrs + ' data-como="impresa">' + C.ic('printer') + 'Impresa</button>'
          : b.acuse ? '' : b.como === 'impresa' ? '<button class="btn btn-2" data-accion="pl-acuse-papel" ' + attrs + '>' + C.ic('pencil') + 'Firmó su copia</button>'
          : '<button class="btn btn-2" data-accion="pl-recordar" ' + attrs + '>' + C.ic('whatsapp') + 'Recordarle</button>';
        return '<div class="fila-ajuste"><span class="tarea__ico' + (b.acuse ? ' tono-ok' : ' tono-aviso') + '">' + C.ic('file-text') + '</span>' +
          '<span class="fila-ajuste__texto"><a class="enlace" href="#boleta-pago-' + p + '-' + e(f.t) + '">' + e(f.nombre) + '</a><span class="suave chico">' + e(texto) + '.</span></span>' +
          '<span class="fila-ajuste__fin">' + C.estadoHTML(estadoBoleta(b)) + bot + '</span></div>';
      }).join('') + '</div></section>';

    // La tabla: una fila por trabajador, que se abre con sus líneas
    var abiertaK = function (f) { return !!vista.abierta[p + '|' + f.t]; };
    var hastaHoy = abierta && p === periodoDe(C.HOY), verAsis = !!C.rutas.asistencia && C.yoPuedo('asistencia');
    var pieDet = function (f) {
      return '<p class="pl-ley">' + C.ic('clock', 'ic-16') + '<span>Asistencia de ' + e(mes) + (hastaHoy ? ', hasta hoy' : '') + ': ' + e(asistenciaTxt(f.asis)) + '.' +
          (verAsis && f.asis.real ? ' <a class="enlace" href="#asistencia">Ver la asistencia</a>' : '') + '</span></p>' +
        '<div class="pl-pie"><span class="medio chico">Recibe ' + C.soles(f.neto) + (f.gratiTotal ? ' de sueldo y ' + C.soles(f.gratiTotal) + ' de gratificación' : '') + ', ' + e(cobraTxt(f.cobra)) + '. ' +
          e(C.regimenLaboral(f.regimen).nombre) + ', ' + e(pensionTxt(f)) + '.</span><span class="botones">' +
        (puede ? '<button class="btn btn-2" data-accion="pl-concepto" data-p="' + p + '" data-id="' + e(f.t) + '">' + C.ic('plus') + (abierta ? 'Agregar un concepto' : 'Anotar un ajuste') + '</button>' : '') +
        '<a class="btn btn-2" href="#boleta-pago-' + p + '-' + e(f.t) + '">' + C.ic('file-text') + (pagada ? 'Ver su boleta' : 'Ver cómo va su boleta') + '</a></span></div>';
    };
    var sub = function (f) { return e(f.cargo) + '. ' + e(C.regimenLaboral(f.regimen).nombre) + ', ' + e(pensionDef(f.pension).nombre) + (f.dias < P.diasMes ? '. Le tocan ' + f.dias + ' de ' + P.diasMes + ' días' : ''); };
    var tabla = '<section class="bloque" aria-labelledby="pl-t-gente"><div class="bloque__enc"><h2 id="pl-t-gente">Lo que recibe cada quien</h2><span class="suave chico">' + (filas.some(function (f) { return f.asis.real; }) ? 'Los días y las faltas vienen de la asistencia' + (hastaHoy ? ', hasta hoy' : '') + '. ' : '') + 'Toque una fila para ver sus líneas.</span></div>' +
      '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Trabajador</th><th class="der">Sueldo</th><th class="der pl-col-media">Asignación familiar</th><th class="der">Días</th><th class="der">Faltas</th>' +
        '<th class="der">Se suma</th><th class="der">Se resta</th><th class="der">Descuentos de ley</th><th class="der">Recibe</th><th class="angosta"><span class="oculto">Abrir</span></th></tr></thead><tbody>' +
        filas.map(function (f) {
          var ab = abiertaK(f);
          return '<tr class="clic" data-accion="pl-abrir" data-id="' + e(f.t) + '"><td><div class="doble"><b class="peso">' + e(f.nombre) + '</b><span>' + sub(f) + '</span></div></td>' +
            '<td class="der num">' + C.soles(f.sueldo) + '</td><td class="der num pl-col-media">' + (f.asignacion ? C.soles(f.asignacion) : C.falta) + '</td><td class="der num">' + f.asis.dias + '</td>' +
            '<td class="der num">' + (f.asis.faltas || C.falta) + '</td><td class="der num">' + (f.suma ? '+' + C.soles(f.suma) : C.falta) + '</td>' +
            '<td class="der num">' + (f.restas ? '−' + C.soles(f.restas) : C.falta) + '</td><td class="der num">−' + C.soles(f.descuentos) + '</td><td class="der num peso">' + C.soles(f.neto) + '</td>' +
            '<td class="angosta"><button class="btn-ico pl-chev" data-accion="pl-abrir" data-id="' + e(f.t) + '" aria-expanded="' + ab + '" aria-label="Ver las líneas de ' + e(f.corto) + '">' + C.ic('chevron-down') + '</button></td></tr>' +
            '<tr class="pl-det" data-pl-det="' + e(f.t) + '"' + (ab ? '' : ' hidden') + '><td colspan="10"><div class="pl-detalle">' + detalleHTML(f, { quitar: abierta && puede }) + pieDet(f) + '</div></td></tr>';
        }).join('') + '</tbody><tfoot><tr><td>' + C.cuenta(t.gente, 'persona', 'personas') + '</td><td class="der num">' + C.soles(suma(filas, function (f) { return f.sueldo; })) + '</td>' +
          '<td class="der num pl-col-media">' + C.soles(suma(filas, function (f) { return f.asignacion; })) + '</td><td></td><td></td><td class="der num">+' + C.soles(suma(filas, function (f) { return f.suma; })) + '</td>' +
          '<td class="der num">−' + C.soles(suma(filas, function (f) { return f.restas; })) + '</td><td class="der num">−' + C.soles(t.pensiones) + '</td><td class="der num">' + C.soles(t.neto) + '</td><td></td></tr></tfoot></table></div>' +
        '<div class="filas">' + filas.map(function (f) {
          var ab = abiertaK(f), extra = [f.asis.faltas ? C.cuenta(f.asis.faltas, 'falta', 'faltas') : '', f.suma ? 'se suma ' + C.soles(f.suma) : '', f.restas ? 'se resta ' + C.soles(f.restas) : ''].filter(Boolean);
          return '<button class="fila-movil" data-accion="pl-abrir" data-id="' + e(f.t) + '" aria-expanded="' + ab + '"><b class="fila-movil__titulo">' + e(f.nombre) + '</b><b class="fila-movil__monto num">' + C.soles(f.neto) + '</b>' +
            '<span class="fila-movil__meta suave chico">' + e(f.cargo) + '. Sueldo ' + C.soles(f.sueldo) + ', ' + C.cuenta(f.asis.dias, 'día trabajado', 'días trabajados') + (extra.length ? '. ' + e(may(extra.join(', '))) : '') + '</span></button>' +
            '<div class="pl-det-cel" data-pl-det="' + e(f.t) + '"' + (ab ? '' : ' hidden') + '><div class="pl-detalle">' + detalleHTML(f, { quitar: abierta && puede }) + pieDet(f) + '</div></div>';
        }).join('') + '</div></div></section>';

    // La renta de quinta: el sistema avisa, no calcula (propuesta)
    var tope = P.quinta.uit * P.quinta.libres, conQuinta = filas.filter(function (f) { return (f.ganado / Math.max(1, f.dias) * P.diasMes) * 12 + 2 * gratiAnual(f) > tope; });
    var quinta = '<p class="pl-ley">' + C.ic('info', 'ic-16') + '<span>' + (conQuinta.length
      ? 'A ' + e(nombres(conQuinta)) + ' le toca retención de renta de quinta, porque en el año pasa de ' + C.soles(tope) + '. Coddvisor todavía no la calcula: pídasela a su contador y agréguela como descuento.'
      : 'Renta de quinta: nadie de su personal pasa de ' + C.soles(tope) + ' al año, así que no se le retiene.') + PROPUESTA + ' ' + e(L.aviso) + '</span></p>';

    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['planilla', 'Planilla'], titulo: 'Planilla de ' + mes + ' de ' + partes(p).anio,
        bajada: C.estadoHTML(estadoPl(pl)) + ' <span class="medio">' + (abierta ? 'Todavía puede cambiarla. A su gente le toca cobrar el ' + e(C.diaMes(dp)) + '.'
          : cerrada ? 'Sus números ya no cambian. Antes de pagar todavía puede reabrirla.' : 'Lo que haya que corregir va como ajuste a ' + e(nombreMes(destino)) + '.') + '</span>',
        acciones: !abierta && puede ? '<button class="btn btn-2" data-accion="pl-concepto" data-p="' + p + '">' + C.ic('plus') + 'Anotar un ajuste</button>' : '' }) +
      '<section class="cifras" aria-label="El mes en cuatro cifras">' +
        '<div class="cifra"><span class="rotulo">Recibe su gente</span><b>' + C.soles(t.recibe) + '</b><span class="suave chico">' + (t.grati ? C.soles(t.neto) + ' de sueldos y ' + C.soles(t.grati) + ' de gratificación' : C.cuenta(t.gente, 'persona', 'personas')) + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Se descuenta para pensiones</span><b>' + C.soles(t.pensiones) + '</b><span class="suave chico">ONP y AFP: sale del sueldo de cada quien</span></div>' +
        '<div class="cifra"><span class="rotulo">Aporta el negocio</span><b>' + C.soles(t.aportes) + '</b><span class="suave chico">Por la salud de su gente</span></div>' +
        '<div class="cifra"><span class="rotulo">Costo total</span><b>' + C.soles(t.costo) + '</b><span class="suave chico">' + (t.otras ? 'Con ' + C.soles(t.otras) + ' de adelantos y otros descuentos' : 'La suma de las tres') + '</span></div>' +
      '</section>' + grati + pasos + boletas + tabla + quinta + historialHTML(pl.historial) + '</div>';
    C.pantalla({ titulo: 'Planilla de ' + mes, activo: 'planilla', html: html });
  });

  /* ---------- Agregar un concepto, o anotar un ajuste para el mes que sigue ---------- */
  function abrirConcepto(pl, tid) {
    var p = pl.periodo, ajuste = pl.estado !== 'abierta', destino = ajuste ? destinoDe(p) : p, hayDestino = !!planilla(destino);
    var gente = filasDe(pl).filter(function (f) { var t = C.trabajador(f.t); return !ajuste || (t && t.situacion === 'activo'); });
    if (!gente.length) { C.aviso('En esta planilla no hay a quién anotarle un concepto.', { icono: 'info' }); return; }
    var st = { t: tid && gente.some(function (f) { return f.t === tid; }) ? tid : gente[0].t, concepto: P.conceptos[0].id };
    C.panel({
      titulo: ajuste ? 'Anotar un ajuste' : 'Agregar un concepto',
      html: (ajuste ? '<p class="aviso info">' + C.ic('info') + '<span>La planilla de ' + e(nombreMes(p)) + ' ya está cerrada. El ajuste va a la de <b>' + e(nombreMes(destino)) + '</b>' + (hayDestino ? '' : ', que todavía no se abre') + ', y dice de qué mes viene.</span></p>' : '') +
        campo('pc-t', '¿A quién?', '<select class="control" id="pc-t">' + gente.map(function (f) { return opt(f.t, f.nombre, st.t); }).join('') + '</select>') +
        campo('pc-c', '¿Qué es?', '<select class="control" id="pc-c">' + conceptosAMano().map(function (c) { return opt(c.id, c.nombre, st.concepto); }).join('') + '</select>', '<span id="pc-que"></span>') +
        campo('pc-monto', '¿Cuánto?', '<input class="control control-monto" id="pc-monto" inputmode="decimal" autocomplete="off" placeholder="S/ 0.00" data-foco>', '<span id="pc-pista"></span>') +
        campo('pc-nota', 'Nota (si quiere)', '<input class="control" id="pc-nota" maxlength="80" autocomplete="off" placeholder="Por ejemplo: por la campaña de fin de año">') +
        '<div id="pc-queda"></div>',
      pie: '<button class="btn btn-principal" id="pc-ok">' + C.ic('check') + (ajuste ? 'Anotar el ajuste' : 'Agregar') + '</button>',
      alMontar: function (el) {
        var selT = el.querySelector('#pc-t'), selC = el.querySelector('#pc-c'), monto = el.querySelector('#pc-monto');
        function hoy() { var t = C.trabajador(st.t); return hayDestino && planilla(destino).estado === 'abierta' && t ? calcular(t, destino) : null; }
        function pintar() {
          var d = conceptoDef(st.concepto), f = gente.find(function (x) { return x.t === st.t; }), n = C.leerMonto(monto.value), ahora = hoy();
          el.querySelector('#pc-que').textContent = d.texto + ' ' + (d.signo > 0 ? 'Se suma a lo que recibe.' : 'Se resta de lo que recibe.') + ' ' +
            (d.afecto ? 'Entra a la base de la pensión y la salud.' : 'No cambia la base de la pensión ni la salud.');
          var dia = r2(f.sueldoMes / P.diasMes);
          var no = [f.asis.faltas ? 'faltó ' + C.cuenta(f.asis.faltas, 'día', 'días') : '', num(f.asis.sinPago) ? 'tuvo ' + C.cuenta(f.asis.sinPago, 'día', 'días') + ' de permiso sin pago' : ''].filter(Boolean);
          el.querySelector('#pc-pista').textContent = d.porFalta ? (no.length ? 'En ' + nombreMes(p) + ' ' + enLista(no) + ': serían ' + C.soles(dia * sinPagar(f.asis)) + '. ' : '') + 'Un día de su sueldo es ' + C.soles(dia) + '.'
            : d.porHora ? (num(f.asis.horasExtra) ? 'La asistencia marca ' + C.cuenta(f.asis.horasExtra, 'hora de más', 'horas de más') + ' en ' + nombreMes(p) + '. ' : '') +
              'Una hora de su sueldo es ' + C.soles(dia / L.jornada.horasDia) + '. Las horas de más llevan recargo: confírmelo con su contador.' : '';
          var q = el.querySelector('#pc-queda');
          if (!ahora) { q.innerHTML = ''; return; }
          var con = n > 0 ? simular(st, n, destino) : null;
          q.innerHTML = '<div class="vuelto"><span class="medio">' + e(f.corto) + ' recibirá en ' + e(nombreMes(destino)) + '</span><b>' + C.soles(con ? con.neto : ahora.neto) + '</b></div>' +
            (con ? '<p class="campo__nota">Hoy recibe ' + C.soles(ahora.neto) + '. Su pensión pasa de ' + C.soles(ahora.descuentos) + ' a ' + C.soles(con.descuentos) + '.</p>' : '');
        }
        selT.addEventListener('change', function () { st.t = selT.value; pintar(); });
        selC.addEventListener('change', function () { st.concepto = selC.value; pintar(); });
        monto.addEventListener('input', function () { errorEn(el, 'pc-monto', ''); pintar(); });
        el.querySelector('#pc-ok').addEventListener('click', function () {
          var n = C.leerMonto(monto.value), d = conceptoDef(st.concepto), ahora = hoy(), f = gente.find(function (x) { return x.t === st.t; });
          if (errorEn(el, 'pc-monto', isNaN(n) || n <= 0 ? 'Escriba cuánto es.' : d.signo < 0 && ahora && n > ahora.neto + 0.005 ? 'Es más de lo que recibe en ' + nombreMes(destino) + ' (' + C.soles(ahora.neto) + ').' : '')) return;
          var s = S(), c = { id: 'k' + s.sig++, periodo: destino, t: st.t, concepto: st.concepto, monto: r2(n), nota: el.querySelector('#pc-nota').value.trim(), de: ajuste ? p : '', fecha: C.ahora(), quien: yo(), estado: 'activo' };
          s.conceptos.push(c);
          var donde = planilla(destino), h = donde ? anotar(donde, (ajuste ? 'Anotó un ajuste de ' + nombreMes(p) + ' para ' : 'Agregó a ') + f.corto + ': ' + minus(d.nombre) + ', ' + C.soles(c.monto)) : null;
          if (!ajuste) vista.abierta[p + '|' + st.t] = true;
          C.guardar(); C.cerrarTodo(); repintar();
          C.aviso(ajuste ? 'Anotó el ajuste. Va a la planilla de ' + nombreMes(destino) + '.' : 'Agregó ' + minus(d.nombre) + ' de ' + C.soles(c.monto) + ' a ' + f.corto + '.', { icono: d.signo > 0 ? 'plus' : 'minus', boton: 'Deshacer', fn: function () {
            c.estado = 'eliminado'; desanotar(donde, h); C.guardar(); repintar();
          } });
        });
        pintar();
      }
    });
  }
  // Cómo quedaría alguien con un concepto más, sin guardarlo
  function simular(st, n, destino) {
    var s = S(), c = { id: 'prueba', periodo: destino, t: st.t, concepto: st.concepto, monto: r2(n), nota: '', estado: 'activo' };
    s.conceptos.push(c);
    var f = calcular(C.trabajador(st.t), destino);
    s.conceptos.splice(s.conceptos.indexOf(c), 1);
    return f;
  }

  /* ---------- Pagar: de qué lugar sale el dinero de cada quien ---------- */
  function abrirPago(pl) {
    var p = pl.periodo, mes = nombreMes(p), filas = filasDe(pl).filter(function (f) { return f.neto > 0; }), grupos = [];
    D.mediosSueldo.forEach(function (m) {
      var g = filas.filter(function (f) { return f.cobra === m.id; });
      if (g.length) grupos.push({ medio: m, filas: g, total: r2(suma(g, function (f) { return f.neto; })), lugar: lugarDe(m.id, g[0].sede) });
    });
    var total = r2(suma(grupos, function (g) { return g.total; }));
    C.panel({
      titulo: 'Pagar la planilla de ' + mes,
      html: '<div class="vuelto"><span class="medio">Va a pagar a ' + C.cuenta(filas.length, 'persona', 'personas') + '</span><b>' + C.soles(total) + '</b></div>' +
        '<p class="medio chico pl-sin-margen">Cada quien cobra por su medio. Diga de dónde sale el dinero de cada grupo.</p>' +
        grupos.map(function (g, i) {
          return campo('pg-' + i, e(g.medio.nombre) + ': ' + C.soles(g.total), lugaresHTML('pg-' + i, g.lugar),
            e(g.filas.map(function (f) { return f.corto + ', ' + C.soles(f.neto); }).join('; ')));
        }).join('') +
        '<p class="campo__nota">Queda como un gasto en «' + e(P.gasto) + '», con su nota. Después tiene ' + C.cuenta(L.plazos.boletaDiasHabiles, 'día hábil', 'días hábiles') + ' para entregar las boletas.</p>',
      pie: '<button class="btn btn-principal" id="pg-ok">' + C.ic('banknote') + 'Pagar ' + C.soles(total) + '</button>',
      alMontar: function (el) {
        el.querySelector('#pg-ok').addEventListener('click', function () {
          var por = {}, mal = false;
          grupos.forEach(function (g, i) { g.lugar = el.querySelector('#pg-' + i).value; por[g.lugar] = r2((por[g.lugar] || 0) + g.total); });
          grupos.forEach(function (g, i) { var txt = mal ? '' : noAlcanza(g.lugar, por[g.lugar]); errorEn(el, 'pg-' + i, txt); if (txt) mal = true; });
          if (mal) return;
          // Sacar dinero del negocio pide el código que llega al correo de quien paga
          C.dosPasos({ texto: 'Para pagar ' + C.soles(total) + ' de la planilla de ' + mes + ', escriba el código que le enviamos a su correo.', boton: 'Pagar ' + C.soles(total), fn: function () {
            var antes = C.copia(pl), ahora = C.ahora(), movs = [];
            Object.keys(por).forEach(function (lugar) {
              var gente = [].concat.apply([], grupos.filter(function (g) { return g.lugar === lugar; }).map(function (g) { return g.filas; }));
              movs.push(sacar(lugar, por[lugar], 'Planilla de ' + mes + ': ' + nombres(gente)));
            });
            grupos.forEach(function (g) { g.filas.forEach(function (f) { pl.pagos[f.t] = { fecha: ahora, medio: f.cobra, lugar: g.lugar }; }); });
            pl.estado = 'pagada'; pl.pagada = ahora; pl.pago = yo();
            anotar(pl, 'Pagó la planilla: ' + C.soles(total) + ' a ' + C.cuenta(filas.length, 'persona', 'personas'));
            C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso('Pagó la planilla de ' + mes + ': ' + C.soles(total) + '. Ahora entregue las boletas.', { icono: 'banknote', boton: 'Deshacer', fn: function () {
              devolver(movs); reemplazar(pl, antes); C.guardar(); C.resolver();
            } });
          } });
        });
      }
    });
  }
  /* ---------- Pagar la gratificación de alguien ---------- */
  function abrirGrati(pl, tid) {
    var p = pl.periodo, mes = nombreMes(p), f = filasDe(pl).find(function (x) { return x.t === tid; });
    if (!f || !f.gratiTotal || pl.grati[tid]) return;
    C.panel({
      titulo: 'Pagar la gratificación de ' + f.corto,
      html: '<dl class="resumen-filas">' + f.grati.map(function (x) { return '<dt>' + e(x.nombre) + '<br><span class="suave chico">' + e(x.frase) + '. ' + e(x.norma) + '</span></dt><dd class="num">' + C.soles(x.soles) + '</dd>'; }).join('') +
          '<dt class="grande">Recibe</dt><dd class="grande num">' + C.soles(f.gratiTotal) + '</dd></dl>' +
        campo('gr-de', '¿De dónde sale el dinero?', lugaresHTML('gr-de', lugarDe(f.cobra, f.sede)), e(f.corto) + ' cobra ' + e(cobraTxt(f.cobra)) + '. La gratificación no lleva descuentos de pensión.'),
      pie: '<button class="btn btn-principal" id="gr-ok">' + C.ic('banknote') + 'Pagar ' + C.soles(f.gratiTotal) + '</button>',
      alMontar: function (el) {
        el.querySelector('#gr-ok').addEventListener('click', function () {
          var de = el.querySelector('#gr-de').value;
          if (errorEn(el, 'gr-de', noAlcanza(de, f.gratiTotal))) return;
          C.dosPasos({ texto: 'Para pagar ' + C.soles(f.gratiTotal) + ' de gratificación a ' + f.corto + ', escriba el código que le enviamos a su correo.', boton: 'Pagar ' + C.soles(f.gratiTotal), fn: function () {
            var m = sacar(de, f.gratiTotal, 'Gratificación de ' + mes + ': ' + f.nombre);
            pl.grati[tid] = { fecha: C.ahora(), lugar: de, quien: yo() };
            var h = anotar(pl, 'Pagó la gratificación de ' + f.corto + ': ' + C.soles(f.gratiTotal));
            C.guardar(); C.cerrarTodo(); repintar();
            C.aviso('Pagó ' + C.soles(f.gratiTotal) + ' de gratificación a ' + f.corto + '. Salió de ' + C.lugar(de).nombre + '.', { icono: 'banknote', boton: 'Deshacer', fn: function () {
              devolver([m]); delete pl.grati[tid]; desanotar(pl, h); C.guardar(); repintar();
            } });
          } });
        });
      }
    });
  }
  /* ---------- «Ya lo hice»: lo que se declara o se paga fuera del sistema ---------- */
  function abrirHecho(id) {
    var o = obligaciones().find(function (x) { return x.id === id; });
    if (!o || o.hecho || !o.marca) return;
    var pl = o.tipo === 'cts' ? null : planilla(o.periodo), t = pl ? totalesDe(pl) : null, mes = nombreMes(o.periodo);
    var lineas = o.tipo === 'plame' ? [['Salud: EsSalud y SIS', t.aportes], ['Pensiones de la ONP', r2(t.pensiones - t.aparte)]]
      : o.tipo === 'afp' ? filasDe(pl).filter(function (f) { return f.pension === P.pensionAparte; }).map(function (f) { return [f.nombre, f.descuentos]; })
      : o.gente.map(function (g) { return [g.corto, g.soles]; });
    var hizo = o.tipo === 'plame' ? 'Declaró la PLAME de ' + mes : o.tipo === 'afp' ? 'Pagó los aportes a las AFP de ' + mes : 'Depositó la CTS de ' + mes;
    var nota = o.tipo === 'plame' ? 'PLAME de ' + mes + ': salud y ONP' : o.tipo === 'afp' ? 'Aportes a las AFP de ' + mes : 'CTS de ' + mes + ': ' + nombres(o.gente);
    C.panel({
      titulo: o.tipo === 'plame' ? 'Ya declaré la PLAME de ' + mes : o.tipo === 'afp' ? 'Ya pagué los aportes de ' + mes : 'Ya deposité la CTS de ' + mes,
      html: '<dl class="resumen-filas">' + lineas.map(function (x) { return '<dt>' + e(x[0]) + '</dt><dd class="num">' + C.soles(x[1]) + '</dd>'; }).join('') +
          '<dt class="grande">Pagó</dt><dd class="grande num">' + C.soles(o.monto) + '</dd></dl>' +
        campo('yh-de', '¿De dónde salió el dinero?', lugaresHTML('yh-de', 'banco'), 'Queda como un gasto de hoy en «' + e(P.gasto) + '».') +
        campo('yh-num', 'Número de la constancia (si quiere)', '<input class="control mono" id="yh-num" maxlength="24" autocomplete="off" placeholder="Por ejemplo: 0123456789">', 'Para encontrarla si se la piden.'),
      pie: '<button class="btn btn-principal" id="yh-ok">' + C.ic('check') + 'Ya lo hice</button>',
      alMontar: function (el) {
        el.querySelector('#yh-ok').addEventListener('click', function () {
          var de = el.querySelector('#yh-de').value;
          if (errorEn(el, 'yh-de', noAlcanza(de, o.monto))) return;
          var s = S(), m = sacar(de, o.monto, nota), hecho = { fecha: C.ahora(), quien: yo(), lugar: de, constancia: el.querySelector('#yh-num').value.trim() };
          if (o.tipo === 'plame') pl.declarada = hecho; else if (o.tipo === 'afp') pl.afp = hecho; else s.hechas[o.id] = hecho;
          var h = pl ? anotar(pl, hizo + ': ' + C.soles(o.monto)) : null;
          C.guardar(); C.cerrarTodo(); repintar();
          C.aviso('Anotado. ' + hizo + ': salieron ' + C.soles(o.monto) + ' de ' + C.lugar(de).nombre + '.', { icono: 'circle-check', boton: 'Deshacer', fn: function () {
            devolver([m]);
            if (o.tipo === 'plame') pl.declarada = null; else if (o.tipo === 'afp') pl.afp = null; else delete s.hechas[o.id];
            desanotar(pl, h);
            C.guardar(); repintar();
          } });
        });
      }
    });
  }

  Object.assign(C.acciones, {
    // Abre o cierra las líneas de un trabajador, sin volver a pintar la pantalla
    'pl-abrir': function (el) {
      var id = el.dataset.id, k = C.actual().replace('planilla-', '') + '|' + id, ab = !vista.abierta[k];
      vista.abierta[k] = ab;
      document.querySelectorAll('[data-pl-det="' + id + '"]').forEach(function (n) { n.hidden = !ab; });
      document.querySelectorAll('button[data-accion="pl-abrir"][data-id="' + id + '"]').forEach(function (n) { n.setAttribute('aria-expanded', String(ab)); });
    },
    'pl-concepto': function (el) { var pl = planilla(el.dataset.p); if (pl) abrirConcepto(pl, el.dataset.id); },
    // Quitar un concepto de una planilla abierta: no se borra, cambia su estado
    'pl-concepto-quitar': function (el) {
      var c = S().conceptos.find(function (x) { return x.id === el.dataset.id; }), pl = c && planilla(c.periodo);
      if (!c || !pl || pl.estado !== 'abierta') return;
      var d = conceptoDef(c.concepto);
      c.estado = 'eliminado';
      var h = anotar(pl, 'Quitó a ' + C.trabajador(c.t).corto + ': ' + minus(d.nombre) + ', ' + C.soles(c.monto));
      C.guardar(); repintar();
      C.aviso('Quitó ' + minus(d.nombre) + ' de ' + C.soles(c.monto) + '.', { icono: 'minus', boton: 'Deshacer', fn: function () { c.estado = 'activo'; desanotar(pl, h); C.guardar(); repintar(); } });
    },
    // Cerrar fija los números: es delicado y pide el código del correo
    'pl-cerrar': function (el) {
      var pl = planilla(el.dataset.p);
      if (!pl || pl.estado !== 'abierta') return;
      var mes = nombreMes(pl.periodo), filas = filasDe(pl), t = totalesDe(pl, filas);
      C.dosPasos({ texto: 'Al cerrar, los números de ' + mes + ' quedan fijos: ' + C.soles(t.neto) + ' para ' + C.cuenta(t.gente, 'persona', 'personas') + '. Para cerrarla, escriba el código que le enviamos a su correo.', boton: 'Cerrar la planilla', fn: function () {
        var antes = C.copia(pl);
        pl.filas = C.copia(filas); pl.estado = 'cerrada'; pl.cerrada = C.ahora(); pl.cerro = yo();
        anotar(pl, 'Cerró la planilla: ' + C.soles(t.neto) + ' para ' + C.cuenta(t.gente, 'persona', 'personas'));
        C.guardar(); C.resolver();
        C.aviso('Cerró la planilla de ' + mes + '. Ya puede pagarla.', { icono: 'lock', boton: 'Deshacer', fn: function () { reemplazar(pl, antes); C.guardar(); C.resolver(); } });
      } });
    },
    // Antes de pagar se puede reabrir: sus números se vuelven a calcular
    'pl-reabrir': function (el) {
      var pl = planilla(el.dataset.p);
      if (!pl || pl.estado !== 'cerrada') return;
      var antes = C.copia(pl), mes = nombreMes(pl.periodo);
      pl.filas = null; pl.estado = 'abierta'; pl.cerrada = null; pl.cerro = '';
      anotar(pl, 'Reabrió la planilla');
      C.guardar(); C.resolver();
      C.aviso('Reabrió la planilla de ' + mes + '. Sus números se vuelven a calcular.', { icono: 'undo', boton: 'Deshacer', fn: function () { reemplazar(pl, antes); C.guardar(); C.resolver(); } });
    },
    'pl-pagar': function (el) { var pl = planilla(el.dataset.p); if (pl && pl.estado === 'cerrada') abrirPago(pl); },
    'pl-grati-pagar': function (el) { var pl = planilla(el.dataset.p); if (pl) abrirGrati(pl, el.dataset.id); },
    // Entregar una boleta: por WhatsApp (se abre con el mensaje listo y usted lo envía) o impresa
    'pl-entregar': function (el) {
      var pl = planilla(el.dataset.p), id = el.dataset.id, como = el.dataset.como, f = pl && filasDe(pl).find(function (x) { return x.t === id; });
      if (!f || pl.estado !== 'pagada') return;
      var texto = como === 'whatsapp' ? 'Se abre WhatsApp con la boleta de ' + f.corto + ' y su enlace para confirmar. Usted lo envía.' : 'Se mandó a imprimir la boleta de ' + f.corto + '. Pídale que firme su copia.';
      var icono = como === 'whatsapp' ? 'whatsapp' : 'printer';
      if (pl.boletas[id] && pl.boletas[id].entregada) { C.aviso(texto, { icono: icono }); return; }
      pl.boletas[id] = { entregada: C.ahora(), como: como, acuse: null, acuseComo: '' };
      var h = anotar(pl, 'Entregó la boleta de ' + f.corto + ', ' + P.entregas[como]);
      C.guardar(); repintar();
      C.aviso(texto, { icono: icono, boton: 'Deshacer', fn: function () { delete pl.boletas[id]; desanotar(pl, h); C.guardar(); repintar(); } });
    },
    'pl-entregar-todas': function (el) {
      var pl = planilla(el.dataset.p);
      if (!pl || pl.estado !== 'pagada') return;
      var faltan = filasDe(pl).filter(function (f) { return !(pl.boletas[f.t] || {}).entregada; }), ahora = C.ahora();
      if (!faltan.length) return;
      faltan.forEach(function (f) { pl.boletas[f.t] = { entregada: ahora, como: 'whatsapp', acuse: null, acuseComo: '' }; });
      var h = anotar(pl, 'Entregó ' + C.cuenta(faltan.length, 'boleta', 'boletas') + ' por WhatsApp');
      C.guardar(); repintar();
      C.aviso('Se abre WhatsApp con ' + C.cuenta(faltan.length, 'boleta lista', 'boletas listas') + ', cada una con su enlace para confirmar. Usted las envía.', { icono: 'whatsapp', boton: 'Deshacer', fn: function () {
        faltan.forEach(function (f) { delete pl.boletas[f.t]; }); desanotar(pl, h); C.guardar(); repintar();
      } });
    },
    // El acuse de una boleta impresa lo anota quien lleva la planilla, cuando el trabajador firma su copia
    'pl-acuse-papel': function (el) {
      var pl = planilla(el.dataset.p), id = el.dataset.id, b = pl && pl.boletas[id], t = C.trabajador(id);
      if (!b || b.acuse || !t) return;
      b.acuse = C.ahora(); b.acuseComo = 'firma';
      var h = anotar(pl, 'Anotó que ' + t.corto + ' firmó su copia de la boleta');
      C.guardar(); repintar();
      C.aviso('Anotado: ' + t.corto + ' firmó su copia.', { icono: 'circle-check', boton: 'Deshacer', fn: function () { b.acuse = null; b.acuseComo = ''; desanotar(pl, h); C.guardar(); repintar(); } });
    },
    'pl-recordar': function (el) {
      var t = C.trabajador(el.dataset.id);
      if (t) C.aviso('Se abre WhatsApp para recordarle a ' + t.corto + ' que confirme su boleta. Usted lo envía.', { icono: 'whatsapp' });
    },
    // «Recibí mi boleta»: solo el propio trabajador. Queda el día y la hora.
    'pl-acuse': function (el) {
      var pl = planilla(el.dataset.p), id = el.dataset.id, b = pl && pl.boletas[id], mio = C.miTrabajador();
      if (!b || !b.entregada || b.acuse || !mio || mio.id !== id) return;
      b.acuse = C.ahora(); b.acuseComo = 'sistema';
      var h = anotar(pl, 'Confirmó que recibió su boleta');
      C.guardar(); repintar();
      C.aviso('Listo: quedó anotado que recibió su boleta de ' + nombreMes(pl.periodo) + '.', { icono: 'circle-check', boton: 'Deshacer', fn: function () { b.acuse = null; b.acuseComo = ''; desanotar(pl, h); C.guardar(); repintar(); } });
    },
    'pl-descargar': function (el) {
      var a = P.archivos[el.dataset.que] || P.archivos.plame;
      C.aviso('En el sistema real se descarga ' + a.nombre + ' de ' + nombreMes(el.dataset.p) + '. ' + a.texto, { icono: 'download' });
    },
    'pl-hecho': function (el) { abrirHecho(el.dataset.id); },
    'pl-imprimir': function (el) { C.aviso('En el sistema real se abre la boleta de ' + el.dataset.nombre + ', lista para imprimir o guardar como PDF.', { icono: 'printer' }); }
  });

  /* ======================== La boleta de pago ========================
     Propuesta: no está en las olas 0 a 4. La boleta como documento: los datos del negocio y del
     trabajador, lo que gana, lo que se le descuenta, lo que aporta el negocio y lo que recibe.
     La abre el propio trabajador o quien ve los sueldos, y queda anotado quién la miró. */
  C.ruta(/^boleta-pago-(\d{4}-\d{2})-[a-z0-9-]+$/, function (p) {
    var id = C.actual().slice(('boleta-pago-' + p + '-').length), pl = planilla(p), t = C.trabajador(id);
    var f = pl && t ? (pl.filas ? pl.filas.find(function (x) { return x.t === id; }) : trabajadoresDe(p).indexOf(t) >= 0 ? calcular(t, p) : null) : null;
    if (!f) { C.rutas['no-existe'](); return; }
    var mio = C.miTrabajador(), propio = !!mio && mio.id === id, mes = nombreMes(p), pagada = pl.estado === 'pagada';
    if (!C.veSueldoDe(t)) {
      C.pantallaSinPermiso('ver-sueldos', { titulo: 'Boleta de pago', activo: 'planilla', volver: ['planilla', 'Planilla'], texto: 'Cada persona ve solo sus propias boletas.', boton: ['planilla', 'Ver mis boletas'] });
      return;
    }
    var volver = veTodo() ? ['planilla-' + p, 'Planilla de ' + mes] : ['planilla', 'Mis boletas'];
    // El trabajador ve su boleta cuando ya le pagaron: antes, los números todavía pueden cambiar
    if (!pagada && !veTodo()) {
      C.pantalla({ titulo: 'Boleta de pago', activo: 'planilla', html: '<div class="pagina">' + C.encabezado({ volver: volver, titulo: 'Boleta de pago' }) +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'clock', titulo: 'Su boleta de ' + mes + ' todavía no está lista', texto: 'Aparece aquí cuando le paguen: le toca cobrar el ' + e(C.diaMes(diaPago(p))) + '.' }) + '</div></div>' });
      return;
    }
    C.anotarSueldo(t, 'Boleta de pago');
    var b = pl.boletas[id] || {}, pago = pl.pagos[id], g = pl.grati[id], nd = C.E.negocioDatos || {}, sede = C.sede(f.sede), puede = C.yoPuedo('planilla');
    var dato = function (r, v) { return '<div><dt>' + e(r) + '</dt><dd>' + v + '</dd></div>'; };
    var papel = '<article class="papel pl-boleta" aria-label="Boleta de pago de ' + e(f.nombre) + '"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="papel__cuerpo">' +
      '<div class="papel__neg"><div><b>' + e(nd.nombre || C.negocio().nombre) + '</b><span class="suave chico pl-bloque">RUC ' + e(nd.ruc || '') + '<br>' + e(sede.direccion || 'Sede ' + sede.nombre) + '</span></div>' +
        '<div class="papel__tipo"><b class="peso">Boleta de pago</b><span class="suave pl-bloque">' + e(mesLargo(p)) + '</span></div></div>' +
      '<dl class="pl-datos">' + dato('Trabajador', e(f.nombre)) + dato('DNI', '<span class="mono">' + e(f.doc) + '</span>') + dato('Puesto', e(f.cargo)) + dato('Sede', e(sede.nombre)) +
        dato('Fecha de ingreso', C.fecha(f.ingreso)) + dato('Régimen', e(C.regimenLaboral(f.regimen).nombre)) + dato('Pensión', e(pensionTxt(f))) +
        dato('Días trabajados', f.asis.dias + (!pagada && p === periodoDe(C.HOY) ? ' hasta hoy' : '') + (f.asis.faltas ? ', ' + C.cuenta(f.asis.faltas, 'falta', 'faltas') : '')) + dato('Cobra', e(may(cobraTxt(f.cobra)))) + '</dl>' +
      detalleHTML(f) +
      '<div class="papel__tot">' + (f.gratiTotal ? '<span class="medio">Sueldo de ' + e(mes) + '</span><span class="num">' + C.soles(f.neto) + '</span><span class="medio">Gratificación' + (g ? ', pagada el ' + C.fecha(g.fecha) : ', por pagar') + '</span><span class="num">' + C.soles(f.gratiTotal) + '</span>' : '') +
        '<span class="grande">Recibe</span><span class="grande num">' + C.soles(f.neto + f.gratiTotal) + '</span></div>' +
      '<p class="suave chico pl-sin-margen">' + (b.acuse ? e(f.nombre) + ' confirmó que la recibió el ' + C.fecha(b.acuse) + ' a las ' + C.hora(b.acuse) + ', ' + e(P.acuses[b.acuseComo || 'sistema']) + '.' : pagada ? 'Falta que ' + e(f.corto) + ' confirme que la recibió.' : 'Borrador: la planilla todavía no se paga.') + ' ' + e(P.normas.boleta) + '.</p>' +
    '</div></article>';
    var filaDato = function (r, v) { return '<dt>' + e(r) + '</dt><dd>' + v + '</dd>'; };
    var lado = '<section class="tarjeta bloque" aria-labelledby="pl-t-entrega"><h2 id="pl-t-entrega">Pago y entrega</h2><dl class="resumen-filas resumen-izq">' +
        filaDato('Pago', pago ? C.fecha(pago.fecha) + ', ' + e(cobraTxt(pago.medio)) : 'Le toca cobrar el ' + e(C.diaMes(diaPago(p)))) +
        (pago && veTodo() ? filaDato('Salió de', e(C.lugar(pago.lugar).nombre)) : '') +
        filaDato('Entrega', b.entregada ? C.fecha(b.entregada) + ', ' + e(P.entregas[b.como]) : pagada ? 'Por entregar' : 'Después de pagar') +
        filaDato('Acuse', C.estadoHTML(pagada ? estadoBoleta(b) : { t: 'Todavía no', tono: 'neutro', ic: 'clock' })) + '</dl>' +
        (propio && b.entregada && !b.acuse ? '<p class="campo__nota">Al confirmar queda anotado el día y la hora. Es la constancia de que se la entregaron.</p>' : '') +
        C.quienVioHTML('sueldo', id, 'Quién vio su sueldo') + '</section>' + avisoLey();
    var attrs = 'data-p="' + p + '" data-id="' + e(id) + '"';
    var html = '<div class="pagina">' +
      C.encabezado({ volver: volver, titulo: 'Boleta de pago de ' + f.corto,
        bajada: C.estadoHTML(pagada ? { t: 'Pagada el ' + C.fecha(pl.pagada), tono: 'ok', ic: 'circle-check' } : { t: 'Borrador', tono: 'aviso', ic: 'pencil' }) +
          ' <span class="medio">' + e(mesLargo(p)) + '. ' + (pagada ? 'Recibió ' + C.soles(f.neto + f.gratiTotal) + '.' : 'La planilla todavía no se paga: estos números pueden cambiar.') + '</span>',
        acciones: '<button class="btn btn-2" data-accion="pl-imprimir" data-nombre="' + e(f.corto) + '">' + C.ic('printer') + 'Imprimir</button>' +
          (pagada && puede ? '<button class="btn btn-2" data-accion="pl-entregar" ' + attrs + ' data-como="whatsapp">' + C.ic('whatsapp') + 'Enviar por WhatsApp</button>' : '') +
          (propio && b.entregada && !b.acuse ? '<button class="btn btn-principal" data-accion="pl-acuse" ' + attrs + '>' + C.ic('check') + 'Recibí mi boleta</button>' : '') }) +
      '<div class="dos-col"><div class="bloque">' + papel + '</div><aside class="pegado">' + lado + '</aside></div></div>';
    C.pantalla({ titulo: 'Boleta de pago de ' + f.corto, activo: 'planilla', html: html });
  });
})();
