/* Coddvisor, maqueta del Básico sin RUC: Historial de ventas (#ventas, #ventas/<id>).
   Persona A (PLAN.md, «El reparto»).
   Como Gastos y compras: el período en píldoras, la franja de cifras y la tabla
   de las ventas, de la más nueva a la más vieja (EX-29), con su búsqueda; la
   ficha de cada venta, que no se edita (RF-VEN-08); y anular la venta entera
   con un reverso enlazado (RF-REV-01). La venta no se toca: está anulada si
   tiene un reverso activo (C.reversoDe). Escribe solo en «reversos». Lo que
   cae en la caja se pregunta por caeEn del medio, nunca por su id. */

(function () {
  'use strict';

  const RUTA = '#ventas';
  /* Los períodos que ofrece el Historial, de la base (D.periodos, C.elegirPeriodo): Hoy, Semana, Mes, Todo y Fechas,
     con el mismo nombre, la misma cuenta y la misma frase que en Gastos y compras. Con Fechas, la persona elige Desde y
     Hasta. (Pedido de la persona del 11-dic-2026: «Estos no deben ser los únicos filtros, sino que también debe existir
     uno personalizado donde aparecen 2 calendarios, uno desde y otro hasta». Antes, el Historial tenía su propia
     lista de cuatro y su propia cuenta.) */
  const PERIODOS = ['hoy', 'semana', 'mes', 'todo', 'fechas'];
  /* Lo que se buscó, el período con sus fechas, la página de la tabla y si Cómo le pagaron está abierto: sobreviven
     al ir a una ficha y volver. Propuesta: de fábrica, Todo. El Historial sirve para encontrar una venta: así el
     buscador la encuentra aunque sea vieja, sin cambiar de período. Lo de un período lo resume Reportes. Cuántas lleva
     una página es de la base (C.paginas, D.filasPorPagina); otro período, otra fecha u otra búsqueda vuelven a la
     primera. fechas: Desde y Hasta en AAAA-MM-DD, solo con Fechas. */
  const vista = { q: '', pagina: 1, periodo: 'todo', fechas: null, medios: false };
  /* De dónde se llega a la lista: la página se guarda solo al volver de una venta que se abrió desde ella. Por el
     menú, después de cobrar o al volver de una venta que se abrió en otra pantalla (Reportes, la Caja), empieza en la
     página 1, donde está lo último que se vendió. 'lista': se ve la lista; 'venta': se ve una venta abierta desde la
     lista; 'otra': una venta abierta de otro modo; null: se salió del Historial. (Revisión independiente del
     11-dic-2026, parte 2, M3: antes la página se guardaba siempre, y después de cobrar la lista seguía en la página 3,
     sin la venta nueva.) Lo mismo hacen Gastos y compras y Productos; si se repite en otra pantalla, es de la base. */
  let llegada = null;
  window.addEventListener('hashchange', () => {
    if (location.hash.split('/')[0] !== RUTA) llegada = null;
  });
  /* El rango de lo elegido, de la base (C.rangoDelPeriodo): { desde, hasta }, con hasta excluido. La base solo avisa
     fechas que valen; si aun así no valen, Fechas vuelve a los días con que empieza, y el bloque los muestra. */
  function rangoDeLaVista() {
    const r = C.rangoDelPeriodo(vista.periodo, vista.fechas);
    if (r) return r;
    vista.fechas = C.fechasDelPeriodo(vista.periodo);
    return C.rangoDelPeriodo(vista.periodo, vista.fechas);
  }

  // ---------- Ayudas ----------

  // El nombre de la fila del menú: el título y la pestaña lo repiten (EX-22).
  const nombreFila = () => C.nombreDe(RUTA);
  // El nombre de una venta, el mismo que usa el Punto de venta al cobrarla: «Venta N.º 1489» (EX-22).
  const nombreVenta = (v) => `Venta N.º ${v.numero}`;
  // «Efectivo y Yape», «A, B y C»: con el formateador del idioma, no a mano (EX-19).
  const listas = new Intl.ListFormat(document.documentElement.lang || undefined, { style: 'long', type: 'conjunction' });
  const enLista = (partes) => listas.format(partes);
  const normal = (t) => String(t == null ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const caeEnCaja = (medio) => C.medio(medio).caeEn === 'caja';
  const nombreMedio = (medio) => C.medio(medio).nombre;
  function nombrePersona(id) {
    const p = (D.personas || []).find((x) => x.id === id);
    return p ? C.esc(p.nombre) : C.nada();
  }

  // Los medios de una venta, sin repetir y en el orden en que se cobró.
  function mediosDe(v) {
    const ids = [];
    for (const c of v.cobros || []) if (c.monto > 0 && !ids.includes(c.medio)) ids.push(c.medio);
    return ids;
  }
  /* El medio con su ícono delante, como en el referente: la pieza .con-icono de la base. El ícono lo da la base
     (C.iconoDelMedio), el mismo en todas las pantallas y nunca por el id (RF-CAJ-01); nunca va solo (EX-18). */
  const medioConIcono = (medio) => `<span class="con-icono">${C.icono(C.iconoDelMedio(medio))}${C.esc(nombreMedio(medio))}</span>`;
  // HTML: «Efectivo y Yape», cada uno con su ícono (el formateador del idioma pone la «y», EX-19). Sin cobro, «—».
  const comoSeCobro = (v) => (mediosDe(v).length ? enLista(mediosDe(v).map(medioConIcono)) : C.nada());
  /* Qué se vendió, en un renglón: el primer producto y cuántos más, «Pan francés y 3 más». Nunca la lista entera:
     las filas miden lo mismo en el celular. «y 3 más» va aparte y en gris, para que un nombre con coma («Huevos, por
     unidad») se lea entero y no parezca dos productos. La «y» la pone el formateador del idioma (EX-19). La lista
     entera está en la ficha. HTML; sin productos, «—». */
  function queSeVendio(v) {
    const nombres = (v.lineas || []).map((l) => l.nombre);
    if (!nombres.length) return null;
    if (nombres.length === 1) return C.esc(nombres[0]);
    const [primero, ...resto] = listas.formatToParts([nombres[0], `${C.numero(nombres.length - 1)} más`]);
    const mas = resto.map((x) => x.value).join('');
    const espacio = mas.match(/^\s*/)[0];
    return `${C.esc(primero.value)}${espacio}<span class="ventas__mas">${C.esc(mas.slice(espacio.length))}</span>`;
  }
  // «1 venta», «12 ventas»
  const contar = (n) => `${C.numero(n)} ${n === 1 ? 'venta' : 'ventas'}`;
  /* Lo anulado se dice igual en todas las pantallas: «Sin contar 1 anulada.», como la cifra Ventas de Reportes.
     (Revisión independiente del 11-dic-2026, parte 2, B2: aquí decía «5 ventas, fuera del total.».) */
  const sinContar = (n) => `Sin contar ${C.numero(n)} ${n === 1 ? 'anulada' : 'anuladas'}.`;
  // Lo que se devuelve al anular: en cada medio, lo cobrado en él (en efectivo, lo cobrado, no lo recibido).
  function devoluciones(v) {
    const porMedio = new Map();
    for (const c of v.cobros || []) if (c.monto) porMedio.set(c.medio, (porMedio.get(c.medio) || 0) + c.monto);
    return [...porMedio].map(([medio, monto]) => ({ medio, monto }));
  }
  const filaDesglose = (a, b, extra = '') => `<div class="desglose__fila ${extra}"><span>${a}</span><span>${b}</span></div>`;

  // ---------- La lista ----------

  // Buscar por número de venta, por el código de barras de un producto o por su nombre, sin tildes.
  function filtrar(ventas, q) {
    const buscado = normal(q);
    if (!buscado) return ventas;
    if (/^\d+$/.test(buscado)) {
      const conCodigo = new Set(C.lista('productos', { todas: true }).filter((p) => p.codigo === buscado).map((p) => p.id));
      return ventas.filter((v) => String(v.numero) === buscado || v.lineas.some((l) => conCodigo.has(l.producto)));
    }
    const palabras = buscado.split(/\s+/);
    return ventas.filter((v) => {
      const texto = normal(v.lineas.map((l) => l.nombre).join(' '));
      return palabras.every((p) => texto.includes(p));
    });
  }

  /* EX-29: una fila por venta y una columna por dato. Propuesta: seis columnas como mucho (PRUEBAS-A, 3b); EX-29 no
     pone límite. La venta, con su número escrito como en su ficha, en Reportes y en la Caja: «N.º 4». La fecha va en
     su columna (C.fecha, EX-19), con la hora debajo en la misma celda (la celda doble de C.tabla). El medio de cobro,
     como dice EX-23 de lo que entra. El estado va en la suya, antes del Total: así el importe sigue último y queda
     fijo en el celular. Sin fila de total al pie: lo cobrado y cuántas ventas van arriba, en sus cifras (EX-29). En el
     celular, Estado corre con las del medio: sin deslizar, la anulada se distingue por su total tachado, que queda
     fijo (totalDe). (Cambio del 11-dic-2026: la persona pidió la columna Estado; antes eran cinco y solo la anulada lo
     decía, debajo de su número. Revisión independiente de ese día, parte 2, B7: antes «Número», con el número
     suelto, y «Medio de pago».) */
  const COLUMNAS = ['Venta', 'Fecha', 'Productos', 'Medio de cobro', { titulo: 'Estado', clase: 'ventas__estado' }, { titulo: 'Total', der: true }];
  // «N.º 4», con el espacio duro: el número no se separa de su «N.º»
  const numeroDe = (v) => `N.º\u00a0${v.numero}`;
  /* El estado de una venta, con su ícono y su palabra, nunca el color solo (EX-18). En el Básico sin RUC no hay
     crédito: una venta está cobrada o anulada, y está anulada si tiene un reverso activo (C.reversoDe). La cobrada va
     en el verde de lo bueno y sin fondo: es lo de casi todas las filas, y una pastilla verde en cada una recargaba la
     tabla. La anulada, en su pastilla roja: lo anulado se nota sin leer. (Cambio del 11-dic-2026: la persona pidió
     los anulados en rojo.) */
  const ESTADOS = {
    cobrada: { texto: 'Cobrada', icono: 'circle-check', clase: 'insignia--bien' },
    anulada: { texto: 'Anulada', icono: 'ban', clase: 'insignia--anulada' },
  };
  const insigniaEstado = (e) => `<span class="insignia ${e.clase}">${C.icono(e.icono)}${C.esc(e.texto)}</span>`;
  /* El total de una venta. El de la anulada va tachado (.ventas__total-anulado): en el celular la columna Estado corre,
     y el total queda fijo, así que la anulada se distingue sin deslizar y no solo por el gris de su fila (EX-18). El
     tachado dice lo mismo que la cifra «Lo cobrado» de arriba, que no la suma. El lector de pantalla no anuncia el tachado: junto al monto va
     «anulada», escondido a la vista (.oculto, de la base), para quien recorre la columna del total. (Cambio del
     11-dic-2026.) */
  const totalDe = (v, anulada) => (anulada
    ? { html: `${C.soles(v.total)}<span class="oculto"> anulada</span>`, clase: 'ventas__total-anulado' }
    : C.soles(v.total));
  const fechaYHora = (ms) => `<span class="doble">${C.esc(C.fecha(ms))}<span>${C.esc(C.hora(ms))}</span></span>`;
  function filaVenta(v) {
    const anulada = !!C.reversoDe(v.id);
    return {
      ruta: `${RUTA}/${v.id}`,
      clase: anulada ? 'fila--apagada' : '',
      celdas: [
        numeroDe(v),
        fechaYHora(v.fecha),
        queSeVendio(v),
        comoSeCobro(v),
        insigniaEstado(anulada ? ESTADOS.anulada : ESTADOS.cobrada),
        totalDe(v, anulada),
      ],
    };
  }

  /* Una celda de la franja, como en Gastos y compras: su etiqueta y una sola cifra (EX-21), sin ícono. Sin nada, «—»,
     nunca un cero (EX-19). (Pedido de la persona del 11-dic-2026: «Y si son necesarios los iconos en los kpis?»; «Sí,
     quítalos». La etiqueta ya dice qué es cada cifra, y el ícono en su mosaico ocupaba lugar en el celular.) */
  const celdaCifra = (marca, etiqueta, valor, nota) =>
    `<section class="tarjeta" ${marca}>${C.cifra({ etiqueta, valor, nota })}</section>`;

  /* La franja (EX-21, EX-23), de las ventas que muestra la tabla (el período y lo que se buscó): tres cifras fijas, lo
     cobrado, cuántas ventas y lo anulado, que no suma. La tabla muestra también las anuladas, tachadas, y su barra de
     páginas las cuenta («de 1,488 ventas»); la cifra Ventas, no: su nota dice cuántas deja fuera, y así las dos
     cuentas se leen juntas (1,483 y 5 son 1,488). (Revisión independiente del 11-dic-2026, parte 2, B1: arriba decía
     1,483 y la barra 1,488, sin decir por qué. B2: la nota iba en Anuladas, «5 ventas, fuera del total.».) Lo de cada
     medio va debajo, en Cómo le pagaron (C.tablaPorMedio),
     con una fila por medio con que se cobró, aunque hoy esté apagado. Lo cobrado es el total de la tabla, de todas sus
     páginas: la tabla no lo repite al pie (pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al
     final, ya que en los kpis está»). (Cambio del 11-dic-2026, a pedido de la persona: antes, una celda por medio prendido, que crecía con los medios,
     que son configurables, y un medio sin ventas salía con «—».) */
  function pintarFranja(pagina, ventas) {
    const porMedio = new Map();
    let vigentes = 0;
    let cobrado = 0;
    let anuladas = 0;
    let anulado = 0;
    for (const v of ventas) {
      if (C.reversoDe(v.id)) {
        anuladas += 1;
        anulado += v.total;
        continue;
      }
      vigentes += 1;
      for (const c of v.cobros || []) {
        if (!(c.monto > 0)) continue;
        const x = porMedio.get(c.medio) || { monto: 0, ventas: new Set() };
        x.monto += c.monto;
        x.ventas.add(v.id);
        porMedio.set(c.medio, x);
        cobrado += c.monto;
      }
    }
    pagina.querySelector('[data-ventas-cifras]').innerHTML = [
      celdaCifra('data-ventas-cifra="cobrado"', 'Lo cobrado', vigentes ? cobrado : null, ''),
      celdaCifra('data-ventas-cifra="ventas"', 'Ventas', vigentes ? C.esc(C.numero(vigentes)) : null, anuladas ? sinContar(anuladas) : ''),
      celdaCifra('data-ventas-cifra="anuladas"', 'Anuladas', anuladas ? anulado : null, ''),
    ].join('');
    /* Cómo le pagaron: cerrado de entrada; si la persona lo abre, sigue abierto al cambiar el período o la búsqueda.
       Sin medios usados (ninguna venta, o todas anuladas) no hay nada que mostrar, y su lugar no deja un hueco. */
    const lugar = pagina.querySelector('[data-ventas-medios]');
    lugar.innerHTML = C.tablaPorMedio(
      [...porMedio].map(([medio, x]) => ({ medio, ventas: x.ventas.size, monto: x.monto })),
      { abierta: vista.medios, pie: { ventas: vigentes, monto: cobrado } },
    );
    const plegable = lugar.querySelector('details');
    lugar.hidden = !plegable;
    if (plegable) plegable.addEventListener('toggle', () => { vista.medios = plegable.open; });
  }

  // Un botón del vacío de la búsqueda, con su marca para encontrarlo sin depender del texto
  function botonDelVacio(caja, accion, texto, alTocar) {
    const b = document.createElement('button');
    b.className = 'btn btn-2';
    b.dataset.accion = accion;
    b.textContent = texto;
    b.onclick = alTocar;
    caja.querySelector('.vacio').appendChild(b);
  }

  // La tabla de lo elegido, por páginas (C.paginas), y la franja que la resume
  function pintarResultados(pagina, todas) {
    const caja = pagina.querySelector('[data-resultados]');
    const r = rangoDeLaVista();
    // Cómo se dice lo elegido en una frase: «hoy», «esta semana», «del 01/12/2026 al 05/12/2026»; con «de», después de
    // un nombre: «de hoy», «del 05/12/2026». Todo no se nombra (null)
    const frase = C.frasesDelPeriodo(vista.periodo, vista.fechas);
    const fraseDe = C.frasesDelPeriodo(vista.periodo, vista.fechas, 'de');
    const halladas = filtrar(todas.filter((v) => v.fecha >= r.desde && v.fecha < r.hasta), vista.q);
    const repintar = () => pintarResultados(pagina, todas);
    // Sin ventas que mostrar no hay nada que repartir: la franja y Cómo le pagaron se esconden, para que el aviso y
    // su paso se vean sin bajar en el celular (EX-14)
    pagina.querySelector('[data-ventas-cifras]').hidden = !halladas.length;
    pintarFranja(pagina, halladas);
    if (!halladas.length) {
      const buscado = vista.q.trim();
      if (!buscado) {
        // Un período sin ventas: lo dice y ofrece el primer paso (EX-14)
        caja.innerHTML = `<div class="tarjeta tarjeta--plana">${C.vacio({
          icono: 'receipt',
          titulo: `No hay ventas ${fraseDe}`,
          texto: 'Las ventas que cobre en el Punto de venta aparecen aquí, de la más nueva a la más vieja.',
          accion: { texto: 'Ir a vender', ruta: '#vender' },
        })}</div>`;
        return;
      }
      /* Lo buscado no está en el período: si está en otro, se ofrece buscar en todas; si no, ver las del período sin
         buscar. El botón dice cuáles quedan (EX-03): «Ver todas» en Todo, «Ver las ventas de hoy» en Hoy, «Ver las
         ventas del 01/12/2026 al 05/12/2026» con Fechas. */
      const enOtro = fraseDe ? filtrar(todas, vista.q).length : 0;
      caja.innerHTML = `<div class="tarjeta tarjeta--plana">${C.vacio({
        icono: 'search',
        titulo: `No hay ventas con «${buscado}»${frase ? ` ${frase}` : ''}`,
        texto: enOtro ? `Hay ${contar(enOtro)} con «${buscado}» en todas sus ventas.` : 'Busque por el número de la venta o por el nombre de un producto.',
      })}</div>`;
      if (enOtro) {
        botonDelVacio(caja, 'buscar-en-todas', 'Buscar en todas', () => {
          /* Se toca la píldora Todo: la base quita Desde y Hasta si estaban, la marca viaja a Todo sin dibujarse de
             nuevo (EX-08) y avisa «periodo», que lleva la vista a Todo y a la página 1 (dibujarLista) */
          const todo = pagina.querySelector('[data-ventas-periodo] input[value="todo"]');
          if (todo) todo.click();
          else {
            vista.periodo = 'todo';
            vista.fechas = null;
            vista.pagina = 1;
            repintar();
          }
        });
      } else {
        botonDelVacio(caja, 'ver-todas', fraseDe ? `Ver las ventas ${fraseDe}` : 'Ver todas', () => {
          vista.q = '';
          vista.pagina = 1;
          const campo = pagina.querySelector('[data-buscar-ventas]');
          if (campo) campo.value = '';
          repintar();
        });
      }
      return;
    }
    /* La página que se ve, con la barra de la base al pie de la tabla: «1 a 50 de 1,480 ventas», «Anterior» y
       «Siguiente». Sin fila de total: lo cobrado y cuántas ventas, de todas las páginas, los dicen las cifras de
       arriba; el período, su píldora y sus fechas; lo buscado, su campo; y lo anulado, la cifra «Anuladas» y el total tachado de
       cada una. (Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al final, ya que en los kpis
       está, y hay que hacer paginados en las tablas». Antes la tabla llevaba al pie «Total» y cuántas ventas sumaba,
       y crecía de a tandas con un botón.) */
    const pag = C.paginas(halladas.length, vista.pagina, { uno: 'venta', varios: 'ventas' });
    vista.pagina = pag.pagina;
    caja.innerHTML = C.tabla(COLUMNAS, halladas.slice(pag.desde, pag.hasta).map(filaVenta), null, { etiqueta: nombreFila(), paginas: pag });
  }

  function dibujarLista(el) {
    // Solo al volver de una venta abierta desde la lista sigue la página de antes (llegada, arriba)
    if (llegada !== 'venta' && llegada !== 'lista') vista.pagina = 1;
    llegada = 'lista';
    const todas = C.lista('ventas').slice().sort((a, b) => b.fecha - a.fecha || b.numero - a.numero);
    const cabeza = `<div class="cabeza"><div class="cabeza__titulo"><h1>${C.esc(nombreFila())}</h1><span class="cabeza__sub">Sus ventas, de la más nueva a la más vieja</span></div></div>`;
    if (!todas.length) {
      // Sin ninguna venta, ni período ni franja: solo para qué sirve y el primer paso (EX-14)
      el.innerHTML = `<div class="pagina">${cabeza}<div data-resultados><div class="tarjeta tarjeta--plana">${C.vacio({
        icono: 'receipt',
        titulo: 'Todavía no hay ventas',
        texto: 'Aquí quedan todas sus ventas, de la más nueva a la más vieja: qué se vendió, cuánto y cómo se cobró.',
        accion: { texto: 'Ir a vender', ruta: '#vender' },
      })}</div></div></div>`;
      el.querySelector('.vacio a').dataset.accion = 'ir-a-vender';
      return;
    }
    /* Como Gastos y compras: el período de la base en píldoras (EX-08), con Desde y Hasta debajo si es Fechas, y en
       la misma fila el buscador, como los filtros del referente; debajo, la franja que resume lo que muestra la tabla,
       Cómo le pagaron y la tabla. */
    el.innerHTML = `<div class="pagina" data-ventas>
      ${cabeza}
      <div class="ventas__filtros">
        <div data-ventas-periodo>${C.elegirPeriodo({ nombre: 'ventas-periodo', ids: PERIODOS, elegido: vista.periodo, fechas: vista.fechas, etiqueta: 'Cuándo' })}</div>
        <label class="campo buscador">${C.icono('search')}<input type="search" data-buscar-ventas aria-label="Buscar ventas" placeholder="Busque por número o producto" value="${C.esc(vista.q)}" autocomplete="off"></label>
      </div>
      <div class="cifras" data-ventas-cifras></div>
      <div data-ventas-medios></div>
      <div data-resultados></div>
    </div>`;
    const pagina = el.querySelector('[data-ventas]');
    /* Otro período, u otra fecha que vale con Fechas: lo avisa la base («periodo», C.elegirPeriodo) y se dibuja ya,
       sin esperar (EX-20), desde la página 1. Las píldoras y los campos no se vuelven a dibujar: así la marca viaja a
       la elegida (EX-08) y el campo no pierde el foco. */
    pagina.addEventListener('periodo', (e) => {
      if (e.detail.nombre !== 'ventas-periodo') return;
      vista.periodo = e.detail.id;
      vista.fechas = e.detail.fechas;
      vista.pagina = 1;
      pintarResultados(pagina, todas);
    });
    const campo = pagina.querySelector('[data-buscar-ventas]');
    campo.oninput = () => {
      vista.q = campo.value;
      vista.pagina = 1;
      pintarResultados(pagina, todas);
    };
    // «Anterior» y «Siguiente» de la barra (C.paginas): la base lleva después la vista, el foco y el anuncio
    pagina.addEventListener('paginar', (e) => {
      vista.pagina = e.detail.pagina;
      pintarResultados(pagina, todas);
    });
    pintarResultados(pagina, todas);
  }

  // ---------- La ficha ----------

  function dibujarFicha(el, id) {
    llegada = llegada === 'lista' || llegada === 'venta' ? 'venta' : 'otra';
    const volver = `<a class="volver" href="${RUTA}" data-accion="volver-ventas">${C.icono('arrow-left')}${C.esc(nombreFila())}</a>`;
    const v = C.buscar('ventas', id);
    if (!v || v.estado === 'eliminado') {
      el.innerHTML = `<div class="pagina pagina--angosta">${volver}<div class="tarjeta tarjeta--plana">${C.vacio({ icono: 'search', titulo: 'No encontramos esa venta', texto: 'Puede que el enlace esté incompleto. Búsquela en el historial por su número.' })}</div></div>`;
      return;
    }
    const r = C.reversoDe(v.id);
    // Con la caja apagada la ficha no habla de caja (RF-CAJ-07); prendida, nombra la caja en que cayó.
    const llevaCaja = !!C.regla('llevar-caja');
    const turno = v.turno ? C.buscar('turnos', v.turno) : null;
    /* La caja: el día y la hora en que se abrió (C.fecha da «Hoy», «Ayer» o el día, EX-19). La hora dentro de la
       frase la escribe C.horaFrase, con las palabras del país: «a la 1:05 p. m.», «a las 8:00 a. m.». */
    const textoCaja = (t) => (t ? `${C.fecha(t.abierto)}, abierta ${C.horaFrase(t.abierto)}` : 'Sin caja');
    const MONTO = { titulo: 'Monto', der: true };

    // EX-29: lo vendido, lo cobrado y lo devuelto son tablas, con el total al pie.
    const vendido = C.tabla(
      ['Producto', { titulo: 'Cantidad', der: true }, { titulo: 'Precio', der: true }, { titulo: 'Importe', der: true }],
      (v.lineas || []).map((l) => [C.esc(l.nombre), String(l.cantidad), C.soles(l.precio), C.soles(l.precio * l.cantidad)]),
      ['Total', null, null, C.soles(v.total)],
      { etiqueta: 'Lo que se vendió' },
    );
    const cobrado = C.tabla(
      ['Medio de cobro', MONTO],
      (v.cobros || []).map((c) => [medioConIcono(c.medio), C.soles(c.monto)]),
      ['Total', C.soles((v.cobros || []).reduce((t, c) => t + c.monto, 0))],
      { etiqueta: 'Cómo se cobró' },
    );
    // Lo recibido y el vuelto, solo si entró algo que da vuelto.
    const efectivo = v.recibido != null
      ? filaDesglose('Recibió', `<span class="monto">${C.soles(v.recibido)}</span>`) + filaDesglose('Vuelto', v.vuelto == null ? C.nada() : `<span class="monto">${C.soles(v.vuelto)}</span>`)
      : '';

    let anulada = '';
    if (r) {
      const rTurno = r.turno ? C.buscar('turnos', r.turno) : null;
      const devuelto = C.tabla(
        ['Medio de cobro', MONTO],
        (r.devoluciones || []).map((d) => [medioConIcono(d.medio), C.soles(d.monto)]),
        ['Total', C.soles(r.total)],
        { etiqueta: 'Lo que se devolvió' },
      );
      /* «Anulada» se dice una vez, en un aviso en rojo, como su insignia en la tabla: lo anulado se nota sin leer, y
         la palabra y el ícono lo dicen (EX-18). Debajo, cuándo, quién y por qué, sin repetirlo en un título.
         (Cambio del 11-dic-2026: en gris no se distinguía.) */
      anulada = `<div class="aviso aviso--mal" data-anulada>${C.icono('ban')}<span><strong>Anulada.</strong> No cuenta en sus reportes.</span></div>
        <section class="tarjeta">
          <div class="desglose">
            ${filaDesglose('Se anuló', `${C.fecha(r.fecha)}, ${C.hora(r.fecha)}`)}
            ${filaDesglose('La anuló', nombrePersona(r.por))}
            ${filaDesglose('Motivo', C.esc(r.motivo))}
            ${llevaCaja && rTurno ? filaDesglose('Salió de la caja', rTurno.id === v.turno ? 'La misma en que se vendió' : textoCaja(rTurno)) : ''}
          </div>
        </section>
        <h2>Lo que se devolvió</h2>
        ${devuelto}`;
    }

    // EX-29 y «dos cajas como máximo»: cada tabla va bajo su título, no dentro de una tarjeta.
    el.innerHTML = `<div class="pagina pagina--angosta" data-ficha="${C.esc(v.id)}">
      ${volver}
      <div class="cabeza">
        <div class="cabeza__titulo"><h1>${C.esc(nombreVenta(v))}</h1><span class="cabeza__sub">${C.esc(C.fecha(v.fecha))}, ${C.esc(C.hora(v.fecha))}</span></div>
      </div>
      ${anulada}
      <h2>Lo que se vendió</h2>
      ${vendido}
      <h2>Cómo se cobró</h2>
      ${cobrado}
      <section class="tarjeta">
        <div class="desglose">
          ${filaDesglose('La hizo', nombrePersona(v.por))}
          ${efectivo}
          ${llevaCaja ? filaDesglose('Caja', textoCaja(turno)) : ''}
        </div>
      </section>
      ${r ? '' : `<button class="btn btn-2" data-accion="anular">${C.icono('ban')}Anular la venta</button>`}
    </div>`;
    const b = el.querySelector('[data-accion="anular"]');
    if (b) b.onclick = () => pedirAnular(v);
  }

  // ---------- Anular la venta entera ----------

  // Marca los botones del pie del diálogo, para encontrarlos sin depender del texto.
  const marcar = (nombres) => (modal) => {
    modal.querySelectorAll('.modal__pie [data-i]').forEach((b, i) => { if (nombres[i]) b.dataset.accion = nombres[i]; });
  };

  function pedirAnular(v) {
    // Dos toques seguidos no abren dos diálogos.
    if (document.querySelector('#capas [data-anular], #capas [data-accion="abrir-caja"]')) return;
    if (C.reversoDe(v.id)) {
      C.repintar();
      return;
    }
    const dev = devoluciones(v);
    const llevaCaja = !!C.regla('llevar-caja');
    const turno = llevaCaja ? C.turnoAbierto() : null;
    const deLaCaja = dev.filter((d) => caeEnCaja(d.medio)).reduce((s, d) => s + d.monto, 0);

    // Propuesta: con la caja prendida y ninguna abierta, devolver lo que cae en la caja pide abrirla, como vender.
    if (llevaCaja && !turno && deLaCaja > 0) {
      C.modal({
        titulo: 'Abra la caja primero',
        cuerpo: `<p>Para anular esta venta se devuelven ${C.soles(deLaCaja)} de la caja, y no hay una abierta. Ábrala y vuelva a anularla.</p><p>${C.propuesta()}</p>`,
        acciones: [
          { texto: 'Volver', clase: 'btn-2', alTocar: (m) => m.cerrar() },
          { texto: 'Abrir la caja', clase: 'btn-1', alTocar: (m) => { m.cerrar(); C.ir('#caja'); } },
        ],
        alAbrir: marcar(['anular-volver', 'abrir-caja']),
      });
      return;
    }

    /* Con qué se devuelve: con cualquier medio (RF-REV-02). De entrada, como se cobró. Si lo que sale de la caja es más
       de lo que debe haber en ella (C.esperadoEnCaja), lo dice en palabras simples y deja devolverlo con un medio que
       no cae en la caja, o seguir igual: quien anula sabe si lo paga de otro lado. Con una lista, que cabe con
       cualquier cantidad de medios. (Revisión independiente del 11-dic-2026, parte 3, M4: se devolvía en efectivo lo
       que la caja no tenía, y «Debe haber en la caja» quedaba en negativo. Pagar un gasto con la caja ya lo cuidaba.) */
    const hay = turno ? C.esperadoEnCaja(turno.id).efectivo : 0;
    const falta = !!turno && deLaCaja > hay;
    const otros = falta ? C.medios().filter((m) => m.caeEn !== 'caja') : [];
    let con = 'igual';
    // Lo que se devuelve con lo elegido: lo que iba a salir de la caja pasa al otro medio, sumado a lo que ya iba en él
    function devolver() {
      if (con === 'igual') return dev;
      const porMedio = new Map();
      for (const d of dev) {
        const medio = caeEnCaja(d.medio) ? con : d.medio;
        porMedio.set(medio, (porMedio.get(medio) || 0) + d.monto);
      }
      return [...porMedio].map(([medio, monto]) => ({ medio, monto }));
    }
    const sacaDeLaCaja = (lista) => lista.filter((d) => caeEnCaja(d.medio)).reduce((s, d) => s + d.monto, 0);
    const desgloseDe = (lista) => lista.map((d) => filaDesglose(C.esc(nombreMedio(d.medio)), `<span class="monto">${C.soles(d.monto)}</span>`)).join('');
    // Lo que se descuenta de la caja abierta, si sale algo de ella
    function pintarDevolucion(cuerpo) {
      const lista = devolver();
      cuerpo.querySelector('[data-devolver]').innerHTML = desgloseDe(lista);
      const nota = cuerpo.querySelector('[data-anular-caja]');
      const sale = turno ? sacaDeLaCaja(lista) : 0;
      nota.textContent = sale > 0 ? `Se descuentan ${C.soles(sale)} de la caja abierta.` : '';
      nota.hidden = !(sale > 0);
    }
    const aviso = !falta ? '' : `<p class="aviso aviso--ojo" data-anular-falta>${C.icono('alert')}<span>En la caja debe haber ${C.soles(hay)}: no alcanza para devolver ${C.soles(deLaCaja)}. ${otros.length ? 'Devuélvalos con otro medio, o siga igual.' : 'Si los devuelve de otro lado, siga igual.'}</span></p>
      ${otros.length ? `<div class="campo" data-devolver-con><label for="devolver-con">¿Con qué devuelve los ${C.soles(deLaCaja)}?</label>
        <select id="devolver-con">${[['igual', enLista(dev.filter((d) => caeEnCaja(d.medio)).map((d) => nombreMedio(d.medio)))], ...otros.map((x) => [x.id, x.nombre])]
          .map(([valor, texto]) => `<option value="${C.esc(valor)}">${C.esc(texto)}</option>`).join('')}</select>
      </div>` : ''}`;

    let hecho = false;
    function confirmar(m) {
      if (hecho) return;
      const campo = m.el.querySelector('[data-motivo-anular]');
      const error = m.el.querySelector('.campo__error');
      const motivo = campo.value.trim();
      if (!motivo) {
        campo.setAttribute('aria-invalid', 'true');
        campo.closest('.campo').classList.add('campo--mal');
        error.hidden = false;
        campo.focus();
        return;
      }
      hecho = true;
      m.cerrar();
      if (C.reversoDe(v.id)) {
        C.repintar();
        return;
      }
      // El reverso cae en la caja abierta al anular, nunca en la de la venta (RF-CAJ-04); sin caja, sin turno.
      // Se mira de nuevo al confirmar: la caja pudo cerrarse con el diálogo abierto.
      const abierta = C.regla('llevar-caja') ? C.turnoAbierto() : null;
      const lista = devolver();
      if (C.regla('llevar-caja') && !abierta && sacaDeLaCaja(lista) > 0) {
        pedirAnular(v);
        return;
      }
      const r = C.guardar('reversos', {
        id: C.nuevoId('reversos'),
        venta: v.id,
        fecha: C.ahora(),
        turno: abierta ? abierta.id : null,
        motivo,
        // Lo que se devuelve, en cada medio y en céntimos enteros: lo cobrado en él, o lo elegido. En una venta sana,
        // su total.
        total: lista.reduce((t, d) => t + d.monto, 0),
        devoluciones: lista,
        por: C.persona(),
        estado: 'activo',
      });
      C.repintar();
      // Propuesta (EX-11): deshacer deja el reverso en «eliminado»; nunca borra la fila.
      C.avisar(`${nombreVenta(v)} anulada`, {
        deshacer() {
          const actual = C.buscar('reversos', r.id);
          if (!actual || actual.estado !== 'activo') return;
          // Lo que salió de una caja ya cerrada no vuelve a ella: su cierre no cambia (RF-CAJ-04).
          const t = actual.turno ? C.buscar('turnos', actual.turno) : null;
          if (t && t.situacion !== 'abierta') {
            C.avisar('No se puede deshacer: la caja ya se cerró.', { icono: 'info' });
            return;
          }
          C.guardar('reversos', Object.assign({}, actual, { estado: 'eliminado' }));
          C.repintar();
        },
      });
    }

    const m = C.modal({
      titulo: `Anular la venta N.º ${v.numero}`,
      cuerpo: `<p>La venta queda en el historial como anulada y deja de contar en sus reportes.</p>
        ${aviso}
        <div class="campo"><span class="campo__etiqueta">Devuelva al cliente</span>
          <div class="desglose" data-devolver></div>
        </div>
        <p class="texto-suave" data-anular-caja hidden></p>
        <div class="campo"><label for="motivo-anular">¿Por qué la anula?</label>
          <input id="motivo-anular" data-motivo-anular aria-describedby="motivo-anular-error" placeholder="Por ejemplo, se cobró dos veces" autocomplete="off">
          <span class="campo__error" id="motivo-anular-error" hidden>Escriba por qué la anula.</span>
        </div>`,
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (x) => x.cerrar() },
        { texto: 'Anular la venta', clase: 'btn-1', alTocar: confirmar },
      ],
      alAbrir(modal) {
        marcar(['anular-volver', 'anular-ok'])(modal);
        const cuerpo = modal.querySelector('.modal__cuerpo');
        cuerpo.dataset.anular = '';
        pintarDevolucion(cuerpo);
        const lista = cuerpo.querySelector('#devolver-con');
        if (lista) {
          lista.addEventListener('change', () => {
            con = lista.value;
            pintarDevolucion(cuerpo);
          });
        }
      },
    });
    m.el.querySelector('[data-motivo-anular]').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') confirmar(m);
    });
  }

  // ---------- La ruta ----------

  C.ruta(RUTA, { titulo: nombreFila(), dibujar: (el) => dibujarLista(el), lista: true });
  C.ruta(`${RUTA}/:id`, { titulo: nombreFila(), dibujar: (el, p) => dibujarFicha(el, p.id) });
})();
