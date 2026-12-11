/* Coddvisor, maqueta del plan Básico sin RUC: los datos.
   Archivo común (PLAN.md, «El contrato»): no se cambia dentro de la rama de un
   módulo. Todo lo que puede variar por negocio, plan o régimen es un dato de
   aquí; las pantallas lo leen con C.tiene() y C.regla(), nunca por su nombre.
   Montos en céntimos enteros; fechas en milisegundos. El negocio es inventado. */

(function () {
  'use strict';

  const D = {};

  // El negocio de ejemplo. Su régimen prende o apaga funciones (PLAN.md, punto 1).
  D.negocio = {
    nombre: 'Bodega Mery',
    plan: 'basico',
    regimen: 'sin-ruc',
  };

  // Qué trae cada plan. El programa pregunta C.tiene('funcion'), nunca el plan.
  D.planes = {
    basico: {
      nombre: 'Básico',
      funciones: ['vender', 'historial', 'caja', 'gastos', 'productos', 'reportes', 'ajustes'],
    },
  };

  // Qué apaga o prende cada régimen dentro del plan. Propuesta: un solo plan
  // Básico y el régimen como dato del negocio (PLAN.md, punto 1).
  D.regimenes = {
    'sin-ruc': { nombre: 'Sin RUC', apaga: ['comprobante', 'stock'], prende: [] },
    'nuevo-rus': { nombre: 'Nuevo RUS', apaga: ['stock'], prende: ['boleta-talonario'] },
    'con-ruc': { nombre: 'Con RUC', apaga: ['stock'], prende: ['comprobante'] },
  };

  // Medios de cobro y de pago, como datos (RF-CAJ-01). Solo lo que cae en la
  // caja suma al efectivo esperado.
  D.medios = [
    { id: 'efectivo', nombre: 'Efectivo', caeEnCaja: true, icono: 'banknote' },
    { id: 'yape', nombre: 'Yape', caeEnCaja: false, icono: 'smartphone' },
    { id: 'plin', nombre: 'Plin', caeEnCaja: false, icono: 'smartphone' },
    { id: 'transferencia', nombre: 'Transferencia', caeEnCaja: false, icono: 'landmark' },
  ];

  // Las reglas del negocio y su valor de fábrica (RF-REG-01). Cada cambio es
  // una fila nueva en la colección «reglas»; rige la última.
  D.reglasDeFabrica = {
    'llevar-caja': { valor: true, nombre: 'Llevar la caja', propuesta: true },
    'tolerancia-caja': { valor: 50, nombre: 'Diferencia que se acepta al cerrar la caja, en efectivo' },
  };

  // El menú. Una pantalla nueva es una fila más. «funcion» la pide al plan;
  // «regla» la esconde si la regla está apagada (RF-CAJ-07).
  D.menu = [
    { ruta: '#vender', nombre: 'Vender', icono: 'shopping-cart', funcion: 'vender', celular: true },
    { ruta: '#ventas', nombre: 'Ventas', icono: 'receipt', funcion: 'historial', celular: true },
    { ruta: '#caja', nombre: 'Caja', icono: 'wallet', funcion: 'caja', regla: 'llevar-caja', celular: true },
    { ruta: '#gastos', nombre: 'Gastos y compras', corto: 'Gastos', icono: 'shopping-bag', funcion: 'gastos', celular: true },
    { ruta: '#productos', nombre: 'Productos', icono: 'package', funcion: 'productos' },
    { ruta: '#reportes', nombre: 'Reportes', icono: 'chart', funcion: 'reportes' },
    { ruta: '#ajustes', nombre: 'Ajustes', icono: 'settings', funcion: 'ajustes' },
  ];

  // Quién escribe cada colección (PLAN.md, «Cada colección tiene un solo dueño
  // que escribe»). nucleo.js avisa en la consola si otro archivo la escribe.
  D.duenos = {
    productos: ['productos.js'],
    ventas: ['pdv.js', 'ventas.js'],
    turnos: ['caja.js'],
    movimientos: ['caja.js'],
    gastos: ['gastos.js'],
    reglas: ['ajustes.js'],
  };

  D.categoriasProducto = ['Abarrotes', 'Bebidas', 'Lácteos', 'Panadería', 'Golosinas', 'Limpieza'];

  // Las categorías de lo que se paga, por tipo. Propuesta.
  D.categoriasGasto = {
    compra: ['Mercadería', 'Bebidas', 'Pan', 'Otros productos'],
    gasto: ['Luz', 'Agua', 'Alquiler', 'Bolsas y envases', 'Movilidad', 'Internet y teléfono', 'Otros'],
  };

  // Motivos que se sugieren al anotar una entrada o salida de la caja.
  D.motivosCaja = {
    entrada: ['Sencillo para el vuelto', 'Dinero de la casa', 'Otro'],
    salida: ['Retiro del dueño', 'Movilidad', 'Depósito al banco', 'Otro'],
  };

  // ---------- Datos de ejemplo: 30 días de la Bodega Mery ----------

  const PRODUCTOS = [
    ['Arroz extra 1 kg', 450, 380, 'Abarrotes', '7750000000011'],
    ['Azúcar rubia 1 kg', 420, 350, 'Abarrotes', '7750000000028'],
    ['Aceite vegetal 1 L', 1050, 890, 'Abarrotes', '7750000000035'],
    ['Fideo spaghetti 500 g', 320, 250, 'Abarrotes', null],
    ['Atún en lata', 650, 520, 'Abarrotes', '7750000000059'],
    ['Huevos, por unidad', 60, 45, 'Abarrotes', null],
    ['Sal de mesa 1 kg', 150, 100, 'Abarrotes', null],
    ['Gaseosa 500 ml', 250, 180, 'Bebidas', '7750000000097'],
    ['Gaseosa 3 L', 1100, 880, 'Bebidas', '7750000000103'],
    ['Agua sin gas 625 ml', 150, 90, 'Bebidas', '7750000000110'],
    ['Cerveza 620 ml', 750, 600, 'Bebidas', null],
    ['Jugo en caja 1 L', 450, 340, 'Bebidas', null],
    ['Leche evaporada', 420, 350, 'Lácteos', '7750000000141'],
    ['Yogur 1 L', 750, 590, 'Lácteos', null],
    ['Queso fresco, por cuarto', 600, null, 'Lácteos', null],
    ['Pan francés, por unidad', 30, 20, 'Panadería', null],
    ['Pan de yema, por unidad', 40, 25, 'Panadería', null],
    ['Keke de vainilla', 350, null, 'Panadería', null],
    ['Galletas de soda', 100, 70, 'Golosinas', '7750000000202'],
    ['Chocolate en barra', 200, 140, 'Golosinas', '7750000000219'],
    ['Caramelos, por unidad', 10, 5, 'Golosinas', null],
    ['Detergente 500 g', 650, 520, 'Limpieza', '7750000000233'],
    ['Lejía 1 L', 350, 260, 'Limpieza', null],
    ['Papel higiénico, 4 rollos', 600, 480, 'Limpieza', '7750000000257'],
  ];

  const PROVEEDORES = ['Distribuidora Los Andes', 'Panadería del barrio', 'Mayorista San Pedro', 'Bebidas del Norte'];

  // Un azar con semilla: los datos de ejemplo salen iguales cada vez.
  function azar(semilla) {
    let a = semilla >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  D.ejemplo = function (ahora) {
    const r = azar(20261211);
    const entre = (a, b) => a + Math.floor(r() * (b - a + 1));
    const elegir = (lista) => lista[Math.floor(r() * lista.length)];
    const HORA = 3600000;
    const DIA = 24 * HORA;
    const hoy = new Date(ahora);
    hoy.setHours(0, 0, 0, 0);
    const inicioHoy = hoy.getTime();

    const datos = { productos: [], ventas: [], turnos: [], movimientos: [], gastos: [], reglas: [] };
    const id = { productos: 0, ventas: 0, turnos: 0, movimientos: 0, gastos: 0, reglas: 0 };
    const nuevo = (col) => `${col.slice(0, 3)}-${++id[col]}`;

    for (const [nombre, precio, costo, categoria, codigo] of PRODUCTOS) {
      datos.productos.push({ id: nuevo('productos'), nombre, precio, costo, categoria, codigo, estado: 'activo' });
    }
    // Uno desactivado, para ver cómo se muestra.
    datos.productos.push({ id: nuevo('productos'), nombre: 'Panetón 900 g', precio: 2200, costo: 1700, categoria: 'Panadería', codigo: null, estado: 'inactivo' });

    const inicio = inicioHoy - 30 * DIA;
    for (const [regla, def] of Object.entries(D.reglasDeFabrica)) {
      datos.reglas.push({ id: nuevo('reglas'), regla, valor: def.valor, desde: inicio, estado: 'activo' });
    }

    const vendibles = datos.productos.filter((p) => p.estado === 'activo');
    const medioAlAzar = () => {
      const x = r();
      if (x < 0.6) return 'efectivo';
      if (x < 0.88) return 'yape';
      if (x < 0.95) return 'plin';
      return 'transferencia';
    };
    let numero = 0;

    for (let d = 29; d >= 0; d--) {
      const dia = inicioHoy - d * DIA;
      const esHoy = d === 0;
      let abre = dia + 7 * HORA + entre(0, 20) * 60000;
      if (esHoy && abre > ahora - HORA) abre = Math.max(dia + 60000, ahora - 3 * HORA);
      const cierra = dia + 21 * HORA + entre(0, 40) * 60000;
      const fin = esHoy ? ahora - 5 * 60000 : cierra;
      const turno = { id: nuevo('turnos'), abierto: abre, fondo: 10000, cerrado: null, contado: null, situacion: 'abierta', explicacion: null, estado: 'activo' };
      datos.turnos.push(turno);

      // Ventas del día.
      const cuantas = esHoy ? Math.max(3, Math.floor(((fin - abre) / (14 * HORA)) * 26)) : entre(18, 34);
      const horas = [];
      for (let i = 0; i < cuantas; i++) horas.push(abre + Math.floor(r() * (fin - abre)));
      horas.sort((a, b) => a - b);
      for (const fecha of horas) {
        const lineas = [];
        const n = entre(1, 4);
        for (let i = 0; i < n; i++) {
          const p = elegir(vendibles);
          if (lineas.some((l) => l.producto === p.id)) continue;
          const cantidad = p.precio < 100 ? entre(2, 10) : entre(1, 3);
          lineas.push({ producto: p.id, nombre: p.nombre, cantidad, precio: p.precio });
        }
        const total = lineas.reduce((s, l) => s + l.cantidad * l.precio, 0);
        const medio = medioAlAzar();
        let recibido = total;
        if (medio === 'efectivo') {
          const billetes = [total, Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000, Math.ceil(total / 2000) * 2000, 5000];
          recibido = elegir(billetes.filter((b) => b >= total));
        }
        const anula = r() < 0.015;
        datos.ventas.push({
          id: nuevo('ventas'), numero: ++numero, fecha, turno: turno.id, lineas, total,
          cobros: [{ medio, monto: total }], recibido, vuelto: recibido - total,
          situacion: anula ? 'anulada' : 'cobrada',
          anulada: anula ? { fecha: fecha + 10 * 60000, motivo: 'Se marcó dos veces' } : null,
          estado: 'activo',
        });
      }

      // Entradas y salidas de la caja.
      if (r() < 0.25) {
        datos.movimientos.push({ id: nuevo('movimientos'), turno: turno.id, fecha: abre + 20 * 60000, tipo: 'entrada', monto: 2000, motivo: 'Sencillo para el vuelto', estado: 'activo' });
      }
      if (r() < 0.3) {
        datos.movimientos.push({ id: nuevo('movimientos'), turno: turno.id, fecha: abre + 5 * HORA, tipo: 'salida', monto: entre(3, 8) * 100, motivo: 'Movilidad', estado: 'activo' });
      }
      if (!esHoy && r() < 0.4) {
        datos.movimientos.push({ id: nuevo('movimientos'), turno: turno.id, fecha: cierra - 30 * 60000, tipo: 'salida', monto: entre(10, 25) * 1000, motivo: 'Retiro del dueño', estado: 'activo' });
      }

      // Compras y gastos del día.
      if (d % 3 === 1 || (esHoy && r() < 0.5)) {
        const deCaja = r() < 0.6;
        datos.gastos.push({
          id: nuevo('gastos'), fecha: abre + entre(1, 4) * HORA, tipo: 'compra', categoria: 'Mercadería',
          proveedor: elegir(PROVEEDORES), detalle: 'Reposición de abarrotes y bebidas', monto: entre(80, 400) * 100,
          medio: deCaja ? 'efectivo' : elegir(['yape', 'transferencia']), turno: deCaja ? turno.id : null,
          situacion: 'registrado', anulado: null, estado: 'activo',
        });
      }
      if (r() < 0.5) {
        datos.gastos.push({
          id: nuevo('gastos'), fecha: abre + 30 * 60000, tipo: 'compra', categoria: 'Pan',
          proveedor: 'Panadería del barrio', detalle: 'Pan del día', monto: entre(25, 45) * 100,
          medio: 'efectivo', turno: turno.id, situacion: 'registrado', anulado: null, estado: 'activo',
        });
      }
      if (d === 25) {
        datos.gastos.push({ id: nuevo('gastos'), fecha: abre + 2 * HORA, tipo: 'gasto', categoria: 'Alquiler', proveedor: 'Dueño del local', detalle: 'Alquiler del mes', monto: 80000, medio: 'transferencia', turno: null, situacion: 'registrado', anulado: null, estado: 'activo' });
      }
      if (d === 4) {
        datos.gastos.push({ id: nuevo('gastos'), fecha: abre + 3 * HORA, tipo: 'gasto', categoria: 'Luz', proveedor: '', detalle: 'Recibo de luz', monto: 14550, medio: 'yape', turno: null, situacion: 'registrado', anulado: null, estado: 'activo' });
      }
      if (d === 12) {
        datos.gastos.push({ id: nuevo('gastos'), fecha: abre + 3 * HORA, tipo: 'gasto', categoria: 'Bolsas y envases', proveedor: 'Mayorista San Pedro', detalle: 'Bolsas chicas, un millar', monto: 1800, medio: 'efectivo', turno: turno.id, situacion: 'registrado', anulado: null, estado: 'activo' });
      }
      if (d === 8) {
        datos.gastos.push({ id: nuevo('gastos'), fecha: abre + 4 * HORA, tipo: 'gasto', categoria: 'Agua', proveedor: '', detalle: 'Recibo de agua', monto: 4320, medio: 'yape', turno: null, situacion: 'anulado', anulado: { fecha: abre + 5 * HORA, motivo: 'Lo anoté dos veces' }, estado: 'activo' });
      }

      // Hoy solo trae lo que ya pasó, y nunca saca de la caja más de lo que hay.
      if (esHoy) {
        datos.gastos = datos.gastos.filter((g) => g.fecha <= fin);
        datos.movimientos = datos.movimientos.filter((m) => m.fecha <= fin);
        for (const g of datos.gastos.filter((x) => x.turno === turno.id).sort((x, y) => y.monto - x.monto)) {
          if (esperadoDe(datos, turno.id).efectivo >= 2000) break;
          g.turno = null;
          g.medio = 'yape';
        }
      }

      // El cierre: lo contado casi siempre cuadra.
      if (!esHoy) {
        turno.cerrado = cierra;
        turno.situacion = 'cerrada';
        const esperado = esperadoDe(datos, turno.id);
        const x = r();
        let diferencia = 0;
        if (x < 0.15) diferencia = -entre(1, 4) * 10;
        else if (x < 0.25) diferencia = entre(1, 3) * 10;
        else if (x < 0.29) diferencia = -500;
        turno.contado = { efectivo: esperado.efectivo + diferencia };
        for (const m of D.medios) if (!m.caeEnCaja) turno.contado[m.id] = esperado.porMedio[m.id] || 0;
        if (diferencia === -500) turno.explicacion = 'Di vuelto de más a un cliente';
      }
    }
    return datos;
  };

  // Lo esperado de un turno, para el cierre de los datos de ejemplo.
  // nucleo.js tiene la misma cuenta en C.esperadoEnCaja.
  function esperadoDe(datos, turnoId) {
    const t = datos.turnos.find((x) => x.id === turnoId);
    const porMedio = {};
    let efectivo = t.fondo;
    for (const v of datos.ventas) {
      if (v.turno !== turnoId || v.situacion !== 'cobrada') continue;
      for (const c of v.cobros) {
        porMedio[c.medio] = (porMedio[c.medio] || 0) + c.monto;
        if (c.medio === 'efectivo') efectivo += c.monto;
      }
    }
    for (const m of datos.movimientos) if (m.turno === turnoId) efectivo += m.tipo === 'entrada' ? m.monto : -m.monto;
    for (const g of datos.gastos) if (g.turno === turnoId && g.situacion === 'registrado') efectivo -= g.monto;
    return { efectivo, porMedio };
  }

  window.D = D;
})();
