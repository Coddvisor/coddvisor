/* Coddvisor, sitio público. Las tablas de los artículos y el teclado.
   Cada tabla de un artículo va en una caja (.tabla-caja) que se desliza de lado si la tabla no cabe.
   La caja la pone astro.config.mjs, y su estilo está en estilos.css.
   Si una parte de la tabla queda oculta, la caja recibe el foco del teclado, para moverla con las
   flechas. También recibe un nombre para los lectores de pantalla: «Tabla:» y el título bajo el que
   está. Chrome, Edge y Firefox ya le dan el foco solos; Safari no (WebKit, error 277290).
   Una caja cuya tabla se ve entera no es una parada del teclado, aunque pueda moverse unos píxeles.
   Se revisa otra vez cuando cambia el ancho de la caja o de la tabla. Pasa al girar el celular,
   al agrandar la ventana y cuando llega la letra del sitio.
   Lo cargan los artículos (src/pages/blog/[slug].astro). Sin este archivo, la tabla igual se desliza
   con el dedo, el mouse o el trackpad. La prueba está en pruebas/tablas.test.mjs. */
(function (w) {
  'use strict';

  /* Qué hacer con una caja, según sus medidas en píxeles.
     - Margen: el espacio a la izquierda de la tabla dentro de la caja (en el celular, el del borde).
     - Tabla: el ancho de la tabla.
     - Relleno: el espacio vacío a la derecha de su última columna.
     - Caja: el ancho que se ve.
     - Total: todo lo que se puede deslizar.
     «foco»: una parte del texto de la tabla queda oculta. «quieta»: se ve entera, pero la caja se
     mueve unos píxeles. «nada»: se ve entera y no se mueve. Un píxel de holgura cubre los redondeos. */
  function estado(m) {
    if (m.margen + m.tabla - m.relleno > m.caja + 1) return 'foco';
    return m.total > m.caja ? 'quieta' : 'nada';
  }

  var d = w.document;
  if (!d || !d.querySelectorAll) return;

  function px(el, lado) { return parseFloat(w.getComputedStyle(el)[lado]) || 0; }

  // El nombre para los lectores de pantalla: el título más cercano antes de la tabla, en el artículo.
  function nombre(caja) {
    for (var el = caja; el && !(el.classList && el.classList.contains('art-cuerpo')); el = el.parentElement) {
      for (var p = el.previousElementSibling; p; p = p.previousElementSibling) {
        if (/^H[2-4]$/.test(p.tagName)) return 'Tabla: ' + p.textContent.trim();
      }
    }
    return 'Tabla';
  }

  function revisar(caja) {
    var tabla = caja && caja.querySelector('table');
    if (!tabla) return;
    var fila = tabla.rows && tabla.rows[0];
    var ultima = fila && fila.cells[fila.cells.length - 1];
    var e = estado({
      margen: px(caja, 'paddingLeft'),
      // offsetWidth y no getBoundingClientRect: el ancho de la tabla sin las animaciones de la página.
      tabla: tabla.offsetWidth,
      relleno: ultima ? px(ultima, 'paddingRight') : 0,
      caja: caja.clientWidth,
      total: caja.scrollWidth,
    });
    if (e === 'foco') {
      caja.tabIndex = 0;
      caja.setAttribute('role', 'region');
      caja.setAttribute('aria-label', nombre(caja));
      return;
    }
    caja.removeAttribute('role');
    caja.removeAttribute('aria-label');
    // -1 y no quitar el atributo: así Chrome y Firefox no la vuelven una parada del teclado. Si la
    // persona está en esa caja cuando la tabla pasa a caber, el -1 también le deja el foco donde está.
    if (e === 'quieta' || d.activeElement === caja) caja.tabIndex = -1;
    else caja.removeAttribute('tabindex');
  }

  var cajas = d.querySelectorAll('.tabla-caja');
  if (!cajas.length) return;
  function todas() { cajas.forEach(revisar); }
  todas();
  if ('ResizeObserver' in w) {
    var mirar = new w.ResizeObserver(function (entradas) {
      entradas.forEach(function (e) { revisar(e.target.closest('.tabla-caja')); });
    });
    cajas.forEach(function (caja) {
      mirar.observe(caja);
      var tabla = caja.querySelector('table');
      if (tabla) mirar.observe(tabla);
    });
    return;
  }
  // Sin ResizeObserver (Safari 13.0 o anterior, Chrome anterior a 64), se revisa al cambiar la
  // ventana. También cuando llega la letra del sitio.
  w.addEventListener('resize', todas);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(todas);
})(typeof window !== 'undefined' ? window : globalThis);
