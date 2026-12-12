/* Coddvisor, maqueta del Básico sin RUC: Reportes (#reportes). Persona A.
   Una sola fila del menú con tres pestañas, Ventas, Compras y Lo más vendido,
   y la elegida en la dirección (#reportes/compras), para volver a ella (EX-22).
   Hoy, Semana, Mes y Fechas valen para las tres. El detalle de cada una es
   una tabla (EX-29). Solo lee: no escribe ninguna colección.
   Todo se cuenta en céntimos enteros, con las fechas del país que da C. Lo
   anulado se resta el día del reverso, no el de la venta (RF-REP-01). Con la
   caja o sin ella, lo cobrado se ve por medio de cobro (RF-CAJ-07). */

(function () {
  'use strict';

  const PESTANAS = [['ventas', 'Ventas'], ['compras', 'Compras'], ['mas-vendido', 'Lo más vendido']];
  /* Los períodos de la base (D.periodos, C.elegirPeriodo), en su orden y con su nombre: Reportes no tiene Todo, porque
     cada cifra se compara con los días de antes. Con Fechas, la persona elige Desde y Hasta. (Pedido de la persona del
     11-dic-2026: «Estos no deben ser los únicos filtros, sino que también debe existir uno personalizado donde aparecen
     2 calendarios, uno desde y otro hasta». Antes, Reportes tenía su propia lista: Hoy, Semana y Mes.) */
  const PERIODOS = ['hoy', 'semana', 'mes', 'fechas'];
  const ORDENES = [['unidades', 'Unidades'], ['cobrado', 'Lo cobrado']];
  /* Contra qué se compara cada período (RF-REP-04). El anterior se corta a la misma hora de ahora: un día a medias
     nunca se compara con un día entero. con: lo que se ve («la semana pasada»); oculto: lo que precisa la comparación y
     solo oye el lector de pantalla (C.comparacion). (Pedido de la persona del 11-dic-2026, «Sí, acórtalas»: antes se
     veía todo, «frente a los mismos días de la semana pasada, hasta la misma hora», en dos o tres renglones.) Cómo se
     dice el período dentro de una frase («esta semana», «del 01/12/2026 al 05/12/2026») lo da la base
     (C.frasesDelPeriodo). */
  const FRENTE = {
    semana: { con: 'la semana pasada', oculto: 'en los mismos días y hasta la misma hora' },
    mes: { con: 'el mes pasado', oculto: 'en los mismos días y hasta la misma hora' },
  };
  /* Fechas se compara con la misma cantidad de días justo antes: del 1 al 5, con los 5 días antes, del 26 al 30. Se
     ve «12 % más que los 5 días antes», en un renglón también a 375 px, y el lector de pantalla oye cuáles son: «, del
     26/11/2026 al 30/11/2026». Si el rango llega a hoy, los días de antes se cortan a la misma hora de ahora, y lo oye
     también: «, hasta la misma hora». negativo: el sujeto de «… quedó en negativo» (C.comparacion), que con varios
     días no puede ser «los 5 días antes». */
  const FRENTE_FECHAS = {
    uno: 'el día antes',
    varios: 'los {n} días antes',
    negativo: 'lo de {con}',
    aLaHora: '{dias}, hasta la misma hora',
  };
  // El nombre, el plural, el ícono y el tono de cada tipo de lo que se paga son los de la base (C.tipoDeGasto), los
  // mismos de Gastos y compras y de la Caja (EX-22). El plural va en la franja; el nombre, el ícono y el tono, en la
  // columna Tipo de Por categoría.
  const tiposDeGasto = () => (D.tiposDeGasto || []).map((t) => C.tipoDeGasto(t.id));

  /* Lo que eligió la persona: sigue igual al cambiar de pestaña y al volver a Reportes. categoria: la que tiene sus
     registros abiertos, con su tipo («compra/Mercadería»). medios: si «Cómo le pagaron» está abierto (de fábrica, sí).
     paginas: la página de cada tabla larga (C.paginas, D.filasPorPagina), por su clave, la misma que dice el evento
     «paginar»: Lo más vendido, Anulaciones y los registros de una categoría. Otro período vuelve a la primera en las
     tres; otro orden, en Lo más vendido; otra categoría, en sus registros. (Revisión independiente del 11-dic-2026,
     parte 2, M5: antes solo Lo más vendido iba por páginas.) */
  const PAGINAS = { masVendido: 'mas-vendido', anulaciones: 'anulaciones', registros: 'registros' };
  /* periodo y fechas: los de la base, como los avisa su evento «periodo» (fechas, { desde, hasta } en AAAA-MM-DD, solo
     con Fechas). Otras fechas, como otro período, vuelven a la primera página. */
  const vista = {
    pestana: 'ventas', periodo: 'hoy', fechas: null, orden: 'unidades', categoria: null, medios: true,
    paginas: { [PAGINAS.masVendido]: 1, [PAGINAS.anulaciones]: 1, [PAGINAS.registros]: 1 },
  };
  const primeraPagina = (...claves) => { for (const k of claves) vista.paginas[k] = 1; };

  /* ---------------------------------------------------------------------
     Las cuentas
     --------------------------------------------------------------------- */

  const suma = (lista, fn) => lista.reduce((a, x) => a + fn(x), 0);
  const dentro = (x, r) => x.fecha >= r.desde && x.fecha < r.hasta;
  // Solo lo activo cuenta en los reportes: lo inactivo se muestra donde vive, pero no se suma
  const activas = (col) => C.lista(col).filter((x) => x.estado === 'activo');
  const ventasEn = (r) => activas('ventas').filter((v) => dentro(v, r));
  const reversosEn = (r) => activas('reversos').filter((x) => dentro(x, r));
  const gastosEn = (r) => activas('gastos').filter((g) => g.situacion === 'registrado' && dentro(g, r));
  // Las ventas que se anularon, en cualquier día: no se cuentan como ventas, igual que en el Historial
  const anuladas = () => new Set(activas('reversos').map((x) => x.venta));

  function diasEntre(desde, hasta) {
    let n = 0;
    for (let d = desde; d < hasta; d = C.sumarDias(d, 1)) n++;
    return n;
  }

  // 'AAAA-MM-DD' del día de ms en la zona del país, como lo escriben Desde y Hasta
  function diaDe(ms) {
    const p = C.partes(ms);
    const dos = (n) => String(n).padStart(2, '0');
    return `${String(p.anio).padStart(4, '0')}-${dos(p.mes)}-${dos(p.dia)}`;
  }

  /* El período elegido, con su rango de la base (C.rangoDelPeriodo: Hoy, Semana y Mes, desde su inicio hasta el fin de
     hoy; Fechas, de las 00:00 de Desde a las 00:00 del día después de Hasta), cuántos días tiene, y los días contra los
     que se compara, cortados a la misma hora de ahora (RF-REP-04): a las 10:00 del jueves, hoy se compara con el
     jueves pasado hasta las 10:00, no con el día entero. La semana empieza el día que fija el país (C.inicioDeSemana).
     Con Fechas, los días de antes son la misma cantidad, justo antes de Desde; si el rango llega a hoy, cortados a la
     misma hora. */
  function periodo(id, fechas) {
    const ahora = C.ahora();
    if (id === 'fechas') {
      const f = C.rangoDelPeriodo(id, fechas) ? fechas : C.fechasDelPeriodo(id);
      const { desde, hasta } = C.rangoDelPeriodo(id, f);
      const dias = diasEntre(desde, hasta);
      const llegaAHoy = hasta > ahora;
      return { id, fechas: f, desde, hasta, dias, llegaAHoy, antes: { desde: C.sumarDias(desde, -dias), hasta: llegaAHoy ? C.sumarDias(ahora, -dias) : desde } };
    }
    const { desde, hasta } = C.rangoDelPeriodo(id);
    const r = { id, desde, hasta, dias: diasEntre(desde, hasta) };
    const hoy = C.inicioDelDia(ahora);
    if (id === 'semana') return { ...r, antes: { desde: C.sumarDias(desde, -7), hasta: C.sumarDias(ahora, -7) } };
    if (id === 'mes') {
      const mesAntes = C.inicioDelMes(C.sumarDias(desde, -1));
      // Del 1 al 10 a las 10:00 frente al 1 al 10 a las 10:00; si el mes anterior es más corto, hasta su último día
      const p = C.partes(ahora);
      const q = C.partes(mesAntes);
      const corte = C.momento(q.anio, q.mes, q.dia + diasEntre(desde, hoy), p.hora, p.minuto) + (p.segundo || 0) * 1000;
      return { ...r, antes: { desde: mesAntes, hasta: Math.min(corte, desde) } };
    }
    return { ...r, antes: { desde: C.sumarDias(hoy, -7), hasta: C.sumarDias(ahora, -7) } };
  }
  // El período dentro de una frase, de la base: «hoy», «esta semana», «del 01/12/2026 al 05/12/2026», «el 05/12/2026»
  const cuando = (r) => C.frasesDelPeriodo(r.id, r.fechas);
  /* «Todavía no hay ventas hoy»: «todavía» promete que puede cambiar, y vale si el período llega a hoy. De días que ya
     pasaron, sin «todavía» y como lo dice el Historial con Fechas: «No hay ventas del 01/12/2026 al 05/12/2026», «No
     hay ventas de ayer» (EX-14). */
  const sinVentas = (r) => (r.hasta > C.ahora() ? `Todavía no hay ventas ${cuando(r)}` : `No hay ventas ${C.frasesDelPeriodo(r.id, r.fechas, 'de')}`);
  // Contra qué se compara (C.comparacion). anterior: lo de antes, que en negativo cambia cómo se nombra con Fechas
  function frente(r, anterior) {
    if (r.id === 'fechas') {
      const con = r.dias === 1 ? FRENTE_FECHAS.uno : FRENTE_FECHAS.varios.replace('{n}', C.numero(r.dias));
      const dias = C.frasesDelPeriodo('fechas', { desde: diaDe(r.antes.desde), hasta: diaDe(r.antes.hasta - 1) });
      return {
        con: anterior < 0 && r.dias > 1 ? FRENTE_FECHAS.negativo.replace('{con}', con) : con,
        oculto: r.llegaAHoy ? FRENTE_FECHAS.aLaHora.replace('{dias}', dias) : dias,
      };
    }
    return FRENTE[r.id] || { con: `el ${C.diaSemana(r.antes.desde)} pasado`, oculto: 'a la misma hora' };
  }
  const comparar = (r, actual, anterior) => C.comparacion(actual, anterior, frente(r, anterior));

  // Lo cobrado: las ventas menos lo devuelto en los reversos del rango. null si no hubo nada,
  // que se dice «—», nunca un cero (EX-19)
  function cobrado(r) {
    const v = ventasEn(r);
    const rv = reversosEn(r);
    return v.length || rv.length ? suma(v, (x) => x.total) - suma(rv, (x) => x.total) : null;
  }
  function pagado(r) {
    const g = gastosEn(r);
    return g.length ? suma(g, (x) => x.monto) : null;
  }

  // El nombre que el producto tiene hoy; si ya no está, el que tenía al venderse
  function nombreDe(l) {
    const p = l.producto ? C.buscar('productos', l.producto) : null;
    return p && p.nombre ? p.nombre : l.nombre;
  }

  // Cada línea vendida en el rango suma y cada línea anulada en el rango resta, con su costo congelado
  function lineasEn(r, fn) {
    for (const v of ventasEn(r)) for (const l of v.lineas || []) fn(l, 1);
    for (const rv of reversosEn(r)) {
      const v = C.buscar('ventas', rv.venta);
      if (v) for (const l of v.lineas || []) fn(l, -1);
    }
  }

  // La ganancia aproximada: lo cobrado menos el costo de cada línea (RF-REP-01).
  // Si a alguna línea le falta el costo, está incompleta y no se da como total.
  function ganancia(r) {
    const g = { monto: 0, lineas: 0, falta: [] };
    lineasEn(r, (l, signo) => {
      g.lineas++;
      if (l.costo == null) {
        const n = nombreDe(l);
        if (!g.falta.includes(n)) g.falta.push(n);
      } else g.monto += signo * l.cantidad * (l.precio - l.costo);
    });
    return g;
  }

  // Lo más vendido, por producto: en un negocio sin tallas ni colores, cada producto es un modelo (RF-REP-08)
  function masVendido(r) {
    const por = new Map();
    lineasEn(r, (l, signo) => {
      const id = l.producto || l.nombre;
      if (!por.has(id)) por.set(id, { id, nombre: nombreDe(l), unidades: 0, cobrado: 0, ganancia: 0, incompleta: false });
      const x = por.get(id);
      x.unidades += signo * l.cantidad;
      x.cobrado += signo * l.cantidad * l.precio;
      if (l.costo == null) x.incompleta = true;
      else x.ganancia += signo * l.cantidad * (l.precio - l.costo);
    });
    const [primero, segundo] = vista.orden === 'cobrado' ? ['cobrado', 'unidades'] : ['unidades', 'cobrado'];
    return [...por.values()]
      .filter((x) => x.unidades > 0)
      .sort((a, b) => b[primero] - a[primero] || b[segundo] - a[segundo] || a.nombre.localeCompare(b.nombre));
  }

  // Lo cobrado por medio de cobro (RF-REP-02, EX-23): cada medio con que se cobró o se devolvió en el período, aunque
  // hoy esté apagado. Lo cobrado suma cada venta el día en que se cobró y lo devuelto resta el día del reverso; las
  // ventas que cuenta son las que siguen en pie. Una venta pagada con dos medios cuenta en los dos. El nombre, el orden
  // y el ícono de cada medio los pone la base (C.tablaPorMedio).
  function porMedio(r) {
    const fuera = anuladas();
    const m = new Map();
    const de = (id) => {
      if (!m.has(id)) m.set(id, { id, ventas: 0, monto: 0, devoluciones: 0 });
      return m.get(id);
    };
    for (const v of ventasEn(r)) {
      const vistos = new Set();
      for (const c of v.cobros || []) {
        const x = de(c.medio);
        x.monto += c.monto;
        if (!vistos.has(c.medio)) {
          vistos.add(c.medio);
          if (!fuera.has(v.id)) x.ventas++;
        }
      }
    }
    for (const rv of reversosEn(r)) {
      for (const d of rv.devoluciones || []) {
        const x = de(d.medio);
        x.monto -= d.monto;
        x.devoluciones++;
      }
    }
    return [...m.values()];
  }

  /* Lo que se compró y gastó, por categoría, de mayor a menor. Las categorías son datos de cada tipo
     (D.categoriasGasto) y su id es su nombre: una compra y un gasto pueden llamarse igual, así que cada fila es un tipo
     con una categoría, y su clave los lleva a los dos («compra/Mercadería»). (Revisión independiente del 11-dic-2026,
     parte 2, B9: antes se juntaban por el nombre, con el tipo del primero y el monto de los dos.) */
  const claveDe = (tipo, categoria) => `${tipo == null ? '' : tipo}/${categoria == null ? '' : categoria}`;
  function porCategoria(r) {
    const m = new Map();
    for (const g of gastosEn(r)) {
      const clave = claveDe(g.tipo, g.categoria);
      if (!m.has(clave)) m.set(clave, { clave, nombre: String(g.categoria == null ? '' : g.categoria), tipo: g.tipo, monto: 0, filas: [] });
      const x = m.get(clave);
      x.monto += g.monto;
      x.filas.push(g);
    }
    for (const x of m.values()) x.filas.sort((a, b) => b.fecha - a.fecha);
    return [...m.values()].sort((a, b) => b.monto - a.monto || a.nombre.localeCompare(b.nombre) || String(a.tipo).localeCompare(String(b.tipo)));
  }

  /* ---------------------------------------------------------------------
     La pantalla. Arriba, las cifras y las barras; debajo, el detalle de cada
     pestaña en tablas de C.tabla (EX-29): una columna por dato, con su
     encabezado, los importes a la derecha y el total al pie. Las que van por
     páginas no llevan pie: su total va arriba, en su cifra (totalArriba).
     --------------------------------------------------------------------- */

  const plural = (n, uno, varios) => `${C.numero(n)} ${n === 1 ? uno : varios}`;
  /* «Luz, Agua y Gas»: la lista la arma Intl.ListFormat con el idioma del país, que sabe que en español «y» pasa a «e»
     antes de «i» («Luz e Internet») y que otro idioma la escribe distinto (EX-19). (Revisión independiente del
     11-dic-2026, parte 2, B8: antes se pegaba «y» a mano.) */
  const y = (lista) => new Intl.ListFormat(C.negocio().idioma || document.documentElement.lang || undefined, { style: 'long', type: 'conjunction' }).format(lista);
  // Hasta tres nombres, y cuántos más: «Luz, Agua, Gas y 2 más»
  const algunos = (lista) => y(lista.length > 3 ? [...lista.slice(0, 3), `${C.numero(lista.length - 3)} más`] : lista);
  // Un importe para una celda: «—» si no hay dato, nunca un cero (EX-19)
  const importe = (c) => (c == null ? null : C.esc(C.soles(c)));
  const cuantas = (n) => (n ? C.esc(C.numero(n)) : null);
  const caeEnCaja = (id) => {
    const m = C.medio(id);
    return Boolean(m && m.caeEn === 'caja');
  };
  const der = (titulo) => ({ titulo, der: true });
  // Un importe con un segundo renglón chico, como lo devuelto debajo de lo cobrado: así la tabla cabe en el celular
  const conNota = (c, nota) => (nota ? `<span class="doble">${importe(c) ?? C.nada()}<span>${C.esc(nota)}</span></span>` : importe(c));

  /* La columna «Parte» de Por categoría: lo que pesa cada fila en el total, con su barra y su porcentaje. Lo que
     resta o no suma no tiene parte: «—». En el celular la columna se esconde y la parte baja bajo el nombre, en la
     primera columna, que queda fija (EX-29): la misma tabla, sin otra lista. Son pocas categorías, y la parte de cada
     una se lee («Mercadería», 70 %). Lo más vendido no la lleva: ver loMasVendido. */
  const COL_PARTE = { titulo: 'Parte', clase: 'col-parte' };
  function parte(monto, total, clase) {
    if (!(monto > 0) || !(total > 0)) return null;
    const f = Math.min(1, monto / total);
    return `<span class="parte${clase ? ` ${clase}` : ''}"><span class="parte__pista" aria-hidden="true"><span class="parte__barra" style="--parte:${f.toFixed(4)}"></span></span><span class="parte__pct">${C.esc(C.porcentaje(f))}</span></span>`;
  }
  const conParte = (nombre, monto, total) => `${nombre}${parte(monto, total, 'parte--bajo') || ''}`;
  const positivos = (lista, fn) => suma(lista, (x) => Math.max(0, fn(x) || 0));

  /* Una tarjeta con una sola cifra (EX-21). valor: céntimos, un texto o null, que C.cifra dice «—»; html: la
     cifra ya escrita, como un monto con su insignia; nota: lo que va debajo, un renglón, también un enlace como «Ver la
     caja» (así todas las notas de la franja empiezan a la misma altura: revisión independiente del 11-dic-2026, parte
     2, B3). Sin ícono: lo que es lo dice la etiqueta. (Pedido de la persona del 11-dic-2026: «Y si son necesarios los
     iconos en los kpis?»; «Sí, quítalos». Antes, cada una con su ícono en mosaico, en el tono de lo que cuenta.) Van
     juntas en una franja (.cifras): una superficie, cada cifra en su celda con su etiqueta. */
  function tarjetaCifra(marca, { etiqueta, valor, html, comparacion, nota }) {
    const v = html != null ? html : typeof valor === 'string' ? C.esc(valor) : valor;
    return `<section class="tarjeta" ${marca}>${C.cifra({ etiqueta, valor: v, comparacion, nota })}</section>`;
  }
  /* El total de una tabla que va por páginas: una cifra de un renglón, arriba de la tabla, con la etiqueta y el valor
     de las cifras de arriba y sin ícono. Una tabla con páginas no lleva fila de total: en la página 2 se leía como el
     total de esa página. (Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al final, ya que en los
     kpis está, y hay que hacer paginados en las tablas», y después «Sí, hazlo». Revisión independiente, parte 2, M4.)
     Las tablas completas y cortas siguen con su total al pie. */
  const totalArriba = (etiqueta, html) => `<p class="total-arriba" data-rep-total><span class="cifra__etiqueta">${C.esc(etiqueta)}</span><span class="cifra__valor">${html}</span></p>`;
  // Un título, lo suyo y su nota, juntos y a su distancia: la nota nunca queda pegada a la tabla.
  // accion: lo que va a la derecha del título, como «Ordenar por»
  function seccion(marca, titulo, contenido, opciones) {
    const o = opciones || {};
    const cabeza = o.accion ? `<div class="seccion__cabeza"><h2>${C.esc(titulo)}</h2>${o.accion}</div>` : `<h2>${C.esc(titulo)}</h2>`;
    return `<section class="seccion"${marca ? ` ${marca}` : ''}>${cabeza}${contenido}${o.nota ? `<p class="seccion__nota">${o.nota}</p>` : ''}</section>`;
  }

  // La dirección: #reportes/<pestaña>, y en Compras, #reportes/compras/<tipo>/<categoría abierta> (B9: con su tipo)
  function leer(parametro) {
    const partes = (typeof parametro === 'string' ? parametro : parametro && parametro.pestana ? parametro.pestana : '').split('/');
    const pestana = PESTANAS.some(([id]) => id === partes[0]) ? partes[0] : null;
    let categoria = null;
    if (pestana === 'compras' && partes.length >= 3 && partes[2]) {
      try { categoria = claveDe(decodeURIComponent(partes[1]), decodeURIComponent(partes.slice(2).join('/'))); } catch { categoria = null; }
    }
    return { pestana, categoria };
  }
  // La clave es «tipo/categoría»: el tipo no lleva «/», así que la primera separa los dos
  function rutaDeCategoria(clave) {
    const i = clave.indexOf('/');
    return `#reportes/compras/${encodeURIComponent(clave.slice(0, i))}/${encodeURIComponent(clave.slice(i + 1))}`;
  }

  function dibujar(el, parametro) {
    const pedido = leer(parametro);
    if (!pedido.pestana) {
      // #reportes abre la última pestaña que se eligió; de fábrica, Ventas. Se cambia la dirección sin
      // sumar un paso al historial: así «atrás» no vuelve a caer aquí.
      pedido.pestana = vista.pestana;
      history.replaceState(history.state, '', `#reportes/${pedido.pestana}`);
    }
    vista.pestana = pedido.pestana;
    vista.categoria = pedido.categoria;
    // En el celular, «Exportar todo» queda al lado del título (.cabeza--fila): no es lo principal de la pantalla
    el.innerHTML = `<div class="pagina" data-reportes>
      <div class="cabeza cabeza--fila">
        <div class="cabeza__titulo"><h1>Reportes</h1></div>
        <div class="cabeza__acciones"><button type="button" class="btn btn-2" data-rep-exportar>${C.icono('download')}Exportar todo</button></div>
      </div>
      ${C.pestanas('reportes', PESTANAS, vista.pestana)}
      <div data-rep-periodo>${C.elegirPeriodo({ nombre: 'periodo', ids: PERIODOS, elegido: vista.periodo, fechas: vista.fechas, etiqueta: 'Período' })}</div>
    </div>`;
    const raiz = el.querySelector('[data-reportes]');
    /* Otro período u otras fechas: lo avisa la base con su evento «periodo», que dice cuál y, con Fechas, sus días
       (C.elegirPeriodo). La base no lo avisa con una fecha que no vale: entonces sigue el último rango válido. Vuelven
       a la primera página las tres tablas largas y se cierra la categoría abierta. */
    raiz.addEventListener('periodo', (e) => {
      if (!e.detail || e.detail.nombre !== 'periodo') return;
      vista.periodo = e.detail.id;
      vista.fechas = e.detail.fechas;
      primeraPagina(...Object.values(PAGINAS));
      if (vista.categoria) {
        vista.categoria = null;
        history.replaceState(history.state, '', `#reportes/${vista.pestana}`);
      }
      pintarCuerpo(raiz);
    });
    raiz.addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'orden') {
        vista.orden = t.value;
        primeraPagina(PAGINAS.masVendido);
        pintarCuerpo(raiz, `[data-rep-orden] input[value="${CSS.escape(t.value)}"]`);
      }
    });
    raiz.addEventListener('click', (e) => {
      // Tocar una categoría abre o cierra sus registros aquí mismo, y los trae a la vista
      const fila = e.target.closest('tr.clic[data-ruta]');
      if (fila && fila.dataset.ruta.startsWith('#reportes/compras/')) {
        e.preventDefault();
        e.stopPropagation();
        const id = leer(fila.dataset.ruta.slice('#reportes/'.length)).categoria;
        if (!id) return;
        vista.categoria = vista.categoria === id ? null : id;
        primeraPagina(PAGINAS.registros);
        history.replaceState(history.state, '', vista.categoria ? rutaDeCategoria(vista.categoria) : '#reportes/compras');
        pintarCuerpo(raiz, `[data-rep-categorias] tr[data-ruta="${CSS.escape(rutaDeCategoria(id))}"] a`);
        if (vista.categoria) aLaVista(raiz.querySelector('[data-rep-registros]'));
        return;
      }
      if (e.target.closest('[data-rep-exportar]')) exportarTodo();
      // «Faltan 2 costos» abre Lo más vendido en su primera página, donde se ven los que dicen «Incompleta» (B4)
      if (e.target.closest('[data-rep-faltan]')) primeraPagina(PAGINAS.masVendido);
    });
    // «Anterior» y «Siguiente» de cada tabla larga (C.paginas): cambia solo la tabla de esa clave, que dice el evento;
    // la base lleva después la vista, el foco y el anuncio
    raiz.addEventListener('paginar', (e) => {
      const clave = e.detail && e.detail.clave;
      if (!Object.prototype.hasOwnProperty.call(vista.paginas, clave)) return;
      vista.paginas[clave] = e.detail.pagina;
      pintarCuerpo(raiz);
    });
    pintarCuerpo(raiz);
  }

  // Trae a la vista lo que se acaba de abrir debajo, sin mover la pantalla si ya se ve entero. Sin animación:
  // la pantalla salta a lo pedido (EX-17)
  function aLaVista(nodo) {
    if (!nodo) return;
    const marco = nodo.closest('.contenido');
    const r = nodo.getBoundingClientRect();
    const m = marco ? marco.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
    if (r.top >= m.top && r.bottom <= m.bottom) return;
    nodo.scrollIntoView({ block: r.height > m.bottom - m.top ? 'start' : 'nearest', behavior: 'instant' });
  }

  // Dibuja de nuevo solo lo de debajo de las píldoras: así su marca viaja sola (EX-17)
  function pintarCuerpo(raiz, enfocar) {
    const pildoras = raiz.querySelector('[data-rep-periodo]');
    while (pildoras.nextElementSibling) pildoras.nextElementSibling.remove();
    const r = periodo(vista.periodo, vista.fechas);
    const html = vista.pestana === 'compras' ? compras(r) : vista.pestana === 'mas-vendido' ? loMasVendido(r) : ventas(r);
    pildoras.insertAdjacentHTML('afterend', html);
    // «Cómo le pagaron» se abre y se cierra; al volver a dibujar queda como lo dejó la persona
    const medios = raiz.querySelector('[data-rep-medios]');
    if (medios) medios.addEventListener('toggle', () => { vista.medios = medios.open; });
    if (enfocar) {
      const b = raiz.querySelector(enfocar);
      if (b) b.focus({ preventScroll: true });
    }
  }

  /* ---------- Ventas ---------- */

  function ventas(r) {
    const hoy = C.inicioDelDia(C.ahora());
    const dias = [];
    for (let i = 6; i >= 0; i--) {
      const desde = C.sumarDias(hoy, -i);
      dias.push({ fecha: desde, valor: cobrado({ desde, hasta: C.sumarDias(desde, 1) }) });
    }
    const barras = `<div data-rep-barras>${C.barras(dias, { titulo: 'Lo cobrado en los últimos siete días' })}</div>`;
    const actual = cobrado(r);
    /* Sin ventas ni anulaciones en el período, el mensaje va primero, con su primer paso, y solo lo que sirve: las
       barras, si hubo ventas en los últimos siete días. Ni cifras con «—», ni un gráfico vacío, ni tablas vacías
       (EX-14). (Revisión del 11-dic-2026, parte 4, el visor, M10: con «Empezar de cero», todo eso salía antes del
       mensaje.) Con la caja abierta va además, debajo del mensaje y sola en su franja, «Debe haber en la caja»: lo que
       debe haber no depende de que haya ventas. (Decisión de la persona del 11-dic-2026, «Sí, aplícalas»: antes, sin
       ventas, no salía ninguna cifra.) La decisión habla de la caja abierta: con la caja cerrada sigue sin cifras. */
    if (actual == null) {
      const caja = C.regla('llevar-caja') && C.turnoAbierto() ? `<div class="cifras">${cajaTarjeta()}</div>` : '';
      return `${pendienteDeCaja()}
        <div data-rep-vacio>${C.vacio({
          icono: 'chart',
          titulo: sinVentas(r),
          texto: 'Cuando venda, aquí verá cuánto cobró, cuánto ganó y cómo le pagaron.',
          accion: C.tiene('vender') ? { texto: 'Vender', ruta: '#vender' } : null,
        })}</div>
        ${caja}
        ${dias.some((d) => d.valor != null) ? barras : ''}`;
    }
    // Las cifras en una franja, una por celda; debajo, las barras en su propia tarjeta (EX-21)
    return `${pendienteDeCaja()}
      <div class="cifras">
        ${cobradoTarjeta(r, actual)}
        ${gananciaTarjeta(r)}
        ${ventasTarjeta(r)}
        ${cajaTarjeta()}
      </div>
      ${barras}
      ${medios(r)}
      ${r.dias > 1 ? porDia(r) : ''}
      ${anulaciones(r)}`;
  }

  /* Lo cobrado en el período y su comparación (RF-REP-04). Lo devuelto se resta el día en que se anula (RF-REP-01), y
     el Historial no cuenta la venta anulada en su día: si en el período se anularon ventas de antes, esta cifra no es
     la del Historial. Entonces la nota lo dice, con un solo texto para la cifra en negativo y en positivo: «Restó
     S/ 20.00 de ventas de antes.». La cifra lleva un solo renglón debajo, así que esa nota va en lugar de la
     comparación: explica por qué la cifra no coincide con el Historial, que sin ella parece un error, y el porcentaje
     mezclaría lo vendido en el período con lo devuelto de otro (con la cifra en negativo, además, no dice nada: «120 %
     menos»). Sin ventas de antes anuladas, vuelve la comparación. (Decisión de la persona del 11-dic-2026, «Sí,
     aplícalas». Antes la nota salía solo con la cifra en negativo y decía «Devolvió S/ 20.00 de ventas de antes.»:
     revisión independiente del 11-dic-2026, parte 2, M2.) */
  function cobradoTarjeta(r, actual) {
    const etiqueta = `Lo cobrado ${cuando(r)}`;
    const deAntes = suma(reversosEn(r).filter((rv) => {
      const v = C.buscar('ventas', rv.venta);
      return !v || v.fecha < r.desde;
    }), (rv) => rv.total);
    if (deAntes > 0) return tarjetaCifra('data-rep-cifra', { etiqueta, valor: actual, nota: C.esc(`Restó ${C.soles(deAntes)} de ventas de antes.`) });
    return tarjetaCifra('data-rep-cifra', { etiqueta, valor: actual, comparacion: comparar(r, actual, cobrado(r.antes)) });
  }

  // Cuántas ventas siguen en pie en el período: las anuladas no cuentan, como en el Historial
  function ventasTarjeta(r) {
    const fuera = anuladas();
    const v = ventasEn(r);
    const n = v.filter((x) => !fuera.has(x.id)).length;
    const k = v.length - n;
    return tarjetaCifra('data-rep-ventas', { etiqueta: 'Ventas', valor: n ? C.numero(n) : null, nota: k ? C.esc(`Sin contar ${plural(k, 'anulada', 'anuladas')}.`) : '' });
  }

  /* Lo cobrado por medio de cobro (RF-REP-02, EX-23), con la pieza de la base (C.tablaPorMedio), la misma del
     Historial y de la Caja: una fila por medio con que se cobró, su ícono, «Apagado» si hoy está apagado, el total al
     pie y su nota. Si el medio restó devoluciones en el período, lo dice bajo su nombre, en el renglón que la base deja
     para eso: «Restó 1 devolución». Sin monto: en la columna del nombre no va un importe (EX-29), y lo devuelto está en
     Anulaciones. Abierta de fábrica: aquí es lo que se viene a ver. (Revisión independiente del 11-dic-2026,
     parte 2, M6: antes Reportes armaba la suya, con otras columnas, la parte de cada medio, los medios sin usar y otra
     nota.) */
  function medios(r) {
    const fuera = anuladas();
    const enPie = ventasEn(r).filter((x) => !fuera.has(x.id)).length;
    return C.tablaPorMedio(
      porMedio(r).map((x) => ({ medio: x.id, ventas: x.ventas, monto: x.monto, nota: x.devoluciones ? `Restó ${plural(x.devoluciones, 'devolución', 'devoluciones')}` : '' })),
      { abierta: vista.medios, marca: 'data-rep-medios', etiqueta: `Cómo le pagaron ${cuando(r)}`, pie: { ventas: enPie, monto: cobrado(r) || 0 } },
    );
  }

  // Cada día del período con ventas o anulaciones, del más nuevo al más viejo. Lo anulado se resta el día en que se anuló.
  function porDia(r) {
    const filas = [];
    let ventasTotal = 0;
    let anulado = 0;
    for (let d = C.sumarDias(r.hasta, -1); d >= r.desde; d = C.sumarDias(d, -1)) {
      const dia = { desde: d, hasta: C.sumarDias(d, 1) };
      const v = ventasEn(dia);
      const rv = reversosEn(dia);
      if (!v.length && !rv.length) continue;
      const menos = suma(rv, (x) => x.total);
      ventasTotal += v.length;
      anulado += menos;
      filas.push([`<span data-rep-dia="${d}">${C.esc(C.fecha(d))}</span>`, cuantas(v.length), conNota(cobrado(dia), menos ? `Anuló ${C.soles(menos)}` : '')]);
    }
    if (!filas.length) return '';
    // Aquí cada día cuenta lo que vendió ese día, también lo que después se anuló: la venta queda intacta
    // (RF-REV-01) y lo anulado se resta el día del reverso, no el de la venta (RF-REP-01), así que lo de un día que ya
    // pasó no cambia (lo mismo pide RF-REP-08 para Lo más vendido). Por eso el total puede contar más ventas que la
    // cifra «Ventas» y que Cómo le pagaron, que cuentan solo las que siguen en pie (prueba 52). La nota, justo debajo
    // del total, lo dice con las dos cuentas: «Aquí se cuentan también las 2 ventas que después se anularon: sin ellas
    // quedan 220». Con ninguna en pie, «Ventas» dice «—» y la nota no la nombra.
    const fuera = anuladas();
    const delPeriodo = ventasEn(r);
    const k = delPeriodo.filter((v) => fuera.has(v.id)).length;
    const n = delPeriodo.length - k;
    const quedan = n === 1 ? 'queda 1, como dice «Ventas» arriba' : n ? `quedan ${C.numero(n)}, como dice «Ventas» arriba` : 'no queda ninguna';
    const nota = !k ? ''
      : k === 1 ? `Aquí se cuenta también la venta que después se anuló: sin ella ${quedan}. Lo devuelto se resta el día en que se anuló.`
        : `Aquí se cuentan también las ${C.numero(k)} ventas que después se anularon: sin ellas ${quedan}. Lo devuelto se resta el día en que se anularon.`;
    return seccion('data-rep-dias', 'Por día',
      C.tabla(['Fecha', der('Ventas'), der('Lo cobrado')], filas, ['Total', cuantas(ventasTotal) || '', conNota(cobrado(r), anulado ? `Anuló ${C.soles(anulado)}` : '') || ''], { etiqueta: `Lo cobrado por día ${cuando(r)}` }),
      { nota: C.esc(nota) });
  }

  function gananciaTarjeta(r) {
    const g = ganancia(r);
    const etiqueta = 'Ganancia aproximada';
    /* La nota cabe en un renglón en la mitad del celular (pedido del 11-dic-2026, «Sí, acórtalas»; antes, «Lo cobrado
       menos lo que le costó.», en dos). Dice «cobrado», como la cifra de al lado. La persona aprobó «Lo cobrado menos lo
       que costó.» si entraba en un renglón a 375, y si no, el texto más cercano que entre (decisión del 11-dic-2026,
       «Sí, aplícalas»): ahí la nota tiene 139 px, y esa frase mide 202; «Cobrado menos costo.», 143; esta, 134. Antes,
       «Venta menos costo.». */
    if (!g.falta.length) return tarjetaCifra('data-rep-ganancia', { etiqueta, valor: g.lineas ? g.monto : null, nota: C.esc('Cobrado sin el costo.') });
    /* RF-REP-01: sin el costo de una línea, la ganancia no se da como total. Se da lo que se sabe, con la insignia
       «Incompleta» junto a la cifra (EX-18: ícono y palabra), y la nota es un enlace corto a Productos, donde se pone
       el costo: «Faltan 2 costos». Qué falta lo oye entero el lector de pantalla, en el mismo enlace (.oculto).
       (Pedido de la persona del 11-dic-2026, «Sí, acórtalas»: antes la nota nombraba a la vista los productos, «Sin
       contar Leche fresca 1 L y Pan francés: les falta el costo.», en dos o tres renglones.) La insignia sigue dentro
       de la cifra, porque avisa sobre esa misma cifra (decisión de la persona del 11-dic-2026, «Sí, aplícalas»). */
    const html = `${C.esc(C.soles(g.monto))}<span class="insignia insignia--ojo">${C.icono('alert')}Incompleta</span>`;
    const n = g.falta.length;
    const corto = n === 1 ? 'Falta 1 costo' : `Faltan ${C.numero(n)} costos`;
    /* Lleva a Lo más vendido del mismo período, en su primera página, donde cada producto sin costo dice «Incompleta»
       en su fila: así se ve cuáles son. (Revisión independiente del 11-dic-2026, parte 2, B4: antes llevaba a
       Productos, tal como quedó la última vez, sin decir cuáles.) */
    const cuales = `: sin contar ${algunos(g.falta)}, ${n === 1 ? 'que no tiene su costo. Está' : 'que no tienen su costo. Están'} en Lo más vendido`;
    const enlace = `<a class="enlace-suelto" href="#reportes/mas-vendido" data-rep-faltan>${C.esc(corto)}<span class="oculto">${C.esc(cuales)}</span></a>`;
    return tarjetaCifra('data-rep-ganancia', { etiqueta, html, nota: enlace });
  }

  // Cuándo se abrió una caja, dentro de una frase: «hoy a las 8:00 a. m.», «ayer a la 1:05 p. m.», «el 08/12/2026 a
  // las 6:30 p. m.». La fecha es la de C.fecha (EX-19) y la hora con sus palabras, la de C.horaFrase: nunca «a las»
  // escrito aquí, que a la 1 diría «a las 1:05».
  function cuandoSeAbrio(ms) {
    const fecha = C.fecha(ms);
    return `${/\d/.test(fecha) ? `el ${fecha}` : fecha.toLowerCase()} ${C.horaFrase(ms)}`;
  }

  // Con la caja prendida: una caja que quedó abierta de un día anterior pide cerrarla (RF-REP-02, EX-15)
  function pendienteDeCaja() {
    if (!C.regla('llevar-caja')) return '';
    const t = C.turnoAbierto();
    if (!t || t.abierto >= C.inicioDelDia(C.ahora())) return '';
    return `<div class="aviso aviso--ojo" data-rep-pendiente>${C.icono('alert')}<span>Falta cerrar la caja que abrió ${C.esc(cuandoSeAbrio(t.abierto))}</span><a class="btn btn-2 btn-chico" href="#caja">Cerrar la caja</a></div>`;
  }

  /* Con la caja prendida: lo que debe haber en la caja ahora, una sola cifra (EX-21), sin nota, y el camino a la caja
     (RF-CAJ-07). El fondo con que se abrió ya va dentro de esa cifra: no se repite. La hora en que se abrió está en
     la Caja. (Pedido de la persona del 11-dic-2026, «Sí, acórtalas»: antes, «Efectivo en la caja», con la nota «Lo
     que debe haber. Abierta hoy a las 8:00 a. m.» y el enlace «Ver la caja y sus cierres».) El enlace va en la nota,
     como «Faltan 2 costos», a la altura de las demás notas (revisión independiente del 11-dic-2026, parte 2, B3: antes
     iba al pie de la celda, más abajo). */
  function cajaTarjeta() {
    if (!C.regla('llevar-caja')) return '';
    const enlace = '<a class="enlace-suelto" href="#caja">Ver la caja</a>';
    const t = C.turnoAbierto();
    if (!t) return tarjetaCifra('data-rep-caja', { etiqueta: 'La caja', valor: 'Cerrada', nota: enlace });
    const esperado = C.esperadoEnCaja(t.id);
    const deCaja = Object.keys(esperado.esperadoPorMedio || {}).filter(caeEnCaja);
    const enCaja = suma(deCaja, (id) => esperado.esperadoPorMedio[id] || 0);
    return tarjetaCifra('data-rep-caja', { etiqueta: 'Debe haber en la caja', valor: enCaja, nota: enlace });
  }

  /* Las anulaciones del período, de la más nueva a la más vieja, por páginas (C.paginas, con su clave: la tabla cuenta
     anulaciones, no ventas), y lo devuelto arriba, en su cifra (revisión independiente del 11-dic-2026, parte 2, M5:
     antes iban todas en una tabla, con su fila de total) */
  function anulaciones(r) {
    const lista = reversosEn(r).sort((a, b) => b.fecha - a.fecha);
    if (!lista.length) return seccion('data-rep-anulaciones', 'Anulaciones', `<p class="texto-suave">No anuló ninguna venta ${C.esc(cuando(r))}.</p>`);
    const pag = C.paginas(lista.length, vista.paginas[PAGINAS.anulaciones], { uno: 'anulación', varios: 'anulaciones', clave: PAGINAS.anulaciones });
    vista.paginas[PAGINAS.anulaciones] = pag.pagina;
    const filas = lista.slice(pag.desde, pag.hasta).map((rv) => {
      const v = C.buscar('ventas', rv.venta);
      const ruta = `#ventas/${rv.venta}`;
      return {
        ruta,
        // El número, que abre la venta, y debajo la pastilla «Anulada» del Historial: lo anulado se nota sin leer, con
        // su ícono y su palabra (EX-18). La fecha lleva su hora debajo, en la misma celda: así la tabla cabe en el celular
        celdas: [
          `<span class="doble"><a class="fila-enlace" href="${C.esc(ruta)}" data-rep-anulacion="${C.esc(rv.id)}">${v ? `N.º ${C.esc(v.numero)}` : C.nada()}</a><span class="insignia insignia--anulada">${C.icono('ban')}Anulada</span></span>`,
          `<span class="doble">${C.esc(C.fecha(rv.fecha))}<span>${C.esc(C.hora(rv.fecha))}</span></span>`,
          C.esc(rv.motivo || '') || null,
          importe(rv.total),
        ],
      };
    });
    return seccion('data-rep-anulaciones', 'Anulaciones',
      `${totalArriba('Lo devuelto', importe(suma(lista, (x) => x.total)))}${C.tabla(['Venta', 'Fecha', 'Motivo', der('Devuelto')], filas, null, { etiqueta: `Anulaciones ${cuando(r)}`, paginas: pag })}`,
      { nota: 'Se restan el día en que se anularon, no el de la venta.' });
  }

  /* ---------- Compras ---------- */

  function compras(r) {
    const actual = pagado(r);
    const cats = porCategoria(r);
    // Lo que compró y gastó, y aparte cada tipo con sus categorías: una cifra por tipo en la franja (EX-21), con su
    // plural de la base. Su ícono y su tono van en la columna Tipo de Por categoría
    const deTipo = (t) => {
      const c = cats.filter((x) => x.tipo === t.id);
      return tarjetaCifra(`data-rep-tipo="${C.esc(t.id)}"`, {
        etiqueta: t.plural,
        valor: c.length ? suma(c, (x) => x.monto) : null,
        nota: c.length ? C.esc(algunos(c.map((x) => x.nombre))) : '',
      });
    };
    const cifras = `<div class="cifras">
        ${tarjetaCifra('data-rep-cifra', { etiqueta: `Lo que compró y gastó ${cuando(r)}`, valor: actual, comparacion: comparar(r, actual, pagado(r.antes)) })}
        ${tiposDeGasto().map(deTipo).join('')}
      </div>`;
    if (!cats.length) {
      return `${cifras}<div data-rep-categorias>${C.vacio({
        icono: 'shopping-bag',
        titulo: `No compró ni gastó nada ${cuando(r)}`,
        texto: 'Registre lo que paga para su negocio: así sabe cuánto le queda de lo que vende.',
        accion: C.tiene('gastos') ? { texto: 'Registrar una compra o un gasto', ruta: '#gastos/nuevo' } : null,
      })}</div>`;
    }
    const total = positivos(cats, (c) => c.monto);
    const filas = cats.map((c) => {
      const ruta = rutaDeCategoria(c.clave);
      const abierta = c.clave === vista.categoria;
      return {
        ruta,
        clase: abierta ? 'es-elegida' : '',
        // El enlace dice si sus registros están abiertos debajo
        celdas: [
          `<a class="fila-enlace" href="${C.esc(ruta)}" aria-expanded="${abierta}">${conParte(`<span data-rep-categoria="${C.esc(c.nombre)}">${C.esc(c.nombre)}</span>`, c.monto, total)}</a>`,
          // El tipo con su ícono y su tono, los mismos de las filas de Gastos y compras (C.tipoDeGasto)
          c.tipo ? (({ nombre, icono, tono }) => `<span class="con-icono con-icono--mosaico">${C.mosaico(icono, tono)}${C.esc(nombre)}</span>`)(C.tipoDeGasto(c.tipo)) : null,
          parte(c.monto, total),
          importe(c.monto),
        ],
      };
    });
    const abierta = cats.find((c) => c.clave === vista.categoria);
    return `${cifras}
      ${seccion('data-rep-categorias', 'Por categoría',
        C.tabla(['Categoría', 'Tipo', COL_PARTE, der('Lo pagado')], filas, ['Total', '', null, importe(actual)], { etiqueta: `Lo que compró y gastó por categoría ${cuando(r)}` }),
        { nota: abierta ? '' : 'Toque una categoría para ver lo que pagó.' })}
      ${abierta ? registros(abierta, r) : ''}`;
  }

  /* Los registros de una categoría en el período, por páginas, y lo pagado arriba, en su cifra (revisión independiente
     del 11-dic-2026, parte 2, M5: antes, todos en una tabla con su fila de total). Cada uno abre su ficha en Gastos y
     compras, y sus columnas se llaman como allá, donde se anota: «Le pagó a» (B7; antes, «Proveedor»). */
  function registros(c, r) {
    const pag = C.paginas(c.filas.length, vista.paginas[PAGINAS.registros], { uno: 'pago', varios: 'pagos', clave: PAGINAS.registros });
    vista.paginas[PAGINAS.registros] = pag.pagina;
    const filas = c.filas.slice(pag.desde, pag.hasta).map((g) => {
      const medio = C.esc(C.medio(g.medio).nombre);
      return {
        ruta: `#gastos/${g.id}`,
        celdas: [
          `<span data-rep-gasto="${C.esc(g.id)}">${C.esc(C.fecha(g.fecha))}</span>`,
          g.proveedor ? C.esc(g.proveedor) : null,
          g.turno ? `<span class="doble">${medio}<span>De la caja</span></span>` : medio,
          importe(g.monto),
        ],
      };
    });
    return seccion(`data-rep-registros="${C.esc(c.nombre)}"`, `${c.nombre}, ${cuando(r)}`,
      `${totalArriba('Lo pagado', importe(c.monto))}${C.tabla(['Fecha', 'Le pagó a', 'Medio de pago', der('Monto')], filas, null, { etiqueta: `${c.nombre}, ${cuando(r)}`, paginas: pag })}`);
  }

  /* ---------- Lo más vendido ---------- */

  function loMasVendido(r) {
    const lista = masVendido(r);
    const orden = `<div data-rep-orden>${C.pildoras('orden', ORDENES, vista.orden, 'Ordenar por')}</div>`;
    if (!lista.length) {
      return `<div data-rep-productos>${C.vacio({
        icono: 'chart',
        titulo: sinVentas(r),
        texto: 'Cuando venda, aquí verá lo que más sale.',
        accion: C.tiene('vender') ? { texto: 'Vender', ruta: '#vender' } : null,
      })}</div>`;
    }
    const abrir = C.tiene('productos');
    const incompletaAqui = { html: `<span class="insignia insignia--ojo">${C.icono('alert')}Incompleta</span>` };
    /* La página que se ve, con la barra de la base al pie de la tabla: «1 a 50 de 60 productos». (Pedido de la
       persona del 11-dic-2026: «hay que hacer paginados en las tablas». Antes la tabla los traía todos.) */
    const pag = C.paginas(lista.length, vista.paginas[PAGINAS.masVendido], { uno: 'producto', varios: 'productos', clave: PAGINAS.masVendido });
    vista.paginas[PAGINAS.masVendido] = pag.pagina;
    const filas = lista.slice(pag.desde, pag.hasta).map((x) => ({
      ruta: abrir && C.buscar('productos', x.id) ? `#productos/${x.id}` : null,
      celdas: [
        // El nombre en .tabla__nombre, como el que envuelve C.tabla: en el celular, dos renglones como mucho (lleva su
        // marca data-rep-producto, así que C.tabla no lo envuelve sola)
        `<span class="tabla__nombre" data-rep-producto="${C.esc(x.id)}">${C.esc(x.nombre)}</span>`,
        C.esc(C.numero(x.unidades)),
        x.incompleta ? incompletaAqui : importe(x.ganancia),
        // Lo cobrado al final: en el celular, la última columna queda fija a la vista
        importe(x.cobrado),
      ],
    }));
    const incompleta = lista.some((x) => x.incompleta);
    /* Sin fila de total: va por páginas, y en la página 2 se leía como el total de esa página. Las unidades de todas
       las páginas van arriba, en su cifra de un renglón; lo cobrado y la ganancia del período están en las cifras de
       la pestaña Ventas. (Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al final, ya que en los
       kpis está, y hay que hacer paginados en las tablas», y después «Sí, hazlo». Revisión independiente, parte 2, M4.)
       Sin la columna «Parte»: la tabla va por unidades y la parte era de lo cobrado; con 40 productos, del 0 % al 6 %,
       con barras que casi no se veían; y decía otra vez lo que ya dice «Lo cobrado», en la misma fila (EX-31). (Pedido
       de la persona del 11-dic-2026: «En lo más vendido me causa confusión la columna "parte"». Antes, Producto,
       Unidades, Ganancia aproximada, Parte y Lo cobrado, y en el celular la parte bajaba bajo el nombre.) */
    return seccion('', `Lo más vendido ${cuando(r)}`,
      `${totalArriba('Unidades vendidas', C.esc(C.numero(suma(lista, (x) => x.unidades))))}<div data-rep-productos>${C.tabla(['Producto', der('Unidades'), der('Ganancia aproximada'), der('Lo cobrado')], filas, null, { etiqueta: `Lo más vendido ${cuando(r)}`, paginas: pag })}</div>`,
      { accion: orden, nota: incompleta ? '«Incompleta»: a alguna de sus ventas le falta el costo.' : '' });
  }

  /* ---------------------------------------------------------------------
     Exportar todo (RF-REP-03): un CSV por colección, en UTF-8 con BOM y
     montos en soles con dos decimales, juntos en un .zip sin comprimir.
     Nunca se cobra por sacar los datos propios: no depende del plan.
     --------------------------------------------------------------------- */

  // «1234.50»: el monto para una hoja de cálculo, sin separador de miles, con cuentas de enteros. Un importe
  // que no es un entero de céntimos no se redondea en silencio: la exportación se detiene y lo dice.
  function decimal(c) {
    if (c == null || c === '') return '';
    const n = Number(c);
    if (!Number.isSafeInteger(n)) throw new RangeError(`Un importe no está en céntimos enteros: ${c}`);
    const abs = Math.abs(n);
    return `${n < 0 ? '-' : ''}${(abs - (abs % 100)) / 100}.${String(abs % 100).padStart(2, '0')}`;
  }
  // «2026-12-10 15:04» en la zona del país: la hoja de cálculo la lee como fecha
  function sello(ms) {
    if (ms == null) return '';
    const p = C.partes(ms);
    const dos = (n) => String(n).padStart(2, '0');
    return `${p.anio}-${dos(p.mes)}-${dos(p.dia)} ${dos(p.hora)}:${dos(p.minuto)}`;
  }
  // Un texto que empieza con = + - @ se abriría como fórmula: se escribe como texto
  function celda(x) {
    let s = x == null ? '' : String(x);
    if (typeof x === 'string' && /^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  const csv = (filas) => `﻿${filas.map((f) => f.map(celda).join(',')).join('\r\n')}\r\n`;
  const quien = (id) => {
    const p = (D.personas || []).find((x) => x.id === id);
    return p ? p.nombre : id || '';
  };
  const medioNombre = (id) => (C.medio(id) ? C.medio(id).nombre : id || '');
  const si = (b) => (b ? 'Sí' : 'No');
  const ESTADOS = { activo: 'Activo', inactivo: 'Inactivo', eliminado: 'Eliminado' };

  function archivos() {
    const todas = (col) => C.lista(col).slice().sort((a, b) => (a.fecha || a.abierto || 0) - (b.fecha || b.abierto || 0));
    const numero = (id) => { const v = C.buscar('ventas', id); return v ? v.numero : ''; };
    const anulada = (v) => C.lista('reversos').some((r) => r.venta === v.id && r.estado === 'activo');
    const ventas = todas('ventas');
    const turnos = todas('turnos');
    const mediosContados = [...new Set(turnos.flatMap((t) => Object.keys(t.contado || {})))];
    return [
      ['ventas.csv', [['Venta', 'Fecha', 'Producto', 'Cantidad', 'Precio', 'Costo', 'Importe', 'Total de la venta', 'Anulada', 'Caja', 'Quién', 'Id de la venta']]
        .concat(ventas.flatMap((v) => (v.lineas || []).map((l) => [v.numero, sello(v.fecha), l.nombre, l.cantidad, decimal(l.precio), decimal(l.costo), decimal(l.cantidad * l.precio), decimal(v.total), si(anulada(v)), v.turno || '', quien(v.por), v.id])))],
      ['cobros.csv', [['Venta', 'Fecha', 'Medio de cobro', 'Monto', 'Recibido', 'Vuelto']]
        .concat(ventas.flatMap((v) => (v.cobros || []).map((c) => {
          const caja = caeEnCaja(c.medio);
          return [v.numero, sello(v.fecha), medioNombre(c.medio), decimal(c.monto), caja ? decimal(v.recibido) : '', caja ? decimal(v.vuelto) : ''];
        })))],
      ['reversos.csv', [['Venta', 'Fecha', 'Motivo', 'Medio de cobro', 'Devuelto', 'Total de la venta', 'Caja', 'Quién', 'Id']]
        .concat(todas('reversos').filter((r) => r.estado === 'activo').flatMap((r) => (r.devoluciones || []).map((d) => [numero(r.venta), sello(r.fecha), r.motivo, medioNombre(d.medio), decimal(d.monto), decimal(r.total), r.turno || '', quien(r.por), r.id])))],
      ['gastos.csv', [['Fecha', 'Tipo', 'Categoría', 'Le pagó a', 'Detalle', 'Monto', 'Medio de pago', 'Caja', 'Anulado', 'Quién', 'Id']]
        .concat(todas('gastos').map((g) => [sello(g.fecha), C.tipoDeGasto(g.tipo).nombre, g.categoria == null ? '' : g.categoria, g.proveedor || '', g.detalle || '', decimal(g.monto), medioNombre(g.medio), g.turno || '', si(g.situacion === 'anulado'), quien(g.por), g.id]))],
      ['turnos.csv', [['Caja', 'Se abrió', 'Fondo', 'Abrió', 'Se cerró', 'Cerró'].concat(mediosContados.map((m) => `Contado en ${medioNombre(m)}`))]
        .concat(turnos.map((t) => [t.id, sello(t.abierto), decimal(t.fondo), quien(t.por), sello(t.cerrado), quien(t.cerradoPor)].concat(mediosContados.map((m) => decimal(t.contado ? t.contado[m] : null)))))],
      ['movimientos.csv', [['Fecha', 'Tipo', 'Monto', 'Motivo', 'Caja', 'Quién', 'Id']]
        .concat(todas('movimientos').map((m) => [sello(m.fecha), m.tipo === 'entrada' ? 'Entrada' : 'Salida', decimal(m.monto), m.motivo || '', m.turno || '', quien(m.por), m.id]))],
      ['productos.csv', [['Producto', 'Precio', 'Costo', 'Categoría', 'Código de barras', 'Estado', 'Id']]
        .concat(C.lista('productos').map((p) => [p.nombre, decimal(p.precio), decimal(p.costo), p.categoria || '', p.codigo || '', ESTADOS[p.estado] || p.estado, p.id]))],
      ['medios.csv', [['Medio de cobro', 'Dónde cae el dinero', 'Orden', 'Estado']]
        .concat(C.lista('medios').map((m) => [m.nombre, m.caeEn || '', m.orden, ESTADOS[m.estado] || m.estado]))],
    ].map(([nombre, filas]) => ({ nombre, texto: csv(filas) }));
  }

  // El CRC-32 de cada archivo, que pide el formato zip
  let tablaCrc = null;
  function crc32(bytes) {
    if (!tablaCrc) {
      tablaCrc = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        tablaCrc[n] = c >>> 0;
      }
    }
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = tablaCrc[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  // Un .zip «guardado», sin comprimir: la cabecera de cada archivo, sus bytes y el índice del final
  function zip(lista, ms) {
    const p = C.partes(ms);
    const hora = (p.hora << 11) | (p.minuto << 5) | Math.floor(p.segundo / 2);
    const fecha = ((p.anio - 1980) << 9) | (p.mes << 5) | p.dia;
    const cod = new TextEncoder();
    const partes = [];
    const indice = [];
    let lugar = 0;
    for (const a of lista) {
      const nombre = cod.encode(a.nombre);
      const datos = cod.encode(a.texto);
      const crc = crc32(datos);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // los nombres van en UTF-8
      local.setUint16(8, 0, true); // sin comprimir
      local.setUint16(10, hora, true);
      local.setUint16(12, fecha, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, datos.length, true);
      local.setUint32(22, datos.length, true);
      local.setUint16(26, nombre.length, true);
      local.setUint16(28, 0, true);
      const central = new DataView(new ArrayBuffer(46));
      central.setUint32(0, 0x02014b50, true);
      central.setUint16(4, 20, true);
      central.setUint16(6, 20, true);
      central.setUint16(8, 0x0800, true);
      central.setUint16(10, 0, true);
      central.setUint16(12, hora, true);
      central.setUint16(14, fecha, true);
      central.setUint32(16, crc, true);
      central.setUint32(20, datos.length, true);
      central.setUint32(24, datos.length, true);
      central.setUint16(28, nombre.length, true);
      central.setUint32(42, lugar, true);
      partes.push(local, nombre, datos);
      indice.push(central, nombre);
      lugar += 30 + nombre.length + datos.length;
    }
    const largoIndice = indice.reduce((s, x) => s + x.byteLength, 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true);
    fin.setUint16(8, lista.length, true);
    fin.setUint16(10, lista.length, true);
    fin.setUint32(12, largoIndice, true);
    fin.setUint32(16, lugar, true);
    return new Blob([...partes, ...indice, fin], { type: 'application/zip' });
  }

  function exportarTodo() {
    const ahora = C.ahora();
    const p = C.partes(ahora);
    const dos = (n) => String(n).padStart(2, '0');
    const negocio = String(C.negocio().nombre || 'negocio').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const nombre = `${negocio}-${p.anio}-${dos(p.mes)}-${dos(p.dia)}.zip`;
    let lista;
    try {
      lista = archivos();
    } catch (e) {
      console.error(e);
      C.avisar('No se pudo armar el archivo: hay un importe que no se puede escribir exacto.');
      return;
    }
    const url = URL.createObjectURL(zip(lista, ahora));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // El navegador termina de leer el archivo después del toque: se suelta más tarde
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    C.avisar('Se descargaron sus datos. Ábralos en Excel o en Google Sheets.');
  }

  C.ruta('#reportes', { titulo: 'Reportes', dibujar, lista: true });
  C.ruta('#reportes/:pestana', { titulo: 'Reportes', dibujar, lista: true });
})();
