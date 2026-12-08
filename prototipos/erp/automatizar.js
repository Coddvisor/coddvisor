/* Coddvisor ERP, maqueta: automatizaciones e integraciones.
   Propuesta: no está en las olas 0 a 4 ni tiene requerimiento escrito.
   Son dos pantallas de Ajustes, «A su medida», del plan más alto:
   - «Automatizaciones»: tareas que el sistema hace solo. Un catálogo de recetas
     listas, cada una dicha en una frase, que se prenden y se apagan; y «Armar una
     propia» con tres selectores (cuando, si, entonces).
   - «Integraciones»: conectar el negocio con lo de afuera, sin nombrar marcas:
     su contador, hojas de cálculo, su banco y otro sistema (llaves de acceso y
     avisos a otro sistema).
   - Propuesta que se tomó de la referencia: «Avisos de pago en su celular». El
     celular del negocio lee el aviso de Yape o Plin y la caja sabe que llegó el
     pago (pantalla «integracion-celular» y C.esperarPagoCelular para la caja).
   Nada se manda ni se conecta de verdad: lo que «sale» queda anotado, con su
   aviso y su Deshacer. Cada plazo, tope o texto que se decidió aquí sale marcado
   «Propuesta» en pantalla y vive abajo, en MAQUETA. */

(function () {
  'use strict';
  var C = window.C, e = C.e, D = window.MAQUETA;
  var VERSION = 2;
  var PROPUESTA = ' <span class="etiqueta">Propuesta</span>';

  /* ======================== Lo que puede variar ======================== */
  Object.assign(D, {
    // Automatizaciones: lo que vale para todas. Propuesta
    automatizar: {
      /* De dónde salen los mensajes a los clientes. «solo» pide que Coddvisor pueda enviar por
         el WhatsApp del negocio: esa decisión del stack (P3) sigue abierta, por eso va marcada. */
      salidas: [
        { id: 'solo', icono: 'send', t: 'Salen solos', d: 'Coddvisor los envía desde el WhatsApp de su negocio, a la hora que usted eligió.', propuesta: true },
        { id: 'listos', icono: 'message', t: 'Los deja listos y usted los envía', d: 'El mensaje queda escrito. Usted lo revisa y lo envía con un toque desde su celular.' }
      ],
      salidaDeFabrica: 'solo',
      // Lo que cierra todo mensaje a un cliente: cómo pedir que no le escriban
      pieBaja: 'Si no quiere recibir estos mensajes, responda BAJA.',
      // Entre qué horas se escribe a un cliente, y si el domingo se descansa
      horario: { desde: '08:00', hasta: '20:00', sinDomingo: true },
      // Cuántos mensajes a clientes trae el plan cada mes
      cupoMes: 500,
      // Las horas que ofrece el formulario
      horas: ['07:00', '08:00', '09:00', '10:00', '12:00', '15:00', '18:00', '20:00'],
      // Entre cuántos días antes se puede avisar
      diasMin: 1, diasMax: 30,
      // Si el cliente no paga: a los cuántos días de vencida se insiste y hasta cuántas veces
      insistir: { dias: 3, veces: 2 },
      // Por dónde le llega un aviso a alguien del equipo. Además siempre queda en su Inicio
      canalesEquipo: [{ id: 'whatsapp', t: 'por WhatsApp' }, { id: 'correo', t: 'por correo' }],
      // Cuántos días vale el vale de cumpleaños si la tienda no tiene su propia regla
      valeDias: 90,
      // Cuántos días cuenta «esta semana», y cuántas filas se ven de lo que hizo y de los cambios
      semana: 7, verCorridas: 6, verCambios: 5,
      // Largo máximo de un mensaje
      largoMensaje: 600
    },

    /* A quién se le puede avisar. Se dice por el permiso que tiene la persona, nunca por su rol.
       «porSede»: una persona por sede, la que tiene ese permiso solo en esa sede. */
    destinosAuto: [
      { id: 'duenos', t: 'a los dueños', nombre: 'Los dueños', permiso: 'ajustes' },
      { id: 'encargado', t: 'al encargado de cada sede', nombre: 'El encargado de cada sede', permiso: 'autorizar', porSede: true }
    ],

    /* Las recetas listas. «frase» es lo que hace, en palabras del dueño; lo que va entre llaves
       sale de sus datos. «campos»: lo que se puede cambiar. «fabrica»: con qué viene.
       «pide»: el permiso que hace falta para ver a quién se le escribió (RNF-PRI-05), y
       «consulta»: el dato sensible que se anota cuando alguien ve a quién y cuánto.
       «disparo»: «hora» corre a una hora del día; «hecho» corre cuando algo pasa. */
    recetasAuto: [
      { id: 'cobro', grupo: 'clientes', icono: 'hand-coins', t: 'Recordar un cobro', disparo: 'hora', prendida: true, pide: 'ver-deudas', consulta: 'deuda',
        frase: 'Cuando falten {dias} para que venza una deuda, recuérdeselo al cliente por WhatsApp.',
        campos: ['dias', 'hora', 'insistir'], fabrica: { dias: 3, hora: '09:00', insistir: true },
        rotulos: { dias: 'días antes de que venza la deuda' },
        mensaje: { deAjustes: 'recordatorio', ruta: 'ajustes-avisos', donde: 'Ajustes, Avisos y mensajes' },
        nada: 'Hoy no hay deudas que venzan en {dias}.' },
      { id: 'separacion', grupo: 'clientes', icono: 'package-check', t: 'Avisar que una separación está por vencer', disparo: 'hora', prendida: true,
        frase: 'Cuando falten {dias} para que venza una separación, avísele al cliente por WhatsApp.',
        campos: ['dias', 'hora'], fabrica: { dias: 2, hora: '09:00' },
        rotulos: { dias: 'días antes de que venza la separación' },
        mensaje: { deTienda: 'separacion', ruta: 'separaciones', donde: 'Separaciones',
          fabrica: 'Hola, {cliente}. Le escribimos de {negocio}. Sus prendas separadas lo esperan en nuestra tienda de {sede} hasta el {fecha}. Le falta pagar {monto}.' },
        nada: 'Hoy no hay separaciones que venzan en {dias}.' },
      { id: 'cumple', grupo: 'clientes', icono: 'ticket', t: 'Saludar por su cumpleaños con un vale', disparo: 'hora', prendida: false, novedad: true,
        frase: 'El día de su cumpleaños, salude al cliente por WhatsApp con un vale de {monto}.',
        campos: ['monto', 'hora', 'mensaje'], fabrica: { monto: 20, hora: '10:00', mensaje: '¡Feliz cumpleaños, {cliente}! En {negocio} le regalamos un vale de {monto} para su próxima compra. Vale hasta el {vence}.' },
        variables: [['cliente', 'Nombre del cliente'], ['monto', 'El vale'], ['vence', 'Hasta cuándo vale'], ['negocio', 'Su negocio']],
        nada: 'Hoy no cumple años ningún cliente con su fecha anotada.' },
      { id: 'poco-stock', grupo: 'equipo', icono: 'package', t: 'Avisar el poco stock', disparo: 'hora', prendida: true,
        frase: 'Cada día a las {hora}, avísele {a} qué tallas y colores se están acabando.',
        campos: ['hora', 'a', 'respaldo', 'por'], fabrica: { hora: '08:00', a: 'encargado', respaldo: '', por: 'whatsapp' },
        fuente: { ruta: 'ajustes-avisos', t: 'Cambiar desde cuántas prendas es poco stock' },
        nada: 'Hoy ninguna talla ni color está por acabarse.' },
      { id: 'resumen', grupo: 'equipo', icono: 'chart', t: 'Mandar el resumen del día', disparo: 'hecho', prendida: true,
        frase: 'Al cerrar las cajas, mándele {a} el resumen del día.',
        campos: ['a', 'por'], fabrica: { a: 'duenos', por: 'whatsapp' },
        nada: 'Sale cuando cierre la última caja del día.' },
      { id: 'caja', grupo: 'equipo', icono: 'calculator', t: 'Avisar cuando una caja cierra con diferencia', disparo: 'hecho', prendida: true,
        frase: 'Cuando una caja cierre con diferencia, avísele {a}.',
        campos: ['a', 'por'], fabrica: { a: 'duenos', por: 'whatsapp' },
        fuente: { ruta: 'ajustes-reglas', t: 'Cambiar desde cuánto cuenta como diferencia' },
        nada: 'Sale apenas una caja cierre con sobrante o faltante.' },
      { id: 'vencimiento', grupo: 'equipo', icono: 'calendar-clock', t: 'Recordar un contrato o un vencimiento', disparo: 'hora', prendida: false,
        frase: 'Cuando falten {dias} para que venza un contrato o un permiso, avísele {a}.',
        campos: ['dias', 'hora', 'a', 'por'], fabrica: { dias: 7, hora: '09:00', a: 'duenos', por: 'correo' },
        rotulos: { dias: 'días antes de que venza' },
        fuentes: [{ ruta: 'vencimientos', t: 'Ver los vencimientos' }, { ruta: 'contratos', t: 'Ver los contratos' }],
        nada: 'No hay nada anotado que venza en {dias}.' }
    ],
    gruposAuto: [
      { id: 'clientes', t: 'A sus clientes' },
      { id: 'equipo', t: 'A usted y a su equipo' }
    ],

    /* «Armar una propia»: cuando [pasa esto], si [se cumple esto], entonces [haga esto].
       «pide» dice qué dato más hace falta; «solo», con qué «cuando» tiene sentido. */
    autoCuando: [
      { id: 'venta-anulada', icono: 'ban', t: 'se anule una venta' },
      { id: 'descuento', icono: 'percent', t: 'se dé un descuento' },
      { id: 'venta', icono: 'receipt', t: 'se haga una venta' },
      { id: 'sin-stock', icono: 'package', t: 'una prenda se quede sin stock' },
      { id: 'compra', icono: 'truck', t: 'llegue una compra' },
      { id: 'cliente-nuevo', icono: 'user-plus', t: 'se registre un cliente nuevo' }
    ],
    autoSi: [
      { id: 'siempre', t: 'siempre', frase: '' },
      { id: 'monto', t: 'pasa de un monto', frase: 'si pasa de {valor}', pide: 'monto', fabrica: 100, solo: ['venta-anulada', 'venta', 'compra'] },
      { id: 'pct', t: 'el descuento pasa de un porcentaje', frase: 'si pasa del {valor}', pide: 'pct', fabrica: 15, solo: ['descuento'] },
      { id: 'sede', t: 'es en una sede', frase: 'si es en {valor}', pide: 'sede' }
    ],
    autoEntonces: [
      { id: 'avisar', t: 'avísele a alguien', frase: 'avísele {a}', pide: 'a' },
      { id: 'inicio', t: 'déjelo anotado en Inicio', frase: 'déjelo anotado en Inicio' }
    ],

    // Cumpleaños de ejemplo, [mes, día]. Propuesta: que sea un campo de la ficha del cliente
    cumpleanosEjemplo: { carmen: [12, 4], luis: [12, 4], milagros: [12, 19], juana: [3, 8] },

    // Integraciones. Propuesta
    integrar: {
      /* Cada tipo de conexión dice qué es y qué datos salen del negocio. «detalle»: su pantalla.
         «pronto»: todavía no se puede conectar. */
      tipos: [
        { id: 'contador', icono: 'calculator', t: 'Su contador', d: 'Cada mes le llega la hoja con sus ventas, sus compras y sus asientos.',
          sale: 'Ventas, compras y asientos del mes. No salen los datos de sus clientes ni el stock.', detalle: true },
        { id: 'hojas', icono: 'sheet', t: 'Hojas de cálculo', d: 'Una descarga programada: la hoja le llega sola, lista para abrir.',
          sale: 'Las hojas que usted elija, a su correo.', detalle: true },
        { id: 'banco', icono: 'landmark', t: 'Su banco', d: 'Leer el estado de cuenta para cuadrar sus cobros sin escribir nada.',
          sale: 'No sale nada: Coddvisor solo leería los movimientos de su cuenta.', pronto: true },
        { id: 'otro-sistema', icono: 'plug', t: 'Otro sistema', d: 'Para que otro programa lea o escriba en su negocio, o se entere de lo que pasa.',
          sale: 'Lo que permita cada llave y lo que diga cada aviso.', detalle: true }
      ],
      // Lo que recibe el contador cada mes, y qué día sale
      hojasContador: [
        { id: 'ventas', t: 'Ventas', d: 'Cada comprobante del mes' },
        { id: 'compras', t: 'Compras', d: 'Cada compra con su comprobante' },
        { id: 'asientos', t: 'Asientos', d: 'El libro diario del mes' }
      ],
      diasEnvio: [1, 3, 5, 10],
      diaDeFabrica: 5,
      // Cada cuánto llega una descarga programada, y en qué días
      cada: [{ id: 'semana', t: 'Cada semana' }, { id: 'mes', t: 'Cada mes' }],
      diasSemana: [{ id: 1, t: 'lunes' }, { id: 2, t: 'martes' }, { id: 3, t: 'miércoles' }, { id: 4, t: 'jueves' }, { id: 5, t: 'viernes' }, { id: 6, t: 'sábado' }],
      // Qué puede hacer una llave de acceso
      alcances: [
        { id: 'lectura', t: 'Solo lectura', d: 'Lee ventas, productos, stock y clientes. No cambia nada.' },
        { id: 'escritura', t: 'Lectura y escritura', d: 'Además registra ventas y clientes, y mueve stock.' }
      ],
      // Cuántas llaves activas puede tener el negocio
      llavesMax: 5,
      // La llave que se muestra una sola vez. Es de ejemplo a todas luces: no abre nada
      llaveEjemplo: 'cdv_EJEMPLO_esta-llave-no-abre-nada_',
      // Los hechos que se le pueden avisar a otro sistema, y qué datos lleva cada uno
      hechos: [
        { id: 'venta', t: 'Se hace una venta', d: 'Las prendas, el total y la sede' },
        { id: 'cobro', t: 'Se registra un cobro', d: 'El monto y el medio de pago' },
        { id: 'stock', t: 'Cambia el stock de una prenda', d: 'La prenda, la talla, el color y cuánto queda' },
        { id: 'cliente', t: 'Se registra un cliente', d: 'Su nombre y su documento' },
        { id: 'caja', t: 'Cierra una caja', d: 'Lo contado y la diferencia' }
      ],
      // Cuántas veces se reintenta un aviso que no llegó, y cuántos envíos se ven
      reintentos: 3, verEnvios: 8,
      // Correo de ejemplo del contador. Es de ejemplo a todas luces y no nombra ningún servicio de correo
      correoEjemplo: 'su.contador@estudio.ejemplo',
      // Dirección de ejemplo que se sugiere al escribir
      direccionEjemplo: 'https://sistema.ejemplo/avisos'
    }
  });
  var A = D.automatizar, IN = D.integrar;

  /* ---------- Propuesta, se tomó de la referencia: avisos de pago en su celular ----------
     El celular del negocio, con una app de Coddvisor, lee el aviso que le llega cuando un cliente
     le paga por Yape o Plin, y se lo pasa al sistema. La caja ve «Llegó S/ 45.00 de Juan P.» sin
     que nadie mire el celular. Lo que se lee es del negocio, no del cliente, y el cliente paga
     como siempre. En la maqueta no se conecta nada: el aviso se simula. */
  Object.assign(D, {
    avisosCelular: {
      // Lo que la app lee del aviso, y lo que no lee nunca
      lee: 'Solo el monto, el nombre que muestra el aviso y la hora',
      nuncaLee: 'Nunca su clave ni el saldo de su cuenta',
      cliente: 'Su cliente paga como siempre: no tiene que hacer nada distinto.',
      // Los pagos que llegan al celular son los del lugar del dinero de este tipo (D.lugaresDinero)
      lugar: 'billetera',
      // Propuesta: un aviso cuadra con el cobro de la caja si es del mismo monto y llegó en estos minutos
      ventanaMin: 10,
      // Propuesta: desde cuántos minutos sin señal se dice que el celular no da señal
      sinSenalMin: 10,
      // Propuesta: desde cuántos minutos un pago que no se unió a ninguna venta sale en Inicio
      sinUnirMin: 30,
      // Propuesta: cuántos minutos antes y después del pago se buscan ventas para unirlo
      unirMin: 60,
      // El pago de prueba al conectar
      montoPrueba: 1,
      // El código de ejemplo para entrar a la app. Es de ejemplo a todas luces
      codigoEjemplo: 'KQ7 4M2',
      // Por qué un pago no es una venta. «escribe»: se cuenta con palabras
      motivosNoVenta: [
        { t: 'Un adelanto o una separación' },
        { t: 'Dinero de la casa o de la familia' },
        { t: 'Lo pagaron por error y se devolvió' },
        { t: 'Otro motivo', escribe: true }
      ],
      // Nombres de ejemplo de quien paga, como los muestra el aviso: el nombre y la inicial del apellido
      nombresEjemplo: ['Juan P.', 'Ana R.', 'Carlos M.', 'Rocío T.', 'Miguel S.', 'Elena V.'],
      // Montos de ejemplo para simular un pago desde la pantalla
      montosEjemplo: [35, 45, 59.9, 89.9, 120],
      // El horario de tienda, si el negocio no dice el suyo (asistencia.js lo pone en D.atencionSedes)
      horario: { de: '09:00', a: '20:00' },
      // Con la regla «Cerrar la venta sola», cuánto se ve «Llegó» antes de cerrarla
      cierreMs: 1200,
      // El pago de prueba al conectar queda en la lista con este motivo: no es una venta
      motivoPrueba: 'El pago de prueba al conectar',
      // En la maqueta, «Simular que no hay señal» la corta desde hace estos minutos
      sinSenalEjemploMin: 25,
      // La tarjeta en Integraciones, la pantalla «integracion-celular», la caja y el aviso de Inicio están listos.
      // Con «false» se apagan todos sin tocar el resto de Integraciones
      listo: true
    }
  });
  var YP = D.avisosCelular;
  if (YP.listo) IN.tipos.push({ id: 'celular', icono: 'smartphone', t: 'Avisos de pago en su celular', propuesto: true, detalle: true,
    d: 'Cuando un cliente le paga por Yape o Plin, la caja lo sabe al instante: el celular del negocio le pasa el aviso.' });
  // Propuesta: reglas que se tomaron de la referencia
  (function (grupo, items) {
    var g = D.reglas.find(function (x) { return x.grupo === grupo; });
    if (!g) { g = { grupo: grupo, items: [] }; D.reglas.push(g); }
    items.forEach(function (it) { if (!g.items.some(function (y) { return y.id === it.id; })) g.items.push(it); });
  })('Cobros', [{ id: 'cerrar-con-aviso', t: 'Cerrar la venta sola cuando llega el pago exacto',
    d: 'Con el celular del negocio conectado en Integraciones, la caja cierra la venta apenas llega el aviso de Yape o Plin por el monto exacto.',
    tipo: 'si-no', fabrica: false, propuesto: true, funcion: 'integraciones' }]);
  // Si los datos se guardaron antes de que existiera esta regla, se suma con su valor de fábrica, como al sembrar.
  // Así «Deshacer» en Ajustes siempre encuentra el valor de antes.
  document.addEventListener('DOMContentLoaded', function () {
    var E = C.E;
    if (!E || !E.reglas || E.reglas['cerrar-con-aviso']) return;
    E.reglas['cerrar-con-aviso'] = { valor: C.reglaDef('cerrar-con-aviso').fabrica, desde: C.dia(-400, '09:00'), quien: 'fabrica' };
    C.guardar();
  });

  /* ======================== Permisos ========================
     Lo cambia quien tiene el permiso «ajustes». Las automatizaciones se pueden ver sin él,
     como el resto de Ajustes; las integraciones no: dicen qué datos salen del negocio. */
  ['au-pausar', 'au-reanudar', 'au-prender', 'au-armar', 'au-armar-guardar', 'au-quitar', 'au-probar', 'au-correr', 'au-prueba',
    'au-reintentar', 'au-visto', 'au-fabrica', 'au-paso', 'au-salida', 'au-salida-guardar', 'au-baja-quitar', 'au-baja-poner', 'au-ver-listo', 'au-enviar-listo', 'au-poner-dato',
    'in-desconectar', 'in-enviar-ahora', 'in-banco-avisar', 'in-llave-nueva', 'in-llave-crear', 'in-llave-deshacer', 'in-llave-revocar',
    'in-aviso-nuevo', 'in-aviso-guardar', 'in-aviso-pausar', 'in-aviso-quitar', 'in-reenviar', 'in-probar-aviso'
  ].forEach(function (a) { D.permisosAcciones[a] = 'ajustes'; });
  // Avisos de pago en su celular: conectarlo es del dueño; los pagos de hoy los revisa también quien confirma cobros
  ['yp-conectar', 'yp-conectar-ok', 'yp-desconectar'].forEach(function (a) { D.permisosAcciones[a] = 'ajustes'; });
  ['yp-unir', 'yp-unir-ok', 'yp-no-venta', 'yp-no-venta-ok', 'yp-volver', 'yp-simular-pago', 'yp-simular-senal'].forEach(function (a) { D.permisosAcciones[a] = { alguno: ['ajustes', 'confirmar-cobro'] }; });
  Object.assign(D.permisosRutas, {
    'integraciones': { pide: 'ajustes', titulo: 'Integraciones', activo: 'ajustes', texto: 'Aquí se decide qué datos salen del negocio.', boton: ['ajustes', 'Volver a Ajustes'] },
    // Va antes que «integracion-»: gana la primera que calza
    'integracion-celular': { pide: { alguno: ['ajustes', 'confirmar-cobro'] }, titulo: 'Avisos de pago en su celular', activo: 'ajustes', texto: 'Aquí se ven los pagos por Yape y Plin que llegaron al celular del negocio.', boton: ['inicio', 'Ir a Inicio'] },
    'integracion-': { pide: 'ajustes', titulo: 'Integraciones', activo: 'ajustes', texto: 'Aquí se decide qué datos salen del negocio.', boton: ['ajustes', 'Volver a Ajustes'] }
  });
  function puedeCambiar() { return C.yoPuedo('ajustes'); }
  function soloVer() {
    return puedeCambiar() ? '' : '<p class="aviso info">' + C.ic('lock', 'ic-16') + '<span>Solo quien es dueño del negocio cambia esto. Usted puede verlo.</span></p>';
  }
  // Un enlace a otra pantalla sale solo si esa pantalla existe y su módulo está prendido
  function abre(ruta) { return C.existeRuta(ruta) && !C.moduloApagado(ruta) && !(C.rutaSinPlan && C.rutaSinPlan(ruta)) && !C.rutaSinPermiso(ruta); }
  function enlace(ruta, texto) { return abre(ruta) ? '<a class="enlace chico" href="#' + e(ruta) + '">' + e(texto) + '</a>' : ''; }
  function repintar() {
    var c = document.getElementById('contenido'), y = c ? c.scrollTop : 0;
    C.resolver();
    c = document.getElementById('contenido'); if (c) c.scrollTop = y;
  }

  /* ======================== El estado de las automatizaciones ======================== */
  function S() {
    var E = C.E;
    if (!E.automatizar || E.automatizar.v !== VERSION) { E.automatizar = sembrar(); C.guardar(); }
    return E.automatizar;
  }
  function sembrar() {
    var R = {};
    D.recetasAuto.forEach(function (r) { R[r.id] = { on: !!r.prendida, datos: C.copia(r.fabrica) }; });
    var n = 0;
    function corrida(de, dia, hora, items, que) {
      return { id: 'c' + (++n), de: de, fecha: C.dia(dia, hora), tipo: 'auto', que: que || '',
        items: items.map(function (x) { return { a: x[0], situacion: x[1] || 'enviado', motivo: x[2] || '' }; }) };
    }
    var dos = [['persona:rq'], ['persona:jq']], conDif = cierresConDiferencia()[0];
    return {
      v: VERSION, pausa: null, salida: A.salidaDeFabrica, recetas: R, siguiente: 2,
      // Una regla propia de ejemplo, armada por Jorge
      propias: [{ id: 'p1', cuando: 'venta-anulada', si: 'monto', valor: 100, entonces: 'avisar', a: 'duenos', por: 'whatsapp', on: true, creado: C.dia(-12, '18:40'), quien: 'jq', estado: 'activo' }],
      // Lo que hicieron estos días. Lo de hoy trae un mensaje que no salió y una sede sin a quién avisar
      corridas: [
        corrida('cobro', 0, '09:00', [['cliente:luis'], ['cliente:ayni', 'fallo', 'WhatsApp no respondió a tiempo']]),
        corrida('separacion', 0, '09:00', [['cliente:milagros']]),
        corrida('poco-stock', 0, '08:00', [['persona:dr'], ['sede:oli', 'falta', 'no tiene encargado']]),
        corrida('resumen', -1, '20:35', dos, 'El resumen de ayer'),
        corrida('caja', -1, '20:12', dos, conDif ? queCaja(conDif) : 'Una caja cerró con diferencia'),
        corrida('poco-stock', -1, '08:00', [['persona:dr'], ['sede:oli', 'falta', 'no tiene encargado']]),
        corrida('resumen', -2, '20:30', dos, 'El resumen del día'),
        corrida('p1', -2, '16:42', dos, 'Se anuló una venta de ' + C.soles(189) + ' en ' + D.sedes[0].nombre),
        corrida('poco-stock', -2, '08:00', [['persona:dr'], ['sede:oli', 'falta', 'no tiene encargado']]),
        corrida('resumen', -3, '20:28', dos, 'El resumen del día'),
        corrida('cobro', -4, '09:00', [['cliente:juana']]),
        corrida('resumen', -4, '20:41', dos, 'El resumen del día')
      ],
      /* Clientes que pidieron que no les escriban. Cada cliente guarda lo que pidió y cuándo:
         se anexa, nunca se borra, y manda lo último («baja»: si no quiere mensajes) */
      bajas: { ramirez: [{ fecha: C.dia(-9, '11:20'), origen: 'Respondió BAJA a un recordatorio', baja: true }] },
      cumples: C.copia(D.cumpleanosEjemplo),
      cambios: [
        { fecha: C.dia(-12, '18:40'), quien: 'jq', texto: 'Armó una propia: cuando se anule una venta', icono: 'plus' },
        { fecha: C.dia(-40, '10:05'), quien: 'rq', texto: 'Prendió «Recordar un cobro»', icono: 'hand-coins' }
      ]
    };
  }
  function foto() { return C.copia({ automatizar: C.E.automatizar, recordatorios: C.E.recordatorios || {} }); }
  function volver(f) { var E = C.E; Object.keys(f).forEach(function (k) { E[k] = C.copia(f[k]); }); C.guardar(); C.cerrarTodo(); repintar(); }
  function listo(texto, f, icono) {
    C.guardar(); C.cerrarTodo(); repintar();
    C.aviso(texto, { icono: icono || 'circle-check', boton: 'Deshacer', fn: function () { volver(f); } });
  }
  function anotar(texto, icono) { S().cambios.unshift({ fecha: C.ahora(), quien: C.E.sesion.persona, texto: texto, icono: icono || 'pencil' }); }

  function receta(id) { return D.recetasAuto.find(function (r) { return r.id === id; }); }
  function propia(id) { return S().propias.find(function (p) { return p.id === id && p.estado !== 'eliminado'; }); }
  function propias() { return S().propias.filter(function (p) { return p.estado !== 'eliminado'; }); }
  function destino(id) { return D.destinosAuto.find(function (d) { return d.id === id; }); }
  function deLista(lista, id) { return lista.find(function (x) { return String(x.id) === String(id); }) || lista[0]; }
  function horaTexto(hhmm) { return C.hora(C.dia(0, hhmm)); }
  function activos() { return C.E.equipo.filter(function (m) { return m.situacion === 'activa' && !!C.persona(m.id) && C.persona(m.id).id === m.id; }); }
  function dias(n) { return C.cuenta(n, 'día', 'días'); }
  // «Gamarra, Los Olivos y Surco»
  function enLista(ns) { return ns.length > 1 ? ns.slice(0, -1).join(', ') + ' y ' + ns[ns.length - 1] : ns[0] || ''; }
  // Las sedes que se quedan sin a quién avisar, en una frase
  function sinEncargado(sedes, html) {
    var ns = sedes.map(function (s) { return html ? e(C.sede(s).nombre) : C.sede(s).nombre; });
    return enLista(ns) + (ns.length > 1 ? ' no tienen encargado' : ' no tiene encargado');
  }

  /* A quién llega un aviso al equipo. Devuelve las personas y las sedes que se quedan sin nadie. */
  function aTexto(a) {
    if (!a) return 'a alguien';
    if (a.indexOf('persona:') === 0) return 'a ' + C.persona(a.slice(8)).corto;
    return (destino(a) || { t: 'a alguien' }).t;
  }
  function quienes(a) {
    if (!a) return [];
    if (a.indexOf('persona:') === 0) return activos().filter(function (m) { return m.id === a.slice(8); });
    var d = destino(a);
    return d ? activos().filter(function (m) { return C.puede(m.rol, d.permiso); }) : [];
  }
  function reparto(datos) {
    var d = destino(datos.a), sal = { personas: [], faltan: [] };
    if (!d || !d.porSede) { sal.personas = quienes(datos.a).map(function (m) { return { id: m.id, sede: null }; }); return sal; }
    D.sedes.forEach(function (s) {
      var de = quienes(datos.a).filter(function (m) { return m.sedes !== 'todas' && m.sedes.indexOf(s.id) >= 0; });
      if (!de.length && datos.respaldo) de = quienes(datos.respaldo);
      if (!de.length) sal.faltan.push(s.id);
      de.forEach(function (m) { sal.personas.push({ id: m.id, sede: s.id }); });
    });
    return sal;
  }
  // Las opciones de «a quién»: los grupos y cada persona activa del equipo
  function opcionesA(sel, sinPorSede, conNadie) {
    var ops = D.destinosAuto.filter(function (d) { return !sinPorSede || !d.porSede; }).map(function (d) { return [d.id, d.nombre]; })
      .concat(activos().map(function (m) { return ['persona:' + m.id, C.persona(m.id).nombre]; }));
    if (conNadie) ops.unshift(['', 'Nadie']);
    return ops.map(function (o) { return '<option value="' + e(o[0]) + '"' + (o[0] === (sel || '') ? ' selected' : '') + '>' + e(o[1]) + '</option>'; }).join('');
  }

  /* Desde dónde salen los mensajes a un cliente: el WhatsApp del negocio */
  function numeroNegocio() { return (C.E.negocioDatos || {}).telefono || ''; }
  function salida() { return deLista(A.salidas, S().salida); }
  function aceptaNovedades(id) { var p = ((C.E.permisosMensajes || {})[id] || []); return !!p.length && !!p[p.length - 1].acepta; }
  // Si un cliente pidió que no le escriban: manda lo último que pidió
  function bajaDe(id) { var l = S().bajas[id]; return l && l.length ? l[l.length - 1] : null; }
  function enBaja(id) { var b = bajaDe(id); return !!(b && b.baja); }
  function enBajaTodos() { return Object.keys(S().bajas).filter(enBaja); }
  function anotarBaja(id, baja) {
    var s = S();
    (s.bajas[id] = s.bajas[id] || []).push({ fecha: C.ahora(), origen: 'Lo anotó ' + C.persona(C.E.sesion.persona).corto, quien: C.E.sesion.persona, baja: baja });
  }
  // A una persona se la saluda por su nombre; a una empresa (tiene RUC y no DNI), por su nombre entero
  function nombreCorto(id) { var c = C.cliente(id); return c.ruc && !c.dni ? String(c.nombre) : String(c.nombre).split(' ')[0]; }
  function hoyEs(md) { var d = new Date(C.HOY); return !!md && md[0] === d.getMonth() + 1 && md[1] === d.getDate(); }
  // El cumpleaños vive en la ficha del cliente (clientes.js, C.cumpleDe da «MM-DD»): se lee ahí. Sin ella, el de ejemplo de aquí
  function cumpleMD(id) { if (!C.cumpleDe) return S().cumples[id]; var v = C.cumpleDe(id); return v ? [+v.slice(0, 2), +v.slice(3, 5)] : null; }
  function conCumple() { return C.cumpleDe ? C.clientes().map(function (c) { return c.id; }).filter(function (id) { return !!C.cumpleDe(id); }) : Object.keys(S().cumples); }
  function valeVence() { var n = (C.reglaDef('vale-vigencia') && C.regla('vale-vigencia')) || A.valeDias; return C.dia(+n || A.valeDias, '23:59'); }

  /* ======================== Lo que haría cada receta ahora ========================
     Cada lector mira los datos de hoy y dice a quién le tocaría, con qué dato y con qué mensaje. */
  function plantilla(def, datos) {
    if (!def.mensaje) return datos.mensaje || '';
    if (def.mensaje.deAjustes) return ((C.E.plantillas || {})[def.mensaje.deAjustes]) || '';
    if (def.mensaje.deTienda) return (D.plantillasTienda && D.plantillasTienda[def.mensaje.deTienda]) || def.mensaje.fabrica;
    return '';
  }
  function debe(cliente, cuales) {
    return cuales.filter(function (v) { return v.cliente === cliente; }).reduce(function (a, v) { return a + C.porCobrar(v); }, 0);
  }
  function porAcabarse(sede) {
    var poco = [], cero = 0;
    (C.E.productos || []).forEach(function (p) {
      if (p.estado && p.estado !== 'activo') return;
      C.variantes(p).forEach(function (v) {
        var q = C.stockVar(p, v.clave, sede);
        if (q === 0) cero++;
        else if (q <= D.pocoStock) poco.push({ t: p.nombre + (C.etiquetaVariante(p, v.clave) ? ', ' + C.etiquetaVariante(p, v.clave) : ''), q: q });
      });
    });
    poco.sort(function (a, b) { return a.q - b.q; });
    return { poco: poco, cero: cero };
  }
  function textoPoco(sede) {
    var x = porAcabarse(sede), s = sede ? C.sede(sede).nombre : 'Todo el negocio';
    return s + ': ' + C.cuenta(x.poco.length, 'talla o color está por acabarse', 'tallas y colores están por acabarse') +
      (x.cero ? ' y ' + C.cuenta(x.cero, 'ya no tiene stock', 'ya no tienen stock') : '') + '.' +
      (x.poco.length ? ' Lo que menos queda: ' + x.poco.slice(0, 3).map(function (p) { return p.t + ' (' + p.q + ')'; }).join('; ') + '.' : '');
  }
  function ventasDe(dia) { return (C.E.ventas || []).filter(function (v) { return !v.anulada && C.diasHasta(v.fecha) === dia; }); }
  function textoResumen(dia) {
    var vs = ventasDe(dia), total = vs.reduce(function (a, v) { return a + C.totalVenta(v); }, 0);
    var porSede = D.sedes.map(function (s) { return s.nombre + ': ' + C.soles(vs.filter(function (v) { return v.sede === s.id; }).reduce(function (a, v) { return a + C.totalVenta(v); }, 0)); });
    return 'Resumen de ' + (dia === 0 ? 'hoy' : dia === -1 ? 'ayer' : 'el ' + C.fecha(C.dia(dia))) + '. Vendió ' + C.soles(total) + ' en ' + C.cuenta(vs.length, 'venta', 'ventas') + '. ' +
      porSede.join('. ') + '. Le deben ' + C.soles(C.leDeben().monto) + '.';
  }
  function cierresConDiferencia() {
    var tol = +C.regla('tolerancia') || 0, cs = ((C.E.dinero || {}).cierres || []);
    return cs.filter(function (c) { return Math.abs(c.contado - c.esperado) > tol; }).sort(function (a, b) { return b.fecha - a.fecha; });
  }
  function queCaja(c) {
    var dif = Math.round((c.contado - c.esperado) * 100) / 100;
    return 'La ' + C.lugar(c.caja).nombre + ' cerró con ' + C.soles(Math.abs(dif)) + (dif < 0 ? ' menos' : ' de más');
  }
  function textoCaja(c) {
    return queCaja(c) + ' de lo esperado. La contó ' + C.persona(c.quien).corto +
      ' a las ' + C.hora(c.fecha) + '.' + (c.nota ? ' Nota: ' + c.nota + '.' : '');
  }
  function alEquipo(datos, textoDe) {
    var r = reparto(datos), its = [];
    r.personas.forEach(function (p) { its.push({ a: 'persona:' + p.id, sede: p.sede, situacion: 'enviado', texto: textoDe(p.sede) }); });
    r.faltan.forEach(function (s) { its.push({ a: 'sede:' + s, situacion: 'falta', motivo: 'no tiene encargado' }); });
    return its;
  }
  function alCliente(def, cliente, dato, vars) {
    var s = S(), it = { a: 'cliente:' + cliente, dato: dato, situacion: s.salida === 'listos' ? 'listo' : 'enviado' };
    it.texto = C.llenarPlantilla(plantilla(def, s.recetas[def.id].datos), Object.assign({ cliente: nombreCorto(cliente), negocio: C.negocio().nombre }, vars));
    if (enBaja(cliente)) { it.situacion = 'omitido'; it.motivo = 'pidió que no le escriban'; }
    else if (def.novedad && !aceptaNovedades(cliente)) { it.situacion = 'omitido'; it.motivo = 'no aceptó recibir novedades'; }
    else if (!C.cliente(cliente).celular) { it.situacion = 'falta'; it.motivo = 'no tiene celular en su ficha'; }
    return it;
  }
  var LECTORES = {
    'cobro': function (def, d) {
      var todas = C.leDeben().ventas, ins = A.insistir, vistos = {};
      return todas.filter(function (v) {
        if (!v.vence || v.cliente === 'publico' || vistos[v.cliente]) return false;
        var n = C.diasHasta(v.vence), toca = n === d.dias;
        for (var k = 1; d.insistir && !toca && k <= ins.veces; k++) toca = n === -ins.dias * k;
        if (toca) vistos[v.cliente] = 1;
        return toca;
      }).map(function (v) {
        return alCliente(def, v.cliente, 'Debe ' + C.soles(debe(v.cliente, todas)) + ', ' + C.cuando(v.vence, 'vence', 'venció'),
          { monto: C.soles(debe(v.cliente, todas)), fecha: C.fecha(v.fecha) });
      });
    },
    'separacion': function (def, d) {
      var T = C.tienda ? C.tienda() : null;
      return ((T && T.separaciones) || []).filter(function (s) { return s.situacion === 'vigente' && C.diasHasta(s.vence) === d.dias; }).map(function (s) {
        var falta = Math.max(0, (C.totalLineas ? C.totalLineas(s.lineas) : 0) - (s.pagos || []).reduce(function (a, x) { return a + x.monto; }, 0));
        return alCliente(def, s.cliente, 'Separación ' + s.id + ', ' + C.cuando(s.vence, 'vence', 'venció'),
          { sede: C.sede(s.sede).nombre, fecha: C.fecha(s.vence), monto: C.soles(falta) });
      });
    },
    'cumple': function (def, d) {
      return conCumple().filter(function (id) { return hoyEs(cumpleMD(id)); }).map(function (id) {
        return alCliente(def, id, 'Cumple años hoy. Vale de ' + C.soles(d.monto), { monto: C.soles(d.monto), vence: C.fecha(valeVence()) });
      });
    },
    'poco-stock': function (def, d) {
      return alEquipo(d, textoPoco).filter(function (it) { return it.situacion !== 'enviado' || porAcabarse(it.sede).poco.length > 0; });
    },
    'resumen': function (def, d) { return alEquipo(d, function () { return textoResumen(0); }); },
    'caja': function (def, d) {
      var hoy = cierresConDiferencia().filter(function (c) { return C.diasHasta(c.fecha) === 0; });
      return hoy.length ? alEquipo(d, function () { return textoCaja(hoy[0]); }) : [];
    },
    'vencimiento': function () { return []; }
  };
  // Un mensaje de muestra cuando hoy no le toca a nadie: así se ve cómo llega
  function muestra(def, d) {
    if (def.id === 'cobro') return C.llenarPlantilla(plantilla(def, d), { cliente: 'Carmen', negocio: C.negocio().nombre, monto: C.soles(120), fecha: C.fecha(C.dia(-12)) });
    if (def.id === 'separacion') return C.llenarPlantilla(plantilla(def, d), { cliente: 'Carmen', negocio: C.negocio().nombre, sede: D.sedes[0].nombre, fecha: C.fecha(C.dia(d.dias)), monto: C.soles(60) });
    if (def.id === 'cumple') return C.llenarPlantilla(d.mensaje || '', { cliente: 'Carmen', negocio: C.negocio().nombre, monto: C.soles(d.monto), vence: C.fecha(valeVence()) });
    if (def.id === 'poco-stock') return textoPoco(D.sedes[0].id);
    if (def.id === 'resumen') return textoResumen(-1);
    if (def.id === 'caja') { var c = cierresConDiferencia()[0]; return c ? textoCaja(c) : 'La Caja de ' + D.sedes[0].nombre + ' cerró con ' + C.soles(5) + ' menos de lo esperado.'; }
    return 'En ' + dias(d.dias) + ' vence el contrato de alquiler del local de ' + D.sedes[0].nombre + '.';
  }
  function candidatos(def, datos) { try { return (LECTORES[def.id] || function () { return []; })(def, datos); } catch (err) { return []; } }

  /* Lo que le falta a una receta para poder correr: una frase, o nada */
  function faltaDato(def, datos) {
    if (def.campos.indexOf('a') >= 0) {
      var r = reparto(datos);
      if (r.faltan.length) return sinEncargado(r.faltan) + ': diga a quién avisar.';
      if (!r.personas.length) return 'Nadie del equipo recibe este aviso: elija a quién avisar.';
    }
    if (def.id === 'cumple' && !conCumple().length) return 'Ningún cliente tiene anotado su cumpleaños.';
    if (def.grupo === 'clientes' && S().salida === 'solo' && !numeroNegocio()) return 'Falta el celular de su negocio para que salgan los mensajes.';
    return '';
  }

  /* ======================== Las frases ======================== */
  function partes(def, datos) {
    return {
      dias: datos.dias != null ? dias(datos.dias) : '',
      hora: datos.hora ? horaTexto(datos.hora) : '',
      a: datos.a ? aTexto(datos.a) : '',
      monto: datos.monto != null ? C.soles(datos.monto) : ''
    };
  }
  function frase(def, datos, html) {
    var p = partes(def, datos);
    return (html ? e(def.frase) : def.frase).replace(/\{(\w+)\}/g, function (x, k) { return html ? '<b>' + e(p[k]) + '</b>' : p[k]; });
  }
  function partesPropia(p) {
    var cu = deLista(D.autoCuando, p.cuando), si = deLista(D.autoSi, p.si), en = deLista(D.autoEntonces, p.entonces);
    var valor = si.pide === 'monto' ? C.soles(+p.valor || 0) : si.pide === 'pct' ? (+p.valor || 0) + '%' : si.pide === 'sede' ? C.sede(p.valor).nombre : '';
    return { cuando: cu.t, si: si.frase, valor: valor, entonces: en.frase, a: aTexto(p.a), avisa: en.pide === 'a' };
  }
  function frasePropia(p, html) {
    var x = partesPropia(p), b = function (t) { return html ? '<b>' + e(t) + '</b>' : t; }, t = function (s) { return html ? e(s) : s; };
    return 'Cuando ' + b(x.cuando) + ', ' + (x.si ? t(x.si).replace('{valor}', b(x.valor)) + ', ' : '') + t(x.entonces).replace('{a}', b(x.a)) + '.';
  }
  function nombrePropia(p) { var t = deLista(D.autoCuando, p.cuando).t; return 'Cuando ' + t; }

  /* ======================== Lo que hizo ======================== */
  function corridasDe(id) { return S().corridas.filter(function (c) { return c.de === id; }); }
  function quien(a, corto) {
    var t = a.split(':')[0], id = a.slice(t.length + 1);
    if (t === 'cliente') return C.cliente(id).nombre;
    if (t === 'sede') return C.sede(id).nombre;
    return corto ? C.persona(id).corto : C.persona(id).nombre;
  }
  function esCliente(a) { return a.indexOf('cliente:') === 0; }
  function veNombres(def) { return !def || !def.pide || C.yoPuedo(def.pide); }
  function nombres(items, def) {
    var cli = items.length && esCliente(items[0].a);
    if (cli && (!veNombres(def) || items.length > 2)) return C.cuenta(items.length, 'cliente', 'clientes');
    if (!cli && items.length > 3) return C.cuenta(items.length, 'persona', 'personas');
    var ns = items.map(function (i) { return quien(i.a, !cli); });
    return ns.length > 1 ? ns.slice(0, -1).join(', ') + ' y ' + ns[ns.length - 1] : ns[0];
  }
  function de(items, situacion) { return items.filter(function (i) { return i.situacion === situacion; }); }
  // «Hoy avisó a 2 clientes»: una corrida dicha en una frase
  function punto(t) { return /[.!?]$/.test(t) ? t : t + '.'; }
  function loQueHizo(c, def, sinDia) {
    var ok = de(c.items, 'enviado'), li = de(c.items, 'listo'), t = [];
    if (ok.length) t.push('avisó a ' + nombres(ok, def));
    if (li.length) t.push('dejó ' + C.cuenta(li.length, 'mensaje listo', 'mensajes listos') + ' para enviar');
    if (!t.length) t.push('no avisó a nadie');
    var dia = C.diaCorto(c.fecha), que = t.join(' y ') + (c.tipo === 'manual' ? ', a mano' : '');
    return sinDia ? que.charAt(0).toUpperCase() + que.slice(1) : (/^\d/.test(dia) ? 'El ' + dia : dia) + ' ' + que;
  }
  function pendientes() {
    var sal = [];
    S().corridas.forEach(function (c) { c.items.forEach(function (it, i) { if ((it.situacion === 'fallo' || it.situacion === 'listo') && !it.visto) sal.push({ c: c, it: it, i: i }); }); });
    return sal;
  }
  function nombreDe(id) { var d = receta(id), p = !d && S().propias.find(function (x) { return x.id === id; }); return d ? d.t : p ? nombrePropia(p) : ''; }
  function prendidas() {
    var s = S();
    return D.recetasAuto.filter(function (r) { return s.recetas[r.id].on; }).length + propias().filter(function (p) { return p.on; }).length;
  }
  function deLaSemana() {
    var desde = C.dia(-A.semana, '00:00'), cli = 0, eq = 0, mal = 0;
    S().corridas.forEach(function (c) {
      if (c.fecha < desde) return;
      c.items.forEach(function (it) {
        if (it.situacion === 'enviado') { if (esCliente(it.a)) cli++; else eq++; }
        if (it.situacion === 'fallo' && !it.visto) mal++;
      });
    });
    return { clientes: cli, equipo: eq, fallos: mal };
  }
  function delMes() {
    var d = new Date(C.HOY), n = 0;
    S().corridas.forEach(function (c) {
      var f = new Date(c.fecha);
      if (f.getMonth() === d.getMonth() && f.getFullYear() === d.getFullYear()) n += c.items.filter(function (it) { return esCliente(it.a) && it.situacion === 'enviado'; }).length;
    });
    return n;
  }

  /* ======================== Para otros módulos ======================== */
  // Si un cliente pidió que no le escriban, y el pie que cierra todo mensaje automático
  C.clientePidioBaja = function (id) { return enBaja(id); };
  C.pieBajaMensaje = function () { return A.pieBaja; };
  /* Inicio: una tarea que no salió, una que necesita un dato o mensajes listos por enviar.
     Lo ve quien puede arreglarlo. */
  C.avisosAutomatizaciones = function () {
    if (!puedeCambiar()) return [];
    var sal = [];
    if (C.tieneFuncion('integraciones')) {
      var caidos = I().envios.filter(porReenviar);
      if (caidos.length) sal.push({ id: 'in-envio', tono: 'error', icono: 'plug', ruta: 'integracion-otro-sistema', boton: 'Revisar',
        titulo: C.cuenta(caidos.length, 'aviso a otro sistema no llegó', 'avisos a otro sistema no llegaron'),
        texto: (caidos.length === 1 ? 'Puede reenviarlo' : 'Puede reenviarlos') + ' desde Integraciones, Otro sistema.' });
    }
    if (!C.tieneFuncion('automatizaciones')) return sal;
    var s = S(), pe = pendientes(), propios = [];
    var mal = pe.filter(function (p) { return p.it.situacion === 'fallo'; }), li = pe.filter(function (p) { return p.it.situacion === 'listo'; });
    // A quién no le llegó: el nombre del cliente sale solo si la persona puede verlo (RNF-PRI-05)
    var aQuien = function (p) { return !esCliente(p.it.a) || veNombres(receta(p.c.de)) ? quien(p.it.a) : 'un cliente'; };
    if (mal.length) propios.push({ id: 'auto-fallo', tono: 'error', icono: 'alert', ruta: 'automatizaciones', boton: 'Revisar',
      titulo: mal.length === 1 ? 'Un mensaje automático no salió' : mal.length + ' mensajes automáticos no salieron',
      texto: mal.length === 1 ? punto(nombreDe(mal[0].c.de) + ': no le llegó a ' + aQuien(mal[0])) : 'Puede reintentarlos desde Automatizaciones.' });
    if (!s.pausa) D.recetasAuto.forEach(function (def) {
      var f = s.recetas[def.id].on ? faltaDato(def, s.recetas[def.id].datos) : '';
      if (f) propios.push({ id: 'auto-dato-' + def.id, tono: 'aviso', icono: def.icono, ruta: 'automatizacion-' + def.id, boton: 'Completar', titulo: '«' + def.t + '» necesita un dato', texto: f });
    });
    if (li.length) propios.push({ id: 'auto-listos', tono: '', icono: 'message', ruta: 'automatizaciones', boton: 'Ver',
      titulo: C.cuenta(li.length, 'mensaje listo', 'mensajes listos') + ' para enviar', texto: 'Las automatizaciones los dejaron escritos. Usted los envía con un toque.' });
    return propios.concat(sal);
  };

  /* ======================== Piezas de pantalla ======================== */
  function fila(ic, tono, titulo, texto, fin, cls) {
    return '<div class="fila-ajuste' + (cls ? ' ' + cls : '') + '"><span class="tarea__ico' + (tono ? ' tono-' + tono : '') + '">' + C.ic(ic) + '</span><span class="fila-ajuste__texto">' +
      (titulo ? '<b>' + titulo + '</b>' : '') + (texto || '') + '</span>' + (fin ? '<span class="fila-ajuste__fin">' + fin + '</span>' : '') + '</div>';
  }
  function globo(texto, conPie) {
    return '<div class="globo-msg">' + e(texto) + (conPie ? '<span class="au-pie-msg">' + e(A.pieBaja) + '</span>' : '') + '</div>';
  }
  function radios(raiz, alElegir) {
    raiz.addEventListener('click', function (ev) {
      var b = ev.target.closest('[role="radio"]');
      if (!b || b.disabled) return;
      Array.prototype.forEach.call(b.parentNode.querySelectorAll('[role="radio"]'), function (x) { x.setAttribute('aria-checked', String(x === b)); });
      if (alElegir) alElegir(b);
    });
  }
  function error(raiz, id, txt) {
    var c = raiz.querySelector('#' + id), m = raiz.querySelector('#' + id + '-msg');
    if (c) c.setAttribute('aria-invalid', String(!!txt));
    if (m) m.innerHTML = txt ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>' + e(txt) + '</span></p>' : '';
    return !!txt;
  }
  // Cómo está una receta, en una línea: lo último que hizo, si le falta un dato o si está apagada
  function estadoDe(id, on, def, datos) {
    var s = S();
    if (!on) return '<span class="suave chico">Apagada</span>';
    if (s.pausa) return '<span class="suave chico">En pausa</span>';
    if (def && faltaDato(def, datos)) return '<span class="estado aviso">' + C.ic('alert') + '<span>Necesita un dato</span></span>';
    var u = corridasDe(id)[0];
    if (!u) return '<span class="suave chico">Todavía no le ha tocado</span>';
    var mal = de(u.items, 'fallo').filter(function (i) { return !i.visto; }).length;
    return '<span class="medio chico">' + e(loQueHizo(u, def)) + (mal ? '. <span class="au-mal">' + C.cuenta(mal, 'no salió', 'no salieron') + '</span>' : '') + '</span>';
  }
  function filaAuto(id, icono, titulo, fraseH, on, estado, puede) {
    return '<div class="fila-ajuste fila-interruptor au-fila' + (on ? '' : ' au-fila--apagada') + '"><span class="tarea__ico">' + C.ic(icono) + '</span>' +
      '<span class="fila-ajuste__texto">' + (titulo ? '<b>' + e(titulo) + '</b><span class="medio chico au-frase">' + fraseH + '</span>' : '<span class="au-frase">' + fraseH + '</span>') + estado +
      '<a class="enlace chico" href="#automatizacion-' + e(id) + '">' + (puede ? 'Ver y cambiar' : 'Ver lo que hizo') + '</a></span>' +
      '<span class="fila-ajuste__fin"><label class="interruptor"><input type="checkbox" data-cambio="au-prender" data-id="' + e(id) + '"' + (on ? ' checked' : '') + (puede ? '' : ' disabled') +
      ' aria-label="' + e(titulo || 'Prendida') + '"><span class="pista"></span></label></span></div>';
  }
  function deDonde() {
    var s = salida(), n = numeroNegocio();
    return s.id === 'solo'
      ? 'Salen solos del WhatsApp de su negocio' + (n ? ', <span class="nw">' + e(n) + '</span>' : '') + '.'
      : 'Quedan listos y usted los envía desde su celular.';
  }
  function avisoPausa() {
    var p = S().pausa;
    return p ? '<div class="aviso aviso-fila">' + C.ic('pause', 'ic-16') + '<span><b>Todo está en pausa</b> desde ' + e(C.diaHora(p.desde).toLowerCase()) + ', por ' + e(C.persona(p.quien).corto) +
      '. Nada sale hasta que las reanude. Lo que estaba prendido sigue prendido.</span><button class="btn btn-2" data-accion="au-reanudar">' + C.ic('play') + 'Reanudar</button></div>' : '';
  }

  /* ======================== Automatizaciones: el catálogo ========================
     Propuesta: no está en las olas 0 a 4. Arriba, cuántas hay prendidas y qué hicieron esta
     semana. Después, lo que hay que revisar, las recetas listas por a quién le escriben,
     las que armó el negocio y los últimos cambios. */
  C.ruta('automatizaciones', function () {
    var s = S(), puede = puedeCambiar(), n = prendidas(), w = deLaSemana(), pe = pendientes(), total = w.clientes + w.equipo;
    var resumen = s.pausa ? '<b>Todo está en pausa.</b> Tiene ' + C.cuenta(n, 'prendida', 'prendidas') + ' que no corren hasta que las reanude.'
      : '<b>' + (n ? C.cuenta(n, 'prendida', 'prendidas') : 'Ninguna prendida') + '.</b> ' +
        (total ? 'Esta semana ' + (total === 1 ? 'mandó 1 aviso' : 'mandaron ' + total + ' avisos') + ': ' + w.clientes + ' a sus clientes y ' + w.equipo + ' a su equipo.' : 'Esta semana todavía no mandaron nada.') +
        (w.fallos ? ' <span class="au-mal">' + C.cuenta(w.fallos, 'no salió', 'no salieron') + '.</span>' : '');

    // Lo que no puede esperar: lo que no salió, lo que quedó listo para enviar y lo que necesita un dato
    var revisar = pe.map(function (p) {
      var def = receta(p.c.de), a = !esCliente(p.it.a) || veNombres(def) ? quien(p.it.a) : 'un cliente', cual = ' data-c="' + e(p.c.id) + '" data-i="' + p.i + '"';
      if (p.it.situacion === 'listo') return fila('message', '', 'Mensaje listo para ' + e(a), '<span class="suave chico">' + e(nombreDe(p.c.de)) + ', ' + e(C.diaHora(p.c.fecha).toLowerCase()) + '</span>',
        '<button class="btn btn-2" data-accion="au-ver-listo"' + cual + '>' + C.ic('whatsapp') + 'Ver y enviar</button>');
      return fila('alert', 'error', 'No le llegó a ' + e(a), '<span class="suave chico">' + e(nombreDe(p.c.de)) + ', ' + e(C.diaHora(p.c.fecha).toLowerCase()) + '. ' + e(punto(p.it.motivo)) + '</span>',
        '<button class="btn btn-2" data-accion="au-reintentar"' + cual + '>' + C.ic('refresh') + 'Reintentar</button><button class="enlace chico" data-accion="au-visto"' + cual + '>Ya lo vi</button>');
    }).concat(s.pausa ? [] : D.recetasAuto.filter(function (def) { return s.recetas[def.id].on && faltaDato(def, s.recetas[def.id].datos); }).map(function (def) {
      return fila(def.icono, 'aviso', '«' + e(def.t) + '» necesita un dato', '<span class="suave chico">' + e(faltaDato(def, s.recetas[def.id].datos)) + '</span>',
        puede ? '<a class="btn btn-2" href="#automatizacion-' + e(def.id) + '">Completar</a>' : '');
    }));

    var grupos = D.gruposAuto.map(function (g) {
      var filas = D.recetasAuto.filter(function (r) { return r.grupo === g.id; }).map(function (def) {
        var r = s.recetas[def.id];
        return filaAuto(def.id, def.icono, def.t, frase(def, r.datos, true), r.on, estadoDe(def.id, r.on, def, r.datos), puede);
      }).join('');
      var bajada = g.id === 'clientes'
        ? '<p class="medio chico au-bajada">' + deDonde() + ' Cada mensaje dice cómo dejar de recibirlos. <button class="enlace chico" data-accion="au-salida">Cambiar</button></p>'
        : '<p class="medio chico au-bajada">Le llegan a cada persona y además quedan en su Inicio. No salen del negocio.</p>';
      return '<section class="bloque"><div class="au-cab"><h2>' + e(g.t) + '</h2>' + bajada + '</div><div class="tarjeta-plana lista-simple">' + filas + '</div></section>';
    }).join('');

    var mias = propias();
    var suyas = '<section class="bloque"><div class="bloque__enc"><h2>Las suyas</h2>' +
      (mias.length ? '<button class="btn btn-2" data-accion="au-armar">' + C.ic('plus') + 'Armar otra</button>' : '') + '</div>' +
      (mias.length ? '<div class="tarjeta-plana lista-simple">' + mias.map(function (p) {
        return filaAuto(p.id, deLista(D.autoCuando, p.cuando).icono, '', frasePropia(p, true), p.on, estadoDe(p.id, p.on), puede);
      }).join('') + '</div>'
        : '<div class="tarjeta-plana">' + C.vacio({ icono: 'sliders', titulo: 'Todavía no armó ninguna', texto: 'Diga cuándo, con qué condición y qué quiere que pase. Se escribe como una frase.',
          boton: '<button class="btn btn-2" data-accion="au-armar">' + C.ic('plus') + 'Armar una propia</button>' }) + '</div>') + '</section>';

    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Automatizaciones',
        acciones: (s.pausa || !n ? '' : '<button class="btn btn-2" data-accion="au-pausar">' + C.ic('pause') + 'Pausar todas</button>') +
          '<button class="btn btn-principal" data-accion="au-armar">' + C.ic('plus') + 'Armar una propia</button>',
        bajada: 'Tareas que Coddvisor hace solo, para que usted no tenga que acordarse.' }) + soloVer() + avisoPausa() +
      '<p class="au-resumen">' + resumen + '</p>' +
      (revisar.length ? '<section class="bloque"><h2>Por revisar</h2><div class="tarjeta-plana lista-simple">' + revisar.join('') + '</div></section>' : '') +
      grupos + suyas +
      (s.cambios.length ? '<section class="bloque"><h2>Últimos cambios</h2><div class="tarjeta-plana lista-simple">' + s.cambios.slice(0, A.verCambios).map(function (h) {
        return fila(h.icono || 'pencil', '', e(h.texto), '<span class="suave chico">' + e(C.persona(h.quien).nombre) + ', ' + e(C.diaHora(h.fecha).toLowerCase()) + '</span>');
      }).join('') + '</div></section>' : '') +
      '</div>';
    C.pantalla({ titulo: 'Automatizaciones', activo: 'ajustes', html: html });
  });

  /* ======================== Una automatización ========================
     Propuesta: no está en las olas 0 a 4. Sus datos (cuántos días antes, a qué hora, a quién,
     el mensaje con su vista previa), si está prendida, lo que hizo y si algo falló. */
  function campoHTML(def, c, d, ver) {
    var id = 'au-' + c, rot = (def.rotulos || {})[c], msg = '<div class="campo__msg" id="' + id + '-msg" aria-live="polite"></div>';
    if (c === 'dias') return '<div class="campo"><label for="' + id + '">Cuántos días antes</label><div class="numero-paso">' +
      '<button type="button" class="btn-ico" data-accion="au-paso" data-paso="-1" aria-label="Un día menos">' + C.ic('minus') + '</button>' +
      '<input class="control mono" id="' + id + '" inputmode="numeric" value="' + e(d.dias) + '"' + ver + '>' +
      '<button type="button" class="btn-ico" data-accion="au-paso" data-paso="1" aria-label="Un día más">' + C.ic('plus') + '</button>' +
      '<span class="medio">' + e(rot || 'días antes') + '</span></div>' + msg + '</div>';
    if (c === 'hora') return '<div class="campo"><label for="' + id + '">A qué hora</label><select class="control control-auto au-corto" id="' + id + '"' + ver + '>' +
      A.horas.concat(A.horas.indexOf(d.hora) < 0 ? [d.hora] : []).sort().map(function (h) { return '<option value="' + h + '"' + (h === d.hora ? ' selected' : '') + '>' + e(horaTexto(h)) + '</option>'; }).join('') +
      '</select>' + (def.grupo === 'clientes' ? '<p class="campo__nota">A un cliente solo se le escribe entre las ' + e(horaTexto(A.horario.desde)) + ' y las ' + e(horaTexto(A.horario.hasta)) +
        (A.horario.sinDomingo ? ', y nunca en domingo' : '') + '.' + PROPUESTA + '</p>' : '') + '</div>';
    if (c === 'a') return '<div class="campo"><label for="' + id + '">A quién le avisa</label><select class="control" id="' + id + '"' + ver + '>' + opcionesA(d.a) + '</select>' + msg + '</div>';
    if (c === 'respaldo') return '<div class="campo" id="au-respaldo-caja"' + ((destino(d.a) || {}).porSede ? '' : ' hidden') + '><label for="' + id + '">Si una sede no tiene encargado, avisar a</label>' +
      '<select class="control" id="' + id + '"' + ver + '>' + opcionesA(d.respaldo, true, true) + '</select></div>';
    if (c === 'por') return '<div class="campo"><label for="' + id + '">Por dónde le llega</label><select class="control control-auto au-corto" id="' + id + '"' + ver + '>' +
      A.canalesEquipo.map(function (x) { return '<option value="' + x.id + '"' + (x.id === d.por ? ' selected' : '') + '>' + e(x.t.charAt(0).toUpperCase() + x.t.slice(1)) + '</option>'; }).join('') +
      '</select><p class="campo__nota">Además queda en su Inicio.</p></div>';
    if (c === 'insistir') return '<div class="campo"><div class="casilla-fila">' + C.casilla('id="' + id + '"' + (d.insistir ? ' checked' : '') + ver, 'Insistir si no paga') +
      '<label for="' + id + '">Si no paga, recordárselo otra vez a los ' + dias(A.insistir.dias) + ' de vencida, hasta ' + C.cuenta(A.insistir.veces, 'vez', 'veces') + '</label></div>' +
      '<p class="campo__nota">' + PROPUESTA + '</p></div>';
    if (c === 'monto') return '<div class="campo"><label for="' + id + '">De cuánto es el vale, en soles</label><input class="control control-auto au-corto mono" id="' + id + '" inputmode="decimal" value="' + e(d.monto) + '"' + ver + '>' +
      '<p class="campo__nota">Vale ' + dias(C.diasHasta(valeVence())) + ' desde que se regala. Solo le llega a quien aceptó recibir novedades.' + PROPUESTA + '</p>' + msg + '</div>';
    if (c === 'mensaje') return '<div class="campo"><label for="' + id + '">El mensaje</label><textarea class="control" id="' + id + '" rows="4" maxlength="' + A.largoMensaje + '"' + ver + '>' + e(d.mensaje) + '</textarea>' + msg +
      '<div class="chips" role="group" aria-label="Poner un dato"><span class="suave chico">Poner:</span>' + (def.variables || []).map(function (v) {
        return '<button type="button" class="chip" data-accion="au-poner-dato" data-dato="' + v[0] + '"' + ver + '>' + e(v[1]) + '</button>';
      }).join('') + '</div></div>';
    return '';
  }
  function leerForm(def, raiz, base) {
    var d = C.copia(base);
    def.campos.forEach(function (c) {
      var el = raiz.querySelector('#au-' + c);
      if (!el) return;
      if (c === 'dias') d.dias = parseInt(el.value, 10);
      else if (c === 'monto') d.monto = C.aNumero ? C.aNumero(el.value) : parseFloat(String(el.value).replace(',', '.'));
      else if (c === 'insistir') d.insistir = el.checked;
      else if (c === 'mensaje') d.mensaje = el.value.trim();
      else d[c] = el.value;
    });
    return d;
  }
  function vistaMensaje(def, d) {
    var cli = def.grupo === 'clientes';
    var nota = !cli ? ''
      : def.mensaje && (def.mensaje.deAjustes || def.mensaje.deTienda)
        ? 'Es el mismo mensaje que usted manda a mano desde ' + e(def.mensaje.donde) + '. ' + (def.mensaje.deAjustes ? enlace(def.mensaje.ruta, 'Cambiar el mensaje') : '')
        : '';
    return '<div class="campo"><span class="campo__rotulo">' + (cli ? 'Así lo lee Carmen' : 'Así le llega') + '</span><div id="au-vista">' + globo(muestra(def, d), cli) + '</div>' +
      (nota ? '<p class="campo__nota">' + nota + '</p>' : '') + '</div>';
  }
  function listaCorridas(id, def) {
    var cs = corridasDe(id).slice(0, A.verCorridas), puede = puedeCambiar();
    if (!cs.length) return '<div class="vacio-lineas">' + C.ic('clock') + '<span>Todavía no le ha tocado. Cuando corra, aquí verá a quién avisó.</span></div>';
    return '<div class="lista-simple">' + cs.map(function (c) {
      var mal = c.items.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) { return x.it.situacion !== 'enviado' && x.it.situacion !== 'listo'; });
      var ve = veNombres(def);
      return '<div class="fila-ajuste au-corrida"><span class="fila-ajuste__texto"><b>' + e(loQueHizo(c, def, true)) + '</b>' +
        '<span class="suave chico">' + e(C.diaHora(c.fecha)) + (c.que ? '. ' + e(c.que) : '') + '</span>' +
        mal.map(function (x) {
          var a = !esCliente(x.it.a) || ve ? quien(x.it.a) : 'un cliente';
          var t = x.it.situacion === 'fallo' ? 'No le llegó a ' + a + ': ' + x.it.motivo
            : x.it.situacion === 'falta' ? 'No avisó en ' + a + ': ' + x.it.motivo
            : 'No se le escribió a ' + a + ': ' + x.it.motivo;
          return '<span class="chico ' + (x.it.situacion === 'fallo' && !x.it.visto ? 'au-mal' : 'medio') + '">' + e(punto(t)) +
            (x.it.situacion === 'fallo' && !x.it.visto && puede ? ' <button class="enlace chico" data-accion="au-reintentar" data-c="' + e(c.id) + '" data-i="' + x.i + '">Reintentar</button>' : '') + '</span>';
        }).join('') + '</span></div>';
    }).join('') + '</div>';
  }
  function hechosSalida(def, d) {
    var li = function (k, v) { return '<li><span class="suave">' + k + '</span><span>' + v + '</span></li>'; };
    if (def.grupo === 'clientes') {
      var nb = enBajaTodos().length;
      return '<ul class="hechos">' +
        li('Sale de', S().salida === 'solo' ? 'El WhatsApp de su negocio' + (numeroNegocio() ? ', <span class="nw">' + e(numeroNegocio()) + '</span>' : '') : 'El celular de quien lo envía, con un toque') +
        li('Le llega a', 'El celular de la ficha del cliente') +
        li('No le llega a', 'Quien pidió que no le escriban' + (nb ? ' (' + C.cuenta(nb, 'cliente', 'clientes') + ')' : '') + (def.novedad ? ', ni quien no aceptó recibir novedades' : '')) +
        li('Termina con', '«' + e(A.pieBaja) + '»') + '</ul>' +
        '<button class="enlace chico" data-accion="au-salida">Cambiar desde dónde salen</button>';
    }
    var r = reparto(d);
    return '<ul class="hechos">' +
      li('Le llega a', r.personas.length ? r.personas.map(function (p) { return e(C.persona(p.id).nombre) + (p.sede ? ', ' + e(C.sede(p.sede).nombre) : ''); }).join('<br>') : 'Nadie todavía') +
      (r.faltan.length ? li('Sin avisar', '<span class="au-mal">' + sinEncargado(r.faltan, true) + '</span>') : '') +
      li('Por', e(deLista(A.canalesEquipo, d.por).t.replace('por ', '')) + ', y queda en su Inicio') +
      li('Sale del negocio', 'No') + '</ul>';
  }
  function pintarReceta(def) {
    var s = S(), r = s.recetas[def.id], puede = puedeCambiar(), ver = puede ? '' : ' disabled', f = !s.pausa && r.on ? faltaDato(def, r.datos) : '';
    var fuentes = (def.fuentes || (def.fuente ? [def.fuente] : [])).map(function (x) { return enlace(x.ruta, x.t); }).filter(Boolean);
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['automatizaciones', 'Automatizaciones'], titulo: def.t,
        acciones: '<button class="btn btn-2" data-accion="au-probar" data-id="' + e(def.id) + '">' + C.ic('play') + 'Probar ahora</button>',
        bajada: '<span id="au-frase">' + frase(def, r.datos, true) + '</span>' }) + soloVer() + avisoPausa() +
      (f ? '<p class="aviso">' + C.ic('alert', 'ic-16') + '<span><b>Necesita un dato.</b> ' + e(f) + '</span></p>' : '') +
      '<div class="dos-col"><div class="bloque">' +
        '<form class="tarjeta form-datos" id="au-form" novalidate>' +
          '<div class="fila-ajuste fila-interruptor au-prendida"><span class="fila-ajuste__texto"><b>' + (r.on ? 'Prendida' : 'Apagada') + '</b><span class="suave chico">' +
            (r.on ? (def.disparo === 'hora' ? 'Corre cada día a las ' + e(horaTexto(r.datos.hora)) + '.' : 'Corre apenas pasa.') : 'No hace nada hasta que la prenda.') + '</span></span>' +
            '<span class="fila-ajuste__fin"><label class="interruptor"><input type="checkbox" data-cambio="au-prender" data-id="' + e(def.id) + '"' + (r.on ? ' checked' : '') + ver + ' aria-label="Prendida"><span class="pista"></span></label></span></div>' +
          def.campos.map(function (c) { return campoHTML(def, c, r.datos, ver); }).join('') +
          vistaMensaje(def, r.datos) +
          (fuentes.length ? '<p class="au-enlaces">' + fuentes.join('') + '</p>' : '') +
          (puede ? '<div class="botones"><button type="button" class="btn btn-2" data-accion="au-fabrica" data-id="' + e(def.id) + '">Volver a como venía</button><button class="btn btn-principal" type="submit">Guardar cambios</button></div>' : '') +
        '</form></div>' +
        '<aside class="bloque au-lado">' +
          '<section class="tarjeta bloque"><h2>Lo que hizo</h2>' + listaCorridas(def.id, def) + '</section>' +
          '<section class="tarjeta bloque"><h2>' + (def.grupo === 'clientes' ? 'Desde dónde sale' : 'A quién le llega') + '</h2>' + hechosSalida(def, r.datos) + '</section>' +
        '</aside></div></div>';
    C.pantalla({
      titulo: def.t, activo: 'ajustes', html: html,
      alMontar: function (raiz) {
        var form = raiz.querySelector('#au-form');
        function vivo() {
          var d = leerForm(def, form, r.datos);
          if (isNaN(d.dias)) d.dias = r.datos.dias;
          if (isNaN(d.monto)) d.monto = r.datos.monto;
          raiz.querySelector('#au-frase').innerHTML = frase(def, d, true);
          raiz.querySelector('#au-vista').innerHTML = globo(muestra(def, d), def.grupo === 'clientes');
          var caja = raiz.querySelector('#au-respaldo-caja');
          if (caja) caja.hidden = !(destino(d.a) || {}).porSede;
        }
        form.addEventListener('input', vivo);
        form.addEventListener('change', vivo);
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          if (!puedeCambiar()) return;
          var d = leerForm(def, form, r.datos), mal = false;
          if (def.campos.indexOf('dias') >= 0) mal = error(form, 'au-dias', isNaN(d.dias) || d.dias < A.diasMin || d.dias > A.diasMax ? 'Escriba un número de ' + A.diasMin + ' a ' + A.diasMax + '.' : '') || mal;
          if (def.campos.indexOf('monto') >= 0) mal = error(form, 'au-monto', !(d.monto > 0) ? 'Escriba de cuánto es el vale.' : '') || mal;
          if (def.campos.indexOf('mensaje') >= 0) mal = error(form, 'au-mensaje', !d.mensaje ? 'Escriba el mensaje.' : '') || mal;
          if (mal) { var p = form.querySelector('[aria-invalid="true"]'); if (p) p.focus(); return; }
          if (JSON.stringify(d) === JSON.stringify(r.datos)) { C.aviso('No cambió nada.', { icono: 'info' }); return; }
          var fo = foto();
          r.datos = d;
          anotar('Cambió «' + def.t + '»', def.icono);
          var fa = r.on ? faltaDato(def, d) : '';
          listo(fa ? 'Guardado. Todavía le falta un dato: ' + fa : 'Guardado. ' + frase(def, d), fo, def.icono);
        });
      }
    });
  }
  function pintarPropia(p) {
    var puede = puedeCambiar(), ver = puede ? '' : ' disabled';
    var x = partesPropia(p), may = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
    var li = function (k, v) { return '<li><span class="suave">' + k + '</span><span>' + v + '</span></li>'; };
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['automatizaciones', 'Automatizaciones'], titulo: 'Una de las suyas',
        acciones: '<button class="btn btn-2" data-accion="au-quitar" data-id="' + e(p.id) + '">' + C.ic('x') + 'Quitar</button>' +
          '<button class="btn btn-principal" data-accion="au-armar" data-id="' + e(p.id) + '">' + C.ic('pencil') + 'Cambiar</button>',
        bajada: frasePropia(p, true) }) + soloVer() + avisoPausa() +
      '<div class="dos-col"><div class="bloque"><div class="tarjeta bloque">' +
        '<div class="fila-ajuste fila-interruptor au-prendida"><span class="fila-ajuste__texto"><b>' + (p.on ? 'Prendida' : 'Apagada') + '</b><span class="suave chico">' +
          (p.on ? 'Corre apenas pasa.' : 'No hace nada hasta que la prenda.') + '</span></span>' +
          '<span class="fila-ajuste__fin"><label class="interruptor"><input type="checkbox" data-cambio="au-prender" data-id="' + e(p.id) + '"' + (p.on ? ' checked' : '') + ver + ' aria-label="Prendida"><span class="pista"></span></label></span></div>' +
        '<ul class="hechos">' + li('Cuando', e(may(x.cuando))) + li('Si', e(x.si ? may(x.si.replace(/^si /, '').replace('{valor}', x.valor)) : 'Siempre')) +
          li('Entonces', e(may(x.entonces.replace('{a}', x.a))) + (x.avisa ? ', ' + e(deLista(A.canalesEquipo, p.por).t) : '')) +
          li('La armó', e(C.persona(p.quien).nombre) + ', ' + e(C.diaHora(p.creado).toLowerCase())) + '</ul>' +
      '</div></div><aside class="bloque au-lado"><section class="tarjeta bloque"><h2>Lo que hizo</h2>' + listaCorridas(p.id) + '</section></aside></div></div>';
    C.pantalla({ titulo: 'Una de las suyas', activo: 'ajustes', html: html });
  }
  C.ruta(/^automatizacion-(.+)$/, function (id) {
    var def = receta(id), p = def ? null : propia(id);
    S();
    if (def) return pintarReceta(def);
    if (p) return pintarPropia(p);
    C.pantalla({ titulo: 'Automatizaciones', activo: 'ajustes', html: '<div class="pagina">' + C.encabezado({ volver: ['automatizaciones', 'Automatizaciones'], titulo: 'Automatizaciones' }) +
      '<div class="tarjeta-plana">' + C.vacio({ icono: 'search', titulo: 'Esa automatización ya no está', texto: 'Puede que la hayan quitado.',
        boton: '<a class="btn btn-2" href="#automatizaciones">Ver todas</a>' }) + '</div></div>' });
  });

  /* ======================== «Armar una propia» ========================
     Tres selectores y una frase completa que se va escribiendo. Nada de diagramas. */
  function armar(p) {
    var nueva = !p, b = p ? C.copia(p) : { cuando: D.autoCuando[0].id, si: 'siempre', valor: '', entonces: 'avisar', a: 'duenos', por: A.canalesEquipo[0].id };
    function opciones(lista, sel) { return lista.map(function (x) { return '<option value="' + e(x.id) + '"' + (String(x.id) === String(sel) ? ' selected' : '') + '>' + e(x.t.charAt(0).toUpperCase() + x.t.slice(1)) + '</option>'; }).join(''); }
    function sis(cuando) { return D.autoSi.filter(function (x) { return !x.solo || x.solo.indexOf(cuando) >= 0; }); }
    function cajaValor(si, valor) {
      if (si.pide === 'monto') return '<label class="oculto" for="ar-valor">Monto en soles</label><div class="control-pct"><span>S/</span><input class="control mono" id="ar-valor" inputmode="decimal" value="' + e(valor || si.fabrica) + '"></div>';
      if (si.pide === 'pct') return '<label class="oculto" for="ar-valor">Porcentaje</label><div class="control-pct"><input class="control mono" id="ar-valor" inputmode="numeric" value="' + e(valor || si.fabrica) + '"><span>%</span></div>';
      if (si.pide === 'sede') return '<label class="oculto" for="ar-valor">Sede</label><select class="control" id="ar-valor">' + D.sedes.map(function (s) { return '<option value="' + s.id + '"' + (s.id === valor ? ' selected' : '') + '>' + e(s.nombre) + '</option>'; }).join('') + '</select>';
      return '';
    }
    var el = C.panel({
      titulo: nueva ? 'Armar una propia' : 'Cambiar su automatización',
      html: '<div class="form-datos">' +
        '<div class="campo"><label for="ar-cuando">Cuando</label><select class="control" id="ar-cuando" data-foco>' + opciones(D.autoCuando, b.cuando) + '</select></div>' +
        '<div class="campo"><label for="ar-si">Si</label><select class="control" id="ar-si">' + opciones(sis(b.cuando), b.si) + '</select><div id="ar-valor-caja">' + cajaValor(deLista(D.autoSi, b.si), b.valor) + '</div>' +
          '<div class="campo__msg" id="ar-valor-msg" aria-live="polite"></div></div>' +
        '<div class="campo"><label for="ar-entonces">Entonces</label><select class="control" id="ar-entonces">' + opciones(D.autoEntonces, b.entonces) + '</select>' +
          '<div class="form-par" id="ar-a-caja"><div class="campo"><label for="ar-a">A quién</label><select class="control" id="ar-a">' + opcionesA(b.a, true) + '</select></div>' +
          '<div class="campo"><label for="ar-por">Por dónde</label><select class="control" id="ar-por">' + opciones(A.canalesEquipo, b.por) + '</select></div></div></div>' +
        '<div class="campo"><span class="campo__rotulo">Así queda</span><p class="au-asi" id="ar-frase" aria-live="polite"></p></div>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Avisa a su equipo, no a sus clientes. Para escribirle a un cliente use las recetas listas.</span></p></div>',
      pie: '<button class="btn btn-principal btn-ancho" data-accion="au-armar-guardar">' + (nueva ? 'Guardar y prender' : 'Guardar cambios') + '</button>'
    });
    function leer() {
      var v = el.querySelector('#ar-valor');
      return { cuando: el.querySelector('#ar-cuando').value, si: el.querySelector('#ar-si').value, valor: v ? v.value : '', entonces: el.querySelector('#ar-entonces').value,
        a: el.querySelector('#ar-a').value, por: el.querySelector('#ar-por').value };
    }
    function pintar() {
      var x = leer(), si = deLista(D.autoSi, x.si);
      if (si.pide === 'monto' || si.pide === 'pct') x.valor = parseFloat(String(x.valor).replace(',', '.')) || 0;
      el.querySelector('#ar-frase').innerHTML = frasePropia(x, true);
      el.querySelector('#ar-a-caja').hidden = deLista(D.autoEntonces, x.entonces).pide !== 'a';
    }
    el.addEventListener('change', function (ev) {
      if (ev.target.id === 'ar-cuando') {
        var antes = el.querySelector('#ar-si').value, ops = sis(ev.target.value);
        el.querySelector('#ar-si').innerHTML = opciones(ops, ops.some(function (o) { return o.id === antes; }) ? antes : 'siempre');
      }
      if (ev.target.id === 'ar-cuando' || ev.target.id === 'ar-si') {
        var si = deLista(D.autoSi, el.querySelector('#ar-si').value);
        el.querySelector('#ar-valor-caja').innerHTML = cajaValor(si, '');
        error(el, 'ar-valor', '');
      }
      pintar();
    });
    el.addEventListener('input', pintar);
    el._leer = leer; el._id = p ? p.id : null;
    pintar();
  }

  /* ======================== Probar ahora ======================== */
  // A quién ya le tocó hoy: el mismo día no se repite
  function yaHoy(id) {
    var ya = {};
    corridasDe(id).filter(function (c) { return C.diasHasta(c.fecha) === 0; }).forEach(function (c) {
      c.items.forEach(function (it) { if (it.situacion === 'enviado' || it.situacion === 'listo') ya[it.a] = 1; });
    });
    return ya;
  }
  function probar(def) {
    var s = S(), d = s.recetas[def.id].datos, ya = yaHoy(def.id), ve = veNombres(def);
    var its = candidatos(def, d).map(function (it) { if ((it.situacion === 'enviado' || it.situacion === 'listo') && ya[it.a]) it.situacion = 'ya'; return it; });
    var salen = its.filter(function (i) { return i.situacion === 'enviado' || i.situacion === 'listo'; });
    // Si la lista dice cuánto debe cada cliente, queda anotado quién lo vio (RNF-PRI-05)
    if (def.consulta && ve && C.anotarConsulta && its.some(function (i) { return esCliente(i.a); })) C.anotarConsulta(def.consulta, null, 'Automatizaciones');
    var etiquetas = { enviado: ['ok', 'Le llega'], listo: ['', 'Queda listo'], ya: ['', 'Ya se le avisó hoy'], omitido: ['', 'No se le escribe'], falta: ['aviso', 'Falta un dato'] };
    var lista = its.length ? '<div class="tarjeta-plana lista-simple">' + its.map(function (it) {
      var et = etiquetas[it.situacion] || etiquetas.enviado, cli = esCliente(it.a);
      return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(cli && !ve ? 'Un cliente' : quien(it.a)) + (it.sede ? ', ' + e(C.sede(it.sede).nombre) : '') + '</b>' +
        '<span class="suave chico">' + e(it.situacion === 'omitido' || it.situacion === 'falta' ? it.motivo.charAt(0).toUpperCase() + it.motivo.slice(1) : cli && !ve ? '' : it.dato || '') + '</span></span>' +
        '<span class="fila-ajuste__fin"><span class="etiqueta ' + et[0] + '">' + et[1] + '</span></span></div>';
    }).join('') + '</div>'
      : '<div class="tarjeta-plana"><div class="vacio-lineas">' + C.ic('circle-check') + '<span>' + e(def.nada.replace('{dias}', dias(d.dias || 0))) + '</span></div></div>';
    var uno = salen[0] || its.filter(function (i) { return i.situacion === 'ya'; })[0];
    var texto = uno && uno.texto && (ve || !esCliente(uno.a)) ? uno.texto : muestra(def, d);
    var corre = def.disparo === 'hora' && salen.length && !s.pausa;
    C.panel({
      titulo: 'Probar ahora',
      html: '<p class="medio">' + frase(def, d, true) + '</p>' +
        '<div class="campo"><span class="campo__rotulo">' + (def.disparo === 'hora' ? 'Si corriera ahora, le tocaría a' : 'Hoy le tocaría a') + '</span>' + lista + '</div>' +
        // Si hoy no le llega a nadie, el mensaje se muestra de ejemplo
        '<div class="campo"><span class="campo__rotulo">' + (uno ? 'Así le llega' : 'Así se ve el mensaje') + '</span>' + globo(texto, def.grupo === 'clientes') + '</div>' +
        (s.pausa ? '<p class="aviso">' + C.ic('pause', 'ic-16') + '<span>Todo está en pausa: no corre hasta que las reanude.</span></p>' : '') +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>En la maqueta no se manda nada de verdad: queda anotado.</span></p>',
      pie: '<div class="botones au-pie"><button class="btn btn-2" data-accion="au-prueba" data-id="' + e(def.id) + '">' + C.ic('send') + 'Enviarme una prueba</button>' +
        (corre ? '<button class="btn btn-principal" data-accion="au-correr" data-id="' + e(def.id) + '">' + C.ic('play') + 'Correr ahora</button>' : '') + '</div>'
    });
  }

  /* ======================== Desde dónde salen los mensajes a los clientes ======================== */
  function panelSalida() {
    var s = S(), bajas = enBajaTodos(), mes = delMes();
    var li = function (k, v) { return '<li><span class="suave">' + k + '</span><span>' + v + '</span></li>'; };
    var sinBaja = C.clientes().filter(function (c) { return c.id !== 'publico' && !enBaja(c.id); });
    C.panel({
      titulo: 'Mensajes a sus clientes',
      html: '<div class="campo"><span class="campo__rotulo" id="sa-rot">Cómo salen</span><div class="opciones opciones-lista au-salidas" role="radiogroup" aria-labelledby="sa-rot" id="sa-ops">' + A.salidas.map(function (x) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (x.id === s.salida) + '" data-id="' + x.id + '">' + C.ic(x.icono) +
            '<span class="opcion__texto"><b>' + e(x.t) + '</b><span>' + e(x.d) + '</span></span>' + (x.propuesta ? PROPUESTA : '') + '</button>';
        }).join('') + '</div></div>' +
        '<ul class="hechos">' +
          li('Salen de', numeroNegocio() ? 'El WhatsApp de su negocio, <span class="nw">' + e(numeroNegocio()) + '</span>' : 'El WhatsApp de su negocio') +
          li('Horario', 'De ' + e(horaTexto(A.horario.desde)) + ' a ' + e(horaTexto(A.horario.hasta)) + (A.horario.sinDomingo ? ', nunca en domingo' : '') + PROPUESTA) +
          li('Este mes', 'Van ' + mes + ' de ' + C.numero(A.cupoMes) + ' mensajes de su plan' + PROPUESTA) +
          li('Terminan con', '«' + e(A.pieBaja) + '»') + '</ul>' +
        '<div class="campo"><span class="campo__rotulo">Pidieron que no les escriban</span>' +
          (bajas.length ? '<div class="tarjeta-plana lista-simple">' + bajas.map(function (id) {
            return '<div class="fila-ajuste"><span class="fila-ajuste__texto"><b>' + e(C.cliente(id).nombre) + '</b><span class="suave chico">' + e(bajaDe(id).origen) + ', ' + e(C.diaCorto(bajaDe(id).fecha).toLowerCase()) + '</span></span>' +
              '<span class="fila-ajuste__fin"><button class="enlace chico" data-accion="au-baja-quitar" data-id="' + e(id) + '">Volver a escribirle</button></span></div>';
          }).join('') + '</div>' : '<p class="suave chico">Nadie lo ha pedido.</p>') +
          (sinBaja.length ? '<div class="au-linea"><label class="oculto" for="sa-cliente">Cliente</label><select class="control" id="sa-cliente">' + sinBaja.map(function (c) { return '<option value="' + e(c.id) + '">' + e(c.nombre) + '</option>'; }).join('') +
            '</select><button class="btn btn-2" data-accion="au-baja-poner">No escribirle más</button></div>' : '') +
          '<p class="campo__nota">A quien está en esta lista no le sale ningún mensaje automático. Para su comprobante sí se le puede escribir.</p></div>',
      pie: '<button class="btn btn-principal btn-ancho" data-accion="au-salida-guardar">Guardar</button>',
      alMontar: function (el) { radios(el); }
    });
  }
  function item(el) {
    var c = S().corridas.find(function (x) { return x.id === el.dataset.c; });
    return c ? { c: c, it: c.items[+el.dataset.i], def: receta(c.de) } : null;
  }

  /* ======================== Las acciones de las automatizaciones ======================== */
  Object.assign(C.acciones, {
    'au-pausar': function () {
      var f = foto(), s = S();
      s.pausa = { desde: C.ahora(), quien: C.E.sesion.persona };
      anotar('Pausó todas las automatizaciones', 'pause');
      listo('En pausa. Nada sale hasta que las reanude.', f, 'pause');
    },
    'au-reanudar': function () {
      var f = foto(), s = S();
      s.pausa = null;
      anotar('Reanudó las automatizaciones', 'play');
      listo('Reanudadas. Vuelven a correr como antes.', f, 'play');
    },
    'au-prender': function (el) {
      if (!puedeCambiar()) { el.checked = !el.checked; return; }
      var s = S(), id = el.dataset.id, def = receta(id), p = def ? null : propia(id), f = foto(), on = el.checked;
      if (def) s.recetas[id].on = on; else if (p) p.on = on; else return;
      anotar((on ? 'Prendió' : 'Apagó') + ' «' + nombreDe(id) + '»', def ? def.icono : deLista(D.autoCuando, p.cuando).icono);
      var fa = on && def ? faltaDato(def, s.recetas[id].datos) : '';
      listo(!on ? 'Apagada. Ya no hace nada hasta que la prenda.' : fa ? 'Prendida, pero le falta un dato: ' + fa : s.pausa ? 'Prendida. Corre cuando reanude las automatizaciones.' : 'Prendida.', f, on ? 'circle-check' : 'ban');
    },
    'au-paso': function (el) {
      var inp = document.getElementById('au-dias'), n = (parseInt(inp.value, 10) || 0) + (+el.dataset.paso);
      inp.value = Math.min(A.diasMax, Math.max(A.diasMin, n));
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    },
    'au-poner-dato': function (el) {
      var ta = document.getElementById('au-mensaje'), i = ta.selectionStart == null ? ta.value.length : ta.selectionStart, t = '{' + el.dataset.dato + '}';
      ta.value = ta.value.slice(0, i) + t + ta.value.slice(ta.selectionEnd == null ? i : ta.selectionEnd);
      ta.focus(); ta.setSelectionRange(i + t.length, i + t.length);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    },
    'au-fabrica': function (el) {
      var def = receta(el.dataset.id), r = S().recetas[def.id];
      if (JSON.stringify(r.datos) === JSON.stringify(def.fabrica)) { C.aviso('Ya está como venía.', { icono: 'info' }); return; }
      var f = foto();
      r.datos = C.copia(def.fabrica);
      anotar('Volvió «' + def.t + '» a como venía', 'undo');
      listo('Quedó como venía.', f, 'undo');
    },
    'au-probar': function (el) { probar(receta(el.dataset.id)); },
    'au-prueba': function (el) {
      var def = receta(el.dataset.id), yo = C.persona(C.E.sesion.persona);
      C.cerrarTodo();
      C.aviso('Le mandamos una prueba a ' + (def.grupo === 'clientes' ? 'su WhatsApp' : 'usted, ' + yo.corto) + '. En la maqueta no llega nada.', { icono: 'send' });
    },
    'au-correr': function (el) {
      var def = receta(el.dataset.id), s = S(), d = s.recetas[def.id].datos;
      if (s.pausa) { C.aviso('Todo está en pausa. Reanude las automatizaciones para correrla.', { icono: 'pause' }); return; }
      var ya = yaHoy(def.id), its = candidatos(def, d).filter(function (it) { return !ya[it.a]; });
      if (!its.some(function (it) { return it.situacion === 'enviado' || it.situacion === 'listo'; })) {
        C.cerrarTodo(); C.aviso('Hoy ya se les avisó. No se repite el mismo día.', { icono: 'info' }); return;
      }
      var f = foto(), c = { id: 'c' + Date.now(), de: def.id, fecha: C.ahora(), tipo: 'manual', que: '', items: its.map(function (it) {
        return { a: it.a, situacion: it.situacion, motivo: it.motivo || '', texto: it.texto || '', dato: it.dato || '' };
      }) };
      s.corridas.unshift(c);
      if (def.id === 'cobro') {
        C.E.recordatorios = C.E.recordatorios || {};
        c.items.forEach(function (it) { if (it.situacion === 'enviado') C.E.recordatorios[it.a.slice(8)] = c.fecha; });
      }
      listo(loQueHizo(c, def).replace(/^Hoy /, 'Corrió ahora: ') + '.', f, def.icono);
    },
    'au-reintentar': function (el) {
      var x = item(el);
      if (!x) return;
      var f = foto(), a = !esCliente(x.it.a) || veNombres(x.def) ? quien(x.it.a) : 'el cliente';
      x.it.situacion = S().salida === 'listos' ? 'listo' : 'enviado'; x.it.reintento = C.ahora(); x.it.motivo = '';
      listo(punto('Ahora sí salió: le llegó a ' + a), f, 'send');
    },
    'au-visto': function (el) {
      var x = item(el);
      if (!x) return;
      var f = foto();
      x.it.visto = true;
      listo('Listo, ya no sale en la lista. Queda anotado en lo que hizo.', f, 'check');
    },
    'au-ver-listo': function (el) {
      var x = item(el);
      if (!x) return;
      var def = x.def, cli = x.it.a.slice(8), d = S().recetas[def.id].datos;
      var texto = x.it.texto || C.llenarPlantilla(plantilla(def, d), { cliente: nombreCorto(cli), negocio: C.negocio().nombre, monto: C.soles(debe(cli, C.leDeben().ventas)), fecha: '' });
      if (def.consulta && veNombres(def) && C.anotarConsulta) C.anotarConsulta(def.consulta, cli, 'Automatizaciones');
      C.panel({
        titulo: 'Mensaje para ' + (veNombres(def) ? C.cliente(cli).nombre : 'un cliente'),
        html: '<div class="campo"><span class="campo__rotulo">' + e(def.t) + '</span>' + globo(texto, true) + '</div>' +
          '<p class="medio chico">Se abre WhatsApp en su celular con el mensaje listo. Usted lo envía.</p>',
        pie: '<button class="btn btn-principal btn-ancho" data-accion="au-enviar-listo" data-c="' + e(x.c.id) + '" data-i="' + e(el.dataset.i) + '">' + C.ic('whatsapp') + 'Abrir WhatsApp</button>'
      });
    },
    'au-enviar-listo': function (el) {
      var x = item(el);
      if (!x) return;
      var f = foto();
      x.it.situacion = 'enviado'; x.it.enviadoPor = C.E.sesion.persona;
      if (x.def && x.def.id === 'cobro') { C.E.recordatorios = C.E.recordatorios || {}; C.E.recordatorios[x.it.a.slice(8)] = C.ahora(); }
      listo('Listo. Anotamos que lo envió hoy a las ' + C.hora(C.ahora()) + '.', f, 'whatsapp');
    },
    'au-salida': function () { panelSalida(); },
    'au-salida-guardar': function () {
      var s = S(), b = document.querySelector('#sa-ops [aria-checked="true"]'), id = b ? b.dataset.id : s.salida;
      if (id === s.salida) { C.cerrarTodo(); return; }
      var f = foto();
      s.salida = id;
      anotar('Cambió cómo salen los mensajes a sus clientes: ' + deLista(A.salidas, id).t.toLowerCase(), 'whatsapp');
      listo(id === 'solo' ? 'Listo. Desde ahora salen solos del WhatsApp de su negocio.' : 'Listo. Desde ahora quedan escritos y usted los envía.', f, 'whatsapp');
    },
    'au-baja-quitar': function (el) {
      var f = foto(), id = el.dataset.id;
      // No se borra lo que pidió: queda anotado que se le vuelve a escribir, con quién y cuándo
      anotarBaja(id, false);
      anotar('Volvió a permitir mensajes a ' + C.cliente(id).nombre, 'user-plus');
      listo('Listo. A ' + C.cliente(id).nombre + ' le vuelven a salir los mensajes.', f, 'user-plus');
    },
    'au-baja-poner': function () {
      var sel = document.getElementById('sa-cliente');
      if (!sel || !sel.value) return;
      var f = foto(), id = sel.value;
      anotarBaja(id, true);
      anotar('Anotó que ' + C.cliente(id).nombre + ' no quiere mensajes', 'user-x');
      listo('Anotado. A ' + C.cliente(id).nombre + ' ya no le sale ningún mensaje automático.', f, 'user-x');
    },
    'au-armar': function (el) { armar(el.dataset.id ? propia(el.dataset.id) : null); },
    'au-armar-guardar': function () {
      var el = document.querySelector('.panel'), x = el._leer(), si = deLista(D.autoSi, x.si), s = S();
      if (si.pide === 'monto' || si.pide === 'pct') {
        x.valor = parseFloat(String(x.valor).replace(',', '.'));
        if (error(el, 'ar-valor', !(x.valor > 0) ? 'Escriba un número mayor que cero.' : si.pide === 'pct' && x.valor > 100 ? 'El porcentaje va de 1 a 100.' : '')) { el.querySelector('#ar-valor').focus(); return; }
      }
      if (!si.pide) x.valor = '';
      var f = foto(), p = el._id ? propia(el._id) : null;
      if (p) { Object.assign(p, x); anotar('Cambió una de las suyas: ' + nombrePropia(p).toLowerCase(), 'pencil'); }
      else {
        p = Object.assign({ id: 'p' + (s.siguiente++), on: true, creado: C.ahora(), quien: C.E.sesion.persona, estado: 'activo' }, x);
        s.propias.push(p);
        anotar('Armó una propia: ' + nombrePropia(p).toLowerCase(), 'plus');
      }
      listo((el._id ? 'Guardada. ' : 'Lista y prendida. ') + frasePropia(p), f, 'sliders');
    },
    'au-quitar': function (el) {
      var p = propia(el.dataset.id);
      if (!p) return;
      var f = foto();
      p.estado = 'eliminado'; p.on = false;
      anotar('Quitó una de las suyas: ' + nombrePropia(p).toLowerCase(), 'x');
      C.guardar(); C.cerrarTodo();
      C.ir('automatizaciones');
      C.aviso('La quitamos. Lo que hizo queda guardado.', { icono: 'x', boton: 'Deshacer', fn: function () { volver(f); } });
    }
  });

  /* ======================== El estado de las integraciones ======================== */
  function I() {
    var E = C.E;
    if (!E.integrar || E.integrar.v !== VERSION) { E.integrar = sembrarIn(); C.guardar(); }
    return E.integrar;
  }
  function sembrarIn() {
    return {
      v: VERSION, siguiente: 3,
      // Su contador: conectado hace dos meses, ya le llegaron dos hojas
      contador: { conectada: true, correo: IN.correoEjemplo, cada: 'mes', dia: IN.diaDeFabrica, diaSemana: 1, hora: '07:00', hojas: IN.hojasContador.map(function (h) { return h.id; }),
        desde: C.dia(-64, '11:30'), quien: 'rq',
        envios: [{ fecha: C.dia(-29, '07:00'), que: 'La hoja de ' + mesDe(C.dia(-29), -1) }, { fecha: C.dia(-60, '07:00'), que: 'La hoja de ' + mesDe(C.dia(-60), -1) }] },
      // Hojas de cálculo: todavía sin programar
      hojas: { conectada: false, correo: '', cada: 'semana', dia: 1, diaSemana: 1, hora: '07:00', hojas: ['ventas', 'stock'], envios: [] },
      banco: { avisar: false },
      // Llaves de acceso: una en uso y una revocada. De cada llave solo se guarda en qué termina
      llaves: [
        { id: 'k1', nombre: 'Sistema del almacén', alcance: 'lectura', creada: C.dia(-33, '16:20'), quien: 'jq', ultimo: C.dia(0, '08:12'), fin: '0001', situacion: 'activa', estado: 'activo' },
        { id: 'k2', nombre: 'Prueba de Jorge', alcance: 'escritura', creada: C.dia(-58, '10:02'), quien: 'jq', ultimo: C.dia(-57, '12:40'), fin: '0002', situacion: 'revocada', estado: 'activo', revocada: { fecha: C.dia(-50, '09:15'), quien: 'rq' } }
      ],
      // Avisos a otro sistema, y lo que se le envió. Uno de hoy no llegó
      avisos: [{ id: 'w1', nombre: 'Sistema del almacén', url: 'https://almacen.ejemplo/avisos', hechos: ['venta', 'stock'], situacion: 'activo', estado: 'activo', creado: C.dia(-33, '16:35'), quien: 'jq' }],
      envios: [
        { id: 'e6', aviso: 'w1', hecho: 'venta', fecha: C.dia(0, '10:42'), ok: true },
        { id: 'e5', aviso: 'w1', hecho: 'stock', fecha: C.dia(0, '10:42'), ok: true },
        { id: 'e4', aviso: 'w1', hecho: 'venta', fecha: C.dia(0, '09:58'), ok: false, motivo: 'El otro sistema no contestó' },
        { id: 'e3', aviso: 'w1', hecho: 'stock', fecha: C.dia(-1, '19:31'), ok: true },
        { id: 'e2', aviso: 'w1', hecho: 'venta', fecha: C.dia(-1, '19:31'), ok: true },
        { id: 'e1', aviso: 'w1', hecho: 'venta', fecha: C.dia(-1, '17:05'), ok: true }
      ],
      cambios: [
        { fecha: C.dia(-33, '16:35'), quien: 'jq', texto: 'Agregó un aviso a «Sistema del almacén»', icono: 'send' },
        { fecha: C.dia(-33, '16:20'), quien: 'jq', texto: 'Creó la llave «Sistema del almacén», solo lectura', icono: 'key-round' },
        { fecha: C.dia(-50, '09:15'), quien: 'rq', texto: 'Revocó la llave «Prueba de Jorge»', icono: 'ban' },
        { fecha: C.dia(-64, '11:30'), quien: 'rq', texto: 'Conectó a su contador', icono: 'calculator' }
      ]
    };
  }
  // La foto de antes de crear la última llave, para el Deshacer de su diálogo
  var ultimaLlave = null;
  function fotoIn() { return C.copia({ integrar: C.E.integrar }); }
  // Un correo largo se corta después de la arroba, no en medio de una palabra
  function correoHTML(c) { return e(c).replace('@', '@<wbr>'); }
  function anotarIn(texto, icono) { I().cambios.unshift({ fecha: C.ahora(), quien: C.E.sesion.persona, texto: texto, icono: icono || 'pencil' }); }
  var fMes = new Intl.DateTimeFormat(D.idioma, { month: 'long' });
  function mesDe(ms, delta) { var d = new Date(ms); d.setDate(1); d.setMonth(d.getMonth() + (delta || 0)); return fMes.format(d).toLowerCase(); }
  function tipoIn(id) { return IN.tipos.find(function (t) { return t.id === id; }); }
  function llavesActivas() { return I().llaves.filter(function (k) { return k.estado !== 'eliminado' && k.situacion === 'activa'; }); }
  function avisosVivos() { return I().avisos.filter(function (a) { return a.estado !== 'eliminado'; }); }
  function avisoDe(id) { return I().avisos.find(function (a) { return a.id === id; }); }
  // El envío que no llegó queda como fue: que se reenvió lo dice el envío nuevo, que lo nombra
  function reenviado(v) { return I().envios.some(function (y) { return y.reenvio === v.id; }); }
  // Lo que no llegó se puede reenviar mientras el aviso siga puesto
  function porReenviar(v) { var a = avisoDe(v.aviso); return !v.ok && !reenviado(v) && !!a && a.estado !== 'eliminado'; }
  // Cuándo sale la próxima hoja programada
  function proximo(x) {
    var ahora = C.ahora(), p = String(x.hora || '07:00').split(':'), d = new Date(C.HOY);
    d.setHours(+p[0], +p[1], 0, 0);
    if (x.cada === 'semana') { while (d.getDay() !== +x.diaSemana || d.getTime() <= ahora) d.setDate(d.getDate() + 1); return d.getTime(); }
    d.setDate(+x.dia);
    if (d.getTime() <= ahora) d.setMonth(d.getMonth() + 1);
    return d.getTime();
  }
  function cuandoSale(x) {
    return x.cada === 'semana' ? 'Cada ' + deLista(IN.diasSemana, x.diaSemana).t + ' a las ' + horaTexto(x.hora) : 'El día ' + x.dia + ' de cada mes, a las ' + horaTexto(x.hora);
  }
  function hojasDe(tipo) { return tipo === 'contador' ? IN.hojasContador : D.hojasExportar; }
  function nombresHojas(tipo, ids) {
    var ns = hojasDe(tipo).filter(function (h) { return ids.indexOf(h.id) >= 0; }).map(function (h) { return h.t.toLowerCase(); });
    return ns.length > 1 ? ns.slice(0, -1).join(', ') + ' y ' + ns[ns.length - 1] : ns[0] || 'nada';
  }
  // La última vez que salió algo del negocio por una conexión
  function ultimoUso(id) {
    var x = I();
    if (id === 'contador' || id === 'hojas') return x[id].envios.length ? x[id].envios[0].fecha : null;
    if (id === 'otro-sistema') {
      var fs = llavesActivas().map(function (k) { return k.ultimo || 0; }).concat(x.envios.length ? [x.envios[0].fecha] : []);
      return fs.length ? Math.max.apply(null, fs) || null : null;
    }
    return null;
  }
  function estadoIn(id) {
    var x = I();
    if (id === 'contador') return x.contador.conectada ? { t: 'Conectada', tono: 'ok', ic: 'circle-check' } : { t: 'Sin conectar', tono: 'neutro', ic: 'plug' };
    if (id === 'hojas') return x.hojas.conectada ? { t: 'Programada', tono: 'ok', ic: 'circle-check' } : { t: 'Sin programar', tono: 'neutro', ic: 'clock' };
    var n = llavesActivas().length, m = avisosVivos().filter(function (a) { return a.situacion === 'activo'; }).length;
    return n + m ? { t: 'En uso', tono: 'ok', ic: 'circle-check' } : { t: 'Sin usar', tono: 'neutro', ic: 'plug' };
  }
  function conectadas() { return ['contador', 'hojas', 'otro-sistema'].filter(function (id) { return estadoIn(id).tono === 'ok'; }).length + (YP.listo && celular().conectado ? 1 : 0); }
  function listoIn(texto, f, icono) {
    C.guardar(); C.cerrarTodo(); repintar();
    C.aviso(texto, { icono: icono || 'circle-check', boton: 'Deshacer', fn: function () { C.E.integrar = C.copia(f.integrar); C.guardar(); C.cerrarTodo(); repintar(); } });
  }
  function li(k, v) { return '<li><span class="suave">' + k + '</span><span>' + v + '</span></li>'; }

  /* ======================== Avisos de pago en su celular: el estado ========================
     Propuesta, se tomó de la referencia. Vive en C.E.pagosCelular: si el celular del negocio está
     conectado, desde cuándo no da señal y cada pago que llegó, con la venta a la que se unió o el
     motivo por el que no es una venta. Nada se borra. */
  var VERSION_YP = 1, EVENTO_YP = 'coddvisor:pago-celular', MIN = 60000;
  function celular() {
    var E = C.E;
    if (!E.pagosCelular || E.pagosCelular.v !== VERSION_YP) { E.pagosCelular = sembrarCelular(); C.guardar(); }
    return E.pagosCelular;
  }
  // El lugar del dinero al que llegan los pagos del celular, y los medios que llegan ahí
  function lugarCelular() { return D.lugaresDinero.find(function (l) { return l.tipo === YP.lugar; }) || {}; }
  function esDelCelular(medio) { var m = C.medio(medio); return !!m.lugar && C.lugar(m.lugar).tipo === YP.lugar; }
  function mediosCelular() { return D.medios.filter(function (m) { return esDelCelular(m.id); }); }
  function oLista(ns) { return ns.length > 1 ? ns.slice(0, -1).join(', ') + ' o ' + ns[ns.length - 1] : ns[0] || ''; }
  function porDonde() { return oLista(mediosCelular().map(function (m) { return m.nombre; })); }
  // Como lo muestra el aviso: el nombre y la inicial del apellido
  function nombreAviso(nombre) { var p = String(nombre || '').trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p[1].charAt(0) + '.' : p[0] || ''; }
  function sembrarCelular() {
    var l = lugarCelular(), n = 0;
    var R = { v: VERSION_YP, conectado: true, desde: C.dia(-21, '10:20'), quien: 'rq', equipo: l.detalle || '', sinSenalDesde: null, siguiente: 1, pagos: [],
      cambios: [{ fecha: C.dia(-21, '10:20'), quien: 'rq', texto: 'Conectó el celular del negocio para los avisos de pago', icono: 'smartphone' }] };
    function nombre(cli) { return cli && cli !== 'publico' ? nombreAviso(C.cliente(cli).nombre) : YP.nombresEjemplo[n++ % YP.nombresEjemplo.length]; }
    function pago(fecha, monto, medio, quien, venta) {
      var p = { id: 'yp' + (R.siguiente++), fecha: fecha, monto: monto, medio: medio, nombre: quien, estado: 'activo' };
      if (venta) p.venta = venta;
      return p;
    }
    // Los de hoy que la caja ya unió a su venta: el aviso llegó un minuto antes de cerrarla
    var montos = [], sinUnir = null;
    C.E.ventas.forEach(function (v) {
      if (C.diasHasta(v.fecha) !== 0 || v.anulada) return;
      (v.cobros || []).forEach(function (c) {
        if (!(c.monto > 0) || !esDelCelular(c.medio)) return;
        montos.push(c.monto);
        if (c.porConfirmar) { sinUnir = sinUnir || { v: v, c: c }; return; }
        R.pagos.push(pago(c.fecha - MIN, c.monto, c.medio, nombre(v.cliente), v.id));
      });
    });
    // Uno llegó cuando la venta ya estaba por confirmar, y nadie lo unió
    if (sinUnir) R.pagos.push(pago(sinUnir.c.fecha + 2 * MIN, sinUnir.c.monto, sinUnir.c.medio, nombre(sinUnir.v.cliente)));
    // Y uno que no es de ninguna venta de hoy: de un monto que ninguna tiene
    var m = 50, ms = mediosCelular();
    while (montos.some(function (x) { return Math.abs(x - m) < 0.005; })) m += 0.5;
    if (ms.length) R.pagos.push(pago(C.dia(0, '10:05'), m, ms[ms.length - 1].id, YP.nombresEjemplo[YP.nombresEjemplo.length - 1]));
    R.pagos.sort(function (a, b) { return a.fecha - b.fecha; });
    return R;
  }
  // A qué venta se unió cada pago: la caja guarda el aviso en el cobro («aviso»); a mano, en el pago («venta»)
  function mapaVentas() {
    var r = {}, desde = C.HOY - 7 * 86400000;
    C.E.ventas.forEach(function (v) { if (v.fecha >= desde) (v.cobros || []).forEach(function (c) { if (c.aviso) r[c.aviso] = v; }); });
    return r;
  }
  function ventaDePago(p, mapa) { return p.venta ? C.venta(p.venta) || null : (mapa || mapaVentas())[p.id] || null; }
  function libre(p, mapa) { return p.estado !== 'eliminado' && !p.noVenta && !ventaDePago(p, mapa); }
  function pagoDe(id) { return celular().pagos.find(function (p) { return p.id === id; }); }
  function ultimoAviso() { return celular().pagos.filter(function (p) { return p.estado !== 'eliminado'; }).sort(function (a, b) { return b.fecha - a.fecha; })[0] || null; }
  function duracion(min) { return min < 60 ? C.cuenta(min, 'minuto', 'minutos') : C.cuenta(Math.floor(min / 60), 'hora', 'horas'); }
  // Cuántos minutos lleva sin señal, cuando ya pasa de YP.sinSenalMin; si no, 0
  function sinSenal() {
    var x = celular();
    if (!x.conectado || !x.sinSenalDesde) return 0;
    var n = Math.floor((C.ahora() - x.sinSenalDesde) / MIN);
    return n >= YP.sinSenalMin ? n : 0;
  }
  function estadoCelular() {
    var n = sinSenal();
    if (!celular().conectado) return { t: 'Sin conectar', tono: 'neutro', ic: 'plug' };
    return n ? { t: 'Sin señal desde hace ' + duracion(n), tono: 'aviso', ic: 'wifi-off' } : { t: 'Conectado', tono: 'ok', ic: 'circle-check' };
  }
  // Si a esa hora atiende alguna sede (D.atencionSedes, de asistencia.js); si no lo dice, YP.horario
  function enHorario(ms) {
    var A2 = D.atencionSedes || {}, hs = Object.keys(A2).map(function (k) { return A2[k]; }), d = new Date(ms), m = d.getHours() * 60 + d.getMinutes();
    function min(hhmm) { var p = String(hhmm).split(':'); return +p[0] * 60 + +p[1]; }
    return (hs.length ? hs : [YP.horario]).some(function (h) { return m >= min(h.de) && m < min(h.a); });
  }
  // Lo de la caja sale solo si el plan trae la función, su módulo está prendido y el celular está conectado
  function celularListo() { return !!YP.listo && C.tieneFuncion('integraciones') && C.moduloPrendido('integraciones') && celular().conectado; }
  // Llega un aviso: se guarda y se le cuenta a la caja que lo esté esperando
  function nuevoPago(monto, medio, nombre) {
    var x = celular(), p = { id: 'yp' + (x.siguiente++), fecha: C.ahora(), monto: Math.round(monto * 100) / 100, medio: medio, nombre: nombre, estado: 'activo' };
    x.pagos.push(p);
    C.guardar();
    document.dispatchEvent(new CustomEvent(EVENTO_YP, { detail: p }));
    return p;
  }
  function nombreSimulado() { return YP.nombresEjemplo[celular().pagos.length % YP.nombresEjemplo.length]; }

  /* ======================== Avisos de pago en su celular: en la caja ========================
     C.esperarPagoCelular(contenedor, { monto, medio, alLlegar }) es para el punto de venta (pdv.js).
     Dibuja dentro de «contenedor» la línea «Esperando el pago de S/ …» y llama alLlegar(pago) cuando
     llega un aviso que cuadra: el mismo monto, al mismo celular, de los últimos YP.ventanaMin minutos y
     sin unir a otra venta. pago = { id, monto, medio, nombre, fecha }: si el cobro de la venta guarda
     «aviso: pago.id», el pago queda unido a esa venta. Devuelve la función que deja de esperar; también
     deja de esperar sola cuando «contenedor» sale de la pantalla. Si el plan no trae «integraciones», su
     módulo está apagado, el medio no llega al celular o el celular no está conectado, no dibuja nada,
     deja el contenedor oculto y el cobro sigue como hoy. Con la regla «Cerrar la venta sola cuando
     llega el pago exacto», llama alLlegar sola después de YP.cierreMs.
     Dos opciones más, para que la pantalla tenga un solo botón ámbar (EX-10): «principal: true» pinta
     «Cerrar la venta» como el botón principal (sin ella, es secundario), y alVer(pago) avisa cuando un
     pago queda a la vista y alVer(null) cuando deja de estarlo, para que quien llama esconda el suyo. */
  C.esperarPagoCelular = function (contenedor, o) {
    o = o || {};
    var monto = Math.round((+o.monto || 0) * 100) / 100;
    if (!contenedor || !(monto > 0) || !esDelCelular(o.medio) || !celularListo()) {
      if (contenedor) { contenedor.innerHTML = ''; contenedor.hidden = true; }
      return function () {};
    }
    var lugar = C.medio(o.medio).lugar, ignorados = [], llego = null, tCierre = null, vivo = true, detenido = false;
    contenedor.hidden = false;
    contenedor.innerHTML = '<div class="yp-caja" role="status" aria-live="polite"></div>';
    var caja = contenedor.firstElementChild;
    function auto() { return C.regla('cerrar-con-aviso') === true && !detenido; }
    function copiaPago(p) { return { id: p.id, monto: p.monto, medio: p.medio, nombre: p.nombre, fecha: p.fecha }; }
    function avisar(p) { if (typeof o.alVer === 'function') { try { o.alVer(p ? copiaPago(p) : null); } catch (err) { console.error(err); } } }
    // Lo barato primero: el monto, la hora y el celular; al final, que no esté unido a otra venta
    function cuadra(p, mapa) {
      var ahora = C.ahora();
      return !!p && Math.abs(p.monto - monto) < 0.005 && p.fecha >= ahora - YP.ventanaMin * MIN && p.fecha <= ahora + MIN &&
        C.medio(p.medio).lugar === lugar && ignorados.indexOf(p.id) < 0 && libre(p, mapa);
    }
    function buscar() {
      var mapa = mapaVentas();
      return celular().pagos.filter(function (p) { return cuadra(p, mapa); }).sort(function (a, b) { return b.fecha - a.fecha; })[0] || null;
    }
    function soltar() { vivo = false; clearTimeout(tCierre); document.removeEventListener(EVENTO_YP, alAviso); }
    // Sigue esperando mientras nadie la pare y el contenedor esté en la pantalla
    function sigue() { if (vivo && !contenedor.isConnected) soltar(); return vivo; }
    function parar() { if (vivo) soltar(); caja.innerHTML = ''; if (llego) { llego = null; avisar(null); } }
    function cerrar() {
      if (!sigue() || !llego) return;
      clearTimeout(tCierre);
      // Otra caja pudo cerrar su venta con este mismo pago
      if (!libre(llego)) { ignorados.push(llego.id); llego = null; avisar(null); pintar('Ese pago ya se usó en otra venta.'); return; }
      var p = llego;
      parar();
      if (typeof o.alLlegar === 'function') o.alLlegar(copiaPago(p));
    }
    function pintar(nota) {
      if (!sigue()) return;
      var n = sinSenal();
      if (llego) {
        caja.innerHTML = '<div class="yp-espera yp-llego"><span class="tarea__ico tono-ok">' + C.ic('circle-check') + '</span>' +
          '<span class="yp-espera__texto"><b>Llegó ' + C.soles(llego.monto) + ' de ' + e(llego.nombre) + '</b>' +
            '<span class="medio chico">A las ' + e(C.hora(llego.fecha)) + ', por ' + e(C.medio(llego.medio).nombre) + '. ' + (auto() ? 'Cerrando la venta…' : 'Ya no hace falta el número de operación.') + '</span></span>' +
          '<span class="yp-espera__acciones">' + (auto() ? '<button type="button" class="enlace chico" data-yp="no-cerrar">No la cierre todavía</button>'
            : '<button type="button" class="btn ' + (o.principal ? 'btn-principal' : 'btn-2') + '" data-yp="cerrar">' + C.ic('check') + 'Cerrar la venta</button><button type="button" class="enlace chico" data-yp="no-es">No es de este cliente</button>') + '</span></div>';
      } else if (n) {
        caja.innerHTML = '<div class="yp-espera yp-sin-senal"><span class="tarea__ico tono-aviso">' + C.ic('wifi-off') + '</span>' +
          '<span class="yp-espera__texto"><b>El celular del negocio no da señal</b><span class="medio chico">Desde hace ' + e(duracion(n)) + '. Mire el pago en el celular y anote el número de operación.</span></span></div>';
      } else {
        caja.innerHTML = '<div class="yp-espera"><span class="yp-espera__punto" aria-hidden="true"></span>' +
          '<span class="yp-espera__texto"><b>Esperando el pago de ' + C.soles(monto) + '…</b><span class="medio chico">' + (nota ? e(nota) + ' ' : '') +
            (auto() ? 'Cuando llegue al celular del negocio, la venta se cierra sola.' : 'Cuando llegue al celular del negocio, sale aquí.') + '</span></span>' +
          '<span class="yp-espera__acciones"><button type="button" class="enlace chico" data-yp="simular">Simular el aviso</button></span></div>';
      }
    }
    function llega(p) {
      llego = p;
      avisar(p);
      pintar();
      // En el celular, lo de arriba (el QR) puede dejarlo fuera de la vista
      if (caja.scrollIntoView) caja.scrollIntoView({ block: 'nearest' });
      if (auto()) tCierre = setTimeout(cerrar, YP.cierreMs);
    }
    function alAviso(ev) { if (sigue() && !llego && cuadra(ev.detail)) llega(ev.detail); }
    contenedor.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-yp]');
      if (!b || !sigue()) return;
      var que = b.dataset.yp;
      // En la maqueta no llega nada de verdad: el aviso se simula con el monto y el medio del cobro
      if (que === 'simular') nuevoPago(monto, o.medio, nombreSimulado());
      else if (que === 'cerrar') cerrar();
      else if (que === 'no-cerrar') { detenido = true; clearTimeout(tCierre); pintar(); }
      else if (que === 'no-es' && llego) { ignorados.push(llego.id); llego = null; avisar(null); pintar('Ese pago queda sin unir, para revisarlo después.'); }
    });
    document.addEventListener(EVENTO_YP, alAviso);
    var ya = buscar();
    if (ya) llega(ya); else pintar();
    return parar;
  };

  /* Inicio: un pago que lleva más de YP.sinUnirMin minutos sin unir a una venta, y el celular sin señal
     en horario de tienda. Lo ve quien puede abrir la pantalla de los pagos. */
  C.avisosPagosCelular = function () {
    if (!celularListo() || C.rutaSinPermiso('integracion-celular')) return [];
    var r = [], ahora = C.ahora(), mapa = mapaVentas(), n = sinSenal();
    if (n && enHorario(ahora)) r.push({ id: 'yp-sin-senal', tono: 'error', icono: 'wifi-off', ruta: 'integracion-celular', boton: 'Ver',
      titulo: 'El celular del negocio no da señal desde hace ' + duracion(n),
      texto: 'Mientras no vuelva, la caja no se entera de los pagos por ' + porDonde() + '. Revise que esté prendido y con internet.' });
    var viejos = celular().pagos.filter(function (p) { return ahora - p.fecha > YP.sinUnirMin * MIN && libre(p, mapa); }).sort(function (a, b) { return a.fecha - b.fecha; });
    if (viejos.length) {
      var p = viejos[0], cuando = C.diasHasta(p.fecha) === 0 ? 'a las ' + C.hora(p.fecha) : C.diaHora(p.fecha).toLowerCase();
      r.push({ id: 'yp-sin-unir', tono: 'aviso', icono: 'smartphone', ruta: 'integracion-celular', boton: 'Revisar',
        titulo: viejos.length === 1 ? 'Un pago de ' + C.soles(p.monto) + ' sin unir a una venta' : C.numero(viejos.length) + ' pagos por ' + porDonde() + ' sin unir a una venta',
        texto: (viejos.length === 1 ? 'Llegó ' : 'El primero llegó ') + cuando + ' por ' + C.medio(p.medio).nombre + ', de ' + punto(p.nombre) + ' Únalo a su venta o diga que no es una venta.' });
    }
    return r;
  };

  // La tarjeta en Integraciones: cómo está, qué celular es, cuándo llegó el último aviso y qué lee
  function tarjetaCelular(t) {
    var x = celular(), u = ultimoAviso(), mapa = mapaVentas();
    var sueltos = x.pagos.filter(function (p) { return libre(p, mapa); }).length;
    var hechos = (x.conectado ? li('Cuál', e(x.equipo || lugarCelular().detalle || '')) +
      li('Último aviso', u ? e(C.diaHora(u.fecha)) + ', ' + C.soles(u.monto) : 'Todavía no llega ninguno') : '') +
      li('Qué lee', e(YP.lee) + '. ' + e(YP.nuncaLee) + '.');
    var pie = x.conectado ? '<a class="btn btn-2" href="#integracion-celular">Ver los pagos de hoy</a>' +
        (sueltos ? C.estadoHTML({ t: C.cuenta(sueltos, 'pago sin unir', 'pagos sin unir'), tono: 'aviso', ic: 'alert' }) : '')
      : '<button class="btn btn-2" data-accion="yp-conectar">' + C.ic('smartphone') + 'Conectar</button>';
    return '<article class="tarjeta in-tarjeta"><div class="rol-cab"><span class="tarea__ico">' + C.ic(t.icono) + '</span><div><h2>' + e(t.t) + '</h2><span class="in-estado">' + C.estadoHTML(estadoCelular()) + PROPUESTA + '</span></div></div>' +
      '<p class="medio">' + e(t.d) + ' ' + e(YP.cliente) + '</p><ul class="hechos">' + hechos + '</ul><div class="in-tarjeta__pie">' + pie + '</div></article>';
  }

  /* ======================== Integraciones: una tarjeta por tipo ========================
     Propuesta: no está en las olas 0 a 4. Cada conexión dice su estado, cuándo se usó por
     última vez y qué datos salen del negocio. Solo la abre quien tiene el permiso «ajustes». */
  C.ruta('integraciones', function () {
    var x = I(), n = conectadas();
    var ult = ['contador', 'hojas', 'otro-sistema'].map(ultimoUso).filter(Boolean).sort(function (a, b) { return b - a; })[0];
    var tarjetas = IN.tipos.map(function (t) {
      if (t.id === 'celular') return tarjetaCelular(t);
      var uso = ultimoUso(t.id), cab, pie, hechos;
      if (t.pronto) {
        cab = '<span class="etiqueta">Pronto</span>' + PROPUESTA;
        hechos = li('Qué sale', e(t.sale));
        pie = (x.banco.avisar ? '<span class="estado ok">' + C.ic('bell') + '<span>Le avisaremos cuando esté</span></span><button class="enlace chico" data-accion="in-banco-avisar">Ya no me avisen</button>'
          : '<button class="btn btn-2" data-accion="in-banco-avisar">' + C.ic('bell') + 'Avíseme cuando esté</button>') + enlace('bancos', 'Cuadrar a mano en Bancos');
      } else {
        cab = C.estadoHTML(estadoIn(t.id));
        var detalle = t.id === 'contador' && x.contador.conectada ? correoHTML(x.contador.correo)
          : t.id === 'hojas' && x.hojas.conectada ? e(cuandoSale(x.hojas))
          : t.id === 'otro-sistema' ? [llavesActivas().length ? C.cuenta(llavesActivas().length, 'llave activa', 'llaves activas') : '',
            avisosVivos().length ? C.cuenta(avisosVivos().length, 'aviso', 'avisos') : ''].filter(Boolean).join(' y ') : '';
        hechos = (detalle ? li(t.id === 'contador' ? 'Le llega a' : t.id === 'hojas' ? 'Cuándo' : 'Tiene', detalle) : '') +
          li('Última vez', uso ? e(C.diaHora(uso)) : 'Todavía no se usa') + li('Qué sale', e(t.sale));
        pie = '<a class="btn btn-2" href="#integracion-' + e(t.id) + '">' + (estadoIn(t.id).tono === 'ok' ? 'Ver y cambiar' : t.id === 'hojas' ? 'Programar' : t.id === 'contador' ? 'Conectar' : 'Empezar') + '</a>';
      }
      return '<article class="tarjeta in-tarjeta"><div class="rol-cab"><span class="tarea__ico">' + C.ic(t.icono) + '</span><div><h2>' + e(t.t) + '</h2><span class="in-estado">' + cab + '</span></div></div>' +
        '<p class="medio">' + e(t.d) + '</p><ul class="hechos">' + hechos + '</ul><div class="in-tarjeta__pie">' + pie + '</div></article>';
    }).join('');
    // Los cambios del celular del negocio van con los demás, del más nuevo al más viejo
    var cambios = x.cambios.concat(YP.listo ? celular().cambios : []).sort(function (a, b) { return b.fecha - a.fecha; });
    // Del mismo ancho que Ajustes: las tarjetas de dos en dos y los cambios debajo, alineados
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['ajustes', 'Ajustes'], titulo: 'Integraciones', bajada: 'Conecte Coddvisor con lo que usa afuera. Usted decide qué sale de su negocio.' }) +
      '<p class="au-resumen"><b>' + (n ? C.cuenta(n, 'conexión en uso', 'conexiones en uso') : 'Nada conectado') + '.</b> ' +
        (ult ? 'Lo último que salió de su negocio fue ' + e(C.diaHora(ult).toLowerCase()) + '.' : 'Todavía no sale nada de su negocio.') + '</p>' +
      '<div class="in-tarjetas">' + tarjetas + '</div>' +
      (cambios.length ? '<section class="bloque"><h2>Últimos cambios</h2><div class="tarjeta-plana lista-simple">' + cambios.slice(0, A.verCambios).map(function (h) {
        return fila(h.icono || 'pencil', '', e(h.texto), '<span class="suave chico">' + e(C.persona(h.quien).nombre) + ', ' + e(C.diaHora(h.fecha).toLowerCase()) + '</span>');
      }).join('') + '</div></section>' : '') + '</div>';
    C.pantalla({ titulo: 'Integraciones', activo: 'ajustes', html: html });
  });

  /* ======================== Su contador y Hojas de cálculo ========================
     Propuesta: no está en las olas 0 a 4. Las dos son una hoja que sale sola a un correo:
     a quién, cuándo y qué lleva. Conectar o cambiar el correo pide el segundo paso. */
  function pintarEnvio(id) {
    var t = tipoIn(id), x = I()[id], esContador = id === 'contador', yo = C.persona(C.E.sesion.persona);
    var correo = x.correo || (esContador ? '' : yo.correo || '');
    var form = '<form class="tarjeta form-datos" id="in-form" novalidate>' +
      '<div class="campo"><label for="in-correo">' + (esContador ? 'El correo de su contador' : 'A qué correo le llega') + '</label><input class="control" id="in-correo" type="email" autocomplete="off" value="' + e(correo) + '">' +
        '<div class="campo__msg" id="in-correo-msg" aria-live="polite"></div></div>' +
      (esContador ? '' : '<div class="campo"><label for="in-cada">Cada cuánto</label><select class="control control-auto au-corto" id="in-cada">' + IN.cada.map(function (c) {
        return '<option value="' + c.id + '"' + (c.id === x.cada ? ' selected' : '') + '>' + e(c.t) + '</option>'; }).join('') + '</select></div>') +
      '<div class="form-par">' +
        '<div class="campo" id="in-semana-caja"' + (x.cada === 'semana' ? '' : ' hidden') + '><label for="in-semana">Qué día</label><select class="control" id="in-semana">' + IN.diasSemana.map(function (d) {
          return '<option value="' + d.id + '"' + (d.id === +x.diaSemana ? ' selected' : '') + '>' + e(d.t.charAt(0).toUpperCase() + d.t.slice(1)) + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo" id="in-dia-caja"' + (x.cada === 'semana' ? ' hidden' : '') + '><label for="in-dia">Qué día del mes</label><select class="control" id="in-dia">' + IN.diasEnvio.map(function (d) {
          return '<option value="' + d + '"' + (d === +x.dia ? ' selected' : '') + '>El día ' + d + '</option>'; }).join('') + '</select></div>' +
        '<div class="campo"><label for="in-hora">A qué hora</label><select class="control" id="in-hora">' + A.horas.map(function (h) {
          return '<option value="' + h + '"' + (h === x.hora ? ' selected' : '') + '>' + e(horaTexto(h)) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="campo"><span class="campo__rotulo" id="in-hojas-rot">Qué lleva</span><div class="lista-simple" role="group" aria-labelledby="in-hojas-rot">' + hojasDe(id).map(function (h) {
        return '<div class="casilla-fila in-hoja">' + C.casilla('id="in-h-' + h.id + '" data-hoja="' + h.id + '"' + (x.hojas.indexOf(h.id) >= 0 ? ' checked' : ''), h.t) +
          '<label for="in-h-' + h.id + '"><b class="peso">' + e(h.t) + '</b> <span class="suave chico">' + e(h.d) + '</span></label></div>'; }).join('') + '</div>' +
        '<div class="campo__msg" id="in-hojas-msg" aria-live="polite"></div></div>' +
      '<p class="campo__nota">' + (esContador ? 'Le llega la hoja del mes anterior, lista para abrir. Su contador no entra a Coddvisor ni ve nada más.' : 'Le llega un archivo que se abre con cualquier hoja de cálculo.') + '</p>' +
      '<div class="botones">' + (x.conectada ? '<button type="button" class="btn btn-2" data-accion="in-enviar-ahora" data-tipo="' + id + '">' + C.ic('send') + 'Enviar ahora</button>' : '') +
        '<button class="btn btn-principal" type="submit">' + (x.conectada ? 'Guardar cambios' : esContador ? 'Conectar' : 'Programar') + '</button></div></form>';
    var lado = '<section class="tarjeta bloque"><div class="rol-cab"><span class="tarea__ico">' + C.ic(t.icono) + '</span><div><h2>Cómo está</h2>' + C.estadoHTML(estadoIn(id)) + '</div></div>' +
      '<ul class="hechos">' + (x.conectada
        ? li('Le llega a', correoHTML(x.correo)) + li('Cuándo', e(cuandoSale(x))) + li('La próxima', e(C.cuando(proximo(x), 'Sale', 'Salió'))) +
          li('Última vez', x.envios.length ? e(C.diaHora(x.envios[0].fecha)) : 'Todavía no sale') + li('Desde', e(C.fecha(x.desde)) + ', la conectó ' + e(C.persona(x.quien).corto))
        : li('Última vez', x.envios.length ? e(C.diaHora(x.envios[0].fecha)) : 'Todavía no sale')) +
        li('Qué sale', e(x.conectada ? nombresHojas(id, x.hojas).charAt(0).toUpperCase() + nombresHojas(id, x.hojas).slice(1) + '.' : t.sale)) + '</ul></section>' +
      '<section class="tarjeta bloque"><h2>Lo que ya salió</h2>' + (x.envios.length ? '<div class="lista-simple">' + x.envios.slice(0, IN.verEnvios).map(function (v) {
        return '<div class="fila-ajuste au-corrida"><span class="fila-ajuste__texto"><b>' + e(v.que) + '</b><span class="suave chico">' + e(C.diaHora(v.fecha)) + ', a ' + e(v.a || x.correo) + '</span></span></div>';
      }).join('') + '</div>' : '<div class="vacio-lineas">' + C.ic('inbox') + '<span>Todavía no sale nada. Aquí verá cada envío, con su fecha.</span></div>') + '</section>';
    var html = '<div class="pagina">' +
      C.encabezado({ volver: ['integraciones', 'Integraciones'], titulo: t.t, bajada: e(t.d),
        acciones: x.conectada ? '<button class="btn btn-2" data-accion="in-desconectar" data-tipo="' + id + '">' + C.ic('x') + (esContador ? 'Desconectar' : 'Dejar de enviar') + '</button>' : '' }) +
      '<div class="dos-col"><div class="bloque">' + form + '</div><aside class="bloque au-lado">' + lado + '</aside></div></div>';
    C.pantalla({
      titulo: t.t, activo: 'ajustes', html: html,
      alMontar: function (raiz) {
        var f = raiz.querySelector('#in-form');
        f.addEventListener('change', function (ev) {
          if (ev.target.id !== 'in-cada') return;
          f.querySelector('#in-semana-caja').hidden = ev.target.value !== 'semana';
          f.querySelector('#in-dia-caja').hidden = ev.target.value === 'semana';
        });
        f.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var cada = f.querySelector('#in-cada'), n = {
            correo: f.querySelector('#in-correo').value.trim(), cada: cada ? cada.value : 'mes', dia: +f.querySelector('#in-dia').value, diaSemana: +f.querySelector('#in-semana').value,
            hora: f.querySelector('#in-hora').value, hojas: Array.prototype.filter.call(f.querySelectorAll('[data-hoja]'), function (c) { return c.checked; }).map(function (c) { return c.dataset.hoja; })
          };
          var mal = error(f, 'in-correo', !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(n.correo) ? 'Escriba un correo completo, como nombre@ejemplo.com.' : '');
          var sin = !n.hojas.length;
          f.querySelector('#in-hojas-msg').innerHTML = sin ? '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Elija al menos una hoja.</span></p>' : '';
          if (mal) { f.querySelector('#in-correo').focus(); return; }
          if (sin) return;
          var era = x.conectada, igual = era && ['correo', 'cada', 'dia', 'diaSemana', 'hora'].every(function (k) { return String(x[k]) === String(n[k]); }) && x.hojas.join() === n.hojas.join();
          if (igual) { C.aviso('No cambió nada.', { icono: 'info' }); return; }
          function guardar() {
            var fo = fotoIn();
            Object.assign(x, n);
            if (!era) { x.conectada = true; x.desde = C.ahora(); x.quien = C.E.sesion.persona; }
            anotarIn(era ? 'Cambió ' + (esContador ? 'el envío a su contador' : 'la descarga programada') : esContador ? 'Conectó a su contador' : 'Programó una descarga', t.icono);
            listoIn(era ? 'Guardado. ' + cuandoSale(x) + '.' : (esContador ? 'Conectado. ' : 'Programada. ') + 'La primera ' + C.cuando(proximo(x), 'sale', 'salió') + ', a ' + x.correo + '.', fo, t.icono);
          }
          // Lo delicado pide el segundo paso: que salgan datos a un correo nuevo
          if (!era || n.correo !== x.correo) C.dosPasos({ texto: 'Para que salgan datos de su negocio a ' + n.correo + ', escriba el código de 6 números que le enviamos a su correo.', boton: era ? 'Guardar' : esContador ? 'Conectar' : 'Programar', fn: guardar });
          else guardar();
        });
      }
    });
  }
  C.ruta('integracion-contador', function () { pintarEnvio('contador'); });
  C.ruta('integracion-hojas', function () { pintarEnvio('hojas'); });

  /* ======================== Otro sistema ========================
     Propuesta: no está en las olas 0 a 4. Dos partes: las llaves de acceso (crear una pide el
     segundo paso, se ve una sola vez y se revoca) y los avisos a otro sistema (a qué dirección,
     qué hechos y el historial de envíos con su resultado). */
  C.ruta('integracion-otro-sistema', function () {
    var x = I(), activas = llavesActivas(), vivos = avisosVivos(), todas = x.llaves.filter(function (k) { return k.estado !== 'eliminado'; });
    var llaves = todas.sort(function (a, b) { return (a.situacion === 'activa' ? 0 : 1) - (b.situacion === 'activa' ? 0 : 1) || b.creada - a.creada; }).map(function (k) {
      var on = k.situacion === 'activa', al = deLista(IN.alcances, k.alcance);
      return fila('key-round', '', e(k.nombre),
        '<span class="medio chico">' + e(al.t) + ', termina en <span class="mono">' + e(k.fin) + '</span></span>' +
        '<span class="suave chico">La creó ' + e(C.persona(k.quien).corto) + ' el ' + e(C.fecha(k.creada)) + '. ' +
          (on ? (k.ultimo ? 'Se usó ' + e(C.diaHora(k.ultimo).toLowerCase()) + '.' : 'Todavía no se usa.') : 'La revocó ' + e(C.persona(k.revocada.quien).corto) + ' el ' + e(C.fecha(k.revocada.fecha)) + '.') + '</span>',
        on ? C.estadoHTML({ t: 'Activa', tono: 'ok', ic: 'circle-check' }) + '<button class="btn btn-2" data-accion="in-llave-revocar" data-id="' + e(k.id) + '">' + C.ic('ban') + 'Revocar</button>'
          : C.estadoHTML({ t: 'Revocada', tono: 'neutro', ic: 'ban' }), on ? '' : 'in-apagada');
    }).join('');
    var avisos = vivos.map(function (a) {
      var on = a.situacion === 'activo';
      return fila('send', '', e(a.nombre),
        '<span class="mono chico in-url">' + e(a.url) + '</span>' +
        '<span class="suave chico">Le avisa cuando: ' + e(IN.hechos.filter(function (h) { return a.hechos.indexOf(h.id) >= 0; }).map(function (h) { return h.t.toLowerCase(); }).join(', ')) + '.</span>' +
        '<span class="in-acciones"><button class="enlace chico" data-accion="in-aviso-nuevo" data-id="' + e(a.id) + '">Cambiar</button>' +
          '<button class="enlace chico" data-accion="in-aviso-pausar" data-id="' + e(a.id) + '">' + (on ? 'Pausar' : 'Reanudar') + '</button>' +
          '<button class="enlace chico" data-accion="in-aviso-quitar" data-id="' + e(a.id) + '">Quitar</button></span>',
        C.estadoHTML(on ? { t: 'Activo', tono: 'ok', ic: 'circle-check' } : { t: 'En pausa', tono: 'neutro', ic: 'pause' }), on ? '' : 'in-apagada');
    }).join('');
    var envios = x.envios.slice(0, IN.verEnvios).map(function (v) {
      var a = avisoDe(v.aviso) || { nombre: '' }, h = deLista(IN.hechos, v.hecho), ya = !v.ok && reenviado(v);
      // Lo que no llegó a un aviso que usted quitó queda en el historial, sin reenviarse
      var quitado = !v.ok && !ya && !porReenviar(v), suave = ya || quitado;
      return fila(v.ok ? 'check' : 'alert', v.ok ? 'ok' : suave ? '' : 'error', e(h.t),
        '<span class="suave chico">' + e(C.diaHora(v.fecha)) + ', a ' + e(a.nombre) + (v.reenvio ? '. Reenviado a mano' : '') + '</span>' +
        (v.ok ? '' : '<span class="chico ' + (suave ? 'medio' : 'au-mal') + '">No llegó: ' + e(v.motivo.charAt(0).toLowerCase() + v.motivo.slice(1)) + '. Se volvió a intentar ' + C.cuenta(IN.reintentos, 'vez', 'veces') + (ya ? ' y después se reenvió' : '') + '.</span>'),
        v.ok ? C.estadoHTML({ t: 'Llegó', tono: 'ok', ic: 'circle-check' }) : ya ? C.estadoHTML({ t: 'Reenviado', tono: 'neutro', ic: 'refresh' })
          : quitado ? C.estadoHTML({ t: 'Aviso quitado', tono: 'neutro', ic: 'x' })
          : '<button class="btn btn-2" data-accion="in-reenviar" data-id="' + e(v.id) + '">' + C.ic('refresh') + 'Reenviar</button>');
    }).join('');
    var html = '<div class="pagina pagina-estrecha">' +
      C.encabezado({ volver: ['integraciones', 'Integraciones'], titulo: 'Otro sistema', bajada: 'Para que otro programa lea o escriba en su negocio, o se entere de lo que pasa.' }) +
      '<section class="bloque"><div class="bloque__enc"><div class="au-cab"><h2>Llaves de acceso</h2><p class="medio chico au-bajada">Una llave deja entrar a otro sistema sin su contraseña. Désela solo a quien confía.</p></div>' +
        (todas.length ? '<button class="btn btn-2" data-accion="in-llave-nueva">' + C.ic('plus') + 'Crear una llave</button>' : '') + '</div>' +
        (todas.length ? '<div class="tarjeta-plana lista-simple">' + llaves + '</div>'
          : '<div class="tarjeta-plana">' + C.vacio({ icono: 'key-round', titulo: 'Todavía no hay llaves', texto: 'Cree una cuando otro sistema necesite leer sus ventas o su stock.',
            boton: '<button class="btn btn-2" data-accion="in-llave-nueva">' + C.ic('plus') + 'Crear una llave</button>' }) + '</div>') +
        '<p class="suave chico">' + C.cuenta(activas.length, 'llave activa', 'llaves activas') + ' de ' + IN.llavesMax + '.' + PROPUESTA + '</p></section>' +
      '<section class="bloque"><div class="bloque__enc"><div class="au-cab"><h2>Avisos a otro sistema</h2><p class="medio chico au-bajada">Coddvisor le avisa apenas pasa algo, en la dirección que usted diga.</p></div>' +
        (vivos.length ? '<button class="btn btn-2" data-accion="in-aviso-nuevo">' + C.ic('plus') + 'Agregar un aviso</button>' : '') + '</div>' +
        (vivos.length ? '<div class="tarjeta-plana lista-simple">' + avisos + '</div>'
          : '<div class="tarjeta-plana">' + C.vacio({ icono: 'send', titulo: 'Todavía no hay avisos', texto: 'Agregue uno para que otro sistema se entere de cada venta o de cada cambio de stock.',
            boton: '<button class="btn btn-2" data-accion="in-aviso-nuevo">' + C.ic('plus') + 'Agregar un aviso</button>' }) + '</div>') + '</section>' +
      '<section class="bloque"><h2>Lo que se envió</h2>' + (envios ? '<div class="tarjeta-plana lista-simple">' + envios + '</div>'
        : '<div class="tarjeta-plana"><div class="vacio-lineas">' + C.ic('inbox') + '<span>Todavía no se envió nada. Aquí verá cada aviso, si llegó o no.</span></div></div>') +
        '<p class="suave chico">Si un aviso no llega, se vuelve a intentar ' + C.cuenta(IN.reintentos, 'vez', 'veces') + '.' + PROPUESTA + '</p></section>' +
      '</div>';
    C.pantalla({ titulo: 'Otro sistema', activo: 'ajustes', html: html });
  });

  function panelLlave() {
    C.panel({
      titulo: 'Crear una llave',
      html: '<div class="form-datos"><div class="campo"><label for="ll-nombre">Para qué sistema es</label><input class="control" id="ll-nombre" maxlength="40" placeholder="Por ejemplo: sistema del almacén" data-foco>' +
        '<div class="campo__msg" id="ll-nombre-msg" aria-live="polite"></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="ll-rot">Qué puede hacer</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="ll-rot" id="ll-ops">' + IN.alcances.map(function (a, i) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (i === 0) + '" data-id="' + a.id + '"><span class="opcion__texto"><b>' + e(a.t) + '</b><span>' + e(a.d) + '</span></span></button>';
        }).join('') + '</div></div>' +
        '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>La llave se muestra una sola vez, al crearla. Si la pierde, revóquela y cree otra.</span></p></div>',
      pie: '<button class="btn btn-principal btn-ancho" data-accion="in-llave-crear">Crear llave</button>',
      alMontar: function (el) { radios(el); }
    });
  }
  function panelAviso(a) {
    var b = a || { nombre: '', url: '', hechos: ['venta'] };
    var el = C.panel({
      titulo: a ? 'Cambiar el aviso' : 'Agregar un aviso',
      html: '<div class="form-datos"><div class="campo"><label for="av-nombre">A qué sistema le avisa</label><input class="control" id="av-nombre" maxlength="40" value="' + e(b.nombre) + '" placeholder="Por ejemplo: sistema del almacén" data-foco>' +
        '<div class="campo__msg" id="av-nombre-msg" aria-live="polite"></div></div>' +
        '<div class="campo"><label for="av-url">A qué dirección</label><input class="control mono" id="av-url" inputmode="url" autocomplete="off" value="' + e(b.url) + '" placeholder="' + e(IN.direccionEjemplo) + '">' +
        '<p class="campo__nota">Se la da quien maneja el otro sistema. Empieza con https://</p><div class="campo__msg" id="av-url-msg" aria-live="polite"></div></div>' +
        '<div class="campo"><span class="campo__rotulo" id="av-rot">Cuándo le avisa, y qué datos salen</span><div class="lista-simple" role="group" aria-labelledby="av-rot">' + IN.hechos.map(function (h) {
          return '<div class="casilla-fila in-hoja">' + C.casilla('id="av-h-' + h.id + '" data-hecho="' + h.id + '"' + (b.hechos.indexOf(h.id) >= 0 ? ' checked' : ''), h.t) +
            '<label for="av-h-' + h.id + '"><b class="peso">' + e(h.t) + '</b> <span class="suave chico">' + e(h.d) + '</span></label></div>'; }).join('') + '</div>' +
        '<div class="campo__msg" id="av-hechos-msg" aria-live="polite"></div></div></div>',
      pie: '<div class="botones au-pie"><button class="btn btn-2" data-accion="in-probar-aviso">' + C.ic('send') + 'Probar la dirección</button><button class="btn btn-principal" data-accion="in-aviso-guardar">' + (a ? 'Guardar cambios' : 'Agregar') + '</button></div>'
    });
    el._id = a ? a.id : null;
  }
  function leerAviso(el) {
    var n = { nombre: el.querySelector('#av-nombre').value.trim(), url: el.querySelector('#av-url').value.trim(),
      hechos: Array.prototype.filter.call(el.querySelectorAll('[data-hecho]'), function (c) { return c.checked; }).map(function (c) { return c.dataset.hecho; }) };
    var m1 = error(el, 'av-nombre', !n.nombre ? 'Escriba a qué sistema le avisa.' : '');
    var m2 = error(el, 'av-url', !/^https:\/\/[^\s/]+\.[^\s]+$/.test(n.url) ? 'Escriba la dirección completa. Empieza con https://' : '');
    el.querySelector('#av-hechos-msg').innerHTML = n.hechos.length ? '' : '<p class="campo__error" role="alert">' + C.ic('alert', 'ic-16') + '<span>Elija al menos un hecho.</span></p>';
    if (m1) el.querySelector('#av-nombre').focus(); else if (m2) el.querySelector('#av-url').focus();
    return m1 || m2 || !n.hechos.length ? null : n;
  }

  /* ======================== Las acciones de las integraciones ======================== */
  Object.assign(C.acciones, {
    'in-desconectar': function (el) {
      var id = el.dataset.tipo, x = I()[id], f = fotoIn(), con = id === 'contador';
      x.conectada = false;
      anotarIn(con ? 'Desconectó a su contador' : 'Dejó de enviar la descarga programada', 'x');
      listoIn(con ? 'Desconectado. A su contador ya no le llega nada.' : 'Listo. La hoja ya no sale sola.', f, 'x');
    },
    'in-enviar-ahora': function (el) {
      var id = el.dataset.tipo, x = I()[id], f = fotoIn();
      x.envios.unshift({ fecha: C.ahora(), que: 'A pedido: ' + nombresHojas(id, x.hojas), a: x.correo });
      listoIn('Enviado a ' + x.correo + '. En la maqueta no sale nada de verdad.', f, 'send');
    },
    'in-banco-avisar': function () {
      var x = I(), f = fotoIn();
      x.banco.avisar = !x.banco.avisar;
      listoIn(x.banco.avisar ? 'Listo. Le avisaremos cuando pueda conectar su banco.' : 'Listo. Ya no le avisaremos.', f, 'bell');
    },
    'in-llave-nueva': function () {
      if (llavesActivas().length >= IN.llavesMax) { C.aviso('Ya tiene ' + IN.llavesMax + ' llaves activas. Revoque una para crear otra.', { icono: 'key-round' }); return; }
      panelLlave();
    },
    'in-llave-crear': function () {
      var el = document.querySelector('.panel'), nombre = el.querySelector('#ll-nombre').value.trim();
      if (error(el, 'll-nombre', !nombre ? 'Escriba para qué sistema es.' : '')) { el.querySelector('#ll-nombre').focus(); return; }
      var alcance = el.querySelector('#ll-ops [aria-checked="true"]').dataset.id, al = deLista(IN.alcances, alcance);
      C.cerrarTodo();
      // Crear una llave es de lo más delicado: pide el código que llega al correo
      C.dosPasos({ texto: 'Para crear una llave de acceso a su negocio, escriba el código de 6 números que le enviamos a su correo.', boton: 'Crear llave', fn: function () {
        var x = I(), f = fotoIn(), fin = String(x.siguiente).padStart(4, '0');
        var k = { id: 'k' + (x.siguiente++), nombre: nombre, alcance: alcance, creada: C.ahora(), quien: C.E.sesion.persona, ultimo: null, fin: fin, situacion: 'activa', estado: 'activo' };
        x.llaves.push(k);
        anotarIn('Creó la llave «' + nombre + '», ' + al.t.toLowerCase(), 'key-round');
        C.guardar(); repintar();
        // La llave se ve una sola vez. No se guarda: solo en qué termina
        C.dialogo('<div class="dialogo__cuerpo"><span class="sello-ok">' + C.ic('key-round', 'ic-28') + '</span><h2 tabindex="-1">Su llave está lista</h2>' +
          '<p class="medio">Cópiela ahora y guárdela en un lugar seguro. No la volveremos a mostrar.</p>' +
          '<div class="in-llave"><span class="mono" id="in-llave-texto">' + e(IN.llaveEjemplo + fin) + '</span><button class="btn btn-2" data-accion="in-llave-copiar">' + C.ic('copy') + '<span>Copiar</span></button></div>' +
          '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>Es una llave de ejemplo: en la maqueta no abre nada.</span></p>' +
          '<ul class="hechos">' + li('Para', e(nombre)) + li('Puede', e(al.t)) + '</ul>' +
          '<div class="botones"><button class="btn btn-2" data-accion="in-llave-deshacer">Deshacer</button><button class="btn btn-principal" style="flex:1" data-accion="cerrar-capa">Ya la guardé</button></div></div>', 'dialogo-chico');
        ultimaLlave = f;
      } });
    },
    'in-llave-copiar': function (el) {
      var t = document.getElementById('in-llave-texto');
      try { if (navigator.clipboard && t) navigator.clipboard.writeText(t.textContent).catch(function () { /* sin permiso: no pasa nada */ }); } catch (err) { /* nada */ }
      el.querySelector('span').textContent = 'Copiada';
    },
    'in-llave-deshacer': function () {
      var f = ultimaLlave;
      if (!f) { C.cerrarTodo(); return; }
      C.E.integrar = C.copia(f.integrar); C.guardar(); C.cerrarTodo(); repintar();
      C.aviso('Deshecho. La llave no se creó.', { icono: 'undo' });
    },
    'in-llave-revocar': function (el) {
      var k = I().llaves.find(function (x) { return x.id === el.dataset.id; }), f = fotoIn();
      k.situacion = 'revocada'; k.revocada = { fecha: C.ahora(), quien: C.E.sesion.persona };
      anotarIn('Revocó la llave «' + k.nombre + '»', 'ban');
      listoIn('Revocada. El sistema que la usaba ya no entra a su negocio.', f, 'ban');
    },
    'in-aviso-nuevo': function (el) { panelAviso(el.dataset.id ? avisoDe(el.dataset.id) : null); },
    'in-probar-aviso': function () {
      var el = document.querySelector('.panel'), n = leerAviso(el);
      if (!n) return;
      C.aviso('Le mandamos un aviso de prueba a esa dirección. En la maqueta no sale nada.', { icono: 'send' });
    },
    'in-aviso-guardar': function () {
      var el = document.querySelector('.panel'), n = leerAviso(el), a = el._id ? avisoDe(el._id) : null;
      if (!n) return;
      function guardar() {
        var x = I(), f = fotoIn();
        if (a) { Object.assign(a, n); anotarIn('Cambió el aviso a «' + n.nombre + '»', 'send'); }
        else { x.avisos.push(Object.assign({ id: 'w' + (x.siguiente++), situacion: 'activo', estado: 'activo', creado: C.ahora(), quien: C.E.sesion.persona }, n)); anotarIn('Agregó un aviso a «' + n.nombre + '»', 'send'); }
        listoIn(a ? 'Guardado.' : 'Agregado. Desde ahora le avisa a «' + n.nombre + '».', f, 'send');
      }
      // Que salgan datos a una dirección nueva pide el segundo paso
      if (!a || a.url !== n.url) { C.cerrarTodo(); C.dosPasos({ texto: 'Para que salgan datos de su negocio a esa dirección, escriba el código de 6 números que le enviamos a su correo.', boton: a ? 'Guardar' : 'Agregar', fn: guardar }); }
      else guardar();
    },
    'in-aviso-pausar': function (el) {
      var a = avisoDe(el.dataset.id), f = fotoIn(), on = a.situacion === 'activo';
      a.situacion = on ? 'pausa' : 'activo';
      anotarIn((on ? 'Pausó' : 'Reanudó') + ' el aviso a «' + a.nombre + '»', on ? 'pause' : 'play');
      listoIn(on ? 'En pausa. No le avisa hasta que lo reanude.' : 'Reanudado. Vuelve a avisarle.', f, on ? 'pause' : 'play');
    },
    'in-aviso-quitar': function (el) {
      var a = avisoDe(el.dataset.id), f = fotoIn();
      a.estado = 'eliminado';
      anotarIn('Quitó el aviso a «' + a.nombre + '»', 'x');
      listoIn('Lo quitamos. Lo que ya se envió queda en el historial.', f, 'x');
    },
    'in-reenviar': function (el) {
      var x = I(), v = x.envios.find(function (y) { return y.id === el.dataset.id; }), f = fotoIn();
      if (!v || !porReenviar(v)) return;
      x.envios.unshift({ id: 'e' + Date.now(), aviso: v.aviso, hecho: v.hecho, fecha: C.ahora(), ok: true, reenvio: v.id });
      listoIn('Reenviado. Esta vez sí llegó.', f, 'refresh');
    }
  });

  /* ======================== Avisos de pago en su celular: los pagos ========================
     Propuesta, se tomó de la referencia. Arriba, los pagos que no se unieron a ninguna venta, con
     «Unir a una venta» y «No es una venta». Abajo, los de hoy: monto, nombre, hora, por dónde y a qué
     venta se unió. Al lado, cómo está el celular y qué lee. La abre quien es dueño o confirma cobros. */
  // El cobro de la venta que pagó ese aviso: por el mismo celular, del mismo monto y todavía sin aviso
  function cobroCelular(v, monto) {
    return (v.cobros || []).find(function (c) { return !c.aviso && c.monto > 0 && esDelCelular(c.medio) && Math.abs(c.monto - monto) < 0.005; });
  }
  /* Las ventas a las que se puede unir un pago: las que se cobraron por el mismo celular, del mismo
     monto, hasta YP.unirMin minutos antes o después, en las sedes de quien mira, y que todavía no tienen
     su aviso. Primero las que siguen por confirmar; después, la más cercana a la hora del pago. */
  function candidatas(p, mapa) {
    var usadas = {}, m = C.miembro(C.E.sesion.persona), sedes = !m || m.sedes === 'todas' ? null : m.sedes;
    celular().pagos.forEach(function (q) { var v = q !== p && ventaDePago(q, mapa); if (v) usadas[v.id] = true; });
    function porConfirmar(v) { var c = cobroCelular(v, p.monto); return c && c.porConfirmar ? 1 : 0; }
    return C.E.ventas.filter(function (v) {
      return !v.anulada && !usadas[v.id] && Math.abs(v.fecha - p.fecha) <= YP.unirMin * MIN && (!sedes || sedes.indexOf(v.sede) >= 0) && !!cobroCelular(v, p.monto);
    }).sort(function (a, b) { return porConfirmar(b) - porConfirmar(a) || Math.abs(a.fecha - p.fecha) - Math.abs(b.fecha - p.fecha); });
  }
  function minuscula(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  // Un pago que espera: con la venta que puede ser, si hay una sola, y lo que se puede hacer
  function filaSuelto(p, mapa) {
    var vs = candidatas(p, mapa);
    return fila('smartphone', 'aviso', C.soles(p.monto) + ' de ' + e(p.nombre),
      '<span class="suave chico">' + e(C.diaHora(p.fecha)) + ', por ' + e(C.medio(p.medio).nombre) + '</span>' +
        (vs.length === 1 ? '<span class="medio chico">Puede ser la venta ' + e(vs[0].id) + ', de ' + e(punto(C.cliente(vs[0].cliente).nombre)) + '</span>' : ''),
      '<button class="btn btn-2" data-accion="yp-unir" data-id="' + e(p.id) + '">' + C.ic('link') + 'Unir a una venta</button>' +
        '<button class="enlace chico" data-accion="yp-no-venta" data-id="' + e(p.id) + '">No es una venta</button>');
  }
  // Un pago de hoy: a qué venta se unió, por qué no es una venta o que sigue sin unir
  function filaPago(p, mapa) {
    var v = ventaDePago(p, mapa), titulo = C.soles(p.monto) + ' de ' + e(p.nombre);
    var cuando = '<span class="suave chico">' + e(C.hora(p.fecha)) + ', por ' + e(C.medio(p.medio).nombre) + '</span>';
    if (v) return fila('link', 'ok', titulo, cuando + '<span class="medio chico">' + (p.unio ? 'Lo unió ' + e(C.persona(p.unio.quien).corto) + ' a las ' + e(C.hora(p.unio.fecha)) : 'Se unió en la caja') +
        (v.anulada ? '. La venta se anuló' : '') + '</span>',
      enlace('venta-' + v.id, 'Venta ' + v.id) || '<span class="medio chico">Venta ' + e(v.id) + '</span>');
    if (p.noVenta) return fila('ban', '', titulo, cuando + '<span class="medio chico">No es una venta: ' + e(minuscula(p.noVenta.motivo)) + '. Lo anotó ' + e(C.persona(p.noVenta.quien).corto) + '</span>',
      '<button class="enlace chico" data-accion="yp-volver" data-id="' + e(p.id) + '">Volver a revisarlo</button>', 'in-apagada');
    return fila('smartphone', 'aviso', titulo, cuando, C.estadoHTML({ t: 'Sin unir', tono: 'aviso', ic: 'alert' }));
  }
  C.ruta('integracion-celular', function () {
    var x = celular(), mapa = mapaVentas(), u = ultimoAviso(), n = sinSenal();
    var sueltos = x.pagos.filter(function (p) { return libre(p, mapa); }).sort(function (a, b) { return a.fecha - b.fecha; });
    var hoy = x.pagos.filter(function (p) { return p.estado !== 'eliminado' && C.diasHasta(p.fecha) === 0; }).sort(function (a, b) { return b.fecha - a.fecha; });
    var total = hoy.reduce(function (a, p) { return a + p.monto; }, 0);
    var conectar = '<button class="btn btn-principal" data-accion="yp-conectar">' + C.ic('smartphone') + 'Conectar</button>';
    var enc = C.encabezado({ volver: abre('integraciones') ? ['integraciones', 'Integraciones'] : ['inicio', 'Inicio'], titulo: 'Avisos de pago en su celular',
      bajada: 'Los pagos por ' + e(porDonde()) + ' que llegan al celular del negocio.',
      acciones: x.conectado ? '<button class="btn btn-2" data-accion="yp-desconectar">' + C.ic('x') + 'Desconectar</button>' : '' });
    // Todavía no se conecta nunca: qué es y cómo se conecta
    if (!x.conectado && !x.pagos.length) {
      C.pantalla({ titulo: 'Avisos de pago en su celular', activo: 'ajustes', html: '<div class="pagina pagina-estrecha">' + enc + '<div class="tarjeta-plana">' +
        C.vacio({ icono: 'smartphone', titulo: 'Su celular todavía no está conectado', texto: 'Conéctelo en tres pasos y la caja sabrá cuando le pagan por ' + e(porDonde()) + '. ' + e(YP.cliente) +
          (puedeCambiar() ? '' : ' Lo conecta quien es dueño del negocio, en Integraciones.'), boton: conectar }) + '</div></div>' });
      return;
    }
    var banda = !x.conectado ? '<div class="aviso aviso-fila">' + C.ic('plug', 'ic-16') + '<span>El celular no está conectado: la caja no espera los avisos y se cobra con el número de operación.</span>' + conectar + '</div>'
      : n ? '<p class="aviso">' + C.ic('wifi-off', 'ic-16') + '<span>El celular del negocio no da señal desde hace ' + e(duracion(n)) + '. Mientras no vuelva, la caja no se entera de los pagos. Revise que esté prendido y con internet.</span></p>' : '';
    var resumen = '<p class="au-resumen"><b>' + (hoy.length ? C.cuenta(hoy.length, 'pago llegó hoy', 'pagos llegaron hoy') + ', ' + C.soles(total) : 'Hoy todavía no llega ningún pago') + '.</b> ' +
      (sueltos.length ? C.cuenta(sueltos.length, 'está sin unir a una venta', 'están sin unir a una venta') + '.' : hoy.length ? 'Cada uno tiene su venta o su motivo.' : '') + PROPUESTA + '</p>';
    var secSueltos = sueltos.length ? '<section class="bloque"><div class="au-cab"><h2>Sin unir a una venta</h2><p class="medio chico">Llegaron al celular y todavía no se sabe de qué venta son.</p></div>' +
      '<div class="tarjeta-plana lista-simple">' + sueltos.map(function (p) { return filaSuelto(p, mapa); }).join('') + '</div></section>' : '';
    var secHoy = '<section class="bloque"><h2>Los de hoy</h2>' + (hoy.length ? '<div class="tarjeta-plana lista-simple">' + hoy.map(function (p) { return filaPago(p, mapa); }).join('') + '</div>'
      : '<div class="tarjeta-plana"><div class="vacio-lineas">' + C.ic('inbox') + '<span>Hoy todavía no llega ningún pago. Aquí verá cada uno, con su venta.</span></div></div>') + '</section>';
    var lado = '<section class="tarjeta bloque"><div class="rol-cab"><span class="tarea__ico">' + C.ic('smartphone') + '</span><div><h2>Cómo está</h2>' + C.estadoHTML(estadoCelular()) + '</div></div>' +
      '<ul class="hechos">' + (x.conectado ? li('Cuál', e(x.equipo || lugarCelular().detalle || '')) + li('Desde', e(C.fecha(x.desde)) + ', lo conectó ' + e(C.persona(x.quien).corto)) : '') +
        li('Último aviso', u ? e(C.diaHora(u.fecha)) : 'Todavía no llega ninguno') + li('Qué lee', e(YP.lee)) + li('Nunca lee', e(YP.nuncaLee)) + '</ul>' +
      '<p class="medio chico">' + e(YP.cliente) + '</p></section>' +
      (x.conectado ? '<section class="tarjeta bloque"><h2>Para probar en la maqueta</h2><p class="medio chico">Aquí no llega ningún aviso de verdad: simúlelo.</p><div class="botones">' +
        '<button class="btn btn-2" data-accion="yp-simular-pago">' + C.ic('smartphone') + 'Simular un pago</button>' +
        '<button class="btn btn-2" data-accion="yp-simular-senal">' + C.ic(x.sinSenalDesde ? 'refresh' : 'wifi-off') + (x.sinSenalDesde ? 'Volver la señal' : 'Simular que no hay señal') + '</button></div></section>' : '');
    C.pantalla({ titulo: 'Avisos de pago en su celular', activo: 'ajustes',
      html: '<div class="pagina">' + enc + banda + resumen + '<div class="dos-col"><div class="bloque">' + secSueltos + secHoy + '</div><aside class="bloque au-lado">' + lado + '</aside></div></div>' });
  });

  /* La foto de antes, para el Deshacer: los pagos y, si se tocó una venta, sus cobros, su historial y
     lo que había por resolver */
  function fotoYP(v) {
    var E = C.E;
    return C.copia({ pagosCelular: E.pagosCelular, venta: v ? { id: v.id, cobros: v.cobros, historial: v.historial } : null,
      porResolver: v ? E.porResolver || [] : null, resueltos: v ? E.resueltos || [] : null });
  }
  function listoYP(texto, f, icono) {
    C.guardar(); C.cerrarTodo(); repintar();
    C.aviso(texto, { icono: icono || 'circle-check', boton: 'Deshacer', fn: function () {
      var E = C.E, v = f.venta && C.venta(f.venta.id);
      E.pagosCelular = C.copia(f.pagosCelular);
      if (v) { v.cobros = C.copia(f.venta.cobros); v.historial = C.copia(f.venta.historial); E.porResolver = C.copia(f.porResolver); E.resueltos = C.copia(f.resueltos); }
      C.guardar(); C.cerrarTodo(); repintar();
    } });
  }
  // Si la venta esperaba en «Por resolver» que alguien confirmara su cobro, queda resuelta como en Inicio
  function resolverPorConfirmar(v, c, quien, fecha) {
    var E = C.E, x = (E.porResolver || []).find(function (k) { return k.tipo === 'por-confirmar' && k.venta === v.id; });
    if (!x) return;
    E.porResolver = E.porResolver.filter(function (k) { return k !== x; });
    (E.resueltos = E.resueltos || []).unshift(Object.assign({}, x, { titulo: 'Confirme un ' + C.medio(c.medio).nombre + ' de ' + C.soles(x.monto),
      resuelto: { como: 'Llegó: queda cobrado', motivo: 'Llegó el aviso al celular del negocio', quien: quien, fecha: fecha, autorizo: null } }));
  }
  function cabPago(p) { return '<p class="medio">' + C.soles(p.monto) + ' de ' + e(p.nombre) + ', ' + e(C.diaHora(p.fecha).toLowerCase()) + ', por ' + e(C.medio(p.medio).nombre) + '.</p>'; }
  // Conectar en tres pasos: instalar la app, darle permiso de leer los avisos y probar con un pago chico
  function panelConectar() {
    var paso = 1, prueba = null, l = lugarCelular(), ms = mediosCelular();
    var pasos = ['Instale la app', 'Dele permiso', 'Pruebe con ' + C.soles(YP.montoPrueba)];
    var el = C.panel({ titulo: 'Conectar el celular del negocio', html: '<div class="bloque" id="yp-wiz"></div>', pie: '<div class="botones au-pie" id="yp-wiz-pie"></div>',
      alMontar: function (p) {
        p.addEventListener('click', function (ev) {
          var b = ev.target.closest('[data-yp-paso]');
          if (!b) return;
          // En la maqueta el pago de prueba se simula: llega de alguien del negocio, por el primer medio del celular
          if (b.dataset.ypPaso === 'simular') prueba = p._prueba = { fecha: C.ahora(), monto: YP.montoPrueba, medio: ms[0].id, nombre: nombreSimulado() };
          else paso = +b.dataset.ypPaso;
          pintar(b.dataset.ypPaso !== 'simular');
        });
      } });
    function pintar(foco) {
      var nav = '<nav class="pasos" aria-label="Pasos para conectar"><ol>' + pasos.map(function (t, i) {
        var k = i + 1;
        return '<li class="' + (k < paso ? 'hecho' : k === paso ? 'actual' : '') + '"' + (k === paso ? ' aria-current="step"' : '') + '><span class="n">' + (k < paso ? C.ic('check', 'ic-16') : k) + '</span>' + e(t) + '</li>';
      }).join('') + '</ol></nav>', cuerpo, pie;
      if (paso === 1) {
        cuerpo = '<h3 tabindex="-1">Instale la app en el celular del negocio</h3>' +
          '<p class="medio">Es el celular donde le llegan los pagos por ' + e(porDonde()) + (l.detalle ? ': <b class="peso">' + e(l.detalle) + '</b>' : '') + '. Busque «Coddvisor» en la tienda de apps de ese celular.</p>' +
          '<div class="campo"><span class="campo__rotulo">Al abrirla, escriba este código</span><span class="yp-codigo mono">' + e(YP.codigoEjemplo) + '</span>' +
          '<span class="campo__nota">Es un código de ejemplo: en la maqueta no se conecta nada.</span></div>';
        pie = '<button class="btn btn-principal" data-yp-paso="2">Ya la instalé</button>';
      } else if (paso === 2) {
        cuerpo = '<h3 tabindex="-1">Dele permiso para leer los avisos</h3>' +
          '<p class="medio">La app le pide permiso para leer los avisos de ese celular. Toque «Permitir».</p>' +
          '<ul class="hechos">' + li('Lee', e(YP.lee)) + li('Nunca lee', e(YP.nuncaLee)) + '</ul>' +
          '<p class="aviso info">' + C.ic('info', 'ic-16') + '<span>' + e(YP.cliente) + '</span></p>';
        pie = '<button class="btn btn-2" data-yp-paso="1">Atrás</button><button class="btn btn-principal" data-yp-paso="3">Ya le di permiso</button>';
      } else {
        cuerpo = '<h3 tabindex="-1">Pruebe con un pago de ' + C.soles(YP.montoPrueba) + '</h3>' +
          '<p class="medio">Pídale a alguien que le pague ' + C.soles(YP.montoPrueba) + ' por ' + e(porDonde()) + ' a ese celular.</p>' +
          '<div class="yp-caja" role="status" aria-live="polite">' + (prueba
            ? '<div class="yp-espera yp-llego"><span class="tarea__ico tono-ok">' + C.ic('circle-check') + '</span><span class="yp-espera__texto"><b>Llegó ' + C.soles(prueba.monto) + ' de ' + e(prueba.nombre) + '</b>' +
              '<span class="medio chico">Funciona. Toque «Terminar» y queda conectado.</span></span></div>'
            : '<div class="yp-espera"><span class="yp-espera__punto" aria-hidden="true"></span><span class="yp-espera__texto"><b>Esperando el pago de ' + C.soles(YP.montoPrueba) + '…</b>' +
              '<span class="medio chico">Cuando llegue al celular, sale aquí.</span></span><span class="yp-espera__acciones"><button type="button" class="enlace chico" data-yp-paso="simular">Simular el pago de prueba</button></span></div>') + '</div>';
        pie = '<button class="btn btn-2" data-yp-paso="2">Atrás</button>' + (prueba ? '<button class="btn btn-principal" data-accion="yp-conectar-ok">Terminar</button>' : '');
      }
      el.querySelector('#yp-wiz').innerHTML = nav + cuerpo;
      el.querySelector('#yp-wiz-pie').innerHTML = pie;
      if (foco) el.querySelector('#yp-wiz h3').focus();
    }
    pintar(false);
  }
  function panelUnir(p) {
    var vs = candidatas(p, mapaVentas()), cerca = duracion(YP.unirMin);
    var html = '<div class="form-datos">' + cabPago(p) + (vs.length
      ? '<div class="campo"><span class="campo__rotulo" id="un-rot">¿De qué venta es?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="un-rot" id="un-ops">' + vs.map(function (v, i) {
          var c = cobroCelular(v, p.monto);
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (i === 0) + '" data-id="' + e(v.id) + '"><span class="opcion__texto"><b>Venta ' + e(v.id) + '</b>' +
            '<span>' + e(C.cliente(v.cliente).nombre) + ', ' + e(C.hora(v.fecha)) + ', por ' + e(C.medio(c.medio).nombre) + '. La cobró ' + e(C.persona(v.cobro || v.vendedor).corto) + ' en ' + e(C.sede(v.sede).nombre) + '.</span>' +
            (c.porConfirmar ? C.estadoHTML({ t: 'Por confirmar: al unirla, queda cobrada', tono: 'aviso', ic: 'clock' }) : '') + '</span></button>';
        }).join('') + '</div></div>' +
        '<p class="campo__nota">Salen las ventas de ' + C.soles(p.monto) + ' por ' + e(porDonde()) + ', de hasta ' + e(cerca) + ' antes o después, que todavía no tienen su aviso.</p>'
      : '<div class="vacio-lineas">' + C.ic('search') + '<span>No hay ventas de ' + C.soles(p.monto) + ' por ' + e(porDonde()) + ' de hasta ' + e(cerca) + ' antes o después. Si no es una venta, dígalo y queda anotado.</span></div>') + '</div>';
    var el = C.panel({ titulo: 'Unir a una venta', html: html,
      pie: vs.length ? '<button class="btn btn-principal btn-ancho" data-accion="yp-unir-ok">Unir a esta venta</button>'
        : '<button class="btn btn-2 btn-ancho" data-accion="yp-no-venta" data-id="' + e(p.id) + '">No es una venta</button>',
      alMontar: function (x) { radios(x); } });
    el._id = p.id;
  }
  function panelNoVenta(p) {
    var el = C.panel({ titulo: 'No es una venta',
      html: '<div class="form-datos">' + cabPago(p) +
        '<div class="campo"><span class="campo__rotulo" id="nv-rot">¿Qué es?</span><div class="opciones opciones-lista" role="radiogroup" aria-labelledby="nv-rot" id="nv-ops">' + YP.motivosNoVenta.map(function (m, i) {
          return '<button type="button" class="opcion opcion-alta" role="radio" aria-checked="' + (i === 0) + '" data-i="' + i + '"><span class="opcion__texto"><b>' + e(m.t) + '</b></span></button>';
        }).join('') + '</div></div>' +
        '<div class="campo" id="nv-otro-caja" hidden><label for="nv-otro">Cuéntelo en pocas palabras</label><input class="control" id="nv-otro" maxlength="80" autocomplete="off">' +
          '<div class="campo__msg" id="nv-otro-msg" aria-live="polite"></div></div>' +
        '<p class="campo__nota">El pago no se borra: queda en la lista con su motivo y lo puede volver a revisar.</p></div>',
      pie: '<button class="btn btn-principal btn-ancho" data-accion="yp-no-venta-ok">Guardar</button>',
      alMontar: function (x) {
        radios(x, function (b) {
          var escribe = !!YP.motivosNoVenta[+b.dataset.i].escribe;
          x.querySelector('#nv-otro-caja').hidden = !escribe;
          if (escribe) x.querySelector('#nv-otro').focus();
        });
      } });
    el._id = p.id;
  }

  /* ======================== Avisos de pago en su celular: las acciones ======================== */
  Object.assign(C.acciones, {
    'yp-conectar': function () { panelConectar(); },
    'yp-conectar-ok': function () {
      var el = document.querySelector('.panel'), prueba = el && el._prueba;
      if (!prueba) return;
      var x = celular(), f = fotoYP(), yo = C.E.sesion.persona, ahora = C.ahora();
      x.conectado = true; x.desde = ahora; x.quien = yo; x.sinSenalDesde = null; x.equipo = lugarCelular().detalle || '';
      // El pago de prueba también llegó al celular: queda en la lista, anotado como que no es una venta
      x.pagos.push({ id: 'yp' + (x.siguiente++), fecha: prueba.fecha, monto: prueba.monto, medio: prueba.medio, nombre: prueba.nombre, estado: 'activo',
        noVenta: { motivo: YP.motivoPrueba, quien: yo, fecha: ahora } });
      x.cambios.unshift({ fecha: ahora, quien: yo, texto: 'Conectó el celular del negocio para los avisos de pago', icono: 'smartphone' });
      listoYP('Conectado. Desde ahora la caja sabe cuando le pagan por ' + porDonde() + '.', f, 'smartphone');
    },
    'yp-desconectar': function () {
      var x = celular(), f = fotoYP();
      x.conectado = false; x.sinSenalDesde = null;
      x.cambios.unshift({ fecha: C.ahora(), quien: C.E.sesion.persona, texto: 'Desconectó el celular del negocio', icono: 'x' });
      listoYP('Desconectado. La caja ya no espera los avisos: se cobra con el número de operación, como antes.', f, 'x');
    },
    'yp-unir': function (el) { var p = pagoDe(el.dataset.id); if (p && libre(p)) { C.cerrarTodo(); panelUnir(p); } },
    'yp-unir-ok': function () {
      var el = document.querySelector('.panel'), p = el && pagoDe(el._id), b = el && el.querySelector('#un-ops [aria-checked="true"]');
      var v = b && C.venta(b.dataset.id), c = v && cobroCelular(v, p.monto);
      if (!p || !v || !c) return;
      var f = fotoYP(v), quien = C.E.sesion.persona, ahora = C.ahora(), medio = C.medio(p.medio).nombre;
      p.venta = v.id; p.unio = { quien: quien, fecha: ahora };
      // El cobro queda como el que cierra la caja con el aviso: qué aviso y lo que mostró
      c.aviso = p.id; c.avisoDe = { nombre: p.nombre, fecha: p.fecha };
      v.historial.push({ fecha: ahora, texto: 'Se unió el aviso de ' + medio + ' de ' + p.nombre + ' por ' + C.soles(p.monto) + ', que llegó al celular del negocio a las ' + C.hora(p.fecha), quien: quien });
      // Si su cobro estaba por confirmar, el aviso es la prueba de que llegó (lo hace quien puede confirmar cobros)
      var conf = !!c.porConfirmar && C.yoPuedo('confirmar-cobro');
      if (conf) {
        delete c.porConfirmar; c.confirmo = quien;
        v.historial.push({ fecha: ahora, texto: 'Confirmó que llegó el ' + C.medio(c.medio).nombre + ': llegó el aviso al celular del negocio', quien: quien });
        resolverPorConfirmar(v, c, quien, ahora);
      }
      listoYP('Unido a la venta ' + v.id + '.' + (conf ? ' Su cobro ya no está por confirmar.' : ''), f, 'link');
    },
    'yp-no-venta': function (el) { var p = pagoDe(el.dataset.id); if (p && libre(p)) { C.cerrarTodo(); panelNoVenta(p); } },
    'yp-no-venta-ok': function () {
      var el = document.querySelector('.panel'), p = el && pagoDe(el._id), b = el && el.querySelector('#nv-ops [aria-checked="true"]');
      if (!p || !b) return;
      var m = YP.motivosNoVenta[+b.dataset.i], motivo = m.t;
      if (m.escribe) {
        motivo = el.querySelector('#nv-otro').value.trim();
        if (error(el, 'nv-otro', !motivo ? 'Escriba qué es. Queda anotado con el pago.' : '')) { el.querySelector('#nv-otro').focus(); return; }
      }
      var f = fotoYP();
      p.noVenta = { motivo: motivo, quien: C.E.sesion.persona, fecha: C.ahora() };
      listoYP('Anotado: no es una venta. El pago queda en la lista con su motivo.', f, 'ban');
    },
    'yp-volver': function (el) {
      var p = pagoDe(el.dataset.id);
      if (!p || !p.noVenta) return;
      var f = fotoYP();
      // Lo que se dijo antes no se borra: queda en «antes», con quién y cuándo
      (p.antes = p.antes || []).push(p.noVenta);
      delete p.noVenta;
      listoYP('Listo. El pago vuelve a estar sin unir a una venta.', f, 'undo');
    },
    'yp-simular-pago': function () {
      var x = celular();
      if (!x.conectado) return;
      if (sinSenal()) { C.aviso('El celular no da señal: el aviso llega cuando vuelva. Toque «Volver la señal».', { icono: 'wifi-off' }); return; }
      var f = fotoYP(), ms = mediosCelular(), i = x.pagos.length, m = ms[i % ms.length];
      var p = nuevoPago(YP.montosEjemplo[i % YP.montosEjemplo.length], m.id, nombreSimulado());
      listoYP('Llegó ' + C.soles(p.monto) + ' de ' + p.nombre + ' por ' + m.nombre + '. Es un aviso de ejemplo.', f, 'smartphone');
    },
    'yp-simular-senal': function () {
      var x = celular(), f = fotoYP(), habia = !!x.sinSenalDesde;
      x.sinSenalDesde = habia ? null : C.ahora() - YP.sinSenalEjemploMin * MIN;
      listoYP(habia ? 'Volvió la señal. Los avisos llegan de nuevo.' : 'Listo: el celular no da señal desde hace ' + duracion(YP.sinSenalEjemploMin) + '. Es de ejemplo.', f, habia ? 'smartphone' : 'wifi-off');
    }
  });
})();
