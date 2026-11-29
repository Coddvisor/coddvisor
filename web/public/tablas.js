/* Coddvisor, sitio público. Las tablas de los artículos y el teclado.
   Cada tabla de un artículo va en una caja (.tabla-caja) que se desliza de lado si la tabla no cabe
   (astro.config.mjs la pone; su estilo está en estilos.css). Si una parte de la tabla queda oculta,
   la caja recibe el foco del teclado, para moverla con las flechas, y un nombre para los lectores de
   pantalla. Chrome, Edge y Firefox ya le dan el foco solos; Safari no (WebKit, error 277290). Una caja
   cuya tabla se ve entera no es una parada del teclado, aunque pueda moverse unos píxeles de margen.
   Se revisa otra vez cuando cambia el ancho de la caja o de la tabla: al girar el celular, o cuando
   llega la letra del sitio. Lo carga src/pages/blog/[slug].astro, solo si el artículo tiene tablas.
   Sin este archivo, la tabla igual se desliza con el dedo, el mouse o el trackpad.
   La prueba está en pruebas/tablas.test.mjs. */
(function (w) {
  'use strict';

  /* Qué hacer con una caja, según sus medidas en píxeles:
     margen: el espacio a la izquierda de la tabla dentro de la caja (en el celular, el del borde);
     tabla: el ancho de la tabla; caja: el ancho que se ve; total: todo lo que se puede deslizar.
     «foco»: una parte de la tabla queda oculta. «quieta»: se ve entera, pero la caja se mueve unos
     píxeles de margen. «nada»: se ve entera y no se mueve. Un píxel de holgura cubre los redondeos. */
  function estado(m) {
    if (m.margen + m.tabla > m.caja + 1) return 'foco';
    return m.total > m.caja ? 'quieta' : 'nada';
  }

  w.CoddvisorTablas = { estado: estado };

  var d = w.document;
  if (!d || !d.querySelectorAll) return;

  function revisar(caja) {
    var tabla = caja && caja.querySelector('table');
    if (!tabla) return;
    var e = estado({
      margen: parseFloat(w.getComputedStyle(caja).paddingLeft) || 0,
      tabla: tabla.getBoundingClientRect().width,
      caja: caja.clientWidth,
      total: caja.scrollWidth,
    });
    if (e === 'foco') {
      caja.tabIndex = 0;
      caja.setAttribute('role', 'region');
      caja.setAttribute('aria-label', 'Tabla que se desliza de lado');
      return;
    }
    caja.removeAttribute('role');
    caja.removeAttribute('aria-label');
    // -1 y no quitar el atributo: así Chrome y Firefox tampoco la vuelven una parada del teclado.
    if (e === 'quieta') caja.tabIndex = -1;
    else caja.removeAttribute('tabindex');
  }

  var cajas = d.querySelectorAll('.tabla-caja');
  cajas.forEach(revisar);
  if (!cajas.length || !('ResizeObserver' in w)) return;
  var mirar = new w.ResizeObserver(function (entradas) {
    entradas.forEach(function (e) { revisar(e.target.closest('.tabla-caja')); });
  });
  cajas.forEach(function (caja) {
    mirar.observe(caja);
    var tabla = caja.querySelector('table');
    if (tabla) mirar.observe(tabla);
  });
})(typeof window !== 'undefined' ? window : globalThis);
