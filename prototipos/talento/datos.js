/* Coddvisor Talento, prototipo: los datos que pueden variar.
   Nada de esto va escrito en las pantallas: oficios, plantillas, distritos,
   plazos, límites y mensajes automáticos son datos. En el módulo real vivirán
   en la base (catálogos con vigencia) y en el catálogo de textos es-PE.json.
   Las cifras de este archivo son de ejemplo y las decide el fundador. */

window.TALENTO_DATOS = {
  pais: {
    nombre: 'Perú',
    idioma: 'es-PE',
    moneda: 'PEN',
    prefijoTelefono: '51',
    digitosCelular: 9,
    digitosRuc: 11,
    // Forma del RUC: once dígitos y un dígito verificador (los mismos factores
    // que revisa sistema/paquetes/pe). La consulta real a SUNAT queda para después.
    factoresRuc: [5, 4, 3, 2, 7, 6, 5, 4, 3, 2],
  },

  // Los planes del negocio. Lo que cambia por plan es un dato, nunca un «si el plan es…».
  // Publicar o renovar un aviso usa una publicación. En el plan gratis vuelven el día 1 de
  // cada mes; un plan pagado dura 30 días desde que se paga. Ver y hablar con los
  // postulantes no se cuenta ni se cobra en ningún plan. Los precios son de ejemplo, con
  // IGV incluido, para probar con dueños: los decide el fundador.
  // Por qué estas cifras (arquitectura/propuestas/talento.md, «Los planes»): el precio por
  // publicación baja con el volumen (S/ 19 suelta, S/ 4.08 en Contrata seguido, S/ 3.30 en
  // Varias sedes) y cada plan conviene desde unas 3 publicaciones sueltas.
  planes: [
    {
      clave: 'gratis', nombre: 'Gratis', precioMensual: 0, publicacionesPorMes: 3,
      derechos: { personasQueRevisan: 1, cifrasDelAviso: false, plantillasPropias: false, porSede: false },
      para: 'Para quien contrata de vez en cuando.',
      incluye: ['3 publicaciones al mes', 'Conozca a todos los que postulan, sin pagar', 'Chat con quienes postulan', 'Una persona revisa los postulantes'],
    },
    {
      clave: 'seguido', nombre: 'Contrata seguido', precioMensual: 49, publicacionesPorMes: 12,
      derechos: { personasQueRevisan: 3, cifrasDelAviso: true, plantillasPropias: true, porSede: false },
      para: 'Para el negocio que siempre está buscando gente: restaurantes, tiendas, reparto.',
      incluye: ['12 publicaciones al mes', 'Hasta 3 personas del negocio revisan postulantes', 'Plantillas de aviso propias', 'Todo lo del plan gratis'],
    },
    {
      clave: 'sedes', nombre: 'Varias sedes', precioMensual: 99, publicacionesPorMes: 30,
      derechos: { personasQueRevisan: 10, cifrasDelAviso: true, plantillasPropias: true, porSede: true },
      para: 'Para el negocio con dos o más locales.',
      incluye: ['30 publicaciones al mes', 'Hasta 10 personas, cada una con su sede', 'Avisos y postulantes ordenados por sede', 'Todo lo del plan Contrata seguido'],
    },
  ],
  // Lo que cada plan permite ver o hacer, como datos (R-54 del ERP: el programa pregunta por el
  // derecho, nunca por el nombre del plan). Lo que ningún plan cobra está en «siempreGratis»:
  // ver y hablar con todos los postulantes, las cifras de respuesta, las opiniones y el orden
  // de la lista. Lo que sí cambia por plan es capacidad (publicaciones, personas, sedes) y
  // comodidad (cifras de cada aviso, plantillas), nunca la limpieza ni el orden.
  derechosDeLosPlanes: [
    { texto: 'Publicaciones al mes', ejemplo: 'publicacionesPorMes', numero: true, enPrototipo: true },
    { texto: 'Personas del negocio que revisan postulantes', derecho: 'personasQueRevisan', numero: true, enPrototipo: true },
    { texto: 'Cifras de cada aviso: vistas y cuántos postulan', derecho: 'cifrasDelAviso', enPrototipo: true },
    { texto: 'Plantillas de aviso propias', derecho: 'plantillasPropias', enPrototipo: false },
    { texto: 'Avisos y postulantes ordenados por sede', derecho: 'porSede', enPrototipo: false },
  ],

  // Pagar solo cuando se necesita: una publicación más, sin cambiar de plan.
  publicacionSuelta: { precio: 19 },
  // La portada habla distinto según quién mira: quien busca trabajo o un negocio.
  // «Talento», en singular, sirve a los dos: el negocio lo busca y la persona lo tiene.
  // El rótulo de cada lado lo dice (decisión del 28-nov-2026).
  portada: {
    postulante: {
      ojo: 'Muestre su talento y consiga trabajo cerca de casa',
      titulo: 'Trabajo cerca de usted,', resalte: 'con el sueldo a la vista.',
      bajada: 'Postular no le cuesta nada. Hágalo desde su celular y sepa siempre en qué va su postulación.',
      pasosTitulo: 'Postular le toma un minuto',
      pasos: [
        ['buscar', 'Busque sin cuenta', 'Filtre por distrito, horario y tipo de puesto. Cada aviso trae el sueldo.'],
        ['rayo', 'Postule en un minuto', 'Entre con su cuenta de Google. Un perfil rápido, y el CV solo si lo tiene.'],
        ['chat', 'Sepa en qué va', 'Vista, le interesa, entrevista. Si el negocio no responde, se lo decimos.'],
      ],
    },
    empresa: {
      ojo: 'Encuentre talento cerca de su negocio',
      titulo: 'Encuentre a quien necesita su negocio.', resalte: 'Conocer a quienes postulan es gratis.',
      bajada: 'Publique en 3 minutos, vea a todos los que postulan y respóndales desde su celular.',
      pasosTitulo: 'Contratar le toma tres pasos',
      pasos: [
        ['maletin', 'Publique en 3 minutos', 'Elija el puesto y la plantilla arma el aviso. Solo pone el sueldo y el horario.'],
        ['corazon', 'Revise con un gesto', 'Me interesa, no esta vez o contratar. Cada gesto le avisa a la persona.'],
        ['check', 'Contrate y avise a los demás', 'Al cerrar el aviso, quienes no quedaron reciben un mensaje amable.'],
      ],
    },
  },

  // Los nombres de los productos, en un solo lugar. «Talento» es esta bolsa; el ERP es el
  // sistema de gestión. La explicación acompaña al nombre la primera vez: el dueño no tiene
  // por qué saber qué es un ERP (EX-01).
  productos: {
    talentoDireccion: 'talento.coddvisor.com', // decidido el 28-nov-2026: subdominio y nombre propios
    erp: 'Coddvisor ERP',
    erpExplicado: 'el sistema con el que vende, cobra y lleva su caja',
  },
  // Quien ya usa Coddvisor ERP suma publicaciones sin pagar aparte.
  conCoddvisorERP: { publicacionesExtraPorMes: 10 },
  // Lo que no se cobra en ningún plan. Es la promesa.
  siempreGratis: ['Postular, para quien busca trabajo', 'Conocer, filtrar y hablar con todos los que postulan', 'Las cifras de respuesta y las opiniones: nadie paga por mejorar su nota', 'El orden de la lista: nadie paga por salir arriba'],
  // Cómo se paga. «enFrase» es como se escribe dentro de una oración.
  // Cada medio dice qué datos pide y si el pago se confirma al instante o después. Yape y Plin no
  // permiten cobros automáticos: por eso nada se cobra solo y cada renovación es un pago nuevo.
  mediosDePago: [
    { clave: 'yape', texto: 'Yape', enFrase: 'Yape', campos: 'celularYCodigo' },
    { clave: 'plin', texto: 'Plin', enFrase: 'Plin', campos: 'celularYCodigo' },
    { clave: 'tarjeta', texto: 'Tarjeta de débito o crédito', enFrase: 'tarjeta de débito o crédito', campos: 'tarjeta' },
    { clave: 'transferencia', texto: 'Transferencia o depósito', enFrase: 'transferencia o depósito', campos: 'operacion', seConfirmaDespues: true },
  ],
  // Los dos comprobantes. La factura pide RUC: solo la puede pedir un negocio con RUC verificado.
  comprobantes: [
    { clave: 'boleta', texto: 'Boleta', serie: 'B001' },
    { clave: 'factura', texto: 'Factura', serie: 'F001', pideRuc: true },
  ],
  estadosDePago: {
    pagado: { texto: 'Pagado', clase: 'etiqueta-correcta' },
    pendiente: { texto: 'Esperando confirmación', clase: 'etiqueta-aviso' },
    fallido: { texto: 'No se cobró', clase: 'etiqueta-error' },
  },
  // Lo que el prototipo toma como pago rechazado, para probar el camino malo sin cobrar nada.
  pruebasDePago: { codigoRechazado: '000000', tarjetaRechazada: '4000000000000002', tarjetaBuena: '4111111111111111' },
  // La cuenta de ejemplo para depositar. No es una cuenta real.
  cuentaDeEjemplo: { banco: 'Banco de ejemplo', cci: '002-000-000000000000-00', titular: 'Coddvisor (cuenta de ejemplo)' },

  // El sueldo mínimo es un parámetro legal con norma y vigencia (en el sistema real,
  // nucleo.parametro_legal). S/ 1,230 desde el 1-oct-2026 (DS 015-2026-TR); el decreto
  // fija S/ 1,300 en un segundo tramo durante el primer semestre de 2027.
  // De él salen el mínimo por día (mensual entre 30) y por hora (por día entre 8), y el de
  // la jornada nocturna, que la ley sube un 35 % (DS 007-2002-TR, artículo 8).
  sueldoMinimo: {
    mensual: 1230, desde: '1 de octubre de 2026', norma: 'DS 015-2026-TR',
    diasDelMes: 30, horasDelDia: 8, recargoNocturno: 0.35,
  },
  // Cuántas horas al día se toman para el mínimo de cada horario. «porMes» dice si un sueldo
  // mensual en ese horario se puede comparar con el mínimo; si no (por horas, fines de
  // semana), se compara el pago por hora o por día. «avisarBajoElMinimo»: a medio tiempo se
  // permite el proporcional, pero si son 4 horas o más al día SUNAFIL ha pedido el mínimo
  // completo. Lo confirma un abogado antes de salir (arquitectura/propuestas/talento.md).
  horasPorJornada: {
    'Tiempo completo': { horas: 8, porMes: true },
    'Por turnos': { horas: 8, porMes: true },
    'Hasta 6 horas al día': { horas: 6, porMes: true },
    'Medio tiempo': { horas: 4, porMes: true, avisarBajoElMinimo: true },
    'Fines de semana': { horas: 8, porMes: false },
    'Por horas': { horas: null, porMes: false },
  },

  // Dónde se trabaja. La dirección exacta solo la ve quien postula; el aviso muestra el distrito.
  modalidades: [
    { clave: 'presencial', texto: 'Presencial', explica: 'Se trabaja en el local.', pideDireccion: true },
    { clave: 'hibrido', texto: 'Híbrido', explica: 'Unos días en el local y otros desde casa.', pideDireccion: true },
    { clave: 'remoto', texto: 'Remoto', explica: 'Desde casa. El distrito dice de qué zona busca a la persona.', pideDireccion: false },
  ],
  // Un aviso puede ofrecer el mismo puesto de varias formas: tiempo completo, medio tiempo,
  // por horas o prácticas, cada una con su pago y sus vacantes. Quien postula elige una.
  maximoOpcionesPorAviso: 4,
  // Cuántas personas busca un aviso, dicho a cada lado (decisión del 6-dic-2026: «vacante» no sale
  // en pantalla; adentro el dato sigue llamándose «vacantes»). A quien busca no se le dice «su
  // equipo»; al dueño no se le dice «equipo» para esto (ya es «Mi equipo», quienes revisan).
  personasDelAviso: {
    seaParte: 'Sea parte de {negocio}',
    una: 'Buscan una persona para el equipo.',
    varias: 'Buscan {n} personas para el equipo.',
    yaEligieron: 'Ya eligieron a {k}. Buscan {m} más.',
    yaEligieronUnaMas: 'Ya eligieron a {k}. Buscan una más.',
    opcionUna: '1 persona',
    opcionVarias: '{n} personas',
    pregunta: '¿Cuántas personas necesita?',
    panel: '{puesto}: contrató a {k} de {n}. Le faltan {m}.',
    panelUnaMas: '{puesto}: contrató a {k} de {n}. Busca una persona más.',
    panelCompleto: '{puesto}: contrató a las {n} personas. ¿Cierra el aviso?',
    panelCompletoUna: '{puesto}: contrató a la persona que buscaba. ¿Cierra el aviso?',
    botonPostular: 'Quiero postular',
  },

  // Cómo se comprueba que el negocio es real antes de que publique (decisión del 28-nov-2026).
  // Dos caminos: con RUC se coteja con SUNAT y publica al momento; sin RUC, una persona del
  // equipo revisa los datos del dueño y la dirección del local. Los cuatro filtros del 1-dic-2026
  // (talento.md, «Una sola versión»): el RUC activo y habido, el celular confirmado por un
  // WhatsApp que envía el dueño, una persona de Coddvisor que lee el primer aviso y los reportes.
  // El correo es solo un segundo contacto: un correo se crea en un minuto. No se pide el DNI: sin
  // una fuente legal para cotejarlo no verifica nada. Tampoco se coteja el nombre de un RUC 10:
  // el padrón no guarda nombres de personas. Nunca se pide la Clave SOL.
  verificacion: {
    caminos: [
      { clave: 'ruc', texto: 'Sí, tiene RUC', nota: 'Lo revisamos en SUNAT al momento y puede publicar hoy.' },
      { clave: 'sinRuc', texto: 'Todavía no tiene RUC', nota: 'Una persona de Coddvisor revisa sus datos antes de que publique.' },
    ],
    // El cargo dice qué relación tiene con el negocio quien publica. Los que «representan»
    // pueden verificarse al momento si el RUC está activo y habido; los de apoyo (quien administra
    // o encarga, no quien firma) siempre pasan por una persona de Coddvisor, que confirma con el
    // titular que pueden publicar en su nombre. «Otro cargo» se escribe y va a la cola de
    // sugerencias (más abajo): el equipo decide si pasa a la lista.
    cargos: [
      { clave: 'titular', texto: 'Titular o dueño', representa: true },
      { clave: 'gerente', texto: 'Gerente general', representa: true },
      { clave: 'representante', texto: 'Representante legal', representa: true },
      { clave: 'socio', texto: 'Socio o accionista', representa: true },
      { clave: 'administrador', texto: 'Administrador', representa: false },
      { clave: 'encargado', texto: 'Encargado o jefe de local', representa: false },
      { clave: 'personal', texto: 'Jefe de personal o recursos humanos', representa: false },
      { clave: 'contador', texto: 'Contador o contadora', representa: false },
      { clave: 'otro', texto: 'Otro cargo', representa: false, otro: true },
    ],
    // Los estados de SUNAT con los que se puede publicar. Los demás (baja, suspensión, no
    // habido) no publican: un postulante no debería ir a un negocio que SUNAT no ubica.
    estadoQuePublica: 'ACTIVO',
    condicionQuePublica: 'HABIDO',
    diasDeRevision: 1,
    insignias: {
      ruc: { texto: 'RUC activo y habido', explica: 'Coddvisor revisó en SUNAT que el RUC está activo y habido.' },
      sinRuc: { texto: 'Negocio revisado por Coddvisor', explica: 'Una persona de Coddvisor revisó los datos del dueño y la dirección del local.' },
      revision: { texto: 'En revisión', explica: 'Coddvisor está revisando los datos de este negocio.' },
      ninguna: { texto: 'Sin verificar', explica: 'Este negocio todavía no comprobó sus datos.' },
    },
    consentimiento: 'Acepto que Coddvisor use estos datos solo para comprobar que el negocio es real. No se muestran a quienes postulan ni se usan para nada más.',
    // El celular se confirma con un WhatsApp que envía el dueño: su WhatsApp abre un mensaje ya
    // escrito con un código de esa sesión y lo manda al número de Coddvisor. El servicio compara
    // el número que llega con el que escribió el negocio. El mensaje nunca lleva el RUC (un RUC 10
    // lleva el DNI dentro). Quien no tiene WhatsApp recibe un SMS con un código.
    whatsapp: {
      numeroCoddvisor: '+51 900 000 000', // de ejemplo: el número real se decide al contratar la línea
      mensaje: 'Mi código de Coddvisor Talento es {codigo}',
    },
    // El tercer filtro: una persona de Coddvisor lee el primer aviso de cada negocio nuevo el mismo
    // día. Con RUC, el aviso sale al momento y sigue publicado mientras tanto. Sin RUC, el equipo
    // lo revisa antes de publicarlo (talento.md, «Al abrir, solo la columna Con RUC»): hasta esa
    // lectura no es un aviso, sino un borrador que espera en el negocio, y nadie más lo ve.
    primerAviso: {
      conRuc: 'Es su primer aviso: una persona de Coddvisor lo lee hoy mismo. Sigue publicado mientras tanto.',
      conRucDespues: 'Una persona de Coddvisor está leyendo su primer aviso. Sigue publicado mientras tanto.',
      sinRuc: 'Es su primer aviso: una persona de Coddvisor lo revisa antes de publicarlo, normalmente en el día. Lo verá en «Mis avisos» cuando salga.',
    },
  },
  // El padrón de prueba. En el sistema real es el padrón reducido de SUNAT, que se descarga
  // gratis: trae el estado, la condición y el domicilio de cada RUC (cada cuánto se
  // actualiza está por confirmar con SUNAT). De un RUC 10 no se guarda el nombre, porque es el
  // de una persona (talento.md, «Lo que falta antes de construir», punto 4): su razón va vacía.
  // Números y nombres inventados: si alguno coincide con uno real, es casualidad.
  padronDePrueba: [
    { ruc: '20609182734', razon: 'TRIGO DORADO E.I.R.L.', estado: 'ACTIVO', condicion: 'HABIDO' },
    { ruc: '20608456121', razon: 'EL TORNILLO FELIZ S.A.C.', estado: 'ACTIVO', condicion: 'HABIDO' },
    { ruc: '20607334197', razon: 'DON PANCHO MARKET S.A.C.', estado: 'ACTIVO', condicion: 'HABIDO' },
    { ruc: '20606225874', razon: 'SABORES DEL NORTE E.I.R.L.', estado: 'ACTIVO', condicion: 'HABIDO' },
    { ruc: '20605117342', razon: 'COMERCIAL LOS ANDES S.R.L.', estado: 'BAJA DE OFICIO', condicion: 'HABIDO' },
    { ruc: '20604998213', razon: 'DISTRIBUIDORA SOL NACIENTE S.A.C.', estado: 'ACTIVO', condicion: 'NO HABIDO' },
    { ruc: '10456789124', razon: null, estado: 'ACTIVO', condicion: 'HABIDO' },
  ],

  parametros: {
    planInicial: 'gratis',
    diasDelPlanPagado: 30,        // un plan pagado dura esto desde el día en que se paga
    avisoAntesDeVencerDias: 3,    // cuántos días antes se avisa que el plan vence (se renueva a mano: Yape no cobra solo)
    duracionAvisoDias: 30,        // un aviso vence solo; se renueva con un toque
    plazoRespuestaDias: 10,       // sin respuesta en este plazo, la postulación se cierra con un mensaje amable
    avisosActivosSinRuc: 2,       // el negocio revisado sin RUC publica con este tope de avisos a la vez
    minimoOpinionesParaMostrar: 3,// menos opiniones que esto no se muestran (evita reconocer a quien opinó)
    minimoPostulacionesParaCifra: 5,
    largoMensajePostulacion: 300,
    minutosCodigoSms: 5,          // el código del SMS (quien no tiene WhatsApp) vale solo este tiempo
    intentosCodigoSms: 5,         // con más intentos fallidos el código se anula y hay que pedir otro
    esperaReenvioSegundos: 60,    // no se puede pedir otro código antes de este tiempo
    maxInvitacionesPorDia: 10,    // un negocio no manda más invitaciones que estas por día: así nadie recibe spam
    largoMensajeInvitacion: 200,
    maxPreguntasPorAviso: 3,      // cada pregunta de filtro cuesta postulantes: con tres basta
    respondeRapido: { porcentaje: 80, dias: 3 }, // desde aquí el negocio lleva la etiqueta «Responde rápido»
    maxOficiosPorPersona: 5,      // más de cinco oficios hace un perfil que no dice nada
    maxExperiencias: 3,           // «dónde trabajó antes»: con tres basta
    maxOficiosSugeridos: 2,       // oficios que la persona escribe cuando no encuentra el suyo
    diasDisponibleAhora: 14,      // «Puedo empezar ya» se apaga solo: una disponibilidad vieja frustra a las empresas
    maxDocumentos: 5,             // carné, licencia y certificados: con cinco basta
    pesoMaximoDocumentoKb: 5120,  // una foto de celular entra; el prototipo los guarda en el navegador
    diasAvisoVencimiento: 30,     // desde aquí se le avisa a la persona que un documento está por vencer
    pesoMaximoCvKb: 5120,         // el prototipo guarda el CV en el navegador (IndexedDB): se limita su peso
  },

  distritos: [
    'Ate', 'Cercado de Lima', 'Comas', 'Independencia', 'La Victoria', 'Los Olivos',
    'Miraflores', 'San Juan de Lurigancho', 'San Juan de Miraflores', 'San Martín de Porres',
    'Santiago de Surco', 'Villa El Salvador', 'Callao', 'Arequipa', 'Trujillo', 'Chiclayo',
  ],
  // Cómo se agrupan para elegir: una provincia con sus distritos, y las ciudades que son una sola
  // provincia aparte. Quien busca puede elegir «toda la provincia» o un distrito. Los distritos de
  // arriba y los de aquí son los mismos: si se suma uno, se suma en los dos.
  provincias: [
    { nombre: 'Lima', ubigeo: '1501', distritos: ['Ate', 'Cercado de Lima', 'Comas', 'Independencia', 'La Victoria', 'Los Olivos', 'Miraflores', 'San Juan de Lurigancho', 'San Juan de Miraflores', 'San Martín de Porres', 'Santiago de Surco', 'Villa El Salvador'] },
    { nombre: 'Callao', ubigeo: '0701', distritos: ['Callao'] },
    { nombre: 'Arequipa', ubigeo: '0401', distritos: ['Arequipa'] },
    { nombre: 'Trujillo', ubigeo: '1301', distritos: ['Trujillo'] },
    { nombre: 'Chiclayo', ubigeo: '1401', distritos: ['Chiclayo'] },
  ],

  // Los rubros son un catálogo, no código. «Otro» pide escribir cuál y va a la cola de
  // sugerencias; con el uso, el equipo suma a la lista los que más se repiten.
  rubros: ['Bodega o minimarket', 'Panadería', 'Restaurante o pollería', 'Cafetería', 'Ferretería', 'Lavandería', 'Taller', 'Tienda de ropa', 'Botica o farmacia', 'Peluquería o barbería', 'Librería o bazar', 'Transporte o reparto', 'Construcción', 'Colegio o academia', 'Oficina o servicios', 'Otro'],
  rubroOtro: 'Otro',

  // Cuántas personas piensa contratar el negocio este año. Es privado (solo lo ve el equipo) y
  // sirve para sugerirle un plan y para notar un negocio que dice contratar poco y publica mucho.
  // «avisosAlMes» es una estimación gruesa: un aviso puede traer varias vacantes.
  contratacionesAlAnio: [
    { texto: '1 a 5 personas', avisosAlMes: 1 },
    { texto: '6 a 15 personas', avisosAlMes: 1 },
    { texto: '16 a 40 personas', avisosAlMes: 3 },
    { texto: 'Más de 40 personas', avisosAlMes: 5 },
  ],

  // Cuántas personas trabajan hoy en el negocio. Se muestra en rangos: nunca la cifra.
  tamanos: ['1 a 3 personas', '4 a 10 personas', '11 a 50 personas', 'Más de 50 personas'],

  // El centro de cada distrito, aproximado, para ubicar el mapa cuando el negocio no
  // pega su punto. Latitud y longitud en grados decimales.
  centrosDeDistrito: {
    'Ate': [-12.0258, -76.9170], 'Cercado de Lima': [-12.0464, -77.0428], 'Comas': [-11.9390, -77.0490],
    'Independencia': [-11.9925, -77.0540], 'La Victoria': [-12.0650, -77.0150], 'Los Olivos': [-11.9700, -77.0700],
    'Miraflores': [-12.1190, -77.0300], 'San Juan de Lurigancho': [-11.9850, -77.0100], 'San Juan de Miraflores': [-12.1590, -76.9710],
    'San Martín de Porres': [-12.0000, -77.0850], 'Santiago de Surco': [-12.1400, -76.9930], 'Villa El Salvador': [-12.2060, -76.9380],
    'Callao': [-12.0560, -77.1180], 'Arequipa': [-16.3990, -71.5370], 'Trujillo': [-8.1120, -79.0290], 'Chiclayo': [-6.7710, -79.8400],
  },

  // Qué tipo de local es. Del tipo salen el radio de la zona que se muestra y el cuidado
  // extra: una casa se protege más que un local a la calle, para el dueño y para quien va.
  tiposDeLocal: [
    { clave: 'calle', texto: 'Local a la calle', nota: 'Tienda, taller o restaurante con puerta a la calle.', radio: 300 },
    { clave: 'galeria', texto: 'Dentro de un mercado, galería o centro comercial', nota: 'El puesto está dentro de un edificio conocido.', radio: 300, pidePuesto: true },
    { clave: 'casa', texto: 'En una casa o departamento', nota: 'Se trabaja en un domicilio.', radio: 600, cuidado: true },
  ],

  // El mapa. Lo que ve cada quien depende de la etapa, y la regla corre en el servidor: el
  // punto exacto no viaja al navegador de quien todavía no puede verlo.
  ubicacion: {
    // El local queda siempre dentro del círculo, pero nunca en el centro: el centro lleva un
    // desplazamiento al azar, de entre estas fracciones del radio, que se sortea una vez y
    // se guarda. Si se sorteara en cada consulta, repetir la consulta lo promediaría.
    desplazamiento: { desde: 0.2, hasta: 0.55 },
    // Si el negocio mueve su punto menos de esto, la zona se conserva: así no se puede
    // mover de a poco para ir descubriendo el centro.
    metrosParaCambiarLaZona: 150,
    // Un punto a más de esto del centro de su distrito no es de ese distrito.
    kmMaximosDelDistrito: 15,
    // Un negocio ya verificado que cambia de local no lo muestra hasta que una persona del
    // equipo lo revise: sin esto, se verifica un local y se publica otro. Mientras tanto se
    // sigue mostrando el anterior. Lo demás (nombre, frase, año) cambia al momento.
    cambioDeLocal: {
      metrosQueSeRevisan: 1000,
      motivos: {
        distrito: 'Cambió de distrito.',
        lejos: 'Movió el punto del mapa más de 1 km.',
        direccion: 'Cambió la dirección, y su negocio se verificó por esa dirección.',
        cuidado: 'Pasó de una casa a otro tipo de local: se quita un cuidado.',
      },
    },
    // Perú, para descartar puntos fuera del país al leer un enlace.
    caja: { latMin: -18.5, latMax: 0.2, lngMin: -81.5, lngMax: -68.5 },
    // Desde qué etapa de la postulación se ve la dirección exacta y la referencia.
    verExactaDesde: ['entrevista', 'contratado'],
    // Los enlaces cortos de Google Maps no dicen dónde apuntan sin abrirlos: el sistema real
    // los resuelve en el servidor; aquí se pide el enlace largo o las coordenadas.
    dominiosCortos: ['maps.app.goo.gl', 'goo.gl'],
  },

  // El pie de cada página. Los enlaces a los textos del sitio son los reales; los términos de Talento se
  // suman cuando existan (arquitectura/propuestas/talento-terminos-privacidad-y-libro.md).
  pie: {
    frase: 'Trabajo cerca de usted, con el sueldo a la vista.',
    enlaces: [
      { texto: 'Libro de reclamaciones', href: 'https://www.coddvisor.com/libro-de-reclamaciones/' },
      { texto: 'Privacidad', href: 'https://www.coddvisor.com/privacidad/' },
      { texto: 'El sitio de Coddvisor', href: '#/sitio' },
    ],
  },

  // Qué ve cada quien y cuándo. La tabla que ve el dueño sale de aquí, y la regla que la
  // cumple es ubicacion.verExactaDesde: si una cambia, se cambia la otra.
  quienVe: {
    columnas: ['Quien mira los avisos', 'Quien postuló', 'Desde la entrevista'],
    filas: [
      { dato: 'Nombre, rubro, frase, año y tamaño de su negocio', ve: [true, true, true] },
      { dato: 'Distrito, tipo de local y zona aproximada en el mapa', ve: [true, true, true] },
      { dato: 'Qué revisó Coddvisor, su cifra de respuesta y las opiniones', ve: [true, true, true] },
      { dato: 'Dirección exacta y referencia', ve: [false, false, true] },
      { dato: 'El punto exacto en el mapa', ve: [false, false, true] },
    ],
    soloEquipo: 'Solo lo ve el equipo de Coddvisor: su nombre como titular, su celular, su correo, cuántas personas piensa contratar este año y, si su RUC empieza con 10, el RUC (lleva su DNI dentro).',
  },

  // Lo que el sistema ofrece cuando el negocio no encuentra su rubro o su cargo. Se agrupa lo
  // parecido y se cuentan negocios distintos; al pasar el umbral entra a la cola del equipo.
  // El sistema propone y una persona decide: nunca declara «legal» una actividad por su
  // cuenta, solo descarta lo prohibido y avisa lo dudoso.
  sugerencias: {
    negociosParaRevisar: 3,
    personasParaRevisar: 10,      // un oficio que escriben las personas pasa a revisión con este mínimo de personas y de negocios
    prohibidas: ['sicario', 'trata', 'escort', 'cobranza violenta', 'gota a gota', 'venta de armas', 'pirata'],
  },

  jornadas: ['Tiempo completo', 'Hasta 6 horas al día', 'Medio tiempo', 'Por horas', 'Por turnos', 'Fines de semana'],

  periodosSueldo: [
    { clave: 'mes', texto: 'al mes' },
    { clave: 'dia', texto: 'por día' },
    { clave: 'hora', texto: 'por hora' },
  ],

  // Qué tipo de persona busca el negocio. Las prácticas son modalidades formativas
  // (Ley 28518): no son un contrato de trabajo y tienen reglas propias. Las horas máximas
  // vienen de SUNAFIL (El Peruano); hay fuentes que dicen otra cosa: las confirma un abogado.
  tiposDePuesto: [
    { clave: 'oficio', nombre: 'Oficios y atención', corto: 'Oficio', descripcion: 'Ventas, cocina, reparto, almacén, limpieza. Cualquier nivel de estudios.', pago: 'Sueldo', elPago: 'el sueldo',
      jornadas: ['Tiempo completo', 'Medio tiempo', 'Por horas', 'Por turnos', 'Fines de semana'] },
    { clave: 'tecnico', nombre: 'Técnicos', corto: 'Técnico', descripcion: 'Estudios en un instituto: contabilidad, electricidad, cocina, computación.', pago: 'Sueldo', elPago: 'el sueldo',
      jornadas: ['Tiempo completo', 'Medio tiempo', 'Por horas', 'Por turnos'] },
    { clave: 'profesional', nombre: 'Profesionales', corto: 'Profesional', descripcion: 'Bachiller o título universitario.', pago: 'Sueldo', elPago: 'el sueldo',
      jornadas: ['Tiempo completo', 'Medio tiempo', 'Por horas'] },
    { clave: 'practicas_pre', nombre: 'Prácticas preprofesionales', corto: 'Prácticas (estudiantes)', descripcion: 'Para quien todavía estudia en un instituto o una universidad.', pago: 'Subvención', elPago: 'la subvención',
      practicas: true, estudiosPermitidos: ['tecnico_curso', 'univ_curso'], quien: 'estudiantes de un instituto o una universidad',
      jornadas: ['Hasta 6 horas al día', 'Medio tiempo', 'Por horas'] },
    { clave: 'practicas_pro', nombre: 'Prácticas profesionales', corto: 'Prácticas (egresados)', descripcion: 'Para quien ya terminó sus estudios y busca su primera experiencia.', pago: 'Subvención', elPago: 'la subvención',
      practicas: true, estudiosPermitidos: ['tecnico', 'univ'], quien: 'egresados de un instituto o una universidad',
      jornadas: ['Tiempo completo', 'Medio tiempo', 'Por horas'] },
  ],

  estudios: [
    { clave: 'secundaria', texto: 'Secundaria' },
    { clave: 'tecnico_curso', texto: 'Estudio en un instituto' },
    { clave: 'tecnico', texto: 'Terminé un instituto' },
    { clave: 'univ_curso', texto: 'Estudio en la universidad' },
    { clave: 'univ', texto: 'Terminé la universidad' },
  ],

  // Lo que el practicante tiene que saber, y lo que el negocio tiene que hacer.
  practicas: {
    derechos: [
      'Una subvención no menor al sueldo mínimo si cumple la jornada máxima; si son menos horas, proporcional',
      'Seguro contra accidentes o enfermedades, que paga el negocio',
      'Descanso semanal y feriados',
      'Media subvención cada seis meses de prácticas continuas',
      'Nunca horas extra',
    ],
    obligaciones: [
      'Firmar un convenio de prácticas con la persona y su centro de estudios',
      'Darle un seguro contra accidentes o enfermedades',
      'Registrarla en T-Registro de SUNAT como practicante',
      'Que aprenda de verdad: si solo hace un trabajo normal, la ley lo trata como trabajador',
    ],
  },

  experiencias: [
    { clave: 'ninguna', texto: 'Sin experiencia' },
    { clave: 'menos1', texto: 'Menos de 1 año' },
    { clave: '1a3', texto: 'De 1 a 3 años' },
    { clave: 'mas3', texto: 'Más de 3 años' },
  ],

  // Lo que sabe hacer: se elige de una lista que cambia según los oficios. Sin oficios, se muestra para todos.
  habilidades: [
    { clave: 'yape', texto: 'Cobrar con Yape o Plin', oficios: ['tienda', 'caja', 'mesas', 'panaderia', 'ferreteria', 'grifo', 'ventas', 'barista'] },
    { clave: 'vuelto', texto: 'Contar dinero y dar el vuelto', oficios: ['tienda', 'caja', 'mesas', 'panaderia', 'grifo', 'barista'] },
    { clave: 'sanidad', texto: 'Carné de sanidad vigente', oficios: ['cocina', 'mesas', 'panaderia', 'reposteria', 'peluqueria', 'barista'] },
    { clave: 'moto', texto: 'Manejar moto', oficios: ['reparto'] },
    { clave: 'licencia', texto: 'Licencia de conducir', oficios: ['reparto', 'conduccion'] },
    { clave: 'peso', texto: 'Cargar peso', oficios: ['almacen', 'ferreteria', 'limpieza'] },
    { clave: 'inventario', texto: 'Llevar el inventario', oficios: ['almacen', 'tienda', 'ferreteria'] },
    { clave: 'excel', texto: 'Excel básico', oficios: ['oficina', 'contabilidad', 'administracion', 'recepcion', 'digitacion'] },
    { clave: 'redes', texto: 'Publicar en redes sociales', oficios: ['redes', 'tienda'] },
    { clave: 'whatsapp', texto: 'Atender clientes por WhatsApp', oficios: ['redes', 'tienda', 'oficina', 'recepcion'] },
    { clave: 'instalaciones', texto: 'Instalaciones eléctricas básicas', oficios: ['electricidad'] },
    { clave: 'tuberias', texto: 'Instalar y reparar tuberías', oficios: ['gasfiteria'] },
    { clave: 'diagnostico', texto: 'Diagnosticar fallas de vehículos', oficios: ['mecanica'] },
    { clave: 'herramientas', texto: 'Herramientas propias', oficios: ['electricidad', 'gasfiteria', 'mecanica', 'carpinteria'] },
    { clave: 'maquinaCoser', texto: 'Máquina de coser y remalladora', oficios: ['costura'] },
    { clave: 'corte', texto: 'Corte y peinado', oficios: ['peluqueria'] },
    { clave: 'rutas', texto: 'Conocer las rutas de Lima', oficios: ['conduccion', 'reparto', 'repartopie', 'ventas'] },
    { clave: 'decorar', texto: 'Decorar tortas y postres', oficios: ['reposteria'] },
    { clave: 'digitar', texto: 'Digitar con rapidez', oficios: ['digitacion', 'oficina'] },
    { clave: 'telefono', texto: 'Atender el teléfono', oficios: ['recepcion'] },
    { clave: 'cafe', texto: 'Preparar café y bebidas', oficios: ['barista'] },
    { clave: 'surtidor', texto: 'Manejar el surtidor', oficios: ['grifo'] },
    { clave: 'vender', texto: 'Vender y tomar pedidos', oficios: ['ventas', 'tienda'] },
    { clave: 'plantas', texto: 'Podar y regar plantas', oficios: ['jardineria'] },
    { clave: 'madera', texto: 'Cortar y armar madera', oficios: ['carpinteria'] },
    { clave: 'ingles', texto: 'Inglés básico', oficios: [] },
    { clave: 'quechua', texto: 'Quechua', oficios: [] },
    { clave: 'equipo', texto: 'Trabajo en equipo', oficios: [] },
  ],
  // Los documentos que se piden seguido en oficios y técnicos. «vence» pide una fecha opcional.
  tiposDeDocumento: [
    { clave: 'sanidad', texto: 'Carné de sanidad', vence: true },
    { clave: 'licencia', texto: 'Licencia de conducir', vence: true },
    { clave: 'curso', texto: 'Certificado de curso', vence: false },
    { clave: 'estudios', texto: 'Constancia o título de estudios', vence: false },
    { clave: 'otro', texto: 'Otro documento', vence: false },
  ],
  tiemposDeTrabajo: [
    { clave: 'menos6', texto: 'Menos de 6 meses' },
    { clave: '6a12', texto: 'De 6 meses a 1 año' },
    { clave: '1a3', texto: 'De 1 a 3 años' },
    { clave: 'mas3', texto: 'Más de 3 años' },
  ],
  // Para juntar «gasfitero» y «gasfitera» en una sola sugerencia. Se completa con lo que escriba la gente.
  sinonimosOficio: {
    gasfitero: 'gasfiteria', gasfitera: 'gasfiteria', electricista: 'electricidad', costurera: 'costura', costurero: 'costura', modista: 'costura',
    tapicero: 'tapiceria', tapicera: 'tapiceria', carpintero: 'carpinteria', jardinero: 'jardineria', jardinera: 'jardineria', mecanico: 'mecanica', repostero: 'reposteria', repostera: 'reposteria',
    peluquero: 'peluqueria', peluquera: 'peluqueria', barbero: 'barberia', chofer: 'conduccion', conductor: 'conduccion', recepcionista: 'recepcion',
  },
  disponibilidades: ['Mañanas', 'Tardes', 'Noches', 'Madrugadas', 'Fines de semana', 'Puedo empezar ya'],

  // Las plantillas por oficio: el negocio elige una y el aviso sale casi hecho.
  // El nombre del oficio no lleva sexo ni edad: la ley prohíbe discriminar en un aviso.
  oficios: [
    {
      clave: 'tienda', tipos: ['oficio'], nombre: 'Atención en tienda',
      descripcion: 'Buscamos a una persona amable para atender a nuestros clientes y mantener la tienda ordenada.',
      tareas: ['Atender y orientar a los clientes', 'Cobrar en efectivo, Yape o tarjeta', 'Reponer y ordenar los productos'],
      requisitos: ['Trato amable', 'Manejo básico de celular'],
      preguntas: [{ texto: '¿Ha cobrado antes con Yape o con tarjeta?', buena: 'si' }, { texto: '¿Puede trabajar fines de semana?', buena: 'si' }],
    },
    {
      clave: 'cocina', tipos: ['oficio'], nombre: 'Ayudante de cocina',
      descripcion: 'Buscamos a una persona ordenada para apoyar en la cocina durante el servicio.',
      tareas: ['Preparar ingredientes', 'Mantener limpia la cocina', 'Apoyar en el despacho de platos'],
      requisitos: ['Carné de sanidad vigente o disposición para sacarlo'],
      preguntas: [{ texto: '¿Ha trabajado antes en una cocina?', buena: 'si' }, { texto: '¿Tiene carné de sanidad?', buena: 'si' }],
    },
    {
      clave: 'mesas', tipos: ['oficio'], nombre: 'Atención en mesas',
      descripcion: 'Buscamos a una persona atenta para atender las mesas de nuestro local.',
      tareas: ['Tomar pedidos', 'Servir y recoger mesas', 'Cobrar la cuenta'],
      requisitos: ['Trato amable', 'Rapidez'],
      preguntas: [{ texto: '¿Puede trabajar en la noche?', buena: 'si' }],
    },
    {
      clave: 'reparto', tipos: ['oficio'], nombre: 'Reparto en moto',
      descripcion: 'Buscamos a una persona responsable para llevar pedidos a nuestros clientes de la zona.',
      tareas: ['Recoger y entregar pedidos', 'Cobrar contra entrega', 'Cuidar la mercadería'],
      requisitos: ['Licencia de conducir de moto vigente', 'Conocer la zona'],
      preguntas: [{ texto: '¿Tiene licencia de moto vigente?', buena: 'si' }, { texto: '¿Tiene moto propia?', buena: null }],
    },
    {
      clave: 'caja', tipos: ['oficio'], nombre: 'Caja',
      descripcion: 'Buscamos a una persona de confianza para la caja de nuestro negocio.',
      tareas: ['Cobrar y dar vuelto', 'Emitir boletas', 'Cuadrar la caja al cierre'],
      requisitos: ['Orden con el dinero'],
      preguntas: [{ texto: '¿Ha cuadrado una caja antes?', buena: 'si' }],
    },
    {
      clave: 'almacen', tipos: ['oficio'], nombre: 'Almacén',
      descripcion: 'Buscamos a una persona ordenada para recibir, guardar y despachar mercadería.',
      tareas: ['Recibir mercadería', 'Ordenar el almacén', 'Preparar pedidos'],
      requisitos: ['Orden', 'Puede cargar peso moderado'],
      preguntas: [{ texto: '¿Ha trabajado en un almacén?', buena: 'si' }],
    },
    {
      clave: 'panaderia', tipos: ['oficio'], nombre: 'Ayudante de panadería',
      descripcion: 'Buscamos a una persona puntual para apoyar en la elaboración del pan desde temprano.',
      tareas: ['Pesar y mezclar ingredientes', 'Formar y hornear el pan', 'Limpiar el área de trabajo'],
      requisitos: ['Puntualidad', 'Disponibilidad de madrugada'],
      preguntas: [{ texto: '¿Puede empezar a las 4 de la mañana?', buena: 'si' }, { texto: '¿Ha trabajado en panadería?', buena: null }],
    },
    {
      clave: 'ferreteria', tipos: ['oficio'], nombre: 'Ayudante de ferretería',
      descripcion: 'Buscamos a una persona con ganas de aprender para atender en nuestra ferretería.',
      tareas: ['Atender y aconsejar a los clientes', 'Despachar productos', 'Ordenar el almacén'],
      requisitos: ['Ganas de aprender'],
      preguntas: [{ texto: '¿Conoce de herramientas o materiales?', buena: null }],
    },
    {
      clave: 'limpieza', tipos: ['oficio'], nombre: 'Limpieza',
      descripcion: 'Buscamos a una persona responsable para la limpieza de nuestro local.',
      tareas: ['Limpiar el local', 'Ordenar los ambientes'],
      requisitos: ['Responsabilidad'],
      preguntas: [{ texto: '¿Puede trabajar por horas?', buena: 'si' }],
    },
    {
      clave: 'oficina', tipos: ['tecnico', 'practicas_pre', 'practicas_pro'], nombre: 'Asistente de oficina',
      descripcion: 'Buscamos a una persona organizada para apoyar en tareas de oficina.',
      tareas: ['Atender llamadas y mensajes', 'Ordenar documentos', 'Registrar ventas y gastos'],
      requisitos: ['Manejo de computadora'],
      preguntas: [{ texto: '¿Maneja hojas de cálculo?', buena: 'si' }],
    },
    {
      clave: 'contabilidad', tipos: ['tecnico', 'practicas_pre', 'practicas_pro'], nombre: 'Asistente de contabilidad',
      descripcion: 'Buscamos a una persona ordenada para llevar las cuentas del negocio con nuestro contador.',
      tareas: ['Registrar ventas, compras y gastos', 'Ordenar boletas y facturas', 'Preparar lo que pide el contador cada mes'],
      requisitos: ['Estudios de contabilidad'],
      preguntas: [{ texto: '¿Ha emitido boletas o facturas electrónicas?', buena: 'si' }],
    },
    {
      clave: 'administracion', tipos: ['profesional', 'practicas_pro'], nombre: 'Administración del negocio',
      descripcion: 'Buscamos a una persona que ayude a ordenar y hacer crecer el negocio.',
      tareas: ['Controlar ventas, caja y compras', 'Coordinar al equipo y los turnos', 'Proponer mejoras'],
      requisitos: ['Bachiller o título en administración o afines'],
      preguntas: [{ texto: '¿Ha dirigido un equipo antes?', buena: null }],
    },
    {
      clave: 'redes', tipos: ['tecnico', 'practicas_pre', 'practicas_pro'], nombre: 'Redes sociales y ventas en línea',
      descripcion: 'Buscamos a una persona creativa para mostrar el negocio en redes y atender pedidos por mensaje.',
      tareas: ['Tomar fotos y publicar en redes', 'Responder mensajes y pedidos', 'Medir qué publicaciones venden más'],
      requisitos: ['Manejo de redes sociales'],
      preguntas: [{ texto: '¿Ha manejado las redes de un negocio?', buena: null }],
    },
    {
      clave: 'recepcion', tipos: ['oficio', 'tecnico'], nombre: 'Recepción y atención al público',
      descripcion: 'Buscamos a una persona amable para recibir a las visitas y atender llamadas y consultas.',
      tareas: ['Recibir y orientar a las visitas', 'Atender llamadas y mensajes', 'Anotar citas y pedidos'],
      requisitos: ['Trato amable', 'Manejo básico de celular y computadora'],
      preguntas: [{ texto: '¿Ha atendido público antes?', buena: 'si' }, { texto: '¿Puede trabajar en horario de oficina?', buena: null }],
    },
    {
      clave: 'electricidad', tipos: ['oficio', 'tecnico'], nombre: 'Electricidad',
      descripcion: 'Buscamos a una persona con experiencia para instalaciones y reparaciones eléctricas.',
      tareas: ['Instalar y reparar tomacorrientes y luces', 'Revisar tableros y cableado', 'Cuidar las normas de seguridad'],
      requisitos: ['Experiencia en instalaciones eléctricas', 'Herramientas básicas'],
      preguntas: [{ texto: '¿Ha hecho instalaciones eléctricas?', buena: 'si' }, { texto: '¿Tiene sus propias herramientas?', buena: null }],
    },
    {
      clave: 'gasfiteria', tipos: ['oficio'], nombre: 'Gasfitería',
      descripcion: 'Buscamos a una persona para instalar y reparar tuberías, caños y desagües.',
      tareas: ['Instalar y reparar tuberías y caños', 'Destapar desagües', 'Revisar fugas de agua y de gas'],
      requisitos: ['Experiencia en gasfitería', 'Herramientas básicas'],
      preguntas: [{ texto: '¿Ha trabajado en gasfitería?', buena: 'si' }, { texto: '¿Tiene sus propias herramientas?', buena: null }],
    },
    {
      clave: 'mecanica', tipos: ['oficio', 'tecnico'], nombre: 'Mecánica',
      descripcion: 'Buscamos a una persona con experiencia en taller para revisar y reparar vehículos.',
      tareas: ['Revisar y diagnosticar fallas', 'Cambiar aceite, frenos y repuestos', 'Mantener ordenado el taller'],
      requisitos: ['Experiencia en mecánica', 'Cuidado con los vehículos de los clientes'],
      preguntas: [{ texto: '¿Ha trabajado en un taller mecánico?', buena: 'si' }, { texto: '¿Puede trabajar los sábados?', buena: null }],
    },
    {
      clave: 'costura', tipos: ['oficio'], nombre: 'Confección y costura',
      descripcion: 'Buscamos a una persona para coser, arreglar y confeccionar prendas.',
      tareas: ['Coser y arreglar prendas', 'Tomar medidas y cortar tela', 'Manejar máquina recta y remalladora'],
      requisitos: ['Experiencia en costura'],
      preguntas: [{ texto: '¿Maneja máquina de coser recta?', buena: 'si' }, { texto: '¿Maneja máquina remalladora?', buena: null }],
    },
    {
      clave: 'peluqueria', tipos: ['oficio', 'tecnico'], nombre: 'Peluquería y barbería',
      descripcion: 'Buscamos a una persona para atender clientes en cortes, peinados y cuidado del cabello.',
      tareas: ['Cortar y peinar', 'Recibir y atender a los clientes', 'Mantener limpios los implementos'],
      requisitos: ['Experiencia en cortes', 'Carné de sanidad vigente o disposición para sacarlo'],
      preguntas: [{ texto: '¿Ha trabajado en una peluquería o barbería?', buena: 'si' }, { texto: '¿Tiene carné de sanidad?', buena: 'si' }],
    },
    {
      clave: 'conduccion', tipos: ['oficio'], nombre: 'Conducción',
      descripcion: 'Buscamos a una persona responsable para conducir un vehículo del negocio.',
      tareas: ['Conducir y cuidar el vehículo', 'Cargar y entregar mercadería', 'Llevar el control de rutas y combustible'],
      requisitos: ['Licencia de conducir vigente de la categoría que corresponde', 'Conocer las rutas de la zona'],
      preguntas: [{ texto: '¿Tiene licencia de conducir vigente?', buena: 'si' }, { texto: '¿Ha conducido este tipo de vehículo antes?', buena: null }],
    },
    {
      clave: 'reposteria', tipos: ['oficio'], nombre: 'Repostería',
      descripcion: 'Buscamos a una persona ordenada para preparar tortas, postres y bocaditos.',
      tareas: ['Preparar masas, cremas y rellenos', 'Decorar tortas y postres', 'Mantener limpia la cocina'],
      requisitos: ['Carné de sanidad vigente o disposición para sacarlo'],
      preguntas: [{ texto: '¿Ha trabajado en repostería?', buena: 'si' }, { texto: '¿Tiene carné de sanidad?', buena: 'si' }],
    },
    {
      clave: 'digitacion', tipos: ['oficio', 'tecnico', 'practicas_pre', 'practicas_pro'], nombre: 'Digitación y datos',
      descripcion: 'Buscamos a una persona atenta para ingresar y ordenar información en la computadora.',
      tareas: ['Digitar datos con cuidado', 'Ordenar archivos y documentos', 'Revisar que no haya errores'],
      requisitos: ['Manejo básico de computadora', 'Atención al detalle'],
      preguntas: [{ texto: '¿Maneja Excel básico?', buena: 'si' }, { texto: '¿Puede digitar con rapidez?', buena: null }],
    },
    {
      clave: 'barista', tipos: ['oficio'], nombre: 'Barista',
      descripcion: 'Buscamos a una persona para preparar café y bebidas y atender en la barra.',
      tareas: ['Preparar café y otras bebidas', 'Atender y cobrar en la barra', 'Mantener limpia la barra y los equipos'],
      requisitos: ['Experiencia en cafetería o disposición para aprender', 'Carné de sanidad vigente o disposición para sacarlo'],
      preguntas: [{ texto: '¿Ha trabajado en una cafetería?', buena: 'si' }, { texto: '¿Tiene carné de sanidad?', buena: 'si' }],
    },
    {
      clave: 'grifo', tipos: ['oficio'], nombre: 'Atención en grifo',
      descripcion: 'Buscamos a una persona responsable para atender a los clientes en el grifo y cuidar la caja.',
      tareas: ['Atender el surtidor y despachar combustible', 'Cobrar en efectivo, Yape o tarjeta', 'Cuidar la seguridad en la zona de despacho'],
      requisitos: ['Responsabilidad con el dinero', 'Disposición para recibir capacitación en seguridad'],
      preguntas: [{ texto: '¿Ha trabajado antes con caja o surtidor?', buena: 'si' }, { texto: '¿Puede trabajar por turnos?', buena: null }],
    },
    {
      clave: 'ventas', tipos: ['oficio'], nombre: 'Ventas de campo',
      descripcion: 'Buscamos a una persona activa para visitar clientes, ofrecer productos y cobrar.',
      tareas: ['Visitar y atender a los clientes', 'Ofrecer los productos y tomar pedidos', 'Cobrar y llevar el control de lo vendido'],
      requisitos: ['Trato amable', 'Disposición para movilizarse por la zona'],
      preguntas: [{ texto: '¿Ha vendido antes?', buena: 'si' }, { texto: '¿Puede movilizarse por su cuenta?', buena: null }],
    },
    {
      clave: 'repartopie', tipos: ['oficio'], nombre: 'Reparto a pie o en bicicleta',
      descripcion: 'Buscamos a una persona responsable para llevar pedidos cerca del local, a pie o en bicicleta.',
      tareas: ['Recoger y entregar pedidos cercanos', 'Cobrar contra entrega', 'Cuidar la mercadería'],
      requisitos: ['Conocer la zona'],
      preguntas: [{ texto: '¿Conoce bien la zona?', buena: 'si' }, { texto: '¿Tiene bicicleta propia?', buena: null }],
    },
    {
      clave: 'jardineria', tipos: ['oficio'], nombre: 'Jardinería',
      descripcion: 'Buscamos a una persona con gusto por las plantas para cuidar jardines y áreas verdes.',
      tareas: ['Regar, podar y sembrar', 'Mantener limpio el jardín', 'Cuidar las herramientas'],
      requisitos: ['Experiencia o disposición para aprender', 'Resistencia para trabajar al aire libre'],
      preguntas: [{ texto: '¿Ha cuidado jardines antes?', buena: 'si' }, { texto: '¿Puede trabajar al aire libre?', buena: 'si' }],
    },
    {
      clave: 'carpinteria', tipos: ['oficio'], nombre: 'Carpintería',
      descripcion: 'Buscamos a una persona con experiencia para cortar, armar y reparar muebles y estructuras de madera.',
      tareas: ['Medir, cortar y armar madera', 'Reparar y dar acabado a muebles', 'Cuidar las herramientas y el taller'],
      requisitos: ['Experiencia en carpintería', 'Herramientas básicas'],
      preguntas: [{ texto: '¿Ha trabajado en carpintería?', buena: 'si' }, { texto: '¿Tiene sus propias herramientas?', buena: null }],
    },
    {
      clave: 'otro', tipos: ['oficio', 'tecnico', 'profesional', 'practicas_pre', 'practicas_pro'], nombre: 'Otro puesto',
      descripcion: '', tareas: [], requisitos: [], preguntas: [],
    },
  ],

  // Oficios de la primera tanda que esperan la revisión de un abogado antes de ofrecerse. No se
  // usan todavía: están aquí para que no se pierdan. Cuando se aprueben, pasan a «oficios».
  oficiosEnRevision: [
    { clave: 'construccion', nombre: 'Ayudante de construcción', motivo: 'Puede pedir seguro de trabajo de riesgo y equipo de protección: confirmar con el abogado.' },
    { clave: 'cuidado', nombre: 'Cuidado de personas', motivo: 'Es un trabajo sensible: pide revisar antecedentes y cómo se protege a la persona cuidada.' },
    { clave: 'seguridad', nombre: 'Seguridad y vigilancia', motivo: 'Se exige una licencia vigente de la autoridad del sector: confirmar cuál y cómo se pide.' },
  ],

  // Frases que en un aviso pueden ser discriminación (Ley 26772 y sus cambios).
  // No bloquean a ciegas: piden revisar el texto. La lista la valida un abogado.
  frasesQueDiscriminan: [
    'buena presencia', 'solo mujeres', 'solo hombres', 'solo varones', 'señorita', 'sin hijos',
    'soltera', 'soltero', 'estado civil', 'tez ', 'estatura', 'foto de cuerpo', 'contextura',
    'menor de 30', 'menor de 35', 'menor de 40', 'hasta 30 años', 'hasta 35 años', 'entre 18 y',
    'de 18 a', 'de 20 a', 'de 25 a', 'sexo',
  ],

  // Frases que suelen aparecer en las estafas de empleo: piden plata para empezar.
  // Si aparecen en un chat o en un aviso, se avisa a las dos partes.
  // Pasar la conversación a otra aplicación o a un enlace es la señal más repetida de una estafa.
  // En una invitación el negocio no puede dar su contacto: la conversación empieza y sigue en Talento.
  frasesDeContactoDirecto: ['whatsapp', 'wasap', 'llámeme', 'llameme', 'llámame', 'llamame', 'mi número', 'mi numero', 'mi celular', 'mi correo', '@'],
  frasesDeOtroCanal: [
    'telegram', 'escríbame al', 'escribame al', 'escríbeme al', 'escribeme al', 'escríbame a ', 'escribeme a ', 'agrégame', 'agregame', 'agrégueme',
    'http', 'www.', 'bit.ly', 'wa.me', 'instagram', 'inbox', 'por privado', 'fuera de aquí', 'fuera de aqui', 'otro número', 'otro numero',
  ],
  frasesDeEstafa: [
    'yape', 'plin', 'deposit', 'transferen', 'pagar la', 'pagar el', 'pague', 'cuota de',
    'uniforme', 'examen médico', 'examen medico', 'curso de', 'inscripción', 'inscripcion',
    'adelanto', 'derecho de', 'número de tarjeta', 'clave de',
  ],

  // Los motivos para reportar un aviso, en palabras de la persona.
  motivosDeReporte: [
    'Me pidieron plata para postular o empezar',
    'Creo que el aviso es falso',
    'El aviso discrimina',
    'El sueldo o el trabajo no es lo que dice',
    'Otro problema',
  ],

  // Las preguntas cerradas para opinar de una empresa. Sin texto libre:
  // hechos, no culpables (arquitectura/propuestas/comunidad-riesgos-legales.md).
  preguntasDeOpinion: [
    { clave: 'coincidia', texto: '¿El trabajo era como decía el aviso?', respuestas: ['Sí', 'En parte', 'No'], positiva: 'Sí', resumen: 'dicen que el trabajo era como decía el aviso' },
    { clave: 'sueldo', texto: '¿El sueldo era el del aviso?', respuestas: ['Sí', 'No', 'No llegué a saberlo'], positiva: 'Sí', resumen: 'dicen que el sueldo era el del aviso' },
    { clave: 'respeto', texto: '¿Recibió un trato respetuoso?', respuestas: ['Sí', 'No'], positiva: 'Sí', resumen: 'dicen que recibieron un trato respetuoso' },
    { clave: 'pago', texto: '¿Le pagaron en la fecha acordada?', respuestas: ['Sí', 'A veces', 'No'], positiva: 'Sí', resumen: 'dicen que les pagaron en la fecha acordada', soloContratados: true },
    { clave: 'certificado', texto: '¿Le entregaron su certificado de trabajo al terminar?', respuestas: ['Sí', 'No'], positiva: 'Sí', resumen: 'dicen que les entregaron su certificado de trabajo', soloContratados: true },
  ],

  // La valoración de quien trabajó con un negocio, en las dos direcciones (fase 1 de
  // arquitectura/propuestas/talento-valoracion.md). Preguntas cerradas sobre hechos; la
  // persona valora al negocio con las preguntas de opinión de arriba. Ver el prototipo:
  // nadie ve lo que puso la otra parte hasta que las dos valoran o vence el plazo (doble ciego).
  valoracion: {
    diasMinimosDeRelacion: 30,  // una relación más corta no se valora: evita valoraciones entre amigos
    plazoDias: 14,              // para valorar, desde que el cierre vale
    diasParaDisputar: 7,        // si la persona pide el cierre, el negocio tiene este plazo para disputarlo
    largoTexto: 300,            // el mensaje privado y la respuesta de la persona
    // «paraLaPersona» es lo que lee quien trabajó. {negocio}, {semanas} y {oficio} se reemplazan.
    motivosDeCierre: [
      { clave: 'fin_contrato', texto: 'Terminó el contrato' },
      { clave: 'fin_prueba', texto: 'Terminó en el periodo de prueba', paraLaPersona: 'Su trabajo en {negocio} terminó en el periodo de prueba. Sus {semanas} semanas en {oficio} quedan en su camino.' },
      { clave: 'renuncia', texto: 'La persona renunció' },
      { clave: 'otro', texto: 'Otro motivo' },
    ],
    // Del negocio a la persona: hechos, nunca rasgos. Jamás se pregunta nada que la Ley 26772 prohíbe.
    preguntasDelNegocio: [
      { clave: 'puntual', texto: '¿Llegaba a la hora acordada?', respuestas: ['Sí', 'A veces', 'No'], positiva: 'Sí' },
      { clave: 'tareas', texto: '¿Hacía las tareas del puesto?', respuestas: ['Sí', 'A veces', 'No'], positiva: 'Sí' },
      { clave: 'avisaba', texto: '¿Avisó cuando no podía ir?', respuestas: ['Sí', 'A veces', 'No'], positiva: 'Sí' },
      { clave: 'respeto', texto: '¿Trató con respeto a compañeros y clientes?', respuestas: ['Sí', 'A veces', 'No'], positiva: 'Sí' },
      { clave: 'cumplio', texto: '¿Cumplió lo acordado?', respuestas: ['Sí', 'En parte', 'No'], positiva: 'Sí' },
    ],
  },

  // Los avisos de la campana. Se arman del estado (no se guardan): cambia la etapa, llega un
  // mensaje, hay algo que hacer. Los canales son dos: la página y el correo. No hay WhatsApp
  // para avisar (decisión del 30-nov-2026). Un aviso nunca lleva un enlace ni pide nada: el
  // correo dice que hay una novedad y manda a entrar al sitio, sin detalles ni enlaces.
  avisos: {
    diasQueSeMuestran: 30,
    etapas: {
      interesa: { titulo: 'Le interesa su perfil', texto: 'A {empresa} le interesa su perfil para {puesto}. Ya pueden conversar.', correo: true },
      entrevista: { titulo: 'Le invitaron a una entrevista', texto: '{empresa} le invitó a una entrevista para {puesto}.', correo: true },
      contratado: { titulo: 'Usted quedó en {empresa}', texto: 'Usted quedó en {empresa} para {puesto}.', correo: true },
      descartado: { titulo: 'Resultado de su postulación', texto: 'Esta vez no quedó en {empresa} para {puesto}. Le dejamos el motivo y un paso que puede dar.', correo: true },
      sin_respuesta: { titulo: 'El negocio no respondió a tiempo', texto: '{empresa} no respondió a tiempo a su postulación a {puesto}. No es una respuesta sobre usted. La cerramos y su cupo le volvió.' },
      cerrada: { titulo: 'El aviso se cerró', texto: '{empresa} cerró el aviso {puesto}.' },
      reserva: { titulo: 'Le tienen en cuenta', texto: 'Esta vez no, pero {empresa} quiere tenerle en cuenta para {puesto}.', correo: true },
      sin_decision: { titulo: 'El negocio no decidió a tiempo', texto: '{empresa} no decidió a tiempo sobre {puesto}. La cerramos.' },
    },
    persona: {
      mensaje: { titulo: 'Tiene un mensaje', texto: '{empresa} le escribió por {puesto}.' },
      valorar: { titulo: 'Valore su trabajo en {empresa}', texto: 'Terminó su trabajo. Tiene hasta el {fecha} para valorar.' },
      publicada: { titulo: 'Se publicó su valoración', texto: 'Ya puede leer lo que {empresa} respondió y contestar.' },
      invitacion: { titulo: '{empresa} le invita a postular', texto: 'Le interesó su perfil. Mire el aviso {puesto} y decida si postula.' },
    },
    empresa: {
      nueva: { titulo: 'Nueva postulación', texto: '{persona} postuló a {puesto}.' },
      decidir: { titulo: 'Decida sobre {persona}', texto: 'Le dio ♥ para {puesto}. Cite, contrate o decida antes del {fecha}, o la postulación se cerrará.' },
      urgente: { titulo: 'Una persona espera su respuesta', texto: '{persona} espera su respuesta a {puesto}. Responda antes del {fecha}, o se cerrará su postulación.' },
      mensaje: { titulo: 'Tiene un mensaje', texto: '{persona} le escribió por {puesto}.' },
      valorar: { titulo: 'Valore a {persona}', texto: 'Terminó su trabajo. Tiene hasta el {fecha} para valorar.' },
      cierre: { titulo: '{persona} dice que dejó de trabajar', texto: 'Confirme o dispute antes del {fecha}; si no, el cierre vale.' },
      local: { titulo: 'Revisamos el cambio de su local', texto: 'Mientras tanto sus avisos siguen mostrando el local de antes.' },
      verificacion: { titulo: 'Revisamos su negocio', texto: 'Podrá publicar en cuanto terminemos.' },
      plan: { titulo: 'Su plan vence pronto', texto: 'Vence el {fecha}. Si no lo renueva, vuelve al gratis, sin cobros.' },
      publicada: { titulo: 'Se publicó su valoración', texto: 'Ya puede leer lo que {persona} respondió.' },
    },
    // El correo: sin nombres, sin detalles y sin enlaces. Solo avisa que hay una novedad.
    correo: {
      sitio: 'talento.coddvisor.com',
      asunto: 'Talento: tiene una novedad',
      cuerpo: 'Hola. Tiene una novedad en Talento. Para verla, entre a {sitio} con su cuenta. Coddvisor nunca le pide plata, claves ni documentos por correo. Si alguien se lo pide, repórtelo.',
      cuando: 'Le escribimos solo cuando hay algo que hacer o cambia el estado de una postulación: le interesa, entrevista y resultado. Nada más, y nunca promociones.',
    },
  },

  // Postular con criterio (arquitectura/propuestas/talento-postular-con-criterio-y-sellos.md,
  // decidida el 3-dic-2026). Son datos por país: en el módulo real, ajustes con su vigencia.
  // El reloj del prototipo cuenta días enteros: las 48 horas son 2 días.
  criterio: {
    cuposActivos: 12,              // postulaciones abiertas a la vez; el cupo vuelve al responder el negocio o a los 10 días
    minimoPostulantesAviso: 3,     // un aviso con menos postulantes que esto...
    diasAvisoQueEspera: 2,         // ...a los 2 días de publicado «todavía le espera»: postular ahí no gasta cupo
    // Al retirar, el cupo vuelve al instante salvo con «Ya no me interesa». «reporte» abre el reporte en privado.
    motivosDeRetiro: [
      { clave: 'dinero', texto: 'Me pidieron dinero o documentos', diasCupo: 0, reporte: true },
      { clave: 'condiciones', texto: 'Cambiaron las condiciones del aviso', diasCupo: 0 },
      { clave: 'insegura', texto: 'No me sentí con seguridad', diasCupo: 0, reporte: true },
      { clave: 'trabajo', texto: 'Conseguí trabajo', diasCupo: 0 },
      { clave: 'interes', texto: 'Ya no me interesa', diasCupo: 2 },
    ],
    // El foco se cuenta por área de trabajo. Así se dice corto en «Al postular tenía 6 abiertas: 4 de cocina».
    areaCorta: { gastronomia: 'cocina y mesas', ventas: 'ventas y caja', logistica: 'almacén', transporte: 'reparto', limpieza: 'limpieza',
      administracion: 'oficina', contabilidad: 'contabilidad', atencion: 'atención', mantenimiento: 'mantenimiento', produccion: 'producción', belleza: 'belleza', marketing: 'marketing' },
    // Las preguntas del aviso se pueden dejar para después: eso no descarta ni ordena.
    respuestaParaDespues: { clave: 'despues', texto: 'Prefiero contarlo en la entrevista' },
    // Lo que el negocio da además de la ley: un catálogo del país, para la ficha de la empresa.
    beneficios: [
      { clave: 'comida', texto: 'Almuerzo o refrigerio' },
      { clave: 'uniforme', texto: 'Uniforme sin costo' },
      { clave: 'movilidad', texto: 'Movilidad o pasaje' },
      { clave: 'capacitacion', texto: 'Capacitación pagada' },
      { clave: 'propinas', texto: 'Propinas repartidas' },
      { clave: 'descanso', texto: 'Lugar para descansar' },
    ],
    notaPrimeraVez: 'Cada persona tiene pocas postulaciones abiertas. Si le escribió, le interesa.',

    // Los tres toques al revisar: ♥ Me interesa, ★ Para la próxima y ✕ Esta vez no, con su motivo.
    diasParaDecidirTrasMeInteresa: 5, // tras ♥, el negocio cita, contrata o decide; el día 4 recibe un aviso
    diasListaDeReserva: 180,          // ★ deja a la persona en la lista de reserva, si acepta
    pausaMismoOficioDias: 90,         // la pausa por «más experiencia», por oficio y por local
    // Una lista cerrada, que revisa el abogado contra la Ley 26772. «pausa»: dias, requisito o ninguna.
    // Cada «no» lleva el hecho, el motivo y un paso. «texto» es lo que elige el negocio; «paraLaPersona»
    // y «paso» son lo que lee la persona, nunca un rasgo suyo. {requisito} y {oficio} se reemplazan.
    // «respaldo»: el negocio solo elige el motivo si su aviso lo publicó (un requisito, la experiencia
    // o el horario). Sin respaldo, el motivo no aparece. «paraElNegocio» es el mismo motivo en tercera
    // persona, para el historial que ve el dueño (sin mezclar «usted» con «nosotros»).
    motivosAntes: [
      { clave: 'experiencia', texto: 'Buscábamos más tiempo en este oficio', paraElNegocio: 'buscaba más tiempo en este oficio', pausa: 'dias', respaldo: 'experiencia',
        paraLaPersona: 'Buscaban más tiempo en {oficio}.', paso: 'Mire los avisos que aceptan personas sin experiencia.' },
      { clave: 'requisito', texto: 'Un requisito publicado en el aviso', paraElNegocio: 'pedía un requisito publicado en el aviso', pausa: 'requisito', respaldo: 'requisito',
        paraLaPersona: 'Pedían {requisito}.', paso: 'Cuando lo tenga, márquelo y podrá volver a postular aquí.' },
      { clave: 'disponibilidad', texto: 'El horario del puesto no coincide con el que marcó', paraElNegocio: 'el horario del puesto no coincidía con el que marcó la persona', pausa: 'ninguna', respaldo: 'horario',
        paraLaPersona: 'El horario del puesto no coincide con el que usted marcó. No es por algo suyo.', paso: 'Mire los avisos con el horario que usted marcó.' },
    ],
    motivosDespues: [
      { clave: 'otra', texto: 'Elegimos a otra persona para este puesto', paraElNegocio: 'eligió a otra persona para este puesto', pausa: 'ninguna',
        paraLaPersona: 'Eligieron a otra persona para este puesto.', paso: 'Llegó a entrevista: eso cuenta. Mire los avisos parecidos.' },
      { clave: 'acuerdo', texto: 'No llegamos a un acuerdo en el horario o el pago', paraElNegocio: 'no llegaron a un acuerdo en el horario o el pago', pausa: 'ninguna',
        paraLaPersona: 'No llegaron a un acuerdo en el horario o el pago.', paso: 'Mire los avisos con el horario y el sueldo que busca.' },
      { clave: 'no_respondio', texto: 'No pudimos coordinar la siguiente cita', paraElNegocio: 'no pudieron coordinar la siguiente cita', pausa: 'ninguna',
        paraLaPersona: 'No llegaron a coordinar la siguiente cita.', paso: 'Revise que su celular esté al día en su perfil.' },
    ],
    // Cuando el negocio no quiere volver a recibir a alguien: honesto y privado, de un solo RUC.
    descarteAnticipado: {
      meses: 12, alAnio: 5,
      motivos: [
        { clave: 'no_vino', texto: 'No vino a la entrevista y no avisó' },
        { clave: 'respeto', texto: 'Faltó el respeto en el trato' },
        { clave: 'conducta', texto: 'Otro problema de conducta en la entrevista o el trabajo' },
      ],
    },
    // «Para usted» y el buscador: reglas fijas y explicables que ordenan avisos, nunca personas (punto 9).
    // Ningún pago cambia el orden.
    orden: {
      puntos: { oficio: 4, cerca: 3, horario: 2, espera: 2, responde: 2, deuda: -2 },
      razones: { oficio: 'es de su oficio', cerca: 'cerca de usted', horario: 'su horario', espera: 'este negocio todavía le espera' },
      primero: 'Sale primero porque este negocio suele responder en {dias}.',
      diasDeuda: 30,           // quien dejó cerrar postulaciones sin respuesta en estos días baja
      cuantosParaUsted: 4,
    },
    // Las habilidades las confirma solo quien vio trabajar a la persona (punto 7).
    confirmaciones: {
      maxHabilidades: 3,       // por confirmación de un negocio
      maxCompaneros: 3,        // compañeros que confirman el hecho, no el nivel
      mesesNuevoEnTalento: 6,  // si el negocio tiene menos, la confirmación dice «en Talento desde…»
    },
    // Mi gente de temporada: la persona acepta y el negocio la llama sin publicar (punto 3).
    miGente: { meses: 12, diasParaRenovar: 30 },
    // La cita: el negocio ofrece horarios y la persona elige uno (talento-postular-con-criterio-y-sellos.md, punto 4).
    cita: {
      cadaMinutos: [15, 20, 30, 60],
      horasParaCancelarSinCosto: 24,
      emergenciasSinCosto: 2,           // al año: cancelar tarde sin que cuente
      horasParaDisputar: 48,
      // Cuántas citas mira el negocio (decidido el 6-dic-2026, talento-su-proximo-paso.md). Se guarda
      // todo: solo se muestran las últimas, con un tope de meses (lo que llegue primero). Cada cita
      // cumplida reemplaza a la más vieja. Nunca filtra ni ordena personas, y nunca va en rojo.
      asistencia: {
        persona: { ultimas: 10, minimo: 3, racha: 4 },  // lo que ve el negocio de quien postuló
        negocio: { ultimas: 30, minimo: 5, racha: 10 }, // el espejo: lo que ve el negocio de sí mismo
        topeMeses: 24,
        diasPorMes: 30,
        reincidenciaMeses: 12,       // ventana de la segunda y la tercera falta sin avisar (el plantón)
        // Cancelar tarde, fuera de las emergencias, pesa la mitad de no ir: dos cuentan como una falta.
        // La persona lo lee al cancelar; por eso entra también en su cifra, igual que en la del negocio.
        pesoCancelarTarde: 0.5,
        textos: {
          persona: 'Fue a {x} de sus últimas {n} entrevistas.',
          racha: 'Fue a las {m} más recientes.',
          pocas: 'Todavía tiene pocas entrevistas en Talento.',
          ayuda: 'Lo anotan los negocios que citaron a esta persona, y ella misma puede corregirlo. Muchas faltas se deben al pasaje o al horario. Mírelo junto con la entrevista: no decide por usted.',
          espejo: 'Usted recibió a la hora a {x} de sus últimas {n}.',
          espejoRacha: 'Recibió a la hora a las {m} más recientes.',
          espejoPocas: 'Su negocio todavía tiene pocas entrevistas en Talento.',
        },
      },
      // «Llegué y no me recibieron»: lo marca la persona pasada la hora. Le cuenta al negocio, nunca a ella.
      noMeRecibieron: {
        boton: 'Llegué y no me recibieron',
        paraLaPersona: 'Lo anotamos. A usted no le cuenta. Le cuenta al negocio en «Cumple sus citas».',
        paraElNegocio: '{persona} anotó que llegó a la cita y no le recibieron. Cuenta para su sello «Cumple sus citas».',
      },
      horaDelRelojDelPrototipo: 9,      // el reloj del prototipo cuenta días; «ahora» es a esta hora
      codigoDePrueba: '1234',           // el SMS es simulado: este es el código que «llega»
      ajustes: ['Que la cita sea en un primer piso', 'Ir con alguien que me acompañe', 'Intérprete de señas', 'Otra hora'],
      reservado: 'El negocio reservó este tiempo para usted. Puede cancelar sin costo hasta {horas} horas antes.',
      primerPlanton: 'El negocio marcó que usted no llegó a la entrevista y no avisó. Esta vez solo le avisamos: el negocio reservó ese tiempo y dejó de atender por esperarle. La próxima vez, si no puede ir, toque «No podré». Desde la segunda vez en {meses} meses, se ve en su perfil.',
    },
  },

  // Los compromisos y los seis Sellos Talento (talento-postular-con-criterio-y-sellos.md, punto 5).
  // Solo se dibujan los sellos ganados: nunca «no cumple» ni «0 de 6».
  sellos: {
    compromisos: [
      { clave: 'responde', texto: 'Respondo a cada postulante en 10 días', sello: 'responde' },
      { clave: 'planilla', texto: 'Doy de alta en planilla desde el primer día, inducción incluida', sello: 'planilla' },
      { clave: 'cumple', texto: 'Pago y cumplo el horario que dice el aviso', sello: 'sueldo' },
    ],
    mesesParaVolverAComprometerse: 6,
    filas: [
      { clave: 'responsable', titulo: 'Negocio responsable', sellos: ['responde', 'puestos', 'citas'] },
      { clave: 'gente', titulo: 'Cumple con su gente', bajada: 'Lo dice su gente', sellos: ['planilla', 'sueldo', 'capacita'] },
    ],
    lista: {
      responde: { nombre: 'Responde a tiempo', icono: 'rayo', base: 'Suele responder en {dias} días' },
      puestos: { nombre: 'Puestos reales', icono: 'maletin', base: '{con} de {de} avisos cerrados terminaron en una contratación (12 meses)' },
      citas: { nombre: 'Cumple sus citas', icono: 'calendario', base: 'Recibió a la hora a {con} de {de} personas citadas' },
      planilla: { nombre: 'Planilla desde el inicio', icono: 'documento', base: 'Lo confirmaron {con} personas{papeles} (últimos 12 meses)' },
      sueldo: { nombre: 'Sueldo y horario cumplidos', icono: 'moneda', base: 'Lo confirmaron {con} personas{papeles} (últimos 12 meses)' },
      capacita: { nombre: 'Capacita y promueve', icono: 'birrete', base: 'Lo confirmaron {con} personas{papeles} (últimos 24 meses)' },
    },
    reglas: {
      respondeMinimo: 5, respondeProporcion: 0.9,
      puestosMinimoCerrados: 2, puestosProporcion: 0.5,
      citasMinimo: 3, citasProporcion: 0.9,
      minimoPersonas: 2, proporcionAFavor: 0.8,
    },
    nuevo: 'Nuevo en Talento',
    ley: 'Es lo que manda la ley. Todo negocio debe cumplirlo.',
    derechos: [
      'Desde su primer día de trabajo, inducción incluida, el negocio debe darle de alta en la planilla electrónica (T-Registro) y entregarle la constancia.',
      'Su sueldo no puede ser menor que el del aviso, y no le pueden descontar el uniforme ni las herramientas si el aviso no lo dijo.',
      'Si algo de esto no se cumple, puede denunciarlo ante SUNAFIL, sin costo.',
    ],
    metodo: 'Un sello cuenta lo que confirmaron las personas que trabajaron ahí y lo que mide el sistema. Coddvisor no lo certifica ni reemplaza a SUNAFIL.',
    masVisitas: 'Responder a tiempo le da más visitas: en «Para usted» y en el buscador salen primero los avisos de quien suele responder.',
  },

  // Los mensajes que el sistema manda solo. {puesto} y {empresa} (el nombre del negocio) se reemplazan.
  // Todo «no» lleva motivo: no hay un rechazo sin motivo (decisión del 6-dic-2026).
  mensajes: {
    sinRespuesta: 'El negocio no respondió a tiempo. No es una respuesta sobre usted. Cerramos su postulación para que no siga esperando. Le mostramos avisos parecidos.',
    avisoCerrado: '{empresa} cerró el aviso {puesto}. Gracias por postular. Le mostramos avisos parecidos.',
    meInteresa: 'A {empresa} le interesa su perfil para {puesto}. Ya pueden conversar por aquí.',
    contratado: 'Usted quedó en {empresa} para {puesto}. ¡Felicitaciones!',
    noEstaVezConMotivo: 'Esta vez no quedó en {empresa} para {puesto}. {motivo} {paso} Gracias por postular.',
    otraOportunidad: 'Esta vez no, pero {empresa} quiere tenerle en cuenta para {puesto}. Si acepta, entra a su lista de reserva: cuando vuelva a publicar este puesto, le invita.',
    sinDecision: '{empresa} no llegó a decidir a tiempo sobre {puesto}. Cerramos la postulación para que no siga esperando. Gracias por su paciencia.',
    invitacionBase: 'Nos gustó su perfil. ¿Le interesa postular a este aviso?',
    alertaCanal: 'Ojo: esta conversación quiere pasar a otra aplicación o a un enlace. Hasta conocer el local y a la persona, siga por aquí. Si le piden plata o datos, no siga y repórtelo.',
    alertaEstafa: 'Ojo: un trabajo serio nunca le pide plata para postular o empezar. Si le piden pagar algo, repórtelo.',
  },
  // ---------- Su próximo paso, con pruebas (arquitectura/propuestas/talento-su-proximo-paso.md, 5 y 6-dic-2026) ----------
  // Lo que el aviso promete se comprueba con la planilla que el negocio lleva en Coddvisor (la «libreta»).
  // Son constantes con nombre: en el sistema real serán ajustes con vigencia.
  proximoPaso: {
    minimoCasosAscenso: 2,        // con menos, no se dice «Aquí N personas pasaron a…» ni cuánto tardaron (cuida a quien subió)
    mesesMinimosEnPuestoNuevo: 3, // un ascenso cuenta si la persona lleva al menos esto en el puesto nuevo: así no se infla
    ventanaAscensosMeses: 12,     // «este año»
    diasPorMes: 30,               // para llevar meses a días en las ventanas
    minimoCasosCamino: 3,         // «Lo que otros lograron en un año»: el promedio sale solo con estos casos
    mesesSenalPago: 12,           // «Pagó a tiempo los últimos 12 meses»: con menos meses no se dice
    minimoPersonasSiguen: 3,      // «Siguen después de un año»: con menos no se muestra
    diasHastaPrimerDia: 3,        // la fecha que se propone al contratar; el dueño la cambia
    horaPrimerDiaPorDefecto: '09:00', // la hora que se propone si la libreta del negocio no trae una; el dueño la cambia
    horasDeReferenciaPorHoras: 4, // para llevar «por horas» al mes cuando el aviso no dice cuántas
    diasFinDeSemanaAlMes: 8,
    textos: {
      pasoComprobado: 'Aquí {n} personas pasaron a {puesto} este año',
      pasoComprobadoUno: 'Aquí una persona pasó a {puesto} este año', // solo si minimoCasosAscenso baja a 1
      comprobado: 'Comprobado con la planilla del negocio en Coddvisor, no es una promesa.',
      sinAscensos: 'Este negocio todavía no tiene ascensos comprobados. Lo que sí está comprobado: {senal}.',
      sinLibreta: 'Este negocio todavía no lleva su planilla en Coddvisor. Esto lo cuenta el negocio:',
      aquiEntra: 'Aquí entra usted',
      tardaron: 'Quienes llegaron tardaron {meses} meses',
      diferencia: 'S/ {monto} más que su sueldo anterior',
      soloUsted: '(solo usted lo ve)',
      medioTiempoHora: 'Es medio tiempo: se paga por hora. Con {horas} horas de lunes a sábado son unos {mes} al mes.',
      porHora: 'Se paga por hora. Con {horas} horas de lunes a sábado son unos {mes} al mes.',
      porHoraFinDeSemana: 'Se paga por hora. Con {horas} horas los fines de semana son unos {mes} al mes.',
      porDia: 'Se paga por día. Con {dias} días al mes son unos {mes} al mes.',
      medioTiempoMes: 'Es medio tiempo: {sueldo} al mes por {horas} horas al día.',
      // Las mejores señales del negocio, en el orden en que se buscan.
      senalPagoCompleto: 'Pagó a tiempo los últimos {n} meses',
      senalPagoParte: 'Pagó a tiempo {x} de los últimos {n} meses',
      senalContesta: 'Contesta en {dias}',
      senalSiguen: '{s} de {d} personas siguen después de un año',
      // Lo que se lleva a casa.
      filaSueldo: 'Sueldo',
      filaSueldoDesde: 'Sueldo, desde',
      filaSubvencion: 'Subvención al mes',
      filaDeposito: 'Le depositan',
      filaCuando: 'Cuándo y cómo',
      filaAdemas: 'Además del sueldo',
      filaPorHora: 'Por hora',
      filaPorDia: 'Por día',
      filaAlMesHoras: 'Al mes, con {horas} horas diarias',
      filaAlMesDias: 'Al mes, con {dias} días',
      // Cómo trata a su gente, con su planilla.
      filaPago: 'Pagó a tiempo',
      valorPago: '{x} de {n} meses',
      filaSiguen: 'Siguen después de un año',
      valorSiguen: '{s} de {d} personas',
      filaPlanilla: 'En planilla',
      valorPlanilla: 'Desde el primer día',
      // Para comparar sueldos (Mi perfil). El dato es de la persona: solo ella lo ve (Ley 29733).
      compararTitulo: 'Para comparar sueldos',
      compararEtiqueta: 'Solo usted lo ve',
      compararCampo: 'Su sueldo en su trabajo anterior, al mes',
      compararEjemplo: '1,130',
      compararPermiso: 'Usar mi sueldo anterior para compararlo con cada aviso. Los negocios no lo ven.',
      compararNota: 'Puede borrarlo o desmarcarlo cuando quiera.',
    },
    // El aviso en seis bloques, en este orden (talento-su-proximo-paso.md). Lo demás del aviso va después.
    aviso: {
      bloques: ['Su próximo paso aquí', 'Cuándo le responden', 'Lo que se lleva a casa', 'Cómo trata a su gente', 'Su día aquí', 'Qué le piden'],
      fotos: 'Fotos del local',
      foto: '{texto}, tomada en el local el {fecha}',
      // 1. Su próximo paso aquí
      sinAscensosNiSenal: 'Este negocio todavía no tiene ascensos comprobados.',
      sinLibretaSolo: 'Este negocio todavía no lleva su planilla en Coddvisor.',
      // 2. Cuándo le responden
      plazo: 'A más tardar en {dias} días',
      respondioTodas: 'Respondió a las {y} personas que postularon en {mes}.',
      respondioParte: 'Respondió a {x} de las {y} personas que postularon en {mes}.',
      respondeAl: 'Responde al {porcentaje}% de las postulaciones.',
      respondeAlDias: 'Responde al {porcentaje}% de las postulaciones, en {dias} en promedio.',
      sinCifra: 'Todavía no hay suficientes postulaciones para medirlo.',
      noATiempo: 'Si no responde a tiempo, se lo decimos y no cuenta en su contra.',
      // 3. Lo que se lleva a casa
      unos: 'unos {monto}',
      // 4. Cómo trata a su gente
      datosPlanilla: 'Datos de su planilla en Coddvisor. El negocio no los puede editar.',
      // 5. Su día aquí
      dondeSeTrabaja: 'Dónde se trabaja',
      queHara: 'Qué hará',
      // 6. Qué le piden (nunca «Le falta»: lo que ya tiene y el paso que sigue)
      yaTiene: 'Ya tiene {n} de {m}. Lo que sigue: {sigue}.',
      // Si todavía no marcó ninguno, «Ya tiene 0 de 2» suena a lo que falta: se dice solo el paso.
      soloSigue: 'Lo que sigue: {sigue}.',
      sonYSigue: 'Piden {m} cosas. Lo que sigue: {sigue}.',
      yaTieneTodos: 'Ya tiene los {m}.',
      yaLoTiene: 'Ya lo tiene.',
      sinRequisitos: 'Este aviso no pide requisitos.',
      sinExperiencia: 'No hace falta experiencia: le enseñan.',
      yaLoTengo: 'Ya lo tengo',
      anotado: 'Anotado en su perfil.',
      alPostular: 'Al postular le preguntarán',
      // Después de los seis bloques
      conozca: 'Conozca a {negocio}',
    },
    // El seguimiento, como un pedido en camino. Los cierres van en tono neutro, nunca en rojo.
    seguimiento: {
      etiqueta: 'Avance de la postulación',
      enviada: 'Enviada',
      vio: 'El negocio la vio',
      noAbre: 'Todavía no la abre',
      responde: 'Le responde',
      aMasTardar: 'A más tardar el {fecha}',
      respondio: 'Le respondió {cuando}',
      noRespondio: '{negocio} no respondió a tiempo. No es una respuesta sobre usted.',
      entrevista: 'Entrevista',
      siSigue: 'Si sigue, usted elige la hora',
      eligeHora: 'Elija la hora que le acomode',
      primerDia: 'Primer día',
      loQueSigue: 'Lo que sigue: {texto}',
      // Cuando no se sabe el nombre del negocio.
      negocioGenerico: 'el negocio',
      cierres: {
        descartado: 'Esta vez no quedó en {negocio}',
        reserva: '★ Le tienen en cuenta',
        retirada: 'Usted la retiró',
        cerrada: 'El aviso se cerró',
        sin_decision: '{negocio} no decidió a tiempo',
      },
      quedo: 'Usted quedó en {negocio}',
      estaVezNo: 'Esta vez no quedó',
      promesaTitulo: 'Toda postulación recibe respuesta',
      promesa: 'Si el negocio no responde a tiempo, se lo decimos y esa postulación no cuenta en su contra.',
      enlacePidieron: 'Lo que le pidieron, y cómo conseguirlo, está en Mi camino.',
    },
    // El primer día: lo acuerda el dueño al contratar y la persona lo ve en la celebración.
    primerDia: {
      titulo: 'Su primer día con {persona}',
      explica: 'Le llega a {persona} junto con la noticia. Así sabe a qué hora ir, por quién preguntar y qué llevar.',
      dia: 'Día',
      hora: 'Hora',
      preguntarPor: '¿Por quién pregunta al llegar?',
      llevar: 'Qué lleva',
      llevarOtro: 'Algo más que deba llevar',
      llevarOtroAyuda: 'Por ejemplo: zapatos cerrados.',
      sueldoLlega: 'Su sueldo llega',
      comoPaga: '¿Cómo le paga el sueldo?',
      confirmar: 'Confirmar',
      cancelar: 'Cancelar',
      diaPasado: 'Elija un día de hoy en adelante.',
      sinQuien: 'Escriba por quién debe preguntar.',
      mensaje: 'Su primer día es el {cuando}. Pregunte por {quien}.',
      rotulo: 'Su primer día',
      celebracion: 'Usted quedó en {negocio}.',
      confirmo: '{negocio} confirmó que usted es la persona para el puesto de {puesto}.',
      cuando: 'Cuándo',
      pregunte: 'Pregunte por',
      lleve: 'Lleve',
      llega: 'Su sueldo llega',
      yaEmpezo: '★ Usted quedó en {negocio}. Empezó el {fecha}.',
      queSigue: 'Coordine lo que falte por aquí, en la conversación.',
    },
    // Mi camino: hacia dónde va la persona. Nunca sellos de persona: solo lo que confirmaron otros y sus hechos.
    camino: {
      ojo: 'Mi camino',
      titulo: 'Hacia dónde va',
      hoy: 'Hoy',
      otros: 'Lo que otros lograron en un año',
      otrosNota: 'Promedio de quienes empezaron como usted, con datos de planillas en Coddvisor.',
      otrosMeses: 'Tardaron {meses} meses en promedio.',
      pocos: 'Todavía hay pocos casos para decirlo con datos.',
      sinHoy: 'Cuando cuente dónde trabajó antes, o trabaje por Talento, aquí verá hacia dónde puede ir.',
      sinHoyEnlace: 'Contar dónde trabajé',
      acerca: 'Lo que le acerca',
      curso: '{nombre}: no le cuesta nada, {horas} horas, {donde}.',
      cursosNota: 'De un catálogo revisado. Ningún negocio se los cobra.',
      completar: 'Completar mi perfil',
      probo: 'Lo que ya probó',
      confirmaron: 'Lo que confirmaron de usted',
      trabajaAhora: 'Trabaja en {negocio} desde el {fecha}.',
      empieza: 'Empieza en {negocio} el {fecha}.',
      semanas: '{semanas} semanas en {oficio}, en {negocio}.',
      entrevistas: 'Entrevistas en Talento',
      soloUsted: 'Solo usted y los negocios a los que postula lo ven.',
      datosTitulo: 'Sus datos',
      datos: 'Son suyos. Usted decide quién los ve.',
      verPerfil: 'Mi perfil',
    },
  },

  // La barra de abajo de quien busca trabajo, en el celular. «Avisos» son las publicaciones;
  // lo que cambió en sus postulaciones son «novedades» (la campana).
  barraPersona: {
    etiqueta: 'Secciones',
    avisos: 'Avisos',
    postulaciones: 'Mis postulaciones',
    camino: 'Mi camino',
  },
  novedades: {
    titulo: 'Novedades',
    bajada: 'Lo que cambió y lo que le toca hacer.',
    paraHacer: 'Para hacer',
    loDemas: 'Lo que cambió',
  },

  // ¿Qué busca hoy? Ordena avisos, nunca personas. Ningún pago cambia el orden.
  queBusca: {
    pregunta: '¿Qué busca hoy?',
    opciones: [
      { clave: 'sueldo', texto: 'Un mejor sueldo', explica: 'Primero los que pagan más al mes.' },
      { clave: 'crecer', texto: 'Crecer en un oficio', explica: 'Primero los negocios donde otras personas subieron de puesto, comprobado con su planilla.' },
      { clave: 'horario', texto: 'Un horario que me acomode', explica: 'Primero los que coinciden con el horario que usted marcó.', explicaSinPerfil: 'Primero los de medio tiempo, por horas o fines de semana.' },
      { clave: 'primero', texto: 'Mi primer trabajo', explica: 'Primero los que aceptan personas sin experiencia.' },
    ],
    jornadasFlexibles: ['Medio tiempo', 'Hasta 6 horas al día', 'Por horas', 'Fines de semana', 'Por turnos'],
    tiposPracticas: ['practicas_pre', 'practicas_pro'],
    cuantos: '{n} avisos para usted.',
    cuantosUno: 'Un aviso para usted.',
    promesa: 'Todos los avisos dicen su sueldo. Todas las postulaciones reciben respuesta.',
  },

  // Lo que se le descuenta por ley. Es un parámetro legal con fecha, como sueldoMinimo (en el sistema real,
  // nucleo.parametro_legal). Las tasas son hipótesis que confirma un contador antes de salir (skill dinero-y-leyes).
  descuentosDeLey: {
    revisado: '6 de diciembre de 2026',
    pension: [
      { clave: 'onp', texto: 'Descuento de pensión (ONP)', tasa: 0.13, norma: 'DL 19990' },
      // AFP: la tasa cambia según la AFP (fondo, seguro y comisión). Por confirmar: no se muestra hasta tener la fuente.
    ],
    porDefecto: 'onp',
    aproximado: 'Cálculo aproximado; su boleta dice el monto exacto.',
    siAfp: 'Si usted está en una AFP, el descuento cambia un poco.',
    variasOpciones: 'Cada opción del aviso tiene su pago: las ve más abajo.',
  },
  // Cómo llega el sueldo. Se puede nombrar Yape porque explica cómo se usa (CLAUDE.md).
  formasDePagoDelSueldo: {
    cada: { quincena: 'Cada quincena', mes: 'A fin de mes', semana: 'Cada semana' },
    medios: { yape: 'por Yape', cuenta: 'a su cuenta', efectivo: 'en efectivo, con boleta' },
    unir: ' o ',
  },
  // Cursos de un catálogo verificado. El negocio nunca los cobra.
  cursos: [
    { clave: 'manipulacion', oficios: ['cocina', 'panaderia', 'mesas'], nombre: 'Manipulación de alimentos', horas: 6, donde: 'en su celular', verificado: '1 de diciembre de 2026' },
    { clave: 'caja', oficios: ['caja', 'tienda'], nombre: 'Manejo de caja y vuelto', horas: 4, donde: 'en su celular', verificado: '1 de diciembre de 2026' },
    { clave: 'almacen', oficios: ['almacen', 'ferreteria'], nombre: 'Orden e inventario básico', horas: 5, donde: 'en su celular', verificado: '1 de diciembre de 2026' },
  ],
};
