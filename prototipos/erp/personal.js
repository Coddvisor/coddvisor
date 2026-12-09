/* Personal: la base que comparten Trabajadores, Asistencia, Horarios, Vacaciones y Planilla.
   Propuesta: no está en las olas 0 a 4. Aquí viven lo que manda la ley laboral (cada cifra con su
   fecha y su norma), los trabajadores de ejemplo y las funciones que usan las pantallas del personal.
   Las pantallas están en trabajadores.js, asistencia.js y planilla.js. */
(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, VERSION = 1;

  Object.assign(D, {
    /* Lo que manda la ley laboral del Perú. En el sistema real cada cifra es un parámetro legal con
       vigencia. Salen del informe de arquitectura («La planilla que más ayuda evita multas…») y
       las confirma un contador antes de pagar con ellas. */
    leyLaboral: {
      aviso: 'Las cifras de ley son de ejemplo. Su contador las confirma antes de pagar con ellas.',
      // El sueldo mínimo (RMV), con la fecha desde la que rige [año, mes (0 = enero), día]
      rmv: { soles: 1230, desde: [2026, 9, 1], norma: 'D.S. 015-2026-TR' },
      // La asignación familiar: una parte del sueldo mínimo, para quien tiene hijos menores o que estudian
      asignacionFamiliar: { pct: 0.10 },
      // Lo que el negocio aporta por la salud de cada trabajador, según el seguro de su régimen.
      // «pct»: parte del sueldo. «soles»: cuota fija al mes (por confirmar).
      salud: [
        { id: 'essalud', nombre: 'EsSalud', pct: 0.09, texto: 'El negocio aporta una parte del sueldo. No se le descuenta al trabajador.' },
        { id: 'sis', nombre: 'SIS', soles: 15, texto: 'El negocio paga una cuota fija al mes por cada trabajador.' }
      ],
      // Las pensiones: lo que se le descuenta al trabajador. En la AFP, la comisión depende de la que eligió.
      pensiones: [
        { id: 'onp', nombre: 'ONP', texto: 'El sistema público de pensiones', partes: [{ id: 'aporte', nombre: 'Aporte a la ONP', pct: 0.13 }] },
        { id: 'afp', nombre: 'AFP', texto: 'Un fondo privado de pensiones',
          partes: [{ id: 'fondo', nombre: 'Aporte a su fondo', pct: 0.10 }, { id: 'seguro', nombre: 'Seguro de la AFP', pct: 0.0137 }],
          comisiones: [
            { id: 'mixta', nombre: 'Comisión mixta', pct: 0, texto: 'Se cobra del saldo del fondo, no del sueldo.' },
            { id: 'flujo', nombre: 'Comisión sobre el sueldo', pct: 0.0155, texto: 'El porcentaje depende de la AFP del trabajador.' }] }
      ],
      // El régimen laboral de cada contrato. «vacaciones»: días al año. «gratificacion»: parte del sueldo
      // cada vez (julio y diciembre). «cts»: parte del sueldo al año. «bono»: el extra sobre la gratificación.
      regimenes: [
        { id: 'micro', nombre: 'Microempresa', corto: 'Micro', remype: true, vacaciones: 15, gratificacion: 0, cts: 0, bono: 0, salud: 'sis',
          texto: '15 días de vacaciones al año. No paga gratificaciones ni CTS.' },
        { id: 'pequena', nombre: 'Pequeña empresa', corto: 'Pequeña', remype: true, vacaciones: 15, gratificacion: 0.5, cts: 0.5, bono: 0.09, salud: 'essalud',
          texto: '15 días de vacaciones, media gratificación en julio y en diciembre, y medio sueldo de CTS al año.' },
        { id: 'general', nombre: 'Régimen general', corto: 'General', remype: false, vacaciones: 30, gratificacion: 1, cts: 1, bono: 0.09, salud: 'essalud',
          texto: '30 días de vacaciones, una gratificación en julio y otra en diciembre, y un sueldo de CTS al año.' }
      ],
      // Cuándo se paga cada cosa: [mes (0 = enero), día]
      fechas: { gratificacion: [[6, 15], [11, 15]], cts: [[4, 15], [10, 15]] },
      // Los plazos que más multas traen. «tregistroAlta»: días desde que el trabajador empieza. «tregistroBaja»: días
      // hábiles después del cese. «afpDiaHabil»: día hábil del mes siguiente. «boletaDiasHabiles»: después de pagar.
      plazos: { tregistroAlta: 0, tregistroBaja: 1, afpDiaHabil: 5, boletaDiasHabiles: 3, asistenciaAnios: 5 },
      // La jornada máxima y el refrigerio mínimo, en minutos
      jornada: { horasSemana: 48, horasDia: 8, refrigerioMin: 45 }
    },
    // Los tipos de contrato. «conFin»: lleva fecha de fin y avisa antes de vencer.
    tiposContrato: [
      { id: 'indefinido', nombre: 'Sin fecha de fin', texto: 'A plazo indeterminado: dura hasta que una de las dos partes lo termine.' },
      { id: 'plazo', nombre: 'A plazo fijo', texto: 'Tiene fecha de fin. Se renueva o termina ese día.', conFin: true },
      { id: 'parcial', nombre: 'A tiempo parcial', texto: 'Menos de cuatro horas al día en promedio.', conFin: true }
    ],
    // Con cuántos días de anticipación se avisa que un contrato a plazo fijo vence (propuesta)
    avisoFinContratoDias: 30,
    // Por qué termina un contrato. «consulte»: lo que se le dice al dueño antes de seguir.
    motivosCese: [
      { id: 'renuncia', nombre: 'Renunció' }, { id: 'fin-contrato', nombre: 'Terminó su contrato' },
      { id: 'mutuo', nombre: 'Acuerdo entre los dos' }, { id: 'prueba', nombre: 'No pasó el periodo de prueba' },
      { id: 'despido', nombre: 'Despido', consulte: 'Antes de despedir a alguien, consulte a su abogado o a su contador.' }
    ],
    // Cómo recibe su sueldo cada trabajador
    mediosSueldo: [
      { id: 'transferencia', nombre: 'Depósito en su cuenta', icono: 'landmark' }, { id: 'yape', nombre: 'Yape', icono: 'smartphone' },
      { id: 'efectivo', nombre: 'Efectivo', icono: 'banknote' }
    ],
    // Los puestos de una tienda de ropa. El dueño agrega los suyos.
    cargos: ['Encargado de tienda', 'Vendedor', 'Cajero', 'Almacenero', 'Costurero'],
    /* El personal de ejemplo. El negocio está inscrito en el REMYPE como microempresa; quien entró antes
       de esa fecha sigue en el régimen general. «id»: el de su cuenta en el sistema cuando la tiene
       («cuenta»: true); quien no usa el sistema igual marca asistencia y recibe su boleta.
       «ingreso», «hasta» y «cese»: días contados desde hoy. */
    personalEjemplo: {
      empresa: { regimen: 'micro', remype: -520 },
      trabajadores: [
        { id: 'dr', cuenta: true, nombre: 'Diego Ramos', corto: 'Diego', iniciales: 'DR', doc: '40000011', celular: '900 000 011', cargo: 'Encargado de tienda', sede: 'gam',
          ingreso: -1130, contrato: 'indefinido', regimen: 'general', sueldo: 2200, hijos: true, pension: 'afp', comision: 'mixta', cobra: 'transferencia', tregistro: 'listo' },
        { id: 'lc', cuenta: true, nombre: 'Lucía Cáceres', corto: 'Lucía', iniciales: 'LC', forma: 'a', doc: '40000012', celular: '900 000 012', cargo: 'Vendedor', sede: 'gam',
          ingreso: -95, contrato: 'plazo', hasta: 26, regimen: 'micro', sueldo: 1230, hijos: false, pension: 'onp', cobra: 'yape', tregistro: 'listo' },
        { id: 'mh', nombre: 'Milagros Huamán', corto: 'Milagros', iniciales: 'MH', forma: 'a', doc: '40000013', celular: '900 000 013', cargo: 'Vendedor', sede: 'oli',
          ingreso: -410, contrato: 'indefinido', regimen: 'micro', sueldo: 1300, hijos: true, pension: 'afp', comision: 'mixta', cobra: 'transferencia', tregistro: 'listo' },
        { id: 'af', nombre: 'Andrea Flores', corto: 'Andrea', iniciales: 'AF', forma: 'a', doc: '40000014', celular: '900 000 014', cargo: 'Cajero', sede: 'oli',
          ingreso: -160, contrato: 'plazo', hasta: 205, regimen: 'micro', sueldo: 1350, hijos: false, pension: 'onp', cobra: 'transferencia', tregistro: 'listo' },
        { id: 'cs', nombre: 'Carlos Soto', corto: 'Carlos', iniciales: 'CS', doc: '40000015', celular: '900 000 015', cargo: 'Almacenero', sede: 'gam',
          ingreso: -2, contrato: 'plazo', hasta: 88, regimen: 'micro', sueldo: 1230, hijos: false, pension: 'onp', cobra: 'efectivo', tregistro: 'pendiente' },
        { id: 'pv', cuenta: true, nombre: 'Pedro Vargas', corto: 'Pedro', iniciales: 'PV', doc: '40000016', celular: '900 000 016', cargo: 'Vendedor', sede: 'oli',
          ingreso: -300, contrato: 'plazo', regimen: 'micro', sueldo: 1230, hijos: false, pension: 'onp', cobra: 'efectivo', tregistro: 'listo',
          cese: -40, motivoCese: 'fin-contrato', bajaTregistro: 'listo' }
      ]
    }
  });
  // El sueldo es un dato sensible: lo ve quien tiene el permiso, y cada consulta queda anotada (RNF-PRI-05)
  D.datosSensibles.push({ id: 'sueldo', plural: 'Sueldos', icono: 'banknote', permiso: 'ver-sueldos', de: 'trabajador', ruta: 'personal',
    uno: 'El sueldo de {n}', todos: 'Los sueldos de todo su personal', varias: 'los sueldos de {n} personas' });

  /* ======================== El estado ======================== */
  function sembrar() {
    var P = D.personalEjemplo;
    return { v: VERSION,
      empresa: { regimen: P.empresa.regimen, remype: C.dia(P.empresa.remype, '00:00') },
      trabajadores: P.trabajadores.map(function (x) {
        return { id: x.id, cuenta: !!x.cuenta, nombre: x.nombre, corto: x.corto, iniciales: x.iniciales, forma: x.forma || '', doc: x.doc, celular: x.celular,
          cargo: x.cargo, sede: x.sede, ingreso: C.dia(x.ingreso, '09:00'), contrato: x.contrato, hasta: x.hasta != null ? C.dia(x.hasta, '18:00') : null,
          regimen: x.regimen, sueldo: x.sueldo, hijos: !!x.hijos, pension: x.pension, comision: x.comision || '', cobra: x.cobra,
          tregistro: x.tregistro, cese: x.cese != null ? C.dia(x.cese, '18:00') : null, motivoCese: x.motivoCese || '', bajaTregistro: x.bajaTregistro || '',
          situacion: x.cese != null ? 'cesado' : 'activo', estado: 'activo' };
      }) };
  }
  // El estado del personal: C.rrhh().trabajadores y C.rrhh().empresa. «Empezar de cero» lo vuelve a sembrar.
  function S() { var E = C.E; if (!E.rrhh || E.rrhh.v !== VERSION) { E.rrhh = sembrar(); C.guardar(); } return E.rrhh; }
  C.rrhh = S;

  /* ======================== Lo que preguntan las pantallas ======================== */
  var L = D.leyLaboral;
  function redondo(n) { return Math.round(n * 100) / 100; }
  // Un trabajador por su id
  C.trabajador = function (id) { return S().trabajadores.find(function (t) { return t.id === id; }); };
  // Los trabajadores que siguen en el negocio. «o.todos»: también quienes ya salieron. «o.sede»: solo los de esa sede.
  C.trabajadores = function (o) {
    o = o || {};
    return S().trabajadores.filter(function (t) { return t.estado !== 'eliminado' && (o.todos || t.situacion === 'activo') && (!o.sede || t.sede === o.sede); });
  };
  // El trabajador que es quien usa la sesión, si está en la planilla
  C.miTrabajador = function () { var t = C.trabajador(C.E.sesion.persona); return t && t.cuenta ? t : null; };
  // Las sedes cuyo personal ve quien usa la sesión: todas si su rol es de todo el negocio; si no, las suyas
  C.sedesDePersonal = function () {
    var m = C.miembro(C.E.sesion.persona), todas = D.sedes.map(function (s) { return s.id; });
    if (!m) return [];
    return C.rol(m.rol).ambito === 'negocio' || m.sedes === 'todas' ? todas : m.sedes;
  };
  // Cómo se dice el puesto de alguien: «Vendedora», «Cajera», «Encargada de tienda»
  C.cargoDe = function (t) {
    if (t.forma !== 'a') return t.cargo;
    var p = t.cargo.split(' ');
    p[0] = p[0].slice(-2) === 'or' ? p[0] + 'a' : p[0].slice(-1) === 'o' ? p[0].slice(0, -1) + 'a' : p[0];
    return p.join(' ');
  };
  C.regimenLaboral = function (id) { return L.regimenes.find(function (r) { return r.id === id; }) || L.regimenes[0]; };
  C.tipoContrato = function (id) { return D.tiposContrato.find(function (c) { return c.id === id; }) || D.tiposContrato[0]; };
  C.rmv = function () { return L.rmv.soles; };
  C.asignacionFamiliar = function () { return redondo(L.rmv.soles * L.asignacionFamiliar.pct); };
  // Lo que gana al mes antes de descuentos: su sueldo y, si le toca, la asignación familiar
  C.sueldoBruto = function (t) { return redondo(t.sueldo + (t.hijos ? C.asignacionFamiliar() : 0)); };
  // Lo que se le descuenta por su pensión: [{ id, nombre, pct, base, soles }]
  C.descuentosDe = function (t, base) {
    base = base == null ? C.sueldoBruto(t) : base;
    var p = L.pensiones.find(function (x) { return x.id === t.pension; }) || L.pensiones[0];
    var partes = p.partes.slice(), c = p.comisiones && p.comisiones.find(function (x) { return x.id === t.comision; });
    if (c && c.pct) partes.push({ id: 'comision', nombre: c.nombre, pct: c.pct });
    return partes.map(function (x) { return { id: x.id, nombre: x.nombre, pct: x.pct, base: base, soles: redondo(base * x.pct) }; });
  };
  // Lo que el negocio paga aparte por tenerlo en planilla: [{ id, nombre, pct | fijo, base, soles }]
  C.aportesDe = function (t, base) {
    base = base == null ? C.sueldoBruto(t) : base;
    var s = L.salud.find(function (x) { return x.id === C.regimenLaboral(t.regimen).salud; }) || L.salud[0];
    return [s.pct ? { id: s.id, nombre: s.nombre, pct: s.pct, base: base, soles: redondo(base * s.pct) } : { id: s.id, nombre: s.nombre, fijo: true, base: base, soles: s.soles }];
  };
  // Lo que recibe en la mano en un mes normal
  C.sueldoNeto = function (t) { return redondo(C.sueldoBruto(t) - C.descuentosDe(t).reduce(function (a, x) { return a + x.soles; }, 0)); };
  // Lo que le cuesta al negocio en un mes normal: lo que gana más los aportes
  C.costoDe = function (t) { return redondo(C.sueldoBruto(t) + C.aportesDe(t).reduce(function (a, x) { return a + x.soles; }, 0)); };
  // Quién ve los sueldos: quien tiene el permiso. Cada uno ve siempre el suyo.
  C.veSueldos = function () { return C.yoPuedo('ver-sueldos'); };
  C.veSueldoDe = function (t) { return C.veSueldos() || (!!t && t.cuenta && t.id === C.E.sesion.persona); };
  // Un monto del sueldo de alguien, o puntos si quien mira no lo puede ver
  C.sueldoHTML = function (t, soles) { return C.veSueldoDe(t) ? C.soles(soles == null ? t.sueldo : soles) : '<span class="medio" title="No está en su rol">S/ •••</span>'; };
  // Anota que se abrió el sueldo de alguien («t» vacío: una lista con todos). Mirar el propio no se anota.
  C.anotarSueldo = function (t, donde) { if (C.veSueldos() && C.anotarConsulta) C.anotarConsulta('sueldo', t ? t.id : 'todos', donde); };
  // Los avisos del personal que no pueden esperar: el T-Registro pendiente y los contratos por vencer.
  // Los usan Inicio y la lista de trabajadores. [{ id, tono, icono, titulo, texto, ruta, boton }]
  C.avisosPersonal = function () {
    var l = [], sedes = C.sedesDePersonal();
    if (!C.yoPuedo('personal')) return l;
    C.trabajadores().forEach(function (t) {
      if (sedes.indexOf(t.sede) < 0) return;
      if (t.tregistro === 'pendiente') {
        var n = -C.diasHasta(t.ingreso) - L.plazos.tregistroAlta;
        l.push({ id: 'treg-' + t.id, tono: n > 0 ? 'error' : 'aviso', icono: 'alert', titulo: 'Registre a ' + t.corto + ' en el T-Registro',
          texto: (n > 0 ? 'Debió hacerse el día que empezó, hace ' + C.cuenta(n, 'día', 'días') + '.' : 'Se hace el mismo día que empieza a trabajar.') + ' Sin ese registro hay multa.',
          ruta: 'trabajador-' + t.id, boton: 'Ver' });
      }
      var falta = t.hasta ? C.diasHasta(t.hasta) : null;
      if (falta != null && falta <= D.avisoFinContratoDias) {
        l.push({ id: 'fin-' + t.id, tono: falta < 0 ? 'error' : 'aviso', icono: 'calendar-clock', titulo: 'El contrato de ' + t.corto + ' ' + (falta < 0 ? 'venció' : 'vence pronto'),
          texto: C.cuando(t.hasta, 'Vence', 'Venció') + '. Decida si lo renueva o si termina ese día.', ruta: 'trabajador-' + t.id, boton: 'Ver' });
      }
    });
    return l;
  };
})();
