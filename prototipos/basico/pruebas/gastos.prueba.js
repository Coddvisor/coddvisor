// Pruebas de Gastos y compras (gastos.js). Persona B.
// Gastos y compras todavía no tiene requerimiento propio (PLAN.md, «Lo que falta escribir en los requerimientos»):
// lo que prueba un requerimiento lleva su código; lo que la maqueta decidió sin él, «Propuesta».

// Un instante con la hora del Perú (UTC−5, sin horario de verano), como el «hoy» fijo de las pruebas (ayudas.js, HOY)
const enLima = (texto) => Date.parse(`${texto}-05:00`);

// Un gasto armado a mano, con los campos del contrato (PLAN.md, «gastos»)
function gasto(id, cuando, extra = {}) {
  return {
    id, fecha: enLima(cuando), tipo: 'compra', categoria: 'Mercadería', proveedor: '', detalle: '', monto: 1000,
    medio: 'yape', turno: null, situacion: 'registrado', anulado: null, por: 'p1', estado: 'activo', ...extra,
  };
}
// El jueves 10-dic-2026 a las 3 p. m. es «hoy»; la semana del Perú empieza el lunes 7 y el mes, el martes 1
const DEL_MES = [
  gasto('g-1', '2026-12-10T09:00:00', { detalle: 'Arroz y azúcar', proveedor: 'Distribuidora Los Andes', monto: 1250 }),
  gasto('g-2', '2026-12-08T10:00:00', { tipo: 'gasto', categoria: 'Luz', detalle: 'Recibo de noviembre', monto: 4500 }),
  gasto('g-3', '2026-12-02T11:00:00', { categoria: 'Bebidas', monto: 3000, medio: 'efectivo' }),
  gasto('g-4', '2026-12-10T10:00:00', { monto: 999, situacion: 'anulado', anulado: { fecha: enLima('2026-12-10T10:05:00'), motivo: 'Lo anoté dos veces' } }),
  gasto('g-5', '2026-11-30T12:00:00', { tipo: 'gasto', categoria: 'Alquiler', monto: 90000 }),
];
// Una caja abierta hoy a las 8 a. m., con un gasto pagado con su dinero
const CAJA_DE_HOY = {
  id: 'tur-1', abierto: enLima('2026-12-10T08:00:00'), fondo: 10000, por: 'p1', cerrado: null, cerradoPor: null,
  contado: null, situacion: 'abierta', estado: 'activo',
};
const DE_LA_CAJA = gasto('g-6', '2026-12-10T11:00:00', { tipo: 'gasto', categoria: 'Movilidad', monto: 800, medio: 'efectivo', turno: 'tur-1' });
// Un gasto anulado con su detalle: en la tabla, «Anulado» va en el lugar del detalle, y el detalle se ve en su ficha
const ANULADO_CON_DETALLE = gasto('g-7', '2026-12-09T10:00:00', {
  tipo: 'gasto', categoria: 'Luz', detalle: 'Recibo repetido', monto: 4500,
  situacion: 'anulado', anulado: { fecha: enLima('2026-12-09T10:05:00'), motivo: 'Lo anoté dos veces' },
});

/* Pagos alrededor del 01/12/2026 al 05/12/2026, para el período «Fechas» (pedido de la persona del 11-dic-2026). El
   último minuto del 30/11 y el primero del 06/12 quedan fuera; el primero del 1 y el último del 5, dentro, contados en
   la hora del Perú. Dentro: dos compras y dos gastos vigentes y una compra anulada; fuera, además, un gasto anulado y
   una compra de hoy. */
const DEL_RANGO = [
  gasto('r-0', '2026-11-30T23:59:00', { monto: 500 }),
  gasto('r-1', '2026-12-01T00:00:00', { monto: 1000 }),
  gasto('r-2', '2026-12-03T12:00:00', { tipo: 'gasto', categoria: 'Luz', monto: 4500 }),
  gasto('r-3', '2026-12-04T09:00:00', { monto: 2000, situacion: 'anulado', anulado: { fecha: enLima('2026-12-04T09:05:00'), motivo: 'Lo anoté dos veces' } }),
  gasto('r-4', '2026-12-05T23:59:00', { tipo: 'gasto', categoria: 'Movilidad', monto: 700 }),
  gasto('r-5', '2026-12-05T10:00:00', { categoria: 'Bebidas', monto: 1500 }),
  gasto('r-6', '2026-12-06T00:00:00', { monto: 300 }),
  gasto('r-7', '2026-12-08T10:00:00', { tipo: 'gasto', categoria: 'Luz', monto: 900, situacion: 'anulado', anulado: { fecha: enLima('2026-12-08T10:05:00'), motivo: 'Lo anoté dos veces' } }),
  gasto('r-8', '2026-12-10T09:00:00', { monto: 1250 }),
];

/* El período de Gastos y compras. Desde el pedido de la persona del 11-dic-2026 («un solo campo, 01/12/2026 -
   11/12/2026, que al tocarlo abre los dos calendarios a la vez»), con Fechas hay un solo campo y, al tocarlo, los dos
   calendarios, Desde y Hasta. Los días se eligen con las ayudas comunes (a.elegirFechas, a.tocarDia y a.leerFechas,
   en ayudas.js). Antes había dos campos de fecha, Desde y Hasta, y aquí se escribía en ellos (ponerDia). */
const PERIODO = '.contenido [data-gastos-periodo]';
// Los días de «desde» a «hasta» (AAAA-MM-DD, del mismo mes), uno por uno
const diasEntre = (desde, hasta) => {
  const lista = [];
  for (let d = Number(desde.slice(8)); d <= Number(hasta.slice(8)); d++) lista.push(`${desde.slice(0, 8)}${String(d).padStart(2, '0')}`);
  return lista;
};
// Un día AAAA-MM-DD escrito como en el campo del período: 05/12/2026
const enCifras = (dia) => dia.split('-').reverse().join('/');

/* Toca, uno tras otro, días de los dos calendarios (jugadas: [['desde' o 'hasta', 'AAAA-MM-DD'], ...]) y, después de
   cada toque, lee en el mismo instante, sin esperar (EX-20): lo que dice el período (data-desde y data-hasta), el
   texto del campo, si los calendarios siguen abiertos, las marcas de cada calendario (el día elegido, lleno y con
   aria-pressed, y los días del rango, con su tinte), el título de la tabla, lo que dice su barra de páginas (null sin
   barra) y las filas que muestra, por su registro. Si los calendarios están cerrados, los abre antes tocando el campo,
   como la persona. Cada día tiene que estar en el mes que muestra su calendario. Reemplaza a ponerDia, que escribía en
   los dos campos de fecha de antes (pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que
   al tocarlo abre los dos calendarios a la vez). */
async function tocarAlMomento(a, jugadas) {
  if (!(await a.leerFechas(PERIODO)).abierto) await a.tocar(`${PERIODO} [data-periodo-abrir]`);
  const r = await a.evaluar((s, js) => {
    const caja = document.querySelector(`${s} .periodo`);
    const lista = document.querySelector('.contenido [data-gastos-lista]');
    const deDia = (x) => x.dataset.dia || x.querySelector('[data-dia]')?.dataset.dia;
    const marcas = (k) => {
      const cal = caja.querySelector(`[data-calendario="${k}"]`);
      return {
        elegido: [...cal.querySelectorAll('[data-dia][aria-pressed="true"]')].map(deDia),
        rango: [...new Set([...cal.querySelectorAll('.calendario__dia--rango')].map(deDia))],
      };
    };
    const leer = () => {
      const campo = caja.querySelector('[data-periodo-abrir]');
      const barra = lista.querySelector('.paginas__cuantas');
      return {
        desde: caja.dataset.desde ?? null,
        hasta: caja.dataset.hasta ?? null,
        texto: campo.querySelector('[data-periodo-texto]').textContent.replace(/\s+/g, ' ').trim(),
        abierto: campo.getAttribute('aria-expanded') === 'true' && !caja.querySelector('[data-periodo-calendarios]').hidden,
        marcas: { desde: marcas('desde'), hasta: marcas('hasta') },
        titulo: lista.querySelector('h2').textContent.trim(),
        barra: barra ? barra.innerText.trim() : null,
        filas: [...lista.querySelectorAll('tbody tr')].map((tr) => tr.dataset.ruta.split('/').pop()),
      };
    };
    const vistas = [];
    for (const [k, d] of js) {
      const b = caja.querySelector(`[data-calendario="${k}"] button[data-dia="${d}"]`);
      if (!b) return { error: `en el calendario «${k}» no veo el día ${d} (¿está en otro mes?)` };
      if (b.disabled) return { error: `en el calendario «${k}», el día ${d} está apagado` };
      b.click();
      vistas.push(leer());
    }
    return { vistas };
  }, PERIODO, jugadas);
  if (r.error) throw new Error(`tocarAlMomento: ${r.error}`);
  return r.vistas;
}
// Un solo toque de tocarAlMomento: lo que se ve justo después
const diaAlMomento = async (a, cual, dia) => (await tocarAlMomento(a, [[cual, dia]]))[0];

/* El período de arriba de la lista: la píldora elegida, el tipo elegido, Desde y Hasta (de data-desde y data-hasta,
   null sin Fechas), el texto del campo único (null sin Fechas), el título de la tabla y las filas que muestra, por su
   registro. Antes leía los dos campos de fecha y el error de cada uno; con el campo único ya no hay fecha mal escrita
   ni error que leer, y lee el texto del campo (pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 -
   11/12/2026, que al tocarlo abre los dos calendarios a la vez). */
const leerPeriodo = async (a) => {
  const f = await a.leerFechas(PERIODO);
  const lista = await a.evaluar(() => ({
    tipo: document.querySelector('.contenido [data-gastos-tipo] input:checked')?.value ?? null,
    titulo: document.querySelector('.contenido [data-gastos-lista] h2').textContent.trim(),
    filas: [...document.querySelectorAll('.contenido [data-gastos-lista] tbody tr')].map((tr) => tr.dataset.ruta.split('/').pop()),
  }));
  return { elegido: f.elegido, tipo: lista.tipo, fechas: f.desde ? [f.desde, f.hasta] : null, texto: f.texto, titulo: lista.titulo, filas: lista.filas };
};
// Lo que suma la tabla sin lo anulado, de todo y de cada tipo, escrito como la franja (C.soles, o «—» sin nada)
const sumarTabla = (a) => a.evaluar(() => {
  const vigentes = [...document.querySelectorAll('.contenido [data-gastos-lista] tbody tr')]
    .map((tr) => C.buscar('gastos', tr.dataset.ruta.split('/').pop()))
    .filter((g) => g.situacion === 'registrado');
  const s = (l) => (l.length ? C.soles(l.reduce((t, g) => t + g.monto, 0)) : '—');
  return [s(vigentes), ...D.tiposDeGasto.map((t) => s(vigentes.filter((g) => g.tipo === t.id)))];
});
/* Las píldoras del período y, con Fechas, su campo y sus calendarios: los nombres de las píldoras, si van en una fila,
   si cada una mide 48 de alto, las que cortan su nombre (se sale de la píldora o baja de renglón) y lo que se sale de
   la pantalla, por la derecha o por la izquierda. Del campo (null sin Fechas): qué es, su texto, si mide 48 de alto
   o más y dónde va frente a las píldoras («debajo», o «a la derecha»: en su misma fila, centrado en alto y a la
   distancia de un campo a otro); cuántos campos donde se escribe tiene el período (ninguno: los días se eligen); con
   los calendarios abiertos (null cerrados), cuáles se ven («Desde y Hasta, lado a lado», Desde a la izquierda, o uno
   solo: «solo Desde», «solo Hasta»), las píldoras Desde y Hasta de arriba, si se ven (su texto, y cuál está elegida),
   y cómo flota el panel: fuera del flujo de la página, con la sombra de lo que flota (--shadow-menu, EX-17), con qué
   borde del campo se alinea, si queda dentro de .pagina, si va encima de la franja de cifras y lo que lo tapa (lo que
   se ve en nueve puntos del panel y no es del panel; nada, si va encima de todo).
   Antes medía Desde y Hasta, dos campos de fecha lado a lado (pedido de la persona del 11-dic-2026: un solo campo,
   01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez).
   (11-dic-2026) Cambió otra vez por dos pedidos de la persona de ese día. Mirando los dos calendarios abiertos dentro
   de la página: «No es demasiado grande y está flotar encima del contenido, no hacerlo hacia abajo y el responsive en
   el celular es demasiado espacio»; para el celular eligió «Un calendario con Desde y Hasta arriba». Y mirando las
   píldoras: «por qué el input de fechas no se pone al lado derecho de donde está hoy, semana, mes, todo y fechas».
   Antes contaba todas las .pildora del período, que ahora son también Desde y Hasta, dentro del panel (las del
   período son .periodo > .pildoras .pildora); de los calendarios decía solo «lado a lado» o «uno encima del otro», y
   medía si empujaban hacia abajo la franja de cifras. Ahora cuenta solo las del período, dice dónde va el campo y si
   va un solo calendario, lee las píldoras Desde y Hasta y mide cómo flota el panel, encima de lo de abajo. */
const medirPeriodo = (a) => a.evaluar((s) => {
  const caja = document.querySelector(`${s} .periodo`);
  const r = (x) => x.getBoundingClientRect();
  const seVe = (x) => !!x && x.getClientRects().length > 0;
  const renglones = (el) => {
    const rng = document.createRange();
    rng.selectNodeContents(el);
    return new Set([...rng.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size;
  };
  // Las píldoras del período, y no las de Desde y Hasta, que van dentro del panel
  const grupo = caja.querySelector(':scope > .pildoras');
  const pild = [...grupo.querySelectorAll('.pildora')];
  const tops = pild.map((x) => Math.round(r(x).top));
  const ancho = document.documentElement.clientWidth;
  const campo = caja.querySelector('[data-periodo-abrir]');
  const [desde, hasta] = ['desde', 'hasta'].map((k) => caja.querySelector(`[data-calendario="${k}"]`));
  const paneles = caja.querySelector('[data-periodo-calendarios]');
  const lados = caja.querySelector('[data-periodo-lados]');
  const debajo = document.querySelector('.contenido [data-gastos-cifras]');
  const dondeVa = () => {
    const [g, c] = [r(grupo), r(campo)];
    if (c.top >= g.bottom - 0.5) return 'debajo';
    const centrado = Math.abs((c.top + c.bottom) / 2 - (g.top + g.bottom) / 2) <= 1;
    const aSuDistancia = Math.abs(c.left - g.right - parseFloat(getComputedStyle(caja).columnGap)) <= 1;
    if (centrado && aSuDistancia) return 'a la derecha';
    return `ni debajo ni a la derecha: las píldoras de ${Math.round(g.left)},${Math.round(g.top)} a ${Math.round(g.right)},${Math.round(g.bottom)} y el campo de ${Math.round(c.left)},${Math.round(c.top)} a ${Math.round(c.right)},${Math.round(c.bottom)}`;
  };
  let calendarios = null;
  if (seVe(desde) && seVe(hasta)) {
    const [d, h] = [r(desde), r(hasta)];
    if (Math.abs(d.top - h.top) <= 1 && d.right <= h.left + 1) calendarios = 'Desde y Hasta, lado a lado';
    else if (d.bottom <= h.top + 1) calendarios = 'Desde y Hasta, uno encima del otro';
    else calendarios = `Desde y Hasta, ni lado a lado ni uno encima del otro: Desde en ${Math.round(d.left)},${Math.round(d.top)} y Hasta en ${Math.round(h.left)},${Math.round(h.top)}`;
  } else if (seVe(desde)) calendarios = 'solo Desde';
  else if (seVe(hasta)) calendarios = 'solo Hasta';
  let flota = null;
  if (seVe(paneles)) {
    const muestra = document.createElement('span');
    muestra.style.boxShadow = 'var(--shadow-menu)';
    caja.appendChild(muestra);
    const sombra = getComputedStyle(muestra).boxShadow;
    muestra.remove();
    const [p, c, pag] = [r(paneles), r(campo), r(caja.closest('.pagina'))];
    const tapan = [];
    for (const fx of [0.05, 0.5, 0.95]) {
      for (const fy of [0.05, 0.5, 0.95]) {
        const el = document.elementFromPoint(p.left + p.width * fx, p.top + p.height * fy);
        if (!paneles.contains(el)) tapan.push(el ? el.getAttribute('class') || el.tagName.toLowerCase() : 'nada');
      }
    }
    flota = {
      fueraDelFlujo: getComputedStyle(paneles).position === 'absolute',
      sombra: sombra !== 'none' && getComputedStyle(paneles).boxShadow === sombra,
      alineado: [['izquierdo', p.left - c.left], ['derecho', p.right - c.right]].filter(([, d]) => Math.abs(d) <= 1).map(([b]) => b),
      enLaPagina: p.left >= pag.left - 0.5 && p.right <= pag.right + 0.5,
      sobreLasCifras: p.bottom > r(debajo).top + 0.5,
      tapan,
    };
  }
  return {
    nombres: pild.map((x) => x.innerText.trim()),
    unaFila: Math.max(...tops) - Math.min(...tops) <= 1,
    altas: pild.every((x) => r(x).height >= 48),
    cortadas: pild.filter((x) => {
      const t = x.querySelector('span');
      return r(t).left < r(x).left - 0.5 || r(t).right > r(x).right + 0.5 || renglones(t) > 1;
    }).map((x) => x.innerText.trim()),
    fuera: [...caja.querySelectorAll('*')].filter((x) => seVe(x) && (r(x).right > ancho + 1 || r(x).left < -1)).map((x) => x.getAttribute('class') || x.tagName.toLowerCase()),
    campo: seVe(campo) ? {
      es: `${campo.tagName.toLowerCase()} ${campo.getAttribute('type')}`,
      texto: campo.querySelector('[data-periodo-texto]').textContent.replace(/\s+/g, ' ').trim(),
      alto: r(campo).height >= 48,
      va: dondeVa(),
    } : null,
    escribibles: caja.querySelectorAll('input:not([type="radio"]), textarea, select, [contenteditable]').length,
    calendarios,
    lados: seVe(lados) ? [...lados.querySelectorAll('.pildora')].map((x) => `${x.innerText.trim()}${x.querySelector('input').checked ? ' (elegida)' : ''}`) : null,
    flota,
  };
}, PERIODO);
/* Dónde quedan, dentro de la página, lo que va debajo del período: la franja de cifras, la lista y su primera fila
   (izquierda y arriba, medidas desde el borde de la página, para que un desplazamiento de .contenido no las cambie).
   Abrir los calendarios no las mueve: el panel flota encima (pedido de la persona del 11-dic-2026: «está flotar
   encima del contenido, no hacerlo hacia abajo»). */
const lugaresDeAbajo = (a) => a.evaluar(() => {
  const pagina = document.querySelector('.contenido [data-gastos]').getBoundingClientRect();
  const lugar = (sel) => {
    const q = document.querySelector(`.contenido ${sel}`).getBoundingClientRect();
    return [Math.round(q.left - pagina.left), Math.round(q.top - pagina.top)];
  };
  return { cifras: lugar('[data-gastos-cifras]'), lista: lugar('[data-gastos-lista]'), primeraFila: lugar('[data-gastos-lista] tbody tr') };
});

// Pone la fecha del formulario como lo hace el calendario del navegador (un campo de fecha no se escribe letra a letra)
async function ponerFecha(a, valor) {
  await a.evaluar((v) => {
    const campo = document.querySelector('#fecha');
    campo.value = v;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.dispatchEvent(new Event('change', { bubbles: true }));
  }, valor);
}

// La tabla de la lista: los encabezados y, por fila, su dirección y el texto de cada celda
const leerTabla = (a) => a.evaluar(() => {
  const t = document.querySelector('.contenido [data-gastos-lista] table');
  if (!t) return null;
  const celdas = (tr) => [...tr.children].map((c) => ({ texto: c.innerText.replace(/\s+/g, ' ').trim(), der: c.classList.contains('der') }));
  return {
    encabezados: [...t.querySelectorAll('thead th')].map((th) => ({ texto: th.textContent.trim(), der: th.classList.contains('der') })),
    filas: [...t.querySelectorAll('tbody tr')].map((tr) => ({ ruta: tr.dataset.ruta || null, celdas: celdas(tr) })),
    pie: t.querySelector('tfoot tr') ? celdas(t.querySelector('tfoot tr')) : null,
  };
});
// Las cifras de la franja de arriba: su etiqueta, su valor, su nota, en cuántos renglones va la nota y cuántas cifras
// tiene cada celda
const leerCifras = (a) => a.evaluar(() => [...document.querySelectorAll('.contenido .cifras > .tarjeta')].map((c) => {
  const nota = c.querySelector('.cifra__nota');
  const rango = document.createRange();
  if (nota) rango.selectNodeContents(nota);
  return {
    cifras: c.querySelectorAll('.cifra').length,
    etiqueta: c.querySelector('.cifra__etiqueta')?.textContent.trim(),
    valor: c.querySelector('.cifra__valor')?.textContent.trim(),
    nota: nota ? nota.textContent.trim() : '',
    renglones: nota ? new Set([...rango.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size : 0,
  };
}));
// La barra de páginas de la tabla: lo que dice y sus botones (texto, desactivado, 48 de alto), o null sin barra
const leerBarra = (a) => a.evaluar(() => {
  const b = document.querySelector('.contenido [data-gastos-lista] .paginas');
  return b && {
    dice: b.querySelector('.paginas__cuantas').innerText.trim(),
    botones: [...b.querySelectorAll('button')].map((x) => [x.innerText.trim(), x.disabled, x.getBoundingClientRect().height >= 48]),
  };
});
/* Muchas compras de S/ 1.00, para las páginas: 55 de esta semana (del lunes 7 a hoy, a las 10 de la mañana, antes de
   la hora fija de las pruebas) y, con «yAntes», 5 más del miércoles 2. Sin ellas, la semana y el mes tienen las mismas
   55: si la página no volviera a la 1 al cambiar de período, la barra diría «51 a 55». */
function muchasCompras(yAntes = 0) {
  const lista = [];
  for (let i = 1; i <= 55; i++) lista.push(gasto(`g-${i}`, `2026-12-${String(7 + (i % 4)).padStart(2, '0')}T10:${String(i).padStart(2, '0')}:00`, { monto: 100 }));
  for (let i = 1; i <= yAntes; i++) lista.push(gasto(`g-${55 + i}`, `2026-12-02T09:0${i}:00`, { monto: 100 }));
  return lista;
}
/* La fila marcada como recién guardada (.fila--nueva): cuántas hay, su registro, si se ve entera en la pantalla
   (dentro de lo que muestra .contenido y arriba del menú de abajo) y si su fondo es el de la marca (--secondary, el de
   lo elegido), que la separa de las demás */
const leerMarca = (a, donde) => a.evaluar((d) => {
  const filas = [...document.querySelectorAll(`.contenido ${d} tbody tr.fila--nueva`)];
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
  // Y nada la tapa, ni el aviso flotante de «Se registró…»: lo que hay en el medio de su primera celda es de la fila
  const p = tr.cells[0].getBoundingClientRect();
  const encima = document.elementFromPoint(p.left + p.width / 2, b.top + b.height / 2);
  return { marcadas: filas.length, ruta: tr.dataset.ruta, seVe: b.top >= c.top - 0.5 && b.bottom <= fondo + 0.5 && tr.contains(encima), marcada: getComputedStyle(tr.cells[0]).backgroundColor === marca };
}, donde);
/* Si el botón ámbar del formulario se ve entero sin bajar: dentro de lo que muestra .contenido y arriba del menú de
   abajo, con .contenido sin desplazar o desplazado hasta donde quede (para el error de un campo) */
const botonALaVista = (a) => a.evaluar(() => {
  const boton = document.querySelector('.contenido form button[type="submit"]');
  const c = document.querySelector('.contenido').getBoundingClientRect();
  const barra = document.querySelector('nav.barra');
  const fondo = barra && barra.getClientRects().length ? Math.min(c.bottom, barra.getBoundingClientRect().top) : c.bottom;
  const b = boton.getBoundingClientRect();
  return { texto: boton.innerText.trim(), seVe: b.height > 0 && b.top >= c.top - 0.5 && b.bottom <= fondo + 0.5, arriba: Math.round(b.top), fondo: Math.round(fondo) };
});
/* El tono que se ve en cada mosaico, por lo que se ve y no por su clase (window.__pruebas.tonoDelMosaico), el de cada
   fila de la tabla, y de cada celda de la franja, si lleva algún ícono. De cada fila, además: su tipo y si está anulada (de sus datos), el
   color de su ícono y el del ícono de su medio, el contraste del ícono con el fondo del mosaico, y si ese fondo se
   separa del de su fila: quieta y con el puntero encima. El fondo con el puntero se lee de la regla de la tabla que
   lo pinta («tr:hover td»), puesto en una muestra en la misma pantalla; si la tabla no tuviera esa regla, null. */
const leerTonos = (a) => a.evaluar(() => {
  const lienzo = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (color) => {
    lienzo.clearRect(0, 0, 1, 1);
    lienzo.fillStyle = color;
    lienzo.fillRect(0, 0, 1, 1);
    return [...lienzo.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const luz = (color) => {
    const [r, g, b] = rgb(color).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contraste = (x, y) => {
    const [l1, l2] = [luz(x), luz(y)].sort((p, q) => q - p);
    return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
  };
  const tono = window.__pruebas.tonoDelMosaico;
  const reglas = (lista) => [...lista].flatMap((r) => [r, ...(r.cssRules ? reglas(r.cssRules) : [])]);
  const deLaHoja = (hoja) => {
    try {
      return [...hoja.cssRules];
    } catch {
      return [];
    }
  };
  const conPuntero = reglas([...document.styleSheets].flatMap(deLaHoja)).find((r) => r.selectorText && /\.tabla tbody tr:hover td/.test(r.selectorText));
  const fondoConPuntero = (() => {
    if (!conPuntero) return null;
    const x = document.createElement('span');
    x.style.background = conPuntero.style.background || conPuntero.style.backgroundColor;
    document.querySelector('.contenido').appendChild(x);
    const c = getComputedStyle(x).backgroundColor;
    x.remove();
    return c;
  })();
  // De la franja, si su celda lleva algún ícono: desde el 11-dic-2026, ninguna («Sí, quítalos»)
  const franja = Object.fromEntries([...document.querySelectorAll('.contenido [data-gastos-cifra]')].map((c) => [c.dataset.gastosCifra, !!c.querySelector('svg, .icono-mosaico')]));
  const filas = [...document.querySelectorAll('.contenido [data-gastos-lista] tbody tr')].map((tr) => {
    const g = C.buscar('gastos', tr.dataset.ruta.split('/').pop());
    const m = tr.querySelector('td:first-child .icono-mosaico');
    const medio = tr.querySelector('td:nth-child(4) .con-icono > .ic');
    const tinta = m && getComputedStyle(m.querySelector('.ic')).color;
    const fondo = m && getComputedStyle(m).backgroundColor;
    const fila = getComputedStyle(tr.querySelector('td')).backgroundColor;
    return {
      id: g.id, tipo: g.tipo, anulado: g.situacion === 'anulado', tono: m ? tono(m) : null,
      tinta, tintaDelMedio: medio && getComputedStyle(medio).color, contraste: m ? contraste(tinta, getComputedStyle(m).backgroundColor) : null,
      seSepara: m ? { quieta: rgb(fondo).join() !== rgb(fila).join(), conPuntero: fondoConPuntero === null || rgb(fondo).join() !== rgb(fondoConPuntero).join() } : null,
    };
  });
  return { franja, filas };
});
/* Lo que mide de alto cada fila de la tabla, y si la insignia «Anulado» de una fila anulada cabe en su celda (en el
   celular, la primera columna es fija y angosta). El alto es el de su celda sin la raya de abajo, que la última fila
   no lleva: medida con la raya, la última sale un píxel más baja. */
const leerAltos = (a) => a.evaluar(() => [...document.querySelectorAll('.contenido [data-gastos-lista] tbody tr')].map((tr) => {
  const celda = tr.querySelector('td:first-child');
  const insignia = celda.querySelector('.insignia--anulada');
  // Lo de debajo de la categoría (el detalle o el tipo): en cuántos renglones va, y si se corta con «…»
  const debajo = celda.querySelector('.doble > span:not(.insignia)');
  const renglones = (el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size;
  };
  return {
    id: tr.dataset.ruta.split('/').pop(), anulado: !!insignia, alto: celda.clientHeight,
    cabe: insignia ? insignia.getBoundingClientRect().right <= celda.getBoundingClientRect().right + 0.5 && insignia.scrollWidth <= insignia.clientWidth + 1 : null,
    debajo: debajo ? debajo.textContent.trim() : null,
    renglones: debajo ? renglones(debajo) : 0,
    cortado: debajo ? debajo.scrollWidth > debajo.clientWidth + 1 || debajo.getBoundingClientRect().right > celda.getBoundingClientRect().right + 0.5 : false,
  };
}));

export default [
  {
    req: 'RF-CAJ-03', nombre: 'una compra en efectivo con dinero de la caja baja lo esperado, lo dice el aviso y vuelve a Gastos y compras',
    async correr(a) {
      await a.abrir('#gastos/nuevo');
      const antes = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      await a.llenar('#monto', '12.50');
      await a.p.click('[data-categoria="Mercadería"]');
      a.afirmar(await a.visible('[data-caja]'), 'Debía ofrecer «dinero de la caja».');
      await a.tocar('Guardar');
      const despues = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      a.afirmar(antes - despues === 1250, 'Debía restar S/ 12.50 de la caja.');
      // Vuelve siempre a Gastos y compras, y el aviso le dice que se restó de la caja (revisión del 10-dic-2026, 7)
      a.incluye(await a.evaluar(() => document.querySelector('.aviso-flotante')?.textContent || ''), 'se restó de la caja');
      a.igual(await a.evaluar(() => location.hash), '#gastos', 'Debía volver a Gastos y compras, no ir a la caja.');
      await a.capturar('guardado-de-la-caja');
    },
  },
  {
    req: 'Propuesta', nombre: 'por Yape no ofrece la caja y queda sin turno',
    async correr(a) {
      await a.abrir('#gastos/nuevo');
      await a.tocar('Gasto', '[data-campo="tipo"]');
      await a.llenar('#monto', '45');
      await a.tocar('Luz');
      await a.tocar('Yape');
      a.afirmar(!(await a.visible('[data-caja]')), 'No debía ofrecer la caja.');
      await a.tocar('Guardar');
      const g = (await a.datos('gastos')).sort((x, y) => y.fecha - x.fecha)[0];
      a.afirmar(g.tipo === 'gasto' && g.turno === null && g.monto === 4500, 'Debía guardar un gasto de S/ 45.00 sin turno.');
    },
  },
  {
    req: 'Propuesta', nombre: 'sin monto o sin categoría no se guarda',
    async correr(a) {
      await a.abrir('#gastos/nuevo');
      const antes = (await a.datos('gastos')).length;
      await a.tocar('Guardar');
      a.incluye(await a.texto(), 'Escriba el monto');
      await a.llenar('#monto', '10');
      await a.tocar('Guardar');
      a.incluye(await a.texto(), 'Elija una categoría');
      a.afirmar((await a.datos('gastos')).length === antes, 'No debía guardar nada.');
    },
  },
  {
    req: 'Propuesta', nombre: 'anular pide motivo, no borra la fila y deja de contar',
    async correr(a) {
      await a.abrir('#gastos');
      const id = await a.evaluar(() => C.lista('gastos').find((g) => g.situacion === 'registrado' && !g.turno).id);
      await a.ir(`#gastos/${id}`);
      await a.tocar('Anular');
      await a.tocar('Anular', '.modal__pie');
      a.incluye(await a.texto('.modal'), 'Escriba el motivo');
      await a.llenar('#motivo', 'Lo anoté dos veces');
      await a.tocar('Anular', '.modal__pie');
      const g = await a.evaluar((i) => C.buscar('gastos', i), id);
      a.afirmar(g && g.situacion === 'anulado' && g.anulado.motivo, 'Debía quedar anulado con su motivo.');
      a.incluye(await a.texto(), 'Se anuló');
    },
  },
  {
    req: 'Propuesta', nombre: 'lo que salió de una caja ya cerrada no se anula',
    async correr(a) {
      await a.abrir('#gastos');
      const id = await a.evaluar(() => C.lista('gastos').find((g) => g.turno && C.buscar('turnos', g.turno).situacion === 'cerrada').id);
      await a.ir(`#gastos/${id}`);
      a.afirmar(await a.p.locator('[data-accion="anular"]').count() === 0, 'No debía ofrecer anular.');
      a.incluye(await a.texto(), 'ya se cerró');
    },
  },
  {
    req: 'Propuesta', nombre: 'ninguna pantalla de gastos habla de stock',
    async correr(a) {
      await a.abrir('#gastos');
      a.noIncluye((await a.texto()).toLowerCase(), 'stock');
      await a.ir('#gastos/nuevo');
      a.noIncluye((await a.texto()).toLowerCase(), 'stock');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al final, ya que en los kpis está, y hay
       que hacer paginados en las tablas», y después «Sí, hazlo». Antes esta prueba pedía al pie el total del período
       sin lo anulado (S/ 87.50 «este mes»; S/ 12.50 «hoy»), el mismo número que la cifra «Lo que pagó» de arriba.
       Ahora pide que no haya pie y que ese total, con su período, siga arriba en su cifra. */
    req: 'Propuesta', nombre: 'la lista es una tabla: la fecha en su columna, el monto a la derecha, y sin fila de total al pie: el total del período va arriba, en su cifra (EX-29)',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: DEL_MES, turnos: [] } });
      const ruta = await a.evaluar(() => C.rutas().find((r) => r.patron === '#gastos'));
      a.afirmar(ruta && ruta.lista === true, 'La ruta #gastos debía decir lista: true.');
      a.afirmar(await a.p.locator('.separador-dia').count() === 0, 'La fecha no va como título de un grupo de filas.');
      const t = await leerTabla(a);
      a.afirmar(t, 'Debía haber una tabla.');
      const titulos = t.encabezados.map((e) => e.texto);
      const col = titulos.indexOf('Fecha');
      a.afirmar(col >= 0, `Debía tener la columna «Fecha»; tiene ${titulos.join(', ')}.`);
      const ultima = t.encabezados[t.encabezados.length - 1];
      a.afirmar(ultima.texto === 'Monto' && ultima.der, 'La última columna debía ser «Monto», a la derecha.');
      // Este mes (lo elegido de fábrica): los cuatro de diciembre, también el anulado (hoy a las 10), del más nuevo al más viejo
      a.igual(t.filas.map((f) => f.ruta), ['#gastos/g-4', '#gastos/g-1', '#gastos/g-2', '#gastos/g-3']);
      a.incluye(t.filas[0].celdas[col].texto, 'Hoy');
      a.incluye(t.filas[2].celdas[col].texto, '08/12/2026');
      a.afirmar(t.filas.every((f) => f.celdas[f.celdas.length - 1].der), 'Cada monto debía ir a la derecha.');
      a.incluye(t.filas[2].celdas[t.filas[2].celdas.length - 1].texto, 'S/ 45.00');
      a.incluye(t.filas[0].celdas.map((c) => c.texto).join(' '), 'Anulado');
      // Sin pie: el total de este mes sin lo anulado (12.50 + 45.00 + 30.00) va arriba, en su cifra, que dice su período
      a.igual(t.pie, null, 'Sin fila de total al pie de la tabla.');
      const mes = await leerCifras(a);
      a.igual([mes[0].valor, mes[0].etiqueta.includes('este mes')], ['S/ 87.50', true], 'Arriba, «Lo que pagó este mes»: S/ 87.50, sin lo anulado.');
      // Hoy: solo lo de hoy, sin pie, y la cifra de arriba lo dice
      await a.tocar('Hoy', '[data-gastos-periodo]');
      const hoy = await leerTabla(a);
      a.igual(hoy.filas.map((f) => f.ruta), ['#gastos/g-4', '#gastos/g-1']);
      a.igual(hoy.pie, null, 'Hoy tampoco hay pie.');
      const deHoy = await leerCifras(a);
      a.igual([deHoy[0].valor, deHoy[0].etiqueta.includes('hoy')], ['S/ 12.50', true], 'Arriba, lo que pagó hoy: S/ 12.50.');
      // Tocar la fila, en cualquier parte, abre el registro
      await a.tocar('tr[data-ruta="#gastos/g-1"] td:last-child');
      a.igual(await a.evaluar(() => location.hash), '#gastos/g-1');
    },
  },
  {
    req: 'Propuesta', nombre: 'arriba, lo que pagó en el período, sus compras y sus gastos, una cifra por celda y «—» si no hay nada',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: DEL_MES, turnos: [] } });
      const mes = await leerCifras(a);
      a.afirmar(mes.length === 3 && mes.every((c) => c.cifras === 1), 'Debía haber tres celdas con una cifra cada una (EX-21).');
      a.incluye(mes[0].etiqueta, 'este mes');
      a.igual(mes.map((c) => c.valor), ['S/ 87.50', 'S/ 42.50', 'S/ 45.00']);
      await a.tocar('Hoy', '[data-gastos-periodo]');
      const hoy = await leerCifras(a);
      a.incluye(hoy[0].etiqueta, 'hoy');
      // Hoy no hubo ningún gasto vigente: «—», nunca S/ 0.00 (EX-19); lo anulado no cuenta
      a.igual(hoy.map((c) => c.valor), ['S/ 12.50', 'S/ 12.50', '—']);
    },
  },
  {
    req: 'Propuesta', nombre: 'sin fecha, o con una fecha que todavía no llega, no se guarda y dice por qué',
    async correr(a) {
      await a.abrir('#gastos/nuevo');
      const antes = (await a.datos('gastos')).length;
      await a.llenar('#monto', '10');
      await a.p.click('[data-categoria="Mercadería"]');
      await ponerFecha(a, '');
      await a.tocar('Guardar');
      a.incluye(await a.texto(), 'Elija la fecha');
      await ponerFecha(a, '2026-12-11');
      await a.tocar('Guardar');
      a.incluye(await a.texto(), 'todavía no llega');
      a.afirmar((await a.datos('gastos')).length === antes, 'No debía guardar nada.');
      a.igual(await a.evaluar(() => location.hash), '#gastos/nuevo');
    },
  },
  {
    req: 'Propuesta', nombre: 'lo pagado otro día queda en ese día, a mediodía en la hora del país',
    async correr(a) {
      // Chrome está en la zona de Tokio: el día se cuenta en la del Perú (C.momento), nunca en la de la computadora
      await a.abrir('#gastos/nuevo');
      await a.llenar('#monto', '12.34');
      await a.p.click('[data-categoria="Mercadería"]');
      await ponerFecha(a, '2026-12-08');
      a.afirmar(!(await a.visible('[data-caja]')), 'Lo de otro día no sale de la caja de hoy.');
      await a.tocar('Guardar');
      const g = (await a.datos('gastos')).find((x) => x.monto === 1234);
      a.afirmar(g, 'Debía guardar la compra de S/ 12.34.');
      a.igual(g.fecha, enLima('2026-12-08T12:00:00'));
      a.afirmar(g.turno === null, 'Debía quedar sin caja.');
      a.igual(await a.evaluar(() => location.hash), '#gastos');
    },
  },
  {
    req: 'Propuesta', nombre: 'anular se dice con un aviso en rojo, con su ícono y su palabra, sin botón rojo y con frases que se leen bien (EX-18)',
    async correr(a) {
      await a.abrir('#gastos/g-6', { datos: { gastos: [...DEL_MES, DE_LA_CAJA], turnos: [CAJA_DE_HOY] } });
      a.noIncluye(await a.texto(), 'el Hoy');
      a.noIncluye(await a.texto(), 'del Hoy');
      await a.tocar('Anular');
      a.afirmar(await a.p.locator('.modal .btn-peligro').count() === 0, 'Anular no lleva botón rojo (EX-18).');
      a.afirmar(await a.p.locator('.modal__pie .btn-1').count() === 1, 'El sí del diálogo es el único botón ámbar.');
      a.incluye(await a.texto('.modal__pie .btn-1'), 'Anular');
      await a.llenar('#motivo', 'Lo anoté dos veces');
      await a.tocar('Anular', '.modal__pie');
      // Lo anulado se nota sin leer: un aviso en rojo, y la palabra y el ícono lo dicen (EX-18). (Cambio del
      // 11-dic-2026: la persona pidió los anulados en rojo; antes el aviso era neutro.)
      a.igual(await a.p.locator('.contenido .aviso--mal[data-anulado]').count(), 1, 'Un solo aviso en rojo dice que está anulado.');
      a.incluye(await a.texto('.contenido [data-anulado]'), 'Anulado');
      a.igual(await a.p.locator('.contenido [data-anulado] .ic').count(), 1, 'El aviso lleva su ícono: el color nunca va solo.');
      const t = await a.texto();
      a.incluye(t, 'Se anuló');
      a.incluye(t, 'Lo anoté dos veces');
      a.noIncluye(t, 'el Hoy');
      a.noIncluye(t, 'del Hoy');
      // Lo mismo en un gasto anulado que no salió de la caja
      await a.ir('#gastos/g-4');
      a.igual(await a.p.locator('.contenido .aviso--mal[data-anulado]').count(), 1, 'Un gasto anulado que no salió de la caja también lo dice en rojo.');
      a.noIncluye(await a.texto(), 'el Hoy');
    },
  },
  {
    req: 'RF-CAJ-01', nombre: 'al pagar salen los medios prendidos, en su orden; uno apagado no sale',
    async correr(a) {
      const medio = (id, nombre, caeEn, orden, estado = 'activo') => ({ id, nombre, caeEn, seApaga: caeEn !== 'caja', orden, por: 'p1', estado });
      const medios = [
        medio('efectivo', 'Efectivo', 'caja', 2),
        medio('yape', 'Yape', 'cuenta', 3),
        medio('plin', 'Plin', 'cuenta', 4, 'inactivo'),
        medio('tarjeta', 'Tarjeta', 'cuenta', 1),
      ];
      await a.abrir('#gastos/nuevo', { datos: { medios, turnos: [] } });
      const ofrecidos = await a.evaluar(() => [...document.querySelectorAll('[data-medios] input')].map((i) => i.closest('label').innerText.trim()));
      a.igual(ofrecidos, ['Tarjeta', 'Efectivo', 'Yape']);
      // De fábrica se elige el medio que cae en la caja, aunque no sea el primero
      a.igual(await a.evaluar(() => document.querySelector('[data-medios] input:checked')?.value), 'efectivo');
    },
  },
  {
    req: 'RF-CAJ-07', nombre: 'con la caja apagada, un gasto en efectivo no ofrece la caja y queda sin turno',
    async correr(a) {
      await a.abrir('#gastos/nuevo', { reglas: { 'llevar-caja': false } });
      await a.tocar('Gasto', '[data-campo="tipo"]');
      await a.llenar('#monto', '15');
      await a.tocar('Movilidad');
      a.afirmar(!(await a.visible('[data-caja]')), 'Sin caja no se ofrece «dinero de la caja».');
      await a.tocar('Guardar');
      const g = (await a.datos('gastos')).find((x) => x.monto === 1500 && x.categoria === 'Movilidad' && x.fecha === enLima('2026-12-10T15:00:00'));
      a.afirmar(g, 'Debía guardar el gasto de S/ 15.00.');
      a.afirmar(g.turno === null, 'Debía quedar sin turno.');
      a.igual(await a.evaluar((id) => C.medio(id).caeEn, g.medio), 'caja');
    },
  },
  {
    req: 'Propuesta', nombre: 'la pantalla tiene un solo nombre: el del menú, el título, la pestaña, «Volver» y la barra del celular (EX-22)',
    async correr(a) {
      await a.abrir('#gastos');
      const nombre = await a.evaluar(() => C.nombreDe('#gastos'));
      a.igual(await a.texto('.contenido h1'), nombre);
      a.igual(await a.evaluar(() => document.title.split(' | ')[0]), nombre);
      a.igual(await a.texto('.lateral__item[aria-current="page"]'), nombre);
      a.igual(await a.evaluar(() => document.querySelector('.barra__item[aria-current="page"]')?.textContent.trim()), nombre);
      await a.ir('#gastos/nuevo');
      a.igual(await a.texto('.contenido .volver'), nombre);
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026 («hay que hacer paginados en las tablas»; «Sí, hazlo»). Antes esta prueba
       pedía, con 55 gastos, 50 filas, el total de los 55 al pie (S/ 55.00) y que el botón de la tanda siguiente trajera
       los 55. Ahora pide la barra de páginas de la base: 50 por página, «1 a 50 de 55 pagos», «Siguiente»
       con los 5 que faltan, «Anterior» de vuelta, de 48; que la página siga al abrir uno y volver, y que vuelva a la 1
       al cambiar el período o el tipo. El total de los 55 sigue arriba, en su cifra, sin pie.
       (Revisión independiente del 11-dic-2026, parte 2, B5: los 55 iban del 1 al 9 de diciembre, y en Semana, del lunes
       7, quedaban menos de 50: la barra no salía y la última comprobación pasaba sin probar nada. Ahora los 55 son de
       esta semana, y Semana tiene que decir «1 a 50 de 55 compras», no «51 a 55».) */
    req: 'Propuesta', nombre: 'una lista larga va por páginas con la barra de la base: «1 a 50 de 55 pagos», «Siguiente» y «Anterior»; la página sigue al abrir uno y volver, vuelve a la 1 al cambiar el período o el tipo, y el total de todos va arriba (EX-29)',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: muchasCompras(), turnos: [] } });
      const barra = () => leerBarra(a);
      const t = await leerTabla(a);
      a.igual(t.filas.length, 50);
      a.igual(t.pie, null, 'Sin fila de total al pie.');
      a.igual(await barra(), { dice: '1 a 50 de 55 pagos', botones: [['Anterior', true, true], ['Siguiente', false, true]] });
      a.igual((await leerCifras(a))[0].valor, 'S/ 55.00', 'Arriba, lo que pagó: el total de los 55.');
      await a.tocar('Siguiente', '[data-gastos-lista]');
      const dos = await leerTabla(a);
      a.igual(dos.filas.length, 5, '«Siguiente» trae los 5 que faltan.');
      a.afirmar(!dos.filas.some((f) => t.filas.some((x) => x.ruta === f.ruta)), 'Otros que los de la página 1.');
      a.igual(await barra(), { dice: '51 a 55 de 55 pagos', botones: [['Anterior', false, true], ['Siguiente', true, true]] });
      a.igual(await a.evaluar(() => [document.activeElement === document.querySelector('[data-gastos-lista] table'), document.querySelector('[data-anuncio]').textContent]),
        [true, '51 a 55 de 55 pagos'], 'El foco va a la tabla y el lector de pantalla oye la página.');
      a.igual((await leerCifras(a))[0].valor, 'S/ 55.00', 'La cifra de arriba no cambia con la página.');
      // Abrir uno de la página 2 y volver: sigue en la página 2
      const ruta = dos.filas[0].ruta;
      await a.tocar(`tr[data-ruta="${ruta}"] td:last-child`);
      a.igual(await a.evaluar(() => location.hash), ruta);
      await a.ir('#gastos');
      a.igual((await barra()).dice, '51 a 55 de 55 pagos', 'Al volver, sigue en la página 2.');
      // Otro tipo vuelve a la página 1; otro período, también
      await a.tocar('Anterior', '[data-gastos-lista]');
      a.igual((await leerTabla(a)).filas.length, 50, '«Anterior» vuelve a la página 1.');
      await a.tocar('Siguiente', '[data-gastos-lista]');
      await a.tocar('Compras', '[data-gastos-tipo]');
      a.igual((await barra()).dice, '1 a 50 de 55 compras', 'Con otro tipo, vuelve a la página 1.');
      await a.tocar('Siguiente', '[data-gastos-lista]');
      a.igual((await barra()).dice, '51 a 55 de 55 compras', 'En Compras, «Siguiente» lleva a la página 2.');
      await a.tocar('Semana', '[data-gastos-periodo]');
      a.igual(await barra(), { dice: '1 a 50 de 55 compras', botones: [['Anterior', true, true], ['Siguiente', false, true]] },
        'Con otro período, que también pasa de una página, vuelve a la página 1.');
    },
  },
  {
    req: 'Propuesta', nombre: 'en el celular, el texto de ejemplo de cada campo del formulario cabe entero en su campo',
    celular: true,
    async correr(a) {
      await a.abrir('#gastos/nuevo');
      // El ancho del texto de ejemplo, medido con la letra del campo, frente al lugar que deja su relleno
      const cortados = await a.evaluar(() => {
        const lienzo = document.createElement('canvas').getContext('2d');
        return [...document.querySelectorAll('.contenido form input[placeholder]')].filter((i) => {
          const e = getComputedStyle(i);
          lienzo.font = `${e.fontStyle} ${e.fontWeight} ${e.fontSize} ${e.fontFamily}`;
          const lugar = i.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight);
          return lienzo.measureText(i.placeholder).width > lugar;
        }).map((i) => `#${i.id}: «${i.placeholder}»`);
      });
      a.igual(cortados, [], 'Los textos de ejemplo que no caben');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «Y si son necesarios los iconos en los kpis?», y después «Sí, quítalos».
       Antes esta prueba pedía en la franja el ícono de cada cifra en su mosaico, con su tono (lo pagado y los gastos en
       amarillo, las compras en azul), y que cada fila llevara el tono de su tipo en la franja. Ahora pide que ninguna
       cifra de la franja lleve ícono, y que cada fila siga con el ícono de su tipo en su tono, con la misma fuerza. */
    req: 'Propuesta', nombre: 'las cifras de arriba no llevan ícono; en la tabla, cada tipo lleva su ícono en su tono: la compra en azul y el gasto en amarillo; lo anulado va apagado, como el ícono de su medio',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: [...DEL_MES, ANULADO_CON_DETALLE], turnos: [] } });
      // En la computadora: en el celular, el ícono del tipo se guarda en la tabla
      for (const tema of ['claro', 'oscuro']) {
        await a.tema(tema);
        const { franja, filas } = await leerTonos(a);
        a.igual(franja, { total: false, compra: false, gasto: false }, `En ${tema}, ninguna cifra de arriba lleva ícono`);
        a.afirmar(filas.some((f) => f.tipo === 'compra' && !f.anulado) && filas.some((f) => f.tipo === 'gasto' && !f.anulado) && filas.some((f) => f.anulado),
          'El caso trae compras, gastos y anulados a la vista: si no, no hay nada que medir.');
        // Lo vigente, con el ícono en el tono de su tipo (D.tiposDeGasto): el mismo ícono nunca sale en dos colores
        const TONO = { compra: 'azul', gasto: 'sale' };
        const vigentes = filas.filter((f) => !f.anulado);
        a.igual(vigentes.map((f) => `${f.id}: ${f.tono}`), vigentes.map((f) => `${f.id}: ${TONO[f.tipo]}`), `En ${tema}, el tono de cada fila vigente`);
        // Lo anulado, apagado: ningún tono, y su ícono en el color del ícono de su medio, que ya va apagado
        for (const f of filas.filter((x) => x.anulado)) {
          a.igual(f.tono, 'otro', `En ${tema}, el mosaico de ${f.id}, anulado, no lleva ningún tono`);
          a.igual(f.tinta, f.tintaDelMedio, `En ${tema}, el ícono del tipo de ${f.id}, anulado, va como el de su medio`);
          a.afirmar(f.contraste >= 3, `En ${tema}, el ícono del mosaico apagado de ${f.id} contrasta ${f.contraste} a 1 con su fondo: pide 3 a 1 o más (EX-18).`);
          // Y se sigue viendo como cuadro: su fondo no es el de la fila, ni quieta ni con el puntero encima
          a.igual(f.seSepara, { quieta: true, conPuntero: true }, `En ${tema}, si el fondo del mosaico apagado de ${f.id} se separa del de su fila`);
        }
      }
    },
  },
  {
    /* (Revisión del 11-dic-2026 en el visor, parte 4, M7: en el celular el detalle se cortaba con «…» para que todas
       las filas midieran lo mismo, y no se leía. Antes esta prueba pedía que toda fila vigente midiera lo mismo también
       en el celular. Ahora el detalle baja de renglón, como pide EX-29, y lo que se pide igual es lo de antes con un
       detalle de un renglón: esas filas miden lo mismo, y la anulada, también.) */
    req: 'Propuesta', nombre: 'la fila de un gasto anulado mide lo mismo que las demás: «Anulado» va en el lugar del detalle, que se ve en su ficha',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: [...DEL_MES, ANULADO_CON_DETALLE], turnos: [] } });
      for (const px of [1280, 375]) {
        await a.ancho(px);
        const filas = await leerAltos(a);
        const vigentes = filas.filter((f) => !f.anulado && f.renglones === 1);
        const anulados = filas.filter((f) => f.anulado);
        a.afirmar(vigentes.length >= 2 && anulados.length === 2, 'El caso trae filas vigentes con un detalle de un renglón y dos anuladas: si no, no hay nada que medir.');
        const alto = vigentes[0].alto;
        a.igual(vigentes.map((f) => `${f.id}: ${f.alto}`), vigentes.map((f) => `${f.id}: ${alto}`), `A ${px} px, lo que mide cada fila vigente`);
        a.igual(anulados.map((f) => `${f.id}: ${f.alto}`), anulados.map((f) => `${f.id}: ${alto}`), `A ${px} px, lo que mide cada fila anulada frente a las demás`);
        a.igual(anulados.filter((f) => !f.cabe).map((f) => f.id), [], `A ${px} px, las filas anuladas cuya insignia no cabe en su celda`);
      }
      // «Anulado» en el lugar del detalle: la fila no repite el detalle ni el tipo debajo de la categoría
      await a.ancho(1280);
      const celda = await a.texto('.contenido tr[data-ruta="#gastos/g-7"] td:first-child');
      a.incluye(celda, 'Anulado');
      a.noIncluye(celda, 'Recibo repetido');
      const sinDetalle = await a.texto('.contenido tr[data-ruta="#gastos/g-4"] td:first-child');
      a.incluye(sinDetalle, 'Anulado');
      a.noIncluye(sinDetalle, 'Compra');
      // El detalle igual se ve en la ficha
      await a.ir('#gastos/g-7');
      a.incluye(await a.texto('.contenido'), 'Recibo repetido');
    },
  },

  /* ---------- Las de la revisión independiente del 11-dic-2026 ---------- */

  {
    /* Parte 2, M3: al guardar, la lista volvía con el período, el tipo y la página de antes. Con «Compras» elegido y en
       la página 2, un gasto nuevo no se veía, y la persona creía que no se había guardado. Ahora la lista vuelve a la
       página donde está lo nuevo, sin un tipo o un período que lo esconda, y lo marca un momento. */
    req: 'Propuesta', nombre: 'lo recién guardado se ve: la lista vuelve sin el filtro que lo escondería, en la página donde está, y lo marca un momento',
    async correr(a) {
      for (const px of [1280, 375]) {
        await a.ancho(px);
        const donde = px < 768 ? 'En el celular' : 'En la computadora';
        await a.abrir('#gastos', { datos: { gastos: muchasCompras(5), turnos: [] } });
        await a.tocar('Compras', '[data-gastos-tipo]');
        await a.tocar('Siguiente', '[data-gastos-lista]');
        a.igual((await leerBarra(a)).dice, '51 a 60 de 60 compras', `${donde}, antes: las compras del mes, en la página 2`);
        // Un gasto de hoy, con Compras elegido: el tipo vuelve a Todos, y la página, a la 1, donde está lo de hoy
        await a.tocar('Registrar gasto');
        await a.tocar('Gasto', '[data-campo="tipo"]');
        await a.llenar('#monto', '7');
        await a.tocar('Luz');
        await a.tocar('Guardar');
        a.igual(await a.evaluar(() => location.hash), '#gastos', `${donde}, vuelve a Gastos y compras`);
        const nuevo = await a.evaluar(() => C.lista('gastos').find((g) => g.monto === 700).id);
        const elegidas = () => a.evaluar(() => [...document.querySelectorAll('.contenido [data-gastos-periodo] input:checked, .contenido [data-gastos-tipo] input:checked')].map((i) => i.value));
        a.igual(await elegidas(), ['mes', 'todos'], `${donde}, el mes sigue, y el tipo vuelve a Todos: con Compras, el gasto no saldría`);
        a.igual((await leerBarra(a)).dice, '1 a 50 de 61 pagos', `${donde}, la página 1, donde está lo de hoy`);
        a.igual(await leerMarca(a, '[data-gastos-lista]'), { marcadas: 1, ruta: `#gastos/${nuevo}`, seVe: true, marcada: true }, `${donde}, el gasto nuevo se ve, y marcado`);
        // La marca dura un momento y se va sola
        await a.esperar(() => {
          const tr = document.querySelector('.contenido [data-gastos-lista] tbody tr.fila--nueva');
          const muestra = document.createElement('span');
          muestra.style.background = 'var(--secondary)';
          document.body.appendChild(muestra);
          const marca = getComputedStyle(muestra).backgroundColor;
          muestra.remove();
          return !tr || getComputedStyle(tr.cells[0]).backgroundColor !== marca;
        });
      }
      await a.ancho(1280);
      // Uno de otro mes, con Hoy elegido: el período pasa al primero que lo trae (Todo), en la página donde queda
      await a.tocar('Hoy', '[data-gastos-periodo]');
      await a.tocar('Registrar gasto');
      await a.llenar('#monto', '9');
      await a.tocar('Mercadería');
      await ponerFecha(a, '2026-11-20');
      await a.tocar('Guardar');
      const viejo = await a.evaluar(() => C.lista('gastos').find((g) => g.monto === 900).id);
      a.igual(await a.evaluar(() => [...document.querySelectorAll('.contenido [data-gastos-periodo] input:checked')].map((i) => i.value)), ['todo'],
        'Lo de noviembre no sale en Hoy ni en el mes: el período pasa a Todo');
      a.igual((await leerBarra(a)).dice, '51 a 62 de 62 pagos', 'Es el más viejo: queda en la página 2, y esa se ve');
      const marca = await leerMarca(a, '[data-gastos-lista]');
      a.igual([marca.ruta, marca.seVe, marca.marcada], [`#gastos/${viejo}`, true, true], 'Y se ve, marcado, aunque esté al final de la página');
      // En el celular, con los datos de ejemplo, la fila nueva queda bajo el pliegue: sube, y el aviso no la tapa
      await a.ancho(375);
      await a.abrir('#gastos/nuevo');
      await a.llenar('#monto', '7');
      await a.tocar('Mercadería');
      await a.tocar('Guardar');
      const enElCelular = await leerMarca(a, '[data-gastos-lista]');
      a.igual([enElCelular.seVe, enElCelular.marcada], [true, true], 'En el celular, con los datos de ejemplo, el gasto nuevo se ve, sin el aviso encima');
      await a.ancho(1280);
    },
  },
  {
    /* Parte 2, M3: dos toques seguidos en «Guardar» guardaban el pago dos veces: el segundo llegaba antes de que la
       pantalla cambiara. Y el segundo de un doble toque no debe abrir lo que queda debajo. */
    req: 'Propuesta', nombre: 'dos toques en «Guardar» guardan un solo pago, y el segundo no abre lo que queda debajo',
    async correr(a) {
      await a.abrir('#gastos/nuevo', { datos: { gastos: DEL_MES, turnos: [] } });
      const antes = (await a.datos('gastos')).length;
      await a.llenar('#monto', '15');
      await a.tocar('Mercadería');
      // Dos clics en el mismo instante, antes de que cambie la pantalla
      await a.evaluar(() => {
        const b = document.querySelector('.contenido form button[type="submit"]');
        b.click();
        b.click();
      });
      await a.esperar(() => location.hash === '#gastos');
      a.igual((await a.datos('gastos')).length, antes + 1, 'Un solo pago nuevo');
      // Un doble clic de verdad, con el ratón: un solo pago, y sigue en la lista
      await a.ir('#gastos/nuevo');
      await a.llenar('#monto', '16');
      await a.tocar('Mercadería');
      await a.dobleToque('.contenido form button[type="submit"]');
      a.igual((await a.datos('gastos')).length, antes + 2, 'Otro pago, uno solo');
      a.igual(await a.evaluar(() => location.hash), '#gastos', 'El segundo clic no abre el registro que queda debajo');
    },
  },
  {
    /* Parte 2, B1 y B2: la nota de lo pagado decía «53 pagos. No suma los 2 anulados.», con otra frase que el Historial
       y Reportes para lo mismo. Ahora usa la de todas: «sin contar». Y cabe en un renglón, también en el celular. */
    req: 'Propuesta', nombre: 'lo pagado dice cuántos pagos cuenta y cuántos anulados no, con la frase de lo anulado de todas las pantallas, en un renglón',
    async correr(a) {
      for (const px of [1280, 375]) {
        await a.ancho(px);
        await a.abrir('#gastos', { datos: { gastos: [...DEL_MES, ANULADO_CON_DETALLE], turnos: [] } });
        const [total] = await leerCifras(a);
        a.igual([total.nota, total.renglones], ['3 pagos, sin contar 2 anulados.', 1], `A ${px} px, la nota de lo que pagó este mes`);
        await a.tocar('Semana', '[data-gastos-periodo]');
        a.igual((await leerCifras(a))[0].nota, '2 pagos, sin contar 2 anulados.', `A ${px} px, en la semana, desde el lunes 7`);
        await a.tocar('Hoy', '[data-gastos-periodo]');
        a.igual((await leerCifras(a))[0].nota, '1 pago, sin contar 1 anulado.', `A ${px} px, hoy`);
      }
      await a.ancho(1280);
    },
  },
  {
    /* Revisión en el visor del 11-dic-2026, parte 4, M7: en el celular el detalle de debajo de la categoría se cortaba
       («Arroz, azúcar, a…»). EX-29: lo que no cabe en la primera columna baja de renglón. */
    req: 'Propuesta', nombre: 'en el celular, el detalle de debajo de la categoría baja de renglón y se lee entero (EX-29)',
    celular: true,
    async correr(a) {
      await a.abrir('#gastos');
      const filas = await leerAltos(a);
      const largos = filas.filter((f) => f.debajo && f.debajo.length > 20);
      a.afirmar(largos.length > 0, 'Los datos de ejemplo traen detalles largos: si no, no hay nada que medir.');
      a.igual(filas.filter((f) => f.cortado).map((f) => `${f.id}: ${f.debajo}`), [], 'Ningún detalle se corta');
      a.afirmar(largos.some((f) => f.renglones > 1), 'Un detalle largo baja de renglón');
    },
  },
  {
    /* Revisión en el visor del 11-dic-2026, parte 4, M9: «Guardar» quedaba debajo del pliegue, a 887 px en la
       computadora y a 1127 en el celular. Ahora va en un pie fijo, como el cobro: se ve sin bajar, también con el
       error de un campo a la vista. */
    req: 'Propuesta', nombre: 'al registrar un gasto, «Guardar» se ve sin bajar, también con el error de un campo',
    async correr(a) {
      for (const px of [1280, 375]) {
        await a.ancho(px);
        await a.abrir('#gastos/nuevo');
        const b = await botonALaVista(a);
        a.igual([b.texto, b.seVe], ['Guardar', true], `A ${px} px, «Guardar» se ve al abrir: empieza en ${b.arriba}, la pantalla termina en ${b.fondo}`);
        // Con la categoría que falta: el error, junto a su campo, y «Guardar», a la vista a la vez
        await a.llenar('#monto', '10');
        await a.tocar('Guardar');
        const error = await a.evaluar(() => {
          const e = document.querySelector('[data-error="categoria"]');
          const c = document.querySelector('.contenido').getBoundingClientRect();
          const r = e.getBoundingClientRect();
          return !e.hidden && r.top >= c.top - 0.5 && r.bottom <= c.bottom + 0.5;
        });
        a.igual([error, (await botonALaVista(a)).seVe], [true, true], `A ${px} px, el error de la categoría y «Guardar» se ven a la vez`);
      }
      await a.ancho(1280);
    },
  },
  {
    /* Revisión en el visor del 11-dic-2026, parte 4, M10: sin ningún pago, antes del mensaje salían los períodos, la
       franja con rayas y los tipos, y el mensaje quedaba debajo del pliegue en el celular. EX-14: la pantalla vacía
       dice para qué sirve y ofrece el primer paso, y nada más. */
    req: 'Propuesta', nombre: 'sin ningún pago, la pantalla dice para qué sirve y ofrece registrar el primero, sin períodos, cifras ni tipos (EX-14)',
    async correr(a) {
      for (const px of [1280, 375]) {
        await a.ancho(px);
        await a.abrir('#gastos', { datos: 'cero' });
        const r = await a.evaluar(() => {
          const c = document.querySelector('.contenido').getBoundingClientRect();
          const barra = document.querySelector('nav.barra');
          const fondo = barra && barra.getClientRects().length ? Math.min(c.bottom, barra.getBoundingClientRect().top) : c.bottom;
          const aLaVista = (el) => !!el && el.getBoundingClientRect().top >= c.top - 0.5 && el.getBoundingClientRect().bottom <= fondo + 0.5;
          const vacio = document.querySelector('.contenido .vacio');
          const ambar = [...document.querySelectorAll('.contenido .btn-1')];
          return {
            sobra: ['[data-gastos-periodo]', '.cifras', '[data-gastos-tipo]', 'table'].filter((s) => document.querySelector(`.contenido ${s}`)),
            titulo: vacio && vacio.querySelector('h2').textContent.trim(),
            ambar: ambar.map((b) => [b.textContent.trim(), b.getAttribute('href'), !!b.closest('.vacio'), aLaVista(b)]),
            seVe: aLaVista(vacio && vacio.querySelector('h2')),
          };
        });
        a.igual(r.sobra, [], `A ${px} px, sin períodos, cifras, tipos ni tabla`);
        a.igual([r.titulo, r.seVe], ['Todavía no registró pagos', true], `A ${px} px, el mensaje primero, a la vista`);
        a.igual(r.ambar, [['Registrar gasto', '#gastos/nuevo', true, true]], `A ${px} px, el primer paso, un solo botón ámbar, debajo del mensaje y a la vista`);
      }
      await a.ancho(1280);
    },
  },

  /* ---------- El período «Fechas»: un solo campo y, al tocarlo, Desde y Hasta ----------
     Pedido de la persona del 11-dic-2026, mirando las píldoras Hoy, Semana, Mes y Todo: «Estos no deben ser los únicos
     filtros, sino que también debe existir uno personalizado donde aparecen 2 calendarios, uno desde y otro hasta».
     Los períodos son los de la base (D.periodos, C.elegirPeriodo), los mismos del Historial; antes, Gastos y compras
     tenía su propia lista de cuatro.
     Pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos
     calendarios a la vez. Antes, Desde y Hasta eran dos campos de fecha lado a lado, donde se podía escribir una fecha
     que no valía y el campo decía su error; ahora los días se tocan en los calendarios, los que no llegan están
     apagados y un rango al revés no puede ocurrir. Las pruebas de abajo que cambiaron lo dicen en su comentario.
     Pedidos de la persona del 11-dic-2026, después: mirando los dos calendarios abiertos dentro de la página, «No es
     demasiado grande y está flotar encima del contenido, no hacerlo hacia abajo y el responsive en el celular es
     demasiado espacio» (para el celular eligió «Un calendario con Desde y Hasta arriba»); y mirando las píldoras, «por
     qué el input de fechas no se pone al lado derecho de donde está hoy, semana, mes, todo y fechas». Desde entonces
     los calendarios flotan encima de lo de abajo, sin moverlo; en el celular y la tableta va uno solo, con las
     píldoras Desde y Hasta arriba; y en la computadora el campo va a la derecha de las píldoras. */

  {
    /* Antes cuidaba que, con Fechas, Desde y Hasta fueran dos campos de fecha lado a lado debajo de las píldoras, con
       su etiqueta y de 48 de alto. Cambió por el pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 -
       11/12/2026, que al tocarlo abre los dos calendarios a la vez. Ahora cuida lo mismo del campo único (48 de alto o
       más, las cinco píldoras siguen en una fila y nada se sale de la pantalla) y mide además los calendarios abiertos.
       (11-dic-2026) Cambió otra vez por los pedidos de la persona de ese día: «No es demasiado grande y está flotar
       encima del contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado espacio», con «Un
       calendario con Desde y Hasta arriba» para el celular; y «por qué el input de fechas no se pone al lado derecho
       de donde está hoy, semana, mes, todo y fechas». Antes pedía, abiertos, Desde encima de Hasta a 375 px, y a 375 y
       a 1280 que los dos empujaran hacia abajo la franja de cifras; y contaba todas las .pildora del período, que
       ahora son también Desde y Hasta, dentro del panel (medirPeriodo cuenta solo .periodo > .pildoras .pildora). Ahora
       pide a 375 px el campo debajo de las píldoras y, al tocarlo, un solo calendario, Desde, con las píldoras Desde y
       Hasta arriba, que flota encima de las cifras con la sombra de lo que flota, del ancho del campo, sin que nada lo
       tape y sin mover lo de abajo; y a 1280, el campo a la derecha de las píldoras y los dos calendarios lado a lado,
       flotando también, sin salirse. */
    req: 'Propuesta', nombre: 'en el celular, los cinco períodos van en una fila, de 48 de alto y sin cortar ningún nombre; con Fechas, un solo campo de 48 de alto debajo que abre un solo calendario, con Desde y Hasta arriba, flotando encima de lo de abajo sin moverlo; en la computadora, el campo a la derecha y los dos calendarios lado a lado, sin salirse',
    celular: true,
    async correr(a) {
      await a.abrir('#gastos');
      const cinco = ['Hoy', 'Semana', 'Mes', 'Todo', 'Fechas'];
      const bien = { nombres: cinco, unaFila: true, altas: true, cortadas: [], fuera: [] };
      const pildoras = (m) => ({ nombres: m.nombres, unaFila: m.unaFila, altas: m.altas, cortadas: m.cortadas, fuera: m.fuera });
      const flotaBien = (alineado) => ({ fueraDelFlujo: true, sombra: true, alineado, enLaPagina: true, sobreLasCifras: true, tapan: [] });
      const mes = await medirPeriodo(a);
      a.igual(pildoras(mes), bien, 'Con Mes, de fábrica, las cinco en una fila y enteras');
      a.igual([mes.campo, mes.calendarios], [null, null], 'Sin Fechas, ni el campo ni los calendarios');
      await a.tocar('Fechas', PERIODO);
      const fechas = await medirPeriodo(a);
      a.igual(pildoras(fechas), bien, 'Con Fechas, también');
      a.igual(
        [fechas.campo, fechas.escribibles, fechas.calendarios],
        [{ es: 'button button', texto: '01/12/2026 - 10/12/2026', alto: true, va: 'debajo' }, 0, null],
        'Un solo campo, debajo de las píldoras: un botón con el rango en cifras (también hoy), de 48 de alto o más, sin nada donde escribir una fecha; los calendarios, cerrados',
      );
      const antes = await lugaresDeAbajo(a);
      // Al tocarlo se abren los calendarios, cada uno en el mes de su día; en el celular se ve uno solo: al abrir, Desde
      await a.tocar(`${PERIODO} [data-periodo-abrir]`);
      const f = await a.leerFechas(PERIODO);
      a.igual([f.abierto, f.meses], [true, { desde: '2026-12', hasta: '2026-12' }], 'Al tocar el campo se abren los calendarios');
      const celular = await medirPeriodo(a);
      a.igual(pildoras(celular), bien, 'Abiertos, las cinco siguen en una fila y nada se sale de la pantalla');
      a.igual(
        [celular.campo.alto, celular.calendarios, celular.lados],
        [true, 'solo Desde', ['Desde 01/12/2026 (elegida)', 'Hasta 10/12/2026']],
        'A 375 px, un solo calendario: al abrir, Desde, con las píldoras Desde y Hasta arriba, cada una con su día',
      );
      a.igual(celular.flota, flotaBien(['izquierdo', 'derecho']), 'A 375 px, flota encima de las cifras, con la sombra de lo que flota y del ancho del campo, y nada lo tapa');
      a.igual(await lugaresDeAbajo(a), antes, 'A 375 px, abrirlo no mueve las cifras ni la lista');
      await a.capturar('periodo-fechas');
      await a.ancho(1280);
      const compu = await medirPeriodo(a);
      a.igual(
        [compu.fuera, compu.campo.va, compu.calendarios, compu.lados],
        [[], 'a la derecha', 'Desde y Hasta, lado a lado', null],
        'A 1280 px, el campo a la derecha de las píldoras y los dos calendarios, Desde a la izquierda y Hasta a la derecha, sin las píldoras Desde y Hasta y sin salirse',
      );
      a.igual(compu.flota, flotaBien(['derecho']), 'A 1280 px, flotan encima de las cifras, desde el borde derecho del campo y dentro de la página');
    },
  },
  {
    /* Antes escribía el 05/12/2026 en Hasta, y después el 10/12/2026. Cambió por el pedido de la persona del
       11-dic-2026 (un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez): los días
       se tocan en los dos calendarios (a.elegirFechas), y además cuida que el campo diga el rango en cifras. Lo demás
       que cuida no cambia. */
    req: 'Propuesta', nombre: 'con Fechas del 01/12/2026 al 05/12/2026, la tabla, su título, las píldoras de tipo y la franja cuentan solo esos días, en la hora del país, y la franja suma lo mismo que la tabla',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: DEL_RANGO, turnos: [] } });
      // De fábrica sigue el mes
      a.igual((await leerPeriodo(a)).elegido, 'mes', 'De fábrica, Mes');
      await a.tocar('Fechas', PERIODO);
      const deMes = await leerPeriodo(a);
      a.igual([deMes.fechas, deMes.texto], [['2026-12-01', '2026-12-10'], '01/12/2026 - 10/12/2026'], 'Desde el mes: del día 1 a hoy, y el campo lo dice en cifras, también hoy');
      await a.elegirFechas(PERIODO, '2026-12-01', '2026-12-05');
      const p = await leerPeriodo(a);
      a.igual(p.texto, '01/12/2026 - 05/12/2026', 'El campo dice los días elegidos');
      // Del más nuevo al más viejo: el último minuto del 5 y el primero del 1 entran; el 30/11 a las 11:59 p. m. y el 06/12 a las 12:00 a. m., no
      a.igual(p.filas, ['r-4', 'r-5', 'r-3', 'r-2', 'r-1'], 'Solo los pagos del 1 al 5, con lo anulado a la vista');
      a.igual(p.titulo, 'Pagos del 01/12/2026 al 05/12/2026');
      const cifras = await leerCifras(a);
      a.igual(cifras[0].etiqueta, 'Lo que pagó del 01/12/2026 al 05/12/2026');
      a.igual(cifras.map((c) => c.valor), ['S/ 77.00', 'S/ 25.00', 'S/ 52.00'], 'Lo pagado, las compras y los gastos de esos días, sin lo anulado');
      a.igual(cifras.map((c) => c.valor), await sumarTabla(a), 'La franja suma lo mismo que la tabla');
      a.igual(cifras[0].nota, '4 pagos, sin contar 1 anulado.', 'Lo anulado de esos días, no el del 08/12');
      // Las píldoras de tipo, dentro de esos días
      await a.tocar('Compras', '[data-gastos-tipo]');
      const compras = await leerPeriodo(a);
      a.igual([compras.titulo, compras.filas], ['Compras del 01/12/2026 al 05/12/2026', ['r-5', 'r-3', 'r-1']]);
      await a.tocar('Gastos', '[data-gastos-tipo]');
      const gastos = await leerPeriodo(a);
      a.igual([gastos.titulo, gastos.filas], ['Gastos del 01/12/2026 al 05/12/2026', ['r-4', 'r-2']]);
      a.igual((await leerCifras(a)).map((c) => c.valor), ['S/ 77.00', 'S/ 25.00', 'S/ 52.00'], 'La franja no cambia con el tipo');
      // Hasta hoy, la frase dice «a hoy»
      await a.tocar('Todos', '[data-gastos-tipo]');
      await a.elegirFechas(PERIODO, '2026-12-01', '2026-12-10');
      a.igual((await leerPeriodo(a)).titulo, 'Pagos del 01/12/2026 a hoy');
      a.igual((await leerCifras(a))[0].etiqueta, 'Lo que pagó del 01/12/2026 a hoy');
    },
  },
  {
    /* Antes escribía el mismo día en Desde y en Hasta, y cuidaba que ninguno de los dos dijera un error debajo de sí
       («Un solo día vale»). Cambió por el pedido de la persona del 11-dic-2026 (un solo campo, 01/12/2026 -
       11/12/2026, que al tocarlo abre los dos calendarios a la vez): ya no hay error que leer. Ahora cuida que el mismo
       día se pueda tocar en los dos calendarios y que el campo lo diga en cifras, también hoy, mientras la tabla y la
       franja dicen «hoy». */
    req: 'Propuesta', nombre: 'con Fechas de un solo día, la tabla y la franja cuentan ese día y lo dicen: «el 05/12/2026», «Pagos del 05/12/2026»; hoy, «hoy»; sin pagos ese día, lo dice',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: DEL_RANGO, turnos: [] } });
      await a.tocar('Fechas', PERIODO);
      await a.elegirFechas(PERIODO, '2026-12-05', '2026-12-05');
      const p = await leerPeriodo(a);
      a.igual([p.fechas, p.texto], [['2026-12-05', '2026-12-05'], '05/12/2026 - 05/12/2026'], 'Un solo día vale: el mismo día en Desde y en Hasta');
      a.igual([p.titulo, p.filas], ['Pagos del 05/12/2026', ['r-4', 'r-5']]);
      const cifras = await leerCifras(a);
      a.igual(cifras[0].etiqueta, 'Lo que pagó el 05/12/2026');
      a.igual(cifras.map((c) => c.valor), ['S/ 22.00', 'S/ 15.00', 'S/ 7.00']);
      a.igual(cifras.map((c) => c.valor), await sumarTabla(a), 'La franja suma lo mismo que la tabla');
      // Un día sin pagos: «—» en la franja, nunca un cero (EX-19), y el mensaje dice qué día
      await a.elegirFechas(PERIODO, '2026-12-02', '2026-12-02');
      a.igual((await leerCifras(a)).map((c) => c.valor), ['—', '—', '—']);
      a.igual(await a.texto('.contenido [data-gastos-tabla] .vacio h2'), 'No registró pagos el 02/12/2026');
      // Hoy, con su palabra en la tabla y en la franja; en el campo, en cifras
      await a.elegirFechas(PERIODO, '2026-12-10', '2026-12-10');
      const hoy = await leerPeriodo(a);
      a.igual([hoy.titulo, hoy.filas, hoy.texto], ['Pagos de hoy', ['r-8'], '10/12/2026 - 10/12/2026']);
      a.igual((await leerCifras(a))[0].etiqueta, 'Lo que pagó hoy');
    },
  },
  {
    /* Antes cuidaba que otra fecha volviera a la página 1 al momento, y que una fecha que no valía (Hasta antes que
       Desde, escrita a mano) dijera su error debajo de su campo mientras la tabla seguía con el último rango que valía,
       en su página. Cambió por el pedido de la persona del 11-dic-2026 (un solo campo, 01/12/2026 - 11/12/2026, que al
       tocarlo abre los dos calendarios a la vez): los días se tocan en los calendarios y un rango al revés ya no puede
       ocurrir, así que no hay error. Ahora cuida lo mismo con el campo nuevo: otro día vuelve a la página 1 al momento
       (EX-20); en Hasta, un día antes que Desde lleva Desde a ese día, y en Desde, un día después de Hasta lleva Hasta
       a ese día; la tabla pasa a ese rango, que nunca está al revés, desde la página 1 y al momento. */
    req: 'Propuesta', nombre: 'con Fechas, otro día vuelve a la página 1 al momento; Hasta antes que Desde lleva Desde a ese día, y Desde después de Hasta lleva Hasta a ese día: la tabla nunca muestra un rango al revés',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: muchasCompras(5), turnos: [] } });
      await a.tocar('Fechas', PERIODO);
      a.igual((await leerBarra(a)).dice, '1 a 50 de 60 pagos', 'Del 01/12 a hoy: las 60');
      await a.tocar('Siguiente', '[data-gastos-lista]');
      a.igual((await leerBarra(a)).dice, '51 a 60 de 60 pagos');
      // Desde el 2: siguen las mismas 60, y la página vuelve a la 1 en el mismo instante, sin esperar (EX-20)
      const dos = await diaAlMomento(a, 'desde', '2026-12-02');
      a.igual([dos.texto, dos.titulo, dos.barra], ['02/12/2026 - 10/12/2026', 'Pagos del 02/12/2026 a hoy', '1 a 50 de 60 pagos'], 'Otro día, la página 1, al momento');
      await a.tocar('Siguiente', '[data-gastos-lista]');
      a.igual((await leerBarra(a)).dice, '51 a 60 de 60 pagos');
      // En Hasta, el 1, antes que Desde el 2: Desde pasa al 1, y la tabla va a ese día desde la página 1, al momento
      const uno = await diaAlMomento(a, 'hasta', '2026-12-01');
      a.igual(
        [uno.desde, uno.hasta, uno.texto, uno.titulo, uno.barra, uno.filas],
        ['2026-12-01', '2026-12-01', '01/12/2026 - 01/12/2026', 'Pagos del 01/12/2026', null, []],
        'Hasta antes que Desde: Desde pasa a ese día, y la tabla muestra ese día, nunca un rango al revés',
      );
      a.igual(await a.texto('.contenido [data-gastos-tabla] .vacio h2'), 'No registró pagos el 01/12/2026');
      // En Desde, el 2, después de Hasta el 1: Hasta pasa al 2, al momento
      const otra = await diaAlMomento(a, 'desde', '2026-12-02');
      a.igual(
        [otra.desde, otra.hasta, otra.texto, otra.titulo, otra.barra, otra.filas.length],
        ['2026-12-02', '2026-12-02', '02/12/2026 - 02/12/2026', 'Pagos del 02/12/2026', null, 5],
        'Desde después de Hasta: Hasta pasa a ese día, y la tabla muestra ese día',
      );
      // Con Hasta el 8, la tabla sigue al rango nuevo desde la página 1: del 2 al 8, sin las 28 de ayer y de hoy, entran en una
      const ocho = await diaAlMomento(a, 'hasta', '2026-12-08');
      a.igual([ocho.desde, ocho.hasta, ocho.titulo, ocho.filas.length, ocho.barra], ['2026-12-02', '2026-12-08', 'Pagos del 02/12/2026 al 08/12/2026', 32, null]);
    },
  },
  {
    /* Antes escribía el 02/12/2026 en Desde. Cambió por el pedido de la persona del 11-dic-2026 (un solo campo,
       01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez): los días se tocan en los
       calendarios (a.elegirFechas), y al volver también sigue el texto del campo (leerPeriodo lo lee). */
    req: 'Propuesta', nombre: 'con Fechas, el período, sus días, el tipo y la página siguen al abrir un pago y volver',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: muchasCompras(5), turnos: [] } });
      await a.tocar('Fechas', PERIODO);
      await a.elegirFechas(PERIODO, '2026-12-02', '2026-12-10');
      await a.tocar('Compras', '[data-gastos-tipo]');
      await a.tocar('Siguiente', '[data-gastos-lista]');
      const antes = await leerPeriodo(a);
      a.igual([antes.fechas, antes.texto], [['2026-12-02', '2026-12-10'], '02/12/2026 - 10/12/2026']);
      a.igual((await leerBarra(a)).dice, '51 a 60 de 60 compras');
      await a.tocar(`tr[data-ruta="#gastos/${antes.filas[0]}"] td:last-child`);
      a.igual(await a.evaluar(() => location.hash), `#gastos/${antes.filas[0]}`);
      await a.tocar('.contenido .volver');
      const despues = await leerPeriodo(a);
      a.igual(despues, antes, 'Al volver: Fechas, del 02/12/2026 a hoy, en el campo, Compras y las mismas filas');
      a.igual(despues.titulo, 'Compras del 02/12/2026 a hoy');
      a.igual((await leerBarra(a)).dice, '51 a 60 de 60 compras', 'Y en la página 2');
    },
  },
  {
    /* Como pide la revisión del 11-dic-2026, parte 2, M3 (arriba, «lo recién guardado se ve»), también con Fechas: si
       lo guardado cae fuera de Desde y Hasta, la lista pasa al primer período, del más corto al más largo, que lo trae;
       si cae dentro, sigue en Fechas con sus días.
       Antes escribía los días en Desde y Hasta. Cambió por el pedido de la persona del 11-dic-2026 (un solo campo,
       01/12/2026 - 11/12/2026, que al tocarlo abre los dos calendarios a la vez): los días se tocan en los calendarios
       (a.elegirFechas), y dentro del rango cuida además que el campo siga diciendo esos días. */
    req: 'Propuesta', nombre: 'con Fechas, un pago guardado fuera de esos días se ve: la lista pasa al período que lo trae; uno de esos días sigue en Fechas',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: DEL_RANGO, turnos: [] } });
      const elegirDel1Al5 = async () => {
        await a.tocar('Fechas', PERIODO);
        await a.elegirFechas(PERIODO, '2026-12-01', '2026-12-05');
        a.igual((await leerPeriodo(a)).fechas, ['2026-12-01', '2026-12-05']);
      };
      const registrar = async (monto, dia) => {
        await a.tocar('Registrar gasto');
        await a.llenar('#monto', monto);
        await a.tocar('Mercadería');
        if (dia) await ponerFecha(a, dia);
        await a.tocar('Guardar');
        a.igual(await a.evaluar(() => location.hash), '#gastos', 'Vuelve a Gastos y compras');
        return a.evaluar((m) => C.lista('gastos').find((g) => g.monto === m).id, Math.round(Number(monto) * 100));
      };
      const seVe = async (id, donde) => {
        const m = await leerMarca(a, '[data-gastos-lista]');
        a.igual([m.marcadas, m.ruta, m.seVe, m.marcada], [1, `#gastos/${id}`, true, true], `${donde}: el pago nuevo se ve, marcado`);
      };
      // Hoy, fuera del 1 al 5: pasa a Hoy, el primero que lo trae
      await elegirDel1Al5();
      const deHoy = await registrar('7.77');
      const hoy = await leerPeriodo(a);
      a.igual([hoy.elegido, hoy.fechas, hoy.texto, hoy.titulo], ['hoy', null, null, 'Pagos de hoy'], 'Lo de hoy no sale del 1 al 5: el período pasa a Hoy, sin el campo de las fechas');
      await seVe(deHoy, 'En Hoy');
      // El 03/12, dentro: sigue en Fechas, con los mismos días
      await elegirDel1Al5();
      const delTres = await registrar('8.88', '2026-12-03');
      const tres = await leerPeriodo(a);
      a.igual(
        [tres.elegido, tres.fechas, tres.texto, tres.titulo],
        ['fechas', ['2026-12-01', '2026-12-05'], '01/12/2026 - 05/12/2026', 'Pagos del 01/12/2026 al 05/12/2026'],
        'Lo del 3 sale del 1 al 5: sigue en Fechas, y el campo dice esos días',
      );
      await seVe(delTres, 'En Fechas');
      // El 20/11, antes del mes: pasa a Todo
      const viejo = await registrar('9.99', '2026-11-20');
      const todo = await leerPeriodo(a);
      a.igual([todo.elegido, todo.fechas, todo.texto, todo.titulo], ['todo', null, null, 'Todos sus pagos'], 'Lo del 20/11 no sale en Hoy, la semana ni el mes: el período pasa a Todo');
      await seVe(viejo, 'En Todo');
    },
  },
  {
    /* Nueva, por el pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre
       los dos calendarios a la vez. Cuida lo que antes cuidaba el error «Hasta no puede ser antes que Desde» de los dos
       campos de fecha: toque el día que toque, en cualquiera de los dos calendarios, el rango nunca queda al revés. En
       Desde, un día después de Hasta lleva Hasta a ese día; en Hasta, un día antes que Desde lleva Desde a ese día. Y
       con cada toque, al momento (EX-20) y con los calendarios abiertos: el campo, las marcas de los dos calendarios
       (el día elegido de cada uno, lleno, y el tinte de los días del rango) y la tabla, con los pagos de esos días y
       nada más. */
    req: 'Propuesta', nombre: 'con Fechas, toque el día que toque en Desde o en Hasta, la lista nunca muestra un rango al revés: el campo, las marcas de los dos calendarios y la tabla siguen al momento, con los calendarios abiertos',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: DEL_RANGO, turnos: [] } });
      await a.tocar('Fechas', PERIODO);
      // Del 1 al 10 en Desde y del 10 al 1 en Hasta, uno y uno: Desde alcanza a Hasta y lo pasa, y Hasta a Desde
      const dia = (d) => `2026-12-${String(d).padStart(2, '0')}`;
      const jugadas = [];
      for (let d = 1; d <= 10; d++) jugadas.push(['desde', dia(d)], ['hasta', dia(11 - d)]);
      const vistas = await tocarAlMomento(a, jugadas);
      // Lo que debe quedar, toque a toque: el día tocado y, si el rango queda al revés, el otro en ese mismo día
      const diaEnLima = (ms) => new Date(ms - 5 * 3600 * 1000).toISOString().slice(0, 10);
      let rango = { desde: '2026-12-01', hasta: '2026-12-10' };
      jugadas.forEach(([cual, tocado], i) => {
        rango = cual === 'desde'
          ? { desde: tocado, hasta: tocado > rango.hasta ? tocado : rango.hasta }
          : { desde: tocado < rango.desde ? tocado : rango.desde, hasta: tocado };
        const dias = diasEntre(rango.desde, rango.hasta);
        const v = vistas[i];
        a.igual(
          { desde: v.desde, hasta: v.hasta, texto: v.texto, abierto: v.abierto, marcas: v.marcas, filas: v.filas },
          {
            desde: rango.desde,
            hasta: rango.hasta,
            texto: `${enCifras(rango.desde)} - ${enCifras(rango.hasta)}`,
            abierto: true,
            marcas: { desde: { elegido: [rango.desde], rango: dias }, hasta: { elegido: [rango.hasta], rango: dias } },
            filas: DEL_RANGO.filter((g) => dias.includes(diaEnLima(g.fecha))).sort((x, y) => y.fecha - x.fecha).map((g) => g.id),
          },
          `Al tocar el ${enCifras(tocado)} en ${cual === 'desde' ? 'Desde' : 'Hasta'} (toque ${i + 1} de ${jugadas.length})`,
        );
      });
    },
  },
  {
    /* Nueva, por el pedido de la persona del 11-dic-2026: un solo campo, 01/12/2026 - 11/12/2026, que al tocarlo abre
       los dos calendarios a la vez. Cuida lo que antes cuidaba el error «Ese día todavía no llega» de los dos campos de
       fecha: los días después de hoy se ven, pero están apagados en los dos calendarios, y la flecha del mes siguiente
       también, porque se está en el mes de hoy. Hoy sí se elige y lleva su marca (aria-current). */
    req: 'Propuesta', nombre: 'con Fechas, los días después de hoy se ven apagados en los dos calendarios, y también el mes siguiente; hoy se elige y lleva su marca',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: DEL_RANGO, turnos: [] } });
      await a.tocar('Fechas', PERIODO);
      await a.tocar(`${PERIODO} [data-periodo-abrir]`);
      const dias = await a.evaluar((s) => ['desde', 'hasta'].map((k) => {
        const cal = document.querySelector(`${s} [data-calendario="${k}"]`);
        const botones = [...cal.querySelectorAll('button[data-dia]')];
        return {
          mes: cal.querySelector('[data-mes]').dataset.mes,
          prendidos: botones.filter((b) => !b.disabled).map((b) => b.dataset.dia),
          apagados: botones.filter((b) => b.disabled).map((b) => b.dataset.dia),
          hoy: botones.filter((b) => b.getAttribute('aria-current') === 'date').map((b) => b.dataset.dia),
          mesSiguiente: cal.querySelector('[data-mes-despues]').disabled ? 'apagado' : 'prendido',
        };
      }), PERIODO);
      const bien = { mes: '2026-12', prendidos: diasEntre('2026-12-01', '2026-12-10'), apagados: diasEntre('2026-12-11', '2026-12-31'), hoy: ['2026-12-10'], mesSiguiente: 'apagado' };
      a.igual(dias, [bien, bien], 'En Desde y en Hasta: del 1 al 10 se eligen; del 11 al 31 se ven apagados, y el mes siguiente también');
      // Hoy se elige: en Desde, con Hasta en hoy, el rango es solo hoy
      const hoy = await diaAlMomento(a, 'desde', '2026-12-10');
      a.igual([hoy.desde, hoy.hasta, hoy.texto, hoy.titulo, hoy.filas], ['2026-12-10', '2026-12-10', '10/12/2026 - 10/12/2026', 'Pagos de hoy', ['r-8']]);
    },
  },
  {
    /* Nueva, por dos pedidos de la persona del 11-dic-2026. Mirando las píldoras Hoy, Semana, Mes, Todo y Fechas: «por
       qué el input de fechas no se pone al lado derecho de donde está hoy, semana, mes, todo y fechas». Y mirando los
       dos calendarios abiertos dentro de la página: «No es demasiado grande y está flotar encima del contenido, no
       hacerlo hacia abajo». Antes el campo iba debajo de las píldoras y, al abrirlos, los calendarios empujaban hacia
       abajo las cifras y la lista. Ahora, en la computadora, el campo va a la derecha de las píldoras, y el panel de
       los dos calendarios flota encima, desde el borde derecho del campo: abrirlo, tocar un día y cerrarlo no mueven
       las cifras, la lista ni su primera fila. */
    req: 'Propuesta', nombre: 'con Fechas, en la computadora, el campo va a la derecha de las píldoras, y abrir los dos calendarios no mueve las cifras ni la lista: el panel queda encima (pedido del 11-dic-2026)',
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: DEL_RANGO, turnos: [] } });
      await a.tocar('Fechas', PERIODO);
      const cerrado = await medirPeriodo(a);
      a.igual(
        [cerrado.campo.texto, cerrado.campo.va, cerrado.calendarios],
        ['01/12/2026 - 10/12/2026', 'a la derecha', null],
        'El campo, a la derecha de las píldoras: en su misma fila, centrado en alto y a la distancia de un campo a otro; los calendarios, cerrados',
      );
      const antes = await lugaresDeAbajo(a);
      await a.tocar(`${PERIODO} [data-periodo-abrir]`);
      a.igual((await a.leerFechas(PERIODO)).abierto, true, 'Al tocar el campo se abren los calendarios');
      const abierto = await medirPeriodo(a);
      a.igual(
        [abierto.calendarios, abierto.lados, abierto.fuera],
        ['Desde y Hasta, lado a lado', null, []],
        'Desde a la izquierda y Hasta a la derecha, sin las píldoras Desde y Hasta, y nada se sale de la pantalla',
      );
      a.igual(
        abierto.flota,
        { fueraDelFlujo: true, sombra: true, alineado: ['derecho'], enLaPagina: true, sobreLasCifras: true, tapan: [] },
        'El panel flota encima de las cifras, con la sombra de lo que flota (EX-17), desde el borde derecho del campo y dentro de la página, y nada lo tapa',
      );
      a.igual(await lugaresDeAbajo(a), antes, 'Abrirlo no mueve las cifras, la lista ni su primera fila');
      // Un día tocado cambia la lista al momento, debajo del panel abierto, y nada se mueve
      const cinco = await diaAlMomento(a, 'hasta', '2026-12-05');
      a.igual([cinco.abierto, cinco.filas], [true, ['r-4', 'r-5', 'r-3', 'r-2', 'r-1']], 'Con Hasta el 05/12/2026, la lista cambia al momento, con el panel abierto');
      a.igual(await lugaresDeAbajo(a), antes, 'Con otro día, las cifras y la lista siguen en su lugar');
      // «Listo» lo cierra, y lo de abajo sigue en su lugar
      await a.tocar(`${PERIODO} [data-periodo-listo]`);
      a.igual((await a.leerFechas(PERIODO)).abierto, false, '«Listo» cierra los calendarios');
      a.igual(await lugaresDeAbajo(a), antes, 'Cerrarlo tampoco mueve nada');
    },
  },
  {
    /* Nueva, por el pedido de la persona del 11-dic-2026, mirando los dos calendarios abiertos: «el responsive en el
       celular es demasiado espacio»; para el celular eligió «Un calendario con Desde y Hasta arriba». Antes, en el
       celular, Desde y Hasta iban uno encima del otro y los dos se veían a la vez. Cuida que con un solo calendario se
       elija igual un rango con a.elegirFechas y a.tocarDia, que tocan la píldora Desde o Hasta cuando hace falta, y
       que el campo, el título, la lista y sus cifras lo sigan. */
    req: 'Propuesta', nombre: 'con Fechas, en el celular, elegir los días en el único calendario, con las píldoras Desde y Hasta, cambia la lista y sus cifras (pedido del 11-dic-2026)',
    celular: true,
    async correr(a) {
      await a.abrir('#gastos', { datos: { gastos: DEL_RANGO, turnos: [] } });
      await a.tocar('Fechas', PERIODO);
      const valores = async () => (await leerCifras(a)).map((c) => c.valor);
      const mes = await leerPeriodo(a);
      a.igual(
        [mes.texto, mes.titulo, mes.filas],
        ['01/12/2026 - 10/12/2026', 'Pagos del 01/12/2026 a hoy', ['r-8', 'r-7', 'r-6', 'r-4', 'r-5', 'r-3', 'r-2', 'r-1']],
        'Desde el mes: del día 1 a hoy',
      );
      a.igual(await valores(), ['S/ 92.50', 'S/ 40.50', 'S/ 52.00'], 'Lo pagado, las compras y los gastos del mes, sin lo anulado');
      // Del 1 al 5, y «Listo»
      await a.elegirFechas(PERIODO, '2026-12-01', '2026-12-05');
      const cincoDias = await leerPeriodo(a);
      a.igual(
        [cincoDias.texto, cincoDias.titulo, cincoDias.filas],
        ['01/12/2026 - 05/12/2026', 'Pagos del 01/12/2026 al 05/12/2026', ['r-4', 'r-5', 'r-3', 'r-2', 'r-1']],
        'Del 1 al 5: el campo, el título y la lista cambian',
      );
      const delCinco = await leerCifras(a);
      a.igual([delCinco.map((c) => c.valor), delCinco[0].nota], [['S/ 77.00', 'S/ 25.00', 'S/ 52.00'], '4 pagos, sin contar 1 anulado.'], 'Del 1 al 5, sus cifras');
      a.igual(delCinco.map((c) => c.valor), await sumarTabla(a), 'Del 1 al 5, la franja suma lo mismo que la tabla');
      // Del 3 al 8, sin cerrar: después de Desde, el calendario pasa solo a Hasta, y las píldoras dicen los días
      await a.elegirFechas(PERIODO, '2026-12-03', '2026-12-08', { cerrar: false });
      const abierto = await medirPeriodo(a);
      a.igual([abierto.calendarios, abierto.lados], ['solo Hasta', ['Desde 03/12/2026', 'Hasta 08/12/2026 (elegida)']], 'Después de Desde, el calendario pasó solo a Hasta');
      const delTres = await leerPeriodo(a);
      a.igual(
        [delTres.texto, delTres.titulo, delTres.filas],
        ['03/12/2026 - 08/12/2026', 'Pagos del 03/12/2026 al 08/12/2026', ['r-7', 'r-6', 'r-4', 'r-5', 'r-3', 'r-2']],
        'Del 3 al 8, con el calendario abierto: la lista cambia',
      );
      a.igual(await valores(), ['S/ 70.00', 'S/ 18.00', 'S/ 52.00'], 'Del 3 al 8, sus cifras');
      // Con Hasta a la vista, otro día en Desde: a.tocarDia toca primero la píldora Desde
      await a.tocarDia(PERIODO, 'desde', '2026-12-01');
      const delUno = await leerPeriodo(a);
      a.igual(
        [delUno.texto, delUno.titulo, delUno.filas],
        ['01/12/2026 - 08/12/2026', 'Pagos del 01/12/2026 al 08/12/2026', ['r-7', 'r-6', 'r-4', 'r-5', 'r-3', 'r-2', 'r-1']],
        'Desde el 1, por su píldora: la lista suma el pago del 1',
      );
      const cifras = await leerCifras(a);
      a.igual([cifras.map((c) => c.valor), cifras[0].nota], [['S/ 80.00', 'S/ 28.00', 'S/ 52.00'], '5 pagos, sin contar 2 anulados.'], 'Del 1 al 8, sus cifras');
      a.igual(cifras.map((c) => c.valor), await sumarTabla(a), 'Del 1 al 8, la franja suma lo mismo que la tabla');
    },
  },
];
