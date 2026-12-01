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
    digitosDni: 8,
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
      incluye: ['3 publicaciones al mes', 'Todos los postulantes, sin pagar por verlos', 'Chat con los postulantes', 'Una persona revisa los postulantes'],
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
      bajada: 'Postule gratis desde su celular y sepa siempre en qué va su postulación.',
      pasosTitulo: 'Postular le toma un minuto',
      pasos: [
        ['buscar', 'Busque sin cuenta', 'Filtre por distrito, horario y tipo de puesto. Cada aviso trae el sueldo.'],
        ['rayo', 'Postule en un minuto', 'Entre con Google o con su celular. Un perfil rápido, y el CV solo si lo tiene.'],
        ['chat', 'Sepa en qué va', 'Vista, le interesa, entrevista. Si la empresa no responde, se lo decimos.'],
      ],
    },
    empresa: {
      ojo: 'Encuentre talento cerca de su negocio',
      titulo: 'Encuentre a su próxima persona,', resalte: 'sin pagar por ver postulantes.',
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
  siempreGratis: ['Postular, para quien busca trabajo', 'Ver, filtrar y hablar con todos sus postulantes', 'Las cifras de respuesta y las opiniones: nadie paga por mejorar su nota', 'El orden de la lista: nadie paga por salir arriba'],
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

  // Cómo se comprueba que el negocio es real antes de que publique (decisión del 28-nov-2026).
  // Dos caminos: con RUC se coteja con SUNAT y publica al momento; sin RUC, una persona del
  // equipo revisa el DNI del dueño y la dirección del local. Los dos confirman su celular.
  // Del DNI se guarda solo el número, para cotejarlo; nunca se muestra a los postulantes
  // (Ley 29733: finalidad y proporcionalidad). Nunca se pide la Clave SOL.
  verificacion: {
    caminos: [
      { clave: 'ruc', texto: 'Sí, tiene RUC', nota: 'Lo revisamos en SUNAT al momento y puede publicar hoy.' },
      { clave: 'sinRuc', texto: 'Todavía no tiene RUC', nota: 'Una persona del equipo revisa sus datos antes de que publique.' },
    ],
    // El cargo dice qué relación tiene con el negocio quien publica. Los que «representan»
    // pueden verificarse al momento si su DNI figura en SUNAT; los de apoyo (quien administra
    // o encarga, no quien firma) siempre pasan por una persona del equipo, que confirma con el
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
      ruc: { texto: 'RUC activo y habido', explica: 'Coddvisor revisó en SUNAT que el RUC está activo y habido, y que quien publica es su titular o su representante.' },
      sinRuc: { texto: 'Negocio revisado por Coddvisor', explica: 'Una persona de Coddvisor revisó el DNI del dueño y la dirección del local.' },
      revision: { texto: 'En revisión', explica: 'Coddvisor está revisando los datos de este negocio.' },
      ninguna: { texto: 'Sin verificar', explica: 'Este negocio todavía no comprobó sus datos.' },
    },
    consentimiento: 'Acepto que Coddvisor use mi DNI solo para comprobar que el negocio es real. No se muestra a los postulantes ni se usa para nada más.',
  },
  // El padrón de prueba. En el sistema real es el padrón reducido de SUNAT, que se descarga
  // gratis cada día: trae el estado, la condición y el domicilio de cada RUC. Los
  // representantes legales de un RUC 20 salen de la consulta RUC. Números y nombres
  // inventados: si alguno coincide con uno real, es casualidad.
  padronDePrueba: [
    { ruc: '20609182734', razon: 'TRIGO DORADO E.I.R.L.', estado: 'ACTIVO', condicion: 'HABIDO', representantes: ['41234567'] },
    { ruc: '20608456121', razon: 'EL TORNILLO FELIZ S.A.C.', estado: 'ACTIVO', condicion: 'HABIDO', representantes: ['42345678'] },
    { ruc: '20607334197', razon: 'DON PANCHO MARKET S.A.C.', estado: 'ACTIVO', condicion: 'HABIDO', representantes: ['43456789'] },
    { ruc: '20606225874', razon: 'SABORES DEL NORTE E.I.R.L.', estado: 'ACTIVO', condicion: 'HABIDO', representantes: ['44567890'] },
    { ruc: '20605117342', razon: 'COMERCIAL LOS ANDES S.R.L.', estado: 'BAJA DE OFICIO', condicion: 'HABIDO', representantes: ['45678901'] },
    { ruc: '20604998213', razon: 'DISTRIBUIDORA SOL NACIENTE S.A.C.', estado: 'ACTIVO', condicion: 'NO HABIDO', representantes: ['46789012'] },
    { ruc: '10456789124', razon: 'QUISPE MAMANI LUIS', estado: 'ACTIVO', condicion: 'HABIDO', representantes: [] },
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
    pesoMaximoCvKb: 700,          // el prototipo guarda el CV en el navegador: se limita su peso
  },

  distritos: [
    'Ate', 'Cercado de Lima', 'Comas', 'Independencia', 'La Victoria', 'Los Olivos',
    'Miraflores', 'San Juan de Lurigancho', 'San Juan de Miraflores', 'San Martín de Porres',
    'Santiago de Surco', 'Villa El Salvador', 'Callao', 'Arequipa', 'Trujillo', 'Chiclayo',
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
    soloEquipo: 'Solo lo ve el equipo de Coddvisor: su DNI, su celular, su correo, cuántas personas piensa contratar este año y, si su RUC empieza con 10, el RUC (lleva su DNI dentro).',
  },

  // Lo que el sistema ofrece cuando el negocio no encuentra su rubro o su cargo. Se agrupa lo
  // parecido y se cuentan negocios distintos; al pasar el umbral entra a la cola del equipo.
  // El sistema propone y una persona decide: nunca declara «legal» una actividad por su
  // cuenta, solo descarta lo prohibido y avisa lo dudoso.
  sugerencias: {
    negociosParaRevisar: 3,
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
    { clave: 'oficio', nombre: 'Oficios y atención', corto: 'Oficio', descripcion: 'Ventas, cocina, reparto, almacén, limpieza. No pide estudios.', pago: 'Sueldo', elPago: 'el sueldo',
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
      clave: 'otro', tipos: ['oficio', 'tecnico', 'profesional', 'practicas_pre', 'practicas_pro'], nombre: 'Otro puesto',
      descripcion: '', tareas: [], requisitos: [], preguntas: [],
    },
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
    motivosDeCierre: [
      { clave: 'fin_contrato', texto: 'Terminó el contrato' },
      { clave: 'renuncia', texto: 'La persona renunció' },
      { clave: 'otro', texto: 'Otro motivo' },
    ],
    // Del negocio a la persona: hechos, nunca rasgos. Jamás se pregunta nada que la Ley 26772 prohíbe.
    preguntasDelNegocio: [
      { clave: 'puntual', texto: '¿Llegaba a la hora acordada?', respuestas: ['Sí', 'A veces', 'No'], positiva: 'Sí' },
      { clave: 'tareas', texto: '¿Hacía las tareas del puesto?', respuestas: ['Sí', 'A veces', 'No'], positiva: 'Sí' },
      { clave: 'avisaba', texto: '¿Avisaba cuando no podía ir?', respuestas: ['Sí', 'A veces', 'No'], positiva: 'Sí' },
      { clave: 'respeto', texto: '¿Trató con respeto a compañeros y clientes?', respuestas: ['Sí', 'A veces', 'No'], positiva: 'Sí' },
      { clave: 'volveria', texto: '¿Volvería a contratar a esta persona?', respuestas: ['Sí', 'No'], positiva: 'Sí' },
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
      contratado: { titulo: '¡Consiguió el puesto!', texto: '{empresa} le eligió para {puesto}.', correo: true },
      descartado: { titulo: 'Resultado de su postulación', texto: 'Esta vez {empresa} siguió con otras personas para {puesto}.', correo: true },
      sin_respuesta: { titulo: 'La empresa no respondió', texto: '{empresa} no respondió a tiempo a su postulación a {puesto}. La cerramos.' },
      cerrada: { titulo: 'El aviso se cerró', texto: '{empresa} cerró el aviso {puesto}.' },
    },
    persona: {
      mensaje: { titulo: 'Tiene un mensaje', texto: '{empresa} le escribió por {puesto}.' },
      valorar: { titulo: 'Valore su trabajo en {empresa}', texto: 'Terminó su trabajo. Tiene hasta el {fecha} para valorar.' },
      publicada: { titulo: 'Se publicó su valoración', texto: 'Ya puede leer lo que {empresa} respondió y contestar.' },
    },
    empresa: {
      nueva: { titulo: 'Nueva postulación', texto: '{persona} postuló a {puesto}.' },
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

  // Los mensajes que el sistema manda solo. {puesto} y {empresa} se reemplazan.
  mensajes: {
    noEstaVez: 'Gracias por postular a {puesto} en {empresa}. Esta vez seguimos con otras personas. Le agradecemos su tiempo y le deseamos éxito.',
    sinRespuesta: 'La empresa no respondió a tiempo. Cerramos su postulación para que no siga esperando. Le mostramos avisos parecidos.',
    avisoCerrado: '{empresa} cerró el aviso {puesto}. Gracias por postular. Le mostramos avisos parecidos.',
    meInteresa: 'A {empresa} le interesa su perfil para {puesto}. Ya pueden conversar por aquí.',
    contratado: '{empresa} le eligió para {puesto}. ¡Felicitaciones!',
    alertaEstafa: 'Ojo: un trabajo serio nunca le pide plata para postular o empezar. Si le piden pagar algo, repórtelo.',
  },
};
