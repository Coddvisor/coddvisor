/* Contratos, adelantos de sueldo y préstamos del personal.
   Propuesta: no está en las olas 0 a 4. Dos pantallas del grupo «Personal»:
   «Adelantos y préstamos» responde cuánto le adelantó el dueño a su gente y cuánto le deben;
   «Contratos» responde si todos tienen su contrato al día, y abre el contrato de cada trabajador.
   La base es personal.js: los trabajadores, lo que manda la ley laboral y los tipos de contrato.
   Para otros módulos: C.descuentosPersonal(idTrabajador, anio, mes) le dice a la planilla qué descontar,
   y C.avisosContratos() le dice a Inicio a quién le falta su contrato firmado.
   En la maqueta «adelanto» a secas es lo que deja un cliente: aquí siempre se dice «adelanto de sueldo». */
(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e, VERSION = 2;
  var L = D.leyLaboral;
  var PROP = '<span class="etiqueta">Propuesta</span>';
  var CONFIRMAR = ' <span class="etiqueta kt-etq">Por confirmar</span>';
  var FRANJA = '<div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>';
  // Quién abre las listas: quien lleva al personal, quien revisa la asistencia o quien ve los sueldos.
  // Cada trabajador abre las dos pantallas para ver solo lo suyo.
  var PIDE = { alguno: ['personal', 'asistencia', 'ver-sueldos'] };

  /* ---------- Los datos de estas pantallas ----------
     En el sistema real salen de sus tablas, con vigencia. Lo que es una decisión de negocio lleva la
     marca «Propuesta» en la pantalla; lo que es de ley y no está en D.leyLaboral, «Por confirmar». */
  Object.assign(D, {
    /* Las reglas de los adelantos de sueldo y de los préstamos al personal. Todas son propuesta:
       en el sistema real el dueño las cambia en Ajustes. */
    adelantosSueldo: {
      // Lo más que se le descuenta a alguien en un mes, entre adelantos de sueldo y cuotas de
      // préstamos: una parte de lo que recibe en la mano (0.5 es la mitad)
      topePct: 0.5,
      // Los montos que se ofrecen con un toque al dar un adelanto de sueldo
      montos: [50, 100, 200],
      // En cuántas cuotas se devuelve un préstamo, y la opción que sale marcada
      cuotas: [2, 3, 4, 6, 12], cuotasSugeridas: 4,
      // Desde qué mes se descuenta un préstamo: cuántos meses adelante se ofrecen (0 es este mes) y el que sale marcado
      inicios: [0, 1, 2], inicioSugerido: 1,
      // Con qué categoría de gasto sale el dinero (una de D.gastos) y de qué lugar se ofrece sacar un préstamo
      gasto: 'Sueldos y propinas', lugarPrestamo: 'banco',
      // Qué pide el código que llega al correo antes de sacar el dinero
      pideCodigo: { adelanto: false, prestamo: true },
      // Por qué se anula un adelanto de sueldo o un préstamo
      motivosAnular: ['Se registró por error', 'El monto estaba mal', 'Devolvió el dinero', 'Otro motivo']
    },
    /* Los adelantos de sueldo y los préstamos de ejemplo. «dia»: días contados desde hoy.
       «inicio»: el mes de la primera cuota, contado desde este mes (−2 es hace dos meses). */
    adelantosEjemplo: {
      adelantos: [
        { t: 'lc', dia: -24, hora: '11:20', monto: 80, lugar: 'caja-gam', quien: 'rq', nota: '',
          anulado: { dia: -24, hora: '11:32', motivo: 'Se registró por error', quien: 'rq' } },
        { t: 'af', dia: -20, hora: '16:10', monto: 200, lugar: 'caja-oli', quien: 'rq', nota: 'Lo pidió a mitad de mes' },
        { t: 'mh', dia: -3, hora: '10:05', monto: 100, lugar: 'yape', quien: 'jq', nota: 'Para una medicina' },
        { t: 'af', dia: -2, hora: '17:40', monto: 150, lugar: 'caja-oli', quien: 'rq', nota: 'Lo pidió esta semana' }
      ],
      prestamos: [
        { t: 'lc', dia: -70, hora: '12:15', monto: 600, cuotas: 4, inicio: -2, lugar: 'banco', quien: 'rq', nota: 'Para la matrícula de su hermano' },
        { t: 'dr', dia: -40, hora: '09:30', monto: 1500, cuotas: 6, inicio: -1, lugar: 'banco', quien: 'rq', nota: 'Para arreglar su casa' }
      ]
    },
    /* Cómo se arma el papel de un contrato. Es un modelo: lo revisa un abogado antes de usarse de verdad.
       «titulos»: el título de la hoja según el tipo de contrato (D.tiposContrato). «titulosClase» y «clases»:
       cuando el papel es una renovación o un cambio. «clausulas»: lo que va entre llaves se llena solo con
       los datos del negocio y del trabajador; «tipos»: la cláusula solo sale en esos tipos de contrato. */
    contratoPlantilla: {
      aviso: 'Es un modelo para empezar. Revíselo con su abogado antes de firmarlo.',
      rotulo: 'CONTRATO',
      tituloBase: 'Contrato de trabajo',
      titulos: { indefinido: 'Contrato de trabajo a plazo indeterminado', plazo: 'Contrato de trabajo a plazo fijo', parcial: 'Contrato de trabajo a tiempo parcial' },
      titulosClase: { renovacion: 'Renovación del contrato de trabajo' },
      clases: { inicial: 'Contrato', renovacion: 'Renovación', cambio: 'Cambio de contrato' },
      // El botón y lo que falta, según lo que sería el papel por armar (si se renovó desde «Trabajadores», falta el de la renovación)
      armar: { inicial: 'Armar el contrato', renovacion: 'Armar la renovación', cambio: 'Armar el contrato nuevo' },
      falta: { inicial: 'Falta su contrato.', renovacion: 'Falta el papel de su renovación.', cambio: 'Falta el papel de su contrato nuevo.' },
      sinFirma: { inicial: 'Sin contrato firmado', renovacion: 'Renovación sin firmar', cambio: 'Contrato nuevo sin firmar' },
      // Con qué documento se nombra al trabajador en la hoja, si la ficha del trabajador no dice otro (D.documentoTrabajador)
      docNombre: 'DNI',
      // Cómo se nombra en la hoja a quien trabaja, según cómo se dice su puesto («forma» vacía o «a», como en C.cargoDe)
      trabajadorDice: { '': 'el trabajador', a: 'la trabajadora' },
      // Lo que se agrega al sueldo de quien recibe asignación familiar
      conAsignacion: ', más la asignación familiar que manda la ley',
      clausulas: [
        { titulo: 'Quiénes firman', texto: '{negocio}, con RUC {ruc} y domicilio en {direccion}, representado por {representante}, a quien aquí se llama «el empleador»; y {trabajador}, con {docNombre} {doc}, a quien aquí se llama «{elTrabajador}».' },
        { titulo: 'El puesto', texto: '{ElTrabajador} se desempeña como {cargo} en la sede {sede}.' },
        { tipos: ['indefinido'], titulo: 'El plazo', texto: 'El contrato rige desde el {desde}. {tipoTexto}' },
        { tipos: ['plazo', 'parcial'], titulo: 'El plazo', texto: 'El contrato rige desde el {desde} hasta el {hasta}. Se puede renovar por escrito antes de esa fecha.' },
        { tipos: ['plazo'], titulo: 'Por qué tiene plazo', texto: 'El plazo se debe a lo siguiente: {causa}.' },
        { tipos: ['indefinido', 'plazo'], titulo: 'La jornada', texto: 'La jornada no pasa de {horasDia} horas al día ni de {horasSemana} horas a la semana, con {refrigerio} minutos de refrigerio.' },
        { tipos: ['parcial'], titulo: 'La jornada', texto: '{tipoTexto}' },
        { titulo: 'El sueldo', texto: '{ElTrabajador} recibe {sueldo} al mes{asignacion}. De ese monto se descuenta su aporte a {pension}.' },
        { titulo: 'El régimen laboral', texto: 'A este contrato le toca el régimen «{regimen}»: {regimenTexto} El seguro de salud lo paga el empleador: {salud}.' },
        { titulo: 'Las copias', texto: 'Se firma en dos copias iguales, una para cada parte, en {distrito}.' }
      ],
      // Los motivos que se ofrecen para un contrato a plazo fijo (por confirmar con un abogado)
      causas: ['Apertura de un local o inicio de una actividad nueva', 'Más ventas por campaña o temporada', 'Reemplazo de una persona con licencia'],
      // Cuántos meses se ofrecen al renovar, si la ficha del trabajador no trae los suyos (D.plazosContrato)
      renovarMeses: [3, 6, 12],
      // Con qué empieza el nombre de la foto del contrato firmado
      archivoFirmado: 'contrato-firmado'
    },
    /* Lo que se le recuerda al dueño en cada caso. «en»: dónde sale (en la ficha del contrato, al renovar,
       al pasar a sin fecha de fin, cuando ya venció). «tipos»: solo para esos tipos de contrato.
       Lo que va entre llaves sale de D.leyLaboral y de D.tiposContrato. Lo que no está ahí lleva
       «porConfirmar»: es una propuesta que un abogado confirma antes de salir de verdad. */
    leyContratos: {
      // Cuántos años puede durar, con sus renovaciones, un contrato a plazo fijo (por confirmar)
      plazoMaxAnios: 5,
      avisos: [
        { en: ['ficha'], tipos: ['indefinido', 'plazo'], texto: 'El sueldo no puede ser menor que el mínimo: {rmv} desde el {rmvDesde} ({rmvNorma}).' },
        { en: ['ficha'], tipos: ['indefinido', 'plazo'], texto: 'La jornada no pasa de {horasDia} horas al día ni de {horasSemana} a la semana.' },
        { en: ['ficha'], texto: 'Al trabajador se le registra en el T-Registro {tregistroAlta}.' },
        { en: ['ficha', 'renovar'], tipos: ['plazo', 'parcial'], porConfirmar: true, texto: 'Un contrato con fecha de fin va por escrito y firmado por los dos.' },
        { en: ['ficha', 'renovar'], tipos: ['plazo'], porConfirmar: true, texto: 'Con sus renovaciones, un contrato a plazo fijo no pasa de {plazoMaxAnios} años.' },
        { en: ['renovar', 'vencido'], tipos: ['plazo', 'parcial'], porConfirmar: true, texto: 'Si la persona sigue trabajando con el contrato vencido, pasa a ser un contrato sin fecha de fin.' },
        { en: ['sin-fin'], texto: '{sinFinTexto}' },
        { en: ['sin-fin'], porConfirmar: true, texto: 'Después no se le vuelve a poner fecha de fin sin un motivo.' }
      ]
    },
    /* Los otros papeles que se guardan de cada trabajador, además del contrato. Los que también pide su ficha
       (D.documentosTrabajador, en trabajadores.js: el documento de identidad y la asignación familiar) se guardan
       en la ficha, con el mismo id, para que las dos pantallas digan lo mismo; aquí se suman los certificados.
       «archivo»: con qué empieza el nombre del adjunto de ejemplo. «si»: solo se ofrece cuando ese dato del trabajador es cierto. */
    papelesTrabajador: [
      { id: 'dni', nombre: 'Documento de identidad', archivo: 'documento-de-identidad' },
      { id: 'antecedentes', nombre: 'Certificado de antecedentes', archivo: 'antecedentes' },
      { id: 'estudios', nombre: 'Certificado de estudios o de trabajo', archivo: 'certificado' },
      { id: 'sanidad', nombre: 'Carné de sanidad', archivo: 'carne-de-sanidad' },
      { id: 'asignacion', nombre: 'Declaración de asignación familiar', archivo: 'asignacion-familiar', si: 'hijos' },
      { id: 'otro', nombre: 'Otro papel', archivo: 'papel' }
    ],
    /* Los contratos y los papeles de ejemplo, uno por trabajador de D.personalEjemplo. Los días se cuentan desde hoy.
       «contratos»: [desde, hasta (o null), tipo, qué fue (una de «clases»), día en que se firmó (o null), lo que decía entonces].
       «papeles»: [qué papel (D.papelesTrabajador), día en que se subió]. Los que lleva la ficha del trabajador vienen de allá. */
    contratosEjemplo: {
      dr: { contratos: [[-1130, -766, 'plazo', 'inicial', -1130, { cargo: 'Vendedor', sueldo: 1500 }], [-765, null, 'indefinido', 'cambio', -765, { cargo: 'Vendedor', sueldo: 1500 }]],
        papeles: [['dni', -1130], ['asignacion', -400], ['estudios', -1130]] },
      lc: { contratos: [[-95, -4, 'plazo', 'inicial', -95, { sueldo: 1130 }], [-3, 26, 'plazo', 'renovacion', -6, {}]], papeles: [['dni', -95], ['antecedentes', -95]] },
      mh: { contratos: [[-410, null, 'indefinido', 'inicial', -410, { sede: 'gam', sueldo: 1130 }]], papeles: [['dni', -410], ['asignacion', -410]] },
      af: { contratos: [[-160, 205, 'plazo', 'inicial', -160, { sueldo: 1250 }]], papeles: [['dni', -160], ['sanidad', -150]] },
      cs: { contratos: [], papeles: [] },
      pv: { contratos: [[-300, -121, 'plazo', 'inicial', -300, { sueldo: 1130 }], [-120, -40, 'plazo', 'renovacion', -125, {}]], papeles: [['dni', -300]] }
    }
  });
  var R = D.adelantosSueldo, P = D.contratoPlantilla, LEY = D.leyContratos;

  /* ---------- Quién abre cada pantalla y quién hace cada cambio ----------
     Las dos pantallas las abre cada trabajador, para ver lo suyo; a quien no es trabajador se le pide el
     permiso de la lista. Dar un adelanto de sueldo o un préstamo pide, además de llevar al personal, ver
     los sueldos: eso se pregunta al dibujar y al hacer (D.permisosAcciones no junta dos permisos). El
     contrato de cada quien lo resuelve su ruta: uno abre el suyo; el de otro, quien abre la lista y es de su sede. */
  Object.assign(D.permisosRutas, {
    'adelantos': { get pide() { return C.miTrabajador() ? null : PIDE; }, titulo: 'Adelantos y préstamos', activo: 'adelantos',
      texto: 'Aquí están los adelantos de sueldo y los préstamos del personal.' },
    'contratos': { get pide() { return C.miTrabajador() ? null : PIDE; }, titulo: 'Contratos', activo: 'contratos',
      texto: 'Aquí están los contratos del personal.' }
  });
  Object.assign(D.permisosAcciones, {
    'kt-dar-adelanto': 'personal', 'kt-dar-prestamo': 'personal', 'kt-anular': 'personal',
    'kt-armar': 'personal', 'kt-firmar': 'personal', 'kt-enviar': 'personal', 'kt-renovar': 'personal', 'kt-sin-fin': 'personal',
    'kt-mas': 'personal', 'kt-subir': 'personal', 'kt-quitar': 'personal'
  });

  /* ---------- Fechas, meses y formatos ---------- */
  var IDIOMA = D.idioma || 'es-PE';
  var fMes = new Intl.DateTimeFormat(IDIOMA, { month: 'long' }), fMesAnio = new Intl.DateTimeFormat(IDIOMA, { month: 'long', year: 'numeric' });
  function r2(n) { return Math.round(n * 100) / 100; }
  function suma(l, fn) { return r2(l.reduce(function (a, x) { return a + fn(x); }, 0)); }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function aISO(ms) { var d = new Date(ms); return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  function deISO(s, hhmm) {
    var p = String(s || '').split('-'), h = (hhmm || '09:00').split(':');
    return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2], +h[0], +h[1]).getTime() : NaN;
  }
  function masDias(ms, n) { var d = new Date(ms); d.setDate(d.getDate() + n); return d.getTime(); }
  // El mismo día del mes, «n» meses después; si ese mes es más corto, su último día
  function masMeses(ms, n) {
    var d = new Date(ms), dia = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return d.getTime();
  }
  function mesesEntre(desde, hasta) { var n = 0; while (masMeses(desde, n + 1) <= hasta) n++; return n; }
  // «3 meses», «1 año», «1 año y 3 meses»
  function lapso(n) {
    var a = Math.floor(n / 12), r = n % 12;
    return (a ? C.cuenta(a, 'año', 'años') : '') + (a && r ? ' y ' : '') + (r || !a ? C.cuenta(r, 'mes', 'meses') : '');
  }
  // Un mes se guarda como un solo número: el año por doce más el mes (0 es enero). Así se suman y se comparan.
  function idx(ms) { var d = new Date(ms); return d.getFullYear() * 12 + d.getMonth(); }
  function idxHoy() { return idx(C.HOY); }
  function fechaDeMes(i) { return new Date(Math.floor(i / 12), i % 12, 1); }
  // El mes va en minúscula dentro de una frase («en diciembre»): el formato del Perú lo da con mayúscula si va solo
  function nombreMes(i) { return fMes.format(fechaDeMes(i)).toLowerCase(); }
  function nombreMesAnio(i) { return fMesAnio.format(fechaDeMes(i)).toLowerCase(); }
  function fechaTexto(ms) { return C.diaMes(ms) + ' de ' + new Date(ms).getFullYear(); }
  function minus(t) { t = String(t || ''); return /^[A-ZÁÉÍÓÚÑ]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
  function may(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
  function punto(t) { t = String(t || '').trim(); return !t ? '' : /[.!?]$/.test(t) ? t : t + '.'; }
  function enLista(xs) { return xs.length > 1 ? xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1] : (xs[0] || ''); }
  function slug(s) { return C.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function menos(n) { return '−' + C.soles(n); }
  function opt(v, t, sel) { return '<option value="' + e(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + e(t) + '</option>'; }
  function errorCampo(txt) { return '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>'; }
  function ponerError(el, sel, txt) { el.querySelector(sel).innerHTML = txt ? errorCampo(txt) : ''; return !!txt; }
  function llenar(texto, v) { return texto.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); }
  function cifra(r, v, sub) { return '<div class="cifra"><span class="rotulo">' + r + '</span><b>' + v + '</b>' + (sub ? '<span class="suave chico">' + sub + '</span>' : '') + '</div>'; }
  function chip(campo, valor, texto, activa, n) {
    return '<button class="chip" aria-pressed="' + activa + '" data-accion="kt-filtro" data-campo="' + campo + '" data-valor="' + e(valor) + '">' + e(texto) +
      (n != null ? '<span class="cuenta">' + n + '</span>' : '') + '</button>';
  }
  function chipsSede(sedes, actual) {
    if (sedes.length < 2) return '';
    return '<div class="chips" role="group" aria-label="Sede">' + chip('sede', 'todas', 'Todas las sedes', actual === 'todas') +
      sedes.map(function (s) { return chip('sede', s, C.sede(s).nombre, actual === s); }).join('') + '</div>';
  }
  function yo() { return C.E.sesion.persona; }
  function quien(id) { return id ? C.persona(id).corto : ''; }
  function activo(t) { return t.situacion === 'activo'; }
  function avatar(t) { return '<span class="avatar' + (activo(t) ? '' : ' avatar-apagado') + '">' + e(t.iniciales) + '</span>'; }
  function personaHTML(t, enlace) {
    return '<div class="persona-celda">' + avatar(t) + '<div class="doble kt-nombre">' + (enlace ? '<a class="fila-enlace" href="#' + e(enlace) + '">' + e(t.nombre) + '</a>' : '<b>' + e(t.nombre) + '</b>') +
      '<span>' + e(C.cargoDe(t)) + ' en ' + e(C.sede(t.sede).nombre) + '</span></div></div>';
  }
  function quitar(l, x) { var i = l.indexOf(x); if (i >= 0) l.splice(i, 1); }
  function restaurar(t, antes) { Object.keys(t).forEach(function (k) { delete t[k]; }); Object.assign(t, antes); }
  // Vuelve a pintar la pantalla sin moverla de donde estaba
  function refrescar() {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0;
    C.guardar(); C.resolver();
    var c2 = document.getElementById('contenido'); if (c2) c2.scrollTop = y;
  }

  /* ---------- Quién ve qué ---------- */
  function esMio(t) { var m = C.miTrabajador(); return !!m && m.id === t.id; }
  function veLista() { return C.cumple(PIDE); }
  // El menú pregunta lo mismo para nombrar la fila: quien no ve la lista abre «Mi contrato»
  C.veContratos = veLista;
  function misSedes() { return C.sedesDePersonal(); }
  // Lo de otro lo ve quien abre la lista y, si su rol es de sedes, solo lo de su gente
  function veA(t) { return esMio(t) || (veLista() && misSedes().indexOf(t.sede) >= 0); }
  // El papel del contrato y los documentos: uno mismo, quien lleva al personal y quien ve los sueldos
  function veTodo(t) { return esMio(t) || (veA(t) && (C.yoPuedo('personal') || C.veSueldos())); }
  function puedeCambiar() { return C.yoPuedo('personal'); }
  // El dinero del personal lo mueve quien lleva al personal y, además, ve los sueldos
  function puedeDar() { return C.yoPuedo('personal') && C.veSueldos(); }
  function visibles(todos) { var s = misSedes(); return C.trabajadores({ todos: !!todos }).filter(function (t) { return s.indexOf(t.sede) >= 0; }); }
  // Otra pantalla se enlaza solo si existe, está prendida, viene en el plan y el rol la abre
  function existe(ruta) { return C.existeRuta(ruta) && !C.moduloApagado(ruta) && !C.rutaSinPermiso(ruta) && !(C.rutaSinPlan && C.rutaSinPlan(ruta)); }
  // La ficha del trabajador (trabajadores.js), si quien mira la puede abrir
  function fichaDe(t) { return existe('trabajador-' + t.id) ? 'trabajador-' + t.id : ''; }
  /* La ficha de cada trabajador guarda también sus papeles («docs»), su historial y si le falta firmar su último
     contrato («faltaFirma»): trabajadores.js los completa la primera vez que se piden. Se le pide antes de leerlos o
     de cambiarlos aquí, para que las dos pantallas digan lo mismo. Si trabajadores.js expone C.fichasTrabajadores,
     se usa esa; si no, C.avisosTrabajadores() lo hace para quien lleva al personal, que es quien los cambia. A quien
     solo lee le basta lo que ya está guardado y, si falta, lo que dice el papel de aquí. */
  function completarFichas() {
    if (C.fichasTrabajadores) C.fichasTrabajadores();
    else if (C.avisosTrabajadores && puedeCambiar()) C.avisosTrabajadores();
  }

  /* ---------- El estado ----------
     «adelantos»: cada adelanto de sueldo. «prestamos»: cada préstamo, con el mes de su primera cuota («desde»).
     «contratos»: el papel de cada contrato y de cada renovación; lo que rige hoy lo dice la ficha del trabajador
     (C.rrhh()). «papeles»: los otros documentos. Nada se borra: se anula o se quita, y queda. */
  function codigo(pref, n) { return pref + '-' + String(n).padStart(4, '0'); }
  // Los papeles que pide la ficha del trabajador (trabajadores.js), sin el contrato, que aquí va aparte
  function defsFicha() { return (D.documentosTrabajador || []).filter(function (d) { return !d.porContrato; }); }
  function esDeFicha(id) { return defsFicha().some(function (d) { return d.id === id; }); }
  // El papel de la ficha que guarda cada contrato firmado (el que se pide con cada contrato y cada renovación)
  function defContratoFicha() { return (D.documentosTrabajador || []).find(function (d) { return d.porContrato; }) || null; }
  // Cómo se llama un papel: como lo dice la ficha del trabajador, si lo lleva; si no, como lo dice D.papelesTrabajador
  function papelDef(id) {
    return (D.documentosTrabajador || []).concat(D.papelesTrabajador).find(function (d) { return d.id === id; }) || D.papelesTrabajador[D.papelesTrabajador.length - 1];
  }
  function archivoDe(t, def) { return def.archivo + '-' + slug(t.nombre) + '.pdf'; }
  function archivoFirma(t) { return P.archivoFirmado + '-' + slug(t.nombre) + '.jpg'; }
  function sembrar() {
    var X = D.adelantosEjemplo, K = D.contratosEjemplo, hoy = idxHoy(), anota = (C.principal() || {}).id || '';
    var s = { v: VERSION, n: { a: 0, p: 0, c: 0, d: 0 }, adelantos: [], prestamos: [], contratos: [], papeles: [] };
    X.adelantos.forEach(function (x) {
      s.adelantos.push({ id: codigo('AS', ++s.n.a), t: x.t, fecha: C.dia(x.dia, x.hora), monto: x.monto, lugar: x.lugar, quien: x.quien, nota: x.nota || '',
        anulado: x.anulado ? { fecha: C.dia(x.anulado.dia, x.anulado.hora), motivo: x.anulado.motivo, quien: x.anulado.quien, lugar: x.lugar } : null });
    });
    X.prestamos.forEach(function (x) {
      s.prestamos.push({ id: codigo('PR', ++s.n.p), t: x.t, fecha: C.dia(x.dia, x.hora), monto: x.monto, cuotas: x.cuotas, desde: hoy + x.inicio,
        lugar: x.lugar, quien: x.quien, nota: x.nota || '', anulado: null });
    });
    Object.keys(K).forEach(function (id) {
      var t = C.trabajador(id);
      if (!t) return;
      K[id].contratos.forEach(function (x) {
        var antes = x[5] || {};
        s.contratos.push({ id: codigo('CT', ++s.n.c), t: id, tipo: x[2], clase: x[3], desde: C.dia(x[0], '09:00'), hasta: x[1] != null ? C.dia(x[1], '18:00') : null,
          cargo: antes.cargo || t.cargo, sede: antes.sede || t.sede, sueldo: antes.sueldo || t.sueldo, hijos: t.hijos, regimen: t.regimen, pension: t.pension, causa: P.causas[0],
          armado: C.dia(x[4] != null ? x[4] : x[0], '09:00'), quien: anota, enviado: null,
          firmado: x[4] != null ? { fecha: C.dia(x[4], '10:30'), archivo: archivoFirma(t), quien: anota } : null, estado: 'activo' });
      });
      // Los papeles que lleva la ficha del trabajador ya vienen de allá: aquí no se repiten
      K[id].papeles.forEach(function (x) {
        if (esDeFicha(x[0])) return;
        var def = papelDef(x[0]);
        s.papeles.push({ id: codigo('DO', ++s.n.d), t: id, tipo: def.id, archivo: archivoDe(t, def), fecha: C.dia(x[1], '09:40'), quien: anota, estado: 'activo' });
      });
    });
    return s;
  }
  // «Empezar de cero» lo vuelve a sembrar
  function S() { var E = C.E; if (!E.ktPersonal || E.ktPersonal.v !== VERSION) { E.ktPersonal = sembrar(); C.guardar(); } return E.ktPersonal; }

  /* ======================== Adelantos de sueldo y préstamos: las cuentas ========================
     Un adelanto de sueldo se descuenta en el pago del mes en que se dio. Un préstamo se descuenta en
     cuotas iguales, una por mes. Lo de un mes que ya pasó cuenta como descontado (propuesta: en el sistema
     real lo dice la planilla cuando cierra el mes). */
  function adelantosDe(id, mes) {
    return S().adelantos.filter(function (a) { return a.t === id && (mes == null || idx(a.fecha) === mes); }).sort(function (a, b) { return a.fecha - b.fecha; });
  }
  function prestamosDe(id) { return S().prestamos.filter(function (p) { return p.t === id; }); }
  // El gasto con que salió el dinero de un adelanto de sueldo o de un préstamo: lleva su mismo código
  function movDe(x) { return x.id ? C.E.dinero.mov.find(function (m) { return m.tipo === 'gasto' && m.id === x.id; }) || null : null; }
  // Si está anulado: se anuló aquí o, en «Gastos», alguien anuló el gasto con que salió el dinero
  function anulacion(x) {
    if (x.anulado) return x.anulado;
    var g = movDe(x);
    return g && g.anulado ? { fecha: g.anulado.fecha, motivo: g.anulado.motivo, quien: g.anulado.quien, lugar: g.lugar, enGastos: true } : null;
  }
  function textoAnulado(an) {
    return 'Lo anuló ' + e(quien(an.quien)) + ' el ' + C.diaMes(an.fecha) + (an.enGastos ? ', en «Gastos»' : '') + ': ' + e(punto(minus(an.motivo)));
  }
  function adelantadoEn(id, mes) { return suma(adelantosDe(id, mes).filter(function (a) { return !anulacion(a); }), function (a) { return a.monto; }); }
  // Las cuotas de un préstamo: todas iguales, y la última se lleva los céntimos que sobran.
  // «descontada»: su mes ya pasó. «ahora»: es la de este mes. «falta»: todavía no llega. «anulada»: ya no se descuenta.
  function cuotasDe(p) {
    var base = Math.floor(p.monto / p.cuotas * 100) / 100, hoy = idxHoy(), an = anulacion(p), corte = an ? idx(an.fecha) : null, l = [];
    for (var i = 0; i < p.cuotas; i++) {
      var mes = p.desde + i;
      l.push({ n: i + 1, mes: mes, monto: i === p.cuotas - 1 ? r2(p.monto - base * (p.cuotas - 1)) : base,
        estado: corte != null && mes >= corte ? 'anulada' : mes < hoy ? 'descontada' : mes === hoy ? 'ahora' : 'falta' });
    }
    return l;
  }
  function cuotaDelMes(p, mes) { return cuotasDe(p).find(function (c) { return c.mes === mes && c.estado !== 'anulada'; }); }
  function cuotaEn(id, mes) { return suma(prestamosDe(id), function (p) { var c = cuotaDelMes(p, mes); return c ? c.monto : 0; }); }
  function pagado(p) { return suma(cuotasDe(p).filter(function (c) { return c.estado === 'descontada'; }), function (c) { return c.monto; }); }
  function saldo(p) { return suma(cuotasDe(p).filter(function (c) { return c.estado === 'ahora' || c.estado === 'falta'; }), function (c) { return c.monto; }); }
  function debe(id) { return suma(prestamosDe(id), saldo); }
  // Un préstamo se ve en un mes si ya se había dado y todavía no terminaba
  function prestamosEn(id, mes) {
    return prestamosDe(id).filter(function (p) { var an = anulacion(p); return idx(p.fecha) <= mes && p.desde + p.cuotas - 1 >= mes && (!an || idx(an.fecha) >= mes); });
  }
  // Lo más que se le descuenta en un mes, y lo que todavía se le puede adelantar en este
  function tope(t) { return r2(C.sueldoNeto(t) * R.topePct); }
  function disponible(t) { var hoy = idxHoy(); return Math.max(0, r2(tope(t) - adelantadoEn(t.id, hoy) - cuotaEn(t.id, hoy))); }
  // Lo más que puede ser la cuota de un préstamo nuevo: lo que queda libre en el mes más cargado de sus cuotas
  function libreParaCuota(t, p) {
    var hoy = idxHoy(), libre = tope(t);
    for (var i = 0; i < p.cuotas; i++) {
      var mes = p.desde + i;
      libre = Math.min(libre, r2(tope(t) - cuotaEn(t.id, mes) - (mes === hoy ? adelantadoEn(t.id, hoy) : 0)));
    }
    return Math.max(0, libre);
  }
  /* Lo que la planilla le descuenta a un trabajador en un mes por sus adelantos de sueldo y sus préstamos.
     «mes»: 0 es enero, como en D.hoy y en D.leyLaboral. También acepta el periodo junto, «2026-12», en lugar
     del año. Devuelve [{ tipo: 'adelanto' | 'prestamo', texto, monto, id }]. No mira permisos: quien la
     llama ya decidió quién ve los montos. */
  C.descuentosPersonal = function (idTrabajador, anio, mes) {
    if (typeof anio === 'string') { var p = anio.split('-'); anio = +p[0]; mes = +p[1] - 1; }
    var i = anio * 12 + mes, l = [];
    adelantosDe(idTrabajador, i).forEach(function (a) {
      if (!anulacion(a)) l.push({ tipo: 'adelanto', texto: 'Adelanto de sueldo del ' + C.diaMes(a.fecha), monto: a.monto, id: a.id });
    });
    prestamosDe(idTrabajador).forEach(function (pr) {
      var c = cuotaDelMes(pr, i);
      if (c) l.push({ tipo: 'prestamo', texto: 'Cuota ' + c.n + ' de ' + pr.cuotas + ' de su préstamo', monto: c.monto, id: pr.id });
    });
    return l;
  };

  /* ---------- El dinero sale de un lugar y vuelve a un lugar ---------- */
  function opcionesLugar(sel) {
    var ve = C.veSaldos();
    return D.lugaresDinero.map(function (l) { return opt(l.id, l.nombre + (ve ? ', hay ' + C.soles(C.saldoLugar(l.id)) : ''), sel); }).join('');
  }
  function noAlcanza(lugar, monto) {
    if (monto <= C.saldoLugar(lugar) + 0.005) return '';
    return C.veSaldos() ? 'En ' + C.lugar(lugar).nombre + ' hay ' + C.soles(C.saldoLugar(lugar)) + ' y salen ' + C.soles(monto) + '. Elija otro lugar o pase dinero antes.'
      : 'En ' + C.lugar(lugar).nombre + ' no alcanza para eso. Elija otro lugar.';
  }
  // Sale como un gasto, con su nota (igual que un sueldo o una comisión). Lleva el código del adelanto de sueldo
  // o del préstamo: así, si alguien lo anula en «Gastos», aquí también sale anulado
  function sacar(lugar, monto, nota, codigoDe) {
    var m = { id: codigoDe, tipo: 'gasto', fecha: C.ahora(), lugar: lugar, monto: r2(monto), cat: R.gasto, nota: nota, quien: yo() };
    C.E.dinero.mov.push(m);
    return m;
  }
  // Lo que se anula no borra su salida: el dinero vuelve con un movimiento nuevo. «gasto»: el gasto que se anula con él
  function devolver(lugar, monto, texto, nota, gasto) {
    var m = { tipo: 'ajuste', fecha: C.ahora(), lugar: lugar, monto: r2(monto), texto: texto, nota: nota, quien: yo() };
    if (gasto) m.gasto = gasto;
    C.E.dinero.mov.push(m);
    return m;
  }

  /* ======================== Adelantos y préstamos: la pantalla ========================
     Propuesta: no está en las olas 0 a 4. Arriba, en una línea, cuánto se adelantó en el mes y cuánto
     se debe en préstamos. Abajo, una tarjeta por trabajador con sus adelantos de sueldo del mes y sus
     préstamos. Quien no abre la lista ve solo lo suyo. Los montos de otro los ve quien ve los sueldos. */
  var vista = { mes: null, ver: 'con', sede: 'todas' };
  function mesMinimo(ids) {
    var s = S(), m = idxHoy();
    s.adelantos.concat(s.prestamos).forEach(function (x) { if (ids.indexOf(x.t) >= 0) m = Math.min(m, idx(x.fecha)); });
    return m;
  }
  function navMes(min) {
    return '<div class="kt-mes"><button class="btn-ico" data-accion="kt-mes" data-valor="-1" aria-label="Mes anterior"' + (vista.mes <= min ? ' disabled' : '') + '>' + C.ic('chevron-left') + '</button>' +
      '<b>' + e(may(nombreMesAnio(vista.mes))) + '</b>' +
      '<button class="btn-ico" data-accion="kt-mes" data-valor="1" aria-label="Mes siguiente"' + (vista.mes >= idxHoy() ? ' disabled' : '') + '>' + C.ic('chevron-right') + '</button></div>';
  }
  function filaAdelanto(t, a) {
    var pasado = idx(a.fecha) < idxHoy(), an = anulacion(a);
    var est = an ? { t: 'Anulado', tono: 'neutro', ic: 'ban' } : pasado ? { t: 'Descontado', tono: 'ok', ic: 'circle-check' }
      : { t: 'Se descuenta en ' + nombreMes(idx(a.fecha)), tono: 'neutro', ic: 'clock' };
    return '<div class="fila-ajuste' + (an ? ' kt-anulado' : '') + '"><span class="tarea__ico">' + C.ic('hand-coins') + '</span>' +
      '<span class="fila-ajuste__texto"><b>Adelanto de sueldo del ' + C.diaMes(a.fecha) + '</b>' +
        '<span class="suave chico">Salió de ' + e(C.lugar(a.lugar).nombre) + '. Lo dio ' + e(quien(a.quien)) + '.' + (a.nota ? ' ' + e(punto(a.nota)) : '') + '</span>' +
        (an ? '<span class="suave chico">' + textoAnulado(an) + ' El dinero volvió a ' + e(C.lugar(an.lugar).nombre) + '.</span>' : '') + '</span>' +
      '<span class="fila-ajuste__fin"><b class="num kt-monto">' + C.sueldoHTML(t, a.monto) + '</b>' + C.estadoHTML(est) +
        (puedeDar() && !an && !pasado ? '<button type="button" class="enlace chico" data-accion="kt-anular" data-tipo="adelanto" data-id="' + e(a.id) + '">Anular</button>' : '') + '</span></div>';
  }
  function filaPrestamo(t, p, mes) {
    var cs = cuotasDe(p), hechas = cs.filter(function (c) { return c.estado === 'descontada'; }).length, falta = saldo(p), c = cs.find(function (x) { return x.mes === mes; });
    var m = function (n) { return C.sueldoHTML(t, n); }, ultima = p.desde + p.cuotas - 1, an = anulacion(p);
    var est = an ? { t: 'Anulado', tono: 'neutro', ic: 'ban' } : !falta ? { t: 'Pagado', tono: 'ok', ic: 'circle-check' }
      : c && c.estado === 'descontada' ? { t: 'Cuota ' + c.n + ' de ' + p.cuotas + ', descontada', tono: 'ok', ic: 'circle-check' }
      : c ? { t: 'Cuota ' + c.n + ' de ' + p.cuotas + ' en ' + nombreMes(mes), tono: 'neutro', ic: 'clock' }
      : { t: 'Primera cuota en ' + nombreMes(p.desde), tono: 'neutro', ic: 'clock' };
    var ojo = !an && falta > 0 && activo(t) && t.hasta != null && idx(t.hasta) < ultima && C.veSueldoDe(t);
    return '<div class="fila-ajuste' + (an ? ' kt-anulado' : '') + '"><span class="tarea__ico">' + C.ic('banknote') + '</span>' +
      '<span class="fila-ajuste__texto"><b>Préstamo de ' + m(p.monto) + ' en ' + C.cuenta(p.cuotas, 'cuota', 'cuotas') + ' de ' + m(cs[0].monto) + '</b>' +
        '<span class="suave chico">' + (an ? textoAnulado(an) + ' Ya se había descontado ' + m(pagado(p)) + '.'
          : 'Pagó ' + hechas + ' de ' + p.cuotas + ': ' + m(pagado(p)) + '. Le falta ' + m(falta) + '.') + '</span>' +
        '<span class="medidor kt-medidor" aria-hidden="true"><i' + (!falta && !an ? ' class="lleno"' : '') + ' style="width:' + Math.round(hechas / p.cuotas * 100) + '%"></i></span>' +
        (ojo ? C.estadoHTML({ t: 'La última cuota es en ' + nombreMesAnio(ultima) + ' y su contrato vence el ' + C.fecha(t.hasta) + '.', tono: 'aviso', ic: 'alert' }) : '') + '</span>' +
      '<span class="fila-ajuste__fin">' + C.estadoHTML(est) + '<button type="button" class="enlace chico" data-accion="kt-calendario" data-id="' + e(p.id) + '">Ver cuotas</button></span></div>';
  }
  function tarjetaPersona(t, mes, sola) {
    var filas = adelantosDe(t.id, mes).map(function (a) { return filaAdelanto(t, a); }).concat(prestamosEn(t.id, mes).map(function (p) { return filaPrestamo(t, p, mes); }));
    return '<section class="tarjeta-plana kt-persona" aria-label="' + e(t.nombre) + '">' +
      '<div class="kt-persona__enc">' + personaHTML(t, fichaDe(t)) +
        (!sola && puedeDar() && activo(t) && mes === idxHoy() ? '<button class="btn btn-2" data-accion="kt-dar-adelanto" data-id="' + e(t.id) + '">' + C.ic('plus') + 'Adelanto de sueldo</button>' : '') +
        (activo(t) ? '' : '<span class="etiqueta">Ya no trabaja</span>') + '</div>' +
      (filas.length ? '<div class="lista-simple kt-lineas">' + filas.join('') + '</div>'
        : '<p class="kt-nada suave chico">Sin adelantos de sueldo en ' + e(nombreMes(mes)) + ' ni préstamos.</p>') + '</section>';
  }
  C.ruta('adelantos', function () {
    S();
    var hoy = idxHoy(), lista = veLista(), mio = C.miTrabajador(), sedes = misSedes();
    if (!lista && !mio) { C.pantallaSinPermiso(PIDE, D.permisosRutas.adelantos); return; }
    if (vista.sede !== 'todas' && sedes.indexOf(vista.sede) < 0) vista.sede = 'todas';
    var gente = lista ? visibles(true).filter(function (t) { return vista.sede === 'todas' || t.sede === vista.sede; }) : [mio];
    var min = mesMinimo(gente.map(function (t) { return t.id; }));
    if (vista.mes == null || vista.mes > hoy || vista.mes < min) vista.mes = hoy;
    var mes = vista.mes, enMes = nombreMes(mes), veS = C.veSueldos(), suyo = puedeCambiar(), conMonto = lista ? veS : true, pasado = mes < hoy;
    var conAlgo = gente.filter(function (t) { return adelantosDe(t.id, mes).length || prestamosEn(t.id, mes).length; });
    // Primero, quienes tienen algo en el mes. Los demás que siguen trabajando, solo si se piden con el enlace de abajo
    var sinNada = lista && conAlgo.length ? gente.filter(function (t) { return activo(t) && conAlgo.indexOf(t) < 0; }) : [];
    var muestra = vista.ver === 'todos' ? conAlgo.concat(sinNada) : conAlgo;
    if (lista && veS) C.anotarSueldo(null, 'Adelantos y préstamos');

    var cifras = '';
    if (conMonto) {
      var ad = suma(gente, function (t) { return adelantadoEn(t.id, mes); }), nAd = gente.filter(function (t) { return adelantadoEn(t.id, mes) > 0; }).length;
      var deuda = suma(gente, function (t) { return debe(t.id); }), nPr = gente.reduce(function (a, t) { return a + prestamosDe(t.id).filter(function (p) { return saldo(p) > 0; }).length; }, 0);
      var cuotas = suma(gente, function (t) { return cuotaEn(t.id, mes); });
      cifras = '<section class="cifras" aria-label="' + (lista ? 'Los adelantos de sueldo y los préstamos en cifras' : 'Sus adelantos de sueldo y sus préstamos en cifras') + '">' +
        cifra(lista ? 'Adelantado en ' + e(enMes) : 'Le adelantaron en ' + e(enMes), C.soles(ad),
          lista ? (nAd ? 'A ' + C.cuenta(nAd, 'persona', 'personas') : 'A nadie') : (ad ? 'De su sueldo de ' + e(enMes) : 'Nada')) +
        cifra(lista ? (suyo ? 'Le deben en préstamos' : 'Se debe en préstamos') : 'Debe de sus préstamos', C.soles(deuda),
          nPr ? C.cuenta(nPr, 'préstamo', 'préstamos') + ' por terminar de pagar' : lista ? 'Nadie debe' : 'No debe nada') +
        cifra((lista ? (pasado ? 'Se descontó en ' : 'Se descuenta en ') : (pasado ? 'Se le descontó en ' : 'Se le descuenta en ')) + e(enMes), C.soles(r2(ad + cuotas)),
          ad && cuotas ? C.soles(ad) + ' de adelantos de sueldo y ' + C.soles(cuotas) + ' de cuotas' : ad ? 'Solo adelantos de sueldo' : cuotas ? 'Solo cuotas de préstamos' : 'Nada') +
        '</section>';
    }
    var vacio = lista
      ? { icono: 'hand-coins', titulo: 'Nadie tiene adelantos de sueldo ni préstamos en ' + enMes,
          texto: 'Cuando le adelante parte del sueldo a alguien, queda aquí y se descuenta solo en su siguiente pago.',
          boton: puedeDar() && !pasado ? '<button class="btn btn-2" data-accion="kt-dar-adelanto">' + C.ic('hand-coins') + 'Dar un adelanto de sueldo</button>' : '' }
      : { icono: 'hand-coins', titulo: 'No tiene adelantos de sueldo ni préstamos en ' + enMes, texto: 'Si pide un adelanto de sueldo o un préstamo, quien lleva al personal lo anota y usted lo ve aquí.' };
    var titulo = lista ? 'Adelantos y préstamos' : 'Mis adelantos y préstamos';
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: titulo,
        bajada: !lista ? 'Lo que le adelantaron de su sueldo y lo que debe de sus préstamos.'
          : suyo ? 'Lo que le adelantó a su gente y lo que todavía le deben.'
          : veS ? 'Lo que se adelantó al personal y lo que todavía se debe.'
          : 'Los adelantos de sueldo y los préstamos de su gente. Los montos los ve quien ve los sueldos.',
        acciones: lista && puedeDar() ? '<button class="btn btn-2" data-accion="kt-dar-prestamo">' + C.ic('banknote') + 'Dar un préstamo</button>' +
          '<button class="btn btn-principal" data-accion="kt-dar-adelanto">' + C.ic('hand-coins') + 'Dar un adelanto de sueldo</button>' : '' }) +
      cifras +
      '<div class="filtros-fila">' + navMes(min) + (lista ? chipsSede(sedes, vista.sede) : '') + '</div>' +
      (muestra.length ? '<div class="bloque">' + muestra.map(function (t) { return tarjetaPersona(t, mes, !lista); }).join('') + '</div>'
        : '<div class="tabla-caja">' + C.vacio(vacio) + '</div>') +
      (sinNada.length ? '<p class="kt-sin suave chico">' + (vista.ver === 'todos' ? ''
          : e(C.cuenta(sinNada.length, 'persona más no tiene', 'personas más no tienen')) + ' adelantos de sueldo ni préstamos en ' + e(enMes) + '. ') +
        '<button type="button" class="enlace chico" data-accion="kt-filtro" data-campo="ver" data-valor="' + (vista.ver === 'todos' ? 'con' : 'todos') + '">' +
          (vista.ver === 'todos' ? 'Ver solo a quienes tienen adelantos de sueldo o préstamos' : sinNada.length === 1 ? 'Verla' : 'Verlas') + '</button></p>' : '') +
      (lista ? '<p class="campo__nota kt-regla">' + PROP + '<span>Un adelanto de sueldo se descuenta en el pago del mismo mes. Entre adelantos y cuotas no se le descuenta a nadie más del ' +
        C.pct(R.topePct) + ' de lo que recibe en la mano.</span></p>' : '') +
      '</div>';
    C.pantalla({ titulo: titulo, activo: 'adelantos', html: html });
  });

  /* ---------- Dar un adelanto de sueldo ---------- */
  function topeHTML(t) {
    var hoy = idxHoy(), ya = adelantadoEn(t.id, hoy), cuota = cuotaEn(t.id, hoy), mes = e(nombreMes(hoy));
    return '<div class="tarjeta-plana kt-tope"><dl class="resumen-filas">' +
      '<dt>Recibe en la mano al mes</dt><dd class="num">' + C.soles(C.sueldoNeto(t)) + '</dd>' +
      '<dt>Lo más que se le descuenta en un mes: el ' + C.pct(R.topePct) + ' ' + PROP + '</dt><dd class="num">' + C.soles(tope(t)) + '</dd>' +
      (ya ? '<dt>Ya le adelantó en ' + mes + '</dt><dd class="num">' + menos(ya) + '</dd>' : '') +
      (cuota ? '<dt>Cuota de su préstamo en ' + mes + '</dt><dd class="num">' + menos(cuota) + '</dd>' : '') +
      '<dt class="grande">Le puede adelantar hasta</dt><dd class="grande num">' + C.soles(disponible(t)) + '</dd></dl></div>';
  }
  function opcionesGente(gente, sel) { return gente.map(function (t) { return opt(t.id, t.nombre + ', ' + minus(C.cargoDe(t)) + ' en ' + C.sede(t.sede).nombre, sel); }).join(''); }
  function panelAdelanto(pre) {
    var gente = visibles(false), hoy = idxHoy(), s = S();
    if (!gente.length) { C.aviso('Todavía no tiene trabajadores a quienes adelantarles.', { icono: 'info' }); return; }
    var t0 = gente.find(function (t) { return t.id === pre; }) || gente[0];
    C.panel({
      titulo: 'Dar un adelanto de sueldo',
      html: '<div class="campo"><label for="kt-a-quien">¿A quién?</label><select class="control" id="kt-a-quien">' + opcionesGente(gente, t0.id) + '</select></div>' +
        '<div id="kt-a-tope" aria-live="polite"></div>' +
        '<div class="campo"><label for="kt-a-monto">¿Cuánto le adelanta?</label><input class="control control-monto" id="kt-a-monto" inputmode="decimal" placeholder="0.00" data-foco>' +
          '<div class="montos" id="kt-a-montos">' + R.montos.map(function (m) { return '<button type="button" class="chip" data-valor="' + m + '">' + C.soles(m) + '</button>'; }).join('') + '</div>' +
          '<div id="kt-a-monto-error" class="campo__msg"></div></div>' +
        '<div class="campo"><label for="kt-a-lugar">¿De dónde sale el dinero?</label><select class="control" id="kt-a-lugar">' + opcionesLugar(C.sede(t0.sede).caja) + '</select>' +
          '<div id="kt-a-lugar-error" class="campo__msg"></div></div>' +
        '<div class="campo"><label for="kt-a-nota">Nota (si quiere)</label><input class="control" id="kt-a-nota" placeholder="Por ejemplo: lo pidió para una medicina"></div>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Se descuenta solo en su pago de ' + e(nombreMes(hoy)) + '.</span></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="kt-a-ok">' + C.ic('hand-coins') + 'Adelantar</button>',
      alMontar: function (el) {
        var sel = el.querySelector('#kt-a-quien'), monto = el.querySelector('#kt-a-monto'), lugar = el.querySelector('#kt-a-lugar');
        function pintar() { el.querySelector('#kt-a-tope').innerHTML = topeHTML(C.trabajador(sel.value)); }
        sel.addEventListener('change', function () { lugar.value = C.sede(C.trabajador(sel.value).sede).caja; ponerError(el, '#kt-a-monto-error', ''); pintar(); });
        el.querySelector('#kt-a-montos').addEventListener('click', function (ev) { var b = ev.target.closest('[data-valor]'); if (b) { monto.value = (+b.dataset.valor).toFixed(2); monto.focus(); } });
        pintar();
        el.querySelector('#kt-a-ok').addEventListener('click', function () {
          var t = C.trabajador(sel.value), n = C.leerMonto(monto.value), libre = disponible(t);
          var mal = ponerError(el, '#kt-a-monto-error', isNaN(n) || n <= 0 ? 'Escriba cuánto le adelanta.'
            : !libre ? 'A ' + t.corto + ' ya no se le puede adelantar más este mes.'
            : n > libre + 0.005 ? 'Pasa del tope: a ' + t.corto + ' le puede adelantar hasta ' + C.soles(libre) + ' este mes.' : '');
          mal = ponerError(el, '#kt-a-lugar-error', mal ? '' : noAlcanza(lugar.value, n)) || mal;
          if (mal) return;
          var a = { id: codigo('AS', ++s.n.a), t: t.id, fecha: C.ahora(), monto: r2(n), lugar: lugar.value, quien: yo(), nota: el.querySelector('#kt-a-nota').value.trim(), anulado: null };
          var mov = sacar(a.lugar, a.monto, 'Adelanto de sueldo de ' + t.nombre, a.id);
          s.adelantos.push(a); vista.mes = hoy;
          C.cerrarTodo(); refrescar();
          C.aviso('Le adelantó ' + C.soles(a.monto) + ' a ' + t.corto + '. Salió de ' + C.lugar(a.lugar).nombre + ' y se descuenta en su pago de ' + nombreMes(hoy) + '.',
            { icono: 'hand-coins', boton: 'Deshacer', fn: function () { quitar(s.adelantos, a); quitar(C.E.dinero.mov, mov); refrescar(); } });
        });
      }
    });
  }

  /* ---------- Dar un préstamo ---------- */
  function panelPrestamo(pre) {
    var gente = visibles(false), hoy = idxHoy(), s = S(), est = { cuotas: R.cuotasSugeridas };
    if (!gente.length) { C.aviso('Todavía no tiene trabajadores a quienes prestarles.', { icono: 'info' }); return; }
    var t0 = gente.find(function (t) { return t.id === pre; }) || gente[0];
    C.panel({
      titulo: 'Dar un préstamo',
      html: '<div class="campo"><label for="kt-p-quien">¿A quién?</label><select class="control" id="kt-p-quien">' + opcionesGente(gente, t0.id) + '</select></div>' +
        '<div class="campo"><label for="kt-p-monto">¿Cuánto le presta?</label><input class="control control-monto" id="kt-p-monto" inputmode="decimal" placeholder="0.00" data-foco>' +
          '<div id="kt-p-monto-error" class="campo__msg"></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-kt-p-cuotas">¿En cuántas cuotas lo devuelve?</span><div class="chips" role="group" aria-labelledby="r-kt-p-cuotas" id="kt-p-cuotas">' +
          R.cuotas.map(function (n) { return '<button type="button" class="chip" aria-pressed="' + (n === est.cuotas) + '" data-valor="' + n + '">' + n + '</button>'; }).join('') + '</div></div>' +
        '<div class="campo"><label for="kt-p-inicio">¿Desde qué mes se descuenta?</label><select class="control" id="kt-p-inicio">' +
          R.inicios.map(function (n) { return opt(n, may(nombreMesAnio(hoy + n)) + (n ? '' : ', este mes'), R.inicioSugerido); }).join('') + '</select></div>' +
        '<div id="kt-p-plan" aria-live="polite"></div>' +
        '<div class="campo"><label for="kt-p-lugar">¿De dónde sale el dinero?</label><select class="control" id="kt-p-lugar">' + opcionesLugar(R.lugarPrestamo) + '</select>' +
          '<div id="kt-p-lugar-error" class="campo__msg"></div></div>' +
        '<div class="campo"><label for="kt-p-nota">Nota (si quiere)</label><input class="control" id="kt-p-nota" placeholder="Por ejemplo: para la matrícula"></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="kt-p-ok">' + C.ic('banknote') + 'Dar el préstamo</button>',
      alMontar: function (el) {
        var sel = el.querySelector('#kt-p-quien'), monto = el.querySelector('#kt-p-monto'), inicio = el.querySelector('#kt-p-inicio'), grupo = el.querySelector('#kt-p-cuotas'), caja = el.querySelector('#kt-p-plan');
        // Lo que se va a guardar, o nada si todavía falta el monto
        function plan() {
          var t = C.trabajador(sel.value), n = C.leerMonto(monto.value);
          if (isNaN(n) || n <= 0) return null;
          var p = { t: t.id, monto: r2(n), cuotas: est.cuotas, desde: hoy + (+inicio.value), anulado: null }, cs = cuotasDe(p);
          return { t: t, p: p, cuota: cs[0].monto, mayor: Math.max.apply(null, cs.map(function (c) { return c.monto; })), ultima: p.desde + p.cuotas - 1, libre: libreParaCuota(t, p) };
        }
        function pintar() {
          grupo.querySelectorAll('[data-valor]').forEach(function (k) { k.setAttribute('aria-pressed', String(+k.dataset.valor === est.cuotas)); });
          var x = plan();
          if (!x) { caja.innerHTML = '<p class="campo__nota">Escriba el monto y verá sus cuotas.</p>'; return; }
          caja.innerHTML = '<div class="tarjeta-plana kt-tope"><dl class="resumen-filas">' +
            '<dt>Cada cuota</dt><dd class="num">' + C.soles(x.cuota) + '</dd>' +
            '<dt>Se descuenta</dt><dd>De ' + e(nombreMes(x.p.desde)) + ' a ' + e(nombreMesAnio(x.ultima)) + '</dd>' +
            '<dt>Lo más que se le descuenta en un mes: el ' + C.pct(R.topePct) + ' ' + PROP + '</dt><dd class="num">' + C.soles(tope(x.t)) + '</dd>' +
            '<dt class="grande">Su cuota puede ser de hasta</dt><dd class="grande num">' + C.soles(x.libre) + '</dd></dl></div>' +
            (x.t.hasta != null && idx(x.t.hasta) < x.ultima ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>La última cuota es en ' + e(nombreMesAnio(x.ultima)) + ' y su contrato vence el ' + C.fecha(x.t.hasta) + '.</span></p>' : '');
        }
        grupo.addEventListener('click', function (ev) { var b = ev.target.closest('[data-valor]'); if (b) { est.cuotas = +b.dataset.valor; pintar(); } });
        [sel, inicio].forEach(function (c) { c.addEventListener('change', pintar); });
        monto.addEventListener('input', pintar);
        pintar();
        el.querySelector('#kt-p-ok').addEventListener('click', function () {
          var x = plan(), lugar = el.querySelector('#kt-p-lugar').value;
          var mal = ponerError(el, '#kt-p-monto-error', !x ? 'Escriba cuánto le presta.'
            : x.mayor > x.libre + 0.005 ? 'La cuota de ' + C.soles(x.mayor) + ' pasa de lo que se le puede descontar a ' + x.t.corto + ' al mes. Elija más cuotas o un monto menor.' : '');
          mal = ponerError(el, '#kt-p-lugar-error', mal ? '' : noAlcanza(lugar, x.p.monto)) || mal;
          if (mal) return;
          var nota = el.querySelector('#kt-p-nota').value.trim();
          var hacer = function () {
            var p = Object.assign({ id: codigo('PR', ++s.n.p), fecha: C.ahora(), lugar: lugar, quien: yo(), nota: nota }, x.p);
            var mov = sacar(lugar, p.monto, 'Préstamo a ' + x.t.nombre, p.id);
            s.prestamos.push(p); vista.mes = hoy;
            C.cerrarTodo(); refrescar();
            C.aviso('Le prestó ' + C.soles(p.monto) + ' a ' + x.t.corto + ' en ' + C.cuenta(p.cuotas, 'cuota', 'cuotas') + '. Salió de ' + C.lugar(lugar).nombre + '.',
              { icono: 'banknote', boton: 'Deshacer', fn: function () { quitar(s.prestamos, p); quitar(C.E.dinero.mov, mov); refrescar(); } });
          };
          if (R.pideCodigo.prestamo && C.dosPasos) C.dosPasos({ texto: 'Para prestarle ' + C.soles(x.p.monto) + ' a ' + x.t.corto + ', escriba el código que le enviamos a su correo.', boton: 'Dar el préstamo', fn: hacer });
          else hacer();
        });
      }
    });
  }

  /* ---------- Las cuotas de un préstamo ---------- */
  var ESTADO_CUOTA = { descontada: { t: 'Descontada', tono: 'ok', ic: 'circle-check' }, ahora: { t: 'Se descuenta este mes', tono: 'aviso', ic: 'clock' },
    falta: { t: 'Falta', tono: 'neutro', ic: 'clock' }, anulada: { t: 'Ya no se descuenta', tono: 'neutro', ic: 'ban' } };
  function panelCalendario(id) {
    var p = S().prestamos.find(function (x) { return x.id === id; }), t = p && C.trabajador(p.t);
    if (!t || !veA(t)) return;
    var m = function (n) { return C.sueldoHTML(t, n); }, falta = saldo(p), an = anulacion(p);
    C.panel({
      titulo: esMio(t) ? 'Su préstamo' : 'Préstamo de ' + t.corto,
      html: '<dl class="resumen-filas resumen-izq">' +
          '<dt>Monto</dt><dd class="num">' + m(p.monto) + '</dd>' +
          '<dt>Se dio</dt><dd>El ' + C.fecha(p.fecha) + '. Lo dio ' + e(quien(p.quien)) + '</dd>' +
          '<dt>Salió de</dt><dd>' + e(C.lugar(p.lugar).nombre) + '</dd>' +
          (p.nota ? '<dt>Nota</dt><dd>' + e(p.nota) + '</dd>' : '') +
          '<dt>Ya pagó</dt><dd class="num">' + m(pagado(p)) + '</dd>' +
          '<dt>Le falta</dt><dd class="num">' + m(falta) + '</dd></dl>' +
        (an ? '<p class="aviso info">' + C.ic('ban', 'ic-16') + '<span>' + textoAnulado(an) +
          (an.enGastos ? ' El dinero volvió a ' : ' Lo que faltaba volvió a ') + e(C.lugar(an.lugar).nombre) + '.</span></p>' : '') +
        '<div class="bloque kt-apretado"><span class="rotulo">Sus cuotas</span><ol class="kt-cuotas">' + cuotasDe(p).map(function (c) {
          return '<li><span class="kt-cuotas__n">' + c.n + '</span><span>' + e(may(nombreMesAnio(c.mes))) + '</span><b class="num">' + m(c.monto) + '</b>' + C.estadoHTML(ESTADO_CUOTA[c.estado]) + '</li>'; }).join('') + '</ol>' +
        '<p class="campo__nota">Cada cuota se descuenta sola en el pago de su mes.</p></div>',
      pie: puedeDar() && !an && falta ? '<button class="btn btn-2" data-accion="kt-anular" data-tipo="prestamo" data-id="' + e(p.id) + '">' + C.ic('ban') + 'Anular el préstamo</button>' : ''
    });
  }

  /* ---------- Anular: nada se borra, queda con su motivo y el dinero vuelve ---------- */
  function panelAnular(tipo, id) {
    var s = S(), esAdelanto = tipo === 'adelanto', x = (esAdelanto ? s.adelantos : s.prestamos).find(function (y) { return y.id === id; });
    if (!x || anulacion(x)) return;
    var t = C.trabajador(x.t), vuelve = esAdelanto ? x.monto : saldo(x), ya = esAdelanto ? 0 : pagado(x), est = { motivo: '' };
    if (esAdelanto && idx(x.fecha) < idxHoy()) { C.aviso('Ese adelanto de sueldo ya se descontó: no se puede anular.', { icono: 'info' }); return; }
    if (!vuelve) { C.aviso('Ese préstamo ya está pagado.', { icono: 'info' }); return; }
    C.panel({
      titulo: esAdelanto ? 'Anular el adelanto de sueldo' : 'Anular el préstamo',
      html: '<p class="medio">' + (esAdelanto ? 'El adelanto de sueldo de ' + C.soles(x.monto) + ' que se le dio a ' + e(t.corto) + ' el ' + C.diaMes(x.fecha) + '.'
          : 'El préstamo de ' + C.soles(x.monto) + ' a ' + e(t.corto) + '.' + (ya ? ' Ya se descontó ' + C.soles(ya) + ': eso no cambia.' : '') + ' Vuelve lo que faltaba: ' + C.soles(vuelve) + '.') + '</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-kt-x-motivo">¿Por qué lo anula?</span><div class="opciones" role="radiogroup" aria-labelledby="r-kt-x-motivo" id="kt-x-motivo">' +
          R.motivosAnular.map(function (m) { return '<button type="button" class="opcion" role="radio" aria-checked="false" data-valor="' + e(m) + '">' + e(m) + '</button>'; }).join('') + '</div>' +
          '<div id="kt-x-motivo-error" class="campo__msg"></div></div>' +
        '<div class="campo"><label for="kt-x-lugar">¿A dónde vuelve el dinero?</label><select class="control" id="kt-x-lugar">' + opcionesLugar(x.lugar) + '</select></div>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>No se borra: queda anulado, con su motivo, y el dinero vuelve con un movimiento nuevo.</span></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-peligro" id="kt-x-ok">' + C.ic('ban') + 'Anular</button>',
      alMontar: function (el) {
        var grupo = el.querySelector('#kt-x-motivo');
        grupo.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-valor]');
          if (!b) return;
          est.motivo = b.dataset.valor;
          grupo.querySelectorAll('[data-valor]').forEach(function (k) { k.setAttribute('aria-checked', String(k === b)); });
          ponerError(el, '#kt-x-motivo-error', '');
        });
        el.querySelector('#kt-x-ok').addEventListener('click', function () {
          if (ponerError(el, '#kt-x-motivo-error', est.motivo ? '' : 'Elija por qué lo anula.')) return;
          var lugar = el.querySelector('#kt-x-lugar').value, g = movDe(x);
          // Si vuelve todo lo que salió, el gasto con que salió queda anulado también en «Gastos», como allá se anula un gasto
          var todo = g && !g.anulado && Math.abs(g.monto - vuelve) < 0.005;
          x.anulado = { fecha: C.ahora(), motivo: est.motivo, quien: yo(), lugar: lugar };
          if (todo) g.anulado = { fecha: x.anulado.fecha, quien: yo(), motivo: est.motivo };
          var mov = devolver(lugar, vuelve, esAdelanto ? 'Anuló un adelanto de sueldo' : 'Anuló un préstamo al personal', t.nombre + ': ' + minus(est.motivo), todo ? g.id : '');
          C.cerrarTodo(); refrescar();
          C.aviso((esAdelanto ? 'Anuló el adelanto de sueldo de ' : 'Anuló el préstamo de ') + t.corto + '. Volvieron ' + C.soles(vuelve) + ' a ' + C.lugar(lugar).nombre + '.',
            { icono: 'ban', boton: 'Deshacer', fn: function () { x.anulado = null; if (todo) delete g.anulado; quitar(C.E.dinero.mov, mov); refrescar(); } });
        });
      }
    });
  }

  /* ======================== Contratos: las cuentas ========================
     Lo que rige hoy (tipo de contrato, desde y hasta) lo dice la ficha del trabajador. Aquí se guarda el
     papel de cada contrato y de cada renovación: armado desde la plantilla, y firmado cuando se sube su foto. */
  function sinFin() { return D.tiposContrato.find(function (c) { return !c.conFin; }) || D.tiposContrato[0]; }
  function papelesDe(t) { return S().contratos.filter(function (k) { return k.t === t.id && k.estado !== 'eliminado'; }).sort(function (a, b) { return a.desde - b.desde; }); }
  function mismoDia(a, b) { return a == null || b == null ? a == null && b == null : C.diasHasta(a) === C.diasHasta(b); }
  // El papel del contrato que rige hoy: el último, si dice lo mismo que la ficha (su tipo y su fecha de fin)
  function papelVigente(t) { var l = papelesDe(t), k = l[l.length - 1]; return k && k.tipo === t.contrato && mismoDia(k.hasta, t.hasta) ? k : null; }
  // El papel que se muestra: el que rige o, de quien ya no trabaja, el último que tuvo
  function papelDeHoy(t) { var l = papelesDe(t); return papelVigente(t) || (activo(t) ? null : l[l.length - 1] || null); }
  // El último contrato firmado que guarda la ficha del trabajador (se adjuntó desde «Trabajadores» o se firmó aquí),
  // con su lugar en la ficha para poder abrirlo: «f:» y su número
  function contratoEnFicha(t) {
    var def = defContratoFicha(), l = Array.isArray(t.docs) ? t.docs : [], m = -1;
    if (!def) return null;
    l.forEach(function (d, i) { if (d.tipo === def.id && d.estado !== 'eliminado' && (m < 0 || d.fecha >= l[m].fecha)) m = i; });
    return m < 0 ? null : { d: l[m], ref: 'f:' + m };
  }
  /* Si el contrato que rige hoy está firmado. Lo dice la ficha del trabajador («faltaFirma»), que se comparte con
     «Trabajadores»: si ya lo dice, manda la ficha; si todavía no, el papel de aquí. «k»: el papel que rige hoy. */
  function estaFirmado(t, k) { return t.faltaFirma != null ? !t.faltaFirma : !!(k && k.firmado); }
  // El papel firmado de hoy: la foto que se subió aquí o, si se adjuntó desde «Trabajadores», el de su ficha
  function firmaDe(t, k) {
    if (!estaFirmado(t, k)) return null;
    if (k && k.firmado) return k.firmado;
    var x = contratoEnFicha(t);
    return x ? { fecha: x.d.fecha, archivo: x.d.archivo, quien: x.d.quien, ref: x.ref, enFicha: true } : { enFicha: true };
  }
  // Hasta cuándo va: lo que dice la ficha o, de quien ya no trabaja, su último día
  function hastaDe(t) { return t.hasta != null ? t.hasta : !activo(t) && t.cese ? t.cese : null; }
  // Los papeles seguidos con fecha de fin, desde el último contrato sin ella: el primero y sus renovaciones
  function cadenaPlazo(t) {
    var l = papelesDe(t), r = [];
    for (var i = l.length - 1; i >= 0 && C.tipoContrato(l[i].tipo).conFin; i--) r.unshift(l[i]);
    return r;
  }
  function renovaciones(t) { return Math.max(0, cadenaPlazo(t).length - 1); }
  // Qué sería el papel que falta armar: el primero, una renovación (mismo tipo, con fecha de fin) o un cambio de contrato
  function claseNueva(t) {
    var l = papelesDe(t), ultimo = l[l.length - 1], tc = C.tipoContrato(t.contrato);
    return !ultimo ? 'inicial' : ultimo.tipo === tc.id && tc.conFin ? 'renovacion' : 'cambio';
  }
  function venceEn(n) { return n === 0 ? 'Vence hoy' : n === 1 ? 'Vence mañana' : 'Vence en ' + n + ' días'; }
  /* El estado del contrato de alguien, de lo más urgente a lo menos: «vencido», «sin-firma» (no hay papel
     o falta firmarlo), «por-vencer» (dentro de D.avisoFinContratoDias), «vigente» y «terminado» (ya no trabaja). */
  var ORDEN = ['vencido', 'sin-firma', 'por-vencer', 'vigente', 'terminado'];
  function estadoDe(t) {
    var k = papelVigente(t), falta = t.hasta != null ? C.diasHasta(t.hasta) : null;
    if (!activo(t)) return { id: 'terminado', t: t.cese ? 'Terminó el ' + C.fecha(t.cese) : 'Terminó', tono: 'neutro', ic: 'ban' };
    if (falta != null && falta < 0) return { id: 'vencido', t: C.cuando(t.hasta, 'Vence', 'Venció'), tono: 'error', ic: 'alert' };
    if (!estaFirmado(t, k)) return { id: 'sin-firma', t: k ? 'Falta firmarlo' : P.sinFirma[claseNueva(t)], tono: 'aviso', ic: 'file-text' };
    if (falta != null && falta <= D.avisoFinContratoDias) return { id: 'por-vencer', t: venceEn(falta), tono: 'aviso', ic: 'calendar-clock' };
    return { id: 'vigente', t: 'Vigente', tono: 'ok', ic: 'circle-check' };
  }
  function esUrgente(est) { return est.id === 'por-vencer' || est.id === 'vencido'; }
  // Lo que Inicio no puede dejar pasar y C.avisosPersonal() no dice ya (ese avisa el T-Registro y el contrato
  // que vence o venció): a quién le falta su contrato firmado. Del contrato vencido no se avisa la firma: lo
  // urgente es renovarlo, y eso ya lo dice C.avisosPersonal(). Solo para quien lleva al personal.
  C.avisosContratos = function () {
    var l = [];
    if (!puedeCambiar()) return l;
    var sedes = misSedes();
    S(); completarFichas();
    C.trabajadores().forEach(function (t) {
      var k = papelVigente(t), clase = k ? k.clase : claseNueva(t);
      if (sedes.indexOf(t.sede) < 0 || estadoDe(t).id !== 'sin-firma') return;
      l.push({ id: 'firma-' + t.id, tono: 'aviso', icono: 'file-text',
        titulo: clase === 'renovacion' ? 'Falta firmar la renovación de ' + t.corto : clase === 'cambio' ? 'Falta firmar el contrato nuevo de ' + t.corto : t.corto + ' no tiene su contrato firmado',
        texto: !k ? 'Se arma solo con sus datos. Después lo imprime y lo firman los dos.'
          : clase === 'renovacion' ? 'La renovación ya está armada. Falta que la firmen los dos y subir la foto.' : 'El contrato ya está armado. Falta que lo firmen los dos y subir la foto.',
        ruta: 'contrato-' + t.id, boton: 'Ver' });
    });
    return l;
  };

  /* ---------- Lo que pide la ley, según el caso ---------- */
  function valoresLey(t) {
    var d = L.rmv.desde, reg = t ? C.regimenLaboral(t.regimen) : null;
    return { rmv: C.soles(L.rmv.soles), rmvDesde: fechaTexto(new Date(d[0], d[1], d[2]).getTime()), rmvNorma: e(L.rmv.norma),
      horasDia: L.jornada.horasDia, horasSemana: L.jornada.horasSemana, refrigerio: L.jornada.refrigerioMin,
      tregistroAlta: L.plazos.tregistroAlta ? 'a más tardar ' + C.cuenta(L.plazos.tregistroAlta, 'día', 'días') + ' después de que empieza' : 'el mismo día que empieza a trabajar',
      plazoMaxAnios: LEY.plazoMaxAnios, sinFinTexto: e(sinFin().texto), regimen: reg ? e(reg.nombre) : '', regimenTexto: reg ? e(reg.texto) : '' };
  }
  function leyDe(caso, tipo, t) {
    var v = valoresLey(t);
    return LEY.avisos.filter(function (a) { return a.en.indexOf(caso) >= 0 && (!a.tipos || a.tipos.indexOf(tipo) >= 0); })
      .map(function (a) { return { texto: llenar(e(a.texto), v), porConfirmar: !!a.porConfirmar }; });
  }
  function leyHTML(l) {
    if (!l.length) return '';
    return '<ul class="kt-ley">' + l.map(function (a) {
      return '<li>' + C.ic(a.porConfirmar ? 'help' : 'check', 'ic-16') + '<span>' + a.texto + (a.porConfirmar ? CONFIRMAR : '') + '</span></li>'; }).join('') + '</ul>' +
      (l.some(function (a) { return a.porConfirmar; }) ? '<p class="campo__nota">Lo marcado «Por confirmar» es una propuesta: revíselo con su abogado.</p>' : '');
  }

  /* ---------- La hoja del contrato, lista para imprimir ---------- */
  function clausulasDe(tipo) { return P.clausulas.filter(function (c) { return !c.tipos || c.tipos.indexOf(tipo) >= 0; }); }
  function pideCausa(tipo) { return clausulasDe(tipo).some(function (c) { return c.texto.indexOf('{causa}') >= 0; }); }
  function tituloHoja(k) { return P.titulosClase[k.clase] || P.titulos[k.tipo] || P.tituloBase; }
  // «el trabajador» o «la trabajadora», según cómo se dice su puesto
  function dichoTrabajador(t) { return P.trabajadorDice[t.forma || ''] || P.trabajadorDice['']; }
  // Lo que el papel dice del trabajador: se fija al armarlo y otra vez al firmarlo
  function fijar(k, t) { k.cargo = t.cargo; k.sede = t.sede; k.sueldo = t.sueldo; k.hijos = t.hijos; k.regimen = t.regimen; k.pension = t.pension; }
  function valoresHoja(t, k) {
    // Mientras no está firmado, el papel que rige toma los datos de hoy; firmado, dice lo que decía ese día
    var d = !k.firmado && papelVigente(t) === k ? t : { cargo: k.cargo || t.cargo, sede: k.sede || t.sede, sueldo: k.sueldo || t.sueldo,
      hijos: k.hijos != null ? k.hijos : t.hijos, regimen: k.regimen || t.regimen, pension: k.pension || t.pension };
    var nd = C.E.negocioDatos, sede = C.sede(d.sede), reg = C.regimenLaboral(d.regimen), jefe = C.principal();
    var pen = L.pensiones.find(function (x) { return x.id === d.pension; }) || L.pensiones[0], sal = L.salud.find(function (x) { return x.id === reg.salud; }) || L.salud[0];
    var dice = dichoTrabajador(t);
    return { negocio: e(nd.nombre), ruc: e(nd.ruc), direccion: e(sede.direccion || nd.distrito), distrito: e(nd.distrito), representante: e(jefe ? C.persona(jefe.id).nombre : nd.nombre),
      trabajador: e(t.nombre), elTrabajador: e(dice), ElTrabajador: e(may(dice)),
      docNombre: e((D.documentoTrabajador || {}).nombre || P.docNombre), doc: e(t.doc), cargo: e(minus(C.cargoDe({ forma: t.forma, cargo: d.cargo }))), sede: e(sede.nombre),
      desde: fechaTexto(k.desde), hasta: k.hasta != null ? fechaTexto(k.hasta) : '', tipoTexto: e(C.tipoContrato(k.tipo).texto), causa: e(minus(k.causa || P.causas[0])),
      horasDia: L.jornada.horasDia, horasSemana: L.jornada.horasSemana, refrigerio: L.jornada.refrigerioMin,
      sueldo: C.sueldoHTML(t, d.sueldo), asignacion: d.hijos ? e(P.conAsignacion) : '', pension: e(pen.nombre),
      regimen: e(reg.nombre), regimenTexto: e(reg.texto), salud: e(sal.nombre) };
  }
  function hojaHTML(t, k) {
    var v = valoresHoja(t, k), titulo = tituloHoja(k);
    return '<article class="papel kt-hoja" aria-label="' + e(titulo) + '">' + FRANJA + '<div class="papel__cuerpo">' +
      '<div class="papel__neg"><div><b>' + v.negocio + '</b><span class="suave chico kt-renglon">RUC ' + v.ruc + '</span><span class="suave chico kt-renglon">' + v.direccion + '</span></div>' +
        '<div class="papel__tipo"><b class="peso">' + e(P.rotulo) + '</b><span class="mono suave kt-renglon">' + e(k.id) + '</span></div></div>' +
      '<h2 class="kt-hoja__titulo">' + e(titulo) + '</h2>' +
      '<ol class="kt-clausulas">' + clausulasDe(k.tipo).map(function (c) { return '<li><b>' + e(c.titulo) + '.</b> ' + llenar(e(c.texto), v) + '</li>'; }).join('') + '</ol>' +
      '<div class="kt-firmas"><div class="kt-firma"><b>' + v.representante + '</b><span class="suave chico">Por el empleador</span></div>' +
        '<div class="kt-firma"><b>' + v.trabajador + '</b><span class="suave chico">' + v.ElTrabajador + '</span></div></div>' +
      '<p class="suave chico">' + e(P.aviso) + '</p></div></article>';
  }
  function periodoDe(k) { return k.hasta != null ? 'Del ' + C.fecha(k.desde) + ' al ' + C.fecha(k.hasta) : 'Desde el ' + C.fecha(k.desde); }
  function nombrePapel(k) { return (P.clases[k.clase] || P.clases.inicial) + ': ' + minus(C.tipoContrato(k.tipo).nombre); }

  /* ======================== Contratos: la lista ========================
     Propuesta: no está en las olas 0 a 4. La primera línea dice cuántos tienen su contrato al día.
     Abajo, cada trabajador con su tipo de contrato, desde, hasta y su estado, lo más urgente primero. */
  var vistaC = { ver: 'todos', sede: 'todas' };
  var CHIPS = [['todos', 'Todos'], ['vencido', 'Vencidos'], ['sin-firma', 'Sin firmar'], ['por-vencer', 'Por vencer'], ['vigente', 'Vigentes'], ['terminado', 'Ya no trabajan']];
  // «4 de sus 5 trabajadores tienen su contrato al día.» Al día: firmado y sin vencer.
  function respuesta(total, alDia, suyo, donde) {
    var los = suyo ? 'sus ' : 'los ';
    if (!total) return 'Todavía no hay trabajadores' + donde + '.';
    if (total === 1) return (suyo ? 'Su único trabajador' : 'El único trabajador') + donde + (alDia ? ' tiene' : ' no tiene') + ' su contrato al día.';
    if (alDia === total) return may(los) + total + ' trabajadores' + donde + ' tienen su contrato al día.';
    if (!alDia) return 'Ninguno de ' + los + total + ' trabajadores' + donde + ' tiene su contrato al día.';
    return alDia + ' de ' + los + total + ' trabajadores' + donde + (alDia === 1 ? ' tiene' : ' tienen') + ' su contrato al día.';
  }
  C.ruta('contratos', function () {
    S(); completarFichas();
    var mio = C.miTrabajador();
    if (!veLista()) { if (mio) fichaContrato(mio); else C.pantallaSinPermiso(PIDE, D.permisosRutas.contratos); return; }
    var sedes = misSedes(), puede = puedeCambiar(), deSede = sedes.length < D.sedes.length;
    if (vistaC.sede !== 'todas' && sedes.indexOf(vistaC.sede) < 0) vistaC.sede = 'todas';
    var filas = visibles(true).filter(function (t) { return vistaC.sede === 'todas' || t.sede === vistaC.sede; }).map(function (t) { return { t: t, est: estadoDe(t) }; })
      .sort(function (a, b) { return ORDEN.indexOf(a.est.id) - ORDEN.indexOf(b.est.id) || (a.t.hasta || Infinity) - (b.t.hasta || Infinity); });
    var n = function (id) { return filas.filter(function (f) { return id === 'todos' ? activo(f.t) : f.est.id === id; }).length; };
    if (!n(vistaC.ver)) vistaC.ver = 'todos';
    var partes = [];
    if (n('vencido')) partes.push(C.cuenta(n('vencido'), 'ya venció', 'ya vencieron'));
    if (n('sin-firma')) partes.push(n('sin-firma') === 1 ? 'a 1 le falta la firma' : 'a ' + n('sin-firma') + ' les falta la firma');
    if (n('por-vencer')) partes.push(C.cuenta(n('por-vencer'), 'vence pronto', 'vencen pronto'));
    var donde = vistaC.sede !== 'todas' ? ' de ' + C.sede(vistaC.sede).nombre : deSede && sedes.length === 1 ? ' de ' + C.sede(sedes[0]).nombre : '';
    var lista = filas.filter(function (f) { return vistaC.ver === 'todos' ? activo(f.t) : f.est.id === vistaC.ver; });
    var tabla;
    if (!lista.length) {
      tabla = '<div class="tabla-caja">' + C.vacio({ icono: 'file-text', titulo: 'Todavía no hay trabajadores' + donde,
        texto: 'Cuando agregue a quien trabaja con usted, aquí arma su contrato y ve cuándo vence.',
        boton: puede && existe('personal') ? '<a class="btn btn-2" href="#personal">' + C.ic('users') + 'Ver los trabajadores</a>' : '' }) + '</div>';
    } else {
      tabla = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Trabajador</th><th>Contrato</th><th class="col-ancha">Desde</th><th>Hasta</th><th>Estado</th></tr></thead><tbody>' +
        lista.map(function (f) {
          var t = f.t, k = papelDeHoy(t), ren = renovaciones(t), hasta = hastaDe(t);
          return '<tr class="clic" data-accion="kt-abrir" data-id="' + e(t.id) + '"><td>' + personaHTML(t, 'contrato-' + t.id) + '</td>' +
            '<td><div class="doble">' + e(C.tipoContrato(t.contrato).nombre) + '<span>' + e(C.regimenLaboral(t.regimen).nombre) + (ren ? ', ' + C.cuenta(ren, 'renovación', 'renovaciones') : '') + '</span></div></td>' +
            '<td class="col-ancha num">' + C.fecha(k ? k.desde : t.ingreso) + '</td>' +
            '<td class="num">' + (hasta != null ? C.fecha(hasta) : '<span class="suave">Sin fecha de fin</span>') + '</td>' +
            '<td>' + C.estadoHTML(f.est) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + lista.map(function (f) {
          var t = f.t, hasta = hastaDe(t);
          return '<a class="fila-movil fila-persona" href="#contrato-' + e(t.id) + '">' + avatar(t) + '<b class="fila-movil__titulo">' + e(t.nombre) + '</b>' +
            '<span class="fila-movil__meta suave chico">' + e(C.cargoDe(t)) + ' en ' + e(C.sede(t.sede).nombre) + '</span>' +
            '<span class="fila-movil__meta suave chico">' + e(C.tipoContrato(t.contrato).nombre) + (hasta != null ? ', hasta el ' + C.fecha(hasta) : '') + '</span>' +
            '<span class="fila-movil__estado">' + C.estadoHTML(f.est) + '</span></a>';
        }).join('') + '</div></div>';
    }
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Contratos', bajada: e(respuesta(n('todos'), n('vigente') + n('por-vencer'), puede, donde)) + (partes.length ? ' ' + e(may(enLista(partes))) + '.' : '') }) +
      '<div class="filtros-fila"><div class="chips chips-desliza" role="group" aria-label="Estado del contrato">' +
        CHIPS.filter(function (c) { return c[0] === 'todos' || n(c[0]); }).map(function (c) { return chip('ver', c[0], c[1], vistaC.ver === c[0], n(c[0])); }).join('') + '</div>' +
        chipsSede(sedes, vistaC.sede) +
      '</div>' + tabla +
      '<p class="campo__nota kt-regla">' + PROP + '<span>Un contrato con fecha de fin sale como «por vencer» ' + D.avisoFinContratoDias + ' días antes. El papel que se arma aquí es un modelo: revíselo con su abogado.</span></p>' +
      '</div>';
    C.pantalla({ titulo: 'Contratos', activo: 'contratos', html: html });
  });

  /* ======================== El contrato de un trabajador ========================
     Propuesta: no está en las olas 0 a 4. A la izquierda, la hoja lista para imprimir o enviar. A la derecha,
     su estado, lo que pide la ley, los contratos anteriores y sus otros papeles. Cada quien abre el suyo,
     solo para leer. El papel lleva el sueldo: lo ve quien lleva al personal o ve los sueldos, y queda anotado. */
  function papelesDeT(t) { return S().papeles.filter(function (d) { return d.t === t.id && d.estado !== 'eliminado'; }).sort(function (a, b) { return b.fecha - a.fecha; }); }
  /* Los otros papeles del trabajador, lo último primero: los que guarda su ficha (de cada uno, el que vale hoy,
     como los muestra «Trabajadores») y los certificados que se suben aquí. «ref»: «f:» y su lugar en la ficha, o su código. */
  function otrosPapeles(t) {
    var l = [], visto = {};
    (Array.isArray(t.docs) ? t.docs : []).map(function (d, i) { return { d: d, ref: 'f:' + i }; })
      .filter(function (x) { return x.d.estado !== 'eliminado' && esDeFicha(x.d.tipo); })
      .sort(function (a, b) { return b.d.fecha - a.d.fecha; })
      .forEach(function (x) { if (!visto[x.d.tipo]) { visto[x.d.tipo] = true; l.push(x); } });
    papelesDeT(t).forEach(function (d) { l.push({ d: d, ref: d.id }); });
    return l.sort(function (a, b) { return b.d.fecha - a.d.fecha; });
  }
  // «firmado»: si el contrato que rige hoy está firmado (estaFirmado). Renovar va en el menú, salvo cuando es el botón principal.
  function menuContrato(t, k, urgente, firmado) {
    var tc = C.tipoContrato(t.contrato), items = [];
    if (tc.conFin && t.hasta != null) {
      if (!(firmado && urgente)) items.push({ t: 'Renovar', icono: 'calendar-clock', accion: 'kt-renovar', fn: function () { panelRenovar(t); } });
      items.push({ t: 'Pasar a contrato ' + minus(sinFin().nombre), icono: 'arrow-right', accion: 'kt-sin-fin', fn: function () { panelSinFin(t); } });
    }
    if (k && !firmado && pideCausa(k.tipo)) items.push({ t: 'Cambiar el motivo del plazo', icono: 'pencil', accion: 'kt-armar', fn: function () { panelArmar(t, k); } });
    return items;
  }
  // Arriba de la hoja, si ya está firmado: la foto que se subió aquí o el papel que se guardó en su ficha
  function firmaHTML(t, k, firma) {
    if (!firma) return '';
    var aqui = !!(k && k.firmado);
    var boton = aqui ? '<button type="button" class="enlace chico" data-accion="kt-ver-foto" data-k="' + e(k.id) + '">Ver la foto</button>'
      : firma.ref ? '<button type="button" class="enlace chico" data-accion="kt-ver-doc" data-id="' + e(t.id) + '" data-d="' + e(firma.ref) + '">Ver el papel</button>' : '';
    return '<p class="aviso ok aviso-fila">' + C.ic('circle-check', 'ic-16') + '<span>' + (aqui ? 'Firmado el ' + C.fecha(firma.fecha) + '. La foto del papel está guardada.'
      : 'Firmado. ' + (firma.fecha ? 'El papel firmado se guardó en su ficha el ' + C.fecha(firma.fecha) + '.' : 'Así lo dice su ficha.')) + '</span>' + boton + '</p>';
  }
  function fichaContrato(t) {
    completarFichas();
    var est = estadoDe(t), k = papelDeHoy(t), tc = C.tipoContrato(t.contrato), reg = C.regimenLaboral(t.regimen), mio = esMio(t), todo = veTodo(t);
    var puede = puedeCambiar() && activo(t), lista = veLista(), anteriores = papelesDe(t).filter(function (x) { return x !== k; }).reverse();
    var ren = renovaciones(t), urgente = esUrgente(est), id = e(t.id), hasta = hastaDe(t), ficha = fichaDe(t);
    var firmado = estaFirmado(t, k), firma = activo(t) || k ? firmaDe(t, k) : null, clase = claseNueva(t);
    if (todo && !mio && k) C.anotarSueldo(t, 'Su contrato');
    var b = function (cls, accion, icono, texto) { return '<button class="btn ' + cls + '" data-accion="' + accion + '" data-id="' + id + '">' + C.ic(icono) + texto + '</button>'; };
    var acciones = '';
    if (k && todo) acciones += b('btn-2', 'kt-imprimir', 'printer', 'Imprimir');
    if (puede) {
      if (k) acciones += b('btn-2', 'kt-enviar', 'whatsapp', 'Enviar');
      if (menuContrato(t, k, urgente, firmado).length) acciones += '<button class="btn-ico btn-mas" data-accion="kt-mas" data-id="' + id + '" aria-label="Más acciones" aria-haspopup="menu">' + C.ic('ellipsis') + '</button>';
      acciones += !k && !firmado ? b('btn-principal', 'kt-armar', 'file-text', e(P.armar[clase])) : k && !firmado ? b('btn-principal', 'kt-firmar', 'check', 'Marcar como firmado')
        : tc.conFin && urgente ? b('btn-principal', 'kt-renovar', 'calendar-clock', 'Renovar') : '';
    }
    // Lo que no puede esperar, en una línea
    var linea = !activo(t) ? ''
      : est.id === 'vencido' ? '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span><b>' + e(may(C.cuando(t.hasta, 'vence', 'venció'))) + ', el ' + C.fecha(t.hasta) + '.</b> ' +
          leyDe('vencido', tc.id, t).map(function (a) { return a.texto + (a.porConfirmar ? CONFIRMAR : ''); }).join(' ') + '</span></p>'
      : est.id === 'sin-firma' ? '<p class="aviso">' + C.ic('file-text', 'ic-16') + '<span><b>' + (k ? 'Falta firmarlo.' : e(P.falta[clase])) + '</b> ' +
          (k ? (puede ? 'Imprima dos copias, fírmenlas los dos y suba la foto de la suya.' : mio ? 'Lo firman usted y su empleador.' : 'Lo firman los dos y se sube la foto.')
            : puede ? 'Ármelo aquí: se llena solo con sus datos.' : 'Lo arma quien lleva al personal.') + '</span></p>'
      : est.id === 'por-vencer' ? '<p class="aviso">' + C.ic('calendar-clock', 'ic-16') + '<span><b>' + e(venceEn(C.diasHasta(t.hasta))) + ', el ' + C.fecha(t.hasta) + '.</b> ' +
          (puede ? 'Decida si lo renueva o si termina ese día.' : mio ? 'Quien lleva al personal decide si se renueva.' : '') + '</span></p>'
      : '';
    var hoja = !todo ? '<div class="tarjeta-plana">' + C.vacio({ icono: 'lock', titulo: 'El papel no está en su rol',
          texto: 'El contrato escrito y los documentos de ' + e(t.corto) + ' los ve quien lleva al personal o ve los sueldos.' }) + '</div>'
      : k ? firmaHTML(t, k, firma) + hojaHTML(t, k)
      : '<div class="tarjeta-plana">' + C.vacio({ icono: 'file-text',
          titulo: firma ? 'El contrato firmado está en su ficha' : !activo(t) ? 'No quedó guardado su contrato' : mio ? 'Su contrato todavía no está aquí'
            : clase === 'inicial' ? t.corto + ' todavía no tiene su contrato' : P.falta[clase].replace(/\.$/, ''),
          texto: firma ? 'Se guardó desde «Trabajadores».' + (puede ? ' Si quiere tenerlo aquí, listo para imprimir, ármelo con sus datos.' : '')
            : puede ? 'Se arma solo con sus datos y los de su negocio. Después lo imprime, lo firman los dos y sube la foto.' : mio ? 'Cuando lo armen, lo va a ver aquí.' : '',
          // Sin contrato firmado, el botón de armarlo ya está arriba, en el encabezado
          boton: puede && firma ? b('btn-2', 'kt-armar', 'file-text', 'Armar el contrato') : '' }) + '</div>';
    var datos = [['Tipo', e(tc.nombre)], ['Régimen', e(reg.nombre)], ['Desde', C.fecha(k ? k.desde : t.ingreso)], ['Hasta', hasta != null ? C.fecha(hasta) : 'Sin fecha de fin']];
    if (ren) datos.push(['Renovaciones', String(ren)]);
    if (activo(t)) datos.push(['Firma', !firma ? 'Falta' : (firma.fecha ? 'El ' + C.fecha(firma.fecha) : 'Sí') + (firma.enFicha ? ', en su ficha' : '')]);
    if (k && k.enviado) datos.push(['Enviado', 'Por WhatsApp, el ' + C.fecha(k.enviado.fecha)]);
    var ley = activo(t) ? leyDe('ficha', tc.id, t) : [], docs = otrosPapeles(t);
    var lado = '<section class="tarjeta bloque" aria-labelledby="t-kt-estado"><div class="bloque__enc"><h2 id="t-kt-estado">' + (mio ? 'Su contrato' : 'Su estado') + '</h2>' + C.estadoHTML(est) + '</div>' +
        '<dl class="resumen-filas resumen-izq">' + datos.map(function (d) { return '<dt>' + d[0] + '</dt><dd>' + d[1] + '</dd>'; }).join('') + '</dl></section>' +
      (ley.length ? '<section class="tarjeta bloque" aria-labelledby="t-kt-ley"><h2 id="t-kt-ley">Lo que pide la ley</h2>' + leyHTML(ley) + '</section>' : '') +
      (anteriores.length ? '<section class="tarjeta bloque" aria-labelledby="t-kt-antes"><h2 id="t-kt-antes">Contratos anteriores</h2><ul class="kt-historia">' + anteriores.map(function (x) {
        return '<li>' + C.ic('file-text', 'ic-16') + '<span><b>' + e(nombrePapel(x)) + '</b><span class="suave chico">' + periodoDe(x) + '. ' + (x.firmado ? 'Firmado el ' + C.fecha(x.firmado.fecha) : 'No se firmó') + '.</span></span>' +
          (todo ? '<button type="button" class="enlace chico" data-accion="kt-ver-papel" data-k="' + e(x.id) + '">Ver</button>' : '') + '</li>'; }).join('') + '</ul></section>' : '') +
      (todo ? '<section class="tarjeta bloque" aria-labelledby="t-kt-docs"><div class="bloque__enc"><h2 id="t-kt-docs">Otros documentos</h2>' +
          (puede ? '<button class="btn btn-2" data-accion="kt-subir" data-id="' + id + '" aria-haspopup="menu">' + C.ic('upload') + 'Subir</button>' : '') + '</div>' +
        (docs.length ? '<div class="lista-simple kt-docs">' + docs.map(function (x) {
          var d = x.d, ref = ' data-id="' + id + '" data-d="' + e(x.ref) + '"';
          return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('file-text') + '</span><span class="fila-ajuste__texto"><b>' + e(papelDef(d.tipo).nombre) + '</b><span class="suave chico">Del ' + C.fecha(d.fecha) + '</span></span>' +
            '<span class="fila-ajuste__fin"><button type="button" class="enlace chico" data-accion="kt-ver-doc"' + ref + '>Ver</button>' +
            (puede ? '<button type="button" class="enlace chico" data-accion="kt-quitar"' + ref + '>Quitar</button>' : '') + '</span></div>'; }).join('') + '</div>'
          : '<p class="suave chico">Todavía no hay papeles.' + (puede ? ' Suba su documento de identidad y sus certificados.' : '') + '</p>') +
        '<p class="campo__nota">En la maqueta el archivo es de ejemplo. Un papel que se quita no se borra: deja de valer.</p></section>' : '');
    var titulo = mio ? 'Mi contrato' : 'Contrato de ' + t.nombre;
    C.pantalla({ titulo: titulo, activo: 'contratos', html: '<div class="pagina">' +
      C.encabezado({ volver: lista ? ['contratos', 'Contratos'] : null, titulo: titulo, acciones: acciones,
        bajada: e(C.cargoDe(t)) + ' en ' + e(C.sede(t.sede).nombre) + '. ' + e(tc.nombre) + (hasta != null ? ', hasta el ' + C.fecha(hasta) : '') + '.' +
          (ficha ? ' <a href="#' + e(ficha) + '">' + (mio ? 'Ver mi ficha' : 'Ver su ficha') + '</a>' : '') }) +
      linea + '<div class="dos-col"><div class="bloque">' + hoja + '</div><aside class="bloque">' + lado + '</aside></div></div>' });
  }
  C.ruta(/^contrato-(.+)$/, function (id) {
    S();
    var mio = C.miTrabajador(), t = id === 'yo' ? mio : C.trabajador(id);
    if (!t) {
      C.pantalla({ titulo: 'Contratos', activo: 'contratos', html: '<div class="pagina">' + C.encabezado({ volver: veLista() ? ['contratos', 'Contratos'] : null, titulo: 'Contratos' }) +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'file-text', titulo: 'No encontramos ese contrato', texto: id === 'yo' ? 'Usted no está en la lista de trabajadores del negocio.' : 'Revise que el trabajador siga en su lista.' }) + '</div></div>' });
      return;
    }
    // Como la ficha en «Trabajadores»: quien ve la lista, solo a la gente de sus sedes; los demás, solo lo suyo
    if (!veA(t)) {
      C.pantallaSinPermiso(PIDE, { titulo: 'Contratos', activo: 'contratos', volver: veLista() ? ['contratos', 'Contratos'] : null,
        texto: veLista() ? 'Usted ve a las personas de sus sedes.' : mio ? 'Su contrato sí lo puede ver.' : '',
        boton: veLista() ? ['contratos', 'Ver los contratos'] : mio ? ['contrato-yo', 'Ver mi contrato'] : null });
      return;
    }
    fichaContrato(t);
  });

  /* ---------- Armar el contrato desde la plantilla ---------- */
  function causaHTML(id, sel) {
    return '<div class="campo"><label for="' + id + '">¿Por qué tiene plazo?' + CONFIRMAR + '</label><select class="control" id="' + id + '">' +
      P.causas.map(function (c) { return opt(c, c, sel); }).join('') + '</select><span class="campo__nota">Un contrato con fecha de fin dice su motivo. Revíselo con su abogado.</span></div>';
  }
  function panelArmar(t, k) {
    var s = S(), tc = C.tipoContrato(t.contrato), antes = papelesDe(t), ultimo = antes[antes.length - 1], conCausa = pideCausa(tc.id);
    // Desde cuándo rige el papel nuevo: el primero, desde que entró; el que sigue a otro, desde el día siguiente
    var desde = !ultimo ? t.ingreso : ultimo.hasta != null ? masDias(ultimo.hasta, 1) : C.ahora();
    var clase = claseNueva(t);
    C.panel({
      titulo: k ? 'Cambiar el motivo del plazo' : (P.armar[clase] || P.armar.inicial) + ' de ' + t.corto,
      html: (k ? '' : '<p class="medio">Se llena solo con los datos de ' + e(t.corto) + ' y de su negocio.</p>' +
          '<dl class="resumen-filas resumen-izq"><dt>Contrato</dt><dd>' + e(tc.nombre) + '</dd>' +
          '<dt>Rige</dt><dd>' + (t.hasta != null ? 'Del ' + C.fecha(desde) + ' al ' + C.fecha(t.hasta) : 'Desde el ' + C.fecha(desde)) + '</dd>' +
          '<dt>Puesto</dt><dd>' + e(C.cargoDe(t)) + ' en ' + e(C.sede(t.sede).nombre) + '</dd>' +
          '<dt>Sueldo</dt><dd class="num">' + C.sueldoHTML(t) + '</dd>' +
          '<dt>Régimen</dt><dd>' + e(C.regimenLaboral(t.regimen).nombre) + '</dd></dl>') +
        (conCausa ? causaHTML('kt-r-causa', k ? k.causa : P.causas[0]) : '') +
        (k ? '' : '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Si un dato está mal, cámbielo en la ficha del trabajador. Mientras el contrato no esté firmado, se actualiza solo.</span></p>'),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="kt-r-ok">' + C.ic('check') + (k ? 'Guardar' : 'Armar el contrato') + '</button>',
      alMontar: function (el) {
        el.querySelector('#kt-r-ok').addEventListener('click', function () {
          var sel = el.querySelector('#kt-r-causa'), causa = sel ? sel.value : P.causas[0];
          if (k) {
            var vieja = k.causa;
            k.causa = causa;
            C.cerrarTodo(); refrescar();
            C.aviso('Cambió el motivo del plazo en el contrato de ' + t.corto + '.', { icono: 'pencil', boton: 'Deshacer', fn: function () { k.causa = vieja; refrescar(); } });
            return;
          }
          var nuevo = { id: codigo('CT', ++s.n.c), t: t.id, tipo: tc.id, clase: clase, desde: desde, hasta: t.hasta, causa: causa, armado: C.ahora(), quien: yo(), enviado: null, firmado: null, estado: 'activo' };
          fijar(nuevo, t);
          s.contratos.push(nuevo);
          C.cerrarTodo(); refrescar();
          C.aviso('El contrato de ' + t.corto + ' quedó armado. Imprímalo y fírmenlo los dos.', { icono: 'file-text', boton: 'Deshacer', fn: function () { quitar(s.contratos, nuevo); refrescar(); } });
        });
      }
    });
  }

  /* ---------- Marcar como firmado: la foto del papel (simulada) ---------- */
  function panelFirmar(t, k) {
    var est = { foto: '' };
    C.panel({
      titulo: 'Marcar como firmado',
      html: '<p class="medio">Imprima dos copias, fírmenlas los dos y suba la foto de la suya.</p>' +
        '<div class="campo"><label for="kt-f-dia">¿Qué día se firmó?</label><input class="control control-auto" type="date" id="kt-f-dia" value="' + aISO(C.HOY) + '" max="' + aISO(C.HOY) + '">' +
          '<div id="kt-f-dia-error" class="campo__msg"></div></div>' +
        '<div class="campo"><span class="campo__rotulo">La foto del contrato firmado</span><div id="kt-f-foto"></div><div id="kt-f-foto-error" class="campo__msg"></div></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="kt-f-ok">' + C.ic('check') + 'Guardar como firmado</button>',
      alMontar: function (el) {
        var caja = el.querySelector('#kt-f-foto');
        function pintar() {
          caja.innerHTML = est.foto
            ? '<div class="tarjeta-plana"><div class="fila-ajuste"><span class="tarea__ico">' + C.ic('image') + '</span><span class="fila-ajuste__texto"><b>' + e(est.foto) + '</b><span class="suave chico">Foto de ejemplo</span></span>' +
              '<span class="fila-ajuste__fin"><button type="button" class="enlace chico" id="kt-f-quitar">Quitar</button></span></div></div>'
            : '<button type="button" class="soltar kt-soltar" id="kt-f-subir"><span class="vacio__ico">' + C.ic('camera', 'ic-28') + '</span><b>Tome o suba la foto</b><span class="medio chico">En la maqueta la foto es de ejemplo.</span></button>';
        }
        caja.addEventListener('click', function (ev) {
          if (ev.target.closest('#kt-f-subir')) { est.foto = archivoFirma(t); ponerError(el, '#kt-f-foto-error', ''); pintar(); }
          else if (ev.target.closest('#kt-f-quitar')) { est.foto = ''; pintar(); }
        });
        pintar();
        el.querySelector('#kt-f-ok').addEventListener('click', function () {
          var dia = deISO(el.querySelector('#kt-f-dia').value, '10:30');
          var mal = ponerError(el, '#kt-f-dia-error', isNaN(dia) || C.diasHasta(dia) > 0 ? 'Elija el día en que se firmó. No puede ser después de hoy.' : '');
          mal = ponerError(el, '#kt-f-foto-error', est.foto ? '' : 'Suba la foto del contrato firmado.') || mal;
          if (mal) return;
          var antes = C.copia(t), fijo = C.copia(k), dc = defContratoFicha();
          k.firmado = { fecha: dia, archivo: est.foto, quien: yo() };
          fijar(k, t);
          // La ficha del trabajador dice lo mismo: el contrato firmado queda entre sus papeles y ya no le falta la firma
          if (Array.isArray(t.docs) && dc) t.docs.push({ tipo: dc.id, archivo: est.foto, fecha: C.ahora(), quien: yo(), estado: 'activo' });
          t.faltaFirma = false;
          C.cerrarTodo(); refrescar();
          C.aviso('El contrato de ' + t.corto + ' quedó firmado, con su foto.', { icono: 'circle-check', boton: 'Deshacer', fn: function () { restaurar(k, fijo); restaurar(t, antes); refrescar(); } });
        });
      }
    });
  }

  /* ---------- Renovar un contrato con fecha de fin: el anterior queda en su historia ---------- */
  function panelRenovar(t) {
    var s = S(), tc = C.tipoContrato(t.contrato), plazos = D.plazosContrato || P.renovarMeses, ren = renovaciones(t), cadena = cadenaPlazo(t);
    if (!tc.conFin || t.hasta == null) { C.aviso('Su contrato no tiene fecha de fin: no hace falta renovarlo.', { icono: 'info' }); return; }
    var est = { plazo: String(plazos[0]) }, inicio = cadena.length ? cadena[0].desde : t.ingreso, ultimo = cadena[cadena.length - 1];
    var nueva = function (el) { return est.plazo === 'otra' ? deISO(el.querySelector('#kt-n-fecha').value, '18:00') : masMeses(t.hasta, +est.plazo); };
    C.panel({
      titulo: 'Renovar el contrato de ' + t.corto,
      html: '<p class="medio">Su contrato ' + e(minus(tc.nombre)) + ' ' + (C.diasHasta(t.hasta) < 0 ? 'venció' : 'vence') + ' el <b class="peso">' + C.fecha(t.hasta) + '</b>. ' +
          (ren ? 'Lleva ' + C.cuenta(ren, 'renovación', 'renovaciones') + '.' : 'Todavía no se ha renovado.') + '</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-kt-n">¿Hasta cuándo lo renueva?</span><div class="chips" role="group" aria-labelledby="r-kt-n" id="kt-n-plazo">' +
          plazos.map(function (m) { return '<button type="button" class="chip" aria-pressed="' + (String(m) === est.plazo) + '" data-valor="' + m + '">' + e(lapso(m)) + ' más</button>'; }).join('') +
          '<button type="button" class="chip" aria-pressed="false" data-valor="otra">Otra fecha</button></div>' +
          '<input class="control control-auto" type="date" id="kt-n-fecha" aria-label="Nueva fecha de fin" min="' + aISO(masDias(t.hasta, 1)) + '" value="' + aISO(masMeses(t.hasta, plazos[0])) + '" hidden>' +
          '<span class="campo__nota" id="kt-n-nota"></span><div id="kt-n-error" class="campo__msg"></div></div>' +
        '<div class="bloque kt-apretado"><span class="rotulo">Lo que pide la ley</span>' + leyHTML(leyDe('renovar', tc.id, t)) + '</div>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>El contrato de hoy queda guardado en «Contratos anteriores». La renovación se arma sola y falta firmarla.</span></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="kt-n-ok">' + C.ic('check') + 'Renovar</button>',
      alMontar: function (el) {
        var grupo = el.querySelector('#kt-n-plazo'), fecha = el.querySelector('#kt-n-fecha'), nota = el.querySelector('#kt-n-nota');
        function pintar() {
          grupo.querySelectorAll('[data-valor]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.valor === est.plazo)); });
          fecha.hidden = est.plazo !== 'otra';
          var f = nueva(el), total = isNaN(f) ? 0 : mesesEntre(inicio, f);
          nota.textContent = isNaN(f) ? '' : 'Termina el ' + C.fecha(f) + '. Con esta renovación suma ' + lapso(total) + ' con fecha de fin.' +
            (total > LEY.plazoMaxAnios * 12 ? ' Pasa de ' + LEY.plazoMaxAnios + ' años: consúltelo con su abogado antes de firmar.' : '');
        }
        grupo.addEventListener('click', function (ev) { var b = ev.target.closest('[data-valor]'); if (b) { est.plazo = b.dataset.valor; pintar(); if (!fecha.hidden) fecha.focus(); } });
        fecha.addEventListener('change', pintar);
        pintar();
        el.querySelector('#kt-n-ok').addEventListener('click', function () {
          var f = nueva(el);
          if (ponerError(el, '#kt-n-error', isNaN(f) || f <= t.hasta ? 'Elija un día después del ' + C.fecha(t.hasta) + '.' : '')) return;
          var antes = C.copia(t);
          var nuevo = { id: codigo('CT', ++s.n.c), t: t.id, tipo: tc.id, clase: 'renovacion', desde: deISO(aISO(masDias(t.hasta, 1)), '09:00'), hasta: f,
            causa: ultimo ? ultimo.causa : P.causas[0], armado: C.ahora(), quien: yo(), enviado: null, firmado: null, estado: 'activo' };
          fijar(nuevo, t);
          t.hasta = f;
          s.contratos.push(nuevo);
          // La ficha del trabajador dice lo mismo: la renovación queda en su historia y le falta firmarla
          if (Array.isArray(t.historial)) t.historial.push({ tipo: 'renovacion', desde: C.ahora(), anotado: C.ahora(), quien: yo(), hasta: f });
          t.faltaFirma = true;
          C.cerrarTodo(); refrescar();
          C.aviso('El contrato de ' + t.corto + ' quedó renovado hasta el ' + C.fecha(f) + '. Falta firmar la renovación.',
            { icono: 'calendar-clock', boton: 'Deshacer', fn: function () { quitar(s.contratos, nuevo); restaurar(t, antes); refrescar(); } });
        });
      }
    });
  }

  /* ---------- Pasar a un contrato sin fecha de fin ---------- */
  function panelSinFin(t) {
    var s = S(), tc = C.tipoContrato(t.contrato), sf = sinFin();
    if (!tc.conFin) { C.aviso('Su contrato ya no tiene fecha de fin.', { icono: 'info' }); return; }
    C.panel({
      titulo: 'Pasar a contrato ' + minus(sf.nombre),
      html: '<p class="medio">El contrato ' + e(minus(tc.nombre)) + ' de ' + e(t.corto) + (t.hasta != null ? ' ' + (C.diasHasta(t.hasta) < 0 ? 'venció' : 'vence') + ' el <b class="peso">' + C.fecha(t.hasta) + '</b>' : '') +
          '. Desde hoy deja de tener fecha de fin.</p>' +
        '<div class="bloque kt-apretado"><span class="rotulo">Lo que pide la ley</span>' + leyHTML(leyDe('sin-fin', sf.id, t)) + '</div>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>El contrato de hoy queda guardado en «Contratos anteriores». El nuevo se arma solo y falta firmarlo.</span></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="kt-s-ok">' + C.ic('check') + 'Pasar a ' + e(minus(sf.nombre)) + '</button>',
      alMontar: function (el) {
        el.querySelector('#kt-s-ok').addEventListener('click', function () {
          var antes = C.copia(t);
          var nuevo = { id: codigo('CT', ++s.n.c), t: t.id, tipo: sf.id, clase: 'cambio', desde: C.ahora(), hasta: null, causa: '', armado: C.ahora(), quien: yo(), enviado: null, firmado: null, estado: 'activo' };
          fijar(nuevo, t);
          if (Array.isArray(t.historial)) t.historial.push({ tipo: 'contrato', desde: C.ahora(), anotado: C.ahora(), quien: yo(), de: t.contrato, a: sf.id });
          t.contrato = sf.id; t.hasta = null;
          t.faltaFirma = true;
          s.contratos.push(nuevo);
          C.cerrarTodo(); refrescar();
          C.aviso('El contrato de ' + t.corto + ' ya no tiene fecha de fin. Falta firmar el nuevo.',
            { icono: 'file-text', boton: 'Deshacer', fn: function () { quitar(s.contratos, nuevo); restaurar(t, antes); refrescar(); } });
        });
      }
    });
  }

  /* ---------- Lo que se toca ---------- */
  function deAccion(el) { var t = C.trabajador(el.dataset.id); return t && veA(t) ? t : null; }
  function papelDe(el) { return S().contratos.find(function (k) { return k.id === el.dataset.k; }); }
  // El papel de un botón: de la ficha del trabajador («f:» y su lugar) o de los que se suben aquí (su código)
  function docDe(el) {
    var t = C.trabajador(el.dataset.id), ref = el.dataset.d || '', ficha = ref.indexOf('f:') === 0, d;
    if (!t) return null;
    d = ficha ? (Array.isArray(t.docs) ? t.docs[+ref.slice(2)] : null) : S().papeles.find(function (p) { return p.id === ref && p.t === t.id; });
    return d ? { t: t, d: d } : null;
  }
  function sinSueldos() { C.aviso('El dinero del personal lo mueve quien lleva al personal y, además, ve los sueldos.', { icono: 'lock' }); }
  Object.assign(C.acciones, {
    'kt-filtro': function (el) { (C.actual() === 'adelantos' ? vista : vistaC)[el.dataset.campo] = el.dataset.valor; refrescar(); },
    'kt-mes': function (el) { vista.mes += +el.dataset.valor; refrescar(); },
    'kt-dar-adelanto': function (el) { if (puedeDar()) panelAdelanto(el.dataset.id); else sinSueldos(); },
    'kt-dar-prestamo': function (el) { if (puedeDar()) panelPrestamo(el.dataset.id); else sinSueldos(); },
    'kt-anular': function (el) {
      if (!puedeDar()) { sinSueldos(); return; }
      var tipo = el.dataset.tipo, id = el.dataset.id;
      C.cerrarTodo(); panelAnular(tipo, id);
    },
    'kt-calendario': function (el) { panelCalendario(el.dataset.id); },
    'kt-abrir': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('contrato-' + el.dataset.id); },
    'kt-armar': function (el) { var t = deAccion(el); if (t && activo(t)) panelArmar(t); },
    'kt-firmar': function (el) { var t = deAccion(el), k = t && papelVigente(t); if (k && !estaFirmado(t, k)) panelFirmar(t, k); },
    'kt-renovar': function (el) { var t = deAccion(el); if (t && activo(t)) panelRenovar(t); },
    'kt-sin-fin': function (el) { var t = deAccion(el); if (t && activo(t)) panelSinFin(t); },
    'kt-mas': function (el) {
      var t = deAccion(el), k = t && papelVigente(t);
      if (t) C.menu(el, menuContrato(t, k, esUrgente(estadoDe(t)), estaFirmado(t, k)), 'der');
    },
    'kt-imprimir': function (el) {
      var t = deAccion(el);
      if (t && veTodo(t)) C.aviso('Se mandó a imprimir el contrato de ' + t.corto + ', en dos copias.', { icono: 'printer' });
    },
    // Nada se envía de verdad: queda anotado que se envió, y se puede deshacer
    'kt-enviar': function (el) {
      var t = deAccion(el), k = t && papelVigente(t);
      if (!k) return;
      var antes = k.enviado;
      k.enviado = { fecha: C.ahora(), quien: yo() };
      refrescar();
      C.aviso('Se abre WhatsApp con el contrato para ' + t.corto + ', al ' + t.celular + '.', { icono: 'whatsapp', boton: 'Deshacer', fn: function () { k.enviado = antes; refrescar(); } });
    },
    'kt-ver-papel': function (el) {
      var k = papelDe(el), t = k && C.trabajador(k.t);
      if (!t || !veTodo(t)) return;
      C.panel({ titulo: nombrePapel(k), html: '<p class="medio">' + periodoDe(k) + '. ' + (k.firmado ? 'Firmado el ' + C.fecha(k.firmado.fecha) + '.' : 'No se firmó.') + '</p>' + hojaHTML(t, k) });
    },
    'kt-ver-foto': function (el) {
      var k = papelDe(el), t = k && C.trabajador(k.t);
      if (!t || !k.firmado || !veTodo(t)) return;
      C.dialogo('<div class="dialogo__cuerpo"><span class="sello-ok sello-neutro">' + C.ic('image', 'ic-28') + '</span><h2 tabindex="-1">La foto del contrato firmado</h2>' +
        '<p class="medio">' + e(k.firmado.archivo) + '. Firmado el ' + C.fecha(k.firmado.fecha) + '. La subió ' + e(quien(k.firmado.quien)) + '.</p>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta la foto es de ejemplo.</span></p>' +
        '<div class="botones"><button class="btn btn-2 btn-ancho" data-accion="cerrar-capa">Cerrar</button></div></div>', 'dialogo-chico');
    },
    // Lo que también pide la ficha del trabajador (su documento de identidad, la asignación familiar) se guarda en
    // la ficha, para que «Trabajadores» lo vea; los certificados, aquí
    'kt-subir': function (el) {
      var t = deAccion(el), s = S();
      if (!t || !puedeCambiar()) return;
      var defs = defsFicha().concat(D.papelesTrabajador.filter(function (def) { return !esDeFicha(def.id); }));
      C.menu(el, defs.filter(function (def) { return !def.si || t[def.si]; }).map(function (def) {
        return { t: def.nombre, icono: 'file-text', fn: function () {
          var d = { tipo: def.id, archivo: archivoDe(t, def), fecha: C.ahora(), quien: yo(), estado: 'activo' }, lista = s.papeles;
          if (esDeFicha(def.id) && Array.isArray(t.docs)) lista = t.docs;
          else d = Object.assign({ id: codigo('DO', ++s.n.d), t: t.id }, d);
          lista.push(d); refrescar();
          C.aviso('Quedó guardado: ' + minus(def.nombre) + ' de ' + t.corto + '. En la maqueta el archivo es de ejemplo.', { icono: 'file-text', boton: 'Deshacer', fn: function () { quitar(lista, d); refrescar(); } });
        } };
      }), 'der');
    },
    'kt-ver-doc': function (el) {
      var x = docDe(el), d = x && x.d, t = x && x.t;
      if (!t || !veTodo(t)) return;
      C.dialogo('<div class="dialogo__cuerpo"><span class="sello-ok sello-neutro">' + C.ic('file-text', 'ic-28') + '</span><h2 tabindex="-1">' + e(papelDef(d.tipo).nombre) + '</h2>' +
        '<p class="medio">' + e(d.archivo) + '. De ' + e(t.nombre) + '. ' + (d.quien ? 'Lo subió ' + e(quien(d.quien)) + ' el ' : 'Del ') + C.fecha(d.fecha) + '.</p>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta el archivo es de ejemplo.</span></p>' +
        '<div class="botones"><button class="btn btn-2 btn-ancho" data-accion="cerrar-capa">Cerrar</button></div></div>', 'dialogo-chico');
    },
    // Quitar no borra: el papel deja de valer, aquí y en la ficha del trabajador
    'kt-quitar': function (el) {
      var x = docDe(el), d = x && x.d, t = x && x.t;
      if (!t || !veA(t) || !puedeCambiar()) return;
      d.estado = 'eliminado'; refrescar();
      C.aviso('Ese papel ya no vale: ' + minus(papelDef(d.tipo).nombre) + ' de ' + t.corto + '.', { icono: 'file-text', boton: 'Deshacer', fn: function () { d.estado = 'activo'; refrescar(); } });
    }
  });
})();
