/* Coddvisor ERP, maqueta: la tienda arma sus etiquetas (propuesta, EX-28).
   Lo pidió la fundadora el 9-dic-2026: «Las etiquetas que se usan para las prendas también deben ser configurables,
   es decir colocar como quieren que se vea, quitar cosas o agregar, el tamaño, etc.»
   Un diseño de etiqueta tiene nombre, tamaño, qué lleva, en qué orden y cómo se ve cada cosa. La tienda guarda varios
   y en «Etiquetas» (tienda.js) elige con cuál imprime. Aquí están los datos, el dibujo de una etiqueta a partir de un
   diseño y una prenda, y la pantalla de un diseño («etiqueta-<id>»). Esa pantalla es hija de «Etiquetas» (EX-22): el
   menú sigue marcando «Etiquetas», no tiene fila propia ni tarjeta en Ajustes, y el buscador la encuentra por otras
   palabras y muestra «Etiquetas».
   Elegir con cuál se imprime e imprimir: quien entra a «Etiquetas». Cambiar, crear o eliminar un diseño pide el permiso
   de crear modelos y precios. Nada se borra: un diseño eliminado queda guardado con su estado.
   Lo que puede variar vive abajo, en MAQUETA. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;
  var PROPUESTA = ' <span class="etiqueta">Propuesta</span>';
  var RUTA = /^etiqueta-(.+)$/;

  /* ---------- Los datos que pueden variar ---------- */
  Object.assign(D, {
    /* Lo que una etiqueta puede llevar. «t»: cómo se llama para la persona. «corto»: cómo se nombra en un resumen.
       «de»: de dónde sale su valor (lo resuelve VALORES, abajo). «letra» y «negrita»: cómo viene de fábrica.
       «sinLetra»: su letra no se elige (los números del código de barras tienen un solo tamaño).
       «renglon»: cambia con cada prenda y va en un solo renglón; si no entra, se corta con puntos suspensivos y no
       empuja lo demás fuera de la etiqueta. Lo que es igual en todas las etiquetas (su tienda, su texto) baja de renglón.
       El orden de esta lista es el lugar que toma cada cosa cuando se agrega */
    camposEtiqueta: [
      { id: 'tienda', t: 'El nombre de su tienda', corto: 'nombre de su tienda', de: 'negocio', letra: 'chica' },
      { id: 'nombre', t: 'El nombre del producto', corto: 'nombre del producto', de: 'producto', letra: 'mediana', renglon: true },
      { id: 'categoria', t: 'La categoría', corto: 'categoría', de: 'categoria', letra: 'chica', renglon: true },
      { id: 'variante', t: 'La talla y el color', corto: 'talla y color', de: 'variante', letra: 'chica', renglon: true },
      { id: 'codigo', t: 'El código del producto', corto: 'código del producto', de: 'codigo', letra: 'chica', renglon: true },
      { id: 'precio', t: 'El precio', corto: 'precio', de: 'precio', letra: 'grande', negrita: true, renglon: true },
      { id: 'barras', t: 'El código de barras con sus números', corto: 'código de barras', de: 'barras', letra: 'chica', sinLetra: true },
      { id: 'texto', t: 'Un texto suyo', corto: 'un texto suyo', de: 'texto', letra: 'chica' }
    ],
    // Los tamaños de letra de una etiqueta, en milímetros de alto
    letrasEtiqueta: [{ id: 'chica', t: 'Chica', mm: 2 }, { id: 'mediana', t: 'Mediana', mm: 2.4 }, { id: 'grande', t: 'Grande', mm: 3.2 }],
    alineacionesEtiqueta: [{ id: 'izquierda', t: 'A la izquierda', frase: 'a la izquierda' }, { id: 'centro', t: 'Al centro', frase: 'al centro' }],
    /* Los diseños de fábrica: uno por cada tamaño de D.tamanosEtiqueta (tienda.js), con lo que la etiqueta llevaba
       hasta hoy. «lleva»: lo que lleva, en su orden. La tienda nace con ellos e imprime con el primero */
    disenosEtiqueta: [
      { id: 'colgar', nombre: 'Para colgar', tam: 'chica', lleva: ['nombre', 'variante', 'precio', 'barras'], alinea: 'izquierda' },
      { id: 'adhesiva', nombre: 'Adhesiva', tam: 'mediana', lleva: ['nombre', 'variante', 'precio', 'barras'], alinea: 'izquierda' },
      { id: 'calzado', nombre: 'Caja de calzado', tam: 'calzado', lleva: ['nombre', 'variante', 'precio', 'barras'], alinea: 'izquierda' }
    ],
    /* Los límites. El ancho y el alto de un tamaño propio, en milímetros: lo que imprime una impresora de etiquetas
       de mostrador. «nombreLargo» y «textoLargo»: cuántas letras. «disenos»: cuántos diseños guarda una tienda */
    limitesEtiqueta: { anchoMin: 20, anchoMax: 110, altoMin: 10, altoMax: 150, nombreLargo: 30, textoLargo: 60, disenos: 8 },
    // El margen de una etiqueta y el aire entre sus renglones, en milímetros
    margenesEtiqueta: { arriba: 1.6, lado: 2, entre: 0.4 },
    /* El código de barras, en milímetros. «ancho» y «alto»: lo mínimo que mide para que la lectora lo lea; si no
       entra, la pantalla lo dice. «altoMax»: lo más que crecen sus barras. «numeros»: el alto de sus números */
    barrasEtiqueta: { ancho: 25, alto: 3, altoMax: 13, numeros: 1.8 },
    // Cómo se llama un diseño recién creado, hasta que la tienda le pone su nombre
    disenoNuevoEtiqueta: 'Mi etiqueta'
  });

  /* ---------- Ayudas ---------- */
  function campoDef(id) { return D.camposEtiqueta.find(function (c) { return c.id === id; }); }
  function letraDef(id) { return D.letrasEtiqueta.find(function (l) { return l.id === id; }) || D.letrasEtiqueta[0]; }
  function tamDef(id) { return D.tamanosEtiqueta.find(function (t) { return t.id === id; }); }
  function alineaDef(id) { return D.alineacionesEtiqueta.find(function (a) { return a.id === id; }) || D.alineacionesEtiqueta[0]; }
  function fabricaDef(id) { return D.disenosEtiqueta.find(function (f) { return f.id === id; }); }
  function campoEn(d, id) { return d.campos.find(function (c) { return c.id === id; }); }
  function medidaTxt(x) { return C.numero(x.ancho) + ' × ' + C.numero(x.alto) + ' mm'; }
  function enLista(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0] || ''; }
  function vivo(d) { return d.estado !== 'eliminado'; }
  // Lo que no se ve y llega al pegar un texto (los espacios de ancho cero y sus parientes): un nombre no lo guarda,
  // para que dos diseños no se vean con el mismo nombre
  var INVISIBLES = /[\u200b-\u200d\u2060\ufeff]/g;
  function nombreLimpio(t) { return String(t == null ? '' : t).replace(INVISIBLES, '').replace(/\s+/g, ' ').trim(); }
  function mismoNombre(a, b) { return C.norm(nombreLimpio(a)) === C.norm(nombreLimpio(b)); }

  /* ---------- Lo guardado: los diseños de la tienda y con cuál imprime ----------
     E.tienda.etiquetas = { items, disenos, usa, sig }. Un diseño: { id, nombre, tam, ancho, alto, campos, texto,
     alinea, fabrica, estado }. «tam»: un tamaño de D.tamanosEtiqueta u «otro»; el ancho y el alto se guardan siempre.
     «campos»: todas las cosas, en su orden, cada una con { id, on, letra, negrita }. «fabrica»: de qué diseño de
     fábrica nació, o nada si lo creó la tienda. */
  // Las cosas de un diseño: lo que lleva, en su orden; lo demás queda apagado, en el lugar que le toca
  function camposDe(lleva) {
    var todos = D.camposEtiqueta.map(function (c) { return c.id; });
    var orden = lleva.filter(function (id) { return todos.indexOf(id) >= 0; }), k = 0;
    return todos.map(function (id) {
      var on = orden.indexOf(id) >= 0, def = campoDef(on ? orden[k++] : id);
      return { id: def.id, on: on, letra: def.letra, negrita: !!def.negrita };
    });
  }
  function deFabrica(f) {
    var t = tamDef(f.tam) || D.tamanosEtiqueta[0];
    return { id: f.id, nombre: f.nombre, tam: t.id, ancho: t.ancho, alto: t.alto, campos: camposDe(f.lleva), texto: '', alinea: alineaDef(f.alinea).id, fabrica: f.id, estado: 'activo' };
  }
  // Un diseño guardado antes sigue sirviendo si los datos cambian: suma la cosa nueva, apagada, y suelta la que ya no existe
  function completar(d) {
    var antes = JSON.stringify(d), t = tamDef(d.tam);
    d.campos = (d.campos || []).filter(function (c) { return !!campoDef(c.id); });
    D.camposEtiqueta.forEach(function (def) { if (!campoEn(d, def.id)) d.campos.push({ id: def.id, on: false, letra: def.letra, negrita: !!def.negrita }); });
    if (t) { d.ancho = t.ancho; d.alto = t.alto; }
    else {
      d.tam = 'otro';
      if (!(+d.ancho > 0) || !(+d.alto > 0)) { d.ancho = D.tamanosEtiqueta[0].ancho; d.alto = D.tamanosEtiqueta[0].alto; }
    }
    d.alinea = alineaDef(d.alinea).id;
    d.texto = d.texto || '';
    d.estado = d.estado || 'activo';
    return JSON.stringify(d) !== antes;
  }
  // Lo que la tienda tenía marcado en «Qué lleva, además del nombre», y la cosa que hoy le corresponde
  var DE_ANTES = { variante: 'variante', precio: 'precio', codigo: 'barras' };
  function alDia(s) {
    var cambio = false;
    if (!s.items) s.items = [];
    if (!Array.isArray(s.disenos) || !s.disenos.length) {
      s.disenos = D.disenosEtiqueta.map(deFabrica);
      // Una tienda que ya imprimía conserva lo que eligió: su tamaño y lo que tenía marcado pasan al diseño de ese tamaño
      var suyo = s.disenos.find(function (d) { return d.tam === s.tam; }) || s.disenos[0];
      Object.keys(s.lleva || {}).forEach(function (k) { var c = DE_ANTES[k] && campoEn(suyo, DE_ANTES[k]); if (c) c.on = !!s.lleva[k]; });
      s.usa = suyo.id; s.sig = 1; cambio = true;
    }
    // Lo de antes ya pasó a sus diseños: no se guarda dos veces
    if ('tam' in s || 'lleva' in s) { delete s.tam; delete s.lleva; cambio = true; }
    s.disenos.forEach(function (d) { if (completar(d)) cambio = true; });
    // Siempre hay al menos un diseño, y se imprime con uno que la tienda tiene
    var vivos = s.disenos.filter(vivo);
    if (!vivos.length) { s.disenos[0].estado = 'activo'; vivos = [s.disenos[0]]; cambio = true; }
    if (!vivos.some(function (d) { return d.id === s.usa; })) { s.usa = vivos[0].id; cambio = true; }
    if (cambio) C.guardar();
    return s;
  }
  function S() {
    var t = C.tienda ? C.tienda() : null;
    if (!t) return null;
    if (!t.etiquetas) t.etiquetas = { items: [] };
    return alDia(t.etiquetas);
  }
  C.etiquetasAlDia = S;
  var cargar0 = C.cargar;
  C.cargar = function () { var r = cargar0.apply(this, arguments); S(); return r; };
  var reiniciar0 = C.reiniciar;
  C.reiniciar = function () { var antes = reiniciar0.apply(this, arguments); S(); return antes; };

  function activos() { return S().disenos.filter(vivo); }
  function disenoDe(id) { return S().disenos.find(function (d) { return d.id === id && vivo(d); }) || null; }
  // El diseño de la pantalla que se ve: lo dice la ruta
  function disenoActual() { var m = C.actual().match(RUTA); return m && S() ? disenoDe(m[1]) : null; }
  function puede() { return C.puedeAccion('etq-crear'); }
  function niega() { C.aviso('Esto no está en su rol. ' + C.textoSinPermiso(D.permisosAcciones['etq-crear']), { icono: 'lock' }); return false; }
  // Con qué se imprime hoy, para quien lo nombre (el aviso de imprimir)
  C.etiquetaEnUso = function () { var s = S(), d = disenoDe(s.usa); return { id: d.id, nombre: d.nombre, medida: medidaTxt(d) }; };

  /* ---------- La etiqueta: de un diseño y una prenda a lo que se imprime ---------- */
  // De dónde sale cada cosa. «m»: la prenda ({ p, clave }). «d»: el diseño
  var VALORES = {
    negocio: function () { return C.negocio().nombre; },
    producto: function (m) { return m.p.nombre; },
    categoria: function (m) { return C.categoria(m.p.cat).nombre; },
    variante: function (m) { return m.clave ? C.etiquetaVariante(m.p, m.clave) : ''; },
    codigo: function (m) { return m.p.codigo; },
    precio: function (m) { return C.soles(C.precioVar(m.p, m.clave)); },
    barras: function (m) { return C.barras(m.p, m.clave); },
    texto: function (m, d) { return String(d.texto || '').trim(); }
  };
  // La prenda de muestra: la primera de la lista por imprimir o, si la lista está vacía, el primer producto
  function muestra() {
    var it = S().items[0], p = (it && C.producto(it.p)) || C.E.productos[0];
    var clave = it && it.cant ? Object.keys(it.cant).find(function (k) { return +it.cant[k] > 0; }) : null;
    return { p: p, clave: clave || C.variantes(p)[0].clave, deLista: !!it };
  }
  // Lo que un diseño lleva de verdad: lo prendido que tiene algo que decir (un texto suyo vacío todavía no sale)
  function llevados(d, m) {
    return d.campos.filter(function (c) { return c.on; }).map(function (c) {
      var def = campoDef(c.id);
      return { c: c, def: def, valor: VALORES[def.de](m, d) };
    }).filter(function (x) { return !!x.valor; });
  }
  /* La etiqueta de una prenda con un diseño. La medida va en milímetros y el estilo la pasa a la pantalla
     (estilo.css, «.etq»): lo mismo dibuja la vista previa de «Etiquetas» y la del diseño */
  C.etiquetaHTML = function (d, m) {
    m = m || muestra();
    var M = D.margenesEtiqueta, B = D.barrasEtiqueta;
    var medidas = { ancho: d.ancho, alto: d.alto, margen: M.arriba, lado: M.lado, entre: M.entre, 'barras-ancho': B.ancho, 'barras-alto': B.alto, 'barras-max': B.altoMax, 'barras-numeros': B.numeros };
    return '<div class="etq etq--' + e(d.alinea) + '" style="' + Object.keys(medidas).map(function (k) { return '--etq-' + k + ':' + (+medidas[k]); }).join(';') +
        '" role="img" aria-label="Etiqueta de ' + e(m.p.nombre) + '">' +
      llevados(d, m).map(function (x) {
        if (x.def.de === 'barras') return '<span class="etq__campo etq__barras" data-campo="' + e(x.c.id) + '">' + C.barrasSVG(x.valor) + '<span class="mono">' + e(x.valor) + '</span></span>';
        return '<span class="etq__campo' + (x.c.negrita ? ' etq__campo--negrita' : '') + (x.def.renglon ? ' etq__campo--renglon' : '') + '" data-campo="' + e(x.c.id) +
          '" style="--etq-letra:' + (+letraDef(x.c.letra).mm) + '">' + e(x.valor) + '</span>';
      }).join('') + '</div>';
  };
  // En «Etiquetas»: la etiqueta con que se imprime hoy, con la prenda de muestra
  C.etiquetaMuestra = function () { var s = S(); return C.etiquetaHTML(disenoDe(s.usa)); };

  /* La vista previa es la etiqueta: a escala. Si a esa escala no entra en su caja, se achica entera y conserva su
     proporción: nunca sale cortada ni deformada. «alto»: el alto que la caja le deja, si lo limita.
     Devuelve si lo que lleva entra en su tamaño (se mide a escala, antes de achicarla) y si hubo que achicarla. */
  function ajustar(caja, alto) {
    var x = caja && caja.querySelector('.etq');
    if (!x || !caja.offsetParent) return { entra: true, achicada: false };
    x.style.zoom = 1;
    var cs = getComputedStyle(caja), ancho = caja.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var w = x.offsetWidth, h = x.offsetHeight;
    var entra = x.scrollHeight <= x.clientHeight + 1 && x.scrollWidth <= x.clientWidth + 1 &&
      !Array.prototype.some.call(x.querySelectorAll('.etq__campo'), function (y) { return y.scrollWidth > y.clientWidth + 1; });
    var z = Math.min(1, ancho / w, alto ? alto / h : 1);
    x.style.zoom = z < 1 ? Math.floor(z * 1000) / 1000 : '';
    return { entra: entra, achicada: z < 1 };
  }
  // Son medidas de pantalla, no del negocio: el aire bajo la vista previa y lo menos y lo más que se le deja de alto
  var AIRE = 24, ALTO_MIN = 160, ALTO_EN_LISTA = 280;
  var mira = null, miraDe = null, ajuste = null;
  // Al cambiar el tamaño de la ventana, o al llegar la letra, la etiqueta se vuelve a medir
  function vigilar(fn) {
    var cont = document.getElementById('contenido');
    ajuste = fn;
    if (!window.ResizeObserver || !cont || miraDe === cont) return;
    if (mira) mira.disconnect();
    mira = new ResizeObserver(function () { if (ajuste) ajuste(); });
    mira.observe(cont); miraDe = cont;
    C.alSalir = function () { if (mira) { mira.disconnect(); mira = null; miraDe = null; } ajuste = null; };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (ajuste) ajuste(); });
  }
  function ajustarLista() { ajustar(document.querySelector('#contenido .et-previa'), ALTO_EN_LISTA); }
  // Con muchos diseños la lista se desliza por dentro (estilo.css, «.et-disenos»): el elegido queda a la vista
  function verElegido() {
    var lista = document.querySelector('#contenido .et-disenos'), x = lista && lista.querySelector('[aria-checked="true"]');
    if (!x || lista.scrollHeight <= lista.clientHeight + 1) return;
    var r = x.getBoundingClientRect(), rl = lista.getBoundingClientRect();
    if (r.top < rl.top || r.bottom > rl.bottom) lista.scrollTop += (r.top + r.height / 2) - (rl.top + rl.height / 2);
  }
  // En «Etiquetas» (tienda.js): al montar la pantalla y cada vez que vuelve a dibujar la etiqueta de muestra
  C.etiquetasAjustar = function () {
    var alMontar = miraDe !== document.getElementById('contenido');
    ajustarLista(); vigilar(ajustarLista);
    if (alMontar) verElegido();
  };
  function pintarMuestra() {
    var caja = document.querySelector('#contenido .et-previa');
    if (caja) { caja.innerHTML = C.etiquetaMuestra(); ajustarLista(); }
  }

  /* ---------- «Etiquetas»: con qué etiqueta se imprime ---------- */
  // En corto, lo que lleva un diseño: «Lleva nombre del producto, talla y color, precio y código de barras.»
  function llevaTxt(d) {
    var l = d.campos.filter(function (c) { return c.on && (campoDef(c.id).de !== 'texto' || String(d.texto || '').trim()); }).map(function (c) { return campoDef(c.id).corto; });
    return l.length ? 'Lleva ' + enLista(l) + '.' : 'Todavía no lleva nada.';
  }
  function topeTxt() { return 'Tiene ' + C.cuenta(D.limitesEtiqueta.disenos, 'diseño', 'diseños') + ', que es lo más que se guarda. Para crear otro, elimine uno.'; }
  /* La lista de diseños de la tienda, cada uno con su nombre, su tamaño y lo que lleva. La elige quien entra a
     «Etiquetas». Quien tiene el permiso ve además cómo cambiar el diseño elegido y cómo crear uno; a quien no lo
     tiene no se le ofrece (EX-22) */
  C.etiquetasCon = function () {
    var s = S(), lista = activos(), p = puede(), lleno = lista.length >= D.limitesEtiqueta.disenos;
    return '<div class="campo"><span class="campo__rotulo"><span id="et-con-rot">Con qué etiqueta</span>' + PROPUESTA + '</span>' +
      '<div class="opciones opciones-lista et-disenos" role="radiogroup" aria-labelledby="et-con-rot">' + lista.map(function (d) {
        return '<button class="opcion opcion-alta" role="radio" aria-checked="' + (d.id === s.usa) + '" data-accion="et-diseno" data-id="' + e(d.id) + '">' +
          '<span class="et-diseno__texto"><span><b class="peso">' + e(d.nombre) + '</b> <span class="suave chico">' + e(medidaTxt(d)) + '</span></span>' +
          '<span class="suave chico">' + e(llevaTxt(d)) + '</span></span></button>';
      }).join('') + '</div>' +
      (p ? '<div class="chips et-disenos__pie"><a class="enlace chico" id="et-cambiar" href="#etiqueta-' + e(s.usa) + '">' + C.ic('pencil', 'ic-16') + 'Cambiar este diseño</a>' +
          (lleno ? '' : '<button class="enlace chico" data-accion="etq-crear">' + C.ic('plus', 'ic-16') + 'Crear un diseño</button>') + '</div>' +
          (lleno ? '<p class="suave chico" id="et-tope">' + e(topeTxt()) + '</p>' : '')
        : '') + '</div>';
  };

  /* ---------- La pantalla de un diseño ---------- */
  var antesTexto = null;   // mientras se escribe el texto suyo: { antes: la foto de antes de empezar, id: de qué diseño }
  function resumen(d) { return medidaTxt(d) + '. ' + llevaTxt(d); }
  // Lo que se compara para saber si un diseño de fábrica sigue como vino
  function plano(d) { return JSON.stringify([d.nombre, d.tam, d.ancho, d.alto, d.alinea, d.texto || '', d.campos.map(function (c) { return [c.id, !!c.on, c.letra, !!c.negrita]; })]); }
  // Como volvería hoy de fábrica: su nombre de fábrica vuelve solo si ningún otro diseño lo tomó
  function comoDeFabrica(d) {
    var f = fabricaDef(d.fabrica);
    if (!f) return null;
    var n = deFabrica(f);
    if (activos().some(function (x) { return x.id !== d.id && mismoNombre(x.nombre, n.nombre); })) n.nombre = d.nombre;
    return n;
  }
  // Queda algo por volver: lo miran el botón y la acción
  function distinto(d) { var n = comoDeFabrica(d); return !!n && plano(d) !== plano(n); }
  function grupo(titulo, html, id) {
    return '<section class="tarjeta-plana pe-grupo"' + (id ? ' id="' + id + '"' : '') + '><div class="pe-grupo__enc"><h2>' + e(titulo) + '</h2></div>' + html + '</section>';
  }
  // «oculto»: el rótulo lo lee el lector de pantalla y no se ve, porque el título del grupo ya lo dice
  function campo(id, rotulo, control, nota, oculto) {
    return '<div class="campo"><label' + (oculto ? ' class="oculto"' : '') + ' for="' + id + '">' + e(rotulo) + '</label>' + control +
      (nota ? '<p class="campo__nota">' + nota + '</p>' : '') + '<div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div></div>';
  }
  function errorEn(id, txt) {
    var c = document.getElementById(id), m = document.getElementById(id + '-msg');
    if (c) c.setAttribute('aria-invalid', String(!!txt));
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    return !!txt;
  }
  function opcionTam(id, t, d, elegido) {
    return '<button class="opcion" role="radio" id="etq-tam-' + e(id) + '" aria-checked="' + elegido + '" data-accion="etq-tam" data-id="' + e(id) + '">' +
      '<span><b class="peso">' + e(t) + '</b> <span class="suave chico">' + e(d) + '</span></span></button>';
  }
  function medidaHTML(d, cual, rotulo) {
    var L = D.limitesEtiqueta;
    return campo('etq-' + cual, rotulo, '<input class="control" id="etq-' + cual + '" inputmode="decimal" autocomplete="off" data-cambio="etq-medida" data-id="' + cual + '" value="' + e(String(d[cual])) + '">',
      'De ' + C.numero(L[cual + 'Min']) + ' a ' + C.numero(L[cual + 'Max']) + '.');
  }
  // Una cosa de la etiqueta: se prende o se apaga; prendida, sube y baja con sus botones y se le elige la letra
  function filaCampo(d, c, puestos) {
    var def = campoDef(c.id), nombre = C.enFrase(def.t), i = puestos.indexOf(c), L = D.limitesEtiqueta;
    var plazo = C.regla('plazo-cambios');
    return '<div class="etq-fila"><div class="fila-ajuste fila-interruptor"><span class="fila-ajuste__texto"><b>' + e(def.t) + '</b></span><span class="fila-ajuste__fin">' +
        (c.on ? '<span class="mover etq-mover">' +
            '<button id="etq-sube-' + e(c.id) + '" data-accion="etq-mover" data-id="' + e(c.id) + '" data-d="-1" aria-label="Subir ' + e(nombre) + '"' + (i === 0 ? ' disabled' : '') + '>' + C.ic('chevron-up') + '</button>' +
            '<button id="etq-baja-' + e(c.id) + '" data-accion="etq-mover" data-id="' + e(c.id) + '" data-d="1" aria-label="Bajar ' + e(nombre) + '"' + (i === puestos.length - 1 ? ' disabled' : '') + '>' + C.ic('chevron-down') + '</button></span>' : '') +
        '<label class="interruptor"><input type="checkbox" id="etq-on-' + e(c.id) + '" data-cambio="etq-campo" data-id="' + e(c.id) + '"' + (c.on ? ' checked' : '') + ' aria-label="' + e(def.t) + '"><span class="pista"></span></label>' +
      '</span></div>' +
      (c.on && def.de === 'texto' ? '<div class="etq-suyo">' +
          campo('etq-texto', 'Su texto', '<input class="control" id="etq-texto" autocomplete="off" maxlength="' + L.textoLargo + '" data-entrada="etq-texto-escribe" data-cambio="etq-texto"' +
            ' placeholder="Por ejemplo: Cambios hasta ' + e(C.cuenta(plazo, 'día', 'días')) + ' con su boleta" value="' + e(d.texto) + '">', '', true) +
          '<p class="campo__nota" id="etq-texto-nota"' + (String(d.texto || '').trim() ? ' hidden' : '') + '>Mientras no escriba su texto, la etiqueta no lo lleva.</p></div>' : '') +
      (c.on && !def.sinLetra ? '<div class="etq-como">' +
          '<div class="segmento" role="group" aria-label="Tamaño de la letra de ' + e(nombre) + '">' + D.letrasEtiqueta.map(function (l) {
            return '<button id="etq-letra-' + e(c.id) + '-' + e(l.id) + '" aria-pressed="' + (c.letra === l.id) + '" data-accion="etq-letra" data-id="' + e(c.id) + '" data-letra="' + e(l.id) + '">' + e(l.t) + '</button>';
          }).join('') + '</div>' +
          '<button class="chip" id="etq-negrita-' + e(c.id) + '" aria-pressed="' + !!c.negrita + '" data-accion="etq-negrita" data-id="' + e(c.id) + '" aria-label="Negrita en ' + e(nombre) + '">Negrita</button></div>' : '') +
      // Sin código de barras no se bloquea: se dice lo que pasa, ahí mismo
      (!c.on && def.de === 'barras' ? '<p class="aviso info" id="etq-sin-barras">' + C.ic('info', 'ic-16') +
        '<span>Sin el código de barras, la caja no puede leer esta etiqueta con la lectora. La prenda se busca por su nombre.</span></p>' : '') +
    '</div>';
  }
  function opcionesHTML(d) {
    var s = S(), L = D.limitesEtiqueta, puestos = d.campos.filter(function (c) { return c.on; });
    return grupo('El nombre', campo('etq-nombre', 'El nombre de este diseño',
        '<input class="control" id="etq-nombre" autocomplete="off" maxlength="' + L.nombreLargo + '" data-cambio="etq-nombre" value="' + e(d.nombre) + '">', '', true)) +
      grupo('El tamaño', '<div class="opciones opciones-lista" role="radiogroup" aria-label="El tamaño">' +
          D.tamanosEtiqueta.map(function (t) { return opcionTam(t.id, t.t, t.d, d.tam === t.id); }).join('') +
          opcionTam('otro', 'Otro tamaño', 'usted pone el ancho y el alto', d.tam === 'otro') + '</div>' +
        (d.tam === 'otro' ? '<div class="etq-medidas">' + medidaHTML(d, 'ancho', 'Ancho, en milímetros') + medidaHTML(d, 'alto', 'Alto, en milímetros') + '</div>' : '')) +
      grupo('Qué lleva y en qué orden', d.campos.map(function (c) { return filaCampo(d, c, puestos); }).join(''), 'etq-campos') +
      grupo('La alineación', '<div class="segmento" role="group" aria-label="La alineación">' + D.alineacionesEtiqueta.map(function (a) {
        return '<button id="etq-alinea-' + e(a.id) + '" aria-pressed="' + (d.alinea === a.id) + '" data-accion="etq-alinea" data-id="' + e(a.id) + '">' + e(a.t) + '</button>';
      }).join('') + '</div>') +
      // Siempre queda al menos un diseño: el último no ofrece eliminarse y dice por qué
      '<div class="etq-pie">' + (activos().length < 2 ? '<p class="suave chico" id="etq-eliminar-nota">Es su único diseño. Siempre queda al menos uno para imprimir.</p>'
        : '<button class="enlace chico" id="etq-eliminar" data-accion="etq-eliminar"' + (s.usa === d.id ? ' aria-haspopup="menu"' : '') + '>' + C.ic('x', 'ic-16') + 'Eliminar este diseño</button>') + '</div>';
  }
  /* La etiqueta del diseño entra entera en lo que queda de pantalla: en la computadora, debajo de donde empieza la
     vista previa, para verla sin bajar; en el celular, donde va pegada arriba, en una parte del alto, y el resto es
     para las opciones. Ahí mismo se dice si lo que lleva no entra en su tamaño: no bloquea */
  function ajustarDiseno() {
    var caja = document.getElementById('etq-lienzo'), cont = document.getElementById('contenido'), aviso = document.getElementById('etq-no-entra');
    if (!caja || !cont) return;
    var x = caja.querySelector('.etq'), col = caja.parentNode, editor = col.parentNode, cs = getComputedStyle(caja);
    if (!x || !caja.offsetParent) return;
    // Primero, si entra: el aviso ocupa su lugar antes de repartir el alto
    x.style.zoom = 1;
    var entra = ajustar(caja).entra;
    if (aviso) aviso.hidden = entra;
    var parte = parseFloat(getComputedStyle(col).getPropertyValue('--etq-parte')), alto;
    if (parte) alto = cont.clientHeight * parte;
    else {
      var arriba = editor.getBoundingClientRect().top - cont.getBoundingClientRect().top + cont.scrollTop + (caja.getBoundingClientRect().top - col.getBoundingClientRect().top);
      alto = cont.clientHeight - arriba - AIRE - (aviso && !entra ? aviso.offsetHeight + AIRE / 2 : 0);
    }
    var r = ajustar(caja, Math.max(ALTO_MIN, alto) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
    var nota = document.getElementById('etq-nota');
    if (nota) nota.textContent = (muestra().deLista ? 'Con la primera prenda de su lista' : 'Con una prenda de ejemplo') + (r.achicada ? ', achicada para verla entera' : '');
  }
  // Solo la etiqueta y lo que la resume: los controles no se tocan y no pierden el foco
  function refrescar() {
    var d = disenoActual(), caja = document.getElementById('etq-vista');
    if (!d || !caja) { repintar(); return; }
    caja.innerHTML = C.etiquetaHTML(d);
    ajustarDiseno();
    var r = document.getElementById('etq-resumen'), b = document.querySelector('#contenido [data-accion="etq-fabrica"]'), h = document.querySelector('#contenido h1');
    if (r) r.textContent = resumen(d);
    if (b) b.disabled = !distinto(d);
    if (h && h.textContent !== d.nombre) { h.textContent = d.nombre; document.title = 'Coddvisor | ' + d.nombre; }
  }
  // Las opciones se vuelven a dibujar sin mover la pantalla, y el foco vuelve al control que se tocó (sirve con el teclado)
  function pintarOpciones(foco, siNo) {
    var d = disenoActual(), caja = document.getElementById('etq-op');
    if (!d || !caja) { repintar(); return; }
    caja.innerHTML = opcionesHTML(d);
    refrescar();
    var f = foco && document.getElementById(foco);
    if ((!f || f.disabled) && siNo) f = document.getElementById(siNo);
    if (f && !f.disabled) f.focus({ preventScroll: true });
  }
  function repintar() {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0;
    C.resolver();
    c = document.getElementById('contenido'); if (c) c.scrollTop = y;
  }
  function foto() { var s = S(); return C.copia({ disenos: s.disenos, usa: s.usa, sig: s.sig }); }
  /* «Deshacer» devuelve solo lo que su cambio hizo. «que.diseno»: ese diseño, como estaba. «que.usa»: además, con
     cuál se imprimía. Lo que la persona hizo después en otra parte (elegir otro diseño en «Etiquetas») se queda */
  function volver(antes, que) {
    var s = S(), era = antes.disenos.find(function (x) { return x.id === que.diseno; });
    var i = s.disenos.findIndex(function (x) { return x.id === que.diseno; });
    if (era && i >= 0) s.disenos[i] = C.copia(era);
    if (que.usa) s.usa = antes.usa;
    antesTexto = null;
    C.guardar(); repintar();
  }
  /* Hace un cambio en un diseño: se guarda al momento y el aviso ofrece deshacerlo (EX-11). «o.suave»: solo se
     vuelve a dibujar la etiqueta. «o.antes»: la foto de antes, si el cambio ya se venía viendo. «o.foco» y
     «o.siNo»: el control que conserva el foco y, si quedó quieto, el que lo recibe */
  function cambiar(texto, icono, fn, o) {
    o = o || {};
    if (!puede()) return niega();
    var antes = o.antes || foto(), de = disenoActual();
    fn();
    C.guardar();
    if (o.suave) refrescar(); else pintarOpciones(o.foco, o.siNo);
    C.aviso(texto + '.', { icono: icono, boton: 'Deshacer', fn: function () { volver(antes, { diseno: de && de.id }); } });
    return true;
  }
  // Un diseño deja de ofrecerse: queda guardado con su estado. «otro»: con cuál se imprime desde ahora, si era el que estaba en uso
  function eliminar(d, otro) {
    var s = S(), antes = foto();
    d.estado = 'eliminado';
    if (otro) s.usa = otro.id;
    C.guardar(); C.ir('etiquetas');
    C.aviso('Eliminó el diseño «' + d.nombre + '».' + (otro ? ' Ahora se imprime con «' + otro.nombre + '».' : ''), { icono: 'x', boton: 'Deshacer', fn: function () { volver(antes, { diseno: d.id, usa: !!otro }); } });
  }
  function nombreLibre() {
    var base = D.disenoNuevoEtiqueta, n = 1, t = base;
    while (activos().some(function (d) { return mismoNombre(d.nombre, t); })) t = base + ' ' + (++n);
    return t;
  }
  // El texto suyo como queda guardado: sin espacios de más y hasta su largo
  function textoLimpio(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, D.limitesEtiqueta.textoLargo); }
  /* Lo escrito en «Un texto suyo» queda guardado, con su aviso y su «Deshacer». Pasa al confirmar el campo y también
     al salir de la pantalla sin confirmarlo: en el celular nadie sale del campo antes de tocar atrás.
     «dibuja»: la pantalla del diseño sigue a la vista y su etiqueta se vuelve a dibujar */
  function guardarTexto(d, valor, dibuja) {
    var p = antesTexto;
    antesTexto = null;
    var antes = (p && p.id === d.id && p.antes) || foto();
    var v = textoLimpio(valor), era = (antes.disenos.find(function (x) { return x.id === d.id; }) || {}).texto || '';
    d.texto = v;
    C.guardar();
    if (dibuja) refrescar();
    if (v !== era) C.aviso(d.nombre + ': ' + (v ? 'nuevo texto suyo' : 'sin texto suyo') + '.', { icono: 'pencil', boton: 'Deshacer', fn: function () { volver(antes, { diseno: d.id }); } });
    return v;
  }
  // Si quedó un texto suyo a medio escribir, se guarda. Lo llama la pantalla del diseño al salir y al dibujarse
  function textoAlSalir() {
    var p = antesTexto, d = p && disenoDe(p.id);
    if (!d) { antesTexto = null; return; }
    guardarTexto(d, d.texto, false);
  }
  // Lo que la persona escribe como medida: «45», «40,5», «25 mm». Nada si no es un número
  function leerMm(t) {
    var m = String(t == null ? '' : t).trim().toLowerCase().match(/^(-?\d+(?:[.,]\d+)?)\s*(?:mm|mil[ií]metros?)?\.?$/);
    return m ? Math.round(parseFloat(m[1].replace(',', '.')) * 10) / 10 : null;
  }

  /* Un diseño: a un lado sus opciones (el nombre, el tamaño, qué lleva y en qué orden, y la alineación) y al otro
     la etiqueta, a escala, que cambia al instante. Cada cambio se guarda solo y se deshace desde el aviso.
     Propuesta: no está en las olas 0 a 4. */
  C.ruta(RUTA, function (id) {
    var s = S(), d = s && disenoDe(id);
    if (!d) { C.rutas['no-existe'](); return; }
    textoAlSalir();
    var enUso = s.usa === d.id;
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['etiquetas', 'Etiquetas'], titulo: d.nombre,
        bajada: '<span id="etq-resumen">' + e(resumen(d)) + '</span>' +
          (enUso ? ' <span class="etiqueta ok etq-marca" id="etq-en-uso">' + C.ic('check', 'ic-16') + 'Con este diseño se imprime</span>' : '') +
          ' <span class="etiqueta etq-marca">Propuesta</span>',
        // Un solo botón ámbar (EX-10): usar este diseño, que no sale en el que ya está en uso
        acciones: (d.fabrica ? '<button class="btn btn-2" data-accion="etq-fabrica"' + (distinto(d) ? '' : ' disabled') + '>' + C.ic('undo') + 'Volver a como viene de fábrica</button>' : '') +
          (enUso ? '' : '<button class="btn btn-principal" data-accion="etq-usar">' + C.ic('check') + 'Usar este diseño</button>') }) +
      '<div class="etq-editor">' +
        '<div class="etq-editor__op" id="etq-op">' + opcionesHTML(d) + '</div>' +
        '<div class="etq-editor__vista">' +
          '<div class="pe-vista__enc"><span class="rotulo">Vista previa</span><span class="suave chico" id="etq-nota"></span></div>' +
          '<div class="etq-lienzo" id="etq-lienzo"><div id="etq-vista">' + C.etiquetaHTML(d) + '</div></div>' +
          '<p class="aviso" id="etq-no-entra" role="status" hidden>' + C.ic('alert', 'ic-16') + '<span>No entra todo en este tamaño. Quite algo, achique la letra o elija un tamaño más grande.</span></p>' +
        '</div>' +
      '</div></div>';
    C.pantalla({ titulo: d.nombre, activo: 'etiquetas', html: html, alMontar: function () {
      ajustarDiseno(); vigilar(ajustarDiseno);
      // Al salir de esta pantalla, el texto suyo a medio escribir queda guardado
      var salir = C.alSalir;
      C.alSalir = function () { if (salir) salir(); textoAlSalir(); };
    } });
  });

  Object.assign(C.acciones, {
    // En «Etiquetas»: con cuál se imprime. Lo elige quien entra a la pantalla
    'et-diseno': function (el) {
      var s = S(), d = s && disenoDe(el.dataset.id);
      if (!d || s.usa === d.id) return;
      s.usa = d.id; C.guardar();
      document.querySelectorAll('#contenido [data-accion="et-diseno"]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.id === d.id)); });
      var a = document.getElementById('et-cambiar');
      if (a) a.setAttribute('href', '#etiqueta-' + d.id);
      pintarMuestra();
    },
    // Un diseño nuevo nace igual al que está en uso, para no empezar de cero. No cambia con cuál se imprime
    'etq-crear': function () {
      if (!puede()) return niega();
      var s = S(), base = disenoDe(s.usa);
      if (activos().length >= D.limitesEtiqueta.disenos) { C.aviso(topeTxt(), { icono: 'info' }); return; }
      var d = Object.assign(C.copia(base), { id: 'd' + (s.sig++), nombre: nombreLibre(), fabrica: null, estado: 'activo' });
      s.disenos.push(d); C.guardar(); C.ir('etiqueta-' + d.id);
      C.aviso('Creó el diseño «' + d.nombre + '», igual a «' + base.nombre + '». Cámbielo a su gusto.', { icono: 'plus', boton: 'Deshacer', fn: function () {
        var s2 = S(), x = s2.disenos.find(function (y) { return y.id === d.id; });
        if (x) x.estado = 'eliminado';
        if (s2.usa === d.id) s2.usa = (disenoDe(base.id) || activos()[0]).id;
        C.guardar(); C.ir('etiquetas');
      } });
    },
    'etq-usar': function () {
      if (!puede()) return niega();
      var s = S(), d = disenoActual();
      if (!d || s.usa === d.id) return;
      var antes = foto();
      s.usa = d.id; C.guardar(); repintar();
      C.aviso('Ahora se imprime con «' + d.nombre + '», de ' + medidaTxt(d) + '.', { icono: 'printer', boton: 'Deshacer', fn: function () { volver(antes, { usa: true }); } });
    },
    // El que está en uso no se elimina sin elegir otro. El último no se elimina
    'etq-eliminar': function (el) {
      if (!puede()) return niega();
      var s = S(), d = disenoActual();
      if (!d) return;
      var otros = activos().filter(function (x) { return x.id !== d.id; });
      if (!otros.length) { C.aviso('Es su único diseño. Siempre queda al menos uno para imprimir.', { icono: 'info' }); return; }
      if (s.usa !== d.id) { eliminar(d, null); return; }
      C.menu(el, [{ titulo: '¿Con cuál imprime ahora?' }].concat(otros.map(function (o) {
        return { t: o.nombre + ', ' + medidaTxt(o), icono: 'tag', fn: function () { eliminar(d, o); } };
      })));
    },
    'etq-fabrica': function () {
      if (!puede()) return niega();
      var d = disenoActual(), n = d && comoDeFabrica(d);
      if (!n || !distinto(d)) return;
      var antes = foto();
      Object.assign(d, n);
      C.guardar(); repintar();
      C.aviso('El diseño «' + d.nombre + '» volvió a como viene de fábrica.', { icono: 'undo', boton: 'Deshacer', fn: function () { volver(antes, { diseno: d.id }); } });
    },
    'etq-nombre': function (el) {
      if (!puede()) return niega();
      var d = disenoActual(), L = D.limitesEtiqueta;
      if (!d) return;
      var v = nombreLimpio(el.value), era = d.nombre;
      if (!v) return errorEn('etq-nombre', 'Póngale un nombre a este diseño.');
      if (v.length > L.nombreLargo) return errorEn('etq-nombre', 'El nombre va hasta ' + C.numero(L.nombreLargo) + ' letras.');
      if (activos().some(function (x) { return x.id !== d.id && mismoNombre(x.nombre, v); })) return errorEn('etq-nombre', 'Ya tiene un diseño con ese nombre. Póngale otro.');
      errorEn('etq-nombre', ''); el.value = v;
      if (v !== era) cambiar('El diseño «' + era + '» ahora se llama «' + v + '»', 'pencil', function () { d.nombre = v; }, { suave: true });
    },
    'etq-tam': function (el) {
      if (!puede()) return niega();
      var d = disenoActual(), id = el.dataset.id, t = tamDef(id);
      if (!d || d.tam === id || (!t && id !== 'otro')) return;
      cambiar(d.nombre + ': ' + (t ? 'tamaño de ' + medidaTxt(t) : 'otro tamaño, hoy de ' + medidaTxt(d)), 'ruler',
        function () { d.tam = id; if (t) { d.ancho = t.ancho; d.alto = t.alto; } }, { foco: el.id });
    },
    // El ancho o el alto de un tamaño propio. Se perdona el formato (EX-13); un número que no vale no se guarda y el campo dice por qué
    'etq-medida': function (el) {
      if (!puede()) return niega();
      var d = disenoActual(), L = D.limitesEtiqueta;
      if (!d) return;
      var cual = el.dataset.id === 'alto' ? 'alto' : 'ancho', min = L[cual + 'Min'], max = L[cual + 'Max'], n = leerMm(el.value);
      if (n == null) return errorEn(el.id, 'Escriba el ' + cual + ' en milímetros, de ' + C.numero(min) + ' a ' + C.numero(max) + '.');
      if (n < min || n > max) return errorEn(el.id, 'El ' + cual + ' va de ' + C.numero(min) + ' a ' + C.numero(max) + ' mm.');
      errorEn(el.id, ''); el.value = String(n);
      if (d[cual] === n && d.tam === 'otro') return;
      var nueva = { ancho: d.ancho, alto: d.alto }; nueva[cual] = n;
      cambiar(d.nombre + ': tamaño de ' + medidaTxt(nueva), 'ruler', function () { d.tam = 'otro'; d[cual] = n; }, { suave: true });
    },
    'etq-campo': function (el) {
      if (!puede()) return niega();
      var d = disenoActual(), c = d && campoEn(d, el.dataset.id);
      if (!c) return;
      var on = !!el.checked;
      cambiar(d.nombre + ': ' + (on ? 'ahora lleva ' : 'ya no lleva ') + C.enFrase(campoDef(c.id).t), on ? 'plus' : 'minus', function () { c.on = on; }, { foco: el.id });
    },
    // Sube o baja una cosa. Salta sobre lo que está apagado: cada movimiento se ve en la etiqueta
    'etq-mover': function (el) {
      if (!puede()) return niega();
      var d = disenoActual(), id = el.dataset.id, dir = +el.dataset.d < 0 ? -1 : 1;
      if (!d) return;
      var i = d.campos.findIndex(function (c) { return c.id === id; }), j = i + dir;
      while (i >= 0 && j >= 0 && j < d.campos.length && !d.campos[j].on) j += dir;
      if (i < 0 || j < 0 || j >= d.campos.length) return;
      cambiar(d.nombre + ': ' + (dir < 0 ? 'subió ' : 'bajó ') + C.enFrase(campoDef(id).t), dir < 0 ? 'chevron-up' : 'chevron-down',
        function () { d.campos.splice(j, 0, d.campos.splice(i, 1)[0]); }, { foco: el.id, siNo: 'etq-' + (dir < 0 ? 'baja' : 'sube') + '-' + id });
    },
    'etq-letra': function (el) {
      if (!puede()) return niega();
      var d = disenoActual(), c = d && campoEn(d, el.dataset.id), l = D.letrasEtiqueta.find(function (x) { return x.id === el.dataset.letra; });
      if (!c || !l || c.letra === l.id) return;
      cambiar(d.nombre + ': ' + C.enFrase(campoDef(c.id).t) + ', en letra ' + l.t.toLowerCase(), 'pencil', function () { c.letra = l.id; }, { foco: el.id });
    },
    'etq-negrita': function (el) {
      if (!puede()) return niega();
      var d = disenoActual(), c = d && campoEn(d, el.dataset.id);
      if (!c) return;
      var on = !c.negrita;
      cambiar(d.nombre + ': ' + C.enFrase(campoDef(c.id).t) + (on ? ', en negrita' : ', sin negrita'), 'pencil', function () { c.negrita = on; }, { foco: el.id });
    },
    'etq-alinea': function (el) {
      if (!puede()) return niega();
      var d = disenoActual(), a = D.alineacionesEtiqueta.find(function (x) { return x.id === el.dataset.id; });
      if (!d || !a || d.alinea === a.id) return;
      cambiar(d.nombre + ': todo ' + a.frase, 'pencil', function () { d.alinea = a.id; }, { foco: el.id });
    },
    // El texto suyo: mientras escribe, la etiqueta lo muestra; al salir del campo, queda guardado
    'etq-texto-escribe': function (el) {
      var d = disenoActual();
      if (!d || !puede()) return;
      if (!antesTexto) antesTexto = { antes: foto(), id: d.id };
      d.texto = String(el.value);
      refrescar();
      var nota = document.getElementById('etq-texto-nota');
      if (nota) nota.hidden = !!d.texto.trim();
    },
    'etq-texto': function (el) {
      if (!puede()) return niega();
      var d = disenoActual();
      if (!d) { antesTexto = null; return; }
      el.value = guardarTexto(d, el.value, true);
    }
  });

  /* Quién. Elegir con cuál se imprime («et-diseno») no pide nada: lo hace quien entra a «Etiquetas». Lo que cambia,
     crea o elimina un diseño pide el permiso de crear modelos y precios: el núcleo no ofrece el botón a quien no lo
     tiene, y la pantalla del diseño no se le abre */
  ['etq-crear', 'etq-usar', 'etq-eliminar', 'etq-fabrica', 'etq-nombre', 'etq-tam', 'etq-medida', 'etq-campo', 'etq-mover', 'etq-letra', 'etq-negrita', 'etq-alinea',
    'etq-texto', 'etq-texto-escribe'].forEach(function (a) { D.permisosAcciones[a] = 'productos'; });
  Object.assign(D.permisosRutas, {
    'etiqueta-': { pide: 'productos', titulo: 'El diseño de una etiqueta', activo: 'etiquetas', volver: ['etiquetas', 'Etiquetas'],
      texto: 'Usted elige con qué etiqueta se imprime, en «Etiquetas».', boton: ['etiquetas', 'Ver las etiquetas'] }
  });
})();
