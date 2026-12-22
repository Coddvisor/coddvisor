/* Coddvisor, maqueta del Básico sin RUC: el inicio (#inicio). Persona A.
   El de la dueña es una lista de tareas (EX-07); el de quien vende, lo cobrado hoy, «Entró» y «Salió» (RF-CAJ-06).
   La base común del plan (Paso 0) todavía no está: no hay ayudantes, fiado, gastos que se repiten ni meta. Lo que
   falta es un ejemplo de aquí (D.inicioEjemplo), sale marcado «Propuesta» y se reemplaza cuando la base lo traiga. */

(function () {
  'use strict';
  const C = window.C;
  const D = window.D;

  // Montos en céntimos. Los topes y las cuotas del régimen simple son datos con fecha. Los revisa un contador.
  D.regimenSimple = {
    nombre: 'Nuevo RUS', desde: '2017-01-01', avisaDesde: 80,
    categorias: [{ numero: 1, tope: 500000, cuota: 2000 }, { numero: 2, tope: 800000, cuota: 5000 }],
    siguientes: 'el Régimen Especial, el MYPE Tributario o el General',
  };
  D.inicioEjemplo = {
    leDeben: { total: 18500, personas: 3 },
    repiten: { total: 90000, cuantos: 1, nombre: 'el alquiler del local' },
    meta: 700000,
    porResolver: [
      { icono: 'clock', texto: 'Carmen le debe S/ 60.00 y venció ayer.', accion: 'Recordar' },
      { icono: 'package', texto: 'Se vendió un aceite que figuraba sin stock.', accion: 'Revisar' },
    ],
  };

  const activas = (col) => C.lista(col).filter((f) => f.estado === 'activo');
  const sumar = (filas) => filas.reduce((s, f) => s + (f.total ?? f.monto), 0);
  // Lo vendido menos lo devuelto, desde «desde» hasta ahora
  const vendido = (desde) => sumar(activas('ventas').filter((v) => v.fecha >= desde))
    - sumar(activas('reversos').filter((r) => r.fecha >= desde));
  const comprado = (desde) => sumar(activas('gastos').filter((g) => g.fecha >= desde && g.tipo === 'compra' && g.situacion === 'registrado'));

  const boton = (clase, ruta, icono, texto) => `<a class="btn ${clase}" href="${ruta}">${C.icono(icono)}${C.esc(texto)}</a>`;
  const tarjeta = (contenido, marca = '') => `<section class="tarjeta" ${marca}>${contenido}</section>`;
  const pendiente = (texto) => `<button type="button" class="btn btn-2" data-pendiente>${C.esc(texto)}</button>`;
  const barra = (parte, total, nombre) => `<progress class="inicio__barra" max="100" value="${Math.min(100, Math.round((parte / total) * 100))}" aria-label="${C.esc(nombre)}"></progress>`;
  const estado = (icono, texto) => `<p class="inicio__estado">${C.icono(icono)}<span>${C.esc(texto)}</span></p>`;

  function medidor(mes) {
    const r = D.regimenSimple;
    const venta = vendido(mes);
    const compra = comprado(mes);
    const usado = Math.max(venta, compra);
    const [primera] = r.categorias;
    const toca = r.categorias.find((c) => usado <= c.tope);
    const base = compra > venta ? 'compró' : 'vendió';
    let icono = 'info';
    let texto = `Este mes ${base} ${C.soles(usado)} de los ${C.soles(primera.tope)} de la categoría ${primera.numero}. Si sacara su RUC, pagaría ${C.soles(primera.cuota)} al mes.`;
    if (!toca) {
      icono = 'alert';
      texto = `Este mes ${base} ${C.soles(usado)} y pasó el tope del ${r.nombre}. Le toca otro régimen: ${r.siguientes}.`;
    } else if (toca !== primera) {
      icono = 'alert';
      texto = `Este mes ${base} ${C.soles(usado)}: pasó por ${C.soles(usado - primera.tope)} la categoría ${primera.numero}. Le toca la categoría ${toca.numero} y pagaría ${C.soles(toca.cuota)} al mes.`;
    } else if (usado * 100 >= primera.tope * r.avisaDesde) {
      icono = 'alert';
      texto = `Se acerca al tope. ${texto}`;
    }
    return tarjeta(`<h2>Su tope del ${C.esc(r.nombre)}</h2>${estado(icono, texto)}${barra(usado, (toca || r.categorias.at(-1)).tope, 'Cuánto lleva del tope')}
      ${compra ? '' : '<p class="texto-suave">No anotó compras este mes: se mide solo lo vendido.</p>'}
      <div class="inicio__pie">${pendiente('Cómo sacar su RUC')}<span class="texto-suave">Lo revisa un contador</span></div>`, 'data-medidor');
  }

  function duenia(hayVentas) {
    const e = D.inicioEjemplo;
    const mes = C.inicioDelMes(C.ahora());
    const turno = C.regla('llevar-caja') ? C.turnoAbierto() : null;
    const acciones = `<div class="inicio__acciones">${boton('btn-1', '#vender', 'shopping-cart', 'Vender')}${boton('btn-2', '#gastos/nuevo-gasto', 'minus', 'Registrar gasto')}${boton('btn-2', '#gastos/nuevo', 'shopping-bag', 'Anotar compra')}</div>`;
    if (!hayVentas) {
      const vacio = tarjeta(C.vacio({ icono: 'shopping-cart', titulo: 'Todavía no hay ventas', texto: 'Toque «Vender» para anotar la primera. Aquí verá lo que hay que hacer.' }));
      return acciones + vacio + (comprado(mes) ? medidor(mes) : '');
    }
    const lleva = vendido(mes);
    const falta = e.meta - lleva;
    const cifras = [
      turno ? tarjeta(C.cifra({ etiqueta: 'Tiene en la caja, en efectivo', valor: C.esperadoEnCaja(turno.id).efectivo })) : '',
      tarjeta(`${C.cifra({ etiqueta: 'Le deben', valor: e.leDeben.total, nota: `${e.leDeben.personas} personas ${C.propuesta()}` })}${pendiente('Ver quién')}`),
      tarjeta(`${C.cifra({ etiqueta: 'Por confirmar', valor: e.repiten.total, nota: `${C.esc(e.repiten.nombre)} ${C.propuesta()}` })}${pendiente('Confirmar')}`),
    ].join('');
    const meta = tarjeta(`<h2>Meta del mes ${C.propuesta()}</h2>
      <p class="inicio__texto">${falta > 0 ? `Le faltan ${C.esc(C.soles(falta))} para su meta.` : 'Llegó a su meta del mes.'}</p>${barra(lleva, e.meta, 'Cuánto lleva de la meta')}`);
    const resolver = tarjeta(`<h2>Por resolver ${C.propuesta()}</h2><div class="lista">${e.porResolver.map((x) => `<div class="fila"><span class="fila__ico">${C.icono(x.icono)}</span><span class="fila__texto">${C.esc(x.texto)}</span>${pendiente(x.accion)}</div>`).join('')}</div>`);
    return `${acciones}<div class="rejilla">${cifras}</div>${resolver}<div class="rejilla">${meta}${medidor(mes)}</div>`;
  }

  function vende(hayVentas) {
    const hoy = vendido(C.inicioDelDia(C.ahora()));
    return `${tarjeta(`${C.cifra({ etiqueta: 'Cobrado hoy', valor: hoy, grande: true })}${hayVentas ? '' : '<p class="texto-suave">Toque «Entró» para anotar la primera venta.</p>'}`)}
      <div class="acciones-par">${boton('btn-1', '#vender', 'arrow-down-left', 'Entró')}${boton('btn-2', '#gastos/nuevo-gasto', 'arrow-up-right', 'Salió')}</div>
      ${hayVentas ? `<div class="rejilla">${tarjeta(`${C.cifra({ etiqueta: 'Le deben', valor: D.inicioEjemplo.leDeben.total, nota: C.propuesta() })}${pendiente('Ver quién')}`)}</div>` : ''}`;
  }

  function dibujar(el, quien) {
    const hayVentas = activas('ventas').length > 0;
    const esVende = quien === 'vende';
    el.innerHTML = `<div class="pagina">
      <div class="cabeza"><div class="cabeza__titulo"><h1>Inicio</h1></div>
        <div class="cabeza__acciones">${C.propuesta('La maqueta todavía no tiene ayudantes: aquí se elige qué inicio mirar')}${C.pildoras('quien', [['duenia', 'Dueña'], ['vende', 'Quien vende']], esVende ? 'vende' : 'duenia', 'Quién lo mira')}</div></div>
      ${esVende ? vende(hayVentas) : duenia(hayVentas)}</div>`;
    const pagina = el.firstElementChild;
    pagina.addEventListener('change', (ev) => {
      if (ev.target.name === 'quien') C.ir(ev.target.value === 'vende' ? '#inicio/vende' : '#inicio');
    });
    pagina.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-pendiente]')) C.avisar('Esta pantalla todavía no está en la maqueta.', { icono: 'info' });
    });
  }

  C.ruta('#inicio', { titulo: 'Inicio', dibujar });
})();
