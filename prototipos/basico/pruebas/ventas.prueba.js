// Pruebas del Historial de ventas (ventas.js): la lista #ventas y la ficha #ventas/<id>.
// Siguen la lista de PRUEBAS-A.md, «pruebas/ventas.prueba.js», en su orden y con su número; al final, las que
// suma este archivo. Cada una nombra el requerimiento que cumple, o «Propuesta:».
// Las filas, la ficha y los botones se buscan por sus atributos data-*, que pone ventas.js.

const HOY = '2026-12-10T10:00:00-05:00';
const HOY_MS = Date.parse(HOY);
const MIN = 60 * 1000;
const HORA = 60 * MIN;
const DIA = 24 * HORA;
// Una hora de hoy (o de otro día) en la zona del Perú: a('9:50'), a('20:00', -1)
function a(hhmm, dias = 0) {
  const [h, m] = hhmm.split(':').map(Number);
  return Date.parse('2026-12-10T00:00:00-05:00') + dias * DIA + h * HORA + m * MIN;
}

/* ---------- Los datos de cada caso ---------- */

function mediosDeFabrica() {
  return [
    { id: 'efectivo', nombre: 'Efectivo', caeEn: 'caja', orden: 1, por: 'p1', estado: 'activo' },
    { id: 'yape', nombre: 'Yape', caeEn: 'cuenta', orden: 2, por: 'p1', estado: 'activo' },
    { id: 'plin', nombre: 'Plin', caeEn: 'cuenta', orden: 3, por: 'p1', estado: 'activo' },
    { id: 'transferencia', nombre: 'Transferencia', caeEn: 'cuenta', orden: 4, por: 'p1', estado: 'activo' }
  ];
}
const conPlinApagado = () => mediosDeFabrica().map((m) => (m.id === 'plin' ? Object.assign(m, { estado: 'inactivo' }) : m));
// Seis medios prendidos, como los puede dejar el dueño en Ajustes: los cuatro de fábrica, una tarjeta y vales
const seisMedios = () => [
  ...mediosDeFabrica(),
  { id: 'tarjeta', nombre: 'Tarjeta', caeEn: 'cuenta', orden: 5, por: 'p1', estado: 'activo' },
  { id: 'vales', nombre: 'Vales', caeEn: 'caja', orden: 6, por: 'p1', estado: 'activo' }
];
// Los montos que se ven («S/ 1,284.50», «−S/ 3.00»), sumados en céntimos
const sumar = (xs) => xs.reduce((s, x) => s + (/^[-−]/.test(x) ? -1 : 1) * Math.round(Number(String(x).replace(/[^\d.]/g, '')) * 100), 0);
// Los productos de PRUEBAS-A.md
function productos() {
  return [
    ['p-0001', 'Arroz 1 kg', 480, 390, 'abarrotes', '2000000000011'],
    ['p-0002', 'Azúcar rubia 1 kg', 380, 310, 'abarrotes', null],
    ['p-0003', 'Aceite vegetal 1 L', 1050, 870, 'abarrotes', '2000000000028'],
    ['p-0004', 'Huevo', 60, 45, 'abarrotes', null],
    ['p-0005', 'Leche evaporada 400 g', 420, 350, 'lacteos', '2000000000035'],
    ['p-0006', 'Leche fresca 1 L', 550, null, 'lacteos', null],
    ['p-0007', 'Gaseosa 500 ml', 250, 170, 'bebidas', '2000000000042'],
    ['p-0008', 'Agua sin gas 625 ml', 150, 90, 'bebidas', null],
    ['p-0009', 'Pan francés', 30, 18, 'panaderia', null],
    ['p-0010', 'Balón de gas 10 kg', 6000, 5200, 'otros', '2000000000059']
  ].map(([id, nombre, precio, costo, categoria, codigo]) => ({ id, nombre, precio, costo, categoria, codigo, estado: 'activo' }));
}
const PRODUCTOS = productos();
function linea(id, cantidad) {
  const p = PRODUCTOS.find((x) => x.id === id);
  return { producto: id, nombre: p.nombre, cantidad, precio: p.precio, costo: p.costo };
}
// Una venta del contrato. cobros: [['efectivo', 5000], ['yape', 7000]]; recibido: lo que dio en efectivo
function venta(n, fecha, lineas, cobros, { turno = null, recibido = null } = {}) {
  const total = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const enCaja = cobros.filter(([m]) => m === 'efectivo').reduce((s, [, x]) => s + x, 0);
  return {
    id: 'v-' + String(n).padStart(6, '0'), numero: n, fecha, turno, lineas, total,
    cobros: cobros.map(([medio, monto]) => ({ medio, monto })),
    recibido: enCaja ? (recibido == null ? enCaja : recibido) : null,
    vuelto: enCaja ? (recibido == null ? enCaja : recibido) - enCaja : null,
    por: 'p1', estado: 'activo'
  };
}
function reverso(n, v, fecha, motivo, turno = null) {
  return {
    id: 'r-' + String(n).padStart(6, '0'), venta: v.id, fecha, turno, motivo, total: v.total,
    devoluciones: v.cobros.map((c) => ({ medio: c.medio, monto: c.monto })), por: 'p1', estado: 'activo'
  };
}
function turnoAbierto(id, abierto) {
  return { id, abierto, fondo: 10000, por: 'p1', cerrado: null, cerradoPor: null, contado: null, situacion: 'abierta', estado: 'activo' };
}
function turnoCerrado(id, abierto, cerrado, contado) {
  return { id, abierto, fondo: 10000, por: 'p1', cerrado, cerradoPor: 'p1', contado, situacion: 'cerrada', estado: 'activo' };
}
function regla(n, valor, desde) {
  return { id: 'g-' + String(n).padStart(4, '0'), regla: 'llevar-caja', valor, desde, por: 'p1', estado: 'activo' };
}
// Las ocho colecciones para p.abrir. caja: si «llevar-caja» rige prendida desde hace 60 días
function datos({ caja = true, ventas = [], reversos = [], turnos = [], reglas, medios = mediosDeFabrica(), prods = productos() } = {}) {
  return {
    productos: prods, ventas, reversos, turnos, movimientos: [], gastos: [],
    reglas: reglas || [regla(1, caja, HOY_MS - 60 * DIA)], medios
  };
}

// La venta de S/ 120.00 de PRUEBAS-A: dos balones de gas, S/ 50.00 en efectivo (pagó con S/ 100.00) y S/ 70.00 por Yape
function ventaDeGas(turno = null, n = 7, fecha = a('9:20')) {
  return venta(n, fecha, [linea('p-0010', 2)], [['efectivo', 5000], ['yape', 7000]], { turno, recibido: 10000 });
}
// Tres ventas de hoy y una anulada (PRUEBAS-A 3)
function cuatroDeHoy(turno = null) {
  const v1 = venta(1, a('8:15'), [linea('p-0001', 1), linea('p-0009', 6)], [['efectivo', 660]], { turno, recibido: 1000 });
  const v2 = venta(2, a('8:40'), [linea('p-0007', 2)], [['yape', 500]], { turno });
  const v3 = venta(3, a('9:10'), [linea('p-0005', 2), linea('p-0004', 10)], [['efectivo', 1000], ['yape', 440]], { turno, recibido: 1000 });
  const v4 = venta(4, a('9:50'), [linea('p-0003', 1)], [['plin', 1050]], { turno });
  return { ventas: [v1, v2, v3, v4], reversos: [reverso(1, v2, a('8:45'), 'Se cobró dos veces', turno)] };
}

/* ---------- Ayudas de esta prueba ---------- */

const NOMBRES = ['productos', 'ventas', 'reversos', 'turnos', 'movimientos', 'gastos', 'reglas', 'medios'];
async function todo(p) {
  const r = {};
  for (const n of NOMBRES) r[n] = (await p.coleccion(n)) || [];
  return r;
}
function porMedio(filas) {
  const r = {};
  for (const c of filas || []) r[c.medio] = (r[c.medio] || 0) + c.monto;
  return r;
}
async function filas(p) {
  // Las filas de la tabla del Historial, por el id de su venta (su ruta es #ventas/<id>)
  return p.evaluar(() => [...document.querySelectorAll('.tabla tbody tr[data-ruta]')].map((f) => f.dataset.ruta.split('/').pop()));
}
async function textoFila(p, id) {
  return p.evaluar((i) => {
    const f = document.querySelector('.tabla tbody tr[data-ruta="#ventas/' + i + '"]');
    return f ? f.innerText.replace(/\s+/g, ' ') : null;
  }, id);
}
async function textoFicha(p) {
  return (await p.texto('[data-ficha]')) || '';
}
async function buscar(p, texto) {
  await p.escribir('[data-buscar-ventas]', texto);
}
async function pedirAnular(p) {
  await p.tocar('[data-accion="anular"]');
  await p.esperar(() => !!document.querySelector('[data-motivo-anular], [data-accion="abrir-caja"]'));
}
async function anular(p, motivo) {
  await pedirAnular(p);
  await p.escribir('[data-motivo-anular]', motivo);
  await p.tocar('[data-accion="anular-ok"]');
  await p.esperar(() => !document.querySelector('[data-motivo-anular]'));
}
async function reversosDe(p, idVenta) {
  return ((await p.coleccion('reversos')) || []).filter((r) => r.venta === idVenta);
}
// Lo que se sale de la pantalla a lo ancho: la página y cada pedazo de la lista o de la ficha
// Cierra un turno como lo haría caja.js, su dueño: el código corre con el nombre de ese archivo
// (sourceURL), y así C.guardar lo reconoce. Simula lo que hace otro módulo; no salta ninguna regla de ventas.js.
async function cerrarCaja(p, id, contado) {
  await p.evaluar((i, c) => {
    const codigo = 'C.guardar("turnos", Object.assign({}, C.buscar("turnos", ' + JSON.stringify(i) + '), '
      + '{ situacion: "cerrada", cerrado: C.ahora(), cerradoPor: "p1", contado: ' + JSON.stringify(c) + ' }));'
      + '\n//# sourceURL=' + location.origin + '/prototipos/basico/caja.js';
    (0, eval)(codigo);
  }, id, contado);
}
// Lo de adentro de una tabla puede pasar el borde: la tabla corre hacia el lado (EX-29, EX-08).
const fuera = () => {
  const w = document.documentElement.clientWidth;
  const corre = (x) => !!x.closest('.tabla-scroll');
  const mio = [...document.querySelectorAll('[data-resultados] *, [data-ficha], [data-ficha] *')].filter((x) => !corre(x));
  const sale = mio.filter((x) => x.getClientRects().length && x.getBoundingClientRect().right > w + 1);
  // Lo que ensancha la pantalla del sistema (#app y #capas). La barra de controles de la maqueta
  // (header.prueba, de index.html) no es del sistema: se cuenta aparte.
  const hojas = (raiz) => [...document.querySelectorAll(raiz)]
    .filter((x) => !corre(x) && x.getClientRects().length && x.getBoundingClientRect().right > w + 1 && ![...x.children].some((h) => h.getBoundingClientRect().right > w + 1))
    .slice(0, 5).map((x) => x.tagName.toLowerCase() + '.' + [...x.classList].join('.') + ' «' + x.textContent.trim().slice(0, 30) + '»');
  return { w, sale: sale.map((x) => x.textContent.trim().slice(0, 40)), culpables: hojas('#app *, #capas *'), barra: hojas('header.prueba *') };
};

export default [
  // 1
  {
    nombre: 'Propuesta: el Historial y la ficha abren sin errores en la consola',
    async prueba(p) {
      for (const reglas of [undefined, { 'llevar-caja': false }]) {
        await p.abrir('#ventas', { hoy: HOY, reglas });
        const d = await todo(p);
        p.cierto(d.ventas.length > 0 && (await filas(p)).length > 0, 'Con los 60 días de ejemplo, la lista muestra ventas');
        const anuladas = new Set(d.reversos.filter((r) => r.estado === 'activo').map((r) => r.venta));
        p.cierto(anuladas.size > 0, 'Los datos de ejemplo traen ventas anuladas');
        const sin = d.ventas.filter((v) => !anuladas.has(v.id)).sort((x, y) => y.fecha - x.fecha);
        await p.abrir('#ventas/' + sin[0].id, { hoy: HOY, reglas });
        await p.ver('Anular la venta');
        // Una de pago sin efectivo, para que anular no pida abrir la caja
        const otra = sin.find((v) => v.cobros.every((c) => c.medio !== 'efectivo')) || sin[1];
        await p.abrir('#ventas/' + otra.id, { hoy: HOY, reglas });
        await anular(p, 'Prueba sin errores');
        await p.ver('Anulada');
        await p.abrir('#ventas/' + [...anuladas][0], { hoy: HOY, reglas });
        await p.ver('Anulada');
      }
    }
  },
  // 2
  {
    nombre: 'Propuesta: sin ventas, el Historial dice para qué sirve y ofrece vender (EX-14)',
    async prueba(p) {
      await p.abrir('#ventas', { hoy: HOY, datos: datos() });
      p.igual((await filas(p)).length, 0, 'No hay filas');
      await p.ver('Todavía no hay ventas');
      await p.ver('Aquí quedan');
      await p.tocar('[data-accion="ir-a-vender"]');
      await p.esperar(() => location.hash === '#vender');
    }
  },
  // 3
  {
    nombre: 'Propuesta: el Historial va de la venta más nueva a la más antigua y cada una dice cómo se cobró (EX-23)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ...caso }) });
      p.igual(await filas(p), ['v-000004', 'v-000003', 'v-000002', 'v-000001'], 'La de las 9:50 va primero');
      const esperado = await p.evaluar((vs) => vs.map((v) => ({ hora: C.hora(v.fecha), total: C.soles(v.total) })), caso.ventas);
      const medios = ['Efectivo', 'Yape', 'Efectivo y Yape', 'Plin'];
      for (let i = 0; i < 4; i++) {
        const v = caso.ventas[i];
        const t = await textoFila(p, v.id);
        p.cierto(t.includes(String(v.numero)), 'Dice el número: ' + t);
        p.cierto(t.includes(esperado[i].hora), 'Dice la hora: ' + t);
        p.cierto(t.includes(esperado[i].total), 'Dice el total: ' + t);
        p.cierto(t.includes(v.lineas[0].nombre), 'Dice qué se vendió: ' + t);
        p.cierto(t.includes(medios[i]), 'Dice «' + medios[i] + '»: ' + t);
        p.igual(t.includes('Anulada'), v.id === 'v-000002', 'Solo la anulada dice «Anulada»: ' + t);
      }
    }
  },
  // 3b
  {
    /* (Cambio del 11-dic-2026: la persona pidió la columna Estado, «¿y por qué no crear una columna adicional en
       "historial de ventas" llamada estado?». Antes eran cinco columnas, sin Estado.)
       (Revisión independiente del 11-dic-2026, parte 2, B7: una palabra por dato. Antes pedía la columna «Número»
       con el número suelto («4») y «Medio de pago». Ahora pide lo que dicen Reportes, la Caja y el Punto de venta: la
       columna «Venta» con «N.º 4», como la tabla de Anulaciones de Reportes, y «Medio de cobro», como EX-23.) */
    nombre: 'Propuesta: el Historial es una tabla de seis columnas, con el Estado antes del Total, y la hora va debajo de la fecha (EX-29)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      const deAyer = venta(5, a('18:00', -1), [linea('p-0009', 4)], [['efectivo', 120]]);
      const deAntes = venta(6, a('12:00', -5), [linea('p-0001', 1)], [['yape', 480]]);
      const d = datos({ caja: false, ventas: [...caso.ventas, deAyer, deAntes], reversos: caso.reversos });
      const leer = () => {
        const tabla = document.querySelector('[data-resultados] .tabla');
        if (!tabla) return null;
        const celdas = (tr) => [...tr.cells].map((td) => td.innerText.replace(/\s+/g, ' ').trim());
        // La celda de la fecha: el primer renglón es la fecha y el segundo, debajo, la hora
        const fechaYHora = (td) => {
          const doble = td.querySelector('.doble');
          const hora = doble && doble.querySelector(':scope > span');
          const texto = doble && [...doble.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
          if (!hora || !texto) return { fecha: td.innerText.trim(), hora: null, debajo: false };
          const r = document.createRange();
          r.selectNodeContents(texto);
          return { fecha: texto.textContent.trim(), hora: hora.innerText.trim(), debajo: hora.getBoundingClientRect().top >= r.getBoundingClientRect().bottom - 1 };
        };
        return {
          cabeza: [...tabla.querySelectorAll('thead th')].map((th) => th.innerText.trim()),
          derecha: [...tabla.querySelectorAll('thead th')].map((th) => th.classList.contains('der')),
          filas: [...tabla.querySelectorAll('tbody tr')].map(celdas),
          numeros: [...tabla.querySelectorAll('tbody tr')].map((tr) => (tr.cells[0].querySelector('a') || tr.cells[0]).innerText.trim()),
          fechas: [...tabla.querySelectorAll('tbody tr')].map((tr) => fechaYHora(tr.cells[1])),
          clic: [...tabla.querySelectorAll('tbody tr')].map((tr) => tr.classList.contains('clic')),
          pie: [...tabla.querySelectorAll('tfoot tr')].map(celdas)[0] || [],
          // El total y cuántas, en sus cifras de arriba
          cifras: ['cobrado', 'ventas'].map((id) => {
            const c = document.querySelector('[data-ventas-cifra="' + id + '"] .cifra__valor');
            return c ? c.innerText.replace(/\s+/g, ' ').trim() : null;
          }),
          grupos: document.querySelectorAll('[data-dia], .separador-dia, [data-resultados] h2').length,
          scroll: getComputedStyle(tabla.closest('.tabla-scroll')).overflowX,
          fija: getComputedStyle(tabla.querySelector('tbody td')).position,
          fijaTotal: getComputedStyle(tabla.querySelector('tbody tr').lastElementChild).position,
          desborda: document.documentElement.scrollWidth > document.documentElement.clientWidth
            && [...document.querySelectorAll('#app *')].some((x) => !x.closest('.tabla-scroll') && x.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
        };
      };
      await p.abrir('#ventas', { hoy: HOY, datos: d });
      const t = await p.evaluar(leer);
      const horas = await p.evaluar((vs) => vs.map((v) => C.hora(v.fecha)), [caso.ventas[3], caso.ventas[2], caso.ventas[1], caso.ventas[0], deAyer, deAntes]);
      p.cierto(!!t, 'El Historial es una tabla');
      p.igual(t.cabeza, ['Venta', 'Fecha', 'Productos', 'Medio de cobro', 'Estado', 'Total'], 'Con sus seis columnas: el Estado antes del Total, que sigue último');
      p.cierto(t.cabeza.length <= 6, 'Seis columnas como mucho');
      p.igual(t.derecha, [false, false, false, false, false, true], 'El total va a la derecha');
      p.igual(t.grupos, 0, 'Ninguna fila es un título de grupo por día');
      p.igual(t.filas.length, 6, 'Una fila por venta');
      p.cierto(t.filas.every((f) => f.length === 6), 'Cada fila tiene sus seis datos');
      p.igual(t.numeros, ['N.º 4', 'N.º 3', 'N.º 2', 'N.º 1', 'N.º 5', 'N.º 6'], 'De la más nueva a la más antigua, cada una con su número como en Reportes: «N.º 4»');
      p.igual(t.fechas.map((f) => f.fecha), ['Hoy', 'Hoy', 'Hoy', 'Hoy', 'Ayer', '05/12/2026'], 'La fecha va en su columna, como la da C.fecha (EX-19)');
      p.igual(t.fechas.map((f) => f.hora), horas, 'La hora va en la misma celda que la fecha, como la da C.hora');
      p.cierto(t.fechas.every((f) => f.debajo), 'La hora va debajo de la fecha');
      p.igual(t.filas[1][3], 'Efectivo y Yape', 'El medio de cobro va en su columna');
      p.igual(t.filas[1][4], 'Cobrada', 'El estado, en la suya');
      p.igual(t.filas[2][4], 'Anulada', 'También el de la anulada');
      p.igual(t.filas[1][5], 'S/ 14.40', 'Y el total en la suya, la última');
      p.cierto(t.clic.every(Boolean), 'Cada fila se puede tocar');
      /* Cambio del 11-dic-2026, pedido de la persona: «Que tan necesario es ese total al final, ya que en los kpis
         está, y hay que hacer paginados en las tablas», y después «Sí, hazlo». Antes esta prueba pedía al pie
         «Total 5 ventas» y S/ 37.50, no más alto que una venta. Ese total era el mismo número que la cifra «Lo
         cobrado» de arriba, y con páginas confundía: al pie de la página 1 se vería la suma de todas. Ahora pide que
         no haya pie y que el total y cuántas sigan arriba, en sus cifras, con la misma fuerza. */
      p.igual(t.pie, [], 'Sin fila de total al pie: el total va arriba, en su cifra');
      p.igual(t.cifras, ['S/ 37.50', '5'], 'Arriba, «Lo cobrado» suma lo vendido sin la anulada, y «Ventas» dice cuántas: 5');
      await p.tocar('.tabla tbody tr[data-ruta="#ventas/v-000003"] td:nth-child(3)');
      await p.esperar(() => location.hash === '#ventas/v-000003' && !!document.querySelector('[data-ficha="v-000003"]'));
      // En el celular, la misma tabla: la primera columna fija y las demás corren hacia el lado
      await p.ancho(375);
      await p.abrir('#ventas', { hoy: HOY, datos: d });
      const c = await p.evaluar(leer);
      p.igual(c.cabeza, t.cabeza, 'En el celular es la misma tabla');
      p.cierto(c.fechas.every((f) => f.debajo), 'Con la hora debajo de la fecha');
      p.igual(c.scroll, 'auto', 'Que corre hacia el lado');
      p.igual(c.fija, 'sticky', 'Con la primera columna fija');
      p.igual(c.fijaTotal, 'sticky', 'Y la del total, también fija');
      p.igual(c.desborda, false, 'La página no se sale de la pantalla');
      p.igual(c.pie, [], 'En el celular, tampoco hay fila de total al pie');
      p.igual(c.cifras, ['S/ 37.50', '5'], 'Y el total y cuántas siguen arriba, en sus cifras');
      await p.ancho(1280);
    }
  },
  // 4
  {
    nombre: 'RF-VEN-08: la ficha muestra la venta tal como se cobró',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      const t = await textoFicha(p);
      const e = await p.evaluar((x) => ({ fecha: C.fecha(x.fecha), hora: C.hora(x.fecha), quien: (D.personas || []).find((y) => y.id === x.por)?.nombre }), v);
      p.cierto(!!e.quien, 'D.personas nombra a quien hizo la venta');
      for (const x of ['Balón de gas 10 kg', 'S/ 60.00', 'S/ 120.00', 'Efectivo', 'S/ 50.00', 'Yape', 'S/ 70.00', 'Recibió', 'S/ 100.00', 'Vuelto', e.fecha, e.hora, e.quien]) {
        p.cierto(t.includes(x), 'La ficha dice «' + x + '»: ' + t);
      }
    }
  },
  // 5
  {
    nombre: 'RF-VEN-08: la ficha de una venta cobrada no deja cambiar productos, precios, cantidades ni medios',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      const r = await p.evaluar(() => {
        const f = document.querySelector('[data-ficha]');
        return {
          campos: f.querySelectorAll('input, select, textarea, [contenteditable]').length,
          botones: [...f.querySelectorAll('button')].map((b) => b.dataset.accion || b.textContent.trim())
        };
      });
      p.igual(r.campos, 0, 'La ficha no tiene campos');
      p.igual(r.botones, ['anular'], 'Su única acción es «Anular»');
      for (const t of ['Editar', 'Modificar', 'Cambiar']) await p.noVer(t);
    }
  },
  // 6
  {
    nombre: 'RF-VEN-08: si el producto cambia o se desactiva, la ficha sigue diciendo lo que se vendió',
    async prueba(p) {
      const v = venta(1, a('8:30'), [linea('p-0007', 2)], [['efectivo', 500]], { recibido: 500 });
      const prods = productos().map((x) => (x.id === 'p-0007' ? Object.assign(x, { nombre: 'Gaseosa personal', precio: 280, estado: 'inactivo' }) : x));
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v], prods }) });
      const t = await textoFicha(p);
      p.cierto(t.includes('Gaseosa 500 ml') && t.includes('S/ 2.50'), 'Dice «Gaseosa 500 ml» a S/ 2.50: ' + t);
      p.cierto(!t.includes('Gaseosa personal') && !t.includes('S/ 2.80'), 'No dice el nombre ni el precio de hoy');
    }
  },
  // 7
  {
    nombre: 'RF-CAJ-01: una venta cobrada con un medio ya apagado lo sigue nombrando',
    async prueba(p) {
      const v = venta(1, a('17:00', -1), [linea('p-0008', 10)], [['plin', 1500]]);
      const d = datos({ caja: false, ventas: [v], medios: conPlinApagado() });
      await p.abrir('#ventas', { hoy: HOY, datos: d });
      p.cierto(!(await p.evaluar(() => C.medios().some((m) => m.id === 'plin'))), 'Plin está apagado');
      p.cierto((await textoFila(p, v.id)).includes('Plin'), 'La fila del Historial dice «Plin»');
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: d });
      p.cierto((await textoFicha(p)).includes('Plin'), 'La ficha dice «Plin»');
    }
  },
  // 8
  {
    nombre: 'RF-REV-01: anular toda la venta crea un reverso enlazado con todo lo cobrado',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      await anular(p, '  Se cobró dos veces  ');
      const rs = await reversosDe(p, v.id);
      p.igual(rs.length, 1, 'Un reverso');
      const r = rs[0];
      for (const campo of ['id', 'venta', 'fecha', 'turno', 'motivo', 'total', 'devoluciones', 'por', 'estado']) p.cierto(campo in r, 'El reverso trae «' + campo + '»');
      p.cierto(typeof r.id === 'string' && r.id.length > 0, 'Con su id: ' + r.id);
      p.igual(r.venta, v.id, 'Enlazado a la venta');
      p.igual(r.total, 12000, 'Por S/ 120.00');
      p.igual(porMedio(r.devoluciones), { efectivo: 5000, yape: 7000 }, 'Devuelve S/ 50.00 en efectivo y S/ 70.00 por Yape, no lo recibido');
      p.igual(r.motivo, 'Se cobró dos veces', 'Con el motivo, sin espacios de más');
      p.igual(r.fecha, HOY_MS, 'Con la fecha de C.ahora()');
      p.igual(r.por, 'p1', 'A nombre de Mery');
      p.igual(r.estado, 'activo', 'Activo');
    }
  },
  // 9
  {
    nombre: 'RF-REV-01: la venta anulada queda intacta',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      const antes = (await p.coleccion('ventas'))[0];
      await anular(p, 'Se cobró dos veces');
      p.igual((await p.coleccion('ventas'))[0], antes, 'La venta es igual, campo por campo');
      const r = await p.evaluar((id) => C.reversoDe(id), v.id);
      p.cierto(r && r.venta === v.id, 'C.reversoDe devuelve el reverso');
    }
  },
  // 10
  {
    nombre: 'Propuesta: el Historial solo escribe en reversos',
    async prueba(p) {
      const v = ventaDeGas('t-0001');
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [turnoAbierto('t-0001', a('8:00'))] }) });
      const antes = await todo(p);
      await anular(p, 'Se cobró dos veces');
      const despues = await todo(p);
      for (const n of NOMBRES) if (n !== 'reversos') p.igual(despues[n], antes[n], n + ' no cambia');
      p.igual(despues.reversos.length, antes.reversos.length + 1, 'reversos tiene una fila más');
    }
  },
  // 11
  {
    nombre: 'RF-VEN-08: sin motivo no se anula',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      await pedirAnular(p);
      for (const motivo of ['', '    ']) {
        await p.escribir('[data-motivo-anular]', motivo);
        await p.tocar('[data-accion="anular-ok"]');
        p.igual(await p.evaluar(() => document.querySelector('[data-motivo-anular]').getAttribute('aria-invalid')), 'true', 'El motivo queda marcado');
        await p.ver('Escriba por qué');
        p.igual((await p.coleccion('reversos')).length, 0, 'reversos no cambia');
      }
    }
  },
  // 12
  {
    nombre: 'Propuesta: anular pide confirmar y dice cuánto se devuelve por cada medio (EX-11)',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      await pedirAnular(p);
      const t = await p.texto('[data-devolver]');
      p.cierto(t.includes('Efectivo') && t.includes('S/ 50.00'), 'Dice S/ 50.00 en efectivo: ' + t);
      p.cierto(t.includes('Yape') && t.includes('S/ 70.00'), 'Dice S/ 70.00 por Yape: ' + t);
      await p.escribir('[data-motivo-anular]', 'Ya no');
      await p.tocar('[data-accion="anular-volver"]');
      await p.esperar(() => !document.querySelector('[data-motivo-anular]'));
      p.igual((await p.coleccion('reversos')).length, 0, '«Volver» no guarda nada');
      await p.ver('Anular la venta');
    }
  },
  // 13
  {
    nombre: 'RF-VEN-04: anular no pide autorización ni PIN y queda a nombre de quien anuló',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      await pedirAnular(p);
      for (const t of ['PIN', 'Autoriza', 'autoriza', 'Contraseña']) await p.noVer(t);
      await p.escribir('[data-motivo-anular]', 'Se cobró dos veces');
      await p.tocar('[data-accion="anular-ok"]');
      await p.esperar(() => !document.querySelector('[data-motivo-anular]'));
      const [r] = await reversosDe(p, v.id);
      p.igual(r.por, await p.evaluar(() => C.persona()), 'El reverso dice quién anuló');
    }
  },
  // 14
  {
    nombre: 'RF-VEN-08: una venta anulada lo dice y no se anula otra vez',
    async prueba(p) {
      const v = ventaDeGas();
      const r = reverso(1, v, a('9:40'), 'El cliente no se lo llevó');
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v], reversos: [r] }) });
      const t = await textoFicha(p);
      const e = await p.evaluar((x) => ({ fecha: C.fecha(x.fecha), hora: C.hora(x.fecha), quien: (D.personas || []).find((y) => y.id === x.por)?.nombre }), r);
      for (const x of ['Anulada', 'El cliente no se lo llevó', e.fecha, e.hora, e.quien, 'Efectivo', 'S/ 50.00', 'Yape', 'S/ 70.00']) {
        p.cierto(x && t.includes(x), 'La ficha anulada dice «' + x + '»: ' + t);
      }
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-accion="anular"]').length), 0, 'No ofrece «Anular»');
      // Un doble toque al confirmar deja un solo reverso
      const w = ventaDeGas(null, 8, a('9:30'));
      await p.abrir('#ventas/' + w.id, { hoy: HOY, datos: datos({ caja: false, ventas: [w] }) });
      await pedirAnular(p);
      await p.escribir('[data-motivo-anular]', 'Se cobró dos veces');
      await p.evaluar(() => {
        const b = document.querySelector('[data-accion="anular-ok"]');
        b.click();
        b.click();
      });
      await p.esperar(() => !document.querySelector('[data-motivo-anular]'));
      p.igual((await reversosDe(p, w.id)).length, 1, 'Un doble toque deja un solo reverso');
    }
  },
  // 15
  {
    nombre: 'RF-REV-01: con la caja apagada, el reverso queda sin turno',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      await anular(p, 'Se cobró dos veces');
      const [r] = await reversosDe(p, v.id);
      p.igual(r.turno, null, 'Sin turno');
      p.igual(await p.coleccion('turnos'), [], 'Ningún turno cambia');
    }
  },
  // 16
  {
    nombre: 'RF-REV-01: con la caja abierta, el reverso cae en ella y lo esperado baja solo lo devuelto en efectivo',
    async prueba(p) {
      const v = ventaDeGas('t-0001');
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [turnoAbierto('t-0001', a('8:00'))] }) });
      const antes = await p.evaluar(() => C.esperadoEnCaja('t-0001'));
      p.igual(antes.esperadoPorMedio.efectivo, 15000, 'Antes: S/ 100.00 de fondo y S/ 50.00 cobrados');
      await anular(p, 'Se cobró dos veces');
      const [r] = await reversosDe(p, v.id);
      p.igual(r.turno, 't-0001', 'El reverso cae en la caja abierta');
      const despues = await p.evaluar(() => C.esperadoEnCaja('t-0001'));
      p.igual(despues.esperadoPorMedio.efectivo, 10000, 'Lo esperado en efectivo baja S/ 50.00, de S/ 150.00 a S/ 100.00');
    }
  },
  // 17
  {
    nombre: 'RF-REV-01: anular una venta de un turno cerrado no cambia ese cierre',
    async prueba(p) {
      const ayer = turnoCerrado('t-0001', a('8:00', -1), a('20:00', -1), { efectivo: 15000, yape: 7000 });
      const hoy = turnoAbierto('t-0002', a('8:00'));
      const v = ventaDeGas('t-0001', 7, a('11:00', -1));
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [ayer, hoy] }) });
      const turnos = await p.coleccion('turnos');
      const cierre = await p.evaluar(() => C.esperadoEnCaja('t-0001'));
      const abierta = await p.evaluar(() => C.esperadoEnCaja('t-0002'));
      await anular(p, 'Se cobró dos veces');
      const [r] = await reversosDe(p, v.id);
      p.igual(r.turno, 't-0002', 'El reverso cae en la caja de hoy');
      const ayerDespues = await p.evaluar(() => C.esperadoEnCaja('t-0001'));
      p.igual(ayerDespues.esperadoPorMedio, cierre.esperadoPorMedio, 'La caja de ayer conserva lo esperado en cada medio');
      p.igual(ayerDespues.total, cierre.total, 'Y su total');
      p.igual(await p.coleccion('turnos'), turnos, 'La de ayer conserva su cierre y su contado');
      p.igual((await p.evaluar(() => C.esperadoEnCaja('t-0002'))).esperadoPorMedio.efectivo, abierta.esperadoPorMedio.efectivo - 5000, 'La de hoy baja S/ 50.00');
    }
  },
  // 18
  {
    nombre: 'Propuesta: con la caja prendida y sin caja abierta, devolver lo que cae en la caja pide abrirla',
    async prueba(p) {
      const ayer = turnoCerrado('t-0001', a('8:00', -1), a('20:00', -1), { efectivo: 10000 });
      const v = ventaDeGas();
      const y = venta(8, a('9:40'), [linea('p-0007', 2)], [['yape', 500]]);
      const d = datos({ ventas: [v, y], turnos: [ayer] });
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: d });
      await pedirAnular(p);
      await p.ver('Abra la caja');
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-motivo-anular]').length), 0, 'No anula todavía');
      await p.tocar('[data-accion="abrir-caja"]');
      await p.esperar(() => location.hash === '#caja');
      p.igual((await p.coleccion('reversos')).length, 0, 'No se guardó ningún reverso');
      // Cobrada toda por Yape: se anula sin abrir la caja
      await p.abrir('#ventas/' + y.id, { hoy: HOY, datos: d });
      await anular(p, 'Se cobró dos veces');
      const [r] = await reversosDe(p, y.id);
      p.igual(r.turno, null, 'Sin caja abierta, el reverso queda sin turno');
    }
  },
  // 19
  {
    nombre: 'RF-CAJ-07: una venta sin turno, de cuando la caja estaba apagada, se anula en la caja abierta',
    async prueba(p) {
      const w = venta(2, a('8:40'), [linea('p-0007', 4)], [['efectivo', 1000]], { recibido: 2000 });
      p.igual(w.total, 1000, 'La venta es de S/ 10.00');
      const reglas = [regla(1, false, HOY_MS - 60 * DIA), regla(2, true, a('9:00'))];
      const t = turnoAbierto('t-0001', a('9:05'));
      await p.abrir('#ventas/' + w.id, { hoy: HOY, datos: datos({ ventas: [w], turnos: [t], reglas }) });
      const antes = await p.evaluar(() => C.esperadoEnCaja('t-0001'));
      await anular(p, 'Se cobró dos veces');
      const [r] = await reversosDe(p, w.id);
      p.igual(r.turno, 't-0001', 'El reverso cae en la caja abierta');
      p.igual((await p.evaluar(() => C.esperadoEnCaja('t-0001'))).esperadoPorMedio.efectivo, antes.esperadoPorMedio.efectivo - 1000, 'Lo esperado baja S/ 10.00');
      p.igual((await p.coleccion('ventas'))[0].turno, null, 'La venta sigue sin turno');
    }
  },
  // 20
  {
    nombre: 'RF-CAJ-07: con la caja apagada, la ficha no habla de caja ni de turno',
    async prueba(p) {
      const v = ventaDeGas();
      const w = ventaDeGas(null, 8, a('9:30'));
      const r = reverso(1, w, a('9:40'), 'Se cobró dos veces');
      const d = datos({ caja: false, ventas: [v, w], reversos: [r] });
      for (const id of [v.id, w.id]) {
        await p.abrir('#ventas/' + id, { hoy: HOY, datos: d });
        const t = (await textoFicha(p)).toLowerCase();
        for (const x of ['caja', 'turno', 'apertura', 'cierre']) p.cierto(!t.includes(x), 'La ficha no dice «' + x + '»: ' + t);
      }
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: d });
      await pedirAnular(p);
      const t = ((await p.texto('[data-anular]')) || '').toLowerCase();
      p.cierto(!t.includes('caja') && !t.includes('turno'), 'Anular tampoco: ' + t);
    }
  },
  // 21
  {
    nombre: 'Propuesta: con la caja prendida, la ficha nombra la caja en que cayó',
    async prueba(p) {
      const t = turnoAbierto('t-0001', a('8:00'));
      const v = ventaDeGas('t-0001');
      const w = venta(1, a('7:30'), [linea('p-0009', 10)], [['efectivo', 300]], { recibido: 500 });
      const reglas = [regla(1, false, HOY_MS - 60 * DIA), regla(2, true, a('7:55'))];
      const d = datos({ ventas: [w, v], turnos: [t], reglas });
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: d });
      const e = await p.evaluar((x) => ({ fecha: C.fecha(x.abierto), hora: C.hora(x.abierto) }), t);
      let txt = await textoFicha(p);
      p.cierto(txt.includes('Caja') && txt.includes(e.fecha) && txt.includes(e.hora), 'Nombra la caja abierta hoy a las 8:00: ' + txt);
      await p.abrir('#ventas/' + w.id, { hoy: HOY, datos: d });
      txt = await textoFicha(p);
      p.cierto(txt.includes('Sin caja'), 'La venta de antes de prenderla dice «Sin caja»: ' + txt);
      p.cierto(!txt.includes(e.hora), 'Y no nombra ninguna caja');
    }
  },
  // 22
  {
    nombre: 'Propuesta: una venta cobrada con un medio ya apagado se anula devolviendo por ese medio',
    async prueba(p) {
      const v = venta(1, a('17:00', -1), [linea('p-0008', 10)], [['plin', 1500]]);
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v], medios: conPlinApagado() }) });
      await pedirAnular(p);
      p.cierto((await p.texto('[data-devolver]')).includes('Plin'), 'Anular dice que se devuelve por Plin');
      await p.escribir('[data-motivo-anular]', 'Se cobró dos veces');
      await p.tocar('[data-accion="anular-ok"]');
      await p.esperar(() => !document.querySelector('[data-motivo-anular]'));
      const [r] = await reversosDe(p, v.id);
      p.igual(r.devoluciones, [{ medio: 'plin', monto: 1500 }], 'La devolución va por Plin, 1500');
      const t = await textoFicha(p);
      p.cierto(t.includes('Anulada') && t.split('Plin').length >= 3, 'La ficha anulada dice «Plin» en el cobro y en lo devuelto: ' + t);
    }
  },
  // 23
  {
    nombre: 'RF-TRI-03: ni el Historial ni la ficha ofrecen imprimir, compartir ni enviar',
    async prueba(p) {
      const caso = cuatroDeHoy('t-0001');
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ ...caso, turnos: [turnoAbierto('t-0001', a('8:00'))] }) });
      p.cierto(!(await p.evaluar(() => C.tiene('entregar'))), 'Sin RUC, el negocio no entrega nada');
      await p.evaluar(() => {
        window.__entrego = [];
        window.print = () => window.__entrego.push('print');
        navigator.share = () => {
          window.__entrego.push('share');
          return Promise.resolve();
        };
      });
      const ofrece = () => [...document.querySelectorAll('button, a, [role="button"]')]
        .map((b) => (b.textContent + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.title || '')).trim())
        .filter((t) => /imprimir|compartir|enviar|ticket|comprobante|whatsapp/i.test(t));
      p.igual(await p.evaluar(ofrece), [], 'La lista no ofrece nada');
      await p.evaluar(() => C.ir('#ventas/v-000003'));
      await p.esperar(() => !!document.querySelector('[data-ficha]'));
      p.igual(await p.evaluar(ofrece), [], 'La ficha no ofrece nada');
      await anular(p, 'Se cobró dos veces');
      p.igual(await p.evaluar(ofrece), [], 'Después de anular tampoco');
      p.cierto(!/imprimir|compartir|enviar|ticket|comprobante|whatsapp/i.test(await textoFicha(p)), 'La ficha no habla de comprobantes');
      p.igual(await p.evaluar(() => window.__entrego), [], 'Nada llama a window.print ni a navigator.share');
    }
  },
  // 24
  {
    nombre: 'Propuesta: el Historial no habla de stock',
    async prueba(p) {
      const caso = cuatroDeHoy();
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ...caso }) });
      const habla = () => /stock|inventario|existencias|estante|almac[eé]n/i.test(document.body.innerText);
      p.cierto(!(await p.evaluar(habla)), 'La lista no habla de stock');
      await p.evaluar(() => C.ir('#ventas/v-000003'));
      await p.esperar(() => !!document.querySelector('[data-ficha]'));
      p.cierto(!(await p.evaluar(habla)), 'La ficha no habla de stock');
      await pedirAnular(p);
      p.cierto(!(await p.evaluar(habla)), 'Anular no habla de stock');
      await p.escribir('[data-motivo-anular]', 'Se cobró dos veces');
      await p.tocar('[data-accion="anular-ok"]');
      await p.esperar(() => !document.querySelector('[data-motivo-anular]'));
      p.cierto(!(await p.evaluar(habla)), 'Después de anular tampoco');
    }
  },
  // 25
  {
    nombre: 'Propuesta: el Historial se llama igual en el menú, el título y la pestaña del navegador (EX-22)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      for (const ruta of ['#ventas', '#ventas/v-000003']) {
        await p.abrir(ruta, { hoy: HOY, datos: datos({ caja: false, ...caso }) });
        const r = await p.evaluar(() => {
          const marcadas = [...document.querySelectorAll('[aria-current="page"]')].filter((x) => x.getClientRects().length);
          const h1 = document.querySelector('.contenido h1, main h1');
          return {
            fila: (D.menu.find((m) => m.ruta === '#ventas') || {}).nombre,
            pestana: document.title,
            titulo: h1 ? h1.innerText.trim() : '',
            volver: (document.querySelector('[data-accion="volver-ventas"]') || {}).innerText || '',
            menu: marcadas.map((m) => m.innerText.trim())
          };
        });
        p.igual(r.fila, 'Historial de ventas', 'La fila del menú se llama «Historial de ventas»');
        p.cierto(r.pestana.startsWith(r.fila), ruta + ': la pestaña del navegador dice «' + r.fila + '»: ' + r.pestana);
        p.cierto(r.menu.length > 0 && r.menu.every((m) => m.includes(r.fila)), ruta + ': el menú marca «' + r.fila + '» (EX-26): ' + r.menu);
        if (ruta === '#ventas') p.igual(r.titulo, r.fila, 'El título de la pantalla es el de la fila');
        else p.cierto(r.volver.includes(r.fila), 'La ficha vuelve a «' + r.fila + '»: ' + r.volver);
      }
    }
  },
  // 26
  {
    nombre: 'Propuesta: con los 60 días de ejemplo, el Historial abre en 200 ms o menos (EX-20)',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const ms = await p.evaluar(() => new Promise((listo) => {
        const t0 = performance.now();
        location.hash = '#ventas';
        (function mirar() {
          if (document.querySelector('.tabla tbody tr[data-ruta]')) listo(performance.now() - t0);
          else requestAnimationFrame(mirar);
        })();
      }));
      p.cierto(ms <= 200, 'Abrió en ' + Math.round(ms) + ' ms');
    }
  },
  // 27
  {
    /* Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al final, ya que en los kpis está, y hay
       que hacer paginados en las tablas», y después «Sí, hazlo». Antes esta prueba pedía, con los 60 días de
       ejemplo, una tanda de 50 y no todas; al pie, «Total» con cuántas ventas sumaba y su total de todas las
       buscadas, que se leyeran sin deslizar; y «Se ven 50 de N ventas» antes del botón de la tanda siguiente. Ahora
       pide lo mismo con la barra de páginas de la base: 50 por página (D.filasPorPagina), «1 a 50 de N ventas»,
       «Siguiente» y «Anterior»; ninguna fila de total al pie; y el total y cuántas de todas las páginas, arriba, en
       sus cifras, que se leen sin deslizar. Con una búsqueda, lo mismo de lo hallado. */
    nombre: 'Propuesta: con los 60 días de ejemplo, el Historial va por páginas con la barra de la base («1 a 50 de N ventas»), sin fila de total al pie, y arriba lo cobrado y cuántas ventas de todas las páginas, que no cambian con la página (EX-29, EX-21)',
    async prueba(p) {
      // Lo que deben decir la tabla, su barra y las cifras de las ventas que se buscaron con «q» (sin «q», todas)
      const esperado = (q) => {
        const vs = C.lista('ventas').filter((v) => !q || v.lineas.some((l) => C.coincide(l.nombre, q))).sort((a, b) => b.fecha - a.fecha || b.numero - a.numero);
        const vigentes = vs.filter((v) => !C.reversoDe(v.id));
        return {
          cuantas: vs.length, n: C.numero(vs.length), porPagina: D.filasPorPagina, k: vs.length - vigentes.length,
          ventas: C.numero(vigentes.length), total: C.soles(vigentes.reduce((t, v) => t + v.total, 0)), ids: vs.map((v) => v.id)
        };
      };
      const leer = () => {
        const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : '');
        const caja = document.querySelector('[data-resultados] .tabla-caja');
        const barra = caja.querySelector('.paginas');
        // Se lee sin deslizar: la cifra cabe a lo ancho de la pantalla y, traída a la vista, nada la tapa
        const seLee = (el) => {
          el.scrollIntoView({ block: 'center' });
          const b = el.getBoundingClientRect();
          const x = document.elementFromPoint(b.left + Math.min(b.width / 2, 8), b.top + b.height / 2);
          return b.left >= 0 && b.right <= document.documentElement.clientWidth + 1 && !!x && el.contains(x);
        };
        const cobrado = document.querySelector('[data-ventas-cifra="cobrado"] .cifra__valor');
        return {
          ids: [...caja.querySelectorAll('tbody tr[data-ruta]')].map((f) => f.dataset.ruta.split('/').pop()),
          pie: caja.querySelectorAll('tfoot').length,
          barra: t(barra && barra.querySelector('.paginas__cuantas')),
          botones: barra ? [...barra.querySelectorAll('button')].map((b) => [t(b), b.disabled, b.getBoundingClientRect().height >= 48]) : [],
          cobrado: t(cobrado),
          ventas: t(document.querySelector('[data-ventas-cifra="ventas"] .cifra__valor')),
          cobradoSeLee: seLee(cobrado),
          tandas: document.querySelectorAll('[data-cuantas], [data-mas], [data-accion="ver-mas"]').length,
          foco: document.activeElement === caja.querySelector('table'),
          oye: document.querySelector('[data-anuncio]').textContent
        };
      };
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        await p.abrir('#ventas', { hoy: HOY });
        const e = await p.evaluar(esperado, '');
        const donde = ancho < 768 ? 'En el celular' : 'En la computadora';
        p.cierto(e.k > 1, 'Los datos de ejemplo traen ventas anuladas');
        p.cierto(e.cuantas > 2 * e.porPagina, 'Los datos de ejemplo traen más de dos páginas: ' + e.n);
        let r = await p.evaluar(leer);
        p.igual(r.ids, e.ids.slice(0, e.porPagina), donde + ', la página 1: las ' + e.porPagina + ' más nuevas (D.filasPorPagina), no todas');
        p.igual(r.barra, '1 a ' + e.porPagina + ' de ' + e.n + ' ventas', donde + ', la barra dice cuáles se ven de cuántas');
        p.igual(r.botones, [['Anterior', true, true], ['Siguiente', false, true]], donde + ', «Anterior» desactivado en la primera, y los dos de 48 (EX-18)');
        p.igual(r.pie, 0, donde + ', sin fila de total al pie');
        p.igual([r.cobrado, r.ventas], [e.total, e.ventas], donde + ', arriba, lo cobrado y cuántas ventas de todas las páginas, sin las anuladas');
        p.cierto(r.cobradoSeLee, donde + ', lo cobrado se lee sin deslizar');
        p.igual(r.tandas, 0, donde + ', ya no hay tandas: ni «Se ven», ni el botón de la siguiente');
        await p.tocar('Siguiente', '[data-resultados]');
        r = await p.evaluar(leer);
        p.igual(r.ids, e.ids.slice(e.porPagina, 2 * e.porPagina), donde + ', «Siguiente» trae las ' + e.porPagina + ' que siguen');
        p.igual(r.barra, (e.porPagina + 1) + ' a ' + 2 * e.porPagina + ' de ' + e.n + ' ventas', donde + ', y la barra lo dice');
        p.igual([r.foco, r.oye], [true, (e.porPagina + 1) + ' a ' + 2 * e.porPagina + ' de ' + e.n + ' ventas'], donde + ', el foco va a la tabla y el lector de pantalla oye la página');
        p.igual([r.cobrado, r.ventas, r.pie], [e.total, e.ventas, 0], donde + ', las cifras de arriba no cambian con la página: son de todas');
        await p.tocar('Anterior', '[data-resultados]');
        r = await p.evaluar(leer);
        p.igual(r.ids, e.ids.slice(0, e.porPagina), donde + ', «Anterior» vuelve a la página 1');
      }
      // Con una búsqueda: las ventas que llevan ese producto, desde la página 1, y sus cifras (lo buscado se lee en su campo)
      await p.ancho(1280);
      await p.tocar('Siguiente', '[data-resultados]');
      await buscar(p, 'arroz');
      const e = await p.evaluar(esperado, 'arroz');
      const r = await p.evaluar(leer);
      p.igual(r.ids, e.ids.slice(0, e.porPagina), 'Con una búsqueda, las halladas, desde la página 1');
      p.igual(r.barra, e.cuantas > e.porPagina ? '1 a ' + e.porPagina + ' de ' + e.n + ' ventas' : '', 'La barra cuenta solo las halladas');
      p.igual([r.cobrado, r.ventas, r.pie], [e.total, e.ventas, 0], 'Y arriba, lo cobrado y cuántas de las halladas, sin las anuladas; sin pie');
    }
  },
  // 28
  {
    /* Pedido de la persona del 11-dic-2026: «¿y por qué no crear una columna adicional en "historial de ventas"
       llamada estado?», y después: «Sí, columna Estado». Antes, solo la anulada decía «Anulada», debajo de su número,
       en la columna Número, que en el celular queda fija; las demás no decían nada. Ahora cada venta dice su estado
       en su propia columna, antes del Total: la cobrada, «Cobrada» en el verde de lo bueno, con su ícono y sin fondo
       (cincuenta pastillas verdes recargaban la tabla); la anulada, «Anulada» en su pastilla roja (cambio del mismo
       día: la persona pidió los anulados en rojo). En el Básico sin RUC no hay crédito: una venta está cobrada o
       anulada. En el celular la columna Estado corre con las del medio: al deslizar la tabla hasta ella, su celda se
       lee entera y ninguna columna fija la tapa. Sin deslizar, la anulada se distingue por su total tachado, que queda
       fijo (prueba 28b). Su «anulada» escondido, para el lector de pantalla, no se cuenta: aquí se cuenta lo que se ve. */
    nombre: 'Propuesta: cada venta dice su estado en la columna Estado, antes del Total: «Cobrada» en verde o «Anulada» en rojo, con su ícono y una sola vez (EX-29, EX-18)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      /* Una venta grande, de S/ 12,000.00, ensancha el importe: la columna fija del importe crece, y
         en el celular la página que queda para Estado es angosta, como con los 60 días de ejemplo */
      const grande = venta(5, a('9:55'), [linea('p-0010', 200)], [['transferencia', 1200000]]);
      const d = datos({ caja: false, ventas: [...caso.ventas, grande], reversos: caso.reversos });
      // Lo que dice cada fila y cómo se ve, sin deslizar la tabla
      const leer = async () => {
        const color = (css) => {
          const s = document.createElement('span');
          s.style.color = css;
          document.body.appendChild(s);
          const c = getComputedStyle(s).color;
          s.remove();
          return c;
        };
        const verde = color('var(--success)');
        const rojo = color('var(--error)');
        const gris = color('var(--muted-foreground)');
        const tabla = document.querySelector('[data-resultados] .tabla');
        const corre = tabla.closest('.tabla-scroll');
        const cabeza = [...tabla.querySelectorAll('thead th')].map((th) => th.innerText.trim());
        const cuadro = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const filas = [];
        for (const tr of tabla.querySelectorAll('tbody tr')) {
          const ins = [...tr.querySelectorAll('.insignia')];
          const i = ins[0];
          let seVe = false;
          if (i) {
            /* Se ve sin deslizar la tabla hacia el lado: se trae la fila a la vista de arriba abajo (con el período y la
               franja arriba, en el celular puede quedar más abajo de la pantalla) y la tabla vuelve a su lugar */
            tr.scrollIntoView({ block: 'center' });
            corre.scrollLeft = 0;
            await cuadro();
            const b = i.getBoundingClientRect();
            const x = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
            seVe = corre.scrollLeft === 0 && !!x && i.contains(x);
          }
          const ultima = tr.cells[tr.cells.length - 1];
          // Lo que se ve de la fila: sin lo escondido para el lector de pantalla (un píxel), como «anulada» junto al
          // total tachado (prueba 28b)
          const visible = (raiz) => {
            const andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
            let t = '';
            while (andar.nextNode()) {
              const b = andar.currentNode.parentElement.getBoundingClientRect();
              if (b.width > 1 || b.height > 1) t += ' ' + andar.currentNode.textContent;
            }
            return t;
          };
          filas.push({
            id: tr.dataset.ruta.split('/').pop(),
            veces: (visible(tr).match(/cobrada|anulada/gi) || []).length,
            insignias: ins.map((x) => {
              const e = getComputedStyle(x);
              const svg = x.querySelector('svg');
              return {
                texto: x.innerText.trim(), columna: x.closest('td').cellIndex, icono: !!svg,
                verde: e.color === verde, roja: e.color === rojo, fondo: e.backgroundColor !== 'rgba(0, 0, 0, 0)',
                // Dónde empieza su ícono, para ver que «Cobrada» y «Anulada» van alineadas bajo el encabezado
                iconoIzq: svg ? svg.getBoundingClientRect().left : null
              };
            }),
            seVe,
            apagada: tr.classList.contains('fila--apagada') && getComputedStyle(ultima).color === gris,
            fijas: [getComputedStyle(tr.cells[0]).position, getComputedStyle(ultima).position],
            alto: tr.getBoundingClientRect().height
          });
        }
        // Dónde empieza el texto del encabezado Estado
        const th = tabla.querySelectorAll('thead th')[cabeza.indexOf('Estado')];
        const rango = document.createRange();
        if (th) rango.selectNodeContents(th);
        return { cabeza, filas, finSuelta: corre.hasAttribute('data-fin-suelta'), cabezaIzq: th ? rango.getBoundingClientRect().left : null };
      };
      /* En el celular: se desliza la tabla hasta la celda Estado de cada fila, como con el dedo, y se espera a que la
         tabla se encaje en su página. La celda queda entera entre las dos columnas fijas (el número y el total) y en
         tres puntos de su insignia (el ícono, el medio y el final de la palabra) ninguna columna fija queda encima.
         La sombra que avisa que la tabla corre (un adorno que no se toca) sí pasa por el borde izquierdo de la pastilla
         de «Anulada», sin llegar a su ícono: elementFromPoint no la ve. */
      const deslizar = async () => {
        const tabla = document.querySelector('[data-resultados] .tabla');
        const corre = tabla.closest('.tabla-scroll');
        const col = [...tabla.querySelectorAll('thead th')].findIndex((th) => th.innerText.trim() === 'Estado');
        const cuadro = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const filas = [];
        for (const tr of tabla.querySelectorAll('tbody tr')) {
          corre.scrollLeft = 0;
          tr.scrollIntoView({ block: 'center' });
          await cuadro();
          const td = tr.cells[col];
          td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          await cuadro();
          await new Promise((r) => setTimeout(r, 150));
          await cuadro();
          const b = td.getBoundingClientRect();
          const izq = tr.cells[0].getBoundingClientRect().right;
          const der = tr.cells[tr.cells.length - 1].getBoundingClientRect().left;
          const i = td.querySelector('.insignia');
          const bi = i && i.getBoundingClientRect();
          const encima = (x) => {
            const e = document.elementFromPoint(x, bi.top + bi.height / 2);
            return !!e && i.contains(e);
          };
          filas.push({
            id: tr.dataset.ruta.split('/').pop(),
            entera: b.left >= izq - 1 && b.right <= der + 1,
            // La insignia no pasa el borde de su celda ni se corta con «…»: lo de adentro cabe en la celda
            cabe: !!i && bi.left >= b.left - 0.5 && bi.right <= b.right + 0.5 && td.scrollWidth <= td.clientWidth + 1,
            nadaLaTapa: !!i && encima(bi.left + 2) && encima(bi.left + bi.width / 2) && encima(bi.right - 2)
          });
        }
        corre.scrollLeft = 0;
        return filas;
      };
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        await p.abrir('#ventas', { hoy: HOY, datos: d });
        const r = await p.evaluar(leer);
        const donde = ancho < 768 ? 'En el celular' : 'En la computadora';
        const col = r.cabeza.indexOf('Estado');
        p.cierto(col > 0 && col === r.cabeza.length - 2, donde + ', la columna Estado va justo antes del Total, que sigue último: ' + r.cabeza.join(', '));
        p.igual(r.filas.length, 5, donde + ', las cinco ventas');
        for (const f of r.filas) {
          const anulada = f.id === 'v-000002';
          const dice = anulada ? 'Anulada' : 'Cobrada';
          p.igual(f.insignias.length, 1, donde + ', la venta ' + f.id + ' lleva una sola insignia');
          p.igual(f.veces, 1, donde + ', y dice su estado una sola vez');
          const i = f.insignias[0] || {};
          p.igual(i.texto, dice, donde + ', la venta ' + f.id + ' dice «' + dice + '»');
          p.igual(i.columna, col, donde + ', en la columna Estado');
          p.cierto(i.icono, donde + ', con su ícono y su palabra, nunca el color solo (EX-18)');
          if (anulada) {
            // Lo anulado se nota sin leer: en rojo, en su pastilla (cambio del 11-dic-2026: antes iba en gris)
            p.cierto(i.roja && i.fondo, donde + ', «Anulada» va en el rojo de lo anulado, en su pastilla');
            p.cierto(f.apagada, donde + ', y la fila anulada sigue apagada');
          } else {
            p.cierto(i.verde && !i.fondo, donde + ', «Cobrada» va en el verde de lo bueno, sin fondo');
            p.cierto(!f.apagada, donde + ', y su fila no va apagada');
          }
        }
        const altos = r.filas.map((f) => f.alto);
        p.cierto(Math.max(...altos) - Math.min(...altos) <= 1, donde + ', las filas miden lo mismo: ' + altos.map((x) => x.toFixed(1)).join(', '));
        // La pastilla de «Anulada» no corre su ícono: los íconos de las dos van uno bajo el otro y bajo el encabezado
        const izq = r.filas.map((f) => (f.insignias[0] || {}).iconoIzq);
        p.cierto(izq.every((x) => x != null && Math.abs(x - r.cabezaIzq) <= 1), donde + ', los íconos de «Cobrada» y «Anulada» empiezan donde el encabezado Estado (' + Math.round(r.cabezaIzq) + '): ' + izq.map((x) => Math.round(x)).join(', '));
        if (ancho >= 768) {
          p.cierto(r.filas.every((f) => f.seVe), donde + ', cada estado se ve sin deslizar la tabla');
        } else {
          p.cierto(r.filas.every((f) => f.fijas[0] === 'sticky' && f.fijas[1] === 'sticky') && !r.finSuelta, 'En el celular, el número y el total siguen fijos');
          for (const f of await p.evaluar(deslizar)) {
            p.cierto(f.entera, 'En el celular, al deslizar la tabla, la celda Estado de ' + f.id + ' se lee entera, entre el número y el total');
            p.cierto(f.cabe, 'Su insignia cabe en la celda, sin cortarse con «…»');
            p.cierto(f.nadaLaTapa, 'Y ninguna columna fija la tapa');
          }
        }
      }
      await p.ancho(1280);
    }
  },
  // 28b
  {
    /* Propuesta de la revisión de la columna Estado, pedida el 11-dic-2026: en el celular la columna Estado corre, y sin
       deslizar la anulada solo se distinguía por su fila en gris, que es color solo (EX-18). Ahora su total va
       tachado: el total queda fijo, se ve sin deslizar, y el tachado dice lo mismo que la cifra «Lo cobrado» de arriba, que
       no lo suma (desde el 11-dic-2026 la tabla no lleva pie). Como el
       lector de pantalla no anuncia el tachado, junto al monto va «anulada», escondido a la vista: quien recorre la
       columna del total lo oye ahí. El tachado no cambia el ancho ni el alto de la celda. */
    nombre: 'Propuesta: el total de la anulada va tachado y se ve sin deslizar, también en el celular, y el lector de pantalla oye «anulada» junto al monto (EX-29, EX-18)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      // La misma venta grande de la prueba 28: en el celular, la columna fija del importe es ancha
      const grande = venta(5, a('9:55'), [linea('p-0010', 200)], [['transferencia', 1200000]]);
      const d = datos({ caja: false, ventas: [...caso.ventas, grande], reversos: caso.reversos });
      const leer = async () => {
        const tabla = document.querySelector('[data-resultados] .tabla');
        const corre = tabla.closest('.tabla-scroll');
        const cuadro = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const filas = [];
        for (const tr of tabla.querySelectorAll('tbody tr')) {
          const td = tr.cells[tr.cells.length - 1];
          // El monto es el texto que se ve; lo escondido mide un píxel y es para el lector de pantalla
          const andar = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
          let monto = null;
          const escondido = [];
          while (andar.nextNode()) {
            const n = andar.currentNode;
            if (!n.textContent.trim()) continue;
            const b = n.parentElement.getBoundingClientRect();
            if (b.width <= 1 && b.height <= 1) {
              if (!n.parentElement.closest('[aria-hidden="true"]')) escondido.push(n.textContent.trim());
            } else if (!monto) monto = n;
          }
          // Tachado: el monto, o lo que lo envuelve dentro de la celda, lleva line-through
          let tachado = false;
          for (let e = monto && monto.parentElement; e && td.contains(e); e = e.parentElement) {
            if (getComputedStyle(e).textDecorationLine.includes('line-through')) tachado = true;
          }
          // Se ve sin deslizar: la fila a la vista de arriba abajo, la tabla en su lugar, y nada encima del monto
          tr.scrollIntoView({ block: 'center' });
          corre.scrollLeft = 0;
          await cuadro();
          const g = document.createRange();
          if (monto) g.selectNodeContents(monto);
          const b = g.getBoundingClientRect();
          const c = corre.getBoundingClientRect();
          const x = monto ? document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) : null;
          filas.push({
            id: tr.dataset.ruta.split('/').pop(),
            monto: monto ? monto.textContent.trim() : '',
            tachado,
            seVe: corre.scrollLeft === 0 && !!x && td.contains(x) && b.left >= c.left - 1 && b.right <= c.right + 1,
            escondido: escondido.join(' '),
            cabe: td.scrollWidth <= td.clientWidth + 1,
            alto: td.getBoundingClientRect().height
          });
        }
        return filas;
      };
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        await p.abrir('#ventas', { hoy: HOY, datos: d });
        // El total de cada venta, como lo escribe C.soles
        const totales = await p.evaluar((vs) => Object.fromEntries(vs.map((v) => [v.id, C.soles(v.total)])), [...caso.ventas, grande]);
        const r = await p.evaluar(leer);
        const donde = ancho < 768 ? 'En el celular' : 'En la computadora';
        p.igual(r.length, 5, donde + ', las cinco ventas');
        for (const f of r) {
          const anulada = f.id === 'v-000002';
          p.igual(f.monto, totales[f.id], donde + ', la venta ' + f.id + ' muestra su total');
          p.cierto(f.seVe, donde + ', y se ve sin deslizar la tabla');
          p.cierto(f.cabe, donde + ', y cabe en su celda');
          if (anulada) {
            p.cierto(f.tachado, donde + ', el total de la anulada va tachado');
            p.igual(f.escondido, 'anulada', donde + ', y junto al monto, escondido a la vista, dice «anulada» para el lector de pantalla');
          } else {
            p.cierto(!f.tachado, donde + ', el total de la venta ' + f.id + ', cobrada, no va tachado');
            p.igual(f.escondido, '', donde + ', ni lleva nada escondido');
          }
        }
        const altos = r.map((f) => f.alto);
        p.cierto(Math.max(...altos) - Math.min(...altos) <= 1, donde + ', el tachado no cambia el alto de la celda: ' + altos.map((x) => x.toFixed(1)).join(', '));
        /* Ni el ancho ni el alto: con la misma tabla, la celda del total de la anulada se deja solo con su monto, sin
           tachar y sin lo escondido, y la columna y la fila miden lo mismo que con ellos. Se devuelve como estaba en el
           mismo paso, antes de que la base vuelva a medir la tabla. */
        const m = await p.evaluar(() => {
          const tr = document.querySelector('[data-resultados] .tabla tbody tr[data-ruta="#ventas/v-000002"]');
          const td = tr.cells[tr.cells.length - 1];
          const ths = document.querySelectorAll('[data-resultados] .tabla thead th');
          const th = ths[ths.length - 1];
          const medir = () => ({ columna: th.getBoundingClientRect().width, fila: tr.getBoundingClientRect().height });
          const con = medir();
          const antes = { html: td.innerHTML, estilo: td.getAttribute('style') };
          const andar = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
          let monto = '';
          while (andar.nextNode() && !monto) if (andar.currentNode.textContent.trim()) monto = andar.currentNode.textContent;
          td.textContent = monto;
          td.style.textDecorationLine = 'none';
          const sin = medir();
          td.innerHTML = antes.html;
          if (antes.estilo == null) td.removeAttribute('style');
          else td.setAttribute('style', antes.estilo);
          return { con, sin };
        });
        p.cierto(Math.abs(m.con.columna - m.sin.columna) <= 0.5, donde + ', la columna del total mide lo mismo con el tachado y lo escondido (' + m.con.columna.toFixed(1) + ') que sin ellos (' + m.sin.columna.toFixed(1) + ')');
        p.cierto(Math.abs(m.con.fila - m.sin.fila) <= 0.5, donde + ', y la fila de la anulada, el mismo alto (' + m.con.fila.toFixed(1) + ' y ' + m.sin.fila.toFixed(1) + ')');
      }
      await p.ancho(1280);
    }
  },
  // 29
  {
    nombre: 'RF-VEN-08: la ficha dice su fecha una sola vez y se llama «Venta N.º», como en el Punto de venta',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      const e = await p.evaluar((x) => ({ fecha: C.fecha(x.fecha), hora: C.hora(x.fecha) }), v);
      const r = await p.evaluar(() => ({ titulo: document.querySelector('[data-ficha] h1').innerText.trim(), texto: document.querySelector('[data-ficha]').innerText }));
      p.igual(r.titulo, 'Venta N.º ' + v.numero, 'El título es «Venta N.º ' + v.numero + '»');
      p.igual(r.texto.split(e.fecha).length - 1, 1, 'La fecha de la venta sale una sola vez: ' + r.texto);
      p.igual(r.texto.split(e.hora).length - 1, 1, 'Y su hora, también: ' + r.texto);
    }
  },
  // 30
  {
    nombre: 'RF-VEN-08: la ficha anulada dice «Anulada» una sola vez, en un aviso en rojo con su ícono, que se nota sin leer (EX-18)',
    async prueba(p) {
      const t = turnoAbierto('t-0001', a('8:00'));
      const v = ventaDeGas('t-0001');
      const rv = reverso(1, v, a('9:40'), 'El cliente no se lo llevó', 't-0001');
      for (const caja of [false, true]) {
        await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja, ventas: [v], reversos: [rv], turnos: caja ? [t] : [] }) });
        const hora = await p.evaluar((x) => C.hora(x.fecha), v);
        const r = await p.evaluar(() => {
          const ficha = document.querySelector('[data-ficha]');
          const sonda = document.createElement('div');
          sonda.className = 'aviso aviso--mal';
          ficha.appendChild(sonda);
          const fondoMal = getComputedStyle(sonda).backgroundColor;
          sonda.remove();
          const avisos = [...ficha.querySelectorAll('.aviso')].filter((x) => /anulad/i.test(x.innerText));
          return {
            titulo: ficha.querySelector('h1').innerText.trim(),
            texto: ficha.innerText,
            avisos: avisos.map((x) => ({ clases: [...x.classList], icono: !!x.querySelector('svg'), deError: getComputedStyle(x).backgroundColor === fondoMal })),
            rojas: ficha.querySelectorAll('.aviso--mal, .insignia--mal').length
          };
        });
        const como = caja ? 'Con la caja prendida' : 'Con la caja apagada';
        p.igual(r.titulo, 'Venta N.º ' + v.numero, como + ', el título es «Venta N.º ' + v.numero + '»');
        p.igual((r.texto.match(/anulad/gi) || []).length, 1, como + ', la ficha dice «Anulada» una sola vez: ' + r.texto);
        p.igual(r.avisos.length, 1, como + ', en un aviso');
        p.cierto(r.avisos.length === 1 && r.avisos[0].icono, como + ', con su ícono (EX-18)');
        // Lo anulado se nota sin leer: el aviso va en rojo, como la insignia de la tabla; la palabra y el ícono lo
        // dicen (EX-18). (Cambio del 11-dic-2026: la persona pidió los anulados en rojo; antes el aviso era neutro.)
        p.cierto(r.avisos.length === 1 && r.avisos[0].deError, como + ', en el rojo de lo anulado: ' + JSON.stringify(r.avisos));
        p.igual(r.rojas, 1, como + ', solo ese aviso va en rojo');
        p.igual(r.texto.split(hora).length - 1, 1, como + ', la hora de la venta sale una sola vez');
        if (caja) {
          const abierta = await p.evaluar((x) => C.hora(x.abierto), t);
          p.igual(r.texto.split(abierta).length - 1, 1, 'La venta y su anulación cayeron en la misma caja: se nombra una sola vez: ' + r.texto);
        }
      }
    }
  },
  // 31
  {
    nombre: 'Propuesta: la ficha dice «a la 1:05», no «a las 1:05», cuando nombra la caja (EX-19)',
    async prueba(p) {
      const t = turnoAbierto('t-0001', a('13:05', -1));
      const v = venta(1, a('13:20', -1), [linea('p-0007', 2)], [['efectivo', 500]], { turno: 't-0001', recibido: 500 });
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [t] }) });
      const hora = await p.evaluar((x) => C.hora(x.abierto), t);
      const txt = await textoFicha(p);
      p.cierto(txt.includes('a la ' + hora), 'Dice «a la ' + hora + '»: ' + txt);
      p.cierto(!txt.includes('a las ' + hora), 'Y no «a las ' + hora + '»');
    }
  },
  // 32
  {
    nombre: 'Propuesta: el medio de pago lleva su ícono, que sale de los datos del medio y no de su id (RF-CAJ-01)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      /* Plin trae su propio ícono en sus datos (el campo que se propone para Ajustes). La tarjeta y los vales los agregó
         el dueño y no traen ninguno: llevan el de los medios de su mismo destino, la cuenta o la caja. */
      const medios = [
        ...mediosDeFabrica().map((m) => (m.id === 'plin' ? Object.assign(m, { icono: 'landmark' }) : m)),
        { id: 'tarjeta', nombre: 'Tarjeta', caeEn: 'cuenta', orden: 5, por: 'p1', estado: 'activo' },
        { id: 'vales', nombre: 'Vales', caeEn: 'caja', orden: 6, por: 'p1', estado: 'activo' }
      ];
      const w = venta(5, a('9:55'), [linea('p-0003', 1)], [['tarjeta', 1050]]);
      const x = venta(6, a('9:57'), [linea('p-0003', 1)], [['vales', 1050]]);
      const sinCobro = venta(7, a('9:58'), [linea('p-0003', 1)], []);
      const d = datos({ caja: false, ventas: [...caso.ventas, w, x, sinCobro], reversos: caso.reversos, medios });
      await p.abrir('#ventas', { hoy: HOY, datos: d });
      // El trazo del ícono como lo deja la página, para compararlo con el de cada fila
      const deLandmark = await p.evaluar(() => {
        const d = document.createElement('div');
        d.innerHTML = C.icono('landmark');
        return d.firstElementChild.innerHTML;
      });
      const r = await p.evaluar(() => {
        // El azul del botón secundario, de los tokens del tema
        const sonda = document.createElement('span');
        sonda.style.color = 'var(--secondary-foreground)';
        document.body.appendChild(sonda);
        const azul = getComputedStyle(sonda).color;
        sonda.remove();
        return [...document.querySelectorAll('[data-resultados] .tabla tbody tr')].map((tr) => ({
          id: tr.dataset.ruta.split('/').pop(),
          texto: tr.cells[3].innerText.trim(),
          medios: [...tr.cells[3].querySelectorAll('svg')].map((s) => ({
            trazo: s.innerHTML,
            junto: (s.parentElement.innerText || '').trim(),
            azul: getComputedStyle(s).color === azul,
            comoSuTexto: getComputedStyle(s).color === getComputedStyle(s.parentElement).color
          }))
        }));
      });
      const de = (id) => r.find((x) => x.id === id).medios;
      const conCobro = r.filter((x) => x.id !== sinCobro.id);
      p.cierto(conCobro.every((x) => x.medios.length > 0), 'Toda fila cobrada lleva el ícono de su medio: ' + JSON.stringify(conCobro.map((x) => x.medios.length)));
      p.igual(de('v-000003').map((m) => m.junto), ['Efectivo', 'Yape'], 'Con dos medios, cada uno lleva su ícono junto a su nombre');
      p.cierto(de('v-000001')[0].trazo !== de('v-000002')[0].trazo, 'El efectivo y Yape llevan íconos distintos');
      p.igual(de('v-000004')[0].trazo, deLandmark, 'Plin lleva el ícono que traen sus datos');
      p.igual(de('v-000005')[0].trazo, de('v-000002')[0].trazo, 'La tarjeta, que cae en la cuenta, lleva el ícono de Yape');
      p.igual(de('v-000006')[0].trazo, de('v-000001')[0].trazo, 'Los vales, que caen en la caja, llevan el del efectivo');
      p.igual(r.find((x) => x.id === sinCobro.id).texto, '—', 'Sin nada cobrado, la celda dice «—» y no queda vacía (EX-19)');
      // La anulada (la 2) va apagada entera, también su ícono; las demás, en el azul del botón secundario
      p.cierto(de('v-000002').every((m) => !m.azul && m.comoSuTexto), 'En la anulada, el ícono se apaga con su fila');
      p.cierto(conCobro.filter((x) => x.id !== 'v-000002').every((x) => x.medios.every((m) => m.azul)), 'En las demás, el ícono va en el azul del botón secundario, de los tokens');
      // El ícono no sube el nombre: queda en la misma línea que el monto del total de su fila, la última celda (desde
      // el 11-dic-2026 la quinta es Estado). Se mide el monto que se ve, sin el «anulada» escondido de la anulada
      // (prueba 28b), que va fuera del renglón.
      const desfase = await p.evaluar(() => [...document.querySelectorAll('[data-resultados] .tabla tbody tr')].filter((tr) => tr.cells[3].querySelector('.con-icono')).map((tr) => {
        const arriba = (nodo) => { const g = document.createRange(); g.selectNodeContents(nodo); return g.getBoundingClientRect().top; };
        const total = tr.cells[tr.cells.length - 1];
        const monto = [...total.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) || total;
        return Math.abs(arriba(tr.cells[3].querySelector('.con-icono').lastChild) - arriba(monto));
      }));
      p.cierto(desfase.every((d) => d <= 1), 'El nombre del medio va en la línea del total: ' + desfase.map((d) => d.toFixed(1)));
      // En la ficha, lo cobrado y lo devuelto llevan el mismo ícono que el medio en la lista
      await p.abrir('#ventas/v-000003', { hoy: HOY, datos: d });
      const cobrado = await p.evaluar(() => [...document.querySelectorAll('[data-ficha] .tabla[aria-label="Cómo se cobró"] tbody tr')].map((tr) => (tr.cells[0].querySelector('svg') || {}).innerHTML || ''));
      p.igual(cobrado, de('v-000003').map((m) => m.trazo), 'En la ficha, cada medio de lo cobrado lleva su ícono, el mismo de la lista');
      await p.abrir('#ventas/v-000002', { hoy: HOY, datos: d });
      const devuelto = await p.evaluar(() => [...document.querySelectorAll('[data-ficha] .tabla[aria-label="Lo que se devolvió"] tbody tr')].map((tr) => (tr.cells[0].querySelector('svg') || {}).innerHTML || ''));
      p.igual(devuelto, de('v-000002').map((m) => m.trazo), 'Y cada medio de lo devuelto');
    }
  },
  // 33
  {
    nombre: 'Propuesta: en la ficha, «Anular la venta» va en tinte azul y sin el rojo de error, también en su diálogo (EX-18)',
    async prueba(p) {
      const v = ventaDeGas();
      // El color de un botón y de su ícono, frente al rojo de error del tema
      const colores = (sel) => {
        const sonda = document.createElement('span');
        sonda.style.color = 'var(--error)';
        document.body.appendChild(sonda);
        const rojo = getComputedStyle(sonda).color;
        sonda.style.color = 'var(--secondary-foreground)';
        sonda.style.backgroundColor = 'var(--secondary)';
        const azul = getComputedStyle(sonda).color;
        const hielo = getComputedStyle(sonda).backgroundColor;
        sonda.remove();
        return [...document.querySelectorAll(sel)].map((b) => {
          const ic = b.querySelector('svg');
          const caja = b.getBoundingClientRect();
          return {
            clases: [...b.classList],
            rojo: [getComputedStyle(b).color, getComputedStyle(b).backgroundColor, ic ? getComputedStyle(ic).color : ''].includes(rojo),
            tinteAzul: getComputedStyle(b).color === azul && getComputedStyle(b).backgroundColor === hielo,
            alto: caja.height,
            dentro: caja.right <= document.documentElement.clientWidth + 1
          };
        });
      };
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
        const donde = ancho < 768 ? 'En el celular' : 'En la computadora';
        const [b] = await p.evaluar(colores, '[data-ficha] [data-accion="anular"]');
        p.cierto(b.clases.includes('btn-2') && !b.clases.some((c) => /btn-1|btn-peligro/.test(c)), donde + ', es secundario: ' + b.clases);
        p.cierto(b.tinteAzul, donde + ', en el tinte azul que se ve: el fondo y el texto del botón secundario, de los tokens');
        p.cierto(!b.rojo, donde + ', sin el rojo de error');
        p.cierto(b.alto >= 48, donde + ', de 48 de alto: ' + b.alto);
        p.cierto(b.dentro, donde + ', sin salirse de la pantalla');
        // En el diálogo, «Volver» en tinte azul y «Anular la venta» es lo principal: ninguno en rojo
        await p.tocar('[data-ficha] [data-accion="anular"]');
        await p.esperar(() => !!document.querySelector('[data-accion="anular-ok"]'));
        const [volver, ok] = await p.evaluar(colores, '[data-accion="anular-volver"], [data-accion="anular-ok"]');
        p.cierto(volver.clases.includes('btn-2'), donde + ', «Volver» va en tinte azul: ' + volver.clases);
        p.cierto(ok.clases.includes('btn-1'), donde + ', «Anular la venta» es lo principal del diálogo: ' + ok.clases);
        p.cierto(!volver.rojo && !ok.rojo, donde + ', ningún botón del diálogo va en rojo');
      }
      await p.ancho(1280);
    }
  },

  /* ---------- Las que suma este archivo ---------- */

  {
    nombre: 'Propuesta: buscar en el Historial por número de venta',
    async prueba(p) {
      await p.abrir('#ventas', { hoy: HOY });
      const ventas = await p.coleccion('ventas');
      const v = ventas.slice().sort((x, y) => x.fecha - y.fecha)[Math.floor(ventas.length / 4)];
      await buscar(p, String(v.numero));
      p.igual(await filas(p), [v.id], 'Sale solo la venta de ese número, aunque sea vieja');
      await buscar(p, '');
      p.cierto((await filas(p)).length > 1, 'Sin búsqueda vuelven todas');
    }
  },
  {
    nombre: 'Propuesta: buscar en el Historial por producto, sin tildes ni mayúsculas, o por su código',
    async prueba(p) {
      const caso = cuatroDeHoy();
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ...caso }) });
      await buscar(p, 'LECHE evap');
      p.igual(await filas(p), ['v-000003'], 'Encuentra la venta con «Leche evaporada 400 g»');
      await buscar(p, 'balon');
      p.igual((await filas(p)).length, 0, 'Sin coincidencias no sale ninguna');
      await p.ver('No hay ventas');
      await p.tocar('[data-accion="ver-todas"]');
      p.igual((await filas(p)).length, 4, '«Ver todas» quita la búsqueda');
      // Con el código de barras del producto, como con un lector
      await buscar(p, '2000000000028');
      p.igual(await filas(p), ['v-000004'], 'Encuentra la venta del aceite por su código');
    }
  },
  {
    /* Pedido de la persona del 11-dic-2026 («hay que hacer paginados en las tablas»; «Sí, hazlo»). Antes esta prueba
       pedía que la lista no dibujara las ventas de una vez y que el botón de la tanda siguiente trajera más. Ahora pide
       que no las dibuje de una vez (D.filasPorPagina por página), que «Siguiente» traiga otras, que la página siga al
       abrir una venta y volver, también después de anularla, y que vuelva a la 1 al cambiar el período o la búsqueda. */
    nombre: 'Propuesta: el Historial no dibuja todas las ventas de una vez; la página sigue al abrir una venta y volver, aunque la anule, y vuelve a la 1 al cambiar el período o la búsqueda (EX-29)',
    async prueba(p) {
      await p.abrir('#ventas', { hoy: HOY, reglas: { 'llevar-caja': false } });
      const total = (await p.coleccion('ventas')).length;
      const porPagina = await p.evaluar(() => D.filasPorPagina);
      const barra = async () => String(await p.texto('[data-resultados] .paginas__cuantas'));
      p.igual((await filas(p)).length, porPagina, 'No dibuja las ' + total + ' ventas de una vez: ' + porPagina + ' por página');
      await p.tocar('Siguiente', '[data-resultados]');
      await p.tocar('Siguiente', '[data-resultados]');
      const enLa3 = await filas(p);
      const dice = await barra();
      p.cierto(dice.startsWith((2 * porPagina + 1) + ' a '), '«Siguiente» dos veces lleva a la página 3: ' + dice);
      p.cierto(!enLa3.some((x) => x === 'v-000001'), 'Con otras ventas que la página 1');
      // Abre una venta cobrada de la página 3, la anula y vuelve: sigue en la página 3, con esa venta anulada en su lugar
      const id = await p.evaluar((ids) => ids.find((i) => !C.reversoDe(i)), enLa3);
      await p.tocar('.tabla tbody tr[data-ruta="#ventas/' + id + '"] td:nth-child(3)');
      await p.esperar((i) => !!document.querySelector('[data-ficha="' + i + '"]'), id);
      await anular(p, 'Se cobró dos veces');
      await p.tocar('[data-accion="volver-ventas"]');
      await p.esperar(() => !!document.querySelector('[data-resultados] .paginas'));
      p.igual(await filas(p), enLa3, 'Al volver, sigue en la página 3, con las mismas ventas');
      p.igual(await barra(), dice, 'Y la barra dice lo mismo');
      p.cierto((await textoFila(p, id)).includes('Anulada'), 'La venta anulada sigue en su lugar, y lo dice');
      // Otro período vuelve a la página 1
      await p.tocar('Mes', '[data-ventas-periodo]');
      p.cierto((await barra()).startsWith('1 a '), 'Con otro período, vuelve a la página 1: ' + (await barra()));
      // Otra búsqueda, también
      await p.tocar('Todo', '[data-ventas-periodo]');
      await p.tocar('Siguiente', '[data-resultados]');
      p.cierto((await barra()).startsWith((porPagina + 1) + ' a '), 'En Todo, «Siguiente» lleva a la página 2');
      await buscar(p, 'a');
      p.cierto((await barra()).startsWith('1 a '), 'Con otra búsqueda, vuelve a la página 1: ' + (await barra()));
    }
  },
  {
    nombre: 'Propuesta: una venta que no existe avisa y lleva de vuelta al Historial',
    async prueba(p) {
      await p.abrir('#ventas/v-999999', { hoy: HOY, datos: datos() });
      await p.ver('No encontramos esa venta');
      await p.tocar('[data-accion="volver-ventas"]');
      await p.esperar(() => location.hash === '#ventas');
    }
  },
  {
    nombre: 'Propuesta: deshacer la anulación deja el reverso en «eliminado», sin borrarlo (EX-11)',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      const antes = (await p.coleccion('ventas'))[0];
      await anular(p, 'Me equivoqué de venta');
      await p.tocar('Deshacer');
      await p.esperar(() => !C.reversoDe('v-000007'));
      const rs = await reversosDe(p, v.id);
      p.igual(rs.length, 1, 'El reverso sigue guardado');
      p.igual(rs[0].estado, 'eliminado', 'Queda en «eliminado»');
      p.igual((await p.coleccion('ventas'))[0], antes, 'La venta no cambia');
      await p.esperar(() => document.querySelectorAll('[data-accion="anular"]').length === 1);
      await p.noVer('Anulada');
    }
  },
  /* ---------- Las de la revisión independiente (revision-adversaria, revisor-de-pantallas) ---------- */

  {
    nombre: 'Propuesta: dos toques seguidos en «Anular la venta» abren un solo diálogo',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      await p.evaluar(() => {
        const b = document.querySelector('[data-accion="anular"]');
        b.click();
        b.click();
      });
      await p.esperar(() => !!document.querySelector('[data-motivo-anular]'));
      p.igual(await p.evaluar(() => document.querySelectorAll('.modal-fondo').length), 1, 'Un solo diálogo');
    }
  },
  {
    nombre: 'RF-REV-01: si la caja se cierra con el diálogo abierto, no se devuelve efectivo sin caja',
    async prueba(p) {
      const t = turnoAbierto('t-0001', a('8:00'));
      const v = ventaDeGas('t-0001');
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [t] }) });
      await pedirAnular(p);
      await p.escribir('[data-motivo-anular]', 'Se cobró dos veces');
      // Mientras tanto, la caja se cierra (como lo haría caja.js)
      await cerrarCaja(p, t.id, { efectivo: 15000 });
      await p.tocar('[data-accion="anular-ok"]');
      await p.esperar(() => !document.querySelector('[data-motivo-anular]'));
      p.igual(await reversosDe(p, v.id), [], 'No se guardó un reverso sin caja');
      await p.ver('Abra la caja');
    }
  },
  {
    nombre: 'RF-CAJ-04: deshacer una anulación cuya caja ya se cerró no cambia ese cierre',
    async prueba(p) {
      const t = turnoAbierto('t-0001', a('8:00'));
      const v = ventaDeGas('t-0001');
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [t] }) });
      await anular(p, 'Se cobró dos veces');
      await cerrarCaja(p, t.id, { efectivo: 10000 });
      const cierre = await p.evaluar(() => C.esperadoEnCaja('t-0001'));
      await p.tocar('Deshacer');
      const [r] = await reversosDe(p, v.id);
      p.igual(r.estado, 'activo', 'El reverso sigue activo');
      p.igual((await p.evaluar(() => C.esperadoEnCaja('t-0001'))).esperadoPorMedio, cierre.esperadoPorMedio, 'La caja cerrada no cambia');
      await p.ver('ya se cerró');
    }
  },
  {
    nombre: 'Propuesta: deshacer guarda el reverso tal como quedó guardado, solo con otro estado',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      await anular(p, 'Se cobró dos veces');
      const [antes] = await reversosDe(p, v.id);
      await p.tocar('Deshacer');
      await p.esperar(() => !C.reversoDe('v-000007'));
      const [despues] = await reversosDe(p, v.id);
      const sinEstado = (x) => Object.fromEntries(Object.entries(x).filter(([k]) => !/^(estado|actualizado|modificado)/.test(k)));
      p.igual(sinEstado(despues), sinEstado(antes), 'Solo cambia el estado');
    }
  },
  {
    nombre: 'Propuesta: en la ficha, lo vendido, lo cobrado y lo devuelto son tablas, sin una caja dentro de otra (EX-29)',
    async prueba(p) {
      const v = ventaDeGas();
      const r = reverso(1, v, a('9:40'), 'Se cobró dos veces');
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v], reversos: [r] }) });
      const t = await p.evaluar(() => ({
        tablas: [...document.querySelectorAll('[data-ficha] .tabla')].map((x) => x.getAttribute('aria-label')),
        cabezas: [...document.querySelectorAll('[data-ficha] .tabla')].map((x) => x.querySelectorAll('thead th').length),
        anidadas: document.querySelectorAll('[data-ficha] .tarjeta .tabla-caja, [data-ficha] .tarjeta .tarjeta, [data-ficha] .tabla-caja .tarjeta').length
      }));
      p.igual(t.tablas, ['Lo que se devolvió', 'Lo que se vendió', 'Cómo se cobró'], 'Tres tablas');
      p.cierto(t.cabezas.every((n) => n >= 2), 'Cada una con su encabezado');
      p.igual(t.anidadas, 0, 'Ninguna caja dentro de otra caja');
    }
  },
  {
    nombre: 'Propuesta: el Historial usa solo botones del catálogo, sin el de solo borde, y su buscador tiene nombre',
    async prueba(p) {
      const v = ventaDeGas();
      await p.abrir('#ventas', { hoy: HOY });
      p.igual(await p.evaluar(() => document.querySelectorAll('#app .btn-3').length), 0, 'La lista no usa el botón de solo borde');
      p.igual(await p.evaluar(() => {
        const i = document.querySelector('[data-buscar-ventas]');
        return i.getAttribute('aria-label') || (i.labels[0] && i.labels[0].innerText.trim()) || '';
      }), 'Buscar ventas', 'El buscador se llama «Buscar ventas»');
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ caja: false, ventas: [v] }) });
      p.igual(await p.evaluar(() => document.querySelectorAll('#app .btn-3').length), 0, 'La ficha tampoco');
      await pedirAnular(p);
      p.igual(await p.evaluar(() => {
        const i = document.querySelector('[data-motivo-anular]');
        const e = document.getElementById(i.getAttribute('aria-describedby') || '-');
        return !!e && e.classList.contains('campo__error');
      }), true, 'El motivo anuncia su error');
    }
  },
  {
    nombre: 'Propuesta: en el celular, la lista y la ficha se leen sin girar el teléfono',
    async prueba(p) {
      await p.ancho(375);
      await p.abrir('#ventas', { hoy: HOY });
      let r = await p.evaluar(fuera);
      p.igual(r.culpables, [], 'La lista no se sale de la pantalla');
      p.igual(r.sale, [], 'Ninguna fila se sale');
      await p.capturar('lista');
      const d = await todo(p);
      const anuladas = new Set(d.reversos.filter((x) => x.estado === 'activo').map((x) => x.venta));
      const v = d.ventas.filter((x) => x.cobros.length > 1 && !anuladas.has(x.id)).sort((x, y) => y.fecha - x.fecha)[0] || d.ventas[0];
      await p.abrir('#ventas/' + v.id, { hoy: HOY });
      r = await p.evaluar(fuera);
      p.igual(r.culpables, [], 'La ficha no se sale de la pantalla');
      p.igual(r.sale, [], 'Nada de la ficha se sale');
      await p.capturar('ficha');
      await pedirAnular(p);
      await p.capturar('anular');
      await p.abrir('#ventas/' + [...anuladas][0], { hoy: HOY });
      r = await p.evaluar(fuera);
      p.igual(r.sale, [], 'Nada de la ficha anulada se sale');
      p.igual(r.culpables, [], 'La ficha anulada no se sale de la pantalla');
      if (r.barra.length) console.warn('La barra de la maqueta se sale a 375 px: ' + r.barra.join(', '));
      await p.capturar('ficha-anulada');
      await p.ancho(1280);
    }
  },

  /* ---------- Las de la revisión final del 10-dic-2026 (como el ERP y con más color; problemas 2, 8 y 11) ---------- */

  // 34
  {
    /* Cambio del 11-dic-2026, a pedido de la persona, mirando estas píldoras: «Estos no deben ser los únicos filtros,
       sino que también debe existir uno personalizado donde aparecen 2 calendarios, uno desde y otro hasta». Antes
       pedía cuatro píldoras, Hoy, Semana, Mes y Todo; ahora pide además «Fechas», al final, de la base (D.periodos y
       C.elegirPeriodo). Lo que hace Fechas lo prueban las del final de este archivo (47 a 54). Pedido de la persona
       del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez. Esta
       prueba no toca Desde ni Hasta y no cambia; solo este comentario, que contaba las del final hasta la 51, y
       después hasta la 52 (el 11-dic-2026 se sumaron la 53 y la 54). */
    nombre: 'Propuesta: el Historial elige el período con píldoras Hoy, Semana, Mes, Todo y Fechas, como Gastos y compras, y la tabla y sus cifras de arriba lo siguen (EX-08)',
    async prueba(p) {
      const d = datos({ caja: false, ventas: [...cuatroDeHoy().ventas, ...otrosDias()], reversos: cuatroDeHoy().reversos });
      await p.abrir('#ventas', { hoy: HOY, datos: d });
      const g = await p.evaluar(() => {
        const grupo = document.querySelector('[data-ventas-periodo] [role="radiogroup"]');
        return grupo && {
          nombre: grupo.getAttribute('aria-label') || '',
          opciones: [...grupo.querySelectorAll('input[type="radio"]')].map((i) => ({ valor: i.value, texto: i.closest('label').innerText.trim(), elegida: i.checked })),
          alto: Math.min(...[...grupo.querySelectorAll('.pildora')].map((x) => x.getBoundingClientRect().height))
        };
      });
      p.cierto(!!g, 'Hay píldoras de período, radios nativos en un grupo');
      p.igual(g.opciones.map((o) => o.texto), ['Hoy', 'Semana', 'Mes', 'Todo', 'Fechas'], 'Hoy, Semana, Mes, Todo y Fechas, como en Gastos y compras');
      p.cierto(g.nombre.length > 0, 'El grupo tiene nombre');
      p.cierto(g.alto >= 48, 'Cada píldora mide 48 de alto: ' + g.alto);
      p.igual(g.opciones.filter((o) => o.elegida).map((o) => o.valor), ['todo'], 'De fábrica, Todo: el buscador encuentra cualquier venta sin cambiar de período');
      /* Lo que muestra cada período: sus filas, y arriba cuántas ventas y lo cobrado, sin la anulada. Pedido de la
         persona del 11-dic-2026 («Que tan necesario es ese total al final, ya que en los kpis está, y hay que hacer
         paginados en las tablas»; «Sí, hazlo»): antes el pie decía «Total 3 ventas» y S/ 31.50, lo mismo que las
         cifras de arriba. Ahora la tabla no lleva pie, y las cifras de arriba dicen esos mismos números. */
      const casos = [
        ['Hoy', ['v-000004', 'v-000003', 'v-000002', 'v-000001'], '3', 'S/ 31.50'],
        ['Semana', ['v-000004', 'v-000003', 'v-000002', 'v-000001', 'v-000005', 'v-000006'], '5', 'S/ 37.50'],
        ['Mes', ['v-000004', 'v-000003', 'v-000002', 'v-000001', 'v-000005', 'v-000006', 'v-000007'], '6', 'S/ 41.30'],
        ['Todo', ['v-000004', 'v-000003', 'v-000002', 'v-000001', 'v-000005', 'v-000006', 'v-000007', 'v-000008'], '7', 'S/ 101.30']
      ];
      for (const [periodo, ids, cuantas, total] of casos) {
        await p.tocar(periodo, '[data-ventas-periodo]');
        p.igual(await filas(p), ids, periodo + ': solo las ventas del período, de la más nueva a la más vieja');
        p.igual(await p.evaluar(pieDeLaTabla), [], periodo + ': sin fila de total al pie');
        p.igual(await p.evaluar(cifrasDeArriba), [total, cuantas], periodo + ': arriba, lo cobrado y cuántas ventas de ese período, sin la anulada');
      }
      // Lo elegido sigue al abrir una venta y volver, como la búsqueda
      await p.tocar('Hoy', '[data-ventas-periodo]');
      await p.tocar('.tabla tbody tr[data-ruta="#ventas/v-000003"] td:nth-child(3)');
      await p.esperar(() => !!document.querySelector('[data-ficha="v-000003"]'));
      await p.tocar('[data-accion="volver-ventas"]');
      await p.esperar(() => !!document.querySelector('[data-ventas-periodo]'));
      p.igual(await p.evaluar(() => document.querySelector('[data-ventas-periodo] input:checked').value), 'hoy', 'Al volver, sigue elegido Hoy');
      p.igual((await filas(p)).length, 4, 'Con las ventas de hoy');
      // Con una búsqueda, las cifras de arriba cuentan lo hallado (lo buscado ya se lee en su campo)
      await buscar(p, 'arroz');
      p.igual(await filas(p), ['v-000001'], 'Busca dentro del período');
      p.igual(await p.evaluar(cifrasDeArriba), ['S/ 6.60', '1'], 'Arriba, lo cobrado de esa venta y «1»; sin pie');
      p.igual(await p.evaluar(pieDeLaTabla), [], 'Sin pie también con una búsqueda');
      // En el celular, las píldoras ocupan todo el ancho y el buscador también, uno bajo el otro
      await p.ancho(375);
      const c = await p.evaluar(() => {
        const ancho = document.querySelector('[data-ventas]').getBoundingClientRect().width;
        const pild = document.querySelector('[data-ventas-periodo] .pildoras').getBoundingClientRect();
        const busc = document.querySelector('[data-buscar-ventas]').getBoundingClientRect();
        return { ancho, pildoras: pild.width, buscador: busc.width, debajo: busc.top >= pild.bottom };
      });
      p.cierto(Math.abs(c.pildoras - c.ancho) <= 1, 'En el celular, las píldoras van a todo el ancho: ' + c.pildoras + ' de ' + c.ancho);
      p.cierto(Math.abs(c.buscador - c.ancho) <= 1 && c.debajo, 'Y el buscador debajo, a todo el ancho: ' + c.buscador);
      await p.ancho(1280);
    }
  },
  // 35
  {
    /* Cambio del 11-dic-2026, a pedido de la persona («Sí, las dos»): las cifras de arriba ya no crecen con los medios
       de cobro, que el dueño prende y apaga en Ajustes. Antes iba una celda por medio prendido (con seis medios, siete
       celdas en dos filas) y un medio sin ventas salía con «—». Ahora son tres cifras fijas, y lo de cada medio va en
       «Cómo le pagaron», cerrado de entrada, con solo los medios con que se cobró (EX-23). Lo cobrado es el total de
       la tabla: antes la prueba pedía que ninguna cifra lo repitiera, porque la franja lo repartía por medio. Desde el
       pedido de la persona del 11-dic-2026 («Que tan necesario es ese total al final, ya que en los kpis está»; «Sí,
       hazlo») la tabla ya no lo repite al pie: antes se pedía que Lo cobrado dijera lo mismo que el pie, y ahora, que
       sume los totales de las ventas vigentes de la tabla y que no haya pie. Y desde el pedido de la persona del
       11-dic-2026 «Y si son necesarios los iconos en los kpis?» («Sí, quítalos»), las cifras no llevan ícono: antes
       se pedía uno en mosaico por celda, con el tono de lo que cuenta (verde, azul y rojo) y ninguno en ámbar; ahora,
       que ninguna celda lleve ícono, y que los medios de Cómo le pagaron sigan con el suyo. */
    nombre: 'Propuesta: arriba, tres cifras fijas (lo cobrado, las ventas y lo anulado), una por celda y sin ícono, y debajo «Cómo le pagaron», cerrado, con una fila por medio usado, con su ícono, que suma lo cobrado (EX-30, EX-23, EX-29)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      const deAyer = otrosDias()[0];
      const d = datos({ caja: false, ventas: [...caso.ventas, deAyer], reversos: caso.reversos });
      await p.abrir('#ventas', { hoy: HOY, datos: d });
      const iconos = await p.evaluar(() => Object.fromEntries(['efectivo', 'yape', 'plin', 'transferencia'].map((id) => {
        const x = document.createElement('div');
        x.innerHTML = C.icono(C.iconoDelMedio(id));
        return [id, x.firstElementChild.innerHTML];
      })));
      let f = await p.evaluar(leerFranja);
      p.cierto(!!f, 'Hay una franja de cifras (.cifras)');
      p.igual(f.celdas.map((c) => c.id), ['cobrado', 'ventas', 'anuladas'], 'Tres celdas fijas, ninguna por medio: lo cobrado, las ventas y lo anulado');
      p.cierto(f.celdas.every((c) => c.cifras === 1), 'Una sola cifra por celda (EX-21)');
      p.igual(f.celdas.map((c) => c.etiqueta), ['Lo cobrado', 'Ventas', 'Anuladas'], 'Cada celda dice de qué es');
      // Todo (de fábrica): las cinco ventas; la 2, anulada, no suma ni cuenta
      p.igual(f.celdas.map((c) => c.valor), ['S/ 32.70', '4', 'S/ 5.00'], 'Lo cobrado y las ventas, sin la anulada; lo anulado, aparte');
      /* Revisión independiente del 11-dic-2026, parte 2, B1 y B2: antes pedía en Anuladas «1 venta, fuera del total.»,
         que hablaba de un total que ya no está, y la cifra Ventas no decía que contaba sin las anuladas, mientras la
         barra de páginas sí las cuenta. Ahora pide que Ventas diga cuántas anuladas deja fuera, con la frase de lo
         anulado de todas estas pantallas («sin contar»), y que no haya otra frase en Anuladas. */
      p.igual(f.celdas.map((c) => c.nota), ['', 'Sin contar 1 anulada.', ''], 'Ventas dice que no cuenta la anulada; ninguna otra cifra lo repite');
      // Ninguna celda lleva ícono: la etiqueta ya dice qué es cada cifra (pedido del 11-dic-2026, «Sí, quítalos»)
      p.igual(f.celdas.map((c) => [c.id, c.mosaico]), [['cobrado', false], ['ventas', false], ['anuladas', false]], 'Ninguna cifra de arriba lleva ícono');
      // Lo cobrado es el total de la tabla de las ventas, con su nombre: no es otro total con otras palabras, y la tabla
      // no lo repite al pie
      const totales = await p.evaluar(() => [...document.querySelectorAll('[data-resultados] .tabla tbody tr')]
        .filter((tr) => !tr.querySelector('.insignia--anulada'))
        .map((tr) => tr.cells[tr.cells.length - 1].innerText.replace(/\s+/g, ' ').trim()));
      p.igual(totales.length, 4, 'La tabla tiene las cuatro ventas vigentes, además de la anulada');
      p.igual(sumar([f.celdas[0].valor]), sumar(totales), 'Lo cobrado suma el total de cada venta vigente de la tabla');
      p.igual(await p.evaluar(pieDeLaTabla), [], 'Y la tabla no lo repite al pie');
      p.cierto(!f.celdas.some((c) => /total|vendido|vendió/i.test(c.etiqueta)), 'Ninguna celda se llama total ni vendido');
      // Cómo le pagaron: entre la franja y la tabla de las ventas, cerrado de entrada
      let m = await p.evaluar(leerPorMedio, '[data-ventas-medios]');
      p.cierto(!!m && m.seVe, 'Debajo de la franja está «Cómo le pagaron»');
      p.igual([m.titulo, m.abierto], ['Cómo le pagaron', false], 'Cerrado de entrada');
      p.cierto(await p.evaluar(() => {
        const [franja, medios, tabla] = ['[data-ventas-cifras]', '[data-ventas-medios]', '[data-resultados]'].map((s) => document.querySelector(s));
        const sigue = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        return sigue(franja, medios) && sigue(medios, tabla);
      }), 'Va entre la franja y la tabla de las ventas');
      await p.tocar('[data-ventas-medios] summary');
      m = await p.evaluar(leerPorMedio, '[data-ventas-medios]');
      p.cierto(m.abierto, 'Un toque en su título lo abre');
      // Revisión independiente del 11-dic-2026, parte 2, B7: antes pedía «Medio de pago»; el medio con que se cobra es
      // un medio de cobro, como en EX-23, en Reportes y en la tabla de las ventas
      p.igual(m.cabeza, ['Medio de cobro', 'Ventas', 'Cobrado'], 'Sus columnas');
      // Solo los medios con que se cobró, en su orden: Transferencia, prendido y sin ventas, no sale (EX-23)
      p.igual(m.filas.map((x) => [x.id, x.nombre, x.ventas, x.cobrado]), [
        ['efectivo', 'Efectivo', '3', 'S/ 17.80'],
        ['yape', 'Yape', '1', 'S/ 4.40'],
        ['plin', 'Plin', '1', 'S/ 10.50'],
      ], 'Una fila por medio usado, con en cuántas ventas y cuánto, sin la anulada');
      p.cierto(m.filas.every((x) => x.derecha), 'Lo cobrado va a la derecha (EX-29)');
      p.igual(m.filas.map((x) => x.trazo), ['efectivo', 'yape', 'plin'].map((id) => iconos[id]), 'El ícono de cada medio es el de C.iconoDelMedio, el mismo de la tabla de las ventas');
      p.cierto(m.filas.every((x) => x.enTinta), 'Cada ícono va en la tinta de su nombre, nunca en otro color (design-taste, «Íconos»)');
      p.igual(sumar(m.filas.map((x) => x.cobrado)), sumar([f.celdas[0].valor]), 'Los medios suman lo cobrado');
      p.igual(m.pie, ['Total', '4', 'S/ 32.70'], 'Al pie, las 4 ventas y lo cobrado');
      p.igual(m.nota, 'Una venta pagada con dos medios cuenta en los dos.', 'La venta 3, con efectivo y Yape, cuenta en los dos: la nota lo dice');
      // Sigue al período: Hoy deja fuera la de ayer
      await p.tocar('Hoy', '[data-ventas-periodo]');
      f = await p.evaluar(leerFranja);
      p.igual(f.celdas.map((c) => c.valor), ['S/ 31.50', '3', 'S/ 5.00'], 'Hoy: sin la venta de ayer');
      m = await p.evaluar(leerPorMedio, '[data-ventas-medios]');
      p.igual(m.filas.map((x) => [x.id, x.ventas, x.cobrado]), [['efectivo', '2', 'S/ 16.60'], ['yape', '1', 'S/ 4.40'], ['plin', '1', 'S/ 10.50']], 'Y Cómo le pagaron, también');
      // Sigue a la búsqueda: lo de las ventas que se ven
      await buscar(p, 'leche');
      f = await p.evaluar(leerFranja);
      p.igual(f.celdas.map((c) => c.valor), ['S/ 14.40', '1', '—'], 'Con «leche», solo la venta 3, y nada anulado («—», EX-19)');
      p.igual(f.celdas[1].nota, '', 'Sin anuladas en lo que se ve, Ventas no habla de ellas');
      m = await p.evaluar(leerPorMedio, '[data-ventas-medios]');
      p.igual(m.filas.map((x) => [x.id, x.ventas, x.cobrado]), [['efectivo', '1', 'S/ 10.00'], ['yape', '1', 'S/ 4.40']], 'Solo los medios de esa venta: Plin no sale');
      p.igual(sumar(m.filas.map((x) => x.cobrado)), sumar([f.celdas[0].valor]), 'Y suman lo cobrado');
      // En el celular, la franja cabe en la pantalla
      await p.ancho(375);
      f = await p.evaluar(leerFranja);
      p.cierto(f.dentro, 'En el celular, la franja no se sale de la pantalla');
      await p.ancho(1280);
      // Un medio apagado sale si se usó en lo que se ve, en su orden y con ícono y palabra (EX-18); la franja no cambia
      const conPlin = datos({ caja: false, ventas: [...caso.ventas, deAyer], reversos: caso.reversos, medios: conPlinApagado() });
      await p.abrir('#ventas', { hoy: HOY, datos: conPlin });
      f = await p.evaluar(leerFranja);
      p.igual(f.celdas.map((c) => c.id), ['cobrado', 'ventas', 'anuladas'], 'Con Plin apagado, las mismas tres celdas');
      await p.tocar('[data-ventas-medios] summary');
      m = await p.evaluar(leerPorMedio, '[data-ventas-medios]');
      p.igual(m.filas.map((x) => [x.id, x.debajo.join(' ')]), [['efectivo', ''], ['yape', ''], ['plin', 'Apagado']], 'Plin, apagado, sale en su orden porque se usó, y dice «Apagado»');
      p.cierto(m.filas[2].apagado, 'Con su insignia, ícono y palabra');
      await buscar(p, 'arroz');
      m = await p.evaluar(leerPorMedio, '[data-ventas-medios]');
      p.igual(m.filas.map((x) => x.id), ['efectivo'], 'Sin ventas por Plin a la vista, Plin apagado no sale');
    }
  },
  // 36
  {
    nombre: 'Propuesta: con un período elegido, una búsqueda sin ventas ofrece buscar en todas',
    async prueba(p) {
      const d = datos({ caja: false, ventas: [...cuatroDeHoy().ventas, ...otrosDias()], reversos: cuatroDeHoy().reversos });
      await p.abrir('#ventas', { hoy: HOY, datos: d });
      await p.tocar('Hoy', '[data-ventas-periodo]');
      await buscar(p, 'balon');
      p.igual((await filas(p)).length, 0, 'Hoy no se vendió ningún balón');
      await p.ver('No hay ventas con «balon» hoy');
      await p.ver('Hay 1 venta con «balon» en todas sus ventas');
      await p.tocar('[data-accion="buscar-en-todas"]');
      p.igual(await p.evaluar(() => document.querySelector('[data-ventas-periodo] input:checked').value), 'todo', 'Pasa a Todo');
      p.igual(await filas(p), ['v-000008'], 'Y encuentra la del mes pasado, con la misma búsqueda');
      // Si no está en ninguna, ofrece ver las del período, sin la búsqueda; el botón lo dice (EX-03)
      await p.tocar('Hoy', '[data-ventas-periodo]');
      await buscar(p, 'zapatos');
      await p.ver('No hay ventas con «zapatos» hoy');
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-accion="buscar-en-todas"]').length), 0, 'No ofrece buscar en todas: no hay ninguna');
      p.igual(await p.evaluar(() => document.querySelector('[data-accion="ver-todas"]').innerText.trim()), 'Ver las ventas de hoy', 'En Hoy, el botón dice que deja las de hoy, no «todas»');
      await p.tocar('[data-accion="ver-todas"]');
      p.igual((await filas(p)).length, 4, 'Quita la búsqueda y deja las de hoy');
      // Sin nada que mostrar, la franja no se pinta: tres «—» solo empujarían el aviso hacia abajo. Cómo le pagaron
      // tampoco: no hay medios que mostrar. En el celular, el aviso y su botón se ven sin bajar, encima de la barra de
      // abajo
      await p.ancho(375);
      await p.abrir('#ventas', { hoy: HOY, datos: d });
      await p.tocar('Hoy', '[data-ventas-periodo]');
      await buscar(p, 'balon');
      const seVe = (s) => !!document.querySelector(s) && document.querySelector(s).getClientRects().length > 0;
      const vacio = await p.evaluar((ver) => {
        const visto = (s) => !!document.querySelector(s) && document.querySelector(s).getClientRects().length > 0;
        const boton = document.querySelector('[data-accion="buscar-en-todas"]').getBoundingClientRect();
        const barra = document.querySelector('nav.barra');
        const fondo = barra && barra.getClientRects().length ? barra.getBoundingClientRect().top : innerHeight;
        return { franja: visto('[data-ventas-cifras]'), medios: visto(ver), boton: Math.round(boton.bottom), fondo: Math.round(fondo) };
      }, '[data-ventas-medios] details');
      p.cierto(!vacio.franja, 'Sin ventas que mostrar, la franja no se ve');
      p.cierto(!vacio.medios, 'Ni Cómo le pagaron');
      p.cierto(vacio.boton <= vacio.fondo, 'En el celular, «Buscar en todas» se ve sin bajar: termina en ' + vacio.boton + ', la barra empieza en ' + vacio.fondo);
      await buscar(p, '');
      p.cierto(await p.evaluar(seVe, '[data-ventas-cifras]'), 'Con ventas otra vez, la franja vuelve');
      p.cierto(await p.evaluar(seVe, '[data-ventas-medios] details'), 'Y Cómo le pagaron también');
      await p.ancho(1280);
      // Un período sin ventas lo dice y ofrece vender (EX-14)
      const soloViejas = datos({ caja: false, ventas: otrosDias() });
      await p.abrir('#ventas', { hoy: HOY, datos: soloViejas });
      await p.tocar('Hoy', '[data-ventas-periodo]');
      await p.ver('No hay ventas de hoy');
      p.cierto(await p.evaluar(() => !!document.querySelector('[data-resultados] .vacio a[href="#vender"]')), 'Y ofrece ir a vender');
    }
  },
  // 37
  {
    nombre: 'Propuesta: la celda Productos dice el primero y cuántos más, nunca la lista entera (EX-29)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      const surtida = venta(5, a('9:55'), [linea('p-0009', 4), linea('p-0004', 6), linea('p-0007', 1), linea('p-0008', 2)], [['efectivo', 1030]]);
      // Un nombre con coma ya no parece dos productos: la celda nombra uno solo
      const conComa = venta(6, a('9:58'), [
        { producto: 'p-0091', nombre: 'Galletas de chocolate', cantidad: 1, precio: 150, costo: null },
        { producto: 'p-0092', nombre: 'Huevos, por unidad', cantidad: 2, precio: 60, costo: null },
        { producto: 'p-0093', nombre: 'Caramelos, por unidad', cantidad: 5, precio: 10, costo: null }
      ], [['yape', 320]]);
      // El dueño puede escribir una coma en el nombre del primero: «y 1 más» va aparte, en gris, y el nombre se lee entero
      const comaPrimero = venta(7, a('9:59'), [
        { producto: 'p-0092', nombre: 'Huevos, por unidad', cantidad: 2, precio: 60, costo: null },
        linea('p-0009', 1)
      ], [['efectivo', 120 + 30]]);
      const ventas = [...caso.ventas, surtida, conComa, comaPrimero];
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ventas, reversos: caso.reversos }) });
      const celdas = await p.evaluar(() => Object.fromEntries([...document.querySelectorAll('[data-resultados] .tabla tbody tr')]
        .map((tr) => [tr.dataset.ruta.split('/').pop(), tr.cells[2].innerText.replace(/\s+/g, ' ').trim()])));
      p.igual(celdas['v-000004'], 'Aceite vegetal 1 L', 'Con un producto, su nombre');
      p.igual(celdas['v-000003'], 'Leche evaporada 400 g y 1 más', 'Con dos, el primero y «1 más»');
      p.igual(celdas['v-000005'], 'Pan francés y 3 más', 'Con cuatro, el primero y «3 más»');
      p.igual(celdas['v-000006'], 'Galletas de chocolate y 2 más', 'Con un nombre con coma, igual: el primero y cuántos más');
      p.igual(celdas['v-000007'], 'Huevos, por unidad y 1 más', 'Con una coma en el primero, su nombre entero y «1 más»');
      const tonos = await p.evaluar(() => {
        const sonda = document.createElement('span');
        sonda.style.color = 'var(--muted-foreground)';
        document.body.appendChild(sonda);
        const gris = getComputedStyle(sonda).color;
        sonda.remove();
        return [...document.querySelectorAll('[data-resultados] .tabla tbody tr')].filter((tr) => !tr.classList.contains('fila--apagada')).map((tr) => {
          const celda = tr.cells[2];
          // El color de cada pedazo de texto: el del elemento que lo lleva
          const trozos = [];
          const andar = document.createTreeWalker(celda, NodeFilter.SHOW_TEXT);
          while (andar.nextNode()) {
            const t = andar.currentNode.textContent.trim();
            if (t) trozos.push({ texto: t, gris: getComputedStyle(andar.currentNode.parentElement).color === gris });
          }
          return { id: tr.dataset.ruta.split('/').pop(), trozos };
        });
      });
      for (const f of tonos) {
        const mas = f.trozos.filter((t) => /más$/.test(t.texto));
        const nombre = f.trozos.filter((t) => !/más$/.test(t.texto));
        p.cierto(nombre.length === 1 && !nombre[0].gris, 'La venta ' + f.id + ' dice el nombre en un solo pedazo, en el color del texto: ' + JSON.stringify(f.trozos));
        p.cierto(mas.every((t) => t.gris && /^y \d+ más$/.test(t.texto)), 'Y «y N más» aparte y en gris: ' + JSON.stringify(f.trozos));
      }
      p.igual(tonos.find((f) => f.id === 'v-000007').trozos.map((t) => t.texto), ['Huevos, por unidad', 'y 1 más'], 'La coma queda dentro del nombre, no entre dos productos');
      for (const v of ventas) {
        const otros = v.lineas.slice(1).map((l) => l.nombre).filter((n) => celdas[v.id].includes(n));
        p.igual(otros, [], 'La venta ' + v.numero + ' nombra un solo producto: ' + celdas[v.id]);
      }
    }
  },
  // 38
  {
    nombre: 'Propuesta: en el celular, las filas del Historial tienen todas el mismo alto (EX-29)',
    async prueba(p) {
      for (const ancho of [375, 1280]) {
        await p.ancho(ancho);
        await p.abrir('#ventas', { hoy: HOY });
        const altos = await p.evaluar(() => [...document.querySelectorAll('[data-resultados] .tabla tbody tr')].map((tr) => Math.round(tr.getBoundingClientRect().height)));
        const donde = ancho < 768 ? 'En el celular' : 'En la computadora';
        p.cierto(altos.length > 10, donde + ', hay filas para comparar');
        p.cierto(Math.max(...altos) - Math.min(...altos) <= 1, donde + ', todas las filas miden lo mismo: de ' + Math.min(...altos) + ' a ' + Math.max(...altos) + ' px');
      }
      await p.ancho(1280);
    }
  },
  // 39
  {
    nombre: 'Propuesta: la ficha escribe la hora de la caja con C.horaFrase, nunca «a las» a mano (EX-19)',
    async prueba(p) {
      const t = turnoAbierto('t-0001', a('8:00'));
      const v = ventaDeGas('t-0001');
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [t] }) });
      // Otro molde en los datos del país: la ficha lo sigue, porque la frase la arma C.horaFrase
      await p.evaluar(() => {
        const pais = D.paises[D.negocio.pais];
        pais.hora = Object.assign({}, pais.hora, { frase: { one: 'cerca de la {hora}', other: 'cerca de las {hora}' } });
        C.repintar();
      });
      await p.esperar(() => !!document.querySelector('[data-ficha]'));
      const e = await p.evaluar((x) => ({ frase: C.horaFrase(x.abierto), hora: C.hora(x.abierto) }), t);
      p.igual(e.frase, 'cerca de las ' + e.hora, 'C.horaFrase usa el molde del país');
      const txt = await textoFicha(p);
      p.cierto(txt.includes('abierta ' + e.frase), 'La ficha dice «abierta ' + e.frase + '»: ' + txt);
      p.cierto(!txt.includes('a las ' + e.hora), 'Y no escribe «a las» a mano');
    }
  },
  // 40
  {
    nombre: 'Propuesta: en el celular, al abrir el Historial la primera venta se ve sin bajar, también con cuatro y con seis medios prendidos (EX-08)',
    async prueba(p) {
      /* Los filtros y la franja van arriba, pero no tapan lo que se vino a ver: en el celular cada celda de la franja
         es compacta, con su etiqueta, su cifra y su nota juntas y sin ícono (desde el 11-dic-2026, «Sí, quítalos»).
         Con los datos de ejemplo: tres medios.
         (Cambio del 11-dic-2026, a pedido de la persona: la franja ya no crece con los medios. Antes, con los cuatro
         medios prendidos iba en tres filas y la primera venta quedaba debajo de la barra, y PRUEBAS-A 40 lo anotaba
         como algo por decidir. Ahora se prueba con cuatro y con seis.) */
      const conMedios = (medios) => {
        const caso = cuatroDeHoy();
        const extra = [venta(9, a('9:55'), [linea('p-0007', 1)], [['tarjeta', 250]]), venta(10, a('9:58'), [linea('p-0008', 1)], [['vales', 150]])];
        const ids = new Set(medios.map((m) => m.id));
        return datos({ caja: false, ventas: [...caso.ventas, ...otrosDias(), ...extra.filter((v) => ids.has(v.cobros[0].medio))], reversos: caso.reversos, medios });
      };
      const casos = [['con los datos de ejemplo', undefined], ['con los cuatro medios de fábrica', conMedios(mediosDeFabrica())], ['con seis medios prendidos', conMedios(seisMedios())]];
      await p.ancho(375);
      for (const [nombre, d] of casos) {
        await p.abrir('#ventas', d ? { hoy: HOY, datos: d } : { hoy: HOY });
        const r = await p.evaluar(() => {
          const fila = document.querySelector('[data-resultados] .tabla tbody tr').getBoundingClientRect();
          const barra = document.querySelector('nav.barra');
          const fondo = barra && barra.getClientRects().length ? barra.getBoundingClientRect().top : innerHeight;
          return { medios: C.medios().length, celdas: document.querySelectorAll('[data-ventas-cifras] > .tarjeta').length, arriba: Math.round(fila.top), abajo: Math.round(fila.bottom), fondo: Math.round(fondo) };
        });
        p.igual(r.celdas, 3, 'En el celular, ' + nombre + ' (' + r.medios + ' medios), la franja tiene sus tres celdas');
        p.cierto(r.arriba >= 0 && r.abajo <= r.fondo, 'En el celular, ' + nombre + ' (' + r.medios + ' medios), la primera venta se ve entera: termina en ' + r.abajo + ', la barra empieza en ' + r.fondo);
      }
      await p.ancho(1280);
    }
  },
  // 41
  {
    /* Cambio del 11-dic-2026, a pedido de la persona: con seis medios prendidos salían siete celdas, dos filas en la
       computadora y cuatro en el celular, y lo importante quedaba abajo. Ahora la franja mide lo mismo con cuatro medios
       que con seis, y lo de cada medio va en Cómo le pagaron, con una fila por medio usado (EX-23). */
    nombre: 'Propuesta: con seis medios prendidos, la franja sigue en una fila de tres cifras en la computadora y mide lo mismo que con cuatro, y Cómo le pagaron tiene una fila por medio usado (EX-30, EX-23)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      const conTarjeta = venta(9, a('9:55'), [linea('p-0007', 1)], [['tarjeta', 250]]);
      const medirFranja = () => p.evaluar(() => {
        const celdas = [...document.querySelectorAll('[data-ventas-cifras] > .tarjeta')];
        return {
          ids: celdas.map((c) => c.dataset.ventasCifra),
          filas: new Set(celdas.map((c) => Math.round(c.getBoundingClientRect().top))).size,
          alto: Math.round(document.querySelector('[data-ventas-cifras]').getBoundingClientRect().height)
        };
      });
      const altos = {};
      for (const [nombre, medios] of [['cuatro', mediosDeFabrica()], ['seis', seisMedios()]]) {
        const ventas = nombre === 'seis' ? [...caso.ventas, conTarjeta] : caso.ventas;
        await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ventas, reversos: caso.reversos, medios }) });
        p.igual(await p.evaluar(() => C.medios().length), nombre === 'seis' ? 6 : 4, 'Los medios prendidos: ' + nombre);
        for (const ancho of [1280, 375]) {
          await p.ancho(ancho);
          const f = await medirFranja();
          p.igual(f.ids, ['cobrado', 'ventas', 'anuladas'], 'Con ' + nombre + ' medios, a ' + ancho + ' px, las mismas tres celdas');
          if (ancho === 1280) p.igual(f.filas, 1, 'Con ' + nombre + ' medios, en la computadora, la franja va en una sola fila');
          altos[nombre + ancho] = f.alto;
        }
        await p.ancho(1280);
      }
      p.igual(altos.seis1280, altos.cuatro1280, 'En la computadora, la franja mide lo mismo con seis medios que con cuatro');
      p.igual(altos.seis375, altos.cuatro375, 'En el celular, también');
      // Con los seis, Cómo le pagaron: los cuatro que se usaron, en su orden; ni Transferencia ni Vales
      await p.tocar('[data-ventas-medios] summary');
      const m = await p.evaluar(leerPorMedio, '[data-ventas-medios]');
      const f = await p.evaluar(leerFranja);
      p.igual(m.filas.map((x) => [x.id, x.ventas, x.cobrado]), [['efectivo', '2', 'S/ 16.60'], ['yape', '1', 'S/ 4.40'], ['plin', '1', 'S/ 10.50'], ['tarjeta', '1', 'S/ 2.50']], 'Una fila por medio usado, en su orden');
      p.igual(sumar(m.filas.map((x) => x.cobrado)), sumar([f.celdas[0].valor]), 'Los medios suman lo cobrado: ' + f.celdas[0].valor);
      p.igual(m.pie, ['Total', '4', f.celdas[0].valor], 'Y el pie dice lo mismo que la franja');
      await p.capturar('seis-medios');
    }
  },
  // 42
  {
    nombre: 'Propuesta: Cómo le pagaron se abre con un toque de 48 px o con el teclado, el lector de pantalla lo anuncia con su nombre, y sigue como lo dejó al cambiar el período o la búsqueda (EX-18)',
    async prueba(p) {
      const caso = cuatroDeHoy();
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ventas: [...caso.ventas, ...otrosDias()], reversos: caso.reversos }) });
      const abierto = () => p.evaluar(() => document.querySelector('[data-ventas-medios] details').open);
      // El título mide 48 de alto o más, en la computadora y en el celular, cerrado y abierto
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        const m = await p.evaluar(leerPorMedio, '[data-ventas-medios]');
        p.cierto(m.alto >= 48, 'A ' + ancho + ' px, su título mide ' + m.alto + ' px de alto: 48 o más (EX-18)');
      }
      await p.ancho(1280);
      // Es un <summary> nativo, primero en su <details>: el lector lo anuncia como algo que se abre, con su nombre y si
      // está abierto. Nada le cambia el rol ni lo esconde, y la flecha es decorativa.
      const a11y = await p.evaluar(() => {
        const d = document.querySelector('[data-ventas-medios] details');
        const s = d.querySelector(':scope > summary');
        const ic = s.querySelector('svg');
        return {
          primero: d.firstElementChild === s,
          nombre: s.innerText.trim(),
          rol: s.getAttribute('role'),
          escondido: !!s.closest('[aria-hidden="true"], [hidden]'),
          flecha: ic ? ic.getAttribute('aria-hidden') : null,
          foco: s.tabIndex
        };
      });
      p.igual(a11y, { primero: true, nombre: 'Cómo le pagaron', rol: null, escondido: false, flecha: 'true', foco: 0 }, 'Un <summary> que se enfoca, con su nombre');
      // Con el teclado: Enter lo abre y lo cierra
      await p.evaluar(() => document.querySelector('[data-ventas-medios] summary').focus());
      await p.tecla('Enter');
      p.igual(await abierto(), true, 'Enter lo abre');
      await p.tecla('Enter');
      p.igual(await abierto(), false, 'Otro Enter lo cierra');
      await p.tecla('Enter');
      // Abierto, sigue abierto al cambiar el período y la búsqueda, y su tabla los sigue
      await p.tocar('Hoy', '[data-ventas-periodo]');
      p.igual(await abierto(), true, 'Sigue abierto al elegir Hoy');
      await buscar(p, 'leche');
      p.igual(await abierto(), true, 'Y al buscar');
      p.igual((await p.evaluar(leerPorMedio, '[data-ventas-medios]')).filas.map((x) => x.id), ['efectivo', 'yape'], 'Con lo de la búsqueda');
      // Un toque lo cierra, y cerrado sigue al volver de una venta
      await p.tocar('[data-ventas-medios] summary');
      p.igual(await abierto(), false, 'Un toque lo cierra');
      await buscar(p, '');
      p.igual(await abierto(), false, 'Cerrado, sigue cerrado al borrar la búsqueda');
    }
  },

  /* ---------- Las de la revisión independiente del 11-dic-2026 ---------- */

  // 43
  {
    /* Parte 2, M3: la página se guardaba siempre. La persona iba a la página 3, cobraba en el Punto de venta, volvía por
       el menú y seguía en «101 a 150 de …», sin la venta que acababa de cobrar. Ahora la página se conserva solo al
       volver de una venta que se abrió desde la lista (también la prueba 27b); cualquier otra entrada empieza en la 1.
       La venta se abre por el enlace de su número, como con el teclado. */
    nombre: 'Propuesta: al entrar al Historial por el menú, también después de cobrar, o al volver de una venta que no se abrió desde la lista, empieza en la página 1 (EX-29)',
    async prueba(p) {
      await p.abrir('#ventas', { hoy: HOY, reglas: { 'llevar-caja': false } });
      const porPagina = await p.evaluar(() => D.filasPorPagina);
      const barra = async () => String(await p.texto('[data-resultados] .paginas__cuantas'));
      const aLa3 = async (cuando) => {
        await p.tocar('Siguiente', '[data-resultados]');
        await p.tocar('Siguiente', '[data-resultados]');
        p.cierto((await barra()).startsWith((2 * porPagina + 1) + ' a '), cuando + ', está en la página 3: ' + (await barra()));
      };
      const enLa1 = async (cuando) => p.cierto((await barra()).startsWith('1 a '), cuando + ', empieza en la página 1: ' + (await barra()));
      // Después de cobrar en el Punto de venta, por el menú: la página 1, con la venta que acaba de cobrar primero
      await aLa3('Antes de vender');
      await p.tocar('.lateral__item[href="#vender"]');
      await p.tocar('[data-producto]');
      await p.tocar('#pdv-cobrar');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => !!document.querySelector('#pdv-hecho'));
      const nueva = await p.evaluar(() => C.lista('ventas').reduce((x, v) => (v.numero > x.numero ? v : x)).id);
      await p.tocar('.lateral__item[href="#ventas"]');
      await enLa1('Después de cobrar, por el menú');
      p.igual((await filas(p))[0], nueva, 'Y la venta que acaba de cobrar va primero, a la vista');
      // Por el menú, desde otra pantalla
      await aLa3('Antes de ir a Reportes');
      await p.tocar('.lateral__item[href="#reportes"]');
      await p.tocar('.lateral__item[href="#ventas"]');
      await enLa1('Por el menú, desde Reportes');
      // Una venta que se abrió desde otra pantalla (Anulaciones de Reportes, La cuenta de la caja): al volver, la 1
      await aLa3('Antes de abrir una venta desde otra pantalla');
      const deLa3 = (await filas(p))[0];
      await p.tocar('.lateral__item[href="#reportes"]');
      await p.ir('#ventas/' + deLa3);
      await p.esperar((i) => !!document.querySelector('[data-ficha="' + i + '"]'), deLa3);
      await p.tocar('[data-accion="volver-ventas"]');
      await p.esperar(() => !!document.querySelector('[data-resultados] .paginas'));
      await enLa1('Al volver de una venta que no se abrió desde la lista');
      // La que se abrió desde la lista sí la guarda
      await aLa3('Antes de abrir una venta desde la lista');
      const enLa3 = await filas(p);
      await p.tocar('.tabla tbody tr[data-ruta="#ventas/' + enLa3[0] + '"] a.fila-enlace');
      await p.esperar((i) => !!document.querySelector('[data-ficha="' + i + '"]'), enLa3[0]);
      await p.tocar('[data-accion="volver-ventas"]');
      await p.esperar(() => !!document.querySelector('[data-resultados] .paginas'));
      p.igual(await filas(p), enLa3, 'Al volver de una venta que se abrió desde la lista, sigue en la página 3');
    }
  },
  // 44
  {
    /* Parte 2, B1 y B2: arriba decía «Ventas 1,483» y la barra, «de 1,488 ventas», porque la tabla y su barra cuentan
       también las anuladas; y en Anuladas, «5 ventas, fuera del total.», que hablaba de un total que ya no está y en el
       celular iba en dos renglones. Ahora la cifra Ventas dice cuántas anuladas no cuenta, y con eso suma lo mismo que
       la barra: la tabla las muestra, tachadas, y la cifra no. «Sin contar» es la frase de lo anulado en estas
       pantallas: «Sin contar 1 anulada.» en las Ventas de Reportes y «sin contar 2 anulados» en Gastos y compras. */
    nombre: 'Propuesta: la cifra Ventas dice cuántas anuladas no cuenta, y con ellas suma lo que cuenta la barra de páginas; cada nota de la franja va en un renglón, también en el celular (EX-30, EX-29)',
    async prueba(p) {
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        await p.abrir('#ventas', { hoy: HOY });
        const donde = ancho < 768 ? 'En el celular' : 'En la computadora';
        const e = await p.evaluar(() => {
          const vs = C.lista('ventas');
          const k = vs.filter((v) => C.reversoDe(v.id)).length;
          return { k, n: C.numero(k), todas: C.numero(vs.length), vigentes: C.numero(vs.length - k) };
        });
        p.cierto(e.k > 1, donde + ', los datos de ejemplo traen varias anuladas');
        const f = await p.evaluar(leerFranja);
        const ventas = f.celdas.find((c) => c.id === 'ventas');
        p.igual([ventas.valor, ventas.nota], [e.vigentes, 'Sin contar ' + e.n + ' anuladas.'], donde + ', Ventas cuenta las vigentes y dice cuántas anuladas deja fuera');
        const dice = String(await p.texto('[data-resultados] .paginas__cuantas'));
        p.cierto(dice.endsWith(' de ' + e.todas + ' ventas'), donde + ', la barra cuenta todas las de la tabla, también las anuladas: ' + dice);
        p.cierto(!f.celdas.some((c) => /total/i.test(c.nota)), donde + ', ninguna nota habla de un total que no está: ' + f.celdas.map((c) => c.nota).join(' | '));
        p.igual(f.celdas.filter((c) => c.nota).map((c) => [c.id, c.renglones]), f.celdas.filter((c) => c.nota).map((c) => [c.id, 1]), donde + ', cada nota va en un renglón');
      }
      await p.ancho(1280);
    }
  },
  // 45
  {
    /* Parte 3 (la Caja), M4: al anular se devolvía en efectivo lo que la caja no tenía, y «Debe haber en la caja»
       quedaba en negativo. La salida y el gasto pagado con la caja ya lo cuidaban. Con qué se devuelve lo elige quien
       anula: RF-REV-02 deja devolver el dinero con cualquier medio. Si sigue igual, se devuelve como se cobró. */
    nombre: 'RF-REV-02: si en la caja no alcanza para devolver lo cobrado en efectivo, anular lo dice y deja devolverlo con otro medio o seguir igual',
    async prueba(p) {
      // La caja de hoy abrió sin fondo y todavía no vendió; la venta de ayer, de S/ 50.00 en efectivo y S/ 70.00 por
      // Yape, cayó en la caja de ayer, ya cerrada
      const ayer = turnoCerrado('t-0001', a('8:00', -1), a('20:00', -1), { efectivo: 15000, yape: 7000 });
      const sinFondo = Object.assign(turnoAbierto('t-0002', a('8:00')), { fondo: 0 });
      const v = ventaDeGas('t-0001', 7, a('11:00', -1));
      const dialogo = () => {
        const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : '');
        const cuerpo = document.querySelector('[data-anular]');
        const aviso = cuerpo.querySelector('[data-anular-falta]');
        const lista = cuerpo.querySelector('[data-devolver-con] select');
        const modal = cuerpo.closest('.modal').getBoundingClientRect();
        return {
          aviso: t(aviso),
          ojo: !!aviso && aviso.classList.contains('aviso--ojo') && !!aviso.querySelector('svg'),
          pregunta: t(cuerpo.querySelector('[data-devolver-con] label')),
          // La etiqueta nombra la lista: tocarla la abre
          nombrada: !!lista && cuerpo.querySelector('[data-devolver-con] label').htmlFor === lista.id,
          opciones: lista ? [...lista.options].map((o) => [o.value, o.text, o.selected]) : null,
          // La lista se ve entera dentro del diálogo, y mide 48 de alto para el dedo
          enteras: lista ? (() => {
            const b = lista.getBoundingClientRect();
            return b.left >= modal.left - 0.5 && b.right <= modal.right + 0.5 && b.height >= 48;
          })() : null,
          devolver: [...cuerpo.querySelectorAll('[data-devolver] .desglose__fila')].map(t),
          caja: t(cuerpo.querySelector('[data-anular-caja]'))
        };
      };
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        const donde = ancho < 768 ? 'En el celular' : 'En la computadora';
        await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [ayer, sinFondo] }) });
        await pedirAnular(p);
        let r = await p.evaluar(dialogo);
        p.igual(r.aviso, 'En la caja debe haber S/ 0.00: no alcanza para devolver S/ 50.00. Devuélvalos con otro medio, o siga igual.', donde + ', lo dice en palabras simples');
        p.cierto(r.ojo, donde + ', en un aviso para mirar, con su ícono: no es un error (EX-18)');
        p.igual([r.pregunta, r.nombrada], ['¿Con qué devuelve los S/ 50.00?', true], donde + ', pregunta con qué los devuelve, con una lista con su nombre');
        p.igual(r.opciones, [['igual', 'Efectivo', true], ['yape', 'Yape', false], ['plin', 'Plin', false], ['transferencia', 'Transferencia', false]],
          donde + ', ofrece seguir igual, con efectivo, elegido de entrada, o los medios prendidos que no caen en la caja: una lista, que cabe con cualquier cantidad de medios');
        p.cierto(r.enteras, donde + ', la lista se ve entera en el diálogo, de 48 de alto');
        p.igual(r.devolver, ['Efectivo S/ 50.00', 'Yape S/ 70.00'], donde + ', de entrada devuelve como se cobró');
        p.igual(r.caja, 'Se descuentan S/ 50.00 de la caja abierta.', donde + ', y lo que sale de la caja');
        // Con Yape: lo de la caja se devuelve por Yape, y la caja no cambia
        await p.evaluar(() => {
          const lista = document.querySelector('[data-devolver-con] select');
          lista.value = 'yape';
          lista.dispatchEvent(new Event('change', { bubbles: true }));
        });
        r = await p.evaluar(dialogo);
        p.igual(r.devolver, ['Yape S/ 120.00'], donde + ', con Yape, devuelve todo por Yape');
        p.igual(r.caja, '', donde + ', y ya no se descuenta nada de la caja');
        await p.escribir('[data-motivo-anular]', 'Se cobró dos veces');
        await p.tocar('[data-accion="anular-ok"]');
        await p.esperar(() => !document.querySelector('[data-motivo-anular]'));
        const [rv] = await reversosDe(p, v.id);
        p.igual([rv.turno, rv.total, rv.devoluciones], ['t-0002', 12000, [{ medio: 'yape', monto: 12000 }]], donde + ', el reverso cae en la caja abierta y devuelve S/ 120.00 por Yape');
        p.igual(await p.evaluar(() => C.esperadoEnCaja('t-0002').efectivo), 0, donde + ', en la caja sigue debiendo haber S/ 0.00, nunca menos');
      }
      await p.ancho(1280);
      // Sigue igual: devuelve como se cobró, y queda anotado así
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [ayer, sinFondo] }) });
      await anular(p, 'Se cobró dos veces');
      const [igual] = await reversosDe(p, v.id);
      p.igual(igual.devoluciones, [{ medio: 'efectivo', monto: 5000 }, { medio: 'yape', monto: 7000 }], 'Si sigue igual, devuelve en efectivo y por Yape, como se cobró');
      // Con lo que alcanza, no hay aviso ni pregunta
      const conFondo = turnoAbierto('t-0002', a('8:00'));
      await p.abrir('#ventas/' + v.id, { hoy: HOY, datos: datos({ ventas: [v], turnos: [ayer, conFondo] }) });
      await pedirAnular(p);
      const r = await p.evaluar(dialogo);
      p.igual([r.aviso, r.opciones], ['', null], 'Con S/ 100.00 en la caja alcanza: ni aviso ni pregunta');
      p.igual(r.caja, 'Se descuentan S/ 50.00 de la caja abierta.', 'Y dice lo que sale de la caja');
    }
  },
  // 46
  {
    /* Revisión en el visor del 11-dic-2026, parte 4, M5: a 375 la tabla empezaba a unos 585 px y al abrir se veía una
       venta entera. En el celular, la franja es más baja (lo cobrado en un renglón, con su cifra a la derecha, y cada
       nota en uno) y la pantalla va más junta; el orden es el mismo en todos los anchos. Ahora se ven tres enteras. */
    nombre: 'Propuesta: en el celular, al abrir el Historial se ven tres ventas enteras sin bajar, y lo cobrado va en un renglón (EX-08, EX-21)',
    async prueba(p) {
      await p.ancho(375);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.abrir('#ventas', { hoy: HOY });
        const r = await p.evaluar(() => {
          const barra = document.querySelector('nav.barra');
          const c = document.querySelector('.contenido').getBoundingClientRect();
          const fondo = barra && barra.getClientRects().length ? Math.min(c.bottom, barra.getBoundingClientRect().top) : c.bottom;
          const filas = [...document.querySelectorAll('[data-resultados] .tabla tbody tr')];
          const cobrado = document.querySelector('[data-ventas-cifra="cobrado"]');
          const alto = (s) => cobrado.querySelector(s).getBoundingClientRect();
          return {
            enteras: filas.filter((f) => { const b = f.getBoundingClientRect(); return b.top >= c.top - 0.5 && b.bottom <= fondo + 0.5; }).length,
            unRenglon: alto('.cifra__valor').top < alto('.cifra__etiqueta').bottom && alto('.cifra__etiqueta').top < alto('.cifra__valor').bottom,
            aLaDerecha: Math.abs(alto('.cifra__valor').right - cobrado.querySelector('.cifra').getBoundingClientRect().right) <= 1,
            tabla: Math.round(document.querySelector('[data-resultados]').getBoundingClientRect().top)
          };
        });
        p.cierto(r.enteras >= 3, 'En ' + tema + ', a 375 se ven ' + r.enteras + ' ventas enteras sin bajar, y se piden tres: la tabla empieza en ' + r.tabla);
        p.igual([r.unRenglon, r.aLaDerecha], [true, true], 'En ' + tema + ', lo cobrado va en un renglón, con su cifra a la derecha');
      }
      await p.tema('claro');
      await p.ancho(1280);
    }
  },

  /* ---------- El período «Fechas»: un solo campo y los dos calendarios (pedidos de la persona del 11-dic-2026) ----------
     Mirando las píldoras Hoy, Semana, Mes y Todo: «Estos no deben ser los únicos filtros, sino que también debe existir
     uno personalizado donde aparecen 2 calendarios, uno desde y otro hasta». Y después, mirando Desde y Hasta, dos campos
     de fecha lado a lado: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez. La
     pieza es de la base (C.elegirPeriodo, base.prueba.js); estas prueban que el Historial la usa: lo que cuenta, lo que
     dice y lo que recuerda. Eligen los días como la persona, con las ayudas comunes (p.elegirFechas, p.tocarDia y
     p.leerFechas): tocan el campo, las flechas del mes y el día. Desde las 18:45 del 11-dic-2026 los calendarios
     flotan encima, más chicos, y en el celular y la tableta va uno solo, con las píldoras Desde y Hasta arriba («No es
     demasiado grande y está flotar encima del contenido, no hacerlo hacia abajo»); desde las 19:05, en la computadora,
     el campo va a la derecha de las píldoras («por qué el input de fechas no se pone al lado derecho de donde está
     hoy, semana, mes, todo y fechas»). Eso lo miden la 51, la 53 y la 54. */

  // 47
  {
    /* Cambio del 11-dic-2026. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al
       tocarlo abre los dos calendarios a la vez. Antes Desde y Hasta eran dos campos de fecha: esta prueba escribía a
       mano un Hasta antes que Desde (el 30/11) y pedía el error «Hasta no puede ser antes que Desde. Elija otro día.»
       debajo de Hasta, con la tabla y la franja quietas en el último rango que valía, y que el error se fuera al
       arreglarlo. Con el campo nuevo ese error ya no tiene cómo ocurrir: los días se eligen en los calendarios, y elegir
       en Hasta un día antes que Desde lleva Desde a ese mismo día. Se cuida lo mismo: el rango nunca queda al revés, no
       hay un error que leer, y la tabla, la barra de páginas y la franja muestran siempre el rango que dice el campo. */
    nombre: 'Propuesta: con Fechas del 01/12/2026 al 05/12/2026, el Historial muestra solo esas ventas: la tabla, la barra de páginas, la franja, Cómo le pagaron y la búsqueda cuentan ese rango, lo cobrado suma lo mismo que la tabla, y elegir Hasta antes que Desde lleva Desde a ese día, sin rango al revés ni error, y la pantalla muestra ese rango (pedido del 11-dic-2026)',
    async prueba(p) {
      const caso = deDiciembre();
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ventas: caso.ventas, reversos: caso.reversos }) });
      await p.tocar('Fechas', '[data-ventas-periodo]');
      const { abierto, meses, ...alElegir } = await p.leerFechas('[data-ventas-periodo]');
      p.igual(alElegir, { elegido: 'fechas', desde: '2026-12-01', hasta: '2026-12-10', texto: '01/12/2026 - 10/12/2026' }, 'Desde Todo, Fechas trae del día 1 a hoy, y el campo lo dice en cifras, también hoy');
      await p.elegirFechas('[data-ventas-periodo]', '2026-12-01', '2026-12-05');
      p.igual(await p.leerFechas('[data-ventas-periodo]'), { elegido: 'fechas', desde: '2026-12-01', hasta: '2026-12-05', texto: '01/12/2026 - 05/12/2026', abierto: false, meses: null }, 'Elegidos en los calendarios: el campo dice el rango, y con «Listo» se cierran');
      const enRango = caso.enRango;
      const barra = async () => String(await p.texto('[data-resultados] .paginas__cuantas'));
      p.igual(await barra(), `1 a 50 de ${enRango.length} ventas`, 'La barra cuenta solo las del rango, también la anulada');
      const pagina1 = await filas(p);
      p.igual(pagina1, enRango.slice(0, 50), 'La página 1: las del rango, de la más nueva a la más vieja');
      const totales1 = await p.evaluar(totalesVigentes);
      await p.tocar('Siguiente', '[data-resultados]');
      p.igual(await filas(p), enRango.slice(50), 'La página 2: las que quedan, ninguna de fuera');
      const totales2 = await p.evaluar(totalesVigentes);
      p.cierto(!enRango.includes(caso.fuera[0]) && !enRango.includes(caso.fuera[1]), 'El 30/11 a las 23:59 y el 06/12 a las 00:00 quedan fuera');
      p.cierto(enRango.includes(caso.borde[0]) && enRango.includes(caso.borde[1]), 'El 01/12 a las 00:00 y el 05/12 a las 23:59 entran');
      const [cobrado, anulado] = await p.evaluar((xs) => xs.map((x) => C.soles(x)), [caso.cobrado, caso.anulado]);
      const f = await p.evaluar(leerFranja);
      p.igual(f.celdas.map((c) => c.valor), [cobrado, String(enRango.length - 1), anulado], 'Arriba, lo cobrado y las ventas del rango, sin la anulada; lo anulado, aparte');
      p.igual(sumar([f.celdas[0].valor]), sumar([...totales1, ...totales2]), 'Lo cobrado suma lo mismo que los totales de la tabla, en sus dos páginas');
      await p.tocar('[data-ventas-medios] summary');
      const m = await p.evaluar(leerPorMedio, '[data-ventas-medios]');
      p.igual(m.pie, ['Total', String(enRango.length - 1), cobrado], 'Cómo le pagaron cuenta lo mismo');
      /* Hasta antes que Desde, elegido en su calendario: el 30/11, en el mes anterior. Desde pasa a ese mismo día, los
         calendarios siguen abiertos y la pantalla muestra ese día: la venta de las 23:59, sola, desde la página 1 */
      await p.tocarDia('[data-ventas-periodo]', 'hasta', '2026-11-30');
      const { meses: mesesAlReves, ...alReves } = await p.leerFechas('[data-ventas-periodo]');
      p.igual(alReves, { elegido: 'fechas', desde: '2026-11-30', hasta: '2026-11-30', texto: '30/11/2026 - 30/11/2026', abierto: true }, 'Hasta antes que Desde lleva Desde a ese mismo día: el rango nunca queda al revés, y los calendarios siguen abiertos');
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-ventas-periodo] .campo__error:not([hidden]), [data-ventas-periodo] [role="alert"]').length), 0, 'Y no hay un error que leer');
      const delTreinta = caso.ventas.find((v) => v.id === caso.fuera[0]);
      const visto = await p.evaluar(leerHistorial);
      p.igual(visto.filas, [delTreinta.id], 'La tabla muestra ese rango: la venta del 30/11 a las 23:59, y ninguna de diciembre');
      p.igual(visto.barra, null, 'Una venta cabe en una página: sin barra, en la página 1');
      p.igual(visto.cifras, [await p.evaluar((x) => C.soles(x), delTreinta.total), '1'], 'Y arriba, lo cobrado y las ventas de ese día');
      // De vuelta del 01/12 al 05/12, en los calendarios: todo vuelve a contar ese rango, desde la página 1
      await p.elegirFechas('[data-ventas-periodo]', '2026-12-01', '2026-12-05');
      p.igual(await barra(), `1 a 50 de ${enRango.length} ventas`, 'De vuelta del 01/12 al 05/12, la tabla cuenta ese rango desde la página 1');
      p.igual((await p.evaluar(leerFranja)).celdas[0].valor, cobrado, 'Y la franja también');
      // La búsqueda busca dentro del rango; lo que no está en él lo dicen con la frase del rango
      await buscar(p, 'azucar');
      p.igual(await filas(p), enRango.filter((id) => caso.azucar.includes(id)).slice(0, 50), 'Busca dentro del rango');
      await buscar(p, 'zapatos');
      await p.ver('No hay ventas con «zapatos» del 01/12/2026 al 05/12/2026');
      p.igual(await p.evaluar(() => document.querySelector('[data-accion="ver-todas"]').innerText.trim()), 'Ver las ventas del 01/12/2026 al 05/12/2026', 'El botón dice cuáles deja');
      await buscar(p, 'balon');
      await p.ver('No hay ventas con «balon» del 01/12/2026 al 05/12/2026');
      await p.ver('Hay 1 venta con «balon» en todas sus ventas');
      await p.tocar('[data-accion="buscar-en-todas"]');
      p.igual(await p.leerFechas('[data-ventas-periodo]'), { elegido: 'todo', desde: null, hasta: null, texto: null, abierto: false, meses: null }, '«Buscar en todas» pasa a Todo, y el campo de las fechas se va');
      p.igual(await filas(p), [caso.balon], 'Y encuentra la de hoy');
    }
  },
  // 48
  {
    /* Cambio del 11-dic-2026. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al
       tocarlo abre los dos calendarios a la vez. Antes esta prueba escribía cada día a mano en Desde y en Hasta, dos
       campos de fecha; ahora los elige en los dos calendarios, como la persona. Lo que cuida no cambia. */
    nombre: 'Propuesta: con Fechas de un solo día, el Historial muestra ese día entero, de las 00:00 a las 23:59, y lo dice «el 05/12/2026»; con hoy, «hoy»; un día sin ventas lo dice y ofrece vender (pedido del 11-dic-2026)',
    async prueba(p) {
      const v = (n, hhmm, dias) => venta(n, a(hhmm, dias), [linea('p-0001', 1)], [['efectivo', 480]]);
      const ventas = [v(1, '23:59', -6), v(2, '0:00', -5), v(3, '12:00', -5), v(4, '23:59', -5), v(5, '0:00', -4), v(6, '9:10', 0)];
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ventas }) });
      await p.tocar('Fechas', '[data-ventas-periodo]');
      await p.elegirFechas('[data-ventas-periodo]', '2026-12-05', '2026-12-05');
      p.igual(await filas(p), ['v-000004', 'v-000003', 'v-000002'], 'El 05/12, de las 00:00 a las 23:59; ni el 04/12 a las 23:59 ni el 06/12 a las 00:00');
      await buscar(p, 'zapatos');
      await p.ver('No hay ventas con «zapatos» el 05/12/2026');
      p.igual(await p.evaluar(() => document.querySelector('[data-accion="ver-todas"]').innerText.trim()), 'Ver las ventas del 05/12/2026', 'Y el botón, «del 05/12/2026»');
      await p.elegirFechas('[data-ventas-periodo]', '2026-12-10', '2026-12-10');
      await p.ver('No hay ventas con «zapatos» hoy');
      p.igual(await p.evaluar(() => document.querySelector('[data-accion="ver-todas"]').innerText.trim()), 'Ver las ventas de hoy', 'Hoy se dice «hoy», como la píldora Hoy');
      await p.tocar('[data-accion="ver-todas"]');
      p.igual(await filas(p), ['v-000006'], 'Sin la búsqueda, la venta de hoy');
      await p.elegirFechas('[data-ventas-periodo]', '2026-12-08', '2026-12-08');
      await p.ver('No hay ventas del 08/12/2026');
      p.cierto(await p.evaluar(() => !!document.querySelector('[data-resultados] .vacio a[href="#vender"]')), 'Y ofrece ir a vender (EX-14)');
    }
  },
  // 49
  {
    /* Cambio del 11-dic-2026. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al
       tocarlo abre los dos calendarios a la vez. Antes esta prueba escribía cada fecha a mano en Desde o en Hasta y, al
       final, un Hasta antes que Desde (el 01/11), que no valía: pedía que no cambiara ni la página ni lo que se veía.
       Ahora los días se tocan en los calendarios y no hay fecha escrita que no valga: lo único que no se puede elegir es
       un día después de hoy, que se ve apagado en los dos calendarios. Se cuida lo mismo con él: tocarlo, con toques de
       verdad, en Desde y en Hasta, no cambia ni la página, ni lo que se ve, ni el rango. Y un Hasta antes que Desde ya
       es un rango que vale (Desde pasa a ese día): como otro día cualquiera, vuelve a la página 1 con ese rango. */
    nombre: 'Propuesta: con Fechas, tocar un día en Desde o en Hasta vuelve a la página 1, también un Hasta antes que Desde, que lleva Desde a ese día; un día después de hoy está apagado en los dos calendarios, y tocarlo no cambia ni la página ni lo que se ve (EX-29; pedido del 11-dic-2026)',
    async prueba(p) {
      await p.abrir('#ventas', { hoy: HOY, reglas: { 'llevar-caja': false } });
      const barra = async () => String(await p.texto('[data-resultados] .paginas__cuantas'));
      await p.tocar('Fechas', '[data-ventas-periodo]');
      await p.tocar('Siguiente', '[data-resultados]');
      await p.tocar('Siguiente', '[data-resultados]');
      p.cierto((await barra()).startsWith('101 a '), 'En la página 3: ' + (await barra()));
      await p.tocarDia('[data-ventas-periodo]', 'desde', '2026-12-02');
      p.cierto((await barra()).startsWith('1 a '), 'Otro Desde, a la página 1: ' + (await barra()));
      await p.tocar('Siguiente', '[data-resultados]');
      await p.tocarDia('[data-ventas-periodo]', 'hasta', '2026-12-09');
      p.cierto((await barra()).startsWith('1 a '), 'Otro Hasta, a la página 1: ' + (await barra()));
      await p.tocar('Siguiente', '[data-resultados]');
      const antes = await p.evaluar(leerHistorial);
      p.cierto(String(antes.barra).startsWith('51 a '), 'En la página 2: ' + antes.barra);
      p.igual([antes.desde, antes.hasta], ['2026-12-02', '2026-12-09'], 'Del 02/12 al 09/12');
      // El 11/12, el día después de hoy, en los dos calendarios abiertos (se abren tocando el campo, si «Siguiente» los cerró)
      if (!(await p.leerFechas('[data-ventas-periodo]')).abierto) await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
      const manana = await p.evaluar(() => ['desde', 'hasta'].map((k) => {
        const b = document.querySelector('[data-ventas-periodo] [data-calendario="' + k + '"] button[data-dia="2026-12-11"]');
        return b ? b.disabled : null;
      }));
      p.igual(manana, [true, true], 'El 11/12, después de hoy, se ve apagado en Desde y en Hasta');
      for (const cual of ['desde', 'hasta']) {
        // Dos toques de verdad en el punto del día apagado (p.tocar no toca lo apagado: lo dice y falla)
        const punto = await p.evaluar((k) => {
          const b = document.querySelector('[data-ventas-periodo] [data-calendario="' + k + '"] button[data-dia="2026-12-11"]');
          b.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
          const r = b.getBoundingClientRect();
          const vv = window.visualViewport || { offsetLeft: 0, offsetTop: 0, scale: 1 };
          return { x: (r.left + r.width / 2 - vv.offsetLeft) * vv.scale, y: (r.top + r.height / 2 - vv.offsetTop) * vv.scale };
        }, cual);
        await p.dobleToque(null, null, punto);
        p.igual(await p.evaluar(leerHistorial), antes, 'Tocar el 11/12 en ' + (cual === 'desde' ? 'Desde' : 'Hasta') + ' no cambia ni la página, ni lo que se ve, ni el rango');
      }
      // Hasta antes que Desde: el 01/12. Desde pasa a ese día, y la tabla vuelve a la página 1 con ese día
      await p.tocarDia('[data-ventas-periodo]', 'hasta', '2026-12-01');
      const porPagina = await p.evaluar(() => D.filasPorPagina);
      const [inicio, fin] = [Date.parse('2026-12-01T00:00:00-05:00'), Date.parse('2026-12-02T00:00:00-05:00')];
      const delDia = (await p.coleccion('ventas'))
        .filter((x) => x.estado !== 'eliminado' && x.fecha >= inicio && x.fecha < fin)
        .sort((x, y) => y.fecha - x.fecha || y.numero - x.numero)
        .map((x) => x.id);
      const ahora = await p.evaluar(leerHistorial);
      p.igual([ahora.desde, ahora.hasta, ahora.texto], ['2026-12-01', '2026-12-01', '01/12/2026 - 01/12/2026'], 'Hasta antes que Desde lleva Desde a ese mismo día');
      p.igual(ahora.filas, delDia.slice(0, porPagina), 'Y la tabla vuelve a la página 1, con las ventas de ese día');
      p.cierto(ahora.barra === null || ahora.barra.startsWith('1 a '), 'La barra, si la hay, dice la página 1: ' + ahora.barra);
    }
  },
  // 50
  {
    /* Cambio del 11-dic-2026. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al
       tocarlo abre los dos calendarios a la vez. Antes esta prueba escribía Hasta a mano en su campo de fecha, y al
       volver leía Desde y Hasta en sus dos campos. Ahora elige los días en los calendarios y, al volver, lee lo que dice
       el período (data-desde y data-hasta) y el campo único, cerrado. Lo que cuida no cambia. */
    nombre: 'Propuesta: lo elegido en Fechas sigue al abrir una venta y volver: Fechas, su Desde y su Hasta, las mismas ventas y la misma página (pedido del 11-dic-2026)',
    async prueba(p) {
      const caso = deDiciembre();
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ventas: caso.ventas, reversos: caso.reversos }) });
      await p.tocar('Fechas', '[data-ventas-periodo]');
      await p.elegirFechas('[data-ventas-periodo]', '2026-12-01', '2026-12-05');
      await p.tocar('Siguiente', '[data-resultados]');
      const antes = { filas: await filas(p), barra: await p.texto('[data-resultados] .paginas__cuantas') };
      const id = antes.filas[0];
      await p.tocar('.tabla tbody tr[data-ruta="#ventas/' + id + '"] td:nth-child(3)');
      await p.esperar((i) => !!document.querySelector('[data-ficha="' + i + '"]'), id);
      await p.tocar('[data-accion="volver-ventas"]');
      await p.esperar(() => !!document.querySelector('[data-ventas-periodo]'));
      p.igual(await p.leerFechas('[data-ventas-periodo]'), { elegido: 'fechas', desde: '2026-12-01', hasta: '2026-12-05', texto: '01/12/2026 - 05/12/2026', abierto: false, meses: null }, 'Sigue elegido Fechas, y el campo dice su Desde y su Hasta');
      p.igual(await filas(p), antes.filas, 'Con las mismas ventas');
      p.igual(await p.texto('[data-resultados] .paginas__cuantas'), antes.barra, 'En la misma página');
      // Y lo que se elija después sigue funcionando: otro día vuelve a la página 1, con el rango nuevo (el 06/12 suma
      // la venta de las 00:00)
      await p.tocarDia('[data-ventas-periodo]', 'hasta', '2026-12-06');
      p.igual(await p.texto('[data-resultados] .paginas__cuantas'), `1 a 50 de ${caso.enRango.length + 1} ventas`, 'Otro día, después de volver, lleva a la página 1');
    }
  },
  // 51
  {
    /* Cambio del 11-dic-2026. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al
       tocarlo abre los dos calendarios a la vez. Antes esta prueba medía, a 375, los dos campos de fecha, Desde y Hasta,
       lado a lado, de 48 px o más, con sus etiquetas, sin salirse de la pantalla. Ahora hay un solo campo y, al tocarlo,
       los dos calendarios: se mide el campo (un botón, 48 px o más, con su nombre, sin nada que escribir, sin salirse a
       375) y los dos calendarios abiertos a la vez, con sus títulos Desde y Hasta, dentro del Historial y de la página
       (empujan lo de abajo, no flotan encima), uno encima del otro a 375 y lado a lado a 1280, sin que nada se salga de
       la pantalla. Las cinco píldoras en una fila se miden igual que antes.
       Cambio del 11-dic-2026, a las 18:45. Pedido de la persona del 11-dic-2026, mirando los dos calendarios abiertos
       dentro de la página: «No es demasiado grande y está flotar encima del contenido, no hacerlo hacia abajo y el
       responsive en el celular es demasiado espacio»; para el celular eligió «Un calendario con Desde y Hasta arriba».
       Antes esta prueba pedía los calendarios dentro de la página, sin flotar (flotan: false), empujando lo de abajo
       (empujan: true), y a 375 los dos, uno encima del otro. Ahora pide lo nuevo: el panel flota con la sombra de lo
       que flota (EX-17) y queda encima de las cifras, sin mover el buscador, las cifras ni la tabla; a 1280 van los
       dos lado a lado; a 375 y a 768 (el celular y la tableta; 768 antes no se medía) va uno solo, Desde al abrir,
       con las píldoras Desde y Hasta arriba, que dicen cada día; y el panel sigue dentro del Historial, sin que nada
       se salga de la pantalla. Las píldoras del período se cuentan con .periodo > .pildoras .pildora: dentro del panel
       van además las dos de Desde y Hasta (cambio de las 19:05; antes se contaban todas las .pildora del período). */
    nombre: 'Propuesta: en el celular, las cinco píldoras del Historial van en una fila, enteras; con Fechas, un solo campo de 48 px o más, y al tocarlo los calendarios flotan encima, sin mover el buscador, las cifras ni la tabla: lado a lado a 1280, y a 768 y a 375 uno solo, Desde, con las píldoras Desde y Hasta arriba; dentro del Historial, sin salirse de la pantalla (EX-08, EX-17, EX-18; pedido del 11-dic-2026)',
    async prueba(p) {
      // Con un solo calendario, las píldoras Desde y Hasta dicen cada día, y al abrir se ve Desde
      const lados = { elegido: 'desde', textos: ['Desde 01/12/2026', 'Hasta 10/12/2026'] };
      const casos = [
        [375, 'uno solo', [true, false], lados],
        [768, 'uno solo', [true, false], lados],
        [1280, 'lado a lado', [true, true], null]
      ];
      for (const [ancho, orden, seVen, conLados] of casos) {
        await p.ancho(ancho);
        await p.abrir('#ventas', { hoy: HOY });
        await p.tocar('Fechas', '[data-ventas-periodo]');
        await p.esperar(400);
        const cerrado = await p.evaluar(medirFechas);
        if (ancho === 375) p.igual(cerrado.pildoras, { cuantas: 5, unaFila: true, enteras: true }, 'A 375, una fila de cinco píldoras, enteras');
        const { alto, ...campo } = cerrado.campo;
        p.igual(campo, { cuantos: 1, boton: true, escribir: 0, nombre: 'Fechas: 01/12/2026 - 10/12/2026' }, 'A ' + ancho + ', un solo campo: un botón que dice el rango, sin nada que escribir');
        p.cierto(alto >= 48, 'A ' + ancho + ', el campo mide 48 de alto o más: ' + alto);
        p.igual(cerrado.fuera, [], 'A ' + ancho + ', con el campo cerrado nada se sale de la pantalla');
        await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
        await p.esperar(400);
        const abierto = await p.evaluar(medirFechas);
        p.igual(abierto.calendarios, { titulos: ['Desde', 'Hasta'], seVen, dentro: true, flotan: true, sombra: true, encima: true, orden, lados: conLados, listo: true }, 'A ' + ancho + ', al tocar el campo, los calendarios flotan encima de las cifras, dentro del Historial, ' + orden);
        p.igual(abierto.lugares, cerrado.lugares, 'A ' + ancho + ', abrirlos no mueve el buscador, las cifras ni la tabla');
        p.igual(abierto.fuera, [], 'A ' + ancho + ', con los calendarios abiertos nada se sale de la pantalla');
      }
      await p.ancho(1280);
    }
  },
  // 52
  {
    /* Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
       calendarios a la vez. Como lo usa la persona: está en la página 2, toca el campo y, con los dos calendarios
       abiertos, toca un día. La tabla, las cifras de arriba y la barra de páginas cambian al momento, sin «Listo» ni otra
       espera (EX-20): lo que se ve al terminar el toque, antes del cuadro siguiente, es lo mismo que se ve después, y es
       el rango nuevo desde la página 1 (EX-29). Los calendarios siguen abiertos para tocar otro día. Se mira en Desde y
       en Hasta. */
    nombre: 'Propuesta: con Fechas y los dos calendarios abiertos, tocar un día en Desde o en Hasta cambia al momento la tabla, las cifras de arriba y la barra de páginas, vuelve a la página 1 y deja los calendarios abiertos (EX-20, EX-29; pedido del 11-dic-2026)',
    async prueba(p) {
      const caso = deDiciembre();
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ventas: caso.ventas, reversos: caso.reversos }) });
      await p.elegirFechas('[data-ventas-periodo]', '2026-12-01', '2026-12-05');
      const porPagina = await p.evaluar(() => D.filasPorPagina);
      const anulada = caso.reversos[0].venta;
      // Lo que debe verse con un rango: sus ventas de la página 1, lo cobrado y cuántas sin la anulada, y la barra
      const esperado = async (desde, hasta) => {
        const [inicio, fin] = [Date.parse(desde + 'T00:00:00-05:00'), Date.parse(hasta + 'T00:00:00-05:00') + DIA];
        const del = caso.ventas.filter((v) => v.fecha >= inicio && v.fecha < fin).sort((x, y) => y.fecha - x.fecha || y.numero - x.numero);
        const vigentes = del.filter((v) => v.id !== anulada);
        const cobrado = await p.evaluar((x) => C.soles(x), vigentes.reduce((s, v) => s + v.total, 0));
        return {
          filas: del.slice(0, porPagina).map((v) => v.id),
          cifras: [cobrado, String(vigentes.length)],
          barra: del.length > porPagina ? `1 a ${porPagina} de ${del.length} ventas` : null
        };
      };
      const casos = [
        ['desde', '2026-11-30', '2026-11-30', '2026-12-05', '30/11/2026 - 05/12/2026'],
        ['hasta', '2026-12-06', '2026-11-30', '2026-12-06', '30/11/2026 - 06/12/2026']
      ];
      for (const [cual, dia, desde, hasta, texto] of casos) {
        const nombre = cual === 'desde' ? 'Desde' : 'Hasta';
        await p.tocar('Siguiente', '[data-resultados]');
        const enLa2 = await p.evaluar(leerHistorial);
        p.cierto(String(enLa2.barra).startsWith('51 a '), 'En la página 2: ' + enLa2.barra);
        // Toca el campo, si «Siguiente» cerró los calendarios: se abren los dos a la vez, y abrirlos no cambia nada
        if (!(await p.leerFechas('[data-ventas-periodo]')).abierto) await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
        p.igual(await p.evaluar(() => ['desde', 'hasta'].map((k) => {
          const c = document.querySelector('[data-ventas-periodo] [data-calendario="' + k + '"]');
          return !!c && c.getClientRects().length > 0;
        })), [true, true], 'Los dos calendarios abiertos a la vez');
        p.igual(await p.evaluar(leerHistorial), enLa2, 'Abrirlos no cambia lo que se ve: sigue en la página 2');
        await p.evaluar(grabarAlTocarUnDia, String(leerHistorial));
        await p.tocarDia('[data-ventas-periodo]', cual, dia);
        const alMomento = await p.evaluar(() => window.__alTocarUnDia);
        const despues = await p.evaluar(leerHistorial);
        const debe = await esperado(desde, hasta);
        p.igual(despues, Object.assign({ desde, hasta, texto }, debe), 'Con el ' + dia.split('-').reverse().join('/') + ' en ' + nombre + ': el campo, la tabla de la página 1, las cifras de arriba y la barra dicen el rango nuevo');
        p.igual(alMomento, despues, 'Y cambian al momento, al terminar el toque en ' + nombre + ', sin esperar');
        p.igual((await p.leerFechas('[data-ventas-periodo]')).abierto, true, 'Los calendarios siguen abiertos después de tocar un día en ' + nombre);
      }
    }
  },
  // 53
  {
    /* Pedido de la persona del 11-dic-2026, mirando las píldoras Hoy, Semana, Mes, Todo y Fechas: «por qué el input de
       fechas no se pone al lado derecho de donde está hoy, semana, mes, todo y fechas». Y antes, mirando los dos
       calendarios abiertos dentro de la página: «No es demasiado grande y está flotar encima del contenido, no hacerlo
       hacia abajo». En la computadora, con Fechas, el campo va a la derecha de las píldoras, en la misma fila y a su
       altura; el buscador ya no cabe al lado y baja a la fila siguiente, a todo el ancho. Abrir los calendarios no mueve
       el buscador, las cifras de arriba ni la tabla: el panel queda encima de los tres. Cerrarlos con «Listo» tampoco
       los mueve. */
    nombre: 'Propuesta: en la computadora, con Fechas, el campo va a la derecha de las píldoras y el buscador baja a la fila siguiente, a todo el ancho; abrir y cerrar los calendarios no mueve el buscador, las cifras de arriba ni la tabla, y el panel queda encima (pedido del 11-dic-2026)',
    async prueba(p) {
      await p.ancho(1280);
      await p.abrir('#ventas', { hoy: HOY });
      await p.tocar('Fechas', '[data-ventas-periodo]');
      await p.esperar(400);
      const { pildoras: pi, campo: ca, buscador: bu, filtros: fi } = await p.evaluar(medirFiltros);
      p.cierto(ca.left >= pi.right, 'El campo va a la derecha de las píldoras: ellas terminan en ' + pi.right + ' y el campo empieza en ' + ca.left);
      p.cierto(Math.abs((ca.top + ca.bottom) / 2 - (pi.top + pi.bottom) / 2) <= 1, 'Y en la misma fila, a la altura de las píldoras: el campo va de ' + ca.top + ' a ' + ca.bottom + ', y ellas de ' + pi.top + ' a ' + pi.bottom);
      p.cierto(bu.top >= Math.max(pi.bottom, ca.bottom), 'El buscador baja a la fila siguiente: empieza en ' + bu.top + ', y la fila de las píldoras termina en ' + Math.max(pi.bottom, ca.bottom));
      p.cierto(Math.abs(bu.left - fi.left) <= 1 && Math.abs(bu.right - fi.right) <= 1, 'Y va a todo el ancho: de ' + bu.left + ' a ' + bu.right + ', y los filtros, de ' + fi.left + ' a ' + fi.right);
      const cerrado = await p.evaluar(medirFechas);
      await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
      await p.esperar(400);
      const abierto = await p.evaluar(medirFechas);
      p.igual(abierto.lugares, cerrado.lugares, 'Abrir los calendarios no mueve el buscador, las cifras de arriba ni la tabla');
      p.igual(await p.evaluar(panelEncimaDe, ['.ventas__filtros > .buscador', '[data-ventas-cifras]', '[data-resultados] .tabla']), [true, true, true], 'El panel flota encima del buscador, de las cifras y de la tabla: donde se cruzan, se ve el panel');
      p.igual([abierto.calendarios.dentro, abierto.fuera], [true, []], 'Y queda dentro del Historial, sin salirse de la pantalla');
      await p.tocar('[data-ventas-periodo] [data-periodo-listo]');
      p.igual((await p.leerFechas('[data-ventas-periodo]')).abierto, false, 'Con «Listo» se cierran');
      p.igual((await p.evaluar(medirFechas)).lugares, cerrado.lugares, 'Y cerrarlos tampoco mueve el buscador, las cifras ni la tabla');
    }
  },
  // 54
  {
    /* Pedido de la persona del 11-dic-2026, mirando los dos calendarios abiertos: «el responsive en el celular es
       demasiado espacio»; para el celular eligió «Un calendario con Desde y Hasta arriba». Como lo usa la persona en el
       celular, con las ayudas comunes (p.elegirFechas toca la píldora Desde o Hasta cuando hace falta): elegir del
       03/12/2026 al 05/12/2026 cambia la tabla y las cifras de arriba a ese rango. Al volver a abrir se ve Desde, y
       tocar un día en Desde pasa solo a Hasta: marca su píldora, el calendario Hasta va al mes de ese día y el foco
       queda en ese mismo día; las dos píldoras y la pantalla dicen el rango nuevo. Tocar un día en Hasta no cambia de
       lado. */
    nombre: 'Propuesta: en el celular, con Fechas, elegir del 03/12/2026 al 05/12/2026 en el único calendario cambia la tabla y las cifras de arriba; al abrir se ve Desde, tocar un día en Desde pasa solo a Hasta, en el mes de ese día y con el foco en él, y tocar un día en Hasta no cambia de lado (pedido del 11-dic-2026)',
    async prueba(p) {
      const caso = deDiciembre();
      await p.ancho(375);
      await p.abrir('#ventas', { hoy: HOY, datos: datos({ caja: false, ventas: caso.ventas, reversos: caso.reversos }) });
      const porPagina = await p.evaluar(() => D.filasPorPagina);
      // Lo que debe verse con un rango: el campo, sus ventas de la página 1, lo cobrado y cuántas sin la anulada, y la barra
      const debe = async (desde, hasta) => {
        const r = delRango(caso, desde, hasta, porPagina);
        const texto = [desde, hasta].map((x) => x.split('-').reverse().join('/')).join(' - ');
        return { desde, hasta, texto, filas: r.filas, cifras: [await p.evaluar((x) => C.soles(x), r.cobrado), String(r.cuantas)], barra: r.barra };
      };
      const antes = await p.evaluar(leerHistorial);
      await p.elegirFechas('[data-ventas-periodo]', '2026-12-03', '2026-12-05');
      const elegido = await p.evaluar(leerHistorial);
      p.igual(elegido, await debe('2026-12-03', '2026-12-05'), 'A 375, del 03/12 al 05/12: el campo, la tabla y las cifras de arriba dicen ese rango');
      p.cierto(elegido.filas.join() !== antes.filas.join() && elegido.cifras.join() !== antes.cifras.join(), 'Y cambian: con Todo eran otras ventas y otras cifras');
      // Al volver a abrir, siempre Desde, con un solo calendario y las píldoras que dicen cada día
      await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
      const { foco: f0, ...alAbrir } = await p.evaluar(leerLados);
      p.igual(alAbrir, { lado: 'desde', elegida: 'desde', textos: ['Desde 03/12/2026', 'Hasta 05/12/2026'], seVen: [true, false], meses: { desde: '2026-12', hasta: '2026-12' } }, 'Al abrir se ve Desde, solo, con las píldoras Desde y Hasta arriba');
      // El 28/11 en Desde, en el mes anterior: pasa solo a Hasta, que va a noviembre con el foco en el 28
      await p.tocarDia('[data-ventas-periodo]', 'desde', '2026-11-28');
      p.igual(await p.evaluar(leerLados), { lado: 'hasta', elegida: 'hasta', textos: ['Desde 28/11/2026', 'Hasta 05/12/2026'], seVen: [false, true], meses: { desde: '2026-11', hasta: '2026-11' }, foco: { calendario: 'hasta', dia: '2026-11-28' } }, 'Tocar el 28/11 en Desde pasa solo a Hasta: su píldora elegida, su calendario en noviembre y el foco en el 28');
      p.igual(await p.evaluar(leerHistorial), await debe('2026-11-28', '2026-12-05'), 'Y la pantalla dice del 28/11 al 05/12');
      // El 30/11 en Hasta: sigue en Hasta
      await p.tocarDia('[data-ventas-periodo]', 'hasta', '2026-11-30');
      const { foco: f2, ...trasHasta } = await p.evaluar(leerLados);
      p.igual(trasHasta, { lado: 'hasta', elegida: 'hasta', textos: ['Desde 28/11/2026', 'Hasta 30/11/2026'], seVen: [false, true], meses: { desde: '2026-11', hasta: '2026-11' } }, 'Tocar el 30/11 en Hasta no cambia de lado: sigue Hasta');
      p.igual(await p.evaluar(leerHistorial), await debe('2026-11-28', '2026-11-30'), 'Y la pantalla dice del 28/11 al 30/11: la venta de las 23:59 del 30/11');
      await p.ancho(1280);
    }
  }
];

// Ventas de otros días para los períodos: ayer, el lunes (esta semana empieza el lunes 7), el sábado 5 (este mes, otra
// semana) y el 25 de noviembre (el mes pasado). Números 5 a 8.
function otrosDias() {
  return [
    venta(5, a('18:00', -1), [linea('p-0009', 4)], [['efectivo', 120]]),
    venta(6, a('12:00', -3), [linea('p-0001', 1)], [['yape', 480]]),
    venta(7, a('12:00', -5), [linea('p-0002', 1)], [['efectivo', 380]]),
    venta(8, a('12:00', -15), [linea('p-0010', 1)], [['efectivo', 6000]])
  ];
}
// Las celdas del pie de la tabla del Historial, con los espacios juntados: desde el 11-dic-2026 no hay pie, [] (EX-29)
function pieDeLaTabla() {
  const tr = document.querySelector('[data-resultados] .tabla tfoot tr');
  return tr ? [...tr.cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim()) : [];
}
// Las cifras de arriba que dicen el total de la tabla: lo cobrado y cuántas ventas
function cifrasDeArriba() {
  return ['cobrado', 'ventas'].map((id) => {
    const c = document.querySelector('[data-ventas-cifra="' + id + '"] .cifra__valor');
    return c ? c.innerText.replace(/\s+/g, ' ').trim() : null;
  });
}
/* «Cómo le pagaron» (C.tablaPorMedio) dentro de «selector»: si se ve, si está abierto, su título y cuánto mide de alto;
   los encabezados; cada fila con su medio (data-medio), su nombre, lo de debajo del nombre, si dice «Apagado», sus
   ventas, lo cobrado, si va a la derecha, el trazo de su ícono y si el ícono va en la tinta de su nombre; el pie y la
   nota. Se lee con el <details> abierto: cerrado, la tabla no se dibuja. */
function leerPorMedio(selector) {
  const lugar = document.querySelector(selector);
  const d = lugar && (lugar.matches('details') ? lugar : lugar.querySelector('details'));
  if (!d) return null;
  const s = d.querySelector(':scope > summary');
  const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : '');
  const tabla = d.querySelector('table');
  const filas = !tabla ? [] : [...tabla.querySelectorAll('tbody tr')].map((tr) => {
    const marca = tr.cells[0].querySelector('[data-medio]');
    const ic = tr.cells[0].querySelector('svg');
    const primero = marca ? [...marca.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) : null;
    return {
      id: marca ? marca.dataset.medio : '',
      nombre: primero ? primero.textContent.trim() : t(marca),
      debajo: marca ? [...marca.children].map(t).filter(Boolean) : [],
      apagado: [...tr.cells[0].querySelectorAll('.insignia')].some((i) => t(i) === 'Apagado' && !!i.querySelector('svg')),
      ventas: t(tr.cells[1]),
      cobrado: t(tr.cells[2]),
      derecha: getComputedStyle(tr.cells[2]).textAlign === 'right',
      trazo: ic ? ic.innerHTML : '',
      enTinta: !!ic && !!marca && getComputedStyle(ic).color === getComputedStyle(marca).color
    };
  });
  return {
    seVe: d.getClientRects().length > 0,
    abierto: d.open,
    titulo: t(s),
    alto: s ? Math.round(s.getBoundingClientRect().height) : 0,
    cabeza: tabla ? [...tabla.querySelectorAll('thead th')].map(t) : [],
    filas,
    pie: tabla ? [...tabla.querySelectorAll('tfoot td')].map(t) : [],
    nota: t(d.querySelector('.seccion__nota'))
  };
}
/* La franja del Historial: cada celda con su marca, su etiqueta, su cifra, su nota, en cuántos renglones va la nota
   y si lleva ícono. (Revisión independiente del 11-dic-2026, parte 2, B6: leía también el mosaico, su tono, su trazo y
   una insignia de cuando las cifras llevaban ícono, y ninguna prueba los miraba; desde ese día no se leen.) */
function leerFranja() {
  const franja = document.querySelector('[data-ventas-cifras]');
  if (!franja) return null;
  // Los renglones de un texto: cuántas alturas distintas tienen sus pedazos
  const renglones = (el) => {
    if (!el) return 0;
    const r = document.createRange();
    r.selectNodeContents(el);
    return new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size;
  };
  return {
    dentro: franja.getBoundingClientRect().right <= document.documentElement.clientWidth + 1,
    celdas: [...franja.children].map((c) => {
      const t = (s) => {
        const x = c.querySelector(s);
        return x ? x.innerText.replace(/\s+/g, ' ').trim() : '';
      };
      return {
        id: c.dataset.ventasCifra || '',
        cifras: c.querySelectorAll('.cifra').length,
        etiqueta: t('.cifra__etiqueta'),
        valor: t('.cifra__valor'),
        nota: t('.cifra__nota'),
        renglones: renglones(c.querySelector('.cifra__nota')),
        // Un ícono en la celda: en su mosaico, o suelto fuera de la comparación y de una insignia. Desde el 11-dic-2026
        // ninguna lo lleva
        mosaico: !!c.querySelector('.icono-mosaico') || [...c.querySelectorAll('svg')].some((x) => !x.closest('.comparacion, .insignia'))
      };
    })
  };
}
/* Diciembre para el período Fechas, del 01/12/2026 al 05/12/2026 (pedido de la persona del 11-dic-2026): 56 ventas en
   el rango, más de una página (D.filasPorPagina, 50), con sus bordes, las 00:00 del 01/12 y las 23:59 del 05/12; una
   anulada; y fuera, las 23:59 del 30/11, las 00:00 del 06/12 y un balón de gas hoy, la única venta con «balon». Una de
   cada tres lleva azúcar. enRango: los ids del rango en el orden de la tabla, de la más nueva a la más vieja. cobrado y
   anulado: en céntimos, lo de las vigentes del rango y lo de la anulada. */
function deDiciembre() {
  const ventas = [];
  let n = 0;
  const una = (fecha, id) => {
    n += 1;
    const v = venta(n, fecha, [linea(id, 1)], [[n % 2 ? 'efectivo' : 'yape', PRODUCTOS.find((x) => x.id === id).precio]]);
    ventas.push(v);
    return v;
  };
  const fuera = [una(a('23:59', -10), 'p-0001').id];
  const borde = [una(a('0:00', -9), 'p-0001').id];
  for (let i = 0; i < 54; i += 1) una(a(`${8 + Math.floor(i / 5)}:${String(i % 60).padStart(2, '0')}`, -9 + (i % 5)), i % 3 ? 'p-0001' : 'p-0002');
  borde.push(una(a('23:59', -5), 'p-0001').id);
  fuera.push(una(a('0:00', -4), 'p-0001').id);
  const balon = una(a('9:00'), 'p-0010').id;
  const anulada = ventas[9];
  const reversos = [reverso(1, anulada, anulada.fecha + 5 * MIN, 'Se cobró dos veces')];
  const desde = a('0:00', -9);
  const hasta = a('0:00', -4);
  const delRango = ventas.filter((v) => v.fecha >= desde && v.fecha < hasta).sort((x, y) => y.fecha - x.fecha || y.numero - x.numero);
  return {
    ventas, reversos, fuera, borde, balon,
    enRango: delRango.map((v) => v.id),
    azucar: ventas.filter((v) => v.lineas.some((l) => l.producto === 'p-0002')).map((v) => v.id),
    cobrado: delRango.filter((v) => v !== anulada).reduce((s, v) => s + v.total, 0),
    anulado: anulada.total
  };
}
/* Lo que se ve del Historial con un período: lo que dice el período (data-desde y data-hasta, null sin Fechas, y el
   texto del campo, null sin él), las filas de la tabla por el id de su venta, las cifras de arriba (lo cobrado y cuántas
   ventas) y la barra de páginas (null sin barra). Corre en la página. */
function leerHistorial() {
  const base = document.querySelector('[data-ventas-periodo]');
  const caja = base && (base.matches('.periodo') ? base : base.querySelector('.periodo'));
  const campo = caja && caja.querySelector('[data-periodo-texto]');
  const barra = document.querySelector('[data-resultados] .paginas__cuantas');
  const cifra = (id) => document.querySelector('[data-ventas-cifra="' + id + '"] .cifra__valor');
  return {
    desde: (caja && caja.dataset.desde) || null,
    hasta: (caja && caja.dataset.hasta) || null,
    texto: campo ? campo.textContent.replace(/\s+/g, ' ').trim() : null,
    filas: [...document.querySelectorAll('[data-resultados] .tabla tbody tr[data-ruta]')].map((f) => f.dataset.ruta.split('/').pop()),
    cifras: ['cobrado', 'ventas'].map((id) => (cifra(id) ? cifra(id).innerText.replace(/\s+/g, ' ').trim() : null)),
    barra: barra ? barra.innerText.replace(/\s+/g, ' ').trim() : null
  };
}
/* Deja en la página quien mira el Historial apenas termina el próximo toque en un día de un calendario: al terminar
   ese toque o en el cuadro siguiente, lo que llegue primero. Lo que vio queda en window.__alTocarUnDia. Así se ve si la
   pantalla cambió al momento, sin esperar (EX-20). «fuente»: el código de leerHistorial, que lee lo mismo después. */
function grabarAlTocarUnDia(fuente) {
  const leer = (0, eval)('(' + fuente + ')');
  window.__alTocarUnDia = null;
  const oir = (e) => {
    if (!e.target || !e.target.closest || !e.target.closest('[data-calendario] [data-dia]')) return;
    window.removeEventListener('click', oir, true);
    const mirar = () => {
      if (!window.__alTocarUnDia) window.__alTocarUnDia = leer();
    };
    setTimeout(mirar, 0);
    requestAnimationFrame(mirar);
  };
  window.addEventListener('click', oir, true);
  return true;
}
/* El campo de Fechas del Historial y sus calendarios, como se ven: las píldoras del período (cuántas, si van en una
   fila y enteras); el campo (cuántos hay, si es un botón, cuántos lugares para escribir quedan en el período, lo que
   dice y su alto); los calendarios, si están abiertos, o null cerrados: su título, si se ven, si el panel queda dentro
   del Historial, si flota con la sombra de lo que flota, si queda encima de las cifras (lo que se ve en un punto donde
   el panel y las cifras se cruzan es del panel), cómo van entre sí, las píldoras Desde y Hasta (la elegida y lo que
   dicen, o null si no se ven) y si se ve «Listo»; dónde quedan el buscador, las cifras y la tabla, medidos desde el
   Historial, para ver que abrir no los mueve; y lo que se sale de la pantalla a lo ancho, fuera de una tabla que corre
   hacia el lado. Corre en la página.
   (Cambio del 11-dic-2026, a las 18:45 y a las 19:05: los calendarios flotan, y con un solo calendario van las
   píldoras Desde y Hasta. Antes medía si lo de abajo empezaba debajo de los calendarios, «empujan», y contaba todas
   las .pildora del período; ahora mide si el panel queda encima y dónde queda lo de abajo, y cuenta solo las del
   período, .periodo > .pildoras, sin las de Desde y Hasta.) */
function medirFechas() {
  const rr = (x) => x.getBoundingClientRect();
  const w = document.documentElement.clientWidth;
  const periodo = document.querySelector('[data-ventas-periodo]');
  const g = [...periodo.querySelectorAll('.periodo > .pildoras .pildora')];
  const tops = g.map((x) => Math.round(rr(x).top));
  const campos = [...periodo.querySelectorAll('[data-periodo-abrir]')];
  const campo = campos[0];
  const panel = periodo.querySelector('[data-periodo-calendarios]');
  const cal = ['desde', 'hasta'].map((k) => periodo.querySelector('[data-calendario="' + k + '"]'));
  const seVe = (x) => !!x && x.getClientRects().length > 0 && rr(x).width > 0 && rr(x).height > 0;
  const abiertos = !!campo && campo.getAttribute('aria-expanded') === 'true' && !!panel && !panel.hidden;
  const pagina = document.querySelector('[data-ventas]');
  const historial = rr(pagina);
  const listo = periodo.querySelector('[data-periodo-listo]');
  const cifras = document.querySelector('[data-ventas-cifras]');
  // Dónde queda algo, medido desde el Historial: así no cuenta si la página corrió
  const lugar = (x) => (x ? ['left', 'top', 'width', 'height'].map((k) => Math.round(rr(x)[k] - (k === 'left' ? historial.left : k === 'top' ? historial.top : 0))) : null);
  let calendarios = null;
  if (abiertos) {
    const vistos = cal.filter(seVe);
    const [d, h] = cal.map((c) => (seVe(c) ? rr(c) : null));
    let orden = 'otro';
    if (vistos.length === 1) orden = 'uno solo';
    else if (d && h && h.top >= d.bottom - 1) orden = 'uno encima del otro';
    else if (d && h && Math.abs(h.top - d.top) <= 1 && h.left >= d.right - 1) orden = 'lado a lado';
    // Un punto donde el panel y las cifras se cruzan, dentro de la pantalla: lo que se ve ahí es del panel
    const pa = rr(panel);
    const ci = rr(cifras);
    const cruce = { left: Math.max(pa.left, ci.left, 0), right: Math.min(pa.right, ci.right, w), top: Math.max(pa.top, ci.top, 0), bottom: Math.min(pa.bottom, ci.bottom, window.innerHeight) };
    const arriba = cruce.right > cruce.left && cruce.bottom > cruce.top ? document.elementFromPoint((cruce.left + cruce.right) / 2, (cruce.top + cruce.bottom) / 2) : null;
    const lados = periodo.querySelector('[data-periodo-lados]');
    const radios = lados ? [...lados.querySelectorAll('input[type="radio"]')] : [];
    calendarios = {
      titulos: cal.map((c) => (c && c.querySelector('.calendario__titulo') ? c.querySelector('.calendario__titulo').textContent.trim() : null)),
      seVen: cal.map(seVe),
      dentro: pa.left >= historial.left - 1 && pa.right <= historial.right + 1,
      flotan: ['absolute', 'fixed'].includes(getComputedStyle(panel).position),
      sombra: getComputedStyle(panel).boxShadow !== 'none',
      encima: !!arriba && panel.contains(arriba),
      orden,
      lados: seVe(lados) ? {
        elegido: (radios.find((r) => r.checked) || {}).value || null,
        textos: radios.map((r) => r.closest('label').innerText.replace(/\s+/g, ' ').trim())
      } : null,
      listo: seVe(listo)
    };
  }
  return {
    lugares: {
      buscador: lugar(document.querySelector('.ventas__filtros > .buscador')),
      cifras: lugar(cifras),
      tabla: lugar(document.querySelector('[data-resultados] .tabla'))
    },
    pildoras: {
      cuantas: g.length,
      unaFila: Math.max(...tops) - Math.min(...tops) <= 1,
      enteras: g.every((x) => rr(x.querySelector('span')).left >= rr(x).left - 0.5 && rr(x.querySelector('span')).right <= rr(x).right + 0.5)
    },
    campo: {
      cuantos: campos.length,
      boton: !!campo && campo.tagName === 'BUTTON' && campo.type === 'button',
      escribir: periodo.querySelectorAll('input:not([type="radio"]), textarea, select').length,
      nombre: campo ? campo.textContent.replace(/\s+/g, ' ').trim() : null,
      alto: campo ? Math.round(rr(campo).height * 10) / 10 : 0
    },
    calendarios,
    fuera: [...document.querySelectorAll('[data-ventas] *')]
      .filter((x) => !x.closest('.tabla-scroll') && x.getClientRects().length && (rr(x).right > w + 1 || rr(x).left < -1))
      .slice(0, 5)
      .map((x) => x.tagName.toLowerCase() + '.' + [...x.classList].join('.') + ' «' + x.textContent.trim().slice(0, 30) + '»')
  };
}
/* La fila de los filtros del Historial: dónde quedan las píldoras del período, el campo de Fechas, el buscador y la
   fila entera, en px de la pantalla (pedido del 11-dic-2026: el campo a la derecha de las píldoras). Corre en la página. */
function medirFiltros() {
  const caja = (s) => {
    const r = document.querySelector(s).getBoundingClientRect();
    return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) };
  };
  return {
    pildoras: caja('[data-ventas-periodo] .periodo > .pildoras'),
    campo: caja('[data-ventas-periodo] [data-periodo-abrir]'),
    buscador: caja('.ventas__filtros > .buscador'),
    filtros: caja('.ventas__filtros')
  };
}
/* Para cada selector, si el panel de los calendarios queda encima: en el centro de lo que se cruzan, dentro de la
   pantalla, lo que se ve es del panel. null si no se cruzan. Corre en la página. */
function panelEncimaDe(selectores) {
  const panel = document.querySelector('[data-ventas-periodo] [data-periodo-calendarios]');
  const pa = panel.getBoundingClientRect();
  return selectores.map((s) => {
    const x = document.querySelector(s).getBoundingClientRect();
    const izq = Math.max(pa.left, x.left, 0);
    const der = Math.min(pa.right, x.right, document.documentElement.clientWidth);
    const arr = Math.max(pa.top, x.top, 0);
    const aba = Math.min(pa.bottom, x.bottom, window.innerHeight);
    if (der <= izq || aba <= arr) return null;
    const visto = document.elementFromPoint((izq + der) / 2, (arr + aba) / 2);
    return !!visto && panel.contains(visto);
  });
}
/* Con un solo calendario (celular y tableta, pedido del 11-dic-2026): qué calendario muestra el panel (data-lado), qué
   píldora está elegida, Desde o Hasta, y qué dice cada una, cuáles calendarios se ven, el mes de cada uno y dónde está
   el foco, si está en un día (su calendario y su día). Corre en la página. */
function leerLados() {
  const caja = document.querySelector('[data-ventas-periodo] .periodo');
  const panel = caja.querySelector('[data-periodo-calendarios]');
  const radios = [...caja.querySelectorAll('[data-periodo-lados] input[type="radio"]')];
  const cal = (k) => caja.querySelector('[data-calendario="' + k + '"]');
  const mes = (k) => (cal(k) && cal(k).querySelector('[data-mes]') ? cal(k).querySelector('[data-mes]').dataset.mes : null);
  const f = document.activeElement;
  return {
    lado: panel.dataset.lado || null,
    elegida: (radios.find((r) => r.checked) || {}).value || null,
    textos: radios.map((r) => r.closest('label').innerText.replace(/\s+/g, ' ').trim()),
    seVen: ['desde', 'hasta'].map((k) => !!cal(k) && cal(k).getClientRects().length > 0),
    meses: { desde: mes('desde'), hasta: mes('hasta') },
    foco: f && f.matches && f.matches('[data-calendario] button[data-dia]') ? { calendario: f.closest('[data-calendario]').dataset.calendario, dia: f.dataset.dia } : null
  };
}
/* Lo que debe mostrar el Historial con las ventas de deDiciembre() y un rango (AAAA-MM-DD, los dos días enteros): las
   ventas de la página 1 por su id, de la más nueva a la más vieja; lo cobrado (céntimos) y cuántas, sin la anulada; y
   la barra de páginas, o null si caben en una. Corre en la prueba. */
function delRango(caso, desde, hasta, porPagina) {
  const [inicio, fin] = [Date.parse(desde + 'T00:00:00-05:00'), Date.parse(hasta + 'T00:00:00-05:00') + DIA];
  const anuladas = caso.reversos.map((r) => r.venta);
  const del = caso.ventas.filter((v) => v.fecha >= inicio && v.fecha < fin).sort((x, y) => y.fecha - x.fecha || y.numero - x.numero);
  const vigentes = del.filter((v) => !anuladas.includes(v.id));
  return {
    filas: del.slice(0, porPagina).map((v) => v.id),
    cobrado: vigentes.reduce((s, v) => s + v.total, 0),
    cuantas: vigentes.length,
    barra: del.length > porPagina ? `1 a ${porPagina} de ${del.length} ventas` : null
  };
}
// Los totales de las ventas cobradas de la página que se ve, como se leen en la tabla
function totalesVigentes() {
  return [...document.querySelectorAll('[data-resultados] .tabla tbody tr[data-ruta]:not(.fila--apagada)')].map((tr) => tr.cells[tr.cells.length - 1].innerText.trim());
}
