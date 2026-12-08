/* Bancos y conciliación.
   Propuesta: no está en las olas 0 a 4.
   Responde una sola pregunta: «¿Lo que dice mi banco cuadra con lo que anoté?».
   «Bancos y conciliación» muestra cada cuenta de banco y cada billetera con su saldo, hasta qué día
   está conciliada y cuánto falta cuadrar, y las conciliaciones por mes. «Conciliar» pone en dos
   columnas lo que dice el banco y lo que se anotó en Coddvisor: empareja solo lo que coincide y
   deja a la vista lo que falta, con su motivo probable y qué hacer.
   No hay otro registro de cuentas: se usan los lugares de dinero que ya existen (D.lugaresDinero).
   Lo que se anota desde aquí entra al mismo libro que los demás movimientos: E.dinero.mov, los
   cobros de la venta y los pagos de la compra. Nada se borra: separar, quitar o descartar cambia
   un estado, y una conciliación cerrada solo se reabre con un movimiento que queda anotado. */
(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e, VERSION = 1, DIA = 86400000;

  Object.assign(D, {
    bancos: {
      /* Quién entra y quién concilia, con permisos que ya existen. Entra quien ve los saldos.
         Concilia quien, además, puede sacar dinero del negocio (el mismo de D.permisosPagos.pagar). */
      permisos: { ver: { alguno: ['ver-esperado', 'ver-ganancia'] }, conciliar: 'pagar-proveedores' },
      // Qué lugares de dinero tienen afuera un extracto con el cual comparar (D.tiposLugar, ajustes.js)
      tipos: ['banco', 'billetera'],
      // Propuesta: se emparejan solos dos movimientos del mismo monto con hasta estos días de distancia
      diasCerca: 3,
      // Propuesta: dos montos «se parecen» si difieren en menos de este porcentaje o de este importe
      parecido: { pct: 0.02, monto: 10 },
      // Propuesta: una cuenta que pasa estos días sin conciliar sale en Inicio
      avisarDias: 30,
      // Una cuenta que nunca se concilió empieza por sus últimos días
      diasPrimera: 30,
      // Cuántos renglones de «Lo que cuadra» se ven antes de pedir todos
      porPagina: 6,
      // Propuesta: los formatos que se aceptarían. La maqueta no lee archivos de verdad
      formatos: [{ id: 'xlsx', t: 'hoja de cálculo (XLSX)' }, { id: 'csv', t: 'texto separado por comas (CSV)' }, { id: 'pdf', t: 'PDF del estado de cuenta' }],
      // Con estas palabras un banco suele nombrar lo que cobra por su servicio
      palabrasComision: ['comisión', 'comision', 'mantenimiento', 'portes', 'itf'],
      // El gasto con que se anota lo que cobra el banco. Va primero en la lista de gastos
      categoriaComision: 'Comisiones del banco',
      /* «¿Qué fue?»: cómo se anota lo que el banco muestra y nadie anotó. «signo»: 1 entra, -1 sale. */
      queFue: [
        { id: 'cobro', signo: 1, icono: 'arrow-down-left', t: 'El pago de un cliente', que: 'De una venta que le deben.' },
        { id: 'pase', signo: 1, icono: 'arrow-down-up', t: 'Dinero que pasé desde otro lugar', que: 'De una caja o de otra cuenta suya.' },
        { id: 'otro', signo: 1, icono: 'plus', t: 'Otra entrada', que: 'Un préstamo, intereses o una devolución.' },
        { id: 'gasto', signo: -1, icono: 'receipt', t: 'Un gasto', que: 'Una comisión del banco, un servicio o una compra chica.' },
        { id: 'pago', signo: -1, icono: 'arrow-up-right', t: 'El pago a un proveedor', que: 'De una compra que usted debe.' },
        { id: 'pase', signo: -1, icono: 'arrow-down-up', t: 'Dinero que pasé a otro lugar', que: 'A una caja o a otra cuenta suya.' },
        { id: 'otro', signo: -1, icono: 'minus', t: 'Otra salida', que: 'Un retiro suyo o la cuota de un préstamo.' }
      ],
      // Por qué se cierra dejando pendientes. «nota»: pide escribir el motivo
      motivosCierre: [
        { id: 'banco', t: 'El banco todavía no lo muestra' },
        { id: 'dato', t: 'Espero un dato para anotarlo' },
        { id: 'contador', t: 'Lo reviso con mi contador' },
        { id: 'otro', t: 'Otro motivo', nota: true }
      ],
      /* Cómo se arma el archivo de ejemplo de cada tipo de cuenta: la maqueta no lee archivos, así que
         «el banco» repite lo anotado y cambia algunos renglones para que se vean los casos.
         «textos»: cómo nombra el banco cada movimiento. «noAparece»: lo que se dice de algo anotado que
         el banco no muestra. «casos»: falta, el último cobro todavía no sale; lejos, un cobro sale
         tantos días después; distinto, al último pago el banco le suma esa comisión. «extras»: lo que
         el banco muestra y nadie anotó, tantos días antes del corte; «deuda» copia el monto que debe un
         cliente (el mayor o el menor). */
      simulacro: {
        banco: {
          pide: 'Descargue el estado de cuenta desde la web o la aplicación de su banco y súbalo aquí.',
          archivo: 'estado-de-cuenta', formato: 'xlsx',
          textos: { cobro: 'Abono recibido', devolucion: 'Devolución enviada', pago: 'Transferencia enviada', gasto: 'Cargo en cuenta', entra: 'Depósito recibido', sale: 'Retiro o transferencia enviada' },
          noAparece: 'Su banco todavía no lo muestra. Suele tardar uno o dos días.',
          casos: { falta: true, lejos: 5, distinto: 7.5 },
          extras: [{ antes: 3, texto: 'Comisión por mantenimiento de cuenta', monto: -9.5 }, { antes: 1, texto: 'Transferencia recibida', deuda: 'mayor' }]
        },
        billetera: {
          pide: 'Descargue el reporte de movimientos desde la aplicación de su billetera y súbalo aquí.',
          archivo: 'movimientos-billetera', formato: 'csv',
          textos: { cobro: 'Pago recibido', devolucion: 'Pago enviado', pago: 'Pago enviado', gasto: 'Pago enviado', entra: 'Dinero recibido', sale: 'Dinero enviado' },
          noAparece: 'No aparece en su billetera. Revise si ese pago le llegó de verdad.',
          casos: { falta: true },
          extras: [{ antes: 2, texto: 'Pago recibido por Yape', deuda: 'menor' }, { antes: 6, texto: 'Pago recibido por Plin', monto: 45 }]
        }
      },
      /* Las conciliaciones con que nace la maqueta. Los días se cuentan desde hoy. «sinDetalle»: solo
         guarda su resultado. «casos»: los del simulacro que le tocan (sin «casos», los de fábrica y sus
         extras). «cerro»: quién, qué día y a qué hora la cerró; sin «cerro», sigue abierta. */
      ejemplo: [
        { lugar: 'banco', desde: -64, hasta: -34, cerro: ['rq', -31, '10:20'], sinDetalle: true, movimientos: 61, saldo: 5480.3 },
        { lugar: 'yape', desde: -64, hasta: -34, cerro: ['rq', -31, '10:45'], sinDetalle: true, movimientos: 118, saldo: 742.6 },
        { lugar: 'banco', desde: -33, hasta: -19, subio: ['rq', -17, '09:10'], cerro: ['rq', -17, '09:25'], casos: {} },
        { lugar: 'banco', desde: -18, hasta: -12, subio: ['jq', -10, '18:30'], cerro: ['jq', -10, '18:50'], casos: { falta: true }, motivo: 'banco' },
        { lugar: 'banco', desde: -11, hasta: -1, subio: ['rq', 0, '08:40'] }
      ]
    }
  });
  var B = D.bancos, P = B.permisos;

  /* ---------- Permisos: entra quien ve los saldos, concilia quien puede sacar dinero del negocio ---------- */
  Object.assign(D.permisosRutas, {
    'bancos': { pide: P.ver, titulo: 'Bancos y conciliación', activo: 'bancos', texto: 'Aquí se ve cuánto hay en cada cuenta.', boton: ['inicio', 'Ir a Inicio'] },
    'conciliacion-': { pide: P.ver, titulo: 'Conciliación', activo: 'bancos', texto: 'Aquí se ve cuánto hay en cada cuenta.', boton: ['inicio', 'Ir a Inicio'] }
  });
  ['ba-conciliar', 'ba-hacer', 'ba-mas', 'ba-emparejar-aqui', 'ba-pendiente-quitar', 'ba-diferencia', 'ba-separar', 'ba-cerrar', 'ba-reabrir']
    .forEach(function (a) { D.permisosAcciones[a] = P.conciliar; });

  /* ---------- Ayudas ---------- */
  function redondo(n) { return Math.round(n * 100) / 100; }
  function suma(l) { return l.reduce(function (s, x) { return s + x.monto; }, 0); }
  function yo() { return C.E.sesion.persona; }
  function corto(id) { var p = C.persona(id); return p.corto || p.nombre; }
  function puedeConciliar() { return C.veSaldos() && C.cumple(P.conciliar); }
  function cuentas() { return D.lugaresDinero.filter(function (l) { return B.tipos.indexOf(l.tipo) >= 0; }); }
  function sim(l) { return B.simulacro[l.tipo] || B.simulacro[B.tipos[0]]; }
  function signo(m) { return (m < 0 ? '−' : '+') + C.soles(Math.abs(m)); }
  function montoHTML(m) { return '<b class="num nw' + (m < 0 ? '' : ' texto-ok') + '">' + signo(m) + '</b>'; }
  function dias(a, b) { return C.diasHasta(a) - C.diasHasta(b); }
  function mediodia(ms) { var d = new Date(ms); d.setHours(12, 0, 0, 0); return d.getTime(); }
  function ddmm(ms) { var d = new Date(ms); return ('0' + d.getDate()).slice(-2) + ('0' + (d.getMonth() + 1)).slice(-2); }
  function faltanTxt(n) { return n === 1 ? 'Falta 1 por cuadrar' : 'Faltan ' + C.numero(n) + ' por cuadrar'; }
  // «hoy a las 08:40», «ayer a las 18:30», «el 24/11/26»: para decir en una frase cuándo pasó algo
  function momento(ms) { var n = C.diasHasta(ms); return n === 0 ? 'hoy a las ' + C.hora(ms) : n === -1 ? 'ayer a las ' + C.hora(ms) : 'el ' + C.fecha(ms); }
  function permisoTxt(id) { var d = C.permisoDef(id); return d ? d.t : ''; }
  /* Cuánto debe un cliente es un dato delicado (RNF-PRI-05): lo ve quien tiene ese permiso y, cada vez
     que se muestra, queda anotado quién lo vio (equipo.js). Lo que el negocio debe lo ve quien ve los pagos. */
  function permisoDeuda() { var s = (D.datosSensibles || []).find(function (t) { return t.id === 'deuda'; }); return s ? s.permiso : 'ver-deudas'; }
  function veDeudas() { return C.veSensible ? C.veSensible('deuda') : C.yoPuedo(permisoDeuda()); }
  function vioDeuda(c, cliente) { if (C.anotarConsulta) C.anotarConsulta('deuda', cliente || null, 'Al conciliar ' + C.lugar(c.lugar).nombre); }
  // Una conciliación cerrada no se edita: ninguna acción la cambia mientras siga cerrada
  function editable(c) {
    if (c && c.situacion === 'abierta') return true;
    C.aviso(c ? 'Esta conciliación está cerrada: ya no se cambia.' : 'Esa conciliación ya no existe.', { icono: 'lock' });
    return false;
  }
  var fMes = new Intl.DateTimeFormat(D.idioma, { month: 'long', year: 'numeric' });
  function mes(ms) { var t = fMes.format(new Date(ms)); return t.charAt(0).toUpperCase() + t.slice(1); }
  // «del 16 al 22 de noviembre», «del 23 de noviembre al 3 de diciembre»
  function periodo(c) {
    var a = new Date(c.desde), b = new Date(c.hasta), igual = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
    return 'del ' + (igual ? a.getDate() : C.diaMes(c.desde)) + ' al ' + C.diaMes(c.hasta);
  }
  function errorEn(el, sel, txt) { el.querySelector(sel).innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : ''; return !!txt; }
  // Al emparejar, anotar o separar, la pantalla se vuelve a dibujar sin perder el lugar
  function repinta() {
    var m = document.getElementById('contenido'), y = m ? m.scrollTop : 0;
    C.resolver();
    m = document.getElementById('contenido');
    if (m) m.scrollTop = y;
  }

  /* ---------- El estado: las conciliaciones ---------- */
  function S() { var E = C.E; if (!E.bancos || E.bancos.v !== VERSION) { E.bancos = sembrar(); C.guardar(); } return E.bancos; }
  function activas(st) { return (st || S()).conc.filter(function (c) { return c.estado !== 'eliminado'; }); }
  function deCuenta(st, lugar) { return activas(st).filter(function (c) { return c.lugar === lugar; }).sort(function (a, b) { return a.hasta - b.hasta; }); }
  function ultima(st, lugar) { var l = deCuenta(st, lugar); return l[l.length - 1] || null; }
  function conc(id) { return activas().find(function (c) { return c.id === id; }) || null; }

  function linea(c, lado, id) { return (lado === 'b' ? c.banco : c.anotado).find(function (x) { return x.id === id; }); }
  function paresDe(c) { return c.pares.filter(function (p) { return p.estado !== 'eliminado'; }); }
  // Un renglón está emparejado si es uno de los dos del par o si es la diferencia que se anotó para ese par
  function parDe(c, lado, id) { return paresDe(c).find(function (p) { return p[lado] === id || (lado === 'a' && p.extra === id); }) || null; }
  function sueltos(c, lado) { return (lado === 'b' ? c.banco : c.anotado).filter(function (x) { return !parDe(c, lado, x.id); }); }
  function pendDe(c, lado, id) { return c.pend.find(function (p) { return p.estado !== 'eliminado' && p.lado === lado && p.item === id; }) || null; }
  function pendientes(c) { return c.pend.filter(function (p) { return p.estado !== 'eliminado' && !parDe(c, p.lado, p.item); }); }
  // Lo que un par deja sin explicar: cero si los montos son iguales o si la diferencia ya se anotó
  function difPar(c, p) {
    var d = linea(c, 'b', p.b).monto - linea(c, 'a', p.a).monto;
    if (p.extra) d -= linea(c, 'a', p.extra).monto;
    return redondo(d);
  }
  /* Las tres cifras de arriba. La diferencia es el saldo del banco menos el de Coddvisor, y siempre es
     igual a lo que falta cuadrar: lo que el banco muestra de más, menos lo anotado de más. */
  function resumen(c) {
    if (c.sinDetalle) return { cuadran: c.movimientos, difs: 0, sueltos: 0, pendientes: c.cierre ? c.cierre.pendientes : 0, faltan: 0, saldoCodd: c.saldoAnotado, dif: redondo(c.saldoBanco - c.saldoAnotado) };
    var pares = paresDe(c), difs = pares.filter(function (p) { return difPar(c, p) !== 0; }).length;
    var n = sueltos(c, 'b').length + sueltos(c, 'a').length, pen = pendientes(c).length;
    var saldoCodd = redondo(c.saldoAnotado + suma(c.anotado.filter(function (a) { return a.nuevo; })));
    return { cuadran: pares.length - difs, difs: difs, sueltos: n, pendientes: pen, faltan: n - pen + difs, saldoCodd: saldoCodd, dif: redondo(c.saldoBanco - saldoCodd) };
  }

  /* ---------- Armar una conciliación: el extracto de ejemplo y lo que se empareja solo ---------- */
  // El número de operación que pone el banco. No repite uno que ya esté en un cobro ni en otro extracto (RF-VEN-06)
  function operacion(fecha, i, usadas) {
    var n = 100000 + ((Math.floor(fecha / DIA) * 37 + i * 7919) % 900000);
    while (usadas[n]) n = n >= 999999 ? 100000 : n + 1;
    usadas[n] = true;
    return String(n);
  }
  function opsUsadas(st) {
    var u = {};
    C.E.ventas.forEach(function (v) { (v.cobros || []).forEach(function (k) { if (k.operacion) u[+k.operacion] = true; }); });
    activas(st).forEach(function (c) { c.banco.forEach(function (b) { if (b.op) u[+b.op] = true; }); });
    return u;
  }
  // Cuánto había en Coddvisor al terminar ese día: el saldo de hoy sin lo que se movió después
  function saldoAl(lugar, hasta) {
    var despues = C.movimientosDinero(hasta + 1).filter(function (m) { return m.lugar === lugar && m.fecha < C.HOY; }).reduce(function (s, m) { return s + m.monto; }, 0);
    return redondo((C.lugar(lugar).saldo || 0) - despues);
  }
  function deudaDeEjemplo(cual, evita) {
    var l = C.E.ventas.filter(function (v) { var d = C.porCobrar(v); return d > 0 && evita.indexOf(d) < 0; }).sort(function (x, y) { return C.porCobrar(x) - C.porCobrar(y); });
    return l.length ? (cual === 'mayor' ? l[l.length - 1] : l[0]) : null;
  }
  // Se emparejan solos el mismo monto y una fecha cercana. Lo que venía pendiente se empareja sin mirar la fecha
  function emparejarSolos(c, fecha) {
    var usados = {};
    c.banco.forEach(function (b) {
      if (parDe(c, 'b', b.id)) return;
      var mejor = null, dist = Infinity;
      c.anotado.forEach(function (a) {
        if (usados[a.id] || a.monto !== b.monto || parDe(c, 'a', a.id)) return;
        var d = Math.abs(dias(a.fecha, b.fecha));
        if (!a.viene && !b.viene && d > B.diasCerca) return;
        if (d < dist) { dist = d; mejor = a; }
      });
      if (!mejor) return;
      usados[mejor.id] = true;
      c.pares.push({ id: 'p' + (c.pares.length + 1), b: b.id, a: mejor.id, como: 'solo', estado: 'activo', quien: null, fecha: fecha });
    });
  }
  /* Arma la conciliación de una cuenta sin guardarla. Su periodo empieza donde terminó la anterior y
     llega hasta ayer. De Coddvisor toma lo anotado en ese periodo; del «banco», el archivo de ejemplo. */
  function armar(st, lugarId, o) {
    o = o || {};
    var l = C.lugar(lugarId), s = sim(l), previa = ultima(st, lugarId);
    var hasta = o.hasta || C.dia(-1, '23:59');
    var desde = o.desde || (previa ? previa.hasta + 60000 : C.dia(-B.diasPrimera, '00:00'));
    var casos = o.casos || s.casos, extras = o.casos ? [] : s.extras;
    var na = 0, nb = 0, banco = [], anotado = [];
    // Lo que quedó pendiente al cerrar la anterior viene a esta
    if (previa && previa.situacion === 'cerrada') pendientes(previa).forEach(function (p) {
      var x = linea(previa, p.lado, p.item);
      if (!x) return;
      if (p.lado === 'b') banco.push({ id: 'b' + (++nb), fecha: x.fecha, texto: x.texto, monto: x.monto, op: x.op, viene: previa.id });
      else anotado.push({ id: 'a' + (++na), fecha: x.fecha, texto: x.texto, sub: x.sub, monto: x.monto, tipo: x.tipo, ruta: x.ruta, viene: previa.id });
    });
    // Lo que se anotó desde una conciliación ya está en el extracto de esa: no se compara otra vez
    var yaVistos = {};
    activas(st).forEach(function (c) { if (c.lugar === lugarId) c.anotado.forEach(function (a) { if (a.nuevo) yaVistos[a.fecha + '|' + a.monto] = true; }); });
    C.movimientosDinero(desde).filter(function (m) { return m.lugar === lugarId && m.fecha <= hasta && redondo(m.monto) !== 0 && !yaVistos[m.fecha + '|' + redondo(m.monto)]; })
      .reverse().forEach(function (m) { anotado.push({ id: 'a' + (++na), fecha: m.fecha, texto: m.texto, sub: m.sub || '', monto: redondo(m.monto), tipo: m.tipo, ruta: m.ruta || '' }); });
    // Los casos del simulacro se eligen por regla, no por un movimiento escrito a mano
    var propios = anotado.filter(function (a) { return !a.viene; });
    var cobros = propios.filter(function (a) { return a.tipo === 'cobro' && a.monto > 0; }), pagos = propios.filter(function (a) { return a.tipo === 'pago' && a.monto < 0; });
    var falta = casos.falta && cobros.length ? cobros[cobros.length - 1] : null;
    var lejos = casos.lejos ? cobros.filter(function (a) {
      return a !== falta && a.fecha <= hasta - (casos.lejos + 1) * DIA && propios.filter(function (x) { return x.monto === a.monto; }).length === 1;
    }).sort(function (x, y) { return y.monto - x.monto; })[0] : null;
    var distinto = casos.distinto && pagos.length ? pagos[pagos.length - 1] : null;
    var usadas = opsUsadas(st);
    var enBanco = function (fecha, texto, monto) { nb++; banco.push({ id: 'b' + nb, fecha: mediodia(Math.max(fecha, desde)), texto: texto, monto: redondo(monto), op: operacion(fecha, nb, usadas) }); };
    anotado.forEach(function (a) {
      if (a === falta) return;
      var t = s.textos[a.tipo] || s.textos[a.monto > 0 ? 'entra' : 'sale'];
      enBanco(a.viene ? desde : a.fecha + (a === lejos ? casos.lejos * DIA : 0), t, a.monto - (a === distinto ? casos.distinto : 0));
    });
    var montos = anotado.map(function (a) { return a.monto; });
    extras.forEach(function (x) {
      var m = x.monto;
      if (x.deuda) { var v = deudaDeEjemplo(x.deuda, montos); if (!v) return; m = C.porCobrar(v); }
      enBanco(hasta - x.antes * DIA, x.texto, m);
    });
    banco.sort(function (x, y) { return x.fecha - y.fecha; });
    var subio = { quien: o.quien || yo(), fecha: o.fecha || C.ahora() };
    var c = { id: 'c' + (st.n + 1), estado: 'activo', lugar: lugarId, desde: desde, hasta: hasta,
      archivo: { nombre: s.archivo + '-' + ddmm(desde) + '-' + ddmm(hasta) + '.' + s.formato, formato: s.formato, filas: banco.filter(function (b) { return !b.viene; }).length },
      subio: subio, banco: banco, anotado: anotado, pares: [], pend: [], noSon: [], situacion: 'abierta', cierre: null, historial: [] };
    emparejarSolos(c, subio.fecha);
    c.solos = c.pares.length;
    c.saldoAnotado = saldoAl(lugarId, hasta);
    c.saldoBanco = redondo(c.saldoAnotado + suma(banco) - suma(anotado));
    c.historial.push({ fecha: subio.fecha, quien: subio.quien, texto: 'Subió el extracto ' + c.archivo.nombre + '. De ' + C.cuenta(banco.length, 'movimiento', 'movimientos') + ', ' + (c.solos === 1 ? '1 se emparejó solo' : c.solos + ' se emparejaron solos') + '.' });
    return c;
  }
  function motivoCierre(k) { var m = B.motivosCierre.find(function (x) { return x.id === k.motivo; }); return (m && !m.nota ? m.t : '') + (k.nota ? (m && !m.nota ? ': ' : '') + k.nota : '') || (m ? m.t : ''); }
  // Cerrar: lo que no cuadró queda pendiente y pasa a la próxima conciliación de esa cuenta
  function cerrar(c, o) {
    var r = resumen(c);
    ['b', 'a'].forEach(function (lado) {
      sueltos(c, lado).forEach(function (x) { if (!pendDe(c, lado, x.id)) c.pend.push({ lado: lado, item: x.id, estado: 'activo', quien: o.quien, fecha: o.fecha, alCerrar: true }); });
    });
    var n = pendientes(c).length;
    c.situacion = 'cerrada';
    c.cierre = { quien: o.quien, fecha: o.fecha, dif: r.dif, pendientes: n, motivo: o.motivo || '', nota: o.nota || '' };
    c.historial.push({ fecha: o.fecha, quien: o.quien, texto: n ? 'Cerró con ' + C.cuenta(n, 'pendiente', 'pendientes') + '. Motivo: ' + motivoCierre(c.cierre) + '.' : 'Cerró la conciliación: todo cuadró.' });
  }
  function sembrar() {
    var st = { v: VERSION, n: 0, conc: [] };
    B.ejemplo.forEach(function (x) {
      if (!D.lugaresDinero.some(function (l) { return l.id === x.lugar; })) return;
      var desde = C.dia(x.desde, '00:00'), hasta = C.dia(x.hasta, '23:59'), c;
      if (x.sinDetalle) {
        var f = C.dia(x.cerro[1], x.cerro[2]), s = sim(C.lugar(x.lugar));
        c = { id: 'c' + (st.n + 1), estado: 'activo', lugar: x.lugar, desde: desde, hasta: hasta, sinDetalle: true, movimientos: x.movimientos,
          archivo: { nombre: s.archivo + '-' + ddmm(desde) + '-' + ddmm(hasta) + '.' + s.formato, formato: s.formato, filas: x.movimientos },
          subio: { quien: x.cerro[0], fecha: f }, banco: [], anotado: [], pares: [], pend: [], noSon: [], saldoBanco: x.saldo, saldoAnotado: x.saldo,
          situacion: 'cerrada', cierre: { quien: x.cerro[0], fecha: f, dif: 0, pendientes: 0, motivo: '', nota: '' },
          historial: [{ fecha: f, quien: x.cerro[0], texto: 'Cerró la conciliación: todo cuadró.' }] };
      } else {
        c = armar(st, x.lugar, { desde: desde, hasta: hasta, casos: x.casos, quien: x.subio[0], fecha: C.dia(x.subio[1], x.subio[2]) });
        if (x.cerro) cerrar(c, { quien: x.cerro[0], fecha: C.dia(x.cerro[1], x.cerro[2]), motivo: x.motivo });
      }
      st.n++; st.conc.push(c);
    });
    return st;
  }
  C.bancos = S;

  /* ---------- Cómo está cada cuenta ---------- */
  function estadoCuenta(st, l) {
    var todas = deCuenta(st, l.id), ab = todas.find(function (c) { return c.situacion === 'abierta'; }) || null;
    var cerradas = todas.filter(function (c) { return c.situacion === 'cerrada'; }), ult = cerradas[cerradas.length - 1] || null;
    var desde = ult ? ult.hasta + 1 : C.dia(-B.diasPrimera, '00:00'), ayer = C.dia(-1, '23:59');
    var movs = ab ? 0 : C.movimientosDinero(desde).filter(function (m) { return m.lugar === l.id && m.fecha <= ayer; }).length;
    var sin = ult ? -C.diasHasta(ult.hasta) : null;
    return { abierta: ab, ultima: ult, res: ab ? resumen(ab) : null, movs: movs, dias: sin,
      alDia: !ab && !!ult && sin <= 1, atrasada: !ab && (ult ? sin > B.avisarDias : movs > 0) };
  }
  function estadoDe(x) {
    if (x.abierta) return x.res.faltan ? { t: 'En curso: ' + faltanTxt(x.res.faltan).toLowerCase(), tono: 'aviso', ic: 'clock' } : { t: 'En curso: lista para cerrar', tono: 'ok', ic: 'circle-check' };
    if (x.alDia) return { t: 'Al día', tono: 'ok', ic: 'circle-check' };
    if (x.atrasada) return { t: x.ultima ? x.dias + ' días sin conciliar' : 'Nunca se concilió', tono: 'aviso', ic: 'alert' };
    return { t: x.movs ? C.cuenta(x.movs, 'movimiento', 'movimientos') + ' por conciliar' : 'Sin movimientos por conciliar', tono: 'neutro', ic: 'clock' };
  }
  function estadoConc(c) {
    var r = resumen(c);
    if (c.situacion === 'abierta') return r.faltan ? { t: 'En curso: ' + faltanTxt(r.faltan).toLowerCase(), tono: 'aviso', ic: 'clock' } : { t: 'En curso: lista para cerrar', tono: 'ok', ic: 'circle-check' };
    return c.cierre.pendientes ? { t: 'Cerrada con ' + C.cuenta(c.cierre.pendientes, 'pendiente', 'pendientes'), tono: 'aviso', ic: 'clock' } : { t: 'Cuadró', tono: 'ok', ic: 'circle-check' };
  }
  function notaLectura() {
    var d = C.permisoDef(P.conciliar);
    return '<p class="aviso info">' + C.ic('eye', 'ic-16') + '<span>Usted puede ver las conciliaciones. Las hace quien tiene el permiso «' + e(d ? d.t : '') + '».</span></p>';
  }

  /* ---------- Pantalla: Bancos y conciliación ----------
     Propuesta: no está en las olas 0 a 4. Dibuja cada cuenta de banco y cada billetera con su saldo
     en Coddvisor, hasta qué día está conciliada y cuánto falta cuadrar, y las conciliaciones por mes. */
  C.ruta('bancos', function () {
    if (!C.veSaldos()) { C.pantallaSinPermiso(P.ver, D.permisosRutas.bancos); return; }
    var st = S(), puede = puedeConciliar(), ls = cuentas(), lista = activas(st).slice().sort(function (a, b) { return b.hasta - a.hasta || b.subio.fecha - a.subio.fecha; });
    var porConciliar = ls.filter(function (l) { return !estadoCuenta(st, l).alDia; });
    var enc = C.encabezado({ titulo: 'Bancos y conciliación',
      acciones: puede && porConciliar.length ? '<button class="btn btn-principal" data-accion="ba-conciliar" aria-haspopup="menu">' + C.ic('upload') + 'Conciliar</button>' : '',
      bajada: '¿Lo que dice su banco cuadra con lo que anotó? <span class="etiqueta">Propuesta</span>' });
    var html;
    if (!ls.length) {
      var ajustes = C.existeRuta('ajustes-dinero') && !C.rutaSinPermiso('ajustes-dinero');
      html = '<div class="tarjeta-plana">' + C.vacio({ icono: 'landmark', titulo: 'Todavía no tiene cuentas ni billeteras',
        texto: 'Agregue su cuenta de banco o su billetera y aquí verá si cuadran con lo que anota.',
        boton: ajustes ? '<a class="btn btn-2" href="#ajustes-dinero">' + C.ic('plus') + 'Agregar una cuenta</a>' : '' }) + '</div>';
    } else {
      var grupos = [];
      lista.forEach(function (c) { var m = mes(c.hasta), g = grupos[grupos.length - 1]; if (!g || g.mes !== m) grupos.push(g = { mes: m, l: [] }); g.l.push(c); });
      html = (puede ? '' : notaLectura()) +
        '<div class="lugares">' + ls.map(function (l) {
          var x = estadoCuenta(st, l);
          var boton = x.abierta ? '<a class="btn btn-2" href="#conciliacion-' + e(x.abierta.id) + '">' + C.ic(puede ? 'link' : 'eye') + (puede ? 'Seguir conciliando' : 'Ver la conciliación') + '</a>'
            : puede && !x.alDia ? '<button class="btn btn-2" data-accion="ba-conciliar" data-id="' + e(l.id) + '">' + C.ic('upload') + 'Conciliar</button>' : '';
          return '<section class="tarjeta lugar ba-cuenta" data-cuenta="' + e(l.id) + '"><div class="lugar__cab"><span class="tarea__ico">' + C.ic(l.icono) + '</span>' +
            '<span class="ba-cuenta__nombre"><span class="lugar__nombre">' + e(l.nombre) + '</span>' + (l.detalle ? '<span class="suave chico">' + e(l.detalle) + '</span>' : '') + '</span></div>' +
            '<span class="rotulo">Saldo en Coddvisor</span><b class="lugar__saldo num">' + C.soles(C.saldoLugar(l.id)) + '</b>' +
            '<span class="medio chico">' + (x.ultima ? 'Conciliada hasta el ' + C.diaMes(x.ultima.hasta) : 'Todavía no se concilió') + '</span>' +
            C.estadoHTML(estadoDe(x)) +
            (x.atrasada && x.movs ? '<span class="suave chico">' + C.cuenta(x.movs, 'movimiento', 'movimientos') + ' por conciliar</span>' : '') + boton + '</section>';
        }).join('') + '</div>' +
        '<section class="bloque" aria-labelledby="ba-t-hechas"><div class="bloque__enc"><h2 id="ba-t-hechas">Conciliaciones</h2><span class="suave chico">Por mes, de la más nueva a la más antigua</span></div>' +
        (grupos.length ? grupos.map(function (g) {
          return '<div class="bloque ba-mes"><h3 class="rotulo">' + e(g.mes) + '</h3><div class="tabla-caja lista-simple">' + g.l.map(function (c) {
            var l = C.lugar(c.lugar), n = c.sinDetalle ? c.movimientos : c.banco.length;
            var sub = c.situacion === 'abierta' ? corto(c.subio.quien) + ' subió el extracto ' + momento(c.subio.fecha) : corto(c.cierre.quien) + ' la cerró ' + momento(c.cierre.fecha);
            return '<a class="fila-ajuste fila-enlace-bloque" href="#conciliacion-' + e(c.id) + '"><span class="tarea__ico">' + C.ic(l.icono) + '</span>' +
              '<span class="fila-ajuste__texto"><b>' + e(l.nombre) + ', ' + periodo(c) + '</b><span class="suave chico">' + e(sub) + '. ' + C.cuenta(n, 'movimiento', 'movimientos') + '</span></span>' +
              '<span class="fila-ajuste__fin">' + C.estadoHTML(estadoConc(c)) + C.ic('chevron-right', 'ic-16') + '</span></a>';
          }).join('') + '</div></div>';
        }).join('') : '<div class="tarjeta-plana">' + C.vacio({ icono: 'landmark', titulo: 'Todavía no hizo ninguna conciliación',
          texto: 'Suba el extracto de su banco y le decimos qué cuadra y qué falta.',
          boton: puede ? '<button class="btn btn-2" data-accion="ba-conciliar">' + C.ic('upload') + 'Conciliar</button>' : '' }) + '</div>') +
        '</section>';
    }
    C.pantalla({ titulo: 'Bancos y conciliación', activo: 'bancos', html: '<div class="pagina">' + enc + html + '</div>' });
  });

  /* ---------- Lo que falta: por qué puede ser y qué hacer ---------- */
  // Lo que se ve de una conciliación mientras está abierta en pantalla: no se guarda
  var vista = { id: null, tab: 'b', elige: null, todos: false };

  /* Mira lo que quedó sin pareja y propone. Mismo monto con fechas lejanas: «Emparejar con ese».
     Monto parecido en fechas cercanas: van juntos a «Monto distinto». Lo demás queda en su columna. */
  function analizar(c) {
    var sb = sueltos(c, 'b'), sa = sueltos(c, 'a'), usados = {}, distintos = [], mot = { b: {}, a: {} };
    var noSon = function (b, a) { return c.noSon.some(function (x) { return x.b === b.id && x.a === a.id; }); };
    sb.forEach(function (b) {
      var a = sa.filter(function (x) { return !usados[x.id] && x.monto === b.monto && !noSon(b, x); })
        .sort(function (x, y) { return Math.abs(dias(x.fecha, b.fecha)) - Math.abs(dias(y.fecha, b.fecha)); })[0];
      if (!a) return;
      usados[a.id] = usados[b.id] = true;
      var n = dias(b.fecha, a.fecha);
      mot.b[b.id] = { t: 'Usted anotó el mismo monto ' + (n ? C.cuenta(Math.abs(n), 'día', 'días') + (n > 0 ? ' antes' : ' después') : 'ese día') + ': ' + a.texto + '.', boton: 'Emparejar con ese', icono: 'link', con: a.id };
      mot.a[a.id] = { t: 'Su ' + (C.lugar(c.lugar).tipo === 'banco' ? 'banco' : 'billetera') + ' muestra el mismo monto el ' + C.fecha(b.fecha) + '.', boton: 'Emparejar con ese', icono: 'link', con: b.id };
    });
    // Mientras se empareja a mano, todo queda en su columna para poder elegirlo
    if (!vista.elige || vista.id !== c.id) sb.forEach(function (b) {
      if (usados[b.id]) return;
      var a = sa.filter(function (x) {
        return !usados[x.id] && (x.monto > 0) === (b.monto > 0) && Math.abs(dias(x.fecha, b.fecha)) <= B.diasCerca && !noSon(b, x) &&
          Math.abs(x.monto - b.monto) <= Math.max(B.parecido.monto, Math.abs(x.monto) * B.parecido.pct);
      }).sort(function (x, y) { return Math.abs(x.monto - b.monto) - Math.abs(y.monto - b.monto); })[0];
      if (!a) return;
      usados[a.id] = usados[b.id] = true;
      distintos.push({ b: b, a: a, par: null });
    });
    var juntos = distintos.slice();
    paresDe(c).forEach(function (p) { if (difPar(c, p) !== 0) distintos.push({ b: linea(c, 'b', p.b), a: linea(c, 'a', p.a), par: p }); });
    return { distintos: distintos, mot: mot,
      b: sb.filter(function (x) { return !juntos.some(function (d) { return d.b === x; }); }),
      a: sa.filter(function (x) { return !juntos.some(function (d) { return d.a === x; }); }) };
  }
  // El motivo probable de un renglón sin pareja y lo que se propone hacer, en palabras del dueño
  function motivoDe(c, lado, x, an) {
    var m = an.mot[lado][x.id];
    if (m) return m;
    if (lado === 'a') return { t: sim(C.lugar(c.lugar)).noAparece, boton: 'Dejar pendiente', icono: 'clock', pendiente: true };
    var txt = x.texto.toLowerCase();
    if (x.monto < 0 && B.palabrasComision.some(function (p) { return txt.indexOf(p) >= 0; })) return { t: 'Parece algo que le cobra su banco.', boton: 'Anotar como gasto', icono: 'receipt', que: 'gasto' };
    if (x.monto > 0) {
      var v = veDeudas() ? C.E.ventas.find(function (y) { return C.porCobrar(y) === x.monto; }) : null;
      if (v) {
        vioDeuda(c, v.cliente);
        return { t: 'Es lo mismo que le debe ' + C.cliente(v.cliente).nombre + ' por ' + v.id + '.', boton: 'Anotar el cobro', icono: 'arrow-down-left', que: 'cobro', ref: v.id };
      }
      return { t: 'Entró dinero y nadie lo anotó.', boton: 'Anotar', icono: 'pencil' };
    }
    var k = C.vePagos() ? C.E.compras.find(function (y) { return C.porPagar(y) === -x.monto; }) : null;
    if (k) return { t: 'Es lo mismo que usted le debe a ' + C.proveedor(k.prov).nombre + ' por ' + k.serie + '.', boton: 'Anotar el pago', icono: 'arrow-up-right', que: 'pago', ref: k.id };
    return { t: 'Salió dinero y nadie lo anotó.', boton: 'Anotar', icono: 'pencil' };
  }
  function subDe(lado, x) { return C.fecha(x.fecha) + (lado === 'b' ? (x.op ? ', operación ' + x.op : '') : (x.sub ? ', ' + x.sub : '')); }
  function lineaHTML(c, lado, x, an, puede) {
    var p = pendDe(c, lado, x.id), m = motivoDe(c, lado, x, an), el = vista.elige;
    var elegida = el && el.lado === lado && el.id === x.id, otra = el && el.lado !== lado, datos = ' data-lado="' + lado + '" data-id="' + e(x.id) + '"';
    var acciones = '';
    if (c.situacion === 'abierta' && puede) {
      if (otra) acciones = '<button class="btn btn-2" data-accion="ba-emparejar-aqui"' + datos + '>' + C.ic('link') + 'Emparejar con este</button>';
      else if (elegida) acciones = '<button class="btn btn-2" data-accion="ba-elegir-cancelar">' + C.ic('x') + 'Cancelar</button>';
      else if (!el) acciones = (p ? '<button class="btn btn-2" data-accion="ba-pendiente-quitar"' + datos + '>' + C.ic('undo') + 'Quitar de pendientes</button>'
          : '<button class="btn btn-2" data-accion="ba-hacer"' + datos + '>' + C.ic(m.icono) + e(m.boton) + '</button>') +
        '<button class="btn-ico btn-mas" data-accion="ba-mas"' + datos + ' aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>';
    }
    return '<div class="ba-linea' + (elegida ? ' ba-linea--elegida' : '') + '" data-linea="' + lado + '-' + e(x.id) + '">' +
      '<div class="ba-linea__cab"><span class="ba-linea__texto"><b>' + C.sinCorte(e(x.texto)) + '</b><span class="suave chico">' + e(subDe(lado, x)) + '</span></span>' + montoHTML(x.monto) + '</div>' +
      '<p class="ba-linea__motivo chico medio">' + (p ? '<span class="etiqueta aviso">Pendiente</span> ' : '') + (x.viene ? 'Viene de la conciliación anterior. ' : '') + C.sinCorte(e(m.t)) + '</p>' +
      (acciones ? '<div class="ba-linea__acciones">' + acciones + '</div>' : '') + '</div>';
  }
  // Lo que dice la diferencia entre lo del banco y lo anotado, sin signos que descifrar
  function difTxt(b, a) {
    var d = redondo(b.monto - a.monto), cuanto = C.soles(Math.abs(d));
    if (b.monto < 0) return 'Su banco sacó ' + cuanto + (d < 0 ? ' más' : ' menos') + ' de lo que usted anotó.';
    return 'A su banco entró ' + cuanto + (d > 0 ? ' más' : ' menos') + ' de lo que usted anotó.';
  }
  function distintoHTML(c, d, puede) {
    var lado = function (rotulo, l, x) {
      return '<div class="ba-distinto__lado"><span class="rotulo">' + rotulo + '</span><b>' + C.sinCorte(e(x.texto)) + '</b><span class="suave chico">' + e(subDe(l, x)) + '</span>' + montoHTML(x.monto) + '</div>';
    };
    var datos = ' data-b="' + e(d.b.id) + '" data-a="' + e(d.a.id) + '"' + (d.par ? ' data-par="' + e(d.par.id) + '"' : '');
    return '<div class="ba-distinto" data-distinto="' + e(d.b.id) + '">' +
      '<div class="ba-distinto__lados">' + lado('Su extracto', 'b', d.b) + lado('Coddvisor', 'a', d.a) + '</div>' +
      '<p class="chico medio">' + e(difTxt(d.b, d.a)) + (d.par ? ' Usted los emparejó a mano.' : d.b.monto < d.a.monto ? ' Puede ser una comisión.' : '') + '</p>' +
      (c.situacion === 'abierta' && puede && !vista.elige ? '<div class="ba-linea__acciones"><button class="btn btn-2" data-accion="ba-diferencia"' + datos + '>' + C.ic('search') + 'Ver la diferencia</button>' +
        (d.par ? '<button class="btn btn-2" data-accion="ba-separar" data-par="' + e(d.par.id) + '">' + C.ic('scissors') + 'Separar</button>' : '') + '</div>' : '') + '</div>';
  }
  function parHTML(c, p, puede) {
    var b = linea(c, 'b', p.b), a = linea(c, 'a', p.a), x = p.extra ? linea(c, 'a', p.extra) : null;
    var como = p.como === 'mano' ? '<span class="etiqueta">A mano</span>' : p.como === 'anotado' ? '<span class="etiqueta">Lo anotó aquí</span>' : a.viene ? '<span class="etiqueta">Venía pendiente</span>' : '';
    // Lo que se anotó desde aquí ya está en el libro: no se separa, se corrige en su documento
    var separa = c.situacion === 'abierta' && puede && p.como !== 'anotado' && !p.extra;
    return '<div class="ba-par" data-par="' + e(p.id) + '">' +
      '<span class="ba-par__lado ba-par__b"><b>' + e(b.texto) + '</b><span class="suave chico">' + e(subDe('b', b)) + '</span></span>' +
      '<span class="ba-par__lado ba-par__a"><b>' + C.sinCorte(e(a.texto)) + '</b><span class="suave chico">' + e(subDe('a', a)) + (x ? '. Más ' + e(x.texto.charAt(0).toLowerCase() + x.texto.slice(1)) + ', ' + signo(x.monto) : '') + '</span></span>' +
      '<span class="ba-par__monto">' + montoHTML(b.monto) + '</span>' +
      '<span class="ba-par__fin">' + como + (separa ? '<button class="enlace chico" data-accion="ba-separar" data-par="' + e(p.id) + '">Separar</button>' : '') + '</span></div>';
  }

  /* ---------- Pantalla: una conciliación ----------
     Propuesta: no está en las olas 0 a 4. Arriba, siempre, el saldo del banco, el de Coddvisor y la
     diferencia. Debajo, lo que falta en dos columnas (en el celular, una lista con pestañas), lo que
     tiene monto distinto, lo que cuadra y lo que pasó. Cerrada, solo se lee. */
  C.ruta(/^conciliacion-(.+)$/, function (id) {
    if (!C.veSaldos()) { C.pantallaSinPermiso(P.ver, D.permisosRutas['conciliacion-']); return; }
    var c = conc(id);
    if (!c) {
      C.pantalla({ titulo: 'Conciliación', activo: 'bancos', html: '<div class="pagina">' + C.encabezado({ volver: ['bancos', 'Bancos y conciliación'], titulo: 'Conciliación' }) +
        '<div class="tarjeta-plana">' + C.vacio({ icono: 'landmark', titulo: 'Esa conciliación no existe', texto: 'Puede que se haya deshecho.', boton: '<a class="btn btn-2" href="#bancos">Ver las conciliaciones</a>' }) + '</div></div>' });
      return;
    }
    if (vista.id !== id) vista = { id: id, tab: 'b', elige: null, todos: false };
    var st = S(), l = C.lugar(c.lugar), puede = puedeConciliar(), abierta = c.situacion === 'abierta', r = resumen(c), k = c.cierre;
    var ult = ultima(st, c.lugar), esUltima = ult === c, afuera = l.tipo === 'banco' ? 'banco' : 'billetera';
    // Si lo elegido ya no está suelto (se emparejó, se deshizo o se cerró), se deja de elegir
    if (vista.elige && (!abierta || !linea(c, vista.elige.lado, vista.elige.id) || parDe(c, vista.elige.lado, vista.elige.id))) vista.elige = null;
    var estDif = r.sueltos + r.difs === 0 ? { t: 'Cuadra', tono: 'ok', ic: 'circle-check' }
      : r.faltan ? { t: faltanTxt(r.faltan), tono: 'aviso', ic: 'alert' }
      : { t: 'La ' + (r.pendientes === 1 ? 'explica 1 pendiente' : 'explican ' + r.pendientes + ' pendientes'), tono: 'neutro', ic: 'clock' };
    var per = periodo(c);
    var enc = C.encabezado({ volver: ['bancos', 'Bancos y conciliación'], titulo: (abierta ? 'Conciliar: ' : '') + l.nombre,
      acciones: abierta ? (puede ? '<button class="btn btn-principal" data-accion="ba-cerrar">' + C.ic('lock') + 'Cerrar la conciliación</button>' : '')
        : (puede && esUltima && !c.sinDetalle ? '<button class="btn btn-2" data-accion="ba-reabrir">' + C.ic('undo') + 'Reabrir</button>' : ''),
      bajada: per.charAt(0).toUpperCase() + per.slice(1) + '. Extracto ' + e(c.archivo.nombre) + ', ' + C.cuenta(c.archivo.filas, 'movimiento', 'movimientos') + '. Lo subió ' + e(corto(c.subio.quien)) + ' ' + momento(c.subio.fecha) + '.' });
    var cifras = '<div class="cifras cifras-dinero" id="ba-cifras">' +
      '<div class="cifra"><span class="rotulo">Saldo según su ' + afuera + '</span><b class="num" id="ba-saldo-banco">' + C.soles(c.saldoBanco) + '</b><span class="suave chico">Al ' + C.diaMes(c.hasta) + ', del extracto</span></div>' +
      '<div class="cifra"><span class="rotulo">Saldo en Coddvisor</span><b class="num" id="ba-saldo-codd">' + C.soles(r.saldoCodd) + '</b><span class="suave chico">Al mismo día' + (r.saldoCodd !== c.saldoAnotado ? ', con lo que anotó desde aquí' : '') + '</span></div>' +
      '<div class="cifra"><span class="rotulo">Diferencia</span><b class="num" id="ba-dif">' + C.soles(Math.abs(r.dif)) + '</b>' + C.estadoHTML(estDif) + '</div></div>';
    var arriba = (puede ? '' : notaLectura());
    if (!abierta) {
      // Lo pendiente pasó a la siguiente de la cuenta. Solo la última se reabre: las de antes ya le pasaron lo suyo
      var mot = motivoCierre(k), n = k.pendientes, sig = esUltima ? null : deCuenta(st, c.lugar).find(function (x) { return x.hasta > c.hasta; }) || ult;
      var enlace = function (x, t) { return '<a href="#conciliacion-' + e(x.id) + '">' + t + ' ' + periodo(x) + '</a>'; };
      var dice = !n ? 'Todo cuadró.' : 'Quedó con ' + C.cuenta(n, 'pendiente', 'pendientes') + ': ' + e(mot.charAt(0).toLowerCase() + mot.slice(1)) + '. ' +
        (esUltima ? (n === 1 ? 'Pasa' : 'Pasan') + ' a la próxima conciliación de esta cuenta.' : (n === 1 ? 'Pasó' : 'Pasaron') + ' a ' + enlace(sig, 'la conciliación') + '.');
      // A quien concilia se le dice dónde se cambia: en la que está en curso, o reabriendo la última
      if (puede && !esUltima) {
        var misma = n && sig === ult;
        dice += ult.situacion === 'abierta' ? ' Lo que haya que cambiar se hace en ' + (misma ? 'esa, que está en curso.' : 'la que está en curso, ' + enlace(ult, 'la') + '.')
          : ' Solo se reabre ' + (misma ? 'esa, que es la última de esta cuenta.' : 'la última de esta cuenta, ' + enlace(ult, 'la') + '.');
      }
      arriba += '<p class="aviso ' + (n ? 'info' : 'ok') + '">' + C.ic(n ? 'clock' : 'circle-check', 'ic-16') + '<span><b>Cerrada por ' + e(corto(k.quien)) + ' ' + momento(k.fecha) + '.</b> ' + dice + '</span></p>';
    } else if (c.reabierta) arriba += '<p class="aviso info">' + C.ic('undo', 'ic-16') + '<span><b>Reabierta por ' + e(corto(c.reabierta.quien)) + ' ' + momento(c.reabierta.fecha) + '.</b> Motivo: ' + e(c.reabierta.motivo) + '</span></p>';

    var cuerpo;
    if (c.sinDetalle) {
      cuerpo = '<div class="tarjeta-plana">' + C.vacio({ icono: 'circle-check', titulo: 'Cuadraron los ' + C.numero(c.movimientos) + ' movimientos', texto: 'En la maqueta, las conciliaciones más antiguas solo guardan su resultado.' }) + '</div>';
    } else {
      var an = analizar(c), el = vista.elige, elegido = el ? linea(c, el.lado, el.id) : null;
      var col = function (lado, titulo, lista) {
        var pen = lista.filter(function (x) { return pendDe(c, lado, x.id); }), resto = lista.filter(function (x) { return !pendDe(c, lado, x.id); });
        return '<section class="ba-col ba-col--' + lado + '" aria-label="' + e(titulo) + '"><div class="ba-col__enc"><h3>' + e(titulo) + '</h3><span class="suave chico">' + C.cuenta(lista.length, 'movimiento', 'movimientos') + '</span></div>' +
          (lista.length ? '<div class="tabla-caja lista-simple">' + resto.concat(pen).map(function (x) { return lineaHTML(c, lado, x, an, puede); }).join('') + '</div>'
            : '<div class="tarjeta-plana ba-nada"><span class="estado ok">' + C.ic('circle-check') + '<span>' + (lado === 'b' ? 'Todo lo que muestra el extracto está anotado.' : 'Todo lo anotado aparece en el extracto.') + '</span></span></div>') + '</section>';
      };
      var nb = an.b.length, na = an.a.length, hayFalta = nb + na + an.distintos.length > 0;
      var falta = !hayFalta
        ? '<div class="tarjeta-plana">' + C.vacio({ icono: 'circle-check', titulo: abierta ? 'Todo cuadra' : 'Todo cuadró',
            texto: abierta ? 'Lo que dice el extracto es lo que usted anotó.' + (puede ? ' Ya puede cerrar la conciliación.' : '') : 'Lo que decía el extracto era lo que estaba anotado.' }) + '</div>'
        : (elegido ? '<p class="aviso info aviso-fila ba-elige">' + C.ic('link', 'ic-16') + '<span>Elija ' + (el.lado === 'b' ? 'en Coddvisor' : 'en su extracto') + ' con cuál va <b>' + C.sinCorte(e(elegido.texto)) + ', ' + signo(elegido.monto) + '</b>.</span>' +
            '<button class="btn btn-2" data-accion="ba-elegir-cancelar">' + C.ic('x') + 'Cancelar</button></p>' : '') +
          (an.distintos.length ? '<section class="bloque ba-mes" aria-labelledby="ba-t-distinto"><div class="ba-col__enc"><h3 id="ba-t-distinto">Monto distinto</h3><span class="suave chico">Parece el mismo movimiento, con otro monto</span></div>' +
            '<div class="tabla-caja lista-simple">' + an.distintos.map(function (d) { return distintoHTML(c, d, puede); }).join('') + '</div></section>' : '') +
          (nb + na ? '<div class="segmento ba-tabs" role="group" aria-label="Qué lado ver">' +
            '<button aria-pressed="' + (vista.tab === 'b') + '" data-accion="ba-tab" data-lado="b">En su extracto (' + nb + ')</button>' +
            '<button aria-pressed="' + (vista.tab === 'a') + '" data-accion="ba-tab" data-lado="a">En Coddvisor (' + na + ')</button></div>' +
            '<div class="ba-cols" id="ba-cols" data-ver="' + vista.tab + '">' + col('b', 'Solo en su extracto', an.b) + col('a', 'Solo en Coddvisor', an.a) + '</div>' : '');
      // Primero lo que no se emparejó solo o venía pendiente; después, lo más nuevo
      var comun = function (p) { return p.como === 'solo' && !linea(c, 'a', p.a).viene ? 1 : 0; };
      var pares = paresDe(c).filter(function (p) { return difPar(c, p) === 0; })
        .sort(function (x, y) { return comun(x) - comun(y) || linea(c, 'b', y.b).fecha - linea(c, 'b', x.b).fecha; });
      var ver = vista.todos ? pares : pares.slice(0, B.porPagina);
      var cuadra = '<section class="bloque" aria-labelledby="ba-t-cuadra"><div class="bloque__enc"><h2 id="ba-t-cuadra">Lo que cuadra</h2><span class="suave chico" id="ba-n-cuadra">' + C.cuenta(pares.length, 'movimiento', 'movimientos') + ', ' + (c.solos === 1 ? '1 emparejado solo' : c.solos + ' emparejados solos') + '</span></div>' +
        (pares.length ? '<div class="tabla-caja lista-simple"><div class="ba-par ba-par--cab"><span class="ba-par__b">Su extracto</span><span class="ba-par__a">Coddvisor</span><span class="ba-par__monto">Monto</span><span class="ba-par__fin"></span></div>' +
          ver.map(function (p) { return parHTML(c, p, puede); }).join('') +
          (pares.length > B.porPagina ? '<div class="paginas"><span>' + (vista.todos ? 'Se ven los ' + pares.length : 'Se ven ' + ver.length + ' de ' + pares.length) + '</span><button class="btn btn-2" data-accion="ba-ver-todos">' + C.ic(vista.todos ? 'chevron-up' : 'chevron-down') + (vista.todos ? 'Ver menos' : 'Ver todos') + '</button></div>' : '') + '</div>'
          : '<div class="tarjeta-plana ba-nada"><span class="suave chico">Todavía nada cuadra.</span></div>') + '</section>';
      cuerpo = '<section class="bloque" aria-labelledby="ba-t-falta"><div class="bloque__enc"><h2 id="ba-t-falta">' + (abierta ? 'Lo que falta' : 'Lo que quedó pendiente') + '</h2>' +
        '<span class="suave chico" id="ba-n-falta">' + (!hayFalta ? '' : [abierta ? (r.faltan ? C.cuenta(r.faltan, 'movimiento', 'movimientos') + ' por cuadrar' : 'Nada por decidir') : '', r.pendientes ? C.cuenta(r.pendientes, 'pendiente', 'pendientes') : ''].filter(Boolean).join(', ')) + '</span></div>' + falta + '</section>' + cuadra;
    }
    var historial = '<details class="desplegable" id="ba-historial"><summary>' + C.ic('history', 'ic-16') + 'Lo que pasó en esta conciliación (' + c.historial.length + ')' + C.ic('chevron-down', 'ic-16 chev') + '</summary>' +
      '<div class="tarjeta-plana lista-simple">' + c.historial.slice().reverse().map(function (h) {
        return '<div class="fila-ajuste fila-historia"><span class="fila-ajuste__texto"><span class="chico">' + C.sinCorte(e(h.texto)) + '</span><span class="suave chico">' + e(C.persona(h.quien).nombre) + ', ' + C.diaHora(h.fecha).toLowerCase() + '</span></span></div>';
      }).join('') + '</div></details>';
    C.pantalla({ titulo: 'Conciliar ' + l.nombre, activo: 'bancos', html: '<div class="pagina">' + enc + arriba + cifras + cuerpo + historial + '</div>' });
  });

  /* ---------- Subir el extracto y emparejar ----------
     Propuesta. En la maqueta el archivo de ejemplo ya está cargado: se dice qué formatos se aceptarían. */
  function nueva(lugarId) {
    var st = S(), l = C.lugar(lugarId), s = sim(l), c = armar(st, lugarId), sin = sueltos(c, 'b').length + sueltos(c, 'a').length;
    C.panel({
      titulo: 'Conciliar: ' + l.nombre,
      html: '<p class="medio chico">' + e(s.pide) + '</p>' +
        '<div class="soltar ba-archivo">' + C.ic('file-text', 'ic-28') + '<b>' + e(c.archivo.nombre) + '</b>' +
          '<span class="medio chico">' + C.cuenta(c.archivo.filas, 'movimiento', 'movimientos') + ', ' + periodo(c) + '</span>' +
          '<span class="etiqueta">Archivo de ejemplo</span><span class="suave chico">En la maqueta el archivo ya está cargado.</span></div>' +
        '<p class="suave chico">Acepta ' + B.formatos.map(function (f, i) { return (i && i === B.formatos.length - 1 ? 'y ' : '') + e(f.t); }).join(', ') + '. <span class="etiqueta">Propuesta</span></p>' +
        '<dl class="resumen-filas"><dt>Saldo final según el archivo</dt><dd class="num">' + C.soles(c.saldoBanco) + '</dd>' +
          '<dt>Saldo en Coddvisor al ' + C.diaMes(c.hasta) + '</dt><dd class="num">' + C.soles(c.saldoAnotado) + '</dd>' +
          '<dt class="grande">Diferencia</dt><dd class="grande num">' + C.soles(Math.abs(redondo(c.saldoBanco - c.saldoAnotado))) + '</dd></dl>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Emparejamos solos lo que tiene el mismo monto y hasta ' + B.diasCerca + ' días de distancia. Lo demás se lo mostramos para que usted decida. <span class="etiqueta">Propuesta</span></span></p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ba-ok-nueva" data-foco>' + C.ic('link') + 'Emparejar</button>',
      alMontar: function (el) {
        el.querySelector('#ba-ok-nueva').addEventListener('click', function () {
          st = S(); st.n++; st.conc.push(c);
          C.guardar(); C.cerrarTodo(); C.ir('conciliacion-' + c.id);
          C.aviso('Emparejamos solos ' + c.solos + ' de ' + c.banco.length + '. ' + (sin ? faltanTxt(sin) + '.' : 'Todo cuadra.'), { icono: 'link', boton: 'Deshacer', fn: function () {
            var x = conc(c.id);
            if (x) { x.estado = 'eliminado'; C.guardar(); }
            C.ir('bancos');
          } });
        });
      }
    });
  }

  /* ---------- Emparejar, separar y dejar pendiente ---------- */
  // Cada acción guarda cómo estaba todo y lo devuelve con «Deshacer»
  function foto() { return C.copia(C.E.bancos); }
  function vuelve(antes) { return function () { C.E.bancos = antes; vista.elige = null; C.guardar(); repinta(); }; }
  function anota(c, texto) { c.historial.push({ fecha: C.ahora(), quien: yo(), texto: texto }); }
  function emparejar(c, bId, aId) {
    if (!editable(c)) return;
    var b = linea(c, 'b', bId), a = linea(c, 'a', aId);
    if ((b.monto > 0) !== (a.monto > 0)) { C.aviso('Uno es dinero que entró y el otro dinero que salió: no son el mismo movimiento.', { icono: 'alert' }); return; }
    var antes = foto(), d = redondo(b.monto - a.monto);
    c.pares.push({ id: 'p' + (c.pares.length + 1), b: bId, a: aId, como: 'mano', estado: 'activo', quien: yo(), fecha: C.ahora() });
    anota(c, 'Emparejó a mano «' + b.texto + '» con «' + a.texto + '»' + (d ? ', con ' + C.soles(Math.abs(d)) + ' de diferencia' : '') + '.');
    vista.elige = null;
    C.guardar(); repinta();
    C.aviso(d ? 'Los emparejó, pero los montos no son iguales: vea la diferencia.' : 'Emparejados: ya cuadran.', { icono: 'link', boton: 'Deshacer', fn: vuelve(antes) });
  }
  function separar(c, parId) {
    if (!editable(c)) return;
    var p = paresDe(c).find(function (x) { return x.id === parId; });
    if (!p) return;
    var antes = foto();
    p.estado = 'eliminado'; p.separo = { quien: yo(), fecha: C.ahora() };
    anota(c, 'Separó «' + linea(c, 'b', p.b).texto + '» de «' + linea(c, 'a', p.a).texto + '».');
    C.guardar(); C.cerrarTodo(); repinta();
    C.aviso('Los separó: vuelven a lo que falta.', { icono: 'scissors', boton: 'Deshacer', fn: vuelve(antes) });
  }
  function dejarPendiente(c, lado, id) {
    if (!editable(c)) return;
    var antes = foto(), x = linea(c, lado, id);
    c.pend.push({ lado: lado, item: id, estado: 'activo', quien: yo(), fecha: C.ahora() });
    anota(c, 'Dejó pendiente «' + x.texto + '», ' + signo(x.monto) + '.');
    C.guardar(); repinta();
    C.aviso('Quedó pendiente. Si no cuadra antes de cerrar, pasa a la próxima conciliación.', { icono: 'clock', boton: 'Deshacer', fn: vuelve(antes) });
  }
  function quitarPendiente(c, lado, id) {
    if (!editable(c)) return;
    var p = pendDe(c, lado, id);
    if (!p) return;
    var antes = foto(), x = linea(c, lado, id);
    p.estado = 'eliminado';
    anota(c, 'Quitó de pendientes «' + x.texto + '», ' + signo(x.monto) + '.');
    C.guardar(); repinta();
    C.aviso('Ya no está pendiente: vuelve a lo que falta.', { icono: 'undo', boton: 'Deshacer', fn: vuelve(antes) });
  }

  /* ---------- Anotar en Coddvisor lo que el banco muestra ----------
     Lo anotado entra al libro de siempre, con la forma que usan dinero.js, ventas.js y compras.js, y
     con la fecha de hoy: así el saldo del lugar lo refleja. La nota guarda el día que dice el banco. */
  function medioDe(lugar) {
    var ms = D.medios.filter(function (m) { return m.lugar === lugar; });
    return (ms.find(function (m) { return m.operacion; }) || ms[0] || D.medios.find(function (m) { return m.operacion; }) || D.medios[0]).id;
  }
  // Guarda lo que hay que devolver si se deshace: el libro, los cobros de esa venta o los pagos de esa compra
  function fotoLibro(v, k) {
    var E = C.E, antes = { bancos: foto(), mov: E.dinero.mov.slice() };
    if (v) antes.v = { cobros: v.cobros.slice(), historial: (v.historial || []).slice() };
    if (k) antes.k = { pagos: (k.pagos || []).slice(), historial: (k.historial || []).slice(), vence: k.vence };
    return function () {
      C.E.bancos = antes.bancos; C.E.dinero.mov = antes.mov;
      if (v) { v.cobros = antes.v.cobros; v.historial = antes.v.historial; }
      if (k) { k.pagos = antes.k.pagos; k.historial = antes.k.historial; k.vence = antes.k.vence; }
      C.guardar(); repinta();
    };
  }
  // Una compra en cuotas vence cuando vence la primera cuota que falta. Es lo que hace venceAlDia en
  // compras.js, que no está expuesta: si algún día lo está (C.venceAlDia), se usa esa
  function venceAlDia(k) {
    if (C.venceAlDia) { C.venceAlDia(k); return; }
    if (!k.cuotas) return;
    var pag = C.pagado(k), q = k.cuotas.find(function (x) { var usa = Math.min(pag, x.monto); pag = redondo(pag - usa); return x.monto - usa > 0.004; });
    if (q) k.vence = q.vence;
  }
  // El renglón nuevo del lado de Coddvisor: «nuevo» dice que nació en esta conciliación
  function lineaNueva(c, o) {
    var x = { id: 'a' + (c.anotado.length + 1), fecha: o.fecha, texto: o.texto, sub: o.sub || '', monto: o.monto, tipo: o.tipo, ruta: o.ruta || '', nuevo: true };
    c.anotado.push(x);
    return x;
  }
  function gastosHTML(elegido) {
    return [B.categoriaComision].concat(D.gastos.filter(function (g) { return g !== B.categoriaComision; })).map(function (g) {
      return '<button type="button" class="chip" role="radio" aria-pressed="' + (g === elegido) + '" aria-checked="' + (g === elegido) + '" data-cat="' + e(g) + '">' + e(g) + '</button>';
    }).join('');
  }
  function anotar(c, bId, pre) {
    if (!editable(c)) return;
    pre = pre || {};
    var E = C.E, b = linea(c, 'b', bId), l = C.lugar(c.lugar), entra = b.monto > 0, monto = Math.abs(b.monto);
    var ops = B.queFue.filter(function (q) { return q.signo === (entra ? 1 : -1); });
    var cerca = function (f) { return function (x, y) { return Math.abs(f(x) - monto) - Math.abs(f(y) - monto); }; };
    var ventas = E.ventas.filter(function (v) { return C.porCobrar(v) > 0; }).sort(cerca(C.porCobrar));
    var compras = E.compras.filter(function (k) { return C.porPagar(k) > 0; }).sort(cerca(C.porPagar));
    var otros = D.lugaresDinero.filter(function (x) { return x.id !== c.lugar; });
    var est = { que: ops.some(function (q) { return q.id === pre.que; }) ? pre.que : null, ref: pre.ref || null, cat: B.categoriaComision };
    var notaDeuda = function (debe) { return debe > monto ? 'Queda debiendo ' + C.soles(debe - monto) + '.' : debe === monto ? 'Queda pagada.' : ''; };
    // Lo que le deben sus clientes es un dato sensible (RNF-PRI-05); lo que usted debe a sus proveedores, lo ve quien ve los pagos
    var sinVer = function (permiso, cual, otra) {
      return '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Para elegir ' + cual + ' necesita el permiso «' + e(permisoTxt(permiso)) + '». Mientras tanto, anótelo como ' + otra + '.</span></p>';
    };
    var form = function () {
      if (est.que === 'cobro') {
        if (!veDeudas()) return sinVer(permisoDeuda(), 'la venta', 'otra entrada');
        if (!ventas.length) return '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Hoy nadie le debe. Anótelo como otra entrada.</span></p>';
        vioDeuda(c, null);
        var v0 = ventas.find(function (v) { return v.id === est.ref; }) || ventas[0];
        return '<div class="campo"><label for="ba-ref">¿De qué venta?</label><select class="control" id="ba-ref">' + ventas.map(function (v) {
          return '<option value="' + e(v.id) + '"' + (v === v0 ? ' selected' : '') + '>' + e(v.id + ', ' + C.cliente(v.cliente).nombre + ', debe ' + C.soles(C.porCobrar(v))) + '</option>'; }).join('') + '</select>' +
          '<span class="campo__nota" id="ba-ref-nota">' + e(notaDeuda(C.porCobrar(v0))) + '</span><div id="ba-error"></div></div>';
      }
      if (est.que === 'pago') {
        if (!C.vePagos()) return sinVer(D.permisosPagos.ver, 'la compra', 'un gasto o como otra salida');
        if (!compras.length) return '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Hoy usted no le debe a ningún proveedor. Anótelo como un gasto o como otra salida.</span></p>';
        var k0 = compras.find(function (k) { return k.id === est.ref; }) || compras[0];
        return '<div class="campo"><label for="ba-ref">¿De qué compra?</label><select class="control" id="ba-ref">' + compras.map(function (k) {
          return '<option value="' + e(k.id) + '"' + (k === k0 ? ' selected' : '') + '>' + e(k.serie + ', ' + C.proveedor(k.prov).nombre + ', debe ' + C.soles(C.porPagar(k))) + '</option>'; }).join('') + '</select>' +
          '<span class="campo__nota" id="ba-ref-nota">' + e(notaDeuda(C.porPagar(k0))) + '</span><div id="ba-error"></div></div>';
      }
      if (est.que === 'gasto') return '<div class="campo"><span class="campo__rotulo" id="ba-cat-r">¿Qué gasto?</span><div class="chips" role="radiogroup" aria-labelledby="ba-cat-r" id="ba-cats">' + gastosHTML(est.cat) + '</div></div>';
      if (est.que === 'pase') return '<div class="campo"><label for="ba-lugar">' + (entra ? '¿De dónde vino?' : '¿Adónde fue?') + '</label><select class="control" id="ba-lugar">' +
        otros.map(function (x) { return '<option value="' + e(x.id) + '">' + e(x.nombre) + '</option>'; }).join('') + '</select></div>';
      if (est.que === 'otro') return '<div class="campo"><label for="ba-texto">¿Qué fue?</label><input class="control" id="ba-texto" autocomplete="off" placeholder="' + (entra ? 'Por ejemplo: intereses' : 'Por ejemplo: retiro para la casa') + '"><div id="ba-error"></div></div>';
      return '';
    };
    C.panel({
      titulo: 'Anotar en Coddvisor',
      html: '<div class="vuelto ba-vuelto"><span class="ba-linea__texto"><span class="peso">' + e(b.texto) + '</span><span class="suave chico">' + e(subDe('b', b)) + ', ' + e(l.nombre) + '</span></span><b class="num">' + signo(b.monto) + '</b></div>' +
        '<div class="campo"><span class="campo__rotulo" id="ba-que-r">¿Qué fue?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="ba-que-r">' + ops.map(function (q, i) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (q.id === est.que) + '" data-que="' + q.id + '"' + (q.id === est.que || (!est.que && !i) ? ' data-foco' : '') + '>' + C.ic(q.icono) +
            '<span class="opcion__texto"><b>' + e(q.t) + '</b><span>' + e(q.que) + '</span></span></button>'; }).join('') + '</div><div id="ba-que-error"></div></div>' +
        '<div id="ba-form" class="bloque">' + form() + '</div>' +
        '<div class="campo"><label for="ba-nota">Nota (si quiere)</label><input class="control" id="ba-nota" autocomplete="off"></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ba-ok-anotar">' + C.ic('check') + 'Anotar y emparejar</button>',
      alMontar: function (el) {
        var caja = el.querySelector('#ba-form');
        el.addEventListener('click', function (ev) {
          var q = ev.target.closest('[data-que]'), g = ev.target.closest('[data-cat]');
          if (q) {
            est.que = q.dataset.que;
            el.querySelectorAll('[data-que]').forEach(function (x) { x.setAttribute('aria-checked', String(x === q)); });
            errorEn(el, '#ba-que-error', '');
            caja.innerHTML = form();
          }
          if (g) { est.cat = g.dataset.cat; el.querySelector('#ba-cats').innerHTML = gastosHTML(est.cat); }
        });
        el.addEventListener('change', function (ev) {
          if (ev.target.id !== 'ba-ref') return;
          est.ref = ev.target.value;
          var debe = est.que === 'cobro' ? C.porCobrar(C.venta(est.ref)) : C.porPagar(C.compra(est.ref));
          el.querySelector('#ba-ref-nota').textContent = notaDeuda(debe);
          errorEn(el, '#ba-error', '');
        });
        el.querySelector('#ba-ok-anotar').addEventListener('click', function () {
          if (errorEn(el, '#ba-que-error', est.que ? '' : 'Diga qué fue.')) return;
          var ahora = C.ahora(), quien = yo(), extra = el.querySelector('#ba-nota').value.trim();
          var nota = 'Del extracto, ' + C.fecha(b.fecha) + (extra ? ': ' + extra : ''), ref = el.querySelector('#ba-ref'), deshace, x, dicho;
          if (est.que === 'cobro') {
            if (!veDeudas()) { C.aviso('Necesita el permiso «' + permisoTxt(permisoDeuda()) + '». Anótelo como otra entrada.', { icono: 'lock' }); return; }
            var v = ref && C.venta(ref.value);
            if (!v) { C.aviso('Hoy nadie le debe. Elija otra entrada.', { icono: 'alert' }); return; }
            if (errorEn(el, '#ba-error', C.porCobrar(v) < monto ? 'Esa venta debe ' + C.soles(C.porCobrar(v)) + ' y entraron ' + C.soles(monto) + '. Elija otra venta o anótelo como otra entrada.' : '')) return;
            deshace = fotoLibro(v, null);
            var medio = medioDe(c.lugar);
            v.cobros.push({ medio: medio, monto: monto, fecha: ahora, lugar: c.lugar, operacion: b.op, nota: nota, quien: quien });
            (v.historial = v.historial || []).push({ fecha: ahora, texto: 'Cobró ' + C.soles(monto) + ' con ' + C.medio(medio).nombre.toLowerCase() + ', anotado al conciliar', quien: quien });
            x = lineaNueva(c, { fecha: ahora, texto: 'Cobró ' + v.id, sub: C.cliente(v.cliente).nombre, monto: monto, tipo: 'cobro', ruta: 'venta-' + v.id });
            dicho = 'Anotó el cobro de ' + v.id;
          } else if (est.que === 'pago') {
            if (!C.vePagos()) { C.aviso('Necesita el permiso «' + permisoTxt(D.permisosPagos.ver) + '». Anótelo como un gasto o como otra salida.', { icono: 'lock' }); return; }
            var k = ref && C.compra(ref.value);
            if (!k) { C.aviso('Hoy usted no le debe a ningún proveedor. Elija otra salida.', { icono: 'alert' }); return; }
            if (errorEn(el, '#ba-error', C.porPagar(k) < monto ? 'Esa compra debe ' + C.soles(C.porPagar(k)) + ' y salieron ' + C.soles(monto) + '. Elija otra compra o anótelo como otra salida.' : '')) return;
            deshace = fotoLibro(null, k);
            var queda = redondo(C.porPagar(k) - monto), med = medioDe(c.lugar);
            (k.pagos = k.pagos || []).push({ medio: med, monto: monto, fecha: ahora, desde: c.lugar, operacion: b.op, nota: nota });
            venceAlDia(k);
            (k.historial = k.historial || []).push({ fecha: ahora, texto: 'Pagó ' + C.soles(monto) + ' con ' + C.medio(med).nombre.toLowerCase() + (queda > 0 ? '. Faltan ' + C.soles(queda) : '. Quedó pagada') + ', anotado al conciliar', quien: quien });
            x = lineaNueva(c, { fecha: ahora, texto: 'Pagó a ' + C.proveedor(k.prov).nombre, sub: k.serie, monto: -monto, tipo: 'pago', ruta: 'compra-' + k.id });
            dicho = 'Anotó el pago a ' + C.proveedor(k.prov).nombre;
          } else if (est.que === 'gasto') {
            deshace = fotoLibro();
            E.dinero.mov.push({ tipo: 'gasto', fecha: ahora, lugar: c.lugar, monto: monto, cat: est.cat, nota: nota, quien: quien });
            x = lineaNueva(c, { fecha: ahora, texto: 'Gasto: ' + est.cat.toLowerCase(), sub: nota, monto: -monto, tipo: 'gasto' });
            dicho = 'Anotó el gasto «' + est.cat + '»';
          } else if (est.que === 'pase') {
            var otro = el.querySelector('#ba-lugar').value;
            deshace = fotoLibro();
            E.dinero.mov.push({ tipo: 'pase', fecha: ahora, de: entra ? otro : c.lugar, a: entra ? c.lugar : otro, monto: monto, nota: nota, quien: quien });
            x = lineaNueva(c, { fecha: ahora, texto: (entra ? 'Llegó de ' : 'Pasó a ') + C.lugar(otro).nombre, sub: nota, monto: b.monto, tipo: 'pase' });
            dicho = 'Anotó el pase ' + (entra ? 'desde ' : 'a ') + C.lugar(otro).nombre;
          } else {
            var que = el.querySelector('#ba-texto').value.trim();
            if (errorEn(el, '#ba-error', que ? '' : 'Escriba qué fue.')) { el.querySelector('#ba-texto').focus(); return; }
            deshace = fotoLibro();
            E.dinero.mov.push({ tipo: 'ajuste', fecha: ahora, lugar: c.lugar, monto: b.monto, texto: que, nota: nota, quien: quien });
            x = lineaNueva(c, { fecha: ahora, texto: que, sub: nota, monto: b.monto, tipo: 'ajuste' });
            dicho = 'Anotó «' + que + '»';
          }
          c.pares.push({ id: 'p' + (c.pares.length + 1), b: b.id, a: x.id, como: 'anotado', estado: 'activo', quien: quien, fecha: ahora });
          anota(c, dicho + ' por ' + C.soles(monto) + ', desde el extracto.');
          C.guardar(); C.cerrarTodo(); repinta();
          C.aviso(dicho + ': ya cuadra.', { icono: 'circle-check', boton: 'Deshacer', fn: deshace });
        });
      }
    });
  }

  /* ---------- Ver la diferencia de dos montos distintos ----------
     Propuesta: la diferencia se anota como gasto si el banco sacó de más, o como otra entrada si
     entró de más. Si no son el mismo movimiento, cada uno vuelve a su columna. */
  function verDiferencia(c, bId, aId, parId) {
    if (!editable(c)) return;
    var E = C.E, b = linea(c, 'b', bId), a = linea(c, 'a', aId), par = parId ? paresDe(c).find(function (p) { return p.id === parId; }) : null;
    var d = redondo(b.monto - a.monto), menos = d < 0, cuanto = Math.abs(d);
    var est = { que: 'anotar', cat: B.categoriaComision };
    var form = function () {
      if (est.que !== 'anotar') return '';
      return menos ? '<div class="campo"><span class="campo__rotulo" id="ba-cat-r">¿Qué gasto?</span><div class="chips" role="radiogroup" aria-labelledby="ba-cat-r" id="ba-cats">' + gastosHTML(est.cat) + '</div></div>'
        : '<div class="campo"><label for="ba-texto">¿Qué fue?</label><input class="control" id="ba-texto" autocomplete="off" value="Diferencia a favor"><div id="ba-error"></div></div>';
    };
    var opcion = function (id, icono, t, que) {
      return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (id === est.que) + '" data-que="' + id + '"' + (id === est.que ? ' data-foco' : '') + '>' + C.ic(icono) +
        '<span class="opcion__texto"><b>' + e(t) + '</b><span>' + e(que) + '</span></span></button>';
    };
    C.panel({
      titulo: 'La diferencia',
      html: '<dl class="resumen-filas"><dt>Su extracto dice</dt><dd class="num">' + signo(b.monto) + '</dd><dt>Usted anotó</dt><dd class="num">' + signo(a.monto) + '</dd>' +
          '<dt class="grande">Diferencia</dt><dd class="grande num" id="ba-dif-panel">' + C.soles(cuanto) + '</dd></dl>' +
        '<p class="medio chico">' + e(difTxt(b, a)) + ' ' + C.sinCorte(e(a.texto)) + ', ' + C.fecha(a.fecha) + '.</p>' +
        '<div class="campo"><span class="campo__rotulo" id="ba-que-r">¿Qué hace con la diferencia?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="ba-que-r">' +
          opcion('anotar', menos ? 'receipt' : 'plus', menos ? 'Anotarla como un gasto' : 'Anotarla como otra entrada', menos ? 'Por ejemplo, la comisión por transferir.' : 'Por ejemplo, intereses o un redondeo a su favor.') +
          opcion('no', 'scissors', 'No son el mismo movimiento', 'Cada uno vuelve a lo que falta, por su lado.') + '</div></div>' +
        '<div id="ba-form" class="bloque">' + form() + '</div>' +
        '<p class="suave chico">Si anotó mal el monto, corríjalo en su documento y vuelva a conciliar.</p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ba-ok-dif">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        el.addEventListener('click', function (ev) {
          var q = ev.target.closest('[data-que]'), g = ev.target.closest('[data-cat]');
          if (q) { est.que = q.dataset.que; el.querySelectorAll('[data-que]').forEach(function (x) { x.setAttribute('aria-checked', String(x === q)); }); el.querySelector('#ba-form').innerHTML = form(); }
          if (g) { est.cat = g.dataset.cat; el.querySelector('#ba-cats').innerHTML = gastosHTML(est.cat); }
        });
        el.querySelector('#ba-ok-dif').addEventListener('click', function () {
          var ahora = C.ahora(), quien = yo();
          if (est.que === 'no') {
            if (par) { separar(c, par.id); return; }
            var antes = foto();
            c.noSon.push({ b: bId, a: aId });
            anota(c, 'Dijo que «' + b.texto + '» y «' + a.texto + '» no son el mismo movimiento.');
            C.guardar(); C.cerrarTodo(); repinta();
            C.aviso('Cada uno volvió a lo que falta, por su lado.', { icono: 'scissors', boton: 'Deshacer', fn: vuelve(antes) });
            return;
          }
          var nota = 'Diferencia con el extracto, ' + C.fecha(b.fecha) + ': ' + a.texto, x, deshace;
          if (menos) {
            deshace = fotoLibro();
            E.dinero.mov.push({ tipo: 'gasto', fecha: ahora, lugar: c.lugar, monto: cuanto, cat: est.cat, nota: nota, quien: quien });
            x = lineaNueva(c, { fecha: ahora, texto: 'Gasto: ' + est.cat.toLowerCase(), sub: nota, monto: d, tipo: 'gasto' });
          } else {
            var que = el.querySelector('#ba-texto').value.trim();
            if (errorEn(el, '#ba-error', que ? '' : 'Escriba qué fue.')) return;
            deshace = fotoLibro();
            E.dinero.mov.push({ tipo: 'ajuste', fecha: ahora, lugar: c.lugar, monto: d, texto: que, nota: nota, quien: quien });
            x = lineaNueva(c, { fecha: ahora, texto: que, sub: nota, monto: d, tipo: 'ajuste' });
          }
          if (par) par.extra = x.id;
          else c.pares.push({ id: 'p' + (c.pares.length + 1), b: bId, a: aId, extra: x.id, como: 'mano', estado: 'activo', quien: quien, fecha: ahora });
          anota(c, 'Anotó la diferencia de ' + C.soles(cuanto) + ' entre «' + b.texto + '» y «' + a.texto + '» como ' + x.texto.charAt(0).toLowerCase() + x.texto.slice(1) + '.');
          C.guardar(); C.cerrarTodo(); repinta();
          C.aviso('Anotó la diferencia de ' + C.soles(cuanto) + ': ya cuadran.', { icono: 'circle-check', boton: 'Deshacer', fn: deshace });
        });
      }
    });
  }

  /* ---------- Cerrar y reabrir ---------- */
  // Con pendientes, cerrar pide el motivo. Propuesta: lo pendiente pasa a la próxima conciliación de la cuenta
  function cerrarConPendientes(c) {
    var r = resumen(c), est = { motivo: null };
    var chips = function () {
      return B.motivosCierre.map(function (m) { return '<button type="button" class="chip" role="radio" aria-pressed="' + (m.id === est.motivo) + '" aria-checked="' + (m.id === est.motivo) + '" data-motivo="' + m.id + '">' + e(m.t) + '</button>'; }).join('');
    };
    C.panel({
      titulo: 'Cerrar con ' + C.cuenta(r.sueltos, 'pendiente', 'pendientes'),
      html: '<p class="medio">' + (r.sueltos === 1 ? 'Queda 1 movimiento sin cuadrar. Pasa' : 'Quedan ' + r.sueltos + ' movimientos sin cuadrar. Pasan') + ' a la próxima conciliación de esta cuenta. <span class="etiqueta">Propuesta</span></p>' +
        '<dl class="resumen-filas"><dt>Saldo según su extracto</dt><dd class="num">' + C.soles(c.saldoBanco) + '</dd><dt>Saldo en Coddvisor</dt><dd class="num">' + C.soles(r.saldoCodd) + '</dd>' +
          '<dt class="grande">Diferencia que queda</dt><dd class="grande num">' + C.soles(Math.abs(r.dif)) + '</dd></dl>' +
        '<div class="campo"><span class="campo__rotulo" id="ba-mot-r">¿Por qué los deja pendientes?</span><div class="chips" role="radiogroup" aria-labelledby="ba-mot-r" id="ba-motivos">' + chips() + '</div><div id="ba-mot-error"></div></div>' +
        '<div class="campo"><label for="ba-nota-cierre">Nota (si quiere)</label><input class="control" id="ba-nota-cierre" autocomplete="off"><div id="ba-nota-error"></div></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ba-ok-cerrar">' + C.ic('lock') + 'Cerrar con ' + C.cuenta(r.sueltos, 'pendiente', 'pendientes') + '</button>',
      alMontar: function (el) {
        el.querySelector('#ba-motivos').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-motivo]');
          if (!b) return;
          est.motivo = b.dataset.motivo;
          el.querySelector('#ba-motivos').innerHTML = chips();
          errorEn(el, '#ba-mot-error', '');
        });
        el.querySelector('#ba-ok-cerrar').addEventListener('click', function () {
          var m = B.motivosCierre.find(function (x) { return x.id === est.motivo; }), nota = el.querySelector('#ba-nota-cierre').value.trim();
          if (errorEn(el, '#ba-mot-error', m ? '' : 'Elija por qué los deja pendientes.')) return;
          if (errorEn(el, '#ba-nota-error', m.nota && !nota ? 'Escriba el motivo.' : '')) { el.querySelector('#ba-nota-cierre').focus(); return; }
          var antes = foto();
          cerrar(c, { quien: yo(), fecha: C.ahora(), motivo: m.id, nota: nota });
          C.guardar(); C.cerrarTodo(); repinta();
          C.aviso('Conciliación cerrada con ' + C.cuenta(c.cierre.pendientes, 'pendiente', 'pendientes') + '.', { icono: 'lock', boton: 'Deshacer', fn: vuelve(antes) });
        });
      }
    });
  }
  // Una conciliación cerrada no se edita: se reabre, y queda anotado quién, cuándo y por qué
  function reabrir(c) {
    C.panel({
      titulo: 'Reabrir la conciliación',
      html: '<p class="medio">Una conciliación cerrada no se cambia. Si la reabre, queda anotado quién lo hizo, cuándo y por qué.</p>' +
        '<div class="campo"><label for="ba-motivo">¿Por qué la reabre?</label><input class="control" id="ba-motivo" autocomplete="off" data-foco placeholder="Por ejemplo: faltó anotar una comisión"><div id="ba-motivo-error"></div></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="ba-ok-reabrir">' + C.ic('undo') + 'Reabrir</button>',
      alMontar: function (el) {
        el.querySelector('#ba-ok-reabrir').addEventListener('click', function () {
          var motivo = el.querySelector('#ba-motivo').value.trim();
          if (errorEn(el, '#ba-motivo-error', motivo ? '' : 'Escriba por qué la reabre.')) { el.querySelector('#ba-motivo').focus(); return; }
          var antes = foto(), ahora = C.ahora();
          (c.cierres = c.cierres || []).push(c.cierre);
          // Lo que quedó pendiente solo por cerrar vuelve a lo que falta
          c.pend.forEach(function (p) { if (p.alCerrar && p.estado !== 'eliminado') p.estado = 'eliminado'; });
          c.situacion = 'abierta'; c.cierre = null; c.reabierta = { quien: yo(), fecha: ahora, motivo: motivo };
          anota(c, 'Reabrió la conciliación: ' + motivo);
          C.guardar(); C.cerrarTodo(); repinta();
          C.aviso('Conciliación reabierta. Quedó anotado.', { icono: 'undo', boton: 'Deshacer', fn: vuelve(antes) });
        });
      }
    });
  }

  /* ---------- Acciones ---------- */
  function actual() { return conc(vista.id); }
  Object.assign(C.acciones, {
    // Conciliar una cuenta: sigue la que está en curso o sube el extracto de la que falta
    'ba-conciliar': function (el) {
      var st = S(), ls = cuentas(), ir = function (l) {
        var x = estadoCuenta(st, l);
        if (x.abierta) C.ir('conciliacion-' + x.abierta.id);
        else if (x.alDia) C.aviso(l.nombre + ' ya está conciliada hasta ayer.', { icono: 'circle-check' });
        else nueva(l.id);
      };
      if (el.dataset.id) { ir(C.lugar(el.dataset.id)); return; }
      var falta = ls.filter(function (l) { return !estadoCuenta(st, l).alDia; });
      if (!falta.length) { C.aviso('Todas sus cuentas están conciliadas hasta ayer.', { icono: 'circle-check' }); return; }
      if (falta.length === 1) { ir(falta[0]); return; }
      C.menu(el, [{ titulo: '¿Qué cuenta?' }].concat(falta.map(function (l) {
        return { t: l.nombre + ': ' + estadoDe(estadoCuenta(st, l)).t.toLowerCase(), icono: l.icono, fn: function () { ir(l); } };
      })), 'der');
    },
    'ba-tab': function (el) {
      vista.tab = el.dataset.lado;
      el.parentNode.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); });
      var cols = document.getElementById('ba-cols');
      if (cols) cols.dataset.ver = vista.tab;
    },
    'ba-ver-todos': function () { vista.todos = !vista.todos; repinta(); },
    // Lo que se propone para ese renglón: emparejarlo con su parecido, dejarlo pendiente o anotarlo
    'ba-hacer': function (el) {
      if (!editable(actual())) return;
      var c = actual(), lado = el.dataset.lado, id = el.dataset.id, x = linea(c, lado, id), m = motivoDe(c, lado, x, analizar(c));
      if (m.con) emparejar(c, lado === 'b' ? id : m.con, lado === 'b' ? m.con : id);
      else if (m.pendiente) dejarPendiente(c, lado, id);
      else anotar(c, id, { que: m.que, ref: m.ref });
    },
    'ba-mas': function (el) {
      if (!editable(actual())) return;
      var c = actual(), lado = el.dataset.lado, id = el.dataset.id, x = linea(c, lado, id), p = pendDe(c, lado, id);
      var hayOtro = sueltos(c, lado === 'b' ? 'a' : 'b').length > 0, ver = lado === 'a' && x.ruta && C.existeRuta(x.ruta);
      C.menu(el, [
        lado === 'b' ? { t: 'Anotar en Coddvisor', icono: 'pencil', fn: function () { anotar(c, id); } } : null,
        hayOtro ? { t: 'Emparejar a mano', icono: 'link', fn: function () { vista.elige = { lado: lado, id: id }; vista.tab = lado === 'b' ? 'a' : 'b'; repinta(); } } : null,
        p ? { t: 'Quitar de pendientes', icono: 'undo', fn: function () { quitarPendiente(c, lado, id); } } : { t: 'Dejar pendiente', icono: 'clock', fn: function () { dejarPendiente(c, lado, id); } },
        ver ? '-' : null,
        ver ? { t: 'Ver en Coddvisor', icono: 'eye', fn: function () { C.ir(x.ruta); } } : null
      ].filter(Boolean), 'der');
    },
    'ba-emparejar-aqui': function (el) {
      var c = actual(), o = vista.elige;
      if (!o || !editable(c)) return;
      emparejar(c, o.lado === 'b' ? o.id : el.dataset.id, o.lado === 'b' ? el.dataset.id : o.id);
    },
    'ba-elegir-cancelar': function () { vista.elige = null; repinta(); },
    'ba-pendiente-quitar': function (el) { quitarPendiente(actual(), el.dataset.lado, el.dataset.id); },
    'ba-diferencia': function (el) { verDiferencia(actual(), el.dataset.b, el.dataset.a, el.dataset.par); },
    'ba-separar': function (el) { separar(actual(), el.dataset.par); },
    'ba-cerrar': function () {
      var c = actual();
      if (!editable(c)) return;
      var r = resumen(c);
      if (r.difs) { C.aviso('Antes de cerrar, vea lo de «Monto distinto»: anote la diferencia o sepárelos.', { icono: 'alert' }); return; }
      if (r.sueltos) { cerrarConPendientes(c); return; }
      var antes = foto();
      cerrar(c, { quien: yo(), fecha: C.ahora() });
      C.guardar(); repinta();
      C.aviso('Conciliación cerrada: todo cuadró.', { icono: 'lock', boton: 'Deshacer', fn: vuelve(antes) });
    },
    // Solo se reabre la última de cada cuenta: las de antes ya le pasaron lo suyo a la siguiente
    'ba-reabrir': function () {
      var c = actual(), ult = c && ultima(S(), c.lugar);
      if (!c || c.situacion === 'abierta') { C.aviso(c ? 'Esta conciliación ya está abierta.' : 'Esa conciliación ya no existe.', { icono: 'info' }); return; }
      if (c !== ult || c.sinDetalle) { C.aviso('Solo se reabre la última conciliación de esta cuenta.', { icono: 'lock' }); return; }
      reabrir(c);
    }
  });

  /* ---------- Avisos para Inicio ----------
     Propuesta. Solo para quien ve los saldos: una cuenta que pasó de D.bancos.avisarDias sin conciliar
     y, para quien concilia, la conciliación que dejó a medias. */
  C.avisosBancos = function () {
    if (!C.E || !C.E.sesion || !C.E.sesion.persona) return [];
    if (!C.veSaldos() || !C.cumple(P.ver) || C.rutaSinPlan('bancos') || C.moduloApagado('bancos')) return [];
    var st = S(), puede = puedeConciliar(), r = [];
    cuentas().forEach(function (l) {
      var x = estadoCuenta(st, l);
      if (x.atrasada) r.push({ id: 'ba-atrasada-' + l.id, tono: 'aviso', icono: 'landmark',
        titulo: x.ultima ? l.nombre + ' lleva ' + x.dias + ' días sin conciliar' : l.nombre + ' nunca se concilió',
        texto: (x.ultima ? 'La última conciliación llegó al ' + C.diaMes(x.ultima.hasta) + '. ' : '') + C.cuenta(x.movs, 'movimiento', 'movimientos') + ' por conciliar.',
        ruta: 'bancos', boton: puede ? 'Conciliar' : 'Ver' });
    });
    if (puede) cuentas().forEach(function (l) {
      var x = estadoCuenta(st, l);
      if (x.abierta && x.res.faltan) r.push({ id: 'ba-abierta-' + x.abierta.id, tono: '', icono: 'landmark',
        titulo: (x.res.faltan === 1 ? 'Falta 1 movimiento' : 'Faltan ' + x.res.faltan + ' movimientos') + ' por cuadrar en ' + l.nombre,
        texto: 'Conciliación ' + periodo(x.abierta) + '.', ruta: 'conciliacion-' + x.abierta.id, boton: 'Seguir' });
    });
    return r;
  };
})();
