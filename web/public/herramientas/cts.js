/* Herramienta gratis: CTS (depósito de mayo de 2027).
   Todo ocurre en el navegador: no se envía nada a ningún servidor.
   Las cuentas están en laboral.js (CoddvisorLaboral): aquí solo se leen los campos y se pinta.

   Reglas propias de esta página (verificadas contra la norma el 21-nov-2026):
   - Las fechas del semestre, del depósito y de la gratificación que entra en la base llegan de la
     página (window.CODDVISOR_PERIODO, de src/datos/laboral.ts): este programa no escribe ninguna.
     Plazo: 15 de mayo o, si cae en día inhábil, el siguiente día hábil (art. 22): se calcula, no se fija.
   - La asignación familiar sale de la mínima de cada fecha de corte, no de la de hoy: la de abril entra
     en la base (art. 21), salvo para quien se va, que cobra con la del día de su cese (art. 3). La
     gratificación que entra en la base se pagó con la de su propio corte, el 30 de noviembre para la de
     diciembre (D.S. 005-2002-TR, art. 3.2).
   - La gratificación se calcula sola con el sueldo y los meses de su semestre, hasta que la
     persona la cambie. Si se va antes del depósito: se le paga directo, dentro de las 48 horas (art. 3).
   - Menos de 4 horas diarias: no hay CTS (art. 4).
   - Quien entró en el semestre y al 30 de abril no cumple un mes completo no recibe depósito en mayo:
     su CTS se deposita con la de noviembre (D.S. 004-97-TR, art. 9). */
(function () {
  'use strict';
  var L = window.CoddvisorLaboral;
  var form = document.getElementById('cts');
  if (!form) return;
  // La cuenta llega en otro archivo (laboral.js); la mínima y el período, de la página (CODDVISOR_MINIMAS y
  // CODDVISOR_PERIODO). Si no llegaron, la página no puede responder: se dice qué hacer, como en el cierre
  // de caja, en vez de dejar a la vista las cifras del ejemplo.
  if (!L || !window.CODDVISOR_MINIMAS || !window.CODDVISOR_PERIODO) {
    form.querySelector('[data-r="cts"]').textContent = '—';
    form.querySelector('[data-r="frase"]').textContent = 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.';
    ['[data-uno]', '[data-tres]'].forEach(function (s) { var x = form.querySelector(s); if (x) x.hidden = true; });
    return;
  }

  // El semestre del depósito y el de la gratificación que entra en su base (src/datos/laboral.ts, periodos.cts).
  var SEMESTRE = window.CODDVISOR_PERIODO, GRATI = SEMESTRE.grati;
  // En palabras: los meses de esa gratificación («de julio a diciembre»), el mes de su corte («noviembre») y
  // el del corte de la CTS («abril»).
  var mes = function (iso) { return L.MESES[L.fecha(iso).getMonth()]; };
  var mesesDeGrati = 'de ' + mes(GRATI.desde) + ' a ' + mes(GRATI.hasta), mesCorteGrati = mes(GRATI.corte), mesCorte = mes(SEMESTRE.corte);
  // El depósito siguiente, seis meses después: ahí va lo que todavía no se deposita en este.
  var siguiente = (function () { var d = L.masMeses(L.fecha(SEMESTRE.deposito), 6); return L.MESES[d.getMonth()] + ' de ' + d.getFullYear(); })();

  var $ = function (s) { return form.querySelector(s); };
  var r = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  var el = function (n) { return form.elements[n]; };
  function elegido(n) { var x = form.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : ''; }

  var limite = L.habil(L.fecha(SEMESTRE.deposito));
  form.querySelectorAll('[data-limite]').forEach(function (x) { x.textContent = L.larga(limite); });

  var gratiTocada = false;
  el('grati').addEventListener('input', function () { gratiTocada = el('grati').value.trim() !== ''; });

  function ctsPara(regimen, d) {
    var grati = d.grati != null ? d.grati : L.gratiParaCts(regimen, d.mensualGrati, d.mesesGrati);
    var x = L.cts({ regimen: regimen, mensual: d.mensual, grati: grati, meses: d.t.meses, dias: d.t.dias });
    if (x) x.grati = grati;
    return x;
  }
  function pintarBarra(v) { var b = document.querySelector('[data-barra-n]'); if (b) b.textContent = v; }

  function calcular() {
    var modo = elegido('modo') || 'completo';
    var regSel = elegido('regimen') || 'general';
    var noSabe = regSel === 'nose';
    var antes = el('antes').checked;
    var regimen = noSabe ? 'general' : L.regimenEfectivo(regSel, antes);
    $('[data-antes]').hidden = !(regSel === 'pequena' || regSel === 'micro');
    $('[data-f="ingreso"]').hidden = modo !== 'entro';
    $('[data-f="cese"]').hidden = modo !== 'cese';

    var sueldo = L.centimos(el('sueldo').value);
    var cese = modo === 'cese';
    var fechaIngreso = modo === 'entro' ? el('ingreso').value : '', fechaCese = cese ? el('cese').value : '';
    // La remuneración del mes: la del corte de la CTS (art. 21) o, para quien se va, la del día de su cese
    // (art. 3). La etiqueta dice esa misma asignación: la página la trae escrita y aquí se reescribe con la
    // que entra en la cuenta. La gratificación se pagó con la asignación de su propio corte.
    // El cese cuenta dentro del semestre, como en el tiempo trabajado: una fecha escrita fuera de él no lo alarga.
    var diaDelMes = !fechaCese ? SEMESTRE.corte : fechaCese < SEMESTRE.desde ? SEMESTRE.desde : fechaCese > SEMESTRE.hasta ? SEMESTRE.hasta : fechaCese;
    var asigMes = L.asignacion(diaDelMes), asigGrati = L.asignacion(GRATI.corte);
    r('asig-mes').textContent = L.solesCortos(asigMes);
    r('sueldo-et').textContent = cese ? 'Sueldo mensual al dejar el trabajo' : 'Sueldo mensual de ' + mesCorte;
    var conAsig = el('asignacion').checked;
    var prom = L.promedioRegular(L.centimos(el('extras').value), el('extras3').checked);
    var mensual = sueldo + (conAsig ? asigMes : 0) + prom;
    var mensualGrati = sueldo + (conAsig ? asigGrati : 0) + prom;

    // Tiempo trabajado dentro del semestre, menos las faltas, y meses de la gratificación de diciembre
    var t = L.tiempoEnPeriodo({ desde: SEMESTRE.desde, hasta: SEMESTRE.hasta, ingreso: fechaIngreso, cese: fechaCese, faltas: L.entero(el('faltas').value) });
    var mesesGrati = Math.min(6, L.tiempoEnPeriodo({ desde: GRATI.desde, hasta: GRATI.hasta, ingreso: fechaIngreso }).meses);

    var d = { mensual: mensual, mensualGrati: mensualGrati, t: t, mesesGrati: mesesGrati, grati: gratiTocada ? L.centimos(el('grati').value) : null };

    if (!gratiTocada) el('grati').placeholder = (L.gratiParaCts(regimen, mensualGrati, mesesGrati) / 100).toFixed(2);
    // La gratificación propuesta dice con qué la calcula: el sueldo que se escribió arriba y, si la recibe, la
    // asignación del corte de esa gratificación. Si el sueldo de entonces fue otro, la persona la cambia.
    // Sin un mes completo en el semestre de la gratificación, no la recibió: se dice eso, no «0 meses».
    r('grati-ayuda').textContent = gratiTocada ? 'La que usted escribió.' :
      !mesesGrati ? 'No le tocó la gratificación de ' + GRATI.nombre + ': no completó un mes ' + mesesDeGrati + '. Cámbiela si fue otra.' :
      'Calculada con ' + (cese ? 'su último sueldo' : 'su sueldo de ' + mesCorte) +
      (conAsig ? ', la asignación de ' + mesCorteGrati + ' (' + L.solesCortos(asigGrati) + ')' : '') +
      ' y ' + mesesGrati + (mesesGrati === 1 ? ' mes ' : ' meses ') + mesesDeGrati + '. Cámbiela si fue otra.';

    r('et').textContent = cese ? 'Pague directo a la persona, dentro de 48 horas' : 'Deposite hasta el ' + L.larga(limite);
    $('[data-tres]').hidden = !noSabe;
    $('[data-uno]').hidden = noSabe;

    // Cuando no hay depósito, un solo porqué, el primero que aplica: sin jornada de 4 horas o sin sueldo;
    // la microempresa, que nunca deposita; la fecha que el modo pide y todavía no está escrita; quien
    // todavía no cumple un mes (D.S. 004-97-TR, art. 9); y quien no tiene tiempo que contar, porque sus
    // faltas lo cubren todo.
    var sinJornada = !el('horas4').checked;
    var porque = sinJornada ? 'Con menos de 4 horas diarias en promedio, no corresponde CTS.'
      : sueldo === 0 ? 'Escriba el sueldo para ver el depósito.'
      : !noSabe && regimen === 'micro' ? 'La microempresa inscrita en el REMYPE no deposita CTS. Si no está inscrita, paga como el régimen general.'
      : cese && !fechaCese ? 'Escriba el último día de trabajo para ver cuánto pagarle.'
      : modo === 'entro' && !fechaIngreso ? 'Escriba la fecha de ingreso para ver el depósito.'
      : fechaIngreso && !L.cumpleMes(fechaIngreso, SEMESTRE.hasta) ? 'Todavía no cumple un mes de trabajo: este tiempo se deposita en ' + siguiente + ', junto con el semestre que viene.'
      : !t.meses && !t.dias ? 'Con esas faltas no queda tiempo trabajado en el semestre: no hay CTS que depositar.'
      : '';
    if (porque) {
      L.sinMonto(form, r('cts'), porque);
      return L.fichas(form);
    }

    if (noSabe) {
      ['general', 'pequena', 'micro'].forEach(function (g) {
        var x = ctsPara(g, d);
        r('t-' + g).textContent = x ? L.soles(x.total) : 'S/ 0.00';
        r('t-' + g + '-det').textContent = x ? 'Base ' + L.soles(x.base) : 'No corresponde';
      });
      var g0 = ctsPara('general', d);
      L.contar(r('cts'), g0.total);
      r('frase').textContent = 'Prepare el monto del régimen general: es el más alto. Confirme su régimen en la consulta del REMYPE.';
      pintarBarra(L.soles(g0.total));
      return L.fichas(form);
    }

    var x = ctsPara(regimen, d);
    var mitad = regimen === 'pequena';
    L.contar(r('cts'), x.total);
    r('frase').textContent = (antes && regSel !== 'general' ? 'Con el régimen general, porque ya trabajaba antes de la inscripción. ' : '') +
      (cese ? 'Junto con la constancia de cese, para que retire su cuenta.' : 'Completo, sin descontar nada, en el banco que eligió la persona.');
    r('base').textContent = L.soles(x.base);
    r('base-det').textContent = L.soles(mensual) + ' + ' + L.soles(Math.round(x.grati / 6)) + ' (un sexto de la gratificación)';
    r('tiempo').textContent = L.textoTiempo(t);
    r('por-meses').textContent = L.soles(x.porMeses);
    r('por-dias').textContent = L.soles(x.porDias);
    r('cuenta').innerHTML = (mitad ? 'Pequeña empresa: la mitad.<br>' : '') +
      L.numero(x.base) + ' ÷ ' + (mitad ? 24 : 12) + ' × ' + t.meses + ' = <span class="ce">' + L.numero(x.porMeses) + '</span>' +
      (t.dias ? '<br>' + L.numero(x.base) + ' ÷ ' + (mitad ? 720 : 360) + ' × ' + t.dias + ' = <span class="ce">' + L.numero(x.porDias) + '</span>' : '') +
      '<br>Total: <span class="am">' + L.numero(x.total) + '</span>';
    pintarBarra(L.soles(x.total));
    L.fichas(form);
  }

  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  L.copiar($('[data-copiar]'), $('[data-copiado]'), function () {
    return 'CTS de ' + SEMESTRE.nombre + ': ' + r('cts').textContent + '. ' + r('frase').textContent + ' (coddvisor.com/herramientas/cts/)';
  });
  window.addEventListener('resize', function () { L.fichas(form); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { L.fichas(form); });
  L.barraMovil(form, $('.cts-res'));
  calcular();
})();
