/* Coddvisor ERP, maqueta: emitir (ola 2, «Emitir»).
   Lo que el negocio envía a SUNAT: la lista de comprobantes con su estado
   dicho en palabras del dueño, la nota de crédito (sola, al devolver o
   anular, o a mano), la baja de un comprobante, la guía de remisión y la
   tiquetera de cada caja. El envío a SUNAT es simulado: responde a los
   pocos segundos. Todo lo que puede variar está en los datos de abajo. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;
  var VERSION = 2, POR_PAGINA = 25;

  // Los íconos que usa esta ola (file-minus, file-code, usb, bluetooth, car) están en iconos.js

  /* ======================== Los datos de la ola 2 ======================== */
  Object.assign(window.MAQUETA, {
    // Lo que se envía a SUNAT además de la boleta y la factura (que están en «comprobantes»).
    documentosSunat: [
      { id: 'nota', nombre: 'Nota de crédito', icono: 'file-minus' },
      { id: 'guia', nombre: 'Guía de remisión', icono: 'truck' }
    ],
    // Cómo se llama en papel cada documento: va en la tiquetera y en el PDF.
    impresoComprobante: { boleta: 'Boleta de venta electrónica', factura: 'Factura electrónica', nota: 'Nota de crédito electrónica', guia: 'Guía de remisión remitente' },
    // Cómo está un documento ante SUNAT, como lo diría el dueño. «corto» y «cortoF»: para los filtros
    // de comprobantes y de guías. «d»: qué significa y qué hacer. {hora} es la hora de la lista del día.
    estadosSunat: [
      { id: 'aceptado', t: 'Aceptado', corto: 'Aceptados', cortoF: 'Aceptadas', tono: 'ok', ic: 'circle-check', d: 'SUNAT lo recibió y está conforme. No tiene que hacer nada.' },
      { id: 'observado', t: 'Aceptado con observación', corto: 'Con observación', cortoF: 'Con observación', tono: 'aviso', ic: 'info', d: 'Vale ante SUNAT, pero anotó algo que conviene corregir para los próximos.' },
      { id: 'por-salir', t: 'Sale a SUNAT en unos segundos', corto: 'Por salir', cortoF: 'Por salir', tono: 'neutro', ic: 'clock', d: 'Todavía puede deshacerlo. Después sale solo.' },
      { id: 'enviado', t: 'Enviado, esperando respuesta', corto: 'Esperando respuesta', cortoF: 'Esperando respuesta', tono: 'neutro', ic: 'clock', d: 'Ya salió. SUNAT suele responder en unos minutos y no tiene que hacer nada.' },
      { id: 'por-enviar', t: 'Por enviar: se hizo sin internet', corto: 'Por enviar', cortoF: 'Por enviar', tono: 'aviso', ic: 'wifi-off', d: 'Quedó guardado en la caja. Sale solo cuando la caja vuelve a tener internet.' },
      { id: 'en-cola', t: 'En cola: el servicio de emisión no responde', corto: 'En cola', cortoF: 'En cola', tono: 'neutro', ic: 'refresh', d: 'Ya está hecho y guardado. No tiene que hacer nada: se reintenta solo y sale apenas el servicio vuelva.' },
      { id: 'rechazado', t: 'Rechazado', corto: 'Rechazados', cortoF: 'Rechazadas', tono: 'error', ic: 'alert', d: 'SUNAT no lo aceptó, así que no vale. Corríjalo y se emite de nuevo.' },
      { id: 'por-bajar', t: 'Se da de baja hoy a las {hora}', corto: 'Se dan de baja hoy', cortoF: 'Se dan de baja hoy', tono: 'neutro', ic: 'clock', d: 'Va en la lista del día, que sale sola a las {hora}. Hasta entonces sigue valiendo.' },
      { id: 'baja', t: 'Dado de baja', corto: 'Dados de baja', cortoF: 'Dadas de baja', tono: 'neutro', ic: 'ban', d: 'SUNAT aceptó la baja y ya no vale. Sigue en la lista para que lo encuentre.' }
    ],
    // Lo que responde SUNAT cuando rechaza u observa algo. «t»: qué pasó, en palabras simples.
    // «hacer»: cómo se arregla. «arreglo»: qué dato se corrige en Coddvisor. «sunat»: el texto que
    // manda SUNAT, de ejemplo; se muestra solo si la persona lo pide.
    respuestasSunat: [
      { id: 'dni-cliente', tipo: 'rechazo', t: 'El DNI del cliente está mal escrito.', hacer: 'Escriba el DNI correcto. Se emite una boleta nueva, con otro número y los mismos productos.', arreglo: 'dni',
        sunat: 'El número de documento de identidad del receptor no cumple con el formato establecido.' },
      { id: 'ruc-cliente', tipo: 'rechazo', t: 'El RUC del cliente no está activo en SUNAT.', hacer: 'Pídale al cliente un RUC activo. Se emite una factura nueva, con otro número.', arreglo: 'ruc',
        sunat: 'El número de RUC del receptor no está activo.' },
      { id: 'direccion', tipo: 'observacion', t: 'La dirección del cliente está incompleta.', hacer: 'No tiene que reenviarla. Complete la dirección en la ficha del cliente para las próximas.', arreglo: null,
        sunat: 'La dirección completa y detallada del receptor no cumple con el formato establecido.' }
    ],
    // Por qué se emite una nota de crédito: el catálogo 9 de SUNAT. «t»: en palabras del dueño;
    // «sunat»: el nombre en el catálogo. «uso»: el sistema la elige solo al devolver o anular.
    // «aMano»: se ofrece al emitir una nota a mano, y qué pide (un monto o una prenda).
    // «aplica: false»: no le toca a una tienda de ropa y calzado.
    motivosNota: [
      { id: '01', sunat: 'Anulación de la operación', t: 'Se anuló la venta', uso: 'anulacion' },
      { id: '02', sunat: 'Anulación por error en el RUC', t: 'El RUC del cliente estaba mal' },
      { id: '03', sunat: 'Corrección por error en la descripción', t: 'Un producto estaba mal descrito' },
      { id: '04', sunat: 'Descuento global', t: 'Un descuento a toda la venta, después de vender', aMano: 'monto' },
      { id: '05', sunat: 'Descuento por ítem', t: 'Un descuento a una prenda, después de vender', aMano: 'linea' },
      { id: '06', sunat: 'Devolución total', t: 'Le devolvieron todo', uso: 'devolucion-total' },
      { id: '07', sunat: 'Devolución por ítem', t: 'Le devolvieron una parte', uso: 'devolucion' },
      { id: '08', sunat: 'Bonificación', t: 'Le regaló algo' },
      { id: '09', sunat: 'Disminución en el valor', t: 'Bajó el precio después de vender', aMano: 'monto' },
      { id: '10', sunat: 'Otros conceptos', t: 'Otro motivo', aMano: 'monto', pideDetalle: true },
      { id: '11', sunat: 'Ajustes de operaciones de exportación', t: 'Un ajuste de una exportación', aplica: false },
      { id: '12', sunat: 'Ajustes afectos al IVAP', t: 'Un ajuste de una venta con IVAP', aplica: false },
      { id: '13', sunat: 'Ajustes en montos o fechas de pago', t: 'Cambió el plazo o las cuotas de pago' }
    ],
    // Las series de cada documento: la nota lleva la letra del comprobante que modifica. «digitos»: largo del número.
    seriesSunat: { nota: { boleta: 'BC01', factura: 'FC01' }, guia: 'T001', digitos: 8 },
    // Hasta cuántos días después de emitido se puede dar de baja un comprobante. Es dato de la norma de SUNAT.
    bajaDias: 7,
    // La hora a la que sale sola la lista del día (el resumen diario) con las boletas dadas de baja. Propuesta.
    resumenHora: '22:00',
    // Cuántos días calendario tiene cada documento para llegar a SUNAT, desde el día en que se emitió
    // (RNF-DIS-03 y la nota de investigación del 2-dic-2026, sección 2). La factura y su nota: 3
    // (R.S. 000003-2023). La boleta y su nota van en el resumen diario: 7 (sola, hasta 5: R.S.
    // 114-2019). La nota toma el plazo del comprobante que modifica. El de la guía no está en esa
    // nota: falta confirmarlo, por eso dice «propuesta» y la pantalla lo marca.
    plazosSunat: { factura: { dias: 3 }, boleta: { dias: 7 }, guia: { dias: 1, propuesta: true } },
    // Lo que espera envío avisa cuando le quedan estos días o menos de plazo. Propuesta.
    plazoAviso: 1,
    // Un documento recién emitido espera estos segundos antes de salir a SUNAT: es el tiempo para
    // tocar «Deshacer». Va un poco más allá de lo que dura el aviso. Propuesta.
    saleEnSegundos: 8,
    // Qué comprobantes se dan de baja en la lista del día (el resumen diario); los demás, al momento.
    bajaPorLista: ['boleta'],
    // Si el servicio de emisión no responde, cada cuántos minutos se reintenta solo. Propuesta.
    reintentoMinutos: 5,
    // Solo en la maqueta: el servicio de emisión vuelve en este reintento automático, para ver
    // cómo se resuelve sin que nadie haga nada.
    maquetaVuelveAlIntento: 3,
    // Por qué se mueve la mercadería: el catálogo 20 de SUNAT, solo lo que usa una tienda. «llega»: adónde va.
    motivosTraslado: [
      { id: 'sedes', sunat: '04', nombreSunat: 'Traslado entre establecimientos de la misma empresa', t: 'Entre sus sedes', d: 'Mercadería de una sede a otra.', icono: 'store', llega: 'sede', mueve: 'el traslado' },
      { id: 'venta', sunat: '01', nombreSunat: 'Venta', t: 'Una venta con despacho', d: 'Lo vendido va a la dirección del cliente.', icono: 'truck', llega: 'cliente', mueve: 'la venta' },
      { id: 'devolucion', sunat: '06', nombreSunat: 'Devolución', t: 'Devolución al proveedor', d: 'Mercadería que vuelve a quien se la vendió.', icono: 'undo', llega: 'proveedor', mueve: 'la devolución al proveedor' },
      // El código 18 y su nombre son los del catálogo 20 de SUNAT (anexo 8, según la R.S. 000240-2024). Por confirmar con un
      // contador: si es el motivo que toca cuando la tienda vende en una feria. «ruta»: solo se ofrece si el plan trae esa pantalla.
      { id: 'feria', sunat: '18', nombreSunat: 'Traslado por emisor itinerante de comprobantes de pago', t: 'A una feria o de vuelta', d: 'Mercadería que va a una feria o regresa de ella.', icono: 'tent', llega: 'feria', mueve: 'el traslado', ruta: 'ferias' }
    ],
    // Quién lleva la mercadería: el catálogo 18 de SUNAT.
    modosTransporte: [
      { id: 'propio', sunat: '02', nombreSunat: 'Transporte privado', t: 'Con su vehículo', icono: 'car' },
      { id: 'tercero', sunat: '01', nombreSunat: 'Transporte público', t: 'Con un transportista', icono: 'truck' }
    ],
    // Transportistas de ejemplo que el negocio ya usó: al escribir el RUC se llena el nombre.
    // «registro»: su número de registro para transporte de carga (propuesta: lo anota «Vehículos y conductores»).
    transportistas: [
      { ruc: '20000000021', nombre: 'Transportes del Centro E.I.R.L.', registro: '15000021CNG' },
      { ruc: '20000000022', nombre: 'Carga Segura S.A.C.', registro: '15000022CNG' }
    ],
    // Cuánto pesa una prenda de cada categoría, en kilos, con su empaque. Sirve para sugerir el peso de
    // la guía; la persona lo corrige. «otra»: para una categoría que no está aquí.
    pesoPrenda: { polos: 0.2, pantalones: 0.6, casacas: 0.8, vestidos: 0.35, zapatillas: 1.1, sandalias: 0.6, botines: 1.3, accesorios: 0.15, otra: 0.4 },
    // Direcciones de ejemplo de clientes y proveedores, para la llegada de la guía.
    direccionesEjemplo: {
      ramirez: 'Av. Los Pinos 000, San Juan de Lurigancho', ayni: 'Jr. Real 000, Huancayo',
      andinos: 'Av. Argentina 000, Cercado de Lima', pachacutec: 'Jr. Huallaga 000, Cercado de Lima',
      norte: 'Av. Industrial 000, Trujillo', soldeoro: 'Jr. Antonio Bazo 000, La Victoria'
    },
    // Lo que se revisa antes de emitir: placa, licencia de conducir, DNI y RUC.
    formatosGuia: { placa: '^[A-Z0-9]{3}-?[0-9]{3}$', licencia: '^[A-Z][0-9]{8}$', dni: '^[0-9]{8}$', ruc: '^(10|15|17|20)[0-9]{9}$' },
    // Cómo se llama cada documento de identidad, cuántos caracteres tiene y qué se dice si está mal.
    // Van con formatosGuia: si cambia uno, cambia el otro.
    docsFormato: {
      dni: { nombre: 'DNI', largo: 8, falta: 'El DNI tiene 8 números.' },
      ruc: { nombre: 'RUC', largo: 11, falta: 'El RUC tiene 11 números.' },
      placa: { largo: 7 },
      licencia: { largo: 9 }
    },
    // Las guías de ejemplo: la venta con despacho, quién maneja el vehículo propio, quién las emitió,
    // el proveedor de la devolución y las prendas de cada una.
    guiasEjemplo: {
      venta: 'F001-00000041', conductor: 'jq', quien: 'rq', proveedor: 'norte',
      vehiculo: { placa: 'A1B-000', dni: '40000010', licencia: 'Q40000010' },
      sedes: [{ p: 'polo-basico', cant: { 'M|negro': 6, 'L|negro': 4, 'M|blanco': 4 } }, { p: 'jean-slim', cant: { '28|azul': 3, '30|azul': 3 } }],
      devolucion: [{ p: 'zapatilla-urbana', cant: { '43|blanco': 2 } }]
    },
    // Las tiqueteras probadas con Coddvisor, dichas sin marca. «anchos»: el papel que aceptan, en mm.
    // «cajon»: si abren el cajón del dinero. «probada: false»: cualquier otra; puede funcionar igual.
    tiqueteras: [
      { id: 'usb-80', nombre: 'Tiquetera térmica USB de 80 mm', conexion: 'usb', anchos: [80, 58], cajon: true, probada: true },
      { id: 'usb-58', nombre: 'Tiquetera térmica USB de 58 mm', conexion: 'usb', anchos: [58], cajon: true, probada: true },
      { id: 'bt-58', nombre: 'Tiquetera portátil Bluetooth de 58 mm', conexion: 'bluetooth', anchos: [58], cajon: false, probada: true },
      { id: 'bt-80', nombre: 'Tiquetera Bluetooth de 80 mm', conexion: 'bluetooth', anchos: [80, 58], cajon: true, probada: true },
      { id: 'otra', nombre: 'Otra tiquetera', conexion: null, anchos: [80, 58], cajon: true, probada: false }
    ],
    // El papel de la tiquetera: «imprime» es el ancho que se imprime, en mm; «letras», cuántas entran en un renglón.
    papelTiquetera: { 58: { imprime: 48, letras: 32 }, 80: { imprime: 72, letras: 48 } },
    // Cómo se conecta la tiquetera según el aparato de la caja: la primera palabra que aparece en su nombre.
    conexionTiquetera: [{ si: 'celular', conexion: 'bluetooth' }, { si: 'tablet', conexion: 'bluetooth' }, { si: '', conexion: 'usb' }],
    // Los pasos para conectarla, según cómo se conecta.
    // «corto»: cómo se dice al lado de «Conectada»; «aparato»: el ícono de la caja que la usa.
    conexiones: {
      usb: { t: 'Por USB, en la computadora', corto: 'por USB', icono: 'usb', aparato: 'monitor', pasos: ['Conecte la tiquetera a la computadora con su cable USB y préndala.', 'Toque «Buscar tiquetera».', 'Imprima una prueba y revise que salga completa.'] },
      bluetooth: { t: 'Por Bluetooth, en la app del celular o la tablet', corto: 'por Bluetooth', icono: 'bluetooth', aparato: 'smartphone', pasos: ['Prenda la tiquetera y el Bluetooth del celular.', 'Abra la app de Coddvisor y vaya a Ajustes, Tiquetera.', 'Elija su tiquetera de la lista e imprima una prueba.'] }
    }
  });

  /* ---------- Propuesta: no está en las olas 0 a 4 ----------
     Vehículos y conductores: lo que pide cada guía de remisión (la placa, quién maneja con su DNI
     y su licencia, o el transportista que contrata) se anota una vez y se elige en la guía. */
  Object.assign(window.MAQUETA, {
    // Los vehículos de ejemplo: la placa, cómo es (sin marca) y quién lo maneja casi siempre
    // («conductor»: su lugar en conductoresEjemplo). «baja»: hace cuántos días dejó de usarse.
    vehiculosEjemplo: [
      { placa: 'A1B-000', desc: 'Furgón blanco', conductor: 0 },
      { placa: 'B2C-111', desc: 'Camioneta gris de carga', conductor: 2 },
      { placa: 'C3D-222', desc: 'Moto con caja', baja: 40 }
    ],
    // Quién maneja: «persona» si es del equipo. «vence»: en cuántos días vence su licencia (menos es
    // que ya venció). El segundo ya venció y el tercero vence pronto, para ver los dos avisos.
    conductoresEjemplo: [
      { persona: 'jq', dni: '40000010', licencia: 'Q40000010', vence: 540 },
      { nombre: 'Martín Rojas', dni: '40000011', licencia: 'Q40000011', vence: -12 },
      { nombre: 'Elena Paredes', dni: '40000012', licencia: 'Q40000012', vence: 18 }
    ],
    // Cuántos días antes se avisa que una licencia vence. Propuesta.
    licenciaAvisaDias: 30,
    // Las tres listas de la pantalla, en su orden: el título, el ícono y lo que dicen vacías.
    listasFlota: [
      { id: 'vehiculos', t: 'Sus vehículos', icono: 'car', agregar: 'Agregar vehículo', nuevo: 'Nuevo vehículo', cambiar: 'Cambiar el vehículo',
        vacio: 'Todavía no anota vehículos', vacioTexto: 'Anote la placa una vez y elíjala en cada guía.' },
      { id: 'conductores', t: 'Quién maneja', icono: 'user', agregar: 'Agregar conductor', nuevo: 'Nuevo conductor', cambiar: 'Cambiar al conductor',
        vacio: 'Todavía no anota quién maneja', vacioTexto: 'Con su DNI y su licencia, para no escribirlos en cada guía.' },
      { id: 'transportistas', t: 'Transportistas que contrata', icono: 'truck', agregar: 'Agregar transportista', nuevo: 'Nuevo transportista', cambiar: 'Cambiar al transportista',
        vacio: 'Todavía no anota transportistas', vacioTexto: 'Si contrata a alguien para llevar su mercadería, anótelo una vez.' }
    ]
  });
  // El número de registro para transporte: letras y números, como lo da el registro de transportistas.
  Object.assign(D.formatosGuia, { registro: '^[A-Z0-9]{4,20}$' });
  Object.assign(D.docsFormato, { registro: { nombre: 'número de registro', largo: 20, falta: 'El número de registro tiene de 4 a 20 letras o números.' } });
  // Pide el mismo permiso que hacer una guía
  Object.assign(D.permisosRutas, {
    vehiculos: { pide: { accion: 'o2-g-emitir' }, titulo: 'Vehículos y conductores', activo: 'vehiculos', texto: 'Los anota quien hace las guías de remisión.', boton: ['guias', 'Ver las guías'] }
  });
  Object.assign(D.permisosAcciones, {
    'flota-nuevo': { accion: 'o2-g-emitir' }, 'flota-cambiar': { accion: 'o2-g-emitir' }, 'flota-guardar': { accion: 'o2-g-emitir' },
    'flota-baja': { accion: 'o2-g-emitir' }, 'flota-volver': { accion: 'o2-g-emitir' },
    // En la guía nueva: elegir lo anotado
    'flota-g-vehiculo': { accion: 'o2-g-emitir' }, 'flota-g-conductor': { accion: 'o2-g-emitir' }
  });

  /* EX-27 (9-dic-2026, a pedido de la fundadora): una nota de crédito a mano pide la autorización de otra persona solo
     si el dueño prende esta regla en «Reglas de su tienda». De fábrica no se pide, como toda traba: la nota queda igual
     a nombre de quien la emitió. Quien ya tiene el permiso que pide la regla no le pide nada a nadie. Las notas que
     salen solas al devolver o anular siguen las reglas de esas acciones. Sale solo si el plan trae los comprobantes */
  C.sumarReglas('Comprobantes y régimen', [
    { id: 'nota-a-mano', t: 'Emitir una nota de crédito a mano', d: 'Baja lo vendido. Si se pide, quien puede autorizarla no pide nada.', tipo: 'opcion', fabrica: 'no', propuesto: true, ruta: 'comprobantes',
      opciones: [['nota-credito', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']] }
  ]);

  /* ======================== El estado ======================== */
  function esElec(v) { var t = v && C.tipoComp(v.comp); return !!(t && t.electronico); }
  function S() {
    var E = C.E;
    if (!E.o2 || E.o2.v !== VERSION) E.o2 = sembrar();
    return E.o2;
  }
  // Las guías emitidas, para quien las enlaza desde otra pantalla (el traslado, en canales.js)
  C.guias = function () { return S().guias; };
  function numero(serie, n) { return serie + '-' + String(n).padStart(D.seriesSunat.digitos, '0'); }
  function tomarNumero(s, serie) { var n = s.cont[serie] || 1; s.cont[serie] = n + 1; return numero(serie, n); }
  function siguiente(serie) { return tomarNumero(S(), serie); }
  function devolverNumero(serie, id) { var s = S(); if (s.cont[serie] && numero(serie, s.cont[serie] - 1) === id) s.cont[serie]--; }
  function redondo(n) { return Math.round(n * 100) / 100; }

  /* Los datos de ejemplo salen de las ventas de la maqueta: todas las boletas y
     facturas están aceptadas, salvo unas pocas que muestran cada estado. */
  function sembrar() {
    var E = C.E, s = { v: VERSION, envios: {}, notas: [], bajas: [], guias: [], reemisiones: [], tiqueteras: {}, cont: {}, borrador: null, servicio: null, deshechos: [],
      filtro: { estado: 'todos', tipo: 'todos', fecha: '7', q: '', pagina: 1 }, pestana: 'lista', guiasFiltro: 'todas', tiqCaja: null };
    var elec = E.ventas.filter(esElec).slice().sort(function (a, b) { return a.fecha - b.fecha; });
    var hoy = elec.filter(function (v) { return C.diasHasta(v.fecha) === 0 && !v.anulada; });
    // Una sede se quedó sin internet en la tarde: sus tres últimas ventas esperan en la caja
    var sedeSinRed = D.sedes[D.sedes.length - 1];
    hoy.filter(function (v) { return v.sede === sedeSinRed.id; }).slice(-3).forEach(function (v) {
      s.envios[v.id] = { estado: 'por-enviar', causa: 'sin-internet', caja: sedeSinRed.caja, desde: v.fecha, intentos: 0 };
    });
    // A media tarde el servicio de emisión dejó de responder: las dos últimas ventas esperan en cola
    // y se reintentan solas (RNF-DIS-03). La venta de antes de la caída: SUNAT todavía no responde.
    var resto = hoy.filter(function (v) { return !s.envios[v.id]; }), cola = resto.slice(-2), ult = resto[resto.length - 3];
    if (cola.length) {
      s.servicio = { caido: true, desde: cola[0].fecha - 2 * 60000, intentos: 0, ultimo: null, proximo: 0 };
      cola.forEach(function (v) { s.envios[v.id] = { estado: 'en-cola', causa: 'servicio', intentos: 0 }; });
    }
    if (ult) s.envios[ult.id] = { estado: 'enviado', enviado: ult.fecha, intentos: 1 };
    // Rechazada: una boleta de ayer a un cliente con DNI, con el DNI mal escrito
    var ayer = elec.filter(function (v) { return C.diasHasta(v.fecha) === -1 && !v.anulada && v.comp === 'boleta' && C.cliente(v.cliente).dni; });
    var rech = ayer.filter(function (v) { return v.vence; }).pop() || ayer.pop();
    if (rech) {
      var dni = C.cliente(rech.cliente).dni;
      s.envios[rech.id] = { estado: 'rechazado', respuesta: 'dni-cliente', dato: dni.slice(0, 3) + dni.slice(4), enviado: rech.fecha, respondio: rech.fecha + 60000, intentos: 1 };
    }
    // Aceptada con observación: la última factura
    var fac = elec.filter(function (v) { return v.comp === 'factura' && !v.anulada; }).pop();
    if (fac) s.envios[fac.id] = { estado: 'observado', respuesta: 'direccion', enviado: fac.fecha, respondio: fac.fecha + 60000, intentos: 1 };

    // Las notas de crédito de lo que ya se devolvió o anuló. La última anulación hecha dentro
    // del plazo, de un comprobante que el cliente no se llevó, se dio de baja.
    var notas = [];
    var deBaja = elec.filter(function (v) { return v.anulada; }).reverse().find(function (v) { return ((v.anuladaEl || v.fecha) - v.fecha) / 86400000 <= D.bajaDias; });
    elec.forEach(function (v) {
      var porDia = {}, acum = {};
      (v.devoluciones || []).forEach(function (d) { var k = C.diasHasta(d.fecha); (porDia[k] = porDia[k] || []).push(d); });
      Object.keys(porDia).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k) {
        var ds = porDia[k], suma = 0;
        ds.forEach(function (d) { acum[d.linea] = (acum[d.linea] || 0) + d.cant; suma += d.monto; });
        var todo = v.lineas.every(function (l, i) { return (acum[i] || 0) >= l.cant; });
        var din = (v.cobros || []).find(function (c) { return c.tipo === 'devolucion' && C.diasHasta(c.fecha) === k; });
        var h = (v.historial || []).find(function (x) { return C.diasHasta(x.fecha) === k && /^Devol/.test(x.texto); });
        notas.push({ v: v, uso: todo ? 'devolucion-total' : 'devolucion', fecha: ds[0].fecha, monto: suma, detalle: ds[0].motivo, quien: h ? h.quien : null,
          lineas: ds.map(function (d) { return { linea: d.linea, cant: d.cant, monto: d.monto }; }), dinero: din ? { medio: din.medio, monto: -din.monto, vale: din.vale || null } : null });
      });
      if (v.anulada && v !== deBaja) {
        var resta = C.totalVenta(v) - C.devuelto(v);
        var ha = (v.historial || []).find(function (x) { return /^Anulada/.test(x.texto); });
        if (resta > 0.005) notas.push({ v: v, uso: 'anulacion', fecha: v.anuladaEl || v.fecha + 3600000, monto: resta, lineas: lineasRestantes(v), dinero: null, quien: ha ? ha.quien : null });
      }
    });
    notas.sort(function (a, b) { return a.fecha - b.fecha; }).forEach(function (x) {
      var serie = D.seriesSunat.nota[x.v.comp], mot = motivoPorUso(x.uso), quien = x.quien || x.v.vendedor;
      s.notas.push({ id: tomarNumero(s, serie), serie: serie, venta: x.v.id, modifica: x.v.id, comp: x.v.comp, cliente: x.v.cliente, sede: x.v.sede, motivo: mot.id, detalle: x.detalle || '',
        monto: redondo(x.monto), lineas: x.lineas, dinero: x.dinero, deuda: 0, fecha: x.fecha, quien: quien, estado: 'aceptado', enviado: x.fecha, respondio: x.fecha + 60000,
        historial: [{ fecha: x.fecha, texto: 'Emitida: ' + mot.t.toLowerCase(), quien: quien }, { fecha: x.fecha + 60000, texto: 'SUNAT la aceptó', quien: null }] });
    });
    if (deBaja) {
      var fb = deBaja.anuladaEl || deBaja.fecha + 3600000;
      s.bajas.push({ doc: deBaja.id, comp: deBaja.comp, motivo: 'Se emitió dos veces', fecha: fb, quien: deBaja.vendedor, estado: 'aceptado', respondio: horaLista(fb) });
    }

    // Tres guías de remisión de ejemplo, una por cada motivo
    var t1 = D.transportistas[0], t2 = D.transportistas[1] || t1, sedeA = D.sedes[0], sedeB = D.sedes[1] || D.sedes[0];
    var GE = D.guiasEjemplo, conductor = D.personas.find(function (p) { return p.id === GE.conductor; }) || D.personas[0];
    var g1 = { motivo: 'sedes', dia: -5, partida: sedeA.id, llegada: { tipo: 'sede', id: sedeB.id, nombre: 'Sede ' + sedeB.nombre, direccion: sedeB.direccion },
      transporte: { modo: 'propio', placa: GE.vehiculo.placa, conductor: conductor.nombre, dni: GE.vehiculo.dni, licencia: GE.vehiculo.licencia },
      lineas: C.copia(GE.sedes) };
    var vF = C.venta(GE.venta) || elec.filter(function (v) { return v.comp === 'factura'; })[0];
    var cF = vF ? C.cliente(vF.cliente) : null;
    var g2 = vF ? { motivo: 'venta', dia: Math.min(0, C.diasHasta(vF.fecha) + 1), partida: vF.sede, venta: vF.id,
      llegada: { tipo: 'cliente', id: cF.id, nombre: cF.nombre, doc: cF.ruc ? 'RUC ' + cF.ruc : '', direccion: D.direccionesEjemplo[cF.id] || '' },
      transporte: { modo: 'tercero', ruc: t1.ruc, nombre: t1.nombre }, lineas: lineasDe(vF.lineas) } : null;
    var prov = C.proveedor(GE.proveedor);
    var g3 = { motivo: 'devolucion', dia: -1, partida: sedeA.id, llegada: { tipo: 'proveedor', id: prov.id, nombre: prov.nombre, doc: prov.ruc ? 'RUC ' + prov.ruc : '', direccion: D.direccionesEjemplo[prov.id] || '' },
      transporte: { modo: 'tercero', ruc: t2.ruc, nombre: t2.nombre }, lineas: C.copia(GE.devolucion) };
    var MIN = 60000, ejemplos = [g1, g2, g3].filter(Boolean).map(function (g) {
      return { motivo: g.motivo, partida: { sede: g.partida, direccion: C.sede(g.partida).direccion }, llegada: g.llegada, fecha: C.dia(g.dia, '09:30'), inicio: C.dia(g.dia, '10:00'),
        transporte: g.transporte, lineas: g.lineas, venta: g.venta || null, traslado: null, quien: GE.quien };
    });
    // Los traslados de ejemplo que ya salieron (canales.js) viajaron con su guía: una por traslado, con sus
    // prendas, su sede o su feria y cómo viajó. El traslado queda con el número de su guía.
    var o4 = C.ola4 ? C.ola4() : null;
    var esFeria = function (x) { return String(x).indexOf('feria-') === 0; };
    var puntoSede = function (id) { var sd = C.sede(id); return { tipo: 'sede', id: sd.id, nombre: 'Sede ' + sd.nombre, direccion: sd.direccion || '' }; };
    ((o4 && o4.traslados) || []).filter(function (t) { return t.conGuia && t.envio; }).forEach(function (t) {
      var idF = esFeria(t.de) ? t.de : esFeria(t.a) ? t.a : null, fe = idF ? (o4.ferias || []).find(function (x) { return 'feria-' + x.id === idF; }) : null;
      if (idF && !fe) return;
      var vuelve = !!idF && esFeria(t.de), sedeId = vuelve ? t.a : t.de;
      ejemplos.push({ motivo: idF ? 'feria' : 'sedes',
        partida: vuelve ? { sede: sedeId, feria: fe.id, nombre: fe.nombre, direccion: fe.lugar } : { sede: sedeId, direccion: C.sede(sedeId).direccion || '' },
        llegada: !idF ? puntoSede(t.a) : vuelve ? puntoSede(sedeId) : { tipo: 'feria', id: fe.id, nombre: fe.nombre, direccion: fe.lugar },
        fecha: t.envio.fecha - 20 * MIN, inicio: t.envio.fecha,
        transporte: t.transporte === 'tercero' ? { modo: 'tercero', ruc: t1.ruc, nombre: t1.nombre } : C.copia(g1.transporte),
        lineas: C.copia(t.lineas), venta: null, traslado: t.id, quien: t.envio.quien, deTraslado: t });
    });
    // Se numeran todas por fecha, como salen los correlativos
    ejemplos.sort(function (a, b) { return a.fecha - b.fecha; }).forEach(function (g) {
      var f = g.fecha, t = g.deTraslado;
      delete g.deTraslado;
      g.lineas = g.lineas.filter(function (l) { return C.producto(l.p); });
      g.id = tomarNumero(s, D.seriesSunat.guia);
      s.guias.push(Object.assign(g, { peso: pesoSugerido(g.lineas), estado: 'aceptado', enviado: f, respondio: f + MIN,
        historial: [{ fecha: f, texto: 'Emitida', quien: g.quien }, { fecha: f + MIN, texto: 'SUNAT la aceptó', quien: null }] }));
      if (t) t.guia = g.id;
    });

    // Las tiqueteras: las cajas con más de dos meses ya tienen la suya; la caja nueva, todavía no
    D.cajas.forEach(function (c) {
      var con = conexionDe(c.id), mod = D.tiqueteras.find(function (t) { return t.conexion === con && t.probada; });
      if (c.desde < -60 && mod) s.tiqueteras[c.id] = { modelo: mod.id, ancho: mod.anchos[0], cajon: mod.cajon, estado: 'conectada', desde: C.dia(Math.max(c.desde, -90), '09:00') };
    });
    return s;
  }

  /* ======================== Qué es cada cosa ======================== */
  function motivoNota(id) { return D.motivosNota.find(function (m) { return m.id === id; }) || D.motivosNota[0]; }
  function motivoPorUso(uso) { return D.motivosNota.find(function (m) { return m.uso === uso; }) || D.motivosNota[0]; }
  function motivoTraslado(id) { return D.motivosTraslado.find(function (m) { return m.id === id; }) || D.motivosTraslado[0]; }
  function modoTransporte(id) { return D.modosTransporte.find(function (m) { return m.id === id; }) || D.modosTransporte[0]; }
  function respuesta(id) { return id ? D.respuestasSunat.find(function (r) { return r.id === id; }) || null : null; }
  function nombreTipo(t) { var c = C.tipoComp(t); if (c) return c.nombre; var d = D.documentosSunat.find(function (x) { return x.id === t; }); return d ? d.nombre : t; }
  function conHora(t) { return String(t).replace(/\{hora\}/g, D.resumenHora); }
  function defEstado(id) { return D.estadosSunat.find(function (x) { return x.id === id; }) || D.estadosSunat[0]; }
  function estadoObj(id) { var d = defEstado(id); return { t: conHora(d.t), tono: d.tono, ic: d.ic }; }
  // El estado lleva su marca para cambiar solo, sin repintar la pantalla, cuando SUNAT responde
  function estadoHTML(id, docId) { return '<span data-o2-doc="' + e(docId) + '">' + C.estadoHTML(estadoObj(id)) + '</span>'; }
  function tonoAviso(tono) { return tono === 'ok' ? 'aviso ok' : tono === 'error' ? 'aviso error' : tono === 'aviso' ? 'aviso' : 'aviso info'; }
  function horaLista(ms) { var p = D.resumenHora.split(':'), d = new Date(ms); d.setHours(+p[0], +p[1], 0, 0); return d.getTime(); }
  function persona(id) { return id ? C.persona(id).nombre : 'Coddvisor'; }
  function monto(n) { return n < 0 ? '−' + C.soles(-n) : C.soles(n); }
  function minus(t) { return t ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
  function lineasRestantes(v) {
    var dev = {};
    (v.devoluciones || []).forEach(function (d) { if (d.linea != null) dev[d.linea] = (dev[d.linea] || 0) + d.cant; });
    return v.lineas.map(function (l, i) { var c = l.cant - (dev[i] || 0); return c > 0 ? { linea: i, cant: c, monto: redondo(c * l.precio - (l.desc || 0) * c / l.cant) } : null; }).filter(Boolean);
  }
  // Las prendas por producto, como las pide la guía: {p, cant: {clave: n}}. Acepta también [{p, v, cant}].
  function lineasDe(lineas) {
    var out = [];
    (lineas || []).forEach(function (l) {
      if (!l || !C.producto(l.p)) return;
      var x = out.find(function (o) { return o.p === l.p; });
      if (!x) { x = { p: l.p, cant: {} }; out.push(x); }
      if (l.cant && typeof l.cant === 'object') Object.keys(l.cant).forEach(function (k) { if (+l.cant[k] > 0) x.cant[k] = (x.cant[k] || 0) + (+l.cant[k]); });
      else { var k = l.v != null ? l.v : ''; if (+l.cant > 0) x.cant[k] = (x.cant[k] || 0) + (+l.cant); }
    });
    return out;
  }
  function prendasDe(lineas) { return lineas.reduce(function (a, l) { return a + Object.keys(l.cant).reduce(function (b, k) { return b + (+l.cant[k] || 0); }, 0); }, 0); }
  function pesoSugerido(lineas) {
    var kg = lineas.reduce(function (a, l) {
      var p = C.producto(l.p), por = D.pesoPrenda[p.cat] != null ? D.pesoPrenda[p.cat] : D.pesoPrenda.otra;
      return a + prendasDe([l]) * por;
    }, 0);
    return Math.round(kg * 10) / 10;
  }
  function kilos(n) { return String(n) + ' kg'; }
  function conexionDe(cajaId) {
    var caja = D.cajas.find(function (c) { return c.id === cajaId; }), nom = C.norm(caja ? caja.aparato : '');
    return (D.conexionTiquetera.find(function (x) { return nom.indexOf(x.si) >= 0; }) || D.conexionTiquetera[D.conexionTiquetera.length - 1]).conexion;
  }

  /* ---------- Cada documento ante SUNAT ---------- */
  function bajaDe(id) { return S().bajas.find(function (b) { return b.doc === id; }) || null; }
  function registro(id) {
    var s = S(), f = function (x) { return x.id === id; };
    return s.notas.find(f) || s.guias.find(f) || s.reemisiones.find(f) || null;
  }
  function estadoVentaSunat(v) {
    var b = bajaDe(v.id);
    if (b) return b.estado === 'aceptado' ? 'baja' : b.estado === 'en-lista' ? 'por-bajar' : b.estado;
    var x = S().envios[v.id];
    if (x) return x.estado;
    if (v.sinSubir) return 'por-enviar';
    // Lo vendido mientras el servicio de emisión no responde espera en cola
    var sv = S().servicio;
    return sv && sv.caido && v.fecha >= sv.desde ? 'en-cola' : 'aceptado';
  }
  // El registro de envío de un documento: el de una venta se crea al tocarlo
  function envioDe(id, crear) {
    var v = C.venta(id);
    if (v && esElec(v)) { var s = S(); if (!s.envios[id] && crear) s.envios[id] = { estado: estadoVentaSunat(v), intentos: 0 }; return s.envios[id] || null; }
    return registro(id);
  }
  function estadoId(id) {
    var v = C.venta(id);
    if (v && esElec(v)) return estadoVentaSunat(v);
    var r = registro(id);
    return r ? r.estado : 'aceptado';
  }
  function corregido(id) { var x = envioDe(id); return x && x.corregido ? x.corregido : null; }
  // El número que vale ante SUNAT para una venta: el de la boleta emitida de nuevo, si la hubo
  C.sunatNumero = function (v) { return corregido(v.id) || v.id; };
  function vigente(v) { var c = corregido(v.id); return c ? estadoId(c) : estadoVentaSunat(v); }
  // Una venta necesita nota de crédito si su comprobante vale ante SUNAT
  C.necesitaNota = function (v) { return esElec(v) && ['rechazado', 'baja', 'por-bajar'].indexOf(vigente(v)) < 0; };
  C.puedeDarDeBaja = function (v) {
    return C.necesitaNota(v) && !corregido(v.id) && -C.diasHasta(v.fecha) <= D.bajaDias &&
      !S().notas.some(function (n) { return n.venta === v.id; });
  };
  function llegadaTexto(g) { return g.llegada && g.llegada.nombre ? g.llegada.nombre : '—'; }
  function partidaTexto(g) { return g.partida.nombre || 'Sede ' + C.sede(g.partida.sede).nombre; }
  function docs() {
    var s = S(), out = [];
    C.E.ventas.forEach(function (v) {
      if (!esElec(v)) return;
      out.push({ id: v.id, clase: 'venta', tipo: v.comp, fecha: v.fecha, total: C.totalVenta(v), quien: C.cliente(v.cliente).nombre, venta: v.id, sede: v.sede, estado: estadoVentaSunat(v) });
    });
    s.reemisiones.forEach(function (r) {
      var v = C.venta(r.venta); if (!v) return;
      out.push({ id: r.id, clase: 'reemision', tipo: v.comp, fecha: r.fecha, total: C.totalVenta(v), quien: C.cliente(v.cliente).nombre, venta: v.id, sede: v.sede, estado: r.estado });
    });
    s.notas.forEach(function (n) { out.push({ id: n.id, clase: 'nota', tipo: 'nota', fecha: n.fecha, total: -n.monto, quien: C.cliente(n.cliente).nombre, venta: n.venta, sede: n.sede, estado: n.estado }); });
    s.guias.forEach(function (g) { out.push({ id: g.id, clase: 'guia', tipo: 'guia', fecha: g.fecha, total: null, quien: llegadaTexto(g), sede: g.partida.sede, estado: g.estado }); });
    return out.sort(function (a, b) { return b.fecha - a.fecha; });
  }
  function pendientes() { return docs().filter(function (d) { return d.estado === 'por-enviar'; }); }
  function sinCorregir(d) { return d.estado === 'rechazado' && !corregido(d.id); }
  // Lo que todavía no llegó a SUNAT: sin internet en la caja o en cola porque el servicio de emisión no responde
  function esperaEnvio(estado) { return estado === 'por-enviar' || estado === 'en-cola'; }
  // Lo de hoy, y lo que queda por resolver de cualquier día, para Inicio y la cabecera de Comprobantes.
  // «pendientes»: lo hecho sin internet. «enCola»: lo que espera al servicio de emisión, que se
  // reintenta solo; «cercaPlazo», cuántos de los dos ya están cerca del plazo de SUNAT.
  C.resumenSunat = function () {
    var ds = docs(), hoy = ds.filter(function (d) { return C.diasHasta(d.fecha) === 0; });
    return {
      enviados: hoy.filter(function (d) { return !esperaEnvio(d.estado) && d.estado !== 'por-salir'; }).length,
      esperando: ds.filter(function (d) { return d.estado === 'enviado'; }).length,
      pendientes: ds.filter(function (d) { return d.estado === 'por-enviar'; }).length,
      enCola: ds.filter(function (d) { return d.estado === 'en-cola'; }).length,
      cercaPlazo: ds.filter(function (d) { var pl = esperaEnvio(d.estado) && plazoDe(d); return pl && pl.cerca; }).length,
      rechazados: ds.filter(sinCorregir).length
    };
  };

  /* ---------- El servicio de emisión y el plazo de SUNAT (RNF-DIS-03, propuesto) ----------
     Si el servicio de emisión no responde, lo emitido queda en cola y se
     reintenta solo. Lo que espera envío dice cuántos días le quedan. */
  function caido() { var sv = S().servicio; return !!(sv && sv.caido); }
  // Cómo sigue un documento que termina de salir: sin internet, en cola o enviado a SUNAT
  function salida(f) {
    if (C.sinRed()) return { estado: 'por-enviar', causa: 'sin-internet', listoEn: null, enviado: null };
    if (caido()) return { estado: 'en-cola', causa: 'servicio', listoEn: null, enviado: null };
    return { estado: 'enviado', causa: null, listoEn: Date.now() + 2500, enviado: f };
  }
  // Un documento nuevo nace «por salir»: espera unos segundos para poder deshacerlo (Propuesta)
  function nace() { return { estado: 'por-salir', saleEn: Date.now() + D.saleEnSegundos * 1000, listoEn: null, enviado: null, causa: null }; }
  function plazoDe(d) {
    var r = d.clase === 'nota' ? registro(d.id) : null, p = D.plazosSunat[r ? r.comp : d.tipo];
    if (!p) return null;
    var n = C.diasHasta(d.fecha) + p.dias;
    return { dias: n, hasta: C.dia(n, '23:59'), cerca: n <= D.plazoAviso, propuesta: !!p.propuesta };
  }
  // El que vence antes, de una lista de documentos
  function plazoMasCorto(lista) {
    return lista.map(plazoDe).filter(Boolean).sort(function (a, b) { return a.dias - b.dias; })[0] || null;
  }
  function cortoPlazo(pl) { return pl.dias < 0 ? 'pasó el plazo' : pl.dias === 0 ? 'vence hoy' : pl.dias === 1 ? 'queda 1 día' : 'quedan ' + pl.dias + ' días'; }
  var PROPUESTA = ' <span class="etiqueta">Propuesta</span>';
  // «Plazo de SUNAT: quedan 7 días, hasta el …», en ámbar si queda poco
  function plazoHTML(pl, antes) {
    if (!pl) return '';
    var t = 'Plazo de SUNAT: ' + cortoPlazo(pl) + (pl.dias >= 0 ? ', hasta el ' + C.fecha(pl.hasta) : ', el ' + C.fecha(pl.hasta)) + '.' + (pl.cerca && antes ? ' ' + antes : '');
    return (pl.cerca ? '<b class="o2-cerca">' + e(t) + '</b>' : e(t)) + (pl.cerca || pl.propuesta ? PROPUESTA : '');
  }
  // Lo que está en cola, con su registro de envío (el de una venta se crea al tocarlo)
  function registrosEnCola() {
    return docs().filter(function (d) { return d.estado === 'en-cola'; }).map(function (d) { return (d.clase === 'venta' && bajaDe(d.id)) || envioDe(d.id, true); }).filter(Boolean);
  }
  // El servicio vuelve: lo que estaba en cola sale a SUNAT
  function vuelveServicio(quien) {
    var s = S(), f = C.ahora(), lista = registrosEnCola();
    if (s.servicio) { s.servicio.caido = false; s.servicio.volvio = f; }
    lista.forEach(function (x, i) {
      Object.assign(x, { estado: 'enviado', enviado: f, listoEn: Date.now() + 1800 + i * 400, causa: null });
      x.intentos = (x.intentos || 0) + 1;
      if (x.historial) x.historial.push({ fecha: f, texto: 'El servicio de emisión respondió: salió a SUNAT', quien: quien || null });
    });
    return lista.length;
  }

  /* ---------- SUNAT responde: lo enviado pasa a aceptado a los pocos segundos ---------- */
  function revisar() {
    var E = C.E;
    if (!E || !E.o2) return;
    var s = E.o2, ya = Date.now(), cambio = false;
    // Pasado el tiempo para deshacer, lo «por salir» sale: a SUNAT, a la cola o espera internet
    function salir(x) {
      if (x && x.estado === 'por-salir' && x.saleEn <= ya) {
        // La nota de un comprobante que todavía no llegó a SUNAT espera con él
        var r = salida(C.ahora()), dep = x.modifica ? estadoId(x.modifica) : null;
        if (r.estado === 'enviado' && esperaEnvio(dep)) r = { estado: dep, causa: 'comprobante', listoEn: null, enviado: null };
        Object.assign(x, r); x.saleEn = null; cambio = true;
        if (x.historial) x.historial.push({ fecha: C.ahora(), texto: x.estado === 'enviado' ? 'Salió a SUNAT' : 'Quedó ' + minus(defEstado(x.estado).t), quien: null });
      }
    }
    s.notas.forEach(function (x) { salir(x); }); s.guias.forEach(function (x) { salir(x); }); s.reemisiones.forEach(function (x) { salir(x); });
    s.bajas.forEach(function (b) { salir(b); });
    // Si el servicio de emisión no responde, se reintenta solo cada tantos minutos
    var sv = s.servicio;
    if (sv && sv.caido && (sv.proximo || 0) <= ya) {
      sv.intentos = (sv.intentos || 0) + 1; sv.ultimo = C.ahora(); sv.proximo = ya + D.reintentoMinutos * 60000; cambio = true;
      if (sv.intentos >= D.maquetaVuelveAlIntento) vuelveServicio();
    }
    function ver(x) {
      if (x && x.estado === 'enviado' && x.listoEn && x.listoEn <= ya) {
        x.estado = x.resultado || 'aceptado'; x.listoEn = null; x.respondio = C.ahora(); cambio = true;
        if (x.historial) x.historial.push({ fecha: x.respondio, texto: x.estado === 'aceptado' ? 'SUNAT la aceptó' : 'SUNAT respondió: ' + minus(defEstado(x.estado).t), quien: null });
      }
    }
    Object.keys(s.envios).forEach(function (k) { ver(s.envios[k]); });
    s.notas.forEach(ver); s.guias.forEach(ver); s.reemisiones.forEach(ver); s.bajas.forEach(ver);
    s.bajas.forEach(function (b) { if (b.estado === 'en-lista' && horaLista(b.fecha) <= C.ahora()) { b.estado = 'aceptado'; b.respondio = horaLista(b.fecha); cambio = true; } });
    if (cambio) { C.guardar(); repintar(); }
  }
  function repintar() {
    document.querySelectorAll('[data-o2-doc]').forEach(function (el) { el.innerHTML = C.estadoHTML(estadoObj(estadoId(el.dataset.o2Doc))); });
    var h = document.getElementById('o2-hoy'); if (h) h.innerHTML = textoHoy();
    var a = document.getElementById('o2-atencion'); if (a) a.innerHTML = atencionHTML();
    if (document.getElementById('o2-res')) pintarRes();
    var sv = document.getElementById('o2-sunat-venta'); if (sv) { var v = C.venta(sv.dataset.venta); if (v) sv.outerHTML = C.sunatVenta(v); }
  }
  setInterval(revisar, 1000);

  /* ======================== Lo que se hace ======================== */
  // Una nota de crédito sale sola a SUNAT. o: {venta, uso | motivo, monto, lineas, dinero, deuda, detalle, autorizo}
  C.emitirNota = function (o) {
    var s = S(), v = o.venta, f = C.ahora(), quien = C.E.sesion.persona;
    var mot = o.motivo ? motivoNota(o.motivo) : motivoPorUso(o.uso), serie = D.seriesSunat.nota[v.comp], id = siguiente(serie);
    var n = Object.assign({ id: id, serie: serie, venta: v.id, modifica: C.sunatNumero(v), comp: v.comp, cliente: v.cliente, sede: v.sede, motivo: mot.id, detalle: o.detalle || '',
      monto: redondo(o.monto), lineas: o.lineas || [], dinero: o.dinero || null, deuda: redondo(o.deuda || 0), fecha: f, quien: quien, autorizo: o.autorizo || null,
      historial: [{ fecha: f, texto: 'Emitida: ' + mot.t.toLowerCase() + (o.autorizo ? '. Autorizó ' + C.persona(o.autorizo).nombre : ''), quien: quien }] }, nace());
    s.notas.push(n);
    v.historial.push({ fecha: f, texto: 'Nota de crédito ' + id + ' por ' + C.soles(n.monto) + ': ' + mot.t.toLowerCase(), quien: quien });
    C.guardar();
    return n;
  };
  /* Deshacer un documento solo vale mientras no salió («por salir»). No se
     borra: pasa a la lista de lo deshecho, con su porqué, y su número vuelve
     a la serie porque SUNAT nunca lo recibió. Devuelve si se pudo. */
  function deshacerDoc(lista, x, serie, tambien) {
    if (!x || (x.estado !== 'por-salir' && x.estado !== tambien) || lista.indexOf(x) < 0) return false;
    var s = S();
    lista.splice(lista.indexOf(x), 1);
    x.estado = 'deshecho'; x.saleEn = null;
    if (x.historial) x.historial.push({ fecha: C.ahora(), texto: 'Se deshizo antes de salir a SUNAT', quien: C.E.sesion.persona });
    (s.deshechos = s.deshechos || []).push(x);
    if (serie) devolverNumero(serie, x.id);
    C.guardar();
    return true;
  }
  function yaSalio() { C.aviso('Ya salió a SUNAT y no se puede deshacer.', { icono: 'info' }); }
  C.quitarNota = function (id) {
    var s = S(), n = s.notas.find(function (x) { return x.id === id; });
    return deshacerDoc(s.notas, n, n && n.serie);
  };
  // Dar de baja: la boleta va en la lista del día; la factura sale al momento, pasado el tiempo para deshacer
  function porLista(comp) { return D.bajaPorLista.indexOf(comp) >= 0; }
  C.darDeBaja = function (v, motivoTxt) {
    var f = C.ahora(), lista = porLista(v.comp);
    var b = Object.assign({ doc: v.id, comp: v.comp, motivo: motivoTxt, fecha: f, quien: C.E.sesion.persona }, lista ? { estado: 'en-lista', listoEn: null } : nace());
    S().bajas.push(b);
    v.historial.push({ fecha: f, texto: lista ? 'Se da de baja ante SUNAT: va en la lista del día, que sale a las ' + D.resumenHora : 'Se da de baja ante SUNAT: la baja sale en unos segundos', quien: C.E.sesion.persona });
    C.guardar();
    return b;
  };
  // Al anular una venta electrónica: nota de crédito o baja, según si el cliente se llevó el comprobante
  C.sunatAlAnular = function (v, entrego, motivoTxt, autorizo) {
    if (!C.necesitaNota(v)) return null;
    if (entrego === 'no' && C.puedeDarDeBaja(v)) {
      var b = C.darDeBaja(v, motivoTxt);
      // La de la lista del día se deshace mientras la lista no sale; la otra, mientras está por salir
      return { texto: porLista(v.comp) ? 'Se da de baja a las ' + D.resumenHora + '.' : 'La baja sale a SUNAT en unos segundos.', deshacer: function () { return deshacerDoc(S().bajas, b, null, 'en-lista'); } };
    }
    var resta = redondo(C.totalVenta(v) - C.devuelto(v));
    if (resta <= 0.005) return null;
    // Las prendas van en la nota solo si suman lo que se anula (una nota a mano pudo bajar el monto)
    var lr = lineasRestantes(v), cuadra = Math.abs(lr.reduce(function (a, l) { return a + l.monto; }, 0) - resta) < 0.01;
    var n = C.emitirNota({ venta: v, uso: 'anulacion', monto: resta, lineas: cuadra ? lr : [], detalle: motivoTxt, autorizo: autorizo });
    return { texto: 'Se emitió la nota de crédito ' + n.id + '.', nota: n.id, deshacer: function () { return C.quitarNota(n.id); } };
  };
  C.yaSalioASunat = yaSalio;

  // Enviar de nuevo lo que está por enviar, o volver a preguntar lo que espera respuesta
  function reenviar(ids) {
    if (C.sinRed()) { C.aviso('Esta caja no tiene internet. Se envían solos cuando vuelva.', { icono: 'wifi-off' }); return; }
    var f = C.ahora(), n = 0, preguntas = 0, cola = 0;
    ids.forEach(function (id, i) {
      var x = envioDe(id, true);
      if (!x || (x.estado !== 'por-enviar' && x.estado !== 'enviado')) return;
      // Lo que ya está en SUNAT no se envía otra vez: se le pregunta de nuevo
      var era = x.estado === 'enviado';
      if (era) { x.listoEn = Date.now() + 1800 + i * 400; preguntas++; }
      else if (caido()) { Object.assign(x, { estado: 'en-cola', causa: 'servicio', listoEn: null }); x.intentos = (x.intentos || 0) + 1; cola++; }
      else { Object.assign(x, { estado: 'enviado', enviado: f, listoEn: Date.now() + 1800 + i * 400, causa: null }); x.intentos = (x.intentos || 0) + 1; }
      if (x.historial) x.historial.push({ fecha: f, texto: era ? 'Se preguntó de nuevo a SUNAT' : x.estado === 'en-cola' ? 'Salió de la caja; quedó en cola' : 'Se envió de nuevo', quien: C.E.sesion.persona });
      n++;
    });
    C.guardar(); C.cerrarTodo(); C.resolver();
    if (!n) return;
    if (preguntas === n) C.aviso('Le preguntamos de nuevo a SUNAT. Responde en unos segundos.', { icono: 'refresh' });
    else if (cola) C.aviso('Salió de la caja, pero el servicio de emisión no responde: ' + (cola === 1 ? 'queda' : 'quedan') + ' en cola y se reintenta solo.', { icono: 'refresh' });
    else C.aviso(n === 1 ? 'Se envió a SUNAT. Responde en unos segundos.' : 'Se enviaron ' + n + ' documentos a SUNAT. Responde en unos segundos.', { icono: 'send' });
  }
  // Reintentar ahora lo que está en cola: en la maqueta, el servicio responde
  function reintentar() {
    if (C.sinRed()) { C.aviso('Esta caja no tiene internet. Se reintenta solo cuando vuelva.', { icono: 'wifi-off' }); return; }
    var sv = S().servicio; if (sv) { sv.intentos = (sv.intentos || 0) + 1; sv.ultimo = C.ahora(); }
    var n = vuelveServicio(C.E.sesion.persona);
    C.guardar(); C.cerrarTodo(); C.resolver();
    C.aviso('El servicio de emisión respondió. ' + (n === 1 ? 'El documento en cola salió a SUNAT.' : 'Los ' + n + ' documentos en cola salieron a SUNAT.'), { icono: 'send' });
  }

  /* ---------- Corregir un rechazado: se emite de nuevo con otro número ---------- */
  function abrirCorregir(id) {
    var v = C.venta(id), x = envioDe(id), r = x && respuesta(x.respuesta);
    if (!v || !x || !r) return;
    var cli = C.cliente(v.cliente), fmt = D.docsFormato[r.arreglo] || {}, campo = fmt.nombre, largo = fmt.largo, tipo = nombreTipo(v.comp).toLowerCase();
    C.panel({
      titulo: 'Corregir la ' + tipo + ' ' + id,
      html: '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span><b>' + e(r.t) + '</b>' + (x.dato ? ' Se envió con «<span class="mono">' + e(x.dato) + '</span>».' : '') + '</span></p>' +
        '<p class="medio">' + e(r.hacer) + '</p>' +
        (r.arreglo ? '<div class="campo"><label for="o2-dato">' + campo + ' de ' + e(cli.nombre) + '</label><input class="control mono" id="o2-dato" data-foco inputmode="numeric" maxlength="' + largo + '" value="' + e(x.dato || '') + '">' +
          '<div class="campo__msg" id="o2-dato-msg" aria-live="polite"></div></div>' : '') +
        '<p class="suave chico">La ' + tipo + ' rechazada queda en la lista, sin valor. La venta no cambia.</p>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" data-accion="o2-corregir-ok" data-id="' + e(id) + '">' + C.ic('send') + 'Emitir de nuevo</button>'
    });
  }
  C.acciones['o2-corregir-ok'] = function (el) {
    var v = C.venta(el.dataset.id), x = envioDe(v.id), r = respuesta(x.respuesta), inp = document.getElementById('o2-dato'), dato = inp ? inp.value.replace(/\D/g, '') : '';
    if (r.arreglo && !new RegExp(D.formatosGuia[r.arreglo]).test(dato)) {
      inp.setAttribute('aria-invalid', 'true'); inp.focus();
      document.getElementById('o2-dato-msg').innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(D.docsFormato[r.arreglo].falta) + '</span></p>';
      return;
    }
    var antes = C.copia(v), f = C.ahora(), quien = C.E.sesion.persona, comp = v.comp, tipo = nombreTipo(comp).toLowerCase();
    if (C.E.contadores[comp] == null) C.E.contadores[comp] = 1;
    var nuevo = C.numeroVenta({ comp: comp, numero: C.E.contadores[comp]++ });
    var re = Object.assign({ id: nuevo, venta: v.id, fecha: f, dato: dato, quien: quien,
      historial: [{ fecha: f, texto: 'Emitida de nuevo, en lugar de la ' + v.id + ' que SUNAT rechazó', quien: quien }] }, nace());
    S().reemisiones.push(re); x.corregido = nuevo; x.fueRechazado = true;
    v.historial.push({ fecha: f, texto: 'SUNAT rechazó la ' + tipo + ' ' + v.id + '. Se emitió de nuevo como ' + nuevo + ' con el ' + D.docsFormato[r.arreglo].nombre + ' corregido', quien: quien });
    C.guardar(); C.cerrarTodo(); C.resolver();
    C.aviso('Se emitió la ' + tipo + ' ' + nuevo + '. Sale sola a SUNAT en unos segundos.', { icono: 'send', boton: 'Deshacer', fn: function () {
      // Solo mientras no salió: queda en lo deshecho y su número vuelve a la serie
      if (!deshacerDoc(S().reemisiones, re, null)) { yaSalio(); return; }
      delete x.corregido; delete x.fueRechazado;
      if (C.E.contadores[comp] - 1 === +nuevo.split('-')[1]) C.E.contadores[comp]--;
      C.E.ventas[C.E.ventas.indexOf(v)] = antes; C.guardar(); C.resolver();
    } });
  };

  /* ======================== Comprobantes (ola 2) ========================
     Todo lo enviado a SUNAT, con su estado en palabras del dueño: lo de hoy
     en una línea, lo que necesita atención, la lista con filtros, cada día
     (con la lista del día) y las bajas. */
  var FECHAS = [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['7', 'Últimos 7 días'], ['30', 'Últimos 30 días'], ['todo', 'Todas']];
  function filtro() { return S().filtro; }
  function pasa(d, f, sinEstado) {
    if (!sinEstado && f.estado !== 'todos' && d.estado !== f.estado) return false;
    if (f.tipo !== 'todos' && d.tipo !== f.tipo) return false;
    var n = C.diasHasta(d.fecha);
    if (f.fecha === 'hoy' && n !== 0) return false;
    if (f.fecha === 'ayer' && n !== -1) return false;
    if (f.fecha === '7' && n < -6) return false;
    if (f.fecha === '30' && n < -29) return false;
    if (f.q && !C.coincide(d.id + ' ' + d.quien + ' ' + (d.venta || ''), f.q)) return false;
    return true;
  }
  function textoHoy() {
    var r = C.resumenSunat();
    // «Hoy» cuenta lo de hoy; «Por resolver», lo de cualquier día que todavía no está bien
    return '<b class="peso">Hoy:</b> ' + C.cuenta(r.enviados, 'enviado', 'enviados') + '. <b class="peso">Por resolver:</b> ' + C.cuenta(r.pendientes, 'por enviar', 'por enviar') + ', ' + C.cuenta(r.rechazados, 'rechazado', 'rechazados') + '.' +
      // Lo que está en cola no pide nada a la persona: se dice aparte (RNF-DIS-03)
      (r.enCola ? ' ' + C.cuenta(r.enCola, 'en cola, sale solo', 'en cola, salen solos') + '.' : '') +
      (r.esperando ? ' ' + (r.esperando === 1 ? 'Uno espera' : C.numero(r.esperando) + ' esperan') + ' respuesta de SUNAT.' : '');
  }
  function fila(ic, tono, titulo, texto, fin) {
    return '<div class="fila-ajuste"><span class="tarea__ico' + (tono ? ' ' + tono : '') + '">' + C.ic(ic) + '</span><span class="fila-ajuste__texto"><b>' + titulo + '</b>' +
      (texto ? '<span class="suave chico">' + texto + '</span>' : '') + '</span>' + (fin ? '<span class="fila-ajuste__fin">' + fin + '</span>' : '') + '</div>';
  }
  /* Una guía de remisión que su plan no trae sigue en la lista como dato, sin enlace: lo que el plan
     no trae no aparece, pero lo que ya se emitió no se esconde (8-dic-2026) */
  function seAbre(d) { return d.clase !== 'guia' || C.abre('guia-' + d.id); }
  function atencionHTML() {
    var ds = docs(), filas = [];
    ds.filter(sinCorregir).forEach(function (d) {
      var x = envioDe(d.id), r = x && respuesta(x.respuesta);
      filas.push(fila('alert', 'tono-error', e(nombreTipo(d.tipo)) + ' <span class="mono">' + e(d.id) + '</span> rechazada', e(r ? r.t : 'SUNAT no la aceptó.') + ' ' + e(d.quien) + ', ' + C.diaHora(d.fecha).toLowerCase() + '.',
        d.clase === 'venta' && r && r.arreglo ? '<button class="btn btn-principal" data-accion="o2-corregir" data-id="' + e(d.id) + '">' + C.ic('pencil') + 'Corregir</button>' : seAbre(d) ? '<button class="btn btn-2" data-accion="o2-doc" data-id="' + e(d.id) + '">Ver qué pasó</button>' : ''));
    });
    var pe = ds.filter(function (d) { return d.estado === 'por-enviar'; });
    if (pe.length) {
      var cajas = [], desde = Infinity;
      pe.forEach(function (d) {
        var x = envioDe(d.id), c = x && x.caja ? D.cajas.find(function (k) { return k.id === x.caja; }) : null, n = c ? c.nombre : 'la caja de ' + C.sede(d.sede).nombre;
        if (cajas.indexOf(n) < 0) cajas.push(n);
        desde = Math.min(desde, d.fecha);
      });
      filas.push(fila('wifi-off', 'tono-aviso', C.cuenta(pe.length, 'documento por enviar', 'documentos por enviar'),
        'Se hicieron sin internet en ' + e(cajas.join(' y ')) + ', desde las ' + C.hora(desde) + '. Salen solos cuando vuelva el internet. ' +
          plazoHTML(plazoMasCorto(pe), 'Conecte esa caja a internet antes.'),
        '<button class="btn btn-2" data-accion="o2-reenviar-todo">' + C.ic('send') + 'Enviar ahora</button>'));
    }
    // El servicio de emisión no responde: lo que espera en cola, sin que nadie tenga que hacer nada (RNF-DIS-03)
    var cola = ds.filter(function (d) { return d.estado === 'en-cola'; });
    if (cola.length) {
      var sv = S().servicio || {}, plc = plazoMasCorto(cola);
      filas.push(fila('refresh', plc && plc.cerca ? 'tono-aviso' : '', C.cuenta(cola.length, 'documento en cola', 'documentos en cola') + ': el servicio de emisión no responde',
        (sv.desde ? 'No responde desde ' + e(C.diaHora(sv.desde).toLowerCase()) + '. ' : '') + 'No tiene que hacer nada: se reintenta solo cada ' + C.cuenta(D.reintentoMinutos, 'minuto', 'minutos') +
          (sv.ultimo && sv.ultimo >= (sv.desde || 0) ? ' (el último intento, a las ' + C.hora(sv.ultimo) + ')' : '') + ' y sale apenas vuelva. ' + plazoHTML(plc) + (plc && (plc.cerca || plc.propuesta) ? '' : PROPUESTA),
        '<button class="btn btn-2" data-accion="o2-reintentar">' + C.ic('refresh') + 'Reintentar ahora</button>'));
    }
    var lentos = ds.filter(function (d) { var x = envioDe(d.id); return d.estado === 'enviado' && x && !x.listoEn; });
    if (lentos.length) {
      filas.push(fila('clock', '', C.cuenta(lentos.length, 'documento espera', 'documentos esperan') + ' respuesta de SUNAT',
        'SUNAT está demorando. Lo seguimos intentando solos; si quiere, vuelva a preguntar.',
        '<button class="btn btn-2" data-accion="o2-reenviar" data-ids="' + e(lentos.map(function (d) { return d.id; }).join(',')) + '">' + C.ic('refresh') + 'Preguntar de nuevo</button>'));
    }
    if (!filas.length) return '<p class="aviso ok">' + C.ic('circle-check', 'ic-16') + '<span>Todo llegó bien a SUNAT. No tiene nada pendiente.</span></p>';
    return '<section class="tarjeta-plana" aria-label="Lo que necesita su atención"><div class="lista-simple">' + filas.join('') + '</div></section>';
  }

  C.ruta('comprobantes', function () {
    var s = S(), pend = pendientes().length;
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Comprobantes', acciones:
        '<a class="btn btn-2" href="#guias">' + C.ic('truck') + '<span class="solo-compu">Guías de remisión</span><span class="solo-cel">Guías</span></a>' +
        '<button class="btn btn-2" data-accion="o2-nota-mano">' + C.ic('file-minus') + '<span class="solo-compu">Corregir una venta (nota de crédito)</span><span class="solo-cel">Corregir venta</span></button>' +
        (pend ? '<button class="btn btn-principal" data-accion="o2-reenviar-todo">' + C.ic('send') + 'Enviar lo pendiente<span class="cuenta">' + pend + '</span></button>' : ''),
        bajada: '<span id="o2-hoy">' + textoHoy() + '</span>' }) +
      '<div id="o2-atencion">' + atencionHTML() + '</div>' +
      C.pestanas('o2-comp', [['lista', 'Todos'], ['dias', 'Cada día'], ['bajas', 'Bajas']], s.pestana) +
      '<div id="o2-comp" class="bloque"></div>' +
    '</div>';
    C.pantalla({ titulo: 'Comprobantes', activo: 'ventas', html: html });
    pintarPestana();
  });
  function pintarPestana() {
    var s = S(), cont = document.getElementById('o2-comp');
    if (!cont) return;
    if (s.pestana === 'dias') { cont.innerHTML = diasHTML(); return; }
    if (s.pestana === 'bajas') { cont.innerHTML = bajasHTML(); return; }
    var f = filtro(), opt = function (val, txt, act) { return '<option value="' + val + '"' + (act === val ? ' selected' : '') + '>' + e(txt) + '</option>'; };
    var tipos = D.comprobantes.filter(function (c) { return c.electronico; }).map(function (c) { return [c.id, c.nombre]; })
      // La guía se ofrece como filtro si su plan la trae o si ya hay guías emitidas (lo emitido no se esconde)
      .concat(D.documentosSunat.filter(function (d) { return d.id !== 'guia' || C.abre('guias') || S().guias.length; }).map(function (d) { return [d.id, d.nombre]; }));
    cont.innerHTML = '<div class="chips chips-desliza" id="o2-chips" role="group" aria-label="Estado ante SUNAT"></div>' +
      '<div class="filtros o2-filtros">' +
        '<div class="campo"><label for="o2-q">Buscar</label><div class="control-ico">' + C.ic('search') +
          '<input class="control" id="o2-q" data-entrada="o2-f" data-campo="q" value="' + e(f.q) + '" placeholder="Número o cliente"></div></div>' +
        '<div class="campo"><label for="o2-tipo">Tipo</label><select class="control" id="o2-tipo" data-cambio="o2-f" data-campo="tipo">' + opt('todos', 'Todos', f.tipo) +
          tipos.map(function (t) { return opt(t[0], t[1], f.tipo); }).join('') + '</select></div>' +
        '<div class="campo"><label for="o2-fecha">Fecha</label><select class="control" id="o2-fecha" data-cambio="o2-f" data-campo="fecha">' +
          FECHAS.map(function (x) { return opt(x[0], x[1], f.fecha); }).join('') + '</select></div>' +
      '</div>' +
      '<div id="o2-res"></div>';
    pintarRes();
  }
  function pintarRes() {
    var f = filtro(), base = docs().filter(function (d) { return pasa(d, f, true); });
    var lista = base.filter(function (d) { return f.estado === 'todos' || d.estado === f.estado; });
    var cuenta = {};
    base.forEach(function (d) { cuenta[d.estado] = (cuenta[d.estado] || 0) + 1; });
    var chips = [['todos', 'Todos', base.length]].concat(D.estadosSunat.filter(function (x) { return cuenta[x.id] || x.id === f.estado; }).map(function (x) { return [x.id, conHora(x.corto), cuenta[x.id] || 0]; }));
    document.getElementById('o2-chips').innerHTML = chips.map(function (c) {
      return '<button class="chip" aria-pressed="' + (f.estado === c[0]) + '" data-accion="o2-estado" data-valor="' + c[0] + '">' + e(c[1]) + '<span class="cuenta">' + C.numero(c[2]) + '</span></button>';
    }).join('');
    var res = document.getElementById('o2-res');
    if (!lista.length) {
      res.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: 'file-text', titulo: 'No hay documentos con estos filtros', texto: 'Pruebe con otras fechas o quite los filtros para ver todos.',
        boton: '<button class="btn btn-2" data-accion="o2-quitar-filtros">' + C.ic('x') + 'Quitar filtros</button>' }) + '</div>';
      return;
    }
    var paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    if (f.pagina > paginas) f.pagina = paginas;
    var desde = (f.pagina - 1) * POR_PAGINA, pag = lista.slice(desde, desde + POR_PAGINA);
    res.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Número</th><th>Fecha</th><th>Cliente o destino</th><th class="der">Total</th><th>Ante SUNAT</th></tr></thead><tbody>' +
      pag.map(function (d) {
        var ab = seAbre(d);
        return '<tr' + (ab ? ' class="clic" data-accion="o2-doc" data-id="' + e(d.id) + '"' : '') + '>' +
          '<td><div class="doble">' + (ab ? '<button class="o2-num mono" data-accion="o2-doc" data-id="' + e(d.id) + '">' + e(d.id) + '</button>' : '<span class="o2-num o2-num--dato mono">' + e(d.id) + '</span>') + '<span>' + e(nombreTipo(d.tipo)) + '</span></div></td>' +
          '<td><div class="doble"><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.diaCorto(d.fecha) + '</span><span class="num">' + C.hora(d.fecha) + '</span></div></td>' +
          '<td>' + e(d.quien) + '</td>' +
          '<td class="der num peso">' + (d.total == null ? '' : monto(d.total)) + '</td>' +
          '<td class="celda-estado">' + estadoHTML(d.estado, d.id) + extraEstado(d) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + pag.map(function (d) {
        var ab = seAbre(d), tag = ab ? 'a' : 'div';
        return '<' + tag + ' class="fila-movil"' + (ab ? ' href="#comprobantes" data-accion="o2-doc" data-id="' + e(d.id) + '"' : '') + '><b class="fila-movil__titulo">' + e(d.quien) + '</b><b class="fila-movil__monto num">' + (d.total == null ? '' : monto(d.total)) + '</b>' +
          '<span class="fila-movil__estado">' + estadoHTML(d.estado, d.id) + plazoLista(d) + '</span><span class="fila-movil__meta suave chico">' + e(nombreTipo(d.tipo)) + ' <span class="mono">' + e(d.id) + '</span>, ' + C.diaHora(d.fecha) + '</span></' + tag + '>';
      }).join('') + '</div>' +
      '<div class="paginas"><span>' + C.numero(desde + 1) + ' a ' + C.numero(desde + pag.length) + ' de ' + C.numero(lista.length) + '</span>' +
        '<span style="display:flex;gap:4px">' +
        '<button class="btn-ico" data-accion="o2-pagina" data-valor="-1" aria-label="Página anterior"' + (f.pagina <= 1 ? ' disabled' : '') + '>' + C.ic('chevron-left') + '</button>' +
        '<button class="btn-ico" data-accion="o2-pagina" data-valor="1" aria-label="Página siguiente"' + (f.pagina >= paginas ? ' disabled' : '') + '>' + C.ic('chevron-right') + '</button></span></div>' +
    '</div>';
  }
  function extraEstado(d) {
    var c = corregido(d.id);
    return (c ? '<span class="suave chico o2-sub">Se emitió de nuevo: <span class="mono">' + e(c) + '</span></span>' : '') + plazoLista(d);
  }
  // Debajo del estado de lo que espera envío: cuántos días le quedan, en ámbar si son pocos
  function plazoLista(d) {
    var pl = esperaEnvio(d.estado) ? plazoDe(d) : null;
    return pl ? '<span class="chico o2-sub' + (pl.cerca ? ' o2-cerca' : ' suave') + '">Plazo: ' + cortoPlazo(pl) + '</span>' : '';
  }

  /* ---------- Cada día: lo enviado, lo rechazado y la lista del día ---------- */
  function diasHTML() {
    var ds = docs(), s = S(), dias = [];
    for (var n = 0; n >= -13; n--) {
      var del = ds.filter(function (d) { return C.diasHasta(d.fecha) === n; });
      var rech = del.filter(function (d) { var x = envioDe(d.id); return d.estado === 'rechazado' || (x && x.fueRechazado); }).length;
      // Lo que no salió: sin internet, en cola o todavía por salir
      var pend = del.filter(function (d) { return esperaEnvio(d.estado) || d.estado === 'por-salir'; }).length;
      var bajas = s.bajas.filter(function (b) { return C.diasHasta(b.fecha) === n && porLista(b.comp); });
      dias.push({ n: n, total: del.length, rech: rech, pend: pend, bajas: bajas, fecha: C.dia(n) });
    }
    var tot = dias.reduce(function (a, x) { return a + x.total - x.pend; }, 0), totR = dias.reduce(function (a, x) { return a + x.rech; }, 0);
    var cerraron = dias.filter(function (x) { return x.n < 0 && x.pend; }).length;
    function lista(x) {
      if (!x.bajas.length) return 'Sin bajas';
      var ok = x.bajas.every(function (b) { return b.estado === 'aceptado'; });
      return C.cuenta(x.bajas.length, 'baja', 'bajas') + (ok ? ', enviada a las ' : ', sale a las ') + D.resumenHora;
    }
    function nombreDia(x) { return x.n === 0 ? 'Hoy' : x.n === -1 ? 'Ayer' : C.fechaLarga(x.fecha); }
    return '<section class="cifras" aria-label="Los últimos 14 días">' +
        '<div class="cifra"><span class="rotulo">Aceptados a la primera, 14 días</span><b>' + C.pct(tot ? (tot - totR) / tot : 1) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Documentos enviados</span><b>' + C.numero(tot) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Rechazados</span><b>' + C.numero(totR) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Días que cerraron con algo por enviar</span><b>' + C.numero(cerraron) + '</b></div>' +
      '</section>' +
      '<section class="tarjeta-plana" aria-label="Cómo se envía"><div class="lista-simple">' +
        fila('send', '', 'Cada documento sale solo, apenas lo emite', 'No espera al final del día. SUNAT responde en unos minutos.') +
        fila('list', '', 'La lista del día', 'Es lo que SUNAT llama resumen diario. Lleva las boletas que dio de baja ese día y sale sola a las ' + D.resumenHora + '. <span class="etiqueta">Propuesta</span>') +
        fila('clock', '', 'Cada día cierra en cero', 'Si al cerrar la caja queda algo por enviar, se lo decimos ahí mismo. <span class="etiqueta">Propuesta</span>') +
      '</div></section>' +
      '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Día</th><th class="der">Enviados</th><th class="der">Rechazados</th><th class="der">Por enviar</th><th>Lista del día</th></tr></thead><tbody>' +
        dias.map(function (x) {
          return '<tr><td>' + e(nombreDia(x)) + '</td><td class="der num">' + C.numero(x.total - x.pend) + '</td><td class="der num">' + (x.rech ? '<span class="estado error">' + C.numero(x.rech) + '</span>' : '0') + '</td>' +
            '<td class="der num">' + (x.pend ? '<span class="estado aviso">' + C.numero(x.pend) + '</span>' : '0') + '</td><td' + (x.bajas.length ? '' : ' class="suave"') + '>' + lista(x) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + dias.map(function (x) {
          return '<div class="fila-movil"><b class="fila-movil__titulo">' + e(nombreDia(x)) + '</b><b class="fila-movil__monto num">' + C.cuenta(x.total - x.pend, 'enviado', 'enviados') + '</b>' +
            '<span class="fila-movil__estado">' + C.estadoHTML(x.rech ? { t: C.cuenta(x.rech, 'rechazado', 'rechazados'), tono: 'error', ic: 'alert' } : x.pend ? { t: C.cuenta(x.pend, 'por enviar', 'por enviar'), tono: 'aviso', ic: 'wifi-off' } : { t: 'Todo aceptado', tono: 'ok', ic: 'circle-check' }) + '</span>' +
            '<span class="fila-movil__meta suave chico">Lista del día: ' + minus(lista(x)) + '</span></div>';
        }).join('') + '</div></div>';
  }

  /* ---------- Las bajas ---------- */
  function bajasHTML() {
    var bajas = S().bajas.slice().sort(function (a, b) { return b.fecha - a.fecha; });
    return '<section class="tarjeta-plana" aria-label="Qué es dar de baja"><div class="lista-simple">' +
        fila('ban', '', 'Dar de baja es anular un comprobante ante SUNAT', 'Se hace al anular una venta cuyo comprobante el cliente no se llevó, hasta ' + C.cuenta(D.bajaDias, 'día', 'días') + ' después de emitido. Si se lo llevó o pasó el plazo, se emite una nota de crédito.') +
        fila('list', '', 'Las boletas, en la lista del día; las facturas, al momento', 'La lista del día sale sola a las ' + D.resumenHora + '. Hasta entonces, la boleta sigue valiendo. <span class="etiqueta">Propuesta</span>') +
      '</div></section>' +
      (bajas.length ? '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Comprobante</th><th>Emitido</th><th>Dado de baja</th><th>Por qué</th><th>Ante SUNAT</th></tr></thead><tbody>' +
        bajas.map(function (b) {
          var v = C.venta(b.doc);
          return '<tr class="clic" data-accion="o2-doc" data-id="' + e(b.doc) + '"><td><div class="doble"><button class="o2-num mono" data-accion="o2-doc" data-id="' + e(b.doc) + '">' + e(b.doc) + '</button><span>' + e(nombreTipo(b.comp)) + (v ? ', ' + e(C.cliente(v.cliente).nombre) : '') + '</span></div></td>' +
            '<td class="num">' + (v ? C.diaCorto(v.fecha) : '—') + '</td><td class="num">' + C.diaHora(b.fecha) + '</td><td>' + e(b.motivo) + '</td><td>' + estadoHTML(estadoId(b.doc), b.doc) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + bajas.map(function (b) {
          return '<a class="fila-movil" href="#comprobantes" data-accion="o2-doc" data-id="' + e(b.doc) + '"><b class="fila-movil__titulo">' + e(b.motivo) + '</b><b class="fila-movil__monto num"></b>' +
            '<span class="fila-movil__estado">' + estadoHTML(estadoId(b.doc), b.doc) + '</span><span class="fila-movil__meta suave chico">' + e(nombreTipo(b.comp)) + ' <span class="mono">' + e(b.doc) + '</span>, ' + C.diaHora(b.fecha) + '</span></a>';
        }).join('') + '</div></div>'
      : '<div class="tabla-caja">' + C.vacio({ icono: 'ban', titulo: 'No ha dado de baja ningún comprobante', texto: 'Para dar de baja uno, anule su venta y marque que el cliente no se llevó el comprobante.' }) + '</div>');
  }

  /* ---------- Un comprobante, en un panel ---------- */
  function abrirDoc(id) {
    var d = docs().find(function (x) { return x.id === id; });
    if (!d) return;
    if (d.clase === 'nota') { C.ir('nota-' + id); return; }
    if (d.clase === 'guia') { if (seAbre(d)) C.ir('guia-' + id); return; }
    var v = C.venta(d.venta), x = envioDe(id) || {}, r = respuesta(x.respuesta), def = defEstado(d.estado), cli = C.cliente(v.cliente), b = bajaDe(id), c = corregido(id);
    var doc = cli.ruc ? 'RUC ' + cli.ruc : cli.dni ? 'DNI ' + (x.dato && r && r.arreglo === 'dni' ? x.dato : cli.dni) : '';
    var pie = '';
    if (sinCorregir(d) && r && r.arreglo) pie = '<button class="btn btn-principal" data-accion="o2-corregir" data-id="' + e(id) + '">' + C.ic('pencil') + 'Corregir</button>';
    else if (d.estado === 'por-enviar') pie = '<button class="btn btn-principal" data-accion="o2-reenviar" data-ids="' + e(id) + '">' + C.ic('send') + 'Enviar ahora</button>';
    else if (d.estado === 'en-cola') pie = '<button class="btn btn-2" data-accion="o2-reintentar">' + C.ic('refresh') + 'Reintentar ahora</button>';
    else if (d.estado === 'enviado' && !x.listoEn && !b) pie = '<button class="btn btn-2" data-accion="o2-reenviar" data-ids="' + e(id) + '">' + C.ic('refresh') + 'Preguntar de nuevo</button>';
    else if (!v.anulada && C.necesitaNota(v) && (d.clase === 'reemision' || !c)) {
      pie = (C.puedeDarDeBaja(v) && d.clase === 'venta' ? '<button class="btn btn-2" data-accion="o2-baja" data-id="' + e(v.id) + '">' + C.ic('ban') + 'Dar de baja</button>' : '') +
        '<button class="btn btn-2" data-accion="o2-nota-mano" data-venta="' + e(v.id) + '">' + C.ic('file-minus') + 'Corregir una venta (nota de crédito)</button>';
    }
    var pl = esperaEnvio(d.estado) ? plazoDe(d) : null;
    C.panel({
      titulo: nombreTipo(d.tipo) + ' ' + id,
      html: '<p class="' + tonoAviso(def.tono) + '">' + C.ic(def.ic, 'ic-16') + '<span><b>' + e(conHora(def.t)) + '.</b> ' + e(conHora(def.d)) + '</span></p>' +
        // Lo que espera envío: cuántos días le quedan ante SUNAT (RNF-DIS-03)
        (pl ? '<p class="' + (pl.cerca ? 'aviso' : 'aviso info') + '">' + C.ic('calendar', 'ic-16') + '<span>' + plazoHTML(pl, d.estado === 'por-enviar' ? 'Conecte esa caja a internet antes.' : '') + '</span></p>' : '') +
        (r ? '<section class="tarjeta-plana o2-respuesta"><b class="peso">' + (r.tipo === 'rechazo' ? 'Por qué lo rechazó' : 'Qué anotó SUNAT') + '</b><p>' + e(r.t) + (x.dato ? ' Se envió con «<span class="mono">' + e(x.dato) + '</span>».' : '') + '</p>' +
          '<b class="peso">Qué hacer</b><p>' + e(r.hacer) + '</p>' +
          '<details class="desplegable"><summary>' + C.ic('message', 'ic-16') + 'Lo que respondió SUNAT' + C.ic('chevron-down', 'ic-16 chev') + '</summary><p class="suave chico">«' + e(r.sunat) + '»</p></details></section>' : '') +
        (c ? '<p class="aviso info">' + C.ic('refresh', 'ic-16') + '<span>Se emitió de nuevo como <button class="enlace mono" data-accion="o2-doc" data-id="' + e(c) + '">' + e(c) + '</button>.</span></p>' : '') +
        (d.clase === 'reemision' ? '<p class="aviso info">' + C.ic('refresh', 'ic-16') + '<span>Reemplaza a la ' + e(nombreTipo(d.tipo).toLowerCase()) + ' <span class="mono">' + e(v.id) + '</span>, que SUNAT rechazó.</span></p>' : '') +
        (b ? '<p class="medio">Se dio de baja porque: ' + e(minus(b.motivo)) + '.</p>' : '') +
        '<dl class="resumen-filas">' +
          '<dt>Cliente</dt><dd>' + e(cli.nombre) + (doc ? '<br><span class="suave chico">' + e(doc) + '</span>' : '') + '</dd>' +
          '<dt>Emitido</dt><dd class="num">' + C.fecha(d.fecha) + ', ' + C.hora(d.fecha) + '</dd>' +
          '<dt>Total</dt><dd class="num peso">' + C.soles(d.total) + '</dd>' +
          '<dt>Sede</dt><dd>' + e(C.sede(d.sede).nombre) + '</dd>' +
          (x.enviado ? '<dt>Se envió</dt><dd class="num">' + C.diaHora(x.enviado) + (x.intentos > 1 ? ', ' + x.intentos + ' veces' : '') + '</dd>' : '') +
          (x.respondio ? '<dt>SUNAT respondió</dt><dd class="num">' + C.diaHora(x.respondio) + '</dd>' : '') +
          (d.estado === 'en-cola' && S().servicio && S().servicio.ultimo && S().servicio.ultimo >= (S().servicio.desde || 0) ? '<dt>Último intento</dt><dd class="num">' + C.diaHora(S().servicio.ultimo) + ', se reintenta solo</dd>' : '') +
        '</dl>' +
        '<a class="btn btn-2 btn-ancho" href="#venta-' + e(v.id) + '">' + C.ic('receipt') + 'Ver la venta</a>' +
        '<div class="botones">' +
          '<button class="btn btn-2" data-accion="o2-descargar" data-que="PDF" data-id="' + e(id) + '">' + C.ic('download') + 'PDF</button>' +
          '<button class="btn btn-2" data-accion="o2-descargar" data-que="archivo que recibió SUNAT (XML)" data-id="' + e(id) + '">' + C.ic('file-code') + 'Archivo de SUNAT</button>' +
        '</div>',
      pie: pie || null
    });
  }

  Object.assign(C.acciones, {
    'pestana-o2-comp': function (valor) { S().pestana = valor; C.guardar(); pintarPestana(); },
    'o2-estado': function (el) { var f = filtro(); f.estado = el.dataset.valor; f.pagina = 1; C.guardar(); pintarRes(); },
    'o2-f': function (el) { var f = filtro(); f[el.dataset.campo] = el.value; f.pagina = 1; C.guardar(); pintarRes(); },
    'o2-quitar-filtros': function () { Object.assign(filtro(), { estado: 'todos', tipo: 'todos', fecha: 'todo', q: '', pagina: 1 }); C.guardar(); pintarPestana(); },
    'o2-pagina': function (el) { filtro().pagina += +el.dataset.valor; pintarRes(); document.getElementById('contenido').scrollTo({ top: 0 }); },
    'o2-doc': function (el, ev) { if (ev && el.tagName === 'TR' && ev.target.closest('button, a')) return; C.cerrarTodo(); abrirDoc(el.dataset.id); },
    'o2-reenviar-todo': function () { reenviar(pendientes().map(function (d) { return d.id; })); },
    'o2-reenviar': function (el) { reenviar((el.dataset.ids || el.dataset.id).split(',')); },
    'o2-reintentar': function () { reintentar(); },
    'o2-corregir': function (el) { C.cerrarTodo(); abrirCorregir(el.dataset.id); },
    'o2-baja': function (el) { var v = C.venta(el.dataset.id); C.cerrarTodo(); if (C.abrirAnular) C.abrirAnular(v, null, { entrego: 'no' }); },
    'o2-descargar': function (el) { C.aviso('En el sistema real se descarga el ' + el.dataset.que + ' de ' + el.dataset.id + '.', { icono: 'download' }); },
    'o2-nota-mano': function (el) { C.cerrarTodo(); C.notaAMano(el.dataset.venta || null); }
  });

  /* ---------- Una nota de crédito a mano: un descuento después de vender u otro ajuste ----------
     Devolver y anular emiten la suya solos, desde la venta. Aquí se elige el
     comprobante, el motivo y el monto; si el cliente ya pagó, se le devuelve. */
  function saldoNota(v) { return redondo(C.totalVenta(v) - C.devuelto(v)); }
  function candidatas(q) {
    return C.E.ventas.filter(function (v) { return !v.anulada && C.necesitaNota(v) && saldoNota(v) > 0.005 && (!q || C.coincide(v.id + ' ' + C.sunatNumero(v) + ' ' + C.cliente(v.cliente).nombre, q)); })
      .sort(function (a, b) { return b.fecha - a.fecha; }).slice(0, 6);
  }
  function basta(valor) { var m = C.miembro(C.E.sesion.persona); return valor === 'no' || !!(m && C.puede(m.rol, valor)); }
  C.notaAMano = function (ventaId) {
    var motivos = D.motivosNota.filter(function (m) { return m.aMano && m.aplica !== false; });
    var st = { v: ventaId ? C.venta(ventaId) : null, fija: !!ventaId, motivo: motivos[0].id, monto: 0, linea: 0, medio: 'efectivo', detalle: '' };
    var raiz;
    C.panel({
      titulo: 'Corregir una venta (nota de crédito)',
      html: '<div id="o2-nm" class="bloque"></div>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="o2-nm-ok" aria-disabled="true">Elija el comprobante</button>',
      alMontar: function (el) {
        raiz = el;
        el.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-nm-venta]');
          if (b) { st.v = C.venta(b.dataset.nmVenta); st.monto = 0; pintar(); return; }
          if (ev.target.closest('[data-nm-cambiar]')) { st.v = null; pintar(); return; }
          var m = ev.target.closest('[data-nm-motivo]');
          if (m) { st.motivo = m.dataset.nmMotivo; pintar(); }
        });
        el.querySelector('#o2-nm-ok').addEventListener('click', function () { if (this.getAttribute('aria-disabled') !== 'true') emitir(); });
        pintar();
      }
    });
    function cuentas() {
      var v = st.v, mot = motivoNota(st.motivo), max = saldoNota(v);
      if (mot.aMano === 'linea') { var l = v.lineas[st.linea]; max = Math.min(max, l ? l.cant * l.precio - (l.desc || 0) : 0); }
      var deuda = C.porCobrar(v), cobrado = Math.max(0, C.cobrado(v));
      var baja = Math.min(st.monto, deuda), aDev = redondo(Math.min(cobrado, Math.max(0, st.monto - baja)));
      return { mot: mot, max: redondo(max), deuda: deuda, baja: redondo(baja), aDev: aDev };
    }
    function pintar() {
      var cont = raiz.querySelector('#o2-nm'), ok = raiz.querySelector('#o2-nm-ok');
      if (!st.v) {
        cont.innerHTML = '<p class="medio">Para un descuento después de vender u otro ajuste. Si le devolvieron prendas o anula la venta, hágalo desde la venta: la nota sale sola.</p>' +
          '<div class="campo"><label for="o2-nm-q">¿De qué comprobante?</label><div class="control-ico">' + C.ic('search') + '<input class="control" id="o2-nm-q" data-foco autocomplete="off" placeholder="Número o cliente"></div></div>' +
          '<div id="o2-nm-lista" class="opciones opciones-lista"></div>';
        var q = cont.querySelector('#o2-nm-q');
        q.addEventListener('input', function () { lista(q.value.trim()); });
        lista('');
        q.focus();
        ok.innerHTML = 'Elija el comprobante'; ok.setAttribute('aria-disabled', 'true');
        return;
      }
      var v = st.v, cli = C.cliente(v.cliente), k = cuentas(), regla = C.regla('devolver-dinero');
      cont.innerHTML = '<div class="tarjeta-plana o2-elegido"><span class="prod__texto"><b>' + e(nombreTipo(v.comp)) + ' <span class="mono">' + e(C.sunatNumero(v)) + '</span></b><span>' + e(cli.nombre) + ', ' + C.fecha(v.fecha) + '. Total ' + C.soles(C.totalVenta(v)) +
          (C.devuelto(v) ? ', ya bajó ' + C.soles(C.devuelto(v)) : '') + '.</span></span>' + (st.fija ? '' : '<button type="button" class="enlace" data-nm-cambiar>Cambiar</button>') + '</div>' +
        '<div class="campo"><span class="campo__rotulo" id="o2-nm-r">¿Por qué?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="o2-nm-r">' + motivos.map(function (m) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (m.id === st.motivo) + '" data-nm-motivo="' + m.id + '"><span class="opcion__texto"><b>' + e(m.t) + '</b><span>Para SUNAT: ' + m.id + ', ' + e(m.sunat.toLowerCase()) + '</span></span></button>';
        }).join('') + '</div></div>' +
        (k.mot.aMano === 'linea' ? '<div class="campo"><label for="o2-nm-linea">¿Qué prenda?</label><select class="control" id="o2-nm-linea">' + v.lineas.map(function (l, i) {
          var p = C.producto(l.p);
          return '<option value="' + i + '"' + (i === st.linea ? ' selected' : '') + '>' + e(p.nombre) + (l.v ? ', ' + e(C.etiquetaVariante(p, l.v)) : '') + ' (' + C.soles(l.cant * l.precio - (l.desc || 0)) + ')</option>';
        }).join('') + '</select></div>' : '') +
        '<div class="campo"><label for="o2-nm-monto">¿Cuánto baja?</label><input class="control control-monto" id="o2-nm-monto" inputmode="decimal" placeholder="' + e(C.soles(0)) + '" value="' + (st.monto ? e(C.soles(st.monto)) : '') + '">' +
          '<span class="campo__nota">Hasta ' + C.soles(k.max) + '.</span><div class="campo__msg" id="o2-nm-monto-msg" aria-live="polite"></div></div>' +
        (k.mot.pideDetalle ? '<div class="campo"><label for="o2-nm-det">Detalle</label><input class="control" id="o2-nm-det" maxlength="80" value="' + e(st.detalle) + '" placeholder="Por ejemplo: se cobró la bolsa"></div>' : '') +
        '<div id="o2-nm-dinero"></div>' +
        // La nota de quién la autoriza sale solo si a quien la emite se lo van a pedir (regla «nota-a-mano»)
        (basta(C.regla('nota-a-mano')) ? '' : '<p class="aviso info">' + C.ic('key-round', 'ic-16') + '<span>Una nota de crédito baja lo vendido: la autoriza ' + e(C.permisoDef(C.regla('nota-a-mano')).quien) + (C.conPin('autoriza') ? ' con su PIN.' : '.') + PROPUESTA + '</span></p>');
      var inp = cont.querySelector('#o2-nm-monto');
      inp.addEventListener('input', function () { var n = C.leerMonto(inp.value); st.monto = isNaN(n) ? 0 : n; inp.removeAttribute('aria-invalid'); cont.querySelector('#o2-nm-monto-msg').innerHTML = ''; dinero(); });
      inp.addEventListener('change', function () { if (st.monto) inp.value = C.soles(st.monto); });
      var sl = cont.querySelector('#o2-nm-linea'); if (sl) sl.addEventListener('change', function () { st.linea = +sl.value; pintar(); });
      var det = cont.querySelector('#o2-nm-det'); if (det) det.addEventListener('input', function () { st.detalle = det.value; det.removeAttribute('aria-invalid'); });
      dinero();
      function dinero() {
        var k2 = cuentas(), html = '', d = cont.querySelector('#o2-nm-dinero');
        if (st.monto > 0) {
          if (k2.aDev > 0 && regla === 'nunca') html = '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span>Su tienda no devuelve dinero. Puede bajar hasta ' + C.soles(k2.deuda) + ', lo que debe. Lo cambia el dueño en «Reglas de su tienda».</span></p>';
          else if (k2.aDev > 0) {
            var medios = ['efectivo'].concat(v.cobros.filter(function (c) { return c.monto > 0 && c.medio !== 'efectivo'; }).map(function (c) { return c.medio; })).filter(function (x, i, a) { return a.indexOf(x) === i; });
            if (medios.indexOf(st.medio) < 0) st.medio = medios[0];
            html = '<div class="campo"><label for="o2-nm-medio">' + (k2.baja > 0 ? 'Baja lo que debe, ' + C.soles(k2.baja) + ', y le devuelve ' + C.soles(k2.aDev) + '. ¿Cómo?' : 'Le devuelve ' + C.soles(k2.aDev) + '. ¿Cómo?') + '</label>' +
              '<select class="control" id="o2-nm-medio">' + medios.map(function (x) { return '<option value="' + x + '"' + (x === st.medio ? ' selected' : '') + '>' + (C.medio(x).lugar === 'caja' ? 'En ' + e(C.medio(x).nombre.toLowerCase()) + ', de la caja' : 'Por ' + e(C.medio(x).nombre)) + '</option>'; }).join('') + '</select></div>' +
              (regla !== 'no' && !basta(regla) ? '<p class="suave chico">Devolver dinero se hace con autorización, según las reglas de su tienda.</p>' : '');
          } else html = '<p class="campo__nota">Baja lo que le debe ' + e(cli.nombre) + ': de ' + C.soles(k2.deuda) + ' a ' + C.soles(k2.deuda - k2.baja) + '. No se devuelve dinero.</p>';
        }
        d.innerHTML = html;
        var sm = d.querySelector('#o2-nm-medio'); if (sm) sm.addEventListener('change', function () { st.medio = sm.value; });
        var bloqueado = st.monto <= 0 || (k2.aDev > 0 && regla === 'nunca');
        ok.innerHTML = st.monto > 0 ? C.ic('file-minus') + 'Emitir nota por ' + C.soles(st.monto) : 'Escriba cuánto baja';
        ok.setAttribute('aria-disabled', String(bloqueado));
      }
    }
    function lista(q) {
      var cand = candidatas(q), box = raiz.querySelector('#o2-nm-lista');
      box.innerHTML = cand.length ? cand.map(function (v) {
        return '<button type="button" class="opcion opcion-alta" data-nm-venta="' + e(v.id) + '"><span class="opcion__texto"><b><span class="mono">' + e(C.sunatNumero(v)) + '</span>, ' + e(C.cliente(v.cliente).nombre) + '</b><span>' + C.diaHora(v.fecha) + ', ' + C.soles(C.totalVenta(v)) + '</span></span></button>';
      }).join('') : '<p class="suave">' + (q ? 'No hay comprobantes con «' + e(q) + '».' : 'No tiene comprobantes para corregir con una nota.') + '</p>';
    }
    function emitir() {
      var v = st.v, k = cuentas(), inp = raiz.querySelector('#o2-nm-monto');
      if (st.monto > k.max + 0.005) {
        inp.setAttribute('aria-invalid', 'true'); inp.focus();
        raiz.querySelector('#o2-nm-monto-msg').innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Puede bajar hasta ' + C.soles(k.max) + '.</span></p>';
        return;
      }
      if (k.mot.pideDetalle && !st.detalle.trim()) { var det = raiz.querySelector('#o2-nm-det'); det.setAttribute('aria-invalid', 'true'); det.focus(); det.placeholder = 'Escriba el motivo'; return; }
      var pasos = [{ accion: 'emitir una nota de crédito por ' + C.soles(st.monto), regla: 'nota-a-mano', porque: 'Una nota de crédito baja lo vendido. Por eso se autoriza.' }];
      if (k.aDev > 0) pasos.push({ accion: 'devolver ' + C.soles(k.aDev), regla: 'devolver-dinero' });
      // Cada autorización con su persona (C.enCadena, ventas.js): la nota dice quién autorizó emitirla, y quién autorizó
      // devolver el dinero queda dicho aparte, en la nota y en la venta. Un paso que no pidió nada no nombra a nadie
      C.enCadena(pasos, function (ultimo, por) {
        var antes = C.copia(v), f = C.ahora(), lin = k.mot.aMano === 'linea' ? [{ linea: st.linea, cant: 0, monto: st.monto }] : [];
        var n = C.emitirNota({ venta: v, motivo: st.motivo, monto: st.monto, lineas: lin, dinero: k.aDev > 0 ? { medio: st.medio, monto: k.aDev } : null, deuda: k.baja, detalle: st.detalle.trim(), autorizo: por['nota-a-mano'] || null });
        v.devoluciones.push({ linea: null, cant: 0, monto: redondo(st.monto), motivo: k.mot.t, fecha: f, tipo: 'nota', nota: n.id });
        if (k.aDev > 0) v.cobros.push({ medio: st.medio, monto: -k.aDev, fecha: f, tipo: 'devolucion' });
        if (por['devolver-dinero']) [n, v].forEach(function (x) { x.historial.push({ fecha: f, texto: 'La devolución de dinero la autorizó ' + C.persona(por['devolver-dinero']).nombre, quien: C.E.sesion.persona }); });
        C.guardar(); C.cerrarTodo(); C.resolver();
        C.aviso('Se emitió la nota de crédito ' + n.id + ' por ' + C.soles(st.monto) + '. Sale sola a SUNAT en unos segundos.', { icono: 'file-minus', boton: 'Deshacer', fn: function () {
          if (!C.quitarNota(n.id)) { yaSalio(); return; }
          C.E.ventas[C.E.ventas.indexOf(v)] = antes; C.guardar(); C.resolver();
        } });
      });
    }
  };

  /* ======================== Una nota de crédito (ola 2) ========================
     Por qué se emitió, qué baja, qué pasó con el dinero, su estado ante SUNAT
     y cómo se ve en papel. */
  function papelNota(n) {
    var neg = C.negocio(), sede = C.sede(n.sede), cli = C.cliente(n.cliente), mot = motivoNota(n.motivo), v = C.venta(n.venta), base = n.monto / (1 + D.igv);
    var lin = (n.lineas || []).filter(function (l) { return l.cant > 0 && v && v.lineas[l.linea]; });
    return '<div class="papel" aria-label="Vista previa de la nota de crédito"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="papel__cuerpo">' +
      '<div class="papel__neg"><div><b>' + e(neg.nombre) + '</b><span class="suave chico" style="display:block">RUC ' + e(neg.ruc || '—') + '<br>' + e(sede.direccion || 'Sede ' + sede.nombre) + '</span></div>' +
        '<div class="papel__tipo"><b class="peso">' + e(D.impresoComprobante.nota) + '</b><span class="mono suave" style="display:block">' + e(n.id) + '</span></div></div>' +
      '<div class="chico medio">' + e(cli.nombre) + (cli.ruc ? '<br>RUC ' + e(cli.ruc) : '') + '<br>' + C.fecha(n.fecha) + ', ' + C.hora(n.fecha) +
        '<br>Modifica: ' + e(nombreTipo(n.comp)) + ' <span class="mono">' + e(n.modifica || n.venta) + '</span><br>Motivo: ' + e(mot.sunat) + '</div>' +
      '<div class="papel__lineas">' + (lin.length ? lin.map(function (l) {
        var x = v.lineas[l.linea], p = C.producto(x.p);
        return '<div class="papel__linea"><div>' + l.cant + ' × ' + e(p.nombre) + (x.v ? '<span>' + e(C.etiquetaVariante(p, x.v)) + '</span>' : '') + '</div><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.soles(l.monto) + '</span></div>';
      }).join('') : '<div class="papel__linea"><div>' + e(mot.t) + '</div><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.soles(n.monto) + '</span></div>') + '</div>' +
      '<div class="papel__tot"><span class="medio">Valor</span><span class="num">' + C.soles(base) + '</span><span class="medio">IGV (' + C.pct(D.igv) + ')</span><span class="num">' + C.soles(n.monto - base) + '</span>' +
        '<span class="grande">Total</span><span class="grande num">' + C.soles(n.monto) + '</span></div>' +
    '</div></div>';
  }
  function historialHTML(lista) {
    return '<section class="tarjeta bloque" aria-label="Historial"><h2>Historial</h2><ol class="lista-simple" style="list-style:none;margin:0;padding:0">' +
      (lista || []).slice().reverse().map(function (h) {
        return '<li style="display:flex;gap:12px;padding:10px 0">' + C.ic('history', 'ic-16') + '<span style="flex:1">' + e(h.texto) + '<br><span class="suave chico">' + e(persona(h.quien)) + ', ' + C.fecha(h.fecha) + ' a las ' + C.hora(h.fecha) + '</span></span></li>';
      }).join('') + '</ol></section>';
  }
  function accionesDoc(id, est, rec) {
    return '<button class="btn btn-2" data-accion="o2-imprimir" data-id="' + e(id) + '">' + C.ic('printer') + 'Imprimir</button>' +
      '<button class="btn-ico btn-mas" data-accion="o2-menu-doc" data-id="' + e(id) + '" aria-haspopup="menu" aria-label="Más acciones">' + C.ic('ellipsis') + '</button>' +
      (est === 'por-enviar' ? '<button class="btn btn-principal" data-accion="o2-reenviar" data-ids="' + e(id) + '">' + C.ic('send') + 'Enviar ahora</button>'
        : est === 'en-cola' ? '<button class="btn btn-2" data-accion="o2-reintentar">' + C.ic('refresh') + 'Reintentar ahora</button>'
        : est === 'enviado' && rec && !rec.listoEn ? '<button class="btn btn-2" data-accion="o2-reenviar" data-ids="' + e(id) + '">' + C.ic('refresh') + 'Preguntar de nuevo</button>' : '');
  }
  function bajadaEstado(est, id) { return estadoHTML(est, id).replace('<span data-o2-doc', '<span class="o2-est-grande" data-o2-doc'); }

  C.ruta(/^nota-(.+)$/, function (id) {
    var n = S().notas.find(function (x) { return x.id === id; });
    if (!n) { C.rutas['no-existe'](); return; }
    var v = C.venta(n.venta), mot = motivoNota(n.motivo), cli = C.cliente(n.cliente);
    var lin = (n.lineas || []).filter(function (l) { return l.cant > 0 && v && v.lineas[l.linea]; });
    // Ola 3: si se devolvió con un vale, se dice y se enlaza
    var vale = n.dinero && n.dinero.vale && C.vale ? C.vale(n.dinero.vale) : null;
    var dineroTxt = vale ? 'Se le dio un vale por ' + C.soles(n.dinero.monto) + '.'
      : n.dinero ? 'Se le devolvió ' + C.soles(n.dinero.monto) + (C.medio(n.dinero.medio).lugar === 'caja' ? ' en ' + C.medio(n.dinero.medio).nombre.toLowerCase() + ', de la caja' : ' por ' + C.medio(n.dinero.medio).nombre.toLowerCase()) + '.' : '';
    var deudaTxt = n.deuda ? 'Bajó lo que debía en ' + C.soles(n.deuda) + '.' : '';
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['comprobantes', 'Comprobantes'], tituloHTML: '<span class="mono" style="font-size:.9em">' + e(n.id) + '</span>',
        bajada: bajadaEstado(n.estado, n.id) + '<span class="medio">Nota de crédito de la ' + e(nombreTipo(n.comp).toLowerCase()) + ' <a class="enlace mono" href="#venta-' + e(n.venta) + '">' + e(n.modifica || n.venta) + '</a> a ' + e(cli.nombre) +
          ', ' + C.fecha(n.fecha) + ' a las ' + C.hora(n.fecha) + '. La emitió ' + e(persona(n.quien)) + (n.autorizo ? ', autorizó ' + e(C.persona(n.autorizo).nombre) : '') + '.' +
          (esperaEnvio(n.estado) ? ' ' + plazoHTML(plazoDe({ clase: 'nota', id: n.id, tipo: 'nota', fecha: n.fecha })) : '') + '</span>',
        acciones: accionesDoc(n.id, n.estado, n) }) +
      '<div class="dos-col">' +
        '<div class="bloque">' +
          '<section class="tarjeta bloque" aria-labelledby="o2-t-por"><h2 id="o2-t-por">Por qué</h2><p>' + e(mot.t) + (n.detalle ? ': ' + e(minus(n.detalle)) : '') + '.</p>' +
            '<p class="suave chico">Para SUNAT: ' + mot.id + ', ' + e(mot.sunat.toLowerCase()) + '.</p></section>' +
          (lin.length ? '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-doc"><thead><tr><th>Producto</th><th class="der">Cantidad</th><th class="der">Importe</th></tr></thead><tbody>' +
            lin.map(function (l) {
              var x = v.lineas[l.linea], p = C.producto(x.p);
              return '<tr><td><a class="prod" href="#producto-' + p.id + '" style="text-decoration:none">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + (x.v ? e(C.etiquetaVariante(p, x.v)) : '') + '</span><span class="solo-cel num">' + C.prendas(l.cant) + ', ' + C.soles(l.monto) + '</span></span></a></td><td class="der num">' + l.cant + '</td><td class="der num peso">' + C.soles(l.monto) + '</td></tr>';
            }).join('') + '</tbody><tfoot><tr><td colspan="2" class="der">Total</td><td class="der num" style="font-size:18px">' + C.soles(n.monto) + '</td></tr></tfoot></table></div></div>'
            : '<section class="cifras"><div class="cifra"><span class="rotulo">Baja</span><b>' + C.soles(n.monto) + '</b></div></section>') +
          '<section class="tarjeta bloque" aria-labelledby="o2-t-din"><h2 id="o2-t-din">El dinero</h2><p>' + e([dineroTxt, deudaTxt].filter(Boolean).join(' ') || (mot.uso === 'anulacion' ? 'La venta se anuló. Si le habían pagado, el dinero se devolvió al anular.' : 'No se devolvió dinero.')) +
            (vale ? ' <a class="enlace" href="#vale-' + e(vale.id) + '">Ver el vale <span class="mono">' + e(vale.codigo) + '</span></a>' : '') + '</p></section>' +
          historialHTML(n.historial) +
        '</div>' +
        '<aside class="pegado">' + papelNota(n) + '</aside>' +
      '</div></div>';
    C.pantalla({ titulo: n.id, activo: 'comprobantes', html: html });
  });

  Object.assign(C.acciones, {
    'o2-imprimir': function (el) { C.avisoImprimir(el.dataset.id); },
    'o2-menu-doc': function (el) {
      var id = el.dataset.id, est = estadoId(id);
      C.menu(el, [
        { t: 'Descargar el PDF', icono: 'download', fn: function () { C.aviso('En el sistema real se descarga el PDF de ' + id + '.', { icono: 'download' }); } },
        { t: 'Descargar el archivo de SUNAT (XML)', icono: 'file-code', fn: function () { C.aviso('En el sistema real se descarga el XML de ' + id + ', el archivo que recibió SUNAT.', { icono: 'file-code' }); } }
      ].concat(est === 'aceptado' || est === 'observado' ? [{ t: 'Descargar la constancia de SUNAT', icono: 'circle-check', fn: function () { C.aviso('En el sistema real se descarga la constancia de SUNAT de ' + id + '.', { icono: 'download' }); } }] : [])
        .concat(['-', { t: 'Copiar el número', icono: 'copy', fn: function () { if (navigator.clipboard) navigator.clipboard.writeText(id).catch(function () {}); C.aviso('Número copiado: ' + id + '.', { icono: 'copy' }); } }]), 'der');
    }
  });

  /* ======================== Guías de remisión (ola 2) ========================
     La lista de guías, la guía nueva y cada guía con su estado ante SUNAT.
     La guía no mueve el stock: eso lo hacen el traslado, la venta o la
     devolución al proveedor. */
  function destinoTexto(g) { return partidaTexto(g) + ' a ' + llegadaTexto(g); }
  C.ruta('guias', function () {
    var s = S(), filtroG = s.guiasFiltro || 'todas';
    var todas = s.guias.slice().sort(function (a, b) { return b.fecha - a.fecha; });
    var lista = todas.filter(function (g) { return filtroG === 'todas' || g.estado === filtroG; });
    var cuenta = {}; todas.forEach(function (g) { cuenta[g.estado] = (cuenta[g.estado] || 0) + 1; });
    var chips = todas.length ? '<div class="chips chips-desliza" role="group" aria-label="Estado ante SUNAT">' +
      [['todas', 'Todas', todas.length]].concat(D.estadosSunat.filter(function (x) { return cuenta[x.id] || x.id === filtroG; }).map(function (x) { return [x.id, conHora(x.cortoF), cuenta[x.id] || 0]; })).map(function (c) {
        return '<button class="chip" aria-pressed="' + (filtroG === c[0]) + '" data-accion="o2-g-filtro" data-valor="' + c[0] + '">' + e(c[1]) + '<span class="cuenta">' + C.numero(c[2]) + '</span></button>';
      }).join('') + '</div>' : '';
    var cuerpo;
    if (!todas.length) {
      cuerpo = '<div class="tabla-caja">' + C.vacio({ icono: 'truck', titulo: 'Todavía no tiene guías', texto: 'Haga una cuando mande mercadería a otra sede, despache una venta o devuelva algo al proveedor.',
        boton: '<a class="btn btn-principal" href="#guia-nueva">' + C.ic('plus') + 'Nueva guía</a>' }) + '</div>';
    } else if (!lista.length) {
      cuerpo = '<div class="tabla-caja">' + C.vacio({ icono: 'search', titulo: 'No hay guías en este estado', boton: '<button class="btn btn-2" data-accion="o2-g-filtro" data-valor="todas">' + C.ic('x') + 'Ver todas</button>' }) + '</div>';
    } else {
      cuerpo = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Número</th><th>Sale</th><th>De dónde a dónde</th><th class="der">Prendas</th><th>Ante SUNAT</th></tr></thead><tbody>' +
        lista.map(function (g) {
          return '<tr class="clic" data-accion="o2-g-abrir" data-id="' + e(g.id) + '"><td><div class="doble"><a class="fila-enlace mono" href="#guia-' + e(g.id) + '">' + e(g.id) + '</a><span>' + e(motivoTraslado(g.motivo).t) + '</span></div></td>' +
            '<td><div class="doble"><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + C.diaCorto(g.inicio) + '</span><span class="num">' + C.hora(g.inicio) + '</span></div></td>' +
            '<td>' + e(destinoTexto(g)) + '</td><td class="der num">' + C.numero(prendasDe(g.lineas)) + '</td><td class="celda-estado">' + estadoHTML(g.estado, g.id) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="filas">' + lista.map(function (g) {
          return '<a class="fila-movil" href="#guia-' + e(g.id) + '"><b class="fila-movil__titulo">' + e(destinoTexto(g)) + '</b><b class="fila-movil__monto num">' + C.prendas(prendasDe(g.lineas)) + '</b>' +
            '<span class="fila-movil__estado">' + estadoHTML(g.estado, g.id) + '</span><span class="fila-movil__meta suave chico"><span class="mono">' + e(g.id) + '</span>, ' + e(motivoTraslado(g.motivo).t.toLowerCase()) + ', sale ' + C.diaCorto(g.inicio).toLowerCase() + '</span></a>';
        }).join('') + '</div></div>';
    }
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Guías de remisión', acciones: '<a class="btn btn-2" href="#comprobantes">' + C.ic('file-text') + 'Comprobantes</a><a class="btn btn-principal" href="#guia-nueva">' + C.ic('plus') + 'Nueva guía</a>',
        bajada: 'La guía acompaña la mercadería cuando sale de una sede. Se envía sola a SUNAT.' }) +
      chips + cuerpo + '</div>';
    C.pantalla({ titulo: 'Guías de remisión', activo: 'guias', html: html });
  });
  Object.assign(C.acciones, {
    'o2-g-filtro': function (el) { S().guiasFiltro = el.dataset.valor; C.guardar(); C.resolver(); },
    'o2-g-abrir': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('guia-' + el.dataset.id); }
  });

  /* ---------- La guía nueva: un borrador que se guarda solo ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(ms) { var d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function deIso(t) { var p = String(t).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 9, 0).getTime(); }
  function otraSede(id) { var o = D.sedes.find(function (s) { return s.id !== id; }); return o ? o.id : ''; }
  function nuevoBorrador() {
    var de = C.E.sesion.sede;
    return { motivo: 'sedes', de: de, a: otraSede(de), cliente: '', proveedor: '', feria: '', vuelta: '', direccion: '', venta: '', traslado: '', inicio: iso(C.HOY),
      modo: 'propio', placa: '', conductor: '', dni: '', licencia: '', ruc: '', transportista: '', peso: '', pesoTocado: false, lineas: [] };
  }
  function borrador() { var s = S(); return s.borrador || (s.borrador = nuevoBorrador()); }
  // Las ferias las guarda canales.js. Una feria no es sede: la guía lleva su dirección, de ida o de vuelta.
  function feriasLista() { return (C.E.ola4 && C.E.ola4.ferias) || []; }
  function feriaDe(id) { return feriasLista().find(function (f) { return f.id === id; }) || null; }
  function motivosVisibles() { return D.motivosTraslado.filter(function (m) { return !m.ruta || !C.rutaSinPlan(m.ruta); }); }
  // Primero los que anotó en «Vehículos y conductores» (también los que ya no usa), después los de ejemplo
  function transportistaDe(ruc) {
    return flota().transportistas.find(function (t) { return t.ruc === ruc && t.estado !== 'eliminado'; }) || D.transportistas.find(function (t) { return t.ruc === ruc; }) || null;
  }

  // Para otras pantallas: abre la guía nueva ya llena. o: {motivo, de, a, cliente, proveedor, direccion, venta, traslado, lineas}
  C.guiaDesde = function (o, reemplazar) {
    var b = nuevoBorrador();
    ['motivo', 'de', 'a', 'cliente', 'proveedor', 'feria', 'vuelta', 'direccion', 'venta', 'traslado'].forEach(function (k) { if (o[k]) b[k] = o[k]; });
    if (b.motivo === 'sedes' && (!b.a || b.a === b.de)) b.a = otraSede(b.de);
    if (!b.direccion) b.direccion = b.motivo === 'feria' ? (feriaDe(b.feria) || {}).lugar || '' : D.direccionesEjemplo[b.cliente || b.proveedor] || '';
    b.lineas = lineasDe(o.lineas);
    S().borrador = b; C.guardar();
    if (C.actual() === 'guia-nueva') C.resolver(); else if (reemplazar) location.replace('#guia-nueva'); else C.ir('guia-nueva');
  };
  // #guia-nueva-traslado-<id> y #guia-nueva-venta-<id>: la guía sale de un traslado o de una venta
  C.ruta(/^guia-nueva-(.+)$/, function (arg) {
    var m = String(arg).match(/^(traslado|venta)-(.+)$/);
    if (m && m[1] === 'venta') {
      var v = C.venta(m[2]);
      if (v) { C.guiaDesde({ motivo: 'venta', de: v.sede, cliente: v.cliente, venta: v.id, lineas: lineasRestantes(v).map(function (l) { return { p: v.lineas[l.linea].p, v: v.lineas[l.linea].v, cant: l.cant }; }) }, true); return; }
    }
    if (m && m[1] === 'traslado') {
      // Los traslados los guarda canales.js en C.E.ola4; una feria no es sede: ese lado lo elige la persona
      var lista = (C.E.ola4 && C.E.ola4.traslados) || C.E.traslados || [];
      var t = (C.traslado && C.traslado(m[2])) || lista.find(function (x) { return String(x.id) === m[2]; });
      var sede = function (id) { return D.sedes.some(function (s) { return s.id === id; }) ? id : ''; };
      if (t) {
        var de = sede(t.de || t.origen || t.desde), a = sede(t.a || t.destino || t.hacia);
        var esF = function (l) { return String(l || '').indexOf('feria-') === 0; }, fe = esF(t.de) ? t.de : esF(t.a) ? t.a : '';
        // Con una feria: sale de la sede y llega a la dirección de la feria, o al revés
        if (fe) C.guiaDesde({ motivo: 'feria', de: de || a || C.E.sesion.sede, feria: fe.slice(6), vuelta: esF(t.de) ? 'si' : '', traslado: t.id, lineas: t.lineas }, true);
        else C.guiaDesde({ motivo: 'sedes', de: de, a: a, traslado: t.id, lineas: t.lineas }, true);
        return;
      }
    }
    location.replace('#guia-nueva');
    setTimeout(function () { C.aviso('No encontramos de dónde sale esta guía. Llénela aquí.', { icono: 'info' }); }, 50);
  });

  C.ruta('guia-nueva', function () {
    var b = borrador();
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['guias', 'Guías de remisión'], titulo: 'Nueva guía de remisión', bajada: 'Llénela antes de que salga la mercadería. Al emitirla se envía sola a SUNAT.' +
        (b.traslado ? ' Sale del traslado ' + e(b.traslado) + '.' : b.venta ? ' Sale de la venta <span class="mono">' + e(b.venta) + '</span>.' : '') }) +
      '<div class="dos-col"><div class="bloque" id="o2-gform"></div><aside class="pegado" id="o2-gres" aria-label="Resumen de la guía"></aside></div>' +
    '</div>' +
    '<div class="pie-doc solo-cel"><span class="medio" id="o2-gpie"></span><span class="fin"><button class="btn btn-principal" data-accion="o2-g-emitir">' + C.ic('send') + 'Emitir guía</button></span></div>';
    C.pantalla({ titulo: 'Nueva guía de remisión', activo: 'guias', html: html });
    pintarForm();
  });

  function campo(id, rotulo, control, nota) {
    return '<div class="campo"><label for="' + id + '">' + rotulo + '</label>' + control + (nota ? '<span class="campo__nota">' + nota + '</span>' : '') + '<div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div></div>';
  }
  function entrada(id, k, val, extra) { return '<input class="control' + (extra && extra.mono ? ' mono' : '') + '" id="' + id + '" data-entrada="o2-g-campo" data-campo="' + k + '" value="' + e(val || '') + '" autocomplete="off"' + (extra && extra.attrs ? ' ' + extra.attrs : '') + '>'; }
  function selector(id, k, val, ops, vacio) {
    return '<select class="control" id="' + id + '" data-cambio="o2-g-campo" data-campo="' + k + '">' + (vacio ? '<option value="">' + e(vacio) + '</option>' : '') +
      ops.map(function (o) { return '<option value="' + e(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + e(o[1]) + '</option>'; }).join('') + '</select>';
  }
  function pintarForm() {
    var b = borrador(), cont = document.getElementById('o2-gform');
    if (!cont) return;
    var mot = motivoTraslado(b.motivo), sedes = D.sedes.map(function (s) { return [s.id, 'Sede ' + s.nombre]; });
    var llega;
    if (mot.llega === 'sede') {
      var otras = sedes.filter(function (s) { return s[0] !== b.de; });
      llega = otras.length ? campo('g-a', 'Llega a', selector('g-a', 'a', b.a, otras), e(C.sede(b.a).direccion || ''))
        : '<p class="aviso">' + C.ic('info', 'ic-16') + '<span>Necesita otra sede para mandar mercadería entre sedes.</span></p>';
    } else if (mot.llega === 'cliente') {
      var clientes = C.clientes().filter(function (c) { return c.id !== 'publico'; }).map(function (c) { return [c.id, c.nombre]; });
      var ventas = b.cliente ? C.E.ventas.filter(function (v) { return v.cliente === b.cliente && esElec(v) && !v.anulada; }).slice(-8).reverse().map(function (v) { return [v.id, C.sunatNumero(v) + ', ' + C.fecha(v.fecha) + ', ' + C.soles(C.totalVenta(v))]; }) : [];
      llega = campo('g-cliente', 'Cliente', selector('g-cliente', 'cliente', b.cliente, clientes, 'Elija al cliente')) +
        (b.cliente ? campo('g-venta', 'De la venta (opcional)', selector('g-venta', 'venta', b.venta, ventas, 'Sin venta enlazada')) : '');
    } else if (mot.llega === 'feria') {
      var ferias = feriasLista().map(function (f) { return [f.id, f.nombre]; });
      llega = ferias.length
        ? campo('g-feria', 'Feria', selector('g-feria', 'feria', b.feria, ferias, 'Elija la feria')) +
          campo('g-vuelta', 'La mercadería', selector('g-vuelta', 'vuelta', b.vuelta || '', [['', 'Va a la feria'], ['si', 'Vuelve de la feria']]))
        : '<p class="aviso">' + C.ic('info', 'ic-16') + '<span>Todavía no tiene ferias. Cree la feria en «Ferias» y vuelva a hacer la guía.</span></p>';
    } else {
      llega = campo('g-proveedor', 'Proveedor', selector('g-proveedor', 'proveedor', b.proveedor, C.proveedores().map(function (p) { return [p.id, p.nombre]; }), 'Elija al proveedor'));
    }
    var deFeria = mot.llega === 'feria' && !!b.vuelta;
    var dirLlegada = mot.llega === 'sede' ? '' : mot.llega === 'feria'
      ? campo('g-direccion', 'Dirección de la feria', entrada('g-direccion', 'direccion', b.direccion, { attrs: 'placeholder="Calle, número y distrito"' }), deFeria ? 'De ahí sale la mercadería.' : 'Ahí llega la mercadería.')
      : campo('g-direccion', 'Dirección de llegada', entrada('g-direccion', 'direccion', b.direccion, { attrs: 'placeholder="Calle, número y distrito"' }));
    var tr = transportistaDe(b.ruc), contrata = transportistasGuia();
    // Propuesta: lo anotado en «Vehículos y conductores» se elige arriba; si no está, se escribe abajo
    var transporte = b.modo === 'propio'
      ? elegirFlotaHTML(b) + '<div class="fila-campos">' +
          campo('g-placa', 'Placa', entrada('g-placa', 'placa', b.placa, { mono: true, attrs: 'maxlength="' + D.docsFormato.placa.largo + '" placeholder="ABC-123"' })) +
          campo('g-conductor', 'Conductor', entrada('g-conductor', 'conductor', b.conductor, { attrs: 'placeholder="Nombre y apellido"' })) +
          campo('g-dni', 'DNI del conductor', entrada('g-dni', 'dni', b.dni, { mono: true, attrs: 'inputmode="numeric" maxlength="' + D.docsFormato.dni.largo + '"' })) +
          campo('g-licencia', 'Licencia de conducir', entrada('g-licencia', 'licencia', b.licencia, { mono: true, attrs: 'maxlength="' + D.docsFormato.licencia.largo + '" placeholder="Q00000000"' })) +
        '</div><div class="cl-lic" id="g-lic">' + licenciaAvisoHTML(b) + '</div>'
      : (contrata.length ? '<div class="cl-elige"><div class="chips" role="group" aria-label="Sus transportistas"><span class="suave chico">Sus transportistas:</span>' + contrata.map(function (t) {
          return '<button type="button" class="chip" aria-pressed="' + (t.ruc === b.ruc) + '" data-accion="o2-g-transp" data-ruc="' + t.ruc + '">' + e(t.nombre) + '</button>';
        }).join('') + '</div>' + (abreFlota() ? '<p class="campo__nota"><a class="enlace chico" href="#vehiculos">Cambiar la lista</a></p>' : '') + '</div>'
          : abreFlota() ? '<p class="campo__nota"><a class="enlace chico" href="#vehiculos">Anote una vez a quien contrata, en Vehículos y conductores</a></p>' : '') +
        '<div class="fila-campos">' + campo('g-ruc', 'RUC del transportista', entrada('g-ruc', 'ruc', b.ruc, { mono: true, attrs: 'inputmode="numeric" maxlength="' + D.docsFormato.ruc.largo + '"' })) +
          '<div id="g-tnombre">' + nombreTransportista(b, tr) + '</div></div>';
    var sugerido = pesoSugerido(b.lineas);
    cont.innerHTML =
      '<section class="tarjeta bloque" aria-labelledby="g-t-mot"><h2 id="g-t-mot">¿Por qué se mueve la mercadería?</h2>' +
        '<div class="opciones o2-opciones3" role="radiogroup" aria-labelledby="g-t-mot">' + motivosVisibles().map(function (m) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (m.id === b.motivo) + '" data-accion="o2-g-motivo" data-valor="' + m.id + '">' + C.ic(m.icono) + '<span class="opcion__texto"><b>' + e(m.t) + '</b><span>' + e(m.d) + '</span></span></button>';
        }).join('') + '</div></section>' +
      '<section class="tarjeta bloque" aria-labelledby="g-t-donde"><h2 id="g-t-donde">¿De dónde a dónde, y cuándo?</h2>' +
        '<div class="form-par">' + campo('g-de', deFeria ? 'Llega a' : 'Sale de', selector('g-de', 'de', b.de, sedes), e(C.sede(b.de).direccion || '')) + '<div class="bloque">' + llega + '</div></div>' +
        dirLlegada +
        '<div class="form-par">' + campo('g-inicio', 'Empieza el traslado', '<input class="control" type="date" id="g-inicio" data-cambio="o2-g-campo" data-campo="inicio" min="' + iso(C.HOY) + '" value="' + e(b.inicio) + '">', 'Desde ese día puede salir la mercadería.') + '</div>' +
      '</section>' +
      '<section class="tarjeta bloque" aria-labelledby="g-t-quien"><h2 id="g-t-quien">¿Quién la lleva?</h2>' +
        '<div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="g-t-quien">' + D.modosTransporte.map(function (m) {
          return '<button type="button" role="radio" aria-checked="' + (m.id === b.modo) + '" data-accion="o2-g-modo" data-valor="' + m.id + '">' + C.ic(m.icono, 'ic-16') + e(m.t) + '</button>';
        }).join('') + '</div>' + transporte +
      '</section>' +
      '<section class="tarjeta bloque" aria-labelledby="g-t-que"><div class="bloque__enc"><h2 id="g-t-que">¿Qué prendas van?</h2><span class="suave chico solo-compu">Pase de una casilla a otra con las flechas o Enter</span></div>' +
        '<div class="buscador"><div class="control-ico">' + C.ic('search') + '<label class="oculto" for="o2-g-buscar">Busque un producto</label>' +
          '<input class="control" id="o2-g-buscar" autocomplete="off" placeholder="Busque por nombre o código" role="combobox" aria-expanded="false" aria-controls="o2-g-sug"></div><div id="o2-g-sug"></div></div>' +
        '<div class="campo__msg" id="o2-g-buscar-msg" aria-live="polite"></div>' +
        (b.lineas.length ? '<div class="bloque" style="gap:24px">' + b.lineas.map(function (l, i) {
          var p = C.producto(l.p), hay = mot.llega !== 'cliente' && !deFeria ? C.stockTotal(p, b.de) : null;
          return '<div class="bloque"><div class="o2-gprod__enc">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + (hay != null ? '. Hay ' + C.numero(hay) + ' en ' + e(C.sede(b.de).nombre) : '') + '</span></span>' +
            '<button class="btn-ico" data-accion="o2-g-quitar" data-l="' + i + '" aria-label="Quitar ' + e(p.nombre) + '">' + C.ic('x') + '</button></div>' +
            C.matriz({ p: p, valor: function (k) { return l.cant[k] || 0; }, entrada: 'o2-g-cant', attrs: 'data-l="' + i + '"' }) + '</div>';
        }).join('') + '</div>' : '<div class="vacio-lineas">' + C.ic('package') + '<span>Busque las prendas que van en la guía.</span></div>') +
      '</section>' +
      '<section class="tarjeta bloque" aria-labelledby="g-t-peso"><h2 id="g-t-peso">¿Cuánto pesa?</h2>' +
        '<div class="form-par">' + campo('g-peso', 'Peso total, en kilos', '<input class="control" id="g-peso" data-entrada="o2-g-campo" data-campo="peso" inputmode="decimal" value="' + e(b.pesoTocado ? b.peso : (sugerido ? String(sugerido) : '')) + '" placeholder="0.0">',
          sugerido ? 'Calculado con las prendas: ' + kilos(sugerido) + '. Corríjalo si la caja pesa distinto.' : 'Se calcula solo al agregar prendas.') + '</div>' +
      '</section>';
    montarBuscador();
    pintarResumen();
  }
  function nombreTransportista(b, tr) {
    if (tr) return '<div class="campo"><span class="campo__rotulo">Transportista</span><p class="estado ok o2-alto">' + C.ic('circle-check') + '<span>' + e(tr.nombre) +
      (tr.registro ? '<span class="suave chico cl-registro">Registro <span class="mono">' + e(tr.registro) + '</span></span>' : '') + '</span></p></div>';
    return campo('g-tnom', 'Nombre del transportista', entrada('g-tnom', 'transportista', b.transportista, { attrs: 'placeholder="Como figura en su RUC"' }));
  }
  function partidaDe(b) {
    var s = C.sede(b.de), f = feriaDe(b.feria);
    if (motivoTraslado(b.motivo).llega === 'feria' && b.vuelta) return { sede: b.de, feria: b.feria, nombre: f ? f.nombre : 'Feria', direccion: b.direccion };
    return { sede: b.de, direccion: s.direccion || '' };
  }
  function llegadaDe(b) {
    var mot = motivoTraslado(b.motivo);
    if (mot.llega === 'feria') {
      if (b.vuelta) { var sv = C.sede(b.de); return { tipo: 'sede', id: sv.id, nombre: 'Sede ' + sv.nombre, direccion: sv.direccion || '' }; }
      var f = feriaDe(b.feria); return { tipo: 'feria', id: b.feria, nombre: f ? f.nombre : '', direccion: b.direccion };
    }
    if (mot.llega === 'sede') { var s = C.sede(b.a); return { tipo: 'sede', id: s.id, nombre: 'Sede ' + s.nombre, direccion: s.direccion || '' }; }
    if (mot.llega === 'cliente') { var c = C.cliente(b.cliente); return { tipo: 'cliente', id: c.id, nombre: b.cliente ? c.nombre : '', doc: c.ruc ? 'RUC ' + c.ruc : c.dni ? 'DNI ' + c.dni : '', direccion: b.direccion }; }
    var p = C.proveedor(b.proveedor); return { tipo: 'proveedor', id: p.id, nombre: b.proveedor ? p.nombre : '', doc: p.ruc ? 'RUC ' + p.ruc : '', direccion: b.direccion };
  }
  function leerPeso(b) {
    if (!b.pesoTocado) return pesoSugerido(b.lineas);
    var n = parseFloat(String(b.peso || '').replace(',', '.'));
    return isNaN(n) ? 0 : n;
  }
  function pintarResumen() {
    var b = borrador(), res = document.getElementById('o2-gres');
    if (!res) return;
    var mot = motivoTraslado(b.motivo), ll = llegadaDe(b), tr = transportistaDe(b.ruc), prendas = prendasDe(b.lineas), peso = leerPeso(b);
    var lleva = b.modo === 'propio' ? (b.placa ? 'Su vehículo, ' + b.placa : 'Su vehículo') : (tr ? tr.nombre : b.transportista || 'Un transportista');
    res.innerHTML = '<section class="tarjeta bloque" aria-labelledby="g-t-res"><h2 id="g-t-res">La guía</h2><dl class="resumen-filas">' +
        '<dt>Motivo</dt><dd>' + e(mot.t) + '</dd>' +
        '<dt>Sale de</dt><dd>' + e(partidaDe(b).nombre || 'Sede ' + C.sede(b.de).nombre) + '</dd>' +
        '<dt>Llega a</dt><dd>' + (ll.nombre ? e(ll.nombre) : '<span class="suave">Falta</span>') + '</dd>' +
        '<dt>Empieza</dt><dd class="num">' + (b.inicio ? C.diaCorto(deIso(b.inicio)) : '—') + '</dd>' +
        '<dt>La lleva</dt><dd>' + e(lleva) + '</dd>' +
        '<dt>Prendas</dt><dd class="num">' + C.numero(prendas) + '</dd>' +
        '<dt class="grande">Peso</dt><dd class="grande num">' + (peso ? kilos(peso) : '—') + '</dd>' +
      '</dl>' +
      '<button class="btn btn-principal btn-ancho solo-compu" data-accion="o2-g-emitir">' + C.ic('send') + 'Emitir guía</button>' +
      '<p class="suave chico">Se envía sola a SUNAT. La guía no mueve su stock: eso lo hace ' + e(mot.mueve) + '.</p>' +
      '<button class="enlace" data-accion="o2-g-limpiar">' + C.ic('refresh', 'ic-16') + 'Empezar de nuevo</button></section>';
    var pie = document.getElementById('o2-gpie');
    if (pie) pie.textContent = C.prendas(prendas) + (peso ? ', ' + kilos(peso) : '');
  }
  function montarBuscador() {
    var inp = document.getElementById('o2-g-buscar'), sug = document.getElementById('o2-g-sug'), res = [], i = 0;
    if (!inp) return;
    function cerrar() { sug.innerHTML = ''; inp.setAttribute('aria-expanded', 'false'); }
    function pintar() {
      var q = inp.value.trim();
      if (!q) { cerrar(); return; }
      res = C.E.productos.filter(function (p) { return p.activo !== false && C.coincide(p.nombre + ' ' + p.codigo + ' ' + C.categoria(p.cat).nombre, q); }).slice(0, 7);
      i = Math.min(i, Math.max(0, res.length - 1));
      inp.setAttribute('aria-expanded', 'true');
      var de = borrador().de;
      sug.innerHTML = '<div class="sugerencias" role="listbox">' + (res.length ? res.map(function (p, k) {
        return '<button class="sugerencia" role="option" aria-selected="' + (k === i) + '" data-accion="o2-g-agregar" data-id="' + p.id + '">' + C.mini(p) +
          '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + e(C.textoEjes(p)) + '</span></span><span class="fin"><span class="suave">En ' + e(C.sede(de).nombre) + '</span><b class="num peso">' + C.numero(C.stockTotal(p, de)) + '</b></span></button>';
      }).join('') : '<div class="paleta__vacio">No tiene un producto con «' + e(q) + '».</div>') + '</div>';
    }
    inp.addEventListener('input', function () { i = 0; pintar(); });
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); i = Math.min(res.length - 1, i + 1); pintar(); }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); i = Math.max(0, i - 1); pintar(); }
      if (ev.key === 'Enter' && res[i] && sug.innerHTML) { ev.preventDefault(); var p = res[i]; cerrar(); agregar(p.id); }
      if (ev.key === 'Escape' && sug.innerHTML) { ev.stopPropagation(); cerrar(); }
    });
    inp.addEventListener('blur', function () { setTimeout(function () { if (!sug.contains(document.activeElement)) cerrar(); }, 150); });
  }
  function agregar(id) {
    var b = borrador(), i = b.lineas.findIndex(function (l) { return l.p === id; });
    if (i < 0) { b.lineas.push({ p: id, cant: {} }); i = b.lineas.length - 1; }
    C.guardar(); pintarForm();
    var c = document.querySelector('.celda-input[data-l="' + i + '"]'); if (c) c.focus();
  }
  function errores() {
    var b = borrador(), mot = motivoTraslado(b.motivo), F = D.formatosGuia, out = [];
    var re = function (k, v) { return new RegExp(F[k]).test(String(v || '').toUpperCase()); };
    if (mot.llega === 'sede' && (!b.a || b.a === b.de)) out.push(['g-a', 'Elija a qué sede llega.']);
    if (mot.llega === 'cliente' && !b.cliente) out.push(['g-cliente', 'Elija al cliente.']);
    if (mot.llega === 'proveedor' && !b.proveedor) out.push(['g-proveedor', 'Elija al proveedor.']);
    if (mot.llega === 'feria' && !b.feria) out.push(['g-feria', 'Elija la feria.']);
    if (mot.llega !== 'sede' && !String(b.direccion || '').trim()) out.push(['g-direccion', mot.llega === 'feria' ? 'Escriba la dirección de la feria.' : 'Escriba adónde llega la mercadería.']);
    if (!b.inicio || deIso(b.inicio) < C.HOY) out.push(['g-inicio', 'El traslado empieza hoy o después.']);
    if (b.modo === 'propio') {
      if (!re('placa', b.placa)) out.push(['g-placa', 'La placa tiene tres letras o números y tres números, como ABC-123.']);
      if (!String(b.conductor || '').trim()) out.push(['g-conductor', 'Escriba quién maneja.']);
      if (!re('dni', b.dni)) out.push(['g-dni', D.docsFormato.dni.falta]);
      if (!re('licencia', b.licencia)) out.push(['g-licencia', 'La licencia tiene una letra y 8 números, como Q40000010.']);
    } else {
      if (!re('ruc', b.ruc)) out.push(['g-ruc', D.docsFormato.ruc.falta]);
      else if (!transportistaDe(b.ruc) && !String(b.transportista || '').trim()) out.push(['g-tnom', 'Escriba el nombre del transportista.']);
    }
    if (!prendasDe(b.lineas)) out.push(['o2-g-buscar', 'Agregue al menos una prenda.']);
    if (!(leerPeso(b) > 0)) out.push(['g-peso', 'Escriba cuánto pesa, en kilos.']);
    return out;
  }
  function limpiarError(el) {
    if (!el) return;
    el.removeAttribute('aria-invalid');
    var m = document.getElementById(el.id + '-msg'); if (m) m.innerHTML = '';
  }
  Object.assign(C.acciones, {
    'o2-g-motivo': function (el) {
      var b = borrador(); b.motivo = el.dataset.valor;
      if (b.motivo === 'sedes' && (!b.a || b.a === b.de)) b.a = otraSede(b.de);
      if (b.motivo !== 'venta') b.venta = '';
      b.direccion = b.motivo === 'feria' ? (feriaDe(b.feria) || {}).lugar || '' : D.direccionesEjemplo[b.motivo === 'venta' ? b.cliente : b.motivo === 'devolucion' ? b.proveedor : ''] || '';
      C.guardar(); pintarForm();
    },
    'o2-g-modo': function (el) { borrador().modo = el.dataset.valor; C.guardar(); pintarForm(); },
    'o2-g-transp': function (el) { var b = borrador(); b.ruc = el.dataset.ruc; b.transportista = ''; C.guardar(); pintarForm(); },
    'o2-g-campo': function (el) {
      var b = borrador(), k = el.dataset.campo, val = el.value;
      if (k === 'placa' || k === 'licencia') { val = val.toUpperCase(); if (el.value !== val) el.value = val; }
      if (k === 'dni' || k === 'ruc') { val = val.replace(/\D/g, ''); if (el.value !== val) el.value = val; }
      b[k] = val;
      if (k === 'peso') b.pesoTocado = true;
      limpiarError(el);
      if (k === 'de' && b.a === b.de) b.a = otraSede(b.de);
      if (k === 'cliente') { b.direccion = D.direccionesEjemplo[val] || ''; b.venta = ''; }
      if (k === 'proveedor') b.direccion = D.direccionesEjemplo[val] || '';
      if (k === 'feria') b.direccion = (feriaDe(val) || {}).lugar || '';
      if (k === 'venta' && val && !prendasDe(b.lineas)) { var v = C.venta(val); if (v) b.lineas = lineasDe(v.lineas); }
      C.guardar();
      if (['de', 'a', 'cliente', 'proveedor', 'feria', 'vuelta', 'venta', 'inicio'].indexOf(k) >= 0) pintarForm();
      else {
        if (k === 'ruc') { var tn = document.getElementById('g-tnombre'); if (tn) tn.innerHTML = nombreTransportista(b, transportistaDe(val)); }
        if (k === 'licencia' || k === 'dni') { var gl = document.getElementById('g-lic'); if (gl) gl.innerHTML = licenciaAvisoHTML(b); }
        pintarResumen();
      }
    },
    'o2-g-cant': function (el) {
      var b = borrador(), l = b.lineas[+el.dataset.l], n = C.leerCelda(el);
      if (!l) return;
      if (n) l.cant[el.dataset.clave] = n; else delete l.cant[el.dataset.clave];
      C.sumarMatriz(el.closest('table'));
      var pi = document.getElementById('g-peso');
      if (!b.pesoTocado && pi) pi.value = String(pesoSugerido(b.lineas));
      limpiarError(document.getElementById('o2-g-buscar'));
      C.guardar(); pintarResumen();
    },
    'o2-g-agregar': function (el) { document.getElementById('o2-g-sug').innerHTML = ''; agregar(el.dataset.id); },
    'o2-g-quitar': function (el) {
      var b = borrador(), i = +el.dataset.l, l = b.lineas[i];
      b.lineas.splice(i, 1); C.guardar(); pintarForm();
      C.aviso('Quitó ' + C.producto(l.p).nombre + ' de la guía.', { icono: 'x', boton: 'Deshacer', fn: function () { borrador().lineas.splice(i, 0, l); C.guardar(); pintarForm(); } });
    },
    'o2-g-limpiar': function () {
      var s = S(), antes = s.borrador;
      s.borrador = nuevoBorrador(); C.guardar(); C.resolver();
      C.aviso('La guía quedó en blanco.', { icono: 'refresh', boton: 'Deshacer', fn: function () { S().borrador = antes; C.guardar(); C.resolver(); } });
    },
    'o2-g-emitir': function () {
      var mal = errores();
      document.querySelectorAll('#o2-gform [aria-invalid]').forEach(limpiarError);
      if (mal.length) {
        mal.forEach(function (x) {
          var el = document.getElementById(x[0]), m = document.getElementById(x[0] + '-msg');
          if (el) el.setAttribute('aria-invalid', 'true');
          if (m) m.innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(x[1]) + '</span></p>';
        });
        var primero = document.getElementById(mal[0][0]);
        if (primero) { primero.scrollIntoView({ block: 'center' }); primero.focus({ preventScroll: true }); }
        C.aviso(mal.length === 1 ? 'Falta un dato: ' + minus(mal[0][1]) : 'Faltan ' + mal.length + ' datos. Están marcados en rojo.', { icono: 'alert' });
        return;
      }
      var s = S(), b = borrador(), f = C.ahora(), quien = C.E.sesion.persona, tr = transportistaDe(b.ruc);
      var g = Object.assign({ id: siguiente(D.seriesSunat.guia), motivo: b.motivo, partida: partidaDe(b), llegada: llegadaDe(b), inicio: deIso(b.inicio),
        transporte: b.modo === 'propio' ? { modo: 'propio', placa: b.placa.toUpperCase(), conductor: b.conductor.trim(), dni: b.dni, licencia: b.licencia.toUpperCase() } : Object.assign({ modo: 'tercero', ruc: b.ruc, nombre: tr ? tr.nombre : b.transportista.trim() }, tr && tr.registro ? { registro: tr.registro } : {}),
        peso: leerPeso(b), lineas: b.lineas.filter(function (l) { return prendasDe([l]) > 0; }), venta: b.venta || null, traslado: b.traslado || null, fecha: f, quien: quien,
        historial: [{ fecha: f, texto: 'Emitida', quien: quien }] }, nace());
      var antes = C.copia(b);
      s.guias.push(g); s.borrador = null; C.guardar();
      C.ir('guia-' + g.id);
      C.aviso('Guía ' + g.id + ' emitida. Sale sola a SUNAT en unos segundos.', { icono: 'truck', boton: 'Deshacer', fn: function () {
        // Solo mientras no salió: queda en lo deshecho y vuelve a ser borrador
        if (!deshacerDoc(S().guias, g, D.seriesSunat.guia)) { yaSalio(); return; }
        S().borrador = antes; C.guardar(); C.ir('guia-nueva');
      } });
    }
  });

  /* ---------- Una guía ---------- */
  function transporteFilas(t) {
    var m = modoTransporte(t.modo);
    if (t.modo === 'propio') return '<dt>Transporte</dt><dd>' + e(m.t) + ', placa <span class="mono">' + e(t.placa) + '</span></dd><dt>Conductor</dt><dd>' + e(t.conductor) + '<br><span class="suave chico">DNI ' + e(t.dni) + ', licencia <span class="mono">' + e(t.licencia) + '</span></span></dd>';
    return '<dt>Transporte</dt><dd>' + e(m.t) + '</dd><dt>Transportista</dt><dd>' + e(t.nombre) + '<br><span class="suave chico">RUC ' + e(t.ruc) + (t.registro ? ', registro <span class="mono">' + e(t.registro) + '</span>' : '') + '</span></dd>';
  }
  function papelGuia(g) {
    var neg = C.negocio(), mot = motivoTraslado(g.motivo);
    return '<div class="papel" aria-label="Vista previa de la guía"><div class="franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="papel__cuerpo">' +
      '<div class="papel__neg"><div><b>' + e(neg.nombre) + '</b><span class="suave chico" style="display:block">RUC ' + e(neg.ruc || '—') + '</span></div>' +
        '<div class="papel__tipo"><b class="peso">' + e(D.impresoComprobante.guia) + '</b><span class="mono suave" style="display:block">' + e(g.id) + '</span></div></div>' +
      '<div class="chico medio">Motivo: ' + e(mot.nombreSunat) + '<br>Partida: ' + e(g.partida.direccion) + '<br>Llegada: ' + e(g.llegada.direccion) + '<br>Inicio: ' + C.fecha(g.inicio) + '</div>' +
      '<div class="papel__lineas">' + g.lineas.map(function (l) {
        var p = C.producto(l.p);
        return Object.keys(l.cant).map(function (k) { return '<div class="papel__linea"><div>' + e(p.nombre) + (k ? '<span>' + e(C.etiquetaVariante(p, k)) + '</span>' : '') + '</div><span class="num" style="color:var(--tinta);font-size:var(--t-small)">' + l.cant[k] + '</span></div>'; }).join('');
      }).join('') + '</div>' +
      '<div class="papel__tot"><span class="medio">Prendas</span><span class="num">' + C.numero(prendasDe(g.lineas)) + '</span><span class="grande">Peso</span><span class="grande num">' + kilos(g.peso) + '</span></div>' +
    '</div></div>';
  }
  C.ruta(/^guia-(.+)$/, function (id) {
    var g = S().guias.find(function (x) { return x.id === id; });
    if (!g) { C.rutas['no-existe'](); return; }
    var mot = motivoTraslado(g.motivo), filas = [];
    g.lineas.forEach(function (l) {
      var p = C.producto(l.p);
      Object.keys(l.cant).forEach(function (k) { filas.push('<tr><td><a class="prod" href="#producto-' + p.id + '" style="text-decoration:none">' + C.mini(p) + '<span class="prod__texto"><b>' + e(p.nombre) + '</b><span>' + (k ? e(C.etiquetaVariante(p, k)) + ', ' : '') + '<span class="mono">' + e(C.codigoVariante(p, k)) + '</span></span></span></a></td><td class="der num">' + l.cant[k] + '</td></tr>'); });
    });
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['guias', 'Guías de remisión'], tituloHTML: '<span class="mono" style="font-size:.9em">' + e(g.id) + '</span>',
        bajada: bajadaEstado(g.estado, g.id) + '<span class="medio">Guía de remisión: ' + e(mot.t.toLowerCase()) + ', de ' + e(partidaTexto(g)) + ' a ' + e(llegadaTexto(g).replace(/\.$/, '')) + '. La emitió ' + e(persona(g.quien)) + ' el ' + C.fecha(g.fecha) + '.</span>',
        acciones: accionesDoc(g.id, g.estado, g) }) +
      '<div class="dos-col">' +
        '<div class="bloque">' +
          '<section class="tarjeta bloque" aria-labelledby="o2-t-tras"><h2 id="o2-t-tras">El traslado</h2><dl class="resumen-filas o2-ficha">' +
            '<dt>Motivo</dt><dd>' + e(mot.t) + '<br><span class="suave chico">Para SUNAT: ' + mot.sunat + ', ' + e(mot.nombreSunat.toLowerCase()) + '</span></dd>' +
            '<dt>Sale de</dt><dd>' + e(partidaTexto(g)) + '<br><span class="suave chico">' + e(g.partida.direccion) + '</span></dd>' +
            '<dt>Llega a</dt><dd>' + e(llegadaTexto(g)) + (g.llegada.doc ? ', ' + e(g.llegada.doc) : '') + '<br><span class="suave chico">' + e(g.llegada.direccion) + '</span></dd>' +
            '<dt>Empieza</dt><dd class="num">' + C.fecha(g.inicio) + '</dd>' +
            transporteFilas(g.transporte) +
            '<dt>Peso total</dt><dd class="num">' + kilos(g.peso) + '</dd>' +
            (g.venta ? '<dt>Venta</dt><dd><a class="enlace mono" href="#venta-' + e(g.venta) + '">' + e(g.venta) + '</a></dd>' : '') +
            (g.traslado ? '<dt>Traslado</dt><dd><a class="enlace mono" href="#traslado-' + e(g.traslado) + '">' + e(g.traslado) + '</a></dd>' : '') +
          '</dl></section>' +
          '<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla tabla-doc"><thead><tr><th>Prenda</th><th class="der">Cantidad</th></tr></thead><tbody>' + filas.join('') +
            '</tbody><tfoot><tr><td class="der">Total</td><td class="der num" style="font-size:18px">' + C.prendas(prendasDe(g.lineas)) + '</td></tr></tfoot></table></div></div>' +
          historialHTML(g.historial) +
        '</div>' +
        '<aside class="pegado">' + papelGuia(g) + '</aside>' +
      '</div></div>';
    C.pantalla({ titulo: g.id, activo: 'guias', html: html });
  });

  /* ======================== Vehículos y conductores ========================
     Propuesta: no está en las olas 0 a 4. Lo que la guía pide cada vez, anotado una vez: sus
     vehículos, quién maneja (con su licencia y cuándo vence) y los transportistas que contrata.
     Nada se borra: lo que ya no se usa sigue en la lista y se puede volver a usar. */
  var VERSION_FLOTA = 1;
  function flota() {
    var E = C.E;
    if (!E.flota || E.flota.v !== VERSION_FLOTA) { E.flota = sembrarFlota(); C.guardar(); }
    return E.flota;
  }
  function sembrarFlota() {
    var quien = D.guiasEjemplo.quien, f0 = C.dia(-120, '10:00'), n = 0;
    function nuevo(o, baja) {
      var x = Object.assign({ id: 'fl' + (++n), estado: 'activo', creado: f0, quien: quien, historial: [{ fecha: f0, texto: 'Lo anotó', quien: quien }] }, o);
      if (baja) {
        var fb = C.dia(-baja, '17:30');
        x.estado = 'inactivo'; x.baja = { fecha: fb, quien: quien }; x.historial.push({ fecha: fb, texto: 'Ya no se usa', quien: quien });
      }
      return x;
    }
    var conductores = D.conductoresEjemplo.map(function (c) {
      return nuevo({ nombre: c.persona ? C.persona(c.persona).nombre : c.nombre, persona: c.persona || null, dni: c.dni, licencia: c.licencia, vence: C.dia(c.vence, '09:00') });
    });
    var vehiculos = D.vehiculosEjemplo.map(function (v) {
      var c = v.conductor != null ? conductores[v.conductor] : null;
      return nuevo({ placa: v.placa, desc: v.desc, conductor: c ? c.id : '' }, v.baja);
    });
    var transportistas = D.transportistas.map(function (t) { return nuevo({ ruc: t.ruc, nombre: t.nombre, registro: t.registro || '' }); });
    return { v: VERSION_FLOTA, vehiculos: vehiculos, conductores: conductores, transportistas: transportistas, sig: n + 1 };
  }
  function listaFlota(tipo) { return D.listasFlota.find(function (l) { return l.id === tipo; }) || D.listasFlota[0]; }
  function deFlota(tipo, id) { return flota()[tipo].find(function (x) { return x.id === id; }) || null; }
  function enUso(tipo) { return flota()[tipo].filter(function (x) { return x.estado === 'activo'; }); }
  function sinGuion(p) { return String(p || '').toUpperCase().replace(/-/g, ''); }
  function yY(lista) { return lista.length < 2 ? lista.join('') : lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1]; }
  function abreFlota() { return C.existeRuta('vehiculos') && !C.rutaSinPlan('vehiculos') && !C.moduloApagado('vehiculos') && !C.rutaSinPermiso('vehiculos'); }
  // La licencia frente a un día (hoy, si no se dice): vencida, por vencer o al día
  function licencia(c, dia) {
    var n = C.diasHasta(c.vence) - (dia != null ? C.diasHasta(dia) : 0);
    return { n: n, vencida: n < 0, pronto: n >= 0 && n <= D.licenciaAvisaDias };
  }
  function venceTxt(c) {
    var n = C.diasHasta(c.vence);
    if (n < 0) return n === -1 ? 'Su licencia venció ayer' : 'Su licencia venció hace ' + (-n) + ' días';
    if (n === 0) return 'Su licencia vence hoy';
    if (n === 1) return 'Su licencia vence mañana';
    if (n <= D.licenciaAvisaDias) return 'Su licencia vence en ' + n + ' días';
    return 'Licencia al día hasta el ' + C.fecha(c.vence);
  }
  // En cuántas guías salió: por la placa, por el DNI de quien manejó o por el RUC del transportista
  function usoTxt(tipo, x) {
    var gs = S().guias.filter(function (g) {
      var t = g.transporte || {};
      if (tipo === 'vehiculos') return t.modo === 'propio' && sinGuion(t.placa) === sinGuion(x.placa);
      if (tipo === 'conductores') return t.modo === 'propio' && t.dni === x.dni;
      return t.modo === 'tercero' && t.ruc === x.ruc;
    });
    if (!gs.length) return 'Todavía no sale en una guía.';
    return 'Sale en ' + C.cuenta(gs.length, 'guía', 'guías') + ', la última el ' + C.fecha(Math.max.apply(null, gs.map(function (g) { return g.fecha; }))) + '.';
  }
  function nombreFlota(tipo, x) { return tipo === 'vehiculos' ? 'La placa ' + x.placa : x.nombre; }
  function filaFlota(tipo, x) {
    var baja = x.estado !== 'activo', tono = '', titulo, lineas, est = '';
    if (tipo === 'vehiculos') {
      var c = x.conductor ? deFlota('conductores', x.conductor) : null;
      titulo = e(x.desc);
      lineas = 'Placa <span class="mono">' + e(x.placa) + '</span>' + (c && c.estado === 'activo' ? '. Casi siempre lo maneja ' + e(c.nombre) : '') + '.<br>' + e(usoTxt(tipo, x));
    } else if (tipo === 'conductores') {
      var li = licencia(x);
      if (!baja) {
        tono = li.vencida ? 'error' : li.pronto ? 'aviso' : '';
        est = C.estadoHTML({ t: venceTxt(x), tono: li.vencida ? 'error' : li.pronto ? 'aviso' : 'neutro', ic: li.vencida ? 'alert' : li.pronto ? 'clock' : 'circle-check' });
      }
      titulo = e(x.nombre);
      lineas = 'DNI <span class="mono">' + e(x.dni) + '</span>, licencia <span class="mono">' + e(x.licencia) + '</span>';
    } else {
      titulo = e(x.nombre);
      lineas = 'RUC <span class="mono">' + e(x.ruc) + '</span>' + (x.registro ? ', registro <span class="mono">' + e(x.registro) + '</span>' : ', sin número de registro') + '.<br>' + e(usoTxt(tipo, x));
    }
    var cual = ' data-tipo="' + tipo + '" data-id="' + e(x.id) + '"';
    var fin = baja
      ? C.estadoHTML({ t: 'Ya no se usa desde el ' + C.fecha(x.baja.fecha), tono: 'neutro', ic: 'ban' }) + '<button class="btn btn-2" data-accion="flota-volver"' + cual + '>' + C.ic('undo') + 'Volver a usar</button>'
      : '<button class="btn btn-2" data-accion="flota-cambiar"' + cual + '>' + C.ic('pencil') + 'Cambiar</button><button class="enlace chico" data-accion="flota-baja"' + cual + '>Ya no se usa</button>';
    return '<div class="fila-ajuste' + (baja ? ' cl-baja' : '') + '" id="fl-' + e(x.id) + '"><span class="tarea__ico' + (tono ? ' tono-' + tono : '') + '">' + C.ic(listaFlota(tipo).icono) + '</span>' +
      '<span class="fila-ajuste__texto"><b>' + titulo + '</b><span class="suave chico">' + lineas + '</span>' + est + '</span>' +
      '<span class="fila-ajuste__fin">' + fin + '</span></div>';
  }
  function seccionFlota(tipo) {
    var l = listaFlota(tipo), todos = flota()[tipo].filter(function (x) { return x.estado !== 'eliminado'; });
    var orden = todos.filter(function (x) { return x.estado === 'activo'; }).concat(todos.filter(function (x) { return x.estado !== 'activo'; }));
    var agregar = '<button class="btn btn-2" data-accion="flota-nuevo" data-tipo="' + tipo + '">' + C.ic('plus') + e(l.agregar) + '</button>';
    return '<section class="bloque" aria-labelledby="fl-t-' + tipo + '"><div class="bloque__enc"><h2 id="fl-t-' + tipo + '">' + e(l.t) + '</h2>' + (orden.length ? agregar : '') + '</div>' +
      (orden.length ? '<div class="tarjeta-plana lista-simple">' + orden.map(function (x) { return filaFlota(tipo, x); }).join('') + '</div>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: l.icono, titulo: l.vacio, texto: l.vacioTexto, boton: agregar }) + '</div>') + '</section>';
  }
  // Arriba, lo que no puede esperar: una licencia vencida o por vencer de quien maneja
  function avisosLicencia() {
    var con = enUso('conductores'), mal = con.filter(function (c) { return licencia(c).vencida; }), pronto = con.filter(function (c) { return licencia(c).pronto; });
    var out = '';
    if (mal.length === 1) {
      out += '<div class="aviso error aviso-fila">' + C.ic('alert', 'ic-16') + '<span><b>' + e(venceTxt(mal[0]).replace(/^Su licencia/, 'La licencia de ' + mal[0].nombre)) + '.</b> Mientras no la renueve, elija a otra persona para manejar.</span>' +
        '<button class="btn btn-2" data-accion="flota-cambiar" data-tipo="conductores" data-id="' + e(mal[0].id) + '">' + C.ic('pencil') + 'Anotar la nueva</button></div>';
    } else if (mal.length) {
      out += '<div class="aviso error">' + C.ic('alert', 'ic-16') + '<span><b>' + mal.length + ' licencias están vencidas:</b> ' + e(yY(mal.map(function (c) { return c.nombre; }))) + '. Mientras no las renueven, elija a otras personas para manejar.</span></div>';
    }
    if (pronto.length) {
      out += '<div class="aviso">' + C.ic('clock', 'ic-16') + '<span><b>' + (pronto.length === 1 ? e(venceTxt(pronto[0]).replace(/^Su licencia/, 'La licencia de ' + pronto[0].nombre)) + '.'
        : pronto.length + ' licencias vencen en menos de ' + D.licenciaAvisaDias + ' días: ' + e(yY(pronto.map(function (c) { return c.nombre; }))) + '.') + '</b> Recuérdele' + (pronto.length > 1 ? 's' : '') + ' renovarla' + (pronto.length > 1 ? 's' : '') + '.' + PROPUESTA + '</span></div>';
    }
    if (!out && con.length) out = '<p>' + C.estadoHTML({ t: con.length === 1 ? 'La licencia de quien maneja está al día.' : 'Las ' + con.length + ' licencias de quienes manejan están al día.', tono: 'ok', ic: 'circle-check' }) + '</p>';
    return out;
  }
  C.ruta('vehiculos', function () {
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ titulo: 'Vehículos y conductores', bajada: 'Lo que pide la guía de remisión, anotado una vez. En cada guía solo lo elige.',
        acciones: '<a class="btn btn-2" href="#guias">' + C.ic('truck') + 'Guías de remisión</a>' }) +
      avisosLicencia() + D.listasFlota.map(function (l) { return seccionFlota(l.id); }).join('') + '</div>';
    C.pantalla({ titulo: 'Vehículos y conductores', activo: 'vehiculos', html: html });
  });

  /* ---------- Agregar o cambiar: un panel con los datos que pide la guía ---------- */
  function textoFl(id, val, mono, attrs) {
    return '<input class="control' + (mono ? ' mono' : '') + '" id="' + id + '" value="' + e(val || '') + '" autocomplete="off"' + (attrs ? ' ' + attrs : '') + '>';
  }
  function camposFlota(tipo, x) {
    if (tipo === 'vehiculos') {
      var cons = enUso('conductores'), cc = x.conductor ? deFlota('conductores', x.conductor) : null;
      if (cc && cc.estado !== 'activo') cons = cons.concat([cc]);
      return campo('fl-placa', 'Placa', textoFl('fl-placa', x.placa, true, 'maxlength="' + D.docsFormato.placa.largo + '" placeholder="ABC-123"')) +
        campo('fl-desc', 'Cómo es', textoFl('fl-desc', x.desc, false, 'maxlength="40" placeholder="Furgón blanco"'), 'El tipo y el color, para reconocerlo.') +
        campo('fl-conductor', 'Quién lo maneja casi siempre', '<select class="control" id="fl-conductor"><option value="">Cualquiera</option>' + cons.map(function (c) {
          return '<option value="' + e(c.id) + '"' + (c.id === x.conductor ? ' selected' : '') + '>' + e(c.nombre) + '</option>'; }).join('') + '</select>',
          'Al elegir este vehículo en la guía, se llena solo.');
    }
    if (tipo === 'conductores') {
      var vencida = !!x.vence && licencia(x).vencida;
      return campo('fl-nombre', 'Nombre y apellido', textoFl('fl-nombre', x.nombre, false, 'maxlength="60"')) +
        '<div class="form-par">' + campo('fl-dni', 'DNI', textoFl('fl-dni', x.dni, true, 'inputmode="numeric" maxlength="' + D.docsFormato.dni.largo + '"')) +
          campo('fl-licencia', 'Licencia de conducir', textoFl('fl-licencia', x.licencia, true, 'maxlength="' + D.docsFormato.licencia.largo + '" placeholder="Q00000000"')) + '</div>' +
        campo('fl-vence', 'La licencia vence', '<input class="control" type="date" id="fl-vence" value="' + (x.vence ? iso(x.vence) : '') + '"' + (vencida ? ' data-foco' : '') + '>',
          (vencida ? 'La que tiene anotada venció el ' + C.fecha(x.vence) + '. Anote la fecha de la nueva. ' : '') + 'Le avisamos ' + D.licenciaAvisaDias + ' días antes.' + PROPUESTA);
    }
    return campo('fl-ruc', 'RUC', textoFl('fl-ruc', x.ruc, true, 'inputmode="numeric" maxlength="' + D.docsFormato.ruc.largo + '"')) +
      campo('fl-nombre', 'Nombre', textoFl('fl-nombre', x.nombre, false, 'maxlength="80"'), 'Como figura en su RUC.') +
      campo('fl-registro', 'Número de registro para transporte', textoFl('fl-registro', x.registro, true, 'maxlength="' + D.docsFormato.registro.largo + '"'), 'Si el transportista se lo dio. Sale en la guía.');
  }
  function abrirFlota(tipo, id) {
    var l = listaFlota(tipo), x = id ? deFlota(tipo, id) : null;
    C.panel({
      titulo: x ? l.cambiar : l.nuevo,
      html: camposFlota(tipo, x || {}) + (x ? historialHTML(x.historial) : ''),
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" data-accion="flota-guardar" data-tipo="' + tipo + '"' + (x ? ' data-id="' + e(x.id) + '"' : '') + '>' + C.ic('check') + 'Guardar</button>'
    });
  }
  function leerFlota(tipo) {
    var v = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
    if (tipo === 'vehiculos') return { placa: v('fl-placa').toUpperCase(), desc: v('fl-desc'), conductor: v('fl-conductor') };
    if (tipo === 'conductores') return { nombre: v('fl-nombre'), dni: v('fl-dni').replace(/\D/g, ''), licencia: v('fl-licencia').toUpperCase(), vence: v('fl-vence') };
    return { ruc: v('fl-ruc').replace(/\D/g, ''), nombre: v('fl-nombre'), registro: v('fl-registro').toUpperCase().replace(/\s/g, '') };
  }
  function erroresFlota(tipo, d, id) {
    var out = [], re = function (k, val) { return new RegExp(D.formatosGuia[k]).test(val); };
    var otros = flota()[tipo].filter(function (x) { return x.id !== id && x.estado !== 'eliminado'; });
    var repetido = function (k) { return otros.find(function (x) { return sinGuion(x[k]) === sinGuion(d[k]); }); };
    var yaEsta = function (r, que) { return que + ' ya está en su lista' + (r.estado === 'activo' ? '.' : ', en lo que ya no se usa. Use «Volver a usar».'); };
    var r;
    if (tipo === 'vehiculos') {
      if (!re('placa', d.placa)) out.push(['fl-placa', 'La placa tiene tres letras o números y tres números, como ABC-123.']);
      else if ((r = repetido('placa'))) out.push(['fl-placa', yaEsta(r, 'Esa placa')]);
      if (!d.desc) out.push(['fl-desc', 'Diga cómo es, por ejemplo «Furgón blanco».']);
    } else if (tipo === 'conductores') {
      if (!d.nombre) out.push(['fl-nombre', 'Escriba su nombre y apellido.']);
      if (!re('dni', d.dni)) out.push(['fl-dni', D.docsFormato.dni.falta]);
      else if ((r = repetido('dni'))) out.push(['fl-dni', yaEsta(r, 'Ese DNI')]);
      if (!re('licencia', d.licencia)) out.push(['fl-licencia', 'La licencia tiene una letra y 8 números, como Q40000010.']);
      if (!d.vence) out.push(['fl-vence', 'Diga cuándo vence la licencia.']);
    } else {
      if (!re('ruc', d.ruc)) out.push(['fl-ruc', D.docsFormato.ruc.falta]);
      else if ((r = repetido('ruc'))) out.push(['fl-ruc', yaEsta(r, 'Ese RUC')]);
      if (!d.nombre) out.push(['fl-nombre', 'Escriba el nombre como figura en su RUC.']);
      if (d.registro && !re('registro', d.registro)) out.push(['fl-registro', D.docsFormato.registro.falta]);
    }
    return out;
  }
  // Qué cambió, dicho para el historial
  var NOMBRE_DATO = { placa: 'la placa', desc: 'cómo es', conductor: 'quién lo maneja', nombre: 'el nombre', dni: 'el DNI', licencia: 'la licencia', vence: 'su vencimiento', ruc: 'el RUC', registro: 'el número de registro' };
  function cambiosFlota(x, d) { return Object.keys(d).filter(function (k) { return String(x[k] == null ? '' : x[k]) !== String(d[k]); }); }
  function listoFlota(texto, antes, icono, deshacerMas) {
    C.guardar(); C.cerrarTodo(); C.resolver();
    C.aviso(texto, { icono: icono, boton: 'Deshacer', fn: function () { C.E.flota = antes; if (deshacerMas) deshacerMas(); C.guardar(); C.resolver(); } });
  }
  Object.assign(C.acciones, {
    'flota-nuevo': function (el) { abrirFlota(el.dataset.tipo); },
    'flota-cambiar': function (el) { abrirFlota(el.dataset.tipo, el.dataset.id); },
    'flota-guardar': function (el) {
      var tipo = el.dataset.tipo, id = el.dataset.id || '', d = leerFlota(tipo), mal = erroresFlota(tipo, d, id), pn = el.closest('.panel') || document;
      pn.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
      pn.querySelectorAll('.campo__msg').forEach(function (m) { m.innerHTML = ''; });
      if (mal.length) {
        mal.forEach(function (x) {
          var c = document.getElementById(x[0]), m = document.getElementById(x[0] + '-msg');
          if (c) c.setAttribute('aria-invalid', 'true');
          if (m) m.innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(x[1]) + '</span></p>';
        });
        var primero = document.getElementById(mal[0][0]); if (primero) primero.focus();
        return;
      }
      if (tipo === 'conductores') d.vence = deIso(d.vence);
      var s = flota(), antes = C.copia(s), quien = C.E.sesion.persona, f = C.ahora(), x;
      if (id) {
        x = deFlota(tipo, id);
        var cambios = cambiosFlota(x, d);
        if (!cambios.length) { C.cerrarTodo(); C.aviso('No cambió ningún dato.', { icono: 'info' }); return; }
        var previo = {}; cambios.forEach(function (k) { previo[k] = x[k]; });
        // La guía que está a medias con esta persona lleva sus datos nuevos
        var bor = tipo === 'conductores' ? S().borrador : null, borAntes = bor && conductorDeGuia(bor) === x ? C.copia(bor) : null;
        Object.assign(x, d);
        if (borAntes) llenarConductor(bor, x);
        x.historial.push({ fecha: f, texto: 'Cambió ' + yY(cambios.map(function (k) { return NOMBRE_DATO[k] || k; })), quien: quien, antes: previo });
        listoFlota('Listo. Guardamos los cambios de ' + nombreFlota(tipo, x).replace(/^La placa/, 'la placa') + '.', antes, 'check', borAntes && function () { S().borrador = borAntes; });
      } else {
        x = Object.assign({ id: 'fl' + s.sig++, estado: 'activo', creado: f, quien: quien, historial: [{ fecha: f, texto: 'Lo anotó', quien: quien }] }, d);
        s[tipo].push(x);
        listoFlota(nombreFlota(tipo, x) + ' ya sale para elegir en sus guías.', antes, 'check');
      }
    },
    'flota-baja': function (el) {
      var tipo = el.dataset.tipo, x = deFlota(tipo, el.dataset.id);
      if (!x) return;
      var antes = C.copia(flota()), f = C.ahora(), quien = C.E.sesion.persona;
      x.estado = 'inactivo'; x.baja = { fecha: f, quien: quien }; x.historial.push({ fecha: f, texto: 'Ya no se usa', quien: quien });
      listoFlota(nombreFlota(tipo, x) + ' ya no sale para elegir en sus guías.', antes, 'ban');
    },
    'flota-volver': function (el) {
      var tipo = el.dataset.tipo, x = deFlota(tipo, el.dataset.id);
      if (!x) return;
      var antes = C.copia(flota()), f = C.ahora(), quien = C.E.sesion.persona;
      x.estado = 'activo'; x.baja = null; x.historial.push({ fecha: f, texto: 'Volvió a usarse', quien: quien });
      listoFlota(nombreFlota(tipo, x) + ' vuelve a salir en sus guías.', antes, 'undo');
    }
  });

  /* ---------- En la guía nueva: elegir en lugar de escribir ---------- */
  function conductorDeGuia(b) {
    var lic = String(b.licencia || '').toUpperCase();
    return flota().conductores.find(function (c) { return c.estado !== 'eliminado' && ((lic && c.licencia === lic) || (b.dni && c.dni === b.dni)); }) || null;
  }
  function elegirFlotaHTML(b) {
    var veh = enUso('vehiculos'), con = enUso('conductores'), dia = b.inicio ? deIso(b.inicio) : C.HOY;
    var ir = abreFlota() ? '<a class="enlace chico" href="#vehiculos">' + (veh.length || con.length ? 'Cambiar la lista' : 'Anótelos una vez en Vehículos y conductores') + '</a>' : '';
    if (!veh.length && !con.length) return ir ? '<p class="campo__nota">' + ir + '</p>' : '';
    return '<div class="cl-elige">' +
      (veh.length ? '<div class="chips" role="group" aria-label="Sus vehículos"><span class="suave chico">Sus vehículos:</span>' + veh.map(function (v) {
        return '<button type="button" class="chip" aria-pressed="' + (!!b.placa && sinGuion(v.placa) === sinGuion(b.placa)) + '" data-accion="flota-g-vehiculo" data-id="' + e(v.id) + '"><span class="mono">' + e(v.placa) + '</span><span>' + e(v.desc) + '</span></button>';
      }).join('') + '</div>' : '') +
      (con.length ? '<div class="chips" role="group" aria-label="Quién maneja"><span class="suave chico">Quién maneja:</span>' + con.map(function (c) {
        var mal = licencia(c, dia).vencida;
        return '<button type="button" class="chip' + (mal ? ' cl-chip-mal' : '') + '" aria-pressed="' + (!!b.dni && c.dni === b.dni) + '" data-accion="flota-g-conductor" data-id="' + e(c.id) + '">' + (mal ? C.ic('alert', 'ic-16') : '') + e(c.nombre) + (mal ? ', licencia vencida' : '') + '</button>';
      }).join('') + '</div>' : '') + (ir ? '<p class="campo__nota">' + ir + '</p>' : '') +
    '</div>';
  }
  // El aviso de la licencia de quien maneja, frente al día en que empieza el traslado
  function licenciaAvisoHTML(b) {
    var c = conductorDeGuia(b);
    if (!c) return '';
    var l = licencia(c, b.inicio ? deIso(b.inicio) : C.HOY);
    // Si ya la renovó, la anota aquí mismo, sin dejar la guía a medias
    var ir = abreFlota() && c.estado === 'activo' ? ' o, si ya la renovó, <button type="button" class="enlace" data-accion="flota-cambiar" data-tipo="conductores" data-id="' + e(c.id) + '">anote la nueva</button>' : '';
    if (l.vencida) return '<p class="aviso error">' + C.ic('alert', 'ic-16') + '<span><b>La licencia de ' + e(c.nombre) + ' venció el ' + C.fecha(c.vence) + '.</b> Elija a otra persona para manejar' + ir + '.</span></p>';
    if (l.pronto) return '<p class="aviso info">' + C.ic('clock', 'ic-16') + '<span>La licencia de ' + e(c.nombre) + ' vence el ' + C.fecha(c.vence) + '. Recuérdele renovarla.' + PROPUESTA + '</span></p>';
    return '';
  }
  function transportistasGuia() { return enUso('transportistas'); }
  function llenarConductor(b, c) { b.conductor = c.nombre; b.dni = c.dni; b.licencia = c.licencia; }
  Object.assign(C.acciones, {
    'flota-g-vehiculo': function (el) {
      var v = deFlota('vehiculos', el.dataset.id), b = borrador();
      if (!v) return;
      b.placa = v.placa;
      var c = v.conductor ? deFlota('conductores', v.conductor) : null;
      if (c && c.estado === 'activo' && !b.dni && !b.conductor) llenarConductor(b, c);
      C.guardar(); pintarForm();
    },
    'flota-g-conductor': function (el) {
      var c = deFlota('conductores', el.dataset.id), b = borrador();
      if (!c) return;
      llenarConductor(b, c); C.guardar(); pintarForm();
    }
  });

  /* ======================== La tiquetera de cada caja (ola 2) ========================
     Qué tiquetera usa cada caja, el ancho del papel, si abre el cajón, cómo
     se conecta y el ticket tal como sale, a su ancho real. */
  function tiqDe(caja) { var t = S().tiqueteras[caja]; return t && t.estado === 'conectada' ? t : null; }
  // Imprimir dice adónde va: a la tiquetera de la caja, o a la impresora si la caja no tiene
  C.avisoImprimir = function (que, varios) {
    var t = tiqDe(C.sede(C.E.sesion.sede).caja);
    C.aviso(t ? 'Se ' + (varios ? 'mandaron ' : 'mandó ') + que + ' a la tiquetera.'
      : 'Esta caja no tiene tiquetera. ' + que.charAt(0).toUpperCase() + que.slice(1) + (varios ? ' se imprimen' : ' se imprime') + ' en la impresora de la computadora.', { icono: 'printer' });
  };
  function modeloTiq(id) { return D.tiqueteras.find(function (t) { return t.id === id; }) || D.tiqueteras[D.tiqueteras.length - 1]; }
  C.textoTiquetera = function () {
    var con = D.cajas.filter(function (c) { return tiqDe(c.id); }).length;
    return con + ' de ' + C.cuenta(D.cajas.length, 'caja', 'cajas') + ' con tiquetera';
  };
  function puedeAparato(sede) { var m = C.miembro(C.E.sesion.persona); return C.yoPuedo('aparato') && !!m && (m.sedes === 'todas' || m.sedes.indexOf(sede) >= 0); }
  // Los renglones del ticket, con las letras que entran en el papel
  function centro(t, n) { t = String(t).slice(0, n); return ' '.repeat(Math.floor((n - t.length) / 2)) + t; }
  function lado(a, b, n) { var esp = n - a.length - b.length; return esp >= 1 ? a + ' '.repeat(esp) + b : a.slice(0, Math.max(0, n - b.length - 1)) + ' ' + b; }
  function partir(t, n) {
    var out = [], linea = '';
    String(t).split(' ').forEach(function (p) {
      if (!linea) linea = p; else if ((linea + ' ' + p).length <= n) linea += ' ' + p; else { out.push(linea); linea = p; }
      while (linea.length > n) { out.push(linea.slice(0, n)); linea = linea.slice(n); }
    });
    if (linea) out.push(linea);
    return out;
  }
  function ticketHTML(cajaId, ancho) {
    var pap = D.papelTiquetera[ancho], n = pap.letras, neg = C.negocio(), sede = C.sede(C.sedeDeCaja(cajaId) || C.E.sesion.sede);
    var v = C.E.ventas.slice().reverse().find(function (x) { return x.sede === sede.id && esElec(x) && !x.anulada && x.cobros.length; }) || C.E.ventas[C.E.ventas.length - 1];
    var cli = C.cliente(v.cliente), sol = function (x) { return C.soles(x).replace(/\s/g, ' '); }, raya = '-'.repeat(n), arriba = [], abajo = [];
    var impreso = D.impresoComprobante[v.comp] || nombreTipo(v.comp);
    arriba.push(centro(neg.nombre.toUpperCase(), n), centro('RUC ' + (neg.ruc || ''), n));
    partir(sede.direccion || 'Sede ' + sede.nombre, n).forEach(function (t) { arriba.push(centro(t, n)); });
    arriba.push(raya);
    partir(impreso.toUpperCase(), n).forEach(function (t) { arriba.push(centro(t, n)); });
    arriba.push(centro(C.sunatNumero(v), n), lado(C.fecha(v.fecha), C.hora(v.fecha), n));
    partir('Cliente: ' + cli.nombre, n).forEach(function (t) { arriba.push(t); });
    if (cli.ruc || cli.dni) arriba.push(cli.ruc ? 'RUC ' + cli.ruc : 'DNI ' + cli.dni);
    arriba.push(raya);
    v.lineas.forEach(function (l) {
      var p = C.producto(l.p);
      partir(p.nombre, n).forEach(function (t) { arriba.push(t); });
      if (l.v) arriba.push(' ' + C.etiquetaVariante(p, l.v));
      arriba.push(lado(' ' + l.cant + ' x ' + sol(l.precio), sol(l.cant * l.precio - (l.desc || 0)), n));
    });
    var total = C.totalVenta(v), base = total / (1 + D.igv);
    arriba.push(raya, lado('Valor de venta', sol(base), n), lado('IGV ' + C.pct(D.igv).replace(/\s/g, ' '), sol(total - base), n), lado('TOTAL', sol(total), n));
    v.cobros.filter(function (c) { return c.monto > 0; }).forEach(function (c) { arriba.push(lado(C.medio(c.medio).nombre, sol(c.monto), n)); });
    partir('Representación impresa de la ' + impreso.toLowerCase() + '. Puede consultarla en SUNAT con su número.', n).forEach(function (t) { abajo.push(centro(t, n)); });
    abajo.push('');
    partir('Cambios hasta ' + C.cuenta(C.regla('plazo-cambios'), 'día', 'días') + ' con este ticket.', n).forEach(function (t) { abajo.push(centro(t, n)); });
    abajo.push(centro('Atendió: ' + C.persona(v.vendedor).corto, n));
    var estilo = '--o2-papel:' + ancho + 'mm;--o2-margen:' + (ancho - pap.imprime) / 2 + 'mm;--o2-letra:' + (pap.imprime / n / 0.6).toFixed(3) + 'mm';
    return '<div class="o2-ticket" style="' + estilo + '" role="img" aria-label="Así sale el ticket en papel de ' + ancho + ' mm"><pre>' + e(arriba.join('\n')) + '</pre>' +
      '<div class="o2-ticket__qr" aria-hidden="true">' + C.ic('qr-code') + '</div><pre>' + e(abajo.join('\n')) + '</pre></div>';
  }

  C.ruta('ajustes-tiquetera', function () {
    var s = S();
    if (!s.tiqCaja || !D.cajas.some(function (c) { return c.id === s.tiqCaja; })) s.tiqCaja = (D.cajas.find(function (c) { return c.sede === C.E.sesion.sede; }) || D.cajas[0]).id;
    var caja = D.cajas.find(function (c) { return c.id === s.tiqCaja; }), con = conexionDe(caja.id), conx = D.conexiones[con], t = tiqDe(caja.id), puede = puedeAparato(caja.sede);
    var mod = t ? modeloTiq(t.modelo) : null, ancho = t ? t.ancho : null;
    var modelos = D.tiqueteras.filter(function (m) { return !m.conexion || m.conexion === con; });
    var dis = puede ? '' : ' disabled';
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Tiquetera', bajada: 'La impresora de tickets de cada caja: el papel, el cajón del dinero y una prueba.' }) +
      '<p class="aviso info">' + C.ic('smartphone', 'ic-16') + '<span>En el celular, la caja se usa en la app de Coddvisor: ahí se conecta la tiquetera por Bluetooth. Desde el navegador del celular no se imprime.</span></p>' +
      '<div class="chips chips-desliza" role="group" aria-label="Caja">' + D.cajas.map(function (c) {
        return '<button class="chip" aria-pressed="' + (c.id === caja.id) + '" data-accion="o2-t-caja" data-valor="' + c.id + '">' + C.ic(D.conexiones[conexionDe(c.id)].aparato, 'ic-16') + e(c.nombre) + '</button>';
      }).join('') + '</div>' +
      (puede ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>La cambia quien puede vincular aparatos a las cajas de esta sede. Usted puede imprimir una prueba.</span></p>') +
      '<section class="tarjeta-plana" aria-label="La tiquetera de ' + e(caja.nombre) + '"><div class="lista-simple">' +
        (t ? fila(conx.icono, 'tono-ok', e(mod.nombre), C.estadoHTML({ t: 'Conectada ' + conx.corto + ' desde el ' + C.fecha(t.desde), tono: 'ok', ic: 'circle-check' }),
            '<button class="btn btn-2" data-accion="o2-t-prueba">' + C.ic('printer') + 'Imprimir una prueba</button>')
          : fila('printer', '', 'Esta caja no tiene tiquetera', 'Imprime en la impresora de la computadora o manda el comprobante por WhatsApp.', puede ? '<button class="btn btn-principal" data-accion="o2-t-buscar">' + C.ic('search') + 'Buscar tiquetera</button>' : '')) +
      '</div></section>' +
      (t ? '<section class="tarjeta bloque" aria-labelledby="o2-t-cfg"><h2 id="o2-t-cfg">Cómo imprime</h2>' +
          '<div class="campo"><label for="o2-t-modelo">Modelo</label><select class="control" id="o2-t-modelo" data-cambio="o2-t-modelo"' + dis + '>' + modelos.map(function (m) {
            return '<option value="' + m.id + '"' + (m.id === mod.id ? ' selected' : '') + '>' + e(m.nombre) + (m.probada ? '' : ' (sin probar)') + '</option>';
          }).join('') + '</select>' + (mod.probada ? '<span class="campo__nota">Probada con Coddvisor.</span>' : '<span class="campo__nota">Puede funcionar igual. Imprima una prueba; si sale mal, escríbanos desde Ayuda.</span>') + '</div>' +
          '<div class="campo"><span class="campo__rotulo" id="o2-t-r-ancho">Ancho del papel</span><div class="segmento" role="radiogroup" aria-labelledby="o2-t-r-ancho">' + Object.keys(D.papelTiquetera).map(function (a) {
            var ok = mod.anchos.indexOf(+a) >= 0;
            return '<button type="button" role="radio" aria-checked="' + (+a === ancho) + '" data-accion="o2-t-ancho" data-valor="' + a + '"' + (ok && puede ? '' : ' disabled') + '>' + a + ' mm</button>';
          }).join('') + '</div><span class="campo__nota">En papel de ' + ancho + ' mm entran ' + D.papelTiquetera[ancho].letras + ' letras por renglón.</span></div>' +
          '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>Abre el cajón del dinero al cobrar en efectivo <span class="etiqueta">Propuesta</span></b><span class="suave chico">' + (mod.cajon ? 'El cajón va conectado a la tiquetera con su cable.' : 'Esta tiquetera no abre cajón.') + '</span></span>' +
            '<span class="fila-ajuste__fin"><label class="interruptor"><input type="checkbox" data-cambio="o2-t-cajon" aria-label="Abre el cajón al cobrar en efectivo"' + (t.cajon && mod.cajon ? ' checked' : '') + (mod.cajon && puede ? '' : ' disabled') + '><span class="pista"></span></label></span></div>' +
          (puede ? '<div class="botones"><button class="btn btn-2" data-accion="o2-t-buscar">' + C.ic('refresh') + 'Buscar de nuevo</button><button class="btn btn-2" data-accion="o2-t-quitar">' + C.ic('x') + 'Quitar esta tiquetera</button></div>' : '') +
        '</section>' : '') +
      '<section class="tarjeta bloque" aria-labelledby="o2-t-con"><h2 id="o2-t-con">Cómo se conecta</h2><p class="medio o2-con">' + C.ic(conx.icono, 'ic-16') + '<span>' + e(conx.t) + '. Aparato de esta caja: ' + e(minus(caja.aparato)) + '.</span></p>' +
        '<ol class="o2-pasos">' + conx.pasos.map(function (p) { return '<li>' + e(p) + '</li>'; }).join('') + '</ol></section>' +
      (t ? '<section class="tarjeta bloque" aria-labelledby="o2-t-ver"><div class="bloque__enc"><h2 id="o2-t-ver">Así sale su ticket</h2><span class="suave chico">A su ancho real: ' + ancho + ' mm</span></div>' +
          '<div class="o2-ticket-caja">' + ticketHTML(caja.id, ancho) + '</div>' +
          '<p class="suave chico">Al pie va su plazo para cambios, de «Reglas de su tienda». <span class="etiqueta">Propuesta</span></p></section>' : '') +
    '</div>';
    C.pantalla({ titulo: 'Tiquetera', activo: 'ajustes', html: html });
  });
  function cambiarTiq(fn, texto) {
    var s = S(), antes = C.copia(s.tiqueteras);
    fn(s); C.guardar(); C.resolver();
    if (texto) C.aviso(texto, { icono: 'printer', boton: 'Deshacer', fn: function () { S().tiqueteras = antes; C.guardar(); C.resolver(); } });
  }
  Object.assign(C.acciones, {
    'o2-t-caja': function (el) { S().tiqCaja = el.dataset.valor; C.guardar(); C.resolver(); },
    'o2-t-prueba': function () { var t = tiqDe(S().tiqCaja); C.aviso('Se mandó una prueba a la ' + (t ? minus(modeloTiq(t.modelo).nombre) : 'tiquetera') + '. Revise que salga completa.', { icono: 'printer' }); },
    'o2-t-buscar': function () {
      var caja = S().tiqCaja, con = conexionDe(caja), mod = D.tiqueteras.find(function (m) { return m.conexion === con && m.probada; });
      cambiarTiq(function (s) { s.tiqueteras[caja] = { modelo: mod.id, ancho: mod.anchos[0], cajon: mod.cajon, estado: 'conectada', desde: C.ahora() }; }, 'Encontramos la ' + minus(mod.nombre) + '. Imprima una prueba.');
    },
    'o2-t-quitar': function () { var caja = S().tiqCaja; cambiarTiq(function (s) { s.tiqueteras[caja].estado = 'quitada'; }, 'Quitó la tiquetera de esta caja.'); },
    'o2-t-modelo': function (el) {
      var caja = S().tiqCaja, mod = modeloTiq(el.value);
      cambiarTiq(function (s) { var t = s.tiqueteras[caja]; t.modelo = mod.id; if (mod.anchos.indexOf(t.ancho) < 0) t.ancho = mod.anchos[0]; if (!mod.cajon) t.cajon = false; }, 'Ahora imprime con la ' + minus(mod.nombre) + '.');
    },
    'o2-t-ancho': function (el) { var caja = S().tiqCaja, a = +el.dataset.valor; cambiarTiq(function (s) { s.tiqueteras[caja].ancho = a; }, 'El ticket sale en papel de ' + a + ' mm.'); },
    'o2-t-cajon': function (el) { var caja = S().tiqCaja, on = el.checked; cambiarTiq(function (s) { s.tiqueteras[caja].cajon = on; }, on ? 'El cajón se abre al cobrar en efectivo.' : 'El cajón ya no se abre solo.'); }
  });

  /* ======================== En la ficha de la venta: «Ante SUNAT» ======================== */
  function filaDoc(tipo, id, est, texto, href) {
    return '<div class="o2-doc-fila"><span class="o2-doc-fila__txt"><b>' + e(tipo) + ' ' + (href ? '<a class="enlace mono" href="' + href + '">' + e(id) + '</a>' : '<span class="mono">' + e(id) + '</span>') + '</b>' +
      (texto ? '<span class="suave chico">' + texto + '</span>' : '') + '</span>' + estadoHTML(est, id) + '</div>';
  }
  C.sunatVenta = function (v) {
    if (!esElec(v)) return '';
    var s = S(), x = s.envios[v.id], est = estadoVentaSunat(v), r = x && respuesta(x.respuesta), c = corregido(v.id), b = bajaDe(v.id);
    var notas = s.notas.filter(function (n) { return n.venta === v.id; });
    var pl = esperaEnvio(est) ? plazoDe({ clase: 'venta', id: v.id, tipo: v.comp, fecha: v.fecha }) : null;
    var txt = r ? e(r.t) : b ? 'Por qué: ' + e(minus(b.motivo)) + '.' : est === 'por-enviar' ? 'Se hizo sin internet. Sale sola cuando vuelva. ' + plazoHTML(pl)
      : est === 'en-cola' ? 'El servicio de emisión no responde. No tiene que hacer nada: se reintenta solo. ' + plazoHTML(pl) : '';
    var boton = '';
    if (est === 'rechazado' && !c && r && r.arreglo) boton = '<button class="btn btn-principal btn-ancho" data-accion="o2-corregir" data-id="' + e(v.id) + '">' + C.ic('pencil') + 'Corregir y emitir de nuevo</button>';
    else if (est === 'por-enviar') boton = '<button class="btn btn-2 btn-ancho" data-accion="o2-reenviar" data-ids="' + e(v.id) + '">' + C.ic('send') + 'Enviar ahora</button>';
    return '<section class="tarjeta bloque" id="o2-sunat-venta" data-venta="' + e(v.id) + '" aria-labelledby="o2-t-sunat"><div class="bloque__enc"><h2 id="o2-t-sunat">Ante SUNAT</h2><a class="enlace chico" href="#comprobantes">Comprobantes</a></div>' +
      '<div class="lista-simple">' +
        filaDoc(nombreTipo(v.comp), v.id, est, txt) +
        (c ? filaDoc(nombreTipo(v.comp), c, estadoId(c), 'La emitida de nuevo, con el dato corregido.') : '') +
        notas.map(function (n) { return filaDoc('Nota de crédito', n.id, n.estado, C.soles(n.monto) + ': ' + e(motivoNota(n.motivo).t.toLowerCase()) + '.', '#nota-' + e(n.id)); }).join('') +
      '</div>' + boton + '</section>';
  };
})();
