/* Coddvisor, maqueta del plan Básico sin RUC: los datos.
   Archivo común (PLAN.md, «El contrato»): no se cambia dentro de la rama de un
   módulo. Todo lo que puede variar por negocio, país, plan o régimen es un dato
   de aquí; las pantallas lo leen con C.tiene() y C.regla(), nunca por su nombre.
   Montos en céntimos enteros; fechas en milisegundos. El negocio, las personas
   y los proveedores son inventados.

   D.ejemplo(hoyMs) arma los 60 días de ejemplo contados desde hoy. Es pura y
   determinista: un azar con semilla fija por fecha, nunca Math.random ni la
   hora de la computadora, y los días se cuentan en la zona del país. */

(function () {
  'use strict';

  const D = {};

  // El negocio de ejemplo. Su régimen prende o apaga funciones (PLAN.md, punto 1).
  // «persona» es quien atiende: va en «por» de cada fila.
  D.negocio = {
    nombre: 'Bodega Mery',
    pais: 'PE',
    plan: 'basico',
    regimen: 'sin-ruc',
    persona: 'p1',
  };
  D.personas = [{ id: 'p1', nombre: 'Mery' }];

  // Lo que cambia con el país. inicioSemana: 0 es domingo, 1 es lunes. fecha: cómo se
  // escribe una fecha (EX-19); en «forma», dd es el día y mm el mes en dos cifras, y
  // aaaa el año en cuatro; hoy y ayer se dicen con su palabra. billetes: los billetes y
  // monedas en céntimos, de mayor a menor, para proponer montos redondos al cobrar en
  // efectivo. toleranciaCaja: la diferencia que se acepta de fábrica al cerrar la caja,
  // en céntimos de la moneda del país; el dueño la cambia en Ajustes. hora.frase: cómo se
  // dice una hora dentro de una frase (C.horaFrase), según la regla de plural del idioma
  // para el número de la hora (Intl.PluralRules): «one» para la 1, «other» para las demás.
  // fecha.rango: cómo se dice un rango de días dentro de una frase (C.frasesDelPeriodo, el período «Fechas»). Cada
  // día lleva su palabra delante: con una fecha, con artículo («del 01/12/2026 al 08/12/2026», «el 05/12/2026»); con
  // la palabra de hoy o de ayer, sin él y en minúscula («del 01/12/2026 a hoy», «hoy», «ayer»). En un rango, solo
  // Hasta en hoy lleva su palabra; ayer, solo un día suelto. varios junta los dos días; diaDe es un solo día después
  // de un nombre («Pagos del 05/12/2026», «Ventas de hoy»). Con espacios duros: la palabra corta nunca queda sola al
  // final del renglón.
  D.paises = {
    PE: {
      nombre: 'Perú', moneda: 'PEN', idioma: 'es-PE', zona: 'America/Lima', inicioSemana: 1,
      fecha: {
        forma: 'dd/mm/aaaa', hoy: 'Hoy', ayer: 'Ayer',
        rango: {
          varios: '{desde} {hasta}',
          // Lo que dice el campo de «Fechas»: los dos días en cifras, también hoy (01/12/2026 - 11/12/2026)
          campo: '{desde} - {hasta}',
          fecha: { desde: 'del\u00a0{fecha}', hasta: 'al\u00a0{fecha}', dia: 'el\u00a0{fecha}', diaDe: 'del\u00a0{fecha}' },
          palabra: { hasta: 'a\u00a0{fecha}', dia: '{fecha}', diaDe: 'de\u00a0{fecha}' },
        },
      },
      hora: { frase: { one: 'a\u00a0la\u00a0{hora}', other: 'a\u00a0las\u00a0{hora}' } }, // con espacios duros: «a las 8:00 a. m.» nunca se parte
      toleranciaCaja: 50,
      billetes: [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10],
    },
  };

  // Qué trae cada plan. El programa pregunta C.tiene('funcion'), nunca el plan.
  // «entregar»: imprimir, compartir o enviar algo al cliente.
  D.planes = {
    basico: {
      nombre: 'Básico',
      funciones: ['inicio', 'vender', 'historial', 'reportes', 'caja', 'gastos', 'productos', 'ajustes', 'stock', 'entregar'],
    },
  };

  // Qué apaga o prende cada régimen dentro del plan. Propuesta: un solo plan
  // Básico y el régimen como dato del negocio (PLAN.md, punto 1). El Nuevo RUS y
  // el negocio con RUC todavía no se usan («Lo que sigue» en PLAN.md).
  D.regimenes = {
    'sin-ruc': { nombre: 'Sin RUC', apaga: ['stock', 'entregar', 'comprobante'], prende: [] },
    'nuevo-rus': { nombre: 'Nuevo RUS', apaga: ['stock'], prende: ['boleta-talonario'] },
    'con-ruc': { nombre: 'Con RUC', apaga: ['stock'], prende: ['comprobante'] },
  };

  // Los medios de cobro de fábrica: la semilla de la colección «medios», en los
  // datos de ejemplo y al empezar de cero; después los configura el dueño en
  // Ajustes (RF-CAJ-01, RF-VEN-05). caeEn: 'caja', 'cuenta' o 'aplicativo'.
  // seApaga: false solo en el efectivo, que siempre está. Lo que cae en la caja
  // y el vuelto se preguntan por caeEn, nunca por el id. La transferencia o la
  // tarjeta las agrega el dueño. Propuesta: Yape y Plin caen en la cuenta.
  D.mediosDeFabrica = [
    { id: 'efectivo', nombre: 'Efectivo', caeEn: 'caja', seApaga: false, orden: 1, por: D.negocio.persona, estado: 'activo' },
    { id: 'yape', nombre: 'Yape', caeEn: 'cuenta', seApaga: true, orden: 2, por: D.negocio.persona, estado: 'activo' },
    { id: 'plin', nombre: 'Plin', caeEn: 'cuenta', seApaga: true, orden: 3, por: D.negocio.persona, estado: 'activo' },
  ];

  // D.medios queda solo por compatibilidad con los módulos de B (caja.js y gastos.js
  // lo leen), con la forma de antes y armado desde D.mediosDeFabrica. Lo nuevo lee
  // C.medios() y C.medio(id), que salen de la colección «medios»: un medio que el
  // dueño agregue o apague en Ajustes no cambia esta lista.
  // El ícono de un medio sale de dónde cae (caeEn), también para uno que agregue el
  // dueño: el billete en la caja, el celular en la cuenta o en el aplicativo. No se
  // guarda en la colección «medios»: lo da C.medio(id).icono o C.iconoDelMedio(id).
  D.iconosDeMedio = { caja: 'banknote', cuenta: 'smartphone', aplicativo: 'smartphone' };
  // El tono del ícono de un medio en su mosaico, también de dónde cae: verde el efectivo de la caja, índigo lo
  // que cae en una cuenta o un aplicativo. Lo da C.tonoDelMedio(id). Los tonos son los de .icono-mosaico--<tono>.
  D.tonosDeMedio = { caja: 'entra', cuenta: 'cuenta', aplicativo: 'cuenta' };
  const ICONO_DEL_MEDIO = D.iconosDeMedio;
  D.medios = D.mediosDeFabrica.map((m) => ({ id: m.id, nombre: m.nombre, caeEnCaja: m.caeEn === 'caja', icono: ICONO_DEL_MEDIO[m.caeEn] }));

  // Las reglas del negocio y su valor de fábrica (RF-REG-01). Cada cambio es
  // una fila nueva en la colección «reglas»; rige la última. La tolerancia de la
  // caja depende de la moneda: sale del país del negocio. La caja viene prendida de
  // fábrica (RF-CAJ-07).
  D.reglasDeFabrica = {
    'llevar-caja': { valor: true, nombre: 'Llevar la caja' },
    'tolerancia-caja': { valor: D.paises[D.negocio.pais].toleranciaCaja, nombre: 'Diferencia que se acepta al cerrar la caja, en efectivo' },
  };

  // Cuántas filas lleva cada página de una tabla larga (C.paginas, la barra de páginas de la base). Es la tanda que
  // dibujaba el Historial. Propuesta: la misma en todas las tablas; ninguna pantalla escribe su propio número.
  // (Cambio del 11-dic-2026, pedido de la persona: «hay que hacer paginados en las tablas».)
  D.filasPorPagina = 50;

  /* Los períodos que se eligen arriba de una lista (C.elegirPeriodo), con el mismo nombre y en el mismo orden en todas
     las pantallas: cada pantalla dice cuáles usa y la base calcula el rango (C.rangoDelPeriodo). nombre: lo que dice su
     píldora. inicio: desde cuándo cuenta, hasta el final de hoy: 'dia' (las 00:00 de hoy), 'semana' (el primer día de
     la semana del país, inicioSemana en D.paises) o 'mes' (el día 1); sin inicio, todo. frase y fraseDe: cómo se dice
     dentro de una frase, «Lo cobrado esta semana», «Pagos de esta semana» (C.frasesDelPeriodo), con un espacio duro
     tras «de», que nunca queda sola al final del renglón. trae: con qué días empiezan Desde y Hasta al elegir «Fechas»
     después de este período (C.fechasDelPeriodo), si no son los de su inicio. elige: la persona elige Desde y Hasta
     en un solo campo que abre los dos calendarios, con los títulos de «campos». (Pedido de la persona del 11-dic-2026: «Estos
     no deben ser los únicos filtros, sino que también debe existir uno personalizado donde aparecen 2 calendarios, uno
     desde y otro hasta». Antes, el Historial, Gastos y compras y Reportes tenían cada uno su lista.) */
  D.periodos = [
    // Hoy: de las 00:00 de hoy al final del día
    { id: 'hoy', nombre: 'Hoy', inicio: 'dia', frase: 'hoy', fraseDe: 'de\u00a0hoy' },
    // Semana: desde el primer día de la semana del país
    { id: 'semana', nombre: 'Semana', inicio: 'semana', frase: 'esta semana', fraseDe: 'de\u00a0esta semana' },
    // Mes: desde el día 1 del mes
    { id: 'mes', nombre: 'Mes', inicio: 'mes', frase: 'este mes', fraseDe: 'de\u00a0este mes' },
    // Todo: sin límite; cada pantalla dice si lo nombra («en total») o no. Al pasar a Fechas, trae el mes
    { id: 'todo', nombre: 'Todo', inicio: null, frase: null, fraseDe: null, trae: 'mes' },
    // Fechas: Desde y Hasta, en días enteros. Se llama así y no «Personalizado», que no entra en una fila de cinco
    // píldoras a 375 px; si se prefiere otro nombre, se cambia aquí. Al abrirse sin otro período, trae el mes
    // campos: el título de cada calendario. textos: el botón que los cierra, lo que oye el lector de pantalla en
    // las flechas del mes y antes del rango del campo. (Pedido de la persona del 11-dic-2026: un solo campo, «01/12/2026 - 11/12/2026», que al
    // tocarlo abre los dos calendarios a la vez.)
    {
      id: 'fechas', nombre: 'Fechas', elige: true, trae: 'mes',
      campos: { desde: 'Desde', hasta: 'Hasta' },
      // oye: lo que el lector de pantalla dice antes del rango del campo, con el nombre de la píldora en {periodo}
      // lado: la píldora Desde o Hasta cuando va un solo calendario («Desde 01/12/2026»); lados: el nombre de ese grupo
      textos: { listo: 'Listo', mesAntes: 'Mes anterior', mesDespues: 'Mes siguiente', oye: '{periodo}: ', lado: '{campo} {fecha}', lados: 'Qué fecha cambia' },
    },
  ];

  // Cuántos días cuenta lo vendido de cada producto en Productos («Vendió en 30 días»), hoy incluido. Propuesta: el
  // mismo largo que «Lo que más vende» del Punto de venta (D.puntoDeVenta.diasMasVendido), pero aparte: uno es para
  // elegir qué vender y el otro, para ver cómo se vende. (Revisión independiente del 11-dic-2026, parte 2, B8: vivía
  // escrito en productos.js.)
  D.diasDeLoVendido = 30;

  // Cuánto muestra y propone el Punto de venta (pdv.js los lee cada vez que dibuja). Propuesta: los cinco valores son
  // de la maqueta y esperan su decisión en PLAN.md, «Lo que queda por decidir». (Revisión independiente del
  // 11-dic-2026, M4: vivían escritos en pdv.js.)
  D.puntoDeVenta = {
    // «Lo que más vende» cuenta las ventas de estos últimos días, hoy incluido
    diasMasVendido: 30,
    // Hasta cuántos productos muestra «Lo que más vende»
    cuantosMasVendido: 12,
    // Hasta cuántos productos muestra de una vez una búsqueda o una categoría; con más, dice cuántos hay y pide
    // escribir para encontrar el suyo
    topeEnPantalla: 40,
    // Cuántos montos redondos propone el cobro en efectivo, además de lo justo
    cuantosMontos: 3,
    // Hasta cuántos billetes iguales junta un monto redondo cuando los billetes solos no llegan (S/ 150 = tres de 50)
    piezasIguales: 3,
  };

  // El menú, en orden. Una pantalla nueva es una fila más. «funcion» la pide al
  // plan; «regla» la esconde si la regla está apagada (RF-CAJ-07). «celular»: va
  // en la barra de abajo del celular; las otras, en «Más». «pie»: va al pie del
  // menú, separada de los módulos. La barra de abajo usa el mismo «nombre», en
  // dos renglones si no cabe en uno: una pantalla tiene un solo nombre (EX-22).
  D.menu = [
    { ruta: '#inicio', nombre: 'Inicio', icono: 'house', funcion: 'inicio', celular: true },
    { ruta: '#vender', nombre: 'Punto de venta', icono: 'shopping-cart', funcion: 'vender', celular: true },
    { ruta: '#ventas', nombre: 'Historial de ventas', icono: 'receipt', funcion: 'historial', celular: true },
    { ruta: '#reportes', nombre: 'Reportes', icono: 'chart', funcion: 'reportes' },
    { ruta: '#caja', nombre: 'Caja', icono: 'wallet', funcion: 'caja', regla: 'llevar-caja', celular: true },
    { ruta: '#gastos', nombre: 'Gastos y compras', icono: 'shopping-bag', funcion: 'gastos', celular: true },
    { ruta: '#productos', nombre: 'Productos', icono: 'package', funcion: 'productos' },
    { ruta: '#ajustes', nombre: 'Ajustes', icono: 'settings', funcion: 'ajustes', pie: true },
  ];

  // Quién escribe cada colección (PLAN.md, «Cada colección tiene un solo dueño
  // que escribe»). nucleo.js avisa si otro archivo la escribe.
  D.duenos = {
    productos: ['productos.js'],
    ventas: ['pdv.js'],
    reversos: ['ventas.js'],
    turnos: ['caja.js'],
    movimientos: ['caja.js'],
    gastos: ['gastos.js'],
    reglas: ['ajustes.js'],
    medios: ['ajustes.js'],
  };

  D.categoriasProducto = ['Abarrotes', 'Bebidas', 'Lácteos', 'Panadería', 'Golosinas', 'Limpieza', 'Cuidado personal', 'Otros'];
  // El ícono de cada categoría, por rubro (iconos.js). D.categoriasProducto sigue siendo
  // una lista de nombres; el ícono lo da C.iconoDeCategoria(nombre), y una categoría sin
  // ícono (Otros, o una que agregue el dueño) lleva el de los productos.
  D.iconosDeCategoria = {
    Abarrotes: 'wheat', Bebidas: 'cup-soda', 'Lácteos': 'milk', 'Panadería': 'croissant',
    Golosinas: 'candy', Limpieza: 'spray-can', 'Cuidado personal': 'droplet',
  };
  // El tinte del cuadro de cada categoría en el Punto de venta, que hace de foto: un nombre de la lista cerrada
  // D.tintes, la de la propuesta de tokens al comienzo de estilo.css (clase .tinte--<nombre>). El tinte lo da
  // C.tinteDeCategoria(nombre); una categoría sin tinte (Otros, o una que agregue el dueño) va en gris. El orden está
  // pensado para la fila de categorías: dos vecinas quedan a 47 grados de tono o más (eran 58 hasta que «pino»,
  // «oliva» y «turquesa» se alejaron del verde y el amarillo de los estados, en la revisión del 11-dic-2026). En el sistema, cada categoría
  // guardará su tinte y el dueño lo elegirá de la lista. (La persona aprobó los tintes el 11-dic-2026.)
  D.tintes = ['oliva', 'hoja', 'pino', 'turquesa', 'azulino', 'lila', 'ciruela'];
  D.tintesDeCategoria = {
    Abarrotes: 'hoja', Bebidas: 'turquesa', 'Lácteos': 'azulino', 'Panadería': 'oliva',
    Golosinas: 'ciruela', Limpieza: 'pino', 'Cuidado personal': 'lila',
  };

  // Los tipos de lo que se paga, en un solo lugar: Gastos y compras, Reportes y la Caja toman de aquí su nombre, su
  // ícono y su tono, por C.tipoDeGasto(id). El id es el valor del campo «tipo» de la colección «gastos» (PLAN.md).
  // plural: el rótulo de su cifra en la franja. tono: el del mosaico (C.mosaico); la compra va sin tono (azul) y el
  // gasto en «sale» (amarillo, lo que sale). El ícono es decorativo: el nombre va siempre a su lado (EX-18).
  D.tiposDeGasto = [
    { id: 'compra', nombre: 'Compra', plural: 'Compras', icono: 'package', tono: null },
    { id: 'gasto', nombre: 'Gasto', plural: 'Gastos', icono: 'tag', tono: 'sale' },
  ];

  // Las categorías de lo que se paga, por tipo. Propuesta.
  D.categoriasGasto = {
    compra: ['Mercadería', 'Bebidas', 'Lácteos', 'Pan', 'Otros productos'],
    gasto: ['Luz', 'Agua', 'Alquiler', 'Bolsas y envases', 'Movilidad', 'Internet y teléfono', 'Otros'],
  };

  // Motivos que se sugieren al anotar una entrada o salida de la caja.
  D.motivosCaja = {
    entrada: ['Sencillo para el vuelto', 'Dinero de la casa', 'Otro'],
    salida: ['Para la casa', 'Movilidad', 'Depósito al banco', 'Otro'],
  };

  /* ---------- Datos de ejemplo: 60 días de la Bodega Mery ---------- */

  const SEMILLA = 'bodega-mery';
  const DIAS = 60; // hacia atrás, contando hoy
  const FONDO = 10000; // S/ 100 al abrir la caja
  const INACTIVOS_DESDE = -30; // los productos inactivos solo salen en ventas de antes
  const MARGEN_CAJA = 2000; // lo que queda como mínimo en la caja al pagar algo con ella

  // [nombre, precio, costo o null, categoría, código o null, cuánto se vende, [cantidad mínima, máxima], extra]
  // Los primeros 24 son los de siempre (pro-1 a pro-24): las pruebas los nombran. Ningún nombre lleva coma: en una
  // lista separada por comas parecería dos productos («Huevos por unidad», no «Huevos, por unidad»).
  // extra.inactivo: ya no se vende. extra.antes: precio y costo hasta ese día (las
  // ventas viejas los conservan). extra.manana: se lleva sobre todo temprano.
  const PRODUCTOS = [
    ['Arroz extra 1 kg', 450, 380, 'Abarrotes', '7750000000011', 6, [1, 2]],
    ['Azúcar rubia 1 kg', 420, 350, 'Abarrotes', '7750000000028', 5, [1, 2]],
    ['Aceite vegetal 1 L', 1050, 890, 'Abarrotes', '7750000000035', 4, [1, 1], { antes: { hasta: -20, precio: 990, costo: 840 } }],
    ['Fideo spaghetti 500 g', 320, 250, 'Abarrotes', null, 5, [1, 3]],
    ['Atún en lata', 650, 520, 'Abarrotes', '7750000000059', 4, [1, 2]],
    ['Huevos por unidad', 60, 45, 'Abarrotes', null, 9, [1, 10]],
    ['Sal de mesa 1 kg', 150, 100, 'Abarrotes', null, 2, [1, 1]],
    ['Gaseosa 500 ml', 250, 180, 'Bebidas', '7750000000097', 9, [1, 3]],
    ['Gaseosa 3 L', 1100, 880, 'Bebidas', '7750000000103', 3, [1, 1]],
    ['Agua sin gas 625 ml', 150, 90, 'Bebidas', '7750000000110', 7, [1, 3]],
    ['Cerveza 620 ml', 750, 600, 'Bebidas', null, 4, [1, 3]],
    ['Jugo en caja 1 L', 450, 340, 'Bebidas', null, 2, [1, 1]],
    ['Leche evaporada', 420, 350, 'Lácteos', '7750000000141', 8, [1, 3]],
    ['Yogur 1 L', 750, 590, 'Lácteos', null, 3, [1, 1]],
    ['Queso fresco por cuarto', 600, null, 'Lácteos', null, 3, [1, 2]],
    ['Pan francés por unidad', 30, 20, 'Panadería', null, 10, [3, 12], { manana: true }],
    ['Pan de yema por unidad', 40, 25, 'Panadería', null, 5, [2, 8]],
    ['Keke de vainilla', 350, null, 'Panadería', null, 2, [1, 1]],
    ['Galletas de soda', 100, 70, 'Golosinas', '7750000000202', 5, [1, 3]],
    ['Chocolate en barra', 200, 140, 'Golosinas', '7750000000219', 3, [1, 2]],
    ['Caramelos por unidad', 10, 5, 'Golosinas', null, 4, [2, 10]],
    ['Detergente 500 g', 650, 520, 'Limpieza', '7750000000233', 3, [1, 1]],
    ['Lejía 1 L', 350, 260, 'Limpieza', null, 3, [1, 1]],
    ['Papel higiénico 4 rollos', 600, 480, 'Limpieza', '7750000000257', 4, [1, 1]],
    ['Panetón 900 g', 2200, 1700, 'Panadería', null, 2, [1, 1], { inactivo: true }],
    ['Gaseosa 1.5 L', 650, 500, 'Bebidas', '7750000000267', 5, [1, 1]],
    ['Agua sin gas 2.5 L', 400, 300, 'Bebidas', '7750000000274', 3, [1, 2]],
    ['Leche fresca 1 L', 520, 430, 'Lácteos', '7750000000281', 3, [1, 2]],
    ['Leche chocolatada 1 L', 650, 520, 'Lácteos', '7750000000298', 2, [1, 1]],
    ['Pan de molde', 850, 700, 'Panadería', '7750000000304', 2, [1, 1]],
    ['Galletas de chocolate', 100, 70, 'Golosinas', '7750000000311', 7, [1, 3]],
    ['Papas fritas en bolsa chica', 150, 100, 'Golosinas', '7750000000328', 5, [1, 2]],
    ['Chifles en bolsa', 200, null, 'Golosinas', null, 2, [1, 2]],
    ['Lavavajillas en pasta 400 g', 450, 340, 'Limpieza', '7750000000335', 2, [1, 1]],
    ['Pasta dental 75 ml', 450, 340, 'Cuidado personal', '7750000000342', 2, [1, 1]],
    ['Jabón de tocador', 250, 180, 'Cuidado personal', '7750000000359', 2, [1, 2]],
    ['Champú en sobre', 100, null, 'Cuidado personal', null, 3, [1, 3]],
    ['Café instantáneo en sobre', 100, 70, 'Abarrotes', '7750000000366', 4, [1, 4]],
    ['Bolsa de hielo', 200, null, 'Otros', null, 2, [1, 2]],
    ['Fósforos en caja', 50, null, 'Otros', null, 2, [1, 2]],
    ['Pilas AA por par', 400, 280, 'Otros', '7750000000373', 1, [1, 1]],
    ['Gaseosa retornable 1 L', 350, 260, 'Bebidas', null, 4, [1, 2], { inactivo: true }],
  ];

  // Ventas por día de la semana (0 domingo ... 6 sábado), antes del azar: más los viernes y sábados
  const VENTAS_POR_DIA = [26, 22, 20, 22, 24, 33, 38];
  // Cuándo se vende: [desde el minuto, hasta el minuto, peso]
  const FRANJAS = [[7 * 60, 10 * 60, 30], [10 * 60, 15 * 60, 25], [15 * 60, 18 * 60, 15], [18 * 60, 21 * 60, 30]];
  const LINEAS = [[1, 34], [2, 28], [3, 18], [4, 12], [5, 8]];
  // Cómo se cobra: [id de un medio de fábrica, peso]. 'dos' es una parte en la caja
  // y el resto por un medio que no cae en ella.
  const COBROS = [['efectivo', 63], ['yape', 25], ['plin', 10], ['dos', 2]];
  // Con qué se paga en efectivo, de los billetes del país: de S/ 10 a S/ 100
  const PAGA_CON = { desde: 1000, hasta: 10000 };

  // Los domingos que no abrió, contados desde el más reciente antes de hoy
  const DOMINGOS_CERRADOS = [0, 3, 6];
  // Los cierres que no cuadraron: [días antes de hoy, diferencia en el efectivo contado, qué pasó]
  const DIFERENCIAS = [
    [-3, -150, 'Creo que di vuelto de más'],
    [-12, 50, null],
    [-26, -500, 'Di vuelto de más a un cliente'],
    [-41, 100, 'Un cliente no esperó su vuelto'],
  ];
  // Las ventas anuladas el mismo día: [días antes de hoy, motivo]
  const ANULADAS = [[-52, 'Se cobró dos veces'], [-37, 'El cliente ya no lo quiso'], [-9, 'Se marcó otro producto']];
  // La venta de un turno ya cerrado que se anula al día siguiente, en el turno de ese día
  const ANULADA_AL_DIA_SIGUIENTE = [-23, 'El producto estaba vencido'];
  // Si hoy ya hubo ventas, una se anula
  const ANULADA_HOY = 'Se anotó mal la cantidad';

  const PROVEEDORES = {
    andes: 'Distribuidora Los Andes',
    valle: 'Lácteos del Valle',
    sanJose: 'Panadería San José',
    norte: 'Bebidas del Norte',
    sanPedro: 'Mayorista San Pedro',
    local: 'Dueño del local',
  };

  // ---------- Un azar con semilla: los datos de ejemplo salen iguales cada vez ----------

  function semillaDe(texto) {
    let h = 2166136261;
    for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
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
  const entre = (r, min, max) => min + Math.floor(r() * (max - min + 1));
  function porPeso(r, pares) {
    const total = pares.reduce((s, p) => s + p[1], 0);
    let x = r() * total;
    for (const [valor, peso] of pares) { x -= peso; if (x < 0) return valor; }
    return pares[pares.length - 1][0];
  }
  const aDiez = (c) => Math.round(c / 10) * 10;
  const copia = (x) => JSON.parse(JSON.stringify(x));

  // ---------- Fechas en la zona del país, con Intl (nunca la de la computadora) ----------

  const formatos = {};
  function partes(ms, zona) {
    const f = formatos[zona] || (formatos[zona] = new Intl.DateTimeFormat('en-US', {
      timeZone: zona, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric',
    }));
    const p = {};
    for (const x of f.formatToParts(new Date(ms))) p[x.type] = x.value;
    return { a: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second };
  }
  // Cuánto se adelanta la zona a la hora universal en ese instante
  function desfase(ms, zona) {
    const p = partes(ms, zona);
    return Date.UTC(p.a, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000;
  }
  // El instante de una hora de reloj del país
  function enZona(a, m, d, h, mi, zona) {
    const reloj = Date.UTC(a, m - 1, d, h, mi);
    const t = reloj - desfase(reloj, zona);
    return reloj - desfase(t, zona);
  }

  // ---------- D.ejemplo ----------

  D.ejemplo = function (hoyMs) {
    const pais = D.paises[D.negocio.pais];
    const zona = pais.zona;
    const quien = D.negocio.persona;
    const medios = copia(D.mediosDeFabrica);
    const deCaja = medios.filter((m) => m.caeEn === 'caja');
    const idCaja = deCaja[0].id;
    const caeEnCaja = (id) => deCaja.some((m) => m.id === id);
    const fueraDeCaja = medios.filter((m) => m.caeEn !== 'caja').map((m) => m.id);
    /* El mes como va en medio de una frase, «Recibo de luz de noviembre»: con el día, el idioma lo da en la forma de la
       frase (en minúscula en español); solo, lo da como título («Noviembre») */
    const conDia = new Intl.DateTimeFormat(pais.idioma, { day: 'numeric', month: 'long', timeZone: 'UTC' });
    const mesEnFrase = (fecha) => conDia.formatToParts(fecha).find((x) => x.type === 'month').value;
    const billetes = pais.billetes.filter((b) => b >= PAGA_CON.desde && b <= PAGA_CON.hasta).sort((x, y) => x - y);

    const cuenta = {};
    const nuevoId = (col) => `${col.slice(0, 3)}-${(cuenta[col] = (cuenta[col] || 0) + 1)}`;

    const catalogo = PRODUCTOS.map(([nombre, precio, costo, categoria, codigo, peso, cantidad, extra = {}]) => ({
      fila: { id: nuevoId('productos'), nombre, precio, costo, categoria, codigo, estado: extra.inactivo ? 'inactivo' : 'activo' },
      peso, cantidad, extra,
    }));
    const productos = catalogo.map((p) => p.fila);
    const ventas = [];
    const reversos = [];
    const turnos = [];
    const movimientos = [];
    const gastos = [];

    // Los días, del más viejo a hoy, en el calendario del país
    const hoy = partes(hoyMs, zona);
    const dias = [];
    for (let k = -(DIAS - 1); k <= 0; k++) {
      const f = new Date(Date.UTC(hoy.a, hoy.m - 1, hoy.d + k));
      const g = new Date(Date.UTC(hoy.a, hoy.m - 1, hoy.d + k + 1));
      const dia = { k, a: f.getUTCFullYear(), m: f.getUTCMonth() + 1, d: f.getUTCDate(), semana: f.getUTCDay(), serie: Math.round(f.getTime() / 864e5) };
      dia.inicio = enZona(dia.a, dia.m, dia.d, 0, 0, zona);
      dia.fin = enZona(g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate(), 0, 0, zona);
      dias.push(dia);
    }
    const diaDe = (k) => dias[k + DIAS - 1];
    // El instante de un minuto del día, con sus segundos, en la zona del país
    function momento(dia, minutos, segundos = 0) {
      const base = dia.fin - dia.inicio === 864e5 ? dia.inicio + minutos * 6e4
        : enZona(dia.a, dia.m, dia.d, Math.floor(minutos / 60), minutos % 60, zona);
      return base + segundos * 1000;
    }

    // Los domingos sin abrir, los cierres con diferencia y las ventas anuladas
    const domingos = dias.filter((d) => d.semana === 0 && d.k < 0).reverse();
    for (const i of DOMINGOS_CERRADOS) if (domingos[i]) domingos[i].cerrado = true;
    function abiertoDesde(k, usados = {}) {
      for (let j = k; j > -DIAS; j--) if (!diaDe(j).cerrado && !usados[j]) return j;
      return null;
    }
    const usados = {};
    for (const [k, diferencia, explicacion] of DIFERENCIAS) {
      const j = abiertoDesde(k, usados);
      if (j !== null) { usados[j] = true; Object.assign(diaDe(j), { diferencia, explicacion }); }
    }
    for (const [k, motivo] of ANULADAS) {
      const j = abiertoDesde(k);
      if (j !== null) diaDe(j).anular = motivo;
    }
    for (let k = ANULADA_AL_DIA_SIGUIENTE[0]; k > -DIAS; k--) {
      if (!diaDe(k).cerrado && !diaDe(k + 1).cerrado && !diaDe(k).anular && !diaDe(k + 1).anular) {
        diaDe(k).anularManana = ANULADA_AL_DIA_SIGUIENTE[1];
        break;
      }
    }
    let pendiente = null; // la venta que se anula al día siguiente

    function pagoEnEfectivo(r, monto) {
      const x = r();
      if (x < 0.3) return monto;
      if (x < 0.75) for (const b of billetes) if (b >= monto) return b;
      return Math.ceil(monto / billetes[0]) * billetes[0];
    }

    function nuevaVenta(dia, r, fecha, turno) {
      const minuto = Math.round((fecha - dia.inicio) / 6e4);
      const disponibles = catalogo.filter((p) => !p.extra.inactivo || dia.k < INACTIVOS_DESDE);
      const cuantas = porPeso(r, LINEAS);
      const elegidos = [];
      if (minuto < 10 * 60 && r() < 0.55) {
        const temprano = disponibles.find((p) => p.extra.manana);
        if (temprano) elegidos.push(temprano);
      }
      while (elegidos.length < cuantas) {
        const quedan = disponibles.filter((p) => !elegidos.includes(p));
        if (!quedan.length) break;
        elegidos.push(porPeso(r, quedan.map((p) => [p, p.peso])));
      }
      const lineas = elegidos.map((p) => {
        const [min, max] = p.cantidad;
        const cantidad = Math.min(max, min + Math.floor(Math.pow(r(), 1.5) * (max - min + 1)));
        const viejo = p.extra.antes && dia.k < p.extra.antes.hasta ? p.extra.antes : null;
        return {
          producto: p.fila.id, nombre: p.fila.nombre, cantidad,
          precio: viejo ? viejo.precio : p.fila.precio, costo: viejo ? viejo.costo : p.fila.costo,
        };
      });
      const total = lineas.reduce((s, l) => s + l.cantidad * l.precio, 0);

      let como = porPeso(r, COBROS);
      if (como === 'dos' && total < 1500) como = idCaja;
      let cobros;
      if (como === 'dos') {
        const parte = Math.max(500, Math.floor(total / 2 / 500) * 500);
        cobros = [{ medio: idCaja, monto: parte }, { medio: fueraDeCaja[entre(r, 0, fueraDeCaja.length - 1)], monto: total - parte }];
      } else {
        cobros = [{ medio: como, monto: total }];
      }
      // Lo recibido y el vuelto, solo de lo que cae en la caja. Sin nada en la caja, no aplican.
      const enCaja = cobros.filter((c) => caeEnCaja(c.medio)).reduce((s, c) => s + c.monto, 0);
      const recibido = enCaja > 0 ? pagoEnEfectivo(r, enCaja) : null;
      return {
        id: null, numero: null, fecha, turno: turno.id, lineas, total, cobros,
        recibido, vuelto: recibido === null ? null : recibido - enCaja, por: quien, estado: 'activo',
      };
    }

    const reversoDe = (venta, fecha, turno, motivo) => ({
      id: null, venta: venta.id, fecha, turno: turno.id, motivo, total: venta.total,
      devoluciones: venta.cobros.map((c) => ({ medio: c.medio, monto: c.monto })), por: quien, estado: 'activo',
    });

    const gasto = (fecha, tipo, categoria, proveedor, detalle, monto, medio, turno) => ({
      id: null, fecha, tipo, categoria, proveedor, detalle, monto, medio, turno: turno ? turno.id : null,
      situacion: 'registrado', anulado: null, por: quien, estado: 'activo',
    });

    // Los gastos de cada mes, pagados fuera de la caja con un medio de fábrica
    function gastosDelMes(dia, r, planes) {
      const mes = mesEnFrase(new Date(Date.UTC(dia.a, dia.m - 1, 15)));
      const antes = mesEnFrase(new Date(Date.UTC(dia.a, dia.m - 2, 15)));
      const plan = (minuto, g) => planes.push({ fecha: momento(dia, minuto, entre(r, 0, 59)), fuera: g });
      if (dia.d === 1) plan(10 * 60 + entre(r, 0, 40), ['gasto', 'Alquiler', PROVEEDORES.local, `Alquiler del local de ${mes}`, 90000, 'yape']);
      if (dia.d === 8) plan(11 * 60 + entre(r, 0, 50), ['gasto', 'Luz', '', `Recibo de luz de ${antes}`, aDiez(entre(r, 9500, 14000)), 'yape']);
      if (dia.d === 12) plan(11 * 60 + entre(r, 0, 50), ['gasto', 'Agua', '', `Recibo de agua de ${antes}`, aDiez(entre(r, 3800, 5500)), 'plin']);
      if (dia.d === 18) plan(12 * 60 + entre(r, 0, 50), ['gasto', 'Internet y teléfono', '', `Internet y celular de ${mes}`, 7990, 'yape']);
    }

    for (const dia of dias) {
      const r = azar(semillaDe(`${SEMILLA}|${dia.a}-${dia.m}-${dia.d}`));
      const esHoy = dia.k === 0;
      const hasta = esHoy ? hoyMs : Infinity;
      const planes = [];

      if (dia.cerrado) {
        gastosDelMes(dia, r, planes);
        for (const p of planes) gastos.push(gasto(p.fecha, ...p.fuera, null));
        continue;
      }

      // El turno del día
      let abre = momento(dia, 7 * 60 + entre(r, -8, 8), entre(r, 0, 59));
      const cierra = momento(dia, 21 * 60 + entre(r, -5, 15), entre(r, 0, 59));
      if (esHoy && abre > hoyMs) abre = hoyMs;
      const turno = {
        id: nuevoId('turnos'), abierto: abre, fondo: FONDO, por: quien,
        cerrado: esHoy ? null : cierra, cerradoPor: esHoy ? null : quien, contado: null,
        situacion: esHoy ? 'abierta' : 'cerrada', explicacion: null, estado: 'activo',
      };
      turnos.push(turno);

      // Las ventas: se arma el día entero y hoy se queda con las de hasta ahora
      const n = Math.max(15, Math.min(45, VENTAS_POR_DIA[dia.semana] + entre(r, -4, 4)));
      const instantes = [];
      for (let i = 0; i < n; i++) {
        const [desde, hastaMin] = porPeso(r, FRANJAS.map((x) => [x, x[2]]));
        instantes.push(momento(dia, entre(r, desde, hastaMin - 1), entre(r, 0, 59)));
      }
      instantes.sort((x, y) => x - y);
      let previo = abre + 90 * 1000;
      const delDia = [];
      for (let t of instantes) {
        t = Math.min(Math.max(t, previo + 20 * 1000), cierra - 120 * 1000);
        previo = t;
        const v = nuevaVenta(dia, r, t, turno);
        if (t <= hasta && t >= abre) delDia.push(v);
      }
      for (const v of delDia) {
        v.numero = ventas.length + 1;
        v.id = nuevoId('ventas');
        ventas.push(v);
      }
      const reversosDia = [];
      const movsDia = [];
      const gastosDia = [];

      // Las anulaciones: cada una cae en el turno abierto al anular, nunca en el de la venta
      if (pendiente) {
        const f = abre + entre(r, 25, 80) * 6e4;
        if (f <= hasta) reversosDia.push(reversoDe(pendiente.venta, f, turno, pendiente.motivo));
        pendiente = null;
      }
      if (dia.anular && delDia.length > 2) {
        const v = delDia[Math.floor(delDia.length * (0.4 + r() * 0.3))];
        reversosDia.push(reversoDe(v, Math.min(v.fecha + entre(r, 2, 20) * 6e4, cierra - 60 * 1000), turno, dia.anular));
      }
      if (esHoy) {
        const listas = delDia.filter((v) => v.fecha <= hoyMs - 10 * 6e4);
        if (listas.length >= 3) {
          const v = listas[Math.floor(listas.length / 2)];
          reversosDia.push(reversoDe(v, v.fecha + entre(r, 2, 8) * 6e4, turno, ANULADA_HOY));
        }
      }
      if (dia.anularManana) {
        const v = delDia.slice().reverse().find((x) => x.cobros.length === 1 && caeEnCaja(x.cobros[0].medio) && x.total <= 5000);
        if (v) pendiente = { venta: v, motivo: dia.anularManana };
      }

      // Lo que entra y sale de la caja, y los gastos y compras del día
      if (r() < 0.12 || esHoy) planes.push({ fecha: abre + entre(r, 5, 25) * 6e4, mov: ['entrada', 2000 + 1000 * entre(r, 0, 3), 'Sencillo para el vuelto'] });
      if (r() < 0.15) planes.push({ fecha: momento(dia, 13 * 60 + entre(r, 0, 59), entre(r, 0, 59)), mov: ['salida', aDiez(entre(r, 300, 800)), 'Movilidad'] });
      if (dia.semana === 6 && r() < 0.5) planes.push({ fecha: momento(dia, 19 * 60 + entre(r, 0, 59), entre(r, 0, 59)), mov: ['salida', aDiez(entre(r, 20000, 30000)), 'Para la casa'] });
      const par = Math.floor(dia.serie / 7) % 2 === 0;
      const conCaja = (fecha, g, otro) => planes.push({ fecha, caja: g, otro });
      if (dia.semana === 1) conCaja(momento(dia, 16 * 60 + entre(r, 0, 150), entre(r, 0, 59)), ['compra', 'Lácteos', PROVEEDORES.valle, 'Leche, yogur y queso', aDiez(entre(r, 18000, 32000))], 'yape');
      if (dia.semana === 3) {
        const f = momento(dia, 10 * 60 + entre(r, 0, 120), entre(r, 0, 59));
        planes.push({ fecha: f, fuera: ['compra', 'Mercadería', PROVEEDORES.andes, 'Arroz, azúcar, aceite y fideos', aDiez(entre(r, 50000, 90000)), par ? 'yape' : 'plin'] });
        if (r() < 0.5) conCaja(f + 20 * 6e4, ['gasto', 'Movilidad', '', 'Mototaxi para traer la mercadería', aDiez(entre(r, 500, 800))], 'yape');
      }
      if (dia.semana === 5) {
        if (par) conCaja(momento(dia, 11 * 60 + entre(r, 0, 120), entre(r, 0, 59)), ['compra', 'Bebidas', PROVEEDORES.norte, 'Gaseosas y agua', aDiez(entre(r, 30000, 50000))], 'yape');
        else conCaja(momento(dia, 18 * 60 + entre(r, 0, 120), entre(r, 0, 59)), ['compra', 'Pan', PROVEEDORES.sanJose, 'Pan de yema y keke', aDiez(entre(r, 9000, 15000))], 'yape');
      }
      if (r() < 0.1) conCaja(momento(dia, 15 * 60 + entre(r, 0, 120), entre(r, 0, 59)), ['gasto', 'Bolsas y envases', PROVEEDORES.sanPedro, 'Bolsas chicas, un millar', aDiez(entre(r, 1200, 2500))], 'yape');
      if (dia.k === abiertoDesde(-30)) conCaja(momento(dia, 17 * 60 + entre(r, 0, 30), entre(r, 0, 59)), ['gasto', 'Otros', '', 'Foco para el letrero', 1200], 'yape');
      gastosDelMes(dia, r, planes);

      // Lo que hay en la caja en un instante, con lo anotado hasta ahí
      const enCaja = (t) => {
        let s = turno.fondo;
        for (const v of delDia) if (v.fecha <= t) for (const c of v.cobros) if (caeEnCaja(c.medio)) s += c.monto;
        for (const x of reversosDia) if (x.fecha <= t) for (const c of x.devoluciones) if (caeEnCaja(c.medio)) s -= c.monto;
        for (const m of movsDia) if (m.fecha <= t) s += m.tipo === 'entrada' ? m.monto : -m.monto;
        for (const x of gastosDia) if (x.fecha <= t && x.turno) s -= x.monto;
        return s;
      };

      planes
        .filter((p) => p.fecha <= hasta && (p.fuera || p.fecha >= abre))
        .sort((x, y) => x.fecha - y.fecha)
        .forEach((p) => {
          if (p.mov) {
            const [tipo, monto, motivo] = p.mov;
            if (tipo === 'salida' && enCaja(p.fecha) - monto < MARGEN_CAJA) return;
            movsDia.push({ id: null, turno: turno.id, fecha: p.fecha, tipo, monto, motivo, por: quien, estado: 'activo' });
          } else if (p.fuera) {
            gastosDia.push(gasto(p.fecha, ...p.fuera, null));
          } else if (enCaja(p.fecha) - p.caja[4] >= MARGEN_CAJA) {
            gastosDia.push(gasto(p.fecha, ...p.caja, idCaja, turno));
          } else {
            gastosDia.push(gasto(p.fecha, ...p.caja, p.otro, null));
          }
        });

      reversos.push(...reversosDia);
      movimientos.push(...movsDia);
      gastos.push(...gastosDia);
    }

    // Dos gastos anotados dos veces y anulados: una compra pagada fuera de la caja, y uno
    // de la caja, anulado con su turno todavía abierto
    const anuladoDe = (g) => Object.assign(copia(g), {
      fecha: g.fecha + 2 * 6e4, situacion: 'anulado', anulado: { fecha: g.fecha + 9 * 6e4, motivo: 'Lo anoté dos veces' },
    });
    const ayer = diaDe(-1).inicio;
    const doble1 = gastos.find((g) => g.tipo === 'compra' && !g.turno && g.fecha >= diaDe(-17).inicio && g.fecha < ayer);
    const doble2 = gastos.find((g) => g.turno && g.fecha >= diaDe(-33).inicio && g.fecha < ayer);
    if (doble1) gastos.push(anuladoDe(doble1));
    if (doble2) gastos.push(anuladoDe(doble2));

    // Los ids, por fecha
    for (const [lista, col] of [[reversos, 'reversos'], [movimientos, 'movimientos'], [gastos, 'gastos']]) {
      lista.sort((x, y) => x.fecha - y.fecha);
      for (const x of lista) x.id = nuevoId(col);
    }

    // Lo contado al cerrar: lo esperado (como C.esperadoEnCaja), salvo las diferencias puestas a propósito
    for (const t of turnos) {
      if (t.situacion !== 'cerrada') continue;
      const contado = {};
      for (const m of medios) contado[m.id] = caeEnCaja(m.id) ? t.fondo : 0;
      for (const v of ventas) if (v.turno === t.id) for (const c of v.cobros) contado[c.medio] += c.monto;
      for (const x of reversos) if (x.turno === t.id) for (const c of x.devoluciones) contado[c.medio] -= c.monto;
      for (const m of movimientos) if (m.turno === t.id) contado[idCaja] += m.tipo === 'entrada' ? m.monto : -m.monto;
      for (const g of gastos) if (g.turno === t.id && g.situacion === 'registrado') contado[g.medio] -= g.monto;
      const dia = dias.find((d) => t.abierto >= d.inicio && t.abierto < d.fin);
      if (dia && dia.diferencia) {
        contado[idCaja] += dia.diferencia;
        t.explicacion = dia.explicacion;
      }
      t.contado = contado;
    }

    const reglas = Object.entries(D.reglasDeFabrica).map(([regla, def]) => ({
      id: nuevoId('reglas'), regla, valor: def.valor, desde: dias[0].inicio, por: quien, estado: 'activo',
    }));

    return { productos, ventas, reversos, turnos, movimientos, gastos, reglas, medios };
  };

  window.D = D;
})();
