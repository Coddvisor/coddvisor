/* Pestaña Reclamaciones del panel (src/pages/equipo/index.astro). Sin librerías.
   Pide las hojas a sitio_reclamaciones_equipo, con la sesión de public/equipo/sesion.js. Lo que
   vence primero va arriba, con el plazo en palabras: «Quedan 3 días hábiles», «Vence hoy»,
   «Venció hace 2 días». Responder anexa la respuesta y la manda al correo de la persona; si un
   correo no salió, «Enviar otra vez».
   Lo que alguien escribe en una respuesta se guarda por hoja (en esta pestaña): la actualización
   automática, otra acción o volver a entrar no lo borran.
   panel.js abre la pestaña y la actualiza; este archivo solo dibuja y responde.
   Todo texto que viene de la base se pone con textContent, nunca como HTML. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function el(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function cuando(t) { return new Date(t).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }); }
  function nuevoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  var estadoCaja = function () { return $('[data-recl-estado]'); };

  // Borradores de respuesta, por hoja: el texto y el número único de esa respuesta.
  var BORRADORES = 'coddvisor-recl-borradores';
  var borradores = {};
  try { borradores = JSON.parse(sessionStorage.getItem(BORRADORES) || '{}') || {}; } catch (e) {}
  function guardarBorradores() { try { sessionStorage.setItem(BORRADORES, JSON.stringify(borradores)); } catch (e) {} }

  // El plazo en una frase, con su ícono: el estado no depende solo del color.
  function plazo(h) {
    var n = h.dias_restantes;
    if (n < 0) return { clase: 'vencido', texto: '✕ Venció hace ' + (-n) + (n === -1 ? ' día' : ' días') + ' (' + h.responder_hasta_texto + ')' };
    if (n === 0) return { clase: 'vencido', texto: '! Vence hoy, ' + h.responder_hasta_texto };
    return { clase: n <= 3 ? 'vencido' : 'pendiente', texto: '● Quedan ' + n + (n === 1 ? ' día hábil' : ' días hábiles') + ', hasta el ' + h.responder_hasta_texto };
  }
  var MOTIVO = { sin_clave: 'falta la clave del correo', tope: 'se pasó un tope de copias', sospecha: 'el formulario lo llenó un robot',
    sin_sello: 'la hoja llegó sin el sello del sitio', error: 'el envío falló en la base' };
  // Cuál tope fue, por el ajuste que se pasó. Las copias retenidas antes del 29-nov-2026 no lo dicen.
  var TOPE = { copias_por_dia: 'ya habían salido todas las copias del día',
    copias_por_correo_dia: 'el correo de esta hoja ya había recibido todas las copias del día',
    copias_por_ip_dia: 'desde la conexión de quien la dejó ya habían salido todas las copias del día' };
  function porque(e) { return (e.motivo === 'tope' && TOPE[e.tope]) || MOTIVO[e.motivo] || 'hubo un problema'; }
  // Lo que se pregunta antes de mandar otra vez una copia que pudo pedir un robot: saldría con su
  // texto hacia el correo que él eligió, justo lo que el sello, los topes y el campo trampa impiden.
  var DUDA = {
    tope: function (h) {
      return 'La copia de la hoja ' + h.numero + ' no salió por un tope de copias: puede ser de un robot. '
        + 'Envíela solo si lo que cuenta la hoja es de una persona. Saldrá hacia ' + h.correo + '. ¿Enviarla?';
    },
    sin_sello: function (h) {
      return 'La hoja ' + h.numero + ' llegó sin el sello del sitio: puede ser de un robot. '
        + 'Envíe la copia solo si a equipo@coddvisor.com llegó el aviso «Sin sello:» de esta hoja. Saldrá hacia ' + h.correo + '. ¿Enviarla?';
    },
    sospecha: function (h) {
      return 'La hoja ' + h.numero + ' tiene lleno un campo que las personas no ven: casi seguro la llenó un robot. '
        + 'Envíela solo si lo que cuenta la hoja es de una persona. Saldrá hacia ' + h.correo + '. ¿Enviarla?';
    },
  };
  function envioTexto(e) {
    var que = e.que === 'copia' ? 'Copia de la hoja' : 'Respuesta';
    if (e.resultado === 'enviado') return { mal: false, texto: '✓ ' + que + ': salió por correo.' };
    if (e.resultado === 'en_camino') return { mal: false, texto: '… ' + que + ': saliendo por correo.' };
    if (e.resultado === 'sin_confirmar') return { mal: false, texto: '? ' + que + ': salió, pero no pudimos confirmar que llegó.' };
    if (e.resultado === 'fallo') return { mal: true, texto: '✕ ' + que + ': el correo falló' + (e.detalle ? ' (' + e.detalle + ')' : '') + '.' };
    return { mal: true, texto: '✕ ' + que + ': no salió, porque ' + porque(e) + '.' };
  }

  function llamar(funcion, args) { return window.CoddvisorSesion.llamar(funcion, args); }

  function itemHoja(h, pendiente) {
    var li = el('li', 'pedido');
    var cab = el('div', 'pedido-cab');
    cab.appendChild(el('h3', null, 'N.° ' + h.numero + ', ' + (h.tipo === 'queja' ? 'queja' : 'reclamo') + ' de ' + h.nombre));
    cab.appendChild(el('time', 'pedido-fecha', h.fecha_hora));
    li.appendChild(cab);

    var acc = el('div', 'pedido-acc');
    var p = plazo(h);
    var respondida = h.respuestas.length > 0;
    var DESCARTE = { robot: 'la llenó un robot', prueba: 'fue una prueba del equipo' };
    var chip = el('p', 'chip-estado ' + (respondida || h.descarte ? 'hecho' : p.clase), respondida
      ? '✓ Respondida' + (h.respuestas[0].a_tiempo ? ' a tiempo' : ' fuera de plazo') + ' (vencía el ' + h.responder_hasta_texto + ')'
      : h.descarte ? '– No es un reclamo: ' + (DESCARTE[h.descarte.motivo] || h.descarte.motivo) + ' (' + h.descarte.descartada_por + ')'
      : p.texto);
    acc.appendChild(chip);
    if (h.tipo === 'queja') acc.appendChild(el('p', 'nota', 'Si lo que cuenta es un reclamo, atiéndalo como reclamo (art. 6).'));
    li.appendChild(acc);

    var datos = el('dl', 'pedido-datos');
    [['Documento', h.documento_texto + ' ' + h.documento_numero], ['Correo', h.correo], ['Teléfono', h.telefono || 'No lo dejó'],
     ['Domicilio', h.domicilio], h.es_menor_de_edad ? ['Es menor de edad. Padre, madre o representante', h.apoderado_nombre] : null,
     [h.bien_tipo === 'producto' ? 'Producto' : 'Servicio', h.bien_descripcion], ['Monto reclamado', h.monto_texto || 'No lo indicó'],
     h.pide_carta ? ['Respuesta', 'Pidió también carta a su domicilio: imprímala, envíela y guarde el cargo.'] : null]
      .filter(Boolean).forEach(function (x) {
        var d = el('div');
        d.appendChild(el('dt', null, x[0]));
        d.appendChild(el('dd', null, x[1]));
        datos.appendChild(d);
      });
    li.appendChild(datos);
    [['Lo que pasó', h.detalle], ['Lo que pide', h.pedido]].forEach(function (x) {
      var t = el('p', 'recl-texto');
      t.appendChild(el('span', 'recl-texto-t', x[0]));
      t.appendChild(document.createTextNode(x[1]));
      li.appendChild(t);
    });

    var aviso = el('p', 'pedido-aviso');
    aviso.setAttribute('role', 'status');
    function enviar(funcion, args, exito) {
      aviso.textContent = '';
      $$('button, textarea, select', li).forEach(function (x) { x.disabled = true; });
      llamar(funcion, args).then(function (r) {
        if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
        $$('button, textarea, select', li).forEach(function (x) { x.disabled = false; });
        if (r.estado !== 200) {
          aviso.textContent = r.estado === 0 ? 'No hay conexión. No se guardó.' : ((r.cuerpo && r.cuerpo.message) || 'No pudimos guardar. Intente otra vez.');
          return;
        }
        estadoCaja().textContent = exito(r.cuerpo);
        cargar(true);
      });
    }

    // Los correos: la copia y cada respuesta, con «Enviar otra vez» en el último que no salió bien.
    var ultimos = {};
    h.envios.forEach(function (e) { ultimos[e.que + (e.respuesta_id || '')] = e; });
    h.respuestas.forEach(function (r) {
      var caja = el('div', 'recl-respuesta');
      caja.appendChild(el('p', 'recl-texto-t', 'Respuesta del ' + cuando(r.respondida_en) + ', de ' + r.respondida_por));
      caja.appendChild(el('p', 'recl-texto', r.texto));
      li.appendChild(caja);
    });
    Object.keys(ultimos).forEach(function (k) {
      var e = ultimos[k];
      var t = envioTexto(e);
      var linea = el('p', 'recl-envio' + (t.mal ? ' mal' : ''), t.texto);
      if (e.resultado === 'fallo' || e.resultado === 'no_salio' || e.resultado === 'sin_confirmar') {
        var otra = el('button', 'boton-2 boton-chico', 'Enviar otra vez');
        otra.type = 'button';
        otra.addEventListener('click', function () {
          var duda = DUDA[e.motivo];
          if (duda && !window.confirm(duda(h))) return;
          enviar('sitio_reenviar_reclamacion', { p_envio_id: e.id }, function (c) {
            return c.resultado === 'no_salio' ? 'No salió: ' + (MOTIVO[c.motivo] || 'hubo un problema') + '.' : 'Enviado otra vez a ' + h.correo + '.';
          });
        });
        linea.appendChild(otra);
      }
      li.appendChild(linea);
    });

    // Responder: la primera respuesta o, si hace falta, otra comunicación.
    var borrador = borradores[h.id] || { texto: '', id: nuevoId() };
    var resp = el('textarea', 'pr-respuesta');
    resp.value = borrador.texto;
    resp.addEventListener('input', function () {
      borrador.texto = resp.value;
      borradores[h.id] = borrador;
      guardarBorradores();
    });
    resp.rows = pendiente ? 6 : 3;
    resp.maxLength = 5000;
    resp.placeholder = pendiente
      ? 'Su respuesta a ' + h.nombre + '. Trate de usted, diga qué hicimos o qué haremos, y con qué fecha.'
      : 'Si hace falta decirle algo más, escríbalo aquí. Se envía como otra respuesta.';
    resp.setAttribute('aria-label', 'Respuesta a la hoja ' + h.numero);
    li.appendChild(resp);
    var acc2 = el('div', 'pedido-acc');
    var boton = el('button', pendiente ? 'boton' : 'boton-2', pendiente ? 'Enviar la respuesta'
      : respondida ? 'Enviar otra respuesta' : 'Responder de todas formas');
    boton.type = 'button';
    var ultima = respondida ? h.respuestas[h.respuestas.length - 1].id : null;
    boton.addEventListener('click', function () {
      if (resp.value.trim().length < 10) { aviso.textContent = 'Escriba la respuesta: al menos 10 letras.'; resp.focus(); return; }
      borradores[h.id] = borrador;
      guardarBorradores();
      enviar('sitio_responder_reclamacion', { p_id: h.id, p_respuesta_id: borrador.id, p_texto: resp.value, p_ultima: ultima }, function (c) {
        borradores[h.id] = undefined;
        guardarBorradores();
        return c.resultado === 'no_salio'
          ? 'Respuesta guardada, pero no salió por correo: ' + (MOTIVO[c.motivo] || 'hubo un problema') + '. Envíela desde ' + h.proveedor_correo + '.'
          : 'Respuesta guardada y enviada a ' + h.correo + '.';
      });
    });
    acc2.appendChild(boton);
    // Una hoja sin respuesta que no es un reclamo: la llenó un robot o fue una prueba del equipo.
    if (pendiente && !h.descarte) {
      var descartar = el('select', 'pr-motivo');
      descartar.setAttribute('aria-label', 'Marcar la hoja ' + h.numero + ' como que no es un reclamo');
      [['', 'No es un reclamo…'], ['robot', 'La llenó un robot'], ['prueba', 'Fue una prueba del equipo']].forEach(function (m) {
        var o = el('option', null, m[1]); o.value = m[0]; descartar.appendChild(o);
      });
      descartar.addEventListener('change', function () {
        if (!descartar.value) return;
        if (!window.confirm('La hoja ' + h.numero + ' sale de «Por responder» y no vuelve. Si la dejó una persona, respóndala en vez de esto. ¿Seguir?')) {
          descartar.value = '';
          return;
        }
        enviar('sitio_descartar_reclamacion', { p_id: h.id, p_motivo: descartar.value }, function () { return 'La hoja ' + h.numero + ' quedó en «Descartadas».'; });
      });
      acc2.appendChild(descartar);
    }
    li.appendChild(acc2);
    li.appendChild(aviso);
    return li;
  }

  function dibujar(d) {
    $('[data-recl-sin-correo]').hidden = d.correo_listo;
    // sello_listo falta si la base todavía no tiene la migración del sello: entonces no se avisa.
    var sello = $('[data-recl-sin-sello]');
    var pendientes = d.sin_sello_pendientes || 0;
    // Cuántos días miran estos avisos lo dice la base; una base sin la migración del aviso de tope no lo dice.
    var recientes = d.dias_de_los_avisos ? ' de los últimos ' + d.dias_de_los_avisos + ' días' : ' recientes';
    function hojas(n) { return n === 1 ? 'Hay 1 hoja' + recientes : 'Hay ' + n + ' hojas' + recientes; }
    var queHacer = ' Envíe otra vez la copia solo de las hojas de las que llegó a equipo@coddvisor.com el aviso «Sin sello:»; las demás pudo dejarlas un robot: márquelas «No es un reclamo».';
    if (sello) {
      sello.textContent = d.sello_listo === false
        ? 'Las copias del libro no salen: falta el sello del sitio en la bóveda de Supabase (sitio_sello). Las hojas se guardan igual. Avise a quien administra; los pasos están en web/LEEME.md, «Libro de reclamaciones».' + queHacer
        : pendientes > 0
          ? hojas(pendientes) + ' que llegaron sin el sello del sitio: se guardaron, pero su copia no salió. Si alguna es de una persona, avise a quien administra: el sello de Cloudflare y el de la bóveda no coinciden.' + queHacer
          : '';
      sello.hidden = !sello.textContent;
    }
    // Las hojas cuya copia retuvo un tope: el correo al equipo avisa solo la primera de cada tope y día.
    // tope_pendientes falta si la base todavía no tiene esa migración: entonces no se avisa.
    var tope = $('[data-recl-tope]');
    var retenidas = d.tope_pendientes || 0;
    if (tope) {
      tope.textContent = retenidas > 0
        ? hojas(retenidas) + ' cuya copia no salió por un tope de copias. Cada hoja dice cuál fue.'
          + ' A equipo@coddvisor.com llega un solo aviso por día de cada tope.'
          + ' Si una hoja es de una persona, use «Enviar otra vez» en ella. Si la dejó un robot, márquela «No es un reclamo».'
        : '';
      tope.hidden = !tope.textContent;
    }
    var fer = $('[data-recl-feriados]');
    fer.hidden = !d.faltan_feriados.length;
    fer.textContent = d.faltan_feriados.length
      ? 'Faltan los feriados de ' + d.faltan_feriados.join(' y ') + ' en sitio.feriados: hasta cargarlos, los plazos de ese año salen más cortos de lo que manda la ley.'
      : '';
    var total = d.por_responder_total;
    $('[data-recl-total]').textContent = total ? '(' + total + ')' : '';
    $('[data-recl-cuenta]').textContent = total ? '(' + total + ')' : '';
    [['[data-recl-pendientes]', d.por_responder, true, 'No hay hojas por responder.'],
     ['[data-recl-respondidas]', d.respondidas, false, 'Todavía no se respondió ninguna hoja.'],
     ['[data-recl-descartadas]', d.descartadas, false, 'No hay hojas descartadas.']].forEach(function (x) {
      var lista = $(x[0]);
      // La actualización automática no borra lo que alguien está escribiendo.
      if (lista.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') return;
      lista.textContent = '';
      if (!x[1].length) lista.appendChild(el('li', 'vacio', x[3]));
      x[1].forEach(function (h) { lista.appendChild(itemHoja(h, x[2])); });
    });
  }

  function cargar(silencioso) {
    if (!window.CoddvisorSesion) return Promise.resolve();
    if (!silencioso) estadoCaja().textContent = 'Cargando las hojas…';
    return llamar('sitio_reclamaciones_equipo', {}).then(function (r) {
      if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
      if (r.estado !== 200) { if (!silencioso) estadoCaja().textContent = 'No pudimos leer el libro. Recargue la página.'; return; }
      if (!silencioso) estadoCaja().textContent = '';
      dibujar(r.cuerpo);
    });
  }

  window.CoddvisorReclamaciones = { cargar: cargar };
})();
