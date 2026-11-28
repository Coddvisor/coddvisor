/* Herramienta gratis: cierre de caja.
   Todo ocurre en el navegador de la persona: no se envía nada a ningún servidor.

   La cuenta vive en cuenta-del-dia.js, que es la misma de las guías del blog: este archivo solo lee
   la hoja, le pide la cuenta y la muestra. No repite ninguna fórmula.

   Lo que muestra:
   - El veredicto del cajón. Si la persona anotó sus ventas en efectivo, si cuadra, sobra o falta.
     Si no, la venta del día según la plata, y que así no se sabe si faltó plata.
   - El cuadre del celular (Yape, Plin y transferencias), si anotó sus ventas por ahí.
   - «Dónde buscar» cuando algo no cuadra, y la venta del día por partes.
   - Los pasos de arriba, que se marcan cuando cada parte de la hoja tiene datos.
   - La hoja final, que se arma mientras se llena; es lo único que sale al imprimir.
   - «Probar con un ejemplo», con el caso de la guía de abajo (faltan S/ 10).

   Lo escrito se guarda en este navegador (localStorage) para no perderlo si se cierra la página.
   Si el navegador no deja guardar (ventana privada), la herramienta funciona igual. */
(function () {
  'use strict';
  var form = document.getElementById('cierre');
  var C = window.CoddvisorCuentaDelDia;
  if (!form || !C) return;

  // v2: «Gastos» y «Retiros» se juntaron en «Salió del cajón» (28-nov-2026). Lo guardado con la v1 se
  // pasa una vez, para que nadie abra su hoja con lo que salió en blanco y un «sobran» que no es.
  var CLAVE = 'coddvisor-cierre-de-caja-v2', CLAVE_V1 = 'coddvisor-cierre-de-caja-v1';
  var MONTOS = ['fondo', 'ventas', 'entro', 'salio', 'yape', 'plin', 'transf', 'entro_cel', 'devolvio', 'ventas_cel', 'tarjeta', 'fio'];
  var CELULAR = ['yape', 'plin', 'transf', 'entro_cel', 'devolvio', 'ventas_cel'];
  var conteo = Array.prototype.slice.call(form.querySelectorAll('[data-valor]'));
  var $ = function (s) { return form.querySelector(s); };
  var r$ = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  var t$ = function (k) { return form.querySelector('[data-t="' + k + '"]'); };
  var estado = $('.ver-estado');
  var barra = document.querySelector('[data-barra]');
  var menos = false;
  try { menos = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function cantidad(texto) {
    var n = parseInt(String(texto || '').trim(), 10);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function valor(nombre) { return form.elements[nombre] ? form.elements[nombre].value : ''; }
  function monto(nombre) { return C.centimos(valor(nombre)); }
  function escrito(nombre) { return valor(nombre).trim() !== ''; }
  // Un monto que todavía no se puede sacar (falta contar o falta lo de la mañana) se muestra «—».
  function solesO(c) { return c == null ? '—' : C.soles(c); }
  function numeroO(c) { return c == null ? '—' : C.numero(c); }

  /* Un número que cuenta hasta su valor (sin animación si se pidió menos movimiento). */
  var animados = typeof WeakMap === 'function' ? new WeakMap() : null;
  function contar(el, c, conSigno) {
    if (!el) return;
    if (c == null) { if (animados) animados.delete(el); el.textContent = '—'; return; }
    if (menos || !animados) { el.textContent = C.soles(c, conSigno); return; }
    var desde = animados.has(el) ? animados.get(el) : c;
    animados.set(el, c);
    if (desde === c) { el.textContent = C.soles(c, conSigno); return; }
    var t0 = performance.now();
    (function paso(ahora) {
      var p = Math.min(1, (ahora - t0) / 450), e = 1 - Math.pow(1 - p, 3);
      el.textContent = C.soles(Math.round(desde + (c - desde) * e), conSigno);
      if (p < 1 && animados.get(el) === c) requestAnimationFrame(paso);
    })(t0);
  }

  /* El veredicto del cajón en palabras. «e» es el color: vacio, cuadra, sobra, falta o venta. */
  function veredicto(r) {
    var caj = r.cajon;
    switch (caj.estado) {
      case 'vacio': return { e: 'vacio', v: 'Llene la hoja', l: 'Cuando cuente el efectivo, aquí verá si la caja cuadra y cuánto vendió. O pruebe con un ejemplo.' };
      case 'falta-abrio': return { e: 'vacio', v: 'Llene la hoja', l: 'Falta lo que había en el cajón al abrir (paso 2). Si abrió con el cajón vacío, escriba 0.' };
      case 'falta-conteo': return { e: 'vacio', v: 'Llene la hoja', l: 'Falta contar los billetes y monedas (paso 3).' };
      case 'cuadra': return { e: 'cuadra', v: 'La caja cuadra', l: 'Lo contado es igual a lo que debería haber. Puede cerrar con tranquilidad.' };
      case 'sobran': return { e: 'sobra', v: 'Sobran ' + C.soles(caj.diferencia), l: 'Hay más efectivo del que debería.' };
      case 'faltan': return { e: 'falta', v: 'Faltan ' + C.soles(-caj.diferencia), l: 'Hay menos efectivo del que debería.' };
      case 'revisar':
        return { e: 'falta', v: 'Revise el paso 2', l: caj.anotado != null
          ? 'Lo que salió del cajón suma más que lo que había, lo vendido y lo que entró. Quizás un monto quedó en el casillero equivocado.'
          : 'Lo que hay y lo que salió suman menos que lo que había al abrir y lo que entró. Revise si anotó todo lo que salió.' };
    }
    // Sin la hoja: la venta sale de la plata. Si lo del celular no cuadra consigo mismo, esa venta está mal.
    if (r.celular.estado === 'revisar') return { e: 'falta', v: 'Revise el paso 4', l: 'Lo que entró por el celular sin ser venta y lo que devolvió suman más que lo que le llegó.' };
    return { e: 'venta', v: 'Vendió ' + C.soles(r.venta), l: 'Es la venta según la plata. Si se perdió plata, aquí no se nota: para saberlo, anote cada venta y escriba sus ventas en efectivo.' };
  }

  /* El cuadre del celular en palabras; null si no hay nada que decir (no escribió o no anotó ventas). */
  function veredictoCelular(cel) {
    switch (cel.estado) {
      case 'cuadra': return { e: 'cuadra', v: 'Cuadra', l: 'Lo que le llegó es igual a sus ventas por celular y lo que entró sin ser venta.' };
      case 'sobran': return { e: 'sobra', v: 'Sobran ' + C.soles(cel.diferencia), l: 'Le llegó más de lo que dice su hoja.' };
      case 'faltan': return { e: 'falta', v: 'Faltan ' + C.soles(-cel.diferencia), l: 'Le llegó menos de lo que dice su hoja.' };
      case 'falta-llego': return { e: 'vacio', v: 'Falta un dato', l: 'Escriba lo que le llegó por Yape, Plin o transferencias (paso 4).' };
      case 'revisar': return { e: 'falta', v: 'Revise el paso 4', l: 'Lo que entró sin ser venta y lo que devolvió suman más que lo que le llegó.' };
    }
    return null;
  }

  function calcular() {
    var hay = 0, hayConteo = false;
    conteo.forEach(function (input) {
      var c = Number(input.getAttribute('data-valor'));
      var n = cantidad(input.value);
      if (input.value.trim() !== '') hayConteo = true;
      hay += c * n;
      var fila = input.closest('.billete');
      if (fila) fila.classList.toggle('tiene', n > 0);
      var sub = form.querySelector('[data-sub="' + c + '"]');
      if (sub) sub.textContent = n ? C.soles(c * n) : '—';
    });

    var r = C.cuenta({
      abrio: monto('fondo'), ventas: monto('ventas'), entro: monto('entro'), salio: monto('salio'),
      hay: hayConteo ? hay : null,
      yape: monto('yape'), plin: monto('plin'), transf: monto('transf'),
      devolvio: monto('devolvio'), entroCel: monto('entro_cel'), ventasCel: monto('ventas_cel'),
      tarjeta: monto('tarjeta'), fio: monto('fio')
    });
    var caj = r.cajon, cel = r.celular;
    // Sin la hoja de ventas, la venta sale de la plata: no hay «debería haber» que mostrar.
    var modo = caj.anotado == null && caj.ventas != null ? 'plata' : 'cuadre';
    form.setAttribute('data-modo', modo);

    var ver = veredicto(r);
    estado.setAttribute('data-e', ver.e);
    r$('veredicto').textContent = ver.v;
    r$('linea').textContent = ver.l;

    // Dónde buscar: solo cuando algo no cuadra, en el cajón o en el celular.
    var pista = C.pista(r);
    $('[data-sugiere]').hidden = !pista;
    if (pista) $('[data-sugiere-tx]').textContent = pista;

    // Balanza: las dos barras a la misma escala.
    var deberia = caj.deberia == null ? 0 : caj.deberia;
    contar(r$('esperado'), deberia);
    contar(r$('contado'), hay);
    contar(r$('contado-pie'), hay);
    var maximo = Math.max(deberia, hay, 1);
    $('[data-pista="deb"]').style.width = (Math.max(0, deberia) / maximo * 100) + '%';
    $('[data-pista="hay"]').style.width = (hay / maximo * 100) + '%';
    r$('diferencia').textContent = caj.diferencia == null ? '—' : C.soles(caj.diferencia, true);

    // El celular.
    var vc = veredictoCelular(cel);
    var bloque = $('[data-celular]');
    bloque.hidden = !vc;
    if (vc) {
      bloque.setAttribute('data-e', vc.e);
      r$('celular').textContent = vc.v;
      r$('celular-l').textContent = vc.l;
    }

    // La venta del día, por partes.
    r$('v-efectivo').textContent = solesO(caj.ventas);
    r$('v-celular').textContent = C.soles(cel.ventas);
    r$('v-tarjeta').textContent = C.soles(r.tarjeta);
    r$('v-fiado').textContent = C.soles(r.fiado);
    contar(r$('v-total'), r.venta);

    // Pasos de arriba: cada uno se marca cuando su parte tiene datos.
    var hechos = [
      escrito('sede') || escrito('quien'),
      escrito('fondo'),
      hayConteo,
      CELULAR.some(escrito),
      escrito('tarjeta') || escrito('fio')
    ];
    var cuenta = 0;
    hechos.forEach(function (h, i) {
      var li = form.querySelector('[data-riel="' + (i + 1) + '"]');
      if (li) li.classList.toggle('hecho', h);
      if (h) cuenta++;
    });
    $('[data-avance-tx]').textContent = cuenta + ' de ' + hechos.length + ' pasos';

    // La hoja final.
    var fecha = valor('fecha');
    var cab = [valor('sede').trim(), fecha ? fecha.split('-').reverse().join('/') : '', valor('quien').trim()].filter(Boolean).join('  |  ');
    t$('cab').textContent = cab || 'Sede, fecha y quién cierra';
    t$('fondo').textContent = numeroO(caj.abrio);
    t$('ventas').textContent = numeroO(caj.anotado);
    t$('entro').textContent = C.numero(monto('entro') || 0);
    t$('salio').textContent = C.numero(monto('salio') || 0);
    t$('deb').textContent = numeroO(caj.deberia);
    t$('hay').textContent = C.numero(hay);
    t$('estado').setAttribute('data-e', ver.e);
    t$('estado').textContent = { cuadra: 'CUADRA', vacio: 'Sin cerrar', sobra: 'SOBRAN ' + C.numero(Math.abs(caj.diferencia || 0)),
      falta: caj.estado === 'faltan' ? 'FALTAN ' + C.numero(-caj.diferencia) : 'REVISAR', venta: '' }[ver.e];
    t$('v-efectivo').textContent = numeroO(caj.ventas);
    t$('v-celular').textContent = C.numero(cel.ventas);
    var celT = t$('celular');
    celT.hidden = !vc || vc.e === 'vacio';
    if (vc) celT.textContent = 'Celular: ' + (cel.estado === 'cuadra' ? 'CUADRA' : (cel.estado === 'sobran' ? 'SOBRAN ' + C.numero(cel.diferencia)
      : (cel.estado === 'faltan' ? 'FALTAN ' + C.numero(-cel.diferencia) : 'REVISAR')));
    t$('v-tarjeta').textContent = C.numero(r.tarjeta);
    t$('v-fiado').textContent = C.numero(r.fiado);
    t$('total').textContent = numeroO(r.venta);
    t$('firma').textContent = valor('quien').trim() ? 'Firma de ' + valor('quien').trim() : 'Firma de quien cierra';

    // Barra del celular: el veredicto y su monto.
    if (barra) {
      barra.setAttribute('data-e', ver.e);
      barra.querySelector('[data-barra-tx]').textContent = ver.e === 'venta' ? 'Vendió hoy' : ver.v;
      barra.querySelector('[data-barra-n]').textContent = ver.e === 'venta' ? C.soles(r.venta)
        : (caj.diferencia == null || caj.estado === 'revisar' ? '' : C.soles(caj.diferencia, true));
    }
  }

  /* ---------- Guardar en este navegador ---------- */
  function guardar() {
    var datos = {};
    Array.prototype.forEach.call(form.elements, function (el) { if (el.name) datos[el.name] = el.value; });
    try { window.localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {}
  }
  function leer(clave) {
    try { return JSON.parse(window.localStorage.getItem(clave) || 'null'); } catch (e) { return null; }
  }
  function recuperar() {
    var datos = leer(CLAVE);
    if (!datos) {
      datos = leer(CLAVE_V1);
      if (datos && datos.salio == null && (String(datos.gastos || '').trim() || String(datos.retiros || '').trim())) {
        datos.salio = C.numero((C.centimos(datos.gastos) || 0) + (C.centimos(datos.retiros) || 0)).replace(/,/g, '');
      }
    }
    if (!datos) return;
    Object.keys(datos).forEach(function (k) { if (form.elements[k]) form.elements[k].value = datos[k]; });
    if (!leer(CLAVE)) { guardar(); try { window.localStorage.removeItem(CLAVE_V1); } catch (e) {} }
  }

  /* Fecha de hoy por defecto (fecha local, no la de Greenwich). */
  function hoy() {
    var d = new Date();
    var dos = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
  }
  function hayAlgo() {
    return Array.prototype.some.call(form.elements, function (el) { return el.name && el.name !== 'fecha' && String(el.value).trim() !== ''; });
  }

  /* + y − del conteo. */
  form.addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]');
    if (!b) return;
    var input = b.parentNode.querySelector('input');
    input.value = Math.max(0, cantidad(input.value) + Number(b.getAttribute('data-d'))) || '';
    var fila = b.closest('.billete');
    if (fila && !menos) { fila.classList.add('toque'); setTimeout(function () { fila.classList.toggle('toque', false); }, 200); }
    calcular(); guardar();
  });

  /* La barra del celular se ve solo mientras se llena la hoja y el resultado no está en pantalla. */
  if (barra && 'IntersectionObserver' in window) {
    var enHoja = false, enRes = false;
    var pintarBarra = function () { barra.classList.toggle('ve', enHoja && !enRes); };
    new IntersectionObserver(function (es) { enHoja = es[0].isIntersecting; pintarBarra(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('.hoja'));
    new IntersectionObserver(function (es) { enRes = es[0].isIntersecting; pintarBarra(); }, { threshold: 0.2 }).observe($('.veredicto'));
  }

  recuperar();
  if (!form.elements.fecha.value) form.elements.fecha.value = hoy();
  calcular();

  form.addEventListener('input', function () { calcular(); guardar(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  $('[data-accion="imprimir"]').addEventListener('click', function () { window.print(); });
  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (!window.confirm('¿Borrar todo lo escrito y empezar una hoja nueva?')) return;
    form.reset();
    try { window.localStorage.removeItem(CLAVE); window.localStorage.removeItem(CLAVE_V1); } catch (e) {}
    form.elements.fecha.value = hoy();
    calcular();
    form.elements.sede.focus();
  });
  // El ejemplo de la guía de abajo: faltan S/ 10.00 en el cajón, el celular cuadra y vendió S/ 1,965.50.
  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if (hayAlgo() && !window.confirm('¿Reemplazar lo escrito con un ejemplo?')) return;
    var campos = C.EJEMPLO.campos;
    ['sede', 'quien'].concat(MONTOS).forEach(function (k) { if (form.elements[k]) form.elements[k].value = campos[k] || ''; });
    conteo.forEach(function (input) { input.value = C.EJEMPLO.conteo[input.getAttribute('data-valor')] || ''; });
    if (!form.elements.fecha.value) form.elements.fecha.value = hoy();
    calcular(); guardar();
  });
})();
