/* Herramienta gratis: IGV de una venta.
   Todo ocurre en el navegador: no se envía nada a ningún servidor.
   La cuenta y las tasas por año están en igv-cuenta.js (CoddvisorIgv): aquí solo se leen los campos
   y se pinta. Si el año del visitante no está en la tabla, la página lo dice en vez de adivinar.

   Además de la cuenta: botones de un toque (con una ficha que se desliza), montos de ejemplo,
   la barra «suyo / SUNAT», la cuenta escrita con los números de la persona, «Copiar resultado»,
   la barra fija del celular y, en la guía, «Pruebe con su precio». */
(function () {
  'use strict';
  var I = window.CoddvisorIgv;
  var form = document.getElementById('igv');
  if (!form) return;
  // La cuenta llega en otro archivo (igv-cuenta.js). Si no llegó, la página no puede responder: se dice qué
  // hacer, como en el cierre de caja, en vez de dejar a la vista las cifras del ejemplo.
  if (!I) {
    form.querySelector('[data-r="igv"]').textContent = '—';
    form.querySelector('[data-r="frase"]').textContent = 'No cargó la cuenta. Revise su conexión a internet y vuelva a cargar la página.';
    return;
  }

  var anio = new Date().getFullYear();
  var tasasAnio = I.tasas(anio);
  var conocido = tasasAnio.conocido;
  var soles = I.soles, numero = I.numero, pct = I.pct, divisor = I.divisor;
  var menos = false;
  try { menos = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var $ = function (s) { return form.querySelector(s); };
  var r = function (k) { return form.querySelector('[data-r="' + k + '"]'); };

  function elegido(nombre) {
    var el = form.querySelector('input[name="' + nombre + '"]:checked');
    return el ? el.value : '';
  }

  /* Un número que cuenta hasta su valor. Cada cuenta lleva su propia ficha: si otra cuenta o un
     texto (el del Nuevo RUS) toma el número mientras cuenta, la anterior se detiene sin escribir. Pero
     si la cuenta que va ya va hacia ese mismo valor, sigue: al tocar un botón, el navegador avisa dos
     veces («input» y «change»), y la segunda no debe cortar la cuenta que empezó la primera. */
  var animados = typeof WeakMap === 'function' ? new WeakMap() : null;
  function contar(el, c) {
    if (menos || !animados) { el.textContent = soles(c); return; }
    var antes = animados.get(el);
    if (antes && antes.hasta === c) return;
    var desde = antes ? antes.hasta : c;
    var esta = { hasta: c };
    animados.set(el, esta);
    if (desde === c) { el.textContent = soles(c); return; }
    var t0 = performance.now();
    (function paso(ahora) {
      if (animados.get(el) !== esta) return;
      var p = Math.min(1, (ahora - t0) / 450), e = 1 - Math.pow(1 - p, 3);
      el.textContent = soles(Math.round(desde + (c - desde) * e));
      if (p < 1) requestAnimationFrame(paso);
    })(t0);
  }
  function escribir(el, texto) {
    if (animados) animados.delete(el);
    el.textContent = texto;
  }

  /* La ficha blanca de los botones de un toque se desliza hasta el elegido. */
  function fichas() {
    form.querySelectorAll('.seg').forEach(function (s) {
      var f = s.querySelector('.seg-ficha'), l = s.querySelector('input:checked + label');
      if (!f || !l) return;
      f.style.width = l.offsetWidth + 'px';
      f.style.transform = 'translateX(' + (l.offsetLeft - 4) + 'px)';
    });
  }

  /* Rótulos de las tasas según el año del visitante. */
  var esp = $('#ig-especial');
  if (tasasAnio.especial) {
    r('tasa-especial').textContent = pct(tasasAnio.especial.igv + tasasAnio.especial.ipm);
  } else {
    esp.disabled = true;
    r('tasa-especial').textContent = 'Especial';
  }
  if (!conocido) r('aviso-anio').hidden = false;

  function calcular() {
    var monto = I.centimos(form.elements.monto.value);
    var incluye = elegido('incluye') !== 'no';
    var tipo = elegido('tasa') || 'general';
    var t = I.tasa(tasasAnio, tipo);
    // Cuánto es suyo, cuánto de la SUNAT y, del impuesto, cuánto es IGV y cuánto municipal.
    var x = I.cuenta({ monto: monto, incluye: incluye, tasa: t });
    var base = x.base, igv = x.igv, total = x.total, ipm = x.ipm, igvSolo = x.igvSolo, tasa = x.tasa;
    var vacio = monto === 0;

    // Ayudas bajo cada grupo de botones. En el Nuevo RUS el precio no lleva IGV: la pregunta de si
    // lo incluye no aplica, y sus botones se apagan (no se ocultan, para que nada salte bajo el dedo).
    form.querySelectorAll('input[name="incluye"]').forEach(function (el) { el.disabled = !t; });
    r('ayuda-incl').textContent = !t ? 'En el Nuevo RUS su precio no lleva IGV: escriba lo que cobra.'
      : (incluye ? 'Es el precio que paga el cliente, como el de la etiqueta.' : 'Es su valor de venta, y quiere saber cuánto cobrar.');
    r('ayuda-tasa').textContent = !t ? 'En el Nuevo RUS no cobra IGV: su cuota del mes lo reemplaza.'
      : (tipo === 'especial' ? 'Solo restaurantes, hoteles y alojamientos mype que cumplen los requisitos de SUNAT (ver la guía).'
        : (conocido ? 'La mayoría de negocios paga 18 %. En ' + anio + ': ' + pct(t.igv) + ' de IGV + ' + pct(t.ipm) + ' municipal.' : 'La mayoría de negocios paga 18 %. Revise el reparto vigente en SUNAT.') +
          (anio >= 2028 ? ' La tasa especial de restaurantes y hoteles terminó el 31 de diciembre de 2027.' : ''));

    // Resultado.
    r('et').textContent = !t ? 'Nuevo RUS' : 'De esta venta, es de la SUNAT';
    if (!t) escribir(r('igv'), 'No cobra IGV'); else contar(r('igv'), igv);
    r('frase').textContent = vacio ? (t ? 'Escriba el precio de una venta y verá cuánto es del IGV.' : 'Escriba el precio de una venta.')
      : (!t ? 'El cliente paga ' + soles(total) + '. Usted paga su cuota fija del Nuevo RUS.'
        : (incluye ? 'De los ' + soles(total) + ' que paga el cliente, ' + soles(base) + ' son suyos.'
                   : 'Cobre ' + soles(total) + ': su valor de venta más el IGV.'));
    r('base').textContent = soles(base);
    r('igv-solo').textContent = soles(igvSolo);
    r('ipm').textContent = soles(ipm);
    r('lbl-igv').textContent = t ? 'IGV (' + pct(t.igv) + ')' : 'IGV';
    r('lbl-ipm').textContent = t ? 'Municipal (' + pct(t.ipm) + ')' : 'Municipal';
    var todo = Math.max(1, total);
    $('[data-b="suyo"]').style.flexGrow = (base / todo * 100).toFixed(2);
    $('[data-b="igv"]').style.flexGrow = (igvSolo / todo * 100).toFixed(2);
    $('[data-b="ipm"]').style.flexGrow = (ipm / todo * 100).toFixed(2);
    // En el Nuevo RUS no hay IGV ni municipal: la barra es toda suya, sin los trozos de la SUNAT.
    $('[data-b="igv"]').hidden = !t;
    $('[data-b="ipm"]').hidden = !t;

    // La cuenta escrita con los números de la persona.
    r('cuenta').innerHTML = vacio ? 'Escriba un monto arriba.'
      : (!t ? 'Nuevo RUS: no cobra IGV.<br>Todo el monto es suyo.'
        : (incluye
          ? numero(total) + ' ÷ ' + divisor(tasa) + ' = <span class="ce">' + numero(base) + '</span><br>' + numero(total) + ' − ' + numero(base) + ' = <span class="am">' + numero(igv) + '</span>'
          : numero(base) + ' × ' + String(tasa / 10000) + ' = <span class="am">' + numero(igv) + '</span><br>' + numero(base) + ' + ' + numero(igv) + ' = <span class="ce">' + numero(total) + '</span>'));
    // En el Nuevo RUS no se divide entre nada: el enlace que lo explica sobra.
    r('por-que').hidden = !t;

    // Comprobantes (maquetas).
    form.querySelectorAll('[data-c="total"]').forEach(function (el) { el.textContent = soles(total); });
    r('c-base').textContent = soles(base);
    r('c-igv').textContent = soles(igv);
    r('c-igv-tasa').textContent = t ? 'IGV ' + pct(tasa) : 'IGV';
    // En el Nuevo RUS no se cobra IGV (D. Leg. 937, arts. 4 y 8): su boleta no lo lleva dentro.
    r('c-boleta').textContent = t ? 'El IGV va dentro; la boleta no lo separa.' : 'No lleva IGV: su cuota del mes lo reemplaza.';
    $('[data-c="factura"]').hidden = !t;
    $('[data-c="sin-factura"]').hidden = !!t;
    $('[data-c="dni"]').classList.toggle('ve', I.pideDni(total));

    var bn = document.querySelector('[data-barra-n]');
    if (bn) bn.textContent = t ? soles(igv) : 'No cobra IGV';
    fichas();
  }

  form.addEventListener('input', calcular);
  form.addEventListener('change', calcular);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.querySelectorAll('[data-m]').forEach(function (b) {
    b.addEventListener('click', function () { form.elements.monto.value = b.getAttribute('data-m'); calcular(); });
  });
  $('[data-copiar]').addEventListener('click', function () {
    var texto = 'Precio ' + $('[data-c="total"]').textContent + ': valor de venta ' + r('base').textContent + ', IGV ' + r('c-igv').textContent + '.';
    var aviso = $('[data-copiado]');
    var listo = function () { aviso.textContent = 'Copiado.'; setTimeout(function () { aviso.textContent = ''; }, 2400); };
    try { navigator.clipboard.writeText(texto).then(listo, function () { aviso.textContent = texto; }); } catch (e) { aviso.textContent = texto; }
  });
  window.addEventListener('resize', fichas);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fichas);

  /* Barra fija del celular: mientras se escribe y el resultado no se ve. */
  var barra = document.querySelector('[data-barra]');
  if (barra && 'IntersectionObserver' in window) {
    var enForm = false, enRes = false;
    var pintar = function () { barra.classList.toggle('ve', enForm && !enRes); };
    new IntersectionObserver(function (es) { enForm = es[0].isIntersecting; pintar(); }, { rootMargin: '0px 0px -30% 0px' }).observe(form);
    new IntersectionObserver(function (es) { enRes = es[0].isIntersecting; pintar(); }, { threshold: .3 }).observe($('.igv-res'));
  }

  calcular();

  /* ---------- Guía: «Pruebe con su precio» (con la tasa general del año) ---------- */
  var ep = document.getElementById('esc-precio');
  if (ep) {
    var eS = document.querySelector('[data-eb="s"]'), eI = document.querySelector('[data-eb="i"]');
    var paso = -1, pesoS = 100, pesoI = 18;
    var barras = function () {
      eS.style.flexGrow = paso >= 2 ? pesoS : 0;
      eI.style.flexGrow = paso >= 3 ? pesoI : 0;
    };
    var escena = function () {
      var pr = I.centimos(ep.value) || 11800;
      var cu = I.cuenta({ monto: pr, incluye: true, tasa: tasasAnio.general }), va = cu.base, ig = cu.igv;
      var poner = function (k, v) { document.querySelectorAll('[data-e="' + k + '"]').forEach(function (el) { el.textContent = v; }); };
      poner('p', soles(pr)); poner('p2', numero(pr)); poner('p3', numero(pr)); poner('p4', numero(pr));
      poner('v', numero(va)); poner('v2', numero(va)); poner('v3', numero(va)); poner('i', numero(ig)); poner('i2', numero(ig));
      eS.textContent = 'Suyo ' + soles(va); eI.textContent = 'IGV ' + soles(ig);
      pesoS = (va / pr * 100).toFixed(2); pesoI = (ig / pr * 100).toFixed(2);
      barras();
    };
    document.addEventListener('guia:paso', function (e) { paso = e.detail; barras(); });
    ep.addEventListener('input', escena);
    escena();
  }
})();
