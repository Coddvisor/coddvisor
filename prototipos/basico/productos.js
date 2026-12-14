/* Coddvisor, maqueta del Básico sin RUC: Productos, sin stock (#productos,
   #productos/nuevo, #productos/<id>). Persona B.
   La tabla de los productos (EX-29), con el buscador y las fichas del Punto de
   venta, y la ficha para crear o cambiar uno: nombre, precio y categoría;
   código de barras y costo, si quiere. Vender y comprar no descuentan nada: el
   stock es una función que este plan no trae (PLAN.md, punto 2), y ninguna
   pantalla habla de él. Carga desde una hoja de cálculo (RF-CAT-03) y avisa si
   un código de barras se repite (RF-CAT-05). Escribe en «productos». */

(function () {
  'use strict';

  const RUTA = '#productos';
  /* Lo que se buscó, qué se ve y la página de la tabla: sobreviven al ir a un producto y volver. ver: 'activo' (a la
     venta) o 'inactivo' (los desactivados); categoria: una, o null para todas; pagina: la de la tabla, de la base
     (C.paginas, D.filasPorPagina). Buscar o elegir una ficha vuelve a la primera. */
  const filtro = { texto: '', categoria: null, ver: 'activo', pagina: 1 };
  /* De dónde se llega a la lista, como en el Historial: la página se guarda solo al volver de un producto que se abrió
     desde ella; por el menú o desde otra pantalla, la página 1. 'lista', 'producto' (abierto desde la lista), 'otra'
     o null (se salió de Productos). recien: el id de lo que se acaba de guardar, para mostrarlo una vez. (Revisión
     independiente del 11-dic-2026, parte 2, M3: un producto nuevo podía quedar escondido por la ficha, la búsqueda o
     la página de antes.) */
  let llegada = null;
  let recien = null;
  window.addEventListener('hashchange', () => {
    if (location.hash.split('/')[0] !== RUTA) llegada = null;
  });

  // ---------- Ayudas ----------

  // El nombre de la fila del menú: el título y la pestaña lo repiten (EX-22).
  const nombreFila = () => C.nombreDe(RUTA);

  // Las categorías para elegir al crear uno: primero las de fábrica, después las que agregó el negocio.
  function categorias() {
    const usadas = C.lista('productos').map((p) => p.categoria).filter(Boolean);
    return [...new Set([...D.categoriasProducto, ...usadas])];
  }
  // Las de las fichas, como en el Punto de venta: solo las que tienen productos a la venta, las de fábrica en su
  // orden y después las del negocio.
  function categoriasConProductos(todos) {
    const usadas = new Set(todos.filter((p) => p.estado === 'activo' && p.categoria).map((p) => p.categoria));
    const deFabrica = D.categoriasProducto.filter((c) => usadas.has(c));
    const propias = [...usadas].filter((c) => !D.categoriasProducto.includes(c)).sort((a, b) => a.localeCompare(b, 'es'));
    return [...deFabrica, ...propias];
  }

  /* Lo vendido en los últimos días, hoy incluido, por producto: { unidades, cobrado }. Cuántos días es un dato
     (D.diasDeLoVendido, 30). Los días son los del país (C.inicioDelDia y C.sumarDias, desde C.ahora), y una venta
     anulada, la que tiene su reverso, no cuenta. */
  const enLosDias = () => `en ${C.numero(D.diasDeLoVendido)} días`;
  function vendidoEnLosDias() {
    const desde = C.sumarDias(C.inicioDelDia(C.ahora()), -(D.diasDeLoVendido - 1));
    const por = {};
    for (const v of C.lista('ventas')) {
      if (v.fecha < desde || C.reversoDe(v.id)) continue;
      for (const l of v.lineas || []) {
        const x = por[l.producto] || (por[l.producto] = { unidades: 0, cobrado: 0 });
        x.unidades += l.cantidad;
        x.cobrado += l.cantidad * l.precio;
      }
    }
    return por;
  }

  // El ícono de su categoría en mosaico, como en el Punto de venta: decorativo, el nombre de al lado dice qué es.
  const mosaico = (p) => `<span class="icono-mosaico">${C.icono(C.iconoDeCategoria(p.categoria))}</span>`;
  // Lo que gana por unidad. Sin costo no hay ganancia que decir: lo dice con su ícono y su palabra (RF-CAT-03, EX-18).
  const gana = (p) => (p.costo == null ? `<span class="insignia insignia--ojo">${C.icono('alert')}Sin costo</span>` : C.esc(C.soles(p.precio - p.costo)));

  // ---------- La lista ----------

  /* EX-29: una fila por producto y una columna por dato. Los números y los importes, a la derecha; el precio, al
     final: en el celular queda fijo junto al nombre, que es la primera columna. */
  const columnasTabla = () => ['Producto', 'Categoría', { titulo: `Vendió ${enLosDias()}`, der: true }, { titulo: 'Gana por unidad', der: true }, { titulo: 'Precio', der: true }];
  function filaProducto(p, vendido) {
    const ruta = `${RUTA}/${p.id}`;
    const nombre = `<a class="fila-enlace" href="${C.esc(ruta)}">${C.esc(p.nombre)}</a>`;
    // El desactivado lo dice en la primera columna, que en el celular queda fija (EX-18: ícono y palabra)
    const conEstado = p.estado === 'activo' ? nombre : `<span class="doble">${nombre}<span class="insignia">${C.icono('ban')}Desactivado</span></span>`;
    return {
      ruta,
      clase: p.estado === 'activo' ? '' : 'fila--apagada',
      celdas: [
        `<span class="con-icono">${mosaico(p)}${conEstado}</span>`,
        p.categoria ? C.esc(p.categoria) : null,
        C.numero(vendido[p.id] ? vendido[p.id].unidades : 0),
        gana(p),
        C.esc(C.soles(p.precio)),
      ],
    };
  }

  /* Lo recién guardado, en la tabla ya dibujada: su fila se marca un momento (.fila--nueva, estilo.css) y se trae a
     la vista. Después de dibujar: la base lleva la pantalla arriba al cambiar de ruta. Lo mismo hace Gastos y compras;
     si otra pantalla lo necesita, es de la base. */
  function marcarNuevo(caja, ruta) {
    const fila = [...caja.querySelectorAll('tbody tr')].find((tr) => tr.dataset.ruta === ruta);
    if (!fila) return;
    fila.classList.add('fila--nueva');
    // Al medio de la pantalla: abajo la taparía el aviso de lo que se guardó
    requestAnimationFrame(() => fila.scrollIntoView({ block: 'center' }));
  }

  function dibujarLista(el) {
    // Solo al volver de un producto abierto desde la lista sigue la página de antes (llegada, arriba)
    if (llegada !== 'producto' && llegada !== 'lista') filtro.pagina = 1;
    llegada = 'lista';
    const todos = C.lista('productos');
    const aLaVenta = todos.filter((p) => p.estado === 'activo').length;
    // Una categoría que ya no tiene productos a la venta deja de ser una ficha: se vuelve a ver todas
    if (filtro.categoria && !categoriasConProductos(todos).includes(filtro.categoria)) filtro.categoria = null;
    el.innerHTML = `<div class="pagina">
      <div class="cabeza">
        <div class="cabeza__titulo"><h1>${C.esc(nombreFila())}</h1><span class="cabeza__sub">${aLaVenta ? `${C.numero(aLaVenta)} a la venta` : 'Lo que vende, con su precio'}</span></div>
        <div class="cabeza__acciones">
          <button type="button" class="btn btn-2" data-accion="cargar">${C.icono('sheet')}Cargar desde Excel</button>
          <a class="btn btn-1" href="${RUTA}/nuevo">${C.icono('plus')}Nuevo producto</a>
        </div>
      </div>
      ${todos.length ? `<label class="campo buscador">${C.icono('search')}<input type="search" data-buscar aria-label="Buscar productos" placeholder="Busque por nombre o código" value="${C.esc(filtro.texto)}" autocomplete="off"></label>
      <div class="fichas pdv-categorias productos-fichas" role="group" aria-label="Qué productos ver" data-fichas></div>
      <div class="cifras productos-cifra"><section class="tarjeta" data-productos-cifra></section></div>` : ''}
      <div class="productos-tabla" data-tabla></div>
    </div>`;
    el.querySelector('[data-accion="cargar"]').onclick = cargar;
    const caja = el.querySelector('[data-tabla]');
    if (!todos.length) {
      // EX-14: vacía, dice para qué sirve y ofrece el primer paso
      caja.innerHTML = `<div class="tarjeta tarjeta--plana">${C.vacio({
        icono: 'package',
        titulo: 'Todavía no tiene productos',
        texto: 'Cree cada producto con su nombre y su precio, o cárguelos todos desde su hoja de cálculo. Después los vende tocándolos o leyendo su código.',
        accion: { texto: 'Crear su primer producto', ruta: `${RUTA}/nuevo` },
      })}</div>`;
      return;
    }
    // Lo vendido se cuenta una vez al abrir la pantalla, no con cada letra que se escribe
    const vendido = vendidoEnLosDias();
    const fichas = el.querySelector('[data-fichas]');
    pintarFichas(fichas, todos);
    pintarTabla(el, todos, vendido);
    el.querySelector('[data-buscar]').oninput = (e) => {
      filtro.texto = e.target.value;
      filtro.pagina = 1;
      pintarTabla(el, todos, vendido);
    };
    fichas.onclick = (e) => {
      const b = e.target.closest('.ficha');
      if (!b) return;
      filtro.ver = b.dataset.ver || 'activo';
      filtro.categoria = b.dataset.ver ? null : b.dataset.cat || null;
      filtro.pagina = 1;
      pintarFichas(fichas, todos);
      pintarTabla(el, todos, vendido);
    };
    /* «Anterior» y «Siguiente» de la barra (C.paginas): la base lleva después la vista, el foco y el anuncio. Se
       escucha en la página, que se dibuja de nuevo cada vez: en .contenido, que queda, se juntarían. */
    el.querySelector('.pagina').addEventListener('paginar', (e) => {
      filtro.pagina = e.detail.pagina;
      pintarTabla(el, todos, vendido);
    });
  }

  // Todas, cada categoría con productos a la venta y los desactivados: se elige una sola, como en el Punto de venta.
  function pintarFichas(caja, todos) {
    const activos = filtro.ver === 'activo';
    const ficha = (dato, texto, elegida) => `<button type="button" class="ficha" ${dato} aria-pressed="${elegida}">${C.esc(texto)}</button>`;
    // Si el foco estaba en una ficha, vuelve a la elegida: dibujar de nuevo no lo pierde
    const conFoco = caja.contains(document.activeElement);
    caja.innerHTML = ficha('data-cat=""', 'Todas', activos && !filtro.categoria)
      + categoriasConProductos(todos).map((c) => ficha(`data-cat="${C.esc(c)}"`, c, activos && filtro.categoria === c)).join('')
      + ficha('data-ver="inactivo"', 'Desactivados', !activos);
    const elegida = caja.querySelector('[aria-pressed="true"]');
    if (elegida && conFoco) elegida.focus({ preventScroll: true });
  }

  function pintarTabla(raiz, todos, vendido) {
    const caja = raiz.querySelector('[data-tabla]');
    const buscado = filtro.texto.trim();
    // RF-CAT-04: cada palabra escrita está en el nombre, la categoría o el código de barras, sin tildes ni mayúsculas
    const hallados = todos
      .filter((p) => p.estado === filtro.ver)
      .filter((p) => !filtro.categoria || p.categoria === filtro.categoria)
      .filter((p) => !buscado || C.coincide(`${p.nombre} ${p.categoria || ''} ${p.codigo || ''}`, buscado))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    // Sin productos que mostrar, la cifra de arriba no tiene qué contar: se esconde, y el aviso queda arriba
    const franja = raiz.querySelector('.productos-cifra');
    franja.hidden = !hallados.length;
    if (!hallados.length) {
      const sinFiltro = !buscado && !filtro.categoria;
      caja.innerHTML = `<div class="tarjeta tarjeta--plana">${filtro.ver === 'inactivo' && sinFiltro
        ? C.vacio({ icono: 'package', titulo: 'No tiene productos desactivados', texto: 'Un producto que ya no vende se desactiva: deja de salir al vender y sus ventas pasadas lo siguen nombrando.' })
        : C.vacio({
          icono: 'search',
          titulo: buscado ? `No hay productos con «${buscado}»` : 'No hay productos aquí',
          texto: 'Busque por el nombre o el código de barras, o vea todos sus productos.',
          accion: '<button type="button" class="btn btn-2" data-accion="ver-todos">Ver todos</button>',
        })}</div>`;
      const verTodos = caja.querySelector('[data-accion="ver-todos"]');
      if (verTodos) {
        verTodos.onclick = () => {
          Object.assign(filtro, { texto: '', categoria: null, ver: 'activo', pagina: 1 });
          dibujarLista(raiz);
        };
      }
      return;
    }
    /* La página que se ve, con la barra de la base al pie de la tabla: «1 a 50 de 60 productos», «Anterior» y
       «Siguiente». Si la página guardada quedó vacía (se desactivó el único de la última), C.paginas da la última con
       filas. (Pedido de la persona del 11-dic-2026: «hay que hacer paginados en las tablas». Antes la tabla crecía
       de a tandas con un botón.) */
    // Lo recién guardado se ve: la página es la suya (cuántas filas lleva una página es de la base, D.filasPorPagina)
    const nuevo = recien ? hallados.findIndex((p) => p.id === recien) : -1;
    if (nuevo >= 0) filtro.pagina = Math.floor(nuevo / D.filasPorPagina) + 1;
    const pag = C.paginas(hallados.length, filtro.pagina, { uno: 'producto', varios: 'productos' });
    filtro.pagina = pag.pagina;
    /* Sin fila de total: lo vendido de todos los que se ven, de todas las páginas, va arriba, en su cifra; cuántos
       son, en la barra de páginas y bajo el título. (Revisión independiente del 11-dic-2026, parte 2, M4; la persona:
       «Que tan necesario es ese total al final, ya que en los kpis está, y hay que hacer paginados en las tablas»,
       «Sí, hazlo». Antes iba al pie «Total», cuántos productos y lo vendido.) */
    const unidades = hallados.reduce((s, p) => s + (vendido[p.id] ? vendido[p.id].unidades : 0), 0);
    franja.querySelector('[data-productos-cifra]').innerHTML = C.cifra({ etiqueta: `Vendió ${enLosDias()}`, valor: C.esc(C.numero(unidades)), nota: unidades === 1 ? 'unidad' : 'unidades' });
    caja.innerHTML = C.tabla(columnasTabla(), hallados.slice(pag.desde, pag.hasta).map((p) => filaProducto(p, vendido)), null, { etiqueta: nombreFila(), paginas: pag });
    if (nuevo >= 0) marcarNuevo(caja, `${RUTA}/${recien}`);
    recien = null;
  }

  // ---------- Crear y cambiar ----------

  function codigoRepetido(codigo, menosId) {
    if (!codigo) return null;
    return C.lista('productos').find((p) => p.codigo === codigo && p.id !== menosId) || null;
  }

  /* La ficha de un producto, para crearlo (id null) o cambiarlo, como «Crear producto» de la maqueta del ERP: lo
     básico y el precio en dos tarjetas, y un solo botón ámbar al final (EX-10). Desactivar y Eliminar van arriba, en
     el tinte del secundario. */
  function dibujarFicha(el, id) {
    llegada = id && (llegada === 'lista' || llegada === 'producto') ? 'producto' : 'otra';
    const p = id ? C.buscar('productos', id) : null;
    const volver = `<a class="volver" href="${RUTA}">${C.icono('arrow-left')}${C.esc(nombreFila())}</a>`;
    if (id && (!p || p.estado === 'eliminado')) {
      el.innerHTML = `<div class="pagina pagina--angosta">${volver}${C.vacio({ icono: 'package', titulo: 'No encontramos este producto', texto: 'Puede que lo hayan eliminado. Los demás siguen en la lista.', accion: { texto: 'Ver productos', ruta: RUTA } })}</div>`;
      return;
    }
    const vendido = p ? vendidoEnLosDias()[p.id] || { unidades: 0, cobrado: 0 } : null;
    // Un monto en su campo, con los decimales del país y sin el símbolo, como en la Caja; C.aCentimos lo lee de vuelta
    const enCampo = (c) => (c == null ? '' : C.esc(C.soles(c).replace(/^[^\d]+/, '')));
    const cabeza = p
      ? `<div class="con-icono">${mosaico(p)}<div class="cabeza__titulo"><h1>${C.esc(p.nombre)}</h1><span class="cabeza__sub">${C.esc(p.categoria || 'Sin categoría')}</span></div></div>
        <div class="cabeza__acciones">
          <button type="button" class="btn btn-2" data-accion="activar">${p.estado === 'activo' ? `${C.icono('ban')}Desactivar` : `${C.icono('undo')}Volver a vender`}</button>
          <button type="button" class="btn btn-2" data-accion="eliminar">${C.icono('x')}Eliminar</button>
        </div>`
      : '<div class="cabeza__titulo"><h1>Nuevo producto</h1><span class="cabeza__sub">Con el nombre y el precio ya lo puede vender.</span></div>';
    /* EX-21: una cifra por celda, en una franja, sin ícono: la etiqueta dice qué es. (Pedido de la persona del
       11-dic-2026: «Y si son necesarios los iconos en los kpis?»; «Sí, quítalos».) */
    const cifras = p ? `<div class="cifras">
        <section class="tarjeta">${C.cifra({ etiqueta: `Vendió ${enLosDias()}`, valor: C.numero(vendido.unidades), nota: vendido.unidades === 1 ? 'unidad' : 'unidades' })}</section>
        <section class="tarjeta">${C.cifra({ etiqueta: `Cobró por él ${enLosDias()}`, valor: vendido.cobrado })}</section>
      </div>` : '';

    el.innerHTML = `<div class="pagina pagina--angosta">
      ${volver}
      <div class="cabeza">${cabeza}</div>
      ${p && p.estado === 'inactivo' ? `<p class="aviso">${C.icono('ban')}<span>Desactivado: no sale al vender. Sus ventas pasadas lo siguen nombrando.</span></p>` : ''}
      ${cifras}
      <form class="productos-form" novalidate>
        <section class="tarjeta" aria-labelledby="producto-basico">
          <h2 id="producto-basico">Lo básico</h2>
          <div class="formulario">
            <div class="campo entero"><label for="nombre">Nombre</label><input id="nombre" value="${C.esc(p ? p.nombre : '')}" placeholder="Por ejemplo, Arroz extra 1 kg" autocomplete="off"></div>
            <div class="campo"><label for="categoria">Categoría</label><input id="categoria" list="categorias" value="${C.esc(p ? p.categoria : '')}" placeholder="Elija o escriba una" autocomplete="off"><datalist id="categorias">${categorias().map((c) => `<option value="${C.esc(c)}">`).join('')}</datalist></div>
            <div class="campo"><label for="codigo">Código de barras <span class="texto-suave">(si trae)</span></label><input id="codigo" inputmode="numeric" value="${C.esc(p && p.codigo ? p.codigo : '')}" autocomplete="off"></div>
          </div>
        </section>
        <section class="tarjeta" aria-labelledby="producto-precio">
          <h2 id="producto-precio">Precio y costo</h2>
          <div class="formulario">
            <div class="campo campo--monto"><label for="precio">Precio de venta</label><input id="precio" inputmode="decimal" value="${enCampo(p && p.precio)}" placeholder="${enCampo(0)}" autocomplete="off"></div>
            <div class="campo campo--monto"><label for="costo">Cuánto le cuesta <span class="texto-suave">(si quiere)</span></label><input id="costo" inputmode="decimal" value="${enCampo(p && p.costo)}" placeholder="${enCampo(0)}" autocomplete="off"></div>
          </div>
          <div data-ganancia aria-live="polite"></div>
        </section>
        <div class="pie-fijo productos-pie">
          <p class="campo__error" role="alert" hidden></p>
          <button class="btn btn-1 btn-ancho" type="submit">${p ? 'Guardar cambios' : 'Crear producto'}</button>
        </div>
      </form>
    </div>`;

    const form = el.querySelector('form');
    const campo = (selector) => form.querySelector(selector);
    // Lo que gana, al escribir el precio o el costo. El porcentaje lo escribe el formateador del país (C.porcentaje).
    const verGanancia = () => {
      const precio = C.aCentimos(campo('#precio').value);
      const costoTexto = campo('#costo').value.trim();
      const costo = costoTexto ? C.aCentimos(costoTexto) : null;
      const nota = campo('[data-ganancia]');
      if (precio && costo != null) {
        const g = precio - costo;
        // Venderlo a menos de lo que cuesta es un aviso, no un error: se puede guardar igual
        nota.innerHTML = g >= 0
          ? `<p class="aviso">${C.icono('trending-up')}<span>Gana <strong>${C.esc(C.soles(g))}</strong> por unidad, el ${C.esc(C.porcentaje(g / precio))} del precio.</span></p>`
          : `<p class="aviso aviso--ojo">${C.icono('alert')}<span>Lo vende a menos de lo que le cuesta: pierde <strong>${C.esc(C.soles(-g))}</strong> por unidad.</span></p>`;
      } else {
        nota.innerHTML = '<p class="campo__ayuda">Con lo que le cuesta, los reportes le dicen cuánto gana.</p>';
      }
    };
    campo('#precio').oninput = verGanancia;
    campo('#costo').oninput = verGanancia;
    verGanancia();
    // Con teclado, el cursor espera en el nombre; en el celular no abre el teclado solo
    if (!p && window.matchMedia && window.matchMedia('(pointer: fine)').matches) campo('#nombre').focus({ preventScroll: true });

    // Se guarda una sola vez: dos toques seguidos no crean dos productos (revisión independiente del 11-dic-2026,
    // parte 2, M3)
    let enviado = false;
    form.onsubmit = (e) => {
      e.preventDefault();
      if (enviado) return;
      const err = campo('.campo__error');
      const mal = (t) => { err.textContent = t; err.hidden = false; };
      const nombre = campo('#nombre').value.trim();
      const precio = C.aCentimos(campo('#precio').value);
      const costoTexto = campo('#costo').value.trim();
      const costo = costoTexto ? C.aCentimos(costoTexto) : null;
      const codigo = campo('#codigo').value.trim() || null;
      if (!nombre) return mal('Escriba el nombre.');
      if (!precio) return mal('Escriba el precio de venta, por ejemplo 4.50.');
      if (costoTexto && costo === null) return mal('Escriba el costo como un monto, por ejemplo 3.80, o déjelo vacío.');
      const otro = codigoRepetido(codigo, p && p.id);
      if (otro) return mal(`El código ${codigo} ya lo tiene «${otro.nombre}». Revise el código antes de guardar.`); // RF-CAT-05
      enviado = true;
      let guardado;
      try {
        guardado = C.guardar('productos', Object.assign({}, p || { estado: 'activo' }, { nombre, precio, costo, categoria: campo('#categoria').value.trim() || null, codigo }));
      } catch {
        enviado = false;
        return mal('No se pudo guardar. Vuelva a intentarlo en un momento.');
      }
      // La pantalla cambia: el segundo clic de un doble clic no abre lo que quede debajo (C.sinDobleToque)
      C.sinDobleToque();
      // Lo guardado se ve al volver: sin la ficha ni la búsqueda que lo esconderían, en la página donde está
      recien = guardado.id;
      filtro.ver = guardado.estado === 'inactivo' ? 'inactivo' : 'activo';
      if (filtro.categoria && filtro.categoria !== guardado.categoria) filtro.categoria = null;
      if (filtro.texto.trim() && !C.coincide(`${guardado.nombre} ${guardado.categoria || ''} ${guardado.codigo || ''}`, filtro.texto.trim())) filtro.texto = '';
      C.avisar(p ? 'Cambios guardados' : `«${guardado.nombre}» ya está a la venta`);
      C.ir(RUTA);
    };

    if (p) {
      el.querySelector('[data-accion="activar"]').onclick = () => {
        const activo = p.estado === 'activo';
        C.guardar('productos', Object.assign({}, p, { estado: activo ? 'inactivo' : 'activo' }));
        // Lo reversible no pregunta: se hace y se ofrece deshacer (EX-11)
        C.avisar(activo ? 'Desactivado: ya no sale al vender' : 'Otra vez a la venta', {
          deshacer: () => {
            C.guardar('productos', p);
            C.repintar();
          },
        });
        C.repintar();
      };
      el.querySelector('[data-accion="eliminar"]').onclick = async () => {
        const si = await C.confirmar({ titulo: 'Eliminar el producto', texto: `«${p.nombre}» deja de verse en Productos y al vender. Las ventas pasadas lo siguen nombrando. Si solo deja de venderlo por un tiempo, mejor desactívelo.`, si: 'Eliminar' });
        if (!si) return;
        C.guardar('productos', Object.assign({}, p, { estado: 'eliminado' }));
        C.avisar('Producto eliminado');
        C.ir(RUTA);
      };
    }
  }

  // ---------- Cargar desde una hoja de cálculo (RF-CAT-03) ----------

  const COLUMNAS = ['Nombre', 'Precio', 'Categoría', 'Costo', 'Código de barras'];

  function leerHoja(texto) {
    const lineas = texto.split(/\r?\n/).filter((l) => l.trim());
    if (!lineas.length) return { filas: [], errores: [] };
    const sep = lineas[0].includes('\t') ? '\t' : lineas[0].includes(';') ? ';' : ',';
    const partir = (l) => l.split(sep).map((x) => x.trim().replace(/^"|"$/g, ''));
    let inicio = 0;
    if (/nombre/i.test(lineas[0])) inicio = 1;
    const filas = [];
    const errores = [];
    const codigosHoja = {};
    for (let i = inicio; i < lineas.length; i++) {
      const [nombre, precioT, categoria, costoT, codigo] = partir(lineas[i]);
      const n = i + 1;
      const precio = C.aCentimos(precioT);
      const costo = costoT ? C.aCentimos(costoT) : null;
      const problemas = [];
      if (!nombre) problemas.push('falta el nombre');
      if (!precio) problemas.push(precioT ? `el precio «${precioT}» no es un monto` : 'falta el precio');
      if (costoT && costo === null) problemas.push(`el costo «${costoT}» no es un monto`);
      if (codigo) {
        if (codigosHoja[codigo]) problemas.push(`el código ${codigo} se repite con la fila ${codigosHoja[codigo]}`);
        codigosHoja[codigo] = n;
      }
      if (problemas.length) errores.push(`Fila ${n}: ${problemas.join(', ')}.`);
      else filas.push({ nombre, precio, categoria: categoria || null, costo, codigo: codigo || null });
    }
    return { filas, errores };
  }

  function cargar() {
    let leido = null;
    const m = C.modal({
      titulo: 'Cargar productos desde Excel',
      ancho: true,
      cuerpo: `<p>Copie las filas de su hoja de cálculo y péguelas aquí, o suba el archivo guardado como CSV. Las columnas van en este orden: <strong>${COLUMNAS.join(', ')}</strong>. Costo y código, si los tiene.</p>
        <div class="campo"><label for="hoja">Filas de su hoja</label><textarea id="hoja" rows="8" placeholder="${COLUMNAS.join('\t')}&#10;Arroz extra 1 kg\t4.50\tAbarrotes\t3.80\t7750000000011"></textarea></div>
        <div><label class="btn btn-2 btn-chico">${C.icono('upload')}Subir archivo CSV<input type="file" accept=".csv,.txt" hidden data-archivo></label></div>
        <div data-resultado></div>
        <p class="texto-suave">Si un producto ya existe con el mismo nombre o el mismo código, se le cambian el precio y lo demás: subir la misma hoja dos veces no lo duplica.</p>`,
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (x) => x.cerrar() },
        { texto: 'Revisar', clase: 'btn-1', alTocar: () => revisar() },
      ],
    });
    const hoja = m.el.querySelector('#hoja');
    m.el.querySelector('[data-archivo]').onchange = async (e) => {
      const archivo = e.target.files[0];
      if (archivo) { hoja.value = await archivo.text(); revisar(); }
    };
    hoja.oninput = () => { leido = null; pie('Revisar', revisar); };

    function pie(texto, fn) {
      const b = m.el.querySelector('.modal__pie .btn-1');
      b.textContent = texto;
      b.onclick = (e) => { e.stopPropagation(); fn(); };
    }

    function revisar() {
      leido = leerHoja(hoja.value);
      const r = m.el.querySelector('[data-resultado]');
      if (!leido.filas.length && !leido.errores.length) {
        r.innerHTML = `<div class="aviso aviso--ojo">${C.icono('alert')}<span>No hay filas para revisar.</span></div>`;
        return;
      }
      if (leido.errores.length) {
        r.innerHTML = `<div class="aviso aviso--mal">${C.icono('alert')}<span><strong>Corrija ${leido.errores.length === 1 ? 'esta fila' : `estas ${leido.errores.length} filas`} y vuelva a revisar. No se guardó nada.</strong><br>${leido.errores.map(C.esc).join('<br>')}</span></div>`;
        pie('Revisar', revisar);
        return;
      }
      const existentes = C.lista('productos');
      const cambian = leido.filas.filter((f) => existentes.some((p) => p.nombre.toLowerCase() === f.nombre.toLowerCase() || (f.codigo && p.codigo === f.codigo))).length;
      r.innerHTML = `<div class="aviso aviso--bien">${C.icono('circle-check')}<span>Todo está bien: ${leido.filas.length - cambian} productos nuevos${cambian ? ` y ${cambian} que ya tenía, con sus datos al día` : ''}.</span></div>`;
      pie('Guardar los productos', guardarHoja);
    }

    function guardarHoja() {
      const existentes = C.lista('productos');
      for (const f of leido.filas) {
        const ya = existentes.find((p) => p.nombre.toLowerCase() === f.nombre.toLowerCase() || (f.codigo && p.codigo === f.codigo));
        C.guardar('productos', Object.assign({}, ya || { estado: 'activo' }, f, { costo: f.costo, categoria: f.categoria || (ya && ya.categoria) || null }));
      }
      m.cerrar();
      C.avisar(`Se cargaron ${leido.filas.length} productos`);
      C.repintar();
    }
  }

  // La tabla es una lista (EX-29); «nuevo» abre la ficha vacía, para crear uno.
  C.ruta(RUTA, { titulo: nombreFila(), dibujar: (el) => dibujarLista(el), lista: true });
  C.ruta(`${RUTA}/:id`, { titulo: nombreFila(), dibujar: (el, p) => dibujarFicha(el, p.id === 'nuevo' ? null : p.id) });
})();
