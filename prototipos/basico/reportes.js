/* Coddvisor, maqueta del Básico sin RUC: Reportes (#reportes).
   RELLENO del Paso 0. Lo arma la persona A (PLAN.md, «El reparto»):
   ventas, compras y lo más vendido. */

(function () {
  'use strict';

  C.ruta('#reportes', {
    titulo: 'Reportes',
    dibujar(el) {
      el.innerHTML = `<div class="pagina">
        <div class="cabeza"><div class="cabeza__titulo"><h1>Reportes</h1></div></div>
        <div class="relleno"><h2>Esta pantalla la arma la persona A</h2><p class="texto-suave">Ventas, compras y lo más vendido. Es el relleno del Paso 0.</p></div>
      </div>`;
    },
  });
})();
