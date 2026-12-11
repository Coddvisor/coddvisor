/* Coddvisor, maqueta del Básico sin RUC: Gastos y compras (#gastos,
   #gastos/nuevo, #gastos/<id>). Persona B.
   Un solo registro con su tipo: «compra» (lo que compra para vender) o «gasto»
   (luz, agua, alquiler...). Las compras no cambian los productos: este plan no
   lleva stock. Si la caja está abierta y se paga en efectivo, se puede pagar
   con dinero de la caja y se resta de lo esperado. Escribe en «gastos». */

(function () {
  'use strict';

  const TIPOS = {
    compra: { nombre: 'Compra', largo: 'Compra para vender', ayuda: 'Productos, insumos o cualquier cosa que compra para volver a vender.', icono: 'shopping-bag' },
    gasto: { nombre: 'Gasto', largo: 'Gasto del negocio', ayuda: 'Lo que paga para que su negocio funcione: luz, agua, alquiler, bolsas, movilidad y más.', icono: 'receipt' },
  };
  const PERIODOS = [
    { id: 'hoy', nombre: 'Hoy' },
    { id: 'semana', nombre: 'Últimos 7 días' },
    { id: 'mes', nombre: 'Este mes' },
    { id: 'todo', nombre: 'Todo' },
  ];
  const filtro = { tipo: 'todos', periodo: 'mes' };

  function desdeDe(periodo) {
    const hoy = C.inicioDelDia(Date.now());
    if (periodo === 'hoy') return hoy;
    if (periodo === 'semana') return hoy - 6 * 86400000;
    if (periodo === 'mes') {
      const d = new Date(hoy);
      d.setDate(1);
      return d.getTime();
    }
    return 0;
  }

  // ---------- La lista ----------

  function lista(el) {
    const desde = desdeDe(filtro.periodo);
    const delPeriodo = C.lista('gastos').filter((g) => g.fecha >= desde).sort((a, b) => b.fecha - a.fecha);
    const vigentes = delPeriodo.filter((g) => g.situacion === 'registrado');
    const suma = (tipo) => vigentes.filter((g) => g.tipo === tipo).reduce((s, g) => s + g.monto, 0);
    const filas = delPeriodo.filter((g) => filtro.tipo === 'todos' || g.tipo === filtro.tipo);
    const periodo = PERIODOS.find((p) => p.id === filtro.periodo).nombre.toLowerCase();

    let dia = null;
    const html = filas.map((g) => {
      const d = C.dia(g.fecha);
      const separador = d !== dia ? `<div class="separador-dia">${d}</div>` : '';
      dia = d;
      const anulado = g.situacion === 'anulado';
      return `${separador}<a class="fila fila--enlace ${anulado ? 'fila--apagada' : ''}" href="#gastos/${g.id}">
        <span class="fila__ico">${C.icono(TIPOS[g.tipo].icono)}</span>
        <span class="fila__texto"><strong>${C.esc(g.detalle || g.categoria)}</strong><span>${TIPOS[g.tipo].nombre}, ${C.esc(g.categoria)}${g.proveedor ? `, ${C.esc(g.proveedor)}` : ''}</span></span>
        <span class="fila__fin"><span class="monto">${C.soles(g.monto)}</span>${anulado ? '<span class="insignia insignia--mal">Anulado</span>' : `<span class="insignia">${C.esc(C.medio(g.medio).nombre)}${g.turno ? ', de la caja' : ''}</span>`}</span>
      </a>`;
    }).join('');

    el.innerHTML = `<div class="pagina">
      <div class="cabeza">
        <div class="cabeza__titulo"><h1>Gastos y compras</h1><span class="cabeza__sub">Todo lo que paga por su negocio</span></div>
        <div class="cabeza__acciones"><a class="btn btn-1" href="#gastos/nuevo">${C.icono('plus')}Registrar gasto</a></div>
      </div>
      <div class="rejilla">
        <div class="tarjeta">${C.cifra({ etiqueta: `Compras, ${periodo}`, valor: C.soles(suma('compra')), nota: 'Lo que compró para vender' })}</div>
        <div class="tarjeta">${C.cifra({ etiqueta: `Gastos, ${periodo}`, valor: C.soles(suma('gasto')), nota: 'Lo que pagó para atender' })}</div>
      </div>
      <div class="cabeza">
        <div class="segmento" role="group" aria-label="Tipo">${[['todos', 'Todos'], ['compra', 'Compras'], ['gasto', 'Gastos']].map(([id, n]) => `<button data-tipo="${id}" aria-pressed="${filtro.tipo === id}">${n}</button>`).join('')}</div>
        <div class="fichas" role="group" aria-label="Cuándo">${PERIODOS.map((p) => `<button class="ficha" data-periodo="${p.id}" aria-pressed="${filtro.periodo === p.id}">${p.nombre}</button>`).join('')}</div>
      </div>
      <div class="tarjeta tarjeta--plana"><div class="lista">${html || C.vacio({ icono: 'shopping-bag', titulo: 'No anotó pagos en estas fechas', texto: 'Cuando pague algo de su negocio, anótelo aquí. Así sabe cuánto le queda de lo que vende.', accion: { texto: 'Registrar gasto', ruta: '#gastos/nuevo' } })}</div></div>
    </div>`;
    el.querySelectorAll('[data-tipo]').forEach((b) => (b.onclick = () => { filtro.tipo = b.dataset.tipo; lista(el); }));
    el.querySelectorAll('[data-periodo]').forEach((b) => (b.onclick = () => { filtro.periodo = b.dataset.periodo; lista(el); }));
  }

  // ---------- Registrar ----------

  function nuevo(el) {
    const f = { tipo: 'compra', categoria: null, medio: 'efectivo', deCaja: true };
    const proveedores = [...new Set(C.lista('gastos').map((g) => g.proveedor).filter(Boolean))].sort();
    const hoy = new Date();
    const hoyTexto = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

    el.innerHTML = `<div class="pagina pagina--angosta">
      <a class="volver" href="#gastos">${C.icono('arrow-left')}Gastos y compras</a>
      <div class="cabeza"><div class="cabeza__titulo"><h1>Registrar gasto</h1></div></div>
      <form class="tarjeta" novalidate>
        <div class="campo"><span class="campo__etiqueta">¿Qué tipo de pago es?</span>
          <div class="segmento segmento--ancho" role="group">${Object.entries(TIPOS).map(([id, t]) => `<button type="button" data-tipo="${id}">${t.largo}</button>`).join('')}</div>
          <span class="campo__ayuda" data-ayuda-tipo></span>
        </div>
        <div class="campo campo--monto"><label for="monto">Monto</label><input id="monto" inputmode="decimal" placeholder="0.00" autocomplete="off"></div>
        <div class="campo"><span class="campo__etiqueta">¿De qué fue?</span><div class="fichas" data-categorias></div></div>
        <div class="formulario">
          <div class="campo"><label for="proveedor">¿A quién le pagó? <span class="texto-suave">(si quiere)</span></label><input id="proveedor" list="proveedores" autocomplete="off"><datalist id="proveedores">${proveedores.map((p) => `<option value="${C.esc(p)}">`).join('')}</datalist></div>
          <div class="campo"><label for="fecha">Fecha</label><input id="fecha" type="date" value="${hoyTexto}" max="${hoyTexto}"></div>
          <div class="campo entero"><label for="detalle">¿Qué fue? <span class="texto-suave">(si quiere)</span></label><input id="detalle" placeholder="Por ejemplo, arroz y azúcar para la semana" autocomplete="off"></div>
        </div>
        <div class="campo"><span class="campo__etiqueta">¿Cómo pagó?</span><div class="fichas">${D.medios.map((m) => `<button type="button" class="ficha" data-medio="${m.id}">${C.esc(m.nombre)}</button>`).join('')}</div></div>
        <label class="casilla" data-caja hidden><input type="checkbox" id="decaja" checked><span>Lo pagué con dinero de la caja <span class="texto-suave" data-caja-nota></span></span></label>
        <span class="campo__error" hidden></span>
        <button class="btn btn-1 btn-ancho" type="submit">Guardar</button>
      </form>
    </div>`;

    const form = el.querySelector('form');
    const turno = C.regla('llevar-caja') ? C.turnoAbierto() : null;

    function pintar() {
      form.querySelectorAll('[data-tipo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tipo === f.tipo)));
      form.querySelector('[data-ayuda-tipo]').textContent = TIPOS[f.tipo].ayuda;
      const cats = D.categoriasGasto[f.tipo];
      if (!cats.includes(f.categoria)) f.categoria = null;
      form.querySelector('[data-categorias]').innerHTML = cats.map((c) => `<button type="button" class="ficha" data-categoria="${C.esc(c)}" aria-pressed="${f.categoria === c}">${C.esc(c)}</button>`).join('');
      form.querySelectorAll('[data-categoria]').forEach((b) => (b.onclick = () => { f.categoria = b.dataset.categoria; pintar(); }));
      form.querySelectorAll('[data-medio]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.medio === f.medio)));
      // Solo con una caja abierta, en efectivo y con fecha de hoy (PLAN.md, «El reparto»).
      const puedeCaja = turno && C.medio(f.medio).caeEnCaja && form.querySelector('#fecha').value === hoyTexto;
      form.querySelector('[data-caja]').hidden = !puedeCaja;
      if (puedeCaja) form.querySelector('[data-caja-nota]').textContent = `(en la caja debe haber ${C.soles(C.esperadoEnCaja(turno.id).efectivo)})`;
    }
    form.querySelectorAll('[data-tipo]').forEach((b) => (b.onclick = () => { f.tipo = b.dataset.tipo; pintar(); }));
    form.querySelectorAll('[data-medio]').forEach((b) => (b.onclick = () => { f.medio = b.dataset.medio; pintar(); }));
    form.querySelector('#fecha').onchange = pintar;
    pintar();
    form.querySelector('#monto').focus();

    form.onsubmit = (e) => {
      e.preventDefault();
      const err = form.querySelector('.campo__error');
      const mal = (t) => { err.textContent = t; err.hidden = false; };
      const monto = C.aCentimos(form.querySelector('#monto').value);
      if (!monto) return mal('Escriba cuánto pagó, por ejemplo 35 o 35.50.');
      if (!f.categoria) return mal('Elija de qué fue el pago.');
      const [a, m, d] = form.querySelector('#fecha').value.split('-').map(Number);
      const esHoy = form.querySelector('#fecha').value === hoyTexto;
      const fecha = esHoy ? Date.now() : new Date(a, m - 1, d, 12).getTime();
      const deCaja = !form.querySelector('[data-caja]').hidden && form.querySelector('#decaja').checked;
      if (deCaja) {
        const hay = C.esperadoEnCaja(turno.id).efectivo;
        if (monto > hay) return mal(`En la caja debe haber ${C.soles(hay)}. No alcanza para pagar ${C.soles(monto)}. Si lo pagó con otro dinero, quite la marca de la caja.`);
      }
      const g = C.guardar('gastos', {
        fecha, tipo: f.tipo, categoria: f.categoria, proveedor: form.querySelector('#proveedor').value.trim(),
        detalle: form.querySelector('#detalle').value.trim(), monto, medio: f.medio,
        turno: deCaja ? turno.id : null, situacion: 'registrado', anulado: null,
      });
      C.avisar(`Anotado: ${TIPOS[g.tipo].nombre.toLowerCase()} de ${C.soles(monto)}${deCaja ? ', pagado con la caja' : ''}`);
      C.ir(deCaja ? '#caja' : '#gastos');
    };
  }

  // ---------- El detalle ----------

  function detalle(el, id) {
    const g = C.buscar('gastos', id);
    if (!g || g.estado === 'eliminado') {
      el.innerHTML = `<div class="pagina">${C.vacio({ icono: 'shopping-bag', titulo: 'Este pago ya no está', accion: { texto: 'Ver gastos y compras', ruta: '#gastos' } })}</div>`;
      return;
    }
    const turno = g.turno ? C.buscar('turnos', g.turno) : null;
    const anulado = g.situacion === 'anulado';
    const deCajaCerrada = turno && turno.situacion === 'cerrada';
    const fila = (a, b) => `<div class="desglose__fila"><span>${a}</span><span>${b}</span></div>`;
    el.innerHTML = `<div class="pagina pagina--angosta">
      <a class="volver" href="#gastos">${C.icono('arrow-left')}Gastos y compras</a>
      <div class="cabeza">
        <div class="cabeza__titulo"><h1>${C.esc(g.detalle || g.categoria)}</h1><span class="cabeza__sub">${TIPOS[g.tipo].largo}, ${C.dia(g.fecha).toLowerCase()} a las ${C.hora(g.fecha)}</span></div>
        ${anulado ? '<span class="insignia insignia--mal">Anulado</span>' : ''}
      </div>
      ${anulado ? `<div class="aviso aviso--mal">${C.icono('ban')}<span>Se anuló el ${C.fecha(g.anulado.fecha)} a las ${C.hora(g.anulado.fecha)}: ${C.esc(g.anulado.motivo)}. Ya no cuenta en sus informes${g.turno ? ' ni en la caja' : ''}.</span></div>` : ''}
      <div class="tarjeta">
        ${C.cifra({ etiqueta: 'Monto', valor: C.soles(g.monto), grande: true })}
        <div class="desglose">
          ${fila('Categoría', C.esc(g.categoria))}
          ${fila('A quién le pagó', C.esc(g.proveedor || 'No lo anotó'))}
          ${fila('Cómo pagó', C.esc(C.medio(g.medio).nombre))}
          ${fila('¿Salió de la caja?', turno ? `Sí, la del ${C.fecha(turno.abierto)}${deCajaCerrada ? ' (ya cerrada)' : ''}` : 'No')}
        </div>
      </div>
      ${anulado ? '' : deCajaCerrada
        ? `<div class="aviso">${C.icono('info')}<span>Este pago salió de una caja que ya se cerró, por eso no se anula. Si fue un error, ponga ese dinero en la caja de hoy con «Poner dinero». ${C.propuesta()}</span></div>`
        : '<button class="btn btn-3" data-accion="anular">' + C.icono('ban') + 'Anular</button>'}
    </div>`;
    const b = el.querySelector('[data-accion="anular"]');
    if (b) b.onclick = () => anular(g);
  }

  function anular(g) {
    C.modal({
      titulo: '¿Anular este pago?',
      cuerpo: `<p>Deja de contar en sus informes${g.turno ? ' y vuelve a la cuenta de la caja' : ''}. No se borra: queda anotado que lo anuló.</p>
        <div class="campo"><label for="motivo">¿Por qué lo anula?</label><input id="motivo" placeholder="Por ejemplo, lo registré dos veces" autocomplete="off"><span class="campo__error" hidden></span></div>`,
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (m) => m.cerrar() },
        {
          texto: 'Anular', clase: 'btn-peligro', alTocar(m) {
            const motivo = m.el.querySelector('#motivo').value.trim();
            if (!motivo) {
              const e = m.el.querySelector('.campo__error');
              e.textContent = 'Escriba por qué lo anula y listo.';
              e.hidden = false;
              return;
            }
            C.guardar('gastos', Object.assign({}, g, { situacion: 'anulado', anulado: { fecha: Date.now(), motivo } }));
            m.cerrar();
            C.avisar('Listo, se anuló');
            C.repintar();
          },
        },
      ],
    });
  }

  C.ruta('#gastos', {
    titulo: 'Gastos y compras',
    dibujar(el, param) {
      if (param === 'nuevo') nuevo(el);
      else if (param) detalle(el, param);
      else lista(el);
    },
  });
})();
