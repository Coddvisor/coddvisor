/* Coddvisor, maqueta del Básico sin RUC: Gastos y compras (#gastos,
   #gastos/nuevo, #gastos/<id>). Persona B.
   Un solo registro con su tipo: «compra» (lo que compra para vender) o «gasto»
   (luz, agua, alquiler...). Registrar un gasto es una salida con motivo
   (RF-CAJ-06, RF-CAJ-03): su motivo es la categoría. Las compras no cambian los
   productos: este plan no lleva stock. Si la caja está abierta y se paga con un
   medio que cae en la caja, se puede pagar con su dinero y se resta de lo
   esperado. Escribe en «gastos». Lo que cae en la caja se pregunta por caeEn
   del medio, nunca por su id. */

(function () {
  'use strict';

  const RUTA = '#gastos';
  // El nombre de la fila del menú: el título, «Volver» y la pestaña lo repiten (EX-22)
  const nombreFila = () => C.nombreDe(RUTA);

  /* Los tipos de lo que se paga. «compra» y «gasto» son valores del contrato (PLAN.md, «gastos»); su nombre, su ícono
     y su tono vienen de la base (C.tipoDeGasto, D.tiposDeGasto), los mismos de Reportes y la Caja (EX-22), y se leen
     cada vez que se dibuja. Aquí van solo las frases de esta pantalla: largo, bajo el título de la ficha; ayuda, bajo
     «¿Qué pagó?»; y el, en «Anular el gasto». Un tipo sin frases propias se dice con su nombre. */
  const FRASES = {
    compra: { largo: 'Compra de mercadería', ayuda: 'Compra de mercadería: lo que compra para vender.', el: 'la compra' },
    gasto: { largo: 'Gasto del negocio', ayuda: 'Gasto del negocio: luz, agua, alquiler, bolsas y lo demás que paga para atender.', el: 'el gasto' },
  };
  const tipo = (id) => {
    const t = C.tipoDeGasto(id);
    return Object.assign({ largo: t.nombre, ayuda: t.nombre, el: t.nombre.toLowerCase() }, FRASES[id], t);
  };
  const tipoDe = (g) => tipo(g.tipo);
  const tipos = () => (D.tiposDeGasto || []).map((t) => tipo(t.id));
  /* Los períodos que ofrece, de la base (D.periodos, C.elegirPeriodo): Hoy, Semana, Mes, Todo y Fechas, con el mismo
     nombre, la misma cuenta y la misma frase que en el Historial. Con Fechas, la persona elige Desde y Hasta. Todo no
     se nombra en la frase de la base (null): aquí, lo pagado es «en total», y la tabla, «Todos sus pagos». (Pedido de
     la persona del 11-dic-2026: «Estos no deben ser los únicos filtros, sino que también debe existir uno
     personalizado donde aparecen 2 calendarios, uno desde y otro hasta». Antes, Gastos y compras tenía su propia lista
     de cuatro y su propia cuenta.) */
  const PERIODOS = ['hoy', 'semana', 'mes', 'todo', 'fechas'];
  const EN_TOTAL = 'en total';
  /* Lo que se ve en la tabla: todo o un tipo. uno y varios cuentan («1 compra», «3 compras»); titulo y todos nombran
     la tabla («Compras de este mes», «Todas sus compras»). De un tipo, el nombre de la píldora, el título y lo que
     cuenta salen de la base (su nombre y su plural); aquí va solo «todos», que pide el género de la palabra. */
  const QUE = {
    todos: { nombre: 'Todos', uno: 'pago', varios: 'pagos', titulo: 'Pagos', todos: 'Todos sus pagos' },
    compra: { todos: 'Todas sus compras' },
    gasto: { todos: 'Todos sus gastos' },
  };
  const que = (id) => {
    if (id === 'todos') return QUE.todos;
    const t = C.tipoDeGasto(id);
    return Object.assign({ uno: t.nombre.toLowerCase(), varios: t.plural.toLowerCase(), todos: t.plural }, QUE[id], { nombre: t.plural, titulo: t.plural });
  };
  const opcionesDeQue = () => [['todos', QUE.todos.nombre], ...tipos().map((t) => [t.id, que(t.id).nombre])];
  // Propuesta: lo pagado otro día queda a mediodía de ese día (la hora no se pregunta)
  const MEDIODIA = 12;
  /* Lo que eligió la persona y la página de la tabla: siguen igual al abrir un registro y volver. De fábrica, el mes.
     fechas: Desde y Hasta en AAAA-MM-DD, solo con Fechas (null con los demás). Cuántos lleva una página es de la base
     (C.paginas, D.filasPorPagina); otro período, otra fecha u otro tipo vuelven a la primera. */
  const vista = { tipo: 'todos', periodo: 'mes', fechas: null, pagina: 1 };
  /* De dónde se llega a la lista, como en el Historial: la página se guarda solo al volver de un registro que se abrió
     desde ella; por el menú o desde otra pantalla, la página 1. 'lista', 'registro' (abierto desde la lista), 'otra'
     o null (se salió de Gastos y compras). recien: el id de lo que se acaba de guardar, para mostrarlo una vez.
     (Revisión independiente del 11-dic-2026, parte 2, M3: con Compras elegido y en la página 2, un gasto nuevo no se
     veía, y parecía que no se había guardado.) */
  let llegada = null;
  let recien = null;
  window.addEventListener('hashchange', () => {
    if (location.hash.split('/')[0] !== RUTA) llegada = null;
  });

  /* El rango de lo elegido, de la base (C.rangoDelPeriodo): { desde, hasta } en ms, con hasta excluido. La base solo
     avisa fechas que valen; si aun así no valen, Fechas vuelve a los días con que empieza, y el bloque los muestra. */
  function rangoDeLaVista() {
    const r = C.rangoDelPeriodo(vista.periodo, vista.fechas);
    if (r) return r;
    vista.fechas = C.fechasDelPeriodo(vista.periodo);
    return C.rangoDelPeriodo(vista.periodo, vista.fechas);
  }
  const enRango = (r, fecha) => fecha >= r.desde && fecha < r.hasta;

  const vigente = (g) => g.situacion === 'registrado';
  const suma = (lista) => lista.reduce((s, g) => s + (g.monto || 0), 0);
  const contar = (n, uno, varios) => `${C.numero(n)} ${n === 1 ? uno : varios}`;
  /* Lo anulado se dice igual en todas las pantallas, «sin contar»: «3 pagos, sin contar 2 anulados.», como las Ventas
     del Historial y de Reportes. (Revisión independiente del 11-dic-2026, parte 2, B2: decía «No suma los 2 anulados».) */
  const sinContar = (n) => `sin contar ${contar(n, 'anulado', 'anulados')}`;
  // El medio con su ícono delante (el que da la base, C.iconoDelMedio): el ícono nunca va solo (EX-18)
  const medioConIcono = (id) => `<span class="con-icono">${C.icono(C.iconoDelMedio(id))}${C.esc(C.medio(id).nombre)}</span>`;
  const insigniaAnulado = () => `<span class="insignia insignia--anulada">${C.icono('ban')}Anulado</span>`;

  // ---------- La lista ----------

  /* Una celda de la franja: su etiqueta y una sola cifra (EX-21), sin ícono. Sin nada vigente, «—», nunca un cero
     (EX-19). (Pedido de la persona del 11-dic-2026: «Y si son necesarios los iconos en los kpis?»; «Sí, quítalos».
     El ícono y el tono de cada tipo siguen en las filas de la tabla.) */
  function celdaCifra(marca, etiqueta, lista, nota) {
    return `<section class="tarjeta" ${marca}>${C.cifra({ etiqueta, valor: lista.length ? suma(lista) : null, nota })}</section>`;
  }

  /* EX-29: una fila por registro y una columna por dato, cinco. Qué se pagó va primero, con el ícono de su tipo en
     su tono, el mismo de Reportes y la Caja: en el celular queda fija, con el monto, y dice «Anulado» sin deslizar
     (EX-18). Debajo de la categoría va el detalle o, sin detalle, el tipo; en lo anulado va «Anulado» en su lugar (el
     detalle se ve en la ficha). En el celular, el detalle largo baja de renglón (estilo.css). Lo anulado va apagado: las celdas, el ícono del
     medio y el mosaico (la fila apagada de la base, .fila--apagada); la categoría sigue en la tinta del enlace de la fila, como
     el número de una venta anulada en el Historial. */
  const COLUMNAS = ['Qué pagó', 'Fecha', 'Le pagó a', 'Medio de pago', { titulo: 'Monto', der: true }];
  function filaGasto(g) {
    const t = tipoDe(g);
    const anulado = !vigente(g);
    const ruta = `${RUTA}/${g.id}`;
    const debajo = anulado ? insigniaAnulado() : `<span>${C.esc(g.detalle || t.nombre)}</span>`;
    return {
      ruta,
      clase: anulado ? 'fila--apagada' : '',
      celdas: [
        `<span class="con-icono">${C.mosaico(t.icono, t.tono)}<span class="doble"><a class="fila-enlace" href="${C.esc(ruta)}">${C.esc(g.categoria)}</a>${debajo}</span></span>`,
        `<span class="doble">${C.esc(C.fecha(g.fecha))}<span>${C.esc(C.hora(g.fecha))}</span></span>`,
        g.proveedor ? C.esc(g.proveedor) : null,
        g.turno ? `<span class="doble">${medioConIcono(g.medio)}<span>De la caja</span></span>` : medioConIcono(g.medio),
        C.soles(g.monto),
      ],
    };
  }

  /* Lo recién guardado, en la tabla ya dibujada: su fila se marca un momento (.fila--nueva, estilo.css) y se trae a
     la vista. Después de dibujar: la base lleva la pantalla arriba al cambiar de ruta. Lo mismo hace Productos; si
     otra pantalla lo necesita, es de la base. */
  function marcarNuevo(caja, ruta) {
    const fila = [...caja.querySelectorAll('tbody tr')].find((tr) => tr.dataset.ruta === ruta);
    if (!fila) return;
    fila.classList.add('fila--nueva');
    // Al medio de la pantalla: abajo la taparía el aviso de lo que se guardó
    requestAnimationFrame(() => fila.scrollIntoView({ block: 'center' }));
  }

  function lista(el) {
    // Solo al volver de un registro abierto desde la lista sigue la página de antes (llegada, arriba)
    if (llegada !== 'registro' && llegada !== 'lista') vista.pagina = 1;
    llegada = 'lista';
    /* Sin ningún pago, ni períodos, ni cifras, ni tipos: solo para qué sirve y el primer paso, con el botón ámbar
       debajo del mensaje (EX-14, EX-10). (Revisión en el visor del 11-dic-2026, parte 4, M10: antes salían los
       períodos, la franja con rayas y los tipos, y en el celular el mensaje quedaba debajo del pliegue.) */
    if (!C.lista('gastos').length) {
      el.innerHTML = `<div class="pagina" data-gastos>
        <div class="cabeza"><div class="cabeza__titulo"><h1>${C.esc(nombreFila())}</h1><span class="cabeza__sub">Lo que pagó para su negocio</span></div></div>
        <div class="tarjeta tarjeta--plana">${C.vacio({
          icono: 'shopping-bag',
          titulo: 'Todavía no registró pagos',
          texto: 'Anote aquí lo que paga para su negocio: la mercadería que compra para vender y los gastos, como la luz o el alquiler. Así sabe cuánto le queda de lo que vende.',
          accion: `<a class="btn btn-1" href="${RUTA}/nuevo">${C.icono('plus')}Registrar gasto</a>`,
        })}</div>
      </div>`;
      return;
    }
    el.innerHTML = `<div class="pagina" data-gastos>
      <div class="cabeza">
        <div class="cabeza__titulo"><h1>${C.esc(nombreFila())}</h1><span class="cabeza__sub">Lo que pagó para su negocio</span></div>
        <div class="cabeza__acciones"><a class="btn btn-1" href="${RUTA}/nuevo">${C.icono('plus')}Registrar gasto</a></div>
      </div>
      <div data-gastos-periodo>${C.elegirPeriodo({ nombre: 'gastos-periodo', ids: PERIODOS, elegido: vista.periodo, fechas: vista.fechas, etiqueta: 'Cuándo' })}</div>
      <div class="cifras" data-gastos-cifras></div>
      <section class="seccion" data-gastos-lista>
        <div class="seccion__cabeza"><h2></h2><div data-gastos-tipo>${C.pildoras('gastos-tipo', opcionesDeQue(), vista.tipo, 'Qué pagó', { ancho: true })}</div></div>
        <div data-gastos-tabla></div>
      </section>
    </div>`;
    const raiz = el.querySelector('[data-gastos]');
    /* Otro período, u otra fecha que vale con Fechas: lo avisa la base («periodo», C.elegirPeriodo) y se dibuja ya,
       sin esperar (EX-20), desde la página 1. Las píldoras y los campos no se vuelven a dibujar: así la marca viaja a la
       elegida (EX-08) y el campo no pierde el foco. */
    raiz.addEventListener('periodo', (e) => {
      if (e.detail.nombre !== 'gastos-periodo') return;
      vista.periodo = e.detail.id;
      vista.fechas = e.detail.fechas;
      vista.pagina = 1;
      pintarLista(raiz);
    });
    // Otro tipo, también desde la página 1
    raiz.addEventListener('change', (e) => {
      if (e.target.name !== 'gastos-tipo') return;
      vista.tipo = e.target.value;
      vista.pagina = 1;
      pintarLista(raiz);
    });
    // «Anterior» y «Siguiente» de la barra (C.paginas): la base lleva después la vista, el foco y el anuncio
    raiz.addEventListener('paginar', (e) => {
      vista.pagina = e.detail.pagina;
      pintarLista(raiz);
    });
    pintarLista(raiz);
  }

  function pintarLista(raiz) {
    const r = rangoDeLaVista();
    /* Cómo se dice lo elegido, de la base (C.frasesDelPeriodo): después de un verbo, «hoy», «este mes», «del 01/12/2026
       al 05/12/2026», «el 05/12/2026»; después de un nombre (fraseDe), «de este mes», «del 05/12/2026». Todo, null. */
    const frase = C.frasesDelPeriodo(vista.periodo, vista.fechas);
    const fraseDe = C.frasesDelPeriodo(vista.periodo, vista.fechas, 'de');
    const delPeriodo = C.lista('gastos').filter((g) => enRango(r, g.fecha)).sort((a, b) => b.fecha - a.fecha);
    const vigentes = delPeriodo.filter(vigente);
    const anulados = delPeriodo.length - vigentes.length;
    const deTipo = (tipo) => vigentes.filter((g) => g.tipo === tipo);

    // La franja: lo que pagó en el período y, aparte, sus compras y sus gastos (EX-21: una cifra por celda)
    /* Cuántos pagos cuenta y cuántos anulados no: la tabla y su barra de páginas cuentan también los anulados, y así
       las dos cuentas se leen juntas (revisión independiente del 11-dic-2026, parte 2, B1) */
    let notaTotal = '';
    if (vigentes.length) notaTotal = `${contar(vigentes.length, 'pago', 'pagos')}${anulados ? `, ${sinContar(anulados)}` : ''}.`;
    else if (anulados) notaTotal = `Sin contar ${contar(anulados, 'anulado', 'anulados')}.`;
    const notaTipo = (tipo) => (deTipo(tipo).length ? `${contar(deTipo(tipo).length, que(tipo).uno, que(tipo).varios)}.` : '');
    // Una celda por tipo, con su plural de la base (C.tipoDeGasto)
    raiz.querySelector('[data-gastos-cifras]').innerHTML = [
      celdaCifra('data-gastos-cifra="total"', `Lo que pagó ${frase || EN_TOTAL}`, vigentes, notaTotal),
      ...tipos().map((t) => celdaCifra(`data-gastos-cifra="${C.esc(t.id)}"`, t.plural, deTipo(t.id), notaTipo(t.id))),
    ].join('');

    // La tabla: lo del período y del tipo elegidos, del más nuevo al más viejo, con lo anulado a la vista
    const filas = delPeriodo.filter((g) => vista.tipo === 'todos' || g.tipo === vista.tipo);
    const q = que(vista.tipo);
    raiz.querySelector('[data-gastos-lista] h2').textContent = fraseDe ? `${q.titulo} ${fraseDe}` : q.todos;
    const caja = raiz.querySelector('[data-gastos-tabla]');
    if (!filas.length) {
      caja.innerHTML = `<div class="tarjeta tarjeta--plana">${C.vacio({
        icono: 'shopping-bag',
        titulo: frase ? `No registró ${q.varios} ${frase}` : `Todavía no registró ${q.varios}`,
        texto: 'Cuando pague algo para su negocio, regístrelo con «Registrar gasto»: así sabe cuánto le queda de lo que vende.',
      })}</div>`;
      return;
    }
    /* La página que se ve, con la barra de la base al pie de la tabla: «1 a 50 de 55 pagos», «Anterior» y
       «Siguiente». Sin fila de total: lo pagado en el período, sin lo anulado y de todas las páginas, lo dicen las
       cifras de arriba (la de todo y la de cada tipo), y el período, su píldora. (Pedido de la persona del
       11-dic-2026: «Que tan necesario es ese total al final, ya que en los kpis está, y hay que hacer paginados en
       las tablas». Antes la tabla llevaba al pie «Total», de qué período, y crecía de a tandas con un botón.) */
    // Lo recién guardado se ve: la página es la suya (cuántas filas lleva una página es de la base, D.filasPorPagina)
    const nuevo = recien ? filas.findIndex((g) => g.id === recien) : -1;
    if (nuevo >= 0) vista.pagina = Math.floor(nuevo / D.filasPorPagina) + 1;
    const pag = C.paginas(filas.length, vista.pagina, { uno: q.uno, varios: q.varios });
    vista.pagina = pag.pagina;
    caja.innerHTML = C.tabla(COLUMNAS, filas.slice(pag.desde, pag.hasta).map(filaGasto), null, { etiqueta: nombreFila(), paginas: pag });
    if (nuevo >= 0) marcarNuevo(caja, `${RUTA}/${recien}`);
    recien = null;
  }

  // ---------- Registrar ----------

  // El día de hoy en el país, como lo escribe un campo de fecha: «2026-12-10» (C.partes, en la zona del país)
  function diaDelCampo(ms) {
    const p = C.partes(ms);
    return `${p.anio}-${String(p.mes).padStart(2, '0')}-${String(p.dia).padStart(2, '0')}`;
  }
  /* El instante de lo que se escribió en el campo de fecha, o null si no es un día que exista. Hoy es ahora mismo;
     otro día, su mediodía en la zona del país (C.momento), para que la computadora en otra zona no lo cambie de día. */
  function instanteDe(valor, hoyTexto) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor || '');
    if (!m) return null;
    if (valor === hoyTexto) return C.ahora();
    const [anio, mes, dia] = m.slice(1).map(Number);
    const ms = C.momento(anio, mes, dia, MEDIODIA, 0);
    // El 31/11 no existe: C.momento lo pasaría al 01/12. Se reconoce porque el día no vuelve igual.
    return Number.isFinite(ms) && diaDelCampo(ms) === valor ? ms : null;
  }

  // tipoPedido: el que llega marcado («#gastos/nuevo-gasto», desde «Registrar gasto» y «Salió» del inicio)
  function nuevo(el, tipoPedido) {
    llegada = 'otra';
    // Los medios prendidos, en su orden (RF-CAJ-01). De fábrica, el que cae en la caja; si no hay, el primero.
    const medios = C.medios();
    const deLaCaja = medios.find((m) => m.caeEn === 'caja') || medios[0];
    // De fábrica, el primer tipo de la base (la compra)
    const f = { tipo: (tipos().find((t) => t.id === tipoPedido) || tipos()[0] || {}).id, categoria: null, medio: deLaCaja ? deLaCaja.id : null };
    const proveedores = [...new Set(C.lista('gastos').map((g) => g.proveedor).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const hoyTexto = diaDelCampo(C.ahora());
    // Una píldora por tipo, con su nombre corto, que cabe en el celular; la ayuda de abajo dice el largo
    const opcionesTipo = tipos().map((t) => [t.id, t.nombre, t.icono]);
    const error = (campo) => `<span class="campo__error" data-error="${campo}" aria-live="polite" hidden></span>`;

    el.innerHTML = `<div class="pagina pagina--angosta" data-gastos-nuevo>
      <a class="volver" href="${RUTA}">${C.icono('arrow-left')}${C.esc(nombreFila())}</a>
      <div class="cabeza"><div class="cabeza__titulo"><h1>Registrar gasto</h1></div></div>
      <form class="tarjeta" novalidate>
        <div class="campo" data-campo="tipo"><span class="campo__etiqueta">¿Qué pagó?</span>
          ${C.pildoras('tipo', opcionesTipo, f.tipo, '¿Qué pagó?', { ancho: true })}
          <span class="campo__ayuda" data-ayuda-tipo></span>
        </div>
        <div class="campo campo--monto" data-campo="monto"><label for="monto">Monto</label><input id="monto" inputmode="decimal" placeholder="0.00" autocomplete="off">${error('monto')}</div>
        <div class="campo" data-campo="categoria"><span class="campo__etiqueta">Categoría</span><div class="fichas" role="group" aria-label="Categoría" data-categorias></div>${error('categoria')}</div>
        <div class="formulario">
          <div class="campo"><label for="proveedor">¿A quién le pagó? <span class="texto-suave">(si quiere)</span></label><input id="proveedor" list="proveedores" autocomplete="off"><datalist id="proveedores">${proveedores.map((p) => `<option value="${C.esc(p)}">`).join('')}</datalist></div>
          <div class="campo" data-campo="fecha"><label for="fecha">Fecha</label><input id="fecha" type="date" value="${hoyTexto}" max="${hoyTexto}">${error('fecha')}</div>
          <div class="campo entero"><label for="detalle">¿Qué fue? <span class="texto-suave">(si quiere)</span></label><input id="detalle" placeholder="Por ejemplo, arroz y azúcar" autocomplete="off"></div>
        </div>
        <div class="campo" data-campo="medio"><span class="campo__etiqueta">¿Cómo pagó?</span>
          <div data-medios>${C.pildoras('medio', medios.map((m) => [m.id, m.nombre]), f.medio, '¿Cómo pagó?', { ancho: true })}</div>
          ${error('medio')}
        </div>
        <label class="casilla" data-caja hidden><input type="checkbox" id="decaja" checked><span>Lo pagué con dinero de la caja <span class="texto-suave" data-caja-nota></span></span></label>
        <div class="pie-fijo gastos-pie">
          ${error('general')}
          <button class="btn btn-1 btn-ancho" type="submit">Guardar</button>
        </div>
      </form>
    </div>`;

    const form = el.querySelector('form');
    const campoFecha = form.querySelector('#fecha');
    // Con la caja apagada no se ofrece pagar con su dinero (RF-CAJ-07)
    const turno = C.regla('llevar-caja') ? C.turnoAbierto() : null;

    function pintar() {
      form.querySelector('[data-ayuda-tipo]').textContent = tipo(f.tipo).ayuda;
      const cats = D.categoriasGasto[f.tipo] || [];
      if (!cats.includes(f.categoria)) f.categoria = null;
      form.querySelector('[data-categorias]').innerHTML = cats.map((c) => `<button type="button" class="ficha" data-categoria="${C.esc(c)}" aria-pressed="${f.categoria === c}">${C.esc(c)}</button>`).join('');
      form.querySelectorAll('[data-categoria]').forEach((b) => (b.onclick = () => {
        f.categoria = b.dataset.categoria;
        limpiar('categoria');
        pintar();
      }));
      // Solo con una caja abierta, un medio que cae en ella y la fecha de hoy (PLAN.md, «El reparto»)
      const medio = f.medio ? C.medio(f.medio) : null;
      const puedeCaja = !!(turno && medio && medio.caeEn === 'caja' && campoFecha.value === hoyTexto);
      form.querySelector('[data-caja]').hidden = !puedeCaja;
      if (puedeCaja) form.querySelector('[data-caja-nota]').textContent = `(en la caja debe haber ${C.soles(C.esperadoEnCaja(turno.id).efectivo)})`;
    }
    // Un error se dice junto a su campo, en palabras, y el campo se marca (EX-18: nunca solo con color)
    function marcar(campo, texto) {
      const e = form.querySelector(`[data-error="${campo}"]`);
      e.textContent = texto;
      e.hidden = false;
      const caja = form.querySelector(`[data-campo="${campo}"]`);
      if (caja) caja.classList.add('campo--mal');
      const entrada = caja && caja.querySelector('input:not([type="radio"])');
      if (entrada) {
        entrada.setAttribute('aria-invalid', 'true');
        entrada.focus();
      } else {
        // Sin un campo que tome el foco (las fichas de la categoría), el error igual se trae a la vista
        e.scrollIntoView({ block: 'nearest' });
      }
      return null;
    }
    function limpiar(campo) {
      const e = form.querySelector(`[data-error="${campo}"]`);
      e.hidden = true;
      e.textContent = '';
      const caja = form.querySelector(`[data-campo="${campo}"]`);
      if (caja) {
        caja.classList.remove('campo--mal');
        caja.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
      }
    }
    form.addEventListener('change', (e) => {
      if (e.target.name === 'tipo') f.tipo = e.target.value;
      else if (e.target.name === 'medio') {
        f.medio = e.target.value;
        limpiar('medio');
      } else if (e.target === campoFecha) limpiar('fecha');
      else return;
      pintar();
    });
    form.querySelector('#monto').addEventListener('input', () => limpiar('monto'));
    pintar();
    form.querySelector('#monto').focus();

    // Se guarda una sola vez: dos toques seguidos en «Guardar» no guardan dos pagos (revisión independiente del
    // 11-dic-2026, parte 2, M3)
    let enviado = false;
    form.onsubmit = (e) => {
      e.preventDefault();
      if (enviado) return null;
      ['monto', 'categoria', 'fecha', 'medio', 'general'].forEach(limpiar);
      const monto = C.aCentimos(form.querySelector('#monto').value);
      if (!monto) return marcar('monto', 'Escriba el monto, por ejemplo 35 o 35.50.');
      if (!f.categoria) return marcar('categoria', 'Elija una categoría.');
      if (!campoFecha.value) return marcar('fecha', 'Elija la fecha en que pagó.');
      if (campoFecha.value > hoyTexto) return marcar('fecha', 'Esa fecha todavía no llega: elija hoy o un día anterior.');
      const fecha = instanteDe(campoFecha.value, hoyTexto);
      if (fecha == null) return marcar('fecha', 'Esa fecha no existe: elíjala en el calendario.');
      if (!f.medio) return marcar('medio', 'Elija cómo pagó.');
      const deCaja = !form.querySelector('[data-caja]').hidden && form.querySelector('#decaja').checked;
      if (deCaja) {
        const hay = C.esperadoEnCaja(turno.id).efectivo;
        if (monto > hay) return marcar('general', `En la caja debe haber ${C.soles(hay)}: no alcanza para pagar ${C.soles(monto)}. Quite la marca de «dinero de la caja» si lo pagó de otro lado.`);
      }
      enviado = true;
      let guardado;
      try {
        guardado = C.guardar('gastos', {
          fecha, tipo: f.tipo, categoria: f.categoria, proveedor: form.querySelector('#proveedor').value.trim(),
          detalle: form.querySelector('#detalle').value.trim(), monto, medio: f.medio,
          turno: deCaja ? turno.id : null, situacion: 'registrado', anulado: null,
        });
      } catch (_) {
        enviado = false;
        return marcar('general', 'No se pudo guardar. Revise el monto y la fecha, y vuelva a tocar «Guardar».');
      }
      // La pantalla cambia: el segundo clic de un doble clic no abre lo que quede debajo (C.sinDobleToque)
      C.sinDobleToque();
      /* Lo nuevo se ve al volver: sin el tipo que lo escondería, y en un período que lo trae. Si el elegido no lo trae,
         también con Fechas cuando cae fuera de Desde y Hasta, pasa al primero, del más corto al más largo, que lo trae
         (Hoy, Semana, Mes o Todo; Fechas sin días no da rango y se salta). Dentro de Desde y Hasta, sigue en Fechas
         con sus días. */
      recien = guardado.id;
      if (vista.tipo !== 'todos' && vista.tipo !== f.tipo) vista.tipo = 'todos';
      if (!enRango(rangoDeLaVista(), fecha)) {
        const loTrae = (id) => {
          const r = C.rangoDelPeriodo(id);
          return !!r && enRango(r, fecha);
        };
        const otro = PERIODOS.find(loTrae);
        if (otro) {
          vista.periodo = otro;
          vista.fechas = null;
        }
      }
      // Siempre vuelve a la lista de Gastos y compras, también si se entró desde la Caja: si salió de la caja, el aviso lo dice
      C.avisar(`Se registró ${tipo(f.tipo).el} de ${C.soles(monto)}${deCaja ? ': se restó de la caja' : ''}`);
      C.ir(RUTA);
      return null;
    };
  }

  // ---------- El registro ----------

  const filaDesglose = (a, b) => `<div class="desglose__fila"><span>${a}</span><span>${b}</span></div>`;

  function detalle(el, id) {
    llegada = llegada === 'lista' || llegada === 'registro' ? 'registro' : 'otra';
    const g = C.buscar('gastos', id);
    const volver = `<a class="volver" href="${RUTA}">${C.icono('arrow-left')}${C.esc(nombreFila())}</a>`;
    if (!g || g.estado === 'eliminado') {
      el.innerHTML = `<div class="pagina pagina--angosta">${volver}${C.vacio({ icono: 'shopping-bag', titulo: 'No encontramos este registro', texto: 'Puede que la dirección esté incompleta. Búsquelo en la lista.' })}</div>`;
      return;
    }
    const t = tipoDe(g);
    const turno = g.turno ? C.buscar('turnos', g.turno) : null;
    const anulado = !vigente(g);
    const deCajaCerrada = !!(turno && turno.situacion === 'cerrada');
    // Con la caja apagada la ficha no habla de caja (RF-CAJ-07), salvo que este registro haya salido de una
    const hablaDeCaja = !!C.regla('llevar-caja') || !!turno;
    // La caja, como en el Historial: el día y la hora en que se abrió («Hoy, abierta a las 8:00 a. m.», EX-19)
    const textoCaja = turno
      ? `${C.fecha(turno.abierto)}, abierta ${C.horaFrase(turno.abierto)}${deCajaCerrada ? ', ya cerrada' : ''}`
      : 'No salió de la caja';

    // «Anulado» se dice una vez, en un aviso en rojo, como su insignia en la tabla: lo anulado se nota sin leer, y la
    // palabra y el ícono lo dicen (EX-18). (Cambio del 11-dic-2026: en gris no se distinguía.)
    const aviso = anulado
      ? `<div class="aviso aviso--mal" data-anulado>${C.icono('ban')}<span><strong>Anulado.</strong> No cuenta en sus reportes${turno ? ' y volvió a la cuenta de la caja' : ''}.</span></div>`
      : '';
    const cuandoSeAnulo = anulado && g.anulado
      ? filaDesglose('Se anuló', `${C.esc(C.fecha(g.anulado.fecha))}, ${C.esc(C.hora(g.anulado.fecha))}`) + filaDesglose('Motivo', C.esc(g.anulado.motivo || '') || C.nada())
      : '';
    let pie = '';
    if (!anulado && deCajaCerrada) {
      pie = `<div class="aviso">${C.icono('info')}<span>Salió de una caja que ya se cerró, así que no se puede anular. Si fue un error, anote una entrada en la caja de hoy con el motivo. ${C.propuesta()}</span></div>`;
    } else if (!anulado) {
      pie = `<button type="button" class="btn btn-2" data-accion="anular">${C.icono('ban')}Anular ${t.el}</button>`;
    }

    el.innerHTML = `<div class="pagina pagina--angosta" data-gastos-ficha="${C.esc(g.id)}">
      ${volver}
      <div class="cabeza">
        <div class="cabeza__titulo"><h1>${C.esc(g.detalle || g.categoria)}</h1><span class="cabeza__sub">${C.esc(t.largo)}</span></div>
      </div>
      ${aviso}
      <section class="tarjeta">
        ${C.cifra({ etiqueta: 'Monto', valor: C.soles(g.monto), grande: true })}
        <div class="desglose">
          ${cuandoSeAnulo}
          ${filaDesglose('Fecha', `${C.esc(C.fecha(g.fecha))}, ${C.esc(C.hora(g.fecha))}`)}
          ${g.detalle ? filaDesglose('Categoría', C.esc(g.categoria)) : ''}
          ${filaDesglose('Le pagó a', g.proveedor ? C.esc(g.proveedor) : C.nada())}
          ${filaDesglose('Pagó con', medioConIcono(g.medio))}
          ${hablaDeCaja ? filaDesglose('Caja', C.esc(textoCaja)) : ''}
        </div>
      </section>
      ${pie}
    </div>`;
    const b = el.querySelector('[data-accion="anular"]');
    if (b) b.onclick = () => anular(g);
  }

  function anular(g) {
    // Dos toques seguidos no abren dos diálogos
    if (document.querySelector('#capas [data-gastos-anular]')) return;
    const t = tipoDe(g);
    C.modal({
      titulo: `Anular ${t.el}`,
      cuerpo: `<p data-gastos-anular>Deja de contar en sus reportes${g.turno ? ' y vuelve a la cuenta de la caja' : ''}. No se borra: queda anotado como anulado.</p>
        <div class="campo"><label for="motivo">¿Por qué lo anula?</label><input id="motivo" placeholder="Por ejemplo, lo registré dos veces" autocomplete="off"><span class="campo__error" aria-live="polite" hidden></span></div>`,
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (m) => m.cerrar() },
        {
          // El sí del diálogo es su único botón ámbar: anular no es un error ni se pinta de rojo (EX-10, EX-18)
          texto: 'Anular', clase: 'btn-1', alTocar(m) {
            const campo = m.el.querySelector('#motivo');
            const motivo = campo.value.trim();
            if (!motivo) {
              const e = m.el.querySelector('.campo__error');
              e.textContent = 'Escriba el motivo.';
              e.hidden = false;
              campo.closest('.campo').classList.add('campo--mal');
              campo.setAttribute('aria-invalid', 'true');
              campo.focus();
              return;
            }
            const actual = C.buscar('gastos', g.id) || g;
            if (actual.situacion === 'anulado') {
              m.cerrar();
              C.repintar();
              return;
            }
            C.guardar('gastos', Object.assign({}, actual, { situacion: 'anulado', anulado: { fecha: C.ahora(), motivo } }));
            m.cerrar();
            C.avisar(`Se anuló ${t.el} de ${C.soles(actual.monto)}`, { icono: 'ban' });
            C.repintar();
          },
        },
      ],
    });
  }

  // EX-29: la lista es una tabla (lista: true); registrar y el registro son pantallas aparte, sin lista
  C.ruta(RUTA, { titulo: nombreFila(), dibujar: (el) => lista(el), lista: true });
  C.ruta(`${RUTA}/:id`, { titulo: nombreFila(), dibujar: (el, p) => (/^nuevo(-|$)/.test(p.id) ? nuevo(el, p.id.split('-')[1]) : detalle(el, p.id)) });
})();
