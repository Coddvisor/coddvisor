// Pruebas del Inicio (inicio.js). El de la dueña sigue EX-07; el de quien vende, RF-CAJ-06.
import { HOY } from './ayudas.js';

const HOY_MS = Date.parse(HOY);
// Una sola venta de hoy, en efectivo, de S/ «monto»
const venta = (monto) => ({
  id: 'v-1', numero: 1, fecha: HOY_MS - 3_600_000, turno: null, lineas: [], total: monto,
  cobros: [{ medio: 'efectivo', monto }], recibido: monto, vuelto: 0, por: 'p1', estado: 'activo',
});
const botones = () => [...document.querySelectorAll('.contenido .btn-1')].map((b) => b.innerText.trim());
const cifras = () => [...document.querySelectorAll('.contenido .tarjeta')].map((t) => t.querySelectorAll('.cifra').length);
const medidor = () => document.querySelector('[data-medidor]')?.innerText.replace(/\s+/g, ' ') ?? '';

export default [
  {
    nombre: 'Propuesta: la dueña ve Vender como único botón lleno, Registrar gasto y Anotar compra, y una cifra por tarjeta (EX-07, EX-10, EX-21)',
    async prueba(p) {
      await p.abrir('#inicio', { hoy: HOY });
      await p.ver('Registrar gasto');
      await p.ver('Anotar compra');
      p.igual(await p.evaluar(botones), ['Vender']);
      p.cierto((await p.evaluar(cifras)).every((n) => n <= 1), 'Ninguna tarjeta trae dos cifras');
      await p.ver('Por resolver');
    },
  },
  {
    nombre: 'RF-CAJ-06: quien vende ve lo cobrado hoy, «Entró» como único botón lleno y «Salió»',
    async prueba(p) {
      await p.abrir('#inicio/vende', { datos: { ventas: [venta(64000)] }, hoy: HOY });
      await p.ver('S/ 640.00');
      await p.ver('Salió');
      p.igual(await p.evaluar(botones), ['Entró']);
      await p.noVer('Nuevo RUS');
    },
  },
  {
    nombre: 'RF-TRI-07: con S/ 3,600 vendidos, el medidor dice el tope, la cuota y va al 72 %',
    async prueba(p) {
      await p.abrir('#inicio', { datos: { ventas: [venta(360000)] }, hoy: HOY });
      const t = await p.evaluar(medidor);
      for (const x of ['S/ 3,600.00', 'S/ 5,000.00', 'S/ 20.00', 'categoría 1', 'solo lo vendido']) p.cierto(t.includes(x), `El medidor no dice «${x}»: ${t}`);
      p.igual(await p.evaluar(() => document.querySelector('[data-medidor] progress').value), 72);
    },
  },
  {
    nombre: 'RF-TRI-07: al pasar el tope de la categoría 1 dice cuánto pasó y qué categoría le toca',
    async prueba(p) {
      await p.abrir('#inicio', { datos: { ventas: [venta(560000)] }, hoy: HOY });
      const t = await p.evaluar(medidor);
      for (const x of ['pasó por S/ 600.00', 'categoría 2', 'S/ 50.00']) p.cierto(t.includes(x), `El medidor no dice «${x}»: ${t}`);
    },
  },
  {
    nombre: 'Propuesta: «Registrar gasto» y «Salió» abren el formulario con «Gasto» marcado, y «Anotar compra», con «Compra»',
    async prueba(p) {
      const marcado = () => document.querySelector('.contenido input[name="tipo"]:checked')?.value ?? null;
      for (const [ruta, texto, tipo] of [['#inicio', 'Registrar gasto', 'gasto'], ['#inicio/vende', 'Salió', 'gasto'], ['#inicio', 'Anotar compra', 'compra']]) {
        await p.abrir(ruta, { hoy: HOY });
        await p.tocar(texto, '.contenido');
        p.igual(await p.evaluar(marcado), tipo, `«${texto}»`);
      }
    },
  },
  {
    nombre: 'RF-TRI-07: sin ventas y con S/ 5,600 comprados, el medidor usa lo comprado',
    async prueba(p) {
      const compra = { id: 'g-1', fecha: HOY_MS - 3_600_000, tipo: 'compra', categoria: 'Mercadería', proveedor: '', detalle: '', monto: 560000, medio: 'yape', turno: null, situacion: 'registrado', anulado: null, por: 'p1', estado: 'activo' };
      await p.abrir('#inicio', { datos: { gastos: [compra] }, hoy: HOY });
      const t = await p.evaluar(medidor);
      for (const x of ['compró S/ 5,600.00', 'categoría 2']) p.cierto(t.includes(x), `El medidor no dice «${x}»: ${t}`);
    },
  },
  {
    nombre: 'RF-TRI-07: pasado el tope de la última categoría, dice qué régimen le toca',
    async prueba(p) {
      await p.abrir('#inicio', { datos: { ventas: [venta(900000)] }, hoy: HOY });
      const t = await p.evaluar(medidor);
      p.cierto(t.includes('Régimen Especial'), `El medidor no dice el régimen: ${t}`);
    },
  },
  {
    nombre: 'Propuesta: sin nada anotado, el inicio dice cómo empezar y no inventa deudas (EX-14)',
    async prueba(p) {
      await p.abrir('#inicio', { datos: 'cero', hoy: HOY });
      await p.ver('Todavía no hay ventas');
      await p.noVer('Por resolver');
      await p.noVer('Le deben');
    },
  },
];
