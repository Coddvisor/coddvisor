// Pruebas de Reportes (reportes.js): #reportes, con sus pestañas #reportes/ventas, #reportes/compras y
// #reportes/mas-vendido. Los casos y sus números son los de PRUEBAS-A.md, «pruebas/reportes.prueba.js»; las dos
// últimas, de «Exportar todo» (RF-REP-03), las pide el encargo de los módulos de A.
// Reportes no escribe nada: cada prueba arma sus propias colecciones, para que las cifras exactas no dependan de
// los 60 días de ejemplo. Las piezas se buscan por sus atributos data-rep-*, que pone reportes.js; el detalle de cada
// pestaña es una tabla de C.tabla (EX-29), y cada fila se lee por sus celdas.

// Hoy es el jueves 10-dic-2026 a las 10:00 del Perú. El jueves pasado es el 3-dic; la semana empieza el lunes 7-dic.
const HOY = '2026-12-10T10:00:00-05:00';
const en = (dia, hora = '09:00') => Date.parse(`${dia}T${hora}:00-05:00`);
const SIN_CAJA = { 'llevar-caja': false };
const PESTANAS = ['ventas', 'compras', 'mas-vendido'];
const PERIODOS = ['hoy', 'semana', 'mes'];
const COLECCIONES = ['productos', 'ventas', 'reversos', 'turnos', 'movimientos', 'gastos', 'reglas', 'medios'];

const MEDIOS = [
  { id: 'efectivo', nombre: 'Efectivo', caeEn: 'caja', orden: 1, por: 'p1', estado: 'activo' },
  { id: 'yape', nombre: 'Yape', caeEn: 'cuenta', orden: 2, por: 'p1', estado: 'activo' },
  { id: 'plin', nombre: 'Plin', caeEn: 'cuenta', orden: 3, por: 'p1', estado: 'activo' },
  { id: 'transferencia', nombre: 'Transferencia', caeEn: 'cuenta', orden: 4, por: 'p1', estado: 'activo' },
];

// Los productos de PRUEBAS-A.md
const PRODUCTOS = [
  ['p-0001', 'Arroz 1 kg', 480, 390, 'Abarrotes', '2000000000011'],
  ['p-0002', 'Azúcar rubia 1 kg', 380, 310, 'Abarrotes', null],
  ['p-0003', 'Aceite vegetal 1 L', 1050, 870, 'Abarrotes', '2000000000028'],
  ['p-0004', 'Huevo', 60, 45, 'Abarrotes', null],
  ['p-0005', 'Leche evaporada 400 g', 420, 350, 'Lácteos', '2000000000035'],
  ['p-0006', 'Leche fresca 1 L', 550, null, 'Lácteos', null],
  ['p-0007', 'Gaseosa 500 ml', 250, 170, 'Bebidas', '2000000000042'],
  ['p-0008', 'Agua sin gas 625 ml', 150, 90, 'Bebidas', null],
  ['p-0009', 'Pan francés', 30, 18, 'Panadería', null],
  ['p-0010', 'Balón de gas 10 kg', 6000, 5200, 'Gas', '2000000000059'],
].map(([id, nombre, precio, costo, categoria, codigo]) => ({ id, nombre, precio, costo, categoria, codigo, estado: 'activo' }));
const ID = Object.fromEntries(PRODUCTOS.map((x) => [x.nombre, x.id]));

// Un libro vacío donde cada prueba anota solo lo que dice su caso
function libro() {
  const d = Object.fromEntries(COLECCIONES.map((c) => [c, []]));
  d.productos = PRODUCTOS.map((x) => ({ ...x }));
  d.medios = MEDIOS.map((x) => ({ ...x }));
  const id = (prefijo, n, cifras) => `${prefijo}-${String(n).padStart(cifras, '0')}`;
  const L = {
    d,
    producto: (nombre) => d.productos.find((x) => x.id === ID[nombre]),
    // lineas: [[producto, cantidad, { precio, costo, nombre }?], ...]; cobros: un medio, o [[medio, monto], ...]
    vender(fecha, lineas, cobros = 'efectivo', turno = null) {
      const ls = lineas.map(([nombre, cantidad, o = {}]) => {
        const p = L.producto(nombre);
        return { producto: p.id, nombre: o.nombre ?? p.nombre, cantidad, precio: o.precio ?? p.precio, costo: 'costo' in o ? o.costo : p.costo };
      });
      const total = ls.reduce((a, l) => a + l.cantidad * l.precio, 0);
      const cs = typeof cobros === 'string' ? [{ medio: cobros, monto: total }] : cobros.map(([medio, monto]) => ({ medio, monto }));
      const n = d.ventas.length + 1;
      const v = { id: id('v', n, 6), numero: n, fecha, turno, lineas: ls, total, cobros: cs, recibido: null, vuelto: null, por: 'p1', estado: 'activo' };
      d.ventas.push(v);
      return v;
    },
    // Una venta de un solo importe, para las cifras exactas
    cobrar(fecha, monto, cobros = 'efectivo', turno = null) {
      return L.vender(fecha, [['Balón de gas 10 kg', 1, { precio: monto }]], cobros, turno);
    },
    anular(v, fecha, motivo = 'Se marcó otro producto', turno = null) {
      const r = { id: id('r', d.reversos.length + 1, 6), venta: v.id, fecha, turno, motivo, total: v.total, devoluciones: v.cobros.map((c) => ({ ...c })), por: 'p1', estado: 'activo' };
      d.reversos.push(r);
      return r;
    },
    gastar(fecha, categoria, monto, o = {}) {
      const g = {
        id: id('g', d.gastos.length + 1, 6), fecha, tipo: o.tipo || (categoria === 'Mercadería' ? 'compra' : 'gasto'), categoria,
        proveedor: o.proveedor ?? null, detalle: o.detalle || '', monto, medio: o.medio || 'efectivo', turno: o.turno || null,
        situacion: o.situacion || 'registrado', por: 'p1', estado: o.estado || 'activo',
      };
      d.gastos.push(g);
      return g;
    },
    abrirCaja(abierto, fondo = 10000) {
      const t = { id: id('t', d.turnos.length + 1, 4), abierto, fondo, por: 'p1', cerrado: null, cerradoPor: null, contado: null, situacion: 'abierta', estado: 'activo' };
      d.turnos.push(t);
      return t;
    },
    cerrarCaja(t, cerrado, contado = {}) {
      return Object.assign(t, { cerrado, cerradoPor: 'p1', contado, situacion: 'cerrada' });
    },
  };
  return L;
}

// ---------- Lo que se mira en la pantalla
// La pestaña dibujada: sus cifras, Lo más vendido o, en Ventas sin ventas en el período, su mensaje de vacío (EX-14)
const DIBUJADA = '[data-reportes] [data-rep-cifra], [data-reportes] [data-rep-productos], [data-reportes] [data-rep-vacio]';
const listo = (d = DIBUJADA) => document.body.dataset.listo === 'si' && !!document.querySelector(d);
async function abrir(p, ruta, o = {}) {
  await p.abrir(ruta, { hoy: HOY, ...o });
  await p.esperar(listo, DIBUJADA);
}
async function ir(p, ruta) {
  await p.evaluar((r) => C.ir(r), ruta);
  await p.esperar((r, d) => location.hash === r && document.body.dataset.listo === 'si' && !!document.querySelector(d), ruta, DIBUJADA);
}
async function texto(p, selector) {
  return (await p.texto(selector)) ?? '';
}
// Elige una píldora: Hoy, Semana o Mes (grupo «periodo») o el orden de Lo más vendido (grupo «orden»)
async function elegir(p, grupo, valor) {
  await p.evaluar((g, v) => {
    const r = document.querySelector(`[data-rep-${g}] input[type="radio"][value="${v}"]`);
    if (!r) throw new Error(`No hay píldora ${g} = ${v}`);
    r.click();
  }, grupo, valor);
  await p.esperar((g, v) => document.querySelector(`[data-rep-${g}] input[type="radio"][value="${v}"]`).checked, grupo, valor);
}
/* El período de Reportes: las píldoras y, con «Fechas», su campo y sus dos calendarios (C.elegirPeriodo, de la base).
   Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios
   a la vez. Antes, elegirFechas escribía Desde y Hasta en dos campos de fecha ([data-periodo-fecha]), con los eventos
   input y change, y escribía primero el que dejaba el rango válido, porque Hasta no podía quedar antes que Desde. Esos
   dos campos ya no existen: ahora elige como la persona, con la ayuda común (p.elegirFechas): la píldora, el campo, el
   día en el calendario Desde, el día en el calendario Hasta y «Listo». El orden ya no hace falta: los calendarios nunca
   dejan un rango al revés (un Desde después de Hasta lleva Hasta a ese día). Sigue esperando lo mismo que antes: que el
   período diga esos días y que la pestaña quede dibujada. */
const PERIODO = '[data-rep-periodo]';
async function elegirFechas(p, desde, hasta) {
  await p.elegirFechas(PERIODO, desde, hasta);
  await p.esperar(listo, DIBUJADA);
}
/* La píldora elegida, lo que dicen Desde y Hasta (null sin Fechas) y lo que se lee en el campo. Antes leía Desde y Hasta
   de los dos campos de fecha; desde el pedido del 11-dic-2026 (un solo campo que abre los dos calendarios) los lee de
   .periodo (data-desde y data-hasta, p.leerFechas), y además mira el texto del campo, «01/12/2026 - 05/12/2026», que es
   lo que ve la persona. */
async function fechasElegidas(p) {
  const f = await p.leerFechas(PERIODO);
  return { pildora: f.elegido, desde: f.desde, hasta: f.hasta, texto: f.texto };
}
/* Lo que dice la cifra de arriba en este instante, sin esperar nada: su etiqueta, su valor y la comparación que se ve.
   Sirve para medir que un día tocado en los calendarios cambia la pantalla al momento (EX-20). */
const cifraAhora = (p) => p.evaluar(() => {
  const norma = (t) => window.__pruebas.norma(t ?? '').replace(/\s+/g, ' ').trim();
  const c = document.querySelector('[data-rep-cifra]');
  const comp = c && c.querySelector('.comparacion > span:not(.oculto)');
  return {
    etiqueta: c ? norma(c.querySelector('.cifra__etiqueta')?.textContent) : null,
    valor: c ? norma(c.querySelector('.cifra__valor')?.innerText) : null,
    comparacion: comp ? norma(comp.textContent) : null,
  };
});
// La etiqueta de una cifra, como se lee
const etiquetaDe = (p, selector = '[data-rep-cifra]') => p.evaluar((s) => document.querySelector(`${s} .cifra__etiqueta`)?.textContent.replace(/\s+/g, ' ').trim() ?? null, selector);
// Las filas de la tabla que está dentro de «selector», como se leen
const filasDe = (p, selector) => p.evaluar((s) => [...document.querySelectorAll(`${s} tbody tr`)].map((tr) => [...tr.cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim())), selector);
const cifra = (p) => texto(p, '[data-rep-cifra]');
// Las celdas de la fila de la tabla donde está «selector», como se leen: ['Efectivo', '2', '—', 'S/ 60.00']
async function celdas(p, selector) {
  return p.evaluar((s) => {
    const tr = document.querySelector(s)?.closest('tr');
    return tr ? [...tr.cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim()) : null;
  }, selector);
}
// La fila de un medio en «Cómo le pagaron», la pieza de la base (C.tablaPorMedio), que marca cada medio con data-medio
const MEDIO = (id) => `[data-rep-medios] [data-medio="${id}"]`;
// Los encabezados que dibuja la base para «Cómo le pagaron», los mismos del Historial y de la Caja
const columnasDeLaBase = (p) => p.evaluar(() => {
  const x = document.createElement('div');
  x.innerHTML = C.tablaPorMedio([{ medio: 'efectivo', ventas: 1, monto: 100 }], { pie: { ventas: 1, monto: 100 } });
  return [...x.querySelectorAll('thead th')].map((t) => t.textContent.trim());
});
// El total de una tabla con páginas, que va arriba de ella en una cifra de un renglón ([data-rep-total]) y no al pie
// (revisión independiente del 11-dic-2026, M4 y M5): su etiqueta, su valor, cuántos renglones ocupa y si va antes de la tabla
async function totalArriba(p, selector) {
  return p.evaluar((s) => {
    const lugar = document.querySelector(s);
    const seccion = lugar && (lugar.closest('.seccion') || lugar);
    const t = seccion && seccion.querySelector('[data-rep-total]');
    if (!t) return null;
    const tabla = seccion.querySelector('table');
    const norma = (x) => x.replace(/\s+/g, ' ').trim();
    // Los renglones: las letras que se tocan de arriba abajo van en el mismo, aunque sean de otro tamaño
    const letras = [];
    const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const rango = document.createRange();
      rango.selectNodeContents(n);
      letras.push(...[...rango.getClientRects()].filter((x) => x.width > 0));
    }
    letras.sort((a, b) => a.top - b.top);
    let renglones = 0;
    let fondo = -Infinity;
    for (const x of letras) {
      if (x.top >= fondo - 1) { renglones++; fondo = x.bottom; } else fondo = Math.max(fondo, x.bottom);
    }
    return {
      etiqueta: norma(t.querySelector('.cifra__etiqueta').textContent),
      valor: norma(t.querySelector('.cifra__valor').innerText),
      renglones,
      antes: !!tabla && !!(t.compareDocumentPosition(tabla) & Node.DOCUMENT_POSITION_FOLLOWING),
      icono: !!t.querySelector('svg, .icono-mosaico'),
    };
  }, selector);
}
// El pie de la tabla que está dentro de «selector»
async function pie(p, selector) {
  return p.evaluar((s) => {
    const tr = document.querySelector(`${s} tfoot tr`);
    return tr ? [...tr.cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim()) : null;
  }, selector);
}
// La parte de un total como la escribe la columna «Parte»: «41 %», con el formato del país
const parte = (p, fraccion) => p.evaluar((f) => C.porcentaje(f), fraccion);
// Una hora como se lee en una celda: los espacios duros cuentan como espacios
const comoSeLee = (t) => String(t).replace(/\s+/g, ' ').trim();
// Si el borde de arriba de «selector» queda dentro de lo que se ve de la pantalla, sin moverla
async function aLaVista(p, selector) {
  return p.evaluar((s) => {
    const marco = document.querySelector('.contenido').getBoundingClientRect();
    const r = document.querySelector(s).getBoundingClientRect();
    return { arriba: Math.round(r.top), desde: Math.round(marco.top), hasta: Math.round(marco.bottom), ve: r.top >= marco.top && r.top + 48 <= marco.bottom };
  }, selector);
}
// Las filas de Lo más vendido: [{ id, nombre, celdas }]
async function productos(p) {
  return p.evaluar(() => [...document.querySelectorAll('[data-rep-producto]')].map((f) => ({
    id: f.dataset.repProducto,
    nombre: f.textContent.trim(),
    celdas: [...f.closest('tr').cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim()),
  })));
}
async function fila(p, nombre) {
  return (await productos(p)).find((f) => f.nombre === nombre) || null;
}
/* La comparación de la cifra principal ([data-rep-cifra]): lo que se ve, lo que oye el lector de pantalla (todo su
   texto, con lo que no se ve) y en cuántos renglones se ve. (Desde el pedido de la persona del 11-dic-2026, «Sí,
   acórtalas»: «12 % más que el jueves pasado» a la vista, y «, a la misma hora» solo para el lector de pantalla.) */
async function comparacion(p) {
  return p.evaluar(() => {
    const c = document.querySelector('[data-rep-cifra] .comparacion');
    if (!c) return null;
    const visto = c.querySelector(':scope > span:not(.oculto)');
    const rango = document.createRange();
    rango.selectNodeContents(visto);
    const norma = (t) => window.__pruebas.norma(t).replace(/\s+/g, ' ').trim();
    return {
      ve: norma(visto.textContent),
      oye: norma(c.textContent),
      renglones: new Set([...rango.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size,
    };
  });
}
// Toca la barra de un día de la tarjeta de los siete días y devuelve lo que dice la lectura
async function tocarBarra(p, indice) {
  await p.evaluar((i) => document.querySelectorAll('[data-rep-barras] .barras__dia')[i].click(), indice);
  return texto(p, '[data-rep-barras] .barras__lectura');
}
// Las ventas de la prueba 14: S/ 120.00 (S/ 50.00 en efectivo y S/ 70.00 por Yape), S/ 10.00 en efectivo y S/ 15.00 por Plin
function ventasDeHoy(L, turno = null) {
  L.cobrar(en('2026-12-10', '08:30'), 12000, [['efectivo', 5000], ['yape', 7000]], turno);
  L.cobrar(en('2026-12-10', '09:00'), 1000, 'efectivo', turno);
  L.cobrar(en('2026-12-10', '09:30'), 1500, 'plin', turno);
}
// Las compras y los gastos de las pruebas 22 y 24: en diciembre, S/ 850.00 en compras y S/ 210.00 en gastos
function comprasDelMes(L) {
  L.gastar(en('2026-12-01'), 'Mercadería', 30000, { proveedor: 'Distribuidora Los Andes' });
  L.gastar(en('2026-12-02'), 'Luz', 10000, { medio: 'yape', detalle: 'Recibo de noviembre' });
  L.gastar(en('2026-12-08'), 'Mercadería', 25000, { proveedor: 'Lácteos del Valle' });
  L.gastar(en('2026-12-09'), 'Movilidad', 3000, { proveedor: 'Mototaxi' });
  L.gastar(en('2026-12-10'), 'Mercadería', 30000, { proveedor: 'Distribuidora Los Andes' });
  L.gastar(en('2026-12-10'), 'Luz', 8000, { medio: 'yape' });
  L.gastar(en('2026-11-05'), 'Mercadería', 100000, { proveedor: 'Distribuidora Los Andes' });
}

export default [
  // ---------- La pantalla
  {
    nombre: 'Propuesta: Reportes abre sin errores en la consola, con la caja prendida y apagada',
    async prueba(p) {
      for (const reglas of [undefined, SIN_CAJA]) {
        await abrir(p, '#reportes/ventas', { reglas });
        for (const pestana of PESTANAS) {
          await ir(p, `#reportes/${pestana}`);
          for (const periodo of PERIODOS) await elegir(p, 'periodo', periodo);
          await elegir(p, 'periodo', 'hoy');
          await p.capturar(`${pestana}${reglas ? '-sin-caja' : ''}`);
        }
      }
    },
  },
  {
    nombre: 'Propuesta: Reportes es una sola fila del menú, con tres pestañas que van en la dirección',
    async prueba(p) {
      await p.abrir('#reportes', { hoy: HOY });
      await p.esperar(() => location.hash === '#reportes/ventas' && document.body.dataset.listo === 'si');
      p.cierto((await p.evaluar(() => document.title)).includes('Reportes'), 'La pestaña del navegador dice «Reportes»');
      p.igual(await texto(p, '[data-reportes] h1'), 'Reportes', 'El título dice «Reportes»');
      await p.tocar('[data-reportes] [role="tab"][href="#reportes/compras"]');
      await p.esperar(() => location.hash === '#reportes/compras' && !!document.querySelector('[data-rep-categorias]'));
      await p.evaluar(() => C.ir('#vender'));
      await p.esperar(() => location.hash === '#vender' && document.body.dataset.listo === 'si' && !document.querySelector('[data-reportes]'));
      await p.evaluar(() => C.ir('#reportes'));
      await p.esperar(() => location.hash === '#reportes/compras' && !!document.querySelector('[data-rep-categorias]'));
      const menu = await p.evaluar(() => D.menu.map((m) => m.ruta));
      p.igual(menu.filter((r) => r.startsWith('#reportes')), ['#reportes'], 'Reportes es una sola fila del menú');
      const nombres = await p.evaluar(() => D.menu.map((m) => m.nombre));
      p.cierto(!nombres.some((n) => ['Ventas', 'Compras', 'Lo más vendido'].includes(n)), 'Ninguna pestaña tiene fila en el menú');
      const destinos = await p.evaluar(() => [...document.querySelectorAll('[data-reportes] [role="tab"]')].map((a) => a.getAttribute('href')));
      p.igual(destinos, ['#reportes/ventas', '#reportes/compras', '#reportes/mas-vendido'], 'Cada pestaña va a su dirección dentro de Reportes');
    },
  },

  // ---------- Pestaña Ventas
  {
    /* Pedido de la persona del 11-dic-2026: «En reportes en los kpis de ventas los veo cargados», y después «Sí,
       acórtalas». Antes esta prueba pedía «Sube 12 %
       frente al jueves pasado». Ahora pide, en un renglón a 1280 y a 375, «12 % más que el jueves pasado», y que el
       lector de pantalla oiga la frase entera, «…, a la misma hora», que ya no se ve. */
    nombre: 'RF-REP-04: la tarjeta de Hoy dice lo cobrado y, en un renglón, «12 % más que el jueves pasado»; el lector de pantalla oye además «a la misma hora»',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-10'), 128450);
      L.cobrar(en('2026-12-03'), 114690);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const t = await cifra(p);
      p.cierto(t.includes('S/ 1,284.50'), 'Dice S/ 1,284.50: ' + t);
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        const c = await comparacion(p);
        p.cierto(/^12\s?% más que el jueves pasado$/.test(c.ve), `A ${ancho}, se ve «12 % más que el jueves pasado»: ${c.ve}`);
        p.cierto(/^12\s?% más que el jueves pasado, a la misma hora$/.test(c.oye), `A ${ancho}, el lector de pantalla oye «12 % más que el jueves pasado, a la misma hora»: ${c.oye}`);
        p.igual(c.renglones, 1, `A ${ancho}, en un solo renglón`);
      }
      await p.ancho(1280);
      p.cierto(await p.evaluar(() => !!document.querySelector('[data-rep-cifra] .comparacion svg')), 'La comparación lleva su ícono');
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-rep-cifra] .cifra').length), 1, 'La tarjeta tiene una sola .cifra');
    },
  },
  {
    nombre: 'RF-REP-04: si baja, lo dice con su porcentaje en el color del texto',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-10'), 98000);
      L.cobrar(en('2026-12-03'), 114690);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      // Pedido del 11-dic-2026 («Sí, acórtalas»): antes pedía «Baja 15 % frente al jueves pasado»
      const c = await comparacion(p);
      p.cierto(/^15\s?% menos que el jueves pasado$/.test(c.ve), 'Dice «15 % menos que el jueves pasado»: ' + c.ve);
      p.cierto(/, a la misma hora$/.test(c.oye), 'Y el lector de pantalla oye «a la misma hora»: ' + c.oye);
      const color = await p.evaluar(() => {
        const c = document.querySelector('[data-rep-cifra] .comparacion');
        const tarjeta = c.closest('.tarjeta') || document.querySelector('[data-reportes]');
        return {
          clases: c.className,
          texto: getComputedStyle(c).color,
          icono: getComputedStyle(c.querySelector('svg')).color,
          tinta: getComputedStyle(tarjeta).color,
          error: getComputedStyle(document.documentElement).getPropertyValue('--error').trim(),
        };
      });
      p.cierto(!/error|mal|ojo|aviso|peligro|bien|exito/.test(color.clases), 'Sin clase de estado: ' + color.clases);
      p.igual(color.texto, color.tinta, 'El texto va en el color del texto');
      p.igual(color.icono, color.tinta, 'El ícono va en el color del texto');
    },
  },
  {
    nombre: 'RF-REP-04: sin con qué comparar, lo dice en vez de un porcentaje',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-10'), 128450);
      L.cobrar(en('2026-12-02'), 50000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      let t = await cifra(p);
      p.cierto(t.includes('Todavía no hay con qué comparar'), 'Sin ventas el jueves pasado, lo dice: ' + t);
      p.cierto(!t.includes('%'), 'No muestra ningún porcentaje: ' + t);
      // Un negocio con cuatro días: del lunes 7 al jueves 10
      const N = libro();
      for (const dia of ['07', '08', '09', '10']) N.cobrar(en(`2026-12-${dia}`), 10000);
      await abrir(p, '#reportes/ventas', { datos: N.d, reglas: SIN_CAJA });
      for (const periodo of PERIODOS) {
        await elegir(p, 'periodo', periodo);
        t = await cifra(p);
        p.cierto(t.includes('Todavía no hay con qué comparar') && !t.includes('%'), `Con ${periodo}, todavía no hay con qué comparar: ${t}`);
      }
      // Pedido del 11-dic-2026 («Sí, acórtalas»): la frase cabe en un renglón, también en el celular
      await p.ancho(375);
      const c = await comparacion(p);
      p.igual([c.ve, c.renglones], ['Todavía no hay con qué comparar', 1], 'A 375, en un solo renglón');
      await p.ancho(1280);
    },
  },
  {
    nombre: 'RF-REP-04: las barras no muestran cifras hasta tocar una, y entonces solo la de ese día',
    async prueba(p) {
      const L = libro();
      ['04', '05', '07', '08', '09', '10'].forEach((dia, i) => L.cobrar(en(`2026-12-${dia}`), 10000 * (i + 1)));
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const b = await p.evaluar(() => {
        const t = document.querySelector('[data-rep-barras]');
        const dias = [...t.querySelectorAll('.barras__dia')];
        return { n: dias.length, hoy: dias.findIndex((d) => d.classList.contains('es-hoy')), rotulo: dias[6].textContent.trim(), texto: t.textContent };
      });
      p.igual(b.n, 7, 'Siete barras');
      p.igual(b.hoy, 6, 'Hoy, la última, va resaltada');
      p.cierto(b.rotulo.includes('Hoy'), 'Hoy va rotulada: ' + b.rotulo);
      p.cierto(!/S\/|\d+\.\d\d/.test(b.texto), 'Sin cifras antes de tocar: ' + b.texto);
      // El lunes 7 es la cuarta barra (vie 4, sáb 5, dom 6, lun 7...)
      const lunes = await tocarBarra(p, 3);
      p.cierto(lunes.includes('S/ 300.00'), 'Al tocar el lunes dice lo suyo: ' + lunes);
      const cifras = await p.evaluar(() => [...document.querySelectorAll('[data-rep-barras] *')]
        .filter((e) => !e.children.length && /S\//.test(e.textContent)).map((e) => e.textContent.trim()));
      p.igual(cifras, ['S/ 300.00'], 'Se ve una sola cifra, en un único elemento');
      // Con el teclado: del lunes a la barra de al lado
      await p.evaluar(() => document.querySelectorAll('[data-rep-barras] .barras__dia')[4].focus());
      await p.tecla('Enter');
      p.cierto((await texto(p, '[data-rep-barras] .barras__lectura')).includes('S/ 400.00'), 'Con el teclado, el martes dice lo suyo');
    },
  },
  {
    nombre: 'RF-REP-04: con la caja apagada, un día sin ventas no tiene barra y dice «—»',
    async prueba(p) {
      const L = libro();
      for (const dia of ['04', '05', '07', '09', '10']) L.cobrar(en(`2026-12-${dia}`), 10000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const martes = await p.evaluar(() => {
        const d = document.querySelectorAll('[data-rep-barras] .barras__dia')[4];
        return { sin: d.classList.contains('sin-dato'), alto: d.querySelector('.barras__barra').getBoundingClientRect().height };
      });
      p.cierto(martes.sin && martes.alto === 0, 'El martes 8 no tiene barra');
      const t = await tocarBarra(p, 4);
      p.cierto(t.includes('—') && !t.includes('S/ 0.00'), 'Al tocar su lugar dice «—», nunca S/ 0.00: ' + t);
    },
  },
  {
    nombre: 'RF-REP-04: con la caja prendida, un día con la caja abierta y sin ventas tampoco tiene barra',
    async prueba(p) {
      const L = libro();
      L.cerrarCaja(L.abrirCaja(en('2026-12-08', '08:00')), en('2026-12-08', '20:00'), { efectivo: 10000 });
      const t = L.abrirCaja(en('2026-12-10', '08:00'));
      L.cobrar(en('2026-12-10'), 10000, 'efectivo', t.id);
      await abrir(p, '#reportes/ventas', { datos: L.d });
      const sin = await p.evaluar(() => document.querySelectorAll('[data-rep-barras] .barras__dia')[4].classList.contains('sin-dato'));
      p.cierto(sin, 'El martes 8 no tiene barra');
      const lectura = await tocarBarra(p, 4);
      p.cierto(lectura.includes('—') && !lectura.includes('S/ 0.00'), 'Al tocar su lugar dice «—»: ' + lectura);
    },
  },
  {
    nombre: 'RF-REP-04: la píldora Mes cambia la cifra y su comparación al mes en curso',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-01'), 600000);
      L.cobrar(en('2026-12-10'), 660000);
      L.cobrar(en('2026-11-01'), 500000);
      L.cobrar(en('2026-11-10'), 700000);
      L.cobrar(en('2026-11-11'), 900000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'mes');
      const t = await cifra(p);
      p.cierto(t.includes('S/ 12,600.00'), 'La cifra es del 1 al 10-dic: ' + t);
      // Pedido del 11-dic-2026 («Sí, acórtalas»): antes pedía «Sube 5 % frente a los mismos días del mes pasado»
      const c = await comparacion(p);
      p.cierto(/^5\s?% más que el mes pasado$/.test(c.ve), 'Se compara con el 1 al 10-nov, «5 % más que el mes pasado»: ' + c.ve);
      p.cierto(/^5\s?% más que el mes pasado, en los mismos días y hasta la misma hora$/.test(c.oye), 'Y el lector de pantalla oye con qué días: ' + c.oye);
      const marcas = await p.evaluar(() => [...document.querySelectorAll('[data-rep-periodo] input[type="radio"]')].map((r) => ({
        valor: r.value, elegida: r.checked, fondo: getComputedStyle(r.closest('label')).backgroundColor,
      })));
      p.igual(marcas.filter((m) => m.elegida).map((m) => m.valor), ['mes'], 'Solo Mes queda elegida');
      const tinta = await p.evaluar(() => {
        const m = document.querySelector('[data-rep-periodo] .pildoras__marca');
        return m ? getComputedStyle(m).backgroundColor : null;
      });
      p.cierto(tinta === null || tinta === (await p.evaluar(() => getComputedStyle(document.body).color)), 'La elegida va rellena en tinta');
    },
  },
  {
    nombre: 'RF-REP-04: las píldoras son radios de 48 px que se eligen con el teclado',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-07'), 10000);
      L.cobrar(en('2026-12-10'), 20000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const g = await p.evaluar(() => {
        const radios = [...document.querySelectorAll('[data-rep-periodo] input[type="radio"]')];
        return { n: radios.length, nombres: [...new Set(radios.map((r) => r.name))], altos: radios.map((r) => Math.round(r.closest('label').getBoundingClientRect().height)) };
      });
      /* Pedido de la persona del 11-dic-2026: «también debe existir uno personalizado donde aparecen 2 calendarios, uno
         desde y otro hasta». Antes esta prueba pedía tres radios, Hoy, Semana y Mes; ahora son cuatro, con Fechas. */
      p.igual(g.n, 4, 'Hoy, Semana, Mes y Fechas son cuatro radios');
      p.igual(g.nombres.length, 1, 'Son del mismo grupo');
      p.cierto(g.altos.every((a) => a >= 48), 'Miden 48 px de alto: ' + g.altos.join(', '));
      await p.evaluar(() => document.querySelector('[data-rep-periodo] input[value="hoy"]').focus());
      await p.tecla('ArrowRight');
      p.cierto(await p.evaluar(() => document.querySelector('[data-rep-periodo] input[value="semana"]').checked), 'La flecha elige Semana');
      p.cierto((await cifra(p)).includes('S/ 300.00'), 'Y la cifra pasa a la semana');
      /* Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
         calendarios a la vez. Antes, con Fechas, debajo de las píldoras iban dos campos de fecha, Desde y Hasta, donde se
         escribía; esta prueba no los miraba. Ahora mira también lo que aparece al llegar a Fechas con las flechas: un solo
         campo, que es un botón (no se escribe en él) de 48 px de alto como las píldoras (EX-18), cerrado, y que no suma
         otro radio ni otro campo donde escribir. */
      /* 11-dic-2026, pedido de la persona mirando los dos calendarios abiertos: «No es demasiado grande y está flotar
         encima del contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado espacio», y para el
         celular eligió «Un calendario con Desde y Hasta arriba». Antes esta prueba contaba todos los radios de
         [data-rep-periodo] y pedía 4. Ahora el panel de los calendarios trae dos píldoras más, Desde y Hasta (otro grupo,
         «periodo-lado», que solo se ve en el celular y en la tableta). Por eso cuenta los radios del período, los de
         .periodo > .pildoras, y pide aparte que los otros dos sean Desde y Hasta, de su propio grupo y dentro del panel
         cerrado: así sigue pidiendo que Fechas no sume otro período ni otro campo donde escribir. */
      await p.tecla('ArrowRight');
      await p.tecla('ArrowRight');
      p.cierto(await p.evaluar(() => document.querySelector('[data-rep-periodo] input[value="fechas"]').checked), 'Dos flechas más eligen Fechas');
      await p.esperar(() => !!document.querySelector('[data-rep-periodo] [data-periodo-abrir]') && document.body.dataset.listo === 'si');
      const campo = await p.evaluar(() => {
        const caja = document.querySelector('[data-rep-periodo]');
        const b = caja.querySelector('[data-periodo-abrir]');
        const periodo = [...caja.querySelectorAll('.periodo > .pildoras input[type="radio"]')];
        const otros = [...caja.querySelectorAll('input[type="radio"]')].filter((r) => !periodo.includes(r));
        return {
          es: `${b.tagName.toLowerCase()} ${b.getAttribute('type')}`,
          alto: Math.round(b.getBoundingClientRect().height),
          abierto: b.getAttribute('aria-expanded'),
          radios: periodo.length,
          paraEscribir: caja.querySelectorAll('input:not([type="radio"]), textarea, select').length,
          lados: otros.map((r) => `${r.name} ${r.value} ${!!r.closest('[data-periodo-calendarios][hidden] [data-periodo-lados]')}`),
        };
      });
      p.igual([campo.es, campo.abierto, campo.radios, campo.paraEscribir], ['button button', 'false', 4, 0], 'Con Fechas, un solo campo: un botón cerrado, sin otro radio del período ni otro campo donde escribir');
      p.igual(campo.lados, ['periodo-lado desde true', 'periodo-lado hasta true'], 'Los únicos otros radios son Desde y Hasta, de su propio grupo, dentro del panel cerrado');
      p.cierto(campo.alto >= 48, 'El campo de las fechas mide 48 px de alto: ' + campo.alto);
      const marca = await p.evaluar(() => {
        const m = document.querySelector('[data-rep-periodo] .pildoras__marca');
        if (!m) return null;
        const s = getComputedStyle(m);
        return { propiedad: s.transitionProperty, duracion: s.transitionDuration };
      });
      if (marca) {
        p.cierto(/transform/.test(marca.propiedad) && !/width|left|margin|height/.test(marca.propiedad), 'La marca se mueve solo con transform: ' + marca.propiedad);
        p.cierto(marca.duracion.split(',').every((d) => parseFloat(d) * (d.includes('ms') ? 1 : 1000) <= 200), 'En 200 ms o menos: ' + marca.duracion);
      }
    },
  },
  {
    nombre: 'RF-REP-04: con Mes, las barras siguen siendo los últimos siete días',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-04'), 10000);
      L.cobrar(en('2026-12-01'), 50000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const antes = await p.evaluar(() => [...document.querySelectorAll('[data-rep-barras] .barras__dia')].map((b) => b.getAttribute('aria-label')));
      await elegir(p, 'periodo', 'mes');
      const despues = await p.evaluar(() => [...document.querySelectorAll('[data-rep-barras] .barras__dia')].map((b) => b.getAttribute('aria-label')));
      p.igual(despues, antes, 'Las mismas siete barras');
      p.igual(despues.length, 7, 'Siete días');
      p.cierto((await tocarBarra(p, 0)).includes('S/ 100.00'), 'La primera es el viernes 4-dic');
    },
  },
  {
    nombre: 'RF-REP-04: el jueves, Semana suma de lunes a jueves y se compara con los mismos días de la pasada',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-07'), 200000);
      L.cobrar(en('2026-12-10'), 304000);
      L.cobrar(en('2026-12-06'), 60000);
      L.cobrar(en('2026-11-30'), 200000);
      L.cobrar(en('2026-12-03'), 280000);
      L.cobrar(en('2026-12-04'), 99900);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'semana');
      const t = await cifra(p);
      p.cierto(t.includes('S/ 5,040.00'), 'Suma del lunes 7 al jueves 10: ' + t);
      // Pedido del 11-dic-2026 («Sí, acórtalas»): antes pedía «Sube 5 % frente a los mismos días de la semana pasada»
      const c = await comparacion(p);
      p.cierto(/^5\s?% más que la semana pasada$/.test(c.ve), 'Frente al 30-nov al 3-dic, «5 % más que la semana pasada»: ' + c.ve);
      p.cierto(/^5\s?% más que la semana pasada, en los mismos días y hasta la misma hora$/.test(c.oye), 'Y el lector de pantalla oye con qué días: ' + c.oye);
    },
  },
  {
    nombre: 'RF-REP-04: el día en que empieza la semana es un dato del país',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-07'), 200000);
      L.cobrar(en('2026-12-10'), 304000);
      L.cobrar(en('2026-12-06'), 60000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await p.evaluar(() => { D.paises[D.negocio.pais].inicioSemana = 0; });
      await ir(p, '#reportes/ventas');
      await elegir(p, 'periodo', 'semana');
      const t = await cifra(p);
      p.cierto(t.includes('S/ 5,640.00'), 'Con el domingo en datos.js, suma también el domingo 6-dic: ' + t);
    },
  },
  {
    nombre: 'RF-REP-04: el período anterior se corta a la misma hora, con Hoy, Semana y Mes',
    async prueba(p) {
      // Son las 10:00. Lo que se cobró después de las 10:00 en el período anterior no entra en la comparación:
      // hoy todavía no llega a esa hora
      const L = libro();
      L.cobrar(en('2026-12-10', '09:00'), 10000);
      L.cobrar(en('2026-12-07', '09:00'), 10000);
      L.cobrar(en('2026-12-03', '09:00'), 10000);
      L.cobrar(en('2026-12-03', '15:00'), 90000);
      L.cobrar(en('2026-11-30', '09:00'), 10000);
      L.cobrar(en('2026-11-01', '09:00'), 100000);
      L.cobrar(en('2026-11-10', '09:00'), 20000);
      L.cobrar(en('2026-11-10', '15:00'), 500000);
      /* Pedido del 11-dic-2026 («Sí, acórtalas»): antes pedía a la vista «Sin cambio frente al jueves pasado a la
         misma hora». Ahora se ve «Igual que el jueves pasado», y la misma hora la oye el lector de pantalla. */
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      let t = await cifra(p);
      let c = await comparacion(p);
      p.igual([c.ve, c.oye], ['Igual que el jueves pasado', 'Igual que el jueves pasado, a la misma hora'], 'Hoy, S/ 100.00 frente a los S/ 100.00 del jueves pasado hasta las 10:00');
      await elegir(p, 'periodo', 'semana');
      t = await cifra(p);
      c = await comparacion(p);
      p.cierto(t.includes('S/ 200.00'), 'Semana, del lunes 30-nov al jueves 3-dic a las 10:00: ' + t);
      p.igual([c.ve, c.oye], ['Igual que la semana pasada', 'Igual que la semana pasada, en los mismos días y hasta la misma hora'], 'Semana, igual que la pasada');
      await elegir(p, 'periodo', 'mes');
      t = await cifra(p);
      c = await comparacion(p);
      p.cierto(t.includes('S/ 1,200.00'), 'Mes, del 1-nov al 10-nov a las 10:00: ' + t);
      p.igual([c.ve, c.oye], ['Igual que el mes pasado', 'Igual que el mes pasado, en los mismos días y hasta la misma hora'], 'Mes, igual que el pasado');
      // Compras compara igual
      const G = libro();
      G.gastar(en('2026-12-10', '09:00'), 'Luz', 10000);
      G.gastar(en('2026-12-03', '09:00'), 'Luz', 10000);
      G.gastar(en('2026-12-03', '15:00'), 'Mercadería', 50000);
      await abrir(p, '#reportes/compras', { datos: G.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'hoy');
      c = await comparacion(p);
      p.igual([c.ve, c.oye], ['Igual que el jueves pasado', 'Igual que el jueves pasado, a la misma hora'], 'Compras, hoy frente al jueves pasado hasta las 10:00');
    },
  },
  {
    nombre: 'RF-REP-02: con la caja apagada, Ventas muestra lo cobrado por medio, sin turnos, aperturas ni cierres',
    async prueba(p) {
      const L = libro();
      ventasDeHoy(L);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      /* Revisión independiente del 11-dic-2026, parte 2, M6: Reportes armaba su propio «Cómo le pagaron», con otras
         columnas (Medio de cobro, Ventas, Parte y Lo cobrado), los medios sin usar y otra nota. Ahora es la pieza de
         la base (C.tablaPorMedio), la misma del Historial y de la Caja: sus columnas, abierta, y con la misma fuerza
         en cada fila y en el total. */
      const lugar = await p.evaluar(() => {
        const d = document.querySelector('[data-rep-medios]');
        return d && { pieza: d.matches('details.por-medio'), abierta: d.open, titulo: d.querySelector(':scope > summary').textContent.trim() };
      });
      p.igual(lugar, { pieza: true, abierta: true, titulo: 'Cómo le pagaron' }, 'Es la pieza de la base, abierta, con su título');
      const titulos = await p.evaluar(() => [...document.querySelectorAll('[data-rep-medios] thead th')].map((t) => t.textContent.trim()));
      p.igual(titulos, await columnasDeLaBase(p), 'Las columnas de la base, como en el Historial y en la Caja');
      p.igual(titulos.length, 3, 'Una columna por dato: el medio, las ventas y lo cobrado');
      p.igual(await celdas(p, MEDIO('efectivo')), ['Efectivo', '2', 'S/ 60.00'], 'Efectivo: 2 ventas y S/ 60.00');
      p.igual(await celdas(p, MEDIO('yape')), ['Yape', '1', 'S/ 70.00'], 'Yape: 1 venta y S/ 70.00');
      p.igual(await celdas(p, MEDIO('plin')), ['Plin', '1', 'S/ 15.00'], 'Plin: 1 venta y S/ 15.00');
      p.cierto(!(await p.evaluar(() => !!document.querySelector('[data-rep-medios] [data-medio="transferencia"]'))), 'Transferencia, sin usar, no tiene fila (EX-23: una por medio con que se cobró)');
      // La venta de S/ 120.00 se cobró con dos medios: cuenta en los dos, pero al pie es una sola
      p.igual(await pie(p, '[data-rep-medios]'), ['Total', '3', 'S/ 145.00'], 'Al pie, las 3 ventas y S/ 145.00');
      p.cierto((await cifra(p)).includes('S/ 145.00'), 'La cifra suma los tres');
      const todo = (await texto(p, '[data-reportes]')).toLowerCase();
      p.cierto(!/caja|turno|apertura|abri[óo]|cierre|cerr/.test(todo), 'Nada nombra la caja: ' + todo.match(/.{0,30}(caja|turno|apertura|cierre|cerr).{0,30}/)?.[0]);
    },
  },
  {
    nombre: 'RF-REP-02: «Cómo le pagaron» cuenta solo las ventas que no se anularon, y dice que una venta con dos medios cuenta en los dos',
    async prueba(p) {
      const L = libro();
      ventasDeHoy(L);
      const otra = L.cobrar(en('2026-12-10', '09:40'), 3000, 'efectivo');
      L.anular(otra, en('2026-12-10', '09:50'));
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      /* Revisión independiente del 11-dic-2026, parte 2, M6: «Cómo le pagaron» es la pieza de la base. Antes «Devolvió
         S/ 30.00» iba bajo el importe y la nota decía además «Las ventas anuladas no se cuentan.». Ahora, bajo el nombre
         del medio, en el renglón que la base deja para eso, «Restó 1 devolución»: sin monto, porque en esa columna no
         va ningún importe (EX-29); lo devuelto está en Anulaciones. La nota es la de la base. La anulada sigue sin
         contar, con la misma fuerza. */
      p.igual(await celdas(p, MEDIO('efectivo')), ['Efectivo Restó 1 devolución', '2', 'S/ 60.00'], 'Efectivo cuenta 2 ventas, la anulada no, como en el Historial, y dice que restó una devolución');
      p.igual(await pie(p, '[data-rep-medios]'), ['Total', '3', 'S/ 145.00'], 'Al pie, las 3 ventas que siguen en pie');
      const nota = await texto(p, '[data-rep-medios] .seccion__nota');
      p.cierto(/dos medios cuenta en los dos/i.test(nota), 'La nota dice que una venta con dos medios cuenta en los dos: ' + nota);
      p.igual(comoSeLee(await texto(p, '[data-rep-ventas] .cifra__valor')), '3', 'La cifra de ventas también cuenta 3');
      // Sin dos medios ni anuladas, la nota no hace falta
      const M = libro();
      M.cobrar(en('2026-12-10', '09:00'), 1000);
      await abrir(p, '#reportes/ventas', { datos: M.d, reglas: SIN_CAJA });
      p.cierto(!(await p.evaluar(() => !!document.querySelector('[data-rep-medios] .seccion__nota'))), 'Sin nada que aclarar, no hay nota');
    },
  },
  {
    nombre: 'RF-REP-02: con la caja abierta, Ventas muestra lo cobrado por medio y además la caja del día',
    async prueba(p) {
      const L = libro();
      const t = L.abrirCaja(en('2026-12-10', '08:00'));
      ventasDeHoy(L, t.id);
      await abrir(p, '#reportes/ventas', { datos: L.d });
      p.igual(await celdas(p, MEDIO('efectivo')), ['Efectivo', '2', 'S/ 60.00'], 'Por medio, igual que sin caja');
      p.igual(await celdas(p, MEDIO('yape')), ['Yape', '1', 'S/ 70.00'], 'Yape, igual');
      /* Pedido de la persona del 11-dic-2026: «En reportes en los kpis de ventas los veo cargados», y después «Sí,
         acórtalas». Antes esta prueba pedía que la tarjeta dijera la hora en que se abrió la caja (en su nota, «Lo
         que debe haber. Abierta hoy a las 8:00 a. m.») y que nombrara el efectivo («Efectivo en la caja»), con el
         enlace «Ver la caja y sus cierres». Ahora pide la etiqueta «Debe haber en la caja», sin nota ni hora (la hora
         está en la Caja), y el enlace «Ver la caja», con la misma fuerza en lo demás. */
      const caja = comoSeLee(await texto(p, '[data-rep-caja]'));
      const hora = comoSeLee(await p.evaluar((ms) => C.hora(ms), en('2026-12-10', '08:00')));
      p.igual(comoSeLee(await texto(p, '[data-rep-caja] .cifra__etiqueta')), 'Debe haber en la caja', 'La etiqueta dice «Debe haber en la caja»');
      p.cierto(caja.includes('S/ 160.00'), 'Dice que deben haber S/ 160.00: ' + caja);
      p.cierto(!caja.includes(hora), `Sin la hora en que se abrió, que está en la Caja: ${caja}`);
      /* Revisión independiente del 11-dic-2026, parte 2, B3: antes esta prueba pedía la tarjeta sin .cifra__nota, y el
         enlace iba fuera de ella, al pie de la celda, más abajo que las notas de las otras cifras. Ahora el enlace va
         en la nota, como «Faltan 2 costos», y la nota no dice nada más: ni la hora ni otra frase. */
      p.igual(await p.evaluar(() => [...document.querySelectorAll('[data-rep-caja] .cifra__nota')].map((n) => [n.textContent.trim(), n.children.length, n.firstElementChild?.matches('a[href="#caja"]')])), [['Ver la caja', 1, true]], 'La nota es solo el enlace «Ver la caja»');
      // Una cifra por tarjeta (EX-21): el fondo con que se abrió ya va dentro de lo que debe haber, y no se repite
      p.igual((caja.match(/S\//g) || []).length, 1, 'La tarjeta de la caja dice un solo monto: ' + caja);
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-rep-caja] .cifra').length), 1, 'La tarjeta de la caja tiene una sola cifra');
      const enlace = await p.evaluar(() => {
        const a = document.querySelector('[data-rep-caja] a[href="#caja"]');
        return a ? { texto: a.textContent.trim(), alto: a.getBoundingClientRect().height, linea: getComputedStyle(a).textDecorationLine } : null;
      });
      p.cierto(enlace, 'Lleva a la caja');
      p.igual(enlace.texto, 'Ver la caja', 'El enlace dice «Ver la caja»');
      p.cierto(enlace.alto >= 48, `Su enlace mide 48 px de alto para el dedo (EX-18): ${enlace.alto}`);
      p.cierto(/underline/.test(enlace.linea), 'Y va subrayado, como todo enlace suelto (EX-18)');
    },
  },
  {
    nombre: 'RF-REP-02: con la caja prendida, una caja sin cerrar de un día anterior queda pendiente',
    async prueba(p) {
      const L = libro();
      const t = L.abrirCaja(en('2026-12-09', '08:00'));
      L.cobrar(en('2026-12-09', '10:00'), 5000, 'efectivo', t.id);
      await abrir(p, '#reportes/ventas', { datos: L.d });
      const pendiente = await texto(p, '[data-rep-pendiente]');
      p.cierto(/falta cerrar/i.test(pendiente), 'Dice que falta cerrarla: ' + pendiente);
      p.cierto(await p.evaluar(() => !!document.querySelector('[data-rep-pendiente] a[href="#caja"]')), 'Con un toque lleva a cerrarla (EX-15)');
      const M = libro();
      ventasDeHoy(M);
      await abrir(p, '#reportes/ventas', { datos: M.d, reglas: SIN_CAJA });
      p.cierto(!(await p.evaluar(() => !!document.querySelector('[data-rep-pendiente]'))), 'Con la caja apagada no hay pendientes');
    },
  },
  // La revisión final del 10-dic: Reportes escribía «a las» a mano y a la 1 decía «a las 1:05 p. m.»
  {
    nombre: 'Propuesta: la hora de la caja va en la frase como la dice C.horaFrase, «a la 1:05», igual que en la Caja (EX-19)',
    async prueba(p) {
      // Una caja abierta ayer a la 1:05 p. m. queda pendiente
      const L = libro();
      const t = L.abrirCaja(en('2026-12-09', '13:05'));
      L.cobrar(en('2026-12-09', '14:00'), 5000, 'efectivo', t.id);
      await abrir(p, '#reportes/ventas', { datos: L.d });
      const frase = comoSeLee(await p.evaluar((ms) => C.horaFrase(ms), t.abierto));
      p.igual(frase, 'a la 1:05 p. m.', 'C.horaFrase dice «a la» con la 1');
      const pendiente = comoSeLee(await texto(p, '[data-rep-pendiente]'));
      p.cierto(pendiente.includes(`ayer ${frase}`), `El pendiente dice que la abrió ayer ${frase}: ${pendiente}`);
      p.cierto(!/a las 1:/.test(pendiente), 'Nunca «a las 1:05»');
      await p.capturar('caja-pendiente-hora');
      /* Una caja abierta hoy a la 1:05 a. m. Pedido de la persona del 11-dic-2026 («Sí, acórtalas»): antes esta prueba
         pedía que la tarjeta de la caja dijera «Abierta hoy a la 1:05 a. m.» en su nota, con un solo punto. Ahora la
         hora sale de la tarjeta (está en la Caja): pide que la tarjeta no diga ninguna hora, ni «a las 1:». La hora del
         pendiente, arriba, sigue pidiendo C.horaFrase. */
      const M = libro();
      const hoy = M.abrirCaja(en('2026-12-10', '01:05'));
      ventasDeHoy(M, hoy.id);
      await abrir(p, '#reportes/ventas', { datos: M.d });
      const caja = comoSeLee(await texto(p, '[data-rep-caja]'));
      p.cierto(!/\d:\d\d/.test(caja) && !/a las 1:/.test(caja), `La tarjeta de la caja no dice ninguna hora: ${caja}`);
    },
  },
  {
    nombre: 'RF-REP-02: lo anulado va aparte con su motivo y se resta el día en que se anuló',
    async prueba(p) {
      for (const conCaja of [false, true]) {
        const L = libro();
        const t = conCaja ? L.abrirCaja(en('2026-12-10', '08:00')) : null;
        ventasDeHoy(L, t && t.id);
        const lunes = L.cobrar(en('2026-12-07', '11:00'), 2000, 'plin');
        const r = L.anular(lunes, en('2026-12-10', '09:45'), 'El cliente pagó dos veces', t && t.id);
        await abrir(p, '#reportes/ventas', { datos: L.d, reglas: conCaja ? undefined : SIN_CAJA });
        const c = await cifra(p);
        p.cierto(c.includes('S/ 125.00'), `Hoy dice S/ 125.00 ${conCaja ? 'con' : 'sin'} caja: ${c}`);
        const a = await celdas(p, `[data-rep-anulacion="${r.id}"]`);
        const hora = comoSeLee(await p.evaluar((ms) => C.hora(ms), r.fecha));
        // La fecha lleva su hora debajo, en la misma celda: la tabla cabe en el celular. Debajo del número, la pastilla
        // «Anulada» del Historial (prueba 63; revisión de colores del 11-dic-2026)
        p.igual(a, ['N.º 4 Anulada', `Hoy ${hora}`, 'El cliente pagó dos veces', 'S/ 20.00'], 'La anulación va aparte, en su tabla, con su motivo');
        // Revisión del 11-dic-2026, M6: en la pieza de la base, bajo el nombre dice que restó una devolución (su monto
        // está en Anulaciones: en esa columna no va un importe, EX-29), y no hay columna Parte
        p.igual(await celdas(p, MEDIO('plin')), ['Plin Restó 1 devolución', '1', '−S/ 5.00'], 'Plin resta hoy lo devuelto, y lo dice');
        p.igual(await p.evaluar((id) => document.querySelector(`[data-rep-anulacion="${id}"]`).closest('tr').dataset.ruta, r.id), `#ventas/${lunes.id}`, 'Su fila abre la venta');
        p.cierto((await tocarBarra(p, 3)).includes('S/ 20.00'), 'La barra del lunes no cambia');
      }
    },
  },
  {
    nombre: 'RF-CAJ-01: un medio que agrega el dueño aparece en lo cobrado por medio',
    async prueba(p) {
      const L = libro();
      ventasDeHoy(L);
      L.d.medios.push({ id: 'tarjeta', nombre: 'Tarjeta', caeEn: 'cuenta', orden: 5, por: 'p1', estado: 'activo' });
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      /* Revisión independiente del 11-dic-2026, parte 2, M6: antes Tarjeta, sin ventas, tenía su fila con «—» en cada
         columna. Ahora «Cómo le pagaron» es la pieza de la base, con una fila por medio con que se cobró (EX-23): sin
         ventas no tiene fila, y aparece en cuanto cobra. */
      p.igual(await celdas(p, MEDIO('tarjeta')), null, 'Sin ventas, Tarjeta no tiene fila');
      L.cobrar(en('2026-12-10', '09:50'), 2100, 'tarjeta');
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      p.igual(await celdas(p, MEDIO('tarjeta')), ['Tarjeta', '1', 'S/ 21.00'], 'Tras cobrar con ella, 1 venta y S/ 21.00');
      p.cierto((await cifra(p)).includes('S/ 166.00'), 'La cifra de Hoy la suma');
      const orden = await p.evaluar(() => [...document.querySelectorAll('[data-rep-medios] [data-medio]')].map((f) => f.dataset.medio));
      p.igual(orden, ['efectivo', 'yape', 'plin', 'tarjeta'], 'Va en su orden, después de los de fábrica');
    },
  },
  {
    nombre: 'RF-CAJ-01: un medio apagado sigue en los días en que se usó',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-07', '11:00'), 1500, 'plin');
      L.cobrar(en('2026-12-10'), 1000, 'efectivo');
      L.d.medios.find((m) => m.id === 'plin').estado = 'inactivo';
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      p.cierto(!(await p.evaluar((s) => !!document.querySelector(s), MEDIO('plin'))), 'Hoy no nombra Plin: no se usó hoy');
      await elegir(p, 'periodo', 'semana');
      // Revisión del 11-dic-2026, M6: la pieza de la base, sin columna Parte; «Apagado» con su ícono, bajo el nombre
      p.igual(await celdas(p, MEDIO('plin')), ['Plin Apagado', '1', 'S/ 15.00'], 'Con Semana sale, apagado, con 1 venta y S/ 15.00');
      p.cierto(await p.evaluar((s) => !!document.querySelector(s).closest('tr').querySelector('.insignia svg'), MEDIO('plin')), '«Apagado» lleva su ícono (EX-18)');
    },
  },

  // ---------- Pestaña Compras
  {
    nombre: 'Propuesta: con la caja apagada, Compras suma lo pagado en el período, sin turnos',
    async prueba(p) {
      const L = libro();
      L.gastar(en('2026-12-10'), 'Mercadería', 25000, { proveedor: 'Distribuidora Los Andes' });
      L.gastar(en('2026-12-10'), 'Luz', 8000, { medio: 'yape' });
      L.gastar(en('2026-12-03'), 'Mercadería', 30000);
      await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
      const t = await cifra(p);
      p.cierto(t.includes('S/ 330.00'), 'Dice S/ 330.00: ' + t);
      // Pedido del 11-dic-2026 («Sí, acórtalas»): antes pedía «Sube 10 % frente al jueves pasado»
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        const k = await comparacion(p);
        p.cierto(/^10\s?% más que el jueves pasado$/.test(k.ve) && /, a la misma hora$/.test(k.oye) && k.renglones === 1, `A ${ancho}, «10 % más que el jueves pasado», en un renglón, y el lector de pantalla oye la misma hora: ${JSON.stringify(k)}`);
      }
      await p.ancho(1280);
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-rep-cifra] .cifra').length), 1, 'La tarjeta tiene una sola .cifra');
      const c = await p.evaluar(() => {
        const e = document.querySelector('[data-rep-cifra] .comparacion');
        return { clases: e.className, color: getComputedStyle(e).color, tinta: getComputedStyle(e.closest('.tarjeta') || document.body).color };
      });
      p.igual(c.color, c.tinta, 'La comparación va en el color del texto');
      p.cierto(!/(caja|turno)/i.test(await texto(p, '[data-reportes]')), 'No habla de caja ni de turnos');
    },
  },
  {
    nombre: 'Propuesta: con la caja abierta, Compras suma lo pagado con la caja y fuera de ella',
    async prueba(p) {
      const L = libro();
      const t = L.abrirCaja(en('2026-12-10', '08:00'));
      L.gastar(en('2026-12-10'), 'Mercadería', 25000, { turno: t.id });
      L.gastar(en('2026-12-10'), 'Luz', 8000, { medio: 'yape' });
      await abrir(p, '#reportes/compras', { datos: L.d });
      p.cierto((await cifra(p)).includes('S/ 330.00'), 'Dice S/ 330.00 igual');
    },
  },
  {
    nombre: 'Propuesta: Semana y Mes cambian lo pagado y su comparación',
    async prueba(p) {
      const L = libro();
      comprasDelMes(L);
      await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'mes');
      let t = await cifra(p);
      p.cierto(t.includes('S/ 1,060.00'), 'Con Mes, S/ 850.00 en compras y S/ 210.00 en gastos dicen S/ 1,060.00: ' + t);
      // Pedido del 11-dic-2026 («Sí, acórtalas»): antes pedía «Sube 6 % frente a los mismos días del mes pasado»
      let c = await comparacion(p);
      p.cierto(/^6\s?% más que el mes pasado$/.test(c.ve) && /, en los mismos días y hasta la misma hora$/.test(c.oye), 'Frente al 1 al 10-nov (S/ 1,000.00): ' + JSON.stringify(c));
      await elegir(p, 'periodo', 'semana');
      t = await cifra(p);
      p.cierto(t.includes('S/ 660.00'), 'Con Semana, del 7 al 10-dic: ' + t);
      c = await comparacion(p);
      p.cierto(/^65\s?% más que la semana pasada$/.test(c.ve) && /, en los mismos días y hasta la misma hora$/.test(c.oye), 'Frente al 30-nov al 3-dic (S/ 400.00): ' + JSON.stringify(c));
    },
  },
  {
    nombre: 'Propuesta: sin con qué comparar, lo dice',
    async prueba(p) {
      const L = libro();
      L.gastar(en('2026-12-10'), 'Mercadería', 25000);
      await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
      const t = await cifra(p);
      p.cierto(t.includes('Todavía no hay con qué comparar') && !t.includes('%'), 'Lo dice, sin ningún «%»: ' + t);
    },
  },
  {
    nombre: 'Propuesta: la lista va por categoría, de mayor a menor, y dice si es compra o gasto',
    async prueba(p) {
      const L = libro();
      comprasDelMes(L);
      await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'mes');
      const filas = await p.evaluar(() => [...document.querySelectorAll('[data-rep-categoria]')].map((f) => [...f.closest('tr').cells].map((c) => c.innerText.trim())));
      p.igual(filas, [
        ['Mercadería', 'Compra', await parte(p, 850 / 1060), 'S/ 850.00'],
        ['Luz', 'Gasto', await parte(p, 180 / 1060), 'S/ 180.00'],
        ['Movilidad', 'Gasto', await parte(p, 30 / 1060), 'S/ 30.00'],
      ], 'Una fila por categoría, de mayor a menor, con su tipo, su parte y lo pagado');
      p.igual(await pie(p, '[data-rep-categorias]'), ['Total', '', '', 'S/ 1,060.00'], 'Al pie, el total');
    },
  },
  {
    nombre: 'Propuesta: tocar una categoría muestra sus registros del período y cada uno abre su ficha',
    async prueba(p) {
      const L = libro();
      comprasDelMes(L);
      await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'mes');
      await p.tocar('[data-rep-categoria="Mercadería"]');
      await p.esperar(() => !!document.querySelector('[data-rep-registros="Mercadería"]'));
      // Revisión independiente del 11-dic-2026, parte 2, B9: la dirección lleva también el tipo, porque una compra y un
      // gasto pueden tener el mismo nombre de categoría. Antes, #reportes/compras/Mercadería.
      p.igual(decodeURIComponent(await p.evaluar(() => location.hash)), '#reportes/compras/compra/Mercadería', 'La categoría abierta queda en la dirección, con su tipo');
      // B7: la columna se llama como en Gastos y compras, la pantalla donde se anota. Antes, «Proveedor».
      p.igual(await p.evaluar(() => [...document.querySelectorAll('[data-rep-registros="Mercadería"] thead th')].map((t) => t.textContent.trim())), ['Fecha', 'Le pagó a', 'Medio de pago', 'Monto'], 'Sus columnas, con los nombres de Gastos y compras');
      const leer = (cat) => p.evaluar((c) => [...document.querySelectorAll(`[data-rep-registros="${c}"] [data-rep-gasto]`)].map((a) => ({
        id: a.dataset.repGasto, ruta: a.closest('tr').dataset.ruta, celdas: [...a.closest('tr').cells].map((x) => x.innerText.replace(/\s+/g, ' ').trim()),
      })), cat);
      const regs = await leer('Mercadería');
      p.igual(regs.length, 3, 'Las tres compras del mes, no la de noviembre');
      const fecha = await p.evaluar((ms) => C.fecha(ms), en('2026-12-08'));
      const lacteos = regs.find((r) => r.celdas[1] === 'Lácteos del Valle');
      p.igual(lacteos && lacteos.celdas, [fecha, 'Lácteos del Valle', 'Efectivo', 'S/ 250.00'], 'Cada una con fecha, a quién le pagó, medio y monto, en sus columnas');
      p.cierto(regs.every((r) => r.ruta === `#gastos/${r.id}`), 'Cada fila abre su registro');
      /* Revisión independiente del 11-dic-2026, parte 2, M5: los registros de una categoría van por páginas, y una
         tabla con páginas no lleva fila de total (M4). Antes esta prueba pedía al pie «Total ... S/ 850.00»; ahora
         pide lo mismo arriba de la tabla, en su cifra de un renglón, y que la tabla no tenga pie. */
      p.igual(await pie(p, '[data-rep-registros="Mercadería"]'), null, 'Sin fila de total');
      p.igual(await totalArriba(p, '[data-rep-registros="Mercadería"]'), { etiqueta: 'Lo pagado', valor: 'S/ 850.00', renglones: 1, antes: true, icono: false }, 'Arriba de la tabla, lo de la categoría, en un renglón y sin ícono');
      await p.tocar('[data-rep-categoria="Luz"]');
      await p.esperar(() => !!document.querySelector('[data-rep-registros="Luz"]'));
      p.cierto(!(await p.evaluar(() => !!document.querySelector('[data-rep-registros="Mercadería"]'))), 'Se abre una categoría a la vez');
      const luz = await leer('Luz');
      p.cierto(luz.length === 2 && luz.every((r) => r.celdas[1] === '—'), 'El recibo sin proveedor dice «—»: ' + luz.map((r) => r.celdas.join(', ')).join(' | '));
      await p.tocar(`[data-rep-gasto="${luz[0].id}"]`);
      await p.esperar((h) => location.hash === h && document.body.dataset.listo === 'si', `#gastos/${luz[0].id}`);
    },
  },
  {
    nombre: 'Propuesta: al tocar una categoría, sus registros quedan a la vista, en la computadora y en el celular',
    async prueba(p) {
      const L = libro();
      comprasDelMes(L);
      for (const ancho of [375, 1280]) {
        await p.ancho(ancho);
        await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
        await elegir(p, 'periodo', 'mes');
        await p.tocar('[data-rep-categoria="Luz"]');
        await p.esperar(() => !!document.querySelector('[data-rep-registros="Luz"]'));
        const v = await aLaVista(p, '[data-rep-registros="Luz"]');
        p.cierto(v.ve, `A ${ancho} px, el título de sus registros se ve sin bajar: ${JSON.stringify(v)}`);
        const fila = await p.evaluar(() => document.querySelector('[data-rep-categorias] tr.es-elegida [data-rep-categoria]')?.dataset.repCategoria);
        p.igual(fila, 'Luz', 'La fila abierta queda marcada');
        p.igual(await p.evaluar(() => document.querySelector('[data-rep-categorias] tr.es-elegida a').getAttribute('aria-expanded')), 'true', 'Y dice que está abierta');
      }
      await p.ancho(1280);
    },
  },
  {
    nombre: 'Propuesta: lo anulado no cuenta',
    async prueba(p) {
      const L = libro();
      comprasDelMes(L);
      L.gastar(en('2026-12-09'), 'Mercadería', 4000, { situacion: 'anulado' });
      L.gastar(en('2026-12-09'), 'Movilidad', 1500, { estado: 'eliminado' });
      await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'mes');
      p.cierto((await cifra(p)).includes('S/ 1,060.00'), 'No cuentan en la cifra');
      p.igual((await celdas(p, '[data-rep-categoria="Mercadería"]'))[3], 'S/ 850.00', 'Ni en su categoría');
      p.igual((await celdas(p, '[data-rep-categoria="Movilidad"]'))[3], 'S/ 30.00', 'Ni el eliminado en la suya');
    },
  },
  {
    nombre: 'Propuesta: un período sin compras ni gastos dice «—» y ofrece registrar una compra o un gasto',
    async prueba(p) {
      const L = libro();
      L.gastar(en('2026-12-09'), 'Mercadería', 4000);
      await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
      const t = await cifra(p);
      p.cierto(t.includes('—') && !t.includes('S/ 0.00'), 'La cifra dice «—», nunca S/ 0.00: ' + t);
      const accion = await p.evaluar(() => {
        const a = document.querySelector('[data-rep-categorias] a.btn');
        return a ? { texto: a.textContent.trim(), href: a.getAttribute('href') } : null;
      });
      p.cierto(accion && /compra|gasto/i.test(accion.texto) && accion.href.startsWith('#gastos'), 'Ofrece registrar una compra o un gasto: ' + JSON.stringify(accion));
    },
  },

  // ---------- Pestaña Lo más vendido
  {
    nombre: 'RF-REP-08: la lista va de más a menos unidades, con el nombre de hoy, las unidades y lo cobrado',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-10', '07:30'), [['Pan francés', 25], ['Huevo', 6]]);
      L.vender(en('2026-12-10', '08:00'), [['Gaseosa 500 ml', 12], ['Balón de gas 10 kg', 2]]);
      L.vender(en('2026-12-10', '09:00'), [['Pan francés', 15], ['Huevo', 6]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      const filas = await productos(p);
      p.igual(filas.map((f) => f.nombre), ['Pan francés', 'Gaseosa 500 ml', 'Huevo', 'Balón de gas 10 kg'], 'De más a menos unidades');
      /* Pedido de la persona del 11-dic-2026: «En lo más vendido me causa confusión la columna "parte"». Antes esta
         prueba pedía en la cuarta columna, «Parte», la parte de lo cobrado de cada fila (el balón, 71 %), y lo cobrado
         en la quinta. Ahora la tabla no la lleva (prueba 71): lo cobrado va en la cuarta, y cada fila tiene cuatro
         celdas. */
      p.igual(filas.map((f) => [f.celdas[0], f.celdas[1], f.celdas[3]]), [
        ['Pan francés', '40', 'S/ 12.00'],
        ['Gaseosa 500 ml', '12', 'S/ 30.00'],
        ['Huevo', '12', 'S/ 7.20'],
        ['Balón de gas 10 kg', '2', 'S/ 120.00'],
      ], 'Cada fila con su nombre, sus unidades y lo cobrado, en sus columnas');
      p.igual(filas.map((f) => f.celdas.length), [4, 4, 4, 4], 'Cada fila, cuatro celdas: ninguna dice su parte de lo cobrado');
      const titulos = await p.evaluar(() => [...document.querySelectorAll('[data-rep-productos] thead th')].map((t) => t.textContent.trim()));
      p.igual(titulos, ['Producto', 'Unidades', 'Ganancia aproximada', 'Lo cobrado'], 'Con su encabezado, y lo cobrado al final, que en el celular queda a la vista');
      /* Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al final, ya que en los kpis está, y hay
         que hacer paginados en las tablas», y después «Sí, hazlo» (revisión independiente, parte 2, M4). Antes esta
         prueba pedía al pie «Total, 66, S/ 169.20». Ahora Lo más vendido va por páginas y no lleva pie: las unidades
         van arriba de la tabla, en su cifra de un renglón, y lo cobrado, en la cifra de la pestaña Ventas. */
      p.igual(await pie(p, '[data-rep-productos]'), null, 'Sin fila de total');
      p.igual(await totalArriba(p, '[data-rep-productos]'), { etiqueta: 'Unidades vendidas', valor: '66', renglones: 1, antes: true, icono: false }, 'Arriba de la tabla, las 66 unidades, en un renglón y sin ícono');
      await ir(p, '#reportes/ventas');
      p.cierto((await cifra(p)).includes('S/ 169.20'), 'Lo cobrado, S/ 169.20, está en la cifra de Ventas');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «En lo más vendido me causa confusión la columna "parte"». La tabla va por
       unidades y la parte era de lo cobrado; con 40 productos, las partes iban del 0 % al 6 % y sus barras casi no se
       veían; y decía otra vez lo que ya dice «Lo cobrado», en la misma fila (EX-31: cada cosa se dice una vez). Antes
       la tabla llevaba Producto, Unidades, Ganancia aproximada, Parte y Lo cobrado, y en el celular la parte bajaba
       bajo el nombre. Por categoría la sigue llevando: son pocas filas y se lee (prueba 57). */
    nombre: 'Propuesta: Lo más vendido lleva Producto, Unidades, Ganancia aproximada y Lo cobrado, y ninguna fila dice su parte: ni columna, ni barra, ni porcentaje, a 1280 y a 375 (EX-31)',
    async prueba(p) {
      const L = libro();
      // 40 productos vendidos hoy, como los que confundían: los diez de siempre y 30 más, de 40 unidades a 1
      const otros = Array.from({ length: 30 }, (_, i) => ({ id: `p-2${String(i).padStart(3, '0')}`, nombre: `Producto ${String(i + 1).padStart(2, '0')}`, precio: 150, costo: 100, categoria: 'Otros', codigo: null, estado: 'activo' }));
      L.d.productos.push(...otros);
      const lineas = L.d.productos.map((x, i) => ({ producto: x.id, nombre: x.nombre, cantidad: 40 - i, precio: x.precio, costo: x.costo }));
      const total = lineas.reduce((t, l) => t + l.cantidad * l.precio, 0);
      L.d.ventas.push({ id: 'v-000001', numero: 1, fecha: en('2026-12-10', '08:00'), turno: null, lineas, total, cobros: [{ medio: 'efectivo', monto: total }], recibido: null, vuelto: null, por: 'p1', estado: 'activo' });
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
        // Cada fila, como se lee: el nombre, las unidades, la ganancia («Incompleta» sin costo) y lo cobrado, y nada más
        const esperadas = (await p.evaluar((ls) => ls.map((l) => [l.nombre, C.numero(l.cantidad), l.costo == null ? 'Incompleta' : C.soles(l.cantidad * (l.precio - l.costo)), C.soles(l.cantidad * l.precio)]), lineas))
          .map((f) => f.map(comoSeLee));
        const t = await p.evaluar(() => {
          const tabla = document.querySelector('[data-rep-productos] table');
          const norma = (s) => s.replace(/\s+/g, ' ').trim();
          const ths = [...tabla.querySelectorAll('thead th')];
          return {
            titulos: ths.map((th) => norma(th.textContent)),
            vistos: ths.filter((th) => th.getClientRects().length > 0).length,
            filas: [...tabla.querySelectorAll('tbody tr')].map((tr) => [...tr.cells].map((c) => norma(c.innerText))),
            // Una barra o una columna de la parte en cualquier lugar de la tabla, se vea o no
            partes: tabla.querySelectorAll('.parte, .parte__pista, .parte__barra, .parte__pct, .col-parte, [style*="--parte"], progress, meter, [role="progressbar"], [role="meter"]').length,
            porcentajes: [...tabla.querySelectorAll('tbody tr')].filter((tr) => tr.textContent.includes('%')).length,
          };
        });
        const donde = `A ${ancho} px`;
        p.igual(t.titulos, ['Producto', 'Unidades', 'Ganancia aproximada', 'Lo cobrado'], `${donde}, cuatro columnas, con lo cobrado al final`);
        p.igual(t.vistos, 4, `${donde}, las cuatro se ven: no hay una columna escondida`);
        p.igual(t.filas, esperadas, `${donde}, las 40 filas dicen su nombre, sus unidades, su ganancia y lo cobrado, y nada más: ni bajo el nombre`);
        p.igual(t.partes, 0, `${donde}, ninguna barra ni columna de la parte`);
        p.igual(t.porcentajes, 0, `${donde}, ningún porcentaje en las filas`);
        await p.capturar(`mas-vendido-sin-parte-${ancho}`);
      }
      await p.ancho(1280);
    },
  },
  {
    nombre: 'Propuesta: con empate en unidades va primero el que cobró más',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-10', '08:00'), [['Huevo', 12]]);
      L.vender(en('2026-12-10', '09:00'), [['Gaseosa 500 ml', 12]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      p.igual((await productos(p)).map((f) => f.nombre), ['Gaseosa 500 ml', 'Huevo'], 'La gaseosa, que cobró S/ 30.00, va antes que el huevo, con S/ 7.20');
    },
  },
  {
    nombre: 'RF-REP-08: se puede ordenar por lo cobrado',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-10', '07:30'), [['Pan francés', 40], ['Huevo', 12]]);
      L.vender(en('2026-12-10', '08:00'), [['Gaseosa 500 ml', 12], ['Balón de gas 10 kg', 2]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      await elegir(p, 'orden', 'cobrado');
      p.igual((await productos(p)).map((f) => f.nombre), ['Balón de gas 10 kg', 'Gaseosa 500 ml', 'Pan francés', 'Huevo'], 'Balón, gaseosa, pan y huevo');
    },
  },
  {
    nombre: 'RF-REP-08: Semana y Mes cambian el período de la lista',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-10'), [['Pan francés', 10]]);
      L.vender(en('2026-12-08'), [['Gaseosa 500 ml', 5]]);
      L.vender(en('2026-12-02'), [['Huevo', 6]]);
      L.vender(en('2026-11-30'), [['Arroz 1 kg', 3]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      p.igual((await productos(p)).map((f) => f.nombre), ['Pan francés'], 'Hoy, solo lo de hoy');
      await elegir(p, 'periodo', 'semana');
      p.igual((await productos(p)).map((f) => f.nombre).sort(), ['Gaseosa 500 ml', 'Pan francés'], 'Semana suma del 7 al 10-dic');
      await elegir(p, 'periodo', 'mes');
      p.igual((await productos(p)).map((f) => f.nombre).sort(), ['Gaseosa 500 ml', 'Huevo', 'Pan francés'], 'Mes suma del 1 al 10-dic, sin lo del 30-nov');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «hay que hacer paginados en las tablas», y después «Sí, hazlo». Antes
       Lo más vendido dibujaba todos los productos vendidos en una sola tabla, por largos que fueran. Ahora, la barra
       de páginas de la base. Hasta la revisión independiente del 11-dic-2026 (parte 2, M4) su pie se quedaba y esta
       prueba pedía que sumara los 60, «4,230» unidades: en la página 2 se leía como el total de sus diez filas. Ahora
       pide lo mismo arriba de la tabla, en su cifra de un renglón, igual en las dos páginas, y que no haya pie. */
    nombre: 'Propuesta: con 60 productos vendidos, Lo más vendido va por páginas con la barra de la base («1 a 50 de 60 productos»), sin fila de total y con sus unidades arriba; la página sigue al abrir un producto y volver, y vuelve a la 1 al cambiar el orden o el período (EX-29)',
    async prueba(p) {
      const L = libro();
      const otros = Array.from({ length: 50 }, (_, i) => ({ id: `p-1${String(i).padStart(3, '0')}`, nombre: `Producto ${String(i + 1).padStart(2, '0')}`, precio: 100, costo: 50, categoria: 'Otros', codigo: null, estado: 'activo' }));
      L.d.productos.push(...otros);
      // Una venta de hoy con los 60: el primero, 100 unidades; cada uno, una menos que el anterior
      const lineas = L.d.productos.map((x, i) => ({ producto: x.id, nombre: x.nombre, cantidad: 100 - i, precio: x.precio, costo: x.costo }));
      const total = lineas.reduce((t, l) => t + l.cantidad * l.precio, 0);
      L.d.ventas.push({ id: 'v-000001', numero: 1, fecha: en('2026-12-10', '08:00'), turno: null, lineas, total, cobros: [{ medio: 'efectivo', monto: total }], recibido: null, vuelto: null, por: 'p1', estado: 'activo' });
      const ids = L.d.productos.map((x) => x.id);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      const barra = () => p.evaluar(() => {
        const b = document.querySelector('[data-rep-productos] .paginas');
        return b && {
          dice: b.querySelector('.paginas__cuantas').innerText.trim(),
          botones: [...b.querySelectorAll('button')].map((x) => [x.innerText.trim(), x.disabled, x.getBoundingClientRect().height >= 48]),
        };
      });
      p.igual((await productos(p)).map((f) => f.id), ids.slice(0, 50), 'La página 1: los 50 que más se vendieron');
      p.igual(await barra(), { dice: '1 a 50 de 60 productos', botones: [['Anterior', true, true], ['Siguiente', false, true]] }, 'La barra de la base, con sus botones de 48');
      const unidades = await p.evaluar(() => C.numero(4230));
      p.igual(await pie(p, '[data-rep-productos]'), null, 'Sin fila de total');
      p.igual(await totalArriba(p, '[data-rep-productos]'), { etiqueta: 'Unidades vendidas', valor: unidades, renglones: 1, antes: true, icono: false }, 'Arriba de la tabla, las unidades de los 60: 4,230');
      await p.tocar('Siguiente', '[data-rep-productos]');
      p.igual((await productos(p)).map((f) => f.id), ids.slice(50), '«Siguiente» trae los 10 que siguen');
      p.igual(await barra(), { dice: '51 a 60 de 60 productos', botones: [['Anterior', false, true], ['Siguiente', true, true]] });
      p.igual((await totalArriba(p, '[data-rep-productos]')).valor, unidades, 'En la página 2, la cifra sigue diciendo los 60, no los diez de la página');
      p.igual(await pie(p, '[data-rep-productos]'), null, 'Y tampoco hay pie');
      p.igual(await p.evaluar(() => [document.activeElement === document.querySelector('[data-rep-productos] table'), document.querySelector('[data-anuncio]').textContent]),
        [true, '51 a 60 de 60 productos'], 'El foco va a la tabla y el lector de pantalla oye la página');
      // Abrir un producto de la página 2 y volver: sigue en la página 2
      await p.tocar(`[data-rep-productos] tr[data-ruta="#productos/${ids[55]}"] td:nth-child(2)`);
      await p.esperar((r) => location.hash === r, `#productos/${ids[55]}`);
      await ir(p, '#reportes/mas-vendido');
      p.igual((await barra()).dice, '51 a 60 de 60 productos', 'Al volver, sigue en la página 2');
      // Otro orden vuelve a la página 1
      await elegir(p, 'orden', 'cobrado');
      p.igual((await barra()).dice, '1 a 50 de 60 productos', 'Con otro orden, vuelve a la página 1');
      // Otro período, también
      await p.tocar('Siguiente', '[data-rep-productos]');
      await elegir(p, 'periodo', 'semana');
      p.igual((await barra()).dice, '1 a 50 de 60 productos', 'Con otro período, vuelve a la página 1');
    },
  },
  {
    nombre: 'Propuesta: el nombre es el de hoy aunque se vendiera con otro',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-10', '08:00'), [['Gaseosa 500 ml', 4]]);
      L.producto('Gaseosa 500 ml').nombre = 'Gaseosa personal';
      L.vender(en('2026-12-10', '09:00'), [['Gaseosa 500 ml', 3]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      const filas = await productos(p);
      p.igual(filas.length, 1, 'Una sola fila');
      // Lo cobrado va en la cuarta columna desde el pedido del 11-dic-2026 sin la columna «Parte» (prueba 71); antes, en la quinta
      p.igual([filas[0].celdas[0], filas[0].celdas[1], filas[0].celdas[3]], ['Gaseosa personal', '7', 'S/ 17.50'], 'Con el nombre nuevo y las 7 unidades');
      p.igual(filas[0].celdas.length, 4, 'Y sin la parte de lo cobrado');
    },
  },
  {
    nombre: 'Propuesta: un producto desactivado que se vendió sigue en la lista',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-10'), [['Agua sin gas 625 ml', 2]]);
      L.producto('Agua sin gas 625 ml').estado = 'inactivo';
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      const f = await fila(p, 'Agua sin gas 625 ml');
      p.igual(f && f.celdas.slice(0, 2), ['Agua sin gas 625 ml', '2'], 'Sigue en la lista, con su nombre');
    },
  },
  {
    nombre: 'Propuesta: cada fila dice su ganancia aproximada en su columna',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-10', '08:00'), [['Arroz 1 kg', 6]]);
      L.vender(en('2026-12-10', '09:00'), [['Arroz 1 kg', 4]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      // Pedido de la persona del 11-dic-2026, «En lo más vendido me causa confusión la columna "parte"» (prueba 71):
      // antes la fila pedía también su parte, «100 %», entre la ganancia y lo cobrado
      p.igual(await celdas(p, '[data-rep-producto="p-0001"]'), ['Arroz 1 kg', '10', 'S/ 9.00', 'S/ 48.00'], 'La ganancia aproximada, S/ 9.00, y lo cobrado, S/ 48.00');
      p.igual(await p.evaluar(() => document.querySelector('[data-rep-producto="p-0001"]').closest('tr').dataset.ruta), '#productos/p-0001', 'La fila abre el producto');
    },
  },
  {
    nombre: 'RF-REP-01: la ganancia usa el costo congelado de cada línea, no el de hoy',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-10', '08:00'), [['Arroz 1 kg', 10]]);
      L.producto('Arroz 1 kg').costo = 410;
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      p.igual((await celdas(p, '[data-rep-producto="p-0001"]'))[2], 'S/ 9.00', 'La ganancia sigue en S/ 9.00');
      await ir(p, '#reportes/ventas');
      p.cierto((await texto(p, '[data-rep-ganancia]')).includes('S/ 9.00'), 'También en la tarjeta de la ganancia de Ventas');
    },
  },
  {
    nombre: 'RF-REP-01: si a una línea le falta el costo, la ganancia dice que está incompleta',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-10', '08:00'), [['Leche fresca 1 L', 4]]);
      L.producto('Leche fresca 1 L').costo = 440;
      L.vender(en('2026-12-10', '09:00'), [['Leche fresca 1 L', 6]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      p.igual((await celdas(p, '[data-rep-producto="p-0006"]'))[2], 'Incompleta', 'Su ganancia dice que está incompleta');
      // Revisión del 11-dic-2026, parte 2, M4: antes el pie decía «Incompleta». Ahora no hay pie, y Lo más vendido no
      // da ningún total de la ganancia: la ganancia del período está en la cifra de Ventas, que lo dice abajo
      p.igual(await pie(p, '[data-rep-productos]'), null, 'Sin pie: Lo más vendido no da un total de la ganancia');
      p.cierto(!/S\/ \d/.test((await totalArriba(p, '[data-rep-productos]')).valor), 'Su cifra de arriba son unidades, no una ganancia');
      await ir(p, '#reportes/ventas');
      const t = await texto(p, '[data-rep-ganancia]');
      // La tarjeta de Ventas da lo que sí se sabe, las 6 con costo a S/ 1.10, y junto a la cifra la insignia
      // «Incompleta» con su ícono: nunca como si fuera el total (EX-18)
      const valor = await p.evaluar(() => {
        const v = document.querySelector('[data-rep-ganancia] .cifra__valor');
        const i = v && v.querySelector('.insignia');
        return v ? { texto: v.textContent.replace(/\s+/g, ' ').trim(), insignia: i ? i.textContent.trim() : null, icono: !!(i && i.querySelector('svg')) } : null;
      });
      p.cierto(valor && valor.texto.includes('S/ 6.60'), 'La cifra es lo que se sabe, S/ 6.60: ' + JSON.stringify(valor));
      p.igual(valor.insignia, 'Incompleta', 'Junto a la cifra, la insignia «Incompleta»');
      p.cierto(valor.icono, 'La insignia lleva su ícono');
      /* Pedido de la persona del 11-dic-2026: «En reportes en los kpis de ventas los veo cargados», y después «Sí,
         acórtalas». Antes esta prueba pedía que la nota nombrara a la vista lo que no tiene costo («Sin contar Leche
         fresca 1 L: le falta el costo.»). Ahora la nota es un enlace corto, «Falta 1 costo», que lleva a Productos;
         sigue diciendo a qué le falta el costo, entero, a quien lo lee con lector de pantalla, y se ve en un renglón
         también en el celular. */
      const falta = await p.evaluar(() => {
        const a = document.querySelector('[data-rep-ganancia] .cifra__nota a');
        if (!a) return null;
        const visto = [...a.childNodes].filter((n) => !(n.nodeType === 1 && n.classList.contains('oculto'))).map((n) => n.textContent).join('').trim();
        return { ve: visto, oye: a.textContent.replace(/\s+/g, ' ').trim(), a: a.getAttribute('href') };
      });
      p.cierto(falta, 'La nota es un enlace: ' + t);
      /* Revisión independiente del 11-dic-2026, parte 2, B4: antes el enlace llevaba a Productos, tal como quedó la
         última vez (otra ficha, otra página, otra búsqueda), sin decir cuáles. Ahora lleva a Lo más vendido del mismo
         período, en su página 1, donde cada producto sin costo dice «Incompleta» en su fila. */
      p.igual([falta.ve, falta.a], ['Falta 1 costo', '#reportes/mas-vendido'], 'Dice «Falta 1 costo» y lleva a Lo más vendido');
      p.cierto(falta.oye.startsWith('Falta 1 costo') && falta.oye.includes('Leche fresca 1 L'), 'Y el lector de pantalla oye a qué le falta el costo: ' + falta.oye);
      // Con Semana elegida, Lo más vendido abre con Semana
      await elegir(p, 'periodo', 'semana');
      await p.tocar('[data-rep-ganancia] .cifra__nota a');
      await p.esperar(() => location.hash === '#reportes/mas-vendido' && !!document.querySelector('[data-rep-producto]'));
      p.cierto(await p.evaluar(() => document.querySelector('[data-rep-periodo] input[value="semana"]').checked), 'Lleva al mismo período: Semana');
      p.igual((await celdas(p, '[data-rep-producto="p-0006"]'))[2], 'Incompleta', 'Y ahí el producto sin costo dice «Incompleta» en su fila');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «En reportes en los kpis de ventas los veo cargados», y después «Sí,
       acórtalas». Cada cifra de la pestaña Ventas queda con su etiqueta, su número y un renglón: a 1280, las cuatro de
       la misma altura, en una fila; a 375, ninguna nota ni comparación pasa de un renglón. Con la ganancia incompleta
       por dos productos, la nota dice «Faltan 2 costos»; con la completa, «Cobrado sin el costo.» (decisión de la
       persona del 11-dic-2026, «Sí, aplícalas», con el texto más cercano que entra en un renglón). */
    nombre: 'Propuesta: las cifras de Ventas dicen su etiqueta, su número y un solo renglón: a 1280, de la misma altura y con sus notas a la misma altura; a 375, ninguna nota, comparación, insignia ni enlace pasa de un renglón; la ganancia completa dice «Cobrado sin el costo.» y la incompleta, «Faltan 2 costos» (EX-30)',
    async prueba(p) {
      // Con la caja abierta, una venta anulada, dos productos sin costo y con qué comparar
      const L = libro();
      const t = L.abrirCaja(en('2026-12-10', '08:00'));
      ventasDeHoy(L, t.id);
      L.vender(en('2026-12-10', '09:40'), [['Leche fresca 1 L', 2], ['Pan francés', 10, { costo: null }]], 'efectivo', t.id);
      const v = L.cobrar(en('2026-12-10', '09:45'), 500, 'efectivo', t.id);
      L.anular(v, en('2026-12-10', '09:50'), 'Se cobró dos veces', t.id);
      L.cobrar(en('2026-12-03', '09:00'), 9000);
      // Sin caja, todo con su costo y sin anuladas: la nota de la ganancia completa
      const B = libro();
      B.vender(en('2026-12-10', '08:00'), [['Arroz 1 kg', 3]]);
      B.vender(en('2026-12-03', '08:00'), [['Arroz 1 kg', 2]]);
      const leer = () => p.evaluar(() => {
        // Los renglones de lo que se ve (sin lo que solo oye el lector de pantalla): las alturas de sus letras, juntando
        // las que están a menos de 4 px, que son del mismo renglón
        const renglones = (el) => {
          const tops = [];
          const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode(); n; n = w.nextNode()) {
            if (n.parentElement.closest('.oculto') || !n.textContent.trim()) continue;
            const rango = document.createRange();
            rango.selectNodeContents(n);
            for (const x of rango.getClientRects()) if (x.width > 0) tops.push(x.top);
          }
          tops.sort((x, y) => x - y);
          return tops.filter((t, i) => i === 0 || t - tops[i - 1] > 4).length;
        };
        // Dónde empieza el texto de la nota (o de la comparación): la altura de su primera letra visible
        const arribaDelTexto = (el) => {
          const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode(); n; n = w.nextNode()) {
            if (n.parentElement.closest('.oculto') || !n.textContent.trim()) continue;
            const rango = document.createRange();
            rango.selectNodeContents(n);
            const x = [...rango.getClientRects()].find((q) => q.width > 0);
            if (x) return Math.round(x.top);
          }
          return null;
        };
        /* Revisión independiente del 11-dic-2026, parte 2, B3: antes se medían solo la nota y la comparación. Ahora se
           mide también la insignia «Incompleta» y el enlace «Ver la caja», y dónde empieza el texto de cada nota. */
        const medidas = '.cifra__nota, .comparacion > span:not(.oculto), .cifra__valor .insignia, a[href="#caja"]';
        return [...document.querySelectorAll('[data-reportes] .cifras > .tarjeta')].map((c) => {
          const r = c.getBoundingClientRect();
          const nota = c.querySelector('.cifra__nota, .comparacion');
          return {
            etiqueta: c.querySelector('.cifra__etiqueta').textContent.trim(),
            alto: Math.round(r.height),
            arriba: Math.round(r.top),
            renglones: [...c.querySelectorAll(medidas)].map(renglones),
            dice: [...c.querySelectorAll(medidas)].map((x) => `${x.textContent.trim()} (${Math.round(x.getBoundingClientRect().width)} de ${Math.round(c.clientWidth)})`),
            nota: nota ? arribaDelTexto(nota) : null,
            valor: Math.round(c.querySelector('.cifra__valor').getBoundingClientRect().height),
            ancho: Math.round(c.clientWidth),
          };
        });
      });
      // Con la caja, las cuatro llevan nota o comparación; sin caja y sin anuladas, Ventas no lleva ninguna
      for (const [datos, reglas, etiquetas, conNota] of [[L.d, undefined, ['Lo cobrado hoy', 'Ganancia aproximada', 'Ventas', 'Debe haber en la caja'], 4], [B.d, SIN_CAJA, ['Lo cobrado hoy', 'Ganancia aproximada', 'Ventas'], 2]]) {
        for (const ancho of [1280, 375]) {
          await p.ancho(ancho);
          await abrir(p, '#reportes/ventas', { datos, reglas });
          const r = await leer();
          p.igual(r.map((x) => x.etiqueta), etiquetas, `A ${ancho}, sus cifras`);
          p.igual(r.filter((x) => x.renglones.some((n) => n > 1)).map((x) => `${x.etiqueta}: ${x.renglones}, ${x.dice}`), [], `A ${ancho}, las notas o comparaciones de más de un renglón`);
          /* Decisión de la persona del 11-dic-2026, «Sí, aplícalas»: la nota de la ganancia completa deja «Venta menos
             costo.» por «Lo cobrado menos lo que costó.», si entra en un renglón a 375; si no, el texto más cercano que
             entre. A 375 la celda de la ganancia deja 139 px a su nota, y «Lo cobrado menos lo que costó.» mide 202;
             «Cobrado menos lo que costó.», 185, y «Cobrado menos costo.», 143. Queda «Cobrado sin el costo.», 134: dice
             «cobrado», como la cifra de al lado. La medida de arriba pide el renglón. Antes esta prueba no pedía el
             texto. */
          if (datos === B.d) p.igual(comoSeLee(await texto(p, '[data-rep-ganancia] .cifra__nota')), 'Cobrado sin el costo.', `A ${ancho}, la nota de la ganancia completa`);
          if (ancho === 1280) {
            p.igual(new Set(r.map((x) => x.arriba)).size, 1, `A 1280, todas en una fila: ${JSON.stringify(r)}`);
            p.igual(new Set(r.map((x) => x.alto)).size, 1, `A 1280, todas de la misma altura: ${JSON.stringify(r)}`);
            // B3: las notas de una fila empiezan a la misma altura (antes, a tres: 393, 406 y 414)
            const notas = r.filter((x) => x.nota != null).map((x) => x.nota);
            p.cierto(notas.length === conNota && Math.max(...notas) - Math.min(...notas) <= 1, `A 1280, las notas empiezan a la misma altura: ${JSON.stringify(r.map((x) => [x.etiqueta, x.nota, x.valor, x.ancho, x.dice]))}`);
          }
        }
      }
      await p.ancho(1280);
      await abrir(p, '#reportes/ventas', { datos: L.d });
      const falta = await p.evaluar(() => {
        const a = document.querySelector('[data-rep-ganancia] .cifra__nota a');
        return a && { ve: [...a.childNodes].filter((n) => !(n.nodeType === 1 && n.classList.contains('oculto'))).map((n) => n.textContent).join('').trim(), oye: a.textContent.replace(/\s+/g, ' ').trim(), a: a.getAttribute('href') };
      });
      // B4: antes llevaba a Productos (#productos), sin decir cuáles; ahora a Lo más vendido del mismo período
      p.igual(falta && [falta.ve, falta.a], ['Faltan 2 costos', '#reportes/mas-vendido'], 'Con dos productos sin costo, «Faltan 2 costos», a Lo más vendido');
      p.cierto(falta.oye.includes('Leche fresca 1 L') && falta.oye.includes('Pan francés'), 'Y el lector de pantalla oye cuáles: ' + falta.oye);
    },
  },
  {
    nombre: 'RF-REP-08: lo anulado se resta el día del reverso, no el de la venta',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-07', '10:00'), [['Gaseosa 500 ml', 3]]);
      const dos = L.vender(en('2026-12-07', '11:00'), [['Gaseosa 500 ml', 2]]);
      L.vender(en('2026-12-10', '08:00'), [['Gaseosa 500 ml', 12]]);
      L.anular(dos, en('2026-12-10', '09:00'));
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      // Lo cobrado va en la cuarta columna desde el pedido del 11-dic-2026 sin la columna «Parte» (prueba 71); antes, en la quinta
      let f = await fila(p, 'Gaseosa 500 ml');
      p.igual([f.celdas[1], f.celdas[3]], ['10', 'S/ 25.00'], 'Hoy dice 10 y S/ 25.00');
      await elegir(p, 'periodo', 'semana');
      f = await fila(p, 'Gaseosa 500 ml');
      p.igual([f.celdas[1], f.celdas[3]], ['15', 'S/ 37.50'], 'Semana dice 15 y S/ 37.50');
    },
  },
  {
    nombre: 'RF-REP-01: la ganancia de lo anulado sale el día del reverso',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-07', '10:00'), [['Gaseosa 500 ml', 3]]);
      const dos = L.vender(en('2026-12-07', '11:00'), [['Gaseosa 500 ml', 2]]);
      L.vender(en('2026-12-10', '08:00'), [['Gaseosa 500 ml', 12]]);
      L.anular(dos, en('2026-12-10', '09:00'));
      // El costo de hoy es otro: la ganancia usa el congelado de cada línea
      L.producto('Gaseosa 500 ml').costo = 200;
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      p.igual((await celdas(p, '[data-rep-producto="p-0007"]'))[2], 'S/ 8.00', 'La ganancia de Hoy es S/ 8.00');
      await ir(p, '#reportes/ventas');
      p.cierto((await texto(p, '[data-rep-ganancia] .cifra')).includes('S/ 8.00'), 'También en Ventas');
    },
  },
  {
    nombre: 'RF-REP-08: un producto con todo anulado no aparece',
    async prueba(p) {
      const L = libro();
      const v = L.vender(en('2026-12-10', '08:00'), [['Aceite vegetal 1 L', 1]]);
      L.anular(v, en('2026-12-10', '08:30'));
      L.vender(en('2026-12-10', '09:00'), [['Pan francés', 5]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      for (const periodo of PERIODOS) {
        await elegir(p, 'periodo', periodo);
        p.igual((await productos(p)).map((f) => f.nombre), ['Pan francés'], `Con ${periodo}, el aceite no sale`);
      }
    },
  },
  {
    nombre: 'RF-REP-08: un producto que en el período no suma ninguna unidad no aparece',
    async prueba(p) {
      const L = libro();
      const v = L.vender(en('2026-11-30', '10:00'), [['Aceite vegetal 1 L', 1]]);
      L.anular(v, en('2026-12-10', '08:30'));
      L.vender(en('2026-12-10', '09:00'), [['Gaseosa 500 ml', 5]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      for (const periodo of PERIODOS) {
        await elegir(p, 'periodo', periodo);
        const filas = await productos(p);
        p.igual(filas.map((f) => f.nombre), ['Gaseosa 500 ml'], `Con ${periodo}, el aceite no sale`);
        p.cierto(filas.every((f) => /^\d+$/.test(f.celdas[1]) && Number(f.celdas[1]) > 0), 'Nunca con unidades negativas');
      }
      await ir(p, '#reportes/ventas');
      await elegir(p, 'periodo', 'hoy');
      p.cierto((await cifra(p)).includes('S/ 2.00'), 'Ventas sí resta hoy lo devuelto: S/ 12.50 menos S/ 10.50');
    },
  },
  {
    nombre: 'Propuesta: sin ventas en el período, la lista lo dice sin ceros',
    async prueba(p) {
      const L = libro();
      L.vender(en('2026-12-09'), [['Pan francés', 5]]);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      const t = await texto(p, '[data-rep-productos]');
      p.cierto(/todavía no hay ventas/i.test(t), 'Dice que todavía no hay ventas en ese período: ' + t);
      p.cierto(!/\b0\b|S\/ 0\.00/.test(t), 'Ningún cero: ' + t);
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-rep-producto]').length), 0, 'Sin filas vacías');
      const accion = await p.evaluar(() => {
        const a = document.querySelector('[data-rep-productos] a.btn');
        return a ? { texto: a.textContent.trim(), href: a.getAttribute('href') } : null;
      });
      p.cierto(accion && accion.texto === 'Vender' && accion.href === '#vender', 'Ofrece «Vender»: ' + JSON.stringify(accion));
    },
  },

  // ---------- En las tres pestañas
  {
    nombre: 'Propuesta: ninguna tarjeta de Reportes tiene más de una cifra',
    async prueba(p) {
      await abrir(p, '#reportes/ventas');
      for (const pestana of PESTANAS) {
        await ir(p, `#reportes/${pestana}`);
        for (const periodo of PERIODOS) {
          await elegir(p, 'periodo', periodo);
          const malas = await p.evaluar(() => [...document.querySelectorAll('[data-reportes] .tarjeta')]
            .filter((t) => t.querySelectorAll('.cifra').length > 1).map((t) => t.textContent.replace(/\s+/g, ' ').slice(0, 80)));
          p.igual(malas, [], `En ${pestana} con ${periodo}, cada tarjeta tiene a lo sumo una .cifra`);
          const enComparacion = await p.evaluar(() => document.querySelectorAll('[data-reportes] .comparacion.cifra, [data-reportes] .comparacion .cifra').length);
          p.igual(enComparacion, 0, 'La comparación no es una cifra');
          const sueltas = await p.evaluar(() => [...document.querySelectorAll('[data-reportes] .cifra')].filter((c) => !c.closest('.tarjeta')).length);
          p.igual(sueltas, 0, 'Cada cifra vive en su tarjeta');
        }
      }
    },
  },
  {
    nombre: 'Propuesta: las cifras de arriba van en una franja, cada una en su tarjeta con su etiqueta, todas del mismo alto',
    async prueba(p) {
      const franja = () => p.evaluar(() => {
        const f = [...document.querySelectorAll('[data-reportes] .cifras')];
        const tarjetas = f.length ? [...f[0].children] : [];
        const caja = f.length ? f[0].getBoundingClientRect() : null;
        return {
          franjas: f.length,
          tarjetas: tarjetas.map((t) => {
            const r = t.getBoundingClientRect();
            return { tarjeta: t.classList.contains('tarjeta'), cifras: t.querySelectorAll('.cifra').length, etiquetas: t.querySelectorAll('.cifra__etiqueta').length, arriba: Math.round(r.top), alto: Math.round(r.height), ancho: Math.round(r.width) };
          }),
          ancho: caja ? Math.round(caja.width) : 0,
        };
      });
      for (const [reglas, cuantas, donde] of [[undefined, 4, 'Ventas, con la caja abierta'], [SIN_CAJA, 3, 'Ventas, sin la caja']]) {
        await abrir(p, '#reportes/ventas', { reglas });
        const f = await franja();
        p.igual(f.franjas, 1, `${donde}: una sola franja`);
        p.igual(f.tarjetas.length, cuantas, `${donde}: ${cuantas} cifras en fila`);
        p.cierto(f.tarjetas.every((t) => t.tarjeta && t.cifras === 1 && t.etiquetas === 1), `${donde}: cada una en su tarjeta, con una cifra y su etiqueta (EX-21)`);
        p.cierto(f.tarjetas.every((t) => t.arriba === f.tarjetas[0].arriba && t.alto === f.tarjetas[0].alto), `${donde}: en una fila y del mismo alto: ${JSON.stringify(f.tarjetas)}`);
      }
      // En Compras, lo que compró y gastó, lo de compras y lo de gastos: la tarjeta ya no queda sola, estirada
      await ir(p, '#reportes/compras');
      await elegir(p, 'periodo', 'mes');
      const c = await franja();
      p.igual(c.tarjetas.length, 3, 'Compras: tres cifras en fila');
      p.cierto(c.tarjetas.every((t) => t.ancho < c.ancho / 2), 'Compras: ninguna tarjeta se estira a todo el ancho: ' + JSON.stringify(c.tarjetas.map((t) => t.ancho)));
      const etiquetas = await p.evaluar(() => [...document.querySelectorAll('[data-reportes] .cifras .cifra__etiqueta')].map((e) => e.textContent.trim()));
      p.igual(etiquetas, ['Lo que compró y gastó este mes', 'Compras', 'Gastos'], 'Compras: lo que compró y gastó, y aparte cada tipo');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «Y si son necesarios los iconos en los kpis?», y después «Sí, quítalos»:
       la etiqueta ya dice qué es cada cifra, el ícono ocupaba lugar en el celular y la referencia no lo usa. Antes esta
       prueba pedía en cada cifra de la franja su ícono en mosaico, sin texto ni aria-label, con el tono de lo que
       cuenta (verde lo que entra, amarillo lo que sale, azul lo demás) y lejos del ámbar, en claro y en oscuro. Ahora
       pide que ninguna cifra lleve ícono, con la caja apagada, cerrada y abierta, en Ventas y en Compras (la flecha de
       la comparación no es un ícono de la cifra: es parte de su frase), y que cada medio de cobro siga con el suyo. */
    nombre: 'Propuesta: ninguna cifra de la franja lleva ícono (la etiqueta dice qué es), y cada medio de cobro lleva su ícono (EX-30)',
    async prueba(p) {
      const L = libro();
      ventasDeHoy(L);
      comprasDelMes(L);
      // Con la caja prendida, cerrada (L) y abierta desde hoy a las 8:00
      const A = libro();
      const turno = A.abrirCaja(en('2026-12-10', '08:00'));
      ventasDeHoy(A, turno.id);
      const casos = [['#reportes/ventas', SIN_CAJA, 3, L.d], ['#reportes/compras', SIN_CAJA, 3, L.d], ['#reportes/ventas', undefined, 4, L.d], ['#reportes/ventas', undefined, 4, A.d]];
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        for (const [ruta, reglas, cuantas, datos] of casos) {
          await abrir(p, ruta, { datos, reglas });
          const iconos = await p.evaluar(() => [...document.querySelectorAll('[data-reportes] .cifras > .tarjeta')].map((t) => [
            t.querySelector('.cifra__etiqueta').textContent.trim(),
            t.querySelectorAll('.icono-mosaico').length + [...t.querySelectorAll('svg')].filter((x) => !x.closest('.comparacion, .insignia')).length,
          ]));
          p.igual(iconos.length, cuantas, `En ${tema}, ${ruta}: ${cuantas} cifras`);
          p.igual(iconos.filter(([, n]) => n > 0), [], `En ${tema}, ${ruta}: las cifras que llevan ícono`);
        }
      }
      await p.tema('claro');
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      // El ícono de la base, sin mosaico (prueba 64): aquí basta que esté delante del nombre
      const medios = await p.evaluar(() => [...document.querySelectorAll('[data-rep-medios] tbody tr')].map((tr) => !!tr.cells[0].querySelector('.con-icono svg[aria-hidden="true"]')));
      p.cierto(medios.length > 0 && medios.every(Boolean), 'Cada medio de cobro lleva su ícono delante del nombre');
    },
  },
  {
    nombre: 'Propuesta: el gráfico de los siete días lleva eje con líneas de guía, la fecha de cada día y el mejor día, sin cifras',
    async prueba(p) {
      const L = libro();
      [['04', 10000], ['05', 50000], ['07', 20000], ['09', 30000], ['10', 40000]].forEach(([dia, c]) => L.cobrar(en(`2026-12-${dia}`), c));
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const g = await p.evaluar(() => {
        const t = document.querySelector('[data-rep-barras]');
        const guias = [...t.querySelectorAll('.barras__guias > *')].map((x) => Math.round(x.getBoundingClientRect().top));
        const eje = [...t.querySelectorAll('.barras__eje > *')].map((x) => x.textContent.trim());
        const fechas = [...t.querySelectorAll('.barras__dia')].map((b) => {
          const f = b.querySelector('.barras__fecha');
          return f && getComputedStyle(f).display !== 'none' ? f.textContent.trim() : null;
        });
        return { guias, eje, fechas, texto: t.textContent, resumen: t.querySelector('.barras__cuando').textContent.trim() };
      });
      p.igual(g.guias.length, 5, 'Cinco líneas de guía, del cero al tope');
      p.igual(new Set(g.guias).size, 5, 'Cada una a su altura');
      p.igual(g.eje, ['0', '200', '400', '600', '800'], 'El eje, en soles redondos y sin el símbolo: el gráfico no escribe sus cifras');
      const esperadas = await p.evaluar((dias) => dias.map((d) => C.fecha(d)), [4, 5, 6, 7, 8, 9].map((d) => Date.parse(`2026-12-${String(d).padStart(2, '0')}T12:00:00-05:00`)));
      p.igual(g.fechas, [...esperadas, null], 'Debajo de cada barra, su fecha como la escribe C.fecha; hoy dice «Hoy» arriba');
      p.igual(esperadas.at(-1), 'Ayer', 'Ayer se escribe «Ayer» (EX-19)');
      const sabado = await p.evaluar((ms) => C.fecha(ms), en('2026-12-05'));
      p.cierto(g.resumen.includes(`El mejor día fue el sábado ${sabado}`), 'Dice cuál fue el mejor día: ' + g.resumen);
      p.cierto(!/S\/|\d+\.\d\d/.test(g.texto), 'Ninguna cifra antes de tocar una barra (RF-REP-04): ' + g.texto);
      await p.ancho(375);
      const celular = await p.evaluar(() => [...document.querySelectorAll('[data-rep-barras] .barras__nombre')].map((n) => n.innerText.replace(/\s+/g, ' ').trim()));
      p.cierto(celular.every((n) => !/\d/.test(n)) && celular.at(-1) === 'Hoy', 'En el celular, solo el día de la semana y «Hoy»: ' + celular.join(', '));
      await p.ancho(1280);
    },
  },
  {
    nombre: 'Propuesta: «Ver como tabla» muestra los siete días en una tabla, solo cuando se abre',
    async prueba(p) {
      const L = libro();
      [['04', 10000], ['05', 50000], ['07', 20000], ['09', 30000], ['10', 40000]].forEach(([dia, c]) => L.cobrar(en(`2026-12-${dia}`), c));
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      p.cierto(!(await p.evaluar(() => !!document.querySelector('[data-rep-barras] table'))), 'Cerrada, no dibuja ninguna tabla');
      const boton = await p.evaluar(() => {
        const s = document.querySelector('[data-rep-barras] details summary');
        return s ? { texto: s.textContent.trim(), alto: s.getBoundingClientRect().height } : null;
      });
      p.cierto(boton && boton.texto === 'Ver como tabla', 'Dice «Ver como tabla»: ' + JSON.stringify(boton));
      p.cierto(boton.alto >= 48, 'Mide 48 px de alto (EX-18): ' + boton.alto);
      await p.tocar('[data-rep-barras] details summary');
      await p.esperar(() => !!document.querySelector('[data-rep-barras] table'));
      const t = await p.evaluar(() => {
        const tabla = document.querySelector('[data-rep-barras] table');
        const filas = (s) => [...tabla.querySelectorAll(s)].map((tr) => [...tr.cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim()));
        return { deC: tabla.matches('.tabla') && !!tabla.closest('.tabla-caja'), titulos: filas('thead tr')[0], cuerpo: filas('tbody tr'), pie: filas('tfoot tr')[0] };
      });
      const fecha = (d) => p.evaluar((ms) => C.fecha(ms), en(`2026-12-${d}`));
      p.cierto(t.deC, 'Es una tabla de C.tabla (EX-29)');
      p.igual(t.titulos, ['Fecha', 'Lo cobrado'], 'Con sus encabezados');
      p.igual(t.cuerpo, [
        ['Hoy', 'S/ 400.00'], ['Ayer', 'S/ 300.00'], [await fecha('08'), '—'], [await fecha('07'), 'S/ 200.00'],
        [await fecha('06'), '—'], [await fecha('05'), 'S/ 500.00'], [await fecha('04'), 'S/ 100.00'],
      ], 'Un día por fila, del más nuevo al más viejo; sin ventas, «—»');
      p.igual(t.pie, ['Total', 'S/ 1,500.00'], 'Al pie, el total de los siete días');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «En lo más vendido me causa confusión la columna "parte"». Antes esta prueba
       se llamaba «Cómo le pagaron, Por categoría y Lo más vendido dicen la parte de cada fila…» y pedía la columna en
       Compras y en Lo más vendido. Ahora la pide solo en Por categoría, donde son pocas filas y se lee (Mercadería,
       80 %), y pide que Lo más vendido no tenga ninguna parte, ni columna ni bajo el nombre (prueba 71). */
    nombre: 'Propuesta: Por categoría dice la parte de cada fila con su barra, y en el celular bajo el nombre; Cómo le pagaron y Lo más vendido no la llevan',
    async prueba(p) {
      const L = libro();
      ventasDeHoy(L);
      comprasDelMes(L);
      L.vender(en('2026-12-10', '09:10'), [['Pan francés', 10]]);
      const leer = () => p.evaluar(() => [...document.querySelectorAll('[data-reportes] table')].filter((t) => t.querySelector('th.col-parte')).map((t) => ({
        tabla: t.getAttribute('aria-label'),
        columna: t.querySelector('th.col-parte').getClientRects().length > 0,
        filas: [...t.querySelectorAll('tbody tr')].map((tr) => {
          // Se ve si ocupa lugar en la pantalla: lo que esconde su celda tampoco cuenta
          const visibles = [...tr.querySelectorAll('.parte')].filter((x) => x.getClientRects().length > 0);
          const v = visibles[0];
          if (!v) return null;
          const pista = v.querySelector('.parte__pista').getBoundingClientRect().width;
          return { enNombre: !!v.closest('td:first-child'), barra: pista ? v.querySelector('.parte__barra').getBoundingClientRect().width / pista : null, texto: v.textContent.trim(), cuantas: visibles.length };
        }).filter(Boolean),
      })));
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        for (const pestana of PESTANAS) {
          await abrir(p, `#reportes/${pestana}`, { datos: L.d, reglas: SIN_CAJA });
          if (pestana === 'compras') await elegir(p, 'periodo', 'mes');
          const tablas = await leer();
          /* Revisión independiente del 11-dic-2026, parte 2, M6: «Cómo le pagaron» es ahora la pieza de la base
             (C.tablaPorMedio), sin la columna «Parte» (queda propuesto agregársela en la base). Antes esta prueba
             pedía la columna también en la pestaña Ventas; ahora, en Compras, con la misma fuerza, y que la de Ventas
             sea la de la base (prueba 14). Desde el pedido del 11-dic-2026 sobre Lo más vendido, tampoco allí. */
          const esperadas = pestana === 'compras' ? 1 : 0;
          p.igual(tablas.length, esperadas, `${pestana} a ${ancho} px: ${esperadas} tabla con la columna «Parte»`);
          if (!esperadas) {
            const sueltas = await p.evaluar(() => document.querySelectorAll('[data-reportes] .parte, [data-reportes] .col-parte').length);
            p.igual(sueltas, 0, `${pestana} a ${ancho} px: ninguna parte, ni en una columna ni bajo un nombre`);
          }
          for (const t of tablas) {
            p.igual(t.columna, ancho === 1280, `${t.tabla}: a ${ancho} px la columna «Parte» ${ancho === 1280 ? 'se ve' : 'se esconde'}`);
            p.cierto(t.filas.length > 0 && t.filas.every((f) => f.cuantas === 1 && f.enNombre === (ancho === 375)), `${t.tabla}: una sola parte por fila, ${ancho === 375 ? 'bajo el nombre' : 'en su columna'}`);
            for (const f of t.filas) {
              const n = Number(f.texto.replace(/[^\d]/g, '')) / 100;
              p.cierto(Math.abs(f.barra - n) < 0.02, `${t.tabla}: la barra mide lo que dice su porcentaje (${f.texto}, ${f.barra.toFixed(2)})`);
            }
          }
        }
      }
      await p.ancho(1280);
    },
  },
  {
    nombre: 'Propuesta: en el celular, Exportar todo va al lado del título, las píldoras ocupan el ancho y cada nota se separa de su tabla',
    async prueba(p) {
      const L = libro();
      ventasDeHoy(L);
      const lunes = L.cobrar(en('2026-12-07', '11:00'), 2000, 'plin');
      L.anular(lunes, en('2026-12-10', '09:45'));
      await p.ancho(375);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const m = await p.evaluar(() => {
        const b = document.querySelector('[data-rep-exportar]').getBoundingClientRect();
        const h1 = document.querySelector('[data-reportes] h1').getBoundingClientRect();
        const pagina = document.querySelector('[data-reportes]').getBoundingClientRect();
        const pildoras = document.querySelector('[data-rep-periodo] .pildoras').getBoundingClientRect();
        const s = document.querySelector('[data-rep-anulaciones]');
        const tabla = s.querySelector('.tabla-caja').getBoundingClientRect();
        const nota = s.querySelector('.seccion__nota').getBoundingClientRect();
        return {
          boton: Math.round(b.width), alto: Math.round(b.height), pagina: Math.round(pagina.width),
          centro: Math.abs((b.top + b.bottom) / 2 - (h1.top + h1.bottom) / 2), pildoras: Math.round(pildoras.width), nota: Math.round(nota.top - tabla.bottom),
        };
      });
      p.cierto(m.boton < m.pagina * 0.6, `«Exportar todo» no ocupa todo el ancho: ${m.boton} de ${m.pagina} px`);
      p.cierto(m.centro < 12, 'Va al lado del título, en la misma fila');
      p.cierto(m.alto >= 48, 'Y mide 48 px de alto');
      p.cierto(Math.abs(m.pildoras - m.pagina) <= 1, `Hoy, Semana y Mes ocupan el ancho: ${m.pildoras} de ${m.pagina} px`);
      p.cierto(m.nota >= 8, `La nota de las anulaciones se separa de su tabla: ${m.nota} px`);
      await p.ancho(1280);
    },
  },
  {
    nombre: 'Propuesta: los importes y los datos que faltan salen del formateador',
    async prueba(p) {
      await abrir(p, '#reportes/ventas', { datos: 'cero' });
      for (const pestana of PESTANAS) {
        await ir(p, `#reportes/${pestana}`);
        for (const periodo of PERIODOS) {
          await elegir(p, 'periodo', periodo);
          const t = await texto(p, '[data-reportes]');
          p.cierto(!t.includes('S/ 0.00'), `Sin datos, ${pestana} con ${periodo} no dice S/ 0.00: ${t}`);
        }
      }
      /* Revisión del 11-dic-2026, parte 4 (el visor), M10: sin ventas, la pestaña Ventas empieza por su mensaje y ya no
         dibuja cifras con «—» (prueba 69). Antes esta prueba miraba el «—» de la cifra de Ventas; ahora, el de Compras,
         que sigue diciendo «—» sin datos (prueba 27), con la misma fuerza. */
      await ir(p, '#reportes/compras');
      const nada = await p.evaluar(() => {
        const n = document.querySelector('[data-rep-cifra] .nada');
        return n ? { texto: n.textContent, color: getComputedStyle(n).color, apagado: getComputedStyle(document.querySelector('.texto-suave') || n).color } : null;
      });
      p.cierto(nada && nada.texto === '—', 'Lo que falta es «—»');
      // Con los datos de ejemplo, cada importe se lee como «S/ 1,284.50»
      await abrir(p, '#reportes/ventas');
      for (const pestana of PESTANAS) {
        await ir(p, `#reportes/${pestana}`);
        await elegir(p, 'periodo', 'mes');
        const montos = await p.evaluar(() => (document.querySelector('[data-reportes]').innerText.match(/S\/\s?\d[\d,]*(?:\.\d+)?/g) || []));
        p.cierto(montos.length > 0, `${pestana} muestra importes`);
        const mal = montos.filter((m) => !/^S\/ \d{1,3}(,\d{3})*\.\d{2}$/.test(m));
        p.igual(mal, [], `En ${pestana}, todo importe se lee como «S/ 1,284.50»`);
      }
    },
  },
  {
    nombre: 'Propuesta: Reportes no escribe en ninguna colección',
    async prueba(p) {
      await abrir(p, '#reportes/ventas');
      const antes = {};
      for (const c of COLECCIONES) antes[c] = await p.coleccion(c);
      for (const pestana of PESTANAS) {
        await ir(p, `#reportes/${pestana}`);
        for (const periodo of PERIODOS) {
          await elegir(p, 'periodo', periodo);
          await p.evaluar(() => {
            const b = document.querySelector('[data-rep-categoria], [data-rep-barras] .barras__dia');
            if (b) b.click();
          });
        }
      }
      for (const c of COLECCIONES) p.igual(await p.coleccion(c), antes[c], `«${c}» queda igual`);
    },
  },
  {
    nombre: 'Propuesta: Reportes no habla de stock',
    async prueba(p) {
      await abrir(p, '#reportes/ventas');
      for (const pestana of PESTANAS) {
        await ir(p, `#reportes/${pestana}`);
        for (const periodo of PERIODOS) {
          await elegir(p, 'periodo', periodo);
          const t = (await texto(p, '[data-reportes]')).toLowerCase();
          p.cierto(!/stock|inventario|existencias|agotad/.test(t), `${pestana} con ${periodo} no habla de stock`);
        }
      }
    },
  },
  {
    nombre: 'Propuesta: con los 60 días de ejemplo, cada pestaña y cada píldora responden en 200 ms o menos',
    async prueba(p) {
      await abrir(p, '#reportes/ventas');
      const n = (await p.coleccion('ventas')).length;
      p.cierto(n > 100, `Con los datos de ejemplo, que traen ${n} ventas`);
      for (const pestana of PESTANAS) {
        // Lo que tarda en dibujarse la pestaña entera, con sus cuentas
        const ms = await p.evaluar((r) => {
          const t0 = performance.now();
          history.replaceState(null, '', r);
          C.repintar();
          return document.querySelector('[data-rep-cifra], [data-rep-productos]') ? performance.now() - t0 : Infinity;
        }, `#reportes/${pestana}`);
        p.cierto(ms <= 200, `La pestaña ${pestana} responde en ${Math.round(ms)} ms`);
        for (const periodo of ['mes', 'semana', 'hoy']) {
          const t = await p.evaluar((v) => {
            const t0 = performance.now();
            document.querySelector(`[data-rep-periodo] input[value="${v}"]`).click();
            return performance.now() - t0;
          }, periodo);
          p.cierto(t <= 200, `En ${pestana}, la píldora ${periodo} responde en ${Math.round(t)} ms`);
        }
      }
    },
  },

  // ---------- Las tablas (EX-29)
  {
    /* Revisión independiente del 11-dic-2026, parte 2, M4: antes esta prueba pedía fila de total en toda tabla de
       Reportes, también en las que van por páginas, donde en la página 2 se leía como el total de esa página. Pedido de
       la persona: «Que tan necesario es ese total al final, ya que en los kpis está, y hay que hacer paginados en las
       tablas», y después «Sí, hazlo». Ahora pide, con la misma fuerza, el total al pie en las tablas completas y cortas
       (Cómo le pagaron, Por día, Por categoría, Ver como tabla) y, en las que van por páginas (Lo más vendido,
       Anulaciones y los registros de una categoría), ninguna fila de total y su total arriba de la tabla, en su cifra.
       La última columna de «Cómo le pagaron» es la de la pieza de la base (M6). */
    nombre: 'Propuesta: el detalle de cada pestaña es una tabla con encabezados, los importes a la derecha y el principal al final; el total va al pie en las tablas completas y, en las que van por páginas, arriba, en su cifra',
    async prueba(p) {
      await abrir(p, '#reportes/ventas');
      p.igual(await p.evaluar(() => document.body.dataset.lista), 'si', 'Reportes se registra con lista: true');
      const deLaBase = (await columnasDeLaBase(p)).at(-1);
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        for (const pestana of PESTANAS) {
          await ir(p, `#reportes/${pestana}`);
          if (pestana === 'compras') await p.evaluar(() => document.querySelector('[data-rep-categoria]').click());
          for (const periodo of PERIODOS) {
            await elegir(p, 'periodo', periodo);
            const malas = await p.evaluar((importes) => [...document.querySelectorAll('[data-reportes] table')].flatMap((t) => {
              const ths = [...t.querySelectorAll('thead th')];
              const nombre = t.getAttribute('aria-label') || '(sin nombre)';
              const mal = [];
              if (!t.matches('.tabla') || !t.closest('.tabla-caja')) mal.push(`${nombre}: no es de C.tabla`);
              if (!ths.length || ths.some((th) => !th.textContent.trim())) mal.push(`${nombre}: le falta un encabezado`);
              for (const tr of t.querySelectorAll('tbody tr, tfoot tr')) {
                if (tr.cells.length !== ths.length) mal.push(`${nombre}: una fila no tiene una celda por columna`);
                [...tr.cells].forEach((c, i) => {
                  if (/S\//.test(c.textContent) && !(c.classList.contains('der') && ths[i].classList.contains('der'))) mal.push(`${nombre}: «${ths[i].textContent}» no va a la derecha`);
                });
              }
              const conPaginas = !!t.closest('[data-rep-productos], [data-rep-anulaciones], [data-rep-registros]');
              if (conPaginas) {
                const seccion = t.closest('.seccion');
                const total = seccion && seccion.querySelector('[data-rep-total]');
                if (t.querySelector('tfoot')) mal.push(`${nombre}: va por páginas y lleva fila de total`);
                if (!total || !total.querySelector('.cifra__valor')?.textContent.trim()) mal.push(`${nombre}: va por páginas y le falta su total arriba`);
                else if (!(total.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)) mal.push(`${nombre}: su total no va arriba de la tabla`);
              } else if (!t.querySelector('tfoot')) mal.push(`${nombre}: le falta el total al pie`);
              // En el celular la última columna queda fija: tiene que ser el importe principal
              const ultima = ths.length ? ths[ths.length - 1].textContent.trim() : '';
              if (!importes.includes(ultima)) mal.push(`${nombre}: la última columna es «${ultima}», no el importe principal`);
              return mal;
            }), ['Lo cobrado', 'Lo pagado', 'Devuelto', 'Monto', deLaBase]);
            p.igual(malas, [], `${pestana} con ${periodo}, a ${ancho} px`);
            p.cierto(!(await p.evaluar(() => !!document.querySelector('[data-reportes] .separador-dia, [data-reportes] .lista, [data-reportes] .fila'))), 'Sin filas sueltas ni días como títulos de grupo');
          }
        }
      }
      await p.ancho(1280);
    },
  },
  {
    nombre: 'RF-REP-02: con Semana y Mes, la tabla por día dice lo cobrado de cada día, con lo anulado el día en que se anuló',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-07', '10:00'), 10000);
      const otra = L.cobrar(en('2026-12-07', '11:00'), 5000, 'yape');
      L.cobrar(en('2026-12-09', '10:00'), 3000);
      L.anular(otra, en('2026-12-09', '12:00'));
      L.cobrar(en('2026-12-10', '09:00'), 2000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      p.cierto(!(await p.evaluar(() => !!document.querySelector('[data-rep-dias]'))), 'Con Hoy no hace falta: es la cifra de arriba');
      await elegir(p, 'periodo', 'semana');
      const filas = await p.evaluar(() => [...document.querySelectorAll('[data-rep-dias] tbody tr')].map((tr) => [...tr.cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim())));
      const lunes = await p.evaluar((ms) => C.fecha(ms), en('2026-12-07', '00:00'));
      p.igual(filas, [
        ['Hoy', '1', 'S/ 20.00'],
        ['Ayer', '1', '−S/ 20.00 Anuló S/ 50.00'],
        [lunes, '2', 'S/ 150.00'],
      ], 'Un día por fila, del más nuevo al más viejo; el martes sin nada no sale');
      p.igual(lunes, '07/12/2026', 'La fecha va como la da C.fecha (EX-19)');
      p.igual(await pie(p, '[data-rep-dias]'), ['Total', '4', 'S/ 150.00 Anuló S/ 50.00'], 'Al pie, lo mismo que la cifra');
      p.cierto((await cifra(p)).includes('S/ 150.00'), 'La cifra de la semana');
    },
  },
  // La revisión final del 10-dic: «Ventas» decía 220 y el total de Por día, 222, sin decir por qué a su lado
  {
    nombre: 'RF-REP-02: la tabla por día dice cuántas anuladas cuenta y cuántas ventas quedan sin ellas, como la cifra Ventas',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-07', '10:00'), 10000);
      const otra = L.cobrar(en('2026-12-07', '11:00'), 5000, 'yape');
      L.cobrar(en('2026-12-09', '10:00'), 3000);
      L.anular(otra, en('2026-12-09', '12:00'));
      L.cobrar(en('2026-12-10', '09:00'), 2000);
      const mirar = () => p.evaluar(() => {
        const s = document.querySelector('[data-rep-dias]');
        const nota = s.querySelector(':scope > .seccion__nota');
        const tabla = s.querySelector('.tabla-caja');
        return {
          ventas: document.querySelector('[data-rep-ventas] .cifra__valor').textContent.replace(/\s+/g, ' ').trim(),
          total: s.querySelector('tfoot tr').cells[1].textContent.trim(),
          nota: nota ? nota.textContent.replace(/\s+/g, ' ').trim() : '',
          // La nota va pegada a su tabla, justo debajo del total: se lee junto a la cuenta que explica
          debajo: nota ? Math.round(nota.getBoundingClientRect().top - tabla.getBoundingClientRect().bottom) : null,
        };
      });
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'semana');
      let m = await mirar();
      p.igual([m.total, m.ventas], ['4', '3'], 'Por día cuenta la anulada el día en que se hizo (prueba 48); la cifra Ventas, no (prueba 52)');
      p.cierto(m.nota.includes('la venta que después se anuló') && m.nota.includes('quedan 3') && m.nota.includes('«Ventas»'), `La nota dice que cuenta la anulada y que sin ella quedan 3, como «Ventas»: ${m.nota}`);
      p.cierto(m.debajo >= 8 && m.debajo <= 16, `Va justo debajo de la tabla: ${m.debajo} px`);
      // Con dos anuladas en el mes, en plural
      const tercera = L.cobrar(en('2026-12-02', '10:00'), 1000);
      L.anular(tercera, en('2026-12-03', '10:00'));
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'mes');
      m = await mirar();
      p.igual([m.total, m.ventas], ['5', '3'], 'En el mes, 5 hechas y 3 en pie');
      p.cierto(m.nota.includes('las 2 ventas que después se anularon') && m.nota.includes('quedan 3'), `En plural: ${m.nota}`);
      await p.evaluar(() => document.querySelector('[data-rep-dias] tfoot').scrollIntoView({ block: 'center', behavior: 'instant' }));
      await p.capturar('por-dia-nota');
      // Con una sola en pie, «queda 1», como dice «Ventas»
      const U = libro();
      U.cobrar(en('2026-12-08', '10:00'), 1000);
      U.anular(U.cobrar(en('2026-12-09', '10:00'), 2000), en('2026-12-09', '11:00'));
      await abrir(p, '#reportes/ventas', { datos: U.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'semana');
      m = await mirar();
      p.igual([m.total, m.ventas], ['2', '1'], 'Dos hechas y una en pie');
      p.cierto(m.nota.includes('sin ella queda 1, como dice «Ventas»'), `Una en pie: ${m.nota}`);
      // Con todas anuladas, «Ventas» no dice ningún número: la nota no lo nombra
      const Z = libro();
      Z.anular(Z.cobrar(en('2026-12-08', '10:00'), 1000), en('2026-12-08', '11:00'));
      await abrir(p, '#reportes/ventas', { datos: Z.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'semana');
      m = await mirar();
      p.igual(m.total, '1', 'Una hecha');
      p.cierto(m.nota.includes('sin ella no queda ninguna') && !m.nota.includes('«Ventas»'), `Ninguna en pie, y no dice «como dice Ventas»: ${m.nota} (Ventas: ${m.ventas})`);
      // Sin anuladas en el período, la nota no hace falta
      const M = libro();
      M.cobrar(en('2026-12-08', '10:00'), 1000);
      M.cobrar(en('2026-12-10', '09:00'), 1000);
      await abrir(p, '#reportes/ventas', { datos: M.d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'semana');
      p.igual((await mirar()).nota, '', 'Sin anuladas, sin nota');
    },
  },

  // ---------- Exportar todo (lo pide el encargo de los módulos de A)
  {
    nombre: 'RF-REP-03: Exportar todo descarga un .zip con un CSV por colección, en UTF-8 con BOM y montos con dos decimales',
    async prueba(p) {
      const L = libro();
      const v = L.vender(en('2026-12-10', '08:00'), [['Arroz 1 kg', 2], ['Leche fresca 1 L', 1]], [['efectivo', 1000], ['yape', 510]]);
      L.anular(v, en('2026-12-10', '09:00'), 'Se marcó, otro "producto"');
      L.gastar(en('2026-12-09'), 'Luz', 8050, { medio: 'yape', detalle: 'Recibo de luz' });
      await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
      await p.evaluar(() => {
        window.__descargas = [];
        const crear = URL.createObjectURL.bind(URL);
        URL.createObjectURL = (b) => { window.__archivo = b; return crear(b); };
        HTMLAnchorElement.prototype.click = function () { window.__descargas.push(this.download); };
      });
      await p.tocar('[data-rep-exportar]');
      const r = await p.evaluar(async () => {
        const bytes = new Uint8Array(await window.__archivo.arrayBuffer());
        const vista = new DataView(bytes.buffer);
        const archivos = {};
        let i = 0;
        while (vista.getUint32(i, true) === 0x04034b50) {
          const metodo = vista.getUint16(i + 8, true);
          const largo = vista.getUint32(i + 18, true);
          const largoNombre = vista.getUint16(i + 26, true);
          const extra = vista.getUint16(i + 28, true);
          const nombre = new TextDecoder().decode(bytes.subarray(i + 30, i + 30 + largoNombre));
          const datos = bytes.subarray(i + 30 + largoNombre + extra, i + 30 + largoNombre + extra + largo);
          archivos[nombre] = { metodo, bom: datos[0] === 0xef && datos[1] === 0xbb && datos[2] === 0xbf, texto: new TextDecoder().decode(datos) };
          i += 30 + largoNombre + extra + largo;
        }
        return { tipo: window.__archivo.type, descargas: window.__descargas, archivos, fin: vista.getUint32(bytes.length - 22, true) === 0x06054b50 };
      });
      p.cierto(r.descargas.length === 1 && /\.zip$/.test(r.descargas[0]), 'Descarga un .zip: ' + r.descargas.join(', '));
      p.cierto(r.fin, 'El .zip cierra con su índice');
      for (const n of ['ventas', 'cobros', 'reversos', 'gastos', 'turnos', 'movimientos', 'productos']) {
        const a = r.archivos[`${n}.csv`];
        p.cierto(a, `Trae ${n}.csv`);
        p.cierto(a.bom, `${n}.csv va en UTF-8 con BOM`);
        p.igual(a.metodo, 0, `${n}.csv va sin comprimir`);
      }
      const ventas = r.archivos['ventas.csv'].texto.trim().split('\r\n');
      p.igual(ventas.length, 3, 'Ventas lleva una fila por línea, más la de los títulos');
      p.cierto(ventas[1].includes('Arroz 1 kg') && ventas[1].includes(',4.80,') && ventas[1].includes(',9.60,'), 'Con montos en soles y dos decimales: ' + ventas[1]);
      p.cierto(ventas[1].includes('2026-12-10 08:00'), 'Con la fecha y la hora del país: ' + ventas[1]);
      p.cierto(r.archivos['cobros.csv'].texto.includes('Yape,5.10'), 'Los cobros, por medio');
      p.cierto(r.archivos['reversos.csv'].texto.includes('"Se marcó, otro ""producto"""'), 'Un texto con comas y comillas no rompe las columnas');
      p.cierto(r.archivos['gastos.csv'].texto.includes('80.50'), 'Los gastos, con su monto');
    },
  },
  {
    nombre: 'RF-REP-03: se exporta también sin datos y en cualquier pestaña',
    async prueba(p) {
      await abrir(p, '#reportes/mas-vendido', { datos: 'cero' });
      await p.evaluar(() => {
        window.__descargas = [];
        HTMLAnchorElement.prototype.click = function () { window.__descargas.push(this.download); };
      });
      for (const pestana of PESTANAS) {
        await ir(p, `#reportes/${pestana}`);
        await p.tocar('[data-rep-exportar]');
      }
      p.igual((await p.evaluar(() => window.__descargas)).length, 3, 'El botón está en las tres pestañas y siempre descarga');
    },
  },
  // Pedido de la base del 10-dic: en el celular, el nombre de Lo más vendido llegaba a tres renglones
  {
    nombre: 'Propuesta: en el celular, el nombre de cada producto de Lo más vendido va en dos renglones como mucho, como en las demás tablas (EX-29)',
    async prueba(p) {
      const L = libro();
      const largo = 'Galletas de chocolate rellenas de vainilla en paquete familiar';
      L.producto('Arroz 1 kg').nombre = largo;
      L.vender(en('2026-12-10', '08:00'), [['Arroz 1 kg', 3], ['Huevo', 2]]);
      await p.ancho(375);
      await abrir(p, '#reportes/mas-vendido', { datos: L.d, reglas: SIN_CAJA });
      const n = await p.evaluar(() => [...document.querySelectorAll('[data-rep-producto]')].map((s) => ({
        id: s.dataset.repProducto,
        clase: s.classList.contains('tabla__nombre'),
        renglones: Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)),
        texto: s.textContent,
      })));
      p.igual(n.map((x) => x.clase), [true, true], 'Cada nombre va en .tabla__nombre, como el que envuelve C.tabla');
      p.igual(n.map((x) => x.renglones), [2, 1], `El largo, en dos renglones; el corto, en uno: ${JSON.stringify(n)}`);
      p.igual(n[0].texto, largo, 'El nombre entero sigue en la página, para quien la lee con un lector de pantalla');
      await p.capturar('mas-vendido-nombre-largo');
      await p.ancho(1280);
    },
  },
  // ---------- Color con sentido (revisión de colores del 11-dic-2026): el mismo tono dice lo mismo en toda la maqueta
  {
    nombre: 'Propuesta: en Anulaciones, cada venta lleva junto a su número la pastilla «Anulada» del Historial, con su ícono y su palabra, fuera del enlace y sin cortarse (EX-18)',
    async prueba(p) {
      const L = libro();
      ventasDeHoy(L);
      const lunes = L.cobrar(en('2026-12-07', '11:00'), 2000, 'plin');
      const hoy = L.cobrar(en('2026-12-10', '09:40'), 3000);
      L.anular(lunes, en('2026-12-10', '09:45'), 'El cliente pagó dos veces');
      L.anular(hoy, en('2026-12-10', '09:50'));
      for (const ancho of [1280, 375]) {
        for (const tema of ['claro', 'oscuro']) {
          await p.ancho(ancho);
          await p.tema(tema);
          // La pastilla que dibuja el Historial de verdad, con los mismos datos: la de Reportes se ve igual
          await p.abrir('#ventas', { hoy: HOY, datos: L.d, reglas: SIN_CAJA });
          await p.esperar(() => document.body.dataset.listo === 'si' && !!document.querySelector('[data-resultados] .insignia--anulada'));
          const historial = await p.evaluar(() => {
            const x = document.querySelector('[data-resultados] .insignia--anulada');
            return { color: getComputedStyle(x).color, fondo: getComputedStyle(x).backgroundColor };
          });
          await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
          const filas = await p.evaluar((historial) => {
            return [...document.querySelectorAll('[data-rep-anulaciones] tbody tr')].map((tr) => {
              const celda = tr.cells[0];
              const x = celda.querySelector('.insignia.insignia--anulada');
              const r = x && x.getBoundingClientRect();
              const c = celda.getBoundingClientRect();
              return {
                numero: celda.querySelector('[data-rep-anulacion]')?.textContent.trim(),
                enlace: celda.querySelector('a.fila-enlace')?.textContent.trim(),
                pastilla: x ? x.innerText.trim() : null,
                icono: !!x?.querySelector('svg[aria-hidden="true"]'),
                fueraDelEnlace: x ? !x.closest('a') : null,
                comoEnElHistorial: x ? getComputedStyle(x).color === historial.color && getComputedStyle(x).backgroundColor === historial.fondo : null,
                entera: x ? r.left >= c.left - 0.5 && r.right <= c.right + 0.5 && x.scrollWidth <= x.clientWidth + 1 : null,
                ruta: tr.dataset.ruta,
              };
            });
          }, historial);
          const donde = `A ${ancho}, en ${tema}`;
          p.igual(filas.map((f) => [f.numero, f.enlace, f.ruta]), [['N.º 5', 'N.º 5', `#ventas/${hoy.id}`], ['N.º 4', 'N.º 4', `#ventas/${lunes.id}`]], `${donde}, cada anulación con su número, que es el enlace a su venta`);
          p.igual(filas.map((f) => f.pastilla), ['Anulada', 'Anulada'], `${donde}, cada una dice «Anulada»: ${JSON.stringify(filas)}`);
          p.cierto(filas.every((f) => f.icono && f.fueraDelEnlace && f.comoEnElHistorial), `${donde}, la pastilla lleva su ícono, va fuera del enlace y se ve como la del Historial: ${JSON.stringify(filas)}`);
          p.cierto(filas.every((f) => f.entera), `${donde}, la pastilla cabe entera en su celda: ${JSON.stringify(filas)}`);
        }
      }
      await p.tema('claro');
      await p.ancho(1280);
    },
  },
  {
    /* Revisión independiente del 11-dic-2026, parte 2, M6: antes esta prueba pedía en Cómo le pagaron de Reportes el
       ícono de cada medio en un mosaico chico con el tono de dónde cae, «como en la franja del Historial», que ya no
       muestra medios, y en el celular el ícono suelto en el color de su tono. Reportes armaba su propia tabla. Ahora es
       la pieza de la base (C.tablaPorMedio), la misma del Historial y de la Caja: pide, con la misma fuerza, el ícono de
       su medio delante del nombre, en la tinta del nombre como en el Historial, sin mosaico, y que la fila no crezca. */
    nombre: 'Propuesta: en Cómo le pagaron, cada medio lleva su ícono como en el Historial y en la Caja (la pieza de la base): el de C.iconoDelMedio, delante del nombre y en su tinta, sin mosaico; las columnas son las del Historial y la fila no crece',
    async prueba(p) {
      const L = libro();
      ventasDeHoy(L);
      // Lo que dibuja el Historial con los mismos datos: sus columnas y, por medio, el ícono y si va en la tinta del nombre
      const leer = (s) => p.evaluar((sel) => {
        const lugar = document.querySelector(sel);
        const fila = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--size-table-row')) * parseFloat(getComputedStyle(document.documentElement).fontSize);
        return {
          fila,
          columnas: [...lugar.querySelectorAll('thead th')].map((t) => t.textContent.trim()),
          mosaicos: lugar.querySelectorAll('.icono-mosaico').length,
          medios: [...lugar.querySelectorAll('tbody tr')].map((tr) => {
            const nombre = tr.cells[0].querySelector('[data-medio]');
            const id = nombre.dataset.medio;
            const svg = tr.cells[0].querySelector('.con-icono > svg[aria-hidden="true"]');
            const suyo = document.createElement('span');
            suyo.innerHTML = C.icono(C.iconoDelMedio(id));
            return {
              id,
              icono: !!svg && svg.innerHTML === suyo.querySelector('svg').innerHTML,
              antes: !!svg && !!(svg.compareDocumentPosition(nombre) & Node.DOCUMENT_POSITION_FOLLOWING),
              enTinta: !!svg && getComputedStyle(svg).color === getComputedStyle(nombre).color,
              alto: Math.round(tr.getBoundingClientRect().height),
              nombre: [...nombre.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(),
            };
          }),
        };
      }, s);
      for (const ancho of [1280, 375]) {
        for (const tema of ['claro', 'oscuro']) {
          await p.ancho(ancho);
          await p.tema(tema);
          await p.abrir('#ventas', { hoy: HOY, datos: L.d, reglas: SIN_CAJA });
          await p.esperar(() => document.body.dataset.listo === 'si' && !!document.querySelector('[data-ventas-medios] details tbody tr'));
          const historial = await leer('[data-ventas-medios] details');
          await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
          const r = await leer('[data-rep-medios]');
          const donde = `A ${ancho}, en ${tema}`;
          p.igual(r.columnas, historial.columnas, `${donde}, las mismas columnas que en el Historial`);
          p.igual(r.medios.map((x) => x.id), ['efectivo', 'yape', 'plin'], `${donde}, una fila por medio con que se cobró, en su orden`);
          p.igual(r.medios.map((x) => x.nombre), ['Efectivo', 'Yape', 'Plin'], `${donde}, el nombre de cada medio sigue entero`);
          p.cierto(r.medios.every((x) => x.icono && x.antes), `${donde}, delante del nombre, el ícono de su medio (C.iconoDelMedio): ${JSON.stringify(r.medios)}`);
          p.igual(r.medios.map((x) => x.enTinta), historial.medios.filter((x) => r.medios.some((y) => y.id === x.id)).map((x) => x.enTinta), `${donde}, el ícono va en la tinta de su nombre, como en el Historial`);
          p.cierto(r.medios.every((x) => x.enTinta), `${donde}, en la tinta de su nombre (design-taste, «Íconos»): ${JSON.stringify(r.medios)}`);
          p.igual(r.mosaicos, 0, `${donde}, sin mosaicos, como en el Historial`);
          p.cierto(r.medios.every((x) => x.alto <= r.fila + 1), `${donde}, cada fila sigue midiendo ${r.fila} px: ${JSON.stringify(r.medios.map((x) => x.alto))}`);
        }
      }
      await p.tema('claro');
      await p.ancho(1280);
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «Y si son necesarios los iconos en los kpis?», y después «Sí, quítalos».
       Antes esta prueba comparaba el ícono y el tono de cada fila con los del mosaico de su tipo en la franja de
       Reportes, y estos con los de la franja de Gastos y compras. Las franjas ya no llevan ícono: ahora pide que
       ninguna de las dos lo lleve, y que cada fila de Por categoría lleve el ícono y el tono que lleva su tipo en las
       filas de la tabla de Gastos y compras, con la misma fuerza. */
    nombre: 'Propuesta: en Por categoría, la columna Tipo lleva el ícono de su tipo con su tono, el mismo de las filas de la pantalla Gastos y compras: la compra en azul y el gasto en amarillo; las cifras de arriba no llevan ícono en ninguna de las dos; los registros de una categoría quedan neutros',
    async prueba(p) {
      const L = libro();
      comprasDelMes(L);
      const sinIcono = (sel) => [...document.querySelectorAll(sel)].map((c) => !!c.querySelector('.icono-mosaico') || [...c.querySelectorAll('svg')].some((x) => !x.closest('.comparacion, .insignia')));
      // Lo que dibuja la pantalla Gastos y compras para cada tipo, en las filas de su tabla: Reportes dice lo mismo
      await p.ancho(1280);
      await p.tema('claro');
      await p.abrir('#gastos', { hoy: HOY, datos: L.d, reglas: SIN_CAJA });
      await p.esperar(() => document.body.dataset.listo === 'si' && !!document.querySelector('[data-gastos-tabla] tbody tr .icono-mosaico'));
      const gastos = await p.evaluar(() => Object.fromEntries(['compra', 'gasto'].map((t) => {
        const tr = [...document.querySelectorAll('[data-gastos-tabla] tbody tr:not(.fila--apagada)')].find((x) => C.buscar('gastos', x.dataset.ruta.split('/').pop()).tipo === t);
        const m = tr.cells[0].querySelector('.icono-mosaico');
        return [t, { tono: window.__pruebas.tonoDelMosaico(m), svg: m.querySelector('svg').innerHTML }];
      })));
      p.igual(await p.evaluar(sinIcono, '[data-gastos-cifras] > .tarjeta'), [false, false, false], 'En Gastos y compras, ninguna cifra de arriba lleva ícono');
      for (const ancho of [1280, 375]) {
        for (const tema of ['claro', 'oscuro']) {
          await p.ancho(ancho);
          await p.tema(tema);
          await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
          await elegir(p, 'periodo', 'mes');
          const r = await p.evaluar(() => ({
            filas: [...document.querySelectorAll('[data-rep-categoria]')].map((s) => {
              const celda = s.closest('tr').cells[1];
              const m = celda.querySelector('.con-icono > .icono-mosaico');
              return { categoria: s.dataset.repCategoria, tipo: celda.innerText.trim(), tono: m ? window.__pruebas.tonoDelMosaico(m) : null, svg: m ? m.querySelector('svg[aria-hidden="true"]')?.innerHTML : null };
            }),
          }));
          const donde = `A ${ancho}, en ${tema}`;
          p.igual(await p.evaluar(sinIcono, '[data-reportes] .cifras > .tarjeta'), [false, false, false], `${donde}, ninguna cifra de arriba lleva ícono`);
          p.igual(r.filas.map((f) => [f.categoria, f.tipo, f.tono]), [['Mercadería', 'Compra', 'azul'], ['Luz', 'Gasto', 'sale'], ['Movilidad', 'Gasto', 'sale']], `${donde}, el tipo de cada categoría con su tono: ${JSON.stringify(r.filas.map((f) => [f.categoria, f.tipo, f.tono]))}`);
          // Si Gastos y compras cambia el ícono o el tono de un tipo, Reportes tiene que cambiarlo también
          p.igual(r.filas.map((f) => [f.tono, f.svg]), r.filas.map((f) => [gastos[f.tipo === 'Compra' ? 'compra' : 'gasto'].tono, gastos[f.tipo === 'Compra' ? 'compra' : 'gasto'].svg]), `${donde}, el mismo ícono y el mismo tono de su tipo en las filas de Gastos y compras`);
        }
      }
      // Los registros de una categoría son una lista de registros, como el Historial y Gastos: quedan neutros
      await p.ancho(1280);
      await p.tema('claro');
      await p.tocar('[data-rep-categoria="Luz"]');
      await p.esperar(() => !!document.querySelector('[data-rep-registros]'));
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-rep-registros] .icono-mosaico').length), 0, 'Los registros de Luz no llevan mosaicos');
    },
  },
  // ---------- La revisión independiente del 11-dic-2026, parte 2
  {
    /* M2: es jueves a las 10:00 y todavía no hay ventas. Se anula una venta de ayer de S/ 20.00. Antes la cifra decía
       −S/ 20.00 sin decir por qué y «120 % menos que el jueves pasado», que no lo entiende un dueño.
       Decisión de la persona del 11-dic-2026, «Sí, aplícalas»: Reportes resta lo anulado el día en que se anula
       (RF-REP-01) y el Historial no cuenta la venta anulada, así que con ventas de antes anuladas en el período las dos
       cifras no coinciden. La nota lo dice siempre que pasa, con un solo texto para la cifra en negativo y en positivo,
       «Restó S/ 20.00 de ventas de antes.». Antes esta prueba pedía «Devolvió S/ 20.00 de ventas de antes.» solo con la
       cifra en negativo; en positivo pedía «30 % más que el jueves pasado» y ninguna nota. Ahora, en positivo, va la
       nota y no la comparación: cada cifra lleva un solo renglón (prueba 36b), y la nota explica por qué la cifra no es
       la del Historial, que sin ella parece un error; el porcentaje, en cambio, mezclaría lo vendido hoy con lo devuelto
       de otro día. Se mide a 1280 y a 375, sin caja y con la caja abierta, que a 1280 pone cuatro cifras en la fila, y
       también con un monto de cuatro cifras. */
    nombre: 'RF-REP-01: si en el período se anularon ventas de antes, lo cobrado lo dice en su nota, «Restó S/ 20.00 de ventas de antes.», en negativo y en positivo, en un renglón y sin porcentaje; sin ventas de antes anuladas, vuelve la comparación',
    async prueba(p) {
      /* devuelto: la venta de ayer a las 18:00 que se anula hoy a las 9:00; hoy: lo vendido hoy a las 9:30. El jueves
         pasado, S/ 100.00. Con la caja, la venta de ayer es de la caja de ayer, ya cerrada, y hoy hay otra abierta. */
      const armar = (conCaja, devuelto, hoy) => {
        const L = libro();
        const antes = conCaja ? L.abrirCaja(en('2026-12-09', '08:00')) : null;
        const ayer = L.cobrar(en('2026-12-09', '18:00'), devuelto, 'efectivo', antes && antes.id);
        if (antes) L.cerrarCaja(antes, en('2026-12-09', '20:00'), { efectivo: 10000 + devuelto });
        const t = conCaja ? L.abrirCaja(en('2026-12-10', '08:00')) : null;
        L.anular(ayer, en('2026-12-10', '09:00'), 'El cliente la devolvió', t && t.id);
        L.cobrar(en('2026-12-03', '09:00'), 10000);
        if (hoy) L.cobrar(en('2026-12-10', '09:30'), hoy, 'efectivo', t && t.id);
        return L;
      };
      const mirar = () => p.evaluar(() => {
        const t = document.querySelector('[data-rep-cifra]');
        const nota = t.querySelector('.cifra__nota');
        const rango = document.createRange();
        if (nota) rango.selectNodeContents(nota);
        return {
          valor: t.querySelector('.cifra__valor').innerText.replace(/\s+/g, ' ').trim(),
          nota: nota ? nota.textContent.replace(/\s+/g, ' ').trim() : null,
          renglones: nota ? new Set([...rango.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.bottom))).size : 0,
          comparacion: !!t.querySelector('.comparacion'),
          texto: t.textContent.replace(/\s+/g, ' ').trim(),
        };
      });
      // [lo que se anula, lo vendido hoy, lo cobrado hoy, la nota]: en negativo, en positivo y con un monto largo
      const casos = [
        [2000, 0, '−S/ 20.00', 'Restó S/ 20.00 de ventas de antes.'],
        [2000, 15000, 'S/ 130.00', 'Restó S/ 20.00 de ventas de antes.'],
        [128450, 200000, 'S/ 715.50', 'Restó S/ 1,284.50 de ventas de antes.'],
      ];
      for (const conCaja of [false, true]) {
        for (const [devuelto, hoy, valor, nota] of casos) {
          const L = armar(conCaja, devuelto, hoy);
          for (const ancho of [1280, 375]) {
            await p.ancho(ancho);
            await abrir(p, '#reportes/ventas', { datos: L.d, reglas: conCaja ? undefined : SIN_CAJA });
            const c = await mirar();
            const donde = `A ${ancho}, ${conCaja ? 'con' : 'sin'} caja, con ${valor}`;
            p.igual(c.valor, valor, `${donde}: lo devuelto se resta el día en que se anula (RF-REP-01)`);
            p.igual([c.nota, c.renglones], [nota, 1], `${donde}, la nota dice por qué, en un renglón: ${c.texto}`);
            p.cierto(!c.comparacion && !/%|más que|menos que/.test(c.texto), `${donde}, sin ningún porcentaje ni comparación: ${c.texto}`);
            if (!conCaja && !hoy) await p.capturar(`solo-anulaciones-${ancho}`);
            if (conCaja && hoy === 15000 && ancho === 1280) await p.capturar('resto-en-positivo-con-caja');
          }
        }
      }
      /* Solo cuando pasa: con Semana, la venta de ayer es de esta misma semana y nada resta de antes. Sin la nota vuelve
         la comparación: del lunes 7 al jueves 10, S/ 20.00 + S/ 150.00 − S/ 20.00 = S/ 150.00, frente a los S/ 100.00
         del jueves 3. */
      await p.ancho(1280);
      await abrir(p, '#reportes/ventas', { datos: armar(false, 2000, 15000).d, reglas: SIN_CAJA });
      await elegir(p, 'periodo', 'semana');
      const c = await mirar();
      p.igual([c.valor, c.nota], ['S/ 150.00', null], 'Con Semana, S/ 150.00 y sin la nota: la venta anulada es de esta semana');
      p.cierto(/^50\s?% más que la semana pasada$/.test((await comparacion(p)).ve), 'Y vuelve la comparación: ' + c.texto);
    },
  },
  {
    /* M5: una bodega que compra mercadería dos o tres veces al día abría en Mes entre 60 y 90 registros en una sola
       tabla, y un mes con 2 % de ventas anuladas dejaba 60 filas en Anulaciones. La persona pidió «hay que hacer
       paginados en las tablas». Cada tabla tiene su barra, con su clave: «paginar» dice de cuál viene. */
    nombre: 'Propuesta: Anulaciones y los registros de una categoría van por páginas con la barra de la base, sin fila de total y con su total arriba; cada barra cambia solo su tabla, y vuelve a la página 1 al cambiar el período o la categoría (EX-29)',
    async prueba(p) {
      const L = libro();
      // 60 ventas de esta semana, cada una anulada una hora después: 60 anulaciones en Semana y en Mes
      for (let i = 0; i < 60; i++) {
        const dia = `2026-12-${String(7 + (i % 4)).padStart(2, '0')}`;
        const v = L.cobrar(en(dia, `08:${String(i).padStart(2, '0')}`), 1000 + 10 * i);
        L.anular(v, en(dia, `09:${String(i).padStart(2, '0')}`));
      }
      // 60 compras de mercadería en esta semana y dos recibos de luz
      for (let i = 0; i < 60; i++) L.gastar(en(`2026-12-${String(7 + (i % 4)).padStart(2, '0')}`, `08:${String(i).padStart(2, '0')}`), 'Mercadería', 2000, { proveedor: `Distribuidora ${i + 1}` });
      L.gastar(en('2026-12-08'), 'Luz', 8000);
      L.gastar(en('2026-12-09'), 'Luz', 3000);
      const barra = (s) => p.evaluar((sel) => {
        const b = document.querySelector(`${sel} .paginas`);
        return b ? b.querySelector('.paginas__cuantas').innerText.trim() : null;
      }, s);
      const filas = (s) => p.evaluar((sel) => document.querySelectorAll(`${sel} tbody tr`).length, s);
      const enfocada = (s) => p.evaluar((sel) => document.activeElement === document.querySelector(`${sel} table`), s);

      // Anulaciones
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const devuelto = await p.evaluar(() => C.soles(Array.from({ length: 60 }, (_, i) => 1000 + 10 * i).reduce((a, b) => a + b, 0)));
      await elegir(p, 'periodo', 'mes');
      const A = '[data-rep-anulaciones]';
      p.igual([await barra(A), await filas(A)], ['1 a 50 de 60 anulaciones', 50], 'Anulaciones: la página 1, con la barra de la base');
      p.igual(await pie(p, A), null, 'Anulaciones: sin fila de total');
      p.igual(await totalArriba(p, A), { etiqueta: 'Lo devuelto', valor: devuelto, renglones: 1, antes: true, icono: false }, 'Anulaciones: lo devuelto de las 60, arriba de la tabla, en un renglón y sin ícono');
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-rep-medios] .paginas, [data-rep-dias] .paginas').length), 0, 'Cómo le pagaron y Por día, cortas, no van por páginas');
      await p.tocar('Siguiente', A);
      p.igual([await barra(A), await filas(A)], ['51 a 60 de 60 anulaciones', 10], '«Siguiente» trae las 10 que siguen');
      p.igual([await enfocada(A), await p.evaluar(() => document.querySelector('[data-anuncio]').textContent)], [true, '51 a 60 de 60 anulaciones'], 'El foco va a su tabla y el lector de pantalla oye la página');
      p.igual((await totalArriba(p, A)).valor, devuelto, 'En la página 2, el total sigue siendo el de las 60');
      await elegir(p, 'periodo', 'semana');
      p.igual(await barra(A), '1 a 50 de 60 anulaciones', 'Con otro período, vuelve a la página 1');

      // Los registros de una categoría
      await ir(p, '#reportes/compras');
      await elegir(p, 'periodo', 'mes');
      const R = '[data-rep-registros="Mercadería"]';
      await p.tocar('[data-rep-categoria="Mercadería"]');
      await p.esperar((s) => !!document.querySelector(s), R);
      p.igual([await barra(R), await filas(R)], ['1 a 50 de 60 pagos', 50], 'Mercadería: la página 1, con la barra de la base');
      p.igual(await pie(p, R), null, 'Mercadería: sin fila de total');
      p.igual(await totalArriba(p, R), { etiqueta: 'Lo pagado', valor: 'S/ 1,200.00', renglones: 1, antes: true, icono: false }, 'Mercadería: lo pagado de los 60, arriba de la tabla');
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-rep-categorias] .paginas').length), 0, 'Por categoría, corta, no va por páginas');
      await p.tocar('Siguiente', R);
      p.igual([await barra(R), await filas(R)], ['51 a 60 de 60 pagos', 10], '«Siguiente» trae los 10 que siguen');
      p.cierto(await enfocada(R), 'El foco va a su tabla');
      // Otra categoría y de vuelta: página 1
      await p.tocar('[data-rep-categoria="Luz"]');
      await p.esperar(() => !!document.querySelector('[data-rep-registros="Luz"]'));
      p.igual(await barra('[data-rep-registros="Luz"]'), null, 'Luz, con dos recibos, no lleva barra');
      await p.tocar('[data-rep-categoria="Mercadería"]');
      await p.esperar((s) => !!document.querySelector(s), R);
      p.igual(await barra(R), '1 a 50 de 60 pagos', 'Al volver a Mercadería desde otra categoría, la página 1');
      // Otro período también vuelve a la 1
      await p.tocar('Siguiente', R);
      p.igual(await barra(R), '51 a 60 de 60 pagos', 'De nuevo en la página 2');
      await elegir(p, 'periodo', 'semana');
      await p.tocar('[data-rep-categoria="Mercadería"]');
      await p.esperar((s) => !!document.querySelector(s), R);
      p.igual(await barra(R), '1 a 50 de 60 pagos', 'Con otro período, la página 1');
      await p.capturar('registros-por-paginas');
    },
  },
  {
    /* B9: las categorías son datos por tipo y nada impide repetir un nombre en compras y en gastos. Antes «Por
       categoría» juntaba la compra y el gasto en una fila, con el tipo del primero y el monto de los dos. B8: la lista
       «a, b y c» se armaba a mano con «y»; en español, «y» pasa a «e» antes de «i». */
    nombre: 'Propuesta: Por categoría no junta una compra y un gasto que tienen el mismo nombre de categoría, cada uno abre solo lo suyo, y la franja nombra las categorías con la lista del idioma del país («Mantenimiento, Luz e Internet»)',
    async prueba(p) {
      const L = libro();
      L.gastar(en('2026-12-10', '08:00'), 'Mantenimiento', 12000, { tipo: 'compra', proveedor: 'Ferretería Central' });
      L.gastar(en('2026-12-10', '08:30'), 'Mantenimiento', 9000, { tipo: 'gasto', proveedor: 'Gasfitero' });
      L.gastar(en('2026-12-10', '09:00'), 'Luz', 8000);
      L.gastar(en('2026-12-10', '09:10'), 'Internet', 6000);
      await abrir(p, '#reportes/compras', { datos: L.d, reglas: SIN_CAJA });
      const filas = await p.evaluar(() => [...document.querySelectorAll('[data-rep-categoria]')].map((f) => [...f.closest('tr').cells].map((c) => c.innerText.trim())));
      p.igual(filas, [
        ['Mantenimiento', 'Compra', await parte(p, 120 / 350), 'S/ 120.00'],
        ['Mantenimiento', 'Gasto', await parte(p, 90 / 350), 'S/ 90.00'],
        ['Luz', 'Gasto', await parte(p, 80 / 350), 'S/ 80.00'],
        ['Internet', 'Gasto', await parte(p, 60 / 350), 'S/ 60.00'],
      ], 'La compra y el gasto de Mantenimiento, cada uno en su fila, con su tipo y su monto');
      // B8: la lista la arma Intl.ListFormat con el idioma del país, no una «y» escrita a mano
      const comoSeDice = await p.evaluar(() => new Intl.ListFormat(C.negocio().idioma, { style: 'long', type: 'conjunction' }).format(['Mantenimiento', 'Luz', 'Internet']));
      p.igual(comoSeDice, 'Mantenimiento, Luz e Internet', 'En español, «y» pasa a «e» antes de «i»');
      p.igual(comoSeLee(await texto(p, '[data-rep-tipo="gasto"] .cifra__nota')), comoSeDice, 'La cifra de los gastos los nombra así');
      p.igual(comoSeLee(await texto(p, '[data-rep-tipo="compra"] .cifra__nota')), 'Mantenimiento', 'La de las compras, solo la suya');
      // Tocar la compra abre solo la compra
      await p.evaluar(() => [...document.querySelectorAll('[data-rep-categoria="Mantenimiento"]')].find((s) => s.closest('tr').cells[1].innerText.trim() === 'Compra').click());
      await p.esperar(() => !!document.querySelector('[data-rep-registros] [data-rep-gasto]'));
      p.igual(decodeURIComponent(await p.evaluar(() => location.hash)), '#reportes/compras/compra/Mantenimiento', 'La dirección lleva el tipo y la categoría');
      const leer = () => p.evaluar(() => ({
        registros: [...document.querySelectorAll('[data-rep-registros] [data-rep-gasto]')].map((a) => [...a.closest('tr').cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim())),
        abiertas: [...document.querySelectorAll('[data-rep-categorias] tr.es-elegida')].map((tr) => tr.cells[1].innerText.trim()),
      }));
      let r = await leer();
      p.igual(r.registros.map((x) => [x[1], x[3]]), [['Ferretería Central', 'S/ 120.00']], 'Solo la compra de Mantenimiento');
      p.igual(r.abiertas, ['Compra'], 'Y solo su fila queda marcada');
      p.igual((await totalArriba(p, '[data-rep-registros]')).valor, 'S/ 120.00', 'Lo pagado, solo de la compra');
      // Con la dirección del gasto se abre el gasto
      await ir(p, '#reportes/compras/gasto/Mantenimiento');
      await p.esperar(() => !!document.querySelector('[data-rep-registros] [data-rep-gasto]'));
      r = await leer();
      p.igual(r.registros.map((x) => [x[1], x[3]]), [['Gasfitero', 'S/ 90.00']], 'Con #reportes/compras/gasto/Mantenimiento, solo el gasto');
      p.igual(r.abiertas, ['Gasto'], 'Y su fila queda marcada');
    },
  },
  {
    /* Revisión del 11-dic-2026, parte 4 (el visor), M10: con «Empezar de cero», la pestaña Ventas mostraba antes del
       mensaje las cifras con «—», un gráfico sin barras y «Cómo le pagaron» lleno de rayas. EX-14: el mensaje primero,
       con su primer paso, y solo lo que sirva. */
    nombre: 'Propuesta: Ventas sin ventas en el período empieza por su mensaje, «Todavía no hay ventas hoy» y «Vender», sin cifras con rayas, sin un gráfico vacío ni tablas vacías; si hubo ventas en los últimos siete días, el gráfico sí sirve y se queda (EX-14)',
    async prueba(p) {
      const mirar = () => p.evaluar(() => {
        const pagina = document.querySelector('[data-reportes]');
        const pildoras = pagina.querySelector('[data-rep-periodo]');
        const v = pagina.querySelector('[data-rep-vacio]');
        const marco = document.querySelector('.contenido').getBoundingClientRect();
        const boton = v && v.querySelector('a.btn');
        return {
          primero: pildoras.nextElementSibling === v,
          titulo: v ? v.querySelector('h2').textContent.trim() : null,
          accion: boton ? [boton.textContent.trim(), boton.getAttribute('href')] : null,
          seVe: !!boton && boton.getBoundingClientRect().bottom <= marco.bottom,
          cifras: pagina.querySelectorAll('.cifras, .cifra').length,
          barras: !!pagina.querySelector('[data-rep-barras]'),
          tablas: pagina.querySelectorAll('table, [data-rep-medios], [data-rep-anulaciones], [data-rep-dias]').length,
          rayas: pagina.querySelectorAll('.nada').length,
        };
      });
      for (const ancho of [375, 1280]) {
        await p.ancho(ancho);
        await abrir(p, '#reportes/ventas', { datos: 'cero' });
        for (const periodo of PERIODOS) {
          await elegir(p, 'periodo', periodo);
          const m = await mirar();
          const cuando = periodo === 'hoy' ? 'hoy' : periodo === 'semana' ? 'esta semana' : 'este mes';
          p.igual(m, { primero: true, titulo: `Todavía no hay ventas ${cuando}`, accion: ['Vender', '#vender'], seVe: true, cifras: 0, barras: false, tablas: 0, rayas: 0 }, `A ${ancho}, con ${periodo}: el mensaje primero, con «Vender» a la vista, y nada vacío`);
        }
        await elegir(p, 'periodo', 'hoy');
        await p.capturar(`ventas-vacio-${ancho}`);
      }
      // Con una venta ayer y ninguna hoy: el mensaje de hoy primero y, debajo, el gráfico de los siete días, que sí dice algo
      const L = libro();
      L.cobrar(en('2026-12-09', '11:00'), 5000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const m = await mirar();
      p.igual([m.primero, m.titulo, m.cifras, m.barras, m.tablas], [true, 'Todavía no hay ventas hoy', 0, true, 0], 'El mensaje primero; el gráfico, con la barra de ayer, se queda');
      p.cierto((await tocarBarra(p, 5)).includes('S/ 50.00'), 'La barra de ayer dice lo suyo');
      await p.ancho(1280);
    },
  },
  // ---------- Las decisiones de la persona del 11-dic-2026, «Sí, aplícalas»
  {
    /* Con la caja abierta y sin ventas en el período, Ventas muestra igual «Debe haber en la caja»: lo que debe haber no
       depende de que haya ventas, porque el fondo y lo que entró o salió ya están en la caja. El mensaje «Todavía no hay
       ventas…» sigue primero (prueba 69) y la cifra va debajo, sola en su franja, antes del gráfico. Antes, sin ventas,
       Reportes no dibujaba ninguna cifra, tampoco la de la caja. Con la caja cerrada sigue sin cifras, como en la 69. */
    nombre: 'RF-REP-02: con la caja abierta y sin ventas en el período, Ventas empieza por su mensaje y debajo dice igual «Debe haber en la caja», que no depende de las ventas',
    async prueba(p) {
      const mirar = () => p.evaluar(() => {
        const pagina = document.querySelector('[data-reportes]');
        const hijos = [...pagina.children];
        const pildoras = pagina.querySelector('[data-rep-periodo]');
        const v = pagina.querySelector('[data-rep-vacio]');
        const franja = pagina.querySelector('.cifras');
        const marco = document.querySelector('.contenido').getBoundingClientRect();
        const boton = v && v.querySelector('a.btn');
        const norma = (t) => (t || '').replace(/\s+/g, ' ').trim();
        return {
          primero: pildoras.nextElementSibling === v,
          titulo: v ? norma(v.querySelector('h2').textContent) : null,
          seVe: !!boton && boton.getBoundingClientRect().bottom <= marco.bottom,
          // Lo que va después del mensaje, en su orden
          despues: hijos.slice(hijos.indexOf(v) + 1).map((x) => (x.matches('.cifras') ? 'cifras' : x.matches('[data-rep-barras]') ? 'barras' : x.outerHTML.slice(0, 40))),
          cifras: franja ? [...franja.querySelectorAll('.cifra')].map((c) => [c.querySelector('.cifra__etiqueta'), c.querySelector('.cifra__valor'), c.querySelector('.cifra__nota')].map((x) => norma(x && x.textContent))) : [],
          aLaCaja: !!(franja && franja.querySelector('[data-rep-caja] .cifra__nota a[href="#caja"]')),
          tablas: pagina.querySelectorAll('table, [data-rep-medios], [data-rep-anulaciones], [data-rep-dias]').length,
          rayas: pagina.querySelectorAll('.nada').length,
        };
      });
      const CAJA = [['Debe haber en la caja', 'S/ 100.00', 'Ver la caja']];
      // Solo la caja abierta hoy a las 8:00 con S/ 100.00, sin ninguna venta: con Hoy, Semana y Mes
      const A = libro();
      A.abrirCaja(en('2026-12-10', '08:00'));
      for (const ancho of [375, 1280]) {
        await p.ancho(ancho);
        await abrir(p, '#reportes/ventas', { datos: A.d });
        for (const periodo of PERIODOS) {
          await elegir(p, 'periodo', periodo);
          const m = await mirar();
          const cuando = periodo === 'hoy' ? 'hoy' : periodo === 'semana' ? 'esta semana' : 'este mes';
          p.igual(m, { primero: true, titulo: `Todavía no hay ventas ${cuando}`, seVe: true, despues: ['cifras'], cifras: CAJA, aLaCaja: true, tablas: 0, rayas: 0 }, `A ${ancho}, con ${periodo}: el mensaje primero y debajo, sola, la cifra de la caja`);
        }
        await elegir(p, 'periodo', 'hoy');
        await p.capturar(`ventas-vacio-con-caja-${ancho}`);
      }
      await p.ancho(1280);
      // Con una venta ayer en la caja de ayer, ya cerrada, y la de hoy abierta sin ventas: el mensaje, la caja y el gráfico
      const B = libro();
      const ayer = B.abrirCaja(en('2026-12-09', '08:00'));
      B.cobrar(en('2026-12-09', '11:00'), 5000, 'efectivo', ayer.id);
      B.cerrarCaja(ayer, en('2026-12-09', '20:00'), { efectivo: 15000 });
      B.abrirCaja(en('2026-12-10', '08:00'));
      await abrir(p, '#reportes/ventas', { datos: B.d });
      let m = await mirar();
      p.igual([m.primero, m.titulo, m.despues, m.cifras, m.tablas], [true, 'Todavía no hay ventas hoy', ['cifras', 'barras'], CAJA, 0], 'El mensaje primero, después la caja de hoy, con lo suyo, y el gráfico con la barra de ayer');
      // La caja de ayer cerrada y ninguna abierta: sin cifras, como en la prueba 69
      const C2 = libro();
      const cerrada = C2.abrirCaja(en('2026-12-09', '08:00'));
      C2.cobrar(en('2026-12-09', '11:00'), 5000, 'efectivo', cerrada.id);
      C2.cerrarCaja(cerrada, en('2026-12-09', '20:00'), { efectivo: 15000 });
      await abrir(p, '#reportes/ventas', { datos: C2.d });
      m = await mirar();
      p.igual([m.primero, m.titulo, m.despues, m.cifras], [true, 'Todavía no hay ventas hoy', ['barras'], []], 'Con la caja cerrada, el mensaje y el gráfico, sin cifras');
    },
  },
  /* ---------- El período «Fechas», con Desde y Hasta. Pedido de la persona del 11-dic-2026: «Estos no deben ser los
     únicos filtros, sino que también debe existir uno personalizado donde aparecen 2 calendarios, uno desde y otro
     hasta». Reportes suma «Fechas» a Hoy, Semana y Mes (D.periodos, C.elegirPeriodo de la base); no tiene Todo. Las
     tres pestañas cuentan de las 00:00 de Desde a las 00:00 del día después de Hasta, en la zona del país.
     Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
     calendarios a la vez. Hasta ese pedido, estas pruebas (72 a 77) elegían los días escribiéndolos en dos campos de
     fecha, Desde y Hasta; esos campos ya no existen. Ahora los eligen como la persona, con elegirFechas (más arriba):
     tocan el campo, el día en cada calendario y «Listo». Lo que cada una cuida no cambia: las mismas fechas, las mismas
     cifras y los mismos textos. La 78 es nueva: lo que hace el campo con los calendarios abiertos.
     Pedidos de la persona del 11-dic-2026, a las 18:45 y a las 19:05: los calendarios flotan encima, más chicos, y en
     el celular y la tableta va uno solo, con las píldoras Desde y Hasta arriba; en la computadora, el campo va a la
     derecha de las píldoras. La 78 cambia su parte del celular, y las dos últimas son nuevas: el campo a la derecha y
     el panel encima a 1280, y elegir un rango a 375. */
  {
    nombre: 'Propuesta: con Fechas del 01/12/2026 al 05/12/2026, Ventas, Compras y Lo más vendido cuentan solo esos días, lo dicen en sus títulos, y cada cifra suma lo mismo que su tabla',
    async prueba(p) {
      // Pedido del 11-dic-2026 (un solo campo que abre los dos calendarios): antes escribía 01/12/2026 y 05/12/2026 en
      // Desde y Hasta; ahora toca el 1 en el calendario Desde y el 5 en el de Hasta. Cuida lo mismo que antes, y mira
      // además que el campo diga el rango en cifras
      const L = libro();
      L.cobrar(en('2026-11-30'), 9900);
      L.vender(en('2026-12-01', '10:00'), [['Pan francés', 20]]);
      L.vender(en('2026-12-03', '11:00'), [['Gaseosa 500 ml', 4]], 'yape');
      const arroz = L.vender(en('2026-12-03', '12:00'), [['Arroz 1 kg', 5]]);
      L.anular(arroz, en('2026-12-04', '15:00'));
      L.vender(en('2026-12-05', '18:00'), [['Huevo', 10]], 'plin');
      L.vender(en('2026-12-06', '09:00'), [['Balón de gas 10 kg', 1]]);
      L.vender(en('2026-12-10', '09:00'), [['Pan francés', 5]]);
      L.gastar(en('2026-11-30'), 'Luz', 5000);
      L.gastar(en('2026-12-02'), 'Luz', 8000);
      L.gastar(en('2026-12-04'), 'Mercadería', 30000, { proveedor: 'Distribuidora Los Andes' });
      L.gastar(en('2026-12-05'), 'Movilidad', 2000);
      L.gastar(en('2026-12-06'), 'Mercadería', 40000);
      const valor = async (s) => comoSeLee(await texto(p, `${s} .cifra__valor`));
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await elegirFechas(p, '2026-12-01', '2026-12-05');
      p.igual(await fechasElegidas(p), { pildora: 'fechas', desde: '2026-12-01', hasta: '2026-12-05', texto: '01/12/2026 - 05/12/2026' }, 'Fechas elegida, y el campo dice el rango en cifras');
      const rango = 'del 01/12/2026 al 05/12/2026';
      // Ventas: S/ 6.00, S/ 10.00, S/ 24.00 y S/ 6.00, menos los S/ 24.00 del arroz, anulado el 4. Sin el 30-nov, el 6 ni hoy
      p.igual(await etiquetaDe(p), `Lo cobrado ${rango}`, 'La cifra dice de qué días es');
      p.igual(await valor('[data-rep-cifra]'), 'S/ 22.00', 'Lo cobrado del 1 al 5');
      p.igual(await valor('[data-rep-ganancia]'), 'S/ 7.10', 'La ganancia de esos días: la del arroz se fue con su anulación');
      p.igual(await valor('[data-rep-ventas]'), '3', 'Tres ventas en pie');
      p.igual(await filasDe(p, '[data-rep-dias]'), [
        ['05/12/2026', '1', 'S/ 6.00'],
        ['04/12/2026', '—', '−S/ 24.00 Anuló S/ 24.00'],
        ['03/12/2026', '2', 'S/ 34.00'],
        ['01/12/2026', '1', 'S/ 6.00'],
      ], 'Por día, cada día del rango con ventas o anulaciones, del más nuevo al más viejo');
      p.igual(await pie(p, '[data-rep-dias]'), ['Total', '4', 'S/ 22.00 Anuló S/ 24.00'], 'Por día suma lo mismo que la cifra');
      p.igual(await pie(p, '[data-rep-medios]'), ['Total', '3', 'S/ 22.00'], 'Cómo le pagaron suma lo mismo que la cifra');
      // El título de la pieza de la base es el mismo en toda pantalla; su tabla dice de qué días es
      p.igual(await p.evaluar(() => document.querySelector('[data-rep-medios] table').getAttribute('aria-label').replace(/\s+/g, ' ').trim()), `Cómo le pagaron ${rango}`, 'Y su tabla dice de qué días es');
      // Compras: S/ 80.00 de luz, S/ 300.00 de mercadería y S/ 20.00 de movilidad
      await ir(p, '#reportes/compras');
      p.igual(await etiquetaDe(p), `Lo que compró y gastó ${rango}`, 'Compras dice de qué días es');
      p.igual(await valor('[data-rep-cifra]'), 'S/ 400.00', 'Lo que compró y gastó del 1 al 5');
      p.igual([await valor('[data-rep-tipo="compra"]'), await valor('[data-rep-tipo="gasto"]')], ['S/ 300.00', 'S/ 100.00'], 'Las compras y los gastos, aparte');
      p.igual((await filasDe(p, '[data-rep-categorias]')).map((f) => [f[0], f.at(-1)]), [['Mercadería', 'S/ 300.00'], ['Luz', 'S/ 80.00'], ['Movilidad', 'S/ 20.00']], 'Por categoría, de mayor a menor');
      p.igual((await pie(p, '[data-rep-categorias]')).at(-1), 'S/ 400.00', 'Por categoría suma lo mismo que la cifra');
      // Lo más vendido: el arroz no suma ninguna unidad; lo cobrado de las filas suma la cifra de Ventas
      await ir(p, '#reportes/mas-vendido');
      p.igual(await p.evaluar(() => document.querySelector('[data-rep-productos]').closest('.seccion').querySelector('h2').textContent.replace(/\s+/g, ' ').trim()), `Lo más vendido ${rango}`, 'Lo más vendido dice de qué días es');
      p.igual((await productos(p)).map((f) => f.celdas), [
        ['Pan francés', '20', 'S/ 2.40', 'S/ 6.00'],
        ['Huevo', '10', 'S/ 1.50', 'S/ 6.00'],
        ['Gaseosa 500 ml', '4', 'S/ 3.20', 'S/ 10.00'],
      ], 'Lo vendido del 1 al 5, sin el arroz anulado');
      p.igual((await totalArriba(p, '[data-rep-productos]')).valor, '34', 'Las unidades suman las de la tabla');
    },
  },
  {
    nombre: 'RF-REP-04: con Fechas, el rango se compara con la misma cantidad de días justo antes, «12 % más que los 5 días antes», en un renglón a 1280 y a 375, y el lector de pantalla oye cuáles; un solo día, con «el día antes»; Compras compara igual, y «Restó … de ventas de antes» sigue mandando',
    async prueba(p) {
      // Del 1 al 5 de diciembre son 5 días; los 5 de antes van del 26 al 30 de noviembre
      const L = libro();
      L.cobrar(en('2026-11-25'), 50000);
      L.cobrar(en('2026-11-26'), 40000);
      L.cobrar(en('2026-11-30'), 60000);
      L.cobrar(en('2026-12-01'), 7000);
      L.cobrar(en('2026-12-04'), 50000);
      L.cobrar(en('2026-12-05'), 55000);
      L.cobrar(en('2026-12-06'), 99900);
      L.gastar(en('2026-11-26'), 'Luz', 10000);
      L.gastar(en('2026-12-03'), 'Luz', 9000);
      // Pedido del 11-dic-2026 (un solo campo que abre los dos calendarios): antes escribía Desde y Hasta en dos campos
      // de fecha; ahora toca los días en los calendarios. Cuida las mismas comparaciones con los mismos rangos
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await elegirFechas(p, '2026-12-01', '2026-12-05');
      p.igual(comoSeLee(await texto(p, '[data-rep-cifra] .cifra__valor')), 'S/ 1,120.00', 'Del 1 al 5, S/ 1,120.00; los 5 días antes, S/ 1,000.00');
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        const c = await comparacion(p);
        p.cierto(/^12\s?% más que los 5 días antes$/.test(c.ve), `A ${ancho}, se ve «12 % más que los 5 días antes»: ${c.ve}`);
        p.cierto(/^12\s?% más que los 5 días antes, del 26\/11\/2026 al 30\/11\/2026$/.test(c.oye), `A ${ancho}, el lector de pantalla oye cuáles son: ${c.oye}`);
        p.igual(c.renglones, 1, `A ${ancho}, en un solo renglón`);
        await p.capturar(`fechas-comparacion-${ancho}`);
      }
      await p.ancho(1280);
      await ir(p, '#reportes/compras');
      let c = await comparacion(p);
      p.cierto(/^10\s?% menos que los 5 días antes$/.test(c.ve), 'Compras, S/ 90.00 frente a S/ 100.00: ' + c.ve);
      // Un solo día: el 5 frente al 4
      await ir(p, '#reportes/ventas');
      await elegirFechas(p, '2026-12-05', '2026-12-05');
      p.igual(await etiquetaDe(p), 'Lo cobrado el 05/12/2026', 'La cifra dice qué día es');
      c = await comparacion(p);
      p.cierto(/^10\s?% más que el día antes$/.test(c.ve), 'S/ 550.00 frente a los S/ 500.00 del 4: ' + c.ve);
      p.cierto(/^10\s?% más que el día antes, el 04\/12\/2026$/.test(c.oye), 'Y el lector de pantalla oye cuál: ' + c.oye);
      // Si en el rango se anuló una venta de antes, la nota lo dice en lugar de la comparación, como con Hoy (prueba 66)
      const R = libro();
      const antes = R.cobrar(en('2026-11-28', '18:00'), 2000);
      R.anular(antes, en('2026-12-03', '09:00'));
      R.cobrar(en('2026-12-01'), 15000);
      await abrir(p, '#reportes/ventas', { datos: R.d, reglas: SIN_CAJA });
      await elegirFechas(p, '2026-12-01', '2026-12-05');
      p.igual(comoSeLee(await texto(p, '[data-rep-cifra] .cifra__valor')), 'S/ 130.00', 'S/ 150.00 menos los S/ 20.00 de la venta del 28-nov');
      p.igual(await comparacion(p), null, 'Sin comparación');
      p.igual(comoSeLee(await texto(p, '[data-rep-cifra] .cifra__nota')), 'Restó S/ 20.00 de ventas de antes.', 'La nota dice por qué no coincide con el Historial');
    },
  },
  {
    nombre: 'RF-REP-04: con Fechas que llegan a hoy, los días de antes se cortan a la misma hora de ahora: un día a medias nunca se compara con uno entero',
    async prueba(p) {
      // Son las 10:00 del jueves 10. Del 8 al 10 son 3 días; los 3 de antes van del 5 a las 00:00 al 7 a las 10:00
      const L = libro();
      L.cobrar(en('2026-12-04', '09:00'), 70000);
      L.cobrar(en('2026-12-05', '09:00'), 10000);
      L.cobrar(en('2026-12-07', '09:00'), 20000);
      L.cobrar(en('2026-12-07', '15:00'), 90000);
      L.cobrar(en('2026-12-08', '09:00'), 10000);
      L.cobrar(en('2026-12-09', '09:00'), 10000);
      L.cobrar(en('2026-12-10', '09:00'), 10000);
      L.gastar(en('2026-12-07', '09:00'), 'Luz', 10000);
      L.gastar(en('2026-12-07', '15:00'), 'Mercadería', 50000);
      L.gastar(en('2026-12-10', '09:00'), 'Luz', 10000);
      // Pedido del 11-dic-2026 (un solo campo que abre los dos calendarios): antes escribía Desde y Hasta en dos campos
      // de fecha; ahora toca los días en los calendarios, y hoy, el 10, se puede tocar. Cuida los mismos cortes de hora
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await elegirFechas(p, '2026-12-08', '2026-12-10');
      p.igual(await etiquetaDe(p), 'Lo cobrado del 08/12/2026 a hoy', 'La cifra dice que llega a hoy');
      p.igual(comoSeLee(await texto(p, '[data-rep-cifra] .cifra__valor')), 'S/ 300.00', 'Del 8 a hoy, S/ 300.00');
      let c = await comparacion(p);
      // Con el día 7 entero serían S/ 1,200.00 y diría «75 % menos»
      p.igual([c.ve, c.oye], ['Igual que los 3 días antes', 'Igual que los 3 días antes, del 05/12/2026 al 07/12/2026, hasta la misma hora'], 'Frente a los S/ 300.00 del 5 al 7 hasta las 10:00');
      await ir(p, '#reportes/compras');
      c = await comparacion(p);
      p.igual(c.ve, 'Igual que los 3 días antes', 'Compras corta igual: la mercadería del 7 a las 15:00 no entra');
      // Solo hoy: frente a ayer hasta las 10:00
      await ir(p, '#reportes/ventas');
      await elegirFechas(p, '2026-12-10', '2026-12-10');
      p.igual(await etiquetaDe(p), 'Lo cobrado hoy', 'De hoy a hoy, «hoy»');
      c = await comparacion(p);
      p.igual([c.ve, c.oye], ['Igual que el día antes', 'Igual que el día antes, ayer, hasta la misma hora'], 'Hoy frente a ayer hasta las 10:00');
    },
  },
  {
    nombre: 'RF-REP-04: con Fechas, las barras siguen siendo los últimos siete días, con el mismo título',
    async prueba(p) {
      // RF-REP-04: «Con cualquier píldora, las barras son las de los últimos siete días: la píldora cambia la cifra y su
      // comparación, no las barras». Fechas también: si solo ella cambiara las barras, las píldoras se portarían distinto
      const L = libro();
      L.cobrar(en('2026-12-04'), 10000);
      L.cobrar(en('2026-12-01'), 50000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const leer = () => p.evaluar(() => ({
        titulo: document.querySelector('[data-rep-barras] h2').textContent.trim(),
        dias: [...document.querySelectorAll('[data-rep-barras] .barras__dia')].map((b) => b.getAttribute('aria-label')),
      }));
      const antes = await leer();
      // Pedido del 11-dic-2026 (un solo campo que abre los dos calendarios): antes escribía Desde y Hasta en dos campos
      // de fecha; ahora toca los días en los calendarios, que se cierran con «Listo». Las barras siguen siendo las mismas
      await elegirFechas(p, '2026-12-01', '2026-12-05');
      p.igual(await leer(), antes, 'Las mismas siete barras, con el mismo título');
      p.igual([antes.titulo, antes.dias.length], ['Lo cobrado en los últimos siete días', 7], 'Los últimos siete días');
      p.cierto((await tocarBarra(p, 0)).includes('S/ 100.00'), 'La primera sigue siendo el viernes 4-dic');
    },
  },
  {
    nombre: 'Propuesta: Fechas y sus días siguen elegidos al cambiar de pestaña y al volver a Reportes desde otra pantalla',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-02'), 10000);
      L.gastar(en('2026-12-03'), 'Luz', 8000);
      L.vender(en('2026-12-04'), [['Pan francés', 10]]);
      L.cobrar(en('2026-12-10'), 50000);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      /* Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
         calendarios a la vez. Antes elegía los días escribiéndolos en Desde y Hasta y, en cada pestaña, miraba que esos
         dos campos siguieran diciendo 2026-12-01 y 2026-12-05. Ahora los elige en los calendarios y mira, además de
         Fechas y sus días, lo que dice el campo, «01/12/2026 - 05/12/2026», que es lo que ve la persona. */
      await elegirFechas(p, '2026-12-01', '2026-12-05');
      const ELEGIDAS = { pildora: 'fechas', desde: '2026-12-01', hasta: '2026-12-05', texto: '01/12/2026 - 05/12/2026' };
      p.igual(await fechasElegidas(p), ELEGIDAS, 'En Ventas, Fechas con sus días y el campo que los dice');
      await ir(p, '#reportes/compras');
      p.igual(await fechasElegidas(p), ELEGIDAS, 'En Compras, Fechas con sus días');
      p.igual(await etiquetaDe(p), 'Lo que compró y gastó del 01/12/2026 al 05/12/2026', 'Y la cifra es de esos días');
      await ir(p, '#reportes/mas-vendido');
      p.igual(await fechasElegidas(p), ELEGIDAS, 'En Lo más vendido, también');
      // El pan del 4 y el balón del 2 (L.cobrar vende un balón al precio que se le dice); sin el balón de hoy
      p.igual((await productos(p)).map((f) => [f.nombre, f.celdas[1]]), [['Pan francés', '10'], ['Balón de gas 10 kg', '1']], 'Con lo vendido esos días');
      // A otra pantalla y de vuelta: #reportes abre la última pestaña, con lo elegido
      await p.evaluar(() => C.ir('#ventas'));
      await p.esperar(() => location.hash === '#ventas' && document.body.dataset.listo === 'si');
      await p.evaluar(() => C.ir('#reportes'));
      await p.esperar((d) => location.hash === '#reportes/mas-vendido' && document.body.dataset.listo === 'si' && !!document.querySelector(d), DIBUJADA);
      p.igual(await fechasElegidas(p), ELEGIDAS, 'Al volver a Reportes, Fechas con sus días');
      await ir(p, '#reportes/ventas');
      p.igual(await fechasElegidas(p), ELEGIDAS, 'Y en Ventas');
      p.igual([await etiquetaDe(p), comoSeLee(await texto(p, '[data-rep-cifra] .cifra__valor'))], ['Lo cobrado del 01/12/2026 al 05/12/2026', 'S/ 103.00'], 'Con lo cobrado esos días, sin lo de hoy');
    },
  },
  {
    nombre: 'Propuesta: con Fechas que ya pasaron y sin ventas, Ventas y Lo más vendido lo dicen sin «todavía», como el Historial: «No hay ventas del 07/12/2026 al 08/12/2026» y «No hay ventas de ayer»; si el rango llega a hoy, «Todavía no hay ventas del 08/12/2026 a hoy» (EX-14)',
    async prueba(p) {
      // «Todavía» promete que puede cambiar: vale para un rango que llega a hoy, no para días que ya pasaron
      const L = libro();
      L.cobrar(en('2026-12-05'), 10000);
      const titulo = () => p.evaluar(() => document.querySelector('[data-rep-vacio] h2, [data-rep-productos] .vacio h2')?.textContent.replace(/\s+/g, ' ').trim() ?? null);
      /* Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
         calendarios a la vez. Antes escribía Desde y Hasta en dos campos de fecha y, para pasar del 7-8 al 9, escribía
         primero Hasta, porque Hasta no podía quedar antes que Desde. Ahora toca los días en los calendarios: al tocar el 9
         en Desde, Hasta (el 8) pasa al 9, y después se toca el 9 en Hasta. Cuida los mismos títulos. */
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await elegirFechas(p, '2026-12-07', '2026-12-08');
      p.igual(await titulo(), 'No hay ventas del 07/12/2026 al 08/12/2026', 'Ventas, sin «todavía»');
      await ir(p, '#reportes/mas-vendido');
      p.igual(await titulo(), 'No hay ventas del 07/12/2026 al 08/12/2026', 'Lo más vendido, igual');
      await elegirFechas(p, '2026-12-09', '2026-12-09');
      p.igual(await titulo(), 'No hay ventas de ayer', 'Un solo día que ya pasó, con «de»');
      await elegirFechas(p, '2026-12-08', '2026-12-10');
      p.igual(await titulo(), 'Todavía no hay ventas del 08/12/2026 a hoy', 'Con hoy dentro, «Todavía»');
      await ir(p, '#reportes/ventas');
      p.igual(await titulo(), 'Todavía no hay ventas del 08/12/2026 a hoy', 'En Ventas, igual');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
       calendarios a la vez. Es nueva: con los dos campos de fecha de antes, cada fecha escrita cambiaba la pantalla, y lo
       cuidaban las pruebas 72 a 77 a través de su ayuda. Esta cuida el campo nuevo en Reportes como lo usa la persona:
       con los calendarios abiertos, cada día que toca cambia la cifra de arriba y su comparación al momento (EX-20), sin
       cerrarlos.
       Cambio del 11-dic-2026, pedido de la persona mirando los dos calendarios abiertos: «No es demasiado grande y está
       flotar encima del contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado espacio»; para el
       celular eligió «Un calendario con Desde y Hasta arriba». Antes esta prueba pedía que a 375 se vieran los dos
       calendarios, Hasta debajo de Desde en la misma columna, con sus 31 días cada uno. Ahora pide lo nuevo: a 375 va
       un solo calendario, Desde al abrir, con las píldoras Desde y Hasta arriba, que dicen su día; el panel mide lo
       que el campo, sale de su borde izquierdo y no se sale de la pantalla; tocar un día en Desde pasa solo a Hasta
       (su píldora, su mes y el foco en ese día), tocar un día en Hasta no cambia de lado, y tocar la píldora Desde
       vuelve a Desde. Sigue pidiendo lo de antes que vale igual: nada se sale ni se corta, los 31 días del calendario
       que se ve, el campo de 48 px y la cifra que cambia al momento. */
    nombre: 'Propuesta: con Fechas, un solo campo dice «10/12/2026 - 10/12/2026» y al tocarlo abre Desde y Hasta a la vez; con los calendarios abiertos, cada día que se toca cambia el campo, la cifra de arriba y su comparación al momento, sin cerrarlos (EX-20), y un Desde después de Hasta lleva Hasta a ese día; a 375, un solo calendario con las píldoras Desde y Hasta arriba cabe en la pantalla, y un día tocado en Desde pasa solo a Hasta',
    async prueba(p) {
      // Del 1 al 5 de diciembre, S/ 1,120.00, frente a S/ 1,000.00 del 26 al 30-nov. Del 1 al 4, S/ 570.00, frente a
      // S/ 600.00 del 27 al 30-nov. El 5, S/ 550.00, frente a S/ 500.00 del 4. Del 1 a hoy, S/ 2,219.00, frente a
      // S/ 1,000.00 del 21 al 30-nov hasta las 10:00. Lo del 6 y de hoy queda fuera de los rangos que terminan antes
      const L = libro();
      L.cobrar(en('2026-11-26'), 40000);
      L.cobrar(en('2026-11-30'), 60000);
      L.cobrar(en('2026-12-01'), 7000);
      L.cobrar(en('2026-12-04'), 50000);
      L.cobrar(en('2026-12-05'), 55000);
      L.cobrar(en('2026-12-06'), 99900);
      L.cobrar(en('2026-12-10'), 10000);
      const campoListo = () => p.esperar(() => !!document.querySelector('[data-rep-periodo] [data-periodo-abrir]') && document.body.dataset.listo === 'si');
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });

      // La píldora Fechas, desde Hoy: el campo dice hoy en cifras, nunca «Hoy», y los calendarios están cerrados
      await p.tocar('Fechas', PERIODO);
      await campoListo();
      p.igual(await p.leerFechas(PERIODO), { elegido: 'fechas', desde: '2026-12-10', hasta: '2026-12-10', texto: '10/12/2026 - 10/12/2026', abierto: false, meses: null }, 'Fechas trae hoy, en cifras, con los calendarios cerrados');

      // Un toque en el campo abre los dos a la vez, cada uno en el mes de su día
      await p.tocar(`${PERIODO} [data-periodo-abrir]`);
      const f = await p.leerFechas(PERIODO);
      p.igual([f.abierto, f.meses], [true, { desde: '2026-12', hasta: '2026-12' }], 'Un toque abre Desde y Hasta, los dos en diciembre');
      p.igual(await p.evaluar(() => ['desde', 'hasta'].map((k) => window.__pruebas.visible(document.querySelector(`[data-rep-periodo] [data-calendario="${k}"]`)))), [true, true], 'Los dos calendarios se ven a la vez');
      p.igual(await p.evaluar(() => ['desde', 'hasta'].map((k) => document.querySelector(`[data-rep-periodo] [data-calendario="${k}"] [data-dia="2026-12-11"]`)?.disabled ?? null)), [true, true], 'Mañana se ve apagado en los dos: no hay cifras de días que no llegan');

      // Cada día tocado cambia todo al momento: la pantalla se lee apenas termina el toque, sin esperar nada
      const pct = async (fraccion) => (await parte(p, fraccion)).replace(/\s+/g, ' ');
      const PASOS = [
        ['desde', '2026-12-01', '01/12/2026 - 10/12/2026', { desde: '2026-12-01', hasta: '2026-12-10' },
          { etiqueta: 'Lo cobrado del 01/12/2026 a hoy', valor: 'S/ 2,219.00', comparacion: `${await pct(1.219)} más que los 10 días antes` }],
        ['hasta', '2026-12-05', '01/12/2026 - 05/12/2026', { desde: '2026-12-01', hasta: '2026-12-05' },
          { etiqueta: 'Lo cobrado del 01/12/2026 al 05/12/2026', valor: 'S/ 1,120.00', comparacion: `${await pct(0.12)} más que los 5 días antes` }],
        ['hasta', '2026-12-04', '01/12/2026 - 04/12/2026', { desde: '2026-12-01', hasta: '2026-12-04' },
          { etiqueta: 'Lo cobrado del 01/12/2026 al 04/12/2026', valor: 'S/ 570.00', comparacion: `${await pct(0.05)} menos que los 4 días antes` }],
        // Desde después de Hasta: Hasta pasa a ese mismo día, y el rango nunca queda al revés
        ['desde', '2026-12-05', '05/12/2026 - 05/12/2026', { desde: '2026-12-05', hasta: '2026-12-05' },
          { etiqueta: 'Lo cobrado el 05/12/2026', valor: 'S/ 550.00', comparacion: `${await pct(0.1)} más que el día antes` }],
      ];
      for (const [cual, dia, campo, dias, esperada] of PASOS) {
        await p.tocarDia(PERIODO, cual, dia);
        const vista = await cifraAhora(p);
        const ahora = await p.leerFechas(PERIODO);
        const elegidos = await p.evaluar(() => ['desde', 'hasta'].map((k) => [...document.querySelectorAll(`[data-rep-periodo] [data-calendario="${k}"] [aria-pressed="true"]`)].map((b) => b.dataset.dia)));
        p.igual(vista, esperada, `Al tocar el ${dia} en ${cual}, la cifra y su comparación cambian al momento`);
        p.igual([ahora.texto, { desde: ahora.desde, hasta: ahora.hasta }, ahora.abierto], [campo, dias, true], `Al tocar el ${dia} en ${cual}, el campo dice ${campo} y los calendarios siguen abiertos`);
        p.igual(elegidos, [[dias.desde], [dias.hasta]], `Al tocar el ${dia} en ${cual}, cada calendario marca su día`);
      }
      // «Listo» los cierra y lo elegido se queda
      await p.tocar(`${PERIODO} [data-periodo-listo]`);
      const cerrado = await p.leerFechas(PERIODO);
      p.igual([cerrado.abierto, cerrado.texto, (await cifraAhora(p)).valor], [false, '05/12/2026 - 05/12/2026', 'S/ 550.00'], '«Listo» cierra los calendarios y deja el 5');

      /* A 375 (cambio del 11-dic-2026, «el responsive en el celular es demasiado espacio»): un solo calendario, con las
         píldoras Desde y Hasta arriba, cabe en la pantalla y se toca igual. Antes: los dos calendarios, uno encima del
         otro. */
      await p.ancho(375);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await p.tocar('Fechas', PERIODO);
      await campoListo();
      await p.tocar(`${PERIODO} [data-periodo-abrir]`);
      p.cierto((await p.leerFechas(PERIODO)).abierto, 'A 375, un toque en el campo abre los calendarios');
      // Lo que se ve del panel: qué lado dice, qué píldora está elegida, qué dicen las dos, qué calendario se ve y con
      // qué mes, y dónde está el foco
      const lado = () => p.evaluar(() => {
        const caja = document.querySelector('[data-rep-periodo] .periodo');
        const panel = caja.querySelector('[data-periodo-calendarios]');
        const lados = caja.querySelector('[data-periodo-lados]');
        const foco = document.activeElement;
        return {
          lado: panel.dataset.lado,
          elegida: lados.querySelector('input[type="radio"]:checked')?.value ?? null,
          pildoras: [...lados.querySelectorAll('.pildora')].map((x) => window.__pruebas.norma(x.textContent)),
          seVen: ['desde', 'hasta'].filter((k) => window.__pruebas.visible(caja.querySelector(`[data-calendario="${k}"]`))),
          mes: caja.querySelector(`[data-calendario="${panel.dataset.lado}"] [data-mes]`).dataset.mes,
          foco: foco && foco.matches('button[data-dia]') ? `${foco.closest('[data-calendario]').dataset.calendario} ${foco.dataset.dia}` : null,
        };
      });
      const m = await p.evaluar(() => {
        const caja = document.querySelector('[data-rep-periodo] .periodo');
        const ancho = document.documentElement.clientWidth;
        const r = (x) => x.getBoundingClientRect();
        const campo = caja.querySelector('[data-periodo-abrir]');
        const panel = caja.querySelector('[data-periodo-calendarios]');
        const lados = caja.querySelector('[data-periodo-lados]');
        const desde = caja.querySelector('[data-calendario="desde"]');
        const piezas = [campo, ...caja.querySelectorAll('[data-periodo-calendarios], [data-periodo-calendarios] *')];
        return {
          fuera: piezas.filter((x) => x.getClientRects().length && (r(x).left < -1 || r(x).right > ancho + 1)).map((x) => window.__pruebas.describir(x)).slice(0, 8),
          cortado: desde.scrollWidth > desde.clientWidth + 1,
          dias: [...desde.querySelectorAll('button[data-dia]')].filter((b) => r(b).width > 0).length,
          pildorasArriba: window.__pruebas.visible(lados) && r(lados).bottom <= r(desde).top + 1,
          grupo: lados.querySelector('[role="radiogroup"]')?.getAttribute('aria-label') ?? null,
          mismoAncho: Math.abs(r(panel).width - r(campo).width) <= 1 && Math.abs(r(panel).left - r(campo).left) <= 1,
          panelAncho: Math.round(r(panel).width),
          campoAncho: Math.round(r(campo).width),
          campoAlto: Math.round(r(campo).height),
        };
      });
      p.igual(m.fuera, [], 'A 375, nada del campo ni del calendario se sale de la pantalla');
      p.igual([m.cortado, m.dias], [false, 31], 'A 375, el calendario que se ve no corta sus días ni pide moverse de lado: los 31 de diciembre');
      p.cierto(m.pildorasArriba, 'A 375, las píldoras Desde y Hasta van arriba del calendario');
      p.igual(m.grupo, 'Qué fecha cambia', 'Y el grupo de las píldoras dice para qué son');
      p.cierto(m.mismoAncho, `A 375, el panel mide lo que el campo y sale de su borde izquierdo: ${m.panelAncho} y ${m.campoAncho} px`);
      p.cierto(m.campoAlto >= 48, 'A 375, el campo mide 48 px de alto: ' + m.campoAlto);
      // (El foco al abrir no se pide aquí: queda en lo que decida la base)
      const alAbrir = await lado();
      delete alAbrir.foco;
      p.igual(alAbrir, { lado: 'desde', elegida: 'desde', pildoras: ['Desde 10/12/2026', 'Hasta 10/12/2026'], seVen: ['desde'], mes: '2026-12' }, 'A 375, al abrir se ve solo Desde, con su píldora elegida, y cada píldora dice su día');
      // Del 5 a hoy, S/ 1,649.00, frente a los 6 días antes, del 29-nov al 4-dic hasta las 10:00: S/ 1,170.00
      await p.tocarDia(PERIODO, 'desde', '2026-12-05');
      p.igual(await cifraAhora(p), { etiqueta: 'Lo cobrado del 05/12/2026 a hoy', valor: 'S/ 1,649.00', comparacion: `${await pct((164900 - 117000) / 117000)} más que los 6 días antes` }, 'A 375, tocar un día cambia la cifra al momento');
      p.igual(await lado(), { lado: 'hasta', elegida: 'hasta', pildoras: ['Desde 05/12/2026', 'Hasta 10/12/2026'], seVen: ['hasta'], mes: '2026-12', foco: 'hasta 2026-12-05' }, 'A 375, un día en Desde pasa solo a Hasta: su píldora, su calendario y el foco en ese mismo día');
      await p.capturar('fechas-calendarios-abiertos');
      // Del 5 al 8: S/ 1,549.00, frente a los 4 días antes, del 1 al 4: S/ 570.00. Un día en Hasta no cambia de lado
      await p.tocarDia(PERIODO, 'hasta', '2026-12-08');
      p.igual(await cifraAhora(p), { etiqueta: 'Lo cobrado del 05/12/2026 al 08/12/2026', valor: 'S/ 1,549.00', comparacion: `${await pct((154900 - 57000) / 57000)} más que los 4 días antes` }, 'A 375, un día en Hasta cambia la cifra al momento');
      const tras = await lado();
      p.igual([tras.lado, tras.elegida, tras.pildoras, tras.seVen], ['hasta', 'hasta', ['Desde 05/12/2026', 'Hasta 08/12/2026'], ['hasta']], 'A 375, un día en Hasta se queda en Hasta, y su píldora dice el día nuevo');
      // La píldora Desde vuelve a mostrar Desde, en el mes de su día
      await p.tocar(`${PERIODO} [data-periodo-lados] .pildora:has(input[value="desde"])`);
      await p.esperar(() => document.querySelector('[data-rep-periodo] [data-periodo-calendarios]')?.dataset.lado === 'desde');
      const vuelta = await lado();
      p.igual([vuelta.lado, vuelta.seVen, vuelta.mes, (await p.leerFechas(PERIODO)).abierto], ['desde', ['desde'], '2026-12', true], 'A 375, la píldora Desde muestra Desde, sin cerrar el panel');
      await p.ancho(1280);
    },
  },
  {
    /* Nueva, del 11-dic-2026. Dos pedidos de la persona: mirando los dos calendarios abiertos, «No es demasiado grande y
       está flotar encima del contenido, no hacerlo hacia abajo»; y mirando las píldoras, «por qué el input de fechas no
       se pone al lado derecho de donde está hoy, semana, mes, todo y fechas». En Reportes las píldoras son Hoy, Semana,
       Mes y Fechas. Antes el campo iba debajo de las píldoras y los calendarios, dentro de la página, empujaban hacia
       abajo la cifra y las tarjetas. */
    nombre: 'Propuesta: con Fechas, a 1280 el campo va a la derecha de las píldoras, abrir los calendarios no mueve la cifra de arriba ni las tarjetas porque el panel queda encima, y el panel no se sale de la pantalla (pedido del 11-dic-2026)',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-12-04'), 50000);
      L.cobrar(en('2026-12-10'), 10000);
      await p.ancho(1280);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      await p.tocar('Fechas', PERIODO);
      await p.esperar(() => !!document.querySelector('[data-rep-periodo] [data-periodo-abrir]') && document.body.dataset.listo === 'si');
      // Dónde va cada pieza, medida desde el borde de la página (.pagina): así no cuenta si la pantalla se movió para
      // mostrar lo tocado
      const medir = () => p.evaluar(() => {
        const pagina = document.querySelector('[data-reportes]');
        const caja = pagina.querySelector('[data-rep-periodo] .periodo');
        const r = (x) => x.getBoundingClientRect();
        const base = r(pagina);
        const lugar = (x) => [Math.round((r(x).left - base.left) * 10) / 10, Math.round((r(x).top - base.top) * 10) / 10, Math.round(r(x).width), Math.round(r(x).height)];
        const pildoras = caja.querySelector(':scope > .pildoras');
        const campo = caja.querySelector('[data-periodo-abrir]');
        const panel = caja.querySelector('[data-periodo-calendarios]');
        const tarjetas = [...pagina.querySelectorAll('.cifras > *, [data-rep-barras], [data-rep-medios]')];
        return {
          piezas: {
            cifra: lugar(pagina.querySelector('[data-rep-cifra]')),
            tarjetas: tarjetas.map(lugar),
            pildoras: lugar(pildoras),
            campo: lugar(campo),
            alto: Math.round(base.height),
          },
          tarjetas: tarjetas.length,
          // El campo a la derecha de las píldoras, en la misma fila, centrado en alto y a la distancia del período
          derecha: Math.round(r(campo).left - r(pildoras).right),
          distancia: Math.round(parseFloat(getComputedStyle(caja).columnGap)),
          centros: Math.abs((r(campo).top + r(campo).bottom) / 2 - (r(pildoras).top + r(pildoras).bottom) / 2),
          panel: panel.hidden ? null : {
            flota: getComputedStyle(panel).position,
            ancho: document.documentElement.clientWidth,
            izq: Math.round(r(panel).left), der: Math.round(r(panel).right),
            paginaIzq: Math.round(base.left), paginaDer: Math.round(base.right),
            alBordeDelCampo: Math.abs(r(panel).right - r(campo).right) <= 1,
            debajoDelCampo: r(panel).top >= r(campo).bottom,
            dosSeVen: ['desde', 'hasta'].map((k) => window.__pruebas.visible(panel.querySelector(`[data-calendario="${k}"]`))),
            ladosSeVen: window.__pruebas.visible(panel.querySelector('[data-periodo-lados]')),
            // Lo que se ve donde el panel tapa la franja de las cifras: el panel, no la cifra
            encima: (() => {
              const f = r(pagina.querySelector('.cifras'));
              const q = r(panel);
              const x = (Math.max(f.left, q.left) + Math.min(f.right, q.right)) / 2;
              const y = (Math.max(f.top, q.top) + Math.min(f.bottom, q.bottom)) / 2;
              if (Math.min(f.right, q.right) <= Math.max(f.left, q.left) || Math.min(f.bottom, q.bottom) <= Math.max(f.top, q.top)) return 'no tapa la franja';
              const arriba = document.elementFromPoint(x, y);
              return arriba && panel.contains(arriba) ? 'el panel' : (arriba ? window.__pruebas.describir(arriba) : 'nada');
            })(),
          },
        };
      });
      const cerrado = await medir();
      p.cierto(cerrado.tarjetas >= 4, `Hay cifras y tarjetas que medir: ${cerrado.tarjetas}`);
      p.cierto(cerrado.derecha >= 0 && Math.abs(cerrado.derecha - cerrado.distancia) <= 1, `A 1280, el campo va a la derecha de las píldoras, a ${cerrado.distancia} px: queda a ${cerrado.derecha} px`);
      p.cierto(cerrado.centros <= 1, `A 1280, el campo y las píldoras van en la misma fila, centrados en alto: ${cerrado.centros} px de diferencia`);
      p.igual(cerrado.panel, null, 'Cerrado, no se ve el panel');
      // Un toque en el campo: los dos calendarios flotan encima, y nada se mueve
      await p.tocar(`${PERIODO} [data-periodo-abrir]`);
      p.cierto((await p.leerFechas(PERIODO)).abierto, 'Un toque en el campo abre los calendarios');
      const abierto = await medir();
      p.igual(abierto.piezas, cerrado.piezas, 'Abrir los calendarios no mueve la cifra de arriba, las tarjetas, las píldoras ni el campo, ni alarga la página');
      const q = abierto.panel;
      p.igual([q.flota, q.encima], ['absolute', 'el panel'], 'El panel flota y queda encima de la franja de las cifras');
      p.cierto(q.izq >= 0 && q.der <= q.ancho, `El panel no se sale de la pantalla: de ${q.izq} a ${q.der}, en ${q.ancho} px`);
      p.cierto(q.izq >= q.paginaIzq && q.der <= q.paginaDer, `Ni de la página: de ${q.izq} a ${q.der}, dentro de ${q.paginaIzq} a ${q.paginaDer}`);
      p.cierto(q.alBordeDelCampo && q.debajoDelCampo, 'El panel sale debajo del campo, alineado con su borde derecho, y se abre hacia la izquierda');
      p.igual([q.dosSeVen, q.ladosSeVen], [[true, true], false], 'A 1280, los dos calendarios lado a lado, sin las píldoras Desde y Hasta');
      // Un día tocado con el panel abierto cambia la cifra, que se dibuja de nuevo en el mismo lugar
      await p.tocarDia(PERIODO, 'desde', '2026-12-04');
      p.igual((await cifraAhora(p)).valor, 'S/ 600.00', 'Del 4 a hoy, S/ 600.00');
      const conDia = await medir();
      p.igual(conDia.piezas.cifra, cerrado.piezas.cifra, 'La cifra nueva queda en el mismo lugar, bajo el panel');
      // «Listo» cierra, y todo sigue donde estaba
      await p.tocar(`${PERIODO} [data-periodo-listo]`);
      const despues = await medir();
      p.igual([despues.panel, despues.piezas.cifra, despues.piezas.campo], [null, cerrado.piezas.cifra, cerrado.piezas.campo], '«Listo» cierra el panel y nada se movió');
    },
  },
  {
    /* Nueva, del 11-dic-2026. Pedido de la persona mirando los dos calendarios abiertos en el celular: «el responsive en
       el celular es demasiado espacio»; eligió «Un calendario con Desde y Hasta arriba». La ayuda común p.elegirFechas
       toca la píldora Desde o Hasta cuando hace falta. Esta prueba elige rangos a 375 como la persona, también uno que
       cruza de mes, y mira que la cifra de arriba cambie. */
    nombre: 'Propuesta: con Fechas, a 375 elegir un rango en el único calendario, con las píldoras Desde y Hasta, cambia la cifra de arriba, también si el rango cruza de mes (pedido del 11-dic-2026)',
    async prueba(p) {
      const L = libro();
      L.cobrar(en('2026-11-26'), 40000);
      L.cobrar(en('2026-11-30'), 60000);
      L.cobrar(en('2026-12-01'), 7000);
      L.cobrar(en('2026-12-04'), 50000);
      L.cobrar(en('2026-12-05'), 55000);
      L.cobrar(en('2026-12-06'), 99900);
      L.cobrar(en('2026-12-10'), 10000);
      await p.ancho(375);
      await abrir(p, '#reportes/ventas', { datos: L.d, reglas: SIN_CAJA });
      const antes = await cifraAhora(p);
      p.igual([antes.etiqueta, antes.valor], ['Lo cobrado hoy', 'S/ 100.00'], 'Con Hoy, lo cobrado hoy');
      // Del 1 al 5: S/ 1,120.00, frente a S/ 1,000.00 del 26 al 30-nov
      await p.elegirFechas(PERIODO, '2026-12-01', '2026-12-05');
      await p.esperar(listo, DIBUJADA);
      const pct = async (fraccion) => (await parte(p, fraccion)).replace(/\s+/g, ' ');
      p.igual(await cifraAhora(p), { etiqueta: 'Lo cobrado del 01/12/2026 al 05/12/2026', valor: 'S/ 1,120.00', comparacion: `${await pct(0.12)} más que los 5 días antes` }, 'A 375, del 1 al 5, la cifra de arriba cambia');
      p.igual(await fechasElegidas(p), { pildora: 'fechas', desde: '2026-12-01', hasta: '2026-12-05', texto: '01/12/2026 - 05/12/2026' }, 'Y el campo dice el rango');
      p.cierto(!(await p.leerFechas(PERIODO)).abierto, '«Listo» cerró el calendario');
      // Del 26-nov al 1-dic: S/ 1,070.00. Desde va a noviembre; Hasta sigue en noviembre y vuelve a diciembre
      await p.elegirFechas(PERIODO, '2026-11-26', '2026-12-01');
      await p.esperar(listo, DIBUJADA);
      const cruza = await cifraAhora(p);
      p.igual([cruza.etiqueta, cruza.valor], ['Lo cobrado del 26/11/2026 al 01/12/2026', 'S/ 1,070.00'], 'A 375, un rango que cruza de mes también cambia la cifra');
      p.igual((await fechasElegidas(p)).texto, '26/11/2026 - 01/12/2026', 'Y el campo dice ese rango');
      await p.ancho(1280);
    },
  },
];
