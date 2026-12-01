/* Talento: el catálogo de cargos.

   Qué es: la lista de puestos que se pueden elegir al publicar un aviso o al decir qué trabajo se
   busca, con las áreas en que se agrupan y los 10 más comunes. Se suma a los puestos de datos.js
   (D.oficios) sin tocarlos: cada cargo nuevo se arma con la plantilla de su área, que el negocio
   puede cambiar en el aviso.

   Cómo se armó, con honestidad: de las categorías y los puestos que se repiten en las bolsas de
   trabajo del Perú y de los grupos de ocupaciones que usa el Estado. No se contó la demanda real:
   la lista de «los más comunes» es una hipótesis y sale de los avisos de Talento cuando haya
   (en el sistema real es un dato que se recalcula). Los cargos que falten entran por la cola de
   sugerencias (A.sugerir), no tocando el código.

   Cada línea: Nombre | área | o, t o p (oficio, técnico o profesional) | sinónimos con coma. */
(function () {
  'use strict';
  var D = window.TALENTO_DATOS;

  // Cada área trae su plantilla. Los cargos que no traen la suya usan esta.
  D.areas = [
    { clave: 'ventas', nombre: 'Ventas y comercial', descripcion: 'Buscamos a una persona con ganas de vender y atender bien a nuestros clientes.',
      tareas: ['Atender y asesorar a los clientes', 'Cumplir las metas de venta del mes', 'Mantener ordenado el punto de venta o su cartera'],
      requisitos: ['Trato amable', 'Ganas de aprender el producto'],
      preguntas: [{ texto: '¿Ha trabajado antes vendiendo?', buena: 'si' }, { texto: '¿Puede trabajar fines de semana?', buena: 'si' }] },
    { clave: 'atencion', nombre: 'Atención al cliente', descripcion: 'Buscamos a una persona paciente y clara para atender a quienes nos consultan.',
      tareas: ['Atender consultas y reclamos', 'Registrar cada caso', 'Dar seguimiento hasta cerrarlo'],
      requisitos: ['Buena comunicación', 'Manejo básico de computadora'],
      preguntas: [{ texto: '¿Ha atendido clientes por teléfono o por mensajes?', buena: 'si' }] },
    { clave: 'administracion', nombre: 'Administración y oficina', descripcion: 'Buscamos a una persona ordenada para apoyar la gestión del día a día.',
      tareas: ['Llevar documentos y archivos', 'Atender llamadas y correos', 'Apoyar a la gerencia en lo que se necesite'],
      requisitos: ['Orden', 'Excel básico'],
      preguntas: [{ texto: '¿Sabe usar Excel?', buena: 'si' }] },
    { clave: 'contabilidad', nombre: 'Contabilidad y finanzas', descripcion: 'Buscamos a una persona rigurosa para llevar las cuentas del negocio.',
      tareas: ['Registrar compras, ventas y pagos', 'Preparar la información para los impuestos', 'Conciliar cuentas y reportar'],
      requisitos: ['Conocer los comprobantes electrónicos', 'Rigor con las cifras'],
      preguntas: [{ texto: '¿Ha trabajado con comprobantes electrónicos de SUNAT?', buena: 'si' }] },
    { clave: 'rrhh', nombre: 'Recursos humanos', descripcion: 'Buscamos a una persona de confianza para cuidar a nuestro equipo.',
      tareas: ['Atender los procesos de selección', 'Llevar planillas y contratos', 'Cuidar el clima del equipo'],
      requisitos: ['Trato reservado con los datos de las personas', 'Conocer las normas laborales básicas'],
      preguntas: [{ texto: '¿Ha armado planillas o contratos antes?', buena: 'si' }] },
    { clave: 'logistica', nombre: 'Logística y almacén', descripcion: 'Buscamos a una persona ordenada para que la mercadería llegue y salga bien.',
      tareas: ['Recibir y guardar la mercadería', 'Preparar y despachar pedidos', 'Llevar el control del stock'],
      requisitos: ['Orden', 'Disposición para cargar peso'],
      preguntas: [{ texto: '¿Ha trabajado en un almacén?', buena: 'si' }] },
    { clave: 'transporte', nombre: 'Transporte y reparto', descripcion: 'Buscamos a una persona responsable para trasladar personas o pedidos.',
      tareas: ['Llevar las entregas o los pasajeros a tiempo', 'Cuidar la unidad y la carga', 'Reportar lo que ocurra en la ruta'],
      requisitos: ['Licencia de conducir vigente', 'Conocer las rutas'],
      preguntas: [{ texto: '¿Tiene licencia vigente de la categoría que se pide?', buena: 'si' }] },
    { clave: 'produccion', nombre: 'Producción y planta', descripcion: 'Buscamos a una persona responsable para trabajar en nuestra línea de producción.',
      tareas: ['Operar la máquina o el puesto asignado', 'Cumplir con la calidad y el tiempo', 'Mantener limpia y segura su zona'],
      requisitos: ['Responsabilidad', 'Disposición para trabajar por turnos'],
      preguntas: [{ texto: '¿Ha trabajado en una planta o taller?', buena: 'si' }, { texto: '¿Puede rotar turnos?', buena: 'si' }] },
    { clave: 'construccion', nombre: 'Construcción y obras', descripcion: 'Buscamos a una persona con experiencia para trabajar en nuestras obras.',
      tareas: ['Ejecutar el trabajo de su especialidad', 'Cuidar los materiales y las herramientas', 'Cumplir las normas de seguridad en obra'],
      requisitos: ['Experiencia en obra', 'Uso de equipo de seguridad'],
      preguntas: [{ texto: '¿Ha trabajado en obra antes?', buena: 'si' }, { texto: '¿Puede viajar a obras fuera de Lima?', buena: null }] },
    { clave: 'mantenimiento', nombre: 'Mantenimiento y técnicos', descripcion: 'Buscamos a una persona hábil para instalar, reparar y mantener.',
      tareas: ['Revisar y reparar los equipos', 'Hacer el mantenimiento programado', 'Dejar anotado cada trabajo'],
      requisitos: ['Herramientas propias o disposición para usarlas', 'Experiencia en el rubro'],
      preguntas: [{ texto: '¿Tiene experiencia en este tipo de trabajo?', buena: 'si' }] },
    { clave: 'gastronomia', nombre: 'Gastronomía y atención de mesas', descripcion: 'Buscamos a una persona ágil y limpia para nuestro local de comida.',
      tareas: ['Cumplir con el servicio de cada día', 'Mantener limpia su zona', 'Cuidar los insumos y evitar mermas'],
      requisitos: ['Carné de sanidad vigente o disposición para sacarlo', 'Rapidez'],
      preguntas: [{ texto: '¿Tiene carné de sanidad?', buena: 'si' }, { texto: '¿Puede trabajar en la noche?', buena: 'si' }] },
    { clave: 'hoteleria', nombre: 'Hotelería y turismo', descripcion: 'Buscamos a una persona amable para recibir bien a quienes nos visitan.',
      tareas: ['Atender a huéspedes y visitantes', 'Coordinar con el resto del equipo', 'Cuidar la presentación del lugar'],
      requisitos: ['Trato amable', 'Idioma inglés básico (deseable)'],
      preguntas: [{ texto: '¿Ha trabajado en hotel, agencia o restaurante?', buena: 'si' }] },
    { clave: 'seguridad', nombre: 'Seguridad y vigilancia', descripcion: 'Buscamos a una persona seria y atenta para cuidar nuestro local.',
      tareas: ['Controlar el ingreso y salida', 'Hacer rondas y anotar lo que ocurra', 'Avisar de inmediato ante un incidente'],
      requisitos: ['Carné vigente si corresponde', 'Disposición para turnos de noche'],
      preguntas: [{ texto: '¿Puede trabajar de noche?', buena: 'si' }] },
    { clave: 'limpieza', nombre: 'Limpieza y servicios generales', descripcion: 'Buscamos a una persona cuidadosa para mantener nuestro lugar en orden.',
      tareas: ['Limpiar y ordenar las zonas asignadas', 'Cuidar los productos y los equipos', 'Avisar lo que falte'],
      requisitos: ['Responsabilidad', 'Puntualidad'],
      preguntas: [{ texto: '¿Puede trabajar fines de semana?', buena: 'si' }] },
    { clave: 'tecnologia', nombre: 'Tecnología y sistemas', descripcion: 'Buscamos a una persona con ganas de construir y mejorar nuestros sistemas.',
      tareas: ['Desarrollar o mantener lo que se le asigne', 'Probar y documentar su trabajo', 'Coordinar con el resto del equipo'],
      requisitos: ['Portafolio o proyectos que pueda mostrar', 'Ganas de aprender'],
      preguntas: [{ texto: '¿Tiene proyectos que pueda mostrar?', buena: 'si' }] },
    { clave: 'marketing', nombre: 'Marketing y diseño', descripcion: 'Buscamos a una persona creativa para dar a conocer nuestro negocio.',
      tareas: ['Crear contenido y piezas para las redes', 'Medir qué funciona y mejorarlo', 'Coordinar con ventas'],
      requisitos: ['Portafolio', 'Manejo de herramientas de diseño o publicación'],
      preguntas: [{ texto: '¿Tiene un portafolio que pueda mostrar?', buena: 'si' }] },
    { clave: 'salud', nombre: 'Salud y bienestar', descripcion: 'Buscamos a una persona vocacional para cuidar la salud de nuestros pacientes y clientes.',
      tareas: ['Atender a pacientes o clientes', 'Llevar el registro de cada atención', 'Cumplir los protocolos de higiene'],
      requisitos: ['Título o certificado vigente según el puesto', 'Trato empático'],
      preguntas: [{ texto: '¿Tiene su colegiatura o certificado vigente?', buena: 'si' }] },
    { clave: 'educacion', nombre: 'Educación y capacitación', descripcion: 'Buscamos a una persona paciente y clara para enseñar y acompañar.',
      tareas: ['Preparar y dar sus clases', 'Evaluar y dar seguimiento', 'Comunicarse con las familias o los alumnos'],
      requisitos: ['Título o experiencia que respalde lo que enseña', 'Paciencia'],
      preguntas: [{ texto: '¿Ha enseñado antes?', buena: 'si' }] },
    { clave: 'belleza', nombre: 'Belleza y cuidado personal', descripcion: 'Buscamos a una persona con buena mano y buen trato para atender a nuestros clientes.',
      tareas: ['Atender a los clientes con cita', 'Mantener limpias sus herramientas', 'Ofrecer los servicios del local'],
      requisitos: ['Experiencia o certificado', 'Higiene'],
      preguntas: [{ texto: '¿Tiene experiencia en este servicio?', buena: 'si' }] },
    { clave: 'legal', nombre: 'Legal y cumplimiento', descripcion: 'Buscamos a una persona rigurosa para cuidar el lado legal del negocio.',
      tareas: ['Revisar contratos y documentos', 'Atender los trámites y las consultas', 'Avisar los riesgos que vea'],
      requisitos: ['Colegiatura vigente (abogados)', 'Rigor'],
      preguntas: [{ texto: '¿Tiene su colegiatura vigente?', buena: 'si' }] },
    { clave: 'agro', nombre: 'Agro, pesca y minería', descripcion: 'Buscamos a una persona resistente y responsable para el trabajo de campo.',
      tareas: ['Hacer las labores de campo o de planta', 'Cuidar los equipos y los insumos', 'Cumplir las normas de seguridad'],
      requisitos: ['Disposición para trabajar fuera de la ciudad', 'Experiencia en el rubro (deseable)'],
      preguntas: [{ texto: '¿Puede trabajar por temporadas o en turnos largos?', buena: null }] },
    { clave: 'otros', nombre: 'Otros oficios y servicios', descripcion: 'Buscamos a una persona responsable para un servicio que necesitamos.',
      tareas: ['Hacer el servicio acordado', 'Cuidar los materiales', 'Avisar de cualquier problema'],
      requisitos: ['Responsabilidad', 'Puntualidad'],
      preguntas: [{ texto: '¿Tiene experiencia en este trabajo?', buena: 'si' }] },
  ];

  // A qué área pertenecen los puestos que ya traía datos.js.
  var AREA_DE_LOS_PRIMEROS = {
    tienda: 'ventas', cocina: 'gastronomia', mesas: 'gastronomia', reparto: 'transporte', caja: 'ventas', almacen: 'logistica',
    panaderia: 'gastronomia', ferreteria: 'ventas', limpieza: 'limpieza', oficina: 'administracion', contabilidad: 'contabilidad',
    administracion: 'administracion', redes: 'marketing', recepcion: 'atencion', electricidad: 'mantenimiento', gasfiteria: 'mantenimiento',
    mecanica: 'mantenimiento', costura: 'produccion', peluqueria: 'belleza', conduccion: 'transporte',
  };

  // La lista de arranque de los más comunes, por clave: una hipótesis que se usa mientras no haya avisos suficientes.
  // Cuando los hay, los «más pedidos» salen de los avisos de Talento (A.masPedidos).
  D.masComunes = ['tienda', 'caja', 'mesas', 'reparto', 'cocina', 'almacen', 'limpieza', 'oficina', 'conduccion', 'seguridad-de-local'];

  var LISTA = [
    // Ventas y comercial
    'Asesor de ventas|ventas|o|vendedor,vendedora,asesora comercial', 'Vendedor de tienda|ventas|o|vendedora de tienda', 'Ejecutivo comercial|ventas|p|ejecutiva comercial,ejecutivo de ventas',
    'Vendedor de campo|ventas|o|promotor de ventas,vendedor ambulante', 'Promotor de ventas|ventas|o|promotora,impulsador,impulsadora', 'Merchandiser|ventas|o|reponedor,mercaderista',
    'Supervisor de ventas|ventas|t|supervisora de ventas', 'Jefe de ventas|ventas|p|jefa de ventas', 'Gerente comercial|ventas|p|gerente de ventas', 'Representante de ventas|ventas|t|',
    'Cajero de supermercado|ventas|o|cajera', 'Reponedor de supermercado|ventas|o|', 'Vendedor de repuestos|ventas|o|', 'Vendedor de celulares|ventas|o|asesor de telefonía',
    'Asesor inmobiliario|ventas|t|corredor de inmuebles', 'Asesor de seguros|ventas|t|', 'Telemarketing|ventas|o|televentas,vendedor telefónico', 'Analista comercial|ventas|p|',
    'Key account manager|ventas|p|ejecutivo de cuentas clave', 'Ejecutivo de cuentas|ventas|p|', 'Asesor de farmacia|ventas|t|técnico de botica,dependiente de botica',
    'Vendedor de mostrador|ventas|o|', 'Compras|ventas|t|comprador,asistente de compras', 'Jefe de tienda|ventas|t|encargado de tienda,administrador de tienda',
    // Atención al cliente
    'Asesor de call center|atencion|o|operador de call center,agente telefónico', 'Atención al cliente|atencion|o|servicio al cliente', 'Ejecutivo de atención al cliente|atencion|t|',
    'Supervisor de call center|atencion|t|', 'Community manager|marketing|t|administrador de redes', 'Soporte al cliente|atencion|t|', 'Orientador de público|atencion|o|anfitrión,anfitriona',
    'Cobranzas|atencion|t|gestor de cobranza,analista de cobranzas', 'Mesa de partes|atencion|o|', 'Recepcionista de consultorio|atencion|o|',
    // Administración
    'Asistente administrativo|administracion|t|auxiliar administrativo,asistente administrativa', 'Secretaria|administracion|t|secretario,asistente de gerencia', 'Asistente de gerencia|administracion|t|',
    'Auxiliar de oficina|administracion|o|', 'Digitador|administracion|o|digitadora,data entry', 'Jefe administrativo|administracion|p|', 'Gerente general|administracion|p|', 'Administrador de empresas|administracion|p|',
    'Coordinador administrativo|administracion|p|', 'Asistente de operaciones|administracion|t|', 'Analista de procesos|administracion|p|', 'Jefe de operaciones|administracion|p|',
    'Administrador de restaurante|administracion|t|', 'Administrador de edificio|administracion|t|', 'Gestor documentario|administracion|t|archivero', 'Mensajero|transporte|o|motorizado de oficina',
    // Contabilidad y finanzas
    'Contador|contabilidad|p|contadora,contador público', 'Auxiliar contable|contabilidad|t|asistente contable', 'Analista contable|contabilidad|p|', 'Jefe de contabilidad|contabilidad|p|',
    'Tesorero|contabilidad|p|', 'Analista financiero|contabilidad|p|', 'Analista de créditos|contabilidad|p|ejecutivo de créditos', 'Auditor|contabilidad|p|', 'Asistente de tesorería|contabilidad|t|',
    'Facturación|contabilidad|t|encargado de facturación', 'Planillas|contabilidad|t|analista de planillas', 'Asesor financiero|contabilidad|t|', 'Cajero de banco|contabilidad|t|',
    // Recursos humanos
    'Analista de recursos humanos|rrhh|p|analista de personal', 'Asistente de recursos humanos|rrhh|t|', 'Reclutador|rrhh|p|analista de selección,reclutadora', 'Jefe de recursos humanos|rrhh|p|',
    'Bienestar social|rrhh|p|asistente social', 'Psicólogo organizacional|rrhh|p|', 'Capacitador|rrhh|p|',
    // Logística y almacén
    'Almacenero|logistica|o|auxiliar de almacén,ayudante de almacén', 'Operario de almacén|logistica|o|', 'Operador de montacargas|logistica|o|montacarguista', 'Despachador|logistica|o|',
    'Picker|logistica|o|preparador de pedidos', 'Supervisor de almacén|logistica|t|jefe de almacén', 'Asistente de logística|logistica|t|', 'Analista de logística|logistica|p|', 'Jefe de logística|logistica|p|',
    'Coordinador de transporte|logistica|t|', 'Controlador de inventarios|logistica|t|inventarista', 'Analista de compras|logistica|p|', 'Estibador|logistica|o|cargador',
    'Embalador|logistica|o|empacador', 'Operador logístico|logistica|o|', 'Asistente de comercio exterior|logistica|t|', 'Agente de aduanas|logistica|p|',
    // Transporte
    'Conductor de camión|transporte|o|chofer de camión', 'Conductor de taxi|transporte|o|taxista', 'Conductor de bus|transporte|o|chofer de bus', 'Chofer de gerencia|transporte|o|chofer ejecutivo',
    'Repartidor en bicicleta|transporte|o|ciclista de reparto', 'Delivery|transporte|o|motorizado,repartidor delivery', 'Repartidor de gas|transporte|o|', 'Ayudante de camión|transporte|o|',
    'Operador de maquinaria pesada|transporte|o|operador de excavadora', 'Cobrador de transporte|transporte|o|', 'Conductor de camioneta|transporte|o|', 'Piloto de dron|transporte|t|',
    // Producción
    'Operario de producción|produccion|o|operario,operaria', 'Operario de planta|produccion|o|', 'Operador de máquina|produccion|o|operador de máquina', 'Soldador|produccion|o|',
    'Costurero industrial|produccion|o|operario de costura,remallista', 'Control de calidad|produccion|t|inspector de calidad', 'Supervisor de producción|produccion|t|', 'Jefe de planta|produccion|p|',
    'Jefe de producción|produccion|p|', 'Ingeniero industrial|produccion|p|', 'Técnico de producción|produccion|t|', 'Panadero|gastronomia|o|maestro panadero', 'Pastelero|gastronomia|o|repostero,repostera',
    'Carnicero|produccion|o|', 'Operario de empaque|produccion|o|', 'Operario de imprenta|produccion|o|', 'Carpintero|produccion|o|ebanista', 'Tapicero|produccion|o|', 'Zapatero|produccion|o|calzado',
    'Operario textil|produccion|o|', 'Tejedor|produccion|o|', 'Cortador de tela|produccion|o|', 'Patronista|produccion|t|', 'Diseñador de modas|marketing|t|', 'Operario de lavandería|produccion|o|',
    'Planchador|produccion|o|', 'Técnico de aire acondicionado|mantenimiento|t|', 'Ingeniero de calidad|produccion|p|', 'Analista de producción|produccion|p|', 'Supervisor de seguridad industrial|produccion|t|',
    // Construcción
    'Albañil|construccion|o|', 'Peón de obra|construccion|o|ayudante de obra', 'Maestro de obra|construccion|o|capataz', 'Operario de construcción|construccion|o|', 'Pintor de obra|construccion|o|pintor',
    'Pintor|construccion|o|', 'Carpintero de obra|construccion|o|carpintero de encofrado', 'Fierrero|construccion|o|', 'Encofrador|construccion|o|', 'Ceramista|construccion|o|colocador de cerámico',
    'Drywall|construccion|o|instalador de drywall', 'Soldador de obra|construccion|o|', 'Topógrafo|construccion|t|', 'Residente de obra|construccion|p|', 'Supervisor de obra|construccion|p|',
    'Ingeniero civil|construccion|p|', 'Arquitecto|construccion|p|', 'Asistente de obra|construccion|t|', 'Dibujante CAD|construccion|t|proyectista', 'Almacenero de obra|construccion|o|',
    'Prevencionista de riesgos|construccion|t|', 'Operador de grúa|construccion|o|', 'Vidriero|construccion|o|', 'Cerrajero|mantenimiento|o|', 'Techista|construccion|o|',
    // Mantenimiento y técnicos
    'Electricista|mantenimiento|o|técnico electricista', 'Gasfitero|mantenimiento|o|plomero', 'Técnico mecánico|mantenimiento|t|mecánico automotriz', 'Mecánico de motos|mantenimiento|o|',
    'Técnico en refrigeración|mantenimiento|t|', 'Técnico de mantenimiento|mantenimiento|t|', 'Técnico en computación|mantenimiento|t|técnico de soporte', 'Técnico de redes|mantenimiento|t|',
    'Instalador de cámaras|mantenimiento|o|', 'Técnico de celulares|mantenimiento|o|reparador de celulares', 'Técnico electrónico|mantenimiento|t|', 'Técnico instrumentista|mantenimiento|t|',
    'Mecánico industrial|mantenimiento|t|', 'Planchado y pintura|mantenimiento|o|', 'Electromecánico|mantenimiento|t|', 'Supervisor de mantenimiento|mantenimiento|t|', 'Jefe de mantenimiento|mantenimiento|p|',
    'Operario de mantenimiento|mantenimiento|o|', 'Jardinero|otros|o|', 'Fumigador|otros|o|', 'Instalador de paneles solares|mantenimiento|t|', 'Técnico de telecomunicaciones|mantenimiento|t|',
    // Gastronomía
    'Cocinero|gastronomia|t|cocinera', 'Jefe de cocina|gastronomia|t|chef,chef ejecutivo', 'Ayudante de cocina|gastronomia|o|', 'Parrillero|gastronomia|o|', 'Pizzero|gastronomia|o|', 'Sushiman|gastronomia|t|',
    'Cevichero|gastronomia|o|', 'Mozo|gastronomia|o|moza,camarero,camarera', 'Barista|gastronomia|o|', 'Bartender|gastronomia|t|barman', 'Cajero de restaurante|gastronomia|o|', 'Lavaplatos|gastronomia|o|',
    'Anfitrión de restaurante|gastronomia|o|hostess', 'Maitre|gastronomia|t|', 'Repostero|gastronomia|t|', 'Cocinero de comida rápida|gastronomia|o|', 'Atención en caja de comida rápida|gastronomia|o|',
    'Administrador de local de comida|gastronomia|t|', 'Chef de partida|gastronomia|t|', 'Ayudante de pollería|gastronomia|o|', 'Seguridad de local|seguridad|o|vigilante de local',
    // Hotelería y turismo
    'Recepcionista de hotel|hoteleria|t|', 'Botones|hoteleria|o|', 'Housekeeping|hoteleria|o|camarera de pisos,mucama', 'Guía de turismo|hoteleria|t|guía turístico', 'Agente de viajes|hoteleria|t|',
    'Supervisor de hotel|hoteleria|t|', 'Conserje|hoteleria|o|', 'Ejecutivo de reservas|hoteleria|t|', 'Gerente de hotel|hoteleria|p|', 'Animador|hoteleria|o|', 'Azafata de eventos|hoteleria|o|edecán',
    'Organizador de eventos|hoteleria|p|', 'Tripulante de cabina|hoteleria|t|',
    // Seguridad
    'Agente de seguridad|seguridad|o|vigilante,guardia', 'Supervisor de seguridad|seguridad|t|', 'Jefe de seguridad|seguridad|p|', 'Operador de monitoreo|seguridad|o|central de cámaras',
    'Portero|seguridad|o|', 'Guardián de almacén|seguridad|o|', 'Agente de seguridad con arma|seguridad|o|', 'Seguridad patrimonial|seguridad|t|', 'Controlador de acceso|seguridad|o|',
    // Limpieza
    'Personal de limpieza|limpieza|o|limpiador,limpiadora', 'Auxiliar de limpieza|limpieza|o|', 'Operario de limpieza industrial|limpieza|o|', 'Jardinero y mantenimiento de áreas verdes|limpieza|o|',
    'Trabajadora del hogar|limpieza|o|empleada del hogar,empleada doméstica', 'Niñera|limpieza|o|cuidadora de niños', 'Cuidador de adultos mayores|limpieza|o|', 'Lavandero|limpieza|o|', 'Supervisor de limpieza|limpieza|t|',
    // Tecnología
    'Desarrollador de software|tecnologia|p|programador,developer,desarrollador', 'Desarrollador web|tecnologia|p|', 'Desarrollador frontend|tecnologia|p|', 'Desarrollador backend|tecnologia|p|',
    'Desarrollador móvil|tecnologia|p|', 'Desarrollador full stack|tecnologia|p|', 'Analista de sistemas|tecnologia|p|', 'Analista de datos|tecnologia|p|data analyst', 'Científico de datos|tecnologia|p|data scientist',
    'Ingeniero de sistemas|tecnologia|p|', 'Analista QA|tecnologia|p|tester,probador de software', 'DevOps|tecnologia|p|', 'Administrador de base de datos|tecnologia|p|DBA', 'Soporte técnico|tecnologia|t|help desk,mesa de ayuda',
    'Administrador de redes|tecnologia|t|', 'Ciberseguridad|tecnologia|p|analista de seguridad informática', 'Diseñador UX UI|tecnologia|p|', 'Jefe de TI|tecnologia|p|gerente de tecnología', 'Scrum master|tecnologia|p|',
    'Analista funcional|tecnologia|p|', 'Consultor SAP|tecnologia|p|', 'Programador junior|tecnologia|t|', 'Técnico de sistemas|tecnologia|t|', 'Arquitecto de software|tecnologia|p|',
    // Marketing y diseño
    'Analista de marketing|marketing|p|', 'Jefe de marketing|marketing|p|', 'Diseñador gráfico|marketing|t|diseñadora gráfica', 'Editor de video|marketing|t|', 'Fotógrafo|marketing|t|', 'Redactor|marketing|p|copywriter',
    'Especialista en SEO|marketing|p|', 'Gestor de redes sociales|marketing|t|social media', 'Gestor de publicidad digital|marketing|p|', 'Estratega de contenido|marketing|p|', 'Relacionista público|marketing|p|',
    'Brand manager|marketing|p|', 'Diseñador de interiores|marketing|p|', 'Diseñador industrial|marketing|p|', 'Creador de contenido|marketing|t|', 'Animador digital|marketing|t|', 'Investigador de mercado|marketing|p|',
    // Salud
    'Enfermero|salud|p|enfermera,licenciada en enfermería', 'Técnico de enfermería|salud|t|auxiliar de enfermería', 'Médico general|salud|p|', 'Obstetra|salud|p|', 'Odontólogo|salud|p|dentista,cirujano dentista',
    'Asistente dental|salud|t|', 'Técnico de farmacia|salud|t|', 'Químico farmacéutico|salud|p|', 'Psicólogo|salud|p|psicóloga', 'Nutricionista|salud|p|', 'Tecnólogo médico|salud|p|', 'Fisioterapeuta|salud|p|terapeuta físico',
    'Técnico de laboratorio|salud|t|', 'Veterinario|salud|p|médico veterinario', 'Asistente veterinario|salud|t|', 'Paramédico|salud|t|', 'Cuidador de pacientes|salud|o|', 'Masajista|belleza|o|masoterapeuta',
    'Optómetra|salud|p|', 'Recepcionista de clínica|salud|t|', 'Entrenador personal|salud|t|instructor de gimnasio', 'Instructor de yoga|salud|t|',
    // Educación
    'Profesor de primaria|educacion|p|docente de primaria', 'Profesor de secundaria|educacion|p|docente de secundaria', 'Profesor de inglés|educacion|p|docente de inglés', 'Docente de inicial|educacion|p|profesora de inicial',
    'Auxiliar de educación|educacion|t|', 'Profesor particular|educacion|t|tutor', 'Instructor de manejo|educacion|t|', 'Instructor de computación|educacion|t|', 'Docente universitario|educacion|p|',
    'Coordinador académico|educacion|p|', 'Psicólogo educativo|educacion|p|', 'Auxiliar de aula|educacion|t|', 'Instructor de cocina|educacion|t|', 'Profesor de música|educacion|t|', 'Profesor de deporte|educacion|t|',
    // Belleza
    'Estilista|belleza|o|peluquero,peluquera', 'Barbero|belleza|o|', 'Manicurista|belleza|o|manicure', 'Maquilladora|belleza|o|maquillador', 'Esteticista|belleza|t|cosmetóloga', 'Colorista|belleza|t|',
    'Depiladora|belleza|o|', 'Recepcionista de spa|belleza|o|', 'Asistente de salón|belleza|o|', 'Tatuador|belleza|o|', 'Lashista|belleza|o|extensiones de pestañas',
    // Legal
    'Abogado|legal|p|abogada', 'Asistente legal|legal|t|', 'Asistente de notaría|legal|t|', 'Analista legal|legal|p|', 'Jefe legal|legal|p|', 'Oficial de cumplimiento|legal|p|', 'Gestor de trámites|legal|t|tramitador',
    // Agro, pesca y minería
    'Operario agrícola|agro|o|peón agrícola,obrero agrícola', 'Cosechador|agro|o|', 'Operario de packing|agro|o|', 'Supervisor agrícola|agro|t|', 'Ingeniero agrónomo|agro|p|', 'Técnico agropecuario|agro|t|',
    'Operario de granja|agro|o|', 'Pescador|agro|o|', 'Operario de planta pesquera|agro|o|', 'Minero|agro|o|operario minero', 'Operador de mina|agro|o|', 'Geólogo|agro|p|', 'Ingeniero de minas|agro|p|',
    'Perforista|agro|o|', 'Mecánico de mina|agro|t|', 'Topógrafo de mina|agro|t|', 'Muestrero|agro|t|', 'Ingeniero ambiental|agro|p|', 'Supervisor de campo|agro|t|',
    // Otros oficios
    'Lavador de autos|otros|o|', 'Playero de grifo|otros|o|grifero,despachador de combustible', 'Ayudante de taller|otros|o|', 'Tapicero de autos|otros|o|', 'Operario de reciclaje|otros|o|', 'Mudanzas|otros|o|cargador de mudanzas',
    'Asistente personal|otros|t|', 'Modelo|otros|o|', 'Locutor|otros|t|', 'Actor o actriz|otros|t|', 'DJ|otros|t|', 'Músico|otros|t|', 'Fotógrafo de eventos|otros|t|', 'Vigía de estacionamiento|otros|o|cuidador de playa',
    'Cuidador de mascotas|otros|o|paseador de perros', 'Peluquero canino|otros|o|', 'Encuestador|otros|o|', 'Impulsador de eventos|otros|o|',
  ];

  function plano(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function clave(t) { return plano(t).replace(/ /g, '-'); }
  var TIPOS = { o: ['oficio'], t: ['tecnico', 'practicas_pre', 'practicas_pro'], p: ['profesional', 'practicas_pro'] };

  // Los primeros puestos ya existen en datos.js: solo se les pone su área.
  D.oficios.forEach(function (o) { if (!o.area) o.area = AREA_DE_LOS_PRIMEROS[o.clave] || 'otros'; });
  var ya = {};
  D.oficios.forEach(function (o) { ya[plano(o.nombre)] = true; ya[o.clave] = true; });

  LISTA.forEach(function (linea) {
    var p = linea.split('|'), nombre = p[0], k = clave(nombre);
    if (ya[plano(nombre)] || ya[k]) return;
    ya[plano(nombre)] = true; ya[k] = true;
    var area = D.areas.filter(function (a) { return a.clave === p[1]; })[0] || D.areas[D.areas.length - 1];
    D.oficios.push({
      clave: k, nombre: nombre, area: area.clave, tipos: TIPOS[p[2]] || TIPOS.o,
      alias: (p[3] || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean),
      descripcion: area.descripcion, tareas: area.tareas.slice(), requisitos: area.requisitos.slice(),
      preguntas: area.preguntas.map(function (q) { return { texto: q.texto, buena: q.buena }; }),
      deArea: true, // la plantilla es la del área: el negocio la edita en su aviso
    });
  });
  // «Otro» (si existe) siempre al final de la lista.
  D.oficios.sort(function (a, b) { return (a.clave === 'otro') - (b.clave === 'otro'); });

  // ---------- Los filtros de la búsqueda: todo es dato ----------
  D.filtrosDeBusqueda = {
    fechas: [
      { clave: 'hoy', texto: 'Hoy', dias: 1 }, { clave: 'tres', texto: 'Últimos 3 días', dias: 3 },
      { clave: 'semana', texto: 'Última semana', dias: 7 }, { clave: 'mes', texto: 'Último mes', dias: 30 },
    ],
    // Cuánto gana al mes, más o menos: las horas y los días se llevan al mes con los de datos.js.
    salarios: [
      { clave: 's1', texto: 'Desde S/ 1 130', min: 1130 }, { clave: 's2', texto: 'Desde S/ 1 500', min: 1500 },
      { clave: 's3', texto: 'Desde S/ 2 000', min: 2000 }, { clave: 's4', texto: 'Desde S/ 3 000', min: 3000 },
    ],
    cerca: [{ km: 3, texto: 'A 3 km' }, { km: 5, texto: 'A 5 km' }, { km: 10, texto: 'A 10 km' }, { km: 20, texto: 'A 20 km' }],
    experiencia: [
      { clave: 'sin', texto: 'Sin experiencia' }, { clave: 'con', texto: 'Pide experiencia' },
    ],
    // Los días de trabajo al mes y las horas al día que se usan para llevar «por día» y «por hora» al mes.
    diasAlMes: 26, horasAlDia: 8,
  };
  // El contrato. El del aviso manda; si no lo trae, sale del tipo de persona.
  D.contratos = [
    { clave: 'indeterminado', texto: 'Plazo indeterminado', paraTipos: ['oficio', 'tecnico', 'profesional'] },
    { clave: 'fijo', texto: 'Plazo fijo', paraTipos: [] },
    { clave: 'honorarios', texto: 'Recibo por honorarios', paraTipos: [] },
    { clave: 'practicas', texto: 'Convenio de prácticas', paraTipos: ['practicas_pre', 'practicas_pro'] },
  ];
  // Cuántas búsquedas recientes se guardan, cuántas sugerencias salen al escribir y desde qué letra.
  D.busqueda = { recientes: 8, sugerencias: 8, desdeLetras: 1, guardadosMaximo: 100,
    // Los «más pedidos» se cuentan con los avisos de los últimos días; con menos de este mínimo de avisos de un cargo, no cuenta.
    ventanaDias: 90, minimoParaOrdenar: 2 };
  // El formulario de contacto: sobre qué se puede escribir y cuántas letras.
  D.contacto = { asuntos: ['Una consulta', 'Algo no funciona', 'Una sugerencia', 'Un aviso o un negocio sospechoso', 'Cerrar mi negocio en Talento'], maximo: 1000 };
  // La apariencia: lo que se puede elegir. «Sistema» sigue al teléfono o a la computadora.
  D.apariencias = [
    { clave: 'claro', texto: 'Claro', explica: 'Fondo claro, como el sitio de Coddvisor.' },
    { clave: 'oscuro', texto: 'Oscuro', explica: 'Fondo oscuro, más cómodo de noche.' },
    { clave: 'sistema', texto: 'Igual que mi dispositivo', explica: 'Cambia solo con el modo de su teléfono o computadora.' },
  ];
})();
