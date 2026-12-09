/* Coddvisor ERP, maqueta: programa de puntos, tarjeta de sellos y campañas para clientes.
   Propuesta: no está en las olas 0 a 4 ni tiene requerimiento escrito.
   Dos pantallas del plan que trae la función «fidelidad» (D.funcionesPlan):
   - «Programa de puntos» (puntos): quién tiene puntos, las pocas reglas del
     programa, los niveles, y canjear o ajustar a mano. Los puntos ganados no se
     guardan: se cuentan de las ventas con la regla que valía ese día. Canjear,
     ajustar y vencer son movimientos nuevos; nada se borra.
     En «Reglas», el negocio elige cómo premia: con puntos o con una tarjeta de
     sellos, una forma a la vez. Con la tarjeta, la misma pantalla se llama
     «Tarjeta de sellos»: cada compra desde un monto pone un sello y, con la
     tarjeta llena, el cliente se lleva un regalo. Los sellos tampoco se guardan:
     se cuentan de las ventas; darlos o quitarlos a mano y entregar el regalo son
     movimientos nuevos.
   - «Campañas» (campanas, campana-nueva, campana-<id>): escribirle por WhatsApp
     a un grupo de clientes, solo a quien aceptó recibir novedades (el mismo
     permiso de la ficha del cliente, RF-DAT-02). En la maqueta no sale ningún
     mensaje: el envío se simula y queda anotado.
   Cada plazo, tope o texto que se decidió aquí sale marcado «Propuesta» en
   pantalla y vive abajo, en MAQUETA. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;
  var VERSION = 1, DIA = 86400000;
  var PROPUESTA = ' <span class="etiqueta">Propuesta</span>';

  /* ======================== Lo que puede variar ======================== */
  Object.assign(D, {
    // El programa de puntos. Propuesta: cada valor lo confirma el negocio
    fidelidad: {
      // Las reglas con las que nace el programa. El dueño las cambia en la pantalla y cada cambio
      // vale desde ese momento: lo ya ganado no se recalcula.
      // «porSol»: puntos por cada sol de compra. «valor»: soles que vale un punto al canjear.
      // «minimo»: desde cuántos puntos se canjea. «venceMeses»: meses sin comprar para perderlos (0: no vencen).
      // «sedes»: 'todas' o la lista de sedes donde se ganan. «pedidos»: si también se ganan en los pedidos de los canales.
      fabrica: { porSol: 1, valor: 0.05, minimo: 100, venceMeses: 6, sedes: 'todas', pedidos: true },
      // Las opciones de vencimiento que ofrece la pantalla, en meses
      venceOpciones: [[3, 'A los 3 meses sin comprar'], [6, 'A los 6 meses sin comprar'], [12, 'Al año sin comprar'], [0, 'No vencen']],
      // Entre qué valores se acepta cada regla
      limites: { porSol: [0.1, 20], valor: [0.01, 5], minimo: [1, 100000] },
      // Desde cuántos días antes de vencer un cliente sale en «Por perder», y desde cuántos lo avisa Inicio
      porPerderDias: 30, urgenteDias: 7,
      // Un ajuste a mano: el tope es por ajuste, en puntos. Si alguien más lo autoriza lo dice la regla «Sumar o quitar
      // puntos o sellos a mano» (puntos-a-mano), que de fábrica no lo pide (EX-27)
      ajusteTope: 5000,
      motivosAjuste: ['Compra que no quedó a su nombre', 'Regalo por su cumpleaños', 'Compensar un reclamo', 'Corregir un error', 'Otro motivo'],
      // Los niveles de fábrica. «desde»: soles comprados en «meses» meses. «mas»: cuántos puntos más gana (0.5 es 50% más)
      niveles: [{ id: 'frecuente', nombre: 'Cliente frecuente', desde: 1500, meses: 12, mas: 0.5, estado: 'activo' }],
      nivelMeses: 12, nivelMas: [[0.25, '25% más puntos'], [0.5, '50% más puntos'], [1, 'El doble de puntos']],
      // Cuántas filas trae cada página de las listas, en puntos y en campañas
      porPagina: 12,
      // Días que dura el vale de un canje cuando «Vales» no trae su propia regla de vigencia
      valeDias: 90
    },
    // Las campañas por WhatsApp. Propuesta
    campanas: {
      prefijo: 'C-', digitos: 4,
      // Los grupos ya armados. Cada uno tiene su regla en el programa; aquí va cómo se llama y sus valores.
      // «{dias}» y «{n}» se reemplazan con el valor elegido.
      grupos: [
        { id: 'no-vuelven', icono: 'user-x', t: 'No vuelven hace {dias} días', d: 'Compraron antes y dejaron de venir.', dias: [30, 60, 90], fabrica: 60 },
        { id: 'mas-compran', icono: 'trending-up', t: 'Los {n} que más compran', d: 'Por lo que compraron en los últimos 12 meses.', n: 5, meses: 12 },
        { id: 'cumple', icono: 'calendar', t: 'Cumplen años este mes', d: 'Solo de quienes tiene anotado el cumpleaños.' },
        { id: 'categoria', icono: 'shirt', t: 'Compraron una categoría', d: 'En los últimos 12 meses.', meses: 12 },
        { id: 'por-perder', icono: 'ticket', t: 'Están por perder sus puntos', d: 'Les vencen en los próximos 30 días.' },
        { id: 'todos', icono: 'users', t: 'Todos sus clientes', d: 'Todos los que tienen ficha.' },
        // Propuesta: solo se ofrecen cuando el negocio usa la tarjeta de sellos («modo»)
        { id: 'falta-sello', icono: 'circle-check', t: 'Les falta un sello para su regalo', d: 'Con una compra más llenan su tarjeta.', modo: 'sellos' },
        { id: 'regalo-listo', icono: 'package-check', t: 'Ganaron su regalo y no lo recogen', d: 'Llenaron su tarjeta y todavía no pasan por él.', modo: 'sellos' }
      ],
      // Las plantillas del mensaje. «{cliente}», «{negocio}», «{puntos}» y «{vence}» se llenan por cliente
      plantillas: [
        { id: 'extrano', t: 'Lo extrañamos', grupo: 'no-vuelven', texto: 'Hola, {cliente}. Hace tiempo no pasa por {negocio}. Llegó mercadería nueva y nos gustaría verle de nuevo.' },
        { id: 'coleccion', t: 'Nueva colección', grupo: 'todos', texto: 'Hola, {cliente}. Ya llegó la nueva colección a {negocio}. Venga a verla antes de que se acaben las tallas.' },
        { id: 'cumple', t: 'Feliz cumpleaños', grupo: 'cumple', texto: 'Feliz cumpleaños, {cliente}. Todo el equipo de {negocio} le desea un gran día.' },
        { id: 'promo', t: 'Una promoción', grupo: 'categoria', texto: 'Hola, {cliente}. Esta semana en {negocio} hay una promoción que le puede gustar.' },
        { id: 'puntos', t: 'Puntos por vencer', grupo: 'por-perder', texto: 'Hola, {cliente}. Tiene {puntos} puntos en {negocio} y vencen el {vence}. Úselos en su próxima compra.' },
        { id: 'falta-sello', t: 'Le falta un sello', grupo: 'falta-sello', modo: 'sellos', texto: 'Hola, {cliente}. Ya tiene {sellos} sellos en {negocio}: con su próxima compra llena su tarjeta y se lleva {regalo}.' },
        { id: 'regalo', t: 'Su regalo le espera', grupo: 'regalo-listo', modo: 'sellos', texto: 'Hola, {cliente}. Llenó su tarjeta de sellos en {negocio} y ganó {regalo}. Pase a recogerlo cuando quiera.' }
      ],
      // Los datos de cada cliente que se pueden poner en el mensaje. El tercero: solo con la tarjeta de sellos
      variables: [['cliente', 'Nombre del cliente'], ['puntos', 'Sus puntos'], ['vence', 'Cuándo vencen'], ['sellos', 'Sus sellos', 'sellos'], ['regalo', 'Su regalo', 'sellos']],
      // Lo que el mensaje dice de cada cosa que lleva pegada
      textoVale: 'Tiene un vale de {monto} para su próxima compra. Código: {codigo}. Vence el {vence}.',
      textoPromo: '{promo}: {que}, hasta el {hasta}.',
      // La línea que va al final de todo mensaje: cómo pide el cliente que no le escriban más
      baja: 'Si no quiere recibir estos mensajes, responda BAJA.', palabraBaja: 'BAJA',
      // Cuántas letras lleva el mensaje como máximo, sin contar lo pegado ni la última línea
      maxLetras: 320,
      // A qué horas puede salir una campaña programada, y cuántos días adelante se programa
      horas: [9, 20], horaFabrica: 10, diasAdelante: 60,
      // Cuántos mensajes de campaña trae el plan al mes
      mensajesMes: 500,
      // «Vendió después»: las compras de quienes recibieron el mensaje, en estos días desde el envío
      ventanaDias: 7,
      // Una lista de nombres en una línea muestra los primeros y dice «y N más»; un panel lista hasta «verMax»
      nombresEnLinea: 5, verMax: 50,
      // El vale que se puede pegar: monto de fábrica y tope por cliente
      valeFabrica: 10, valeTope: 100,
      // Por qué un cliente queda fuera, en singular y en plural
      fuera: {
        'sin-permiso': ['no dijo que sí', 'no dijeron que sí'],
        'retiro': ['pidió que no le escriban', 'pidieron que no les escriban'],
        'sin-celular': ['no tiene celular anotado', 'no tienen celular anotado']
      },
      // Cómo queda anotado el permiso que se retira desde una campaña
      origenBaja: 'Por WhatsApp'
    },
    /* Los datos de ejemplo de este módulo. La maqueta trae seis clientes que compran casi a diario:
       no alcanzan para ver a quien dejó de venir ni a quien está por perder sus puntos. Estos diez
       clientes y sus compras viejas (todas de hace más de 30 días, para no mover los reportes del
       mes) se suman al sembrar. Sus id, nombres y DNI no los usa ningún otro módulo: un cliente
       que ya existe no se toca. Si estas listas se vacían, el módulo trabaja solo con los clientes
       que ya había. Las fechas van en días desde hoy. */
    fidelidadEjemplo: {
      // Desde cuándo está prendido el programa y quién lo prendió
      programa: { desde: [-200, '09:10'], quien: 'rq' },
      clientes: [
        { id: 'lourdes', nombre: 'Lourdes Mendoza', doc: 'DNI', dni: '40000041', celular: '987 000 701' },
        { id: 'ines', nombre: 'Inés Quispe', doc: 'DNI', dni: '40000042', celular: '987 000 702' },
        { id: 'patricia', nombre: 'Patricia Salas', doc: 'DNI', dni: '40000043', celular: '987 000 703' },
        { id: 'teresa', nombre: 'Teresa Condori', doc: 'DNI', dni: '40000044', celular: '987 000 704' },
        { id: 'hector', nombre: 'Héctor Villanueva', doc: 'DNI', dni: '40000045', celular: '987 000 705' },
        { id: 'gloria', nombre: 'Gloria Chávez', doc: 'DNI', dni: '40000046', celular: '987 000 706' },
        { id: 'percy', nombre: 'Percy Aguilar', doc: 'DNI', dni: '40000047', celular: '987 000 707' },
        { id: 'noemi', nombre: 'Noemí Huanca', doc: 'DNI', dni: '40000048' },
        { id: 'marleny', nombre: 'Marleny Ccori', doc: 'DNI', dni: '40000049', celular: '987 000 709' },
        { id: 'efrain', nombre: 'Efraín Tello', doc: 'DNI', dni: '40000050', celular: '987 000 710' }
      ],
      // El permiso de cada uno para recibir novedades, con la misma forma que D.permisosAMano
      permisos: {
        lourdes: [{ acepta: true, origen: 'En la tienda, al comprar', dia: -168, quien: 'pv' }],
        ines: [{ acepta: true, origen: 'En la tienda, al comprar', dia: -176, quien: 'dr' }],
        patricia: [{ acepta: true, origen: 'En la tienda, al comprar', dia: -104, quien: 'pv' }],
        teresa: [{ acepta: true, origen: 'En la tienda, al comprar', dia: -131, quien: 'dr' }],
        hector: [{ acepta: true, origen: 'Por WhatsApp', dia: -112, quien: 'dr' }],
        gloria: [{ acepta: true, origen: 'En la tienda, al comprar', dia: -160, quien: 'pv' }],
        noemi: [{ acepta: true, origen: 'En la tienda, al comprar', dia: -64, quien: 'lc' }],
        marleny: [{ acepta: true, origen: 'En la tienda, al comprar', dia: -115, quien: 'pv' }, { acepta: false, origen: 'Por teléfono', dia: -52, quien: 'dr' }],
        efrain: [{ acepta: true, origen: 'En la tienda, al comprar', dia: -190, quien: 'dr' }]
      },
      // Sus compras: boletas pagadas al contado. «lineas»: producto, talla y color, cantidad
      compras: [
        { cliente: 'efrain', dia: -190, hora: '16:05', vendedor: 'dr', sede: 'gam', medio: 'efectivo', lineas: [['botin-chelsea', '42|marron', 1]] },
        { cliente: 'ines', dia: -176, hora: '11:40', vendedor: 'dr', sede: 'gam', medio: 'yape', lineas: [['zapatilla-urbana', '38|blanco', 1]] },
        { cliente: 'lourdes', dia: -168, hora: '12:15', vendedor: 'pv', sede: 'oli', medio: 'efectivo', lineas: [['vestido-floral', 'S|beige', 1], ['gorra-bordada', 'beige', 1]] },
        { cliente: 'gloria', dia: -160, hora: '18:22', vendedor: 'pv', sede: 'oli', medio: 'tarjeta', lineas: [['blusa-lino', 'M|blanco', 2]] },
        { cliente: 'patricia', dia: -158, hora: '10:48', vendedor: 'pv', sede: 'oli', medio: 'efectivo', lineas: [['polera-capucha', 'S|olivo', 1], ['polo-basico', 'S|blanco', 2]] },
        { cliente: 'percy', dia: -143, hora: '17:31', vendedor: 'dr', sede: 'gam', medio: 'yape', lineas: [['zapatilla-urbana', '42|negro', 1]] },
        { cliente: 'teresa', dia: -131, hora: '13:02', vendedor: 'dr', sede: 'gam', medio: 'efectivo', lineas: [['casaca-denim', 'M|azul', 1]] },
        { cliente: 'lourdes', dia: -121, hora: '15:44', vendedor: 'pv', sede: 'oli', medio: 'yape', lineas: [['polera-capucha', 'M|gris', 1], ['medias-pack', 'blanco', 2]] },
        { cliente: 'marleny', dia: -115, hora: '11:09', vendedor: 'pv', sede: 'oli', medio: 'efectivo', lineas: [['casaca-denim', 'S|celeste', 1]] },
        { cliente: 'hector', dia: -112, hora: '19:12', vendedor: 'dr', sede: 'gam', medio: 'tarjeta', lineas: [['casaca-denim', 'L|azul', 1], ['polo-basico', 'L|negro', 2]] },
        { cliente: 'patricia', dia: -104, hora: '16:36', vendedor: 'pv', sede: 'oli', medio: 'efectivo', lineas: [['jean-slim', '26|negro', 1]] },
        { cliente: 'teresa', dia: -102, hora: '12:27', vendedor: 'dr', sede: 'gam', medio: 'yape', lineas: [['blusa-lino', 'M|rosa', 1], ['medias-pack', 'negro', 1]] },
        { cliente: 'lourdes', dia: -77, hora: '10:20', vendedor: 'lc', sede: 'oli', medio: 'efectivo', lineas: [['jean-slim', '28|azul', 1], ['blusa-lino', 'S|blanco', 1]] },
        { cliente: 'percy', dia: -70, hora: '18:05', vendedor: 'lc', sede: 'gam', medio: 'efectivo', lineas: [['polera-capucha', 'L|negro', 1], ['gorra-bordada', 'negro', 1]] },
        { cliente: 'noemi', dia: -64, hora: '14:50', vendedor: 'lc', sede: 'gam', medio: 'efectivo', lineas: [['vestido-floral', 'L|vino', 1]] },
        { cliente: 'marleny', dia: -58, hora: '17:18', vendedor: 'dr', sede: 'gam', medio: 'yape', lineas: [['jean-slim', '30|azul', 1], ['polo-basico', 'M|marino', 1]] },
        { cliente: 'noemi', dia: -45, hora: '11:33', vendedor: 'lc', sede: 'gam', medio: 'efectivo', lineas: [['sandalia-cuero', '36|camel', 1]] },
        { cliente: 'teresa', dia: -37, hora: '16:41', vendedor: 'lc', sede: 'gam', medio: 'yape', lineas: [['vestido-floral', 'M|beige', 1], ['sandalia-cuero', '38|negro', 1]] },
        { cliente: 'lourdes', dia: -36, hora: '12:58', vendedor: 'lc', sede: 'oli', medio: 'tarjeta', lineas: [['sandalia-cuero', '37|camel', 1], ['vestido-floral', 'S|vino', 1]] },
        { cliente: 'hector', dia: -35, hora: '19:26', vendedor: 'dr', sede: 'gam', medio: 'efectivo', lineas: [['botin-chelsea', '41|negro', 1]] }
      ],
      // Los cumpleaños de ejemplo, mes y día. Solo se usan si no está la ficha del cliente (clientes.js, C.cumpleDe), que es donde vive el cumpleaños
      cumples: { carmen: '12-18', luis: '12-22', lourdes: '12-09', hector: '12-27', teresa: '03-14', gloria: '07-02' },
      // Canjes hechos al cobrar. «venta»: se busca la última compra del cliente hasta ese día
      canjes: [
        { cliente: 'lourdes', dia: -36, puntos: 200, quien: 'lc' },
        { cliente: 'milagros', dia: -15, puntos: 400, quien: 'lc' },
        { cliente: 'carmen', dia: -2, puntos: 500, quien: 'lc' },
        { cliente: 'juana', dia: -1, puntos: 300, quien: 'dr' }
      ],
      // Ajustes a mano, con su motivo y quién lo autorizó
      ajustes: [
        { cliente: 'teresa', dia: -37, hora: '16:50', puntos: -20, motivo: 'Corregir un error', nota: 'Se le sumó dos veces una compra', quien: 'lc', autorizo: 'rq' },
        { cliente: 'luis', dia: -3, hora: '12:10', puntos: 50, motivo: 'Compensar un reclamo', nota: '', quien: 'rq' }
      ],
      // Las campañas. «a»: quiénes la recibieron; 'todos': todos los que ese día aceptaban mensajes y tenían
      // celular, también los clientes que siembran otros módulos. «fuera»: cuántos quedaron fuera y por qué
      campanas: [
        { nombre: 'Lo extrañamos', grupo: { id: 'no-vuelven', dias: 60 }, plantilla: 'extrano', situacion: 'enviada', dia: -40, hora: '10:00', quien: 'rq',
          a: ['ines', 'patricia', 'teresa', 'hector', 'gloria', 'efrain'], fuera: {} },
        { nombre: 'Cyber de noviembre', grupo: { id: 'categoria', cat: 'casacas' }, plantilla: 'promo', situacion: 'enviada', dia: -27, hora: '09:30', quien: 'rq',
          adjunto: { tipo: 'promo', promo: 'P-04' }, a: ['carmen', 'lourdes', 'patricia', 'teresa', 'hector'], fuera: { 'sin-permiso': 3, 'retiro': 1 } },
        { nombre: 'Nueva colección de verano', grupo: { id: 'todos' }, plantilla: 'coleccion', situacion: 'enviada', dia: -4, hora: '10:00', quien: 'dr',
          a: 'todos', bajas: ['luis'] },
        { nombre: 'Feliz cumpleaños de diciembre', grupo: { id: 'cumple' }, plantilla: 'cumple', situacion: 'programada', dia: 3, hora: '10:00', quien: 'rq',
          adjunto: { tipo: 'vale', monto: 15 }, creada: [-1, '18:20'] },
        { nombre: 'Sus puntos están por vencer', grupo: { id: 'por-perder' }, plantilla: 'puntos', situacion: 'borrador', quien: 'rq', creada: [0, '09:05'] }
      ]
    }
  });

  /* ======================== Propuesta: la tarjeta de sellos ========================
     La otra forma de premiar a quien vuelve: cada compra le pone un sello a su cliente y, con la
     tarjeta llena, se lleva un regalo. El negocio usa una forma a la vez, puntos o sellos, y la
     cambia en «Reglas». No está en las olas 0 a 4: cada valor de aquí es Propuesta. */
  Object.assign(D, {
    sellos: {
      // La forma con la que nace el programa
      modoFabrica: 'puntos',
      // Las dos formas, en el orden en que se ofrecen
      modos: [
        { id: 'puntos', t: 'Puntos', icono: 'ticket', d: 'Cada compra suma puntos que su cliente usa como descuento.' },
        { id: 'sellos', t: 'Tarjeta de sellos', icono: 'circle-check', d: 'Cada compra pone un sello y, con la tarjeta llena, su cliente se lleva un regalo.' }
      ],
      // Las reglas con las que nace la tarjeta. Cada cambio vale desde ese momento, como en los puntos.
      // «compra»: desde cuántos soles una compra pone un sello. «llena»: cuántos sellos llenan la tarjeta.
      // «premio»: lo que se lleva con la tarjeta llena. «tipo»: 'producto' (uno del catálogo), 'vale' (un monto) o 'pct' (un descuento en su próxima compra).
      // «venceMeses»: meses sin comprar para perder los sellos de su tarjeta (0: no vencen). «sedes»: 'todas' o la lista de sedes.
      fabrica: { compra: 50, llena: 8, premio: { tipo: 'producto', producto: 'polo-basico', monto: 30, pct: 0.2 }, venceMeses: 0, sedes: 'todas' },
      // Entre qué valores se acepta cada regla
      limites: { compra: [0, 5000], llena: [3, 20], monto: [1, 500] },
      // Lo que ofrece la pantalla para el regalo y para el vencimiento
      premios: [['producto', 'Un producto'], ['vale', 'Un vale'], ['pct', 'Un descuento']],
      pctOpciones: [0.1, 0.15, 0.2, 0.3, 0.5],
      venceOpciones: [[0, 'No vencen'], [6, 'A los 6 meses sin comprar'], [12, 'Al año sin comprar']],
      // Cuántos sellos gana un cliente en un día como máximo: dos compras chicas el mismo día no ponen dos
      porDia: 1,
      // A quién le «falta poco»: cuántos sellos le faltan como máximo
      faltaPoco: 1,
      // Dar o quitar sellos a mano: hasta cuántos de una vez. Si alguien más lo autoriza lo dice la regla puntos-a-mano
      ajusteTope: 10,
      motivosAjuste: ['Compra que no quedó a su nombre', 'Venía de su tarjeta de cartón', 'Compensar un reclamo', 'Corregir un error', 'Otro motivo']
    },
    /* El ejemplo: el negocio empezó con la tarjeta de sellos, pasó a mano los sellos de sus tarjetas de
       cartón y el día que dice D.fidelidadEjemplo.programa cambió a puntos. Sus clientes guardan esos
       sellos: se ven si vuelve a la tarjeta. Las fechas van en días desde hoy. Sin este ejemplo, el
       programa de ejemplo nace con puntos. */
    sellosEjemplo: {
      desde: [-330, '09:10'], quien: 'rq',
      // Los sellos de cartón que pasó a mano el primer día, con su motivo
      carton: { carmen: 7, hector: 7, milagros: 8, lourdes: 6, teresa: 5, juana: 4, ines: 3, percy: 2, gloria: 8 },
      motivo: 'Venía de su tarjeta de cartón',
      // Los regalos que ya entregó
      entregas: [{ cliente: 'gloria', dia: -282, hora: '17:40', quien: 'dr' }]
    }
  });

  /* ======================== Quién puede qué ======================== */
  // La lista de puntos la ve quien abre «Clientes». Canjea quien vende; un ajuste a mano lo empieza
  // quien vende o autoriza, y si alguien más lo autoriza lo dice la regla puntos-a-mano. Las reglas, los niveles
  // y prender o pausar el programa: quien cambia los ajustes del negocio.
  // Las campañas las ve quien crea promociones o ve los reportes; las crea y envía quien crea promociones.
  Object.assign(D.permisosAcciones, {
    'pt-canjear': 'vender', 'pt-canje-ok': 'vender',
    'pt-ajustar': { alguno: ['vender', 'autorizar'] }, 'pt-ajuste-ok': { alguno: ['vender', 'autorizar'] },
    'pt-cumple': { alguno: ['vender', 'promociones'] },
    'pt-regla': 'ajustes', 'pt-nivel': 'ajustes', 'pt-nivel-estado': 'ajustes', 'pt-prender': 'ajustes', 'pt-pausar': 'ajustes', 'pt-reanudar': 'ajustes',
    'cm-nueva': 'promociones', 'cm-usar': 'promociones', 'cm-enviar': 'promociones', 'cm-programar': 'promociones', 'cm-cancelar': 'promociones',
    'cm-ya': 'promociones', 'cm-quitar': 'promociones', 'cm-guardar': 'promociones', 'cm-baja': 'promociones',
    // Lo que se elige al armar la campaña: un borrador que ya está en la lista se guarda solo
    'cm-grupo': 'promociones', 'cm-dias': 'promociones', 'cm-cat': 'promociones', 'cm-plantilla': 'promociones', 'cm-msj': 'promociones',
    'cm-var': 'promociones', 'cm-adjunto': 'promociones', 'cm-monto': 'promociones', 'cm-promo': 'promociones', 'cm-cuando': 'promociones',
    'cm-fecha': 'promociones', 'cm-hora': 'promociones', 'cm-nombre': 'promociones',
    // La tarjeta de sellos. Propuesta: la forma de premiar y sus reglas, quien cambia los ajustes; dar o quitar
    // sellos, como un ajuste de puntos (con la misma regla, puntos-a-mano); entregar el regalo, quien vende
    'se-modo': 'ajustes', 'se-regla': 'ajustes',
    'se-ajustar': { alguno: ['vender', 'autorizar'] }, 'se-regalo': 'vender'
  });
  var VEN_CAMPANAS = { alguno: ['promociones', 'reportes'] };
  // Lo que sí puede ver quien no ve las campañas, dicho como premia hoy el negocio: [texto, botón]
  function verPrograma() {
    return C.E && enSellos() ? ['La tarjeta de sellos de sus clientes sí la puede ver.', 'Ver la tarjeta de sellos'] : ['Los puntos de sus clientes sí los puede ver.', 'Ver el programa de puntos'];
  }
  function sinCampanas() { return { pide: VEN_CAMPANAS, titulo: 'Campañas', activo: 'campanas', get texto() { return verPrograma()[0]; }, get boton() { return ['puntos', verPrograma()[1]]; } }; }
  Object.assign(D.permisosRutas, {
    // A quien no arma campañas, la pantalla le ofrece lo que sí puede ver: las campañas, o si tampoco, los puntos o la tarjeta
    'campana-nueva': { pide: 'promociones', titulo: 'Nueva campaña', activo: 'campanas',
      get texto() { return C.cumple(VEN_CAMPANAS) ? 'Puede ver las campañas y cómo les fue.' : verPrograma()[0]; },
      get boton() { return C.cumple(VEN_CAMPANAS) ? ['campanas', 'Ver las campañas'] : ['puntos', verPrograma()[1]]; } },
    'campanas': sinCampanas(),
    'campana-': sinCampanas()
  });

  /* EX-27 (9-dic-2026, a pedido de la fundadora): sumar o quitar puntos o sellos a mano, sin una compra detrás, pide la
     autorización de otra persona solo si el dueño prende esta regla en «Reglas de su tienda». De fábrica no se pide,
     como toda traba: el ajuste queda igual a nombre de quien lo hizo. Quien ya tiene el permiso que pide la regla no le
     pide nada a nadie. Los vales que regala una campaña van por otra regla (vale-a-mano). Sale solo si el plan trae
     los puntos («ruta») */
  var PIN_O_NO = [['autorizar', 'Con el PIN del encargado', 'Con el visto bueno del encargado'], ['autorizar-reservado', 'Con el PIN del dueño', 'Con el visto bueno del dueño'], ['no', 'No se pide, queda anotado']];
  C.sumarReglas('Puntos y sellos', [
    { id: 'puntos-a-mano', t: 'Sumar o quitar puntos o sellos a mano', d: 'Sin una compra detrás, como para corregir un error.', tipo: 'opcion', fabrica: 'no', propuesto: true, ruta: 'puntos', opciones: PIN_O_NO }
  ]);
  // Lo que pide hoy un ajuste a mano a quien lo hace: el permiso de quien lo autoriza, o null si no pide nada (la
  // regla en «no», o quien lo hace ya tiene ese permiso)
  function pideAjuste() { var v = C.regla('puntos-a-mano'); return v && v !== 'no' && !C.yoPuedo(v) ? v : null; }

  /* ======================== Ayudas ======================== */
  function r2(n) { return Math.round(n * 100) / 100; }
  function yo() { return C.E.sesion.persona; }
  function minus(t) { t = String(t); return t.charAt(0).toLowerCase() + t.slice(1); }
  function opt(v, t, sel) { return '<option value="' + e(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + e(t) + '</option>'; }
  function chip(accion, valor, texto, activo, n) {
    return '<button class="chip" aria-pressed="' + activo + '" data-accion="' + accion + '" data-valor="' + e(valor) + '">' + e(texto) + (n != null ? '<span class="cuenta">' + n + '</span>' : '') + '</button>';
  }
  function campo(id, rotulo, control, nota) {
    return '<div class="campo"><label for="' + id + '">' + rotulo + '</label>' + control + (nota ? '<p class="campo__nota">' + nota + '</p>' : '') + '<div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div></div>';
  }
  function errorEn(raiz, id, txt) {
    var c = raiz.querySelector('#' + id), m = raiz.querySelector('#' + id + '-msg');
    if (c) c.setAttribute('aria-invalid', String(!!txt));
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    if (txt && c && c.focus) c.focus();
    return !!txt;
  }
  function aISO(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deISO(s, hora) { var x = String(s).split('-'); return new Date(+x[0], +x[1] - 1, +x[2], hora == null ? 12 : hora, 0).getTime(); }
  function masMeses(ms, n) { var d = new Date(ms); d.setMonth(d.getMonth() + n); return d.getTime(); }
  function inicioMes() { var d = new Date(C.ahora()); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function hace(ms) { return -C.diasHasta(ms); }
  // «1 punto», «2,588 puntos»; con signo: «+50», «−500»
  function pts(n) { return C.cuenta(Math.abs(n), 'punto', 'puntos'); }
  function signo(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + C.numero(Math.abs(n)); }
  function gente(n) { return C.cuenta(n, 'cliente', 'clientes'); }
  // Cómo se le dice a un cliente en un mensaje: una persona por su nombre, una empresa por su razón social
  function corto(c) { return c.ruc ? c.nombre : String(c.nombre).split(' ')[0]; }
  // «a, b y c»: una lista dentro de una frase
  var fLista = window.Intl && Intl.ListFormat ? new Intl.ListFormat(D.idioma, { style: 'long', type: 'conjunction' }) : null;
  function enFrase(l) { return fLista ? fLista.format(l) : l.join(', '); }
  // Unos nombres en una línea: hasta D.campanas.nombresEnLinea, y cuántos más
  function variosTxt(nombres) {
    var n = D.campanas.nombresEnLinea;
    return nombres.length > n ? nombres.slice(0, n).join(', ') + ' y ' + C.numero(nombres.length - n) + ' más' : enFrase(nombres);
  }
  // El pie de una lista que se pasa por páginas: «13 a 20 de 20» y las flechas, con la acción de esa lista.
  // «solo»: lo que dice en vez de «1 a 5 de 5» cuando todo cabe en una página
  function paginasHTML(o) {
    var paginas = Math.max(1, Math.ceil(o.total / o.porPagina)), desde = (o.pag - 1) * o.porPagina;
    return '<div class="paginas"><span>' + (paginas === 1 && o.solo ? o.solo : C.numero(desde + 1) + ' a ' + C.numero(Math.min(o.total, desde + o.porPagina)) + ' de ' + C.numero(o.total)) + '</span>' + (o.extra || '') +
      (paginas > 1 ? '<span style="display:flex;gap:4px">' +
        '<button class="btn-ico" data-accion="' + o.accion + '" data-valor="-1" aria-label="Página anterior"' + (o.pag <= 1 ? ' disabled' : '') + '>' + C.ic('chevron-left') + '</button>' +
        '<button class="btn-ico" data-accion="' + o.accion + '" data-valor="1" aria-label="Página siguiente"' + (o.pag >= paginas ? ' disabled' : '') + '>' + C.ic('chevron-right') + '</button></span>' : '') + '</div>';
  }
  // La página que se ve de una lista, sin pasarse de la última
  function enPagina(pag, total, porPagina) { return Math.min(Math.max(1, pag || 1), Math.max(1, Math.ceil(total / porPagina))); }
  function nombrados() { return C.clientes().filter(function (c) { return c.id !== 'publico'; }); }
  function existe(id) { return C.clientes().some(function (c) { return c.id === id; }); }
  function abre(ruta) { return C.existeRuta(ruta) && !C.moduloApagado(ruta) && !C.rutaSinPermiso(ruta) && !C.rutaSinPlan(ruta); }
  // Un canje se entrega como vale: hace falta que la pantalla de vales exista, esté prendida y venga en el plan
  function hayVales() { return typeof C.crearVale === 'function' && C.existeRuta('vales') && !C.moduloApagado('vales') && !C.rutaSinPlan('vales'); }
  function promos() {
    try { return C.tienda ? (C.tienda().promos || []).filter(function (p) { return p.situacion !== 'eliminada'; }) : []; } catch (err) { return []; }
  }
  function promo(id) { return promos().find(function (p) { return p.id === id; }) || null; }
  // «20 % en Casacas», «lleve 3 y pague 2 en Medias deportivas», «Polo básico a S/ 26.90»
  function quePromo(pr) {
    var en = String(pr.en || ''), que = en.indexOf('cat:') === 0 ? C.categoria(en.slice(4)).nombre.toLowerCase() : (C.producto(en.slice(2)) || { nombre: 'la tienda' }).nombre;
    if (pr.tipo === 'lleva-paga') return 'lleve ' + pr.lleva + ' y pague ' + pr.paga + ' en ' + que;
    if (pr.tipo === 'precio-especial') return que + ' a ' + C.soles(pr.precio);
    return C.pct(pr.pct) + ' menos en ' + que;
  }
  // De qué número de WhatsApp sale una campaña: el que el negocio guardó en Canales, o su teléfono
  function numeroNegocio() {
    try { var w = C.ola4 && C.ola4().cuentas.whatsapp; if (w && w.conectada && w.dato) return w.dato; } catch (err) { /* sin canales */ }
    return (C.E.negocioDatos || {}).telefono || '';
  }

  /* ======================== El estado ======================== */
  function S() {
    var E = C.E;
    if (!E.fidelidad || E.fidelidad.v !== VERSION) { E.fidelidad = sembrar(); C.guardar(); }
    // La tarjeta de sellos llegó después: a un programa ya guardado se le suma vacía, sin el ejemplo
    if (!E.fidelidad.sellos) { E.fidelidad.sellos = sembrarSellos(E.fidelidad, false); C.guardar(); }
    despachar(E.fidelidad);
    return E.fidelidad;
  }
  C.fidelidad = S;
  // Los clientes y las compras de ejemplo se ven en toda la maqueta: por eso se siembran al cargar,
  // como hacen tienda.js y canales.js, y no al abrir esta pantalla.
  var cargar0 = C.cargar;
  C.cargar = function () { var r = cargar0.apply(this, arguments); if (C.E) S(); return r; };
  var reiniciar0 = C.reiniciar;
  C.reiniciar = function () { var antes = reiniciar0.apply(this, arguments); if (C.E) S(); return antes; };

  function sembrar() {
    var E = C.E, X = D.fidelidadEjemplo || {}, F = D.fidelidad, K = D.campanas;
    // Los clientes de ejemplo, con su permiso para recibir novedades
    E.clientesNuevos = E.clientesNuevos || [];
    (X.clientes || []).forEach(function (c) { if (!existe(c.id)) E.clientesNuevos.push(C.copia(c)); });
    E.permisosMensajes = E.permisosMensajes || {};
    Object.keys(X.permisos || {}).forEach(function (id) {
      if (E.permisosMensajes[id] || !existe(id)) return;
      E.permisosMensajes[id] = X.permisos[id].map(function (x) { return { acepta: x.acepta, origen: x.origen, fecha: C.dia(x.dia, '17:30'), quien: x.quien }; });
    });
    // Sus compras viejas: boletas pagadas, cada una con el número que le toca por su fecha
    var compras = (X.compras || []).filter(function (a) { return existe(a.cliente) && a.lineas.every(function (x) { return C.producto(x[0]); }); })
      .map(function (a) { return { a: a, fecha: C.dia(a.dia, a.hora) }; }).sort(function (x, y) { return x.fecha - y.fecha; });
    if (compras.length && !E.ventas.some(function (v) { return v.ejemplo === 'fidelidad'; })) {
      var nums = numerosEnOrden(E.ventas, compras.map(function (x) { return x.fecha; }));
      var nuevas = [];
      compras.forEach(function (x, i) {
        var a = x.a;
        if (nums[i] == null) return;
        var v = C.nuevaVentaBase({ comp: 'boleta', fecha: x.fecha, cliente: a.cliente, vendedor: a.vendedor, sede: a.sede,
          lineas: a.lineas.map(function (l) { var p = C.producto(l[0]); return { p: p.id, v: l[1], cant: l[2], precio: p.precio, costo: p.costo }; }) });
        v.numero = nums[i]; v.id = C.numeroVenta(v); v.cobro = a.vendedor; v.ejemplo = 'fidelidad';
        v.cobros.push({ medio: a.medio, monto: C.totalVenta(v), fecha: x.fecha });
        nuevas.push(v);
      });
      Array.prototype.unshift.apply(E.ventas, nuevas);
      E.ventas.sort(function (a, b) { return a.fecha - b.fecha; });
    }
    // El programa: prendido desde la fecha de ejemplo, o por prender si no hay ejemplo
    var P = X.programa, desde = P ? C.dia(P.desde[0], P.desde[1]) : null;
    var f = {
      v: VERSION,
      programa: { situacion: P ? 'activo' : 'nuevo', desde: desde, pausas: [], historial: P ? [{ fecha: desde, texto: 'Prendió el programa', quien: P.quien }] : [] },
      // Cada cambio de regla es una fila nueva con su fecha: la anterior queda y sigue valiendo para lo que pasó antes
      reglas: [Object.assign({ desde: desde || 0, quien: 'fabrica', cambio: null, niveles: C.copia(F.niveles) }, C.copia(F.fabrica))],
      mov: [], cumples: {}, campanas: [], sig: { mov: 1, campana: 1, nivel: 1 }
    };
    Object.keys(X.cumples || {}).forEach(function (id) { if (existe(id)) f.cumples[id] = X.cumples[id]; });
    (X.canjes || []).forEach(function (a) {
      var tope = C.dia(a.dia, '23:59');
      var v = E.ventas.filter(function (x) { return x.cliente === a.cliente && !x.anulada && x.fecha <= tope; }).pop();
      if (!v) return;
      f.mov.push({ id: 'M-' + f.sig.mov++, cliente: a.cliente, tipo: 'canje', puntos: -a.puntos, soles: r2(a.puntos * F.fabrica.valor), fecha: v.fecha + 60000, quien: a.quien, venta: v.id });
    });
    (X.ajustes || []).forEach(function (a) {
      if (!existe(a.cliente)) return;
      f.mov.push({ id: 'M-' + f.sig.mov++, cliente: a.cliente, tipo: 'ajuste', puntos: a.puntos, motivo: a.motivo, nota: a.nota || '', fecha: C.dia(a.dia, a.hora), quien: a.quien, autorizo: a.autorizo || null });
    });
    f.mov.sort(function (a, b) { return a.fecha - b.fecha; });
    (X.campanas || []).forEach(function (a) {
      var c = nuevaCampana({ grupo: a.grupo, plantilla: a.plantilla, nombre: a.nombre, adjunto: a.adjunto, quien: a.quien });
      c.id = K.prefijo + String(f.sig.campana++).padStart(K.digitos, '0');
      c.situacion = a.situacion;
      c.cuando = a.dia != null ? C.dia(a.dia, a.hora) : null;
      c.creada = a.creada ? C.dia(a.creada[0], a.creada[1]) : (c.cuando != null ? c.cuando - 3600000 : C.dia(0, '09:00'));
      if (a.a === 'todos') { var q = quienesEn(c.cuando); c.a = q.a; c.fuera = q.fuera; }
      else { c.a = (a.a || []).filter(existe); c.fuera = C.copia(a.fuera || {}); }
      c.bajas = (a.bajas || []).filter(function (id) { return c.a.indexOf(id) >= 0; });
      c.historial = [{ fecha: c.creada, texto: 'Creó la campaña', quien: a.quien }];
      if (a.situacion === 'programada') { c.plan = { tipo: 'programar', fecha: aISO(c.cuando), hora: new Date(c.cuando).getHours() }; c.historial.push({ fecha: c.creada, texto: 'La programó para el ' + C.fecha(c.cuando) + ' a las ' + C.hora(c.cuando), quien: a.quien }); }
      if (a.situacion === 'enviada') c.historial.push({ fecha: c.cuando, texto: 'La envió a ' + gente(c.a.length), quien: a.quien });
      f.campanas.push(c);
    });
    f.sellos = sembrarSellos(f, !!P);
    return f;
  }
  /* La tarjeta de sellos. Propuesta: la forma de premiar de cada época (modo), las reglas de la tarjeta
     (una versión por cambio, como los puntos) y lo hecho a mano: sellos dados o quitados y regalos
     entregados. Los sellos de las compras no se guardan: se cuentan de las ventas. «conEjemplo»: con la
     historia de D.sellosEjemplo, que empieza antes que los puntos. */
  function sembrarSellos(f, conEjemplo) {
    var X = D.fidelidadEjemplo || {}, SX = conEjemplo ? D.sellosEjemplo : null, P = f.programa;
    var s = { modo: [], reglas: [Object.assign({ desde: P.desde || 0, quien: 'fabrica', cambio: null }, C.copia(D.sellos.fabrica))], mov: [], sig: { mov: 1 } };
    var desde = SX && SX.desde ? C.dia(SX.desde[0], SX.desde[1]) : null, cambio = P.desde;
    if (desde == null || cambio == null || !X.programa || desde >= cambio) return s;
    P.desde = desde; f.reglas[0].desde = desde; s.reglas[0].desde = desde;
    s.modo = [{ modo: 'sellos', desde: desde, quien: SX.quien }, { modo: 'puntos', desde: cambio, quien: X.programa.quien }];
    P.historial = [{ fecha: desde, texto: 'Prendió el programa con la tarjeta de sellos', quien: SX.quien },
      { fecha: cambio, texto: 'Cambió a puntos. Sus clientes guardan sus sellos', quien: X.programa.quien }];
    var i = 0;
    Object.keys(SX.carton || {}).forEach(function (id) {
      if (!existe(id) || !(SX.carton[id] > 0)) return;
      s.mov.push({ id: 'S-' + s.sig.mov++, cliente: id, tipo: 'ajuste', sellos: SX.carton[id], motivo: SX.motivo, nota: '', fecha: desde + (++i) * 60000, quien: SX.quien, autorizo: null });
    });
    (SX.entregas || []).forEach(function (a) {
      if (existe(a.cliente)) s.mov.push({ id: 'S-' + s.sig.mov++, cliente: a.cliente, tipo: 'entrega', premio: C.copia(s.reglas[0].premio), fecha: C.dia(a.dia, a.hora), quien: a.quien });
    });
    return s;
  }
  // La forma de premiar que valía en una fecha: 'puntos' o 'sellos'
  function modoEn(f, fecha) { var m = D.sellos.modoFabrica; ((f.sellos || {}).modo || []).forEach(function (x) { if (x.desde <= fecha) m = x.modo; }); return m; }
  /* La forma con la que premia una venta. Las ventas que ya estaban registradas al cambiar («antes»)
     se quedan con la forma de antes aunque su hora sea más tarde: en la maqueta hay ventas de ejemplo
     con una hora posterior a la de su reloj. */
  function modoDeVenta(f, v) {
    var m = D.sellos.modoFabrica;
    ((f.sellos || {}).modo || []).forEach(function (x) { if (x.desde <= v.fecha && !(x.antes && v.id && x.antes.indexOf(v.id) >= 0)) m = x.modo; });
    return m;
  }
  function enSellos() { return modoEn(S(), C.ahora()) === 'sellos'; }
  // Para otras pantallas: con qué premia hoy el negocio
  C.modoFidelidad = function () { return C.E ? modoEn(S(), C.ahora()) : D.sellos.modoFabrica; };
  // A quiénes les llegaba un mensaje en una fecha: el permiso que valía ese día y el celular
  function quienesEn(fecha) {
    var r = { a: [], fuera: {} };
    nombrados().forEach(function (c) {
      var p = null;
      ((C.E.permisosMensajes || {})[c.id] || []).forEach(function (x) { if (x.fecha <= fecha) p = x; });
      var m = !p ? 'sin-permiso' : !p.acepta ? 'retiro' : c.celular ? '' : 'sin-celular';
      if (m) r.fuera[m] = (r.fuera[m] || 0) + 1; else r.a.push(c.id);
    });
    return r;
  }
  /* El número de boleta de cada compra de ejemplo. La numeración sigue el orden de las fechas: cada
     una cae entre el número de la boleta de antes y el de la de después, también las que siembran
     otros módulos. Las que caen en el mismo hueco se reparten en él. null si no hay sitio. */
  function numerosEnOrden(ventas, fechas) {
    var bol = ventas.filter(function (v) { return v.comp === 'boleta'; }), huecos = {}, r = [];
    fechas.forEach(function (f, i) {
      var antes = 0, despues = Infinity;
      bol.forEach(function (v) { if (v.fecha <= f) antes = Math.max(antes, v.numero); else despues = Math.min(despues, v.numero); });
      var k = antes + '-' + despues;
      (huecos[k] = huecos[k] || { antes: antes, despues: despues, i: [] }).i.push(i);
    });
    Object.keys(huecos).forEach(function (k) {
      var h = huecos[k], n = h.i.length, ancho = (isFinite(h.despues) ? h.despues : h.antes + n + 1) - h.antes;
      h.i.forEach(function (i, j) { r[i] = ancho > n ? h.antes + Math.round((j + 1) * ancho / (n + 1)) : null; });
    });
    return r;
  }
  // Una campaña nueva, con sus valores de fábrica
  function nuevaCampana(o) {
    o = o || {};
    var K = D.campanas, pl = K.plantillas.find(function (p) { return p.id === o.plantilla; }) || K.plantillas[0];
    var gid = (o.grupo && o.grupo.id) || pl.grupo || K.grupos[0].id, gdef = K.grupos.find(function (g) { return g.id === gid; }) || K.grupos[0];
    return {
      id: null, nombre: o.nombre || '', plantilla: pl.id, mensaje: pl.texto,
      grupo: { id: gdef.id, dias: (o.grupo && o.grupo.dias) || (K.grupos.find(function (g) { return g.dias; }) || {}).fabrica || 60, cat: (o.grupo && o.grupo.cat) || '' },
      adjunto: Object.assign({ tipo: '', monto: K.valeFabrica, promo: '' }, o.adjunto || {}),
      plan: { tipo: 'ahora', fecha: aISO(C.dia(1)), hora: K.horaFabrica },
      situacion: 'borrador', estado: 'activo', cuando: null, creada: C.ahora(), quien: o.quien || (C.E.sesion && C.E.sesion.persona) || null,
      a: [], fuera: {}, bajas: [], vales: {}, autorizo: null, historial: []
    };
  }

  /* ======================== Las reglas y la cuenta de cada cliente ======================== */
  function reglaHoy() { var l = S().reglas; return l[l.length - 1]; }
  function reglaEn(f, fecha) { var l = f.reglas, r = l[0]; l.forEach(function (x) { if (x.desde <= fecha) r = x; }); return r; }
  function enPausa(f, fecha) { return f.programa.pausas.some(function (p) { return p.desde <= fecha && (p.hasta == null || fecha < p.hasta); }); }
  // Si una venta da puntos: el programa estaba prendido ese día y con puntos, y la sede y el canal entran en la regla
  function gana(f, v, reg) {
    var P = f.programa;
    if (P.situacion === 'nuevo' || P.desde == null || v.fecha < P.desde || enPausa(f, v.fecha) || modoDeVenta(f, v) !== 'puntos') return false;
    if (reg.sedes !== 'todas' && reg.sedes.indexOf(v.sede) < 0) return false;
    return reg.pedidos || !v.canal;
  }
  function neto(v) { return r2(C.totalVenta(v) - C.devuelto(v)); }
  function comprado(ventas, desde, hasta) { return r2(ventas.reduce(function (a, v) { return a + (v.fecha >= desde && v.fecha < hasta ? neto(v) : 0); }, 0)); }
  function nivelesDe(reg) { return (reg.niveles || []).filter(function (n) { return n.estado === 'activo'; }).sort(function (a, b) { return b.desde - a.desde; }); }
  // El nivel de un cliente en una fecha: el más alto que alcanza con lo comprado en los meses que mira ese nivel
  function nivelEn(reg, ventas, fecha) {
    return nivelesDe(reg).find(function (n) { return comprado(ventas, masMeses(fecha, -n.meses), fecha) >= n.desde; }) || null;
  }
  function textoPorSol(n) { return n >= 1 ? C.cuenta(n, 'punto', 'puntos') + ' por cada sol de compra' : '1 punto por cada ' + C.soles(r2(1 / n)) + ' de compra'; }
  function valor(puntos, R) { return r2(puntos * (R || reglaHoy()).valor); }
  /* La cuenta de puntos de un cliente. Nada de esto se guarda: sale de sus ventas y de los
     movimientos (canjes y ajustes), en orden. Los puntos vencen cuando pasa el plazo sin comprar:
     el vencimiento sale en la lista como un movimiento más. */
  function cuentaDe(f, c, ventas, R, hoy) {
    var ev = [];
    ventas.forEach(function (v) {
      var reg = reglaEn(f, v.fecha), niv = null, p = 0;
      if (gana(f, v, reg)) { niv = nivelEn(reg, ventas, v.fecha); p = Math.floor(neto(v) * reg.porSol * (1 + (niv ? niv.mas : 0))); }
      // Con la tarjeta de sellos, comprar no le da más plazo a los puntos que quedan
      ev.push({ fecha: v.fecha, tipo: 'compra', venta: v.id, soles: neto(v), puntos: p, nivel: niv ? niv.nombre : '', renueva: modoDeVenta(f, v) === 'puntos' });
    });
    f.mov.forEach(function (m) { if (m.cliente === c.id) ev.push({ fecha: m.fecha, tipo: m.tipo, puntos: m.puntos, m: m }); });
    // Al pasar a la tarjeta de sellos, los puntos que quedan tienen el plazo completo desde ese día
    ((f.sellos || {}).modo || []).forEach(function (m) { if (m.modo === 'sellos') ev.push({ fecha: m.desde, tipo: 'a-sellos', puntos: 0 }); });
    ev.sort(function (a, b) { return a.fecha - b.fecha; });
    var x = { id: c.id, c: c, saldo: 0, ganados: 0, canjeados: 0, ajustados: 0, vencidos: 0, vencioEl: null, ultima: 0, compras: ventas.length, mov: [] }, reloj = 0;
    function vencer(hasta) {
      if (!R.venceMeses || !reloj || x.saldo <= 0) return;
      var lim = masMeses(reloj, R.venceMeses);
      if (lim >= hasta) return;
      x.mov.push({ fecha: lim, tipo: 'vence', puntos: -x.saldo, saldo: 0 });
      x.vencidos += x.saldo; x.vencioEl = lim; x.saldo = 0;
    }
    ev.forEach(function (y) {
      vencer(y.fecha);
      if (y.tipo === 'a-sellos') { if (x.saldo > 0) reloj = Math.max(reloj, y.fecha); return; }
      if (y.tipo === 'compra') { x.ultima = y.fecha; if (y.renueva) reloj = y.fecha; x.ganados += y.puntos; }
      else if (y.tipo === 'canje') x.canjeados += -y.puntos;
      else { x.ajustados += y.puntos; if (y.puntos > 0) reloj = Math.max(reloj, y.fecha); }
      x.saldo += y.puntos; y.saldo = x.saldo;
      if (y.tipo !== 'compra' || y.puntos) x.mov.push(y);
    });
    vencer(hoy);
    x.vence = R.venceMeses && reloj && x.saldo > 0 ? masMeses(reloj, R.venceMeses) : null;
    x.porPerder = x.vence != null && C.diasHasta(x.vence) <= D.fidelidad.porPerderDias;
    x.nivel = nivelEn(R, ventas, hoy);
    // Cuánto le falta para el nivel que sigue
    var sube = nivelesDe(R).slice().reverse().find(function (n) { return !x.nivel || n.desde > x.nivel.desde; });
    x.falta = sube ? { nivel: sube, soles: r2(sube.desde - comprado(ventas, masMeses(hoy, -sube.meses), hoy)) } : null;
    x.total = comprado(ventas, 0, hoy + DIA);
    return x;
  }
  function ventasPorCliente() {
    var r = {};
    C.E.ventas.forEach(function (v) { if (!v.anulada && v.cliente && v.cliente !== 'publico') (r[v.cliente] = r[v.cliente] || []).push(v); });
    Object.keys(r).forEach(function (k) { r[k].sort(function (a, b) { return a.fecha - b.fecha; }); });
    return r;
  }
  // La cuenta de todos los clientes con ficha, por su id
  function cuentas() {
    var f = S(), por = ventasPorCliente(), R = f.reglas[f.reglas.length - 1], hoy = C.ahora(), r = {};
    nombrados().forEach(function (c) { r[c.id] = cuentaDe(f, c, por[c.id] || [], R, hoy); });
    return r;
  }
  function todas(cu) { return Object.keys(cu).map(function (k) { return cu[k]; }); }
  /* Los puntos de un cliente, para otras pantallas. «minimo»: desde cuántos se canjea. «valor»: soles
     por punto. «canjea»: si en este momento la caja puede canjearle puntos con C.canjearPuntos */
  C.puntosDe = function (id) {
    var c = cuentas()[id], R = reglaHoy();
    return c ? { puntos: c.saldo, valen: valor(c.saldo), vence: c.vence, nivel: c.nivel ? c.nivel.nombre : '', minimo: R.minimo, valor: R.valor,
      canjea: c.saldo >= R.minimo && S().programa.situacion !== 'nuevo' && cajaCanjea() && C.puedeAccion('pt-canjear') } : null;
  };
  function estadoPuntos(x, R) {
    if (x.porPerder) return { t: C.cuando(x.vence, 'Los pierde', 'Los perdió'), tono: 'aviso', ic: 'clock' };
    if (x.saldo >= R.minimo) return { t: 'Puede canjear', tono: 'ok', ic: 'circle-check' };
    if (x.saldo > 0) return { t: 'Le faltan ' + pts(R.minimo - x.saldo) + ' para canjear', tono: 'neutro', ic: 'ticket' };
    if (x.vencioEl && x.mov.length && x.mov[x.mov.length - 1].tipo === 'vence') return { t: 'Vencieron el ' + C.fecha(x.vencioEl), tono: 'neutro', ic: 'clock' };
    return { t: 'Sin puntos', tono: 'neutro', ic: 'minus' };
  }

  /* ======================== Propuesta: la tarjeta de sellos de cada cliente ======================== */
  function reglaSelloHoy() { var l = S().sellos.reglas; return l[l.length - 1]; }
  function reglaSelloEn(f, fecha) { var l = f.sellos.reglas, r = l[0]; l.forEach(function (x) { if (x.desde <= fecha) r = x; }); return r; }
  // Si una venta pone un sello: el programa estaba prendido y con la tarjeta, la sede entra y la compra llega al mínimo
  function ganaSello(f, v, reg) {
    var P = f.programa;
    if (P.situacion === 'nuevo' || P.desde == null || v.fecha < P.desde || enPausa(f, v.fecha) || modoDeVenta(f, v) !== 'sellos') return false;
    if (reg.sedes !== 'todas' && reg.sedes.indexOf(v.sede) < 0) return false;
    return neto(v) >= reg.compra;
  }
  /* La tarjeta de un cliente. Tampoco se guarda: sale de sus ventas y de lo hecho a mano, en orden. Al
     juntar los sellos de la tarjeta gana el regalo que decía la regla ese día, y empieza otra tarjeta.
     Los sellos vencen si pasa el plazo sin comprar, y solo mientras el negocio usa la tarjeta: con
     puntos se guardan quietos. Un regalo ganado no vence. */
  function tarjetaDe(f, c, ventas, SR, hoy) {
    var ev = [], dias = {}, tope = D.sellos.porDia;
    ventas.forEach(function (v) {
      var d = aISO(v.fecha);
      if (!ganaSello(f, v, reglaSelloEn(f, v.fecha)) || (tope && (dias[d] || 0) >= tope)) return;
      dias[d] = (dias[d] || 0) + 1;
      ev.push({ fecha: v.fecha, tipo: 'compra', venta: v.id, soles: neto(v), sellos: 1 });
    });
    f.sellos.mov.forEach(function (m) { if (m.cliente === c.id) ev.push({ fecha: m.fecha, tipo: m.tipo, sellos: m.sellos || 0, m: m }); });
    f.sellos.reglas.slice(1).forEach(function (r) { ev.push({ fecha: r.desde, tipo: 'regla' }); });
    f.sellos.modo.forEach(function (m) { ev.push({ fecha: m.desde, tipo: 'modo', modo: m.modo }); });
    ev.sort(function (a, b) { return a.fecha - b.fecha; });
    var x = { id: c.id, c: c, sellos: 0, premios: [], ganados: 0, entregados: 0, vencidos: 0, vencioEl: null, ultimo: 0, mov: [] };
    var reloj = 0, usa = D.sellos.modoFabrica === 'sellos';
    function vencer(hasta) {
      if (!SR.venceMeses || !usa || !reloj || x.sellos <= 0) return;
      var lim = masMeses(reloj, SR.venceMeses);
      if (lim >= hasta) return;
      x.mov.push({ fecha: lim, tipo: 'vence', sellos: -x.sellos });
      x.vencidos += x.sellos; x.vencioEl = lim; x.sellos = 0;
    }
    function llenar(fecha) {
      var R = reglaSelloEn(f, fecha);
      while (x.sellos >= R.llena) {
        x.sellos -= R.llena;
        x.premios.push({ fecha: fecha, premio: C.copia(R.premio) });
        x.mov.push({ fecha: fecha, tipo: 'llena', sellos: 0, premio: C.copia(R.premio) });
      }
    }
    ev.forEach(function (y) {
      vencer(y.fecha);
      if (y.tipo === 'modo') { var antes = usa; usa = y.modo === 'sellos'; if (usa && !antes && x.sellos > 0) reloj = y.fecha; return; }
      if (y.tipo === 'regla') { llenar(y.fecha); return; }
      if (y.tipo === 'entrega') { x.premios.shift(); x.entregados++; x.mov.push(y); return; }
      if (y.tipo === 'compra') x.ganados++;
      // Sumar sellos puede llenar la tarjeta; quitar no baja de cero
      if (y.sellos > 0) { x.sellos += y.sellos; x.ultimo = reloj = Math.max(reloj, y.fecha); x.mov.push(y); llenar(y.fecha); }
      else { x.sellos = Math.max(0, x.sellos + y.sellos); x.mov.push(y); }
    });
    vencer(hoy);
    x.llena = SR.llena; x.falta = Math.max(0, SR.llena - x.sellos);
    x.vence = SR.venceMeses && usa && reloj && x.sellos > 0 ? masMeses(reloj, SR.venceMeses) : null;
    x.porPerder = x.vence != null && C.diasHasta(x.vence) <= D.fidelidad.porPerderDias;
    return x;
  }
  // La tarjeta de todos los clientes con ficha, por su id
  function tarjetas() {
    var f = S(), por = ventasPorCliente(), SR = reglaSelloHoy(), hoy = C.ahora(), r = {};
    nombrados().forEach(function (c) { r[c.id] = tarjetaDe(f, c, por[c.id] || [], SR, hoy); });
    return r;
  }
  function sellosTxt(n) { return C.cuenta(n, 'sello', 'sellos'); }
  // El regalo en pocas palabras: «Polo básico de algodón», «Un vale de S/ 30.00», «Un descuento de 20%»
  function premioTxt(p) {
    if (!p) return '';
    if (p.tipo === 'vale') return 'Un vale de ' + C.soles(p.monto);
    if (p.tipo === 'pct') return 'Un descuento de ' + pctTxt(p.pct);
    var pr = C.producto(p.producto);
    return pr ? pr.nombre : 'Un producto de regalo';
  }
  function faltaPoco(x) { return x.sellos > 0 && x.falta <= D.sellos.faltaPoco; }
  function faltaTxt(x) { return x.falta === 1 ? 'Le falta un sello para su regalo' : 'Le faltan ' + x.falta + ' sellos para su regalo'; }
  function estadoSellos(x) {
    if (x.premios.length) return { t: x.premios.length > 1 ? 'Ganó ' + x.premios.length + ' regalos' : 'Ganó su regalo', tono: 'ok', ic: 'package-check' };
    if (x.porPerder) return { t: C.cuando(x.vence, 'Los pierde', 'Los perdió'), tono: 'aviso', ic: 'clock' };
    if (faltaPoco(x)) return { t: x.falta === 1 ? 'Le falta un sello' : 'Le faltan ' + x.falta + ' sellos', tono: 'aviso', ic: 'circle-check' };
    if (x.sellos) return { t: 'Le faltan ' + x.falta + ' sellos', tono: 'neutro', ic: 'circle-check' };
    if (x.vencioEl && x.mov.length && x.mov[x.mov.length - 1].tipo === 'vence') return { t: 'Vencieron el ' + C.fecha(x.vencioEl), tono: 'neutro', ic: 'clock' };
    return { t: 'Sin sellos', tono: 'neutro', ic: 'minus' };
  }
  // Los sellos dibujados: un círculo por sello, llenos los que tiene. El último lleva el regalo
  function circulosHTML(x, grande) {
    var h = '';
    for (var i = 0; i < x.llena; i++) {
      var lleno = i < x.sellos, ultimo = i === x.llena - 1;
      h += '<span class="se-sello' + (lleno ? ' lleno' : '') + (ultimo ? ' premio' : '') + '">' + (lleno ? C.ic('check', 'ic-16') : ultimo ? C.ic('package-check', 'ic-16') : '') + '</span>';
    }
    return '<span class="se-sellos' + (grande ? ' se-sellos-grande' : '') + '" aria-hidden="true">' + h + '</span>';
  }
  // La tarjeta como la vería el cliente: el negocio, sus sellos y qué gana
  function tarjetaHTML(x, SR) {
    // El regalo de esta tarjeta: el de la regla de hoy. El que ya ganó lo dice el aviso de su panel
    var neg = C.negocio(), regalo = minus(premioTxt(SR.premio));
    return '<div class="se-tarjeta" role="img" aria-label="' + e('Tarjeta de sellos de ' + x.c.nombre + ': ' + x.sellos + ' de ' + x.llena + '. Con ' + x.llena + ' se lleva ' + regalo + '.') + '">' +
      '<div class="se-tarjeta__enc"><b>' + e(neg.nombre) + '</b><span>Tarjeta de sellos</span></div>' + circulosHTML(x, true) +
      '<div class="se-tarjeta__pie"><span>' + (x.sellos ? x.sellos + ' de ' + x.llena : x.premios && x.premios.length ? 'Empieza otra tarjeta' : 'Ningún sello todavía') + '</span><span>Con ' + x.llena + ': ' + e(regalo) + '</span></div></div>';
  }

  /* ======================== El permiso para escribirles ======================== */
  function permiso(id) { var l = (C.E.permisosMensajes || {})[id] || []; return l.length ? l[l.length - 1] : null; }
  // Por qué un cliente queda fuera de una campaña; '' si se le puede escribir
  function porQueFuera(c) {
    var p = permiso(c.id);
    if (!p) return 'sin-permiso';
    if (!p.acepta) return 'retiro';
    return c.celular ? '' : 'sin-celular';
  }
  // Por qué quedan fuera: «2 no dijeron que sí y 1 pidió que no le escriban». Con un solo motivo
  // el número ya va en la frase de antes: «3 quedan fuera: no dijeron que sí»
  function fueraTxt(cuenta) {
    var K = D.campanas.fuera, ks = Object.keys(K).filter(function (k) { return cuenta[k] > 0; });
    return enFrase(ks.map(function (k) { var t = K[k][cuenta[k] === 1 ? 0 : 1]; return ks.length === 1 ? t : C.numero(cuenta[k]) + ' ' + t; }));
  }
  function sumaFuera(cuenta) { return Object.keys(cuenta || {}).reduce(function (a, k) { return a + (cuenta[k] || 0); }, 0); }

  /* ======================== Los grupos de una campaña ======================== */
  // Quiénes entran en cada grupo. El nombre y los valores de cada grupo están en D.campanas.grupos
  var GRUPOS = {
    'no-vuelven': function (g, def, cu) { return todas(cu).filter(function (x) { return x.ultima && hace(x.ultima) >= g.dias; }); },
    'mas-compran': function (g, def, cu, por) {
      var desde = masMeses(C.ahora(), -def.meses), hasta = C.ahora() + DIA;
      return todas(cu).map(function (x) { return [x, comprado(por[x.id] || [], desde, hasta)]; }).filter(function (y) { return y[1] > 0; })
        .sort(function (a, b) { return b[1] - a[1]; }).slice(0, def.n).map(function (y) { return y[0]; });
    },
    'cumple': function (g, def, cu) {
      var mes = String(new Date(C.HOY).getMonth() + 1).padStart(2, '0'), f = S();
      return todas(cu).filter(function (x) { return String(cumpleDe(x.id)).slice(0, 2) === mes; });
    },
    'categoria': function (g, def, cu, por) {
      if (!g.cat) return [];
      var desde = masMeses(C.ahora(), -def.meses);
      return todas(cu).filter(function (x) {
        return (por[x.id] || []).some(function (v) { return v.fecha >= desde && v.lineas.some(function (l) { var p = C.producto(l.p); return p && p.cat === g.cat; }); });
      });
    },
    'por-perder': function (g, def, cu) { return todas(cu).filter(function (x) { return x.porPerder; }); },
    'todos': function (g, def, cu) { return todas(cu); },
    'falta-sello': function (g, def, cu) { var t = tarjetas(); return todas(cu).filter(function (x) { return t[x.id] && faltaPoco(t[x.id]); }); },
    'regalo-listo': function (g, def, cu) { var t = tarjetas(); return todas(cu).filter(function (x) { return t[x.id] && t[x.id].premios.length > 0; }); }
  };
  // Lo que se ofrece según cómo premia hoy el negocio: lo marcado con «modo» sale solo con esa forma
  function delModo(x) { var m = Array.isArray(x) ? x[2] : x.modo; return !m || m === C.modoFidelidad(); }
  function grupoDef(id) { return D.campanas.grupos.find(function (g) { return g.id === id; }) || D.campanas.grupos[0]; }
  function grupoTxt(g) {
    var def = grupoDef(g.id), t = def.t.replace('{dias}', g.dias).replace('{n}', def.n);
    return g.id === 'categoria' && g.cat ? 'Compraron ' + C.categoria(g.cat).nombre.toLowerCase() : t;
  }
  // A quiénes les llega y quiénes quedan fuera, con su motivo
  function alcance(g, cu, por) {
    cu = cu || cuentas(); por = por || ventasPorCliente();
    var base = (GRUPOS[g.id] || GRUPOS.todos)(g, grupoDef(g.id), cu, por), r = { base: base, van: [], fuera: [], cuenta: {} };
    base.forEach(function (x) {
      var m = porQueFuera(x.c);
      if (!m) { r.van.push(x); return; }
      r.fuera.push({ x: x, motivo: m }); r.cuenta[m] = (r.cuenta[m] || 0) + 1;
    });
    return r;
  }

  /* ======================== El mensaje ======================== */
  // El texto que recibe un cliente: la plantilla con sus datos, lo que lleva pegado y cómo darse de baja
  function mensajePara(camp, c, x) {
    var K = D.campanas, R = reglaHoy();
    var t = String(camp.mensaje || '').replace(/\{(\w+)\}/g, function (todo, k) {
      if (k === 'cliente') return c ? corto(c) : 'su cliente';
      if (k === 'negocio') return C.negocio().nombre;
      if (k === 'puntos') return x ? C.numero(x.saldo) : '0';
      if (k === 'vence') return x && x.vence ? C.fecha(x.vence) : 'fin de mes';
      if (k === 'sellos' || k === 'regalo') {
        var t = c ? tarjetas()[c.id] : null;
        if (k === 'sellos') return t ? C.numero(t.sellos) : '0';
        return minus(premioTxt(t && t.premios.length ? t.premios[0].premio : reglaSelloHoy().premio));
      }
      return todo;
    });
    var ad = camp.adjunto || {}, extra = '';
    if (ad.tipo === 'vale') {
      var v = c && camp.vales[c.id] && C.vale ? C.vale(camp.vales[c.id]) : null;
      extra = K.textoVale.replace('{monto}', C.soles(ad.monto)).replace('{codigo}', v ? v.codigo : '(su código)')
        .replace('{vence}', C.fecha(v ? v.vence : C.dia(C.regla('vale-vigencia') || D.fidelidad.valeDias)));
    }
    if (ad.tipo === 'promo' && promo(ad.promo)) {
      var pr = promo(ad.promo);
      extra = K.textoPromo.replace('{promo}', pr.nombre).replace('{que}', quePromo(pr)).replace('{hasta}', C.diaMes(pr.hasta));
    }
    return { texto: t, extra: extra, baja: K.baja, valor: R.valor };
  }
  // Así se ve en el celular del cliente
  function celularHTML(camp, c, x) {
    var m = mensajePara(camp, c, x), neg = C.negocio();
    return '<div class="fi-cel" aria-label="Así le llega el mensaje">' +
      '<div class="fi-cel__enc"><span class="avatar">' + e(neg.nombre.charAt(0)) + '</span><span class="prod__texto"><b>' + e(neg.nombre) + '</b><span>' + e(numeroNegocio() || 'El WhatsApp de su negocio') + '</span></span></div>' +
      '<div class="fi-cel__chat">' +
        (m.texto.trim() ? '<div class="globo-msg fi-cel__globo">' + e(m.texto) + (m.extra ? '\n\n' + e(m.extra) : '') + '\n\n<span class="suave">' + e(m.baja) + '</span></div>'
          : '<p class="suave chico">Escriba el mensaje para verlo aquí.</p>') +
      '</div></div>';
  }

  /* ======================== Pantalla: programa de puntos ========================
     Propuesta: no está en las olas 0 a 4. Arriba, en una línea, cuántos clientes tienen puntos
     y cuánto entregó en canjes este mes. Debajo: los clientes, las reglas y los movimientos. */
  // «s…»: lo mismo para la tarjeta de sellos. «abrir»: el cliente cuyo panel se abre al llegar desde su ficha
  var vista = { pestana: 'clientes', filtro: 'todos', q: '', pag: 1, mov: 'canjes', movPag: 1, sfiltro: 'todos', sq: '', spag: 1, smov: 'regalos', smovPag: 1, abrir: '' };
  C.ruta('puntos', function () {
    var f = S(), P = f.programa, R = reglaHoy(), abrir = vista.abrir;
    vista.abrir = '';
    if (P.situacion === 'nuevo') { pantallaPorPrender(R); return; }
    if (modoEn(f, C.ahora()) === 'sellos') { pantallaSellos(f); if (abrir) setTimeout(function () { panelSellos(abrir); }, 0); return; }
    if (abrir) setTimeout(function () { panelCliente(abrir); }, 0);
    var cu = cuentas(), con = todas(cu).filter(function (x) { return x.saldo > 0; }), total = con.reduce(function (a, x) { return a + x.saldo; }, 0), mes = inicioMes();
    var canjes = f.mov.reduce(function (a, m) { return a + (m.tipo === 'canje' && m.fecha >= mes ? m.soles || 0 : 0); }, 0);
    var bajada = con.length
      ? '<b class="peso">' + C.cuenta(con.length, 'cliente tiene', 'clientes tienen') + ' puntos</b>, que valen ' + C.soles(valor(total, R)) + '. Este mes entregó <b class="peso">' + C.soles(canjes) + '</b> en canjes.'
      : 'Todavía ningún cliente tiene puntos. Se ganan solos cuando la venta lleva el nombre del cliente.';
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Programa de puntos', bajada: bajada,
        acciones: '<button class="btn-ico btn-mas" data-accion="pt-menu" aria-haspopup="menu" aria-label="Más acciones del programa">' + C.ic('ellipsis') + '</button>' +
          '<button class="btn btn-principal" data-accion="pt-canjear">' + C.ic('ticket') + 'Canjear puntos</button>' }) +
      (P.situacion === 'pausado' ? pausaHTML(P) : '') +
      C.pestanas('puntos', [['clientes', 'Clientes'], ['reglas', 'Reglas'], ['mov', 'Movimientos']], vista.pestana) +
      '<div id="pt-cuerpo" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Programa de puntos', activo: 'puntos', html: html });
    pintarPuntos();
  });
  function pausaHTML(P) {
    var p = P.pausas[P.pausas.length - 1];
    return '<div class="aviso aviso-fila">' + C.ic('pause') + '<span><b>El programa está en pausa desde el ' + C.fecha(p.desde) + '.</b> ' +
      (enSellos() ? 'Las compras no ponen sellos. Los regalos que ya ganaron sus clientes se pueden entregar.' : 'Las compras no dan puntos. Los que ya tienen sus clientes se pueden canjear.') + '</span>' +
      '<button class="btn btn-2" data-accion="pt-reanudar">' + C.ic('play') + 'Reanudar</button></div>';
  }
  // El programa todavía no se prendió: qué es y con qué reglas nace
  function pantallaPorPrender(R) {
    var puede = C.puedeAccion('pt-prender');
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ titulo: 'Programa de puntos', bajada: 'Premie a quien vuelve: sus clientes ganan puntos al comprar y los usan como descuento.' }) +
      '<div class="tarjeta-plana">' + C.vacio({ icono: 'ticket', titulo: 'Todavía no prendió su programa de puntos',
        texto: 'Viene listo con las reglas de abajo. ' + (puede ? 'Las cambia cuando quiera.' : 'Lo prende quien administra el negocio.'),
        boton: '<button class="btn btn-principal" data-accion="pt-prender">' + C.ic('play') + 'Prender el programa</button>' }) + '</div>' +
      '<section class="bloque" aria-labelledby="t-pt-r0"><h2 id="t-pt-r0">Las reglas con las que nace</h2>' + reglasHTML(R, false) + '</section></div>';
    C.pantalla({ titulo: 'Programa de puntos', activo: 'puntos', html: html });
  }
  function pintarPuntos() {
    if (!document.getElementById('pt-cuerpo')) return;
    var s = enSellos();
    if (vista.pestana === 'reglas') pintarReglas();
    else if (vista.pestana === 'mov') { if (s) pintarMovSellos(); else pintarMovimientos(); }
    else if (s) pintarSellos(); else pintarClientes();
  }
  // Volver a dibujar la pantalla después de un cambio, sin perder la pestaña ni el filtro
  function refrescar() { if (C.actual() === 'puntos') C.resolver(); }

  /* ---------- Pestaña: clientes ---------- */
  function filtrosPuntos(R) {
    var niv = nivelesDe(R), l = [['todos', 'Todos'], ['canjean', 'Pueden canjear'], ['perder', 'Por perder puntos']];
    if (niv.length) l.push(['nivel', niv.length === 1 ? niv[0].nombre : 'Con nivel']);
    return l;
  }
  function enFiltro(x, k, R) { return k === 'todos' || (k === 'canjean' && x.saldo >= R.minimo) || (k === 'perder' && x.porPerder) || (k === 'nivel' && !!x.nivel); }
  function pintarClientes() {
    var R = reglaHoy(), todos = todas(cuentas()), fs = filtrosPuntos(R);
    if (!fs.some(function (x) { return x[0] === vista.filtro; })) vista.filtro = 'todos';
    document.getElementById('pt-cuerpo').innerHTML =
      '<div class="chips chips-desliza" role="group" aria-label="Qué clientes ver">' + fs.map(function (x) {
        return chip('pt-filtro', x[0], x[1], vista.filtro === x[0], todos.filter(function (y) { return enFiltro(y, x[0], R); }).length);
      }).join('') + '</div>' +
      '<div class="filtros filtros-uno"><div class="campo"><label for="pt-q">Buscar clientes</label><div class="control-ico">' + C.ic('search') +
        '<input class="control" id="pt-q" data-entrada="pt-q" value="' + e(vista.q) + '" placeholder="Nombre, DNI, RUC o celular" autocomplete="off"></div></div></div>' +
      '<div id="pt-lista"></div>';
    pintarLista();
  }
  function subCliente(x) {
    return (x.nivel ? e(x.nivel.nombre) + ', ' : '') + (x.ultima ? (x.nivel ? 'última compra: ' : 'Última compra: ') + e(minus(C.diaCorto(x.ultima))) : (x.nivel ? 'todavía no compra' : 'Todavía no compra'));
  }
  function pintarLista() {
    var cont = document.getElementById('pt-lista'); if (!cont) return;
    var R = reglaHoy(), F = D.fidelidad;
    var l = todas(cuentas()).filter(function (x) {
      return enFiltro(x, vista.filtro, R) && (!vista.q || C.coincide([x.c.nombre, x.c.dni, x.c.ruc, x.c.celular].join(' '), vista.q));
    });
    l.sort(vista.filtro === 'perder' ? function (a, b) { return a.vence - b.vence; } : function (a, b) { return b.saldo - a.saldo || b.ultima - a.ultima; });
    if (!l.length) {
      cont.innerHTML = '<div class="tabla-caja">' + (vista.q
        ? C.vacio({ icono: 'search', titulo: 'No hay clientes con «' + vista.q + '»', texto: 'Pruebe con el nombre, el DNI o el celular.' })
        : C.vacio({ icono: 'ticket', titulo: { todos: 'Todavía no tiene clientes con ficha', canjean: 'Nadie llega todavía a ' + pts(R.minimo), perder: 'Nadie está por perder sus puntos', nivel: 'Todavía nadie llega a este nivel' }[vista.filtro],
          texto: { todos: 'Los puntos se ganan cuando la venta lleva el nombre del cliente. En la caja, elija al cliente antes de cobrar.', canjean: 'Es lo mínimo para canjear. Lo cambia en «Reglas».',
            perder: 'Aquí salen los clientes a quienes les vencen en los próximos ' + F.porPerderDias + ' días.', nivel: 'Un cliente sube de nivel solo, por lo que compra.' }[vista.filtro] })) + '</div>';
      return;
    }
    vista.pag = enPagina(vista.pag, l.length, F.porPagina);
    var desde = (vista.pag - 1) * F.porPagina, pag = l.slice(desde, desde + F.porPagina);
    cont.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cliente</th><th class="der">Puntos</th><th class="der col-ancha">Ganó</th><th class="der col-ancha">Canjeó</th><th>Estado</th><th><span class="oculto">Acciones</span></th></tr></thead><tbody>' +
      pag.map(function (x) {
        var id = e(x.id);
        return '<tr class="clic" data-accion="pt-ver" data-id="' + id + '">' +
          '<td><div class="doble"><a class="fila-enlace" href="#puntos" data-accion="pt-ver" data-id="' + id + '">' + e(x.c.nombre) + '</a><span>' + subCliente(x) + '</span></div></td>' +
          '<td class="der"><div class="doble"><b class="num peso">' + C.numero(x.saldo) + '</b><span class="num">' + (x.saldo ? 'valen ' + C.soles(valor(x.saldo, R)) : 'sin puntos') + '</span></div></td>' +
          '<td class="der col-ancha"><div class="doble"><b class="num" style="font-weight:400">' + C.numero(x.ganados) + '</b>' + (x.ajustados ? '<span class="num">' + signo(x.ajustados) + ' a mano</span>' : '') + '</div></td>' +
          '<td class="der col-ancha"><div class="doble"><b class="num" style="font-weight:400">' + (x.canjeados ? C.numero(x.canjeados) : '0') + '</b>' + (x.vencidos ? '<span class="num">vencieron ' + C.numero(x.vencidos) + '</span>' : '') + '</div></td>' +
          '<td class="celda-estado">' + C.estadoHTML(estadoPuntos(x, R)) + '</td>' +
          '<td class="der"><button class="btn-ico btn-mas" data-accion="pt-fila-menu" data-id="' + id + '" aria-haspopup="menu" aria-label="Más acciones de ' + e(x.c.nombre) + '">' + C.ic('ellipsis') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + pag.map(function (x) {
        return '<button class="fila-movil" data-accion="pt-ver" data-id="' + e(x.id) + '"><b class="fila-movil__titulo">' + e(x.c.nombre) + '</b><b class="fila-movil__monto num">' + pts(x.saldo) + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoPuntos(x, R)) + '</span><span class="fila-movil__meta suave chico">' + (x.saldo ? 'Valen ' + C.soles(valor(x.saldo, R)) : subCliente(x)) + '</span></button>';
      }).join('') + '</div>' +
      paginasHTML({ total: l.length, pag: vista.pag, porPagina: F.porPagina, accion: 'pt-pag' }) + '</div>';
  }

  /* ---------- Los movimientos de un cliente y de todos ---------- */
  // Qué pasó en un movimiento, en una frase, y con quién
  function textoMov(y, R) {
    if (y.tipo === 'compra') return { t: 'Compra <span class="mono nw">' + e(y.venta) + '</span>, por ' + C.soles(y.soles) + (y.nivel ? '. Ganó más por ser ' + e(minus(y.nivel)) : ''), quien: '' };
    if (y.tipo === 'vence') return { t: 'Vencieron por ' + C.cuenta(R.venceMeses, 'mes', 'meses') + ' sin comprar', quien: '' };
    var m = y.m, v = m.vale && C.vale ? C.vale(m.vale) : null;
    if (y.tipo === 'canje') return { t: (v ? (m.caja ? 'Canje en la caja por el vale' : 'Canje por el vale') + ' <span class="mono nw">' + e(v.codigo) + '</span>' : m.venta ? 'Canje al pagar la venta <span class="mono nw">' + e(m.venta) + '</span>' : 'Canje') + ', de ' + C.soles(m.soles), quien: m.quien };
    return { t: 'Ajuste a mano: ' + e(minus(m.motivo)) + (m.nota ? '. ' + e(m.nota) : ''), quien: m.quien, autorizo: m.autorizo };
  }
  function quienMov(t) {
    return (t.quien ? e(C.persona(t.quien).corto || C.persona(t.quien).nombre) : '') + (t.autorizo ? ', autorizó ' + e(C.persona(t.autorizo).corto || C.persona(t.autorizo).nombre) : '');
  }
  function filaMovPanel(y, R) {
    var t = textoMov(y, R), q = quienMov(t);
    return '<div class="fila-ajuste fi-mov"><span class="fila-ajuste__texto"><span class="chico">' + t.t + '</span><span class="suave chico">' + C.diaHora(y.fecha) + (q ? ', ' + q : '') + '</span></span>' +
      '<span class="fila-ajuste__fin"><b class="num peso' + (y.puntos < 0 ? ' medio' : '') + '">' + signo(y.puntos) + '</b></span></div>';
  }
  var FILTROS_MOV = [['canjes', 'Canjes'], ['ajustes', 'Ajustes a mano'], ['vencidos', 'Vencidos'], ['ganados', 'Ganados']];
  var TIPO_MOV = { canjes: 'canje', ajustes: 'ajuste', vencidos: 'vence', ganados: 'compra' };
  function pintarMovimientos() {
    var R = reglaHoy(), F = D.fidelidad, todos = [];
    todas(cuentas()).forEach(function (x) { x.mov.forEach(function (y) { todos.push({ x: x, y: y }); }); });
    var l = todos.filter(function (z) { return z.y.tipo === TIPO_MOV[vista.mov]; }).sort(function (a, b) { return b.y.fecha - a.y.fecha; });
    var chips = '<div class="chips chips-desliza" role="group" aria-label="Qué movimientos ver">' + FILTROS_MOV.map(function (x) {
      return chip('pt-mov', x[0], x[1], vista.mov === x[0], todos.filter(function (z) { return z.y.tipo === TIPO_MOV[x[0]]; }).length);
    }).join('') + '</div>';
    var cont = document.getElementById('pt-cuerpo');
    if (!l.length) {
      cont.innerHTML = chips + '<div class="tabla-caja">' + C.vacio({ icono: 'history',
        titulo: { canjes: 'Todavía nadie canjeó puntos', ajustes: 'No hay ajustes a mano', vencidos: 'A nadie le vencieron puntos', ganados: 'Todavía nadie ganó puntos' }[vista.mov],
        texto: { canjes: 'Un canje se hace desde «Canjear puntos» y le deja un vale al cliente.', ajustes: 'Un ajuste suma o quita puntos con su motivo. Queda con el nombre de quien lo hizo.',
          vencidos: R.venceMeses ? 'Los puntos vencen cuando el cliente pasa ' + C.cuenta(R.venceMeses, 'mes', 'meses') + ' sin comprar.' : 'En su programa los puntos no vencen.',
          ganados: 'Se ganan solos cuando la venta lleva el nombre del cliente.' }[vista.mov] }) + '</div>';
      return;
    }
    vista.movPag = enPagina(vista.movPag, l.length, F.porPagina);
    var desde = (vista.movPag - 1) * F.porPagina, pag = l.slice(desde, desde + F.porPagina);
    cont.innerHTML = chips + '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cuándo</th><th>Cliente</th><th>Qué pasó</th><th class="der">Puntos</th><th class="col-ancha">Quién</th></tr></thead><tbody>' +
      pag.map(function (z) {
        var t = textoMov(z.y, R);
        return '<tr><td class="nw">' + C.diaHora(z.y.fecha) + '</td><td><a class="fila-enlace" href="#puntos" data-accion="pt-ver" data-id="' + e(z.x.id) + '">' + e(z.x.c.nombre) + '</a></td>' +
          '<td class="medio">' + t.t + '</td><td class="der"><b class="num peso">' + signo(z.y.puntos) + '</b></td><td class="col-ancha medio">' + (quienMov(t) || '<span class="suave">El sistema</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + pag.map(function (z) {
        var t = textoMov(z.y, R);
        return '<button class="fila-movil" data-accion="pt-ver" data-id="' + e(z.x.id) + '"><b class="fila-movil__titulo">' + e(z.x.c.nombre) + '</b><b class="fila-movil__monto num">' + signo(z.y.puntos) + '</b>' +
          '<span class="fila-movil__meta medio chico" style="grid-column:1 / -1">' + t.t + '</span><span class="fila-movil__meta suave chico" style="grid-column:1 / -1">' + C.diaHora(z.y.fecha) + (quienMov(t) ? ', ' + quienMov(t) : '') + '</span></button>';
      }).join('') + '</div>' +
      paginasHTML({ total: l.length, pag: vista.movPag, porPagina: F.porPagina, accion: 'pt-mov-pag' }) + '</div>';
  }
  // El panel de un cliente: cuánto tiene, su nivel y sus movimientos
  function panelCliente(id) {
    var cu = cuentas(), x = cu[id], R = reglaHoy(), f = S();
    if (!x) return;
    var est = estadoPuntos(x, R), p = permiso(id), cumple = cumpleDe(id);
    var nivel = x.nivel ? '<li>' + C.ic('trending-up', 'ic-16') + '<span>' + e(x.nivel.nombre) + ': gana ' + e(minus(masTxt(x.nivel.mas))) + '.</span></li>'
      : x.falta && x.falta.soles > 0 ? '<li>' + C.ic('trending-up', 'ic-16') + '<span>Le faltan ' + C.soles(x.falta.soles) + ' en compras para ser ' + e(minus(x.falta.nivel.nombre)) + '.</span></li>' : '';
    var mov = x.mov.slice().reverse(), ver = D.fidelidad.porPagina;
    C.panel({
      titulo: 'Puntos de ' + corto(x.c),
      html: '<div class="vuelto"><span>' + (x.saldo ? 'Valen ' + C.soles(valor(x.saldo, R)) : 'Sin puntos') + '</span><b>' + pts(x.saldo) + '</b></div>' +
        '<ul class="fi-datos">' +
          '<li>' + C.ic(est.ic, 'ic-16') + '<span>' + e(est.t) + (x.vence && !x.porPerder ? '. Vencen el ' + C.fecha(x.vence) + ' si no vuelve a comprar' : '') + '.</span></li>' + nivel +
          '<li>' + C.ic('calendar', 'ic-16') + '<span>' + (cumple ? 'Cumple años el ' + cumpleTxt(cumple) + '.' : 'No tiene anotado su cumpleaños.') + '</span></li>' +
          '<li>' + C.ic(p && p.acepta ? 'message' : 'ban', 'ic-16') + '<span>' + (p && p.acepta ? 'Acepta recibir novedades por WhatsApp.' : p ? 'Pidió que no le escriban novedades.' : 'No ha dicho que acepta recibir novedades.') + '</span></li>' +
        '</ul>' +
        '<section class="bloque" aria-labelledby="t-pt-mov"><h3 id="t-pt-mov">Movimientos</h3>' +
          (mov.length ? '<div class="tarjeta-plana lista-simple">' + mov.slice(0, ver).map(function (y) { return filaMovPanel(y, R); }).join('') + '</div>' +
            (mov.length > ver ? '<p class="suave chico">Los últimos ' + ver + ' de ' + mov.length + '.</p>' : '')
            : '<p class="suave">Todavía no tiene movimientos. Gana puntos cuando una venta lleva su nombre.</p>') + '</section>' +
        '<a class="enlace" href="#cliente-' + e(id) + '">' + C.ic('user', 'ic-16') + 'Abrir su ficha</a>',
      pie: (x.saldo >= R.minimo ? '<button class="btn btn-principal" data-accion="pt-canjear" data-id="' + e(id) + '">' + C.ic('ticket') + 'Canjear</button>' : '') +
        '<button class="btn btn-2" data-accion="pt-ajustar" data-id="' + e(id) + '">' + C.ic('sliders') + 'Ajustar a mano</button>'
    });
  }
  function masTxt(mas) { var o = D.fidelidad.nivelMas.find(function (x) { return x[0] === mas; }); return o ? o[1] : pctTxt(mas) + ' más puntos'; }
  // El mes suelto va con mayúscula, como en una lista para elegir: «Diciembre»
  var fMes = new Intl.DateTimeFormat(D.idioma, { month: 'long' });
  function nombreMes(m) { return fMes.format(new Date(2026, m - 1, 1)); }
  // Dentro de una frase va en minúscula: «9 de diciembre». 2028 es bisiesto: así el 29 de febrero existe
  function cumpleTxt(mmdd) { var x = String(mmdd).split('-'); return C.diaMes(new Date(2028, +x[0] - 1, +x[1]).getTime()); }
  // El cumpleaños vive en la ficha del cliente (clientes.js): se lee y se anota ahí, para que no haya dos. Sin ella, el de aquí
  function cumpleDe(id) { return C.cumpleDe ? C.cumpleDe(id) : (S().cumples[id] || ''); }
  function anotarCumple(id, mmdd) { if (C.anotarCumple) return C.anotarCumple(id, mmdd); var f = S(), a = f.cumples[id] || ''; if (mmdd) f.cumples[id] = mmdd; else delete f.cumples[id]; return a; }

  /* ---------- Canjear: los puntos se vuelven un vale ---------- */
  /* El canje: un vale a nombre del cliente, que la caja recibe como forma de pago, y un movimiento
     que resta los puntos. Lo usan «Canjear puntos» de esta pantalla y la caja (C.canjearPuntos).
     «enCaja»: se canjeó al cobrar. «deshacer()» quita el vale y devuelve los puntos solo si el vale
     todavía no se usó en una venta; dice si pudo. */
  function canjear(f, x, n, R, enCaja) {
    var soles = valor(n, R);
    var v = C.crearVale({ cliente: x.id, monto: soles, origen: { tipo: 'mano', motivo: 'Canje de ' + pts(n) }, quien: yo() });
    var m = { id: 'M-' + f.sig.mov++, cliente: x.id, tipo: 'canje', puntos: -n, soles: soles, fecha: C.ahora(), quien: yo(), vale: v.id };
    if (enCaja) m.caja = true;
    f.mov.push(m); C.guardar();
    return { v: v, m: m, soles: soles, deshacer: function () {
      var t = C.tienda(), i = t.vales.indexOf(v), j = f.mov.indexOf(m);
      if (v.usos.some(function (u) { return !u.anulado; })) return false;
      if (i >= 0) { t.vales.splice(i, 1); if (v.id === 'V-' + (t.siguiente.vale - 1)) t.siguiente.vale--; }
      if (j >= 0) f.mov.splice(j, 1);
      C.guardar();
      return true;
    } };
  }
  // Si la caja puede canjear puntos hoy: el plan trae el programa, el módulo está prendido y hay vales
  function cajaCanjea() { return !!C.E && !C.rutaSinPlan('puntos') && !C.moduloApagado('puntos') && hayVales(); }
  /* La caja canjea puntos al cobrar (pdv.js), igual que «Canjear puntos»: devuelve
     { vale: el código del vale, soles, valeId, puntos, deshacer } o null si el cliente no tiene esos
     puntos, si no llegan a lo mínimo, si el programa no está prendido, si «Vales» no está o si quien
     cobra no puede canjear. Queda en los movimientos como un canje en la caja. */
  C.canjearPuntos = function (clienteId, puntos) {
    if (!cajaCanjea() || !C.puedeAccion('pt-canjear')) return null;
    var f = S(), R = reglaHoy(), x = cuentas()[clienteId], n = Math.floor(+puntos);
    if (f.programa.situacion === 'nuevo' || !x || !(n >= R.minimo) || n > x.saldo) return null;
    var r = canjear(f, x, n, R, true);
    // Deshacer también vuelve a dibujar «Programa de puntos», si es la pantalla abierta
    return { vale: r.v.codigo, soles: r.soles, valeId: r.v.id, puntos: n,
      deshacer: function () { var ok = r.deshacer(); refrescar(); return ok; } };
  };
  function panelCanje(id) {
    var f = S(), R = reglaHoy(), cu = cuentas();
    var pueden = todas(cu).filter(function (x) { return x.saldo >= R.minimo; }).sort(function (a, b) { return b.saldo - a.saldo; });
    if (!hayVales()) {
      C.panel({ titulo: 'Canjear puntos', html: '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>El canje se entrega como un vale que la caja recibe como forma de pago. «Vales» no está prendido o no viene en su plan.</span></p>' +
        '<p class="medio">Sus clientes siguen ganando puntos. Cuando tenga «Vales», los canjea desde aquí.</p>' });
      return;
    }
    if (id && cu[id] && cu[id].saldo < R.minimo) { C.aviso(corto(cu[id].c) + ' tiene ' + pts(cu[id].saldo) + '. Se canjea desde ' + pts(R.minimo) + '.', { icono: 'ticket' }); return; }
    if (!pueden.length) { C.aviso('Todavía ningún cliente llega a ' + pts(R.minimo) + ', lo mínimo para canjear.', { icono: 'ticket' }); return; }
    var x = id && cu[id] ? cu[id] : pueden[0];
    C.panel({
      titulo: 'Canjear puntos',
      html: campo('cj-cli', 'Cliente', '<select class="control" id="cj-cli">' + pueden.map(function (y) { return opt(y.id, y.c.nombre + ': ' + pts(y.saldo), x.id); }).join('') + '</select>') +
        campo('cj-pts', 'Cuántos puntos canjea', '<input class="control control-monto" id="cj-pts" inputmode="numeric" autocomplete="off" data-foco>',
          'Desde ' + pts(R.minimo) + '. Cada punto vale ' + C.soles(R.valor) + '.') +
        '<div class="chips" role="group" aria-label="Cantidades rápidas" id="cj-pre"></div>' +
        '<div class="vuelto"><span>Vale para su cliente</span><b id="cj-soles">' + C.soles(0) + '</b></div>' +
        '<p class="suave chico">Se crea un vale a su nombre. En la caja se usa como forma de pago, hasta el ' + C.fecha(C.dia(C.regla('vale-vigencia') || D.fidelidad.valeDias)) + '.</p>',
      pie: '<button class="btn btn-principal" id="cj-ok">' + C.ic('check') + 'Canjear y crear el vale</button>',
      alMontar: function (el) {
        var sel = el.querySelector('#cj-cli'), inp = el.querySelector('#cj-pts');
        function leer() { var n = Math.floor(C.leerMonto(inp.value)); return isNaN(n) ? 0 : n; }
        function pintar() { el.querySelector('#cj-soles').textContent = C.soles(valor(Math.max(0, leer()), R)); }
        function cliente() {
          x = cu[sel.value];
          inp.value = x.saldo;
          var pre = [['Lo mínimo', R.minimo], ['La mitad', Math.floor(x.saldo / 2)], ['Todos', x.saldo]].filter(function (p, i, l) { return p[1] >= R.minimo && l.findIndex(function (q) { return q[1] === p[1]; }) === i; });
          el.querySelector('#cj-pre').innerHTML = pre.map(function (p) { return '<button class="chip" data-n="' + p[1] + '">' + e(p[0]) + ': ' + C.numero(p[1]) + '</button>'; }).join('');
          errorEn(el, 'cj-pts', ''); pintar();
        }
        sel.addEventListener('change', cliente);
        inp.addEventListener('input', function () { errorEn(el, 'cj-pts', ''); pintar(); });
        el.querySelector('#cj-pre').addEventListener('click', function (ev) { var b = ev.target.closest('[data-n]'); if (b) { inp.value = b.dataset.n; errorEn(el, 'cj-pts', ''); pintar(); } });
        el.querySelector('#cj-ok').addEventListener('click', function () {
          var n = leer();
          if (errorEn(el, 'cj-pts', n < R.minimo ? 'Se canjea desde ' + pts(R.minimo) + '.' : n > x.saldo ? corto(x.c) + ' tiene ' + pts(x.saldo) + '.' : '')) return;
          var r = canjear(f, x, n, R, false);
          C.cerrarTodo(); refrescar();
          C.aviso('Canjeó ' + pts(n) + ' de ' + corto(x.c) + ': vale ' + r.v.codigo + ' por ' + C.soles(r.soles) + '.', { icono: 'ticket', boton: 'Deshacer', fn: function () {
            var ok = r.deshacer(); refrescar();
            C.aviso(ok ? 'Deshizo el canje. ' + corto(x.c) + ' vuelve a tener sus puntos.' : 'El vale ' + r.v.codigo + ' ya se usó en una venta: el canje queda.', { icono: ok ? 'undo' : 'alert' });
          } });
        });
        cliente();
      }
    });
  }

  /* ---------- Ajustar a mano: un movimiento nuevo, con su motivo ---------- */
  function panelAjuste(id) {
    var f = S(), F = D.fidelidad, cu = cuentas(), l = todas(cu).sort(function (a, b) { return a.c.nombre.localeCompare(b.c.nombre); });
    if (!l.length) { C.aviso('Todavía no tiene clientes con ficha.', { icono: 'user' }); return; }
    var pide = pideAjuste(), def = pide && C.permisoDef(pide), suma = true;
    C.panel({
      titulo: 'Ajustar puntos a mano',
      html: campo('aj-cli', 'Cliente', '<select class="control" id="aj-cli">' + l.map(function (y) { return opt(y.id, y.c.nombre + ': ' + pts(y.saldo), id || l[0].id); }).join('') + '</select>') +
        '<div class="campo"><span class="campo__rotulo" id="r-aj-que">Qué hace</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-aj-que" id="aj-que">' +
          '<button role="radio" aria-checked="true" data-v="1">' + C.ic('plus', 'ic-16') + 'Sumar puntos</button><button role="radio" aria-checked="false" data-v="0">' + C.ic('minus', 'ic-16') + 'Quitar puntos</button></div></div>' +
        campo('aj-pts', 'Cuántos puntos', '<input class="control control-monto" id="aj-pts" inputmode="numeric" autocomplete="off" placeholder="0" data-foco>', '<span id="aj-queda"></span>') +
        campo('aj-motivo', 'Motivo', '<select class="control" id="aj-motivo">' + F.motivosAjuste.map(function (m) { return opt(m, m, ''); }).join('') + '</select>') +
        campo('aj-nota', 'Nota', '<input class="control" id="aj-nota" autocomplete="off" placeholder="Opcional">') +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>No borra nada: queda como un movimiento nuevo con su nombre.' +
          (pide ? ' Lo autoriza ' + (C.conPin('autoriza') ? 'con su PIN ' : '') + e(def ? def.quien : 'el dueño') + '.' : '') + PROPUESTA + '</span></p>',
      pie: '<button class="btn btn-principal" id="aj-ok">' + C.ic('check') + 'Guardar el ajuste</button>',
      alMontar: function (el) {
        var sel = el.querySelector('#aj-cli'), inp = el.querySelector('#aj-pts'), mot = el.querySelector('#aj-motivo');
        function leer() { var n = Math.floor(C.leerMonto(inp.value)); return isNaN(n) ? 0 : n; }
        function pintar() {
          var x = cu[sel.value], n = leer(), q = x.saldo + (suma ? n : -n);
          el.querySelector('#aj-queda').textContent = n > 0 ? 'Queda con ' + pts(Math.max(0, q)) + '.' : 'Hoy tiene ' + pts(x.saldo) + '.';
        }
        el.querySelector('#aj-que').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-v]'); if (!b) return;
          suma = b.dataset.v === '1';
          el.querySelectorAll('#aj-que [role="radio"]').forEach(function (y) { y.setAttribute('aria-checked', String(y === b)); });
          errorEn(el, 'aj-pts', ''); pintar();
        });
        sel.addEventListener('change', pintar);
        inp.addEventListener('input', function () { errorEn(el, 'aj-pts', ''); pintar(); });
        el.querySelector('#aj-ok').addEventListener('click', function () {
          var x = cu[sel.value], n = leer(), nota = el.querySelector('#aj-nota').value.trim(), ultimo = mot.selectedIndex === F.motivosAjuste.length - 1;
          if (errorEn(el, 'aj-pts', n < 1 ? 'Escriba cuántos puntos.' : n > F.ajusteTope ? 'Un ajuste es de hasta ' + pts(F.ajusteTope) + '.' : !suma && n > x.saldo ? corto(x.c) + ' tiene ' + pts(x.saldo) + ': no se le puede quitar más.' : '')) return;
          if (errorEn(el, 'aj-nota', ultimo && !nota ? 'Escriba el motivo en la nota.' : '')) return;
          function aplicar(autorizo) {
            var m = { id: 'M-' + f.sig.mov++, cliente: x.id, tipo: 'ajuste', puntos: suma ? n : -n, motivo: mot.value, nota: nota, fecha: C.ahora(), quien: yo(), autorizo: autorizo || null };
            f.mov.push(m); C.guardar(); C.cerrarTodo(); refrescar();
            C.aviso((suma ? 'Sumó ' : 'Quitó ') + pts(n) + ' a ' + corto(x.c) + '. Quedó anotado' + (autorizo ? ' a nombre de los dos' : '') + '.', { icono: 'sliders', boton: 'Deshacer', fn: function () {
              var j = f.mov.indexOf(m); if (j >= 0) f.mov.splice(j, 1);
              C.guardar(); refrescar();
              C.aviso('Deshizo el ajuste.', { icono: 'undo' });
            } });
          }
          if (!pide) { aplicar(null); return; }
          if (typeof C.autorizar !== 'function') { C.aviso('Un ajuste de puntos lo autoriza ' + (def ? def.quien : 'el dueño') + '.', { icono: 'lock' }); return; }
          C.cerrarTodo();
          C.autorizar({ accion: (suma ? 'sumar ' : 'quitar ') + pts(n) + ' a ' + x.c.nombre, regla: 'puntos-a-mano', quien: yo(), alOk: aplicar });
        });
        pintar();
      }
    });
  }

  /* ---------- El cumpleaños: el dato que usa la campaña del mes ---------- */
  function panelCumple(id) {
    var c = C.cliente(id), antes = cumpleDe(id), x = antes ? antes.split('-') : ['', ''];
    var meses = []; for (var m = 1; m <= 12; m++) meses.push(m);
    var dias = []; for (var d = 1; d <= 31; d++) dias.push(d);
    C.panel({
      titulo: 'Cumpleaños de ' + corto(c),
      html: '<p class="medio">Solo el día y el mes. Sirve para saludarle con la campaña «Cumplen años este mes».</p>' +
        '<div class="fila-campos">' +
          campo('cu-dia', 'Día', '<select class="control" id="cu-dia"><option value="">Elija</option>' + dias.map(function (n) { return opt(n, n, +x[1] || ''); }).join('') + '</select>') +
          campo('cu-mes', 'Mes', '<select class="control" id="cu-mes"><option value="">Elija</option>' + meses.map(function (n) { return opt(n, nombreMes(n), +x[0] || ''); }).join('') + '</select>') + '</div>',
      pie: '<button class="btn btn-principal" id="cu-ok">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        el.querySelector('#cu-ok').addEventListener('click', function () {
          var dd = +el.querySelector('#cu-dia').value, mm = +el.querySelector('#cu-mes').value;
          if (errorEn(el, 'cu-dia', dd ? '' : 'Elija el día.')) return;
          if (errorEn(el, 'cu-mes', !mm ? 'Elija el mes.' : dd > new Date(2028, mm, 0).getDate() ? 'Ese mes no tiene ' + dd + ' días.' : '')) return;
          var nuevo = String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
          anotarCumple(id, nuevo);
          C.guardar(); C.cerrarTodo(); refrescar();
          C.aviso('Anotó el cumpleaños de ' + corto(c) + ': ' + cumpleTxt(nuevo) + '.', { icono: 'calendar', boton: 'Deshacer', fn: function () {
            anotarCumple(id, antes);
            C.guardar(); refrescar();
          } });
        });
      }
    });
  }

  /* ---------- Propuesta: la pantalla con la tarjeta de sellos ----------
     Las mismas pestañas que con puntos. Arriba, en una línea, cuántos juntan sellos y cuántos
     ganaron su regalo sin recogerlo. */
  function pantallaSellos(f) {
    var P = f.programa, SR = reglaSelloHoy(), ts = todas(tarjetas());
    var juntan = ts.filter(function (x) { return x.sellos > 0; }).length, listos = ts.filter(function (x) { return x.premios.length; }).length, poco = ts.filter(faltaPoco).length;
    var bajada = juntan || listos
      ? '<b class="peso">' + C.cuenta(juntan, 'cliente junta', 'clientes juntan') + ' sellos</b>' + (poco ? '. A ' + C.numero(poco) + (poco === 1 ? ' le ' : ' les ') + (D.sellos.faltaPoco === 1 ? 'falta un sello' : 'falta poco') : '') + '. ' +
        (listos ? '<b class="peso">' + C.cuenta(listos, 'ganó su regalo', 'ganaron su regalo') + '</b> y ' + (listos === 1 ? 'todavía no lo recoge.' : 'todavía no lo recogen.') : 'Nadie tiene un regalo por recoger.')
      : 'Todavía nadie tiene sellos. Cada compra ' + (SR.compra > 0 ? 'desde ' + C.soles(SR.compra) + ' ' : '') + 'con el nombre del cliente pone uno.';
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Tarjeta de sellos', bajada: bajada,
        acciones: '<button class="btn-ico btn-mas" data-accion="se-menu" aria-haspopup="menu" aria-label="Más acciones de la tarjeta">' + C.ic('ellipsis') + '</button>' +
          '<button class="btn btn-principal" data-accion="se-regalo">' + C.ic('package-check') + 'Entregar un regalo</button>' }) +
      (P.situacion === 'pausado' ? pausaHTML(P) : '') +
      C.pestanas('puntos', [['clientes', 'Clientes'], ['reglas', 'Reglas'], ['mov', 'Movimientos']], vista.pestana) +
      '<div id="pt-cuerpo" class="bloque"></div></div>';
    C.pantalla({ titulo: 'Tarjeta de sellos', activo: 'puntos', html: html });
    pintarPuntos();
  }
  var FILTROS_S = [['todos', 'Todos'], ['poco', 'Les falta poco'], ['regalo', 'Ganaron su regalo'], ['perder', 'Por perder sus sellos']];
  function filtrosSellos(SR) {
    return FILTROS_S.filter(function (x) { return x[0] !== 'perder' || SR.venceMeses; })
      .map(function (x) { return x[0] === 'poco' && D.sellos.faltaPoco === 1 ? ['poco', 'Les falta uno'] : x; });
  }
  function enFiltroS(x, k) { return k === 'todos' || (k === 'poco' && faltaPoco(x)) || (k === 'regalo' && x.premios.length > 0) || (k === 'perder' && x.porPerder); }
  // Los puntos que les quedan a sus clientes después de pasar a la tarjeta: se canjean como siempre
  function quedanPuntosHTML() {
    var R = reglaHoy(), con = todas(cuentas()).filter(function (x) { return x.saldo > 0; }), total = con.reduce(function (a, x) { return a + x.saldo; }, 0);
    if (!con.length) return '';
    return '<div class="aviso aviso-fila info">' + C.ic('ticket') + '<span><b>' + C.cuenta(con.length, 'cliente todavía tiene', 'clientes todavía tienen') + ' puntos, que valen ' + C.soles(valor(total, R)) + '.</b> ' +
      'Los canjean como siempre' + (R.venceMeses ? ', hasta que vencen' : '') + '. Sus compras ya no suman puntos.</span>' +
      '<button class="btn btn-2" data-accion="pt-canjear">' + C.ic('ticket') + 'Canjear puntos</button></div>';
  }
  function pintarSellos() {
    var SR = reglaSelloHoy(), ts = todas(tarjetas()), fs = filtrosSellos(SR);
    if (!fs.some(function (x) { return x[0] === vista.sfiltro; })) vista.sfiltro = 'todos';
    document.getElementById('pt-cuerpo').innerHTML = quedanPuntosHTML() +
      '<div class="chips chips-desliza" role="group" aria-label="Qué clientes ver">' + fs.map(function (x) {
        return chip('se-filtro', x[0], x[1], vista.sfiltro === x[0], ts.filter(function (y) { return enFiltroS(y, x[0]); }).length);
      }).join('') + '</div>' +
      '<div class="filtros filtros-uno"><div class="campo"><label for="se-q">Buscar clientes</label><div class="control-ico">' + C.ic('search') +
        '<input class="control" id="se-q" data-entrada="se-q" value="' + e(vista.sq) + '" placeholder="Nombre, DNI, RUC o celular" autocomplete="off"></div></div></div>' +
      '<div id="se-lista"></div>';
    pintarListaS();
  }
  function subSello(x) {
    if (x.premios.length) return 'Lo ganó el ' + C.fecha(x.premios[0].fecha);
    return x.ultimo ? 'Último sello: ' + e(minus(C.diaCorto(x.ultimo))) : 'Todavía no tiene sellos';
  }
  function pintarListaS() {
    var cont = document.getElementById('se-lista'); if (!cont) return;
    var SR = reglaSelloHoy(), F = D.fidelidad;
    var l = todas(tarjetas()).filter(function (x) {
      return enFiltroS(x, vista.sfiltro) && (!vista.sq || C.coincide([x.c.nombre, x.c.dni, x.c.ruc, x.c.celular].join(' '), vista.sq));
    });
    l.sort(vista.sfiltro === 'perder' ? function (a, b) { return a.vence - b.vence; }
      : function (a, b) { return b.premios.length - a.premios.length || b.sellos - a.sellos || b.ultimo - a.ultimo; });
    if (!l.length) {
      cont.innerHTML = '<div class="tabla-caja">' + (vista.sq
        ? C.vacio({ icono: 'search', titulo: 'No hay clientes con «' + vista.sq + '»', texto: 'Pruebe con el nombre, el DNI o el celular.' })
        : C.vacio({ icono: 'circle-check', titulo: { todos: 'Todavía no tiene clientes con ficha', poco: 'A nadie le falta poco todavía', regalo: 'Nadie tiene un regalo por recoger', perder: 'Nadie está por perder sus sellos' }[vista.sfiltro],
          texto: { todos: 'Los sellos se ponen solos cuando la venta lleva el nombre del cliente. En la caja, elija al cliente antes de cobrar.',
            poco: 'Aquí salen quienes llenan su tarjeta con una compra más: es buen momento para escribirles.', regalo: 'Un cliente gana su regalo cuando llena su tarjeta de ' + sellosTxt(SR.llena) + '.',
            perder: 'Aquí salen los clientes a quienes les vencen sus sellos en los próximos ' + F.porPerderDias + ' días.' }[vista.sfiltro] })) + '</div>';
      return;
    }
    vista.spag = enPagina(vista.spag, l.length, F.porPagina);
    var desde = (vista.spag - 1) * F.porPagina, pag = l.slice(desde, desde + F.porPagina);
    cont.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cliente</th><th>Su tarjeta</th><th>Estado</th><th><span class="oculto">Acciones</span></th></tr></thead><tbody>' +
      pag.map(function (x) {
        var id = e(x.id);
        return '<tr class="clic" data-accion="se-ver" data-id="' + id + '">' +
          '<td><div class="doble"><a class="fila-enlace" href="#puntos" data-accion="se-ver" data-id="' + id + '">' + e(x.c.nombre) + '</a><span>' + subSello(x) + '</span></div></td>' +
          '<td><div class="se-celda">' + circulosHTML(x) + '<span class="num medio chico nw">' + x.sellos + ' de ' + x.llena + '</span></div></td>' +
          '<td class="celda-estado">' + C.estadoHTML(estadoSellos(x)) + '</td>' +
          '<td class="der"><button class="btn-ico btn-mas" data-accion="se-fila-menu" data-id="' + id + '" aria-haspopup="menu" aria-label="Más acciones de ' + e(x.c.nombre) + '">' + C.ic('ellipsis') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + pag.map(function (x) {
        return '<button class="fila-movil" data-accion="se-ver" data-id="' + e(x.id) + '"><b class="fila-movil__titulo">' + e(x.c.nombre) + '</b><b class="fila-movil__monto num">' + x.sellos + ' de ' + x.llena + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoSellos(x)) + '</span><span class="fila-movil__meta">' + circulosHTML(x) + '</span></button>';
      }).join('') + '</div>' +
      paginasHTML({ total: l.length, pag: vista.spag, porPagina: F.porPagina, accion: 'se-pag' }) + '</div>';
  }
  // Qué pasó con la tarjeta de un cliente, en una frase, y con quién
  function textoSello(y) {
    if (y.tipo === 'compra') return { t: 'Compra <span class="mono nw">' + e(y.venta) + '</span>, por ' + C.soles(y.soles), quien: '' };
    if (y.tipo === 'vence') return { t: 'Vencieron por ' + C.cuenta(reglaSelloHoy().venceMeses, 'mes', 'meses') + ' sin comprar', quien: '' };
    if (y.tipo === 'llena') return { t: 'Llenó su tarjeta y ganó: ' + e(minus(premioTxt(y.premio))), quien: '' };
    var m = y.m;
    if (y.tipo === 'entrega') {
      var v = m.vale && C.vale ? C.vale(m.vale) : null;
      return { t: 'Recogió su regalo: ' + e(minus(premioTxt(m.premio))) + (v ? ', vale <span class="mono nw">' + e(v.codigo) + '</span>' : ''), quien: m.quien };
    }
    return { t: (m.sellos > 0 ? 'Sellos a mano: ' : 'Le quitó sellos: ') + e(minus(m.motivo)) + (m.nota ? '. ' + e(m.nota) : ''), quien: m.quien, autorizo: m.autorizo };
  }
  function cifraSello(y) { return y.tipo === 'llena' || y.tipo === 'entrega' ? C.ic('package-check', 'ic-16') : signo(y.sellos); }
  function filaSelloPanel(y) {
    var t = textoSello(y), q = quienMov(t);
    return '<div class="fila-ajuste fi-mov"><span class="fila-ajuste__texto"><span class="chico">' + t.t + '</span><span class="suave chico">' + C.diaHora(y.fecha) + (q ? ', ' + q : '') + '</span></span>' +
      '<span class="fila-ajuste__fin"><b class="num peso' + (y.sellos < 0 ? ' medio' : '') + '">' + cifraSello(y) + '</b></span></div>';
  }
  var FILTROS_SMOV = [['regalos', 'Regalos'], ['ajustes', 'A mano'], ['ganados', 'Sellos de compras'], ['vencidos', 'Vencidos']];
  var TIPO_SMOV = { regalos: ['llena', 'entrega'], ajustes: ['ajuste'], ganados: ['compra'], vencidos: ['vence'] };
  function pintarMovSellos() {
    var SR = reglaSelloHoy(), F = D.fidelidad, todos = [];
    todas(tarjetas()).forEach(function (x) { x.mov.forEach(function (y) { todos.push({ x: x, y: y }); }); });
    function de(k) { return todos.filter(function (z) { return TIPO_SMOV[k].indexOf(z.y.tipo) >= 0; }); }
    var l = de(vista.smov).sort(function (a, b) { return b.y.fecha - a.y.fecha; });
    var chips = '<div class="chips chips-desliza" role="group" aria-label="Qué movimientos ver">' + FILTROS_SMOV.map(function (x) {
      return chip('se-mov', x[0], x[1], vista.smov === x[0], de(x[0]).length);
    }).join('') + '</div>';
    var cont = document.getElementById('pt-cuerpo');
    if (!l.length) {
      cont.innerHTML = chips + '<div class="tabla-caja">' + C.vacio({ icono: 'history',
        titulo: { regalos: 'Todavía nadie llenó su tarjeta', ajustes: 'No hay sellos a mano', ganados: 'Todavía nadie ganó sellos comprando', vencidos: 'A nadie le vencieron sellos' }[vista.smov],
        texto: { regalos: 'Con ' + sellosTxt(SR.llena) + ' su cliente gana su regalo, y usted se lo entrega desde aquí.', ajustes: 'Dar o quitar sellos queda con su motivo y el nombre de quien lo hizo.',
          ganados: 'Cada compra ' + (SR.compra > 0 ? 'desde ' + C.soles(SR.compra) + ' ' : '') + 'con el nombre del cliente pone un sello.',
          vencidos: SR.venceMeses ? 'Los sellos vencen cuando el cliente pasa ' + C.cuenta(SR.venceMeses, 'mes', 'meses') + ' sin comprar.' : 'En su tarjeta los sellos no vencen.' }[vista.smov] }) + '</div>';
      return;
    }
    vista.smovPag = enPagina(vista.smovPag, l.length, F.porPagina);
    var desde = (vista.smovPag - 1) * F.porPagina, pag = l.slice(desde, desde + F.porPagina);
    cont.innerHTML = chips + '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Cuándo</th><th>Cliente</th><th>Qué pasó</th><th class="der">Sellos</th><th class="col-ancha">Quién</th></tr></thead><tbody>' +
      pag.map(function (z) {
        var t = textoSello(z.y);
        return '<tr><td class="nw">' + C.diaHora(z.y.fecha) + '</td><td><a class="fila-enlace" href="#puntos" data-accion="se-ver" data-id="' + e(z.x.id) + '">' + e(z.x.c.nombre) + '</a></td>' +
          '<td class="medio">' + t.t + '</td><td class="der"><b class="num peso">' + cifraSello(z.y) + '</b></td><td class="col-ancha medio">' + (quienMov(t) || '<span class="suave">El sistema</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + pag.map(function (z) {
        var t = textoSello(z.y);
        return '<button class="fila-movil" data-accion="se-ver" data-id="' + e(z.x.id) + '"><b class="fila-movil__titulo">' + e(z.x.c.nombre) + '</b><b class="fila-movil__monto num">' + cifraSello(z.y) + '</b>' +
          '<span class="fila-movil__meta medio chico" style="grid-column:1 / -1">' + t.t + '</span><span class="fila-movil__meta suave chico" style="grid-column:1 / -1">' + C.diaHora(z.y.fecha) + (quienMov(t) ? ', ' + quienMov(t) : '') + '</span></button>';
      }).join('') + '</div>' +
      paginasHTML({ total: l.length, pag: vista.smovPag, porPagina: F.porPagina, accion: 'se-mov-pag' }) + '</div>';
  }
  // El panel de un cliente con la tarjeta: sus sellos, su regalo y sus movimientos
  function panelSellos(id) {
    var x = tarjetas()[id], SR = reglaSelloHoy(), f = S(), R = reglaHoy(), pc = cuentas()[id];
    if (!x) return;
    var p = permiso(id), cumple = cumpleDe(id), mov = x.mov.slice().reverse(), ver = D.fidelidad.porPagina;
    C.panel({
      titulo: 'Tarjeta de ' + corto(x.c),
      html: tarjetaHTML(x, SR) +
        (x.premios.length ? '<div class="aviso aviso-fila ok">' + C.ic('package-check') + '<span><b>' + (x.premios.length > 1 ? 'Ganó ' + x.premios.length + ' regalos.' : 'Ganó su regalo el ' + C.fecha(x.premios[0].fecha) + '.') + '</b> ' +
          e(premioTxt(x.premios[0].premio)) + '. Entrégueselo cuando venga.</span></div>' : '') +
        '<ul class="fi-datos">' +
          '<li>' + C.ic('circle-check', 'ic-16') + '<span>' + (x.sellos ? faltaTxt(x) : 'Todavía no tiene sellos en esta tarjeta') + (x.vence ? '. Vencen el ' + C.fecha(x.vence) + ' si no vuelve a comprar' : '') + '.</span></li>' +
          (pc && pc.saldo > 0 ? '<li>' + C.ic('ticket', 'ic-16') + '<span>Todavía tiene ' + pts(pc.saldo) + ', que valen ' + C.soles(valor(pc.saldo, R)) + '. Los canjea como siempre.</span></li>' : '') +
          '<li>' + C.ic('calendar', 'ic-16') + '<span>' + (cumple ? 'Cumple años el ' + cumpleTxt(cumple) + '.' : 'No tiene anotado su cumpleaños.') + '</span></li>' +
          '<li>' + C.ic(p && p.acepta ? 'message' : 'ban', 'ic-16') + '<span>' + (p && p.acepta ? 'Acepta recibir novedades por WhatsApp.' : p ? 'Pidió que no le escriban novedades.' : 'No ha dicho que acepta recibir novedades.') + '</span></li>' +
        '</ul>' +
        '<section class="bloque" aria-labelledby="t-se-mov"><h3 id="t-se-mov">Movimientos</h3>' +
          (mov.length ? '<div class="tarjeta-plana lista-simple">' + mov.slice(0, ver).map(filaSelloPanel).join('') + '</div>' +
            (mov.length > ver ? '<p class="suave chico">Los últimos ' + ver + ' de ' + mov.length + '.</p>' : '')
            : '<p class="suave">Todavía no tiene movimientos. Gana un sello cuando una compra lleva su nombre.</p>') + '</section>' +
        '<a class="enlace" href="#cliente-' + e(id) + '">' + C.ic('user', 'ic-16') + 'Abrir su ficha</a>',
      pie: (x.premios.length ? '<button class="btn btn-principal" data-accion="se-regalo" data-id="' + e(id) + '">' + C.ic('package-check') + 'Entregar su regalo</button>' : '') +
        '<button class="btn btn-2" data-accion="se-ajustar" data-id="' + e(id) + '">' + C.ic('sliders') + 'Dar o quitar sellos</button>'
    });
  }
  /* Dar o quitar sellos a mano: un movimiento nuevo con su motivo, como un ajuste de puntos. Si alguien
     más lo autoriza lo dice la misma regla, puntos-a-mano. Quitar no pasa de los sellos de su tarjeta */
  function panelAjusteSello(id) {
    var f = S(), Q = D.sellos, ts = tarjetas(), l = todas(ts).sort(function (a, b) { return a.c.nombre.localeCompare(b.c.nombre); });
    if (!l.length) { C.aviso('Todavía no tiene clientes con ficha.', { icono: 'user' }); return; }
    var pide = pideAjuste(), def = pide && C.permisoDef(pide), suma = true;
    C.panel({
      titulo: 'Dar o quitar sellos',
      html: campo('sa-cli', 'Cliente', '<select class="control" id="sa-cli">' + l.map(function (y) { return opt(y.id, y.c.nombre + ': ' + y.sellos + ' de ' + y.llena, id || l[0].id); }).join('') + '</select>') +
        '<div class="campo"><span class="campo__rotulo" id="r-sa-que">Qué hace</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-sa-que" id="sa-que">' +
          '<button role="radio" aria-checked="true" data-v="1">' + C.ic('plus', 'ic-16') + 'Dar sellos</button><button role="radio" aria-checked="false" data-v="0">' + C.ic('minus', 'ic-16') + 'Quitar sellos</button></div></div>' +
        campo('sa-n', 'Cuántos sellos', '<input class="control control-monto" id="sa-n" inputmode="numeric" autocomplete="off" value="1" data-foco>', '<span id="sa-queda" aria-live="polite"></span>') +
        '<div id="sa-tarjeta"></div>' +
        campo('sa-motivo', 'Motivo', '<select class="control" id="sa-motivo">' + Q.motivosAjuste.map(function (m) { return opt(m, m, ''); }).join('') + '</select>') +
        campo('sa-nota', 'Nota', '<input class="control" id="sa-nota" autocomplete="off" placeholder="Opcional">') +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>No borra nada: queda como un movimiento nuevo con su nombre.' +
          (pide ? ' Lo autoriza ' + (C.conPin('autoriza') ? 'con su PIN ' : '') + e(def ? def.quien : 'el dueño') + '.' : '') + PROPUESTA + '</span></p>',
      pie: '<button class="btn btn-principal" id="sa-ok">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        var sel = el.querySelector('#sa-cli'), inp = el.querySelector('#sa-n'), mot = el.querySelector('#sa-motivo');
        function leer() { var n = Math.floor(C.leerMonto(inp.value)); return isNaN(n) ? 0 : n; }
        function pintar() {
          // Si quiere quitar más de los que tiene, no dice «Queda con 0»: dice hasta cuántos puede quitar
          var x = ts[sel.value], n = leer(), demas = !suma && n > x.sellos, q = suma ? x.sellos + n : Math.max(0, x.sellos - n);
          el.querySelector('#sa-queda').textContent = n < 1 || demas ? 'Hoy tiene ' + x.sellos + ' de ' + x.llena + (demas && x.sellos ? ': puede quitar hasta ' + sellosTxt(x.sellos) : '') + '.'
            : suma && q >= x.llena ? 'Llena su tarjeta y gana su regalo.' : 'Queda con ' + Math.min(q, x.llena) + ' de ' + x.llena + '.';
          el.querySelector('#sa-tarjeta').innerHTML = '<div class="se-celda">' + circulosHTML({ sellos: Math.min(n > 0 && !demas ? q : x.sellos, x.llena), llena: x.llena }) + '</div>';
        }
        el.querySelector('#sa-que').addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-v]'); if (!b) return;
          suma = b.dataset.v === '1';
          el.querySelectorAll('#sa-que [role="radio"]').forEach(function (y) { y.setAttribute('aria-checked', String(y === b)); });
          errorEn(el, 'sa-n', ''); pintar();
        });
        sel.addEventListener('change', pintar);
        inp.addEventListener('input', function () { errorEn(el, 'sa-n', ''); pintar(); });
        el.querySelector('#sa-ok').addEventListener('click', function () {
          var x = ts[sel.value], n = leer(), nota = el.querySelector('#sa-nota').value.trim(), ultimo = mot.selectedIndex === Q.motivosAjuste.length - 1;
          if (errorEn(el, 'sa-n', n < 1 ? 'Escriba cuántos sellos.' : n > Q.ajusteTope ? 'De una vez, hasta ' + sellosTxt(Q.ajusteTope) + '.'
            : !suma && n > x.sellos ? corto(x.c) + ' tiene ' + sellosTxt(x.sellos) + ' en su tarjeta: no se le puede quitar más.' : '')) return;
          if (errorEn(el, 'sa-nota', ultimo && !nota ? 'Escriba el motivo en la nota.' : '')) return;
          function aplicar(autorizo) {
            var m = { id: 'S-' + f.sellos.sig.mov++, cliente: x.id, tipo: 'ajuste', sellos: suma ? n : -n, motivo: mot.value, nota: nota, fecha: C.ahora(), quien: yo(), autorizo: autorizo || null };
            f.sellos.mov.push(m); C.guardar(); C.cerrarTodo(); refrescar();
            var gano = tarjetas()[x.id].premios.length > x.premios.length;
            C.aviso((suma ? 'Le dio ' : 'Le quitó ') + sellosTxt(n) + ' a ' + corto(x.c) + (gano ? ': llenó su tarjeta y ganó su regalo.' : '. Quedó anotado' + (autorizo ? ' a nombre de los dos.' : '.')),
              { icono: gano ? 'package-check' : 'sliders', boton: 'Deshacer', fn: function () {
                var j = f.sellos.mov.indexOf(m); if (j >= 0) f.sellos.mov.splice(j, 1);
                C.guardar(); refrescar();
                C.aviso('Deshizo el cambio de sellos.', { icono: 'undo' });
              } });
          }
          if (!pide) { aplicar(null); return; }
          if (typeof C.autorizar !== 'function') { C.aviso('Dar o quitar sellos lo autoriza ' + (def ? def.quien : 'el dueño') + '.', { icono: 'lock' }); return; }
          C.cerrarTodo();
          C.autorizar({ accion: (suma ? 'darle ' : 'quitarle ') + sellosTxt(n) + ' a ' + x.c.nombre, regla: 'puntos-a-mano', quien: yo(), alOk: aplicar });
        });
        pintar();
      }
    });
  }
  // Cómo se entrega cada regalo, en una línea. La caja no se toca: lo que dice «Propuesta» está por construir
  function entregaTxt(p) {
    if (p.tipo === 'vale') return hayVales() ? 'Se crea un vale de ' + C.soles(p.monto) + ' a su nombre, que la caja recibe como forma de pago hasta el ' + C.fecha(C.dia(C.regla('vale-vigencia') || D.fidelidad.valeDias)) + '.'
      : '«Vales» no está prendido: se anota como entregado y el descuento se hace a mano al cobrar.';
    if (p.tipo === 'pct') return 'En la caja, el descuento de ' + pctTxt(p.pct) + ' se aplicaría a su próxima compra. Por ahora se anota aquí y se descuenta a mano al cobrar.' + PROPUESTA;
    return 'En la caja, el regalo saldría en la venta a ' + C.soles(0) + ' y bajaría del stock. Por ahora se anota aquí como entregado.' + PROPUESTA;
  }
  // Entregar el regalo de una tarjeta llena: el más antiguo que tenga por recoger
  function panelRegalo(id) {
    var ts = tarjetas(), con = todas(ts).filter(function (x) { return x.premios.length; }).sort(function (a, b) { return a.premios[0].fecha - b.premios[0].fecha; });
    if (id && ts[id] && !ts[id].premios.length) { C.aviso(corto(ts[id].c) + ' no tiene un regalo por recoger. ' + faltaTxt(ts[id]) + '.', { icono: 'package-check' }); return; }
    if (!con.length) { C.aviso('Nadie tiene un regalo por recoger. Se gana al llenar la tarjeta.', { icono: 'package-check' }); return; }
    var x = id && ts[id] ? ts[id] : con[0];
    C.panel({
      titulo: 'Entregar un regalo',
      html: campo('sr-cli', 'Cliente', '<select class="control" id="sr-cli">' + con.map(function (y) { return opt(y.id, y.c.nombre + (y.premios.length > 1 ? ': ' + y.premios.length + ' regalos' : ''), x.id); }).join('') + '</select>') +
        '<div id="sr-que" aria-live="polite"></div>',
      pie: '<button class="btn btn-principal" id="sr-ok">' + C.ic('package-check') + 'Entregar el regalo</button>',
      alMontar: function (el) {
        var sel = el.querySelector('#sr-cli');
        function pintar() {
          x = ts[sel.value];
          var p = x.premios[0].premio;
          el.querySelector('#sr-que').innerHTML = '<div class="vuelto"><span>Lo ganó el ' + C.fecha(x.premios[0].fecha) + '</span><b>' + e(premioTxt(p)) + '</b></div><p class="suave chico">' + entregaTxt(p) + '</p>';
        }
        sel.addEventListener('change', pintar);
        el.querySelector('#sr-ok').addEventListener('click', function () { entregar(x); });
        pintar();
      }
    });
  }
  function entregar(x) {
    var f = S(), p = x.premios[0].premio, v = null;
    if (p.tipo === 'vale' && hayVales()) v = C.crearVale({ cliente: x.id, monto: p.monto, origen: { tipo: 'mano', motivo: 'Regalo de su tarjeta de sellos' }, quien: yo() });
    var m = { id: 'S-' + f.sellos.sig.mov++, cliente: x.id, tipo: 'entrega', premio: C.copia(p), fecha: C.ahora(), quien: yo() };
    if (v) m.vale = v.id;
    f.sellos.mov.push(m); C.guardar(); C.cerrarTodo(); refrescar();
    C.aviso('Entregó el regalo de ' + corto(x.c) + ': ' + minus(premioTxt(p)) + (v ? ', vale ' + v.codigo : '') + '.', { icono: 'package-check', boton: 'Deshacer', fn: function () {
      if (v && v.usos.some(function (u) { return !u.anulado; })) { C.aviso('El vale ' + v.codigo + ' ya se usó en una venta: la entrega queda.', { icono: 'alert' }); return; }
      var t = v ? C.tienda() : null, i = t ? t.vales.indexOf(v) : -1, j = f.sellos.mov.indexOf(m);
      if (i >= 0) { t.vales.splice(i, 1); if (v.id === 'V-' + (t.siguiente.vale - 1)) t.siguiente.vale--; }
      if (j >= 0) f.sellos.mov.splice(j, 1);
      C.guardar(); refrescar();
      C.aviso('Deshizo la entrega. ' + corto(x.c) + ' vuelve a tener su regalo por recoger.', { icono: 'undo' });
    } });
  }

  /* ---------- Pestaña: reglas, niveles y cómo se ve al cobrar ---------- */
  // Un porcentaje escrito como en el resto del sistema («5%»), con un decimal si hace falta («2.5%»)
  var fPct = new Intl.NumberFormat(D.idioma, { style: 'percent', maximumFractionDigits: 1 });
  function pctTxt(x) { return fPct.format(x); }
  function dondeTxt(R) {
    var sedes = R.sedes === 'todas' ? 'En todas las sedes' : 'Solo en ' + R.sedes.map(function (s) { return C.sede(s).nombre; }).join(' y ');
    return sedes + (R.pedidos ? ' y en los pedidos' : ', sin los pedidos');
  }
  // Las cinco reglas del programa, con su valor de hoy dicho en una frase
  function filasRegla(R) {
    var F = D.fidelidad, vence = F.venceOpciones.find(function (o) { return o[0] === R.venceMeses; });
    return [
      { id: 'porSol', t: 'Cuántos puntos da cada compra', d: 'Una compra de ' + C.soles(100) + ' da ' + pts(Math.floor(100 * R.porSol)) + '.', v: textoPorSol(R.porSol) },
      { id: 'valor', t: 'Cuánto vale un punto al canjear', d: '100 puntos valen ' + C.soles(valor(100, R)) + '. Le devuelve a su cliente ' + pctTxt(R.porSol * R.valor) + ' de lo que compra.', v: C.soles(R.valor) + ' por punto' },
      { id: 'minimo', t: 'Desde cuántos puntos se canjea', d: 'Son ' + C.soles(valor(R.minimo, R)) + ' de descuento.', v: pts(R.minimo) },
      { id: 'venceMeses', t: 'Cuándo vencen los puntos', d: R.venceMeses ? 'Cada compra le da al cliente el plazo completo otra vez.' : 'Sus clientes no los pierden.', v: vence ? vence[1] : C.cuenta(R.venceMeses, 'mes', 'meses') + ' sin comprar' },
      { id: 'donde', t: 'Dónde se ganan', d: 'En qué sedes, y si cuentan los pedidos de sus canales.', v: dondeTxt(R) }
    ];
  }
  function origenRegla(id) {
    var l = S().reglas, v = null;
    l.forEach(function (x) { if (x.cambio === id) v = x; });
    return v ? 'Desde el ' + C.fecha(v.desde) + ', ' + e(C.persona(v.quien).nombre) : 'Como viene de fábrica';
  }
  function reglasHTML(R, cambia) {
    return '<div class="tarjeta-plana lista-simple">' + filasRegla(R).map(function (r) {
      return '<div class="fila-ajuste regla"><span class="fila-ajuste__texto"><b>' + e(r.t) + PROPUESTA + '</b><span class="suave chico">' + e(r.d) + '</span></span>' +
        '<span class="fila-ajuste__fin"><span class="regla__valor"><b>' + e(r.v) + '</b><span class="suave chico">' + origenRegla(r.id) + '</span></span>' +
        (cambia ? '<button class="btn btn-2" data-accion="pt-regla" data-id="' + r.id + '" aria-label="Cambiar la regla: ' + e(r.t) + '">' + C.ic('pencil') + 'Cambiar</button>' : '') + '</span></div>';
    }).join('') + '</div>';
  }
  function nivelTxt(n) { return 'Desde ' + C.soles(n.desde) + ' comprados en ' + C.cuenta(n.meses, 'mes', 'meses') + '. Gana ' + minus(masTxt(n.mas)) + '.'; }
  function nivelesHTML(R, cambia) {
    var l = (R.niveles || []).filter(function (n) { return n.estado !== 'eliminado'; }), cu = todas(cuentas());
    return '<section class="bloque" aria-labelledby="t-pt-niv"><div class="bloque__enc"><h2 id="t-pt-niv">Niveles' + PROPUESTA + '</h2>' +
        '<button class="btn btn-2" data-accion="pt-nivel">' + C.ic('plus') + 'Agregar un nivel</button></div>' +
      (l.length ? '<div class="tarjeta-plana lista-simple">' + l.map(function (n) {
        var cuantos = n.estado === 'activo' ? cu.filter(function (x) { return x.nivel && x.nivel.id === n.id; }).length : 0;
        return '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('trending-up') + '</span><span class="fila-ajuste__texto"><b>' + e(n.nombre) + '</b><span class="suave chico">' + e(nivelTxt(n)) + '</span>' +
          '<span class="medio chico">' + (n.estado === 'activo' ? 'Hoy: ' + gente(cuantos) : 'Apagado: nadie gana de más') + '</span></span>' +
          '<span class="fila-ajuste__fin"><label class="interruptor"><input type="checkbox" data-cambio="pt-nivel-estado" data-id="' + e(n.id) + '"' + (n.estado === 'activo' ? ' checked' : '') + (cambia ? '' : ' disabled') +
            ' aria-label="Usar el nivel ' + e(n.nombre) + '"><span class="pista"></span></label>' +
          '<button class="btn btn-2" data-accion="pt-nivel" data-id="' + e(n.id) + '" aria-label="Cambiar el nivel ' + e(n.nombre) + '">' + C.ic('pencil') + 'Cambiar</button></span></div>';
      }).join('') + '</div>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'trending-up', titulo: 'Sin niveles', texto: 'Todos sus clientes ganan los mismos puntos. Un nivel premia más a quien más compra.' }) + '</div>') + '</section>';
  }
  // Una imagen de cómo se vería en la caja. No se toca: el canje de hoy es un vale
  function cajaHTML(R) {
    var x = todas(cuentas()).filter(function (y) { return y.saldo >= R.minimo; }).sort(function (a, b) { return b.saldo - a.saldo; })[0];
    var p = C.E.productos.filter(function (y) { return y.activo !== false; }).sort(function (a, b) { return b.precio - a.precio; })[1] || C.E.productos[0];
    var total = p ? p.precio : 100, saldo = x ? x.saldo : R.minimo * 5;
    var usa = Math.min(saldo, R.minimo * 5, Math.floor(total / R.valor)), menos = valor(usa, R), paga = r2(total - menos);
    var gana = Math.floor(paga * R.porSol * (1 + (x && x.nivel ? x.nivel.mas : 0)));
    return '<section class="tarjeta bloque" aria-labelledby="t-pt-caja"><h2 id="t-pt-caja">Así se ve al cobrar' + PROPUESTA + '</h2>' +
      '<div class="fi-caja" role="img" aria-label="Ejemplo de un cobro con canje de puntos">' +
        '<div class="fi-caja__fila"><span class="prod__texto"><b>' + e(x ? x.c.nombre : 'Su cliente') + '</b><span>' + (x && x.nivel ? e(x.nivel.nombre) : 'Cliente') + '</span></span><span class="etiqueta ok">' + C.ic('ticket', 'ic-16') + pts(saldo) + '</span></div>' +
        '<div class="fi-caja__fila"><span>' + e(p ? p.nombre : 'Su compra') + '</span><span class="num">' + C.soles(total) + '</span></div>' +
        '<div class="fi-caja__fila"><span>Usa ' + pts(usa) + '</span><span class="num">−' + C.soles(menos) + '</span></div>' +
        '<div class="fi-caja__fila fi-caja__paga"><span>Paga</span><b class="num">' + C.soles(paga) + '</b></div>' +
        '<p class="suave chico">Con esta compra gana ' + pts(gana) + '.</p></div>' +
      '<p class="suave chico">Hoy el canje se entrega como un vale, que la caja ya recibe como forma de pago. Descontar los puntos en el mismo cobro está por construir.</p></section>';
  }
  function programaHTML(P) {
    var pausa = P.situacion === 'pausado', p = P.pausas[P.pausas.length - 1], s = enSellos();
    return '<section class="tarjeta bloque" aria-labelledby="t-pt-prog"><h2 id="t-pt-prog">El programa</h2>' +
      C.estadoHTML(pausa ? { t: 'En pausa desde el ' + C.fecha(p.desde), tono: 'aviso', ic: 'pause' } : { t: 'Prendido desde el ' + C.fecha(P.desde), tono: 'ok', ic: 'circle-check' }) +
      '<p class="suave chico">' + (s ? (pausa ? 'Las compras no ponen sellos. Los regalos ganados se pueden entregar.' : 'En pausa, las compras no ponen sellos y los regalos ganados se pueden entregar.')
        : pausa ? 'Las compras no dan puntos. Lo ya ganado se puede canjear.' : 'En pausa, las compras no dan puntos y lo ya ganado se puede canjear.') + '</p>' +
      '<div class="botones">' + (pausa ? '<button class="btn btn-2" data-accion="pt-reanudar">' + C.ic('play') + 'Reanudar</button>' : '<button class="btn btn-2" data-accion="pt-pausar">' + C.ic('pause') + 'Pausar</button>') +
        '<button class="btn btn-2" data-accion="pt-historial">' + C.ic('history') + 'Historial</button></div></section>';
  }
  function pintarReglas() {
    var f = S(), R = reglaHoy(), cambia = C.puedeAccion('pt-regla'), s = enSellos(), SR = reglaSelloHoy();
    document.getElementById('pt-cuerpo').innerHTML = '<div class="dos-col"><div class="bloque">' +
        (cambia ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Las reglas las cambia quien administra el negocio. Usted puede verlas.</span></p>') +
        modoHTML(C.puedeAccion('se-modo')) +
        (s ? reglasSelloHTML(SR, C.puedeAccion('se-regla'))
          : '<section class="bloque" aria-labelledby="t-pt-reg"><h2 id="t-pt-reg">Reglas</h2>' + reglasHTML(R, cambia) + '</section>' + nivelesHTML(R, cambia)) +
      '</div><aside class="pegado">' + programaHTML(f.programa) + (s ? cajaSellosHTML(SR) : cajaHTML(R)) + '</aside></div>';
  }
  /* ---------- Propuesta: cómo premia el negocio y las reglas de la tarjeta ---------- */
  // Puntos o tarjeta de sellos: una forma a la vez. Sin permiso se ve cuál es, sin poder cambiarla
  function modoHTML(puede) {
    var hoy = C.modoFidelidad(), def = D.sellos.modos.find(function (m) { return m.id === hoy; }) || D.sellos.modos[0];
    return '<section class="tarjeta bloque se-modo" aria-labelledby="t-se-modo"><h2 id="t-se-modo">Cómo premia a sus clientes' + PROPUESTA + '</h2>' +
      '<div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="t-se-modo">' + D.sellos.modos.map(function (m) {
        return '<button role="radio" aria-checked="' + (m.id === hoy) + '" data-accion="se-modo" data-valor="' + e(m.id) + '"' + (puede ? '' : ' disabled') + '>' + C.ic(m.icono, 'ic-16') + e(m.t) + '</button>';
      }).join('') + '</div>' +
      '<p class="suave chico">' + e(def.d) + ' Usa una forma a la vez' + (puede ? ': al cambiar, le decimos qué pasa con lo que ya tienen sus clientes.' : '.') + '</p></section>';
  }
  function filasReglaSello(SR) {
    var Q = D.sellos, vence = Q.venceOpciones.find(function (o) { return o[0] === SR.venceMeses; });
    return [
      { id: 'compra', t: 'Desde cuánto se gana un sello', d: 'Cada compra pone un sello' + (Q.porDia ? ', ' + C.cuenta(Q.porDia, 'sello', 'sellos') + ' por día como máximo' : '') + '.', v: SR.compra > 0 ? 'Compras desde ' + C.soles(SR.compra) : 'Cualquier compra' },
      { id: 'llena', t: 'Cuántos sellos llenan la tarjeta', d: 'Son ' + C.cuenta(SR.llena, 'compra', 'compras') + ' para ganar el regalo.', v: sellosTxt(SR.llena) },
      { id: 'premio', t: 'Qué se lleva con la tarjeta llena', d: 'Lo entrega usted, desde aquí. Al llenarla empieza otra tarjeta.', v: premioTxt(SR.premio) },
      { id: 'venceMeses', t: 'Cuándo vencen los sellos', d: SR.venceMeses ? 'Cada compra le da el plazo completo otra vez. El regalo ganado no vence.' : 'Sus clientes no los pierden. El regalo ganado tampoco vence.', v: vence ? vence[1] : C.cuenta(SR.venceMeses, 'mes', 'meses') + ' sin comprar' },
      { id: 'sedes', t: 'Dónde se ganan', d: 'En qué sedes una compra pone un sello.', v: SR.sedes === 'todas' ? 'En todas las sedes' : 'Solo en ' + SR.sedes.map(function (s) { return C.sede(s).nombre; }).join(' y ') }
    ];
  }
  function origenReglaSello(id) {
    var v = null;
    S().sellos.reglas.forEach(function (x) { if (x.cambio === id) v = x; });
    return v ? 'Desde el ' + C.fecha(v.desde) + ', ' + e(C.persona(v.quien).nombre) : 'Como viene de fábrica';
  }
  function reglasSelloHTML(SR, cambia) {
    return '<section class="bloque" aria-labelledby="t-se-reg"><h2 id="t-se-reg">Reglas de la tarjeta</h2><div class="tarjeta-plana lista-simple">' + filasReglaSello(SR).map(function (r) {
      return '<div class="fila-ajuste regla"><span class="fila-ajuste__texto"><b>' + e(r.t) + PROPUESTA + '</b><span class="suave chico">' + e(r.d) + '</span></span>' +
        '<span class="fila-ajuste__fin"><span class="regla__valor"><b>' + e(r.v) + '</b><span class="suave chico">' + origenReglaSello(r.id) + '</span></span>' +
        (cambia ? '<button class="btn btn-2" data-accion="se-regla" data-id="' + r.id + '" aria-label="Cambiar la regla: ' + e(r.t) + '">' + C.ic('pencil') + 'Cambiar</button>' : '') + '</span></div>';
    }).join('') + '</div></section>';
  }
  // La tarjeta de ejemplo, como la ve su cliente, y cómo se vería en la caja. La caja no se toca
  function cajaSellosHTML(SR) {
    var x = todas(tarjetas()).filter(function (y) { return y.sellos > 0; }).sort(function (a, b) { return a.falta - b.falta; })[0] ||
      { c: { nombre: 'Su cliente' }, sellos: Math.max(1, SR.llena - 3), llena: SR.llena, falta: 3, premios: [] };
    return '<section class="tarjeta bloque" aria-labelledby="t-se-caja"><h2 id="t-se-caja">Así se ve su tarjeta' + PROPUESTA + '</h2>' + tarjetaHTML(x, SR) +
      '<p class="suave chico">Ejemplo con ' + e(corto(x.c)) + '. En la caja, el sello se pone solo al cobrar con el nombre del cliente. Que el comprobante diga cuántos lleva y entregar el regalo desde la caja está por construir.</p></section>';
  }
  // Cambiar la forma de premiar: dice antes qué pasa con lo que ya tienen sus clientes
  function confirmarModo(nuevo) {
    var f = S(), R = reglaHoy(), SR = reglaSelloHoy(), a = nuevo === 'sellos', li = [];
    var con = todas(cuentas()).filter(function (x) { return x.saldo > 0; }), total = con.reduce(function (s, x) { return s + x.saldo; }, 0);
    var guardan = todas(tarjetas()).filter(function (x) { return x.sellos > 0 || x.premios.length; }).length;
    if (a) {
      li.push(['circle-check', 'Desde ahora, cada compra ' + (SR.compra > 0 ? 'desde ' + C.soles(SR.compra) + ' ' : '') + 'con el nombre del cliente le pone un sello. Con ' + SR.llena + ' se lleva ' + minus(premioTxt(SR.premio)) + '.']);
      li.push(['ticket', con.length ? C.cuenta(con.length, 'cliente tiene', 'clientes tienen') + ' puntos, que valen ' + C.soles(valor(total, R)) + '. Los conservan y los canjean como hoy' +
        (R.venceMeses ? ', hasta el ' + C.fecha(masMeses(C.ahora(), R.venceMeses)) + '.' : ': no vencen.') + ' Sus compras ya no suman puntos.' : 'Ningún cliente tiene puntos: nadie pierde nada.']);
      if (guardan) li.push(['history', C.cuenta(guardan, 'cliente ya tiene', 'clientes ya tienen') + ' sellos o un regalo de antes: siguen en su tarjeta.']);
    } else {
      li.push(['ticket', 'Desde ahora, cada compra con el nombre del cliente suma puntos: ' + minus(textoPorSol(R.porSol)) + '.']);
      li.push(['circle-check', guardan ? 'Los sellos de ' + gente(guardan) + ' se guardan tal como están, y los regalos que ya ganaron se pueden entregar.' : 'Nadie tiene sellos: nadie pierde nada.']);
    }
    li.push(['undo', 'Puede volver ' + (a ? 'a los puntos' : 'a la tarjeta de sellos') + ' cuando quiera. El cambio queda en el historial del programa.']);
    var dlg = C.dialogo('<div class="dialogo__cuerpo"><h2 tabindex="-1">' + (a ? '¿Cambiar a la tarjeta de sellos?' : '¿Volver a los puntos?') + '</h2>' +
      '<ul class="fi-datos">' + li.map(function (x) { return '<li>' + C.ic(x[0], 'ic-16') + '<span>' + e(x[1]) + '</span></li>'; }).join('') + '</ul>' +
      '<div class="botones"><button class="btn btn-2" data-accion="cerrar-capa">Cancelar</button><button class="btn btn-principal" id="se-modo-ok" style="flex:1">' + C.ic('check') + (a ? 'Cambiar a sellos' : 'Volver a los puntos') + '</button></div></div>', 'dialogo-chico');
    dlg.querySelector('h2').focus();
    dlg.querySelector('#se-modo-ok').addEventListener('click', function () {
      var ahora = C.ahora(), m = { modo: nuevo, desde: ahora, quien: yo() };
      var antes = C.E.ventas.filter(function (v) { return v.id && v.fecha >= ahora; }).map(function (v) { return v.id; });
      if (antes.length) m.antes = antes;
      var h = { fecha: ahora, texto: a ? 'Cambió a la tarjeta de sellos. Sus clientes conservan sus puntos' : 'Volvió a los puntos. Sus clientes guardan sus sellos', quien: yo() };
      f.sellos.modo.push(m); f.programa.historial.push(h);
      C.guardar(); C.cerrarTodo(); refrescar();
      C.aviso(a ? 'Cambió a la tarjeta de sellos. Desde ahora cada compra pone un sello.' : 'Volvió a los puntos. Desde ahora cada compra suma puntos.', { icono: a ? 'circle-check' : 'ticket', boton: 'Deshacer', fn: function () {
        var i = f.sellos.modo.indexOf(m), j = f.programa.historial.indexOf(h);
        if (i >= 0) f.sellos.modo.splice(i, 1);
        if (j >= 0) f.programa.historial.splice(j, 1);
        C.guardar(); refrescar();
        C.aviso(a ? 'Deshizo el cambio. Sigue con puntos.' : 'Deshizo el cambio. Sigue con la tarjeta de sellos.', { icono: 'undo' });
      } });
    });
  }
  // Cada cambio de regla es una versión nueva con su fecha. La anterior no se toca
  function nuevaVersion(cambio, datos, texto) {
    var f = S(), R = C.copia(reglaHoy());
    var v = Object.assign(R, datos, { desde: C.ahora(), quien: yo(), cambio: cambio, texto: texto });
    f.reglas.push(v); C.guardar();
    return v;
  }
  function deshacerVersion(v) { var f = S(), i = f.reglas.indexOf(v); if (i > 0) f.reglas.splice(i, 1); C.guardar(); refrescar(); }
  // A cuántos clientes les vencerían los puntos hoy con otro plazo
  function perderian(meses) {
    var f = S(), por = ventasPorCliente(), hoy = C.ahora(), R = Object.assign(C.copia(reglaHoy()), { venceMeses: meses }), antes = cuentas();
    return nombrados().filter(function (c) { return antes[c.id].saldo > 0 && cuentaDe(f, c, por[c.id] || [], R, hoy).saldo <= 0; }).length;
  }
  function panelRegla(id) {
    var F = D.fidelidad, R = reglaHoy(), fila = filasRegla(R).find(function (r) { return r.id === id; });
    if (!fila) return;
    var lim = F.limites[id], cuerpo = '', nota = id === 'porSol' || id === 'donde' ? 'Vale para las compras desde ahora. Lo ya ganado no cambia.' : 'Vale desde ahora para todos los puntos, también los ya ganados.';
    var sedes = R.sedes === 'todas' ? D.sedes.map(function (s) { return s.id; }) : R.sedes.slice(), vence = R.venceMeses;
    if (id === 'porSol') cuerpo = campo('rg-v', 'Puntos por cada sol de compra', '<input class="control control-monto" id="rg-v" inputmode="decimal" autocomplete="off" value="' + e(R.porSol) + '" data-foco>', '<span id="rg-ej"></span>');
    if (id === 'valor') cuerpo = campo('rg-v', 'Cuánto vale un punto', '<span class="control-pct"><span>S/</span><input class="control mono" id="rg-v" inputmode="decimal" autocomplete="off" value="' + e(R.valor.toFixed(2)) + '" data-foco></span>', '<span id="rg-ej"></span>');
    if (id === 'minimo') cuerpo = campo('rg-v', 'Puntos mínimos para canjear', '<input class="control control-monto" id="rg-v" inputmode="numeric" autocomplete="off" value="' + e(R.minimo) + '" data-foco>', '<span id="rg-ej"></span>');
    if (id === 'venceMeses') cuerpo = '<div class="campo"><span class="campo__rotulo" id="r-rg-v">Los puntos vencen</span><div class="opciones opciones-regla" role="radiogroup" aria-labelledby="r-rg-v" id="rg-ops">' +
      F.venceOpciones.map(function (o) { return '<button class="opcion" role="radio" aria-checked="' + (o[0] === R.venceMeses) + '" data-v="' + o[0] + '">' + e(o[1]) + '</button>'; }).join('') + '</div><div id="rg-ej" aria-live="polite"></div></div>';
    if (id === 'donde') cuerpo = '<div class="campo"><span class="campo__rotulo" id="r-rg-s">En qué sedes se ganan</span><div class="chips" role="group" aria-labelledby="r-rg-s" id="rg-sedes">' +
        D.sedes.map(function (s) { return '<button class="chip" aria-pressed="' + (sedes.indexOf(s.id) >= 0) + '" data-v="' + e(s.id) + '">' + e(s.nombre) + '</button>'; }).join('') + '</div><div class="campo__msg" id="rg-sedes-msg" aria-live="polite"></div></div>' +
      '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>También en los pedidos</b><span class="suave chico">Los que llegan por WhatsApp, Instagram o su tienda en línea.</span></span>' +
        '<span class="fila-ajuste__fin"><label class="interruptor"><input type="checkbox" id="rg-ped"' + (R.pedidos ? ' checked' : '') + ' aria-label="También en los pedidos"><span class="pista"></span></label></span></div>';
    C.panel({
      titulo: fila.t,
      html: cuerpo + '<p class="suave chico">' + nota + '</p>',
      pie: '<button class="btn btn-principal" id="rg-ok">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        var inp = el.querySelector('#rg-v'), ej = el.querySelector('#rg-ej');
        function leer() { return C.leerMonto(inp.value); }
        function ejemplo() {
          if (!ej) return;
          var n = inp ? leer() : 0, t = '';
          if (id === 'porSol' && n > 0) t = 'Una compra de ' + C.soles(100) + ' da ' + pts(Math.floor(100 * n)) + '. Le devuelve a su cliente ' + pctTxt(n * R.valor) + '.';
          if (id === 'valor' && n > 0) t = '100 puntos valen ' + C.soles(100 * n) + '. Le devuelve a su cliente ' + pctTxt(R.porSol * n) + ' de lo que compra.';
          if (id === 'minimo' && n > 0) t = 'Son ' + C.soles(valor(Math.floor(n), R)) + ' de descuento.';
          if (id === 'venceMeses') {
            var k = vence !== R.venceMeses && vence ? perderian(vence) : 0;
            ej.innerHTML = k ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>Con este plazo, a ' + gente(k) + (k === 1 ? ' se le vencen' : ' se les vencen') + ' los puntos hoy.</span></p>' : '';
            return;
          }
          ej.textContent = t;
        }
        if (inp) inp.addEventListener('input', function () { errorEn(el, 'rg-v', ''); ejemplo(); });
        var ops = el.querySelector('#rg-ops');
        if (ops) ops.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-v]'); if (!b) return;
          vence = +b.dataset.v;
          ops.querySelectorAll('[role="radio"]').forEach(function (y) { y.setAttribute('aria-checked', String(y === b)); });
          ejemplo();
        });
        var cs = el.querySelector('#rg-sedes');
        if (cs) cs.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-v]'); if (!b) return;
          var i = sedes.indexOf(b.dataset.v);
          if (i >= 0) sedes.splice(i, 1); else sedes.push(b.dataset.v);
          b.setAttribute('aria-pressed', String(i < 0));
          el.querySelector('#rg-sedes-msg').innerHTML = '';
        });
        el.querySelector('#rg-ok').addEventListener('click', function () {
          var datos = {}, n;
          if (id === 'porSol' || id === 'valor' || id === 'minimo') {
            n = id === 'minimo' ? Math.floor(leer()) : r2(leer());
            if (errorEn(el, 'rg-v', !(n >= lim[0]) || n > lim[1] ? 'Escriba un número entre ' + (id === 'valor' ? C.soles(lim[0]) + ' y ' + C.soles(lim[1]) : C.numero(lim[0]) + ' y ' + C.numero(lim[1])) + '.' : '')) return;
            datos[id] = n;
          }
          if (id === 'venceMeses') datos.venceMeses = vence;
          if (id === 'donde') {
            if (!sedes.length) { el.querySelector('#rg-sedes-msg').innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Elija al menos una sede.</span></p>'; return; }
            datos.sedes = sedes.length === D.sedes.length ? 'todas' : D.sedes.map(function (s) { return s.id; }).filter(function (s) { return sedes.indexOf(s) >= 0; });
            datos.pedidos = el.querySelector('#rg-ped').checked;
          }
          var nueva = Object.assign(C.copia(R), datos), dice = filasRegla(nueva).find(function (r) { return r.id === id; }).v;
          if (dice === fila.v) { C.cerrarTodo(); return; }
          var v = nuevaVersion(id, datos, 'Cambió «' + fila.t + '»: ' + minus(dice));
          C.cerrarTodo(); refrescar();
          C.aviso('Guardó la regla: ' + minus(dice) + '.', { icono: 'sliders', boton: 'Deshacer', fn: function () { deshacerVersion(v); } });
        });
        ejemplo();
      }
    });
  }
  function panelNivel(id) {
    var F = D.fidelidad, R = reglaHoy(), n = id ? (R.niveles || []).find(function (x) { return x.id === id; }) : null, mas = n ? n.mas : F.nivelMas[1][0];
    C.panel({
      titulo: n ? 'Cambiar el nivel' : 'Agregar un nivel',
      html: campo('nv-nombre', 'Nombre', '<input class="control" id="nv-nombre" autocomplete="off" value="' + e(n ? n.nombre : '') + '" placeholder="Por ejemplo, Cliente frecuente"' + (n ? '' : ' data-foco') + '>', 'Así lo ve su equipo en la lista de puntos.') +
        campo('nv-desde', 'Desde cuánto comprado', '<span class="control-pct"><span>S/</span><input class="control mono" id="nv-desde" inputmode="decimal" autocomplete="off" value="' + e(n ? n.desde : '') + '" placeholder="1500"></span>',
          'Se cuenta lo comprado en los últimos ' + C.cuenta(n ? n.meses : F.nivelMeses, 'mes', 'meses') + '. El cliente sube y baja de nivel solo.') +
        '<div class="campo"><span class="campo__rotulo" id="r-nv-mas">Qué gana</span><div class="opciones opciones-regla" role="radiogroup" aria-labelledby="r-nv-mas" id="nv-mas">' +
          F.nivelMas.map(function (o) { return '<button class="opcion" role="radio" aria-checked="' + (o[0] === mas) + '" data-v="' + o[0] + '">' + e(o[1]) + '</button>'; }).join('') + '</div></div>' +
        '<p class="suave chico">Vale para las compras desde ahora. Lo ya ganado no cambia.</p>' +
        (n ? '<button class="enlace" id="nv-quitar" style="align-self:flex-start">' + C.ic('x', 'ic-16') + 'Quitar este nivel</button>' : ''),
      pie: '<button class="btn btn-principal" id="nv-ok">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        var ops = el.querySelector('#nv-mas');
        ops.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-v]'); if (!b) return;
          mas = +b.dataset.v;
          ops.querySelectorAll('[role="radio"]').forEach(function (y) { y.setAttribute('aria-checked', String(y === b)); });
        });
        function guardar(cambiar, texto, dice) {
          var niveles = C.copia(R.niveles || []);
          cambiar(niveles);
          var v = nuevaVersion('niveles', { niveles: niveles }, texto);
          C.cerrarTodo(); refrescar();
          C.aviso(dice, { icono: 'trending-up', boton: 'Deshacer', fn: function () { deshacerVersion(v); } });
        }
        el.querySelector('#nv-ok').addEventListener('click', function () {
          var nombre = el.querySelector('#nv-nombre').value.trim(), desde = r2(C.leerMonto(el.querySelector('#nv-desde').value));
          if (errorEn(el, 'nv-nombre', nombre ? '' : 'Póngale un nombre al nivel.')) return;
          if (errorEn(el, 'nv-desde', !(desde > 0) ? 'Escriba desde cuánto comprado, por ejemplo 1500.'
            : (R.niveles || []).some(function (x) { return x.estado !== 'eliminado' && x.desde === desde && (!n || x.id !== n.id); }) ? 'Ya tiene un nivel desde ' + C.soles(desde) + '.' : '')) return;
          guardar(function (l) {
            if (n) Object.assign(l.find(function (x) { return x.id === n.id; }), { nombre: nombre, desde: desde, mas: mas });
            else l.push({ id: 'n' + S().sig.nivel++, nombre: nombre, desde: desde, meses: F.nivelMeses, mas: mas, estado: 'activo' });
          }, (n ? 'Cambió el nivel «' : 'Agregó el nivel «') + nombre + '»', (n ? 'Guardó el nivel «' : 'Agregó el nivel «') + nombre + '».');
        });
        var q = el.querySelector('#nv-quitar');
        if (q) q.addEventListener('click', function () {
          guardar(function (l) { l.find(function (x) { return x.id === n.id; }).estado = 'eliminado'; }, 'Quitó el nivel «' + n.nombre + '»', 'Quitó el nivel «' + n.nombre + '». Lo ya ganado no cambia.');
        });
      }
    });
  }
  // Cada cambio de una regla de la tarjeta es una versión nueva con su fecha, como en los puntos
  function nuevaVersionSello(cambio, datos, texto) {
    var f = S(), R = C.copia(reglaSelloHoy());
    var v = Object.assign(R, datos, { desde: C.ahora(), quien: yo(), cambio: cambio, texto: texto });
    f.sellos.reglas.push(v); C.guardar();
    return v;
  }
  function deshacerVersionSello(v) { var f = S(), i = f.sellos.reglas.indexOf(v); if (i > 0) f.sellos.reglas.splice(i, 1); C.guardar(); refrescar(); }
  function panelReglaSello(id) {
    var Q = D.sellos, SR = reglaSelloHoy(), fila = filasReglaSello(SR).find(function (r) { return r.id === id; });
    if (!fila) return;
    var lim = Q.limites, premio = C.copia(SR.premio), vence = SR.venceMeses, sedes = SR.sedes === 'todas' ? D.sedes.map(function (s) { return s.id; }) : SR.sedes.slice(), cuerpo = '';
    var prods = C.E.productos.filter(function (p) { return p.activo !== false; }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
    var nota = id === 'llena' ? 'Vale desde ahora. Quien ya junta esos sellos llena su tarjeta y gana su regalo.' : id === 'venceMeses' ? 'Vale desde ahora para todos los sellos, también los ya ganados.'
      : id === 'premio' ? 'Vale para las tarjetas que se llenen desde ahora. Los regalos ya ganados no cambian.' : 'Vale para las compras desde ahora. Lo ya ganado no cambia.';
    if (id === 'compra') cuerpo = campo('sg-v', 'Desde cuánto pone un sello', '<span class="control-pct"><span>S/</span><input class="control mono" id="sg-v" inputmode="decimal" autocomplete="off" value="' + e(SR.compra) + '" data-foco></span>', 'Con 0, cualquier compra pone un sello.');
    if (id === 'llena') cuerpo = campo('sg-v', 'Sellos para llenar la tarjeta', '<input class="control control-monto" id="sg-v" inputmode="numeric" autocomplete="off" value="' + e(SR.llena) + '" data-foco>', '<span id="sg-ej" aria-live="polite"></span>');
    if (id === 'premio') cuerpo = '<div class="campo"><span class="campo__rotulo" id="r-sg-tipo">Qué gana</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-sg-tipo" id="sg-tipo">' +
        Q.premios.map(function (o) { return '<button role="radio" aria-checked="' + (o[0] === premio.tipo) + '" data-v="' + o[0] + '">' + e(o[1]) + '</button>'; }).join('') + '</div></div><div id="sg-premio"></div>';
    if (id === 'venceMeses') cuerpo = '<div class="campo"><span class="campo__rotulo" id="r-sg-ops">Los sellos vencen</span><div class="opciones opciones-regla" role="radiogroup" aria-labelledby="r-sg-ops" id="sg-ops">' +
      Q.venceOpciones.map(function (o) { return '<button class="opcion" role="radio" aria-checked="' + (o[0] === SR.venceMeses) + '" data-v="' + o[0] + '">' + e(o[1]) + '</button>'; }).join('') + '</div></div>';
    if (id === 'sedes') cuerpo = '<div class="campo"><span class="campo__rotulo" id="r-sg-s">En qué sedes se ganan</span><div class="chips" role="group" aria-labelledby="r-sg-s" id="sg-sedes">' +
      D.sedes.map(function (s) { return '<button class="chip" aria-pressed="' + (sedes.indexOf(s.id) >= 0) + '" data-v="' + e(s.id) + '">' + e(s.nombre) + '</button>'; }).join('') + '</div><div class="campo__msg" id="sg-sedes-msg" aria-live="polite"></div></div>';
    C.panel({
      titulo: fila.t,
      html: cuerpo + '<p class="suave chico">' + nota + '</p>',
      pie: '<button class="btn btn-principal" id="sg-ok">' + C.ic('check') + 'Guardar</button>',
      alMontar: function (el) {
        var inp = el.querySelector('#sg-v');
        function leer() { return C.leerMonto(inp.value); }
        // El regalo: un producto de su catálogo, un vale de un monto o un descuento en su próxima compra
        function pintarPremio() {
          var caja = el.querySelector('#sg-premio'); if (!caja) return;
          caja.innerHTML = premio.tipo === 'producto' ? campo('sg-prod', 'Qué producto', '<select class="control" id="sg-prod">' + prods.map(function (p) { return opt(p.id, p.nombre, premio.producto); }).join('') + '</select>', '<span id="sg-prod-ej"></span>')
            : premio.tipo === 'vale' ? campo('sg-monto', 'De cuánto es el vale', '<span class="control-pct"><span>S/</span><input class="control mono" id="sg-monto" inputmode="decimal" autocomplete="off" value="' + e(premio.monto) + '"></span>', 'La caja lo recibe como forma de pago.')
            : '<div class="campo"><span class="campo__rotulo" id="r-sg-pct">De cuánto es el descuento</span><div class="chips" role="radiogroup" aria-labelledby="r-sg-pct" id="sg-pct">' +
              Q.pctOpciones.map(function (x) { return '<button class="chip" role="radio" aria-pressed="' + (x === premio.pct) + '" aria-checked="' + (x === premio.pct) + '" data-v="' + x + '">' + e(pctTxt(x)) + '</button>'; }).join('') + '</div>' +
              '<p class="campo__nota">En su próxima compra.</p></div>';
          var sp = caja.querySelector('#sg-prod');
          function precio() { var p = C.producto(sp.value); caja.querySelector('#sg-prod-ej').textContent = p ? 'Su precio de venta: ' + C.soles(p.precio) + '.' : ''; }
          if (sp) { sp.addEventListener('change', function () { premio.producto = sp.value; precio(); }); precio(); }
          var sm = caja.querySelector('#sg-monto');
          if (sm) sm.addEventListener('input', function () { errorEn(el, 'sg-monto', ''); });
          var pc = caja.querySelector('#sg-pct');
          if (pc) pc.addEventListener('click', function (ev) {
            var b = ev.target.closest('[data-v]'); if (!b) return;
            premio.pct = +b.dataset.v;
            pc.querySelectorAll('[data-v]').forEach(function (y) { y.setAttribute('aria-pressed', String(y === b)); y.setAttribute('aria-checked', String(y === b)); });
          });
        }
        function ejemplo() {
          var ej = el.querySelector('#sg-ej'); if (!ej || !inp) return;
          var n = Math.floor(leer()), k = n > 0 && n < SR.llena ? todas(tarjetas()).filter(function (x) { return x.sellos >= n; }).length : 0;
          ej.textContent = k ? 'Con ' + sellosTxt(n) + ', ' + (k === 1 ? '1 cliente llena hoy su tarjeta y gana su regalo.' : C.numero(k) + ' clientes llenan hoy su tarjeta y ganan su regalo.') : '';
        }
        if (inp) inp.addEventListener('input', function () { errorEn(el, 'sg-v', ''); ejemplo(); });
        var tipo = el.querySelector('#sg-tipo');
        if (tipo) tipo.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-v]'); if (!b) return;
          premio.tipo = b.dataset.v;
          tipo.querySelectorAll('[role="radio"]').forEach(function (y) { y.setAttribute('aria-checked', String(y === b)); });
          pintarPremio();
        });
        var ops = el.querySelector('#sg-ops');
        if (ops) ops.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-v]'); if (!b) return;
          vence = +b.dataset.v;
          ops.querySelectorAll('[role="radio"]').forEach(function (y) { y.setAttribute('aria-checked', String(y === b)); });
        });
        var cs = el.querySelector('#sg-sedes');
        if (cs) cs.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-v]'); if (!b) return;
          var i = sedes.indexOf(b.dataset.v);
          if (i >= 0) sedes.splice(i, 1); else sedes.push(b.dataset.v);
          b.setAttribute('aria-pressed', String(i < 0));
          el.querySelector('#sg-sedes-msg').innerHTML = '';
        });
        el.querySelector('#sg-ok').addEventListener('click', function () {
          var datos = {}, n;
          if (id === 'compra') {
            n = r2(leer());
            if (errorEn(el, 'sg-v', !(n >= lim.compra[0]) || n > lim.compra[1] ? 'Escriba un monto entre ' + C.soles(lim.compra[0]) + ' y ' + C.soles(lim.compra[1]) + '.' : '')) return;
            datos.compra = n;
          }
          if (id === 'llena') {
            n = Math.floor(leer());
            if (errorEn(el, 'sg-v', !(n >= lim.llena[0]) || n > lim.llena[1] ? 'Escriba entre ' + lim.llena[0] + ' y ' + lim.llena[1] + ' sellos.' : '')) return;
            datos.llena = n;
          }
          if (id === 'premio') {
            if (premio.tipo === 'vale') {
              var mm = r2(C.leerMonto(el.querySelector('#sg-monto').value));
              if (errorEn(el, 'sg-monto', !(mm >= lim.monto[0]) || mm > lim.monto[1] ? 'Escriba un monto entre ' + C.soles(lim.monto[0]) + ' y ' + C.soles(lim.monto[1]) + '.' : '')) return;
              premio.monto = mm;
            }
            datos.premio = C.copia(premio);
          }
          if (id === 'venceMeses') datos.venceMeses = vence;
          if (id === 'sedes') {
            if (!sedes.length) { el.querySelector('#sg-sedes-msg').innerHTML = '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Elija al menos una sede.</span></p>'; return; }
            datos.sedes = sedes.length === D.sedes.length ? 'todas' : D.sedes.map(function (s) { return s.id; }).filter(function (s) { return sedes.indexOf(s) >= 0; });
          }
          var nueva = Object.assign(C.copia(SR), datos), dice = filasReglaSello(nueva).find(function (r) { return r.id === id; }).v;
          if (dice === fila.v) { C.cerrarTodo(); return; }
          var v = nuevaVersionSello(id, datos, 'Cambió «' + fila.t + '»: ' + minus(dice));
          C.cerrarTodo(); refrescar();
          C.aviso('Guardó la regla de la tarjeta: ' + minus(dice) + '.', { icono: 'sliders', boton: 'Deshacer', fn: function () { deshacerVersionSello(v); } });
        });
        pintarPremio(); ejemplo();
      }
    });
  }
  // Lo que pasó con el programa: cuándo se prendió, cada pausa y cada cambio de regla
  function panelHistorial() {
    var f = S(), l = f.programa.historial.slice();
    f.reglas.forEach(function (v) { if (v.cambio && v.texto) l.push({ fecha: v.desde, texto: v.texto, quien: v.quien }); });
    f.sellos.reglas.forEach(function (v) { if (v.cambio && v.texto) l.push({ fecha: v.desde, texto: v.texto + ' (tarjeta de sellos)', quien: v.quien }); });
    l.sort(function (a, b) { return b.fecha - a.fecha; });
    C.panel({ titulo: 'Historial del programa', html: l.length ? '<div class="tarjeta-plana lista-simple">' + l.map(function (h) {
      return '<div class="fila-ajuste fi-mov"><span class="fila-ajuste__texto"><span class="chico">' + e(h.texto) + '</span><span class="suave chico">' + e(C.persona(h.quien).nombre) + ', ' + minus(C.diaHora(h.fecha)) + '</span></span></div>';
    }).join('') + '</div>' : '<p class="suave">Todavía no hay nada anotado.</p>' });
  }

  Object.assign(C.acciones, {
    'pestana-puntos': function (valor) { vista.pestana = valor; pintarPuntos(); },
    'pt-filtro': function (el) { vista.filtro = el.dataset.valor; vista.pag = 1; pintarClientes(); },
    'pt-q': function (el) { vista.q = el.value; vista.pag = 1; pintarLista(); },
    'pt-pag': function (el) { vista.pag += +el.dataset.valor; pintarLista(); },
    'pt-mov': function (el) { vista.mov = el.dataset.valor; vista.movPag = 1; pintarMovimientos(); },
    'pt-mov-pag': function (el) { vista.movPag += +el.dataset.valor; pintarMovimientos(); },
    'pt-ver': function (el, ev) { if (ev && ev.target.closest('button.btn-mas')) return; C.cerrarTodo(); panelCliente(el.dataset.id); },
    'pt-canjear': function (el) { var id = el.dataset.id; C.cerrarTodo(); panelCanje(id); },
    'pt-ajustar': function (el) { var id = el.dataset.id; C.cerrarTodo(); panelAjuste(id); },
    'pt-regla': function (el) { panelRegla(el.dataset.id); },
    'pt-nivel': function (el) { panelNivel(el.dataset.id); },
    'pt-historial': function () { panelHistorial(); },
    'pt-nivel-estado': function (el) {
      if (!C.puedeAccion('pt-nivel-estado')) { el.checked = !el.checked; return; }
      var R = reglaHoy(), n = (R.niveles || []).find(function (x) { return x.id === el.dataset.id; }), niveles = C.copia(R.niveles || []), on = el.checked;
      if (!n) return;
      niveles.find(function (x) { return x.id === n.id; }).estado = on ? 'activo' : 'inactivo';
      var v = nuevaVersion('niveles', { niveles: niveles }, (on ? 'Prendió' : 'Apagó') + ' el nivel «' + n.nombre + '»');
      refrescar();
      C.aviso((on ? 'Prendió' : 'Apagó') + ' el nivel «' + n.nombre + '». Vale para las compras desde ahora.', { icono: 'trending-up', boton: 'Deshacer', fn: function () { deshacerVersion(v); } });
    },
    'pt-fila-menu': function (el) {
      var id = el.dataset.id;
      C.menu(el, [
        { t: 'Canjear puntos', icono: 'ticket', accion: 'pt-canjear', fn: function () { panelCanje(id); } },
        { t: 'Ajustar a mano', icono: 'sliders', accion: 'pt-ajustar', fn: function () { panelAjuste(id); } },
        { t: 'Anotar su cumpleaños', icono: 'calendar', accion: 'pt-cumple', fn: function () { panelCumple(id); } },
        '-',
        { t: 'Ver sus movimientos', icono: 'history', fn: function () { panelCliente(id); } },
        { t: 'Abrir su ficha', icono: 'user', fn: function () { C.ir('cliente-' + id); } }
      ], 'der');
    },
    'pt-menu': function (el) {
      var f = S(), pausa = f.programa.situacion === 'pausado', items = [{ t: 'Ajustar puntos a mano', icono: 'sliders', accion: 'pt-ajustar', fn: function () { panelAjuste(); } }];
      if (abre('campana-nueva')) items.push({ t: 'Escribirles a quienes pierden puntos', icono: 'send', accion: 'cm-nueva', fn: function () { borr = nuevaCampana({ plantilla: 'puntos', grupo: { id: 'por-perder' } }); paso = 1; C.ir('campana-nueva'); } });
      items.push('-');
      items.push(pausa ? { t: 'Reanudar el programa', icono: 'play', accion: 'pt-reanudar', fn: function () { C.acciones['pt-reanudar'](); } }
        : { t: 'Pausar el programa', icono: 'pause', accion: 'pt-pausar', fn: function () { C.acciones['pt-pausar'](); } });
      items.push({ t: 'Historial del programa', icono: 'history', fn: panelHistorial });
      C.menu(el, items, 'der');
    },
    'pt-prender': function () {
      var f = S(), P = f.programa, antes = C.copia(P), regla0 = f.reglas[0].desde, ahora = C.ahora();
      P.situacion = 'activo'; P.desde = ahora; f.reglas[0].desde = ahora;
      P.historial.push({ fecha: ahora, texto: 'Prendió el programa', quien: yo() });
      C.guardar(); refrescar();
      C.aviso('Prendió el programa. Desde ahora, cada compra con el nombre del cliente da puntos.', { icono: 'ticket', boton: 'Deshacer', fn: function () {
        f.programa = antes; f.reglas[0].desde = regla0; C.guardar(); refrescar();
      } });
    },
    'pt-pausar': function () {
      var f = S(), P = f.programa, ahora = C.ahora();
      if (P.situacion !== 'activo') return;
      var p = { desde: ahora, hasta: null }, h = { fecha: ahora, texto: 'Puso el programa en pausa', quien: yo() };
      P.pausas.push(p); P.historial.push(h); P.situacion = 'pausado';
      C.guardar(); refrescar();
      C.aviso('Puso el programa en pausa. Las compras no ' + (enSellos() ? 'ponen sellos' : 'dan puntos') + ' hasta que lo reanude.', { icono: 'pause', boton: 'Deshacer', fn: function () {
        P.pausas.splice(P.pausas.indexOf(p), 1); P.historial.splice(P.historial.indexOf(h), 1); P.situacion = 'activo';
        C.guardar(); refrescar();
      } });
    },
    'pt-reanudar': function () {
      var f = S(), P = f.programa, ahora = C.ahora(), p = P.pausas[P.pausas.length - 1];
      if (P.situacion !== 'pausado' || !p) return;
      var h = { fecha: ahora, texto: 'Reanudó el programa', quien: yo() };
      p.hasta = ahora; P.historial.push(h); P.situacion = 'activo';
      C.guardar(); refrescar();
      C.aviso('Reanudó el programa. Las compras vuelven a ' + (enSellos() ? 'poner sellos' : 'dar puntos') + '.', { icono: 'play', boton: 'Deshacer', fn: function () {
        p.hasta = null; P.historial.splice(P.historial.indexOf(h), 1); P.situacion = 'pausado';
        C.guardar(); refrescar();
      } });
    }
  });

  // Propuesta: lo que se hace en la pantalla de la tarjeta de sellos
  Object.assign(C.acciones, {
    'se-filtro': function (el) { vista.sfiltro = el.dataset.valor; vista.spag = 1; pintarSellos(); },
    'se-q': function (el) { vista.sq = el.value; vista.spag = 1; pintarListaS(); },
    'se-pag': function (el) { vista.spag += +el.dataset.valor; pintarListaS(); },
    'se-mov': function (el) { vista.smov = el.dataset.valor; vista.smovPag = 1; pintarMovSellos(); },
    'se-mov-pag': function (el) { vista.smovPag += +el.dataset.valor; pintarMovSellos(); },
    'se-ver': function (el, ev) { if (ev && ev.target.closest('button.btn-mas')) return; C.cerrarTodo(); panelSellos(el.dataset.id); },
    'se-modo': function (el) { if (el.dataset.valor !== C.modoFidelidad()) confirmarModo(el.dataset.valor); },
    'se-regla': function (el) { panelReglaSello(el.dataset.id); },
    'se-ajustar': function (el) { var id = el.dataset.id; C.cerrarTodo(); panelAjusteSello(id); },
    'se-regalo': function (el) { var id = el.dataset.id; C.cerrarTodo(); panelRegalo(id); },
    // Desde la ficha del cliente: abre su tarjeta, o sus puntos, en esta pantalla
    'se-ficha': function (el) { vista.abrir = el.dataset.id; if (C.actual() === 'puntos') C.resolver(); else C.ir('puntos'); },
    'se-fila-menu': function (el) {
      var id = el.dataset.id, x = tarjetas()[id], items = [];
      if (x && x.premios.length) items.push({ t: 'Entregar su regalo', icono: 'package-check', accion: 'se-regalo', fn: function () { panelRegalo(id); } });
      items.push({ t: 'Dar o quitar sellos', icono: 'sliders', accion: 'se-ajustar', fn: function () { panelAjusteSello(id); } });
      items.push({ t: 'Anotar su cumpleaños', icono: 'calendar', accion: 'pt-cumple', fn: function () { panelCumple(id); } });
      items.push('-', { t: 'Ver su tarjeta', icono: 'history', fn: function () { panelSellos(id); } }, { t: 'Abrir su ficha', icono: 'user', fn: function () { C.ir('cliente-' + id); } });
      C.menu(el, items, 'der');
    },
    'se-menu': function (el) {
      var f = S(), pausa = f.programa.situacion === 'pausado', items = [{ t: 'Dar o quitar sellos', icono: 'sliders', accion: 'se-ajustar', fn: function () { panelAjusteSello(); } }];
      if (abre('campana-nueva')) items.push({ t: 'Escribirles a quienes les falta un sello', icono: 'whatsapp', accion: 'cm-nueva', fn: function () { borr = nuevaCampana({ plantilla: 'falta-sello', grupo: { id: 'falta-sello' } }); paso = 1; C.ir('campana-nueva'); } });
      items.push('-');
      items.push(pausa ? { t: 'Reanudar el programa', icono: 'play', accion: 'pt-reanudar', fn: function () { C.acciones['pt-reanudar'](); } }
        : { t: 'Pausar el programa', icono: 'pause', accion: 'pt-pausar', fn: function () { C.acciones['pt-pausar'](); } });
      items.push({ t: 'Historial del programa', icono: 'history', fn: panelHistorial });
      C.menu(el, items, 'der');
    }
  });

  /* ======================== Campañas ========================
     Propuesta: no está en las olas 0 a 4. Escribirle por WhatsApp a un grupo de clientes.
     En la maqueta no sale ningún mensaje: enviar deja la campaña como enviada y lo anota. */
  // Lo que se ve de las campañas: el filtro y la página de la lista, y la página de «A quiénes les llegó» de cuál campaña
  var vistaC = { filtro: 'todas', pag: 1, aDe: '', aPag: 1 };
  var borr = null;      // la campaña nueva que se está armando: entra a la lista al guardarla, programarla o enviarla
  var edic = null;      // lo que el armado tiene abierto: { c: la campaña, nueva: si todavía no está en la lista }
  var paso = 1;         // el paso del armado que se ve
  var PASOS = [[1, 'A quiénes'], [2, 'Qué mensaje'], [3, 'Cuándo']];

  function vivas() { return S().campanas.filter(function (c) { return c.estado !== 'eliminado'; }); }
  function campana(id) { return vivas().find(function (c) { return c.id === id; }) || null; }
  function horaTxt(h) { return String(h).padStart(2, '0') + ':00'; }
  function cuandoLargo(ms) { return minus(C.fechaLarga(ms)) + ' a las ' + C.hora(ms); }
  function estadoCampana(c) {
    if (c.situacion === 'enviada') return { t: 'Enviada', tono: 'ok', ic: 'circle-check' };
    if (c.situacion === 'programada') return { t: C.cuando(c.cuando, 'Sale', 'Debió salir') + ', ' + C.hora(c.cuando), tono: 'neutro', ic: 'calendar-clock' };
    return { t: 'Borrador', tono: 'neutro', ic: 'pencil' };
  }
  // «Vendió después»: lo que compraron quienes recibieron el mensaje, en los días que dice D.campanas.ventanaDias
  function resultado(c) {
    var r = { compraron: 0, vendio: 0, por: {}, ventas: {}, abierta: false };
    if (c.situacion !== 'enviada') return r;
    var hasta = c.cuando + D.campanas.ventanaDias * DIA;
    r.abierta = hasta > C.ahora();
    C.E.ventas.forEach(function (v) {
      if (v.anulada || c.a.indexOf(v.cliente) < 0 || v.fecha < c.cuando || v.fecha > hasta) return;
      var n = neto(v), p = r.por[v.cliente] = r.por[v.cliente] || { soles: 0, n: 0, fecha: v.fecha };
      p.soles = r2(p.soles + n); p.n++; r.vendio = r2(r.vendio + n); r.ventas[v.id] = n;
    });
    r.compraron = Object.keys(r.por).length;
    return r;
  }
  // Cuántos mensajes de campaña salieron este mes y cuántos están programados para este mes
  function mensajesDelMes() {
    var mes = inicioMes(), fin = masMeses(mes, 1), r = { usados: 0, programados: 0, tope: D.campanas.mensajesMes };
    vivas().forEach(function (c) {
      if (c.cuando == null || c.cuando < mes || c.cuando >= fin) return;
      if (c.situacion === 'enviada') r.usados += c.a.length;
      if (c.situacion === 'programada') r.programados += alcance(c.grupo).van.length;
    });
    r.quedan = Math.max(0, r.tope - r.usados - r.programados);
    return r;
  }
  // Lo que impide que una campaña salga bien; '' si nada
  function problema(c, al) {
    al = al || alcance(c.grupo);
    if (!numeroNegocio()) return 'Falta el número de WhatsApp de su negocio.';
    if (c.grupo.id === 'categoria' && !c.grupo.cat) return 'Falta elegir la categoría.';
    if (!al.van.length) return 'Hoy no le llega a nadie: en el grupo no hay clientes que acepten mensajes.';
    if (c.adjunto.tipo === 'vale' && !hayVales()) return '«Vales» no está prendido: el vale no se puede crear.';
    if (c.adjunto.tipo === 'promo') {
      var pr = promo(c.adjunto.promo), k = pr && C.estadoPromo ? C.estadoPromo(pr, c.situacion === 'programada' ? c.cuando : C.ahora()).clave : '';
      if (!pr || k === 'terminada' || k === 'pausada') return 'La promoción que lleva ya no está vigente.';
    }
    return '';
  }
  function quienesAceptan() {
    var r = { si: [], no: [], retiro: [], sinCel: [] };
    nombrados().forEach(function (c) { var m = porQueFuera(c); (m === '' ? r.si : m === 'sin-permiso' ? r.no : m === 'retiro' ? r.retiro : r.sinCel).push(c); });
    return r;
  }

  C.ruta('campanas', function () {
    var l = vivas(), K = D.campanas, hace30 = C.ahora() - 30 * DIA, ids = {}, ventas = {};
    var rec = l.filter(function (c) { return c.situacion === 'enviada' && c.cuando >= hace30; });
    rec.forEach(function (c) { c.a.forEach(function (id) { ids[id] = 1; }); var r = resultado(c); Object.keys(r.ventas).forEach(function (k) { ventas[k] = r.ventas[k]; }); });
    var vendio = Object.keys(ventas).reduce(function (a, k) { return a + ventas[k]; }, 0), ac = quienesAceptan(), mm = mensajesDelMes(), num = numeroNegocio();
    var bajada = rec.length
      ? 'En 30 días envió ' + C.cuenta(rec.length, 'campaña', 'campañas') + ' a <b class="peso">' + gente(Object.keys(ids).length) + '</b>. Después les vendió <b class="peso">' + C.soles(vendio) + '</b>.'
      : 'Escríbale por WhatsApp a un grupo de clientes: a quien dejó de venir, a quien cumple años o a todos.';
    var html = '<div class="pagina">' +
      C.encabezado({ titulo: 'Campañas', bajada: bajada, acciones: '<button class="btn btn-principal" data-accion="cm-nueva">' + C.ic('plus') + 'Nueva campaña</button>' }) +
      '<div class="tarjeta-plana lista-simple">' +
        '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('message') + '</span><span class="fila-ajuste__texto"><b>' + ac.si.length + ' de ' + gente(nombrados().length) + ' aceptan mensajes</b>' +
          '<span class="suave chico">Solo se le escribe a quien dijo que sí. Quien responde ' + e(K.palabraBaja) + ' queda fuera.</span></span>' +
          '<span class="fila-ajuste__fin"><button class="btn btn-2" data-accion="cm-permiso">' + C.ic('info') + 'Cómo funciona</button></span></div>' +
        '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('whatsapp') + '</span><span class="fila-ajuste__texto"><b>' + (num ? 'Sale del WhatsApp de su negocio, ' + e(num) : 'Falta el número de WhatsApp de su negocio') + '</b>' +
          '<span class="suave chico">Este mes usó ' + C.numero(mm.usados) + ' de ' + C.numero(mm.tope) + ' mensajes' + (mm.programados ? ' y tiene ' + C.numero(mm.programados) + ' por salir' : '') + '.' + PROPUESTA + '</span></span>' +
          (abre('canales') ? '<span class="fila-ajuste__fin"><a class="btn btn-2" href="#canales">' + C.ic('pencil') + (num ? 'Cambiar el número' : 'Guardar el número') + '</a></span>' : '') + '</div>' +
      '</div>' +
      '<div class="chips chips-desliza" id="cm-chips" role="group" aria-label="Qué campañas ver"></div>' +
      '<div id="cm-res"></div></div>';
    C.pantalla({ titulo: 'Campañas', activo: 'campanas', html: html });
    pintarCampanas();
  });
  var FILTROS_C = [['todas', 'Todas'], ['borrador', 'Borradores'], ['programada', 'Programadas'], ['enviada', 'Enviadas']];
  function pintarCampanas() {
    var todas0 = vivas(), cu = cuentas(), por = ventasPorCliente();
    document.getElementById('cm-chips').innerHTML = FILTROS_C.map(function (x) {
      return chip('cm-filtro', x[0], x[1], vistaC.filtro === x[0], x[0] === 'todas' ? null : todas0.filter(function (c) { return c.situacion === x[0]; }).length);
    }).join('');
    var orden = { programada: 0, borrador: 1, enviada: 2 };
    var l = todas0.filter(function (c) { return vistaC.filtro === 'todas' || c.situacion === vistaC.filtro; })
      .sort(function (a, b) { return orden[a.situacion] - orden[b.situacion] || (a.situacion === 'programada' ? a.cuando - b.cuando : (b.cuando || b.creada) - (a.cuando || a.creada)); });
    var res = document.getElementById('cm-res');
    if (!l.length) {
      res.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: 'send',
        titulo: { todas: 'Todavía no escribió ninguna campaña', borrador: 'No tiene borradores', programada: 'No hay campañas por salir', enviada: 'Todavía no envió ninguna campaña' }[vistaC.filtro],
        texto: 'Elija a quiénes, escriba el mensaje y diga cuándo sale. Son tres pasos.',
        boton: '<button class="btn btn-principal" data-accion="cm-nueva">' + C.ic('plus') + 'Nueva campaña</button>' }) + '</div>';
      return;
    }
    function llego(c) {
      if (c.situacion === 'enviada') return { n: gente(c.a.length), sub: sumaFuera(c.fuera) ? sumaFuera(c.fuera) + ' fuera' : '' };
      var al = alcance(c.grupo, cu, por);
      return { n: gente(al.van.length), sub: c.situacion === 'programada' ? 'le llegará' : 'por ahora' };
    }
    var F = D.fidelidad;
    vistaC.pag = enPagina(vistaC.pag, l.length, F.porPagina);
    var pag = l.slice((vistaC.pag - 1) * F.porPagina, vistaC.pag * F.porPagina);
    res.innerHTML = '<div class="tabla-caja lista-cel"><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Campaña</th><th class="col-ancha">Cuándo</th><th class="der">Llegó a</th><th class="der">Vendió después</th><th>Estado</th></tr></thead><tbody>' +
      pag.map(function (c) {
        var r = resultado(c), a = llego(c), env = c.situacion === 'enviada';
        return '<tr class="clic" data-accion="cm-abrir" data-id="' + e(c.id) + '">' +
          '<td><div class="doble"><a class="fila-enlace" href="#campana-' + e(c.id) + '">' + e(c.nombre || 'Sin nombre') + '</a><span>' + e(grupoTxt(c.grupo)) + '</span></div></td>' +
          '<td class="col-ancha nw">' + (c.cuando ? C.diaHora(c.cuando) : C.falta) + '</td>' +
          '<td class="der"><div class="doble"><b class="num" style="font-weight:400">' + a.n + '</b>' + (a.sub ? '<span>' + a.sub + '</span>' : '') + '</div></td>' +
          '<td class="der">' + (env ? '<div class="doble"><b class="num peso">' + C.soles(r.vendio) + '</b><span>' + (r.compraron ? (r.compraron === 1 ? 'compró 1' : 'compraron ' + r.compraron) : 'nadie compró') + (r.abierta ? ' hasta hoy' : '') + '</span></div>' : C.falta) + '</td>' +
          '<td class="celda-estado">' + C.estadoHTML(estadoCampana(c)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="filas">' + pag.map(function (c) {
        var r = resultado(c), a = llego(c), env = c.situacion === 'enviada';
        return '<a class="fila-movil" href="#campana-' + e(c.id) + '"><b class="fila-movil__titulo">' + e(c.nombre || 'Sin nombre') + '</b><b class="fila-movil__monto num">' + (env ? C.soles(r.vendio) : '') + '</b>' +
          '<span class="fila-movil__estado">' + C.estadoHTML(estadoCampana(c)) + '</span><span class="fila-movil__meta suave chico">' +
          (env ? 'Llegó a ' + a.n + ', ' + (r.compraron ? (r.compraron === 1 ? 'compró 1' : 'compraron ' + r.compraron) : 'nadie compró') : (c.situacion === 'programada' ? 'Le llegará a ' : 'Por ahora, a ') + a.n) + '</span></a>';
      }).join('') + '</div>' +
      paginasHTML({ total: l.length, pag: vistaC.pag, porPagina: F.porPagina, accion: 'cm-pag', solo: C.cuenta(l.length, 'campaña', 'campañas'),
        extra: '<span class="solo-compu">Vendió después: lo que compraron en los ' + D.campanas.ventanaDias + ' días siguientes quienes recibieron el mensaje</span>' }) + '</div>';
  }

  /* ---------- Armar una campaña en tres pasos ---------- */
  // Propuesta: no está en las olas 0 a 4. La campaña nueva: a quiénes, qué mensaje y cuándo
  C.ruta('campana-nueva', function () {
    if (!borr) { borr = nuevaCampana(); paso = 1; }
    pantallaEditor(borr, true);
  });
  // Propuesta: no está en las olas 0 a 4. Una campaña: el borrador se sigue armando; la programada y la enviada se ven
  C.ruta(/^campana-(.+)$/, function (id) {
    var c = campana(id);
    if (!c) { C.rutas['no-existe'](); return; }
    if (c.situacion === 'borrador' && C.puedeAccion('cm-enviar')) { if (!edic || edic.c !== c) paso = 1; pantallaEditor(c, false); return; }
    pantallaCampana(c);
  });
  function pantallaEditor(c, nueva) {
    edic = { c: c, nueva: nueva };
    var titulo = nueva ? 'Nueva campaña' : (c.nombre || 'Campaña sin nombre');
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['campanas', 'Campañas'], titulo: titulo,
        acciones: nueva ? '<button class="btn btn-2" data-accion="cm-guardar">' + C.ic('check') + 'Guardar borrador</button>'
          : '<button class="btn btn-2" data-accion="cm-quitar" data-id="' + e(c.id) + '">' + C.ic('x') + 'Quitar el borrador</button>',
        bajada: nueva ? '' : 'Es un borrador: lo que cambie se guarda solo.' }) +
      '<div id="cm-pasos"></div>' +
      '<div class="dos-col"><div class="bloque" id="cm-paso"></div><aside class="pegado" id="cm-lado"></aside></div></div>' +
      '<div class="pie-doc" id="cm-pie"></div>';
    C.pantalla({ titulo: titulo, activo: 'campanas', html: html });
    pintarEditor();
  }
  function tocar() { if (edic && !edic.nueva) C.guardar(); }
  function plantillaDe(c) { return D.campanas.plantillas.find(function (p) { return p.id === c.plantilla; }) || D.campanas.plantillas[0]; }
  function pintarEditor() {
    var cont = document.getElementById('cm-paso'); if (!cont || !edic) return;
    var c = edic.c, cu = cuentas(), por = ventasPorCliente(), al = alcance(c.grupo, cu, por);
    document.getElementById('cm-pasos').innerHTML = '<nav class="pasos" aria-label="Pasos de la campaña"><ol>' + PASOS.map(function (x) {
      return '<li class="' + (x[0] < paso ? 'hecho' : x[0] === paso ? 'actual' : '') + '"' + (x[0] === paso ? ' aria-current="step"' : '') + '><span class="n">' + (x[0] < paso ? C.ic('check', 'ic-16') : x[0]) + '</span>' + e(x[1]) + '</li>';
    }).join('') + '</ol></nav>';
    cont.innerHTML = paso === 1 ? pasoQuienes(c, cu, por, al) : paso === 2 ? pasoMensaje(c, al) : pasoCuando(c, al);
    pintarLado(al); pintarPie(al);
  }
  function pintarLado(al) {
    var lado = document.getElementById('cm-lado'); if (!lado || !edic) return;
    al = al || alcance(edic.c.grupo);
    var x = al.van[0];
    lado.innerHTML = '<section class="tarjeta bloque" aria-labelledby="t-cm-cel"><h2 id="t-cm-cel">Así le llega</h2>' + celularHTML(edic.c, x ? x.c : null, x) +
      '<p class="suave chico">' + (x ? 'Ejemplo con ' + e(corto(x.c)) + ', de su lista. A cada cliente le llega con su nombre.' : 'Cuando elija a quiénes, aquí se ve con el nombre de uno de ellos.') + '</p></section>';
  }
  function pintarPie(al) {
    var pie = document.getElementById('cm-pie'); if (!pie || !edic) return;
    var c = edic.c, n = (al || alcance(c.grupo)).van.length;
    var sig = paso < 3 ? '<button class="btn btn-principal" data-accion="cm-seguir">Seguir' + C.ic('arrow-right') + '</button>'
      : c.plan.tipo === 'ahora' ? '<button class="btn btn-principal" data-accion="cm-enviar">' + C.ic('send') + 'Enviar a ' + gente(n) + '</button>'
      : '<button class="btn btn-principal" data-accion="cm-programar">' + C.ic('calendar-clock') + 'Programar</button>';
    pie.innerHTML = '<span class="medio chico">Paso ' + paso + ' de 3. ' + (n ? 'Le llega a ' + gente(n) + '.' : 'Todavía no le llega a nadie.') + '</span><span class="fin">' +
      (paso > 1 ? '<button class="btn btn-2" data-accion="cm-atras">' + C.ic('arrow-left') + 'Atrás</button>' : '') + sig + '</span>';
  }
  function alcanceHTML(c, al) {
    var fuera = al.fuera.length;
    if (c.grupo.id === 'categoria' && !c.grupo.cat) return '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Elija la categoría para ver a cuántos les llega.</span></p>';
    return '<div class="aviso aviso-fila ' + (al.van.length ? 'ok' : 'info') + '">' + C.ic(al.van.length ? 'users' : 'info') + '<span><b>' + (al.van.length ? 'Le llega a ' + gente(al.van.length) + '.' : 'No le llega a nadie.') + '</b> ' +
      (fuera ? (fuera === 1 ? '1 queda fuera: ' : C.numero(fuera) + ' quedan fuera: ') + e(fueraTxt(al.cuenta)) + '.' : al.base.length ? 'Todos los del grupo aceptan mensajes.' : 'En este grupo no hay clientes hoy.') + '</span>' +
      (al.base.length ? '<button class="btn btn-2" data-accion="cm-quienes">' + C.ic('list') + 'Ver quiénes</button>' : '') + '</div>';
  }
  function pasoQuienes(c, cu, por, al) {
    var K = D.campanas, def = grupoDef(c.grupo.id), f = S();
    var grupos = K.grupos.filter(function (g) { return (g.id !== 'por-perder' || f.programa.situacion !== 'nuevo') && (delModo(g) || g.id === c.grupo.id); });
    return '<section class="tarjeta bloque" aria-labelledby="t-cm1"><div class="bloque__enc"><h2 id="t-cm1">A quiénes les escribe</h2><span class="suave chico">Al lado: a cuántos les llega</span></div>' +
      '<div class="opciones opciones-lista" role="radiogroup" aria-labelledby="t-cm1">' + grupos.map(function (g) {
        var al2 = alcance(Object.assign({}, c.grupo, { id: g.id }), cu, por), falta = g.id === 'categoria' && !c.grupo.cat;
        return '<button class="opcion opcion-alta fi-grupo" role="radio" aria-checked="' + (c.grupo.id === g.id) + '" data-accion="cm-grupo" data-valor="' + g.id + '">' + C.ic(g.icono) +
          '<span class="opcion__texto"><b>' + e(g.t.replace('{dias}', c.grupo.dias).replace('{n}', g.n)) + '</b><span>' + e(g.d) + '</span></span>' +
          '<span class="fi-grupo__n">' + (falta ? '<span class="suave chico">Elija cuál</span>' : '<b class="num">' + al2.van.length + '</b><span class="suave chico">de ' + al2.base.length + '</span>') + '</span></button>';
      }).join('') + '</div>' +
      (def.dias ? '<div class="campo"><span class="campo__rotulo" id="r-cm-dias">Hace cuántos días no vuelven</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-cm-dias">' + def.dias.map(function (d) {
        return '<button role="radio" aria-checked="' + (c.grupo.dias === d) + '" data-accion="cm-dias" data-valor="' + d + '">' + d + ' días</button>'; }).join('') + '</div></div>' : '') +
      (c.grupo.id === 'categoria' ? campo('cm-cat', 'Qué categoría compraron', '<select class="control" id="cm-cat" data-cambio="cm-cat"><option value="">Elija una categoría</option>' +
        D.categorias.map(function (x) { return opt(x.id, x.nombre, c.grupo.cat); }).join('') + '</select>') : '') +
      (c.grupo.id === 'cumple' && !al.base.length ? '<p class="suave chico">Tiene anotado el cumpleaños de ' + gente(C.clientes().filter(function (k) { return cumpleDe(k.id); }).length) + '. Se anota en la ficha de cada cliente, en Datos, o desde el programa de puntos.</p>' : '') +
      '<div id="cm-alcance" aria-live="polite">' + alcanceHTML(c, al) + '</div>' +
      '<button class="enlace chico" data-accion="cm-permiso" style="align-self:flex-start">' + C.ic('info', 'ic-16') + 'Cómo pide un cliente que no le escriban</button></section>';
  }
  function promosParaPegar() { return promos().filter(function (p) { var k = C.estadoPromo ? C.estadoPromo(p).clave : ''; return k === 'vigente' || k === 'programada'; }); }
  function pasoMensaje(c, al) {
    var K = D.campanas, ps = promosParaPegar(), ad = c.adjunto;
    var ops = [['', 'Nada']].concat(hayVales() ? [['vale', 'Un vale']] : []).concat(ps.length ? [['promo', 'Una promoción']] : []);
    return '<section class="tarjeta bloque" aria-labelledby="t-cm2"><h2 id="t-cm2">Qué les dice</h2>' +
      '<div class="campo"><span class="campo__rotulo" id="r-cm-pl">Empiece con una plantilla</span><div class="chips" role="group" aria-labelledby="r-cm-pl">' + K.plantillas.filter(function (p) { return delModo(p) || p.id === c.plantilla; }).map(function (p) {
        return chip('cm-plantilla', p.id, p.t, c.plantilla === p.id && c.mensaje === p.texto); }).join('') + '</div></div>' +
      '<div class="campo"><label for="cm-msj">Mensaje</label><textarea class="control" id="cm-msj" data-entrada="cm-msj" rows="5" maxlength="' + K.maxLetras + '">' + e(c.mensaje) + '</textarea>' +
        '<p class="campo__nota"><span id="cm-letras">' + String(c.mensaje || '').length + '</span> de ' + K.maxLetras + ' letras. Lo que va entre llaves se llena solo con los datos de cada cliente.</p>' +
        '<div class="chips" role="group" aria-label="Datos del cliente para poner en el mensaje">' + K.variables.filter(delModo).map(function (v) {
          return '<button class="chip" data-accion="cm-var" data-valor="' + v[0] + '">' + C.ic('plus', 'ic-16') + e(v[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="campo__msg" id="cm-msj-msg" aria-live="polite"></div></div>' +
      (ops.length > 1 ? '<div class="campo"><span class="campo__rotulo" id="r-cm-ad">Lleva algo pegado</span><div class="segmento segmento-ancho" role="radiogroup" aria-labelledby="r-cm-ad">' + ops.map(function (o) {
        return '<button role="radio" aria-checked="' + (ad.tipo === o[0]) + '" data-accion="cm-adjunto" data-valor="' + o[0] + '">' + e(o[1]) + '</button>'; }).join('') + '</div></div>' : '') +
      (ad.tipo === 'vale' ? campo('cm-monto', 'De cuánto es el vale', '<span class="control-pct"><span>S/</span><input class="control mono" id="cm-monto" inputmode="decimal" autocomplete="off" data-entrada="cm-monto" value="' + e(ad.monto) + '"></span>',
        '<span id="cm-vales">' + valesTxt(c, al) + '</span>' + PROPUESTA) : '') +
      (ad.tipo === 'promo' ? campo('cm-promo', 'Qué promoción', '<select class="control" id="cm-promo" data-cambio="cm-promo"><option value="">Elija una promoción</option>' +
        ps.map(function (p) { return opt(p.id, p.nombre, ad.promo); }).join('') + '</select>', 'El mensaje dice qué es y hasta cuándo vale.') : '') +
      '<p class="suave chico">Al final de todo mensaje va: «' + e(K.baja) + '»</p></section>';
  }
  function valesTxt(c, al) {
    var n = al.van.length, m = +c.adjunto.monto || 0;
    return 'Al enviar se crea un vale por cliente, a su nombre' + (n && m > 0 ? ': ' + C.cuenta(n, 'vale', 'vales') + ', ' + C.soles(n * m) + ' en total.' : '.');
  }
  function pasoCuando(c, al) {
    var K = D.campanas, mm = mensajesDelMes(), num = numeroNegocio(), horas = [], pl = plantillaDe(c);
    for (var h = K.horas[0]; h <= K.horas[1]; h++) horas.push(h);
    return '<section class="tarjeta bloque" aria-labelledby="t-cm3"><h2 id="t-cm3">Cuándo sale</h2>' +
      '<div class="opciones opciones-lista" role="radiogroup" aria-labelledby="t-cm3">' +
        '<button class="opcion opcion-alta" role="radio" aria-checked="' + (c.plan.tipo === 'ahora') + '" data-accion="cm-cuando" data-valor="ahora">' + C.ic('send') + '<span class="opcion__texto"><b>Ahora</b><span>Sale apenas la envíe.</span></span></button>' +
        '<button class="opcion opcion-alta" role="radio" aria-checked="' + (c.plan.tipo === 'programar') + '" data-accion="cm-cuando" data-valor="programar">' + C.ic('calendar-clock') + '<span class="opcion__texto"><b>Programarla</b><span>Sale sola el día y la hora que elija. La puede cancelar antes.</span></span></button></div>' +
      (c.plan.tipo === 'programar' ? '<div class="fila-campos">' +
        campo('cm-fecha', 'Día', '<input class="control" type="date" id="cm-fecha" data-cambio="cm-fecha" value="' + e(c.plan.fecha) + '" min="' + aISO(C.HOY) + '" max="' + aISO(C.dia(K.diasAdelante)) + '">') +
        campo('cm-hora', 'Hora', '<select class="control" id="cm-hora" data-cambio="cm-hora">' + horas.map(function (x) { return opt(x, horaTxt(x), c.plan.hora); }).join('') + '</select>',
          'Entre las ' + horaTxt(K.horas[0]) + ' y las ' + horaTxt(K.horas[1]) + '.' + PROPUESTA) + '</div>' : '') +
      campo('cm-nombre', 'Nombre de la campaña', '<input class="control" id="cm-nombre" data-entrada="cm-nombre" autocomplete="off" value="' + e(c.nombre) + '" placeholder="' + e(pl.t) + '">', 'Solo lo ve usted, para encontrarla después.') +
      '<ul class="fi-datos">' +
        '<li>' + C.ic('whatsapp', 'ic-16') + '<span>' + (num ? 'Sale del WhatsApp de su negocio, ' + e(num) + '.' : 'Falta el número de WhatsApp de su negocio. Guárdelo en «Canales».') + '</span></li>' +
        '<li>' + C.ic('message', 'ic-16') + '<span>Usa ' + C.numero(al.van.length) + ' de los ' + C.numero(mm.quedan) + ' mensajes que le quedan este mes.</span></li>' +
        '<li>' + C.ic('users', 'ic-16') + '<span>La lista se arma al salir: quien retire su permiso antes queda fuera.</span></li>' +
        '<li>' + C.ic('info', 'ic-16') + '<span>En esta maqueta no sale ningún mensaje.</span></li></ul>' +
      '<div id="cm-final-msg" aria-live="polite"></div></section>';
  }
  function errorPaso(id, txt) {
    var m = document.getElementById(id);
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    return !!txt;
  }
  // Lo que cada paso pide antes de seguir. Devuelve true si se puede seguir
  function pasoListo(n) {
    var c = edic.c, K = D.campanas, raiz = document, al = alcance(c.grupo);
    if (n === 1) {
      if (c.grupo.id === 'categoria' && errorEn(raiz, 'cm-cat', c.grupo.cat ? '' : 'Elija la categoría.')) return false;
      if (!al.van.length) { errorPaso('cm-alcance', 'En este grupo no hay a quién escribirle. Elija otro.'); return false; }
    }
    if (n === 2) {
      if (errorPaso('cm-msj-msg', String(c.mensaje || '').trim() ? '' : 'Escriba el mensaje.')) return false;
      if (c.adjunto.tipo === 'vale' && errorEn(raiz, 'cm-monto', !(c.adjunto.monto > 0) ? 'Escriba de cuánto es el vale.' : c.adjunto.monto > K.valeTope ? 'El vale de una campaña es de hasta ' + C.soles(K.valeTope) + '.' : '')) return false;
      if (c.adjunto.tipo === 'promo' && errorEn(raiz, 'cm-promo', c.adjunto.promo ? '' : 'Elija la promoción.')) return false;
    }
    if (n === 3) {
      var p = problema(c, al), mm = mensajesDelMes();
      if (errorPaso('cm-final-msg', p || (al.van.length > mm.quedan ? 'Este mes le quedan ' + C.numero(mm.quedan) + ' mensajes y esta campaña usa ' + C.numero(al.van.length) + '.' : ''))) return false;
      if (c.plan.tipo === 'programar') {
        var ms = deISO(c.plan.fecha, c.plan.hora);
        if (errorEn(raiz, 'cm-fecha', !c.plan.fecha || isNaN(ms) ? 'Elija el día.' : '')) return false;
        if (errorEn(raiz, 'cm-hora', ms <= C.ahora() ? 'Esa hora ya pasó. Elija una más tarde o envíela ahora.' : '')) return false;
      }
    }
    return true;
  }
  // La campaña entra a la lista con su número. Si era la nueva, deja de serlo
  function asentar(c) {
    var f = S(), K = D.campanas;
    if (!c.nombre.trim()) c.nombre = plantillaDe(c).t;
    if (c.id) return false;
    c.id = K.prefijo + String(f.sig.campana++).padStart(K.digitos, '0');
    c.creada = C.ahora(); c.quien = yo();
    c.historial.push({ fecha: c.creada, texto: 'Creó la campaña', quien: yo() });
    f.campanas.push(c);
    if (borr === c) borr = null;
    return true;
  }
  // Deshace «asentar»: la campaña vuelve a ser la nueva que se estaba armando
  function desasentar(c) {
    var f = S(), i = f.campanas.indexOf(c);
    if (i >= 0) f.campanas.splice(i, 1);
    f.sig.campana--; c.id = null; c.historial = []; borr = c;
  }
  /* Enviar: en la maqueta no sale nada. Se arma la lista de ese momento, se crean los vales si
     lleva uno pegado y la campaña queda como enviada. «sola»: salió a la hora programada. */
  function marcarEnviada(c, cuando, quien, sola) {
    var al = alcance(c.grupo);
    c.a = al.van.map(function (x) { return x.id; }); c.fuera = al.cuenta; c.bajas = []; c.vales = {};
    c.situacion = 'enviada'; c.cuando = cuando;
    if (c.adjunto.tipo === 'vale' && hayVales()) c.a.forEach(function (id) {
      c.vales[id] = C.crearVale({ cliente: id, monto: c.adjunto.monto, origen: { tipo: 'mano', motivo: 'Regalo de la campaña «' + c.nombre + '»', autorizo: c.autorizo || undefined }, quien: quien }).id;
    });
    c.historial.push({ fecha: cuando, texto: (sola ? 'Salió sola a ' : 'La envió a ') + gente(c.a.length), quien: quien });
  }
  function quitarVales(c) {
    if (!C.tienda) return;
    var t = C.tienda();
    Object.keys(c.vales || {}).forEach(function (id) { var v = C.vale(c.vales[id]), i = v ? t.vales.indexOf(v) : -1; if (i >= 0) { t.vales.splice(i, 1); t.siguiente.vale--; } });
    c.vales = {};
  }
  // Las programadas cuya hora ya pasó salen al abrir la maqueta: así se simula que salieron solas
  var despachando = false;
  function despachar(f) {
    if (despachando || !C.E.fidelidad) return;
    var ahora = C.ahora(), hubo = false;
    despachando = true;
    try {
      f.campanas.forEach(function (c) {
        if (c.estado === 'eliminado' || c.situacion !== 'programada' || c.cuando > ahora || problema(c)) return;
        marcarEnviada(c, c.cuando, c.quien, true); hubo = true;
      });
    } finally { despachando = false; }
    if (hubo) C.guardar();
  }
  // Regalar vales a mano pide lo que diga la regla de la tienda «Crear o anular un vale a mano»
  function conPermisoDeVales(c, n, sigue) {
    var valor = c.adjunto.tipo === 'vale' && C.regla ? C.regla('vale-a-mano') : null;
    if (!valor || valor === 'no' || C.yoPuedo(valor) || typeof C.autorizar !== 'function') { sigue(null); return; }
    C.autorizar({ accion: 'regalar ' + C.cuenta(n, 'vale', 'vales') + ' de ' + C.soles(c.adjunto.monto), regla: 'vale-a-mano', quien: yo(), alOk: sigue });
  }
  function foto(c) { return C.copia({ situacion: c.situacion, cuando: c.cuando, a: c.a, fuera: c.fuera, bajas: c.bajas, autorizo: c.autorizo, historial: c.historial, plan: c.plan }); }
  function restaurar(c, antes) { quitarVales(c); Object.assign(c, C.copia(antes)); }

  /* ---------- Una campaña programada o enviada ---------- */
  function pantallaCampana(c) {
    var K = D.campanas, env = c.situacion === 'enviada', al = env ? null : alcance(c.grupo), r = resultado(c), p = env ? '' : problema(c, al);
    var primero = env ? (c.a.length ? C.cliente(c.a[0]) : null) : (al.van[0] ? al.van[0].c : null), cu = cuentas();
    var acciones = env ? '<button class="btn btn-2" data-accion="cm-usar" data-id="' + e(c.id) + '">' + C.ic('copy') + 'Usar de nuevo</button>'
      : c.situacion === 'programada' ? '<button class="btn btn-2" data-accion="cm-cancelar" data-id="' + e(c.id) + '">' + C.ic('x') + 'Cancelar el envío</button>' +
        '<button class="btn btn-principal" data-accion="cm-ya" data-id="' + e(c.id) + '">' + C.ic('send') + 'Enviar ahora</button>' : '';
    var cuerpo;
    if (env) {
      var fuera = sumaFuera(c.fuera);
      cuerpo = '<section class="cifras" aria-label="Cómo le fue">' +
          '<div class="cifra"><span class="rotulo">Llegó a</span><b>' + gente(c.a.length) + '</b></div>' +
          '<div class="cifra"><span class="rotulo">Compraron después</span><b>' + C.numero(r.compraron) + '</b></div>' +
          '<div class="cifra"><span class="rotulo">Vendió después</span><b>' + C.soles(r.vendio) + '</b></div>' +
          '<div class="cifra"><span class="rotulo">Pidieron la baja</span><b>' + C.numero(c.bajas.length) + '</b></div></section>' +
        '<p class="suave chico">Cuenta lo que compraron en los ' + K.ventanaDias + ' días siguientes' + (r.abierta ? ', hasta hoy' : '') + '. No dice que compraron por el mensaje.' + PROPUESTA + '</p>' +
        '<section class="bloque" aria-labelledby="t-cm-a"><h2 id="t-cm-a">A quiénes les llegó</h2><div id="cm-a"></div>' +
          (fuera ? '<p class="suave chico">' + (fuera === 1 ? '1 quedó fuera' : C.numero(fuera) + ' quedaron fuera') + ': ' + e(fueraTxt(c.fuera)) + '.</p>' : '') + '</section>';
    } else {
      var prog = c.situacion === 'programada';
      cuerpo = (p ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span>' + e(p) + '</span></p>' : '') +
        '<div class="tarjeta-plana lista-simple">' +
          '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic(prog ? 'calendar-clock' : 'pencil') + '</span><span class="fila-ajuste__texto"><b>' + (prog ? 'Sale el ' + e(cuandoLargo(c.cuando)) : 'Es un borrador: todavía no sale') + '</b>' +
            '<span class="suave chico">' + (numeroNegocio() ? 'Por el WhatsApp de su negocio, ' + e(numeroNegocio()) + '.' : 'Falta el número de WhatsApp de su negocio.') + '</span></span></div>' +
          '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('users') + '</span><span class="fila-ajuste__texto"><b>' + e(grupoTxt(c.grupo)) + ': hoy le llegaría a ' + gente(al.van.length) + '</b>' +
            '<span class="suave chico">' + (al.van.length ? e(variosTxt(al.van.map(function (x) { return x.c.nombre; }))) + '. ' : '') + (al.fuera.length ? (al.fuera.length === 1 ? '1 queda fuera: ' : C.numero(al.fuera.length) + ' quedan fuera: ') + e(fueraTxt(al.cuenta)) + '. ' : '') + 'La lista se arma al salir.</span></span></div>' +
          (c.adjunto.tipo === 'vale' ? '<div class="fila-ajuste"><span class="tarea__ico">' + C.ic('ticket') + '</span><span class="fila-ajuste__texto"><b>Lleva un vale de ' + C.soles(c.adjunto.monto) + ' por cliente</b><span class="suave chico">' + e(valesTxt(c, al)) + '</span></span></div>' : '') +
        '</div>';
    }
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['campanas', 'Campañas'], titulo: c.nombre || 'Campaña sin nombre', acciones: acciones,
        bajada: C.estadoHTML(env ? { t: 'Enviada el ' + cuandoLargo(c.cuando), tono: 'ok', ic: 'circle-check' } : estadoCampana(c)) }) +
      '<div class="dos-col"><div class="bloque">' + cuerpo + '</div><aside class="pegado">' +
        '<section class="tarjeta bloque" aria-labelledby="t-cm-cel"><h2 id="t-cm-cel">' + (env ? 'Así les llegó' : 'Así le llega') + '</h2>' + celularHTML(c, primero, primero ? cu[primero.id] : null) +
          (primero ? '<p class="suave chico">Ejemplo con ' + e(corto(primero)) + '. A cada cliente con su nombre.</p>' : '') + '</section>' +
        '<section class="tarjeta bloque" aria-labelledby="t-cm-h"><h2 id="t-cm-h">Historial</h2><div class="lista-simple">' + c.historial.slice().reverse().map(function (h) {
          return '<div class="fila-ajuste fi-mov"><span class="fila-ajuste__texto"><span class="chico">' + e(h.texto) + '</span><span class="suave chico">' + e(C.persona(h.quien).nombre) + ', ' + minus(C.diaHora(h.fecha)) + '</span></span></div>';
        }).join('') + '</div></section></aside></div></div>';
    C.pantalla({ titulo: c.nombre || 'Campaña', activo: 'campanas', html: html });
    if (env) pintarLlego(c, r);
  }
  // «A quiénes les llegó», por páginas: una campaña a todos sus clientes llega a miles
  function pintarLlego(c, r) {
    var cont = document.getElementById('cm-a'), F = D.fidelidad; if (!cont) return;
    r = r || resultado(c);
    if (vistaC.aDe !== c.id) { vistaC.aDe = c.id; vistaC.aPag = 1; }
    if (!c.a.length) { cont.innerHTML = '<div class="tabla-caja">' + C.vacio({ icono: 'users', titulo: 'No le llegó a nadie', texto: 'En el grupo no había clientes que aceptaran mensajes.' }) + '</div>'; return; }
    vistaC.aPag = enPagina(vistaC.aPag, c.a.length, F.porPagina);
    cont.innerHTML = '<div class="tabla-caja lista-simple">' + c.a.slice((vistaC.aPag - 1) * F.porPagina, vistaC.aPag * F.porPagina).map(function (id) {
      var cli = C.cliente(id), pm = permiso(id), baja = c.bajas.indexOf(id) >= 0 || (pm && !pm.acepta && pm.fecha >= c.cuando), x = r.por[id];
      var est = baja ? { t: 'Pidió la baja', tono: 'neutro', ic: 'ban' }
        : x ? { t: 'Compró ' + C.soles(x.soles) + (x.n > 1 ? ' en ' + x.n + ' compras' : ', ' + minus(C.diaCorto(x.fecha))), tono: 'ok', ic: 'circle-check' }
        : { t: r.abierta ? 'Todavía no compra' : 'No compró', tono: 'neutro', ic: 'minus' };
      var v = c.vales[id] && C.vale ? C.vale(c.vales[id]) : null;
      return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><a class="enlace" href="#cliente-' + e(id) + '">' + e(cli.nombre) + '</a>' +
        (v ? '<span class="suave chico">Vale <span class="mono">' + e(v.codigo) + '</span>, ' + minus(C.estadoVale(v).t) + '</span>' : '') + '</span>' +
        '<span class="fila-ajuste__fin">' + C.estadoHTML(est) + '<button class="btn-ico btn-mas" data-accion="cm-fila-menu" data-id="' + e(c.id) + '" data-cliente="' + e(id) + '"' + (baja ? ' data-baja="1"' : '') + ' aria-haspopup="menu" aria-label="Más acciones de ' + e(cli.nombre) + '">' + C.ic('ellipsis') + '</button></span></div>';
    }).join('') +
      (c.a.length > F.porPagina ? paginasHTML({ total: c.a.length, pag: vistaC.aPag, porPagina: F.porPagina, accion: 'cm-a-pag' }) : '') + '</div>';
  }
  // Quiénes entran y quiénes quedan fuera de la campaña que se arma
  function panelQuienes() {
    if (!edic) return;
    var al = alcance(edic.c.grupo), K = D.campanas.fuera, max = D.campanas.verMax;
    function fila(x, sub) {
      return '<div class="fila-ajuste fi-mov"><span class="fila-ajuste__texto"><a class="enlace" href="#cliente-' + e(x.id) + '">' + e(x.c.nombre) + '</a><span class="suave chico">' + sub + '</span></span></div>';
    }
    // Un grupo grande no se lista entero: los primeros D.campanas.verMax y cuántos más
    function mas(n) { return n > max ? '<p class="suave chico">Y ' + C.numero(n - max) + ' más.</p>' : ''; }
    C.panel({ titulo: grupoTxt(edic.c.grupo), html:
      '<section class="bloque" aria-labelledby="t-cm-van"><h3 id="t-cm-van">Les llega: ' + C.numero(al.van.length) + '</h3>' +
        (al.van.length ? '<div class="tarjeta-plana lista-simple">' + al.van.slice(0, max).map(function (x) { return fila(x, x.ultima ? 'Última compra: ' + minus(C.diaCorto(x.ultima)) : 'Todavía no compra'); }).join('') + '</div>' + mas(al.van.length) : '<p class="suave">Nadie por ahora.</p>') + '</section>' +
      (al.fuera.length ? '<section class="bloque" aria-labelledby="t-cm-fuera"><h3 id="t-cm-fuera">Quedan fuera: ' + C.numero(al.fuera.length) + '</h3>' +
        '<div class="tarjeta-plana lista-simple">' + al.fuera.slice(0, max).map(function (y) { var t = K[y.motivo][0]; return fila(y.x, t.charAt(0).toUpperCase() + t.slice(1)); }).join('') + '</div>' + mas(al.fuera.length) +
        '<p class="suave chico">El permiso se anota en la ficha de cada cliente, en «Datos».</p></section>' : '') });
  }
  // Cómo se toma el permiso y cómo pide un cliente que no le escriban
  function panelPermiso() {
    var ac = quienesAceptan(), K = D.campanas, cu = cuentas();
    var faltan = ac.no.map(function (c) { return cu[c.id]; }).filter(function (x) { return x && x.total > 0; }).sort(function (a, b) { return b.total - a.total; }).slice(0, 3);
    C.panel({ titulo: 'A quién se le puede escribir', html:
      '<section class="cifras cifras-dentro fi-cifras" aria-label="El permiso de sus clientes">' +
        '<div class="cifra"><span class="rotulo">Aceptan</span><b>' + C.numero(ac.si.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">No han dicho que sí</span><b>' + C.numero(ac.no.length) + '</b></div>' +
        '<div class="cifra"><span class="rotulo">Pidieron que no</span><b>' + C.numero(ac.retiro.length) + '</b></div></section>' +
      (ac.sinCel.length ? '<p class="suave chico">' + (ac.sinCel.length === 1 ? '1 aceptó pero no tiene celular anotado: ' : C.numero(ac.sinCel.length) + ' aceptaron pero no tienen celular anotado: ') + e(variosTxt(ac.sinCel.map(function (c) { return c.nombre; }))) + '.</p>' : '') +
      '<section class="bloque"><h3>Cómo se anota que acepta</h3><p class="medio">En la ficha del cliente, en «Datos», con «Anotar que acepta». Queda quién lo tomó, cuándo y cómo lo dijo.</p></section>' +
      '<section class="bloque"><h3>Cómo pide que no le escriban</h3><p class="medio">Responde ' + e(K.palabraBaja) + ' al mensaje o se lo dice a usted. Se anota en su ficha o en la campaña, y desde ese momento queda fuera de todas.</p></section>' +
      '<section class="bloque"><h3>Lo que no pide permiso</h3><p class="medio">Enviarle su comprobante o recordarle un cobro.</p></section>' +
      (faltan.length ? '<section class="bloque"><h3>Pregúnteles en su próxima compra</h3><p class="medio">Compran seguido y todavía no han dicho que sí:</p><div class="tarjeta-plana lista-simple">' + faltan.map(function (x) {
        return '<div class="fila-ajuste fi-mov"><span class="fila-ajuste__texto"><a class="enlace" href="#cliente-' + e(x.id) + '">' + e(x.c.nombre) + '</a><span class="suave chico">Compró ' + C.soles(x.total) + '</span></span></div>'; }).join('') + '</div></section>' : '') });
  }

  Object.assign(C.acciones, {
    'cm-filtro': function (el) { vistaC.filtro = el.dataset.valor; vistaC.pag = 1; pintarCampanas(); },
    'cm-pag': function (el) { vistaC.pag += +el.dataset.valor; pintarCampanas(); },
    'cm-a-pag': function (el) { var c = campana(vistaC.aDe); if (!c) return; vistaC.aPag += +el.dataset.valor; pintarLlego(c); },
    'cm-abrir': function (el, ev) { if (ev.target.closest('a, button')) return; C.ir('campana-' + el.dataset.id); },
    'cm-nueva': function () { borr = nuevaCampana(); paso = 1; C.ir('campana-nueva'); },
    'cm-usar': function (el) {
      var c = campana(el.dataset.id); if (!c) return;
      borr = nuevaCampana({ grupo: c.grupo, plantilla: c.plantilla, nombre: c.nombre, adjunto: C.copia(c.adjunto) });
      borr.mensaje = c.mensaje;
      if (borr.adjunto.tipo === 'promo' && !promosParaPegar().some(function (p) { return p.id === borr.adjunto.promo; })) borr.adjunto = { tipo: '', monto: D.campanas.valeFabrica, promo: '' };
      paso = 1; C.ir('campana-nueva');
    },
    'cm-permiso': function () { panelPermiso(); },
    'cm-quienes': function () { panelQuienes(); },
    'cm-grupo': function (el) { edic.c.grupo.id = el.dataset.valor; tocar(); pintarEditor(); },
    'cm-dias': function (el) { edic.c.grupo.dias = +el.dataset.valor; tocar(); pintarEditor(); },
    'cm-cat': function (el) { edic.c.grupo.cat = el.value; tocar(); pintarEditor(); },
    'cm-plantilla': function (el) {
      var p = D.campanas.plantillas.find(function (x) { return x.id === el.dataset.valor; }); if (!p) return;
      edic.c.plantilla = p.id; edic.c.mensaje = p.texto; tocar(); pintarEditor();
    },
    'cm-msj': function (el) {
      edic.c.mensaje = el.value; tocar();
      document.getElementById('cm-letras').textContent = el.value.length;
      errorPaso('cm-msj-msg', ''); pintarLado();
    },
    'cm-var': function (el) {
      var t = document.getElementById('cm-msj'), v = '{' + el.dataset.valor + '}', K = D.campanas; if (!t) return;
      var i = t.selectionStart == null ? t.value.length : t.selectionStart, j = t.selectionEnd == null ? i : t.selectionEnd;
      // Un dato pegado a la palabra de antes no se lee: lleva su espacio
      if (i > 0 && !/\s/.test(t.value.charAt(i - 1))) v = ' ' + v;
      var nuevo = t.value.slice(0, i) + v + t.value.slice(j);
      if (nuevo.length > K.maxLetras) { errorPaso('cm-msj-msg', 'El mensaje lleva hasta ' + K.maxLetras + ' letras.'); return; }
      t.value = nuevo; t.focus(); t.setSelectionRange(i + v.length, i + v.length);
      C.acciones['cm-msj'](t);
    },
    'cm-adjunto': function (el) { edic.c.adjunto.tipo = el.dataset.valor; tocar(); pintarEditor(); },
    'cm-monto': function (el) {
      var n = C.leerMonto(el.value); edic.c.adjunto.monto = isNaN(n) ? 0 : r2(n); tocar();
      errorEn(document, 'cm-monto', '');
      var al = alcance(edic.c.grupo), s = document.getElementById('cm-vales');
      if (s) s.textContent = valesTxt(edic.c, al);
      pintarLado(al);
    },
    'cm-promo': function (el) { edic.c.adjunto.promo = el.value; tocar(); errorEn(document, 'cm-promo', ''); pintarLado(); },
    'cm-cuando': function (el) { edic.c.plan.tipo = el.dataset.valor; tocar(); pintarEditor(); },
    'cm-fecha': function (el) { edic.c.plan.fecha = el.value; tocar(); errorEn(document, 'cm-fecha', ''); },
    'cm-hora': function (el) { edic.c.plan.hora = +el.value; tocar(); errorEn(document, 'cm-hora', ''); },
    'cm-nombre': function (el) { edic.c.nombre = el.value; tocar(); },
    'cm-atras': function () { if (paso > 1) { paso--; pintarEditor(); subir(); } },
    'cm-seguir': function () { if (pasoListo(paso) && paso < 3) { paso++; pintarEditor(); subir(); } },
    'cm-guardar': function () {
      var c = edic.c;
      if (!asentar(c)) return;
      C.guardar(); vistaC.filtro = 'borrador'; C.ir('campanas');
      C.aviso('Guardó «' + c.nombre + '» como borrador.', { icono: 'pencil', boton: 'Deshacer', fn: function () { desasentar(c); C.guardar(); C.ir('campana-nueva'); } });
    },
    'cm-quitar': function (el) {
      var c = campana(el.dataset.id); if (!c || c.situacion !== 'borrador') return;
      c.estado = 'eliminado'; edic = null; C.guardar(); C.ir('campanas');
      C.aviso('Quitó el borrador «' + (c.nombre || 'Sin nombre') + '».', { icono: 'x', boton: 'Deshacer', fn: function () { c.estado = 'activo'; C.guardar(); C.resolver(); } });
    },
    'cm-enviar': function () {
      var c = edic.c;
      if (!pasoListo(1) || !pasoListo(2)) { C.aviso('Falta completar un paso anterior.', { icono: 'alert' }); return; }
      if (!pasoListo(3)) return;
      conPermisoDeVales(c, alcance(c.grupo).van.length, function (autorizo) {
        var antes = foto(c), era = asentar(c);
        c.autorizo = autorizo || null;
        marcarEnviada(c, C.ahora(), yo(), false);
        C.guardar(); edic = null; paso = 1; C.ir('campana-' + c.id);
        C.aviso('Envió «' + c.nombre + '» a ' + gente(c.a.length) + '. En esta maqueta no sale ningún mensaje.', { icono: 'send', boton: 'Deshacer', fn: function () {
          restaurar(c, antes);
          if (era) { desasentar(c); paso = 3; C.guardar(); C.ir('campana-nueva'); return; }
          edic = { c: c, nueva: false }; paso = 3; C.guardar(); C.resolver();
        } });
      });
    },
    'cm-programar': function () {
      var c = edic.c;
      if (!pasoListo(1) || !pasoListo(2)) { C.aviso('Falta completar un paso anterior.', { icono: 'alert' }); return; }
      if (!pasoListo(3)) return;
      conPermisoDeVales(c, alcance(c.grupo).van.length, function (autorizo) {
        var antes = foto(c), era = asentar(c), ahora = C.ahora();
        c.autorizo = autorizo || null; c.situacion = 'programada'; c.cuando = deISO(c.plan.fecha, c.plan.hora);
        c.historial.push({ fecha: ahora, texto: 'La programó para el ' + cuandoLargo(c.cuando), quien: yo() });
        C.guardar(); edic = null; paso = 1; C.ir('campana-' + c.id);
        C.aviso('Programó «' + c.nombre + '» para el ' + cuandoLargo(c.cuando) + '.', { icono: 'calendar-clock', boton: 'Deshacer', fn: function () {
          restaurar(c, antes);
          if (era) { desasentar(c); paso = 3; C.guardar(); C.ir('campana-nueva'); return; }
          edic = { c: c, nueva: false }; paso = 3; C.guardar(); C.resolver();
        } });
      });
    },
    'cm-cancelar': function (el) {
      var c = campana(el.dataset.id); if (!c || c.situacion !== 'programada') return;
      var antes = foto(c);
      c.situacion = 'borrador'; c.cuando = null;
      c.historial.push({ fecha: C.ahora(), texto: 'Canceló el envío. Quedó como borrador', quien: yo() });
      C.guardar(); vistaC.filtro = 'todas'; C.ir('campanas');
      C.aviso('Canceló el envío de «' + c.nombre + '». Queda como borrador.', { icono: 'x', boton: 'Deshacer', fn: function () { restaurar(c, antes); C.guardar(); C.resolver(); } });
    },
    'cm-ya': function (el) {
      var c = campana(el.dataset.id); if (!c || c.situacion !== 'programada') return;
      var p = problema(c);
      if (p) { C.aviso(p, { icono: 'alert' }); return; }
      conPermisoDeVales(c, alcance(c.grupo).van.length, function (autorizo) {
        var antes = foto(c);
        if (autorizo) c.autorizo = autorizo;
        marcarEnviada(c, C.ahora(), yo(), false);
        C.guardar(); C.resolver();
        C.aviso('Envió «' + c.nombre + '» a ' + gente(c.a.length) + '. En esta maqueta no sale ningún mensaje.', { icono: 'send', boton: 'Deshacer', fn: function () { restaurar(c, antes); C.guardar(); C.resolver(); } });
      });
    },
    // Lo que se puede hacer con un cliente al que ya le llegó la campaña
    'cm-fila-menu': function (el) {
      var d = { id: el.dataset.id, cliente: el.dataset.cliente }, items = [];
      if (!el.dataset.baja) items.push({ t: 'Pidió que no le escriban', icono: 'ban', accion: 'cm-baja', fn: function () { C.acciones['cm-baja']({ dataset: d }); } }, '-');
      items.push(enSellos() ? { t: 'Ver su tarjeta', icono: 'circle-check', fn: function () { panelSellos(d.cliente); } } : { t: 'Ver sus puntos', icono: 'ticket', fn: function () { panelCliente(d.cliente); } });
      items.push({ t: 'Abrir su ficha', icono: 'user', fn: function () { C.ir('cliente-' + d.cliente); } });
      C.menu(el, items, 'der');
    },
    'cm-baja': function (el) {
      var c = campana(el.dataset.id), id = el.dataset.cliente, E = C.E; if (!c) return;
      var k = { acepta: false, origen: D.campanas.origenBaja, fecha: C.ahora(), quien: yo() };
      E.permisosMensajes = E.permisosMensajes || {};
      (E.permisosMensajes[id] = E.permisosMensajes[id] || []).push(k);
      c.bajas.push(id); C.guardar(); repintar();
      C.aviso('Anotó que ' + corto(C.cliente(id)) + ' no quiere recibir más mensajes. Queda fuera de todas las campañas.', { icono: 'ban', boton: 'Deshacer', fn: function () {
        var l = E.permisosMensajes[id] || [], i = l.indexOf(k), j = c.bajas.indexOf(id);
        if (i >= 0) l.splice(i, 1);
        if (j >= 0) c.bajas.splice(j, 1);
        C.guardar(); repintar();
      } });
    }
  });
  function subir() { var m = document.getElementById('contenido'); if (m) m.scrollTop = 0; }
  // Vuelve a dibujar la pantalla sin perder por dónde iba
  function repintar() {
    var m = document.getElementById('contenido'), y = m ? m.scrollTop : 0;
    C.resolver();
    m = document.getElementById('contenido'); if (m) m.scrollTop = y;
  }

  /* ======================== Propuesta: lo que otras pantallas preguntan ======================== */
  // Si el programa se ve hoy: el plan lo trae, el módulo está prendido y ya se prendió
  function programaVivo() { return !!C.E && abre('puntos') && S().programa.situacion !== 'nuevo'; }
  /* La tarjeta de un cliente, para la ficha o la caja: { sellos, llena, falta, regalos (por recoger),
     regalo (en palabras), vence, usa (si el negocio premia hoy con sellos) }, o null */
  C.sellosDe = function (id) {
    if (!programaVivo()) return null;
    var x = tarjetas()[id];
    if (!x) return null;
    return { sellos: x.sellos, llena: x.llena, falta: x.falta, regalos: x.premios.length, regalo: premioTxt(x.premios.length ? x.premios[0].premio : reglaSelloHoy().premio), vence: x.vence, usa: enSellos() };
  };
  /* El bloque de la ficha del cliente (clientes.js lo pone debajo de «Lo que suele comprar»): su tarjeta
     de sellos o sus puntos, según cómo premia hoy el negocio. '' si el programa no se ve */
  C.fidelidadFichaHTML = function (id) {
    if (!programaVivo() || id === 'publico') return '';
    var R = reglaHoy(), pc = cuentas()[id];
    if (enSellos()) {
      var x = tarjetas()[id], SR = reglaSelloHoy();
      if (!x) return '';
      return '<section class="tarjeta bloque se-ficha" aria-labelledby="t-se-ficha"><div class="bloque__enc"><h2 id="t-se-ficha">Tarjeta de sellos</h2>' +
          '<button class="enlace chico" data-accion="se-ficha" data-id="' + e(id) + '">Ver su tarjeta</button></div>' +
        '<div class="se-celda">' + circulosHTML(x) + '<b class="num">' + x.sellos + ' de ' + x.llena + '</b>' + C.estadoHTML(estadoSellos(x)) + '</div>' +
        '<p class="medio chico">' + (x.premios.length ? 'Ganó ' + e(minus(premioTxt(x.premios[0].premio))) + '. Entrégueselo cuando venga.' : e(faltaTxt(x)) + ': ' + e(minus(premioTxt(SR.premio))) + '.') +
          (pc && pc.saldo > 0 ? ' Todavía tiene ' + pts(pc.saldo) + ', que valen ' + C.soles(valor(pc.saldo, R)) + '.' : '') + '</p></section>';
    }
    if (!pc) return '';
    return '<section class="tarjeta bloque se-ficha" aria-labelledby="t-se-ficha"><div class="bloque__enc"><h2 id="t-se-ficha">Programa de puntos</h2>' +
        '<button class="enlace chico" data-accion="se-ficha" data-id="' + e(id) + '">Ver sus puntos</button></div>' +
      '<div class="se-celda"><b class="num">' + pts(pc.saldo) + '</b>' + C.estadoHTML(estadoPuntos(pc, R)) + '</div>' +
      '<p class="medio chico">' + (pc.saldo ? 'Valen ' + C.soles(valor(pc.saldo, R)) + (pc.vence ? '. Vencen el ' + C.fecha(pc.vence) + ' si no vuelve a comprar' : '') + '.' : 'Gana puntos cuando una venta lleva su nombre.') +
        (pc.nivel ? ' ' + e(pc.nivel.nombre) + '.' : '') + '</p></section>';
  };

  /* ======================== Lo que no puede esperar (Inicio) ======================== */
  // Una campaña programada que sale pronto y tiene un problema, y los clientes que pierden sus puntos esta semana
  C.avisosCampanas = function () {
    var r = [], F = D.fidelidad;
    if (!C.E || C.rutaSinPlan('puntos')) return r;
    var f = S();
    if (abre('campanas') && C.puedeAccion('cm-enviar')) {
      vivas().forEach(function (c) {
        if (c.situacion !== 'programada' || C.diasHasta(c.cuando) > 1) return;
        var p = problema(c);
        if (p) r.push({ id: 'campana-' + c.id, tono: 'aviso', icono: 'send', titulo: '«' + c.nombre + '» ' + minus(C.cuando(c.cuando, 'Sale', 'Debió salir')) + ' y tiene un problema', texto: p, ruta: 'campana-' + c.id, boton: 'Revisar' });
      });
    }
    if (abre('puntos') && f.programa.situacion === 'activo' && C.puedeAccion('cm-enviar')) {
      var l = todas(cuentas()).filter(function (x) { return x.vence != null && C.diasHasta(x.vence) <= F.urgenteDias; }).sort(function (a, b) { return a.vence - b.vence; });
      if (l.length) {
        var total = l.reduce(function (a, x) { return a + x.saldo; }, 0);
        r.push({ id: 'puntos-vencen', tono: 'aviso', icono: 'ticket',
          titulo: l.length === 1 ? l[0].c.nombre + ' ' + C.cuando(l[0].vence, 'pierde sus puntos', 'perdió sus puntos') : C.numero(l.length) + ' clientes pierden sus puntos esta semana',
          texto: 'Son ' + pts(total) + ', que valen ' + C.soles(valor(total)) + '. ' + (l.length === 1 ? 'Avísele' : 'Avíseles') + ' antes de que venzan.', ruta: 'puntos', boton: 'Ver sus puntos' });
      }
    }
    return r;
  };
})();
