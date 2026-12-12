/* Coddvisor, maqueta: el Punto de venta (#vender). Persona A.
   Arma la venta y la cobra. Escribe solo la colección «ventas» (D.duenos).

   - Busca por nombre o por código; un código con Enter, también de un lector,
     agrega su producto directo (RF-CAT-04). Solo productos activos.
   - Tocar un producto lo agrega; tocarlo otra vez suma uno. Antes de cobrar se
     cambia la cantidad o se quita una línea (RF-VEN-01).
   - Tocar un producto cambia solo su «N en la venta», sin rehacer la lista: el
     foco y lo que está bajo el dedo no se mueven (EX-09), y un aviso aparte lo
     dice al lector de pantalla (EX-18). En la computadora, el ratón no saca el
     cursor del buscador: el lector de códigos sigue escribiendo ahí.
   - Cobra con uno o varios de los medios prendidos, en el orden del dueño
     (C.medios()). Lo recibido y el vuelto van solo en los medios cuyo dinero
     cae en la caja (caeEn), nunca por el id de un medio (RF-VEN-05, RF-CAJ-01).
   - La venta simple en 3 toques: el producto, «Cobrar» y confirmar (EX-09).
   - La caja solo se pregunta con C.regla('llevar-caja'): prendida y sin una
     abierta, pide abrirla en #caja; apagada, vende de frente y la venta queda
     sin turno (RF-CAJ-07).
   - Lo que se entrega a quien compra se pregunta con C.tiene('entregar'). Hoy
     no hay nada que entregar (RF-TRI-03).
   - Se ve como el Punto de venta de la maqueta del ERP (pedido de la persona del
     11-dic-2026): en la computadora, el buscador «Busque o escanee», las
     categorías en una fila y los productos en cuadros a la izquierda, y la venta a
     la derecha, de arriba abajo, con su total y «Cobrar» siempre abajo. En el
     celular, los cuadros van de dos en dos, al lado del buscador va la cámara, y la
     barra de abajo, con «La venta» y «Cobrar», está siempre, también vacía. Lo
     cobrado se ve sin desplazar: en la tarjeta de la venta o, en el celular, en el
     lugar de la barra de abajo. */

(function () {
  'use strict';

  /* Cuántos días mira «Lo que más vende» y cuántos muestra, hasta cuántos productos muestra la lista, cuántos montos
     redondos propone el cobro y con cuántos billetes iguales los junta: son datos, D.puntoDeVenta en datos.js
     (Propuesta, en PLAN.md, «Lo que queda por decidir»). Se leen cada vez que se usan. (Revisión independiente del
     11-dic-2026, M4: vivían escritos aquí.) */
  function dato(nombre) { return (D.puntoDeVenta || {})[nombre]; }
  // Pocas opciones van en píldoras (EX-08): hasta seis, hasta donde llega su marca en estilo.css (en el celular
  // bajan a otra fila). Con más, ya no son pocas: se eligen de una lista. No es un dato: va con el dibujo.
  var PILDORAS_MAXIMO = 6;
  var MAS_VENDIDO = '__mas-vendido';

  // La venta que se arma vive en la memoria de la página: no es de ninguna colección
  // hasta que se cobra, y sigue armada si se va a abrir la caja y vuelve.
  var venta = { lineas: [] };          // { producto, nombre, precio, costo, cantidad }
  var vista = { q: '', categoria: MAS_VENDIDO, verVenta: false, desplazado: 0 };
  var hecho = null;                    // la última venta cobrada, para mostrar su vuelto
  var hechoEn = null;                  // dónde se ve lo cobrado: 'tarjeta' (computadora) o 'abajo' (celular)
  var catalogo = [];                   // los productos activos, con su texto para buscar
  var porId = {};                      // los mismos, por su id
  var raiz = null;
  var cobro = null;
  var modal = null;
  var cobradas = 0;                    // cuántas se cobraron desde que se abrió la página: «Deshacer» no cruza de una a otra

  function nombreDeLaFila() {
    var fila = D.menu.filter(function (m) { return m.ruta === '#vender'; })[0];
    return fila ? fila.nombre : '';
  }

  /* ---------- Lo que se lee ---------- */

  function normalizar(t) {
    return String(t == null ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }

  // Las categorías pueden venir como texto o como { id, nombre }: se acepta lo que traiga D
  function categoriasDeFabrica() {
    return (D.categoriasProducto || []).map(function (c) {
      return typeof c === 'string' ? { id: c, nombre: c } : c;
    });
  }
  // El ícono de una categoría lo da la base (C.iconoDeCategoria, por su nombre); sin uno propio, el de los productos
  function iconoDeCategoria(id) { return C.iconoDeCategoria(nombreCategoria(id)); }
  // El tinte del cuadro, también de la base (C.tinteDeCategoria, por su nombre): su clase, o nada si no tiene, y el
  // cuadro queda gris
  function claseDelTinte(id) {
    var t = C.tinteDeCategoria(nombreCategoria(id));
    return t ? ' tinte--' + C.esc(t) : '';
  }
  function nombreCategoria(id) {
    var c = categoriasDeFabrica().filter(function (x) { return x.id === id; })[0];
    return c ? c.nombre : String(id || '');
  }

  function cargarCatalogo() {
    catalogo = C.lista('productos').filter(function (p) { return p.estado === 'activo'; }).map(function (p) {
      return { p: p, texto: normalizar(p.nombre + ' ' + nombreCategoria(p.categoria)), codigo: p.codigo ? String(p.codigo) : '' };
    });
    porId = {};
    catalogo.forEach(function (x) { porId[x.p.id] = x.p; });
  }

  function porCodigo(texto) {
    var c = String(texto).trim();
    var hit = c ? catalogo.filter(function (x) { return x.codigo === c; })[0] : null;
    return hit ? hit.p : null;
  }

  // Cada palabra escrita tiene que estar en el nombre, en la categoría o en el código
  function buscar(q) {
    var palabras = normalizar(q).split(/\s+/).filter(Boolean);
    var r = [];
    for (var i = 0; i < catalogo.length; i++) {
      var x = catalogo[i], todas = true;
      for (var j = 0; j < palabras.length && todas; j++) {
        todas = x.texto.indexOf(palabras[j]) >= 0 || x.codigo.indexOf(palabras[j]) >= 0;
      }
      if (todas) r.push(x.p);
    }
    return r;
  }

  function porNombre(a, b) { return a.nombre.localeCompare(b.nombre, 'es'); }

  function masVendidos() {
    var desde = C.sumarDias(C.inicioDelDia(C.ahora()), -(dato('diasMasVendido') - 1));
    var cuenta = {};
    C.lista('ventas').forEach(function (v) {
      if (v.fecha < desde) return;
      (v.lineas || []).forEach(function (l) { cuenta[l.producto] = (cuenta[l.producto] || 0) + l.cantidad; });
    });
    var todos = catalogo.map(function (x) { return x.p; });
    var vendidos = todos.filter(function (p) { return cuenta[p.id]; })
      .sort(function (a, b) { return (cuenta[b.id] - cuenta[a.id]) || porNombre(a, b); });
    var resto = todos.filter(function (p) { return !cuenta[p.id]; }).sort(porNombre);
    return vendidos.concat(resto).slice(0, dato('cuantosMasVendido'));
  }

  function enPantalla() {
    if (vista.q.trim()) return buscar(vista.q);
    if (vista.categoria === MAS_VENDIDO) return masVendidos();
    return catalogo.map(function (x) { return x.p; })
      .filter(function (p) { return p.categoria === vista.categoria; })
      .sort(porNombre);
  }

  // Primero las categorías de fábrica, en su orden; después las que agregó el negocio
  function categoriasConProductos() {
    var usadas = [];
    catalogo.forEach(function (x) { if (x.p.categoria && usadas.indexOf(x.p.categoria) < 0) usadas.push(x.p.categoria); });
    var fabrica = categoriasDeFabrica().map(function (c) { return c.id; });
    return fabrica.filter(function (id) { return usadas.indexOf(id) >= 0; })
      .concat(usadas.filter(function (id) { return fabrica.indexOf(id) < 0; }).sort());
  }

  // La caja: prendida y sin una abierta, no se vende (RF-CAJ-07)
  function llevaCaja() { return !!C.regla('llevar-caja'); }
  function pideCaja() { return llevaCaja() && !C.turnoAbierto(); }

  function total() {
    return venta.lineas.reduce(function (s, l) { return s + l.precio * l.cantidad; }, 0);
  }
  function unidades() {
    return venta.lineas.reduce(function (s, l) { return s + l.cantidad; }, 0);
  }
  function lineaDe(id) { return venta.lineas.filter(function (l) { return l.producto === id; })[0] || null; }
  function productoDe(id) { return Object.prototype.hasOwnProperty.call(porId, id) ? porId[id] : null; }

  /* ---------- Armar la venta ---------- */

  function agregar(p) {
    hecho = null;
    var l = lineaDe(p.id);
    if (l) l.cantidad += 1;
    // El nombre, el precio y el costo quedan como están al venderlo (RF-REP-01)
    else venta.lineas.push(l = { producto: p.id, nombre: p.nombre, precio: p.precio, costo: p.costo == null ? null : p.costo, cantidad: 1 });
    // La barra de abajo aparece, o lo cobrado le deja su lugar: la lista no se mueve
    quieta(pintarVenta);
    marcarCantidades();
    anunciar(l.nombre + ', ' + enLaVenta(l) + '. Total ' + C.soles(total()));
  }

  function cambiarCantidad(id, n) {
    var l = lineaDe(id);
    if (!l || !(n >= 1)) return;
    l.cantidad = n;
    pintarVenta();
    marcarCantidades();
    anunciar(l.nombre + ', ' + enLaVenta(l) + '. Total ' + C.soles(total()));
  }

  /* Quitar una línea no pregunta: se deshace (EX-11). Es lo que hace «−» en 1, la única forma de quitar, como en el
     ERP. «Deshacer» la devuelve a su lugar mientras la venta sea la misma: si ya se cobró, no toca la siguiente. */
  function quitar(id) {
    var i = venta.lineas.map(function (x) { return x.producto; }).indexOf(id);
    if (i < 0) return;
    var l = venta.lineas[i], vez = cobradas;
    venta.lineas.splice(i, 1);
    pintarVenta();
    marcarCantidades();
    anunciar('Quitó ' + l.nombre + '. Total ' + C.soles(total()));
    C.avisar('Quitó ' + l.nombre + '.', {
      deshacer: function () {
        if (vez !== cobradas) return;
        hecho = null;
        var ya = lineaDe(l.producto);
        if (ya) ya.cantidad += l.cantidad;
        else venta.lineas.splice(Math.min(i, venta.lineas.length), 0, l);
        quieta(pintarVenta);
        marcarCantidades();
        anunciar(l.nombre + ', ' + enLaVenta(lineaDe(l.producto)) + '. Total ' + C.soles(total()));
      }
    });
  }

  // «+» y «−» del paso de cada línea: uno más o uno menos; «−» en 1 quita la línea
  function pasar(id, cuanto) {
    var l = lineaDe(id);
    if (!l) return;
    if (l.cantidad + cuanto >= 1) cambiarCantidad(id, l.cantidad + cuanto);
    else quitar(id);
  }

  /* Descartar no guarda nada y se deshace (EX-11). «Deshacer», como el de quitar una línea, no cruza de una venta a
     otra: si entre tanto se cobró otra, lo cobrado sigue a la vista y lo dice. Si no, lo descartado vuelve y lo que
     se agregó después se queda: un producto que está en los dos suma su cantidad. (Revisión independiente del
     11-dic-2026, M2: antes lo descartado pisaba la venta nueva y borraba lo cobrado.) */
  function descartar() {
    var antes = venta.lineas.map(function (l) { return Object.assign({}, l); });
    if (!antes.length) return;
    var vez = cobradas;
    venta.lineas = [];
    pintarVenta();
    marcarCantidades();
    // Lo dice el aviso de la base; el de la lista no se queda con lo de antes
    anunciar('');
    C.avisar('Descartó la venta.', {
      deshacer: function () {
        if (vez !== cobradas) {
          C.avisar('Ya cobró otra venta: la que descartó no vuelve.', { icono: 'info' });
          return;
        }
        var nuevas = venta.lineas;
        var mismo = function (a) { return function (b) { return b.producto === a.producto; }; };
        venta.lineas = antes.map(function (l) {
          var ya = nuevas.filter(mismo(l))[0];
          return ya ? Object.assign({}, l, { cantidad: l.cantidad + ya.cantidad }) : l;
        }).concat(nuevas.filter(function (n) { return !antes.some(mismo(n)); }));
        quieta(pintarVenta);
        marcarCantidades();
        // Lo dice la venta que vuelve a la vista; el aviso de la lista no se queda con lo de antes
        anunciar('');
      }
    });
  }

  /* Lo que cambió en la venta, dicho al lector de pantalla en un aviso aparte y escondido a la vista: la lista ya no
     se relee entera en cada toque (EX-18) */
  function anunciar(texto) {
    var a = raiz && raiz.querySelector('#pdv-aviso');
    if (a) a.textContent = texto;
  }

  /* Lo que está bajo el dedo no se mueve (EX-09). La lista deja de antemano el lugar de la barra de abajo
     (.pdv-hueco, estilo.css); si al cambiar la barra la página igual se acorta (lo cobrado, que es más alto, deja su
     lugar a «Cobrar») y lo que se ve tendría que bajar, el hueco guarda ese lugar hasta el cambio siguiente. Cada
     cambio empieza sin hueco: el lugar que guarda no se suma de una venta a otra. Solo con la lista a la vista en el
     celular: en la computadora no hay barra, y lo cobrado se trae a la vista (pintarResultado); desde «Ver la venta»,
     la lista vuelve a donde estaba (pintarVenta). */
  function quieta(cambiar) {
    var c = raiz && raiz.closest('.contenido'), hueco = raiz && raiz.querySelector('#pdv-hueco');
    if (!c || !hueco || !enCelular() || vista.verVenta) { cambiar(); return; }
    var y = c.scrollTop;
    hueco.style.height = '';
    cambiar();
    // Cuánto quedó la página por debajo de lo que se veía: eso tendría que bajar
    var bajo = y - (c.scrollHeight - c.clientHeight);
    if (bajo > 0) {
      hueco.style.height = (hueco.offsetHeight + bajo) + 'px';
      c.scrollTop = y;
    }
  }

  // La cantidad se escribe en un panel chico: sirve para 12 panes sin tocar 12 veces
  function pedirCantidad(id) {
    var l = lineaDe(id);
    if (!l) return;
    C.modal({
      titulo: 'Cuántos lleva',
      cuerpo: '<div class="campo campo--monto"><label for="pdv-cantidad">' + C.esc(l.nombre) + '</label>' +
        '<input id="pdv-cantidad" inputmode="numeric" autocomplete="off" value="' + l.cantidad + '"></div>' +
        '<p class="campo__error" id="pdv-cantidad-error" aria-live="polite"></p>',
      acciones: [{ texto: 'Listo', clase: 'btn-1', alTocar: listo }],
      alAbrir: function (el, m) {
        var campo = el.querySelector('#pdv-cantidad');
        campo.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') { ev.preventDefault(); listo(m); }
        });
        // Con error, el campo lleva el borde de error (aria-invalid, estilo.css); en cuanto lo escrito sirve, el
        // error se va con su borde
        campo.addEventListener('input', function () {
          if (campo.getAttribute('aria-invalid') === 'true' && cantidadDe(campo.value) >= 1) {
            campo.removeAttribute('aria-invalid');
            el.querySelector('#pdv-cantidad-error').textContent = '';
          }
        });
      }
    });
    function cantidadDe(texto) { return /^\s*\d+\s*$/.test(texto) ? parseInt(texto, 10) : NaN; }
    function listo(m) {
      var campo = document.querySelector('#pdv-cantidad');
      var n = cantidadDe(campo.value);
      if (!(n >= 1)) {
        document.querySelector('#pdv-cantidad-error').textContent = 'Escriba cuántos lleva, desde 1. Para sacarlo de la venta, use «−» en su línea.';
        campo.setAttribute('aria-invalid', 'true');
        return;
      }
      m.cerrar();
      cambiarCantidad(id, n);
    }
  }

  /* ---------- La pantalla ---------- */

  C.ruta('#vender', { titulo: nombreDeLaFila(), dibujar: dibujar });

  function dibujar(el) {
    raiz = el;
    cargarCatalogo();
    var cabeza = '<div class="cabeza"><div class="cabeza__titulo"><h1>' + C.esc(nombreDeLaFila()) + '</h1>' + estadoDeLaCaja() + '</div></div>';
    if (!catalogo.length) {
      el.innerHTML = '<div class="pagina">' + cabeza +
        '<div class="tarjeta">' + C.vacio({
          icono: 'package',
          titulo: 'Todavía no tiene productos para vender',
          texto: 'Aquí cobra lo que vende en tres toques. Primero agregue sus productos con su precio.',
          accion: { texto: 'Agregar productos', ruta: '#productos' }
        }) + '</div></div>';
      return;
    }
    if (pideCaja()) {
      el.innerHTML = '<div class="pagina">' + cabeza +
        '<div class="tarjeta">' + C.vacio({
          icono: 'wallet',
          titulo: 'Abra la caja para vender',
          texto: venta.lineas.length
            ? 'Su venta sigue armada. Abra la caja con el dinero con que empieza y vuelva a cobrarla.'
            : 'Anote con cuánto dinero empieza. Al cerrar, verá cuánto debe haber.',
          accion: { texto: 'Abrir la caja', ruta: '#caja' }
        }) + '</div></div>';
      return;
    }
    /* Lo que dejó de venderse mientras tanto sale de la venta armada, y se dice: nada se pierde sin decirlo (EX-04,
       EX-12; revisión independiente del 11-dic-2026, B3). El aviso va después de dibujar. */
    var fuera = venta.lineas.filter(function (l) { return !productoDe(l.producto); }).map(function (l) { return l.nombre; });
    venta.lineas = venta.lineas.filter(function (l) { return productoDe(l.producto); });

    hechoEn = null;
    el.innerHTML = '<div class="pagina pdv-pagina">' + cabeza +
      // Primero los productos y después la venta, como en el ERP: en la computadora, la venta queda a la derecha
      '<div class="pdv-cuerpo">' +
        '<section class="pdv-productos" id="pdv-col-productos" aria-label="Productos">' +
          // El buscador recibe lo que escribe el lector de códigos. En la computadora muestra su tecla, «/»; en el
          // celular, al lado va la cámara (RNF-POR-02). Su ícono: el de escanear («scan», el marco con su línea) en la
          // computadora, donde se lee con el lector, y la lupa en el celular, donde el código lo lee el botón de al lado.
          '<div class="pdv-busca">' +
            '<label class="campo buscador"><span hidden>Busque o escanee</span>' +
              '<span class="pdv-ico-computadora">' + C.icono('scan') + '</span><span class="pdv-ico-celular">' + C.icono('search') + '</span>' +
              '<input type="search" id="pdv-buscar" placeholder="Busque o escanee" autocomplete="off" enterkeyhint="go" aria-keyshortcuts="/" value="' + C.esc(vista.q) + '">' +
              '<kbd class="pdv-tecla" aria-hidden="true">/</kbd></label>' +
            '<button type="button" class="btn btn-2 pdv-escanear" id="pdv-escanear" aria-label="Escanear con la cámara">' + C.icono('barcode') + '</button>' +
          '</div>' +
          '<div class="fichas pdv-categorias" role="group" aria-label="Qué productos ver" id="pdv-categorias"></div>' +
          // Sin aria-live: cada toque la releería entera. Lo que cambió lo dice #pdv-aviso
          '<div class="pdv-rejilla" id="pdv-lista"></div>' +
          // El lugar de la barra de abajo en el celular, al final de la lista (quieta())
          '<div class="pdv-hueco" id="pdv-hueco" aria-hidden="true"></div>' +
        '</section>' +
        '<div class="pdv-col-venta" id="pdv-col-venta"><section class="tarjeta pdv-venta" id="pdv-venta" aria-label="La venta"></section></div>' +
      '</div>' +
      // Fuera de las columnas: en el celular, con la venta a la vista y la lista escondida, se sigue oyendo
      '<p class="oculto" id="pdv-aviso" aria-live="polite"></p>' +
      // En el celular, «La venta» y «Cobrar» con el total quedan abajo, sobre el menú, siempre: con la venta vacía
      // también, en cero (pedido de la persona del 11-dic-2026, como en el ERP). Lo cobrado toma su lugar hasta que
      // se toca el producto siguiente. Al pie de lo que se desplaza: cambiar uno por otro no mueve la lista.
      '<section class="tarjeta pie-fijo pdv-pie" id="pdv-pie" aria-label="Total de la venta" hidden></section>' +
      '<section class="tarjeta pie-fijo pdv-pie" id="pdv-resultado" aria-label="La venta cobrada" hidden></section>' +
      '</div>';

    pintarCategorias();
    pintarLista();
    pintarVenta();
    vigilarAncho();

    var q = el.querySelector('#pdv-buscar');
    q.addEventListener('input', function () { vista.q = q.value; pintarCategorias(); pintarLista(); });
    q.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      // Una tecla Enter sostenida se repite: solo cuenta la primera (revisión independiente del 11-dic-2026, A1)
      if (ev.repeat) return;
      alEnter(q);
    });
    el.addEventListener('click', alTocar);
    el.addEventListener('mousedown', alApretar);
    // Con teclado o lector, el cursor queda en el buscador; en el celular no abre el teclado solo
    if (conPunteroFino()) q.focus({ preventScroll: true });
    if (fuera.length) {
      C.avisar(y(fuera) + (fuera.length > 1 ? ' salieron de la venta: ya no se venden.' : ' salió de la venta: ya no se vende.'), { icono: 'info' });
    }
  }

  /* Arriba, bajo el título, desde cuándo está abierta la caja, con su ícono en el verde de lo correcto: es un estado
     (EX-18). Se dice como en la Caja (caja.js): «Caja abierta hoy a las 8:00 a. m.». Con la caja apagada no se nombra
     (RF-CAJ-07). */
  function estadoDeLaCaja() {
    var t = llevaCaja() ? C.turnoAbierto() : null;
    if (!t) return '';
    var f = C.fecha(t.abierto);
    var cuando = /\d/.test(f) ? 'el ' + f : f.toLowerCase();
    return '<span class="cabeza__sub pdv-caja">' + C.icono('circle-check') + C.esc('Caja abierta ' + cuando + ' ' + C.horaFrase(t.abierto)) + '</span>';
  }

  function conPunteroFino() { return !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches); }

  /* «/» lleva al buscador desde cualquier parte de la pantalla, como en el ERP. En un campo se escribe como cualquier
     letra, y con el cobro o «Cuántos lleva» abiertos no hace nada. El oyente es uno solo, del documento, y mira que
     el Punto de venta esté a la vista. */
  function alTeclear(ev) {
    if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.defaultPrevented) return;
    var q = raiz && raiz.isConnected ? raiz.querySelector('.pdv-pagina #pdv-buscar') : null;
    if (!q || q.closest('[hidden]') || document.querySelector('.modal')) return;
    var t = ev.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable]')) return;
    ev.preventDefault();
    q.focus();
  }
  document.addEventListener('keydown', alTeclear);

  /* En el celular se escanea con la cámara (RNF-POR-02). La maqueta no tiene cámara: como en el ERP, tocar el botón
     hace como si leyera el código de uno de los productos que lo tienen, y lo agrega como el lector. */
  function escanear() {
    var conCodigo = catalogo.filter(function (x) { return x.codigo; });
    if (!conCodigo.length) {
      C.avisar('Ningún producto tiene código todavía. Póngaselo en Productos.', { icono: 'info' });
      return;
    }
    agregar(conCodigo[Math.floor(Math.random() * conCodigo.length)].p);
  }

  /* En la computadora, tocar con el ratón un producto, una categoría o un botón de la venta no se lleva el foco: el
     cursor sigue en el buscador, donde estaba, y el lector de códigos sigue escribiendo ahí. Con el teclado, el foco
     va donde lo lleve la persona; en el celular, tocar un producto cierra el teclado, como siempre. Solo en esta
     pantalla: el oyente queda en .contenido, que comparten todas. */
  function alApretar(ev) {
    if (ev.button !== 0 || !conPunteroFino()) return;
    var b = ev.target.closest('[data-producto],[data-categoria],[data-cantidad],[data-menos],[data-mas],[data-cobrar],#pdv-descartar,#pdv-nueva');
    if (b && raiz && raiz.contains(b) && b.closest('.pdv-pagina')) ev.preventDefault();
  }

  // Enter: un código agrega su producto, y un solo resultado también. Con el buscador vacío y
  // una venta armada, Enter abre el cobro: el lector, Enter y Enter (Propuesta). Con la venta recién cobrada a la
  // vista, Enter es «Nueva venta», como en el ERP.
  function alEnter(q) {
    var texto = q.value.trim();
    if (!texto) {
      if (venta.lineas.length) abrirCobro();
      else if (hecho) nuevaVenta();
      return;
    }
    var p = porCodigo(texto);
    if (!p) {
      var r = buscar(texto);
      if (r.length === 1) p = r[0];
    }
    if (p) {
      // El buscador se vacía y vuelve la lista de antes; el cursor sigue en él, para el código siguiente
      q.value = '';
      vista.q = '';
      pintarCategorias();
      pintarLista();
      agregar(p);
      return;
    }
    if (/^\d+$/.test(texto)) {
      // Un número que no es un código pero está en el nombre de varios («500 g»): la lista ya los muestra, y no se
      // dice que no hay ninguno (revisión independiente del 11-dic-2026, B2)
      var hallados = buscar(texto).length;
      if (hallados > 1) {
        anunciar('Hay ' + hallados + ' productos con «' + texto + '». Elija el suyo.');
        return;
      }
      C.avisar('No hay un producto con el código ' + texto + '. Búsquelo por su nombre o créelo en Productos.');
      q.select();
    }
  }

  function alTocar(ev) {
    var b = ev.target.closest('[data-producto],[data-categoria],[data-cantidad],[data-menos],[data-mas],[data-cobrar],#pdv-descartar,#pdv-nueva,#pdv-ver-venta,#pdv-seguir,#pdv-escanear');
    // Solo en esta pantalla: el oyente queda en .contenido, que comparten todas
    if (!b || !raiz || !raiz.contains(b) || !b.closest('.pdv-pagina')) return;
    ev.preventDefault();
    if (b.id === 'pdv-ver-venta' || b.id === 'pdv-seguir') {
      verLaVenta(b.id === 'pdv-ver-venta');
    } else if (b.id === 'pdv-escanear') {
      escanear();
    } else if (b.hasAttribute('data-producto')) {
      var p = productoDe(b.getAttribute('data-producto'));
      if (p) agregar(p);
    } else if (b.hasAttribute('data-categoria')) {
      vista.categoria = b.getAttribute('data-categoria');
      vista.q = '';
      raiz.querySelector('#pdv-buscar').value = '';
      pintarCategorias();
      pintarLista();
    } else if (b.hasAttribute('data-cantidad')) {
      pedirCantidad(b.closest('[data-linea]').getAttribute('data-linea'));
    } else if (b.hasAttribute('data-menos') || b.hasAttribute('data-mas')) {
      pasar(b.closest('[data-linea]').getAttribute('data-linea'), b.hasAttribute('data-mas') ? 1 : -1);
    } else if (b.hasAttribute('data-cobrar')) {
      abrirCobro();
    } else if (b.id === 'pdv-descartar') {
      descartar();
    } else if (b.id === 'pdv-nueva') {
      nuevaVenta();
    }
  }

  function pintarCategorias() {
    var el = raiz && raiz.querySelector('#pdv-categorias');
    if (!el) return;
    var elegida = vista.q.trim() ? '' : vista.categoria;
    var ficha = function (id, texto, icono) {
      return '<button type="button" class="ficha" data-categoria="' + C.esc(id) + '" aria-pressed="' + (id === elegida) + '">' + (icono ? C.icono(icono) : '') + C.esc(texto) + '</button>';
    };
    // Si el foco estaba en una ficha, vuelve a la elegida: dibujar de nuevo no lo pierde
    var conFoco = el.contains(document.activeElement);
    // «Lo que más vende» lleva su ícono, como en el ERP: no es una categoría
    el.innerHTML = ficha(MAS_VENDIDO, 'Lo que más vende', 'trending-up') +
      categoriasConProductos().map(function (id) { return ficha(id, nombreCategoria(id)); }).join('');
    var sel = el.querySelector('[aria-pressed="true"]');
    if (sel && conFoco) sel.focus({ preventScroll: true });
    // La fila se desliza: la elegida queda a la vista, sin mover la página
    if (sel && el.scrollWidth > el.clientWidth) {
      var f = el.getBoundingClientRect(), r = sel.getBoundingClientRect();
      el.scrollLeft += r.left < f.left ? r.left - f.left : r.right > f.right ? r.right - f.right : 0;
    }
  }

  // Los cuadros se rehacen solo cuando cambia lo que muestran (lo buscado o la categoría); un toque cambia solo el suyo
  function pintarLista() {
    var el = raiz && raiz.querySelector('#pdv-lista');
    if (!el) return;
    // Si el foco estaba en un producto, vuelve al mismo después de rehacerla (EX-09)
    var foco = el.contains(document.activeElement) ? document.activeElement.getAttribute('data-producto') : null;
    var lista = enPantalla();
    // En la computadora los cuadros se deslizan solos: lo nuevo empieza arriba
    el.scrollTop = 0;
    if (!lista.length) {
      // Lo que no está todavía se crea en Productos: el vacío enseña el primer paso (EX-14), como en el ERP
      el.innerHTML = C.vacio({
        icono: 'search',
        titulo: 'No encontramos «' + vista.q.trim() + '»',
        texto: 'Pruebe con otra palabra o con su código.',
        accion: { texto: 'Crear el producto', ruta: '#productos/nuevo' }
      });
      return;
    }
    el.innerHTML = lista.slice(0, dato('topeEnPantalla')).map(function (p) {
      var l = lineaDe(p.id);
      // Un cuadro, como en el ERP: arriba, el ícono de su categoría en grande, sobre el tinte de su categoría
      // (decorativo: el nombre dice qué es); debajo, el nombre entero, que baja de renglón y nunca se corta, y el
      // precio. «2 en la venta» va sobre el ícono, encima de él: no le quita lugar al nombre ni agranda el cuadro, y
      // tocar un producto no corre los demás, que están bajo el dedo (EX-09). Se cambia sin rehacer el cuadro
      // (marcarCantidades).
      return '<button type="button" class="pdv-producto" data-producto="' + C.esc(p.id) + '" aria-label="' + C.esc(paraElLector(p, l)) + '">' +
        '<span class="pdv-producto__cuadro' + claseDelTinte(p.categoria) + '">' + C.icono(iconoDeCategoria(p.categoria)) + '</span>' +
        '<span class="pdv-producto__cuantos">' + enLaVenta(l) + '</span>' +
        '<strong>' + C.esc(p.nombre) + '</strong>' +
        '<span class="monto">' + C.soles(p.precio) + '</span>' +
      '</button>';
    }).join('') +
    (lista.length > dato('topeEnPantalla') ? '<p class="texto-suave">Hay ' + lista.length + ' productos. Escriba para encontrar el suyo.</p>' : '');
    var vuelve = foco && [].filter.call(el.querySelectorAll('[data-producto]'), function (b) { return b.getAttribute('data-producto') === foco; })[0];
    if (vuelve) vuelve.focus({ preventScroll: true });
  }

  function enLaVenta(l) { return l ? l.cantidad + ' en la venta' : ''; }
  function paraElLector(p, l) { return p.nombre + ', ' + C.soles(p.precio) + (l ? ', ' + enLaVenta(l) : ''); }

  /* Cuántos lleva cada producto, sobre su ícono: cambia solo eso, sin rehacer los cuadros. Así el foco, el cursor del
     buscador y lo que está bajo el dedo siguen donde estaban, y con el teclado se toca dos veces el mismo producto. */
  function marcarCantidades() {
    var filas = raiz ? raiz.querySelectorAll('#pdv-lista [data-producto]') : [];
    for (var i = 0; i < filas.length; i++) {
      var p = productoDe(filas[i].getAttribute('data-producto'));
      if (!p) continue;
      var l = lineaDe(p.id), cuantos = filas[i].querySelector('.pdv-producto__cuantos'), nombre = paraElLector(p, l);
      // Solo la fila que cambió: las demás no se tocan
      if (filas[i].getAttribute('aria-label') !== nombre) filas[i].setAttribute('aria-label', nombre);
      if (cuantos && cuantos.textContent !== enLaVenta(l)) cuantos.textContent = enLaVenta(l);
    }
  }

  function pintarVenta() {
    var el = raiz && raiz.querySelector('#pdv-venta');
    if (!el) return;
    // La tarjeta se rehace entera: lo que tenía el foco en ella lo recupera después (EX-09)
    var foco = focoEnLaVenta(el), volvia = vista.verVenta;
    if (!venta.lineas.length) {
      // Vacía no hay venta que ver: en el celular vuelve la lista, donde estaba, como con «Seguir agregando»
      vista.verVenta = false;
      hechoEn = undefined;
      pintarResultado();
      pintarPie();
      var c = raiz.closest('.contenido');
      if (volvia && c && enCelular()) c.scrollTop = vista.desplazado;
      devolverFoco(el, foco);
      return;
    }
    // Con la venta siguiente, lo cobrado se va
    hechoEn = null;
    var abajo = raiz.querySelector('#pdv-resultado');
    if (abajo) { abajo.innerHTML = ''; abajo.hidden = true; }
    el.innerHTML =
      // Lo que lleva se desliza dentro de la tarjeta; el pie, con el total y «Cobrar», queda siempre abajo
      '<div class="pdv-venta__cuerpo">' +
      // En el celular, la venta ocupa la pantalla y se vuelve a la lista con «Seguir agregando», como en el ERP
      '<a class="volver" href="#vender" id="pdv-seguir" hidden>' + C.icono('arrow-left') + 'Seguir agregando</a>' +
      '<h2>La venta</h2>' +
      '<div class="desglose" role="group" aria-label="Lo que lleva">' +
      venta.lineas.map(function (l) {
        // Como en el ERP: a la izquierda, el nombre entero y, debajo, «2 × S/ 2.50»; a la derecha, el importe y, debajo,
        // el paso «− n +». Cada botón del paso mide 48 por 48 (EX-18) y dice de qué producto es. «−» resta uno, y en 1
        // lleva la «×» y quita la línea, sin preguntar: se deshace (EX-11). Es la única forma de quitar. El número abre
        // «Cuántos lleva», para escribir 12 sin tocar 12 veces (pedido de la persona del 11-dic-2026: hasta ese día la
        // línea llevaba el número en un círculo y una «×» aparte).
        var nombre = C.esc(l.nombre), uno = l.cantidad === 1;
        return '<div class="desglose__fila pdv-linea" data-linea="' + C.esc(l.producto) + '">' +
          '<span class="fila__texto"><strong>' + nombre + '</strong><span>' + l.cantidad + ' × ' + C.soles(l.precio) + '</span></span>' +
          '<span class="monto pdv-linea__importe">' + C.soles(l.precio * l.cantidad) + '</span>' +
          '<span class="pdv-paso" role="group" aria-label="Cuántos lleva de ' + nombre + '">' +
            '<button type="button" data-menos aria-label="' + (uno ? 'Quitar ' + nombre + ' de la venta' : 'Quitar uno de ' + nombre) + '">' + C.icono(uno ? 'x' : 'minus') + '</button>' +
            '<button type="button" data-cantidad aria-label="Cambiar cuántos lleva de ' + nombre + ', ahora ' + l.cantidad + '">' + l.cantidad + '</button>' +
            '<button type="button" data-mas aria-label="Agregar uno de ' + nombre + '">' + C.icono('plus') + '</button>' +
          '</span>' +
        '</div>';
      }).join('') +
      '</div></div>' +
      pieDeLaVenta();
    pintarPie();
    devolverFoco(el, foco);
  }

  /* El pie de la venta, como en el ERP: cuántos productos, el total en grande y «Cobrar» con el total, a todo el
     ancho de la tarjeta. Con la venta vacía también está, en cero, y «Cobrar» no se puede tocar. «Descartar la
     venta», el secundario, va arriba del principal, como los del ERP, y solo si hay algo que descartar. */
  function pieDeLaVenta() {
    var n = unidades(), hay = venta.lineas.length > 0;
    return '<div class="pdv-venta__pie">' +
      '<span class="pdv-venta__cuantos">' + n + (n === 1 ? ' producto' : ' productos') + '</span>' +
      '<div class="pdv-total" id="pdv-total"><span>Total</span><span class="monto">' + C.soles(total()) + '</span></div>' +
      (hay ? '<button type="button" class="btn btn-2 btn-ancho" id="pdv-descartar">Descartar la venta</button>' : '') +
      '<button type="button" class="btn btn-1 btn-ancho" id="pdv-cobrar" data-cobrar' + (hay ? '' : ' disabled') + '>Cobrar ' + C.soles(total()) + '</button>' +
    '</div>';
  }

  /* El foco en la tarjeta de la venta, antes de rehacerla: el control y su línea, o el botón. Después vuelve al mismo
     control de la misma línea; si la línea se quitó, al de la que quedó en su lugar (la siguiente, o la de arriba si
     era la última); si no queda ninguna, al buscador en la computadora. Con el ratón el foco no entra a la tarjeta
     (alApretar): esto es para el teclado. */
  function focoEnLaVenta(el) {
    var a = document.activeElement;
    if (!a || !el.contains(a)) return null;
    var fila = a.closest('[data-linea]');
    return {
      linea: fila ? fila.getAttribute('data-linea') : null,
      orden: fila ? [].indexOf.call(el.querySelectorAll('[data-linea]'), fila) : -1,
      control: ['data-menos', 'data-cantidad', 'data-mas'].filter(function (x) { return a.hasAttribute(x); }).map(function (x) { return '[' + x + ']'; })[0] || null,
      id: a.id || null
    };
  }
  function devolverFoco(el, antes) {
    var a = document.activeElement;
    if (!antes || (a && a !== document.body && a.isConnected)) return;
    var x = null;
    if (antes.control) {
      var filas = el.querySelectorAll('[data-linea]');
      var misma = [].filter.call(filas, function (f) { return f.getAttribute('data-linea') === antes.linea; })[0];
      var fila = misma || filas[Math.min(antes.orden, filas.length - 1)];
      x = fila ? fila.querySelector(antes.control) : null;
    } else if (antes.id) {
      x = el.querySelector('#' + antes.id);
    }
    if (!x && conPunteroFino()) x = raiz.querySelector('#pdv-buscar');
    if (x) x.focus({ preventScroll: true });
  }

  /* El celular, como en el ERP: los productos llenan la pantalla y abajo, pegados sobre el menú, van siempre «La
     venta» y «Cobrar» con el total; con la venta vacía también, en cero y sin poder tocarse (pedido de la persona del
     11-dic-2026: hasta ese día la barra aparecía con el primer producto, encima de lo que se tocaba). Tocar un
     producto nunca corre lo que está bajo el dedo. «La venta» muestra la venta sola, con su total y su «Cobrar», y
     «Seguir agregando» vuelve a la lista donde estaba. Un solo botón lleno a la vez (EX-10).
     El celular se reconoce como lo decide la base: su menú de abajo (.barra) se ve. */
  function enCelular() {
    var b = document.querySelector('.barra');
    return !!b && getComputedStyle(b).display !== 'none';
  }
  function pintarPie() {
    var pie = raiz && raiz.querySelector('#pdv-pie');
    if (!pie) return;
    var n = unidades(), no = venta.lineas.length ? '' : ' disabled';
    pie.innerHTML = '<div class="pdv-pie__acciones">' +
        '<button type="button" class="btn btn-2" id="pdv-ver-venta" aria-label="Ver la venta, ' + n + (n === 1 ? ' producto' : ' productos') + '"' + no + '>' + C.icono('receipt') + 'La venta (' + n + ')</button>' +
        '<button type="button" class="btn btn-1" id="pdv-cobrar-pie" data-cobrar' + no + '>Cobrar ' + C.soles(total()) + '</button>' +
      '</div>';
    ajustar();
  }
  // Qué se ve según el ancho: en la computadora, todo; en el celular, la lista o la venta, y su barra
  function ajustar() {
    if (!raiz) return;
    // En la computadora «Ver la venta» no cuenta, pero se recuerda: al volver al celular se sigue viendo la venta
    var cel = enCelular(), hay = venta.lineas.length > 0;
    var ver = cel && hay && vista.verVenta;
    var mostrar = function (sel, si) { var x = raiz.querySelector(sel); if (x) x.hidden = !si; };
    // En el celular el encabezado es compacto, como en el ERP (pedido de la persona del 11-dic-2026): el nombre de la
    // pantalla ya lo dice el menú de abajo, y el título queda para el lector de pantalla con .oculto, la pieza de la base
    var titulo = raiz.querySelector('.pdv-pagina > .cabeza h1');
    if (titulo) titulo.classList.toggle('oculto', cel);
    mostrar('#pdv-col-productos', !ver);
    mostrar('#pdv-col-venta', !cel || ver);
    mostrar('#pdv-seguir', ver);
    // En la computadora no hay barra: el hueco que guardaba su lugar en el celular se suelta
    var hueco = raiz.querySelector('#pdv-hueco');
    if (hueco && !cel) hueco.style.height = '';
    // Lo cobrado pasa de la tarjeta a la barra de abajo, o al revés, después de mostrar u ocultar la tarjeta
    if (!hay) pintarResultado();
    // La barra de abajo, siempre en el celular, salvo con la venta a la vista (tiene su propio total y «Cobrar») y
    // mientras lo cobrado ocupa su lugar
    mostrar('#pdv-pie', cel && !ver && hechoEn !== 'abajo');
  }
  function verLaVenta(si) {
    var c = raiz && raiz.closest('.contenido');
    if (si && c) vista.desplazado = c.scrollTop;
    vista.verVenta = !!si && venta.lineas.length > 0;
    ajustar();
    // Al volver, la lista queda donde estaba; el foco sigue a lo que se ve
    if (c) c.scrollTop = vista.verVenta ? 0 : vista.desplazado;
    var foco = raiz.querySelector(vista.verVenta ? '#pdv-seguir' : '#pdv-ver-venta');
    if (foco) foco.focus({ preventScroll: true });
  }
  // Al pasar de computadora a celular (o al girar el teléfono) la barra aparece o se va
  var observador = null, observado = null;
  function vigilarAncho() {
    var c = raiz && raiz.closest('.contenido') || raiz;
    if (!window.ResizeObserver || !c || observado === c) return;
    if (observador) observador.disconnect();
    observador = new ResizeObserver(function () { ajustar(); });
    observador.observe(c);
    observado = c;
  }

  /* La venta recién cobrada se ve sin desplazar (RF-VEN-05): en la computadora, en la tarjeta de la venta; en el
     celular, en el lugar de la barra de abajo, donde estaba «Cobrar». Hay una sola a la vez, y se va con la venta
     siguiente. Sin una venta cobrada, la tarjeta vacía dice cómo empezar, como en el ERP, con su pie en cero. */
  function pintarResultado() {
    var tarjeta = raiz && raiz.querySelector('#pdv-venta'), abajo = raiz && raiz.querySelector('#pdv-resultado');
    if (!tarjeta || !abajo || venta.lineas.length) return;
    var donde = hecho ? (enCelular() ? 'abajo' : 'tarjeta') : null;
    if (donde === hechoEn) return;
    hechoEn = donde;
    tarjeta.innerHTML = donde === 'tarjeta' ? '<div class="pdv-venta__cuerpo">' + pintarHecho() + '</div>'
      : '<div class="pdv-venta__cuerpo"><div class="vacio pdv-vacia">' + C.icono('barcode') +
          '<h2>Toque un producto o escanee su código</h2>' +
          // Las teclas, solo donde hay teclado: en el celular esta tarjeta vacía no se ve
          '<p>Para buscar, <kbd class="pdv-tecla">/</kbd>. Para cobrar, <kbd class="pdv-tecla">Enter</kbd>.</p>' +
        '</div></div>' + pieDeLaVenta();
    abajo.innerHTML = donde === 'abajo' ? pintarHecho() : '';
    abajo.hidden = donde !== 'abajo';
    // En la computadora, si la tarjeta quedó fuera de la vista, se trae sin animar
    if (donde === 'tarjeta') {
      var c = raiz.closest('.contenido'), r = tarjeta.getBoundingClientRect(), v = c && c.getBoundingClientRect();
      if (v && (r.top < v.top || r.bottom > v.bottom)) tarjeta.scrollIntoView({ block: 'nearest' });
    }
  }

  /* Una sola cifra (EX-21): el vuelto, que es lo que se entrega, o lo cobrado si no hay vuelto. Lo demás va en un
     desglose: el total, lo que entró por cada medio que no da vuelto y lo recibido. Como en el ERP (pedido de la
     persona del 11-dic-2026): el vuelto se dice como una orden, «Entregue S/ 80.00 de vuelto», con la cifra en grande,
     y al final va «Nueva venta», el botón principal, que también responde a Enter. Tocar un producto también empieza
     la venta siguiente. En el celular el desglose no se ve (estilo.css): lo cobrado tapa solo lo necesario. */
  function pintarHecho() {
    var h = hecho;
    // Su visto, en el verde de lo correcto: es un estado (EX-18), como «Caja abierta»
    var titulo = '<h2 class="pdv-hecho" id="pdv-hecho" role="status">' + C.icono('circle-check') + ' Venta N.º ' + C.esc(h.numero) + ' cobrada</h2>';
    // La tecla, solo donde hay teclado (estilo.css); para el lector la dice aria-keyshortcuts
    var nueva = '<button type="button" class="btn btn-1 btn-ancho" id="pdv-nueva" aria-keyshortcuts="Enter">' + C.icono('plus') + 'Nueva venta' +
      '<kbd class="pdv-tecla" aria-hidden="true">Enter</kbd></button>';
    // Cada medio, con su ícono: en el desglose y en «Con» y su nombre
    var fila = function (texto, monto, medio) {
      return '<div class="desglose__fila"><span class="con-icono">' + (medio ? C.icono(iconoDelMedio(medio)) : '') + C.esc(texto) + '</span>' +
        '<span class="monto">' + C.soles(monto) + '</span></div>';
    };
    if (!h.conVuelto || !(h.vuelto > 0)) {
      var con = h.cobros.map(function (f) { return '<span class="con-icono">' + C.icono(iconoDelMedio(f.medio)) + C.esc(C.medio(f.medio).nombre) + '</span>'; });
      return titulo + C.cifra({ etiqueta: 'Cobrado', valor: h.total, nota: 'Con ' + y(con) + '.' }) + entregas() + nueva;
    }
    var otros = h.cobros.filter(function (f) { return !caeEnCaja(f.medio); });
    var deCaja = h.cobros.filter(function (f) { return caeEnCaja(f.medio); });
    var nombresCaja = deCaja.map(function (f) { return minuscula(C.medio(f.medio).nombre); });
    // El vuelto, destacado en su panel con el ícono del medio en que se entrega (Propuesta, como en el ERP). Se lee
    // de corrido: «Entregue», la cifra y «de vuelto».
    return titulo +
      '<div class="pdv-vuelto"><span class="icono-mosaico">' + C.icono(iconoDelMedio(deCaja[0].medio)) + '</span>' +
        C.cifra({ etiqueta: 'Entregue', valor: h.vuelto, nota: 'de vuelto', grande: true }) + '</div>' +
      '<div class="desglose" role="group" aria-label="Cómo se pagó">' +
        fila('Total', h.total) +
        otros.map(function (f) { return fila(C.medio(f.medio).nombre, f.monto, f.medio); }).join('') +
        fila(otros.length ? 'Recibido en ' + y(nombresCaja) : 'Recibido', h.recibido, deCaja[0].medio) +
      '</div>' +
      entregas() + nueva;
  }

  /* «Nueva venta»: lo cobrado se va y vuelve la venta vacía; en el celular, la barra de abajo vuelve a su lugar sin
     mover lo que está bajo el dedo (quieta). El cursor queda en el buscador, para el código siguiente. */
  function nuevaVenta() {
    if (!hecho || venta.lineas.length) return;
    hecho = null;
    quieta(function () { pintarResultado(); pintarPie(); });
    var q = raiz && raiz.querySelector('#pdv-buscar');
    if (q && conPunteroFino()) q.focus({ preventScroll: true });
  }

  // Imprimir, compartir o enviar algo a quien compra: solo si el negocio puede entregar
  // (RF-TRI-03). Hoy ningún negocio de la maqueta lo tiene: llegará con su comprobante.
  function entregas() {
    if (!C.tiene('entregar')) return '';
    return '';
  }

  /* ---------- Cobrar ---------- */

  function caeEnCaja(id) { var m = C.medio(id); return !!m && m.caeEn === 'caja'; }
  // El ícono de un medio lo da la base (C.iconoDelMedio): el mismo en todas las pantallas, nunca por el id
  function iconoDelMedio(id) { return C.iconoDelMedio(id); }
  function mediosCaja() { return C.medios().filter(function (m) { return m.caeEn === 'caja'; }); }
  function y(xs) { return xs.length > 1 ? xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1] : xs.join(''); }
  function minuscula(t) { return t.charAt(0).toLowerCase() + t.slice(1); }

  function abrirCobro() {
    if (!venta.lineas.length) return;
    // La caja pudo cerrarse mientras se armaba: se abre en #caja y la venta sigue armada (Propuesta)
    if (pideCaja()) {
      C.avisar('Abra la caja para cobrar. Su venta sigue armada.');
      C.ir('#caja');
      return;
    }
    var medios = C.medios();
    var t = total();
    cobro = {
      total: t,
      // El cobro abre con el primer medio del dueño y el monto exacto (EX-09)
      filas: [{ medio: medios[0].id, monto: t, tocado: false }],
      recibido: 0,
      recibidoTocado: false,
      guardando: false
    };
    cobro.recibido = enCaja();
    // Como en el ERP (pedido de la persona del 11-dic-2026): un panel a la derecha en la computadora y una hoja que
    // sube desde abajo en el celular (estilo.css, .pdv-cobro-panel), con «Confirmar cobro de S/ X» al pie. El total va
    // en el botón y no se repite en el título. El foco no sale del panel mientras está abierto (atraparFoco), y Escape
    // lo cierra (C.modal).
    modal = C.modal({
      titulo: 'Cobrar',
      cuerpo: '',
      acciones: [{ texto: 'Confirmar cobro de ' + C.soles(t), clase: 'btn-1', alTocar: confirmar }],
      alAbrir: function (el, m) {
        m.el.classList.add('pdv-cobro-fondo');
        el.classList.add('pdv-cobro-panel');
        el.querySelector('.modal__cuerpo').id = 'pdv-cobro';
        el.querySelector('.modal__cuerpo').classList.add('pdv-cobro');
        var boton = el.querySelector('.modal__pie [data-i="0"]');
        boton.id = 'pdv-confirmar';
        boton.insertAdjacentHTML('afterbegin', C.icono('check'));
        atraparFoco(m.el, el);
        el.addEventListener('click', alTocarCobro);
        el.addEventListener('input', alEscribirCobro);
        el.addEventListener('change', alCambiarCobro);
        /* Enter confirma desde un monto, con el monto a la vista. Una tecla Enter sostenida se repite: la repetición
           no confirma ni toca un botón. Enter en el medio de pago (un radio) no cobra: lleva a su monto, a lo
           recibido o a «Confirmar cobro», que dice cuánto. (Revisión independiente del 11-dic-2026, A1: el cobro se
           abría con el foco en el medio, y un Enter de más cobraba sin que nadie viera el monto.) */
        el.addEventListener('keydown', function (ev) {
          if (ev.key !== 'Enter') return;
          if (ev.repeat) { ev.preventDefault(); return; }
          if (ev.target.matches('#pdv-cobro input[type="radio"]')) {
            ev.preventDefault();
            var grupo = ev.target.closest('[data-cobro]');
            var sigue = (grupo && grupo.querySelector('[data-monto]')) || el.querySelector('#pdv-recibido') || el.querySelector('#pdv-confirmar');
            sigue.focus();
            if (sigue.select) sigue.select();
            return;
          }
          if (ev.target.matches('#pdv-cobro input')) { ev.preventDefault(); alCambiarCobro(ev); confirmar(); }
        });
        pintarCobro();
      }
    });
    // Abrir el cobro cambia lo que hay bajo el dedo: en la computadora, «Confirmar cobro» queda donde estaba el borde
    // de «Cobrar». El segundo clic de un doble clic no llega a él (C.sinDobleToque; revisión del 11-dic-2026, M1).
    C.sinDobleToque();
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      // En el celular no se abre el teclado solo: el tercer toque es confirmar (EX-09)
      if (document.activeElement) document.activeElement.blur();
    } else {
      // Con el teclado, el cursor va a lo recibido, con lo justo elegido para escribir encima; si nada cae en la
      // caja, a «Confirmar cobro», que dice cuánto (A1)
      var primero = document.querySelector('#pdv-recibido') || document.querySelector('#pdv-confirmar');
      if (primero) {
        primero.focus({ preventScroll: true });
        if (primero.select) primero.select();
      }
    }
  }

  /* El foco no sale del cobro mientras está abierto (EX-18): Tab en lo último vuelve a lo primero y Mayús+Tab al
     revés. El oyente es del documento, para que valga también si lo que tenía el foco se rehízo (pintarCobro); se va
     solo cuando el cobro se cierra, por cualquier camino. */
  function atraparFoco(fondo, panel) {
    function tecla(ev) {
      if (!fondo.isConnected) { document.removeEventListener('keydown', tecla, true); return; }
      if (ev.key !== 'Tab' || fondo !== [].slice.call(document.querySelectorAll('#capas .modal-fondo')).pop()) return;
      var xs = [].filter.call(panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]'), function (x) {
        return !x.disabled && x.tabIndex >= 0 && x.getClientRects().length > 0 && !(x.type === 'radio' && !x.checked);
      });
      if (!xs.length) return;
      var a = document.activeElement, fuera = !panel.contains(a);
      if (ev.shiftKey && (fuera || a === xs[0])) { ev.preventDefault(); xs[xs.length - 1].focus(); }
      else if (!ev.shiftKey && (fuera || a === xs[xs.length - 1])) { ev.preventDefault(); xs[0].focus(); }
    }
    document.addEventListener('keydown', tecla, true);
  }

  function enCaja() {
    return cobro.filas.reduce(function (s, f) { return s + (caeEnCaja(f.medio) && f.monto > 0 ? f.monto : 0); }, 0);
  }
  function suma() { return cobro.filas.reduce(function (s, f) { return s + (f.monto > 0 ? f.monto : 0); }, 0); }

  // Lo que dice el cobro y si se puede cerrar: lo cobrado suma el total (RF-VEN-05). «mal» dice qué campos marcar
  // con el borde de error: el monto que no se entiende, todos los montos si no suman el total, o lo recibido.
  function estadoCobro() {
    var raros = cobro.filas.map(function (f, i) { return f.monto === null ? '[data-cobro="' + i + '"] [data-monto]' : ''; }).filter(Boolean);
    if (raros.length) return { ok: false, msg: 'Revise los montos: hay uno que no se entiende.', mal: raros };
    var s = suma(), caja = enCaja();
    if (s < cobro.total) return { ok: false, msg: 'Faltan ' + C.soles(cobro.total - s) + ' para llegar al total.', mal: ['[data-monto]'] };
    if (s > cobro.total) {
      var deVuelto = mediosCaja().map(function (m) { return minuscula(m.nombre); });
      return { ok: false, msg: 'Pasa el total por ' + C.soles(s - cobro.total) + '.' +
        (deVuelto.length ? ' El vuelto se da solo en ' + y(deVuelto) + '.' : ''), mal: ['[data-monto]'] };
    }
    if (caja > 0 && !(cobro.recibido >= caja)) {
      return { ok: false, msg: 'Le faltan ' + C.soles(caja - (cobro.recibido > 0 ? cobro.recibido : 0)) + '. Revise con cuánto le pagan o cobre el resto con otro medio.', mal: ['#pdv-recibido'] };
    }
    return { ok: true, msg: '', mal: [] };
  }

  /* Los montos con que suelen pagar (Propuesta): lo justo y los billetes o monedas del país que lo cubren solos, de
     menor a mayor (D.paises[..].billetes, nunca en el código). Si no llegan a tres, lo que se junta con dos o tres
     billetes iguales de los más grandes. Con los del Perú: S/ 6.30 da 6.30, 10.00, 20.00 y 50.00; S/ 2.80 da 2.80,
     5.00, 10.00 y 20.00; S/ 120 da 120.00, 150.00 y 200.00. */
  function redondos(monto) {
    var negocio = C.negocio(), pais = negocio.pais && typeof negocio.pais === 'object' ? negocio.pais : (D.paises || {})[negocio.pais] || {};
    var piezas = (pais.billetes || []).filter(function (b) { return b > 0; }).sort(function (a, b) { return a - b; });
    var xs = piezas.filter(function (b) { return b > monto; }).slice(0, dato('cuantosMontos'));
    for (var i = piezas.length - 1; i >= 0 && xs.length < dato('cuantosMontos'); i--) {
      var x = Math.ceil(monto / piezas[i]) * piezas[i];
      if (x > monto && Math.ceil(monto / piezas[i]) <= dato('piezasIguales') && xs.indexOf(x) < 0) xs.push(x);
    }
    return [monto].concat(xs.sort(function (a, b) { return a - b; }));
  }

  // Un monto para poner en un campo: como lo escribe el país («S/ 10.00»), que C.aCentimos vuelve a leer
  function montoTexto(c) { return c > 0 ? C.soles(c) : ''; }

  // Lo que cambia la forma del cobro: los medios y sus montos
  function pintarCobro() {
    var el = document.querySelector('#pdv-cobro');
    if (!el) return;
    var medios = C.medios(), html = '';
    /* Lo que falta, lo que sobra o lo que no se pudo guardar va junto al último monto que se escribe: debajo de lo
       recibido si algo cae en la caja, y si no, al final. Así «Le faltan S/ 20.00» se ve sin desplazar, también en
       el celular, y no debajo del vuelto (EX-04). */
    var falta = '<p class="campo__error" id="pdv-falta" aria-live="polite"></p>';
    /* Lo recibido, los montos redondos y el vuelto: solo si algo cae en la caja. Con dos pagos o más van dentro del
       pago que cae en la caja, después de su monto, y dicen el nombre de su medio, en minúscula. (El repaso
       en el visor del 11-dic-2026: al final, debajo de otro pago, se leía como si fuera de ese.) */
    var conRecibido = -1;
    if (enCaja() > 0 && cobro.filas.length > 1) {
      cobro.filas.forEach(function (f, i) { if (conRecibido < 0 && caeEnCaja(f.medio) && f.monto > 0) conRecibido = i; });
    }
    var recibido = function (etiqueta) {
      return '<div class="campo campo--monto entero"><label for="pdv-recibido">' + C.esc(etiqueta) + '</label>' +
        '<input id="pdv-recibido" inputmode="decimal" autocomplete="off" value="' + C.esc(montoTexto(cobro.recibido)) + '">' + falta + '</div>' +
        '<div class="fichas pdv-montos entero" role="group" aria-label="Con cuánto suelen pagar" id="pdv-redondos">' + fichasRedondas() + '</div>' +
        '<div class="entero" id="pdv-vuelto" aria-live="polite"></div>';
    };
    if (cobro.filas.length === 1) {
      // Con un solo medio prendido se cobra con él sin preguntar (RF-VEN-05)
      if (medios.length > 1 && medios.length <= PILDORAS_MAXIMO) {
        html += '<div class="campo"><span class="campo__etiqueta" aria-hidden="true">¿Cómo le pagan?</span>' +
          C.pildoras('pdv-medio', medios.map(function (m) { return [m.id, m.nombre]; }), cobro.filas[0].medio, '¿Cómo le pagan?') + '</div>';
      } else if (medios.length > 1) {
        // Muchos medios no caben en una fila de píldoras: se eligen de la lista
        html += '<div class="campo"><label for="pdv-medio-lista">¿Cómo le pagan?</label><select id="pdv-medio-lista" name="pdv-medio">' +
          medios.map(function (m) {
            return '<option value="' + C.esc(m.id) + '"' + (m.id === cobro.filas[0].medio ? ' selected' : '') + '>' + C.esc(m.nombre) + '</option>';
          }).join('') + '</select></div>';
      }
    } else {
      // Cada pago elige su medio como el cobro de un solo medio: en píldoras, entre los que el otro pago no usa (EX-08)
      html += cobro.filas.map(function (f, i) {
        var usados = cobro.filas.filter(function (g, j) { return j !== i; }).map(function (g) { return g.medio; });
        var libres = medios.filter(function (m) { return usados.indexOf(m.id) < 0; });
        var pago = 'Pago ' + (i + 1);
        var medio = libres.length <= PILDORAS_MAXIMO
          ? '<div class="campo entero"><span class="campo__etiqueta" id="pdv-pago-' + i + '">' + pago + '</span>' +
              C.pildoras('pdv-medio-' + i, libres.map(function (m) { return [m.id, m.nombre]; }), f.medio, 'Medio del ' + minuscula(pago)) + '</div>'
          : '<div class="campo entero"><span class="campo__etiqueta" id="pdv-pago-' + i + '">' + pago + '</span>' +
              '<select id="pdv-medio-' + i + '" name="pdv-medio-' + i + '" aria-label="Medio del ' + minuscula(pago) + '">' + libres.map(function (m) {
                return '<option value="' + C.esc(m.id) + '"' + (m.id === f.medio ? ' selected' : '') + '>' + C.esc(m.nombre) + '</option>';
              }).join('') + '</select></div>';
        return '<div class="formulario" data-cobro="' + i + '" role="group" aria-labelledby="pdv-pago-' + i + '">' + medio +
          '<div class="campo entero"><label for="pdv-monto-' + i + '">Monto</label>' +
          '<input id="pdv-monto-' + i + '" data-monto inputmode="decimal" autocomplete="off" value="' + C.esc(montoTexto(f.monto)) + '"></div>' +
          (i === conRecibido ? recibido('¿Con cuánto le pagan en ' + minuscula(C.medio(f.medio).nombre) + '?') : '') +
        '</div>';
      }).join('');
    }
    if (conRecibido >= 0) {
      // Ya va dentro de su pago
    } else if (enCaja() > 0) {
      html += recibido('¿Con cuánto le pagan?');
    } else {
      html += falta;
    }
    /* Al final, como en el ERP: «Pagar con dos medios», un enlace y no un botón a todo el ancho (pedido de la persona
       del 11-dic-2026). Con dos pagos o más, «Pagar con un solo medio» vuelve atrás y, si quedan medios sin usar,
       «Agregar otro medio» suma otro pago: se cobra con uno o varios (RF-VEN-05). */
    if (medios.length > 1) {
      var enlace = function (id, icono, texto) {
        return '<button type="button" class="enlace-suelto pdv-enlace" id="' + id + '">' + (icono ? C.icono(icono) : '') + texto + '</button>';
      };
      html += '<div class="pdv-enlaces">' + (cobro.filas.length === 1
        ? enlace('pdv-otro-medio', 'plus', 'Pagar con dos medios')
        : (cobro.filas.length < medios.length ? enlace('pdv-otro-medio', 'plus', 'Agregar otro medio') : '') + enlace('pdv-un-medio', '', 'Pagar con un solo medio')) +
        '</div>';
    }
    el.innerHTML = html;
    // Cada medio, con su ícono delante del nombre (C.pildoras solo pone el texto)
    var radios = el.querySelectorAll('.pildora input[type="radio"]');
    for (var r = 0; r < radios.length; r++) {
      if (radios[r].nextElementSibling) radios[r].nextElementSibling.insertAdjacentHTML('afterbegin', C.icono(iconoDelMedio(radios[r].value)));
    }
    refrescar();
  }

  function fichasRedondas() {
    return redondos(enCaja()).map(function (x) {
      return '<button type="button" class="ficha" data-recibido="' + x + '" aria-pressed="' + (x === cobro.recibido) + '">' + C.soles(x) + '</button>';
    }).join('');
  }

  // Lo que cambia mientras se escribe, sin tocar el campo en que se escribe
  function refrescar() {
    var caja = enCaja(), e = estadoCobro();
    var v = document.querySelector('#pdv-vuelto');
    if (v) {
      // Destacado como en la venta cobrada: en su panel, con el ícono del medio que cae en la caja
      var deCaja = cobro.filas.filter(function (x) { return caeEnCaja(x.medio); })[0];
      v.innerHTML = '<div class="pdv-vuelto"><span class="icono-mosaico">' + C.icono(iconoDelMedio(deCaja ? deCaja.medio : '')) + '</span>' +
        C.cifra({ etiqueta: 'Vuelto', valor: cobro.recibido >= caja ? C.soles(cobro.recibido - caja) : C.nada(), grande: true }) + '</div>';
    }
    var rs = document.querySelectorAll('#pdv-redondos [data-recibido]');
    for (var i = 0; i < rs.length; i++) rs[i].setAttribute('aria-pressed', String(+rs[i].getAttribute('data-recibido') === cobro.recibido));
    var f = document.querySelector('#pdv-falta');
    // Si guardar falló, se dice aquí, a la vista, y no en un aviso que tape el botón
    if (f) f.textContent = cobro.error || e.msg;
    // El campo del error lleva el borde de error (aria-invalid, estilo.css) y el error como su descripción para el
    // lector de pantalla, y los pierde en cuanto el error se va
    var campos = document.querySelectorAll('#pdv-cobro [data-monto], #pdv-cobro #pdv-recibido');
    for (var c = 0; c < campos.length; c++) {
      var mal = e.mal.some(function (s) { return campos[c].matches(s); });
      if (mal) { campos[c].setAttribute('aria-invalid', 'true'); campos[c].setAttribute('aria-describedby', 'pdv-falta'); }
      else { campos[c].removeAttribute('aria-invalid'); campos[c].removeAttribute('aria-describedby'); }
    }
    var btn = document.querySelector('#pdv-confirmar');
    if (btn) btn.setAttribute('aria-disabled', String(!e.ok));
  }

  // Con dos medios o más, si queda uno solo sin escribir, toma lo que falta
  function equilibrar() {
    if (cobro.filas.length === 1) cobro.filas[0].monto = cobro.total;
    else {
      var sueltas = cobro.filas.filter(function (f) { return !f.tocado; });
      if (sueltas.length === 1) {
        var otras = cobro.filas.filter(function (f) { return f !== sueltas[0]; }).reduce(function (s, f) { return s + (f.monto > 0 ? f.monto : 0); }, 0);
        sueltas[0].monto = Math.max(0, cobro.total - otras);
      }
    }
    // Lo recibido sigue a lo que cae en la caja mientras nadie lo escriba
    if (!cobro.recibidoTocado) cobro.recibido = enCaja();
  }

  function alTocarCobro(ev) {
    if (!cobro) return;
    var b = ev.target.closest('[data-recibido],#pdv-otro-medio,#pdv-un-medio');
    if (!b) return;
    cobro.error = '';
    if (b.hasAttribute('data-recibido')) {
      cobro.recibido = +b.getAttribute('data-recibido');
      cobro.recibidoTocado = true;
      var r = document.querySelector('#pdv-recibido');
      if (r) r.value = montoTexto(cobro.recibido);
      refrescar();
    } else if (b.id === 'pdv-otro-medio') {
      var usados = cobro.filas.map(function (f) { return f.medio; });
      var libre = C.medios().filter(function (m) { return usados.indexOf(m.id) < 0; })[0];
      if (!libre) return;
      cobro.filas.push({ medio: libre.id, monto: 0, tocado: false });
      equilibrar();
      pintarCobro();
      var ult = document.querySelector('[data-cobro="' + (cobro.filas.length - 1) + '"] [data-monto]');
      if (ult) ult.focus();
    } else if (b.id === 'pdv-un-medio') {
      cobro.filas = [cobro.filas[0]];
      cobro.filas[0].tocado = false;
      equilibrar();
      pintarCobro();
    }
  }

  function alEscribirCobro(ev) {
    if (!cobro) return;
    cobro.error = '';
    var t = ev.target;
    if (t.id === 'pdv-recibido') {
      cobro.recibido = t.value.trim() ? C.aCentimos(t.value) : 0;
      cobro.recibidoTocado = true;
      refrescar();
    } else if (t.hasAttribute('data-monto')) {
      var i = +t.closest('[data-cobro]').getAttribute('data-cobro');
      cobro.filas[i].monto = t.value.trim() ? C.aCentimos(t.value) : 0;
      cobro.filas[i].tocado = true;
      var antes = enCaja() > 0;
      equilibrar();
      if (antes !== (enCaja() > 0)) {
        // Aparece o se va lo recibido: se vuelve a dibujar y el cursor sigue donde estaba
        var pos = t.selectionStart;
        pintarCobro();
        var otra = document.querySelector('[data-cobro="' + i + '"] [data-monto]');
        if (otra) { otra.focus(); try { otra.setSelectionRange(pos, pos); } catch (e) { /* sin cursor */ } }
        return;
      }
      // Los otros montos muestran lo nuevo; el que se escribe queda como está
      cobro.filas.forEach(function (f, j) {
        var inp = document.querySelector('[data-cobro="' + j + '"] [data-monto]');
        if (inp && j !== i) inp.value = montoTexto(f.monto);
      });
      var r = document.querySelector('#pdv-recibido');
      if (r && !cobro.recibidoTocado) r.value = montoTexto(cobro.recibido);
      var red = document.querySelector('#pdv-redondos');
      if (red) red.innerHTML = fichasRedondas();
      refrescar();
    }
  }

  function alCambiarCobro(ev) {
    if (!cobro) return;
    var t = ev.target;
    var fila = t.closest('[data-cobro]');
    var nombre = fila ? 'pdv-medio-' + fila.getAttribute('data-cobro') : 'pdv-medio';
    if (t.name !== nombre) return;
    // Se eligió el medio en las píldoras o en la lista, del cobro o de uno de sus pagos. Se dibuja de nuevo (los
    // otros pagos ofrecen otros medios, y lo recibido aparece o se va) y el foco vuelve al medio elegido.
    cobro.error = '';
    cobro.filas[fila ? +fila.getAttribute('data-cobro') : 0].medio = t.value;
    equilibrar();
    pintarCobro();
    var elegida = document.querySelector('#pdv-cobro [name="' + nombre + '"]' + (t.type === 'radio' ? ':checked' : ''));
    if (elegida) elegida.focus();
  }

  function confirmar() {
    if (!cobro || cobro.guardando) return;
    var e = estadoCobro();
    if (!e.ok) {
      refrescar();
      var mal = document.querySelector('#pdv-recibido') || document.querySelector('[data-monto]');
      if (mal) mal.focus();
      return;
    }
    if (pideCaja()) {
      cerrarCobro();
      abrirCobro();
      return;
    }
    cobro.guardando = true;
    var caja = enCaja();
    var turno = llevaCaja() ? C.turnoAbierto() : null;
    var cobros = cobro.filas.filter(function (f) { return f.monto > 0; });
    var fila = {
      id: C.nuevoId('ventas'),
      numero: C.siguienteNumero('ventas'),
      fecha: C.ahora(),
      turno: turno ? turno.id : null,
      lineas: venta.lineas.map(function (l) {
        return { producto: l.producto, nombre: l.nombre, cantidad: l.cantidad, precio: l.precio, costo: l.costo };
      }),
      total: cobro.total,
      cobros: cobros.map(function (f) { return { medio: f.medio, monto: f.monto }; }),
      // Lo recibido y el vuelto, solo de lo que cae en la caja; si nada cae en ella, no hay
      recibido: caja > 0 ? cobro.recibido : null,
      vuelto: caja > 0 ? cobro.recibido - caja : null,
      por: C.persona(),
      estado: 'activo'
    };
    try {
      C.guardar('ventas', fila);
    } catch (err) {
      cobro.guardando = false;
      // Con el nombre del botón que tiene delante (EX-04; revisión independiente del 11-dic-2026, B1)
      cobro.error = 'No se pudo guardar la venta. Sigue armada: toque «Confirmar cobro» otra vez.';
      refrescar();
      return;
    }
    cobradas += 1;
    hecho = {
      numero: fila.numero, total: fila.total, conVuelto: caja > 0, vuelto: fila.vuelto, recibido: fila.recibido,
      cobros: fila.cobros, medios: y(cobros.map(function (f) { return C.medio(f.medio).nombre; }))
    };
    venta.lineas = [];
    // Al cerrarse el cobro, bajo el dedo queda otra cosa (en el celular, el menú de abajo): el segundo toque de un
    // doble toque no llega a ella y lo cobrado sigue a la vista (C.sinDobleToque; revisión del 11-dic-2026, M1)
    C.sinDobleToque();
    cerrarCobro();
    vista.q = '';
    var q = raiz && raiz.querySelector('#pdv-buscar');
    if (q) q.value = '';
    pintarCategorias();
    pintarLista();
    // Lo cobrado toma el lugar de la barra y del hueco que hubiera: la lista no baja
    quieta(pintarVenta);
    // Lo cobrado lo dice su título (role=status); el aviso de la lista no se queda con la venta que se fue
    anunciar('');
    if (q && conPunteroFino()) q.focus({ preventScroll: true });
  }

  function cerrarCobro() {
    if (modal) modal.cerrar();
    modal = null;
    cobro = null;
  }
})();
