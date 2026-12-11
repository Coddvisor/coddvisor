/* Coddvisor ERP, maqueta: los datos de ejemplo.
   Una tienda de ropa y calzado inventada, «Moda Killa», con dos sedes y tres
   cajas: dos en Gamarra y una en Los Olivos. Las
   personas, los negocios y los proveedores no existen. Lo que puede variar
   (tasas, medios de cobro, comprobantes, atributos) va aquí como dato; en el
   sistema real sale de sus tablas, con vigencia, y del catálogo de textos. */

(function () {
  'use strict';

  // La maqueta vive en un día fijo para que «venció ayer» y «vence en 3 días»
  // digan siempre lo mismo. Viernes 4 de diciembre de 2026.
  var HOY = [2026, 11, 4];

  var D = {
    version: 13,
    hoy: HOY,
    moneda: 'PEN',
    idioma: 'es-PE',
    // Tasa vigente del IGV. En el sistema real sale de la tabla de tasas con su vigencia.
    igv: 0.18,
    // «Poco stock»: desde cuántas prendas se avisa. El negocio lo cambia en Ajustes.
    pocoStock: 2,

    negocios: [
      { id: 'killa', nombre: 'Moda Killa', rubro: 'Tienda de ropa y calzado', ruc: '10000000001', rol: 'Dueña', estado: 'activo' },
      { id: 'inti', nombre: 'Calzados Inti', rubro: 'Tienda de calzado', rol: 'Vendedora', estado: 'invitacion' }
    ],
    sedes: [
      { id: 'gam', nombre: 'Gamarra', caja: 'caja-gam', direccion: 'Jr. Gamarra 000, La Victoria' },
      { id: 'oli', nombre: 'Los Olivos', caja: 'caja-oli', direccion: 'Av. Universitaria 0000, Los Olivos' }
    ],
    // «forma» dice cómo quiere la persona que se nombre su rol: «a» es Dueña, Vendedora.
    personas: [
      { id: 'rq', nombre: 'Rosa Quispe', corto: 'Rosa', iniciales: 'RQ', forma: 'a', correo: 'rosa@correo.ejemplo' },
      { id: 'dr', nombre: 'Diego Ramos', corto: 'Diego', iniciales: 'DR', correo: 'diego@correo.ejemplo' },
      { id: 'lc', nombre: 'Lucía Cáceres', corto: 'Lucía', iniciales: 'LC', forma: 'a', correo: 'lucia@correo.ejemplo' },
      { id: 'pv', nombre: 'Pedro Vargas', corto: 'Pedro', iniciales: 'PV', correo: 'pedro@correo.ejemplo' },
      { id: 'jq', nombre: 'Jorge Quispe', corto: 'Jorge', iniciales: 'JQ', correo: 'jorge@correo.ejemplo' }
    ],

    medios: [
      // «lugar»: adónde entra el dinero. «caja» es la caja de la sede donde se cobró.
      { id: 'efectivo', nombre: 'Efectivo', icono: 'banknote', lugar: 'caja' },
      // «operacion»: se anota el número de operación, que no se repite en el negocio (RF-VEN-06).
      // «porConfirmar»: la regla de la tienda que dice desde cuánto el cobro queda por confirmar.
      { id: 'yape', nombre: 'Yape', icono: 'smartphone', lugar: 'yape', operacion: true, porConfirmar: 'yape-confirmar' },
      { id: 'plin', nombre: 'Plin', icono: 'smartphone', lugar: 'yape', operacion: true },
      { id: 'tarjeta', nombre: 'Tarjeta', icono: 'credit-card', lugar: 'banco', comision: 0.0399 },
      { id: 'transferencia', nombre: 'Transferencia', icono: 'landmark', lugar: 'banco', operacion: true }
    ],
    comprobantes: [
      // Solo comprobantes de pago que SUNAT reconoce: la nota de venta no lo es.
      // «pideDocDesde»: desde ese importe la boleta lleva el documento del cliente.
      // «electronico»: se elige en la caja y se envía a SUNAT (ola 2). Los otros dos dicen
      // cómo queda la venta de un negocio que todavía no emite (ola 1, RF-TRI-03 y RF-TRI-04).
      { id: 'boleta', nombre: 'Boleta', serie: 'B001', digitos: 8, impuesto: true, pideDocDesde: 700, electronico: true },
      { id: 'factura', nombre: 'Factura', serie: 'F001', digitos: 8, impuesto: true, pideRuc: true, electronico: true },
      { id: 'talonario', nombre: 'Boleta de talonario', serie: 'T', digitos: 6 },
      { id: 'anotada', nombre: 'Venta sin comprobante', serie: 'V', digitos: 6 }
    ],
    // Cómo vende el negocio según su situación tributaria (RF-TRI-02). La maqueta deja probar las tres.
    modosVenta: [
      { id: 'electronica', t: 'Con boleta y factura electrónicas', d: 'Régimen MYPE, Especial o General, o Nuevo RUS con boleta electrónica. Llega con la ola 2.' },
      { id: 'talonario', t: 'Del Nuevo RUS, con boleta de talonario', d: 'Entrega su boleta de papel y anota la venta aquí. Es la ola 1.' },
      { id: 'sin-ruc', t: 'Sin RUC todavía', d: 'Anota sus ventas y no entrega nada al cliente. Es la ola 1.' },
      // RF-TRI-06: con RUC en otro régimen se registra y carga su catálogo desde la ola 0,
      // y vende cuando llega la emisión electrónica. «noVende»: todavía no abre caja ni vende.
      { id: 'espera', t: 'Con RUC en otro régimen, antes de la boleta electrónica', d: 'Carga su catálogo y sus compras. Todavía no vende. Es la ola 1.', noVende: true }
    ],
    // Las cuentas del asiento básico de cada operación (RF-CON-01). El número es el del plan
    // contable; el nombre, el que entiende el dueño. Qué cuenta usa cada operación es un dato.
    cuentas: {
      caja: { n: '10', t: 'Dinero en caja y bancos' }, cobrar: { n: '12', t: 'Lo que le deben sus clientes' },
      mercaderia: { n: '20', t: 'Mercadería' }, igv: { n: '40', t: 'IGV por pagar' },
      costo: { n: '69', t: 'Costo de lo vendido' }, ventas: { n: '70', t: 'Ventas' }, gastos: { n: '65', t: 'Gastos del negocio' },
      // Propuesta (8-dic-2026), «Su caja» del punto de venta: el dinero que entra a la caja o sale de ella sin ser una
      // venta ni un gasto. Las cuatro las confirma un contador: su número, y si lo que se lleva el dueño va aquí o a su capital
      aporte: { n: '50', t: 'Lo que puso el dueño', propuesto: true }, retiro: { n: '14', t: 'Lo que se llevó el dueño', propuesto: true },
      otrasEntradas: { n: '75', t: 'Otros ingresos', propuesto: true }, otrasSalidas: { n: '16', t: 'Otras salidas de la caja', propuesto: true }
    },
    comprobantesCompra: ['Factura', 'Boleta', 'Sin comprobante'],
    plazos: [7, 15, 30, 60],
    reponerHasta: 6,
    motivosDevolucion: ['Cambio de talla o color', 'Tiene un defecto', 'Ya no lo quiere', 'Se cobró de más'],

    // Lo que había en cada lugar al empezar el día. Lo de hoy se suma encima.
    lugaresDinero: [
      { id: 'caja-gam', nombre: 'Caja de Gamarra', saldo: 200, icono: 'banknote', tipo: 'caja' },
      { id: 'caja-gam-2', nombre: 'Caja 2 de Gamarra', saldo: 100, icono: 'banknote', tipo: 'caja' },
      { id: 'caja-oli', nombre: 'Caja de Los Olivos', saldo: 150, icono: 'banknote', tipo: 'caja' },
      { id: 'yape', nombre: 'Yape y Plin', saldo: 918.4, icono: 'smartphone', tipo: 'billetera', detalle: 'Celular 987 000 999' },
      { id: 'banco', nombre: 'Cuenta del banco', saldo: 6215.9, icono: 'landmark', tipo: 'banco', detalle: 'Cuenta corriente terminada en 4821' }
    ],
    cajas: [
      { id: 'caja-gam', nombre: 'Caja de Gamarra', sede: 'gam', aparato: 'Computadora del mostrador', desde: -400 },
      { id: 'caja-gam-2', nombre: 'Caja 2 de Gamarra', sede: 'gam', aparato: 'Tablet de temporada', desde: -20 },
      { id: 'caja-oli', nombre: 'Caja de Los Olivos', sede: 'oli', aparato: 'Celular de la tienda', desde: -120 }
    ],
    // Billetes y monedas para contar la caja
    billetes: [200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1],
    gastos: ['Movilidad', 'Bolsas y empaques', 'Alquiler', 'Luz, agua e internet', 'Sueldos y propinas', 'Limpieza', 'Otro'],
    // Propuesta (8-dic-2026), «Su caja» del punto de venta: por qué entra o sale dinero de la caja sin ser una venta.
    // «afuera»: viene de afuera del negocio y no se pregunta de dónde. «persona»: el permiso de quien lo puso o se lo
    // llevó, para elegirlo; «Autorizar lo que la tienda reserva al dueño» lo tiene solo el dueño. «frase»: cómo se lee
    // en la lista, con {persona}. «nota»: la nota es obligatoria y es la frase. «cuenta»: la del asiento cuando el
    // dinero viene de afuera o se va del negocio (D.cuentas). En una salida, «tipo» es el movimiento que deja: «gasto»
    // se anota como gasto, con sus tipos; «pase» va a un lugar del tipo «a» (D.lugaresDinero).
    motivosCaja: {
      entrada: [
        { id: 'sencillo', t: 'Sencillo para el vuelto', cuenta: 'aporte' },
        { id: 'dueno', t: 'Lo puso el dueño', afuera: true, persona: 'autorizar-reservado', frase: 'lo puso {persona}', cuenta: 'aporte' },
        { id: 'otro', t: 'Otro', nota: true, cuenta: 'otrasEntradas' }
      ],
      salida: [
        { id: 'gasto', t: 'Un gasto', tipo: 'gasto' },
        { id: 'retiro', t: 'Se lo llevó el dueño', tipo: 'retiro', persona: 'autorizar-reservado', frase: 'se lo llevó {persona}', cuenta: 'retiro' },
        { id: 'banco', t: 'Lo depositó en el banco', tipo: 'pase', a: 'banco' },
        { id: 'caja', t: 'A otra caja', tipo: 'pase', a: 'caja' },
        { id: 'otro', t: 'Otro', tipo: 'salida', nota: true, cuenta: 'otrasSalidas' }
      ]
    },

    // Los cuatro roles con que nace cada tienda (RF-NEG-05). Coddvisor pone soporte y automático.
    // Los permisos son datos: el sistema real los lee de su tabla, con vigencia.
    // «segundoPaso»: lo que pide al entrar, además de Google o del correo y la contraseña.
    // «imprescindible»: el negocio siempre tiene al menos una persona activa con este rol.
    // «aviso»: lo que se advierte al darlo. «sesion»: cuánto dura su sesión, si no es la común.
    // «copiable»: sirve de punto de partida para un rol a medida.
    // «soloPrincipal»: este rol lo da o lo quita solo el dueño principal (RF-NEG-04).
    // El programa nunca pregunta por el id de un rol: pregunta por un permiso o por uno de estos datos.
    roles: [
      { id: 'dueno', nombre: 'Dueño', femenino: 'Dueña', icono: 'key-round', ambito: 'negocio', segundoPaso: 'Con correo y contraseña, un código a su correo al entrar y para lo delicado',
        texto: 'Ve y cambia todo: las reglas de la tienda, su equipo y su plan. Da descuentos sin tope.', permisos: '*', imprescindible: true, soloPrincipal: true,
        aviso: 'Un dueño ve y cambia todo: también invita, da roles y da de baja a otros. Déselo solo a alguien de su total confianza.' },
      { id: 'encargado', nombre: 'Encargado de sede', femenino: 'Encargada de sede', icono: 'store', ambito: 'sedes', segundoPaso: 'Entra con su cuenta y autoriza en la caja',
        texto: 'Lleva su sede: autoriza en la caja, suma personas a su sede y revisa el día de sus cajas. Ve las reglas, pero no las cambia.',
        permisos: ['vender', 'caja', 'cajas-todas', 'descuento', 'autorizar', 'confirmar-cobro', 'ver-esperado', 'productos', 'stock', 'reportes', 'equipo', 'aparato',
          'nota-credito', 'pedidos', 'promociones', 'aprobar-conteo', 'trasladar', 'ver-deudas', 'asistencia', 'horarios', 'aprobar-permisos', 'reclamos'], copiable: true },
      { id: 'vendedor', nombre: 'Vendedor o cajero', femenino: 'Vendedora o cajera', icono: 'receipt', ambito: 'sedes', segundoPaso: 'Entra con su cuenta y vende a su nombre',
        texto: 'Vende y cobra en sus sedes, abre y cierra su caja. No ve costos ni cuánto gana el negocio.', permisos: ['vender', 'caja', 'descuento', 'pedidos'], copiable: true,
        sesion: 'La sesión de un vendedor dura hasta 30 días y se cierra sola tras 7 sin usarla.' },
      { id: 'contador', nombre: 'Contador', femenino: 'Contadora', icono: 'calculator', ambito: 'negocio', segundoPaso: 'Entra con su cuenta. Solo lee',
        texto: 'Solo lee: ventas, costos, ganancia y reportes, y los descarga. No vende ni cambia nada.', permisos: ['ver-ganancia', 'reportes', 'ver-deudas', 'ver-sueldos'], copiable: true }
    ],
    // El rol que sale marcado al invitar y al crear un rol a medida, y el que se ofrece para invitar al contador
    rolSugerido: 'vendedor',
    rolDelContador: 'contador',
    // Cuánto dura la sesión de un rol que no dice otra cosa
    sesionComun: 'La sesión dura hasta 24 horas y se cierra sola tras 1 hora sin usarla.',
    rolesSistema: [
      { nombre: 'Soporte de Coddvisor', texto: 'Solo entra si usted lo aprueba, por las horas que usted elija, y queda anotado lo que miró.' },
      { nombre: 'Coddvisor (automático)', texto: 'Hace tareas solas, como enviar sus comprobantes a SUNAT. No es una persona.' }
    ],
    // Lo que puede hacer cada rol, como la tabla de RF-NEG-05. «segun»: lo que dice la casilla
    // cuando no es un sí o un no. «explica»: qué significa ese texto, para el globo que sale al
    // pasar el cursor o tocarlo; {regla:id} se llena con lo que dice hoy esa regla de la tienda.
    // «grave»: pide un código al correo de quien lo hace.
    // «que»: qué significa el permiso, para el globo de su nombre. «quien»: quién lo tiene, en una
    // frase, para cuando el programa dice quién autoriza o quién ve algo.
    // «propuesto»: es de una pantalla de las olas 2 a 4 o de RNF-PRI-05. Su requerimiento todavía
    // no dice qué rol lo trae: lo que hay aquí es una propuesta.
    permisos: [
      { grupo: 'Vender y la caja', items: [
        { id: 'vender', t: 'Vender y cobrar', que: 'Atiende en la caja: arma la venta, cobra y entrega el comprobante.' },
        { id: 'caja', t: 'Abrir y cerrar la caja', que: 'Abre la caja con su fondo al empezar y la cierra contando el efectivo.' },
        { id: 'descuento', t: 'Dar descuento', que: 'Baja el precio de una prenda o de toda la venta. Hasta dónde llega cada rol lo fija usted.',
          segun: { dueno: 'Sin tope', encargado: 'Hasta su tope', vendedor: 'Hasta su tope' },
          explica: {
            dueno: 'Da el descuento que quiera, sin pedir permiso a nadie.',
            encargado: 'Descuenta sin pedir nada hasta el tope que usted le fije. Si da más: {regla:pasar-tope}.',
            vendedor: 'Descuenta sin pedir nada hasta el {regla:tope-vendedor}. Si da más: {regla:pasar-tope}. Los dos se cambian en Reglas de su tienda.' } },
        { id: 'autorizar', t: 'Autorizar descuento, saldo por cobrar, devolución y anulación', quien: 'el encargado o el dueño',
          que: 'Da su visto bueno en la caja cuando otra persona necesita permiso para un descuento mayor, dejar un saldo, devolver dinero o anular. Queda a nombre de los dos.' },
        { id: 'autorizar-reservado', t: 'Autorizar lo que la tienda reserva al dueño', soloDueno: true, quien: 'el dueño',
          que: 'Lo que en sus reglas pide el visto bueno del dueño. Ningún otro rol puede tenerlo.' },
        { id: 'confirmar-cobro', t: 'Confirmar un cobro por confirmar', que: 'Revisa que un Yape o una transferencia llegó de verdad y lo da por cobrado.',
          segun: { vendedor: 'Según la regla' },
          explica: { vendedor: 'Un cobro por Yape desde {regla:yape-confirmar} queda por confirmar hasta que alguien vea que el dinero llegó. Usted decide si el vendedor también puede confirmarlo.' } },
        { id: 'ver-esperado', t: 'Ver lo esperado antes de contar la caja', que: 'Al cerrar la caja, ve cuánto efectivo debería haber antes de contarlo.',
          segun: { vendedor: 'Según la regla', contador: 'No aplica' },
          explica: {
            vendedor: 'Usted decide si, al cerrar la caja, ve cuánto efectivo debería haber antes de contarlo. Hoy: {regla:cajero-esperado}. Contar sin verlo evita ajustar la cuenta a lo esperado. Se cambia en Reglas de su tienda.',
            contador: 'El contador no abre ni cierra caja, así que esto no le toca.' } },
        // Propuesta (8-dic-2026): sin este permiso, cada quien ve y cierra solo la caja abierta a su nombre. Va con lo de
        // la caja, después de lo que ya rige, como las otras propuestas del grupo
        { id: 'cajas-todas', t: 'Ver y cerrar todas las cajas', quien: 'el encargado o el dueño', propuesto: true,
          que: 'Ve todas las cajas, también las abiertas a nombre de otra persona, y puede cerrarlas.',
          segun: { vendedor: 'Solo la suya', contador: 'No aplica' },
          explica: {
            vendedor: 'Ve y cierra la caja abierta a su nombre, y abre una cerrada de su sede. En una caja que abrió otra persona vende y anota el dinero que entra o sale, pero no la cierra.',
            contador: 'El contador no abre ni cierra caja, así que esto no le toca.' } },
        // Ola 2, «Emitir». Devolver y anular emiten su nota solas, con sus propias reglas
        { id: 'nota-credito', t: 'Emitir una nota de crédito a mano', quien: 'el encargado o el dueño', propuesto: true,
          que: 'Baja lo ya vendido con boleta o factura, por un descuento después de la venta o un error en el comprobante. Al devolver o anular, la nota sale sola y no pide este permiso.' },
        // Ola 4, «Pedidos»
        { id: 'pedidos', t: 'Atender pedidos', propuesto: true,
          que: 'Atiende lo que le piden por WhatsApp, Instagram y su tienda en línea: separa las prendas, pide el pago, pasa el pedido a venta y lo entrega.' } ] },
      { grupo: 'Productos y stock', items: [
        { id: 'productos', t: 'Crear modelos, precios y carga inicial', que: 'Crea productos con sus tallas y colores, les pone precio y carga el stock con que empiezan.',
          segun: { vendedor: 'Alta rápida en la caja' },
          explica: { vendedor: 'No arma la ficha completa de un producto. Si en la caja busca uno que no existe, lo crea con lo justo para venderlo en ese momento; la ficha se completa después.' } },
        { id: 'stock', t: 'Ingresar mercadería y ajustar stock', que: 'Recibe la mercadería que llega y corrige el stock cuando algo falta, sobra o se dañó.',
          // EX-27 (9-dic-2026): si lo del encargado espera a otra persona lo dice una regla, que viene apagada
          segun: { encargado: 'Según la regla', vendedor: 'Propone' },
          explica: {
            encargado: 'Ingresa mercadería y ajusta el stock. Usted decide quién ajusta sin esperar a que otra persona lo apruebe. Hoy: {regla:ajuste-directo}. Se cambia en Reglas de su tienda.',
            vendedor: 'Si encuentra una prenda rota o que falta, avisa el ajuste. El stock no cambia hasta que el encargado o el dueño lo aprueba.' } },
        { id: 'ver-ganancia', t: 'Ver costo y ganancia', que: 'Ve cuánto le costó cada prenda y cuánto gana en cada venta y en el negocio.',
          segun: { encargado: 'Según la regla' },
          explica: { encargado: 'Usted decide si el encargado ve cuánto le costó cada prenda y cuánto gana el negocio.' } },
        // Ola 3, «Promociones» y «Conteos»
        { id: 'promociones', t: 'Crear y cambiar promociones', propuesto: true,
          que: 'Crea una promoción, la cambia o la apaga. La caja la aplica sola, así que es como cambiar precios por unos días.' },
        { id: 'aprobar-conteo', t: 'Aprobar las diferencias de un conteo', quien: 'el encargado o el dueño', propuesto: true,
          que: 'Cuando un conteo no cuadra con el sistema, decide que el stock quede como se contó y anota por qué.',
          // EX-27 (9-dic-2026): con la regla apagada, quien cuenta aprueba las diferencias, también quien solo vende
          segun: { encargado: 'Según la regla', vendedor: 'Según la regla' },
          explica: {
            encargado: 'Aprueba las diferencias de un conteo. Usted decide si el conteo que hizo él mismo necesita que lo apruebe otra persona. Hoy: {regla:conteo-aprueba}. Se cambia en Reglas de su tienda.',
            vendedor: 'Cuenta la tienda. Usted decide si las diferencias de un conteo necesitan que las apruebe otra persona. Hoy: {regla:conteo-aprueba}. Se cambia en Reglas de su tienda.' } },
        // Ola 4, «Traslados» y «Ferias»
        { id: 'trasladar', t: 'Trasladar mercadería entre sedes', propuesto: true,
          que: 'Arma un traslado de una sede a otra o a una feria, lo envía y resuelve lo que no llegó.',
          segun: { vendedor: 'Recibe en su sede' },
          explica: { vendedor: 'No arma ni envía traslados. Cuando la mercadería llega a la sede donde trabaja, la cuenta y confirma lo que llegó.' } } ] },
      { grupo: 'Reportes', items: [
        { id: 'reportes', t: 'Ver los reportes del día', que: 'Ve lo vendido, lo cobrado y cómo cerró cada caja.',
          segun: { vendedor: 'Solo su turno' },
          explica: { vendedor: 'Ve solo lo que se vendió en su turno, no lo de toda la tienda.' } },
        { id: 'exportar', t: 'Exportar todo', que: 'Descarga a una hoja de cálculo sus ventas, productos, clientes y todo lo demás.',
          segun: { contador: 'Solo reportes' },
          explica: { contador: 'Descarga los reportes para llevar las cuentas. No descarga el archivo completo con todos los datos del negocio.' } } ] },
      // Ola 4, «Pagos a proveedores». Ver lo que se debe a un proveedor sigue con «ver-ganancia»
      { grupo: 'Compras y pagos', items: [
        { id: 'pagar-proveedores', t: 'Pagar a un proveedor', quien: 'el dueño', propuesto: true,
          que: 'Saca dinero de una caja, de Yape o del banco para pagar una compra, una cuota o una importación, y programa pagos.' } ] },
      // RNF-PRI-05: la deuda, el adelanto y la comisión de una persona son datos sensibles.
      // Los ve solo quien tiene el permiso y queda anotado quién los miró y cuándo.
      { grupo: 'Deudas, adelantos y comisiones', items: [
        { id: 'ver-deudas', t: 'Ver cuánto debe un cliente y sus adelantos', propuesto: true,
          que: 'Ve quién le debe, el estado de cuenta de cada cliente y lo que dejó de adelanto. Son datos delicados: cada vez que alguien los abre, queda anotado.',
          segun: { vendedor: 'Al cobrar' },
          explica: { vendedor: 'No ve la lista de quién debe ni el estado de cuenta. Ve el saldo solo de la venta o la separación que está cobrando, y queda anotado.' } },
        { id: 'comisiones', t: 'Ver y pagar las comisiones de todos', propuesto: true,
          que: 'Ve cuánto gana de comisión cada persona, decide cómo se calcula y la paga. Son datos delicados: queda anotado quién los mira.',
          segun: { encargado: 'Solo la suya', vendedor: 'Solo la suya' },
          explica: {
            encargado: 'Ve lo que él gana de comisión y por qué ventas. No ve la de los demás.',
            vendedor: 'Ve lo que gana de comisión y por qué ventas. No ve la de los demás.' } },
        { id: 'ver-consultas', t: 'Ver quién miró estos datos', soloDueno: true, quien: 'el dueño', propuesto: true,
          que: 'Ve el registro de quién abrió una deuda, un adelanto o una comisión, y cuándo. Nadie puede cambiarlo ni borrarlo.' } ] },
      // El control de personal. Propuesta: no está en las olas 0 a 4. Cada persona marca su propia
      // entrada y su salida y pide sus días sin ningún permiso.
      { grupo: 'Su personal', items: [
        { id: 'personal', t: 'Llevar los datos del personal', quien: 'el dueño', propuesto: true,
          que: 'Agrega trabajadores, cambia su puesto, su sede y su contrato, y registra cuando alguien deja de trabajar.',
          segun: { encargado: 'Ve a los de su sede' },
          explica: { encargado: 'Ve quién trabaja en su sede, su puesto y su horario. No agrega trabajadores ni cambia contratos.' } },
        { id: 'asistencia', t: 'Revisar y corregir la asistencia', quien: 'el encargado o el dueño', propuesto: true,
          que: 'Ve quién llegó, quién llegó tarde y quién faltó, y corrige una marca con su motivo. La marca anterior queda guardada.' },
        { id: 'horarios', t: 'Armar los horarios', quien: 'el encargado o el dueño', propuesto: true,
          que: 'Arma el horario de la semana de cada sede y cambia un turno.' },
        { id: 'aprobar-permisos', t: 'Aprobar vacaciones y permisos', quien: 'el encargado o el dueño', propuesto: true,
          que: 'Aprueba o rechaza los días que pide cada persona. Lo que él mismo pide lo aprueba otra persona.' },
        { id: 'ver-sueldos', t: 'Ver los sueldos', quien: 'el dueño', propuesto: true,
          que: 'Ve cuánto gana cada persona y su boleta de pago. Son datos delicados: cada vez que alguien los abre, queda anotado.' },
        { id: 'planilla', t: 'Calcular y pagar la planilla', soloDueno: true, quien: 'el dueño', propuesto: true,
          que: 'Cierra la planilla del mes, la paga desde una caja, Yape o el banco y entrega las boletas de pago.' } ] },
      { grupo: 'Su negocio', items: [
        { id: 'reclamos', t: 'Responder el Libro de Reclamaciones', quien: 'el encargado o el dueño', propuesto: true,
          que: 'Lee los reclamos y las quejas que dejan sus clientes y les responde dentro del plazo.' },
        { id: 'ajustes', t: 'Confirmar la situación tributaria, el plan y las reglas de la tienda', soloDueno: true,
          que: 'Confirma su régimen ante SUNAT, cambia de plan y cambia las reglas de su tienda.',
          segun: { contador: 'Lee' },
          explica: { contador: 'Ve la situación tributaria, el plan y las reglas de la tienda, pero no puede cambiarlos.' } },
        { id: 'equipo', t: 'Crear sedes, cajas, roles e integrantes', grave: true, soloDueno: true,
          que: 'Abre sedes y cajas, invita personas, les da un rol o las da de baja.',
          segun: { encargado: 'Integrantes de su sede' },
          explica: { encargado: 'Puede invitar personas a su propia sede. No crea sedes, cajas ni roles, ni suma gente a otras sedes.' } },
        { id: 'aparato', t: 'Vincular un aparato a una caja', que: 'Conecta una computadora o un celular a una caja para vender desde ahí.' },
        // Ola 4, «Canales» y «Tienda en línea»
        { id: 'canales', t: 'Conectar sus canales y su tienda en línea', propuesto: true,
          que: 'Conecta el WhatsApp y el Instagram del negocio, activa o apaga la tienda en línea y decide qué prendas se publican.' } ] }
    ],
    // Qué permiso pide cada acción que cambia algo, por su nombre: el «data-accion» de un botón
    // o el «accion» de una fila de menú. El núcleo lo usa en tres sitios: no dibuja el botón,
    // no pone la fila en el menú y, si el clic llega igual, no lo ejecuta y dice por qué.
    // Así una pantalla nueva no tiene que acordarse de esconder cada botón: agrega su fila aquí.
    // El valor: un permiso; «alguno», basta uno de varios; «negocio», además un rol de todo el
    // negocio (el encargado suma gente a su sede, pero no crea roles ni decide por el negocio);
    // «accion», lo mismo que pide otra fila. Lo que depende del caso (el PIN de un descuento,
    // quién aprueba su propio ajuste) lo sigue resolviendo su pantalla. Comprar y pagar a
    // proveedores agregan sus filas en compras.js, junto a su permiso.
    permisosAcciones: {
      // Su equipo
      'invitar': 'equipo', 'volver-invitar': 'equipo', 'reenviar-invitacion': 'equipo', 'cambiar-rol': 'equipo',
      'cerrar-sesiones': 'equipo', 'desbloquear-pin': 'equipo', 'revision-lista': 'equipo', 'rafaga-revisada': 'equipo', 'menu-miembro': 'equipo',
      'crear-rol': { permiso: 'equipo', negocio: true }, 'editar-rol': { accion: 'crear-rol' }, 'invitar-contador': { accion: 'crear-rol' },
      'soporte-si': { accion: 'crear-rol' }, 'soporte-no': { accion: 'crear-rol' }, 'soporte-cortar': { accion: 'crear-rol' },
      'editar-sede': 'ajustes', 'modulos-todo': 'ajustes', 'modulos-basico': 'ajustes', 'modulo-prender': 'ajustes',
      // Vender y cobrar
      'nuevo-cliente': 'vender', 'vender-a': 'vender', 'registrar-cobro': 'vender', 'recordar-cobro': 'vender', 'recordar': 'vender',
      'vale-crear': 'vender', 'menu-venta': 'vender',
      // Comprobantes y guías. La nota de crédito a mano la empieza quien vende y la autoriza un PIN (emitir.js)
      'o2-nota-mano': 'vender', 'o2-corregir': 'vender', 'o2-reenviar': 'vender', 'o2-reenviar-todo': 'vender', 'o2-reintentar': 'vender', 'o2-baja': 'vender',
      'o2-g-emitir': { alguno: ['vender', 'trasladar', 'stock'] }, 'o2-t-ancho': 'aparato',
      // Productos y stock
      'nuevo-atributo': 'productos', 'editar-atributo': 'productos', 'confirmar-llegada': 'stock', 'pasar-stock': 'trasladar',
      // Descargar una lista entera. Los reportes los descarga quien los ve
      'exportar-ventas': 'exportar', 'lote-exportar': 'exportar', 'exportar-prod': 'exportar', 'exportar-terceros': 'exportar',
      'exportar-compras': 'exportar', 'exportar-cobros': 'exportar', 'pp-exportar': 'exportar'
    },
    // Lo mismo para una pantalla entera: sin el permiso, muestra un candado y los botones que
    // llevan a ella no salen. Una ruta que termina en guion vale para todo lo que empieza así.
    // «boton»: adónde se ofrece ir desde el candado.
    permisosRutas: {
      'equipo': { pide: 'equipo', titulo: 'Su equipo', activo: 'equipo', texto: 'Su cuenta, su contraseña y sus aparatos están en «Su cuenta y seguridad».', boton: ['seguridad', 'Ver su cuenta'] },
      // El menú no muestra «Roles y permisos» a quien no maneja el equipo: la pantalla tampoco se abre escribiendo la dirección
      'roles': { pide: 'equipo', titulo: 'Roles y permisos', activo: 'equipo', texto: 'Si necesita algo que su rol no trae, pídaselo al dueño.', boton: ['inicio', 'Ir a Inicio'] },
      'soporte': { pide: { accion: 'soporte-si' }, titulo: 'Soporte de Coddvisor', activo: 'ajustes', texto: 'Si necesita ayuda, escríbanos desde «Ayuda».', boton: ['ayuda', 'Ir a Ayuda'] },
      'guia-nueva': { pide: { accion: 'o2-g-emitir' }, titulo: 'Nueva guía de remisión', activo: 'guias', boton: ['guias', 'Ver las guías'] },
      'guia-nueva-': { pide: { accion: 'o2-g-emitir' }, titulo: 'Nueva guía de remisión', activo: 'guias', boton: ['guias', 'Ver las guías'] }
    },
    // La gente del negocio. «pin»: cómo está el PIN de cada caja. «aparatos»: sesiones abiertas.
    // «principal»: el dueño principal; siempre hay uno y solo uno (RF-NEG-04).
    equipo: [
      { id: 'rq', rol: 'dueno', sedes: 'todas', situacion: 'activa', principal: true, desde: -400, ultimo: [0, '08:12'],
        aparatos: [['Computadora de la casa', 0, '08:12'], ['Celular', -1, '21:40']] },
      { id: 'jq', rol: 'dueno', sedes: 'todas', situacion: 'activa', desde: -400, ultimo: [-1, '21:05'],
        aparatos: [['Celular', -1, '21:05']] },
      { id: 'dr', rol: 'encargado', sedes: ['gam'], situacion: 'activa', desde: -210, ultimo: [0, '15:40'],
        pin: { 'caja-gam': 'listo' }, aparatos: [['Computadora del mostrador', 0, '15:40']] },
      { id: 'lc', rol: 'vendedor', sedes: ['gam', 'oli'], situacion: 'activa', desde: -95, ultimo: [-1, '19:58'],
        pin: { 'caja-gam': 'listo', 'caja-oli': 'bloqueado' }, aparatos: [['Celular de la tienda', -1, '19:58']] },
      { id: 'inv-contador', correo: 'estudio.contable@correo.ejemplo', rol: 'contador', sedes: 'todas', situacion: 'pendiente', invitado: [-2, '10:05'] },
      { id: 'pv', rol: 'vendedor', sedes: ['oli'], situacion: 'baja', desde: -300, baja: [-40, '18:00'] }
    ],
    // La invitación vale una sola vez y vence. El plazo es un dato del sistema.
    invitacionDias: 7,
    soporte: {
      pedido: { caso: 'C-10482', motivo: 'Usted nos escribió que una boleta de ayer no aparece en SUNAT. Queremos revisar por qué.',
        ver: ['Las ventas de esta semana', 'Cómo se enviaron sus comprobantes a SUNAT'], pedida: [0, '10:15'], quien: 'Ana, de soporte' },
      venceHoras: 48, horas: [24, 48, 72],
      antes: [{ caso: 'C-09817', motivo: 'Revisar una compra que no sumaba al stock', desde: [-34, '16:20'], hasta: [-33, '11:02'], como: 'Solo ver', quien: 'Jorge, de soporte' }]
    },
    // Cada cuánto se revisa quién entra al negocio, en meses
    revisarAccesos: 6,

    // El panel de reglas de la tienda (RF-REG-01): cada regla nace con su valor de fábrica y el
    // dueño la cambia cuando quiera. El encargado la ve y no la cambia. Ninguna vive en el programa.
    // Una regla que pide un PIN guarda el permiso que debe tener quien autoriza.
    // «tipo»: monto, pct, dias, si-no u opcion. «propuesto»: el requerimiento todavía no lo confirma.
    reglas: [
      { grupo: 'Cobros', items: [
        { id: 'yape-confirmar', t: 'Desde cuánto un cobro por Yape queda por confirmar', d: 'Uno menor queda cobrado al registrar. Uno mayor espera que alguien vea que llegó.', tipo: 'monto', fabrica: 200, req: 'RF-VEN-06' },
        { id: 'saldo', t: 'Dejar saldo por cobrar', d: 'Siempre con fecha de pago y sin interés.', tipo: 'opcion', fabrica: 'libre', req: 'RF-VEN-07',
          opciones: [['libre', 'Sin pedir permiso'], ['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño']] },
        { id: 'limite-saldo', t: 'Límite de saldo por cliente', d: 'Cuánto puede deber cada cliente, si usted lo pone.', tipo: 'opcion', fabrica: 'no', req: 'RF-VEN-07',
          opciones: [['no', 'Apagado'], ['avisa', 'Avisa si lo pasa'], ['permiso', 'Pide permiso si lo pasa']] },
        { id: 'vendedor-cobra', t: 'El vendedor cobra desde su celular', d: 'Si no, arma la venta en el piso y la cobra la caja.', tipo: 'si-no', fabrica: false, req: 'RF-NEG-09' } ] },
      { grupo: 'Descuentos y permisos', items: [
        { id: 'tope-vendedor', t: 'Tope de descuento del vendedor', d: 'Hasta ahí descuenta sin pedir nada.', tipo: 'pct', fabrica: 0.1, req: 'RF-VEN-03' },
        // EX-27 (9-dic-2026): las trabas vienen apagadas de fábrica («No se pide, queda anotado») y el dueño las prende.
        // Desde ese día lo dicen también sus requerimientos (RF-VEN-04, RF-REV-04 y la tabla de RF-REG-01): por eso
        // estas cuatro ya no llevan «propuesto». Las demás trabas lo siguen llevando: su requerimiento no las confirma
        { id: 'pasar-tope', t: 'Pasar el tope de descuento', tipo: 'opcion', fabrica: 'no', req: 'RF-VEN-04',
          opciones: [['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']] },
        { id: 'anular', t: 'Anular una venta', tipo: 'opcion', fabrica: 'no', req: 'RF-VEN-04',
          opciones: [['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']] },
        { id: 'vendedor-costo', t: 'El vendedor ve el costo y la ganancia', tipo: 'si-no', fabrica: false, req: 'RF-NEG-05' } ] },
      { grupo: 'Cambios y devoluciones', items: [
        { id: 'plazo-cambios', t: 'Plazo para cambios', d: 'Fuera de plazo, el sistema lo avisa.', tipo: 'dias', fabrica: 7, req: 'RF-REV-04' },
        // EX-27: lo que pide un cambio fuera de plazo es una regla aparte, apagada de fábrica como toda traba
        { id: 'cambio-fuera-plazo', t: 'Aceptar un cambio fuera de plazo', d: 'Un cambio o una devolución después del plazo.', tipo: 'opcion', fabrica: 'no', req: 'RF-REV-04',
          opciones: [['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']] },
        { id: 'devolver-dinero', t: 'Devolver dinero', tipo: 'opcion', fabrica: 'no', req: 'RF-REV-04',
          opciones: [['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado'], ['nunca', 'Esta tienda no devuelve dinero']] } ] },
      { grupo: 'Stock', items: [
        { id: 'sin-stock', t: 'Vender una prenda que el sistema dice que no hay', d: 'Por ejemplo, si la tiene en la mano.', tipo: 'opcion', fabrica: 'aviso', req: 'RF-CAT-10',
          opciones: [['aviso', 'Se vende y queda un aviso'], ['permiso', 'Pide autorización']] } ] },
      { grupo: 'La caja', items: [
        { id: 'tolerancia', t: 'Diferencia que se acepta al cerrar la caja', d: 'En efectivo. Hasta ahí cierra sin pedir explicación; igual queda anotada.', tipo: 'monto', fabrica: 0.5, req: 'RF-CAJ-04' },
        { id: 'cajero-esperado', t: 'El vendedor o cajero ve lo esperado antes de contar', d: 'Contar sin verlo evita ajustar la cuenta a lo esperado.', tipo: 'si-no', fabrica: false, req: 'RF-CAJ-04' } ] },
      { grupo: 'Comprobantes y régimen', items: [
        { id: 'talonario-numero', t: 'Anotar el número de la boleta de talonario', d: 'Solo para el Nuevo RUS con boletas de papel.', tipo: 'si-no', fabrica: false, req: 'RF-TRI-04' },
        { id: 'aviso-regimen', t: 'A quién le llega el aviso de régimen', d: 'Cuando algo no cabe en su régimen, como una segunda sede.', tipo: 'opcion', fabrica: 'ajustes', req: 'RF-TRI-05',
          opciones: [['ajustes', 'Solo al dueño'], ['autorizar', 'Al dueño y a los encargados']] },
        { id: 'cupo-cajas', t: 'Pasar el cupo de cajas de su plan', tipo: 'opcion', fabrica: 'avisa', req: 'RF-PLA-02', propuesto: true,
          opciones: [['avisa', 'Deja abrir la caja y le avisa']] } ] }
    ],

    rubros: ['Bodega o minimarket', 'Restaurante o menú', 'Librería, bazar o regalos', 'Distribuidora por mayor', 'Ropa y calzado',
      'Costura, panadería o carpintería', 'Venta por redes o catálogo', 'Taller mecánico o repuestos', 'Ferretería y materiales',
      'Puesto de mercado', 'Peluquería o salón de belleza', 'Botica o farmacia', 'Otro'],
    // Lo que el molde de cada rubro deja listo. Solo ropa y calzado tiene molde por ahora.
    moldes: { 'Ropa y calzado': 'Le dejamos listas las tallas de ropa y de calzado, los colores y categorías como polos, jeans y zapatillas. Puede cambiarlas cuando quiera.' },
    regimenes: ['Nuevo RUS', 'Régimen Especial (RER)', 'Régimen MYPE Tributario', 'Régimen General'],
    // Lo que cabe en cada régimen, con su vigencia y su norma (RF-TRI-05). Son datos de una ley:
    // si cambian, se agrega una fila nueva desde su fecha y el programa no se toca.
    // «topes»: en el Nuevo RUS son cuatro y cada uno se mide por separado, ventas y compras, del año
    // y de cada mes; basta que una cifra pase el suyo para que ese mes ya no quepa (D. Leg. 937,
    // art. 3.1; los montos rigen desde 2017 por el D. Leg. 1270). «siPasa»: dónde queda el negocio
    // si ese mes no elige otro régimen (art. 12.1). «avisarAl»: desde qué parte de cada tope se
    // avisa; no es de la ley, es de Coddvisor.
    limitesRegimen: [
      { regimen: 'Nuevo RUS', desde: [2017, 0, 1], sedes: 1, avisarAl: 0.8, siPasa: 'Régimen General',
        norma: 'artículo 3.1 del Decreto Legislativo 937',
        topes: [
          { cifra: 'ventas', periodo: 'anio', monto: 96000 },
          { cifra: 'ventas', periodo: 'mes', monto: 8000 },
          { cifra: 'compras', periodo: 'anio', monto: 96000 },
          { cifra: 'compras', periodo: 'mes', monto: 8000 }
        ] }
    ],
    // Lo que la tienda de ejemplo vendió y compró este año antes de los días de ejemplo (las ventas
    // empiezan 30 días atrás y las compras, 58), para sumar el año y cada mes. Cada fila cuenta en el
    // mes de su fecha (RF-TRI-05)
    antesDeLosEjemplos: [
      { fecha: [2026, 0, 1], ventas: 27900, compras: 16400 },
      { fecha: [2026, 1, 1], ventas: 24600, compras: 19800 },
      { fecha: [2026, 2, 1], ventas: 35200, compras: 18600 },
      { fecha: [2026, 3, 1], ventas: 29400, compras: 24300 },
      { fecha: [2026, 4, 1], ventas: 42700, compras: 21500 },
      { fecha: [2026, 5, 1], ventas: 33100, compras: 27900 },
      { fecha: [2026, 6, 1], ventas: 52800, compras: 17200 },
      { fecha: [2026, 7, 1], ventas: 32500, compras: 18900 },
      { fecha: [2026, 8, 1], ventas: 30200, compras: 22600 },
      { fecha: [2026, 9, 1], ventas: 38840, compras: 0 },
      { fecha: [2026, 10, 1], ventas: 5600, compras: 0 }
    ],

    // El plan es un dato aparte del régimen (RF-PLA-01). Sus derechos y su precio también son
    // datos (RF-PLA-02): el programa lee «cajas», «sedes» o «funciones», nunca el nombre del plan.
    // En la maqueta los planes, sus derechos y sus precios son de ejemplo. Un derecho en null
    // no tiene tope. «aMedida»: se cotiza con el negocio. «prueba»: días para probarlo gratis.
    /* Los cuatro planes de la brújula (sección 13.2, decisión de la fundadora del 11-dic-2026, hipótesis para
       pilotos): todos traen todas las funciones y lo que cambia es la intensidad, lo que el negocio opera a la vez
       (cajas, sedes, integrantes) y lo que nos cuesta por unidad (comprobantes, preguntas a la IA y WhatsApp que
       envía el sistema). El régimen nunca cambia el precio. «prueba»: los 30 días para probar el plan siguiente.
       El precio al año es de ejemplo (dos meses gratis). Antes había Básico, Pro, Premium y Personalizado, que
       escondían pantallas: están en el historial. */
    planes: [
      { id: 'p1', nombre: 'Básico', para: 'Para empezar a vender', precio: { mes: 0, anio: 0 },
        derechos: { cajas: 1, sedes: 1, equipo: 3, comprobantes: 100, ia: 30, whatsapp: 4 }, funciones: ['separar', 'cotizaciones', 'promos', 'comisiones', 'reposicion', 'conteos', 'sedes', 'pagos', 'gastos', 'personal', 'roles-medida', 'informes', 'metas', 'aprobaciones', 'contratos', 'cupones', 'precios-lote', 'xml-compras', 'canales', 'abastecimiento', 'planilla', 'bitacora', 'a-medida', 'automatizaciones', 'integraciones', 'fidelidad', 'bancos'], extras: false, prueba: null,
        soporte: 'Guías, comunidad y una persona para trabas' },
      { id: 'p2', nombre: 'Emprende', para: 'Para la segunda caja o el RUC', precio: { mes: 49.9, anio: 499 },
        derechos: { cajas: 2, sedes: 1, equipo: 5, comprobantes: 1000, ia: 200, whatsapp: 100 }, funciones: ['separar', 'cotizaciones', 'promos', 'comisiones', 'reposicion', 'conteos', 'sedes', 'pagos', 'gastos', 'personal', 'roles-medida', 'informes', 'metas', 'aprobaciones', 'contratos', 'cupones', 'precios-lote', 'xml-compras', 'canales', 'abastecimiento', 'planilla', 'bitacora', 'a-medida', 'automatizaciones', 'integraciones', 'fidelidad', 'bancos'], extras: false, prueba: 30,
        soporte: 'Chat escrito' },
      { id: 'p3', nombre: 'Negocio', para: 'Para varias cajas y dos sedes', precio: { mes: 99.9, anio: 999 },
        derechos: { cajas: 4, sedes: 2, equipo: 15, comprobantes: 4000, ia: 600, whatsapp: 500 }, funciones: ['separar', 'cotizaciones', 'promos', 'comisiones', 'reposicion', 'conteos', 'sedes', 'pagos', 'gastos', 'personal', 'roles-medida', 'informes', 'metas', 'aprobaciones', 'contratos', 'cupones', 'precios-lote', 'xml-compras', 'canales', 'abastecimiento', 'planilla', 'bitacora', 'a-medida', 'automatizaciones', 'integraciones', 'fidelidad', 'bancos'], extras: false, prueba: 30,
        soporte: 'Una persona por WhatsApp' },
      { id: 'p4', nombre: 'Empresa', para: 'Para muchas cajas y sedes', precio: { mes: 249.9, anio: 2499 },
        derechos: { cajas: 10, sedes: 5, equipo: 50, comprobantes: 15000, ia: 2000, whatsapp: 2000 }, funciones: ['separar', 'cotizaciones', 'promos', 'comisiones', 'reposicion', 'conteos', 'sedes', 'pagos', 'gastos', 'personal', 'roles-medida', 'informes', 'metas', 'aprobaciones', 'contratos', 'cupones', 'precios-lote', 'xml-compras', 'canales', 'abastecimiento', 'planilla', 'bitacora', 'a-medida', 'automatizaciones', 'integraciones', 'fidelidad', 'bancos'], extras: false, prueba: 30,
        soporte: 'Una persona, con prioridad' }
    ],
    planDelNegocio: 'p3',
    // Cómo se nombra cada derecho del plan. «extra»: lo que suma un extra y su precio al mes (hoy ningún plan lleva extras).
    derechos: [
      { id: 'cajas', uno: 'caja vendiendo a la vez', varios: 'cajas vendiendo a la vez', uso: 'Cajas abiertas a la vez', porDia: true },
      { id: 'sedes', uno: 'sede', varios: 'sedes', uso: 'Sedes' },
      { id: 'equipo', uno: 'integrante con acceso propio', varios: 'integrantes con acceso propio', uso: 'Integrantes con acceso propio' },
      { id: 'comprobantes', uno: 'comprobante al mes', varios: 'comprobantes al mes', uso: 'Comprobantes este mes' },
      { id: 'ia', uno: 'pregunta a la IA al mes', varios: 'preguntas a la IA al mes', uso: 'Preguntas a la IA este mes' },
      { id: 'whatsapp', uno: 'WhatsApp del sistema al mes', varios: 'WhatsApp del sistema al mes', uso: 'WhatsApp que envió el sistema este mes' }
    ],
    // Lo que el negocio de ejemplo ya usó este mes de lo que tiene tope por costo
    usoDelMes: { ia: 12, whatsapp: 2 },

    /* Cómo se ve el menú (propuesta del 11-dic-2026, a pedido de la fundadora). Las tres vistas traen las mismas
       funciones; cambia cuántas filas y grupos muestra el menú. Lo que una vista no muestra se abre igual desde el
       buscador o con un enlace, y quien administra pasa a la completa con «Ver todas las opciones».
       «filas»: el menú sin grupos, [ruta, nombre en esta vista]. «grupos»: menos grupos, con las filas de todos los
       días. Una vista sin «filas» ni «grupos» es el menú completo. Las filas son rutas del menú completo (NAV). */
    vistas: [
      { id: 'sencilla', t: 'Sencilla', d: 'Lo justo para vender y saber cuánto gana: vender, sus ventas, la caja, gastos, compras, productos y reportes. Como el Básico sin RUC.',
        filas: [['venta-nueva', 'Vender'], ['ventas', 'Ventas hechas'], ['cobros-dinero', 'Caja'], ['gastos', 'Gastos'], ['compras', 'Compras'], ['productos', 'Productos'], ['reportes', 'Reportes']] },
      { id: 'agrupada', t: 'Agrupada', d: 'Lo de todos los días, juntado en seis grupos: ventas, compras y mercadería, productos, dinero, reportes, y sus clientes y su equipo.',
        grupos: [
          { id: 'ventas', i: 'store', t: 'Ventas', abierto: true, filas: ['venta-nueva', 'ventas', 'comprobantes', 'cotizaciones', 'separaciones', 'vales'] },
          { id: 'compras', i: 'shopping-bag', t: 'Compras y mercadería', filas: ['compras', 'stock-ajustes', 'conteos', 'traslados', 'guias'] },
          { id: 'productos', i: 'package', t: 'Productos', filas: ['productos', 'atributos', 'promociones', 'etiquetas'] },
          { id: 'dinero', i: 'wallet', t: 'Dinero', filas: ['cobros', 'cobros-debe', 'pagos-proveedores', 'cobros-dinero', 'gastos', 'flujo-de-caja'] },
          { id: 'reportes', i: 'chart', t: 'Reportes', filas: ['reportes', 'reportes-dia', 'reportes-inventario', 'reportes-compras', 'reportes-asientos'] },
          { id: 'personal', i: 'users', t: 'Clientes y equipo', filas: ['clientes', 'equipo', 'roles', 'personal', 'asistencia', 'reclamos', 'vencimientos'] }
        ] },
      { id: 'completa', t: 'Completa', d: 'Todas las pantallas, en sus diez grupos.' }
    ],
    // La vista que viene de fábrica para cada tipo de negocio. Cada negocio la cambia cuando quiera
    vistaPorRegimen: [['Sin RUC', 'sencilla'], ['Nuevo RUS', 'agrupada'], ['Régimen Especial (RER)', 'agrupada'], ['Régimen MYPE Tributario', 'agrupada'], ['Régimen General', 'completa']],
    vistaSinRegimen: 'completa',
    // La tienda de ejemplo ya eligió ver todo, para que la maqueta muestre todas las pantallas
    vistaDelNegocio: 'completa',
    // Lo que trae cada plan además de sus derechos. Lo básico va en todos (abajo).
    // «rutas»: las pantallas que esa función abre; una que termina en guion vale para sus fichas.
    funcionesPlan: [
      // Con el plan Pro: lo que pide una tienda que crece
      { id: 'separar', t: 'Separaciones y vales', d: 'Separe prendas con un adelanto y devuelva con un vale que su cliente usa después.', rutas: ['separaciones', 'separacion-', 'vales', 'vale-'] },
      { id: 'cotizaciones', t: 'Cotizaciones', d: 'Mande su precio por escrito a quien compra por mayor y pase la cotización a venta con un toque.', rutas: ['cotizaciones', 'cotizacion-'] },
      { id: 'promos', t: 'Promociones y precio por mayor', d: 'Arme ofertas con fecha de inicio y de fin, dos por uno, descuento por cantidad y precio por mayor. El punto de venta las aplica solo.', rutas: ['promociones', 'promocion-'] },
      { id: 'comisiones', t: 'Comisiones de sus vendedores', d: 'Vea cuánto le toca a cada vendedor por lo que vendió, con la regla que usted ponga, y descuente lo que se devolvió.', rutas: ['comisiones'] },
      { id: 'reposicion', t: 'Reposición y órdenes de compra', d: 'Vea qué modelo, talla y color se le está acabando en cada sede, arme el pedido y mande la orden a su proveedor.', rutas: ['reposicion', 'ordenes-compra', 'oc-', 'pedidos-internos'] },
      { id: 'conteos', t: 'Conteos de inventario', d: 'Cuente su tienda por partes desde el celular y apruebe las diferencias.', rutas: ['conteos', 'conteo-'] },
      { id: 'sedes', t: 'Traslados y guías de remisión', d: 'Mueva mercadería entre sus sedes y despache con su guía de remisión electrónica.', rutas: ['traslados', 'traslado-', 'guias', 'guia-', 'vehiculos'] },
      { id: 'pagos', t: 'Pagos a proveedores', d: 'Vea todo lo que debe, pague varias compras a la vez y programe sus pagos.', rutas: ['pagos-proveedores'] },
      { id: 'gastos', t: 'Gastos y flujo de caja', d: 'Lleve sus gastos por tipo, los fijos que se repiten cada mes y cuánto dinero tendrá las próximas semanas.', rutas: ['gastos', 'flujo-de-caja'] },
      { id: 'personal', t: 'Personal, asistencia y horarios', d: 'Lleve a su gente: quién trabaja con usted, a qué hora entra y sale, sus horarios, sus vacaciones y sus permisos.', rutas: ['personal', 'trabajador-', 'asistencia', 'horarios', 'vacaciones'] },
      { id: 'roles-medida', t: 'Roles a medida', d: 'Arme sus propios roles, con los permisos que usted elija, además de los cuatro que vienen de fábrica.', rutas: [] },
      { id: 'informes', t: 'Reportes de inventario, compras y clientes', d: 'Vea cuánto vale su stock y qué no se mueve, a quién le compra más y qué clientes vuelven.', rutas: ['reportes-inventario', 'reportes-compras', 'reportes-clientes'] },
      { id: 'metas', t: 'Metas de venta', d: 'Ponga una meta por sede y por vendedor, y vea cada día cuánto falta para llegar.', rutas: ['metas'] },
      { id: 'aprobaciones', t: 'Aprobaciones a distancia', d: 'Decida qué compras, gastos y ajustes de stock grandes piden su visto bueno, y apruébelos desde su celular.', rutas: ['aprobaciones'] },
      { id: 'contratos', t: 'Contratos, adelantos y préstamos', d: 'Arme el contrato de cada trabajador, renuévelo a tiempo y lleve sus adelantos de sueldo y sus préstamos, que se descuentan solos.', rutas: ['adelantos', 'contratos', 'contrato-'] },
      { id: 'cupones', t: 'Cupones, packs y certificados de regalo', d: 'Reparta cupones con un código, arme packs como «3 polos por S/ 50» y venda certificados de regalo que se canjean en su tienda.', rutas: [] },
      { id: 'precios-lote', t: 'Cambiar precios en lote', d: 'Suba o baje el precio de muchos productos a la vez, vea cómo queda su ganancia antes de aplicarlo y deshágalo si se equivocó.', rutas: [] },
      { id: 'xml-compras', t: 'Compras desde el XML de su proveedor', d: 'Suba el archivo de la factura de su proveedor y la compra se llena sola, con el costo exacto de cada prenda.', rutas: [] },
      // Con el plan Premium: varios canales, abastecimiento y la planilla
      { id: 'canales', t: 'WhatsApp, Instagram y tienda en línea', d: 'Reciba pedidos por WhatsApp, Instagram, su tienda en línea y las ferias, con el mismo stock de sus tiendas.', rutas: ['canales', 'pedidos', 'pedido-', 'tienda-en-linea', 'ferias', 'feria-'] },
      { id: 'abastecimiento', t: 'Importación, confección y consignación', d: 'Lleve el costo real de lo que importa, lo que manda a confeccionar y lo que tiene en consignación.', rutas: ['confeccion', 'orden-', 'consignaciones', 'importacion-'] },
      { id: 'planilla', t: 'Planilla y boletas de pago', d: 'Calcule el pago de cada mes con sus descuentos y aportes, entregue las boletas y prepare lo que se declara.', rutas: ['planilla', 'planilla-', 'boleta-pago-'] },
      { id: 'fidelidad', t: 'Puntos, sellos y campañas para sus clientes', d: 'Premie a quien vuelve con puntos o con una tarjeta de sellos, y escríbale por WhatsApp cuando llega la nueva colección.', rutas: ['puntos', 'campanas', 'campana-'] },
      { id: 'bancos', t: 'Bancos y conciliación', d: 'Suba el estado de cuenta de su banco y vea en minutos qué cobros y pagos cuadran y cuáles faltan.', rutas: ['bancos', 'conciliacion-'] },
      { id: 'bitacora', t: 'Historial de todo lo que cambió', d: 'Quién hizo qué y cuándo en todo su negocio: precios, stock, cajas, permisos y ajustes.', rutas: ['bitacora'] },
      { id: 'a-medida', t: 'Campos y documentos a su medida', d: 'Agregue sus propios datos a productos, clientes y ventas, y ponga su logo, sus colores y sus textos en cada documento.', rutas: ['ajustes-campos', 'ajustes-plantillas', 'ajustes-plantilla-'] },
      { id: 'automatizaciones', t: 'Automatizaciones', d: 'Tareas que se hacen solas: recordar un cobro, avisar el poco stock o mandarle el resumen del día.', rutas: ['automatizaciones', 'automatizacion-'] },
      { id: 'integraciones', t: 'Integraciones', d: 'Conecte Coddvisor con su contador, sus hojas de cálculo y otros sistemas.', rutas: ['integraciones', 'integracion-'] }
    ],
    // Lo básico: lo trae cualquier plan, también el gratis, y no se apaga
    incluidoEnTodos: ['Punto de venta, también sin internet', 'Boleta, factura y nota de crédito electrónicas', 'Productos con tallas y colores', 'Compras y stock',
      'Clientes y proveedores', 'Caja, cobros y pagos', 'Reportes de ventas y ganancia', 'Los cuatro roles de fábrica', 'Libro de Reclamaciones',
      'Descargar todos sus datos', 'Copias de seguridad cada día'],
    /* Los módulos básicos: lo que trae cualquier plan. Con las funciones de arriba forman la lista de
       «Módulos» de Ajustes, donde el dueño prende lo que usa y apaga lo que no. «fijo»: no se apaga,
       porque sin eso no se puede vender. «rutas»: las pantallas que trae, como en funcionesPlan. */
    modulosBase: [
      { id: 'vender', t: 'Punto de venta y ventas', d: 'Vender, cobrar, devolver y entregar sus comprobantes.', rutas: ['venta-nueva', 'ventas', 'comprobantes'], fijo: true },
      { id: 'productos', t: 'Productos y stock', d: 'Su catálogo con tallas y colores, y cuánto tiene de cada uno.', rutas: ['productos', 'atributos', 'stock-ajustes'], fijo: true },
      { id: 'compras', t: 'Compras', d: 'La mercadería que ingresa y lo que le debe a sus proveedores.', rutas: ['compras'], fijo: true },
      { id: 'clientes', t: 'Clientes y proveedores', d: 'A quién le vende, a quién le compra y lo que le deben.', rutas: ['clientes'], fijo: true },
      { id: 'cobros', t: 'Caja, cobros y pagos', d: 'Sus cajas, Yape y banco, y el cierre del día.', rutas: ['cobros', 'cobros-'], fijo: true },
      { id: 'reportes', t: 'Reportes de ventas y ganancia', d: 'Cuánto vendió, cuánto ganó y qué se vende más.', rutas: ['reportes', 'reportes-'], fijo: true },
      { id: 'etiquetas', t: 'Etiquetas con código de barras', d: 'Imprima las etiquetas de sus prendas para vender con la lectora.', rutas: ['etiquetas', 'etiqueta-'] },
      { id: 'reclamos', t: 'Libro de Reclamaciones', d: 'Reciba reclamos con un código QR en su mostrador y respóndalos a tiempo.', rutas: ['reclamos', 'reclamo-'] },
      { id: 'vencimientos', t: 'Vencimientos del negocio', d: 'Le avisa antes de que venza su licencia, su certificado de Defensa Civil o su contrato de alquiler.', rutas: ['vencimientos'] }
    ],
    // Lo que los módulos nuevos avisan en Inicio: el nombre de la función de cada uno (C.avisos…) y
    // cuántos renglones salen de cada módulo como máximo
    avisosDeModulos: ['avisosPersonal', 'avisosTrabajadores', 'avisosAsistencia', 'avisosPlanilla', 'avisosGestion', 'avisosGastos', 'avisosReclamos', 'avisosVencimientos', 'avisosAprobaciones', 'avisosMetas', 'avisosAutomatizaciones', 'avisosPagosCelular', 'avisosContratos', 'avisosBancos', 'avisosCampanas', 'avisosPedidosInternos', 'avisosPorEntregar', 'avisosClientes'],
    avisosPorModulo: 2,
    // Cuántos avisos de otras pantallas muestra Inicio de entrada; el resto se abre con «Ver todos» (propuesta)
    inicioOtrasMax: 8,
    // Cuántas funciones nuevas muestra la tarjeta de un plan antes de decir «y N más»
    planTarjetaMax: 6,
    // Lo que dice la tarjeta del plan que solo trae lo básico
    planBasicoTxt: 'Todas las funciones de Coddvisor',
    // Cómo se cobra el plan: el día del mes y los medios para pagarle a Coddvisor.
    cobroPlan: { dia: 1, medios: [['tarjeta', 'Tarjeta de crédito o débito', 'credit-card'], ['yape', 'Yape', 'smartphone'], ['transferencia', 'Transferencia', 'landmark']] },

    // Lo que se anota sin internet para completarlo después (RF-VEN-10). «venta»: se puede
    // decir de qué venta es; «pideVenta»: hace falta decirlo. «pide»: los datos, con su
    // rótulo, su ejemplo y, si es «true», que se puede dejar vacío.
    tiposNota: [
      { id: 'cambio', t: 'Cambio', frase: 'un cambio', icono: 'arrow-down-up', venta: true, pide: [['recibio', '¿Qué le trajo el cliente?', 'Polo básico M negro'], ['entrego', '¿Qué le entregó?', 'Polo básico L negro']] },
      { id: 'devolucion', t: 'Devolución', frase: 'una devolución', icono: 'undo', venta: true, pide: [['recibio', '¿Qué le trajo el cliente?', 'Jean slim 28 azul'], ['dinero', '¿Cuánto le devolvió? Si no devolvió, déjelo vacío', 'S/ 89.90', true]] },
      { id: 'anulacion', t: 'Anulación', frase: 'una anulación', icono: 'ban', venta: true, pideVenta: true, pide: [['motivo', '¿Por qué se anula?', 'Se cobró dos veces']] },
      { id: 'ingreso', t: 'Ingreso de mercadería', frase: 'un ingreso de mercadería', icono: 'truck', pide: [['detalle', '¿Qué llegó y de quién?', '12 polos M negro de Textiles Andinos']] },
      { id: 'ajuste', t: 'Ajuste de stock', frase: 'un ajuste de stock', icono: 'package', pide: [['detalle', '¿Qué prenda y por qué?', 'Una blusa S blanco manchada']] }
    ],

    // Los avisos que el negocio prende o apaga en Ajustes. «fijo»: cuida la cuenta y no se apaga.
    avisos: [
      { id: 'caja', icono: 'calculator', t: 'Una caja cerró con diferencia', d: 'Con el monto y quién la cerró.', cuando: 'una caja cierre con diferencia' },
      { id: 'vence', icono: 'hand-coins', t: 'Un cobro vence o ya venció', d: 'El día que vence y cada lunes mientras siga pendiente.', cuando: 'un cobro venza' },
      { id: 'compra', icono: 'truck', t: 'Falta ingresar una compra', d: 'Cuando la mercadería llegó y nadie la sumó al stock.', cuando: 'falte ingresar una compra' },
      { id: 'aparato', icono: 'shield-check', t: 'Alguien entra desde un aparato nuevo', d: 'Cuida su cuenta, por eso no se apaga.', cuando: 'alguien entre desde un aparato nuevo', fijo: true }
    ],

    // Los textos que el negocio puede cambiar en Ajustes. {cliente}, {monto}... se llenan solos.
    plantillas: {
      recordatorio: 'Hola {cliente}, le saluda {negocio}. Le recordamos que tiene {monto} pendiente de su compra del {fecha}. Puede pagar por Yape al 987 000 999 o en la tienda. ¡Gracias!'
    },

    categorias: [
      { id: 'polos', nombre: 'Polos y blusas', grupo: 'Ropa', icono: 'shirt' },
      { id: 'pantalones', nombre: 'Pantalones', grupo: 'Ropa', icono: 'shirt' },
      { id: 'casacas', nombre: 'Casacas y poleras', grupo: 'Ropa', icono: 'shirt' },
      { id: 'vestidos', nombre: 'Vestidos', grupo: 'Ropa', icono: 'shirt' },
      { id: 'zapatillas', nombre: 'Zapatillas', grupo: 'Calzado', icono: 'footprints' },
      { id: 'sandalias', nombre: 'Sandalias', grupo: 'Calzado', icono: 'footprints' },
      { id: 'botines', nombre: 'Botines', grupo: 'Calzado', icono: 'footprints' },
      { id: 'accesorios', nombre: 'Accesorios', grupo: 'Accesorios', icono: 'tag' }
    ],

    // Atributos. «separa» = cada valor lleva su propio stock (la talla, el color).
    // Los que no separan solo describen el producto (el material, la temporada).
    atributos: [
      { id: 'talla', nombre: 'Talla de ropa', separa: true, tipo: 'lista',
        valores: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
      { id: 'talla-pantalon', nombre: 'Talla de pantalón', separa: true, tipo: 'lista',
        valores: ['26', '28', '30', '32', '34', '36'] },
      { id: 'talla-calzado', nombre: 'Talla de calzado', separa: true, tipo: 'lista',
        valores: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44'] },
      // El color de cada valor es un dato del negocio: dibuja la muestra, no la pantalla.
      { id: 'color', nombre: 'Color', separa: true, tipo: 'color',
        valores: [
          ['negro', 'Negro', '#1F2023'], ['blanco', 'Blanco', '#F3F2EE'], ['marino', 'Azul marino', '#1E2A4A'],
          ['azul', 'Azul clásico', '#3B5B8C'], ['celeste', 'Celeste', '#8DB9DA'], ['gris', 'Gris jaspeado', '#A3A6AB'],
          ['olivo', 'Verde olivo', '#5E6B3A'], ['vino', 'Rojo vino', '#6E1F2E'], ['beige', 'Beige', '#D8C7A8'],
          ['camel', 'Camel', '#B07A45'], ['marron', 'Marrón', '#5A3A24'], ['rosa', 'Rosa palo', '#E3B7B0']
        ] },
      { id: 'material', nombre: 'Material', separa: false, tipo: 'lista',
        valores: ['Algodón', 'Denim', 'Lino', 'Cuero', 'Sintético', 'Poliéster'] },
      { id: 'temporada', nombre: 'Temporada', separa: false, tipo: 'lista',
        valores: ['Todo el año', 'Verano 2027', 'Invierno 2026'] },
      { id: 'para', nombre: 'Para quién', separa: false, tipo: 'lista',
        valores: ['Mujer', 'Hombre', 'Unisex', 'Niña', 'Niño'] }
    ],

    productos: [
      { id: 'polo-basico', nombre: 'Polo básico de algodón', codigo: 'POL-BAS', cat: 'polos', precio: 29.9, costo: 12.5,
        ejes: [['talla', ['S', 'M', 'L', 'XL']], ['color', ['negro', 'blanco', 'marino']]],
        datos: { material: 'Algodón', temporada: 'Todo el año', para: 'Unisex' }, base: 7 },
      { id: 'jean-slim', nombre: 'Jean slim de mujer', codigo: 'JEA-SLM', cat: 'pantalones', precio: 89.9, costo: 42,
        ejes: [['talla-pantalon', ['26', '28', '30', '32']], ['color', ['azul', 'negro']]],
        datos: { material: 'Denim', temporada: 'Todo el año', para: 'Mujer' }, base: 4 },
      { id: 'casaca-denim', nombre: 'Casaca denim clásica', codigo: 'CAS-DEN', cat: 'casacas', precio: 139, costo: 68,
        ejes: [['talla', ['S', 'M', 'L', 'XL']], ['color', ['azul', 'celeste']]],
        datos: { material: 'Denim', temporada: 'Invierno 2026', para: 'Unisex' }, base: 3 },
      { id: 'vestido-floral', nombre: 'Vestido floral de verano', codigo: 'VES-FLO', cat: 'vestidos', precio: 79.9, costo: 34,
        ejes: [['talla', ['XS', 'S', 'M', 'L']], ['color', ['beige', 'vino']]],
        datos: { material: 'Lino', temporada: 'Verano 2027', para: 'Mujer' }, base: 4 },
      { id: 'polera-capucha', nombre: 'Polera con capucha', codigo: 'POL-CAP', cat: 'casacas', precio: 69.9, costo: 31,
        ejes: [['talla', ['S', 'M', 'L', 'XL']], ['color', ['gris', 'olivo', 'negro']]],
        datos: { material: 'Algodón', temporada: 'Invierno 2026', para: 'Unisex' }, base: 4 },
      { id: 'blusa-lino', nombre: 'Blusa de lino', codigo: 'BLU-LIN', cat: 'polos', precio: 64.9, costo: 27,
        ejes: [['talla', ['XS', 'S', 'M', 'L']], ['color', ['blanco', 'rosa']]],
        datos: { material: 'Lino', temporada: 'Verano 2027', para: 'Mujer' }, base: 3 },
      { id: 'zapatilla-urbana', nombre: 'Zapatilla urbana', codigo: 'ZAP-URB', cat: 'zapatillas', precio: 159, costo: 78,
        ejes: [['talla-calzado', ['37', '38', '39', '40', '41', '42', '43']], ['color', ['blanco', 'negro']]],
        datos: { material: 'Sintético', temporada: 'Todo el año', para: 'Unisex' }, base: 3 },
      { id: 'sandalia-cuero', nombre: 'Sandalia de cuero', codigo: 'SAN-CUE', cat: 'sandalias', precio: 99, costo: 45,
        ejes: [['talla-calzado', ['35', '36', '37', '38', '39']], ['color', ['camel', 'negro']]],
        datos: { material: 'Cuero', temporada: 'Verano 2027', para: 'Mujer' }, base: 3 },
      { id: 'botin-chelsea', nombre: 'Botín chelsea', codigo: 'BOT-CHE', cat: 'botines', precio: 189, costo: 92,
        ejes: [['talla-calzado', ['38', '39', '40', '41', '42', '43']], ['color', ['negro', 'marron']]],
        datos: { material: 'Cuero', temporada: 'Invierno 2026', para: 'Hombre' }, base: 2 },
      { id: 'medias-pack', nombre: 'Medias deportivas, pack de 3', codigo: 'MED-DEP', cat: 'accesorios', precio: 19.9, costo: 7.5,
        ejes: [['color', ['blanco', 'negro']]],
        datos: { material: 'Algodón', temporada: 'Todo el año', para: 'Unisex' }, base: 14 },
      { id: 'gorra-bordada', nombre: 'Gorra bordada', codigo: 'GOR-BOR', cat: 'accesorios', precio: 34.9, costo: 12,
        ejes: [['color', ['negro', 'beige']]],
        datos: { material: 'Algodón', temporada: 'Todo el año', para: 'Unisex' }, base: 6 },
      { id: 'correa-cuero', nombre: 'Correa de cuero', codigo: 'COR-CUE', cat: 'accesorios', precio: 39.9, costo: 15,
        ejes: [],
        datos: { material: 'Cuero', temporada: 'Todo el año', para: 'Hombre' }, base: 9 }
    ],

    clientes: [
      { id: 'publico', nombre: 'Público general' },
      { id: 'carmen', nombre: 'Carmen Flores', doc: 'DNI', dni: '40000001', celular: '987 000 111', direccion: 'La Victoria', nota: 'Prefiere que le escriban por WhatsApp' },
      { id: 'juana', nombre: 'Juana Mamani', doc: 'DNI', dni: '40000002', celular: '987 000 222' },
      { id: 'luis', nombre: 'Luis Huamán', doc: 'DNI', dni: '40000003', celular: '987 000 333' },
      { id: 'milagros', nombre: 'Milagros Torres', doc: 'DNI', dni: '40000004', celular: '987 000 444' },
      { id: 'ramirez', nombre: 'Inversiones Ramírez E.I.R.L.', ruc: '20000000001', celular: '987 000 555' },
      { id: 'ayni', nombre: 'Boutique Ayni S.A.C.', ruc: '20000000002', celular: '987 000 666' }
    ],
    proveedores: [
      { id: 'andinos', nombre: 'Textiles Andinos S.A.C.', ruc: '20000000011', celular: '987 100 011', contacto: 'Marco', plazo: 30, vende: ['polo-basico', 'polera-capucha', 'blusa-lino', 'medias-pack'] },
      { id: 'pachacutec', nombre: 'Confecciones Pachacútec S.R.L.', ruc: '20000000012', celular: '987 100 012', contacto: 'Silvia', plazo: 30, vende: ['jean-slim', 'casaca-denim', 'vestido-floral'] },
      { id: 'norte', nombre: 'Calzados del Norte E.I.R.L.', ruc: '20000000013', celular: '987 100 013', contacto: 'Raúl', plazo: 15, vende: ['zapatilla-urbana', 'sandalia-cuero', 'botin-chelsea'] },
      { id: 'soldeoro', nombre: 'Distribuidora Sol de Oro', ruc: '20000000014', celular: '987 100 014', contacto: 'Doris', plazo: 0, vende: ['gorra-bordada', 'correa-cuero', 'medias-pack'] }
    ]
  };

  // Las ventas y compras de ejemplo se arman con un azar fijo: salen iguales cada vez.
  // Las que el inicio nombra van escritas a mano, al final.
  D.ventasAMano = [
    { cliente: 'juana', dia: -2, hora: '08:40', vendedor: 'dr', comp: 'boleta', credito: 1,
      lineas: [['sandalia-cuero', '37|camel', 1], ['vestido-floral', 'M|beige', 1], ['polo-basico', 'M|blanco', 2]] },
    { cliente: 'ramirez', dia: -2, hora: '09:47', vendedor: 'rq', comp: 'factura', credito: 7,
      lineas: [['polo-basico', 'M|negro', 6], ['polo-basico', 'L|negro', 4]] },
    { cliente: 'carmen', dia: -6, hora: '17:12', vendedor: 'lc', comp: 'boleta', credito: 15, cobrado: 60,
      lineas: [['casaca-denim', 'M|azul', 1], ['gorra-bordada', 'beige', 1]] },
    { cliente: 'luis', dia: -1, hora: '19:58', vendedor: 'dr', comp: 'boleta', credito: 4,
      lineas: [['zapatilla-urbana', '41|negro', 1]] },
    { cliente: 'ayni', dia: -12, hora: '11:05', vendedor: 'rq', comp: 'factura', credito: 15, cobrado: 300,
      lineas: [['blusa-lino', 'S|blanco', 3], ['blusa-lino', 'M|rosa', 3], ['vestido-floral', 'S|vino', 2]] },
    // Las dos que esperan en «Por resolver»: un Yape grande por confirmar y una venta sin stock
    { cliente: 'milagros', dia: 0, hora: '11:42', vendedor: 'lc', comp: 'boleta', yape: '804512', porConfirmar: true,
      lineas: [['casaca-denim', 'L|azul', 1], ['jean-slim', '28|azul', 1]] },
    { cliente: 'publico', dia: -1, hora: '17:25', vendedor: 'dr', comp: 'boleta', efectivo: true, sinStock: 0,
      lineas: [['zapatilla-urbana', '43|blanco', 1]] },
    // La del cambio que se anotó sin internet en Los Olivos
    { cliente: 'publico', dia: -3, hora: '16:10', vendedor: 'lc', comp: 'boleta', efectivo: true, sede: 'oli', nota: 0,
      lineas: [['polo-basico', 'M|negro', 1]] }
  ];

  // Lo que quedó pendiente y no es una venta: un cambio anotado sin internet (RF-VEN-10).
  // «venta»: la venta de «ventasAMano» que lleva la misma «nota». «linea» y «a»: lo que se cambia.
  D.notasAMano = [
    { dia: -1, hora: '18:40', quien: 'lc', sede: 'oli', caja: 'caja-oli', tipo: 'cambio', linea: 0, a: 'L|negro',
      datos: { recibio: 'Polo básico M negro', entrego: 'Polo básico L negro' } }
  ];

  // Lo que trae el archivo con todos los datos del negocio (RF-REP-03): una hoja por tema
  D.hojasExportar = [
    { id: 'ventas', icono: 'receipt', t: 'Ventas', d: 'Cada venta con sus prendas, quién atendió, quién cobró y su comprobante' },
    { id: 'cobros', icono: 'wallet', t: 'Cobros', d: 'Por medio de cobro, con su número de operación' },
    { id: 'stock', icono: 'package', t: 'Stock', d: 'Por prenda, talla, color y sede' },
    { id: 'movimientos', icono: 'arrow-down-up', t: 'Movimientos de stock', d: 'Compras, ajustes y ventas, con su motivo' },
    { id: 'costos', icono: 'tag', t: 'Costos', d: 'Lo que le costó cada prenda y lo que costó cada venta' },
    { id: 'caja', icono: 'calculator', t: 'Caja', d: 'Aperturas, cierres, gastos y pases de dinero' },
    { id: 'terceros', icono: 'users', t: 'Clientes y proveedores', d: 'Con lo que le deben y lo que usted debe' }
  ];
  // Cuántos días tiene una tienda que se va para descargar todo (RF-DAT-03). Depende de un abogado
  D.diasParaIrse = 30;

  // Lo que un aparato guardó sin internet y todavía no subió (RF-NEG-08). Si lo marcan como
  // perdido, estas ventas no se pierden: al intentar subirlas llegan a «Por resolver».
  D.aparatoSinSubir = {
    'caja-oli': [
      { dia: -1, hora: '19:46', vendedor: 'lc', comp: 'boleta', lineas: [['polo-basico', 'S|blanco', 2]] },
      { dia: -1, hora: '19:55', vendedor: 'lc', comp: 'boleta', lineas: [['jean-slim', '28|azul', 1]] }
    ]
  };

  // Cómo dijo el cliente que acepta o que ya no quiere recibir novedades (RF-DAT-02)
  D.origenesPermiso = {
    acepta: ['En la tienda, al comprar', 'Por WhatsApp', 'Por teléfono'],
    retira: ['En la tienda', 'Por WhatsApp', 'Por teléfono']
  };
  // El permiso de cada cliente para recibir novedades, con su origen, su fecha, quién lo tomó
  // y su retiro (RF-DAT-02). Lo último anotado es lo que vale; lo anterior queda en la historia.
  D.permisosAMano = {
    carmen: [{ acepta: true, origen: 'En la tienda, al comprar', dia: -41, quien: 'lc' }],
    luis: [{ acepta: true, origen: 'Por WhatsApp', dia: -26, quien: 'dr' },
           { acepta: false, origen: 'Por WhatsApp', dia: -4, quien: 'dr' }]
  };

  D.comprasAMano = [
    { prov: 'norte', serie: 'F002-004512', dia: -11, credito: 14, ingreso: 'hecho',
      lineas: [['zapatilla-urbana', { '39|blanco': 4, '40|blanco': 4, '41|blanco': 4, '40|negro': 4, '41|negro': 4, '42|negro': 4 }, 78],
               ['botin-chelsea', { '40|negro': 3, '41|negro': 3, '42|negro': 3, '41|marron': 3 }, 92]] },
    { prov: 'andinos', serie: 'F001-002231', dia: -1, credito: 30, ingreso: 'pendiente', llega: 1,
      lineas: [['polo-basico', { 'S|negro': 6, 'M|negro': 12, 'L|negro': 12, 'XL|negro': 6, 'M|blanco': 12, 'L|blanco': 12 }, 12.5],
               ['polera-capucha', { 'M|gris': 6, 'L|gris': 6, 'M|olivo': 4, 'L|olivo': 4 }, 31]] },
    { prov: 'pachacutec', serie: 'F001-000873', dia: -20, credito: 30, ingreso: 'hecho',
      lineas: [['jean-slim', { '26|azul': 4, '28|azul': 6, '30|azul': 6, '32|azul': 4, '28|negro': 4, '30|negro': 4 }, 42],
               ['vestido-floral', { 'S|beige': 4, 'M|beige': 4, 'S|vino': 3, 'M|vino': 3 }, 34]] },
    { prov: 'soldeoro', serie: 'B003-001290', dia: -26, credito: 0, ingreso: 'hecho', comp: 'Boleta',
      lineas: [['medias-pack', { 'blanco': 24, 'negro': 24 }, 7.5], ['correa-cuero', { '': 12 }, 15]] },
    { prov: 'norte', serie: 'F002-004398', dia: -38, credito: 30, ingreso: 'hecho', pagada: true,
      lineas: [['sandalia-cuero', { '36|camel': 4, '37|camel': 6, '38|camel': 6, '37|negro': 4, '38|negro': 4 }, 45]] },
    { prov: 'andinos', serie: 'F001-002104', dia: -45, credito: 15, ingreso: 'hecho', pagada: true,
      lineas: [['blusa-lino', { 'S|blanco': 6, 'M|blanco': 6, 'S|rosa': 4, 'M|rosa': 4 }, 27],
               ['polo-basico', { 'M|marino': 10, 'L|marino': 10 }, 12.5]] },
    { prov: 'pachacutec', serie: 'F001-000851', dia: -52, credito: 30, ingreso: 'hecho', pagada: true,
      lineas: [['casaca-denim', { 'S|azul': 3, 'M|azul': 4, 'L|azul': 4, 'M|celeste': 3, 'L|celeste': 3 }, 68]] },
    { prov: 'soldeoro', serie: 'B003-001244', dia: -58, credito: 0, ingreso: 'hecho', comp: 'Boleta',
      lineas: [['gorra-bordada', { 'negro': 12, 'beige': 12 }, 12]] }
  ];

  window.MAQUETA = D;
})();
