/* Talento, maqueta del rediseño: los datos de ejemplo.
   Los negocios y las personas son inventados, los mismos del prototipo (prototipos/talento).
   Lo que puede variar (el sueldo mínimo, los planes, los motivos, los plazos) es un dato con nombre,
   como pide arquitectura/bases/03-nada-fijo-en-el-codigo.md. En el módulo real serán catálogos con
   vigencia y el catálogo de textos. */
window.D = {
  // Lunes 7 de diciembre de 2026: el «hoy» de la maqueta.
  hoy: [2026, 11, 7],

  // S/ 1,230 desde el 1-oct-2026 (DS 015-2026-TR), el mismo dato del prototipo. De él salen el mínimo
  // por día, por hora y el de la jornada nocturna (35 % más, DS 007-2002-TR). Lo demás es la regla
  // de producción (RF-TAL-03), con los mismos datos que siembra paquetes/paises/pe/semillas.ts: desde
  // un promedio de 4 horas al día sobre la semana laboral (5 días, o 6 si se trabajan 6 o más), lo de
  // la semana con el descanso pagado (1 jornada), llevado al mes con 30/7, no baja del mínimo.
  minimo: {
    mensual: 1230, desde: '01/10/2026', norma: 'DS 015-2026-TR', dias: 30, horas: 8, nocturno: 0.35,
    umbral: 4, semana: { desde: 5, hasta: 6 }, descanso: 1, fraccionSemana: { a: 7, b: 30 },
  },
  pension: 0.13, // el descuento de la ONP que se muestra en «Lo que se lleva a casa»
  plazoRespuesta: 10, // días que tiene el negocio para responder cada postulación
  diasParaDecidir: 5, // tras ♥, el negocio cita, contrata o decide
  cupo: 12, // postulaciones abiertas a la vez
  diasParaCorregir: 10, // días para volver a publicar sin gastar un aviso cerrado para corregir; nunca pasa de su vencimiento

  sellos: {
    responde: { nombre: 'Responde a tiempo', icono: 'rayo', base: 'Responde en {dias} días en promedio' },
    puestos: { nombre: 'Puestos reales', icono: 'maletin', base: '{con} de {de} avisos terminaron en una contratación' },
    citas: { nombre: 'Cumple sus citas', icono: 'calendario', base: 'Recibió a la hora a {con} de {de} personas citadas' },
    planilla: { nombre: 'Planilla desde el inicio', icono: 'documento', base: 'Lo confirmaron {con} personas' },
    sueldo: { nombre: 'Sueldo y horario cumplidos', icono: 'moneda', base: 'Lo confirmaron {con} personas' },
    capacita: { nombre: 'Capacita y promueve', icono: 'subir', base: 'Lo confirmaron {con} personas' },
  },

  // R29 (RF-TAL-02 y RF-TAL-04). numeroRuc: inventado, con su dígito bien puesto, y solo en los de empresa. razonSocial: la que
  // trae la SUNAT, nunca la de una persona natural.
  negocios: [
    { id: 'trigo', nombre: 'Panadería Trigo Dorado', corto: 'Trigo Dorado', rubro: 'Panadería', distrito: 'Los Olivos', duena: 'Rosa Quispe',
      ruc: true, numeroRuc: '20000000117', razonSocial: 'INVERSIONES TRIGO DORADO E.I.R.L.', desde: 'marzo de 2026', responde: { pct: 93, dias: 2 }, gente: 12,
      sellos: { responde: { dias: 2 }, puestos: { con: 5, de: 6 }, planilla: { con: 4 }, capacita: { con: 3 } },
      historia: 'Horneamos desde 2009 en Los Olivos y desde 2025 tenemos una tienda en Comas. Empezamos con un horno y hoy somos doce personas en dos turnos.',
      dia: 'El turno empieza a las 4:00 con la masa del pan francés. A las 6:00 sale la primera hornada y a las 9:00 se prepara el pan dulce.',
      extra: ['Desayuno en el turno', 'Uniforme sin costo', 'Pago quincenal'],
      fotos: ['El horno de piso', 'La mesa de amasado', 'El mostrador'] },
    { id: 'tornillo', nombre: 'Ferretería El Tornillo Feliz', corto: 'El Tornillo Feliz', rubro: 'Ferretería', distrito: 'Comas', duena: 'Julio Ramírez',
      // RUC de persona natural (empieza con 10): el cartel no lleva su nombre (RF-TAL-31) y lo público no dice su razón social (RF-TAL-04).
      ruc: true, rucDePersonaNatural: true, numeroRuc: '10000000103', desde: 'abril de 2026', responde: { pct: 88, dias: 3 }, gente: 5,
      sellos: { sueldo: { con: 3 } },
      historia: 'Ferretería de barrio con reparto a obras de la zona.', dia: 'Se abre a las 8:00. Por la mañana llegan los pedidos de obra.',
      extra: ['Pago semanal'], fotos: ['El mostrador', 'El almacén'] },
    { id: 'pancho', nombre: 'Minimarket Don Pancho', corto: 'Don Pancho', rubro: 'Bodega y minimarket', distrito: 'Santiago de Surco', duena: 'Francisco Díaz',
      ruc: true, numeroRuc: '20000000125', razonSocial: 'MINIMARKET DON PANCHO S.A.C.', desde: 'febrero de 2026', responde: { pct: 90, dias: 2 }, gente: 18,
      sellos: { responde: { dias: 2 }, sueldo: { con: 6 }, planilla: { con: 5 } },
      historia: 'Dos locales abiertos todo el día.', dia: 'Tres turnos: mañana, tarde y noche.',
      extra: ['Movilidad en el turno noche', 'Planilla desde el primer día'], fotos: ['La caja', 'Los pasillos'] },
    { id: 'brasa', nombre: 'Pollería La Brasa de Oro', corto: 'La Brasa de Oro', rubro: 'Restaurante', distrito: 'San Martín de Porres', duena: 'Martín Flores',
      ruc: false, desde: 'noviembre de 2026', responde: null, gente: 7, sellos: {},
      historia: 'Pollería familiar.', dia: 'La cocina prende el horno a las 15:00.', extra: ['Cena en el turno'], fotos: ['La cocina'] },
    { id: 'norte', nombre: 'Restaurante Sabores del Norte', corto: 'Sabores del Norte', rubro: 'Restaurante', distrito: 'Independencia', duena: 'Elena Torres',
      ruc: true, numeroRuc: '20000000133', razonSocial: 'GRUPO GASTRONOMICO SABORES DEL NORTE S.A.C.', desde: 'enero de 2026', responde: { pct: 76, dias: 4 }, gente: 9,
      sellos: { citas: { con: 9, de: 10 } },
      historia: 'Comida norteña para el almuerzo.', dia: 'El almuerzo se sirve de 12:00 a 16:00.', extra: ['Almuerzo en el turno'], fotos: ['El salón'] },
  ],

  // RF-TAL-54 (R46): lo que cada negocio cuenta de sí mismo en sus avisos. Las dos listas y el orden son los de la base
  // (empleo.giro_del_negocio y empleo.tamano_del_negocio). «Otro» se elige, y el aviso no lo muestra.
  giros: ['Bodega o minimarket', 'Panadería', 'Restaurante o pollería', 'Cafetería', 'Ferretería', 'Lavandería', 'Taller', 'Tienda de ropa', 'Botica o farmacia', 'Peluquería o barbería', 'Librería o bazar', 'Transporte o reparto', 'Construcción', 'Colegio o academia', 'Oficina o servicios', 'Otro'],
  giroSinMostrar: 'Otro',
  tamanos: ['1 a 3 personas', '4 a 10 personas', '11 a 50 personas', 'Más de 50 personas'],
  letrasDeLaFrase: 160, letrasDelNombre: 120,
  // El de El Tornillo Feliz es de una persona: el público no lee su nombre ni una frase. La Brasa de Oro no llenó nada.
  fichas: {
    trigo: { nombre: 'Panadería Trigo Dorado', giro: 'Panadería', desde: '2009', personas: '11 a 50 personas', frase: 'Panadería de barrio con hornos propios y dos tiendas.' },
    tornillo: { nombre: 'Ferretería El Tornillo Feliz', giro: 'Ferretería', desde: '2014', personas: '1 a 3 personas', frase: '' },
    pancho: { nombre: 'Minimarket Don Pancho', giro: 'Bodega o minimarket', desde: '2016', personas: '11 a 50 personas', frase: '' },
    brasa: { nombre: 'Pollería La Brasa de Oro', giro: '', desde: '', personas: '', frase: '' },
    norte: { nombre: 'Restaurante Sabores del Norte', giro: 'Restaurante o pollería', desde: '2018', personas: '4 a 10 personas', frase: 'Comida norteña para el almuerzo, hecha en el día.' },
  },
  // Un nombre y una frase nuevos que esperan al equipo, y por qué no aprueba uno (empleo.motivo_de_la_ficha).
  fichaNueva: { nombre: 'Panadería Trigo Dorado de Los Olivos', frase: 'Pan caliente desde las seis, con diez años en la zona.' },
  motivosDeLaFicha: ['El nombre es de otro negocio.', 'El nombre no parece del mismo negocio que su RUC.', 'Trae un teléfono, un correo o un enlace.', 'Pide dinero a quien postula.', 'Trae palabras que ofenden o discriminan.', 'No se entiende lo que dice.'],

  // RF-TAL-32: la lista de distritos es del paquete del país, con su fuente y su fecha. Aquí va una muestra
  // chica, con dos nombres repetidos, para probar que la provincia los distingue. conocidos: nombres no
  // oficiales con los que la gente busca el distrito.
  distritos: [
    { id: 'ate', nombre: 'Ate', provincia: 'Lima' },
    { id: 'comas', nombre: 'Comas', provincia: 'Lima' },
    { id: 'independencia-lima', nombre: 'Independencia', provincia: 'Lima' },
    { id: 'independencia-huaraz', nombre: 'Independencia', provincia: 'Huaraz' },
    { id: 'la-victoria-lima', nombre: 'La Victoria', provincia: 'Lima', conocidos: ['Gamarra'] },
    { id: 'la-victoria-chiclayo', nombre: 'La Victoria', provincia: 'Chiclayo' },
    { id: 'los-olivos', nombre: 'Los Olivos', provincia: 'Lima' },
    { id: 'miraflores-lima', nombre: 'Miraflores', provincia: 'Lima' },
    { id: 'miraflores-arequipa', nombre: 'Miraflores', provincia: 'Arequipa' },
    { id: 'san-juan-de-lurigancho', nombre: 'San Juan de Lurigancho', provincia: 'Lima', conocidos: ['SJL'] },
    { id: 'san-martin-de-porres', nombre: 'San Martín de Porres', provincia: 'Lima', conocidos: ['SMP'] },
    { id: 'santiago-de-surco', nombre: 'Santiago de Surco', provincia: 'Lima', conocidos: ['Surco'] },
  ],
  // Dónde trabaja cada negocio. Todos los planes pueden tener varias sedes: que el aviso diga
  // dónde se trabaja de verdad no se cobra, porque una dirección equivocada manda a la persona
  // al lugar equivocado. Lo que suma el plan Varias sedes es ordenar avisos, postulantes y
  // equipo por sede. RF-TAL-32: en pantalla se llaman «locales». punto: [latitud, longitud] del local, o null si no lo dejó. zona: dónde
  // quedó el centro del círculo respecto del local, en metros hacia el norte y el este; se
  // sortea una vez y se guarda (ver «ubicacion»). revision: la sede es nueva o cambió de lugar
  // y una persona de Coddvisor la revisa antes de que salga en un aviso. direccionRevisada: el
  // equipo de Coddvisor revisó que la dirección sea un local del negocio, que es persona
  // jurídica: solo así la primera entrevista puede ser en el local (RF-TAL-14).
  sedes: [
    { id: 's1', negocio: 'trigo', nombre: 'Local principal', principal: true, tipoLocal: 'calle', direccion: 'Av. Los Trigales 245', distrito: 'Los Olivos', provincia: 'Lima', referencia: 'Frente al parque Las Flores', punto: [-11.9684, -77.0716], zona: { n: 64, e: -92 }, direccionRevisada: true },
    { id: 's2', negocio: 'trigo', nombre: 'Tienda de Comas', tipoLocal: 'galeria', direccion: 'Mercado Los Jazmines, puesto 112', distrito: 'Comas', provincia: 'Lima', referencia: 'Entrada por la avenida, al lado de las frutas', punto: [-11.9402, -77.0463], zona: { n: -71, e: 58 } },
    { id: 's3', negocio: 'tornillo', nombre: 'Local principal', principal: true, tipoLocal: 'calle', direccion: 'Jr. Los Pinos 880', distrito: 'Comas', provincia: 'Lima', referencia: 'A media cuadra del paradero', punto: [-11.9361, -77.0512], zona: { n: 40, e: 110 } },
    { id: 's4', negocio: 'pancho', nombre: 'Local de la avenida', principal: true, tipoLocal: 'calle', direccion: 'Av. Los Cedros 1520', distrito: 'Santiago de Surco', provincia: 'Lima', referencia: 'Esquina con la calle Las Gardenias', punto: [-12.1388, -76.9951], zona: { n: -96, e: -48 } },
    { id: 's5', negocio: 'pancho', nombre: 'Local del parque', tipoLocal: 'calle', direccion: 'Calle Los Robles 310', distrito: 'Santiago de Surco', provincia: 'Lima', referencia: 'Frente al parque de los Robles', punto: [-12.1296, -76.9842], zona: { n: 85, e: 70 } },
    { id: 's6', negocio: 'brasa', nombre: 'Local principal', principal: true, tipoLocal: 'calle', direccion: 'Av. Las Palmeras 1120', distrito: 'San Martín de Porres', provincia: 'Lima', referencia: '', punto: [-12.0012, -77.0838], zona: { n: -60, e: -100 } },
    { id: 's7', negocio: 'norte', nombre: 'Local principal', principal: true, tipoLocal: 'calle', direccion: 'Av. Los Andes 455', distrito: 'Independencia', provincia: 'Lima', referencia: 'Segundo piso', punto: null, zona: null },
  ],
  // Qué tipo de local es. Del tipo salen el radio de la zona que ve el público y el cuidado
  // extra: una casa se protege más que un local a la calle, para el dueño y para quien va.
  tiposDeLocal: [
    { clave: 'calle', texto: 'Local a la calle', nota: 'Tienda, taller o restaurante con puerta a la calle.', radio: 300 },
    { clave: 'galeria', texto: 'Dentro de un mercado, galería o centro comercial', nota: 'El puesto está dentro de un edificio conocido.', radio: 300 },
    { clave: 'casa', texto: 'En una casa o departamento', nota: 'Se trabaja en un domicilio.', radio: 600, cuidado: true },
  ],
  // El mapa. El local queda siempre dentro del círculo, nunca en el centro: el centro se corre al
  // azar entre estas fracciones del radio, una vez, y se guarda (si se sorteara en cada consulta,
  // repetirla lo promediaría). Mover el punto menos de metrosParaCambiarLaZona conserva la zona,
  // para que no se pueda ir descubriendo el centro de a poco. Un punto a más de
  // kmMaximosDelDistrito del centro de su distrito no es de ese distrito.
  ubicacion: {
    desplazamiento: { desde: 0.2, hasta: 0.55 }, metrosParaCambiarLaZona: 150, kmMaximosDelDistrito: 15,
    // Mover el punto más que esto cuenta como cambiar de dirección: si no, se revisa un local y se publica otro.
    metrosQueSeRevisan: 1000,
  },
  centrosDeDistrito: {
    'Comas': [-11.9390, -77.0490], 'Independencia': [-11.9925, -77.0540], 'Los Olivos': [-11.9700, -77.0700],
    'San Martín de Porres': [-12.0000, -77.0850], 'Santiago de Surco': [-12.1400, -76.9930], 'Ate': [-12.0258, -76.9170],
  },

  // RF-TAL-30: el catálogo de requisitos del Perú. Lo carga Coddvisor; el negocio no escribe los suyos.
  // oficios vacío: sirve para todo oficio. «ensena» es «Se enseña aquí». El abogado revisa la lista antes de abrir.
  requisitos: [
    { codigo: 'fines_de_semana', nombre: 'Trabajar sábados, domingos y feriados', grupos: ['indispensable', 'suma'], oficios: [], dejaFuera: 'no puede trabajar esos días' },
    { codigo: 'atender_clientes', nombre: 'Atender a los clientes', grupos: ['indispensable', 'suma', 'ensena'], oficios: [], dejaFuera: 'nunca ha atendido público' },
    { codigo: 'sacar_cuentas', nombre: 'Sacar cuentas y dar el vuelto', grupos: ['indispensable', 'suma', 'ensena'], oficios: [], dejaFuera: 'todavía no se maneja con las cuentas' },
    { codigo: 'anotar_en_celular', nombre: 'Usar un celular para anotar pedidos o registros', grupos: ['indispensable', 'suma', 'ensena'], oficios: [], dejaFuera: 'no está acostumbrado a anotar en un celular' },
    { codigo: 'cobrar_billeteras', nombre: 'Cobrar con billeteras del celular', grupos: ['suma', 'ensena'], oficios: ['tienda', 'mesas', 'caja', 'reparto', 'ventas'], dejaFuera: 'no ha cobrado así antes' },
    { codigo: 'carne_de_sanidad', nombre: 'Carné de sanidad vigente', grupos: ['indispensable', 'suma'], oficios: ['cocina', 'mesas', 'panaderia'], dejaFuera: 'todavía no lo saca' },
    { codigo: 'higiene_al_preparar', nombre: 'Conocer las reglas de higiene al preparar comida', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['cocina', 'panaderia'], dejaFuera: 'no conoce esas reglas' },
    { codigo: 'recetas_de_la_casa', nombre: 'Preparar las recetas y salsas de la casa', grupos: ['ensena'], oficios: ['cocina', 'panaderia'], dejaFuera: 'no las conoce todavía' },
    { codigo: 'reponer_productos', nombre: 'Ordenar y reponer los productos', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['tienda'], dejaFuera: 'nunca lo ha hecho' },
    { codigo: 'revisar_vencimientos', nombre: 'Revisar las fechas de vencimiento', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['tienda'], dejaFuera: 'no está acostumbrado a revisarlas' },
    { codigo: 'usar_freidora_o_plancha', nombre: 'Saber usar freidora o plancha', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['cocina'], dejaFuera: 'nunca las ha usado' },
    { codigo: 'servir_mesas', nombre: 'Servir en las mesas', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['mesas'], dejaFuera: 'nunca lo ha hecho' },
    { codigo: 'pedidos_por_mesa', nombre: 'Tomar pedidos y llevar la cuenta de cada mesa', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['mesas'], dejaFuera: 'no lo ha hecho antes' },
    { codigo: 'conocer_la_carta', nombre: 'Conocer la carta del local', grupos: ['ensena'], oficios: ['mesas'], dejaFuera: 'no la conoce todavía' },
    { codigo: 'programa_de_ventas', nombre: 'Cobrar con un programa de ventas o una máquina registradora', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['caja'], dejaFuera: 'no ha usado uno' },
    { codigo: 'boletas_y_facturas', nombre: 'Entregar boletas y facturas', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['caja'], dejaFuera: 'nunca las ha hecho' },
    { codigo: 'cuadrar_la_caja', nombre: 'Cuadrar la caja al final del turno', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['caja'], dejaFuera: 'nunca ha cuadrado una caja' },
    { codigo: 'licencia_de_moto', nombre: 'Licencia para manejar moto, vigente', grupos: ['indispensable', 'suma'], oficios: ['reparto'], dejaFuera: 'no tiene esa licencia' },
    { codigo: 'licencia_de_auto', nombre: 'Licencia para manejar auto o furgoneta, vigente', grupos: ['indispensable', 'suma'], oficios: ['reparto'], dejaFuera: 'no tiene esa licencia' },
    { codigo: 'usar_mapa_del_celular', nombre: 'Usar el mapa del celular para llegar', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['reparto'], dejaFuera: 'no lo ha usado' },
    { codigo: 'contar_mercaderia', nombre: 'Contar y registrar la mercadería', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['almacen'], dejaFuera: 'nunca lo ha hecho' },
    { codigo: 'revisar_lo_que_llega', nombre: 'Comparar lo que llega con la guía o la factura', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['almacen'], dejaFuera: 'no conoce esos papeles' },
    { codigo: 'ordenar_por_fecha', nombre: 'Ordenar la mercadería para que salga primero la más antigua', grupos: ['suma', 'ensena'], oficios: ['almacen'], dejaFuera: 'no conoce esa forma de ordenar' },
    { codigo: 'hojas_de_calculo', nombre: 'Usar hojas de cálculo', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['almacen'], dejaFuera: 'no sabe usarlas' },
    { codigo: 'productos_de_limpieza', nombre: 'Usar productos de limpieza con cuidado', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['limpieza'], dejaFuera: 'no los conoce' },
    { codigo: 'limpiar_banos_y_cocinas', nombre: 'Limpiar baños y cocinas', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['limpieza'], dejaFuera: 'nunca lo ha hecho en un local' },
    { codigo: 'maquinas_de_limpieza', nombre: 'Usar lustradora o aspiradora de local', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['limpieza'], dejaFuera: 'nunca las ha usado' },
    { codigo: 'masas_y_horno', nombre: 'Preparar masas y hornear', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['panaderia'], dejaFuera: 'todavía no sabe hacerlo' },
    { codigo: 'ofrecer_y_cerrar_ventas', nombre: 'Ofrecer productos y cerrar una venta', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['ventas'], dejaFuera: 'nunca ha vendido' },
    { codigo: 'pedidos_por_mensaje', nombre: 'Responder pedidos por mensajes', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['ventas'], dejaFuera: 'no lo ha hecho antes' },
    { codigo: 'volver_a_contactar', nombre: 'Anotar a los clientes y volver a buscarlos', grupos: ['indispensable', 'suma', 'ensena'], oficios: ['ventas'], dejaFuera: 'no lo ha hecho antes' },
    { codigo: 'conocer_los_productos', nombre: 'Conocer los productos del local', grupos: ['suma', 'ensena'], oficios: ['ventas'], dejaFuera: 'no los conoce todavía' },
  ],
  gruposDeRequisito: [{ clave: 'indispensable', texto: 'Indispensable' }, { clave: 'suma', texto: 'Suma' }, { clave: 'ensena', texto: 'Se enseña aquí' }],
  indispensablesPorAviso: 3,

  // tipo: oficio, tecnico, profesional, practicas. pago.por: mes, dia, hora. hace y vence en días.
  // resumen: el puesto en una o dos frases. funciones: lo que hará la persona, una tarea por línea.
  // beneficios: lo que el negocio ofrece además del sueldo en ESTE puesto (cada puesto ofrece lo suyo;
  // lo del negocio en general queda en negocios[].extra).
  avisos: [
    { id: 'a1', sede: 's1', negocio: 'trigo', puesto: 'Ayudante de panadería',
      resumen: 'Buscamos a dos personas que nos ayuden con el pan de la mañana. Le enseñamos desde el primer día.',
      funciones: ['Preparar la masa del pan francés con el maestro panadero', 'Cuidar los tiempos del horno y sacar las bandejas', 'Ordenar el pan en el mostrador antes de abrir', 'Dejar limpia la mesa de amasado al terminar'],
      beneficios: ['Desayuno en el turno', 'Uniforme sin costo', 'Pago quincenal'],
      turno: 'Turno de madrugada', area: 'Panadería', tipo: 'oficio', jornada: 'Tiempo completo',
      pago: { min: 1250, max: 1450, por: 'mes' }, horario: 'De 4:00 a 12:00, de lunes a sábado', modalidad: 'Presencial', sinExperiencia: true,
      // Dos formas de pago: Postulantes dice a cuál postuló cada persona. La primera es `pago`.
      opciones: [{ min: 1250, max: 1450, por: 'mes', horasSemana: 48, dias: 6, personas: 1 }, { min: 80, por: 'dia', horasSemana: 24, dias: 3, personas: 1 }],
      personas: 2, hace: 4, vence: 26, horasSemana: 48, dias: 6,
      oficio: 'panaderia', requisitos: [{ r: 'carne_de_sanidad', g: 'indispensable' }, { r: 'fines_de_semana', g: 'indispensable' }, { r: 'atender_clientes', g: 'suma' }, { r: 'masas_y_horno', g: 'ensena' }, { r: 'higiene_al_preparar', g: 'ensena' }],
      preguntas: ['¿Puede llegar a las 4:00 de lunes a sábado?', '¿Ha trabajado antes con hornos o masas?'],
      escalera: { a: 'Maestro panadero', sueldo: 2100, casos: 2, meses: 14 }, cifras: { vistas: 212, postulan: 8 } },
    { id: 'a2', sede: 's2', negocio: 'trigo', puesto: 'Atención en tienda',
      resumen: 'Para atender el mostrador los sábados y domingos, cuando más clientas llegan.',
      funciones: ['Atender a las clientas en el mostrador', 'Cobrar en efectivo, con Yape o con Plin', 'Reponer el pan y los pasteles en las vitrinas'],
      beneficios: ['Desayuno en el turno', 'Uniforme sin costo'],
      turno: 'Fines de semana', area: 'Atención', tipo: 'oficio', jornada: 'Por días',
      pago: { min: 70, por: 'dia' }, horario: 'Sábados y domingos, de 7:00 a 15:00', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 27, vence: 3, horasSemana: 16, dias: 2, oficio: 'tienda', requisitos: [{ r: 'atender_clientes', g: 'indispensable' }, { r: 'cobrar_billeteras', g: 'suma' }, { r: 'reponer_productos', g: 'ensena' }], preguntas: [], cifras: { vistas: 98, postulan: 2 } },
    { id: 'a3', sede: 's3', negocio: 'tornillo', puesto: 'Ayudante de ferretería',
      resumen: 'Para atender el mostrador y alistar los pedidos de obra de la mañana.',
      funciones: ['Atender a los clientes en el mostrador', 'Buscar y alistar los pedidos de obra', 'Recibir la mercadería y ordenarla en el almacén'],
      beneficios: ['Pago semanal'],
      turno: 'Medio tiempo', area: 'Almacén', tipo: 'oficio', jornada: 'Medio tiempo',
      pago: { min: 1230, por: 'mes' }, horario: 'De 8:00 a 12:00, de lunes a sábado', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 2, vence: 28, horasSemana: 24, dias: 6, oficio: 'tienda', requisitos: [{ r: 'atender_clientes', g: 'indispensable' }, { r: 'sacar_cuentas', g: 'suma' }, { r: 'reponer_productos', g: 'ensena' }], preguntas: [], cifras: { vistas: 64, postulan: 3 } },
    { id: 'a4', sede: 's3', negocio: 'tornillo', puesto: 'Reparto de pedidos en moto',
      resumen: 'Para llevar los pedidos de la ferretería a obras y casas de Comas y alrededores.',
      funciones: ['Llevar los pedidos a obras y casas de la zona', 'Revisar que cada pedido salga completo', 'Cobrar al entregar, si el pedido no está pagado'],
      beneficios: ['Pago semanal', 'Combustible a cargo del negocio'],
      turno: 'Por días', area: 'Reparto', tipo: 'oficio', jornada: 'Por días',
      pago: { min: 60, por: 'dia' }, horario: 'De lunes a sábado, por turnos', modalidad: 'Presencial', sinExperiencia: false,
      personas: 2, hace: 9, vence: 21, horasSemana: 48, dias: 6, oficio: 'reparto', requisitos: [{ r: 'licencia_de_moto', g: 'indispensable' }, { r: 'usar_mapa_del_celular', g: 'suma' }, { r: 'cobrar_billeteras', g: 'ensena' }], preguntas: ['¿Conoce las calles de Comas?'], cifras: { vistas: 140, postulan: 5 } },
    { id: 'a5', sede: 's4', negocio: 'pancho', puesto: 'Caja en minimarket',
      resumen: 'Para la caja de la tarde. Si nunca trabajó en caja, le enseñamos en la primera semana.',
      funciones: ['Cobrar en efectivo, con tarjeta, Yape o Plin', 'Dar el vuelto y cuadrar la caja al cerrar su turno', 'Ordenar los productos cerca de la caja'],
      beneficios: ['Capacitación en la primera semana'],
      turno: 'Medio tiempo', area: 'Caja', tipo: 'oficio', jornada: 'Medio tiempo',
      pago: { min: 11, por: 'hora' }, horario: 'De 14:00 a 18:00, de lunes a sábado', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 1, vence: 29, horasSemana: 24, dias: 6, oficio: 'caja', requisitos: [{ r: 'sacar_cuentas', g: 'indispensable' }, { r: 'cobrar_billeteras', g: 'suma' }, { r: 'programa_de_ventas', g: 'ensena' }], preguntas: [], cifras: { vistas: 51, postulan: 4 } },
    { id: 'a6', sede: 's4', negocio: 'pancho', puesto: 'Prácticas de contabilidad',
      resumen: 'Prácticas para quien estudia contabilidad: aprenderá cómo se llevan las cuentas de un negocio de verdad.',
      funciones: ['Registrar las compras y las ventas del día', 'Ordenar los comprobantes de los dos locales', 'Ayudar a preparar la declaración del mes'],
      beneficios: ['Constancia de prácticas', 'Horario que respeta sus clases'],
      turno: 'Para estudiantes', area: 'Contabilidad', tipo: 'practicas', jornada: 'Prácticas',
      pago: { min: 1230, por: 'mes', subvencion: true }, horario: 'De 9:00 a 15:00, de lunes a viernes', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 6, vence: 24, horasSemana: 30, dias: 5, oficio: 'otro', requisitos: [{ r: 'sacar_cuentas', g: 'indispensable' }, { r: 'anotar_en_celular', g: 'suma' }], preguntas: ['¿En qué ciclo está?'], cifras: { vistas: 77, postulan: 6 } },
    { id: 'a7', sede: 's5', negocio: 'pancho', puesto: 'Cajero o cajera',
      resumen: 'Para la caja del turno noche. Pedimos un año en caja.',
      funciones: ['Cobrar y cuadrar la caja del turno', 'Recibir la mercadería que llega de noche', 'Cuidar el orden del local hasta el cambio de turno'],
      beneficios: ['Movilidad en el turno noche'],
      turno: 'Turno noche', area: 'Caja', tipo: 'oficio', jornada: 'Tiempo completo',
      pago: { min: 1700, por: 'mes' }, horario: 'De 22:00 a 6:00, cinco noches a la semana', modalidad: 'Presencial', sinExperiencia: false, noche: true,
      personas: 1, hace: 12, vence: 18, horasSemana: 40, dias: 5, oficio: 'caja', requisitos: [{ r: 'cuadrar_la_caja', g: 'indispensable' }, { r: 'sacar_cuentas', g: 'indispensable' }, { r: 'boletas_y_facturas', g: 'suma' }], preguntas: [], cifras: { vistas: 88, postulan: 2 } },
    { id: 'a8', sede: 's6', negocio: 'brasa', puesto: 'Ayudante de cocina',
      resumen: 'Para la cocina de la cena, con experiencia en cocina.',
      funciones: ['Picar y dejar listas las guarniciones', 'Ayudar con el pollo y las papas en las horas de más pedidos', 'Dejar limpia la cocina al cerrar'],
      beneficios: ['Cena en el turno'],
      turno: 'Para la cena', area: 'Cocina', tipo: 'oficio', jornada: 'Tiempo completo',
      pago: { min: 1300, por: 'mes' }, horario: 'De 15:00 a 23:00, de martes a domingo', modalidad: 'Presencial', sinExperiencia: false,
      // opciones: un aviso puede ofrecer más de una forma de pago y quien postula elige. La primera es `pago`.
      opciones: [{ min: 1300, por: 'mes', horasSemana: 48, dias: 6, personas: 1 }, { min: 80, por: 'dia', horasSemana: 24, dias: 3, personas: 2 }, { min: 1500, por: 'mes', horasSemana: 48, dias: 6, personas: 1 }],
      personas: 1, hace: 5, vence: 25, horasSemana: 48, dias: 6, oficio: 'cocina', requisitos: [{ r: 'carne_de_sanidad', g: 'indispensable' }, { r: 'usar_freidora_o_plancha', g: 'suma' }, { r: 'higiene_al_preparar', g: 'ensena' }, { r: 'recetas_de_la_casa', g: 'ensena' }], preguntas: [], cifras: { vistas: 45, postulan: 2 } },
    { id: 'a9', sede: 's7', negocio: 'norte', puesto: 'Mozo o moza',
      resumen: 'Para atender las mesas en el almuerzo, de martes a domingo.',
      funciones: ['Recibir a los comensales y tomar los pedidos', 'Llevar los platos y cobrar en la mesa', 'Dejar las mesas listas para el siguiente turno'],
      beneficios: ['Almuerzo en el turno', 'Propinas para todo el equipo'],
      turno: 'Para el almuerzo', area: 'Atención en mesas', tipo: 'oficio', jornada: 'Medio tiempo',
      pago: { min: 9, por: 'hora' }, horario: 'De 11:00 a 16:00, de martes a domingo', modalidad: 'Presencial', sinExperiencia: true,
      personas: 2, hace: 3, vence: 27, horasSemana: 30, dias: 6, oficio: 'mesas', requisitos: [{ r: 'atender_clientes', g: 'indispensable' }, { r: 'servir_mesas', g: 'ensena' }, { r: 'conocer_la_carta', g: 'ensena' }], preguntas: [], cifras: { vistas: 70, postulan: 3 } },
    { id: 'a10', sede: 's7', negocio: 'norte', puesto: 'Técnico en contabilidad',
      resumen: 'Para llevar la contabilidad del restaurante y las declaraciones a SUNAT.',
      funciones: ['Llevar las compras, las ventas y la planilla del mes', 'Presentar las declaraciones mensuales a SUNAT', 'Preparar un resumen del mes para la dueña'],
      beneficios: ['Dos días a la semana desde su casa'],
      turno: 'Tiempo completo', area: 'Contabilidad', tipo: 'tecnico', jornada: 'Tiempo completo',
      pago: { min: 1800, max: 2200, por: 'mes' }, horario: 'De 9:00 a 18:00, de lunes a viernes', modalidad: 'Híbrido', sinExperiencia: false,
      personas: 1, hace: 8, vence: 22, horasSemana: 40, dias: 5, oficio: 'otro', requisitos: [{ r: 'sacar_cuentas', g: 'indispensable' }, { r: 'anotar_en_celular', g: 'suma' }], preguntas: [], cifras: { vistas: 133, postulan: 9 } },
    // Avisos que terminaron o se corrigen (RF-TAL-23). estado: cerrado lo cerró el negocio porque ya terminó;
    // vencido pasó su fecha; corrigiendo lo cerró para corregirlo y corregirHasta dice cuántos días le quedan para
    // publicarlo sin gastar (nunca pasa de su vencimiento). esperan: quienes siguen en Le interesa o Entrevista;
    // sinRespuesta: quienes postularon y no tienen respuesta; esperaDesde: hace cuántos días espera la primera.
    // Los de Trigo Dorado se ven en Mis avisos de Rosa; los demás, en las postulaciones de Carlos.
    { id: 'a11', sede: 's1', negocio: 'trigo', puesto: 'Ayudante de pastelería', estado: 'vencido',
      resumen: 'Para decorar tortas y armar las bandejas de dulces de la vitrina.',
      funciones: ['Decorar tortas con el maestro pastelero', 'Armar las bandejas de la vitrina'], beneficios: ['Desayuno en el turno'],
      turno: 'Turno de mañana', area: 'Panadería', tipo: 'oficio', jornada: 'Tiempo completo',
      pago: { min: 1300, por: 'mes' }, horario: 'De 7:00 a 15:00, de lunes a sábado', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 34, vence: -4, horasSemana: 48, dias: 6, oficio: 'panaderia', requisitos: [{ r: 'carne_de_sanidad', g: 'indispensable' }, { r: 'masas_y_horno', g: 'ensena' }], preguntas: [], cifras: { vistas: 140, postulan: 6, esperan: 1 } },
    { id: 'a12', sede: 's2', negocio: 'trigo', puesto: 'Limpieza del local', estado: 'corrigiendo', corregirHasta: 7,
      resumen: 'Para dejar limpia la tienda antes de abrir y al cerrar.',
      funciones: ['Limpiar el piso y las vitrinas', 'Sacar la basura al cerrar'], beneficios: ['Uniforme sin costo'],
      turno: 'Medio tiempo', area: 'Limpieza', tipo: 'oficio', jornada: 'Medio tiempo',
      pago: { min: 41, por: 'dia' }, horario: 'De 6:00 a 10:00, de lunes a sábado', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 12, vence: 18, horasSemana: 24, dias: 6, oficio: 'limpieza', requisitos: [], noPide: true, preguntas: [], cifras: { vistas: 61, postulan: 3, esperan: 1, sinRespuesta: 2, esperaDesde: 2 } },
    { id: 'a13', sede: 's1', negocio: 'trigo', puesto: 'Reparto de pan en triciclo', estado: 'cerrado',
      resumen: 'Para llevar el pan de la mañana a las bodegas del barrio.',
      funciones: ['Cargar el triciclo con los pedidos', 'Entregar en las bodegas y cobrar'], beneficios: ['Desayuno en el turno'],
      turno: 'Turno de madrugada', area: 'Reparto', tipo: 'oficio', jornada: 'Medio tiempo',
      pago: { min: 45, por: 'dia' }, horario: 'De 5:00 a 9:00, de lunes a sábado', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 20, vence: 10, horasSemana: 24, dias: 6, oficio: 'reparto', requisitos: [{ r: 'usar_mapa_del_celular', g: 'ensena' }], preguntas: [], cifras: { vistas: 88, postulan: 5, esperan: 2 } },
    { id: 'a14', sede: 's7', negocio: 'norte', puesto: 'Reparto de pedidos', estado: 'cerrado',
      resumen: 'Para llevar los pedidos del almuerzo a las oficinas cercanas.',
      funciones: ['Recoger los pedidos en cocina', 'Entregarlos a tiempo y cobrar'], beneficios: ['Almuerzo en el turno'],
      turno: 'Mediodía', area: 'Reparto', tipo: 'oficio', jornada: 'Medio tiempo',
      pago: { min: 50, por: 'dia' }, horario: 'De 11:00 a 15:00, de lunes a sábado', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 15, vence: 15, horasSemana: 24, dias: 6, oficio: 'reparto', requisitos: [{ r: 'cobrar_billeteras', g: 'suma' }], preguntas: [], cifras: { vistas: 70, postulan: 4 } },
    { id: 'a15', sede: 's6', negocio: 'brasa', puesto: 'Lavado de vajilla',
      resumen: 'Para tener lista la vajilla en las horas de más clientes.',
      funciones: ['Lavar y ordenar la vajilla', 'Dejar limpia la cocina al cerrar'], beneficios: ['Cena en el turno'],
      turno: 'Turno de tarde', area: 'Cocina', tipo: 'oficio', jornada: 'Tiempo completo',
      pago: { min: 1230, por: 'mes' }, horario: 'De 15:00 a 23:00, de martes a domingo', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 1, vence: 29, horasSemana: 48, dias: 6, oficio: 'cocina', requisitos: [{ r: 'carne_de_sanidad', g: 'indispensable' }], preguntas: [], cifras: { vistas: 12, postulan: 1 } },
    { id: 'a16', sede: 's4', negocio: 'pancho', puesto: 'Almacén y despacho', estado: 'corrigiendo', corregirHasta: 7,
      resumen: 'Para recibir la mercadería y preparar los pedidos del día.',
      funciones: ['Recibir y contar la mercadería', 'Preparar los pedidos para el reparto'], beneficios: ['Pago quincenal'],
      turno: 'Turno de mañana', area: 'Almacén', tipo: 'oficio', jornada: 'Tiempo completo',
      pago: { min: 1350, por: 'mes' }, horario: 'De 7:00 a 15:00, de lunes a sábado', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 10, vence: 20, horasSemana: 48, dias: 6, oficio: 'almacen', requisitos: [{ r: 'contar_mercaderia', g: 'ensena' }], preguntas: [], cifras: { vistas: 54, postulan: 3 } },
    { id: 'a17', sede: 's5', negocio: 'pancho', puesto: 'Reposición de góndolas',
      resumen: 'Para dejar las góndolas llenas antes de abrir.',
      funciones: ['Reponer los productos antes de abrir', 'Revisar las fechas de vencimiento'], beneficios: ['Pago quincenal'],
      turno: 'Turno de madrugada', area: 'Almacén', tipo: 'oficio', jornada: 'Tiempo completo', noche: true,
      pago: { min: 1700, por: 'mes' }, horario: 'De 4:00 a 12:00, de lunes a sábado', modalidad: 'Presencial', sinExperiencia: true,
      personas: 1, hace: 5, vence: 25, horasSemana: 48, dias: 6, oficio: 'almacen', requisitos: [], preguntas: [], cifras: { vistas: 39, postulan: 2 } },
  ],

  tipos: [
    { clave: '', texto: 'Todos' }, { clave: 'oficio', texto: 'Oficios y atención' }, { clave: 'tecnico', texto: 'Técnicos' },
    { clave: 'profesional', texto: 'Profesionales' }, { clave: 'practicas', texto: 'Prácticas' },
  ],
  distritosCerca: { 'Los Olivos': ['Los Olivos', 'Comas', 'San Martín de Porres', 'Independencia'] },
  // RF-TAL-48: los puestos frecuentes, con lo que llenan. Los mismos de paquetes/paises/pe/puestos.json, que trae todos.
  puestos: [
    { nombre: 'Atención en tienda', oficio: 'tienda', tareas: ['Atender y orientar a los clientes', 'Cobrar en efectivo, con billetera digital o con tarjeta', 'Reponer y ordenar los productos'] },
    { nombre: 'Cajero', oficio: 'caja', tareas: ['Cobrar y dar vuelto', 'Emitir boletas', 'Cuadrar la caja al cierre'] },
    { nombre: 'Atención en mesas', oficio: 'mesas', tareas: ['Tomar pedidos', 'Servir y recoger mesas', 'Cobrar la cuenta'] },
    { nombre: 'Repartidor en moto', oficio: 'reparto', tareas: ['Recoger y entregar pedidos', 'Cobrar contra entrega', 'Cuidar la mercadería'] },
    { nombre: 'Ayudante de cocina', oficio: 'cocina', tareas: ['Preparar ingredientes', 'Mantener limpia la cocina', 'Apoyar en el despacho de platos'] },
    { nombre: 'Almacenero', oficio: 'almacen', tareas: ['Recibir mercadería', 'Ordenar el almacén', 'Preparar pedidos'] },
    { nombre: 'Personal de limpieza', oficio: 'limpieza', tareas: ['Limpiar el local', 'Ordenar los ambientes'] },
    { nombre: 'Asistente de oficina', oficio: 'otro', tareas: ['Atender llamadas y mensajes', 'Ordenar documentos', 'Registrar ventas y gastos'] },
    { nombre: 'Conductor', oficio: 'reparto', tareas: ['Conducir y cuidar el vehículo', 'Cargar y entregar mercadería', 'Llevar el control de rutas y combustible'] },
    { nombre: 'Seguridad de local', oficio: 'otro', tareas: ['Controlar el ingreso y salida', 'Hacer rondas y anotar lo que ocurra', 'Avisar de inmediato ante un incidente'] },
  ],
  masPedidos: ['Almacén', 'Ayudante de cocina', 'Caja', 'Atención en tienda', 'Ayudante de panadería', 'Reparto', 'Limpieza', 'Mozo o moza'],

  persona: {
    nombre: 'Carlos Mendoza', inicial: 'CM', distrito: 'Los Olivos', celular: '987 654 321', correo: 'carlos.ejemplo@gmail.com',
    nacimiento: '1998-04-12', estudios: 'Secundaria completa', anios: 'De 1 a 3 años', oficios: ['panaderia', 'almacen'],
    trabajos: [{ oficio: 'panaderia', rubro: 'Panadería', tiempo: 'De 1 a 3 años' }],
    horarios: ['Mañanas', 'Madrugadas'], jornadas: ['Tiempo completo'], puedeIr: ['Los Olivos, Lima', 'Comas, Lima'], yaPuede: true,
    tiene: ['Sacar cuentas y dar el vuelto', 'Carné de sanidad vigente'], sobre: '',
    confirmado: [{ que: 'Cuenta dinero y da el vuelto', quien: 'Minimarket Don Pancho' }, { que: 'Ordena el almacén', quien: 'Minimarket Don Pancho' }],
  },
  // Las postulaciones de Carlos. etapa: enviada, vista, interesa, entrevista, quedo, cerrada. hace: días desde que postuló.
  // Una fecha es un número de días desde hoy (0 hoy, -1 ayer): la cita, { dias, hora }, y cada mensaje, con su dias y su hora.
  // La maqueta la escribe como pide EX-19 (C.dia, C.momento, C.frase).
  postulaciones: [
    { id: 'p1', aviso: 'a1', etapa: 'interesa', hace: 3, vista: 2, sigue: 'El negocio le invita a una entrevista o le responde a más tardar el 12/12/2026.',
      chat: [{ de: 'negocio', t: 'Hola, Carlos. Gracias por postular. ¿Podría venir a conocernos el jueves?', dias: 0, hora: '9:12' }] },
    { id: 'p2', aviso: 'a3', etapa: 'vista', hace: 5, vista: 1, sigue: 'Le responden a más tardar el 12/12/2026.', chat: [] },
    { id: 'p3', aviso: 'a5', etapa: 'enviada', hace: 1, sigue: 'Le responden a más tardar el 16/12/2026.', chat: [] },
    { id: 'p4', aviso: 'a7', etapa: 'cerrada', hace: 11, cierre: 'Buscaban más tiempo en caja.', paso: 'Mire los avisos que aceptan personas sin experiencia.', chat: [] },
    { id: 'p5', aviso: 'a9', etapa: 'entrevista', hace: 6, vista: 5, cita: { dias: 2, hora: '11:30' }, sigue: 'Su entrevista es el 09/12/2026 a las 11:30. Lleve su DNI.',
      chat: [{ de: 'negocio', t: 'Le esperamos el miércoles a las 11:30. Pregunte por Elena.', dias: -1, hora: '17:40' }] },
    // Lo que se lee cuando el aviso terminó o se corrige (RF-TAL-23). La que sigue sin respuesta se lee con su aviso:
    // p6, a14 cerrado por el negocio; p8, a16 en corrección. fin: lo que ya se leyó cerrado y queda así aunque el
    // aviso vuelva (p7: a15 venció y el negocio lo publicó otra vez). acepto: lo que aceptó al postular, si el
    // negocio lo cambió después al corregirlo (p9).
    { id: 'p6', aviso: 'a14', etapa: 'enviada', hace: 9, sigue: 'Le responden a más tardar el 08/12/2026.', chat: [] },
    { id: 'p7', aviso: 'a15', etapa: 'vista', hace: 26, vista: 22, fin: 'vencio', sigue: '', chat: [] },
    { id: 'p8', aviso: 'a16', etapa: 'vista', hace: 4, vista: 3, sigue: 'Le responden a más tardar el 13/12/2026.', chat: [] },
    { id: 'p9', aviso: 'a17', etapa: 'enviada', hace: 3, sigue: 'Le responden a más tardar el 14/12/2026.', chat: [],
      acepto: { turno: 'Turno de mañana', horario: 'De 7:00 a 15:00, de lunes a sábado', pago: { min: 1300, por: 'mes' } } },
  ],
  abiertasOtras: 1, // postulaciones abiertas que no salen en la lista de ejemplo
  guardados: ['a6', 'a8'],
  alertas: [{ que: 'Ayudante de panadería', donde: 'Los Olivos y alrededores', cada: 'Cada día', canal: 'En la página y por correo' }],
  novedades: {
    hacer: [
      { t: 'Valore al Minimarket Don Pancho', d: 'Terminó su trabajo ahí. Su valoración queda guardada hasta que el negocio también valore.', ir: 'camino' },
      { t: 'Confirme su entrevista del 09/12/2026', d: 'Restaurante Sabores del Norte, 11:30.', ir: 'postulacion-p5' },
    ],
    nuevas: [
      { t: 'Panadería Trigo Dorado le escribió', d: '¿Podría venir a conocernos el jueves?', h: 'Hoy, 9:12', ir: 'postulacion-p1' },
      { t: 'Un aviso nuevo para usted', d: 'Caja en minimarket, medio tiempo, en Santiago de Surco.', h: 'Ayer', ir: 'aviso-a5' },
      { t: 'Un negocio vio su postulación', d: 'Ayudante de ferretería. Le responden a más tardar el 12/12/2026.', h: '05/12/2026', ir: 'postulacion-p2' },
    ],
  },
  // Las novedades de Rosa, del lado del negocio.
  novedadesNegocio: {
    hacer: [
      { t: '3 personas esperan su respuesta', d: 'Ayudante de panadería. Tiene hasta el 15/12/2026 para responderles.', ir: 'postulantes-a1' },
      { t: 'Confirme la entrevista con Ana Torres', d: '10/12/2026, 10:00.', ir: 'postulantes-a1' },
      { t: 'Valore a Bruno León', d: 'Dejó de trabajar con usted el 03/12/2026. Se publica cuando las dos partes valoren.', ir: 'mi-gente' },
    ],
    nuevas: [
      // No dice quién: el nombre se ve al abrir la postulación, y abrirla cuenta para el tope del día (RF-TAL-10).
      { t: 'Una persona postuló a Ayudante de panadería', d: 'Abra su postulación para conocerla.', h: 'Ayer', ir: 'postulantes-a1' },
      { t: 'Atención en tienda vence en 3 días', d: 'Renuévelo si sigue buscando o ciérrelo si ya encontró a alguien.', h: 'Hoy', ir: 'mis-avisos' },
    ],
  },
  // Distancia de ejemplo desde la casa de Carlos (Los Olivos), en kilómetros.
  kmDesdeCasa: { 'Los Olivos': 1.2, 'San Martín de Porres': 3.4, Comas: 4.1, Independencia: 5, 'Santiago de Surco': 21 },
  // Lo que un negocio puede confirmar de quien trabajó con él: aparece en «Mi camino» con su nombre.
  confirmables: ['Llega a la hora', 'Trato amable', 'Aprende rápido', 'Ordena el almacén', 'Cuenta dinero y da el vuelto', 'Atiende en mostrador'],
  ofrece: ['Desayuno en el turno', 'Uniforme sin costo', 'Pago quincenal', 'Movilidad en el turno noche', 'Capacitación pagada', 'Planilla desde el primer día'],
  camino: {
    hoy: { puesto: 'Almacén', sueldo: 1400 },
    otros: { puesto: 'Cajero', sueldo: 1450, casos: 3, meses: 7 },
    acerca: [
      { t: 'Manipulación de alimentos', d: 'Curso gratuito, 6 horas, en su celular.' },
      { t: 'Orden e inventario básico', d: 'Curso gratuito, 5 horas, en su celular.' },
    ],
    pidieron: [{ t: 'Un año en caja', d: 'Se lo pidieron en Cajero o cajera, turno noche. Pruebe primero con Caja en minimarket, que acepta sin experiencia.', ir: 'aviso-a5' }],
  },

  // Los postulantes del aviso a1, como los ve Rosa. etapa (RF-TAL-49): nuevo, interesa, entrevista, proxima, no, cerrada.
  postulantes: [
    // opcion: a cuál de las opciones de pago del aviso postuló (su lugar, desde 0).
    // realizadas: las entrevistas que ya tuvo con este negocio; con una, la siguiente puede ser en el local.
    { id: 'q1', perfil: true, aviso: 'a1', opcion: 0, hora: '15:40', realizadas: 1, nombre: 'Carlos Mendoza', inicial: 'CM', distrito: 'Los Olivos', km: 1.2, exp: 'Almacén, de 1 a 3 años', estudios: 'Secundaria completa', etapa: 'interesa', hace: 3, abierta: 2,
      tiene: ['Carné de sanidad vigente'], foco: 'Al postular tenía 7 abiertas: 3 de panadería.',
      respuestas: ['Sí, vivo a 15 minutos caminando.', 'No con hornos, pero sí con masas en casa.'] },
    { id: 'q2', aviso: 'a1', opcion: 1, hora: '11:05', nombre: 'Jorge Rojas', inicial: 'JR', distrito: 'San Martín de Porres', km: 3.4, exp: 'Panadería, menos de 1 año', estudios: 'Secundaria completa', etapa: 'nuevo', hace: 1,
      tiene: ['Carné de sanidad vigente', 'Trabajar sábados, domingos y feriados'], foco: 'Al postular tenía 2 abiertas: las dos de panadería.',
      respuestas: ['Sí, tengo movilidad propia.', 'Sí, seis meses en una panadería de mi barrio.'] },
    { id: 'q3', aviso: 'a1', opcion: 1, hora: '08:12', nombre: 'Lucía Paredes', inicial: 'LP', distrito: 'Los Olivos', km: 0.8, exp: 'Sin experiencia', estudios: 'Secundaria completa', etapa: 'nuevo', hace: 2,
      tiene: ['Trabajar sábados, domingos y feriados'], foco: 'Al postular tenía 1 abierta: esta.',
      respuestas: ['Sí.', 'No, pero quiero aprender el oficio.'] },
    { id: 'q4', aviso: 'a1', opcion: 0, hora: '18:48', nombre: 'Marco Huamán', inicial: 'MH', distrito: 'Comas', km: 4.1, exp: 'Cocina, de 1 a 3 años', estudios: 'Técnica completa', etapa: 'nuevo', hace: 2,
      tiene: ['Carné de sanidad vigente'], foco: 'Al postular tenía 9 abiertas: 2 de panadería.',
      respuestas: ['Sí, pero los sábados llego 4:15.', 'Sí, en cocina de restaurante.'] },
    { id: 'q5', aviso: 'a1', opcion: 0, hora: '10:20', nombre: 'Ana Torres', inicial: 'AT', distrito: 'Independencia', km: 5.0, exp: 'Panadería, de 1 a 3 años', estudios: 'Secundaria completa', etapa: 'entrevista', hace: 6, abierta: 5,
      tiene: ['Carné de sanidad vigente', 'Trabajar sábados, domingos y feriados'], foco: 'Al postular tenía 3 abiertas: las tres de panadería.', cita: { dias: 3, hora: '10:00' },
      respuestas: ['Sí.', 'Sí, dos años en una panadería de Independencia.'] },
    { id: 'q6', aviso: 'a1', opcion: 0, hora: '09:30', nombre: 'Sara Quispe', inicial: 'SQ', distrito: 'Comas', km: 3.0, exp: 'Panadería, más de 3 años', estudios: 'Secundaria completa', etapa: 'proxima', hace: 15, abierta: 14,
      tiene: ['Carné de sanidad vigente', 'Trabajar sábados, domingos y feriados'], foco: '',
      respuestas: ['Sí.', 'Sí, más de tres años.'] },
    { id: 'q7', aviso: 'a1', opcion: 1, hora: '16:05', nombre: 'Milagros Chávez', inicial: 'MC', distrito: 'Ate', km: 18, exp: 'Sin experiencia', estudios: 'Secundaria completa', etapa: 'no', hace: 8, abierta: 7,
      tiene: [], foco: '', motivo: 'El horario del puesto no coincide con el que marcó', respuestas: ['No, vivo lejos.', 'No.'] },
  ],
  // La postulación de quien mira, de antes de sumarse al negocio: está en la lista, pero no la abre ni la responde
  // (RF-TAL-10). Aquí es de Rosa para que se vea; en el sistema la ve quien postuló y después entró al equipo.
  postulacionPropia: { aviso: 'a1', opcion: 0, hora: '18:20', hace: 4 },
  // Por qué se reporta un aviso: la lista cerrada de RF-TAL-17, con las palabras de producción (talento.reportes.motivos.*).
  motivosDeReporte: [
    { clave: 'cobra_a_quien_postula', texto: 'Cobra o pide dinero a quien postula' },
    { clave: 'discrimina', texto: 'Discrimina por edad, sexo, origen, apariencia u otra razón' },
    { clave: 'no_es_un_trabajo', texto: 'No es un trabajo con sueldo' },
    { clave: 'sueldo_o_datos_distintos', texto: 'El sueldo o los datos no son los que dice el aviso' },
    { clave: 'pide_datos_sensibles', texto: 'Pide datos que no debería pedir, como claves, fotos o documentos' },
    { clave: 'posible_trata', texto: 'Puede ser trata o explotación de personas' },
  ],
  motivos: [
    { clave: 'requisito', texto: 'Un requisito publicado en el aviso', persona: 'Pedían {requisito}. Cuando lo tenga, márquelo y podrá volver a postular aquí.' },
    { clave: 'horario', texto: 'El horario del puesto no coincide con el que marcó', persona: 'El horario del puesto no coincide con el que usted marcó. No es por algo suyo.' },
    { clave: 'experiencia', texto: 'Buscábamos más tiempo en este oficio', persona: 'Buscaban más tiempo en el oficio. Mire los avisos que aceptan personas sin experiencia.' },
    { clave: 'otra', texto: 'Elegimos a otra persona para este puesto', persona: 'Eligieron a otra persona para este puesto.' },
  ],
  plantillas: [
    { t: 'Invitar a conocernos', m: 'Hola, {nombre}. Gracias por postular. ¿Podría venir a conocernos? Le propongo un día en la invitación.' },
    { t: 'Pedir un dato', m: 'Hola, {nombre}. Antes de seguir, ¿podría contarnos en qué horario puede empezar?' },
    { t: 'Confirmar la entrevista', m: 'Le esperamos el día acordado. Pregunte por Rosa en el mostrador y traiga su DNI.' },
    { t: 'Agradecer', m: 'Gracias por su tiempo, {nombre}. Le avisaremos lo que decidamos dentro del plazo.' },
  ],
  etiquetasSugeridas: ['Vive cerca', 'Puede empezar ya', 'Volver a llamar', 'Buen trato'],

  negocioSesion: 'trigo',
  // R29: cómo es un RUC. En producción es del paquete del país (paquetes/paises/pe/ruc.ts). deEmpresa: el único comienzo que es de
  // una empresa; los demás llevan el nombre de una persona, y no se publica. noFigura: uno bien escrito que no está
  // en la lista de la SUNAT, para ver qué pasa al publicar con él.
  ruc: { largo: 11, prefijos: ['10', '15', '16', '17', '20'], deEmpresa: '20', pesos: [5, 4, 3, 2, 7, 6, 5, 4, 3, 2], noFigura: '20000000192' },
  negociosPorCuenta: { tope: 3, abiertos: 1 }, // cuántos puede registrar una cuenta (en producción, una regla con fecha) y cuántos lleva Rosa
  // RF-TAL-40: cuántos avisos trae Mis avisos por página antes de «Ver más avisos». En producción es el tamaño de página de
  // las demás listas (20); aquí es 3 para que se vea «Ver más» con los 5 avisos de la panadería.
  paginaDeAvisos: 3,
  // La lista pública y Postulantes, con la misma idea: chicas, para que «Ver más» se vea con estos ejemplos.
  paginaDeTrabajos: 6,
  paginaDePostulaciones: 6,
  // Cuántas opciones de pago dice la tarjeta de un trabajo. Las demás se cuentan y se ven al abrir el aviso.
  opcionesALaVista: 3,
  miGente: [
    { nombre: 'Diego Ramos', inicial: 'DR', grupo: 'gente', d: 'Trabajó en la campaña de Navidad 2025. Confirmó: atención en mostrador.', acepto: 'Hasta junio de 2027' },
    { nombre: 'Sara Quispe', inicial: 'SQ', grupo: 'gente', d: 'Empieza el 14/12/2026 como ayudante de panadería.', acepto: 'Hasta diciembre de 2027' },
    { nombre: 'Rocío Vega', inicial: 'RV', grupo: 'reserva', d: '★ en «Atención en tienda» (noviembre). Aceptó la lista de reserva.', acepto: 'Hasta mayo de 2027' },
    { nombre: 'Pedro Salas', inicial: 'PS', grupo: 'reserva', d: '★ en «Ayudante de panadería» (octubre).', acepto: 'Hasta abril de 2027' },
    { nombre: 'Bruno León', inicial: 'BL', grupo: 'volver', d: 'Renunció el 03/12/2026. Falta su valoración.', acepto: 'Solo usted lo ve' },
  ],
  equipo: [
    { nombre: 'Rosa Quispe', inicial: 'RQ', correo: 'rosa.ejemplo@gmail.com', papel: 'Dueña', revisa: 'Todos los avisos', ultima: 'Hoy, 8:10' },
  ],
  // dias: cuándo se pagó, contado desde hoy. La tabla dice «Hoy», «Ayer» o la fecha (EX-19).
  pagos: [
    { dias: -35, que: 'Publicación suelta: Atención en tienda', medio: 'Yape', monto: 19, estado: 'Pagado', comprobante: 'Boleta B001-00000042' },
  ],
  planes: [
    { clave: 'gratis', nombre: 'Gratis', precio: 0, publicaciones: 3, personas: 1, cifras: false, para: 'Para quien contrata de vez en cuando.',
      incluye: ['3 publicaciones al mes', 'Conozca a todos los que postulan, sin pagar', 'Chat con quienes postulan', 'Una persona revisa los postulantes'] },
    { clave: 'seguido', nombre: 'Contrata seguido', precio: 49, publicaciones: 12, personas: 3, cifras: true, para: 'Para el negocio que siempre está buscando gente.',
      incluye: ['12 publicaciones al mes', 'Hasta 3 personas del negocio revisan postulantes', 'Las cifras de cada aviso', 'Todo lo del plan gratis'] },
    { clave: 'sedes', nombre: 'Varias sedes', precio: 99, publicaciones: 30, personas: 10, cifras: true, para: 'Para el negocio con dos o más locales.',
      incluye: ['30 publicaciones al mes', 'Hasta 10 personas, cada una con su sede', 'Avisos y postulantes ordenados por sede', 'Todo lo del plan Contrata seguido'] },
  ],
  publicacionSuelta: 19,
  diasDelPlan: 30, // un plan pagado dura esto desde el día en que se paga; nada se renueva solo
  // Los nombres de los productos, en un solo lugar. La explicación acompaña al nombre: el dueño
  // no tiene por qué saber qué es un ERP. Quien ya lo usa suma publicaciones sin pagar aparte.
  productos: { erp: 'Coddvisor ERP', erpExplicado: 'el sistema con el que vende, cobra y lleva su caja' },
  // La frase de arriba de cada pantalla de inicio, una por lado, la misma de producción
  // (prototipos/talento/datos.js, portada; decisión del 28-nov-2026): «talento», en singular,
  // sirve a los dos, porque el negocio lo busca y la persona lo tiene.
  lemas: { persona: 'Muestre su talento y consiga trabajo cerca de casa', negocio: 'Encuentre talento cerca de su negocio' },
  conCoddvisorERP: { publicacionesExtraPorMes: 10 },
  // Lo que se ofrece además del sueldo, para marcar al publicar. Se puede escribir otro.
  beneficiosComunes: ['Desayuno en el turno', 'Almuerzo en el turno', 'Cena en el turno', 'Uniforme sin costo', 'Movilidad', 'Capacitación en la primera semana', 'Pago semanal', 'Pago quincenal', 'Propinas para todo el equipo'],
  // Mi perfil (RF-TAL-53): las listas que no son del CV y los topes. En producción son datos de cada país. noVa: lo que un
  // aviso puede pedir y en un perfil se lee mal.
  perfil: {
    anios: ['Sin experiencia', 'Menos de 1 año', 'De 1 a 3 años', 'De 3 a 5 años', 'Más de 5 años'], sinExperiencia: 'Sin experiencia',
    jornadas: ['Tiempo completo', 'Medio tiempo', 'Por horas', 'Por turnos'],
    oficios: 5, trabajos: 3, distritos: 5, diasDeEmpezarYa: 14, noVa: ['fines_de_semana', 'conocer_los_productos'],
  },
  // Dónde trabajó antes: qué hizo, en qué tipo de negocio y cuánto tiempo. Listas cerradas para que se lea igual en todas las fichas.
  rubros: ['Panadería', 'Bodega y minimarket', 'Restaurante', 'Ferretería', 'Tienda de ropa', 'Taller', 'Almacén o distribuidora', 'Casa de familia', 'Otro tipo de negocio'],
  // Escríbanos: los temas, y los enlaces que la ley pide visibles en cada página (el libro es el del sitio).
  contacto: { asuntos: ['Una consulta', 'Algo no funciona', 'Una sugerencia', 'Un aviso o un negocio sospechoso', 'Cerrar mi negocio en Talento'], maximo: 1000 },
  // La privacidad y los términos son los de Talento, en su dirección (RF-TAL-34, R21).
  enlaces: { libro: 'https://www.coddvisor.com/libro-de-reclamaciones/', privacidad: 'https://talento.coddvisor.com/privacidad/', terminos: 'https://talento.coddvisor.com/terminos/' },
  // R21: lo que se acepta y en qué versión va. Las líneas de «Qué cambió» son de ejemplo: las escribe el abogado.
  legales: {
    consentimiento: 3,
    persona: { de: 'para quien busca trabajo', cambio: 'cómo se guarda lo que envía al postular.' },
    negocio: { de: 'para el negocio', cambio: 'qué hace Coddvisor con los datos de quienes postulan.' },
  },
  // Cuántos días sigue la dirección en las copias, mientras salgan cada noche (RF-TAL-16).
  diasEnLasCopias: 57,
  planActual: 'gratis', publicacionesUsadas: 1,

  // Frases que la revisión del aviso frena, con su cambio sugerido. En el módulo real, las confirma un abogado.
  frasesQueExcluyen: [
    { f: 'buena presencia', cambio: 'trato amable con el cliente' },
    { f: 'solo mujeres', cambio: 'personas con experiencia en el puesto' },
    { f: 'solo hombres', cambio: 'personas que puedan cargar hasta 20 kilos' },
    { f: 'menor de', cambio: 'disponibilidad para el horario del puesto' },
    { f: 'sin hijos', cambio: 'disponibilidad para el horario del puesto' },
    { f: 'señorita', cambio: 'persona' },
    { f: 'joven de', cambio: 'persona con disponibilidad para el horario' },
  ],
  // Frases que piden plata a quien postula. Se buscan frases, no palabras sueltas: «Manejar Yape y Plin» es un requisito válido de una caja.
  pedidosDePago: ['pague s/', 'pague un', 'pague la', 'pague el', 'pagar el uniforme', 'pagar la capacitación', 'se paga aparte', 'cuota de inscripción', 'derecho de trámite', 'depósito previo', 'yapee', 'envíe un yape', 'mande un yape', 'telegram'],
  sueldoReferencia: { 'Ayudante de panadería': { min: 1230, max: 1500, avisos: 8, donde: 'Los Olivos y alrededores' } },

  // El panel del equipo de Coddvisor (decidido por la fundadora el 10-dic-2026). Las personas, las cifras y
  // los casos son inventados. En el producto, el tráfico sale de un contador propio en la base de Talento,
  // por día y por página, sin cookies ni direcciones; las demás cifras, de la base; y la lista de quién ve
  // el panel la cambia un administrador del repositorio por una solicitud revisada, no desde aquí.
  equipoCoddvisor: {
    // Quiénes están en el equipo (R44, RF-TAL-52). Van por la última vez que entraron. Los correos son inventados.
    // situacion: activo; por_confirmar, si aceptó y otra persona todavía no confirma que la app es suya; sin_app, si la app se
    // quitó; o sin_acceso. fijo: su lugar lo cambia solo un administrador del repositorio (RF-TAL-06). app: cuándo la preparó.
    // enLaBarra: las tres personas con las que se prueba la maqueta, una por rol.
    personas: [
      { id: 'lucia', nombre: 'Lucía Paredes', correo: 'lucia.paredes.ejemplo@gmail.com', rol: 'administrador', situacion: 'activo', ultima: { hace: 0, hora: '9:12' }, desde: { hace: 21, hora: '11:40' }, invito: 'patricia', app: { hace: 21, hora: '11:36' }, enLaBarra: true },
      { id: 'ines', nombre: 'Inés Caro', correo: 'ines.caro.ejemplo@gmail.com', rol: 'revisor', situacion: 'por_confirmar', ultima: { hace: 0, hora: '8:47' }, desde: { hace: 0, hora: '8:45' }, invito: 'lucia', app: { hace: 0, hora: '8:42' } },
      { id: 'patricia', nombre: 'Patricia Luna', correo: 'patricia.luna.ejemplo@gmail.com', rol: 'administrador', situacion: 'activo', fijo: true, ultima: { hace: 1, hora: '19:05' }, desde: { hace: 24, hora: '10:00' }, app: { hace: 24, hora: '9:58' } },
      { id: 'diego', nombre: 'Diego Salas', correo: 'diego.salas.ejemplo@gmail.com', rol: 'revisor', situacion: 'activo', ultima: { hace: 1, hora: '18:20' }, desde: { hace: 18, hora: '16:10' }, invito: 'lucia', app: { hace: 18, hora: '16:04' }, enLaBarra: true },
      { id: 'marta', nombre: 'Marta Ríos', correo: 'marta.rios.ejemplo@gmail.com', rol: 'lector', situacion: 'activo', ultima: { hace: 3, hora: '12:31' }, desde: { hace: 15, hora: '9:25' }, invito: 'lucia', app: { hace: 15, hora: '9:20' }, enLaBarra: true },
      { id: 'tomas', nombre: 'Tomás Arce', correo: 'tomas.arce.ejemplo@gmail.com', rol: 'revisor', situacion: 'sin_acceso', ultima: { hace: 6, hora: '17:55' }, desde: { hace: 17, hora: '15:02' }, invito: 'patricia', app: { hace: 17, hora: '14:58' } },
      { id: 'nadia', nombre: 'Nadia Flores', correo: 'nadia.flores.ejemplo@gmail.com', rol: 'lector', situacion: 'activo', ultima: { hace: 8, hora: '10:14' }, desde: { hace: 14, hora: '18:33' }, invito: 'patricia', app: { hace: 14, hora: '18:29' } },
      { id: 'julio', nombre: 'Julio Peña', correo: 'julio.pena.ejemplo@gmail.com', rol: 'revisor', situacion: 'activo', ultima: { hace: 9, hora: '8:20' }, desde: { hace: 13, hora: '13:47' }, invito: 'lucia', app: { hace: 13, hora: '13:41' } },
    ],
    // Las invitaciones sin aceptar, de la que vence primero a la última. correoEstado: en_camino, enviado o no_salio.
    invitaciones: [
      { id: 'valeria', nombre: 'Valeria Cruz', correo: 'valeria.cruz.ejemplo@gmail.com', rol: 'lector', invito: 'patricia', hecha: { hace: 7, hora: '18:30' }, vence: { hace: 0, hora: '18:30' }, correoEstado: 'enviado' },
      { id: 'camila', nombre: 'Camila Soto', correo: 'camila.soto.ejemplo@gmail.com', rol: 'revisor', invito: 'lucia', hecha: { hace: 3, hora: '10:20' }, vence: { hace: -4, hora: '10:20' }, correoEstado: 'enviado' },
      { id: 'oscar', nombre: 'Óscar Medina', correo: 'oscar.medina.ejemplo@gmail.com', rol: 'administrador', invito: 'patricia', hecha: { hace: 1, hora: '19:01' }, vence: { hace: -6, hora: '19:01' }, correoEstado: 'no_salio' },
      { id: 'hugo', nombre: 'Hugo Ramos', correo: 'hugo.ramos.ejemplo@gmail.com', rol: 'revisor', invito: 'lucia', hecha: { hace: 0, hora: '9:15' }, vence: { hace: -7, hora: '9:15' }, correoEstado: 'en_camino' },
    ],
    // El historial de cambios, del más nuevo al más viejo. Una invitación que venció, se canceló o cerró no dice a quién.
    // La última fila muestra lo que queda a los 2 años: qué pasó y cuándo, sin nombres.
    cambios: [
      { que: 'invito', quien: 'lucia', a: 'hugo', rol: 'revisor', cuando: { hace: 0, hora: '9:15' } },
      { que: 'acepto', quien: 'ines', cuando: { hace: 0, hora: '8:45' } },
      { que: 'invito', quien: 'patricia', a: 'oscar', rol: 'administrador', cuando: { hace: 1, hora: '19:01' } },
      { que: 'cancelo', quien: 'patricia', cuando: { hace: 2, hora: '16:22' } },
      { que: 'invito', quien: 'lucia', a: 'ines', rol: 'revisor', cuando: { hace: 2, hora: '15:10' } },
      { que: 'nombre', quien: 'lucia', de: 'Diego Sala', al: 'Diego Salas', cuando: { hace: 3, hora: '11:08' } },
      { que: 'reenvio', quien: 'lucia', a: 'camila', cuando: { hace: 3, hora: '10:20' } },
      { que: 'quito', quien: 'patricia', a: 'tomas', cuando: { hace: 5, hora: '9:30' } },
      { que: 'rol', quien: 'lucia', a: 'diego', de: 'lector', al: 'revisor', cuando: { hace: 11, hora: '15:44' } },
      { que: 'invito', quien: null, a: null, rol: 'revisor', cuando: { hace: 760, hora: '12:05' } },
    ],
    // Lo que en producción son datos: cuántos días vale una invitación, cuántas se envían por día y cuántas filas trae
    // cada lista (10, 10 y 20). Aquí las listas son más cortas, para que «Ver más» se vea con estos ejemplos.
    invitar: { dias: 7, porDia: 10 },
    filas: { personas: 6, invitaciones: 3, cambios: 5 },
    // Quiénes salen en los casos que se abren desde «Pantallas». Sin el caso, salen todos.
    salenEn: { solo: ['patricia'], apagado: ['patricia', 'diego', 'marta'] },
    ahora: '9:30',
    // Qué ve cada rol. Todos entran con Google (R50, 23-dic-2026): con eso se revisa. Administrar pide además el código.
    roles: {
      // enElSitio: a qué rol del panel del sitio se parece, para quien viene de allá (R44). ofrecible: si se da al invitar;
      // un rol se ofrece solo si ya tiene una pantalla que ver (RF-TAL-52).
      lector: { nombre: 'Solo cifras', enElSitio: 'Integrante', ofrecible: true, ve: ['cifras'], texto: 'Ve las cifras y el tráfico, sin nombres de personas ni de negocios.' },
      revisor: { nombre: 'Revisor', enElSitio: 'Líder', ofrecible: true, ve: ['cifras', 'verificacion', 'cola'], texto: 'Ve las cifras y revisa los negocios, las Fichas RUC y la cola.' },
      administrador: { nombre: 'Administrador', enElSitio: 'Administrador', ofrecible: true, ve: ['cifras', 'verificacion', 'cola', 'quienes'], texto: 'Hace lo mismo que un revisor. Además, suma y quita a personas del equipo y decide los reclamos de un RUC.' },
    },
    segundoPaso: { digitos: 6, horas: 12 },
    // Lo que se abre entrando con Google, y por cuántas horas (R50). Lo que no está aquí pide el código. Es hasta
    // antes de abrir Talento al público: con la lista vacía, todo vuelve a pedirlo.
    cuentaDeAfuera: 'lucia.ejemplo@gmail.com',
    sinCodigo: { partes: ['cifras', 'verificacion', 'cola'], horas: 12 },
    registroAnios: 2, // cuánto guarda lo anotado el nombre de quien leyó o decidió (aclarado el 10-dic-2026)
    // El mismo dato del prototipo. Desde el 11-dic-2026 la Ficha es opcional (RNF-SEG-07): sin plazo ni avisos
    // pausados. Con «obligatoria: true» vuelven los 30 días desde que verificó, urgente en la última semana.
    fichaRuc: { obligatoria: false, diasDePlazo: 30, avisarDesdeDias: 7, horasDeVigencia: 72 },
    // Las cifras se miran por día, semana o mes (aclarado el 10-dic-2026), como en el panel del sitio. Cada período
    // trae sus visitas (por hora el día; por día la semana y el mes, la última es hoy), sus postulaciones y cuántas
    // recibieron respuesta dentro de los 10 días. Las visitas son entradas a una página, sin robots ni recargas.
    periodos: {
      dia: { t: 'Día', grafico: 'Visitas por hora', hoy: 'La última barra es esta hora', bajada: 'Hoy',
        visitas: [4, 2, 1, 1, 0, 3, 9, 18, 26, 31, 28, 24, 22, 19, 21, 25, 27, 30, 34, 29, 22, 15, 4, 2], postulaciones: 41, aTiempo: 89 },
      semana: { t: 'Semana', grafico: 'Visitas por día', hoy: 'La última barra es hoy', bajada: 'Los últimos 7 días, hasta hoy',
        visitas: [438, 476, 512, 534, 498, 421, 396], postulaciones: 284, aTiempo: 87 },
      mes: { t: 'Mes', grafico: 'Visitas por día', hoy: 'La última barra es hoy', bajada: 'Los últimos 30 días, hasta hoy',
        visitas: [301, 322, 318, 355, 340, 298, 276, 344, 362, 371, 390, 365, 330, 312, 380, 398, 412, 405, 431, 398, 455, 501, 467, 389, 352, 438, 476, 512, 534, 396], postulaciones: 1190, aTiempo: 86 },
    },
    paginas: [
      { t: 'Avisos', n: 2310 }, { t: 'Un aviso', n: 1874 }, { t: 'Portada', n: 1250 },
      { t: 'Para negocios', n: 402 }, { t: 'Publicar un aviso', n: 188 }, { t: 'Armar el CV', n: 96 },
    ],
    origenes: [
      { t: 'WhatsApp', n: 2140 }, { t: 'Directo', n: 1720 }, { t: 'El cartel de la puerta', n: 860 },
      { t: 'Buscadores', n: 610 }, { t: 'Facebook', n: 520 },
    ],
    dispositivos: [{ t: 'Celular', n: 84 }, { t: 'Computadora', n: 14 }, { t: 'Tableta', n: 2 }],
    // Lo que pasa en Talento, de la base: cifras sumadas, nunca personas.
    // Lo que hay hoy, sin período: negocios verificados y avisos abiertos y pausados.
    producto: { negociosVerificados: 41, avisosAbiertos: 63, avisosPausados: 3 },
    // La verificación de cada negocio. verifico: hace cuántos días verificó su RUC. ficha: hace cuántos días llegó.
    verificacion: [
      { negocio: 'trigo', verifico: 40, ficha: 12 },
      { negocio: 'tornillo', verifico: 26 },
      { negocio: 'pancho', verifico: 33 },
      { negocio: 'norte', verifico: 18, fichaPorRevisar: true },
      { negocio: 'brasa', sinRuc: true },
    ],
    // Los que mandaron su primer aviso y esperan al equipo: todavía no tienen página pública.
    nuevos: [
      { id: 'marea', nombre: 'Cevichería Marea de Enero', distrito: 'Comas' },
      { id: 'cuaderno', nombre: 'Librería El Cuaderno Rayado', distrito: 'Los Olivos' },
      { id: 'dedal', nombre: 'Confecciones Hilo y Dedal', distrito: 'Independencia' },
    ],
    // La cola: lo que espera una decisión de una persona. Cada caso trae su lista cerrada de motivos.
    // empresa (R29, RF-TAL-06): solo en el primer aviso de una empresa. mirada: si la carga diaria de la SUNAT ya pasó por su RUC;
    // mirada y sin razonSocial, pasó y no la pudo leer.
    casos: [
      { id: 'k5', tipo: 'primer_aviso', negocio: 'marea', entro: 0, puesto: 'Mozo de fin de semana', tareas: 'Tomar los pedidos, llevar los platos y dejar las mesas listas.', pago: 'S/ 75 por día',
        empresa: { ruc: '20000000141', razonSocial: null, mirada: false } },
      { id: 'k6', tipo: 'primer_aviso', negocio: 'cuaderno', entro: 1, puesto: 'Atención en tienda', tareas: 'Atender el mostrador, sacar copias y ordenar los útiles.', pago: 'S/ 1,250 al mes',
        empresa: { ruc: '20000000150', razonSocial: 'DISTRIBUIDORA PAPELERA DEL CUADERNO RAYADO E.I.R.L.', mirada: true } },
      { id: 'k7', tipo: 'primer_aviso', negocio: 'dedal', entro: 1, puesto: 'Costurera de máquina recta', tareas: 'Coser polos y casacas, y revisar las costuras antes de entregar.', pago: 'S/ 1,400 al mes',
        empresa: { ruc: '20000000168', razonSocial: null, mirada: true } },
      { id: 'k8', tipo: 'cambio_de_ficha', negocio: 'norte', entro: 0, nuevo: { nombre: 'Sabores del Norte Restobar', frase: '' }, empresa: { ruc: '20000000133', razonSocial: 'GRUPO GASTRONOMICO SABORES DEL NORTE S.A.C.', mirada: true } },
      { id: 'k1', tipo: 'ficha', negocio: 'norte', entro: 0, detalle: 'La Ficha llegó reenviada desde otro correo: su firma no se pudo revisar sola.' },
      { id: 'k2', tipo: 'primer_aviso', negocio: 'brasa', entro: 1, puesto: 'Ayudante de cocina', tareas: 'Pelar y cortar papas, preparar las ensaladas y ordenar la cocina al cierre.', pago: 'S/ 1,300 al mes' },
      { id: 'k3', tipo: 'reporte', negocio: 'norte', entro: 2, puesto: 'Mozo para el almuerzo', tareas: 'Atender las mesas del almuerzo y ordenar el salón al cierre.', pago: 'S/ 1,300 al mes', cerrado: true,
        reportado: [{ puesto: 'Mozo para el almuerzo', tareas: 'Atender las mesas del almuerzo. Traiga 50 soles para su uniforme.', pago: 'S/ 1,300 al mes' }],
        aceptado: { puesto: 'Mozo para el almuerzo', tareas: 'Atender las mesas del almuerzo. Traiga 50 soles para su uniforme.', pago: 'S/ 1,500 al mes' }, reportes: [{ t: 'Pide pagar para postular', n: 2 }, { t: 'Datos que no cuadran', n: 1 }] },
      { id: 'k4', tipo: 'cancelaciones', negocio: 'tornillo', entro: 3, veces: 3, fechas: [-9, -6, -3] },
    ],
    tipos: {
      ficha: { t: 'Ficha RUC por revisar', ic: 'documento', aprobar: 'Aceptar la Ficha', rechazar: 'No aceptarla', motivo: 'Motivo para no aceptarla', hecho: 'La Ficha RUC quedó aceptada.', noHecho: 'La Ficha RUC no se aceptó.' },
      primer_aviso: { t: 'Primer aviso del negocio', ic: 'maletin', aprobar: 'Aprobar y publicar', rechazar: 'No publicar', motivo: 'Motivo para no publicarlo', hecho: 'El aviso ya se publicó.', noHecho: 'El aviso no se publicó.' },
      reporte: { t: 'Alguien reportó el aviso', ic: 'alerta', aprobar: 'Desestimar y dejarlo a la vista', rechazar: 'Retirar el aviso', motivo: 'Motivo para retirarlo', hecho: 'El reporte se desestimó. El aviso sigue a la vista.', noHecho: 'El aviso se retiró.',
        sinVista: { aprobar: 'Desestimar', hecho: 'El reporte se desestimó. El aviso queda como estaba.' } },
      cambio_de_ficha: { t: 'Cambió su nombre o su frase', ic: 'tienda', aprobar: 'Aprobar el cambio', rechazar: 'No aprobarlo', motivo: 'Motivo para no aprobarlo', hecho: 'El cambio ya se ve en todos sus avisos.', noHecho: 'El cambio no se aprobó. Sus avisos siguen como estaban.' },
      cancelaciones: { t: 'Canceló varias entrevistas ya aceptadas', ic: 'calendario', aprobar: 'Marcar como revisado', hecho: 'El caso quedó revisado.' },
    },
    // Las listas cerradas. Las del aviso son las mismas de la base (empleo.motivo_del_equipo).
    motivos: {
      ficha: ['El documento no es una Ficha RUC enviada desde SUNAT.', 'No se puede leer el documento.', 'La Ficha es de hace más de 72 horas.'],
      aviso: ['El aviso pide algo que discrimina, como edad, sexo o apariencia.', 'El aviso cobra o pide dinero a quien postula.', 'No ofrece un trabajo con sueldo.', 'El puesto, las tareas o el sueldo no cuadran entre sí.'],
    },
    // Lo que leyó y decidió cada persona del equipo: queda anotado, con quién, cuándo y qué.
    lecturas: [
      { quien: 'diego', hace: 1, que: 'Aprobó el primer aviso de Ferretería El Tornillo Feliz' },
      { quien: 'lucia', hace: 2, que: 'Leyó los reportes de un aviso de Restaurante Sabores del Norte' },
      { quien: 'diego', hace: 4, que: 'Aceptó la Ficha RUC de Panadería Trigo Dorado' },
    ],
  },
};
