/* Panel del equipo (src/pages/equipo/index.astro). Sin librerías.
   Pide las cifras a la función sitio_panel de la base (Supabase), con la sesión de
   public/equipo/sesion.js, y las dibuja. Todo texto que viene de la base se pone con
   textContent, nunca como HTML: un nombre escrito en el formulario no puede volverse código. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var titulos = {};
  try { titulos = JSON.parse($('#titulos').textContent); } catch (e) {}

  var numero = new Intl.NumberFormat('es-PE');
  var paises = null;
  try { paises = new Intl.DisplayNames(['es'], { type: 'region' }); } catch (e) {}
  // Cuentas sin página (public/equipo/cifras.js): azar, votos, tiempos y proporciones en palabras.
  var C = window.CoddvisorCifras;

  var estado = { escala: 'dia', periodo: null, filtroPaginas: 'todas', filtroPedidos: 'periodo', datos: null, permisos: [], pestana: null, yo: null };
  var NOMBRE_ANTERIOR = { dia: 'el día anterior', semana: 'la semana anterior', mes: 'el mes anterior' };
  var PARECIDO = { dia: 'Parecido al día anterior', semana: 'Parecido a la semana anterior', mes: 'Parecido al mes anterior' };
  // Cuando faltan los ajustes (una base sin la migración de la fase 1), estos son los de fábrica.
  var AJUSTES = { margen_azar: 2, minimo_para_porcentaje: 100, minutos_meta_respuesta: 60 };
  function ajustes(d) { return d.ajustes || AJUSTES; }
  var DISPOSITIVOS = { celular: 'Celular', tableta: 'Tableta', computadora: 'Computadora' };

  function el(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function decir(t) { var s = $('[data-estado]'); s.textContent = t; s.hidden = !t; }

  // ---------- Fechas ----------
  function fecha(dia) { return new Date(dia + 'T12:00:00Z'); }
  function fmt(dia, op) { return new Intl.DateTimeFormat('es-PE', Object.assign({ timeZone: 'UTC' }, op)).format(fecha(dia)); }
  function nombrePeriodo(p, largo) {
    if (estado.escala === 'mes') return fmt(p.periodo, { month: 'long', year: 'numeric' });
    if (estado.escala === 'semana') {
      return (largo ? 'Semana del ' : '') + fmt(p.desde, { day: 'numeric', month: 'short' }) + ' al ' + fmt(p.hasta, { day: 'numeric', month: 'short' });
    }
    return fmt(p.periodo, largo ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' });
  }
  function etiquetaCorta(p) {
    if (estado.escala === 'mes') return fmt(p.periodo, { month: 'short' });
    return fmt(p.periodo, { day: 'numeric', month: 'short' });
  }

  function titulo(ruta) { return (titulos[ruta] && titulos[ruta].titulo) || ruta; }
  function tipo(ruta) { return (titulos[ruta] && titulos[ruta].tipo) || (ruta.indexOf('/blog/') === 0 ? 'articulo' : 'pagina'); }

  // ---------- Pedir datos ----------
  // `estado.periodo` es el que eligió la persona tocando una columna; vacío = el periodo en curso,
  // así la actualización automática sigue mostrando «hoy» aunque cambie el día.
  // `silencioso`: actualización automática; no borra lo que se ve mientras llega lo nuevo.
  var ultimaCarga = 0;
  function cargar(silencioso) {
    if (!silencioso) decir('Cargando las cifras…');
    var pedido = { p_escala: estado.escala, p_periodo: estado.periodo };
    // Lo de la fase 2 va aparte: si no llega, sus tarjetas no se muestran y el resto sigue igual.
    var senales = window.CoddvisorSesion.llamar('sitio_senales', pedido)
      .then(function (r) { return r.estado === 200 ? r.cuerpo : null; }, function () { return null; });
    return window.CoddvisorSesion.llamar('sitio_panel', pedido)
      .then(function (r) {
        // 401: la sesión terminó. 403: falta el código del correo, o ya no tiene acceso.
        if (r.estado === 401 || r.estado === 403) { location.replace('/equipo/entrar/'); return; }
        if (r.estado !== 200) {
          if (!silencioso || !estado.datos) decir(mensajeError(r));
          return;
        }
        estado.datos = r.cuerpo;
        if ($('[data-serie-caja]').open) cargarSerie();
        return senales.then(function (sen) {
          estado.senales = sen;
          ultimaCarga = Date.now();
          decir('');
          dibujar();
          contarMinutos();
        });
      });
  }

  function mensajeError(r) {
    if (r.estado === 0) return 'No hay conexión. Revise su internet y recargue la página.';
    return 'No pudimos leer las cifras. Recargue la página en un momento.';
  }

  // ---------- Actualización automática ----------
  // Cada 5 minutos, solo con la pestaña a la vista. Al volver a la pestaña, si pasó más de un minuto.
  // Cada actualización es una sola consulta sobre tablas ya sumadas por día: no carga la base.
  var CADA = 5 * 60000;
  function contarMinutos() {
    var el = $('[data-actualizado]');
    if (!ultimaCarga) { el.textContent = ''; return; }
    var min = Math.floor((Date.now() - ultimaCarga) / 60000);
    el.textContent = min < 1 ? 'Actualizado hace un momento.' : 'Actualizado hace ' + min + (min === 1 ? ' minuto.' : ' minutos.');
  }
  setInterval(function () {
    contarMinutos();
    if (document.visibilityState === 'visible' && ultimaCarga && Date.now() - ultimaCarga >= CADA) {
      cargar(true);
      if (estado.pestana === 'equipo' && !editandoNombre) cargarEquipo();
      if (estado.pestana === 'preguntas') cargarPreguntas(true);
      if (puede('atender_reclamos') && window.CoddvisorReclamaciones) window.CoddvisorReclamaciones.cargar(true);
    }
  }, 30000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && ultimaCarga && Date.now() - ultimaCarga >= 60000) cargar(true);
  });

  // ---------- Dibujar ----------
  function dibujar() {
    var d = estado.datos;
    $('[data-contenido]').hidden = !(estado.pestana === null || estado.pestana === 'analisis' || estado.pestana === 'pedidos');
    $('[data-quien]').textContent = estado.yo ? estado.yo.nombre + ' (' + estado.yo.rol_nombre + ')' : '';
    var actual = d.serie.filter(function (p) { return p.periodo === d.periodo; })[0] || { periodo: d.periodo, desde: d.desde, hasta: d.hasta };
    $('[data-periodo-texto]').textContent = 'Mostrando: ' + nombrePeriodo(actual, true) + (d.periodo === d.serie[d.serie.length - 1].periodo ? ' (en curso)' : '');
    paraHoy(d);
    tiles(d);
    grafico(d);
    notas(d);
    tablaSerie(d);
    embudo(d);
    respuestaDetalle(d);
    ayudaron(d);
    barras($('[data-origenes]'), d.origenes.map(function (o) {
      var nombre = o.clave === 'directo' ? 'Directo, WhatsApp o una app' : o.clave === 'otros' ? 'Otros sitios' : o.grupo;
      var detalle = o.clave === 'directo' ? 'Sin dato de origen: escribieron la dirección, o abrieron un enlace desde una app.'
        : o.dominios.slice(0, 3).map(function (x) { return x.dominio; }).join(', ');
      return { nombre: nombre, valor: o.entradas, detalle: detalle };
    }), 'Todavía nadie entró en este periodo.');
    $('[data-campanas-caja]').hidden = !d.campanas.length;
    barras($('[data-campanas]'), d.campanas.map(function (c) { return { nombre: c.campana, valor: c.entradas }; }), '');
    barras($('[data-dispositivos]'), d.dispositivos.map(function (x) {
      return { nombre: DISPOSITIVOS[x.dispositivo] || x.dispositivo, valor: x.paginas, detalle: numero.format(x.entradas) + ' entradas' };
    }), 'Todavía no hay páginas vistas en este periodo.', 'páginas vistas');
    barras($('[data-lugares]'), d.lugares.map(function (x) {
      var pais = x.pais ? ((paises && paises.of(x.pais)) || x.pais) : '';
      return { nombre: [x.region, pais].filter(Boolean).join(', ') || 'Sin dato', valor: x.entradas };
    }), 'Todavía nadie entró en este periodo.', 'entradas');
    tablaPaginas(d);
    horasDelDia(estado.senales);
    diasYHoras(estado.senales);
    guias(estado.senales);
    salud(estado.senales);
    pedidos(d);
  }

  // Tarjetas honestas: el conteo primero, y «más» o «menos» solo si el cambio supera el azar
  // (ajuste margen_azar). Nunca un porcentaje de cambio sobre números chicos.
  // La meta de pedidos del mes en curso (ajuste meta_pedidos_mes), con la franja de marca.
  function tileMes(d) {
    var mes = d.mes, val = $('[data-tile="mes"]'), delta = $('[data-delta="mes"]');
    if (!mes) { val.textContent = ''; delta.textContent = ''; return; }
    val.textContent = numero.format(mes.pedidos);
    if (mes.meta) val.appendChild(el('small', null, ' de ' + numero.format(mes.meta)));
    var avance = mes.meta ? Math.min(1, mes.pedidos / mes.meta) : 0;
    $('[data-meta-resto]').style.width = ((1 - avance) * 100) + '%';
    var faltan = Math.max(0, mes.meta - mes.pedidos), nombreMes = fmt(mes.desde, { month: 'long' }).toLocaleLowerCase('es-PE');
    delta.className = 'tile-delta' + (faltan ? '' : ' sube');
    delta.textContent = faltan ? 'Faltan ' + numero.format(faltan) + ' para la meta de ' + nombreMes + '.' : '✓ Meta de ' + nombreMes + ' cumplida.';
  }

  function tiles(d) {
    tileMes(d);
    var t = d.totales, a = d.anterior, aj = ajustes(d);
    ['entradas', 'paginas', 'pedidos'].forEach(function (k) {
      var val = $('[data-tile="' + k + '"]');
      val.textContent = numero.format(t[k]);
      if (k === 'pedidos' && t.entradas) val.appendChild(el('small', null, ' de ' + numero.format(t.entradas)));
      var delta = $('[data-delta="' + k + '"]');
      var c = C.cambio(t[k], a[k], aj.margen_azar);
      delta.className = 'tile-delta' + (c === 'igual' ? '' : ' ' + c);
      var antes = ' (' + numero.format(a[k]) + ')';
      delta.textContent = c === 'sube' ? '▲ Más que ' + NOMBRE_ANTERIOR[estado.escala] + antes
        : c === 'baja' ? '▼ Menos que ' + NOMBRE_ANTERIOR[estado.escala] + antes
        : PARECIDO[estado.escala] + antes;
    });
    var r = d.respuesta, val = $('[data-tile="respuesta"]'), delta = $('[data-delta="respuesta"]');
    val.className = 'tile-val';
    delta.className = 'tile-delta';
    if (!r || !r.pedidos) {
      val.textContent = 'Sin pedidos';
      val.classList.add('tile-val--texto');
      delta.textContent = 'Nadie dejó sus datos en este periodo.';
    } else if (!r.respondidos) {
      val.textContent = 'Sin respuesta';
      val.classList.add('tile-val--texto');
      delta.textContent = '! ' + (r.sin_responder === 1 ? 'Un pedido espera' : numero.format(r.sin_responder) + ' pedidos esperan') + ' respuesta.';
      delta.classList.add('baja');
    } else {
      var dentro = r.mediana_min <= r.meta_min;
      val.textContent = C.duracion(r.mediana_min);
      delta.textContent = (dentro ? '✓ ' : '! ') + 'Mediana. ' + numero.format(r.en_meta) + ' de ' + numero.format(r.pedidos) + ' dentro de ' + C.plazo(r.meta_min) + '.';
      delta.classList.add(dentro ? 'sube' : 'baja');
    }
  }

  // Columnas: una por periodo. El periodo elegido va en ámbar (--grafico-hoy) y lleva su número
  // encima; los demás, en el color de gráficos. Cada columna es un botón: se elige con un toque o
  // con el teclado, y muestra sus cifras al pasar el mouse o al enfocarla.
  function grafico(d) {
    var caja = $('[data-grafico]');
    caja.textContent = '';
    var max = Math.max.apply(null, d.serie.map(function (p) { return p.entradas; }).concat([1]));
    var paso = escalaLimpia(max);
    var tope = Math.ceil(max / paso) * paso;
    $('[data-grafico-nota]').textContent = ({
      dia: 'Últimos 30 días. Toque una columna para ver ese día en detalle.',
      semana: 'Últimas 12 semanas, de lunes a domingo. Toque una columna para ver esa semana en detalle.',
      mes: 'Últimos 12 meses. Toque una columna para ver ese mes en detalle.',
    })[estado.escala];

    var ejeY = el('div', 'eje-y');
    var area = el('div', 'area');
    for (var v = tope; v >= 0; v -= paso) {
      var linea = el('div', 'guia');
      linea.style.bottom = (v / tope * 100) + '%';
      area.appendChild(linea);
      var et = el('span', 'eje-y-et', numero.format(v));
      et.style.bottom = (v / tope * 100) + '%';
      ejeY.appendChild(et);
    }
    var columnas = el('div', 'columnas');
    // Notas del equipo: un número sobre la columna de su día (o de su semana o mes), el mismo de la lista.
    var notasDe = {};
    (d.notas || []).forEach(function (n, k) {
      d.serie.forEach(function (p) { if (n.dia >= p.desde && n.dia <= p.hasta) (notasDe[p.periodo] = notasDe[p.periodo] || []).push({ n: n, num: k + 1 }); });
    });
    caja.classList.toggle('con-notas', (d.notas || []).length > 0);
    // Cuántas fechas caben debajo sin montarse (unos 64 px cada una). La última siempre se ve.
    var caben = Math.max(2, Math.floor((caja.clientWidth - 48) / 64));
    var saltar = Math.ceil(d.serie.length / caben);
    d.serie.forEach(function (p, i) {
      var b = el('button', 'col-b');
      b.type = 'button';
      b.setAttribute('aria-pressed', p.periodo === d.periodo ? 'true' : 'false');
      var suyas = notasDe[p.periodo] || [];
      b.setAttribute('aria-label', nombrePeriodo(p, true) + ': ' + numero.format(p.entradas) + ' entradas, ' + numero.format(p.pedidos) + ' dejaron sus datos'
        + suyas.map(function (x) { return '. Nota: ' + x.n.texto; }).join(''));
      if (suyas.length) b.appendChild(el('span', 'nota-marca', suyas.map(function (x) { return x.num; }).join(',')));
      var barra = el('span', 'barra');
      var alto = p.entradas / tope * 100;
      barra.style.height = alto + '%';
      // El degradado mide todo el alto del gráfico: el color acompaña a la altura.
      if (alto > 0) barra.style.backgroundSize = '100% ' + (10000 / alto) + '%';
      if (p.periodo === d.periodo) {
        var valor = el('span', 'barra-val', numero.format(p.entradas));
        barra.appendChild(valor);
      }
      b.appendChild(barra);
      var et = el('span', 'col-et', (d.serie.length - 1 - i) % saltar === 0 ? etiquetaCorta(p) : '');
      b.appendChild(et);
      b.addEventListener('click', function () { estado.periodo = p.periodo; cargar(); });
      var mostrar = function () { globo(b, p, suyas); };
      b.addEventListener('pointerenter', mostrar);
      b.addEventListener('focus', mostrar);
      b.addEventListener('pointerleave', ocultarGlobo);
      b.addEventListener('blur', ocultarGlobo);
      columnas.appendChild(b);
    });
    area.appendChild(columnas);
    caja.appendChild(ejeY);
    caja.appendChild(area);
  }

  // Un número redondo para las líneas guía (1, 2, 5, 10, 20, 50...), con unas 4 líneas.
  function escalaLimpia(max) {
    var bruto = max / 4;
    var pot = Math.pow(10, Math.floor(Math.log10(Math.max(bruto, 1))));
    var n = bruto / pot;
    return Math.max(1, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pot);
  }

  function globo(ancla, p, suyas) {
    var g = $('[data-globo]');
    g.textContent = '';
    g.appendChild(el('p', 'globo-t', nombrePeriodo(p, true)));
    [['entradas', 'Entradas'], ['paginas', 'Páginas vistas'], ['pedidos', 'Dejaron sus datos']].forEach(function (f) {
      var fila = el('p', 'globo-f');
      fila.appendChild(el('b', null, numero.format(p[f[0]])));
      fila.appendChild(document.createTextNode(' ' + f[1]));
      g.appendChild(fila);
    });
    (suyas || []).forEach(function (x) { g.appendChild(el('p', 'globo-nota', x.num + '. ' + x.n.texto)); });
    g.hidden = false;
    var r = ancla.getBoundingClientRect();
    var ancho = g.offsetWidth;
    var x = Math.min(Math.max(8, r.left + r.width / 2 - ancho / 2), window.innerWidth - ancho - 8);
    g.style.left = (x + window.scrollX) + 'px';
    g.style.top = (r.top + window.scrollY - g.offsetHeight - 8) + 'px';
  }
  function ocultarGlobo() { $('[data-globo]').hidden = true; }

  // La tabla del gráfico («Ver como tabla»). Como las listas de Equipo, la base entrega una página a
  // la vez (sitio_serie; cuántas filas, el ajuste tabla_por_pagina) y se pide solo con la tabla
  // abierta. Sin filtro, va del primer periodo del gráfico a hoy; con filtro, las fechas elegidas.
  var serie = { filtro: null, pagina: 1, tocado: false };
  function tablaSerie(d) {
    var f = $('[data-serie-filtro]');
    f.desde.max = f.hasta.max = d.hoy;
    // Sin filtro, las fechas muestran el rango del gráfico, listas para cambiarlas.
    if (!serie.filtro && !serie.tocado && d.serie.length) { f.desde.value = d.serie[0].periodo; f.hasta.value = d.hoy; }
    $('[data-serie-quitar]').hidden = !serie.filtro;
  }
  function cargarSerie() {
    var d = estado.datos;
    if (!d) return;
    var rango = serie.filtro || { desde: d.serie[0].periodo, hasta: d.hoy };
    var aviso = $('[data-serie-estado]');
    return window.CoddvisorSesion.llamar('sitio_serie', { p_escala: estado.escala, p_desde: rango.desde, p_hasta: rango.hasta, p_pagina: serie.pagina })
      .then(function (r) {
        if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
        if (r.estado !== 200) { aviso.textContent = mensajeError(r); return; }
        aviso.textContent = '';
        serie.pagina = r.cuerpo.paginas.pagina;
        pintarSerie(r.cuerpo);
      });
  }
  function pintarSerie(t) {
    var cuerpo = $('[data-tabla-serie] tbody');
    cuerpo.textContent = '';
    // Si el rango cruza de un año a otro, cada fila lleva su año.
    var conAnio = t.desde.slice(0, 4) !== t.hasta.slice(0, 4) && estado.escala !== 'mes';
    t.filas.forEach(function (p) {
      var tr = el('tr');
      tr.appendChild(el('th', null, nombrePeriodo(p, true) + (conAnio ? ' de ' + p.periodo.slice(0, 4) : ''))).setAttribute('scope', 'row');
      [p.entradas, p.paginas, p.pedidos, p.atendidos].forEach(function (v) { tr.appendChild(el('td', null, numero.format(v))); });
      cuerpo.appendChild(tr);
    });
    if (!t.filas.length) {
      var tr0 = el('tr');
      var td0 = el('td', 'vacio', 'No hay fechas en ese rango.');
      td0.colSpan = 5;
      tr0.appendChild(td0);
      cuerpo.appendChild(tr0);
    }
    paginador('serie', t.paginas, 'la tabla del gráfico', function (destino) { serie.pagina = destino; cargarSerie(); });
  }
  $('[data-serie-caja]').addEventListener('toggle', function (ev) { if (ev.target.open) cargarSerie(); });
  $('[data-serie-filtro]').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = ev.target;
    if (!f.desde.value || !f.hasta.value) { $('[data-serie-estado]').textContent = 'Elija las dos fechas.'; return; }
    var desde = f.desde.value, hasta = f.hasta.value;
    if (desde > hasta) { var x = desde; desde = hasta; hasta = x; f.desde.value = desde; f.hasta.value = hasta; }
    serie.filtro = { desde: desde, hasta: hasta };
    serie.pagina = 1;
    $('[data-serie-quitar]').hidden = false;
    cargarSerie();
  });
  // Lo que la persona escribe en las fechas no se pisa con la actualización automática.
  $$('[data-serie-filtro] input').forEach(function (i) { i.addEventListener('input', function () { serie.tocado = true; }); });
  $('[data-serie-quitar]').addEventListener('click', function () {
    serie.tocado = false;
    serie.filtro = null;
    serie.pagina = 1;
    $('[data-serie-estado]').textContent = '';
    if (estado.datos) tablaSerie(estado.datos);
    cargarSerie();
  });

  // Del que entra al que se vuelve cliente. Cada paso dice cuántos siguieron: «2 de 74» mientras
  // la base sea chica, un porcentaje solo desde el ajuste minimo_para_porcentaje.
  function embudo(d) {
    var caja = $('[data-embudo]');
    caja.textContent = '';
    var t = d.totales, minimo = ajustes(d).minimo_para_porcentaje;
    var pasos = [
      { nombre: 'Entraron al sitio', valor: t.entradas },
      { nombre: 'Dejaron sus datos', valor: t.pedidos, corto: 'que entraron', largo: 'de los que entraron' },
      { nombre: 'Ya les escribimos', valor: t.atendidos, corto: 'que dejaron sus datos', largo: 'de los que dejaron sus datos' },
      { nombre: 'Se volvieron clientes', valor: t.clientes || 0, corto: 'a quienes les escribimos', largo: 'de aquellos a quienes les escribimos' },
    ];
    var base = Math.max(t.entradas, t.pedidos, 1);
    pasos.forEach(function (p, i) {
      var fila = el('div', 'emb-fila');
      var cab = el('p', 'emb-cab');
      cab.appendChild(el('span', null, p.nombre));
      cab.appendChild(el('b', null, numero.format(p.valor)));
      var antes = i ? pasos[i - 1].valor : 0;
      if (i && antes) {
        cab.appendChild(el('span', 'emb-pct', C.deCada(p.valor, antes, minimo) + ' ' + (antes < minimo ? p.corto : p.largo)));
      }
      fila.appendChild(cab);
      var pista = el('div', 'pista');
      var barra = el('div', 'pista-barra');
      var largo = Math.max(p.valor ? 1.5 : 0, p.valor / base * 100);
      barra.style.width = largo + '%';
      if (largo > 0) barra.style.backgroundSize = (10000 / largo) + '% 100%';
      pista.appendChild(barra);
      fila.appendChild(pista);
      caja.appendChild(fila);
    });
  }

  // Qué tan rápido respondemos en el periodo: mediana, cuántos dentro de la meta y por tramos.
  function respuestaDetalle(d) {
    var r = d.respuesta, caja = $('[data-respuesta]'), tramos = $('[data-tramos]');
    caja.textContent = '';
    tramos.textContent = '';
    if (!r || !r.pedidos) { caja.appendChild(el('p', 'vacio', 'Nadie dejó sus datos en este periodo.')); return; }
    [[r.respondidos ? C.duracion(r.mediana_min) : 'Sin respuesta', 'Mediana hasta escribirle'],
     [numero.format(r.en_meta) + ' de ' + numero.format(r.pedidos), 'Dentro de ' + C.plazo(r.meta_min)],
     [r.respondidos ? C.duracion(r.mas_larga_min) : 'Sin respuesta', 'La espera más larga']].forEach(function (x) {
      var c = el('p', 'cifra');
      c.appendChild(el('b', null, x[0]));
      c.appendChild(el('span', null, x[1]));
      caja.appendChild(c);
    });
    var filas = (r.tramos || []).map(function (t, i) {
      var desde = i ? r.tramos[i - 1].hasta_min : null;
      var nombre = t.hasta_min == null ? 'Más de ' + C.plazo(desde)
        : desde == null ? 'Hasta ' + C.plazo(t.hasta_min) : 'De ' + C.plazo(desde) + ' a ' + C.plazo(t.hasta_min);
      return { nombre: nombre, valor: t.pedidos };
    });
    if (r.sin_responder) filas.push({ nombre: 'Todavía sin respuesta', valor: r.sin_responder });
    barras(tramos, filas, '');
  }

  // Páginas que leyeron, antes de escribir, quienes dejaron sus datos en el periodo.
  function ayudaron(d) {
    var total = d.totales.pedidos;
    var filas = d.paginas.filter(function (p) { return p.pedidos > 0; })
      .sort(function (a, b) { return b.pedidos - a.pedidos || b.paginas - a.paginas; })
      .slice(0, 8)
      .map(function (p) { return { nombre: titulo(p.ruta), valor: p.pedidos }; });
    barras($('[data-ayudaron]'), filas, 'Nadie dejó sus datos en este periodo.', total ? 'de ' + numero.format(total) : '');
  }

  // «Para hoy», en una franja angosta arriba, como el aviso del sitio: lo que espera respuesta, con
  // los estados del sitio (Al día, Al filo, Hay que actuar). Los plazos que los separan son ajustes
  // (minutos_meta_respuesta, minutos_meta_preguntas). No tapa las cifras.
  function paraHoy(d) {
    var p = d.pendientes || {}, aj = ajustes(d), caja = $('[data-hoy]');
    var veo = p.pedidos != null || p.preguntas != null;
    caja.hidden = !veo;
    if (!veo) return;
    var ahora = Date.now();
    function espera(t) { return t ? (ahora - new Date(t).getTime()) / 60000 : 0; }
    var tarde = (p.pedidos && espera(p.pedido_mas_antiguo) > aj.minutos_meta_respuesta)
      || (p.preguntas && espera(p.pregunta_mas_antigua) > (aj.minutos_meta_preguntas || 1440));
    var est = !(p.pedidos || p.preguntas) ? 'ok' : tarde ? 'actuar' : 'filo';
    caja.dataset.nivel = est;
    var pedidosTx = p.pedidos ? (p.pedidos === 1 ? 'un pedido espera respuesta (desde ' : numero.format(p.pedidos) + ' pedidos esperan respuesta (el más antiguo, desde ')
      + C.hace(p.pedido_mas_antiguo) + ')' : '';
    var preguntasTx = p.preguntas ? (p.preguntas === 1 ? 'una pregunta por responder (desde ' : numero.format(p.preguntas) + ' preguntas por responder (la más antigua, desde ')
      + C.hace(p.pregunta_mas_antigua) + ')' : '';
    var frase = pedidosTx && preguntasTx ? pedidosTx + ' y ' + preguntasTx
      : pedidosTx || preguntasTx;
    var tx = $('[data-hoy-texto]');
    tx.textContent = '';
    tx.appendChild(el('b', null, { ok: 'Al día.', filo: 'Al filo:', actuar: 'Hay que actuar:' }[est]));
    tx.appendChild(document.createTextNode(' ' + (est === 'ok' ? 'no hay pedidos ni preguntas esperando respuesta.' : frase + '.')));
    var acc = $('[data-hoy-acciones]');
    acc.textContent = '';
    if (p.pedidos) acc.appendChild(boton('Ver pedidos', verPendientes));
    if (p.preguntas) acc.appendChild(boton('Ver preguntas', function () { abrir('preguntas'); }));
    function boton(texto, accion) {
      var b = el('button', null, texto);
      b.type = 'button';
      b.addEventListener('click', accion);
      return b;
    }
  }
  function verPendientes() {
    estado.filtroPedidos = 'pendientes';
    marcarFiltroPedidos();
    abrir('pedidos');
  }
  function marcarFiltroPedidos() {
    $$('[data-filtro-pedidos]').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.filtroPedidos === estado.filtroPedidos ? 'true' : 'false'); });
    if (estado.datos) pedidos(estado.datos);
  }

  // Notas del equipo sobre el gráfico: la lista numerada y el formulario para agregar una.
  function notas(d) {
    var lista = $('[data-notas]');
    lista.textContent = '';
    (d.notas || []).forEach(function (n, k) {
      var li = el('li', 'nota-item');
      li.appendChild(el('span', 'nota-num', String(k + 1)));
      var tx = el('p', 'nota-texto');
      tx.appendChild(el('b', null, fmt(n.dia, { day: 'numeric', month: 'short' }) + ' '));
      tx.appendChild(document.createTextNode(n.texto));
      tx.appendChild(el('small', null, ' Anotó ' + n.creada_por + '.'));
      li.appendChild(tx);
      if (d.puede_anotar) {
        var b = el('button', 'boton-2 boton-chico', 'Archivar');
        b.type = 'button';
        b.setAttribute('aria-label', 'Archivar la nota «' + n.texto + '»');
        b.addEventListener('click', function () {
          b.disabled = true;
          window.CoddvisorSesion.llamar('sitio_nota_archivar', { p_id: n.id })
            .then(respuesta($('[data-nota-estado]'), 'Nota archivada. Sigue guardada, pero ya no se ve en el gráfico.', function () { cargar(true); }));
        });
        li.appendChild(b);
      }
      lista.appendChild(li);
    });
    var form = $('[data-nota-form]');
    form.hidden = !d.puede_anotar;
    var dia = form.querySelector('[name="dia"]');
    dia.max = d.hoy;
    // La fecha sigue a lo que se tocó en el gráfico: ese día, o en una semana o un mes, hoy si cae
    // ahí y si no su primer día. Si la persona la cambia a mano, se respeta hasta que elija otro
    // periodo (la actualización automática no la pisa).
    var elegido = estado.escala + ':' + d.periodo;
    if (estado.notaPeriodo !== elegido || !dia.value) {
      estado.notaPeriodo = elegido;
      dia.value = d.hoy >= d.desde && d.hoy <= d.hasta ? d.hoy : d.desde;
    }
  }

  function barras(caja, filas, vacio, unidad) {
    caja.textContent = '';
    if (!filas.length) { if (vacio) caja.appendChild(el('p', 'vacio', vacio)); return; }
    var max = Math.max.apply(null, filas.map(function (f) { return f.valor; }).concat([1]));
    filas.forEach(function (f) {
      var fila = el('div', 'barra-fila');
      var cab = el('p', 'barra-cab');
      cab.appendChild(el('span', null, f.nombre));
      cab.appendChild(el('b', null, numero.format(f.valor) + (unidad ? ' ' + unidad : '')));
      fila.appendChild(cab);
      var pista = el('div', 'pista');
      var b = el('div', 'pista-barra');
      var largo = Math.max(1.5, f.valor / max * 100);
      b.style.width = largo + '%';
      b.style.backgroundSize = (10000 / largo) + '% 100%';
      pista.appendChild(b);
      fila.appendChild(pista);
      if (f.detalle) fila.appendChild(el('p', 'barra-det', f.detalle));
      caja.appendChild(fila);
    });
  }

  // ---------- Fase 2: por hora, días y partes del día, y señales de cada página ----------
  // Datos de sitio_senales. Los tramos, mínimos y nombres llegan del catálogo de la base.
  var numero1 = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 });
  // Nombre de cada día (1 = lunes): el 5 de enero de 1970 fue lunes.
  function nombreDia(n, largo) {
    return new Intl.DateTimeFormat('es-PE', { weekday: largo ? 'long' : 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(1970, 0, 4 + n))).replace('.', '');
  }
  function zonaTexto(s) { return (s.zona || '').split('/').pop().replace(/_/g, ' '); }
  function horaTexto(h) { return h + ':00'; }
  function columna(clase, valor, max) {
    var barra = el('span', clase);
    var alto = valor / max * 100;
    barra.style.height = alto + '%';
    // El degradado mide todo el alto: el color acompaña a la altura, como en el gráfico de arriba.
    if (alto > 0) barra.style.backgroundSize = '100% ' + (10000 / alto) + '%';
    return barra;
  }
  // El texto del tramo que empieza en `desde`: su nombre del catálogo, o el rango.
  function tramoDe(c, desde) {
    var i = c.tramos.indexOf(desde);
    if (c.nombres_tramos && c.nombres_tramos[i]) return c.nombres_tramos[i];
    return C.tramoTexto(desde, i + 1 < c.tramos.length ? c.tramos[i + 1] : null, c.unidad);
  }
  function catalogo(s) {
    var cat = {};
    (s.senales || []).forEach(function (c) { cat[c.codigo] = c; });
    return cat;
  }

  // Al mirar un día: sus 24 horas y, de referencia, el día típico.
  function horasDelDia(s) {
    var caja = $('[data-horas-caja]');
    caja.hidden = !(s && s.horas && estado.escala === 'dia');
    if (caja.hidden) return;
    $('[data-horas-titulo]').textContent = 'Entradas por hora, ' + fmt(s.desde, { weekday: 'long', day: 'numeric', month: 'long' });
    var lista = $('[data-horas]');
    var tabla = $('[data-tabla-horas] tbody');
    lista.textContent = '';
    tabla.textContent = '';
    var sinHoras = !s.horas_desde || s.desde < s.horas_desde;
    lista.hidden = sinHoras;
    $('[data-horas-leyenda]').hidden = sinHoras;
    $('[data-horas-tabla-caja]').hidden = sinHoras;
    if (sinHoras) {
      $('[data-horas-nota]').textContent = s.horas_desde
        ? 'Por hora contamos desde el ' + fmt(s.horas_desde, { day: 'numeric', month: 'long' }) + '. De este día solo está el total del gráfico de arriba.'
        : 'Todavía no hay entradas contadas por hora.';
      return;
    }
    $('[data-horas-nota]').textContent = 'Hora de ' + zonaTexto(s) + '. ' + (s.tipico_dias > 0
      ? 'La raya es el día típico: el promedio de cada hora en ' + (s.tipico_dias === 1 ? 'el día anterior.' : 'los ' + s.tipico_dias + ' días anteriores.')
      : 'El día típico aparece cuando haya días anteriores contados por hora.')
      + (s.desde === s.hoy ? ' La columna sombreada es la hora en curso.' : '');
    var max = Math.max.apply(null, s.horas.map(function (h) { return Math.max(h.entradas, h.tipico || 0); }).concat([1]));
    var ahora = s.desde === s.hoy ? s.hora_actual : -1;
    s.horas.forEach(function (h) {
      var texto = horaTexto(h.hora) + ': ' + numero.format(h.entradas) + (h.entradas === 1 ? ' entrada' : ' entradas')
        + (h.tipico != null ? '. Día típico: ' + numero1.format(h.tipico) : '') + (h.hora === ahora ? '. Hora en curso' : '');
      var li = el('li', 'hora' + (h.hora === ahora ? ' hora--ahora' : '') + (ahora >= 0 && h.hora > ahora ? ' hora--falta' : ''));
      li.setAttribute('aria-label', texto);
      li.title = texto;
      li.appendChild(columna('hora-barra', h.entradas, max));
      if (h.tipico != null) {
        var t = el('span', 'hora-tipico');
        t.style.bottom = (h.tipico / max * 100) + '%';
        li.appendChild(t);
      }
      li.appendChild(el('span', 'hora-et', h.hora % 6 === 0 ? String(h.hora) : ''));
      lista.appendChild(li);
      var tr = el('tr');
      var th = el('th', null, horaTexto(h.hora) + ' a ' + horaTexto((h.hora + 1) % 24));
      th.scope = 'row';
      tr.appendChild(th);
      tr.appendChild(el('td', null, numero.format(h.entradas)));
      tr.appendChild(el('td', null, h.tipico == null ? '—' : numero1.format(h.tipico)));
      tabla.appendChild(tr);
    });
  }

  // Al mirar semanas o meses: el promedio de cada día de la semana y las partes del día.
  function diasYHoras(s) {
    var caja = $('[data-semana-caja]');
    var semana = (s && s.semana) || [];
    caja.hidden = !(s && estado.escala !== 'dia' && semana.length);
    if (caja.hidden) return;
    var dias = semana.reduce(function (t, x) { return t + x.dias; }, 0);
    $('[data-semana-nota]').textContent = 'Promedio de entradas de cada día de la semana en los últimos ' + numero.format(dias)
      + (dias === 1 ? ' día' : ' días') + ', sin contar hoy.';
    var lista = $('[data-semana]');
    lista.textContent = '';
    var max = Math.max.apply(null, semana.map(function (x) { return x.promedio; }).concat([1]));
    semana.forEach(function (x) {
      var texto = nombreDia(x.dia_semana, true) + ': ' + numero1.format(x.promedio) + ' entradas en promedio';
      var li = el('li', 'dia-sem');
      li.setAttribute('aria-label', texto);
      li.title = texto;
      li.appendChild(el('span', 'dia-sem-val', numero1.format(x.promedio)));
      var pista = el('span', 'dia-sem-pista');
      pista.appendChild(columna('hora-barra', x.promedio, max));
      li.appendChild(pista);
      li.appendChild(el('span', 'dia-sem-et', nombreDia(x.dia_semana)));
      lista.appendChild(li);
    });
    var partes = s.partes || [];
    $('[data-partes-nota]').textContent = partes.length
      ? 'Entradas de los últimos ' + numero.format(s.partes_dias) + (s.partes_dias === 1 ? ' día' : ' días') + ', hora de ' + zonaTexto(s) + '.'
      : 'Aparece cuando haya un día completo contado por hora.';
    barras($('[data-partes]'), partes.map(function (p, i) {
      var hasta = i + 1 < partes.length ? partes[i + 1].desde : 24;
      return { nombre: p.nombre + ' (de ' + p.desde + ' a ' + hasta + ' h)', valor: p.entradas };
    }), '', 'entradas');
  }

  // Cómo se usa cada guía y herramienta: si la leyeron hasta el final, cuánto tiempo, WhatsApp y
  // calculadora. Con pocas vistas, «3 de 40» en vez de un porcentaje.
  var COLUMNAS_GUIAS = ['lectura_completa', 'tiempo_activo', 'clic_whatsapp', 'calculo'];
  function guias(s) {
    var caja = $('[data-guias-caja]');
    caja.hidden = !s;
    if (!s) return;
    var cat = catalogo(s);
    var cols = COLUMNAS_GUIAS.filter(function (c) { return cat[c]; });
    var cab = $('[data-guias-cab]');
    cab.textContent = '';
    ['Página', 'Páginas vistas'].concat(cols.map(function (c) { return cat[c].nombre; })).forEach(function (t) {
      var th = el('th', null, t);
      th.scope = 'col';
      cab.appendChild(th);
    });
    var lect = cat.lectura_completa;
    $('[data-guias-nota]').textContent = (s.senales_desde
      ? 'Medimos desde el ' + fmt(s.senales_desde, { day: 'numeric', month: 'long', year: 'numeric' }) + '. '
      : 'Todavía no hay nada medido: empieza a contarse cuando alguien abra una guía. ')
      + (lect ? '«' + lect.nombre + '»: llegaron al final con al menos ' + C.medida(lect.minimo, lect.unidad) + ' a la vista. ' : '')
      + (cat.tiempo_activo ? '«' + cat.tiempo_activo.nombre + '»: lo típico; la mitad estuvo menos y la otra mitad, más.' : '');
    var min = ajustes(estado.datos).minimo_para_porcentaje;
    var cuerpo = $('[data-tabla-guias] tbody');
    cuerpo.textContent = '';
    var filas = (s.paginas || []).filter(function (p) { return tipo(p.ruta) !== 'pagina'; }).slice(0, 15);
    if (!filas.length) {
      var tr0 = el('tr');
      var td0 = el('td', 'vacio', 'Nadie abrió una guía o una herramienta en este periodo.');
      td0.colSpan = cols.length + 2;
      tr0.appendChild(td0);
      cuerpo.appendChild(tr0);
      return;
    }
    filas.forEach(function (p) {
      var tr = el('tr');
      var th = el('th');
      th.scope = 'row';
      var a = el('a', null, titulo(p.ruta));
      a.href = p.ruta;
      a.target = '_blank';
      a.rel = 'noopener';
      th.appendChild(a);
      tr.appendChild(th);
      tr.appendChild(el('td', null, numero.format(p.vistas)));
      var herramienta = tipo(p.ruta) === 'herramienta';
      cols.forEach(function (c) {
        var n = p.senales[c] || 0;
        var t;
        if (cat[c].tramos.length) {
          var tip = C.tramoTipico((p.tramos || {})[c]);
          t = tip == null ? '—' : tramoDe(cat[c], tip);
        } else if (c === 'calculo' && !herramienta) t = '—';
        else if (!n && (c === 'clic_whatsapp' || herramienta)) t = '—';
        else t = p.vistas ? C.deCada(n, p.vistas, min) : numero.format(n);
        tr.appendChild(el('td', null, t));
      });
      cuerpo.appendChild(tr);
    });
  }

  // Salud del sitio: qué tan rápido se ve en cada equipo y las direcciones que no existen.
  function salud(s) {
    var caja = $('[data-salud-caja]');
    caja.hidden = !s;
    if (!s) return;
    var vel = catalogo(s).velocidad;
    var porEquipo = (s.por_equipo || {}).velocidad || {};
    var cajaVel = $('[data-velocidad]');
    cajaVel.textContent = '';
    $('[data-velocidad-nota]').textContent = vel ? 'Cuánto tardó en verse lo principal de cada página. '
      + vel.tramos.map(function (t, i) { return tramoDe(vel, t) + ': ' + C.tramoTexto(t, i + 1 < vel.tramos.length ? vel.tramos[i + 1] : null, vel.unidad); }).join('. ') + '.' : '';
    var claves = Object.keys(DISPOSITIVOS).filter(function (k) { return porEquipo[k]; });
    if (!vel || !claves.length) cajaVel.appendChild(el('p', 'vacio', 'Todavía no hay mediciones de velocidad en este periodo.'));
    var min = ajustes(estado.datos).minimo_para_porcentaje;
    claves.forEach(function (k) {
      var lista = porEquipo[k];
      var veces = function (t) { var x = lista.filter(function (y) { return y.tramo === t; })[0]; return x ? x.veces : 0; };
      var total = lista.reduce(function (t, x) { return t + x.veces; }, 0);
      var fila = el('div', 'barra-fila');
      var cab = el('p', 'barra-cab');
      cab.appendChild(el('span', null, DISPOSITIVOS[k]));
      cab.appendChild(el('b', null, numero.format(total) + (total === 1 ? ' visita medida' : ' visitas medidas')));
      fila.appendChild(cab);
      var pista = el('div', 'pista apilada');
      vel.tramos.forEach(function (t, i) {
        if (!veces(t)) return;
        var seg = el('span', 'apilada-seg apilada-seg--' + i);
        seg.style.width = (veces(t) / total * 100) + '%';
        pista.appendChild(seg);
      });
      fila.appendChild(pista);
      fila.appendChild(el('p', 'barra-det', vel.tramos.map(function (t) { return tramoDe(vel, t) + ': ' + C.deCada(veces(t), total, min); }).join('. ')));
      cajaVel.appendChild(fila);
    });
    barras($('[data-no-existen]'), (s.direcciones || []).map(function (d) { return { nombre: d.ruta, valor: d.veces }; }),
      'Nadie abrió una dirección que no existe en este periodo.', 'veces');
  }

  function tablaPaginas(d) {
    var cuerpo = $('[data-tabla-paginas] tbody');
    cuerpo.textContent = '';
    var lista = d.paginas.filter(function (p) { return estado.filtroPaginas === 'todas' || tipo(p.ruta) !== 'pagina'; });
    if (!lista.length) {
      var tr = el('tr');
      var td = el('td', 'vacio', estado.filtroPaginas === 'todas'
        ? 'Todavía no hay páginas vistas en este periodo. Las visitas se cuentan desde que se encendió el contador.'
        : 'Nadie abrió un artículo o una herramienta en este periodo.');
      td.colSpan = 4;
      tr.appendChild(td);
      cuerpo.appendChild(tr);
      return;
    }
    lista.forEach(function (p) {
      var tr = el('tr');
      var th = el('th');
      th.scope = 'row';
      var a = el('a', null, titulo(p.ruta));
      a.href = p.ruta;
      a.target = '_blank';
      a.rel = 'noopener';
      th.appendChild(a);
      var t = tipo(p.ruta);
      if (t !== 'pagina') th.appendChild(el('span', 'chip', t === 'articulo' ? 'Artículo' : 'Herramienta'));
      tr.appendChild(th);
      [p.paginas, p.entradas, p.pedidos].forEach(function (v) { tr.appendChild(el('td', null, numero.format(v))); });
      cuerpo.appendChild(tr);
    });
  }

  function pedidos(d) {
    var lista = $('[data-pedidos]');
    lista.textContent = '';
    var pend = d.pendientes || {};
    var cuenta = $('[data-pendientes-cuenta]');
    if (cuenta) cuenta.textContent = pend.pedidos ? '(' + numero.format(pend.pedidos) + ')' : '';
    var soloPendientes = estado.filtroPedidos === 'pendientes';
    var filas = soloPendientes ? (pend.lista || []) : d.pedidos.lista;
    if (!filas.length) {
      lista.appendChild(el('li', 'vacio', soloPendientes ? '✓ Nadie espera respuesta. A todos los que dejaron sus datos ya les escribimos.'
        : 'Nadie dejó sus datos en este periodo. Cuando alguien llene «Quiero ser de los primeros», aparece aquí.'));
      return;
    }
    filas.forEach(function (p) {
      var li = el('li', 'pedido');
      var cab = el('div', 'pedido-cab');
      cab.appendChild(el('h3', null, p.nombre));
      cab.appendChild(el('time', 'pedido-fecha', new Date(p.recibido_en).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })));
      li.appendChild(cab);

      var datos = el('dl', 'pedido-datos');
      [['Qué vende', p.vende || '-'], ['Personas que trabajan', p.personas], ['Sedes', p.sedes], ['Escribió desde', titulo(p.pagina)]].forEach(function (x) {
        var fila = el('div');
        fila.appendChild(el('dt', null, x[0]));
        fila.appendChild(el('dd', null, x[1]));
        datos.appendChild(fila);
      });
      li.appendChild(datos);

      if (p.recorrido.length) {
        var leyo = el('p', 'pedido-leyo');
        leyo.appendChild(el('span', 'pedido-leyo-t', 'Leyó antes de escribir: '));
        leyo.appendChild(document.createTextNode(p.recorrido.map(titulo).join(', ')));
        li.appendChild(leyo);
      }

      var acciones = el('div', 'pedido-acc');
      var estadoP = el('p', 'chip-estado');
      acciones.appendChild(estadoP);
      var wa = el('a', 'boton-2', 'Escribir por WhatsApp');
      wa.href = 'https://wa.me/' + encodeURIComponent(p.whatsapp);
      wa.target = '_blank';
      wa.rel = 'noopener';
      acciones.appendChild(wa);
      var marcar = el('button', 'boton-2');
      marcar.hidden = !d.puede_atender;
      marcar.type = 'button';
      acciones.appendChild(marcar);
      var cliente = el('button', 'boton-2');
      cliente.hidden = !d.puede_atender;
      cliente.type = 'button';
      acciones.appendChild(cliente);
      var clienteP = el('p', 'chip-estado hecho');
      var aviso = el('p', 'pedido-aviso');
      aviso.setAttribute('role', 'status');
      li.appendChild(acciones);
      li.appendChild(aviso);

      function pintar() {
        var hecho = !!p.atendido_en;
        estadoP.className = 'chip-estado ' + (hecho ? 'hecho' : 'pendiente');
        estadoP.textContent = hecho
          ? '✓ Ya le escribimos' + (p.atendido_por ? ' (' + p.atendido_por + ')' : '')
          : '● Falta escribirle' + (p.recibido_en ? ', llegó ' + C.hace(p.recibido_en) : '');
        marcar.textContent = hecho ? 'Deshacer' : 'Ya le escribimos';
        var esCliente = !!p.cliente_en;
        clienteP.textContent = '✓ Se volvió cliente' + (p.cliente_por ? ' (' + p.cliente_por + ')' : '');
        if (esCliente) estadoP.after(clienteP); else clienteP.remove();
        cliente.textContent = esCliente ? 'Ya no es cliente' : 'Se volvió cliente';
      }
      pintar();
      cliente.addEventListener('click', function () {
        cliente.disabled = true;
        aviso.textContent = '';
        window.CoddvisorSesion.llamar('sitio_marcar_cliente', { p_id: p.id, p_cliente: !p.cliente_en }).then(function (r) {
          if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
          cliente.disabled = false;
          if (r.estado !== 200) {
            aviso.textContent = r.estado === 0 ? 'No hay conexión. El cambio no se guardó; intente otra vez.' : 'No pudimos guardar el cambio. Intente otra vez.';
            return;
          }
          p.cliente_en = r.cuerpo.cliente_en;
          p.cliente_por = r.cuerpo.cliente_por;
          pintar();
          cargar(true);
        });
      });
      marcar.addEventListener('click', function () {
        marcar.disabled = true;
        aviso.textContent = '';
        window.CoddvisorSesion.llamar('sitio_atender_pedido', { p_id: p.id, p_atendido: !p.atendido_en }).then(function (r) {
          if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
          marcar.disabled = false;
          if (r.estado !== 200) {
            aviso.textContent = r.estado === 0 ? 'No hay conexión. El cambio no se guardó; intente otra vez.' : 'No pudimos guardar el cambio. Intente otra vez.';
            return;
          }
          p.atendido_en = r.cuerpo.atendido_en;
          p.atendido_por = r.cuerpo.atendido_por;
          pintar();
          cargar(true);
        });
      });
      lista.appendChild(li);
    });
    if (!soloPendientes && d.pedidos.total > d.pedidos.lista.length) {
      lista.appendChild(el('li', 'vacio', 'Se muestran los ' + d.pedidos.lista.length + ' más recientes de ' + numero.format(d.pedidos.total) + '. Elija un periodo más corto para ver los demás.'));
    }
  }

  // ---------- Controles ----------
  function elegir(grupo, boton) {
    $$('[role="radio"]', grupo).forEach(function (b) { b.setAttribute('aria-checked', b === boton ? 'true' : 'false'); });
  }
  $$('[data-escala]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (estado.escala === b.dataset.escala) return;
      elegir(b.parentNode, b);
      estado.escala = b.dataset.escala;
      estado.periodo = null;
      serie.pagina = 1;
      cargar();
    });
  });
  $$('[data-filtro-paginas]').forEach(function (b) {
    b.addEventListener('click', function () {
      elegir(b.parentNode, b);
      estado.filtroPaginas = b.dataset.filtroPaginas;
      if (estado.datos) tablaPaginas(estado.datos);
    });
  });
  $('[data-salir]').addEventListener('click', function () {
    window.CoddvisorSesion.salir().then(function () { location.replace('/equipo/entrar/'); });
  });
  window.addEventListener('scroll', ocultarGlobo, { passive: true });
  // Al girar el teléfono o cambiar el ancho de la ventana, las fechas del gráfico se vuelven a repartir.
  var reloj;
  window.addEventListener('resize', function () {
    clearTimeout(reloj);
    reloj = setTimeout(function () { if (estado.datos) grafico(estado.datos); }, 150);
  });

  // ---------- Pestañas (según los permisos del rol) ----------
  var PESTANAS = { analisis: 'ver_analisis', pedidos: 'ver_pedidos', preguntas: 'responder_preguntas',
    reclamaciones: 'atender_reclamos', equipo: 'ver_equipo', configuracion: 'configurar' };
  function puede(p) { return estado.permisos.indexOf(p) !== -1; }
  function abrir(nombre) {
    if (!puede(PESTANAS[nombre])) nombre = Object.keys(PESTANAS).filter(function (k) { return puede(PESTANAS[k]); })[0];
    estado.pestana = nombre;
    $$('[data-pestana]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.pestana === nombre ? 'true' : 'false'); });
    $$('[data-panel]').forEach(function (p) { p.hidden = p.dataset.panel !== nombre; });
    var conCifras = nombre === 'analisis' || nombre === 'pedidos';
    $('[data-filtros]').hidden = !conCifras;
    $('[data-contenido]').hidden = !conCifras || !estado.datos;
    if (!conCifras) decir('');
    if (nombre === 'equipo') cargarEquipo();
    if (nombre === 'configuracion') cargarConfig();
    if (nombre === 'preguntas') cargarPreguntas();
    // El libro de reclamaciones vive en su propio archivo (public/equipo/reclamaciones.js).
    if (nombre === 'reclamaciones' && window.CoddvisorReclamaciones) window.CoddvisorReclamaciones.cargar();
    try { history.replaceState(null, '', '#' + nombre); } catch (e) {}
  }
  $$('[data-pestana]').forEach(function (b) { b.addEventListener('click', function () { abrir(b.dataset.pestana); }); });

  function cuando(t) { return new Date(t).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }); }
  function fechaCorta(t) { return new Date(t).toLocaleDateString('es-PE', { dateStyle: 'long' }); }
  function respuesta(caja, exito, despues) {
    return function (r) {
      if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
      if (r.estado !== 200) {
        caja.textContent = r.estado === 0 ? 'No hay conexión. El cambio no se guardó.' : ((r.cuerpo && r.cuerpo.message) || 'No pudimos guardar el cambio.');
        return;
      }
      caja.textContent = exito || '';
      despues(r.cuerpo);
    };
  }

  // ---------- Equipo ----------
  var ACCIONES = {
    dar_acceso: 'dio acceso a', quitar_acceso: 'quitó el acceso a', devolver_acceso: 'devolvió el acceso a',
    invitar: 'invitó a', anular_invitacion: 'anuló la invitación de', aceptar_invitacion: 'aceptó su invitación:',
    restablecer_contrasena: 'creó un enlace de contraseña nueva para', cambiar_rol: 'cambió el rol de',
    cambiar_permiso: 'cambió un permiso', cambiar_ajuste: 'cambió un ajuste', cambiar_administra: 'cambió los permisos de',
    cambiar_nombre: 'cambió el nombre de',
  };
  var estadoEquipo = $('[data-equipo-estado]');
  var roles = [];
  function nombreRol(c) { var r = roles.filter(function (x) { return x.codigo === c; })[0]; return r ? r.nombre : c; }

  // La base manda el enlace por correo si tiene la clave de Resend (correo_enviado). Igual se
  // muestra aquí, por si no le llega o se prefiere WhatsApp. Solo se ve ahora: la base guarda su huella.
  function mostrarEnlace(res) {
    var url = location.origin + '/equipo/invitacion/?e=' + encodeURIComponent(res.enlace);
    var caja = $('[data-enlace]');
    caja.hidden = false;
    var vence = ' Vence el ' + cuando(res.vence_en).replace(/\.$/, '') + '.';
    var que = res.tipo === 'restablecer' ? 'el enlace para crear una contraseña nueva' : 'la invitación';
    $('[data-enlace-texto]').textContent = res.correo_enviado
      ? 'Le enviamos ' + que + ' a ' + res.correo + '. Si no le llega en unos minutos, que revise su correo no deseado, o envíele este mismo enlace por WhatsApp.' + vence
      : (res.tipo === 'restablecer'
        ? 'Enlace para que ' + res.correo + ' cree una contraseña nueva.'
        : 'Invitación lista para ' + res.correo + '.') + ' No salió por correo: envíesela usted por WhatsApp o cópiela. Solo se muestra ahora.' + vence;
    $('[data-enlace-valor]').value = url;
    var texto = 'Hola. Este es su enlace para entrar al panel del equipo de Coddvisor: ' + url;
    $('[data-enlace-whatsapp]').href = 'https://wa.me/?text=' + encodeURIComponent(texto);
    caja.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  $('[data-enlace-copiar]').addEventListener('click', function () {
    var campo = $('[data-enlace-valor]');
    var listo = function () { estadoEquipo.textContent = 'Enlace copiado.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(campo.value).then(listo, function () { campo.select(); });
    else { campo.select(); try { document.execCommand('copy'); listo(); } catch (e) {} }
  });

  // Mientras alguien escribe un nombre nuevo, la actualización automática no redibuja la lista:
  // le borraría lo escrito.
  var editandoNombre = false;
  var ultimoEquipo = null;

  // Las tres listas se leen por páginas (la base entrega una página a la vez; cuántas filas tiene
  // cada una son los ajustes equipo_por_pagina, invitaciones_por_pagina e historial_por_pagina).
  var paginaEquipo = { personas: 1, invitaciones: 1, historial: 1 };

  // «Anterior / Mostrando 11 a 20 de 43 / Siguiente», debajo de una lista. Si todo cabe en una
  // página, no se ve.
  function paginador(lista, info, nombres, ir) {
    var caja = $('[data-pag="' + lista + '"]');
    caja.textContent = '';
    if (!info || info.total <= info.por_pagina) { caja.hidden = true; return; }
    caja.hidden = false;
    var ultima = Math.ceil(info.total / info.por_pagina);
    var desde = (info.pagina - 1) * info.por_pagina + 1;
    var hasta = Math.min(info.total, info.pagina * info.por_pagina);
    function boton(texto, destino, etiqueta) {
      var b = el('button', 'boton-2 boton-chico', texto);
      b.type = 'button';
      b.setAttribute('aria-label', etiqueta);
      b.disabled = destino < 1 || destino > ultima;
      b.addEventListener('click', function () {
        if (ir) { ir(destino); return; }
        paginaEquipo[lista] = destino;
        cargarEquipo();
      });
      return b;
    }
    caja.appendChild(boton('Anterior', info.pagina - 1, 'Página anterior de ' + nombres));
    caja.appendChild(el('span', 'paginas-texto', 'Mostrando ' + numero.format(desde) + ' a ' + numero.format(hasta) + ' de ' + numero.format(info.total)
      + '. Página ' + numero.format(info.pagina) + ' de ' + numero.format(ultima) + '.'));
    caja.appendChild(boton('Siguiente', info.pagina + 1, 'Página siguiente de ' + nombres));
  }

  // Cambia el nombre en el lugar: el nombre pasa a ser un campo con «Guardar» y «Cancelar».
  function editarNombre(p, li, datos, chips) {
    editandoNombre = true;
    var form = el('form', 'persona-nombre');
    form.noValidate = true;
    var campo = el('input');
    campo.type = 'text';
    campo.value = p.nombre;
    campo.maxLength = 80;
    campo.autocomplete = 'off';
    campo.setAttribute('aria-label', 'Nombre de ' + p.correo);
    var guardar = el('button', 'boton boton-chico', 'Guardar');
    guardar.type = 'submit';
    var cancelar = el('button', 'boton-2 boton-chico', 'Cancelar');
    cancelar.type = 'button';
    form.appendChild(campo);
    form.appendChild(guardar);
    form.appendChild(cancelar);
    li.replaceChild(form, datos);
    chips.hidden = true;
    campo.focus();
    campo.select();
    cancelar.addEventListener('click', function () { dibujarEquipo(ultimoEquipo); });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nuevo = campo.value.trim();
      if (!nuevo) { estadoEquipo.textContent = 'Escriba el nombre de la persona.'; campo.focus(); return; }
      if (nuevo === p.nombre) { dibujarEquipo(ultimoEquipo); return; }
      guardar.disabled = true;
      window.CoddvisorSesion.llamar('sitio_equipo_cambiar_nombre', { p_correo: p.correo, p_nombre: nuevo }).then(function (r) {
        guardar.disabled = false;
        respuesta(estadoEquipo, 'Listo: ahora se llama ' + nuevo + '.', function () { cargarEquipo(); })(r);
      });
    });
  }

  function dibujarEquipo(e) {
    editandoNombre = false;
    ultimoEquipo = e;
    var pg = e.paginas || {};
    ['personas', 'invitaciones', 'historial'].forEach(function (k) { if (pg[k]) paginaEquipo[k] = pg[k].pagina; });
    roles = e.roles || [];
    var admin = e.puede_administrar;
    $('[data-equipo-admin]').hidden = !admin;
    var sel = $('[data-roles]');
    if (!sel.options.length) roles.forEach(function (r) { var o = el('option', null, r.nombre); o.value = r.codigo; sel.appendChild(o); });

    var lista = $('[data-equipo-lista]');
    lista.textContent = '';
    e.personas.forEach(function (p) {
      var li = el('li', 'persona');
      var datos = el('div', 'persona-datos');
      datos.appendChild(el('b', null, p.nombre + (p.correo === e.yo ? ' (usted)' : '')));
      datos.appendChild(el('small', null, p.correo));
      li.appendChild(datos);
      var chips = el('div', 'persona-chips');
      if (admin) {
        var renombrar = el('button', 'boton-2 boton-chico', 'Cambiar nombre');
        renombrar.type = 'button';
        renombrar.setAttribute('aria-label', 'Cambiar el nombre de ' + p.nombre);
        renombrar.addEventListener('click', function () { editarNombre(p, li, datos, chips); });
        chips.appendChild(renombrar);
      }
      if (admin && p.correo !== e.yo && !p.archivado_en) {
        var cambio = el('select', 'rol-select');
        cambio.setAttribute('aria-label', 'Rol de ' + p.nombre);
        roles.forEach(function (r) { var o = el('option', null, r.nombre); o.value = r.codigo; o.selected = r.codigo === p.rol; cambio.appendChild(o); });
        cambio.addEventListener('change', function () {
          window.CoddvisorSesion.llamar('sitio_equipo_cambiar_rol', { p_correo: p.correo, p_rol: cambio.value })
            .then(respuesta(estadoEquipo, p.nombre + ' ahora es ' + nombreRol(cambio.value) + '.', function () { cargarEquipo(); }));
        });
        chips.appendChild(cambio);
      } else {
        chips.appendChild(el('span', 'chip', nombreRol(p.rol)));
      }
      chips.appendChild(el('span', 'chip-estado ' + (p.archivado_en ? 'pendiente' : 'hecho'), p.archivado_en ? '● Sin acceso' : '✓ Con acceso'));
      if (admin && p.correo !== e.yo) {
        if (!p.archivado_en) {
          var rest = el('button', 'boton-2 boton-chico', p.tiene_usuario ? 'Contraseña nueva' : 'Reenviar invitación');
          rest.type = 'button';
          rest.addEventListener('click', function () {
            window.CoddvisorSesion.llamar('sitio_equipo_restablecer', { p_correo: p.correo })
              .then(respuesta(estadoEquipo, '', function (res) { mostrarEnlace(res); cargarEquipo(); }));
          });
          chips.appendChild(rest);
        }
        var b = el('button', 'boton-2 boton-chico', p.archivado_en ? 'Devolver acceso' : 'Quitar acceso');
        b.type = 'button';
        b.addEventListener('click', function () {
          var fn = p.archivado_en ? 'sitio_equipo_devolver_acceso' : 'sitio_equipo_quitar_acceso';
          window.CoddvisorSesion.llamar(fn, { p_correo: p.correo })
            .then(respuesta(estadoEquipo, p.archivado_en ? 'Acceso devuelto a ' + p.nombre + '.' : 'Acceso quitado a ' + p.nombre + '. Ya no puede entrar.', function () { cargarEquipo(); }));
        });
        chips.appendChild(b);
      }
      li.appendChild(chips);
      lista.appendChild(li);
    });
    paginador('personas', pg.personas, 'personas');

    var inv = $('[data-equipo-invitaciones]');
    inv.textContent = '';
    $('[data-equipo-invitaciones-caja]').hidden = !admin || !(pg.invitaciones ? pg.invitaciones.total : e.invitaciones.length);
    e.invitaciones.forEach(function (i) {
      var li = el('li', 'persona');
      var datos = el('div', 'persona-datos');
      datos.appendChild(el('b', null, i.nombre + ' (' + nombreRol(i.rol) + ')'));
      datos.appendChild(el('small', null, i.correo + ', ' + (i.tipo === 'restablecer' ? 'contraseña nueva' : 'invitación') + ', vence el ' + cuando(i.vence_en)));
      li.appendChild(datos);
      var anular = el('button', 'boton-2 boton-chico', 'Anular');
      anular.type = 'button';
      anular.addEventListener('click', function () {
        window.CoddvisorSesion.llamar('sitio_equipo_anular_invitacion', { p_id: i.id }).then(respuesta(estadoEquipo, 'Invitación anulada: ese enlace ya no sirve.', function () { cargarEquipo(); }));
      });
      li.appendChild(anular);
      inv.appendChild(li);
    });
    paginador('invitaciones', pg.invitaciones, 'invitaciones');

    var hist = $('[data-equipo-historial]');
    hist.textContent = '';
    $('[data-equipo-historial-caja]').hidden = !admin;
    // El número sigue de una página a la otra: la segunda empieza en el 21, no en el 1.
    hist.start = pg.historial ? (pg.historial.pagina - 1) * pg.historial.por_pagina + 1 : 1;
    if (!e.historial.length) hist.appendChild(el('li', null, 'Todavía no hay cambios.'));
    e.historial.forEach(function (h) {
      hist.appendChild(el('li', null, cuando(h.en) + ': ' + h.quien + ' ' + (ACCIONES[h.accion] || h.accion) +
        (h.correo && h.correo !== '-' ? ' ' + h.correo : '') + (h.detalle ? ' (' + h.detalle + ')' : '') + '.'));
    });
    paginador('historial', pg.historial, 'el historial');
  }
  function cargarEquipo() {
    var pedir = window.CoddvisorSesion.llamar('sitio_equipo_pagina',
      { p_personas: paginaEquipo.personas, p_invitaciones: paginaEquipo.invitaciones, p_historial: paginaEquipo.historial });
    // Una base sin la migración de páginas todavía no tiene la función: se lee todo de una vez.
    return pedir.then(function (r) { return r.estado === 404 ? window.CoddvisorSesion.llamar('sitio_equipo', {}) : r; }).then(function (r) {
      if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
      if (r.estado === 200) dibujarEquipo(r.cuerpo);
      else estadoEquipo.textContent = 'No pudimos leer el equipo. Recargue la página.';
    });
  }
  $('[data-equipo-form]').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = ev.target;
    var nombre = f.nombre.value.trim();
    var correo = f.correo.value.trim().toLowerCase();
    if (!nombre) { estadoEquipo.textContent = 'Escriba el nombre de la persona.'; f.nombre.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) { estadoEquipo.textContent = 'Revise el correo: debe tener la forma nombre@dominio.com.'; f.correo.focus(); return; }
    var boton = f.querySelector('button');
    boton.disabled = true;
    window.CoddvisorSesion.llamar('sitio_equipo_invitar', { p_correo: correo, p_nombre: nombre, p_rol: f.rol.value }).then(function (r) {
      boton.disabled = false;
      respuesta(estadoEquipo, '', function (res) {
        f.reset();
        if (res.ya_tiene_cuenta) {
          estadoEquipo.textContent = nombre + ' ya tenía cuenta: le dimos acceso. Puede entrar con su contraseña.';
          $('[data-enlace]').hidden = true;
        } else {
          mostrarEnlace(res);
        }
        cargarEquipo();
      })(r);
    });
  });

  // ---------- Preguntas de las guías ----------
  // Responder publica. Corregir cambia el texto de la pregunta (para quitar un dato personal).
  // Archivar la oculta con su motivo; «Devolver» la trae de vuelta. Nada se borra.
  var listasFirma = { roles: [], rubros: [], regiones: [], tamanos: [] };
  try { listasFirma = JSON.parse($('[data-firma-listas]').textContent); } catch (e) {}
  var MOTIVOS = [['spam', 'Publicidad o spam'], ['ofensiva', 'Ofensiva'], ['fuera_de_tema', 'No es del tema'],
    ['datos_personales', 'Trae datos personales'], ['repetida', 'Repetida'], ['otro', 'Otro motivo']];
  var estadoPreg = $('[data-preg-estado]');
  function firmaDe(q) {
    var f = window.CoddvisorPreguntas ? window.CoddvisorPreguntas.firmaTexto(q, listasFirma) : { nombre: '', detalle: '' };
    var tam = listasFirma.tamanos.filter(function (t) { return t.codigo === q.tamano; })[0];
    // El equipo ve también el tamaño que no se publica.
    var extra = tam && !tam.muestra ? ' (' + tam.frase + ', no se publica)' : '';
    return [f.nombre, f.detalle].filter(Boolean).join(', ') + extra;
  }
  function itemPregunta(q, tipo) {
    var li = el('li', 'pedido');
    var cab = el('div', 'pedido-cab');
    cab.appendChild(el('h3', null, firmaDe(q) || 'Sin firma'));
    cab.appendChild(el('time', 'pedido-fecha', cuando(q.recibida_en)));
    li.appendChild(cab);
    var donde = el('p', 'pedido-leyo');
    donde.appendChild(el('span', 'pedido-leyo-t', 'En: '));
    var a = el('a', null, titulo(q.ruta));
    a.href = q.ruta + (tipo === 'publicada' ? '#pregunta-' + q.id : '');
    a.target = '_blank';
    a.rel = 'noopener';
    donde.appendChild(a);
    if (q.tambien) donde.appendChild(document.createTextNode('. Le pasa a ' + q.tambien + (q.tambien === 1 ? ' persona más.' : ' personas más.')));
    li.appendChild(donde);

    var texto = el('textarea', 'pr-texto');
    texto.value = q.texto;
    texto.rows = 3;
    texto.maxLength = 600;
    texto.setAttribute('aria-label', 'Texto de la pregunta');
    texto.readOnly = tipo === 'archivada';
    li.appendChild(texto);

    var aviso = el('p', 'pedido-aviso');
    aviso.setAttribute('role', 'status');
    var acc = el('div', 'pedido-acc');
    var chip = el('p', 'chip-estado ' + (tipo === 'nueva' ? 'pendiente' : 'hecho'));
    chip.textContent = tipo === 'nueva' ? (q.pidio_aviso ? '● Pidió aviso por correo' : '● Sin responder')
      : tipo === 'publicada' ? '✓ Publicada' + (q.respondida_por ? ' (' + q.respondida_por + ')' : '')
      : 'Archivada: ' + ((MOTIVOS.filter(function (m) { return m[0] === q.motivo; })[0] || [0, q.motivo])[1]);
    acc.appendChild(chip);

    function enviar(funcion, args, exito) {
      aviso.textContent = '';
      $$('button, select', li).forEach(function (x) { x.disabled = true; });
      window.CoddvisorSesion.llamar(funcion, args).then(function (r) {
        if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
        $$('button, select', li).forEach(function (x) { x.disabled = false; });
        if (r.estado !== 200) {
          aviso.textContent = r.estado === 0 ? 'No hay conexión. No se guardó.' : ((r.cuerpo && r.cuerpo.message) || 'No pudimos guardar. Intente otra vez.');
          return;
        }
        estadoPreg.textContent = typeof exito === 'function' ? exito(r.cuerpo) : exito;
        cargarPreguntas(true);
      });
    }

    if (tipo !== 'archivada') {
      var corregir = el('button', 'boton-2', 'Guardar la pregunta corregida');
      corregir.type = 'button';
      corregir.hidden = true;
      texto.addEventListener('input', function () { corregir.hidden = texto.value.trim() === q.texto; });
      corregir.addEventListener('click', function () { enviar('sitio_corregir_pregunta', { p_id: q.id, p_texto: texto.value }, 'Pregunta corregida.'); });
      acc.appendChild(corregir);

      var resp = el('textarea', 'pr-respuesta');
      resp.value = q.respuesta || '';
      resp.rows = 5;
      resp.maxLength = 3000;
      resp.placeholder = 'Su respuesta. Trate de usted, en palabras simples, y cite la norma si habla de leyes o impuestos.';
      resp.setAttribute('aria-label', 'Respuesta');
      li.appendChild(resp);
      var responder = el('button', 'boton', tipo === 'nueva' ? 'Responder y publicar' : 'Guardar la respuesta');
      responder.type = 'button';
      responder.addEventListener('click', function () {
        if (!resp.value.trim()) { aviso.textContent = 'Escriba la respuesta.'; resp.focus(); return; }
        enviar('sitio_responder_pregunta', { p_id: q.id, p_respuesta: resp.value }, function (c) {
          return 'Publicada.' + (c.avisado ? ' Le avisamos por correo.' : c.aviso_pendiente ? ' El aviso por correo queda pendiente: falta la clave de Resend.' : '');
        });
      });
      acc.appendChild(responder);

      var motivo = el('select', 'pr-motivo');
      motivo.setAttribute('aria-label', 'Motivo para archivar');
      var o0 = el('option', null, 'Archivar por…');
      o0.value = '';
      motivo.appendChild(o0);
      MOTIVOS.forEach(function (m) { var o = el('option', null, m[1]); o.value = m[0]; motivo.appendChild(o); });
      motivo.addEventListener('change', function () {
        if (!motivo.value) return;
        enviar('sitio_archivar_pregunta', { p_id: q.id, p_motivo: motivo.value }, 'Archivada. Ya no se ve en el sitio.');
      });
      acc.appendChild(motivo);
    } else {
      var devolver = el('button', 'boton-2', 'Devolver');
      devolver.type = 'button';
      devolver.addEventListener('click', function () { enviar('sitio_archivar_pregunta', { p_id: q.id, p_motivo: null }, 'Devuelta.'); });
      acc.appendChild(devolver);
    }

    // Quitar a pedido de quien preguntó (aviso de privacidad, «Cuánto tiempo los guardamos»). No se
    // deshace: la base no la deja volver, y a los dos años borra su texto y su firma.
    var quitar = el('button', 'boton-2', 'Quitar a pedido de quien la hizo');
    quitar.type = 'button';
    quitar.addEventListener('click', function () {
      if (!window.confirm('Úselo solo si quien la hizo pidió quitarla. Deja de verse en la guía ahora y en la comunidad en su copia siguiente, dentro de una hora. '
        + 'No se puede devolver: la guardamos sin publicarla dos años y después se borran su texto y su firma. ¿Seguir?')) return;
      enviar('sitio_quitar_pregunta_a_pedido', { p_id: q.id }, function (c) {
        return 'Quitada a su pedido. Ya no se ve en la guía y, dentro de una hora, tampoco en la comunidad: revise las dos antes de confirmárselo. '
          + 'Sigue en el HTML de la guía hasta que se vuelva a publicar el sitio: pídalo hoy.'
          + (c.se_olvida_desde ? ' Su texto y su firma se borran el ' + fechaCorta(c.se_olvida_desde) + '.' : '');
      });
    });
    acc.appendChild(quitar);
    li.appendChild(acc);
    li.appendChild(aviso);
    return li;
  }
  function dibujarPreguntas(d) {
    $('[data-preg-sin-correo]').hidden = d.aviso_correo;
    $('[data-preg-cuenta]').textContent = d.nuevas.length ? '(' + d.nuevas.length + ')' : '';
    [['[data-preg-nuevas]', d.nuevas, 'nueva', 'No hay preguntas por responder.'],
     ['[data-preg-publicadas]', d.publicadas, 'publicada', 'Todavía no se publicó ninguna.'],
     ['[data-preg-archivadas]', d.archivadas, 'archivada', 'No hay preguntas archivadas.']].forEach(function (x) {
      var lista = $(x[0]);
      // La actualización automática no borra lo que alguien está escribiendo.
      if (lista.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') return;
      lista.textContent = '';
      if (!x[1].length) lista.appendChild(el('li', 'vacio', x[3]));
      x[1].forEach(function (q) { lista.appendChild(itemPregunta(q, x[2])); });
    });
    var cuerpo = $('[data-preg-opiniones] tbody');
    cuerpo.textContent = '';
    if (!d.opiniones.length) {
      var tr0 = el('tr');
      var td0 = el('td', null, 'Nadie respondió «¿Le sirvió?» en estos 30 días.');
      td0.colSpan = 3;
      tr0.appendChild(td0);
      cuerpo.appendChild(tr0);
    }
    var porcentaje = new Intl.NumberFormat('es-PE', { style: 'percent', maximumFractionDigits: 0 });
    d.opiniones.map(function (o) { return { o: o, bajo: C.wilsonBajo(o.si, o.si + o.no) }; })
      .sort(function (a, b) { return b.bajo - a.bajo || (b.o.si + b.o.no) - (a.o.si + a.o.no); })
      .forEach(function (x) {
        var tr = el('tr');
        tr.appendChild(el('th', null, titulo(x.o.ruta))).setAttribute('scope', 'row');
        tr.appendChild(el('td', null, numero.format(x.o.si) + ' de ' + numero.format(x.o.si + x.o.no)));
        tr.appendChild(el('td', null, porcentaje.format(x.bajo)));
        cuerpo.appendChild(tr);
      });
    var faltan = $('[data-preg-faltantes]');
    faltan.textContent = '';
    if (!d.faltantes.length) faltan.appendChild(el('li', 'vacio', 'Nadie escribió qué le faltó.'));
    d.faltantes.forEach(function (f) {
      var li = el('li');
      li.appendChild(el('time', null, cuando(f.recibido_en) + ' '));
      li.appendChild(el('b', null, titulo(f.ruta) + ': '));
      li.appendChild(document.createTextNode(f.texto));
      faltan.appendChild(li);
    });
  }
  function cargarPreguntas(silencioso) {
    if (!silencioso) estadoPreg.textContent = 'Cargando las preguntas…';
    return window.CoddvisorSesion.llamar('sitio_preguntas_equipo', {}).then(function (r) {
      if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
      if (r.estado !== 200) { estadoPreg.textContent = 'No pudimos leer las preguntas. Recargue la página.'; return; }
      if (!silencioso) estadoPreg.textContent = '';
      dibujarPreguntas(r.cuerpo);
    });
  }

  // ---------- Configuración ----------
  var estadoConfig = $('[data-config-estado]');
  function dibujarConfig(c) {
    var fijos = c.fijos || {};
    var tabla = $('[data-matriz]');
    var cab = tabla.querySelector('thead');
    var cuerpo = tabla.querySelector('tbody');
    cab.textContent = '';
    cuerpo.textContent = '';
    var tr = el('tr');
    tr.appendChild(el('th', null, 'Permiso')).setAttribute('scope', 'col');
    c.roles.forEach(function (r) { tr.appendChild(el('th', null, r.nombre)).setAttribute('scope', 'col'); });
    cab.appendChild(tr);
    c.permisos.forEach(function (p) {
      var fila = el('tr');
      var th = el('th');
      th.scope = 'row';
      th.appendChild(el('span', null, p.nombre));
      th.appendChild(el('small', 'matriz-desc', p.descripcion));
      fila.appendChild(th);
      c.roles.forEach(function (r) {
        var td = el('td');
        var caja = el('input');
        caja.type = 'checkbox';
        caja.checked = r.permisos.indexOf(p.codigo) !== -1;
        caja.setAttribute('aria-label', r.nombre + ': ' + p.nombre);
        caja.disabled = (fijos[r.codigo] || []).indexOf(p.codigo) !== -1;
        caja.addEventListener('change', function () {
          caja.disabled = true;
          window.CoddvisorSesion.llamar('sitio_configurar_permiso', { p_rol: r.codigo, p_permiso: p.codigo, p_activo: caja.checked })
            .then(function (x) {
              respuesta(estadoConfig, 'Guardado: ' + r.nombre + (caja.checked ? ' ahora puede ' : ' ya no puede ') + p.nombre.toLowerCase() + '.', dibujarConfig)(x);
              if (x.estado !== 200) cargarConfig();
            });
        });
        td.appendChild(caja);
        fila.appendChild(td);
      });
      cuerpo.appendChild(fila);
    });

    var aj = $('[data-ajustes]');
    aj.textContent = '';
    c.ajustes.forEach(function (a) {
      var f = el('form', 'ajuste');
      var id = 'aj-' + a.clave;
      var lab = el('label', null, a.explicacion);
      lab.setAttribute('for', id);
      f.appendChild(lab);
      var fila = el('div', 'ajuste-fila');
      var campo = el('input');
      campo.id = id;
      campo.value = a.valor;
      campo.maxLength = 60;
      fila.appendChild(campo);
      var b = el('button', 'boton-2 boton-chico', 'Guardar');
      b.type = 'submit';
      fila.appendChild(b);
      f.appendChild(fila);
      f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        window.CoddvisorSesion.llamar('sitio_configurar_ajuste', { p_clave: a.clave, p_valor: campo.value })
          .then(respuesta(estadoConfig, 'Ajuste guardado.', dibujarConfig));
      });
      aj.appendChild(f);
    });
  }
  function cargarConfig() {
    return window.CoddvisorSesion.llamar('sitio_configuracion', {}).then(function (r) {
      if (r.estado === 401) { location.replace('/equipo/entrar/'); return; }
      if (r.estado === 200) dibujarConfig(r.cuerpo);
      else estadoConfig.textContent = 'No pudimos leer la configuración. Recargue la página.';
    });
  }

  $('[data-actualizar]').addEventListener('click', function () { cargar(true); });
  $$('[data-filtro-pedidos]').forEach(function (b) {
    b.addEventListener('click', function () { estado.filtroPedidos = b.dataset.filtroPedidos; marcarFiltroPedidos(); });
  });
  $('[data-nota-form]').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = ev.target, aviso = $('[data-nota-estado]'), boton = f.querySelector('button');
    if (f.texto.value.trim().length < 3) { aviso.textContent = 'Escriba qué pasó ese día, en pocas palabras.'; f.texto.focus(); return; }
    boton.disabled = true;
    window.CoddvisorSesion.llamar('sitio_nota_agregar', { p_dia: f.dia.value, p_texto: f.texto.value }).then(function (r) {
      boton.disabled = false;
      respuesta(aviso, 'Nota agregada al gráfico.', function () { f.texto.value = ''; cargar(true); })(r);
    });
  });

  // ---------- Si le cambian el rol o le quitan el acceso ----------
  // Lo que la persona puede ver se lee al abrir el panel. Si otra persona le cambia el rol, cambia lo
  // que permite su rol o le quita el acceso, el panel abierto quedaría mostrando lo viejo. Por eso se
  // vuelve a preguntar quién es y qué puede, mientras la pestaña está a la vista y al volver a ella.
  // Si cambió el rol o los permisos, se recarga solo; si ya no tiene acceso, vuelve a «Entrar».
  var REVISAR_ROL_CADA = 20000;
  var huellaRol = null;
  var revisandoRol = false;
  function huella(c) { return [c.rol].concat((c.permisos || []).slice().sort()).join('|'); }
  function revisarRol() {
    if (revisandoRol || huellaRol === null) return;
    revisandoRol = true;
    window.CoddvisorSesion.llamar('sitio_estado_ingreso', {}).then(function (r) {
      revisandoRol = false;
      if (r.estado === 401 || r.estado === 403 || (r.estado === 200 && !(r.cuerpo && r.cuerpo.colaborador))) {
        huellaRol = null;
        location.replace('/equipo/entrar/');
        return;
      }
      if (r.estado !== 200 || huella(r.cuerpo) === huellaRol) return;
      huellaRol = null;
      decir('Su rol cambió. Actualizando el panel…');
      setTimeout(function () { location.reload(); }, 1500);
    });
  }
  setInterval(function () { if (document.visibilityState === 'visible') revisarRol(); }, REVISAR_ROL_CADA);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') revisarRol(); });

  // ---------- Al abrir ----------
  // Primero se revisa quién entró y qué puede hacer; las pestañas aparecen según su rol.
  window.CoddvisorSesion.llamar('sitio_estado_ingreso', {}).then(function (r) {
    if (r.estado !== 200) {
      if (r.estado === 0) { decir(mensajeError(r)); return; }
      location.replace('/equipo/entrar/');
      return;
    }
    if (!r.cuerpo.colaborador) { location.replace('/equipo/entrar/'); return; }
    estado.yo = r.cuerpo;
    // La sesión es de alguien del equipo: recién ahora se muestra quién entró.
    $('[data-quien-caja]').hidden = false;
    estado.permisos = r.cuerpo.permisos || [];
    huellaRol = huella(r.cuerpo);
    $$('[data-pestana]').forEach(function (b) { b.hidden = !puede(PESTANAS[b.dataset.pestana]); });
    $('[data-quien]').textContent = r.cuerpo.nombre + ' (' + r.cuerpo.rol_nombre + ')';
    // Cuántas hojas del libro esperan respuesta, en la pestaña, aunque no esté abierta: el plazo corre.
    if (puede('atender_reclamos') && window.CoddvisorReclamaciones) window.CoddvisorReclamaciones.cargar(true);
    var pedida = location.hash.slice(1);
    if (puede('ver_analisis')) cargar().then(function () { abrir(PESTANAS[pedida] ? pedida : 'analisis'); });
    else { decir(''); abrir(PESTANAS[pedida] ? pedida : 'equipo'); }
  });
})();
