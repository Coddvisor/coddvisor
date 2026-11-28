/* El libro de reclamaciones (src/pages/libro-de-reclamaciones.astro). Sin librerías.
   1. Lo escrito se guarda en este navegador mientras se llena (sessionStorage: se borra al cerrar
      la pestaña, para no dejar un DNI en una computadora prestada). Un corte no borra nada.
   2. Al enviar, la hoja va a /api/libro con un número único que se guarda hasta que la hoja entra:
      si la red falla después de guardarla, el reintento recibe el mismo número de hoja, no otro.
      Si la persona cambia lo escrito antes de reintentar, va con un número único nuevo: así la
      hoja que ve en pantalla es siempre la que quedó guardada.
   3. Guardada, la pantalla muestra la hoja completa, para imprimir o guardar en PDF, y dice si la
      copia salió hacia su correo (le pregunta a la base unas pocas veces, sitio_copia_reclamacion).
      Si recarga la página, la vuelve a ver, mientras no cierre la pestaña.
   4. Si la base no responde, muestra la hoja en texto para mandarla por correo o copiarla.
   Todo texto se pone con textContent, nunca como HTML. */
(function () {
  'use strict';
  var form = document.querySelector('[data-libro]');
  if (!form) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var listas = { tipos: [], bienes: [], documentos: [], moneda: { simbolo: 'S/' }, plazo: 15 };
  try { listas = JSON.parse($('[data-libro-listas]').textContent); } catch (e) {}
  var BORRADOR = 'coddvisor-libro-borrador';
  var ID = 'coddvisor-libro-id';
  var ULTIMA = 'coddvisor-libro-ultima';
  var estado = $('[data-libro-estado]');
  var boton = form.querySelector('button[type="submit"]');
  var FALTA = { nombre: 'su nombre completo', documento_numero: 'el número de su documento', domicilio: 'su domicilio',
    correo: 'su correo', apoderado_nombre: 'el nombre de su padre, su madre o quien le represente',
    bien_descripcion: 'qué producto o servicio fue', detalle: 'qué pasó', pedido: 'qué nos pide que hagamos' };
  var CAMPOS = ['nombre', 'documento_tipo', 'documento_numero', 'domicilio', 'correo', 'telefono', 'apoderado_nombre',
    'bien_descripcion', 'monto', 'detalle', 'pedido'];

  function buscar(lista, codigo) { for (var i = 0; i < lista.length; i++) if (lista[i].codigo === codigo) return lista[i]; return null; }
  function guardar(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function leer(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function quitar(k) { try { sessionStorage.removeItem(k); } catch (e) {} }

  function nuevoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  // ---------- Lo que se ve según lo elegido ----------
  var menor = form.querySelector('[data-menor]');
  var apoderado = $('[data-apoderado]');
  function verMenor() {
    apoderado.hidden = !menor.checked;
    form.apoderado_nombre.required = menor.checked;
  }
  menor.addEventListener('change', verMenor);
  function verDocumento() {
    var d = buscar(listas.documentos, form.documento_tipo.value);
    if (!d) return;
    $('[data-doc-ayuda]').textContent = d.ayuda;
    form.documento_numero.inputMode = d.codigo === 'dni' || d.codigo === 'ruc' ? 'numeric' : 'text';
  }
  form.documento_tipo.addEventListener('change', verDocumento);
  function verTipo() {
    var t = buscar(listas.tipos, (form.querySelector('[name="tipo"]:checked') || {}).value);
    if (t) $('[data-tipo-ayuda]').textContent = t.explica;
  }
  Array.prototype.forEach.call(form.querySelectorAll('[name="tipo"]'), function (r) { r.addEventListener('change', verTipo); });

  // ---------- El borrador ----------
  function datos() {
    var d = {};
    CAMPOS.forEach(function (c) { d[c] = form[c].value; });
    d.es_menor_de_edad = menor.checked;
    d.pide_carta = form.pide_carta.checked;
    d.bien_tipo = (form.querySelector('[name="bien_tipo"]:checked') || {}).value || '';
    d.tipo = (form.querySelector('[name="tipo"]:checked') || {}).value || '';
    return d;
  }
  function recuperar() {
    var b = null;
    try { b = JSON.parse(leer(BORRADOR) || 'null'); } catch (e) {}
    if (!b) return;
    CAMPOS.forEach(function (c) { if (typeof b[c] === 'string') form[c].value = b[c]; });
    menor.checked = b.es_menor_de_edad === true;
    form.pide_carta.checked = b.pide_carta === true;
    ['bien_tipo', 'tipo'].forEach(function (n) {
      var r = form.querySelector('[name="' + n + '"][value="' + (b[n] || '').replace(/[^a-z_]/g, '') + '"]');
      if (r) r.checked = true;
    });
  }
  form.addEventListener('input', function () { guardar(BORRADOR, JSON.stringify(datos())); });
  form.addEventListener('change', function () { guardar(BORRADOR, JSON.stringify(datos())); });
  recuperar();
  verMenor();
  verDocumento();
  verTipo();

  // ---------- La hoja guardada ----------
  function fila(caja, dt, dd) {
    if (dd === null || dd === undefined || dd === '') return;
    caja.appendChild(Object.assign(document.createElement('dt'), { textContent: dt }));
    caja.appendChild(Object.assign(document.createElement('dd'), { textContent: dd }));
  }
  function seccion(caja, t) { caja.appendChild(Object.assign(document.createElement('p'), { className: 'lr-sec', textContent: t })); }
  function montoTexto(v) {
    var s = String(v || '').trim();
    return s ? (/^s\//i.test(s) ? s : listas.moneda.simbolo + ' ' + s) : '';
  }
  function mostrarHoja(d, r) {
    guardar(ULTIMA, JSON.stringify({ d: d, r: r }));
    var hoja = $('[data-libro-hoja]');
    hoja.querySelector('[data-h="numero"]').textContent = r.numero;
    hoja.querySelector('[data-h="correo"]').textContent = d.correo.trim().toLowerCase();
    hoja.querySelector('[data-h="responder_hasta_texto"]').textContent = r.responder_hasta_texto;
    var dl = $('[data-libro-detalle]');
    dl.textContent = '';
    var doc = buscar(listas.documentos, d.documento_tipo);
    var bien = buscar(listas.bienes, d.bien_tipo);
    var tipo = buscar(listas.tipos, d.tipo);
    fila(dl, 'Fecha y hora', r.fecha_hora);
    seccion(dl, '1. Quien reclama');
    fila(dl, 'Nombre', d.nombre.trim());
    fila(dl, 'Documento', (doc ? doc.texto + ' ' : '') + d.documento_numero.trim().toUpperCase());
    fila(dl, 'Domicilio', d.domicilio.trim());
    fila(dl, 'Correo', d.correo.trim().toLowerCase());
    fila(dl, 'Teléfono', d.telefono.trim() || 'No lo dejó');
    if (d.es_menor_de_edad) fila(dl, 'Padre, madre o representante', d.apoderado_nombre.trim());
    if (d.pide_carta) fila(dl, 'Respuesta', 'Por correo y también por carta a su domicilio');
    seccion(dl, '2. Lo que contrató');
    fila(dl, bien ? bien.texto : 'Lo que contrató', d.bien_descripcion.trim());
    fila(dl, 'Monto reclamado', r.monto_texto || 'No lo indicó');
    seccion(dl, '3. Su ' + (tipo ? tipo.texto.toLowerCase() : 'reclamo'));
    fila(dl, 'Lo que pasó', d.detalle.trim());
    fila(dl, 'Lo que pide', d.pedido.trim());
    $('[data-libro-formulario]').hidden = true;
    $('[data-libro-respaldo]').hidden = true;
    hoja.hidden = false;
    hoja.focus();
    hoja.scrollIntoView({ block: 'start' });
    contarCopia(r.id, d.correo.trim().toLowerCase(), r.copia);
  }

  // Cómo va la copia: la base la manda apenas se guarda la hoja; aquí se pregunta unas pocas veces.
  function decirCopia(c, correo) {
    var caja = $('[data-libro-copia]');
    var res = c && c.resultado;
    caja.classList.toggle('mal', res === 'fallo' || res === 'no_salio');
    caja.textContent = res === 'enviado' ? 'Le enviamos una copia a ' + correo + '. Si no la ve, revise su correo no deseado.'
      : res === 'en_camino' ? 'Le estamos enviando una copia a ' + correo + '…'
      : res === 'sin_confirmar' ? 'La copia salió hacia ' + correo + '. Si no le llega, guarde esta hoja: es su constancia.'
      : 'No pudimos enviarle la copia por correo. Guarde esta hoja ahora con «Imprimir o guardar en PDF»: es su constancia. Su hoja sí quedó guardada y le responderemos a ' + correo + '.';
    return res === 'en_camino';
  }
  function contarCopia(id, correo, copia) {
    if (!decirCopia(copia, correo)) return;
    var cuerpo = document.body;
    var url = cuerpo.getAttribute('data-supabase'), llave = cuerpo.getAttribute('data-supabase-llave');
    var esperas = [3000, 6000, 12000, 25000];
    function preguntar() {
      if (!esperas.length || !url) return;
      setTimeout(function () {
        fetch(url + '/rest/v1/rpc/sitio_copia_reclamacion', {
          method: 'POST', headers: { apikey: llave, 'content-type': 'application/json' }, body: JSON.stringify({ p_id: id }),
        }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
          if (c && !decirCopia(c, correo)) return;
          preguntar();
        }, preguntar);
      }, esperas.shift());
    }
    preguntar();
  }

  // ---------- Si la base no responde ----------
  function textoHoja(d) {
    var doc = buscar(listas.documentos, d.documento_tipo), bien = buscar(listas.bienes, d.bien_tipo), tipo = buscar(listas.tipos, d.tipo);
    return ['HOJA DE RECLAMACIÓN (sin número: no se pudo guardar)', '',
      '1. QUIEN RECLAMA', 'Nombre: ' + d.nombre.trim(), 'Documento: ' + (doc ? doc.texto : '') + ' ' + d.documento_numero.trim(),
      'Domicilio: ' + d.domicilio.trim(), 'Correo: ' + d.correo.trim(), 'Teléfono: ' + (d.telefono.trim() || 'No lo dejó'),
      d.es_menor_de_edad ? 'Padre, madre o representante: ' + d.apoderado_nombre.trim() : '',
      d.pide_carta ? 'Pide la respuesta también por carta a su domicilio.' : '', '',
      '2. LO QUE CONTRATÓ', (bien ? bien.texto : '') + ': ' + d.bien_descripcion.trim(), 'Monto reclamado: ' + (montoTexto(d.monto) || 'No lo indicó'), '',
      '3. ' + (tipo ? tipo.texto.toUpperCase() : 'RECLAMO'), 'Lo que pasó:', d.detalle.trim(), '', 'Lo que pide:', d.pedido.trim()]
      .filter(function (l, i, a) { return l !== '' || (a[i - 1] !== '' && i > 0); }).join('\n');
  }
  function mostrarRespaldo(d) {
    var t = textoHoja(d);
    var caja = $('[data-libro-respaldo]');
    $('[data-libro-respaldo-texto]').value = t;
    var a = $('[data-libro-correo]');
    a.href = a.href.split('?')[0] + '?subject=' + encodeURIComponent('Hoja de reclamación') + '&body=' + encodeURIComponent(t);
    caja.hidden = false;
    caja.focus();
    caja.scrollIntoView({ block: 'start' });
  }
  $('[data-libro-copiar]').addEventListener('click', function () {
    var campo = $('[data-libro-respaldo-texto]');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(campo.value).catch(function () { campo.select(); });
    else { campo.select(); try { document.execCommand('copy'); } catch (e) {} }
  });
  $('[data-libro-reintentar]').addEventListener('click', function () {
    $('[data-libro-respaldo]').hidden = true;
    form.requestSubmit ? form.requestSubmit() : boton.click();
  });

  // ---------- Enviar ----------
  function marcar(campo) {
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (x) { x.removeAttribute('aria-invalid'); });
    var c = campo && form.querySelector('[name="' + campo + '"]');
    if (c) { c.setAttribute('aria-invalid', 'true'); c.focus(); }
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var d = datos();
    var falta = CAMPOS.concat(['bien_tipo', 'tipo']).filter(function (c) {
      var x = form.querySelector('[name="' + c + '"]');
      return x && x.required && !String(d[c] || '').trim();
    })[0];
    if (falta) { estado.textContent = 'Falta escribir ' + (FALTA[falta] || 'un dato') + '.'; marcar(falta); return; }
    // El mismo número único solo si lo escrito no cambió desde el intento anterior.
    var huella = JSON.stringify(d);
    var pendiente = null;
    try { pendiente = JSON.parse(leer(ID) || 'null'); } catch (e) {}
    var id = pendiente && pendiente.huella === huella ? pendiente.id : nuevoId();
    guardar(ID, JSON.stringify({ id: id, huella: huella }));
    d.id = id;
    d.sitio_web = form.sitio_web.value;
    boton.disabled = true;
    estado.textContent = 'Guardando su hoja…';
    fetch('/api/libro', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (c) { return { estado: r.status, cuerpo: c }; }); })
      .then(function (r) {
        boton.disabled = false;
        if (r.estado === 200 && r.cuerpo.ok) {
          estado.textContent = '';
          quitar(BORRADOR);
          quitar(ID);
          mostrarHoja(d, r.cuerpo);
          return;
        }
        if (r.estado === 400 || r.estado === 413) {
          estado.textContent = r.cuerpo.error || 'Revise lo que escribió.';
          marcar(r.cuerpo.campo);
          return;
        }
        // Hoy no entran más hojas: la persona recibe la suya entera para mandarla por correo.
        if (r.estado === 429) {
          estado.textContent = r.cuerpo.error || '';
          mostrarRespaldo(d);
          return;
        }
        estado.textContent = '';
        mostrarRespaldo(d);
      }, function () {
        boton.disabled = false;
        estado.textContent = '';
        mostrarRespaldo(d);
      });
  });

  $('[data-libro-imprimir]').addEventListener('click', function () { window.print(); });

  // Si ya dejó una hoja en esta pestaña y recargó la página, la vuelve a ver con su número.
  var ultima = null;
  try { ultima = JSON.parse(leer(ULTIMA) || 'null'); } catch (e) {}
  if (ultima && ultima.d && ultima.r && ultima.r.numero) mostrarHoja(ultima.d, ultima.r);
  $('[data-libro-otra]').addEventListener('click', function () {
    quitar(ULTIMA);
    form.reset();
    verMenor(); verDocumento(); verTipo();
    $('[data-libro-hoja]').hidden = true;
    $('[data-libro-formulario]').hidden = false;
    form.nombre.focus();
  });
})();
