/* Coddvisor, maqueta del Básico sin RUC: Historial de ventas (#ventas, #ventas/<id>).
   RELLENO del Paso 0. Lo arma la persona A (PLAN.md, «El reparto»).
   Muestra las ventas de hoy, sin anular todavía. */

(function () {
  'use strict';

  C.ruta('#ventas', {
    titulo: 'Ventas',
    dibujar(el) {
      const desde = C.inicioDelDia(Date.now());
      const hoy = C.lista('ventas').filter((v) => v.fecha >= desde).sort((a, b) => b.fecha - a.fecha);
      el.innerHTML = `<div class="pagina">
        <div class="cabeza"><div class="cabeza__titulo"><h1>Ventas</h1><span class="cabeza__sub">Hoy, ${hoy.length} ventas</span></div></div>
        <div class="relleno"><h2>Esta pantalla la arma la persona A</h2><p class="texto-suave">Es el relleno del Paso 0: solo la lista de hoy.</p></div>
        <div class="tarjeta tarjeta--plana"><div class="lista">
          ${hoy.map((v) => `<div class="fila ${v.situacion === 'anulada' ? 'fila--apagada' : ''}"><div class="fila__texto"><strong>Venta ${v.numero}</strong><span>${C.hora(v.fecha)}, ${v.cobros.map((c) => C.medio(c.medio).nombre).join(' y ')}</span></div><div class="fila__fin"><span class="monto">${C.soles(v.total)}</span>${v.situacion === 'anulada' ? '<span class="insignia insignia--mal">Anulada</span>' : ''}</div></div>`).join('') || C.vacio({ icono: 'receipt', titulo: 'Todavía no vende hoy' })}
        </div></div>
      </div>`;
    },
  });
})();
