/* Gastos y flujo de caja.
   Propuesta: no está en las olas 0 a 4.
   «Gastos» responde «¿En qué se me va la plata?»: cuánto va del mes, cuánto es fijo y cuánto no,
   en qué tipo se fue, los últimos meses y los gastos fijos que se repiten (alquiler, luz, internet).
   «Flujo de caja» responde «¿Me va a alcanzar la plata?»: lo que tiene hoy, lo que debe entrar y
   lo que debe salir en las próximas semanas, y la semana en que baja de su colchón.
   Un gasto es una salida de dinero de un lugar: se guarda en el mismo libro que los demás
   movimientos (E.dinero.mov, tipo «gasto»), así el saldo del lugar lo refleja solo. Nada se borra:
   anular un gasto lo marca como anulado y anexa un movimiento que devuelve el dinero a su lugar. */
(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e, VERSION = 1;

  Object.assign(D, {
    /* Los tipos de gasto con que nace cada negocio. El dueño agrega los suyos en «Ajustes de gastos».
       «alias»: cómo se llamaba ese tipo en lo que ya estaba anotado, para juntarlo con el de hoy.
       «resto»: el tipo que recibe lo que no entra en ninguno.
       «fijo»: cuenta como gasto fijo aunque no esté en la lista de gastos fijos, porque se paga cada mes.
       «Sueldos» junta lo que pagan la planilla, las comisiones y los adelantos, que se anotan como «Sueldos y propinas». */
    tiposGasto: [
      { id: 'alquiler', nombre: 'Alquiler', icono: 'store' },
      { id: 'luz', nombre: 'Luz y agua', icono: 'plug', alias: ['Luz, agua e internet'] },
      { id: 'internet', nombre: 'Internet y teléfono', icono: 'globe' },
      { id: 'publicidad', nombre: 'Publicidad', icono: 'share-2' },
      { id: 'transporte', nombre: 'Transporte', icono: 'car', alias: ['Movilidad'] },
      { id: 'bolsas', nombre: 'Bolsas y empaques', icono: 'shopping-bag' },
      { id: 'arreglos', nombre: 'Arreglos', icono: 'settings' },
      { id: 'impuestos', nombre: 'Impuestos', icono: 'landmark' },
      { id: 'sueldos', nombre: 'Sueldos', icono: 'users', fijo: true, alias: ['Sueldos y propinas'] },
      // Una sola categoría para lo que cobran el banco (bancos.js, al conciliar) y la tarjeta (cada cobro, dinero.js).
      // El id no es «comisiones»: esas son las de los vendedores. Lo anotado con ese id viejo se junta aquí por su nombre
      { id: 'comisiones-banco', nombre: 'Comisiones del banco y la tarjeta', icono: 'percent', alias: ['Comisiones del banco', 'Comisión del banco', 'Comisiones de la tarjeta', 'Comisión de la tarjeta', 'Comisiones de tarjeta'] },
      { id: 'otros', nombre: 'Otros', icono: 'tag', resto: true, alias: ['Otro'] }
    ],
    // Con qué papel se sustenta un gasto. «sin»: no hay papel
    comprobantesGasto: [
      { id: 'factura', nombre: 'Factura' }, { id: 'boleta', nombre: 'Boleta' }, { id: 'recibo', nombre: 'Recibo' }, { id: 'ninguno', nombre: 'Sin comprobante', sin: true }
    ],
    // Por qué se anula un gasto. El gasto queda en la lista, marcado como anulado
    motivosAnularGasto: ['Se anotó dos veces', 'El monto estaba mal', 'No era un gasto del negocio', 'Otro motivo'],
    /* Las reglas de gastos y del flujo de caja (propuesta). Las tres primeras las cambia el dueño en la pantalla.
       «tope»: desde cuántos soles un gasto es grande; si la regla «Anotar un gasto grande» está prendida, pide la
       autorización de otra persona (EX-27: de fábrica no la pide). «avisoDias»: con cuántos días de
       anticipación avisa un gasto fijo. «colchon»: lo mínimo que el dueño quiere tener siempre, en soles.
       «semanas»: cuántas semanas mira el flujo. «semanasBase»: con cuántas semanas pasadas se estima lo que
       venderá. «meses»: cuántos meses compara el gráfico de gastos. */
    reglasGastos: { tope: 300, avisoDias: 5, colchon: 3000, semanas: 8, semanasBase: 4, meses: 6 },
    /* Lo del calendario de la planilla (C.calendarioPlanilla) que saca dinero del negocio y entra al flujo de
       caja: cómo se llama, qué dice debajo y su icono. Las boletas no sacan dinero. Un tipo que no está aquí
       no entra al flujo. */
    flujoPlanilla: {
      plame: { nombre: 'PLAME', sub: 'La salud y la ONP de su gente', icono: 'landmark' },
      afp: { nombre: 'Aportes a las AFP', sub: 'Lo que se descontó a su gente para su pensión', icono: 'hand-coins' },
      grati: { nombre: 'Gratificación', sub: 'Lo que dice la planilla', icono: 'banknote' },
      cts: { nombre: 'CTS', sub: 'A la cuenta de CTS de cada persona', icono: 'wallet' }
    },
    // Los datos de ejemplo de gastos
    gastosEjemplo: {
      // Los tipos que este negocio agregó
      tiposPropios: [
        { id: 'contador', nombre: 'Contador', icono: 'calculator' },
        { id: 'vigilancia', nombre: 'Vigilancia y limpieza', icono: 'shield-check', alias: ['Limpieza'] }
      ],
      /* Los gastos fijos. «dia»: el día del mes en que vence. «paga»: el día en que se suele pagar.
         «varia»: cuánto cambia de un mes a otro. «pendiente»: este mes no se pagó, aunque ya pasó su día. */
      fijos: [
        { id: 'alq-gam', nombre: 'Alquiler de la tienda de Gamarra', tipo: 'alquiler', sede: 'gam', dia: 5, paga: 3, monto: 2800, lugar: 'banco', comp: 'recibo' },
        { id: 'alq-oli', nombre: 'Alquiler de la tienda de Los Olivos', tipo: 'alquiler', sede: 'oli', dia: 5, paga: 5, monto: 1900, lugar: 'banco', comp: 'recibo' },
        { id: 'internet', nombre: 'Internet y teléfono', tipo: 'internet', sede: '', dia: 2, paga: 2, monto: 189, lugar: 'banco', comp: 'recibo', pendiente: true },
        { id: 'vigilancia', nombre: 'Vigilancia de la galería', tipo: 'vigilancia', sede: 'gam', dia: 6, paga: 6, monto: 120, lugar: 'caja-gam', comp: 'recibo' },
        { id: 'contador', nombre: 'Contador', tipo: 'contador', sede: '', dia: 1, paga: 1, monto: 350, lugar: 'banco', comp: 'recibo' },
        { id: 'impuestos', nombre: 'Impuestos del mes', tipo: 'impuestos', sede: '', dia: 16, paga: 16, monto: 800, lugar: 'banco', comp: 'ninguno', varia: 0.08 },
        { id: 'luz-gam', nombre: 'Luz y agua de Gamarra', tipo: 'luz', sede: 'gam', dia: 18, paga: 17, monto: 320, lugar: 'banco', comp: 'recibo', varia: 0.1 },
        { id: 'luz-oli', nombre: 'Luz y agua de Los Olivos', tipo: 'luz', sede: 'oli', dia: 20, paga: 19, monto: 210, lugar: 'yape', comp: 'recibo', varia: 0.1 }
      ],
      // Lo anotado en los últimos días, en días desde hoy. «anulado»: quedó anulado, con su motivo
      recientes: [
        { dia: -3, hora: '11:15', tipo: 'bolsas', monto: 96, lugar: 'caja-gam', quien: 'dr', comp: 'boleta', numero: 'B003-00001872', nota: 'Bolsas de papel con el logo, 200 unidades', foto: 'boleta-bolsas.jpg' },
        { dia: -2, hora: '10:05', tipo: 'transporte', monto: 12, lugar: 'caja-oli', quien: 'lc', nota: 'Taxi al depósito' },
        { dia: -2, hora: '16:40', tipo: 'publicidad', monto: 120, lugar: 'yape', quien: 'rq', sede: '', nota: 'Anuncio de la campaña de Navidad en Instagram' },
        { dia: -1, hora: '12:10', tipo: 'transporte', monto: 35, lugar: 'caja-gam', quien: 'lc', nota: 'Taxi con mercadería', anulado: { hora: '12:25', quien: 'dr', motivo: 'Se anotó dos veces' } },
        { dia: -1, hora: '12:12', tipo: 'transporte', monto: 35, lugar: 'caja-gam', quien: 'lc', nota: 'Taxi con mercadería' },
        { dia: -1, hora: '17:20', tipo: 'arreglos', monto: 180, lugar: 'caja-gam', quien: 'dr', comp: 'recibo', numero: 'E001-000214', nota: 'Arreglo de la luz del probador', foto: 'recibo-electricista.jpg' }
      ],
      // El día a día de los meses pasados: [tipo, veces al mes, desde, hasta, de dónde sale («caja»: la de una sede), notas]
      variables: [
        ['transporte', 7, 8, 28, 'caja', ['Taxi con mercadería', 'Taxi al depósito', 'Envío a un cliente']],
        ['bolsas', 2, 60, 120, 'caja', ['Bolsas de papel con el logo', 'Cinta y papel de regalo']],
        ['publicidad', 2, 80, 160, 'yape', ['Anuncio en Instagram', 'Volantes para la galería']],
        ['arreglos', 1, 60, 240, 'caja', ['Arreglo de un maniquí', 'Pintura del probador', 'Cambio de focos']],
        ['otros', 2, 10, 60, 'caja', ['Útiles de escritorio', 'Agua para la tienda']]
      ],
      // Lo que el dueño agregó a mano al flujo de caja. «dia»: en cuántos días desde hoy
      aMano: [{ sentido: 'sale', nombre: 'Cuota del préstamo', monto: 950, dia: 11 }]
    }
  });

  /* Los permisos. Anotar un gasto pide el de la caja; anularlo, el de autorizar. Los gastos fijos, los
     tipos, el tope y el colchón son reglas del negocio. El flujo de caja lo ve quien ve la ganancia. */
  Object.assign(D.permisosAcciones, {
    'ga-anotar': 'caja', 'ga-pagar-fijo': 'caja', 'ga-anular': 'autorizar', 'ga-exportar': 'exportar',
    'ga-ajustes': 'ajustes', 'ga-fijo-nuevo': 'ajustes', 'ga-fijo-menu': 'ajustes',
    'fc-agregar': 'ajustes', 'fc-quitar': 'ajustes', 'fc-colchon': 'ajustes'
  });
  // El botón «Anotar un gasto» de «Cajas y su dinero» pide lo mismo
  if (!D.permisosAcciones['anotar-gasto']) D.permisosAcciones['anotar-gasto'] = 'caja';
  Object.assign(D.permisosRutas, {
    'flujo-de-caja': { pide: 'ver-ganancia', titulo: 'Flujo de caja', activo: 'flujo-de-caja',
      texto: 'Cuánto dinero tendrá el negocio en las próximas semanas lo ve quien ve la ganancia.', boton: ['gastos', 'Ir a Gastos'] }
  });

  /* EX-27 (9-dic-2026, a pedido de la fundadora): un gasto de más del monto de «Ajustes de gastos» pide la autorización
     de otra persona solo si el dueño prende esta regla en «Reglas de su tienda». De fábrica no se pide, como toda traba,
     y el gasto queda igual a nombre de quien lo anotó. Quien ya tiene el permiso que pide la regla no le pide nada a
     nadie. El monto sigue en «Ajustes de gastos» (C.gastos().tope). Sale solo si el plan trae Gastos («ruta») */
  var PIN_O_NO = [['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']];
  C.sumarReglas('La caja', [
    { id: 'gasto-autoriza', t: 'Anotar un gasto grande', d: 'Un gasto de más del monto que se pone en Gastos. Si se pide, quien puede autorizarlo no pide nada.', tipo: 'opcion', fabrica: 'no', propuesto: true, ruta: 'gastos', opciones: PIN_O_NO }
  ]);
  // Lo que pide hoy un gasto grande a quien lo anota: el permiso de quien lo autoriza, o null si no pide nada (la regla
  // en «no», o quien anota ya tiene ese permiso)
  function pideGasto() { var v = C.regla('gasto-autoriza'); return v && v !== 'no' && !C.yoPuedo(v) ? v : null; }

  /* ======================== Fechas y formatos ======================== */
  var fMes = new Intl.DateTimeFormat(D.idioma, { month: 'long' }), fMesCorto = new Intl.DateTimeFormat(D.idioma, { month: 'short' });
  function redondo(n) { return Math.round(n * 100) / 100; }
  function suma(l, fn) { return l.reduce(function (a, x) { return a + fn(x); }, 0); }
  function mayus(t) { t = String(t); return t.charAt(0).toUpperCase() + t.slice(1); }
  function monto(x) { return x.monto; }
  // Un mes se nombra «2026-12»
  function per(ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function perPartes(p) { var x = p.split('-'); return [+x[0], +x[1] - 1]; }
  function perMas(p, n) { var x = perPartes(p); return per(new Date(x[0], x[1] + n, 1).getTime()); }
  function perHoy() { return per(C.HOY); }
  // Los nombres de mes van en minúscula, como se escriben en una frase
  function mesLargo(ms) { return fMes.format(new Date(ms)).toLowerCase(); }
  function mesDe(p) { var x = perPartes(p); return mesLargo(new Date(x[0], x[1], 1).getTime()); }
  function mesCorto(ms) { return fMesCorto.format(new Date(ms)).replace('.', '').toLowerCase(); }
  // El día de un mes; si el mes es más corto, su último día
  function diaDelMes(p, dia, hhmm) {
    var x = perPartes(p), ult = new Date(x[0], x[1] + 1, 0).getDate(), h = (hhmm || '12:00').split(':');
    return new Date(x[0], x[1], Math.min(dia, ult), +h[0], +h[1]).getTime();
  }
  // Un número redondo para el tope del eje: 1, 2 o 5 por una potencia de 10
  function tope(max, partes) {
    var paso = max / partes, p = Math.pow(10, Math.floor(Math.log10(paso || 1))), n = paso / p;
    paso = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
    return { paso: paso, max: paso * partes };
  }
  // Un monto corto para rotular un gráfico: «7,460», «16 mil» o, si hay poco sitio, «7.5 mil»
  function corto(n, angosto) {
    var a = Math.abs(n), s = n < 0 ? '-' : '';
    if (a >= 10000) return s + C.numero(Math.round(a / 1000)) + ' mil';
    if (angosto && a >= 1000) return s + C.numero(Math.round(a / 100) / 10) + ' mil';
    return s + C.numero(Math.round(a));
  }
  // Una columna con la punta redonda. «punta» puede quedar arriba o abajo de «base»
  function columna(x0, ancho, punta, base, clase, k) {
    var h = Math.abs(base - punta);
    if (h < 0.5) return '';
    var r = Math.min(4, ancho / 2, h), s = punta < base ? 1 : -1;
    return '<path class="' + clase + '" data-k="' + k + '" d="M' + x0 + ',' + base + 'V' + (punta + s * r) + 'Q' + x0 + ',' + punta + ' ' + (x0 + r) + ',' + punta +
      'H' + (x0 + ancho - r) + 'Q' + (x0 + ancho) + ',' + punta + ' ' + (x0 + ancho) + ',' + (punta + s * r) + 'V' + base + 'Z"/>';
  }
  // El globo que sale al pasar por una columna: «fn(k)» devuelve sus renglones
  function conGlobo(caja, x0, banda, W, fn) {
    var g = caja.querySelector('.g-globo'), svg = caja.querySelector('svg');
    var apagar = function () { caja.querySelectorAll('.g-col.activa').forEach(function (c) { c.classList.remove('activa'); }); };
    svg.addEventListener('pointermove', function (ev) {
      var r = ev.target.closest('.g-toque');
      apagar();
      if (!r) { g.hidden = true; return; }
      var k = +r.dataset.k;
      g.innerHTML = '';
      fn(k).forEach(function (t, i) { var el = document.createElement(i ? 'span' : 'b'); el.textContent = t; g.appendChild(el); });
      g.hidden = false;
      var gw = g.offsetWidth;
      g.style.left = Math.min(W - gw, Math.max(0, x0 + banda * k + banda / 2 - gw / 2)) + 'px';
      g.style.top = '0px';
      caja.querySelectorAll('.g-col[data-k="' + k + '"]').forEach(function (c) { c.classList.add('activa'); });
    });
    svg.addEventListener('pointerleave', function () { g.hidden = true; apagar(); });
  }
  function errorEn(el, sel, txt) { el.querySelector(sel).innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : ''; return !!txt; }
  // Una pantalla se abre si existe, el plan la trae, el rol la puede ver y su módulo está prendido
  function abre(ruta) { return !!ruta && C.existeRuta(ruta) && !C.rutaSinPlan(ruta) && !C.rutaSinPermiso(ruta) && !C.moduloApagado(ruta); }
  // Vuelve a dibujar la pantalla sin perder el lugar
  function repintar() {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0;
    C.resolver();
    c = document.getElementById('contenido');
    if (c) c.scrollTop = y;
  }

  /* ======================== El estado ======================== */
  function tipoEn(lista, id) { return lista.find(function (t) { return t.id === id; }) || lista.find(function (t) { return t.resto; }) || lista[lista.length - 1]; }
  // Quién anota los gastos de una sede en los datos de ejemplo: gente activa de esa sede que lleva caja
  function genteDe(sede) {
    return C.E.equipo.filter(function (m) { return m.situacion === 'activa' && C.puede(m.rol, 'caja') && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0); }).map(function (m) { return m.id; });
  }
  function sembrar() {
    var G = D.gastosEjemplo, R = D.reglasGastos, mov = C.E.dinero.mov, hoyP = per(C.HOY), principal = (C.principal() || C.E.equipo[0]).id;
    // Lo que sembró una versión anterior sale antes de sembrar de nuevo
    for (var i = mov.length - 1; i >= 0; i--) if (mov[i].semilla === 'gastos') mov.splice(i, 1);
    var est = { v: VERSION, sig: 1, tope: R.tope, avisoDias: R.avisoDias, colchon: R.colchon, soloSeguro: false,
      tiposPropios: G.tiposPropios.map(function (t) { return Object.assign({ estado: 'activo' }, C.copia(t)); }),
      fijos: G.fijos.map(function (f) { return { id: f.id, nombre: f.nombre, tipo: f.tipo, sede: f.sede, dia: f.dia, monto: f.monto, lugar: f.lugar, comp: f.comp, estado: 'activo', desde: 0 }; }),
      aMano: G.aMano.map(function (a, k) { return { id: 'm' + (k + 1), sentido: a.sentido, nombre: a.nombre, monto: a.monto, fecha: C.dia(a.dia, '12:00'), quien: principal, estado: 'activo' }; }) };
    var lista = D.tiposGasto.concat(est.tiposPropios);
    var s = 20261204, azar = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    function nuevo(o) {
      var t = tipoEn(lista, o.tipo);
      var m = { tipo: 'gasto', id: 'g' + (est.sig++), fecha: o.fecha, lugar: o.lugar, monto: o.monto, cat: t.nombre, tipoId: t.id, nota: o.nota || '', quien: o.quien,
        sede: o.sede != null ? o.sede : (C.sedeDeCaja(o.lugar) || ''), comp: o.comp || 'ninguno', numero: o.numero || '', foto: o.foto || '', semilla: 'gastos' };
      if (o.fijo) { m.fijo = o.fijo; m.periodo = o.periodo; }
      mov.push(m);
      return m;
    }
    for (var k = R.meses - 1; k >= 0; k--) {
      var p = perMas(hoyP, -k);
      // Los fijos: se pagaron los que ya pasaron su día de pago
      G.fijos.forEach(function (f) {
        var fecha = diaDelMes(p, f.paga || f.dia, '10:30');
        if (fecha >= C.HOY || (k === 0 && f.pendiente)) return;
        var cuanto = f.varia ? Math.round(f.monto * (1 + (azar() - 0.5) * 2 * f.varia)) : f.monto;
        nuevo({ tipo: f.tipo, fecha: fecha, lugar: f.lugar, monto: cuanto, sede: f.sede, comp: f.comp, fijo: f.id, periodo: p,
          quien: f.sede && C.sedeDeCaja(f.lugar) ? (genteDe(f.sede)[0] || principal) : principal, nota: f.nombre });
      });
      // El día a día de los meses pasados
      if (k > 0) G.variables.forEach(function (v) {
        for (var j = 0; j < v[1]; j++) {
          var sede = D.sedes[Math.floor(azar() * D.sedes.length)].id, gente = genteDe(sede);
          nuevo({ tipo: v[0], fecha: diaDelMes(p, 1 + Math.floor(azar() * 27), (9 + Math.floor(azar() * 10)) + ':' + (10 + Math.floor(azar() * 45))),
            lugar: v[4] === 'caja' ? C.sede(sede).caja : v[4], monto: Math.round((v[2] + azar() * (v[3] - v[2])) * 2) / 2, sede: v[4] === 'caja' ? sede : '',
            quien: v[4] === 'caja' ? (gente[Math.floor(azar() * gente.length)] || principal) : principal, nota: v[5][j % v[5].length] });
        }
      });
    }
    // Lo de estos días. Un gasto anulado deja su movimiento de vuelta, con la fecha en que se anuló
    G.recientes.forEach(function (r) {
      var m = nuevo({ tipo: r.tipo, fecha: C.dia(r.dia, r.hora), lugar: r.lugar, monto: r.monto, sede: r.sede, comp: r.comp, numero: r.numero, foto: r.foto, quien: r.quien, nota: r.nota });
      if (!r.anulado) return;
      m.anulado = { fecha: C.dia(r.dia, r.anulado.hora), quien: r.anulado.quien, motivo: r.anulado.motivo };
      mov.push({ tipo: 'ajuste', fecha: m.anulado.fecha, lugar: m.lugar, monto: m.monto, texto: 'Gasto anulado: ' + m.cat.toLowerCase(), nota: m.anulado.motivo, quien: m.anulado.quien, gasto: m.id, semilla: 'gastos' });
    });
    return est;
  }
  // El estado de gastos: sus reglas, los tipos propios, los gastos fijos y lo agregado a mano al flujo.
  // Los gastos mismos están en el libro del dinero. «Empezar de cero» lo vuelve a sembrar.
  function S() { var E = C.E; if (!E.gastos || E.gastos.v !== VERSION) { E.gastos = sembrar(); C.guardar(); } return E.gastos; }
  C.gastos = S;
  // Quien lea el libro del dinero encuentra los gastos de ejemplo, aunque no haya abierto esta pantalla
  var movs0 = C.movimientosDinero;
  C.movimientosDinero = function (desde) { S(); return movs0(desde); };

  /* ======================== Lo que preguntan las pantallas ======================== */
  function tipos(todos) { return D.tiposGasto.concat(S().tiposPropios).filter(function (t) { return todos || !t.estado || t.estado === 'activo'; }); }
  function tipoPorId(id) { return tipoEn(D.tiposGasto.concat(S().tiposPropios), id); }
  // El tipo de un gasto. Lo anotado antes de esta pantalla trae solo su nombre: se busca por nombre o por alias
  function tipoDe(m) {
    var l = D.tiposGasto.concat(S().tiposPropios), t = m.tipoId && l.find(function (x) { return x.id === m.tipoId; }), n = C.norm(m.cat);
    return t || l.find(function (x) { return C.norm(x.nombre) === n || (x.alias || []).some(function (a) { return C.norm(a) === n; }); }) || tipoEn(l, '');
  }
  // Lo anotado con un nombre que no es de ningún tipo cae en «Otros» y lleva su nombre de entonces: «Otros (comisiones del banco)»
  function nombreTipo(m) {
    var t = tipoDe(m), n = C.norm(m.cat);
    var suyo = !m.cat || !!m.tipoId || C.norm(t.nombre) === n || (t.alias || []).some(function (a) { return C.norm(a) === n; });
    return suyo ? t.nombre : t.nombre + ' (' + m.cat.toLowerCase() + ')';
  }
  // Todos los gastos del libro, también los anulados. A los que no tienen número se les pone uno
  function todos() {
    var s = S(), cambio = false, l = C.E.dinero.mov.filter(function (m) { return m.tipo === 'gasto'; });
    l.forEach(function (m) { if (!m.id) { m.id = 'g' + (s.sig++); cambio = true; } });
    if (cambio) C.guardar();
    // La comisión de la tarjeta (dinero.js) también es un gasto: sale aquí, pero no se guarda ni se anula aquí.
    // Si se corrigió el cobro, ya no es un gasto
    return l.concat(C.comisionesTarjeta ? C.comisionesTarjeta(0).filter(function (g) { return !g.devuelta && !g.anulado; }) : []);
  }
  function gasto(id) { return todos().find(function (m) { return m.id === id; }); }
  function vivo(m) { return !m.anulado; }
  // Fijo: lo que se pagó de un gasto fijo, o un gasto de un tipo que se paga cada mes (los sueldos)
  function esFijo(m) { return !!m.fijo || !!tipoDe(m).fijo; }
  function sedeDe(m) { return m.sede != null ? m.sede : (C.sedeDeCaja(m.lugar) || ''); }
  function nombreSede(id) { return id ? C.sede(id).nombre : 'Todo el negocio'; }
  function compDe(id) { return D.comprobantesGasto.find(function (c) { return c.id === id; }) || D.comprobantesGasto[D.comprobantesGasto.length - 1]; }
  function textoComp(m) { var c = compDe(m.comp); return c.sin ? c.nombre : c.nombre + (m.numero ? ' ' + m.numero : ''); }
  // Quien ve la ganancia ve los gastos de todo el negocio. Los demás, lo de hoy
  function veTodo() { return C.yoPuedo('ver-ganancia'); }
  function misSedes() { var m = C.miembro(C.E.sesion.persona); return !m ? [] : m.sedes === 'todas' ? D.sedes.map(function (s) { return s.id; }) : m.sedes; }
  function misCajas() { var s = misSedes(); return D.cajas.filter(function (c) { return s.indexOf(c.sede) >= 0; }).map(function (c) { return c.id; }); }
  /* Lo que ve cada quien. Sin el permiso de ver la ganancia: solo lo que anotó hoy. Quien además
     autoriza ve lo que salió hoy de las cajas de sus sedes, porque es quien lo puede anular. */
  function visibles() {
    var l = todos();
    if (veTodo()) return l;
    var yo = C.E.sesion.persona, cajas = misCajas(), autoriza = C.yoPuedo('autorizar');
    return l.filter(function (m) { return C.diasHasta(m.fecha) === 0 && (m.quien === yo || (autoriza && cajas.indexOf(m.lugar) >= 0)); });
  }
  function delPeriodo(p) { return todos().filter(function (m) { return vivo(m) && per(m.fecha) === p; }); }
  // De dónde puede salir un gasto: quien ve la ganancia o autoriza, de cualquier lugar; los demás, de las cajas de sus sedes
  function lugaresParaGasto() {
    var todo = C.cumple({ alguno: ['ver-ganancia', 'autorizar'] }), cajas = misCajas();
    var l = D.lugaresDinero.filter(function (x) { return todo || cajas.indexOf(x.id) >= 0; });
    return l.length ? l : [C.lugar(C.sede(C.E.sesion.sede).caja)];
  }
  function opcionesLugar(sel, lista, conSaldo) {
    var ve = conSaldo && C.veSaldos();
    return lista.map(function (l) { return '<option value="' + e(l.id) + '"' + (l.id === sel ? ' selected' : '') + '>' + e(l.nombre) + (ve ? ', hay ' + e(C.soles(C.saldoLugar(l.id))) : '') + '</option>'; }).join('');
  }
  function opcionesSede(sel) {
    return D.sedes.map(function (s) { return '<option value="' + e(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + e(s.nombre) + '</option>'; }).join('') +
      '<option value=""' + (!sel ? ' selected' : '') + '>Todo el negocio</option>';
  }

  /* ---------- Los gastos fijos ---------- */
  function fijo(id) { return S().fijos.find(function (f) { return f.id === id; }); }
  function fijosActivos() { return S().fijos.filter(function (f) { return f.estado === 'activo'; }); }
  function pagoDe(f, p) { return todos().find(function (m) { return m.fijo === f.id && m.periodo === p && vivo(m); }); }
  // El próximo mes que falta pagar de un gasto fijo y cuándo vence
  function venceFijo(f) {
    var p = perHoy(), v = diaDelMes(p, f.dia, '18:00');
    if (pagoDe(f, p) || (f.desde && v < f.desde)) { p = perMas(p, 1); v = diaDelMes(p, f.dia, '18:00'); }
    return { p: p, vence: v };
  }
  function estadoFijo(f) {
    if (f.estado !== 'activo') return { clave: 'pausa', orden: 4, t: 'En pausa', tono: 'neutro', ic: 'pause' };
    var pago = pagoDe(f, perHoy()), x = venceFijo(f), d = C.diasHasta(x.vence);
    if (pago) return { clave: 'pagado', orden: 3, t: 'Pagado el ' + C.fecha(pago.fecha), tono: 'ok', ic: 'circle-check', vence: x.vence, p: x.p, pago: pago };
    if (d < 0) return { clave: 'vencido', orden: 0, t: mayus(C.cuando(x.vence, 'vence', 'venció')), tono: 'error', ic: 'alert', vence: x.vence, p: x.p };
    if (d <= S().avisoDias) return { clave: 'pronto', orden: 1, t: mayus(C.cuando(x.vence, 'vence', 'venció')), tono: 'aviso', ic: 'clock', vence: x.vence, p: x.p };
    return { clave: 'falta', orden: 2, t: 'Vence el ' + C.fecha(x.vence), tono: 'neutro', ic: 'calendar', vence: x.vence, p: x.p };
  }
  // Los gastos fijos que ve cada quien: todos, o solo los que se pagan desde una caja de sus sedes
  function fijosVisibles() {
    var cajas = misCajas();
    return fijosActivos().filter(function (f) { return veTodo() || cajas.indexOf(f.lugar) >= 0; });
  }
  // Los que ya vencieron o vencen pronto
  function porPagar() {
    return fijosVisibles().map(function (f) { return { f: f, est: estadoFijo(f) }; })
      .filter(function (x) { return x.est.clave === 'vencido' || x.est.clave === 'pronto'; })
      .sort(function (a, b) { return a.est.vence - b.est.vence; });
  }

  /* ======================== Anotar un gasto: cuánto, en qué y de dónde ======================== */
  function abrirAnotar(o) {
    var s = S(), f = o.fijo || null, yo = C.E.sesion.persona, lugares = lugaresParaGasto(), cajaMia = C.sede(C.E.sesion.sede).caja;
    var hay = function (id) { return lugares.some(function (l) { return l.id === id; }); };
    var de = f && hay(f.lugar) ? f.lugar : hay(cajaMia) ? cajaMia : lugares[0].id;
    var est = { tipo: f ? f.tipo : '', comp: f ? f.comp : 'ninguno', foto: '' };
    // La nota de un gasto grande sale solo si a quien anota se lo van a pedir (regla «Anotar un gasto grande»)
    var pide = pideGasto(), pin = pide && C.permisoDef(pide);
    C.panel({
      titulo: f ? 'Pagar un gasto fijo' : 'Anotar un gasto',
      html: (f ? '<p class="aviso info">' + C.ic('calendar-clock', 'ic-16') + '<span><b>' + e(f.nombre) + '</b>, ' + e(mesDe(venceFijo(f).p)) + '. Confirme cuánto pagó y de dónde salió.</span></p>' : '') +
        '<div class="campo"><label for="g-monto">¿Cuánto gastó?</label><input class="control control-monto" id="g-monto" inputmode="decimal" data-foco placeholder="0.00" value="' + (f ? f.monto.toFixed(2) : '') + '"><div id="g-error"></div>' +
          (pide ? '<span class="campo__nota">Un gasto de más de ' + C.soles(s.tope) + ' pide ' + C.elPin() + ' ' + e(pin ? pin.quien.replace(/^el /, 'del ').replace(/^(?!del )/, 'de ') : 'de quien autoriza') + '. <span class="etiqueta">Propuesta</span></span>' : '') + '</div>' +
        '<div class="campo"><span class="campo__rotulo" id="r-cat">¿En qué?</span><div class="chips" role="radiogroup" aria-labelledby="r-cat">' +
          tipos().map(function (t) { return '<button type="button" class="chip" role="radio" aria-pressed="' + (t.id === est.tipo) + '" aria-checked="' + (t.id === est.tipo) + '" data-cat="' + e(t.id) + '">' + e(t.nombre) + '</button>'; }).join('') + '</div><div id="g-error-tipo"></div></div>' +
        '<div class="campo"><label for="g-de">¿De dónde salió?</label><select class="control" id="g-de">' + opcionesLugar(de, lugares, true) + '</select></div>' +
        '<div class="campo"><label for="g-nota">Nota (si quiere)</label><input class="control" id="g-nota" placeholder="Por ejemplo: taxi para traer la mercadería"></div>' +
        '<details class="desplegable"' + (f ? ' open' : '') + '><summary><span>Comprobante, foto y sede</span>' + C.ic('chevron-down', 'ic-16 chev') + '</summary><div class="bloque">' +
          '<div class="campo"><span class="campo__rotulo" id="r-comp">¿Con qué comprobante?</span><div class="chips" role="radiogroup" aria-labelledby="r-comp">' +
            D.comprobantesGasto.map(function (c) { return '<button type="button" class="chip" role="radio" aria-pressed="' + (c.id === est.comp) + '" aria-checked="' + (c.id === est.comp) + '" data-comp="' + e(c.id) + '">' + e(c.nombre) + '</button>'; }).join('') + '</div></div>' +
          '<div class="campo"><label for="g-numero">Número del comprobante (si tiene)</label><input class="control mono" id="g-numero" placeholder="F001-000123"></div>' +
          '<div class="campo"><span class="campo__rotulo">Foto del comprobante</span><div id="g-foto"></div></div>' +
          '<div class="campo"><label for="g-sede">¿De qué sede es el gasto?</label><select class="control" id="g-sede">' + opcionesSede(f ? f.sede : (C.sedeDeCaja(de) || '')) + '</select></div>' +
        '</div></details>',
      pie: '<button class="btn btn-principal" id="ok-gasto">' + C.ic('check') + (f ? 'Ya lo pagué' : 'Anotar el gasto') + '</button>',
      alMontar: function (el) {
        var marcar = function (grupo, attr, b) { el.querySelectorAll('[aria-labelledby="' + grupo + '"] [' + attr + ']').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); x.setAttribute('aria-checked', String(x === b)); }); };
        var foto = function () {
          el.querySelector('#g-foto').innerHTML = est.foto
            ? '<div class="fila-ajuste"><span class="fila-ajuste__texto">' + C.estadoHTML({ t: 'Foto adjunta', tono: 'ok', ic: 'image' }) + '<span class="suave chico mono">' + e(est.foto) + '</span></span><button type="button" class="btn btn-2" data-foto="quitar">' + C.ic('x') + 'Quitar</button></div>'
            : '<button type="button" class="btn btn-2" data-foto="poner">' + C.ic('camera') + 'Tomar o subir una foto</button>';
        };
        foto();
        el.querySelector('.panel__cuerpo').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-cat]'), c = ev.target.closest('[data-comp]'), ft = ev.target.closest('[data-foto]');
          if (b) { est.tipo = b.dataset.cat; marcar('r-cat', 'data-cat', b); errorEn(el, '#g-error-tipo', ''); }
          if (c) { est.comp = c.dataset.comp; marcar('r-comp', 'data-comp', c); }
          // En la maqueta la foto es de mentira: queda el nombre del archivo
          if (ft) { est.foto = ft.dataset.foto === 'poner' ? 'comprobante-' + C.fecha(C.ahora()).replace(/\//g, '-') + '.jpg' : ''; foto(); }
        });
        el.querySelector('#g-de').addEventListener('change', function () { if (!f) el.querySelector('#g-sede').value = C.sedeDeCaja(this.value) || ''; });
        el.querySelector('#ok-gasto').addEventListener('click', function () {
          var n = C.leerMonto(el.querySelector('#g-monto').value), lugar = el.querySelector('#g-de').value;
          var malMonto = isNaN(n) || n <= 0 ? 'Escriba cuánto gastó.' : n > C.saldoLugar(lugar) + 0.005
            ? (C.veSaldos() ? 'En ' + C.lugar(lugar).nombre + ' hay ' + C.soles(C.saldoLugar(lugar)) + '. Elija otro lugar.' : 'En ' + C.lugar(lugar).nombre + ' no alcanza para ese gasto. Elija otro lugar.') : '';
          errorEn(el, '#g-error', malMonto);
          errorEn(el, '#g-error-tipo', est.tipo ? '' : 'Elija en qué gastó.');
          if (malMonto) { el.querySelector('#g-monto').focus(); return; }
          if (!est.tipo) return;
          var t = tipoPorId(est.tipo), cuanto = redondo(n);
          var hacer = function (autorizo) {
            var m = { tipo: 'gasto', id: 'g' + (s.sig++), fecha: C.ahora(), lugar: lugar, monto: cuanto, cat: t.nombre, tipoId: t.id, nota: el.querySelector('#g-nota').value.trim(), quien: yo,
              sede: el.querySelector('#g-sede').value, comp: est.comp, numero: compDe(est.comp).sin ? '' : el.querySelector('#g-numero').value.trim(), foto: est.foto };
            if (f) { m.fijo = f.id; m.periodo = venceFijo(f).p; }
            if (autorizo) m.autorizo = autorizo;
            C.E.dinero.mov.push(m); C.guardar(); C.cerrarTodo(); C.resolver();
            C.aviso((f ? 'Pagó ' + f.nombre.charAt(0).toLowerCase() + f.nombre.slice(1) + ': ' + C.soles(m.monto) + '.' : 'Anotó un gasto de ' + C.soles(m.monto) + ' en ' + t.nombre.toLowerCase() + '.') +
              (C.veSaldos() ? ' En ' + C.lugar(lugar).nombre + ' quedan ' + C.soles(C.saldoLugar(lugar)) + '.' : ''),
              { boton: 'Deshacer', fn: function () { var i = C.E.dinero.mov.indexOf(m); if (i >= 0) C.E.dinero.mov.splice(i, 1); C.guardar(); C.resolver(); } });
          };
          // Por encima del monto, si la regla «Anotar un gasto grande» lo pide, quien no tiene ese permiso pide la
          // autorización de quien sí (EX-27: de fábrica no se pide y el gasto queda a su nombre)
          if (cuanto > s.tope && pideGasto() && typeof C.autorizar === 'function') {
            C.autorizar({ accion: 'anotar un gasto de ' + C.soles(cuanto), regla: 'gasto-autoriza', quien: yo,
              porque: 'Un gasto de más de ' + C.soles(s.tope) + ' pide una autorización: lo dice la regla «' + C.reglaDef('gasto-autoriza').t + '». El dueño cambia la regla en Ajustes y el monto en Gastos.', alOk: hacer });
          } else hacer(null);
        });
      }
    });
  }
  /* El «Anotar un gasto» de toda la maqueta (Cajas y su dinero, el buscador) abre este panel cuando
     el plan trae Gastos y el módulo está prendido. Si no, queda el de siempre. */
  var anotar0 = C.anotarGasto;
  C.anotarGasto = function () {
    if (!C.tieneFuncion('gastos') || C.moduloApagado('gastos')) { if (anotar0) anotar0(); return; }
    abrirAnotar({});
  };
  /* Propuesta (8-dic-2026), «Su caja» del punto de venta (pdv.js): una salida de dinero que es un gasto se anota igual
     que aquí, con estos tipos y su número, y sale en Gastos. Sin el plan o con el módulo apagado no hay nada: la caja
     usa la lista básica de siempre (D.gastos). «tope»: desde cuánto un gasto es grande; lo que pide un gasto grande lo
     dice la regla «Anotar un gasto grande» (gasto-autoriza), que de fábrica no pide nada. */
  C.gastosDeCaja = function () {
    if (!C.tieneFuncion('gastos') || C.moduloApagado('gastos')) return null;
    var s = S();
    // «regla»: la que dice si un gasto de más del monto pide la autorización de otra persona (de fábrica, no: EX-27)
    return { tipos: tipos().map(function (t) { return { id: t.id, nombre: t.nombre }; }), tope: s.tope, regla: 'gasto-autoriza',
      nuevo: function (o) {
        var t = tipoPorId(o.tipo);
        return { tipo: 'gasto', id: 'g' + (s.sig++), fecha: o.fecha, lugar: o.lugar, monto: redondo(o.monto), cat: t.nombre, tipoId: t.id, nota: o.nota || '', quien: o.quien,
          sede: C.sedeDeCaja(o.lugar) || '', comp: 'ninguno', numero: '', foto: '' };
      } };
  };

  /* ======================== Un gasto, y anularlo ======================== */
  function verGasto(id) {
    var m = gasto(id);
    if (!m) return;
    var f = m.fijo ? fijo(m.fijo) : null;
    var filas = [['Cuándo', C.diaHora(m.fecha)], ['En qué', e(nombreTipo(m))], ['Sede', e(nombreSede(sedeDe(m)))], ['Salió de', e(C.lugar(m.lugar).nombre)],
      // La comisión de la tarjeta se anota sola al cobrar: dice quién cobró y lleva a su venta
      ['Comprobante', e(textoComp(m))], [m.auto ? 'Cobró la venta' : 'Lo anotó', e(C.persona(m.quien).nombre)]];
    if (m.auto && m.venta) filas.push(['Venta', '<a href="#venta-' + e(m.venta) + '" class="mono">' + e(m.venta) + '</a>']);
    // Con PIN o tocando su nombre (EX-27): el gasto guarda quién autorizó, no cómo
    if (m.autorizo) filas.push(['Lo autorizó', e(C.persona(m.autorizo).nombre)]);
    if (f) filas.push(['Gasto fijo', e(f.nombre) + ', ' + e(mesDe(m.periodo))]);
    C.panel({
      titulo: 'Un gasto',
      html: (m.anulado ? '<div class="aviso error">' + C.ic('ban', 'ic-16') + '<span><b>Anulado.</b> Lo anuló ' + e(C.persona(m.anulado.quien).nombre) + ' el ' + C.diaHora(m.anulado.fecha).toLowerCase() +
          '. Motivo: ' + e(m.anulado.motivo.toLowerCase()) + '. El dinero volvió a ' + e(C.lugar(m.lugar).nombre) + '.</span></div>' : '') +
        '<div class="vuelto"><span>' + (m.anulado ? 'Era de' : 'Gastó') + '</span><b class="num' + (m.anulado ? ' ga-anulado' : '') + '">' + C.soles(m.monto) + '</b></div>' +
        (m.nota ? '<p>' + e(m.nota) + '</p>' : '') +
        '<dl class="resumen-filas resumen-izq">' + filas.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>' +
        (m.foto ? '<figure class="ga-foto"><div class="ga-foto__papel" aria-hidden="true">' + C.ic('receipt', 'ic-28') + '<i></i><i></i><i></i></div><figcaption class="suave chico">Foto del comprobante: <span class="mono">' + e(m.foto) + '</span></figcaption></figure>'
          : m.auto ? '<p class="suave chico">Se anotó sola al cobrar con tarjeta: el banco la descuenta de lo que le deposita. No se anula aquí; si se corrige el cobro de la venta, deja de contar.</p>'
          : '<p class="suave chico">No tiene foto del comprobante.</p>'),
      pie: !m.anulado && !m.auto && C.puedeAccion('ga-anular') ? '<button class="btn btn-2" data-accion="ga-anular" data-id="' + e(m.id) + '">' + C.ic('ban') + 'Anular este gasto</button>' : ''
    });
  }
  function anular(id) {
    var m = gasto(id);
    if (!m || m.anulado) return;
    var est = { motivo: '' };
    C.cerrarTodo();
    C.panel({
      titulo: 'Anular un gasto',
      html: '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>El gasto no se borra: queda en la lista como anulado, con su motivo, y ' + C.soles(m.monto) + ' vuelven a ' + e(C.lugar(m.lugar).nombre) + '.</span></p>' +
        '<dl class="resumen-filas resumen-izq"><dt>Gasto</dt><dd>' + e(nombreTipo(m)) + ', ' + C.soles(m.monto) + '</dd><dt>Cuándo</dt><dd>' + C.diaHora(m.fecha) + '</dd><dt>Lo anotó</dt><dd>' + e(C.persona(m.quien).nombre) + '</dd></dl>' +
        '<div class="campo"><span class="campo__rotulo" id="r-motivo">¿Por qué lo anula?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="r-motivo">' +
          D.motivosAnularGasto.map(function (t) { return '<button type="button" class="opcion" role="radio" aria-checked="false" data-motivo="' + e(t) + '">' + e(t) + '</button>'; }).join('') + '</div><div id="ga-error-motivo"></div></div>' +
        '<div class="campo"><label for="ga-detalle">Algo más (si quiere)</label><input class="control" id="ga-detalle"></div>',
      pie: '<button class="btn btn-peligro" id="ok-anular">' + C.ic('ban') + 'Anular el gasto</button>',
      alMontar: function (el) {
        el.querySelector('[aria-labelledby="r-motivo"]').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-motivo]'); if (!b) return;
          est.motivo = b.dataset.motivo;
          el.querySelectorAll('[data-motivo]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
          errorEn(el, '#ga-error-motivo', '');
        });
        el.querySelector('#ok-anular').addEventListener('click', function () {
          if (errorEn(el, '#ga-error-motivo', est.motivo ? '' : 'Elija el motivo.')) return;
          var extra = el.querySelector('#ga-detalle').value.trim(), yo = C.E.sesion.persona, mov = C.E.dinero.mov;
          m.anulado = { fecha: C.ahora(), quien: yo, motivo: est.motivo + (extra ? ': ' + extra : '') };
          // El libro solo se anexa: el dinero vuelve con un movimiento nuevo
          var vuelta = { tipo: 'ajuste', fecha: m.anulado.fecha, lugar: m.lugar, monto: m.monto, texto: 'Gasto anulado: ' + m.cat.toLowerCase(), nota: m.anulado.motivo, quien: yo, gasto: m.id };
          mov.push(vuelta); C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Anuló el gasto. ' + C.soles(m.monto) + ' volvieron a ' + C.lugar(m.lugar).nombre + '.', { icono: 'ban', boton: 'Deshacer', fn: function () {
            delete m.anulado; var i = mov.indexOf(vuelta); if (i >= 0) mov.splice(i, 1); C.guardar(); C.resolver();
          } });
        });
      }
    });
  }

  /* ======================== Los gastos fijos: agregar, cambiar, pausar ======================== */
  function editarFijo(f) {
    var s = S(), nuevo = !f;
    C.panel({
      titulo: nuevo ? 'Agregar un gasto fijo' : 'Cambiar un gasto fijo',
      html: '<div class="campo"><label for="gf-nombre">¿Qué es?</label><input class="control" id="gf-nombre" data-foco placeholder="Por ejemplo: alquiler del depósito" value="' + e(f ? f.nombre : '') + '"><div id="gf-error-nombre"></div></div>' +
        '<div class="campo"><label for="gf-tipo">Tipo de gasto</label><select class="control" id="gf-tipo">' + tipos().map(function (t) { return '<option value="' + e(t.id) + '"' + (f && f.tipo === t.id ? ' selected' : '') + '>' + e(t.nombre) + '</option>'; }).join('') + '</select></div>' +
        '<div class="form-par"><div class="campo"><label for="gf-monto">Cuánto es, más o menos</label><input class="control control-monto" id="gf-monto" inputmode="decimal" placeholder="0.00" value="' + (f ? f.monto.toFixed(2) : '') + '"></div>' +
          '<div class="campo"><label for="gf-dia">Día del mes en que vence</label><input class="control" id="gf-dia" inputmode="numeric" placeholder="5" value="' + (f ? f.dia : '') + '"></div></div>' +
        '<div id="gf-error"></div><p class="campo__nota">Si el mes es más corto, vence su último día. Le avisamos ' + C.cuenta(s.avisoDias, 'día', 'días') + ' antes.</p>' +
        '<div class="campo"><label for="gf-lugar">De dónde se suele pagar</label><select class="control" id="gf-lugar">' + opcionesLugar(f ? f.lugar : 'banco', D.lugaresDinero, false) + '</select></div>' +
        '<div class="campo"><label for="gf-sede">De qué sede es</label><select class="control" id="gf-sede">' + opcionesSede(f ? f.sede : '') + '</select></div>',
      pie: '<button class="btn btn-principal" id="ok-fijo">' + C.ic('check') + (nuevo ? 'Agregar' : 'Guardar') + '</button>',
      alMontar: function (el) {
        el.querySelector('#ok-fijo').addEventListener('click', function () {
          var nombre = el.querySelector('#gf-nombre').value.trim(), n = C.leerMonto(el.querySelector('#gf-monto').value), dia = parseInt(el.querySelector('#gf-dia').value, 10);
          var m1 = errorEn(el, '#gf-error-nombre', nombre ? '' : 'Escriba qué es.');
          var m2 = errorEn(el, '#gf-error', isNaN(n) || n <= 0 ? 'Escriba cuánto es, más o menos.' : !(dia >= 1 && dia <= 31) ? 'Escriba un día del 1 al 31.' : '');
          if (m1 || m2) return;
          var datos = { nombre: nombre, tipo: el.querySelector('#gf-tipo').value, monto: redondo(n), dia: dia, lugar: el.querySelector('#gf-lugar').value, sede: el.querySelector('#gf-sede').value };
          var antes = f ? C.copia(f) : null;
          if (nuevo) { f = Object.assign({ id: 'f' + (s.sig++), comp: 'recibo', estado: 'activo', desde: C.HOY }, datos); s.fijos.push(f); } else Object.assign(f, datos);
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso(nuevo ? 'Agregó el gasto fijo «' + nombre + '».' : 'Guardó los cambios de «' + nombre + '».', { boton: 'Deshacer', fn: function () {
            if (antes) Object.assign(f, antes); else f.estado = 'eliminado';
            C.guardar(); C.resolver();
          } });
        });
      }
    });
  }
  function estadoDeFijo(f, estado, texto) {
    var antes = f.estado;
    f.estado = estado; C.guardar(); C.resolver();
    C.aviso(texto, { icono: estado === 'activo' ? 'play' : estado === 'inactivo' ? 'pause' : 'ban', boton: 'Deshacer', fn: function () { f.estado = antes; C.guardar(); C.resolver(); } });
  }

  /* ======================== Ajustes de gastos: el tope, el aviso y los tipos ======================== */
  function abrirAjustes() {
    var s = S(), propios = C.copia(s.tiposPropios);
    // El monto vive aquí; si un gasto grande pide una autorización, y de quién, lo dice la regla «Anotar un gasto grande».
    // Apagada (así viene de fábrica), la nota no promete nada: dice dónde se prende
    var regla = C.regla('gasto-autoriza'), pin = regla && regla !== 'no' ? C.permisoDef(regla) : null;
    var reglas = C.rutaSinPermiso('ajustes-reglas') ? 'Reglas de su tienda' : '<a href="#ajustes-reglas">Reglas de su tienda</a>';
    C.panel({
      titulo: 'Ajustes de gastos',
      html: '<div class="campo"><label for="ga-tope">' + (pin ? 'Desde cuánto un gasto pide ' + (C.conPin('autoriza') ? 'un PIN' : 'un visto bueno') : 'Desde cuánto un gasto es grande') + '</label><input class="control control-monto" id="ga-tope" inputmode="decimal" value="' + s.tope.toFixed(2) + '">' +
          '<span class="campo__nota">' + (pin ? 'Un gasto de más de este monto lo autoriza ' + e(pin.quien) + (C.conPin('autoriza') ? ' con su PIN' : '') + '.'
            : 'Hoy un gasto grande no pide nada: queda a nombre de quien lo anotó. Eso lo cambia la regla «' + e(C.reglaDef('gasto-autoriza').t) + '», en ' + reglas + '.') +
          ' <span class="etiqueta">Propuesta</span></span><div id="ga-error-tope"></div></div>' +
        '<div class="campo"><label for="ga-dias">Avisar de un gasto fijo cuántos días antes</label><input class="control control-auto" id="ga-dias" inputmode="numeric" value="' + s.avisoDias + '">' +
          '<span class="campo__nota">El aviso sale en Inicio y arriba de esta pantalla. <span class="etiqueta">Propuesta</span></span><div id="ga-error-dias"></div></div>' +
        '<div class="campo"><span class="campo__rotulo">Sus tipos de gasto</span><div class="tabla-caja lista-simple" id="ga-tipos"></div></div>' +
        '<div class="campo"><label for="ga-tipo-nuevo">Agregar un tipo</label><div class="campo__fila"><input class="control" id="ga-tipo-nuevo" placeholder="Por ejemplo: uniformes"><button type="button" class="btn btn-2" id="ga-tipo-mas">' + C.ic('plus') + 'Agregar</button></div><div id="ga-error-tipo"></div></div>',
      pie: '<button class="btn btn-principal" id="ok-ajustes">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        var pintar = function () {
          el.querySelector('#ga-tipos').innerHTML = D.tiposGasto.map(function (t) {
            return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic(t.icono) + '</span><span class="fila-ajuste__texto"><b>' + e(t.nombre) + '</b><span class="suave chico">Viene de fábrica</span></span></div>';
          }).join('') + propios.filter(function (t) { return t.estado !== 'eliminado'; }).map(function (t) {
            return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic(t.icono) + '</span><span class="fila-ajuste__texto"><b>' + e(t.nombre) + '</b><span class="suave chico">' + (t.estado === 'activo' ? 'Lo agregó usted' : 'Apagado: ya no sale al anotar') + '</span></span>' +
              '<label class="interruptor"><input type="checkbox" data-tipo="' + e(t.id) + '"' + (t.estado === 'activo' ? ' checked' : '') + '><span class="pista"></span><span class="oculto">Usar ' + e(t.nombre) + '</span></label></div>';
          }).join('');
        };
        pintar();
        el.querySelector('#ga-tipos').addEventListener('change', function (ev) {
          var t = propios.find(function (x) { return x.id === ev.target.dataset.tipo; });
          if (t) { t.estado = ev.target.checked ? 'activo' : 'inactivo'; pintar(); }
        });
        el.querySelector('#ga-tipo-mas').addEventListener('click', function () {
          var c = el.querySelector('#ga-tipo-nuevo'), nombre = c.value.trim(), n = C.norm(nombre);
          var repetido = D.tiposGasto.concat(propios).some(function (t) { return C.norm(t.nombre) === n; });
          if (errorEn(el, '#ga-error-tipo', !nombre ? 'Escriba el nombre del tipo.' : repetido ? 'Ya tiene un tipo con ese nombre.' : '')) return;
          propios.push({ id: 't' + (s.sig++), nombre: nombre, icono: 'tag', estado: 'activo' });
          c.value = ''; pintar();
        });
        el.querySelector('#ok-ajustes').addEventListener('click', function () {
          var t = C.leerMonto(el.querySelector('#ga-tope').value), d = parseInt(el.querySelector('#ga-dias').value, 10);
          var m1 = errorEn(el, '#ga-error-tope', isNaN(t) || t < 0 ? 'Escriba un monto.' : ''), m2 = errorEn(el, '#ga-error-dias', !(d >= 0 && d <= 30) ? 'Escriba de 0 a 30 días.' : '');
          if (m1 || m2) return;
          var antes = { tope: s.tope, avisoDias: s.avisoDias, tiposPropios: s.tiposPropios };
          s.tope = redondo(t); s.avisoDias = d; s.tiposPropios = propios;
          C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Guardó los ajustes de gastos.', { boton: 'Deshacer', fn: function () { Object.assign(s, antes); C.guardar(); C.resolver(); } });
        });
      }
    });
  }

  /* ======================== La pantalla «Gastos» ======================== */
  var vista = { tab: 'resumen', mes: '', sede: 'todas', tipo: 'todos' };
  function enSede(m) { return vista.sede === 'todas' || sedeDe(m) === vista.sede; }
  // Lo gastado en cada uno de los últimos meses, con lo fijo aparte
  function serieMeses() {
    var r = [], p0 = perHoy();
    for (var k = D.reglasGastos.meses - 1; k >= 0; k--) {
      var p = perMas(p0, -k), l = delPeriodo(p).filter(enSede), f = suma(l.filter(esFijo), monto), t = suma(l, monto);
      r.push({ p: p, fijo: redondo(f), resto: redondo(t - f), total: redondo(t), hoy: k === 0 });
    }
    return r;
  }
  // Un gasto en un renglón que se toca: sirve en la lista del celular, en «lo último» y para quien ve solo lo suyo
  function filaToque(m) {
    return '<button class="fila-movil" data-accion="ga-ver" data-id="' + e(m.id) + '"><b class="fila-movil__titulo">' + e(nombreTipo(m)) + '</b><b class="fila-movil__monto num' + (m.anulado ? ' ga-anulado' : '') + '">' + C.soles(m.monto) + '</b>' +
      (m.anulado ? '<span class="fila-movil__estado">' + C.estadoHTML({ t: 'Anulado: ' + m.anulado.motivo.toLowerCase(), tono: 'error', ic: 'ban' }) + '</span>' : '') +
      '<span class="fila-movil__meta suave chico">' + C.diaHora(m.fecha) + ', ' + e(C.lugar(m.lugar).nombre) + ', ' + e(C.persona(m.quien).corto) + (m.nota ? '. ' + e(m.nota) : '') + '</span></button>';
  }
  function porPagarHTML(l) {
    return '<section class="tarjeta-plana ga-por-pagar" aria-label="Gastos fijos por pagar"><div class="lista-simple">' + l.map(function (x) {
      var f = x.f;
      return '<div class="fila-ajuste"><span class="tarea__ico tono-' + x.est.tono + '">' + C.ic(tipoPorId(f.tipo).icono) + '</span>' +
        '<span class="fila-ajuste__texto"><b>' + e(f.nombre) + '</b>' + C.estadoHTML(x.est) + '</span>' +
        '<span class="fila-ajuste__fin"><b class="num">' + C.soles(f.monto) + '</b><button class="btn btn-2" data-accion="ga-pagar-fijo" data-id="' + e(f.id) + '">' + C.ic('check') + 'Ya lo pagué</button></span></div>';
    }).join('') + '</div></section>';
  }

  function htmlResumen(p) {
    var esHoy = p === perHoy(), antes = perMas(p, -1), l = delPeriodo(p).filter(enSede);
    var total = suma(l, monto), fijoT = suma(l.filter(esFijo), monto), resto = total - fijoT;
    // Se compara con el mes pasado a la misma altura del mes
    var corte = esHoy ? new Date(C.HOY).getDate() : 31, previo = delPeriodo(antes).filter(enSede);
    var prevCorte = suma(previo.filter(function (m) { return new Date(m.fecha).getDate() <= corte; }), monto), prevTodo = suma(previo, monto);
    var dif = prevCorte > 0 ? (total - prevCorte) / prevCorte : null;
    var cambio = dif == null ? '' : C.estadoHTML(dif > 0.005 ? { t: 'Subió ' + C.pct(dif), tono: 'aviso', ic: 'arrow-up-right' } : dif < -0.005 ? { t: 'Bajó ' + C.pct(-dif), tono: 'ok', ic: 'arrow-down-left' } : { t: 'Igual que el mes pasado', tono: 'neutro', ic: 'check' });
    var mes = mayus(mesDe(p)), pp = esHoy ? porPagar() : [];
    var html = (pp.length ? '<section class="bloque" aria-labelledby="ga-t-pagar"><div class="bloque__enc"><h2 id="ga-t-pagar">' + (pp.length === 1 ? 'Un gasto fijo por pagar' : C.numero(pp.length) + ' gastos fijos por pagar') + '</h2>' +
        '<button class="enlace chico" data-accion="ga-ir-fijos">Ver todos los gastos fijos</button></div>' + porPagarHTML(pp) + '</section>' : '') +
      '<section class="cifras" aria-label="Sus gastos de ' + e(mesDe(p)) + '">' +
        '<div class="cifra"><span class="rotulo">' + e(mes) + (esHoy ? ', hasta hoy' : '') + '</span><b class="num">' + C.soles(total) + '</b>' + (cambio || '<span class="suave chico">' + C.cuenta(l.length, 'gasto', 'gastos') + '</span>') + '</div>' +
        '<div class="cifra"><span class="rotulo">Fijos</span><b class="num">' + C.soles(fijoT) + '</b><span class="suave chico">' + (total > 0 ? C.pct(fijoT / total) + ' de lo gastado' : 'Alquiler, luz y lo que se repite') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Del día a día</span><b class="num">' + C.soles(resto) + '</b><span class="suave chico">' + (total > 0 ? C.pct(resto / total) + ' de lo gastado' : 'Lo que sale de la caja') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">' + e(mayus(mesDe(antes))) + (esHoy ? ', a esta fecha' : '') + '</span><b class="num">' + C.soles(prevCorte) + '</b>' + (esHoy ? '<span class="suave chico">El mes entero: ' + C.soles(prevTodo) + '</span>' : '') + '</div>' +
      '</section>';
    if (!l.length) {
      return html + '<div class="tarjeta-plana">' + C.vacio({ icono: 'banknote', titulo: 'No hay gastos en ' + mesDe(p), texto: vista.sede === 'todas' ? 'Lo que anote aparece aquí, ordenado por tipo.' : 'En esta sede no se anotó ningún gasto ese mes.',
        boton: '<button class="btn btn-principal" data-accion="ga-anotar">' + C.ic('plus') + 'Anotar un gasto</button>' }) + '</div>';
    }
    // En qué se fue: una barra por tipo, de mayor a menor
    var porTipo = {};
    l.forEach(function (m) { var t = tipoDe(m), k = porTipo[t.id] = porTipo[t.id] || { t: t, monto: 0, n: 0 }; k.monto += m.monto; k.n++; });
    var filas = Object.keys(porTipo).map(function (k) { return porTipo[k]; }).sort(function (a, b) { return b.monto - a.monto; }), max = filas[0].monto;
    var ultimos = l.slice().sort(function (a, b) { return b.fecha - a.fecha; }).slice(0, 5);
    return html + '<div class="dos-col dos-col-par">' +
      '<section class="tarjeta bloque" aria-labelledby="ga-t-tipos"><div class="bloque__enc"><h2 id="ga-t-tipos">En qué se fue</h2><span class="suave chico">' + e(mes) + '</span></div>' +
        '<ul class="barras">' + filas.map(function (f) {
          return '<li class="barra-fila"><span class="barra-fila__nombre"><span class="peso">' + e(f.t.nombre) + '</span><span class="suave chico">' + C.cuenta(f.n, 'gasto', 'gastos') + ', ' + C.pct(f.monto / total) + '</span></span>' +
            '<span class="barra-fila__pista" aria-hidden="true"><i style="width:' + Math.max(1, f.monto / max * 100) + '%"></i></span><b class="barra-fila__valor num">' + C.soles(f.monto) + '</b></li>';
        }).join('') + '</ul>' +
        '<details class="desplegable"><summary>' + C.ic('list', 'ic-16') + 'Ver como tabla' + C.ic('chevron-down', 'ic-16 chev') + '</summary><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Tipo</th><th class="der">Gastos</th><th class="der">Parte</th><th class="der">Monto</th></tr></thead><tbody>' +
          filas.map(function (f) { return '<tr><td>' + e(f.t.nombre) + '</td><td class="der num">' + f.n + '</td><td class="der num">' + C.pct(f.monto / total) + '</td><td class="der num">' + C.soles(f.monto) + '</td></tr>'; }).join('') +
          '</tbody><tfoot><tr><td>Total</td><td class="der num">' + l.length + '</td><td></td><td class="der num">' + C.soles(total) + '</td></tr></tfoot></table></div></details></section>' +
      '<section class="tarjeta bloque" aria-labelledby="ga-t-meses"><div class="bloque__enc"><h2 id="ga-t-meses">Los últimos ' + C.numero(D.reglasGastos.meses) + ' meses</h2><span class="suave chico">En soles</span></div>' +
        '<p class="medio chico" id="ga-meses-nota"></p><div class="grafico" id="ga-g-meses" role="img"></div>' +
        '<details class="desplegable"><summary>' + C.ic('list', 'ic-16') + 'Ver como tabla' + C.ic('chevron-down', 'ic-16 chev') + '</summary><div id="ga-tabla-meses"></div></details></section>' +
      '</div>' +
      '<section class="bloque" aria-labelledby="ga-t-ult"><div class="bloque__enc"><h2 id="ga-t-ult">Lo último que se anotó</h2><button class="enlace chico" data-accion="ga-ir-lista">Ver todos los de ' + e(mesDe(p)) + '</button></div>' +
        '<div class="tabla-caja">' + ultimos.map(filaToque).join('') + '</div></section>';
  }
  // Los últimos meses en columnas: un solo eje, un solo tono, y el mes que va corriendo en ámbar
  function dibujarMeses() {
    var caja = document.getElementById('ga-g-meses');
    if (!caja) return;
    var datos = serieMeses(), W = Math.max(260, caja.clientWidth), H = W < 500 ? 200 : 240, angosto = W < 420;
    var m = { t: 24, r: 4, b: 28, l: W < 500 ? 40 : 52 }, aw = W - m.l - m.r, ah = H - m.t - m.b;
    var max = Math.max.apply(null, datos.map(function (x) { return x.total; }).concat([1]));
    var esc = tope(max, 4), y = function (v) { return m.t + ah - v / esc.max * ah; };
    var banda = aw / datos.length, ancho = Math.max(8, Math.min(28, banda * 0.5));
    var svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    for (var i = 0; i <= 4; i++) {
      var yy = Math.round(y(esc.paso * i)) + 0.5;
      svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yy + '" y2="' + yy + '" class="g-reja"/><text x="' + (m.l - 8) + '" y="' + (yy + 4) + '" class="g-eje" text-anchor="end" data-monto>' + corto(esc.paso * i) + '</text>';
    }
    datos.forEach(function (x, k) {
      var cx = m.l + banda * k + banda / 2;
      svg += columna(cx - ancho / 2, ancho, y(x.total), m.t + ah, x.hoy ? 'g-col g-hoy' : 'g-col', k) +
        (x.total > 0 ? '<text x="' + cx + '" y="' + (y(x.total) - 6) + '" class="g-valor" text-anchor="middle">' + corto(x.total, angosto) + '</text>' : '') +
        '<text x="' + cx + '" y="' + (H - 8) + '" class="g-eje" text-anchor="middle">' + e(mesCorto(diaDelMes(x.p, 1))) + '</text>' +
        '<rect class="g-toque" x="' + (m.l + banda * k) + '" y="' + m.t + '" width="' + banda + '" height="' + ah + '" data-k="' + k + '"/>';
    });
    caja.innerHTML = svg + '</svg><div class="g-globo" hidden></div>';
    var enteros = datos.filter(function (x) { return !x.hoy && x.total > 0; }), hoy = datos[datos.length - 1];
    var mayor = enteros.reduce(function (a, x) { return !a || x.total > a.total ? x : a; }, null);
    var nota = mayus(mesDe(hoy.p)) + ' va en ' + C.soles(hoy.total) + '.' + (mayor ? ' El mes que más gastó: ' + mesDe(mayor.p) + ', ' + C.soles(mayor.total) + '.' : '');
    caja.setAttribute('aria-label', 'Lo que gastó cada mes. ' + nota);
    document.getElementById('ga-meses-nota').textContent = nota;
    conGlobo(caja, m.l, banda, W, function (k) { var x = datos[k]; return [C.soles(x.total), mayus(mesDe(x.p)) + (x.hoy ? ', hasta hoy' : ''), 'Fijos ' + C.soles(x.fijo), 'Del día a día ' + C.soles(x.resto)]; });
    document.getElementById('ga-tabla-meses').innerHTML = '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Mes</th><th class="der">Fijos</th><th class="der">Del día a día</th><th class="der">Total</th></tr></thead><tbody>' +
      datos.slice().reverse().map(function (x) { return '<tr><td>' + e(mayus(mesDe(x.p))) + (x.hoy ? ', hasta hoy' : '') + '</td><td class="der num">' + C.soles(x.fijo) + '</td><td class="der num">' + C.soles(x.resto) + '</td><td class="der num">' + C.soles(x.total) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  }

  function htmlLista(p) {
    var delMes = todos().filter(function (m) { return per(m.fecha) === p; }).filter(enSede);
    var l = delMes.filter(function (m) { return vista.tipo === 'todos' || tipoDe(m).id === vista.tipo; }).sort(function (a, b) { return b.fecha - a.fecha; });
    var usados = tipos(true).filter(function (t) { return delMes.some(function (m) { return tipoDe(m).id === t.id; }); });
    var filtro = '<div class="filtros-fila"><label class="oculto" for="ga-tipo">Tipo de gasto</label><select class="control control-auto" id="ga-tipo" data-cambio="ga-tipo"><option value="todos">Todos los tipos</option>' +
      usados.map(function (t) { return '<option value="' + e(t.id) + '"' + (vista.tipo === t.id ? ' selected' : '') + '>' + e(t.nombre) + '</option>'; }).join('') + '</select>' +
      '<span class="suave chico">' + C.cuenta(l.length, 'gasto', 'gastos') + ' en ' + e(mesDe(p)) + '</span></div>';
    if (!l.length) {
      return filtro + '<div class="tarjeta-plana">' + C.vacio({ icono: 'banknote', titulo: 'No hay gastos con ese filtro', texto: 'Pruebe con otro mes, otra sede u otro tipo.' }) + '</div>';
    }
    var total = suma(l.filter(vivo), monto);
    return filtro + '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>En qué</th><th>Sede</th><th>Salió de</th><th>Comprobante</th><th>Lo anotó</th><th class="der">Monto</th></tr></thead><tbody>' +
      l.map(function (m) {
        var sub = m.anulado ? 'Anulado: ' + m.anulado.motivo.toLowerCase() : (m.nota || (m.fijo ? 'Gasto fijo' : ''));
        return '<tr><td class="nw">' + C.diaCorto(m.fecha) + '</td><td><span class="doble"><button class="ga-abrir" data-accion="ga-ver" data-id="' + e(m.id) + '">' + e(nombreTipo(m)) + '</button>' +
          (sub ? '<span' + (m.anulado ? ' class="texto-error"' : '') + '>' + e(sub) + '</span>' : '') + '</span></td>' +
          '<td>' + e(nombreSede(sedeDe(m))) + '</td><td>' + e(C.lugar(m.lugar).nombre) + '</td><td><span class="doble">' + e(textoComp(m)) + (m.foto ? '<span>Con foto</span>' : '') + '</span></td>' +
          '<td>' + e(C.persona(m.quien).corto) + '</td><td class="der num' + (m.anulado ? ' ga-anulado' : '') + '">' + C.soles(m.monto) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="6">Total, sin lo anulado</td><td class="der num">' + C.soles(total) + '</td></tr></tfoot></table></div>' +
      '<div class="filas">' + l.map(filaToque).join('') + '</div></div>';
  }

  function htmlFijos() {
    var s = S(), l = s.fijos.filter(function (f) { return f.estado !== 'eliminado'; }).map(function (f) { return { f: f, est: estadoFijo(f) }; })
      .sort(function (a, b) { return a.est.orden - b.est.orden || (a.est.vence || 0) - (b.est.vence || 0) || a.f.dia - b.f.dia; });
    var activos = l.filter(function (x) { return x.f.estado === 'activo'; }), pagados = activos.filter(function (x) { return x.est.clave === 'pagado'; });
    var totalMes = suma(activos, function (x) { return x.f.monto; }), pagado = suma(pagados, function (x) { return x.est.pago.monto; });
    var faltan = activos.filter(function (x) { return x.est.clave !== 'pagado' && x.est.p === perHoy(); }), falta = suma(faltan, function (x) { return x.f.monto; });
    var cab = '<div class="bloque__enc"><h2>Lo que se repite cada mes</h2><button class="btn btn-2" data-accion="ga-fijo-nuevo">' + C.ic('plus') + 'Agregar un gasto fijo</button></div>';
    if (!l.length) {
      return cab + '<div class="tarjeta-plana">' + C.vacio({ icono: 'calendar-clock', titulo: 'Todavía no tiene gastos fijos', texto: 'Agregue lo que paga todos los meses, como el alquiler o la luz, y le avisamos antes de que venza.' }) + '</div>';
    }
    return '<section class="cifras" aria-label="Sus gastos fijos de ' + e(mesDe(perHoy())) + '">' +
        '<div class="cifra"><span class="rotulo">Lo fijo de cada mes</span><b class="num">' + C.soles(totalMes) + '</b><span class="suave chico">Más o menos, en ' + C.cuenta(activos.length, 'gasto', 'gastos') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Ya pagó este mes</span><b class="num">' + C.soles(pagado) + '</b><span class="suave chico">' + C.numero(pagados.length) + ' de ' + C.numero(activos.length) + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Le falta pagar este mes</span><b class="num">' + C.soles(falta) + '</b><span class="suave chico">' + C.cuenta(faltan.length, 'gasto', 'gastos') + '</span></div></section>' +
      '<section class="bloque">' + cab + '<div class="tarjeta-plana lista-simple">' + l.map(function (x) {
        var f = x.f, st = x.est, pausa = f.estado !== 'activo';
        return '<div class="fila-ajuste' + (pausa ? ' ga-pausa' : '') + '"><span class="tarea__ico tono-' + st.tono + '">' + C.ic(tipoPorId(f.tipo).icono) + '</span>' +
          '<span class="fila-ajuste__texto"><b>' + e(f.nombre) + '</b><span class="suave chico">Cada mes, el día ' + f.dia + '. Sale de ' + e(C.lugar(f.lugar).nombre) + '. ' + e(nombreSede(f.sede)) + '.</span>' +
            C.estadoHTML(st) + (st.clave === 'pagado' ? '<span class="suave chico">El próximo vence el ' + C.fecha(st.vence) + '</span>' : '') + '</span>' +
          '<span class="fila-ajuste__fin"><b class="num">' + C.soles(st.clave === 'pagado' ? st.pago.monto : f.monto) + '</b>' +
            (!pausa && st.clave !== 'pagado' ? '<button class="btn ' + (st.clave === 'vencido' ? 'btn-principal' : 'btn-2') + '" data-accion="ga-pagar-fijo" data-id="' + e(f.id) + '">' + C.ic('check') + 'Ya lo pagué</button>' : '') +
            '<button class="btn-ico" data-accion="ga-fijo-menu" data-id="' + e(f.id) + '" aria-haspopup="menu" aria-label="Más opciones de ' + e(f.nombre) + '">' + C.ic('ellipsis') + '</button></span></div>';
      }).join('') + '</div></section>';
  }

  // Quien no ve la ganancia: lo que anotó hoy y lo que se paga desde su caja, sin totales del negocio
  function pintarMios() {
    var l = visibles().sort(function (a, b) { return b.fecha - a.fecha; }), pp = porPagar(), d = C.permisoDef('ver-ganancia');
    var mios = l.filter(vivo);
    C.pantalla({ titulo: 'Gastos', activo: 'gastos', html: '<div class="pagina pagina-estrecha">' +
      C.encabezado({ titulo: 'Gastos', acciones: '<button class="btn btn-principal" data-accion="ga-anotar">' + C.ic('plus') + 'Anotar un gasto</button>' }) +
      '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Usted ve lo que anotó hoy' + (C.yoPuedo('autorizar') ? ' y lo que salió hoy de las cajas de sus sedes' : '') +
        '. Los gastos de todo el negocio los ve quien tiene el permiso «' + e(d ? d.t : '') + '».</span></p>' +
      (pp.length ? '<section class="bloque" aria-labelledby="ga-t-pagar"><h2 id="ga-t-pagar">Por pagar desde su caja</h2>' + porPagarHTML(pp) + '</section>' : '') +
      '<section class="bloque" aria-labelledby="ga-t-hoy"><div class="bloque__enc"><h2 id="ga-t-hoy">Hoy</h2>' + (mios.length ? '<span class="suave chico">' + C.cuenta(mios.length, 'gasto', 'gastos') + ', ' + C.soles(suma(mios, monto)) + '</span>' : '') + '</div>' +
        (l.length ? '<div class="tabla-caja">' + l.map(filaToque).join('') + '</div>'
          : '<div class="tarjeta-plana">' + C.vacio({ icono: 'banknote', titulo: 'Hoy no anotó ningún gasto', texto: 'Si sacó dinero de la caja para un taxi, bolsas o un arreglo, anótelo aquí para que la caja cuadre al cerrar.' }) + '</div>') +
      '</section></div>' });
  }

  /* Gastos: «¿En qué se me va la plata?». Propuesta: no está en las olas 0 a 4. */
  C.ruta('gastos', function () {
    S();
    if (!veTodo()) { pintarMios(); return; }
    if (!vista.mes) vista.mes = perHoy();
    var p = vista.mes, R = D.reglasGastos, meses = [];
    for (var k = 0; k < R.meses; k++) meses.push(perMas(perHoy(), -k));
    var filtros = vista.tab === 'fijos' ? '' : '<div class="filtros-fila"><label class="oculto" for="ga-mes">Mes</label><select class="control control-auto" id="ga-mes" data-cambio="ga-mes">' +
        meses.map(function (x) { return '<option value="' + x + '"' + (x === p ? ' selected' : '') + '>' + e(mayus(mesDe(x))) + ' ' + perPartes(x)[0] + '</option>'; }).join('') + '</select>' +
      (D.sedes.length < 2 ? '' : '<div class="chips" role="group" aria-label="Sede">' + [['todas', 'Todas las sedes']].concat(D.sedes.map(function (s) { return [s.id, s.nombre]; })).map(function (x) {
        return '<button class="chip" aria-pressed="' + (vista.sede === x[0]) + '" data-accion="ga-sede" data-valor="' + e(x[0]) + '">' + e(x[1]) + '</button>'; }).join('') + '</div>') + '</div>';
    C.pantalla({ titulo: 'Gastos', activo: 'gastos', html: '<div class="pagina">' +
      C.encabezado({ titulo: 'Gastos', acciones: '<button class="btn btn-2" data-accion="ga-exportar">' + C.ic('download') + 'Exportar</button>' +
        '<button class="btn btn-2" data-accion="ga-ajustes">' + C.ic('sliders') + 'Ajustes</button>' +
        '<button class="btn btn-principal" data-accion="ga-anotar">' + C.ic('plus') + 'Anotar un gasto</button>' }) +
      C.pestanas('gastos', [['resumen', 'Resumen'], ['lista', 'Todos los gastos'], ['fijos', 'Gastos fijos']], vista.tab) + filtros +
      (vista.tab === 'lista' ? htmlLista(p) : vista.tab === 'fijos' ? htmlFijos() : htmlResumen(p)) + '</div>',
      alMontar: function () {
        if (vista.tab !== 'resumen') return;
        dibujarMeses();
        var t, alCambiar = function () { clearTimeout(t); t = setTimeout(dibujarMeses, 120); };
        window.addEventListener('resize', alCambiar);
        C.alSalir = function () { window.removeEventListener('resize', alCambiar); };
      } });
  });

  /* ======================== El flujo de caja ======================== */
  // Lo que suele cobrar en una semana: el promedio de las últimas semanas completas
  function ventasPorSemana() {
    var n = D.reglasGastos.semanasBase, t = 0;
    C.movimientosDinero(C.dia(-7 * n, '00:00')).forEach(function (m) { if ((m.tipo === 'cobro' || m.tipo === 'devolucion') && m.fecha < C.HOY) t += m.monto; });
    return redondo(Math.max(0, t) / n);
  }
  function rango(w, breve) {
    var a = new Date(w.desde), b = new Date(w.hasta), ma = breve ? mesCorto(w.desde) : mesLargo(w.desde), mb = breve ? mesCorto(w.hasta) : mesLargo(w.hasta), de = breve ? ' ' : ' de ';
    return a.getMonth() === b.getMonth() ? a.getDate() + ' al ' + b.getDate() + de + mb : a.getDate() + de + ma + ' al ' + b.getDate() + de + mb;
  }
  /* ---------- Los sueldos en el flujo de caja ---------- */
  // ¿Lleva la planilla en el sistema? Pide su plan y su módulo prendido
  function llevaPlanilla() { return C.tieneFuncion('planilla') && !C.moduloApagado('planilla'); }
  /* El estado de la planilla de un mes: 'abierta', 'cerrada' o 'pagada'; null si no la lleva o si ese mes
     todavía no tiene planilla. Lo pregunta a la planilla (C.estadoPlanilla) si lo expone; si no, lo lee de lo
     que ella guarda (C.E.planilla), sin cambiarlo. */
  function estadoPlanilla(p) {
    if (!llevaPlanilla()) return null;
    if (typeof C.estadoPlanilla === 'function') return C.estadoPlanilla(p) || null;
    var s = C.E.planilla, pl = s && Array.isArray(s.planillas) ? s.planillas.find(function (x) { return x.periodo === p; }) : null;
    return pl ? pl.estado : null;
  }
  // Los sueldos de un mes ya salieron si su planilla está pagada. Si ese mes no tiene planilla en el sistema,
  // se dan por pagados cuando pasa el día de pago: el dinero salió por fuera y ya está en el saldo de hoy
  function sueldosPagados(p) {
    var st = estadoPlanilla(p);
    return st ? st === 'pagada' : C.diasHasta(diaDePago(p)) < 0;
  }
  // De lunes a viernes, sin los feriados de la planilla ni los del país (D.feriados)
  function esHabil(d) {
    var w = d.getDay(), fer = ((D.planilla || {}).feriados || []).concat((D.feriados || []).map(function (f) { return f.fecha || []; }));
    return w !== 0 && w !== 6 && !fer.some(function (f) { return f[0] === d.getFullYear() && f[1] === d.getMonth() && f[2] === d.getDate(); });
  }
  // El día hábil más cercano a una fecha, como lo mueve la planilla (D.planilla.siNoEsHabil): «que» dice
  // qué se paga; -1 lo adelanta al hábil de antes y 1 lo pasa al de después
  function alHabil(ms, que) {
    var d = new Date(ms), paso = ((D.planilla || {}).siNoEsHabil || {})[que] || -1;
    for (var n = 0; n < 15 && !esHabil(d); n++) d.setDate(d.getDate() + paso);
    return d.getTime();
  }
  /* El día en que se pagan los sueldos de un mes: el que dice la planilla (D.planilla.pago; «dia» 0 es el
     último del mes), movido a un día hábil. Si la planilla no lo dice, el último día del mes. */
  function diaDePago(p) {
    var pago = (D.planilla || {}).pago || {}, x = perPartes(p), fin = new Date(x[0], x[1] + 1, 0).getDate();
    return alHabil(diaDelMes(p, pago.dia || fin, pago.hora || '18:00'), 'pago');
  }
  // Lo que ya se le dio a cuenta del sueldo de ese mes (adelantos y cuotas de préstamos): ese dinero ya salió
  function yaAdelantado(t, p) { return typeof C.descuentosPersonal === 'function' ? suma(C.descuentosPersonal(t.id, p), monto) : 0; }
  // Una línea de sueldos lleva a la planilla, si la puede abrir; si no, a sus trabajadores
  function rutaPersonal() { return abre('planilla') ? 'planilla' : 'personal'; }

  /* Las próximas semanas, de siete en siete días desde hoy. En cada una: lo que debe entrar (lo que
     le deben, con su fecha, y lo que suele vender), lo que debe salir (lo que debe a sus proveedores,
     los gastos fijos, los sueldos y lo que agregó a mano) y con cuánto termina. Lo que ya venció y
     sigue sin pagarse o cobrarse cuenta en la primera semana. */
  function flujo(soloSeguro) {
    var s = S(), R = D.reglasGastos, n = R.semanas, seguro = soloSeguro != null ? soloSeguro : s.soloSeguro, sem = [], p0 = perHoy(), i, p;
    for (var k = 0; k < n; k++) sem.push({ k: k, desde: C.dia(7 * k, '00:00'), hasta: C.dia(7 * k + 6, '23:59'), entra: [], sale: [] });
    function poner(lado, ms, it) {
      var d = C.diasHasta(ms), w = d < 0 ? 0 : Math.floor(d / 7);
      if (w >= n) return;
      it.fecha = ms; it.atrasado = d < 0;
      sem[w][lado].push(it);
    }
    // Lo que le deben sus clientes. El nombre lo ve quien puede ver las deudas
    var veDeuda = !C.veSensible || C.veSensible('deuda');
    C.E.ventas.forEach(function (v) {
      var x = C.porCobrar(v);
      if (v.anulada || !(x > 0)) return;
      poner('entra', v.vence || C.dia(0), { t: veDeuda ? C.cliente(v.cliente).nombre : 'Un cliente', sub: 'Le debe la venta ' + v.id, monto: x, ruta: 'venta-' + v.id, icono: 'hand-coins' });
    });
    // Lo que suele vender, si no pidió contar solo lo seguro. De la primera semana ya pasó el día de hoy
    var base = ventasPorSemana();
    if (!seguro && base > 0) sem.forEach(function (w) {
      w.entra.push({ t: 'Ventas estimadas', sub: w.k === 0 ? 'Lo que falta de estos siete días' : 'Lo que suele cobrar en una semana', monto: redondo(w.k === 0 ? base * 6 / 7 : base), fecha: w.hasta, icono: 'trending-up', estimado: true });
    });
    // Lo que debe a sus proveedores: compras, importaciones, talleres y consignaciones
    var deudas = typeof C.deudasProveedores === 'function' ? C.deudasProveedores()
      : C.E.compras.filter(function (c) { return C.porPagar(c) > 0; }).map(function (c) { return { nombre: C.proveedor(c.prov).nombre, ref: c.serie || '', monto: C.porPagar(c), vence: c.vence, ruta: 'compra-' + c.id, icono: 'shopping-bag' }; });
    deudas.forEach(function (d) { poner('sale', d.vence, { t: d.nombre, sub: d.ref, monto: d.monto, ruta: d.ruta, icono: d.icono || 'shopping-bag', movible: true }); });
    // Los gastos fijos que faltan pagar, mes por mes
    fijosActivos().forEach(function (f) {
      for (i = 0; i <= 2; i++) {
        p = perMas(p0, i);
        var vence = diaDelMes(p, f.dia, '18:00');
        if (pagoDe(f, p) || (f.desde && vence < f.desde) || (i > 0 && C.diasHasta(vence) < 0)) continue;
        poner('sale', vence, { t: f.nombre, sub: 'Gasto fijo de ' + mesDe(p), monto: f.monto, ruta: 'gastos', icono: tipoPorId(f.tipo).icono });
      }
    });
    /* Lo que paga a su gente, si lleva a su personal. Los sueldos se estiman con lo que recibe cada uno, el
       día en que se paga la planilla, menos lo que ya se le adelantó o prestó (ese dinero ya salió). Si el
       plan trae la planilla, su calendario suma lo demás con su monto: la PLAME, los aportes a las AFP, la
       gratificación y la CTS. Lo que ya se pagó no se cuenta: su dinero ya salió y está en el saldo de hoy. */
    if (C.tieneFuncion('personal') && C.moduloPrendido('personal') && typeof C.trabajadores === 'function') {
      var gente = C.trabajadores(), cal = typeof C.calendarioPlanilla === 'function' && llevaPlanilla() ? C.calendarioPlanilla() : [];
      var grati = gente.filter(function (t) { return C.regimenLaboral(t.regimen).gratificacion > 0; });
      var gratiT = suma(grati, function (t) { var r = C.regimenLaboral(t.regimen); return C.sueldoBruto(t) * r.gratificacion * (1 + r.bono); });
      if (gente.length) for (i = 0; i <= 2; i++) {
        p = perMas(p0, i);
        if (sueldosPagados(p)) continue;
        poner('sale', diaDePago(p), { t: 'Sueldos de ' + mesDe(p), sub: C.cuenta(gente.length, 'persona', 'personas') + ', lo que recibe cada una',
          monto: redondo(suma(gente, function (t) { return Math.max(0, C.sueldoNeto(t) - yaAdelantado(t, p)); })), ruta: rutaPersonal(), icono: 'users', estimado: true });
      }
      // La gratificación que dice la ley para cada régimen, salvo que el calendario de la planilla ya la traiga
      if (gratiT > 0) (((D.leyLaboral || {}).fechas || {}).gratificacion || []).forEach(function (x) {
        [0, 1].forEach(function (a) {
          var ms = alHabil(new Date(new Date(C.HOY).getFullYear() + a, x[0], x[1], 18).getTime(), 'gratificacion');
          if (C.diasHasta(ms) < 0 || cal.some(function (o) { return o.tipo === 'grati' && o.periodo === per(ms); })) return;
          poner('sale', ms, { t: 'Gratificación de ' + mesLargo(ms), sub: C.cuenta(grati.length, 'persona', 'personas') + ', según su régimen', monto: redondo(gratiT), ruta: rutaPersonal(), icono: 'users', estimado: true });
        });
      });
      /* El calendario de la planilla: lo que falta pagar, con su fecha. Una gratificación que todavía no tiene
         planilla se estima; lo que sale de una planilla abierta también, porque su monto puede cambiar. */
      cal.forEach(function (o) {
        var x = (D.flujoPlanilla || {})[o.tipo], sinMonto = !(o.monto > 0) && o.tipo === 'grati', cuanto = sinMonto ? gratiT : o.monto;
        if (!x || o.hecho || !(cuanto > 0)) return;
        poner('sale', o.vence, { t: x.nombre + ' de ' + mesDe(o.periodo), sub: sinMonto ? C.cuenta(grati.length, 'persona', 'personas') + ', según su régimen' : x.sub,
          monto: redondo(cuanto), ruta: rutaPersonal(), icono: x.icono, estimado: sinMonto || estadoPlanilla(o.periodo) === 'abierta' });
      });
    }
    // Lo que el dueño agregó a mano
    s.aMano.forEach(function (a) {
      if (a.estado !== 'activo' || C.diasHasta(a.fecha) < 0) return;
      poner(a.sentido === 'entra' ? 'entra' : 'sale', a.fecha, { t: a.nombre, sub: 'Lo agregó ' + C.persona(a.quien).corto, monto: a.monto, icono: 'pencil', mano: a.id });
    });
    var saldo = redondo(C.cuantoTiene()), inicio = saldo, porFecha = function (a, b) { return a.fecha - b.fecha; };
    sem.forEach(function (w) {
      w.entra.sort(porFecha); w.sale.sort(porFecha);
      w.totEntra = redondo(suma(w.entra, monto)); w.totSale = redondo(suma(w.sale, monto));
      w.inicio = saldo; saldo = redondo(saldo + w.totEntra - w.totSale); w.fin = saldo;
      w.baja = w.fin < s.colchon; w.falta = w.fin < 0;
    });
    return { inicio: inicio, semanas: sem, base: base, seguro: seguro, colchon: s.colchon, fin: saldo,
      entra: redondo(suma(sem, function (w) { return w.totEntra; })), sale: redondo(suma(sem, function (w) { return w.totSale; })),
      minimo: Math.min.apply(null, sem.map(function (w) { return w.fin; })),
      primera: sem.find(function (w) { return w.baja; }) || null };
  }
  function rutaPagos() { return abre('pagos-proveedores') ? 'pagos-proveedores' : 'cobros-debe'; }
  // Qué hacer con la primera semana que baja del colchón: mover el pago más grande y cobrar lo que le deben
  function consejos(f) {
    var w = f.primera, l = [];
    if (!w) return l;
    var pagos = [], esa = w.k === 0 ? 'estos siete días terminan' : 'esa semana termina';
    f.semanas.slice(0, w.k + 1).forEach(function (x) { x.sale.forEach(function (it) { if (it.movible) pagos.push(it); }); });
    var mayor = pagos.sort(function (a, b) { return b.monto - a.monto; })[0], deben = C.leDeben();
    if (mayor) l.push({ texto: 'Lo más grande que sale es un pago de ' + C.soles(mayor.monto) + ' a ' + mayor.t.replace(/\.$/, '') + '. Si acuerda pagarlo una semana después, ' + esa + ' con ' + C.soles(w.fin + mayor.monto) + '.', ruta: rutaPagos(), boton: 'Ver lo que debe' });
    if (deben.monto > 0) l.push({ texto: 'Le deben ' + C.soles(deben.monto) + (deben.vencido > 0 ? ' y ' + C.soles(deben.vencido) + ' ya vencieron' : '') + '. Cobrarlo antes le da aire.', ruta: 'cobros-deben', boton: 'Ver lo que le deben' });
    if (!f.seguro) l.push({ texto: 'Para no bajar de su colchón tendría que cobrar ' + C.soles(f.colchon - w.fin) + ' más de lo que suele en ese tiempo.' });
    return l;
  }
  function nombreSemana(w) { return w.k === 0 ? 'En estos siete días' : 'En la semana del ' + rango(w); }

  // El saldo con que termina cada semana: columnas de un solo tono; en ámbar, las que bajan del colchón
  function dibujarSaldo(f) {
    var caja = document.getElementById('fc-g-saldo');
    if (!caja) return;
    var datos = f.semanas, W = Math.max(260, caja.clientWidth), H = W < 500 ? 220 : 260, angosto = W < 560;
    var m = { t: 24, r: 4, b: 28, l: W < 500 ? 44 : 56 }, aw = W - m.l - m.r, ah = H - m.t - m.b;
    var max = Math.max.apply(null, datos.map(function (x) { return x.fin; }).concat([f.colchon, 1])), min = Math.min.apply(null, datos.map(function (x) { return x.fin; }).concat([0]));
    var esc = tope(Math.max(max, -min), 4), arriba = Math.ceil(max / esc.paso - 1e-9), abajo = Math.ceil(-min / esc.paso - 1e-9), pasos = arriba + abajo;
    var y = function (v) { return m.t + (arriba * esc.paso - v) / (pasos * esc.paso) * ah; };
    var banda = aw / datos.length, ancho = Math.max(8, Math.min(28, banda * 0.5));
    var svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    for (var i = -abajo; i <= arriba; i++) {
      var yy = Math.round(y(esc.paso * i)) + 0.5;
      svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yy + '" y2="' + yy + '" class="' + (i === 0 && abajo ? 'g-reja fc-cero' : 'g-reja') + '"/><text x="' + (m.l - 8) + '" y="' + (yy + 4) + '" class="g-eje" text-anchor="end" data-monto>' + corto(esc.paso * i) + '</text>';
    }
    // El colchón: una raya de referencia sobre el mismo eje, detrás de las columnas
    var yc = Math.round(y(f.colchon)) + 0.5;
    svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yc + '" y2="' + yc + '" class="fc-raya"/>';
    datos.forEach(function (x, k) {
      var cx = m.l + banda * k + banda / 2, neg = x.fin < 0;
      svg += columna(cx - ancho / 2, ancho, y(x.fin), y(0), x.baja ? 'g-col fc-baja' : 'g-col', k) +
        '<text x="' + cx + '" y="' + (neg ? y(x.fin) + 15 : y(x.fin) - 6) + '" class="g-valor" text-anchor="middle">' + corto(x.fin, angosto) + '</text>' +
        '<text x="' + cx + '" y="' + (H - 8) + '" class="g-eje" text-anchor="middle">' + (angosto ? C.fecha(x.desde).slice(0, 5) : new Date(x.desde).getDate() + ' ' + e(mesCorto(x.desde))) + '</text>' +
        '<rect class="g-toque" x="' + (m.l + banda * k) + '" y="' + m.t + '" width="' + banda + '" height="' + ah + '" data-k="' + k + '"/>';
    });
    caja.innerHTML = svg + '</svg><div class="g-globo" hidden></div>';
    caja.setAttribute('aria-label', 'Con cuánto termina cada semana. Empieza con ' + C.soles(f.inicio) + ' y en ' + C.numero(datos.length) + ' semanas termina con ' + C.soles(f.fin) + '. Lo más bajo: ' + C.soles(f.minimo) + '.');
    conGlobo(caja, m.l, banda, W, function (k) { var x = datos[k]; return [C.soles(x.fin), 'Del ' + rango(x), 'Entra ' + C.soles(x.totEntra) + ', sale ' + C.soles(x.totSale)]; });
  }
  // Lo que entra y lo que sale cada semana, sobre un mismo eje: lo que entra hacia arriba, lo que sale hacia abajo
  function dibujarMovs(f) {
    var caja = document.getElementById('fc-g-movs');
    if (!caja) return;
    var datos = f.semanas, W = Math.max(260, caja.clientWidth), H = W < 500 ? 220 : 260, angosto = W < 560;
    var m = { t: 16, r: 4, b: 28, l: W < 500 ? 44 : 56 }, aw = W - m.l - m.r, ah = H - m.t - m.b;
    var maxE = Math.max.apply(null, datos.map(function (x) { return x.totEntra; }).concat([1])), maxS = Math.max.apply(null, datos.map(function (x) { return x.totSale; }).concat([1]));
    var esc = tope(Math.max(maxE, maxS), 3), arriba = Math.max(1, Math.ceil(maxE / esc.paso - 1e-9)), abajo = Math.max(1, Math.ceil(maxS / esc.paso - 1e-9)), pasos = arriba + abajo;
    var y = function (v) { return m.t + (arriba * esc.paso - v) / (pasos * esc.paso) * ah; };
    var banda = aw / datos.length, ancho = Math.max(8, Math.min(28, banda * 0.5));
    var svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    for (var i = -abajo; i <= arriba; i++) {
      var yy = Math.round(y(esc.paso * i)) + 0.5;
      svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yy + '" y2="' + yy + '" class="' + (i === 0 ? 'g-reja fc-cero' : 'g-reja') + '"/><text x="' + (m.l - 8) + '" y="' + (yy + 4) + '" class="g-eje" text-anchor="end" data-monto>' + corto(esc.paso * Math.abs(i)) + '</text>';
    }
    datos.forEach(function (x, k) {
      var cx = m.l + banda * k + banda / 2;
      svg += columna(cx - ancho / 2, ancho, y(x.totEntra), y(0), 'g-col', k) + columna(cx - ancho / 2, ancho, y(-x.totSale), y(0), 'g-col fc-sale', k) +
        '<text x="' + cx + '" y="' + (H - 8) + '" class="g-eje" text-anchor="middle">' + (angosto ? C.fecha(x.desde).slice(0, 5) : new Date(x.desde).getDate() + ' ' + e(mesCorto(x.desde))) + '</text>' +
        '<rect class="g-toque" x="' + (m.l + banda * k) + '" y="' + m.t + '" width="' + banda + '" height="' + ah + '" data-k="' + k + '"/>';
    });
    caja.innerHTML = svg + '</svg><div class="g-globo" hidden></div>';
    caja.setAttribute('aria-label', 'Lo que entra y lo que sale cada semana. En ' + C.numero(datos.length) + ' semanas entra ' + C.soles(f.entra) + ' y sale ' + C.soles(f.sale) + '.');
    conGlobo(caja, m.l, banda, W, function (k) { var x = datos[k]; return ['Del ' + rango(x), 'Entra ' + C.soles(x.totEntra), 'Sale ' + C.soles(x.totSale)]; });
  }
  function itemFlujo(it) {
    var nombre = abre(it.ruta) ? '<a class="enlace" href="#' + e(it.ruta) + '">' + e(it.t) + '</a>' : '<b>' + e(it.t) + '</b>';
    var cuando = (it.estimado && !it.ruta) || it.atrasado ? '' : C.fecha(it.fecha);
    return '<li class="fc-item"><span class="tarea__ico">' + C.ic(it.icono) + '</span><span class="fc-item__texto">' + nombre +
      '<span class="suave chico">' + e([it.sub, cuando].filter(Boolean).join('. ')) + '</span>' +
      (it.estimado ? '<span class="etiqueta">Estimado</span>' : '') + (it.atrasado ? C.estadoHTML({ t: 'Venció el ' + C.fecha(it.fecha), tono: 'error', ic: 'alert' }) : '') +
      (it.mano ? '<button class="enlace chico" data-accion="fc-quitar" data-id="' + e(it.mano) + '">Quitar</button>' : '') + '</span><b class="num">' + C.soles(it.monto) + '</b></li>';
  }

  /* Flujo de caja: «¿Me va a alcanzar la plata?». Propuesta: no está en las olas 0 a 4. */
  C.ruta('flujo-de-caja', function () {
    var f = flujo(), w = f.primera, R = D.reglasGastos, n = f.semanas.length;
    if (C.anotarConsulta && C.veSensible && C.veSensible('deuda')) C.anotarConsulta('deuda', null, 'Flujo de caja');
    var resp;
    if (!w) {
      resp = '<div class="aviso ok">' + C.ic('circle-check') + '<span><b>Sí le alcanza.</b> En las próximas ' + C.numero(n) + ' semanas su saldo no baja de ' + C.soles(f.minimo) + ', más que su colchón de ' + C.soles(f.colchon) + '.</span></div>';
    } else {
      var cons = consejos(f);
      resp = '<section class="tarjeta bloque" aria-labelledby="fc-t-resp"><div class="rol-cab"><span class="tarea__ico tono-' + (w.falta ? 'error' : 'aviso') + '">' + C.ic('alert') + '</span><div><span class="rotulo">' + e(nombreSemana(w)) + '</span>' +
        '<h2 id="fc-t-resp">' + (w.falta ? 'No le alcanza: le faltarían ' + C.soles(-w.fin) : 'Termina con ' + C.soles(w.fin) + ', menos que su colchón de ' + C.soles(f.colchon)) + '</h2></div></div>' +
        '<div class="lista-simple">' + cons.map(function (c) {
          return '<div class="fila-ajuste"><span class="fila-ajuste__texto">' + e(c.texto) + '</span>' + (c.ruta && abre(c.ruta) ? '<span class="fila-ajuste__fin"><a class="btn btn-2" href="#' + e(c.ruta) + '">' + e(c.boton) + '</a></span>' : '') + '</div>';
        }).join('') + '</div></section>';
    }
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Flujo de caja', acciones: '<button class="btn btn-2" data-accion="fc-colchon">' + C.ic('shield-check') + 'Su colchón</button><button class="btn btn-2" data-accion="fc-agregar">' + C.ic('plus') + 'Agregar algo</button>',
        bajada: '¿Le va a alcanzar la plata? Lo que tiene hoy, lo que debe entrar y lo que debe salir en las próximas ' + C.numero(n) + ' semanas.' }) +
      resp +
      '<div class="filtros-fila"><div class="segmento" role="radiogroup" aria-label="Qué se cuenta">' +
        '<button role="radio" aria-checked="' + !f.seguro + '" data-accion="fc-modo" data-valor="estimado">Con ventas estimadas</button>' +
        '<button role="radio" aria-checked="' + f.seguro + '" data-accion="fc-modo" data-valor="seguro">Solo lo seguro</button></div>' +
        '<span class="suave chico">' + (f.seguro ? 'Cuenta solo lo que ya tiene fecha: lo que le deben y lo que usted debe.' : 'Lo estimado es lo que cobró por semana en las últimas ' + C.numero(R.semanasBase) + ' semanas: ' + C.soles(f.base) + '.') + ' <span class="etiqueta">Propuesta</span></span></div>' +
      '<section class="cifras" aria-label="El resumen de las próximas semanas">' +
        '<div class="cifra"><span class="rotulo">Tiene hoy</span><b class="num">' + C.soles(f.inicio) + '</b><span class="suave chico">En sus cajas, Yape y el banco</span></div>' +
        '<div class="cifra"><span class="rotulo">Debe entrar</span><b class="num">' + C.soles(f.entra) + '</b><span class="suave chico">' + (f.seguro ? 'Lo que le deben' : 'Lo que le deben y lo que suele vender') + '</span></div>' +
        '<div class="cifra"><span class="rotulo">Debe salir</span><b class="num">' + C.soles(f.sale) + '</b><span class="suave chico">Proveedores, gastos fijos y sueldos</span></div>' +
        '<div class="cifra"><span class="rotulo">En ' + C.numero(n) + ' semanas termina con</span><b class="num' + (f.fin < 0 ? ' texto-error' : '') + '">' + C.soles(f.fin) + '</b><span class="suave chico">Su colchón: ' + C.soles(f.colchon) + ' <span class="etiqueta">Propuesta</span></span></div>' +
      '</section>' +
      '<div class="dos-col dos-col-par">' +
        '<section class="tarjeta bloque" aria-labelledby="fc-t-saldo"><div class="bloque__enc"><h2 id="fc-t-saldo">Con cuánto termina cada semana</h2><span class="suave chico">En soles</span></div>' +
          '<div class="grafico" id="fc-g-saldo" role="img"></div>' +
          '<p class="fc-leyenda suave chico"><span><i class="fc-muestra fc-muestra-baja"></i>Baja de su colchón</span><span><i class="fc-muestra fc-muestra-raya"></i>Su colchón, ' + C.soles(f.colchon) + '</span></p></section>' +
        '<section class="tarjeta bloque" aria-labelledby="fc-t-movs"><div class="bloque__enc"><h2 id="fc-t-movs">Lo que entra y lo que sale</h2><span class="suave chico">En soles</span></div>' +
          '<div class="grafico" id="fc-g-movs" role="img"></div>' +
          '<p class="fc-leyenda suave chico"><span><i class="fc-muestra"></i>Entra</span><span><i class="fc-muestra fc-muestra-sale"></i>Sale</span></p></section>' +
      '</div>' +
      '<section class="bloque" aria-labelledby="fc-t-sem"><div class="bloque__enc"><h2 id="fc-t-sem">Semana a semana</h2><span class="suave chico">Toque una semana para ver qué entra y qué sale</span></div>' +
        '<div class="tabla-caja"><div class="fc-cab" aria-hidden="true"><span>Semana</span><span>Entra</span><span>Sale</span><span>Termina con</span><span></span></div>' +
        f.semanas.map(function (x) {
          return '<details class="fc-sem"' + (w && x.k === w.k ? ' open' : '') + '><summary><span class="fc-sem__nombre"><b>' + e(rango(x, true)) + '</b>' + (x.k === 0 ? '<span class="suave chico">Desde hoy</span>' : '') + '</span>' +
            '<span class="fc-sem__n num" data-r="Entra">' + C.soles(x.totEntra) + '</span><span class="fc-sem__n num" data-r="Sale">' + C.soles(x.totSale) + '</span>' +
            '<span class="fc-sem__n fc-sem__fin" data-r="Termina con"><b class="num' + (x.falta ? ' texto-error' : '') + '">' + C.soles(x.fin) + '</b>' +
              (x.falta ? C.estadoHTML({ t: 'No alcanza', tono: 'error', ic: 'alert' }) : x.baja ? C.estadoHTML({ t: 'Baja del colchón', tono: 'aviso', ic: 'alert' }) : '') + '</span>' +
            C.ic('chevron-down', 'ic-16 chev') + '</summary><div class="fc-sem__dentro">' +
            '<div class="fc-lado"><h3 class="rotulo">Entra</h3>' + (x.entra.length ? '<ul class="fc-items">' + x.entra.map(itemFlujo).join('') + '</ul>' : '<p class="suave chico">Nada con fecha en esta semana.</p>') + '</div>' +
            '<div class="fc-lado"><h3 class="rotulo">Sale</h3>' + (x.sale.length ? '<ul class="fc-items">' + x.sale.map(itemFlujo).join('') + '</ul>' : '<p class="suave chico">Nada con fecha en esta semana.</p>') + '</div>' +
            '</div></details>';
        }).join('') + '</div></section></div>';
    C.pantalla({ titulo: 'Flujo de caja', activo: 'flujo-de-caja', html: html, alMontar: function () {
      var dibujar = function () { dibujarSaldo(f); dibujarMovs(f); };
      dibujar();
      var t, alCambiar = function () { clearTimeout(t); t = setTimeout(dibujar, 120); };
      window.addEventListener('resize', alCambiar);
      C.alSalir = function () { window.removeEventListener('resize', alCambiar); };
    } });
  });

  // Algo que entra o sale y que el sistema no sabe: la cuota de un préstamo, un adelanto que le van a dar
  function agregarAlFlujo() {
    var s = S(), est = { sentido: 'sale' }, d = new Date(C.dia(7)), iso = function (x) { return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
    C.panel({
      titulo: 'Agregar al flujo de caja',
      html: '<p class="medio chico">Para lo que usted sabe y el sistema no: la cuota de un préstamo, un adelanto que le van a dar, una compra grande que piensa hacer.</p>' +
        '<div class="campo"><span class="campo__rotulo" id="r-sentido">¿Entra o sale?</span><div class="segmento" role="radiogroup" aria-labelledby="r-sentido">' +
          '<button type="button" role="radio" aria-checked="false" data-sentido="entra">' + C.ic('arrow-down-left', 'ic-16') + 'Entra</button><button type="button" role="radio" aria-checked="true" data-sentido="sale">' + C.ic('arrow-up-right', 'ic-16') + 'Sale</button></div></div>' +
        '<div class="campo"><label for="fc-nombre">¿Qué es?</label><input class="control" id="fc-nombre" data-foco placeholder="Por ejemplo: cuota del préstamo"><div id="fc-error-nombre"></div></div>' +
        '<div class="form-par"><div class="campo"><label for="fc-monto">¿Cuánto?</label><input class="control control-monto" id="fc-monto" inputmode="decimal" placeholder="0.00"></div>' +
          '<div class="campo"><label for="fc-fecha">¿Cuándo?</label><input class="control" id="fc-fecha" type="date" min="' + iso(new Date(C.HOY)) + '" value="' + iso(d) + '"></div></div><div id="fc-error"></div>',
      pie: '<button class="btn btn-principal" id="ok-flujo">' + C.ic('check') + 'Agregar</button>',
      alMontar: function (el) {
        el.querySelector('[aria-labelledby="r-sentido"]').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-sentido]'); if (!b) return;
          est.sentido = b.dataset.sentido;
          el.querySelectorAll('[data-sentido]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        });
        el.querySelector('#ok-flujo').addEventListener('click', function () {
          var nombre = el.querySelector('#fc-nombre').value.trim(), n = C.leerMonto(el.querySelector('#fc-monto').value), p = el.querySelector('#fc-fecha').value.split('-');
          var fecha = p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2], 12).getTime() : NaN;
          var m1 = errorEn(el, '#fc-error-nombre', nombre ? '' : 'Escriba qué es.');
          var m2 = errorEn(el, '#fc-error', isNaN(n) || n <= 0 ? 'Escriba cuánto es.' : isNaN(fecha) || C.diasHasta(fecha) < 0 ? 'Elija una fecha de hoy en adelante.' : '');
          if (m1 || m2) return;
          var a = { id: 'm' + (s.sig++), sentido: est.sentido, nombre: nombre, monto: redondo(n), fecha: fecha, quien: C.E.sesion.persona, estado: 'activo' };
          s.aMano.push(a); C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Agregó «' + nombre + '»: ' + (a.sentido === 'entra' ? 'entran ' : 'salen ') + C.soles(a.monto) + ' el ' + C.fecha(fecha) + '.', { boton: 'Deshacer', fn: function () { a.estado = 'eliminado'; C.guardar(); C.resolver(); } });
        });
      }
    });
  }
  function cambiarColchon() {
    var s = S();
    C.panel({
      titulo: 'Su colchón',
      html: '<p class="medio chico">Es lo mínimo que quiere tener siempre, por si un mes sale flojo. El flujo de caja le avisa la semana en que su saldo baja de ahí. <span class="etiqueta">Propuesta</span></p>' +
        '<div class="campo"><label for="fc-colchon">¿Cuánto quiere tener como mínimo?</label><input class="control control-monto" id="fc-colchon" inputmode="decimal" data-foco value="' + s.colchon.toFixed(2) + '"><div id="fc-error-colchon"></div></div>',
      pie: '<button class="btn btn-principal" id="ok-colchon">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        el.querySelector('#ok-colchon').addEventListener('click', function () {
          var n = C.leerMonto(el.querySelector('#fc-colchon').value), antes = s.colchon;
          if (errorEn(el, '#fc-error-colchon', isNaN(n) || n < 0 ? 'Escriba un monto.' : '')) return;
          s.colchon = redondo(n); C.guardar(); C.cerrarTodo(); C.resolver();
          C.aviso('Su colchón ahora es de ' + C.soles(s.colchon) + '.', { boton: 'Deshacer', fn: function () { s.colchon = antes; C.guardar(); C.resolver(); } });
        });
      }
    });
  }

  /* ======================== Las acciones ======================== */
  Object.assign(C.acciones, {
    'pestana-gastos': function (valor) { vista.tab = valor; C.resolver(); },
    'ga-anotar': function () { abrirAnotar({}); },
    'ga-pagar-fijo': function (el) { var f = fijo(el.dataset.id); if (f) abrirAnotar({ fijo: f }); },
    'ga-ver': function (el) { verGasto(el.dataset.id); },
    'ga-anular': function (el) { anular(el.dataset.id); },
    'ga-mes': function (el) { vista.mes = el.value; vista.tipo = 'todos'; repintar(); },
    'ga-sede': function (el) { vista.sede = el.dataset.valor; repintar(); },
    'ga-tipo': function (el) { vista.tipo = el.value; repintar(); },
    'ga-ir-lista': function () { vista.tab = 'lista'; vista.tipo = 'todos'; C.resolver(); },
    'ga-ir-fijos': function () { vista.tab = 'fijos'; C.resolver(); },
    'ga-exportar': function () { C.aviso('Descargamos los gastos de ' + mesDe(vista.mes || perHoy()) + ' en una hoja de cálculo.', { icono: 'download' }); },
    'ga-ajustes': function () { abrirAjustes(); },
    'ga-fijo-nuevo': function () { editarFijo(null); },
    'ga-fijo-menu': function (el) {
      var f = fijo(el.dataset.id);
      if (!f) return;
      C.menu(el, [
        { t: 'Cambiar', icono: 'pencil', fn: function () { editarFijo(f); } },
        f.estado === 'activo' ? { t: 'Poner en pausa', icono: 'pause', fn: function () { estadoDeFijo(f, 'inactivo', 'Puso en pausa «' + f.nombre + '». Ya no avisa ni cuenta en el flujo de caja.'); } }
          : { t: 'Volver a usar', icono: 'play', fn: function () { estadoDeFijo(f, 'activo', 'Volvió a usar «' + f.nombre + '».'); } },
        '-',
        { t: 'Quitar de la lista', icono: 'ban', fn: function () { estadoDeFijo(f, 'eliminado', 'Quitó «' + f.nombre + '» de sus gastos fijos. Lo que ya pagó sigue en sus gastos.'); } }
      ], 'der');
    },
    'fc-modo': function (el) { S().soloSeguro = el.dataset.valor === 'seguro'; C.guardar(); repintar(); },
    'fc-agregar': function () { agregarAlFlujo(); },
    'fc-colchon': function () { cambiarColchon(); },
    'fc-quitar': function (el) {
      var a = S().aMano.find(function (x) { return x.id === el.dataset.id; });
      if (!a) return;
      a.estado = 'eliminado'; C.guardar(); repintar();
      C.aviso('Quitó «' + a.nombre + '» del flujo de caja.', { icono: 'ban', boton: 'Deshacer', fn: function () { a.estado = 'activo'; C.guardar(); repintar(); } });
    }
  });

  /* ======================== Lo que no puede esperar, para Inicio ======================== */
  /* Devuelve [{ id, tono, icono, titulo, texto, ruta, boton }]: los gastos fijos que vencieron o vencen
     pronto, para quien los puede anotar, y la semana en que no alcanza, para quien ve la ganancia. */
  C.avisosGastos = function () {
    var l = [];
    if (!C.tieneFuncion('gastos') || C.moduloApagado('gastos')) return l;
    if (C.yoPuedo('caja')) {
      var pp = porPagar(), venc = pp.filter(function (x) { return x.est.clave === 'vencido'; }), uno = pp[0];
      if (pp.length) l.push({ id: 'gastos-fijos', tono: venc.length ? 'error' : 'aviso', icono: 'calendar-clock',
        titulo: pp.length === 1 ? uno.f.nombre + ' ' + uno.est.t.toLowerCase() : 'Tiene ' + C.numero(pp.length) + ' gastos fijos por pagar',
        texto: pp.length === 1 ? 'Son ' + C.soles(uno.f.monto) + ', más o menos. Cuando lo pague, anótelo con un toque.'
          : pp.slice(0, 3).map(function (x) { return x.f.nombre + ' ' + x.est.t.toLowerCase(); }).join('. ') + '.',
        ruta: 'gastos', boton: 'Ver' });
    }
    if (C.yoPuedo('ver-ganancia')) {
      var f = flujo(), w = f.primera;
      if (w) l.push({ id: 'flujo-' + w.k, tono: w.falta ? 'error' : 'aviso', icono: 'trending-up',
        titulo: nombreSemana(w) + (w.falta ? ' no le alcanza la plata' : ' baja de su colchón'),
        texto: (w.falta ? 'Le faltarían ' + C.soles(-w.fin) + '.' : 'Termina con ' + C.soles(w.fin) + ' y su colchón es de ' + C.soles(f.colchon) + '.') + ' Vea qué pago puede mover.',
        ruta: 'flujo-de-caja', boton: 'Ver' });
    }
    return l;
  };
})();
