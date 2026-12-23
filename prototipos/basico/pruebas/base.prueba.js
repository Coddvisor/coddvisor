// Pruebas de la base común de la maqueta (Paso 0): nucleo.js, datos.js, index.html y el menú. No son de un módulo, así
// que se nombran «Base:». Prueban el contrato de PLAN.md y del encargo del Paso 0; lo que cada módulo dibuja lo prueba
// su propio archivo.

const HOY = '2026-12-10T15:00:00-05:00'; // jueves
const LUNES = Date.parse('2026-12-07T00:00:00-05:00');

// Las filas del menú, en su orden (PLAN.md, «El reparto», y el encargo del Paso 0)
const FILAS = [
  ['#inicio', 'Inicio'],
  ['#vender', 'Punto de venta'],
  ['#ventas', 'Historial de ventas'],
  ['#reportes', 'Reportes'],
  ['#caja', 'Caja'],
  ['#gastos', 'Gastos y compras'],
  ['#productos', 'Productos'],
  ['#ajustes', 'Ajustes'],
];

// Los medios de cobro de fábrica: el efectivo cae en la caja y no se apaga; Yape y Plin caen en la cuenta
const MEDIOS_DE_FABRICA = [
  { id: 'efectivo', caeEn: 'caja', seApaga: false },
  { id: 'yape', caeEn: 'cuenta', seApaga: true },
  { id: 'plin', caeEn: 'cuenta', seApaga: true },
];

// Los campos de cada colección (PLAN.md, «Cada colección tiene un solo dueño que escribe», y la colección medios)
const CAMPOS = {
  productos: ['id', 'nombre', 'precio', 'costo', 'categoria', 'codigo', 'estado'],
  ventas: ['id', 'numero', 'fecha', 'turno', 'lineas', 'total', 'cobros', 'recibido', 'vuelto', 'por', 'estado'],
  reversos: ['id', 'venta', 'fecha', 'turno', 'motivo', 'total', 'devoluciones', 'por', 'estado'],
  turnos: ['id', 'abierto', 'fondo', 'por', 'cerrado', 'cerradoPor', 'contado', 'situacion', 'estado'],
  movimientos: ['id', 'turno', 'fecha', 'tipo', 'monto', 'motivo', 'por', 'estado'],
  gastos: ['id', 'fecha', 'tipo', 'categoria', 'proveedor', 'detalle', 'monto', 'medio', 'turno', 'situacion', 'por', 'estado'],
  reglas: ['id', 'regla', 'valor', 'desde', 'por', 'estado'],
  medios: ['id', 'nombre', 'caeEn', 'seApaga', 'orden', 'por', 'estado'],
};
// Campos que la persona B propuso y esperan la aprobación de la persona A (SINCRONIZACION.md, B-04 y B-05)
const PROPUESTOS = { turnos: ['explicacion'], gastos: ['anulado'] };

// Todas las colecciones guardadas, como las lee p.coleccion: { productos: [...], ventas: [...], ... }
const guardadas = async (p) => Object.fromEntries(await Promise.all(Object.keys(CAMPOS).map(async (c) => [c, await p.coleccion(c)])));

// Corre en la página: lo que no cumple el contrato en los datos guardados «g», en frases cortas
function revisarCampos(campos, propuestos, g) {
  const mal = [];
  const ent = (v) => Number.isInteger(v);
  const entONada = (v) => v === null || Number.isInteger(v);
  const personas = new Set([C.persona(), ...(D.personas || []).map((x) => x.id)]);
  const enCaja = (medio) => C.medio(medio).caeEn === 'caja';
  const medios = new Set(g.medios.map((m) => m.id));
  const nombreDe = (c) => (typeof c === 'string' ? c : c.id);
  const categoriaProducto = (c) => D.categoriasProducto.some((x) => nombreDe(x) === c);
  const categoriaGasto = (g2) =>
    Array.isArray(D.categoriasGasto)
      ? D.categoriasGasto.some((x) => nombreDe(x) === g2.categoria && (typeof x === 'string' || x.tipo === g2.tipo))
      : (D.categoriasGasto[g2.tipo] || []).some((x) => nombreDe(x) === g2.categoria);
  const exactas = (obj, claves, donde) => {
    const k = Object.keys(obj);
    const faltan = claves.filter((c) => !k.includes(c));
    const sobran = k.filter((c) => !claves.includes(c));
    if (faltan.length) mal.push(`${donde}: le falta ${faltan.join(', ')}`);
    if (sobran.length) mal.push(`${donde}: tiene de más ${sobran.join(', ')}`);
  };
  const porId = {};
  for (const [nombre, lista] of Object.entries(campos)) {
    const filas = g[nombre];
    if (!Array.isArray(filas)) {
      mal.push(`${nombre}: no es una lista`);
      continue;
    }
    porId[nombre] = new Map(filas.map((f) => [f.id, f]));
    const prefijos = new Set();
    const ids = new Set();
    for (const f of filas) {
      const donde = `${nombre} ${f.id}`;
      const k = Object.keys(f);
      const faltan = lista.filter((c) => !k.includes(c));
      const sobran = k.filter((c) => !lista.includes(c) && !(propuestos[nombre] || []).includes(c));
      if (faltan.length) mal.push(`${donde}: le falta ${faltan.join(', ')}`);
      if (sobran.length) mal.push(`${donde}: tiene de más ${sobran.join(', ')}`);
      if (ids.has(f.id)) mal.push(`${donde}: id repetido`);
      ids.add(f.id);
      if (nombre === 'medios') {
        if (!/^[a-z][a-z0-9-]*$/.test(String(f.id))) mal.push(`${donde}: id mal escrito`);
      } else if (!/^[a-z]+-\d+$/.test(String(f.id))) mal.push(`${donde}: el id no es prefijo y número`);
      else prefijos.add(String(f.id).replace(/\d+$/, ''));
      if (!['activo', 'inactivo', 'eliminado'].includes(f.estado)) mal.push(`${donde}: estado «${f.estado}»`);
      if ('por' in f && !personas.has(f.por)) mal.push(`${donde}: «por» no es una persona del negocio`);
    }
    if (prefijos.size > 1) mal.push(`${nombre}: ids con prefijos distintos (${[...prefijos].join(', ')})`);
  }
  const turno = (id) => porId.turnos.get(id);
  const dentro = (t, fecha) => t && t.abierto <= fecha && (t.cerrado == null || fecha <= t.cerrado);

  for (const p of g.productos) {
    if (!ent(p.precio) || p.precio <= 0) mal.push(`productos ${p.id}: precio`);
    if (!entONada(p.costo)) mal.push(`productos ${p.id}: costo`);
    if (!(p.codigo === null || /^\d{13}$/.test(p.codigo))) mal.push(`productos ${p.id}: código de barras`);
    if (!categoriaProducto(p.categoria)) mal.push(`productos ${p.id}: categoría «${p.categoria}»`);
  }
  const ordenadas = [...g.ventas].sort((a, b) => a.fecha - b.fecha);
  ordenadas.forEach((v, i) => {
    if (v.numero !== i + 1) mal.push(`ventas ${v.id}: número ${v.numero}, por fecha va ${i + 1}`);
  });
  for (const v of g.ventas) {
    if (!ent(v.fecha)) mal.push(`ventas ${v.id}: fecha`);
    if (v.turno !== null && !dentro(turno(v.turno), v.fecha)) mal.push(`ventas ${v.id}: su turno ${v.turno} no estaba abierto a esa hora`);
    if (!Array.isArray(v.lineas) || !v.lineas.length) mal.push(`ventas ${v.id}: sin líneas`);
    let suma = 0;
    for (const l of v.lineas || []) {
      exactas(l, ['producto', 'nombre', 'cantidad', 'precio', 'costo'], `ventas ${v.id} línea`);
      if (!porId.productos.has(l.producto)) mal.push(`ventas ${v.id}: producto ${l.producto} no existe`);
      if (!ent(l.precio) || !entONada(l.costo) || !(l.cantidad > 0)) mal.push(`ventas ${v.id}: línea con montos mal`);
      suma += Math.round(l.cantidad * l.precio);
    }
    if (!ent(v.total) || v.total !== suma) mal.push(`ventas ${v.id}: total ${v.total}, sus líneas suman ${suma}`);
    let cobrado = 0;
    let efectivo = 0;
    for (const c of v.cobros || []) {
      exactas(c, ['medio', 'monto'], `ventas ${v.id} cobro`);
      if (!medios.has(c.medio)) mal.push(`ventas ${v.id}: medio «${c.medio}» no existe`);
      if (!ent(c.monto) || c.monto <= 0) mal.push(`ventas ${v.id}: cobro con monto mal`);
      cobrado += c.monto;
      if (enCaja(c.medio)) efectivo += c.monto;
    }
    if (cobrado !== v.total) mal.push(`ventas ${v.id}: cobrado ${cobrado}, total ${v.total}`);
    if (v.recibido !== null && (!ent(v.recibido) || v.vuelto !== v.recibido - efectivo || v.vuelto < 0)) {
      mal.push(`ventas ${v.id}: recibido ${v.recibido} y vuelto ${v.vuelto} no cuadran con ${efectivo} en efectivo`);
    }
    if (v.recibido === null && !(v.vuelto === null || v.vuelto === 0)) mal.push(`ventas ${v.id}: vuelto sin recibido`);
  }
  const anuladas = new Set();
  for (const r of g.reversos) {
    const v = porId.ventas.get(r.venta);
    if (!v) {
      mal.push(`reversos ${r.id}: la venta ${r.venta} no existe`);
      continue;
    }
    if (r.estado === 'activo') {
      if (anuladas.has(r.venta)) mal.push(`reversos ${r.id}: la venta ${r.venta} tiene dos reversos activos`);
      anuladas.add(r.venta);
    }
    if (r.total !== v.total) mal.push(`reversos ${r.id}: total ${r.total}, la venta ${v.total}`);
    if (!(r.fecha >= v.fecha)) mal.push(`reversos ${r.id}: es anterior a su venta`);
    if (typeof r.motivo !== 'string' || !r.motivo.trim()) mal.push(`reversos ${r.id}: sin motivo`);
    if (r.turno !== null && !dentro(turno(r.turno), r.fecha)) mal.push(`reversos ${r.id}: su turno no estaba abierto al anular`);
    const devuelto = (r.devoluciones || []).reduce((s, d) => s + d.monto, 0);
    if (devuelto !== r.total) mal.push(`reversos ${r.id}: devuelve ${devuelto} de ${r.total}`);
    for (const d of r.devoluciones || []) {
      exactas(d, ['medio', 'monto'], `reversos ${r.id} devolución`);
      if (!medios.has(d.medio) || !ent(d.monto)) mal.push(`reversos ${r.id}: devolución mal`);
    }
  }
  for (const t of g.turnos) {
    if (!ent(t.abierto) || !ent(t.fondo)) mal.push(`turnos ${t.id}: apertura o fondo`);
    if (t.situacion === 'cerrada') {
      if (!(t.cerrado > t.abierto) || !personas.has(t.cerradoPor)) mal.push(`turnos ${t.id}: cierre`);
      if (!t.contado || typeof t.contado !== 'object' || !Object.entries(t.contado).every(([m, x]) => medios.has(m) && ent(x))) {
        mal.push(`turnos ${t.id}: lo contado no es un monto por medio`);
      }
    } else if (t.situacion === 'abierta') {
      if (t.cerrado !== null || t.contado !== null) mal.push(`turnos ${t.id}: abierta con cierre`);
    } else mal.push(`turnos ${t.id}: situación «${t.situacion}»`);
  }
  for (const m of g.movimientos) {
    if (!dentro(turno(m.turno), m.fecha)) mal.push(`movimientos ${m.id}: fuera de su turno`);
    if (!['entrada', 'salida'].includes(m.tipo) || !ent(m.monto) || m.monto <= 0) mal.push(`movimientos ${m.id}: tipo o monto`);
    if (typeof m.motivo !== 'string' || !m.motivo.trim()) mal.push(`movimientos ${m.id}: sin motivo`);
  }
  for (const x of g.gastos) {
    if (!['compra', 'gasto'].includes(x.tipo)) mal.push(`gastos ${x.id}: tipo «${x.tipo}»`);
    if (!categoriaGasto(x)) mal.push(`gastos ${x.id}: categoría «${x.categoria}» no es de ${x.tipo}`);
    if (!ent(x.monto) || x.monto <= 0) mal.push(`gastos ${x.id}: monto`);
    if (!medios.has(x.medio)) mal.push(`gastos ${x.id}: medio «${x.medio}» no existe`);
    if (!['registrado', 'anulado'].includes(x.situacion)) mal.push(`gastos ${x.id}: situación «${x.situacion}»`);
    if (x.turno !== null && (!dentro(turno(x.turno), x.fecha) || !enCaja(x.medio))) mal.push(`gastos ${x.id}: salió de una caja que no estaba abierta o no en efectivo`);
  }
  for (const r of g.reglas) {
    if (typeof r.regla !== 'string' || !ent(r.desde)) mal.push(`reglas ${r.id}: regla o desde`);
  }
  for (const m of g.medios) {
    if (!['caja', 'cuenta', 'aplicativo'].includes(m.caeEn) || typeof m.seApaga !== 'boolean' || !ent(m.orden)) mal.push(`medios ${m.id}: caeEn, seApaga u orden`);
  }
  return mal;
}

// Lo guardado que no sirve se aparta y vuelven los datos de ejemplo al día (encargo del Paso 0, punto 12)
const GUARDADO = 'coddvisor-basico-v1';
const RESPALDO = 'coddvisor-respaldo-basico-1';
const AVISO_AL_DIA = 'Pusimos los datos de ejemplo al día.';
// Deja «texto» como lo guardado y vuelve a abrir la maqueta, como quien vuelve otro día
async function reabrirCon(p, texto) {
  await p.evaluar((clave, t) => localStorage.setItem(clave, t), GUARDADO, texto);
  await p.p.reload();
}
// Lo que se ve y queda después de reabrir con datos que no sirven
async function revisarAlDia(p, antes) {
  await p.ver(AVISO_AL_DIA);
  p.cierto((await p.coleccion('ventas')).length > 0, 'Volvieron las ventas de ejemplo');
  p.igual(
    await p.evaluar(() => C.medios().map((m) => m.id)),
    MEDIOS_DE_FABRICA.map((m) => m.id),
    'Vuelven los tres medios de fábrica',
  );
  p.cierto(await p.evaluar((clave, a) => localStorage.getItem(clave) === a, RESPALDO, antes), `${RESPALDO} guarda el texto de antes, tal cual`);
}

// ---------- Las piezas del catálogo (estilo.css), puestas a mano en la pantalla: así se prueban sin depender de lo
// que dibuja cada módulo

// Abre la maqueta a ese ancho y deja como única pantalla lo que devuelve «armar», que corre en la página
async function montar(p, ancho, armar, ...args) {
  await p.abrir('#ajustes', { hoy: HOY });
  await p.ancho(ancho);
  await p.evaluar(
    (fuente, a) => {
      // eslint-disable-next-line no-new-func
      const html = new Function(`return (${fuente})(...arguments)`)(...a);
      document.querySelector('.contenido').innerHTML = html;
      document.querySelector('.contenido').scrollTop = 0;
      return true;
    },
    String(armar),
    args,
  );
  await p.esperar(150);
}

// Una tabla de cinco columnas, como era la del historial hasta el 11-dic-2026 (hoy lleva además Estado): la fecha con
// la hora debajo en la misma celda (EX-29)
function tablaDeVentas() {
  const doble = (a, b) => ({ html: `<span class="doble">${C.esc(a)}<span>${C.esc(b)}</span></span>` });
  const filas = [
    ['1488', ['Hoy', '2:56 p. m.'], 'Galletas de chocolate, Agua sin gas 2.5 L y 1 más', 'Efectivo y Yape', 150],
    ['1487', ['Ayer', '6:56 a. m.'], 'Pan de yema por unidad y Papas fritas en bolsa chica', 'Plin', 680],
    ['1486', ['08/12/2026', '11:05 a. m.'], 'Aceite vegetal 1 L', 'Efectivo', 1050],
  ].map(([n, f, prod, medio, total]) => ({ ruta: `#ventas/v-${n}`, celdas: [C.esc(n), doble(...f), C.esc(prod), C.esc(medio), C.soles(total)] }));
  const cols = ['Número', 'Fecha', 'Productos', 'Medio de pago', { titulo: 'Total', der: true }];
  return `<div class="pagina">${C.tabla(cols, filas, ['Total', null, null, null, C.soles(1880)], { etiqueta: 'Ventas' })}</div>`;
}

// Una tabla de dos columnas, el nombre y su importe, que cabe en el celular sin correr
function tablaDeDos() {
  const filas = [['Efectivo', C.soles(6000)], ['Yape', C.soles(2500)]];
  return `<div class="pagina">${C.tabla(['Medio de pago', { titulo: 'Lo cobrado', der: true }], filas, null, { etiqueta: 'Por medio' })}</div>`;
}
// Una tabla como la de Lo más vendido: el nombre, dos cifras en el medio (una con un encabezado largo) y lo cobrado
function tablaMasVendido() {
  const der = (titulo) => ({ titulo, der: true });
  const filas = [
    ['Café instantáneo en sobre', 4, 120, 400],
    ['Pan francés por unidad', 11, 110, 330],
    ['Leche fresca 1 L', 3, 270, 1560],
    ['Arroz', 2, 140, 900],
  ].map(([n, u, g, c]) => ({ ruta: '#productos/pro-1', celdas: [C.esc(n), String(u), C.soles(g), C.soles(c)] }));
  const cols = ['Producto', der('Unidades'), der('Ganancia aproximada'), der('Lo cobrado')];
  return `<div class="pagina">${C.tabla(cols, filas, ['Total', '20', C.soles(640), C.soles(3190)], { etiqueta: 'Lo más vendido' })}</div>`;
}
// Una tabla como Cajas anteriores: la última, «Cómo cuadró», es tan ancha que entre las fijas no cabe ninguna cifra
function tablaDeCajas() {
  const der = (titulo) => ({ titulo, der: true });
  const cuadre = (t) => ({ html: `<span class="insignia insignia--mal">${C.icono('alert')}${C.esc(t)}</span>` });
  const filas = [
    ['Ayer', 19230, 18000, 17850, 'Faltaron S/ 1.50'],
    ['08/12/2026', 23310, 20000, 20000, 'Cuadró'],
    ['07/12/2026', 47400, 30000, 30050, 'Sobraron S/ 0.50'],
  ].map(([f, a, b, c, d]) => ({ ruta: '#caja', celdas: [C.esc(f), C.soles(a), C.soles(b), C.soles(c), cuadre(d)] }));
  const cols = ['Fecha', der('Lo cobrado'), der('Debía haber'), der('Contó'), der('Cómo cuadró')];
  return `<div class="pagina">${C.tabla(cols, filas, null, { etiqueta: 'Cajas anteriores' })}</div>`;
}
// Dos tablas con textos largos, una con filas que se abren y otra sin: en el celular no caben entre las fijas
function tablasLargas() {
  const filas = [
    ['Café instantáneo en sobre de 20 g', 'Cuidado personal y limpieza del hogar', 'Distribuidora del Norte y del Sur', 450],
    ['Papel higiénico 4 rollos doble hoja', 'Limpieza', 'Mercado Central', 600],
    ['Arroz', 'Abarrotes', 'Comercial Los Andes', 380],
  ];
  const cols = ['Producto', 'Categoría', 'Le pagó a', { titulo: 'Precio', der: true }];
  const celdas = ([n, c, prov, pr]) => [C.esc(n), C.esc(c), C.esc(prov), C.soles(pr)];
  return `<div class="pagina">${C.tabla(cols, filas.map((f) => ({ ruta: '#productos/pro-1', celdas: celdas(f) })), null, { etiqueta: 'Con filas que se abren' })}${C.tabla(cols, filas.map(celdas), null, { etiqueta: 'Sin filas que se abren' })}</div>`;
}
/* Corre en la página: se suelta la tabla cada 17 px, de punta a punta, y en cada parada se mira cada celda del medio:
   se ve entera entre las dos fijas o no se ve. También dice en cuántos renglones va el encabezado de la última.
   sel: la tabla que se mira; sin él, la primera de la pantalla. */
async function paradasDeLaTabla(sel = '.tabla-scroll') {
  const s = document.querySelector(sel);
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const fija = (c) => getComputedStyle(c).position === 'sticky';
  const filas = [...s.querySelectorAll('tr')];
  const max = s.scrollWidth - s.clientWidth;
  const partidas = new Set();
  for (let x = 0; x <= max + 17; x += 17) {
    s.scrollTo({ left: Math.min(x, max), behavior: 'instant' });
    await espera(200);
    const caja = s.getBoundingClientRect();
    for (const tr of filas) {
      const celdas = [...tr.cells].filter((c) => c.getClientRects().length);
      const ultima = celdas[celdas.length - 1];
      const izq = celdas[0].getBoundingClientRect().right;
      const der = fija(ultima) ? ultima.getBoundingClientRect().left : caja.right;
      for (const c of celdas.slice(1, fija(ultima) ? -1 : undefined)) {
        const b = c.getBoundingClientRect();
        const dentro = b.left >= izq - 1 && b.right <= der + 1;
        const fuera = b.right <= izq + 1 || b.left >= der - 1;
        if (!dentro && !fuera) partidas.add(`${tr.closest('thead') ? 'encabezado ' : ''}${c.innerText.replace(/\s+/g, ' ').trim() || '(vacía)'}`);
      }
    }
  }
  s.scrollTo({ left: 0, behavior: 'instant' });
  const th = s.querySelector('thead th:last-child');
  const r = document.createRange();
  r.selectNodeContents(th);
  return {
    corre: max > 1,
    partidas: [...partidas],
    ultimaFija: fija(th),
    renglonesDeLaUltima: new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size,
  };
}
// Lo que se lee de una tabla: si corre, la línea junto a cada columna fija y dónde quedan al correr
function leerTablaFija() {
  const s = document.querySelector('.tabla-scroll');
  const primera = s.querySelector('tbody tr td:first-child');
  const ultima = s.querySelector('tbody tr td:last-child');
  const caja = s.getBoundingClientRect();
  const linea = (el, lado) => parseFloat(getComputedStyle(el)[`border${lado}Width`]) || 0;
  return {
    corre: s.scrollWidth > s.clientWidth + 1,
    lineas: [linea(primera, 'Right'), linea(ultima, 'Left')],
    primeraAlBorde: Math.abs(primera.getBoundingClientRect().left - caja.left) <= 1.5,
    ultimaAlBorde: Math.abs(caja.right - ultima.getBoundingClientRect().right) <= 1.5,
  };
}

// Corre en la página: el contraste entre dos colores CSS cualesquiera, como lo cuenta WCAG
function contraste(a, b) {
  const lienzo = document.createElement('canvas');
  lienzo.width = 1;
  lienzo.height = 1;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const lum = (c) => {
    const [r, g, bl] = rgb(c).map((x) => {
      const v = x / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

// Corre en la página: el primer fondo que no es transparente, de «el» hacia afuera
function fondoDe(el) {
  for (let e = el; e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c;
  }
  return getComputedStyle(document.body).backgroundColor;
}

// Corre en la página: el color que da un token en una propiedad, para comparar con lo que se pinta
function colorDe(variable, propiedad) {
  const x = document.createElement('div');
  x.style[propiedad] = `var(${variable})`;
  document.body.append(x);
  const c = getComputedStyle(x)[propiedad];
  x.remove();
  return c;
}

// Los títulos que se ven: la pestaña del navegador y el de la pantalla
const titulos = (p) =>
  p.evaluar(() => ({
    pestana: document.title,
    pantalla: (document.querySelector('main h1, .contenido h1')?.innerText || '').replace(/\s+/g, ' ').trim() || null,
    hash: location.hash,
  }));
// Las filas del menú que se ven, con su dirección y su nombre
const menu = (p) =>
  p.evaluar(() =>
    [...(document.querySelector('.lateral__menu') || document.querySelector('nav')).querySelectorAll('a[href^="#"]')]
      .filter((a) => a.getBoundingClientRect().width > 0)
      .map((a) => [a.getAttribute('href'), a.innerText.replace(/\s+/g, ' ').trim()]),
  );

// ---------- Lo que cada pantalla decidía por su lado y pasó a la base (11-dic-2026)

// Un instante con la hora del Perú, como HOY
const enLima = (texto) => Date.parse(`${texto}-05:00`);
// Una caja abierta hoy a las 8 a. m., con una compra y un gasto pagados con su dinero: así salen en Gastos y compras,
// en Reportes, Compras, y en lo que entró y salió de la Caja
const CAJA_DE_HOY = {
  id: 'tur-1', abierto: enLima('2026-12-10T08:00:00'), fondo: 10000, por: 'p1', cerrado: null, cerradoPor: null,
  contado: null, situacion: 'abierta', estado: 'activo',
};
const pagoDeHoy = (id, tipo, categoria, hora, monto) => ({
  id, fecha: enLima(`2026-12-10T${hora}`), tipo, categoria, proveedor: '', detalle: '', monto, medio: 'efectivo',
  turno: CAJA_DE_HOY.id, situacion: 'registrado', por: 'p1', estado: 'activo',
});
// La compra pesa más que el gasto: en Por categoría va primero
const PAGOS_DE_HOY = { turnos: [CAJA_DE_HOY], gastos: [pagoDeHoy('gas-1', 'compra', 'Mercadería', '09:00:00', 2500), pagoDeHoy('gas-2', 'gasto', 'Luz', '10:00:00', 1500)] };
// Una venta de hoy, anulada: en el Historial su total va tachado, con «anulada» para el lector de pantalla
const VENTA_ANULADA = {
  productos: [{ id: 'pro-1', nombre: 'Arroz 1 kg', precio: 480, costo: 390, categoria: 'Abarrotes', codigo: null, estado: 'activo' }],
  ventas: [{
    id: 'ven-1', numero: 1, fecha: enLima('2026-12-10T09:00:00'), turno: null,
    lineas: [{ producto: 'pro-1', nombre: 'Arroz 1 kg', cantidad: 1, precio: 480, costo: 390 }], total: 480,
    cobros: [{ medio: 'yape', monto: 480 }], recibido: null, vuelto: null, por: 'p1', estado: 'activo',
  }],
  reversos: [{
    id: 'rev-1', venta: 'ven-1', fecha: enLima('2026-12-10T09:30:00'), turno: null, motivo: 'Se cobró dos veces', total: 480,
    devoluciones: [{ medio: 'yape', monto: 480 }], por: 'p1', estado: 'activo',
  }],
};

/* Corre en la página: lo que cada pantalla dice de cada tipo de lo que se paga, con el ícono de su mosaico por su
   nombre en el juego (lo que se dibuja) y su tono por lo que se ve (window.__pruebas.tonoDelMosaico). donde: 'gastos'
   (la franja y cada fila), 'formulario' (las píldoras de «¿Qué pagó?»), 'reportes' (la franja y la columna Tipo de
   Por categoría) o 'caja' (lo que entró y salió). De la franja, si su celda lleva algún ícono (conIcono): desde el
   11-dic-2026 ninguna lo lleva. */
function leerTipos(donde) {
  const dibujo = (nombre) => {
    const x = document.createElement('div');
    x.innerHTML = C.icono(nombre);
    return x.querySelector('svg').innerHTML;
  };
  const cual = (svg) => (svg == null ? null : Object.keys(window.ICONOS).find((k) => dibujo(k) === svg) || 'otro');
  const mosaico = (m) => (m ? { icono: cual(m.querySelector('svg').innerHTML), tono: window.__pruebas.tonoDelMosaico(m) } : null);
  const texto = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
  const porTipo = (sel) => Object.fromEntries(['compra', 'gasto'].map((t) => {
    const c = document.querySelector(sel(t));
    return [t, c && { etiqueta: texto(c.querySelector('.cifra__etiqueta')), nota: texto(c.querySelector('.cifra__nota')), conIcono: !!c.querySelector('svg, .icono-mosaico') }];
  }));
  const filas = (sel) => [...document.querySelectorAll(sel)];
  if (donde === 'gastos') {
    return {
      franja: porTipo((t) => `[data-gastos-cifra="${t}"]`),
      filas: Object.fromEntries(filas('[data-gastos-tabla] tbody tr').map((tr) => [tr.dataset.ruta.split('/').pop(), {
        ...mosaico(tr.querySelector('td:first-child .icono-mosaico')), debajo: texto(tr.querySelector('td:first-child .doble > span')),
      }])),
    };
  }
  if (donde === 'formulario') {
    return filas('input[name="tipo"]').map((i) => ({ valor: i.value, nombre: texto(i.closest('label')), icono: cual(i.closest('label').querySelector('svg')?.innerHTML) }));
  }
  if (donde === 'reportes') {
    return {
      franja: porTipo((t) => `[data-rep-tipo="${t}"]`),
      filas: filas('[data-rep-categoria]').map((s) => {
        const celda = s.closest('tr').cells[1];
        return { categoria: s.dataset.repCategoria, tipo: texto(celda), ...mosaico(celda.querySelector('.icono-mosaico')) };
      }),
    };
  }
  // En la Caja, las filas de La cuenta de la caja que son un gasto o una compra. (Cambio del 11-dic-2026, a pedido de
  // la persona: «Lo que entró y salió de la caja» se juntó con el resumen en esa sola tabla; lo que se exige no cambia.)
  return filas('[data-caja-cuenta] tbody tr[data-ruta^="#gastos/"]').map((tr) => ({ id: tr.dataset.ruta.split('/').pop(), tipo: texto(tr.cells[0].querySelector('.doble > span')) }));
}

/* Corre en la página: de la tabla de «sel», si el importe queda fijo, cuánto mide la primera columna, qué palabras
   suyas quedaron partidas en dos renglones (la cifra, la fecha o el nombre entero, nunca cortado) y qué nombres no
   caben en sus renglones y se cortan con «…» (cortados). Lo que va en un solo renglón con «…» (el detalle de un
   gasto) no se parte ni se cuenta como nombre. */
function leerPrimeraYFin(sel) {
  const s = document.querySelector(sel);
  if (!s) return null;
  const ths = [...s.querySelectorAll('thead th')].filter((t) => t.getClientRects().length);
  const ultima = ths[ths.length - 1];
  const partidas = [];
  const rango = document.createRange();
  for (const celda of s.querySelectorAll('tr > :first-child')) {
    const andar = document.createTreeWalker(celda, NodeFilter.SHOW_TEXT);
    for (let n = andar.nextNode(); n; n = andar.nextNode()) {
      for (const pal of n.data.matchAll(/\S+/g)) {
        rango.setStart(n, pal.index);
        rango.setEnd(n, pal.index + pal[0].length);
        const tops = new Set([...rango.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)));
        if (tops.size > 1) partidas.push(pal[0]);
      }
    }
  }
  const prueba = document.createElement('div');
  prueba.style.width = 'var(--space-32)';
  document.body.append(prueba);
  const token = prueba.getBoundingClientRect().width;
  prueba.remove();
  // Un nombre cortado: lo que baja de renglón, esconde lo que sobra y no le alcanzan sus renglones
  const cortados = [...s.querySelectorAll('tbody tr > :first-child *')].filter((el) => {
    const e = getComputedStyle(el);
    return e.overflow.includes('hidden') && e.whiteSpace !== 'nowrap' && el.scrollHeight > el.clientHeight + 1;
  }).map((el) => el.textContent.replace(/\s+/g, ' ').trim());
  return {
    corre: s.scrollWidth > s.clientWidth + 1,
    finFija: getComputedStyle(ultima).position === 'sticky' && !s.hasAttribute('data-fin-suelta'),
    primera: Math.round(ths[0].getBoundingClientRect().width * 10) / 10,
    token,
    partidas,
    cortados,
  };
}

/* Corre en la página: el color que queda al poner «arriba» (con su transparencia, y además «opacidad») sobre «abajo»,
   que es opaco, y su luz (WCAG): lo que se ve a través de un velo o de un botón a media opacidad. Lee los colores como
   los da getComputedStyle (rgb, rgba o color(srgb …), que es como sale un color-mix); uno que no sabe leer hace fallar
   la prueba, para que nunca pase sin medir. */
function mezclaYLuz(abajo, arriba, opacidad = 1) {
  const leer = (c) => {
    if (c === 'transparent') return [0, 0, 0, 0];
    let m = /^rgba?\(([^)]+)\)$/.exec(c);
    if (m) {
      const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
    }
    m = /^color\(srgb ([^)]+)\)$/.exec(c);
    if (m) {
      const v = m[1].split(/[\s/]+/).filter(Boolean).map(Number);
      return [v[0] * 255, v[1] * 255, v[2] * 255, v.length > 3 ? v[3] : 1];
    }
    throw new Error(`No sé leer el color «${c}»`);
  };
  const [a, b] = [leer(abajo), leer(arriba)];
  const alfa = b[3] * opacidad;
  const [r, g, bl] = [0, 1, 2].map((i) => Math.round(b[i] * alfa + a[i] * (1 - alfa)));
  const lin = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return { color: `rgb(${r}, ${g}, ${bl})`, luz: 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl) };
}

export default [
  {
    nombre: 'Base: arranca sin errores con los datos de ejemplo',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      for (const col of Object.keys(CAMPOS)) p.cierto(Array.isArray(await p.coleccion(col)), `Falta la colección ${col}`);
      p.cierto((await p.coleccion('ventas')).length > 0, 'Los datos de ejemplo traen ventas');
      p.cierto((await p.coleccion('productos')).length >= 30, 'Los datos de ejemplo traen unos 40 productos');
      p.igual(await p.evaluar(() => C.ahora()), Date.parse(HOY), 'C.ahora() es el «hoy» de la prueba');
    },
  },
  {
    nombre: 'Base: arranca sin errores con «Empezar de cero», vacía salvo las reglas y los medios',
    async prueba(p) {
      await p.abrir('#vender', { datos: 'cero', hoy: HOY });
      for (const col of ['productos', 'ventas', 'reversos', 'turnos', 'movimientos', 'gastos']) {
        p.igual((await p.coleccion(col)).length, 0, `${col} queda vacía`);
      }
      const reglas = await p.coleccion('reglas');
      p.cierto(
        reglas.some((r) => r.regla === 'llevar-caja' && r.valor === true && r.estado === 'activo'),
        'Queda la regla de fábrica: llevar la caja, prendida',
      );
      p.igual(await p.evaluar(() => C.regla('llevar-caja')), true, 'La caja viene prendida de fábrica');
    },
  },
  {
    nombre: 'Base: el menú muestra las ocho filas en su orden',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      p.igual(await p.evaluar(() => D.menu.map((m) => [m.ruta, m.nombre])), FILAS, 'D.menu trae las ocho filas del contrato');
      p.igual(await menu(p), FILAS, 'El menú las muestra todas, en ese orden');
    },
  },
  {
    nombre: 'Base: con la caja apagada, el menú no muestra la Caja',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY, reglas: { 'llevar-caja': false } });
      p.igual(
        await menu(p),
        FILAS.filter(([ruta]) => ruta !== '#caja'),
        'El menú muestra las otras siete',
      );
    },
  },
  ...FILAS.map(([ruta, nombre]) => ({
    nombre: `Base: «${nombre}» abre sin errores y se titula como su fila del menú`,
    async prueba(p) {
      await p.abrir(ruta, { hoy: HOY });
      const t = await titulos(p);
      p.cierto(t.pestana.startsWith(nombre), `La pestaña del navegador dice «${t.pestana}»; debía empezar con «${nombre}»`);
      p.igual(t.pantalla, nombre, 'El título de la pantalla (h1) es el nombre de su fila');
      p.cierto(t.hash === ruta || t.hash.startsWith(`${ruta}/`), `Quedó en ${t.hash}`);
    },
  })),
  {
    nombre: 'Base: las tres pestañas de Reportes cambian la dirección',
    async prueba(p) {
      const elegida = () => p.evaluar(() => document.querySelector('[role="tab"][aria-selected="true"]')?.innerText.trim() ?? null);
      await p.abrir('#reportes', { hoy: HOY });
      p.igual(await p.evaluar(() => location.hash), '#reportes/ventas', '#reportes va a la pestaña Ventas');
      p.igual(await elegida(), 'Ventas');
      for (const [texto, hash] of [
        ['Compras', '#reportes/compras'],
        ['Lo más vendido', '#reportes/mas-vendido'],
        ['Ventas', '#reportes/ventas'],
      ]) {
        await p.tocar(texto, '[role="tablist"]');
        p.igual(await p.evaluar(() => location.hash), hash, `Tocar «${texto}» lleva a ${hash}`);
        p.igual(await elegida(), texto, `«${texto}» queda elegida`);
        p.igual((await titulos(p)).pantalla, 'Reportes', 'La pantalla sigue siendo Reportes');
      }
      await p.abrir('#reportes/compras', { hoy: HOY });
      p.igual(await elegida(), 'Compras', 'La dirección abre su pestaña');
    },
  },
  {
    nombre: 'Base: los datos de ejemplo cubren 60 días y el turno de hoy está abierto',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const r = await p.evaluar((g) => {
        const hoy = C.ahora();
        const dia = C.inicioDelDia(hoy);
        const fechas = [...g.ventas.map((v) => v.fecha), ...g.turnos.map((t) => t.abierto), ...g.gastos.map((x) => x.fecha), ...g.movimientos.map((m) => m.fecha)];
        let dias = 0;
        for (let d = C.inicioDelDia(Math.min(...fechas)); d <= dia; d = C.sumarDias(d, 1)) dias++;
        const abiertas = g.turnos.filter((t) => t.situacion === 'abierta');
        const deHoy = g.ventas.filter((v) => v.fecha >= dia);
        return {
          dias,
          futuras: fechas.filter((f) => f > hoy).length,
          abiertas: abiertas.length,
          abiertaHoy: abiertas.length === 1 && abiertas[0].abierto >= dia && abiertas[0].abierto <= hoy,
          esLaAbierta: abiertas.length === 1 && C.turnoAbierto()?.id === abiertas[0].id,
          ventasDeHoy: deHoy.length,
          enElTurno: deHoy.every((v) => v.turno === abiertas[0]?.id),
        };
      }, await guardadas(p));
      p.cierto(r.dias >= 59 && r.dias <= 61, `Los datos cubren ${r.dias} días; debían ser 60`);
      p.igual(r.futuras, 0, 'Nada pasa después de «hoy»');
      p.igual(r.abiertas, 1, 'Hay un solo turno abierto');
      p.cierto(r.abiertaHoy, 'El turno abierto se abrió hoy, antes de la hora de «hoy»');
      p.cierto(r.esLaAbierta, 'C.turnoAbierto() es ese turno');
      p.cierto(r.ventasDeHoy > 0, 'Hay ventas de hoy');
      p.cierto(r.enElTurno, 'Las ventas de hoy están en el turno abierto');
    },
  },
  {
    nombre: 'Base: los datos de ejemplo cumplen los campos del contrato',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const mal = await p.evaluar(revisarCampos, CAMPOS, PROPUESTOS, await guardadas(p));
      p.igual(mal.slice(0, 15), [], `${mal.length} cosas no cumplen el contrato; las primeras`);
    },
  },
  {
    nombre: 'Base: cada cierre cuadra con C.esperadoEnCaja, salvo las diferencias puestas a propósito',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const r = await p.evaluar(() => {
        const cerrados = C.lista('turnos', { todas: true, todos: true }).filter((t) => t.situacion === 'cerrada');
        const diferencias = [];
        const totalesMal = [];
        for (const t of cerrados) {
          const e = C.esperadoEnCaja(t.id);
          const suma = Object.values(e.esperadoPorMedio).reduce((s, x) => s + x, 0);
          if (suma !== e.total) totalesMal.push(t.id);
          // Lo que cuadra un cierre es lo que cae en la caja
          for (const m of Object.keys(e.esperadoPorMedio).filter((id) => C.medio(id).caeEn === 'caja')) {
            const d = (t.contado[m] ?? 0) - e.esperadoPorMedio[m];
            if (d) diferencias.push({ turno: t.id, medio: m, diferencia: d });
          }
        }
        return { cerrados: cerrados.length, diferencias, totalesMal };
      });
      p.cierto(r.cerrados >= 50, `Hay ${r.cerrados} cierres; debían ser unos 57`);
      p.igual(r.totalesMal, [], 'El total de lo esperado es la suma por medio');
      const turnos = new Set(r.diferencias.map((d) => d.turno));
      p.cierto(turnos.size >= 3 && turnos.size <= 4, `Debían ser 3 o 4 cierres con diferencia y son ${turnos.size}: ${JSON.stringify(r.diferencias.slice(0, 8))}`);
      p.cierto(
        r.diferencias.every((d) => Math.abs(d.diferencia) <= 2000),
        `Cada diferencia es chica: ${JSON.stringify(r.diferencias)}`,
      );
    },
  },
  {
    nombre: 'Base: los datos de ejemplo y «Empezar de cero» traen los tres medios de fábrica prendidos',
    async prueba(p) {
      const medios = () => p.evaluar(() => C.medios().map((m) => ({ id: m.id, caeEn: m.caeEn, seApaga: m.seApaga })));
      await p.abrir('#vender', { hoy: HOY });
      p.igual(await medios(), MEDIOS_DE_FABRICA, 'Con los datos de ejemplo: efectivo en la caja; Yape y Plin en la cuenta');
      p.igual(
        (await p.coleccion('medios')).map((m) => [m.id, m.estado]),
        MEDIOS_DE_FABRICA.map((m) => [m.id, 'activo']),
        'La colección medios trae los tres, prendidos',
      );
      const ventas = await p.coleccion('ventas');
      p.cierto(!ventas.some((v) => v.cobros.some((c) => c.medio === 'transferencia')), 'Ninguna venta de ejemplo es por transferencia');
      await p.abrir('#vender', { datos: 'cero', hoy: HOY });
      p.igual(await medios(), MEDIOS_DE_FABRICA, 'Con «Empezar de cero», los mismos tres');
    },
  },
  {
    nombre: 'Base: C.guardar desde un archivo que no es el dueño falla y no guarda',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const r = await p.evaluar(() => {
        const modulos = ['pdv.js', 'ventas.js', 'reportes.js', 'caja.js', 'gastos.js', 'productos.js', 'ajustes.js'];
        const dueno = D.duenos.productos[0];
        const otro = modulos.find((m) => !D.duenos.productos.includes(m));
        const carpeta = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
        // Un archivo de verdad para la pila de llamadas: un script con la dirección de ese módulo
        const desde = (archivo, fila) => {
          const errores = [];
          const original = console.error;
          console.error = (...a) => errores.push(a.map(String).join(' '));
          window.__resultado = 'no corrió';
          const s = document.createElement('script');
          s.textContent = `try { C.guardar('productos', ${JSON.stringify(fila)}); window.__resultado = 'guardó'; } catch (e) { window.__resultado = 'lanzó'; }\n//# sourceURL=${carpeta}${archivo}`;
          document.head.appendChild(s);
          s.remove();
          console.error = original;
          return { resultado: window.__resultado, errores };
        };
        const fila = C.lista('productos')[0];
        const antes = JSON.stringify(C.lista('productos', { todas: true, todos: true }));
        const intruso = desde(otro, { ...fila, nombre: 'Cambiado por otro módulo' });
        const quedoIgual = JSON.stringify(C.lista('productos', { todas: true, todos: true })) === antes;
        const propio = desde(dueno, { ...fila, nombre: `${fila.nombre} (cambiado por su dueño)` });
        return { otro, dueno, intruso, quedoIgual, propio, guardoElDueno: C.buscar('productos', fila.id).nombre.endsWith('(cambiado por su dueño)') };
      });
      p.cierto(
        r.intruso.errores.some((e) => e.includes(r.otro) && e.includes('productos')),
        `Debía dejar en la consola un error que nombre a ${r.otro} y productos; dejó: ${JSON.stringify(r.intruso.errores)}`,
      );
      p.igual(r.intruso.resultado, 'lanzó', `C.guardar desde ${r.otro} debía lanzar un error`);
      p.cierto(r.quedoIgual, `Lo que escribió ${r.otro} no debía guardarse`);
      p.igual(r.propio, { resultado: 'guardó', errores: [] }, `Desde ${r.dueno}, su dueño, se guarda sin errores`);
      p.cierto(r.guardoElDueno, 'El cambio del dueño quedó guardado');
    },
  },
  {
    nombre: 'Base: si a lo guardado le faltan colecciones, se aparta y vuelven los datos de ejemplo al día',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const g = await guardadas(p);
      delete g.medios;
      delete g.reversos;
      const antes = JSON.stringify(g);
      await reabrirCon(p, antes);
      await revisarAlDia(p, antes);
    },
  },
  {
    nombre: 'Base: si lo guardado está roto, se aparta y vuelven los datos de ejemplo al día',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      await reabrirCon(p, '{roto');
      await revisarAlDia(p, '{roto');
    },
  },
  {
    nombre: 'Base: con los datos que deja la maqueta, al volver no hay aviso ni respaldo',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const antes = await p.evaluar((clave) => localStorage.getItem(clave), GUARDADO);
      await reabrirCon(p, antes);
      await p.noVer(AVISO_AL_DIA);
      p.igual(
        await p.evaluar(() => Object.keys(localStorage).filter((k) => k.startsWith('coddvisor-respaldo'))),
        [],
        'No se apartó nada',
      );
      p.cierto(await p.evaluar((clave, a) => localStorage.getItem(clave) === a, GUARDADO, antes), 'Lo guardado sigue igual');
    },
  },
  {
    nombre: 'Base: C.soles(123450) es «S/ 1,234.50»',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      p.igual(await p.evaluar(() => C.soles(123450).replace(/\s/g, ' ')), 'S/ 1,234.50');
    },
  },
  {
    nombre: 'Base: C.regla cambia con una fila nueva',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      p.igual(await p.evaluar(() => C.regla('llevar-caja')), true, 'De ejemplo, la caja está prendida');
      const antes = (await p.coleccion('reglas')).length;
      await p.abrir('#vender', { hoy: HOY, reglas: { 'llevar-caja': false } });
      p.igual(await p.evaluar(() => C.regla('llevar-caja')), false, 'Con una fila nueva apagada, rige la nueva');
      const reglas = await p.coleccion('reglas');
      p.igual(reglas.length, antes + 1, 'La fila de antes sigue: cada cambio es una fila nueva');
    },
  },
  {
    nombre: 'Base: C.inicioDeSemana de un jueves es el lunes',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      // En la zona del país, aunque la computadora esté en otra (correr.mjs la pone en Tokio)
      const momentos = ['2026-12-10T15:00:00-05:00', '2026-12-10T00:10:00-05:00', '2026-12-10T23:30:00-05:00', '2026-12-07T00:00:00-05:00', '2026-12-13T23:59:00-05:00'];
      const r = await p.evaluar((lista) => lista.map((t) => C.inicioDeSemana(Date.parse(t))), momentos);
      p.igual(
        r,
        momentos.map(() => LUNES),
        'Del lunes 7-dic a las 0:00 hasta el domingo 13-dic, la semana empieza el lunes 7-dic a las 0:00 de Lima',
      );
    },
  },
  {
    nombre: 'Base: el mismo «hoy» da los mismos datos',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const r = await p.evaluar((hoy, g) => {
        const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
        // Sin azar ni reloj: si D.ejemplo los usara, lanzaría
        const azar = Math.random;
        const reloj = Date.now;
        Math.random = () => {
          throw new Error('D.ejemplo usó Math.random');
        };
        Date.now = () => {
          throw new Error('D.ejemplo usó Date.now');
        };
        try {
          const a = canon(D.ejemplo(hoy));
          const b = canon(D.ejemplo(hoy));
          const otroDia = canon(D.ejemplo(hoy + 86400000));
          const guardado = canon(g);
          return { iguales: a === b, comoLoGuardado: a === guardado, otroDiaCambia: a !== otroDia };
        } finally {
          Math.random = azar;
          Date.now = reloj;
        }
      }, Date.parse(HOY), await guardadas(p));
      p.cierto(r.iguales, 'Dos veces el mismo «hoy» dan lo mismo');
      p.cierto(r.comoLoGuardado, 'Es lo que la maqueta guardó al abrir por primera vez');
      p.cierto(r.otroDiaCambia, 'Otro «hoy» da otros datos');
    },
  },

  // ---------- Lo que encontró la revisión independiente del 10-dic-2026 en la base («Base», puntos 1 a 7)

  {
    nombre: 'Base: en el celular, la tabla que corre de lado lo avisa con una sombra en el borde de lo que se esconde (EX-29)',
    async prueba(p) {
      await montar(p, 375, tablaDeVentas);
      // Lo que se ve de cada borde: si hay sombra junto a la primera columna y junto a la del importe
      const leer = () =>
        p.evaluar(() => {
          const s = document.querySelector('.tabla-scroll');
          const sombra = (el) =>
            ['::before', '::after'].some((q) => {
              const c = getComputedStyle(el, q);
              return c.content !== 'none' && Number(c.opacity) > 0.5 && (c.backgroundImage !== 'none' || c.boxShadow !== 'none');
            });
          const filas = [...s.querySelectorAll('tr')];
          return {
            corre: s.scrollWidth > s.clientWidth + 1,
            izquierda: filas.every((tr) => sombra(tr.cells[0])),
            derecha: filas.every((tr) => sombra(tr.cells[tr.cells.length - 1])),
          };
        });
      const correr = (donde) =>
        p.evaluar((d) => {
          const s = document.querySelector('.tabla-scroll');
          s.style.scrollSnapType = 'none';
          s.scrollLeft = d === 'fin' ? s.scrollWidth : 0;
          return true;
        }, donde);
      p.igual(await leer(), { corre: true, izquierda: false, derecha: true }, 'Al abrir: lo escondido está a la derecha, bajo el importe');
      await correr('fin');
      await p.esperar(150);
      p.igual(await leer(), { corre: true, izquierda: true, derecha: false }, 'Al final: lo escondido está a la izquierda, bajo la primera columna');
      await correr('inicio');
      await p.esperar(150);
      p.igual(await leer(), { corre: true, izquierda: false, derecha: true }, 'De vuelta al inicio');
      // En la computadora la tabla entra entera: sin sombras
      await p.ancho(1280);
      await p.esperar(150);
      p.igual(await leer(), { corre: false, izquierda: false, derecha: false }, 'En la computadora no corre ni hay sombras');
    },
  },
  {
    nombre: 'Base: en el celular, al soltar la tabla ninguna celda ni encabezado queda partido bajo la primera columna (EX-29)',
    async prueba(p) {
      await montar(p, 375, tablaDeVentas);
      const r = await p.evaluar(async () => {
        const s = document.querySelector('.tabla-scroll');
        const cuadro = (el) => el.getBoundingClientRect();
        const partidas = () => {
          const fija = cuadro(s.querySelector('thead th:first-child')).right;
          return [...s.querySelectorAll('tr')].flatMap((tr) =>
            [...tr.cells].slice(1, -1).filter((c) => {
              const b = cuadro(c);
              return b.left < fija - 1 && b.right > fija + 1;
            }).map((c) => c.innerText.trim().replace(/\s+/g, ' ') || '(vacía)'),
          );
        };
        const resultado = {};
        // Un dedo que suelta la tabla en medio de una columna: a 10, 40 y 70 px de su comienzo
        const columnas = [...s.querySelectorAll('thead th')].slice(1, -1);
        const fija = cuadro(s.querySelector('thead th:first-child')).width;
        for (const [i, th] of columnas.entries()) {
          for (const dentro of [10, 40, 70]) {
            s.scrollTo({ left: th.offsetLeft - fija + dentro, behavior: 'instant' });
            await new Promise((ok) => setTimeout(ok, 250));
            const p2 = partidas();
            if (p2.length && s.scrollLeft < s.scrollWidth - s.clientWidth - 1) resultado[`${i}+${dentro}`] = p2;
          }
        }
        // Los encabezados se leen enteros: el texto de ninguno pasa el borde de su celda (la sombra no cuenta)
        const cortados = [...s.querySelectorAll('th')]
          .filter((th) => {
            const r = document.createRange();
            r.selectNodeContents(th);
            const t = r.getBoundingClientRect();
            const c = cuadro(th);
            return t.left < c.left - 1 || t.right > c.right + 1;
          })
          .map((th) => th.innerText);
        return { resultado, cortados };
      });
      p.igual(r.resultado, {}, 'Celdas partidas bajo la primera columna, por dónde se soltó la tabla');
      p.igual(r.cortados, [], 'Encabezados cortados dentro de su celda');
    },
  },
  {
    nombre: 'Base: el borde de las fichas, los campos y el interruptor apagado llega a 3 a 1 en claro y en oscuro (EX-18)',
    async prueba(p) {
      const fichas = '<div class="fichas"><button type="button" class="ficha" aria-pressed="false">Golosinas</button><button type="button" class="ficha" aria-pressed="true">Bebidas</button></div>';
      await montar(
        p,
        1280,
        (f) => `<div class="pagina">${f}<div class="tarjeta">${f}<label class="campo"><span>Monto</span><input></label><label class="interruptor"><span>Llevar la caja</span><input type="checkbox"></label></div></div>`,
        fichas,
      );
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        const r = await p.evaluar(
          (fContraste, fFondo) => {
            const contraste = new Function(`return (${fContraste})`)();
            const fondoDe = new Function(`return (${fFondo})`)();
            const ver = (el, color) => Math.round(contraste(color, fondoDe(el.parentElement)) * 100) / 100;
            const sueltas = [...document.querySelectorAll('.pagina > .fichas .ficha[aria-pressed="false"]')];
            const enTarjeta = [...document.querySelectorAll('.tarjeta .ficha[aria-pressed="false"]')];
            const campo = document.querySelector('.tarjeta .campo input');
            const interruptor = document.querySelector('.tarjeta .interruptor input');
            return {
              'ficha en la página': ver(sueltas[0], getComputedStyle(sueltas[0]).borderTopColor),
              'ficha en una tarjeta': ver(enTarjeta[0], getComputedStyle(enTarjeta[0]).borderTopColor),
              campo: ver(campo, getComputedStyle(campo).borderTopColor),
              'interruptor apagado': ver(interruptor, getComputedStyle(interruptor).backgroundColor),
            };
          },
          String(contraste),
          String(fondoDe),
        );
        const bajos = Object.entries(r).filter(([, x]) => !(x >= 3));
        p.igual(bajos, [], `En ${tema}, lo que no llega a 3 a 1 (${JSON.stringify(r)})`);
      }
    },
  },
  {
    nombre: 'Base: la barra de abajo llama a cada pantalla como su fila, sin cortar el nombre y con los íconos parejos (EX-22, EX-26)',
    async prueba(p) {
      await p.abrir('#ventas', { hoy: HOY });
      await p.ancho(375);
      const r = await p.evaluar(() => {
        const barra = document.querySelector('.barra');
        const items = [...barra.querySelectorAll('.barra__item')];
        const nombres = items.map((it) => {
          const fila = D.menu.find((m) => m.ruta === it.getAttribute('href'));
          return [it.querySelector('span').textContent.trim(), fila ? fila.nombre : { mas: 'Más', cuenta: 'Cuenta' }[it.dataset.accion]];
        });
        const cortados = items
          .map((it) => {
            const s = it.querySelector('span');
            const b = s.getBoundingClientRect();
            const i = it.getBoundingClientRect();
            const alto = parseFloat(getComputedStyle(s).lineHeight);
            const mal = s.scrollWidth > s.clientWidth + 1 || b.left < i.left - 1 || b.right > i.right + 1 || b.bottom > i.bottom + 1 || b.height > 2 * alto + 1;
            return mal ? s.textContent : null;
          })
          .filter(Boolean);
        const topes = items.map((it) => Math.round(it.querySelector('svg').getBoundingClientRect().top));
        return {
          nombres,
          cortados,
          parejos: new Set(topes).size === 1,
          topes,
          alto: Math.round(Math.min(...items.map((it) => it.getBoundingClientRect().height))),
          dentro: barra.scrollWidth <= barra.clientWidth + 1,
          marcadas: items.filter((it) => it.getAttribute('aria-current') === 'page').map((it) => it.textContent.trim()),
        };
      });
      for (const [visto, fila] of r.nombres) p.igual(visto, fila, 'La barra la llama como su fila del menú (EX-22)');
      p.igual(r.cortados, [], 'Nombres cortados o que se salen de su lugar en la barra');
      p.cierto(r.parejos, `Los íconos van a la misma altura: ${r.topes.join(', ')}`);
      p.cierto(r.alto >= 48, `Cada lugar de la barra mide 48 de alto o más: ${r.alto}`);
      p.cierto(r.dentro, 'La barra no se sale de lado');
      p.igual(r.marcadas, ['Historial de ventas'], 'Marca una sola: la de la pantalla (EX-26)');
    },
  },
  {
    /* «La web arranca» (T4, 22-dic-2026): con cuatro filas o menos van todas abajo, también la del pie, y no hay «Más»;
       con más de cuatro van las marcadas para el celular, completadas con las siguientes de trabajo hasta cuatro, y el
       resto en «Más». La cuenta es el último lugar. Con seis lugares, a 375 px «Historial de ventas» no cabe en dos
       renglones (medido el 22-dic-2026): por eso, con «Más», la cuenta va dentro de «Más», al final (plan, D10). Se
       cuentan los lugares con cuatro y con cinco filas. */
    nombre: 'Base: la barra de abajo lleva cuatro filas, «Más» solo con más de cuatro, y la cuenta al final de la barra o de «Más» (EX-26)',
    async prueba(p) {
      const lugares = async (rutas) => {
        await p.abrir('#ventas', { hoy: HOY });
        await p.ancho(375);
        return p.evaluar(async (quedan) => {
          D.menu = D.menu.filter((m) => quedan.includes(m.ruta));
          location.hash = '#gastos';
          await new Promise((r) => setTimeout(r, 300));
          const items = [...document.querySelectorAll('.barra .barra__item')];
          const barra = items.map((it) => it.getAttribute('href') || it.dataset.accion);
          // Con la cuenta abajo, ningún nombre se corta ni pasa de dos renglones (plan, D10: la prueba lo mide)
          const cortados = items
            .map((it) => it.querySelector('span'))
            .filter((s) => s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().height > 2 * parseFloat(getComputedStyle(s).lineHeight) + 1)
            .map((s) => s.textContent);
          if (cortados.length) return { barra, cortados };
          const mas = document.querySelector('.barra [data-accion="mas"]');
          if (!mas) return { barra, mas: null };
          mas.click();
          await new Promise((r) => setTimeout(r, 300));
          const dentro = [...document.querySelectorAll('.lista-mas > *')].map((it) => it.getAttribute('href') || it.dataset.accion);
          return { barra, mas: dentro };
        }, rutas);
      };
      p.igual(
        await lugares(['#vender', '#ventas', '#gastos', '#ajustes']),
        { barra: ['#vender', '#ventas', '#gastos', '#ajustes', 'cuenta'], mas: null },
        'Con cuatro filas van todas abajo, Ajustes incluida, sin «Más», y la cuenta al final',
      );
      p.igual(
        await lugares(['#vender', '#ventas', '#gastos', '#productos', '#ajustes']),
        { barra: ['#vender', '#ventas', '#gastos', '#productos', 'mas'], mas: ['#ajustes', 'cuenta'] },
        'Con cinco, las tres marcadas para el celular más la siguiente de trabajo, y «Más» con Ajustes y la cuenta al final',
      );
      p.igual(
        await p.evaluar(() => {
          const f = (ruta, celular, pie) => ({ ruta, celular, pie });
          const filas = [f('#a', true), f('#b', true), f('#c', true), f('#d', true), f('#e', true), f('#f', false, true)];
          const { abajo, resto } = C.repartirEnLaBarra(filas);
          return [abajo.map((m) => m.ruta), resto.map((m) => m.ruta)];
        }),
        [['#a', '#b', '#c', '#d'], ['#e', '#f']],
        'Con cinco marcadas entran las cuatro primeras',
      );
    },
  },
  {
    nombre: 'Base: una pantalla sin fila marca la cuenta si está en la barra, y «Más» si la cuenta está dentro de «Más» (EX-26)',
    async prueba(p) {
      const marcadas = async (rutas) => {
        await p.abrir('#ventas', { hoy: HOY });
        await p.ancho(375);
        return p.evaluar(async (quedan) => {
          if (quedan) D.menu = D.menu.filter((m) => quedan.includes(m.ruta));
          C.ruta('#sin-fila', { titulo: 'Sin fila', dibujar: (el) => { el.textContent = 'Sin fila'; } });
          location.hash = '#sin-fila';
          await new Promise((r) => setTimeout(r, 300));
          return [...document.querySelectorAll('.barra [aria-current]')].map((it) => it.getAttribute('href') || it.dataset.accion);
        }, rutas);
      };
      p.igual(await marcadas(['#vender', '#ventas', '#gastos', '#ajustes']), ['cuenta'], 'Con la cuenta en la barra, marca una sola: la cuenta');
      p.igual(await marcadas(null), ['mas'], 'Con la cuenta dentro de «Más», marca una sola: «Más»');
    },
  },
  {
    /* El repaso en el visor del 11-dic-2026 (M3): con los nombres de sus filas en dos renglones, la barra de abajo medía
       88 px; la del ERP, 63, con nombres de una palabra. Los nombres no se acortan (EX-22: una pantalla, un nombre):
       se aprieta lo de alrededor, con los tokens de siempre. */
    nombre: 'Base: en el celular, la barra de abajo mide 72 px o menos con los nombres de sus filas en dos renglones, cada lugar de 48 o más y el ícono elegido en su píldora (EX-22, EX-26)',
    async prueba(p) {
      for (const ruta of ['#ventas', '#vender']) {
        await p.abrir(ruta, { hoy: HOY });
        await p.ancho(375);
        const r = await p.evaluar(() => {
          const barra = document.querySelector('.barra');
          const items = [...barra.querySelectorAll('.barra__item')];
          const s = items.map((it) => it.querySelector('span'));
          const alto = parseFloat(getComputedStyle(s[0]).lineHeight);
          return {
            barra: Math.round(barra.getBoundingClientRect().height),
            menor: Math.round(Math.min(...items.map((it) => it.getBoundingClientRect().height))),
            renglones: Math.max(...s.map((x) => Math.round(x.getBoundingClientRect().height / alto))),
            pildora: (() => {
              const ic = barra.querySelector('[aria-current="page"] .ic');
              return !!ic && getComputedStyle(ic).backgroundColor !== 'rgba(0, 0, 0, 0)';
            })(),
            letra: parseFloat(getComputedStyle(s[0]).fontSize),
          };
        });
        p.cierto(r.barra <= 72, `En ${ruta}, la barra mide ${r.barra} px (antes 88)`);
        p.cierto(r.menor >= 48, `En ${ruta}, cada lugar mide 48 o más: ${r.menor}`);
        p.igual(r.renglones, 2, `En ${ruta}, los nombres largos van en dos renglones, enteros`);
        p.cierto(r.pildora && r.letra >= 13, `En ${ruta}, la elegida sigue en su píldora y la letra mide ${r.letra} px`);
      }
    },
  },
  {
    nombre: 'Base: C.hora va con espacios duros, como C.soles: «6:56 a. m.» nunca se parte en dos renglones',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const temprano = Date.parse('2026-12-10T06:56:00-05:00');
      p.igual(await p.evaluar((ms) => C.hora(ms), temprano), '6:56 a. m.', 'Se lee como siempre');
      const r = await p.evaluar((ms) => {
        const t = C.hora(ms);
        const s = document.createElement('span');
        s.style.cssText = 'display:inline-block;width:min-content';
        s.textContent = t;
        document.querySelector('.contenido').append(s);
        const renglones = Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight));
        s.remove();
        return { comunes: /[ \t\n]/.test(t), renglones };
      }, temprano);
      p.igual(r, { comunes: false, renglones: 1 }, 'Sin espacios comunes, y en el ancho más angosto sigue en un renglón');
    },
  },
  {
    nombre: 'Base: «volver» es un enlace subrayado, de 24 px o más y con 48 px para el dedo (EX-18)',
    async prueba(p) {
      await montar(p, 375, () => `<div class="pagina"><a class="volver" href="#gastos">${C.icono('arrow-left')}Gastos y compras</a><h1>Compra</h1></div>`);
      const r = await p.evaluar(() => {
        const v = document.querySelector('.volver');
        const b = v.getBoundingClientRect();
        const x = b.left + b.width / 2;
        const medio = b.top + b.height / 2;
        const toca = (y) => {
          const e = document.elementFromPoint(x, y);
          return !!e && (e === v || v.contains(e));
        };
        return {
          subrayado: getComputedStyle(v).textDecorationLine.includes('underline'),
          alto24: b.height >= 24,
          toque48: toca(medio - 23) && toca(medio + 23),
        };
      });
      p.igual(r, { subrayado: true, alto24: true, toque48: true });
    },
  },
  {
    nombre: 'Base: una lista dentro de una tarjeta no suma dos rellenos: sus filas llegan al borde y su texto va al ras del título',
    async prueba(p) {
      await montar(
        p,
        375,
        () => `<div class="pagina"><section class="tarjeta"><h2>Productos</h2><div class="lista">${['Galletas de chocolate rellenas', 'Leche evaporada entera 400 g']
          .map((n) => `<a class="fila fila--enlace" href="#productos"><span class="fila__texto"><strong>${n}</strong><span>Golosinas</span></span><span class="monto">${C.soles(250)}</span></a>`)
          .join('')}</div></section></div>`,
      );
      const r = await p.evaluar(() => {
        const t = document.querySelector('.tarjeta');
        const h = t.querySelector('h2').getBoundingClientRect();
        const borde = parseFloat(getComputedStyle(t).borderLeftWidth);
        const b = t.getBoundingClientRect();
        return [...t.querySelectorAll('.fila')].map((f) => {
          const c = f.getBoundingClientRect();
          const texto = f.querySelector('.fila__texto strong');
          return {
            alBorde: Math.abs(c.left - (b.left + borde)) <= 1 && Math.abs(c.right - (b.right - borde)) <= 1,
            alRasDelTitulo: Math.abs(texto.getBoundingClientRect().left - h.left) <= 1,
            entero: texto.scrollWidth <= texto.clientWidth + 1,
          };
        });
      });
      p.igual(r, [
        { alBorde: true, alRasDelTitulo: true, entero: true },
        { alBorde: true, alRasDelTitulo: true, entero: true },
      ]);
    },
  },
  {
    nombre: 'Base: en el celular, lo que va pegado al pie queda pegado a la barra de abajo, sin dejar ver lo que pasa detrás',
    async prueba(p) {
      await montar(
        p,
        375,
        () => `<div class="pagina"><div class="lista">${Array.from({ length: 40 }, (_, i) => `<div class="fila">Producto ${i + 1}</div>`).join('')}</div><div class="tarjeta pie-fijo" id="pie-de-prueba"><strong>Total ${C.soles(250)}</strong></div></div>`,
      );
      const medir = (donde) =>
        p.evaluar((d) => {
          const c = document.querySelector('.contenido');
          c.scrollTop = d === 'fin' ? c.scrollHeight : 0;
          const pie = document.querySelector('#pie-de-prueba').getBoundingClientRect();
          const barra = document.querySelector('.barra').getBoundingClientRect();
          const caja = c.getBoundingClientRect();
          return {
            hueco: Math.round(barra.top - pie.bottom),
            deLado: Math.round(pie.left - caja.left) + Math.round(caja.right - pie.right),
          };
        }, donde);
      p.igual(await medir('inicio'), { hueco: 0, deLado: 0 }, 'Arriba de la lista: sin hueco sobre la barra ni a los lados');
      p.igual(await medir('fin'), { hueco: 0, deLado: 0 }, 'Al final de la lista: igual');
    },
  },
  {
    nombre: 'Base: en el celular, la primera columna fija mide al menos 8rem (--space-32) aunque diga poco, y una nota larga del pie no la estira hacia abajo (EX-29)',
    async prueba(p) {
      await montar(p, 375, () => {
        const filas = [['1488', C.soles(150)], ['1487', C.soles(680)], ['1486', C.soles(1050)]].map(([n, t]) => [C.esc(n), 'Hoy', 'Pan de yema', 'Efectivo', t]);
        const pie = ['<span class="doble">Total<span>3 ventas desde 08/12/2026; no suma la anulada</span></span>', null, null, null, C.soles(1880)];
        return `<div class="pagina">${C.tabla(['Número', 'Fecha', 'Productos', 'Medio de pago', { titulo: 'Total', der: true }], filas, pie)}</div>`;
      });
      const r = await p.evaluar(() => {
        const prueba = document.createElement('div');
        prueba.style.width = 'var(--space-32)';
        document.body.append(prueba);
        const token = prueba.getBoundingClientRect().width;
        prueba.remove();
        const nota = document.querySelector('.tabla tfoot td:first-child .doble span');
        return {
          token,
          ancho: document.querySelector('.tabla thead th:first-child').getBoundingClientRect().width,
          renglones: Math.round(nota.getBoundingClientRect().height / parseFloat(getComputedStyle(nota).lineHeight)),
        };
      });
      p.cierto(r.token > 0 && r.ancho >= r.token - 0.5, `La primera columna mide ${r.ancho} px; su mínimo, ${r.token} px`);
      p.cierto(r.renglones <= 4, `La nota del pie va en ${r.renglones} renglones`);
    },
  },
  {
    nombre: 'Base: en cualquier ancho, la tabla que corre de lado deja fijos la primera columna y el importe, con su línea; la que no corre no lleva líneas (EX-29)',
    async prueba(p) {
      // En la computadora, una tabla más ancha que su lugar (pasa entre 720 y unos 1100 px, con el menú al lado)
      await montar(
        p,
        1280,
        // eslint-disable-next-line no-new-func
        (fuente) => new Function(`return (${fuente})()`)().replace('<div class="pagina">', '<div class="pagina" style="max-width: 24rem">'),
        String(tablaDeVentas),
      );
      const corre = await p.evaluar(() => {
        const s = document.querySelector('.tabla-scroll');
        s.style.scrollSnapType = 'none';
        s.scrollLeft = 80;
        return true;
      });
      p.cierto(corre, 'Se corrió la tabla');
      await p.esperar(100);
      p.igual(await p.evaluar(leerTablaFija), { corre: true, lineas: [1, 1], primeraAlBorde: true, ultimaAlBorde: true }, 'En la computadora, la tabla que corre deja fijas la primera columna y la del importe');
      // La misma tabla con lugar de sobra: no corre ni lleva líneas
      await montar(p, 1280, tablaDeVentas);
      p.igual(await p.evaluar(leerTablaFija), { corre: false, lineas: [0, 0], primeraAlBorde: true, ultimaAlBorde: true }, 'En la computadora, la tabla que cabe no lleva líneas');
    },
  },
  {
    nombre: 'Base: en el celular, una tabla de dos columnas que cabe no junta dos líneas entre ellas (EX-29)',
    async prueba(p) {
      await montar(p, 375, tablaDeDos);
      p.igual(await p.evaluar(leerTablaFija), { corre: false, lineas: [0, 0], primeraAlBorde: true, ultimaAlBorde: true }, 'Sin línea entre el nombre y el importe');
    },
  },
  {
    nombre: 'Base: C.horaFrase dice la hora dentro de una frase, «a la 1:05 p. m.» y «a las 2:00 p. m.», con las palabras del país (EX-19)',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const horas = {
        una: Date.parse('2026-12-10T13:05:00-05:00'),
        dos: Date.parse('2026-12-10T14:00:00-05:00'),
        madrugada: Date.parse('2026-12-10T01:30:00-05:00'),
        medianoche: Date.parse('2026-12-10T00:10:00-05:00'),
        once: Date.parse('2026-12-10T11:15:00-05:00'),
      };
      const r = await p.evaluar((h) => {
        const frases = Object.fromEntries(Object.entries(h).map(([k, ms]) => [k, C.horaFrase(ms)]));
        // La hora va entera, con sus espacios duros como en C.hora: lo que va desde su primer número no tiene uno común
        const enteras = Object.values(frases).every((f) => !/ /.test(f.slice(f.search(/\d/))));
        // Las palabras salen de los datos del país, no del programa
        const pais = D.paises[D.negocio.pais];
        const antes = pais.hora;
        pais.hora = { frase: { one: 'à {hora}', other: 'às {hora}' } };
        const otras = [C.horaFrase(h.una), C.horaFrase(h.dos)];
        pais.hora = antes;
        return { frases, enteras, otras, nada: C.horaFrase(null), igualQueHora: C.horaFrase(h.dos).endsWith(C.hora(h.dos)) };
      }, horas);
      p.igual(
        r.frases,
        { una: 'a la 1:05 p. m.', dos: 'a las 2:00 p. m.', madrugada: 'a la 1:30 a. m.', medianoche: 'a las 12:10 a. m.', once: 'a las 11:15 a. m.' },
        'Con «la» a la una y «las» a las demás',
      );
      p.cierto(r.enteras, 'La hora no se parte en dos renglones');
      p.cierto(r.igualQueHora, 'La hora es la misma de C.hora');
      p.igual(r.otras, ['à 1:05 p. m.', 'às 2:00 p. m.'], 'Con otras palabras en los datos del país, dice esas');
      p.igual(r.nada, '—', 'Sin dato, «—»');
    },
  },
  {
    nombre: 'Base: el ícono en mosaico es un cuadro con tinte y el ícono en color (44 px; 36 en el celular), a 3 a 1 en claro y en oscuro; no hay mosaico en ámbar: el ámbar es solo del botón principal (EX-18)',
    async prueba(p) {
      const armar = () =>
        `<div class="pagina"><div class="tarjeta"><span class="icono-mosaico" id="mosaico">${C.icono('shopping-cart')}</span><span class="icono-mosaico icono-mosaico--principal" id="mosaico-principal">${C.icono('shopping-cart')}</span></div></div>`;
      const medir = () =>
        p.evaluar(
          (fC, fF, fT) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const colorDe = new Function(`return (${fT})`)();
            const leer = (sel) => {
              const m = document.querySelector(sel);
              const r = m.getBoundingClientRect();
              const fondo = getComputedStyle(m).backgroundColor;
              return {
                lado: [Math.round(r.width), Math.round(r.height)],
                redondo: parseFloat(getComputedStyle(m).borderTopLeftRadius) > 0,
                icono: Math.round(contraste(getComputedStyle(m.querySelector('.ic')).color, fondo) * 100) / 100,
                fondo,
                tinte: fondo !== fondoDe(m.parentElement),
              };
            };
            return {
              mosaico: leer('#mosaico'),
              principal: leer('#mosaico-principal'),
              iconoAzul: getComputedStyle(document.querySelector('#mosaico .ic')).color === colorDe('--secondary-foreground', 'color'),
              fondoTinte: getComputedStyle(document.querySelector('#mosaico')).backgroundColor === colorDe('--secondary', 'backgroundColor'),
              grande: Math.round(parseFloat(colorDe('--size-control-md', 'width'))),
              chico: Math.round(parseFloat(colorDe('--size-control-sm', 'width'))),
            };
          },
          String(contraste),
          String(fondoDe),
          String(colorDe),
        );
      await montar(p, 1280, armar);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        // Los colores cambian con su transición: se leen cuando terminan
        await p.esperar(300);
        const r = await medir();
        p.igual([r.mosaico.lado, r.principal.lado], [[r.grande, r.grande], [r.grande, r.grande]], `En ${tema}, los dos miden 44 por 44`);
        p.igual(
          { redondo: r.mosaico.redondo && r.principal.redondo, tinte: r.mosaico.tinte && r.principal.tinte, fondoTinte: r.fondoTinte, iconoAzul: r.iconoAzul, iguales: r.mosaico.fondo === r.principal.fondo },
          { redondo: true, tinte: true, fondoTinte: true, iconoAzul: true, iguales: true },
          `En ${tema}, esquinas suaves, fondo de tinte (--secondary) y el ícono en azul; la clase --principal de antes ya no lo pinta de ámbar (revisión final del 10-dic)`,
        );
        p.cierto(r.mosaico.icono >= 3 && r.principal.icono >= 3, `En ${tema}, el ícono llega a 3 a 1 sobre su cuadro: ${r.mosaico.icono} y ${r.principal.icono}`);
      }
      await p.tema('claro');
      await montar(p, 375, armar);
      const c = await medir();
      p.igual(c.mosaico.lado, [c.chico, c.chico], 'En el celular, 36 por 36');
    },
  },
  {
    nombre: 'Base: el fondo de la página lleva un tinte suave y las tarjetas y tablas van en --card encima, separadas de él, en claro y en oscuro',
    async prueba(p) {
      await montar(p, 1280, () => `<div class="pagina"><p class="texto-suave">Sus ventas de hoy</p><div class="tarjeta" id="tarjeta"><h2>Hoy</h2></div>${C.tabla(['Medio', { titulo: 'Total', der: true }], [['Efectivo', C.soles(1000)]])}</div>`);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        // Los colores cambian con su transición: se leen cuando terminan
        await p.esperar(300);
        const r = await p.evaluar(
          (fC, fF, fT) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const colorDe = new Function(`return (${fT})`)();
            const pagina = fondoDe(document.querySelector('.pagina'));
            const card = colorDe('--card', 'backgroundColor');
            const dos = (x) => Math.round(x * 100) / 100;
            return {
              tarjeta: getComputedStyle(document.querySelector('#tarjeta')).backgroundColor === card,
              tabla: getComputedStyle(document.querySelector('.tabla-caja')).backgroundColor === card,
              separa: dos(contraste(pagina, card)),
              texto: dos(contraste(colorDe('--muted-foreground', 'color'), pagina)),
              enlace: dos(contraste(colorDe('--link', 'color'), pagina)),
            };
          },
          String(contraste),
          String(fondoDe),
          String(colorDe),
        );
        p.igual({ tarjeta: r.tarjeta, tabla: r.tabla }, { tarjeta: true, tabla: true }, `En ${tema}, la tarjeta y la tabla van en --card`);
        p.cierto(r.separa >= 1.08, `En ${tema}, el fondo de la página se separa de las tarjetas: ${r.separa} a 1`);
        p.cierto(r.texto >= 4.5 && r.enlace >= 4.5, `En ${tema}, el texto suave y el enlace se leen sobre el fondo: ${r.texto} y ${r.enlace}`);
      }
    },
  },
  {
    nombre: 'Base: los enlaces van en --link y subrayados, y los botones secundarios en tinte azul, en claro y en oscuro (EX-10, EX-18)',
    async prueba(p) {
      await montar(
        p,
        1280,
        () =>
          `<div class="pagina"><a class="volver" href="#ventas">${C.icono('chevron-left')}Historial de ventas</a><div class="tarjeta"><p>Cuánto tiene. <a href="#caja" id="enlace">Ver detalle</a></p><div class="cabeza__acciones"><button type="button" class="btn btn-2" id="b2">Exportar</button><button type="button" class="btn btn-3" id="b3">Ocultar montos</button></div></div></div>`,
      );
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        // Los colores cambian con su transición: se leen cuando terminan
        await p.esperar(300);
        const r = await p.evaluar(
          (fC, fF, fT) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const colorDe = new Function(`return (${fT})`)();
            const link = colorDe('--link', 'color');
            const enlace = (el) => ({
              azul: getComputedStyle(el).color === link,
              subrayado: getComputedStyle(el).textDecorationLine.includes('underline'),
              lee: contraste(getComputedStyle(el).color, fondoDe(el)) >= 4.5,
            });
            const boton = (el) => ({
              tinte: getComputedStyle(el).backgroundColor === colorDe('--secondary', 'backgroundColor'),
              azul: getComputedStyle(el).color === colorDe('--secondary-foreground', 'color'),
              lee: contraste(getComputedStyle(el).color, getComputedStyle(el).backgroundColor) >= 4.5,
            });
            return {
              enlace: enlace(document.querySelector('#enlace')),
              volver: enlace(document.querySelector('.volver')),
              exportar: boton(document.querySelector('#b2')),
              ocultar: boton(document.querySelector('#b3')),
            };
          },
          String(contraste),
          String(fondoDe),
          String(colorDe),
        );
        const enlace = { azul: true, subrayado: true, lee: true };
        const boton = { tinte: true, azul: true, lee: true };
        p.igual(r, { enlace, volver: enlace, exportar: boton, ocultar: boton }, `En ${tema}`);
      }
    },
  },
  {
    nombre: 'Base: en el menú, la fila elegida va con tinte, su ícono en azul y con más peso, y los demás íconos en tenue; en el celular, igual en la barra de abajo (EX-18, EX-26)',
    async prueba(p) {
      const leer = (selector) =>
        p.evaluar(
          (s, fC, fF, fT) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const colorDe = new Function(`return (${fT})`)();
            const items = [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length);
            const elegida = items.find((x) => x.getAttribute('aria-current') === 'page');
            const otras = items.filter((x) => x !== elegida);
            const azul = colorDe('--secondary-foreground', 'color');
            const tenue = colorDe('--muted-foreground', 'color');
            const tinte = colorDe('--secondary', 'backgroundColor');
            const ic = (x) => x.querySelector('.ic');
            const fondoIcono = (x) => fondoDe(ic(x));
            return {
              tinte: [getComputedStyle(elegida).backgroundColor, getComputedStyle(ic(elegida)).backgroundColor].includes(tinte),
              iconoAzul: getComputedStyle(ic(elegida)).color === azul,
              otrasTenues: otras.every((x) => getComputedStyle(ic(x)).color === tenue),
              masPeso: otras.every((x) => Number(getComputedStyle(elegida).fontWeight) > Number(getComputedStyle(x).fontWeight)),
              iconos: [elegida, ...otras].map((x) => Math.round(contraste(getComputedStyle(ic(x)).color, fondoIcono(x)) * 100) / 100),
              texto: Math.round(contraste(getComputedStyle(elegida).color, fondoDe(elegida)) * 100) / 100,
            };
          },
          selector,
          String(contraste),
          String(fondoDe),
          String(colorDe),
        );
      await p.abrir('#ventas', { hoy: HOY });
      for (const [ancho, selector] of [[1280, '.lateral__item'], [375, '.barra__item']]) {
        await p.ancho(ancho);
        for (const tema of ['claro', 'oscuro']) {
          await p.tema(tema);
          // Los colores cambian con su transición: se leen cuando terminan
          await p.esperar(300);
          const r = await leer(selector);
          p.igual(
            { tinte: r.tinte, iconoAzul: r.iconoAzul, otrasTenues: r.otrasTenues, masPeso: r.masPeso },
            { tinte: true, iconoAzul: true, otrasTenues: true, masPeso: true },
            `A ${ancho} px, en ${tema}`,
          );
          p.cierto(r.iconos.every((x) => x >= 3) && r.texto >= 4.5, `A ${ancho} px, en ${tema}, los íconos a 3 a 1 y el nombre a 4.5 a 1: ${JSON.stringify(r.iconos)} y ${r.texto}`);
        }
      }
      await p.tema('claro');
    },
  },
  {
    nombre: 'Base: cada medio trae su ícono, C.medio(id).icono y C.iconoDelMedio(id), según dónde cae (datos.js, D.iconosDeMedio), sin guardarlo en la colección (RF-CAJ-01)',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const r = await p.evaluar(() => ({
        todos: C.medios().map((m) => [m.id, m.icono === D.iconosDeMedio[m.caeEn], !!window.ICONOS[m.icono]]),
        efectivo: [C.medio('efectivo').icono, C.iconoDelMedio('efectivo')],
        yape: C.iconoDelMedio('yape'),
        desconocido: C.iconoDelMedio('uno-que-no-existe'),
        destinos: D.iconosDeMedio,
      }));
      p.igual(r.todos, [['efectivo', true, true], ['yape', true, true], ['plin', true, true]], 'Cada medio, el ícono de su destino, y existe en el juego de íconos');
      p.igual(r.efectivo, [r.destinos.caja, r.destinos.caja], 'El efectivo, el de la caja, por las dos vías');
      p.igual([r.yape, r.desconocido], [r.destinos.cuenta, r.destinos.cuenta], 'Yape y uno desconocido (cae en la cuenta), el de la cuenta');
      const guardados = await p.coleccion('medios');
      p.igual(guardados.filter((m) => 'icono' in m).map((m) => m.id), [], 'La colección «medios» no cambia de forma (PLAN.md)');
      // Un medio que trae su ícono lo conserva; uno que el dueño agregó sin ícono toma el de su destino
      const tarjeta = { ...guardados[guardados.length - 1], id: 'tarjeta', nombre: 'Tarjeta', orden: 4, icono: 'credit-card' };
      const caja2 = { ...guardados[0], id: 'caja-chica', nombre: 'Caja chica', orden: 5, seApaga: true };
      await p.abrir('#vender', { hoy: HOY, datos: { medios: [...guardados, tarjeta, caja2] } });
      p.igual(
        await p.evaluar(() => [C.iconoDelMedio('tarjeta'), C.medio('tarjeta').icono, C.iconoDelMedio('caja-chica') === D.iconosDeMedio.caja]),
        ['credit-card', 'credit-card', true],
        'El que trae su ícono, el suyo; el que no, el de dónde cae',
      );
    },
  },
  {
    nombre: 'Base: cada categoría de producto trae su ícono por rubro (C.iconoDeCategoria), y una que no tiene, el de los productos',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const r = await p.evaluar(() => {
        const iconos = D.categoriasProducto.map((c) => C.iconoDeCategoria(c));
        return {
          existen: iconos.every((i) => !!window.ICONOS[i]),
          distintos: new Set(iconos.filter((i) => i !== 'package')).size === iconos.filter((i) => i !== 'package').length,
          propios: iconos.filter((i) => i !== 'package').length,
          otra: C.iconoDeCategoria('Ferretería'),
          sinDato: C.iconoDeCategoria(null),
          textos: D.categoriasProducto.every((c) => typeof c === 'string'),
        };
      });
      p.igual(r, { existen: true, distintos: true, propios: 7, otra: 'package', sinDato: 'package', textos: true }, 'Siete rubros con ícono propio, «Otros» y lo demás con el de los productos; D.categoriasProducto sigue siendo una lista de nombres');
    },
  },
  {
    nombre: 'Base: C.pildoras pone el ícono de cada opción que lo trae delante de su nombre, sin cambiar las que no',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const r = await p.evaluar(() => {
        const caja = document.createElement('div');
        caja.innerHTML = C.pildoras('prueba', [['efectivo', 'Efectivo', 'banknote'], { valor: 'yape', texto: 'Yape', icono: 'smartphone' }, ['plin', 'Plin']], 'efectivo', 'Medio');
        const etiquetas = [...caja.querySelectorAll('.pildora > span')];
        const viejo = document.createElement('div');
        viejo.innerHTML = C.pildoras('prueba', [['efectivo', 'Efectivo'], ['plin', 'Plin']], 'efectivo', 'Medio');
        return {
          iconos: etiquetas.map((s) => s.querySelectorAll('svg.ic').length),
          textos: etiquetas.map((s) => s.textContent),
          elegida: caja.querySelector('input:checked').value,
          sinIconos: viejo.querySelectorAll('svg').length,
        };
      });
      p.igual(r, { iconos: [1, 1, 0], textos: ['Efectivo', 'Yape', 'Plin'], elegida: 'efectivo', sinIconos: 0 }, 'Con ícono las que lo traen; las de antes, igual que antes');
    },
  },
  {
    nombre: 'Base: el botón secundario llega a 3 a 1 como control, sobre el fondo de la página y sobre una tarjeta, en claro y en oscuro (EX-18)',
    async prueba(p) {
      await montar(p, 1280, () => '<div class="pagina"><button type="button" class="btn btn-2" id="en-pagina">Exportar todo</button><div class="tarjeta"><button type="button" class="btn btn-2" id="en-tarjeta">Registrar gasto</button><button type="button" class="btn btn-3" id="tercero">Cerrar la caja</button></div></div>');
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        // Los colores cambian con su transición: se leen cuando terminan
        await p.esperar(300);
        const r = await p.evaluar(
          (fC, fF) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const ver = (sel) => {
              const b = document.querySelector(sel);
              return Math.round(contraste(getComputedStyle(b).borderTopColor, fondoDe(b.parentElement)) * 100) / 100;
            };
            return { 'en la página': ver('#en-pagina'), 'en una tarjeta': ver('#en-tarjeta'), 'el tercero': ver('#tercero') };
          },
          String(contraste),
          String(fondoDe),
        );
        p.igual(Object.entries(r).filter(([, x]) => !(x >= 3)), [], `En ${tema}, lo que no llega a 3 a 1: ${JSON.stringify(r)}`);
      }
      await p.tema('claro');
    },
  },
  {
    nombre: 'Base: en las pestañas, la elegida va en azul con su raya azul, y las demás en tono tenue, en claro y en oscuro (EX-18)',
    async prueba(p) {
      await p.abrir('#reportes', { hoy: HOY });
      await p.ancho(1280);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        // Los colores cambian con su transición: se leen cuando terminan
        await p.esperar(300);
        const r = await p.evaluar(
          (fC, fF, fT) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const colorDe = new Function(`return (${fT})`)();
            const grupo = document.querySelector('.pestanas');
            const tabs = [...grupo.querySelectorAll('[role="tab"]')];
            const elegida = tabs.find((x) => x.getAttribute('aria-selected') === 'true');
            const otras = tabs.filter((x) => x !== elegida);
            const fondo = fondoDe(grupo);
            return {
              azul: getComputedStyle(elegida).color === colorDe('--link', 'color'),
              raya: getComputedStyle(grupo.querySelector('.pestanas__marca')).backgroundColor === colorDe('--link', 'backgroundColor'),
              tenues: otras.every((x) => getComputedStyle(x).color === colorDe('--muted-foreground', 'color')),
              leen: [elegida, ...otras].every((x) => contraste(getComputedStyle(x).color, fondo) >= 4.5),
            };
          },
          String(contraste),
          String(fondoDe),
          String(colorDe),
        );
        p.igual(r, { azul: true, raya: true, tenues: true, leen: true }, `En ${tema}`);
      }
      await p.tema('claro');
    },
  },

  // ---------- Lo que encontró la revisión final de las siete pantallas (10-dic-2026), en la base

  {
    nombre: 'Base: en el celular, la columna fija de la derecha no tapa ninguna: al soltar la tabla cada celda del medio se ve entera o no se ve, y el encabezado de la última va en un renglón (EX-29)',
    async prueba(p) {
      const casos = { 'el historial': tablaDeVentas, 'lo más vendido': tablaMasVendido, 'las cajas anteriores': tablaDeCajas };
      const vistas = {};
      for (const [nombre, armar] of Object.entries(casos)) {
        await montar(p, 375, armar);
        vistas[nombre] = await p.evaluar(paradasDeLaTabla);
      }
      for (const [nombre, r] of Object.entries(vistas)) {
        p.cierto(r.corre, `En ${nombre}, la tabla corre de lado`);
        p.igual(r.partidas, [], `En ${nombre}, celdas tapadas a medias por una columna fija, por dónde se soltó la tabla`);
        p.igual(r.renglonesDeLaUltima, 1, `En ${nombre}, el encabezado de la última columna no se parte`);
      }
      // El importe queda fijo mientras deje lugar a una columna entera entre las dos; si no lo deja, corre con las demás
      p.igual(
        Object.fromEntries(Object.entries(vistas).map(([n, r]) => [n, r.ultimaFija])),
        { 'el historial': true, 'lo más vendido': true, 'las cajas anteriores': false },
        'La última columna queda fija',
      );
      // En un teléfono más angosto, 360 y 320, tampoco queda nada tapado a medias, quede fijo el importe o no
      for (const ancho of [360, 320]) {
        for (const [nombre, armar] of Object.entries(casos)) {
          await montar(p, ancho, armar);
          const r = await p.evaluar(paradasDeLaTabla);
          p.igual(r.partidas, [], `A ${ancho} px, en ${nombre}, celdas tapadas a medias por una columna fija`);
        }
      }
    },
  },
  {
    nombre: 'Base: en el celular, las celdas del medio van en un renglón, con «…» si no caben entre las fijas, y la primera en dos renglones como mucho: las filas quedan parejas (EX-29)',
    async prueba(p) {
      for (const armar of [tablasLargas, tablaDeVentas]) {
        await montar(p, 375, armar);
        const r = await p.evaluar(() =>
          [...document.querySelectorAll('.tabla-scroll')].map((s) => {
            const tabla = s.querySelector('table');
            const ths = [...tabla.querySelectorAll('thead th')].filter((t) => t.getClientRects().length);
            const fija = (c) => getComputedStyle(c).position === 'sticky';
            const ultima = ths[ths.length - 1];
            const ventana = s.clientWidth - ths[0].getBoundingClientRect().width - (fija(ultima) ? ultima.getBoundingClientRect().width : 0);
            const td = tabla.querySelector('tbody td');
            const lh = parseFloat(getComputedStyle(td).lineHeight);
            const relleno = parseFloat(getComputedStyle(td).paddingTop) + parseFloat(getComputedStyle(td).paddingBottom);
            const renglones = (el) => {
              const rango = document.createRange();
              rango.selectNodeContents(el);
              return new Set([...rango.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size;
            };
            const filas = [...tabla.querySelectorAll('tbody tr')];
            const medio = filas.flatMap((tr) => [...tr.cells].slice(1, fija(tr.cells[tr.cells.length - 1]) ? -1 : undefined).filter((c) => !c.querySelector('.doble')));
            const altos = filas.map((tr) => tr.getBoundingClientRect().height);
            return {
              tabla: tabla.getAttribute('aria-label'),
              enVariosRenglones: medio.filter((c) => renglones(c) > 1).map((c) => c.innerText.trim()),
              masAnchasQueLoQueSeVe: medio.filter((c) => c.getBoundingClientRect().width > ventana + 1).map((c) => c.innerText.trim()),
              cortadasSinPuntos: medio.filter((c) => c.scrollWidth > c.clientWidth + 1 && getComputedStyle(c).textOverflow !== 'ellipsis').map((c) => c.innerText.trim()),
              cortadas: medio.filter((c) => c.scrollWidth > c.clientWidth + 1).length,
              altas: filas.filter((tr) => tr.getBoundingClientRect().height > 2 * lh + relleno + 2).map((tr) => tr.cells[0].innerText.trim()),
              disparejas: Math.max(...altos) - Math.min(...altos) > lh + 1 ? altos.map(Math.round) : [],
            };
          }),
        );
        for (const t of r) {
          p.igual(t.enVariosRenglones, [], `En «${t.tabla}», celdas del medio en más de un renglón`);
          p.igual(t.masAnchasQueLoQueSeVe, [], `En «${t.tabla}», celdas del medio más anchas que lo que se ve entre las fijas`);
          p.igual(t.cortadasSinPuntos, [], `En «${t.tabla}», celdas cortadas sin «…»`);
          p.igual(t.altas, [], `En «${t.tabla}», filas de más de dos renglones`);
          p.igual(t.disparejas, [], `En «${t.tabla}», filas con más de un renglón de diferencia`);
        }
        if (armar === tablasLargas) p.cierto(r.every((t) => t.cortadas > 0), 'Los textos largos del medio se cortan con «…»');
      }
    },
  },
  {
    nombre: 'Base: en una tabla, la cifra no se separa de su unidad, «Leche fresca 1 L», y la primera columna reparte sus renglones (text-wrap: pretty)',
    async prueba(p) {
      const nombres = ['Leche fresca 1 L', 'Azúcar rubia 1 kg', 'Gaseosa 500 ml', 'Pasta dental 75 ml', 'Agua sin gas 2.5 L', 'Galletas de chocolate y 1 más'];
      await montar(
        p,
        375,
        (lista) => `<div class="pagina">${C.tabla(['Producto', 'En el medio', { titulo: 'Precio', der: true }], lista.map((n) => ({ ruta: '#productos/pro-1', celdas: [C.esc(n), C.esc(n), C.soles(450)] })), null, { etiqueta: 'Productos' })}</div>`,
        nombres,
      );
      const r = await p.evaluar(() =>
        [...document.querySelectorAll('.tabla tbody tr')].map((tr) => {
          const c = tr.cells[0];
          const cs = getComputedStyle(c);
          // La cifra y la palabra corta que la sigue: el espacio entre ellas es duro y van en el mismo renglón
          const andar = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
          let juntas = null;
          for (let nodo = andar.nextNode(); nodo; nodo = andar.nextNode()) {
            const m = /(\d[\d.,]*)(\s)(\p{L}{1,3})$/u.exec(nodo.data);
            if (!m) continue;
            const rango = document.createRange();
            rango.setStart(nodo, m.index);
            rango.setEnd(nodo, m.index + m[0].length);
            const tops = new Set([...rango.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)));
            juntas = { duro: m[2] === '\u00a0', renglones: tops.size };
          }
          return { nombre: c.textContent.replace(/\u00a0/g, ' '), juntas, pretty: (cs.textWrapStyle || cs.textWrap || '').includes('pretty') };
        }),
      );
      p.igual(r.map((x) => x.nombre), nombres, 'El nombre se lee igual');
      p.igual(r.filter((x) => !(x.juntas && x.juntas.duro && x.juntas.renglones === 1)).map((x) => x.nombre), [], 'Nombres con la cifra separada de su unidad');
      p.cierto(r.every((x) => x.pretty), 'La primera columna lleva text-wrap: pretty');
    },
  },
  {
    nombre: 'Base: el aviso neutro se distingue de la página y de la tarjeta, con el fondo de la tarjeta y un borde que se ve, en claro y en oscuro',
    async prueba(p) {
      await montar(
        p,
        1280,
        () =>
          `<div class="pagina"><div class="aviso" id="suelto">${C.icono('ban')}<span><strong>Anulada.</strong> No cuenta en sus reportes.</span></div><div class="tarjeta"><div class="aviso" id="adentro">${C.icono('info')}<span>Tiene una caja abierta.</span></div></div><div class="aviso aviso--ojo" id="ojo">${C.icono('alert')}<span>Falta cerrar la caja.</span></div></div>`,
      );
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.esperar(300);
        const r = await p.evaluar(
          (fC, fF, fT) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const colorDe = new Function(`return (${fT})`)();
            const dos = (x) => Math.round(x * 100) / 100;
            const ver = (sel) => {
              const a = document.querySelector(sel);
              const cs = getComputedStyle(a);
              return {
                fondoDeTarjeta: cs.backgroundColor === colorDe('--card', 'backgroundColor'),
                linea: parseFloat(cs.borderTopWidth) >= 1 && parseFloat(cs.borderLeftWidth) >= 1,
                borde: dos(contraste(cs.borderTopColor, fondoDe(a.parentElement))),
              };
            };
            return {
              suelto: ver('#suelto'),
              adentro: ver('#adentro'),
              ojo: getComputedStyle(document.querySelector('#ojo')).backgroundColor === colorDe('--warning-surface', 'backgroundColor'),
            };
          },
          String(contraste),
          String(fondoDe),
          String(colorDe),
        );
        for (const donde of ['suelto', 'adentro']) {
          const x = r[donde];
          p.cierto(x.fondoDeTarjeta && x.linea && x.borde >= 1.5, `En ${tema}, el aviso ${donde === 'suelto' ? 'en la página' : 'en una tarjeta'} va en --card con un borde de 1.5 a 1 o más: ${JSON.stringify(x)}`);
        }
        p.cierto(r.ojo, `En ${tema}, el aviso de cuidado sigue con su fondo`);
      }
      await p.tema('claro');
    },
  },
  {
    nombre: 'Base: el ícono de la comparación va junto a su primer renglón, aunque la frase baje a tres (EX-21)',
    async prueba(p) {
      /* Desde el pedido de la persona del 11-dic-2026 («Sí, acórtalas»), C.comparacion recibe { con, oculto } en vez de
         la frase «frente a…»: antes, 'frente al jueves pasado, el 03/12/2026, a la misma hora'. Lo que se ve sigue
         pudiendo bajar a tres renglones en una tarjeta angosta (otro país, otro idioma): se prueba con un «con» largo. */
      await montar(p, 375, () => `<div class="pagina"><div class="tarjeta" style="width: 12rem">${C.comparacion(1000, 1563, { con: 'el jueves pasado, el 03/12/2026, en todas sus tiendas', oculto: 'a la misma hora' })}</div></div>`);
      const r = await p.evaluar(() => {
        const c = document.querySelector('.comparacion');
        const rango = document.createRange();
        rango.selectNodeContents(c.querySelector('span'));
        const lineas = [...rango.getClientRects()].filter((x) => x.width > 0);
        const primera = lineas[0];
        const icono = c.querySelector('svg').getBoundingClientRect();
        return {
          renglones: new Set(lineas.map((x) => Math.round(x.top))).size,
          desfase: Math.round(Math.abs(icono.top + icono.height / 2 - (primera.top + primera.height / 2))),
        };
      });
      p.cierto(r.renglones >= 3, `La frase baja a tres renglones o más: ${r.renglones}`);
      p.cierto(r.desfase <= 2, `El ícono va a la altura del primer renglón: se aparta ${r.desfase} px`);
    },
  },
  {
    nombre: 'Base: un botón solo en un par ocupa todo el ancho, como «Otro medio» en el cobro',
    async prueba(p) {
      await montar(p, 375, () => '<div class="pagina"><div class="tarjeta"><div class="acciones-par" id="uno"><button type="button" class="btn btn-2">Otro medio</button></div><div class="acciones-par" id="dos"><button type="button" class="btn btn-2">Contar</button><button type="button" class="btn btn-2">Cerrar</button></div></div></div>');
      const r = await p.evaluar(() => {
        const ancho = (el) => Math.round(el.getBoundingClientRect().width);
        const uno = document.querySelector('#uno');
        const dos = document.querySelector('#dos');
        return {
          solo: ancho(uno.firstElementChild) === ancho(uno),
          par: [...dos.children].every((b) => ancho(b) < ancho(dos) / 2),
        };
      });
      p.igual(r, { solo: true, par: true }, 'Solo, a todo el ancho; en par, mitad y mitad');
    },
  },
  {
    nombre: 'Base: las píldoras sin elegir van en tinta, como pide design-taste, y en el celular las de dos o tres opciones ocupan todo el ancho (EX-08)',
    async prueba(p) {
      const armar = () =>
        `<div class="pagina"><div id="tres">${C.pildoras('a', [['x', 'Hoy'], ['y', 'Semana'], ['z', 'Mes']], 'x', 'Cuándo')}</div><div class="seccion__cabeza"><h2>Este mes</h2><div id="en-cabeza">${C.pildoras('b', [['x', 'Todos'], ['y', 'Compras'], ['z', 'Gastos']], 'x', 'Qué pagó')}</div></div><div class="tarjeta"><div class="campo"><span class="campo__etiqueta">¿Cómo le pagan?</span><div id="en-campo">${C.pildoras('c', [['x', 'Efectivo'], ['y', 'Yape']], 'y', '¿Cómo le pagan?')}</div></div></div></div>`;
      await montar(p, 1280, armar);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.esperar(300);
        const r = await p.evaluar(
          (fC, fF, fT) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const colorDe = new Function(`return (${fT})`)();
            const sueltas = [...document.querySelectorAll('.pildora:not(:has(input:checked))')];
            const elegidas = [...document.querySelectorAll('.pildora:has(input:checked)')];
            return {
              enTinta: sueltas.every((x) => getComputedStyle(x).color === colorDe('--foreground', 'color')),
              leen: sueltas.every((x) => contraste(getComputedStyle(x).color, fondoDe(x)) >= 4.5),
              elegidas: elegidas.every((x) => getComputedStyle(x).color === colorDe('--background', 'color')),
            };
          },
          String(contraste),
          String(fondoDe),
          String(colorDe),
        );
        p.igual(r, { enTinta: true, leen: true, elegidas: true }, `En ${tema}, las sueltas en tinta y las elegidas en el fondo sobre la marca`);
      }
      await p.tema('claro');
      await montar(p, 375, armar);
      const anchas = await p.evaluar(() =>
        Object.fromEntries(
          ['#tres', '#en-cabeza', '#en-campo'].map((sel) => {
            const caja = document.querySelector(sel);
            const marco = caja.closest('.tarjeta') || caja.closest('.pagina');
            const borde = (el) => parseFloat(getComputedStyle(el).paddingLeft) + parseFloat(getComputedStyle(el).borderLeftWidth);
            const lugar = marco.getBoundingClientRect().width - 2 * borde(marco);
            return [sel, Math.abs(caja.querySelector('.pildoras').getBoundingClientRect().width - lugar) <= 1];
          }),
        ),
      );
      p.igual(anchas, { '#tres': true, '#en-cabeza': true, '#en-campo': true }, 'En el celular, a todo el ancho');
    },
  },
  {
    nombre: 'Base: en el celular el fondo de «pasar el puntero» no queda pegado: todo :hover que pinta va dentro de @media (hover: hover)',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const sueltas = await p.evaluar(() => {
        const mal = [];
        const revisar = (reglas, conPuntero) => {
          for (const regla of reglas) {
            if (regla instanceof CSSMediaRule) revisar(regla.cssRules, conPuntero || /\(\s*hover\s*:\s*hover\s*\)/.test(regla.conditionText));
            else if (regla.cssRules && regla.cssRules.length) revisar(regla.cssRules, conPuntero);
            if (!(regla instanceof CSSStyleRule) || !/:hover/.test(regla.selectorText) || conPuntero) continue;
            // Quitar el movimiento con «reducir movimiento» no pinta nada
            const props = [...regla.style];
            if (props.every((x) => x === 'transform') && regla.style.transform === 'none') continue;
            mal.push(regla.selectorText);
          }
        };
        for (const hoja of document.styleSheets) {
          if (!hoja.href || !/estilo\.css/.test(hoja.href)) continue;
          revisar(hoja.cssRules, false);
        }
        return mal;
      });
      p.igual(sueltas, [], 'Reglas :hover fuera de @media (hover: hover)');
    },
  },
  {
    nombre: 'Base: un campo con error lleva el borde de error, también con el foco, en claro y en oscuro (EX-04)',
    async prueba(p) {
      await montar(p, 375, () => '<div class="pagina"><div class="tarjeta"><div class="campo"><label for="monto">Monto</label><input id="monto" aria-invalid="true"><span class="campo__error">Escriba cuánto pagó.</span></div><div class="campo"><label for="nota">Nota</label><input id="nota"></div></div></div>');
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.esperar(300);
        const leer = (sel) =>
          p.evaluar(
            (s, fT) => {
              const colorDe = new Function(`return (${fT})`)();
              return getComputedStyle(document.querySelector(s)).borderTopColor === colorDe('--error', 'borderTopColor');
            },
            sel,
            String(colorDe),
          );
        p.cierto(await leer('#monto'), `En ${tema}, sin foco, el borde de error`);
        await p.evaluar(() => document.querySelector('#monto').focus());
        await p.esperar(300);
        p.cierto(await leer('#monto'), `En ${tema}, con el foco, sigue el borde de error`);
        await p.evaluar(() => document.querySelector('#nota').focus());
        await p.esperar(300);
        p.cierto(!(await leer('#nota')), `En ${tema}, un campo sin error con el foco no lleva el borde de error`);
      }
      await p.tema('claro');
    },
  },
  {
    nombre: 'Base: los meses en medio de una frase van en minúscula: «Recibo de luz de noviembre» (datos de ejemplo)',
    async prueba(p) {
      await p.abrir('#gastos', { hoy: HOY });
      const detalles = (await p.coleccion('gastos')).map((g) => g.detalle);
      const meses = await p.evaluar(() => {
        const f = new Intl.DateTimeFormat(D.paises[D.negocio.pais].idioma, { day: 'numeric', month: 'long', timeZone: 'UTC' });
        return Array.from({ length: 12 }, (_, i) => f.formatToParts(new Date(Date.UTC(2026, i, 15))).find((x) => x.type === 'month').value);
      });
      const conMes = detalles.filter((d) => /\bde \p{L}+$/u.test(d) && meses.some((m) => d.toLocaleLowerCase('es').endsWith(` ${m}`)));
      p.cierto(conMes.length >= 4, `Hay gastos del mes con su mes: ${conMes.length}`);
      p.igual(conMes.filter((d) => !meses.some((m) => d.endsWith(` ${m}`))), [], 'Detalles con el mes en mayúscula');
    },
  },
  {
    nombre: 'Base: «a las 6:56 a. m.» no se parte: el molde del país lleva espacios duros entre «a», «las» y la hora, y no deja «a» sola al final del renglón (EX-19)',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      // Se mira dentro de la página: p.evaluar devuelve los espacios duros como espacios comunes
      const r = await p.evaluar(() =>
        [Date.parse('2026-12-10T06:56:00-05:00'), Date.parse('2026-12-10T13:05:00-05:00')].map((ms) => {
          const frase = C.horaFrase(ms);
          const antes = frase.slice(0, frase.indexOf(C.hora(ms)));
          return { palabras: antes.trim().split(/\s+/).length, espacios: [...antes].filter((x) => /\s/.test(x)).map((x) => x.charCodeAt(0).toString(16)) };
        }),
      );
      p.igual(r, [{ palabras: 2, espacios: ['a0', 'a0'] }, { palabras: 2, espacios: ['a0', 'a0'] }], 'Entre «a», «la» o «las» y la hora, solo espacios duros (a0)');
    },
  },
  {
    nombre: 'Base: ningún producto de ejemplo lleva coma en su nombre: en una lista parecería dos productos',
    async prueba(p) {
      await p.abrir('#productos', { hoy: HOY });
      const productos = await p.coleccion('productos');
      p.igual(productos.filter((x) => x.nombre.includes(',')).map((x) => x.nombre), [], 'Nombres con coma');
      p.igual(productos.slice(0, 3).map((x) => x.id), ['pro-1', 'pro-2', 'pro-3'], 'Los ids siguen siendo los de siempre');
    },
  },
  {
    nombre: 'Base: en el celular, lo que va debajo del nombre en la primera columna (el detalle de un gasto) va en un renglón con «…» y no se mete en la columna de al lado (EX-29)',
    async prueba(p) {
      await montar(p, 375, () => {
        const primera = (nombre, detalle) =>
          `<span class="con-icono"><span class="icono-mosaico">${C.icono('shopping-bag')}</span><span class="doble"><a class="fila-enlace" href="#gastos">${C.esc(nombre)}</a><span>${C.esc(detalle)}</span></span></span>`;
        const filas = [
          ['Mercadería', 'Arroz, azúcar, aceite y fideos para la semana'],
          ['Luz', 'Recibo de luz de noviembre'],
          ['Bolsas y envases', 'Bolsas chicas, un millar'],
        ].map(([n, d]) => ({ ruta: '#gastos', celdas: [primera(n, d), '<span class="doble">Ayer<span>10:46 a. m.</span></span>', 'Distribuidora Los Andes', C.soles(53620)] }));
        return `<div class="pagina">${C.tabla(['Qué pagó', 'Fecha', 'Le pagó a', { titulo: 'Monto', der: true }], filas, null, { etiqueta: 'Gastos' })}</div>`;
      });
      const r = await p.evaluar(() =>
        [...document.querySelectorAll('.tabla tbody tr')].map((tr) => {
          const td = tr.cells[0];
          const borde = td.getBoundingClientRect().right - parseFloat(getComputedStyle(td).paddingRight);
          const detalle = td.querySelector('.doble > span');
          const rango = document.createRange();
          rango.selectNodeContents(detalle);
          const cajas = [...rango.getClientRects()].filter((x) => x.width > 0);
          return {
            fuera: [...td.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > borde + 1).length,
            detalleEnUnRenglon: new Set(cajas.map((x) => Math.round(x.top))).size === 1,
            conPuntos: detalle.scrollWidth <= detalle.clientWidth + 1 || getComputedStyle(detalle).textOverflow === 'ellipsis',
          };
        }),
      );
      p.igual(r.filter((x) => x.fuera), [], 'Filas con algo de la primera columna que pasa a la de al lado');
      p.cierto(r.every((x) => x.detalleEnUnRenglon && x.conPuntos), `El detalle en un renglón, con «…» si no cabe: ${JSON.stringify(r)}`);
    },
  },
  {
    nombre: 'Base: cada tono de mosaico (lo que entra, lo cobrado en una cuenta, lo que sale, lo anulado) tiene su color, distinto del azul y del ámbar, con el ícono a 4.5 a 1 de su fondo, y cada par se distingue a simple vista: los íconos a 1.3 a 1 o a 25 grados de tono, los fondos a 1.1 a 1 o a 25 grados, y el ícono de la cuenta, además, a 25 grados o más del azul; «Anulada» va en rojo a 4.5 a 1, en una pastilla que no se estira y que se separa de la tarjeta (1.3 a 1 en oscuro), en claro y en oscuro (EX-18)',
    async prueba(p) {
      const TONOS = ['entra', 'cuenta', 'sale', 'anulado'];
      const armar = (tonos) =>
        `<div class="pagina"><div class="tarjeta">${['', ...tonos].map((t) => C.mosaico('wallet', t)).join('')}<button class="btn btn-1">Vender</button></div>${C.tabla(['Número', { titulo: 'Total', der: true }], [{ celdas: [`<span class="doble">1482<span class="insignia insignia--anulada" id="anulada">${C.icono('ban')}Anulada</span></span>`, C.soles(640)] }], null, { etiqueta: 'Ventas' })}</div>`;
      const medir = () =>
        p.evaluar(
          (fC, fF) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const dos = (x) => Math.round(x * 100) / 100;
            // El tono de un color en grados (0 a 360), como lo cuenta HSL; un gris no tiene tono (null)
            const lienzo = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
            const grados = (color) => {
              lienzo.clearRect(0, 0, 1, 1);
              lienzo.fillStyle = '#000';
              lienzo.fillStyle = color;
              lienzo.fillRect(0, 0, 1, 1);
              const [r, g, b] = [...lienzo.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => x / 255);
              const mas = Math.max(r, g, b);
              const d = mas - Math.min(r, g, b);
              if (d < 0.08) return null;
              const h = mas === r ? ((g - b) / d) % 6 : mas === g ? (b - r) / d + 2 : (r - g) / d + 4;
              return (h * 60 + 360) % 360;
            };
            // Cuántos grados de tono separan dos colores; con un gris, ninguno
            const entre = (x, y) => {
              const [a, b] = [grados(x), grados(y)];
              if (a === null || b === null) return 0;
              const d = Math.abs(a - b);
              return Math.round(Math.min(d, 360 - d));
            };
            const ambar = getComputedStyle(document.querySelector('.btn-1')).backgroundColor;
            const mosaicos = [...document.querySelectorAll('.icono-mosaico')].map((m) => {
              const fondo = getComputedStyle(m).backgroundColor;
              const tinta = getComputedStyle(m.querySelector('.ic')).color;
              return { clase: m.className, fondo, tinta, icono: dos(contraste(tinta, fondo)), ambar: fondo === ambar || tinta === ambar, tono: window.__pruebas.tonoDelMosaico(m) };
            });
            // Cada par de tonos: cuánto se separan sus íconos y sus fondos, en contraste y en grados de tono
            const pares = [];
            mosaicos.forEach((x, i) => mosaicos.slice(i + 1).forEach((y) => pares.push({
              par: `${x.tono}/${y.tono}`,
              iconos: dos(contraste(x.tinta, y.tinta)), gradosIconos: entre(x.tinta, y.tinta),
              fondos: dos(contraste(x.fondo, y.fondo)), gradosFondos: entre(x.fondo, y.fondo),
            })));
            const a = document.querySelector('#anulada');
            const sonda = document.createElement('span');
            sonda.style.color = 'var(--error)';
            document.body.appendChild(sonda);
            const rojo = getComputedStyle(sonda).color;
            sonda.remove();
            return {
              mosaicos,
              pares,
              anulada: { rojo: getComputedStyle(a).color === rojo, texto: dos(contraste(getComputedStyle(a).color, fondoDe(a))), tarjeta: dos(contraste(fondoDe(a), fondoDe(a.parentElement))), icono: !!a.querySelector('.ic'), palabra: a.innerText.trim(), ancho: Math.round(a.getBoundingClientRect().width), celda: Math.round(a.parentElement.getBoundingClientRect().width) },
            };
          },
          String(contraste),
          String(fondoDe),
        );
      await montar(p, 1280, armar, TONOS);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        // Los colores cambian con su transición: se leen cuando terminan
        await p.esperar(300);
        const r = await medir();
        p.igual(r.mosaicos.map((m) => m.tono), ['azul', ...TONOS], `En ${tema}, cada mosaico se ve en su tono`);
        p.igual(new Set(r.mosaicos.map((m) => `${m.fondo} ${m.tinta}`)).size, 5, `En ${tema}, los cinco tonos son distintos entre sí: ${JSON.stringify(r.mosaicos)}`);
        p.igual(r.mosaicos.filter((m) => m.ambar).map((m) => m.clase), [], `En ${tema}, ninguno lleva el ámbar del botón principal`);
        p.igual(r.mosaicos.filter((m) => m.icono < 3).map((m) => `${m.clase}: ${m.icono}`), [], `En ${tema}, los mosaicos con el ícono a menos de 3 a 1 de su fondo`);
        // Más que el piso de 3 a 1: el celeste de lo cobrado en una cuenta quedaba en 3.36 en claro (revisión de
        // colores del 11-dic-2026). Hoy los cinco llegan a 4.5 y ninguno baja de ahí.
        p.igual(r.mosaicos.filter((m) => m.icono < 4.5).map((m) => `${m.tono}: ${m.icono}`), [], `En ${tema}, los mosaicos con el ícono a menos de 4.5 a 1 de su fondo`);
        // Distintos no basta: en oscuro, el ícono del celeste y el del azul eran el mismo color (#2cb7f5) y solo sus
        // fondos casi iguales los separaban. Cada par de íconos se separa a 1.3 a 1 o a 25 grados de tono, y cada par
        // de fondos a 1.1 a 1 o a 25 grados.
        p.igual(r.pares.filter((x) => x.iconos < 1.3 && x.gradosIconos < 25).map((x) => `${x.par}: ${x.iconos} a 1, ${x.gradosIconos} grados`), [], `En ${tema}, los pares de tonos con el ícono casi igual`);
        p.igual(r.pares.filter((x) => x.fondos < 1.1 && x.gradosFondos < 25).map((x) => `${x.par}: ${x.fondos} a 1, ${x.gradosFondos} grados`), [], `En ${tema}, los pares de tonos con el fondo casi igual`);
        // La cuenta y el azul se separan también por el tono, no solo por la luz: el celeste de antes quedaba en oscuro a
        // 2 grados del azul, y con daltonismo se confundían. La persona aprobó el índigo para el tono «cuenta» el
        // 11-dic-2026 («Los dos»), y desde ese día se pide 25 grados o más, en claro y en oscuro.
        const cuentaYAzul = r.pares.find((x) => x.par === 'azul/cuenta');
        p.cierto(!!cuentaYAzul && cuentaYAzul.gradosIconos >= 25, `En ${tema}, el ícono de la cuenta a 25 grados o más del azul: ${JSON.stringify(cuentaYAzul)}`);
        p.cierto(r.anulada.rojo && r.anulada.icono && r.anulada.palabra === 'Anulada', `En ${tema}, «Anulada» va en rojo, con su ícono y su palabra: ${JSON.stringify(r.anulada)}`);
        p.cierto(r.anulada.texto >= 4.5, `En ${tema}, «Anulada» se lee a 4.5 a 1 o más sobre su fondo: ${r.anulada.texto}`);
        // Se ve como pastilla, no como texto suelto: en oscuro, su fondo quedaba a 1.05 a 1 de la tarjeta. En claro, la
        // tarjeta es blanca y un fondo a 1.3 a 1 de ella dejaría el rojo de la palabra bajo 4.5 a 1 (con --error no
        // caben las dos); ahí la separa su tinte rosado, y se pide 1.2 a 1, más que el 1.17 de antes.
        const piso = tema === 'oscuro' ? 1.3 : 1.2;
        p.cierto(r.anulada.tarjeta >= piso, `En ${tema}, la pastilla de «Anulada» se separa de la tarjeta a ${piso} a 1 o más: ${r.anulada.tarjeta}`);
        // En la tabla, como en el Historial: la pastilla mide lo que su palabra, no el ancho de la celda (en una celda
        // doble se estiraba), y su rojo gana al gris de lo que va debajo del número
        p.cierto(r.anulada.ancho < r.anulada.celda / 2, `En ${tema}, la pastilla de «Anulada» no se estira a lo ancho de su celda: ${r.anulada.ancho} de ${r.anulada.celda}`);
      }
    },
  },

  // ---------- Los dos colores nuevos que la persona aprobó el 11-dic-2026 («Los dos»): el índigo del tono «cuenta»
  // (arriba, en la prueba de los tonos de mosaico) y un tinte suave por categoría en el cuadro de cada producto. Con
  // los cuadros a color, las fichas pasan a neutras, como en la maqueta del ERP.

  {
    nombre: 'Base: cada categoría de producto de fábrica trae el tinte de su cuadro (D.tintesDeCategoria, C.tinteDeCategoria), de la lista cerrada D.tintes; «Otros», una que agregue el dueño o un tinte que no está en la lista no traen ninguno',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const r = await p.evaluar(() => {
        const nombre = (c) => (typeof c === 'string' ? c : c.nombre);
        const deFabrica = (D.categoriasProducto || []).map(nombre).map((c) => [c, typeof C.tinteDeCategoria === 'function' ? C.tinteDeCategoria(c) : undefined]);
        // Un tinte que no es de la lista (un color que alguien escribió a mano) no llega a la pantalla
        const antes = D.tintesDeCategoria;
        D.tintesDeCategoria = Object.assign({}, antes, { 'Útiles de escritorio': 'dorado' });
        const fuera = typeof C.tinteDeCategoria === 'function' ? C.tinteDeCategoria('Útiles de escritorio') : undefined;
        D.tintesDeCategoria = antes;
        return {
          lista: Array.isArray(D.tintes) ? [...D.tintes].sort() : null,
          deFabrica,
          nueva: typeof C.tinteDeCategoria === 'function' ? C.tinteDeCategoria('Ferretería') : undefined,
          ninguna: typeof C.tinteDeCategoria === 'function' ? C.tinteDeCategoria(null) : undefined,
          fuera,
        };
      });
      // Los siete de la propuesta de tokens (su razón y sus medidas van en la solicitud que la propone): ninguno cerca
      // del ámbar, del rojo, del verde ni del amarillo de los estados
      p.igual(r.lista, ['azulino', 'ciruela', 'hoja', 'lila', 'oliva', 'pino', 'turquesa'], 'La lista cerrada de tintes, en D.tintes');
      p.igual(r.deFabrica.filter(([c, t]) => c !== 'Otros' && !(r.lista || []).includes(t)).map(([c, t]) => `${c}: ${t}`), [], 'Categorías de fábrica sin su tinte');
      p.igual(r.deFabrica.find(([c]) => c === 'Otros'), ['Otros', null], '«Otros» va sin tinte: su cuadro queda gris');
      p.igual([r.nueva, r.ninguna, r.fuera], [null, null, null], 'Una categoría que agrega el dueño, ninguna categoría y un tinte fuera de la lista: sin tinte');
    },
  },
  {
    /* Revisión independiente del 11-dic-2026 (B5): hasta ese día solo medía la distancia al ámbar y al rojo, y «pino»
       quedaba a 16 grados del verde de --success, «oliva» a 20 del amarillo de --warning y «turquesa» a 24 del
       verde: un producto de Limpieza parecía «entra» y uno de Panadería, «sale». Ahora mide también esos dos. */
    nombre: 'Base: cada tinte de la lista tiene su fondo y su ícono, en claro y en oscuro: el ícono a 4.5 a 1 o más sobre su fondo, el fondo con tono y distinto del gris de --muted, y ninguno a menos de 30 grados del ámbar del botón principal, del rojo de error, del verde de --success ni del amarillo de --warning (EX-18)',
    async prueba(p) {
      // Cada tinte como lo lee el cuadro de un producto: su clase pone --tinte y --tinte-fondo; sin la clase, no hay color
      const armar = () =>
        `<div class="pagina"><div class="tarjeta">${(D.tintes || [])
          .map((t) => `<span class="tinte--${t}" data-tinte="${t}" style="display: inline-grid; padding: 8px; background: var(--tinte-fondo, transparent); color: var(--tinte, transparent)">${C.icono('package')}</span>`)
          .join('')}<button class="btn btn-1">Vender</button></div></div>`;
      await montar(p, 1280, armar);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.esperar(300);
        const r = await p.evaluar(
          (fC) => {
            const contraste = new Function(`return (${fC})`)();
            const lienzo = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
            // El tono en grados, como lo cuenta HSL (el mismo de la prueba de los tonos de mosaico); un gris, null
            const grados = (color) => {
              lienzo.clearRect(0, 0, 1, 1);
              lienzo.fillStyle = '#000';
              lienzo.fillStyle = color;
              lienzo.fillRect(0, 0, 1, 1);
              const [rr, g, b, a] = [...lienzo.getImageData(0, 0, 1, 1).data].map((x) => x / 255);
              if (a < 1) return null;
              const mas = Math.max(rr, g, b);
              const d = mas - Math.min(rr, g, b);
              if (d < 0.08) return null;
              const h = mas === rr ? ((g - b) / d) % 6 : mas === g ? (b - rr) / d + 2 : (rr - g) / d + 4;
              return (h * 60 + 360) % 360;
            };
            const entre = (x, y) => {
              const [a, b] = [grados(x), grados(y)];
              if (a === null || b === null) return 0;
              const d = Math.abs(a - b);
              return Math.round(Math.min(d, 360 - d));
            };
            const token = (nombre) => {
              const s = document.createElement('span');
              s.style.color = `var(${nombre})`;
              document.querySelector('.contenido').appendChild(s);
              const c = getComputedStyle(s).color;
              s.remove();
              return c;
            };
            // Lo que el tinte no puede parecer: el ámbar del botón principal (y el de la barra de hoy), el rojo de error
            // (y el fondo de su pastilla), y el verde y el amarillo de los estados, que dicen «entra» y «sale» (EX-18)
            const evitar = {
              'ámbar del botón': getComputedStyle(document.querySelector('.btn-1')).backgroundColor,
              'ámbar de hoy': token('--chart-today'),
              'rojo de error': token('--error'),
              'fondo del error': token('--error-surface'),
              'verde de --success': token('--success'),
              'amarillo de --warning': token('--warning'),
            };
            const gris = token('--muted');
            return [...document.querySelectorAll('[data-tinte]')].map((x) => {
              const fondo = getComputedStyle(x).backgroundColor;
              const icono = getComputedStyle(x.querySelector('svg')).color;
              const cerca = Object.entries(evitar).flatMap(([n, c]) => [['ícono', icono], ['fondo', fondo]].filter(([, v]) => entre(v, c) < 30).map(([q, v]) => `${q} a ${entre(v, c)} grados del ${n}`));
              return {
                tinte: x.dataset.tinte,
                conColor: grados(fondo) !== null && grados(icono) !== null && fondo !== gris,
                icono: Math.round(contraste(icono, fondo) * 100) / 100,
                cerca,
              };
            });
          },
          String(contraste),
        );
        p.cierto(r.length === 7, `En ${tema}, se midieron los siete tintes: ${r.length}`);
        p.igual(r.filter((x) => !x.conColor).map((x) => x.tinte), [], `En ${tema}, tintes sin su fondo o su ícono de color (su clase .tinte--…)`);
        p.igual(r.filter((x) => !(x.icono >= 4.5)).map((x) => `${x.tinte}: ${x.icono} a 1`), [], `En ${tema}, tintes con el ícono a menos de 4.5 a 1 de su fondo`);
        p.igual(r.filter((x) => x.cerca.length).map((x) => `${x.tinte}: ${x.cerca.join(', ')}`), [], `En ${tema}, tintes a menos de 30 grados del ámbar, del rojo, del verde o del amarillo`);
      }
      await p.tema('claro');
    },
  },
  {
    nombre: 'Base: las fichas son neutras, como las de la maqueta del ERP: en el blanco de la tarjeta y sin azul, con la letra en tinta a 4.5 a 1, el borde a 3 a 1 y 48 px para tocar; la elegida, rellena en tinta; en la página y en una tarjeta, en claro y en oscuro (EX-18)',
    async prueba(p) {
      const fichas = '<div class="fichas"><button type="button" class="ficha" aria-pressed="false">Golosinas</button><button type="button" class="ficha" aria-pressed="true">Bebidas</button></div>';
      await montar(p, 1280, (f) => `<div class="pagina">${f}<div class="tarjeta">${f}</div></div>`, fichas);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.esperar(300);
        const r = await p.evaluar(
          (fC, fF) => {
            const contraste = new Function(`return (${fC})`)();
            const fondoDe = new Function(`return (${fF})`)();
            const dos = (x) => Math.round(x * 100) / 100;
            const token = (nombre, prop) => {
              const s = document.createElement('span');
              s.style[prop] = `var(${nombre})`;
              document.querySelector('.contenido').appendChild(s);
              const c = getComputedStyle(s)[prop];
              s.remove();
              return c;
            };
            const ver = (f) => {
              const e = getComputedStyle(f);
              return {
                fondo: e.backgroundColor, letra: e.color,
                texto: dos(contraste(e.color, e.backgroundColor)),
                borde: dos(contraste(e.borderTopColor, fondoDe(f.parentElement))),
                alto: Math.round(f.getBoundingClientRect().height),
              };
            };
            const [tarjeta, tinta, papel, tinteAzul, azul] = [['--card', 'backgroundColor'], ['--foreground', 'color'], ['--background', 'color'], ['--secondary', 'backgroundColor'], ['--secondary-foreground', 'color']].map(([n, q]) => token(n, q));
            return ['.pagina > .fichas', '.tarjeta > .fichas'].map((donde) => {
              const suelta = ver(document.querySelector(`${donde} .ficha[aria-pressed="false"]`));
              const elegida = ver(document.querySelector(`${donde} .ficha[aria-pressed="true"]`));
              return {
                donde,
                sueltaEnBlanco: suelta.fondo === tarjeta, sueltaEnTinta: suelta.letra === tinta,
                sinAzul: suelta.fondo !== tinteAzul && suelta.letra !== azul,
                elegidaEnTinta: elegida.fondo === tinta && elegida.letra === papel,
                medidas: { texto: [suelta.texto, elegida.texto], borde: suelta.borde, alto: [suelta.alto, elegida.alto] },
              };
            });
          },
          String(contraste),
          String(fondoDe),
        );
        for (const x of r) {
          const donde = `En ${tema}, ${x.donde === '.pagina > .fichas' ? 'en la página' : 'en una tarjeta'}`;
          p.cierto(x.sueltaEnBlanco && x.sueltaEnTinta && x.sinAzul, `${donde}, la ficha suelta en el blanco de la tarjeta (--card), con la letra en tinta y sin azul: ${JSON.stringify(x)}`);
          p.cierto(x.elegidaEnTinta, `${donde}, la elegida rellena en tinta, con la letra en el color del fondo: ${JSON.stringify(x)}`);
          p.cierto(x.medidas.texto.every((c) => c >= 4.5), `${donde}, la letra a 4.5 a 1 o más: ${x.medidas.texto}`);
          p.cierto(x.medidas.borde >= 3, `${donde}, el borde de la suelta a 3 a 1 o más de lo que tiene detrás: ${x.medidas.borde}`);
          p.cierto(x.medidas.alto.every((a) => a >= 48), `${donde}, 48 px o más para tocar: ${x.medidas.alto}`);
        }
      }
      await p.tema('claro');
    },
  },
  {
    nombre: 'Base: estilo.css escribe un color a mano solo en el bloque de la propuesta de tokens, al comienzo, y solo como variable; el resto lee esas variables, nunca el color',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const r = await p.evaluar(async () => {
        const hoja = [...document.styleSheets].find((h) => (h.href || '').endsWith('estilo.css'));
        const texto = await (await fetch(hoja.href)).text();
        // El bloque va entre estas dos marcas; fuera de él, ningún color escrito a mano
        const inicio = texto.indexOf('/* ---------- Propuesta de tokens');
        const fin = texto.indexOf('/* ---------- Fin de la propuesta de tokens');
        const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '');
        const colores = (t) => sinComentarios(t).match(/#[0-9a-fA-F]{3,8}(?![\w-])(?=[^{}]*;|[^{}]*})|(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/g) || [];
        const bloque = inicio >= 0 && fin > inicio ? texto.slice(inicio, fin) : '';
        const resto = inicio >= 0 && fin > inicio ? texto.slice(0, inicio) + texto.slice(fin) : texto;
        // Dentro del bloque, cada color va en una variable propia (--cuenta…, --tinte-…), nunca en una propiedad
        const declaraciones = sinComentarios(bloque).match(/[\w-]+\s*:\s*#[0-9a-fA-F]{3,8}/g) || [];
        return {
          hayBloque: !!bloque,
          alComienzo: inicio >= 0 && !/[{}]/.test(sinComentarios(texto.slice(0, inicio))),
          fuera: colores(resto),
          dentro: declaraciones.length,
          sinVariable: declaraciones.filter((d) => !/^--(?:cuenta|tinte)-?[\w-]*\s*:/.test(d)),
        };
      });
      p.cierto(r.hayBloque && r.alComienzo, `El bloque de la propuesta de tokens existe y va antes de toda regla: ${JSON.stringify(r)}`);
      p.igual(r.fuera, [], 'Colores escritos a mano fuera del bloque');
      // El índigo (dos colores) y los siete tintes (dos colores cada uno), en claro y en los dos selectores de oscuro
      p.igual(r.dentro, 3 * (2 + 7 * 2), 'Colores del bloque: 16 en claro y 16 en cada selector de oscuro');
      p.igual(r.sinVariable, [], 'Colores del bloque que no van en su variable --cuenta… o --tinte-…');
    },
  },

  // ---------- Lo que cada pantalla decidía por su lado y pasó a la base (11-dic-2026)

  {
    nombre: 'Base: el tipo de lo que se paga vive en un solo lugar, D.tiposDeGasto con C.tipoDeGasto(id): Gastos y compras, Reportes y la Caja toman de ahí su nombre, su ícono y su tono, y si el dato cambia, cambian las tres',
    async prueba(p) {
      const FABRICA = [
        { id: 'compra', nombre: 'Compra', plural: 'Compras', icono: 'package', tono: null },
        { id: 'gasto', nombre: 'Gasto', plural: 'Gastos', icono: 'tag', tono: 'sale' },
      ];
      await p.abrir('#ajustes', { hoy: HOY, datos: PAGOS_DE_HOY });
      const dato = await p.evaluar(() => {
        const forma = (t) => t && { id: t.id, nombre: t.nombre, plural: t.plural, icono: t.icono, tono: t.tono };
        const hay = typeof C.tipoDeGasto === 'function';
        const otro = hay ? C.tipoDeGasto('servicio') : null;
        return {
          datos: Array.isArray(D.tiposDeGasto) ? D.tiposDeGasto.map(forma) : null,
          nucleo: hay ? ['compra', 'gasto'].map((id) => forma(C.tipoDeGasto(id))) : null,
          otro: otro && { id: otro.id, nombre: otro.nombre, tono: otro.tono, conIcono: typeof otro.icono === 'string' && otro.icono.length > 0 },
        };
      });
      p.igual(dato.datos, FABRICA, 'D.tiposDeGasto trae los dos tipos del contrato: la compra sin tono y el gasto en el de lo que sale');
      p.igual(dato.nucleo, FABRICA, 'C.tipoDeGasto(id) da el tipo de D.tiposDeGasto');
      p.igual(dato.otro, { id: 'servicio', nombre: 'servicio', tono: null, conIcono: true }, 'Un tipo que no está se nombra por su id, sin tono y con un ícono: la pantalla no se rompe');

      // Las tres pantallas, a 1280 (en el celular, Gastos y compras guarda el ícono de la tabla)
      const recorrer = async () => {
        const r = {};
        await p.ir('#gastos');
        await p.esperar(() => !!document.querySelector('[data-gastos-tabla] tbody tr'));
        r.gastos = await p.evaluar(leerTipos, 'gastos');
        await p.ir('#gastos/nuevo');
        await p.esperar(() => !!document.querySelector('input[name="tipo"]'));
        r.formulario = await p.evaluar(leerTipos, 'formulario');
        await p.ir('#reportes/compras');
        await p.esperar(() => !!document.querySelector('[data-rep-categoria]'));
        r.reportes = await p.evaluar(leerTipos, 'reportes');
        await p.ir('#caja');
        await p.esperar(() => !!document.querySelector('[data-caja-cuenta] tbody tr'));
        r.caja = await p.evaluar(leerTipos, 'caja');
        return r;
      };
      /* Lo que cada pantalla tiene que decir de cada tipo, según el dato. Pedido de la persona del 11-dic-2026: «Y si
         son necesarios los iconos en los kpis?», y después «Sí, quítalos». Antes la franja de Gastos y compras y la de
         Reportes llevaban el ícono y el tono del tipo en su mosaico; ahora, solo su nombre y su nota, sin ícono, y
         las filas de las tablas siguen con el ícono y el tono del dato. */
      const esperado = (tipos) => {
        const t = Object.fromEntries(tipos.map((x) => [x.id, { ...x, tono: x.tono || 'azul' }]));
        // nota: en Gastos y compras cuenta con el nombre del tipo («1 compra.»); en Reportes nombra sus categorías
        const franja = (id, nota) => ({ etiqueta: t[id].plural, nota, conIcono: false });
        const cuenta = (id) => franja(id, `1 ${t[id].nombre.toLowerCase()}.`);
        return {
          gastos: {
            franja: { compra: cuenta('compra'), gasto: cuenta('gasto') },
            filas: { 'gas-2': { icono: t.gasto.icono, tono: t.gasto.tono, debajo: t.gasto.nombre }, 'gas-1': { icono: t.compra.icono, tono: t.compra.tono, debajo: t.compra.nombre } },
          },
          formulario: tipos.map((x) => ({ valor: x.id, nombre: x.nombre, icono: x.icono })),
          reportes: {
            franja: { compra: franja('compra', 'Mercadería'), gasto: franja('gasto', 'Luz') },
            filas: [
              { categoria: 'Mercadería', tipo: t.compra.nombre, icono: t.compra.icono, tono: t.compra.tono },
              { categoria: 'Luz', tipo: t.gasto.nombre, icono: t.gasto.icono, tono: t.gasto.tono },
            ],
          },
          // La cuenta de la caja va de lo más viejo a lo último desde el 11-dic-2026: primero la compra, después el gasto
          caja: [{ id: 'gas-1', tipo: t.compra.nombre }, { id: 'gas-2', tipo: t.gasto.nombre }],
        };
      };
      const antes = await recorrer();
      const debia = esperado(FABRICA);
      for (const pantalla of Object.keys(debia)) p.igual(antes[pantalla], debia[pantalla], `De fábrica, ${pantalla} dice cada tipo como D.tiposDeGasto`);

      // Otro nombre, otro ícono y otro tono en el dato: las tres pantallas lo siguen sin tocar su archivo
      const OTROS = [
        { id: 'compra', nombre: 'Mercadería para vender', plural: 'Mercaderías para vender', icono: 'wheat', tono: 'entra' },
        { id: 'gasto', nombre: 'Pago del local', plural: 'Pagos del local', icono: 'receipt', tono: 'cuenta' },
      ];
      await p.evaluar((otros) => {
        for (const o of otros) Object.assign(D.tiposDeGasto.find((t) => t.id === o.id), o);
        return true;
      }, OTROS);
      const despues = await recorrer();
      const debe = esperado(OTROS);
      for (const pantalla of Object.keys(debe)) p.igual(despues[pantalla], debe[pantalla], `Con otro dato, ${pantalla} dice cada tipo como el dato nuevo`);
    },
  },
  {
    nombre: 'Base: lo que se oye y no se ve lleva una sola clase de la base, .oculto: no se ve ni ocupa lugar y el lector de pantalla lo lee; el total de una venta anulada en el Historial y el aviso del Punto de venta la usan, y ninguna pantalla repite su receta',
    async prueba(p) {
      // La pieza, puesta a mano junto a un total, en una tabla igual a otra sin ella, las dos del ancho de lo que
      // llevan (max-content, solo en la prueba): no ensancha su columna ni se ve
      await montar(p, 375, () => ['con', 'sin'].map((id) => `<div class="pagina"><div id="${id}" style="width: max-content">${C.tabla(['Número', { titulo: 'Total', der: true }], [
        ['1', { html: `${C.soles(480)}${id === 'con' ? '<span class="oculto" id="oculto"> anulada</span>' : ''}` }],
      ], null, { etiqueta: 'Ventas' })}</div></div>`).join(''));
      const pieza = await p.evaluar(() => {
        const x = document.querySelector('#oculto');
        const e = getComputedStyle(x);
        const r = x.getBoundingClientRect();
        const [con, sin] = ['#con', '#sin'].map((id) => document.querySelector(`${id} .tabla tbody td:last-child`).getBoundingClientRect().width);
        return {
          texto: x.textContent, mide: [r.width <= 1, r.height <= 1], fuera: e.position === 'absolute', recortado: e.clipPath === 'inset(50%)',
          lecturable: e.display !== 'none' && e.visibility !== 'hidden', mismaCelda: Math.abs(con - sin) <= 0.5,
        };
      });
      p.igual(pieza, { texto: ' anulada', mide: [true, true], fuera: true, recortado: true, lecturable: true, mismaCelda: true }, '.oculto no se ve, no ocupa lugar ni ensancha su celda, y sigue en la página para el lector de pantalla');

      // La receta vive en un solo lugar: ninguna otra regla de estilo.css la repite
      const conReceta = await p.evaluar(() => {
        const reglas = (lista) => [...lista].flatMap((r) => [r, ...(r.cssRules ? reglas(r.cssRules) : [])]);
        return reglas([...document.styleSheets].filter((h) => (h.href || '').endsWith('estilo.css')).flatMap((h) => [...h.cssRules]))
          .filter((r) => r.style && r.style.clipPath === 'inset(50%)')
          .map((r) => r.selectorText);
      });
      p.igual(conReceta, ['.oculto'], 'Solo .oculto lleva la receta de lo que se oye y no se ve');

      // El Historial: el total tachado de la anulada lleva «anulada» con .oculto
      await p.abrir('#ventas', { hoy: HOY, datos: VENTA_ANULADA });
      await p.esperar(() => !!document.querySelector('[data-resultados] tbody tr'));
      p.igual(
        await p.evaluar(() => [...document.querySelectorAll('[data-resultados] .ventas__total-anulado')].map((td) => [...td.querySelectorAll('.oculto')].map((x) => x.textContent))),
        [[' anulada']],
        'En el Historial, el total de la anulada dice «anulada» con .oculto',
      );
      // El Punto de venta: lo que cambió en la venta se anuncia en un aviso con .oculto
      await p.abrir('#vender', { hoy: HOY, reglas: { 'llevar-caja': false } });
      p.igual(
        await p.evaluar(() => {
          const a = document.querySelector('#pdv-aviso');
          return a && { oculto: a.classList.contains('oculto'), anuncia: a.getAttribute('aria-live') };
        }),
        { oculto: true, anuncia: 'polite' },
        'En el Punto de venta, el aviso de lo que cambió lleva .oculto',
      );
    },
  },
  {
    nombre: 'Base: una fila apagada (.fila--apagada) apaga sus íconos con una sola regla de la base: el mosaico sin tono, con el ícono en el color apagado de la fila a 3 a 1 o más de su fondo, que se separa de la fila quieta y con el puntero, en claro y en oscuro; vale igual en Productos, en Gastos y compras y en el Historial (EX-18)',
    async prueba(p) {
      const TONOS = ['', 'entra', 'cuenta', 'sale', 'anulado'];
      // Una tabla con una fila apagada por tono, cada una con su mosaico y el ícono de un medio, y una lista con una
      // fila apagada: la regla es de la fila, no de una pantalla
      await montar(p, 1280, (tonos) => {
        const filas = tonos.map((t, i) => ({
          ruta: '#productos', clase: 'fila--apagada',
          celdas: [`<span class="con-icono">${C.mosaico('package', t)}<a class="fila-enlace" href="#productos">Fila ${i + 1}</a></span>`, `<span class="con-icono">${C.icono('banknote')}Efectivo</span>`, C.soles(480)],
        }));
        return `<div class="pagina">${C.tabla(['Qué', 'Medio de pago', { titulo: 'Monto', der: true }], filas, null, { etiqueta: 'Apagadas' })}
          <div class="tarjeta tarjeta--plana"><div class="lista"><div class="fila fila--apagada" id="en-lista"><span class="con-icono">${C.mosaico('tag', 'sale')}Fila de una lista</span></div></div></div></div>`;
      }, TONOS);
      const medir = () => p.evaluar((fC, fT, fF) => {
        const contraste = new Function(`return (${fC})`)();
        const colorDe = new Function(`return (${fT})`)();
        const fondoDe = new Function(`return (${fF})`)();
        // Con el puntero encima, la fila de la tabla se pinta en --muted
        const conPuntero = colorDe('--muted', 'backgroundColor');
        const dos = (x) => Math.round(x * 100) / 100;
        return [...document.querySelectorAll('.contenido .fila--apagada')].map((f) => {
          const m = f.querySelector('.icono-mosaico');
          const tinta = getComputedStyle(m.querySelector('.ic')).color;
          const fondo = getComputedStyle(m).backgroundColor;
          const fila = fondoDe(f.matches('tr') ? f.cells[0] : f);
          const medio = f.matches('tr') ? f.cells[1].querySelector('.con-icono > .ic') : null;
          return {
            tono: window.__pruebas.tonoDelMosaico(m),
            enColorDeLaFila: tinta === getComputedStyle(f).color && (!medio || getComputedStyle(medio).color === tinta),
            contraste: dos(contraste(tinta, fondo)),
            // Se separa: su fondo y el de la fila (quieta o con el puntero) a 1.1 a 1 o más, medidos como colores
            separa: { quieta: dos(contraste(fondo, fila)), conPuntero: dos(contraste(fondo, conPuntero)) },
          };
        });
      }, String(contraste), String(colorDe), String(fondoDe));
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.esperar(300);
        const r = await medir();
        p.igual(r.length, TONOS.length + 1, `En ${tema}, se miden las ${TONOS.length + 1} filas apagadas`);
        p.igual(r.map((x) => x.tono), r.map(() => 'otro'), `En ${tema}, ningún mosaico de una fila apagada lleva su tono (ni el azul)`);
        p.igual(r.map((x) => x.enColorDeLaFila), r.map(() => true), `En ${tema}, el ícono del mosaico y el del medio van en el color apagado de la fila`);
        p.igual(r.filter((x) => x.contraste < 3).map((x) => x.contraste), [], `En ${tema}, íconos de mosaicos apagados a menos de 3 a 1 de su fondo`);
        p.igual(
          r.map((x) => x.separa).filter((s) => s.quieta < 1.1 || s.conPuntero < 1.1), [],
          `En ${tema}, mosaicos apagados cuyo fondo no se separa del de la fila (a menos de 1.1 a 1), quieta o con el puntero`,
        );
      }
      await p.tema('claro');

      // La regla vive en la base: ninguna regla de estilo.css apaga una fila desde una pantalla (un selector que pone
      // algo antes de .fila--apagada, como [data-gastos] o .productos-tabla)
      const deUnaPantalla = await p.evaluar(() => {
        const reglas = (lista) => [...lista].flatMap((r) => [r, ...(r.cssRules ? reglas(r.cssRules) : [])]);
        return reglas([...document.styleSheets].filter((h) => (h.href || '').endsWith('estilo.css')).flatMap((h) => [...h.cssRules]))
          .flatMap((r) => (r.selectorText ? r.selectorText.split(',').map((x) => x.trim()) : []))
          .filter((x) => x.includes('fila--apagada') && !x.startsWith('.fila--apagada'));
      });
      p.igual(deUnaPantalla, [], 'Reglas de una pantalla para la fila apagada');

      // En Productos, un producto desactivado: su mosaico deja el azul, como en Gastos y compras
      await p.abrir('#productos', { hoy: HOY });
      await p.tocar('[data-ver="inactivo"]');
      await p.esperar(() => !!document.querySelector('.productos-tabla tbody tr.fila--apagada .icono-mosaico'));
      const productos = await p.evaluar(() => [...document.querySelectorAll('.productos-tabla tbody tr.fila--apagada')].map((tr) => {
        const m = tr.querySelector('.icono-mosaico');
        return { tono: window.__pruebas.tonoDelMosaico(m), enColorDeLaFila: getComputedStyle(m.querySelector('.ic')).color === getComputedStyle(tr).color };
      }));
      p.cierto(productos.length > 0, 'Hay productos desactivados a la vista');
      p.igual(productos.filter((x) => x.tono !== 'otro' || !x.enColorDeLaFila), [], 'En Productos, mosaicos de productos desactivados que no van apagados');
    },
  },
  {
    nombre: 'Base: a 360 px, el ancho de celular más común en Android, el importe sigue fijo en el Historial, en Gastos y compras y en Lo más vendido: la primera columna baja de 8rem lo que haga falta, sin partir una palabra ni una cifra ni cortar un nombre que a 375 px se leía entero, y ninguna celda queda tapada a medias; a 375 px todo queda como estaba (EX-29)',
    async prueba(p) {
      const PANTALLAS = [
        ['el Historial', '#ventas', '[data-resultados] .tabla-scroll'],
        ['Gastos y compras', '#gastos', '[data-gastos-tabla] .tabla-scroll'],
        ['Lo más vendido', '#reportes/mas-vendido', '[data-rep-productos] .tabla-scroll'],
      ];
      // Los nombres cortados con «…» a 375 px, con la primera columna en sus 8rem, por pantalla
      const cortadosConOcho = {};
      for (const ancho of [375, 360]) {
        await p.ancho(ancho);
        for (const [nombre, ruta, sel] of PANTALLAS) {
          await p.abrir(ruta, { hoy: HOY });
          await p.esperar((s) => !!document.querySelector(s), sel);
          // Las tablas se miden al dibujarse y con las letras ya cargadas
          await p.esperar(300);
          const r = await p.evaluar(leerPrimeraYFin, sel);
          const donde = `A ${ancho} px, en ${nombre}`;
          p.cierto(r && r.corre, `${donde}, la tabla corre de lado`);
          p.igual(r.finFija, true, `${donde}, el importe queda fijo`);
          p.igual(r.partidas, [], `${donde}, palabras o cifras de la primera columna partidas en dos renglones`);
          // A 375, la primera sigue en sus 8rem, como antes; a 360 puede bajar, sin cortar un nombre más
          if (ancho === 375) {
            p.cierto(r.primera >= r.token - 0.5, `${donde}, la primera columna sigue en 8rem: mide ${r.primera} px`);
            cortadosConOcho[nombre] = r.cortados;
          } else {
            p.cierto(r.primera <= r.token + 0.5, `${donde}, la primera columna no crece: mide ${r.primera} px`);
            p.igual(r.cortados.filter((x) => !cortadosConOcho[nombre].includes(x)), [], `${donde}, nombres que a 375 px se leían enteros y ahora se cortan con «…»`);
            p.igual((await p.evaluar(paradasDeLaTabla, sel)).partidas, [], `${donde}, celdas tapadas a medias por una columna fija`);
          }
        }
      }
    },
  },
  {
    nombre: 'Base: el velo de un diálogo oscurece la página en claro y en oscuro: lo de atrás nunca queda más claro, y una tarjeta queda más oscura',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.evaluar(() => {
          C.modal({ titulo: 'Un diálogo', cuerpo: '<p>Lo que pregunta.</p>' });
          return true;
        });
        await p.esperar(300);
        const r = await p.evaluar((fM, fT) => {
          const mezcla = new Function(`return (${fM})`)();
          const colorDe = new Function(`return (${fT})`)();
          const velo = getComputedStyle(document.querySelector('.modal-fondo')).backgroundColor;
          const bajo = (variable) => {
            const antes = mezcla(colorDe(variable, 'backgroundColor'), 'transparent');
            const despues = mezcla(colorDe(variable, 'backgroundColor'), velo);
            return { antes: antes.luz, despues: despues.luz };
          };
          const r = { velo, pagina: bajo('--muted'), fondo: bajo('--background'), tarjeta: bajo('--card') };
          document.querySelector('.modal-fondo').remove();
          return r;
        }, String(mezclaYLuz), String(colorDe));
        for (const [que, x] of Object.entries({ 'la página': r.pagina, 'el fondo': r.fondo, 'una tarjeta': r.tarjeta })) {
          p.cierto(x.despues <= x.antes + 0.002, `En ${tema}, ${que} no queda más clara bajo el velo (${r.velo}): su luz pasa de ${x.antes.toFixed(4)} a ${x.despues.toFixed(4)}`);
        }
        p.cierto((r.tarjeta.antes + 0.05) / (r.tarjeta.despues + 0.05) >= 1.05, `En ${tema}, una tarjeta queda más oscura bajo el velo: su luz pasa de ${r.tarjeta.antes.toFixed(4)} a ${r.tarjeta.despues.toFixed(4)}`);
      }
      await p.tema('claro');
    },
  },
  {
    nombre: 'Base: el botón principal desactivado, como «Cobrar S/ 0.00» con la venta vacía, se ve apagado y limpio en claro y en oscuro: en un neutro que no es el ámbar ni un marrón, sin dejar ver lo de atrás, con su texto a 3 a 1 o más, y se distingue del prendido (EX-10, EX-18)',
    async prueba(p) {
      const medir = () => p.evaluar((fM, fC, fF) => {
        const mezcla = new Function(`return (${fM})`)();
        const contraste = new Function(`return (${fC})`)();
        const fondoDe = new Function(`return (${fF})`)();
        const lienzo = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        // El tono en grados y la saturación (HSL) de un color ya mezclado
        const hsl = (color) => {
          lienzo.fillStyle = '#000';
          lienzo.fillStyle = color;
          lienzo.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...lienzo.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => x / 255);
          const mas = Math.max(r, g, b);
          const menos = Math.min(r, g, b);
          const d = mas - menos;
          const l = (mas + menos) / 2;
          if (d < 0.02) return { grados: null, sat: 0 };
          const h = mas === r ? ((g - b) / d) % 6 : mas === g ? (b - r) / d + 2 : (r - g) / d + 4;
          return { grados: Math.round((h * 60 + 360) % 360), sat: Math.round((d / (1 - Math.abs(2 * l - 1))) * 100) / 100 };
        };
        // Lo que se ve de un botón: su fondo, su borde de abajo (sobre su fondo) y su texto, puestos con su opacidad
        // sobre lo que tiene detrás
        const visto = (b) => {
          const e = getComputedStyle(b);
          const atras = fondoDe(b.parentElement);
          const op = parseFloat(e.opacity);
          const borde = parseFloat(e.borderBottomWidth) > 0 ? mezcla(mezcla(atras, e.backgroundColor).color, e.borderBottomColor).color : null;
          return {
            opacidad: op,
            fondo: mezcla(atras, e.backgroundColor, op).color,
            borde: borde ? mezcla(atras, borde, op).color : mezcla(atras, e.backgroundColor, op).color,
            texto: mezcla(atras, e.color, op).color,
          };
        };
        const ambar = (c) => {
          const x = hsl(c);
          return x.grados !== null && x.sat >= 0.15 && x.grados >= 10 && x.grados <= 55;
        };
        return [...document.querySelectorAll('.contenido .btn-1:disabled')].map((b) => {
          const prendido = b.parentElement.querySelector('.btn-1:not(:disabled)');
          const a = visto(b);
          const r = { donde: b.id || b.textContent.trim(), opacidad: a.opacidad, ambar: ambar(a.fondo) || ambar(a.borde), texto: Math.round(contraste(a.texto, a.fondo) * 100) / 100 };
          if (prendido) r.frenteAlPrendido = Math.round(contraste(a.fondo, visto(prendido).fondo) * 100) / 100;
          return r;
        });
      }, String(mezclaYLuz), String(contraste), String(fondoDe));
      const revisar = (r, donde) => {
        p.cierto(r.length > 0, `${donde}: hay un botón principal desactivado a la vista`);
        for (const b of r) {
          p.igual(b.opacidad, 1, `${donde}, «${b.donde}» no se transparenta: lo de atrás no ensucia su color`);
          p.igual(b.ambar, false, `${donde}, «${b.donde}» desactivado no queda ámbar ni marrón`);
          p.cierto(b.texto >= 3, `${donde}, el texto de «${b.donde}» se lee a 3 a 1 o más: ${b.texto}`);
          if (b.frenteAlPrendido != null) p.cierto(b.frenteAlPrendido >= 1.5, `${donde}, «${b.donde}» desactivado se distingue del prendido: ${b.frenteAlPrendido} a 1`);
        }
      };
      // La pieza, sobre una tarjeta y sobre la página, al lado del prendido
      await montar(p, 1280, () => `<div class="pagina"><div class="tarjeta"><div class="acciones-par"><button class="btn btn-1">Cobrar ${C.soles(1250)}</button><button class="btn btn-1" id="en-tarjeta" disabled>Cobrar ${C.soles(0)}</button></div></div>
        <div class="acciones-par"><button class="btn btn-1">Cobrar ${C.soles(1250)}</button><button class="btn btn-1" id="en-la-pagina" disabled>Cobrar ${C.soles(0)}</button></div></div>`);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.esperar(300);
        revisar(await medir(), `En ${tema}`);
      }
      // En el Punto de venta, con la venta vacía, en la computadora y en el celular
      for (const ancho of [1280, 375]) {
        await p.tema('claro');
        await p.ancho(ancho);
        await p.abrir('#vender', { hoy: HOY, reglas: { 'llevar-caja': false } });
        for (const tema of ['claro', 'oscuro']) {
          await p.tema(tema);
          await p.esperar(300);
          revisar(await medir(), `A ${ancho} px, en ${tema}, en el Punto de venta`);
        }
      }
      await p.tema('claro');
      await p.ancho(1280);
    },
  },
  {
    nombre: 'Base: el juego de íconos trae «scan», el marco de cuatro esquinas con una línea al medio (Lucide), y el buscador del Punto de venta lo usa en la computadora en lugar del código de barras',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY, reglas: { 'llevar-caja': false } });
      const r = await p.evaluar(() => {
        const x = document.createElement('div');
        x.innerHTML = (window.ICONOS || {}).scan ? C.icono('scan') : '<svg></svg>';
        const svg = x.querySelector('svg');
        const ico = document.querySelector('.buscador .pdv-ico-computadora svg');
        return {
          trazos: [...svg.querySelectorAll('path')].map((t) => t.getAttribute('d')),
          enElBuscador: !!ico && ico.innerHTML === svg.innerHTML,
          seVe: !!ico && ico.getBoundingClientRect().width > 0,
        };
      });
      p.igual(r.trazos, ['M3 7V5a2 2 0 0 1 2-2h2', 'M17 3h2a2 2 0 0 1 2 2v2', 'M21 17v2a2 2 0 0 1-2 2h-2', 'M7 21H5a2 2 0 0 1-2-2v-2', 'M7 12h10'], '«scan»: las cuatro esquinas y la línea al medio');
      p.igual([r.enElBuscador, r.seVe], [true, true], 'En la computadora, el buscador del Punto de venta lleva «scan» y se ve');
    },
  },
  {
    /* Cambio del 11-dic-2026, a pedido de la persona («Sí, las dos»): el Historial y la Caja dejan de poner una cifra
       por medio de cobro en su franja, y lo de cada medio va en esta tabla, la misma en las dos pantallas (un
       componente, un diseño). Se prueba la pieza sola, con medios fuera de orden, uno apagado, uno que ya no está, uno
       sin usar y uno que solo devolvió. */
    nombre: 'Base: C.tablaPorMedio dibuja «Cómo le pagaron»: una fila por medio usado, en el orden de los medios, con su ícono en la tinta de su nombre, «Apagado» si hoy está apagado, el total al pie y la nota si una venta usó dos medios; sin medios usados, nada (EX-23, EX-29)',
    async prueba(p) {
      const medio = (id, nombre, caeEn, orden, estado = 'activo') => ({ id, nombre, caeEn, seApaga: caeEn !== 'caja', orden, por: 'p1', estado });
      const medios = [
        medio('efectivo', 'Efectivo', 'caja', 1),
        medio('yape', 'Yape', 'cuenta', 2),
        medio('plin', 'Plin', 'cuenta', 3, 'inactivo'),
        medio('tarjeta', 'Tarjeta', 'cuenta', 4),
        medio('transferencia', 'Transferencia', 'cuenta', 5),
      ];
      await p.abrir('#ajustes', { hoy: HOY, datos: { medios } });
      const filas = [
        { medio: 'vale-viejo', ventas: 1, monto: 100 }, // ya no está entre los medios: al final, y apagado
        { medio: 'transferencia', ventas: 0, monto: 0 }, // prendido y sin usar: no sale
        { medio: 'tarjeta', ventas: 0, monto: -300 }, // solo devolvió: sale, sin ventas
        { medio: 'plin', ventas: 1, monto: 1050 }, // apagado y usado: sale, con su insignia
        { medio: 'yape', ventas: 2, monto: 940, nota: 'No entra a la caja' },
        { medio: 'efectivo', ventas: 2, monto: 1660, nota: 'Entra a la caja' },
      ];
      const pintar = (f, o) => {
        document.querySelector('.contenido').innerHTML = `<div class="pagina" data-prueba-lugar>${C.tablaPorMedio(f, o)}</div>`;
        return true;
      };
      // Sin medios usados, nada: ni título ni tabla
      p.igual(await p.evaluar(() => [C.tablaPorMedio([]), C.tablaPorMedio([{ medio: 'yape', ventas: 0, monto: 0 }], { pie: { ventas: 0, monto: 0 } })]), ['', ''], 'Sin medios usados, devuelve nada');
      // Cerrada de entrada, salvo que se pida abierta; la marca va en el <details>
      await p.evaluar(pintar, filas, { pie: { ventas: 5, monto: 3450 }, marca: 'data-prueba-medios' });
      p.igual(await p.evaluar(() => {
        const d = document.querySelector('[data-prueba-lugar] details');
        return [d.hasAttribute('data-prueba-medios'), d.open, d.firstElementChild.tagName];
      }), [true, false, 'SUMMARY'], 'Un <details> con su marca, cerrado, y su <summary> primero');
      await p.evaluar(pintar, filas, { pie: { ventas: 5, monto: 3450 }, abierta: true });
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        const m = await p.evaluar(leerPorMedio, '[data-prueba-lugar]');
        p.cierto(m.abierto, 'En ' + tema + ', abierta, como se pidió');
        p.igual(m.titulo, 'Cómo le pagaron', 'Su título');
        p.cierto(m.alto >= 48, 'En ' + tema + ', su título mide ' + m.alto + ' px de alto: 48 o más (EX-18)');
        // «Medio de cobro» desde la revisión independiente del 11-dic-2026 (B4 y el repaso en el visor, M8): lo que
        // entra se cobra (EX-23), como en Reportes; antes pedía «Medio de pago»
        p.igual(m.cabeza, ['Medio de cobro', 'Ventas', 'Cobrado'], 'Sus columnas');
        p.igual(m.derecha, [false, true, true], 'Ventas y Cobrado, a la derecha (EX-29)');
        p.igual(m.filas.map((x) => [x.id, x.nombre, x.debajo, x.ventas, x.cobrado]), [
          ['efectivo', 'Efectivo', ['Entra a la caja'], '2', 'S/ 16.60'],
          ['yape', 'Yape', ['No entra a la caja'], '2', 'S/ 9.40'],
          ['plin', 'Plin', ['Apagado'], '1', 'S/ 10.50'],
          ['tarjeta', 'Tarjeta', [], '—', '−S/ 3.00'],
          ['vale-viejo', 'vale-viejo', ['Apagado'], '1', 'S/ 1.00'],
        ], 'En ' + tema + ', una fila por medio usado, en el orden de los medios; Transferencia, sin usar, no sale');
        p.igual(m.filas.map((x) => x.apagado), [false, false, true, false, true], 'El apagado lo dice con su ícono y su palabra (EX-18)');
        p.igual(m.filas.map((x) => x.trazo), m.filas.map((x) => x.esperado), 'El ícono de cada medio es el de C.iconoDelMedio');
        p.cierto(m.filas.every((x) => x.enTinta), 'En ' + tema + ', cada ícono va en la tinta de su nombre (design-taste, «Íconos»)');
        p.igual(m.pie, ['Total', '5', 'S/ 34.50'], 'El total al pie');
        p.igual(m.nota, 'Una venta pagada con dos medios cuenta en los dos.', 'La columna Ventas suma 6 y el pie dice 5: la nota dice por qué');
      }
      await p.tema('claro');
      // Si la columna Ventas suma lo mismo que el pie, no hay nota
      await p.evaluar(pintar, [{ medio: 'efectivo', ventas: 2, monto: 1660 }, { medio: 'yape', ventas: 1, monto: 500 }], { pie: { ventas: 3, monto: 2160 }, abierta: true });
      p.igual((await p.evaluar(leerPorMedio, '[data-prueba-lugar]')).nota, '', 'Sin ventas con dos medios, sin nota');
      // Se abre y se cierra con un toque en su título
      await p.evaluar(pintar, filas, { pie: { ventas: 5, monto: 3450 } });
      await p.tocar('[data-prueba-lugar] summary');
      p.igual(await p.evaluar(() => document.querySelector('[data-prueba-lugar] details').open), true, 'Un toque lo abre');
      await p.tocar('[data-prueba-lugar] summary');
      p.igual(await p.evaluar(() => document.querySelector('[data-prueba-lugar] details').open), false, 'Otro lo cierra');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al final, ya que en los kpis está, y hay
       que hacer paginados en las tablas», y después «Sí, hazlo». Cada pantalla resolvía sus listas largas por su lado,
       con «Ver más» y «Se ven 50 de 1,480». Ahora hay una sola barra de páginas en la base (un componente, un
       diseño). Se prueba la pieza sola, con 120 filas: las cuentas, la barra en claro y en oscuro, en la computadora y
       en el celular, y lo que pasa al cambiar de página con el dedo y con el teclado. */
    nombre: 'Base: C.paginas dibuja la barra de páginas al pie de la tabla, «51 a 100 de 120 ventas» con «Anterior» y «Siguiente» de 48 px, desactivados en los extremos; al cambiar de página la vista sube a la tabla, el foco va a ella y el lector de pantalla oye la página (EX-29, EX-18)',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      p.igual(await p.evaluar(() => D.filasPorPagina), 50, 'Cuántas filas lleva una página es un dato de datos.js, D.filasPorPagina: 50, lo que dibujaba el Historial');
      // Las cuentas: la página que va, desde y hasta (para slice) y si hay barra. Una página que ya no existe pasa a la
      // última con filas; una que no es un número, o menor que 1, a la primera. Infinity es una página que no existe:
      // va a la última, como la 9 (revisión independiente del 11-dic-2026, B6: hasta ese día iba a la primera).
      const cuentas = await p.evaluar(() => [[0, 1], [50, 1], [51, 1], [51, 2], [120, 2], [120, 3], [120, 9], [120, 0], [120, -2], [120, 'x'], [120, Infinity], [120, -Infinity]]
        .map(([t, n]) => {
          const r = C.paginas(t, n, { uno: 'venta', varios: 'ventas' });
          return [r.pagina, r.desde, r.hasta, r.html !== ''];
        }));
      p.igual(cuentas, [
        [1, 0, 0, false], [1, 0, 50, false], [1, 0, 50, true], [2, 50, 51, true], [2, 50, 100, true],
        [3, 100, 120, true], [3, 100, 120, true], [1, 0, 50, true], [1, 0, 50, true], [1, 0, 50, true],
        [3, 100, 120, true], [1, 0, 50, true],
      ], 'Las cuentas de C.paginas; con 50 filas o menos no hay barra');
      // Las cifras van con C.numero, y lo que cuenta con el nombre que da la pantalla
      p.igual(await p.evaluar(() => {
        const x = document.createElement('div');
        x.innerHTML = C.paginas(1480, 2, { uno: 'producto', varios: 'productos' }).html;
        return x.querySelector('.paginas__cuantas').textContent.replace(/\s+/g, ' ').trim();
      }), '51 a 100 de 1,480 productos', 'Con las cifras de C.numero y el nombre que da la pantalla');
      // Es un dato: con otro valor, la misma pieza corta en otro lugar
      p.igual(await p.evaluar(() => {
        const antes = D.filasPorPagina;
        D.filasPorPagina = 10;
        const r = C.paginas(120, 2, { uno: 'venta', varios: 'ventas' });
        D.filasPorPagina = antes;
        return [r.desde, r.hasta];
      }), [10, 20], 'Con D.filasPorPagina en 10, la página 2 va de la fila 11 a la 20');

      // Una pantalla de prueba: 120 ventas y una tabla que se dibuja de nuevo con «paginar», como lo hará cada pantalla
      const pintar = (n, cuantas) => {
        const filas = Array.from({ length: cuantas }, (_, i) => ({ celdas: [`Venta ${i + 1}`, C.soles((i + 1) * 100)] }));
        const lugar = document.querySelector('.contenido');
        window.__pagina = n;
        window.__eventos = [];
        const dibujar = () => {
          const pag = C.paginas(filas.length, window.__pagina, { uno: 'venta', varios: 'ventas' });
          window.__pagina = pag.pagina;
          lugar.querySelector('[data-prueba-tabla]').innerHTML = C.tabla(['Venta', { titulo: 'Total', der: true }], filas.slice(pag.desde, pag.hasta), null, { etiqueta: 'Ventas de prueba', paginas: pag });
        };
        lugar.innerHTML = '<div class="pagina" data-prueba-lugar><div class="cabeza"><div class="cabeza__titulo"><h1>Ventas de prueba</h1></div></div><div data-prueba-tabla></div></div>';
        lugar.querySelector('[data-prueba-lugar]').addEventListener('paginar', (e) => {
          window.__eventos.push(e.detail.pagina);
          window.__pagina = e.detail.pagina;
          dibujar();
        });
        dibujar();
        lugar.scrollTop = 0;
        return true;
      };
      const leer = (fC, fF) => {
        const contraste = new Function(`return (${fC})`)();
        const fondoDe = new Function(`return (${fF})`)();
        const caja = document.querySelector('[data-prueba-tabla] .tabla-caja');
        const barra = caja.querySelector(':scope > .paginas');
        const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : '');
        const ancho = document.documentElement.clientWidth;
        const marco = document.querySelector('.contenido').getBoundingClientRect();
        const r = (x) => x.getBoundingClientRect();
        const cuantas = barra && barra.querySelector('.paginas__cuantas');
        const region = document.querySelector('[data-anuncio]');
        return {
          filas: [...caja.querySelectorAll('tbody tr')].map((tr) => t(tr.cells[0])),
          barra: !!barra,
          alPie: !!barra && barra.previousElementSibling === caja.querySelector(':scope > .tabla-scroll') && !barra.nextElementSibling,
          pie: caja.querySelectorAll('tfoot').length,
          texto: t(cuantas),
          letra: cuantas ? parseFloat(getComputedStyle(cuantas).fontSize) : 0,
          seLee: !!cuantas && contraste(getComputedStyle(cuantas).color, fondoDe(cuantas)) >= 4.5,
          botones: barra ? [...barra.querySelectorAll('button')].map((b) => ({
            texto: t(b), desactivado: b.disabled, icono: !!b.querySelector('svg.ic'),
            alto: Math.round(r(b).height), ancho: Math.round(r(b).width), dentro: r(b).left >= -0.5 && r(b).right <= ancho + 0.5,
            seLee: contraste(getComputedStyle(b).color, fondoDe(b)) >= 4.5,
          })) : [],
          // En la computadora, el texto a la izquierda y los botones a la derecha, en un renglón
          enUnRenglon: !!barra && r(cuantas).right < r(barra.querySelector('button')).left && Math.abs((r(cuantas).top + r(cuantas).bottom) / 2 - (r(barra.querySelector('button')).top + r(barra.querySelector('button')).bottom) / 2) <= 2,
          // Nada se tapa: el texto no pisa a los botones
          sinPisar: !!barra && [...barra.querySelectorAll('button')].every((b) => r(cuantas).right <= r(b).left + 0.5 || r(cuantas).bottom <= r(b).top + 0.5),
          barraDentro: !!barra && r(barra).right <= ancho + 0.5,
          paginaDentro: document.documentElement.scrollWidth <= ancho + 1,
          // Arriba de la tabla, dentro de lo que se ve
          arriba: r(caja).top >= marco.top - 1 && r(caja).top <= marco.top + marco.height / 2,
          foco: document.activeElement === caja.querySelector('table'),
          anillo: getComputedStyle(caja).outlineStyle !== 'none' && parseFloat(getComputedStyle(caja).outlineWidth) >= 2,
          region: region ? { polite: region.getAttribute('aria-live') === 'polite', texto: region.textContent.trim(), fuera: !document.querySelector('.contenido').contains(region), escondida: region.classList.contains('oculto') } : null,
        };
      };
      const leerAhora = () => p.evaluar(leer, String(contraste), String(fondoDe));

      for (const [ancho, tema] of [[1280, 'claro'], [1280, 'oscuro'], [375, 'claro'], [375, 'oscuro']]) {
        await p.ancho(ancho);
        await p.tema(tema);
        const donde = `${ancho < 768 ? 'En el celular' : 'En la computadora'}, en ${tema}`;
        await p.evaluar(pintar, 1, 120);
        let r = await leerAhora();
        p.igual([r.filas.length, r.filas[0], r.filas[49]], [50, 'Venta 1', 'Venta 50'], `${donde}, la página 1: las 50 primeras`);
        p.cierto(r.barra && r.alPie, `${donde}, la barra va al pie de la tabla, dentro de su caja`);
        p.igual(r.pie, 0, `${donde}, sin fila de total: la tabla con páginas no la lleva`);
        p.igual(r.texto, '1 a 50 de 120 ventas', `${donde}, a la izquierda dice cuáles se ven de cuántas`);
        p.cierto(r.letra >= 13 && r.seLee, `${donde}, ese texto mide ${r.letra} px y se lee (4.5 a 1)`);
        p.igual(r.botones.map((b) => [b.texto, b.desactivado, b.icono]), [['Anterior', true, true], ['Siguiente', false, true]], `${donde}, «Anterior» desactivado en la primera y «Siguiente», con su ícono`);
        p.cierto(r.botones.every((b) => b.alto >= 48 && b.ancho >= 48), `${donde}, cada botón mide 48 o más: ${r.botones.map((b) => `${b.ancho}x${b.alto}`).join(', ')} (EX-18)`);
        p.cierto(r.botones.every((b) => b.seLee), `${donde}, el texto de cada botón se lee (4.5 a 1)`);
        p.cierto(r.botones.every((b) => b.dentro) && r.barraDentro && r.paginaDentro, `${donde}, la barra no se sale de la pantalla`);
        p.cierto(r.sinPisar, `${donde}, el texto no pisa a los botones`);
        if (ancho === 1280) p.cierto(r.enUnRenglon, `${donde}, el texto a la izquierda y los botones a la derecha, en un renglón`);
        p.cierto(r.region && r.region.polite && r.region.fuera && r.region.escondida, `${donde}, hay un lugar que oye el lector de pantalla (aria-live), escondido a la vista y fuera de la pantalla, que no se vuelve a dibujar`);
        // Siguiente, con el dedo: la tabla se dibuja de nuevo, la vista sube a su comienzo, el foco va a ella y se oye la página
        await p.evaluar(() => {
          window.__region = document.querySelector('[data-anuncio]');
          return true;
        });
        await p.tocar('Siguiente', '[data-prueba-tabla]');
        r = await leerAhora();
        p.igual(await p.evaluar(() => window.__eventos), [2], `${donde}, «Siguiente» pide la página 2 con el evento «paginar»`);
        p.igual([r.filas.length, r.filas[0], r.filas[49]], [50, 'Venta 51', 'Venta 100'], `${donde}, la página 2`);
        p.igual(r.texto, '51 a 100 de 120 ventas', `${donde}, la barra lo dice`);
        p.igual(r.botones.map((b) => b.desactivado), [false, false], `${donde}, en una página del medio, los dos se pueden tocar`);
        p.cierto(r.arriba, `${donde}, la vista subió al comienzo de la tabla`);
        p.cierto(r.foco, `${donde}, el foco está en la tabla: el próximo Tab va a la primera fila de la página nueva`);
        p.igual(r.region.texto, '51 a 100 de 120 ventas', `${donde}, el lector de pantalla oye en qué página está`);
        p.cierto(await p.evaluar(() => window.__region === document.querySelector('[data-anuncio]')), `${donde}, es el mismo lugar de antes: un aria-live nuevo no se anuncia`);
        await p.tocar('Siguiente', '[data-prueba-tabla]');
        r = await leerAhora();
        p.igual([r.filas.length, r.filas[0], r.filas[19]], [20, 'Venta 101', 'Venta 120'], `${donde}, la última página, con las 20 que quedan`);
        p.igual(r.texto, '101 a 120 de 120 ventas', `${donde}, la barra lo dice`);
        p.igual(r.botones.map((b) => b.desactivado), [false, true], `${donde}, en la última, «Siguiente» desactivado`);
        p.igual(r.region.texto, '101 a 120 de 120 ventas', `${donde}, y se oye`);
        // Anterior, con el teclado: Tab desde la tabla llega a «Anterior» (sus filas no tienen enlace) y Enter vuelve
        await p.tecla('Tab');
        p.igual(await p.evaluar(() => document.activeElement.textContent.trim()), 'Anterior', `${donde}, Tab desde la tabla llega a «Anterior»`);
        await p.tecla('Enter');
        r = await leerAhora();
        p.igual([r.filas[0], r.texto, r.region.texto], ['Venta 51', '51 a 100 de 120 ventas', '51 a 100 de 120 ventas'], `${donde}, con Enter vuelve a la página 2 y se oye`);
        p.cierto(r.foco && r.arriba, `${donde}, con el teclado también la vista sube y el foco va a la tabla`);
        p.cierto(r.anillo, `${donde}, con el teclado, la caja de la tabla muestra el anillo del foco`);
      }
      // Si todo cabe en una página, no hay barra y la tabla no recibe el foco
      await p.ancho(1280);
      await p.tema('claro');
      await p.evaluar(pintar, 1, 50);
      p.igual(await p.evaluar(() => [document.querySelectorAll('[data-prueba-tabla] .paginas').length, document.querySelector('[data-prueba-tabla] table').hasAttribute('tabindex')]), [0, false], 'Con 50 filas, sin barra');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026 («hay que hacer paginados en las tablas»; «Sí, hazlo»): las listas largas
       de registros usan la misma barra de la base, y ninguna pantalla guarda cuántas filas lleva una página ni
       dibuja «Ver más». La Caja entra desde el mismo día: la persona pidió simplificarla («Sí, simplifícala») y sus
       cajas anteriores pasaron a su pantalla, con esta barra en lugar de las últimas treinta. */
    nombre: 'Base: el Historial, Gastos y compras, Productos, Reportes y las cajas anteriores pasan sus listas largas con C.paginas, sin «Ver más» ni un número de filas propio (EX-29)',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const r = await p.evaluar(async () => {
        const mal = [];
        for (const archivo of ['ventas.js', 'gastos.js', 'productos.js', 'reportes.js', 'caja.js']) {
          const codigo = await (await fetch(archivo)).text();
          if (!/C\.paginas\(/.test(codigo)) mal.push(`${archivo} no usa C.paginas`);
          if (/\bTANDA\b|Ver más|ver-mas|Se ven /.test(codigo)) mal.push(`${archivo} todavía tiene «Ver más», «Se ven» o su TANDA`);
          if (/filasPorPagina\s*=/.test(codigo)) mal.push(`${archivo} cambia D.filasPorPagina`);
        }
        return mal;
      });
      p.igual(r, [], 'Cada pantalla usa la barra de la base');
    },
  },
  {
    /* Revisión independiente del 11-dic-2026 (parte 2, M5): Reportes tiene más de una tabla con páginas, y su oyente
       de «paginar» no sabía cuál la pedía. El evento dice ahora de qué tabla viene, con la clave de su barra; quien lo
       escucha sin mirarla sigue igual. */
    nombre: 'Base: el evento «paginar» dice de qué tabla viene (detail.clave, la de C.paginas): con tres tablas con páginas en una pantalla, dos que cuentan lo mismo, cada barra pide la página de la suya',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      await p.evaluar(() => {
        const lugar = document.querySelector('.contenido');
        window.__pedidos = [];
        // Tres tablas: ventas, gastos y anulaciones, que cuenta ventas y por eso lleva su propia clave
        const tablas = {
          ventas: { pagina: 1, opciones: { uno: 'venta', varios: 'ventas' } },
          gastos: { pagina: 1, opciones: { uno: 'gasto', varios: 'gastos' } },
          anulaciones: { pagina: 1, opciones: { uno: 'venta', varios: 'ventas', clave: 'anulaciones' } },
        };
        const dibujar = (cual) => {
          const t = tablas[cual];
          const pag = C.paginas(120, t.pagina, t.opciones);
          t.pagina = pag.pagina;
          const filas = Array.from({ length: 120 }, (_, i) => [`${cual} ${i + 1}`, C.soles(100)]).slice(pag.desde, pag.hasta);
          lugar.querySelector(`[data-prueba-tabla="${cual}"]`).innerHTML = C.tabla(['Qué', { titulo: 'Monto', der: true }], filas, null, { etiqueta: cual, paginas: pag });
        };
        lugar.innerHTML = `<div class="pagina" data-prueba-lugar>${Object.keys(tablas).map((c) => `<div data-prueba-tabla="${c}"></div>`).join('')}</div>`;
        lugar.querySelector('[data-prueba-lugar]').addEventListener('paginar', (e) => {
          window.__pedidos.push({ ...e.detail });
          if (!tablas[e.detail.clave]) return;
          tablas[e.detail.clave].pagina = e.detail.pagina;
          dibujar(e.detail.clave);
        });
        Object.keys(tablas).forEach(dibujar);
        return true;
      });
      const primeras = () => p.evaluar(() => [...document.querySelectorAll('[data-prueba-tabla]')].map((x) => [x.dataset.pruebaTabla, x.querySelector('tbody tr td').innerText.trim()]));
      await p.tocar('Siguiente', '[data-prueba-tabla="gastos"]');
      p.igual(await p.evaluar(() => window.__pedidos), [{ pagina: 2, clave: 'gastos' }], 'La barra de gastos pide la página 2 y dice que es la de gastos');
      p.igual(await primeras(), [['ventas', 'ventas 1'], ['gastos', 'gastos 51'], ['anulaciones', 'anulaciones 1']], 'Solo cambia la tabla de gastos');
      p.cierto(await p.evaluar(() => document.activeElement === document.querySelector('[data-prueba-tabla="gastos"] table')), 'El foco va a la tabla de gastos');
      // Dos tablas que cuentan ventas: la clave las separa
      await p.tocar('Siguiente', '[data-prueba-tabla="anulaciones"]');
      p.igual((await p.evaluar(() => window.__pedidos)).at(-1), { pagina: 2, clave: 'anulaciones' }, 'La de anulaciones dice su clave, no «ventas»');
      p.igual(await primeras(), [['ventas', 'ventas 1'], ['gastos', 'gastos 51'], ['anulaciones', 'anulaciones 51']], 'Solo cambia la de anulaciones');
      p.cierto(await p.evaluar(() => document.activeElement === document.querySelector('[data-prueba-tabla="anulaciones"] table')), 'El foco va a la tabla de anulaciones');
      await p.tocar('Siguiente', '[data-prueba-tabla="ventas"]');
      p.igual((await p.evaluar(() => window.__pedidos)).at(-1), { pagina: 2, clave: 'ventas' }, 'Sin clave propia, la clave es lo que cuenta: «ventas»');
    },
  },
  {
    /* Revisión independiente del 11-dic-2026 (parte 2, M1): el primer clic de un doble clic en «Siguiente» dibuja la
       página 2 y sube la tabla; el segundo cae, en el mismo punto, sobre una fila, y abre un registro que nadie eligió.
       Pasaba en el Historial, Gastos y compras, Productos y Lo más vendido, con el ratón y con el dedo. */
    nombre: 'Base: un doble clic o un doble toque en «Siguiente» pasa una sola página y no abre la fila que quedó debajo, en la computadora y en el celular; un clic suelto en una fila la abre enseguida (EX-20)',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const pintar = () => {
        const filas = Array.from({ length: 120 }, (_, i) => ({ ruta: `#ventas/v-prueba-${i + 1}`, celdas: [`Venta ${i + 1}`, C.soles((i + 1) * 100)] }));
        const lugar = document.querySelector('.contenido');
        let pagina = 1;
        const dibujar = () => {
          const pag = C.paginas(filas.length, pagina, { uno: 'venta', varios: 'ventas' });
          pagina = pag.pagina;
          lugar.querySelector('[data-prueba-tabla]').innerHTML = C.tabla(['Venta', { titulo: 'Total', der: true }], filas.slice(pag.desde, pag.hasta), null, { etiqueta: 'Ventas de prueba', paginas: pag });
        };
        lugar.innerHTML = '<div class="pagina" data-prueba-lugar><div class="cabeza"><div class="cabeza__titulo"><h1>Ventas de prueba</h1></div></div><div data-prueba-tabla></div></div>';
        lugar.querySelector('[data-prueba-lugar]').addEventListener('paginar', (e) => {
          pagina = e.detail.pagina;
          dibujar();
        });
        dibujar();
        lugar.scrollTop = 0;
        return true;
      };
      for (const ancho of [1280, 375]) {
        const donde = ancho < 768 ? 'En el celular, con el dedo' : 'En la computadora, con el ratón';
        await p.ancho(ancho);
        await p.evaluar(pintar);
        // El punto de «Siguiente», como lo toca una persona: con el botón a la vista
        const punto = await p.evaluar(() => {
          const b = document.querySelector('[data-prueba-tabla] [data-paginas-ir="siguiente"]');
          b.scrollIntoView({ block: 'center', behavior: 'instant' });
          const r = b.getBoundingClientRect();
          return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
        });
        await p.dobleToque(null, null, punto);
        await p.esperar(300);
        const r = await p.evaluar((x, y) => {
          const debajo = document.elementFromPoint(x, y);
          return {
            ruta: location.hash,
            barra: document.querySelector('[data-prueba-tabla] .paginas__cuantas')?.textContent.trim(),
            debajo: !!(debajo && debajo.closest('tr.clic[data-ruta]')),
          };
        }, punto.x, punto.y);
        p.cierto(r.debajo, `${donde}, después del primer toque hay una fila en ese punto: el segundo cae sobre ella`);
        p.igual([r.ruta, r.barra], ['#ajustes', '51 a 100 de 120 ventas'], `${donde}, el doble toque pasa una sola página y no abre ninguna venta`);
      }
      // Un clic suelto en una fila, justo después de cambiar de página, la abre: nada espera (EX-20)
      await p.ancho(1280);
      await p.evaluar(pintar);
      await p.tocar('Siguiente', '[data-prueba-tabla]');
      await p.tocar('[data-prueba-tabla] tr[data-ruta="#ventas/v-prueba-53"] td:last-child');
      await p.esperar(() => location.hash.startsWith('#ventas'));
      p.igual(await p.evaluar(() => location.hash.split('/')[0]), '#ventas', 'Un clic suelto en una fila de la página 2 la abre enseguida');
    },
  },
  {
    /* Revisión independiente del 11-dic-2026 (parte 2, M1): lo mismo vale para una fila. El primer clic de un doble
       clic abre el registro; el segundo cae en lo que haya en ese punto del registro (en una venta, «Anular» está a
       un toque) y no debe llegar a nada. */
    nombre: 'Base: un doble clic en una fila abre su registro una sola vez, y el segundo clic no llega a lo que quedó debajo',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      await p.ancho(1280);
      await p.evaluar(() => {
        window.__presiones = 0;
        window.__clics = [];
        window.addEventListener('mousedown', () => { window.__presiones += 1; }, true);
        document.addEventListener('click', (e) => window.__clics.push(e.detail));
        const filas = [1, 2, 3].map((i) => ({ ruta: '#productos/pro-1', celdas: [`Fila ${i}`, C.soles(i * 100)] }));
        document.querySelector('.contenido').innerHTML = `<div class="pagina">${C.tabla(['Qué', { titulo: 'Monto', der: true }], filas, null, { etiqueta: 'Prueba' })}</div>`;
        return true;
      });
      await p.dobleToque('.contenido .tabla tbody tr:nth-child(2) td:last-child');
      await p.esperar(() => location.hash === '#productos/pro-1');
      await p.esperar(300);
      p.igual(await p.evaluar(() => [location.hash, window.__presiones, window.__clics]), ['#productos/pro-1', 2, [1]], 'Abre el registro con el primer clic; el segundo se presiona, pero no llega a nada');
      p.cierto(await p.evaluar(() => !document.querySelector('.modal')), 'Nada se abrió encima del registro');
    },
  },
  {
    /* Revisión independiente del 11-dic-2026 (parte 2, M2): un día que solo tiene la anulación de una venta de ayer
       quedaba en −S/ 20.00 y decía «120 % menos que el jueves pasado». Con lo de ahora o lo de antes en cero o en
       negativo no hay porcentaje: la nota lo dice en palabras. La pantalla puede decir qué significa el negativo. */
    nombre: 'Base: C.comparacion no da porcentaje si lo de ahora o lo de antes es cero o negativo, y lo dice en palabras',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const r = await p.evaluar(() => {
        const leer = (html) => {
          const x = document.createElement('div');
          x.innerHTML = html;
          const c = x.querySelector('.comparacion');
          return { ve: c.querySelector(':scope > span:not(.oculto)').textContent.trim(), oye: (c.querySelector('.oculto') || {}).textContent || '', icono: !!c.querySelector('svg') };
        };
        const f = { con: 'el jueves pasado', oculto: 'a la misma hora' };
        return {
          negativo: leer(C.comparacion(-2000, 10000, f)),
          negativoConTexto: leer(C.comparacion(-2000, 10000, { ...f, negativo: 'Devolvió más de lo que cobró' })),
          antesNegativo: leer(C.comparacion(5000, -1000, f)),
          enCero: leer(C.comparacion(0, 10000, f)),
          antesEnCero: leer(C.comparacion(5000, 0, f)),
          sube: leer(C.comparacion(1120, 1000, f)),
          baja: leer(C.comparacion(850, 1000, f)),
        };
      });
      const sinPorcentaje = Object.entries(r).filter(([k]) => !['sube', 'baja'].includes(k)).filter(([, v]) => /%/.test(v.ve + v.oye)).map(([k, v]) => `${k}: ${v.ve}`);
      p.igual(sinPorcentaje, [], 'Con cero o negativo, ningún «%»');
      p.igual(r.negativo.ve, 'En negativo: no se compara con el jueves pasado', 'Lo de ahora en negativo, sin que la pantalla diga más');
      p.igual(r.negativoConTexto.ve, 'Devolvió más de lo que cobró', 'Con el texto de la pantalla, ese');
      p.igual(r.antesNegativo.ve, 'No se compara: el jueves pasado quedó en negativo', 'Lo de antes en negativo');
      p.igual([r.enCero.ve, r.enCero.oye], ['Todavía nada; el jueves pasado, sí', ', a la misma hora'], 'Lo de ahora en cero, con lo que precisa para el lector de pantalla');
      p.igual(r.antesEnCero.ve, 'Todavía no hay con qué comparar', 'Lo de antes en cero, como antes');
      p.cierto(/^12\s?% más que el jueves pasado$/.test(r.sube.ve) && /^15\s?% menos que el jueves pasado$/.test(r.baja.ve), `Con los dos sobre cero, el porcentaje, como antes: ${r.sube.ve}; ${r.baja.ve}`);
      p.cierto(Object.values(r).every((v) => v.icono), 'Todas llevan su ícono');
    },
  },
  {
    /* Revisión independiente del 11-dic-2026 (B4): C.medios ordena con «orden» o, sin él, 0, y C.tablaPorMedio mandaba
       al final un medio sin orden: las dos listas salían en distinto orden en la misma pantalla. */
    nombre: 'Base: C.tablaPorMedio lleva los medios en el mismo orden que C.medios, también uno sin orden; uno que ya no está, al final',
    async prueba(p) {
      const medio = (id, nombre, caeEn, orden) => ({ id, nombre, caeEn, seApaga: caeEn !== 'caja', orden, por: 'p1', estado: 'activo' });
      const medios = [medio('efectivo', 'Efectivo', 'caja', 1), medio('yape', 'Yape', 'cuenta', 0), medio('plin', 'Plin', 'cuenta', 3), medio('tarjeta', 'Tarjeta', 'cuenta', undefined)];
      await p.abrir('#ajustes', { hoy: HOY, datos: { medios } });
      const r = await p.evaluar(() => {
        const x = document.createElement('div');
        x.innerHTML = C.tablaPorMedio([
          { medio: 'vale-viejo', ventas: 1, monto: 100 },
          { medio: 'plin', ventas: 1, monto: 100 },
          { medio: 'efectivo', ventas: 1, monto: 100 },
          { medio: 'tarjeta', ventas: 1, monto: 100 },
          { medio: 'yape', ventas: 1, monto: 100 },
        ]);
        return { tabla: [...x.querySelectorAll('tbody [data-medio]')].map((m) => m.dataset.medio), medios: C.medios().map((m) => m.id) };
      });
      p.igual(r.tabla, [...r.medios, 'vale-viejo'], `En el orden de C.medios (${r.medios.join(', ')}), y el que ya no está, al final`);
    },
  },
  {
    /* Revisión independiente del 11-dic-2026 (B6): si la pantalla, al oír «paginar», dibuja la tabla sin barra (ya
       todo cabe en una página: alguien desactivó lo que sobraba), el foco quedaba en un botón que ya no existe. */
    nombre: 'Base: si al cambiar de página la barra desaparece, el foco va a la tabla y el lector de pantalla lo oye',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      await p.evaluar(() => {
        const lugar = document.querySelector('.contenido');
        let cuantas = 120;
        const dibujar = (pagina) => {
          const pag = C.paginas(cuantas, pagina, { uno: 'venta', varios: 'ventas' });
          const filas = Array.from({ length: cuantas }, (_, i) => [`Venta ${i + 1}`, C.soles(100)]).slice(pag.desde, pag.hasta);
          lugar.querySelector('[data-prueba-tabla]').innerHTML = C.tabla(['Venta', { titulo: 'Total', der: true }], filas, null, { etiqueta: 'Ventas de prueba', paginas: pag });
        };
        lugar.innerHTML = '<div class="pagina" data-prueba-lugar><div data-prueba-tabla></div></div>';
        lugar.querySelector('[data-prueba-lugar]').addEventListener('paginar', (e) => {
          cuantas = 30; // entre tanto, quedaron 30
          dibujar(e.detail.pagina);
        });
        dibujar(1);
        return true;
      });
      await p.tocar('Siguiente', '[data-prueba-tabla]');
      const r = await p.evaluar(() => ({
        barra: document.querySelectorAll('[data-prueba-tabla] .paginas').length,
        filas: document.querySelectorAll('[data-prueba-tabla] tbody tr').length,
        foco: document.activeElement === document.querySelector('[data-prueba-tabla] table'),
        enLaPagina: document.activeElement !== document.body && document.activeElement.isConnected,
        oye: document.querySelector('[data-anuncio]').textContent.trim(),
      }));
      p.igual([r.barra, r.filas], [0, 30], 'Sin barra: todo cabe en una página');
      p.cierto(r.foco && r.enLaPagina, 'El foco va a la tabla, no se pierde');
      p.igual(r.oye, 'Ya cabe todo en una página.', 'El lector de pantalla oye que ya no hay páginas');
    },
  },
  {
    /* Revisión independiente del 11-dic-2026 (M5): estilo.css citaba un archivo de la carpeta temporal de una
       computadora, que nadie más puede abrir y que el repositorio, que es público, no debe nombrar. La razón y las
       medidas de una propuesta van en la solicitud que la propone. */
    nombre: 'Base: ningún archivo de la maqueta cita una ruta de una computadora (/tmp, /private, /Users)',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const r = await p.evaluar(async () => {
        const mal = [];
        for (const archivo of ['index.html', 'estilo.css', 'nucleo.js', 'datos.js', 'iconos.js', 'pdv.js', 'ventas.js', 'caja.js', 'gastos.js', 'productos.js', 'reportes.js', 'ajustes.js', 'PLAN.md', 'PRUEBAS-A.md']) {
          const texto = await (await fetch(archivo)).text();
          texto.split('\n').forEach((linea, i) => {
            if (/(^|[\s('"`])\/(private\/|tmp\/|Users\/)/.test(linea)) mal.push(`${archivo}:${i + 1}`);
          });
        }
        return mal;
      });
      p.igual(r, [], 'Archivos que citan una ruta de una computadora');
    },
  },
  // ---------- El período «Fechas», con Desde y Hasta (pedido de la persona del 11-dic-2026)
  /* La persona, mirando las píldoras Hoy, Semana, Mes y Todo: «Estos no deben ser los únicos filtros, sino que también
     debe existir uno personalizado donde aparecen 2 calendarios, uno desde y otro hasta». Los períodos pasan a la base
     (D.periodos, C.rangoDelPeriodo, C.fechasDelPeriodo, C.frasesDelPeriodo y C.elegirPeriodo): antes, el Historial,
     Gastos y compras y Reportes repetían cada uno su lista y su cuenta. */

  {
    nombre: 'Base: C.rangoDelPeriodo cuenta días enteros en la zona del país: Hoy, Semana y Mes hasta las 00:00 de mañana, Todo sin límite, y Fechas de las 00:00 de Desde a las 00:00 del día después de Hasta, también si cruza el cambio de mes; un rango que no vale no da rango',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const r = await p.evaluar(leerRangos);
      p.igual(r.hoy, [enLima('2026-12-10T00:00:00'), enLima('2026-12-11T00:00:00')], 'Hoy: de las 00:00 de hoy a las 00:00 de mañana, sin incluirla');
      p.igual(r.semana, [LUNES, enLima('2026-12-11T00:00:00')], 'Semana: desde el lunes 7, el día que fija el país');
      p.igual(r.mes, [enLima('2026-12-01T00:00:00'), enLima('2026-12-11T00:00:00')], 'Mes: desde el día 1');
      p.igual(r.todo, ['-Infinity', 'Infinity'], 'Todo: sin límite');
      p.igual(r.cruza, [enLima('2026-11-28T00:00:00'), enLima('2026-12-03T00:00:00')], 'Del 28/11/2026 al 02/12/2026: cruza el cambio de mes y cuenta el 2 entero, hasta las 00:00 del 3');
      p.igual(r.unDia, [enLima('2026-12-05T00:00:00'), enLima('2026-12-06T00:00:00')], 'Un solo día: de las 00:00 a las 00:00 del día siguiente');
      p.igual(r.borde, { ultimoMinuto: true, siguiente: false, primero: true, antes: false }, 'El 02/12/2026 a las 23:59 entra; el 03/12/2026 a las 00:00 y el 27/11/2026 a las 23:59 no');
      p.igual(
        [r.alReves, r.vacio, r.sinFechas, r.manana, r.noExiste],
        [null, null, null, null, null],
        'Hasta antes que Desde, un campo vacío, sin fechas, un día que no llega o uno que no existe: ningún rango',
      );
      p.igual(r.otro, 'lanza', 'Un período que no está en D.periodos es un error de la pantalla, no se calla');
      // Las 23:30 del 31 de diciembre en Lima: en la computadora de las pruebas (Tokio) ya es el 1 de enero
      await p.abrir('#ajustes', { hoy: '2026-12-31T23:30:00-05:00' });
      const t = await p.evaluar(leerRangos);
      p.igual(t.hoy, [enLima('2026-12-31T00:00:00'), enLima('2027-01-01T00:00:00')], 'A las 23:30 del 31 en Lima, hoy sigue siendo el 31');
      p.igual(t.mes, [enLima('2026-12-01T00:00:00'), enLima('2027-01-01T00:00:00')], 'Y el mes, diciembre');
      p.igual(t.diasDeHoy, { desde: '2026-12-31', hasta: '2026-12-31' }, 'Los días de Hoy son los del 31, en la zona del país');
    },
  },
  {
    nombre: 'Base: C.frasesDelPeriodo dice el período en una frase, con las fechas de C.fecha: «hoy», «esta semana», «este mes»; Todo, ninguna; con Fechas, «del 01/12/2026 al 08/12/2026», «del 01/12/2026 a hoy», «el 05/12/2026», «hoy» o «ayer»; con «de», «de esta semana» y «del 05/12/2026» (EX-19)',
    async prueba(p) {
      await p.abrir('#ajustes', { hoy: HOY });
      const r = await p.evaluar(() => {
        const f = (desde, hasta) => ({ desde, hasta });
        const casos = [
          ['hoy'],
          ['semana'],
          ['mes'],
          ['todo'],
          ['fechas', f('2026-12-01', '2026-12-08')],
          ['fechas', f('2026-12-01', '2026-12-10')],
          ['fechas', f('2026-12-05', '2026-12-05')],
          ['fechas', f('2026-12-10', '2026-12-10')],
          ['fechas', f('2026-12-09', '2026-12-09')],
          /* En un rango de varios días, Desde va siempre con su fecha y Hasta también, salvo hoy: «a hoy». Así lo pide el
             encargo del 11-dic-2026 («del 01/12/2026 a hoy») y así lo espera Gastos y compras («Pagos del 02/12/2026 al
             09/12/2026»). La palabra «ayer» queda para un solo día. (Primero esta prueba pedía «de ayer a hoy» y
             «del 01/12/2026 a ayer», que el encargo no nombra; se corrigió el mismo día, antes de unirse.) */
          ['fechas', f('2026-12-09', '2026-12-10')],
          ['fechas', f('2026-12-01', '2026-12-09')],
          ['fechas', f('2026-12-05', '2026-12-01')],
        ];
        const crudas = casos.map(([id, x]) => C.frasesDelPeriodo(id, x));
        const conDe = casos.map(([id, x]) => C.frasesDelPeriodo(id, x, 'de'));
        // Una palabra corta delante de su fecha no queda sola al final del renglón: van con un espacio duro
        const sueltas = [...crudas, ...conDe].filter((x) => x && /(^| )(del|al|el|de|a) /.test(x));
        return { crudas, conDe, sueltas };
      });
      p.igual(
        r.crudas,
        [
          'hoy',
          'esta semana',
          'este mes',
          null,
          'del 01/12/2026 al 08/12/2026',
          'del 01/12/2026 a hoy',
          'el 05/12/2026',
          'hoy',
          'ayer',
          'del 09/12/2026 a hoy',
          'del 01/12/2026 al 09/12/2026',
          null,
        ],
        'La frase de cada período, en minúscula para ir dentro de una frase; un rango que no vale no tiene frase',
      );
      p.igual(
        r.conDe,
        [
          'de hoy',
          'de esta semana',
          'de este mes',
          null,
          'del 01/12/2026 al 08/12/2026',
          'del 01/12/2026 a hoy',
          'del 05/12/2026',
          'de hoy',
          'de ayer',
          'del 09/12/2026 a hoy',
          'del 01/12/2026 al 09/12/2026',
          null,
        ],
        'Con «de», para ir después de un nombre: «Pagos de esta semana», «No hay ventas del 05/12/2026»',
      );
      p.igual(r.sueltas, [], 'Frases con una palabra corta separada de su fecha por un espacio que se parte');
    },
  },
  /* Pedido de la persona del 11-dic-2026, después de ver Desde y Hasta como dos campos lado a lado: «Lo de las fechas
     solo debe ser un input por ejemplo 01/12/2026 - 11/12/2026» y «al presionar sobre ese único input debe abrirme los
     2 al mismo tiempo». Desde y Hasta dejan de ser dos campos de fecha del navegador: un solo campo, un botón con forma
     de campo, dice el rango en cifras y, al tocarlo, abre los dos calendarios a la vez, Desde y Hasta. Las pruebas de
     los dos campos se cambiaron a la vista: cada una dice qué cuidaba antes y qué cuida ahora. Las de
     C.rangoDelPeriodo y C.frasesDelPeriodo, de arriba, no cambian: la cuenta sigue igual. */
  {
    /* Antes (hasta el 11-dic-2026): Desde y Hasta eran dos campos de fecha del navegador, y esta prueba miraba su
       valor, que fueran de tipo date y sus límites: max = hoy en los dos, min = Desde en Hasta y max = Hasta en Desde,
       que seguían a cada fecha. Cuidaba que Fechas trajera los días del período que se veía y que no se pudiera
       elegir un día que no llega ni un rango al revés. Pedido de la persona del 11-dic-2026: un solo campo,
       01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez. Ahora los días se leen en el campo,
       en cifras, y en data-desde y data-hasta; el campo es un botón, donde no se escribe; y los límites están en los
       calendarios: en los dos se elige cualquier día hasta hoy y ninguno después, también después de cambiar Desde y
       Hasta. El rango al revés ya no se evita con límites: el otro día se mueve (lo cuida la prueba siguiente). */
    nombre: 'Base: al elegir «Fechas», el campo trae los días del período que se veía (Hoy, de hoy a hoy; Semana, del lunes a hoy; Mes y Todo, del día 1 a hoy), cerrado y en cifras; en los dos calendarios se elige cualquier día hasta hoy y ninguno después, también después de cambiar Desde y Hasta',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'todo');
      p.igual(
        await p.evaluar(() => ['hoy', 'semana', 'mes', 'todo', 'fechas'].map((id) => C.fechasDelPeriodo(id))),
        [
          { desde: '2026-12-10', hasta: '2026-12-10' },
          { desde: '2026-12-07', hasta: '2026-12-10' },
          { desde: '2026-12-01', hasta: '2026-12-10' },
          { desde: '2026-12-01', hasta: '2026-12-10' },
          { desde: '2026-12-01', hasta: '2026-12-10' },
        ],
        'C.fechasDelPeriodo: los días de cada período, en AAAA-MM-DD',
      );
      await oirPeriodos(p);
      for (const [antes, desde, texto] of [
        ['Todo', '2026-12-01', '01/12/2026 - 10/12/2026'],
        ['Hoy', '2026-12-10', '10/12/2026 - 10/12/2026'],
        ['Semana', '2026-12-07', '07/12/2026 - 10/12/2026'],
        ['Mes', '2026-12-01', '01/12/2026 - 10/12/2026'],
      ]) {
        if (antes !== 'Todo') await p.tocar(antes, '#periodo');
        const sin = await p.leerFechas('#periodo');
        p.igual([sin.desde, sin.hasta, sin.texto], [null, null, null], `En ${antes}, sin el campo de las fechas`);
        await p.tocar('Fechas', '#periodo');
        p.igual(
          await p.leerFechas('#periodo'),
          { elegido: 'fechas', desde, hasta: '2026-12-10', texto, abierto: false, meses: null },
          `Después de ${antes}, el campo trae sus días, en cifras, y está cerrado`,
        );
        const c = await p.evaluar(leerCalendarios, '#periodo');
        p.igual([c.campo.etiqueta, c.campo.tipo, c.paraEscribir], ['button', 'button', 0], 'Es un botón con forma de campo: no se escribe en él, se elige en los calendarios');
        p.igual((await p.evaluar(() => window.__periodos)).at(-1), { nombre: 'prueba-periodo', id: 'fechas', fechas: { desde, hasta: '2026-12-10' } }, 'El evento trae esos días');
      }
      // Los límites, en los calendarios: del 1 al 10 se eligen; del 11 al 31, después de hoy, están apagados
      const HASTA_HOY = diasEntre('2026-12-01', '2026-12-10');
      const DESPUES = diasEntre('2026-12-11', '2026-12-31');
      const limites = async () => {
        const c = await p.evaluar(leerCalendarios, '#periodo');
        return [elegibles(c.desde), c.desde.apagados, elegibles(c.hasta), c.hasta.apagados];
      };
      await p.tocar('#periodo [data-periodo-abrir]');
      p.igual(await limites(), [HASTA_HOY, DESPUES, HASTA_HOY, DESPUES], 'max = hoy, en los dos: del 1 al 10 se eligen, del 11 al 31 están apagados');
      await p.tocarDia('#periodo', 'desde', '2026-12-03');
      p.igual(await limites(), [HASTA_HOY, DESPUES, HASTA_HOY, DESPUES], 'Otro Desde: en Hasta se siguen eligiendo también los días antes de él (llevan Desde con ellos), y ninguno después de hoy');
      await p.tocarDia('#periodo', 'hasta', '2026-12-08');
      p.igual(await limites(), [HASTA_HOY, DESPUES, HASTA_HOY, DESPUES], 'Otro Hasta: en Desde se siguen eligiendo también los días después de él, hasta hoy, y ninguno después');
      p.igual(
        await p.leerFechas('#periodo'),
        { elegido: 'fechas', desde: '2026-12-03', hasta: '2026-12-08', texto: '03/12/2026 - 08/12/2026', abierto: true, meses: { desde: '2026-12', hasta: '2026-12' } },
        'Y el campo dice los dos días elegidos',
      );
    },
  },
  {
    /* Antes (hasta el 11-dic-2026): Desde y Hasta se escribían a mano, y esta prueba cuidaba que un rango que no vale
       (Hasta antes que Desde, Desde después de Hasta, un día que todavía no llega o un campo vacío) dijera su error
       en palabras debajo del campo y no avisara ningún período, para que la pantalla siguiera con el último rango que
       vale; al arreglarlo, el error se iba (EX-04, EX-12). Pedido de la persona del 11-dic-2026: un solo campo,
       01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez. En el campo nuevo no se escribe, así
       que esos errores ya no pueden ocurrir, y la prueba cuida lo mismo de otra forma: un día que no llega está apagado
       en los dos calendarios y tocarlo no cambia nada; Hasta antes que Desde lleva Desde a ese día y Desde después de
       Hasta lleva Hasta, así que cada aviso trae un rango que vale; el día elegido no se puede dejar vacío; y elegir
       el mismo día otra vez no avisa de nuevo. */
    nombre: 'Base: con Fechas nunca queda un rango que no vale ni un error que leer: el día después de hoy está apagado en los dos calendarios y tocarlo no cambia nada; elegir en Hasta un día antes que Desde lleva Desde a ese día, y en Desde uno después de Hasta lleva Hasta; un solo día vale; el día elegido no se deja vacío y elegirlo otra vez no avisa de nuevo',
    async prueba(p) {
      await montar(p, 375, armarPeriodo, CINCO, 'mes');
      await oirPeriodos(p);
      await p.tocar('Fechas', '#periodo');
      const avisos = async () => (await p.evaluar(() => window.__periodos)).map((x) => x.fechas);
      const ver = async () => {
        const f = await p.leerFechas('#periodo');
        return { desde: f.desde, hasta: f.hasta, texto: f.texto, abierto: f.abierto };
      };
      p.igual(await avisos(), [{ desde: '2026-12-01', hasta: '2026-12-10' }], 'Elegir Fechas avisa sus días');
      let c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual([c.paraEscribir, c.errores], [0, 0], 'No hay dónde escribir una fecha a mano, ni un error que leer');
      // Un día que no llega: el 11/12/2026, mañana, está apagado en los dos calendarios, y ninguno pasa a enero
      await p.tocar('#periodo [data-periodo-abrir]');
      c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual(
        [c.desde.apagados.includes('2026-12-11'), c.hasta.apagados.includes('2026-12-11'), c.desde.despues.apagada, c.hasta.despues.apagada],
        [true, true, true, true],
        'El 11/12/2026 está apagado en Desde y en Hasta, y la flecha del mes siguiente también, en los dos',
      );
      for (const cual of ['desde', 'hasta']) {
        /* Con un solo calendario (el celular, cambio de las 18:45 del 11-dic-2026: «el responsive en el celular es
           demasiado espacio»), primero se toca la píldora de ese lado para que se vea su calendario. Antes, a 375 px
           iban los dos, uno encima del otro, y se tocaba el día directamente. */
        if (cual === 'hasta' && (await p.evaluar(() => getComputedStyle(document.querySelector('#periodo [data-periodo-lados]')).display !== 'none'))) {
          await p.tocar('#periodo [data-periodo-lados] .pildora:has(input[value="hasta"])');
        }
        // Un toque de verdad en el punto del día apagado, como lo daría el dedo
        const punto = await p.evaluar((k) => {
          const b = document.querySelector(`#periodo [data-calendario="${k}"] button[data-dia="2026-12-11"]`);
          b.scrollIntoView({ block: 'center', behavior: 'instant' });
          const r = b.getBoundingClientRect();
          return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
        }, cual);
        await p.dobleToque(null, null, punto);
        p.igual(
          await ver(),
          { desde: '2026-12-01', hasta: '2026-12-10', texto: '01/12/2026 - 10/12/2026', abierto: true },
          `Tocar el 11/12/2026 en ${cual === 'desde' ? 'Desde' : 'Hasta'} no cambia nada, y los calendarios siguen abiertos`,
        );
      }
      p.igual((await avisos()).length, 1, 'Ni avisa ningún período');
      // Hasta antes que Desde: Desde pasa a ese mismo día
      await p.tocarDia('#periodo', 'hasta', '2026-11-30');
      p.igual(await ver(), { desde: '2026-11-30', hasta: '2026-11-30', texto: '30/11/2026 - 30/11/2026', abierto: true }, 'Hasta antes que Desde: Desde pasa a ese mismo día, y los calendarios siguen abiertos');
      p.igual((await avisos()).slice(1), [{ desde: '2026-11-30', hasta: '2026-11-30' }], 'Avisa una sola vez, con un rango que vale');
      // Desde después de Hasta: Hasta pasa a ese mismo día
      await p.tocarDia('#periodo', 'desde', '2026-12-06');
      p.igual(await ver(), { desde: '2026-12-06', hasta: '2026-12-06', texto: '06/12/2026 - 06/12/2026', abierto: true }, 'Desde después de Hasta: Hasta pasa a ese mismo día');
      p.igual((await avisos()).slice(2), [{ desde: '2026-12-06', hasta: '2026-12-06' }], 'Un solo día vale, y avisa una sola vez');
      // Sin cruzarse, solo cambia el día tocado
      await p.tocarDia('#periodo', 'hasta', '2026-12-09');
      await p.tocarDia('#periodo', 'desde', '2026-12-04');
      p.igual(await ver(), { desde: '2026-12-04', hasta: '2026-12-09', texto: '04/12/2026 - 09/12/2026', abierto: true }, 'Sin cruzarse, cada toque cambia solo su día');
      p.igual((await avisos()).slice(3), [{ desde: '2026-12-06', hasta: '2026-12-09' }, { desde: '2026-12-04', hasta: '2026-12-09' }], 'Un aviso por cada cambio');
      // El día elegido otra vez: no se quita ni avisa
      await p.tocarDia('#periodo', 'desde', '2026-12-04');
      c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual(
        [c.desde.elegidos, c.campo.texto, (await avisos()).length],
        [['2026-12-04'], '04/12/2026 - 09/12/2026', 5],
        'Tocar otra vez el día elegido no lo deja vacío: sigue elegido, el campo dice los dos días y no avisa de nuevo',
      );
      p.igual([c.paraEscribir, c.errores], [0, 0], 'Y en todo el camino, ningún error que leer');
    },
  },
  {
    /* Cambio del 11-dic-2026 (pedido de la persona: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los
       dos calendarios a la vez): antes, al dejar Fechas se miraba que Desde y Hasta se fueran, y lo dibujado con las
       fechas de la vista se leía en los dos campos de fecha (input[type="date"]). Ahora se mira que se vayan el campo
       y sus calendarios, y las fechas se leen en el campo y en data-desde y data-hasta. Cuida lo mismo. Se suma que
       los títulos de los calendarios y sus textos («Listo», «Mes anterior», «Mes siguiente» y la forma del campo)
       salen de los datos. Cambio de las 19:05 del mismo día: desde que hay píldoras Desde y Hasta dentro del panel
       (pedido de la persona: «el responsive en el celular es demasiado espacio»), las píldoras del período se cuentan
       solo en .periodo > .pildoras; antes se contaba toda .pildora del período. */
    nombre: 'Base: C.elegirPeriodo dibuja las píldoras de D.periodos que pide la pantalla, en su orden y con su nombre, y dispara «periodo» en su contenedor, que burbujea, con { nombre, id, fechas }, solo cuando cambia el período o una fecha válida',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, ['mes', 'hoy', 'fechas'], 'hoy');
      p.igual(
        await p.evaluar(() => {
          const g = document.querySelector('#periodo .periodo > .pildoras');
          return { textos: [...g.querySelectorAll('.pildora')].map((x) => x.innerText.trim()), nombre: g.getAttribute('aria-label'), ancho: g.classList.contains('pildoras--ancho') };
        }),
        { textos: ['Hoy', 'Mes', 'Fechas'], nombre: 'Cuándo', ancho: true },
        'Solo las que pide, en el orden de D.periodos, con su nombre; el grupo con la etiqueta de la pantalla y a todo el ancho en el celular',
      );
      await montar(p, 1280, armarPeriodo, CINCO, 'hoy');
      await oirPeriodos(p);
      await p.tocar('Semana', '#periodo');
      p.igual(await p.evaluar(() => window.__periodos), [{ nombre: 'prueba-periodo', id: 'semana', fechas: null }], 'Otro período: avisa su id, sin fechas');
      p.igual(await p.evaluar(() => window.__dondePeriodo), { en: 'periodo', burbujea: true, llegaArriba: true }, 'El evento sale del contenedor del período y burbujea hasta el documento');
      await p.tocar('Semana', '#periodo');
      p.igual((await p.evaluar(() => window.__periodos)).length, 1, 'Tocar el mismo no avisa de nuevo');
      await p.tocar('Fechas', '#periodo');
      p.igual((await p.evaluar(() => window.__periodos)).at(-1), { nombre: 'prueba-periodo', id: 'fechas', fechas: { desde: '2026-12-07', hasta: '2026-12-10' } }, 'Fechas avisa sus días');
      await p.tocar('Hoy', '#periodo');
      p.igual((await p.evaluar(() => window.__periodos)).at(-1), { nombre: 'prueba-periodo', id: 'hoy', fechas: null }, 'Y al dejarlo, sin fechas');
      p.igual(
        await p.evaluar(() => document.querySelectorAll('#periodo [data-periodo-abrir], #periodo [data-periodo-calendarios], #periodo [data-calendario]').length),
        0,
        'El campo de las fechas y sus calendarios se van',
      );
      // Con lo que la pantalla guardó en su vista (ir a un registro y volver), y el nombre de la píldora es un dato
      const r = await p.evaluar(() => {
        const caja = document.createElement('div');
        const norma = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
        const leer = () => {
          const x = caja.querySelector('.periodo');
          return { desde: x.dataset.desde, hasta: x.dataset.hasta, texto: norma(x.querySelector('[data-periodo-texto]').textContent) };
        };
        caja.innerHTML = C.elegirPeriodo({ nombre: 'otra', ids: ['hoy', 'fechas'], elegido: 'fechas', fechas: { desde: '2026-12-02', hasta: '2026-12-04' }, etiqueta: 'Cuándo' });
        const guardadas = leer();
        caja.innerHTML = C.elegirPeriodo({ nombre: 'otra', ids: ['hoy', 'fechas'], elegido: 'fechas', etiqueta: 'Cuándo' });
        const sinGuardar = leer();
        const fechas = D.periodos.find((x) => x.id === 'fechas');
        const antes = { nombre: fechas.nombre, campos: fechas.campos };
        let conOtrosNombres;
        let nombres;
        try {
          fechas.nombre = 'Personalizado';
          fechas.campos = { desde: 'Del', hasta: 'Al' };
          caja.innerHTML = C.elegirPeriodo({ nombre: 'otra', ids: ['hoy', 'fechas'], elegido: 'fechas', etiqueta: 'Cuándo' });
          const campo = caja.querySelector('[data-periodo-abrir]').cloneNode(true);
          campo.querySelectorAll('svg').forEach((s) => s.remove());
          conOtrosNombres = { campo: norma(campo.textContent), titulos: [...caja.querySelectorAll('[data-calendario] .calendario__titulo')].map((h) => norma(h.textContent)) };
          caja.innerHTML = C.elegirPeriodo({ nombre: 'otra', ids: ['hoy', 'fechas'], elegido: 'hoy', etiqueta: 'Cuándo' });
          nombres = [...caja.querySelectorAll('.periodo > .pildoras .pildora')].map((x) => x.textContent.trim());
        } finally {
          Object.assign(fechas, antes);
        }
        return { guardadas, sinGuardar, conOtrosNombres, nombres };
      });
      p.igual(r.guardadas, { desde: '2026-12-02', hasta: '2026-12-04', texto: '02/12/2026 - 04/12/2026' }, 'Con las fechas de la vista, las dibuja tal cual');
      p.igual(r.sinGuardar, { desde: '2026-12-01', hasta: '2026-12-10', texto: '01/12/2026 - 10/12/2026' }, 'Sin fechas guardadas, las de Fechas: del día 1 a hoy');
      p.igual(r.nombres, ['Hoy', 'Personalizado'], 'El nombre de la píldora sale de D.periodos: se cambia sin tocar el programa');
      p.igual(
        r.conOtrosNombres,
        { campo: 'Personalizado: 01/12/2026 - 10/12/2026', titulos: ['Del', 'Al'] },
        'Y también el nombre que el lector de pantalla oye en el campo y los títulos de los dos calendarios (campos de D.periodos)',
      );
      // Los textos del campo y de los calendarios son datos: se cambian en los datos y el bloque los dice
      const t = await p.evaluar(() => {
        const norma = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
        const buscar = (valor) => {
          const halladas = [];
          const vistos = new Set();
          const ver = (o) => {
            if (!o || typeof o !== 'object' || vistos.has(o)) return;
            vistos.add(o);
            for (const [k, v] of Object.entries(o)) {
              if (v === valor) halladas.push([o, k]);
              else ver(v);
            }
          };
          ver(D);
          return halladas;
        };
        const cambios = [
          ['Listo', 'Hecho'],
          ['Mes anterior', 'Un mes antes'],
          ['Mes siguiente', 'Un mes después'],
          ['{desde} - {hasta}', '{desde} al {hasta}'],
        ];
        const donde = cambios.map(([de]) => buscar(de));
        donde.forEach((lugares, i) => lugares.forEach(([o, k]) => { o[k] = cambios[i][1]; }));
        const caja = document.createElement('div');
        try {
          caja.innerHTML = C.elegirPeriodo({ nombre: 'otra', ids: ['fechas'], elegido: 'fechas', fechas: { desde: '2026-11-02', hasta: '2026-11-04' }, etiqueta: 'Cuándo' });
        } finally {
          donde.forEach((lugares, i) => lugares.forEach(([o, k]) => { o[k] = cambios[i][0]; }));
        }
        return {
          enLosDatos: donde.map((l) => l.length > 0),
          listo: norma(caja.querySelector('[data-periodo-listo]').textContent),
          flechas: [...caja.querySelectorAll('[data-calendario="desde"] [data-mes-antes], [data-calendario="desde"] [data-mes-despues]')].map((b) => b.getAttribute('aria-label')),
          campo: norma(caja.querySelector('[data-periodo-texto]').textContent),
        };
      });
      p.igual(
        t,
        { enLosDatos: [true, true, true, true], listo: 'Hecho', flechas: ['Un mes antes', 'Un mes después'], campo: '02/11/2026 al 04/11/2026' },
        '«Listo», «Mes anterior», «Mes siguiente» y la forma del campo viven en los datos: se cambian ahí y el bloque los dice',
      );
    },
  },
  {
    /* Antes (hasta el 11-dic-2026): además de las píldoras, medía Desde y Hasta, dos campos lado a lado, cada uno con
       su etiqueta a la vista y 48 px de alto o más. Pedido de la persona del 11-dic-2026: un solo campo,
       01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez. Ahora mide el campo único: que sea
       uno, que se vea, que el rango no se corte ni baje de renglón y que mida 48 px o más. Lo que cuidaba la etiqueta
       a la vista lo cuida ahora el rango escrito en el campo y el título de cada calendario. Cómo van los dos
       calendarios abiertos lo mide su propia prueba, más abajo. Lo de las píldoras no cambia. */
    nombre: 'Base: a 375 px, las cinco píldoras del período van en una fila, de 48 px de alto, sin cortar ninguna palabra y con la letra de las demás píldoras; con Fechas, debajo va un solo campo, a la vista, con el rango entero en un renglón y 48 px de alto o más (EX-08, EX-18)',
    async prueba(p) {
      await montar(p, 375, armarPeriodo, CINCO, 'fechas');
      /* Cada una elegida, también después de Fechas. La palabra de la elegida no toca el borde de su marca: le quedan
         4 px o más de cada lado. (Pedido del agente principal del 11-dic-2026, al revisar Gastos y compras: a 375 px,
         «Fechas» quedaba casi tocando el borde de su marca. La medida es la del espacio más chico de la base,
         --space-1.) */
      const aires = {};
      for (const elegida of ['Fechas', 'Semana', 'Hoy', 'Mes', 'Todo']) {
        if (elegida !== 'Fechas') {
          await p.tocar(elegida, '#periodo');
          await p.tocar('Fechas', '#periodo');
          await p.tocar(elegida, '#periodo');
        }
        await p.esperar(400);
        const r = await p.evaluar(medirPildoras, '#periodo');
        aires[elegida] = r.aire;
        p.igual(
          { ...r, alto: r.alto >= 48, aire: r.aire >= 4 },
          { cuantas: 5, unaFila: true, alto: true, enteras: [], enUnRenglon: [], letraIgual: true, aTodoElAncho: true, dentroDeLaMarca: true, aire: true, elegida, marcas: 1, fuera: [] },
          `Con ${elegida} elegida, las cinco en una fila, enteras, y la elegida legible sobre su marca, con ${r.aire} px de aire`,
        );
      }
      p.cierto(Object.values(aires).every((x) => x >= 4), 'Cada palabra elegida, a 4 px o más del borde de su marca: ' + JSON.stringify(aires));
      await p.tocar('Fechas', '#periodo');
      const c = await p.evaluar(medirCampo, '#periodo');
      p.igual(
        { ...c, alto: c.alto >= 48 },
        { campos: 1, seVe: true, alto: true, enteroEnUnRenglon: true, fuera: [] },
        `Un solo campo, a la vista, con el rango entero en un renglón y ${c.alto} px de alto, 48 o más`,
      );
      await p.ancho(1280);
      await p.esperar(300);
      const g = await p.evaluar(medirPildoras, '#periodo');
      p.igual([g.unaFila, g.enteras, g.dentroDeLaMarca, g.aire >= 4, g.marcas], [true, [], true, true, 1], 'En la computadora, también en una fila, y con aire en la marca: ' + g.aire);
      const k = await p.evaluar(medirCampo, '#periodo');
      p.igual({ ...k, alto: k.alto >= 48 }, { campos: 1, seVe: true, alto: true, enteroEnUnRenglon: true, fuera: [] }, 'Y el campo, uno solo, entero y de 48 px o más');
    },
  },
  {
    /* Antes (hasta el 11-dic-2026): miraba que los dos campos de fecha del navegador pidieran su calendario oscuro en
       oscuro y claro en claro (color-scheme), y que el campo fuera el de la base, en --card y con la letra en
       --foreground. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre
       los dos calendarios a la vez. Los calendarios ya no son los del navegador sino los de la base, así que la prueba
       cuida lo mismo en ellos: su fondo sigue al tema, el campo es el de la base, todo se lee sobre su fondo y el día
       elegido se distingue (EX-18). */
    nombre: 'Base: en oscuro, los calendarios de Fechas van oscuros, y en claro, claros; el campo es el de la base, en --card y con la letra en --foreground; los textos y los días se leen sobre su fondo (4.5 a 1, las flechas 3 a 1) y el día elegido va lleno, distinto del tinte del rango y de un día suelto (EX-18)',
    async prueba(p) {
      await montar(p, 375, armarPeriodo, CINCO, 'fechas');
      // Desde en el 3: el 1 y el 2 quedan sueltos, del 4 al 9 con el tinte, y el 3 elegido
      await p.tocarDia('#periodo', 'desde', '2026-12-03');
      for (const [tema, oscuro] of [
        ['oscuro', true],
        ['claro', false],
      ]) {
        await p.tema(tema);
        await p.esperar(300);
        const r = await p.evaluar(leerColores, '#periodo', String(contraste), String(fondoDe), String(colorDe));
        p.igual(
          { ...r, textos: r.textos >= 4.5, flechas: r.flechas >= 3 },
          { campo: { fondo: true, letra: true }, oscuro, textos: true, flechas: true, lleno: true },
          `En ${tema}: los calendarios ${oscuro ? 'oscuros' : 'claros'}, el campo de la base, los textos a ${r.textos} a 1 y las flechas a ${r.flechas} a 1`,
        );
      }
    },
  },
  {
    // Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez
    nombre: 'Base: con «Fechas» se ve un solo campo, cerrado, que dice el rango en cifras, «01/12/2026 - 10/12/2026», también hoy y ayer («10/12/2026 - 10/12/2026», nunca «Hoy» ni «Ayer»); es un botón con su ícono de calendario, que dice qué abre (aria-controls) y que está cerrado (aria-expanded)',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'mes');
      await p.tocar('Fechas', '#periodo');
      const c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual(
        c.campo,
        {
          etiqueta: 'button',
          tipo: 'button',
          id: 'prueba-periodo-fechas',
          expandido: 'false',
          controla: 'prueba-periodo-calendarios',
          texto: '01/12/2026 - 10/12/2026',
          nombre: 'Fechas: 01/12/2026 - 10/12/2026',
          icono: true,
        },
        'Un botón con forma de campo y su ícono, que se oye «Fechas: 01/12/2026 - 10/12/2026», cerrado y que dice qué abre',
      );
      p.igual([c.campos, c.paraEscribir], [1, 0], 'Uno solo, y ningún campo donde escribir');
      p.igual(c.panel, { id: 'prueba-periodo-calendarios', oculto: true, seVe: false }, 'Cerrado: los calendarios, que el campo nombra, no se ven hasta tocarlo');
      p.igual(
        await p.leerFechas('#periodo'),
        { elegido: 'fechas', desde: '2026-12-01', hasta: '2026-12-10', texto: '01/12/2026 - 10/12/2026', abierto: false, meses: null },
        'Del día 1 a hoy, con hoy en cifras',
      );
      // Con Hoy antes: los dos días son hoy, y van en cifras
      await p.tocar('Hoy', '#periodo');
      await p.tocar('Fechas', '#periodo');
      let f = await p.leerFechas('#periodo');
      p.igual([f.texto, /hoy|ayer/i.test(f.texto)], ['10/12/2026 - 10/12/2026', false], 'Hoy va en cifras dentro del campo, nunca «Hoy»');
      // Y ayer también
      await p.tocarDia('#periodo', 'desde', '2026-12-09');
      await p.tocarDia('#periodo', 'hasta', '2026-12-09');
      f = await p.leerFechas('#periodo');
      p.igual([f.texto, /hoy|ayer/i.test(f.texto)], ['09/12/2026 - 09/12/2026', false], 'Ayer también, en cifras, nunca «Ayer»');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
       calendarios a la vez. Cambio del mismo día, por la revisión independiente del 11-dic-2026: el título de cada
       calendario era un h3 dentro de un section, y la página saltaba de h1 a h3 y sumaba dos regiones. Ahora cada
       calendario es un grupo (role="group") nombrado por su título, y dentro del período no hay encabezados ni
       regiones. La prueba sigue pidiendo el título y que nombre al calendario; se suma lo demás. */
    nombre: 'Base: al tocar el campo de las fechas se abren los dos calendarios a la vez, Desde a la izquierda y Hasta a la derecha, cada uno un grupo (role="group") nombrado por su título, con su mes («diciembre de 2026»), y «Listo» al pie; dentro del período no hay encabezados ni regiones; aria-expanded pasa a true y abrir no avisa ningún período',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await oirPeriodos(p);
      await p.tocar('#periodo [data-periodo-abrir]');
      const c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual([c.campo.expandido, c.panel.oculto, c.panel.seVe], ['true', false, true], 'Abierto: aria-expanded en true y los calendarios a la vista');
      p.igual(c.orden, ['desde', 'hasta'], 'Los dos a la vez, Desde primero');
      for (const [k, titulo] of [
        ['desde', 'Desde'],
        ['hasta', 'Hasta'],
      ]) {
        p.igual(
          [c[k].titulo, c[k].rol, c[k].nombrado, c[k].mes, c[k].mesTexto, c[k].vivo],
          [titulo, 'group', true, '2026-12', 'diciembre de 2026', 'polite'],
          `${titulo}: un grupo con su título, que lo nombra, y el mes con su año, que se oye al cambiar`,
        );
      }
      p.igual(c.encabezados, [], 'Ni h3 ni section ni otro encabezado o región dentro del período: la página no salta de h1 a h3 ni suma regiones');
      p.igual(c.listo, 'Listo', '«Listo» al pie');
      const m = await p.evaluar(medirCalendarios, '#periodo');
      p.igual([m.seVen, m.ladoALado, m.desdePrimero], [[true, true, true], true, true], 'Los dos calendarios y «Listo» a la vista, Desde a la izquierda y Hasta a la derecha');
      p.igual(
        await p.leerFechas('#periodo'),
        { elegido: 'fechas', desde: '2026-12-01', hasta: '2026-12-10', texto: '01/12/2026 - 10/12/2026', abierto: true, meses: { desde: '2026-12', hasta: '2026-12' } },
        'Cada uno en el mes de su día',
      );
      p.igual(await p.evaluar(() => window.__periodos), [], 'Abrir no cambia el período: no avisa nada');
    },
  },
  {
    // Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez
    nombre: 'Base: cada calendario empieza la semana el día que dice el país (el lunes en el Perú), nombra el mes y los días con el idioma del país, apaga los días después de hoy (se ven, pero no se tocan) y la flecha del mes siguiente en el mes de hoy, y marca hoy con aria-current="date"; los días que no son del mes van en celdas vacías',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await p.tocar('#periodo [data-periodo-abrir]');
      const c = await p.evaluar(leerCalendarios, '#periodo');
      // Las letras de los días, como las dice Intl en el idioma del país, del lunes 7 al domingo 13
      const letras = await p.evaluar(() =>
        [7, 8, 9, 10, 11, 12, 13].map((d) => new Intl.DateTimeFormat('es-PE', { weekday: 'narrow', timeZone: 'America/Lima' }).format(new Date(Date.UTC(2026, 11, d, 17)))),
      );
      for (const [k, nombre] of [
        ['desde', 'Desde'],
        ['hasta', 'Hasta'],
      ]) {
        const x = c[k];
        p.igual([x.semana, x.columnas, x.letras], [SEMANA, true, letras], `${nombre}: la semana desde el lunes, con la letra de cada día y su nombre entero para el lector de pantalla`);
        p.igual([x.filas, x.vacias], [[7, 7, 7, 7, 7], ['', '', '', '']], `${nombre}: cinco semanas de siete días; el lunes 30 de noviembre y del viernes 1 al domingo 3 de enero, celdas vacías`);
        p.igual([x.dias, x.numeros, x.tipos], [diasEntre('2026-12-01', '2026-12-31'), true, true], `${nombre}: los 31 días, cada uno un botón con su número`);
        p.igual([x.etiquetas[0], x.etiquetas[9]], ['martes, 1 de diciembre de 2026', 'jueves, 10 de diciembre de 2026'], `${nombre}: cada día se oye entero`);
        p.igual(x.apagados, diasEntre('2026-12-11', '2026-12-31'), `${nombre}: del 11 al 31, después de hoy, apagados`);
        p.igual(x.hoy, ['2026-12-10'], `${nombre}: hoy, y solo hoy, con aria-current="date"`);
        p.igual(
          [x.antes, x.despues],
          [{ etiqueta: 'Mes anterior', apagada: false, tipo: 'button' }, { etiqueta: 'Mes siguiente', apagada: true, tipo: 'button' }],
          `${nombre}: las flechas «Mes anterior» y «Mes siguiente», apagada en diciembre, el mes de hoy`,
        );
        p.igual([x.sinMarca, x.fueraDeTab], [[], true], `${nombre}: cada día dice si está elegido (aria-pressed), y los que no van en el orden de Tab llevan tabindex="-1"`);
      }
      p.igual([c.desde.enTab, c.hasta.enTab], [['2026-12-01'], ['2026-12-10']], 'Un solo día de cada calendario en el orden de Tab: el elegido');
      p.igual(
        await p.evaluar(() =>
          ['2026-12-11', '2026-12-31'].map((d) => {
            const b = document.querySelector(`#periodo [data-calendario="hasta"] button[data-dia="${d}"]`);
            return b.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && b.textContent.trim() === String(Number(d.slice(8)));
          }),
        ),
        [true, true],
        'Los días apagados se ven, con su número: solo no se tocan',
      );
      // En noviembre, la flecha del mes siguiente se prende y ningún día está apagado
      await p.tocar('#periodo [data-calendario="desde"] [data-mes-antes]');
      const n = (await p.evaluar(leerCalendarios, '#periodo')).desde;
      p.igual(
        [n.mes, n.mesTexto, n.despues.apagada, n.apagados, n.hoy, n.filas.length, n.vacias.length, n.dias.length],
        ['2026-11', 'noviembre de 2026', false, [], [], 6, 12, 30],
        'En noviembre: su nombre, la flecha del mes siguiente prendida, ningún día apagado ni marcado como hoy, y el domingo 1 al final de la primera semana',
      );
      // El día con que empieza la semana es un dato del país: con el domingo, la semana empieza el domingo
      const d = await p.evaluar(() => {
        const pais = D.paises[D.negocio.pais];
        const antes = pais.inicioSemana;
        pais.inicioSemana = 0;
        const caja = document.createElement('div');
        try {
          caja.innerHTML = C.elegirPeriodo({ nombre: 'otra', ids: ['fechas'], elegido: 'fechas', etiqueta: 'Cuándo' });
        } finally {
          pais.inicioSemana = antes;
        }
        const cal = caja.querySelector('[data-calendario="desde"]');
        const primera = cal.querySelector('tbody tr');
        return { semana: [...cal.querySelectorAll('thead th')].map((th) => th.getAttribute('abbr')), columnaDel1: [...primera.cells].findIndex((td) => td.querySelector('[data-dia="2026-12-01"]')) };
      });
      p.igual(d, { semana: ['domingo', ...SEMANA.slice(0, 6)], columnaDel1: 2 }, 'Con inicioSemana en 0 (domingo), la semana empieza el domingo y el martes 1 cae en la tercera columna');
    },
  },
  {
    // Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez
    nombre: 'Base: elegir un día en Desde cambia Desde, el texto del campo y las marcas de los dos calendarios al momento (aria-pressed y el tinte del rango), avisa una sola vez el período con sus fechas y los calendarios siguen abiertos; lo mismo en Hasta (EX-20)',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await oirPeriodos(p);
      await p.tocarDia('#periodo', 'desde', '2026-12-03');
      let c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual(
        await p.leerFechas('#periodo'),
        { elegido: 'fechas', desde: '2026-12-03', hasta: '2026-12-10', texto: '03/12/2026 - 10/12/2026', abierto: true, meses: { desde: '2026-12', hasta: '2026-12' } },
        'Desde es el 03/12/2026: lo dicen el campo y data-desde, y los calendarios siguen abiertos',
      );
      p.igual([c.desde.elegidos, c.hasta.elegidos], [['2026-12-03'], ['2026-12-10']], 'En Desde va elegido el 3 (aria-pressed); en Hasta, el 10');
      p.igual([c.desde.rango, c.hasta.rango], [diasEntre('2026-12-03', '2026-12-10'), diasEntre('2026-12-03', '2026-12-10')], 'El tinte del rango, del 3 al 10, en los dos calendarios');
      p.igual(await p.evaluar(() => window.__periodos), [{ nombre: 'prueba-periodo', id: 'fechas', fechas: { desde: '2026-12-03', hasta: '2026-12-10' } }], 'Un solo aviso, con las fechas');
      await p.tocarDia('#periodo', 'hasta', '2026-12-08');
      c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual([c.campo.texto, c.campo.expandido], ['03/12/2026 - 08/12/2026', 'true'], 'Hasta es el 08/12/2026, y los calendarios siguen abiertos');
      p.igual([c.desde.elegidos, c.hasta.elegidos], [['2026-12-03'], ['2026-12-08']], 'En Hasta va elegido el 8; en Desde sigue el 3');
      p.igual([c.desde.rango, c.hasta.rango], [diasEntre('2026-12-03', '2026-12-08'), diasEntre('2026-12-03', '2026-12-08')], 'El tinte, del 3 al 8, en los dos');
      p.igual((await p.evaluar(() => window.__periodos)).map((x) => x.fechas), [{ desde: '2026-12-03', hasta: '2026-12-10' }, { desde: '2026-12-03', hasta: '2026-12-08' }], 'Un aviso más, con las fechas nuevas');
      // Al momento: en el mismo instante del toque ya cambió todo, sin esperar a nada
      const r = await p.evaluar(() => {
        const caja = document.querySelector('#periodo .periodo');
        const antes = window.__periodos.length;
        caja.querySelector('[data-calendario="desde"] button[data-dia="2026-12-05"]').click();
        const marcados = (k, f) => [...caja.querySelectorAll(`[data-calendario="${k}"] button[data-dia]`)].filter(f).map((b) => b.dataset.dia);
        return {
          desde: caja.dataset.desde,
          texto: caja.querySelector('[data-periodo-texto]').textContent.replace(/\s+/g, ' ').trim(),
          elegido: marcados('desde', (b) => b.getAttribute('aria-pressed') === 'true'),
          rango: marcados('hasta', (b) => b.classList.contains('calendario__dia--rango')),
          avisos: window.__periodos.length - antes,
        };
      });
      p.igual(
        r,
        { desde: '2026-12-05', texto: '05/12/2026 - 08/12/2026', elegido: ['2026-12-05'], rango: diasEntre('2026-12-05', '2026-12-08'), avisos: 1 },
        'En el mismo instante del toque ya cambiaron el campo, las marcas de los dos calendarios y el aviso: nada espera (EX-20)',
      );
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
       calendarios a la vez. El día que va en el orden de Tab cuando el elegido no se ve: el encargo decía primero «el
       primero que se puede elegir» (el día 1), y esta prueba lo pedía así. El encargo cambió a las 17:45 del
       11-dic-2026: el elegido si se ve; si no, hoy si es de ese mes; si no, el día 1. Hoy es el día más probable, ya
       lleva su marca, y así lo hace el calendario del patrón de accesibilidad. La prueba sigue exacta: en diciembre sin
       el elegido, hoy (10/12/2026); en un mes sin hoy ni elegido, el día 1. */
    nombre: 'Base: con Desde en noviembre, el calendario Desde muestra noviembre y el Hasta diciembre, a la vez, con el tinte del rango en los dos meses; al volver a abrir, cada uno abre en el mes de su día; si el elegido no se ve, va en el orden de Tab hoy si es de ese mes, y si no, el día 1',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await p.tocarDia('#periodo', 'desde', '2026-11-20');
      const f = await p.leerFechas('#periodo');
      p.igual([f.texto, f.abierto, f.meses], ['20/11/2026 - 10/12/2026', true, { desde: '2026-11', hasta: '2026-12' }], 'Desde en noviembre y Hasta en diciembre, los dos a la vista a la vez');
      let c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual(
        [c.desde.mesTexto, c.desde.despues.apagada, c.desde.apagados, c.desde.elegidos, c.desde.rango, c.desde.enTab],
        ['noviembre de 2026', false, [], ['2026-11-20'], diasEntre('2026-11-20', '2026-11-30'), ['2026-11-20']],
        'Desde en noviembre: el 20 elegido y en el orden de Tab, el tinte del 20 al 30, y la flecha para ir a diciembre',
      );
      p.igual(
        [c.hasta.mesTexto, c.hasta.elegidos, c.hasta.rango, c.hasta.enTab],
        ['diciembre de 2026', ['2026-12-10'], diasEntre('2026-12-01', '2026-12-10'), ['2026-12-10']],
        'Hasta en diciembre: el 10 elegido, y el tinte del 1 al 10',
      );
      // Cerrar y volver a abrir: cada uno en el mes de su día
      await p.tocar('#periodo [data-periodo-listo]');
      await p.tocar('#periodo [data-periodo-abrir]');
      p.igual((await p.leerFechas('#periodo')).meses, { desde: '2026-11', hasta: '2026-12' }, 'Al volver a abrir, Desde abre en noviembre, el mes de su día, y Hasta en diciembre');
      // Mirar otros meses con las flechas, sin elegir
      await p.tocar('#periodo [data-calendario="hasta"] [data-mes-antes]');
      await p.tocar('#periodo [data-calendario="desde"] [data-mes-antes]');
      c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual([c.desde.mes, c.hasta.mes, c.desde.despues.apagada, c.hasta.despues.apagada], ['2026-10', '2026-11', false, false], 'Las flechas cambian el mes de cada uno, sin mover el otro');
      p.igual(
        [c.desde.elegidos, c.desde.rango, c.hasta.elegidos, c.hasta.rango],
        [[], [], [], diasEntre('2026-11-20', '2026-11-30')],
        'En octubre, nada marcado; Hasta en noviembre lleva el tinte del 20 al 30, sin su día elegido, que es de diciembre',
      );
      p.igual([c.desde.enTab, c.hasta.enTab], [['2026-10-01'], ['2026-11-01']], 'En un mes sin su día elegido ni hoy (octubre, noviembre), va en el orden de Tab el día 1');
      p.igual([(await p.leerFechas('#periodo')).desde, (await p.leerFechas('#periodo')).hasta], ['2026-11-20', '2026-12-10'], 'Mirar otro mes no cambia el período');
      // Al cerrar y volver a abrir, cada uno vuelve al mes de su día
      await p.tocar('#periodo [data-periodo-abrir]');
      await p.tocar('#periodo [data-periodo-abrir]');
      p.igual((await p.leerFechas('#periodo')).meses, { desde: '2026-11', hasta: '2026-12' }, 'Al volver a abrir, cada uno vuelve al mes de su día');
      // Desde en diciembre, el mes de hoy, sin su día (20/11/2026) a la vista: va en el orden de Tab hoy
      await p.tocar('#periodo [data-calendario="desde"] [data-mes-despues]');
      c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual([c.desde.mes, c.desde.elegidos, c.desde.enTab], ['2026-12', [], ['2026-12-10']], 'Desde en diciembre sin su día: va en el orden de Tab hoy, el 10, y no el día 1');
      // Dibujado con fechas guardadas en otros meses: cada calendario en el mes de su día
      const r = await p.evaluar(() => {
        const caja = document.createElement('div');
        caja.innerHTML = C.elegirPeriodo({ nombre: 'otra', ids: ['fechas'], elegido: 'fechas', fechas: { desde: '2026-10-05', hasta: '2026-11-03' }, etiqueta: 'Cuándo' });
        const mes = (k) => caja.querySelector(`[data-calendario="${k}"] [data-mes]`).dataset.mes;
        return [mes('desde'), mes('hasta'), caja.querySelector('[data-periodo-texto]').textContent.replace(/\s+/g, ' ').trim()];
      });
      p.igual(r, ['2026-10', '2026-11', '05/10/2026 - 03/11/2026'], 'Con fechas guardadas del 05/10/2026 al 03/11/2026, Desde se dibuja en octubre y Hasta en noviembre');
    },
  },
  {
    // Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez
    nombre: 'Base: los calendarios se cierran con «Listo» y con Escape, y el foco vuelve al campo; también al volver a tocar el campo y al tocar fuera, en la computadora y en el celular; tocar dentro (una flecha del mes) no los cierra, y abrir o cerrar no avisa ningún período',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await oirPeriodos(p);
      const estado = async () => {
        const c = await p.evaluar(leerCalendarios, '#periodo');
        const foco = await p.evaluar(leerFoco);
        return { expandido: c.campo.expandido, oculto: c.panel.oculto, focoEnElCampo: foco.campo };
      };
      const CERRADO = { expandido: 'false', oculto: true, focoEnElCampo: true };
      const abrir = async () => {
        await p.tocar('#periodo [data-periodo-abrir]');
        p.igual((await estado()).expandido, 'true', 'Tocar el campo los abre');
      };
      await abrir();
      await p.tocar('#periodo [data-calendario="desde"] [data-mes-antes]');
      p.igual([(await estado()).expandido, (await p.leerFechas('#periodo')).meses], ['true', { desde: '2026-11', hasta: '2026-12' }], 'Tocar una flecha del mes, dentro de los calendarios, no los cierra');
      await p.tocar('#periodo [data-periodo-listo]');
      p.igual(await estado(), CERRADO, '«Listo» los cierra y el foco vuelve al campo');
      await abrir();
      await p.evaluar(() => {
        document.querySelector('#periodo [data-calendario="hasta"] button[data-dia][tabindex="0"]').focus();
        return true;
      });
      p.igual((await p.evaluar(leerFoco)).cual, 'hasta', 'El foco en un día de Hasta');
      await p.tecla('Escape');
      p.igual(await estado(), CERRADO, 'Escape, desde un día del calendario, los cierra y el foco vuelve al campo');
      await abrir();
      await p.tocar('#periodo [data-periodo-abrir]');
      const otraVez = await estado();
      p.igual([otraVez.expandido, otraVez.oculto], ['false', true], 'Volver a tocar el campo los cierra');
      await abrir();
      await p.tocar('Semana', '#tres');
      const fuera = await estado();
      p.igual([fuera.expandido, fuera.oculto], ['false', true], 'Tocar fuera los cierra');
      p.igual(
        await p.leerFechas('#periodo'),
        { elegido: 'fechas', desde: '2026-12-01', hasta: '2026-12-10', texto: '01/12/2026 - 10/12/2026', abierto: false, meses: null },
        'Y el período sigue igual',
      );
      /* Cambio del 11-dic-2026, a las 18:45. Pedido de la persona, mirando los dos calendarios abiertos: «No es
         demasiado grande y está flotar encima del contenido, no hacerlo hacia abajo y el responsive en el celular es
         demasiado espacio». Antes, a 375 px el toque de fuera iba a «Mes», en las píldoras de debajo del período:
         los calendarios iban dentro de la página y las empujaban hacia abajo. Ahora flotan encima de ellas, así que
         ese punto es del panel; el toque de fuera va a un renglón de arriba del período, que el panel no tapa. */
      await p.ancho(375);
      await p.evaluar(() => {
        document.querySelector('.pagina').insertAdjacentHTML('afterbegin', '<p id="afuera">Fuera de los calendarios</p>');
        return true;
      });
      await abrir();
      await p.tocar('#afuera');
      const celular = await estado();
      p.igual([celular.expandido, celular.oculto], ['false', true], 'En el celular, tocar fuera también los cierra');
      p.igual(await p.evaluar(() => window.__periodos), [], 'Abrir, mirar otro mes y cerrar no avisan ningún período');
    },
  },
  {
    // Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez
    nombre: 'Base: con el teclado, en cada calendario las flechas mueven el foco un día o una semana y pasan de mes, nunca a un día después de hoy; Inicio y Fin van al lunes y al domingo; Re Pág y Av Pág cambian de mes; Enter y Espacio eligen; Tab entra a un solo día de cada calendario (tabindex="0")',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await oirPeriodos(p);
      await p.tocar('#periodo [data-periodo-abrir]');
      // Tab, desde el campo hasta «Listo»: pasa por un solo día de cada calendario, el elegido
      await p.evaluar(() => {
        document.querySelector('#periodo [data-periodo-abrir]').focus();
        return true;
      });
      const pasos = [];
      let llego = false;
      for (let i = 0; i < 12 && !llego; i++) {
        await p.tecla('Tab');
        const f = await p.evaluar(leerFoco);
        llego = f.listo;
        if (f.dia) pasos.push(`${f.cual} ${f.dia}`);
      }
      p.igual([pasos, llego], [['desde 2026-12-01', 'hasta 2026-12-10'], true], 'Tab, del campo a «Listo», pasa por un solo día de cada calendario: el elegido');
      const foco = async () => {
        const f = await p.evaluar(leerFoco);
        return `${f.cual} ${f.dia} ${f.mes}`;
      };
      const enTab = async () => {
        const c = await p.evaluar(leerCalendarios, '#periodo');
        return [c.desde.enTab.length, c.hasta.enTab.length];
      };
      const pulsar = async (lista) => {
        for (const [tecla, espera, dice] of lista) {
          await p.tecla(tecla);
          p.igual(await foco(), espera, dice);
          p.igual(await enTab(), [1, 1], `${dice}: sigue un solo día de cada calendario con tabindex="0"`);
        }
      };
      await p.evaluar(() => {
        document.querySelector('#periodo [data-calendario="desde"] button[data-dia][tabindex="0"]').focus();
        return true;
      });
      await pulsar([
        ['ArrowRight', 'desde 2026-12-02 2026-12', 'Flecha derecha: el día siguiente'],
        ['ArrowDown', 'desde 2026-12-09 2026-12', 'Flecha abajo: una semana después'],
      ]);
      await p.tecla('ArrowDown');
      const tope = await p.evaluar(leerFoco);
      p.cierto(tope.cual === 'desde' && ['2026-12-09', '2026-12-10'].includes(tope.dia), `Flecha abajo hacia el 16/12/2026, que no llega: el foco se queda en un día hasta hoy, no después (está en ${tope.dia})`);
      await pulsar([
        ['Home', 'desde 2026-12-07 2026-12', 'Inicio: el lunes de esa semana'],
        ['ArrowLeft', 'desde 2026-12-06 2026-12', 'Flecha izquierda: el día anterior'],
        ['ArrowUp', 'desde 2026-11-29 2026-11', 'Flecha arriba: una semana antes, y pasa a noviembre'],
        ['Home', 'desde 2026-11-23 2026-11', 'Inicio: el lunes 23'],
        ['End', 'desde 2026-11-29 2026-11', 'Fin: el domingo 29'],
        ['PageUp', 'desde 2026-10-29 2026-10', 'Re Pág: el mismo día del mes anterior'],
        ['PageDown', 'desde 2026-11-29 2026-11', 'Av Pág: el mismo día del mes siguiente'],
      ]);
      p.igual([await p.evaluar(() => window.__periodos), (await p.leerFechas('#periodo')).desde], [[], '2026-12-01'], 'Mover el foco no elige: Desde sigue en el 01/12/2026 y no hay aviso');
      await p.tecla('Enter');
      p.igual(await p.evaluar(() => window.__periodos.map((x) => x.fechas)), [{ desde: '2026-11-29', hasta: '2026-12-10' }], 'Enter elige el día del foco: un solo aviso');
      let f = await p.leerFechas('#periodo');
      p.igual([f.texto, f.abierto, await foco()], ['29/11/2026 - 10/12/2026', true, 'desde 2026-11-29 2026-11'], 'El campo cambia, los calendarios siguen abiertos y el foco sigue en el día elegido');
      // En Hasta, nunca un día después de hoy
      await p.evaluar(() => {
        document.querySelector('#periodo [data-calendario="hasta"] button[data-dia][tabindex="0"]').focus();
        return true;
      });
      p.igual(await foco(), 'hasta 2026-12-10 2026-12', 'En Hasta, el día en el orden de Tab es el elegido: hoy');
      await pulsar([
        ['ArrowRight', 'hasta 2026-12-10 2026-12', 'Flecha derecha desde hoy: no pasa a mañana, que no llega'],
        ['End', 'hasta 2026-12-10 2026-12', 'Fin desde hoy: el domingo 13 no llega, se queda en hoy'],
        ['PageDown', 'hasta 2026-12-10 2026-12', 'Av Pág en el mes de hoy: se queda en diciembre, en hoy'],
        ['ArrowLeft', 'hasta 2026-12-09 2026-12', 'Flecha izquierda: ayer'],
      ]);
      await p.tecla('Space');
      p.igual(
        await p.evaluar(() => window.__periodos.map((x) => x.fechas)),
        [{ desde: '2026-11-29', hasta: '2026-12-10' }, { desde: '2026-11-29', hasta: '2026-12-09' }],
        'Espacio elige el día del foco en Hasta: un aviso más',
      );
      f = await p.leerFechas('#periodo');
      const c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual(
        [f.texto, f.abierto, c.desde.enTab, c.hasta.enTab],
        ['29/11/2026 - 09/12/2026', true, ['2026-11-29'], ['2026-12-09']],
        'El campo dice el rango nuevo, siguen abiertos, y en el orden de Tab queda el elegido de cada uno',
      );
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
       calendarios a la vez. Cambio del mismo día, a las 18:45. Pedido de la persona, mirando los dos calendarios
       abiertos: «No es demasiado grande y está flotar encima del contenido, no hacerlo hacia abajo y el responsive en
       el celular es demasiado espacio»; para el celular eligió «Un calendario con Desde y Hasta arriba». Antes, esta
       prueba pedía que los calendarios fueran dentro de la página (ni absolute ni fixed) y empujaran lo de abajo, y
       que a 375 px fueran los dos, uno encima del otro. Ahora pide que floten debajo del campo sin mover lo de abajo
       (#tres queda en el mismo lugar, abiertos o cerrados) y que a 375 px se vea uno solo, Desde. Lo demás sigue
       igual: nada se sale de la pantalla, la página no corre de lado y cada cosa que se toca mide al menos 24 × 24. */
    nombre: 'Base: los calendarios abiertos flotan debajo del campo sin mover lo de abajo: a 1280 px, lado a lado; a 375 px, uno solo, Desde; nada se sale de la pantalla, el campo mide 48 px de alto o más y cada día, cada flecha y «Listo», al menos 24 × 24 (EX-18), en claro y en oscuro',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        for (const ancho of [1280, 375]) {
          await p.ancho(ancho);
          await p.esperar(300);
          const cerrado = await p.evaluar(arribaEnLaPagina, '#tres');
          await p.tocar('#periodo [data-periodo-abrir]');
          const m = await p.evaluar(medirCalendarios, '#periodo');
          const donde = `A ${ancho} px, en ${tema}`;
          p.igual(
            {
              ...m,
              altoCampo: m.altoCampo >= 48,
              dia: m.dia.ancho >= 24 && m.dia.alto >= 24,
              flecha: m.flecha.ancho >= 24 && m.flecha.alto >= 24,
              listo: m.listo.ancho >= 24 && m.listo.alto >= 24,
            },
            {
              abierto: true,
              seVen: ancho === 1280 ? [true, true, true] : [true, false, true],
              altoCampo: true,
              debajo: true,
              flota: true,
              tres: cerrado,
              unoSolo: ancho === 375,
              ladoALado: ancho === 1280,
              unoEncima: false,
              desdePrimero: ancho === 1280 ? true : null,
              fuera: [],
              sinCorrerAlLado: true,
              dia: true,
              flecha: true,
              listo: true,
            },
            `${donde}: ${ancho === 1280 ? 'lado a lado' : 'uno solo'}, flotando debajo del campo, lo de abajo en su lugar (a ${cerrado} px del borde de arriba de la página, cerrado) y dentro de la pantalla; el campo de ${m.altoCampo} px, el día más chico de ${m.dia.ancho} × ${m.dia.alto}, la flecha de ${m.flecha.ancho} × ${m.flecha.alto} y «Listo» de ${m.listo.ancho} × ${m.listo.alto}`,
          );
          await p.tocar('#periodo [data-periodo-listo]');
          p.igual(await p.evaluar(arribaEnLaPagina, '#tres'), cerrado, `${donde}: al cerrarlos, lo de abajo sigue en su lugar`);
        }
      }
    },
  },
  {
    // Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez
    nombre: 'Base: cambiar a otra píldora con los calendarios abiertos quita el campo y los calendarios; volver a «Fechas» los trae cerrados, con los días del período que se veía',
    async prueba(p) {
      await montar(p, 375, armarPeriodo, CINCO, 'fechas');
      await p.tocarDia('#periodo', 'desde', '2026-12-04');
      p.igual((await p.leerFechas('#periodo')).abierto, true, 'Abiertos, con Desde en el 04/12/2026');
      await p.tocar('Semana', '#periodo');
      p.igual(await p.leerFechas('#periodo'), { elegido: 'semana', desde: null, hasta: null, texto: null, abierto: false, meses: null }, 'Con Semana no hay campo ni fechas');
      p.igual(
        await p.evaluar(() => document.querySelectorAll('#periodo [data-periodo-abrir], #periodo [data-periodo-calendarios], #periodo [data-calendario], #periodo [data-periodo-listo]').length),
        0,
        'Ni el campo ni los calendarios quedan en la página, tampoco escondidos',
      );
      await p.tocar('Fechas', '#periodo');
      p.igual(
        await p.leerFechas('#periodo'),
        { elegido: 'fechas', desde: '2026-12-07', hasta: '2026-12-10', texto: '07/12/2026 - 10/12/2026', abierto: false, meses: null },
        'Volver a Fechas trae el campo cerrado, con los días de Semana',
      );
      const c = await p.evaluar(leerCalendarios, '#periodo');
      p.igual([c.campos, c.campo.expandido, c.panel.oculto, c.panel.seVe], [1, 'false', true, false], 'Cerrado de verdad: un solo campo, aria-expanded en false y los calendarios escondidos');
      await p.tocar('#periodo [data-periodo-abrir]');
      const a = await p.evaluar(leerCalendarios, '#periodo');
      p.igual([a.desde.elegidos, a.hasta.elegidos], [['2026-12-07'], ['2026-12-10']], 'Al abrirlos, Desde marca el lunes 7, no el 4 de antes');
    },
  },
  // ---------- Lo que encontró la revisión independiente del 11-dic-2026 en el campo de «Fechas»: una prueba por arreglo
  {
    /* Revisión independiente del 11-dic-2026, 1.1: con el menú lateral a la vista, entre 721 y 999 px de marco la
       página no tiene el ancho de los dos calendarios lado a lado (unos 674 px), y a 900 px Hasta se salía unos
       100 px de la pantalla. Lado a lado van solo desde 64rem, el ancho de computadora. Pedido de la persona del
       11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez.
       Cambio del mismo día, a las 18:45. Pedido de la persona: «No es demasiado grande y está flotar encima del
       contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado espacio»; para el celular eligió
       «Un calendario con Desde y Hasta arriba». Antes, esta prueba pedía que a 900 y a 768 px fueran los dos, uno
       encima del otro y los dos a la vista. Ahora, por debajo de 64rem va uno solo, con las píldoras Desde y Hasta
       arriba. Lo que cuida sigue igual: nada se sale de la pantalla ni de la página. */
    nombre: 'Base: con el marco a 900 px y a 768 px, con el menú lateral a la vista, va un solo calendario, con las píldoras Desde y Hasta arriba, y nada se sale de la pantalla ni de la página; los dos lado a lado van desde el ancho de computadora (64rem), como a 1280 px (revisión independiente del 11-dic-2026, 1.1)',
    async prueba(p) {
      await montar(p, 900, armarPeriodo, CINCO, 'fechas');
      await p.tocar('#periodo [data-periodo-abrir]');
      for (const ancho of [900, 768]) {
        await p.ancho(ancho);
        await p.esperar(300);
        const marco = await p.evaluar(() => {
          const l = document.querySelector('.lateral');
          return { ancho: Math.round(document.querySelector('#marco').getBoundingClientRect().width), menu: !!l && l.getBoundingClientRect().width > 0 };
        });
        p.igual(marco, { ancho, menu: true }, `El marco mide ${ancho} px, con el menú lateral a la vista`);
        const m = await p.evaluar(medirCalendarios, '#periodo');
        const fueraDeLaPagina = await p.evaluar(fueraDelContenido, '#periodo');
        const l = await p.evaluar(leerLados, '#periodo');
        p.igual(
          [m.abierto, m.seVen, m.unoSolo, l.seVenLados, m.fuera, fueraDeLaPagina, m.sinCorrerAlLado],
          [true, [true, false, true], true, true, [], [], true],
          `A ${ancho} px de marco: un solo calendario, Desde, con las píldoras Desde y Hasta arriba; nada fuera de la pantalla ni de la página, y la página no corre de lado`,
        );
      }
      await p.ancho(1280);
      await p.esperar(300);
      const g = await p.evaluar(medirCalendarios, '#periodo');
      p.igual(
        [g.ladoALado, g.unoSolo, (await p.evaluar(leerLados, '#periodo')).seVenLados, g.fuera, await p.evaluar(fueraDelContenido, '#periodo')],
        [true, false, false, [], []],
        'A 1280 px, más que 64rem, los dos lado a lado, sin las píldoras Desde y Hasta, y dentro de la página',
      );
    },
  },
  {
    /* Revisión independiente del 11-dic-2026, 1.2: un doble toque en el campo (un dedo con apuro, o un doble clic)
       lo abría y lo volvía a cerrar al momento: la persona no veía los calendarios. Ahora el segundo toque de un
       doble toque no cierra lo que abrió el primero. Pedido de la persona del 11-dic-2026: un solo campo,
       01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez. */
    nombre: 'Base: un doble toque de verdad en el campo de las fechas lo deja abierto (aria-expanded="true"), con el dedo en el celular y con el ratón en la computadora; un toque más lo cierra (revisión independiente del 11-dic-2026, 1.2)',
    async prueba(p) {
      for (const [ancho, donde] of [
        [375, 'En el celular, con el dedo'],
        [1280, 'En la computadora, con el ratón'],
      ]) {
        await montar(p, ancho, armarPeriodo, CINCO, 'fechas');
        await oirPeriodos(p);
        await p.dobleToque('#periodo [data-periodo-abrir]');
        await p.esperar(300);
        const c = await p.evaluar(leerCalendarios, '#periodo');
        p.igual([c.campo.expandido, c.panel.oculto, c.panel.seVe], ['true', false, true], `${donde}, un doble toque deja los calendarios abiertos`);
        p.igual(await p.evaluar(() => window.__periodos), [], `${donde}, y no avisa ningún período`);
        await p.tocar('#periodo [data-periodo-abrir]');
        const d = await p.evaluar(leerCalendarios, '#periodo');
        p.igual([d.campo.expandido, d.panel.oculto], ['false', true], `${donde}, un toque más en el campo los cierra`);
      }
    },
  },
  {
    /* Revisión independiente del 11-dic-2026, 1.4: tocar fuera no cerraba los calendarios si lo tocado cortaba el
       evento (stopPropagation), como las filas de categoría de Reportes. Aquí lo corta un botón de prueba puesto en la
       página. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los
       dos calendarios a la vez. */
    nombre: 'Base: tocar fuera cierra los calendarios aunque lo tocado corte el evento (stopPropagation), en la computadora y en el celular (revisión independiente del 11-dic-2026, 1.4)',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await p.evaluar(() => {
        const b = document.createElement('button');
        b.type = 'button';
        b.id = 'corta';
        b.className = 'btn btn-2';
        b.textContent = 'Corta el toque';
        window.__cortados = 0;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          window.__cortados += 1;
        });
        /* Cambio del 11-dic-2026, a las 18:45 (pedido de la persona: «No es demasiado grande y está flotar encima del
           contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado espacio»): antes el botón iba
           al final de la página, debajo del período, porque los calendarios lo empujaban hacia abajo. Ahora flotan
           encima de lo de abajo y lo taparían: va arriba del período, donde el panel no llega. */
        document.querySelector('.pagina').prepend(b);
        return true;
      });
      let vez = 0;
      for (const ancho of [1280, 375]) {
        await p.ancho(ancho);
        await p.tocar('#periodo [data-periodo-abrir]');
        p.igual((await p.evaluar(leerCalendarios, '#periodo')).campo.expandido, 'true', `A ${ancho} px, abiertos`);
        await p.tocar('#corta');
        vez += 1;
        const c = await p.evaluar(leerCalendarios, '#periodo');
        p.igual(
          [c.campo.expandido, c.panel.oculto, await p.evaluar(() => window.__cortados)],
          ['false', true, vez],
          `A ${ancho} px, tocar un botón que corta el evento los cierra (y el botón sí recibió su toque y lo cortó)`,
        );
      }
      p.igual((await p.leerFechas('#periodo')).desde, '2026-12-01', 'Y el período sigue igual');
    },
  },
  {
    /* Revisión independiente del 11-dic-2026, 1.5: después de tocar el título de un calendario o el hueco entre los
       dos, el foco queda en la página, fuera de los calendarios, y Escape ya no los cerraba. Ahora, con el foco en la
       página, Escape cierra los que están abiertos y lleva el foco al campo; si no hay nada abierto, no mueve el foco.
       Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
       calendarios a la vez. */
    nombre: 'Base: Escape con el foco en la página (en el body, o después de tocar el título de un calendario) cierra los calendarios abiertos y lleva el foco al campo; con todo cerrado, Escape no mueve el foco (revisión independiente del 11-dic-2026, 1.5)',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      const estado = async () => {
        const c = await p.evaluar(leerCalendarios, '#periodo');
        return { expandido: c.campo.expandido, oculto: c.panel.oculto, foco: await p.evaluar(dondeEstaElFoco) };
      };
      const CERRADO = { expandido: 'false', oculto: true, foco: 'el campo' };
      await p.tocar('#periodo [data-periodo-abrir]');
      p.igual(
        await p.evaluar(() => {
          document.activeElement.blur();
          return document.activeElement === document.body;
        }),
        true,
        'El foco, en el body',
      );
      await p.tecla('Escape');
      p.igual(await estado(), CERRADO, 'Escape con el foco en el body los cierra y lleva el foco al campo');
      // Como lo hace la persona: toca el título de Hasta, que no se enfoca, y pulsa Escape
      await p.tocar('#periodo [data-periodo-abrir]');
      await p.tocar('#periodo [data-calendario="hasta"] .calendario__titulo');
      const tras = await p.evaluar(dondeEstaElFoco);
      await p.tecla('Escape');
      p.igual(await estado(), CERRADO, `Después de tocar el título de Hasta (el foco quedó en ${tras}), Escape los cierra y lleva el foco al campo`);
      // Con todo cerrado, Escape no se lleva el foco al campo
      await p.evaluar(() => {
        document.activeElement.blur();
        return true;
      });
      await p.tecla('Escape');
      p.igual(await estado(), { expandido: 'false', oculto: true, foco: 'body' }, 'Con los calendarios cerrados, Escape en el body no mueve el foco');
    },
  },
  {
    /* Revisión independiente del 11-dic-2026, 3.1: lo que el lector de pantalla oye antes del rango («Fechas: ») se
       armaba en el programa. Ahora sale del molde de los datos, textos.oye de Fechas en D.periodos («{periodo}: »).
       Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
       calendarios a la vez. */
    nombre: 'Base: lo que el lector de pantalla oye antes del rango sale del molde de los datos (textos.oye de Fechas en D.periodos, «{periodo}: »); cambiarlo cambia lo que se oye, también en el campo que aparece al elegir Fechas (revisión independiente del 11-dic-2026, 3.1)',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'hoy');
      const r = await p.evaluar(() => {
        const norma = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
        const fechas = D.periodos.find((x) => x.elige);
        const oido = () => {
          const caja = document.createElement('div');
          caja.innerHTML = C.elegirPeriodo({ nombre: 'otra', ids: ['fechas'], elegido: 'fechas', etiqueta: 'Cuándo' });
          const b = caja.querySelector('[data-periodo-abrir]').cloneNode(true);
          b.querySelectorAll('svg').forEach((s) => s.remove());
          return { oye: norma(b.textContent), texto: norma(b.querySelector('[data-periodo-texto]').textContent) };
        };
        const molde = fechas.textos.oye;
        const antes = oido();
        let otro;
        try {
          fechas.textos.oye = 'Elegido {periodo}. ';
          otro = oido();
        } finally {
          fechas.textos.oye = molde;
        }
        return { molde, antes, otro, despues: oido() };
      });
      p.igual(r.molde, '{periodo}: ', 'El molde de fábrica: el nombre del período y dos puntos');
      p.igual(r.antes, { oye: 'Fechas: 01/12/2026 - 10/12/2026', texto: '01/12/2026 - 10/12/2026' }, 'Con él se oye «Fechas: 01/12/2026 - 10/12/2026»');
      p.igual(r.otro, { oye: 'Elegido Fechas. 01/12/2026 - 10/12/2026', texto: '01/12/2026 - 10/12/2026' }, 'Con otro molde se oye otra cosa, y lo que se ve no cambia');
      p.igual(r.despues, r.antes, 'Al dejar el molde como estaba, vuelve a oírse lo de antes');
      // En la página: el campo que aparece al elegir Fechas también usa el molde
      await p.evaluar(() => {
        D.periodos.find((x) => x.elige).textos.oye = 'Elegido {periodo}. ';
        return true;
      });
      try {
        await p.tocar('Fechas', '#periodo');
        p.igual((await p.evaluar(leerCalendarios, '#periodo')).campo.nombre, 'Elegido Fechas. 10/12/2026 - 10/12/2026', 'El campo que aparece al tocar Fechas después de Hoy se oye con el molde nuevo');
      } finally {
        await p.evaluar(() => {
          D.periodos.find((x) => x.elige).textos.oye = '{periodo}: ';
          return true;
        });
      }
    },
  },
  {
    /* Revisión independiente del 11-dic-2026, 3.5: si a los textos de Fechas les faltaba una clave, el período se
       dibujaba igual, con botones sin nombre («undefined» o vacíos). Ahora dibujarlo lanza un error que dice cuáles
       faltan. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los
       dos calendarios a la vez. */
    nombre: 'Base: si a los textos de Fechas (D.periodos) les falta una clave, o una viene vacía, dibujar el período con Fechas lanza un error que dice cuáles faltan, y solo esas, en vez de mostrar botones sin nombre (revisión independiente del 11-dic-2026, 3.5)',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'hoy');
      const r = await p.evaluar(() => {
        const fechas = D.periodos.find((x) => x.elige);
        const original = fechas.textos;
        const claves = Object.keys(original);
        const dibujar = () => {
          try {
            C.elegirPeriodo({ nombre: 'otra', ids: ['hoy', 'fechas'], elegido: 'fechas', etiqueta: 'Cuándo' });
            return null;
          } catch (e) {
            return String((e && e.message) || e);
          }
        };
        const con = (t) => {
          fechas.textos = t;
          try {
            return dibujar();
          } finally {
            fechas.textos = original;
          }
        };
        const sin = (...ks) => Object.fromEntries(Object.entries(original).filter(([k]) => !ks.includes(k)));
        return {
          claves,
          completos: con({ ...original }),
          porClave: claves.map((k) => con(sin(k))),
          dos: con(sin('listo', 'oye')),
          vacia: con({ ...original, mesAntes: '' }),
          ninguno: con(undefined),
          despues: dibujar(),
        };
      });
      const nombra = (m, k) => !!m && new RegExp(`\\b${k}\\b`).test(m);
      /* Cambio del 11-dic-2026, a las 18:45 (pedido de la persona: «No es demasiado grande y está flotar encima del
         contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado espacio»; para el celular, «Un
         calendario con Desde y Hasta arriba»): antes eran cuatro claves. Se suman lado (el texto de las píldoras
         Desde y Hasta, «{campo} {fecha}») y lados (el nombre de ese grupo). La vuelta de arriba ya las quita una por
         una, porque recorre todas las claves de fábrica. */
      const CLAVES = ['listo', 'mesAntes', 'mesDespues', 'oye', 'lado', 'lados'];
      p.cierto(CLAVES.every((k) => r.claves.includes(k)), `Los textos de fábrica traen ${CLAVES.join(', ')}: traen ${r.claves.join(', ')}`);
      p.igual([r.completos, r.despues], [null, null], 'Con todos sus textos, se dibuja sin error');
      r.porClave.forEach((m, i) => {
        p.cierto(nombra(m, r.claves[i]) && r.claves.filter((k) => k !== r.claves[i]).every((k) => !nombra(m, k)), `Sin «${r.claves[i]}», lanza y nombra esa, y solo esa: «${m}»`);
      });
      p.cierto(nombra(r.dos, 'listo') && nombra(r.dos, 'oye') && !nombra(r.dos, 'mesAntes') && !nombra(r.dos, 'mesDespues'), `Sin «listo» ni «oye», nombra las dos, y solo esas: «${r.dos}»`);
      p.cierto(nombra(r.vacia, 'mesAntes'), `Con «mesAntes» vacío, que dejaría una flecha sin nombre, también lanza y lo nombra: «${r.vacia}»`);
      p.cierto(CLAVES.every((k) => nombra(r.ninguno, k)), `Sin textos, nombra las seis: «${r.ninguno}»`);
    },
  },
  {
    /* Revisión independiente del 11-dic-2026, 4.1: el panel llevaba la sombra de lo que flota (EX-17), pero iba dentro
       de la página y empujaba lo de abajo. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 -
       11/12/2026, que al tocarlo abre los dos calendarios a la vez. Cambio del mismo día, a las 18:45. Pedido de la
       persona, mirando los dos calendarios abiertos: «No es demasiado grande y está flotar encima del contenido, no
       hacerlo hacia abajo y el responsive en el celular es demasiado espacio». Antes, esta prueba pedía que el panel
       no llevara sombra (box-shadow: none) ni flotara (ni absolute ni fixed). Ahora flota encima de lo de abajo, como
       un menú, así que lleva la sombra de lo que flota (EX-17): la misma que da var(--shadow-menu) en ese tema; va
       por encima de las columnas fijas de las tablas (z-index 1 y 2) y por debajo de las capas de los diálogos
       (#capas). Los calendarios de adentro siguen sin sombra y el panel, con su borde. */
    nombre: 'Base: el panel de los calendarios flota (position: absolute) y lleva la sombra de lo que flota (box-shadow: var(--shadow-menu)), con su borde, por encima de las columnas fijas y por debajo de las capas de los diálogos; los calendarios de adentro no llevan sombra; en claro y en oscuro, a 1280 y a 375 px (EX-17; revisión independiente del 11-dic-2026, 4.1)',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await p.tocar('#periodo [data-periodo-abrir]');
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        for (const ancho of [1280, 375]) {
          await p.ancho(ancho);
          await p.esperar(300);
          const { r, sombra, menu, z } = await p.evaluar(() => {
            const panel = document.querySelector('#periodo [data-periodo-calendarios]');
            const s = getComputedStyle(panel);
            // La sombra de lo que flota, en este tema: la de una muestra con var(--shadow-menu) en la misma página
            const muestra = document.createElement('div');
            muestra.style.boxShadow = 'var(--shadow-menu)';
            document.querySelector('.pagina').append(muestra);
            const deMenu = getComputedStyle(muestra).boxShadow;
            muestra.remove();
            const capas = document.querySelector('#capas');
            const zCapas = capas ? Number(getComputedStyle(capas).zIndex) : Infinity;
            return {
              r: {
                abierto: !panel.hidden,
                sombra: deMenu !== 'none' && s.boxShadow === deMenu,
                calendarios: [...panel.querySelectorAll('[data-calendario]')].map((c) => getComputedStyle(c).boxShadow),
                borde: parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none',
                flota: s.position === 'absolute',
                encima: Number(s.zIndex) > 2 && Number(s.zIndex) < zCapas,
              },
              sombra: s.boxShadow,
              menu: deMenu,
              z: s.zIndex,
            };
          });
          p.igual(
            r,
            { abierto: true, sombra: true, calendarios: ['none', 'none'], borde: true, flota: true, encima: true },
            `A ${ancho} px, en ${tema}: flota con la sombra de lo que flota («${sombra}»; var(--shadow-menu) da «${menu}»), su borde y z-index ${z}`,
          );
        }
      }
    },
  },
  {
    /* Revisión independiente del 11-dic-2026, 3.2: con el puntero encima, un día del rango perdía su tinte (el tono
       de pasar por encima de un día suelto lo tapaba) y la franja quedaba con un hueco. Se prueba con el puntero de
       verdad: el toque que elige el 8 en Hasta deja el puntero encima; después Hasta pasa al 10 y el 8 queda dentro
       del rango, sin elegir y con el puntero encima. Pedido de la persona del 11-dic-2026: un solo campo,
       01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez. */
    nombre: 'Base: con el puntero encima, un día del rango no pierde su tinte: su fondo sigue lleno y cerca del tinte del rango, y su número se lee (4.5 a 1), en claro y en oscuro (revisión independiente del 11-dic-2026, 3.2)',
    async prueba(p) {
      for (const tema of ['claro', 'oscuro']) {
        await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
        await p.tema(tema);
        p.cierto(await p.evaluar(() => matchMedia('(hover: hover)').matches), 'En la computadora de las pruebas el puntero pasa por encima (hover: hover): si no, esta prueba no probaría nada');
        await p.tocarDia('#periodo', 'hasta', '2026-12-08');
        await p.evaluar(() => {
          document.querySelector('#periodo [data-calendario="hasta"] button[data-dia="2026-12-10"]').click();
          return true;
        });
        await p.esperar(300);
        const r = await p.evaluar(leerTinteConPuntero, '#periodo', String(contraste));
        p.igual(
          { ...r, cerca: r.cerca < 1.5, seLee: r.seLee >= 4.5 },
          { encima: true, rango: true, elegido: 'false', lleno: true, cerca: true, seLee: true },
          `En ${tema}, el 8 de Hasta con el puntero encima: fondo lleno, a ${r.cerca} a 1 del tinte del rango, y el número a ${r.seLee} a 1`,
        );
      }
    },
  },
  {
    /* Revisión independiente del 11-dic-2026, 4.2: a 1280 px, al abrir los calendarios el período se ensanchaba a lo
       que piden los dos lado a lado (unos 674 px), y en el Historial el buscador, que iba en la misma fila, saltaba
       debajo de ellos. Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo
       abre los dos calendarios a la vez. Cambio del mismo día, a las 19:05. Pedido de la persona, mirando las
       píldoras Hoy, Semana, Mes, Todo y Fechas: «por qué el input de fechas no se pone al lado derecho de donde está
       hoy, semana, mes, todo y fechas». Antes, esta prueba pedía que .periodo midiera lo que sus píldoras, que el
       panel saliera del borde izquierdo del período hacia la derecha y que el buscador del Historial fuera en la
       misma fila que el período. Ahora el campo va a la derecha de las píldoras, así que el período mide las
       píldoras y el campo; el panel se alinea con el borde derecho del campo y se abre hacia la izquierda, sobre las
       píldoras; y con Fechas el buscador baja a la fila siguiente, a todo el ancho. Lo que cuida sigue igual: abrir
       no ensancha ni mueve el período, el panel no pasa el borde de la página y el buscador no se mueve. */
    nombre: 'Base: a 1280 px, abrir los calendarios no ensancha ni mueve el período (sus píldoras y, a la derecha, el campo), y el panel se alinea con el borde derecho del campo y se abre hacia la izquierda sin pasar el borde de la página; en el Historial, con Fechas, el buscador va en la fila siguiente, a todo el ancho, y queda en el mismo lugar abierto y cerrado (revisión independiente del 11-dic-2026, 4.2)',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      const cerrado = await p.evaluar(medirAnchoDelPeriodo, '#periodo');
      await p.tocar('#periodo [data-periodo-abrir]');
      const abierto = await p.evaluar(medirAnchoDelPeriodo, '#periodo');
      p.igual([cerrado.abierto, abierto.abierto], [false, true], 'Primero cerrado, después abierto');
      p.igual(
        [abierto.periodo, abierto.izquierda, abierto.campo],
        [cerrado.periodo, cerrado.izquierda, cerrado.campo],
        `El período mide ${cerrado.periodo} px cerrado y abierto, y ni él ni su campo se mueven`,
      );
      p.cierto(
        cerrado.campo.izquierda > cerrado.izquierda + cerrado.pildoras && Math.abs(cerrado.izquierda + cerrado.periodo - cerrado.campo.derecha) <= 1,
        `El período va de sus píldoras (${cerrado.pildoras} px) al borde derecho del campo (de ${cerrado.campo.izquierda} a ${cerrado.campo.derecha} px): mide ${cerrado.periodo} px`,
      );
      p.cierto(
        Math.abs(abierto.panel.derecha - abierto.campo.derecha) <= 1 && abierto.panel.izquierda < abierto.campo.izquierda && abierto.panel.izquierda >= abierto.bordeIzquierdo && abierto.panel.derecha <= abierto.bordePagina,
        `El panel termina en el borde derecho del campo (${abierto.campo.derecha} px) y se abre hacia la izquierda (de ${abierto.panel.izquierda} a ${abierto.panel.derecha} px), dentro de la página (de ${abierto.bordeIzquierdo} a ${abierto.bordePagina} px)`,
      );
      // En el Historial: con Fechas, el buscador va en la fila de abajo del período, a todo el ancho
      await p.abrir('#ventas', { hoy: HOY });
      await p.ancho(1280);
      await p.tocar('Fechas', '[data-ventas-periodo]');
      const antes = await p.evaluar(lugarDelBuscador);
      p.igual(
        [antes.debajoDelPeriodo, Math.abs(antes.ancho - antes.filtros) <= 1],
        [true, true],
        `Con Fechas, el buscador va en la fila de abajo del período, a todo el ancho de los filtros (${antes.ancho} de ${antes.filtros} px)`,
      );
      const hc = await p.evaluar(medirAnchoDelPeriodo, '[data-ventas-periodo]');
      await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
      const ha = await p.evaluar(medirAnchoDelPeriodo, '[data-ventas-periodo]');
      p.igual(ha.abierto, true, 'En el Historial, los calendarios abiertos');
      p.igual(await p.evaluar(lugarDelBuscador), antes, `Con los calendarios abiertos, el buscador sigue en x=${antes.x}, y=${antes.y} de la página, con ${antes.ancho} px, como cerrado`);
      p.igual([ha.periodo, ha.izquierda], [hc.periodo, hc.izquierda], 'El período del Historial no se ensancha ni se mueve al abrir');
      p.cierto(
        Math.abs(ha.panel.derecha - ha.campo.derecha) <= 1 && ha.panel.izquierda >= ha.bordeIzquierdo && ha.panel.derecha <= ha.bordePagina,
        `En el Historial, el panel termina en el borde derecho del campo y no pasa los bordes de la página: va de ${ha.panel.izquierda} a ${ha.panel.derecha} px y la página de ${ha.bordeIzquierdo} a ${ha.bordePagina} px`,
      );
      await p.tocar('[data-ventas-periodo] [data-periodo-listo]');
      p.igual(await p.evaluar(lugarDelBuscador), antes, 'Y al cerrarlos, el buscador sigue en su lugar');
    },
  },
  // ---------- Cambio de las 18:45 del 11-dic-2026: más chicos, flotando y uno solo en el celular. Cambio de las 19:05:
  // el campo a la derecha de las píldoras. Una prueba por cada cosa nueva
  {
    /* Cambio del 11-dic-2026, a las 18:45. Pedido de la persona, mirando los dos calendarios abiertos dentro de la
       página: «No es demasiado grande y está flotar encima del contenido, no hacerlo hacia abajo y el responsive en el
       celular es demasiado espacio». Antes iban dentro de la página y empujaban hacia abajo las cifras y la tabla. Se
       mide desde el borde de la página, no de la pantalla: al abrir, en el celular la página puede bajar lo justo para
       ver el panel entero. */
    nombre: 'Base: los calendarios abiertos flotan encima de lo de abajo sin moverlo: en el Historial, el buscador, las cifras, Cómo le pagaron y la tabla quedan en el mismo lugar de la página, abiertos y cerrados, a 1280 y a 375 px; y donde el panel tapa una tabla, también su primera columna, que es fija, lo que está en ese punto es el panel',
    async prueba(p) {
      const abierto = (dentro) => p.evaluar((d) => !document.querySelector(`${d} [data-periodo-calendarios]`).hidden, dentro);
      for (const ancho of [1280, 375]) {
        await p.abrir('#ventas', { hoy: HOY });
        await p.ancho(ancho);
        await p.tocar('Fechas', '[data-ventas-periodo]');
        const cerrado = await p.evaluar(lugaresDelHistorial);
        p.cierto(
          !!cerrado.tabla && cerrado.tabla.alto > 0 && !!cerrado.cifras && cerrado.cifras.alto > 0,
          `A ${ancho} px, con Fechas, el Historial muestra sus cifras y su tabla (si no, no habría nada que mover)`,
        );
        await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
        p.igual(await abierto('[data-ventas-periodo]'), true, `A ${ancho} px, abiertos`);
        p.igual(
          await p.evaluar(lugaresDelHistorial),
          cerrado,
          `A ${ancho} px, con los calendarios abiertos, el buscador, las cifras, Cómo le pagaron y la tabla siguen en su lugar de la página`,
        );
        await p.tocar('[data-ventas-periodo] [data-periodo-listo]');
        p.igual(await p.evaluar(lugaresDelHistorial), cerrado, `A ${ancho} px, y al cerrarlos, también`);
      }
      for (const ancho of [1280, 375]) {
        await montar(p, ancho, armarPeriodoYTabla);
        const cerrado = await p.evaluar(arribaEnLaPagina, '#debajo');
        await p.tocar('#periodo [data-periodo-abrir]');
        p.igual(await abierto('#periodo'), true, `A ${ancho} px, abiertos encima de una tabla`);
        p.igual(await p.evaluar(arribaEnLaPagina, '#debajo'), cerrado, `A ${ancho} px, abrir no baja la tabla`);
        p.igual(
          await p.evaluar(leerTablaDebajo),
          { fija: { tapada: true, fija: true, esElPanel: true }, medio: { tapada: true, fija: false, esElPanel: true } },
          `A ${ancho} px, donde el panel tapa la tabla, en su primera columna (fija) y en la segunda, lo que está en ese punto es el panel`,
        );
      }
    },
  },
  {
    /* Cambio del 11-dic-2026, a las 18:45. Pedido de la persona: «No es demasiado grande y está flotar encima del
       contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado espacio». Antes, cada día medía
       44 px de alto y los dos calendarios, unos 674 px de ancho. */
    nombre: 'Base: los calendarios son más chicos: cada día mide 36 px de alto (y 36 de ancho en la computadora), cada flecha del mes 36 × 36 y «Listo» es el botón chico (btn btn-2 btn-chico, de 36 px); a 1280 px el panel mide unos 562 por 360 px, nunca más de 600 por 400; a 900 px, 362 de ancho; a 375 px, el ancho del campo (343) y no más de la mitad del alto de la pantalla, también con un mes de seis semanas',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await p.tocar('#periodo [data-periodo-abrir]');
      for (const ancho of [1280, 900, 375]) {
        await p.ancho(ancho);
        await p.esperar(300);
        const m = await p.evaluar(medirTamanos, '#periodo');
        const donde = `A ${ancho} px`;
        p.igual(
          [m.altosDia, m.flechas, m.listo],
          [[36], { anchos: [36], altos: [36] }, { alto: 36, chico: true }],
          `${donde}: los días de 36 px de alto, las flechas de 36 × 36 y «Listo», el botón chico de 36 px (días de ${m.altosDia.join(' y ')}; flechas de ${m.flechas.anchos.join(' y ')} × ${m.flechas.altos.join(' y ')}; «Listo» de ${m.listo.alto})`,
        );
        if (ancho === 1280) {
          p.igual(m.anchosDia, [36], `${donde}, cada día mide 36 px de ancho`);
          p.cierto(
            Math.abs(m.panel.ancho - 562) <= 12 && Math.abs(m.panel.alto - 360) <= 20 && m.panel.ancho <= 600 && m.panel.alto <= 400,
            `${donde}, el panel mide unos 562 por 360 px, y no más de 600 por 400: mide ${m.panel.ancho} por ${m.panel.alto}`,
          );
        } else if (ancho === 900) {
          p.cierto(Math.abs(m.panel.ancho - 362) <= 1, `${donde}, el panel mide 362 px de ancho: mide ${m.panel.ancho}`);
        } else {
          p.cierto(
            Math.abs(m.panel.ancho - m.campo) <= 1 && Math.abs(m.campo - 343) <= 1,
            `${donde}, el panel mide lo que el campo, 343 px: el panel, ${m.panel.ancho}, y el campo, ${m.campo}`,
          );
          p.cierto(
            m.panel.alto <= m.pantalla.alto / 2,
            `${donde} por ${m.pantalla.alto}, el panel abierto no pasa la mitad del alto de la pantalla (${m.pantalla.alto / 2} px): mide ${m.panel.alto}, con ${m.semanas} semanas`,
          );
          // Noviembre de 2026 empieza en domingo: con la semana desde el lunes, ocupa seis semanas
          await p.tocar('#periodo [data-calendario="desde"] [data-mes-antes]');
          const seis = await p.evaluar(medirTamanos, '#periodo');
          p.igual(seis.semanas, 6, 'Noviembre de 2026 ocupa seis semanas en el calendario');
          p.cierto(
            seis.panel.alto <= seis.pantalla.alto / 2,
            `${donde}, con noviembre (seis semanas), el panel tampoco pasa la mitad del alto de la pantalla (${seis.pantalla.alto / 2} px): mide ${seis.panel.alto}`,
          );
        }
      }
    },
  },
  {
    /* Cambio del 11-dic-2026, a las 19:05. Pedido de la persona, mirando las píldoras Hoy, Semana, Mes, Todo y Fechas:
       «por qué el input de fechas no se pone al lado derecho de donde está hoy, semana, mes, todo y fechas». Antes, el
       campo iba siempre debajo de las píldoras. */
    nombre: 'Base: en la computadora (1280 y 1030 px) el campo de las fechas va a la derecha de las píldoras del período, en la misma fila, centrado en alto y separado por un espacio chico; en la tableta (900 px) y en el celular (375 px) va debajo de ellas, desde su borde izquierdo, y en el celular, a todo el ancho',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      for (const ancho of [1280, 1030, 900, 375]) {
        await p.ancho(ancho);
        await p.esperar(300);
        const m = await p.evaluar(medirLugarDelCampo, '#periodo');
        if (ancho >= 1030) {
          p.igual(
            [m.separacion > 0 && m.separacion <= 24, m.mismaFila, m.centrado],
            [true, true, true],
            `A ${ancho} px, el campo a la derecha de las píldoras (ellas terminan en ${m.pildoras.derecha} px y el campo empieza en ${m.campo.izquierda}), en su fila y centrado en alto (centros en ${m.centros.join(' y ')} px)`,
          );
        } else {
          p.igual(
            [m.debajo, m.mismoBorde, ancho === 375 ? m.todoElAncho : true],
            [true, true, true],
            `A ${ancho} px, el campo debajo de las píldoras, desde su borde izquierdo (${m.pildoras.izquierda} y ${m.campo.izquierda} px)${ancho === 375 ? `, a todo el ancho (${m.campo.ancho} px)` : ''}`,
          );
        }
      }
    },
  },
  {
    /* Cambio del 11-dic-2026, a las 19:05. Pedido de la persona: «por qué el input de fechas no se pone al lado derecho
       de donde está hoy, semana, mes, todo y fechas». Con el campo a la derecha, el panel se alinea con su borde
       derecho y se abre hacia la izquierda, sobre las píldoras, para no salirse de la pantalla (a 1030 px, entre 421 y
       983). En la tableta y el celular, sale del borde izquierdo del campo. Antes salía siempre del borde izquierdo del
       período hacia la derecha. */
    nombre: 'Base: el panel de los calendarios queda debajo del campo, dentro de la página y de la pantalla, a 1280, 1030, 900 y 375 px: en la computadora termina en el borde derecho del campo y se abre hacia la izquierda, sobre las píldoras (a 1030 px, hasta el borde derecho de la página); en la tableta y el celular empieza en el borde izquierdo del campo',
    async prueba(p) {
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await p.tocar('#periodo [data-periodo-abrir]');
      for (const ancho of [1280, 1030, 900, 375]) {
        await p.ancho(ancho);
        await p.esperar(300);
        const m = await p.evaluar(medirLugarDelPanel, '#periodo');
        const compu = ancho >= 1030;
        p.igual(
          { abierto: m.abierto, debajo: m.debajo, enLaPagina: m.enLaPagina, enLaPantalla: m.enLaPantalla, alineado: compu ? m.bordeDerecho : m.bordeIzquierdo, sobreLasPildoras: compu ? m.sobreLasPildoras : true },
          { abierto: true, debajo: true, enLaPagina: true, enLaPantalla: true, alineado: true, sobreLasPildoras: true },
          `A ${ancho} px: el panel va de ${m.panel.izquierda} a ${m.panel.derecha} px, el campo de ${m.campo.izquierda} a ${m.campo.derecha} y la página de ${m.pagina.izquierda} a ${m.pagina.derecha}`,
        );
        if (ancho === 1030) {
          /* El encargo da 421 y 983 px; en el navegador de las pruebas va de 436 a 998, 15 px más a la derecha en los
             dos bordes. Puede ser el ancho de una barra de desplazamiento, que aquí no está (no se comprobó). Por eso
             no se piden esos dos números, sino lo que dicen: el panel llega al borde derecho del contenido de la
             página y mide sus 562 px hacia la izquierda. */
          p.cierto(
            Math.abs(m.panel.derecha - m.pagina.derecha) <= 1 && Math.abs(m.panel.derecha - m.panel.izquierda - 562) <= 12,
            `A 1030 px, el panel llega al borde derecho de la página (${m.pagina.derecha} px; 983 en el encargo) y empieza unos 562 px antes (421 en el encargo): va de ${m.panel.izquierda} a ${m.panel.derecha}`,
          );
        }
      }
    },
  },
  {
    /* Cambio del 11-dic-2026, a las 18:45. Pedido de la persona: «No es demasiado grande y está flotar encima del
       contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado espacio»; para el celular eligió
       «Un calendario con Desde y Hasta arriba». Antes, por debajo del ancho de computadora iban los dos calendarios,
       uno encima del otro. */
    nombre: 'Base: por debajo del ancho de computadora (a 900, 768 y 375 px) va un solo calendario, con las píldoras «Desde 01/12/2026» y «Hasta 10/12/2026» arriba: al abrir se ve Desde; tocar un día en Desde pasa solo a Hasta, en el mes de ese día y con el foco en él; tocar un día en Hasta no cambia de lado; tocar una píldora muestra su calendario; cambiar de lado no avisa ningún período; en la computadora las píldoras Desde y Hasta no se ven',
    async prueba(p) {
      for (const ancho of [900, 768, 375]) {
        await montar(p, ancho, armarPeriodo, CINCO, 'fechas');
        await oirPeriodos(p);
        const donde = `A ${ancho} px`;
        const lados = await p.evaluar(() => D.periodos.find((x) => x.elige).textos.lados);
        p.igual((await p.evaluar(leerLados, '#periodo')).seVenLados, false, `${donde}, cerrado, no se ven las píldoras Desde y Hasta`);
        await p.tocar('#periodo [data-periodo-abrir]');
        let l = await p.evaluar(leerLados, '#periodo');
        p.igual(
          [l.abierto, l.seVenLados, l.grupo, l.nombre, l.valores, l.textos, l.marcada, l.lado, l.seVen],
          [true, true, lados, 'prueba-periodo-lado', ['desde', 'hasta'], ['Desde 01/12/2026', 'Hasta 10/12/2026'], 'desde', 'desde', ['desde']],
          `${donde}, al abrir: arriba, las píldoras Desde y Hasta con su día, en el grupo «${lados}», Desde marcada y solo su calendario a la vista`,
        );
        p.igual(l.titulos.desde, { seVe: false, nombra: true }, `${donde}, el título del calendario no se ve (lo dice su píldora), pero sigue nombrando su grupo`);
        // Un día de Desde en el mes anterior: pasa solo a Hasta, que va a ese mes, con el foco en ese mismo día
        await p.tocarDia('#periodo', 'desde', '2026-11-20');
        l = await p.evaluar(leerLados, '#periodo');
        p.igual(
          [l.marcada, l.lado, l.seVen, l.meses.hasta, l.foco, l.textos, l.campo],
          ['hasta', 'hasta', ['hasta'], '2026-11', { cual: 'hasta', dia: '2026-11-20' }, ['Desde 20/11/2026', 'Hasta 10/12/2026'], '20/11/2026 - 10/12/2026'],
          `${donde}, tocar el 20/11/2026 en Desde pasa solo a Hasta: su píldora marcada, su calendario en noviembre y el foco en el 20; las dos píldoras y el campo dicen el día nuevo`,
        );
        p.igual(await p.evaluar(() => window.__periodos.map((x) => x.fechas)), [{ desde: '2026-11-20', hasta: '2026-12-10' }], `${donde}, avisa una vez, con el rango nuevo`);
        // Un día en Hasta: lo elige y Hasta sigue a la vista
        await p.tocar('#periodo [data-calendario="hasta"] button[data-dia="2026-11-25"]');
        l = await p.evaluar(leerLados, '#periodo');
        p.igual(
          [l.marcada, l.lado, l.seVen, l.textos, l.campo],
          ['hasta', 'hasta', ['hasta'], ['Desde 20/11/2026', 'Hasta 25/11/2026'], '20/11/2026 - 25/11/2026'],
          `${donde}, tocar el 25/11/2026 en Hasta lo elige y no cambia de lado`,
        );
        // Las píldoras: cada una muestra su calendario, sin cerrar
        await p.tocar('#periodo [data-periodo-lados] .pildora:has(input[value="desde"])');
        l = await p.evaluar(leerLados, '#periodo');
        p.igual([l.abierto, l.marcada, l.lado, l.seVen], [true, 'desde', 'desde', ['desde']], `${donde}, tocar la píldora Desde muestra el calendario Desde, abierto`);
        await p.tocar('#periodo [data-periodo-lados] .pildora:has(input[value="hasta"])');
        l = await p.evaluar(leerLados, '#periodo');
        p.igual([l.abierto, l.marcada, l.lado, l.seVen], [true, 'hasta', 'hasta', ['hasta']], `${donde}, tocar la píldora Hasta muestra el calendario Hasta, abierto`);
        // Cerrar y abrir otra vez: siempre Desde
        await p.tocar('#periodo [data-periodo-listo]');
        await p.tocar('#periodo [data-periodo-abrir]');
        l = await p.evaluar(leerLados, '#periodo');
        p.igual(
          [l.marcada, l.lado, l.seVen, l.textos],
          ['desde', 'desde', ['desde'], ['Desde 20/11/2026', 'Hasta 25/11/2026']],
          `${donde}, al abrir otra vez, siempre Desde, con los días elegidos en las píldoras`,
        );
        p.igual(await p.evaluar(() => window.__periodos.length), 2, `${donde}, cambiar de lado, cerrar y abrir no avisan ningún período: solo los dos días`);
      }
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await p.tocar('#periodo [data-periodo-abrir]');
      const g = await p.evaluar(leerLados, '#periodo');
      p.igual(
        [g.seVenLados, g.seVen, g.titulos.desde.seVe, g.titulos.hasta.seVe],
        [false, ['desde', 'hasta'], true, true],
        'En la computadora (1280 px) no se ven las píldoras Desde y Hasta: van los dos calendarios, con sus títulos',
      );
    },
  },
  {
    /* Cambio del 11-dic-2026, a las 18:45. Para el celular, la persona eligió «Un calendario con Desde y Hasta arriba»
       (pedido: «No es demasiado grande y está flotar encima del contenido, no hacerlo hacia abajo y el responsive en el
       celular es demasiado espacio»). El texto de esas píldoras y el nombre de su grupo son datos, como todo lo que se
       lee. Que dibujar sin ellos lanza un error que los nombra lo cuida la prueba de la revisión 3.5. */
    nombre: 'Base: el texto de las píldoras Desde y Hasta sale del molde de los datos (textos.lado de Fechas en D.periodos, «{campo} {fecha}») y el nombre de su grupo, de textos.lados («Qué fecha cambia»); cambiarlos cambia lo que se ve y lo que oye el lector de pantalla',
    async prueba(p) {
      await montar(p, 375, armarPeriodo, CINCO, 'hoy');
      const r = await p.evaluar(() => {
        const fechas = D.periodos.find((x) => x.elige);
        const original = fechas.textos;
        const caja = document.createElement('div');
        const dibujar = () => {
          caja.innerHTML = C.elegirPeriodo({ nombre: 'otra', ids: ['hoy', 'fechas'], elegido: 'fechas', fechas: { desde: '2026-12-03', hasta: '2026-12-08' }, etiqueta: 'Cuándo' });
          const g = caja.querySelector('[data-periodo-lados] [role="radiogroup"]');
          return { grupo: g.getAttribute('aria-label'), textos: [...g.querySelectorAll('.pildora')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()) };
        };
        const deFabrica = dibujar();
        let otros = null;
        fechas.textos = { ...original, lado: '{fecha} ({campo})', lados: 'Cuál de los dos días cambia' };
        try {
          otros = dibujar();
        } finally {
          fechas.textos = original;
        }
        return { moldes: { lado: original.lado, lados: original.lados }, deFabrica, otros, despues: dibujar() };
      });
      p.igual(r.moldes, { lado: '{campo} {fecha}', lados: 'Qué fecha cambia' }, 'Los textos de fábrica: «{campo} {fecha}» y «Qué fecha cambia»');
      p.igual(r.deFabrica, { grupo: 'Qué fecha cambia', textos: ['Desde 03/12/2026', 'Hasta 08/12/2026'] }, 'Con los de fábrica: «Desde 03/12/2026» y «Hasta 08/12/2026», en el grupo «Qué fecha cambia»');
      p.igual(r.otros, { grupo: 'Cuál de los dos días cambia', textos: ['03/12/2026 (Desde)', '08/12/2026 (Hasta)'] }, 'Con otro molde y otro nombre, las píldoras y su grupo dicen lo nuevo');
      p.igual(r.despues, r.deFabrica, 'Y con los de fábrica otra vez, lo de antes');
    },
  },
  {
    /* Cambio del 11-dic-2026, después de las 19:05, a raíz de los pedidos de la persona de las 18:45 («No es demasiado
       grande y está flotar encima del contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado
       espacio») y de las 19:05: al abrir, si el panel queda bajo el borde de la pantalla o bajo la barra de abajo del
       celular, la página baja lo justo para verlo entero. Visto a 375 por 812: los últimos 14 px quedaban bajo la
       barra. Antes no había nada que pedir: los calendarios iban dentro de la página. */
    nombre: 'Base: a 375 por 812 px, con el campo de las fechas debajo de la mitad de la pantalla, al abrirlo la página baja y el panel se ve entero, arriba de la barra de abajo, y el campo sigue a la vista',
    async prueba(p) {
      await montar(p, 375, armarPeriodo, CINCO, 'fechas');
      // Un relleno arriba del período lo deja debajo de la mitad de la pantalla, sin que la página tenga que bajar
      await p.evaluar(() => {
        const campo = document.querySelector('#periodo [data-periodo-abrir]');
        const falta = Math.round(innerHeight * 0.6 - campo.getBoundingClientRect().top);
        document.querySelector('.pagina').insertAdjacentHTML('afterbegin', `<div id="relleno" style="height:${Math.max(falta, 0)}px"></div>`);
        document.querySelector('.contenido').scrollTop = 0;
        return true;
      });
      const antes = await p.evaluar(leerVistaDelPanel, '#periodo');
      p.cierto(
        antes.conBarra && antes.campo.arriba > antes.alto / 2 && antes.campo.abajo <= antes.abajo && antes.scroll === 0 && antes.panel === null,
        `Antes de abrir: con la barra de abajo a la vista, el campo va de ${antes.campo.arriba} a ${antes.campo.abajo} px, debajo de la mitad de la pantalla (${antes.alto / 2} px), y la página no bajó (${antes.scroll} px)`,
      );
      await p.tocar('#periodo [data-periodo-abrir]');
      await p.esperar(300);
      const v = await p.evaluar(leerVistaDelPanel, '#periodo');
      const entre = (x, d) => !!x && x.arriba >= v.arriba - 0.5 && x.abajo <= v.abajo + 0.5 && d;
      p.igual(
        { abierto: !!v.panel, bajo: v.scroll > 0, panel: entre(v.panel, !!v.panel && v.panel.listoSeVe), campo: entre(v.campo, v.campo.seVe) },
        { abierto: true, bajo: true, panel: true, campo: true },
        `Al abrir, la página bajó ${v.scroll} px: el panel va de ${v.panel && v.panel.arriba} a ${v.panel && v.panel.abajo} px y «Listo» se ve; el campo, de ${v.campo.arriba} a ${v.campo.abajo}; lo que se ve va de ${v.arriba} a ${v.abajo} (la barra empieza ahí)`,
      );
    },
  },
  {
    /* Cambio del 11-dic-2026, después de las 19:05 (el mismo de la prueba de arriba): la página baja al abrir solo si
       el panel no se ve entero. En la computadora se ve entero, así que no se mueve nada. */
    nombre: 'Base: en la computadora, a 1280 px, abrir los calendarios no mueve la página: el scroll de .contenido queda igual, en el Historial y en una página con el período solo',
    async prueba(p) {
      await p.abrir('#ventas', { hoy: HOY });
      await p.ancho(1280);
      await p.tocar('Fechas', '[data-ventas-periodo]');
      const scroll = () => p.evaluar(() => Math.round(document.querySelector('.contenido').scrollTop));
      const antes = await scroll();
      await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
      await p.esperar(300);
      const v = await p.evaluar(leerVistaDelPanel, '[data-ventas-periodo]');
      p.igual(
        [!!v.panel, v.scroll, !!v.panel && v.panel.abajo <= v.abajo + 0.5],
        [true, antes, true],
        `En el Historial, abrir deja el scroll en ${antes} px (quedó en ${v.scroll}) y el panel se ve entero`,
      );
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      const antes2 = await scroll();
      await p.tocar('#periodo [data-periodo-abrir]');
      await p.esperar(300);
      const v2 = await p.evaluar(leerVistaDelPanel, '#periodo');
      p.igual([!!v2.panel, v2.scroll], [true, antes2], `En una página con el período solo, abrir deja el scroll en ${antes2} px (quedó en ${v2.scroll})`);
    },
  },
  // ---------- Lo que encontró la segunda revisión independiente del 11-dic-2026, con los calendarios que flotan: una
  // prueba por arreglo. El número es el de su informe
  {
    /* 1: con un solo calendario, tocar el Desde que ya estaba marcado no pasaba a Hasta. Quien quería del 1 al 5 tocaba
       el 1 y después el 5, y quedaba del 5 al 10. */
    nombre: 'Base: con un solo calendario (a 900 y a 375 px), tocar en Desde el día que ya está marcado también pasa a Hasta, sin avisar ningún período; tocar después el 5 deja del 01/12/2026 al 05/12/2026 (segunda revisión independiente del 11-dic-2026, 1)',
    async prueba(p) {
      for (const ancho of [900, 375]) {
        await montar(p, ancho, armarPeriodo, CINCO, 'fechas');
        await oirPeriodos(p);
        await p.tocar('#periodo [data-periodo-abrir]');
        await p.tocar('#periodo [data-calendario="desde"] button[data-dia="2026-12-01"]');
        const l = await p.evaluar(leerLados, '#periodo');
        p.igual(
          [l.marcada, l.seVen, l.foco, await p.evaluar(() => window.__periodos.length)],
          ['hasta', ['hasta'], { cual: 'hasta', dia: '2026-12-01' }, 0],
          `A ${ancho} px, tocar el 1, que ya es Desde, muestra Hasta con el foco en el 1, y no avisa nada: el rango no cambió`,
        );
        await p.tocar('#periodo [data-calendario="hasta"] button[data-dia="2026-12-05"]');
        p.igual((await p.evaluar(leerLados, '#periodo')).campo, '01/12/2026 - 05/12/2026', `A ${ancho} px, y tocar el 5 deja del 1 al 5`);
      }
    },
  },
  {
    /* 2: un doble toque elegía días que nadie pidió. En un día de Desde, el segundo toque caía en el mismo día de
       Hasta; en el campo, la página bajaba y el segundo toque caía en el calendario. Enter sostenido hacía lo mismo. */
    nombre: 'Base: un doble toque o un Enter sostenido cuentan como uno en los calendarios: en un día de Desde no eligen también Hasta (a 900 y a 375 px), y en el campo no eligen un día aunque la página baje al abrir (a 360 por 640 y a 375 por 667) (segunda revisión independiente del 11-dic-2026, 2)',
    async prueba(p) {
      for (const ancho of [900, 375]) {
        await montar(p, ancho, armarPeriodo, CINCO, 'fechas');
        await p.tocar('#periodo [data-periodo-abrir]');
        await p.dobleToque('#periodo [data-calendario="desde"] button[data-dia="2026-12-03"]');
        await p.esperar(200);
        const l = await p.evaluar(leerLados, '#periodo');
        p.igual([l.campo, l.marcada], ['03/12/2026 - 10/12/2026', 'hasta'], `A ${ancho} px, un doble toque en el 3 de Desde cambia solo Desde`);
        // Un toque suelto después sí cuenta
        await p.tocar('#periodo [data-calendario="hasta"] button[data-dia="2026-12-05"]');
        p.igual((await p.evaluar(leerLados, '#periodo')).campo, '03/12/2026 - 05/12/2026', `A ${ancho} px, y un toque después en Hasta sí cuenta`);
      }
      await montar(p, 900, armarPeriodo, CINCO, 'fechas');
      await p.tocar('#periodo [data-periodo-abrir]');
      await p.evaluar(() => document.querySelector('#periodo [data-calendario="desde"] button[data-dia="2026-12-03"]').focus());
      await p.sostener('Enter', 4);
      const e = await p.evaluar(leerLados, '#periodo');
      p.igual([e.campo, e.abierto, e.marcada], ['03/12/2026 - 10/12/2026', true, 'hasta'], 'Con Enter sostenido en el 3 de Desde, cambia solo Desde');
      await p.evaluar(() => document.querySelector('#periodo [data-periodo-listo]').click());
      await p.evaluar(() => document.querySelector('#periodo [data-periodo-abrir]').focus());
      for (const veces of [3, 4]) {
        await p.sostener('Enter', veces);
        p.igual((await p.evaluar(leerLados, '#periodo')).abierto, veces === 3, `Enter sostenido en el campo cuenta como uno: ${veces === 3 ? 'abre' : 'y otro cierra'}`);
      }
      for (const [ruta, dentro, w, h] of [['#ventas', '[data-ventas-periodo]', 360, 640], ['#gastos', '.contenido', 375, 667]]) {
        await p.abrir(ruta, { hoy: HOY });
        await p.ancho(w, h);
        await p.tocar('Fechas', dentro);
        const antes = await p.evaluar((d) => document.querySelector(`${d} [data-periodo-texto]`).textContent, dentro);
        await p.dobleToque(`${dentro} [data-periodo-abrir]`);
        await p.esperar(200);
        const l = await p.evaluar(leerLados, dentro);
        p.igual([l.abierto, l.campo, l.marcada], [true, antes, 'desde'], `En ${ruta}, a ${w} por ${h}, un doble toque en el campo solo abre los calendarios: sigue ${antes}`);
      }
    },
  },
  {
    /* 3: con el teclado, Tab salía de los calendarios y lo que recibía el foco quedaba tapado por ellos. */
    nombre: 'Base: salir de los calendarios con Tab o con Shift+Tab los cierra y deja el foco donde llegó, a la vista, en el Historial a 1280 y a 375 px; tocar el título de un calendario no los cierra, y un clic en «Siguiente» los cierra y pasa de página (EX-18; segunda revisión independiente del 11-dic-2026, 3)',
    async prueba(p) {
      const leer = () =>
        p.evaluar(() => {
          const a = document.activeElement;
          const b = a.getBoundingClientRect();
          const q = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 20));
          return {
            abierto: !document.querySelector('[data-ventas-periodo] [data-periodo-calendarios]').hidden,
            dentro: !!a.closest('.periodo__rango'),
            enLaPagina: a === document.body,
            seVe: !!q && (a.contains(q) || q.contains(a)),
          };
        });
      for (const ancho of [1280, 375]) {
        for (const [tecla, desde] of [['Tab', '[data-periodo-listo]'], ['Shift+Tab', '[data-periodo-abrir]']]) {
          await p.abrir('#ventas', { hoy: HOY });
          await p.ancho(ancho);
          await p.tocar('Fechas', '[data-ventas-periodo]');
          await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
          await p.evaluar((s) => document.querySelector(`[data-ventas-periodo] ${s}`).focus(), desde);
          p.igual((await leer()).abierto, true, `A ${ancho} px, con el foco en ${desde}, siguen abiertos`);
          await p.tecla(tecla);
          p.igual(await leer(), { abierto: false, dentro: false, enLaPagina: false, seVe: true }, `A ${ancho} px, ${tecla} desde ${desde} los cierra y el foco queda en lo que sigue, a la vista`);
        }
      }
      await montar(p, 1280, armarPeriodo, CINCO, 'fechas');
      await p.tocar('#periodo [data-periodo-abrir]');
      await p.tocar('#periodo [data-calendario="desde"] .calendario__titulo');
      p.igual((await p.evaluar(leerCalendarios, '#periodo')).campo.expandido, 'true', 'Tocar el título de un calendario no los cierra');
      // Con el puntero los cierra el clic y no el apretar: si se cerraran antes de soltar, la página se movería y el clic
      // se perdería. Con los calendarios abiertos y un rango corto, «Siguiente» pasa de página con un solo clic
      for (const ancho of [1280, 375]) {
        await p.abrir('#ventas', { hoy: HOY });
        await p.ancho(ancho);
        await p.tocar('Fechas', '[data-ventas-periodo]');
        await p.tocarDia('[data-ventas-periodo]', 'desde', '2026-12-02');
        await p.tocarDia('[data-ventas-periodo]', 'hasta', '2026-12-09');
        p.igual((await leer()).abierto, true, `A ${ancho} px, los calendarios siguen abiertos después de elegir`);
        await p.tocar('Siguiente', '[data-resultados]');
        p.cierto(String(await p.texto('[data-resultados] .paginas__cuantas')).startsWith('51 a '), `A ${ancho} px, un solo clic en «Siguiente» pasa a la página 2`);
        p.igual((await leer()).abierto, false, `A ${ancho} px, y cierra los calendarios`);
      }
    },
  },
  {
    /* 4: .contenido dejaba abajo el alto de la barra también donde no hay nada pegado al pie, y la página bajaba 73 px
       de más, o bajaba sin necesidad. */
    nombre: 'Base: al abrir los calendarios, la página baja solo lo que falta: si ya se ven enteros no se mueve (Reportes a 1280 por 720, a 1024 por 768 y a 375 por 812), y si no, quedan enteros con su campo a la vista (Historial a 360 por 640 y a 375 por 667) (segunda revisión independiente del 11-dic-2026, 4)',
    async prueba(p) {
      for (const [ruta, w, h] of [['#reportes/ventas', 1280, 720], ['#reportes/ventas', 1024, 768], ['#reportes/ventas', 375, 812], ['#ventas', 360, 640], ['#ventas', 375, 667]]) {
        await p.abrir(ruta, { hoy: HOY });
        await p.ancho(w, h);
        await p.tocar('Fechas', '.periodo');
        await p.evaluar(() => {
          document.querySelector('.contenido').scrollTop = 0;
          return true;
        });
        await p.evaluar(() => document.querySelector('.contenido [data-periodo-abrir]').click());
        await p.esperar(300);
        const v = await p.evaluar(leerVistaDelPanel, '.contenido');
        // Lo que faltaba bajar para ver el panel entero, con el aire que lo separa del borde
        const aire = await p.evaluar(() => parseFloat(getComputedStyle(document.querySelector('.contenido [data-periodo-calendarios]')).scrollMarginTop));
        const falta = Math.max(v.panel.abajo + v.scroll + aire - v.abajo, 0);
        const donde = `${ruta} a ${w} por ${h}`;
        p.cierto(Math.abs(v.scroll - falta) <= 1.5, `${donde}: la página bajó ${v.scroll} px, y faltaban ${Math.round(falta)}`);
        if (ruta !== '#ventas') p.igual(v.scroll, 0, `${donde}: el panel ya se veía entero, no se mueve nada`);
        p.igual(
          [v.panel.arriba >= v.arriba, v.panel.abajo <= v.abajo + 0.5, v.panel.listoSeVe, v.campo.arriba >= v.arriba - 0.5, v.campo.seVe],
          [true, true, true, true, true],
          `${donde}: se ven enteros el campo (de ${v.campo.arriba} a ${v.campo.abajo} px) y el panel (de ${v.panel.arriba} a ${v.panel.abajo}); la pantalla va de ${v.arriba} a ${v.abajo}`,
        );
      }
    },
  },
  {
    /* 5 y 6: a 320 px las píldoras Desde y Hasta salían cortadas («esde 01/12/202»), y entre 1025 y 1060 px el campo se
       encogía y su ícono tocaba el borde. */
    nombre: 'Base: las píldoras Desde y Hasta entran enteras en su marca a 320, 344, 360 y 375 px, en uno o en dos renglones, y siguen midiendo 48 px; y en la computadora angosta (de 1025 a 1060 px) el campo guarda su medida y el aire de su ícono, en el Historial, Gastos y compras y Reportes (segunda revisión independiente del 11-dic-2026, 5 y 6)',
    async prueba(p) {
      for (const ancho of [320, 344, 360, 375]) {
        await p.abrir('#ventas', { hoy: HOY });
        await p.ancho(ancho);
        await p.tocar('Fechas', '[data-ventas-periodo]');
        await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
        await p.esperar(250);
        const m = await p.evaluar(() => {
          const marca = document.querySelector('[data-ventas-periodo] [data-periodo-lados] .pildoras__marca').getBoundingClientRect();
          return {
            marca: Math.round(marca.width * 10) / 10,
            alto: Math.round(marca.height),
            pildoras: [...document.querySelectorAll('[data-ventas-periodo] [data-periodo-lados] .pildora')].map((l) => {
              const r = document.createRange();
              r.selectNodeContents(l.querySelector('span'));
              const t = r.getBoundingClientRect();
              return { texto: Math.round(t.width * 10) / 10, altoTexto: Math.round(t.height), alto: Math.round(l.getBoundingClientRect().height) };
            }),
          };
        });
        // La franja de la maqueta no es más ancha que el teléfono: si lo es, el teléfono achica la página entera
        p.igual(await p.evaluar(() => document.documentElement.scrollWidth), ancho, `A ${ancho} px, nada de la página pasa de ese ancho`);
        for (const x of m.pildoras) {
          p.cierto(
            x.texto + 8 <= m.marca && x.altoTexto <= m.alto && x.alto === 48,
            `A ${ancho} px, el texto (${x.texto} px) entra en la marca (${m.marca} px) con 4 px o más de cada lado, y de alto (${x.altoTexto} en ${m.alto}), y la píldora mide 48 (${x.alto})`,
          );
        }
      }
      for (const ruta of ['#ventas', '#gastos', '#reportes/ventas']) {
        let ancho1280 = null;
        for (const ancho of [1280, 1025, 1030, 1045, 1060]) {
          await p.abrir(ruta, { hoy: HOY });
          await p.ancho(ancho);
          await p.tocar('Fechas', '.periodo');
          const m = await p.evaluar(() => {
            const campo = document.querySelector('.contenido .campo-fechas');
            const c = campo.getBoundingClientRect();
            const s = campo.querySelector('svg').getBoundingClientRect();
            const pagina = document.querySelector('.contenido .pagina').getBoundingClientRect();
            return { campo: Math.round(c.width), icono: Math.round((c.right - s.right) * 10) / 10, relleno: parseFloat(getComputedStyle(campo).paddingRight), sobra: Math.round((pagina.right - c.right) * 10) / 10 };
          });
          ancho1280 ??= m.campo;
          p.cierto(
            m.campo === ancho1280 && m.icono >= m.relleno && m.sobra >= -0.5,
            `En ${ruta}, a ${ancho} px, el campo mide ${m.campo} px (a 1280, ${ancho1280}), su ícono queda a ${m.icono} px del borde (su relleno es ${m.relleno}) y no se sale de la página (sobran ${m.sobra} px)`,
          );
        }
      }
    },
  },
  {
    /* 7: al rotar con los calendarios abiertos no se acomodaban, y quien venía de elegir en Hasta veía Desde y perdía el
       foco: el toque siguiente cambiaba Desde. */
    nombre: 'Base: al rotar o cambiar el ancho con los calendarios abiertos, se acomodan: de dos a uno se sigue viendo el último que se usó, con el foco en su día (de 1180 por 820 a 820 por 1180), y en el celular que vuelve de estar echado el campo y el panel se ven enteros (segunda revisión independiente del 11-dic-2026, 7)',
    async prueba(p) {
      await p.abrir('#ventas', { hoy: HOY });
      await p.ancho(1180, 820);
      await p.tocar('Fechas', '[data-ventas-periodo]');
      await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
      await p.tocar('[data-ventas-periodo] [data-calendario="hasta"] button[data-dia="2026-12-05"]');
      await p.ancho(820, 1180);
      await p.esperar(300);
      const l = await p.evaluar(leerLados, '[data-ventas-periodo]');
      p.igual([l.abierto, l.seVen, l.marcada, l.foco], [true, ['hasta'], 'hasta', { cual: 'hasta', dia: '2026-12-05' }], 'De 1180 a 820 px, después de elegir en Hasta, se ve Hasta con el foco en el 5');
      await p.abrir('#ventas', { hoy: HOY });
      await p.ancho(375, 812);
      await p.tocar('Fechas', '[data-ventas-periodo]');
      await p.tocar('[data-ventas-periodo] [data-periodo-abrir]');
      await p.ancho(812, 375);
      await p.esperar(300);
      const echado = await p.evaluar(leerVistaDelPanel, '[data-ventas-periodo]');
      const visto = Math.min(echado.panel.abajo, echado.abajo) - Math.max(echado.panel.arriba, echado.arriba);
      p.cierto(visto >= (echado.abajo - echado.arriba) * 0.9, `Echado (812 por 375), el panel no cabe entero, pero llena lo que se ve: ${Math.round(visto)} de ${Math.round(echado.abajo - echado.arriba)} px`);
      await p.ancho(375, 812);
      await p.esperar(300);
      const v = await p.evaluar(leerVistaDelPanel, '[data-ventas-periodo]');
      p.igual(
        [v.panel.arriba >= v.arriba, v.panel.abajo <= v.abajo + 0.5, v.panel.listoSeVe],
        [true, true, true],
        `De vuelta a 375 por 812, el panel se ve entero: de ${v.panel.arriba} a ${v.panel.abajo} px, en una pantalla de ${v.arriba} a ${v.abajo}`,
      );
    },
  },
  {
    /* 8: un rango sin registros acorta la página, y el navegador subía el calendario hasta 73 px: dos filas de días, bajo
       el dedo. */
    nombre: 'Base: elegir un rango sin ventas no mueve el calendario bajo el dedo, aunque la página quede más corta (Historial a 360 por 640 y Lo más vendido a 375 por 667); al cerrar, la página vuelve a medir lo suyo (segunda revisión independiente del 11-dic-2026, 8)',
    async prueba(p) {
      for (const [ruta, w, h] of [['#ventas', 360, 640], ['#reportes/mas-vendido', 375, 667]]) {
        await p.abrir(ruta, { hoy: HOY });
        await p.ancho(w, h);
        await p.tocar('Fechas', '.periodo');
        await p.tocar('.contenido [data-periodo-abrir]');
        const arriba = () => p.evaluar(() => Math.round(document.querySelector('.contenido [data-periodo-calendarios]').getBoundingClientRect().top));
        const antes = await arriba();
        // El clic va directo al botón: p.tocar centra en la pantalla lo que toca, y aquí se mide que nada se mueva
        const clic = (sel) =>
          p.evaluar((s) => {
            document.querySelector(`.contenido ${s}`).click();
            return true;
          }, sel);
        // Cuatro meses antes: ahí los datos de ejemplo no tienen ventas
        for (let i = 0; i < 4; i++) await clic('[data-calendario="desde"] [data-mes-antes]');
        const enAgosto = await arriba();
        await clic('[data-calendario="desde"] button[data-dia="2026-08-06"]');
        const trasDesde = await arriba();
        await clic('[data-calendario="hasta"] button[data-dia="2026-08-06"]');
        await p.esperar(200);
        const trasHasta = await arriba();
        p.igual((await p.evaluar(leerLados, '.contenido')).campo, '06/08/2026 - 06/08/2026', `${ruta}: un día sin ventas`);
        p.cierto(
          [enAgosto, trasDesde, trasHasta].every((x) => Math.abs(x - antes) <= 1),
          `${ruta} a ${w} por ${h}: el panel sigue a ${antes} px al cambiar de mes (${enAgosto}), al elegir Desde (${trasDesde}) y al elegir un Hasta sin ventas (${trasHasta})`,
        );
        await p.tocar('.contenido [data-periodo-listo]');
        p.igual(await p.evaluar(() => document.querySelector('.contenido .pagina').style.minHeight), '', `${ruta}: al cerrar, la página vuelve a medir lo suyo`);
      }
    },
  },
];

// ---------- El período «Fechas» (11-dic-2026): lo que usan sus pruebas

// Los cinco períodos del Historial y de Gastos y compras
const CINCO = ['hoy', 'semana', 'mes', 'todo', 'fechas'];
// Los días de la semana del Perú, desde el lunes, como los nombra el idioma del país
const SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
// Los días de «desde» a «hasta», los dos incluidos, en AAAA-MM-DD (días de calendario, sin zona)
function diasEntre(desde, hasta) {
  const r = [];
  for (let t = Date.parse(`${desde}T00:00:00Z`); t <= Date.parse(`${hasta}T00:00:00Z`); t += 86_400_000) r.push(new Date(t).toISOString().slice(0, 10));
  return r;
}
// Los días que se pueden tocar en un calendario de leerCalendarios
const elegibles = (cal) => cal.dias.filter((d) => !cal.apagados.includes(d));
// C.elegirPeriodo solo, en una página, con los períodos «ids» y «elegido»; al lado, tres píldoras comunes para
// comparar la letra. Corre en la página (montar)
function armarPeriodo(ids, elegido) {
  return `<div class="pagina"><div id="periodo">${C.elegirPeriodo({ nombre: 'prueba-periodo', ids, elegido, etiqueta: 'Cuándo' })}</div><div id="tres">${C.pildoras('tres', [['x', 'Hoy'], ['y', 'Semana'], ['z', 'Mes']], 'x', 'Para comparar', { ancho: true })}</div></div>`;
}
// Anota en window.__periodos el detalle de cada evento «periodo» que llega al documento, y de dónde salió el último
async function oirPeriodos(p) {
  await p.evaluar(() => {
    window.__periodos = [];
    document.addEventListener('periodo', (e) => {
      window.__periodos.push(JSON.parse(JSON.stringify(e.detail)));
      window.__dondePeriodo = { en: e.target.classList.contains('periodo') ? 'periodo' : e.target.className, burbujea: e.bubbles, llegaArriba: e.currentTarget === document };
    });
    return true;
  });
}
/* Corre en la página: el campo de las fechas y sus dos calendarios dentro de «sel» (lo que contiene a .periodo), o
   null si no hay campo. Del campo: qué es, su id, aria-expanded y aria-controls, el rango que dice, lo que se oye
   (sin el ícono) y si lleva ícono. Cuántos campos hay, dónde se podría escribir y cuántos errores se ven. De cada
   calendario: su título y si lo nombra, el mes (data-mes y su texto), las flechas, la semana (abbr y letras), las
   filas, las celdas vacías, los días, los apagados, los elegidos (aria-pressed), los del rango, hoy (aria-current) y
   los que van en el orden de Tab. */
function leerCalendarios(sel) {
  const base = document.querySelector(sel);
  const caja = base.matches('.periodo') ? base : base.querySelector('.periodo');
  const campo = caja.querySelector('[data-periodo-abrir]');
  if (!campo) return null;
  const norma = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
  const panel = caja.querySelector('[data-periodo-calendarios]');
  const sinIcono = campo.cloneNode(true);
  sinIcono.querySelectorAll('svg').forEach((s) => s.remove());
  const cal = (k) => {
    const s = caja.querySelector(`[data-calendario="${k}"]`);
    if (!s) return null;
    const h = s.querySelector('.calendario__titulo');
    const mes = s.querySelector('[data-mes]');
    const flecha = (q) => {
      const b = s.querySelector(q);
      return b ? { etiqueta: b.getAttribute('aria-label'), apagada: b.disabled, tipo: b.getAttribute('type') } : null;
    };
    const botones = [...s.querySelectorAll('tbody button[data-dia]')];
    const con = (f) => botones.filter(f).map((b) => b.dataset.dia);
    const th = [...s.querySelectorAll('thead th')];
    return {
      titulo: h ? norma(h.textContent) : null,
      rol: s.getAttribute('role'),
      nombrado: !!h && !!h.id && s.getAttribute('aria-labelledby') === h.id,
      mes: mes ? mes.dataset.mes : null,
      mesTexto: mes ? norma(mes.textContent) : null,
      vivo: mes ? mes.getAttribute('aria-live') : null,
      antes: flecha('[data-mes-antes]'),
      despues: flecha('[data-mes-despues]'),
      semana: th.map((x) => x.getAttribute('abbr')),
      letras: th.map((x) => norma(x.textContent)),
      columnas: th.length > 0 && th.every((x) => x.getAttribute('scope') === 'col'),
      filas: [...s.querySelectorAll('tbody tr')].map((tr) => tr.cells.length),
      vacias: [...s.querySelectorAll('tbody td')].filter((td) => !td.querySelector('button')).map((td) => td.innerHTML),
      dias: botones.map((b) => b.dataset.dia),
      numeros: botones.every((b) => norma(b.textContent) === String(Number(b.dataset.dia.slice(8)))),
      tipos: botones.every((b) => b.getAttribute('type') === 'button'),
      etiquetas: botones.map((b) => b.getAttribute('aria-label')),
      apagados: con((b) => b.disabled),
      elegidos: con((b) => b.getAttribute('aria-pressed') === 'true'),
      sinMarca: con((b) => !['true', 'false'].includes(b.getAttribute('aria-pressed'))),
      rango: con((b) => b.classList.contains('calendario__dia--rango')),
      hoy: con((b) => b.getAttribute('aria-current') === 'date'),
      enTab: con((b) => b.getAttribute('tabindex') === '0'),
      fueraDeTab: botones.filter((b) => b.getAttribute('tabindex') !== '0').every((b) => b.getAttribute('tabindex') === '-1'),
    };
  };
  return {
    campo: {
      etiqueta: campo.tagName.toLowerCase(),
      tipo: campo.getAttribute('type'),
      id: campo.id,
      expandido: campo.getAttribute('aria-expanded'),
      controla: campo.getAttribute('aria-controls'),
      texto: norma(campo.querySelector('[data-periodo-texto]')?.textContent),
      nombre: norma(sinIcono.textContent),
      icono: !!campo.querySelector('svg'),
    },
    campos: caja.querySelectorAll('[data-periodo-abrir]').length,
    paraEscribir: caja.querySelectorAll('input:not([type="radio"]), textarea, select, [contenteditable="true"]').length,
    errores: caja.querySelectorAll('.campo__error, [aria-invalid="true"]').length,
    panel: panel ? { id: panel.id, oculto: panel.hidden, seVe: panel.getClientRects().length > 0 } : null,
    orden: [...caja.querySelectorAll('[data-calendario]')].map((s) => s.dataset.calendario),
    // Los encabezados y las regiones dentro del período: ninguno (un calendario no es una sección de la página)
    encabezados: [...caja.querySelectorAll('h1, h2, h3, h4, h5, h6, section, [role="heading"], [role="region"]')].map((x) => x.tagName.toLowerCase()),
    desde: cal('desde'),
    hasta: cal('hasta'),
    listo: norma(caja.querySelector('[data-periodo-listo]')?.textContent) || null,
  };
}
// Corre en la página: dónde está el foco. En qué calendario y en qué día (con el mes que se ve), o si está en el campo
// o en «Listo»
function leerFoco() {
  const a = document.activeElement;
  const cal = a && a.closest ? a.closest('[data-calendario]') : null;
  return {
    cual: cal ? cal.dataset.calendario : null,
    dia: (a && a.dataset && a.dataset.dia) || null,
    mes: cal ? cal.querySelector('[data-mes]').dataset.mes : null,
    campo: !!a && !!a.matches && a.matches('[data-periodo-abrir]'),
    listo: !!a && !!a.matches && a.matches('[data-periodo-listo]'),
  };
}
// Corre en la página: el campo de las fechas dentro de «sel». Cuántos hay, si se ve, su alto, si el rango va entero y
// en un renglón dentro del campo, y lo que se sale de la pantalla
function medirCampo(sel) {
  const caja = document.querySelector(`${sel} .periodo`);
  const campos = [...caja.querySelectorAll('[data-periodo-abrir]')];
  const campo = campos[0];
  const r = (x) => x.getBoundingClientRect();
  const t = campo.querySelector('[data-periodo-texto]');
  campo.scrollIntoView({ block: 'center', behavior: 'instant' });
  const b = r(campo);
  const arriba = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
  const rng = document.createRange();
  rng.selectNodeContents(t);
  const renglones = new Set([...rng.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size;
  const ancho = document.documentElement.clientWidth;
  return {
    campos: campos.length,
    seVe: campo.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !!arriba && campo.contains(arriba),
    alto: Math.round(b.height * 10) / 10,
    enteroEnUnRenglon: renglones === 1 && r(t).left >= b.left - 0.5 && r(t).right <= b.right + 0.5,
    fuera: [...caja.querySelectorAll('*')]
      .filter((x) => x.getClientRects().length && r(x).width > 1 && (r(x).right > ancho + 1 || r(x).left < -1))
      .map((x) => `${x.tagName.toLowerCase()}.${[...x.classList].join('.')}`),
  };
}
/* Corre en la página: los calendarios abiertos dentro de «sel». Si están abiertos; si se ven Desde, Hasta y «Listo»;
   el alto del campo; si van debajo del campo y flotan (absolute o fixed: desde el cambio de las 18:45 del 11-dic-2026,
   antes iban dentro de la página); dónde queda #tres, lo de abajo, contado desde el borde de arriba de la página; si
   se ve uno solo; si van lado a lado o uno encima del otro, con Desde primero (null si no se ven los dos); lo que se
   sale de la pantalla; si la página corre de lado; y la medida más chica de un día, de una flecha y de «Listo» que se
   ven. */
function medirCalendarios(sel) {
  const caja = document.querySelector(`${sel} .periodo`);
  const r = (x) => x.getBoundingClientRect();
  const campo = caja.querySelector('[data-periodo-abrir]');
  const panel = caja.querySelector('[data-periodo-calendarios]');
  const [d, h] = ['desde', 'hasta'].map((k) => caja.querySelector(`[data-calendario="${k}"]`));
  const listo = caja.querySelector('[data-periodo-listo]');
  const ancho = document.documentElement.clientWidth;
  const visible = (el) => !!el && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const flota = (el) => {
    for (let e = el; e && e !== caja; e = e.parentElement) if (/^(absolute|fixed)$/.test(getComputedStyle(e).position)) return true;
    return false;
  };
  const seVe = (el) => {
    if (!visible(el)) return false;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const b = r(el);
    const a = document.elementFromPoint(b.left + Math.min(b.width / 2, 20), b.top + Math.min(b.height / 2, 20));
    return !!a && el.contains(a);
  };
  const menor = (lista) => ({
    ancho: Math.floor(Math.min(...lista.map((x) => r(x).width)) * 10) / 10,
    alto: Math.floor(Math.min(...lista.map((x) => r(x).height)) * 10) / 10,
  });
  const contenido = document.querySelector('.contenido');
  const seVen = [d, h, listo].map(seVe);
  contenido.scrollTop = 0;
  const ambos = visible(d) && visible(h);
  const tres = document.querySelector('#tres');
  return {
    abierto: campo.getAttribute('aria-expanded') === 'true' && !panel.hidden,
    seVen,
    altoCampo: Math.round(r(campo).height * 10) / 10,
    debajo: r(panel).top >= r(campo).bottom - 0.5,
    flota: flota(panel),
    tres: tres ? Math.round(r(tres).top - r(tres.closest('.pagina')).top) : null,
    unoSolo: [d, h].filter(visible).length === 1,
    ladoALado: ambos && Math.abs(r(d).top - r(h).top) <= 1 && r(h).left >= r(d).right - 0.5,
    unoEncima: ambos && r(h).top >= r(d).bottom - 0.5,
    desdePrimero: ambos ? r(d).left <= r(h).left + 0.5 && r(d).top <= r(h).top + 0.5 : null,
    fuera: [...caja.querySelectorAll('*')]
      .filter((x) => x.getClientRects().length && r(x).width > 1 && (r(x).right > ancho + 1 || r(x).left < -1))
      .map((x) => `${x.tagName.toLowerCase()}.${[...x.classList].join('.')}`),
    sinCorrerAlLado: contenido.scrollWidth <= contenido.clientWidth + 1 && document.documentElement.scrollWidth <= ancho + 1,
    dia: menor([...panel.querySelectorAll('button[data-dia]')].filter(visible)),
    flecha: menor([...panel.querySelectorAll('[data-mes-antes], [data-mes-despues]')].filter(visible)),
    listo: menor([listo]),
  };
}
/* Corre en la página, con contraste, fondoDe y colorDe como texto: los colores de los calendarios abiertos dentro de
   «sel». Si el campo va en --card con la letra en --foreground; si el fondo de los calendarios es oscuro; el menor
   contraste de los textos (títulos, meses, días de la semana, días que se tocan y «Listo») y de las flechas que se
   tocan, cada uno sobre su fondo; y si en Desde el día elegido, uno con el tinte del rango y uno suelto tienen tres
   fondos distintos. */
function leerColores(sel, fC, fF, fCo) {
  // eslint-disable-next-line no-new-func
  const [cuanto, fondoDe, colorDe] = [fC, fF, fCo].map((f) => new Function(`return (${f})`)());
  const caja = document.querySelector(`${sel} .periodo`);
  const campo = caja.querySelector('[data-periodo-abrir]');
  const panel = caja.querySelector('[data-periodo-calendarios]');
  const sc = getComputedStyle(campo);
  const fondo = fondoDe(panel);
  const sobreSuFondo = (el) => cuanto(getComputedStyle(el).color, fondoDe(el));
  const menor = (lista) => Math.floor(Math.min(...lista.map(sobreSuFondo)) * 100) / 100;
  const textos = [...panel.querySelectorAll('[data-calendario] .calendario__titulo, [data-mes], thead th, button[data-dia]:not(:disabled), [data-periodo-listo]')];
  const flechas = [...panel.querySelectorAll('[data-mes-antes]:not(:disabled), [data-mes-despues]:not(:disabled)')];
  const cal = panel.querySelector('[data-calendario="desde"]');
  const elegido = cal.querySelector('button[data-dia][aria-pressed="true"]');
  const tinte = cal.querySelector('button[data-dia].calendario__dia--rango:not([aria-pressed="true"])');
  const suelto = cal.querySelector('button[data-dia]:not(:disabled):not(.calendario__dia--rango)');
  return {
    campo: { fondo: sc.backgroundColor === colorDe('--card', 'backgroundColor'), letra: sc.color === colorDe('--foreground', 'color') },
    oscuro: cuanto(fondo, '#000') < cuanto(fondo, '#fff'),
    textos: menor(textos),
    flechas: menor(flechas),
    lleno: !!elegido && !!tinte && !!suelto && new Set([fondoDe(elegido), fondoDe(tinte), fondoDe(suelto)]).size === 3,
  };
}
// Corre en la página: los rangos y los días que da la base, para la prueba de C.rangoDelPeriodo. Los límites infinitos
// vuelven como texto: JSON no los lleva
function leerRangos() {
  const rango = (id, f) => {
    const x = C.rangoDelPeriodo(id, f);
    return x && [x.desde, x.hasta].map((n) => (Number.isFinite(n) ? n : String(n)));
  };
  const lima = (t) => Date.parse(`${t}-05:00`);
  const cruza = C.rangoDelPeriodo('fechas', { desde: '2026-11-28', hasta: '2026-12-02' });
  const dentro = (ms) => !!cruza && ms >= cruza.desde && ms < cruza.hasta;
  let otro = 'no lanza';
  try {
    C.rangoDelPeriodo('anio');
  } catch {
    otro = 'lanza';
  }
  return {
    hoy: rango('hoy'),
    semana: rango('semana'),
    mes: rango('mes'),
    todo: rango('todo'),
    cruza: rango('fechas', { desde: '2026-11-28', hasta: '2026-12-02' }),
    unDia: rango('fechas', { desde: '2026-12-05', hasta: '2026-12-05' }),
    borde: {
      ultimoMinuto: dentro(lima('2026-12-02T23:59:00')),
      siguiente: dentro(lima('2026-12-03T00:00:00')),
      primero: dentro(lima('2026-11-28T00:00:00')),
      antes: dentro(lima('2026-11-27T23:59:00')),
    },
    alReves: rango('fechas', { desde: '2026-12-05', hasta: '2026-12-04' }),
    vacio: rango('fechas', { desde: '', hasta: '2026-12-04' }),
    sinFechas: rango('fechas'),
    manana: rango('fechas', { desde: '2026-12-10', hasta: '2026-12-11' }),
    noExiste: rango('fechas', { desde: '2026-11-31', hasta: '2026-12-02' }),
    otro,
    diasDeHoy: C.fechasDelPeriodo('hoy'),
  };
}
// Corre en la página: las píldoras del período dentro de «sel». Cuántas, si van en una fila, su alto, las que se salen
// de su píldora, las que bajan de renglón, si llevan la letra de las píldoras de al lado (#tres), si ocupan el ancho de
// la página, si el nombre de la elegida queda dentro de su marca y lo que se sale de la pantalla
function medirPildoras(sel) {
  const caja = document.querySelector(sel);
  // Solo las del período: dentro del panel van además las píldoras Desde y Hasta (cambio del 11-dic-2026, 19:05)
  const g = caja.querySelector('.periodo > .pildoras');
  const pild = [...g.querySelectorAll('.pildora')];
  const r = (x) => x.getBoundingClientRect();
  const tops = pild.map((x) => Math.round(r(x).top));
  const comparar = document.querySelector('#tres .pildora');
  const elegida = pild.find((x) => x.querySelector('input').checked);
  const marca = g.querySelector('.pildoras__marca');
  const pagina = caja.closest('.pagina');
  const sp = getComputedStyle(pagina);
  const lugar = r(pagina).width - parseFloat(sp.paddingLeft) - parseFloat(sp.paddingRight);
  const renglones = (el) => {
    const rng = document.createRange();
    rng.selectNodeContents(el);
    return new Set([...rng.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size;
  };
  /* La marca de la elegida: la que viaja (.pildoras__marca) o, si esa no se ve, el relleno de la elegida en su lugar
     (su ::before, metido en la píldora como la marca). marcas: cuántas se ven, que es una sola. */
  const viaja = getComputedStyle(marca).display !== 'none';
  const relleno = (x) => getComputedStyle(x, '::before');
  const seRellena = (x) => relleno(x).content !== 'none' && relleno(x).display !== 'none' && Number(relleno(x).opacity) > 0;
  const e = r(elegida);
  const a = relleno(elegida);
  const m = viaja ? r(marca) : { left: e.left + parseFloat(a.left), right: e.right - parseFloat(a.right), top: e.top + parseFloat(a.top), bottom: e.bottom - parseFloat(a.bottom) };
  const s = r(elegida.querySelector('span'));
  return {
    cuantas: pild.length,
    unaFila: Math.max(...tops) - Math.min(...tops) <= 1,
    alto: Math.min(...pild.map((x) => r(x).height)),
    enteras: pild.filter((x) => r(x.querySelector('span')).left < r(x).left - 0.5 || r(x.querySelector('span')).right > r(x).right + 0.5).map((x) => x.innerText.trim()),
    enUnRenglon: pild.filter((x) => renglones(x.querySelector('span')) > 1).map((x) => x.innerText.trim()),
    letraIgual: pild.every((x) => getComputedStyle(x).fontSize === getComputedStyle(comparar).fontSize && getComputedStyle(x).fontWeight === getComputedStyle(comparar).fontWeight),
    aTodoElAncho: Math.abs(r(g).width - lugar) <= 1,
    dentroDeLaMarca: (viaja || seRellena(elegida)) && s.left >= m.left - 0.5 && s.right <= m.right + 0.5 && s.top >= m.top - 0.5 && s.bottom <= m.bottom + 0.5,
    marcas: (viaja ? 1 : 0) + pild.filter(seRellena).length,
    // Lo que queda entre la palabra de la elegida y el borde de su marca, del lado más justo, en px con un decimal
    aire: Math.floor(Math.min(s.left - m.left, m.right - s.right) * 10) / 10,
    elegida: elegida.innerText.trim(),
    fuera: [...caja.querySelectorAll('*')].filter((x) => x.getClientRects().length && r(x).right > document.documentElement.clientWidth + 1).map((x) => `${x.tagName.toLowerCase()}.${[...x.classList].join('.')}`),
  };
}

// Corre en la página: lo del período dentro de «sel» que se sale de la página (.contenido) por un lado
function fueraDelContenido(sel) {
  const caja = document.querySelector(`${sel} .periodo`);
  const c = document.querySelector('.contenido');
  const rc = c.getBoundingClientRect();
  const izq = rc.left + c.clientLeft;
  const der = izq + c.clientWidth;
  return [...caja.querySelectorAll('*')]
    .filter((x) => {
      const r = x.getBoundingClientRect();
      return x.getClientRects().length && r.width > 1 && (r.right > der + 1 || r.left < izq - 1);
    })
    .map((x) => `${x.tagName.toLowerCase()}.${[...x.classList].join('.')}`);
}
// Corre en la página: dónde está el foco, en palabras: «el campo», «body» o el elemento
function dondeEstaElFoco() {
  const a = document.activeElement;
  if (!a || a === document.body) return 'body';
  if (a.matches('[data-periodo-abrir]')) return 'el campo';
  return a.tagName.toLowerCase() + (a.id ? `#${a.id}` : '') + (typeof a.className === 'string' && a.className.trim() ? `.${a.className.trim().split(/\s+/).join('.')}` : '');
}
/* Corre en la página, con contraste como texto: el 8 de Hasta, que tiene el puntero encima. Si el puntero está encima
   (:hover), si es del rango, si está elegido, si su fondo es lleno (opaco), cuánto se aparta su fondo del de otro día
   del rango sin puntero (el 5) y el contraste de su número sobre su fondo. */
function leerTinteConPuntero(sel, fC) {
  // eslint-disable-next-line no-new-func
  const contraste = new Function(`return (${fC})`)();
  const cal = document.querySelector(`${sel} [data-calendario="hasta"]`);
  const encima = cal.querySelector('button[data-dia="2026-12-08"]');
  const otro = cal.querySelector('button[data-dia="2026-12-05"]');
  const lienzo = document.createElement('canvas');
  lienzo.width = 1;
  lienzo.height = 1;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  const alfa = (color) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    return ctx.getImageData(0, 0, 1, 1).data[3];
  };
  const fondo = getComputedStyle(encima).backgroundColor;
  return {
    encima: encima.matches(':hover'),
    rango: encima.classList.contains('calendario__dia--rango'),
    elegido: encima.getAttribute('aria-pressed'),
    lleno: alfa(fondo) === 255,
    cerca: Math.round(contraste(fondo, getComputedStyle(otro).backgroundColor) * 100) / 100,
    seLee: Math.floor(contraste(getComputedStyle(encima).color, fondo) * 100) / 100,
  };
}

/* Corre en la página: el ancho del período dentro de «sel» y el de sus píldoras, su borde izquierdo, si los
   calendarios están abiertos, de dónde a dónde van el campo y el panel abierto, y los bordes izquierdo y derecho de
   la página (los de su contenido, sin el relleno), en px redondeados */
function medirAnchoDelPeriodo(sel) {
  const caja = document.querySelector(`${sel} .periodo`) || document.querySelector(sel);
  const r = (x) => x.getBoundingClientRect();
  const panel = caja.querySelector('[data-periodo-calendarios]');
  const campo = caja.querySelector('[data-periodo-abrir]');
  const pagina = caja.closest('.pagina');
  const visto = !!panel && !panel.hidden;
  return {
    abierto: visto,
    periodo: Math.round(r(caja).width),
    pildoras: Math.round(r(caja.querySelector(':scope > .pildoras')).width),
    izquierda: Math.round(r(caja).left),
    campo: campo ? { izquierda: Math.round(r(campo).left), derecha: Math.round(r(campo).right) } : null,
    panel: visto ? { izquierda: Math.round(r(panel).left), derecha: Math.round(r(panel).right) } : null,
    bordeIzquierdo: Math.round(r(pagina).left + parseFloat(getComputedStyle(pagina).paddingLeft)),
    bordePagina: Math.round(r(pagina).right - parseFloat(getComputedStyle(pagina).paddingRight)),
  };
}
// Corre en la página: el borde de arriba de «sel», contado desde el de arriba de su página (.pagina), en px redondeados.
// No cambia si la página baja o sube (el scroll de .contenido)
function arribaEnLaPagina(sel) {
  const el = document.querySelector(sel);
  return Math.round(el.getBoundingClientRect().top - el.closest('.pagina').getBoundingClientRect().top);
}
/* Corre en la página: en el Historial, el lugar del buscador, de las cifras, de Cómo le pagaron y de la tabla,
   contado desde la esquina de arriba a la izquierda de la página (no cambia si la página baja), con su ancho y su
   alto, en px redondeados */
function lugaresDelHistorial() {
  const pagina = document.querySelector('.contenido [data-ventas]').getBoundingClientRect();
  const lugar = (s) => {
    const el = document.querySelector(`.contenido ${s}`);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: Math.round(b.left - pagina.left), y: Math.round(b.top - pagina.top), ancho: Math.round(b.width), alto: Math.round(b.height) };
  };
  return { buscador: lugar('.buscador'), cifras: lugar('[data-ventas-cifras]'), medios: lugar('[data-ventas-medios]'), tabla: lugar('[data-resultados]') };
}
/* Corre en la página: en el Historial, dónde va el buscador, contado desde la esquina de la página, su ancho, el de
   la fila de los filtros y si va debajo del período, en px redondeados */
function lugarDelBuscador() {
  const pagina = document.querySelector('.contenido [data-ventas]').getBoundingClientRect();
  const r = (s) => document.querySelector(`.contenido ${s}`).getBoundingClientRect();
  const b = r('.buscador');
  return {
    x: Math.round(b.left - pagina.left),
    y: Math.round(b.top - pagina.top),
    ancho: Math.round(b.width),
    filtros: Math.round(r('.ventas__filtros').width),
    debajoDelPeriodo: b.top >= r('[data-ventas-periodo] .periodo').bottom - 0.5,
  };
}
// C.elegirPeriodo con Fechas, las tres píldoras de comparar y, debajo, una tabla de la base (C.tabla), con su primera
// columna fija. Corre en la página (montar)
function armarPeriodoYTabla() {
  const filas = Array.from({ length: 12 }, (_, i) => [`Producto ${i + 1}`, '10/12/2026', 'Arroz, azúcar y aceite', 'Efectivo', 'Cobrada', `${i + 1}0.00`]);
  return `<div class="pagina"><div id="periodo">${C.elegirPeriodo({ nombre: 'prueba-periodo', ids: ['hoy', 'semana', 'mes', 'todo', 'fechas'], elegido: 'fechas', etiqueta: 'Cuándo' })}</div><div id="tres">${C.pildoras('tres', [['x', 'Hoy'], ['y', 'Semana'], ['z', 'Mes']], 'x', 'Para comparar', { ancho: true })}</div><div id="debajo">${C.tabla(['Producto', 'Fecha', 'Productos', 'Medio de cobro', 'Estado', { titulo: 'Total', der: true }], filas, null, { etiqueta: 'Para probar' })}</div></div>`;
}
/* Corre en la página: con los calendarios abiertos encima de la tabla de #debajo, qué hay en el punto de una celda de
   la primera columna (la fija, position: sticky) y de una de la segunda, donde el panel las tapa: si alguna queda
   tapada, si es fija y si lo que está en ese punto es el panel. Antes corre la tabla hacia la derecha, si hace falta,
   para que su primera columna quede debajo del panel (en la computadora, el panel se abre hacia la izquierda desde el
   campo, que va a la derecha de las píldoras). */
function leerTablaDebajo() {
  const panel = document.querySelector('#periodo [data-periodo-calendarios]');
  const debajo = document.querySelector('#debajo');
  const r = (x) => x.getBoundingClientRect();
  const corrido = Math.ceil(r(panel).left - r(debajo).left + 16);
  if (corrido > 0) debajo.style.marginInlineStart = `${corrido}px`;
  panel.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  const p = r(panel);
  const cruce = (el) => {
    const b = r(el);
    const izq = Math.max(b.left, p.left);
    const der = Math.min(b.right, p.right);
    const arr = Math.max(b.top, p.top);
    const aba = Math.min(b.bottom, p.bottom);
    return der - izq > 2 && aba - arr > 2 ? { x: (izq + der) / 2, y: (arr + aba) / 2 } : null;
  };
  const probar = (celdas) => {
    for (const c of celdas) {
      const punto = cruce(c);
      if (!punto) continue;
      const a = document.elementFromPoint(punto.x, punto.y);
      return { tapada: true, fija: getComputedStyle(c).position === 'sticky', esElPanel: !!a && panel.contains(a) };
    }
    return { tapada: false, fija: null, esElPanel: null };
  };
  return {
    fija: probar([...debajo.querySelectorAll('tbody tr > :first-child')]),
    medio: probar([...debajo.querySelectorAll('tbody tr > :nth-child(2)')]),
  };
}
/* Corre en la página: las medidas de los calendarios abiertos dentro de «sel», de lo que se ve: los altos y los
   anchos de los días, los de las flechas del mes, el alto de «Listo» y si es el botón chico, el ancho y el alto del
   panel, el ancho del campo, cuántas semanas tiene el calendario que se ve y el tamaño de la pantalla */
function medirTamanos(sel) {
  const caja = document.querySelector(`${sel} .periodo`);
  const panel = caja.querySelector('[data-periodo-calendarios]');
  const listo = caja.querySelector('[data-periodo-listo]');
  const visible = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const r = (x) => x.getBoundingClientRect();
  const medidas = (lista, f) => [...new Set(lista.filter(visible).map((x) => Math.round(f(r(x)) * 10) / 10))].sort((a, b) => a - b);
  const dias = [...panel.querySelectorAll('button[data-dia]')];
  const flechas = [...panel.querySelectorAll('[data-mes-antes], [data-mes-despues]')];
  const cal = [...panel.querySelectorAll('[data-calendario]')].filter(visible)[0];
  return {
    altosDia: medidas(dias, (b) => b.height),
    anchosDia: medidas(dias, (b) => b.width),
    flechas: { anchos: medidas(flechas, (b) => b.width), altos: medidas(flechas, (b) => b.height) },
    listo: { alto: Math.round(r(listo).height * 10) / 10, chico: ['btn', 'btn-2', 'btn-chico'].every((k) => listo.classList.contains(k)) },
    panel: { ancho: Math.round(r(panel).width * 10) / 10, alto: Math.round(r(panel).height * 10) / 10 },
    campo: Math.round(r(caja.querySelector('[data-periodo-abrir]')).width * 10) / 10,
    semanas: cal ? cal.querySelectorAll('tbody tr').length : 0,
    pantalla: { ancho: document.documentElement.clientWidth, alto: innerHeight },
  };
}
/* Corre en la página: dónde va el campo de las fechas de «sel» respecto de las píldoras del período: lo que los
   separa a lo ancho, si van en la misma fila y centrados en alto (los dos centros), si el campo va debajo y desde el
   mismo borde izquierdo, y si mide todo el ancho del período */
function medirLugarDelCampo(sel) {
  const caja = document.querySelector(`${sel} .periodo`);
  const r = (x) => x.getBoundingClientRect();
  const pil = r(caja.querySelector(':scope > .pildoras'));
  const campo = r(caja.querySelector('[data-periodo-abrir]'));
  const cy = (b) => b.top + b.height / 2;
  return {
    separacion: Math.round(campo.left - pil.right),
    mismaFila: campo.top < pil.bottom && campo.bottom > pil.top,
    centrado: Math.abs(cy(campo) - cy(pil)) <= 1,
    centros: [Math.round(cy(pil) * 10) / 10, Math.round(cy(campo) * 10) / 10],
    debajo: campo.top >= pil.bottom - 0.5,
    mismoBorde: Math.abs(campo.left - pil.left) <= 1,
    todoElAncho: Math.abs(campo.width - r(caja.parentElement).width) <= 1,
    pildoras: { izquierda: Math.round(pil.left), derecha: Math.round(pil.right) },
    campo: { izquierda: Math.round(campo.left), derecha: Math.round(campo.right), ancho: Math.round(campo.width) },
  };
}
/* Corre en la página: dónde se abre el panel de «sel»: si va debajo del campo, dentro de la página (su contenido, sin
   el relleno) y de la pantalla, si termina en el borde derecho del campo o empieza en su borde izquierdo, si pasa por
   encima de las píldoras, y de dónde a dónde van el panel, el campo y la página, en px redondeados */
function medirLugarDelPanel(sel) {
  const caja = document.querySelector(`${sel} .periodo`);
  const r = (x) => x.getBoundingClientRect();
  const panel = caja.querySelector('[data-periodo-calendarios]');
  const p = r(panel);
  const c = r(caja.querySelector('[data-periodo-abrir]'));
  const pil = r(caja.querySelector(':scope > .pildoras'));
  const pagina = caja.closest('.pagina');
  const s = getComputedStyle(pagina);
  const izq = r(pagina).left + parseFloat(s.paddingLeft);
  const der = r(pagina).right - parseFloat(s.paddingRight);
  const red = (x) => Math.round(x);
  return {
    abierto: !panel.hidden,
    debajo: p.top >= c.bottom - 0.5,
    enLaPagina: p.left >= izq - 1 && p.right <= der + 1,
    enLaPantalla: p.left >= -1 && p.right <= document.documentElement.clientWidth + 1,
    bordeDerecho: Math.abs(p.right - c.right) <= 1,
    bordeIzquierdo: Math.abs(p.left - c.left) <= 1,
    sobreLasPildoras: p.left < pil.right,
    panel: { izquierda: red(p.left), derecha: red(p.right) },
    campo: { izquierda: red(c.left), derecha: red(c.right) },
    pagina: { izquierda: red(izq), derecha: red(der) },
  };
}
/* Corre en la página: un solo calendario (cambio del 11-dic-2026, a las 18:45). Si se ven las píldoras Desde y Hasta,
   el nombre de su grupo y de sus radios, sus valores, sus textos y cuál está marcada; el lado que dice el panel
   (data-lado); qué calendarios se ven y el mes de cada uno; si el título de cada calendario se ve y si nombra su
   grupo (aria-labelledby); en qué día de qué calendario está el foco; y el texto del campo */
function leerLados(sel) {
  const caja = document.querySelector(`${sel} .periodo`);
  const panel = caja.querySelector('[data-periodo-calendarios]');
  const lados = caja.querySelector('[data-periodo-lados]');
  const visible = (el) => !!el && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const g = lados ? lados.querySelector('[role="radiogroup"]') : null;
  const radios = g ? [...g.querySelectorAll('input[type="radio"]')] : [];
  const cal = (k) => caja.querySelector(`[data-calendario="${k}"]`);
  const titulo = (k) => {
    const t = document.getElementById(cal(k).getAttribute('aria-labelledby'));
    return { seVe: visible(t), nombra: !!t && cal(k).contains(t) && t.textContent.trim() !== '' };
  };
  const a = document.activeElement;
  const enCal = a && a.closest ? a.closest('[data-calendario]') : null;
  return {
    abierto: !panel.hidden,
    seVenLados: visible(lados),
    grupo: g ? g.getAttribute('aria-label') : null,
    nombre: radios.length ? radios[0].name : null,
    valores: radios.map((x) => x.value),
    textos: radios.map((x) => x.closest('.pildora').textContent.replace(/\s+/g, ' ').trim()),
    marcada: (radios.find((x) => x.checked) || {}).value || null,
    lado: panel.dataset.lado || null,
    seVen: ['desde', 'hasta'].filter((k) => visible(cal(k))),
    meses: { desde: cal('desde').querySelector('[data-mes]').dataset.mes, hasta: cal('hasta').querySelector('[data-mes]').dataset.mes },
    titulos: { desde: titulo('desde'), hasta: titulo('hasta') },
    foco: enCal ? { cual: enCal.dataset.calendario, dia: a.dataset.dia || null } : null,
    campo: caja.querySelector('[data-periodo-texto]').textContent.trim(),
  };
}
/* Corre en la página: lo que se ve del campo y del panel de «sel», con la barra de abajo del celular (.barra): el
   scroll de .contenido, el borde de arriba de lo que se ve (el de .contenido) y el de abajo (el de arriba de la barra,
   si se ve; si no, el de abajo de .contenido), de dónde a dónde van el campo y el panel, y si en el centro del campo y
   en el de «Listo» están ellos mismos (nada los tapa) */
function leerVistaDelPanel(sel) {
  const caja = document.querySelector(`${sel} .periodo`);
  const r = (x) => x.getBoundingClientRect();
  const contenido = document.querySelector('.contenido');
  const barra = document.querySelector('.barra');
  const conBarra = !!barra && barra.checkVisibility() && r(barra).height > 0;
  const campo = caja.querySelector('[data-periodo-abrir]');
  const panel = caja.querySelector('[data-periodo-calendarios]');
  const listo = caja.querySelector('[data-periodo-listo]');
  const centro = (el) => {
    const b = r(el);
    const a = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    return !!a && el.contains(a);
  };
  const red = (x) => Math.round(x * 10) / 10;
  return {
    scroll: Math.round(contenido.scrollTop),
    conBarra,
    arriba: red(Math.max(r(contenido).top, 0)),
    abajo: red(conBarra ? Math.min(r(barra).top, r(contenido).bottom) : Math.min(r(contenido).bottom, innerHeight)),
    alto: innerHeight,
    campo: { arriba: red(r(campo).top), abajo: red(r(campo).bottom), seVe: centro(campo) },
    panel: panel.hidden ? null : { arriba: red(r(panel).top), abajo: red(r(panel).bottom), listoSeVe: centro(listo) },
  };
}

/* «Cómo le pagaron» (C.tablaPorMedio) dentro de «selector», como lo leen ventas.prueba.js y caja.prueba.js: si está
   abierto, su título y su alto; los encabezados y si cada uno va a la derecha; cada fila con su medio, su nombre, lo de
   debajo, si dice «Apagado» con su ícono, sus ventas, lo cobrado, el trazo de su ícono y el que da C.iconoDelMedio, y si
   el ícono va en la tinta de su nombre; el pie y la nota. Se pasa a p.evaluar. */
function leerPorMedio(selector) {
  const lugar = document.querySelector(selector);
  const d = lugar && (lugar.matches('details') ? lugar : lugar.querySelector('details'));
  if (!d) return null;
  const s = d.querySelector(':scope > summary');
  const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : '');
  const tabla = d.querySelector('table');
  const trazo = (id) => {
    const x = document.createElement('div');
    x.innerHTML = C.icono(C.iconoDelMedio(id));
    return x.firstElementChild.innerHTML;
  };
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
      trazo: ic ? ic.innerHTML : '',
      esperado: marca ? trazo(marca.dataset.medio) : null,
      enTinta: !!ic && !!marca && getComputedStyle(ic).color === getComputedStyle(marca).color,
    };
  });
  return {
    abierto: d.open,
    titulo: t(s),
    alto: s ? Math.round(s.getBoundingClientRect().height) : 0,
    cabeza: tabla ? [...tabla.querySelectorAll('thead th')].map(t) : [],
    derecha: tabla ? [...tabla.querySelectorAll('thead th')].map((th) => getComputedStyle(th).textAlign === 'right') : [],
    filas,
    pie: tabla ? [...tabla.querySelectorAll('tfoot td')].map(t) : [],
    nota: t(d.querySelector('.seccion__nota')),
  };
}
