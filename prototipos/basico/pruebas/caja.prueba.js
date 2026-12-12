// Pruebas de la Caja (caja.js). Persona B.

async function cerrarSiEstaAbierta(a) {
  if (await a.evaluar(() => !!C.turnoAbierto())) {
    const esperado = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
    await a.tocar('Cerrar la caja', '.cabeza');
    await a.llenar('#contado', (esperado / 100).toFixed(2));
    await a.tocar('Ver la cuenta');
    await a.tocar('Cerrar la caja', '.modal__pie');
  }
}

// El reloj de las pruebas (ayudas.js): jueves 10-dic-2026, 3 p. m. en Lima
const HOY = Date.parse('2026-12-10T15:00:00-05:00');
const HORA = 3600 * 1000;
const DIA = 24 * HORA;

// Los casos armados a mano. El medio que cae en la caja se llama «billetes», no «efectivo»: así se ve que caja.js
// no escribe el id de ningún medio (RF-CAJ-01).
function mediosDelCaso() {
  return [
    { id: 'billetes', nombre: 'Efectivo', caeEn: 'caja', seApaga: false, orden: 1, por: 'p1', estado: 'activo' },
    { id: 'yape', nombre: 'Yape', caeEn: 'cuenta', seApaga: true, orden: 2, por: 'p1', estado: 'activo' },
    { id: 'plin', nombre: 'Plin', caeEn: 'cuenta', seApaga: true, orden: 3, por: 'p1', estado: 'activo' },
  ];
}
const turno = (id, abierto, cerrado, extra) => ({
  id, abierto, fondo: 10000, por: 'p1', cerrado, cerradoPor: cerrado ? 'p1' : null, contado: null,
  situacion: cerrado ? 'cerrada' : 'abierta', explicacion: null, estado: 'activo', ...extra,
});
const venta = (id, numero, fecha, turnoId, cobros) => {
  const total = cobros.reduce((s, c) => s + c.monto, 0);
  return {
    id, numero, fecha, turno: turnoId, lineas: [{ producto: 'pro-1', nombre: 'Arroz 1 kg', cantidad: 1, precio: total, costo: null }],
    total, cobros, recibido: total, vuelto: 0, por: 'p1', estado: 'activo',
  };
};
const regla = (id, nombre, valor, desde) => ({ id, regla: nombre, valor, desde, por: 'p1', estado: 'activo' });
function caso({ turnos = [], ventas = [], reversos = [], movimientos = [], gastos = [], reglas, medios = mediosDelCaso() } = {}) {
  return {
    productos: [{ id: 'pro-1', nombre: 'Arroz 1 kg', precio: 480, costo: 390, categoria: 'Abarrotes', codigo: null, estado: 'activo' }],
    ventas, reversos, turnos, movimientos, gastos, medios,
    reglas: reglas || [regla('r-1', 'llevar-caja', true, HOY - 60 * DIA)],
  };
}

// Dos cajas cerradas que faltaron S/ 1.00 cada una: la de hace tres días, cuando se aceptaban S/ 0.50, y la de ayer,
// cuando ya se aceptaban S/ 2.00
function dosCajasCerradas() {
  const t1 = turno('tur-1', HOY - 3 * DIA - 7 * HORA, HOY - 3 * DIA + 6 * HORA, { contado: { billetes: 9900, yape: 0, plin: 0 }, explicacion: 'No sé qué pasó' });
  const t2 = turno('tur-2', HOY - DIA - 7 * HORA, HOY - DIA + 6 * HORA, { contado: { billetes: 10400, yape: 250, plin: 0 } });
  return caso({
    turnos: [t1, t2],
    ventas: [venta('ven-1', 1, HOY - DIA - 5 * HORA, 'tur-2', [{ medio: 'billetes', monto: 500 }]), venta('ven-2', 2, HOY - DIA - 4 * HORA, 'tur-2', [{ medio: 'yape', monto: 250 }])],
    reglas: [
      regla('r-1', 'llevar-caja', true, HOY - 60 * DIA),
      regla('r-2', 'tolerancia-caja', 50, HOY - 60 * DIA),
      regla('r-3', 'tolerancia-caja', 200, HOY - 2 * DIA),
    ],
  });
}
// La fila de una caja anterior en su tabla, que desde el 11-dic-2026 está en su propia pantalla, #caja/anteriores
const filaDe = (id) => `[data-caja-anteriores] tr:has(a[data-turno="${id}"])`;
const ANTERIORES = '#caja/anteriores';

const movimiento = (id, turnoId, fecha, tipo, monto, motivo) => ({ id, turno: turnoId, fecha, tipo, monto, motivo, por: 'p1', estado: 'activo' });
const gasto = (id, turnoId, fecha, monto, detalle, medio = 'billetes') => ({
  id, fecha, tipo: 'gasto', categoria: 'Luz', proveedor: '', detalle, monto, medio, turno: turnoId, situacion: 'registrado', anulado: null, por: 'p1', estado: 'activo',
});
const reverso = (id, ventaId, fecha, turnoId, devoluciones, motivo = 'Cobró otro producto') => ({
  id, venta: ventaId, fecha, turno: turnoId, motivo, total: devoluciones.reduce((s, d) => s + d.monto, 0), devoluciones, por: 'p1', estado: 'activo',
});

/* Otra pestaña con la maqueta guarda: cambia esas filas en lo guardado y avisa como avisa el navegador, con el evento
   «storage» y lo nuevo. filas: [{ col, fila }]; una fila con un id que ya está la reemplaza. Se pasa a a.evaluar. */
function otraPestanaGuarda(filas) {
  const a = window.__pruebas.almacen('coddvisor-basico-v1');
  for (const { col, fila } of filas) {
    const lista = a.colecciones[col] || (a.colecciones[col] = []);
    const i = lista.findIndex((f) => f.id === fila.id);
    if (i >= 0) lista[i] = fila;
    else lista.push(fila);
  }
  const texto = JSON.stringify(a.todo);
  localStorage.setItem(a.clave, texto);
  window.dispatchEvent(new StorageEvent('storage', { key: a.clave, newValue: texto }));
  return true;
}

/* Lo que dice la ventana del cierre de una caja anterior y si se lee entera: sus filas, su pie, si la tabla mide lo
   que mide su caja (no queda aplastada en la ventana), si el monto de cada fila se ve sin correr la tabla y si el
   monto quedó fijo. Se pasa a a.evaluar. */
async function leerCierre() {
  await new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
  const t = (x) => window.__pruebas.norma(x.innerText);
  const tabla = document.querySelector('.modal .tabla');
  if (!tabla) return null;
  const caja = tabla.closest('.tabla-caja');
  const marco = tabla.closest('.tabla-scroll');
  marco.scrollLeft = 0;
  const visto = marco.getBoundingClientRect();
  return {
    titulo: t(document.querySelector('.modal h2')),
    filas: [...tabla.querySelectorAll('tbody tr')].map((tr) => [...tr.cells].map(t)),
    pie: [...tabla.querySelectorAll('tfoot td')].map(t),
    entera: Math.round(caja.getBoundingClientRect().height) >= Math.round(tabla.getBoundingClientRect().height),
    montosALaVista: [...tabla.querySelectorAll('tr')].every((tr) => {
      const r = tr.cells[tr.cells.length - 1].getBoundingClientRect();
      return r.width > 0 && r.left >= visto.left - 0.5 && r.right <= visto.right + 0.5 && r.bottom <= caja.getBoundingClientRect().bottom + 0.5;
    }),
    montoFijo: !marco.hasAttribute('data-fin-suelta'),
  };
}

/* «La cuenta de la caja», por lo que se ve: su título, sus encabezados, cada fila con sus celdas (lo de debajo del
   nombre va en la misma celda), el pie y si «Anotar entrada» y «Anotar salida» van con la tabla. Se pasa a a.evaluar. */
function leerCuenta() {
  const s = document.querySelector('[data-caja-cuenta]');
  const tabla = s && s.querySelector('table');
  if (!tabla) return null;
  const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : '');
  return {
    titulo: t(s.querySelector('h2')),
    cabeza: [...tabla.querySelectorAll('thead th')].map(t),
    filas: [...tabla.querySelectorAll('tbody tr')].map((tr) => [...tr.cells].map(t)),
    pie: [...tabla.querySelectorAll('tfoot td')].map(t),
    anotar: ['entrada', 'salida'].every((x) => !!s.querySelector(`[data-accion="${x}"]`)),
  };
}
// Un monto que se ve, con su signo, en céntimos: «−S/ 1,015.00» es -101500
const centimos = (texto) => {
  const n = Math.round(Number(String(texto).replace(/[^\d.]/g, '')) * 100);
  return /^\s*[−-]/.test(String(texto)) ? -n : n;
};

/* Una caja abierta hoy a las 8:00 a. m. con S/ 100.00 donde pasó de todo: una entrada a las 8:30, antes de vender;
   dos ventas en efectivo (la segunda, anulada después, devolvió S/ 3.00 de la caja), una por Yape, una salida y un
   gasto pagado con la caja. Cobrado
   en esta caja: S/ 7.50. Debe haber: 100 + 8 − 3 + 20 − 15 − 12 = S/ 98.00. */
function cajaConDeTodo() {
  const mov = (id, fecha, tipo, monto, motivo) => ({ id, turno: 'tur-1', fecha, tipo, monto, motivo, por: 'p1', estado: 'activo' });
  return caso({
    turnos: [turno('tur-1', HOY - 7 * HORA, null)],
    ventas: [
      venta('ven-1', 1, HOY - 6 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]),
      venta('ven-2', 2, HOY - 5 * HORA, 'tur-1', [{ medio: 'yape', monto: 250 }]),
      venta('ven-3', 3, HOY - 4 * HORA, 'tur-1', [{ medio: 'billetes', monto: 300 }]),
    ],
    reversos: [{ id: 'rev-1', venta: 'ven-3', fecha: HOY - 3 * HORA, turno: 'tur-1', motivo: 'Cobró otro producto', total: 300, devoluciones: [{ medio: 'billetes', monto: 300 }], por: 'p1', estado: 'activo' }],
    movimientos: [mov('mov-1', HOY - 6.5 * HORA, 'entrada', 2000, 'Sencillo para el vuelto'), mov('mov-2', HOY - 2 * HORA, 'salida', 1500, 'Movilidad')],
    gastos: [{
      id: 'gas-1', fecha: HOY - HORA, tipo: 'gasto', categoria: 'Luz', proveedor: '', detalle: 'Recibo de luz', monto: 1200,
      medio: 'billetes', turno: 'tur-1', situacion: 'registrado', anulado: null, por: 'p1', estado: 'activo',
    }],
  });
}

// El tono de cada mosaico de la pantalla, por lo que se ve (window.__pruebas.tonosDeMosaicos): «entra», «cuenta»,
// «sale», «anulado», «azul», «ambar» (el del botón principal, que no puede ir en un mosaico, EX-10) u «otro».
const tonosDeMosaicos = (a) => a.evaluar(() => window.__pruebas.tonosDeMosaicos());

/* La flecha de cada fila de «La cuenta de la caja», por lo que se ve en su monto: el signo que la acompaña, su tono
   («entra» si va en el color del mosaico de lo que entra, «sale» si va en el de lo que sale, «otro» si en ninguno; el
   color de cada uno, de una muestra puesta en la misma pantalla) y su contraste con el fondo de su celda. (Cambio del
   11-dic-2026: antes la flecha iba en la columna «Tipo» de «Lo que entró y salió», con la palabra «Entrada» o
   «Salida»; ahora va junto al monto y su signo, en la tabla que junta los dos bloques.) */
const flechasDeLaCaja = (a) => a.evaluar(() => {
  const raiz = document.querySelector('.contenido');
  const muestra = (tono) => {
    const x = document.createElement('span');
    x.className = `icono-mosaico icono-mosaico--${tono}`;
    raiz.appendChild(x);
    const color = getComputedStyle(x).color;
    x.remove();
    return color;
  };
  const tonos = { entra: muestra('entra'), sale: muestra('sale') };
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
  return [...document.querySelectorAll('[data-caja-cuenta] tbody tr')].map((tr) => {
    const celda = tr.querySelector('td:last-child');
    const flecha = celda.querySelector('.con-icono > .ic');
    const color = flecha ? getComputedStyle(flecha).color : null;
    return {
      signo: window.__pruebas.norma(celda.innerText).charAt(0),
      tono: color === tonos.entra ? 'entra' : color === tonos.sale ? 'sale' : 'otro',
      contraste: color ? contraste(color, getComputedStyle(celda).backgroundColor) : 0,
    };
  });
});

/* «Cómo le pagaron» (C.tablaPorMedio) dentro de «selector», como lo lee ventas.prueba.js: si se ve, si está abierto,
   su título y su alto; los encabezados; cada fila con su medio (data-medio), su nombre, lo de debajo del nombre, sus
   ventas, lo cobrado, si va a la derecha, el trazo de su ícono y si el ícono va en la tinta de su nombre; el pie y la
   nota. Se pasa a a.evaluar. */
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
      ventas: t(tr.cells[1]),
      cobrado: t(tr.cells[2]),
      derecha: getComputedStyle(tr.cells[2]).textAlign === 'right',
      trazo: ic ? ic.innerHTML : '',
      enTinta: !!ic && !!marca && getComputedStyle(ic).color === getComputedStyle(marca).color,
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
    nota: t(d.querySelector('.seccion__nota')),
  };
}

// Cuántos renglones ocupa, dentro de «selector», la hora de una frase con la palabra que la anuncia: «las 6:56 a. m.»
// va en uno solo. La frase es la de C.horaFrase y la hora, la de C.hora; encontrada dice si la hora está tal cual
// en la frase y la frase en la pantalla (sin eso no hay nada que medir).
const renglonesDeLaHora = (a, selector, ms) => a.evaluar((s, cuando) => {
  const el = document.querySelector(s);
  const frase = C.horaFrase(cuando);
  const hora = C.hora(cuando);
  if (!el || !frase.includes(hora)) return { pedazo: frase, encontrada: false, renglones: 0 };
  const antes = frase.slice(0, frase.lastIndexOf(hora)).trimEnd();
  const pedazo = frase.slice(antes.search(/\S+$/));
  const andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let nodo = andar.nextNode(); nodo; nodo = andar.nextNode()) {
    const i = nodo.data.indexOf(pedazo);
    if (i < 0) continue;
    const r = document.createRange();
    r.setStart(nodo, i);
    r.setEnd(nodo, i + pedazo.length);
    return { pedazo, encontrada: true, renglones: new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size };
  }
  return { pedazo, encontrada: false, renglones: 0 };
}, selector, ms);

/* Las celdas de una tabla que nunca se leen enteras: se corre su marco (.tabla-scroll) de punta a punta, con el
   ajuste de la tabla (scroll-snap), y en cada parada se mira si el texto de cada celda queda entre las columnas fijas
   y dentro del marco. Una celda que en ninguna parada se ve entera está tapada. Si la tabla no corre, se mira una
   sola vez. Antes se esperan dos cuadros: nucleo.js mide el ancho de la columna fija (--tabla-fija) en uno. */
const celdasTapadas = (a, selector) => a.evaluar(async (s) => {
  await new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
  const tabla = document.querySelector(`${s} table`);
  const marco = tabla.closest('.tabla-scroll') || tabla.parentElement;
  const filas = [...tabla.querySelectorAll('tr')];
  const vistas = new Set();
  const max = Math.max(0, marco.scrollWidth - marco.clientWidth);
  const rango = document.createRange();
  for (let x = 0; x <= max + 4; x += 4) {
    marco.scrollLeft = x;
    const caja = marco.getBoundingClientRect();
    filas.forEach((tr, i) => {
      const celdas = [...tr.children];
      const fijas = celdas.map((c) => getComputedStyle(c).position === 'sticky');
      celdas.forEach((c, j) => {
        let izq = caja.left;
        let der = caja.right;
        celdas.forEach((otra, k) => {
          if (k === j || !fijas[k]) return;
          const r = otra.getBoundingClientRect();
          if (k < j) izq = Math.max(izq, r.right);
          else der = Math.min(der, r.left);
        });
        rango.selectNodeContents(c);
        const t = rango.getBoundingClientRect();
        if (t.width === 0 || (t.left >= izq - 0.5 && t.right <= der + 0.5)) vistas.add(`${i}:${j}`);
      });
    });
  }
  marco.scrollLeft = 0;
  const tapadas = [];
  filas.forEach((tr, i) => [...tr.children].forEach((c, j) => {
    if (!vistas.has(`${i}:${j}`)) tapadas.push(window.__pruebas.norma(c.innerText));
  }));
  return tapadas;
}, selector);

export default [
  {
    req: 'RF-CAJ-06', nombre: 'la caja abierta muestra lo cobrado arriba, «Vender» en ámbar y «Registrar gasto»',
    async correr(a) {
      await a.abrir('#caja');
      const t = await a.texto();
      a.incluye(t, 'Cobrado en esta caja');
      a.afirmar(await a.p.locator('.contenido .btn-1').count() === 1, 'Debe haber un solo botón ámbar.');
      a.incluye(await a.texto('.contenido .btn-1'), 'Vender');
      a.incluye(t, 'Registrar gasto');
    },
  },
  {
    req: 'RF-CAJ-02', nombre: 'se abre con su fondo y nunca hay dos abiertas',
    async correr(a) {
      await a.abrir('#caja');
      await cerrarSiEstaAbierta(a);
      a.incluye(await a.texto(), 'La caja está cerrada');
      await a.tocar('Abrir la caja');
      await a.llenar('#fondo', '100');
      await a.tocar('Abrir la caja', '.modal__pie');
      const abiertas = (await a.datos('turnos')).filter((t) => t.situacion === 'abierta');
      a.afirmar(abiertas.length === 1 && abiertas[0].fondo === 10000, 'Debía quedar una sola caja abierta con S/ 100.00.');
      a.igual(abiertas[0].abierto, await a.evaluar(() => C.ahora()), 'Se abre con la hora de C.ahora(), no con la de la computadora.');
      a.igual(abiertas[0].por, await a.evaluar(() => C.persona()), 'Queda a nombre de quien la abre.');
      // Lo que debe haber va al pie de La cuenta de la caja (cambio del 11-dic-2026: antes, en su propia cifra)
      a.igual((await a.evaluar(leerCuenta)).pie, ['Debe haber en la caja', '', 'S/ 100.00'], 'Recién abierta, debe haber el fondo');
      /* Revisión independiente del 11-dic-2026, parte 3, M5: el nombre decía «nunca hay dos abiertas» y nunca intentaba
         abrir otra. Ahora lo intenta de verdad, de las dos formas (RF-CAJ-02, segundo caso). */
      // 1. Desde la Caja, la base lo impide: un turno abierto más, guardado por caja.js, su dueño, no se guarda
      const intento = await a.evaluar(() => {
        const carpeta = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
        window.__resultado = 'no corrió';
        const s = document.createElement('script');
        s.textContent = `try { C.guardar('turnos', { abierto: C.ahora(), fondo: 5000, por: C.persona(), cerrado: null, cerradoPor: null, contado: null, situacion: 'abierta', explicacion: null }); window.__resultado = 'guardó'; } catch (e) { window.__resultado = 'lanzó'; }\n//# sourceURL=${carpeta}caja.js`;
        document.head.appendChild(s);
        s.remove();
        return window.__resultado;
      });
      a.igual(intento, 'lanzó', 'Guardar una segunda caja abierta desde caja.js lanza un error');
      a.igual((await a.datos('turnos')).filter((t) => t.situacion === 'abierta').length, 1, 'Sigue una sola caja abierta');
      // 2. Con la ventana «Abrir la caja» a medio llenar, otra pestaña abre la suya: al tocar «Abrir la caja», se avisa
      await cerrarSiEstaAbierta(a);
      await a.tocar('Abrir la caja');
      await a.llenar('#fondo', '100');
      const otra = await a.evaluar(() => ({ ahora: C.ahora(), persona: C.persona() }));
      await a.evaluar(otraPestanaGuarda, [{ col: 'turnos', fila: turno('tur-otra', otra.ahora, null, { fondo: 5000, por: otra.persona }) }]);
      await a.esperar(150);
      a.igual(await a.evaluar(() => (document.querySelector('#fondo') || {}).value ?? null), '100', 'La ventana sigue abierta con lo escrito (EX-12)');
      await a.tocar('Abrir la caja', '.modal__pie');
      a.incluye(await a.texto('.modal'), 'Ya hay una caja abierta.');
      const abiertasAlFinal = (await a.datos('turnos')).filter((t) => t.situacion === 'abierta');
      a.igual(abiertasAlFinal.map((t) => t.id), ['tur-otra'], 'Queda solo la que abrió la otra pestaña');
    },
  },
  {
    req: 'RF-CAJ-06', nombre: 'recién abierta, la cifra dice S/ 0.00 y explica cómo vender',
    async correr(a) {
      await a.abrir('#caja');
      await cerrarSiEstaAbierta(a);
      await a.tocar('Abrir la caja');
      await a.tocar('Abrir la caja', '.modal__pie');
      // La cifra grande, no otra parte de la pantalla: lo que debe haber dice S/ 100.00, el fondo
      a.igual(await a.texto('.cifra--grande .cifra__valor'), 'S/ 0.00', 'La cifra grande es lo cobrado en esta caja.');
      a.incluye(await a.texto('.cifra--grande'), 'Todavía no hay ventas');
    },
  },
  {
    /* Cambio del 11-dic-2026, a pedido de la persona («Sí, las dos»): la franja ya no lleva una tarjeta por medio, que
       crecía con los medios que prende el dueño (con seis, siete tarjetas). Lo de cada medio va debajo, en «Cómo le
       pagaron». Solo salen los medios con que se cobró en esta caja (EX-23): Plin, sin ventas, ya no sale con S/ 0.00,
       como pedía esta prueba antes.
       Otro cambio del mismo día, también a pedido de la persona («En caja no te parece mucha la información que muestra
       y totalmente necesaria?»; «Sí, simplifícala»): Cómo le pagaron empieza cerrado, como en el Historial, y si la
       persona lo abre, sigue abierto cuando la caja se vuelve a dibujar. Antes esta prueba lo pedía abierto de entrada.
       Lo que debe haber se lee al pie de La cuenta de la caja, no en su propia cifra. */
    req: 'RF-CAJ-06', nombre: 'la franja dice solo lo cobrado en esta caja y, debajo de «Vender», Cómo le pagaron, cerrado de entrada y abierto si la persona lo abre, dice por cada medio usado cuánto suma, en cuántas ventas y si entra a la caja, con su ícono',
    async correr(a) {
      const reverso = { id: 'rev-1', venta: 'ven-3', fecha: HOY - 3 * HORA, turno: 'tur-1', motivo: 'Cobró otro producto', total: 300, devoluciones: [{ medio: 'billetes', monto: 300 }], por: 'p1', estado: 'activo' };
      await a.abrir('#caja', {
        datos: caso({
          turnos: [turno('tur-1', HOY - 7 * HORA, null)],
          ventas: [
            venta('ven-1', 1, HOY - 6 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]),
            venta('ven-2', 2, HOY - 5 * HORA, 'tur-1', [{ medio: 'yape', monto: 250 }]),
            venta('ven-3', 3, HOY - 4 * HORA, 'tur-1', [{ medio: 'billetes', monto: 300 }]),
          ],
          reversos: [reverso],
        }),
      });
      // La anulada no cuenta: S/ 5.00 en efectivo y S/ 2.50 por Yape, en dos ventas (EX-23)
      a.igual(await a.texto('[data-caja-cobrado] .cifra__valor'), 'S/ 7.50', 'Lo cobrado en esta caja');
      a.incluye(await a.texto('[data-caja-cobrado]'), '2 ventas');
      a.igual(await a.evaluar(() => document.querySelectorAll('[data-caja-cifras] .cifra').length), 1, 'La franja tiene una sola cifra, ninguna por medio');
      a.igual(await a.evaluar(() => document.querySelectorAll('[data-caja-medio]').length), 0, 'Ya no hay una tarjeta por medio');
      // Cómo le pagaron, cerrado, después de «Vender» y «Registrar gasto», que siguen bajo la cifra (RF-CAJ-06)
      const cerrado = await a.evaluar(leerPorMedio, '[data-caja-medios]');
      a.afirmar(cerrado && cerrado.seVe, 'Debajo está «Cómo le pagaron».');
      a.igual([cerrado.titulo, cerrado.abierto], ['Cómo le pagaron', false], 'Cerrado de entrada, como en el Historial');
      // La persona lo abre con un toque en su título, y sigue abierto cuando la caja se vuelve a dibujar
      await a.tocar('[data-caja-medios] > summary');
      a.igual((await a.evaluar(leerPorMedio, '[data-caja-medios]')).abierto, true, 'Se abre con un toque en su título');
      await a.evaluar(() => {
        C.repintar();
        return true;
      });
      const m = await a.evaluar(leerPorMedio, '[data-caja-medios]');
      a.igual(m.abierto, true, 'Abierto por la persona, sigue abierto al volver a dibujarse la caja');
      a.afirmar(await a.evaluar(() => {
        const sigue = (x, y) => !!(document.querySelector(x).compareDocumentPosition(document.querySelector(y)) & Node.DOCUMENT_POSITION_FOLLOWING);
        return sigue('[data-caja-cifras]', '[data-caja] .acciones-par') && sigue('[data-caja] .acciones-par', '[data-caja-medios]');
      }), 'Va después de la cifra y de «Vender» y «Registrar gasto».');
      // «Medio de cobro» desde la revisión independiente del 11-dic-2026 (B4 de la base y el repaso en el visor, M8):
      // C.tablaPorMedio nombra lo que entra como medio de cobro (EX-23); antes se pedía «Medio de pago»
      a.igual(m.cabeza, ['Medio de cobro', 'Ventas', 'Cobrado'], 'Sus columnas');
      a.igual(m.filas.map((x) => [x.id, x.nombre, x.debajo.join(' '), x.ventas, x.cobrado]), [
        ['billetes', 'Efectivo', 'Entra a la caja', '1', 'S/ 5.00'],
        ['yape', 'Yape', 'No entra a la caja', '1', 'S/ 2.50'],
      ], 'Una fila por medio usado, con si entra a la caja: Plin, sin ventas, no sale');
      a.afirmar(m.filas.every((x) => x.derecha), 'Lo cobrado va a la derecha (EX-29).');
      const iconos = await a.evaluar(() => ['billetes', 'yape'].map((id) => {
        const x = document.createElement('div');
        x.innerHTML = C.icono(C.iconoDelMedio(id));
        return x.firstElementChild.innerHTML;
      }));
      a.igual(m.filas.map((x) => x.trazo), iconos, 'Cada medio lleva su ícono, el de C.iconoDelMedio');
      a.afirmar(m.filas.every((x) => x.enTinta), 'Cada ícono va en la tinta de su nombre, no en otro color.');
      a.igual(m.pie, ['Total', '2', 'S/ 7.50'], 'Al pie, las ventas y lo cobrado en esta caja: los medios suman la cifra de arriba');
      // Lo que debe haber, al pie de La cuenta de la caja: el fondo y lo cobrado en efectivo, menos lo devuelto al anular
      const cuenta = await a.evaluar(leerCuenta);
      a.igual(cuenta.pie[2], 'S/ 105.00', 'Debe haber en la caja');
      a.afirmar(cuenta.filas.some((f) => f[0].includes('Cobró otro producto')), 'La devolución al anular sale en La cuenta de la caja, con su motivo.');
      await a.capturar('abierta');
    },
  },
  {
    req: 'RF-CAJ-03', nombre: 'una salida sin motivo no se guarda; con motivo resta de lo esperado',
    async correr(a) {
      await a.abrir('#caja');
      const antes = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      await a.tocar('Anotar salida');
      await a.llenar('#monto', '15');
      await a.tocar('Guardar', '.modal__pie');
      a.incluye(await a.texto('.modal'), 'sin motivo no se guarda');
      await a.tocar('Movilidad', '.modal');
      await a.tocar('Guardar', '.modal__pie');
      const despues = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      a.afirmar(antes - despues === 1500, `Debía restar S/ 15.00 y restó ${antes - despues} céntimos.`);
      /* Sale en La cuenta de la caja con su ícono, su palabra y su signo, no solo con un color (EX-18). Cambio del
         11-dic-2026, a pedido de la persona («Sí, simplifícala»): la tabla va del fondo a lo último, como una cuenta
         que termina en lo que debe haber, y la salida nueva queda última, justo encima del pie y de «Anotar salida».
         Antes iba primera, en «Lo que entró y salió de la caja», del más nuevo al más viejo. */
      const fila = await a.evaluar(() => {
        const tr = document.querySelector('[data-caja-cuenta] tbody tr:last-child');
        return { texto: window.__pruebas.norma(tr.innerText), icono: !!tr.querySelector('.con-icono svg') };
      });
      a.incluye(fila.texto, 'Movilidad');
      a.incluye(fila.texto, 'Salida');
      a.incluye(fila.texto, '−S/ 15.00');
      a.afirmar(fila.icono, 'La salida lleva su ícono.');
      a.igual((await a.evaluar(leerCuenta)).pie[2], await a.evaluar((c) => C.soles(c), despues), 'El pie dice lo que debe haber, ya con la salida');
    },
  },
  {
    // Cambio del 11-dic-2026, a pedido de la persona: lo de Yape sale en su fila de Cómo le pagaron, no en una celda de la franja
    req: 'RF-CAJ-01', nombre: 'lo cobrado por Yape no suma a lo que debe haber en la caja y sale en su fila de Cómo le pagaron, que dice que no entra a la caja',
    async correr(a) {
      await a.abrir('#vender');
      const cuenta = () => a.evaluar(() => {
        const e = C.esperadoEnCaja(C.turnoAbierto().id);
        const yape = C.medios().find((m) => m.nombre === 'Yape').id;
        return { caja: e.efectivo, yape: e.cobrado[yape] || 0, id: yape };
      });
      const antes = await cuenta();
      const producto = await a.evaluar(() => C.lista('productos').find((p) => C.coincide(p.nombre, 'gaseosa 500')));
      // Se vende de verdad, con el Punto de venta (pdv.prueba.js)
      await a.llenar('#pdv-buscar', 'gaseosa 500');
      await a.tocar(`[data-producto="${producto.id}"]`);
      await a.tocar('#pdv-cobrar');
      await a.tocar('Yape', '.modal');
      await a.tocar('#pdv-confirmar');
      await a.esperar(() => document.querySelector('#pdv-hecho'));
      const despues = await cuenta();
      a.igual(despues.caja, antes.caja, 'Una venta por Yape cambió lo que debe haber en la caja.');
      a.igual(despues.yape - antes.yape, producto.precio, 'Lo cobrado por Yape debía subir lo que costó la gaseosa.');
      await a.ir('#caja');
      // Cómo le pagaron empieza cerrado desde el 11-dic-2026: se abre con un toque, como lo haría la persona
      await a.tocar('[data-caja-medios] > summary');
      const fila = (await a.evaluar(leerPorMedio, '[data-caja-medios]')).filas.find((x) => x.id === despues.id);
      a.afirmar(!!fila, 'Yape tiene su fila en Cómo le pagaron.');
      a.igual(fila.cobrado, await a.evaluar((c) => window.__pruebas.norma(C.soles(c)), despues.yape), 'La fila de Yape');
      a.igual(fila.debajo, ['No entra a la caja'], 'Y dice que no entra a la caja');
      // Al pie de La cuenta de la caja (cambio del 11-dic-2026: antes, en su propia cifra)
      const tabla = await a.evaluar(leerCuenta);
      a.igual(tabla.pie[2], await a.evaluar((c) => C.soles(c), despues.caja), 'Lo que debe haber en la caja');
      a.afirmar(!tabla.filas.some((f) => f.join(' ').includes('Yape')), 'Lo cobrado por Yape no sale en La cuenta de la caja.');
    },
  },
  {
    req: 'RF-CAJ-04', nombre: 'dentro de la tolerancia cierra sin pedir explicación y anota la diferencia',
    async correr(a) {
      await a.abrir('#caja');
      const esperado = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      const caja = await a.evaluar(() => C.medios().find((m) => m.caeEn === 'caja').id);
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', ((esperado - 30) / 100).toFixed(2));
      await a.tocar('Ver la cuenta');
      a.afirmar(!(await a.visible('#explicacion')), 'No debía pedir explicación por S/ 0.30.');
      a.incluye(await a.texto('.modal'), 'Faltan S/ 0.30');
      await a.tocar('Cerrar la caja', '.modal__pie');
      const t = (await a.datos('turnos')).sort((x, y) => y.cerrado - x.cerrado)[0];
      a.afirmar(t.situacion === 'cerrada' && t.contado[caja] === esperado - 30, 'Debía quedar cerrada con lo contado.');
      a.igual(t.cerrado, await a.evaluar(() => C.ahora()), 'Se cierra con la hora de C.ahora().');
      a.igual(t.cerradoPor, await a.evaluar(() => C.persona()), 'Queda dicho quién la cerró.');
      /* Cerrada, la pantalla vuelve a ofrecer abrirla, con el único botón ámbar, y la caja de hoy sale primera en la
         tabla de las cajas anteriores. Cambio del 11-dic-2026, a pedido de la persona («Sí, simplifícala»): esa tabla
         tiene su propia pantalla, a un toque de la caja, en «Ver cajas anteriores». */
      a.incluye(await a.texto('.contenido .btn-1'), 'Abrir la caja');
      a.afirmar(await a.p.locator('.contenido .btn-1').count() === 1, 'Debe haber un solo botón ámbar.');
      await a.tocar('Ver cajas anteriores', '[data-caja]');
      a.igual(await a.evaluar(() => location.hash), ANTERIORES, '«Ver cajas anteriores» lleva a su pantalla');
      a.incluye(await a.texto('[data-caja-anteriores] tbody tr'), 'Faltaron S/ 0.30');
    },
  },
  {
    req: 'RF-CAJ-04', nombre: 'fuera de la tolerancia pide qué pasó; cerrada no se vuelve a abrir',
    async correr(a) {
      await a.abrir('#caja');
      const id = await a.evaluar(() => C.turnoAbierto().id);
      const esperado = await a.evaluar((i) => C.esperadoEnCaja(i).efectivo, id);
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', ((esperado - 2000) / 100).toFixed(2));
      await a.tocar('Ver la cuenta');
      a.incluye(await a.texto('.modal'), 'Faltan S/ 20.00');
      await a.capturar('cerrar-fuera');
      await a.tocar('Cerrar la caja', '.modal__pie');
      a.afirmar(await a.evaluar(() => !!C.turnoAbierto()), 'Cerró sin explicación.');
      await a.llenar('#explicacion', 'Pagué al gasfitero y no lo anoté');
      await a.tocar('Cerrar la caja', '.modal__pie');
      const t = await a.evaluar((i) => C.buscar('turnos', i), id);
      a.afirmar(t.situacion === 'cerrada' && t.explicacion, 'Debía cerrar con su explicación.');
      // Su cierre se abre desde las cajas anteriores, que tienen su propia pantalla desde el 11-dic-2026
      await a.tocar('Ver cajas anteriores', '[data-caja]');
      await a.p.locator(`a[data-turno="${id}"]`).click();
      a.noIncluye(await a.texto('.modal'), 'Abrir');
      // Revisión del 11-dic-2026, parte 3, M5: sin «Abrir» pasaría también un «Volver a abrirla». El cierre no tiene
      // ningún botón fuera del que cierra la ventana.
      a.igual(await a.evaluar(() => [...document.querySelectorAll('.modal button:not([data-cerrar]), .modal [role="button"]')].map((b) => b.innerText)), [], 'Los botones del cierre, fuera de cerrar la ventana');
    },
  },
  {
    req: 'RF-CAJ-03', nombre: 'en el celular se anota una entrada y se ve en la lista',
    celular: true,
    async correr(a) {
      await a.abrir('#caja');
      await a.tocar('Anotar entrada');
      await a.llenar('#monto', '20');
      await a.tocar('Sencillo para el vuelto', '.modal');
      await a.tocar('Guardar', '.modal__pie');
      // La última fila de La cuenta de la caja (cambio del 11-dic-2026: antes, la primera de lo que entró y salió)
      const fila = await a.texto('[data-caja-cuenta] tbody tr:last-child');
      a.incluye(fila, 'Sencillo para el vuelto');
      a.incluye(fila, 'Entrada');
      a.incluye(fila, '+S/ 20.00');
    },
  },
  {
    req: 'RF-CAJ-06', nombre: 'en el celular, «Vender» y «Registrar gasto» van en una fila y ninguno se sale de la pantalla',
    celular: true,
    async correr(a) {
      await a.abrir('#caja');
      const r = await a.evaluar(() => {
        const ancho = document.querySelector('.contenido').getBoundingClientRect();
        return ['Vender', 'Registrar gasto'].map((t) => {
          const b = [...document.querySelectorAll('.contenido .btn')].find((x) => x.textContent.trim() === t);
          const c = b.getBoundingClientRect();
          return { t, dentro: c.left >= ancho.left && c.right <= ancho.right, entero: b.scrollWidth <= b.clientWidth, arriba: Math.round(c.top) };
        });
      });
      for (const b of r) a.afirmar(b.dentro && b.entero, `«${b.t}» se sale de la pantalla o no cabe su texto.`);
      a.igual(r[0].arriba, r[1].arriba, 'Los dos en una misma fila');
    },
  },
  {
    req: 'RF-CAJ-01', nombre: 'el medio que cae en la caja sale de sus datos: se cuenta y queda guardado con su id, que no es «efectivo»',
    async correr(a) {
      await a.abrir('#caja', {
        datos: caso({
          turnos: [turno('tur-1', HOY - 7 * HORA, null)],
          ventas: [venta('ven-1', 1, HOY - 6 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]), venta('ven-2', 2, HOY - 5 * HORA, 'tur-1', [{ medio: 'yape', monto: 250 }])],
        }),
      });
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', '105');
      await a.tocar('Ver la cuenta');
      a.incluye(await a.texto('.modal'), 'Cuadra');
      // Yape no está en la caja: se muestra aparte, para revisar que llegó a la cuenta
      a.incluye(await a.texto('.modal'), 'Yape');
      await a.tocar('Cerrar la caja', '.modal__pie');
      const t = await a.evaluar(() => C.buscar('turnos', 'tur-1'));
      a.igual(t.situacion, 'cerrada', 'Quedó cerrada');
      a.igual(t.contado, { billetes: 10500, yape: 250, plin: 0 }, 'Lo contado, por medio y con el id de cada uno');
    },
  },
  {
    req: 'RF-CAJ-01', nombre: 'con dos medios que caen en la caja, al cerrar se cuenta cada uno y lo que debe haber los suma',
    async correr(a) {
      const vales = { id: 'vales', nombre: 'Vales', caeEn: 'caja', seApaga: true, orden: 4, por: 'p1', estado: 'activo' };
      await a.abrir('#caja', {
        datos: caso({
          medios: [...mediosDelCaso(), vales],
          turnos: [turno('tur-1', HOY - 7 * HORA, null)],
          ventas: [venta('ven-1', 1, HOY - 6 * HORA, 'tur-1', [{ medio: 'vales', monto: 3000 }])],
        }),
      });
      // Al pie de La cuenta de la caja (cambio del 11-dic-2026: antes, en su propia cifra), con una nota que dice que suma los dos
      const cuenta = await a.evaluar(leerCuenta);
      a.igual(cuenta.pie[2], 'S/ 130.00', 'Debe haber en la caja: el fondo y lo cobrado con vales');
      a.incluye(await a.texto('[data-caja-cuenta] .seccion__nota'), 'Efectivo y Vales');
      // Su fila en Cómo le pagaron dice que entra a la caja (antes lo decía su tarjeta en la franja: cambio del 11-dic-2026)
      await a.tocar('[data-caja-medios] > summary');
      const filaVales = (await a.evaluar(leerPorMedio, '[data-caja-medios]')).filas.find((x) => x.id === 'vales');
      a.afirmar(!!filaVales, 'Vales tiene su fila en Cómo le pagaron.');
      a.igual([filaVales.debajo, filaVales.cobrado], [['Entra a la caja'], 'S/ 30.00'], 'Vales entra a la caja');
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('[data-contar="billetes"]', '100');
      await a.llenar('[data-contar="vales"]', '30');
      await a.tocar('Ver la cuenta');
      a.incluye(await a.texto('.modal'), 'Cuadra');
      await a.tocar('Cerrar la caja', '.modal__pie');
      const t = await a.evaluar(() => C.buscar('turnos', 'tur-1'));
      a.igual(t.contado, { billetes: 10000, vales: 3000, yape: 0, plin: 0 }, 'Cada medio de la caja con lo que se contó');
    },
  },
  {
    req: 'RF-CAJ-04', nombre: 'cada caja cerrada se juzga con la tolerancia de su día, no con la de hoy',
    async correr(a) {
      await a.abrir('#caja', { datos: dosCajasCerradas() });
      a.incluye(await a.texto(), 'La caja está cerrada');
      await a.capturar('cerrada');
      // En su propia pantalla desde el 11-dic-2026 (antes, debajo de la caja)
      await a.tocar('Ver cajas anteriores', '[data-caja]');
      // Las dos faltaron S/ 1.00: hace tres días pasaba de lo aceptado (S/ 0.50); ayer, no (S/ 2.00)
      const marca = (id) => a.evaluar((s) => {
        const i = document.querySelector(`${s} .insignia`);
        return { texto: window.__pruebas.norma(i.innerText), mal: i.classList.contains('insignia--mal'), icono: !!i.querySelector('svg') };
      }, filaDe(id));
      const viejo = await marca('tur-1');
      const ayer = await marca('tur-2');
      a.igual(viejo, { texto: 'Faltaron S/ 1.00', mal: true, icono: true }, 'Hace tres días pasó de lo aceptado');
      a.igual(ayer, { texto: 'Faltaron S/ 1.00', mal: false, icono: true }, 'Ayer quedó dentro de lo aceptado');
      await a.capturar('anteriores-tolerancia');
      // Ayer: S/ 5.00 en efectivo y S/ 2.50 por Yape; debía haber S/ 105.00 y contó S/ 104.00
      const ayerTexto = await a.texto(filaDe('tur-2'));
      for (const x of ['Ayer', 'S/ 7.50', 'S/ 105.00', 'S/ 104.00']) a.incluye(ayerTexto, x);
      // Su cierre dice lo mismo, con lo que se explicó al cerrar
      await a.tocar(`${filaDe('tur-1')} td:last-child`);
      const m = await a.texto('.modal');
      for (const x of ['Caja del 07/12/2026', 'Faltaron S/ 1.00', 'Qué pasó: No sé qué pasó']) a.incluye(m, x);
      await a.capturar('cierre-anterior');
    },
  },
  {
    /* Cambio del 11-dic-2026, a pedido de la persona («Sí, simplifícala»): las cajas anteriores tienen su propia
       pantalla, y al cerrar un cierre se vuelve a ella, no a la caja, como pedía esta prueba antes. */
    req: 'RF-CAJ-04', nombre: 'las cajas anteriores son una tabla: tocar cualquier parte de una fila abre su cierre, que no se vuelve a abrir, y al cerrarlo se vuelve a las cajas anteriores',
    async correr(a) {
      await a.abrir(ANTERIORES, { datos: dosCajasCerradas() });
      const encabezados = await a.evaluar(() => [...document.querySelectorAll('[data-caja-anteriores] thead th')].map((th) => th.textContent));
      /* Repaso en el visor del 11-dic-2026, M4: en el celular «Cómo cuadró», la última columna, quedaba fuera de la
         vista y sin fijar. Ahora va debajo de la fecha, en la columna fija, y lo pide la prueba «en el celular, cada
         caja anterior dice cómo cuadró sin deslizar». Antes esta prueba pedía su propia columna al final. */
      a.igual(encabezados, ['Fecha', 'Lo cobrado', 'Debía haber', 'Contó'], 'Las columnas de las cajas anteriores');
      a.igual(await a.evaluar((s) => window.__pruebas.norma(document.querySelector(`${s} td:first-child .insignia`)?.innerText), filaDe('tur-2')), 'Faltaron S/ 1.00', 'Cómo cuadró, debajo de la fecha');
      await a.tocar(`${filaDe('tur-2')} td:nth-child(3)`);
      const m = await a.texto('.modal');
      a.incluye(m, 'Caja de ayer');
      a.incluye(m, 'Contó');
      a.incluye(m, 'Yape');
      a.noIncluye(m, 'Abrir');
      await a.tecla('Escape');
      a.igual(await a.evaluar(() => location.hash), ANTERIORES, 'Al cerrar el detalle vuelve a las cajas anteriores');
      a.afirmar(await a.visible(filaDe('tur-2')), 'Y la tabla sigue a la vista.');
    },
  },
  {
    req: 'Propuesta', nombre: 'el fondo que se sugiere es el de la última caja; sin cajas anteriores, el campo empieza vacío y pide el monto',
    async correr(a) {
      const anterior = turno('tur-1', HOY - 2 * DIA, HOY - 2 * DIA + 12 * HORA, { fondo: 15000, contado: { billetes: 15000, yape: 0, plin: 0 } });
      await a.abrir('#caja', { datos: caso({ turnos: [anterior] }) });
      await a.tocar('Abrir la caja');
      a.igual(await a.evaluar(() => document.querySelector('#fondo').value), '150.00', 'Sugiere el fondo de la última caja');
      await a.abrir('#caja', { datos: caso() });
      await a.tocar('Abrir la caja');
      a.igual(await a.evaluar(() => document.querySelector('#fondo').value), '', 'Sin cajas anteriores no sugiere un monto');
      await a.tocar('Abrir la caja', '.modal__pie');
      a.incluye(await a.texto('.modal'), 'Escriba con cuánto empieza');
      a.afirmar(!(await a.evaluar(() => C.turnoAbierto())), 'Sin monto no se abre.');
    },
  },
  {
    /* Cambio del 11-dic-2026, a pedido de la persona: los medios ya no van en tarjetas con su mosaico de color, sino en
       Cómo le pagaron, con su ícono en la tinta de su nombre (design-taste, «Íconos»: el ícono toma el color del texto
       que acompaña). Antes pedía un mosaico verde o celeste por medio, según dónde cae.
       Otro cambio del mismo día, también a pedido de la persona («Y si son necesarios los iconos en los kpis?»; «Sí,
       quítalos»): la cifra de lo cobrado ya no lleva su mosaico verde, que pedía esta prueba antes. Su etiqueta ya dice
       qué es y el ícono ocupaba alto en el celular. Se quedan las flechas de La cuenta de la caja y los íconos de los
       medios, que dicen algo de cada fila. */
    req: 'RF-CAJ-06', nombre: 'el ámbar es solo de la acción principal; la cifra de lo cobrado no lleva ícono, cada fila de La cuenta de la caja lleva su flecha, cada medio de Cómo le pagaron su ícono en la tinta de su nombre, y la caja cerrada su mosaico azul (EX-10)',
    async correr(a) {
      await a.abrir('#caja', {
        datos: caso({
          turnos: [turno('tur-1', HOY - 7 * HORA, null)],
          ventas: [venta('ven-1', 1, HOY - 6 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]), venta('ven-2', 2, HOY - 5 * HORA, 'tur-1', [{ medio: 'yape', monto: 250 }])],
        }),
      });
      const ids = (await a.evaluar(leerPorMedio, '[data-caja-medios]')).filas.map((x) => x.id);
      a.afirmar(ids.some((id) => id !== 'billetes'), `El caso trae algún medio que cae en una cuenta: si no, no hay nada que medir. Hay ${ids.join(', ')}.`);
      for (const tema of ['claro', 'oscuro']) {
        await a.tema(tema);
        const tonos = await tonosDeMosaicos(a);
        a.igual(tonos.map((t) => t.tono), [], `Con la caja abierta, en ${tema}, ningún mosaico: hay ${tonos.map((t) => t.texto).join(' | ')}`);
        a.igual(await a.evaluar(() => document.querySelectorAll('[data-caja-cobrado] svg').length), 0, `En ${tema}, la cifra de lo cobrado va sin ícono`);
        const flechas = await flechasDeLaCaja(a);
        a.afirmar(flechas.length > 0 && flechas.every((f) => f.tono !== 'otro'), `En ${tema}, cada fila de La cuenta de la caja lleva su flecha en el tono de lo que entra o lo que sale.`);
        const m = await a.evaluar(leerPorMedio, '[data-caja-medios]');
        a.igual(m.filas.map((x) => [x.id, x.enTinta]), ids.map((id) => [id, true]), `Con la caja abierta, en ${tema}, cada medio con su ícono en la tinta de su nombre`);
      }
      await a.tema('claro');
      await a.abrir('#caja', { datos: dosCajasCerradas() });
      a.incluye(await a.texto(), 'La caja está cerrada');
      for (const tema of ['claro', 'oscuro']) {
        await a.tema(tema);
        a.igual((await tonosDeMosaicos(a)).map((t) => t.tono), ['azul'], `Con la caja cerrada, en ${tema}, el tono del mosaico`);
      }
    },
  },
  {
    req: 'RF-CAJ-06', nombre: 'en el celular, la hora de apertura no se separa de «las»: «Abierta hoy a las 6:56 a. m.» se lee seguida',
    celular: true,
    async correr(a) {
      // Abierta hoy a las 6:56 a. m., como en la revisión del 10-dic-2026
      const abierto = HOY - 8 * HORA - 4 * 60 * 1000;
      await a.abrir('#caja', { datos: caso({ turnos: [turno('tur-1', abierto, null)] }) });
      a.igual(await a.texto('[data-caja] .cabeza__sub'), await a.evaluar((ms) => window.__pruebas.norma(`Abierta hoy ${C.horaFrase(ms)}`), abierto), 'La frase sale de C.horaFrase');
      const r = await renglonesDeLaHora(a, '[data-caja] .cabeza__sub', abierto);
      a.afirmar(r.encontrada, `No se encontró «${r.pedazo}» en la pantalla, o la frase de C.horaFrase no trae la hora de C.hora: no hay nada que medir.`);
      a.igual(r.renglones, 1, `Los renglones que ocupa «${r.pedazo}»`);
    },
  },
  {
    req: 'RF-CAJ-04', nombre: 'en el celular, cada celda de las cajas anteriores se lee entera al correr la tabla: las columnas fijas no tapan los montos',
    celular: true,
    async correr(a) {
      await a.abrir(ANTERIORES, { datos: dosCajasCerradas() });
      a.igual(await celdasTapadas(a, '[data-caja-anteriores]'), [], 'Las celdas que no se leen enteras en ninguna parada');
      await a.capturar('anteriores');
    },
  },
  {
    /* Cambio del 11-dic-2026, a pedido de la persona («Sí, simplifícala»): la flecha va junto al monto de La cuenta de
       la caja, con el signo que dice si entra o sale, y la tabla va del fondo a lo último. Antes iba en la columna
       «Tipo» de «Lo que entró y salió», con la palabra, del más nuevo al más viejo. Lo que se pide no baja: el tono de
       cada flecha, su texto al lado y su contraste. */
    req: 'Propuesta', nombre: 'en La cuenta de la caja, la flecha de lo que entra va en verde y la de lo que sale en amarillo, como en toda la maqueta, con su signo al lado y a 3 a 1 o más de su fondo (EX-18)',
    async correr(a) {
      const mov = (id, fecha, tipo, monto, motivo) => ({ id, turno: 'tur-1', fecha, tipo, monto, motivo, por: 'p1', estado: 'activo' });
      await a.abrir('#caja', {
        datos: caso({
          turnos: [turno('tur-1', HOY - 7 * HORA, null)],
          movimientos: [mov('mov-1', HOY - 2 * HORA, 'salida', 1500, 'Movilidad'), mov('mov-2', HOY - HORA, 'entrada', 2000, 'Sencillo para el vuelto')],
        }),
      });
      // Del fondo con el que abrió, que entró, a lo último: la salida y la entrada
      for (const tema of ['claro', 'oscuro']) {
        await a.tema(tema);
        const flechas = await flechasDeLaCaja(a);
        a.igual(flechas.map((f) => `${f.signo}: ${f.tono}`), ['+: entra', '−: sale', '+: entra'], `En ${tema}, el signo y el tono de la flecha de cada fila`);
        for (const f of flechas) a.afirmar(f.contraste >= 3, `En ${tema}, la flecha de «${f.signo}» contrasta ${f.contraste} a 1 con su fondo: pide 3 a 1 o más (EX-18).`);
      }
    },
  },
  {
    /* Cambio del 11-dic-2026, a pedido de la persona: con seis medios prendidos la franja llevaba siete tarjetas, en
       dos filas en la computadora y en cuatro en el celular, y lo importante quedaba abajo. Ahora mide lo mismo con
       tres medios que con seis, y lo de cada medio va en Cómo le pagaron, solo con los que se usaron (EX-23). */
    req: 'RF-CAJ-06', nombre: 'con seis medios prendidos la franja no crece: una sola cifra en una fila, que mide lo mismo que con tres medios; Cómo le pagaron tiene una fila por medio usado, y en el celular «Vender» se ve sin bajar',
    async correr(a) {
      const seis = [
        ...mediosDelCaso(),
        { id: 'transferencia', nombre: 'Transferencia', caeEn: 'cuenta', seApaga: true, orden: 4, por: 'p1', estado: 'activo' },
        { id: 'tarjeta', nombre: 'Tarjeta', caeEn: 'cuenta', seApaga: true, orden: 5, por: 'p1', estado: 'activo' },
        { id: 'vales', nombre: 'Vales', caeEn: 'caja', seApaga: true, orden: 6, por: 'p1', estado: 'activo' },
      ];
      const ventas = [
        venta('ven-1', 1, HOY - 6 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]),
        venta('ven-2', 2, HOY - 5 * HORA, 'tur-1', [{ medio: 'tarjeta', monto: 1200 }]),
        venta('ven-3', 3, HOY - 4 * HORA, 'tur-1', [{ medio: 'billetes', monto: 300 }, { medio: 'yape', monto: 200 }]),
      ];
      const medir = () => a.evaluar(() => {
        const franja = document.querySelector('[data-caja-cifras]');
        const vender = [...document.querySelectorAll('.contenido .btn')].find((b) => b.textContent.trim() === 'Vender').getBoundingClientRect();
        const barra = document.querySelector('nav.barra');
        const fondo = barra && barra.getClientRects().length ? barra.getBoundingClientRect().top : innerHeight;
        return {
          medios: C.medios().length,
          cifras: franja.querySelectorAll('.cifra').length,
          filas: new Set([...franja.children].map((c) => Math.round(c.getBoundingClientRect().top))).size,
          alto: Math.round(franja.getBoundingClientRect().height),
          vender: Math.round(vender.bottom),
          fondo: Math.round(fondo),
        };
      });
      const altos = {};
      for (const [nombre, medios] of [['tres', mediosDelCaso()], ['seis', seis]]) {
        const suyas = ventas.filter((v) => v.cobros.every((c) => medios.some((m) => m.id === c.medio)));
        await a.abrir('#caja', { datos: caso({ medios, turnos: [turno('tur-1', HOY - 7 * HORA, null)], ventas: suyas }) });
        for (const ancho of [1280, 375]) {
          await a.ancho(ancho);
          const r = await medir();
          a.igual([r.cifras, r.filas], [1, 1], `Con ${nombre} medios (${r.medios} prendidos), a ${ancho} px, la franja tiene una sola cifra, en una fila`);
          if (ancho === 375) a.afirmar(r.vender <= r.fondo, `En el celular, con ${nombre} medios, «Vender» se ve sin bajar: termina en ${r.vender}, la barra empieza en ${r.fondo}.`);
          altos[nombre + ancho] = r.alto;
        }
        await a.ancho(1280);
      }
      a.igual(altos.seis1280, altos.tres1280, 'En la computadora, la franja mide lo mismo con seis medios que con tres');
      a.igual(altos.seis375, altos.tres375, 'En el celular, también');
      // Con los seis: una fila por medio usado, en su orden; ni Plin, ni Transferencia, ni Vales, que no se usaron.
      // Cómo le pagaron empieza cerrado desde el 11-dic-2026: se abre con un toque, como lo haría la persona
      await a.tocar('[data-caja-medios] > summary');
      const m = await a.evaluar(leerPorMedio, '[data-caja-medios]');
      a.igual(m.filas.map((x) => [x.id, x.ventas, x.cobrado, x.debajo.join(' ')]), [
        ['billetes', '2', 'S/ 8.00', 'Entra a la caja'],
        ['yape', '1', 'S/ 2.00', 'No entra a la caja'],
        ['tarjeta', '1', 'S/ 12.00', 'No entra a la caja'],
      ], 'Una fila por medio usado, en su orden');
      a.igual(m.pie, ['Total', '3', 'S/ 22.00'], 'Al pie, las tres ventas y lo cobrado');
      a.igual(await a.texto('[data-caja-cobrado] .cifra__valor'), 'S/ 22.00', 'Los medios suman lo cobrado en esta caja');
      a.igual(m.nota, 'Una venta pagada con dos medios cuenta en los dos.', 'La venta 3, con efectivo y Yape, cuenta en los dos: la nota lo dice');
      await a.capturar('seis-medios');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026: «En caja no te parece mucha la información que muestra y totalmente
       necesaria?», y aprobó la propuesta con «Sí, simplifícala». La caja decía lo mismo en dos bloques: «La cuenta de
       la caja», un resumen por tipo con seis líneas, aunque estuvieran en cero, y «Lo que entró y salió de la caja», que
       repetía el fondo, las entradas y las salidas. Ahora es una sola tabla, con una fila por lo que movió el dinero de
       la caja, ninguna en cero, y al pie lo que debe haber: lo mismo que el cierre compara con lo contado (RF-CAJ-04).
       Es corta y completa, sin páginas: por eso lleva su total al pie (EX-29). */
    req: 'RF-CAJ-04', nombre: 'La cuenta de la caja es una sola tabla: el fondo, las ventas en efectivo en una fila con cuántas son, cada devolución, entrada, salida y gasto con su motivo, ninguna fila en cero, y al pie lo que debe haber, que suma las filas y es lo que el cierre compara con lo contado',
    async correr(a) {
      await a.abrir('#caja', { datos: cajaConDeTodo() });
      const c = await a.evaluar(leerCuenta);
      a.afirmar(c, 'La caja abierta tiene La cuenta de la caja, con su tabla.');
      a.igual(c.titulo, 'La cuenta de la caja', 'Su título');
      a.igual(c.cabeza, ['Qué pasó', 'Hora', 'Monto'], 'Sus columnas');
      const horas = await a.evaluar((xs) => xs.map((ms) => C.hora(ms)), [HOY - 7 * HORA, HOY - 6.5 * HORA, HOY - 4 * HORA, HOY - 3 * HORA, HOY - 2 * HORA, HOY - HORA]);
      /* Revisión independiente del 11-dic-2026, parte 3, M2 (decisión b): la fila de las ventas decía «Ventas en la
         caja, 2 ventas», junto a «Cobrado en esta caja: S/ 7.50. En 2 ventas», y eran otras dos ventas. Ahora dice en
         qué medio cayeron, desde los datos, y cuántas se anularon después: por eso suma más que la cifra de arriba. */
      a.igual(c.filas, [
        ['Fondo con el que abrió', horas[0], '+S/ 100.00'],
        ['Sencillo para el vuelto Entrada', horas[1], '+S/ 20.00'],
        ['Ventas en Efectivo 2 ventas, 1 anulada', `${horas[2]} Última venta`, '+S/ 8.00'],
        ['Cobró otro producto Anuló la venta N.º 3', horas[3], '−S/ 3.00'],
        ['Movilidad Salida', horas[4], '−S/ 15.00'],
        ['Recibo de luz Gasto', horas[5], '−S/ 12.00'],
      ], 'Una fila por lo que movió el dinero de la caja, de lo más viejo a lo último: la hora siempre avanza y las ventas en efectivo van a la hora de la última; Yape no entra');
      a.afirmar(c.filas.every((f) => centimos(f[2]) !== 0), 'Ninguna fila en cero.');
      a.igual(c.pie, ['Debe haber en la caja', '', 'S/ 98.00'], 'Al pie, lo que debe haber');
      const esperado = await a.evaluar(() => C.esperadoEnCaja('tur-1').efectivo);
      a.igual(c.filas.reduce((s, f) => s + centimos(f[2]), 0), esperado, 'Las filas, con su signo, suman lo que debe haber');
      a.igual(centimos(c.pie[2]), esperado, 'El pie es lo que debe haber en la caja (C.esperadoEnCaja)');
      a.afirmar(c.anotar, '«Anotar entrada» y «Anotar salida» van con la tabla.');
      await a.capturar('cuenta');
      // Tocar la devolución abre su venta y tocar el gasto, su registro (EX-29)
      a.igual(await a.evaluar(() => [...document.querySelectorAll('[data-caja-cuenta] tbody tr')].map((tr) => tr.dataset.ruta || '')), ['', '', '', '#ventas/ven-3', '', '#gastos/gas-1'], 'Lo que tiene registro se abre con un toque');
      // Al cerrar, lo que debía haber es el pie de la tabla (RF-CAJ-04)
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', '98');
      await a.tocar('Ver la cuenta');
      const debia = await a.evaluar(() => {
        const f = [...document.querySelectorAll('.modal .desglose__fila')].find((x) => x.innerText.includes('Debía haber en la caja'));
        return f ? window.__pruebas.norma(f.querySelector('.monto').innerText) : null;
      });
      a.igual(debia, c.pie[2], 'Lo que debía haber al cerrar');
      a.incluye(await a.texto('.modal'), 'Cuadra');
    },
  },
  {
    // Pedido de la persona del 11-dic-2026 («Sí, simplifícala»): nada se dice dos veces en la caja abierta
    req: 'RF-CAJ-06', nombre: 'la caja abierta no dice nada dos veces: debajo de «Vender» van solo Cómo le pagaron, cerrado, y La cuenta de la caja; el fondo, cada motivo, lo cobrado y lo que debe haber se ven una sola vez',
    async correr(a) {
      await a.abrir('#caja', { datos: cajaConDeTodo() });
      const r = await a.evaluar(() => {
        const texto = window.__pruebas.textoVisible();
        const veces = (x) => texto.split(x).length - 1;
        const pagina = document.querySelector('[data-caja]');
        return {
          bloques: [...pagina.querySelectorAll(':scope > section, :scope > details')].map((x) => [...x.attributes].map((at) => at.name).find((n) => n.startsWith('data-caja-')) || x.className),
          viejos: pagina.querySelectorAll('[data-caja-movimientos], [data-caja-anteriores], .desglose').length,
          cifras: pagina.querySelectorAll('.cifra').length,
          veces: ['Fondo con el que abrió', 'Debe haber en la caja', 'S/ 98.00', 'S/ 7.50', 'Cobró otro producto', 'Sencillo para el vuelto', 'Movilidad', 'Recibo de luz'].map((x) => [x, veces(x)]),
        };
      });
      a.igual(r.bloques, ['data-caja-medios', 'data-caja-cuenta'], 'Debajo de la cifra y de «Vender», dos bloques: Cómo le pagaron y La cuenta de la caja');
      a.igual(r.viejos, 0, 'Ni el resumen por tipo, ni lo que entró y salió aparte, ni las cajas anteriores en la caja');
      a.igual(r.cifras, 1, 'Una sola cifra: lo cobrado en esta caja. Lo que debe haber va al pie de la tabla');
      a.igual(r.veces, r.veces.map(([x]) => [x, 1]), 'Cada cosa se ve una sola vez');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026 («Sí, simplifícala»): las cajas anteriores salen de la caja a su propia
       pantalla, con la barra de páginas de la base (C.paginas), como el Historial. Antes iban debajo de la caja, con
       las últimas treinta y «Se ven las últimas 30 de 45». */
    req: 'RF-CAJ-04', nombre: 'las cajas anteriores tienen su pantalla: se llega con «Ver cajas anteriores» desde la caja abierta o cerrada, lleva su título y «volver» a la caja, y pasa las cajas de a páginas con la barra de la base, sin fila de total',
    async correr(a) {
      await a.abrir('#caja', { datos: caso() });
      const porPagina = await a.evaluar(() => D.filasPorPagina);
      a.afirmar(porPagina >= 1, 'D.filasPorPagina dice cuántas filas lleva una página.');
      const n = porPagina + 3;
      const cerradas = Array.from({ length: n }, (_, i) => {
        const abre = HOY - (n - i + 1) * DIA;
        return turno(`tur-${i + 1}`, abre, abre + 10 * HORA, { contado: { billetes: 10000, yape: 0, plin: 0 } });
      });
      await a.abrir('#caja', { datos: caso({ turnos: [...cerradas, turno('tur-hoy', HOY - 7 * HORA, null)] }) });
      a.afirmar(await a.visible('[data-caja-cuenta]'), 'La caja está abierta.');
      await a.tocar('Ver cajas anteriores', '[data-caja]');
      a.igual(await a.evaluar(() => location.hash), ANTERIORES, 'Desde la caja abierta, «Ver cajas anteriores» lleva a su pantalla');
      const leer = () => a.evaluar(() => {
        const t = (x) => (x ? window.__pruebas.norma(x.innerText) : '');
        const v = document.querySelector('.contenido .volver');
        const lugar = document.querySelector('[data-caja-anteriores]');
        return {
          titulo: t(document.querySelector('.contenido h1')),
          volver: v ? [t(v), v.getAttribute('href')] : null,
          filas: lugar.querySelectorAll('tbody tr').length,
          primera: lugar.querySelector('tbody a[data-turno]').dataset.turno,
          barra: t(lugar.querySelector('.paginas__cuantas')),
          pie: lugar.querySelectorAll('tfoot').length,
        };
      });
      let r = await leer();
      a.igual([r.titulo, r.volver], ['Cajas anteriores', ['Caja', '#caja']], 'Su título y «volver» a la caja');
      a.igual([r.filas, r.primera, r.barra, r.pie], [porPagina, `tur-${n}`, `1 a ${porPagina} de ${n} cajas`, 0], 'La primera página, de la más nueva a la más vieja, con la barra de la base y sin total');
      await a.tocar('Siguiente', '[data-caja-anteriores]');
      r = await leer();
      a.igual([r.filas, r.primera, r.barra], [3, 'tur-3', `${porPagina + 1} a ${n} de ${n} cajas`], 'La segunda página, con las tres más viejas');
      // Una fila de la segunda página abre su cierre; al cerrarlo, sigue en la segunda página
      await a.tocar(`${filaDe('tur-2')} td:nth-child(2)`);
      a.afirmar(await a.visible('.modal'), 'Tocar una fila abre su cierre.');
      await a.tecla('Escape');
      r = await leer();
      a.igual([await a.evaluar(() => location.hash), r.filas, r.primera], [ANTERIORES, 3, 'tur-3'], 'Al cerrarlo, vuelve a la misma página');
      await a.tocar('.contenido .volver');
      a.igual(await a.evaluar(() => location.hash), '#caja', '«Volver» lleva a la caja');
      // Desde la caja cerrada, también; la que se acaba de cerrar sale primera
      await cerrarSiEstaAbierta(a);
      a.incluye(await a.texto(), 'La caja está cerrada');
      await a.tocar('Ver cajas anteriores', '[data-caja]');
      a.igual(await a.evaluar(() => location.hash), ANTERIORES, 'Desde la caja cerrada, también');
      r = await leer();
      a.igual([r.primera, r.barra], ['tur-hoy', `1 a ${porPagina} de ${n + 1} cajas`], 'La caja de hoy, primera');
      await a.capturar('anteriores-paginas');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026 («Sí, simplifícala»): en el celular, lo que se usa a cada rato se ve sin
       bajar. Antes, siete bloques; ahora, la cifra, las dos acciones, el título de Cómo le pagaron (cerrado) y el
       comienzo de La cuenta de la caja: su título y su primera fila. */
    req: 'RF-CAJ-06', nombre: 'en el celular, sin bajar, se ven la cifra, «Vender» y «Registrar gasto», el título de Cómo le pagaron y el comienzo de La cuenta de la caja',
    celular: true,
    async correr(a) {
      await a.abrir('#caja', { datos: cajaConDeTodo() });
      for (const tema of ['claro', 'oscuro']) {
        await a.tema(tema);
        const r = await a.evaluar(() => {
          const barra = document.querySelector('nav.barra');
          const fondo = barra && barra.getClientRects().length ? barra.getBoundingClientRect().top : innerHeight;
          const abajo = (el) => (el ? Math.round(el.getBoundingClientRect().bottom) : null);
          const boton = (t) => [...document.querySelectorAll('.contenido .btn')].find((b) => b.textContent.trim() === t);
          return {
            fondo: Math.round(fondo),
            ancho: innerWidth,
            alto: innerHeight,
            partes: [
              ['la cifra', abajo(document.querySelector('[data-caja-cobrado] .cifra__valor'))],
              ['«Vender»', abajo(boton('Vender'))],
              ['«Registrar gasto»', abajo(boton('Registrar gasto'))],
              ['el título de Cómo le pagaron', abajo(document.querySelector('[data-caja-medios] > summary'))],
              ['el título de La cuenta de la caja', abajo(document.querySelector('[data-caja-cuenta] h2'))],
              ['la primera fila de La cuenta de la caja', abajo(document.querySelector('[data-caja-cuenta] tbody tr'))],
            ],
          };
        });
        a.igual([r.ancho, r.alto], [375, 812], 'Un celular de 375 por 812');
        for (const [que, y] of r.partes) a.afirmar(y !== null && y <= r.fondo, `En ${tema}, ${que} se ve sin bajar: termina en ${y}, lo que se ve llega a ${r.fondo}.`);
      }
      await a.tema('claro');
    },
  },
  {
    /* Pedido de la persona del 11-dic-2026 («Sí, simplifícala»): ni la caja recién abierta ni la cerrada muestran un
       bloque vacío o repetido (EX-14). */
    req: 'RF-CAJ-06', nombre: 'recién abierta y cerrada, la caja no muestra bloques vacíos ni repetidos: sin ventas no sale Cómo le pagaron y la cuenta lleva solo el fondo; cerrada, la tarjeta para abrirla y, si hay alguna, «Ver cajas anteriores» (EX-14)',
    async correr(a) {
      const bloques = () => a.evaluar(() => [...document.querySelectorAll('[data-caja] > *')].map((x) => {
        if (x.matches('.cabeza')) return 'cabeza';
        if (x.matches('.caja__cerrada')) return 'abrir';
        if (x.matches('a[href="#caja/anteriores"]')) return window.__pruebas.norma(x.innerText);
        return [...x.attributes].map((at) => at.name).find((n) => n.startsWith('data-caja-')) || x.className;
      }));
      // Recién abierta con S/ 100.00, sin ventas ni cajas anteriores
      await a.abrir('#caja', { datos: caso({ turnos: [turno('tur-1', HOY - HORA, null)] }) });
      a.igual(await bloques(), ['cabeza', 'data-caja-cifras', 'acciones-par', 'data-caja-cuenta'], 'Recién abierta: sin Cómo le pagaron, que no tendría nada, ni «Ver cajas anteriores», que no tendría a dónde ir');
      a.incluye(await a.texto('.cifra--grande'), 'Todavía no hay ventas');
      const c = await a.evaluar(leerCuenta);
      a.igual(c.filas.map((f) => [f[0], f[2]]), [['Fondo con el que abrió', '+S/ 100.00']], 'La cuenta, solo con el fondo: ninguna fila en cero');
      a.igual(c.pie[2], 'S/ 100.00', 'Debe haber el fondo');
      // Cerrada, sin ninguna caja anterior: la tarjeta para abrirla, nada más
      await a.abrir('#caja', { datos: caso() });
      a.igual(await bloques(), ['cabeza', 'abrir'], 'Cerrada y sin cajas anteriores');
      // Cerrada, con cajas anteriores: también «Ver cajas anteriores», una vez, y ninguna tabla en la caja
      await a.abrir('#caja', { datos: dosCajasCerradas() });
      a.igual(await bloques(), ['cabeza', 'abrir', 'Ver cajas anteriores'], 'Cerrada, con cajas anteriores');
      a.igual(await a.evaluar(() => document.querySelectorAll('[data-caja] table').length), 0, 'La caja cerrada no lleva tablas: las cajas anteriores están en su pantalla');
    },
  },

  // ---------- Revisión independiente del 11-dic-2026, parte 3 (la Caja), y repaso en el visor del mismo día ----------

  {
    /* A1: lo devuelto al anular una venta de otra caja restaba de lo cobrado en esta. Con una venta de ayer anulada
       hoy y ninguna venta hoy, la cifra decía −S/ 5.00 junto a «Todavía no hay ventas». */
    req: 'RF-CAJ-06', nombre: 'una venta de una caja anterior que se anula hoy no resta de lo cobrado en esta caja: la cifra dice S/ 0.00 y «Todavía no hay ventas», no sale en Cómo le pagaron ni al cerrar, su devolución resta de lo que debe haber en su propia fila y la caja anterior no cambia',
    async correr(a) {
      const ayer = turno('tur-1', HOY - DIA - 7 * HORA, HOY - DIA + 6 * HORA, { contado: { billetes: 10500, yape: 250, plin: 0 } });
      await a.abrir('#caja', {
        datos: caso({
          turnos: [ayer, turno('tur-2', HOY - 7 * HORA, null)],
          ventas: [venta('ven-1', 1, HOY - DIA - 5 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]), venta('ven-2', 2, HOY - DIA - 4 * HORA, 'tur-1', [{ medio: 'yape', monto: 250 }])],
          reversos: [
            reverso('rev-1', 'ven-1', HOY - 6 * HORA, 'tur-2', [{ medio: 'billetes', monto: 500 }], 'Se equivocó de producto'),
            reverso('rev-2', 'ven-2', HOY - 5 * HORA, 'tur-2', [{ medio: 'yape', monto: 250 }]),
          ],
        }),
      });
      a.igual(await a.texto('[data-caja-cobrado] .cifra__valor'), 'S/ 0.00', 'Lo cobrado en esta caja');
      a.incluye(await a.texto('[data-caja-cobrado]'), 'Todavía no hay ventas');
      a.afirmar(!(await a.visible('[data-caja-medios]')), 'Sin ventas hoy, no sale Cómo le pagaron.');
      const horas = await a.evaluar((xs) => xs.map((ms) => C.hora(ms)), [HOY - 7 * HORA, HOY - 6 * HORA]);
      const cuenta = await a.evaluar(leerCuenta);
      a.igual(cuenta.filas, [
        ['Fondo con el que abrió', horas[0], '+S/ 100.00'],
        ['Se equivocó de producto Anuló la venta N.º 1', horas[1], '−S/ 5.00'],
      ], 'La devolución en efectivo, en su fila; la de Yape no pasa por la caja');
      a.igual(cuenta.pie[2], 'S/ 95.00', 'Debe haber: el fondo menos lo devuelto');
      // Al cerrar, lo devuelto por Yape de una venta de ayer no es algo que se cobró hoy: no se pide revisarlo
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', '95');
      await a.tocar('Ver la cuenta');
      const m = await a.texto('.modal');
      a.incluye(m, 'Cuadra');
      a.noIncluye(m, 'Cobrado por otros medios');
      a.noIncluye(m, '−');
      await a.tocar('Cerrar la caja', '.modal__pie');
      a.igual((await a.evaluar(() => C.buscar('turnos', 'tur-2'))).contado, { billetes: 9500, yape: 0, plin: 0 }, 'Lo guardado por medio: ninguno en negativo');
      // La caja de ayer no cambia: lo cobrado en ella sigue en S/ 7.50
      await a.tocar('Ver cajas anteriores', '[data-caja]');
      a.incluye(await a.texto(filaDe('tur-1')), 'S/ 7.50');
    },
  },
  {
    // A1: al cerrar se pedía revisar que llegó «Yape −S/ 70.00», y ese −7000 quedaba en turno.contado.yape
    req: 'RF-CAJ-04', nombre: 'al cerrar nunca se pide revisar un medio en negativo: anular hoy una venta de ayer por Yape no deja «Yape −S/ 70.00»; se revisa lo cobrado hoy por Yape y eso queda guardado',
    async correr(a) {
      const ayer = turno('tur-1', HOY - DIA - 7 * HORA, HOY - DIA + 6 * HORA, { contado: { billetes: 10000, yape: 7000, plin: 0 } });
      await a.abrir('#caja', {
        datos: caso({
          turnos: [ayer, turno('tur-2', HOY - 7 * HORA, null)],
          ventas: [
            venta('ven-1', 1, HOY - DIA - 5 * HORA, 'tur-1', [{ medio: 'yape', monto: 7000 }]),
            venta('ven-2', 2, HOY - 6 * HORA, 'tur-2', [{ medio: 'billetes', monto: 1000 }]),
            venta('ven-3', 3, HOY - 5 * HORA, 'tur-2', [{ medio: 'yape', monto: 3000 }]),
          ],
          reversos: [reverso('rev-1', 'ven-1', HOY - 4 * HORA, 'tur-2', [{ medio: 'yape', monto: 7000 }])],
        }),
      });
      a.igual(await a.texto('[data-caja-cobrado] .cifra__valor'), 'S/ 40.00', 'Lo cobrado hoy: S/ 10.00 en efectivo y S/ 30.00 por Yape');
      await a.tocar('[data-caja-medios] > summary');
      const m = await a.evaluar(leerPorMedio, '[data-caja-medios]');
      a.igual(m.filas.map((x) => [x.id, x.ventas, x.cobrado]), [['billetes', '1', 'S/ 10.00'], ['yape', '1', 'S/ 30.00']], 'Cómo le pagaron, solo con lo cobrado hoy');
      a.igual(m.pie, ['Total', '2', 'S/ 40.00'], 'Los medios suman la cifra de arriba');
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', '110');
      await a.tocar('Ver la cuenta');
      const otros = await a.evaluar(() => [...document.querySelectorAll('.modal .desglose__fila')].map((f) => window.__pruebas.norma(f.innerText)).filter((t) => /^(Yape|Plin)/.test(t)));
      a.igual(otros, ['Yape S/ 30.00'], 'Cobrado por otros medios: lo de Yape de hoy');
      await a.tocar('Cerrar la caja', '.modal__pie');
      a.igual((await a.evaluar(() => C.buscar('turnos', 'tur-2'))).contado, { billetes: 11000, yape: 3000, plin: 0 }, 'Lo guardado por medio');
    },
  },
  {
    // A1, con el primer caso de RF-CAJ-06: con S/ 640 cobrados hoy y una venta de ayer anulada hoy, la cifra decía S/ 590.00
    req: 'RF-CAJ-06', nombre: 'con S/ 640.00 cobrados hoy, la cifra de arriba dice S/ 640.00 aunque hoy se anule una venta de ayer, y debajo están «Vender», el único botón ámbar, y «Registrar gasto»',
    async correr(a) {
      const ayer = turno('tur-1', HOY - DIA - 7 * HORA, HOY - DIA + 6 * HORA, { contado: { billetes: 15000, yape: 0, plin: 0 } });
      await a.abrir('#caja', {
        datos: caso({
          turnos: [ayer, turno('tur-2', HOY - 7 * HORA, null)],
          ventas: [
            venta('ven-1', 1, HOY - DIA - 5 * HORA, 'tur-1', [{ medio: 'billetes', monto: 5000 }]),
            venta('ven-2', 2, HOY - 6 * HORA, 'tur-2', [{ medio: 'billetes', monto: 60000 }]),
            venta('ven-3', 3, HOY - 5 * HORA, 'tur-2', [{ medio: 'yape', monto: 4000 }]),
          ],
          reversos: [reverso('rev-1', 'ven-1', HOY - 4 * HORA, 'tur-2', [{ medio: 'billetes', monto: 5000 }])],
        }),
      });
      a.igual(await a.texto('[data-caja-cobrado] .cifra__valor'), 'S/ 640.00', 'La cifra de arriba');
      a.incluye(await a.texto('[data-caja-cobrado]'), 'En 2 ventas');
      a.afirmar(await a.p.locator('.contenido .btn-1').count() === 1, 'Debe haber un solo botón ámbar.');
      a.incluye(await a.texto('.contenido .btn-1'), 'Vender');
      a.incluye(await a.texto(), 'Registrar gasto');
      a.igual((await a.evaluar(leerCuenta)).pie[2], 'S/ 650.00', 'Debe haber: el fondo, lo cobrado en efectivo y la devolución de ayer');
    },
  },
  {
    /* M1: la Caja volvía a dibujarse cada vez que otra pestaña guardaba, aunque hubiera una ventana abierta: se perdía
       lo contado. Ahora deja que la base decida, con su propia guarda: ni con una ventana abierta ni con un campo a
       medio llenar. */
    req: 'RF-CAJ-04', nombre: 'si otra pestaña guarda mientras se cuenta la caja o se anota una salida, la ventana sigue abierta con lo que se escribió, y al ver la cuenta se compara con lo último; sin ventana abierta, la caja muestra lo nuevo (EX-12)',
    async correr(a) {
      await a.abrir('#caja', { datos: cajaConDeTodo() });
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', '98');
      await a.evaluar(otraPestanaGuarda, [{ col: 'ventas', fila: venta('ven-9', 9, HOY - 0.5 * HORA, 'tur-1', [{ medio: 'billetes', monto: 1000 }]) }]);
      await a.esperar(150);
      a.igual(await a.evaluar(() => (document.querySelector('.modal #contado') || {}).value ?? null), '98', 'La ventana del cierre sigue abierta, con lo contado');
      await a.tocar('Ver la cuenta');
      a.incluye(await a.texto('.modal'), 'Faltan S/ 10.00');
      await a.tecla('Escape');
      await a.tocar('Anotar salida');
      await a.llenar('#monto', '5');
      await a.evaluar(otraPestanaGuarda, [{ col: 'ventas', fila: venta('ven-10', 10, HOY - 0.4 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]) }]);
      await a.esperar(150);
      a.igual(await a.evaluar(() => (document.querySelector('.modal #monto') || {}).value ?? null), '5', 'La ventana de la salida sigue abierta, con el monto');
      await a.tecla('Escape');
      // Sin ventana abierta, lo que guarda otra pestaña se ve: S/ 7.50 + S/ 10.00 + S/ 5.00 + S/ 3.00
      await a.evaluar(otraPestanaGuarda, [{ col: 'ventas', fila: venta('ven-11', 11, HOY - 0.3 * HORA, 'tur-1', [{ medio: 'billetes', monto: 300 }]) }]);
      await a.esperar(() => window.__pruebas.norma(document.querySelector('[data-caja-cobrado] .cifra__valor')?.innerText) === 'S/ 25.50');
    },
  },
  {
    // M5: cerrar dos veces desde dos ventanas no tenía prueba
    req: 'RF-CAJ-04', nombre: 'cerrar dos veces no pisa el primer cierre: si otra pestaña la cerró mientras se contaba, avisa «Esta caja ya estaba cerrada.» y queda lo que contó la otra',
    async correr(a) {
      await a.abrir('#caja', { datos: cajaConDeTodo() });
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', '98');
      await a.tocar('Ver la cuenta');
      const cierre = turno('tur-1', HOY - 7 * HORA, HOY - 0.2 * HORA, { contado: { billetes: 9750, yape: 250, plin: 0 } });
      await a.evaluar(otraPestanaGuarda, [{ col: 'turnos', fila: cierre }]);
      await a.esperar(150);
      await a.tocar('Cerrar la caja', '.modal__pie');
      a.incluye(await a.texto('.aviso-flotante'), 'Esta caja ya estaba cerrada.');
      const t = await a.evaluar(() => C.buscar('turnos', 'tur-1'));
      a.igual([t.cerrado, t.contado], [cierre.cerrado, cierre.contado], 'Queda el cierre de la otra pestaña');
      a.incluye(await a.texto('[data-caja]'), 'La caja está cerrada');
    },
  },
  {
    // M5 y B4: una dirección de cierre que no existe no tenía prueba; la de la caja abierta volvía sin decir nada
    req: 'RF-CAJ-04', nombre: 'la dirección del cierre de una caja que no existe vuelve a las cajas anteriores y lo dice; la de la caja que sigue abierta va a la caja y dice que sigue abierta (EX-04)',
    async correr(a) {
      const d = dosCajasCerradas();
      d.turnos.push(turno('tur-3', HOY - 7 * HORA, null));
      await a.abrir(`${ANTERIORES}/tur-99`, { datos: d });
      a.igual(await a.evaluar(() => location.hash), ANTERIORES, 'Una que no existe vuelve a las cajas anteriores');
      a.incluye(await a.texto('.aviso-flotante'), 'Esa caja no existe');
      a.afirmar(!(await a.visible('.modal')), 'Sin ventana de cierre.');
      await a.ir(`${ANTERIORES}/tur-3`);
      a.igual(await a.evaluar(() => location.hash), '#caja', 'La que sigue abierta va a la caja');
      a.incluye(await a.texto('.aviso-flotante'), 'Esa caja sigue abierta.');
      a.afirmar(await a.visible('[data-caja-cuenta]'), 'Se ve la caja abierta.');
      a.afirmar(!(await a.visible('.modal')), 'Sin ventana de cierre.');
    },
  },
  {
    // Decisión (d) de la revisión del 11-dic-2026: la dirección de antes se queda, con su prueba
    req: 'Propuesta', nombre: 'la dirección de antes, #caja/<caja>, abre el cierre de esa caja en su dirección nueva, sobre las cajas anteriores; una que no existe vuelve a ellas y lo dice',
    async correr(a) {
      await a.abrir('#caja/tur-1', { datos: dosCajasCerradas() });
      a.igual(await a.evaluar(() => location.hash), `${ANTERIORES}/tur-1`, 'La dirección nueva');
      a.incluye(await a.texto('.modal h2'), 'Caja del 07/12/2026');
      await a.tecla('Escape');
      a.igual(await a.evaluar(() => location.hash), ANTERIORES, 'Al cerrarlo, las cajas anteriores');
      await a.ir('#caja/tur-99');
      a.igual(await a.evaluar(() => location.hash), ANTERIORES, 'Una que no existe, también');
      a.incluye(await a.texto('.aviso-flotante'), 'Esa caja no existe');
    },
  },
  {
    // M5 y M3: una caja abierta desde ayer no tenía prueba; cada hora de ayer llevaba su fecha delante
    req: 'RF-CAJ-06', nombre: 'una caja abierta desde ayer lo avisa; en La cuenta de la caja, lo del día en que se abrió lleva solo la hora, y lo de hoy, la hora con «Hoy» debajo',
    async correr(a) {
      const abierto = HOY - DIA - 7 * HORA;
      await a.abrir('#caja', {
        datos: caso({
          turnos: [turno('tur-1', abierto, null)],
          ventas: [venta('ven-1', 1, HOY - DIA - 5 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]), venta('ven-2', 2, HOY - 2 * HORA, 'tur-1', [{ medio: 'billetes', monto: 300 }])],
          movimientos: [movimiento('mov-1', 'tur-1', HOY - DIA - 4 * HORA, 'entrada', 2000, 'Sencillo para el vuelto'), movimiento('mov-2', 'tur-1', HOY - HORA, 'salida', 1000, 'Movilidad')],
        }),
      });
      a.incluye(await a.texto('[data-caja] .aviso'), 'Esta caja se abrió ayer y sigue abierta');
      const h = await a.evaluar((xs) => xs.map((ms) => C.hora(ms)), [abierto, HOY - DIA - 4 * HORA, HOY - 2 * HORA, HOY - HORA]);
      const c = await a.evaluar(leerCuenta);
      a.igual(c.filas, [
        ['Fondo con el que abrió', h[0], '+S/ 100.00'],
        ['Sencillo para el vuelto Entrada', h[1], '+S/ 20.00'],
        ['Ventas en Efectivo 2 ventas', `${h[2]} Última venta Hoy`, '+S/ 8.00'],
        ['Movilidad Salida', `${h[3]} Hoy`, '−S/ 10.00'],
      ], 'Lo de ayer, con su hora; lo de hoy, con «Hoy» debajo de la hora');
      a.igual(c.pie[2], 'S/ 118.00', 'Debe haber');
    },
  },
  {
    /* M5: «las filas suman el pie» se probaba con un solo caso armado a mano. La tabla sale de cinco lugares y el pie,
       de C.esperadoEnCaja: si uno cambia y el otro no, esta prueba lo dice. */
    req: 'RF-CAJ-04', nombre: 'en cada caso, las filas de La cuenta de la caja suman lo que debe haber, que es lo que el cierre compara con lo contado: con una venta anulada en la misma caja, con una de otra caja anulada hoy, con un gasto, con una venta pagada con dos medios, con dos medios en la caja, con la caja abierta desde ayer y en cada cierre de los datos de ejemplo',
    async correr(a) {
      const vales = { id: 'vales', nombre: 'Vales', caeEn: 'caja', seApaga: true, orden: 4, por: 'p1', estado: 'activo' };
      const abierta = turno('tur-2', HOY - 7 * HORA, null);
      const ayer = turno('tur-1', HOY - DIA - 7 * HORA, HOY - DIA + 6 * HORA, { contado: { billetes: 10500, yape: 0, plin: 0 } });
      const casos = {
        'una venta anulada en la misma caja, una entrada, una salida y un gasto': cajaConDeTodo(),
        'una venta de otra caja anulada hoy': caso({
          turnos: [ayer, abierta],
          ventas: [venta('ven-1', 1, HOY - DIA - 5 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]), venta('ven-2', 2, HOY - 6 * HORA, 'tur-2', [{ medio: 'billetes', monto: 1200 }])],
          reversos: [reverso('rev-1', 'ven-1', HOY - 5 * HORA, 'tur-2', [{ medio: 'billetes', monto: 500 }])],
        }),
        'una venta pagada con dos medios y un gasto': caso({
          turnos: [abierta],
          ventas: [venta('ven-1', 1, HOY - 6 * HORA, 'tur-2', [{ medio: 'billetes', monto: 300 }, { medio: 'yape', monto: 200 }])],
          gastos: [gasto('gas-1', 'tur-2', HOY - 2 * HORA, 1500, 'Bolsas')],
        }),
        'dos medios en la caja, con una salida y un gasto pagado con vales': caso({
          medios: [...mediosDelCaso(), vales],
          turnos: [abierta],
          ventas: [venta('ven-1', 1, HOY - 6 * HORA, 'tur-2', [{ medio: 'vales', monto: 3000 }]), venta('ven-2', 2, HOY - 5 * HORA, 'tur-2', [{ medio: 'billetes', monto: 700 }])],
          movimientos: [movimiento('mov-1', 'tur-2', HOY - 4 * HORA, 'salida', 2000, 'Para la casa')],
          gastos: [gasto('gas-1', 'tur-2', HOY - 3 * HORA, 1000, 'Pan', 'vales')],
        }),
        'la caja abierta desde ayer': caso({
          turnos: [turno('tur-2', HOY - DIA - 7 * HORA, null)],
          ventas: [venta('ven-1', 1, HOY - DIA - 5 * HORA, 'tur-2', [{ medio: 'billetes', monto: 500 }]), venta('ven-2', 2, HOY - 2 * HORA, 'tur-2', [{ medio: 'billetes', monto: 300 }])],
          movimientos: [movimiento('mov-1', 'tur-2', HOY - HORA, 'entrada', 2000, 'Dinero de la casa')],
        }),
      };
      for (const [nombre, datos] of Object.entries(casos)) {
        await a.abrir('#caja', { datos });
        const c = await a.evaluar(leerCuenta);
        const esperado = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
        a.igual(c.filas.reduce((s, f) => s + centimos(f[2]), 0), esperado, `Con ${nombre}, las filas suman lo que debe haber`);
        a.igual(centimos(c.pie[2]), esperado, `Con ${nombre}, el pie`);
        await a.tocar('Cerrar la caja', '.cabeza');
        for (const campo of await a.evaluar(() => [...document.querySelectorAll('.modal [data-contar]')].map((x) => `#${x.id}`))) await a.llenar(campo, '0');
        await a.tocar('Ver la cuenta');
        const debia = await a.evaluar(() => {
          const f = [...document.querySelectorAll('.modal .desglose__fila')].find((x) => x.innerText.includes('Debía haber en la caja'));
          return f ? window.__pruebas.norma(f.querySelector('.monto').innerText) : null;
        });
        a.igual(debia, c.pie[2], `Con ${nombre}, lo que el cierre compara con lo contado`);
      }
      // Cada cierre de los datos de ejemplo: sus filas suman «Debía haber», que es C.esperadoEnCaja
      await a.abrir('#caja');
      const cierres = await a.evaluar(async () => {
        const espera = () => new Promise((ok) => setTimeout(ok, 0));
        const t = (x) => window.__pruebas.norma(x.innerText);
        const res = [];
        for (const turnoCerrado of C.lista('turnos').filter((x) => x.situacion === 'cerrada')) {
          document.querySelectorAll('#capas .modal-fondo').forEach((m) => m.remove());
          location.hash = `#caja/anteriores/${turnoCerrado.id}`;
          let tabla = null;
          for (let i = 0; i < 400 && !tabla; i++) {
            await espera();
            tabla = document.querySelector('#capas .modal .tabla');
          }
          if (!tabla) {
            res.push({ id: turnoCerrado.id, sinTabla: true });
            continue;
          }
          res.push({
            id: turnoCerrado.id,
            montos: [...tabla.querySelectorAll('tbody tr')].map((tr) => t(tr.cells[tr.cells.length - 1])),
            pie: [...tabla.querySelectorAll('tfoot td')].map(t),
            esperado: C.esperadoEnCaja(turnoCerrado.id).efectivo,
          });
        }
        return res;
      });
      a.afirmar(cierres.length >= 50, `Hay ${cierres.length} cierres en los datos de ejemplo; debían ser unos 57.`);
      const mal = cierres.filter((x) => x.sinTabla || x.pie[0] !== 'Debía haber en la caja' || centimos(x.pie[2]) !== x.esperado || x.montos.reduce((s, m) => s + centimos(m), 0) !== x.esperado);
      a.igual(mal.slice(0, 3), [], `${mal.length} de ${cierres.length} cierres no suman lo que debía haber; los primeros`);
    },
  },
  {
    /* M3 y el repaso en el visor (A1): en la ventana del cierre la tabla quedaba aplastada a renglón y medio y, en el
       celular, sin ningún monto; cada hora llevaba la fecha delante, aunque el título ya la dice. */
    req: 'RF-CAJ-04', nombre: 'el cierre de una caja de otro día se lee entero, en la computadora y en el celular: la tabla muestra todas sus filas con su monto, sin aplastarse en la ventana; la fecha va una sola vez, en el título, y no en cada hora; en el celular «Qué pasó» se lee entero y el monto queda fijo (EX-29)',
    async correr(a) {
      const d = dosCajasCerradas();
      const dia = HOY - 3 * DIA; // la caja del 07/12/2026 abrió a las 8:00 a. m. y cerró a las 9:00 p. m.
      d.ventas.push(venta('ven-3', 3, dia - 5 * HORA, 'tur-1', [{ medio: 'billetes', monto: 800 }]));
      d.movimientos = [movimiento('mov-1', 'tur-1', dia - 6 * HORA, 'entrada', 2000, 'Sencillo para el vuelto'), movimiento('mov-2', 'tur-1', dia - 2 * HORA, 'salida', 1500, 'Depósito al banco')];
      d.gastos = [gasto('gas-1', 'tur-1', dia - HORA, 1200, 'Recibo de luz')];
      await a.abrir(`${ANTERIORES}/tur-1`, { datos: d });
      for (const ancho of [1280, 375]) {
        await a.ancho(ancho);
        const r = await a.evaluar(leerCierre);
        a.afirmar(r, `A ${ancho} px, el cierre tiene su tabla.`);
        a.incluye(r.titulo, '07/12/2026');
        a.igual(r.filas.length, 5, `A ${ancho} px, las filas: el fondo, la entrada, las ventas, la salida y el gasto`);
        a.afirmar(r.entera, `A ${ancho} px, la tabla se ve entera: no queda aplastada en la ventana.`);
        a.afirmar(r.montosALaVista, `A ${ancho} px, el monto de cada fila se ve sin correr la tabla.`);
        a.igual(r.filas.filter((f) => f.join(' ').includes('/2026')), [], `A ${ancho} px, las filas que repiten la fecha`);
        await a.capturar(`cierre-anterior-${ancho}`);
        if (ancho === 375) {
          a.afirmar(r.montoFijo, 'En el celular, el monto queda fijo.');
          a.igual(await celdasTapadas(a, '.modal'), [], 'En el celular, las celdas que no se leen enteras');
        }
      }
      await a.ancho(1280);
    },
  },
  {
    /* Repaso en el visor del 11-dic-2026, M4: en el celular, «Cómo cuadró», que es lo que la lista quiere decir, quedaba
       a la derecha, sin columna fija. */
    req: 'RF-CAJ-04', nombre: 'en el celular, cada caja anterior dice cómo cuadró sin deslizar la tabla: va debajo de la fecha, en la columna fija, con su ícono y su palabra (EX-29, EX-18)',
    celular: true,
    async correr(a) {
      // Con los datos de ejemplo, como en el visor: sus diferencias son más anchas que las de dosCajasCerradas
      await a.abrir(ANTERIORES);
      const r = await a.evaluar(async () => {
        await new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
        const marco = document.querySelector('[data-caja-anteriores] .tabla-scroll');
        marco.scrollLeft = 0;
        const visto = marco.getBoundingClientRect();
        return [...document.querySelectorAll('[data-caja-anteriores] tbody tr')].map((tr) => {
          const i = tr.querySelector('.insignia');
          if (!i) return null;
          const c = i.getBoundingClientRect();
          const celda = i.closest('td');
          return {
            texto: window.__pruebas.norma(i.innerText),
            fija: getComputedStyle(celda).position === 'sticky',
            aLaVista: c.width > 0 && c.left >= visto.left - 0.5 && c.right <= Math.min(visto.right, celda.getBoundingClientRect().right) + 0.5,
            icono: !!i.querySelector('svg'),
          };
        });
      });
      a.afirmar(r.length >= 10 && r.every((x) => x && /^(Cuadró|Sobraron|Faltaron)/.test(x.texto)), `Cada caja dice cómo cuadró: ${JSON.stringify(r)}`);
      a.afirmar(r.every((x) => x.fija && x.aLaVista && x.icono), `Cómo cuadró va en la columna fija, a la vista y con su ícono: ${JSON.stringify(r)}`);
      await a.capturar('anteriores-celular');
    },
  },
  {
    // Repaso en el visor del 11-dic-2026, M6, y revisión, B8: «Anuló la venta …» se cortaba y perdía el número
    req: 'RF-CAJ-06', nombre: 'en el celular, lo que va debajo de cada fila de La cuenta de la caja baja de renglón y se lee entero: «Anuló la venta N.º 1234» no se corta con puntos suspensivos (EX-29)',
    celular: true,
    async correr(a) {
      await a.abrir('#caja', {
        datos: caso({
          turnos: [turno('tur-1', HOY - 7 * HORA, null)],
          ventas: [venta('ven-1234', 1234, HOY - 5 * HORA, 'tur-1', [{ medio: 'billetes', monto: 300 }])],
          reversos: [reverso('rev-1', 'ven-1234', HOY - 4 * HORA, 'tur-1', [{ medio: 'billetes', monto: 300 }])],
        }),
      });
      const r = await a.evaluar(() => [...document.querySelectorAll('[data-caja-cuenta] tbody tr > :first-child .doble > span')].map((s) => ({
        texto: window.__pruebas.norma(s.innerText),
        entero: s.scrollWidth <= s.clientWidth + 1,
        dentro: s.getBoundingClientRect().right <= s.closest('td').getBoundingClientRect().right + 0.5,
      })));
      const anulo = r.find((x) => x.texto.startsWith('Anuló la venta'));
      a.igual(anulo && anulo.texto, 'Anuló la venta N.º 1234', 'Lo de debajo de la devolución');
      await a.capturar('cuenta-anulo-celular');
      a.afirmar(r.every((x) => x.entero && x.dentro), `Todo lo de debajo se lee entero dentro de su columna: ${JSON.stringify(r)}`);
    },
  },
  {
    /* M7: el cierre prometía contar sin ver lo esperado (una «Propuesta»), pero «Debe haber en la caja» ya está al pie
       de la tabla, a un toque. RF-CAJ-04 deja contar a ciegas al cajero y deja ver lo esperado al encargado; en el
       Básico hay una sola persona, la dueña, que no es cajera de nadie. */
    req: 'RF-CAJ-04', nombre: 'al cerrar, la dueña ve lo que debe haber desde el primer paso y, con dos medios en la caja, lo de cada uno: en el Básico nadie cuenta a ciegas',
    async correr(a) {
      await a.abrir('#caja', { datos: cajaConDeTodo() });
      await a.tocar('Cerrar la caja', '.cabeza');
      const m = await a.texto('.modal');
      a.incluye(m, 'Debe haber en la caja');
      a.incluye(m, 'S/ 98.00');
      a.igual(await a.evaluar(() => document.querySelectorAll('.modal .propuesta').length), 0, 'Sin la propuesta de contar sin ver');
      a.afirmar(await a.visible('#contado'), 'Y el campo para lo contado.');
      const vales = { id: 'vales', nombre: 'Vales', caeEn: 'caja', seApaga: true, orden: 4, por: 'p1', estado: 'activo' };
      await a.abrir('#caja', {
        datos: caso({ medios: [...mediosDelCaso(), vales], turnos: [turno('tur-1', HOY - 7 * HORA, null)], ventas: [venta('ven-1', 1, HOY - 6 * HORA, 'tur-1', [{ medio: 'vales', monto: 3000 }])] }),
      });
      await a.tocar('Cerrar la caja', '.cabeza');
      a.incluye(await a.texto('.modal'), 'S/ 130.00');
      const campos = await a.evaluar(() => [...document.querySelectorAll('.modal [data-contar]')].map((x) => window.__pruebas.norma(x.closest('.campo').innerText)));
      a.afirmar(campos.length === 2 && campos[0].includes('Debe haber S/ 100.00') && campos[1].includes('Debe haber S/ 30.00'), `Lo que debe haber en cada medio, junto a su campo: ${JSON.stringify(campos)}`);
    },
  },
  {
    // Revisión del 11-dic-2026, B11: un toque fuera de la ventana del cierre la cierra (la base), y se perdía lo contado
    req: 'RF-CAJ-04', nombre: 'si la ventana del cierre se cierra sin querer, lo contado no se pierde: al volver a abrirla sigue escrito; cerrada la caja, la próxima empieza en blanco (EX-12)',
    async correr(a) {
      await a.abrir('#caja', { datos: cajaConDeTodo() });
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', '97.50');
      await a.evaluar(() => {
        document.querySelector('#capas .modal-fondo').click();
        return true;
      });
      a.afirmar(!(await a.visible('.modal')), 'Un toque fuera de la ventana la cierra.');
      await a.tocar('Cerrar la caja', '.cabeza');
      a.igual(await a.evaluar(() => document.querySelector('#contado').value), '97.50', 'Lo contado sigue escrito');
      await a.tocar('Ver la cuenta');
      await a.tecla('Escape');
      await a.tocar('Cerrar la caja', '.cabeza');
      a.igual(await a.evaluar(() => document.querySelector('#contado').value), '97.50', 'También si se cerró al ver la cuenta');
      await a.llenar('#contado', '98');
      await a.tocar('Ver la cuenta');
      await a.tocar('Cerrar la caja', '.modal__pie');
      await a.tocar('Abrir la caja');
      await a.tocar('Abrir la caja', '.modal__pie');
      await a.tocar('Cerrar la caja', '.cabeza');
      a.igual(await a.evaluar(() => document.querySelector('#contado').value), '', 'La caja nueva empieza sin lo contado de la anterior');
    },
  },
  {
    // Revisión del 11-dic-2026, B5: al cerrar el cierre, la dirección volvía reemplazando, y el primer «Atrás» no hacía nada
    req: 'RF-CAJ-04', nombre: 'después de cerrar el cierre de una caja abierto desde las cajas anteriores, el primer «Atrás» vuelve a la caja',
    async correr(a) {
      await a.abrir('#caja', { datos: dosCajasCerradas() });
      for (const cerrarlo of [() => a.tocar('.modal [data-cerrar]'), () => a.tecla('Escape')]) {
        await a.tocar('Ver cajas anteriores', '[data-caja]');
        await a.tocar(`${filaDe('tur-2')} td:nth-child(2)`);
        a.igual(await a.evaluar(() => location.hash), `${ANTERIORES}/tur-2`, 'El cierre tiene su dirección');
        await cerrarlo();
        a.igual(await a.evaluar(() => location.hash), ANTERIORES, 'Al cerrarlo, las cajas anteriores');
        await a.evaluar(() => {
          history.back();
          return true;
        });
        await a.esperar(() => location.hash === '#caja' && document.body.dataset.listo === 'si');
      }
    },
  },
  {
    // Revisión del 11-dic-2026, B1: con Efectivo y Vales, el pie suma los dos y el aviso decía «en la caja» con lo del primero
    req: 'RF-CAJ-03', nombre: 'con dos medios en la caja, una salida que no alcanza dice en qué medio no alcanza: «En Efectivo debería haber S/ 100.00…», y no se guarda',
    async correr(a) {
      const vales = { id: 'vales', nombre: 'Vales', caeEn: 'caja', seApaga: true, orden: 4, por: 'p1', estado: 'activo' };
      await a.abrir('#caja', {
        datos: caso({ medios: [...mediosDelCaso(), vales], turnos: [turno('tur-1', HOY - 7 * HORA, null)], ventas: [venta('ven-1', 1, HOY - 6 * HORA, 'tur-1', [{ medio: 'vales', monto: 3000 }])] }),
      });
      await a.tocar('Anotar salida');
      await a.llenar('#monto', '120');
      await a.llenar('#motivo', 'Para la casa');
      await a.tocar('Guardar', '.modal__pie');
      a.incluye(await a.texto('.modal'), 'En Efectivo debería haber S/ 100.00: no alcanza para sacar S/ 120.00.');
      a.igual((await a.datos('movimientos')).length, 0, 'No se guardó');
    },
  },
  {
    // Revisión del 11-dic-2026, B3: «0.00», «100 o 100.50», «20 o 20.50» y «245.50» estaban escritos a la peruana
    req: 'RF-CAJ-02', nombre: 'los montos de ejemplo de la caja, al abrirla, al anotar y al contar, los escribe el formateador del país: caja.js no escribe ninguno a mano (EX-19)',
    async correr(a) {
      await a.abrir('#caja', { datos: caso() });
      const fuente = await a.evaluar(async () => (await fetch('caja.js')).text());
      const codigo = fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      a.igual(codigo.match(/\d+\.\d{2}\b/g) || [], [], 'Montos escritos a mano en caja.js');
      await a.tocar('Abrir la caja');
      await a.tocar('Abrir la caja', '.modal__pie');
      const r = await a.evaluar(() => {
        const campo = (c) => C.soles(c).replace(/^[^\d]+/, '');
        return { placeholder: document.querySelector('#fondo').placeholder, cero: campo(0), error: window.__pruebas.norma(document.querySelector('.modal .campo__error').innerText), ejemplo: `${C.numero(100)} o ${campo(10050)}` };
      });
      a.igual(r.placeholder, r.cero, 'El campo vacío dice el cero como lo escribe el país');
      a.incluye(r.error, r.ejemplo);
    },
  },
  {
    // Revisión del 11-dic-2026, B6: si se cierra y se vuelve a abrir el mismo día, salían «Ayer» y «Ayer», y dos «Caja de ayer»
    req: 'RF-CAJ-04', nombre: 'dos cajas del mismo día se distinguen por la hora en que se abrieron, en las cajas anteriores y en el título de su cierre (EX-29)',
    async correr(a) {
      const contado = { billetes: 10000, yape: 0, plin: 0 };
      const t0 = turno('tur-0', HOY - 3 * DIA - 7 * HORA, HOY - 3 * DIA + 6 * HORA, { contado });
      const t1 = turno('tur-1', HOY - DIA - 8 * HORA, HOY - DIA - 3 * HORA, { contado });
      const t2 = turno('tur-2', HOY - DIA - 2 * HORA, HOY - DIA + 5 * HORA, { contado });
      await a.abrir(ANTERIORES, { datos: caso({ turnos: [t0, t1, t2] }) });
      const fechas = await a.evaluar(() => [...document.querySelectorAll('[data-caja-anteriores] a[data-turno]')].map((x) => [x.dataset.turno, window.__pruebas.norma(x.innerText)]));
      const horas = await a.evaluar((xs) => xs.map((ms) => window.__pruebas.norma(C.hora(ms))), [t1.abierto, t2.abierto]);
      a.igual(fechas, [['tur-2', `Ayer, ${horas[1]}`], ['tur-1', `Ayer, ${horas[0]}`], ['tur-0', '07/12/2026']], 'Las dos de ayer llevan su hora; la otra, solo su día');
      await a.tocar(`${filaDe('tur-1')} td:nth-child(2)`);
      a.igual(await a.texto('.modal h2'), `Caja de ayer, ${horas[0]}`, 'El título de su cierre');
    },
  },
  {
    // Revisión del 11-dic-2026, M2 (decisión b): «Ventas en la caja, 2 ventas» parecía contradecir «Cobrado: S/ 7.50. En 2 ventas»
    req: 'RF-CAJ-01', nombre: 'la fila de las ventas de La cuenta de la caja lleva el nombre de los medios de la caja en que se cobraron, desde los datos, cuenta y suma las mismas ventas, y si suma más que lo cobrado dice cuántas se anularon',
    async correr(a) {
      const filaDeVentas = async () => (await a.evaluar(leerCuenta)).filas.find((f) => f[0].startsWith('Ventas en'));
      await a.abrir('#caja', { datos: cajaConDeTodo() });
      let f = await filaDeVentas();
      a.igual([f[0], f[2]], ['Ventas en Efectivo 2 ventas, 1 anulada', '+S/ 8.00'], 'Dos ventas en efectivo, una anulada después');
      const mismas = await a.evaluar(() => {
        const enCaja = (id) => C.medio(id).caeEn === 'caja';
        const vs = C.ventasDelTurno('tur-1').filter((v) => v.cobros.some((c) => c.monto > 0 && enCaja(c.medio)));
        return { n: vs.length, monto: vs.reduce((s, v) => s + v.cobros.filter((c) => enCaja(c.medio)).reduce((x, c) => x + c.monto, 0), 0) };
      });
      a.igual([mismas.n, centimos(f[2])], [2, mismas.monto], 'Cuenta y suma las ventas del turno cobradas en la caja');
      const cifra = centimos(await a.texto('[data-caja-cobrado] .cifra__valor'));
      a.afirmar(centimos(f[2]) <= cifra || f[0].includes('anulada'), 'Si la fila suma más que lo cobrado, dice por qué.');
      // Con el medio renombrado en los datos, la fila cambia de nombre sin tocar caja.js
      const renombrado = cajaConDeTodo();
      renombrado.medios = renombrado.medios.map((m) => (m.id === 'billetes' ? { ...m, nombre: 'Billetes y monedas' } : m));
      await a.abrir('#caja', { datos: renombrado });
      f = await filaDeVentas();
      a.igual(f[0], 'Ventas en Billetes y monedas 2 ventas, 1 anulada', 'El nombre sale de los datos');
      // Con dos medios en la caja, los dos; sin anuladas, solo cuántas
      const vales = { id: 'vales', nombre: 'Vales', caeEn: 'caja', seApaga: true, orden: 4, por: 'p1', estado: 'activo' };
      await a.abrir('#caja', {
        datos: caso({
          medios: [...mediosDelCaso(), vales],
          turnos: [turno('tur-1', HOY - 7 * HORA, null)],
          ventas: [venta('ven-1', 1, HOY - 6 * HORA, 'tur-1', [{ medio: 'billetes', monto: 500 }]), venta('ven-2', 2, HOY - 5 * HORA, 'tur-1', [{ medio: 'vales', monto: 3000 }]), venta('ven-3', 3, HOY - 4 * HORA, 'tur-1', [{ medio: 'yape', monto: 250 }])],
        }),
      });
      f = await filaDeVentas();
      a.igual([f[0], f[2]], ['Ventas en Efectivo y Vales 2 ventas', '+S/ 35.00'], 'Con Efectivo y Vales');
    },
  },
];
