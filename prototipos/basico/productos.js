/* Coddvisor, maqueta del Básico sin RUC: Productos, sin stock (#productos,
   #productos/nuevo, #productos/<id>). Persona B.
   Nombre, precio y categoría; código de barras y costo, si quiere. Vender y
   comprar no descuentan nada: el stock es una función que este plan no trae
   (PLAN.md, punto 2), y ninguna pantalla habla de él. Carga desde una hoja de
   cálculo (RF-CAT-03) y avisa si un código de barras se repite (RF-CAT-05).
   Escribe en «productos». */

(function () {
  'use strict';

  const filtro = { texto: '', categoria: null, ver: 'activo' };

  function categorias() {
    const usadas = C.lista('productos').map((p) => p.categoria).filter(Boolean);
    return [...new Set([...D.categoriasProducto, ...usadas])];
  }

  function ganancia(p) {
    if (p.costo == null) return '<span class="insignia insignia--ojo">Costo por anotar</span>';
    const g = p.precio - p.costo;
    return `<span class="texto-suave">Gana ${C.soles(g)}</span>`;
  }

  // ---------- La lista ----------

  function lista(el) {
    const todos = C.lista('productos');
    el.innerHTML = `<div class="pagina">
      <div class="cabeza">
        <div class="cabeza__titulo"><h1>Productos</h1><span class="cabeza__sub">${todos.filter((p) => p.estado === 'activo').length} a la venta</span></div>
        <div class="cabeza__acciones">
          <button class="btn btn-2" data-accion="cargar">${C.icono('sheet')}Cargar desde Excel</button>
          <a class="btn btn-1" href="#productos/nuevo">${C.icono('plus')}Nuevo producto</a>
        </div>
      </div>
      <div class="cabeza">
        <label class="campo buscador"><span hidden>Buscar</span>${C.icono('search')}<input type="search" data-buscar placeholder="Busque por nombre o código" value="${C.esc(filtro.texto)}" autocomplete="off"></label>
        <div class="segmento" role="group" aria-label="Cuáles">
          <button data-ver="activo" aria-pressed="${filtro.ver === 'activo'}">A la venta</button>
          <button data-ver="inactivo" aria-pressed="${filtro.ver === 'inactivo'}">En pausa</button>
        </div>
      </div>
      <div class="fichas" role="group" aria-label="Categoría">
        <button class="ficha" data-cat="" aria-pressed="${!filtro.categoria}">Todas</button>
        ${categorias().map((c) => `<button class="ficha" data-cat="${C.esc(c)}" aria-pressed="${filtro.categoria === c}">${C.esc(c)}</button>`).join('')}
      </div>
      <div class="tarjeta tarjeta--plana"><div class="lista" data-filas></div></div>
    </div>`;

    const filas = el.querySelector('[data-filas]');
    function pintarFilas() {
      const t = filtro.texto.toLowerCase().trim();
      const vistos = todos
        .filter((p) => p.estado === filtro.ver)
        .filter((p) => !filtro.categoria || p.categoria === filtro.categoria)
        .filter((p) => !t || p.nombre.toLowerCase().includes(t) || (p.codigo || '').includes(t))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      filas.innerHTML = vistos.map((p) => `<a class="fila fila--enlace ${p.estado !== 'activo' ? 'fila--apagada' : ''}" href="#productos/${p.id}">
          <span class="fila__ico">${C.icono('package')}</span>
          <span class="fila__texto"><strong>${C.esc(p.nombre)}</strong><span>${C.esc(p.categoria || 'Sin categoría')}${p.codigo ? `, código ${C.esc(p.codigo)}` : ''}</span></span>
          <span class="fila__fin"><span class="monto">${C.soles(p.precio)}</span>${ganancia(p)}</span>
        </a>`).join('') || (filtro.ver === 'inactivo' && !t && !filtro.categoria
          ? C.vacio({ icono: 'package', titulo: 'No tiene productos en pausa', texto: 'Si deja de vender algo por un tiempo, póngalo en pausa: no sale al vender y lo puede volver a vender cuando quiera.' })
          : C.vacio({ icono: 'search', titulo: 'No lo encontramos', texto: 'Pruebe con otra palabra, o agréguelo como producto nuevo.', accion: { texto: 'Nuevo producto', ruta: '#productos/nuevo' } }));
    }
    pintarFilas();
    el.querySelector('[data-buscar]').oninput = (e) => { filtro.texto = e.target.value; pintarFilas(); };
    el.querySelectorAll('[data-ver]').forEach((b) => (b.onclick = () => { filtro.ver = b.dataset.ver; lista(el); }));
    el.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { filtro.categoria = b.dataset.cat || null; lista(el); }));
    el.querySelector('[data-accion="cargar"]').onclick = cargar;
  }

  // ---------- Crear y cambiar ----------

  function codigoRepetido(codigo, menosId) {
    if (!codigo) return null;
    return C.lista('productos').find((p) => p.codigo === codigo && p.id !== menosId) || null;
  }

  function ficha(el, id) {
    const p = id ? C.buscar('productos', id) : null;
    if (id && (!p || p.estado === 'eliminado')) {
      el.innerHTML = `<div class="pagina">${C.vacio({ icono: 'package', titulo: 'Este producto ya no está', accion: { texto: 'Ver productos', ruta: '#productos' } })}</div>`;
      return;
    }
    const desde = C.inicioDelDia(Date.now()) - 29 * 86400000;
    let unidades = 0;
    let cobrado = 0;
    if (p) {
      for (const v of C.lista('ventas')) {
        if (v.situacion !== 'cobrada' || v.fecha < desde) continue;
        for (const l of v.lineas) if (l.producto === p.id) { unidades += l.cantidad; cobrado += l.cantidad * l.precio; }
      }
    }
    const dinero = (c) => (c == null ? '' : (c / 100).toFixed(2));

    el.innerHTML = `<div class="pagina pagina--angosta">
      <a class="volver" href="#productos">${C.icono('arrow-left')}Productos</a>
      <div class="cabeza">
        <div class="cabeza__titulo"><h1>${p ? C.esc(p.nombre) : 'Nuevo producto'}</h1>${p && p.estado === 'inactivo' ? '<span class="cabeza__sub">En pausa: no sale al vender</span>' : ''}</div>
      </div>
      ${p ? `<div class="rejilla">
        <div class="tarjeta">${C.cifra({ etiqueta: 'Vendió en los últimos 30 días', valor: `${unidades}`, nota: unidades === 1 ? 'unidad' : 'unidades' })}</div>
        <div class="tarjeta">${C.cifra({ etiqueta: 'Lo que cobró por él en 30 días', valor: C.soles(cobrado) })}</div>
      </div>` : ''}
      <form class="tarjeta" novalidate>
        <div class="formulario">
          <div class="campo entero"><label for="nombre">Nombre</label><input id="nombre" value="${C.esc(p ? p.nombre : '')}" placeholder="Por ejemplo, Arroz extra 1 kg" autocomplete="off"></div>
          <div class="campo campo--monto"><label for="precio">Precio de venta</label><input id="precio" inputmode="decimal" value="${dinero(p && p.precio)}" placeholder="0.00" autocomplete="off"></div>
          <div class="campo campo--monto"><label for="costo">Cuánto le cuesta <span class="texto-suave">(si quiere)</span></label><input id="costo" inputmode="decimal" value="${dinero(p && p.costo)}" placeholder="0.00" autocomplete="off"></div>
          <div class="campo entero"><span class="campo__ayuda" data-ganancia></span></div>
          <div class="campo"><label for="categoria">Categoría</label><input id="categoria" list="categorias" value="${C.esc(p ? p.categoria : '')}" placeholder="Elija o escriba una" autocomplete="off"><datalist id="categorias">${categorias().map((c) => `<option value="${C.esc(c)}">`).join('')}</datalist></div>
          <div class="campo"><label for="codigo">Código de barras <span class="texto-suave">(si trae)</span></label><input id="codigo" inputmode="numeric" value="${C.esc(p && p.codigo ? p.codigo : '')}" autocomplete="off"></div>
        </div>
        <span class="campo__error" hidden></span>
        <button class="btn btn-1 btn-ancho" type="submit">${p ? 'Guardar cambios' : 'Crear producto'}</button>
      </form>
      ${p ? `<div class="cabeza__acciones">
        <button class="btn btn-3" data-accion="activar">${p.estado === 'activo' ? `${C.icono('ban')}Poner en pausa` : `${C.icono('undo')}Volver a vender`}</button>
        <button class="btn btn-3" data-accion="eliminar">${C.icono('x')}Quitar de la lista</button>
      </div>` : ''}
    </div>`;

    const form = el.querySelector('form');
    const verGanancia = () => {
      const precio = C.aCentimos(form.querySelector('#precio').value);
      const costo = C.aCentimos(form.querySelector('#costo').value);
      const nota = form.querySelector('[data-ganancia]');
      if (precio && costo != null && form.querySelector('#costo').value.trim()) {
        const g = precio - costo;
        nota.innerHTML = g >= 0
          ? `Gana ${C.soles(g)} por unidad (${Math.round((g / precio) * 100)} % del precio).`
          : `<span class="campo__error">Ojo: así lo vende a menos de lo que le cuesta y pierde ${C.soles(-g)} por unidad.</span>`;
      } else {
        nota.textContent = 'Si anota cuánto le cuesta, sabrá cuánto gana con cada venta.';
      }
    };
    form.querySelector('#precio').oninput = verGanancia;
    form.querySelector('#costo').oninput = verGanancia;
    verGanancia();
    if (!p) form.querySelector('#nombre').focus();

    form.onsubmit = (e) => {
      e.preventDefault();
      const err = form.querySelector('.campo__error');
      const mal = (t) => { err.textContent = t; err.hidden = false; };
      const nombre = form.querySelector('#nombre').value.trim();
      const precio = C.aCentimos(form.querySelector('#precio').value);
      const costoTexto = form.querySelector('#costo').value.trim();
      const costo = costoTexto ? C.aCentimos(costoTexto) : null;
      const codigo = form.querySelector('#codigo').value.trim() || null;
      if (!nombre) return mal('Escriba el nombre.');
      if (!precio) return mal('Escriba el precio de venta, por ejemplo 4.50.');
      if (costoTexto && costo === null) return mal('Escriba el costo como un monto, por ejemplo 3.80, o déjelo vacío.');
      const otro = codigoRepetido(codigo, p && p.id);
      if (otro) return mal(`El código ${codigo} ya lo tiene «${otro.nombre}». Revíselo antes de guardar.`); // RF-CAT-05
      const guardado = C.guardar('productos', Object.assign({}, p || { estado: 'activo' }, { nombre, precio, costo, categoria: form.querySelector('#categoria').value.trim() || null, codigo }));
      C.avisar(p ? 'Cambios guardados' : `«${guardado.nombre}» ya está a la venta`);
      C.ir('#productos');
    };

    if (p) {
      el.querySelector('[data-accion="activar"]').onclick = () => {
        const activo = p.estado === 'activo';
        C.guardar('productos', Object.assign({}, p, { estado: activo ? 'inactivo' : 'activo' }));
        C.avisar(activo ? 'En pausa: ya no sale al vender' : 'Otra vez a la venta');
        C.repintar();
      };
      el.querySelector('[data-accion="eliminar"]').onclick = async () => {
        const si = await C.confirmar({ titulo: '¿Quitarlo de su lista?', texto: `«${p.nombre}» ya no se verá en Productos ni al vender. Sus ventas pasadas lo siguen nombrando. Si solo deja de venderlo un tiempo, mejor póngalo en pausa.`, si: 'Quitar', peligro: true });
        if (!si) return;
        C.guardar('productos', Object.assign({}, p, { estado: 'eliminado' }));
        C.avisar('Listo, ya no está en su lista');
        C.ir('#productos');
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
        <div><label class="btn btn-3 btn-chico">${C.icono('upload')}Subir archivo CSV<input type="file" accept=".csv,.txt" hidden data-archivo></label></div>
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
        r.innerHTML = `<div class="aviso aviso--ojo">${C.icono('alert')}<span>Pegue primero las filas de su hoja.</span></div>`;
        return;
      }
      if (leido.errores.length) {
        r.innerHTML = `<div class="aviso aviso--mal">${C.icono('alert')}<span><strong>Revise ${leido.errores.length === 1 ? 'esta fila' : `estas ${leido.errores.length} filas`} y vuelva a probar. Todavía no se guardó nada.</strong><br>${leido.errores.map(C.esc).join('<br>')}</span></div>`;
        pie('Revisar', revisar);
        return;
      }
      const existentes = C.lista('productos');
      const cambian = leido.filas.filter((f) => existentes.some((p) => p.nombre.toLowerCase() === f.nombre.toLowerCase() || (f.codigo && p.codigo === f.codigo))).length;
      r.innerHTML = `<div class="aviso aviso--bien">${C.icono('circle-check')}<span>Todo se ve bien: ${leido.filas.length - cambian} productos nuevos${cambian ? ` y ${cambian} que ya tenía, con sus datos al día` : ''}.</span></div>`;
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

  C.ruta('#productos', {
    titulo: 'Productos',
    dibujar(el, param) {
      if (param === 'nuevo') ficha(el, null);
      else if (param) ficha(el, param);
      else lista(el);
    },
  });
})();
