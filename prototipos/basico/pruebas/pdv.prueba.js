// Pruebas del Punto de venta (pdv.js, #vender). Persona A.
// La lista y sus casos: PRUEBAS-A.md, «pruebas/pdv.prueba.js». Cada prueba empieza con el código del
// requerimiento que cumple, o con «Propuesta:» si sale de la maqueta y no de un requerimiento.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));

// El reloj: jueves 10-dic-2026, 10:00 en Lima. La caja abierta, desde las 8:00 con S/ 100.00.
const HOY = '2026-12-10T10:00:00-05:00';
const HOY_MS = Date.parse(HOY);
const HORA = 3600 * 1000;
const DIA = 24 * HORA;
const COLECCIONES = ['productos', 'ventas', 'reversos', 'turnos', 'movimientos', 'gastos', 'reglas', 'medios'];

// Los medios de fábrica: efectivo, que cae en la caja y no se apaga, y Yape y Plin, en la cuenta.
function mediosDeFabrica() {
  return [
    { id: 'efectivo', nombre: 'Efectivo', caeEn: 'caja', seApaga: false, orden: 1, por: 'p1', estado: 'activo' },
    { id: 'yape', nombre: 'Yape', caeEn: 'cuenta', seApaga: true, orden: 2, por: 'p1', estado: 'activo' },
    { id: 'plin', nombre: 'Plin', caeEn: 'cuenta', seApaga: true, orden: 3, por: 'p1', estado: 'activo' },
  ];
}
// «Tarjeta», como la agregaría el dueño en Ajustes, primera en el orden
function conTarjeta() {
  return [
    { id: 'tarjeta', nombre: 'Tarjeta', caeEn: 'cuenta', seApaga: true, orden: 0, por: 'p1', estado: 'activo' },
    ...mediosDeFabrica(),
  ];
}

// Los productos de PRUEBAS-A.md
function productos() {
  const p = (n, nombre, precio, costo, categoria, codigo) => ({ id: `pro-${n}`, nombre, precio, costo, categoria, codigo, estado: 'activo' });
  return [
    p(1, 'Arroz 1 kg', 480, 390, 'Abarrotes', '2000000000011'),
    p(2, 'Azúcar rubia 1 kg', 380, 310, 'Abarrotes', null),
    p(3, 'Aceite vegetal 1 L', 1050, 870, 'Abarrotes', '2000000000028'),
    p(4, 'Huevo', 60, 45, 'Abarrotes', null),
    p(5, 'Leche evaporada 400 g', 420, 350, 'Lácteos', '2000000000035'),
    p(6, 'Leche fresca 1 L', 550, null, 'Lácteos', null),
    p(7, 'Gaseosa 500 ml', 250, 170, 'Bebidas', '2000000000042'),
    p(8, 'Agua sin gas 625 ml', 150, 90, 'Bebidas', null),
    p(9, 'Pan francés', 30, 18, 'Panadería', null),
    p(10, 'Balón de gas 10 kg', 6000, 5200, 'Gas', '2000000000059'),
  ];
}
const ID = {
  arroz: 'pro-1', azucar: 'pro-2', aceite: 'pro-3', huevo: 'pro-4', evaporada: 'pro-5',
  fresca: 'pro-6', gaseosa: 'pro-7', agua: 'pro-8', pan: 'pro-9', gas: 'pro-10',
};

const turnoAbierto = () => ({
  id: 'tur-1', abierto: HOY_MS - 2 * HORA, fondo: 10000, por: 'p1', cerrado: null, cerradoPor: null,
  contado: null, situacion: 'abierta', explicacion: null, estado: 'activo',
});

// Las colecciones de cada caso. caja: 'apagada', 'cerrada' (prendida, sin una abierta) o 'abierta'.
function caso({ caja = 'apagada', prods = productos(), medios = mediosDeFabrica(), ventas = [], reglas } = {}) {
  const desde = HOY_MS - 60 * DIA;
  return {
    productos: prods,
    ventas,
    reversos: [],
    turnos: caja === 'abierta' ? [turnoAbierto()] : [],
    movimientos: [],
    gastos: [],
    reglas: reglas || [{ id: 'reg-1', regla: 'llevar-caja', valor: caja !== 'apagada', desde, por: 'p1', estado: 'activo' }],
    medios,
  };
}

const abrir = (p, opciones = {}, ruta = '#vender') => p.abrir(ruta, { datos: caso(opciones), hoy: HOY });
const producto = (id) => `[data-producto="${id}"]`;
const linea = (id) => `[data-linea="${id}"]`;
const ventas = (p) => p.coleccion('ventas');
const lineasEnPantalla = (p) => p.evaluar(() => document.querySelectorAll('[data-linea]').length);
const deshabilitado = (p, sel) => p.evaluar((s) => document.querySelector(s)?.getAttribute('aria-disabled') === 'true', sel);

// Lo esperado en el efectivo de la caja: la suma de los medios que caen en ella (C.esperadoEnCaja)
const esperadoEnCaja = (p) =>
  p.evaluar(() => {
    const t = C.turnoAbierto();
    const e = C.esperadoEnCaja(t.id);
    return C.medios().filter((m) => m.caeEn === 'caja').reduce((s, m) => s + (e.esperadoPorMedio[m.id] || 0), 0);
  });

async function buscarYTocar(p, texto, id) {
  await p.escribir('#pdv-buscar', texto);
  await p.tocar(producto(id));
}

async function cobrarJusto(p) {
  await p.tocar('#pdv-cobrar');
  await p.tocar('#pdv-confirmar');
  await p.esperar(() => document.querySelector('#pdv-hecho'));
}

// Dos medios: el primero con su monto, el segundo con el suyo. Cada pago elige su medio en sus píldoras (EX-08), o
// en su lista si hay más medios de los que caben en píldoras.
async function dosMedios(p, [medio1, monto1], [medio2, monto2]) {
  await p.tocar('#pdv-otro-medio');
  for (const [i, v] of [[0, medio1], [1, medio2]]) {
    const como = await p.evaluar((n) => (document.querySelector(`[data-cobro="${n}"] select`) ? 'lista' : 'pildoras'), i);
    if (como === 'lista') {
      await p.evaluar(
        (n, valor) => {
          const s = document.querySelector(`[data-cobro="${n}"] select`);
          s.value = valor;
          s.dispatchEvent(new Event('change', { bubbles: true }));
        },
        i,
        v,
      );
    } else if (!(await p.evaluar((n, valor) => document.querySelector(`[data-cobro="${n}"] input[type="radio"][value="${valor}"]`).checked, i, v))) {
      await p.tocar(`[data-cobro="${i}"] .pildora:has(input[value="${v}"])`);
    }
  }
  await p.escribir('[data-cobro="0"] [data-monto]', monto1);
  await p.escribir('[data-cobro="1"] [data-monto]', monto2);
}

// Si el elemento se ve entero sin desplazar: dentro de lo que muestra .contenido y arriba del menú de abajo
const aLaVista = (p, sel) =>
  p.evaluar((s) => {
    const el = document.querySelector(s);
    if (!el || !el.getClientRects().length) return false;
    const c = document.querySelector('.contenido').getBoundingClientRect();
    const barra = document.querySelector('.barra');
    const fondo = barra && barra.getClientRects().length ? Math.min(c.bottom, barra.getBoundingClientRect().top) : c.bottom;
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.top >= c.top - 0.5 && r.bottom <= fondo + 0.5;
  }, sel);

/* Lo que ofrece la pantalla, también lo que no se lee: el texto, el aria-label, el title y el nombre que oye el lector
   de pantalla de cada botón, enlace o rol de botón del contenido y de las capas (revisión independiente del 11-dic-2026,
   B7: un botón de solo ícono no tiene texto). Se pasa a p.evaluar. */
function ofrecido() {
  const lugares = [document.querySelector('.contenido'), document.querySelector('#capas')].filter(Boolean);
  return lugares.flatMap((l) => [...l.querySelectorAll('button, a, [role="button"], [role="link"], [role="menuitem"]')]).map((b) =>
    [b.innerText, b.getAttribute('aria-label'), b.getAttribute('title'), b.getAttribute('aria-labelledby') && b.getAttribute('aria-labelledby').split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ')]
      .filter(Boolean).join(' ').toLowerCase());
}
async function noOfrece(p, palabras) {
  const nombres = await p.evaluar(ofrecido);
  for (const x of palabras) {
    const hay = nombres.filter((n) => n.includes(x.toLowerCase()));
    p.igual(hay, [], `Ningún botón ni enlace se llama «${x}», tampoco por su aria-label o su title`);
  }
}
// Pone un botón de solo ícono con aria-label «Compartir», mira si ofrecido() lo encuentra y lo quita
const ofreceUnoDePrueba = (p) =>
  p.evaluar((fuente) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Compartir');
    b.innerHTML = '<svg aria-hidden="true"></svg>';
    document.querySelector('.contenido').appendChild(b);
    // eslint-disable-next-line no-new-func
    const lo = new Function(`return (${fuente})()`)();
    b.remove();
    return lo.some((n) => n.includes('compartir'));
  }, String(ofrecido));

async function noNombra(p, palabras) {
  const t = (
    (await p.evaluar(() => `${document.querySelector('.contenido')?.innerText || ''} ${document.querySelector('#capas')?.innerText || ''}`)) || ''
  ).toLowerCase();
  for (const x of palabras) p.cierto(!t.includes(x.toLowerCase()), `No debía decir «${x}»: ${t.slice(0, 200)}`);
}

const STOCK = ['stock', 'inventario', 'existencias', 'agotado', 'quedan'];
const ENTREGAR = ['imprimir', 'compartir', 'enviar', 'ticket', 'comprobante', 'boleta'];

// Corre en la página: el contraste entre dos colores CSS, como lo cuenta WCAG, y el color de un token
const COLOR = `(() => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = (c) => rgb(c).map((x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100; };
  const token = (t) => { const d = document.createElement('div'); d.style.color = 'var(' + t + ')'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return rgb(c).join(); };
  const fondo = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\\(.*,\\s*0\\)$/.test(c) && c !== 'transparent') return c; } return 'white'; };
  return { rgb, contraste, token, fondo };
})()`;

export default [
  // 1
  {
    nombre: 'Propuesta: el Punto de venta abre sin errores en la consola, con la caja apagada y con la caja abierta',
    async prueba(p) {
      for (const caja of ['apagada', 'abierta']) {
        await abrir(p, { caja });
        await buscarYTocar(p, 'arro', ID.arroz);
        await p.tocar('#pdv-descartar');
        p.igual(await lineasEnPantalla(p), 0, 'Descartada');
      }
    },
  },
  // 2
  {
    nombre: 'RF-VEN-01: tocar un producto lo agrega a la venta con su precio de hoy',
    async prueba(p) {
      const prods = productos();
      prods[0].precio = 500;
      await abrir(p, { prods });
      await buscarYTocar(p, 'arroz', ID.arroz);
      const l = await p.texto(linea(ID.arroz));
      p.cierto(l.includes('1 × S/ 5.00'), `La línea dice 1 × S/ 5.00: ${l}`);
      p.cierto((await p.texto('#pdv-total')).includes('S/ 5.00'), 'El total dice S/ 5.00');
    },
  },
  // 3
  {
    nombre: 'RF-VEN-01: tocar otra vez el mismo producto suma su cantidad',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar(producto(ID.gaseosa));
      p.igual(await lineasEnPantalla(p), 1, 'Una sola línea');
      p.cierto((await p.texto(linea(ID.gaseosa))).includes('2 × S/ 2.50'), 'Dos de S/ 2.50');
      p.cierto((await p.texto('#pdv-total')).includes('S/ 5.00'), 'Total S/ 5.00');
      // Y se cambia la cantidad escribiéndola
      await p.tocar(`${linea(ID.gaseosa)} [data-cantidad]`);
      await p.escribir('#pdv-cantidad', '6');
      await p.tocar('Listo');
      p.cierto((await p.texto('#pdv-total')).includes('S/ 15.00'), 'Seis: S/ 15.00');
      // Desde el 11-dic-2026 (pedido de la persona: el paso «− n +» del ERP) se quita con «−», que en 1 quita la
      // línea; hasta ese día, con una «×» aparte
      for (let i = 0; i < 6; i++) await p.tocar(`${linea(ID.gaseosa)} [data-menos]`);
      p.igual(await lineasEnPantalla(p), 0, 'Quitar la línea deja la venta vacía');
    },
  },
  // 4
  {
    nombre: 'RF-CAT-04: el producto se encuentra por parte del nombre, sin tildes ni mayúsculas',
    async prueba(p) {
      await abrir(p);
      const vistos = () => p.evaluar(() => [...document.querySelectorAll('[data-producto]')].map((x) => x.dataset.producto));
      await p.escribir('#pdv-buscar', 'arro');
      p.cierto((await vistos()).includes(ID.arroz), '«arro» muestra el arroz');
      await p.escribir('#pdv-buscar', 'AZUCAR');
      p.igual(await vistos(), [ID.azucar], '«AZUCAR» muestra el azúcar rubia');
      await p.escribir('#pdv-buscar', 'lech eva');
      p.igual(await vistos(), [ID.evaporada], '«lech eva» muestra solo la leche evaporada');
      await p.tocar(producto(ID.evaporada));
      p.igual(await lineasEnPantalla(p), 1, 'Tocar el resultado lo agrega');
    },
  },
  // 5
  {
    nombre: 'RF-CAT-04: con 5,000 productos, la búsqueda responde en menos de 100 ms',
    async prueba(p) {
      const muchos = productos();
      const rubros = ['Abarrotes', 'Bebidas', 'Lácteos', 'Limpieza', 'Golosinas'];
      for (let i = 11; i <= 5000; i++) {
        muchos.push({ id: `pro-${i}`, nombre: `Producto de prueba ${i}`, precio: 100 + (i % 900), costo: null, categoria: rubros[i % 5], codigo: String(3000000000000 + i), estado: 'activo' });
      }
      await abrir(p, { prods: muchos });
      const ms = await p.evaluar(() => {
        const q = document.querySelector('#pdv-buscar');
        const t0 = performance.now();
        q.value = 'arro';
        q.dispatchEvent(new Event('input', { bubbles: true }));
        const hay = document.querySelector('[data-producto="pro-1"]');
        return hay ? performance.now() - t0 : -1;
      });
      p.cierto(ms >= 0, 'La lista no cambió');
      p.cierto(ms < 100, `Tardó ${Math.round(ms)} ms`);
    },
  },
  // 6
  {
    nombre: 'RF-CAT-04: el código de barras agrega su producto exacto',
    async prueba(p) {
      await abrir(p);
      await p.escribir('#pdv-buscar', '2000000000028');
      await p.tecla('Enter');
      p.igual(await lineasEnPantalla(p), 1, 'Entró una línea');
      const l = await p.texto(linea(ID.aceite));
      p.cierto(l.includes('Aceite vegetal 1 L') && l.includes('1 × S/ 10.50'), `Una vez el aceite a S/ 10.50: ${l}`);
      p.igual(await p.evaluar(() => document.querySelector('#pdv-buscar').value), '', 'El buscador queda listo para el siguiente');
    },
  },
  // 7
  {
    nombre: 'RF-CAT-04: un código que no existe lo dice y no agrega nada',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'arroz', ID.arroz);
      await p.escribir('#pdv-buscar', '2000000009999');
      await p.tecla('Enter');
      await p.ver('No hay un producto con el código 2000000009999');
      await p.ver('Búsquelo por su nombre o créelo en Productos');
      p.igual(await lineasEnPantalla(p), 1, 'La venta no cambió');
    },
  },
  // 8
  {
    nombre: 'RF-CAT-04: un producto desactivado o eliminado ya no se encuentra',
    async prueba(p) {
      const prods = productos();
      prods.find((x) => x.id === ID.agua).estado = 'inactivo';
      prods.find((x) => x.id === ID.gaseosa).estado = 'eliminado';
      await abrir(p, { prods });
      for (const q of ['agua', 'gaseosa']) {
        await p.escribir('#pdv-buscar', q);
        p.igual(await p.evaluar(() => document.querySelectorAll('[data-producto]').length), 0, `«${q}» no sale`);
      }
      await p.escribir('#pdv-buscar', '2000000000042');
      await p.tecla('Enter');
      p.igual(await lineasEnPantalla(p), 0, 'Ni por su código');
    },
  },
  // 9
  {
    nombre: 'RF-CAJ-07: con la caja apagada, cobrar guarda la venta sin abrir nada y sin turno',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await cobrarJusto(p);
      const v = await ventas(p);
      p.igual(v.length, 1, 'Una venta nueva');
      const [x] = v;
      p.igual(x.turno, null, 'Sin turno');
      p.igual(x.numero, 1, 'Su número');
      p.igual(x.fecha, HOY_MS, 'Su fecha, de C.ahora()');
      p.igual(x.lineas, [{ producto: ID.gaseosa, nombre: 'Gaseosa 500 ml', cantidad: 1, precio: 250, costo: 170 }], 'La línea');
      p.igual(x.total, 250, 'Total 250');
      p.igual(x.cobros, [{ medio: 'efectivo', monto: 250 }], 'El cobro en efectivo');
      p.igual(x.recibido, 250, 'Recibió lo justo');
      p.igual(x.vuelto, 0, 'Vuelto 0');
      p.igual(x.por, 'p1', 'Por Mery');
      p.igual(x.estado, 'activo', 'Activa');
      p.cierto(typeof x.id === 'string' && x.id.length > 0, 'Con su id');
    },
  },
  // 10
  {
    nombre: 'Propuesta: el Punto de venta solo escribe en ventas',
    async prueba(p) {
      await abrir(p);
      const antes = {};
      for (const c of COLECCIONES) antes[c] = await p.coleccion(c);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await cobrarJusto(p);
      for (const c of COLECCIONES) {
        const ahora = await p.coleccion(c);
        if (c === 'ventas') p.igual(ahora.length, antes.ventas.length + 1, 'Una venta más');
        else p.igual(ahora, antes[c], `«${c}» no cambió`);
      }
    },
  },
  // 11
  {
    nombre: 'RF-VEN-01: con la caja abierta, la venta cobrada queda en su turno',
    async prueba(p) {
      await abrir(p, { caja: 'abierta' });
      p.igual(await esperadoEnCaja(p), 10000, 'Empieza con S/ 100.00');
      await buscarYTocar(p, 'arroz', ID.arroz);
      await cobrarJusto(p);
      const [v] = await ventas(p);
      p.igual(v.turno, 'tur-1', 'Lleva el turno abierto');
      p.igual(await p.evaluar(() => C.ventasDelTurno('tur-1').map((x) => x.id)), [v.id], 'Sale en C.ventasDelTurno');
      p.igual(await esperadoEnCaja(p), 10480, 'Lo esperado pasa a S/ 104.80');
    },
  },
  // 12
  {
    nombre: 'RF-CAJ-07: con la caja apagada, el Punto de venta no nombra la caja',
    async prueba(p) {
      const palabras = ['caja', 'fondo', 'turno'];
      await abrir(p);
      await noNombra(p, palabras);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      await noNombra(p, palabras);
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      await noNombra(p, palabras);
    },
  },
  // 13
  {
    nombre: 'RF-CAJ-07: con la caja prendida y sin caja abierta, vender pide abrirla primero',
    async prueba(p) {
      await abrir(p, { caja: 'cerrada' });
      await p.ver('Abra la caja para vender');
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-producto]').length), 0, 'No deja armar la venta');
      await p.tocar('Abrir la caja');
      await p.esperar(() => location.hash === '#caja');
      // La abre la Caja (caja.js), con S/ 100.00
      await p.tocar('Abrir la caja');
      await p.escribir('#fondo', '100');
      await p.tocar('Abrir la caja', '.modal__pie');
      await p.ir('#vender');
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await cobrarJusto(p);
      const [v] = await ventas(p);
      const t = await p.evaluar(() => C.turnoAbierto());
      p.igual(t.fondo, 10000, 'Abierta con S/ 100.00');
      p.igual(v.turno, t.id, 'La venta lleva ese turno');
    },
  },
  // 14
  {
    nombre: 'RF-CAJ-07: al prender la caja, la venta siguiente pide abrirla y las de antes siguen sin turno',
    async prueba(p) {
      await abrir(p);
      for (const id of [ID.gaseosa, ID.arroz]) {
        await p.tocar(producto(id));
        await cobrarJusto(p);
      }
      const dos = await ventas(p);
      p.igual(dos.map((v) => v.turno), [null, null], 'Apagada, dos ventas sin turno');
      // El dueño la prende a las 10:00 (RF-REG-01: una fila nueva que rige desde ese momento)
      const reglas = [
        { id: 'reg-1', regla: 'llevar-caja', valor: false, desde: HOY_MS - 60 * DIA, por: 'p1', estado: 'activo' },
        { id: 'reg-2', regla: 'llevar-caja', valor: true, desde: HOY_MS - 1000, por: 'p1', estado: 'activo' },
      ];
      await abrir(p, { caja: 'cerrada', reglas, ventas: dos });
      await p.ver('Abra la caja para vender');
      await p.tocar('Abrir la caja');
      await p.tocar('Abrir la caja');
      await p.escribir('#fondo', '100');
      await p.tocar('Abrir la caja', '.modal__pie');
      await p.ir('#vender');
      await buscarYTocar(p, 'aceite', ID.aceite);
      await cobrarJusto(p);
      const tres = await ventas(p);
      const t = await p.evaluar(() => C.turnoAbierto().id);
      p.igual(tres.length, 3, 'Tres ventas');
      p.igual(tres.find((v) => v.numero === 3).turno, t, 'La tercera lleva turno');
      p.igual(tres.filter((v) => v.numero < 3).map((v) => v.turno), [null, null], 'Las dos primeras siguen sin turno');
    },
  },
  // 15
  {
    nombre: 'RF-VEN-05: con la caja apagada, S/ 50 en efectivo y S/ 70 por Yape cobran la venta sin turno',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await dosMedios(p, ['efectivo', '50'], ['yape', '70']);
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const [v] = await ventas(p);
      p.igual(v.total, 12000, 'S/ 120.00');
      p.igual(v.cobros, [{ medio: 'efectivo', monto: 5000 }, { medio: 'yape', monto: 7000 }], 'Efectivo 5000 y Yape 7000');
      p.igual(v.turno, null, 'Sin turno');
      p.igual(await p.coleccion('turnos'), [], 'Ningún turno cambia');
    },
  },
  // 16
  {
    nombre: 'RF-VEN-05: con la caja abierta, S/ 50 en efectivo y S/ 70 por Yape cobran la venta y solo el efectivo entra a la caja',
    async prueba(p) {
      await abrir(p, { caja: 'abierta' });
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await dosMedios(p, ['efectivo', '50'], ['yape', '70']);
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const [v] = await ventas(p);
      p.igual(v.turno, 'tur-1', 'Con su turno');
      p.igual(await esperadoEnCaja(p), 15000, 'Lo esperado sube S/ 50.00, a S/ 150.00');
    },
  },
  // 17
  {
    nombre: 'RF-VEN-05: con la caja apagada, S/ 200 en efectivo para S/ 120 dan S/ 80 de vuelto',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await p.escribir('#pdv-recibido', '200');
      p.cierto((await p.texto('#pdv-vuelto')).includes('S/ 80.00'), 'La pantalla dice el vuelto');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.cierto((await p.texto('.contenido')).includes('S/ 80.00'), 'Y lo deja a la vista al terminar');
      const [v] = await ventas(p);
      p.igual([v.recibido, v.vuelto, v.cobros, v.turno], [20000, 8000, [{ medio: 'efectivo', monto: 12000 }], null], 'Recibido, vuelto, cobro y turno');
    },
  },
  // 18
  {
    nombre: 'RF-VEN-05: con la caja abierta, S/ 200 en efectivo para S/ 120 dan S/ 80 de vuelto y a la caja entran S/ 120',
    async prueba(p) {
      await abrir(p, { caja: 'abierta' });
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await p.tocar('[data-recibido="20000"]');
      p.cierto((await p.texto('#pdv-vuelto')).includes('S/ 80.00'), 'Vuelto S/ 80.00');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual(await esperadoEnCaja(p), 22000, 'Lo esperado sube S/ 120.00, no S/ 200.00');
    },
  },
  // 19
  {
    nombre: 'RF-VEN-05: si los medios suman menos que el total, la venta no se cierra',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await dosMedios(p, ['efectivo', '50'], ['yape', '50']);
      p.cierto((await p.texto('#pdv-falta')).includes('Faltan S/ 20.00'), 'Dice que faltan S/ 20.00');
      p.cierto(await deshabilitado(p, '#pdv-confirmar'), 'No deja terminar de cobrar');
      await p.evaluar(() => document.querySelector('#pdv-confirmar').click());
      p.igual(await ventas(p), [], '«ventas» no cambia');
    },
  },
  // 20
  {
    nombre: 'RF-VEN-05: al cobrar salen solo los medios prendidos, en el orden del dueño',
    async prueba(p) {
      const orden = () => p.evaluar(() => [...document.querySelectorAll('input[name="pdv-medio"]')].map((x) => x.value));
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      p.igual(await orden(), ['efectivo', 'yape', 'plin'], 'De fábrica: efectivo, Yape y Plin');
      const sinPlin = mediosDeFabrica();
      sinPlin[2].estado = 'inactivo';
      await abrir(p, { medios: sinPlin });
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      p.igual(await orden(), ['efectivo', 'yape'], 'Plin apagado no sale');
      const yapePrimero = mediosDeFabrica();
      yapePrimero[1].orden = 0;
      await abrir(p, { medios: yapePrimero });
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      p.igual(await orden(), ['yape', 'efectivo', 'plin'], 'Yape primero sale primero');
    },
  },
  // 21
  {
    nombre: 'RF-VEN-05: con la caja apagada, un medio que agrega el dueño sale al cobrar y la venta lo guarda sin turno',
    async prueba(p) {
      await abrir(p, { medios: conTarjeta() });
      await buscarYTocar(p, 'aceite', ID.aceite);
      await p.tocar(producto(ID.aceite));
      await p.tocar('#pdv-cobrar');
      const primero = await p.evaluar(() => {
        const b = document.querySelector('input[name="pdv-medio"]');
        return [b.value, b.checked, b.type];
      });
      p.igual(primero, ['tarjeta', true, 'radio'], 'Tarjeta sale primera y elegida, en una píldora');
      p.igual(await p.evaluar(() => !!document.querySelector('#pdv-recibido')), false, 'No pide con cuánto pagan: no cae en la caja');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const [v] = await ventas(p);
      p.igual([v.cobros, v.turno, v.recibido, v.vuelto], [[{ medio: 'tarjeta', monto: 2100 }], null, null, null], 'Tarjeta 2100, sin turno ni vuelto');
    },
  },
  // 22
  {
    nombre: 'RF-CAJ-01: con la caja abierta, lo cobrado con un medio que cae en la cuenta no suma a lo esperado',
    async prueba(p) {
      await abrir(p, { caja: 'abierta', medios: conTarjeta() });
      await buscarYTocar(p, 'aceite', ID.aceite);
      await p.tocar(producto(ID.aceite));
      await cobrarJusto(p);
      const [v] = await ventas(p);
      p.igual([v.cobros, v.turno], [[{ medio: 'tarjeta', monto: 2100 }], 'tur-1'], 'Con tarjeta, en el turno');
      p.igual(await esperadoEnCaja(p), 10000, 'Lo esperado sigue en S/ 100.00');
    },
  },
  // 23
  {
    nombre: 'RF-VEN-05: con Yape y Plin apagados, se cobra en efectivo sin elegir el medio',
    async prueba(p) {
      const medios = mediosDeFabrica();
      medios[1].estado = 'inactivo';
      medios[2].estado = 'inactivo';
      await abrir(p, { medios });
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      p.igual(await p.evaluar(() => document.querySelectorAll('[name="pdv-medio"], #pdv-otro-medio, [data-cobro] select').length), 0, 'Ninguna lista ni botón de medios');
      p.cierto(await p.evaluar(() => !!document.querySelector('#pdv-recibido')), 'Pide con cuánto le pagan');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const [v] = await ventas(p);
      p.igual(v.cobros, [{ medio: 'efectivo', monto: 250 }], 'En efectivo');
    },
  },
  // 24
  {
    nombre: 'Propuesta: lo recibido se acepta en cualquier formato (EX-13)',
    async prueba(p) {
      await abrir(p);
      for (const escrito of ['200', '200,00', '200.00', 'S/ 200']) {
        await buscarYTocar(p, 'balon', ID.gas);
        await p.tocar(producto(ID.gas));
        await p.tocar('#pdv-cobrar');
        await p.escribir('#pdv-recibido', escrito);
        p.cierto((await p.texto('#pdv-vuelto')).includes('S/ 80.00'), `Con «${escrito}», vuelto S/ 80.00`);
        await p.tocar('#pdv-confirmar');
        await p.esperar(() => document.querySelector('#pdv-hecho'));
      }
      const v = await ventas(p);
      p.igual(v.map((x) => [x.recibido, x.vuelto]), [[20000, 8000], [20000, 8000], [20000, 8000], [20000, 8000]], 'Los cuatro dan 20000 y 8000');
    },
  },
  // 25
  {
    nombre: 'RF-CAJ-01: el vuelto se da solo en los medios que caen en la caja',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await dosMedios(p, ['efectivo', '0'], ['yape', '130']);
      const msg = await p.texto('#pdv-falta');
      p.cierto(msg.includes('Pasa el total por S/ 10.00') && msg.includes('El vuelto se da solo en efectivo'), `Lo explica: ${msg}`);
      p.cierto(await deshabilitado(p, '#pdv-confirmar'), 'No deja cobrar más de lo que falta');
      // Con el efectivo renombrado «Contado», sigue dando vuelto: se pregunta por caeEn
      const medios = mediosDeFabrica();
      medios[0].nombre = 'Contado';
      await abrir(p, { medios });
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await p.escribir('#pdv-recibido', '200');
      p.cierto((await p.texto('#pdv-vuelto')).includes('S/ 80.00'), 'Contado da vuelto');
    },
  },
  // 26
  {
    nombre: 'RF-VEN-01: con la caja apagada, descartar una venta armada no guarda nada',
    async prueba(p) {
      await abrir(p);
      for (const [q, id] of [['arroz', ID.arroz], ['gaseosa', ID.gaseosa], ['pan', ID.pan]]) await buscarYTocar(p, q, id);
      p.igual(await lineasEnPantalla(p), 3, 'Tres productos');
      await p.tocar('#pdv-descartar');
      p.igual(await lineasEnPantalla(p), 0, 'Descartada');
      p.igual(await ventas(p), [], '«ventas» no cambia');
      await p.tocar('Deshacer');
      p.igual(await lineasEnPantalla(p), 3, 'Deshacer devuelve los tres');
      p.igual(await ventas(p), [], 'Y tampoco guarda');
    },
  },
  // 27
  {
    nombre: 'RF-VEN-01: con la caja abierta, descartar una venta armada no toca la caja',
    async prueba(p) {
      await abrir(p, { caja: 'abierta' });
      for (const [q, id] of [['arroz', ID.arroz], ['gaseosa', ID.gaseosa], ['pan', ID.pan]]) await buscarYTocar(p, q, id);
      await p.tocar('#pdv-descartar');
      p.igual(await ventas(p), [], '«ventas» no cambia');
      p.igual(await esperadoEnCaja(p), 10000, 'Lo esperado sigue en S/ 100.00');
    },
  },
  // 28
  {
    nombre: 'RF-VEN-01: un doble toque al cobrar guarda una sola venta',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      await p.evaluar(() => {
        const b = document.querySelector('#pdv-confirmar');
        b.click();
        b.click();
      });
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const v = await ventas(p);
      p.igual(v.length, 1, 'Una sola fila nueva');
      p.igual(v[0].numero, 1, 'Con un solo número');
    },
  },
  // 29
  {
    nombre: 'RF-VEN-01: si guardar falla, no queda nada y la venta armada sigue en pantalla',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.evaluar(() => {
        const guardar = C.guardar;
        C.guardar = function () {
          C.guardar = guardar;
          throw new Error('El navegador no dejó guardar');
        };
      });
      await p.tocar('#pdv-cobrar');
      await p.tocar('#pdv-confirmar');
      await p.ver('No se pudo guardar la venta');
      // Qué hacer, con el nombre del botón que se tiene delante (EX-04, EX-22). Hasta la revisión independiente del
      // 11-dic-2026 (B1) pedía «toque «Cobrar» otra vez», y en pantalla está «Confirmar cobro de S/ 2.50»
      await p.ver('toque «Confirmar cobro» otra vez');
      p.cierto((await p.texto('#pdv-confirmar')).startsWith('Confirmar cobro'), 'El botón a la vista se llama como dice el aviso');
      p.igual(await ventas(p), [], '«ventas» no cambia');
      p.igual(await lineasEnPantalla(p), 1, 'La venta sigue armada');
      // Repetir no hace daño: ahora sí se guarda
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual((await ventas(p)).length, 1, 'Al repetir, una venta');
    },
  },
  // 30
  {
    nombre: 'RF-REP-01: cada línea guarda el nombre, el precio y el costo del producto al vender',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'arroz', ID.arroz);
      await buscarYTocar(p, 'fresca', ID.fresca);
      await cobrarJusto(p);
      const vendidas = await ventas(p);
      p.igual(vendidas[0].lineas.map((l) => [l.nombre, l.precio, l.costo]), [['Arroz 1 kg', 480, 390], ['Leche fresca 1 L', 550, null]], 'Costo 390 y null');
      // Después el arroz pasa a S/ 5.00 con costo S/ 4.10
      const prods = productos();
      Object.assign(prods[0], { precio: 500, costo: 410 });
      await abrir(p, { prods, ventas: vendidas });
      const [v] = await ventas(p);
      p.igual([v.lineas[0].precio, v.lineas[0].costo], [480, 390], 'La línea sigue en S/ 4.80 y 390');
    },
  },
  // 31
  {
    nombre: 'RF-VEN-08: una venta cobrada no se vuelve a abrir desde el Punto de venta',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await cobrarJusto(p);
      p.igual(await lineasEnPantalla(p), 0, 'La venta siguiente empieza vacía');
      await noNombra(p, ['editar', 'reabrir', 'cambiar la venta', 'corregir']);
      // Desde el 11-dic-2026 (pedido de la persona: la venta cobrada como la del ERP) lo cobrado lleva «Nueva venta»,
      // que empieza otra y no abre la cobrada; hasta ese día no llevaba ningún botón
      p.igual(await p.evaluar(() => [...document.querySelectorAll('#pdv-hecho ~ button, #pdv-venta button, #pdv-venta a')].map((b) => b.id)), ['pdv-nueva'], 'Nada para reabrirla: solo «Nueva venta»');
    },
  },
  // 32
  {
    nombre: 'RF-TRI-03: al cobrar no aparece ningún botón para imprimir, compartir ni enviar',
    async prueba(p) {
      await abrir(p);
      p.igual(await p.evaluar(() => C.tiene('entregar')), false, 'Sin RUC no se entrega nada');
      await p.evaluar(() => {
        window.__entrego = [];
        window.print = () => window.__entrego.push('print');
        if (navigator.share) navigator.share = () => window.__entrego.push('share');
      });
      await noNombra(p, ENTREGAR);
      await noOfrece(p, ENTREGAR);
      // La revisión independiente del 11-dic-2026 (B7): un botón de solo ícono no tiene texto, y se nombra por su
      // aria-label o su title. La prueba lo mira también: primero se comprueba que encontraría uno puesto a propósito
      p.cierto(await ofreceUnoDePrueba(p), 'Encuentra un botón de solo ícono con aria-label «Compartir»');
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      await noNombra(p, ENTREGAR);
      await noOfrece(p, ENTREGAR);
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      await noNombra(p, ENTREGAR);
      await noOfrece(p, ENTREGAR);
      p.igual(await p.evaluar(() => window.__entrego), [], 'Nada llamó a imprimir ni a compartir');
    },
  },
  // 33
  {
    nombre: 'Propuesta: con la caja apagada, una venta simple toma 3 toques (EX-09)',
    async prueba(p) {
      await abrir(p);
      await p.escribir('#pdv-buscar', 'gaseosa');
      await p.evaluar(() => {
        window.__toques = [];
        document.addEventListener('click', () => { window.__t0 = performance.now(); }, true);
        window.addEventListener('click', () => window.__toques.push(performance.now() - window.__t0));
      });
      await p.tocar(producto(ID.gaseosa));
      await p.tocar('#pdv-cobrar');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const toques = await p.evaluar(() => window.__toques);
      p.igual(toques.length, 3, '3 toques');
      p.cierto(toques.every((ms) => ms <= 200), `Cada toque responde en 200 ms o menos: ${toques.map(Math.round).join(', ')} ms`);
      p.igual((await ventas(p)).length, 1, 'La venta quedó guardada');
    },
  },
  // 34
  {
    nombre: 'Propuesta: con la caja abierta, una venta simple toma 3 toques (EX-09)',
    async prueba(p) {
      await abrir(p, { caja: 'abierta' });
      await p.escribir('#pdv-buscar', 'gaseosa');
      await p.evaluar(() => {
        window.__toques = 0;
        document.addEventListener('click', () => window.__toques++, true);
      });
      await p.tocar(producto(ID.gaseosa));
      await p.tocar('#pdv-cobrar');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual(await p.evaluar(() => window.__toques), 3, '3 toques');
      const [v] = await ventas(p);
      p.igual(v.turno, 'tur-1', 'En el turno');
    },
  },
  // 35
  {
    nombre: 'Propuesta: sin productos, el Punto de venta enseña a crear el primero (EX-14)',
    async prueba(p) {
      await abrir(p, { prods: [] });
      await p.ver('Todavía no tiene productos para vender');
      await p.ver('Aquí cobra lo que vende');
      await p.tocar('Agregar productos');
      await p.esperar(() => location.hash === '#productos');
    },
  },
  // 36
  {
    nombre: 'Propuesta: el Punto de venta no habla de stock',
    async prueba(p) {
      await abrir(p, { caja: 'abierta' });
      await noNombra(p, STOCK);
      await buscarYTocar(p, 'arroz', ID.arroz);
      await p.tocar(producto(ID.arroz));
      await noNombra(p, STOCK);
      await p.tocar('#pdv-cobrar');
      await noNombra(p, STOCK);
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      await noNombra(p, STOCK);
    },
  },
  // 37
  {
    nombre: 'Propuesta: pdv.js no pregunta por el régimen, el plan ni el nombre de un medio',
    async prueba(p) {
      // Los medios de fábrica: «Tarjeta» es solo de estas pruebas, y «tarjeta» es también una clase del catálogo
      await abrir(p);
      const nombres = await p.evaluar(() => [
        ...Object.entries(D.regimenes).flatMap(([id, r]) => [id, r.nombre]),
        ...Object.entries(D.planes).flatMap(([id, x]) => [id, x.nombre]),
        ...C.lista('medios', { todas: true }).flatMap((m) => [m.id, m.nombre]),
      ]);
      const fuente = readFileSync(path.join(AQUI, '..', 'pdv.js'), 'utf8').toLowerCase();
      for (const n of nombres) {
        const x = String(n).toLowerCase();
        p.cierto(!new RegExp(`(^|[^a-záéíóúñ-])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-záéíóúñ-])`).test(fuente), `pdv.js nombra «${n}»`);
      }
      for (const debe of ["C.tiene('entregar')", "C.regla('llevar-caja')", 'C.medios()', 'caeEn']) {
        p.cierto(fuente.includes(debe.toLowerCase()), `pdv.js pregunta con ${debe}`);
      }
    },
  },
  // Propuestas de la maqueta, fuera de la lista
  {
    nombre: 'Propuesta: si la caja se cierra con una venta armada, la venta sigue intacta hasta abrir otra y cobrarla',
    async prueba(p) {
      await abrir(p, { caja: 'abierta' });
      await buscarYTocar(p, 'arroz', ID.arroz);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      // La cierra la Caja (caja.js), contando los S/ 100.00 del fondo
      await p.ir('#caja');
      await p.tocar('Cerrar la caja');
      await p.escribir('#contado', '100');
      await p.tocar('Ver la cuenta');
      await p.tocar('Cerrar la caja', '.modal__pie');
      await p.esperar(() => !C.turnoAbierto());
      await p.ir('#vender');
      await p.ver('Abra la caja para vender');
      await p.ver('Su venta sigue armada');
      await p.tocar('Abrir la caja');
      await p.esperar(() => location.hash === '#caja');
      p.igual(await ventas(p), [], 'No se guardó nada');
      await p.tocar('Abrir la caja');
      await p.escribir('#fondo', '100');
      await p.tocar('Abrir la caja', '.modal__pie');
      await p.ir('#vender');
      p.igual(await lineasEnPantalla(p), 2, 'La venta sigue armada');
      await cobrarJusto(p);
      const [v] = await ventas(p);
      const t = await p.evaluar(() => C.turnoAbierto().id);
      p.cierto(t !== 'tur-1', 'Es otra caja');
      p.igual(v.turno, t, 'La venta cae en la caja nueva');
    },
  },
  {
    nombre: 'Propuesta: «Lo que más vende» va primero, y después las categorías que tienen productos',
    async prueba(p) {
      const venta = (n, id, cantidad, dias) => ({
        id: `ven-${n}`, numero: n, fecha: HOY_MS - dias * DIA, turno: null,
        lineas: [{ producto: id, nombre: 'x', cantidad, precio: 100, costo: null }],
        total: 100 * cantidad, cobros: [{ medio: 'efectivo', monto: 100 * cantidad }], recibido: 100 * cantidad, vuelto: 0, por: 'p1', estado: 'activo',
      });
      await abrir(p, { ventas: [venta(1, ID.pan, 30, 1), venta(2, ID.huevo, 12, 2), venta(3, ID.gas, 50, 45)] });
      const fichas = await p.evaluar(() => [...document.querySelectorAll('[data-categoria]')].map((x) => x.textContent.trim()));
      p.igual(fichas[0], 'Lo que más vende', 'Primero lo que más vende');
      p.igual(fichas.slice(1), ['Abarrotes', 'Bebidas', 'Lácteos', 'Panadería', 'Gas'], 'Después las categorías, las de fábrica en su orden');
      const primeros = await p.evaluar(() => [...document.querySelectorAll('[data-producto]')].slice(0, 2).map((x) => x.dataset.producto));
      p.igual(primeros, [ID.pan, ID.huevo], 'Lo de los últimos 30 días, de más a menos');
    },
  },
  {
    nombre: 'Propuesta: al cobrar en efectivo propone lo justo y los montos redondos de los billetes del país',
    async prueba(p) {
      const redondos = () => p.evaluar(() => [...document.querySelectorAll('[data-recibido]')].map((x) => x.textContent.trim()));
      await abrir(p);
      await buscarYTocar(p, 'pan', ID.pan);
      for (let i = 0; i < 4; i++) await p.tocar(producto(ID.pan));
      await buscarYTocar(p, 'arroz', ID.arroz);
      await p.tocar('#pdv-cobrar');
      // Lo justo y los tres billetes que lo cubren solos, de menor a mayor (la revisión del 10-dic: antes daba 7.00)
      p.igual(await redondos(), ['S/ 6.30', 'S/ 10.00', 'S/ 20.00', 'S/ 50.00'], 'Para S/ 6.30');
      await p.tocar('[data-recibido="1000"]');
      p.cierto((await p.texto('#pdv-vuelto')).includes('S/ 3.70'), 'Con S/ 10.00, vuelto S/ 3.70');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const [v] = await ventas(p);
      p.igual([v.recibido, v.vuelto], [1000, 370], 'Recibido y vuelto');
      // Arma una venta, abre el cobro, lee los montos y la descarta
      const montosPara = async (pares) => {
        for (const [q, id, n] of pares) {
          await buscarYTocar(p, q, id);
          for (let i = 1; i < n; i++) await p.tocar(producto(id));
        }
        await p.tocar('#pdv-cobrar');
        const r = await redondos();
        await p.tocar('[data-cerrar]', '.modal');
        await p.tocar('#pdv-descartar');
        return r;
      };
      p.igual(await montosPara([['gaseosa', ID.gaseosa, 1], ['pan', ID.pan, 1]]), ['S/ 2.80', 'S/ 5.00', 'S/ 10.00', 'S/ 20.00'], 'Para S/ 2.80, de la moneda de S/ 5 al billete de S/ 20');
      p.igual(await montosPara([['pan', ID.pan, 1]]), ['S/ 0.30', 'S/ 0.50', 'S/ 1.00', 'S/ 2.00'], 'Para S/ 0.30, las monedas que lo cubren');
      // Si los billetes solos no llegan a tres montos: lo que se junta con dos o tres billetes iguales
      p.igual(await montosPara([['balon', ID.gas, 2]]), ['S/ 120.00', 'S/ 150.00', 'S/ 200.00'], 'Para S/ 120.00');
      p.igual(await montosPara([['balon', ID.gas, 5]]), ['S/ 300.00', 'S/ 400.00'], 'Para S/ 300.00');
      // Los billetes son un dato del país, nunca del código: si cambian, cambian los montos
      await p.evaluar(() => {
        D.paises[D.negocio.pais].billetes = [10000, 2000, 1000, 500];
      });
      p.igual(await montosPara([['pan', ID.pan, 5], ['arroz', ID.arroz, 1]]), ['S/ 6.30', 'S/ 10.00', 'S/ 20.00', 'S/ 100.00'], 'Con otros billetes, otros montos');
    },
  },
  {
    nombre: 'Propuesta: los medios son píldoras de 48 con radios nativos, y con más de seis se eligen de una lista (EX-08)',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      const alto = await p.evaluar(() => Math.min(...[...document.querySelectorAll('.pildora')].map((x) => x.getBoundingClientRect().height)));
      p.cierto(alto >= 48, `Cada píldora mide 48 de alto o más: ${alto}`);
      await p.tocar('Yape', '.modal');
      p.igual(await p.evaluar(() => document.querySelector('input[name="pdv-medio"]:checked').value), 'yape', 'Yape elegido');
      p.igual(await p.evaluar(() => !!document.querySelector('#pdv-recibido')), false, 'Por Yape no se pregunta con cuánto pagan');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const [v] = await ventas(p);
      p.igual([v.cobros, v.recibido, v.vuelto], [[{ medio: 'yape', monto: 250 }], null, null], 'Cobrada por Yape');
      // Siete medios prendidos: una lista
      const otro = (id, nombre, orden) => ({ id, nombre, caeEn: 'cuenta', seApaga: true, orden, por: 'p1', estado: 'activo' });
      const siete = [...conTarjeta(), otro('cuenta', 'Depósito', 9), otro('vale', 'Vale', 10), otro('credito', 'Crédito de la casa', 11)];
      await abrir(p, { medios: siete });
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      p.igual(await p.evaluar(() => [document.querySelectorAll('.pildora').length, document.querySelector('select[name="pdv-medio"]').options.length]), [0, 7], 'Una lista con los siete');
      await p.evaluar(() => {
        const s = document.querySelector('select[name="pdv-medio"]');
        s.value = 'cuenta';
        s.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual((await ventas(p))[0].cobros, [{ medio: 'cuenta', monto: 250 }], 'Cobrada por Depósito');
    },
  },
  {
    nombre: 'Propuesta: un solo botón lleno, ninguna cifra más grande que el título y nada de solo borde ni fondo detrás de una palabra',
    async prueba(p) {
      const revisar = (donde) =>
        p.evaluar((d) => {
          const app = document.querySelector('.contenido');
          const capa = document.querySelector('.modal') || app;
          const h1 = parseFloat(getComputedStyle(app.querySelector('h1')).fontSize);
          const cifras = [...document.querySelectorAll('.cifra__valor')].map((x) => parseFloat(getComputedStyle(x).fontSize));
          return {
            d,
            llenos: [...capa.querySelectorAll('.btn-1')].filter((b) => b.getClientRects().length > 0).length,
            cifraMayor: cifras.some((t) => t > h1),
            soloBorde: document.querySelectorAll('.contenido .btn-3, .modal .btn-3').length,
            fondos: document.querySelectorAll('.contenido .insignia, .contenido .aviso, .modal .insignia, .modal .aviso').length,
          };
        }, donde);
      await abrir(p, { caja: 'abierta' });
      await buscarYTocar(p, 'balon', ID.gas);
      for (const r of [await revisar('armada')]) p.igual(r, { d: 'armada', llenos: 1, cifraMayor: false, soloBorde: 0, fondos: 0 }, 'Venta armada');
      await p.tocar('#pdv-cobrar');
      await p.escribir('#pdv-recibido', '100');
      p.igual(await revisar('cobro'), { d: 'cobro', llenos: 1, cifraMayor: false, soloBorde: 0, fondos: 0 }, 'Cobro');
      // Desde el 11-dic-2026 (pedido de la persona: el cobro como el del ERP) el botón dice «Confirmar cobro de S/ X»,
      // como en el ERP, y el total ya no va en el título: sigue sin repetirse. Hasta ese día el botón decía «Cobrar»
      // y el total iba en el título
      p.igual([await p.texto('#pdv-confirmar'), await p.texto('.modal__cabeza h2')], ['Confirmar cobro de S/ 60.00', 'Cobrar'], 'El total no se repite: va en el botón y no en el título');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      // Desde el 11-dic-2026 (mismo pedido) lo cobrado lleva «Nueva venta», el botón principal; hasta ese día, ninguno
      p.igual(await revisar('cobrada'), { d: 'cobrada', llenos: 1, cifraMayor: false, soloBorde: 0, fondos: 0 }, 'Cobrada, con «Nueva venta» como único botón lleno');
    },
  },
  // Pedido de la persona del 11-dic-2026: el Punto de venta como el del ERP. En el celular la barra de abajo está
  // siempre, también con la venta vacía: «La venta (0)» y «Cobrar S/ 0.00», sin poder tocarse. Hasta ese día
  // aparecía con el primer producto, y aparecer encima de lo que se tocaba era el problema abierto.
  {
    nombre: 'Propuesta: en el celular, la barra de abajo con «La venta» y «Cobrar» con el total queda sobre el menú, también con la venta vacía (EX-09)',
    async prueba(p) {
      const estado = () =>
        p.evaluar(() => {
          const pie = document.querySelector('#pdv-pie');
          const menu = document.querySelector('.barra');
          const visto = (s) => { const x = document.querySelector(s); return !!x && x.getClientRects().length > 0; };
          const r = pie.getBoundingClientRect();
          const m = menu.getBoundingClientRect();
          return {
            pie: !pie.hidden && r.height > 0,
            // Se ve entera y termina sobre el menú, a lo más a la distancia del margen de la pantalla
            sobreElMenu: r.top >= 0 && r.bottom <= m.top && m.top - r.bottom <= parseFloat(getComputedStyle(document.querySelector('.contenido')).paddingBottom) + 1,
            llenos: [...document.querySelectorAll('.contenido .btn-1')].filter((b) => b.getClientRects().length > 0).length,
            tarjeta: visto('#pdv-cobrar') || visto('#pdv-total'),
          };
        });
      const bajar = (donde) =>
        p.evaluar((d) => {
          const c = document.querySelector('.contenido');
          c.scrollTop = d === 'fin' ? c.scrollHeight : 0;
          return true;
        }, donde);
      // Veinte bebidas más, y la lista en Bebidas: en el celular la venta ya no va arriba de la lista (se abre con
      // «Ver la venta»), y la página tiene que seguir siendo más larga que dos pantallas para probar que la barra
      // queda pegada
      const mas = Array.from({ length: 20 }, (_, i) => ({ ...productos()[6], id: `pro-mas-${i}`, nombre: `Jugo ${i + 1}`, codigo: null }));
      await abrir(p, { prods: [...productos(), ...mas] });
      await p.ancho(375);
      p.igual(await estado(), { pie: true, sobreElMenu: true, llenos: 1, tarjeta: false }, 'Sin productos en la venta, la barra ya está sobre el menú');
      p.igual(
        await p.evaluar(() => ['#pdv-ver-venta', '#pdv-cobrar-pie'].map((s) => [window.__pruebas.norma(document.querySelector(s).innerText), document.querySelector(s).disabled])),
        [['La venta (0)', true], ['Cobrar S/ 0.00', true]],
        'Vacía, dice «La venta (0)» y «Cobrar S/ 0.00», y no se pueden tocar',
      );
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.escribir('#pdv-buscar', '');
      await p.tocar('[data-categoria="Bebidas"]');
      await bajar('fin');
      await p.esperar(() => !document.querySelector('#pdv-pie').hidden);
      p.igual(await estado(), { pie: true, sobreElMenu: true, llenos: 1, tarjeta: false }, 'Al final de la lista, la barra queda sobre el menú');
      await bajar('inicio');
      // Arriba, la lista sigue mucho más abajo: si la barra se ve sobre el menú, es porque quedó pegada
      p.cierto(await p.evaluar(() => document.querySelector('.contenido').scrollHeight > 2 * document.querySelector('.contenido').clientHeight), 'La lista es más larga que la pantalla');
      p.igual(await estado(), { pie: true, sobreElMenu: true, llenos: 1, tarjeta: false }, 'Arriba, la barra queda pegada sobre el menú');
      p.cierto((await p.texto('#pdv-pie')).includes('S/ 2.50'), 'Dice el total');
      p.igual(await p.texto('#pdv-ver-venta'), 'La venta (1)', 'Y cuántos lleva');
      await p.tocar('#pdv-cobrar-pie');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual((await ventas(p)).length, 1, 'Cobrada desde la barra');
      // Lo cobrado toma el lugar de la barra hasta el producto siguiente (pdv 46)
      p.igual((await estado()).pie, false, 'Cobrada, lo cobrado queda en el lugar de la barra');
      // En la computadora no hay barra: el total y «Cobrar» van en la tarjeta de la venta
      await p.tocar(producto(ID.gaseosa));
      await p.ancho(1280);
      await p.esperar(() => document.querySelector('#pdv-pie').hidden);
      const comp = await estado();
      p.igual([comp.pie, comp.llenos, comp.tarjeta], [false, 1, true], 'En la computadora, sin barra');
    },
  },
  {
    nombre: 'Propuesta: el lector, Enter y Enter: con el buscador vacío, Enter abre el cobro con el cursor en «¿Con cuánto le pagan?», que muestra lo justo, y Enter lo confirma con lo que se ve',
    async prueba(p) {
      await abrir(p);
      await p.escribir('#pdv-buscar', '2000000000042');
      await p.tecla('Enter');
      await p.tecla('Enter');
      await p.esperar(() => document.querySelector('#pdv-confirmar'));
      /* Revisión independiente del 11-dic-2026 (A1): el cobro se abría con el foco en el medio de pago, y Enter ahí
         cobraba sin que nadie viera el monto. Hasta ese día esta prueba pedía solo que el tercer Enter cobrara; ahora
         pide además que, antes, el cursor esté en lo recibido, a la vista, con lo justo escrito. */
      p.igual(await p.evaluar(() => [document.activeElement.id, document.activeElement.value.replace(/\s/g, ' ')]), ['pdv-recibido', 'S/ 2.50'], 'El cursor está en lo recibido, con lo justo');
      p.cierto(await aLaVista(p, '#pdv-recibido'), 'Y se ve sin desplazar');
      await p.tecla('Enter');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const v = await ventas(p);
      p.igual(v.length, 1, 'Cobrada sin tocar la pantalla');
      p.igual([v[0].total, v[0].recibido, v[0].vuelto], [250, 250, 0], 'Con el monto que se veía: S/ 2.50, sin vuelto');
    },
  },
  {
    nombre: 'Propuesta: con los datos de ejemplo se vende, y en el celular nada se sale de la pantalla',
    async prueba(p) {
      await p.abrir('#vender', { hoy: HOY });
      const antes = await ventas(p);
      await p.capturar('pdv-inicio');
      await p.tocar('[data-producto]');
      await p.tocar('[data-producto]:nth-child(2)');
      await p.capturar('pdv-armada');
      await p.tocar('#pdv-cobrar');
      await p.capturar('pdv-cobro');
      await p.tocar('#pdv-otro-medio');
      await p.capturar('pdv-cobro-dos-medios');
      await p.tocar('#pdv-un-medio');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      await p.capturar('pdv-cobrada');
      const despues = await ventas(p);
      p.igual(despues.length, antes.length + 1, 'Una venta más');
      const nueva = despues.find((v) => !antes.some((a) => a.id === v.id));
      p.igual(nueva.numero, Math.max(...antes.map((v) => v.numero)) + 1, 'El número sigue al último');
      await p.ancho(375);
      await buscarYTocar(p, 'a', await p.evaluar(() => document.querySelector('[data-producto]').dataset.producto));
      const desborde = await p.evaluar(() => {
        const c = document.querySelector('.contenido');
        return c.scrollWidth - c.clientWidth;
      });
      p.cierto(desborde <= 0, `Nada se sale a los costados (${desborde} px)`);
      await p.capturar('pdv-barra-celular');
      await p.tocar('#pdv-cobrar-pie');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
    },
  },
  // Lo que encontró la revisión independiente del 10-dic, con la maqueta del ERP como referencia de diseño
  {
    nombre: 'RF-VEN-05: en el celular, S/ 200 en efectivo para S/ 120 dejan a la vista, sin desplazar, el vuelto de S/ 80 como la cifra grande',
    async prueba(p) {
      const mirar = () =>
        p.evaluar(() => {
          const t = document.querySelector('.tarjeta:has(#pdv-hecho)');
          const valor = t.querySelector('.cifra__valor');
          const tam = (x) => parseFloat(getComputedStyle(x).fontSize);
          return {
            cifras: [...t.querySelectorAll('.cifra')].map((c) => [c.querySelector('.cifra__etiqueta').textContent.trim(), c.querySelector('.cifra__valor').textContent.trim()]),
            grande: [...t.querySelectorAll('.desglose .monto, h2')].every((x) => tam(valor) > tam(x)),
            noPasaElTitulo: tam(valor) <= tam(document.querySelector('.contenido h1')),
          };
        });
      await abrir(p);
      await p.ancho(375);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.escribir('#pdv-buscar', '');
      // Quien cobra bajó hasta el final de la lista y cobra desde la barra de abajo
      await p.evaluar(() => {
        const c = document.querySelector('.contenido');
        c.scrollTop = c.scrollHeight;
        return true;
      });
      await p.tocar('#pdv-cobrar-pie');
      await p.tocar('[data-recibido="20000"]');
      await p.capturar('pdv-vuelto-cobro');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.cierto(await aLaVista(p, '.tarjeta:has(#pdv-hecho)'), 'En el celular, lo cobrado se ve entero sin desplazar');
      // Desde el 11-dic-2026 (pedido de la persona: la venta cobrada como la del ERP) la cifra dice «Entregue S/ 80.00
      // de vuelto»: su etiqueta es «Entregue»; hasta ese día era «Vuelto»
      p.igual(await mirar(), { cifras: [['Entregue', 'S/ 80.00']], grande: true, noPasaElTitulo: true }, 'En el celular, el vuelto es la cifra grande');
      await p.capturar('pdv-vuelto-cobrada');
      await p.ancho(1280);
      p.cierto(await aLaVista(p, '.tarjeta:has(#pdv-hecho)'), 'En la computadora, también');
      p.igual(await mirar(), { cifras: [['Entregue', 'S/ 80.00']], grande: true, noPasaElTitulo: true }, 'En la computadora, el vuelto es la cifra grande');
      // Tocar el producto siguiente empieza otra venta: lo cobrado se va
      await p.ancho(375);
      await p.tocar(producto(ID.gaseosa));
      p.igual(await p.evaluar(() => !!document.querySelector('#pdv-hecho')), false, 'Con la venta siguiente, lo cobrado se va');
    },
  },
  {
    nombre: 'Propuesta: la venta cobrada muestra una sola cifra, el vuelto o lo cobrado, y lo demás en un desglose (EX-21)',
    async prueba(p) {
      const tarjeta = () =>
        p.evaluar(() => {
          const t = document.querySelector('.tarjeta:has(#pdv-hecho)');
          return {
            cifras: [...t.querySelectorAll('.cifra')].map((c) => [c.querySelector('.cifra__etiqueta').textContent.trim(), c.querySelector('.cifra__valor').textContent.trim()]),
            desglose: [...t.querySelectorAll('.desglose__fila')].map((f) => [...f.children].map((x) => x.textContent.trim())),
            montos: (t.innerText.match(/S\/\s/g) || []).length,
          };
        });
      await abrir(p);
      // En efectivo, con vuelto
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await p.escribir('#pdv-recibido', '200');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      // La etiqueta del vuelto es «Entregue» desde el 11-dic-2026 (pedido de la persona: «Entregue S/ X de vuelto», como
      // en el ERP); hasta ese día, «Vuelto»
      p.igual(await tarjeta(), { cifras: [['Entregue', 'S/ 80.00']], desglose: [['Total', 'S/ 120.00'], ['Recibido', 'S/ 200.00']], montos: 3 }, 'El vuelto, y el total y lo recibido en el desglose');
      // Con dos medios: lo que entró por cada uno va en el desglose
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await dosMedios(p, ['efectivo', '50'], ['yape', '70']);
      await p.escribir('#pdv-recibido', '100');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual(
        await tarjeta(),
        { cifras: [['Entregue', 'S/ 50.00']], desglose: [['Total', 'S/ 120.00'], ['Yape', 'S/ 70.00'], ['Recibido en efectivo', 'S/ 100.00']], montos: 4 },
        'Con dos medios',
      );
      // Por Yape no hay vuelto: una sola cifra, lo cobrado, y ningún otro monto
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      await p.tocar('Yape', '.modal');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual(await tarjeta(), { cifras: [['Cobrado', 'S/ 2.50']], desglose: [], montos: 1 }, 'Por Yape, solo lo cobrado');
      p.cierto((await p.texto('#pdv-venta')).includes('Con Yape'), 'Y dice con qué se cobró');
    },
  },
  // Pedido de la persona del 11-dic-2026: los productos en cuadros, como en el Punto de venta del ERP, y ya no en
  // filas. Hasta ese día se pedían cinco filas enteras a la vista en el celular; un cuadro es más alto que una fila,
  // y ahora se piden dos columnas, la primera hilera entera sobre la barra de abajo y la segunda asomando, como en
  // el ERP. En la computadora, las categorías también van en una sola fila que se desliza.
  {
    nombre: 'Propuesta: los productos van en cuadros, dos por hilera en el celular, sin «La venta» vacía y con las categorías en una sola fila que se desliza',
    async prueba(p) {
      const mirar = () =>
        p.evaluar(() => {
          const visto = (el) => !!el && el.getClientRects().length > 0;
          const c = document.querySelector('.contenido');
          const arriba = c.getBoundingClientRect().top;
          // Lo que se ve: hasta la barra de abajo del Punto de venta, o hasta el menú si no está
          const tapa = [document.querySelector('#pdv-pie'), document.querySelector('.barra')].find(visto);
          const fondo = tapa ? tapa.getBoundingClientRect().top : c.getBoundingClientRect().bottom;
          const fila = document.querySelector('#pdv-categorias');
          const fichas = [...fila.querySelectorAll('[data-categoria]')];
          const cuadros = [...document.querySelectorAll('[data-producto]')].map((x) => x.getBoundingClientRect());
          return {
            venta: visto(document.querySelector('#pdv-venta')),
            renglones: new Set(fichas.map((f) => Math.round(f.getBoundingClientRect().top))).size,
            seDesliza: fila.scrollWidth > fila.clientWidth && ['auto', 'scroll'].includes(getComputedStyle(fila).overflowX),
            columnas: new Set(cuadros.map((r) => Math.round(r.left))).size,
            enteros: cuadros.filter((r) => r.top >= arriba && r.bottom <= fondo).length,
            asoman: cuadros.filter((r) => r.top < fondo && r.bottom > arriba).length,
            desborde: c.scrollWidth - c.clientWidth,
          };
        });
      await abrir(p);
      await p.ancho(375);
      await p.capturar('pdv-celular-inicio');
      const cel = await mirar();
      p.igual(cel.venta, false, 'Sin productos, «La venta» no se ve: la barra de abajo dice el total');
      p.igual(cel.renglones, 1, 'Las categorías van en un solo renglón');
      p.cierto(cel.seDesliza, 'Y la fila se desliza hacia el lado');
      p.igual(cel.columnas, 2, 'Los productos van de dos en dos');
      p.cierto(cel.enteros >= 2, `La primera hilera se ve entera, sobre la barra: ${cel.enteros} enteros`);
      p.cierto(cel.asoman >= 4, `Y la segunda asoma: ${cel.asoman} a la vista`);
      p.cierto(cel.desborde <= 0, `La fila no saca nada de la pantalla (${cel.desborde} px)`);
      // La última categoría se alcanza deslizando la fila, y se elige
      await p.tocar('[data-categoria="Gas"]');
      p.igual(await p.evaluar(() => [...document.querySelectorAll('[data-producto]')].map((x) => x.dataset.producto)), [ID.gas], 'Gas muestra el balón');
      // La fila no vuelve al principio: la elegida sigue a la vista, y con el foco si se eligió con el teclado
      p.cierto(
        await p.evaluar(() => {
          const f = document.querySelector('#pdv-categorias').getBoundingClientRect();
          const r = document.querySelector('[data-categoria="Gas"]').getBoundingClientRect();
          return r.left >= f.left - 0.5 && r.right <= f.right + 0.5;
        }),
        'Gas, elegida, sigue a la vista en su fila',
      );
      await p.evaluar(() => {
        document.querySelector('[data-categoria="Bebidas"]').focus();
        return true;
      });
      await p.tecla('Enter');
      p.igual(await p.evaluar(() => document.activeElement.dataset.categoria), 'Bebidas', 'Con el teclado, el foco queda en la elegida');
      // En la computadora, «La venta» vacía sí se ve, a la derecha de los productos; los cuadros van de tres o más por
      // hilera, y las categorías siguen en una sola fila
      await p.ancho(1280);
      const compu = await p.evaluar(() => {
        const venta = document.querySelector('#pdv-venta').getBoundingClientRect();
        const lista = document.querySelector('#pdv-lista');
        const productos = lista.getBoundingClientRect();
        const fichas = [...document.querySelectorAll('#pdv-categorias [data-categoria]')];
        return {
          venta: venta.height > 0,
          derecha: venta.left >= productos.right,
          // Las columnas de la rejilla, aunque la categoría elegida (Bebidas) tenga solo dos productos
          columnas: getComputedStyle(lista).gridTemplateColumns.split(' ').length >= 3,
          renglones: new Set(fichas.map((f) => Math.round(f.getBoundingClientRect().top))).size,
        };
      });
      p.igual(compu, { venta: true, derecha: true, columnas: true, renglones: 1 }, 'En la computadora');
    },
  },
  {
    nombre: 'Propuesta: en el celular, tocar un producto no mueve la lista, y la venta se ve, se cambia y se cobra desde «Ver la venta» (EX-09)',
    async prueba(p) {
      // Dónde está un producto en la página, sin contar cuánto se desplazó
      const lugar = (id) => p.evaluar((s) => document.querySelector(s).getBoundingClientRect().top - document.querySelector('.pagina').getBoundingClientRect().top, producto(id));
      const visto = (sel) => p.evaluar((s) => { const x = document.querySelector(s); return !!x && x.getClientRects().length > 0; }, sel);
      const llenos = () => p.evaluar(() => [...document.querySelectorAll('.contenido .btn-1')].filter((b) => b.getClientRects().length > 0).length);
      await abrir(p);
      await p.ancho(375);
      const antes = await lugar(ID.huevo);
      await p.tocar(producto(ID.aceite));
      p.igual(await lugar(ID.huevo), antes, 'El primer producto no mueve la lista');
      await p.tocar(producto(ID.agua));
      p.igual(await lugar(ID.huevo), antes, 'El segundo tampoco');
      p.cierto((await p.texto('#pdv-pie')).includes('S/ 12.00'), 'La barra de abajo dice el total');
      // «Ver la venta»: la venta ocupa la pantalla, con su total y su «Cobrar»
      await p.tocar('#pdv-ver-venta');
      p.igual([await visto('#pdv-venta'), await visto('#pdv-lista'), await visto('#pdv-pie'), await visto('#pdv-total'), await llenos()], [true, false, false, true, 1], 'La venta, sin la lista ni la barra, con un solo botón lleno');
      // De la revisión independiente del 11-dic-2026: el total y «Cobrar» quedaban debajo del menú y había que
      // desplazar para cobrar. Su pie queda pegado sobre el menú, como en el ERP
      p.igual([await aLaVista(p, '#pdv-total'), await aLaVista(p, '#pdv-cobrar')], [true, true], 'El total y «Cobrar» se ven sin desplazar, sobre el menú');
      // Pasar a la computadora y volver no la cierra
      await p.ancho(1280);
      await p.ancho(375);
      p.igual([await visto('#pdv-venta'), await visto('#pdv-lista')], [true, false], 'Sigue en la venta');
      await p.capturar('pdv-ver-venta');
      await p.tocar(`${linea(ID.agua)} [data-cantidad]`);
      await p.escribir('#pdv-cantidad', '3');
      await p.tocar('Listo');
      p.cierto((await p.texto('#pdv-total')).includes('S/ 15.00'), 'Tres aguas: S/ 15.00');
      await p.tocar('#pdv-seguir');
      p.igual([await visto('#pdv-venta'), await visto('#pdv-lista'), await visto('#pdv-pie')], [false, true, true], '«Seguir agregando» vuelve a la lista');
      p.cierto((await p.texto('#pdv-pie')).includes('S/ 15.00'), 'Con el total nuevo');
      // Si se quita todo, la venta se cierra sola y vuelve la lista. Desde el 11-dic-2026 (pedido de la persona: como
      // en el ERP) la barra de abajo se queda, en cero; hasta ese día se iba
      await p.tocar('#pdv-ver-venta');
      // Se quita con «−» del paso desde el 11-dic-2026 (pedido de la persona: como en el ERP); las tres aguas, con tres
      // toques. Hasta ese día, con una «×» aparte
      for (let i = 0; i < 3; i++) await p.tocar(`${linea(ID.agua)} [data-menos]`);
      await p.tocar(`${linea(ID.aceite)} [data-menos]`);
      p.igual([await visto('#pdv-venta'), await visto('#pdv-lista'), await visto('#pdv-pie')], [false, true, true], 'Vacía, vuelve la lista con la barra de abajo');
      p.igual(await p.texto('#pdv-cobrar-pie'), 'Cobrar S/ 0.00', 'La barra queda en cero');
      // Y se cobra desde la venta
      await p.tocar(producto(ID.gaseosa));
      await p.tocar('#pdv-ver-venta');
      await p.tocar('#pdv-cobrar');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual((await ventas(p)).length, 1, 'Cobrada');
      p.igual([await visto('#pdv-lista'), await aLaVista(p, '.tarjeta:has(#pdv-hecho)')], [true, true], 'Cobrada, vuelve la lista con lo cobrado a la vista');
    },
  },
  {
    nombre: 'RF-VEN-05: con dos medios, cada pago elige su medio en píldoras de 48 y un medio no se repite (EX-08)',
    async prueba(p) {
      const pagos = () =>
        p.evaluar(() =>
          [...document.querySelectorAll('[data-cobro]')].map((f) => ({
            listas: f.querySelectorAll('select').length,
            opciones: [...f.querySelectorAll('input[type="radio"]')].map((r) => r.value),
            elegido: (f.querySelector('input[type="radio"]:checked') || {}).value || null,
            alto: Math.min(...[...f.querySelectorAll('.pildora')].map((x) => x.getBoundingClientRect().height)),
            nombre: (f.querySelector('input[type="radio"]') || {}).name || null,
            grupo: !!f.querySelector('[role="radiogroup"][aria-label]'),
          })),
        );
      await abrir(p);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await p.tocar('#pdv-otro-medio');
      let [uno, dos] = await pagos();
      p.igual([uno.listas, dos.listas], [0, 0], 'Ninguna lista desplegable');
      p.igual([uno.opciones, uno.elegido, dos.opciones, dos.elegido], [['efectivo', 'plin'], 'efectivo', ['yape', 'plin'], 'yape'], 'Cada pago ofrece los medios que el otro no usa');
      p.cierto(uno.alto >= 48 && dos.alto >= 48, `Píldoras de 48 de alto: ${uno.alto} y ${dos.alto}`);
      p.cierto(uno.nombre !== dos.nombre && uno.grupo && dos.grupo, 'Cada pago es su propio grupo de radios, con su nombre');
      // El segundo pago pasa a Plin: el primero deja de ofrecer Plin y ofrece Yape
      await p.tocar('[data-cobro="1"] .pildora:has(input[value="plin"])');
      [uno, dos] = await pagos();
      p.igual([uno.opciones, dos.elegido], [['efectivo', 'yape'], 'plin'], 'Plin, en el segundo');
      await p.escribir('[data-cobro="0"] [data-monto]', '50');
      p.cierto((await p.evaluar(() => document.querySelector('[data-cobro="1"] [data-monto]').value)).includes('70.00'), 'El segundo toma lo que falta');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual((await ventas(p))[0].cobros, [{ medio: 'efectivo', monto: 5000 }, { medio: 'plin', monto: 7000 }], 'Efectivo 5000 y Plin 7000');
      await p.capturar('pdv-dos-medios-cobrada');
    },
  },
  // Pedido de la persona del 11-dic-2026 («Te pedi hagas el diseño como la maqueta» del ERP): cada línea lleva el
  // paso «− n +» del ERP. Hasta ese día llevaba el círculo de cuántos lleva y una «×» para quitar, y esta prueba
  // medía esos dos; ahora mide los tres del paso, en un mismo renglón, y pide además que cada uno diga de qué
  // producto es.
  {
    nombre: 'Propuesta: cada línea lleva el paso «− n +» del ERP: los tres miden 48 por 48, van en un renglón y dicen de qué producto son, en la computadora y en el celular (EX-18)',
    async prueba(p) {
      const pasos = () =>
        p.evaluar(() =>
          [...document.querySelectorAll('[data-linea]')].map((l) => {
            const nombre = l.querySelector('strong').textContent.trim();
            const bs = [...l.querySelectorAll('button')];
            return {
              botones: bs.map((b) => (b.hasAttribute('data-menos') ? '−' : b.hasAttribute('data-cantidad') ? 'n' : b.hasAttribute('data-mas') ? '+' : '?')).join(' '),
              miden: bs.every((b) => { const r = b.getBoundingClientRect(); return Math.round(r.width) >= 48 && Math.round(r.height) >= 48; }),
              nombran: bs.every((b) => (b.getAttribute('aria-label') || '').includes(nombre)),
              enUnRenglon: new Set(bs.map((b) => Math.round(b.getBoundingClientRect().top))).size === 1,
            };
          }),
        );
      const bien = { botones: '− n +', miden: true, nombran: true, enUnRenglon: true };
      await abrir(p);
      await buscarYTocar(p, 'pan', ID.pan);
      await buscarYTocar(p, 'agua', ID.agua);
      p.igual(await pasos(), [bien, bien], 'En la computadora');
      await p.ancho(375);
      await p.tocar('#pdv-ver-venta');
      p.igual(await pasos(), [bien, bien], 'En el celular');
    },
  },
  // Pedido de la persona del 11-dic-2026: «−» en 1 quita la línea, y es la única forma de quitar
  {
    nombre: 'Propuesta: en el paso, «+» suma uno y «−» resta uno; en 1, «−» quita la línea sin preguntar y «Deshacer» la devuelve donde estaba (EX-11)',
    async prueba(p) {
      const lineas = () => p.evaluar(() => [...document.querySelectorAll('[data-linea]')].map((l) => `${l.dataset.linea} ${l.querySelector('[data-cantidad]').textContent.trim()}`));
      const menos = () => p.evaluar((s) => document.querySelector(s).getAttribute('aria-label'), `${linea(ID.gaseosa)} [data-menos]`);
      const aviso = () => p.evaluar(() => document.querySelector('#pdv-aviso').textContent.trim());
      await abrir(p);
      for (const id of [ID.pan, ID.gaseosa, ID.agua]) await p.tocar(producto(id));
      await p.tocar(`${linea(ID.gaseosa)} [data-mas]`);
      await p.tocar(`${linea(ID.gaseosa)} [data-mas]`);
      p.cierto((await p.texto(linea(ID.gaseosa))).includes('3 × S/ 2.50'), '«+» dos veces: tres gaseosas');
      p.igual(await aviso(), 'Gaseosa 500 ml, 3 en la venta. Total S/ 9.30', 'Y el aviso lo dice con el total');
      await p.tocar(`${linea(ID.gaseosa)} [data-menos]`);
      p.cierto((await p.texto(linea(ID.gaseosa))).includes('2 × S/ 2.50'), '«−»: dos');
      p.igual(await menos(), 'Quitar uno de Gaseosa 500 ml', 'Con dos, «−» quita uno');
      await p.tocar(`${linea(ID.gaseosa)} [data-menos]`);
      p.igual(await menos(), 'Quitar Gaseosa 500 ml de la venta', 'Con uno, «−» dice que la quita de la venta');
      await p.tocar(`${linea(ID.gaseosa)} [data-menos]`);
      p.igual(await lineas(), [`${ID.pan} 1`, `${ID.agua} 1`], 'En 1, «−» quita la línea');
      p.igual(await p.evaluar(() => document.querySelectorAll('.modal').length), 0, 'Sin preguntar');
      p.igual(await aviso(), 'Quitó Gaseosa 500 ml. Total S/ 1.80', 'El aviso dice lo quitado y el total');
      await p.ver('Quitó Gaseosa 500 ml.');
      await p.tocar('Deshacer');
      p.igual(await lineas(), [`${ID.pan} 1`, `${ID.gaseosa} 1`, `${ID.agua} 1`], '«Deshacer» la devuelve en su lugar');
      p.cierto((await p.texto('#pdv-total')).includes('S/ 4.30'), 'Y el total vuelve');
      p.cierto((await p.texto(producto(ID.gaseosa))).includes('1 en la venta'), 'Y su cuadro lo marca otra vez');

      // En el celular, el aviso con «Deshacer» no estorba lo que se sigue tocando: «Cobrar» y «La venta» se ven enteros,
      // y el dedo que cae en el centro de «Seguir agregando» o de un botón del paso lo alcanza. (Esta corrida,
      // 11-dic-2026: abajo, como en las otras pantallas, tapaba «La venta» y «Cobrar» de la barra durante sus seis
      // segundos.)
      const tapados = () =>
        p.evaluar(() => {
          const t = document.querySelector('.aviso-flotante');
          if (!t) return 'Sin aviso';
          const a = t.getBoundingClientRect();
          const enLaVista = (x) => x.getClientRects().length && (() => { const r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })();
          const seCruzan = (r) => r.left < a.right && a.left < r.right && r.top < a.bottom && a.top < r.bottom;
          const tapaElBoton = [...document.querySelectorAll('#pdv-cobrar, #pdv-cobrar-pie, #pdv-ver-venta')]
            .filter((x) => enLaVista(x) && seCruzan(x.getBoundingClientRect()))
            .map((x) => `${x.id} no se ve entero`);
          const ataja = [...document.querySelectorAll('#pdv-seguir, [data-menos], [data-cantidad], [data-mas]')]
            .filter(enLaVista)
            .filter((x) => {
              const r = x.getBoundingClientRect();
              const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
              if (cy < 0 || cy > innerHeight) return false;
              const arriba = document.elementFromPoint(cx, cy);
              return !!arriba && t.contains(arriba);
            })
            .map((x) => `${x.id || x.getAttribute('aria-label')} no se alcanza`);
          return [...tapaElBoton, ...ataja];
        });
      for (const caja of ['apagada', 'abierta']) {
        await abrir(p, { caja });
        await p.ancho(375);
        for (const id of [ID.pan, ID.gaseosa, ID.agua, ID.arroz, ID.aceite, ID.fresca]) await p.tocar(producto(id));
        await p.tocar('#pdv-ver-venta');
        await p.tocar(`${linea(ID.gaseosa)} [data-menos]`);
        p.igual(await tapados(), [], `Con la caja ${caja}, en «Ver la venta» el aviso no tapa nada que se toque`);
        for (const id of [ID.pan, ID.agua, ID.arroz, ID.aceite, ID.fresca]) await p.tocar(`${linea(id)} [data-menos]`);
        await p.tocar(producto(ID.pan));
        p.igual(await tapados(), [], `Con la caja ${caja}, de vuelta en la lista, el aviso no tapa la barra de abajo`);
      }
    },
  },
  // Pedido de la persona del 11-dic-2026: el cobro como el del ERP. Hasta ese día era un diálogo al medio, con
  // «Cobrar» en el botón y «Otro medio» como un botón a todo el ancho
  {
    nombre: 'Propuesta: como en el ERP, el cobro es un panel al costado en la computadora y una hoja que sube desde abajo en el celular, con «Confirmar cobro de S/ X» y «Pagar con dos medios» como enlace al final',
    async prueba(p) {
      const quieta = () => p.esperar(() => document.getAnimations().every((a) => a.playState !== 'running'));
      const forma = () =>
        p.evaluar(() => {
          const f = document.querySelector('.modal-fondo').getBoundingClientRect();
          const m = document.querySelector('.modal').getBoundingClientRect();
          const cerca = (a, b) => Math.abs(a - b) <= 1;
          return { izquierda: cerca(m.left, f.left), derecha: cerca(m.right, f.right), arriba: cerca(m.top, f.top), abajo: cerca(m.bottom, f.bottom), angosto: m.width <= f.width / 2 };
        });
      // Lo último del cobro, antes del pie: un enlace, angosto, y no un botón a todo el ancho
      const final = () =>
        p.evaluar(() => {
          const cuerpo = document.querySelector('#pdv-cobro');
          const e = [...cuerpo.querySelectorAll('button, a, input, select')].filter((x) => x.getClientRects().length).at(-1);
          return { id: e.id, texto: window.__pruebas.norma(e.innerText), boton: e.classList.contains('btn'), angosto: e.getBoundingClientRect().width < cuerpo.clientWidth / 2 };
        });
      const llenos = () => p.evaluar(() => [...document.querySelectorAll('.modal .btn-1')].filter((b) => b.getClientRects().length > 0).length);
      // El botón principal se ve entero, sin desplazar
      const seVe = (s) =>
        p.evaluar((x) => {
          const r = document.querySelector(x).getBoundingClientRect();
          const m = document.querySelector('.modal').getBoundingClientRect();
          return r.top >= m.top && r.bottom <= Math.min(m.bottom, window.innerHeight) + 0.5;
        }, s);
      await abrir(p);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await quieta();
      p.igual(await forma(), { izquierda: false, derecha: true, arriba: true, abajo: true, angosto: true }, 'En la computadora, un panel al costado derecho, de arriba abajo');
      p.igual(await p.texto('#pdv-confirmar'), 'Confirmar cobro de S/ 120.00', 'El botón dice qué cobra');
      p.igual(await p.texto('.modal__cabeza h2'), 'Cobrar', 'Y el título no repite el total');
      p.igual(await llenos(), 1, 'Un solo botón lleno (EX-10)');
      p.cierto(await seVe('#pdv-confirmar'), 'Que se ve sin desplazar');
      p.igual(await final(), { id: 'pdv-otro-medio', texto: 'Pagar con dos medios', boton: false, angosto: true }, '«Pagar con dos medios», un enlace al final');
      await p.tocar('#pdv-otro-medio');
      p.igual(await final(), { id: 'pdv-un-medio', texto: 'Pagar con un solo medio', boton: false, angosto: true }, 'Con dos medios, «Pagar con un solo medio», también al final');
      await p.capturar('pdv-cobro-panel-dos');
      await p.tocar('#pdv-un-medio');
      await p.tecla('Escape');
      await p.ancho(375);
      await p.tocar('#pdv-cobrar-pie');
      await quieta();
      p.igual(await forma(), { izquierda: true, derecha: true, arriba: false, abajo: true, angosto: false }, 'En el celular, una hoja que sube desde abajo, a todo el ancho');
      p.igual(await p.texto('#pdv-confirmar'), 'Confirmar cobro de S/ 120.00', 'Con el mismo botón');
      p.cierto(await seVe('#pdv-confirmar'), 'Que se ve sin desplazar');
      p.igual(await final(), { id: 'pdv-otro-medio', texto: 'Pagar con dos medios', boton: false, angosto: true }, 'Y el mismo enlace al final');
      await p.capturar('pdv-cobro-hoja');
    },
  },
  {
    nombre: 'Propuesta: el cobro se recorre con el teclado: Tab y Mayús+Tab no salen del panel, y Escape lo cierra y devuelve el foco al buscador (EX-18)',
    async prueba(p) {
      const donde = () =>
        p.evaluar(() => {
          const a = document.activeElement;
          const nombre = (a && (a.id || a.getAttribute('aria-label') || a.name || a.tagName)) || 'nada';
          return a && a.closest('.modal') ? nombre : `fuera: ${nombre}`;
        });
      const recorrer = async (tecla) => {
        const vistos = [];
        for (let i = 0; i < 24; i++) {
          await p.tecla(tecla);
          vistos.push(await donde());
        }
        return vistos;
      };
      await abrir(p);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      for (const tecla of ['Tab', 'Shift+Tab']) {
        const vistos = await recorrer(tecla);
        p.igual(vistos.filter((x) => x.startsWith('fuera')), [], `Con ${tecla}, el foco no sale del cobro`);
        p.cierto(vistos.includes('pdv-confirmar') && vistos.includes('Cerrar'), `Con ${tecla}, da la vuelta por todo el cobro: ${vistos.join(', ')}`);
      }
      // Con dos medios, también
      await p.tocar('#pdv-otro-medio');
      p.igual((await recorrer('Tab')).filter((x) => x.startsWith('fuera')), [], 'Con dos medios, tampoco');
      await p.tecla('Escape');
      p.igual(await p.evaluar(() => document.querySelectorAll('.modal').length), 0, 'Escape lo cierra');
      p.igual(await p.evaluar(() => document.activeElement.id), 'pdv-buscar', 'Y el foco vuelve al buscador');
      p.igual(await lineasEnPantalla(p), 1, 'La venta sigue armada');
    },
  },
  // Pedido de la persona del 11-dic-2026: la venta cobrada como la del ERP. Hasta ese día decía «Vuelto» y la cifra,
  // y para seguir había que tocar un producto
  {
    nombre: 'RF-VEN-05: cobrada con vuelto, la venta dice «Entregue S/ 80.00 de vuelto» con el vuelto en grande, y «Nueva venta», el botón principal, también responde a Enter',
    async prueba(p) {
      const hecho = () =>
        p.evaluar(() => {
          const t = document.querySelector('.tarjeta:has(#pdv-hecho)');
          const valor = t.querySelector('.pdv-vuelto .cifra__valor');
          const tam = (x) => parseFloat(getComputedStyle(x).fontSize);
          const nueva = t.querySelector('#pdv-nueva');
          const sinTecla = (b) => window.__pruebas.norma([...b.childNodes].filter((n) => !(n.nodeType === 1 && n.tagName === 'KBD')).map((n) => n.textContent).join(''));
          return {
            titulo: window.__pruebas.norma(document.querySelector('#pdv-hecho').innerText),
            vuelto: window.__pruebas.norma(t.querySelector('.pdv-vuelto').innerText),
            grande: !!valor && [...t.querySelectorAll('.pdv-vuelto .cifra__etiqueta, .pdv-vuelto .cifra__nota, #pdv-hecho')].every((x) => tam(valor) > tam(x)),
            nueva: nueva ? [sinTecla(nueva), nueva.classList.contains('btn-1'), nueva.getClientRects().length > 0] : null,
          };
        });
      await abrir(p);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      await p.escribir('#pdv-recibido', '200');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual(await hecho(), { titulo: 'Venta N.º 1 cobrada', vuelto: 'Entregue S/ 80.00 de vuelto', grande: true, nueva: ['Nueva venta', true, true] }, 'En la computadora');
      await p.capturar('pdv-cobrada-computadora');
      p.igual(await p.evaluar(() => document.activeElement.id), 'pdv-buscar', 'El cursor queda en el buscador, para el código siguiente');
      await p.tecla('Enter');
      p.igual(await p.evaluar(() => !!document.querySelector('#pdv-hecho')), false, 'Enter empieza la venta nueva: lo cobrado se va');
      await p.ver('Toque un producto o escanee su código');
      p.igual(await p.evaluar(() => document.activeElement.id), 'pdv-buscar', 'Y el cursor sigue en el buscador');
      p.igual((await ventas(p)).length, 1, 'Sin cobrar nada más');
      // «Nueva venta» con el ratón, también
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await cobrarJusto(p);
      await p.tocar('#pdv-nueva');
      p.igual(await p.evaluar(() => [!!document.querySelector('#pdv-hecho'), document.activeElement.id]), [false, 'pdv-buscar'], '«Nueva venta»: lo cobrado se va y el cursor queda en el buscador');
      // En el celular, con el dedo; vuelve la barra de abajo
      await p.ancho(375);
      await p.tocar(producto(ID.gaseosa));
      await p.tocar('#pdv-cobrar-pie');
      await p.escribir('#pdv-recibido', '10');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual(await hecho(), { titulo: 'Venta N.º 3 cobrada', vuelto: 'Entregue S/ 7.50 de vuelto', grande: true, nueva: ['Nueva venta', true, true] }, 'En el celular');
      await p.tocar('#pdv-nueva');
      p.igual(await p.evaluar(() => [!!document.querySelector('#pdv-hecho'), document.querySelector('#pdv-pie').getClientRects().length > 0]), [false, true], '«Nueva venta»: lo cobrado se va y vuelve la barra de abajo');
    },
  },
  // Pedido de la persona del 11-dic-2026: en el celular lo cobrado tapaba unos 290 px, hasta el producto siguiente
  {
    nombre: 'Propuesta: en el celular, la venta cobrada tapa solo lo necesario: su título, el vuelto y «Nueva venta»; el desglose queda para la computadora',
    async prueba(p) {
      const abajo = () =>
        p.evaluar(() => {
          const x = document.querySelector('#pdv-resultado');
          const visto = (s) => { const e = x.querySelector(s); return !!e && e.getClientRects().length > 0; };
          return { alto: Math.round(x.getBoundingClientRect().height), titulo: visto('#pdv-hecho'), vuelto: visto('.pdv-vuelto'), nueva: visto('#pdv-nueva'), desglose: visto('.desglose') };
        });
      await abrir(p);
      await p.ancho(375);
      await p.tocar(producto(ID.gas));
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar-pie');
      await p.escribir('#pdv-recibido', '200');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      const r = await abajo();
      p.cierto(r.alto <= 190, `Mide ${r.alto} px, y no más de 190`);
      p.igual({ ...r, alto: 0 }, { alto: 0, titulo: true, vuelto: true, nueva: true, desglose: false }, 'El título, el vuelto y «Nueva venta», sin el desglose');
      p.cierto(await aLaVista(p, '#pdv-resultado'), 'Y se ve entera sobre el menú');
      await p.capturar('pdv-cobrada-celular');
      // Por Yape no hay vuelto: lo cobrado, igual de corto
      await p.tocar('#pdv-nueva');
      await p.tocar(producto(ID.gaseosa));
      await p.tocar('#pdv-cobrar-pie');
      await p.tocar('Yape', '.modal');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.cierto((await abajo()).alto <= 190, 'Por Yape, también');
    },
  },
  // Pedido de la persona del 11-dic-2026: en el celular, el título y el estado de la caja ocupaban unos 150 px y se
  // veía una sola hilera de cuadros entera
  {
    nombre: 'Propuesta: en el celular, el encabezado es compacto, como en el ERP: el estado de la caja sigue a la vista y caben dos hileras enteras de cuadros sobre la barra, a 375 por 812',
    async prueba(p) {
      const mirar = () =>
        p.evaluar(() => {
          const c = document.querySelector('.contenido').getBoundingClientRect();
          const pie = document.querySelector('#pdv-pie').getBoundingClientRect();
          const cuadros = [...document.querySelectorAll('[data-producto]')].map((x) => x.getBoundingClientRect());
          const caja = document.querySelector('.pdv-caja');
          const h1 = document.querySelector('.contenido h1');
          return {
            alto: window.innerHeight,
            enteros: cuadros.filter((r) => r.top >= c.top - 0.5 && r.bottom <= pie.top + 0.5).length,
            caja: caja ? caja.getClientRects().length > 0 && caja.getBoundingClientRect().top >= c.top && caja.getBoundingClientRect().bottom <= pie.top : null,
            titulo: !!h1 && h1.textContent.trim() === 'Punto de venta' && getComputedStyle(h1).display !== 'none' && getComputedStyle(h1).visibility !== 'hidden',
          };
        });
      for (const caja of ['abierta', 'apagada']) {
        await abrir(p, { caja });
        await p.ancho(375);
        const r = await mirar();
        p.igual(r.alto, 812, 'A 375 por 812');
        p.cierto(r.enteros >= 4, `Con la caja ${caja}, dos hileras enteras: ${r.enteros} cuadros`);
        p.igual(r.caja, caja === 'abierta' ? true : null, caja === 'abierta' ? 'El estado de la caja se ve' : 'Con la caja apagada no la nombra');
        p.cierto(r.titulo, 'El título sigue ahí para el lector de pantalla');
        if (caja === 'abierta') await p.capturar('pdv-celular-encabezado');
      }
      // Con productos en la venta, igual
      await p.tocar(producto(ID.arroz));
      await p.tocar(producto(ID.gaseosa));
      p.cierto((await mirar()).enteros >= 4, 'Con la venta armada, también');
    },
  },
  {
    nombre: 'Propuesta: el paso, el cobro y la venta cobrada no traen nada que el Básico no tenga: ni boleta ni factura, ni cliente, ni «En espera» ni «Separar», ni stock ni vendedor',
    async prueba(p) {
      const NADA = ['boleta', 'factura', 'cliente', 'en espera', 'separar', 'vendedor', ...STOCK];
      for (const ancho of [1280, 375]) {
        await abrir(p);
        await p.ancho(ancho);
        await p.tocar(producto(ID.gas));
        await p.tocar(producto(ID.gas));
        if (ancho < 768) await p.tocar('#pdv-ver-venta');
        await noNombra(p, NADA);
        await p.tocar('#pdv-cobrar');
        await noNombra(p, NADA);
        await p.tocar('#pdv-otro-medio');
        await noNombra(p, NADA);
        await p.tocar('#pdv-un-medio');
        await p.escribir('#pdv-recibido', '200');
        await p.tocar('#pdv-confirmar');
        await p.esperar(() => document.querySelector('#pdv-hecho'));
        await noNombra(p, NADA);
      }
    },
  },
  {
    nombre: 'Propuesta: la venta cobrada se llama «Venta N.º», como en el Historial (EX-22)',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await cobrarJusto(p);
      p.igual(await p.texto('#pdv-hecho'), 'Venta N.º 1 cobrada', 'El mismo nombre que la ficha del Historial');
    },
  },
  // El pedido de la persona usuaria del 10-dic: más color, como en la maqueta del ERP, con los tokens. Las categorías
  // sueltas iban en el tinte azul del botón secundario (--secondary) hasta el 11-dic-2026: ese día la persona aprobó un
  // tinte por categoría en los cuadros de los productos («Los dos»), y con los cuadros a color las fichas pasan a
  // neutras, como en el ERP: en el blanco de la tarjeta, la letra en tinta y el borde a 3 a 1.
  {
    nombre: 'Propuesta: color como en el ERP: categorías neutras, cada medio con su ícono y el vuelto destacado, con contraste AA en claro y en oscuro (EX-18)',
    async prueba(p) {
      const fichas = () =>
        p.evaluar((f) => {
          const { rgb, contraste, token, fondo } = new Function(`return ${f}`)();
          const ver = (b) => { const e = getComputedStyle(b); return { tinte: rgb(e.backgroundColor).join(), letra: rgb(e.color).join(), texto: contraste(e.color, e.backgroundColor), borde: contraste(e.borderTopColor, fondo(b.parentElement)) }; };
          const suelta = ver(document.querySelector('#pdv-categorias [aria-pressed="false"]'));
          const elegida = ver(document.querySelector('#pdv-categorias [aria-pressed="true"]'));
          return {
            suelta: suelta.tinte === token('--card') && suelta.letra === token('--foreground') && suelta.borde >= 3, sueltaAA: suelta.texto >= 4.5,
            elegida: elegida.tinte === token('--foreground'), elegidaAA: elegida.texto >= 4.5,
            textos: [suelta.texto, elegida.texto, suelta.borde],
          };
        }, COLOR);
      const iconosEnPildoras = () =>
        p.evaluar(() => [...document.querySelectorAll('#pdv-cobro .pildora')].map((x) => !!x.querySelector('svg[aria-hidden="true"]')));
      const vuelto = () =>
        p.evaluar((f) => {
          const { contraste, fondo } = new Function(`return ${f}`)();
          const t = document.querySelector('.tarjeta:has(#pdv-hecho)');
          const panel = t.querySelector('.pdv-vuelto');
          if (!panel) return { panel: false };
          const valor = panel.querySelector('.cifra__valor');
          return {
            panel: true,
            dentro: [...t.querySelectorAll('.cifra')].every((c) => panel.contains(c)),
            destacado: getComputedStyle(panel).backgroundColor !== getComputedStyle(t).backgroundColor,
            aa: contraste(getComputedStyle(valor).color, fondo(valor)) >= 4.5 && contraste(getComputedStyle(panel.querySelector('.cifra__etiqueta')).color, fondo(valor)) >= 4.5,
            icono: !!panel.querySelector('svg'),
            medios: [...t.querySelectorAll('.desglose__fila')].map((r) => !!r.querySelector('svg')),
          };
        }, COLOR);
      // Desde el 11-dic-2026 (pedido de la persona: los productos en cuadros, como en el ERP), cada producto lleva el
      // ícono de su categoría en un cuadro grande, de fondo distinto del de su tarjeta, nunca en el ámbar del botón
      // principal ni en el rojo de lo anulado, y con el ícono a 3 a 1 o más de su fondo (EX-18, un ícono que se ve).
      // Hasta ese día iba en un mosaico chico, al lado del nombre.
      const cuadros = () =>
        p.evaluar((f) => {
          const { rgb, contraste, token } = new Function(`return ${f}`)();
          const xs = [...document.querySelectorAll('[data-producto]')].map((b) => {
            const m = b.querySelector('.pdv-producto__cuadro');
            if (!m) return 'sin cuadro';
            const svg = m.querySelector('svg');
            const fondo = getComputedStyle(m).backgroundColor;
            const mal = [];
            if (!svg) mal.push('sin ícono');
            if (m.textContent.trim() || m.hasAttribute('aria-label')) mal.push('con texto o nombre propio');
            if (rgb(fondo).join() === rgb(getComputedStyle(b).backgroundColor).join()) mal.push('del fondo de su tarjeta');
            if ([token('--primary'), token('--error')].includes(rgb(fondo).join())) mal.push('en ámbar o en rojo');
            const c = svg ? contraste(getComputedStyle(svg).color, fondo) : 0;
            if (svg && c < 3) mal.push(`ícono a ${c} a 1`);
            return mal.join(', ') || 'bien';
          });
          return [...new Set(xs)];
        }, COLOR);
      // Cambiar el tema tiñe con una transición: se mide cuando termina
      const quieta = () => p.esperar(() => document.getAnimations().every((a) => a.playState !== 'running'));
      await abrir(p);
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await quieta();
        const r = await fichas();
        p.igual({ ...r, textos: undefined }, { suelta: true, sueltaAA: true, elegida: true, elegidaAA: true, textos: undefined }, `En ${tema}, las categorías sueltas en blanco con la letra en tinta y el borde a 3 a 1, y la elegida rellena en tinta, con texto AA (texto de la suelta, de la elegida y borde: ${r.textos})`);
        p.igual(await cuadros(), ['bien'], `En ${tema}, cada producto con el ícono de su categoría en su cuadro`);
      }
      // Cada medio con su ícono, en las píldoras del cobro y en las de cada pago
      await p.tema('claro');
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      await p.tocar('#pdv-cobrar');
      p.igual(await iconosEnPildoras(), [true, true, true], 'Efectivo, Yape y Plin, cada uno con su ícono');
      await p.tocar('#pdv-otro-medio');
      p.igual(await iconosEnPildoras(), [true, true, true, true], 'También en cada pago');
      await p.tocar('#pdv-un-medio');
      await p.escribir('#pdv-recibido', '200');
      p.cierto(await p.evaluar(() => !!document.querySelector('#pdv-vuelto .pdv-vuelto .icono-mosaico svg')), 'En el cobro, el vuelto ya va destacado igual');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      // El vuelto, destacado en su panel con su ícono, y el medio de lo recibido con el suyo
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await quieta();
        p.igual(await vuelto(), { panel: true, dentro: true, destacado: true, aa: true, icono: true, medios: [false, true] }, `En ${tema}, el vuelto destacado`);
      }
      // Por Yape, lo cobrado dice con qué y lleva su ícono
      await p.tema('claro');
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      await p.tocar('Yape', '.modal');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.cierto(await p.evaluar(() => !!document.querySelector('.tarjeta:has(#pdv-hecho) .cifra__nota svg')), '«Con Yape» lleva su ícono');
    },
  },
  // La revisión final del 10-dic: en el celular, «Pan de yema por unid…» se cortaba con «…»
  {
    nombre: 'Propuesta: en el celular, el nombre largo de un producto baja de renglón sin cortarse, y tocarlo no mueve la lista (EX-09)',
    async prueba(p) {
      // Dos nombres que no caben en un renglón a 375, como los de los datos de ejemplo, y uno sin categoría, que deja
      // vacío el renglón de abajo hasta que se toca
      const largos = [
        { id: 'pro-largo-1', nombre: 'Café instantáneo en sobre de dos gramos', precio: 80, costo: 50, categoria: 'Abarrotes', codigo: null, estado: 'activo' },
        { id: 'pro-largo-2', nombre: 'Galletas de chocolate rellenas de vainilla en paquete familiar', precio: 650, costo: 480, categoria: 'Abarrotes', codigo: null, estado: 'activo' },
      ];
      // (Sin ventas, la lista muestra los 12 primeros por nombre: «Ajo» entra en ellos)
      const sinCategoria = { id: 'pro-sin-categoria', nombre: 'Ajo', precio: 50, costo: 30, categoria: null, codigo: null, estado: 'activo' };
      // Cada nombre: si se lee entero (nada escondido detrás de «…», ni a lo ancho ni a lo alto), en cuántos renglones
      // va y si cabría en uno, medido con la letra que cargó (sin red, la de reemplazo es más ancha). Desde el
      // 11-dic-2026 (los productos en cuadros, como en el ERP) el nombre va solo en su renglón, sobre el precio: tiene
      // todo el ancho de su cuadro. Hasta ese día compartía el renglón con el precio.
      const nombres = () =>
        p.evaluar(() => [...document.querySelectorAll('[data-producto] strong')].map((s) => {
          const alto = parseFloat(getComputedStyle(s).lineHeight);
          const libre = s.clientWidth;
          const copia = s.cloneNode(true);
          copia.style.cssText = 'position: absolute; visibility: hidden; white-space: nowrap; width: auto; min-width: 0';
          s.parentElement.appendChild(copia);
          const natural = copia.getBoundingClientRect().width;
          copia.remove();
          return {
            id: s.closest('[data-producto]').dataset.producto,
            entero: s.scrollWidth <= s.clientWidth + 1 && s.scrollHeight <= s.clientHeight + 1,
            renglones: Math.round(s.getBoundingClientRect().height / alto),
            cabe: natural <= libre + 0.5,
          };
        }));
      // Dónde está cada cuadro y cuánto mide, sin contar cuánto se desplazó la página
      const filas = () =>
        p.evaluar(() => {
          const pagina = document.querySelector('.pagina').getBoundingClientRect().top;
          return [...document.querySelectorAll('[data-producto]')].map((f) => {
            const r = f.getBoundingClientRect();
            return `${f.dataset.producto}: ${Math.round(r.top - pagina)} + ${Math.round(r.height)}`;
          });
        });
      await abrir(p, { prods: [...productos(), ...largos, sinCategoria] });
      await p.ancho(375);
      const cel = await nombres();
      p.cierto([...largos, sinCategoria].every((l) => cel.some((x) => x.id === l.id)), 'Los largos y el que no tiene categoría están en la lista');
      p.igual(cel.filter((x) => !x.entero).map((x) => x.id), [], 'Ningún nombre se corta con «…»');
      p.cierto(largos.every((l) => cel.find((x) => x.id === l.id).renglones >= 2), `Los largos bajan de renglón: ${JSON.stringify(cel.filter((x) => x.id.startsWith('pro-largo')))}`);
      // Lo que cabe en un renglón no baja: se mide con la letra que haya cargado, así la prueba no depende de la red
      p.igual(cel.filter((x) => x.cabe && x.renglones !== 1).map((x) => x.id), [], 'Los que caben en un renglón siguen en uno');
      p.cierto(cel.filter((x) => x.cabe).length >= 5, `Los cortos caben en uno: ${cel.filter((x) => x.cabe).length} de ${cel.length}`);
      await p.capturar('pdv-nombre-largo');
      // Tocar cada producto, y llevar 12 de dos, no corre ningún cuadro: «12 en la venta» va sobre el ícono y no le
      // quita lugar al nombre, ni al largo ni a uno que apenas cabe en un renglón, como el agua
      const antes = await filas();
      for (const f of antes) {
        const id = f.split(':')[0];
        await p.tocar(producto(id));
        p.igual(await filas(), antes, `Al tocar ${id}, ningún cuadro se mueve ni cambia de alto`);
      }
      for (const id of ['pro-largo-2', ID.agua]) {
        await p.tocar('#pdv-ver-venta');
        await p.tocar(`${linea(id)} [data-cantidad]`);
        await p.escribir('#pdv-cantidad', '12');
        await p.tocar('Listo');
        await p.tocar('#pdv-seguir');
        p.cierto((await p.texto(producto(id))).includes('12 en la venta'), `El cuadro de ${id} dice cuántos lleva`);
        p.igual(await filas(), antes, `Con 12 de ${id} en la venta, tampoco`);
      }
      // En la venta, el nombre también va entero
      await p.tocar('#pdv-ver-venta');
      p.cierto(await p.evaluar((s) => { const x = document.querySelector(s); return x.scrollWidth <= x.clientWidth + 1; }, `${linea('pro-largo-2')} .fila__texto strong`), 'En la venta, el nombre va entero');
      // De la revisión independiente del 11-dic-2026: el importe le quitaba ancho al nombre y hasta «Gaseosa 500 ml»
      // bajaba de renglón. El importe va debajo, como en el ERP, y el nombre que cabe va en un renglón
      p.igual(
        await p.evaluar((s) => { const x = document.querySelector(s); return Math.round(x.getBoundingClientRect().height / parseFloat(getComputedStyle(x).lineHeight)); }, `${linea(ID.agua)} .fila__texto strong`),
        1,
        'En la venta, «Agua sin gas 625 ml» va en un renglón',
      );
      await p.capturar('pdv-nombre-largo-venta');
      // En la computadora, ninguno se corta
      await p.ancho(1280);
      p.igual((await nombres()).filter((x) => !x.entero).map((x) => x.id), [], 'A 1280, ningún nombre se corta');
    },
  },
  // Pedido de la base del 10-dic: el campo con error lleva aria-invalid, y con él el borde de error de la base
  {
    nombre: 'Propuesta: el campo con error lleva su borde de error (aria-invalid) y lo pierde cuando el error se va (EX-04)',
    async prueba(p) {
      // Qué campos del panel están marcados, y si su borde es el del error (el color de .campo__error), ya quieto
      // el cambio de color del borde
      const marcados = () => p.evaluar(async () => {
        const xs = [...document.querySelectorAll('[aria-invalid="true"]')];
        await Promise.all(xs.flatMap((x) => x.getAnimations().map((a) => a.finished.catch(() => null))));
        const error = document.querySelector('.campo__error');
        return xs.map((x) => ({ id: x.id, borde: !!error && getComputedStyle(x).borderTopColor === getComputedStyle(error).color }));
      });
      await abrir(p);
      await buscarYTocar(p, 'balon', ID.gas);
      await p.tocar(producto(ID.gas));
      // Cuántos lleva: con 0, el campo queda marcado; al escribir uno que sirve, ya no
      await p.tocar(`${linea(ID.gas)} [data-cantidad]`);
      await p.escribir('#pdv-cantidad', '0');
      await p.tocar('Listo');
      p.cierto((await p.texto('#pdv-cantidad-error')).includes('desde 1'), 'Dice el error');
      p.igual(await marcados(), [{ id: 'pdv-cantidad', borde: true }], 'La cantidad queda marcada, con el borde de error');
      await p.escribir('#pdv-cantidad', '2');
      p.igual(await marcados(), [], 'Con 2, ya no');
      p.igual(await p.texto('#pdv-cantidad-error'), '', 'Y el error se va');
      await p.tocar('Listo');
      // Con cuánto le pagan: con menos de lo que cae en la caja, se marca lo recibido
      await p.tocar('#pdv-cobrar');
      await p.escribir('#pdv-recibido', '100');
      p.cierto((await p.texto('#pdv-falta')).includes('Le faltan S/ 20.00'), 'Dice cuánto falta');
      p.igual(await marcados(), [{ id: 'pdv-recibido', borde: true }], 'Lo recibido queda marcado');
      await p.capturar('pdv-campo-con-error');
      await p.escribir('#pdv-recibido', '200');
      p.igual(await marcados(), [], 'Con S/ 200, ya no');
      // Dos medios que no llegan al total: los dos montos
      await dosMedios(p, ['efectivo', '50'], ['yape', '50']);
      p.cierto((await p.texto('#pdv-falta')).includes('Faltan S/ 20.00'), 'Dice que faltan S/ 20.00');
      p.igual((await marcados()).map((x) => x.id), ['pdv-monto-0', 'pdv-monto-1'], 'Los dos montos quedan marcados');
      await p.escribir('[data-cobro="1"] [data-monto]', '70');
      p.igual(await marcados(), [], 'Cuando suman el total, ninguno');
      // Un monto que no se entiende: solo ese
      await p.escribir('[data-cobro="0"] [data-monto]', 'abc');
      p.cierto((await p.texto('#pdv-falta')).includes('no se entiende'), 'Dice que uno no se entiende');
      p.igual((await marcados()).map((x) => x.id), ['pdv-monto-0'], 'Solo el que no se entiende');
      await p.escribir('[data-cobro="0"] [data-monto]', '50');
      p.igual(await marcados(), [], 'Corregido, ninguno');
      p.cierto(!(await deshabilitado(p, '#pdv-confirmar')), 'Y deja cobrar');
    },
  },
  // La revisión del 10-dic: cada toque rehacía la lista y el foco se perdía
  {
    nombre: 'Propuesta: con el teclado, Enter dos veces sobre el mismo producto lo deja en 2, y el foco y la fila siguen ahí (EX-09)',
    async prueba(p) {
      await abrir(p);
      // La fila con el foco se guarda: si la lista se rehiciera, sería otra
      await p.evaluar((s) => {
        window.__fila = document.querySelector(s);
        window.__fila.focus();
        return true;
      }, producto(ID.gaseosa));
      const foco = () => p.evaluar(() => ({ producto: document.activeElement?.dataset?.producto || null, misma: document.activeElement === window.__fila }));
      await p.tecla('Enter');
      p.igual(await foco(), { producto: ID.gaseosa, misma: true }, 'Después del primer Enter, el foco sigue en la gaseosa');
      await p.tecla('Enter');
      p.igual(await foco(), { producto: ID.gaseosa, misma: true }, 'Y después del segundo');
      p.cierto((await p.texto(linea(ID.gaseosa))).includes('2 × S/ 2.50'), 'Dos gaseosas en la venta');
      p.cierto((await p.texto(producto(ID.gaseosa))).includes('2 en la venta'), 'La fila dice cuántos lleva');
      p.cierto((await p.evaluar((s) => document.querySelector(s).getAttribute('aria-label'), producto(ID.gaseosa))).endsWith('2 en la venta'), 'Y su nombre para el lector, también');
      // Con la barra espaciadora, también
      await p.tecla(' ');
      p.igual(await foco(), { producto: ID.gaseosa, misma: true }, 'Con la barra espaciadora, el foco sigue ahí');
      p.cierto((await p.texto(linea(ID.gaseosa))).includes('3 × S/ 2.50'), 'Tres gaseosas');
    },
  },
  {
    nombre: 'Propuesta: en la computadora, el lector escribe en el buscador, agrega y sigue escribiendo, también después de tocar un producto con el ratón',
    async prueba(p) {
      // Como un lector de códigos: tecla por tecla y Enter, en lo que tenga el foco
      const leer = async (codigo) => {
        for (const c of codigo) await p.tecla(c);
        await p.tecla('Enter');
      };
      const foco = () => p.evaluar(() => ({ id: document.activeElement?.id || null, cursor: document.activeElement?.selectionStart ?? null }));
      await abrir(p);
      p.igual((await foco()).id, 'pdv-buscar', 'Al abrir, el cursor está en el buscador');
      await leer('2000000000042');
      await leer('2000000000011');
      p.igual(await lineasEnPantalla(p), 2, 'Dos lecturas, dos líneas');
      p.igual(await foco(), { id: 'pdv-buscar', cursor: 0 }, 'El cursor sigue en el buscador, vacío');
      // Tocar un producto con el ratón no saca el cursor del buscador: la lectura siguiente entra ahí
      await p.tocar(producto(ID.pan));
      p.igual((await foco()).id, 'pdv-buscar', 'Después de tocar el pan, el cursor sigue en el buscador');
      await leer('2000000000059');
      p.igual(await lineasEnPantalla(p), 4, 'La gaseosa, el arroz, el pan y el balón de gas');
      p.cierto((await p.texto(linea(ID.gas))).includes('1 × S/ 60.00'), 'El balón, por su código');
      // Con algo escrito, el cursor queda donde estaba
      await p.escribir('#pdv-buscar', 'leche');
      await p.evaluar(() => {
        document.querySelector('#pdv-buscar').setSelectionRange(2, 2);
        return true;
      });
      await p.tocar(producto(ID.fresca));
      p.igual(await foco(), { id: 'pdv-buscar', cursor: 2 }, 'Con «leche» escrito, el cursor sigue en el buscador, en su lugar');
      p.cierto((await p.texto(linea(ID.fresca))).includes('1 × S/ 5.50'), 'Y la leche fresca entró a la venta');
    },
  },
  {
    nombre: 'Propuesta: la lista de productos no se relee entera: no lleva aria-live, y un aviso aparte dice lo agregado y el total (EX-18)',
    async prueba(p) {
      // El aviso: presente para el lector de pantalla y escondido a la vista
      const aviso = () =>
        p.evaluar(() => {
          const a = document.querySelector('.contenido #pdv-aviso[aria-live]');
          if (!a) return null;
          const r = a.getBoundingClientRect();
          return {
            texto: a.textContent.replace(/\s+/g, ' ').trim(),
            vivo: a.getAttribute('aria-live'),
            paraElLector: getComputedStyle(a).display !== 'none' && !a.closest('[hidden], [aria-hidden="true"]'),
            escondido: r.width <= 1 && r.height <= 1,
          };
        });
      await abrir(p);
      p.igual(
        await p.evaluar(() => [...document.querySelectorAll('#pdv-lista, #pdv-lista [aria-live]')].filter((x) => x.hasAttribute('aria-live')).length),
        0,
        'La lista no lleva aria-live',
      );
      p.igual(await aviso(), { texto: '', vivo: 'polite', paraElLector: true, escondido: true }, 'Al abrir, el aviso está vacío y escondido a la vista');
      await p.tocar(producto(ID.gaseosa));
      await p.tocar(producto(ID.gaseosa));
      p.igual((await aviso()).texto, 'Gaseosa 500 ml, 2 en la venta. Total S/ 5.00', 'Dice lo agregado y el total');
      // Cambiar cuántos lleva y quitar, también se dice
      await p.tocar(`${linea(ID.gaseosa)} [data-cantidad]`);
      await p.escribir('#pdv-cantidad', '6');
      await p.tocar('Listo');
      p.igual((await aviso()).texto, 'Gaseosa 500 ml, 6 en la venta. Total S/ 15.00', 'Con seis');
      await p.tocar(producto(ID.agua));
      // Desde el 11-dic-2026 (pedido de la persona: el paso «− n +» del ERP), «−» resta uno y lo dice, y en 1 quita la
      // línea; hasta ese día se quitaba con una «×» aparte
      await p.tocar(`${linea(ID.gaseosa)} [data-menos]`);
      p.igual((await aviso()).texto, 'Gaseosa 500 ml, 5 en la venta. Total S/ 14.00', 'Una menos');
      for (let i = 0; i < 5; i++) await p.tocar(`${linea(ID.gaseosa)} [data-menos]`);
      p.igual((await aviso()).texto, 'Quitó Gaseosa 500 ml. Total S/ 1.50', 'Quitada');
      // Descartada o devuelta con «Deshacer», el aviso no se queda con lo de antes: lo dice el aviso de la base
      await p.tocar('#pdv-descartar');
      p.igual((await aviso()).texto, '', 'Descartada, el aviso no repite la venta que ya no está');
      await p.tocar('Deshacer');
      p.igual((await aviso()).texto, '', 'Devuelta, tampoco dice lo de antes');
      // En el celular, con la venta a la vista y la lista escondida, el aviso sigue al alcance del lector
      await p.ancho(375);
      await p.tocar('#pdv-ver-venta');
      await p.tocar(`${linea(ID.agua)} [data-cantidad]`);
      await p.escribir('#pdv-cantidad', '2');
      await p.tocar('Listo');
      p.igual(await aviso(), { texto: 'Agua sin gas 625 ml, 2 en la venta. Total S/ 3.00', vivo: 'polite', paraElLector: true, escondido: true }, 'En «Ver la venta»');
      // Cobrada, tampoco: lo cobrado lo dice su título
      await p.tocar('#pdv-cobrar');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual((await aviso()).texto, '', 'Cobrada, el aviso no repite la venta que ya se fue');
    },
  },
  // La revisión del 10-dic: en el celular, la barra de abajo tapaba el final de la lista al aparecer
  {
    nombre: 'Propuesta: en el celular, la lista deja lugar a la barra de abajo: lo que está bajo el dedo no se mueve al aparecer, y el final de la lista se ve entero (EX-09)',
    async prueba(p) {
      const alFinal = () =>
        p.evaluar(() => {
          const c = document.querySelector('.contenido');
          c.scrollTop = c.scrollHeight;
          return true;
        });
      // El último producto de la lista: dónde está en la pantalla, y qué hay en su parte de más abajo, donde caería
      // la barra
      const ultimo = () =>
        p.evaluar(() => {
          const xs = document.querySelectorAll('[data-producto]');
          const f = xs[xs.length - 1];
          const r = f.getBoundingClientRect();
          const x = r.left + r.width / 2;
          const y = r.bottom - 4;
          const debajo = document.elementFromPoint(x, y);
          return { id: f.dataset.producto, arriba: Math.round(r.top), abajo: Math.round(r.bottom), x, y, debajo: debajo?.closest('[data-producto]')?.dataset.producto || debajo?.id || null };
        });
      // Toca, sin desplazar, lo que hay en ese punto de la pantalla, como un dedo
      const tocarEn = (x, y) =>
        p.evaluar((a, b) => {
          document.elementFromPoint(a, b).click();
          return true;
        }, x, y);
      const pie = () =>
        p.evaluar(() => {
          const x = document.querySelector('#pdv-pie');
          return x.hidden ? null : Math.round(x.getBoundingClientRect().top);
        });
      await abrir(p);
      await p.ancho(375);
      // Desde el 11-dic-2026 (pedido de la persona: como en el ERP) la barra está desde antes del primer toque, en cero:
      // ya no aparece encima de lo que se toca. Hasta ese día aparecía con el primer producto.
      p.cierto((await pie()) !== null, 'La barra está desde el principio');
      await alFinal();
      const antes = await ultimo();
      p.igual(antes.debajo, antes.id, 'Al final de la lista, el último producto se ve entero, sobre la barra');
      p.cierto(antes.abajo <= (await pie()), 'Y la barra no lo tapa');
      // El primer toque: la barra sigue donde estaba y el producto también, sin nada encima
      await tocarEn(antes.x, antes.y);
      p.cierto((await pie()) !== null, 'La barra sigue');
      p.igual(await ultimo(), antes, 'El último producto no se mueve y la barra no lo tapa');
      // Un segundo toque rápido en el mismo lugar suma otro, y no abre «Ver la venta»
      await tocarEn(antes.x, antes.y);
      p.cierto((await p.texto(linea(antes.id))).includes('2 ×'), 'El segundo toque suma otro');
      p.igual(await p.evaluar(() => document.querySelector('#pdv-lista').getClientRects().length > 0), true, 'Y la lista sigue a la vista');
      // Con la barra puesta, al final de la lista el último se ve entero, sobre la barra
      await alFinal();
      const conBarra = await ultimo();
      const barra = await pie();
      p.cierto(conBarra.debajo === conBarra.id && conBarra.abajo <= barra, `Con la barra, el último producto se ve entero sobre ella: ${JSON.stringify(conBarra)}, barra en ${barra}`);
      await p.capturar('pdv-barra-deja-lugar');
      // Cobrada, lo cobrado queda abajo, más alto que la barra. Al final de la lista, tocar el último empieza otra venta:
      // lo cobrado deja su lugar a la barra y la lista no baja
      await p.tocar('#pdv-cobrar-pie');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      await alFinal();
      const cobrada = await ultimo();
      p.igual(cobrada.debajo, cobrada.id, 'Con lo cobrado abajo, al final de la lista el último se ve entero');
      await tocarEn(cobrada.x, cobrada.y);
      p.igual(await p.evaluar(() => !!document.querySelector('#pdv-hecho')), false, 'Lo cobrado se fue');
      p.igual(await ultimo(), cobrada, 'El último producto no se mueve y la barra no lo tapa');
      await tocarEn(cobrada.x, cobrada.y);
      p.cierto((await p.texto(linea(cobrada.id))).includes('2 ×'), 'El segundo toque suma otro');
      // Dos ventas más, cobradas y empezadas desde el final de la lista: la lista sigue quieta, y el lugar que guarda
      // entre ella y la barra no crece de una venta a otra
      const hueco = async () => {
        await alFinal();
        const u = await ultimo();
        return (await pie()) - u.abajo;
      };
      const despuesDeUna = await hueco();
      for (const vez of [2, 3]) {
        await p.tocar('#pdv-cobrar-pie');
        await p.tocar('#pdv-confirmar');
        await p.esperar(() => document.querySelector('#pdv-hecho'));
        await alFinal();
        const otra = await ultimo();
        await tocarEn(otra.x, otra.y);
        p.igual(await ultimo(), otra, `En la venta ${vez}, el último producto no se mueve y la barra no lo tapa`);
        const h = await hueco();
        p.cierto(h <= despuesDeUna, `En la venta ${vez}, entre la lista y la barra quedan ${h} px; después de la primera, ${despuesDeUna}`);
      }
    },
  },
  {
    nombre: 'Propuesta: «Le faltan» se ve sin desplazar, junto a lo recibido, a 375 y a 1280 (EX-04)',
    async prueba(p) {
      // El aviso, entero dentro de lo que se ve del panel con su cuerpo sin desplazar, y en el campo de lo recibido
      const mirar = () =>
        p.evaluar(() => {
          const cuerpo = document.querySelector('#pdv-cobro');
          cuerpo.scrollTop = 0;
          const v = cuerpo.getBoundingClientRect();
          const f = document.querySelector('#pdv-falta');
          const r = f.getBoundingClientRect();
          const recibido = document.querySelector('#pdv-recibido');
          return {
            texto: f.textContent.slice(0, 18),
            aLaVista: r.height > 0 && r.top >= v.top && r.bottom <= Math.min(v.bottom, innerHeight),
            junto: f.closest('.campo') === recibido.closest('.campo') && r.top >= recibido.getBoundingClientRect().bottom,
            describe: (recibido.getAttribute('aria-describedby') || '').split(/\s+/).includes('pdv-falta'),
          };
        });
      for (const ancho of [375, 1280]) {
        await abrir(p);
        await p.ancho(ancho);
        await buscarYTocar(p, 'balon', ID.gas);
        await p.tocar(producto(ID.gas));
        await p.tocar(ancho === 375 ? '#pdv-cobrar-pie' : '#pdv-cobrar');
        await p.escribir('#pdv-recibido', '100');
        p.igual(await mirar(), { texto: 'Le faltan S/ 20.00', aLaVista: true, junto: true, describe: true }, `A ${ancho}`);
        if (ancho === 375) await p.capturar('pdv-le-faltan');
        await p.escribir('#pdv-recibido', '200');
        p.igual(await p.texto('#pdv-falta'), '', `A ${ancho}, con S/ 200 el aviso se va`);
      }
    },
  },
  // La revisión independiente del 10-dic: la tarjeta de la venta también se rehace en cada cambio, y el foco se perdía
  {
    nombre: 'Propuesta: quitar o cambiar cuántos lleva no pierde el foco: con el ratón, el lector sigue en el buscador; con el teclado, el foco queda en la venta (EX-09)',
    async prueba(p) {
      const leer = async (codigo) => {
        for (const c of codigo) await p.tecla(c);
        await p.tecla('Enter');
      };
      const foco = () =>
        p.evaluar(() => {
          const a = document.activeElement;
          const l = a && a.closest('[data-linea]');
          return {
            id: (a && a.id) || null,
            linea: l ? l.getAttribute('data-linea') : null,
            // Desde el 11-dic-2026 (pedido de la persona: el paso «− n +» del ERP) se quita con «−»; hasta ese día, con
            // una «×» aparte (data-quitar)
            control: a && a.hasAttribute('data-menos') ? 'menos' : a && a.hasAttribute('data-cantidad') ? 'cantidad' : a && a.hasAttribute('data-mas') ? 'mas' : null,
          };
        });
      const enfocar = (s) =>
        p.evaluar((x) => {
          document.querySelector(x).focus();
          return true;
        }, s);
      // Con el ratón, en la computadora: el cursor no sale del buscador y el lector sigue escribiendo ahí
      await abrir(p);
      await p.ancho(1280);
      await leer('2000000000042');
      await leer('2000000000011');
      await leer('2000000000059');
      p.igual(await lineasEnPantalla(p), 3, 'Tres lecturas, tres líneas');
      await p.tocar(`${linea(ID.gaseosa)} [data-menos]`);
      p.igual(await lineasEnPantalla(p), 2, 'La gaseosa, que era una, se quita con «−»');
      p.igual((await foco()).id, 'pdv-buscar', 'Quitada la gaseosa con el ratón, el cursor sigue en el buscador');
      await leer('2000000000035');
      p.cierto((await p.texto(linea(ID.evaporada))).includes('1 × S/ 4.20'), 'Y la lectura siguiente entra');
      await p.tocar(`${linea(ID.arroz)} [data-cantidad]`);
      await p.escribir('#pdv-cantidad', '3');
      await p.tocar('Listo');
      p.cierto((await p.texto(linea(ID.arroz))).includes('3 × S/ 4.80'), 'Tres arroces');
      p.igual((await foco()).id, 'pdv-buscar', 'Cambiado cuántos lleva con el ratón, el cursor vuelve al buscador');
      await leer('2000000000042');
      p.cierto((await p.texto(linea(ID.gaseosa))).includes('1 × S/ 2.50'), 'Y la lectura siguiente entra');
      await p.tocar('#pdv-descartar');
      p.igual((await foco()).id, 'pdv-buscar', 'Descartada con el ratón, también');
      // Con el teclado: el foco queda en la misma línea, o pasa a la de al lado si la quitó
      await abrir(p);
      for (const id of [ID.gaseosa, ID.agua, ID.pan]) await p.tocar(producto(id));
      await enfocar(`${linea(ID.agua)} [data-cantidad]`);
      await p.tecla('Enter');
      await p.escribir('#pdv-cantidad', '4');
      await p.tecla('Enter');
      p.cierto((await p.texto(linea(ID.agua))).includes('4 × S/ 1.50'), 'Cuatro aguas');
      p.igual(await foco(), { id: null, linea: ID.agua, control: 'cantidad' }, 'El foco vuelve a cuántos lleva del agua');
      // Con «−» del paso: resta uno y el foco se queda; al quitar la línea, pasa a la de al lado
      await enfocar(`${linea(ID.agua)} [data-menos]`);
      await p.tecla('Enter');
      p.cierto((await p.texto(linea(ID.agua))).includes('3 × S/ 1.50'), 'Tres aguas');
      p.igual(await foco(), { id: null, linea: ID.agua, control: 'menos' }, 'El foco se queda en «−» del agua');
      for (let i = 0; i < 3; i++) await p.tecla('Enter');
      p.igual(await foco(), { id: null, linea: ID.pan, control: 'menos' }, 'Quitada el agua, el foco pasa a «−» de la línea siguiente');
      await p.tecla('Enter');
      p.igual(await foco(), { id: null, linea: ID.gaseosa, control: 'menos' }, 'Quitado el pan, que era la última, a la de arriba');
      await p.tecla('Enter');
      p.igual((await foco()).id, 'pdv-buscar', 'Vacía la venta, el foco vuelve al buscador');
      // «+» también deja el foco donde estaba
      await p.tocar(producto(ID.pan));
      await enfocar(`${linea(ID.pan)} [data-mas]`);
      await p.tecla('Enter');
      p.igual(await foco(), { id: null, linea: ID.pan, control: 'mas' }, 'Con «+», el foco se queda en «+»');
    },
  },
  {
    nombre: 'Propuesta: al cobrar o vaciar la venta desde «Ver la venta», la lista vuelve donde estaba; en la computadora, lo cobrado se ve sin desplazar y sin espacio de más (EX-09)',
    async prueba(p) {
      const donde = () =>
        p.evaluar(() => ({ arriba: document.querySelector('.contenido').scrollTop, hueco: document.querySelector('#pdv-hueco').style.height }));
      const bajarA = (y) =>
        p.evaluar((n) => {
          const c = document.querySelector('.contenido');
          c.scrollTop = n;
          return c.scrollTop;
        }, y);
      const clic = (s) =>
        p.evaluar((x) => {
          document.querySelector(x).click();
          return true;
        }, s);
      // En el celular, la venta larga se cobra desde abajo de «Ver la venta»
      await abrir(p);
      await p.ancho(375);
      for (const id of [ID.arroz, ID.azucar, ID.aceite, ID.huevo, ID.evaporada, ID.fresca]) await p.tocar(producto(id));
      const y = await bajarA(150);
      await clic('#pdv-ver-venta');
      // De la revisión independiente del 11-dic-2026: con una venta larga, el total y «Cobrar» quedaban debajo del
      // menú. Su pie queda pegado sobre el menú, como en el ERP, arriba y al final de la venta
      p.igual([await aLaVista(p, '#pdv-total'), await aLaVista(p, '#pdv-cobrar')], [true, true], 'Arriba de la venta, el total y «Cobrar» se ven');
      await bajarA(100000);
      p.igual([await aLaVista(p, '#pdv-total'), await aLaVista(p, '#pdv-cobrar')], [true, true], 'Y al final también');
      await clic('#pdv-cobrar');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual(await donde(), { arriba: y, hueco: '' }, 'Cobrada, la lista vuelve donde estaba, sin espacio de más');
      p.cierto(await aLaVista(p, '#pdv-hecho'), 'Y lo cobrado se ve');
      // Quitar la única línea desde «Ver la venta» también vuelve a la lista donde estaba
      await p.tocar(producto(ID.gaseosa));
      const y2 = await bajarA(100);
      await clic('#pdv-ver-venta');
      // Con «−» del paso desde el 11-dic-2026 (pedido de la persona: como en el ERP); hasta ese día, con una «×» aparte
      await p.tocar(`${linea(ID.gaseosa)} [data-menos]`);
      p.igual((await donde()).arriba, y2, 'Vacía, la lista vuelve donde estaba');
      // En la computadora, una venta larga con una categoría corta: «Cobrar» queda abajo, y lo cobrado se trae a la vista
      await abrir(p);
      await p.ancho(1280);
      for (const id of Object.values(ID)) await p.tocar(producto(id));
      await p.tocar('[data-categoria="Gas"]');
      await bajarA(100000);
      await clic('#pdv-cobrar');
      // Pagan S/ 93.70 con S/ 100.00. Desde el 11-dic-2026 (pedido de la persona: la venta cobrada como la del ERP)
      // lo justo dice «Cobrado» sin el panel del vuelto, como el ERP dice «Cobró»; hasta ese día esta prueba cobraba
      // lo justo y miraba un vuelto de S/ 0.00. Con vuelto, lo cobrado es más alto: el caso es más exigente
      await p.tocar('[data-recibido="10000"]');
      await p.tocar('#pdv-confirmar');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.cierto(await aLaVista(p, '#pdv-hecho'), 'Cobrada, el título de lo cobrado se ve');
      p.cierto(await aLaVista(p, '#pdv-venta .pdv-vuelto'), 'Y el vuelto también');
      p.igual(await p.evaluar(() => document.querySelector('#pdv-hueco').offsetHeight), 0, 'Y junto a la lista no queda espacio de más');
    },
  },
  {
    nombre: 'Propuesta: después de pasar por el Punto de venta, apretar con el ratón una categoría de «Registrar gasto» funciona como en cualquier pantalla',
    async prueba(p) {
      await abrir(p);
      await p.ancho(1280);
      await p.ir('#gastos/nuevo');
      const r = await p.evaluar(() => {
        const b = document.querySelector('.contenido [data-categoria]');
        if (!b) return 'no hay categorías';
        const ev = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
        b.dispatchEvent(ev);
        return ev.defaultPrevented;
      });
      p.igual(r, false, 'El ratón sobre una categoría de gasto sigue como en cualquier pantalla');
    },
  },
  // Pedido de la persona del 11-dic-2026: el Punto de venta como el del ERP. Lo que sigue lo pide ese diseño.
  {
    nombre: 'Propuesta: como en el ERP, cada producto es un cuadro con el ícono de su categoría, su nombre y su precio, y «N en la venta» va en el cuadro del ícono, sin taparlo y sin mover nada (EX-09)',
    async prueba(p) {
      const mirar = (id) =>
        p.evaluar((s, f) => {
          const { rgb, contraste, token, fondo } = new Function(`return ${f}`)();
          const b = document.querySelector(s);
          const r = (x) => x.getBoundingClientRect();
          const visto = (x) => !!x && x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden';
          const icono = b.querySelector('.pdv-producto__cuadro');
          const nombre = b.querySelector('strong');
          const precio = b.querySelector('.monto');
          const marca = b.querySelector('.pdv-producto__cuantos');
          // Dónde está cada cuadro dentro de la rejilla, sin contar cuánto se deslizó (en la computadora la rejilla se
          // desliza sola, y tocar un cuadro lo trae al medio)
          const lista = document.querySelector('#pdv-lista');
          const pagina = r(lista).top - lista.scrollTop;
          const dentro = (a, c) => a.top >= c.top - 0.5 && a.bottom <= c.bottom + 0.5 && a.left >= c.left - 0.5 && a.right <= c.right + 0.5;
          return {
            boton: b.tagName === 'BUTTON',
            // De arriba abajo: el ícono, el nombre y el precio
            orden: !!icono && !!nombre && !!precio && r(icono).bottom <= r(nombre).top + 0.5 && r(nombre).bottom <= r(precio).top + 0.5,
            seToca: r(b).width >= 48 && r(b).height >= 48,
            letra: [nombre, precio].every((x) => parseFloat(getComputedStyle(x).fontSize) >= 13),
            marca: visto(marca) ? window.__pruebas.norma(marca.innerText) : '',
            sobreElIcono: visto(marca) ? dentro(r(marca), r(icono)) && !(() => { const a = r(marca), c = r(icono.querySelector('svg')); return a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; })() : null,
            legible: visto(marca) ? contraste(getComputedStyle(marca).color, fondo(marca)) >= 4.5 : null,
            // En la venta, su borde va en tinta, como lo elegido; fuera de ella, no
            enTinta: rgb(getComputedStyle(b).borderTopColor).join() === token('--foreground'),
            todos: [...document.querySelectorAll('[data-producto]')].map((x) => `${Math.round(r(x).top - pagina)},${Math.round(r(x).left)},${Math.round(r(x).height)}`).join(' '),
          };
        }, producto(id), COLOR);
      for (const ancho of [1280, 375]) {
        await abrir(p);
        await p.ancho(ancho);
        const antes = await mirar(ID.gaseosa);
        p.igual(
          { ...antes, todos: undefined },
          { boton: true, orden: true, seToca: true, letra: true, marca: '', sobreElIcono: null, legible: null, enTinta: false, todos: undefined },
          `A ${ancho}, un botón con el ícono arriba, el nombre y el precio, sin marca mientras no está en la venta`,
        );
        await p.tocar(producto(ID.gaseosa));
        // El borde cambia de color con una transición: se mide cuando termina
        await p.esperar(() => document.getAnimations().every((a) => a.playState !== 'running'));
        const uno = await mirar(ID.gaseosa);
        p.igual([uno.marca, uno.sobreElIcono, uno.legible, uno.enTinta], ['1 en la venta', true, true, true], `A ${ancho}, «1 en la venta» va en el cuadro del ícono sin taparlo, se lee, y el cuadro queda marcado en tinta`);
        p.igual(uno.todos, antes.todos, `A ${ancho}, ningún cuadro se movió ni cambió de alto`);
        await p.tocar(producto(ID.gaseosa));
        p.igual((await mirar(ID.gaseosa)).marca, '2 en la venta', `A ${ancho}, el segundo toque dice 2`);
        // Con dos cifras la marca es más ancha, y tampoco tapa el ícono
        await p.evaluar((s) => { for (let i = 0; i < 10; i++) document.querySelector(s).click(); return true; }, producto(ID.gaseosa));
        p.igual([(await mirar(ID.gaseosa)).marca, (await mirar(ID.gaseosa)).sobreElIcono], ['12 en la venta', true], `A ${ancho}, «12 en la venta» tampoco tapa el ícono`);
        p.igual((await mirar(ID.gaseosa)).todos, antes.todos, `A ${ancho}, tampoco se movió nada`);
      }
    },
  },
  {
    nombre: 'Propuesta: en la computadora, la venta va a la derecha a todo el alto: vacía dice cómo empezar, y abajo quedan cuántos productos, el total y «Cobrar» con el total a todo el ancho (EX-09)',
    async prueba(p) {
      const panel = () =>
        p.evaluar(() => {
          const v = document.querySelector('#pdv-venta');
          const c = document.querySelector('.contenido');
          const cobrar = document.querySelector('#pdv-cobrar');
          const r = v.getBoundingClientRect();
          const cr = c.getBoundingClientRect();
          const abajo = cr.bottom - parseFloat(getComputedStyle(c).paddingBottom);
          const caja = cobrar.parentElement;
          const e = getComputedStyle(caja);
          return {
            arriba: Math.abs(r.top - document.querySelector('#pdv-buscar').getBoundingClientRect().top) <= 1,
            hastaAbajo: Math.abs(r.bottom - abajo) <= 1,
            sinDesplazar: c.scrollHeight <= c.clientHeight + 1,
            aTodoElAncho: Math.abs(cobrar.getBoundingClientRect().width - (caja.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight))) <= 1 && caja.getBoundingClientRect().width >= r.width - 2,
            cobrar: [window.__pruebas.norma(cobrar.innerText), cobrar.disabled],
          };
        });
      await abrir(p);
      await p.ancho(1280);
      p.igual(await panel(), { arriba: true, hastaAbajo: true, sinDesplazar: true, aTodoElAncho: true, cobrar: ['Cobrar S/ 0.00', true] }, 'Vacía: a la derecha, de arriba abajo, con «Cobrar S/ 0.00» sin poder tocarse');
      const vacia = await p.texto('#pdv-venta');
      p.cierto(vacia.includes('Toque un producto o escanee su código'), `Dice cómo empezar: ${vacia}`);
      p.cierto(vacia.includes('0 productos'), 'Y cuántos productos lleva');
      p.cierto((await p.texto('#pdv-total')).includes('S/ 0.00'), 'Y el total');
      await p.capturar('pdv-computadora-vacia');
      await p.tocar(producto(ID.gaseosa));
      p.cierto((await p.texto('#pdv-venta')).includes('1 producto'), 'Con uno, «1 producto»');
      p.igual((await panel()).cobrar, ['Cobrar S/ 2.50', false], 'Y «Cobrar S/ 2.50» se toca');
      // Con los diez en la venta, la lista de la venta se desliza dentro de la tarjeta: el total y «Cobrar» siguen a
      // la vista, abajo, y la página no se desplaza
      for (const id of Object.values(ID)) await p.tocar(producto(id));
      p.igual(await lineasEnPantalla(p), 10, 'Diez líneas');
      const llena = await panel();
      p.igual([llena.hastaAbajo, llena.sinDesplazar, llena.aTodoElAncho], [true, true, true], 'La tarjeta no crece y la página no se desplaza');
      p.igual([await aLaVista(p, '#pdv-total'), await aLaVista(p, '#pdv-cobrar'), await aLaVista(p, '#pdv-descartar')], [true, true, true], 'El total, «Cobrar» y «Descartar» siguen a la vista');
      await p.capturar('pdv-computadora-llena');
    },
  },
  {
    nombre: 'Propuesta: el buscador dice «Busque o escanee»: en la computadora, «/» lo enfoca; en el celular, a su lado va «Escanear con la cámara» (RNF-POR-02)',
    async prueba(p) {
      const visto = (s) => p.evaluar((x) => { const e = document.querySelector(x); return !!e && e.getClientRects().length > 0; }, s);
      await abrir(p);
      await p.ancho(1280);
      p.igual(await p.evaluar(() => document.querySelector('#pdv-buscar').placeholder), 'Busque o escanee', 'El buscador dice «Busque o escanee»');
      p.igual([await visto('#pdv-escanear'), await visto('.buscador kbd')], [false, true], 'En la computadora no hay cámara, y el buscador muestra su tecla');
      // Con el foco en otra parte, «/» lleva al buscador sin escribirse en él
      await p.evaluar(() => {
        document.querySelector('[data-producto]').focus();
        return true;
      });
      await p.tecla('/');
      p.igual(await p.evaluar(() => [document.activeElement.id, document.activeElement.value]), ['pdv-buscar', ''], '«/» enfoca el buscador');
      // En el buscador, «/» se escribe como cualquier letra
      await p.escribir('#pdv-buscar', 'ab');
      await p.tecla('/');
      p.igual(await p.evaluar(() => document.querySelector('#pdv-buscar').value), 'ab/', 'En el buscador, «/» se escribe');
      // En el celular, el botón de la cámara, al lado del buscador y de 48 por 48 (EX-18). En la maqueta no hay
      // cámara: tocarlo lee el código de uno de los productos que tienen código, como en el ERP
      await abrir(p);
      await p.ancho(375);
      p.igual([await visto('#pdv-escanear'), await visto('.buscador kbd')], [true, false], 'En el celular, la cámara y no la tecla');
      p.igual(
        await p.evaluar(() => {
          const b = document.querySelector('#pdv-escanear').getBoundingClientRect();
          const q = document.querySelector('#pdv-buscar').getBoundingClientRect();
          return [b.width >= 48 && b.height >= 48, b.left >= q.right, Math.abs((b.top + b.bottom) / 2 - (q.top + q.bottom) / 2) <= 1, document.querySelector('#pdv-escanear').getAttribute('aria-label')];
        }),
        [true, true, true, 'Escanear con la cámara'],
        'A la derecha del buscador, a su altura, de 48 por 48 y con su nombre',
      );
      await p.tocar('#pdv-escanear');
      const leido = await p.evaluar(() => document.querySelector('[data-linea]')?.dataset.linea);
      p.igual(await lineasEnPantalla(p), 1, 'Leyó un producto');
      p.cierto(!!productos().find((x) => x.id === leido)?.codigo, `Uno con código: ${leido}`);
      p.cierto((await p.evaluar(() => document.querySelector('#pdv-aviso').textContent)).startsWith(productos().find((x) => x.id === leido).nombre), 'El aviso dice cuál');
      p.igual(await p.texto('#pdv-ver-venta'), 'La venta (1)', 'Y la barra de abajo lo cuenta');
    },
  },
  {
    nombre: 'Propuesta: con la caja abierta, el Punto de venta dice arriba desde cuándo, con su ícono en el verde de lo correcto (EX-18)',
    async prueba(p) {
      const caja = () =>
        p.evaluar((f) => {
          const { rgb, contraste, token, fondo } = new Function(`return ${f}`)();
          const x = document.querySelector('.pdv-caja');
          if (!x) return null;
          const svg = x.querySelector('svg');
          return {
            texto: window.__pruebas.norma(x.innerText),
            verde: !!svg && rgb(getComputedStyle(svg).color).join() === token('--success'),
            seVe: !!svg && contraste(getComputedStyle(svg).color, fondo(x)) >= 3,
            dentroDeLaCabeza: !!x.closest('.cabeza'),
          };
        }, COLOR);
      // Abierta hoy a las 8:00, dos horas antes de las 10:00 de la prueba; dicha como en la Caja (caja.js)
      await abrir(p, { caja: 'abierta' });
      for (const tema of ['claro', 'oscuro']) {
        await p.tema(tema);
        await p.esperar(() => document.getAnimations().every((a) => a.playState !== 'running'));
        p.igual(await caja(), { texto: 'Caja abierta hoy a las 8:00 a. m.', verde: true, seVe: true, dentroDeLaCabeza: true }, `En ${tema}, bajo el título`);
      }
      await p.tema('claro');
      // Con la caja apagada no la nombra (RF-CAJ-07, pdv 12)
      await abrir(p);
      p.igual(await caja(), null, 'Con la caja apagada, nada');
    },
  },
  // De la revisión independiente del 11-dic-2026: la búsqueda sin resultados era una línea gris, sin un primer paso
  {
    nombre: 'Propuesta: si la búsqueda no encuentra nada, lo dice y ofrece crear el producto (EX-14)',
    async prueba(p) {
      await abrir(p);
      await p.escribir('#pdv-buscar', 'quinua');
      await p.ver('No encontramos «quinua»');
      await p.ver('Pruebe con otra palabra o con su código');
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-producto]').length), 0, 'Ningún producto');
      await p.tocar('Crear el producto');
      await p.esperar(() => location.hash === '#productos/nuevo');
    },
  },
  // Los dos colores nuevos que la persona aprobó el 11-dic-2026 («Los dos»): uno es un tinte suave por categoría en el
  // cuadro de cada producto, que hace de foto (la propuesta de tokens, al comienzo de estilo.css). El tinte es un dato de la categoría
  // (D.tintesDeCategoria, por C.tinteDeCategoria); una categoría sin tinte, «Otros» o una que agregue el dueño, queda gris.
  {
    nombre: 'Propuesta: cada producto lleva en su cuadro el tinte de su categoría (C.tinteDeCategoria), con el ícono a 4.5 a 1; dos categorías vecinas en la fila llevan tintes distintos, una sin tinte queda gris, y el cuadro que está en la venta se sigue notando con su borde en tinta y «N en la venta», en claro y en oscuro (EX-18)',
    async prueba(p) {
      // Un producto de cada categoría de fábrica, «Otros» y una que agregó el dueño (Gas); sin ventas, «Lo que más vende»
      // los muestra a todos
      const categorias = ['Abarrotes', 'Bebidas', 'Lácteos', 'Panadería', 'Golosinas', 'Limpieza', 'Cuidado personal', 'Otros', 'Gas'];
      const prods = categorias.map((c, i) => ({ id: `pro-t${i + 1}`, nombre: `Producto de ${c}`, precio: 100 + i, costo: 50, categoria: c, codigo: null, estado: 'activo' }));
      const mirar = () =>
        p.evaluar((f) => {
          const { rgb, contraste, token } = new Function(`return ${f}`)();
          // El tono en grados, como lo cuenta HSL (el mismo de base.prueba.js); un gris, null
          const grados = (color) => {
            const [r, g, b] = rgb(color).map((x) => x / 255);
            const mas = Math.max(r, g, b);
            const d = mas - Math.min(r, g, b);
            if (d < 0.08) return null;
            const h = mas === r ? ((g - b) / d) % 6 : mas === g ? (b - r) / d + 2 : (r - g) / d + 4;
            return (h * 60 + 360) % 360;
          };
          const entre = (x, y) => {
            const [a, b] = [grados(x), grados(y)];
            if (a === null || b === null) return 0;
            const d = Math.abs(a - b);
            return Math.round(Math.min(d, 360 - d));
          };
          // Cómo se ve cada tinte, de una muestra con su clase puesta en la misma pantalla
          const muestra = (t) => {
            const x = document.createElement('span');
            x.className = `tinte--${t}`;
            x.style.cssText = 'background: var(--tinte-fondo, transparent); color: var(--tinte, transparent)';
            document.querySelector('.contenido').appendChild(x);
            const e = getComputedStyle(x);
            const r = { fondo: rgb(e.backgroundColor).join(), icono: rgb(e.color).join(), fondoCss: e.backgroundColor };
            x.remove();
            return r;
          };
          const gris = { fondo: token('--muted'), icono: token('--muted-foreground') };
          const cuadros = [...document.querySelectorAll('#pdv-lista [data-producto]')].map((b) => {
            const p2 = C.lista('productos').find((x) => x.id === b.dataset.producto);
            const tinte = C.tinteDeCategoria ? C.tinteDeCategoria(p2.categoria) : undefined;
            const m = b.querySelector('.pdv-producto__cuadro');
            const svg = m.querySelector('svg');
            const fondo = rgb(getComputedStyle(m).backgroundColor).join();
            const icono = rgb(getComputedStyle(svg).color).join();
            const esperado = tinte ? muestra(tinte) : gris;
            return {
              categoria: p2.categoria,
              tinte,
              comoSuTinte: fondo === esperado.fondo && icono === esperado.icono,
              icono: contraste(getComputedStyle(svg).color, getComputedStyle(m).backgroundColor),
            };
          });
          // La fila de categorías, sin «Lo que más vende», que no es una categoría
          const fila = [...document.querySelectorAll('#pdv-categorias [data-categoria]')]
            .filter((b) => window.__pruebas.norma(b.innerText) !== 'Lo que más vende')
            .map((b) => window.__pruebas.norma(b.innerText))
            .map((n) => ({ nombre: n, tinte: C.tinteDeCategoria ? C.tinteDeCategoria(n) : undefined }));
          const vecinas = [];
          fila.forEach((x, i) => {
            const y = fila[i + 1];
            if (!y || !x.tinte || !y.tinte) return;
            vecinas.push({ par: `${x.nombre}/${y.nombre}`, distintos: x.tinte !== y.tinte, grados: entre(muestra(x.tinte).fondoCss, muestra(y.tinte).fondoCss) });
          });
          return { cuadros, fila: fila.map((x) => `${x.nombre}: ${x.tinte}`), vecinas };
        }, COLOR);
      for (const ancho of [1280, 375]) {
        for (const tema of ['claro', 'oscuro']) {
          await abrir(p, { prods });
          await p.ancho(ancho);
          await p.tema(tema);
          await p.esperar(() => document.getAnimations().every((a) => a.playState !== 'running'));
          const donde = `A ${ancho}, en ${tema}`;
          const r = await mirar();
          p.igual(r.cuadros.length, categorias.length, `${donde}, se ven los ${categorias.length} productos`);
          p.igual(r.cuadros.filter((x) => !['Otros', 'Gas'].includes(x.categoria) && !x.tinte).map((x) => x.categoria), [], `${donde}, productos de una categoría de fábrica sin tinte`);
          p.igual(r.cuadros.filter((x) => !x.comoSuTinte).map((x) => `${x.categoria} (${x.tinte})`), [], `${donde}, cuadros que no llevan el tinte de su categoría, o el gris si no tiene`);
          p.igual(r.cuadros.filter((x) => ['Otros', 'Gas'].includes(x.categoria)).map((x) => [x.categoria, x.tinte]).sort(), [['Gas', null], ['Otros', null]], `${donde}, «Otros» y Gas, sin tinte, quedan en gris`);
          p.igual(r.cuadros.filter((x) => !(x.icono >= 4.5)).map((x) => `${x.categoria}: ${x.icono} a 1`), [], `${donde}, cuadros con el ícono a menos de 4.5 a 1 de su fondo`);
          // Las siete categorías de fábrica con tinte, en su orden, dan seis pares vecinos
          p.cierto(r.vecinas.length >= 6, `${donde}, la fila tiene las categorías de fábrica con su tinte: ${JSON.stringify(r.fila)}`);
          p.igual(r.vecinas.filter((x) => !x.distintos || x.grados < 25).map((x) => `${x.par}: ${x.grados} grados`), [], `${donde}, categorías vecinas con el mismo tinte o a menos de 25 grados`);
        }
      }
      // En la venta, el cuadro se sigue notando sobre su tinte: el borde en tinta y «1 en la venta», que se lee y se
      // separa del tinte
      for (const tema of ['claro', 'oscuro']) {
        await abrir(p, { prods });
        await p.ancho(1280);
        await p.tema(tema);
        await p.tocar(producto('pro-t2'));
        await p.esperar(() => document.getAnimations().every((a) => a.playState !== 'running'));
        const r = await p.evaluar((s, f) => {
          const { rgb, contraste, token, fondo } = new Function(`return ${f}`)();
          const b = document.querySelector(s);
          const marca = b.querySelector('.pdv-producto__cuantos');
          const cuadro = b.querySelector('.pdv-producto__cuadro');
          const otro = document.querySelector('[data-producto="pro-t3"]');
          return {
            marca: window.__pruebas.norma(marca.innerText),
            enTinta: rgb(getComputedStyle(b).borderTopColor).join() === token('--foreground'),
            otroSinTinta: rgb(getComputedStyle(otro).borderTopColor).join() !== token('--foreground'),
            seLee: contraste(getComputedStyle(marca).color, fondo(marca)) >= 4.5,
            sobreElTinte: contraste(getComputedStyle(marca).backgroundColor, getComputedStyle(cuadro).backgroundColor) >= 3,
          };
        }, producto('pro-t2'), COLOR);
        p.igual(r, { marca: '1 en la venta', enTinta: true, otroSinTinta: true, seLee: true, sobreElTinte: true }, `En ${tema}, el cuadro en la venta lleva su borde en tinta y «1 en la venta», que se lee y se separa de su tinte`);
      }
      await p.tema('claro');
    },
  },
  // 70
  {
    /* Revisión independiente del 11-dic-2026 (A1): con la tecla Enter apretada, el lector o el teclado repiten Enter.
       El cobro se abría con el foco en el medio de pago y la repetición cobraba sin que nadie viera el monto. */
    nombre: 'Propuesta: un Enter sostenido no cobra: el cobro se abre con el cursor en «¿Con cuánto le pagan?», con su texto elegido, y la repetición de Enter no confirma',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.escribir('#pdv-buscar', '');
      // El primer Enter abre el cobro; las repeticiones de la misma tecla caen donde quedó el foco
      await p.tecla('Enter');
      await p.esperar(() => document.querySelector('#pdv-confirmar'));
      const foco = await p.evaluar(() => {
        const a = document.activeElement;
        return { id: a.id, elegido: a.selectionStart === 0 && a.selectionEnd === a.value.length && a.value.length > 0 };
      });
      p.igual(foco, { id: 'pdv-recibido', elegido: true }, 'El cursor está en lo recibido, con su texto elegido');
      await p.evaluar(() => {
        for (let i = 0; i < 3; i++) document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true }));
        return true;
      });
      await p.esperar(300);
      p.igual(await ventas(p), [], 'La repetición de Enter no guarda nada');
      p.cierto(await p.evaluar(() => !!document.querySelector('#pdv-confirmar')), 'El cobro sigue abierto');
      // Lo que se escribe reemplaza lo elegido
      await p.tecla('1');
      await p.tecla('0');
      p.igual(await p.evaluar(() => document.querySelector('#pdv-recibido').value), '10', 'Escribir «10» reemplaza lo justo');
      // En el buscador, la repetición tampoco abre ni cobra
      await p.tecla('Escape');
      await p.esperar(() => !document.querySelector('#pdv-confirmar'));
      await p.evaluar(() => {
        const q = document.querySelector('#pdv-buscar');
        q.focus();
        q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true }));
        return true;
      });
      await p.esperar(300);
      p.cierto(await p.evaluar(() => !document.querySelector('#pdv-confirmar')), 'Una repetición en el buscador no abre el cobro');
    },
  },
  // 71
  {
    /* Revisión independiente del 11-dic-2026 (A1): Enter sobre el medio de pago (un radio) cobraba. Ahora lleva al
       monto de ese pago, o a «Confirmar cobro» si no hay monto que escribir. */
    nombre: 'Propuesta: Enter en el medio de pago no cobra: lleva a lo recibido o, si nada cae en la caja, a «Confirmar cobro»',
    async prueba(p) {
      await abrir(p);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.tocar('#pdv-cobrar');
      await p.evaluar(() => document.querySelector('#pdv-cobro input[type="radio"]:checked').focus());
      await p.tecla('Enter');
      await p.esperar(300);
      p.igual(await ventas(p), [], 'Enter en Efectivo no guarda nada');
      p.igual(await p.evaluar(() => document.activeElement.id), 'pdv-recibido', 'Lleva a lo recibido');
      await p.tocar('#pdv-cobro .pildora:has(input[value="yape"])');
      await p.evaluar(() => document.querySelector('#pdv-cobro input[type="radio"][value="yape"]').focus());
      await p.tecla('Enter');
      await p.esperar(300);
      p.igual(await ventas(p), [], 'Enter en Yape no guarda nada');
      p.igual(await p.evaluar(() => document.activeElement.id), 'pdv-confirmar', 'Lleva a «Confirmar cobro»: no hay nada que recibir');
      await p.tecla('Enter');
      await p.esperar(() => document.querySelector('#pdv-hecho'));
      p.igual((await ventas(p)).map((v) => v.cobros.map((c) => c.medio)), [['yape']], 'Enter en «Confirmar cobro» cobra por Yape');
    },
  },
  // 72
  {
    /* Revisión independiente del 11-dic-2026 (M1): en el celular, «Confirmar cobro» queda donde, al cerrarse el
       cobro, está el menú de abajo, y el segundo toque de un doble toque abría otra pantalla y escondía el vuelto. La
       prueba 28 daba dos click() al botón ya quitado: probaba el candado, no lo que queda bajo el dedo. */
    nombre: 'Propuesta: un doble toque en «Confirmar cobro» cobra una vez, y el segundo toque no llega a lo que queda debajo: el vuelto sigue a la vista, a 375 y a 1280 (EX-09, RF-VEN-05)',
    async prueba(p) {
      for (const ancho of [375, 1280]) {
        await abrir(p);
        await p.ancho(ancho);
        await buscarYTocar(p, 'balon', ID.gas);
        await p.tocar(producto(ID.gas));
        await p.tocar(ancho < 768 ? '#pdv-cobrar-pie' : '#pdv-cobrar');
        await p.escribir('#pdv-recibido', '200');
        const punto = await p.evaluar(() => {
          const r = document.querySelector('#pdv-confirmar').getBoundingClientRect();
          return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
        });
        await p.dobleToque('#pdv-confirmar');
        await p.esperar(() => document.querySelector('#pdv-hecho'));
        await p.esperar(300);
        const r = await p.evaluar((x, y) => {
          const d = document.elementFromPoint(x, y);
          const tocable = d && d.closest('a, button, input, select, label, summary, [role="button"]');
          return {
            ruta: location.hash,
            debajo: tocable ? (tocable.innerText || tocable.getAttribute('aria-label') || tocable.tagName).trim() : '',
            modal: !!document.querySelector('.modal'),
          };
        }, punto.x, punto.y);
        const v = await ventas(p);
        p.igual(v.length, 1, `A ${ancho}, una sola venta`);
        p.igual([r.ruta, r.modal], ['#vender', false], `A ${ancho}, el segundo toque no abrió nada (en ese punto quedó: ${r.debajo || 'nada que se toque'})`);
        p.cierto(await aLaVista(p, '#pdv-hecho'), `A ${ancho}, lo cobrado sigue a la vista`);
        const cobrado = await p.evaluar(() => {
          const t = document.querySelector('#pdv-hecho').closest('section, .tarjeta');
          const v = t && t.querySelector('.pdv-vuelto');
          const r = v && v.getBoundingClientRect();
          const c = document.querySelector('.contenido').getBoundingClientRect();
          return { dice: v ? v.innerText.replace(/\s/g, ' ') : '', seVe: !!r && r.top >= c.top - 0.5 && r.bottom <= innerHeight + 0.5 };
        });
        p.cierto(cobrado.dice.includes('S/ 80.00') && cobrado.seVe, `A ${ancho}, el vuelto de S/ 80.00, a la vista: ${JSON.stringify(cobrado)}`);
        // Un toque suelto, después, responde enseguida (EX-20)
        await p.tocar('#pdv-nueva');
        p.cierto(await p.evaluar(() => !document.querySelector('#pdv-hecho')), `A ${ancho}, un toque suelto en «Nueva venta» responde`);
      }
    },
  },
  // 73
  {
    /* Revisión independiente del 11-dic-2026 (sospecha de la parte 1, que M1 pidió resolver): en la computadora el
       borde de abajo de «Cobrar» y el de arriba de «Confirmar cobro» se pisan unos píxeles, y un doble clic ahí abría
       el cobro y lo confirmaba con lo justo. */
    nombre: 'Propuesta: en la computadora, un doble clic en el borde de abajo de «Cobrar» abre el cobro y no lo confirma',
    async prueba(p) {
      await abrir(p);
      await p.ancho(1280);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      const punto = await p.evaluar(() => {
        const r = document.querySelector('#pdv-cobrar').getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.floor(r.bottom) - 2 };
      });
      await p.dobleToque(null, null, punto);
      await p.esperar(() => document.querySelector('#pdv-confirmar'));
      await p.esperar(300);
      const r = await p.evaluar((x, y) => ({ confirmar: !!document.elementFromPoint(x, y)?.closest('#pdv-confirmar'), abierto: !!document.querySelector('#pdv-confirmar') }), punto.x, punto.y);
      p.cierto(r.confirmar, 'Con el cobro abierto, «Confirmar cobro» queda en ese punto: el segundo clic cae sobre él');
      p.igual([r.abierto, await ventas(p)], [true, []], 'El cobro sigue abierto y no se guardó nada');
    },
  },
  // 74
  {
    /* Revisión independiente del 11-dic-2026 (M2): «Deshacer» de «Descartar la venta» ponía de vuelta las líneas de
       antes encima de las de la venta nueva, y borraba lo cobrado si entre tanto se cobró otra. */
    nombre: 'Propuesta: «Deshacer» de «Descartar la venta» junta lo descartado con lo que se agregó después, y si entre tanto se cobró otra venta, no la toca',
    async prueba(p) {
      await abrir(p);
      await p.ancho(1280);
      await buscarYTocar(p, 'arroz', ID.arroz);
      await buscarYTocar(p, 'aceite', ID.aceite);
      await p.tocar('#pdv-descartar');
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await buscarYTocar(p, 'arroz', ID.arroz);
      await p.tocar('Deshacer');
      const lineas = await p.evaluar(() => [...document.querySelectorAll('[data-linea]')].map((l) => [l.dataset.linea, l.querySelector('[data-cantidad], .pdv-paso__n, output')?.textContent.trim() || '']));
      p.igual(lineas.map(([id]) => id), [ID.arroz, ID.aceite, ID.gaseosa], 'Vuelven el arroz y el aceite, y la gaseosa nueva se queda');
      p.cierto((await p.texto('#pdv-venta')).replace(/\s/g, ' ').includes('S/ 22.60'), 'Total: 2 arroces, 1 aceite y 1 gaseosa, S/ 22.60');
      // Con una venta cobrada entre tanto
      await abrir(p);
      await p.ancho(1280);
      await buscarYTocar(p, 'arroz', ID.arroz);
      await p.tocar('#pdv-descartar');
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await cobrarJusto(p);
      await p.tocar('Deshacer');
      p.cierto(await p.evaluar(() => !!document.querySelector('#pdv-hecho')), 'Lo cobrado sigue a la vista');
      p.igual(await lineasEnPantalla(p), 0, 'La venta nueva sigue vacía: el arroz descartado no vuelve encima');
      p.igual((await ventas(p)).length, 1, 'Una venta guardada');
      await p.ver('Ya cobró otra venta');
    },
  },
  // 75
  {
    /* Revisión independiente del 11-dic-2026 (M4): cinco números de lo que muestra y propone el Punto de venta
       vivían escritos en pdv.js. Son datos: D.puntoDeVenta, como D.filasPorPagina. */
    nombre: 'Propuesta: lo que muestra y propone el Punto de venta son datos (D.puntoDeVenta), no números de pdv.js',
    async prueba(p) {
      await abrir(p);
      const r = await p.evaluar(async () => {
        const codigo = await (await fetch('pdv.js')).text();
        return {
          datos: Object.entries(D.puntoDeVenta || {}).map(([k, v]) => [k, Number.isInteger(v) && v > 0]),
          escritos: ['DIAS_MAS_VENDIDO', 'CUANTOS_MAS_VENDIDO', 'TOPE_EN_PANTALLA', 'CUANTOS_MONTOS', 'PIEZAS_IGUALES'].filter((n) => new RegExp(`\\b${n}\\s*=\\s*\\d`).test(codigo)),
        };
      });
      p.igual(r.datos, [['diasMasVendido', true], ['cuantosMasVendido', true], ['topeEnPantalla', true], ['cuantosMontos', true], ['piezasIguales', true]], 'Los cinco, en D.puntoDeVenta');
      p.igual(r.escritos, [], 'Ninguno escrito en pdv.js');
      // Si cambia el dato, cambia la pantalla
      await p.evaluar(() => {
        D.puntoDeVenta.cuantosMasVendido = 3;
        C.redibujar();
        return true;
      });
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-producto]').length), 3, '«Lo que más vende» muestra 3');
      await p.evaluar(() => {
        D.puntoDeVenta.topeEnPantalla = 2;
        return true;
      });
      await p.escribir('#pdv-buscar', 'leche');
      p.igual(await p.evaluar(() => document.querySelectorAll('[data-producto]').length), 2, 'Una búsqueda muestra 2');
      await p.evaluar(() => {
        D.puntoDeVenta.cuantosMontos = 1;
        return true;
      });
      await buscarYTocar(p, 'pan', ID.pan);
      await p.tocar('#pdv-cobrar');
      p.igual(await p.evaluar(() => [...document.querySelectorAll('[data-recibido]')].map((x) => x.textContent.replace(/\s/g, ' ').trim())), ['S/ 0.30', 'S/ 0.50'], 'Lo justo y un solo monto redondo');
    },
  },
  // 76
  {
    /* Revisión independiente del 11-dic-2026 (B2): «500» con Enter decía «No hay un producto con el código 500»
       aunque dos productos se llamaban «… 500 g». */
    nombre: 'Propuesta: Enter con un número que no es un código, pero que está en el nombre de varios productos, no dice que no hay ninguno: los deja a la vista',
    async prueba(p) {
      const p500 = (n, nombre) => ({ id: `pro-5${n}`, nombre, precio: 300, costo: null, categoria: 'Abarrotes', codigo: null, estado: 'activo' });
      await abrir(p, { prods: [...productos(), p500(1, 'Fideo tallarín 500 g'), p500(2, 'Detergente 500 g')] });
      await p.escribir('#pdv-buscar', '500');
      await p.tecla('Enter');
      await p.noVer('No hay un producto con el código 500');
      p.igual(await lineasEnPantalla(p), 0, 'No agrega nada');
      const vistos = await p.evaluar(() => [...document.querySelectorAll('[data-producto]')].map((x) => x.innerText));
      p.cierto(['Fideo tallarín 500 g', 'Detergente 500 g'].every((n) => vistos.some((v) => v.includes(n))), `Los dos «500 g», a la vista: ${vistos.length}`);
      p.cierto((await p.evaluar(() => document.querySelector('#pdv-aviso').textContent)).includes(`${vistos.length} productos`), 'El lector de pantalla oye cuántos hay');
      // Un número que no está en ningún nombre ni es un código, sí lo dice
      await p.escribir('#pdv-buscar', '777');
      await p.tecla('Enter');
      await p.ver('No hay un producto con el código 777');
    },
  },
  // 77
  {
    /* Revisión independiente del 11-dic-2026 (B3): si se desactiva un producto que está en la venta armada, la línea
       se iba sin decir nada. Nada se pierde sin decirlo (EX-04, EX-12). */
    nombre: 'Propuesta: si un producto de la venta armada se desactiva, al volver la venta lo dice: «… salió de la venta: ya no se vende»',
    async prueba(p) {
      await abrir(p);
      await p.ancho(1280);
      await buscarYTocar(p, 'arroz', ID.arroz);
      await buscarYTocar(p, 'gaseosa', ID.gaseosa);
      await p.ir('#productos/pro-1');
      await p.tocar('Desactivar');
      await p.ir('#vender');
      await p.ver('Arroz 1 kg salió de la venta: ya no se vende.');
      p.igual(await p.evaluar(() => [...document.querySelectorAll('[data-linea]')].map((l) => l.dataset.linea)), [ID.gaseosa], 'Queda la gaseosa');
    },
  },
  // 78
  {
    /* Revisión independiente del 11-dic-2026 (B8): el pie de la venta y los desgloses llevaban aria-label en un div
       sin rol, que el lector de pantalla no lee. */
    nombre: 'Propuesta: ningún div ni span sin rol lleva aria-label en el Punto de venta, el cobro y lo cobrado',
    async prueba(p) {
      const sueltos = () =>
        p.evaluar(() => [...document.querySelectorAll('.contenido [aria-label], #capas [aria-label]')]
          .filter((x) => ['DIV', 'SPAN'].includes(x.tagName) && !x.getAttribute('role'))
          .map((x) => `${x.tagName.toLowerCase()}${x.id ? `#${x.id}` : ''}.${x.className}: ${x.getAttribute('aria-label')}`));
      for (const ancho of [375, 1280]) {
        await abrir(p);
        await p.ancho(ancho);
        await buscarYTocar(p, 'gaseosa', ID.gaseosa);
        p.igual(await sueltos(), [], `A ${ancho}, con la venta armada`);
        await p.tocar(ancho < 768 ? '#pdv-cobrar-pie' : '#pdv-cobrar');
        await p.escribir('#pdv-recibido', '1');
        p.igual(await sueltos(), [], `A ${ancho}, en el cobro, con el vuelto en «—»`);
        await p.escribir('#pdv-recibido', '10');
        await p.tocar('#pdv-confirmar');
        await p.esperar(() => document.querySelector('#pdv-hecho'));
        p.igual(await sueltos(), [], `A ${ancho}, con lo cobrado`);
      }
    },
  },
  // 79
  {
    /* El repaso en el visor del 11-dic-2026 (parte 4, M1): con dos medios, «¿Con cuánto le pagan?» del efectivo salía
       debajo del monto del pago por Yape, y se leía como si fuera de Yape. */
    nombre: 'Propuesta: con dos medios, lo recibido y sus montos redondos van dentro del pago en efectivo, después de su monto, y dicen «en efectivo», a 375 y a 1280',
    async prueba(p) {
      const donde = () =>
        p.evaluar(() => {
          const r = document.querySelector('#pdv-recibido');
          const grupo = r.closest('[data-cobro]');
          const monto = grupo && grupo.querySelector('[data-monto]');
          return {
            grupo: grupo ? grupo.querySelector('input[type="radio"]:checked, select')?.value : null,
            despuesDelMonto: !!monto && !!(monto.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING),
            redondos: !!grupo && !!grupo.querySelector('#pdv-redondos'),
            etiqueta: document.querySelector('label[for="pdv-recibido"]').textContent.trim(),
          };
        });
      for (const ancho of [375, 1280]) {
        await abrir(p);
        await p.ancho(ancho);
        await buscarYTocar(p, 'balon', ID.gas);
        await p.tocar(ancho < 768 ? '#pdv-cobrar-pie' : '#pdv-cobrar');
        await dosMedios(p, ['efectivo', '40'], ['yape', '20']);
        p.igual(await donde(), { grupo: 'efectivo', despuesDelMonto: true, redondos: true, etiqueta: '¿Con cuánto le pagan en efectivo?' }, `A ${ancho}, el efectivo en el pago 1`);
        // Con Yape primero entre los medios, el efectivo va en el segundo pago, y lo recibido con él
        const [ef, yape, plin] = mediosDeFabrica();
        await abrir(p, { medios: [{ ...yape, orden: 1 }, { ...ef, orden: 2 }, plin] });
        await p.ancho(ancho);
        await buscarYTocar(p, 'balon', ID.gas);
        await p.tocar(ancho < 768 ? '#pdv-cobrar-pie' : '#pdv-cobrar');
        await dosMedios(p, ['yape', '20'], ['efectivo', '40']);
        p.igual(await donde(), { grupo: 'efectivo', despuesDelMonto: true, redondos: true, etiqueta: '¿Con cuánto le pagan en efectivo?' }, `A ${ancho}, el efectivo en el pago 2`);
        p.cierto(await aLaVista(p, '#pdv-falta') || (await p.texto('#pdv-falta')) === '', `A ${ancho}, lo que falta se ve, si dice algo`);
      }
    },
  },
];
