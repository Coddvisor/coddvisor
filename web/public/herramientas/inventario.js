/* Herramienta gratis: conteo de inventario por talla y color.
   Todo ocurre en el navegador de la persona: no se envía nada a ningún servidor.
   La cuenta (diferencias, valor de lo que falta, dónde buscar, el archivo para Excel y el ejemplo)
   está en inventario-cuenta.js (CoddvisorInventario): aquí se arma la hoja, se guarda y se pinta.

   Cada modelo tiene sus colores (filas) y sus tallas (columnas). En cada celda se anota:
   - Contó: lo que se encontró, en unidades enteras desde 0.
   - Debería haber: lo que dice el cuaderno o el sistema. Es opcional.

   Conteo a ciegas por defecto: «debería haber» y las diferencias se ocultan hasta que la persona marca
   «Mostrar debería haber». Así quien cuenta no copia el número esperado.

   El costo por unidad es opcional y se guarda en céntimos (enteros), como en el cierre de caja.
   Lo escrito se guarda en este navegador (localStorage). Si no se puede (ventana privada), la
   herramienta funciona igual. */
(function () {
  'use strict';
  var V = window.CoddvisorInventario;
  var form = document.getElementById('inventario');
  if (!form) return;
  // La cuenta llega en otro archivo (inventario-cuenta.js), que se registra solo si llegó montos.js. Si no
  // llegó, la hoja no puede responder: se dice qué hacer, como en el cierre de caja. Lo guardado en el
  // navegador no se toca.
  if (!V) {
    form.querySelector('[data-r="veredicto"]').textContent = 'No cargó la cuenta';
    form.querySelector('[data-r="linea"]').textContent = 'Revise su conexión a internet y vuelva a cargar la página. Lo que escribió no se pierde.';
    return;
  }

  var CLAVE = 'coddvisor-inventario-v1';
  var MAX = V.MAX, SEP = V.SEP;
  var centimos = V.centimos, soles = V.soles, entero = V.entero, unidades = V.unidades, lista = V.lista, tiene = V.tiene;
  var modelos = [];
  var $ = function (s, base) { return (base || form).querySelector(s); };
  var r = function (k) { return form.querySelector('[data-r="' + k + '"]'); };
  var caja = $('[data-modelos]');
  var barra = document.querySelector('[data-barra]');

  /* ---------- Celdas ---------- */
  function celda(m, color, talla) {
    var k = color + SEP + talla;
    if (!m.c[k]) m.c[k] = { n: null, d: null };
    return m.c[k];
  }

  /* ---------- Pintar los bloques de cada modelo ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function pintarModelos() {
    var abiertos = {};
    caja.querySelectorAll('details[data-id]').forEach(function (d) { abiertos[d.getAttribute('data-id')] = d.open; });
    var html = modelos.map(function (m) {
      var abierto = abiertos[m.id] === undefined ? true : abiertos[m.id];
      var cab = '<tr><th scope="col">Color</th>' + m.tallas.map(function (t) { return '<th scope="col">' + esc(t) + '</th>'; }).join('') + '</tr>';
      var filas = m.colores.map(function (co) {
        return '<tr><th scope="row">' + esc(co) + '</th>' + m.tallas.map(function (t) {
          var x = celda(m, co, t);
          var et = esc(m.nombre + ', ' + co + ', talla ' + t);
          return '<td><div class="inv-celda" data-co="' + esc(co) + '" data-t="' + esc(t) + '">' +
            '<input class="inv-n" type="text" inputmode="numeric" placeholder="0" value="' + (x.n === null ? '' : x.n) + '" aria-label="Contó: ' + et + '">' +
            '<button type="button" class="inv-mas" data-mas aria-label="Una más: ' + et + '">+</button>' +
            '<input class="inv-d" data-solo-ver type="text" inputmode="numeric" placeholder="deb." value="' + (x.d === null ? '' : x.d) + '" aria-label="Debería haber: ' + et + '">' +
            '<span class="inv-dif" data-solo-ver></span></div></td>';
        }).join('') + '</tr>';
      }).join('');
      var sub = [m.costo !== null ? soles(m.costo) + ' por unidad' : 'Sin costo', m.colores.length + (m.colores.length === 1 ? ' color' : ' colores'), m.tallas.length + (m.tallas.length === 1 ? ' talla' : ' tallas')].join(', ');
      return '<details class="inv-modelo" data-id="' + m.id + '"' + (abierto ? ' open' : '') + '>' +
        '<summary><span class="inv-m-nom">' + esc(m.nombre) + '</span><span class="inv-m-sub">' + esc(sub) + '</span><b class="inv-m-tot" data-tot></b></summary>' +
        '<div class="inv-grilla-caja"><table class="inv-grilla"><thead>' + cab + '</thead><tbody>' + filas + '</tbody></table></div>' +
        '<div class="inv-pie">' +
          '<div class="inv-agrega"><input type="text" data-nuevo-co placeholder="Otro color" aria-label="Agregar un color a ' + esc(m.nombre) + '"><button type="button" class="boton-claro" data-accion-m="color">Agregar color</button></div>' +
          '<div class="inv-agrega"><input type="text" data-nuevo-t placeholder="Otra talla" aria-label="Agregar una talla a ' + esc(m.nombre) + '"><button type="button" class="boton-claro" data-accion-m="talla">Agregar talla</button></div>' +
          '<button type="button" class="enlace-boton" data-accion-m="quitar">Quitar este modelo</button>' +
          '<p class="inv-error" data-error-m role="alert" hidden></p>' +
        '</div></details>';
    }).join('');
    caja.innerHTML = html || '<p class="inv-vacio" data-vacio>Todavía no hay modelos. Agregue el primero en el paso 2, o pruebe con un ejemplo.</p>';
  }
  function modeloDe(el) {
    var d = el.closest('details[data-id]');
    if (!d) return null;
    var id = d.getAttribute('data-id');
    for (var i = 0; i < modelos.length; i++) if (modelos[i].id === id) return modelos[i];
    return null;
  }

  /* ---------- Calcular ---------- */
  function calcular() {
    var ver = form.elements.ver.checked;
    form.classList.toggle('inv--ver', ver);
    $('[data-modo-tx]').textContent = ver
      ? 'Escriba debajo de cada número cuánto debería haber, según su cuaderno o su sistema. Deje vacío lo que no sepa.'
      : 'Conteo a ciegas: quien cuenta no ve cuánto debería haber, así no lo copia. Al terminar, marque la casilla de arriba.';

    var k = V.cuenta(modelos);
    // Cada celda muestra su diferencia y su estado; cada bloque, lo que se contó del modelo.
    modelos.forEach(function (m, i) {
      var bloque = caja.querySelector('details[data-id="' + m.id + '"]');
      if (!bloque) return;
      m.colores.forEach(function (co) {
        m.tallas.forEach(function (t) {
          var div = bloque.querySelector('.inv-celda[data-co="' + CSS.escape(co) + '"][data-t="' + CSS.escape(t) + '"]');
          if (!div) return;
          var x = k.modelos[i].celdas[co + SEP + t];
          div.querySelector('.inv-dif').textContent = x.dif === null ? '' : (x.dif === 0 ? '✓' : (x.dif > 0 ? '+' + x.dif : '−' + (-x.dif)));
          div.setAttribute('data-e', ver ? x.e : '');
        });
      });
      bloque.querySelector('[data-tot]').textContent = unidades(k.modelos[i].total);
    });

    // Veredicto.
    var vd = V.veredicto(k, ver, modelos.length > 0), e = vd.e, v = vd.v;
    $('.ver-estado').setAttribute('data-e', e);
    r('veredicto').textContent = v;
    r('linea').textContent = vd.linea;

    var sg = $('[data-sugiere]');
    sg.hidden = !(ver && k.pistas.length);
    $('[data-sugiere-tx]').innerHTML = k.pistas.slice(0, 3).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');

    r('contado').textContent = unidades(k.contado);
    r('contado-pie').textContent = unidades(k.contado);
    r('deberia').textContent = unidades(k.deberia);
    r('faltan').textContent = unidades(k.faltan);
    r('sobran').textContent = unidades(k.sobran);
    r('valor').textContent = soles(k.valorFalta);
    var sc = k.sinCosto;
    var nota = r('nota-costo');
    nota.hidden = !(ver && sc.length);
    nota.textContent = sc.length ? 'Sin costo anotado: ' + sc.join(', ') + '. Sus faltas no entran en el valor.' : '';
    $('[data-difs]').innerHTML = ver ? k.difs.slice(0, 12).map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') +
      (k.difs.length > 12 ? '<li>y ' + (k.difs.length - 12) + ' diferencias más (todas salen en el archivo para Excel)</li>' : '') : '';

    // Pasos de arriba.
    var hechos = [!!(form.elements.sede.value.trim() || form.elements.quien.value.trim()), modelos.length > 0, k.contado > 0];
    var cuenta = 0;
    hechos.forEach(function (h, i) { var li = form.querySelector('[data-riel="' + (i + 1) + '"]'); if (li) li.classList.toggle('hecho', h); if (h) cuenta++; });
    $('[data-avance-tx]').textContent = cuenta + ' de 3 pasos';

    if (barra) {
      barra.setAttribute('data-e', e);
      barra.querySelector('[data-barra-tx]').textContent = v;
      barra.querySelector('[data-barra-n]').textContent = e === 'falta' && k.valorFalta ? soles(k.valorFalta) : '';
    }
  }

  /* ---------- Guardar en este navegador ---------- */
  function guardar() {
    var datos = { sede: form.elements.sede.value, fecha: form.elements.fecha.value, quien: form.elements.quien.value, ver: form.elements.ver.checked, modelos: modelos };
    try { window.localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {}
  }
  function recuperar() {
    var datos = null;
    try { datos = JSON.parse(window.localStorage.getItem(CLAVE) || 'null'); } catch (e) {}
    if (!datos) return;
    ['sede', 'fecha', 'quien'].forEach(function (k) { if (typeof datos[k] === 'string') form.elements[k].value = datos[k]; });
    form.elements.ver.checked = !!datos.ver;
    if (Array.isArray(datos.modelos)) modelos = datos.modelos.filter(function (m) { return m && m.nombre && Array.isArray(m.tallas) && Array.isArray(m.colores) && m.c; });
    // Una hoja de antes del arreglo de los ids puede traer dos modelos con el mismo: el segundo recibe uno propio.
    var vistos = {};
    modelos.forEach(function (m) { if (vistos[m.id]) m.id = idNuevo(); vistos[m.id] = 1; });
  }
  function hoy() {
    var d = new Date(), dos = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
  }
  // La hora en milésimas y un número que sube en cada modelo: dos modelos creados en la misma milésima
  // (los del ejemplo) nunca comparten id. Los ids guardados de antes no llevan guion: no chocan.
  var serie = 0;
  function idNuevo() { return 'm' + Date.now().toString(36) + '-' + (serie++); }

  /* ---------- Agregar un modelo ---------- */
  var nuevo = $('[data-nuevo]');
  var campo = function (n) { return nuevo.querySelector('[data-n="' + n + '"]'); };
  function error(el, tx) { el.textContent = tx; el.hidden = !tx; }
  nuevo.addEventListener('click', function (e) {
    var chip = e.target.closest('[data-lista]');
    if (chip) { campo('tallas').value = chip.getAttribute('data-lista'); campo('tallas').focus(); }
  });
  $('[data-accion="agregar"]').addEventListener('click', function () {
    var aviso = $('[data-error]');
    var nombre = campo('nombre').value.trim().replace(/\s+/g, ' ');
    var costo = centimos(campo('costo').value);
    var tallas = lista(campo('tallas').value, true);
    var colores = lista(campo('colores').value, false);
    if (!nombre) { error(aviso, 'Escriba el nombre del modelo.'); campo('nombre').focus(); return; }
    if (modelos.some(function (m) { return m.nombre.toLowerCase() === nombre.toLowerCase(); })) { error(aviso, 'Ya agregó «' + nombre + '». Para sumarle colores o tallas, use los botones de su bloque.'); return; }
    if (costo !== null && isNaN(costo)) { error(aviso, 'El costo debe ser un monto, por ejemplo 18.50. También puede dejarlo vacío.'); campo('costo').focus(); return; }
    if (!tallas.length) { error(aviso, 'Toque una lista de tallas o escriba las suyas, separadas por comas.'); campo('tallas').focus(); return; }
    if (!colores.length) { error(aviso, 'Escriba al menos un color.'); campo('colores').focus(); return; }
    if (tallas.length > MAX || colores.length > MAX) { error(aviso, 'Use hasta ' + MAX + ' tallas y ' + MAX + ' colores por modelo.'); return; }
    error(aviso, '');
    modelos.push({ id: idNuevo(), nombre: nombre, costo: costo, tallas: tallas, colores: colores, c: {} });
    campo('nombre').value = ''; campo('costo').value = ''; campo('colores').value = '';
    // Las tallas se quedan: el siguiente modelo suele tener la misma curva.
    pintarModelos(); calcular(); guardar();
    campo('nombre').focus();
  });

  /* ---------- Dentro de cada bloque ---------- */
  caja.addEventListener('input', function (e) {
    var input = e.target;
    var m = modeloDe(input);
    var div = input.closest('.inv-celda');
    if (!m || !div) return;
    var limpio = entero(input.value);
    if (String(input.value) !== (limpio === null ? '' : String(limpio))) input.value = limpio === null ? '' : limpio;
    var x = celda(m, div.getAttribute('data-co'), div.getAttribute('data-t'));
    if (input.classList.contains('inv-n')) x.n = limpio; else x.d = limpio;
    calcular(); guardar();
  });
  caja.addEventListener('click', function (e) {
    var mas = e.target.closest('[data-mas]');
    var m = modeloDe(e.target);
    if (!m) return;
    if (mas) {
      var div = mas.closest('.inv-celda');
      var x = celda(m, div.getAttribute('data-co'), div.getAttribute('data-t'));
      x.n = Math.min(99999, (x.n || 0) + 1);
      div.querySelector('.inv-n').value = x.n;
      calcular(); guardar();
      return;
    }
    var acc = e.target.closest('[data-accion-m]');
    if (!acc) return;
    var bloque = acc.closest('details');
    var err = bloque.querySelector('[data-error-m]');
    var tipo = acc.getAttribute('data-accion-m');
    if (tipo === 'quitar') {
      if (!window.confirm('¿Quitar «' + m.nombre + '» y todo lo contado de este modelo?')) return;
      modelos = modelos.filter(function (x) { return x !== m; });
    } else {
      var input = bloque.querySelector(tipo === 'color' ? '[data-nuevo-co]' : '[data-nuevo-t]');
      var nuevos = lista(input.value, tipo === 'talla');
      var arr = tipo === 'color' ? m.colores : m.tallas;
      if (!nuevos.length) { error(err, tipo === 'color' ? 'Escriba el color.' : 'Escriba la talla.'); input.focus(); return; }
      var repetida = nuevos.filter(function (v) { return tiene(arr, v); });
      if (repetida.length) { error(err, '«' + repetida[0] + '» ya está en este modelo.'); input.focus(); return; }
      if (arr.length + nuevos.length > MAX) { error(err, 'Use hasta ' + MAX + ' por modelo.'); return; }
      nuevos.forEach(function (v) { arr.push(v); });
    }
    pintarModelos(); calcular(); guardar();
  });
  caja.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var t = e.target;
    if (t.matches('[data-nuevo-co], [data-nuevo-t]')) { e.preventDefault(); t.parentNode.querySelector('button').click(); }
  });
  nuevo.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); $('[data-accion="agregar"]').click(); }
  });

  /* ---------- Archivo para Excel (CSV) ---------- */
  function descargar() {
    if (!modelos.length) { window.alert('Primero agregue un modelo y cuente.'); return; }
    var sede = form.elements.sede.value.trim(), fecha = form.elements.fecha.value, quien = form.elements.quien.value.trim();
    var texto = V.csv(modelos, { sede: sede, fecha: fecha, quien: quien });
    var nombre = V.nombreArchivo(sede, fecha || hoy());
    var url = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ---------- Imprimir ---------- */
  function imprimir(vacia) {
    if (!modelos.length) { window.alert('Primero agregue un modelo.'); return; }
    caja.querySelectorAll('details').forEach(function (d) { d.open = true; });
    form.classList.toggle('inv--vacia', !!vacia);
    window.print();
    setTimeout(function () { form.classList.remove('inv--vacia'); }, 500);
  }

  /* ---------- Botones del resultado ---------- */
  $('[data-accion="excel"]').addEventListener('click', descargar);
  $('[data-accion="imprimir"]').addEventListener('click', function () { imprimir(false); });
  $('[data-accion="vacia"]').addEventListener('click', function () { imprimir(true); });
  $('[data-accion="borrar"]').addEventListener('click', function () {
    if (!window.confirm('¿Borrar todos los modelos y lo contado, y empezar una hoja nueva?')) return;
    modelos = [];
    ['sede', 'quien'].forEach(function (k) { form.elements[k].value = ''; });
    form.elements.fecha.value = hoy();
    form.elements.ver.checked = false;
    try { window.localStorage.removeItem(CLAVE); } catch (e) {}
    pintarModelos(); calcular();
    form.elements.sede.focus();
  });
  // Ejemplo (V.EJEMPLO): un polo y un jean en la Sede Centro. Faltan 3 unidades (S/ 81.00 a costo) y sobra 1.
  $('[data-accion="ejemplo"]').addEventListener('click', function () {
    if ((modelos.length || form.elements.sede.value.trim()) && !window.confirm('¿Reemplazar lo escrito con un ejemplo?')) return;
    modelos = V.EJEMPLO.modelos.map(function (e) { return V.armar(e, idNuevo()); });
    form.elements.sede.value = V.EJEMPLO.sede;
    form.elements.quien.value = V.EJEMPLO.quien;
    if (!form.elements.fecha.value) form.elements.fecha.value = hoy();
    form.elements.ver.checked = true;
    pintarModelos(); calcular(); guardar();
  });

  form.addEventListener('input', function (e) {
    if (e.target.closest('[data-modelos]') || e.target.closest('[data-nuevo]')) return;
    calcular(); guardar();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  /* La barra del celular se ve solo mientras se cuenta y el resultado no está en pantalla. */
  if (barra && 'IntersectionObserver' in window) {
    var enHoja = false, enRes = false;
    var pintarBarra = function () { barra.classList.toggle('ve', enHoja && !enRes && modelos.length > 0); };
    new IntersectionObserver(function (es) { enHoja = es[0].isIntersecting; pintarBarra(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('[data-conteo]'));
    new IntersectionObserver(function (es) { enRes = es[0].isIntersecting; pintarBarra(); }, { threshold: 0.2 }).observe($('.veredicto'));
  }

  recuperar();
  if (!form.elements.fecha.value) form.elements.fecha.value = hoy();
  pintarModelos();
  calcular();
})();
