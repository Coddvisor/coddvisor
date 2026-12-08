/* Campos a su medida y sus documentos (Ajustes, grupo «A su medida»).
   Propuesta: no está en las olas 0 a 4 ni tiene requerimiento escrito. Es parte de lo que trae de más
   el plan mayor (la función «a-medida» de D.funcionesPlan): el candado lo pone nucleo.js.
   Dibuja tres pantallas:
     ajustes-campos          los datos propios que el dueño le agrega a cada ficha
     ajustes-plantillas      cómo se ve cada papel que el negocio entrega
     ajustes-plantilla-<id>  las opciones de un documento, con su vista previa al instante
   Nada se borra: un campo se apaga y conserva lo escrito; un documento vuelve a como viene de fábrica.
   Cada cambio queda anotado con quién y cuándo, y se puede deshacer. Solo cambia quien tiene el
   permiso «ajustes»; los demás ven. */
(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;
  var VERSION = 1;

  /* ======================== Los datos (nada fijo en el código) ======================== */
  Object.assign(D, {
    // Cuántos campos propios prendidos caben en una ficha. Propuesta: por confirmar.
    camposTope: 12,
    // Cuántas letras lleva el nombre de un campo y cuántas opciones una lista. Propuesta.
    campoNombreLargo: 30,
    campoOpcionesTope: 12,
    // Las fichas que aceptan campos propios. «ruta»: la pantalla de su módulo (si el módulo está apagado,
    // la ficha no sale). «uno», «varios», «un» y «del»: cómo se dice en una frase. «impreso»: qué papel es
    // «el documento impreso» de esa ficha. «base»: lo que la ficha ya trae, para la vista previa (de ejemplo).
    // «reservados»: nombres que el sistema ya usa y un campo propio no puede repetir.
    fichasCampos: [
      { id: 'producto', t: 'Producto', uno: 'producto', varios: 'productos', un: 'un producto', del: 'del producto', ic: 'package', ruta: 'productos', impreso: 'la etiqueta',
        base: [['Nombre', 'Polo básico de algodón'], ['Precio', 'S/ 29.90']],
        reservados: ['nombre', 'código', 'codigo', 'precio', 'costo', 'categoría', 'categoria', 'stock', 'talla', 'color', 'material', 'temporada'] },
      { id: 'cliente', t: 'Cliente', uno: 'cliente', varios: 'clientes', un: 'un cliente', del: 'del cliente', ic: 'users', ruta: 'clientes', impreso: 'la cotización y el comprobante',
        base: [['Nombre', 'Carmen Flores'], ['Celular', '987 000 111']],
        reservados: ['nombre', 'dni', 'ruc', 'celular', 'dirección', 'direccion', 'correo', 'nota', 'cumpleaños', 'cumpleanos'] },
      { id: 'proveedor', t: 'Proveedor', uno: 'proveedor', varios: 'proveedores', un: 'un proveedor', del: 'del proveedor', ic: 'truck', ruta: 'proveedores', impreso: 'la orden de compra',
        base: [['Nombre', 'Textiles Andinos S.A.C.'], ['RUC', '20000000011']],
        reservados: ['nombre', 'ruc', 'celular', 'contacto', 'plazo'] },
      { id: 'venta', t: 'Venta', uno: 'venta', varios: 'ventas', un: 'una venta', del: 'de la venta', ic: 'receipt', ruta: 'ventas', impreso: 'el ticket y el comprobante',
        base: [['Cliente', 'Carmen Flores'], ['Total', 'S/ 140.71']],
        reservados: ['cliente', 'total', 'fecha', 'vendedor', 'comprobante', 'igv', 'serie', 'número', 'numero', 'ruc'] },
      { id: 'compra', t: 'Compra', uno: 'compra', varios: 'compras', un: 'una compra', del: 'de la compra', ic: 'shopping-bag', ruta: 'compras', impreso: 'la orden de compra',
        base: [['Proveedor', 'Textiles Andinos S.A.C.'], ['Total', 'S/ 996.00']],
        reservados: ['proveedor', 'total', 'fecha', 'comprobante', 'igv', 'serie', 'número', 'numero', 'ruc'] },
      { id: 'trabajador', t: 'Trabajador', uno: 'trabajador', varios: 'trabajadores', un: 'un trabajador', del: 'del trabajador', ic: 'user', ruta: 'personal', impreso: 'la boleta de pago',
        base: [['Cargo', 'Vendedora'], ['Sede', 'Gamarra']],
        reservados: ['nombre', 'dni', 'cargo', 'sueldo', 'sede', 'ingreso', 'celular'] }
    ],
    // Los tipos de dato de un campo propio
    tiposCampo: [
      { id: 'texto', t: 'Texto', ic: 'pencil', d: 'Una palabra o una frase corta' },
      { id: 'numero', t: 'Número', ic: 'calculator', d: 'Una cantidad o un monto' },
      { id: 'fecha', t: 'Fecha', ic: 'calendar', d: 'Un día del calendario' },
      { id: 'lista', t: 'Lista de opciones', ic: 'list', d: 'Se elige una de las que usted escribe' },
      { id: 'si-no', t: 'Sí o no', ic: 'circle-check', d: 'Se prende o se apaga' }
    ],
    // Dónde más se ve un campo, además de la ficha (ahí sale siempre). El impreso toma el nombre del papel de cada ficha.
    lugaresCampo: [
      { id: 'lista', t: 'En la lista', frase: 'en la lista' },
      { id: 'impreso', t: '', frase: '' },
      { id: 'reportes', t: 'En los reportes', frase: 'en los reportes' }
    ],
    // Los campos que el negocio de ejemplo (una tienda de ropa) ya tiene. «ve»: dónde más se ve.
    // «usado»: en cuántas fichas ya está lleno. «valor»: lo que dice en la ficha de muestra. «hace»: días desde hoy.
    camposEjemplo: [
      { id: 'c1', ficha: 'producto', nombre: 'Ubicación en la tienda', tipo: 'texto', ve: ['lista'], usado: 9, valor: 'Pasillo 2, colgador B', hace: -60 },
      { id: 'c2', ficha: 'producto', nombre: 'Cuidado de la prenda', tipo: 'lista', opciones: ['Lavar a mano', 'Lavar a máquina', 'Solo en seco'], ve: ['impreso'], usado: 12, valor: 'Lavar a máquina', hace: -60 },
      { id: 'c3', ficha: 'producto', nombre: 'Hecho en el Perú', tipo: 'si-no', ve: ['reportes'], usado: 12, valor: true, hace: -45 },
      { id: 'c4', ficha: 'producto', nombre: 'Marca del fabricante', tipo: 'texto', ve: [], usado: 5, estado: 'inactivo', hace: -90 },
      { id: 'c5', ficha: 'cliente', nombre: 'Talla que usa', tipo: 'lista', opciones: ['S', 'M', 'L', 'XL'], ve: ['lista'], usado: 4, valor: 'M', hace: -60 },
      { id: 'c6', ficha: 'cliente', nombre: 'Revende lo que compra', tipo: 'si-no', ve: ['reportes'], usado: 3, valor: true, hace: -60 },
      { id: 'c7', ficha: 'cliente', nombre: 'Cómo nos conoció', tipo: 'lista', opciones: ['Pasó por la tienda', 'Instagram', 'Se lo recomendaron'], ve: ['reportes'], usado: 5, valor: 'Instagram', hace: -30 },
      { id: 'c8', ficha: 'proveedor', nombre: 'Pedido mínimo', tipo: 'numero', ve: ['lista'], usado: 3, valor: '24', hace: -30 },
      { id: 'c9', ficha: 'venta', nombre: 'Para regalo', tipo: 'si-no', ve: ['impreso'], usado: 14, valor: true, hace: -6 },
      { id: 'c10', ficha: 'venta', nombre: 'Cómo se entrega', tipo: 'lista', opciones: ['Se lo lleva', 'Envío a domicilio', 'Envío por agencia'], obligatorio: true, ve: ['lista', 'reportes'], usado: 31, valor: 'Se lo lleva', hace: -20 },
      { id: 'c11', ficha: 'trabajador', nombre: 'Talla de uniforme', tipo: 'lista', opciones: ['S', 'M', 'L', 'XL'], ve: [], usado: 4, valor: 'M', hace: -50 },
      { id: 'c12', ficha: 'trabajador', nombre: 'Contacto de emergencia', tipo: 'texto', obligatorio: true, ve: [], usado: 4, valor: 'Su mamá, 987 000 222', hace: -50 }
    ],
    // Ideas para empezar, por ficha: [nombre, tipo]
    ideasCampo: {
      producto: [['Proveedor habitual', 'texto'], ['Fecha de llegada', 'fecha']],
      cliente: [['Nombre de su negocio', 'texto'], ['Día que suele venir', 'texto']],
      proveedor: [['Días que demora en entregar', 'numero'], ['Día de visita', 'texto']],
      venta: [['Motivo de la compra', 'texto']],
      compra: [['Guía del transportista', 'texto'], ['Quién recibió', 'texto'], ['Flete', 'numero']],
      trabajador: [['Cumpleaños', 'fecha'], ['Talla de calzado', 'numero']]
    },
    // Lo que no se toca. Texto legal por confirmar con un contador.
    camposFijosNota: 'Los datos que SUNAT pide en un comprobante (RUC, serie y número, fecha, IGV y total) no se quitan ni se renombran.',

    // Los colores de marca que se ofrecen para los documentos; el dueño también puede poner otro
    coloresDocumento: [
      { id: 'tinta', t: 'Tinta', hex: '#1F2023' },
      { id: 'marino', t: 'Azul marino', hex: '#1E2A4A' },
      { id: 'azul', t: 'Azul', hex: '#3B5B8C' },
      { id: 'olivo', t: 'Verde olivo', hex: '#5E6B3A' },
      { id: 'vino', t: 'Rojo vino', hex: '#6E1F2E' },
      { id: 'marron', t: 'Marrón', hex: '#5A3A24' }
    ],
    // De fábrica: el color de la marca y el tamaño del logo
    marcaDeFabrica: { color: 'tinta', logoTam: 'm' },
    // Los tamaños del logo
    tamanosLogo: [{ id: 'ch', t: 'Chico' }, { id: 'm', t: 'Mediano' }, { id: 'g', t: 'Grande' }],
    // Los papeles. «color»: si ese papel imprime el color de la marca.
    papelesDocumento: [
      { id: 'a4', t: 'Hoja A4', corto: 'A4', frase: 'en hoja A4', color: true },
      { id: 'ticket', t: 'Ticket de 80 mm', corto: 'Ticket', frase: 'en ticket de 80 mm', color: false, nota: 'La tiquetera imprime en un solo color.' }
    ],
    // Los datos del negocio que un documento puede mostrar. «fabrica»: sale si nadie lo cambia.
    // «valor»: uno de ejemplo, mientras el negocio no lo registre.
    datosNegocioDocumento: [
      { id: 'ruc', t: 'RUC', fabrica: true },
      { id: 'direccion', t: 'Dirección', fabrica: true },
      { id: 'celular', t: 'Celular', fabrica: true },
      { id: 'correo', t: 'Correo', valor: 'ventas@modakilla.ejemplo' },
      { id: 'instagram', t: 'Instagram', valor: '@modakilla.ejemplo' },
      { id: 'tienda', t: 'Tienda en línea', valor: 'modakilla.ejemplo' }
    ],
    // Lo que una norma obliga a mostrar: la nota que lo explica. Textos por confirmar con un contador.
    normasDocumento: {
      sunat: 'Lo pide SUNAT en todo comprobante electrónico: no se quita ni se le cambia el nombre.',
      laboral: 'Lo pide la norma laboral en toda boleta de pago: no se quita.'
    },
    // Cuántas letras lleva un texto del pie. Propuesta.
    pieDocumentoLargo: 160,
    // Los papeles que el negocio entrega. «ruta»: la pantalla de su módulo (apagado, el documento no sale).
    // «papeles»: en cuáles se imprime; el primero viene de fábrica. «opciones»: lo propio de cada uno.
    // «pies»: los textos del pie ({plazo}: los días para cambios de sus reglas; {celular} y {negocio}: los suyos).
    // «norma» y «fijos»: lo que una norma obliga a mostrar. «datosFijos»: datos del negocio que no se apagan.
    // «muestra»: los datos de ejemplo de la vista previa (los montos de la boleta de pago son de ejemplo, no un cálculo).
    documentos: [
      { id: 'cotizacion', t: 'Cotización', ic: 'sheet', d: 'Lo que le ofrece a un cliente antes de vender', ruta: 'cotizaciones', papeles: ['a4', 'ticket'],
        opciones: [
          { id: 'codigo', t: 'Código de cada producto' },
          { id: 'descuento', t: 'Descuento de cada producto', fabrica: true },
          { id: 'validez', t: 'Hasta cuándo vale', fabrica: true },
          { id: 'atendio', t: 'Quién atendió', fabrica: true },
          { id: 'firma', t: 'Espacio para la firma del cliente' }
        ],
        pies: [
          { id: 'condiciones', t: 'Condiciones', texto: 'Precios en soles, con IGV. Sujeto a lo que haya en stock.', fabrica: true },
          { id: 'pago', t: 'Cómo pagar', texto: 'Puede pagar con Yape, Plin, tarjeta o transferencia.' },
          { id: 'contacto', t: 'Para consultas', texto: 'Escríbanos por WhatsApp al {celular}.', fabrica: true }
        ],
        muestra: { numero: 'COT-0042', cliente: 'ramirez', vale: 7, atendio: 'lc', lineas: [['polo-basico', 12, 0], ['jean-slim', 6, 0], ['casaca-denim', 3, 10]] } },
      { id: 'orden', t: 'Orden de compra', ic: 'package-check', d: 'El pedido que le manda a su proveedor', ruta: 'ordenes-compra', papeles: ['a4'],
        opciones: [
          { id: 'codigo', t: 'Código de cada producto', fabrica: true },
          { id: 'costos', t: 'Costos y total', fabrica: true },
          { id: 'entrega', t: 'Dónde y cuándo entregar', fabrica: true },
          { id: 'pago', t: 'Cómo le va a pagar', fabrica: true },
          { id: 'firma', t: 'Firma de quien pide' }
        ],
        pies: [
          { id: 'recepcion', t: 'Al entregar', texto: 'Entregue con guía de remisión y factura. Se recibe de lunes a sábado, de 10 a. m. a 6 p. m.', fabrica: true },
          { id: 'contacto', t: 'Para consultas', texto: 'Cualquier cambio, avísenos por WhatsApp al {celular}.' }
        ],
        muestra: { numero: 'OC-0018', proveedor: 'andinos', entrega: 5, pago: 'A 30 días', pide: 'rq', lineas: [['polo-basico', 24, 0], ['polera-capucha', 12, 0], ['blusa-lino', 12, 0]] } },
      { id: 'ticket', t: 'Ticket de venta', ic: 'receipt', d: 'Lo que sale de la tiquetera al cobrar', ruta: 'ventas', papeles: ['ticket'], norma: 'sunat', datosFijos: ['ruc'],
        fijos: ['El nombre y el RUC de su negocio', 'El tipo y el número del comprobante', 'La fecha y la hora', 'Lo vendido, el IGV y el total', 'El código QR y la leyenda de SUNAT'],
        opciones: [
          { id: 'atendio', t: 'Quién atendió', fabrica: true },
          { id: 'codigo', t: 'Código de cada producto' },
          { id: 'ahorro', t: 'Cuánto ahorró su cliente', fabrica: true },
          { id: 'pago', t: 'Con qué pagó y su vuelto', fabrica: true }
        ],
        pies: [
          { id: 'cambios', t: 'Cambios y devoluciones', texto: 'Cambios hasta {plazo} días con este ticket y la prenda sin uso.', fabrica: true },
          { id: 'redes', t: 'Síganos', texto: 'Síganos en Instagram: @modakilla.ejemplo' },
          { id: 'gracias', t: 'Despedida', texto: 'Gracias por su compra.', fabrica: true }
        ],
        muestra: { numero: '00001234', cliente: 'carmen', atendio: 'lc', pago: 'Efectivo', recibido: 200, lineas: [['polo-basico', 2, 0], ['jean-slim', 1, 10]] } },
      { id: 'comprobante', t: 'Boleta o factura en hoja', ic: 'file-text', d: 'La hoja A4 de su comprobante electrónico', ruta: 'ventas', papeles: ['a4'], norma: 'sunat', datosFijos: ['ruc'],
        fijos: ['El nombre y el RUC de su negocio', 'El tipo y el número del comprobante', 'La fecha', 'Los datos de su cliente', 'Lo vendido, el IGV y el total', 'El total en letras', 'El código QR y la leyenda de SUNAT'],
        opciones: [
          { id: 'codigo', t: 'Código de cada producto' },
          { id: 'descuento', t: 'Descuento de cada producto', fabrica: true },
          { id: 'pago', t: 'Con qué pagó', fabrica: true },
          { id: 'atendio', t: 'Quién atendió' },
          { id: 'observaciones', t: 'Observaciones', fabrica: true }
        ],
        pies: [
          { id: 'cambios', t: 'Cambios y devoluciones', texto: 'Cambios hasta {plazo} días con su comprobante y la prenda sin uso.', fabrica: true },
          { id: 'pago', t: 'Cómo pagar', texto: 'Pagos con Yape o Plin al {celular}, a nombre de {negocio}.' },
          { id: 'gracias', t: 'Despedida', texto: 'Gracias por su compra.', fabrica: true }
        ],
        muestra: { numero: '00001234', numeroFactura: '00000321', cliente: 'carmen', clienteFactura: 'ramirez', atendio: 'lc', pago: 'Yape', observacion: 'Se entrega en la tienda.',
          lineas: [['polo-basico', 2, 0], ['jean-slim', 1, 10]] } },
      { id: 'guia', t: 'Guía de remisión', ic: 'truck', d: 'El papel que acompaña su mercadería en el camino', ruta: 'guias', papeles: ['a4', 'ticket'], norma: 'sunat', datosFijos: ['ruc'],
        fijos: ['El nombre y el RUC de su negocio', 'El número de la guía', 'De dónde sale y a dónde llega', 'Por qué se traslada y desde cuándo', 'Quién la lleva y cuánto pesa', 'Lo que se traslada', 'El código QR y la leyenda de SUNAT'],
        opciones: [
          { id: 'codigo', t: 'Código de cada producto', fabrica: true },
          { id: 'bultos', t: 'Cuántos bultos van', fabrica: true },
          { id: 'firma', t: 'Firma de quien recibe', fabrica: true }
        ],
        pies: [
          { id: 'recibir', t: 'Al recibir', texto: 'Revise la mercadería al recibir. Si algo no coincide, anótelo en esta guía.', fabrica: true },
          { id: 'contacto', t: 'Para consultas', texto: 'Cualquier consulta, escríbanos por WhatsApp al {celular}.' }
        ],
        muestra: { numero: 'T001-00000087', motivo: 'Traslado entre sus tiendas', de: 'gam', a: 'oli', lleva: 'Movilidad propia', conductor: 'jq', placa: 'ABC-000 (de ejemplo)', peso: '14 kg', bultos: 2,
          lineas: [['polo-basico', 20, 0], ['jean-slim', 10, 0], ['casaca-denim', 4, 0]] } },
      { id: 'vale', t: 'Vale', ic: 'ticket', d: 'El saldo a favor que su cliente se lleva', ruta: 'vales', papeles: ['ticket'],
        opciones: [
          { id: 'cliente', t: 'Nombre de su cliente', fabrica: true },
          { id: 'barras', t: 'Código de barras para leerlo en la caja', fabrica: true },
          { id: 'vence', t: 'Hasta cuándo vale', fabrica: true },
          { id: 'origen', t: 'De qué venta salió' }
        ],
        pies: [
          { id: 'uso', t: 'Cómo se usa', texto: 'Se usa en una o en varias compras hasta gastar el saldo. No se cambia por dinero.', fabrica: true },
          { id: 'gracias', t: 'Despedida', texto: 'Gracias por su preferencia.' }
        ],
        muestra: { numero: 'VALE-0031', cliente: 'carmen', monto: 89.9, vence: 60, origen: 'B001-00001198', barras: '2000000000312' } },
      { id: 'pago', t: 'Boleta de pago', ic: 'banknote', d: 'Lo que le entrega a cada trabajador con su sueldo', ruta: 'planilla', papeles: ['a4'], norma: 'laboral', datosFijos: ['ruc'],
        fijos: ['El nombre y el RUC de su negocio', 'Los datos del trabajador', 'El mes que se paga', 'Los ingresos, los descuentos y los aportes', 'Lo que recibe', 'La firma de su negocio'],
        opciones: [
          { id: 'sede', t: 'Sede donde trabaja', fabrica: true },
          { id: 'medio', t: 'Cómo se le pagó', fabrica: true },
          { id: 'vacaciones', t: 'Vacaciones que le quedan' },
          { id: 'firma', t: 'Firma del trabajador', fabrica: true }
        ],
        pies: [
          { id: 'constancia', t: 'Constancia', texto: 'Recibí conforme el importe de esta boleta.', fabrica: true },
          { id: 'mensaje', t: 'Mensaje a su equipo', texto: 'Gracias por su trabajo de este mes.' }
        ],
        muestra: { mes: -10, trabajador: 'Trabajador de ejemplo', dni: '00000000', cargo: 'Vendedora', sede: 'gam', ingreso: -400, medio: 'Depósito en su cuenta', vacaciones: '15 días',
          ingresos: [['Sueldo', 1300], ['Comisiones', 180]], descuentos: [['Aporte a su pensión', 192.4]], aportes: [['EsSalud, lo paga su negocio', 133.2]] } }
    ],
    // Lo que el negocio de ejemplo ya cambió: el color de su marca, tres cambios en sus documentos y su historia.
    aMedidaEjemplo: {
      marca: { color: 'vino' },
      docs: [
        { doc: 'ticket', clave: 'pie.redes', valor: true },
        { doc: 'cotizacion', clave: 'op.codigo', valor: true },
        { doc: 'cotizacion', sede: 'oli', clave: 'texto.contacto', valor: 'Escríbanos por WhatsApp al 987 000 888, tienda de Los Olivos.' }
      ],
      historial: [
        { hace: -2, hora: '17:40', quien: 'rq', texto: 'Ticket de venta: «Síganos» al pie', icono: 'receipt', area: 'docs' },
        { hace: -6, hora: '11:05', quien: 'rq', texto: 'Campo «Para regalo» agregado a la ficha de la venta', icono: 'plus', area: 'campos' },
        { hace: -9, hora: '10:15', quien: 'jq', texto: 'Cotización: nuevo texto de «Para consultas», solo en Los Olivos', icono: 'pencil', area: 'docs' },
        { hace: -9, hora: '10:12', quien: 'jq', texto: 'Cotización: «Código de cada producto» prendido', icono: 'sheet', area: 'docs' },
        { hace: -15, hora: '09:30', quien: 'jq', texto: 'Campo «Marca del fabricante» apagado', icono: 'ban', area: 'campos' },
        { hace: -20, hora: '16:20', quien: 'rq', texto: 'Color de su marca: Rojo vino', icono: 'palette', area: 'docs' }
      ]
    }
  });

  /* ======================== El estado ======================== */
  function sembrar() {
    var X = D.aMedidaEjemplo, valores = {}, docs = {};
    var campos = D.camposEjemplo.map(function (c, i) {
      var ve = c.ve || [];
      if (c.valor != null) ((valores[c.ficha] = valores[c.ficha] || { muestra: {} }).muestra)[c.id] = c.valor;
      return { id: c.id, ficha: c.ficha, nombre: c.nombre, tipo: c.tipo, opciones: (c.opciones || []).slice(), obligatorio: !!c.obligatorio,
        ve: { lista: ve.indexOf('lista') >= 0, impreso: ve.indexOf('impreso') >= 0, reportes: ve.indexOf('reportes') >= 0 },
        estado: c.estado || 'activo', orden: i, usado: c.usado || 0, creado: C.dia(c.hace || -30, '10:00'), quien: 'rq' };
    });
    D.documentos.forEach(function (d) { docs[d.id] = { todas: {}, sedes: {} }; });
    X.docs.forEach(function (x) {
      var g = docs[x.doc];
      if (!g) return;
      if (x.sede) (g.sedes[x.sede] = g.sedes[x.sede] || {})[x.clave] = x.valor; else g.todas[x.clave] = x.valor;
    });
    // «logo»: la imagen que sube el dueño; sin ella, sus documentos llevan sus iniciales en el color de su marca
    return { v: VERSION, campos: campos, sig: campos.length + 1, valores: valores, marca: { color: X.marca.color, hex: '', logo: '' }, docs: docs,
      historial: X.historial.map(function (h) { return { fecha: C.dia(h.hace, h.hora), quien: h.quien, texto: h.texto, icono: h.icono, area: h.area }; }) };
  }
  // Los campos propios y los documentos del negocio: C.aMedida(). «Empezar de cero» lo vuelve a sembrar.
  function S() { var E = C.E; if (!E.aMedida || E.aMedida.v !== VERSION) { E.aMedida = sembrar(); C.guardar(); } return E.aMedida; }
  C.aMedida = S;

  /* ======================== Lo común ======================== */
  function puede() { return C.yoPuedo('ajustes'); }
  function soloVer() {
    return puede() ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Solo quien es dueño del negocio cambia esto. Usted puede verlo.</span></p>';
  }
  function repintar() {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0;
    C.resolver();
    c = document.getElementById('contenido'); if (c) c.scrollTop = y;
  }
  function enLista(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }
  function redondo(n) { return Math.round(n * 100) / 100; }
  function sedes() { return D.sedes.concat(C.E.sedesNuevas || []); }
  function sedeDe(id) { var ss = sedes(); return ss.find(function (s) { return s.id === id; }) || ss[0]; }
  function campo(id, rotulo, control, nota) {
    return '<div class="campo"><label for="' + id + '">' + e(rotulo) + '</label>' + control + (nota ? '<p class="campo__nota">' + nota + '</p>' : '') +
      '<div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div></div>';
  }
  function errorEn(raiz, id, txt) {
    var c = raiz.querySelector('#' + id), m = raiz.querySelector('#' + id + '-msg');
    if (c) c.setAttribute('aria-invalid', String(!!txt));
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    return !!txt;
  }
  function interruptor(attrs, on, rotulo, quieto) {
    return '<label class="interruptor"><input type="checkbox" ' + attrs + (on ? ' checked' : '') + (quieto ? ' disabled' : '') + ' aria-label="' + e(rotulo) + '"><span class="pista"></span></label>';
  }

  // Cada cambio queda anotado con quién y cuándo. También sale en «Últimos cambios» de Ajustes, si esa lista ya existe.
  function anotar(texto, icono, area) {
    var h = { fecha: C.ahora(), quien: C.E.sesion.persona, texto: texto, icono: icono || 'pencil', area: area };
    S().historial.unshift(h);
    if (typeof C.anotarAjuste === 'function') C.anotarAjuste(texto, h.icono);
    else if (Array.isArray(C.E.historialAjustes)) C.E.historialAjustes.unshift({ fecha: h.fecha, quien: h.quien, texto: texto, icono: h.icono });
  }
  // Lo que se puede deshacer: todo menos la historia, que solo se anexa
  function foto() { var s = S(); return C.copia({ campos: s.campos, sig: s.sig, valores: s.valores, marca: s.marca, docs: s.docs }); }
  // Hace un cambio, lo anota y ofrece deshacerlo. «o.suave»: solo se repinta la vista previa.
  // «o.antes»: la foto de antes, si el cambio ya se venía viendo. «o.extra»: una frase más para el aviso.
  function cambiar(texto, icono, area, fn, o) {
    o = o || {};
    if (!puede()) { C.aviso('Solo quien es dueño del negocio cambia esto.', { icono: 'lock' }); return false; }
    var antes = o.antes || foto();
    fn();
    anotar(texto, icono, area);
    C.guardar();
    if (o.suave) refrescar(); else repintar();
    C.aviso(texto + '.' + (o.extra ? ' ' + o.extra : ''), { icono: icono, boton: 'Deshacer', fn: function () {
      Object.assign(S(), C.copia(antes));
      anotar('Deshecho: ' + texto, 'undo', area);
      C.guardar(); repintar();
    } });
    return true;
  }
  function ultimos(area) {
    var h = S().historial.filter(function (x) { return x.area === area; }).slice(0, 5);
    if (!h.length) return '';
    return '<section class="bloque"><h2>Últimos cambios</h2><div class="tarjeta-plana lista-simple">' + h.map(function (x) {
      return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic(x.icono || 'pencil') + '</span><span class="fila-ajuste__texto"><b>' + e(x.texto) + '</b>' +
        '<span class="suave chico">' + e(C.persona(x.quien).nombre) + ', ' + C.diaHora(x.fecha) + '</span></span></div>';
    }).join('') + '</div></section>';
  }

  /* ======================== Campos a su medida ======================== */
  var fichaVista = 'producto';   // la ficha que se está mirando
  var borr = null;               // el campo que se está creando o cambiando en el panel

  // Una ficha o un documento sale si la pantalla de su módulo existe, está prendida y viene en el plan
  function abre(ruta) { return C.existeRuta(ruta) && !C.moduloApagado(ruta) && !C.rutaSinPlan(ruta); }
  function fichas() { return D.fichasCampos.filter(function (f) { return abre(f.ruta); }); }
  function fichaDe(id) { return D.fichasCampos.find(function (f) { return f.id === id; }) || D.fichasCampos[0]; }
  function tipoDe(id) { return D.tiposCampo.find(function (t) { return t.id === id; }) || D.tiposCampo[0]; }
  function campoDe(id) { return S().campos.find(function (c) { return c.id === id; }); }
  function camposDe(ficha, todos) {
    return S().campos.filter(function (c) { return c.ficha === ficha && c.estado !== 'eliminado' && (todos || c.estado === 'activo'); })
      .sort(function (a, b) { return a.orden - b.orden; });
  }
  function lugarT(l, f) { return l.id === 'impreso' ? 'En ' + f.impreso : l.t; }
  function seVe(c, f) {
    var d = ['en la ficha'];
    D.lugaresCampo.forEach(function (l) { if (c.ve[l.id]) d.push(l.id === 'impreso' ? 'en ' + f.impreso : l.frase); });
    return 'Se ve ' + enLista(d);
  }
  function lleno(f) {
    if (camposDe(f.id).length < D.camposTope) return false;
    C.aviso('Ya tiene ' + D.camposTope + ' campos prendidos en la ficha ' + f.del + '. Apague uno para sumar otro.', { icono: 'info' });
    return true;
  }

  // Lo que otros módulos preguntan: los campos prendidos de una ficha, en su orden.
  // «lugar»: 'lista', 'impreso' o 'reportes' deja solo los que se ven ahí.
  C.camposDe = function (ficha, lugar) {
    if (!C.tieneFuncion('a-medida')) return [];
    return camposDe(ficha).filter(function (c) { return !lugar || lugar === 'ficha' || c.ve[lugar]; });
  };
  // Lo que un registro tiene escrito en un campo propio
  C.valorCampo = function (ficha, registro, idCampo) { return (((S().valores[ficha] || {})[registro]) || {})[idCampo]; };

  // El control de un campo, como sale en la ficha
  function controlCampo(c, valor, attrs, id) {
    var nombre = c.nombre || 'Campo sin nombre', a = attrs || '';
    if (c.tipo === 'si-no') {
      return '<div class="pe-ficha__sino"><span class="campo__rotulo" id="' + id + '-r">' + e(nombre) + '</span>' +
        '<label class="interruptor"><input type="checkbox" id="' + id + '" aria-labelledby="' + id + '-r"' + (valor ? ' checked' : '') + ' ' + a + '><span class="pista"></span></label></div>';
    }
    var ctl;
    if (c.tipo === 'lista') {
      ctl = '<select class="control" id="' + id + '" ' + a + '><option value="">Elija</option>' + c.opciones.map(function (o) {
        return '<option' + (o === valor ? ' selected' : '') + '>' + e(o) + '</option>';
      }).join('') + '</select>';
    } else if (c.tipo === 'fecha') ctl = '<input class="control" type="date" id="' + id + '" value="' + e(valor || '') + '" ' + a + '>';
    else if (c.tipo === 'numero') ctl = '<input class="control" inputmode="decimal" id="' + id + '" value="' + e(valor || '') + '" placeholder="0" ' + a + '>';
    else ctl = '<input class="control" id="' + id + '" value="' + e(valor || '') + '" autocomplete="off" ' + a + '>';
    return '<div class="campo"><label for="' + id + '">' + e(nombre) + (c.obligatorio ? ' <span class="etiqueta pe-etq">Obligatorio</span>' : '') + '</label>' + ctl + '</div>';
  }
  function baseHTML(f) {
    return '<div class="pe-ficha__base" aria-hidden="true">' + f.base.map(function (b) {
      return '<span><span class="rotulo">' + e(b[0]) + '</span><span>' + e(b[1]) + '</span></span>';
    }).join('') + '</div>';
  }
  // Los campos propios de una ficha, listos para ponerlos en ella: cada control guarda lo que se escribe.
  // «o.base»: la ficha de muestra, con su marco y lo que ya trae (de ejemplo); sin él, los campos van sueltos
  // dentro de la ficha de verdad. «o.soloVer»: no deja escribir.
  C.camposFichaHTML = function (ficha, registro, o) {
    o = o || {};
    if (!C.tieneFuncion('a-medida')) return '';
    var f = fichaDe(ficha), cs = camposDe(ficha), vals = ((S().valores[ficha] || {})[registro]) || {};
    if (!cs.length && !o.base) return '';
    return '<div class="pe-ficha' + (o.base ? '' : ' pe-ficha--en') + '">' + (o.base ? baseHTML(f) : '') + cs.map(function (c) {
      return controlCampo(c, vals[c.id], 'data-cambio="pe-valor" data-ficha="' + e(ficha) + '" data-reg="' + e(registro) + '" data-campo="' + e(c.id) + '"' + (o.soloVer ? ' disabled' : ''), 'pe-v-' + c.id);
    }).join('') + '</div>';
  };

  function filaCampo(c, i, lista, f, p) {
    var t = tipoDe(c.tipo), on = c.estado === 'activo';
    var que = c.tipo === 'lista' ? 'Lista de ' + C.cuenta(c.opciones.length, 'opción', 'opciones') : t.t;
    var uso = c.usado ? C.cuenta(c.usado, f.uno, f.varios) : '';
    var det = on ? que + '. ' + seVe(c, f) + '. ' + (uso ? 'Lleno en ' + uso + '.' : 'Todavía sin datos.')
      : que + '. Apagado.' + (uso ? ' Conserva lo escrito en ' + uso + '.' : '');
    return '<div class="fila-ajuste pe-campo' + (on ? '' : ' pe-campo--apagado') + '">' +
      '<span class="tarea__ico">' + C.ic(t.ic) + '</span>' +
      '<span class="fila-ajuste__texto"><b>' + e(c.nombre) + (c.obligatorio && on ? ' <span class="etiqueta pe-etq">Obligatorio</span>' : '') + '</b>' +
        '<span class="suave chico">' + e(det) + '</span></span>' +
      '<span class="fila-ajuste__fin">' +
        (p && on ? '<span class="mover"><button data-accion="pe-campo-mover" data-id="' + e(c.id) + '" data-d="-1" aria-label="Subir ' + e(c.nombre) + '"' + (i === 0 ? ' disabled' : '') + '>' + C.ic('chevron-up', 'ic-16') + '</button>' +
          '<button data-accion="pe-campo-mover" data-id="' + e(c.id) + '" data-d="1" aria-label="Bajar ' + e(c.nombre) + '"' + (i === lista.length - 1 ? ' disabled' : '') + '>' + C.ic('chevron-down', 'ic-16') + '</button></span>' : '') +
        (on ? '<button class="enlace chico" data-accion="pe-campo-cambiar" data-id="' + e(c.id) + '">' + C.ic('pencil', 'ic-16') + 'Cambiar</button>' : '') +
        interruptor('data-cambio="pe-campo-activo" data-id="' + e(c.id) + '"', on, (on ? 'Apagar ' : 'Prender ') + c.nombre, !p) +
      '</span></div>';
  }

  /* Campos a su medida: por cada ficha, los datos propios del negocio, con su tipo, si son obligatorios y dónde se ven.
     Propuesta: no está en las olas 0 a 4. */
  C.ruta('ajustes-campos', function () {
    var fs = fichas();
    if (!fs.length) { C.rutas['no-existe'](); return; }
    if (!fs.some(function (x) { return x.id === fichaVista; })) fichaVista = fs[0].id;
    var f = fichaDe(fichaVista), todos = camposDe(f.id, true), p = puede();
    var activos = todos.filter(function (c) { return c.estado === 'activo'; }), apagados = todos.filter(function (c) { return c.estado !== 'activo'; });
    var usados = todos.map(function (c) { return c.nombre.toLowerCase(); });
    var ideas = (D.ideasCampo[f.id] || []).map(function (x, i) { return { i: i, t: x[0] }; }).filter(function (x) { return usados.indexOf(x.t.toLowerCase()) < 0; });
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Campos a su medida', bajada: 'Agregue sus propios datos a lo que ya registra.',
        acciones: '<button class="btn btn-principal" data-accion="pe-campo-nuevo">' + C.ic('plus') + 'Agregar un campo</button>' }) +
      soloVer() +
      '<div class="chips chips-desliza pe-fichas" role="group" aria-label="De qué ficha">' + fs.map(function (x) {
        return '<button class="chip" aria-pressed="' + (x.id === f.id) + '" data-accion="pe-ficha" data-id="' + x.id + '">' + C.ic(x.ic, 'ic-16') + e(x.t) +
          '<span class="cuenta">' + camposDe(x.id).length + '</span></button>';
      }).join('') + '</div>' +
      '<section class="bloque">' +
        '<div class="bloque__enc"><h2>En la ficha ' + e(f.del) + '</h2>' +
          '<span class="pe-cuenta"><span class="medio chico">' + activos.length + ' de ' + D.camposTope + ' campos</span><span class="etiqueta">Propuesta</span>' +
            (activos.length ? '<button class="enlace chico" data-accion="pe-ver-ficha">' + C.ic('eye', 'ic-16') + 'Ver la ficha</button>' : '') + '</span></div>' +
        (todos.length ? '<div class="tarjeta-plana lista-simple">' +
            activos.map(function (c, i) { return filaCampo(c, i, activos, f, p); }).join('') +
            apagados.map(function (c, i) { return filaCampo(c, i, apagados, f, p); }).join('') + '</div>'
          : '<div class="tarjeta-plana">' + C.vacio({ icono: 'sliders', titulo: 'La ficha ' + f.del + ' todavía no tiene campos suyos',
              texto: p ? 'Agregue el dato que hoy apunta en un cuaderno. Sale en la ficha apenas lo guarda.' : 'Los agrega quien es dueño del negocio.',
              boton: '<button class="btn btn-principal" data-accion="pe-campo-nuevo">' + C.ic('plus') + 'Agregar un campo</button>' }) + '</div>') +
        (p && ideas.length ? '<div class="chips pe-ideas"><span class="suave chico">Ideas:</span>' + ideas.map(function (x) {
          return '<button class="chip" data-accion="pe-campo-idea" data-i="' + x.i + '">' + C.ic('plus', 'ic-16') + e(x.t) + '</button>';
        }).join('') + '</div>' : '') +
        (f.id === 'producto' && C.existeRuta('atributos') && !C.moduloApagado('atributos')
          ? '<p class="suave chico">Las tallas, los colores y el material ya tienen su lugar en <a class="enlace chico" href="#atributos">Atributos</a>.</p>' : '') +
        '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>' + e(D.camposFijosNota) + '</span></p>' +
      '</section>' +
      ultimos('campos') + '</div>';
    C.pantalla({ titulo: 'Campos a su medida', activo: 'ajustes', html: html });
  });

  // La vista previa del panel: lo que la ficha ya trae y, debajo, el campo como va quedando
  function pintarPrevia() {
    var caja = document.getElementById('pe-previa');
    if (!caja || !borr) return;
    var f = fichaDe(borr.ficha), mas = D.lugaresCampo.filter(function (l) { return borr.ve[l.id]; }).map(function (l) { return l.id === 'impreso' ? 'en ' + f.impreso : l.frase; });
    caja.innerHTML = '<div class="pe-ficha">' + baseHTML(f) + controlCampo(borr, '', '', 'pe-p-campo') + '</div>' +
      (mas.length ? '<p class="suave chico">También sale ' + e(enLista(mas)) + '.</p>' : '');
  }
  function leerBorrador(raiz) {
    var n = raiz.querySelector('#pe-c-nombre'), o = raiz.querySelector('#pe-c-opciones'), ob = raiz.querySelector('#pe-c-obl');
    if (n) borr.nombre = n.value.trim().replace(/\s+/g, ' ');
    if (o) {
      var vistas = {};
      borr.opciones = o.value.split('\n').map(function (x) { return x.trim(); }).filter(function (x) {
        var k = x.toLowerCase(); if (!x || vistas[k]) return false; vistas[k] = true; return true;
      }).slice(0, D.campoOpcionesTope);
    }
    if (ob) borr.obligatorio = borr.tipo !== 'si-no' && ob.checked;
  }
  function abrirCampo(c, idea) {
    var f = fichaDe(c ? c.ficha : fichaVista);
    borr = c ? C.copia(c) : { id: null, ficha: f.id, nombre: idea ? idea[0] : '', tipo: idea ? idea[1] : 'texto', opciones: [], obligatorio: false,
      ve: { lista: false, impreso: false, reportes: false }, estado: 'activo', usado: 0 };
    var conDatos = !!(c && c.usado), t = tipoDe(borr.tipo);
    C.panel({ titulo: c ? 'Cambiar el campo' : 'Campo nuevo ' + f.del,
      html: '<form id="pe-form-campo" class="bloque" novalidate>' +
        campo('pe-c-nombre', 'Nombre', '<input class="control" id="pe-c-nombre" maxlength="' + D.campoNombreLargo + '" autocomplete="off" data-foco data-entrada="pe-campo-borrador" value="' + e(borr.nombre) + '">') +
        '<div class="campo"><span class="campo__rotulo" id="pe-c-tipo-r">Qué se anota</span>' +
          (conDatos ? '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>' + e(t.t) + '. Ya tiene datos en ' + C.cuenta(c.usado, f.uno, f.varios) + ': el tipo no se cambia.</span></p>'
            : '<div class="opciones" role="radiogroup" aria-labelledby="pe-c-tipo-r">' + D.tiposCampo.map(function (x) {
                return '<button type="button" class="opcion" role="radio" aria-checked="' + (x.id === borr.tipo) + '" data-accion="pe-campo-tipo" data-id="' + x.id + '">' + C.ic(x.ic) + '<span>' + e(x.t) + '</span></button>';
              }).join('') + '</div><p class="campo__nota" id="pe-c-tipo-n">' + e(t.d) + '.</p>') + '</div>' +
        '<div id="pe-c-lista"' + (borr.tipo === 'lista' ? '' : ' hidden') + '>' +
          campo('pe-c-opciones', 'Opciones', '<textarea class="control" id="pe-c-opciones" rows="4" data-entrada="pe-campo-borrador">' + e(borr.opciones.join('\n')) + '</textarea>',
            'Una por renglón. Si quita una, las fichas que ya la tienen la conservan.') + '</div>' +
        '<div class="fila-ajuste fila-interruptor" id="pe-c-oblig"' + (borr.tipo === 'si-no' ? ' hidden' : '') + '><span class="fila-ajuste__texto"><b>Obligatorio</b>' +
          '<span class="suave chico">La ficha no se guarda sin este dato.</span></span><span class="fila-ajuste__fin">' +
          interruptor('id="pe-c-obl" data-cambio="pe-campo-borrador"', borr.obligatorio, 'Obligatorio') + '</span></div>' +
        '<div class="campo"><span class="campo__rotulo">Dónde más se ve</span><div class="chips"><span class="etiqueta">' + C.ic('lock', 'ic-16') + 'En la ficha, siempre</span>' +
          D.lugaresCampo.map(function (l) {
            return '<button type="button" class="chip" aria-pressed="' + !!borr.ve[l.id] + '" data-accion="pe-campo-lugar" data-id="' + l.id + '">' + e(lugarT(l, f)) + '</button>';
          }).join('') + '</div></div>' +
        '<section class="pe-previa"><span class="rotulo">Así se ve en la ficha ' + e(f.del) + '</span><div id="pe-previa" class="pe-previa"></div></section>' +
      '</form>',
      pie: '<button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" type="submit" form="pe-form-campo">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        pintarPrevia();
        el.querySelector('#pe-form-campo').addEventListener('submit', function (ev) { ev.preventDefault(); guardarCampo(el, c, f); });
      },
      alCerrar: function () { borr = null; } });
  }
  function guardarCampo(el, c, f) {
    if (!borr) return;
    leerBorrador(el);
    var b = borr, n = b.nombre, k = n.toLowerCase(), otro = camposDe(f.id, true).find(function (x) { return (!c || x.id !== c.id) && x.nombre.toLowerCase() === k; });
    var mal = errorEn(el, 'pe-c-nombre', !n ? 'Escriba el nombre del campo.'
      : f.reservados.indexOf(k) >= 0 ? '«' + n + '» ya viene en la ficha. Elija otro nombre.'
      : otro ? (otro.estado === 'activo' ? 'Ya tiene un campo con ese nombre.' : 'Ya tiene un campo con ese nombre, apagado. Préndalo en la lista.') : '');
    if (b.tipo === 'lista') mal = errorEn(el, 'pe-c-opciones', b.opciones.length < 2 ? 'Escriba al menos dos opciones, una por renglón.' : '') || mal;
    if (mal) return;
    cambiar(c ? 'Campo «' + n + '» cambiado' : 'Campo «' + n + '» agregado a la ficha ' + f.del, c ? 'pencil' : 'plus', 'campos', function () {
      var s = S(), lo = { nombre: b.nombre, tipo: b.tipo, opciones: b.tipo === 'lista' ? b.opciones : [], obligatorio: b.obligatorio, ve: b.ve };
      if (c) Object.assign(campoDe(c.id), lo);
      else s.campos.push(Object.assign({ id: 'c' + s.sig++, ficha: f.id, estado: 'activo', usado: 0, creado: C.ahora(), quien: C.E.sesion.persona,
        orden: s.campos.reduce(function (a, x) { return Math.max(a, x.orden); }, 0) + 1 }, lo));
    });
  }

  Object.assign(C.acciones, {
    'pe-ficha': function (el) { fichaVista = el.dataset.id; repintar(); },
    'pe-campo-nuevo': function () { if (!lleno(fichaDe(fichaVista))) abrirCampo(null); },
    'pe-campo-idea': function (el) {
      var f = fichaDe(fichaVista), idea = (D.ideasCampo[f.id] || [])[+el.dataset.i];
      if (idea && !lleno(f)) abrirCampo(null, idea);
    },
    'pe-campo-cambiar': function (el) { var c = campoDe(el.dataset.id); if (c) abrirCampo(c); },
    'pe-campo-activo': function (el) {
      var c = campoDe(el.dataset.id), on = el.checked;
      if (!c) return;
      if ((on && puede() && lleno(fichaDe(c.ficha))) || !cambiar('Campo «' + c.nombre + '» ' + (on ? 'prendido' : 'apagado'), on ? 'circle-check' : 'ban', 'campos', function () {
        c.estado = on ? 'activo' : 'inactivo';
        if (on) c.orden = S().campos.reduce(function (a, x) { return Math.max(a, x.orden); }, 0) + 1;
      }, { extra: !on && c.usado ? 'Lo escrito se conserva.' : '' })) el.checked = !on;
    },
    'pe-campo-mover': function (el) {
      var c = campoDe(el.dataset.id);
      if (!c) return;
      var lista = camposDe(c.ficha), otro = lista[lista.indexOf(c) + (+el.dataset.d)];
      if (!otro) return;
      cambiar('Campos ' + fichaDe(c.ficha).del + ' en nuevo orden', 'arrow-down-up', 'campos', function () { var o = c.orden; c.orden = otro.orden; otro.orden = o; });
    },
    // Lo que se escribe en el panel se ve al instante en la vista previa
    'pe-campo-borrador': function (el) { var p = el.closest('.panel'); if (p && borr) { leerBorrador(p); pintarPrevia(); } },
    'pe-campo-tipo': function (el) {
      var p = el.closest('.panel');
      if (!p || !borr) return;
      borr.tipo = el.dataset.id;
      Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute('aria-checked', String(b === el)); });
      p.querySelector('#pe-c-lista').hidden = borr.tipo !== 'lista';
      p.querySelector('#pe-c-oblig').hidden = borr.tipo === 'si-no';
      p.querySelector('#pe-c-tipo-n').textContent = tipoDe(borr.tipo).d + '.';
      leerBorrador(p); pintarPrevia();
    },
    'pe-campo-lugar': function (el) {
      if (!borr) return;
      borr.ve[el.dataset.id] = !borr.ve[el.dataset.id];
      el.setAttribute('aria-pressed', String(borr.ve[el.dataset.id]));
      pintarPrevia();
    },
    'pe-ver-ficha': function () {
      var f = fichaDe(fichaVista);
      C.panel({ titulo: 'La ficha ' + f.del + ', con sus campos',
        html: '<p class="medio">Así la ve quien registra ' + e(f.un) + '. Los datos son de ejemplo.</p>' + C.camposFichaHTML(f.id, 'muestra', { base: true }) });
    },
    // Lo que se escribe en un campo propio queda en el registro. La ficha de muestra es de ejemplo: ahí se prueba, no se guarda.
    'pe-valor': function (el) {
      var s = S(), d = el.dataset, v = el.type === 'checkbox' ? el.checked : el.value.trim();
      if (d.reg === 'muestra') return;
      var deFicha = (s.valores[d.ficha] = s.valores[d.ficha] || {}), reg = (deFicha[d.reg] = deFicha[d.reg] || {}), antes = reg[d.campo];
      // Un número lleva solo cifras; un campo obligatorio no queda vacío. Si no, se avisa y vuelve lo que tenía
      var c = camposDe(d.ficha).filter(function (x) { return x.id === d.campo; })[0] || {}, nombre = c.nombre || 'Este campo';
      var mal = c.tipo === 'numero' && v !== '' && !/^\d+([.,]\d+)?$/.test(v) ? '«' + nombre + '» lleva solo números.'
        : c.obligatorio && v === '' ? '«' + nombre + '» no puede quedar vacío.' : '';
      if (mal) { C.aviso(mal, { icono: 'alert' }); if (el.type !== 'checkbox') el.value = antes == null ? '' : antes; return; }
      if (v === '') delete reg[d.campo]; else reg[d.campo] = v;
      C.guardar();
      // Como los demás datos de la ficha: queda guardado y se puede deshacer
      C.aviso('Guardado.', { boton: 'Deshacer', fn: function () { if (antes === undefined) delete reg[d.campo]; else reg[d.campo] = antes; C.guardar(); C.resolver(); } });
    }
  });

  /* ======================== Sus documentos ======================== */
  var docVista = '';          // el documento que se está cambiando
  var alcance = 'todas';      // para qué sede se cambia: 'todas' o el id de una
  var pestanaCel = 'op';      // en el celular: 'op' las opciones, 'vista' la vista previa
  var verComo = 'boleta';     // el comprobante de muestra: 'boleta' o 'factura'
  var marcar = false;         // si la vista previa marca lo que la norma obliga
  var antesTexto = null;      // la foto de antes de empezar a escribir un texto del pie
  var mira = null;            // quien mide el espacio de la vista previa

  function docs() { return D.documentos.filter(function (d) { return abre(d.ruta); }); }
  function docDe(id) { return D.documentos.find(function (d) { return d.id === id; }); }
  function papelDe(id) { return D.papelesDocumento.find(function (p) { return p.id === id; }) || D.papelesDocumento[0]; }
  function colorDe(id) { return D.coloresDocumento.find(function (c) { return c.id === id; }); }
  function colorHex(id) { var c = colorDe(id); return c ? c.hex : (id === 'otro' && S().marca.hex) || colorDe(D.marcaDeFabrica.color).hex; }
  function colorNombre(id) { var c = colorDe(id); return c ? c.t : 'Otro color'; }
  function esClaro(hex) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    if (isNaN(n)) return false;
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 > 0.6;
  }
  function iniciales(nombre) { return String(nombre).split(/\s+/).filter(Boolean).slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join(''); }
  // El logo que subió el dueño; si no subió uno, sus iniciales en el color de su marca
  function logoHTML(tam) {
    var src = S().marca.logo;
    return src ? '<img class="pe-logo pe-logo--img pe-logo--' + e(tam) + '" src="' + e(src) + '" alt="">'
      : '<span class="pe-logo pe-logo--' + e(tam) + '" aria-hidden="true">' + e(iniciales(C.negocio().nombre)) + '</span>';
  }
  // El logo se achica en el navegador y no sale de este equipo. Es una medida de pantalla, no del negocio.
  var LOGO_LADO = 240;
  function leerLogo(archivo, listo) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var k = Math.min(1, LOGO_LADO / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        listo(c.toDataURL('image/png'));
      };
      img.onerror = function () { C.aviso('No pudimos leer esa imagen. Pruebe con otra.', { icono: 'alert' }); };
      img.src = r.result;
    };
    r.readAsDataURL(archivo);
  }
  function llenar(t) {
    return String(t).replace('{plazo}', C.regla('plazo-cambios')).replace('{celular}', C.E.negocioDatos.telefono).replace('{negocio}', C.negocio().nombre);
  }
  // Como viene de fábrica un documento: un mapa plano de clave a valor
  function fabricaDe(doc) {
    var f = { papel: doc.papeles[0], logo: true, logoTam: D.marcaDeFabrica.logoTam, color: 'marca' };
    D.datosNegocioDocumento.forEach(function (d) { f['dato.' + d.id] = !!d.fabrica || (doc.datosFijos || []).indexOf(d.id) >= 0; });
    doc.opciones.forEach(function (o) { f['op.' + o.id] = !!o.fabrica; });
    doc.pies.forEach(function (p) { f['pie.' + p.id] = !!p.fabrica; f['texto.' + p.id] = llenar(p.texto); });
    return f;
  }
  function guardado(doc) { var s = S().docs; return s[doc.id] || (s[doc.id] = { todas: {}, sedes: {} }); }
  // Como queda un documento: lo de fábrica, encima lo que vale para todas las sedes y encima lo de esa sede
  function confDe(doc, sede) { var g = guardado(doc); return Object.assign(fabricaDe(doc), g.todas, (sede && g.sedes[sede]) || {}); }
  // Guarda solo lo que es distinto de lo que ya valía: así «N cambios» cuenta cambios de verdad
  function poner(doc, donde, clave, valor) {
    var g = guardado(doc), base;
    if (donde === 'todas') {
      base = fabricaDe(doc);
      if (base[clave] === valor) delete g.todas[clave]; else g.todas[clave] = valor;
      Object.keys(g.sedes).forEach(function (s) { if (g.sedes[s][clave] === valor) delete g.sedes[s][clave]; if (!Object.keys(g.sedes[s]).length) delete g.sedes[s]; });
    } else {
      base = Object.assign(fabricaDe(doc), g.todas);
      var m = (g.sedes[donde] = g.sedes[donde] || {});
      if (base[clave] === valor) delete m[clave]; else m[clave] = valor;
      if (!Object.keys(m).length) delete g.sedes[donde];
    }
  }
  function propiosDe(doc, donde) { var g = guardado(doc); return Object.keys(donde === 'todas' ? g.todas : g.sedes[donde] || {}).length; }
  // Cuánto de lo que se ve no está como viene de fábrica: en todas las sedes, lo suyo; en una, el papel que sale ahí
  function distintosDe(doc, donde) {
    if (donde === 'todas') return propiosDe(doc, 'todas');
    var f = fabricaDe(doc), c = confDe(doc, donde);
    return Object.keys(f).filter(function (k) { return c[k] !== f[k]; }).length;
  }
  // Lo de una sede que ya es igual a lo de todas no se guarda aparte
  function limpiar(doc) {
    var g = guardado(doc), base = Object.assign(fabricaDe(doc), g.todas);
    Object.keys(g.sedes).forEach(function (s) {
      Object.keys(g.sedes[s]).forEach(function (k) { if (g.sedes[s][k] === base[k]) delete g.sedes[s][k]; });
      if (!Object.keys(g.sedes[s]).length) delete g.sedes[s];
    });
  }
  function cambiosDe(doc) { var g = guardado(doc); return Object.keys(g.sedes).reduce(function (a, s) { return a + Object.keys(g.sedes[s]).length; }, Object.keys(g.todas).length); }
  function resumen(doc) { var n = cambiosDe(doc); return n ? 'Con ' + C.cuenta(n, 'cambio suyo', 'cambios suyos') : 'Como viene de fábrica'; }

  // Lo que otros módulos preguntan: cómo queda un documento en una sede, y su papel con datos de ejemplo
  C.plantillaDoc = function (id, sede) { var doc = docDe(id); return !doc ? null : C.tieneFuncion('a-medida') ? confDe(doc, sede) : fabricaDe(doc); };
  C.vistaDocumento = function (id, sede) { var doc = docDe(id); return doc ? vista(doc, sede, {}) : ''; };
  // La historia de lo que se cambió en campos y documentos
  C.cambiosAMedida = function () { return S().historial; };

  /* ---------- El papel: de las opciones a lo que se imprime ---------- */
  var UNI = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis',
    'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  var DEC = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  var CEN = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  function unMil(t) { return t.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un'); }
  function letras(n) {
    if (n < 30) return UNI[n];
    if (n < 100) return DEC[Math.floor(n / 10)] + (n % 10 ? ' y ' + UNI[n % 10] : '');
    if (n === 100) return 'cien';
    if (n < 1000) return CEN[Math.floor(n / 100)] + (n % 100 ? ' ' + letras(n % 100) : '');
    var miles = Math.floor(n / 1000), resto = n % 1000;
    return (miles === 1 ? 'mil' : unMil(letras(miles)) + ' mil') + (resto ? ' ' + letras(resto) : '');
  }
  // El total en letras, como lo lleva un comprobante
  function sonLetras(total) {
    var ent = Math.floor(total + 0.0001), cent = Math.round((total - ent) * 100);
    return 'Son: ' + unMil(letras(ent)) + ' con ' + (cent < 10 ? '0' : '') + cent + '/100 soles';
  }
  function mesDe(ms) { var t = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric' }).format(new Date(ms)); return t.charAt(0).toUpperCase() + t.slice(1); }
  function rotuloIgv() { return 'IGV ' + Math.round(D.igv * 100) + '%'; }
  // Las líneas de la muestra, con los productos del negocio. «costo»: al costo. «conDscto»: el descuento va aparte.
  function lineasDe(m, costo, conDscto) {
    return m.lineas.map(function (l) {
      var p = C.producto(l[0]);
      if (!p) return null;
      var precio = costo ? p.costo : p.precio, d = costo ? 0 : (l[2] || 0), importe = redondo(l[1] * precio * (1 - d / 100));
      return { cod: p.codigo, desc: p.nombre, cant: l[1], precio: conDscto || !d ? precio : redondo(importe / l[1]), dscto: conDscto ? d : 0, importe: importe, lista: redondo(l[1] * precio) };
    }).filter(Boolean);
  }
  function sumar(L, k) { return redondo(L.reduce(function (a, l) { return a + l[k]; }, 0)); }
  function conIgv(total) { var base = redondo(total / (1 + D.igv)); return [['Subtotal', C.soles(base)], [rotuloIgv(), C.soles(total - base)], ['Total', C.soles(total), true]]; }
  function columnas(o) {
    return [].concat(o.codigo ? [{ k: 'cod', t: 'Código' }] : [], [{ k: 'desc', t: 'Descripción' }, { k: 'cant', t: 'Cant.', n: true }],
      o.precios ? [{ k: 'precio', t: o.rotulo || 'Precio', n: true }] : [], o.precios && o.dscto ? [{ k: 'dscto', t: 'Dscto.', n: true }] : [],
      o.precios ? [{ k: 'importe', t: 'Importe', n: true }] : []);
  }
  function celda(f, k) { return k === 'precio' || k === 'importe' ? C.soles(f[k]) : k === 'dscto' ? (f.dscto ? f.dscto + '%' : '') : k === 'cant' ? C.numero(f.cant) : f[k]; }
  function docCliente(cli, fijo) { return [cli.ruc ? 'RUC' : 'DNI', cli.ruc || cli.dni || '', fijo]; }
  // El comprobante electrónico, en ticket o en hoja. «tipo»: 'boleta' o 'factura'.
  function modeloComprobante(doc, c, tipo) {
    var m = doc.muestra, fac = tipo === 'factura', cli = C.cliente(fac ? m.clienteFactura : m.cliente), L = lineasDe(m, false, doc.id === 'ticket' || c['op.descuento']);
    var total = sumar(L, 'importe'), ahorro = redondo(sumar(L, 'lista') - total), ahora = C.ahora(), notas = [];
    var serie = (D.comprobantes.find(function (k) { return k.id === tipo; }) || {}).serie || '';
    var titulo = (D.impresoComprobante || {})[tipo] || (fac ? 'Factura electrónica' : 'Boleta de venta electrónica');
    if (c['op.pago']) {
      notas.push(['Pagó con', m.pago]);
      if (m.recibido) notas.push(['Recibido', C.soles(m.recibido)], ['Vuelto', C.soles(m.recibido - total)]);
    }
    if (c['op.ahorro'] && ahorro > 0) notas.push(['Usted ahorró', C.soles(ahorro)]);
    if (c['op.observaciones']) notas.push(['Observaciones', m.observacion]);
    return { titulo: titulo, numero: serie + '-' + (fac ? m.numeroFactura : m.numero), caja: true,
      receptor: [['Cliente', cli.nombre, true], docCliente(cli, true)],
      meta: [['Fecha', C.fecha(ahora) + ', ' + C.hora(ahora), true]].concat(c['op.atendio'] ? [['Atendió', C.persona(m.atendio).nombre]] : []),
      cols: columnas({ codigo: c['op.codigo'], precios: true, dscto: c['op.descuento'] }), filas: L, totales: conIgv(total),
      letras: doc.id === 'comprobante' ? sonLetras(total) : '', notas: notas, qr: true,
      leyenda: 'Representación impresa de la ' + titulo.toLowerCase() + '. Puede consultarla en SUNAT con su número.' };
  }
  // Cada documento arma su papel con sus opciones y sus datos de ejemplo
  var MODELO = {
    cotizacion: function (doc, c) {
      var m = doc.muestra, cli = C.cliente(m.cliente), L = lineasDe(m, false, c['op.descuento']);
      return { titulo: doc.t, numero: m.numero, receptor: [['Cliente', cli.nombre], docCliente(cli)],
        meta: [['Fecha', C.fecha(C.ahora())]].concat(c['op.validez'] ? [['Vale hasta', C.fecha(C.dia(m.vale, '23:59'))]] : [], c['op.atendio'] ? [['Atendió', C.persona(m.atendio).nombre]] : []),
        cols: columnas({ codigo: c['op.codigo'], precios: true, dscto: c['op.descuento'] }), filas: L, totales: conIgv(sumar(L, 'importe')),
        firmas: c['op.firma'] ? [['Firma del cliente']] : [] };
    },
    orden: function (doc, c, x) {
      var m = doc.muestra, pr = C.proveedor(m.proveedor), L = lineasDe(m, true, false), con = c['op.costos'];
      return { titulo: doc.t, numero: m.numero, receptor: [['Proveedor', pr.nombre], ['RUC', pr.ruc || '']],
        meta: [['Fecha', C.fecha(C.ahora())]].concat(c['op.entrega'] ? [['Entregar en', x.sede.direccion], ['Hasta el', C.fecha(C.dia(m.entrega, '18:00'))]] : [], c['op.pago'] ? [['Pago', m.pago]] : []),
        cols: columnas({ codigo: c['op.codigo'], precios: con, rotulo: 'Costo' }), filas: L, totales: con ? [['Total', C.soles(sumar(L, 'importe')), true]] : [],
        firmas: c['op.firma'] ? [['Pide: ' + C.persona(m.pide).nombre]] : [] };
    },
    ticket: function (doc, c) { return modeloComprobante(doc, c, 'boleta'); },
    comprobante: function (doc, c, x, como) { return modeloComprobante(doc, c, como === 'factura' ? 'factura' : 'boleta'); },
    guia: function (doc, c) {
      var m = doc.muestra, L = lineasDe(m, false, false);
      return { titulo: (D.impresoComprobante || {}).guia || doc.t, numero: m.numero, caja: true,
        receptor: [['Sale de', sedeDe(m.de).direccion, true], ['Llega a', sedeDe(m.a).direccion, true], ['Motivo', m.motivo, true]],
        meta: [['Sale el', C.fecha(C.ahora()), true], ['La lleva', m.lleva + ', ' + C.persona(m.conductor).nombre, true], ['Placa', m.placa, true], ['Peso', m.peso, true]]
          .concat(c['op.bultos'] ? [['Bultos', String(m.bultos)]] : []),
        cols: columnas({ codigo: c['op.codigo'], precios: false }), filas: L, totales: [], qr: true,
        leyenda: 'Representación impresa de la guía de remisión electrónica. Puede consultarla en SUNAT con su número.',
        firmas: c['op.firma'] ? [['Recibí conforme']] : [] };
    },
    vale: function (doc, c) {
      var m = doc.muestra;
      return { titulo: doc.t, numero: m.numero, receptor: [],
        meta: [['Fecha', C.fecha(C.ahora())]].concat(c['op.vence'] ? [['Vence el', C.fecha(C.dia(m.vence, '23:59'))]] : [], c['op.origen'] ? [['Sale de la venta', m.origen]] : []),
        destacado: { rotulo: 'Saldo a favor' + (c['op.cliente'] ? ' de ' + C.cliente(m.cliente).nombre : ''), valor: C.soles(m.monto) },
        barras: c['op.barras'] ? m.barras : '', cols: [], filas: [], totales: [] };
    },
    pago: function (doc, c) {
      var m = doc.muestra, suma = function (a) { return redondo(a.reduce(function (t, f) { return t + f[1]; }, 0)); }, ing = suma(m.ingresos), des = suma(m.descuentos);
      return { titulo: doc.t, numero: mesDe(C.dia(m.mes, '12:00')),
        receptor: [['Trabajador', m.trabajador, true], ['DNI', m.dni, true], ['Cargo', m.cargo, true]].concat(c['op.sede'] ? [['Sede', sedeDe(m.sede).nombre]] : []),
        meta: [['Ingresó el', C.fecha(C.dia(m.ingreso, '09:00')), true]].concat(c['op.medio'] ? [['Se le pagó con', m.medio]] : [], c['op.vacaciones'] ? [['Vacaciones por tomar', m.vacaciones]] : []),
        tablas: [{ t: 'Ingresos', filas: m.ingresos, total: ing }, { t: 'Descuentos', filas: m.descuentos, total: des }, { t: 'Aportes de su negocio', filas: m.aportes }],
        cols: [], filas: [], totales: [['Recibe', C.soles(ing - des), true]],
        firmas: [['Firma de su negocio', true]].concat(c['op.firma'] ? [['Firma del trabajador']] : []) };
    }
  };
  // Los datos del negocio que el documento muestra bajo el nombre
  function datosNegocio(doc, c, x) {
    var fijos = doc.datosFijos || [];
    return D.datosNegocioDocumento.filter(function (d) { return c['dato.' + d.id] || fijos.indexOf(d.id) >= 0; }).map(function (d) {
      var t = d.id === 'ruc' ? 'RUC ' + x.datos.ruc : d.id === 'direccion' ? x.sede.direccion : d.id === 'celular' ? 'Cel. ' + x.datos.telefono
        : d.id === 'tienda' ? (D.tiendaDireccion || d.valor) : d.valor;
      return { t: t, fijo: fijos.indexOf(d.id) >= 0 };
    });
  }
  function pares(lista, cls, F) {
    return lista.length ? '<dl class="' + cls + '">' + lista.map(function (p) {
      return '<div' + (F && p[2] ? ' class="pe-fijo"' : '') + '><dt>' + e(p[0]) + '</dt><dd>' + e(p[1]) + '</dd></div>';
    }).join('') + '</dl>' : '';
  }
  function a4HTML(doc, c, x, m, o) {
    var F = doc.fijos ? ' pe-fijo' : '', hex = colorHex(c.color === 'marca' ? S().marca.color : c.color), cols = m.cols || [], notas = m.notas || [];
    return '<article class="pe-hoja pe-a4' + (esClaro(hex) ? ' pe-clara' : '') + (o.fijos ? ' pe-hoja--fijos' : '') + '" style="--pe-marca:' + e(hex) + '" aria-label="Vista previa de ' + e(doc.t) + '">' +
      '<div class="pe-h-franja"></div>' +
      '<header class="pe-h-cab"><div class="pe-h-neg">' + (c.logo ? logoHTML(c.logoTam) : '') +
        '<div class="pe-h-negdatos"><b class="pe-h-nombre' + F + '">' + e(x.neg.nombre) + '</b>' + datosNegocio(doc, c, x).map(function (d) {
          return '<span' + (F && d.fijo ? ' class="pe-fijo"' : '') + '>' + e(d.t) + '</span>';
        }).join('') + '</div></div>' +
        '<div class="pe-h-tipo' + (m.caja ? ' pe-h-tipo--caja' : '') + F + '">' + (m.caja ? '<span>RUC ' + e(x.datos.ruc) + '</span>' : '') +
          '<b>' + e(m.titulo) + '</b><span class="pe-h-num">' + e(m.numero) + '</span></div></header>' +
      '<section class="pe-h-meta">' + pares(m.receptor, 'pe-h-datos', F) + pares(m.meta, 'pe-h-datos', F) + '</section>' +
      (cols.length ? '<table class="pe-h-tabla' + F + '"><thead><tr>' + cols.map(function (k) { return '<th' + (k.n ? ' class="pe-n"' : '') + '>' + e(k.t) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        m.filas.map(function (f) { return '<tr>' + cols.map(function (k) { return '<td' + (k.n ? ' class="pe-n"' : '') + '>' + e(celda(f, k.k)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '') +
      (m.tablas ? '<section class="pe-h-tablas' + F + '">' + m.tablas.map(function (t) {
        return '<div class="pe-h-tablita"><b>' + e(t.t) + '</b>' + t.filas.map(function (f) { return '<span><span>' + e(f[0]) + '</span><span class="pe-n">' + C.soles(f[1]) + '</span></span>'; }).join('') +
          (t.total != null ? '<span class="pe-h-suma"><span>Total</span><span class="pe-n">' + C.soles(t.total) + '</span></span>' : '') + '</div>';
      }).join('') + '</section>' : '') +
      '<section class="pe-h-bajo"><div class="pe-h-notas">' +
        (m.letras ? '<p class="pe-h-letras' + F + '">' + e(m.letras) + '</p>' : '') +
        notas.map(function (n) { return '<p><span>' + e(n[0]) + ':</span> ' + e(n[1]) + '</p>'; }).join('') +
        (m.qr ? '<div class="pe-h-qr' + F + '">' + C.ic('qr-code', 'pe-qr') + '<span>' + e(m.leyenda) + '</span></div>' : '') + '</div>' +
        (m.totales.length ? '<dl class="pe-h-totales' + F + '">' + m.totales.map(function (t) {
          return '<div' + (t[2] ? ' class="pe-fuerte"' : '') + '><dt>' + e(t[0]) + '</dt><dd>' + e(t[1]) + '</dd></div>';
        }).join('') + '</dl>' : '') + '</section>' +
      ((m.firmas || []).length ? '<div class="pe-h-firmas">' + m.firmas.map(function (f) { return '<span class="pe-h-firma' + (F && f[1] ? ' pe-fijo' : '') + '">' + e(f[0]) + '</span>'; }).join('') + '</div>' : '') +
      (m.pies.length ? '<footer class="pe-h-pies">' + m.pies.map(function (p) { return '<p>' + e(p) + '</p>'; }).join('') + '</footer>' : '') +
    '</article>';
  }
  function ticketHTML(doc, c, x, m, o) {
    var F = doc.fijos ? ' pe-fijo' : '', cols = m.cols || [], notas = m.notas || [];
    var con = cols.some(function (k) { return k.k === 'importe'; }), cod = cols.some(function (k) { return k.k === 'cod'; });
    var raya = '<div class="pe-t-raya"></div>';
    return '<article class="pe-hoja pe-ticket' + (o.fijos ? ' pe-hoja--fijos' : '') + '" aria-label="Vista previa de ' + e(doc.t) + '">' +
      '<header class="pe-t-cab">' + (c.logo ? logoHTML(c.logoTam) : '') + '<b class="pe-t-nombre' + F + '">' + e(x.neg.nombre) + '</b>' + datosNegocio(doc, c, x).map(function (d) {
        return '<span' + (F && d.fijo ? ' class="pe-fijo"' : '') + '>' + e(d.t) + '</span>';
      }).join('') + '</header>' + raya +
      '<div class="pe-t-tipo' + F + '"><b>' + e(m.titulo) + '</b><span>' + e(m.numero) + '</span></div>' +
      pares(m.meta.concat(m.receptor), 'pe-t-datos', F) +
      (m.destacado ? raya + '<div class="pe-t-saldo"><span>' + e(m.destacado.rotulo) + '</span><b>' + e(m.destacado.valor) + '</b></div>' : '') +
      (m.barras ? '<div class="pe-t-barras">' + (typeof C.barrasSVG === 'function' ? C.barrasSVG(m.barras) : '') + '<span>' + e(m.numero) + '</span></div>' : '') +
      (m.filas.length ? raya + '<div class="pe-t-items' + F + '">' + m.filas.map(function (f) {
        return '<div><span>' + (cod ? e(f.cod) + ' ' : '') + e(f.desc) + '</span><span class="pe-t-par"><span>' + C.numero(f.cant) +
          (con ? ' x ' + C.soles(f.precio) + (f.dscto ? ' (-' + f.dscto + '%)' : '') : ' unidades') + '</span>' + (con ? '<b>' + C.soles(f.importe) + '</b>' : '') + '</span></div>';
      }).join('') + '</div>' : '') +
      (m.totales.length ? raya + '<div class="pe-t-totales' + F + '">' + m.totales.map(function (t) {
        return '<span class="pe-t-par' + (t[2] ? ' pe-t-total' : '') + '"><span>' + e(t[0]) + '</span><b>' + e(t[1]) + '</b></span>';
      }).join('') + '</div>' : '') +
      (notas.length ? pares(notas, 'pe-t-datos', '') : '') +
      (m.qr ? raya + '<div class="pe-t-qr' + F + '">' + C.ic('qr-code', 'pe-qr') + '<span>' + e(m.leyenda) + '</span></div>' : '') +
      (m.firmas || []).map(function (f) { return '<span class="pe-t-firma">' + e(f[0]) + '</span>'; }).join('') +
      (m.pies.length ? raya + '<footer class="pe-t-pies">' + m.pies.map(function (p) { return '<p>' + e(p) + '</p>'; }).join('') + '</footer>' : '') +
    '</article>';
  }
  // El papel de un documento con datos de ejemplo. «sede»: la que manda; sin ella, la de la sesión.
  // «o.como»: 'boleta' o 'factura'. «o.fijos»: marca lo que la norma obliga.
  function vista(doc, sede, o) {
    o = o || {};
    var c = confDe(doc, sede), x = { neg: C.negocio(), datos: C.E.negocioDatos, sede: sedeDe(sede || C.E.sesion.sede) };
    var m = MODELO[doc.id](doc, c, x, o.como);
    m.pies = doc.pies.filter(function (p) { return c['pie.' + p.id] && c['texto.' + p.id]; }).map(function (p) { return c['texto.' + p.id]; });
    return (c.papel === 'ticket' ? ticketHTML : a4HTML)(doc, c, x, m, o);
  }

  /* ---------- La lista ---------- */
  // Los colores para elegir. «conMarca»: ofrece antes «El de su marca».
  function coloresHTML(accion, elegido, conMarca) {
    return '<div class="pe-colores" role="group" aria-label="Color">' +
      (conMarca ? '<button class="chip" aria-pressed="' + (elegido === 'marca') + '" data-accion="' + accion + '" data-id="marca">' + C.muestra(colorHex(S().marca.color)) + 'El de su marca</button>' : '') +
      D.coloresDocumento.map(function (k) {
        return '<button class="pe-color" aria-pressed="' + (elegido === k.id) + '" data-accion="' + accion + '" data-id="' + k.id + '" style="--pe-c:' + e(k.hex) + '" title="' + e(k.t) + '" aria-label="' + e(k.t) + '"></button>';
      }).join('') + '</div>';
  }
  function tarjetaDoc(doc) {
    var c = confDe(doc, null), n = cambiosDe(doc);
    return '<a class="tarjeta pe-doc" href="#ajustes-plantilla-' + e(doc.id) + '">' +
      '<div class="pe-doc__mini" aria-hidden="true">' + vista(doc, null, {}) + '</div>' +
      '<div class="pe-doc__texto"><b>' + e(doc.t) + '</b><span class="suave chico">' + e(doc.d) + '</span>' +
        '<span class="pe-doc__pie"><span class="etiqueta pe-etq">' + e(papelDe(c.papel).corto) + '</span>' +
          '<span class="' + (n ? 'medio' : 'suave') + ' chico">' + e(resumen(doc)) + '</span></span></div></a>';
  }

  /* Sus documentos: cada papel que el negocio entrega, con su miniatura, y arriba la marca que todos comparten.
     Propuesta: no está en las olas 0 a 4. */
  C.ruta('ajustes-plantillas', function () {
    var m = S().marca, p = puede(), hex = colorHex(m.color);
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Sus documentos', bajada: 'Cómo se ve cada papel que su negocio entrega. Elija uno para cambiarlo.' }) +
      soloVer() +
      '<section class="tarjeta pe-marca' + (esClaro(hex) ? ' pe-clara' : '') + '" aria-label="Su marca" style="--pe-marca:' + e(hex) + '">' +
        '<div class="pe-marca__quien">' + logoHTML('m') +
          '<span class="fila-ajuste__texto"><b>Su marca</b><span class="suave chico">Su logo y su color salen en todos sus documentos.</span>' +
            (p ? '<span class="pe-marca__logo"><label class="enlace chico">' + C.ic('upload', 'ic-16') + (m.logo ? 'Cambiar su logo' : 'Subir su logo') +
                '<input type="file" class="oculto" id="pe-logo-archivo" accept="image/*" data-cambio="pe-marca-logo"></label>' +
                (m.logo ? '<button class="enlace chico" data-accion="pe-marca-logo-quitar">' + C.ic('x', 'ic-16') + 'Quitarlo</button>' : '') + '</span>'
              : '') + '</span></div>' +
        '<div class="pe-marca__color"><span class="rotulo">Color: ' + e(colorNombre(m.color)) + '</span><div class="pe-marca__fila">' + coloresHTML('pe-marca-color', m.color, false) +
          '<label class="chip pe-otro' + (m.color === 'otro' ? ' pe-otro--elegido' : '') + '"><input type="color" data-cambio="pe-marca-otro" value="' + e(m.hex || hex) + '"' + (p ? '' : ' disabled') + '>Otro color</label></div></div>' +
      '</section>' +
      '<section class="pe-docs" aria-label="Sus documentos">' + docs().map(tarjetaDoc).join('') + '</section>' +
      ultimos('docs') + '</div>';
    C.pantalla({ titulo: 'Sus documentos', activo: 'ajustes', html: html });
  });

  /* ---------- Un documento: sus opciones y su vista previa ---------- */
  function sedeAlcance() { return alcance === 'todas' ? null : alcance; }
  function notaSede(doc) {
    var g = guardado(doc);
    if (alcance !== 'todas') {
      var n = propiosDe(doc, alcance), s = sedeDe(alcance);
      return n ? '<p class="aviso info">' + C.ic('store', 'ic-16') + '<span>' + e(s.nombre) + ' tiene ' + C.cuenta(n, 'cosa distinta', 'cosas distintas') + ' del resto. ' +
          '<button class="enlace chico" data-accion="pe-doc-igualar">Igualar al resto</button></span></p>'
        : '<p class="suave chico">Lo que cambie aquí vale solo para ' + e(s.nombre) + '.</p>';
    }
    var con = Object.keys(g.sedes).map(function (id) { return sedeDe(id).nombre; });
    return con.length ? '<p class="suave chico">' + e(enLista(con)) + (con.length > 1 ? ' tienen' : ' tiene') + ' algo propio, que se mantiene.</p>' : '';
  }
  function grupo(titulo, html, extra) {
    return '<section class="tarjeta-plana pe-grupo"><div class="pe-grupo__enc"><h2>' + e(titulo) + '</h2>' + (extra || '') + '</div>' + html + '</section>';
  }
  function filaOpcion(rotulo, control) {
    return '<div class="fila-ajuste fila-interruptor"><span class="fila-ajuste__texto"><b>' + e(rotulo) + '</b></span><span class="fila-ajuste__fin">' + control + '</span></div>';
  }
  function segmento(accion, items, elegido, rotulo) {
    return '<div class="segmento" role="group" aria-label="' + e(rotulo) + '">' + items.map(function (it) {
      return '<button aria-pressed="' + (it[0] === elegido) + '" data-accion="' + accion + '" data-id="' + e(it[0]) + '">' + (it[2] ? C.ic(it[2], 'ic-16') : '') + e(it[1]) + '</button>';
    }).join('') + '</div>';
  }
  function opcionesHTML(doc, c) {
    var p = puede(), pap = papelDe(c.papel), fijos = doc.datosFijos || [], ss = sedes();
    return (ss.length > 1 ? '<div class="pe-alcance">' + segmento('pe-doc-sede', [['todas', 'Todas las sedes']].concat(ss.map(function (s) { return [s.id, s.nombre]; })), alcance, 'Para qué sede') +
        '<div id="pe-sede-nota">' + notaSede(doc) + '</div></div>' : '') +
      (doc.papeles.length > 1 ? grupo('Papel', segmento('pe-doc-papel', doc.papeles.map(function (id) { return [id, papelDe(id).t]; }), c.papel, 'Papel')) : '') +
      grupo('Su marca',
        filaOpcion('Logo', interruptor('data-cambio="pe-doc-logo"', c.logo, 'Logo', !p)) +
        (c.logo ? '<div class="pe-grupo__sub"><span class="campo__rotulo">Tamaño del logo</span>' + segmento('pe-doc-tam', D.tamanosLogo.map(function (t) { return [t.id, t.t]; }), c.logoTam, 'Tamaño del logo') + '</div>' : '') +
        (pap.color ? '<div class="pe-grupo__sub"><span class="campo__rotulo">Color' + (c.color === 'marca' ? '' : ': ' + e(colorNombre(c.color))) + '</span>' + coloresHTML('pe-doc-color', c.color, true) + '</div>'
          : '<p class="suave chico">' + e(pap.nota || '') + '</p>')) +
      grupo('Datos de su negocio', '<div class="chips"><span class="etiqueta">' + C.ic('lock', 'ic-16') + 'Nombre</span>' + D.datosNegocioDocumento.map(function (d) {
        return fijos.indexOf(d.id) >= 0 ? '<span class="etiqueta">' + C.ic('lock', 'ic-16') + e(d.t) + '</span>'
          : '<button class="chip" aria-pressed="' + !!c['dato.' + d.id] + '" data-accion="pe-doc-dato" data-id="' + d.id + '">' + e(d.t) + '</button>';
      }).join('') + '</div>') +
      grupo('En este documento', doc.opciones.map(function (o) {
        return filaOpcion(o.t, interruptor('data-cambio="pe-doc-opcion" data-id="' + o.id + '"', c['op.' + o.id], o.t, !p));
      }).join('')) +
      grupo('Al pie', doc.pies.map(function (x) {
        var on = c['pie.' + x.id];
        return '<div class="pe-pie">' + filaOpcion(x.t, interruptor('data-cambio="pe-doc-pie" data-id="' + x.id + '"', on, x.t, !p)) +
          '<div class="pe-pie__texto"' + (on ? '' : ' hidden') + '><label class="oculto" for="pe-pie-' + x.id + '">Texto de ' + e(x.t) + '</label>' +
          '<textarea class="control" id="pe-pie-' + x.id + '" rows="2" maxlength="' + D.pieDocumentoLargo + '" data-entrada="pe-doc-pie-escribe" data-cambio="pe-doc-pie-texto" data-id="' + x.id + '"' + (p ? '' : ' disabled') + '>' +
          e(c['texto.' + x.id]) + '</textarea></div></div>';
      }).join('')) +
      (doc.fijos ? grupo('Siempre sale', '<ul class="pe-fijos">' + doc.fijos.map(function (t) { return '<li>' + C.ic('lock', 'ic-16') + '<span>' + e(t) + '</span></li>'; }).join('') + '</ul>' +
        '<p class="suave chico">' + e(D.normasDocumento[doc.norma] || '') + '</p>' +
        filaOpcion('Marcarlo en la vista previa', interruptor('data-cambio="pe-doc-marcar"', marcar, 'Marcarlo en la vista previa')), '<span class="etiqueta">Propuesta</span>') : '');
  }
  // El papel entra entero en el alto de la pantalla; en el celular, a todo el ancho. Son medidas de pantalla, no del negocio.
  var ZOOM_MIN = 0.45, ZOOM_MAX = 1.2, ZOOM_TICKET = 0.85, ALTO_MIN = 360, AIRE = 24;
  function ajustarVista() {
    var caja = document.getElementById('pe-lienzo'), cont = document.getElementById('contenido');
    if (!caja || !cont) return;
    var hoja = caja.querySelector('.pe-hoja'), col = caja.parentNode;
    if (!hoja || !caja.offsetParent) return;
    var fija = getComputedStyle(col).position === 'sticky', cs = getComputedStyle(caja);
    var px = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), py = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    hoja.style.zoom = 1;
    caja.style.height = '';
    var w = hoja.offsetWidth, h = hoja.offsetHeight, ancho = caja.clientWidth - px, z;
    if (fija) {
      // El alto que queda cuando la columna ya se pegó arriba: al bajar a las opciones del pie, el papel se ve entero
      var alto = Math.max(ALTO_MIN, cont.clientHeight - (caja.getBoundingClientRect().top - col.getBoundingClientRect().top) - AIRE);
      caja.style.height = alto + 'px';
      z = Math.min(ancho / w, (alto - py) / h, ZOOM_MAX);
      if (hoja.classList.contains('pe-ticket')) z = Math.max(z, Math.min(ancho / w, ZOOM_TICKET));
    } else z = Math.min(ancho / w, 1);
    hoja.style.zoom = Math.max(ZOOM_MIN, Math.round(z * 1000) / 1000);
  }
  // Solo la vista previa y lo que la resume: los controles no se tocan y no pierden el foco
  function refrescar() {
    var doc = docDe(docVista), caja = document.getElementById('pe-vista');
    if (!doc || !caja) { repintar(); return; }
    caja.innerHTML = vista(doc, sedeAlcance(), { como: verComo, fijos: marcar });
    ajustarVista();
    var r = document.getElementById('pe-resumen'), n = document.getElementById('pe-sede-nota'), b = document.querySelector('[data-accion="pe-doc-fabrica"]');
    if (r) r.textContent = resumen(doc) + '.';
    if (n) n.innerHTML = notaSede(doc);
    if (b) b.disabled = !distintosDe(doc, alcance);
  }
  function cambiarDoc(que, icono, fn, o) {
    var doc = docDe(docVista);
    if (!doc) return false;
    return cambiar(doc.t + ': ' + que + (alcance === 'todas' ? '' : ', solo en ' + sedeDe(alcance).nombre), icono, 'docs', function () { fn(doc); }, o);
  }
  function soloEste(el) { Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute('aria-pressed', String(b === el)); }); }

  /* Un documento: a la izquierda sus opciones (papel, marca, datos del negocio, lo propio y el pie) y a la derecha
     la vista previa, que cambia al instante. Se cambia para todas las sedes o para una. En el celular, la vista previa
     va en su pestaña. Propuesta: no está en las olas 0 a 4. */
  C.ruta(/^ajustes-plantilla-(.+)$/, function (id) {
    var doc = docDe(id);
    if (!doc || !abre(doc.ruta)) { C.rutas['no-existe'](); return; }
    if (docVista !== id) { docVista = id; pestanaCel = 'op'; marcar = false; antesTexto = null; }
    if (alcance !== 'todas' && !sedes().some(function (s) { return s.id === alcance; })) alcance = 'todas';
    var c = confDe(doc, sedeAlcance());
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['ajustes-plantillas', 'Sus documentos'], titulo: doc.t,
        bajada: '<span id="pe-resumen">' + e(resumen(doc)) + '.</span> ' + e(doc.d) + '.',
        acciones: '<button class="btn btn-2" data-accion="pe-doc-prueba">' + C.ic('printer') + 'Imprimir una prueba</button>' +
          '<button class="btn btn-2" data-accion="pe-doc-fabrica"' + (distintosDe(doc, alcance) ? '' : ' disabled') + '>' + C.ic('undo') + 'Volver a como viene de fábrica</button>' }) +
      soloVer() +
      '<div class="solo-cel">' + segmento('pe-doc-cel', [['op', 'Opciones', 'sliders'], ['vista', 'Vista previa', 'eye']], pestanaCel, 'Qué ver') + '</div>' +
      '<div class="pe-editor' + (pestanaCel === 'vista' ? ' pe-editor--vista' : '') + '">' +
        '<div class="pe-editor__op">' + opcionesHTML(doc, c) + '</div>' +
        '<div class="pe-editor__vista">' +
          '<div class="pe-vista__enc">' + (doc.id === 'comprobante' ? segmento('pe-doc-como', [['boleta', 'Boleta'], ['factura', 'Factura']], verComo, 'Ver como') : '<span class="rotulo">Vista previa</span>') +
            '<span class="suave chico">Con datos de ejemplo</span></div>' +
          '<div class="pe-lienzo" id="pe-lienzo"><div id="pe-vista">' + vista(doc, sedeAlcance(), { como: verComo, fijos: marcar }) + '</div></div>' +
        '</div>' +
      '</div></div>';
    C.pantalla({ titulo: doc.t, activo: 'ajustes', html: html, alMontar: function () {
      ajustarVista();
      var cont = document.getElementById('contenido');
      if (window.ResizeObserver && cont) {
        if (mira) mira.disconnect();
        mira = new ResizeObserver(function () { ajustarVista(); });
        mira.observe(cont);
        C.alSalir = function () { if (mira) { mira.disconnect(); mira = null; } };
      }
    } });
  });

  Object.assign(C.acciones, {
    // La marca: vale para todos los documentos que no tengan su propio color
    'pe-marca-color': function (el) {
      var id = el.dataset.id;
      if (S().marca.color !== id) cambiar('Color de su marca: ' + colorNombre(id), 'palette', 'docs', function () { S().marca.color = id; });
    },
    'pe-marca-otro': function (el) {
      var hex = el.value;
      if (!cambiar('Color de su marca: otro color', 'palette', 'docs', function () { var m = S().marca; m.color = 'otro'; m.hex = hex; })) el.value = colorHex(S().marca.color);
    },
    // El logo: una imagen de este equipo, achicada aquí mismo. Sin logo, salen sus iniciales.
    'pe-marca-logo': function (el) {
      var f = el.files && el.files[0], habia = !!S().marca.logo;
      if (!f || !puede()) return;
      if (!/^image\//.test(f.type)) { C.aviso('Ese archivo no es una imagen. Elija su logo en PNG o JPG.', { icono: 'alert' }); return; }
      leerLogo(f, function (url) {
        cambiar(habia ? 'Logo de su marca cambiado' : 'Logo de su marca agregado', 'image', 'docs', function () { S().marca.logo = url; },
          { extra: 'Ya sale en todos sus documentos.' });
      });
    },
    'pe-marca-logo-quitar': function () {
      if (S().marca.logo) cambiar('Logo de su marca quitado', 'image', 'docs', function () { S().marca.logo = ''; }, { extra: 'Sus documentos llevan sus iniciales.' });
    },
    // Lo que solo cambia lo que se mira
    'pe-doc-sede': function (el) { alcance = el.dataset.id; antesTexto = null; repintar(); },
    'pe-doc-cel': function (el) {
      pestanaCel = el.dataset.id;
      soloEste(el);
      var ed = document.querySelector('.pe-editor');
      if (ed) ed.classList.toggle('pe-editor--vista', pestanaCel === 'vista');
      ajustarVista();
    },
    'pe-doc-como': function (el) { verComo = el.dataset.id; soloEste(el); refrescar(); },
    'pe-doc-marcar': function (el) { marcar = el.checked; refrescar(); },
    'pe-doc-prueba': function () {
      var doc = docDe(docVista);
      if (doc) C.aviso('Se mandó a imprimir una prueba de ' + doc.t.toLowerCase() + ', con datos de ejemplo.', { icono: 'printer' });
    },
    // Lo que cambia el documento
    'pe-doc-papel': function (el) {
      var p = papelDe(el.dataset.id), doc = docDe(docVista);
      if (doc && confDe(doc, sedeAlcance()).papel !== p.id) cambiarDoc(p.frase, 'file-text', function (d) { poner(d, alcance, 'papel', p.id); });
    },
    'pe-doc-logo': function (el) {
      var on = el.checked;
      if (!cambiarDoc(on ? 'con logo' : 'sin logo', 'image', function (d) { poner(d, alcance, 'logo', on); })) el.checked = !on;
    },
    'pe-doc-tam': function (el) {
      var t = D.tamanosLogo.find(function (x) { return x.id === el.dataset.id; }), doc = docDe(docVista);
      if (t && doc && confDe(doc, sedeAlcance()).logoTam !== t.id) cambiarDoc('logo ' + t.t.toLowerCase(), 'image', function (d) { poner(d, alcance, 'logoTam', t.id); });
    },
    'pe-doc-color': function (el) {
      var id = el.dataset.id, doc = docDe(docVista);
      if (!doc || confDe(doc, sedeAlcance()).color === id) return;
      cambiarDoc(id === 'marca' ? 'con el color de su marca' : 'color ' + colorNombre(id).toLowerCase(), 'palette', function (d) { poner(d, alcance, 'color', id); });
    },
    'pe-doc-dato': function (el) {
      var d0 = D.datosNegocioDocumento.find(function (x) { return x.id === el.dataset.id; }), on = el.getAttribute('aria-pressed') !== 'true';
      if (d0 && cambiarDoc((on ? 'muestra «' : 'ya no muestra «') + d0.t + '»', 'store', function (d) { poner(d, alcance, 'dato.' + d0.id, on); }, { suave: true })) el.setAttribute('aria-pressed', String(on));
    },
    'pe-doc-opcion': function (el) {
      var doc = docDe(docVista), o = doc && doc.opciones.find(function (x) { return x.id === el.dataset.id; }), on = el.checked;
      if (!o || !cambiarDoc('«' + o.t + '» ' + (on ? 'prendido' : 'apagado'), doc.ic, function (d) { poner(d, alcance, 'op.' + o.id, on); }, { suave: true })) el.checked = !on;
    },
    'pe-doc-pie': function (el) {
      var doc = docDe(docVista), x = doc && doc.pies.find(function (y) { return y.id === el.dataset.id; }), on = el.checked;
      if (!x || !cambiarDoc((on ? '«' : 'sin «') + x.t + '» al pie', doc.ic, function (d) { poner(d, alcance, 'pie.' + x.id, on); }, { suave: true })) { el.checked = !on; return; }
      var caja = el.closest('.pe-pie').querySelector('.pe-pie__texto');
      if (caja) caja.hidden = !on;
    },
    // Mientras escribe, la vista previa va cambiando; al salir del texto, el cambio queda anotado
    'pe-doc-pie-escribe': function (el) {
      var doc = docDe(docVista);
      if (!doc || !puede()) return;
      if (!antesTexto) antesTexto = foto();
      poner(doc, alcance, 'texto.' + el.dataset.id, el.value);
      refrescar();
    },
    'pe-doc-pie-texto': function (el) {
      var doc = docDe(docVista), x = doc && doc.pies.find(function (y) { return y.id === el.dataset.id; }), antes = antesTexto;
      antesTexto = null;
      if (!x || !antes) return;
      var v = el.value.trim().replace(/\s+/g, ' ') || fabricaDe(doc)['texto.' + x.id];
      el.value = v;
      cambiarDoc('nuevo texto de «' + x.t + '»', 'pencil', function (d) { poner(d, alcance, 'texto.' + x.id, v); }, { suave: true, antes: antes });
    },
    // En todas las sedes se quita lo suyo (lo propio de cada sede se mantiene). En una sede, su papel queda
    // como viene de fábrica aunque las demás tengan cambios.
    'pe-doc-fabrica': function () {
      var doc = docDe(docVista);
      if (!doc || !distintosDe(doc, alcance)) return;
      cambiarDoc('volvió a como viene de fábrica', 'undo', function (d) {
        var g = guardado(d);
        if (alcance === 'todas') { g.todas = {}; limpiar(d); return; }
        var f = fabricaDe(d), m = {};
        Object.keys(g.todas).forEach(function (k) { m[k] = f[k]; });
        if (Object.keys(m).length) g.sedes[alcance] = m; else delete g.sedes[alcance];
      });
    },
    'pe-doc-igualar': function () {
      var doc = docDe(docVista);
      if (!doc || alcance === 'todas' || !propiosDe(doc, alcance)) return;
      cambiar(doc.t + ': ' + sedeDe(alcance).nombre + ' quedó igual al resto', 'store', 'docs', function () { delete guardado(doc).sedes[alcance]; });
    }
  });

  /* ======================== Quién cambia ======================== */
  // Ver, ven todos los que entran a Ajustes. Cambiar, solo quien tiene el permiso «ajustes».
  Object.assign(D.permisosAcciones, {
    'pe-campo-nuevo': 'ajustes', 'pe-campo-idea': 'ajustes', 'pe-campo-cambiar': 'ajustes', 'pe-campo-activo': 'ajustes', 'pe-campo-mover': 'ajustes',
    'pe-marca-color': 'ajustes', 'pe-marca-otro': 'ajustes', 'pe-marca-logo': 'ajustes', 'pe-marca-logo-quitar': 'ajustes',
    'pe-doc-papel': 'ajustes', 'pe-doc-logo': 'ajustes', 'pe-doc-tam': 'ajustes', 'pe-doc-color': 'ajustes', 'pe-doc-dato': 'ajustes', 'pe-doc-opcion': 'ajustes',
    'pe-doc-pie': 'ajustes', 'pe-doc-pie-texto': 'ajustes', 'pe-doc-fabrica': 'ajustes', 'pe-doc-igualar': 'ajustes'
  });
})();
