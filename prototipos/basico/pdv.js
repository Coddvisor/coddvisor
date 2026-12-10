/* Coddvisor, maqueta del Básico sin RUC: Punto de venta (#vender).
   RELLENO del Paso 0. Lo arma la persona A (PLAN.md, «El reparto»).
   Por ahora solo deja hacer una venta de ejemplo, para que la persona B
   pruebe la caja con ventas nuevas. Escribe en «ventas». */

(function () {
  'use strict';

  function ventaDeEjemplo(medio) {
    const productos = C.lista('productos').filter((p) => p.estado === 'activo');
    const p = productos[Math.floor(Math.random() * productos.length)];
    const cantidad = p.precio < 100 ? 5 : 1;
    const total = p.precio * cantidad;
    const recibido = medio === 'efectivo' ? Math.ceil(total / 1000) * 1000 : total;
    const llevaCaja = C.regla('llevar-caja');
    const turno = C.turnoAbierto();
    C.guardar('ventas', {
      numero: C.siguienteNumero('ventas'), fecha: Date.now(), turno: llevaCaja && turno ? turno.id : null,
      lineas: [{ producto: p.id, nombre: p.nombre, cantidad, precio: p.precio }], total,
      cobros: [{ medio, monto: total }], recibido, vuelto: recibido - total,
      situacion: 'cobrada', anulada: null,
    });
    C.avisar(`Venta de ${C.soles(total)} por ${C.medio(medio).nombre}`);
  }

  C.ruta('#vender', {
    titulo: 'Vender',
    dibujar(el) {
      const llevaCaja = C.regla('llevar-caja');
      const turno = C.turnoAbierto();
      const pideCaja = llevaCaja && !turno;
      el.innerHTML = `<div class="pagina pagina--angosta">
        <div class="cabeza"><div class="cabeza__titulo"><h1>Vender</h1></div></div>
        <div class="relleno">
          <h2>Esta pantalla la arma la persona A</h2>
          <p class="texto-suave">Es el relleno del Paso 0. Mientras tanto, puede hacer una venta de ejemplo para ver cómo la cuenta la caja.</p>
          ${pideCaja ? `<div class="aviso aviso--ojo">${C.icono('wallet')}<span>Para vender, primero abra la caja.</span><a class="btn btn-2 btn-chico" href="#caja">Abrir la caja</a></div>` : `
          <div class="acciones-par">
            <button class="btn btn-1" data-medio="efectivo">Venta en efectivo</button>
            <button class="btn btn-2" data-medio="yape">Venta por Yape</button>
          </div>`}
        </div>
      </div>`;
      el.querySelectorAll('[data-medio]').forEach((b) => (b.onclick = () => ventaDeEjemplo(b.dataset.medio)));
    },
  });
})();
