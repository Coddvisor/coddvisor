'use strict';
/* Coddvisor, maqueta de Productos (ola 1). Todo vive en este navegador (localStorage). No es el sistema real: es la
   forma de probar el diseño con dueñas antes de construirlo. La especificación está en
   arquitectura/funciones/2026-12-11-productos/especificacion.md.

   Reglas que sigue la maqueta, como lo hará el sistema:
   - Dinero exacto: los precios en céntimos; el costo por unidad en diezmilésimas de sol, porque «una caja de 12 a
     S/ 30» no da céntimos justos. Cada redondeo va al lado que protege a la dueña: el costo se redondea hacia arriba
     y lo que le deja, hacia abajo, para no prometerle una ganancia que no tiene.
   - Nada fijo en el código: rubros, categorías, tallas, colores, umbrales y textos de las preguntas viven en D. Lo
     que la dueña puede cambiar (sus categorías, colores y tallas) sale de ahí y vive en S.listas.
   - Nadie escribe el stock: el stock sale de sus movimientos (conteo, entra, sale), cada uno con su motivo.
   - Nada se borra: un producto se deja de vender (inactivo) y su historia queda. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- Íconos ---------- */
const IC = {
  buscar: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  mas: '<path d="M5 12h14M12 5v14"/>',
  menos: '<path d="M5 12h14"/>',
  paquete: '<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  camara: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  escanear: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 7v10M12 7v10M17 7v10"/>',
  hoja: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h2M14 13h2M8 17h2M14 17h2"/>',
  lista: '<path d="m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8"/>',
  volver: '<path d="m12 19-7-7 7-7M19 12H5"/>',
  seguir: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  cerrar: '<path d="M18 6 6 18M6 6l12 12"/>',
  visto: '<path d="M20 6 9 17l-5-5"/>',
  alerta: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  sube: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  balanza: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  polo: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
  tienda: '<path d="m2 7 4.4-4.4A2 2 0 0 1 7.8 2h8.4a2 2 0 0 1 1.4.6L22 7M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4M2 7h20v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-2-1 2.7 2.7 0 0 1-4 0 2.7 2.7 0 0 1-4 0 2.7 2.7 0 0 1-4 0 2.7 2.7 0 0 1-2 1 2 2 0 0 1-2-2V7"/>',
  lapiz: '<path d="M21.17 6.81a1 1 0 0 0-3.98-3.98L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/>',
  chispa: '<path d="M9.94 14.06 12 21l2.06-6.94L21 12l-6.94-2.06L12 3l-2.06 6.94L3 12z"/>',
  foto: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  luna: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  abajo: '<path d="m6 9 6 6 6-6"/>',
  carrito: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  recibo: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 17.5v-11"/>',
  grafico: '<path d="M3 3v18h18M18 17V9M13 17V5M8 17v-3"/>',
  gastos: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  ajustes: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>',
  trigo: '<path d="M2 22 16 8M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94ZM7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94ZM11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/>',
  vaso: '<path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8M5 8h14M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0M12 8l1-6h2"/>',
  leche: '<path d="M8 2h8M9 2v2.79a4 4 0 0 1-.67 2.21l-.66 1a4 4 0 0 0-.67 2.21V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.79a4 4 0 0 0-.67-2.21l-.66-1A4 4 0 0 1 15 4.79V2"/><path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/>',
  pan: '<path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01M16 15.5v.01M12 12v.01M11 17v.01M7 14v.01"/>',
  dulce: '<path d="M9.5 7.5 7 5 3 7l2 4 2.5 2.5M14.5 16.5 17 19l4-2-2-4-2.5-2.5"/><circle cx="12" cy="12" r="4"/>',
  gota: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  etiqueta: '<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/>',
  zapato: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0ZM20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/>',
  herramienta: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  rayo: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  brocha: '<path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z"/><path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7"/>',
  tornillo: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
  libro: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  regalo: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  plato: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  apagar: '<path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20M14.12 14.12a3 3 0 1 1-4.24-4.24"/>',
  subir: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  bajar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  mas2: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
};
const ic = (n, extra = '') => `<svg class="ic ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || IC.paquete}</svg>`;

/* ---------- Los datos: todo lo que varía por rubro vive aquí, nunca en las pantallas ---------- */
const D = {
  // La zona horaria del local: de ella salen «Hoy» y «Ayer»
  zona: 'America/Lima',
  // Lo que se ve en la maqueta y llega después de la primera versión (decidido el 11-dic-2026)
  masAdelante: { rubros: ['bodega', 'ferreteria', 'libreria', 'comida', 'otro'], foto: true },
  // Días que suele tardar en reponer: con esto se sugiere desde cuándo avisar que algo se acaba
  diasParaReponer: 4,
  // Lecturas de foto al mes en el plan Básico: es una suposición de la maqueta (ver la especificación, Dudas)
  lecturasFotoBasico: 5,
  unidades: {
    unidad: { nombre: 'Por unidad', por: 'por unidad', costo: 'Costo de cada uno', otros: ['unidad', 'unidades', 'und', 'u'], corto: 'unidad', precio: 'Precio', decimales: 0, paso: 1 },
    kg: { nombre: 'Por kilo', por: 'por kilo', costo: 'Costo del kilo', medir: 'Pese', otros: ['kg', 'kilo', 'kilos'], corto: 'kg', precio: 'Precio del kilo', decimales: 3, paso: 0.001, chico: 'g', factor: 1000 },
    l: { nombre: 'Por litro', por: 'por litro', costo: 'Costo del litro', medir: 'Mida', otros: ['l', 'litro', 'litros'], corto: 'L', precio: 'Precio del litro', decimales: 3, paso: 0.001, chico: 'ml', factor: 1000 },
    m: { nombre: 'Por metro', por: 'por metro', costo: 'Costo del metro', medir: 'Mida', otros: ['m', 'metro', 'metros'], corto: 'm', precio: 'Precio del metro', decimales: 2, paso: 0.01, chico: 'cm', factor: 100 },
  },
  preguntas: [
    { regla: 'costo', texto: '¿Quiere saber cuánto le deja cada producto?', ayuda: 'Anota cuánto le cuesta y le decimos cuánto gana en soles.' },
    { regla: 'stock', texto: '¿Quiere saber cuántos le quedan?', ayuda: 'Le avisamos cuando algo se está acabando.' },
    { regla: 'talla', texto: '¿Vende por talla o por color?', ayuda: 'Un producto con sus tallas y colores, cada uno con lo que le queda.' },
    { regla: 'medida', texto: '¿Vende por kilo, litro o metro?', ayuda: 'Para el queso por kilo, el cable por metro o el aceite suelto.' },
  ],
  // Los tonos para elegir: si escribe un color con uno de estos nombres, su muestra sale sola
  tonos: {
    Negro: '#1d1d1f', Blanco: '#ffffff', Azul: '#2849a8', Rojo: '#c0392b', Rosado: '#f2a7c3', Beige: '#d9c3a0', Verde: '#3f7d4e', Gris: '#8e8e93', Crema: '#f3e8cf', Marrón: '#7b4b2a',
    Amarillo: '#f2c230', Anaranjado: '#e67a2e', Celeste: '#9cc9ea', Turquesa: '#3fb3ae', Morado: '#6c3f99', Lila: '#c3a5de', Fucsia: '#d6317f', Guinda: '#7a1f35', 'Azul marino': '#1c2a52', 'Verde olivo': '#6b7040', Mostaza: '#c99a2c', Plomo: '#5d6168', Dorado: '#c8a24a', Plateado: '#c3c7cc',
  },
  // El consejero: cuántos costos pide a la vez, de cuánto es la rebaja del ejemplo, por cuántas ventas la explica si
  // todavía no vende, y con cuántos días de ventas ya se puede hablar del mejor
  consejos: { costosALaVez: 5, rebaja: 10, ejemplo: 10, diasParaElMejor: 3, dejaPoco: 10, dejaBien: 20 },
  // El tinte de una categoría suya: se usa el que menos se repite
  tintes: ['turquesa', 'ciruela', 'azulino', 'lila', 'pino', 'oliva', 'hoja'],
  // En qué se va la plata, para quien solo anota ventas y gastos
  gastos: ['Mercadería', 'Alquiler', 'Pasajes', 'Luz y agua', 'Otro'],
  motivosSale: ['Se dañó o venció', 'Lo usé en el negocio', 'Lo regalé', 'Se perdió', 'Otro'],
  rubros: {
    bodega: {
      nombre: 'Bodega o minimarket', frase: 'una bodega', icono: 'tienda', ejemplo: 'Abarrotes, bebidas, queso por kilo',
      reglas: { costo: true, stock: true, talla: false, medida: true }, unidades: ['unidad', 'kg', 'l'], umbral: 5, quien: 'Mery', negocio: 'Bodega Mery',
      categorias: [
        ['Abarrotes', 'trigo', 'oliva', 'arroz azucar aceite fideo atun lenteja avena huevo sal harina menestra frejol'],
        ['Bebidas', 'vaso', 'turquesa', 'agua gaseosa jugo cerveza refresco bebida'],
        ['Lácteos', 'leche', 'azulino', 'leche yogurt queso mantequilla'],
        ['Panadería', 'pan', 'hoja', 'pan keke bizcocho'],
        ['Golosinas', 'dulce', 'ciruela', 'galleta chocolate caramelo chupete chicle'],
        ['Limpieza', 'gota', 'lila', 'detergente lejia jabon papel shampoo'],
        ['Otros', 'paquete', '', 'vela fosforo pila'],
      ],
      // nombre, categoría, precio, costo (null: sin anotar), unidad, código, stock, vendido en 30 días
      plantilla: [
        ['Arroz extra 1 kg', 'Abarrotes', 450, 380, 'unidad', '7751271000017', 24, 62],
        ['Azúcar rubia 1 kg', 'Abarrotes', 420, 360, 'unidad', '7751271000024', 18, 48],
        ['Aceite vegetal 1 L', 'Abarrotes', 1050, 890, 'unidad', '7751271000031', 3, 39],
        ['Fideo spaghetti 500 g', 'Abarrotes', 320, 250, 'unidad', '7751271000048', 30, 41],
        ['Atún en lata', 'Abarrotes', 650, null, 'unidad', '7751271000055', 12, 22],
        ['Lenteja', 'Abarrotes', 900, 700, 'kg', null, 6.5, 9],
        ['Huevos por unidad', 'Abarrotes', 60, 45, 'unidad', null, 90, 640],
        ['Avena 300 g', 'Abarrotes', 400, null, 'unidad', '7751271000062', 8, 7],
        ['Leche evaporada 400 g', 'Lácteos', 420, 350, 'unidad', '7751271000079', 36, 88],
        ['Yogurt de fresa 1 L', 'Lácteos', 680, 540, 'unidad', '7751271000086', 6, 21],
        ['Queso fresco', 'Lácteos', 2400, 1800, 'kg', null, 2.4, 8.5],
        ['Pan francés', 'Panadería', 30, null, 'unidad', null, null, 1520],
        ['Agua sin gas 625 ml', 'Bebidas', 150, 90, 'unidad', '7751271000093', 48, 124],
        ['Agua sin gas 2.5 L', 'Bebidas', 400, 300, 'unidad', '7751271000109', 12, 30],
        ['Gaseosa 500 ml', 'Bebidas', 250, 180, 'unidad', '7751271000116', 40, 96],
        ['Gaseosa 1.5 L', 'Bebidas', 650, 520, 'unidad', '7751271000123', 4, 45],
        ['Galleta soda', 'Golosinas', 100, 75, 'unidad', '7751271000130', 60, 150],
        ['Chocolate de leche', 'Golosinas', 150, 110, 'unidad', '7751271000147', 24, 51],
        ['Detergente 360 g', 'Limpieza', 550, 450, 'unidad', '7751271000154', 6, 0],
        ['Lejía 1 L', 'Limpieza', 380, 300, 'unidad', '7751271000161', 10, 0],
        ['Papel higiénico x4', 'Limpieza', 690, 560, 'unidad', '7751271000178', 14, 19],
        ['Jabón de tocador', 'Limpieza', 300, 220, 'unidad', '7751271000185', 20, 16],
        ['Vela', 'Otros', 50, 30, 'unidad', null, 40, 0],
      ],
    },
    ropa: {
      nombre: 'Tienda de ropa y calzado', frase: 'una tienda de ropa', icono: 'polo', ejemplo: 'Polos, blusas, zapatillas, por talla y color',
      reglas: { costo: true, stock: true, talla: true, medida: false }, unidades: ['unidad'], umbral: 1, quien: 'Rosa', negocio: 'Modas Rosa',
      colores: ['Negro', 'Blanco', 'Azul', 'Rojo', 'Rosado', 'Beige', 'Verde', 'Gris', 'Crema', 'Marrón'],
      tallas: { Ropa: ['XS', 'S', 'M', 'L', 'XL'], Calzado: ['35', '36', '37', '38', '39', '40', '41', '42'], Números: ['26', '28', '30', '32', '34'] },
      categorias: [
        ['Polos', 'polo', 'turquesa', 'polo camiseta'],
        ['Blusas', 'polo', 'ciruela', 'blusa top'],
        ['Pantalones', 'polo', 'azulino', 'jean pantalon short buzo'],
        ['Vestidos', 'polo', 'lila', 'vestido falda enterizo'],
        ['Casacas', 'polo', 'pino', 'casaca chompa polera abrigo'],
        ['Calzado', 'zapato', 'oliva', 'zapatilla zapato sandalia bota'],
        ['Accesorios', 'etiqueta', 'hoja', 'correa gorra media cartera'],
      ],
      // nombre, categoría, precio, costo, tallas, colores, stock por casilla, vendido en 30 días
      plantilla: [
        ['Polo básico de algodón', 'Polos', 2500, 1200, ['S', 'M', 'L', 'XL'], ['Negro', 'Blanco'], 3, 34],
        ['Polo estampado', 'Polos', 3500, 1600, ['S', 'M', 'L'], ['Blanco', 'Gris'], 2, 18],
        ['Blusa de flores', 'Blusas', 4500, 2200, ['S', 'M', 'L'], ['Rosado', 'Blanco'], 2, 15],
        ['Blusa crema', 'Blusas', 5400, 2600, ['S', 'M', 'L'], ['Crema'], 1, 12],
        ['Jean clásico', 'Pantalones', 7900, 4000, ['26', '28', '30', '32'], ['Azul'], 2, 14],
        ['Pantalón drill', 'Pantalones', 6500, null, ['28', '30', '32'], ['Beige', 'Negro'], 2, 6],
        ['Vestido de verano', 'Vestidos', 8900, 4200, ['S', 'M', 'L'], ['Verde', 'Rosado'], 1, 9],
        ['Casaca denim', 'Casacas', 12900, 6800, [], ['Azul', 'Negro'], 3, 5],
        ['Zapatilla urbana', 'Calzado', 11900, 6000, ['36', '37', '38', '39', '40'], ['Blanco'], 2, 11],
        ['Sandalia de cuero', 'Calzado', 4900, 2300, ['36', '37', '38'], ['Negro', 'Beige'], 1, 7],
        ['Correa de cuero', 'Accesorios', 3500, 1500, [], [], 6, 0],
        ['Gorra', 'Accesorios', 2500, 1000, [], [], 8, 0],
        ['Medias, paquete de 3', 'Accesorios', 1500, 700, [], [], 20, 26],
        ['Chompa tejida', 'Casacas', 8500, null, ['S', 'M', 'L'], ['Gris'], 2, 0],
      ],
    },
    ferreteria: {
      nombre: 'Ferretería', frase: 'una ferretería', icono: 'herramienta', ejemplo: 'Herramientas, cable por metro, clavos por kilo',
      reglas: { costo: true, stock: true, talla: false, medida: true }, unidades: ['unidad', 'kg', 'm', 'l'], umbral: 3, quien: 'Julio', negocio: 'Ferretería Julio',
      categorias: [
        ['Herramientas', 'herramienta', 'azulino', 'martillo destornillador alicate llave sierra'],
        ['Electricidad', 'rayo', 'oliva', 'cable foco enchufe interruptor cinta'],
        ['Pinturas', 'brocha', 'ciruela', 'pintura brocha rodillo thinner'],
        ['Gasfitería', 'gota', 'turquesa', 'tubo codo cano llave silicona'],
        ['Clavos y tornillos', 'tornillo', 'pino', 'clavo tornillo perno tarugo'],
      ],
      plantilla: [
        ['Martillo de uña', 'Herramientas', 2500, 1700, 'unidad', null, 5, 6],
        ['Destornillador plano', 'Herramientas', 1200, 800, 'unidad', null, 10, 9],
        ['Cinta aislante', 'Electricidad', 350, 220, 'unidad', null, 30, 28],
        ['Foco LED 9 W', 'Electricidad', 800, 550, 'unidad', null, 2, 22],
        ['Cable mellizo', 'Electricidad', 250, 160, 'm', null, 85, 140],
        ['Clavos de 2 pulgadas', 'Clavos y tornillos', 900, 650, 'kg', null, 12, 9],
        ['Pintura látex, galón', 'Pinturas', 4500, 3300, 'unidad', null, 6, 4],
        ['Brocha de 2 pulgadas', 'Pinturas', 600, 380, 'unidad', null, 12, 0],
        ['Tubo PVC de media', 'Gasfitería', 1200, null, 'unidad', null, 8, 7],
        ['Silicona transparente', 'Gasfitería', 1200, 800, 'unidad', null, 9, 5],
      ],
    },
    libreria: {
      nombre: 'Librería o bazar', frase: 'una librería', icono: 'libro', ejemplo: 'Cuadernos, útiles, regalos',
      reglas: { costo: true, stock: true, talla: false, medida: false }, unidades: ['unidad'], umbral: 5, quien: 'Ana', negocio: 'Librería Ana',
      categorias: [
        ['Cuadernos', 'libro', 'azulino', 'cuaderno block libreta'],
        ['Útiles', 'lapiz', 'oliva', 'lapicero lapiz borrador regla goma tijera colores'],
        ['Papel', 'hoja', 'turquesa', 'papel cartulina folder sobre'],
        ['Regalos', 'regalo', 'ciruela', 'tarjeta regalo globo bolsa'],
      ],
      plantilla: [
        ['Cuaderno cuadriculado 100 hojas', 'Cuadernos', 450, 300, 'unidad', null, 40, 55],
        ['Cuaderno rayado 100 hojas', 'Cuadernos', 450, 300, 'unidad', null, 35, 41],
        ['Lapicero azul', 'Útiles', 100, 60, 'unidad', null, 120, 210],
        ['Lápiz', 'Útiles', 80, 40, 'unidad', null, 4, 90],
        ['Borrador', 'Útiles', 100, 50, 'unidad', null, 60, 38],
        ['Regla de 30 cm', 'Útiles', 150, 80, 'unidad', null, 25, 12],
        ['Papel bond A4, millar', 'Papel', 2400, 1900, 'unidad', null, 6, 9],
        ['Cartulina', 'Papel', 100, null, 'unidad', null, 80, 64],
        ['Tarjeta de cumpleaños', 'Regalos', 300, 150, 'unidad', null, 30, 0],
      ],
    },
    comida: {
      nombre: 'Comida y bebidas', frase: 'un negocio de comida', icono: 'plato', ejemplo: 'Menú, jugos, postres',
      reglas: { costo: true, stock: false, talla: false, medida: false }, unidades: ['unidad'], umbral: 5, quien: 'Carmen', negocio: 'Sazón de Carmen',
      categorias: [
        ['Menú', 'plato', 'oliva', 'menu segundo entrada sopa'],
        ['Platos', 'plato', 'pino', 'ceviche lomo arroz pollo'],
        ['Jugos', 'vaso', 'turquesa', 'jugo chicha limonada emoliente'],
        ['Postres', 'dulce', 'ciruela', 'gelatina arroz con leche mazamorra keke'],
      ],
      plantilla: [
        ['Menú del día', 'Menú', 1000, 600, 'unidad', null, null, 420],
        ['Segundo solo', 'Menú', 800, 480, 'unidad', null, null, 130],
        ['Ceviche', 'Platos', 2200, 1200, 'unidad', null, null, 60],
        ['Lomo saltado', 'Platos', 2000, null, 'unidad', null, null, 75],
        ['Jugo de papaya', 'Jugos', 600, 250, 'unidad', null, null, 140],
        ['Chicha morada, vaso', 'Jugos', 300, 100, 'unidad', null, null, 260],
        ['Gelatina', 'Postres', 250, 90, 'unidad', null, null, 95],
        ['Arroz con leche', 'Postres', 400, 150, 'unidad', null, null, 0],
      ],
    },
    otro: {
      nombre: 'Otro negocio', frase: 'un negocio como el suyo', icono: 'paquete', ejemplo: 'Elija lo que necesita',
      reglas: { costo: false, stock: false, talla: false, medida: false }, unidades: ['unidad', 'kg', 'l', 'm'], umbral: 3, quien: 'Usted', negocio: 'Mi negocio',
      categorias: [['General', 'paquete', 'azulino', '']],
      plantilla: [],
    },
  },
};

/* ---------- El dinero y las cantidades ---------- */
const fmt = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const soles = c => (c < 0 ? '−S/ ' : 'S/ ') + fmt.format(Math.abs(c) / 100);
// Lee «10.50», «10,50» o «10» y devuelve céntimos, o null si no es un monto
const leerSoles = t => {
  let s = String(t ?? '').trim().replace(/^S\/\.?\s*/i, '');
  // «1,250.50» lleva la coma de los miles; «12,50», la de los céntimos
  s = /^\d{1,3}(,\d{3})+(\.\d{0,2})?$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return null;
  const [e, d = ''] = s.split('.');
  return Number(e) * 100 + Number((d + '00').slice(0, 2));
};
const leerCantidad = (t, unidad) => {
  let s = String(t ?? '').trim();
  s = (unidad || 'unidad') === 'unidad' && /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  if (s === '' || !/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  const dec = D.unidades[unidad || 'unidad'].decimales;
  return dec === 0 ? (Number.isInteger(n) ? n * 1000 : null) : Math.round(n * 1000);
};
// Las cantidades se guardan en milésimas, para el queso por kilo y el cable por metro
const cant = (m, unidad = 'unidad') => {
  if (m == null) return '—';
  const u = D.unidades[unidad];
  const n = m / 1000;
  if (unidad === 'unidad') return String(Math.round(n));
  return (Number.isInteger(n) ? String(n) : n.toFixed(u.decimales).replace(/0+$/, '').replace(/\.$/, '')) + ' ' + u.corto;
};
// El costo por unidad, en diezmilésimas: se muestra redondeado hacia arriba al céntimo
const costoEnSoles = d => soles(Math.ceil(d / 100));
// Lo que le deja: precio menos costo, redondeado hacia abajo
const leDeja = (precio, costoD) => costoD == null ? null : Math.floor((precio * 100 - costoD) / 100);
const porcentaje = (precio, costoD) => costoD == null || !precio ? null : Math.floor((precio * 100 - costoD) / precio);
// El precio para ganar un porcentaje de lo que vende, redondeado hacia arriba a los 10 céntimos
const precioParaGanar = (costoD, pct) => Math.ceil(costoD / (10 * (100 - pct))) * 10;
// Subir un porcentaje, en enteros, y redondear hacia arriba a los 10 céntimos
const subirPct = (precio, pct) => Math.ceil(precio * (10000 + Math.round(pct * 100)) / 100000) * 10;
// Lo que cuesta cada uno cuando se compra por paquete: lo que pagó entre lo que trae (en milésimas)
const costoDePaquete = (pago, cuantas) => Math.ceil(pago * 100000 / cuantas);
const NO_COSTO = 'No entendimos ese costo. Escríbalo así: 12.50.';
const errorDePrecio = t => leerSoles(t) > 0 ? '' : String(t).trim() ? 'No entendimos ese precio. Escríbalo así: 12.50.' : 'Escriba el precio, por ejemplo 12.50.';
const errorDeCantidad = u => u === 'unidad' ? 'Escriba un número entero, como 3.' : 'Escriba una cantidad, por ejemplo 2.5.';
const hoyISO = () => new Date().toISOString();
const fechaTxt = d => new Date(d).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: D.zona });
const fecha = iso => { const f = fechaTxt(iso); return f === fechaTxt(Date.now()) ? 'Hoy' : f === fechaTxt(Date.now() - 864e5) ? 'Ayer' : f; };
const sinTilde = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const enLista = (xs, max = 3) => { const v = xs.slice(0, max), mas = xs.length - v.length; return mas ? `${v.join(', ')} y ${mas} más` : v.length > 1 ? `${v.slice(0, -1).join(', ')} y ${v[v.length - 1]}` : v[0] || ''; };
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

/* ---------- El estado de la maqueta ---------- */
const LLAVE = 'coddvisor-maqueta-productos-v4';
let S;
// Primero lo que ya llega; después, lo que viene más adelante
const rubrosEnOrden = () => Object.entries(D.rubros).sort((a, b) => D.masAdelante.rubros.includes(a[0]) - D.masAdelante.rubros.includes(b[0]));
const nuevoId = () => 'x' + (S.siguiente++).toString(36);
const guardar = () => { try { localStorage.setItem(LLAVE, JSON.stringify(S)); } catch { /* sin lugar: la maqueta sigue en memoria */ } };
const rubro = () => D.rubros[S.rubro];
const regla = r => !!S.reglas[r];
// Si vende por kilo, litro o metro: las medidas de su rubro o, si su rubro no trae, todas
const unidadesDe = R => R.unidades.length > 1 ? R.unidades : Object.keys(D.unidades);

function estadoVacio(r) {
  return { rubro: r, reglas: { ...D.rubros[r].reglas }, listas: listasDe(r), callados: [], productos: [], costos: [], precios: [], movimientos: [], siguiente: 1, modo: 'productos', diario: [], vista: 'computadora', tema: 'claro', registrado: true };
}

/* ---------- Sus listas: categorías, colores y tallas ----------
   Nacen con los datos del rubro y crecen solas: lo que escribe en un producto o trae en una hoja queda en su lista. El
   orden es el lugar que ocupa cada valor. «otros» son los demás nombres con que se reconoce: los que tuvo antes, los de
   lo que juntó. La maqueta guarda en el producto la palabra; el sistema guardará el id del valor. */
function listasDe(r) {
  const R = D.rubros[r], ropa = D.rubros.ropa, valor = (tipo, nombre, i, mas) => ({ id: tipo[0] + i, nombre, usa: true, otros: [], junto: null, ...mas });
  return {
    categoria: R.categorias.map(([n, icono, tinte, palabras], i) => valor('categoria', n, i, { icono, tinte, palabras })),
    color: (R.colores || ropa.colores).map((n, i) => valor('color', n, i, { tono: D.tonos[n] })),
    talla: Object.entries(R.tallas || { Ropa: ropa.tallas.Ropa }).flatMap(([juego, ts]) => ts.map(t => [juego, t])).map(([juego, n], i) => valor('talla', n, i, { juego })),
  };
}
// Lo que se lee de cada lista, con su género
const LISTA = {
  categoria: { uno: 'categoría', varios: 'categorías', titulo: 'Categorías', el: 'la', otro: 'otra', lo: 'la', ejemplo: 'Carteras', nuevas: ['Categoría nueva', 'Categorías nuevas'] },
  color: { uno: 'color', varios: 'colores', titulo: 'Colores', el: 'el', otro: 'otro', lo: 'lo', ejemplo: 'lila', nuevas: ['Color nuevo', 'Colores nuevos'] },
  talla: { uno: 'talla', varios: 'tallas', titulo: 'Tallas', el: 'la', otro: 'otra', lo: 'la', ejemplo: '3XL', nuevas: ['Talla nueva', 'Tallas nuevas'] },
};
// La misma cosa escrita de otra forma: «negra» y «Negros» son Negro, «Polo» es Polos y «xxl» es 2XL. En las categorías
// no se toca el género: las gorras y los gorros no son lo mismo
function claveDe(tipo, t) {
  // La ñ se guarda aparte: los moños no son monos
  const x = sinTilde(limpio(t).normalize('NFC').replace(/ñ/gi, '~'));
  if (tipo === 'talla') return x.replace(/\s+/g, '').replace(',', '.').replace(/^(x{2,})([sl])$/, (_, e, l) => e.length + 'x' + l).replace(/^([a-z~]{3,})s$/, '$1');
  return x.split(' ').map(w => {
    // Disfraces y disfraz, grises y gris, arneses y arnés, bodies y body
    const uno = w.length < 3 ? w : w.replace(/ces$/, 'z').replace(/([ei]s)es$/, '$1').replace(/(ie|y)s?$/, 'i').replace(/s$/, '');
    return uno.length < 3 ? uno : uno.replace(tipo === 'color' ? /[aoe]$/ : /e$/, '').replace(/c$/, 'z');
  }).join(' ');
}
// Lo que se juntó con otro ya no cuenta: su nombre es uno de los «otros» del que quedó
const valores = tipo => S.listas[tipo].filter(v => !v.junto);
const enUso = tipo => valores(tipo).filter(v => v.usa);
const nombres = tipo => enUso(tipo).map(v => v.nombre);
// Primero el que se llama así de verdad; después, por sus otros nombres
function valorDe(tipo, t) {
  if (!limpio(t)) return null;
  const k = claveDe(tipo, t), vs = valores(tipo);
  return vs.find(v => v.nombre === limpio(t)) || vs.find(v => claveDe(tipo, v.nombre) === k) || vs.find(v => v.otros.some(o => claveDe(tipo, o) === k)) || null;
}
const bonito = (tipo, t) => { const x = limpio(t); return !x ? '' : tipo === 'talla' ? x.toUpperCase() : x[0].toUpperCase() + (tipo === 'color' || x === x.toUpperCase() ? x.slice(1).toLowerCase() : x.slice(1)); };
// Cómo se llama en su lista lo que escribió; si todavía no está, como quedará
const nombreDe = (tipo, t) => valorDe(tipo, t)?.nombre || bonito(tipo, t);
// El tamaño de una talla, para ponerla en su sitio: 3XL va después de XL, y 43, después de 42
function tamano(t) {
  const x = claveDe('talla', t), n = x.match(/^\d+([.,]5)?$/), l = x.match(/^(\d*)x([sl])$/);
  if (n) return { de: 'numero', n: Number(x.replace(',', '.')) };
  if (l) return { de: 'letra', n: (l[2] === 'l' ? 1 : -1) * (Number(l[1] || 1) + 1) };
  return { s: { de: 'letra', n: -1 }, m: { de: 'letra', n: 0 }, l: { de: 'letra', n: 1 } }[x] || null;
}
// Se crea al usarla, sin paso aparte. Si la había dejado de usar, vuelve. Devuelve su nombre
function asegurar(tipo, t) {
  if (!limpio(t)) return null;
  const ya = valorDe(tipo, t); if (ya) { ya.usa = true; return ya.nombre; }
  const v = { id: nuevoId(), nombre: bonito(tipo, t), usa: true, otros: [], junto: null }, L = S.listas[tipo];
  let lugar = L.length;
  if (tipo === 'categoria') { const veces = x => L.filter(c => c.tinte === x).length; Object.assign(v, { icono: 'etiqueta', palabras: '', tinte: [...D.tintes].sort((a, b) => veces(a) - veces(b))[0] }); }
  if (tipo === 'color') { const k = claveDe('color', t); v.tono = Object.entries(D.tonos).find(([n]) => claveDe('color', n) === k)?.[1] || null; }
  if (tipo === 'talla') {
    const yo = tamano(t), pares = !yo ? [] : L.map((x, i) => ({ x, i, z: tamano(x.nombre) })).filter(o => o.z?.de === yo.de);
    const menor = pares.filter(o => o.z.n < yo.n).sort((a, b) => b.z.n - a.z.n)[0], mayor = pares.filter(o => o.z.n > yo.n).sort((a, b) => a.z.n - b.z.n)[0];
    v.juego = (menor || mayor)?.x.juego || null;
    if (menor) lugar = menor.i + 1; else if (mayor) lugar = mayor.i;
  }
  L.splice(lugar, 0, v);
  return v.nombre;
}
// Las tallas en uso, por juego. Las que no son de ninguno («Única») salen en todos
function juegosDeTallas() {
  const o = {}; enUso('talla').forEach(v => { if (v.juego) (o[v.juego] ||= []).push(v.nombre); });
  const sueltas = enUso('talla').filter(v => !v.juego).map(v => v.nombre);
  if (!Object.keys(o).length) return { Suyas: sueltas };
  Object.values(o).forEach(ts => ts.push(...sueltas));
  return o;
}
function cargarEjemplo(r) {
  const vista = S?.vista || 'computadora', tema = S?.tema || 'claro';
  S = estadoVacio(r); S.vista = vista; S.tema = tema;
  const R = D.rubros[r];
  const hace = dias => new Date(Date.now() - dias * 864e5).toISOString();
  R.plantilla.forEach((f, i) => {
    // Uno de cada seis queda fuera del ejemplo, para que «la lista de su rubro» tenga algo que agregar
    if (i % 6 === 5) return;
    if (r === 'ropa') {
      const [nombre, categoria, precio, costo, tallas, colores, porCasilla, vendio] = f;
      const nivel = tallas.length && colores.length ? 'talla-color' : tallas.length ? 'talla' : colores.length ? 'color' : 'sin';
      const p = crearProducto({ nombre, categoria, precio, unidad: 'unidad', nivel, tallas, colores, umbral: R.umbral * 1000 }, hace(60));
      p.vendio30 = vendio * 1000;
      if (costo != null) anotarCosto(p.id, costo * 100, 'Al crear el producto', hace(60));
      const casillas = p.variantes.length ? p.variantes : [null];
      casillas.forEach((v, j) => {
        const q = Math.max(0, porCasilla + ((i + j) % 3) - 1);
        S.movimientos.push({ id: nuevoId(), producto: p.id, variante: v?.id ?? null, tipo: 'conteo', cantidad: q * 1000, motivo: 'Conteo al empezar', fecha: hace(30), por: R.quien });
      });
    } else {
      const [nombre, categoria, precio, costo, unidad, codigo, stock, vendio] = f;
      const p = crearProducto({ nombre, categoria, precio, unidad, codigo, umbral: R.umbral * 1000 }, hace(60));
      p.vendio30 = vendio * 1000;
      if (costo != null) {
        anotarCosto(p.id, Math.round(costo * 100 * 0.94), 'Al crear el producto', hace(60));
        anotarCosto(p.id, costo * 100, 'Compra al proveedor', hace(12));
      }
      if (stock != null && R.reglas.stock) S.movimientos.push({ id: nuevoId(), producto: p.id, variante: null, tipo: 'conteo', cantidad: Math.round(stock * 1000), motivo: 'Conteo al empezar', fecha: hace(30), por: R.quien });
    }
  });
  // Lo ya vendido guarda el precio y el costo de su día: cambiarlos hoy no cambia lo que ganó ayer
  S.productos.forEach(p => { p.vendio30Precio = p.precio; p.vendio30Costo = costoVigente(p); p.costoDespues = null; });
  guardar();
}
function crearProducto({ nombre, categoria, precio, unidad = 'unidad', codigo = null, foto = null, nivel = 'sin', tallas = [], colores = [], umbral = null, preciosTalla = {} }, cuando = hoyISO()) {
  nombreAceptado = null; // «No, es otro» vale solo para el producto que se estaba creando
  categoria = asegurar('categoria', categoria); tallas = [...new Set(tallas.map(t => asegurar('talla', t)))]; colores = [...new Set(colores.map(c => asegurar('color', c)))];
  const p = { id: nuevoId(), nombre: nombre.trim(), categoria: categoria || null, precio, unidad, codigo: codigo || null, foto, nivel, variantes: [], umbral, estado: 'activo', creado: cuando, vendio30: 0, vendio30Precio: precio, vendio30Costo: null };
  p.variantes = armarVariantes(nivel, tallas, colores, preciosTalla);
  S.productos.push(p);
  S.precios.push({ id: nuevoId(), producto: p.id, precio, fecha: cuando, motivo: 'Al crear el producto' });
  return p;
}
function armarVariantes(nivel, tallas, colores, preciosTalla = {}) {
  const ts = nivel === 'talla' || nivel === 'talla-color' ? tallas : [null];
  const cs = nivel === 'color' || nivel === 'talla-color' ? colores : [null];
  if (nivel === 'sin') return [];
  const out = [];
  cs.forEach(c => ts.forEach(t => out.push({ id: nuevoId(), talla: t, color: c, precio: t && preciosTalla[t] ? preciosTalla[t] : null })));
  return out;
}
function anotarCosto(producto, costoD, motivo, cuando = hoyISO(), compra = null) {
  S.costos.push({ id: nuevoId(), producto, costo: costoD, motivo, fecha: cuando, compra, por: rubro().quien });
  // El primer costo completa lo vendido sin costo; los siguientes no lo tocan
  const p = prod(producto); if (p && p.vendio30Costo == null) { p.vendio30Costo = costoD; if (p.vendio30) p.costoDespues = cuando; }
}

/* ---------- Lo que se calcula de un producto ---------- */
const prod = id => S.productos.find(p => p.id === id);
const categoria = nombre => valores('categoria').find(c => c.nombre === nombre);
const tinte = p => { const c = categoria(p.categoria); return c?.tinte ? 'tinte--' + c.tinte : ''; };
const iconoDe = p => { const c = categoria(p.categoria); return c ? c.icono : 'paquete'; };
const cuadro = (p, grande = false) => `<span class="cuadro ${grande ? 'cuadro--grande' : ''} ${tinte(p)}" aria-hidden="true">${p.foto ? `<img src="${esc(p.foto)}" alt="">` : ic(iconoDe(p))}</span>`;
const costoVigente = p => { const cs = S.costos.filter(c => c.producto === p.id); return cs.length ? cs[cs.length - 1].costo : null; };
function stock(p, varianteId) {
  if (!regla('stock')) return null;
  if (varianteId === undefined && p.variantes.length) {
    const vs = p.variantes.map(v => stock(p, v.id));
    return vs.every(x => x == null) ? null : vs.reduce((a, b) => a + (b || 0), 0);
  }
  const ms = S.movimientos.filter(m => m.producto === p.id && m.variante === (varianteId ?? null));
  let ultimo = -1;
  ms.forEach((m, i) => { if (m.tipo === 'conteo') ultimo = i; });
  // Sin conteo, lo que llegó y salió se suma desde cero; sin ningún movimiento, no se sabe cuántos hay
  if (!ms.length) return null;
  return ms.slice(Math.max(0, ultimo)).reduce((s, m) => m.tipo === 'conteo' ? m.cantidad : m.tipo === 'entra' ? s + m.cantidad : s - m.cantidad, 0);
}
// Los precios a que de verdad lo vende, de menor a mayor: si todas sus tallas tienen el suyo, el del producto no cuenta
const preciosDe = p => [...new Set(p.variantes.length ? p.variantes.map(v => v.precio || p.precio) : [p.precio])].sort((a, b) => a - b);
const umbralDe = p => p.umbral ?? rubro().umbral * 1000;
const ritmoDia = p => p.vendio30 / 30; // milésimas por día
const diasQueAlcanza = p => { const s = stock(p); const r = ritmoDia(p); return s == null || !r ? null : Math.floor(s / r); };
function seAcaba(p) {
  if (!regla('stock') || p.estado !== 'activo') return false;
  if (p.variantes.length) return p.variantes.some(v => { const s = stock(p, v.id); return s != null && s <= umbralDe(p); });
  const s = stock(p); return s != null && s <= umbralDe(p);
}
const sinCosto = p => regla('costo') && p.estado === 'activo' && costoVigente(p) == null;
const sinVender = p => p.estado === 'activo' && p.vendio30 === 0 && (Date.now() - new Date(p.creado)) > 30 * 864e5;
// El umbral que le conviene: lo que vende en los días que tarda en reponer, nunca menos de 1
const umbralSugerido = p => p.vendio30 ? Math.max(1000, Math.ceil(ritmoDia(p) * D.diasParaReponer / 1000) * 1000) : null;
// Lo que vende por semana, en palabras: los kilos, litros y metros con un decimal
const porSemana = p => { const m = ritmoDia(p) * 7; return cant(p.unidad === 'unidad' ? Math.max(1000, Math.round(m / 1000) * 1000) : Math.max(100, Math.round(m / 100) * 100), p.unidad); };
const fraseUmbral = p => `Vende más o menos ${porSemana(p)} por semana. Si tarda unos ${D.diasParaReponer} días en reponer, le conviene que le avisemos con ${cant(umbralSugerido(p), p.unidad)}.`;
const cuandoQuede = (m, u) => `cuando ${m === 1000 && u === 'unidad' ? 'queda' : 'quedan'} ${cant(m, u)}`;
const ordenarTallas = ts => { const o = valores('talla').map(v => v.nombre); const i = t => { const k = o.indexOf(t); return k < 0 ? 1e3 : k; }; return [...ts].sort((a, b) => i(a) - i(b) || String(a).localeCompare(String(b), 'es', { numeric: true })); };
const nombreVariante = v => [v.talla, v.color].filter(Boolean).join(' ');
const nivelDe = (ts, cs) => ts.length && cs.length ? 'talla-color' : ts.length ? 'talla' : cs.length ? 'color' : 'sin';
const tieneMovimientos = p => S.movimientos.some(m => m.producto === p.id);
const precioTxt = p => soles(p.precio) + (p.unidad !== 'unidad' ? ' el ' + ({ kg: 'kilo', l: 'litro', m: 'metro' })[p.unidad] : '');
// La categoría que le toca a un nombre, por sus palabras: sin IA, en el teléfono y sin costo
function adivinarCategoria(nombre) {
  const t = sinTilde(nombre), suelta = claveDe('categoria', nombre).split(' '), cs = enUso('categoria');
  // Primero las que se llaman como el producto («Cartera negra» va en su categoría Carteras); después, por las palabras del rubro
  const c = cs.find(v => [v.nombre, ...v.otros].some(n => claveDe('categoria', n).split(' ').every(w => suelta.includes(w)))) || cs.find(v => v.palabras && v.palabras.split(' ').some(w => w && t.includes(w)));
  return c ? c.nombre : null;
}

/* ---------- La navegación ---------- */
let filtro = { categoria: null, vista: null, q: '', orden: 'vendido' };
const ir = h => { if (location.hash === h) render(); else location.hash = h; };
window.addEventListener('hashchange', () => { cerrarCapa(); render(); $('.contenido')?.scrollTo(0, 0); });

function marcoApp(contenido) {
  const nav = [['carrito', 'Punto de venta'], ['recibo', 'Historial de ventas'], ['grafico', 'Mi negocio'], ['gastos', 'Gastos y compras'], ['paquete', 'Productos', '#productos']];
  const R = rubro(), simple = S.modo === 'cuaderno', aqui = h => (h === '#dia') === (location.hash === '#dia' || !location.hash);
  const navDia = [['recibo', 'Hoy', '#dia'], ['paquete', 'Productos', '#productos']];
  return `
  <nav class="lateral" aria-label="Menú">
    <div class="lateral__negocio"><span>${ic(R.icono)}</span><div><strong>${esc(R.negocio)}</strong><small>Plan Básico${simple ? '' : ', ' + esc(R.nombre)}</small></div></div>
    <div class="lateral__grupo">
      ${(simple ? navDia : nav).map(([i, n, h]) => h ? `<a class="lateral__item" href="${h}" ${!simple || aqui(h) ? 'aria-current="page"' : ''}>${ic(i)}${n}</a>` : `<a class="lateral__item lateral__item--apagado" aria-disabled="true" title="En la maqueta del Básico">${ic(i)}${n}</a>`).join('')}
    </div>
    <a class="lateral__item lateral__item--apagado" aria-disabled="true">${ic('ajustes')}Ajustes</a>
  </nav>
  <main class="contenido" id="contenido" tabindex="-1">${contenido}</main>
  <nav class="barra" aria-label="Menú">
    ${(simple ? navDia : [['carrito', 'Vender'], ['recibo', 'Ventas'], ['paquete', 'Productos', '#productos'], ['grafico', 'Mi negocio'], ['mas2', 'Más']]).map(([i, n, h]) => h ? `<a class="barra__item" href="${h}" ${!simple || aqui(h) ? 'aria-current="page"' : ''}>${ic(i)}${n}</a>` : `<a class="barra__item barra__item--apagado" aria-disabled="true">${ic(i)}${n}</a>`).join('')}
  </nav>`;
}

function render() {
  document.documentElement.dataset.tema = S.tema;
  document.body.classList.toggle('ver-celular', S.vista === 'celular');
  $$('[data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === S.vista)));
  $('#prueba-tema').innerHTML = ic(S.tema === 'claro' ? 'luna' : 'sol');
  $('#prueba-tema').setAttribute('aria-label', S.tema === 'claro' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
  $('#prueba-rubro').value = S.modo === 'cuaderno' ? 'cuaderno' : S.rubro;
  const h = location.hash.slice(1) || (S.modo === 'cuaderno' ? 'dia' : 'productos');
  const partes = h.split('/');
  let html;
  if (partes[0] === 'registro') html = pantallaRegistro(partes[1]);
  else if (partes[0] === 'dia') html = pantallaDia();
  else if (partes[0] === 'listas') html = pantallaListas();
  else if (partes[0] === 'cargar') html = partes[1] === 'foto' ? pantallaFoto() : partes[1] === 'lista' ? pantallaLista() : partes[1] === 'excel' ? pantallaExcel() : pantallaCargar();
  else if (partes[1] === 'nuevo') html = pantallaFormulario(null);
  else if (partes[1] && partes[2] === 'editar') html = pantallaFormulario(prod(partes[1]));
  else if (partes[1]) html = pantallaDetalle(prod(partes[1]));
  else html = pantallaLista0();
  // Al redibujar la misma pantalla se conservan el lugar y el foco: quien revisa una lista larga no pierde su renglón
  const clave = h + '|' + (partes[1] === 'foto' ? fotoEstado.paso : partes[1] === 'excel' ? excelEstado.paso : ''), misma = clave === ultimaVista;
  const lugar = misma ? $('.contenido')?.scrollTop : 0, foco = misma ? selectorDe(document.activeElement) : null;
  ultimaVista = clave;
  $('#app').innerHTML = partes[0] === 'registro' ? `<main class="contenido" id="contenido" style="grid-column:1/-1">${html}</main>` : marcoApp(html);
  despues.splice(0).forEach(f => f());
  if (misma) { const c = $('.contenido'); if (c) c.scrollTop = lugar; if (foco && document.activeElement === document.body) { const f = $(foco); (f?.checkVisibility() ? f : c)?.focus({ preventScroll: true }); } }
}
let ultimaVista = null;
const despues = [];

/* ================================================================
   Lo que va ganando y el consejero: sus cifras en soles, una tarjeta a la vez
   ================================================================ */
// Lo que dejó un producto en 30 días, en céntimos: cada venta guarda el precio y el costo de su día. Se redondea hacia
// abajo una sola vez, al final, para no prometerle de más
const vendioEnSoles = p => Math.round(p.vendio30 * p.vendio30Precio / 1000);
const leDejo30 = p => !p.vendio30 || p.vendio30Costo == null ? null : Math.floor(p.vendio30 * (p.vendio30Precio * 100 - p.vendio30Costo) / 100000);
// La cuenta de todos, también los que ya no vende: lo que dejaron este mes ya es suyo
function cuentaDe30Dias() {
  const vendidos = S.productos.filter(p => p.vendio30), con = vendidos.filter(p => p.vendio30Costo != null), faltan = vendidos.filter(p => p.vendio30Costo == null).sort((a, b) => vendioEnSoles(b) - vendioEnSoles(a));
  const suma = (ps, f) => ps.reduce((a, p) => a + f(p), 0), vendio = suma(con, vendioEnSoles), dejo = suma(con, leDejo30);
  // Le costó es la resta, para que las tres cifras cuadren a la vista
  return { vendidos, con, faltan, vendio, dejo, costo: vendio - dejo, vendioSinCosto: suma(faltan, vendioEnSoles) };
}
// Lo vendido antes de saber el costo se cuenta con el que anotó después, y se dice: no es el de aquel día
function fraseCostoDespues(con) {
  const ps = con.filter(p => p.costoDespues && Date.now() - new Date(p.costoDespues) < 30 * 864e5); if (!ps.length) return '';
  const f = fecha(ps.map(p => p.costoDespues).sort().at(-1)), cuando = /^\d/.test(f) ? `hasta el ${f}` : f.toLowerCase();
  return `<p class="ganando__falta" id="gn-despues">${ic('info')}<span><strong>Con el costo que anotó ${cuando}.</strong> En ${plural(ps.length, 'producto', 'productos')}, también cuenta lo que vendió antes de anotarlo.</span></p>`;
}
function tarjetaGanando() {
  const c = cuentaDe30Dias();
  const caja = (t, cuerpo) => `<section class="tarjeta ganando" aria-labelledby="gn-t"><h2 id="gn-t" tabindex="-1">${t}</h2>${cuerpo}</section>`;
  if (!regla('costo')) {
    const ps = paraEmpezar();
    if (!ps.length) return S.productos.length ? caja('¿Cuánto va ganando?', '<p class="ganando__texto">Sus productos ya tienen su costo. Enciéndalo y aquí verá cuánto le dejan.</p><div><button class="btn btn-2" type="button" data-costos="encender">Ver cuánto me dejan</button></div>') : '';
    return caja('¿Cuánto va ganando?', `<p class="ganando__texto">${c.vendidos.length ? `Ya sabemos cuánto vende. Díganos cuánto le ${ps.length === 1 ? `cuesta ${esc(ps[0].nombre)}` : c.con.length ? `cuestan los ${ps.length} que vendió y no tienen costo` : `cuestan sus ${ps.length} más vendidos`}, y aquí verá cuánto le dejan.` : `Cuando venda, aquí verá en soles cuánto le dejaron sus productos. Para eso necesita anotar cuánto le cuestan.`}</p><div><button class="btn btn-2" type="button" data-costos="empezar">${ps.length === 1 ? 'Anotar su costo' : `Empezar con ${ps.length}`}</button></div>`);
  }
  if (!c.vendidos.length) return caja('Lo que va ganando', `<p class="ganando__texto">Todavía no tiene ventas. Con la primera, aquí verá en soles cuánto le dejaron sus productos: lo que vendió menos lo que le costó.</p>${paraEmpezar().length ? '<div><button class="btn btn-2" type="button" data-costos="completar">Anotar lo que le cuestan</button></div>' : ''}`);
  const n = c.faltan.length, completar = n ? `<div><button class="btn btn-2" type="button" data-costos="completar">${n === 1 ? 'Completar el que falta' : n > D.consejos.costosALaVez ? `Empezar con los ${D.consejos.costosALaVez} que más vende` : 'Completar los que faltan'}</button></div>` : '';
  if (!c.con.length) return caja('Lo que va ganando', `<p class="ganando__texto">Vendió ${soles(c.vendioSinCosto)} en 30 días. Para decirle cuánto le dejaron, falta el costo de ${n === 1 ? 'ese producto' : `esos ${n} productos`}.</p>${completar}`);
  const pierde = c.dejo < 0;
  return caja('Lo que va ganando', `
    <div class="cifra cifra--grande"><span class="cifra__etiqueta">${pierde ? 'En sus productos perdió en 30 días' : 'Sus productos le dejaron en 30 días'}</span><span class="cifra__valor">${soles(Math.abs(c.dejo))}</span>
      <span class="cifra__nota">${pierde ? 'Le costaron más de lo que cobró por ellos. ' : ''}Sin restar alquiler ni otros gastos.</span></div>
    ${n ? `<p class="ganando__falta">${ic('info')}<span><strong>Cifra incompleta.</strong> Falta el costo de ${plural(n, 'producto que vendió', 'productos que vendió')}.</span></p>${completar}` : ''}
    ${fraseCostoDespues(c.con)}
    <details class="mas" id="gn-cuenta" ${cuentaAbierta ? 'open' : ''}><summary><span>Cómo sale la cuenta</span>${ic('abajo', 'flecha')}</summary><dl class="cuenta">
      <div><dt>Vendió${n ? ', de los que tienen costo' : ''}</dt><dd>${soles(c.vendio)}</dd></div><div><dt>Le costó</dt><dd>${c.costo ? '− ' : ''}${soles(c.costo)}</dd></div><div class="cuenta__total"><dt>${pierde ? 'Perdió' : 'Le dejó'}</dt><dd>${soles(Math.abs(c.dejo))}</dd></div></dl>
      ${n ? `<p class="texto-suave">Aparte vendió ${soles(c.vendioSinCosto)} sin costo anotado. No entra en la cuenta.</p>` : ''}</details>`);
}
let cuentaAbierta = false;
// Con qué empezar: los más vendidos que todavía no tienen su costo, pocos a la vez para que se animen. Los que no vendió
// van solo si todavía no vende nada: lo que pide el diálogo es lo mismo que cuenta la tarjeta
const paraEmpezar = () => { const c = cuentaDe30Dias(); return (c.vendidos.length ? c.faltan : S.productos.filter(p => p.estado === 'activo' && costoVigente(p) == null)).slice(0, D.consejos.costosALaVez); };
function abrirCostos() {
  const prende = !regla('costo'), ps = paraEmpezar();
  if (!ps.length) { S.reglas.costo = true; guardar(); render(); aviso('Listo: ya ve cuánto le dejan.', 'Deshacer', () => { S.reglas.costo = false; guardar(); render(); }); return; }
  abrirCapa(`<div class="modal-fondo"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="cs-t" novalidate>
    <div class="modal__cabeza"><h2 id="cs-t">¿Cuánto le ${ps.length === 1 ? 'cuesta' : 'cuestan'}?</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${ic('cerrar')}</button></div>
    <div class="modal__cuerpo"><p class="texto-suave">Lo que usted paga por cada uno. Deje vacío lo que no sabe.</p>
      ${ps.map(p => `<div class="campo"><label for="cs-${p.id}">${esc(p.nombre)} <small>(lo vende a ${precioTxt(p)})</small></label><div class="con-prefijo"><span>S/</span><input id="cs-${p.id}" data-cs="${p.id}" inputmode="decimal" autocomplete="off" placeholder="0.00"></div><span class="campo__error" id="cs-${p.id}-e" hidden></span><span class="campo__ayuda" id="cs-${p.id}-g"></span></div>`).join('')}
      <p class="campo__ayuda">¿Compra por caja o paquete? Anótelo en el producto: ahí hacemos la división.</p></div>
    <div class="modal__pie"><button type="button" class="btn btn-2" data-cerrar>Cancelar</button><button type="submit" class="btn btn-1">Guardar</button></div></form></div>`);
  const is = $$('[data-cs]');
  is.forEach(i => i.addEventListener('input', () => { mostrarError(i.id, ''); const p = prod(i.dataset.cs), c = leerSoles(i.value), g = c ? leDeja(p.precio, c * 100) : null; $(`#${i.id}-g`).textContent = g == null ? '' : g < 0 ? `Pierde ${soles(-g)} ${D.unidades[p.unidad].por}.` : `Le deja ${soles(g)} ${D.unidades[p.unidad].por}.`; }));
  $('#capas form').addEventListener('submit', e => {
    e.preventDefault();
    const llenos = is.filter(i => i.value.trim()), malos = llenos.filter(i => !leerSoles(i.value));
    is.forEach(i => mostrarError(i.id, malos.includes(i) ? NO_COSTO : !llenos.length && i === is[0] ? 'Anote al menos uno, por ejemplo 12.50.' : ''));
    if (malos.length || !llenos.length) { (malos[0] || is[0]).focus(); return; }
    const antes = JSON.stringify(S);
    if (prende) S.reglas.costo = true;
    llenos.forEach(i => anotarCosto(i.dataset.cs, leerSoles(i.value) * 100, 'Costo anotado'));
    guardar(); cerrarCapa(); render();
    aviso(`Anotó ${plural(llenos.length, 'costo', 'costos')}.`, 'Deshacer', () => { S = JSON.parse(antes); guardar(); render(); });
  });
  setTimeout(() => is[0].focus(), 30);
}

/* ---------- El consejero: primero lo urgente, después lo que enseña (brújula, 7.2). Nunca promete que ganará más ---------- */
const turnos = {};
// Un importe nunca se parte en dos renglones
const conMontos = t => esc(t).replace(/S\/ [\d,]+(\.\d\d)?/g, m => `<span class="monto">${m}</span>`);
// Un consejo de varios productos se quita producto por producto: si mañana se acaba otro, vuelve a salir
const idsDe = c => c.ids || [c.id];
// Recuerda cuál mostraba, no en qué lugar iba. Si aparece algo urgente que no estaba, eso va primero
function turnoDe(lugar, quedan) {
  const t = turnos[lugar]; if (!t) return 0;
  if (quedan.some(c => c.urgente && idsDe(c).some(x => !t.urgentes.includes(x)))) return 0;
  return Math.max(0, quedan.findIndex(c => c.id === t.id));
}
function consejero(lugar, todos) {
  const cs = todos.filter(Boolean), quedan = cs.filter(c => !idsDe(c).every(x => S.callados.includes(x))), quitados = cs.length - quedan.length;
  const volver = quitados ? `<button class="enlace consejero__volver" type="button" data-consejo-volver>Volver a mostrar ${plural(quitados, 'consejo que quitó', 'consejos que quitó')}</button>` : '';
  if (!quedan.length) return volver ? `<div>${volver}</div>` : '';
  const i = turnoDe(lugar, quedan), c = quedan[i], sigue = quedan[(i + 1) % quedan.length];
  const pasar = () => { turnos[lugar] = { id: sigue.id, urgentes: quedan.filter(x => x.urgente).flatMap(idsDe) }; };
  despues.push(() => {
    $('[data-consejo-hacer]')?.addEventListener('click', () => c.hacer());
    $('[data-consejo-otro]')?.addEventListener('click', () => { pasar(); render(); });
    $('[data-consejo-callar]')?.addEventListener('click', () => {
      const nuevos = idsDe(c).filter(x => !S.callados.includes(x)); pasar(); S.callados.push(...nuevos); guardar(); render();
      aviso('No le mostramos más ese consejo.', 'Deshacer', () => { S.callados = S.callados.filter(x => !nuevos.includes(x)); guardar(); render(); });
    });
  });
  return `<section class="consejero ${c.urgente ? 'consejero--urgente' : ''}" aria-labelledby="cj-t">
    <div class="consejero__cabeza"><span class="consejero__icono">${ic(c.urgente ? 'alerta' : 'chispa')}</span><span>${c.urgente ? 'Para ver hoy' : 'Un consejo con sus cifras'}</span></div>
    <div class="consejero__texto" id="cj-texto"><h2 id="cj-t" tabindex="-1">${conMontos(c.t)}</h2><p>${conMontos(c.s)}</p></div>
    <div class="consejero__botones">${c.b ? `<button class="btn btn-2" type="button" data-consejo-hacer>${esc(c.b)}</button>` : ''}${quedan.length > 1 ? `<button class="btn btn-2" type="button" data-consejo-otro aria-describedby="cj-texto">Ver otro consejo</button>` : ''}<button class="enlace" type="button" data-consejo-callar>No mostrar más esto</button></div>
  </section>${volver}`;
}
// «Volver a mostrar» devuelve solo los de esta pantalla
function engancharVolver(todos) { $('[data-consejo-volver]')?.addEventListener('click', () => { const ids = todos.filter(Boolean).flatMap(idsDe); S.callados = S.callados.filter(x => !ids.includes(x)); guardar(); render(); aviso('Listo: vuelve a verlos.'); }); }
const ponerConsejero = (lugar, todos) => { despues.push(() => engancharVolver(todos)); return consejero(lugar, todos); };
const verEnLista = cambios => { filtro = { ...filtro, categoria: null, vista: null, q: '', ...cambios }; render(); $('#lista-cuerpo')?.scrollIntoView({ block: 'start' }); $('#lista-cuerpo')?.focus({ preventScroll: true }); };
// Una rebaja: cuánto le dejaría cada uno y cuántos tendría que vender para quedar igual que hoy
function cuentaDeRebaja(p) {
  const c = costoVigente(p), pct = D.consejos.rebaja; if (c == null) return null;
  const [normal, otro] = preciosDe(p); if (otro) return null; // con varios precios no hay una sola cuenta
  const precio = Math.ceil(normal * (100 - pct) / 1000) * 10, hoy = normal * 100 - c, luego = precio * 100 - c;
  if (hoy <= 0 || precio >= normal) return null;
  const paso = p.unidad === 'unidad' ? 1000 : 100, q = p.vendio30 || D.consejos.ejemplo * 1000;
  return { pct, precio, deja: leDeja(precio, c), queda: luego > 0, q, igual: luego > 0 ? Math.ceil(q * hoy / luego / paso) * paso : null };
}
function fraseDeRebaja(p) {
  const r = cuentaDeRebaja(p); if (!r) return null;
  if (!r.queda) return `Con una rebaja de ${r.pct} % lo vendería a ${soles(r.precio)}, y ${r.deja < 0 ? `perdería ${soles(-r.deja)} ${D.unidades[p.unidad].por}` : 'ya no le dejaría nada'}.`;
  const igual = cant(r.igual, p.unidad), q = cant(r.q, p.unidad);
  return `Con una rebaja de ${r.pct} %, a ${soles(r.precio)}, le dejaría ${soles(r.deja)} ${D.unidades[p.unidad].por}. Para quedar igual ${p.vendio30 ? `tendría que vender ${igual} en 30 días, en vez de ${q}` : `tendría que vender ${igual} por cada ${q} que vendería sin ella`}.`;
}
function consejosDeProductos(activos) {
  const out = [], cuenta = cuentaDe30Dias(), conCosto = regla('costo');
  const sa = activos.filter(seAcaba).sort((a, b) => (diasQueAlcanza(a) ?? 99) - (diasQueAlcanza(b) ?? 99));
  if (sa.length) {
    const p = sa[0], d = diasQueAlcanza(p), semana = vendioEnSoles(p) ? Math.round(vendioEnSoles(p) * 7 / 30) : 0;
    out.push({ id: 'se-acaban', ids: sa.map(x => 'se-acaban:' + x.id), urgente: true, t: `${sa.length === 1 ? 'Se está acabando' : 'Se están acabando'} ${plural(sa.length, 'producto', 'productos')}.`, s: (!p.variantes.length && stock(p) <= 0 ? `${p.nombre} ya se acabó.` : d != null && !p.variantes.length ? `${p.nombre}: le ${stock(p) === 1000 ? 'queda' : 'quedan'} ${cant(stock(p), p.unidad)}, le alcanza ${d < 1 ? 'solo para hoy' : `para ${plural(d, 'día', 'días')}`}.` : `${p.nombre} tiene tallas o colores por acabarse.`) + (semana ? ` De ese producto vende más o menos ${soles(semana)} por semana.` : ''), b: 'Ver cuáles', hacer: () => verEnLista({ vista: 'se-acaban' }) });
  }
  if (!conCosto) return out;
  // Los vendidos sin costo ya los pide la tarjeta de lo que va ganando: aquí van solo los que todavía no vende
  const sc = activos.filter(p => sinCosto(p) && !p.vendio30);
  if (sc.length && !cuenta.faltan.length) out.push({ id: 'sin-costo', t: `${plural(sc.length, 'producto no tiene', 'productos no tienen')} costo.`, s: `${sc[0].nombre} lo vende a ${precioTxt(sc[0])}. Anote cuánto le cuesta y sabrá cuánto le deja antes de venderlo.`, b: 'Ver cuáles', hacer: () => verEnLista({ vista: 'sin-costo' }) });
  const porCantidad = [...cuenta.vendidos].sort((a, b) => b.vendio30 - a.vendio30)[0], porSoles = cuenta.con.filter(p => p.estado === 'activo').sort((a, b) => leDejo30(b) - leDejo30(a))[0];
  if (porCantidad && porSoles && porCantidad.vendio30 > porSoles.vendio30 && porCantidad.vendio30Costo != null && leDejo30(porSoles) > Math.max(0, leDejo30(porCantidad))) out.push({ id: 'vende-no-deja', t: 'Lo que más vende no siempre es lo que más le deja.', s: `Vendió ${cant(porCantidad.vendio30, porCantidad.unidad)} de ${porCantidad.nombre} y ${leDejo30(porCantidad) < 0 ? `perdió ${soles(-leDejo30(porCantidad))}` : `le dejó ${soles(leDejo30(porCantidad))}`}. ${porSoles.nombre} le dejó ${soles(leDejo30(porSoles))} con ${cant(porSoles.vendio30, porSoles.unidad)}.`, b: 'Ver lo que más le dejó', hacer: () => verEnLista({ orden: 'dejo' }) });
  if (cuenta.vendio) { const x = Math.floor(cuenta.dejo * 1000 / cuenta.vendio); out.push({ id: 'de-cada-10', t: 'Vender no es ganar.', s: x < 0 ? `De cada S/ 10 que vende, pierde ${soles(-x)}: sus productos le cuestan más de lo que cobra.` : `De cada S/ 10 que vende, ${soles(1000 - x)} pagan la mercadería y le quedan ${soles(x)}. De ahí salen el alquiler y sus otros gastos.${cuenta.faltan.length ? ' Es la cuenta de los que tienen costo.' : ''}`, b: 'Ver cuánto le deja cada uno', hacer: () => verEnLista({ orden: 'gana' }) }); }
  const top = activos.filter(p => p.vendio30 && cuentaDeRebaja(p)).sort((a, b) => b.vendio30 - a.vendio30)[0];
  if (top) out.push({ id: 'rebaja', t: 'Una rebaja cuesta más de lo que parece.', s: `${top.nombre} lo vende a ${soles(preciosDe(top)[0])} y le deja ${soles(leDeja(preciosDe(top)[0], costoVigente(top)))}. ${fraseDeRebaja(top)}`, b: 'Ver ese producto', hacer: () => ir('#productos/' + top.id) });
  const parado = p => { const st = stock(p), c = costoVigente(p); return st != null && c != null ? Math.ceil(st * c / 100000) : 0; };
  const sv = activos.filter(p => sinVender(p) && parado(p) > 0).sort((a, b) => parado(b) - parado(a));
  const sinSaber = activos.filter(p => sinVender(p) && stock(p) > 0 && costoVigente(p) == null);
  if (sv.length) out.push({ id: 'plata-parada', t: `Tiene ${soles(sv.reduce((a, p) => a + parado(p), 0))} parados en lo que no se vende.`, s: `${enLista(sv.map(p => p.nombre))}: ${sv.length === 1 ? 'no se vende' : 'no se venden'} hace 30 días. Es plata que ya pagó. ${sv.length === 1 ? 'Póngalo' : 'Póngalos'} a la vista antes de comprar más.${sinSaber.length ? ` ${enLista(sinSaber.map(p => p.nombre))} tampoco se ${sinSaber.length === 1 ? 'vende, pero no tiene costo y no entra' : 'venden, pero no tienen costo y no entran'} en la cuenta.` : ''}`, b: 'Ver cuáles', hacer: () => verEnLista({ vista: 'sin-vender' }) });
  return out;
}

/* ================================================================
   Pantalla 1. La lista de productos
   ================================================================ */
function pantallaLista0() {
  const activos = S.productos.filter(p => p.estado === 'activo');
  if (!S.productos.length) return `
    <div class="pagina">
      <div class="cabeza"><div class="cabeza__titulo"><h1>Productos</h1><p class="cabeza__sub">Todavía no tiene productos.</p></div></div>
      <div class="tarjeta"><div class="vacio">${ic('paquete')}<h2>Cargue lo que vende</h2><p>Con el nombre y el precio ya puede vender. Lo demás lo agrega cuando quiera.</p>
        <div class="fila-flex"><a class="btn btn-2" href="#cargar">${ic('lista')}Cargar varios</a><button class="btn btn-1" type="button" data-rapido>${ic('mas')}Nuevo producto</button></div></div></div>
    </div>`;
  if (filtro.categoria && !valores('categoria').some(c => c.nombre === filtro.categoria)) filtro.categoria = null;
  const ganando = tarjetaGanando(), consejo = ponerConsejero('lista', consejosDeProductos(activos)), arriba = ganando + consejo;
  // El botón de plegar dice qué abre: la cuenta (solo si hay cifra) y el consejo
  queAbre = [ganando.includes('cifra__valor') && 'la cuenta', consejo.includes('consejero__texto') && 'el consejo'].filter(Boolean).join(' y ');
  const vistas = [
    ['se-acaban', 'Se acaban', seAcaba, regla('stock')],
    ['sin-costo', 'Sin costo', sinCosto, regla('costo')],
    ['sin-vender', 'Sin vender en 30 días', sinVender, true],
    ['inactivos', 'Ya no se venden', p => p.estado === 'inactivo', true],
  ].map(([k, n, f, si]) => [k, n, S.productos.filter(f).length, si]).filter(v => v[3] && v[2]);
  // Si completó lo último de una vista, esa vista ya no existe: vuelve a ver todos
  if (filtro.vista && !vistas.some(v => v[0] === filtro.vista)) {
    if (filtro.vista === 'sin-costo') despues.push(() => aviso('Ya todos tienen su costo.'));
    filtro.vista = null;
  }
  despues.push(enganchaLista);
  return `
  <div class="pagina">
    <div class="cabeza">
      <div class="cabeza__titulo"><h1>Productos</h1><p class="cabeza__sub">${plural(activos.length, 'producto a la venta', 'productos a la venta')}. <a href="#listas">Sus listas</a></p></div>
      <div class="cabeza__acciones"><a class="btn btn-2" href="#cargar">${ic('lista')}Cargar varios</a><button class="btn btn-1" type="button" data-rapido>${ic('mas')}Nuevo producto</button></div>
    </div>
    <div class="fila-flex">
      <label class="buscador campo" style="flex:1"><span class="oculto">Buscar producto</span>${ic('buscar')}<input id="buscar" type="search" placeholder="Busque por nombre o código" value="${esc(filtro.q)}" autocomplete="off"></label>
      <button class="btn btn-2" type="button" id="escanear" aria-label="Escanear un código">${ic('escanear')}<span class="esconder-celular">Escanear</span></button>
    </div>
    ${arriba ? `<div class="para-aprender ${arribaAbierto ? 'abierto' : ''}" id="arriba" ${buscaOFiltra() ? 'hidden' : ''}>${arriba}
      ${queAbre ? `<button class="enlace plegar solo-celular" type="button" id="arriba-plegar" aria-controls="arriba" aria-expanded="${arribaAbierto}">${textoPlegar()}${ic('abajo', 'flecha')}</button>` : ''}</div>` : ''}
    <div class="fichas fichas--renglon" role="group" aria-label="Categorías">
      <button class="ficha" type="button" data-cat="" aria-pressed="${!filtro.categoria && !filtro.vista}">Todas</button>
      ${valores('categoria').filter(c => S.productos.some(p => p.categoria === c.nombre)).map(({ nombre: n, icono: i }) => `<button class="ficha" type="button" data-cat="${esc(n)}" aria-pressed="${filtro.categoria === n}">${ic(i)}${esc(n)}</button>`).join('')}
    </div>
    ${vistas.length ? `<div class="fichas fichas--renglon" role="group" aria-label="Mostrar">${vistas.map(([k, n, q]) => `<button class="ficha" type="button" data-vista-btn="${k}" aria-pressed="${filtro.vista === k}">${n} <span class="ficha__cuantos">${q}</span></button>`).join('')}</div>` : ''}
    <div id="lista-cuerpo" tabindex="-1"></div>
  </div>`;
}
// En el celular, lo de arriba se muestra plegado, para que la lista empiece antes: la cifra con su salvedad y el
// titular del consejo, con su botón si es urgente. Lo que enseña («Cómo sale la cuenta», la explicación del consejo y
// sus otros botones) se abre con «Ver la cuenta y el consejo» o tocando la tarjeta. En la computadora todo va abierto
let arribaAbierto = false, queAbre = '';
const textoPlegar = () => arribaAbierto ? 'Ver menos' : `Ver ${queAbre}`;
// Cuando busca o filtra, lo de arriba se esconde: en el celular los resultados quedan a la vista
const buscaOFiltra = () => !!(filtro.q.trim() || filtro.categoria || filtro.vista);
function cuerpoLista() {
  const q = filtro.q.trim(), palabras = sinTilde(q).split(/\s+/).filter(Boolean);
  const fv = { 'se-acaban': seAcaba, 'sin-costo': sinCosto, 'sin-vender': sinVender, inactivos: p => p.estado === 'inactivo' }[filtro.vista];
  // Cada palabra vale en el nombre, la categoría o un color; una talla, completa; un código, por su parte.
  // Lo escrito busca en todo: no se queda dentro de la categoría elegida
  const coincide = p => palabras.every(w => sinTilde(p.nombre + ' ' + (p.categoria || '')).includes(w) || (p.codigo || '').includes(w)
    || p.variantes.some(v => (v.codigo || '').includes(w) || sinTilde(v.color || '').startsWith(w) || sinTilde(v.talla || '') === w));
  let ps = q ? S.productos.filter(p => p.estado === 'activo' && coincide(p))
    : S.productos.filter(p => (filtro.vista === 'inactivos' || p.estado === 'activo') && (!filtro.categoria || p.categoria === filtro.categoria) && (!fv || fv(p)));
  const orden = { vendido: (a, b) => b.vendio30 - a.vendio30, nombre: (a, b) => a.nombre.localeCompare(b.nombre), gana: (a, b) => (leDeja(b.precio, costoVigente(b)) ?? -1e9) - (leDeja(a.precio, costoVigente(a)) ?? -1e9), dejo: (a, b) => (leDejo30(b) ?? -1e12) - (leDejo30(a) ?? -1e12) }[filtro.orden];
  ps = ps.sort(orden);
  if (!ps.length) {
    if (q) {
      const esCodigo = /^\d{6,}$/.test(q);
      const apagado = S.productos.find(p => p.estado === 'inactivo' && coincide(p));
      if (apagado) return `<div class="tarjeta"><div class="vacio">${ic('apagar')}<h2>Ya no vende ${esc(apagado.nombre)}</h2><p>Guarda su precio y su historia. Si lo tiene otra vez, vuelva a venderlo.</p>
        <div class="fila-flex"><a class="btn btn-2" href="#productos/${apagado.id}">Ver el producto</a><button class="btn btn-1" type="button" data-volver="${apagado.id}">Volver a venderlo</button></div></div></div>`;
      return `<div class="tarjeta"><div class="vacio">${ic(esCodigo ? 'escanear' : 'buscar')}<h2>${esCodigo ? 'Ese código no está en sus productos' : `No tiene «${esc(filtro.q.trim())}»`}</h2>
        <p>${esCodigo ? 'Créelo ahora: el código ya queda puesto.' : 'Créelo ahora con su precio y ya lo puede vender.'}</p>
        <button class="btn btn-1" type="button" data-rapido data-con="${esc(filtro.q.trim())}">${ic('mas')}${esCodigo ? 'Crear con este código' : `Crear «${esc(filtro.q.trim())}»`}</button></div></div>`;
    }
    return `<div class="tarjeta"><div class="vacio">${ic('visto')}<h2>Nada por aquí</h2><p>No hay productos con lo que eligió.</p><button class="btn btn-2" type="button" data-todos>Ver todos los productos</button></div></div>`;
  }
  const conCosto = regla('costo'), conStock = regla('stock');
  // En el celular queda fija la columna de lo que pidió ver; si no pidió nada, el precio
  const fija = { 'se-acaban': 'quedan', 'sin-costo': 'deja', 'sin-vender': 'quedan' }[filtro.vista] || (conCosto && { gana: 'deja', dejo: 'dejo' }[filtro.orden]) || 'precio', laFija = fija === 'quedan' && !conStock ? 'precio' : fija;
  const der = col => `der${col === laFija ? ' fija' : ''}`;
  const cambiarPrecios = filtro.categoria && !filtro.vista && !q ? `<button class="enlace" type="button" id="cambiar-precios">${ic('sube')}Cambiar los precios de ${esc(filtro.categoria)}</button>` : '';
  return `
  <div class="fila-flex" style="justify-content:space-between">
    <span class="texto-suave">${plural(ps.length, 'producto', 'productos')}</span>
    ${cambiarPrecios}
    <label class="fila-flex texto-suave">Ordenar
      <select id="orden" style="height:var(--size-control-sm);border:var(--line-width) solid var(--border-control);border-radius:var(--radius-control);background:var(--card);padding:0 var(--space-2)">
        <option value="vendido" ${filtro.orden === 'vendido' ? 'selected' : ''}>Lo más vendido</option>
        <option value="nombre" ${filtro.orden === 'nombre' ? 'selected' : ''}>Por nombre</option>
        ${conCosto ? `<option value="gana" ${filtro.orden === 'gana' ? 'selected' : ''}>Lo que más le deja por unidad</option><option value="dejo" ${filtro.orden === 'dejo' ? 'selected' : ''}>Lo que más le dejó en 30 días</option>` : ''}
      </select></label>
  </div>
  <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla--productos">
    <thead><tr><th>Producto</th><th class="${der('precio')}">Precio</th>${conCosto ? `<th class="${der('deja')}">Le deja cada uno</th>` : ''}${conStock ? `<th class="${der('quedan')}">Le quedan</th>` : ''}<th class="${der('vendio')}">Vendió en 30 días</th>${conCosto ? `<th class="${der('dejo')}">Le dejó en 30 días</th>` : ''}</tr></thead>
    <tbody>${ps.map(p => {
      const c = costoVigente(p), g = leDeja(p.precio, c), pc = porcentaje(p.precio, c), st = stock(p), dejo = leDejo30(p);
      const sub = p.variantes.length ? resumenVariantes(p) : p.unidad !== 'unidad' ? D.unidades[p.unidad].nombre : (p.categoria || '');
      return `<tr class="clic ${p.estado === 'inactivo' ? 'apagada' : ''}" data-ir="#productos/${p.id}" tabindex="0">
        <td><span class="prod">${cuadro(p)}<span class="doble"><strong>${esc(p.nombre)}</strong><span>${esc(sub)}</span></span></span></td>
        <td class="${der('precio')}">${soles(p.precio)}${p.unidad !== 'unidad' ? `<span class="texto-suave"> /${D.unidades[p.unidad].corto}</span>` : ''}</td>
        ${conCosto ? `<td class="${der('deja')}">${g == null ? '<span class="insignia insignia--ojo">' + ic('info') + 'Falta el costo</span>' : g < 0 ? `Pierde ${soles(-g)}` : `<span class="doble" style="align-items:flex-end"><strong>${soles(g)}</strong><span>${pc} %</span></span>`}</td>` : ''}
        ${conStock ? `<td class="${der('quedan')}">${st == null ? '<span class="nada">—</span>' : seAcaba(p) ? `<span class="doble" style="align-items:flex-end"><strong>${cant(st, p.unidad)}</strong><span class="insignia insignia--ojo">${ic('alerta')}Se acaba</span></span>` : cant(st, p.unidad)}</td>` : ''}
        <td class="${der('vendio')}">${p.vendio30 ? cant(p.vendio30, p.unidad) : '<span class="nada">—</span>'}</td>
        ${conCosto ? `<td class="${der('dejo')}">${dejo == null ? '<span class="nada">—</span>' : dejo < 0 ? `Perdió ${soles(-dejo)}` : soles(dejo)}</td>` : ''}
      </tr>`;
    }).join('')}</tbody></table></div></div>`;
}
function resumenVariantes(p) {
  const t = new Set(p.variantes.map(v => v.talla).filter(Boolean)).size, c = new Set(p.variantes.map(v => v.color).filter(Boolean)).size;
  return [t && plural(t, 'talla', 'tallas'), c && plural(c, 'color', 'colores')].filter(Boolean).join(' y ');
}
function enganchaLista() {
  const cuerpo = $('#lista-cuerpo');
  const pintar = () => { if ($('#arriba')) $('#arriba').hidden = buscaOFiltra(); cuerpo.innerHTML = cuerpoLista(); enganchaCuerpo(); };
  const enganchaCuerpo = () => {
    $('#orden')?.addEventListener('change', e => { filtro.orden = e.target.value; pintar(); });
    $('#cambiar-precios')?.addEventListener('click', () => abrirCambiarPrecios(filtro.categoria));
    $$('tr[data-ir]', cuerpo).forEach(tr => { tr.addEventListener('click', () => ir(tr.dataset.ir)); tr.addEventListener('keydown', e => { if (e.key === 'Enter') ir(tr.dataset.ir); }); });
    $('[data-todos]', cuerpo)?.addEventListener('click', () => { filtro.categoria = null; filtro.vista = null; filtro.q = ''; render(); });
    $('[data-volver]', cuerpo)?.addEventListener('click', e => { const p = prod(e.currentTarget.dataset.volver); p.estado = 'activo'; guardar(); filtro.q = ''; aviso(`Ya puede vender ${p.nombre} otra vez.`); ir('#productos/' + p.id); });
    $$('[data-rapido]', cuerpo).forEach(b => b.addEventListener('click', () => abrirRapido(b.dataset.con)));
  };
  pintar();
  $('#buscar')?.addEventListener('input', e => { filtro.q = e.target.value; pintar(); });
  $$('[data-cat]').forEach(b => b.addEventListener('click', () => { filtro.categoria = b.dataset.cat || null; filtro.vista = null; render(); }));
  $$('[data-vista-btn]').forEach(b => b.addEventListener('click', () => { filtro.vista = filtro.vista === b.dataset.vistaBtn ? null : b.dataset.vistaBtn; filtro.categoria = null; render(); }));
  $('#escanear')?.addEventListener('click', simularEscaneo);
  $('[data-costos]')?.addEventListener('click', abrirCostos);
  $('#gn-cuenta')?.addEventListener('toggle', e => { cuentaAbierta = e.target.open; });
  const plegar = abrir => {
    arribaAbierto = abrir; $('#arriba').classList.toggle('abierto', abrir);
    const b = $('#arriba-plegar'); b.setAttribute('aria-expanded', String(abrir)); b.firstChild.textContent = textoPlegar();
  };
  // Con el botón, el foco pasa a lo que se abrió, que está antes que el botón: así el teclado y el lector siguen
  // leyendo desde ahí. La pantalla no se mueve: lo abierto empieza donde estaba
  $('#arriba-plegar')?.addEventListener('click', () => {
    plegar(!arribaAbierto);
    if (arribaAbierto) { const t = $('#gn-t') && $('.ganando .cifra__valor') ? $('#gn-t') : $('#cj-t'); t?.focus({ preventScroll: true }); }
  });
  // Quien toca la tarjeta plegada busca lo que falta: se abre ahí mismo, sin mover la pantalla ni el foco
  $('#arriba')?.addEventListener('click', e => { if (!arribaAbierto && $('#arriba-plegar')?.offsetParent && !e.target.closest('button, a, summary')) plegar(true); });
}
function simularEscaneo() {
  // En el teléfono abre la cámara; en la computadora, el lector USB escribe en el buscador. Aquí se simula: a veces
  // lee un código que ya existe y a veces uno nuevo.
  const codigos = S.productos.flatMap(p => [p.codigo, ...p.variantes.map(v => v.codigo)]).filter(Boolean);
  const nuevo = Math.random() < 0.5 || !codigos.length;
  const codigo = nuevo ? '77' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0') : codigos[Math.floor(Math.random() * codigos.length)];
  const d = duenoDeCodigo(codigo);
  if (d) { aviso(`Leyó el código de ${d.p.nombre}${d.v ? ' ' + nombreVariante(d.v) : ''}`); ir('#productos/' + d.p.id); return; }
  filtro.q = codigo; filtro.categoria = null; filtro.vista = null; render();
}

/* ---------- Cambiar los precios de una categoría, con vista previa y deshacer ---------- */
function abrirCambiarPrecios(cat) {
  const ps = S.productos.filter(p => p.estado === 'activo' && p.categoria === cat);
  abrirCapa(`
    <div class="modal-fondo"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="cp-t" style="max-width:36rem">
      <div class="modal__cabeza"><h2 id="cp-t">Cambiar los precios de ${esc(cat)}</h2><button class="btn-ico" data-cerrar aria-label="Cerrar">${ic('cerrar')}</button></div>
      <div class="modal__cuerpo">
        <div class="pildoras" role="radiogroup" aria-label="Cómo cambiar">
          <label class="pildora"><input type="radio" name="cp-modo" value="pct" checked><span>Subir un porcentaje</span></label>
          <label class="pildora"><input type="radio" name="cp-modo" value="soles"><span>Subir unos soles</span></label>
        </div>
        <div class="campo"><label for="cp-valor" id="cp-et">¿Cuánto por ciento?</label><input id="cp-valor" inputmode="decimal" value="5"></div>
        <p class="campo__ayuda">Cada precio nuevo se redondea hacia arriba a los 10 céntimos. Lo que ya vendió no cambia.</p>
        <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Producto</th><th class="der">Ahora</th><th class="der">Nuevo</th></tr></thead><tbody id="cp-filas"></tbody></table></div></div>
      </div>
      <div class="modal__pie"><button class="btn btn-2" data-cerrar>Cancelar</button><button class="btn btn-1" id="cp-ok">Cambiar ${plural(ps.length, 'precio', 'precios')}</button></div>
    </div></div>`);
  const calc = () => {
    const modo = $('input[name=cp-modo]:checked').value;
    $('#cp-et').textContent = modo === 'pct' ? '¿Cuánto por ciento?' : '¿Cuántos soles?';
    const v = modo === 'pct' ? Number(String($('#cp-valor').value).replace(',', '.')) : leerSoles($('#cp-valor').value);
    const ok = v != null && !Number.isNaN(v) && v > 0;
    const sube = x => !ok ? x : modo === 'pct' ? subirPct(x, v) : Math.ceil((x + v) / 10) * 10;
    // Las tallas con precio propio también suben, y se ven en la lista
    const nuevos = ps.flatMap(p => [{ p, antes: p.precio, n: sube(p.precio) }, ...p.variantes.filter(x => x.precio).map(x => ({ p, v: x, antes: x.precio, n: sube(x.precio) }))]);
    $('#cp-filas').innerHTML = nuevos.map(x => `<tr><td>${esc(x.p.nombre)}${x.v ? ` <span class="texto-suave">${esc(nombreVariante(x.v))}</span>` : ''}</td><td class="der">${soles(x.antes)}</td><td class="der"><strong>${soles(x.n)}</strong></td></tr>`).join('');
    $('#cp-ok').disabled = !ok;
    return nuevos;
  };
  $$('input[name=cp-modo]').forEach(r => r.addEventListener('change', () => { $('#cp-valor').value = ''; calc(); $('#cp-valor').focus(); }));
  $('#cp-valor').addEventListener('input', calc);
  calc();
  $('#cp-ok').addEventListener('click', () => {
    const cambios = calc().filter(x => x.n !== x.antes);
    const poner = (x, precio, motivo) => { if (x.v) x.v.precio = precio; else cambiarPrecio(x.p, precio, motivo); };
    cambios.forEach(x => poner(x, x.n, 'Cambio de precios de ' + cat));
    guardar(); cerrarCapa(); render();
    aviso(`Cambió ${plural(cambios.length, 'precio', 'precios')}.`, 'Deshacer', () => { cambios.forEach(x => poner(x, x.antes, 'Deshizo el cambio')); guardar(); render(); });
  });
}
function cambiarPrecio(p, precio, motivo) {
  p.precio = precio;
  S.precios.push({ id: nuevoId(), producto: p.id, precio, fecha: hoyISO(), motivo });
}

/* ================================================================
   Crear rápido: nombre y precio en un paso, desde cualquier lugar
   ================================================================ */
function abrirRapido(con = '') {
  // Si dejó a medias el formulario completo, sigue ahí
  if (!con && borrador?.largo) { ir('#productos/nuevo'); return; }
  const esCodigo = /^\d{6,}$/.test(con || '');
  let codigo = esCodigo ? con : null, creado = false;
  const b = con ? {} : (borrador || {});
  const R = rubro();
  const unidades = regla('medida') ? unidadesDe(R) : ['unidad'];
  const tallas = regla('talla') && R.tallas ? Object.values(juegosDeTallas())[0] : null;
  abrirCapa(`
    <div class="modal-fondo"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="r-t" novalidate>
      <div class="modal__cabeza"><h2 id="r-t">Nuevo producto</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${ic('cerrar')}</button></div>
      <div class="modal__cuerpo">
        <div class="campo"><label for="r-nombre">Nombre</label><input id="r-nombre" autocomplete="off" placeholder="${R.plantilla[0] ? 'Por ejemplo, ' + esc(R.plantilla[0][0]) : 'Por ejemplo, Polo básico'}" value="${esCodigo ? '' : esc(con)}"><span class="campo__error" id="r-nombre-e" hidden></span><div class="fila-flex" id="r-nombre-p" hidden></div></div>
        ${unidades.length > 1 ? `<div class="campo"><span class="campo__etiqueta">Cómo lo vende</span><div class="pildoras" role="radiogroup" aria-label="Cómo lo vende">${unidades.map((u, i) => `<label class="pildora"><input type="radio" name="r-unidad" value="${u}" ${i === 0 ? 'checked' : ''}><span>${D.unidades[u].nombre}</span></label>`).join('')}</div></div>` : ''}
        <div class="campo campo--monto"><label for="r-precio" id="r-precio-et">Precio</label><div class="con-prefijo"><span>S/</span><input id="r-precio" inputmode="decimal" autocomplete="off" placeholder="0.00"></div><span class="campo__error" id="r-precio-e" hidden></span></div>
        ${regla('costo') ? `<div class="campo"><label for="r-costo">¿Cuánto le cuesta? <small>(si sabe)</small></label><div class="con-prefijo"><span>S/</span><input id="r-costo" inputmode="decimal" autocomplete="off" placeholder="0.00"></div><span class="campo__error" id="r-costo-e" hidden></span><span class="campo__ayuda" id="r-gana"></span></div>` : ''}
        ${tallas ? `<details class="mas" id="r-var"><summary>${ic('polo')}<span>¿Viene en varias tallas o colores?</span>${ic('abajo', 'flecha')}</summary><div class="seccion">
          <div class="campo"><span class="campo__etiqueta">Toque sus tallas</span><div class="fichas" role="group" aria-label="Tallas">${tallas.map(t => `<button type="button" class="ficha" data-rtalla="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div></div>
          <div class="campo"><span class="campo__etiqueta">Toque sus colores</span><div class="fichas" role="group" aria-label="Colores">${nombres('color').map(c => `<button type="button" class="ficha" data-rcolor="${esc(c)}" aria-pressed="false">${muestra(c)}${esc(c)}</button>`).join('')}</div><span class="campo__ayuda">¿Otro color, o tallas de calzado? Use «Agregar más datos».</span></div></div></details>` : ''}
        <details class="mas"><summary>${ic('etiqueta')}<span>Categoría: <strong id="r-cat-nombre">sin elegir</strong> <small id="r-cat-ayuda"></small></span>${ic('abajo', 'flecha')}</summary><div class="seccion">
          <div class="fichas" role="group" aria-label="Categoría" id="r-cats"></div>
          <div class="campo"><label for="r-cat-otra">Otra categoría</label><input id="r-cat-otra" autocomplete="off" placeholder="Por ejemplo, ${LISTA.categoria.ejemplo}"><span class="campo__ayuda" id="r-cat-es"></span></div></div></details>
        ${esCodigo ? `<p class="aviso" id="r-codigo">${ic('escanear')}<span>Con el código <strong>${esc(con)}</strong>.</span></p>` : ''}
        <button type="button" class="enlace" id="r-mas">${ic('lapiz')}Agregar más datos: foto, código${regla('stock') ? ', lo que tiene' : ''}${regla('talla') ? ', tallas' : ''}</button>
      </div>
      <div class="modal__pie"><button type="button" class="btn btn-2" id="r-otro">Crear y agregar otro</button><button type="submit" class="btn btn-1">Crear producto</button></div>
    </form></div>`, () => {
    // Cerrar sin crear conserva lo escrito para la próxima vez
    if (creado || con) return;
    const x = escrito(); borrador = x.nombre.trim() || x.precio.trim() || x.costo.trim() || x.tallas.length || x.colores.length ? x : null;
  });
  const f = $('#capas form');
  let cat = null, catTocada = false;
  const marcadas = k => $$(`[data-${k}][aria-pressed=true]`, f).map(x => x.dataset[k]);
  const escrito = () => ({ nombre: $('#r-nombre', f).value, precio: $('#r-precio', f).value, costo: $('#r-costo', f)?.value || '', categoria: cat, unidad: $('input[name=r-unidad]:checked', f)?.value, codigo: codigo || '', tallas: marcadas('rtalla'), colores: marcadas('rcolor') });
  const marcarCat = n => { cat = n; $('#r-cat-nombre').textContent = n || 'sin elegir'; $$('[data-rcat]', f).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rcat === n))); };
  const pintarCats = () => {
    $('#r-cats').innerHTML = enUso('categoria').map(c => `<button type="button" class="ficha" data-rcat="${esc(c.nombre)}" aria-pressed="false">${ic(c.icono)}${esc(c.nombre)}</button>`).join('');
    $$('[data-rcat]', f).forEach(b => b.addEventListener('click', () => { catTocada = true; $('#r-cat-ayuda').textContent = ''; $('#r-cat-otra').value = ''; $('#r-cat-es').textContent = ''; marcarCat(cat === b.dataset.rcat ? null : b.dataset.rcat); }));
  };
  pintarCats();
  // La suya: se escribe y ya está. Si es una que tiene con otro nombre, se marca esa
  $('#r-cat-otra').addEventListener('input', e => { const t = e.target.value; catTocada = !!limpio(t); $('#r-cat-ayuda').textContent = ''; marcarCat(nombreDe('categoria', t) || null); $('#r-cat-es').textContent = queEs('categoria', t); });
  $('#r-nombre').addEventListener('input', e => {
    if (catTocada) return;
    const g = adivinarCategoria(e.target.value);
    marcarCat(g); $('#r-cat-ayuda').textContent = g ? '(por el nombre)' : '';
  });
  $$('[data-rtalla],[data-rcolor]', f).forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))));
  $$('input[name=r-unidad]', f).forEach(r => r.addEventListener('change', () => { $('#r-precio-et').textContent = D.unidades[r.value].precio; leerGana(); }));
  const leerGana = () => {
    const pr = leerSoles($('#r-precio').value), co = $('#r-costo') ? leerSoles($('#r-costo').value) : null;
    if (!$('#r-gana')) return;
    $('#r-gana').textContent = pr && co != null ? (pr >= co ? `Le deja ${soles(pr - co)} ${D.unidades[$('input[name=r-unidad]:checked', f)?.value || 'unidad'].por}.` : `Lo vendería por menos de lo que le cuesta: pierde ${soles(co - pr)}.`) : '';
  };
  $('#r-precio').addEventListener('input', leerGana); $('#r-costo')?.addEventListener('input', leerGana);
  const leer = () => {
    const nombre = $('#r-nombre').value.trim(), precio = leerSoles($('#r-precio').value);
    const errN = !revisarNombre('r-nombre', nombre);
    const errP = errorDePrecio($('#r-precio').value);
    const errC = $('#r-costo')?.value.trim() && leerSoles($('#r-costo').value) == null ? NO_COSTO : '';
    mostrarError('r-precio', errP); mostrarError('r-costo', errC);
    if (errN) { $('#r-nombre').focus(); return null; }
    if (errP) { $('#r-precio').focus(); return null; }
    if (errC) { $('#r-costo').focus(); return null; }
    const tallasSel = marcadas('rtalla'), coloresSel = marcadas('rcolor'), nivel = nivelDe(tallasSel, coloresSel);
    return { nombre, precio, categoria: cat, unidad: $('input[name=r-unidad]:checked', f)?.value || 'unidad', codigo, nivel, tallas: tallasSel, colores: coloresSel, costo: $('#r-costo') ? leerSoles($('#r-costo').value) : null };
  };
  const crear = otro => {
    const d = leer(); if (!d) return;
    const p = crearProducto(d);
    if (d.costo != null) anotarCosto(p.id, d.costo * 100, 'Al crear el producto');
    guardar(); borrador = null;
    if (otro) {
      aviso(`Creó ${p.nombre}. Ya lo puede vender.`);
      f.reset(); cat = null; catTocada = false; pintarCats(); marcarCat(null); $('#r-cat-es').textContent = ''; $$('[data-rtalla],[data-rcolor]', f).forEach(b => b.setAttribute('aria-pressed', 'false')); 
      // El siguiente empieza limpio: sin el código ni el nombre que trajo la búsqueda
      codigo = null; $('#r-codigo')?.remove(); $('#r-nombre').value = ''; $('#r-precio-et').textContent = D.unidades.unidad.precio; $('#r-cat-ayuda').textContent = ''; leerGana();
      filtro.q = ''; render(); $('#r-nombre').focus(); return;
    }
    creado = true; cerrarCapa(); filtro.q = '';
    aviso(`Creó ${p.nombre}. Ya lo puede vender.`);
    ir('#productos/' + p.id);
  };
  f.addEventListener('submit', e => { e.preventDefault(); crear(false); });
  $('#r-otro').addEventListener('click', () => crear(true));
  $('#r-mas').addEventListener('click', () => {
    const x = { ...escrito(), largo: true }; creado = true; cerrarCapa(); borrador = x; ir('#productos/nuevo');
  });
  // Lo que había dejado escrito vuelve
  if (b.nombre) $('#r-nombre').value = b.nombre;
  if (b.precio) $('#r-precio').value = b.precio;
  if (b.costo && $('#r-costo')) $('#r-costo').value = b.costo;
  if (b.categoria) { catTocada = true; marcarCat(nombreDe('categoria', b.categoria)); if (!valorDe('categoria', b.categoria)) $('#r-cat-otra').value = b.categoria; }
  if (b.unidad) { const u = $(`input[name=r-unidad][value=${b.unidad}]`, f); if (u) { u.checked = true; $('#r-precio-et').textContent = D.unidades[b.unidad].precio; } }
  (b.tallas || []).map(t => nombreDe('talla', t)).forEach(t => $(`[data-rtalla="${CSS.escape(t)}"]`, f)?.setAttribute('aria-pressed', 'true'));
  (b.colores || []).map(c => nombreDe('color', c)).forEach(c => $(`[data-rcolor="${CSS.escape(c)}"]`, f)?.setAttribute('aria-pressed', 'true'));
  if ($('#r-var') && (b.tallas?.length || b.colores?.length)) $('#r-var').open = true;
  leerGana();
  setTimeout(() => $(esCodigo || con ? '#r-precio' : '#r-nombre')?.focus(), 30);
  if (con && !esCodigo) $('#r-nombre').dispatchEvent(new Event('input'));
}
let borrador = null;
// Qué pasará con lo que escribe en «Otra categoría», dicho antes de guardar
const queEs = (tipo, t) => { const v = valorDe(tipo, t); return !limpio(t) ? '' : v ? `Es su ${LISTA[tipo].uno} ${v.nombre}.` : 'Queda en sus listas para el próximo producto.'; };
const OTRA = '+otra';
// Igual a uno que tiene: se lo muestra. Parecido: pregunta si es el mismo. Nunca junta dos sin preguntar
let nombreAceptado = null;
function revisarNombre(id, nombre, p = null) {
  const igual = nombre && S.productos.find(x => x !== p && x.estado === 'activo' && sinTilde(limpio(x.nombre)) === sinTilde(limpio(nombre)));
  const sim = nombre && !igual && nombreAceptado !== nombre && !(p && p.nombre === nombre) ? parecidoA(nombre, p) : null;
  mostrarError(id, !nombre ? 'Escriba el nombre.' : igual ? 'Ya tiene un producto con ese nombre.' : sim ? `Se parece a «${sim.nombre}», que ya tiene. ¿Es el mismo?` : '');
  const caja = $(`#${id}-p`), otro = igual || sim;
  caja.hidden = !otro;
  caja.innerHTML = otro ? `<button type="button" class="btn btn-2 btn-chico" data-ver>${sim ? 'Sí, ver ese' : `Ver ${esc(otro.nombre)}`}</button>${sim ? '<button type="button" class="btn btn-2 btn-chico" data-distinto>No, es otro</button>' : ''}` : '';
  $('[data-ver]', caja)?.addEventListener('click', () => { cerrarCapa(); borrador = null; ir('#productos/' + otro.id); });
  $('[data-distinto]', caja)?.addEventListener('click', () => { nombreAceptado = nombre; caja.hidden = true; caja.closest('form').requestSubmit(); });
  return !!nombre && !otro;
}
function mostrarError(id, msg) {
  // Por id y no por selector: una talla puede llamarse «38.5»
  const e = document.getElementById(id + '-e'), i = document.getElementById(id);
  if (!e || !i) return;
  e.hidden = !msg; e.textContent = msg; i.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (msg) i.setAttribute('aria-describedby', id + '-e'); else i.removeAttribute('aria-describedby');
}

/* ================================================================
   Pantalla 2. El formulario completo: lo básico arriba, lo demás según lo que lleva el negocio
   ================================================================ */
// Un costo distinto puede ser un precio nuevo del proveedor o un error al anotarlo: solo el error corrige lo ya vendido
const porQueCambio = id => `<div class="campo"><span class="campo__etiqueta">¿Por qué cambia?</span><div class="pildoras" role="radiogroup" aria-label="Por qué cambia el costo"><label class="pildora"><input type="radio" name="${id}-porque" value="nuevo" checked><span>Ahora me cuesta esto</span></label><label class="pildora"><input type="radio" name="${id}-porque" value="error"><span>Lo había anotado mal</span></label></div></div>`;
const esError = id => $(`input[name=${id}-porque]:checked`)?.value === 'error';
// Los errores del costo, en los tres lugares donde se anota: lo que no se entiende se dice, nunca se pierde callado
function revisarCosto(ids, porPaquete, unidad, obligatorio) {
  const [uno, pago, cuantas] = ids, t = i => $('#' + i)?.value.trim() ?? '';
  const e1 = !porPaquete && (t(uno) ? leerSoles(t(uno)) == null : obligatorio) ? (t(uno) ? NO_COSTO : 'Escriba el costo, por ejemplo 12.50.') : '';
  const algo = porPaquete && (t(pago) || t(cuantas) || obligatorio);
  const e2 = algo && !leerSoles(t(pago)) ? 'Escriba cuánto pagó, por ejemplo 45.00.' : '';
  const e3 = algo && !leerCantidad(t(cuantas), unidad) ? 'Escriba cuántos trae, por ejemplo 12.' : '';
  mostrarError(uno, e1); mostrarError(pago, e2); mostrarError(cuantas, e3);
  const malo = e1 ? uno : e2 ? pago : e3 ? cuantas : null;
  if (malo) $('#' + malo).focus();
  return !malo;
}
const botonColor = (c, si) => `<button type="button" class="ficha" data-color="${esc(c)}" aria-pressed="${si}">${muestra(c)}${esc(c)}</button>`;
function pantallaFormulario(p) {
  const R = rubro(), nuevo = !p;
  const b = nuevo ? (borrador || {}) : { nombre: p.nombre, precio: (p.precio / 100).toFixed(2), categoria: p.categoria, unidad: p.unidad, codigo: p.codigo || '' };
  const unidades = regla('medida') ? unidadesDe(R) : [b.unidad && b.unidad !== 'unidad' ? b.unidad : 'unidad'];
  const unidad = b.unidad || 'unidad';
  const tallasDe = juegosDeTallas();
  // Lo que dejó a medias puede llevar un nombre que después cambió en sus listas
  if (nuevo) ['tallas', 'colores'].forEach(k => { if (b[k]) b[k] = b[k].map(t => nombreDe(k === 'tallas' ? 'talla' : 'color', t)); });
  const catB = b.categoria ? nombreDe('categoria', b.categoria) : '', catNueva = catB && !valorDe('categoria', catB);
  const vTallas = p ? [...new Set(p.variantes.map(v => v.talla).filter(Boolean))] : [];
  const vColores = p ? [...new Set(p.variantes.map(v => v.color).filter(Boolean))] : [];
  const conVariantes = regla('talla') || (p && p.variantes.length);
  despues.push(() => enganchaFormulario(p, b));
  return `
  <form class="pagina pagina--angosta" id="form-prod" novalidate>
    <a class="volver" href="${nuevo ? '#productos' : '#productos/' + p.id}">${ic('volver')}${nuevo ? 'Productos' : esc(p.nombre)}</a>
    <div class="cabeza__titulo"><h1>${nuevo ? 'Nuevo producto' : 'Editar producto'}</h1><p class="cabeza__sub">${nuevo ? 'Con el nombre y el precio ya lo puede vender. Lo demás es opcional.' : 'Lo que ya vendió no cambia.'}</p>${nuevo && borrador ? '<p class="texto-suave">Seguimos con lo que había escrito. <button type="button" class="enlace" id="f-denuevo">Empezar de nuevo</button></p>' : ''}</div>

    <section class="tarjeta seccion" aria-labelledby="f-basico">
      <h2 id="f-basico">Lo básico</h2>
      <div class="campo"><label for="f-nombre">Nombre</label><input id="f-nombre" autocomplete="off" value="${esc(b.nombre || '')}" placeholder="Por ejemplo, ${esc(R.plantilla[0]?.[0] || 'Polo básico')}"><span class="campo__error" id="f-nombre-e" hidden></span><div class="fila-flex" id="f-nombre-p" hidden></div></div>
      ${unidades.length > 1 ? `<div class="campo"><span class="campo__etiqueta">Cómo lo vende</span><div class="pildoras" role="radiogroup" aria-label="Cómo lo vende">${unidades.map(u => `<label class="pildora"><input type="radio" name="f-unidad" value="${u}" ${u === unidad ? 'checked' : ''} ${p && p.variantes.length && u !== 'unidad' ? 'disabled' : ''}><span>${u === 'unidad' ? '' : ic('balanza')}${D.unidades[u].nombre}</span></label>`).join('')}</div></div>` : ''}
      <div class="formulario">
        <div class="campo campo--monto"><label for="f-precio" id="f-precio-et">${D.unidades[unidad].precio}</label><div class="con-prefijo"><span>S/</span><input id="f-precio" inputmode="decimal" autocomplete="off" value="${esc(b.precio || '')}" placeholder="0.00"></div><span class="campo__error" id="f-precio-e" hidden></span></div>
        <div class="campo"><label for="f-cat">Categoría <small>(opcional)</small></label><select id="f-cat"><option value="">Sin categoría</option>${[...new Set([...nombres('categoria'), ...(catB && !catNueva ? [catB] : [])])].map(n => `<option ${catB === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="${OTRA}" ${catNueva ? 'selected' : ''}>Otra categoría…</option></select>
          <div class="campo" id="f-cat-otra-campo" ${catNueva ? '' : 'hidden'}><label for="f-cat-otra" class="oculto">Escriba su categoría</label><input id="f-cat-otra" autocomplete="off" placeholder="Escríbala, por ejemplo ${LISTA.categoria.ejemplo}" value="${catNueva ? esc(catB) : ''}"><span class="campo__error" id="f-cat-otra-e" hidden></span><span class="campo__ayuda" id="f-cat-es"></span></div></div>
      </div>
      ${regla('medida') ? `<p class="campo__ayuda" id="f-peso-ayuda" ${unidad === 'unidad' ? 'hidden' : ''}>${ic('info')} Al vender puede escribir la cantidad o lo que le piden en soles, y el sistema calcula cuánto es.</p>` : ''}
    </section>

    ${regla('costo') ? `
    <section class="tarjeta seccion" aria-labelledby="f-costo-t">
      <div class="seccion__cabeza"><span class="icono-mosaico icono-mosaico--entra">${ic('sube')}</span><div><h2 id="f-costo-t">Cuánto le deja</h2><small>Con el costo le decimos cuánto gana en cada venta.</small></div></div>
      ${p ? `<p class="aviso">${ic('info')}<span>Su costo de hoy es <strong>${costoVigente(p) == null ? 'sin anotar' : costoEnSoles(costoVigente(p))}</strong>. Si cambió, anote el nuevo abajo: el de antes queda en su historia y lo vendido guarda el suyo.</span></p>` : ''}
      <div class="segmento" role="group" aria-label="Cómo lo compra"><button type="button" data-compra="unidad" aria-pressed="true">Lo compro por unidad</button><button type="button" data-compra="paquete" aria-pressed="false">Por paquete o caja</button></div>
      <div class="formulario">
        <div class="campo" data-solo="unidad"><label for="f-costo">${p ? 'Costo nuevo' : '¿Cuánto le cuesta?'} <small>(si sabe)</small></label><div class="con-prefijo"><span>S/</span><input id="f-costo" inputmode="decimal" autocomplete="off" value="${esc(b.costo || '')}" placeholder="0.00"></div><span class="campo__error" id="f-costo-e" hidden></span></div>
        <div class="campo" data-solo="paquete" hidden><label for="f-paq-pago">¿Cuánto pagó por el paquete?</label><div class="con-prefijo"><span>S/</span><input id="f-paq-pago" inputmode="decimal" autocomplete="off" placeholder="0.00"></div><span class="campo__error" id="f-paq-pago-e" hidden></span></div>
        <div class="campo" data-solo="paquete" hidden><label for="f-paq-cuantas">¿Cuántos trae?</label><input id="f-paq-cuantas" inputmode="decimal" autocomplete="off" placeholder="12"><span class="campo__error" id="f-paq-cuantas-e" hidden></span></div>
      </div>
      ${p && costoVigente(p) != null ? porQueCambio('f') : ''}
      <div id="f-lectura"></div>
      <div class="campo"><span class="campo__etiqueta">¿No sabe qué precio poner? Toque cuánto quiere ganar</span>
        <div class="fichas" id="f-sugeridos"></div></div>
    </section>` : ''}

    ${conVariantes ? `
    <details class="tarjeta mas" id="f-var" ${vTallas.length || vColores.length || b.tallas?.length || b.colores?.length ? 'open' : ''}>
      <summary>${ic('polo')}<span id="f-var-t">¿Viene en varias tallas o colores? <small>(si no, sáltelo)</small></span>${ic('abajo', 'flecha')}</summary>
      <div class="seccion">
      ${p && p.variantes.length ? `<p class="aviso">${ic('info')}<span>Tiene ${resumenVariantes(p)}. Puede sumar tallas o colores${tieneMovimientos(p) ? '; los que ya tiene se quedan' : ''}.</span></p>` : ''}
      <div class="campo"><span class="campo__etiqueta">Tallas</span>
        <div class="fila-flex"><div class="pildoras" role="radiogroup" aria-label="Juego de tallas">${Object.keys(tallasDe).map((k, i) => `<label class="pildora"><input type="radio" name="f-juego" value="${k}" ${i === 0 ? 'checked' : ''}><span>${k}</span></label>`).join('')}</div></div>
        <div class="fichas" id="f-tallas"></div>
        <div class="campo-con-boton"><input id="f-talla-otra" class="campo-chico" placeholder="Otra talla, por ejemplo 3XL" aria-label="Otra talla"><button type="button" class="btn btn-2 btn-chico" id="f-talla-mas">${ic('mas')}Agregar</button></div>
      </div>
      <div class="campo"><span class="campo__etiqueta">Colores</span>
        <div class="fichas" id="f-colores">${[...new Set([...nombres('color'), ...vColores, ...(b.colores || [])])].map(c => botonColor(c, vColores.includes(c))).join('')}</div>
        <div class="campo-con-boton"><input id="f-color-otro" class="campo-chico" placeholder="Otro color, por ejemplo lila" aria-label="Otro color"><button type="button" class="btn btn-2 btn-chico" id="f-color-mas">${ic('mas')}Agregar</button></div>
      </div>
      <span class="campo__error" id="f-var-e" role="alert" hidden></span>
      <div id="f-grilla"></div>
      <label class="casilla" id="f-precio-talla-fila" hidden><input type="checkbox" id="f-precio-talla"><span>Alguna talla tiene otro precio</span></label>
      <div id="f-precios-talla" hidden></div>
      </div>
    </details>` : ''}

    ${regla('stock') ? `
    <section class="tarjeta seccion" aria-labelledby="f-stock-t">
      <div class="seccion__cabeza"><span class="icono-mosaico">${ic('paquete')}</span><div><h2 id="f-stock-t">${p?.variantes.length ? 'Cuándo avisarle' : 'Lo que tiene'}</h2><small>Le avisamos cuando se esté acabando.</small></div></div>
      <div class="formulario">
        ${p?.variantes.length ? '' : nuevo ? `<div class="campo" id="f-tiene-campo"><label for="f-tiene">¿Cuántos tiene ahora?</label><div class="con-sufijo"><input id="f-tiene" inputmode="decimal" autocomplete="off" value="${esc(b.tiene || '')}" placeholder="0"><span id="f-tiene-u">${D.unidades[unidad].corto}</span></div><span class="campo__error" id="f-tiene-e" hidden></span></div>` : `<div class="campo"><span class="campo__etiqueta">Le quedan</span><p class="cifra__valor">${cant(stock(p), p.unidad)}</p><span class="campo__ayuda">Se cambia contando o anotando lo que llegó, en el producto.</span></div>`}
        <div class="campo"><label for="f-umbral">Avisarme cuando queden <small>${conVariantes ? '(de cada talla o color)' : ''}</small></label><div class="con-sufijo"><input id="f-umbral" inputmode="decimal" autocomplete="off" value="${cant(p ? umbralDe(p) : R.umbral * 1000, 'unidad') === '—' ? '' : (p ? umbralDe(p) : R.umbral * 1000) / 1000}"><span>${D.unidades[unidad].corto}</span></div><span class="campo__error" id="f-umbral-e" hidden></span>
          <span class="campo__ayuda">${p && umbralSugerido(p) ? fraseUmbral(p) : 'Cuando tenga ventas, le sugerimos cuándo avisar.'}</span></div>
      </div>
    </section>` : ''}

    <details class="tarjeta mas" ${b.codigo ? 'open' : ''}>
      <summary>${ic('foto')}<span>Foto y código de barras <small>(opcional)</small></span>${ic('abajo', 'flecha')}</summary>
      <div class="seccion">
        <div class="fila-flex"><span id="f-foto-cuadro">${cuadro(p || { categoria: b.categoria, foto: b.foto || null }, true)}</span>
          <div class="fila-flex"><label class="btn btn-2">${ic('camara')}Tomar o elegir foto<input type="file" id="f-foto" accept="image/*" capture="environment" class="oculto"></label><button type="button" class="enlace" id="f-foto-quitar" ${p?.foto || b.foto ? '' : 'hidden'}>Quitar foto</button></div></div>
        <p class="campo__ayuda">Sin foto, usamos el dibujo de su categoría. La foto se achica en el teléfono para gastar pocos datos.</p>
        <div class="campo"><label for="f-codigo">Código de barras <small>(si la etiqueta lo trae)</small></label><div class="campo-con-boton"><input id="f-codigo" inputmode="numeric" autocomplete="off" value="${esc(b.codigo || '')}"><button type="button" class="btn btn-2" id="f-escanear">${ic('escanear')}Escanear</button></div><span class="campo__error" id="f-codigo-e" hidden></span><span class="campo__ayuda">Son los números debajo de las rayitas. Si no trae, déjelo vacío: se vende igual.</span></div>
      </div>
    </details>

    <div class="barra-accion pie-fijo"><a class="btn btn-2" id="f-cancelar" href="${nuevo ? '#productos' : '#productos/' + p.id}">Cancelar</a><button class="btn btn-1" type="submit">${nuevo ? 'Crear producto' : 'Guardar cambios'}</button></div>
  </form>`;
}
function enganchaFormulario(p, b) {
  const f = $('#form-prod');
  const R = rubro();
  let foto = p?.foto || b.foto || null, compra = 'unidad';
  const unidadSel = () => $('input[name=f-unidad]:checked')?.value || p?.unidad || b.unidad || 'unidad';
  // El costo por unidad, en diezmilésimas: de lo que escribió o del paquete
  const costoD = () => {
    if (!$('#f-costo')) return null;
    if (compra === 'paquete') {
      const pago = leerSoles($('#f-paq-pago').value), n = leerCantidad($('#f-paq-cuantas').value, unidadSel());
      return pago && n ? costoDePaquete(pago, n) : null;
    }
    const c = leerSoles($('#f-costo').value); return c == null ? (p ? costoVigente(p) : null) : c * 100;
  };
  const lectura = () => {
    const el = $('#f-lectura'); if (!el) return;
    const pr = leerSoles($('#f-precio').value), c = costoD();
    const u = unidadSel(), por = D.unidades[u].por;
    const paq = compra === 'paquete' && c != null ? `<span class="cifra__nota">${D.unidades[u].costo}: ${costoEnSoles(c)}.</span>` : '';
    if (pr && c != null) {
      const g = leDeja(pr, c), pc = porcentaje(pr, c);
      el.innerHTML = g < 0
        ? `<div class="lectura lectura--ojo"><span class="icono-mosaico icono-mosaico--sale">${ic('alerta')}</span><div class="cifra"><span class="cifra__etiqueta">Pierde ${por}</span><span class="cifra__valor">${soles(-g)}</span><span class="cifra__nota">Lo vende por menos de lo que le cuesta.</span>${paq}</div></div>`
        : `<div class="lectura ${pc < 10 ? 'lectura--ojo' : 'lectura--bien'}"><span class="icono-mosaico ${pc < 10 ? 'icono-mosaico--sale' : 'icono-mosaico--entra'}">${ic('sube')}</span><div class="cifra"><span class="cifra__etiqueta">Le deja ${por}</span><span class="cifra__valor">${soles(g)}</span><span class="cifra__nota">De cada ${soles(pr)} que vende, ${soles(g)} son suyos (${pc} %).${pc < 10 ? ' Es poco.' : ''}</span>${paq}</div></div>`;
    } else el.innerHTML = paq ? `<div class="lectura">${paq}</div>` : '';
    const sug = $('#f-sugeridos');
    if (sug) sug.innerHTML = c != null ? [20, 30, 40].map(x => `<button type="button" class="ficha" data-precio="${precioParaGanar(c, x)}">Ganar ${x} %: ${soles(precioParaGanar(c, x))}</button>`).join('') : '<span class="texto-suave">Escriba primero cuánto le cuesta.</span>';
    $$('[data-precio]', sug).forEach(bt => bt.addEventListener('click', () => { $('#f-precio').value = (bt.dataset.precio / 100).toFixed(2); lectura(); }));
  };
  $('#f-precio').addEventListener('input', lectura);
  ['#f-costo', '#f-paq-pago', '#f-paq-cuantas'].forEach(s => $(s)?.addEventListener('input', lectura));
  $$('[data-compra]').forEach(bt => bt.addEventListener('click', () => {
    compra = bt.dataset.compra;
    $$('[data-compra]').forEach(x => x.setAttribute('aria-pressed', String(x === bt)));
    $$('[data-solo]').forEach(x => { x.hidden = x.dataset.solo !== compra; });
    lectura();
  }));
  $$('input[name=f-unidad]').forEach(r => r.addEventListener('change', () => {
    const u = r.value;
    $('#f-precio-et').textContent = D.unidades[u].precio;
    if ($('#f-tiene-u')) $('#f-tiene-u').textContent = D.unidades[u].corto;
    if ($('#f-peso-ayuda')) $('#f-peso-ayuda').hidden = u === 'unidad';
    lectura();
  }));
  const faltaCat = () => $('#f-cat').value === OTRA && !limpio($('#f-cat-otra').value) ? 'Escriba la categoría, o elija «Sin categoría».' : '';
  const catElegida = () => $('#f-cat').value === OTRA ? nombreDe('categoria', $('#f-cat-otra').value) || null : $('#f-cat').value || null;
  $('#f-cat').addEventListener('change', e => { const otra = $('#f-cat').value === OTRA; $('#f-cat-otra-campo').hidden = !otra; if (otra && e.isTrusted) $('#f-cat-otra').focus(); if (!foto) $('#f-foto-cuadro').innerHTML = cuadro({ categoria: catElegida(), foto: null }, true); });
  $('#f-cat-otra').addEventListener('input', e => { $('#f-cat-es').textContent = queEs('categoria', e.target.value); mostrarError('f-cat-otra', ''); });
  $('#f-nombre').addEventListener('input', e => { if (!$('#f-cat').value) { const g = adivinarCategoria(e.target.value); if (g) { $('#f-cat').value = g; $('#f-cat').dispatchEvent(new Event('change')); } } });
  $('#f-foto').addEventListener('change', e => {
    const file = e.target.files[0]; if (!file) return;
    achicarFoto(file).then(url => { foto = url; $('#f-foto-cuadro').innerHTML = cuadro({ categoria: catElegida(), foto }, true); $('#f-foto-quitar').hidden = false; });
  });
  $('#f-foto-quitar').addEventListener('click', () => { foto = null; $('#f-foto-cuadro').innerHTML = cuadro({ categoria: catElegida(), foto: null }, true); $('#f-foto-quitar').hidden = true; });
  $('#f-escanear').addEventListener('click', () => { $('#f-codigo').value = '77' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0'); aviso('Leyó el código.'); });

  // Las tallas y los colores: la grilla se arma con lo elegido, y cada casilla pide lo que tiene
  const tallasDe = juegosDeTallas();
  const elegidasT = new Set(p ? p.variantes.map(v => v.talla).filter(Boolean) : []);
  const elegidosC = new Set(p ? p.variantes.map(v => v.color).filter(Boolean) : []);
  const extras = new Set([...elegidasT].filter(t => !Object.values(tallasDe).flat().includes(t)));
  const cantidades = { ...(b.cantidades || {}) };
  if (!p) { (b.tallas || []).forEach(t => { elegidasT.add(t); if (!Object.values(tallasDe).flat().includes(t)) extras.add(t); }); (b.colores || []).forEach(c => elegidosC.add(c)); }
  // Con cantidades anotadas, las tallas y los colores que ya existen no se quitan: se suman otros
  const fijo = !!p && p.variantes.length > 0 && tieneMovimientos(p);
  const fijosT = new Set(fijo ? elegidasT : []), fijosC = new Set(fijo ? elegidosC : []);
  const pintarTallas = () => {
    const juego = $('input[name=f-juego]:checked')?.value; if (!juego) return;
    const lista = [...new Set([...tallasDe[juego], ...extras, ...[...elegidasT].filter(t => !tallasDe[juego].includes(t))])];
    $('#f-tallas').innerHTML = lista.map(t => `<button type="button" class="ficha" data-talla="${esc(t)}" aria-pressed="${elegidasT.has(t)}" ${fijosT.has(t) ? 'disabled' : ''}>${esc(t)}</button>`).join('');
    $$('[data-talla]').forEach(bt => bt.addEventListener('click', () => { const t = bt.dataset.talla; elegidasT.has(t) ? elegidasT.delete(t) : elegidasT.add(t); pintarTallas(); pintarGrilla(); }));
  };
  const mostrarErrorTallas = msg => { const e = $('#f-var-e'); if (e) { e.hidden = !msg; e.textContent = msg; } };
  const pintarGrilla = () => {
    const el = $('#f-grilla'); if (!el) return;
    const ts = ordenarTallas(elegidasT), cs = [...elegidosC];
    mostrarErrorTallas('');
    const campoTiene = $('#f-tiene-campo'); if (campoTiene) { campoTiene.hidden = !!(ts.length || cs.length); if (campoTiene.hidden) $('#f-tiene').value = ''; }
    if (!ts.length && !cs.length) { el.innerHTML = '<p class="texto-suave">Sin tallas ni colores, se vende como un solo producto.</p>'; return; }
    const filas = cs.length ? cs : [null], cols = ts.length ? ts : [null];
    const conStock = regla('stock');
    if (!conStock) { el.innerHTML = `<p class="texto-suave">${plural(filas.length * cols.length, 'combinación', 'combinaciones')}: ${[cols[0] && esc(ts.join(', ')), filas[0] && 'en ' + esc(cs.join(', '))].filter(Boolean).join(' ')}.</p>`; pintarPreciosTalla(); return; }
    const existente = (t, c) => p?.variantes.find(v => v.talla === t && v.color === c);
    el.innerHTML = `<p class="campo__etiqueta">${plural(filas.length * cols.length, 'combinación', 'combinaciones')}${conStock ? '. Escriba cuántas tiene de cada una.' : '.'}</p>
      <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla rejilla-variantes"><thead><tr><th>${cs.length ? 'Color' : ''}</th>${cols.map(t => `<th class="der">${t ? esc(t) : 'Cantidad'}</th>`).join('')}</tr></thead>
      <tbody>${filas.map(c => `<tr><td>${c ? `<span class="fila-flex">${muestra(c)}${esc(c)}</span>` : 'Todas'}</td>${cols.map(t => {
        const k = (t || '') + '|' + (c || ''); const ex = existente(t, c);
        return `<td class="der casilla-stock">${conStock ? (ex ? `<span title="Se cambia contando, en el producto">${cant(stock(p, ex.id), 'unidad')}</span>` : `<input inputmode="numeric" data-k="${esc(k)}" value="${esc(cantidades[k] ?? '')}" placeholder="0" aria-label="Cantidad ${esc([t, c].filter(Boolean).join(' '))}">`) : ic('visto')}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    $$('input[data-k]', el).forEach(i => i.addEventListener('input', () => { cantidades[i.dataset.k] = i.value; }));
    pintarPreciosTalla();
  };
  const preciosTalla = { ...(b.preciosTalla || {}) };
  p?.variantes.forEach(v => { if (v.talla && v.precio) preciosTalla[v.talla] = (v.precio / 100).toFixed(2); });
  const preciosAlAbrir = { ...preciosTalla };
  const pintarPreciosTalla = () => {
    const el = $('#f-precios-talla'); if (!el) return;
    $('#f-precio-talla-fila').hidden = elegidasT.size < 2 && !$('#f-precio-talla').checked;
    el.hidden = !$('#f-precio-talla').checked;
    el.innerHTML = elegidasT.size ? `<div class="formulario">${ordenarTallas(elegidasT).map(t => `<div class="campo"><label for="pt-${esc(t)}">Precio de la ${esc(t)}</label><div class="con-prefijo"><span>S/</span><input id="pt-${esc(t)}" data-pt="${esc(t)}" inputmode="decimal" placeholder="${esc($('#f-precio').value || '0.00')}" value="${esc(preciosTalla[t] ?? '')}"></div><span class="campo__error" id="pt-${esc(t)}-e" hidden></span></div>`).join('')}</div><p class="campo__ayuda">Deje vacías las que tienen el mismo precio de arriba.</p>` : '<p class="texto-suave">Elija primero las tallas.</p>';
    $$('[data-pt]', el).forEach(i => i.addEventListener('input', () => { preciosTalla[i.dataset.pt] = i.value; }));
  };
  if ($('#f-tallas')) {
    $$('input[name=f-juego]').forEach(r => r.addEventListener('change', pintarTallas));
    $$('[data-color]').forEach(bt => { bt.disabled = fijosC.has(bt.dataset.color); bt.setAttribute('aria-pressed', String(elegidosC.has(bt.dataset.color))); });
    if (Object.keys(preciosTalla).length) $('#f-precio-talla').checked = true;
    const tocarColor = bt => bt.addEventListener('click', () => { const c = bt.dataset.color; elegidosC.has(c) ? elegidosC.delete(c) : elegidosC.add(c); bt.setAttribute('aria-pressed', String(elegidosC.has(c))); pintarGrilla(); });
    $$('[data-color]').forEach(tocarColor);
    // Su propio color: si ya está en la lista, solo lo marca
    const sumarColor = () => {
      const t = limpio($('#f-color-otro').value); if (!t) return;
      const c0 = nombreDe('color', t), ya = $$('[data-color]').find(x => claveDe('color', x.dataset.color) === claveDe('color', c0)), c = ya?.dataset.color || c0;
      elegidosC.add(c); $('#f-color-otro').value = '';
      if (ya) ya.setAttribute('aria-pressed', 'true'); else { $('#f-colores').insertAdjacentHTML('beforeend', botonColor(c, true)); tocarColor($('#f-colores').lastElementChild); }
      pintarGrilla();
    };
    $('#f-color-mas').addEventListener('click', sumarColor);
    // Enter en estas dos casillas agrega, no crea el producto
    [['#f-color-otro', '#f-color-mas'], ['#f-talla-otra', '#f-talla-mas']].forEach(([i, bt]) => $(i).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $(bt).click(); } }));
    $('#f-talla-mas').addEventListener('click', () => { const t0 = nombreDe('talla', $('#f-talla-otra').value); if (!t0) return; const t = [...elegidasT, ...extras].find(x => claveDe('talla', x) === claveDe('talla', t0)) || t0; extras.add(t); elegidasT.add(t); $('#f-talla-otra').value = ''; pintarTallas(); pintarGrilla(); });
    $('#f-precio-talla').addEventListener('change', pintarPreciosTalla);
    pintarTallas(); pintarGrilla();
  }
  lectura();

  f.addEventListener('submit', e => {
    e.preventDefault();
    // Lo que escribió en «Otra talla» u «Otro color» cuenta aunque no haya tocado «Agregar»
    const sueltos = ['#f-talla-otra', '#f-color-otro'].map(q => limpio($(q)?.value)).filter(Boolean);
    if (sueltos.length) {
      $('#f-talla-mas').click(); $('#f-color-mas').click();
      if (regla('stock')) { mostrarErrorTallas(`Agregamos ${sueltos.join(' y ')}. Escriba cuántas tiene, o guarde otra vez si no las contó.`); $('#f-grilla').scrollIntoView({ block: 'center' }); return; }
    }
    const nombre = limpio($('#f-nombre').value), precio = leerSoles($('#f-precio').value), codigo = $('#f-codigo').value.trim() || null;
    const errN = !revisarNombre('f-nombre', nombre, p);
    const errP = errorDePrecio($('#f-precio').value);
    const dueno = duenoDeCodigo(codigo)?.p, otro = dueno && dueno !== p ? dueno : null;
    const errC = otro ? `Ese código ya es de ${otro.nombre}.` : '';
    const u = unidadSel();
    const tiene = $('#f-tiene') ? $('#f-tiene').value : '';
    const errT = tiene && leerCantidad(tiene, u) == null ? errorDeCantidad(u) : '';
    const errU = $('#f-umbral')?.value.trim() && leerCantidad($('#f-umbral').value, u) == null ? errorDeCantidad(u) : '';
    mostrarError('f-umbral', errU);
    mostrarError('f-precio', errP); mostrarError('f-codigo', errC); mostrarError('f-tiene', errT);
    const errK = faltaCat(); mostrarError('f-cat-otra', errK);
    const primero = errN ? '#f-nombre' : errP ? '#f-precio' : errK ? '#f-cat-otra' : errC ? '#f-codigo' : errT ? '#f-tiene' : errU ? '#f-umbral' : null;
    if (primero) { if (errC) $('details.mas').open = true; $(primero).focus(); return; }
    if ($('#f-costo') && !revisarCosto(['f-costo', 'f-paq-pago', 'f-paq-cuantas'], compra === 'paquete', u, false)) return;
    const c = costoD();
    const umbral = $('#f-umbral') ? leerCantidad($('#f-umbral').value, u) : null;
    const ts = ordenarTallas(elegidasT), cs = [...elegidosC], nivel = nivelDe(ts, cs);
    // Pasar de un solo producto a tallas, o de tallas a tallas y colores, con cantidades anotadas pide repartirlas
    if (p && nivel !== p.nivel && tieneMovimientos(p)) {
      mostrarErrorTallas('Ya anotó cuántos tiene de este producto. Para pasarlo a otras tallas o colores hay que repartir esas cantidades, y eso llega con la parte del stock.');
      $('#f-var-t').scrollIntoView({ block: 'start' }); return;
    }
    const conPropio = $('#f-precio-talla')?.checked, pts = {};
    for (const t of conPropio ? ts : []) {
      const v = String(preciosTalla[t] ?? '').trim(); if (!v) continue;
      const m = leerSoles(v); mostrarError('pt-' + t, m ? '' : 'No entendimos ese precio. Escríbalo así: 12.50.');
      if (!m) { document.getElementById('pt-' + t).focus(); return; }
      pts[t] = m;
    }
    const malas = Object.entries(cantidades).filter(([, q]) => String(q).trim() && leerCantidad(q, 'unidad') == null).map(([k]) => $(`input[data-k="${CSS.escape(k)}"]`)).filter(Boolean);
    $$('#f-grilla input[data-k]').forEach(i => i.setAttribute('aria-invalid', String(malas.includes(i))));
    if (malas.length) { mostrarErrorTallas('Escriba las cantidades en números enteros, como 3.'); malas[0].focus(); return; }
    const cuantasDe = v => { const q = cantidades[(v.talla || '') + '|' + (v.color || '')]; return q === undefined || !String(q).trim() ? null : leerCantidad(q, 'unidad'); };
    let prod2;
    if (!p) {
      prod2 = crearProducto({ nombre, categoria: catElegida(), precio, unidad: u, codigo, foto, nivel, tallas: ts, colores: cs, umbral, preciosTalla: pts });
      if (c != null) anotarCosto(prod2.id, c, compra === 'paquete' ? 'Al crear, por paquete' : 'Al crear el producto', hoyISO(), compra === 'paquete' ? { pago: leerSoles($('#f-paq-pago').value), cuantas: $('#f-paq-cuantas').value.trim() } : null);
      if (regla('stock')) {
        if (prod2.variantes.length) prod2.variantes.forEach(v => { const q = cuantasDe(v); if (q != null) S.movimientos.push({ id: nuevoId(), producto: prod2.id, variante: v.id, tipo: 'conteo', cantidad: q, motivo: 'Al crear el producto', fecha: hoyISO(), por: R.quien }); });
        else if (tiene) S.movimientos.push({ id: nuevoId(), producto: prod2.id, variante: null, tipo: 'conteo', cantidad: leerCantidad(tiene, u), motivo: 'Al crear el producto', fecha: hoyISO(), por: R.quien });
      }
      aviso(`Creó ${nombre}. Ya lo puede vender.`);
    } else {
      prod2 = p;
      if (precio !== p.precio) cambiarPrecio(p, precio, 'Editó el producto');
      const cat = catElegida();
      Object.assign(p, { nombre, categoria: cat === p.categoria ? cat : asegurar('categoria', cat), unidad: p.variantes.length ? 'unidad' : u, codigo, foto });
      if (umbral != null) p.umbral = umbral;
      if (c != null && c !== costoVigente(p)) { const mal = esError('f'); anotarCosto(p.id, c, mal ? 'Corrigió un costo mal anotado' : compra === 'paquete' ? 'Costo nuevo, por paquete' : 'Costo nuevo'); if (mal) p.vendio30Costo = c; }
      // Las combinaciones que ya existen se quedan con su historia; las nuevas nacen. Nunca hay dos iguales.
      if ($('#f-tallas')) {
        const antes = p.variantes;
        ts.filter(t => !antes.some(a => a.talla === t)).forEach(t => asegurar('talla', t)); cs.filter(c => !antes.some(a => a.color === c)).forEach(c => asegurar('color', c));
        // Una combinación que ya tenía guarda su precio, salvo que hoy haya cambiado el de su talla. Una que no tenía
        // nace solo si su talla o su color es nuevo, o si le puso una cantidad
        const cambioTalla = t => String((conPropio ? preciosTalla[t] : '') ?? '').trim() !== String(preciosAlAbrir[t] ?? '').trim();
        const nuevoEje = v => !antes.length || (v.talla && !antes.some(a => a.talla === v.talla)) || (v.color && !antes.some(a => a.color === v.color));
        p.variantes = armarVariantes(nivel, ts, cs, pts).map(v => { const x = antes.find(a => a.talla === v.talla && a.color === v.color); return x ? Object.assign(x, v.talla && cambioTalla(v.talla) ? { precio: v.precio } : {}) : nuevoEje(v) || cuantasDe(v) != null ? v : null; }).filter(Boolean);
        p.nivel = nivel;
        if (regla('stock')) p.variantes.filter(v => !antes.includes(v)).forEach(v => { const q = cuantasDe(v); if (q != null) S.movimientos.push({ id: nuevoId(), producto: p.id, variante: v.id, tipo: 'conteo', cantidad: q, motivo: 'Talla o color nuevo', fecha: hoyISO(), por: R.quien }); });
      }
      aviso('Guardó los cambios.');
    }
    borrador = null; guardar(); ir('#productos/' + prod2.id);
  });
  if (!p) {
    // Lo escrito se conserva si sale sin querer; «Cancelar» y «Empezar de nuevo» lo borran
    const anotarBorrador = () => {
      const x = { largo: true, nombre: $('#f-nombre').value, precio: $('#f-precio').value, costo: $('#f-costo')?.value || '', categoria: catElegida(), unidad: unidadSel(), codigo: $('#f-codigo').value, foto, tallas: [...elegidasT], colores: [...elegidosC], cantidades, preciosTalla, tiene: $('#f-tiene')?.value || '' };
      borrador = x.nombre.trim() || x.precio.trim() || x.costo.trim() || x.codigo.trim() || foto || x.tallas.length || x.colores.length ? x : null;
    };
    f.addEventListener('input', anotarBorrador); f.addEventListener('click', anotarBorrador);
    $$('#f-cancelar,#f-denuevo').forEach(x => x.addEventListener('click', e => { e.stopPropagation(); borrador = null; if (x.id === 'f-denuevo') render(); }));
  }
  setTimeout(() => $('#f-nombre')?.focus(), 30);
}
function achicarFoto(file) {
  // La foto se achica a 480 px en el teléfono antes de guardarla: gasta pocos datos y poco lugar
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const lado = 480, k = Math.min(1, lado / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      res(cv.toDataURL('image/jpeg', 0.75));
    };
    img.src = URL.createObjectURL(file);
  });
}

/* ================================================================
   Pantalla 3. Un producto: sus cifras, su consejo y su historia
   ================================================================ */
// Primero lo que pide una decisión; si está sano, su cuenta en palabras y lo que le haría una rebaja
function consejosDelProducto(p) {
  if (p.estado === 'inactivo') return [];
  // Con varios precios manda el más bajo: ahí es donde puede perder
  const [precio, masCaro] = preciosDe(p), baratas = masCaro ? enLista(p.variantes.filter(v => (v.precio || p.precio) === precio).map(nombreVariante)) : '', suPrecio = p.variantes.some(v => (v.precio || p.precio) === precio && v.precio);
  const c = costoVigente(p), g = leDeja(precio, c), pc = porcentaje(precio, c), st = stock(p), d = diasQueAlcanza(p), por = D.unidades[p.unidad].por, conCosto = regla('costo'), out = [];
  // Quitar uno de estos vale solo para este producto: en otro puede ser una pérdida que no vio
  const suyo = (id, x) => out.push({ id: id + ':' + p.id, urgente: true, ...x }), sube = c == null ? 0 : precioParaGanar(c, D.consejos.dejaBien), conEso = c == null ? '' : `A ${soles(sube)} le dejaría ${soles(leDeja(sube, c))}, el ${porcentaje(sube, c)} % de lo que vende.`, subir = suPrecio ? { b: 'Cambiar sus precios', hacer: () => ir(`#productos/${p.id}/editar`) } : { b: `Venderlo a ${soles(sube)}`, hacer: () => abrirPrecio(p, sube) };
  if (conCosto && c == null) suyo('costo', { t: 'Sin el costo no sabemos cuánto le deja.', s: `Lo vende a ${precioTxt(p)}. Anote una vez cuánto le cuesta, y desde ahí cada venta le dice cuánto le dejó.`, b: 'Anotar el costo', hacer: () => abrirCosto(p) });
  else if (conCosto && g < 0) suyo('pierde', { t: `Pierde ${soles(-g)} ${por}${baratas ? ` en ${baratas}` : ''}.`, s: `Le cuesta ${costoEnSoles(c)} y lo vende a ${soles(precio)}. ${conEso}`, ...subir });
  else if (conCosto && pc < D.consejos.dejaPoco) suyo('poco', { t: `Le deja poco: ${soles(g)} ${por}${baratas ? ` en ${baratas}` : ''}.`, s: conEso, ...subir });
  if (seAcaba(p)) suyo('se-acaba', { t: p.variantes.length ? 'Se están acabando algunas tallas o colores.' : st <= 0 ? 'Se acabó.' : `Le ${st === 1000 ? 'queda' : 'quedan'} ${cant(st, p.unidad)}.`, s: !p.variantes.length && st <= 0 ? (p.vendio30 ? `Vende más o menos ${porSemana(p)} por semana.` : 'Si ya llegó más, anótelo aquí.') : d != null && !p.variantes.length ? `Vende más o menos ${porSemana(p)} por semana: le ${d < 1 ? 'alcanza solo para hoy' : `alcanza para ${plural(d, 'día', 'días')}`}.` : 'Mire la tabla de abajo.', b: 'Anotar lo que llegó', hacer: () => abrirMovimiento(p, 'entra') });
  if (sinVender(p)) suyo('sin-vender', { urgente: false, t: 'No se vende hace 30 días.', s: conCosto && st && c ? `Tiene ${soles(Math.ceil(st * c / 100000))} parados en él. Póngalo a la vista antes de comprar más.` : 'Póngalo a la vista antes de comprar más.' });
  if (conCosto && g != null && g >= 0) out.push({ id: 'cuenta', t: `Lo vende ${masCaro ? 'desde' : 'a'} ${soles(precio)}, le cuesta ${costoEnSoles(c)} y le deja ${masCaro ? 'desde ' : ''}${soles(g)}.`, s: 'Todavía falta restar el alquiler y sus otros gastos.', b: 'Cambiar el precio', hacer: () => abrirPrecio(p) });
  if (conCosto && fraseDeRebaja(p)) out.push({ id: 'rebaja', t: 'Una rebaja cuesta más de lo que parece.', s: fraseDeRebaja(p) });
  return out;
}
function pantallaDetalle(p) {
  if (!p) return `<div class="pagina"><a class="volver" href="#productos">${ic('volver')}Productos</a><div class="tarjeta"><div class="vacio"><h2>Ese producto no existe</h2></div></div></div>`;
  const c = costoVigente(p), g = leDeja(p.precio, c), pc = porcentaje(p.precio, c), st = stock(p), d = diasQueAlcanza(p);
  const k = ponerConsejero('ficha:' + p.id, consejosDelProducto(p));
  const conStock = regla('stock'), conCosto = regla('costo');
  const leDejoMes = conCosto ? leDejo30(p) : null;
  const subt = [p.categoria, p.unidad !== 'unidad' && D.unidades[p.unidad].nombre, p.variantes.length && resumenVariantes(p), p.codigo && 'Código ' + p.codigo].filter(Boolean);
  const historia = [...S.precios.filter(x => x.producto === p.id).map(x => ({ ...x, que: 'Precio', valor: soles(x.precio) })), ...(conCosto ? S.costos.filter(x => x.producto === p.id).map(x => ({ ...x, que: 'Costo', valor: costoEnSoles(x.costo) + (x.compra ? ` (${soles(x.compra.pago)} por ${x.compra.cuantas})` : '') })) : [])].sort((a, b) => b.fecha.localeCompare(a.fecha));
  despues.push(() => enganchaDetalle(p));
  return `
  <div class="pagina">
    <a class="volver" href="#productos">${ic('volver')}Productos</a>
    <div class="cabeza">
      <div class="fila-flex" style="flex-wrap:nowrap;min-width:0">${cuadro(p, true)}<div class="cabeza__titulo"><h1>${esc(p.nombre)}</h1><p class="cabeza__sub">${subt.map(esc).join('. ') || 'Sin categoría'}</p>${p.estado === 'inactivo' ? `<span class="insignia">${ic('apagar')}Ya no se vende</span>` : ''}</div></div>
      <div class="cabeza__acciones"><a class="btn btn-2" href="#productos/${p.id}/editar">${ic('lapiz')}Editar</a><button class="btn btn-1" type="button" id="d-precio">Cambiar precio</button></div>
    </div>
    ${k}
    <div class="rejilla rejilla--tres">
      <div class="tarjeta cifra"><span class="cifra__etiqueta">Precio</span><span class="cifra__valor">${precioTxt(p)}</span>${p.variantes.some(v => v.precio) ? `<span class="cifra__nota">Algunas tienen otro precio</span>` : ''}</div>
      ${conCosto ? `<div class="tarjeta cifra"><span class="cifra__etiqueta">${g < 0 && g != null ? 'Pierde' : 'Le deja'} ${D.unidades[p.unidad].por}</span><span class="cifra__valor">${g == null ? '<span class="nada">—</span>' : soles(Math.abs(g))}</span><span class="cifra__nota">${g == null ? 'Falta el costo' : g < 0 ? 'Cuesta más de lo que cobra' : `Es el ${pc} % del precio`}</span></div>
      <div class="tarjeta cifra"><span class="cifra__etiqueta">Le cuesta</span><span class="cifra__valor">${c == null ? '<span class="nada">—</span>' : costoEnSoles(c)}</span><span class="cifra__nota">${c == null ? 'Sin anotar' : 'Su costo de hoy'}</span></div>` : ''}
      ${conStock ? `<div class="tarjeta cifra"><span class="cifra__etiqueta">Le quedan</span><span class="cifra__valor">${cant(st, p.unidad)}</span><span class="cifra__nota">${st == null ? 'Sin contar todavía' : seAcaba(p) ? (p.variantes.length ? 'Algo se está acabando' : 'Se está acabando') : `Le avisamos ${cuandoQuede(umbralDe(p), p.unidad)}`}</span></div>` : ''}
      <div class="tarjeta cifra"><span class="cifra__etiqueta">Vendió en 30 días</span><span class="cifra__valor">${p.vendio30 ? cant(p.vendio30, p.unidad) : '<span class="nada">—</span>'}</span>${p.vendio30 ? '' : '<span class="cifra__nota">Ninguna venta</span>'}</div>
      ${conCosto ? `<div class="tarjeta cifra"><span class="cifra__etiqueta">${leDejoMes < 0 ? 'Perdió' : 'Le dejó'} en 30 días</span><span class="cifra__valor">${leDejoMes == null ? '<span class="nada">—</span>' : soles(Math.abs(leDejoMes))}</span><span class="cifra__nota">${leDejoMes == null ? (p.vendio30 ? 'Falta el costo' : 'Ninguna venta') : 'Sin restar alquiler ni otros gastos'}</span></div>` : ''}
    </div>
    ${p.unidad !== 'unidad' ? `
    <section class="tarjeta seccion" aria-labelledby="d-monto-t">
      <div class="seccion__cabeza"><span class="icono-mosaico">${ic('balanza')}</span><div><h2 id="d-monto-t">Cuando le piden en soles</h2><small>«Deme S/ 2 de ${esc(p.nombre.toLowerCase())}»: así lo calcula al vender.</small></div></div>
      <div class="formulario"><div class="campo"><label for="d-monto">Le piden</label><div class="con-prefijo"><span>S/</span><input id="d-monto" inputmode="decimal" value="2.00"></div></div><div class="cifra"><span class="cifra__etiqueta">${D.unidades[p.unidad].medir}</span><span class="cifra__valor" id="d-peso"></span></div></div>
    </section>` : ''}
    ${p.variantes.length ? tablaVariantes(p) : ''}
    ${conStock && !p.variantes.length ? `
    <section class="tarjeta seccion" aria-labelledby="d-mov-t">
      <div class="tarjeta__cabeza"><div><h2 id="d-mov-t">Lo que tiene</h2><span class="texto-suave">El número sale solo de lo que llega, se vende y se cuenta.${d != null && d >= 1 ? ` Le alcanza para ${plural(d, 'día', 'días')}.` : ''}</span></div></div>
      ${botonesStock()}
      ${umbralSugerido(p) && umbralSugerido(p) !== umbralDe(p) ? `<p class="aviso">${ic('info')}<span>Le avisamos ${cuandoQuede(umbralDe(p), p.unidad)}. ${fraseUmbral(p)}</span><button class="btn btn-2 btn-chico" type="button" id="d-umbral">Usar ${cant(umbralSugerido(p), p.unidad)}</button></p>` : ''}
      ${tablaMovimientos(p)}
    </section>` : ''}
    <section class="tarjeta seccion" aria-labelledby="d-his-t">
      <div class="tarjeta__cabeza"><div><h2 id="d-his-t">Su historia de ${conCosto ? 'precio y costo' : 'precio'}</h2><span class="texto-suave">Cada cambio queda. Lo que ya vendió guarda el precio${conCosto ? ' y el costo' : ''} de ese día.</span></div>${conCosto ? `<button class="btn btn-2 btn-chico" type="button" id="d-costo">${ic('mas')}Costo nuevo</button>` : ''}</div>
      <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Qué cambió</th><th>Fecha</th><th class="der">Quedó en</th></tr></thead><tbody>${historia.map(h => `<tr><td><span class="doble"><strong>${h.que}</strong><span>${esc(h.motivo)}</span></span></td><td>${fecha(h.fecha)}</td><td class="der">${h.valor}</td></tr>`).join('')}</tbody></table></div></div>
    </section>
    <div>${p.estado === 'activo' ? `<button class="enlace" type="button" id="d-apagar">${ic('apagar')}Dejar de vender este producto</button>` : `<button class="btn btn-2" type="button" id="d-prender">Volver a venderlo</button>`}</div>
  </div>`;
}
const botonesStock = () => `<div class="fila-flex"><button class="btn btn-2 btn-chico" type="button" data-mov="entra">${ic('mas')}Llegó mercadería</button><button class="btn btn-2 btn-chico" type="button" data-mov="conteo">${ic('lista')}Contar</button><button class="btn btn-2 btn-chico" type="button" data-mov="sale">${ic('menos')}Sacar</button></div>`;
function tablaMovimientos(p) {
  const movs = S.movimientos.filter(m => m.producto === p.id).slice().reverse();
  if (!movs.length) return '<p class="texto-suave">Todavía no lo contó. Cuente lo que tiene para que le avisemos cuando se acabe.</p>';
  const ver = movs.slice(0, 8);
  return `<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Qué pasó</th><th>Fecha</th><th class="der">Cantidad</th></tr></thead><tbody>${ver.map(m => { const v = p.variantes.find(x => x.id === m.variante); return `<tr><td><span class="doble"><strong>${m.tipo === 'conteo' ? 'Contó' : m.tipo === 'entra' ? 'Llegó' : 'Sacó'}${v ? ' ' + esc(nombreVariante(v)) : ''}</strong><span>${esc(m.motivo)}. ${esc(m.por)}</span></span></td><td>${fecha(m.fecha)}</td><td class="der">${m.tipo === 'conteo' ? '' : m.tipo === 'entra' ? '+' : '−'}${cant(m.cantidad, p.unidad)}</td></tr>`; }).join('')}</tbody></table></div></div>${movs.length > ver.length ? `<p class="texto-suave">Se ven los últimos ${ver.length} de ${movs.length}.</p>` : ''}`;
}
function tablaVariantes(p) {
  const ts = ordenarTallas(new Set(p.variantes.map(v => v.talla))), cs = [...new Set(p.variantes.map(v => v.color))];
  const conStock = regla('stock');
  return `<section class="tarjeta seccion" aria-labelledby="d-var-t">
    <div class="tarjeta__cabeza"><div><h2 id="d-var-t">${conStock ? 'Lo que le queda, por talla y color' : 'Tallas y colores'}</h2>${conStock ? `<span class="texto-suave">Le avisamos ${cuandoQuede(umbralDe(p), 'unidad')}${umbralDe(p) ? ' o menos' : ''} de una talla o color.</span>` : ''}</div></div>
    ${conStock ? botonesStock() : ''}
    <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>${cs[0] ? 'Color' : ''}</th>${ts.map(t => `<th class="der">${t ? esc(t) : conStock ? 'Cantidad' : 'Precio'}</th>`).join('')}</tr></thead>
    <tbody>${cs.map(c => `<tr><td>${c ? `<span class="fila-flex">${muestra(c)}${esc(c)}</span>` : 'Todas'}</td>${ts.map(t => {
      const v = p.variantes.find(x => x.talla === t && x.color === c);
      if (!v) return '<td class="der"><span class="nada">—</span></td>';
      const s = stock(p, v.id), poco = conStock && s != null && s <= umbralDe(p);
      return `<td class="der ${poco ? 'revisar' : ''}">${conStock ? (s == null ? '<span class="nada">—</span>' : cant(s)) : t ? ic('visto') : soles(v.precio || p.precio)}${poco ? `<br><span class="insignia insignia--ojo">${ic('alerta')}${s <= 0 ? 'No queda' : 'Se acaba'}</span>` : ''}${v.precio && (conStock || t) ? `<br><span class="texto-suave">${soles(v.precio)}</span>` : ''}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div></div>
    <details class="mas" id="d-codigos"><summary>${ic('escanear')}<span>Código de barras de cada una <small>(opcional)</small></span>${ic('abajo', 'flecha')}</summary><div class="seccion">${p.variantes.map(v => `<div class="campo"><label for="cb-${v.id}">${esc(nombreVariante(v))}</label><input id="cb-${v.id}" data-codigo="${v.id}" inputmode="numeric" autocomplete="off" value="${esc(v.codigo || '')}" placeholder="Los números debajo de las rayitas"><span class="campo__error" id="cb-${v.id}-e" hidden></span></div>`).join('')}</div></details>
    ${conStock ? `<details class="mas"><summary>${ic('lista')}<span>Lo que llegó, contó y sacó</span>${ic('abajo', 'flecha')}</summary><div class="seccion">${tablaMovimientos(p)}</div></details>` : ''}
  </section>`;
}
function enganchaDetalle(p) {
  $('#d-precio')?.addEventListener('click', () => abrirPrecio(p));
  $('#d-costo')?.addEventListener('click', () => abrirCosto(p));
  $$('[data-codigo]').forEach(i => i.addEventListener('change', () => {
    const v = p.variantes.find(x => x.id === i.dataset.codigo), c = i.value.trim(), d = duenoDeCodigo(c), otro = d && d.v !== v;
    mostrarError(i.id, otro ? `Ese código ya es de ${d.p.nombre}${d.v ? ' ' + nombreVariante(d.v) : ''}.` : '');
    if (!otro) { v.codigo = c || null; guardar(); aviso('Guardó el código.'); }
  }));
  $$('[data-mov]').forEach(b => b.addEventListener('click', () => abrirMovimiento(p, b.dataset.mov)));
  $('#d-umbral')?.addEventListener('click', () => { p.umbral = umbralSugerido(p); guardar(); render(); aviso('Listo: le avisamos con ' + cant(p.umbral, p.unidad) + '.'); });
  $('#d-apagar')?.addEventListener('click', () => { p.estado = 'inactivo'; guardar(); render(); aviso(`Ya no vende ${p.nombre}. Su historia se queda.`, 'Deshacer', () => { p.estado = 'activo'; guardar(); render(); }); });
  $('#d-prender')?.addEventListener('click', () => { p.estado = 'activo'; guardar(); render(); aviso('Ya lo puede vender otra vez.'); });
  const m = $('#d-monto');
  if (m) {
    const calc = () => { const s = leerSoles(m.value); const u = D.unidades[p.unidad]; $('#d-peso').textContent = s ? Math.floor(s * u.factor / p.precio) + ' ' + u.chico : '—'; };
    m.addEventListener('input', calc); calc();
  }
}
function abrirPrecio(p, sugerido) {
  const c = costoVigente(p);
  abrirCapa(`
    <div class="modal-fondo"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="p-t" novalidate>
      <div class="modal__cabeza"><h2 id="p-t">Cambiar el precio</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${ic('cerrar')}</button></div>
      <div class="modal__cuerpo">
        <p>Ahora: <strong>${precioTxt(p)}</strong>.</p>
        <div class="campo campo--monto"><label for="p-nuevo">Precio nuevo</label><div class="con-prefijo"><span>S/</span><input id="p-nuevo" inputmode="decimal" value="${sugerido ? (sugerido / 100).toFixed(2) : ''}"></div><span class="campo__error" id="p-nuevo-e" hidden></span></div>
        <div id="p-lectura"></div>
        <p class="campo__ayuda">Rige desde ahora. Lo que ya vendió se queda con su precio.${p.variantes.some(v => v.precio) ? ' Las tallas con su propio precio no cambian: edítelas en el producto.' : ''}</p>
      </div>
      <div class="modal__pie"><button type="button" class="btn btn-2" data-cerrar>Cancelar</button><button class="btn btn-1" type="submit">Cambiar precio</button></div>
    </form></div>`);
  const lect = () => { const n = leerSoles($('#p-nuevo').value); $('#p-lectura').innerHTML = n && c != null ? `<div class="lectura ${leDeja(n, c) < 0 ? 'lectura--ojo' : 'lectura--bien'}"><div class="cifra"><span class="cifra__etiqueta">${leDeja(n, c) < 0 ? 'Perdería' : 'Le dejaría'} ${D.unidades[p.unidad].por}</span><span class="cifra__valor">${soles(Math.abs(leDeja(n, c)))}</span><span class="cifra__nota">Antes: ${soles(leDeja(p.precio, c))}.</span></div></div>` : ''; };
  $('#p-nuevo').addEventListener('input', lect); lect();
  $('#capas form').addEventListener('submit', e => {
    e.preventDefault();
    const n = leerSoles($('#p-nuevo').value);
    mostrarError('p-nuevo', errorDePrecio($('#p-nuevo').value));
    if (!n) { $('#p-nuevo').focus(); return; }
    const antes = p.precio;
    cambiarPrecio(p, n, 'Cambió el precio'); guardar(); cerrarCapa(); render();
    aviso(`Ahora lo vende a ${soles(n)}.`, 'Deshacer', () => { cambiarPrecio(p, antes, 'Deshizo el cambio'); guardar(); render(); });
  });
  setTimeout(() => $('#p-nuevo').focus(), 30);
}
function abrirCosto(p) {
  abrirCapa(`
    <div class="modal-fondo"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="c-t" novalidate>
      <div class="modal__cabeza"><h2 id="c-t">¿Cuánto le cuesta ahora?</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${ic('cerrar')}</button></div>
      <div class="modal__cuerpo">
        <div class="segmento" role="group" aria-label="Cómo lo compra"><button type="button" data-c="unidad" aria-pressed="true">Por unidad</button><button type="button" data-c="paquete" aria-pressed="false">Por paquete o caja</button></div>
        <div class="campo" data-cs="unidad"><label for="c-costo">${D.unidades[p.unidad].costo}</label><div class="con-prefijo"><span>S/</span><input id="c-costo" inputmode="decimal" placeholder="0.00"></div><span class="campo__error" id="c-costo-e" hidden></span></div>
        <div class="formulario" data-cs="paquete" hidden><div class="campo"><label for="c-pago">Pagó por el paquete</label><div class="con-prefijo"><span>S/</span><input id="c-pago" inputmode="decimal" placeholder="0.00"></div><span class="campo__error" id="c-pago-e" hidden></span></div><div class="campo"><label for="c-n">¿Cuántos trae?</label><input id="c-n" inputmode="decimal" placeholder="12"><span class="campo__error" id="c-n-e" hidden></span></div></div>
        ${costoVigente(p) != null ? porQueCambio('c') : ''}
        <div id="c-lectura"></div>
        <p class="campo__ayuda" id="c-ayuda"></p>
      </div>
      <div class="modal__pie"><button type="button" class="btn btn-2" data-cerrar>Cancelar</button><button class="btn btn-1" type="submit">Anotar costo</button></div>
    </form></div>`);
  let modo = 'unidad';
  const val = () => { if (modo === 'unidad') { const c = leerSoles($('#c-costo').value); return c ? c * 100 : null; } const pg = leerSoles($('#c-pago').value), n = leerCantidad($('#c-n').value, p.unidad); return pg && n ? costoDePaquete(pg, n) : null; };
  const ayuda = () => { $('#c-ayuda').textContent = costoVigente(p) == null ? (p.vendio30 ? 'Completa las ventas que quedaron con el costo por completar.' : 'Desde ahora le decimos cuánto le deja.') : esError('c') ? 'Corrige también la ganancia de lo que ya vendió. El de antes queda en la historia.' : 'Rige desde hoy. Lo que ya vendió guarda su costo.'; };
  $$('input[name=c-porque]').forEach(i => i.addEventListener('change', ayuda)); ayuda();
  const lect = () => { const c = val(); $('#c-lectura').innerHTML = c ? `<div class="lectura"><div class="cifra"><span class="cifra__etiqueta">${leDeja(p.precio, c) < 0 ? 'Pierde' : 'Le deja'} ${D.unidades[p.unidad].por}</span><span class="cifra__valor">${soles(Math.abs(leDeja(p.precio, c)))}</span>${modo === 'paquete' ? `<span class="cifra__nota">${D.unidades[p.unidad].costo}: ${costoEnSoles(c)}.</span>` : ''}</div></div>` : ''; };
  $$('[data-c]').forEach(b => b.addEventListener('click', () => { modo = b.dataset.c; $$('[data-c]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); $$('[data-cs]').forEach(x => { x.hidden = x.dataset.cs !== modo; }); lect(); }));
  $$('#c-costo,#c-pago,#c-n').forEach(i => i.addEventListener('input', lect));
  $('#capas form').addEventListener('submit', e => {
    e.preventDefault();
    if (!revisarCosto(['c-costo', 'c-pago', 'c-n'], modo === 'paquete', p.unidad, true)) return;
    const c = val(); if (!c) { mostrarError('c-costo', NO_COSTO); return; }
    const mal = esError('c'); if (mal) p.vendio30Costo = c;
    anotarCosto(p.id, c, mal ? 'Corrigió un costo mal anotado' : modo === 'paquete' ? 'Compra por paquete' : 'Costo nuevo', hoyISO(), modo === 'paquete' ? { pago: leerSoles($('#c-pago').value), cuantas: $('#c-n').value.trim() } : null);
    guardar(); cerrarCapa(); render(); aviso('Anotó el costo.');
  });
  setTimeout(() => $('#c-costo').focus(), 30);
}
function abrirMovimiento(p, tipo) {
  const R = rubro();
  const titulo = { entra: 'Llegó mercadería', conteo: 'Contar lo que tiene', sale: 'Sacar del stock' }[tipo];
  const variantes = p.variantes, columna = { entra: 'Llegaron', conteo: 'Cuenta', sale: 'Saca' }[tipo];
  abrirCapa(`
    <div class="modal-fondo"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="m-t" novalidate>
      <div class="modal__cabeza"><h2 id="m-t">${titulo}</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${ic('cerrar')}</button></div>
      <div class="modal__cuerpo">
        ${variantes.length ? `<p class="texto-suave">${{ entra: 'Escriba cuántas llegaron de cada una. Deje vacío lo que no llegó.', conteo: 'Escriba cuántas cuenta de cada una. Deje vacío lo que no contó.', sale: 'Escriba cuántas saca de cada una. Deje vacío lo demás.' }[tipo]}</p><span class="campo__error" id="m-var-e" role="alert" hidden></span>
          <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Talla y color</th><th class="der">Tiene</th><th class="der">${columna}</th></tr></thead><tbody>${variantes.map(v => `<tr><td>${esc([v.talla, v.color].filter(Boolean).join(' '))}</td><td class="der">${cant(stock(p, v.id))}</td><td class="der"><input inputmode="numeric" data-v="${v.id}" aria-label="${columna}: ${esc([v.talla, v.color].filter(Boolean).join(' '))}"></td></tr>`).join('')}</tbody></table></div></div>`
        : `<div class="campo"><label for="m-cant">${tipo === 'conteo' ? '¿Cuántos tiene ahora?' : tipo === 'entra' ? '¿Cuántos llegaron?' : '¿Cuántos saca?'}</label><div class="con-sufijo"><input id="m-cant" inputmode="decimal"><span>${D.unidades[p.unidad].corto}</span></div><span class="campo__error" id="m-cant-e" hidden></span>${tipo === 'conteo' && stock(p) != null ? `<span class="campo__ayuda">El sistema dice ${cant(stock(p), p.unidad)}. Si cuenta otra cosa, queda anotada la diferencia.</span>` : ''}</div>`}
        ${tipo === 'sale' ? `<div class="campo"><label for="m-motivo">¿Por qué?</label><select id="m-motivo">${D.motivosSale.map(m => `<option>${m}</option>`).join('')}</select></div>` : ''}
        ${tipo === 'entra' ? `<p class="campo__ayuda">Si la pagó, anótela en Gastos y compras: así suma lo que tiene${regla('costo') ? ', actualiza el costo' : ''} y sale de su caja, en un solo paso.</p>` : ''}
      </div>
      <div class="modal__pie"><button type="button" class="btn btn-2" data-cerrar>Cancelar</button><button class="btn btn-1" type="submit">Anotar</button></div>
    </form></div>`);
  $('#capas form').addEventListener('submit', e => {
    e.preventDefault();
    const motivo = tipo === 'sale' ? $('#m-motivo').value : tipo === 'entra' ? 'Llegó mercadería' : 'Conteo';
    if (variantes.length) {
      const llenas = $$('input[data-v]').filter(i => i.value.trim());
      const mala = llenas.find(i => leerCantidad(i.value, 'unidad') == null);
      const demas = tipo === 'sale' && llenas.find(i => leerCantidad(i.value, 'unidad') > (stock(p, i.dataset.v) ?? 0));
      const msg = !llenas.length ? 'Escriba al menos una cantidad.' : mala ? 'Escriba números enteros, como 3.' : demas ? `Solo tiene ${cant(stock(p, demas.dataset.v) ?? 0)} de esa. Si hay más, cuente primero.` : '';
      $$('input[data-v]').forEach(i => i.setAttribute('aria-invalid', String(i === mala || i === demas)));
      $('#m-var-e').hidden = !msg; $('#m-var-e').textContent = msg;
      if (msg) { (mala || demas || $('input[data-v]')).focus(); return; }
      llenas.forEach(i => S.movimientos.push({ id: nuevoId(), producto: p.id, variante: i.dataset.v, tipo, cantidad: leerCantidad(i.value, 'unidad'), motivo, fecha: hoyISO(), por: R.quien }));
    } else {
      const q = leerCantidad($('#m-cant').value, p.unidad);
      const falta = q == null ? errorDeCantidad(p.unidad) : tipo === 'sale' && stock(p) == null ? 'Todavía no lo contó. Cuente primero lo que tiene.' : tipo === 'sale' && q > stock(p) ? `Solo tiene ${cant(stock(p), p.unidad)}. Si hay más, cuente primero.` : '';
      mostrarError('m-cant', falta);
      if (falta) { $('#m-cant').focus(); return; }
      S.movimientos.push({ id: nuevoId(), producto: p.id, variante: null, tipo, cantidad: q, motivo, fecha: hoyISO(), por: R.quien });
    }
    guardar(); cerrarCapa(); render(); aviso('Quedó anotado.');
  });
  setTimeout(() => $('#capas input')?.focus(), 30);
}

/* ================================================================
   Pantalla 4. Cargar varios: tres caminos, y en todos se revisa antes de guardar
   ================================================================ */
function pantallaCargar() {
  const R = rubro();
  return `
  <div class="pagina">
    <a class="volver" href="#productos">${ic('volver')}Productos</a>
    <div class="cabeza__titulo"><h1>Cargue sus productos</h1><p class="cabeza__sub">Elija el camino más cómodo. Siempre revisa todo antes de guardar, y puede deshacerlo.</p></div>
    <div class="rejilla rejilla--caminos" style="grid-template-columns:repeat(auto-fit,minmax(15rem,1fr))">
      ${listaDelRubro().length ? `<a class="camino" href="#cargar/lista"><span class="icono-mosaico">${ic('lista')}</span><h2>De la lista de su rubro</h2><p>Lo que suele vender ${esc(R.frase)}. Marque lo suyo y ponga su precio.</p><div class="camino__pie"><span class="insignia insignia--bien">${ic('visto')}Sin escribir nombres</span>${ic('seguir')}</div></a>` : ''}
      <a class="camino" href="#cargar/excel"><span class="icono-mosaico">${ic('hoja')}</span><h2>Desde Excel</h2><p>Si ya tiene su lista en la computadora. Le damos la plantilla y le avisamos de cada error antes de guardar.</p><div class="camino__pie"><span class="insignia">${ic('hoja')}Para listas largas</span>${ic('seguir')}</div></a>
      <a class="camino" href="#cargar/foto"><span class="icono-mosaico">${ic('camara')}</span><h2>Con una foto</h2><p>De su cuaderno, su pizarra de precios o la boleta de su proveedor. La leemos y usted confirma.</p><div class="camino__pie"><span class="insignia">${ic('lista')}Llega más adelante</span>${ic('seguir')}</div></a>
    </div>
    <div class="aviso">${ic('info')}<span><strong>¿Son pocos?</strong> Créelos uno por uno: con el nombre y el precio ya los vende. También puede crearlos desde el Punto de venta, cuando busca algo que no está.</span><button class="btn btn-2 btn-chico" type="button" data-rapido>${ic('mas')}Uno por uno</button></div>
  </div>`;
}

/* ---------- Lo que comparten los caminos: reconocer lo que ya tiene y guardar ---------- */
const listaDelRubro = () => rubro().plantilla.map(f => ({ nombre: f[0], categoria: f[1], unidad: S.rubro === 'ropa' ? 'unidad' : f[4] })).filter(f => f.unidad === 'unidad' || regla('medida'));
const limpio = t => String(t ?? '').trim().replace(/\s+/g, ' ');
// Si hay uno que vende y otro que dejó de vender con el mismo nombre, manda el que vende
const existe = nombre => { const ps = S.productos.filter(p => sinTilde(limpio(p.nombre)) === sinTilde(limpio(nombre))); return ps.find(p => p.estado === 'activo') || ps[0]; };
// «Polos basico» se parece a «Polo básico»: sin tildes, sin plural y en cualquier orden
const raiz = t => sinTilde(limpio(t)).split(' ').map(w => w.replace(/(es|s)$/, '')).sort().join(' ');
const parecidoA = (nombre, p = null) => S.productos.find(x => x !== p && x.estado === 'activo' && raiz(x.nombre) === raiz(nombre) && sinTilde(limpio(x.nombre)) !== sinTilde(limpio(nombre)));
const puntito = tono => tono ? `<span class="muestra" style="background:${esc(tono)}"></span>` : '';
const muestra = c => puntito(valores('color').find(v => v.nombre === c)?.tono);
// De quién es un código: de un producto o de una de sus tallas y colores
function duenoDeCodigo(codigo) {
  if (!codigo) return null;
  for (const p of S.productos) { if (p.codigo === codigo) return { p, v: null }; const v = p.variantes.find(x => x.codigo === codigo); if (v) return { p, v }; }
  return null;
}
// Primero por su código; si no, por su nombre
const productoDe = f => duenoDeCodigo(f.codigo)?.p || existe(f.nombre);
// Una hoja puede decir «s» y «negro»: es la misma S Negro que ya tiene
const normalizarFila = f => Object.assign(f, { nombre: limpio(f.nombre), talla: nombreDe('talla', f.talla), color: nombreDe('color', f.color) });
// Dentro de la misma hoja, «Lila» y «lilas» también son un solo color, aunque todavía no esté en sus listas
function normalizarHoja(filas) {
  const primero = {};
  filas.map(normalizarFila).forEach(f => ['talla', 'color'].forEach(k => { if (f[k]) f[k] = primero[k + claveDe(k, f[k])] ||= f[k]; }));
  return filas;
}
const masRepetido = xs => { const n = {}; xs.forEach(x => { n[x] = (n[x] || 0) + 1; }); const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return k ? Number(k) : null; };
const mismaVariante = (v, f) => (v.talla || '') === (f.talla || '') && (v.color || '') === (f.color || '');
// Junta las filas de cada producto. Si la hoja trae solo algunas de sus tallas, el precio y el costo del producto no
// cambian: el precio distinto queda en esa talla. Así, sumar una XL más cara no sube las demás
function porProducto(filas) {
  const grupos = new Map(), de = new Map();
  filas.forEach(f => { const p = productoDe(f), k = p?.id || 'n:' + sinTilde(limpio(f.nombre)); if (!grupos.has(k)) grupos.set(k, { p, filas: [] }); grupos.get(k).filas.push(f); de.set(f, grupos.get(k)); });
  grupos.forEach(g => {
    const { p } = g;
    const cats = [...new Set(g.filas.map(f => f.categoria).filter(Boolean))]; g.categoria = cats[0] || null; g.otrasCategorias = cats.slice(1);
    g.completa = !p || !p.variantes.length || g.filas.some(f => nivelFila(f) === 'sin') || p.variantes.every(v => g.filas.some(f => mismaVariante(v, f)));
    g.precio = masRepetido(g.filas.map(f => f.precio).filter(Boolean)); g.costo = masRepetido(g.filas.map(f => f.costo).filter(Boolean));
    const hoy = p ? costoVigente(p) : null;
    g.otroCosto = !!g.costo && hoy != null && g.costo * 100 !== hoy;
  });
  return { grupos: [...grupos.values()], de };
}
const nivelFila = f => nivelDe(f.talla ? [f.talla] : [], f.color ? [f.color] : []);
const botonCarga = (nuevos, act) => [nuevos && 'Agregar ' + nuevos, act && (nuevos ? 'actualizar ' : 'Actualizar ') + act].filter(Boolean).join(' y ');
// Lo que ya no vende no vuelve solo: se pregunta
function preguntaInactivos(filas, e) {
  const ps = [...new Set(filas.map(productoDe).filter(p => p?.estado === 'inactivo'))];
  return ps.length ? `<div class="aviso">${ic('apagar')}<label class="casilla"><input type="checkbox" id="volver-a-vender" ${e.volver ? 'checked' : ''}><span><strong>${ps.length === 1 ? `${esc(ps[0].nombre)} ya no lo vende.` : `${ps.length} productos ya no los vende.`}</strong> Volver a ${ps.length === 1 ? 'venderlo' : 'venderlos'}</span></label></div>` : '';
}

/* ---------- Lo más simple: solo mis ventas y gastos, sin productos ---------- */
// Quien eligió lo simple y después suma productos empieza con nombre, precio y costo: lo demás lo enciende si quiere
const REGLAS_SIMPLE = { costo: true, stock: false, talla: false, medida: false };
function cargarCuaderno() {
  const vista = S?.vista || 'computadora', tema = S?.tema || 'claro';
  S = estadoVacio('ropa'); S.vista = vista; S.tema = tema; S.modo = 'cuaderno'; S.reglas = { ...REGLAS_SIMPLE };
  const pon = (dias, tipo, monto, nota) => S.diario.push({ id: nuevoId(), tipo, monto, nota, fecha: new Date(Date.now() - dias * 864e5).toISOString(), estado: 'activo' });
  [18000, 24500, 9000, 31000, 15500, 22000].forEach((m, i) => pon(6 - i, 'venta', m, 'Todo el día'));
  pon(5, 'gasto', 48000, 'Mercadería'); pon(3, 'gasto', 1200, 'Pasajes');
  pon(0, 'venta', 4500, ''); pon(0, 'venta', 7900, ''); pon(0, 'gasto', 800, 'Pasajes');
  guardar();
}
const delDia = (dia = fechaTxt(Date.now())) => S.diario.filter(m => m.estado === 'activo' && fechaTxt(m.fecha) === dia);
const sumar = (ms, tipo) => ms.filter(m => m.tipo === tipo).reduce((a, m) => a + m.monto, 0);
// El mes empieza el día 1, en la zona del local
const delMes = () => { const de = iso => fechaTxt(iso).slice(3), hoy = de(Date.now()); return S.diario.filter(m => m.estado === 'activo' && de(m.fecha) === hoy); };
function consejosDeHoy() {
  const mes = delMes(), v = sumar(mes, 'venta'), g = sumar(mes, 'gasto'), out = [];
  const porQue = {}; mes.filter(m => m.tipo === 'gasto' && m.nota).forEach(m => { porQue[m.nota] = (porQue[m.nota] || 0) + m.monto; });
  const compra = porQue[D.gastos[0]] || 0, mayor = Object.entries(porQue).filter(([k]) => k !== D.gastos.at(-1)).sort((a, b) => b[1] - a[1])[0], deMercaderia = mayor?.[0] === D.gastos[0];
  // Si lo que no dice en qué fue pesa más, no se puede saber en qué gasta más
  const sinDecir = g - Object.entries(porQue).reduce((a, [k, m]) => a + (k === D.gastos.at(-1) ? 0 : m), 0);
  if (v > g) out.push({ id: 'no-es-suyo', t: 'Lo que le quedó no es todo suyo.', s: `Este mes le quedaron ${soles(v - g)}. Antes de usarlos en su casa, separe lo de su próxima mercadería${compra ? `: este mes gastó ${soles(compra)} en ella` : ''}.` });
  if (mayor && mayor[1] > sinDecir) out.push({ id: 'mas-gasto', t: `En lo que más gasta: ${mayor[0]}.`, s: `Este mes van ${soles(mayor[1])} de los ${soles(g)} que gastó. ${deMercaderia ? 'Antes de volver a comprar, pregunte el precio en otro lado.' : 'Anótelo cada vez que lo paga, y verá si sube o baja.'}`, ...(deMercaderia ? {} : { b: 'Anotar gasto', hacer: () => anotarEnDiario('gasto') }) });
  // El mejor día, de los últimos 30: con pocos días anotados todavía no dice nada
  const dias = {}; S.diario.filter(m => m.estado === 'activo' && m.tipo === 'venta' && Date.now() - new Date(m.fecha) < 30 * 864e5).forEach(m => { const d = fechaTxt(m.fecha); (dias[d] ||= { d, f: m.fecha, t: 0 }).t += m.monto; });
  const ds = Object.values(dias), mejor = [...ds].sort((a, b) => b.t - a.t)[0];
  if (ds.length >= D.consejos.diasParaElMejor) out.push({ id: 'mejor-dia', t: `Su mejor día fue el ${new Date(mejor.f).toLocaleDateString('es-PE', { weekday: 'long', timeZone: D.zona })} ${mejor.d}.`, s: `Vendió ${soles(mejor.t)}. En sus ${ds.length} días anotados, vende más o menos ${soles(Math.round(ds.reduce((a, x) => a + x.t, 0) / ds.length))} por día. Recuerde qué hizo distinto ese día.` });
  if (!S.productos.length) out.push({ id: 'pasar-a-productos', t: '¿Quiere saber qué producto le deja más?', s: `${v ? `Este mes vendió ${soles(v)}, y todavía no sabe de qué productos salieron. ` : ''}Agregue los que más vende, aunque sean cinco. Lo que ya anotó se queda.`, b: 'Agregar productos', hacer: () => ir('#cargar') });
  return out;
}
function pantallaDia() {
  const hoy = delDia(), v = sumar(hoy, 'venta'), g = sumar(hoy, 'gasto');
  // Los últimos 7 días, con hoy: la suma de las filas es la de arriba
  const semana = [0, 1, 2, 3, 4, 5, 6].map(i => delDia(fechaTxt(Date.now() - i * 864e5))).filter(ms => ms.length), tv = sumar(semana.flat(), 'venta'), tg = sumar(semana.flat(), 'gasto');
  // Aquí no hay costo de lo vendido: se dice «le quedó», nunca ganancia
  const mes = delMes(), vm = sumar(mes, 'venta'), gm = sumar(mes, 'gasto'), consejo = ponerConsejero('hoy', consejosDeHoy());
  const cuenta = (a, b) => a < b ? `Gastó ${soles(b - a)} más de lo que vendió` : `Le quedó ${soles(a - b)}`;
  const filasDia = ms => `<div>${[...ms].reverse().map(m => `<div class="dia__fila"><span class="doble"><strong>${m.tipo === 'venta' ? 'Venta' : 'Gasto'}</strong>${m.nota ? `<span class="texto-suave">${esc(m.nota)}</span>` : ''}</span><span class="dia__monto">${m.tipo === 'venta' ? '+' : '−'} ${soles(m.monto)}</span><button class="btn-ico" type="button" data-quitar="${m.id}" aria-label="Quitar ${m.tipo} de ${soles(m.monto)}">${ic('cerrar')}</button></div>`).join('')}</div>`;
  despues.push(() => {
    $('#dia-venta').addEventListener('click', () => anotarEnDiario('venta'));
    $('#dia-gasto').addEventListener('click', () => anotarEnDiario('gasto'));
    $$('[data-dia]').forEach(d => d.addEventListener('toggle', () => { if (d.open) diasAbiertos.add(d.dataset.dia); else diasAbiertos.delete(d.dataset.dia); }));
    $$('[data-quitar]').forEach(b => b.addEventListener('click', () => {
      const m = S.diario.find(x => x.id === b.dataset.quitar), dia = fechaTxt(m.fecha); m.estado = 'eliminado'; guardar(); render();
      // Si ya había dicho el total de ese día, quitar una venta lo baja: se dice, no cambia callado
      const todo = m.tipo === 'venta' && !m.total && delDia(dia).filter(x => x.total).pop();
      aviso(`Quitó ${soles(m.monto)}.${todo ? ` Ese día queda en ${soles(sumar(delDia(dia), 'venta'))}. Si en todo el día vendió ${soles(todo.total)}, anótelo otra vez.` : ''}`, 'Deshacer', () => { m.estado = 'activo'; guardar(); render(); });
    }));
  });
  return `<div class="pagina pagina--angosta">
    <div class="cabeza__titulo"><h1>Hoy</h1><p class="cabeza__sub">Anote lo que entra y lo que sale. Nosotros hacemos la cuenta.</p></div>
    <div class="tarjeta seccion dia">
      <div class="cifra"><span class="cifra__etiqueta">${v < g ? 'Gastó más de lo que vendió, por' : 'Le quedó'}</span><span class="dia__cifra">${soles(Math.abs(v - g))}</span><span class="cifra__nota">Vendió ${soles(v)} y gastó ${soles(g)}</span></div>
      <div class="dia__botones"><button class="btn btn-1" type="button" id="dia-venta">${ic('mas')}Anotar venta</button><button class="btn btn-2" type="button" id="dia-gasto">${ic('menos')}Anotar gasto</button></div>
    </div>
    ${mes.length > hoy.length ? `<section class="tarjeta ganando" aria-labelledby="mes-t"><h2 id="mes-t">Este mes</h2><div class="cifra cifra--grande"><span class="cifra__etiqueta">${vm < gm ? 'Gastó más de lo que vendió, por' : 'Le quedó'}</span><span class="cifra__valor">${soles(Math.abs(vm - gm))}</span><span class="cifra__nota">Vendió ${soles(vm)} y gastó ${soles(gm)} desde el día 1.</span></div></section>` : ''}
    ${consejo}
    <section class="tarjeta seccion"><h2>Lo de hoy</h2>${hoy.length ? filasDia(hoy) : '<p class="texto-suave">Todavía no anotó nada hoy.</p>'}</section>
    ${semana.some(ms => fecha(ms[0].fecha) !== 'Hoy') ? `<section class="tarjeta seccion"><div class="cabeza__titulo"><h2>Sus últimos 7 días</h2><p class="texto-suave">${cuenta(tv, tg)}. Vendió ${soles(tv)} y gastó ${soles(tg)}, con lo de hoy.</p></div>
      ${semana.map(ms => { const d = fechaTxt(ms[0].fecha), n = fecha(ms[0].fecha); return n === 'Hoy' ? '' : `<details class="mas" data-dia="${d}" ${diasAbiertos.has(d) ? 'open' : ''}><summary><span class="doble"><strong>${n}</strong><small>Vendió ${soles(sumar(ms, 'venta'))}${sumar(ms, 'gasto') ? ` y gastó ${soles(sumar(ms, 'gasto'))}` : ''}</small></span>${ic('abajo', 'flecha')}</summary>${filasDia(ms)}</details>`; }).join('')}</section>` : ''}
  </div>`;
}
const diasAbiertos = new Set();
function anotarEnDiario(tipo) {
  const venta = tipo === 'venta', cuando = () => Date.now() - ($('input[name=dg-dia]:checked')?.value === 'ayer' ? 864e5 : 0), ya = () => sumar(delDia(fechaTxt(cuando())), 'venta');
  abrirCapa(`<div class="modal-fondo"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="dg-t" novalidate>
    <div class="modal__cabeza"><h2 id="dg-t">${venta ? 'Anotar venta' : 'Anotar gasto'}</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${ic('cerrar')}</button></div>
    <div class="modal__cuerpo">
      <div class="campo campo--monto"><label for="dg-monto">${venta ? '¿Cuánto vendió?' : '¿Cuánto gastó?'}</label><div class="con-prefijo"><span>S/</span><input id="dg-monto" inputmode="decimal" autocomplete="off" placeholder="0.00"></div><span class="campo__error" id="dg-monto-e" hidden></span></div>
      <div class="campo"><span class="campo__etiqueta">¿Qué día?</span><div class="pildoras" role="radiogroup" aria-label="Qué día"><label class="pildora"><input type="radio" name="dg-dia" value="hoy" checked><span>Hoy</span></label><label class="pildora"><input type="radio" name="dg-dia" value="ayer"><span>Ayer</span></label></div></div>
      ${venta ? `<div class="campo"><span class="campo__etiqueta">Esto es</span><div class="pildoras" role="radiogroup" aria-label="Qué está anotando"><label class="pildora"><input type="radio" name="dg-que" value="una" checked><span>Una venta</span></label><label class="pildora"><input type="radio" name="dg-que" value="dia"><span>Todo el día</span></label></div><span class="campo__ayuda" id="dg-ya"></span></div>`
      : `<div class="campo"><span class="campo__etiqueta">¿En qué? <small>(opcional)</small></span><div class="pildoras" role="radiogroup" aria-label="En qué gastó">${D.gastos.map(x => `<label class="pildora"><input type="radio" name="dg-que" value="${esc(x)}"><span>${esc(x)}</span></label>`).join('')}</div></div>`}
    </div>
    <div class="modal__pie"><button type="button" class="btn btn-2" data-cerrar>Cancelar</button><button type="submit" class="btn btn-1">Anotar</button></div>
  </form></div>`);
  const decirYa = () => { const el = $('#dg-ya'), x = ya(); if (el) el.textContent = x ? `Ese día ya anotó ${soles(x)}. Con «Todo el día» no se suma dos veces.` : ''; };
  $$('input[name=dg-dia]').forEach(i => i.addEventListener('change', decirYa)); decirYa();
  $('#capas form').addEventListener('submit', e => {
    e.preventDefault();
    const antes = ya(), n = leerSoles($('#dg-monto').value), que = $('input[name=dg-que]:checked')?.value || '', todo = venta && que === 'dia';
    const err = !n ? 'Escriba cuánto, por ejemplo 25.50.' : todo && n < antes ? `Ese día ya anotó ${soles(antes)}. El total del día no puede ser menos: quite lo que esté mal.` : '';
    mostrarError('dg-monto', err); if (err) { $('#dg-monto').focus(); return; }
    // «Todo el día» anota solo lo que falta para llegar al total: lo ya anotado no cuenta dos veces
    const monto = todo ? n - antes : n, dia = fechaTxt(cuando());
    if (monto) S.diario.push({ id: nuevoId(), tipo, monto, nota: venta ? (todo ? (antes ? 'Lo que faltaba del día' : 'Todo el día') : '') : que, total: todo ? n : null, fecha: new Date(cuando()).toISOString(), estado: 'activo' });
    const ayer = dia !== fechaTxt(Date.now());
    guardar(); cerrarCapa(); render(); aviso(venta ? `Anotado. ${ayer ? 'Ayer' : 'Hoy'} vendió ${soles(sumar(delDia(dia), 'venta'))}.` : `Gasto anotado${ayer ? ' en ayer' : ''}.`);
  });
  setTimeout(() => $('#dg-monto')?.focus(), 30);
}

/* ---------- Camino 1: con una foto ---------- */
let fotoEstado = { paso: 'elegir', tipo: 'lista', filas: [], imagen: null };
const lecturasUsadas = () => Number(sessionStorage.getItem('lecturas') || 1);
function filasDeEjemplo(tipo) {
  // Lo que «leyó» la foto de ejemplo: algunos ya existen, uno sin precio legible, uno nuevo de la lista del rubro
  const R = rubro();
  const base = R.plantilla.length ? R.plantilla : [['Producto uno', null, 500], ['Producto dos', null, 800]];
  const nuevos = [
    ...(S.rubro === 'bodega' ? [['Mantequilla 200 g', 'Lácteos', 850, 690], ['Sal de mesa 1 kg', 'Abarrotes', 150, 100], ['Chupetín', 'Golosinas', 50, 30], ['Cerveza 620 ml', 'Bebidas', 750, 600], ['Harina sin preparar 1 kg', 'Abarrotes', null, 380]] : []),
    ...(S.rubro === 'ropa' ? [['Short de jean', 'Pantalones', 4500, 2000], ['Polera con capucha', 'Casacas', 6900, 3300], ['Top deportivo', 'Blusas', null, 1500]] : []),
    ...(!['bodega', 'ropa'].includes(S.rubro) ? [['Producto nuevo A', null, 1200, 800], ['Producto nuevo B', null, null, 500]] : []),
  ];
  const existentes = base.slice(0, 3).map(f => [f[0], f[1], Math.round(f[2] * 1.05 / 10) * 10, f[3] ?? null]);
  return [...existentes, ...nuevos].map(([nombre, categoria, precio, costo], i) => ({
    i, nombre, categoria: categoria || adivinarCategoria(nombre), precio: precio == null ? '' : (precio / 100).toFixed(2),
    costo: tipo === 'boleta' && costo != null ? (costo / 100).toFixed(2) : '', cantidad: tipo === 'boleta' ? String(6 + (i % 4) * 6) : '',
    marcar: true, dudosa: precio == null,
  }));
}
function pantallaFoto() {
  const e = fotoEstado;
  despues.push(enganchaFoto);
  const quedan = Math.max(0, D.lecturasFotoBasico - lecturasUsadas());
  if (!regla('costo') && !regla('stock')) e.tipo = 'lista';
  const cab = `<a class="volver" href="#cargar">${ic('volver')}Cargar varios</a>
    <div class="cabeza__titulo"><h1>Cargar con una foto</h1><p class="cabeza__sub">${quedan ? `Este mes puede leer ${plural(quedan, 'foto', 'fotos')} más.` : 'Ya usó sus fotos de este mes.'}</p></div>
    <div class="aviso">${ic('info')}<span>En la maqueta, la lectura es de ejemplo. Este camino llega después de la primera versión.</span></div>`;
  if (e.paso === 'elegir' && !quedan) return `<div class="pagina pagina--angosta">${cab}<div class="tarjeta"><div class="vacio">${ic('camara')}<h2>Ya usó sus fotos de este mes</h2><p>Siga cargando con otro camino. El otro mes puede leer ${D.lecturasFotoBasico} fotos más.</p><div class="fila-flex"><a class="btn btn-1" href="#cargar/excel">Cargar desde Excel</a>${listaDelRubro().length ? '<a class="btn btn-2" href="#cargar/lista">Usar la lista de su rubro</a>' : ''}</div></div></div></div>`;
  if (e.paso === 'elegir') return `
  <div class="pagina pagina--angosta">${cab}
    <div class="tarjeta seccion">
      <div class="campo"><span class="campo__etiqueta">${regla('costo') || regla('stock') ? '¿Qué va a fotografiar?' : 'Su lista de precios'}</span>
        <div class="pildoras" ${regla('costo') || regla('stock') ? '' : 'hidden'} role="radiogroup" aria-label="Qué va a fotografiar"><label class="pildora"><input type="radio" name="ft" value="lista" ${e.tipo === 'lista' ? 'checked' : ''}><span>${ic('lapiz')}Mi lista de precios</span></label><label class="pildora"><input type="radio" name="ft" value="boleta" ${e.tipo === 'boleta' ? 'checked' : ''}><span>${ic('recibo')}La boleta del proveedor</span></label></div>
        <span class="campo__ayuda" id="ft-ayuda">${e.tipo === 'lista' ? 'Su cuaderno, una hoja o la pizarra: nombre y precio en cada renglón.' : `La boleta del mayorista: además del producto, trae ${[regla('costo') && 'lo que pagó', regla('stock') && 'cuántos llegaron'].filter(Boolean).join(' y ')}.`}</span></div>
      <ul class="texto-suave" style="margin:0;padding-left:var(--space-6)"><li>Con buena luz, de frente y sin sombra.</li><li>Una página por foto.</li><li>Nada se guarda hasta que usted lo confirme.</li></ul>
      <div class="fila-flex"><label class="btn btn-1">${ic('camara')}Tomar o elegir foto<input type="file" id="ft-archivo" accept="image/*" capture="environment" class="oculto"></label><button class="btn btn-2" type="button" id="ft-ejemplo">Probar con una foto de ejemplo</button></div>
    </div>
  </div>`;
  if (e.paso === 'leyendo') return `
  <div class="pagina pagina--angosta">${cab}
    <div class="tarjeta">${e.imagen ? `<div class="foto-lista"><img src="${e.imagen}" alt="La foto que eligió"></div>` : fotoDeEjemplo()}<div class="leyendo" role="status"><strong>Leyendo su ${e.tipo === 'lista' ? 'lista' : 'boleta'}…</strong><span class="texto-suave">Unos segundos.</span><div class="leyendo__barra"><i id="ft-barra"></i></div></div></div>
  </div>`;
  const conCosto = regla('costo') && e.tipo === 'boleta', conCant = regla('stock') && e.tipo === 'boleta';
  const nuevos = e.filas.filter(f => f.marcar && !existe(f.nombre)).length, act = e.filas.filter(f => f.marcar && existe(f.nombre)).length;
  const quePasa = f => {
    const ex = existe(f.nombre), n = leerSoles(f.precio);
    if (!f.marcar) return '<span class="insignia">No se agrega</span>';
    if (!ex) return `<span class="insignia">${ic('mas')}Nuevo</span>`;
    return `<span class="insignia insignia--bien">${ic('sube')}Ya lo tiene: ${n && n !== ex.precio ? `precio de ${soles(ex.precio)} a ${soles(n)}` : 'mismo precio'}</span>${conCant && ex.variantes.length ? '<br><small class="texto-suave">Tiene tallas o colores: anote lo que llegó en el producto.</small>' : ''}`;
  };
  return `
  <div class="pagina">${cab}
    <div class="aviso ${e.filas.some(f => f.dudosa && f.marcar) ? 'aviso--ojo' : ''}">${ic(e.filas.some(f => f.dudosa) ? 'alerta' : 'visto')}<span><strong>Encontramos ${plural(e.filas.length, 'producto', 'productos')}.</strong> ${e.filas.some(f => f.dudosa) ? 'Revise lo marcado en amarillo: no se leía bien.' : 'Revise que esté bien.'} Lo que ya tiene se actualiza, no se repite.</span></div>
    ${preguntaInactivos(e.filas.filter(f => f.marcar), e)}
    <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla">
      <thead><tr><th>Producto</th><th class="der">Precio</th>${conCosto ? '<th class="der">Pagó por cada uno</th>' : ''}${conCant ? '<th class="der">Llegaron</th>' : ''}<th>Qué pasará</th></tr></thead>
      <tbody>${e.filas.map(f => {
        return `<tr class="${f.marcar ? '' : 'apagada'}"><td><label class="casilla"><input type="checkbox" data-f="${f.i}" data-k="marcar" ${f.marcar ? 'checked' : ''}><input data-f="${f.i}" data-k="nombre" value="${esc(f.nombre)}" aria-label="Nombre"></label></td>
          <td class="der ${f.dudosa && !f.precio ? 'revisar' : ''}"><input data-f="${f.i}" data-k="precio" inputmode="decimal" value="${esc(f.precio)}" placeholder="${f.dudosa ? '¿?' : '0.00'}" aria-label="Precio" ${f.dudosa && !f.precio ? 'aria-invalid="true"' : ''}></td>
          ${conCosto ? `<td class="der"><input data-f="${f.i}" data-k="costo" inputmode="decimal" value="${esc(f.costo)}" aria-label="Pagó por cada uno de ${esc(f.nombre)}"></td>` : ''}
          ${conCant ? `<td class="der"><input data-f="${f.i}" data-k="cantidad" inputmode="decimal" value="${esc(f.cantidad)}" ${existe(f.nombre)?.variantes.length ? 'disabled' : ''} aria-label="Llegaron de ${esc(f.nombre)}"></td>` : ''}
          <td>${quePasa(f)}</td></tr>`;
      }).join('')}</tbody></table></div></div>
    <div class="barra-accion pie-fijo"><button class="btn btn-2" type="button" id="ft-otra">Otra foto</button><button class="btn btn-1" type="button" id="ft-ok" ${nuevos + act ? '' : 'disabled'}>${botonCarga(nuevos, act) || 'Marque al menos uno'}</button></div>
  </div>`;
}
function fotoDeEjemplo() {
  const filas = filasDeEjemplo(fotoEstado.tipo).slice(0, 7);
  // Una hoja de cuaderno dibujada: la «foto» de ejemplo. Su papel es siempre claro, como en la vida real.
  return `<div class="foto-lista"><svg viewBox="0 0 360 ${60 + filas.length * 34}" width="100%" role="img" aria-label="Foto de ejemplo de una lista escrita a mano" style="font-family:'Comic Sans MS','Segoe Print',cursive;max-width:26rem">
    <rect width="100%" height="100%" fill="#fffbef"/>${filas.map((_, i) => `<line x1="0" x2="360" y1="${52 + i * 34}" y2="${52 + i * 34}" stroke="#cfd8ea"/>`).join('')}<line x1="34" x2="34" y1="0" y2="100%" stroke="#e8a0a0"/>
    <text x="44" y="32" font-size="18" fill="#3a3226">${fotoEstado.tipo === 'lista' ? 'Precios' : 'Distribuidora, boleta 0012'}</text>
    ${filas.map((f, i) => `<text x="44" y="${76 + i * 34}" font-size="16" fill="#3a3226" transform="rotate(${(i % 3) - 1} 44 ${76 + i * 34})">${esc(f.nombre)}</text><text x="300" y="${76 + i * 34}" font-size="16" fill="#3a3226">${f.precio ? esc(f.precio) : '~?'}</text>`).join('')}
  </svg></div>`;
}
function enganchaFoto() {
  const e = fotoEstado;
  $$('input[name=ft]').forEach(r => r.addEventListener('change', () => { e.tipo = r.value; render(); }));
  const leer = imagen => {
    e.imagen = imagen; e.paso = 'leyendo'; render();
    requestAnimationFrame(() => { const b = $('#ft-barra'); if (b) b.style.width = '100%'; });
    setTimeout(() => { e.filas = filasDeEjemplo(e.tipo); e.paso = 'revisar'; sessionStorage.setItem('lecturas', String(lecturasUsadas() + 1)); render(); }, 1300);
  };
  $('#ft-ejemplo')?.addEventListener('click', () => leer(null));
  $('#ft-archivo')?.addEventListener('change', ev => { const f = ev.target.files[0]; if (f) achicarFoto(f).then(leer); });
  $$('[data-f]').forEach(i => i.addEventListener(i.type === 'checkbox' ? 'change' : 'input', () => {
    const f = e.filas[Number(i.dataset.f)];
    f[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value;
    if (i.dataset.k === 'precio' && leerSoles(i.value)) f.dudosa = false;
    if (i.value.trim()) i.removeAttribute('aria-invalid');
    if (i.type === 'checkbox' || i.dataset.k === 'precio') { const pos = i.selectionStart; const id = i.dataset.f + i.dataset.k; render(); const n = $(`[data-f="${id.slice(0, -i.dataset.k.length)}"][data-k="${i.dataset.k}"]`); if (n && i.type !== 'checkbox') { n.focus(); n.setSelectionRange?.(pos, pos); } }
  }));
  $$('[data-f][data-k=nombre]').forEach(i => i.addEventListener('change', render));
  $('#volver-a-vender')?.addEventListener('change', ev => { e.volver = ev.target.checked; });
  $('#ft-otra')?.addEventListener('click', () => { e.paso = 'elegir'; e.filas = []; render(); });
  $('#ft-ok')?.addEventListener('click', () => {
    const marc = e.filas.filter(f => f.marcar);
    const boleta = e.tipo === 'boleta', unidad = f => existe(f.nombre)?.unidad || 'unidad';
    const frenar = (f, k, texto) => { aviso(texto); const i = $(`[data-f="${f.i}"][data-k="${k}"]`); i?.setAttribute('aria-invalid', 'true'); i?.focus(); };
    const sinNombre = marc.find(f => !f.nombre.trim()); if (sinNombre) { frenar(sinNombre, 'nombre', 'Falta un nombre. Escríbalo o desmárquelo.'); return; }
    const sinPrecio = marc.filter(f => f.precio.trim() ? !leerSoles(f.precio) : !existe(f.nombre));
    if (sinPrecio.length) { frenar(sinPrecio[0], 'precio', `Falta el precio de ${plural(sinPrecio.length, 'producto', 'productos')}. Escríbalo o desmárquelo.`); return; }
    const malCosto = boleta && regla('costo') && marc.find(f => f.costo.trim() && leerSoles(f.costo) == null); if (malCosto) { frenar(malCosto, 'costo', NO_COSTO); return; }
    const malCant = boleta && regla('stock') && marc.find(f => f.cantidad.trim() && leerCantidad(f.cantidad, unidad(f)) == null); if (malCant) { frenar(malCant, 'cantidad', errorDeCantidad(unidad(malCant))); return; }
    const creados = guardarFilas(marc.map(f => ({ nombre: f.nombre, precio: leerSoles(f.precio), categoria: f.categoria, costo: leerSoles(f.costo), cantidad: leerCantidad(f.cantidad, unidad(f)) })), boleta ? 'Boleta del proveedor' : 'Foto de su lista', { boleta, volver: e.volver });
    fotoEstado = { paso: 'elegir', tipo: 'lista', filas: [], imagen: null };
    terminarCarga(creados);
  });
}
// Guarda lo que trae un camino, todo o nada. De la boleta, la cantidad es lo que llegó y se suma. De la hoja, es lo que
// tiene al empezar: si ya lo contó no cambia, y por eso subir la misma hoja dos veces deja todo igual.
function guardarFilas(filas, motivo, { boleta = false, volver = false, costoMal = false, saltadas = [] } = {}) {
  const R = rubro(), creados = [], cambiados = [];
  let conTallas = 0;
  const antes = JSON.stringify(S), { de } = porProducto(filas);
  filas.forEach(f => {
    const nivel = nivelFila(f), g = de.get(f);
    let p = g.p, v = null;
    if (!p) { p = g.p = crearProducto({ nombre: f.nombre, precio: g.precio, categoria: g.categoria || adivinarCategoria(f.nombre), unidad: f.unidad || 'unidad', codigo: nivel === 'sin' ? f.codigo : null }); p.nivel = nivel; creados.push(p.id); }
    else if (!creados.includes(p.id) && !cambiados.includes(p.id)) {
      cambiados.push(p.id);
      if (g.completa && g.precio && g.precio !== p.precio) cambiarPrecio(p, g.precio, motivo);
      if (volver) p.estado = 'activo';
      if (g.categoria) p.categoria = asegurar('categoria', g.categoria);
      if (!p.codigo && f.codigo && nivel === 'sin') p.codigo = f.codigo;
    }
    if (nivel !== 'sin') {
      if (!p.variantes.length) p.nivel = nivel;
      const yo = { talla: asegurar('talla', f.talla), color: asegurar('color', f.color) };
      v = p.variantes.find(x => mismaVariante(x, yo));
      if (!v) { v = { id: nuevoId(), ...yo, precio: null }; p.variantes.push(v); }
      if (f.codigo && !v.codigo) v.codigo = f.codigo;
      if (f.precio) v.precio = f.precio !== p.precio ? f.precio : null;
    }
    // Un costo por producto y una sola vez, aunque la hoja lo repita en cada talla
    if (regla('costo') && g.costo && !g.anotado && (costoVigente(p) == null || (g.completa && g.otroCosto))) {
      const corrige = costoMal && costoVigente(p) != null;
      anotarCosto(p.id, g.costo * 100, corrige ? 'Corrigió un costo mal anotado' : motivo); if (corrige) p.vendio30Costo = g.costo * 100;
    }
    g.anotado = true;
    if (!regla('stock') || f.cantidad == null) return;
    if (p.variantes.length && !v) { conTallas++; return; }
    if (!boleta && stock(p, v?.id) != null) return;
    S.movimientos.push({ id: nuevoId(), producto: p.id, variante: v?.id ?? null, tipo: boleta ? 'entra' : 'conteo', cantidad: f.cantidad, motivo, fecha: hoyISO(), por: R.quien });
  });
  guardar();
  return { creados, cambiados, antes, conTallas, saltadas };
}
function terminarCarga({ creados, cambiados, antes, conTallas, saltadas }) {
  filtro = { categoria: null, vista: null, q: '', orden: 'vendido' };
  ir('#productos');
  const c = creados.length, a = cambiados.length;
  aviso([c && `Agregó ${plural(c, 'producto', 'productos')}`, a && `${c ? 'actualizó' : 'Actualizó'} ${c ? a : plural(a, 'producto', 'productos')}`].filter(Boolean).join(' y ') + '.' + (conTallas ? ` Falta anotar lo que llegó en ${plural(conTallas, 'producto', 'productos')} con tallas.` : '') + (saltadas.length ? ` Saltó ${saltadas.length === 1 ? 'la fila' : 'las filas'} ${saltadas.join(', ')}.` : ''), 'Deshacer', () => { S = JSON.parse(antes); guardar(); render(); });
}

/* ---------- Camino 2: la lista de su rubro ---------- */
let listaEstado = null;
function pantallaLista() {
  const R = rubro();
  if (!listaEstado || listaEstado.rubro !== S.rubro || listaEstado.medida !== regla('medida')) listaEstado = { rubro: S.rubro, q: '', medida: regla('medida'), filas: listaDelRubro().map((f, i) => ({ i, ...f, marcar: false, precio: '' })) };
  const e = listaEstado;
  despues.push(enganchaListaRubro);
  const q = sinTilde(e.q);
  const grupos = valores('categoria').map(({ nombre: n, icono: i }) => [n, i, e.filas.filter(f => nombreDe('categoria', f.categoria) === n && (!q || sinTilde(f.nombre).includes(q)))])
    .concat([['Otros', 'etiqueta', e.filas.filter(f => !valorDe('categoria', f.categoria) && (!q || sinTilde(f.nombre).includes(q)))]]).filter(g => g[2].length);
  const n = e.filas.filter(f => f.marcar && !existe(f.nombre)).length;
  return `
  <div class="pagina pagina--angosta">
    <a class="volver" href="#cargar">${ic('volver')}Cargar varios</a>
    <div class="cabeza__titulo"><h1>Lo que suele vender ${esc(R.frase)}</h1><p class="cabeza__sub">Marque lo que vende y escriba su precio. Lo que no está, lo agrega al final.</p></div>
    <label class="buscador campo"><span class="oculto">Buscar en la lista</span>${ic('buscar')}<input id="lr-q" type="search" placeholder="Buscar en la lista" value="${esc(e.q)}"></label>
    ${grupos.map(([cat, icono, fs]) => `
      <section class="tarjeta" style="padding:0;gap:0" aria-label="${esc(cat)}">
        <div class="tarjeta__cabeza" style="padding:var(--space-3) var(--space-card);border-bottom:var(--line-width) solid var(--border)"><span class="fila-flex"><span class="cuadro ${tinte({ categoria: cat })}">${ic(icono)}</span><h2>${esc(cat)}</h2></span></div>
        ${fs.map(f => { const ex = existe(f.nombre); return `<div class="fila-flex" style="padding:var(--space-2) var(--space-card);border-bottom:var(--line-width) solid var(--border);flex-wrap:nowrap">
          <label class="casilla" style="flex:1;min-width:0"><input type="checkbox" data-lr="${f.i}" ${f.marcar || ex ? 'checked' : ''} ${ex ? 'disabled' : ''}><span>${esc(f.nombre)}${f.unidad !== 'unidad' ? ` <span class="texto-suave">(${D.unidades[f.unidad].nombre.toLowerCase()})</span>` : ''}${ex ? ' <span class="insignia insignia--bien">' + ic('visto') + (ex.estado === 'activo' ? 'Ya lo tiene' : 'Lo dejó de vender') + '</span>' : ''}</span></label>
          ${ex ? '' : `<div class="campo" style="width:8rem;flex:none"><div class="con-prefijo"><span>S/</span><input data-lrp="${f.i}" inputmode="decimal" value="${esc(f.precio)}" placeholder="Precio" aria-label="Precio de ${esc(f.nombre)}" ${f.marcar ? '' : 'disabled'} ${f.error ? 'aria-invalid="true"' : ''} style="height:var(--size-control-sm)"></div></div>`}
        </div>`; }).join('')}
      </section>`).join('') || '<div class="tarjeta"><div class="vacio"><p>Nada con ese nombre en la lista.</p></div></div>'}
    <div class="aviso">${ic('info')}<span>¿Vende algo que no está? Después de agregar, use «Nuevo producto».</span></div>
    <div class="barra-accion pie-fijo"><a class="btn btn-2" href="#cargar">Cancelar</a><button class="btn btn-1" type="button" id="lr-ok" ${n ? '' : 'disabled'}>${n ? 'Agregar ' + plural(n, 'producto', 'productos') : 'Marque lo que vende'}</button></div>
  </div>`;
}
function enganchaListaRubro() {
  const e = listaEstado;
  $('#lr-q').addEventListener('input', ev => { e.q = ev.target.value; const pos = ev.target.selectionStart; render(); $('#lr-q').focus(); $('#lr-q').setSelectionRange(pos, pos); });
  $$('[data-lr]').forEach(c => c.addEventListener('change', () => { const f = e.filas[Number(c.dataset.lr)]; f.marcar = c.checked; f.error = false; render(); if (c.checked) $(`[data-lrp="${f.i}"]`)?.focus(); }));
  $$('[data-lrp]').forEach(i => i.addEventListener('input', () => { const f = e.filas[Number(i.dataset.lrp)]; f.precio = i.value; if (leerSoles(i.value)) { f.error = false; i.removeAttribute('aria-invalid'); } }));
  $('#lr-ok')?.addEventListener('click', () => {
    const marc = e.filas.filter(f => f.marcar && !existe(f.nombre));
    const sin = marc.filter(f => !leerSoles(f.precio));
    if (sin.length) { sin.forEach(f => { f.error = true; }); render(); aviso(`Falta el precio de ${plural(sin.length, 'producto', 'productos')}.`); $(`[data-lrp="${sin[0].i}"]`)?.focus(); return; }
    const r = guardarFilas(marc.map(f => ({ nombre: f.nombre, precio: leerSoles(f.precio), categoria: f.categoria, unidad: f.unidad })), 'Lista del rubro');
    listaEstado = null; terminarCarga(r);
  });
}

/* ---------- Camino 3: desde Excel ---------- */
let excelEstado = { paso: 'elegir', filas: [] };
const columnas = () => ['nombre', ...(regla('talla') ? ['talla', 'color'] : []), 'precio', 'categoria', 'codigo', ...(regla('medida') ? ['unidad'] : []), ...(regla('costo') ? ['costo'] : []), ...(regla('stock') ? ['cantidad'] : [])];
const ETIQUETAS = { nombre: 'Nombre', talla: 'Talla', color: 'Color', precio: 'Precio', categoria: 'Categoría', codigo: 'Código', unidad: 'Se vende', costo: 'Costo', cantidad: 'Cantidad' };
const unidadLeida = t => { const x = sinTilde(t || '').trim(); return x ? Object.keys(D.unidades).find(u => D.unidades[u].otros.includes(x)) || null : 'unidad'; };
// De lo que dice la hoja a lo que se guarda
const filaLista = f => { const u = unidadLeida(f.unidad); return { nombre: f.nombre, talla: f.talla, color: f.color, precio: leerSoles(f.precio), categoria: f.categoria ? nombreDe('categoria', f.categoria) : null, codigo: f.codigo || null, unidad: u || 'unidad', costo: f.costo ? leerSoles(f.costo) : null, cantidad: f.cantidad ? leerCantidad(f.cantidad, u || 'unidad') : null }; };
function validarFila(f, todas) {
  const err = [], antes = todas.slice(0, todas.indexOf(f)), nombre = sinTilde((f.nombre || '').trim());
  if (!nombre) err.push(['nombre', 'Falta el nombre']);
  if (!leerSoles(f.precio)) err.push(['precio', f.precio ? `No entendimos el precio «${f.precio}»` : 'Falta el precio']);
  if (f.costo && !leerSoles(f.costo)) err.push(['costo', `No entendimos el costo «${f.costo}»`]);
  const u = unidadLeida(f.unidad);
  if (!u) err.push(['unidad', `No entendimos «${f.unidad}»: elija cómo se vende`]);
  if (f.cantidad && leerCantidad(f.cantidad, u || 'unidad') == null) err.push(['cantidad', (u || 'unidad') === 'unidad' ? 'Se vende por unidad: escriba un número entero, como 3' : `No entendimos la cantidad «${f.cantidad}»`]);
  const d = duenoDeCodigo(f.codigo), n = existe(f.nombre), p = d?.p || n, nivel = nivelFila(f);
  // Solo se marca la segunda fila que repite algo: la primera está bien
  const mismoCodigo = f.codigo && antes.find(o => o.codigo === f.codigo);
  if (mismoCodigo) err.push(['codigo', `Ese código ya está en la fila ${mismoCodigo.fila}`]);
  else if (d && ((n && n !== d.p) || (d.v && ((d.v.talla || '') !== (f.talla || '') || (d.v.color || '') !== (f.color || ''))))) err.push(['codigo', `Ese código ya es de ${d.p.nombre}${d.v ? ' ' + nombreVariante(d.v) : ''}`]);
  const hermana = nombre && antes.find(o => sinTilde((o.nombre || '').trim()) === nombre);
  const igual = nombre && antes.find(o => sinTilde((o.nombre || '').trim()) === nombre && (o.talla || '') === (f.talla || '') && (o.color || '') === (f.color || ''));
  if (igual) err.push(nivel === 'sin' ? ['nombre', `Ese nombre ya está en la fila ${igual.fila}`] : ['talla', `Esa talla y color ya están en la fila ${igual.fila}`]);
  else if (hermana && nivelFila(hermana) !== nivel) err.push(['talla', `Complete la talla y el color igual que en la fila ${hermana.fila}`]);
  else if (p && nivel !== 'sin' && p.nivel !== nivel && (p.variantes.length || tieneMovimientos(p))) err.push(['nombre', `Ya tiene ${p.nombre} ${{ sin: 'sin tallas ni colores', talla: 'solo con tallas', color: 'solo con colores', 'talla-color': 'con talla y color' }[p.nivel]}: use otro nombre o sáltela`]);
  return err;
}
function filasExcelDeEjemplo() {
  const R = rubro(), filas = [], alFinal = x => (existe(x[0]) ? 1 : 0);
  const base = (R.plantilla.length ? [...R.plantilla].sort((a, b) => alFinal(a) - alFinal(b)) : [['Producto uno', 'General', 500, 300, 'unidad'], ['Producto dos', 'General', 800, 500, 'unidad']]).filter(b => S.rubro === 'ropa' || regla('medida') || (b[4] || 'unidad') === 'unidad');
  const fila = (b, mas = {}) => filas.push({ nombre: b[0], talla: '', color: '', precio: (b[2] / 100).toFixed(2), categoria: b[1], codigo: '', unidad: S.rubro === 'ropa' ? '' : (b[4] || ''), costo: regla('costo') && b[3] ? (b[3] / 100).toFixed(2) : '', cantidad: regla('stock') ? '12' : '', ...mas });
  if (S.rubro === 'ropa' && regla('talla')) base.forEach(b => (b[5].length ? b[5] : ['']).forEach(color => (b[4].length ? b[4] : ['']).forEach(talla => { if (filas.length < 38) fila(b, { talla, color }); })));
  else for (let i = 0; i < 38; i++) { const b = base[i % base.length]; fila(b, i < base.length ? {} : { nombre: `${b[0]} ${['grande', 'chico', 'familiar', 'de oferta', 'mediano', 'surtido'][Math.floor(i / base.length) - 1] || i}` }); }
  // Una categoría que todavía no tiene, para ver que se crea sola
  filas.filter(f => f.nombre === 'Gorra').forEach(f => { f.categoria = 'Gorras'; });
  filas[11].precio = ''; filas[19].precio = '4,5O'; filas[27].nombre = '';
  return filas.map((f, i) => ({ ...f, fila: i + 2 }));
}
// Una hoja guardada como CSV: con coma o punto y coma, y con comillas cuando un dato lleva la coma adentro
function leerHoja(t) {
  const lineas = t.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (!lineas.length) return { error: 'Su hoja está vacía.' };
  const sep = lineas[0].includes(';') ? ';' : lineas[0].includes('\t') ? '\t' : ',';
  const partir = l => { const out = ['']; let dentro = false; for (const c of l) { if (c === '"') dentro = !dentro; else if (c === sep && !dentro) out.push(''); else out[out.length - 1] += c; } return out.map(x => x.trim()); };
  const cab = partir(lineas[0]).map(sinTilde);
  if (!cab.includes('nombre') || !cab.includes('precio')) return { error: 'No encontramos las columnas «nombre» y «precio». Use nuestra plantilla.' };
  const filas = lineas.slice(1).map((l, i) => { const v = partir(l), o = { fila: i + 2 }; Object.keys(ETIQUETAS).forEach(k => { const j = cab.indexOf(k); o[k] = j >= 0 ? v[j] || '' : ''; }); return o; }).filter(o => Object.keys(ETIQUETAS).some(k => o[k]));
  return filas.length ? { filas } : { error: 'Su hoja no tiene productos. Escriba uno por fila, debajo de los títulos.' };
}
function plantillaCsv() {
  const ej = rubro().plantilla[0], cols = columnas();
  const una = (talla, color) => { const x = { nombre: ej?.[0] || 'Mi producto', talla, color, precio: ej ? (ej[2] / 100).toFixed(2) : '5.00', categoria: ej?.[1] || '', codigo: '', unidad: 'unidad', costo: ej?.[3] ? (ej[3] / 100).toFixed(2) : '', cantidad: '10' }; return cols.map(c => x[c]).join(','); };
  return [cols.join(','), ...(regla('talla') ? [una('S', 'Negro'), una('M', 'Negro')] : [una('', '')])].join('\n') + '\n';
}
function pantallaExcel() {
  const e = excelEstado;
  despues.push(enganchaExcel);
  const cab = `<a class="volver" href="#cargar">${ic('volver')}Cargar varios</a><div class="cabeza__titulo"><h1>Cargar desde Excel</h1><p class="cabeza__sub">Use nuestra plantilla. Nada se guarda hasta que todo esté bien.</p></div>`;
  if (e.paso === 'elegir') return `
  <div class="pagina pagina--angosta">${cab}
    <div class="tarjeta seccion"><div class="seccion__cabeza"><span class="icono-mosaico">1</span><div><h2>Descargue la plantilla</h2><small>Trae las columnas de su negocio: ${columnas().map(c => ETIQUETAS[c].toLowerCase()).join(', ')}.</small></div></div><div class="fila-flex"><button class="btn btn-2" type="button" id="xl-plantilla">${ic('bajar')}Descargar plantilla</button><button class="btn btn-2" type="button" id="xl-copiar">Copiar para pegar en Excel</button></div></div>
    <div class="tarjeta seccion"><div class="seccion__cabeza"><span class="icono-mosaico">2</span><div><h2>Llénela y súbala</h2><small>${regla('talla') ? 'Una fila por cada talla y color, con el mismo nombre. ' : 'Un producto por fila. '}Solo el nombre y el precio son obligatorios.</small></div></div>
      ${e.error ? `<p class="campo__error" role="alert">${esc(e.error)}</p>` : ''}
      <div class="fila-flex"><label class="btn btn-1">${ic('subir')}Subir mi hoja<input type="file" id="xl-archivo" accept=".csv,text/csv" class="oculto"></label><button class="btn btn-2" type="button" id="xl-ejemplo">Probar con una hoja de ejemplo</button></div>
      <p class="campo__ayuda">En la maqueta solo se lee el formato CSV («Guardar como, CSV» en Excel). El sistema real leerá también .xlsx.</p></div>
  </div>`;
  normalizarHoja(e.filas);
  const conErr = e.filas.map(f => [f, validarFila(f, e.filas)]).filter(([, er]) => er.length);
  const ok = e.filas.length - conErr.length;
  if (!e.filas.length) return `<div class="pagina pagina--angosta">${cab}<div class="tarjeta"><div class="vacio">${ic('hoja')}<h2>No quedó ninguna fila para agregar</h2><p>Corrija su hoja y súbala otra vez.</p><button class="btn btn-1" type="button" id="xl-otra">Subir otra hoja</button></div></div></div>`;
  const traeTallas = !regla('talla') && e.filas.some(f => f.talla || f.color);
  // Cuenta productos, no filas: un polo con seis tallas y colores es un producto
  const prods = porProducto(e.filas.map(filaLista)).grupos, ya = prods.filter(g => g.p);
  const quietos = regla('stock') ? e.filas.filter(f => { const p = productoDe(f); if (!p || !f.cantidad) return false; if (!p.variantes.length) return stock(p) != null; const v = p.variantes.find(x => mismaVariante(x, f)); return v ? stock(p, v.id) != null : nivelFila(f) === 'sin'; }).length : 0;
  const cambiaCosto = regla('costo') ? ya.filter(g => g.otroCosto && g.completa) : [], costoQuieto = regla('costo') ? ya.filter(g => g.otroCosto && !g.completa) : [];
  const similares = prods.filter(g => !g.p).map(g => [g.filas[0].nombre, parecidoA(g.filas[0].nombre)]).filter(x => x[1]);
  const estrena = Object.entries({ categoria: prods.map(g => g.categoria), color: e.filas.map(f => f.color), talla: e.filas.map(f => f.talla) }).map(([tipo, ts]) => {
    const nuevos = []; ts.forEach(t => { if (t && !valorDe(tipo, t) && !nuevos.some(n => claveDe(tipo, n) === claveDe(tipo, t))) nuevos.push(bonito(tipo, t)); });
    return nuevos.length ? `<strong>${LISTA[tipo].nuevas[nuevos.length > 1 ? 1 : 0]}: ${esc(enLista(nuevos, 6))}.</strong>` : '';
  }).filter(Boolean);
  // Lo que la hoja llama de otra forma, o lo que había dejado de usar: se dice a dónde va
  const leidas = [...new Set(e.filas.map(f => limpio(f.categoria)).filter(Boolean))].map(t => [t, valorDe('categoria', t)]).filter(([, v]) => v);
  const otroNombre = leidas.filter(([t, v]) => sinTilde(t) !== sinTilde(v.nombre)).map(([t, v]) => `«${esc(t)}» es su categoría ${esc(v.nombre)}.`);
  const vuelven = Object.entries({ categoria: prods.map(g => g.categoria), color: e.filas.map(f => f.color), talla: e.filas.map(f => f.talla) }).flatMap(([tipo, ts]) => [...new Set(ts.map(t => valorDe(tipo, t)).filter(v => v && !v.usa))].map(v => v.nombre));
  const conDos = prods.filter(g => g.otrasCategorias.length);
  const mudan = ya.filter(g => g.categoria && g.p.categoria && g.categoria !== g.p.categoria);
  const campo = (f, k, er) => `<label class="campo"><span class="campo__etiqueta">${ETIQUETAS[k]}</span>${k === 'unidad' ? `<select data-x="${f.fila}" data-k="unidad" aria-invalid="true"><option value="">Elija</option>${Object.entries(D.unidades).map(([id, u]) => `<option value="${id}">${u.nombre}</option>`).join('')}</select>` : `<input data-x="${f.fila}" data-k="${k}" value="${esc(f[k])}" ${er.some(x => x[0] === k) ? 'aria-invalid="true"' : ''}>`}</label>`;
  const campos = er => [...new Set(['nombre', 'precio', ...er.flatMap(x => x[0] === 'talla' ? ['talla', 'color'] : [x[0]])])];
  return `
  <div class="pagina">${cab}
    ${traeTallas ? `<div class="aviso aviso--ojo">${ic('info')}<span><strong>Su hoja trae tallas o colores.</strong> Enciéndalos para cargar cada uno con lo suyo.</span><button class="btn btn-2 btn-chico" type="button" id="xl-tallas">Vendo por talla o color</button></div>` : ''}
    ${conErr.length ? `<div class="aviso aviso--ojo">${ic('alerta')}<span><strong>${plural(ok, 'fila está lista', 'filas están listas')}. ${plural(conErr.length, 'necesita', 'necesitan')} un cambio.</strong> ${conErr.length === 1 ? 'Corríjala aquí mismo o sáltela' : 'Corríjalas aquí mismo o sáltelas'}. No se guarda nada hasta entonces.</span></div>
    <div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fila</th><th>Qué falta</th><th>Corrija aquí</th></tr></thead>
      <tbody>${conErr.map(([f, er]) => `<tr><td>${f.fila}${f.talla || f.color ? `<br><small class="texto-suave">${esc(nombreVariante(f))}</small>` : ''}</td><td>${er.map(x => `<span class="insignia insignia--ojo">${ic('alerta')}${esc(x[1])}</span>`).join('<br>')}</td><td><div class="corrija">${campos(er).map(k => campo(f, k, er)).join('')}</div></td></tr>`).join('')}</tbody></table></div></div>
    <div><button class="enlace" type="button" id="xl-saltar">${conErr.length === 1 ? 'Saltar esta fila' : `Saltar estas ${conErr.length} filas`} y seguir</button></div>`
    : `<div class="aviso aviso--bien">${ic('visto')}<span><strong>${e.filas.length === 1 ? 'La fila está bien' : `Las ${e.filas.length} filas están bien`}.</strong> ${regla('talla') && prods.length !== e.filas.length ? `Son ${plural(prods.length, 'producto', 'productos')} con sus tallas y colores. ` : ''}${ya.length ? `${ya.length === 1 ? '1 ya lo tiene: se actualiza, no se repite' : `${ya.length} ya los tiene: se actualizan, no se repiten`}.` : ''}</span></div>
    ${estrena.length || otroNombre.length || vuelven.length ? `<div class="aviso" id="xl-listas">${ic('etiqueta')}<span>${estrena.join(' ')}${estrena.length ? ` Al guardar ${estrena.length > 1 || /nuevas|nuevos/.test(estrena[0]) ? 'quedan' : 'queda'} en sus listas. Si es un error, corrija su hoja y súbala otra vez.` : ''} ${otroNombre.join(' ')}${vuelven.length ? ` Vuelve a usar ${esc(enLista(vuelven, 4))}.` : ''}</span></div>` : ''}
    ${mudan.length ? `<div class="aviso">${ic('info')}<span><strong>${mudan.length === 1 ? `${esc(mudan[0].p.nombre)} pasa` : `${mudan.length} productos pasan`} a otra categoría.</strong> Así lo dice su hoja: ${mudan.slice(0, 3).map(g => `${esc(g.p.nombre)}, de ${esc(g.p.categoria)} a ${esc(g.categoria)}`).join('; ')}${mudan.length > 3 ? `, y ${mudan.length - 3} más` : ''}.</span></div>` : ''}
    ${conDos.length ? `<div class="aviso aviso--ojo" id="xl-dos">${ic('alerta')}<span><strong>${conDos.length === 1 ? 'Un producto viene' : `${conDos.length} productos vienen`} con dos categorías.</strong> ${conDos.slice(0, 3).map(g => `${esc(g.filas[0].nombre)} queda en ${esc(g.categoria)}, no en ${esc(enLista(g.otrasCategorias))}`).join('; ')}. Si no es así, corrija su hoja.</span></div>` : ''}
    ${quietos ? `<div class="aviso">${ic('info')}<span><strong>${quietos === 1 ? 'De 1 fila, lo que tiene no cambia' : `De ${quietos} filas, lo que tiene no cambia`}.</strong> Ya lo contó, y la hoja no borra su cuenta. Si llegó más, anótelo en el producto.</span></div>` : ''}
    ${cambiaCosto.length ? `<div class="aviso">${ic('info')}<div class="campo"><span><strong>Su hoja cambia el costo de ${plural(cambiaCosto.length, 'producto', 'productos')}.</strong> ¿Por qué?</span><div class="pildoras" role="radiogroup" aria-label="Por qué cambia el costo"><label class="pildora"><input type="radio" name="xl-costo" value="nuevo" ${e.costoMal ? '' : 'checked'}><span>Ahora me cuesta esto</span></label><label class="pildora"><input type="radio" name="xl-costo" value="mal" ${e.costoMal ? 'checked' : ''}><span>Lo había anotado mal</span></label></div></div></div>` : ''}
    ${costoQuieto.length ? `<div class="aviso">${ic('info')}<span><strong>El costo de ${esc(costoQuieto.map(g => g.p.nombre).slice(0, 3).join(', '))}${costoQuieto.length > 3 ? ` y ${costoQuieto.length - 3} más` : ''} no cambia.</strong> Su hoja trae solo algunas de sus tallas. Si cambió, anótelo en el producto.</span></div>` : ''}
    ${similares.length ? `<div class="aviso aviso--ojo">${ic('alerta')}<span><strong>${similares.slice(0, 3).map(([n, x]) => `«${esc(n)}» se parece a «${esc(x.nombre)}»`).join('; ')}.</strong> Si es el mismo, súbalo con el mismo nombre. Si no, siga.</span></div>` : ''}
    ${preguntaInactivos(e.filas, e)}`}
    <div class="barra-accion pie-fijo"><button class="btn btn-2" type="button" id="xl-otra">Subir otra hoja</button><button class="btn btn-1" type="button" id="xl-ok" ${conErr.length ? 'disabled' : ''}>${conErr.length ? plural(conErr.length, 'fila por corregir', 'filas por corregir') : botonCarga(prods.length - ya.length, ya.length)}</button></div>
  </div>`;
}
function enganchaExcel() {
  const e = excelEstado;
  $('#xl-plantilla')?.addEventListener('click', () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + plantillaCsv()], { type: 'text/csv' })); a.download = 'plantilla-productos-coddvisor.csv'; a.click();
    aviso('Pidió la plantilla. Si no se descarga, use «Copiar para pegar en Excel».');
  });
  $('#xl-copiar')?.addEventListener('click', () => {
    // Con tabuladores, al pegar en Excel cada dato cae en su columna
    navigator.clipboard?.writeText(plantillaCsv().replace(/,/g, '\t')).then(() => aviso('Copiada. Péguela en una hoja vacía.'), () => aviso('No se pudo copiar. Escriba estos títulos: ' + columnas().join(', ') + '.')) ?? aviso('No se pudo copiar.');
  });
  $('#xl-ejemplo')?.addEventListener('click', () => { e.error = null; e.saltadas = []; e.filas = filasExcelDeEjemplo(); e.paso = 'revisar'; render(); });
  $('#xl-archivo')?.addEventListener('change', ev => {
    const file = ev.target.files[0]; if (!file) return;
    file.text().then(t => {
      const h = leerHoja(t); e.error = h.error || null;
      if (h.error) { render(); return; }
      e.filas = normalizarHoja(h.filas); e.saltadas = [];
      e.paso = 'revisar'; render();
    });
  });
  $$('[data-x]').forEach(i => i.addEventListener('change', () => { const f = e.filas.find(x => String(x.fila) === i.dataset.x); f[i.dataset.k] = i.value.trim(); render(); }));
  $('#xl-saltar')?.addEventListener('click', () => { const todas = e.filas; e.filas = todas.filter(f => !validarFila(f, todas).length); e.saltadas = [...(e.saltadas || []), ...todas.filter(f => !e.filas.includes(f)).map(f => f.fila)]; render(); });
  $$('input[name=xl-costo]').forEach(i => i.addEventListener('change', () => { e.costoMal = i.value === 'mal'; }));
  $('#xl-tallas')?.addEventListener('click', () => { S.reglas.talla = true; guardar(); render(); });
  $('#volver-a-vender')?.addEventListener('change', ev => { e.volver = ev.target.checked; });
  $('#xl-otra')?.addEventListener('click', () => { e.paso = 'elegir'; e.filas = []; render(); });
  $('#xl-ok')?.addEventListener('click', () => {
    const r = guardarFilas(e.filas.map(filaLista), 'Hoja de Excel', { volver: e.volver, costoMal: e.costoMal, saltadas: e.saltadas || [] });
    excelEstado = { paso: 'elegir', filas: [] }; terminarCarga(r);
  });
}

/* ================================================================
   Sus listas: las categorías, los colores y las tallas que usa. Es opcional: todo se crea solo al usarlo
   ================================================================ */
const lleva = (tipo, p, n) => tipo === 'categoria' ? p.categoria === n : p.variantes.some(v => v[tipo] === n);
const conValor = (tipo, n) => S.productos.filter(p => lleva(tipo, p, n));
// Las tallas y los colores se ven solo si los usa
const tiposDeLista = () => ['categoria', 'color', 'talla'].filter(t => t === 'categoria' || regla('talla') || S.productos.some(p => p.variantes.some(v => v[t])));
const dibujoDe = (tipo, v) => tipo === 'categoria' ? ic(v.icono) : tipo === 'color' ? puntito(v.tono) : '';
function pantallaListas() {
  const tipos = tiposDeLista();
  despues.push(() => $$('[data-valor]').forEach(b => b.addEventListener('click', () => abrirValor(b.dataset.tipo, b.dataset.valor))));
  const fichas = (tipo, vs) => `<div class="fichas">${vs.map(v => { const n = conValor(tipo, v.nombre).length; return `<button type="button" class="ficha" data-tipo="${tipo}" data-valor="${v.id}">${dibujoDe(tipo, v)}${esc(v.nombre)}${n && tipo !== 'talla' ? ` <span class="ficha__cuantos">${n}<span class="oculto"> ${n === 1 ? 'producto' : 'productos'}</span></span>` : ''}</button>`; }).join('')}</div>`;
  return `<div class="pagina pagina--angosta">
    <a class="volver" href="#productos">${ic('volver')}Productos</a>
    <div class="cabeza__titulo"><h1>Sus listas</h1><p class="cabeza__sub">Toque un nombre para cambiarlo, moverlo o juntarlo con otro. El cambio se ve en todos sus productos.</p></div>
    ${tipos.map(tipo => {
      const L = LISTA[tipo], vs = enUso(tipo), no = valores(tipo).filter(v => !v.usa), juegos = [...new Set(vs.map(v => v.juego || ''))];
      return `<section class="tarjeta seccion" aria-labelledby="ls-${tipo}">
        <div class="cabeza__titulo"><h2 id="ls-${tipo}">${L.titulo}</h2><p class="texto-suave">${tipo === 'talla' ? '' : `El número dice cuántos productos tiene cada ${L.otro === 'otro' ? 'uno' : 'una'}. `}Para agregar ${L.otro === 'otro' ? 'uno' : 'una'}, escríba${L.lo} al crear un producto${tipo === 'categoria' ? '' : ', en «Agregar más datos»'}.</p></div>
        ${tipo === 'talla' && juegos.length > 1 ? juegos.map(j => `<div class="campo"><h3 class="campo__etiqueta">${esc(j || 'Otras')}</h3>${fichas(tipo, vs.filter(v => (v.juego || '') === j))}</div>`).join('') : vs.length ? fichas(tipo, vs) : `<p class="texto-suave">No usa ${L.otro === 'otro' ? 'ninguno' : 'ninguna'} por ahora.</p>`}
        ${no.length ? `<details class="mas" data-no-usa="${tipo}" ${noUsaAbiertos.has(tipo) ? 'open' : ''}><summary>${ic('apagar')}<span>Ya no usa <small>(${no.length})</small></span>${ic('abajo', 'flecha')}</summary><div class="seccion">${fichas(tipo, no)}</div></details>` : ''}
      </section>`;
    }).join('')}
  </div>`;
}
const noUsaAbiertos = new Set();
document.addEventListener('toggle', e => { const k = e.target.dataset?.noUsa; if (k) noUsaAbiertos[e.target.open ? 'add' : 'delete'](k); }, true);
// Cada cambio guarda cómo estaban las listas y qué llevaba cada producto, y nada más: deshacer no toca lo demás
function cambiarListas(texto, hacer) {
  const listas = JSON.stringify(S.listas), de = S.productos.map(p => [p, p.categoria, p.variantes.map(v => [v, v.talla, v.color])]);
  hacer(); guardar(); cerrarCapa(); render();
  aviso(texto, 'Deshacer', () => { S.listas = JSON.parse(listas); de.forEach(([p, c, vs]) => { p.categoria = c; vs.forEach(([v, t, co]) => { v.talla = t; v.color = co; }); }); guardar(); render(); });
}
function cambiarEnProductos(tipo, antes, ahora) {
  if (antes === ahora) return;
  S.productos.forEach(p => { if (tipo === 'categoria') { if (p.categoria === antes) p.categoria = ahora; } else p.variantes.forEach(v => { if (v[tipo] === antes) v[tipo] = ahora; }); });
  if (tipo === 'categoria' && filtro.categoria === antes) filtro.categoria = ahora;
}
// Dos que no se pueden juntar: un producto las tiene las dos en la misma talla (o en el mismo color)
const chocan = (tipo, a, b) => tipo === 'categoria' ? [] : S.productos.filter(p => { const k = tipo, o = k === 'talla' ? 'color' : 'talla'; return p.variantes.some(v => v[k] === a && p.variantes.some(w => w[k] === b && w[o] === v[o])); });
function juntarValores(tipo, a, b) {
  const n = conValor(tipo, a.nombre).length;
  cambiarListas(`Juntó ${a.nombre} con ${b.nombre}${n ? ` en ${plural(n, 'producto', 'productos')}` : ''}.`, () => {
    cambiarEnProductos(tipo, a.nombre, b.nombre);
    b.otros = [...new Set([...b.otros, a.nombre, ...a.otros])]; b.usa = true;
    if (b.palabras !== undefined) b.palabras = [b.palabras, a.palabras].filter(Boolean).join(' ');
    if (!b.tono && a.tono) b.tono = a.tono;
    a.junto = b.id; a.usa = false;
  });
}
function abrirValor(tipo, id) {
  const v = valores(tipo).find(x => x.id === id), L = LISTA[tipo]; if (!v) return;
  const n = conValor(tipo, v.nombre).length, demas = enUso(tipo).filter(x => x !== v), vecinos = demas.filter(x => (x.juego || null) === (v.juego || null));
  const todos = valores(tipo), antesDe = todos.slice(0, todos.indexOf(v)).filter(x => vecinos.includes(x)).pop();
  let tono = v.tono || null, otros = [...v.otros];
  abrirCapa(`<div class="modal-fondo"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="vl-t" tabindex="-1" novalidate>
    <div class="modal__cabeza"><h2 id="vl-t">${esc(v.nombre)}</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${ic('cerrar')}</button></div>
    <div class="modal__cuerpo">
      <div class="campo"><label for="vl-nombre">Nombre</label><input id="vl-nombre" autocomplete="off" value="${esc(v.nombre)}"><span class="campo__error" id="vl-nombre-e" hidden></span><div class="fila-flex" id="vl-nombre-p" hidden></div>${n ? `<span class="campo__ayuda">Si lo cambia, se corrige en ${plural(n, 'producto', 'productos')}.</span>` : ''}</div>
      ${tipo === 'color' ? `<div class="campo"><span class="campo__etiqueta" id="vl-tono-et">Su tono: <strong id="vl-tono-n"></strong></span><div class="tonos" role="radiogroup" aria-labelledby="vl-tono-et">${[...Object.entries(D.tonos), ...(tono && !Object.values(D.tonos).includes(tono) ? [['El que tenía', tono]] : [])].map(([k, h]) => `<label class="tono" title="${esc(k)}" style="--tono:${esc(h)}"><input type="radio" name="vl-tono" value="${esc(h)}" data-nombre="${esc(k)}" aria-label="${esc(k)}" ${h === tono ? 'checked' : ''}></label>`).join('')}</div></div>` : ''}
      ${v.usa && vecinos.length ? `<div class="campo"><label for="vl-lugar">Dónde sale</label><select id="vl-lugar"><option value="">${L.otro === 'otro' ? 'Primero' : 'Primera'}</option>${vecinos.map(x => `<option value="${x.id}" ${x === antesDe ? 'selected' : ''}>Después de ${esc(x.nombre)}</option>`).join('')}</select></div>` : ''}
      ${otros.length ? `<div class="campo"><span class="campo__etiqueta">También ${L.lo} reconocemos como</span><div class="fichas" id="vl-otros"></div><span class="campo__ayuda">Si su hoja trae uno de estos nombres, va en ${esc(v.nombre)}. Toque uno para quitarlo.</span></div>` : ''}
      ${v.usa && demas.length ? `<details class="mas" id="vl-juntar-caja"><summary>${ic('lista')}<span>¿Está repetid${L.otro === 'otro' ? 'o' : 'a'}? Júntel${L.otro === 'otro' ? 'o' : 'a'} con ${L.otro}</span>${ic('abajo', 'flecha')}</summary><div class="seccion">
        <div class="campo"><label for="vl-con">Pasar todo lo de ${esc(v.nombre)} a</label><select id="vl-con"><option value="">Elija</option>${demas.map(x => `<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select><span class="campo__error" id="vl-con-e" role="alert" hidden></span></div>
        <p class="campo__ayuda" id="vl-con-a">${n ? `${n === 1 ? 'Su producto pasa' : `Sus ${n} productos pasan`} ahí. ` : ''}Si después escribe «${esc(v.nombre)}», sabremos cuál es.</p>
        <button type="button" class="btn btn-2" id="vl-juntar">Juntar</button></div></details>` : ''}
      <span class="campo__error" id="vl-antes" role="alert" hidden>Toque «Guardar» primero: cambió algo y se perdería.</span>
      <button type="button" class="enlace" id="vl-usar">${ic(v.usa ? 'apagar' : 'visto')}${v.usa ? 'Dejar de usar' : 'Volver a usar'}</button>
    </div>
    <div class="modal__pie"><button type="button" class="btn btn-2" data-cerrar>Cancelar</button><button type="submit" class="btn btn-1">Guardar</button></div>
  </form></div>`);
  const pintarOtros = () => { if (!$('#vl-otros')) return; $('#vl-otros').innerHTML = otros.map(o => `<button type="button" class="ficha" data-otro="${esc(o)}" aria-label="Quitar ${esc(o)}">${esc(o)}${ic('cerrar')}</button>`).join('') || '<span class="texto-suave">Ninguno.</span>'; $$('[data-otro]').forEach(b => b.addEventListener('click', () => { otros = otros.filter(o => o !== b.dataset.otro); pintarOtros(); ($('[data-otro]') || $('#capas form')).focus(); })); };
  pintarOtros(); $('#capas form').focus({ preventScroll: true });
  // Dejar de usar o juntar no guarda lo escrito: si cambió algo, primero se guarda
  const cambioAlgo = () => limpio($('#vl-nombre').value) !== v.nombre || otros.length !== v.otros.length || (tipo === 'color' && tono !== v.tono) || ($('#vl-lugar') && $('#vl-lugar').value !== (antesDe?.id || ''));
  const puede = () => { const si = !cambioAlgo(); $('#vl-antes').hidden = si; if (!si) $('#vl-antes').scrollIntoView({ block: 'nearest' }); return si; };
  const decirTono = () => { if ($('#vl-tono-n')) $('#vl-tono-n').textContent = $('input[name=vl-tono]:checked')?.dataset.nombre || 'sin elegir'; };
  $$('input[name=vl-tono]').forEach(i => i.addEventListener('change', () => { tono = i.value; decirTono(); })); decirTono();
  const juntar = b => {
    const ch = chocan(tipo, v.nombre, b.nombre), msg = ch.length ? `No se pueden juntar: ${enLista(ch.map(p => p.nombre))} ${ch.length === 1 ? 'tiene' : 'tienen'} ${v.nombre} y ${b.nombre} en ${tipo === 'color' ? (ch[0].nivel === 'color' ? 'el mismo producto' : 'la misma talla') : (ch[0].nivel === 'talla' ? 'el mismo producto' : 'el mismo color')}. Si uno está de más, quítelo en ese producto y vuelva a juntar. Si son distintos, déjelos así.` : '';
    const e = $('#vl-con-e'); if (msg && e) { $('#vl-juntar-caja').open = true; mostrarError('vl-con', msg); $('#vl-con-a').hidden = true; $('#vl-con').value = b.id; $('#vl-con').focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); return; }
    juntarValores(tipo, v, b);
  };
  $('#vl-juntar')?.addEventListener('click', () => { const b = demas.find(x => x.id === $('#vl-con').value); if (!b) { mostrarError('vl-con', `Elija con cuál ${L.lo} junta.`); $('#vl-con').focus(); return; } if (puede()) juntar(b); });
  $('#vl-con')?.addEventListener('change', () => { mostrarError('vl-con', ''); $('#vl-con-a').hidden = false; });
  $('#vl-usar').addEventListener('click', () => {
    if (!puede()) return;
    if (v.usa) cambiarListas(`Ya no le ofrecemos ${v.nombre}.${n ? ` ${n === 1 ? 'Su producto sigue igual' : `Sus ${n} productos siguen igual`}.` : ''}`, () => { v.usa = false; });
    else cambiarListas(`Volvió a usar ${v.nombre}.`, () => { v.usa = true; });
  });
  $('#capas form').addEventListener('submit', e => {
    e.preventDefault();
    const escrito = limpio($('#vl-nombre').value), nombre = escrito === v.nombre ? v.nombre : tipo === 'talla' ? escrito.toUpperCase() : escrito && escrito[0].toUpperCase() + escrito.slice(1), ya = nombre && nombre !== v.nombre ? valores(tipo).find(x => x !== v && [x.nombre, ...x.otros].some(o => claveDe(tipo, o) === claveDe(tipo, nombre))) : null;
    const suNombre = ya && claveDe(tipo, ya.nombre) === claveDe(tipo, nombre), caja = $('#vl-nombre-p');
    mostrarError('vl-nombre', !nombre ? 'Escriba el nombre.' : !ya ? '' : suNombre ? `Ya tiene ${ya.nombre}. ¿Quiere juntar${L.lo === 'lo' ? 'los' : 'las'}?` : `«${nombre}» es otro nombre de ${ya.nombre}. Quítelo de ahí primero, o escriba otro.`);
    caja.hidden = !(ya && suNombre); caja.innerHTML = caja.hidden ? '' : `<button type="button" class="btn btn-2" id="vl-si">Sí, juntar con ${esc(ya.nombre)}</button>`;
    $('#vl-si')?.addEventListener('click', () => juntar(ya));
    if (!nombre || ya) { $('#vl-nombre').focus(); return; }
    const lugar = $('#vl-lugar') ? $('#vl-lugar').value : null, movio = lugar !== null && lugar !== (antesDe?.id || ''), cambioNombre = nombre !== v.nombre, cambioTono = tipo === 'color' && tono !== v.tono;
    if (!movio && !cambioNombre && !cambioTono && otros.length === v.otros.length) { cerrarCapa(); return; }
    cambiarListas(cambioNombre ? `${v.nombre} ahora se llama ${nombre}${n ? ` en ${plural(n, 'producto', 'productos')}` : ''}.` : movio && !cambioTono ? `Movió ${v.nombre}.` : `Guardó ${v.nombre}.`, () => {
      const previo = v.nombre;
      cambiarEnProductos(tipo, previo, nombre); v.nombre = nombre;
      // El nombre de antes se sigue reconociendo: la próxima hoja no lo crea de nuevo
      v.otros = [...new Set([...otros, ...(cambioNombre && claveDe(tipo, previo) !== claveDe(tipo, nombre) ? [previo] : [])])].filter(o => claveDe(tipo, o) !== claveDe(tipo, nombre));
      if (tipo === 'color') v.tono = tono;
      if (movio) { const T = S.listas[tipo]; T.splice(T.indexOf(v), 1); const b = vecinos.find(x => x.id === lugar); T.splice(b ? T.indexOf(b) + 1 : T.indexOf(vecinos[0]), 0, v); }
    });
  });
}

/* ================================================================
   El registro: elegir el rubro y responder las cuatro preguntas
   ================================================================ */
let registroRubro = null;
function pantallaRegistro(paso) {
  despues.push(() => enganchaRegistro(paso));
  if (!paso || (paso === 'preguntas' && !registroRubro)) return `<div class="pagina pagina--angosta" style="padding-top:var(--space-8)">
      <div class="cabeza__titulo"><h1>¿Cómo quiere empezar?</h1><p class="cabeza__sub">Puede empezar con lo simple y pasar a lo otro cuando quiera. Nada se pierde.</p></div>
      <button type="button" class="camino" data-como="cuaderno"><span class="icono-mosaico">${ic('recibo')}</span><h2>Solo mis ventas y gastos</h2><p>Anota cuánto vendió y cuánto gastó, como en su cuaderno. Le decimos cuánto le quedó.</p><div class="camino__pie"><span class="insignia insignia--bien">${ic('visto')}Lo más simple</span>${ic('seguir')}</div></button>
      <button type="button" class="camino" data-como="productos"><span class="icono-mosaico">${ic('paquete')}</span><h2>Con mis productos</h2><p>Además sabe qué se vende más, cuánto le deja cada producto y qué se está acabando.</p><div class="camino__pie"><span class="texto-suave">Toma un poco más de tiempo</span>${ic('seguir')}</div></button>
    </div>`;
  if (paso === 'preguntas') {
    const R = D.rubros[registroRubro];
    return `<div class="pagina pagina--angosta" style="padding-top:var(--space-8)">
      <a class="volver" href="#registro/rubro">${ic('volver')}Cambiar el rubro</a>
      <div class="cabeza__titulo"><h1>¿Qué quiere saber de sus productos?</h1><p class="cabeza__sub">${Object.values(R.reglas).some(Boolean) ? `Para ${esc(R.frase)} le sugerimos esto. Lo` : 'Elija lo que quiere saber. Lo'} puede cambiar cuando quiera en Ajustes.</p></div>
      <div class="tarjeta">${D.preguntas.filter(q => q.regla !== 'medida' || R.unidades.length > 1).map(q => `<label class="interruptor"><span><strong style="font-weight:var(--font-weight-medium)">${esc(q.texto)}</strong><small>${esc(q.ayuda)}</small></span><input type="checkbox" data-regla="${q.regla}" ${R.reglas[q.regla] ? 'checked' : ''}></label>`).join('<hr style="border:0;border-top:var(--line-width) solid var(--border);margin:0">')}</div>
      <div class="barra-accion"><button class="btn btn-2" type="button" id="rg-saltar">Saltar: solo nombre y precio</button><button class="btn btn-1" type="button" id="rg-seguir">Seguir ${ic('seguir')}</button></div>
    </div>`;
  }
  return `<div class="pagina" style="padding-top:var(--space-8)">
    <a class="volver" href="#registro">${ic('volver')}Volver</a>
    <div class="cabeza__titulo"><h1>¿Qué vende su negocio?</h1><p class="cabeza__sub">Así le mostramos solo lo que le sirve.</p></div>
    <div class="rejilla rejilla--caminos" style="grid-template-columns:repeat(auto-fit,minmax(14rem,1fr))">
      ${rubrosEnOrden().map(([k, r]) => `<button type="button" class="camino" data-rubro="${k}"><span class="icono-mosaico">${ic(r.icono)}</span><h2>${esc(r.nombre)}</h2><p>${esc(r.ejemplo)}</p>${D.masAdelante.rubros.includes(k) ? `<span class="insignia">${ic('lista')}Llega más adelante</span>` : ''}</button>`).join('')}
    </div>
  </div>`;
}
function enganchaRegistro(paso) {
  $$('[data-rubro]').forEach(b => b.addEventListener('click', () => { registroRubro = b.dataset.rubro; ir('#registro/preguntas'); }));
  $$('[data-como]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.como === 'productos') { ir('#registro/rubro'); return; }
    const { vista, tema } = S; S = estadoVacio('ropa'); S.vista = vista; S.tema = tema; S.modo = 'cuaderno'; S.reglas = { ...REGLAS_SIMPLE }; guardar(); ir('#dia');
  }));
  const empezar = reglas => {
    const vista = S.vista, tema = S.tema;
    S = estadoVacio(registroRubro); S.vista = vista; S.tema = tema; S.reglas = reglas; guardar();
    ir('#cargar');
  };
  $('#rg-seguir')?.addEventListener('click', () => empezar(Object.fromEntries($$('[data-regla]').map(i => [i.dataset.regla, i.checked]))));
  $('#rg-saltar')?.addEventListener('click', () => empezar({ costo: false, stock: false, talla: false, medida: false }));
}

/* ---------- Capas: diálogo, confirmación y aviso que flota ---------- */
let antesDeCapa = null, alCerrarCapa = null;
// Un elemento se vuelve a encontrar por su id o por sus datos, aunque la pantalla se haya dibujado otra vez
const selectorDe = el => !el?.closest?.('#app') ? null : el.id ? '#' + CSS.escape(el.id) : [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('') || null;
const fondo = si => ['#app', '.prueba'].forEach(q => { $(q).inert = si; });
const algoEscrito = () => $$('#capas input').some(i => !['radio', 'checkbox'].includes(i.type) && i.value !== i.defaultValue);
function abrirCapa(html, alCerrar = null) {
  antesDeCapa = { el: document.activeElement, sel: selectorDe(document.activeElement) };
  $('#capas').innerHTML = html; alCerrarCapa = alCerrar; fondo(true);
  $$('#capas [data-cerrar]').forEach(b => b.addEventListener('click', cerrarCapa));
  // Un toque afuera no cierra si hay algo escrito
  $('#capas .modal-fondo')?.addEventListener('click', e => { if (e.target.classList.contains('modal-fondo') && !algoEscrito()) cerrarCapa(); });
}
function cerrarCapa() {
  const f = $('#capas .modal-fondo'); if (!f) return;
  const al = alCerrarCapa; alCerrarCapa = null; al?.();
  f.remove(); fondo(false);
  const { el, sel } = antesDeCapa || {};
  (el?.isConnected ? el : sel && $(sel))?.focus?.({ preventScroll: true });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarCapa(); });
function confirmar(titulo, texto, boton, si) {
  abrirCapa(`<div class="modal-fondo"><div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="cf-t"><div class="modal__cabeza"><h2 id="cf-t">${esc(titulo)}</h2></div><div class="modal__cuerpo"><p>${esc(texto)}</p></div><div class="modal__pie"><button class="btn btn-2" data-cerrar>Cancelar</button><button class="btn btn-1" id="cf-si">${esc(boton)}</button></div></div></div>`);
  $('#cf-si').addEventListener('click', () => { cerrarCapa(); si(); });
  $('#cf-si').focus();
}
let avisoT;
function aviso(texto, accion, alTocar) {
  $('#capas .aviso-flotante')?.remove();
  clearTimeout(avisoT);
  const d = document.createElement('div');
  d.className = 'aviso-flotante'; d.setAttribute('role', 'status');
  d.innerHTML = `${ic(/^(Falta|No |Solo )/.test(texto) ? 'alerta' : 'visto')}<span>${conMontos(texto)}</span>${accion ? `<button class="btn-ico" style="width:auto;height:auto;padding:0 var(--space-2);color:inherit;text-decoration:underline">${esc(accion)}</button>` : ''}`;
  if (accion) d.querySelector('button').addEventListener('click', () => { d.remove(); alTocar(); });
  $('#capas').appendChild(d);
  avisoT = setTimeout(() => d.remove(), accion ? 8000 : 3500);
}

/* ---------- La franja de la maqueta ---------- */
function arrancar() {
  try { S = JSON.parse(localStorage.getItem(LLAVE)); } catch { S = null; }
  if (!S || !D.rubros[S?.rubro]) { S = null; cargarEjemplo('ropa'); }
  const sel = $('#prueba-rubro');
  sel.innerHTML = rubrosEnOrden().map(([k, r]) => `<option value="${k}">Ejemplo: ${esc(r.nombre)}${D.masAdelante.rubros.includes(k) ? ' (llega después)' : ''}</option>`).join('') + '<option value="cuaderno">Ejemplo: solo ventas y gastos</option>';
  sel.addEventListener('change', () => {
    if (sel.value === 'cuaderno') { cargarCuaderno(); ir('#dia'); return; }
    cargarEjemplo(sel.value); filtro = { categoria: null, vista: null, q: '', orden: 'vendido' }; listaEstado = null; ir('#productos'); });
  $$('[data-vista]').forEach(b => b.addEventListener('click', () => { S.vista = b.dataset.vista; guardar(); render(); }));
  $('#prueba-tema').addEventListener('click', () => { S.tema = S.tema === 'claro' ? 'oscuro' : 'claro'; guardar(); render(); });
  $('#prueba-registro').addEventListener('click', () => ir('#registro'));
  $('#prueba-cero').addEventListener('click', () => { registroRubro = null; ir('#registro'); });
  document.addEventListener('click', e => { const b = e.target.closest('#app [data-rapido]'); if (b && !b.closest('#lista-cuerpo')) abrirRapido(b.dataset.con); });
  render();
}
arrancar();
