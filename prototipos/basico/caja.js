/* Coddvisor, maqueta del Básico sin RUC: la Caja (#caja). Persona B.
   Abrirla con su fondo (RF-CAJ-02), anotar entradas y salidas con su motivo
   (RF-CAJ-03), cerrarla viendo lo esperado (RF-CAJ-04) y la pantalla de la caja
   abierta (RF-CAJ-06). Con la caja apagada (RF-CAJ-07) esta pantalla no existe:
   la esconde el núcleo. Escribe en «turnos» y «movimientos». */

(function () {
  'use strict';

  const otrosMedios = () => D.medios.filter((m) => !m.caeEnCaja);

  // ---------- Abrir ----------

  function abrir() {
    const anteriores = C.lista('turnos').filter((t) => t.situacion === 'cerrada').sort((a, b) => b.cerrado - a.cerrado);
    const sugerido = anteriores.length ? anteriores[0].fondo : 10000;
    C.modal({
      titulo: 'Abrir la caja',
      cuerpo: `<div class="campo campo--monto">
          <label for="fondo">¿Con cuánto efectivo empieza?</label>
          <input id="fondo" inputmode="decimal" value="${(sugerido / 100).toFixed(2)}" autocomplete="off">
          <span class="campo__ayuda">Es el sencillo para dar vuelto. ${anteriores.length ? `La última vez empezó con ${C.soles(sugerido)}.` : ''}</span>
          <span class="campo__error" hidden></span>
        </div>`,
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (m) => m.cerrar() },
        {
          texto: 'Abrir la caja', clase: 'btn-1', alTocar(m) {
            const campo = m.el.querySelector('#fondo');
            const fondo = C.aCentimos(campo.value);
            if (fondo === null) return error(m.el, 'Escriba el monto, por ejemplo 100 o 100.50.');
            if (C.turnoAbierto()) return error(m.el, 'Ya hay una caja abierta.'); // RF-CAJ-02: nunca dos
            C.guardar('turnos', { abierto: Date.now(), fondo, cerrado: null, contado: null, situacion: 'abierta', explicacion: null });
            m.cerrar();
            C.avisar(`Caja abierta con ${C.soles(fondo)}`);
          },
        },
      ],
    });
  }

  function error(raiz, texto) {
    const e = raiz.querySelector('.campo__error');
    e.textContent = texto;
    e.hidden = false;
    e.closest('.campo').classList.add('campo--mal');
  }

  // ---------- Entradas y salidas ----------

  function anotar(tipo) {
    const turno = C.turnoAbierto();
    const motivos = D.motivosCaja[tipo];
    C.modal({
      titulo: tipo === 'entrada' ? 'Puso dinero en la caja' : 'Sacó dinero de la caja',
      cuerpo: `<p class="texto-suave">${tipo === 'entrada' ? 'Anote el dinero que pone en la caja y que no viene de una venta.' : 'Anote el dinero que saca para otra cosa. Si es para pagar algo del negocio, mejor use «Registrar gasto».'}</p>
        <div class="campo campo--monto"><label for="monto">Monto</label><input id="monto" inputmode="decimal" placeholder="0.00" autocomplete="off"></div>
        <div class="campo"><span class="campo__etiqueta">¿Para qué fue?</span>
          <div class="fichas">${motivos.map((x) => `<button class="ficha" data-motivo="${C.esc(x)}" aria-pressed="false">${C.esc(x)}</button>`).join('')}</div>
          <input id="motivo" placeholder="Escríbalo aquí o elija uno de arriba" autocomplete="off">
          <span class="campo__error" hidden></span>
        </div>`,
      alAbrir(el) {
        el.querySelectorAll('[data-motivo]').forEach((b) => (b.onclick = () => {
          el.querySelectorAll('[data-motivo]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          const campo = el.querySelector('#motivo');
          campo.value = b.dataset.motivo === 'Otro' ? '' : b.dataset.motivo;
          campo.focus();
        }));
      },
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (m) => m.cerrar() },
        {
          texto: 'Guardar', clase: 'btn-1', alTocar(m) {
            const monto = C.aCentimos(m.el.querySelector('#monto').value);
            const motivo = m.el.querySelector('#motivo').value.trim();
            if (!monto) return error(m.el, 'Escriba el monto.');
            if (!motivo) return error(m.el, 'Escriba para qué fue y se guarda.'); // RF-CAJ-03
            const hay = C.esperadoEnCaja(turno.id).efectivo;
            if (tipo === 'salida' && monto > hay) return error(m.el, `En la caja debe haber ${C.soles(hay)}. No alcanza para sacar ${C.soles(monto)}.`);
            C.guardar('movimientos', { turno: turno.id, fecha: Date.now(), tipo, monto, motivo });
            m.cerrar();
            C.avisar(tipo === 'entrada' ? `Anotado: puso ${C.soles(monto)}` : `Anotado: sacó ${C.soles(monto)}`);
          },
        },
      ],
    });
  }

  // ---------- Cerrar ----------

  function diferenciaTexto(dif, tolerancia) {
    if (dif === 0) return '<span class="insignia insignia--bien">Cuadra</span>';
    const dentro = Math.abs(dif) <= tolerancia;
    const clase = dentro ? 'insignia--ojo' : 'insignia--mal';
    return `<span class="insignia ${clase}">${dif > 0 ? 'Sobran' : 'Faltan'} ${C.soles(Math.abs(dif))}</span>`;
  }

  function cerrar() {
    const turno = C.turnoAbierto();
    const tolerancia = C.regla('tolerancia-caja');
    // Primero se cuenta sin ver lo esperado (RF-CAJ-04); después se ve la cuenta.
    const m = C.modal({
      titulo: 'Cerrar la caja',
      cuerpo: `<div data-paso="1" class="campo campo--monto">
          <label for="contado">Cuente el efectivo que hay en la caja. ¿Cuánto suma?</label>
          <input id="contado" inputmode="decimal" placeholder="0.00" autocomplete="off">
          <span class="campo__ayuda">Cuente billetes y monedas, también el fondo con el que abrió. ${C.propuesta('El dueño cuenta primero y después ve lo esperado (RF-CAJ-04).')}</span>
          <span class="campo__error" hidden></span>
        </div>
        <div data-paso="2" hidden></div>`,
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (x) => x.cerrar() },
        { texto: 'Ver la cuenta', clase: 'btn-1', alTocar: () => paso2() },
      ],
    });

    let contado = null;
    function paso2() {
      contado = C.aCentimos(m.el.querySelector('#contado').value);
      if (contado === null) return error(m.el, 'Escriba cuánto contó, por ejemplo 245.50.');
      const e = C.esperadoEnCaja(turno.id);
      const dif = contado - e.efectivo;
      const fuera = Math.abs(dif) > tolerancia;
      m.el.querySelector('[data-paso="1"]').hidden = true;
      const p2 = m.el.querySelector('[data-paso="2"]');
      p2.hidden = false;
      p2.innerHTML = `<div class="desglose">
          <div class="desglose__fila"><span>Debía tener en efectivo</span><span class="monto">${C.soles(e.efectivo)}</span></div>
          <div class="desglose__fila"><span>Usted contó</span><span class="monto">${C.soles(contado)}</span></div>
          <div class="desglose__fila desglose__fila--total"><span>Diferencia</span>${diferenciaTexto(dif, tolerancia)}</div>
        </div>
        ${dif !== 0 && !fuera ? `<p class="texto-suave">Es una diferencia chica, de ${C.soles(tolerancia)} o menos. Queda anotada y puede cerrar tranquilo.</p>` : ''}
        ${fuera ? `<div class="campo"><label for="explicacion">La diferencia es de más de ${C.soles(tolerancia)}. ¿Qué cree que pudo pasar?</label><input id="explicacion" placeholder="Por ejemplo, di vuelto de más" autocomplete="off"><span class="campo__error" hidden></span></div>` : ''}
        ${otrosMedios().some((x) => e.porMedio[x.id]) ? `<div class="campo"><span class="campo__etiqueta">Lo que cobró por otros medios no está en la caja. Revise que llegó a su cuenta o a su app.</span><div class="desglose">${otrosMedios().map((x) => `<div class="desglose__fila"><span>${C.esc(x.nombre)}</span><span class="monto">${C.soles(e.porMedio[x.id] || 0)}</span></div>`).join('')}</div></div>` : ''}`;
      const pie = m.el.querySelector('.modal__pie');
      pie.innerHTML = '<button class="btn btn-2" data-volver>Contar de nuevo</button><button class="btn btn-1" data-cerrar-caja>Cerrar la caja</button>';
      pie.querySelector('[data-volver]').onclick = () => {
        m.el.querySelector('[data-paso="1"]').hidden = false;
        p2.hidden = true;
        pie.innerHTML = '<button class="btn btn-2" data-v>Volver</button><button class="btn btn-1" data-c>Ver la cuenta</button>';
        pie.querySelector('[data-v]').onclick = () => m.cerrar();
        pie.querySelector('[data-c]').onclick = () => paso2();
      };
      pie.querySelector('[data-cerrar-caja]').onclick = () => {
        const exp = fuera ? m.el.querySelector('#explicacion').value.trim() : null;
        if (fuera && !exp) return error(p2, 'Anote qué pudo pasar y podrá cerrar.');
        const cuenta = { efectivo: contado };
        for (const x of otrosMedios()) cuenta[x.id] = e.porMedio[x.id] || 0;
        C.guardar('turnos', Object.assign({}, turno, { cerrado: Date.now(), contado: cuenta, situacion: 'cerrada', explicacion: exp }));
        m.cerrar();
        C.avisar(dif === 0 ? 'Caja cerrada. Todo cuadra' : 'Caja cerrada. La diferencia quedó anotada');
      };
    }
  }

  // ---------- El detalle de una caja cerrada ----------

  function detalle(turno) {
    const e = C.esperadoEnCaja(turno.id);
    const dif = turno.contado.efectivo - e.efectivo;
    C.modal({
      titulo: `Caja del ${C.dia(turno.abierto).toLowerCase() === 'hoy' ? 'día de hoy' : C.fecha(turno.abierto)}`,
      cuerpo: `<p class="texto-suave">Abierta a las ${C.hora(turno.abierto)} y cerrada a las ${C.hora(turno.cerrado)}. Una caja cerrada ya no se vuelve a abrir.</p>
        ${desglose(e)}
        <div class="desglose">
          <div class="desglose__fila"><span>Contado al cerrar</span><span class="monto">${C.soles(turno.contado.efectivo)}</span></div>
          <div class="desglose__fila desglose__fila--total"><span>Diferencia</span>${diferenciaTexto(dif, C.regla('tolerancia-caja'))}</div>
        </div>
        ${turno.explicacion ? `<div class="aviso aviso--ojo">${C.icono('info')}<span>${C.esc(turno.explicacion)}</span></div>` : ''}
        ${porOtrosMedios(e)}`,
    });
  }

  function desglose(e) {
    const fila = (texto, monto, signo) => `<div class="desglose__fila"><span>${texto}</span><span class="monto ${signo === '-' && monto ? 'monto--menos' : ''}">${signo === '-' && monto ? '−' : ''}${C.soles(monto)}</span></div>`;
    return `<div class="desglose">
      ${fila('Sencillo con el que abrió', e.fondo)}
      ${fila(`Ventas en efectivo`, e.ventasEfectivo)}
      ${fila('Dinero que puso', e.entradas)}
      ${fila('Dinero que sacó', e.salidas, '-')}
      ${fila('Pagos hechos con la caja', e.gastos, '-')}
      <div class="desglose__fila desglose__fila--total"><span>Debe tener en efectivo</span><span class="monto">${C.soles(e.efectivo)}</span></div>
    </div>`;
  }

  function porOtrosMedios(e) {
    return `<div class="desglose">${otrosMedios().map((x) => `<div class="desglose__fila"><span>${C.esc(x.nombre)}</span><span class="monto">${C.soles(e.porMedio[x.id] || 0)}</span></div>`).join('')}</div>`;
  }

  // ---------- La pantalla ----------

  function cerrada(el) {
    const cerradas = C.lista('turnos').filter((t) => t.situacion === 'cerrada').sort((a, b) => b.cerrado - a.cerrado);
    const tolerancia = C.regla('tolerancia-caja');
    el.innerHTML = `<div class="pagina pagina--angosta">
      <div class="cabeza"><div class="cabeza__titulo"><h1>Caja</h1><span class="cabeza__sub">Cerrada</span></div></div>
      <div class="tarjeta">
        <div class="vacio">${C.icono('wallet')}<h2>La caja está cerrada</h2><p>Ábrala con el sencillo con el que empieza el día y ya puede vender.</p></div>
        <button class="btn btn-1 btn-ancho" data-accion="abrir">Abrir la caja</button>
      </div>
      <div class="tarjeta tarjeta--plana">
        <div class="tarjeta__cabeza"><h2>Cajas de otros días</h2></div>
        <div class="lista">${cerradas.slice(0, 30).map((t) => {
          const e = C.esperadoEnCaja(t.id);
          const dif = t.contado.efectivo - e.efectivo;
          const cobrado = Object.values(e.porMedio).reduce((s, x) => s + x, 0);
          return `<a class="fila fila--enlace" data-turno="${t.id}">
            <span class="fila__ico">${C.icono('wallet')}</span>
            <span class="fila__texto"><strong>${C.dia(t.abierto)}</strong><span>${C.hora(t.abierto)} a ${C.hora(t.cerrado)}, cobrado ${C.soles(cobrado)}</span></span>
            <span class="fila__fin">${diferenciaTexto(dif, tolerancia)}</span>
          </a>`;
        }).join('') || C.vacio({ icono: 'history', titulo: 'Aquí verá sus cajas cerradas' })}</div>
      </div>
    </div>`;
    el.querySelector('[data-accion="abrir"]').onclick = abrir;
    el.querySelectorAll('a[data-turno]').forEach((a) => (a.onclick = () => detalle(C.buscar('turnos', a.dataset.turno))));
  }

  function abierta(el, turno) {
    const e = C.esperadoEnCaja(turno.id);
    const cobrado = Object.values(e.porMedio).reduce((s, x) => s + x, 0);
    const movs = [
      { fecha: turno.abierto, texto: 'Abrió la caja', detalle: 'Sencillo', monto: turno.fondo, signo: '+', icono: 'wallet' },
      ...C.movimientosDelTurno(turno.id).map((m) => ({ fecha: m.fecha, texto: m.motivo, detalle: m.tipo === 'entrada' ? 'Puso' : 'Sacó', monto: m.monto, signo: m.tipo === 'entrada' ? '+' : '-', icono: m.tipo === 'entrada' ? 'arrow-down-left' : 'arrow-up-right' })),
      ...C.gastosDelTurno(turno.id).map((g) => ({ fecha: g.fecha, texto: g.detalle || g.categoria, detalle: g.tipo === 'compra' ? 'Compra' : 'Gasto', monto: g.monto, signo: '-', icono: 'shopping-bag', ruta: `#gastos/${g.id}` })),
    ].sort((a, b) => b.fecha - a.fecha);

    el.innerHTML = `<div class="pagina">
      <div class="cabeza">
        <div class="cabeza__titulo"><h1>Caja</h1><span class="cabeza__sub">Abierta desde las ${C.hora(turno.abierto)}${C.dia(turno.abierto) === 'Hoy' ? '' : `, ${C.dia(turno.abierto).toLowerCase()}`}</span></div>
        <div class="cabeza__acciones"><button class="btn btn-3" data-accion="cerrar">${C.icono('lock')}Cerrar la caja</button></div>
      </div>
      ${C.dia(turno.abierto) !== 'Hoy' ? `<div class="aviso aviso--ojo">${C.icono('alert')}<span>Esta caja se abrió ${C.dia(turno.abierto).toLowerCase()} y sigue abierta. Le conviene cerrarla para empezar el día con la cuenta limpia.</span></div>` : ''}
      <div class="tarjeta">
        ${C.cifra({ etiqueta: 'Lo que cobró en esta caja', valor: C.soles(cobrado), nota: e.ventas ? `${e.ventas} ${e.ventas === 1 ? 'venta' : 'ventas'}, en efectivo y otros medios` : 'Todavía no hay ventas. Toque «Vender», elija lo que se lleva y cobre.', grande: true })}
        <div class="acciones-par">
          <a class="btn btn-1" href="#vender">${C.icono('shopping-cart')}Vender</a>
          <a class="btn btn-2" href="#gastos/nuevo">${C.icono('shopping-bag')}Registrar gasto</a>
        </div>
      </div>
      <div class="rejilla">
        <div class="tarjeta">
          ${C.cifra({ etiqueta: 'Debe tener en efectivo', valor: C.soles(e.efectivo) })}
          ${desglose(e)}
          <div class="acciones-par">
            <button class="btn btn-3 btn-chico" data-accion="entrada">${C.icono('arrow-down-left')}Poner dinero</button>
            <button class="btn btn-3 btn-chico" data-accion="salida">${C.icono('arrow-up-right')}Sacar dinero</button>
          </div>
        </div>
        <div class="tarjeta">
          ${C.cifra({ etiqueta: 'Lo que cobró por otros medios', valor: C.soles(cobrado - e.ventasEfectivo), nota: 'No entra a la caja: llega a su cuenta o a su app.' })}
          ${porOtrosMedios(e)}
        </div>
      </div>
      <div class="tarjeta tarjeta--plana">
        <div class="tarjeta__cabeza"><h2>Lo que entró y salió de la caja</h2><span class="texto-suave">Aparte de las ventas</span></div>
        <div class="lista">${movs.map((m) => `<${m.ruta ? `a href="${m.ruta}"` : 'div'} class="fila ${m.ruta ? 'fila--enlace' : ''}">
            <span class="fila__ico">${C.icono(m.icono)}</span>
            <span class="fila__texto"><strong>${C.esc(m.texto)}</strong><span>${m.detalle}, ${C.hora(m.fecha)}</span></span>
            <span class="monto ${m.signo === '-' ? 'monto--menos' : ''}">${m.signo === '-' ? '−' : '+'}${C.soles(m.monto)}</span>
          </${m.ruta ? 'a' : 'div'}>`).join('')}</div>
      </div>
    </div>`;
    el.querySelector('[data-accion="cerrar"]').onclick = cerrar;
    el.querySelector('[data-accion="entrada"]').onclick = () => anotar('entrada');
    el.querySelector('[data-accion="salida"]').onclick = () => anotar('salida');
  }

  C.ruta('#caja', {
    titulo: 'Caja',
    dibujar(el) {
      const turno = C.turnoAbierto();
      if (turno) abierta(el, turno);
      else cerrada(el);
    },
  });

  // La caja se vuelve a dibujar cuando cambian los datos y se está viendo.
  C.alCambiar(() => {
    if ((location.hash || '').startsWith('#caja')) C.repintar();
  });
})();
