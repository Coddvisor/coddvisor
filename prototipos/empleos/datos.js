/* Empleos Coddvisor, prototipo: los datos que pueden variar.
   Nada de esto va escrito en las pantallas: oficios, plantillas, distritos,
   plazos, límites y mensajes automáticos son datos. En el módulo real vivirán
   en la base (catálogos con vigencia) y en el catálogo de textos es-PE.json.
   Las cifras de este archivo son de ejemplo y las decide el fundador. */

window.EMPLEOS_DATOS = {
  pais: {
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
  // Hoy solo existe el gratis: publicar o renovar un aviso usa una publicación del mes,
  // y las publicaciones vuelven el día 1. Ver y hablar con los postulantes no se cuenta
  // ni se cobra en ningún plan. Los planes de pago se suman aquí cuando se decidan.
  planes: [
    { clave: 'gratis', nombre: 'Gratis', publicacionesPorMes: 3 },
  ],

  parametros: {
    planInicial: 'gratis',
    duracionAvisoDias: 30,        // un aviso vence solo; se renueva con un toque
    plazoRespuestaDias: 10,       // sin respuesta en este plazo, la postulación se cierra con un mensaje amable
    avisosActivosSinRuc: 2,       // sin RUC verificado se publica, con este tope a la vez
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

  rubros: ['Bodega o minimarket', 'Panadería', 'Restaurante o pollería', 'Ferretería', 'Lavandería', 'Taller', 'Tienda de ropa', 'Oficina o servicios', 'Otro'],

  jornadas: ['Tiempo completo', 'Medio tiempo', 'Por horas', 'Por turnos', 'Fines de semana'],

  periodosSueldo: [
    { clave: 'mes', texto: 'al mes' },
    { clave: 'dia', texto: 'por día' },
    { clave: 'hora', texto: 'por hora' },
  ],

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
      clave: 'tienda', nombre: 'Atención en tienda',
      descripcion: 'Buscamos a una persona amable para atender a nuestros clientes y mantener la tienda ordenada.',
      tareas: ['Atender y orientar a los clientes', 'Cobrar en efectivo, Yape o tarjeta', 'Reponer y ordenar los productos'],
      requisitos: ['Trato amable', 'Manejo básico de celular'],
      preguntas: [{ texto: '¿Ha cobrado antes con Yape o con tarjeta?', buena: 'si' }, { texto: '¿Puede trabajar fines de semana?', buena: 'si' }],
    },
    {
      clave: 'cocina', nombre: 'Ayudante de cocina',
      descripcion: 'Buscamos a una persona ordenada para apoyar en la cocina durante el servicio.',
      tareas: ['Preparar ingredientes', 'Mantener limpia la cocina', 'Apoyar en el despacho de platos'],
      requisitos: ['Carné de sanidad vigente o disposición para sacarlo'],
      preguntas: [{ texto: '¿Ha trabajado antes en una cocina?', buena: 'si' }, { texto: '¿Tiene carné de sanidad?', buena: 'si' }],
    },
    {
      clave: 'mesas', nombre: 'Atención en mesas',
      descripcion: 'Buscamos a una persona atenta para atender las mesas de nuestro local.',
      tareas: ['Tomar pedidos', 'Servir y recoger mesas', 'Cobrar la cuenta'],
      requisitos: ['Trato amable', 'Rapidez'],
      preguntas: [{ texto: '¿Puede trabajar en la noche?', buena: 'si' }],
    },
    {
      clave: 'reparto', nombre: 'Reparto en moto',
      descripcion: 'Buscamos a una persona responsable para llevar pedidos a nuestros clientes de la zona.',
      tareas: ['Recoger y entregar pedidos', 'Cobrar contra entrega', 'Cuidar la mercadería'],
      requisitos: ['Licencia de conducir de moto vigente', 'Conocer la zona'],
      preguntas: [{ texto: '¿Tiene licencia de moto vigente?', buena: 'si' }, { texto: '¿Tiene moto propia?', buena: null }],
    },
    {
      clave: 'caja', nombre: 'Caja',
      descripcion: 'Buscamos a una persona de confianza para la caja de nuestro negocio.',
      tareas: ['Cobrar y dar vuelto', 'Emitir boletas', 'Cuadrar la caja al cierre'],
      requisitos: ['Orden con el dinero'],
      preguntas: [{ texto: '¿Ha cuadrado una caja antes?', buena: 'si' }],
    },
    {
      clave: 'almacen', nombre: 'Almacén',
      descripcion: 'Buscamos a una persona ordenada para recibir, guardar y despachar mercadería.',
      tareas: ['Recibir mercadería', 'Ordenar el almacén', 'Preparar pedidos'],
      requisitos: ['Orden', 'Puede cargar peso moderado'],
      preguntas: [{ texto: '¿Ha trabajado en un almacén?', buena: 'si' }],
    },
    {
      clave: 'panaderia', nombre: 'Ayudante de panadería',
      descripcion: 'Buscamos a una persona puntual para apoyar en la elaboración del pan desde temprano.',
      tareas: ['Pesar y mezclar ingredientes', 'Formar y hornear el pan', 'Limpiar el área de trabajo'],
      requisitos: ['Puntualidad', 'Disponibilidad de madrugada'],
      preguntas: [{ texto: '¿Puede empezar a las 4 de la mañana?', buena: 'si' }, { texto: '¿Ha trabajado en panadería?', buena: null }],
    },
    {
      clave: 'ferreteria', nombre: 'Ayudante de ferretería',
      descripcion: 'Buscamos a una persona con ganas de aprender para atender en nuestra ferretería.',
      tareas: ['Atender y aconsejar a los clientes', 'Despachar productos', 'Ordenar el almacén'],
      requisitos: ['Ganas de aprender'],
      preguntas: [{ texto: '¿Conoce de herramientas o materiales?', buena: null }],
    },
    {
      clave: 'limpieza', nombre: 'Limpieza',
      descripcion: 'Buscamos a una persona responsable para la limpieza de nuestro local.',
      tareas: ['Limpiar el local', 'Ordenar los ambientes'],
      requisitos: ['Responsabilidad'],
      preguntas: [{ texto: '¿Puede trabajar por horas?', buena: 'si' }],
    },
    {
      clave: 'oficina', nombre: 'Asistente de oficina',
      descripcion: 'Buscamos a una persona organizada para apoyar en tareas de oficina.',
      tareas: ['Atender llamadas y mensajes', 'Ordenar documentos', 'Registrar ventas y gastos'],
      requisitos: ['Manejo de computadora'],
      preguntas: [{ texto: '¿Maneja hojas de cálculo?', buena: 'si' }],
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
  ],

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
