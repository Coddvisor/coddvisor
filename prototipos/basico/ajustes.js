/* Coddvisor, maqueta del Básico sin RUC: Ajustes (#ajustes). Persona B.
   Por ahora, una sola regla que el dueño cambia: llevar la caja (RF-CAJ-07,
   RF-REG-01). Cada cambio es una fila nueva con su fecha y rige desde ese
   momento; lo anterior conserva lo suyo. Con una caja abierta no se apaga.
   Escribe en «reglas». */

(function () {
  'use strict';

  C.ruta('#ajustes', {
    titulo: 'Ajustes',
    dibujar(el) {
      const n = C.negocio();
      const lleva = C.regla('llevar-caja');
      const turno = C.turnoAbierto();
      const traba = lleva && turno;
      const cambios = C.lista('reglas').filter((r) => r.regla === 'llevar-caja').sort((a, b) => b.desde - a.desde);

      el.innerHTML = `<div class="pagina pagina--angosta">
        <div class="cabeza"><div class="cabeza__titulo"><h1>Ajustes</h1></div></div>
        <div class="tarjeta">
          <div class="tarjeta__cabeza"><h2>Su negocio</h2></div>
          <div class="desglose">
            <div class="desglose__fila"><span>Nombre</span><span>${C.esc(n.nombre)}</span></div>
            <div class="desglose__fila"><span>Plan</span><span>${C.esc(n.planNombre)}</span></div>
            <div class="desglose__fila"><span>Régimen</span><span>${C.esc(n.regimenNombre)} ${C.propuesta('Un solo plan Básico; el régimen del negocio prende o apaga lo que corresponde (PLAN.md, punto 1).')}</span></div>
          </div>
        </div>
        <div class="tarjeta">
          <label class="interruptor">
            <span class="cabeza__titulo"><h2>Llevar la caja</h2><span class="cabeza__sub">${lleva ? 'Prendida' : 'Apagada'}</span></span>
            <input type="checkbox" role="switch" data-regla="llevar-caja" ${lleva ? 'checked' : ''} ${traba ? 'disabled' : ''} aria-describedby="caja-ayuda">
          </label>
          <p id="caja-ayuda" class="texto-suave">Prendida, abre la caja cada día con su sencillo, anota lo que pone y saca, y al cerrar ve si cuadra. Apagada, vende de frente sin abrir nada, y lo cobrado lo ve por día y por medio de cobro en Informes. De fábrica viene prendida. ${C.propuesta('Si la caja viene prendida o apagada de fábrica está por decidir (RF-CAJ-07).')}</p>
          ${traba ? `<div class="aviso aviso--ojo">${C.icono('lock')}<span>Tiene una caja abierta. Para apagarla, primero ciérrela.</span><a class="btn btn-2 btn-chico" href="#caja">Ir a la caja</a></div>` : ''}
          ${lleva ? `<p class="texto-suave">Al cerrar, se acepta una diferencia de hasta ${C.soles(C.regla('tolerancia-caja'))} en efectivo.</p>` : ''}
          <div class="desglose">
            ${cambios.map((r) => `<div class="desglose__fila"><span>Desde el ${C.fecha(r.desde)}, ${C.hora(r.desde)}</span><span class="insignia ${r.valor ? 'insignia--info' : ''}">${r.valor ? 'Prendida' : 'Apagada'}</span></div>`).join('')}
          </div>
        </div>
      </div>`;

      el.querySelector('[data-regla="llevar-caja"]').onchange = async (e) => {
        const valor = e.target.checked;
        e.target.checked = !valor;
        if (!valor && C.turnoAbierto()) return; // RF-CAJ-07: con una caja abierta no se apaga
        const si = await C.confirmar({
          titulo: valor ? 'Prender la caja' : 'Apagar la caja',
          texto: valor
            ? 'Desde ahora, antes de vender abrirá la caja con su sencillo. Las ventas de antes siguen como estaban.'
            : 'Desde ahora venderá sin abrir la caja, y la Caja sale del menú. Las cajas de antes siguen como estaban.',
          si: valor ? 'Prender' : 'Apagar',
        });
        if (!si) return;
        C.guardar('reglas', { regla: 'llevar-caja', valor, desde: Date.now() });
        C.avisar(valor ? 'La caja está prendida' : 'La caja está apagada');
        C.repintar();
      };
    },
  });
})();
