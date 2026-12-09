/* Coddvisor ERP, maqueta: la ayuda corta de cada pantalla y «Novedades del sistema».
   Propuesta: no está en las olas 0 a 4. Sale del análisis de la referencia (5-dic-2026), que la
   sugiere para la ola 1: menos llamadas a soporte, el dueño aprende solo.

   La ayuda de cada pantalla (D.ayudaPantallas): tres frases en palabras del dueño (qué pregunta
   responde la pantalla, lo primero que se hace ahí y un consejo), qué muestra su video de un minuto y
   hasta tres pantallas relacionadas. Aquí viven solo los textos: el botón «Cómo se usa» y su panel los
   dibuja nucleo.js (C.ayudaDe, C.botonAyuda, C.ayudaPantalla). La clave es la ruta exacta o, para las
   fichas, el comienzo de su ruta terminado en guion («venta-»): vale la exacta y, si no hay, la más
   larga que calce. Los textos no llevan plazos, topes ni montos que salen de las reglas o del plan:
   si la tienda los cambia, la ayuda sigue diciendo la verdad.
   No llevan ayuda las pantallas de antes de entrar y las que ve el cliente, que no tienen el menú:
   entrar, olvide, codigo, clave-nueva, negocios, abrir y las suyas, ayuda-entrar, privacidad (el
   documento; la de Ajustes sí lleva), libro-reclamaciones y sus hojas por sede, no-existe y pronto-.
   Tampoco las rutas que solo llevan a otra pantalla (clientes-cumple, venta-ejemplo-…): se ve la
   ayuda de la pantalla adonde llevan.

   Novedades del sistema (#novedades): lo nuevo de cada mes, de lo más reciente a lo más viejo, cada
   novedad con el enlace a su pantalla, y al final «Lo que viene», lo que todavía es propuesta. Los
   meses y los textos son de ejemplo, y la pantalla lo dice. Se llega desde Ayuda. */

(function () {
  'use strict';
  var C = window.C, D = window.MAQUETA, e = C.e;

  /* La ayuda nombra solo lo que quien mira puede ver. Donde la pantalla cambia con un permiso o con lo
     que eligió el negocio, el texto se lee al abrir el panel («get frases»). La deuda de los clientes
     pide su permiso (C.veSensible, equipo.js): sin él no hay «Le deben», ni «Estado de cuenta», ni «Recordar». */
  function veDeuda() { return !C.veSensible || C.veSensible('deuda'); }
  // «Lo que le deben» en «Vea también», o lo que se ofrece en su lugar a quien no ve las deudas
  function deudaO(otro) { return veDeuda() ? ['cobros', 'Lo que le deben'] : otro; }
  /* Con el plan pasa lo mismo: la ayuda no nombra lo que el plan de hoy no trae (cambio del 8-dic-2026, a
     pedido de la fundadora). Se pregunta por la pantalla, que además tiene que estar prendida en «Módulos»,
     o por la función del plan cuando no tiene pantalla propia; nunca por el nombre del plan */
  function traePantalla(h) { return C.existeRuta(h) && !C.rutaSinPlan(h) && !C.moduloApagado(h); }
  function traeFuncion(id) { return !!id && C.tieneFuncion(id); }
  /* «Le deben». Antes era la primera pestaña de «Cobros y pagos», que también mostraba las cajas; desde el 8-dic-2026
     cada cosa es su pantalla (EX-22). Sin el permiso de ver deudas no está en su menú: si llega por un enlace, la ayuda
     le dice quién la ve y dónde están sus cajas */
  function leDeben() {
    return {
      titulo: 'Cómo se usa lo que le deben',
      get frases() {
        if (veDeuda()) return ['Le dice qué clientes no le pagan todavía, cuánto y desde cuándo, primero lo vencido.',
          'Toque «Cobrar» cuando le paguen: anota el pago de la venta más antigua.',
          '«Recordar» le arma el mensaje para WhatsApp, y su texto se cambia en «Avisos y mensajes».'];
        return ['Esta lista dice cuánto le debe cada cliente, y la ve quien tiene ese permiso.',
          'Si la necesita, pídala a quien arma los roles de su equipo.'];
      },
      get video() { return veDeuda() ? 'Cómo ver quién le debe, mandarle un recordatorio y anotar su pago.' : ''; },
      get ver() {
        return veDeuda() ? [['clientes', 'Clientes y proveedores'], ['ventas', 'Ventas hechas'], ['ajustes-avisos', 'Avisos y mensajes']]
          : [['cobros-dinero', 'Cajas y su dinero'], ['reportes-dia', 'El día, caja por caja']];
      }
    };
  }
  // Con qué premia hoy el negocio (fidelidad.js): «puntos» o la tarjeta de sellos
  function conSellos() { return !!(C.modoFidelidad && C.modoFidelidad() === 'sellos'); }

  /* ======================== La ayuda de cada pantalla ======================== */
  /* Por grupo del menú, en su orden. Si otro archivo ya trajo la ayuda de alguna pantalla suya, se
     suma; si es la misma clave, manda la de aquí. */
  Object.assign(D, {
    ayudaPantallas: Object.assign({}, D.ayudaPantallas || {}, {
      /* ---------- Inicio ---------- */
      'inicio': {
        titulo: 'Cómo se usa el inicio',
        frases: ['Le dice qué tiene que hacer hoy, ordenado por cuánto importa en soles.',
          'Resuelva cada renglón de «Para hoy» con su botón, de arriba hacia abajo.',
          'Si puede autorizar, arriba ve «Por resolver»: cobros por confirmar, ventas sin stock y más.'],
        video: 'Cómo leer el inicio cada mañana y resolver lo pendiente sin abrir el menú.',
        ver: [['ventas', 'Ventas hechas'], ['cobros-dinero', 'Cajas y su dinero'], ['ajustes-avisos', 'Avisos y mensajes']] },
      /* ---------- Ventas ---------- */
      'venta-nueva': {
        titulo: 'Cómo se usa el punto de venta',
        frases: ['Le deja cobrar rápido en el mostrador, con su comprobante y su stock al día.',
          'Toque una prenda o escanee su código, y elija la talla y el color que se lleva.',
          'Toque el nombre de la caja, arriba, para anotar el dinero que entra o sale aparte de las ventas.'],
        video: 'Cómo vender dos prendas con el lector, cobrar con Yape y entregar la boleta.',
        ver: [['ventas', 'Ventas hechas'], ['cobros-dinero', 'Cajas y su dinero'], ['productos', 'Catálogo']] },
      'ventas': {
        titulo: 'Cómo se usan las ventas hechas',
        // Sin el permiso de ver deudas no hay «Falta cobrar» ni los filtros de lo que falta cobrar (ventas.js)
        get frases() {
          return [veDeuda() ? 'Le dice cuánto vendió, quién atendió cada venta y cuánto le falta cobrar.'
            : 'Le dice cuánto vendió, qué se vendió y quién atendió cada venta.',
          'Toque una venta para ver su comprobante, cómo le pagaron y su historia.',
          'Arme su búsqueda con los filtros y toque «Guardar este filtro» para tenerla siempre a mano.'];
        },
        get video() {
          return veDeuda() ? 'Cómo encontrar una venta, cambiar una talla y ver lo que falta cobrar.'
            : 'Cómo encontrar una venta, ver su comprobante y cambiar una talla.';
        },
        get ver() { return [['venta-nueva', 'Punto de venta'], deudaO(['clientes', 'Clientes']), ['comprobantes', 'Comprobantes']]; } },
      'ventas-por-entregar': {
        titulo: 'Cómo se usan las ventas por entregar',
        frases: ['Le dice qué compras ya pagadas sigue guardando y qué día viene cada cliente a recogerlas.',
          'Toque una venta y, cuando su cliente venga, toque «Ya lo recogió».',
          'Para guardar una venta pagada, ábrala, toque los tres puntos y elija «Queda por entregar».'],
        video: 'Cómo dejar una venta por entregar, cambiarle el día y marcar que su cliente la recogió.',
        ver: [['ventas', 'Ventas hechas'], ['venta-nueva', 'Punto de venta'], ['separaciones', 'Separaciones']] },
      'venta-': {
        titulo: 'Cómo se usa la ficha de una venta',
        frases: ['Aquí ve qué se llevó el cliente, cómo pagó, quién lo atendió y si falta cobrar.',
          'Si le falta pagar, toque «Registrar cobro» y anote lo que le dio el cliente.',
          'Para cambiar una talla o devolver, toque «…» y elija «Devolver o cambiar».'],
        video: 'Cómo cambiar una prenda por otra talla, enviar el comprobante por WhatsApp y anular una venta.',
        ver: [['ventas', 'Ventas hechas'], ['comprobantes', 'Comprobantes'], ['vales', 'Vales']] },
      'cotizaciones': {
        titulo: 'Cómo se usan las cotizaciones',
        frases: ['Le dice qué precios mandó por escrito, quién no le contesta y qué vence pronto.',
          'Toque «Nueva cotización», elija al cliente y escriba cuántas prendas quiere de cada talla.',
          'Una cotización no separa prendas: cuando el cliente acepta, ábrala y toque «Pasar a venta».'],
        video: 'Cómo cotizar a quien compra por mayor, enviarle la cotización por WhatsApp y pasarla a venta.',
        ver: [['venta-nueva', 'Punto de venta'], ['clientes', 'Clientes y proveedores'], ['promociones', 'Precio por mayor']] },
      'cotizacion-nueva': {
        titulo: 'Cómo se usa una cotización nueva',
        frases: ['Le deja mandar su precio por escrito, con las prendas, el pago y la entrega.',
          'Elija al cliente, escriba cuántas prendas quiere de cada talla y toque «Guardar y enviar».',
          'Se guarda sola como borrador: si lo interrumpen, vuelva y siga donde se quedó.'],
        video: 'Cómo armar una cotización con tallas y colores, ponerle un descuento y enviarla.',
        ver: [['cotizaciones', 'Cotizaciones'], ['clientes', 'Clientes y proveedores'], ['promociones', 'Precio por mayor']] },
      'cotizacion-': {
        titulo: 'Cómo se usa una cotización',
        frases: ['Le dice en qué paso va: enviada, aceptada por el cliente o pasada a venta.',
          'Si está en borrador, toque «Enviar por WhatsApp»; si el cliente aceptó, «Pasar a venta».',
          'Si venció sin respuesta, toque «Darle más días» o cotice de nuevo con los precios de hoy.'],
        video: 'Cómo enviar una cotización, marcar que el cliente aceptó y pasarla a la caja.',
        ver: [['cotizaciones', 'Cotizaciones'], ['venta-nueva', 'Punto de venta'], ['ventas', 'Ventas hechas']] },
      'separaciones': {
        titulo: 'Cómo se usan las separaciones',
        frases: ['Le dice qué prendas tiene guardadas con un adelanto, cuánto falta cobrar y qué venció.',
          'Para separar, toque «Separar desde la caja», arme la venta y elija «Separar» en vez de cobrar.',
          'Cuando una vence, ábrala y toque «Decidir el adelanto»: vale, devolverlo o que quede en la tienda.'],
        video: 'Cómo separar una prenda con adelanto, recordarle al cliente y entregarla cuando paga.',
        ver: [['venta-nueva', 'Punto de venta'], ['vales', 'Vales'], ['ajustes-reglas', 'Reglas de su tienda']] },
      'separacion-': {
        titulo: 'Cómo se usa una separación',
        frases: ['Le dice qué prendas guarda para el cliente, cuánto dejó de adelanto y hasta cuándo.',
          'Cuando el cliente vuelve, toque «Cobrar y entregar»: la separación se vuelve una venta.',
          'En «…» recibe un pago a cuenta, le da más días o la anula.'],
        video: 'Cómo recibir un pago a cuenta, darle más días y entregar las prendas separadas.',
        ver: [['separaciones', 'Separaciones'], ['vales', 'Vales'], ['clientes', 'Clientes y proveedores']] },
      // El certificado de regalo viene con los cupones (D.funcionCupones, tienda.js): sin ellos no se nombra
      'vales': {
        titulo: 'Cómo se usan los vales',
        get frases() {
          return ['Le dice cuánto saldo a favor tienen sus clientes y qué vence pronto.',
            'Toque un vale para imprimirlo, mandarlo por WhatsApp o usarlo en una venta.',
            traeFuncion(D.funcionCupones) ? 'Para un regalo, toque «Vender un certificado de regalo»: quien lo recibe lo usa como un vale.'
              : 'Cuando su cliente devuelve una prenda, el vale guarda su saldo para que lo use en otra compra.'];
        },
        video: 'Cómo devolver una prenda con un vale y usarlo después como parte del pago.',
        ver: [['venta-nueva', 'Punto de venta'], ['separaciones', 'Separaciones'], ['ventas', 'Ventas hechas']] },
      'vale-': {
        titulo: 'Cómo se usa un vale',
        frases: ['Le dice cuánto saldo le queda al cliente, de dónde salió y dónde lo usó.',
          'Toque «Usar en una venta»: la caja lo aplica al cobrar.',
          'Con «Enviar», el cliente recibe su código por WhatsApp para traerlo en su próxima compra.'],
        video: 'Cómo enviar un vale por WhatsApp y usarlo en la caja como parte del pago.',
        ver: [['vales', 'Vales'], ['venta-nueva', 'Punto de venta'], ['clientes', 'Clientes y proveedores']] },
      'pedidos': {
        titulo: 'Cómo se usan los pedidos',
        frases: ['Le dice qué le pidieron por WhatsApp, Instagram o en línea, y qué falta hacer con cada uno.',
          'Cuando un cliente le escriba, toque «Anotar un pedido» con lo que quiere y cómo lo recibe.',
          'Primero salen los que esperan respuesta; en cada uno, «Qué hacer» le dice el paso que sigue.'],
        video: 'Cómo anotar un pedido de WhatsApp, pedir el pago por Yape y pasarlo a venta.',
        ver: [['canales', 'WhatsApp e Instagram'], ['tienda-en-linea', 'Tienda en línea'], ['ventas', 'Ventas hechas']] },
      'pedido-': {
        titulo: 'Cómo se usa un pedido',
        frases: ['Le dice qué pidió el cliente, por dónde le escribió y en qué paso va.',
          'Use el botón de arriba para el paso que sigue: «Separar», «Pedir el pago» o «Pasar a venta».',
          'Si el cliente se arrepiente, en «…» libere las prendas o cancele el pedido.'],
        video: 'Cómo separar las prendas de un pedido, pedir el pago y marcar que ya llegó.',
        ver: [['pedidos', 'Pedidos'], ['traslados', 'Traslados'], ['ventas', 'Ventas hechas']] },
      'comprobantes': {
        titulo: 'Cómo se usan los comprobantes',
        frases: ['Le dice qué boletas y facturas ya aceptó SUNAT y cuáles tiene que corregir o enviar.',
          'Si uno sale rechazado, toque «Corregir»: se arregla el dato y se emite de nuevo.',
          'Para bajar el precio de una venta ya hecha, use «Corregir una venta (nota de crédito)».'],
        video: 'Cómo corregir una boleta rechazada y enviar lo que se hizo sin internet.',
        ver: [['ventas', 'Ventas hechas'], ['guias', 'Guías de remisión'], ['ajustes-comprobantes', 'Series de sus comprobantes']] },
      'nota-': {
        titulo: 'Cómo se usa una nota de crédito',
        frases: ['Le dice por qué se bajó una venta, cuánto bajó y qué pasó con el dinero.',
          'Toque el número de la boleta o la factura, arriba, para abrir la venta que corrige.',
          'En «…» descarga el PDF o el archivo de SUNAT para su contador.'],
        video: 'Cómo hacer una nota de crédito por un descuento y ver si SUNAT la aceptó.',
        ver: [['comprobantes', 'Comprobantes'], ['ventas', 'Ventas hechas']] },
      /* ---------- Compras ---------- */
      'compras': {
        titulo: 'Cómo se usan las compras',
        frases: ['Le dice qué le compró a cada proveedor, cuánto le falta pagar y qué mercadería espera.',
          'Toque «Registrar compra» cuando llegue la mercadería con su factura o su boleta.',
          'Use «Por recibir» para ver lo que todavía no llega y confirmarlo el día que llegue.'],
        video: 'Cómo registrar una compra con sus tallas y colores, y ver lo que falta pagar.',
        ver: [['pagos-proveedores', 'Usted debe'], ['ordenes-compra', 'Órdenes de compra'], ['proveedores', 'Proveedores']] },
      // Subir el XML de la factura viene con su función del plan (D.funcionXmlCompras, compras.js): sin ella no se nombra
      'compra-nueva': {
        titulo: 'Cómo se usa una compra nueva',
        get frases() {
          return ['Aquí anota lo que le compró a un proveedor, talla por talla, con su costo y cómo lo paga.',
            'Elija el proveedor, busque el producto y escriba cuántas llegaron de cada talla y color.',
            traeFuncion(D.funcionXmlCompras) ? 'Si le llegó la factura electrónica, toque «Subir el XML de su factura» y la compra se llena sola.'
              : 'Si la mercadería todavía no llega, elija «Todavía no llega»: entra al stock el día que la confirme.'];
        },
        get video() {
          return traeFuncion(D.funcionXmlCompras) ? 'Cómo llenar una compra con el XML de la factura y revisar sus tallas, colores y costos.'
            : 'Cómo llenar una compra talla por talla y revisar sus colores y costos.';
        },
        ver: [['compras', 'Compras hechas'], ['etiquetas', 'Etiquetas'], ['proveedores', 'Proveedores']] },
      'compra-': {
        titulo: 'Cómo se usa la ficha de una compra',
        frases: ['Le dice qué llegó, cuánto costó cada prenda y cuánto le falta pagar de esta compra.',
          'Si la mercadería recién llega, cuéntela y toque «Confirmar lo que llegó»: ahí entra al stock.',
          'Cuando ya entró al stock, «Imprimir etiquetas» le arma una por cada prenda que llegó.'],
        video: 'Cómo confirmar lo que llegó, pagar la compra y sacar sus etiquetas.',
        ver: [['compras', 'Compras hechas'], ['pagos-proveedores', 'Usted debe'], ['etiquetas', 'Etiquetas']] },
      'importacion-nueva': {
        titulo: 'Cómo se usa una importación nueva',
        frases: ['Anota lo que compró fuera del país y le dice cuánto le cuesta cada prenda puesta en su tienda.',
          'Elija al proveedor del extranjero, el tipo de cambio y lo que compró, con su precio en fábrica.',
          'Sume el flete, el seguro y gastos como la agencia de aduana: los impuestos se calculan solos.'],
        video: 'Cómo registrar una importación en dólares y ver el costo de cada prenda en su tienda.',
        ver: [['compras', 'Compras hechas'], ['pagos-proveedores', 'Usted debe'], ['proveedores', 'Proveedores']] },
      'importacion-': {
        titulo: 'Cómo se usa una importación',
        frases: ['Le dice dónde está su mercadería, cuánto le falta pagar y cuánto le cuesta cada prenda.',
          'Marque cada etapa con su botón, como «Ya salió» o «Ya está en aduana», para seguirla.',
          'Cuando llegue, cuente y toque «Confirmar lo que llegó»: entra al stock con su costo real.'],
        video: 'Cómo seguir una importación desde la fábrica hasta su tienda y pagar lo que falta.',
        ver: [['compras', 'Compras hechas'], ['pagos-proveedores', 'Usted debe'], ['etiquetas', 'Etiquetas']] },
      'ordenes-compra': {
        titulo: 'Cómo se usan las órdenes de compra',
        frases: ['Le dice qué le pidió a cada proveedor, qué llega esta semana y qué está atrasado.',
          'Toque «Nueva orden», arme el pedido por talla y color, y envíelo por WhatsApp o por correo.',
          'Cuando llegue, toque «Recibir»: pasa a una compra y recién ahí entra al stock.'],
        video: 'Cómo armar una orden, enviarla a su proveedor y recibir la mercadería cuando llega.',
        ver: [['reposicion', 'Reposición'], ['compras', 'Compras hechas'], ['proveedores', 'Proveedores']] },
      'oc-nueva': {
        titulo: 'Cómo se usa una orden nueva',
        frases: ['Arma su pedido por escrito para el proveedor, sin mover stock ni dinero.',
          'Elija al proveedor y escriba cuántas pide de cada talla y color, o tome lo que «Le suele comprar».',
          'Diga para cuándo la necesita: si ese día no llegó, se lo avisamos en su inicio.'],
        video: 'Cómo armar una orden por talla y color, guardarla y enviarla a su proveedor.',
        ver: [['ordenes-compra', 'Órdenes de compra'], ['reposicion', 'Reposición'], ['proveedores', 'Proveedores']] },
      'oc-': {
        titulo: 'Cómo se usa una orden de compra',
        frases: ['Le dice qué pidió, si el proveedor ya confirmó y cuánto le falta recibir.',
          'Cuando el proveedor responda, toque «El proveedor confirmó»; al llegar, «Recibir mercadería».',
          'Si llegó una parte y el resto no vendrá, use «El resto no llegará: cerrarla», en «…».'],
        video: 'Cómo enviar la orden, anotar que el proveedor confirmó y recibir lo que llegó.',
        ver: [['ordenes-compra', 'Órdenes de compra'], ['compras', 'Compras hechas'], ['proveedores', 'Proveedores']] },
      'reposicion': {
        titulo: 'Cómo se usa la reposición',
        frases: ['Le dice qué modelo y color se le está acabando, para cuántos días le alcanza y cuánto pedir.',
          'Elija la sede y para cuántas semanas quiere pedir, y revise lo de cada proveedor.',
          'Toque «Armar orden de compra» o «Armar la compra» y el pedido queda listo para revisar.'],
        video: 'Cómo ver qué se acaba en cada sede y armar el pedido a su proveedor en un toque.',
        ver: [['ordenes-compra', 'Órdenes de compra'], ['productos', 'Catálogo'], ['ajustes-reglas', 'Reglas de su tienda']] },
      // Las dos de gestion.js: su archivo trae unas y estas mandan, con una sola oración por frase
      'pedidos-internos': {
        titulo: 'Cómo se usan los pedidos de su equipo',
        frases: ['Le dice qué mercadería pide su gente para cada sede y qué falta responder.',
          'Quien vende toca «Pedir mercadería»; quien compra lo aprueba, lo rechaza o avisa que hay en otra sede.',
          'Los aprobados del mismo proveedor se juntan: con «Armar la orden» sale una sola orden de compra.'],
        video: 'Cómo pedir una prenda que se acabó y cómo juntar los pedidos en una orden de compra.',
        ver: [['ordenes-compra', 'Órdenes de compra'], ['reposicion', 'Reposición'], ['traslados', 'Traslados']] },
      'pedido-interno-': {
        titulo: 'Cómo se usa un pedido de su equipo',
        frases: ['Le dice qué se pidió, para qué sede, por qué y cuánto hay hoy en cada sede.',
          'Responda con el botón de arriba: «Aprobar», «Hay en otra sede» o «No lo apruebo».',
          'Cada paso queda en su «Historial», y nada se borra.'],
        // El traslado se nombra si su plan lo trae
        get video() { return 'Cómo responder un pedido de su equipo y pasarlo a una orden de compra' + (traePantalla('traslados') ? ' o a un traslado.' : '.'); },
        ver: [['pedidos-internos', 'Pedidos de su equipo'], ['ordenes-compra', 'Órdenes de compra'], ['traslados', 'Traslados']] },
      'confeccion': {
        titulo: 'Cómo se usa la confección',
        frases: ['Le dice qué mandó a hacer a cada taller, cuánto le falta entregar y cuánto le debe.',
          'Toque «Nueva orden», elija el taller, el producto y cuántas quiere de cada talla y color.',
          'La tela y los insumos que le da se anotan en cada orden, y suben el costo de cada prenda.'],
        video: 'Cómo mandar a confeccionar, registrar lo que entrega el taller y pagarle.',
        ver: [['compras', 'Compras hechas'], ['pagos-proveedores', 'Usted debe'], ['productos', 'Catálogo']] },
      'orden-': {
        titulo: 'Cómo se usa una orden al taller',
        frases: ['Le dice cuántas prendas pidió, cuántas le entregó el taller y cuánto le debe.',
          'Cada vez que el taller entregue, toque «Registrar una entrega»: esas prendas entran al stock.',
          'En «Tela e insumos que le dio», toque «Anotar»: el costo de cada prenda se ajusta solo.'],
        video: 'Cómo registrar una entrega parcial, anotar la tela que dio y pagar al taller.',
        ver: [['confeccion', 'Confección'], ['pagos-proveedores', 'Usted debe'], ['productos', 'Catálogo']] },
      'consignaciones': {
        titulo: 'Cómo se usa la consignación',
        frases: ['Le dice qué tiene en otras tiendas, qué le dejaron a usted y cuánto se debe por lo vendido.',
          'Toque «Dejar en otra tienda» o, en «Le dejan a usted», «Recibir en consignación».',
          'Cuando le digan qué vendieron, toque «Anotar lo que vendieron» y después cóbrelo.'],
        video: 'Cómo dejar prendas en otra tienda, anotar lo que vendieron y cobrarlo.',
        ver: [['clientes', 'Clientes y proveedores'], ['pagos-proveedores', 'Usted debe'], ['productos', 'Catálogo']] },
      // La aduana y los talleres vienen con la importación y la confección: sin ellas no se nombran
      'pagos-proveedores': {
        titulo: 'Cómo se usa lo que usted debe',
        get frases() {
          return ['Le dice cuánto debe, qué ya venció y qué vence esta semana' + (traeFuncion('abastecimiento') ? ', con la aduana y los talleres incluidos.' : '.'),
            'En «Por pagar», elija lo que va a pagar y páguelo junto: le pedimos el código de su correo.',
            'Si lo paga otro día, use «Programar»: ese día le avisamos y usted lo confirma.'];
        },
        video: 'Cómo pagar varias facturas juntas, programar un pago y compartir su constancia.',
        ver: [['compras', 'Compras hechas'], ['cobros-dinero', 'Cajas y su dinero'], ['proveedores', 'Proveedores']] },
      /* ---------- Productos y stock ---------- */
      'productos': {
        titulo: 'Cómo se usa el catálogo',
        frases: ['Le dice qué tiene, cuánto queda de cada talla y color en cada sede y qué se está acabando.',
          'Toque «Crear producto», o abra uno para ver su stock por talla, color y sede.',
          'El filtro «Se está acabando» junta lo que conviene volver a pedir.'],
        video: 'Cómo buscar una prenda, ver su stock por sede y encontrar lo que se está acabando.',
        ver: [['producto-nuevo', 'Crear producto'], ['importar', 'Cargar desde hoja de cálculo'], ['reposicion', 'Reposición']] },
      'producto-nuevo': {
        titulo: 'Cómo se usa un producto nuevo',
        frases: ['Aquí da de alta una prenda con su foto, su precio y las tallas y colores en que viene.',
          'Escriba el nombre y el precio, y elija «Viene en varias tallas o colores» si es el caso.',
          'Ponga cuánto le cuesta: así ve al momento cuánto gana por prenda.'],
        video: 'Cómo crear un polo con sus tallas y colores, su precio y su stock inicial.',
        ver: [['productos', 'Catálogo'], ['atributos', 'Atributos'], ['importar', 'Cargar desde hoja de cálculo']] },
      'producto-': {
        titulo: 'Cómo se usa la ficha de un producto',
        frases: ['Le dice cuánto tiene de cada talla y color en cada sede y cuánto se vende.',
          'Toque una casilla de la cuadrícula para ver su código, ajustarla o pasarla a otra sede.',
          'En «Precios» cambia el precio por talla o color, y en «Movimientos» ve cada venta, compra y ajuste.'],
        video: 'Cómo revisar el stock de una prenda, pasar unidades a otra sede y comprar más.',
        ver: [['productos', 'Catálogo'], ['etiquetas', 'Etiquetas'], ['stock-ajustes', 'Ajustes de stock']] },
      'nivel-': {
        titulo: 'Cómo se usa la separación por talla o color',
        frases: ['Sirve cuando un producto que ya vende empieza a venir en varias tallas o colores.',
          'Elija qué lo separa, marque las que tiene y reparta el stock de cada sede.',
          'El total de cada sede no cambia, lo de antes sigue igual y lo puede deshacer.'],
        video: 'Cómo pasar una correa de un solo color a varios colores, repartiendo el stock por sede.',
        ver: [['productos', 'Catálogo'], ['atributos', 'Atributos']] },
      'atributos': {
        titulo: 'Cómo se usan los atributos',
        frases: ['Le dice qué tallas, colores y datos usa para describir sus prendas y separar su stock.',
          'Toque un atributo para agregar valores u ordenarlos como quiere verlos al vender.',
          'Un valor que ya no usa se desactiva: deja de salir, pero lo vendido no cambia.'],
        video: 'Cómo crear un color nuevo, ordenar las tallas y desactivar lo que ya no usa.',
        ver: [['productos', 'Catálogo'], ['producto-nuevo', 'Crear producto']] },
      'importar': {
        titulo: 'Cómo se usa la carga de productos',
        frases: ['Le deja traer toda su lista de productos de una vez, con una fila por talla y color.',
          'Suba su archivo o toque «Usar el archivo de ejemplo», y diga qué columna es cuál.',
          'Las filas con problemas se arreglan ahí mismo, antes de crear nada.'],
        video: 'Cómo cargar su lista de productos desde una hoja de cálculo y corregir las filas con problemas.',
        ver: [['productos', 'Catálogo'], ['producto-nuevo', 'Crear producto'], ['atributos', 'Atributos']] },
      'precios-lote': {
        titulo: 'Cómo se usa el cambio de precios en lote',
        frases: ['Le muestra el antes y el después de cada precio, y cuántos cambian, antes de aplicar nada.',
          'Marque los productos en el catálogo o use «Cambiar precios de esta lista», abajo de la tabla.',
          'Con «Desde una fecha», el precio nuevo empieza ese día; hasta entonces, la caja cobra el de hoy.'],
        video: 'Cómo subir los precios de una categoría, ver cómo queda su ganancia y programar el cambio.',
        ver: [['productos', 'Catálogo'], ['promociones', 'Promociones'], ['reportes', 'Ventas y ganancia']] },
      'promociones': {
        titulo: 'Cómo se usan las promociones',
        frases: ['Le dice qué ofertas están vigentes, cuáles vienen y cuánto descontó cada una.',
          'Toque «Crear promoción» y elija el tipo, en qué prendas, las fechas y las sedes.',
          'Desde «…» en cada una, la pone en pausa, la termina antes o hace una copia.'],
        video: 'Cómo armar una promoción «Lleva varias y paga menos», ver cómo queda en la caja y pausarla.',
        ver: [['promocion-nueva', 'Crear promoción'], ['productos', 'Catálogo'], ['venta-nueva', 'Punto de venta']] },
      'promocion-nueva': {
        titulo: 'Cómo se usa una promoción nueva',
        frases: ['Arma una oferta con fecha de inicio y de fin, que la caja aplica sola.',
          'Elija el tipo, en qué categoría o producto, desde cuándo, hasta cuándo y en qué sedes.',
          'Mire «Así se ve en la caja» antes de crearla: si se cruza con otra, se lo avisamos.'],
        video: 'Cómo crear un descuento por temporada y revisar cómo lo verá su equipo en la caja.',
        ver: [['promociones', 'Promociones'], ['productos', 'Catálogo']] },
      'promocion-cupones': {
        titulo: 'Cómo se usan los cupones',
        frases: ['Le dice qué códigos de descuento tiene, hasta cuándo valen y cuántas veces se usaron.',
          'Toque «Crear cupón», póngale un código fácil de decir y elija cuánto baja.',
          'En la caja, su cliente dice el código y usted lo escribe en «Usar un vale».'],
        video: 'Cómo crear un cupón, compartirlo por WhatsApp y cobrarlo en la caja.',
        ver: [['promociones', 'Promociones'], ['venta-nueva', 'Punto de venta'], ['vales', 'Vales']] },
      'promocion-cupon-nuevo': {
        titulo: 'Cómo se usa un cupón nuevo',
        frases: ['Le deja armar un código de descuento con sus fechas y cuántas veces se puede usar.',
          'Escriba el código, elija «Un porcentaje» o «Unos soles» y diga cuánto baja.',
          'Si pone un límite por cliente, la caja le pedirá el cliente de cada venta.'],
        video: 'Cómo crear un cupón para una categoría, con su fecha de fin.',
        ver: [['promocion-cupones', 'Cupones'], ['promociones', 'Promociones'], ['venta-nueva', 'Punto de venta']] },
      'promocion-cupon-': {
        titulo: 'Cómo se usa la ficha de un cupón',
        frases: ['Le dice cuántas veces se usó, cuánto descontó y cuánto vendió con él.',
          'Toque «Compartir» para mandarlo por WhatsApp a un cliente, a un grupo o a su estado.',
          'Desde «…» lo pone en pausa o lo termina antes, y la caja deja de aceptarlo.'],
        video: 'Cómo compartir un cupón por WhatsApp y ver en qué ventas se usó.',
        ver: [['promocion-cupones', 'Cupones'], ['ventas', 'Ventas hechas'], ['promociones', 'Promociones']] },
      // Cambiar un diseño pide el permiso de crear modelos y precios: a quien no lo tiene no se le nombra ese botón
      'etiquetas': {
        titulo: 'Cómo se usan las etiquetas',
        get frases() {
          return ['Le prepara lo que va colgado en cada prenda: precio, talla, color y el código que lee la caja.',
            'Busque un producto o toque «Desde una compra», y diga cuántas quiere de cada talla y color.',
            C.puedeAccion('etq-crear') ? 'Elija con qué etiqueta se imprimen, y con «Cambiar este diseño» decida qué lleva y su tamaño.'
              : 'Elija con qué etiqueta se imprimen y mire la vista previa antes de imprimir.'];
        },
        video: 'Cómo imprimir las etiquetas de lo que llegó en una compra, con el diseño que usa.',
        ver: [['compras', 'Compras hechas'], ['productos', 'Catálogo']] },
      // El diseño de una etiqueta (etiquetas.js): es hija de «Etiquetas»
      'etiqueta-': {
        titulo: 'Cómo se usa el diseño de una etiqueta',
        frases: ['Aquí decide cómo sale la etiqueta de sus prendas: su tamaño, qué lleva y en qué orden.',
          'Prenda lo que quiere que lleve, ordénelo con las flechas y mire el cambio en la vista previa.',
          'Cada cambio se guarda solo, y con «Usar este diseño» sus etiquetas se imprimen así.'],
        video: 'Cómo armar la etiqueta de sus prendas, con lo que lleva, en su orden y a su tamaño.',
        ver: [['etiquetas', 'Etiquetas'], ['productos', 'Catálogo']] },
      // Cambia con la regla «Aprobar las diferencias de un conteo» (EX-27): de fábrica no la aprueba otra persona
      'conteos': {
        titulo: 'Cómo se usan los conteos',
        get frases() {
          return ['Le dice si lo que hay en su tienda cuadra con lo que dice el sistema, una parte a la vez.',
            'Toque «Empezar un conteo» y elija una zona, una categoría o toda la sede.',
            C.regla('conteo-aprueba') === 'no' ? 'Se cuenta sin ver lo que dice el sistema, y al terminar se aprueban las diferencias.'
              : 'Se cuenta sin ver lo que dice el sistema, y quien cuenta no aprueba su propio conteo.'];
        },
        video: 'Cómo contar una vitrina con el lector o la cámara y aprobar las diferencias.',
        ver: [['stock-ajustes', 'Ajustes de stock'], ['productos', 'Catálogo'], ['ajustes-reglas', 'Reglas de su tienda']] },
      'conteo-': {
        titulo: 'Cómo se usa un conteo',
        frases: ['Le dice qué prendas cuadran, cuáles sobran, cuáles faltan y qué quedó sin contar.',
          'Escanee cada prenda o escriba cuántas hay; al terminar, toque «Terminar y revisar».',
          'Un casillero en blanco no se contó y queda como está; si no hay ninguna, escriba un cero.'],
        video: 'Cómo contar con el lector, revisar lo que sobra y falta, y aprobar las diferencias.',
        ver: [['conteos', 'Conteos'], ['stock-ajustes', 'Ajustes de stock'], ['productos', 'Catálogo']] },
      'stock-ajustes': {
        titulo: 'Cómo se usan los ajustes de stock',
        frases: ['Le muestra los cambios de stock que propuso su equipo, como una prenda dañada, y esperan aprobación.',
          'Lea el motivo y toque «Aprobar» o «Rechazar»; si rechaza, diga por qué.',
          // Vale con la regla «Quién ajusta el stock sin esperar a que otro lo apruebe» en cualquiera de sus valores (EX-27)
          'Lo que usted propuso lo aprueba otra persona, salvo que ajuste sin esperar a otro: eso se elige en «Reglas de su tienda».'],
        video: 'Cómo proponer un ajuste desde la ficha de un producto y aprobarlo desde aquí.',
        ver: [['productos', 'Catálogo'], ['conteos', 'Conteos'], ['ajustes-reglas', 'Reglas de su tienda']] },
      'movimientos': {
        titulo: 'Cómo se usan los movimientos de stock',
        // El traslado se nombra si su plan lo trae
        get frases() {
          return ['Le dice qué prendas entraron y salieron, cuándo, quién las movió y por qué.',
            'Escriba el nombre o el código de una prenda, y elija la sede, el tipo y las fechas.',
            'En «Qué pasó», toque la venta' + (traePantalla('traslados') ? ', la compra o el traslado' : ' o la compra') + ' para abrir lo que movió la prenda.'];
        },
        video: 'Cómo encontrar quién sacó una prenda del stock y abrir la venta de donde salió.',
        ver: [['productos', 'Catálogo'], ['stock-ajustes', 'Ajustes de stock'], ['conteos', 'Conteos']] },
      'traslados': {
        titulo: 'Cómo se usan los traslados',
        frases: ['Le dice qué mercadería va de una sede a otra, quién la envió, quién la recibió y si llegó completa.',
          'Con el permiso de trasladar, arme uno con «Nuevo traslado»; si uno viene a su sede, ábralo y toque «Recibir».',
          'Use el filtro «Con diferencia» para ver lo que llegó incompleto y resolverlo.'],
        video: 'Cómo armar un traslado, enviarlo con su guía y recibirlo contando las prendas.',
        ver: [['guias', 'Guías de remisión'], ['productos', 'Catálogo'], ['ferias', 'Ferias']] },
      'traslado-nuevo': {
        titulo: 'Cómo se usa un traslado nuevo',
        // La feria se nombra si su plan la trae
        get frases() {
          return ['Aquí arma lo que sale de una sede hacia otra' + (traePantalla('ferias') ? ', o hacia una feria,' : '') + ' talla por talla.',
            'Elija de dónde sale y adónde llega, busque el producto y escriba cuántas pasa de cada talla y color.',
            'Debajo de cada casilla ve cuánto hay en el origen; la guía de remisión la hace después de guardar.'];
        },
        video: 'Cómo armar un traslado, dejarlo preparado y enviarlo con su guía de remisión.',
        ver: [['traslados', 'Traslados'], ['guias', 'Guías de remisión'], ['productos', 'Catálogo']] },
      'traslado-': {
        titulo: 'Cómo se usa un traslado',
        frases: ['Le dice quién preparó, envió y recibió esta mercadería, y si llegó todo lo que salió.',
          'Cuando llegue, toque «Recibir» y cuente las prendas en la cuadrícula.',
          'Si todavía no tiene guía, «Hacer la guía» la abre ya llena con las sedes y las prendas.'],
        video: 'Cómo recibir un traslado contando las prendas y resolver lo que llegó de menos.',
        ver: [['traslados', 'Traslados'], ['guias', 'Guías de remisión'], ['productos', 'Catálogo']] },
      'guias': {
        titulo: 'Cómo se usan las guías de remisión',
        frases: ['Le dice qué mercadería salió de sus sedes, hacia dónde, cuándo y si SUNAT la aceptó.',
          'Toque «Nueva guía» antes de que salga la mercadería: al emitirla se envía sola a SUNAT.',
          'Desde un traslado o una venta, la guía se abre ya llena con las sedes y las prendas.'],
        video: 'Cómo emitir una guía para mandar mercadería a otra sede y ver si SUNAT la aceptó.',
        ver: [['traslados', 'Traslados'], ['comprobantes', 'Comprobantes'], ['ventas', 'Ventas hechas']] },
      'guia-nueva': {
        titulo: 'Cómo se usa una guía nueva',
        frases: ['Le pide lo que SUNAT necesita para que su mercadería viaje: por qué sale, adónde va y quién la lleva.',
          'Empiece por el motivo, elija «Con su vehículo» o «Con un transportista» y busque las prendas que van.',
          'El borrador se guarda solo y el peso sale de las prendas; si falta un dato, se marca en rojo.'],
        video: 'Cómo llenar una guía con su propio vehículo, sumar las prendas y emitirla a SUNAT.',
        ver: [['guias', 'Guías de remisión'], ['traslados', 'Traslados'], ['ventas', 'Ventas hechas']] },
      'guia-nueva-': {
        titulo: 'Cómo se usa una guía que viene llena',
        frases: ['Le trae ya escrito lo que sale del traslado o de la venta: las sedes, el cliente y las prendas.',
          'Revise quién la lleva, «Con su vehículo» o «Con un transportista», y desde qué día sale.',
          'Si algo no cuadra, cámbielo aquí: la guía no mueve el stock, eso lo hace el traslado o la venta.'],
        video: 'Cómo emitir la guía de un traslado ya armado, sin volver a escribir las prendas.',
        ver: [['traslados', 'Traslados'], ['guias', 'Guías de remisión'], ['ventas', 'Ventas hechas']] },
      'guia-': {
        titulo: 'Cómo se usa una guía emitida',
        frases: ['Le dice por qué salió la mercadería, de dónde a dónde, quién la llevó y qué respondió SUNAT.',
          'Toque «Imprimir» si quiere que viaje en papel, o abra el traslado o la venta de donde salió.',
          'En «…» descarga el archivo y la constancia de SUNAT, por si se los piden.'],
        video: 'Cómo revisar una guía emitida, imprimirla y descargar la constancia de SUNAT.',
        ver: [['guias', 'Guías de remisión'], ['traslados', 'Traslados'], ['comprobantes', 'Comprobantes']] },
      'vehiculos': {
        titulo: 'Cómo se usan los vehículos y conductores',
        frases: ['Le muestra las placas, quién maneja y los transportistas que usa en sus guías.',
          'Toque «Agregar vehículo» y anote su placa; luego «Agregar conductor» con su DNI y licencia.',
          'Le avisamos antes de que venza la licencia de quien maneja, para que la renueve a tiempo.'],
        video: 'Cómo anotar un vehículo y a su conductor, y elegirlos en una guía de remisión.',
        ver: [['guias', 'Guías de remisión'], ['guia-nueva', 'Nueva guía de remisión'], ['traslados', 'Traslados']] },
      /* ---------- Canales ---------- */
      'canales': {
        titulo: 'Cómo se usan WhatsApp e Instagram',
        frases: ['Le dice cuántos pedidos le llegan por cada canal y le deja compartir su catálogo.',
          'Toque «Compartir catálogo» y mande el enlace de sus prendas a sus clientes.',
          'Coddvisor no lee sus chats: cuando le pidan algo por mensaje, anótelo en Pedidos.'],
        video: 'Cómo conectar su Instagram, compartir su catálogo y anotar el primer pedido.',
        ver: [['pedidos', 'Pedidos'], ['tienda-en-linea', 'Tienda en línea'], ['ferias', 'Ferias']] },
      'tienda-en-linea': {
        titulo: 'Cómo se usa la tienda en línea',
        frases: ['Le deja vender por internet con el mismo stock de su tienda; los pedidos llegan a la misma bandeja.',
          'Elija qué prendas se ven y cómo entrega, y después toque «Activar su tienda».',
          'Revise «Así la ve su cliente»: ahí puede hacer una compra de prueba que llega a Pedidos.'],
        video: 'Cómo elegir las prendas, poner el costo de envío por zona y activar su tienda.',
        ver: [['pedidos', 'Pedidos'], ['canales', 'WhatsApp e Instagram'], ['productos', 'Catálogo']] },
      'ferias': {
        titulo: 'Cómo se usan las ferias',
        frases: ['Le dice cuánto vendió en cada feria y cuánto le dejó después de los gastos.',
          'Toque «Nueva feria» con su lugar y sus fechas, y después lleve la mercadería.',
          'Entre a una feria para abrir su caja, anotar las ventas y regresar lo que sobró.'],
        video: 'Cómo crear una feria, llevar mercadería, vender allá y ver cuánto le dejó.',
        ver: [['traslados', 'Traslados'], ['cobros-dinero', 'Cajas y su dinero'], ['canales', 'WhatsApp e Instagram']] },
      'feria-': {
        titulo: 'Cómo se usa una feria',
        frases: ['Le dice cuánto vendió en la feria, qué mercadería sigue allá y cuánto le dejó.',
          'Toque «Llevar mercadería» para mandar prendas, y abra la caja en la pestaña «Caja».',
          'Al terminar, toque «Regresar lo que sobró» para que vuelva a su tienda con un traslado.'],
        video: 'Cómo llevar mercadería a una feria, anotar las ventas del día y cerrar su caja.',
        ver: [['ferias', 'Ferias'], ['traslados', 'Traslados'], ['guias', 'Guías de remisión']] },
      /* ---------- Clientes ---------- */
      'clientes': {
        titulo: 'Cómo se usan sus clientes',
        get frases() {
          return veDeuda() ? ['Le dice quién le compra, cuánto le ha comprado y quién le debe.',
            'Toque «Nuevo cliente», o abra uno para ver su estado de cuenta y venderle.',
            'Use los filtros: «Le deben» junta a quienes le deben y «Cumplen años», a quien saludar por WhatsApp.']
            : ['Le dice quién le compra, cuánto le ha comprado y cuándo fue su última compra.',
              'Toque «Nuevo cliente», o abra uno para ver lo que compró y venderle.',
              'El filtro «Cumplen años» le dice quién está de cumpleaños, para saludarlo por WhatsApp.'];
        },
        get video() {
          return veDeuda() ? 'Cómo crear un cliente, ver lo que le debe y recordarle el pago por WhatsApp.'
            : 'Cómo crear un cliente, ver lo que le compró y saludarlo por WhatsApp en su cumpleaños.';
        },
        get ver() { return [deudaO(['venta-nueva', 'Punto de venta']), ['ventas', 'Ventas hechas'], ['reportes-clientes', 'Reporte de clientes']]; } },
      // «Usted debe» completa (pagos-proveedores) se nombra si su plan la trae; si no, se paga desde la compra (compras.js)
      'proveedores': {
        titulo: 'Cómo se usan sus proveedores',
        get frases() {
          return ['Le dice a quién le compra, cuánto le debe a cada uno y cuándo vence.',
            'Toque «Nuevo proveedor», o abra uno para ver lo que le debe y comprarle de nuevo.',
            traePantalla('pagos-proveedores') ? 'Para pagar varias compras juntas o programar un pago, vaya a «Usted debe», en Dinero.'
              : 'Para pagar una compra, ábrala y toque «Pagar».'];
        },
        video: 'Cómo registrar un proveedor, ver lo que le debe y pagarle una compra.',
        ver: [['compras', 'Compras hechas'], ['pagos-proveedores', 'Usted debe'], ['ordenes-compra', 'Órdenes de compra']] },
      'cliente-': {
        titulo: 'Cómo se usa la ficha de un cliente',
        get frases() {
          return [veDeuda() ? 'Le dice cuánto le compró este cliente, cuánto le debe y qué tallas y colores suele llevar.'
            : 'Le dice cuánto le compró este cliente y qué tallas y colores suele llevar.',
          veDeuda() ? 'Toque «Nueva venta» para abrir la caja con este cliente, o «Recordar» si le debe.'
            : 'Toque «Nueva venta» para abrir la caja con este cliente, y en «Sus compras» vea lo que se llevó.',
          // La campaña se nombra si su plan la trae
          traePantalla('campanas') ? 'En «Datos» vea si aceptó recibir novedades antes de mandarle una campaña.'
            : 'En «Datos» vea si aceptó recibir novedades y ofertas antes de escribirle por WhatsApp.'];
        },
        get video() {
          return veDeuda() ? 'Cómo ver el estado de cuenta de un cliente, cobrarle una venta y ponerle un límite.'
            : 'Cómo ver lo que compró un cliente y abrir la caja para venderle.';
        },
        get ver() { return [['clientes', 'Clientes y proveedores'], deudaO(['venta-nueva', 'Punto de venta']), ['campanas', 'Campañas']]; } },
      'proveedor-': {
        titulo: 'Cómo se usa la ficha de un proveedor',
        frases: ['Le dice cuánto le debe a este proveedor, cuándo vence y qué productos le compra.',
          'Toque «Registrar compra» cuando le llegue mercadería suya, o «Pagar» para saldar lo que debe.',
          'En «Estado de cuenta» ve cada compra y cada pago, con lo que queda por pagar.'],
        video: 'Cómo revisar lo que le debe a un proveedor y pagarle una compra desde su ficha.',
        ver: [['proveedores', 'Proveedores'], ['pagos-proveedores', 'Usted debe'], ['compra-nueva', 'Registrar compra']] },
      // La misma pantalla premia con puntos o con la tarjeta de sellos: la ayuda habla de la que usa hoy
      'puntos': {
        get titulo() { return conSellos() ? 'Cómo se usa la tarjeta de sellos' : 'Cómo se usa el programa de puntos'; },
        get frases() {
          return conSellos() ? ['Le dice cuántos sellos lleva cada cliente, a quién le falta poco y quién ganó su regalo.',
            'Cuando un cliente llena su tarjeta, toque «Entregar un regalo» y elija a quién se lo da.',
            'En «Reglas» cambia desde cuánto se gana un sello, cuántos llenan la tarjeta y qué se regala.']
            : ['Le dice qué clientes tienen puntos, cuánto valen y quién está por perderlos.',
              'Toque «Canjear puntos», elija al cliente y cuántos usa: sale un vale que la caja recibe como pago.',
              'Los puntos se ganan solos cuando la venta lleva el nombre del cliente: anótelo al cobrar.'];
        },
        get video() {
          return conSellos() ? 'Cómo entregar el regalo de una tarjeta llena y cambiar las reglas de los sellos.'
            : 'Cómo canjear los puntos de un cliente y cambiar una regla del programa.';
        },
        ver: [['campanas', 'Campañas'], ['vales', 'Vales'], ['clientes', 'Clientes']] },
      'campanas': {
        titulo: 'Cómo se usan las campañas',
        frases: ['Le dice a cuántos clientes les escribió por WhatsApp y cuánto le compraron después.',
          'Toque «Nueva campaña»: elija a quiénes les escribe, qué les dice y cuándo sale.',
          'Solo les llega a quienes aceptaron sus mensajes, y cualquiera puede pedir que no le escriban más.'],
        video: 'Cómo escribirles a los clientes que dejaron de venir y ver cuánto le compraron después.',
        get ver() { return [['puntos', conSellos() ? 'Tarjeta de sellos' : 'Programa de puntos'], ['clientes', 'Clientes'], ['promociones', 'Promociones']]; } },
      'campana-nueva': {
        titulo: 'Cómo se usa una campaña nueva',
        frases: ['Aquí arma un mensaje de WhatsApp para un grupo de sus clientes y decide cuándo sale.',
          'Elija a quiénes les escribe, vea a cuántos les llega y toque «Seguir».',
          'Si no termina ahora, toque «Guardar borrador» y siga después desde la lista de campañas.'],
        video: 'Cómo elegir a quiénes, escribir el mensaje con una plantilla y programar cuándo sale.',
        ver: [['campanas', 'Campañas'], ['promociones', 'Promociones'], ['clientes', 'Clientes']] },
      'campana-': {
        titulo: 'Cómo se usa una campaña',
        frases: ['Le muestra a quiénes les llega el mensaje, cómo lo ven y cuánto le compraron después.',
          'Si todavía no sale, toque «Enviar ahora» o «Cancelar el envío»; un borrador se sigue armando aquí.',
          'Si le fue bien, toque «Usar de nuevo» y arme otra igual, cambiando lo que quiera.'],
        video: 'Cómo revisar una campaña enviada y repetirla con otro grupo de clientes.',
        ver: [['campanas', 'Campañas'], ['ventas', 'Ventas hechas'], ['clientes', 'Clientes']] },
      /* ---------- Dinero ---------- */
      // «Le deben»: quien no ve las deudas no la tiene en su menú (EX-22)
      'cobros': leDeben(),
      'cobros-deben': leDeben(),
      'cobros-debe': {
        titulo: 'Cómo se usa lo que usted debe',
        frases: ['Le dice cuánto les falta pagar a sus proveedores, qué ya venció y qué vence esta semana.',
          'Toque «Pagar» en una compra, diga cuánto paga y de dónde sale el dinero.',
          'Si paga solo una parte, el resto queda por pagar con la misma fecha.'],
        video: 'Cómo ver qué vence primero y pagar una compra a su proveedor.',
        ver: [['cobros', 'Le deben'], ['compras', 'Compras hechas'], ['flujo-de-caja', 'Flujo de caja']] },
      'cobros-dinero': {
        titulo: 'Cómo se usan las cajas y su dinero',
        frases: ['Le dice cuánto tiene ahora en cada caja, en Yape y en el banco.',
          'Al empezar el día toque «Abrir la caja», y al terminar, «Cerrar la caja» para contar.',
          'Quien cuenta su caja sin ver lo esperado la abre y la cierra, pero no ve cuánto hay.'],
        video: 'Cómo abrir la caja, anotar un gasto y cerrar el día contando billete por billete.',
        ver: [['reportes-dia', 'El día, caja por caja'], ['ajustes-dinero', 'Medios de cobro'], ['flujo-de-caja', 'Flujo de caja']] },
      'dia-': {
        titulo: 'Cómo se usa el día de una sede',
        frases: ['Le dice cuánto debía haber en cada caja de la sede, cuánto se contó y la diferencia.',
          'Elija «Hoy», «Ayer» o «Antes de ayer» y revise las cajas con diferencia y sus notas.',
          'Cuando todas las cajas cierran, quien puede autorizar toca «Dar el día por revisado».'],
        video: 'Cómo revisar las cajas de una sede al final del día y darlo por revisado.',
        ver: [['cobros-dinero', 'Cajas y su dinero'], ['reportes-dia', 'El día, caja por caja'], ['ajustes-reglas', 'Reglas de su tienda']] },
      'gastos': {
        titulo: 'Cómo se usan los gastos',
        frases: ['Le dice en qué se le va la plata este mes, cuánto es fijo y cuánto del día a día.',
          'Toque «Anotar un gasto» y diga cuánto gastó, en qué y de dónde salió la plata.',
          'Le avisamos antes de que venza un gasto fijo: al pagarlo, toque «Ya lo pagué» y queda anotado.'],
        video: 'Cómo anotar el taxi que pagó con la caja, pagar el alquiler y ver en qué se fue la plata del mes.',
        ver: [['flujo-de-caja', 'Flujo de caja'], ['cobros', 'Le deben'], ['bancos', 'Bancos y conciliación']] },
      'flujo-de-caja': {
        titulo: 'Cómo se usa el flujo de caja',
        frases: ['Le dice si le va a alcanzar la plata en las próximas semanas y cuál se le aprieta.',
          'En «Semana a semana», toque la semana marcada para ver qué entra y qué sale en ella.',
          'Elija «Solo lo seguro» para ver cómo le va sin contar las ventas que todavía no hace.'],
        video: 'Cómo ver la semana que se le aprieta, cobrar antes lo vencido y fijar su colchón.',
        ver: [['gastos', 'Gastos'], ['pagos-proveedores', 'Usted debe'], ['cobros', 'Le deben']] },
      'bancos': {
        titulo: 'Cómo se usan sus bancos',
        frases: ['Le dice si lo que muestran su banco y su Yape cuadra con lo que anotó, y hasta qué día.',
          'Toque «Conciliar» en una cuenta, suba el extracto de su banco y toque «Emparejar».',
          'Lo hace quien tiene el permiso «Pagar a un proveedor»; los demás pueden mirar sin cambiar nada.'],
        video: 'Cómo subir el extracto del mes, ver lo que cuadró solo y resolver lo que falta.',
        ver: [['cobros', 'Le deben'], ['gastos', 'Gastos'], ['ajustes-dinero', 'Medios de cobro y su dinero']] },
      'conciliacion-': {
        titulo: 'Cómo se usa el cuadre con su banco',
        frases: ['Le muestra lado a lado lo que dice su banco y lo que anotó, y qué falta para que cuadren.',
          'Empiece por «Lo que falta»: cada movimiento trae su motivo probable y qué hacer con él.',
          'Lo que su banco todavía no muestra, márquelo con «Dejar pendiente»: pasa a la próxima conciliación.'],
        video: 'Cómo resolver lo que no cuadra, anotar lo que le cobró el banco y cerrar la conciliación.',
        ver: [['bancos', 'Bancos y conciliación'], ['gastos', 'Gastos'], ['cobros', 'Le deben']] },
      /* ---------- Reportes ---------- */
      'reportes': {
        titulo: 'Cómo se usan los reportes de ventas',
        frases: ['Le dice cuánto vendió y ganó, qué prenda le deja más, quién vendió y cómo le pagaron.',
          'Elija cuántos días quiere ver y la sede, y en el gráfico toque «Vendió» o «Ganó».',
          'Si le sale «La ganancia está incompleta», toque «Completar el costo» de esas prendas.'],
        video: 'Cómo comparar con la semana anterior, ver qué prenda le deja más y descargar el mes para su contador.',
        ver: [['reportes-dia', 'El día, caja por caja'], ['reportes-inventario', 'Inventario'], ['metas', 'Metas de venta']] },
      'reportes-dia': {
        titulo: 'Cómo se usa el día, caja por caja',
        frases: ['Le dice qué se vendió y qué se cobró por cada medio, sede por sede, y cómo quedó la caja.',
          'Elija «Hoy», «Ayer» o «Anteayer» y revise al final «Lo que quedó pendiente».',
          'En «Compare con su aplicativo» vea cada Yape, Plin o transferencia con su número de operación.'],
        video: 'Cómo revisar el día al cerrar y comparar cada Yape con su aplicativo.',
        ver: [['cobros-dinero', 'Cajas y su dinero'], ['ventas', 'Ventas hechas'], ['reportes', 'Ventas y ganancia']] },
      'reportes-inventario': {
        titulo: 'Cómo se usa el reporte de inventario',
        frases: ['Le dice cuánto vale la mercadería que tiene y qué prendas no se mueven hace días.',
          'Empiece por «Lo que no se mueve»: póngalo en oferta o páselo a la sede donde sí se vende.',
          'En «Movimientos», elija un producto y vea cada prenda que entró y salió, y por qué.'],
        video: 'Cómo encontrar lo que no se vende, ver qué se acabó y pedirlo de nuevo a tiempo.',
        ver: [['reposicion', 'Reposición'], ['promociones', 'Promociones'], ['traslados', 'Traslados']] },
      'reportes-compras': {
        titulo: 'Cómo se usa el reporte de compras',
        frases: ['Le dice cuánto compró y a qué proveedores, empezando por el que más pesa.',
          'Elija «Este mes» y la sede para ver cuánto lleva comprado y a quién.',
          'Quien ve costo y ganancia tiene «Costos que subieron»: qué prenda le cuesta más que antes.'],
        video: 'Cómo ver a quién le compra más, qué costo le subió y qué pagos vencen primero.',
        ver: [['compras', 'Compras hechas'], ['pagos-proveedores', 'Usted debe'], ['proveedores', 'Proveedores']] },
      'reportes-clientes': {
        titulo: 'Cómo se usa el reporte de clientes',
        frases: ['Le dice quién le compra más, quién es nuevo y quién dejó de venir.',
          'Revise «Dejaron de venir» y toque «Escribirle» para invitarlo a volver por WhatsApp.',
          'Solo se le escribe a quien aceptó recibir novedades: ese permiso se anota en su ficha.'],
        video: 'Cómo ver quién dejó de venir y escribirle por WhatsApp con el mensaje listo.',
        get ver() { return [['clientes', 'Clientes'], ['campanas', 'Campañas'], ['puntos', conSellos() ? 'Tarjeta de sellos' : 'Programa de puntos']]; } },
      'metas': {
        titulo: 'Cómo se usan las metas de venta',
        frases: ['Le dice cuánto lleva vendido este mes y si, a este ritmo, llega a lo que se propuso.',
          'Toque «Poner meta» en una sede o en un vendedor; si ya la tiene, toque «Cambiar meta».',
          'Las pone quien tiene el permiso «Crear sedes, cajas, roles e integrantes»; los demás ven su avance.'],
        video: 'Cómo poner la meta del mes a cada sede y a cada vendedor, y ver quién va por debajo.',
        ver: [['comisiones', 'Comisiones'], ['reportes', 'Ventas y ganancia'], ['equipo', 'Su equipo']] },
      'comisiones': {
        titulo: 'Cómo se usan las comisiones',
        frases: ['Le dice cuánto le toca a cada vendedor en el periodo y cuánto falta pagarle.',
          'Elija el periodo y toque «Pagar» cuando le entregue a alguien su comisión.',
          'Quien no tiene el permiso de ver las comisiones de todos ve solo las suyas, venta por venta.'],
        video: 'Cómo pagar la comisión de un vendedor y cambiar su porcentaje en «Cómo se calcula».',
        ver: [['reportes', 'Ventas y ganancia'], ['metas', 'Metas de venta'], ['ajustes-reglas', 'Reglas de su tienda']] },
      'reportes-asientos': {
        titulo: 'Cómo se usa lo de su contador',
        frases: ['Le muestra cómo queda cada venta, cobro y gasto del día en la contabilidad.',
          'Revise que el cuadre diga «Cuadra» y toque «Exportar» para bajar el día en una hoja de cálculo.',
          'Nada se borra: si una venta se anula o se devuelve, aparece otra línea que la revierte.'],
        video: 'Cómo revisar lo del día para su contador y bajarlo en una hoja de cálculo.',
        ver: [['reportes', 'Ventas y ganancia'], ['reportes-dia', 'El día, caja por caja'], ['comprobantes', 'Comprobantes']] },
      /* ---------- Personal ---------- */
      'equipo': {
        titulo: 'Cómo se usa la lista de su equipo',
        frases: ['Le dice quién entra a su negocio, con qué rol, en qué sedes y cuándo entró por última vez.',
          'Toque «Invitar a una persona», escriba su correo y elija su rol y sus sedes.',
          'Si alguien se ausenta unos días, use «Suspender el acceso» en su «…»: lo reactiva con un toque.'],
        video: 'Cómo invitar a una persona, elegir su rol y darle de baja cuando deja de trabajar.',
        ver: [['roles', 'Roles y permisos'], ['consultas', 'Quién vio qué'], ['personal', 'Trabajadores']] },
      'persona-': {
        titulo: 'Cómo se usa la ficha de una persona de su equipo',
        frases: ['Le dice qué rol tiene esta persona, dónde trabaja, lo último que hizo y dónde tiene abierta su sesión.',
          'Para cambiar lo que puede hacer, toque «Cambiar rol o sedes»: le pedirá el código de su correo.',
          'Si perdió su celular, «Cerrar todas sus sesiones» la saca de todos sus aparatos.'],
        // Sin PIN en la caja (EX-27), la ficha no trae «PIN de caja» y el video no lo nombra
        get video() {
          return C.conPin('vende') || C.conPin('autoriza') ? 'Cómo cambiar el rol de una persona, desbloquear su PIN de caja y cerrar sus sesiones.'
            : 'Cómo cambiar el rol de una persona y cerrar sus sesiones.';
        },
        ver: [['equipo', 'Su equipo'], ['roles', 'Roles y permisos'], ['consultas', 'Quién vio qué']] },
      // «Crear un rol» viene con los roles a medida (D.funcionRoles, equipo.js): sin ellos no se nombra
      'roles': {
        titulo: 'Cómo se usan los roles y permisos',
        get frases() {
          return ['Le muestra qué puede hacer cada rol, lado a lado, y cuántas personas tiene cada uno.',
            'Toque o pase el cursor por el nombre de un permiso para leer qué significa.',
            traeFuncion(D.funcionRoles) ? 'Con «Crear un rol» arma uno a su medida: empieza igual que otro rol y marca lo que puede hacer.'
              : 'Para que alguien pueda hacer más o menos, cámbiele el rol en «Su equipo», con «Cambiar rol o sedes».'];
        },
        get video() {
          return traeFuncion(D.funcionRoles) ? 'Cómo comparar lo que puede hacer cada rol y crear uno a su medida.'
            : 'Cómo comparar lo que puede hacer cada rol y leer qué significa cada permiso.';
        },
        ver: [['equipo', 'Su equipo'], ['consultas', 'Quién vio qué'], ['soporte', 'Soporte de Coddvisor']] },
      'consultas': {
        titulo: 'Cómo se usa el registro de quién vio qué',
        frases: ['Le dice quién abrió una deuda, un adelanto, una comisión o un sueldo, cuándo y desde dónde.',
          'Filtre arriba por lo que abrieron o por persona, y toque una fila para ir a ese dato.',
          'Si un aviso es parte del trabajo de esa persona, toque «Ya lo revisé» y queda anotado.'],
        video: 'Cómo revisar lo que abrió una persona y dar por revisado un aviso.',
        ver: [['equipo', 'Su equipo'], ['roles', 'Roles y permisos'], ['cobros', 'Le deben']] },
      'soporte': {
        titulo: 'Cómo se usa el acceso de soporte',
        frases: ['Le dice si alguien de nuestro equipo pide mirar su negocio, para qué, y qué hizo mientras entró.',
          'Elija «Solo ver» o «Ver y corregir», por cuántas horas, y toque «Dar acceso».',
          'Puede quitarle la entrada cuando quiera con «Cortar el acceso ahora».'],
        video: 'Cómo responder un pedido de soporte, dar unas horas solo para ver y cortar el acceso.',
        ver: [['ayuda', 'Ayuda'], ['seguridad', 'Su cuenta y seguridad'], ['roles', 'Roles y permisos']] },
      'seguridad': {
        titulo: 'Cómo se usa la seguridad de su cuenta',
        frases: ['Le dice cómo entra a su cuenta, qué le pide un código de su correo y dónde tiene abierta su sesión.',
          'Revise dónde tiene abierta su sesión y toque «Cerrar» en el aparato que no reconozca.',
          'Cada cierto tiempo toque «Revisar ahora» para ver quién de su equipo sigue entrando.'],
        video: 'Cómo cerrar la sesión de un celular perdido y revisar quién entra a su negocio.',
        ver: [['equipo', 'Su equipo'], ['soporte', 'Soporte de Coddvisor'], ['ajustes-privacidad', 'Privacidad']] },
      'personal': {
        titulo: 'Cómo se usa la lista de trabajadores',
        frases: ['Le dice quién trabaja con usted, en qué sede, con qué contrato y qué trámite no puede esperar.',
          'Para sumar a alguien toque «Agregar trabajador»: el sistema le guía paso a paso.',
          'Antes de contratar, «¿Cuánto cuesta contratar?» le dice lo que cuesta de verdad un sueldo en cada régimen.'],
        video: 'Cómo agregar a un trabajador, registrarlo en el T-Registro y renovar un contrato que vence.',
        ver: [['asistencia', 'Asistencia'], ['contratos', 'Contratos'], ['planilla', 'Planilla']] },
      'trabajador-nuevo': {
        titulo: 'Cómo se usa el alta de un trabajador',
        frases: ['Le lleva paso a paso para sumar a alguien: quién es, su puesto, su contrato y su sueldo.',
          'Empiece por su DNI y su nombre, como figuran en su documento, y toque «Siguiente».',
          'El sistema le propone el contrato y el régimen, y al final le dice lo que falta hacer, como el T-Registro.'],
        video: 'Cómo agregar a un trabajador paso a paso, con su contrato, su sueldo y su pensión.',
        ver: [['personal', 'Trabajadores'], ['contratos', 'Contratos'], ['equipo', 'Su equipo']] },
      'trabajador-': {
        titulo: 'Cómo se usa la ficha de un trabajador',
        frases: ['Le muestra el contrato, el sueldo, los papeles y la historia laboral de una persona.',
          'Resuelva primero lo que falta: por ejemplo, toque «Ya lo registré» cuando lo inscriba en el T-Registro.',
          'Con el permiso de llevar los datos del personal, cambie sueldo, puesto o contrato en «…»: queda en su historial.'],
        video: 'Cómo adjuntar el contrato firmado, cambiar un sueldo y renovar un contrato que vence.',
        ver: [['personal', 'Trabajadores'], ['asistencia', 'Asistencia'], ['vacaciones', 'Vacaciones y permisos']] },
      // Cambia con la regla «Pedir el PIN para marcar asistencia» (EX-27): sin PIN, tocar el nombre basta
      'asistencia': {
        titulo: 'Cómo se usa la asistencia',
        get frases() {
          return ['Le dice quién llegó hoy, quién llegó tarde, quién falta y qué marca hay que corregir.',
            'Deje abierto «Marcar en la tienda» en el mostrador: cada persona toca su nombre' + (C.conPin('asistencia') ? ' y escribe su PIN.' : ', y queda marcada con la hora.'),
            'Una marca olvidada se corrige en «Correcciones»: lo hace quien tiene el permiso de corregir la asistencia.'];
        },
        get video() { return 'Cómo marcar la entrada' + (C.conPin('asistencia') ? ' con el PIN' : '') + ', corregir una salida olvidada y descargar el mes.'; },
        ver: [['horarios', 'Horarios'], ['vacaciones', 'Vacaciones y permisos'], ['planilla', 'Planilla']] },
      'horarios': {
        titulo: 'Cómo se usan los horarios',
        frases: ['Le muestra quién trabaja cada día de la semana, en qué turno y cuántas horas suma.',
          'Toque «Copiar la semana pasada» y cambie solo lo que haga falta: toque un día y elija su turno.',
          'Con el permiso de armar los horarios, «Avisar el horario por WhatsApp» le manda a cada uno su semana.'],
        video: 'Cómo armar la semana copiando la anterior, cambiar un turno y avisarle a su gente.',
        ver: [['asistencia', 'Asistencia'], ['vacaciones', 'Vacaciones y permisos'], ['personal', 'Trabajadores']] },
      'vacaciones': {
        titulo: 'Cómo se usan las vacaciones y permisos',
        frases: ['Le dice qué días pidió su gente, cuántos le quedan a cada quien y quién estará fuera.',
          'Empiece por «Pedidos»: cada uno trae su motivo y usted toca «Aprobar» o «Rechazar».',
          'Aprueba quien tiene el permiso de aprobar vacaciones y permisos; los demás piden con «Pedir días».'],
        video: 'Cómo aprobar unas vacaciones, registrar un descanso médico y ver quién estará fuera.',
        ver: [['horarios', 'Horarios'], ['asistencia', 'Asistencia'], ['personal', 'Trabajadores']] },
      'adelantos': {
        titulo: 'Cómo se usan los adelantos y préstamos',
        // La planilla se nombra si su plan la trae
        get frases() {
          return ['Le dice cuánto le dio a su gente a cuenta del sueldo y cuánto le deben todavía.',
            'Toque «Dar un adelanto de sueldo» y elija a quién: le decimos hasta cuánto le puede dar.',
            traePantalla('planilla') ? 'No lo anote en la planilla: los adelantos y las cuotas de los préstamos se descuentan solos.'
              : 'Los adelantos y las cuotas de los préstamos se descuentan solos en el pago del mes que corresponde.'];
        },
        video: 'Cómo dar un adelanto de sueldo, prestar en cuotas y ver lo que se descuenta cada mes.',
        ver: [['planilla', 'Planilla'], ['personal', 'Trabajadores'], ['contratos', 'Contratos']] },
      'contratos': {
        titulo: 'Cómo se usan los contratos',
        frases: ['Le dice quién de su gente tiene su papel firmado y al día, a quién le falta y cuál vence pronto.',
          'Toque «Por vencer» o «Sin firmar» para ver primero lo urgente, y abra a la persona para resolverlo.',
          'Si un dato está mal, cámbielo en la ficha del trabajador: mientras no lo firmen, se actualiza solo.'],
        video: 'Cómo encontrar los contratos sin firmar o por vencer y ponerlos al día.',
        ver: [['personal', 'Trabajadores'], ['planilla', 'Planilla'], ['adelantos', 'Adelantos y préstamos']] },
      'contrato-': {
        titulo: 'Cómo se usa el contrato de un trabajador',
        frases: ['Le muestra el papel de esta persona: si está firmado, hasta cuándo vale y lo que pide la ley.',
          'Si falta, toque «Armar el contrato»; imprímalo, fírmenlo los dos y toque «Marcar como firmado».',
          'Antes de que venza, toque «Renovar»: el contrato de hoy queda guardado en «Contratos anteriores».'],
        video: 'Cómo armar el contrato, subir la foto del papel firmado y renovarlo a tiempo.',
        ver: [['contratos', 'Contratos'], ['personal', 'Trabajadores'], ['planilla', 'Planilla']] },
      'planilla': {
        titulo: 'Cómo se usa la planilla',
        frases: ['Le dice cuánto recibe su gente este mes, cuánto le cuesta a usted y qué pago o declaración vence pronto.',
          'Empiece por «Lo que no puede esperar»: cada aviso lleva a lo que toca pagar o declarar.',
          'En «Calendario» marque «Ya lo hice» cuando declare o pague fuera del sistema, como la PLAME.'],
        video: 'Cómo revisar el mes, cerrar la planilla, pagar a su gente y entregar las boletas.',
        ver: [['asistencia', 'Asistencia'], ['adelantos', 'Adelantos y préstamos'], ['personal', 'Trabajadores']] },
      'planilla-': {
        titulo: 'Cómo se usa la planilla de un mes',
        frases: ['Le muestra lo que recibe cada persona en el mes, línea por línea, y los pasos que faltan.',
          'Siga «Los pasos del mes» en orden: revise, cierre la planilla, pague y entregue las boletas.',
          'Un mes cerrado ya no cambia: lo que haya que corregir va con «Anotar un ajuste» al mes siguiente.'],
        video: 'Cómo revisar el detalle de cada persona, cerrar el mes y pagar desde su caja o su banco.',
        ver: [['planilla', 'Planilla'], ['asistencia', 'Asistencia'], ['adelantos', 'Adelantos y préstamos']] },
      'boleta-pago-': {
        titulo: 'Cómo se usa una boleta de pago',
        frases: ['Le muestra lo que ganó una persona en el mes, lo que se le descontó y lo que aportó el negocio.',
          'Entréguela con «Enviar por WhatsApp», o con «Imprimir» si prefiere que firme una copia.',
          'Al abrirla, la persona toca «Recibí mi boleta»: ese acuse es su constancia de que la entregó.'],
        video: 'Cómo enviar una boleta por WhatsApp y ver si su trabajador confirmó que la recibió.',
        ver: [['planilla', 'Planilla'], ['personal', 'Trabajadores']] },
      /* ---------- Control ---------- */
      'aprobaciones': {
        titulo: 'Cómo se usan las aprobaciones',
        frases: ['Le dice qué compras, gastos y ajustes de stock grandes esperan su visto bueno.',
          'Revise cada solicitud y toque «Aprobar» o «Rechazar»: quien la pidió se entera al momento.',
          'En «Reglas» prende lo que debe pedir visto bueno, desde cuánto y quién lo da.'],
        video: 'Cómo aprobar desde su celular una compra grande que le pide su encargado.',
        ver: [['ajustes-reglas', 'Reglas de su tienda'], ['bitacora', 'Historial de cambios'], ['stock-ajustes', 'Ajustes de stock']] },
      'bitacora': {
        titulo: 'Cómo se usa el historial de cambios',
        frases: ['Le dice quién cambió un precio, un stock, una caja o un permiso, cuándo y desde qué aparato.',
          'Toque «Delicados» para ver primero lo que conviene revisar, como un precio que bajó mucho.',
          'Busque por persona, tema o fechas, y toque el enlace de cada cambio para ir a donde pasó.'],
        video: 'Cómo encontrar quién cambió un precio y revisar los cambios delicados de la semana.',
        ver: [['aprobaciones', 'Aprobaciones'], ['equipo', 'Su equipo'], ['ajustes-reglas', 'Reglas de su tienda']] },
      'reclamos': {
        titulo: 'Cómo se usa el Libro de Reclamaciones',
        frases: ['Le dice qué reclamos y quejas de sus clientes esperan respuesta y cuánto le queda para cada uno.',
          'Empiece por «Por responder»: abra el que vence primero y respóndalo desde ahí.',
          'Toque «Imprimir el aviso» y péguelo en su mostrador: su cliente lee el código QR y llena la hoja.'],
        video: 'Cómo imprimir el aviso con el código QR y responder un reclamo a tiempo.',
        ver: [['ventas', 'Ventas hechas'], ['clientes', 'Clientes'], ['vencimientos', 'Vencimientos']] },
      'reclamo-': {
        titulo: 'Cómo se usa un reclamo',
        frases: ['Le muestra qué pasó, qué pide su cliente, hasta cuándo tiene para responder y quién lo leyó.',
          'Toque «Responder», cuente qué revisó, elija qué le ofrece y por dónde se lo envía.',
          'Una respuesta enviada no se cambia: si ofrece algo más, toque «Agregar otra respuesta».'],
        video: 'Cómo leer un reclamo, ofrecer un cambio o una devolución y enviar su respuesta por WhatsApp.',
        ver: [['reclamos', 'Libro de Reclamaciones'], ['ventas', 'Ventas hechas'], ['clientes', 'Clientes']] },
      'vencimientos': {
        titulo: 'Cómo se usan los vencimientos del negocio',
        frases: ['Le dice qué papel de su negocio está por vencer, como la licencia o el certificado de Defensa Civil.',
          'Toque «Agregar un vencimiento» y diga qué papel es, de qué sede, cuándo vence y a quién le avisa.',
          'Cuando lo renueve, toque «Ya lo renové» y ponga la fecha nueva: la anterior queda en su historial.'],
        video: 'Cómo anotar su licencia de funcionamiento y renovarla cuando le llega el aviso.',
        ver: [['inicio', 'Inicio'], ['reclamos', 'Libro de Reclamaciones'], ['ajustes-sedes', 'Sedes y cajas']] },
      /* ---------- Ajustes y ayuda ---------- */
      'ajustes': {
        titulo: 'Cómo se usan los ajustes',
        frases: ['Le dice cómo está cada cosa de su negocio: su plan, sus sedes, sus cobros y sus reglas.',
          'Toque la tarjeta de lo que quiere cambiar, como «Reglas de su tienda».',
          'Abajo, en «Últimos cambios», ve quién cambió qué y cuándo.'],
        video: 'Cómo recorrer los ajustes la primera vez y dejar su negocio listo para vender.',
        ver: [['ajustes-reglas', 'Reglas de su tienda'], ['ajustes-plan', 'Su plan'], ['seguridad', 'Su cuenta y seguridad']] },
      'ajustes-negocio': {
        titulo: 'Cómo se usan los datos de su negocio',
        frases: ['Le dice con qué nombre, RUC y celular salen sus comprobantes, y en qué régimen está.',
          'Corrija el nombre o el celular y toque «Guardar cambios»: sus próximos comprobantes ya salen así.',
          'Para pasar a otro régimen, toque «Cambiar de régimen» y diga desde qué fecha rige.'],
        video: 'Cómo cambiar de régimen con su fecha y ver lo que no cabe en el nuevo.',
        ver: [['ajustes-comprobantes', 'Series de comprobantes'], ['ajustes-plan', 'Su plan'], ['ajustes-sedes', 'Sedes y cajas']] },
      'ajustes-plan': {
        titulo: 'Cómo se usa su plan',
        frases: ['Le dice cuánto paga, cuándo le cobran, qué incluye y cuánto usa de cada cupo.',
          'Mire «Cuánto usa» y, si le queda chico, toque «Cambiar de plan».',
          'Si pasa un cupo, nada se corta y le avisamos el mismo día.'],
        video: 'Cómo ver lo que usa, sumar un extra y descargar la factura de su pago.',
        ver: [['ajustes-plan-cambiar', 'Cambiar de plan'], ['ajustes-modulos', 'Módulos'], ['ajustes-sedes', 'Sedes y cajas']] },
      'ajustes-plan-cambiar': {
        titulo: 'Cómo se usan los planes',
        frases: ['Le muestra qué trae cada plan, cuánto cuesta y qué soporte le damos.',
          'Elija «Pago mensual» o «Pago anual», y toque el botón «Pasar a» del plan que quiere.',
          'Si baja de plan, nada se borra: lo que use de más sigue funcionando y le avisamos.'],
        video: 'Cómo comparar los planes, probar uno gratis y pasar al que necesita.',
        ver: [['ajustes-plan', 'Su plan'], ['ajustes-modulos', 'Módulos']] },
      /* «Módulos» lista solo lo que trae el plan de hoy y no habla de otros planes. «Dejar solo lo básico»
         sale si su plan suma algo a lo básico (C.modulosDelPlan, ajustes.js): la ayuda lo nombra solo entonces */
      'ajustes-modulos': {
        titulo: 'Cómo se usan los módulos',
        get frases() {
          var suma = !C.modulosDelPlan || C.modulosDelPlan().some(function (m) { return !m.base; });
          return ['Le dice qué partes del sistema tiene prendidas en su menú y cuáles apagó.',
            'Apague lo que no usa con su interruptor: sale del menú y lo que ya anotó sigue guardado.',
            suma ? '«Dejar solo lo básico» deja el menú corto en un toque, y «Prender todo» lo devuelve.'
              : '«Prender todo» vuelve a poner en su menú lo que apagó.'];
        },
        video: 'Cómo apagar lo que no usa, dejar el menú corto y prenderlo de nuevo sin perder nada.',
        ver: [['ajustes-plan', 'Su plan']] },
      'ajustes-sedes': {
        titulo: 'Cómo se usan las sedes y cajas',
        frases: ['Le dice dónde vende, cuántas cajas tiene cada sede y en qué aparato está cada una.',
          'Toque «Agregar una sede», o dentro de una sede, «Agregar una caja» para vender a la vez.',
          'Si pierden el aparato de una caja, toque «Marcar como perdido» y nadie más vende con él.'],
        video: 'Cómo agregar una caja, conectar su aparato y bloquear uno que se perdió.',
        ver: [['equipo', 'Su equipo'], ['ajustes-tiquetera', 'Tiquetera'], ['ajustes-plan', 'Su plan']] },
      'ajustes-comprobantes': {
        titulo: 'Cómo se usan las series de comprobantes',
        frases: ['Le dice con qué serie sale cada boleta y factura, cuál es el próximo número y si se envían a SUNAT.',
          'Toque «Agregar una serie» para que una sede lleve su propia numeración.',
          'Un comprobante entregado no se borra: si se equivocó, abra la venta y elija «Anular la venta».'],
        video: 'Cómo agregar una serie para una sede y ver con qué número empieza.',
        ver: [['comprobantes', 'Comprobantes'], ['ajustes-negocio', 'Su negocio'], ['ajustes-tiquetera', 'Tiquetera']] },
      'ajustes-tiquetera': {
        titulo: 'Cómo se usa la tiquetera',
        frases: ['Le dice qué impresora de tickets tiene cada caja, con qué papel y si abre el cajón.',
          'Elija la caja arriba y toque «Imprimir una prueba»; si no tiene tiquetera, «Buscar tiquetera».',
          'En el celular se conecta desde la app de Coddvisor: desde el navegador del celular no imprime.'],
        video: 'Cómo conectar la tiquetera de una caja, elegir el ancho del papel e imprimir una prueba.',
        ver: [['ajustes-sedes', 'Sedes y cajas'], ['venta-nueva', 'Punto de venta'], ['ajustes-comprobantes', 'Series de comprobantes']] },
      'ajustes-dinero': {
        titulo: 'Cómo se usan los medios de cobro',
        frases: ['Le dice con qué le pagan sus clientes, adónde entra ese dinero y cuánto hay hoy en cada lugar.',
          'Elija en «Entra a» adónde va lo que cobra con cada medio, o toque «Agregar un medio de cobro».',
          'Si ya no cobra con uno, desactívelo: deja de salir al cobrar y lo cobrado queda igual.'],
        video: 'Cómo agregar un medio de cobro, decir adónde entra su dinero y anotar la comisión de la tarjeta.',
        ver: [['cobros-dinero', 'Cajas y su dinero'], ['ajustes-sedes', 'Sedes y cajas'], ['reportes-dia', 'El día, caja por caja']] },
      'ajustes-reglas': {
        titulo: 'Cómo se usan las reglas de su tienda',
        frases: ['Le dice cómo trabaja su tienda: sus topes, sus plazos y lo que pide autorización, que viene apagado.',
          'Toque «Cambiar» en la que quiere ajustar: vale desde ahora y lo que ya pasó no se toca.',
          'Si se arrepiente, abra «Cambiar» otra vez y toque «Volver al de fábrica».'],
        video: 'Cómo cambiar el tope de descuento del vendedor y ver desde cuándo vale.',
        ver: [['aprobaciones', 'Aprobaciones'], ['roles', 'Roles y permisos'], ['ajustes-avisos', 'Avisos y mensajes']] },
      'ajustes-avisos': {
        titulo: 'Cómo se usan los avisos y mensajes',
        frases: ['Le dice cuándo le avisamos de poco stock, qué sale en Inicio y qué dice su mensaje de cobro.',
          'En «Poco stock», ponga con cuántas prendas de una talla y color quiere que le avisemos.',
          'En el mensaje, toque «Nombre del cliente» o «Lo que debe» y se llenan solos para cada cliente.'],
        video: 'Cómo cambiar el mensaje para recordar un cobro y ver cómo lo lee su cliente.',
        ver: [['inicio', 'Inicio'], ['cobros', 'Lo que le deben'], ['productos', 'Catálogo']] },
      'ajustes-datos': {
        titulo: 'Cómo se usa la descarga de sus datos',
        frases: ['Le dice qué trae el archivo de todo su negocio: ventas, cobros, stock, caja, clientes y proveedores.',
          'Toque «Preparar el archivo», escriba el código que le llega a su correo y luego «Descargar».',
          'Lo descarga quien tiene el permiso «Exportar todo», en cualquier plan y sin pagar nada.'],
        video: 'Cómo preparar el archivo con todo su negocio y abrirlo en una hoja de cálculo.',
        ver: [['ajustes-privacidad', 'Privacidad'], ['reportes', 'Ventas y ganancia']] },
      'ajustes-privacidad': {
        titulo: 'Cómo se usa la página de privacidad',
        frases: ['Le dice qué guardamos de usted y de su negocio, para qué lo usamos y quién más lo ve.',
          'Empiece por «En corto», que le dice lo más importante en pocas líneas.',
          'Para que borremos su cuenta, toque «Pedirlo»: lo que hizo en un negocio queda en ese negocio.'],
        video: 'Cómo llevarse los datos de su negocio y pedir que borremos su cuenta.',
        ver: [['ajustes-datos', 'Sus datos'], ['seguridad', 'Su cuenta y seguridad'], ['soporte', 'Soporte de Coddvisor']] },
      'ajustes-campos': {
        titulo: 'Cómo se usan los campos a su medida',
        frases: ['Le muestra los datos suyos que se anotan en cada ficha, además de los que ya trae.',
          'Elija la ficha arriba y toque «Agregar un campo»: póngale nombre y diga qué se anota.',
          'Si ya no lo usa, apáguelo: lo que ya escribió se conserva y lo puede prender otra vez.'],
        video: 'Cómo agregar un campo a la ficha del producto y ver dónde más sale.',
        ver: [['atributos', 'Atributos'], ['ajustes-plantillas', 'Sus documentos'], ['productos', 'Catálogo']] },
      'ajustes-plantillas': {
        titulo: 'Cómo se usan sus documentos',
        frases: ['Le muestra cómo sale cada papel que entrega: el ticket, la boleta en hoja, la guía y más.',
          'Empiece por «Subir su logo» y elija su color: salen en todos sus papeles.',
          'Toque un papel para elegir qué lleva; lo que pide SUNAT no se puede quitar.'],
        video: 'Cómo subir su logo, elegir su color y cambiar el pie de su ticket.',
        ver: [['ajustes-campos', 'Campos a su medida'], ['ajustes-tiquetera', 'Tiquetera'], ['ajustes-negocio', 'Su negocio']] },
      'ajustes-plantilla-': {
        titulo: 'Cómo se usan las opciones de un documento',
        frases: ['Le muestra qué lleva este papel y cómo queda, con datos de ejemplo.',
          'Prenda o apague lo de «En este documento» y «Al pie», y mire cómo cambia la vista previa.',
          'Con varias sedes, elija una arriba y el cambio vale solo para esa sede.'],
        video: 'Cómo poner su logo en la cotización, cambiar su pie e imprimir una prueba.',
        ver: [['ajustes-plantillas', 'Sus documentos'], ['ajustes-tiquetera', 'Tiquetera'], ['cotizaciones', 'Cotizaciones']] },
      'automatizaciones': {
        titulo: 'Cómo se usan las automatizaciones',
        frases: ['Le dice qué avisos salen solos, a quién le llegan y cuántos mandaron esta semana.',
          'Prenda las que le sirvan y toque «Ver y cambiar» para elegir cuándo y a quién avisan.',
          'Con «Pausar todas» detiene todo un momento, sin apagar ninguna.'],
        video: 'Cómo prender el recordatorio de cobro y armar un aviso propio para su equipo.',
        ver: [['integraciones', 'Integraciones'], ['ajustes-avisos', 'Avisos y mensajes'], ['ajustes', 'Ajustes']] },
      'automatizacion-': {
        titulo: 'Cómo se usa una automatización',
        frases: ['Le dice qué hace sola, cuándo corre, a quién le llega y qué hizo los últimos días.',
          'Cambie el día, la hora o a quién avisa, y toque «Guardar cambios».',
          'Con «Probar ahora» ve a quién le tocaría hoy y cómo le llega el mensaje.'],
        video: 'Cómo cambiar el recordatorio de cobro, probarlo y ver a quién le llegó.',
        ver: [['automatizaciones', 'Automatizaciones'], ['ajustes-avisos', 'Avisos y mensajes'], ['inicio', 'Inicio']] },
      'integraciones': {
        titulo: 'Cómo se usan las integraciones',
        frases: ['Le dice qué datos salen de su negocio, hacia dónde y cuándo salieron por última vez.',
          'Empiece por «Su contador»: ponga su correo y cada mes le llega la hoja sola.',
          'Para mandar datos a un correo nuevo le pedimos un código: así confirma que es usted.'],
        video: 'Cómo conectar a su contador y programar una hoja que le llega cada semana.',
        ver: [['automatizaciones', 'Automatizaciones'], ['bancos', 'Bancos y conciliación'], ['reportes-asientos', 'Asientos para su contador']] },
      'integracion-contador': {
        titulo: 'Cómo se usa el envío a su contador',
        frases: ['Le dice a qué correo sale cada mes la hoja de sus ventas y sus compras, y qué día.',
          'La primera vez, escriba el correo, elija qué lleva y toque «Conectar».',
          'Su contador no entra al sistema: solo recibe la hoja, lista para abrir.'],
        video: 'Cómo conectar a su contador, elegir qué lleva la hoja y enviarla al momento.',
        ver: [['integraciones', 'Integraciones'], ['reportes-asientos', 'Asientos para su contador'], ['integracion-hojas', 'Hojas de cálculo']] },
      'integracion-hojas': {
        titulo: 'Cómo se usa la descarga programada',
        frases: ['Le dice qué hojas le llegan solas a su correo, cada cuánto y cuándo salió la última.',
          'Escriba su correo, elija cada cuánto y qué lleva, y toque «Programar».',
          'Si ya no la necesita, toque «Dejar de enviar»; lo enviado sigue en «Lo que ya salió».'],
        video: 'Cómo programar una hoja semanal con sus ventas y su stock.',
        ver: [['integraciones', 'Integraciones'], ['integracion-contador', 'Su contador'], ['importar', 'Cargar desde una hoja de cálculo']] },
      'integracion-otro-sistema': {
        titulo: 'Cómo se usa la conexión con otro sistema',
        frases: ['Le dice qué programas de afuera pueden entrar a su negocio y qué avisos les manda.',
          'Toque «Crear una llave», diga para qué sistema es y si solo lee o también escribe.',
          'La llave se ve una sola vez; si la pierde o ya no confía, toque «Revocar».'],
        video: 'Cómo crear una llave de solo lectura y avisarle a otro sistema de cada venta.',
        ver: [['integraciones', 'Integraciones'], ['seguridad', 'Su cuenta y seguridad'], ['bitacora', 'Historial de cambios']] },
      // Los medios que lee el celular son datos (Yape, Plin u otros): la ayuda no los nombra
      'integracion-celular': {
        titulo: 'Cómo se usan los avisos de pago en su celular',
        frases: ['Le dice qué pagos llegaron hoy al celular del negocio y cuáles todavía no tienen su venta.',
          'Si un pago llegó suelto, toque «Unir a una venta» o, si no era de una venta, «No es una venta».',
          'En «Cómo está» vea si el celular tiene señal: sin ella, la caja no se entera de los pagos.'],
        video: 'Cómo conectar el celular del negocio y unir a su venta un pago que llegó suelto.',
        ver: [['integraciones', 'Integraciones'], ['venta-nueva', 'Punto de venta'], ['ventas', 'Ventas hechas']] },
      'ayuda': {
        titulo: 'Cómo se usa la ayuda',
        frases: ['Aquí ve las respuestas a lo que más nos preguntan, con un enlace a cada pantalla.',
          'Escriba en el buscador una palabra como «caja», «talla» o «crédito».',
          'Si no encuentra la respuesta, toque «Escribir por WhatsApp» y le responde una persona.'],
        video: 'Cómo buscar una respuesta, ir a esa pantalla con «Ir ahí» y escribirnos si se trabó.',
        ver: [['novedades', 'Novedades del sistema'], ['soporte', 'Soporte de Coddvisor']] },
      'novedades': {
        titulo: 'Cómo se usan las novedades',
        frases: ['Le dice qué se sumó al sistema cada mes, empezando por lo último.',
          'Toque una novedad para ir directo a su pantalla y probarla.',
          'En «Lo que viene», toque «Me interesa» en lo que le serviría: así sabemos qué hacer primero.'],
        video: 'Cómo revisar lo nuevo del mes y probarlo en su pantalla.',
        ver: [['ayuda', 'Ayuda'], ['ajustes-plan-cambiar', 'Cambiar de plan'], ['ajustes-modulos', 'Módulos']] }
    })
  });

  /* ======================== Novedades del sistema ======================== */
  /* Lo nuevo de cada mes, de lo más reciente a lo más viejo. Es de ejemplo: los meses siguen las olas
     de la maqueta (septiembre, la 2; octubre, la 3; noviembre, la 4) y diciembre trae lo de esta ronda.
     «mes»: año y mes. «resumen»: una línea que habla del mes entero. Cada novedad lleva su ícono, «t»
     (título), «d» (una frase) y adónde lleva: «ruta», su pantalla, o «accion», que la prueba ahí mismo
     con el texto de «boton». Sin ninguna de las dos, es solo texto, y no nombra nada que un plan no
     traiga. «grupo»: el subtítulo que la junta con otras dentro del mes. «funcion»: la función del plan
     que la trae (D.funcionesPlan), cuando su pantalla no lo dice sola; sin ella en el plan, no sale.
     Una novedad cuya pantalla todavía no existe en la maqueta no sale: nunca se anuncia lo que no está.
     «proximas»: lo que viene. Son propuestas que todavía no están en el sistema; «Me interesa» anota
     cuáles le servirían a la tienda. El día que una llega (LLEGO, más abajo), deja de salir ahí y sale
     en su mes la novedad que lleva su id en «de». */
  Object.assign(D, {
    novedadesSistema: {
      meses: [
        { mes: '2026-12', resumen: 'Más opciones en cada plan, un menú más ordenado y su pantalla a su gusto.', items: [
          { grupo: 'Su pantalla a su gusto', icono: 'eye', t: 'Tape los montos con un toque', d: 'Si un cliente mira su pantalla, «Ocultar montos» tapa las cifras.', accion: 'nov-montos', boton: 'Probarlo' },
          { grupo: 'Su pantalla a su gusto', icono: 'monitor', t: 'Letra más grande', d: 'Agranda la letra, los botones y los íconos solo para usted.', accion: 'nov-letra', boton: 'Elegir el tamaño' },
          { grupo: 'Su pantalla a su gusto', icono: 'help', t: 'La ayuda de cada pantalla', d: '«Cómo se usa», arriba a la derecha: tres consejos y un video de un minuto.', accion: 'nov-ayuda', boton: 'Verla aquí' },
          { grupo: 'Planes y menú', icono: 'layers', t: 'Planes por escalones', d: 'Lo básico para empezar, más opciones para crecer y todo para varias sedes. Sus datos se quedan.', ruta: 'ajustes-plan-cambiar' },
          { grupo: 'Planes y menú', icono: 'grid', t: 'Prenda y apague lo que usa', d: 'Lo que no usa sale del menú, y lo que ya anotó sigue guardado.', ruta: 'ajustes-modulos' },
          { grupo: 'Planes y menú', icono: 'menu', t: 'Un menú más ordenado', d: 'Su gente va junta en Personal; el stock y los traslados, en Inventario, y los reclamos, en Control.' },
          { grupo: 'Ventas', icono: 'qr-code', t: 'Más opciones en la caja', d: 'El QR de Yape y Plin al cobrar, la prenda de regalo y el stock de sus otras sedes.', ruta: 'venta-nueva' },
          { grupo: 'Ventas', icono: 'smartphone', t: 'Avisos de pago en su celular', d: 'Cuando llega un pago por Yape o Plin, la caja se entera sola.', ruta: 'integracion-celular', de: 'confirmar-yape' },
          { grupo: 'Ventas', icono: 'package', t: 'Ventas por entregar', d: 'Lo que ya le pagaron y su cliente recoge después, con el día en que vuelve.', ruta: 'ventas-por-entregar' },
          { grupo: 'Ventas', icono: 'sheet', t: 'Cotizaciones', d: 'Su precio por escrito para quien compra por mayor, que pasa a la caja con un toque.', ruta: 'cotizaciones' },
          { grupo: 'Ventas', icono: 'percent', t: 'Cupones, packs y certificados de regalo', d: 'Un código que su cliente dice en la caja, varias prendas por un precio y regalos que se canjean.', ruta: 'promocion-cupones', funcion: 'cupones' },
          { grupo: 'Stock y compras', icono: 'file-code', t: 'Compras desde el XML', d: 'Suba el archivo de la factura de su proveedor y la compra se llena sola.', ruta: 'compra-nueva', funcion: 'xml-compras' },
          { grupo: 'Stock y compras', icono: 'tag', t: 'Cambiar precios en lote', d: 'Suba o baje muchos precios a la vez, y vea su ganancia antes de aplicarlo.', ruta: 'precios-lote', funcion: 'precios-lote' },
          { grupo: 'Stock y compras', icono: 'barcode', t: 'Varios códigos por prenda', d: 'El código de cada proveedor en la misma prenda, y los productos repetidos, unidos.', ruta: 'productos' },
          { grupo: 'Stock y compras', icono: 'list', t: 'Movimientos de stock', d: 'Cada prenda que entra y sale, con quién la movió y por qué.', ruta: 'movimientos' },
          { grupo: 'Stock y compras', icono: 'package-check', t: 'Órdenes de compra', d: 'Su pedido por escrito al proveedor, que se recibe como compra cuando llega.', ruta: 'ordenes-compra' },
          { grupo: 'Stock y compras', icono: 'inbox', t: 'Pedidos de su equipo', d: 'Lo que su gente pide para su sede, en un solo lugar.', ruta: 'pedidos-internos' },
          { grupo: 'Stock y compras', icono: 'car', t: 'Vehículos y conductores', d: 'Anótelos una vez y elíjalos en cada guía de remisión.', ruta: 'vehiculos' },
          { grupo: 'Clientes', icono: 'calendar', t: 'Cumpleaños de sus clientes', d: 'Quién cumple hoy y esta semana, para saludarlo por WhatsApp.', ruta: 'clientes-cumple' },
          { grupo: 'Clientes', icono: 'ticket', t: 'Puntos y campañas', d: 'Premie a quien vuelve y escríbale cuando llega la nueva colección.', ruta: 'puntos' },
          { grupo: 'Clientes', icono: 'ticket', t: 'Tarjeta de sellos', d: 'Un sello por cada compra y un regalo cuando se llena la tarjeta, sin cartón.', ruta: 'puntos', de: 'sellos' },
          { grupo: 'Dinero y reportes', icono: 'banknote', t: 'Gastos y flujo de caja', d: 'Sus gastos por tipo, los fijos de cada mes y si le alcanza la plata.', ruta: 'gastos' },
          { grupo: 'Dinero y reportes', icono: 'credit-card', t: 'Bancos y conciliación', d: 'Suba el estado de cuenta de su banco y vea qué cuadra y qué falta.', ruta: 'bancos' },
          { grupo: 'Dinero y reportes', icono: 'chart', t: 'Reportes de inventario, compras y clientes', d: 'Cuánto vale su stock, a quién le compra más y qué clientes vuelven.', ruta: 'reportes-inventario' },
          { grupo: 'Dinero y reportes', icono: 'trending-up', t: 'Metas de venta', d: 'Una meta por sede y por vendedor, y cuánto falta cada día.', ruta: 'metas' },
          { grupo: 'Personal', icono: 'user', t: 'Trabajadores, asistencia y horarios', d: 'Quién trabaja con usted, a qué hora marca, sus turnos y sus vacaciones.', ruta: 'personal' },
          { grupo: 'Personal', icono: 'file-text', t: 'Contratos, adelantos y préstamos', d: 'Cada contrato renovado a tiempo, y adelantos que se descuentan solos.', ruta: 'contratos' },
          { grupo: 'Personal', icono: 'banknote', t: 'Planilla y boletas de pago', d: 'El pago de cada mes con sus descuentos, y cada boleta por WhatsApp.', ruta: 'planilla' },
          { grupo: 'Control', icono: 'circle-check', t: 'Aprobaciones a distancia', d: 'Lo que pide su visto bueno le llega al celular y lo aprueba con un toque.', ruta: 'aprobaciones' },
          { grupo: 'Control', icono: 'history', t: 'Historial de cambios', d: 'Quién cambió qué y cuándo, en todo su negocio.', ruta: 'bitacora' },
          { grupo: 'Control', icono: 'message', t: 'Libro de Reclamaciones', d: 'Su cliente reclama con un código QR y usted responde a tiempo.', ruta: 'reclamos' },
          { grupo: 'Control', icono: 'calendar-clock', t: 'Vencimientos del negocio', d: 'Le avisamos antes de que venza su licencia o su certificado de Defensa Civil.', ruta: 'vencimientos' },
          { grupo: 'A su medida', icono: 'sliders', t: 'Campos y documentos a su medida', d: 'Sus propios datos en cada ficha y su logo en cada documento.', ruta: 'ajustes-campos' },
          { grupo: 'A su medida', icono: 'refresh', t: 'Automatizaciones e integraciones', d: 'Tareas que se hacen solas y la hoja que le llega a su contador.', ruta: 'automatizaciones' }
        ] },
        { mes: '2026-11', resumen: 'Venda por WhatsApp, Instagram y su tienda en línea, y lleve lo que importa y manda a hacer.', items: [
          { icono: 'message', t: 'WhatsApp e Instagram', d: 'Comparta su catálogo y anote lo que le piden por mensaje.', ruta: 'canales' },
          { icono: 'inbox', t: 'Pedidos en una sola bandeja', d: 'Lo que le piden por mensaje y en línea, con el paso que sigue en cada uno.', ruta: 'pedidos' },
          { icono: 'store', t: 'Tienda en línea', d: 'Su catálogo en internet, con el mismo stock de su tienda.', ruta: 'tienda-en-linea' },
          { icono: 'map-pin', t: 'Ferias', d: 'Lleve mercadería, venda con su caja y vea cuánto le dejó.', ruta: 'ferias' },
          { icono: 'arrow-down-up', t: 'Traslados entre sedes', d: 'Quién envió, quién recibió y si llegó completo.', ruta: 'traslados' },
          { icono: 'shirt', t: 'Confección', d: 'Lo que manda a hacer a sus talleres y lo que le cuesta cada prenda.', ruta: 'confeccion' },
          { icono: 'box', t: 'Consignación', d: 'Lo que deja en otras tiendas y lo que otros le dejan, que se paga al venderse.', ruta: 'consignaciones' },
          { icono: 'globe', t: 'Importaciones', d: 'El costo de cada prenda puesta en su tienda, con el flete y los impuestos.', ruta: 'importacion-nueva' },
          { icono: 'banknote', t: 'Todo lo que debe, en un lugar', d: 'En «Usted debe», por vencimiento, y varias compras pagadas de una vez.', ruta: 'pagos-proveedores' }
        ] },
        { mes: '2026-10', resumen: 'Lo que pide una tienda de ropa: separar, dar vales, hacer promociones y contar su stock.', items: [
          { icono: 'hand-coins', t: 'Separaciones', d: 'Guarde prendas con un adelanto, sin que se vendan a otro.', ruta: 'separaciones' },
          { icono: 'credit-card', t: 'Vales', d: 'Saldo a favor de su cliente, que se usa como forma de pago.', ruta: 'vales' },
          { icono: 'tag', t: 'Promociones y precio por mayor', d: 'La caja las aplica sola y elige la que más le conviene al cliente.', ruta: 'promociones' },
          { icono: 'barcode', t: 'Etiquetas con código de barras', d: 'Imprima las de lo que llegó y venda con el lector.', ruta: 'etiquetas' },
          { icono: 'calculator', t: 'Conteos por partes', d: 'Cuente una vitrina o una categoría, también desde el celular.', ruta: 'conteos' },
          { icono: 'trending-up', t: 'Reposición', d: 'Qué modelo y color se le acaba en cada sede, y cuánto pedir.', ruta: 'reposicion' },
          { icono: 'hand-coins', t: 'Comisiones', d: 'Lo que gana cada vendedor por lo que vende, menos lo que le devuelven.', ruta: 'comisiones' }
        ] },
        { mes: '2026-09', resumen: 'Sus comprobantes y sus guías, electrónicos y con SUNAT al día.', items: [
          { icono: 'file-text', t: 'Comprobantes electrónicos', d: 'Boletas, facturas y notas de crédito, con lo que respondió SUNAT en palabras simples.', ruta: 'comprobantes' },
          { icono: 'undo', t: 'Anular sin enredos', d: 'Le preguntamos si el cliente se llevó el comprobante y hacemos la baja o la nota de crédito.', ruta: 'ventas' },
          { icono: 'truck', t: 'Guías de remisión', d: 'Se llenan desde un traslado o una venta, y se envían solas a SUNAT.', ruta: 'guias' },
          { icono: 'printer', t: 'Tiquetera', d: 'El papel, el cajón del dinero y una prueba de impresión, caja por caja.', ruta: 'ajustes-tiquetera' }
        ] }
      ],
      proximas: [
        { id: 'sellos', icono: 'ticket', t: 'Tarjeta de sellos', d: 'Un sello por cada compra y un regalo cuando se llena la tarjeta, sin cartón.' },
        { id: 'confirmar-yape', icono: 'smartphone', t: 'Yape y Plin que se confirman solos', d: 'El celular de la tienda le avisa a la caja cuando llega un pago, sin mirar el aplicativo.' },
        { id: 'talla-agotada', icono: 'bell', t: 'Avísele cuando llegue su talla', d: 'Anote quién pidió una talla agotada y le recordamos escribirle cuando entre.' }
      ]
    }
  });

  // Lo que la tienda marcó en «Lo que viene». Se siembra la primera vez que se abre
  var VERSION = 1;
  function S() {
    var E = C.E;
    if (!E.novedadesSistema || E.novedadesSistema.v !== VERSION) { E.novedadesSistema = { v: VERSION, interes: {} }; C.guardar(); }
    return E.novedadesSistema;
  }
  var N = function () { return D.novedadesSistema; };

  // El mes, con las palabras del idioma del negocio: «Diciembre de 2026»
  var fMes = new Intl.DateTimeFormat(D.idioma, { month: 'long', year: 'numeric' });
  function nombreMes(m) { var p = m.mes.split('-'), t = fMes.format(new Date(+p[0], +p[1] - 1, 1)); return t.charAt(0).toUpperCase() + t.slice(1); }
  function esEsteMes(m) { var h = new Date(C.HOY), p = m.mes.split('-'); return h.getFullYear() === +p[0] && h.getMonth() === +p[1] - 1; }

  // Lo que se prueba ahí mismo: solo si la maqueta ya lo trae
  var SE_PRUEBA = {
    'nov-montos': function () { return typeof C.taparMontos === 'function'; },
    'nov-letra': function () { return typeof C.elegirLetra === 'function'; },
    'nov-ayuda': function () { return typeof C.ayudaPantalla === 'function' && !!(C.ayudaDe && C.ayudaDe('novedades')); }
  };
  /* Las ideas de «Lo que viene» que ya llegaron a la maqueta. Se pregunta por la pantalla o la función
     que las trae, nunca por el plan. Las dos se están terminando en esta tanda (PENDIENTES.md) */
  var LLEGO = {
    // El aviso de pagos por Yape y Plin (automatizar.js): su pantalla y lo que usa la caja
    'confirmar-yape': function () { return C.existeRuta('integracion-celular') && typeof C.esperarPagoCelular === 'function'; },
    // La tarjeta de sellos (fidelidad.js): la función que dice con qué premia hoy el negocio
    'sellos': function () { return typeof C.modoFidelidad === 'function'; }
  };
  function llego(id) { return !!(LLEGO[id] && LLEGO[id]()); }
  /* Si el plan de hoy trae una novedad: la función que la trae («funcion») y la pantalla adonde lleva. Se
     pregunta por la función, nunca por el nombre del plan. Lo que el plan no trae no existe para quien
     mira: no se lista ni se cuenta, y su mes no muestra el resumen que podría nombrarlo. Los planes se
     comparan solo en Ajustes, «Su plan» (cambio del 8-dic-2026, a pedido de la fundadora) */
  function enSuPlan(it) {
    return (!it.funcion || C.tieneFuncion(it.funcion)) && (!it.ruta || !C.rutaSinPlan(it.ruta));
  }
  // Cómo está la pantalla de una novedad para quien mira, en el mismo orden que C.resolver. Lo que su plan
  // no trae ya quedó fuera antes (enSuPlan)
  function comoEsta(h) {
    if (!h || !C.existeRuta(h)) return { falta: true };
    if (C.moduloApagado(h)) return { apagado: true };
    if (C.rutaSinPermiso(h)) return { sinPermiso: true };
    return {};
  }
  // Una novedad está si la maqueta ya la trae: la idea de donde salió, su prueba, su pantalla o, si es solo texto, siempre
  function esta(it) {
    if (it.de && !llego(it.de)) return false;
    if (it.accion) return !!(SE_PRUEBA[it.accion] && SE_PRUEBA[it.accion]());
    return !it.ruta || C.existeRuta(it.ruta);
  }
  /* Lo de un mes que ve quien mira: lo que ya está, su plan trae y su rol abre. Lo que su rol no abre no se
     lista: se cuenta en una línea al final del mes. Lo que su plan no trae ni se lista ni se cuenta.
     «entero»: su plan trae todo lo del mes; si no, el resumen del mes no sale, porque habla de todo */
  function delMes(m) {
    var hay = m.items.filter(esta), suyas = hay.filter(enSuPlan);
    var ve = suyas.filter(function (it) { return !it.ruta || !comoEsta(it.ruta).sinPermiso; });
    return { m: m, items: ve, otras: suyas.length - ve.length, entero: suyas.length === hay.length };
  }
  /* Una novedad. Con pantalla, todo el renglón lleva a ella; si su módulo está apagado, lo dice y lleva
     igual, porque esa pantalla explica cómo prenderlo. */
  function fila(it) {
    var ico = '<span class="tarea__ico">' + C.ic(it.icono) + '</span>';
    var texto = function (nota) { return '<span class="tarea__texto"><b>' + e(it.t) + '</b><span class="medio chico">' + e(it.d) + '</span>' + (nota || '') + '</span>'; };
    if (it.accion) return '<div class="tarea">' + ico + texto() + '<span class="tarea__botones"><button class="btn btn-2" data-accion="' + e(it.accion) + '">' + e(it.boton) + '</button></span></div>';
    var st = comoEsta(it.ruta);
    if (st.falta || st.sinPermiso) return '<div class="tarea">' + ico + texto() + '</div>';
    var nota = st.apagado ? C.estadoHTML({ t: 'Está apagado', tono: 'neutro', ic: 'ban' }) : '';
    return '<a class="tarea b2-enlace" href="#' + e(it.ruta) + '">' + ico + texto(nota) +
      '<span class="b2-enlace__fin"><span class="solo-compu">Ir ahí</span>' + C.ic('chevron-right', 'ic-16') + '</span></a>';
  }
  // Las novedades de un mes, juntas por su subtítulo y en su orden
  function grupos(items) {
    var out = [];
    items.forEach(function (it) {
      var g = out.find(function (x) { return x.t === (it.grupo || ''); });
      if (!g) { g = { t: it.grupo || '', items: [] }; out.push(g); }
      g.items.push(it);
    });
    return out;
  }
  function notaOtras(n) {
    return n ? '<p class="campo__nota">' + (n === 1 ? 'Una novedad más es' : n + ' novedades más son') + ' de pantallas que su rol no abre.</p>' : '';
  }
  // El mes más reciente se ve entero
  function mesReciente(x) {
    var m = x.m, id = 'nv-' + m.mes;
    return '<section class="bloque" aria-labelledby="' + id + '">' +
      '<div class="bloque__enc"><h2 id="' + id + '">' + e(nombreMes(m)) + '</h2>' + (esEsteMes(m) ? '<span class="etiqueta ok">Este mes</span>' : '') + '</div>' +
      (x.entero ? '<p class="medio">' + e(m.resumen) + '</p>' : '') +
      grupos(x.items).map(function (g) {
        var lista = '<div class="tarjeta-plana tareas">' + g.items.map(fila).join('') + '</div>';
        return g.t ? '<div class="campo"><h3 class="campo__rotulo">' + e(g.t) + '</h3>' + lista + '</div>' : lista;
      }).join('') + notaOtras(x.otras) + '</section>';
  }
  // Los meses anteriores, cerrados: el renglón dice qué trajo y se abre entero
  function mesAnterior(x) {
    var m = x.m;
    return '<details class="tarjeta-plana desplegable nv-mes">' +
      '<summary><span class="tarea__ico">' + C.ic('calendar') + '</span>' +
        '<span class="tarea__texto"><b>' + e(nombreMes(m)) + '</b>' + (x.entero ? '<span class="medio chico">' + e(m.resumen) + '</span>' : '') + '</span>' +
        '<span class="suave chico nv-mes__cuantas">' + e(C.cuenta(x.items.length, 'novedad', 'novedades')) + '</span>' + C.ic('chevron-down', 'ic-16 chev') + '</summary>' +
      '<div class="tareas">' + x.items.map(fila).join('') + '</div>' + (x.otras ? '<div class="nv-mes__otras">' + notaOtras(x.otras) + '</div>' : '') + '</details>';
  }
  function botonInteres(p, si) {
    return '<button class="btn btn-2" data-accion="nov-interesa" data-id="' + e(p.id) + '" aria-pressed="' + si + '" aria-label="Me interesa: ' + e(p.t) + '">' + (si ? C.ic('check') : '') + 'Me interesa</button>';
  }
  // Las ideas que todavía no llegaron
  function porVenir() { return N().proximas.filter(function (p) { return !llego(p.id); }); }
  function loQueViene(lista) {
    var s = S();
    return '<section class="bloque" aria-labelledby="nv-viene">' +
      '<div class="bloque__enc"><h2 id="nv-viene">Lo que viene</h2><span class="etiqueta">Propuesta</span></div>' +
      '<p class="medio">Ideas que todavía no están en el sistema. Toque «Me interesa» en las que le servirían: así sabemos cuál hacer primero.</p>' +
      '<div class="tarjeta-plana tareas">' + lista.map(function (p) {
        return '<div class="tarea"><span class="tarea__ico">' + C.ic(p.icono) + '</span>' +
          '<span class="tarea__texto"><b>' + e(p.t) + '</b><span class="medio chico">' + e(p.d) + '</span></span>' +
          '<span class="tarea__botones">' + botonInteres(p, !!s.interes[p.id]) + '</span></div>';
      }).join('') + '</div></section>';
  }

  /* Novedades del sistema (propuesta): se llega desde Ayuda. Cualquier plan y cualquier rol la abren;
     cada uno ve solo lo que su plan trae (delMes). */
  C.ruta('novedades', function () {
    var meses = N().meses.map(delMes).filter(function (x) { return x.items.length; }), proximas = porVenir();
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ayuda', 'Ayuda'], titulo: 'Novedades del sistema', bajada: 'Lo nuevo de cada mes, empezando por lo último. Toque una novedad para ir a probarla.' }) +
      '<p class="aviso info">' + C.ic('info') + '<span>En la maqueta, los meses y los textos de esta página son de ejemplo.</span></p>' +
      (meses.length ? mesReciente(meses[0]) : '<div class="tarjeta-plana">' + C.vacio({ icono: 'bell', titulo: 'Todavía no hay novedades', texto: 'Cuando sumemos algo al sistema, se lo contamos aquí.' }) + '</div>') +
      (meses.length > 1 ? '<section class="bloque" aria-labelledby="nv-antes"><h2 id="nv-antes">Meses anteriores</h2>' + meses.slice(1).map(mesAnterior).join('') + '</section>' : '') +
      (proximas.length ? loQueViene(proximas) : '') +
      '<p class="campo__nota">¿Le falta algo? Cuéntenos desde <a class="enlace" href="#ayuda">Ayuda</a> y le responde una persona.</p>' +
      '</div>';
    C.pantalla({ titulo: 'Novedades del sistema', activo: 'ayuda', html: html });
  });

  Object.assign(C.acciones, {
    'nov-montos': function () { if (SE_PRUEBA['nov-montos']()) C.taparMontos(); },
    'nov-letra': function () { if (SE_PRUEBA['nov-letra']()) C.elegirLetra(); },
    'nov-ayuda': function () { if (SE_PRUEBA['nov-ayuda']()) C.ayudaPantalla('novedades'); },
    // Anota o quita el interés en una idea de «Lo que viene», con su Deshacer
    'nov-interesa': function (el) {
      var s = S(), p = N().proximas.find(function (x) { return x.id === el.dataset.id; });
      if (!p) return;
      var antes = s.interes[p.id] || 0;
      var poner = function (valor) {
        s.interes[p.id] = valor; C.guardar();
        var b = document.querySelector('[data-accion="nov-interesa"][data-id="' + p.id + '"]');
        if (b) b.outerHTML = botonInteres(p, !!valor);
      };
      poner(antes ? 0 : C.ahora());
      C.aviso(antes ? 'Quitamos «' + p.t + '» de lo que le interesa.' : 'Anotamos que le interesa «' + p.t + '».',
        { icono: antes ? 'undo' : 'check', boton: 'Deshacer', fn: function () { poner(antes); } });
    }
  });
})();
