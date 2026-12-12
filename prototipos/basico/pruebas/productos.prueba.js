// Pruebas de Productos (productos.js). Persona B.

// Casos armados a mano. El reloj de las pruebas: jueves 10-dic-2026, 3 p. m. en Lima, con Chrome en la zona de Tokio.
const ms = (iso) => Date.parse(iso);
const producto = (id, nombre, precio, costo, categoria, extra = {}) => ({ id, nombre, precio, costo, categoria, codigo: null, estado: 'activo', por: 'p1', ...extra });
const linea = (p, cantidad) => ({ producto: p.id, nombre: p.nombre, cantidad, precio: p.precio, costo: p.costo });
function venta(numero, cuando, lineas) {
  const total = lineas.reduce((s, l) => s + l.cantidad * l.precio, 0);
  return { id: `v-${numero}`, numero, fecha: ms(cuando), turno: null, lineas, total, cobros: [{ medio: 'efectivo', monto: total }], recibido: total, vuelto: 0, por: 'p1', estado: 'activo' };
}
const reverso = (id, v, cuando) => ({ id, venta: v.id, fecha: ms(cuando), turno: null, motivo: 'Se equivocó de producto', total: v.total, devoluciones: v.cobros.map((c) => ({ medio: c.medio, monto: c.monto })), por: 'p1', estado: 'activo' });

// Lo que muestra la tabla de la pantalla: cabeza, alineación, filas, a dónde lleva cada una y su pie
function leerTabla() {
  const tabla = document.querySelector('.contenido .tabla');
  if (!tabla) return null;
  const celdas = (tr) => [...tr.cells].map((td) => td.innerText.replace(/\s+/g, ' ').trim());
  const filas = [...tabla.querySelectorAll('tbody tr')];
  return {
    cabeza: [...tabla.querySelectorAll('thead th')].map((th) => th.innerText.replace(/\s+/g, ' ').trim()),
    derecha: [...tabla.querySelectorAll('thead th')].map((th) => th.classList.contains('der')),
    filas: filas.map(celdas),
    ids: filas.map((tr) => (tr.dataset.ruta || '').split('/').pop()),
    clic: filas.every((tr) => tr.classList.contains('clic') && /^#productos\/./.test(tr.dataset.ruta || '')),
    pie: [...tabla.querySelectorAll('tfoot tr')].map(celdas)[0] || [],
  };
}
// Los botones ámbar que se ven en la pantalla (EX-10)
const ambar = () => [...document.querySelectorAll('.contenido .btn-1, .contenido .btn-peligro')].filter((b) => b.checkVisibility()).length;
/* La cifra de arriba de la tabla (lo vendido en los días de D.diasDeLoVendido, de todos los que se ven): dónde va, su
   etiqueta, su valor y su nota, si va en un renglón (las tres partes a la misma altura), si lleva ícono y si su valor
   tiene la letra del valor de una cifra de la franja de la base (.cifras .cifra__valor). null si no está. */
function leerCifra() {
  const celda = document.querySelector('.contenido [data-productos-cifra]');
  if (!celda) return null;
  const parte = (s) => celda.querySelector(s);
  const t = (s) => (parte(s) ? parte(s).innerText.replace(/\s+/g, ' ').trim() : '');
  const medio = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
  const partes = ['.cifra__etiqueta', '.cifra__valor', '.cifra__nota'].map(parte).filter(Boolean);
  const alturas = partes.map((el) => { const r = el.getBoundingClientRect(); return [r.top, r.bottom]; });
  // Una muestra de la franja de la base, en la misma pantalla, para comparar la letra del valor
  const muestra = document.createElement('div');
  muestra.className = 'cifras';
  muestra.innerHTML = '<section class="tarjeta"><div class="cifra"><span class="cifra__valor">1</span></div></section>';
  document.querySelector('.contenido .pagina').appendChild(muestra);
  const letra = (el) => { const c = getComputedStyle(el); return [c.fontSize, c.fontWeight, c.lineHeight].join(' '); };
  const igualQueLaFranja = letra(muestra.querySelector('.cifra__valor')) === letra(parte('.cifra__valor'));
  muestra.remove();
  const tabla = document.querySelector('.contenido .tabla');
  return {
    enLaFranja: !!celda.closest('.cifras') && celda.matches('.tarjeta'),
    arribaDeLaTabla: !!tabla && celda.getBoundingClientRect().bottom <= tabla.getBoundingClientRect().top,
    etiqueta: t('.cifra__etiqueta'), valor: t('.cifra__valor'), nota: t('.cifra__nota'),
    unRenglon: alturas.every(([arriba, abajo]) => partes.every((el) => medio(el) > arriba && medio(el) < abajo)),
    icono: !!celda.querySelector('svg, .icono-mosaico'),
    igualQueLaFranja,
  };
}
// Si el botón ámbar del formulario se ve entero sin bajar: dentro de lo que muestra .contenido y arriba del menú de abajo
const botonALaVista = () => {
  const boton = document.querySelector('.contenido form button[type="submit"]');
  const c = document.querySelector('.contenido').getBoundingClientRect();
  const barra = document.querySelector('nav.barra');
  const fondo = barra && barra.getClientRects().length ? Math.min(c.bottom, barra.getBoundingClientRect().top) : c.bottom;
  const b = boton.getBoundingClientRect();
  return { texto: boton.innerText.trim(), seVe: b.height > 0 && b.top >= c.top - 0.5 && b.bottom <= fondo + 0.5, arriba: Math.round(b.top), fondo: Math.round(fondo) };
};
// La fila marcada como recién guardada (.fila--nueva): cuántas, su producto, si se ve entera y si lleva el fondo de la marca
const leerMarca = () => {
  const filas = [...document.querySelectorAll('.contenido .tabla tbody tr.fila--nueva')];
  const tr = filas[0];
  if (!tr) return { marcadas: 0 };
  const muestra = document.createElement('span');
  muestra.style.background = 'var(--secondary)';
  document.querySelector('.contenido').appendChild(muestra);
  const marca = getComputedStyle(muestra).backgroundColor;
  muestra.remove();
  const b = tr.getBoundingClientRect();
  const c = document.querySelector('.contenido').getBoundingClientRect();
  const barra = document.querySelector('nav.barra');
  const fondo = barra && barra.getClientRects().length ? Math.min(c.bottom, barra.getBoundingClientRect().top) : c.bottom;
  // Y nada la tapa, ni el aviso flotante: lo que hay en el medio de su primera celda es de la fila
  const p = tr.cells[0].getBoundingClientRect();
  const encima = document.elementFromPoint(p.left + p.width / 2, b.top + b.height / 2);
  return { marcadas: filas.length, id: tr.dataset.ruta.split('/').pop(), seVe: b.top >= c.top - 0.5 && b.bottom <= fondo + 0.5 && tr.contains(encima), marcada: getComputedStyle(tr.cells[0]).backgroundColor === marca };
};
// Los de la prueba de las páginas: 60, «Producto 01» a «Producto 60», sin ventas, en «Otros»
const sesenta = () => Array.from({ length: 60 }, (_, i) => producto(`pro-${i + 1}`, `Producto ${String(i + 1).padStart(2, '0')}`, 100 + i, null, 'Otros'));

export default [
  {
    req: 'RF-CAT-02', nombre: 'se crea un producto y queda a la venta',
    async correr(a) {
      await a.abrir('#productos/nuevo');
      await a.llenar('#nombre', 'Mantequilla 200 g');
      await a.llenar('#precio', '6.50');
      await a.llenar('#costo', '5');
      a.incluye(await a.texto(), 'Gana S/ 1.50 por unidad');
      await a.llenar('#categoria', 'Lácteos');
      await a.tocar('Crear producto');
      const p = (await a.datos('productos')).find((x) => x.nombre === 'Mantequilla 200 g');
      a.afirmar(p && p.precio === 650 && p.costo === 500 && p.estado === 'activo', 'Debía guardarse con precio y costo en céntimos.');
      await a.ir('#productos');
      a.incluye(await a.texto(), 'Mantequilla 200 g');
    },
  },
  {
    req: 'RF-CAT-05', nombre: 'un código de barras repetido avisa antes de guardar',
    async correr(a) {
      await a.abrir('#productos/nuevo');
      await a.llenar('#nombre', 'Arroz otra marca');
      await a.llenar('#precio', '4');
      await a.llenar('#codigo', '7750000000011');
      await a.tocar('Crear producto');
      a.incluye(await a.texto(), 'ya lo tiene «Arroz extra 1 kg»');
      a.afirmar(!(await a.datos('productos')).some((x) => x.nombre === 'Arroz otra marca'), 'No debía guardarse.');
    },
  },
  {
    req: 'Propuesta', nombre: 'desactivado deja de salir a la venta; eliminado no se borra',
    async correr(a) {
      await a.abrir('#productos/pro-2');
      await a.tocar('Desactivar');
      a.afirmar((await a.evaluar(() => C.buscar('productos', 'pro-2').estado)) === 'inactivo', 'Debía quedar inactivo.');
      await a.ir('#productos');
      // Sin la tabla, a.texto da null y noIncluye pasaría sin probar nada: primero se comprueba que se ve
      const aLaVenta = await a.texto('.contenido .tabla tbody');
      a.afirmar(aLaVenta && aLaVenta.includes('Arroz extra 1 kg'), 'La tabla de los productos a la venta debía verse.');
      a.noIncluye(aLaVenta, 'Azúcar rubia');
      await a.tocar('Desactivados', '.fichas');
      a.incluye(await a.texto('.contenido .tabla tbody'), 'Azúcar rubia');
      await a.ir('#productos/pro-3');
      await a.tocar('Eliminar');
      await a.tocar('Eliminar', '.modal__pie');
      const p = await a.evaluar(() => C.buscar('productos', 'pro-3'));
      a.afirmar(p && p.estado === 'eliminado', 'La fila debía seguir, con estado eliminado.');
    },
  },
  {
    req: 'RF-CAT-03', nombre: 'una hoja con errores muestra sus filas y no guarda nada',
    async correr(a) {
      await a.abrir('#productos');
      const antes = (await a.datos('productos')).length;
      await a.tocar('Cargar desde Excel');
      await a.llenar('#hoja', 'Nombre\tPrecio\tCategoría\tCosto\tCódigo de barras\nVela\t1\tOtros\t\t\nFósforos\t\tOtros\t\t\nVinagre\tdos\tAbarrotes\t\t');
      await a.tocar('Revisar', '.modal__pie');
      const t = await a.texto('.modal');
      a.incluye(t, 'Fila 3: falta el precio');
      a.incluye(t, 'Fila 4: el precio «dos» no es un monto');
      a.afirmar((await a.datos('productos')).length === antes, 'No debía guardar nada.');
    },
  },
  {
    req: 'RF-CAT-03', nombre: 'la misma hoja subida dos veces no duplica',
    async correr(a) {
      await a.abrir('#productos');
      const hoja = 'Vela\t1\tOtros\nFósforos\t0.50\tOtros';
      for (let i = 0; i < 2; i++) {
        await a.tocar('Cargar desde Excel');
        await a.llenar('#hoja', hoja);
        await a.tocar('Revisar', '.modal__pie');
        await a.tocar('Guardar los productos', '.modal__pie');
      }
      const velas = (await a.datos('productos')).filter((x) => x.nombre === 'Vela');
      a.afirmar(velas.length === 1, `Debía haber una sola vela y hay ${velas.length}.`);
    },
  },
  {
    req: 'Propuesta', nombre: 'ninguna pantalla de productos habla de stock',
    celular: true,
    async correr(a) {
      await a.abrir('#productos');
      a.noIncluye((await a.texto()).toLowerCase(), 'stock');
      await a.ir('#productos/pro-1');
      a.noIncluye((await a.texto()).toLowerCase(), 'stock');
    },
  },
  {
    req: 'Propuesta', nombre: 'la lista es una tabla: el producto con el ícono de su categoría, la categoría, lo vendido en 30 días, lo que gana y el precio; la fila entera se toca (EX-29)',
    async correr(a) {
      await a.abrir('#productos');
      a.afirmar(await a.evaluar(() => C.rutas().some((r) => r.patron === '#productos' && r.lista)), 'La ruta #productos se registra con lista: true.');
      const t = await a.evaluar(leerTabla);
      a.afirmar(t, 'Debía verse una tabla.');
      a.igual(t.cabeza, ['Producto', 'Categoría', 'Vendió en 30 días', 'Gana por unidad', 'Precio'], 'Con sus cinco columnas');
      a.igual(t.derecha, [false, false, true, true, true], 'Los números y los importes, a la derecha');
      const aLaVenta = await a.evaluar(() => C.lista('productos').filter((p) => p.estado === 'activo').sort((x, y) => x.nombre.localeCompare(y.nombre, 'es')).map((p) => p.id));
      a.igual(t.ids, aLaVenta, 'Una fila por producto a la venta, por su nombre');
      a.afirmar(t.clic, 'Cada fila se toca y abre su producto.');
      const arroz = t.filas[t.ids.indexOf('pro-1')];
      a.igual([arroz[0], arroz[1], arroz[3], arroz[4]], ['Arroz extra 1 kg', 'Abarrotes', 'S/ 0.70', 'S/ 4.50'], 'El arroz, con su categoría, lo que gana y su precio');
      const queso = t.filas.find((f) => f[0].startsWith('Queso fresco'));
      a.igual(queso[3], 'Sin costo', 'Sin costo, lo dice con su palabra');
      /* Revisión independiente del 11-dic-2026, parte 2, M4 (la persona: «Que tan necesario es ese total al final, ya
         que en los kpis está, y hay que hacer paginados en las tablas»; «Sí, hazlo»): antes pedía al pie «Total» con
         cuántos productos y lo vendido de todos. Ahora pide la tabla sin pie y lo vendido de todos arriba, en su cifra,
         con la letra de las cifras de la franja, en un renglón y sin ícono. Cuántos productos lo dice la barra. */
      a.igual(t.pie, [], 'Sin fila de total al pie');
      for (const px of [1280, 375]) {
        await a.ancho(px);
        await a.abrir('#productos');
        const c = await a.evaluar(leerCifra);
        a.afirmar(c, `A ${px} px, arriba va la cifra de lo vendido.`);
        a.igual([c.enLaFranja, c.arribaDeLaTabla, c.etiqueta, c.unRenglon, c.icono, c.igualQueLaFranja], [true, true, 'Vendió en 30 días', true, false, true],
          `A ${px} px, la cifra: en su franja y arriba de la tabla, su etiqueta, en un renglón, sin ícono y con la letra de las demás cifras`);
        a.igual(c.nota, 'unidades', `A ${px} px, la nota dice qué cuenta`);
      }
      await a.ancho(1280);
      await a.abrir('#productos');
      const iconos = await a.evaluar(() => [...document.querySelectorAll('.contenido .tabla tbody tr')].map((tr) => {
        const p = C.buscar('productos', tr.dataset.ruta.split('/').pop());
        const mosaico = tr.cells[0].querySelector('.icono-mosaico');
        // El navegador vuelve a escribir el SVG a su modo: se compara con el ícono dibujado de la misma forma
        const esperado = document.createElement('span');
        esperado.innerHTML = C.icono(C.iconoDeCategoria(p.categoria));
        return Boolean(mosaico) && mosaico.innerHTML === esperado.innerHTML;
      }));
      a.afirmar(iconos.length && iconos.every(Boolean), 'Cada producto lleva en mosaico el ícono de su categoría.');
      // Tocar la categoría, no el nombre, también abre el producto
      await a.tocar('.contenido .tabla tbody tr[data-ruta="#productos/pro-1"] td:nth-child(2)');
      await a.esperar(() => location.hash === '#productos/pro-1' && document.querySelector('.contenido h1').textContent.includes('Arroz extra 1 kg'));
      // En el celular, la misma tabla: la primera columna y el precio fijos, lo demás corre hacia el lado
      await a.ancho(375);
      await a.abrir('#productos');
      const c = await a.evaluar(() => {
        const tabla = document.querySelector('.contenido .tabla');
        const contenido = document.querySelector('.contenido');
        return {
          cabeza: [...tabla.querySelectorAll('thead th')].map((th) => th.innerText.replace(/\s+/g, ' ').trim()),
          corre: getComputedStyle(tabla.closest('.tabla-scroll')).overflowX,
          fija: getComputedStyle(tabla.querySelector('tbody td')).position,
          fijoPrecio: getComputedStyle(tabla.querySelector('tbody tr').lastElementChild).position,
          desborda: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 || contenido.scrollWidth > contenido.clientWidth + 1,
        };
      });
      await a.ancho(1280);
      a.igual(c.cabeza, t.cabeza, 'En el celular es la misma tabla');
      a.igual(c.corre, 'auto', 'Que corre hacia el lado');
      a.igual(c.fija, 'sticky', 'Con el producto fijo');
      a.igual(c.fijoPrecio, 'sticky', 'Y el precio también');
      a.igual(c.desborda, false, 'La página no se sale de la pantalla');
    },
  },
  {
    req: 'Propuesta', nombre: '«Vendió en 30 días» cuenta hoy y los 29 días de antes, sin las ventas anuladas',
    async correr(a) {
      const arroz = producto('pro-1', 'Arroz extra 1 kg', 450, 380, 'Abarrotes');
      const gaseosa = producto('pro-2', 'Gaseosa 500 ml', 250, 180, 'Bebidas');
      const hoy = venta(1, '2026-12-10T09:00:00-05:00', [linea(arroz, 2)]);
      // El primer día de los treinta, a las 12:30 a. m. de Lima (en Tokio ya es la tarde): cuenta
      const primerDia = venta(2, '2026-11-11T00:30:00-05:00', [linea(arroz, 3), linea(gaseosa, 1)]);
      // La noche anterior: queda fuera
      const antes = venta(3, '2026-11-10T23:30:00-05:00', [linea(arroz, 5)]);
      // Anulada hoy: no cuenta
      const anulada = venta(4, '2026-12-10T10:00:00-05:00', [linea(arroz, 4), linea(gaseosa, 2)]);
      const datos = { productos: [arroz, gaseosa], ventas: [hoy, primerDia, antes, anulada], reversos: [reverso('rev-1', anulada, '2026-12-10T11:00:00-05:00')] };
      await a.abrir('#productos', { datos });
      const t = await a.evaluar(leerTabla);
      a.afirmar(t, 'Debía verse la tabla.');
      a.igual(t.filas.map((f) => [f[0], f[2]]), [['Arroz extra 1 kg', '5'], ['Gaseosa 500 ml', '1']], 'Lo vendido en 30 días, sin lo de antes ni lo anulado');
      // Revisión independiente del 11-dic-2026, parte 2, M4: antes pedía el 6 al pie; ahora, arriba, en su cifra
      a.igual([t.pie, (await a.evaluar(leerCifra)).valor], [[], '6'], 'Sin pie: arriba, lo vendido en 30 días de todos');
      // La cifra cuenta lo que se ve: con lo buscado, solo lo de la gaseosa
      await a.llenar('[data-buscar]', 'gaseosa');
      const g = await a.evaluar(leerCifra);
      a.igual([g.valor, g.nota], ['1', 'unidad'], 'Con «gaseosa», solo la suya, y dice «unidad»');
      await a.llenar('[data-buscar]', '');
      await a.ir('#productos/pro-1');
      const cifras = await a.evaluar(() => [...document.querySelectorAll('.contenido .cifra')].map((x) => [x.querySelector('.cifra__etiqueta').innerText.trim(), x.querySelector('.cifra__valor').innerText.trim()]));
      a.igual(cifras, [['Vendió en 30 días', '5'], ['Cobró por él en 30 días', 'S/ 22.50']], 'La ficha dice lo mismo, y lo cobrado por él');
      /* Pedido de la persona del 11-dic-2026: «Y si son necesarios los iconos en los kpis?», y después «Sí, quítalos».
         Ninguna cifra de la ficha lleva ícono (antes, cada una con el suyo en mosaico); el ícono de la categoría, junto
         al nombre del producto, se queda. */
      a.igual(await a.evaluar(() => [...document.querySelectorAll('.contenido .cifras > .tarjeta')].map((t) => t.querySelectorAll('svg, .icono-mosaico').length)), [0, 0], 'Ninguna cifra de la ficha lleva ícono');
      a.afirmar(await a.evaluar(() => !!document.querySelector('.contenido .cabeza .icono-mosaico svg')), 'El ícono de la categoría sigue junto al nombre.');
    },
  },
  {
    req: 'RF-CAT-04', nombre: 'se encuentra por nombre sin tildes, por código o por categoría, con el buscador y las fichas del Punto de venta',
    async correr(a) {
      await a.abrir('#productos');
      await a.llenar('.contenido .buscador input', 'azucar');
      let t = await a.evaluar(leerTabla);
      a.igual(t && t.filas.map((f) => f[0]), ['Azúcar rubia 1 kg'], 'Sin tilde también lo encuentra');
      await a.llenar('.contenido .buscador input', '7750000000011');
      t = await a.evaluar(leerTabla);
      a.igual(t && t.filas.map((f) => f[0]), ['Arroz extra 1 kg'], 'Por su código de barras');
      await a.llenar('.contenido .buscador input', '');
      await a.tocar('Bebidas', '.fichas');
      t = await a.evaluar(leerTabla);
      const bebidas = await a.evaluar(() => C.lista('productos').filter((p) => p.estado === 'activo' && p.categoria === 'Bebidas').length);
      a.afirmar(t && bebidas > 0 && t.filas.length === bebidas && t.filas.every((f) => f[1] === 'Bebidas'), `Debían verse solo las ${bebidas} bebidas a la venta.`);
      a.igual(await a.evaluar(() => [...document.querySelectorAll('.contenido .fichas [aria-pressed="true"]')].map((f) => f.innerText.trim())), ['Bebidas'], 'La ficha elegida lo dice');
      // Las mismas piezas que el Punto de venta: las fichas no elegidas, neutras como en el ERP, en el blanco de la
      // tarjeta y con la letra en tinta. Hasta el 11-dic-2026 iban en el tinte azul del botón secundario; ese día la
      // persona aprobó un tinte por categoría en los cuadros del Punto de venta («Los dos») y las fichas pasaron a neutras.
      const neutras = await a.evaluar(() => {
        const muestra = document.createElement('span');
        muestra.style.background = 'var(--card)';
        muestra.style.color = 'var(--foreground)';
        document.querySelector('.contenido').appendChild(muestra);
        const { backgroundColor: blanco, color: tinta } = getComputedStyle(muestra);
        muestra.remove();
        const sueltas = [...document.querySelectorAll('.contenido .fichas .ficha[aria-pressed="false"]')];
        return sueltas.length > 0 && sueltas.every((f) => getComputedStyle(f).backgroundColor === blanco && getComputedStyle(f).color === tinta);
      });
      a.afirmar(neutras, 'Las fichas no elegidas van neutras, en el blanco de la tarjeta y con la letra en tinta, como en el Punto de venta.');
    },
  },
  {
    req: 'Propuesta', nombre: 'la lista, crear y cambiar un producto tienen un solo botón ámbar, y la ganancia dice su porcentaje (EX-10)',
    async correr(a) {
      await a.abrir('#productos');
      a.igual(await a.evaluar(ambar), 1, 'La lista: solo «Nuevo producto» en ámbar');
      await a.ir('#productos/nuevo');
      a.igual(await a.evaluar(ambar), 1, 'Crear: solo «Crear producto» en ámbar');
      await a.llenar('#precio', '6.50');
      await a.llenar('#costo', '5');
      const pct = await a.evaluar(() => C.porcentaje(150 / 650));
      a.incluye(await a.texto('.contenido form'), `Gana S/ 1.50 por unidad, el ${pct} del precio`);
      await a.ir('#productos/pro-1');
      a.igual(await a.evaluar(ambar), 1, 'Cambiar: solo «Guardar cambios» en ámbar');
      await a.tocar('Eliminar');
      a.igual(await a.evaluar(() => [document.querySelectorAll('.modal .btn-1').length, document.querySelectorAll('.modal .btn-peligro').length]), [1, 0], 'Eliminar pregunta con un solo botón ámbar, sin rojo');
      await a.tocar('Volver', '.modal__pie');
      a.afirmar((await a.evaluar(() => C.buscar('productos', 'pro-1').estado)) === 'activo', 'Volver no elimina.');
    },
  },
  {
    req: 'Propuesta', nombre: 'sin productos, la pantalla dice para qué sirve y ofrece crear el primero (EX-14)',
    async correr(a) {
      await a.abrir('#productos', { datos: { productos: [] } });
      const t = await a.texto('.contenido .vacio');
      a.afirmar(t && t.includes('Todavía no tiene productos'), 'Debía decir que todavía no tiene productos.');
      await a.tocar('Crear su primer producto', '.contenido .vacio');
      await a.esperar(() => location.hash === '#productos/nuevo');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026 («hay que hacer paginados en las tablas»; «Sí, hazlo»). Antes esta prueba
       pedía, con 60 productos, 50 filas, «Se ven 50 de 60 productos» y que el botón de la tanda siguiente trajera los
       60. Ahora pide la barra de páginas de la base: 50 por página, «1 a 50 de 60 productos», «Siguiente» con los 10
       que siguen y «Anterior», de 48; que la página siga al abrir un producto y volver; que vuelva a la 1 al buscar o
       al elegir una ficha; y que, si la página queda vacía (se desactivó el único producto de la última), pase a la
       última con filas. (Revisión independiente del 11-dic-2026, parte 2, M4: hasta ese día pedía además el pie con
       «60 productos» en las dos páginas, que quedaba por decidir. La persona lo decidió: sin pie, y lo vendido de todos
       arriba, en su cifra. Ahora pide que no haya pie y que la cifra diga lo mismo en las dos páginas.) */
    req: 'Propuesta', nombre: 'la tabla va por páginas con la barra de la base: «1 a 50 de 60 productos», «Siguiente» y «Anterior»; la página sigue al abrir un producto y volver, vuelve a la 1 al buscar o elegir una ficha, y si queda vacía pasa a la última con filas (EX-29)',
    async correr(a) {
      const muchos = sesenta();
      await a.abrir('#productos', { datos: { productos: muchos } });
      const barra = () => a.evaluar(() => {
        const b = document.querySelector('.contenido .paginas');
        return b && {
          dice: b.querySelector('.paginas__cuantas').innerText.trim(),
          botones: [...b.querySelectorAll('button')].map((x) => [x.innerText.trim(), x.disabled, x.getBoundingClientRect().height >= 48]),
          enLaCaja: !!b.closest('.tabla-caja'),
        };
      });
      let t = await a.evaluar(leerTabla);
      a.igual(t && t.filas.length, 50, 'Primero, 50');
      a.igual(t.ids.slice(0, 2), ['pro-1', 'pro-2'], 'Por su nombre, desde el primero');
      a.igual(t.pie, [], 'Sin pie');
      const cifra = (await a.evaluar(leerCifra)).valor;
      a.igual(cifra, '0', 'Arriba, lo vendido de los 60: ninguno se vendió, y eso es un dato');
      a.igual(await barra(), { dice: '1 a 50 de 60 productos', botones: [['Anterior', true, true], ['Siguiente', false, true]], enLaCaja: true });
      a.afirmar(await a.p.locator('[data-cuantos], [data-mas], [data-accion="ver-mas"]').count() === 0, 'Ya no hay tandas: ni «Se ven», ni el botón de la siguiente.');
      await a.tocar('Siguiente', '.contenido .paginas');
      t = await a.evaluar(leerTabla);
      a.igual(t.ids, muchos.slice(50).map((p) => p.id), '«Siguiente» trae los 10 que siguen');
      a.igual((await barra()).dice, '51 a 60 de 60 productos');
      a.igual([t.pie, (await a.evaluar(leerCifra)).valor], [[], cifra], 'Sin pie, y la cifra de arriba sigue contando todos');
      a.igual(await a.evaluar(() => document.querySelector('[data-anuncio]').textContent), '51 a 60 de 60 productos', 'El lector de pantalla oye la página');
      // Abrir uno de la página 2 y volver: sigue en la página 2
      await a.tocar('.contenido .tabla tbody tr[data-ruta="#productos/pro-55"] td:nth-child(2)');
      await a.esperar(() => location.hash === '#productos/pro-55');
      await a.ir('#productos');
      a.igual((await barra()).dice, '51 a 60 de 60 productos', 'Al volver, sigue en la página 2');
      // Buscar vuelve a la página 1
      await a.llenar('[data-buscar]', 'producto');
      a.igual((await barra()).dice, '1 a 50 de 60 productos', 'Al buscar, vuelve a la página 1');
      await a.tocar('Siguiente', '.contenido .paginas');
      // Elegir una ficha, también
      await a.tocar('Otros', '.fichas');
      a.igual((await barra()).dice, '1 a 50 de 60 productos', 'Al elegir una ficha, vuelve a la página 1');
      a.igual((await a.evaluar(() => location.hash)), '#productos');
      // Con 51, la página 2 tiene uno solo: desactivado, la página 2 queda vacía y se ve la última con filas, sin barra
      await a.abrir('#productos', { datos: { productos: muchos.slice(0, 51) } });
      await a.tocar('Siguiente', '.contenido .paginas');
      a.igual((await a.evaluar(leerTabla)).ids, ['pro-51'], 'La página 2 tiene uno solo');
      await a.tocar('.contenido .tabla tbody tr[data-ruta="#productos/pro-51"] td:nth-child(2)');
      await a.tocar('Desactivar');
      await a.ir('#productos');
      t = await a.evaluar(leerTabla);
      a.igual([t.filas.length, t.ids[0]], [50, 'pro-1'], 'Sin el desactivado, la página 2 queda vacía: se ve la 1, la última con filas');
      a.igual(await barra(), null, 'Y como los 50 caben en una, no hay barra');
    },
  },

  /* ---------- Las de la revisión independiente del 11-dic-2026 ---------- */

  {
    /* Parte 2, M3: al crear un producto, la lista volvía con la ficha, la búsqueda y la página de antes, y el producto
       nuevo no se veía. Ahora la lista vuelve a la página donde está, sin la ficha ni la búsqueda que lo esconderían, y
       lo marca un momento. Lo mismo al guardar cambios: se ve dónde quedó. */
    req: 'Propuesta', nombre: 'lo recién creado se ve: la lista vuelve sin la ficha ni la búsqueda que lo esconderían, en la página donde está, y lo marca un momento',
    async correr(a) {
      const barra = () => a.evaluar(() => document.querySelector('.contenido .paginas .paginas__cuantas')?.innerText.trim() ?? null);
      const fichaElegida = () => a.evaluar(() => [...document.querySelectorAll('.contenido .fichas [aria-pressed="true"]')].map((f) => f.innerText.trim()));
      for (const px of [1280, 375]) {
        await a.ancho(px);
        const donde = px < 768 ? 'En el celular' : 'En la computadora';
        await a.abrir('#productos', { datos: { productos: sesenta() } });
        await a.tocar('Siguiente', '.contenido .paginas');
        a.igual(await barra(), '51 a 60 de 60 productos', `${donde}, antes: en la página 2`);
        // «Aceite vegetal 1 L» va primero por su nombre: la lista vuelve a la página 1
        await a.tocar('Nuevo producto');
        await a.llenar('#nombre', 'Aceite vegetal 1 L');
        await a.llenar('#precio', '9');
        await a.tocar('Crear producto');
        a.igual(await a.evaluar(() => location.hash), '#productos', `${donde}, vuelve a Productos`);
        const aceite = await a.evaluar(() => C.lista('productos').find((p) => p.nombre === 'Aceite vegetal 1 L').id);
        a.igual(await barra(), '1 a 50 de 61 productos', `${donde}, en la página 1, donde está`);
        a.igual(await a.evaluar(leerMarca), { marcadas: 1, id: aceite, seVe: true, marcada: true }, `${donde}, el producto nuevo se ve, y marcado`);
        await a.esperar(() => {
          const tr = document.querySelector('.contenido .tabla tbody tr.fila--nueva');
          const muestra = document.createElement('span');
          muestra.style.background = 'var(--secondary)';
          document.body.appendChild(muestra);
          const marca = getComputedStyle(muestra).backgroundColor;
          muestra.remove();
          return !tr || getComputedStyle(tr.cells[0]).backgroundColor !== marca;
        });
      }
      await a.ancho(1280);
      // Con la ficha «Otros» y una búsqueda: el nuevo, de otra categoría y otro nombre, haría falta quitarlas
      await a.tocar('Otros', '.fichas');
      await a.llenar('[data-buscar]', 'producto');
      await a.tocar('Nuevo producto');
      await a.llenar('#nombre', 'Zanahoria');
      await a.llenar('#precio', '2');
      await a.llenar('#categoria', 'Verduras');
      await a.tocar('Crear producto');
      const zanahoria = await a.evaluar(() => C.lista('productos').find((p) => p.nombre === 'Zanahoria').id);
      a.igual([await fichaElegida(), await a.evaluar(() => document.querySelector('[data-buscar]').value)], [['Todas'], ''], 'Sin la ficha ni la búsqueda que lo esconderían');
      a.igual(await barra(), '51 a 62 de 62 productos', 'Por su nombre va último: en la página 2, y esa se ve');
      const m = await a.evaluar(leerMarca);
      a.igual([m.id, m.seVe, m.marcada], [zanahoria, true, true], 'Y se ve, marcado');
      // Guardar cambios de uno de la página 2, abierto desde la lista: sigue en la página 2, con ese marcado
      await a.tocar('.contenido .tabla tbody tr[data-ruta="#productos/pro-55"] td:nth-child(2)');
      await a.llenar('#precio', '3');
      await a.tocar('Guardar cambios');
      a.igual(await barra(), '51 a 62 de 62 productos', 'Al guardar cambios, sigue en la página donde está');
      a.igual((await a.evaluar(leerMarca)).id, 'pro-55', 'Con el que cambió, marcado');
    },
  },
  {
    /* Parte 2, M3: dos toques seguidos en «Crear producto» creaban el producto dos veces. Y el segundo de un doble
       toque no debe abrir lo que queda debajo en la lista. */
    req: 'Propuesta', nombre: 'dos toques en «Crear producto» crean uno solo, y el segundo no abre lo que queda debajo',
    async correr(a) {
      await a.abrir('#productos/nuevo');
      const cuantos = (nombre) => a.evaluar((n) => C.lista('productos').filter((p) => p.nombre === n).length, nombre);
      await a.llenar('#nombre', 'Mantequilla 200 g');
      await a.llenar('#precio', '6.50');
      // Dos clics en el mismo instante, antes de que cambie la pantalla
      await a.evaluar(() => {
        const b = document.querySelector('.contenido form button[type="submit"]');
        b.click();
        b.click();
      });
      await a.esperar(() => location.hash === '#productos');
      a.igual(await cuantos('Mantequilla 200 g'), 1, 'Un solo producto');
      // Un doble clic de verdad, con el ratón
      await a.ir('#productos/nuevo');
      await a.llenar('#nombre', 'Margarina 200 g');
      await a.llenar('#precio', '5');
      await a.dobleToque('.contenido form button[type="submit"]');
      a.igual(await cuantos('Margarina 200 g'), 1, 'Otro, uno solo');
      a.igual(await a.evaluar(() => location.hash), '#productos', 'El segundo clic no abre el producto que queda debajo');
    },
  },
  {
    /* Revisión en el visor del 11-dic-2026, parte 4, M9: «Crear producto» quedaba a 982 px en el celular, y «Guardar
       cambios», a 960 en la computadora y a 1323 en el celular. Ahora van en un pie fijo, como el cobro: se ven sin
       bajar, también con el error a la vista. */
    req: 'Propuesta', nombre: 'al crear o cambiar un producto, el botón ámbar se ve sin bajar, también con el error',
    async correr(a) {
      for (const px of [1280, 375]) {
        await a.ancho(px);
        for (const [ruta, texto] of [['#productos/nuevo', 'Crear producto'], ['#productos/pro-3', 'Guardar cambios']]) {
          await a.abrir(ruta);
          const b = await a.evaluar(botonALaVista);
          a.igual([b.texto, b.seVe], [texto, true], `A ${px} px, en ${ruta}, «${texto}» se ve al abrir: empieza en ${b.arriba}, la pantalla termina en ${b.fondo}`);
        }
        // Sin el precio: el error y el botón, a la vista a la vez
        await a.llenar('#precio', '');
        await a.tocar('Guardar cambios');
        const error = await a.evaluar(() => {
          const e = document.querySelector('.contenido form .campo__error[role="alert"]');
          const c = document.querySelector('.contenido').getBoundingClientRect();
          const r = e.getBoundingClientRect();
          return [e.innerText.trim(), !e.hidden && r.top >= c.top - 0.5 && r.bottom <= c.bottom + 0.5];
        });
        a.igual([error, (await a.evaluar(botonALaVista)).seVe], [['Escriba el precio de venta, por ejemplo 4.50.', true], true], `A ${px} px, el error y «Guardar cambios» se ven a la vez`);
      }
      await a.ancho(1280);
    },
  },
];
