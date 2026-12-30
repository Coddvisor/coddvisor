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
  // Por qué estas cifras (arquitectura/talento/propuestas/talento.md, «Los planes»): el precio por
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
  // El saludo de quien ya entró, en los dos lados. Cambia con la hora del reloj del prototipo; «hasta» es la
  // hora en que deja de valer.
  saludos: [{ hasta: 12, texto: 'Buenos días' }, { hasta: 19, texto: 'Buenas tardes' }, { hasta: 24, texto: 'Buenas noches' }],
  // La portada habla distinto según quién mira: quien busca trabajo o un negocio.
  // «Talento», en singular, sirve a los dos: el negocio lo busca y la persona lo tiene.
  // El rótulo de cada lado lo dice (decisión del 28-nov-2026).
  portada: {
    postulante: {
      ojo: 'Muestre su talento y consiga trabajo cerca de casa',
      titulo: 'Trabajo cerca de su casa,', resalte: 'con el sueldo a la vista.',
      bajada: 'Cada aviso dice cuánto paga, el horario y en cuántos días le responden. Postular no le cuesta nada.',
      // Para quien ya entró con su cuenta: el saludo (D.saludos) y sus cifras, como la maqueta (prototipos/talento-rediseno).
      conCuenta: {
        nuevosCerca: 'Esta semana hay {n} avisos nuevos cerca de {distrito}.',
        nuevoCerca: 'Esta semana hay 1 aviso nuevo cerca de {distrito}.',
        gratis: 'Postular no le cuesta nada.',
        abiertas: 'postulaciones abiertas',
        entrevista: 'su entrevista, a las {hora}',
        guardados: 'avisos guardados',
        guardadoUno: 'aviso guardado',
        panel: 'Su postulación más avanzada',
        kmCerca: 10,
        diasNuevos: 7,
      },
    },
    empresa: {
      ojo: 'Encuentre talento cerca de su negocio',
      titulo: 'Encuentre a quien necesita su negocio.', resalte: 'Conocer a quienes postulan es gratis.',
      bajada: 'Publique en 3 minutos, vea a todos los que postulan y respóndales desde su celular.',
      // La banda del negocio en la portada: sus acciones, sus cifras y la tarjeta que muestra los tres gestos.
      vitrina: {
        publicar: 'Publicar un aviso', ver: 'Ver a quienes postulan', verNuevos: 'Ver a quienes postulan ({n} nuevos)',
        esperan: 'personas esperan su respuesta', buscan: 'personas buscan trabajo aquí', quedan: 'publicaciones le quedan',
        ejemplo: 'Así revisa a quienes postulan', noEstaVez: 'No esta vez', meInteresa: 'Me interesa', contratar: 'Contratar',
        cadaGesto: 'Cada gesto le avisa a la persona al momento',
      },
    },
  },

  // La vitrina: la portada y la lista de avisos, con las frases de la maqueta (prototipos/talento-rediseno).
  vitrina: {
    queBusca: 'Qué trabajo busca', ejemploPuesto: 'Puesto u oficio, por ejemplo: caja', donde: 'Dónde', ejemploLugar: 'En todo el país', buscar: 'Buscar',
    abiertosHoy: 'avisos abiertos hoy', minimo: 'el sueldo mínimo. Ningún aviso paga menos.',
    plazo: '{dias} días', plazoTexto: 'como máximo para que le respondan',
    ejemplo: 'Así ve su postulación', negocioDelEjemplo: 'El negocio', mensajeDelEjemplo: 'Hola, gracias por postular. ¿Podría venir a conocernos el jueves?',
    suEntrevista: 'Su entrevista:', respondeAl: 'Responde al {porcentaje} en {dias}', respondeEn: 'Responde en {dias}',
    subvencion: 'de subvención', unaOpcionMas: ', y {n} opción más', opcionesMas: ', y {n} opciones más',
    venceHoy: 'Vence hoy', venceManana: 'Vence mañana', venceEn: 'Vence en {n} días', avisarVenceDias: 5,
    yaNoRecibe: 'Ya no recibe postulaciones', sinExperiencia: 'Sin experiencia', deNoche: 'De noche', yaPostulo: 'Ya postuló',
    noRecibe: 'No recibe sus postulaciones', todaviaEspera: 'Todavía le espera',
    guardar: 'Guardar el aviso', quitarGuardado: 'Quitar de guardados', compartir: 'Compartir el aviso',
    tipoDeTrabajo: 'Tipo de trabajo', masFiltros: 'Más filtros', quitarFiltros: 'Quitar los filtros', elAvisoElegido: 'El aviso elegido',
    cerrar: 'Cerrar', verUno: 'Ver 1 aviso', verAvisos: 'Ver {n} avisos', cualquiera: 'Cualquiera', todas: 'Todas',
    fFecha: 'Publicado', fCategoria: 'Categoría', fLugar: 'Lugar de trabajo', fExperiencia: 'Experiencia', fCerca: 'Cerca de usted',
    fSueldo: 'Sueldo al mes', fJornada: 'Jornada', fContrato: 'Tipo de contrato', fConfianza: 'Confianza',
    soloRuc: 'Solo negocios con RUC activo y habido', seMideDesde: 'Se mide desde {lugar}. El trabajo remoto siempre aparece.',
    sinOrigen: 'Elija un lugar arriba o complete su perfil para medir la distancia.',
    conRuc: ', RUC verificado', verCompleto: 'Ver el aviso completo', asiLoVen: 'Así ven su aviso quienes buscan trabajo.',
    verMiPostulacion: 'Ver mi postulación', yaPostuloAqui: 'Ya postuló a este aviso', noCuesta: 'Postular no le cuesta nada.',
    todaviaEsperaLargo: 'Este negocio todavía le espera: postular aquí no gasta cupo.',
    // El aviso entero y el panel de postular (etapa 2b). Las frases con {negocio}, {fecha} o {monto} se
    // llenan en app.js; lo que va en negrita lo pone la pantalla.
    volver: 'Volver a los avisos', modalidadEn: '{modalidad}, en {distrito}.',
    casaMes: 'Si gana {sueldo}, se descuentan {descuento} para su pensión en la {pension} ({tasa}).', casaRecibe: 'Recibe unos {monto} al mes.',
    casaSubvencion: '{monto} de subvención al mes. La subvención de prácticas no tiene descuento de pensión.',
    nocturno: 'Parte del horario es de noche: el pago respeta el mínimo nocturno de ley.',
    pidenTiene: 'Ya completó {n} de {m}.', pidenSigue: 'Lo que sigue: {sigue}.', pidenTodo: 'Tiene todo lo que piden.', reqYaLoTiene: '{requisito}. Ya lo tiene.',
    sonPracticas: 'Son prácticas para {quien}.', unaPractica: 'Una opción es de prácticas para {quien}.',
    practicasExplica: 'Las prácticas no son un contrato de trabajo: son para aprender. Sus derechos como practicante:',
    preguntan: 'Al postular le preguntarán: {preguntas}.',
    cierraSola: 'Si en {dias} días no le responde, la postulación se cierra sola y le avisamos. No cuenta en su contra.',
    rucVerificado: 'RUC verificado con SUNAT', sinRuc: 'Aún sin RUC verificado',
    sinSellos: 'Todavía no tiene sellos. Los sellos salen de lo que confirman las personas que trabajaron aquí.',
    susDerechos: 'Sus derechos en el trabajo',
    dondeQueda: 'Dónde queda', kmDeCasa: ', a unos {km} km de su casa en {distrito}', kmDelLocal: '{distrito}, a unos {km} km del local', mismoDistrito: ', en su mismo distrito',
    zonaEtiqueta: 'Zona aproximada del local, en {distrito}, de {radio} metros a la redonda',
    zonaExplica: 'El local queda dentro del círculo de {radio} m, no necesariamente en el centro. Así usted ve si le queda cerca sin que se publique la puerta del negocio.',
    direccionLuego: 'La dirección exacta llega con la invitación a la entrevista.', verZona: 'Ver la zona en Google Maps',
    enCasa: 'Este negocio funciona en una casa. Por su seguridad, la primera entrevista debe ser en un lugar público o por videollamada.',
    formas: 'Puede postular de {n} formas', formasNota: 'Cada una con su horario y su pago. Al postular elige una.',
    registroRuc: 'Tiene RUC activo y habido en SUNAT.', registroRucDesde: 'Tiene RUC desde {desde}, activo y habido en SUNAT.',
    registroSinRuc: 'Sin RUC: una persona de Coddvisor revisó los datos del dueño y la dirección del local.',
    unDia: 'Un día de trabajo', diaHorario: 'Horario', diaUniforme: 'Uniforme', diaComida: 'Comida', diaDescanso: 'Dónde se descansa',
    queRevisamos: 'Qué revisó Coddvisor', seComprometio: 'Se comprometió a', compromisoNota: 'Si no lo cumple, el compromiso se retira de esta página.',
    opiniones: 'Lo que dicen quienes postularon o trabajaron aquí', opinionDe: '{x} de {y}',
    opinionesPocas: 'Todavía hay pocas opiniones. Se muestran desde {minimo}, para cuidar a quien opina.',
    opinionesNota: 'Solo opinan personas que postularon o trabajaron aquí por Coddvisor.',
    nuncaCobra: 'Coddvisor nunca le cobra por postular. Si alguien le pide plata, repórtelo.',
    sinRucCuidado: 'Este negocio todavía no tiene RUC. Nunca pague para postular ni para empezar a trabajar.',
    hayProblema: '¿Hay un problema con este aviso?', parecidos: 'Avisos parecidos',
    yaNoRecibeLargo: 'Este aviso ya no recibe postulaciones.',
    corrigiendoLargo: 'El negocio está corrigiendo este aviso. Vuelve a recibir postulaciones cuando lo publique.', invito: '{negocio} le invitó a postular.',
    invitoNota: 'Postular no le cuesta nada. Si no le interesa, avísele con un toque.', ahoraNo: 'Ahora no me interesa',
    postularA: 'Postular a {puesto}', respondeHasta: '{negocio} le responde a más tardar el {fecha}.',
    cualOpcion: '¿A cuál opción postula?', soloPara: 'Solo para {quien}',
    asiLeVera: 'Así le verá el negocio', cambiarPerfil: 'Cambiar en mi perfil',
    datoExperiencia: 'Experiencia', datoEstudios: 'Estudios', datoBusca: 'Busca trabajo de', datoPuede: 'Puede trabajar',
    datoRequisitos: 'Requisitos', porConfirmar: '{requisito}, por confirmar', datoFoco: 'Al postular tenía',
    noVe: 'El negocio no ve a qué otros negocios postuló ni en qué distritos, ni cuántos cupos tiene.',
    muchasAreas: 'Si postula a muchas áreas distintas, el negocio puede pensar que no busca este trabajo en especial.',
    unaPregunta: 'Una pregunta del negocio', variasPreguntas: '{n} preguntas del negocio', si: 'Sí', no: 'No',
    noResta: '«{despues}» no le resta: el negocio no descarta ni ordena por eso.',
    loQueEnviara: 'Lo que enviará', enviarCv: 'Enviar mi CV', sinCv: 'Todavía no tiene un CV guardado. El negocio verá su perfil armado.',
    otroCv: 'Sumar otro CV solo para esta postulación', subirCv: 'Subir un CV', verArmado: 'Ver mi perfil como lo verá el negocio',
    docsNota: 'Ninguno se envía solo. El negocio ve únicamente los que marque.',
    sinDocs: 'Todavía no tiene documentos guardados. Puede sumar su carné o sus certificados en su perfil.',
    seEnviara: 'Se enviará {lista}.', resPerfil: 'su perfil', resCv: 'su CV {nombre}', resCvExtra: 'el CV {nombre}, que sumó para esta postulación',
    resDocs: 'estos documentos: {nombres}', resSinCv: 'Sin CV: el negocio verá su perfil armado.',
    seEnviaraEtiqueta: 'Se enviará', quitar: 'Quitar', sinArchivo: 'sin archivo en el prototipo', verArchivo: 'Ver {nombre}', bajarArchivo: 'Descargar {nombre}',
    mensajeRotulo: 'Un mensaje para el negocio (opcional)', mensajeEjemplo: 'Por ejemplo: vivo cerca y puedo empezar ya.',
    cupoUsa: 'Tendrá {n} de {m} postulaciones abiertas. Cuando una se cierre, se libera un lugar.',
    verDireccion: 'Al enviar verá la dirección exacta del local.', leAvisamos: 'Le avisaremos en cada paso.',
    cancelar: 'Cancelar', enviarPostulacion: 'Enviar postulación',
    practicasTitulo: 'Estas prácticas son para {quien}.',
    practicasPerfil: 'En su perfil dice: «{estudios}». La ley pide que las prácticas sean para {quien}, con un convenio con su centro de estudios.',
    actualizarEstudios: 'Actualizar mis estudios', volverAviso: 'Volver al aviso', otrosAvisos: 'Ver otros avisos', verPostulaciones: 'Ver mis postulaciones',
    // Los seis bloques del aviso, en el orden de la maqueta. «clave» dice qué bloque de app.js lo llena.
    bloques: [
      { clave: 'dia', titulo: 'Lo que hará', icono: 'maletin' },
      { clave: 'casa', titulo: 'Lo que se lleva a casa', icono: 'moneda' },
      { clave: 'piden', titulo: 'Qué le piden', icono: 'checkCirculo' },
      { clave: 'responden', titulo: 'Cuándo le responden', icono: 'rayo' },
      { clave: 'paso', titulo: 'Su próximo paso aquí', icono: 'crecer' },
      { clave: 'gente', titulo: 'Cómo trata a su gente', icono: 'escudo' },
    ],
    // Mis postulaciones, como la maqueta: cuántas tiene abiertas, en qué va cada una y avisos para usted.
    postulaciones: {
      titulo: 'Mis postulaciones',
      // Una postulación ocupa cupo mientras espera respuesta: cuando el negocio responde, el lugar se libera.
      bajada: '{n} de sus {m} postulaciones esperan respuesta. Cada negocio tiene {dias} días para responderle.',
      bajadaUna: '1 de sus {m} postulaciones espera respuesta. Cada negocio tiene {dias} días para responderle.',
      bajadaCero: 'Tiene sus {m} postulaciones libres. Cada negocio tiene {dias} días para responderle.',
      // Con el cupo lleno, cuándo le vuelve uno.
      vuelve: 'Le vuelve una a más tardar el {fecha}.',
      buscarMas: 'Buscar más avisos',
      medidor: 'Postulaciones que esperan respuesta',
      mostrar: 'Mostrar',
      // «Abiertas» son las que ocupan cupo. «Quedó» no ocupa cupo ni está cerrada: sale en «Todas».
      filtros: [
        { clave: 'abiertas', texto: 'Abiertas' },
        { clave: 'entrevista', texto: 'Con entrevista' },
        { clave: 'cerradas', texto: 'Cerradas' },
        { clave: 'todas', texto: 'Todas' },
      ],
      postulo: '{negocio}, {distrito}. Postuló {cuando}.',
      loQueSigue: 'Lo que sigue:',
      // El hito que sigue, dicho con quién lo hace. La fecha o el plazo va después, del camino de la postulación.
      sigue: { vio: 'el negocio abre su postulación', responde: 'el negocio le responde', entrevista: 'la entrevista', primerDia: 'su primer día' },
      vacio: 'No tiene postulaciones aquí.',
      vacioTodo: 'Aquí verá en qué va cada postulación: si la vieron, si le interesa al negocio y el resultado.',
      paraUsted: 'Para usted',
      paraUstedBajada: 'Según su oficio, su distrito y su horario. Cada aviso dice por qué sale aquí.',
      salePorque: 'Sale aquí porque: {razones}.',
      // Lo que le pide una respuesta va arriba, en una caja.
      valorarUno: 'Terminó un trabajo y falta su valoración.',
      valorarVarios: 'Terminaron {n} trabajos y falta su valoración.',
      valorarHasta: 'Tiene hasta el {fecha}.',
      valorarAhora: 'Valorar ahora',
      docVence: '{tipo}: {estado}.',
      docActualizar: 'Actualizar mis documentos',
      guardarOfrece: '{negocio} quiere tenerle en «Mi gente» para {oficio}.',
      guardarExplica: 'Le llamarán en la próxima temporada sin que tenga que postular. Dura {meses} meses y puede salir cuando quiera.',
      guardarSi: 'Sí, guárdenme',
      guardarNo: 'No, gracias',
      llamado: '{negocio} le llama para {oficio}, {cuando}.',
      llamadoSi: 'Sí puedo',
      llamadoNo: 'Esta vez no',
      // Una postulación (etapa 2c, como la maqueta): dónde va, la conversación, el aviso y lo que envió.
      una: {
        dondeVa: 'Dónde va su postulación', seCerro: 'Esta postulación se cerró', loQuePaso: 'Lo que pasó.', loQuePuede: 'Lo que puede hacer.',
        // Lo que pasó, por etapa cerrada. Un «no» dice el hecho, nunca un rasgo de la persona.
        paso: {
          descartado: 'Esta vez no quedó en {negocio}.',
          reserva: 'Esta vez no quedó, pero el negocio quiere tenerle en cuenta.',
          sin_decision: 'El negocio no decidió a tiempo. Su cupo ya le volvió.',
          sin_respuesta: 'El negocio no respondió a tiempo. No es una respuesta sobre usted: queda en la cifra de respuesta del negocio, que ven todos.',
          cerrada: 'El aviso se cerró antes de que el negocio decidiera.',
          aviso_vencido: 'El aviso terminó su plazo antes de que el negocio decidiera.',
          retirada: 'Usted retiró esta postulación.',
        },
        parecidos: 'Abajo hay avisos parecidos a este.',
        // Lo que lee la persona cuando el aviso terminó o se corrige (RF-TAL-23). Nunca es una respuesta sobre ella.
        termino: {
          cerro: 'El negocio cerró este aviso.', vencio: 'Este aviso terminó su plazo.',
          cerroPaso: 'Lo cerró antes de responderle.', vencioPaso: 'Venció antes de que el negocio le respondiera.',
          noEs: 'No es una respuesta sobre usted. Ya no ocupa uno de sus {cupo} lugares.',
          otraVez: 'El negocio publicó este aviso otra vez.', otraVezNota: 'Puede postular de nuevo. Lo de antes queda en su historia.',
          postularOtraVez: 'Postular otra vez',
          parecidos: 'Avisos parecidos', parecidosBajada: 'Del mismo oficio, para seguir buscando.',
          sinParecidos: 'Hoy no hay otros de {area}.', verTodos: 'Ver todos los avisos',
          sigueOtraVez: 'Lo publicaron otra vez: puede postular de nuevo.', sigueParecidos: 'Le mostramos avisos parecidos.',
          corrigiendo: 'El negocio está corrigiendo este aviso.',
          corrigiendoNota: 'Usted sigue esperando su respuesta: no tiene que hacer nada. Si no lo publica antes del {fecha}, le avisamos aquí.',
          corrigiendoCorto: 'Usted sigue esperando: no tiene que hacer nada.',
          cambio: 'El negocio cambió el aviso', cambioCorto: 'Mire qué cambió de lo que usted aceptó.',
          cambioNota: 'Lo corrigió después de que usted postuló. Sigue esperando su respuesta sin hacer nada. Si ya no le sirve, puede retirarse.',
          queCambio: 'Qué cambió', acepto: 'Lo que aceptó', ahora: 'Lo que dice ahora', yaNoEsta: 'Ya no la ofrece',
          campos: { titulo: 'Puesto', tipo: 'Tipo de puesto', jornada: 'Horario', sueldo: 'Sueldo', distrito: 'Distrito', modalidad: 'Dónde trabaja', opcion: 'Lo que eligió' },
          // Quitar de su lista lo que terminó vacía la copia de lo que envió y no le quita volver a postular (decisión 5).
          quitar: 'Quitar de mi lista', quitarTitulo: '¿Quitarla de su lista?', quitarNota: 'Borramos la copia de lo que envió y su celular.',
          quitarOtraVez: 'Si el aviso se publica otra vez, puede postular de nuevo.', volver: 'Volver', quitada: 'La quitamos de su lista.',
        },
        conversacion: 'Conversación con {negocio}',
        nuncaPague: 'Nunca pague para postular ni para empezar.', nadiePide: 'Ningún negocio puede pedirle dinero. Si se lo piden,', reportelo: 'repórtelo', reportar: 'Reportar',
        sinMensajes: 'Todavía no hay mensajes. Si el negocio le escribe, lo verá aquí y en su celular.',
        cuandoInteresa: 'Cuando el negocio marque que le interesa, podrán conversar aquí.',
        // Respuestas rápidas por etapa: llenan el campo y la persona decide si envía. Quien ya trabaja ahí escribe libre.
        plantillas: {
          interesa: ['Gracias, ahí estaré.', '¿Podemos cambiar la hora?', 'Tengo una pregunta sobre el horario.'],
          entrevista: ['Gracias, ahí estaré.', '¿Podemos cambiar la hora?', 'Tengo una pregunta sobre el horario.'],
        },
        suMensaje: 'Su mensaje', escriba: 'Escriba su mensaje', enviar: 'Enviar', usted: 'Usted', coddvisor: 'Coddvisor',
        elAviso: 'El aviso', verAviso: 'Ver el aviso', retirar: 'Retirar mi postulación',
        enviado: 'Lo que envió', sinCv: 'No envió un CV: el negocio vio su perfil armado.', sinDocs: 'No envió documentos.',
        dondeEs: 'Dónde es', verMaps: 'Ver en Google Maps', puntoExacto: 'Punto exacto de {negocio}',
        hibrido: 'Híbrido: unos días aquí y otros desde casa.',
        confianza: 'Antes de ir, avise a alguien de confianza dónde va y a qué hora. Si le piden plata o algo le incomoda, no entre y repórtelo.',
        avisarWhatsapp: 'Avisar por WhatsApp a alguien de confianza',
        yaLlegue: 'Ya llegué: avisar al negocio', yaLlegueNota: 'Es opcional. Le llega al negocio en el chat.', avisoLlegada: 'Avisó al negocio que ya llegó',
        soloConEntrevista: 'Esta dirección solo la ven quienes tienen una entrevista.',
        // La lista de reserva: el negocio solo ve el nombre, el puesto y la fecha.
        reserva: {
          titulo: 'Su lista de reserva',
          ofrecida: 'Si acepta, queda hasta el {fecha}. Cuando {negocio} vuelva a publicar este puesto, le invitamos y postular no le gasta cupo. El negocio solo ve su nombre, el puesto y la fecha.',
          invito: 'De su lista de reserva, este negocio invitó a {n} de {de}.',
          si: 'Sí, tenerme en cuenta', no: 'No, gracias',
          aceptada: 'Está en la lista hasta el {fecha}.', salir: 'Salir de la lista',
          declinada: 'Prefirió no entrar.', salio: 'Salió de la lista.',
        },
        opinion: {
          titulo: '¿Cómo le fue con {negocio}?',
          explica: 'Su opinión se suma a la de otras personas. El negocio no sabe quién respondió, y se muestra cuando hay al menos {n}.',
          enviar: 'Enviar mi opinión',
          gracias: 'Gracias por su opinión. Ayuda a otras personas a elegir dónde postular.',
        },
        // Quedó (tercera parte de la 2c): lo que quedaron, en filas. El resto de los textos del primer día está en
        // proximoPaso.primerDia y proximoPaso.primeraSemana.textos, que comparte el negocio.
        quedo: {
          donde: 'Dónde',
          horario: 'Su horario esta semana',
          sueldo: 'Sueldo',
          primerPago: 'Su primer pago',
        },
        // Su trabajo: desde que llega hasta que las dos partes se valoran.
        trabajo: {
          titulo: 'Su trabajo en {negocio}',
          empieza: 'Usted empieza aquí el {fecha}.',
          trabaja: 'Usted trabaja aquí desde el {fecha}.',
          cuandoTermine: 'Cuando termine, las dos partes se valoran. Nadie ve lo que puso la otra parte hasta que las dos terminan.',
          yaNo: 'Ya no trabajo aquí',
          periodo: 'Del {inicio} al {fin}.',
          periodoMotivo: 'Del {inicio} al {fin}: {dias}. {motivo}.',
          pedida: '{negocio} tiene hasta el {fecha} para disputarlo. Si no lo hace, el cierre vale y podrán valorarse.',
          disputada: 'El cierre está en disputa. Una persona de Coddvisor lo revisa.',
          equipoConfirma: 'Prototipo: el equipo confirma el cierre',
          corta: 'Duró menos de {n} días: no se valora. Así nadie inventa valoraciones entre amigos.',
          vencio: 'Venció el plazo para valorar ({fecha}).',
          valore: 'Valore su experiencia con {negocio}',
          valoreNota: 'Tiene hasta el {fecha}. {negocio} no verá lo que usted ponga hasta que valore también o venza el plazo.',
          enviar: 'Enviar mi valoración',
          guardada: 'Su valoración quedó guardada.',
          guardadaNota: 'Se publica cuando {negocio} valore, o el {fecha} si no lo hace. Hasta entonces nadie la ve.',
          otraValora: 'Prototipo: que {negocio} valore ahora',
          ustedRespondio: 'Lo que usted respondió',
          respondio: 'Lo que respondió {negocio}',
          sinResponder: 'Sin responder',
          noValoro: '{negocio} no valoró dentro del plazo.',
          mensaje: 'Un mensaje para usted:',
          suRespuesta: 'Su respuesta: «{texto}»',
          responder: 'Su respuesta',
          opcional: '(opcional)',
          responderAyuda: 'Si algo no fue así, cuéntelo.',
          enviarRespuesta: 'Enviar mi respuesta',
          quienVe: 'En esta etapa, solo {negocio} y usted ven esta valoración. Sus respuestas sobre el negocio se suman, sin su nombre, a las cifras públicas.',
        },
      },
    },
    // Mi camino (etapa 2c, cuarta parte), con las piezas de la maqueta. Lo demás de Mi camino sigue en
    // criterio.proximoPaso.camino: hoy, lo que otros lograron, los cursos y lo que ya probó.
    camino: {
      bajada: 'Lo que ya logró, lo que hicieron otros como usted y el paso que sigue.',
      dondeEsta: 'Dónde está hoy',
      ultimoTrabajo: 'Su último trabajo',
      sigue: 'El paso que sigue',
      // El promedio sale con criterio.proximoPaso.minimoCasosCamino casos o más: siempre son varias personas.
      otros: '{casos} personas que empezaron en {hoy} pasaron a {puesto} en {meses} meses en promedio. Sale de las planillas en Coddvisor.',
      cursoDetalle: 'No le cuesta nada, {horas} horas, {donde}.',
      pidieron: 'Le pidieron {requisito}',
      pidieronDonde: 'En {n} postulación. Solo usted lo ve.',
      pidieronDondeVarias: 'En {n} postulaciones. Solo usted lo ve.',
      experiencia: 'Buscaban más experiencia',
      experienciaDonde: 'En {n} postulación. Mire los avisos que dicen «Sin experiencia».',
      experienciaDondeVarias: 'En {n} postulaciones. Mire los avisos que dicen «Sin experiencia».',
      yaLoTengo: 'Ya lo tengo',
      confirmaron: 'Lo que ya confirmaron de usted',
      confirmaronNota: 'Lo confirmó un negocio que le contrató por Talento o un compañero que trabajó con usted. Los negocios donde postula lo ven con su nombre.',
      nadieConfirmo: 'Todavía nadie confirmó lo que sabe hacer. Lo confirma un negocio que le contrató por Talento, o un compañero que trabajó con usted.',
      olvidar: 'Pedir que lo olviden',
      confirmoNegocio: '{negocio}, el {fecha}',
      negocioQueSeFue: 'Un negocio que ya no está en Talento',
      juntos: '«Trabajamos juntos en {lugar}, de {desde} a {hasta}»',
      companeroConfirmo: 'Confirmado por un compañero, {nombre}, el {fecha}.',
      companeroEspera: 'Le pedimos a {nombre} que lo confirme.',
      companeroPrueba: 'Prototipo: confirmar como {nombre}',
      valorarTitulo: 'Valore su último trabajo',
      valorarTexto: 'Terminó en {negocio}. Su valoración ayuda a quien postule después. Tiene hasta el {fecha}.',
      valorar: 'Valorar',
      perfil: 'Su perfil',
      perfilMedidor: 'Perfil completo',
      perfilVa: 'Ya completó {n} de {m}.',
      perfilSigue: 'Lo que sigue: {falta}.',
      perfilCompleto: 'Su perfil está completo.',
      irAlPerfil: 'Ir a mi perfil',
      guardan: 'Negocios que le guardan',
      guardanOfrece: '{negocio} quiere tenerle en «Mi gente» para {oficio}.',
      guardanTiene: '{negocio} le tiene en «Mi gente» para {oficio}.',
      guardanExplica: 'Le llamarán en la próxima temporada sin que tenga que postular. Dura {meses} meses y puede salir cuando quiera.',
      guardanHasta: 'Hasta el {fecha}.',
      guardanSi: 'Sí, guárdenme',
      guardanNo: 'No, gracias',
      renovar: 'Renovar',
      salir: 'Salir',
      llama: '{negocio} le llama para {oficio}, {cuando}.',
      llamaSi: 'Sí puedo',
      llamaNo: 'Esta vez no',
      llamaDijoSi: 'Respondió que sí puede. El negocio le escribe para coordinar.',
      llamaDijoNo: 'Respondió que esta vez no. No le cuenta en contra.',
    },
    // Guardados (etapa 2c, cuarta parte): los avisos que guardó, las alertas de avisos nuevos y sus últimas búsquedas.
    guardados: {
      titulo: 'Guardados',
      bajada: 'Los avisos que guardó y las búsquedas que le avisan de avisos nuevos.',
      avisos: 'Avisos guardados',
      sinAvisos: 'Todavía no guarda avisos. Toque el corazón de un aviso para verlo aquí.',
      verAvisos: 'Ver avisos',
      alertas: 'Búsquedas que le avisan',
      alertasBajada: 'Cuando sale un aviso de estos oficios, le avisamos.',
      todosMisOficios: 'Avisarme de todos mis oficios',
      sinAlertas: 'Todavía no tiene búsquedas que le avisen.',
      enLaPagina: 'En la página, con la campana de arriba.',
      yPorCorreo: 'En la página y por correo.',
      alertasNota: 'En el prototipo no se envía nada de verdad. Elija si también le avisamos por correo en Mi cuenta.',
      recientes: 'Sus últimas búsquedas',
      recientesBajada: 'Se guardan en este dispositivo, para repetirlas con un toque.',
      sinRecientes: 'Aquí quedan las búsquedas que hace.',
      repetir: 'Repetir',
      olvidar: 'Olvidar',
      olvidarUna: 'Olvidar esta búsqueda',
      borrarTodas: 'Borrar todas',
    },
    // Mi cuenta (#/configuracion), con las piezas de la maqueta. La maqueta guarda sola y entra con el celular;
    // aquí cada parte tiene su botón y se entra solo con Google (RF-TAL-01). «Cómo le avisamos» vivía al lado de
    // Novedades y se pidía el correo en dos lugares: ahora es una sola tarjeta, aquí, como en la maqueta.
    cuenta: {
      titulo: 'Mi cuenta',
      bajada: 'Cómo le avisamos, cómo entra y cómo se ve Talento.',
      avisamos: 'Cómo le avisamos',
      enLaPagina: 'En la página, siempre, con la campana de arriba.',
      porCorreo: 'También por correo',
      correo: 'Su correo',
      correoAyuda: 'Puede ser otro que el de Google. Los negocios no lo ven.',
      correoAyudaNegocio: 'Puede ser otro que el de Google, por ejemplo el del negocio.',
      verCorreo: 'Ver cómo es el correo',
      asunto: 'Asunto:',
      correoSeguro: 'El correo no trae enlaces ni detalles, para que nadie lo copie y le engañe. Si un correo dice ser de Coddvisor y trae un enlace, no entre.',
      correoNota: 'En el prototipo no se envían correos de verdad.',
      guardar: 'Guardar',
      entra: 'Cómo entra',
      conGoogle: 'Con su cuenta de Google',
      sinClave: 'No usa contraseña: menos cosas que olvidar y menos que le puedan robar. Su correo de Google se cambia en Google.',
      pais: 'País',
      paisRotulo: 'País en el que busca',
      paisNota: 'Por ahora Talento funciona solo en {pais}, con sus sueldos mínimos y sus trámites. Otros países llegarán más adelante.',
      apariencia: 'Apariencia',
      aparienciaNota: '{explica} Se guarda en este dispositivo.',
      escribanos: 'Escríbanos',
      sobreQue: '¿Sobre qué?',
      mensaje: 'Su mensaje',
      mensajeAyuda: 'Cuéntenos qué pasó o qué necesita.',
      letras: '{n} de {maximo}',
      reclamo: 'No escriba claves ni datos de su banco. Para un reclamo formal, use el {libro}. En el prototipo el mensaje no sale a ningún lado.',
      enviar: 'Enviar mensaje',
      legal: 'Aviso legal',
      legalTexto: 'Los términos de uso y el aviso legal están en preparación: los revisa un abogado antes de abrir Talento al público.',
      datos: 'Sus datos',
      datosTexto: 'Si elimina su cuenta, se borran su perfil, su CV, sus documentos y lo que guardó. Los negocios donde postuló conservan la postulación, sin su nombre ni ningún dato suyo. No se puede deshacer.',
      confirmar: 'Para confirmar, escriba ELIMINAR',
      eliminar: 'Eliminar mi cuenta',
      negocio: 'Su negocio',
      negocioTexto: 'Los datos del negocio, el equipo y los pagos están en {enlace}. Para cerrar el negocio en Talento, escríbanos: hay que cuidar los avisos y las postulaciones abiertas.',
      miNegocio: 'Mi negocio',
    },
    // Entrar, con la tarjeta de la maqueta. La maqueta entra con el celular y ofrece Google como segunda forma; aquí
    // se entra solo con Google (RF-TAL-01), así que va el botón de Google y no el campo del celular ni la «o».
    entrar: {
      titulo: 'Entre a Talento',
      quien: '¿Qué busca?',
      persona: 'Busco trabajo',
      negocio: 'Busco gente',
      bajadaPersona: 'Postular no le cuesta nada. Guarde avisos y vea en qué va cada postulación.',
      bajadaNegocio: 'Publique hasta {n} avisos al mes sin pagar nada y reciba postulantes con sus requisitos a la vista.',
      google: 'Seguir con Google',
      soloGoogle: 'Por ahora se entra solo con una cuenta de Google, sin contraseñas nuevas. Si no tiene una, crearla no le cuesta nada: es la misma cuenta de Play Store.',
      erp: 'Con ella queda creada su cuenta de Coddvisor. Si su negocio ya usa {erp}, sus datos ya están.',
    },
    // Mi perfil: las piezas de la maqueta con los datos y las reglas de producción.
    perfil: {
      titulo: 'Mi perfil',
      tituloNuevo: 'Su perfil rápido',
      bajada: 'Lo que ven los negocios cuando usted postula.',
      bajadaNuevo: 'Un minuto y listo. Sirve para todas sus postulaciones.',
      opcional: '(opcional)',
      elija: 'Elija',
      datos: 'Sus datos',
      nombre: 'Nombre y apellido',
      distrito: 'Distrito donde vive',
      distritoElija: 'Elija su distrito o ciudad',
      celular: 'Celular',
      celularAyuda: 'No lo ve el negocio. Los negocios le escriben por el chat de Talento.',
      correo: 'Correo',
      correoAyuda: 'Sirve para avisarle por correo, si lo activa. Los negocios no lo ven.',
      busca: 'Qué trabajo busca',
      buscaNota: 'Toque hasta {n} trabajos. Le mostramos primero esos avisos.',
      maxOficios: 'Puede elegir hasta {n} trabajos.',
      buscarOtro: 'Busque otro trabajo',
      buscarEjemplo: 'Cajero, costurera, programador...',
      estudios: 'Estudios',
      estudiosAyuda: 'Si estudia o terminó un instituto o la universidad, verá también avisos de prácticas.',
      experiencia: 'Experiencia',
      propio: '¿No ve su trabajo? Escríbalo',
      propioEjemplo: 'Por ejemplo: electricista',
      propioAyuda: 'Lo revisamos. Si muchas personas lo piden, lo sumamos a la lista.',
      sabe: 'Lo que sabe hacer',
      sabeNota: 'Lo marca una vez y sirve para todos los avisos. Si un negocio que le contrató lo confirma, aparece con su nombre.',
      sabeSinOficio: 'Elija un trabajo arriba y le mostramos lo que suele pedir.',
      confirmadoPor: 'Confirmado por {negocios}',
      trabajos: 'Dónde trabajó antes',
      trabajosNota: 'Con uno o dos basta. Elija qué hizo, en qué negocio y cuánto tiempo estuvo.',
      queHizo: 'Qué hizo',
      enQueNegocio: 'En qué negocio',
      cuantoTiempo: 'Cuánto tiempo',
      quitarTrabajo: 'Quitar este trabajo anterior',
      quitarArchivo: 'Quitar {nombre}',
      sumarTrabajo: 'Sumar un trabajo anterior',
      maxTrabajos: 'Con {n} trabajos anteriores basta.',
      cuando: 'Cuándo y dónde puede trabajar',
      cuandoPuede: 'Cuándo puede',
      cuandoNota: '«Puedo empezar ya» se apaga solo a los {dias} días. Así los negocios no esperan a quien ya no está.',
      horario: 'Horario que busca',
      lugares: 'Lugares a los que puede ir',
      docs: 'Sus documentos',
      docsNota: 'Carné de sanidad, licencia de conducir o certificados. Sirven en avisos que los piden. No suba su DNI.',
      sinDocs: 'Todavía no subió documentos.',
      docsLleno: 'Ya tiene {n} documentos. Quite uno para sumar otro.',
      queEs: 'Qué es',
      venceEl: 'Vence el',
      subirDoc: 'Subir un documento',
      docAyuda: 'PDF o foto de hasta {mb} MB. Lo subió usted: Coddvisor no lo verifica.',
      avisarVence: 'Avisarme por correo {dias} días antes de que venza un documento',
      vencio: 'Venció el {fecha}',
      cv: 'Su CV',
      soltar: 'Arrastre su CV aquí',
      soltarO: 'o elija un archivo',
      cvAyuda: 'PDF o Word. Si no tiene, su perfil basta: Coddvisor le arma uno.',
      cvSeEnvia: 'Se envía cuando usted lo elige al postular.',
      cvPdf: 'Su CV en PDF, sin costo',
      cvPdfNota: 'Lo armamos con su perfil, listo para mandarlo por fuera. Lleva su celular y su correo, porque usted lo comparte.',
      cvPdfVer: 'Ver su CV en PDF',
      cvPdfBajar: 'Descargar su CV en PDF',
      sueldo: 'Su sueldo anterior',
      acepto: 'Acepto que Coddvisor guarde mis datos para mostrarlos a los negocios a los que postule. Puedo verlos, corregirlos o borrarlos cuando quiera.',
      asiLeVen: 'Así le ven los negocios',
      suNombre: 'Su nombre',
      puedeTrabajar: 'Puede trabajar: {cuando}.',
      sinMarcar: 'sin marcar',
      sabeMarcadas: 'Marcó {n} cosas que sabe hacer.',
      sabeUna: 'Marcó una cosa que sabe hacer.',
      guardar: 'Guardar cambios',
      guardarNuevo: 'Guardar y seguir',
      pedir: 'Pedir a un compañero que confirme dónde trabajaron juntos',
      pedirNota: 'Confirma el hecho, no el nivel: «Trabajamos juntos en tal lugar». Puede pedirlo a {n} más.',
      pedirUna: 'Confirma el hecho, no el nivel: «Trabajamos juntos en tal lugar». Puede pedirlo a una persona más.',
      cpNombre: 'Nombre del compañero',
      cpLugar: 'Dónde trabajaron',
      cpLugarEjemplo: 'Por ejemplo: Panadería San Juan, en Comas',
      cpDesde: 'Desde (año)',
      cpHasta: 'Hasta (año)',
      cpPedir: 'Pedirle que confirme',
    },
    // El inicio del negocio y Mis avisos (etapa 3a): las piezas de la maqueta con los datos y las reglas de producción.
    negocio: {
      bajada: '{negocio}, {distrito}. {fecha}.',
      publicar: 'Publicar un aviso',
      quedanUna: 'Le queda 1 sin costo este mes', quedan: 'Le quedan {n} sin costo este mes',
      quedanHastaUna: 'Le queda 1 de su plan hasta el {fecha}', quedanHasta: 'Le quedan {n} de su plan hasta el {fecha}',
      yaUso: 'Ya usó las de este mes. La siguiente cuesta {precio}',
      antesVerifique: 'Antes, compruebe que su negocio es real',
      primeroEnRevision: 'Su primer aviso está en revisión',
      revisar: 'Revisar postulantes', esperaUna: '1 espera respuesta', esperan: '{n} esperan respuesta', alDia: 'Está al día',
      llamar: 'Llamar a mi gente', enListaUna: '1 persona en su lista', enLista: '{n} personas en su lista',
      abiertos: 'Avisos abiertos', verAvisos: 'Ver avisos',
      nuevos: 'Postulantes nuevos', esperanRespuesta: 'Esperan su respuesta', alDiaCorto: 'Al día',
      entrevistas: 'Entrevistas esta semana', ninguna: 'Ninguna',
      responde: 'Responde a tiempo', mantieneSello: 'Mantiene su sello', enDias: 'En {dias} en promedio', seMide: 'Se mide con el uso',
      porResolver: 'Por resolver', todoAlDia: 'Está todo al día.',
      // Un aviso que venció hace más de estos días ya no se pide renovar en «Por resolver»: sigue en Mis avisos.
      diasVencidoPendiente: 7,
      pendientes: {
        verificar: { t: 'Compruebe que su negocio es real', d: 'Toma dos minutos y cuida a quienes postulan. Hasta entonces no puede publicar.', b: 'Verificar' },
        enRevision: { t: 'Estamos revisando su negocio', d: 'Podrá publicar en cuanto terminemos, normalmente en {dias}. Si falta algo, le escribimos a su celular.', dLlamamos: 'Podrá publicar en cuanto terminemos, normalmente en {dias}. También lo llamamos para confirmar su celular.', b: 'Prototipo: aprobar' },
        rucEnRevision: { t: 'Estamos revisando su RUC', d: 'Mientras tanto sigue publicando como negocio revisado.', b: 'Prototipo: aprobar' },
        celular: { t: 'Lo llamamos para confirmar su celular', d: 'Una persona de Coddvisor lo llama al {celular}.', dConAvisos: 'Una persona de Coddvisor lo llama al {celular}. Sus avisos siguen publicados.', b: 'Prototipo: confirmado' },
        local: { t: 'Estamos revisando el cambio de su local', d: 'Mientras tanto, sus avisos siguen mostrando {distrito} y el local de antes.', b: 'Prototipo: aprobar' },
        primerAviso: { t: 'Revisamos su primer aviso: «{aviso}»', b: 'Prototipo: revisado' },
        esperaUna: '1 persona espera su respuesta', esperan: '{n} personas esperan su respuesta',
        esperanDetalle: '{aviso}. Tiene hasta el {fecha} para responderles.', esperanDetalleUna: '{aviso}. Tiene hasta el {fecha} para responderle.', esperanBoton: 'Revisar',
        ajuste: { t: '{persona} pide un ajuste para su entrevista', d: '«{ajuste}». Respóndale antes de la cita.', b: 'Responder' },
        llego: { t: '¿{persona} llegó a su entrevista?', d: 'Era el {cuando}. Anótelo con su código de 4 cifras, o marque que no llegó.', b: 'Anotar' },
        vencio: '{aviso}: venció {cuando}', porVencer: '{aviso}: {vence}',
        renovarUsa: 'Renuévelo si sigue buscando o ciérrelo si ya encontró a alguien. Renovar usa una publicación.',
        renovarCuesta: 'Renuévelo si sigue buscando o ciérrelo si ya encontró a alguien. Renovar cuesta {precio}.',
        vencioUsa: 'Ya no recibe postulaciones. Renuévelo si sigue buscando: usa una publicación.',
        vencioCuesta: 'Ya no recibe postulaciones. Renuévelo si sigue buscando: cuesta {precio}.',
        renovar: 'Renovar',
        valorar: { t: 'Valore a {persona}', d: 'Dejó de trabajar con usted {cuando}. Tiene hasta el {fecha}; se publica cuando las dos partes valoren.', b: 'Valorar' },
        plan: { t: 'Su plan vence {cuando}', d: 'Si no lo renueva, vuelve al plan gratis, sin cobros.', b: 'Renovar' },
        ruc: { t: '¿Ya sacó su RUC?', d: 'Regístrelo: sus avisos llevarán la insignia «{insignia}» y podrá tener más de {n} avisos abiertos a la vez.', b: 'Registrar' },
      },
      // Lo que producción guarda de su gente y la maqueta pone en «Mi gente» (etapa 4): mientras, va en el inicio.
      gente: {
        titulo: 'Su gente',
        bajada: 'Quienes trabajaron con usted y quienes guardó, con su permiso. Solo usted los ve.',
        ofrecida: '{oficio}. Le ofreció entrar a Mi gente: espera su respuesta.', enMiGente: '{oficio}. En Mi gente hasta el {fecha}.',
        reserva: '{oficio}. En su reserva hasta el {fecha}.', reservaInvitada: '{oficio}. En su reserva hasta el {fecha}. Ya la invitamos.',
        favorita: '{distrito}, {oficios}. Le gustó: la guardó para volver a llamarla.',
        invito: 'Invitó a «{aviso}»: {estado}.',
        estados: { enviada: 'espera su respuesta', postulo: 'ya postuló', declinada: 'dijo que no por ahora' },
        invitar: 'Invitar a un aviso', quitar: 'Quitar',
        llamada: 'Llamó a su gente: {oficio}, {cuando}', publicarlo: 'Publicar el aviso',
        respuestas: { espera: 'todavía no responde', si: 'sí puede', no: 'esta vez no puede' },
        vacio: 'Al contratar por Talento, puede guardar a la persona para la próxima temporada.',
        nota: 'Para hablar con quien guardó, invítela a un aviso: si postula, se abre el chat. Su celular no se muestra.',
      },
      logros: {
        titulo: 'Lo que lograron sus avisos', vieron: 'vieron sus avisos', postularon: 'postularon', contrato: 'contrató',
        desde: 'Desde que publica en Talento.', conPlan: 'Cuántas personas vieron sus avisos viene con el plan {plan}.', verPlanes: 'Ver planes',
      },
      avisos: {
        titulo: 'Mis avisos',
        bajada: 'Plan {plan}: usó {usadas} de {total} publicaciones de {mes}.',
        bajadaHasta: 'Plan {plan}: usó {usadas} de {total} publicaciones hasta el {fecha}.',
        siguiente: 'La siguiente cuesta {precio}.', vuelven: 'Vuelven el {fecha}.',
        medidor: 'Publicaciones usadas',
        mostrar: 'Mostrar',
        filtros: [{ clave: 'abiertos', texto: 'Abiertos' }, { clave: 'vencer', texto: 'Por vencer' }, { clave: 'cerrados', texto: 'Cerrados' }, { clave: 'todos', texto: 'Todos' }],
        aviso: 'Aviso', postulantes: 'Postulantes', vistas: 'Vistas', vence: 'Vence', estado: 'Estado', opciones: 'Opciones',
        nuevoUno: '1 nuevo', nuevos: '{n} nuevos', sinNuevos: 'Sin nuevos',
        abierto: 'Abierto', vencio: 'Venció', cerrado: 'Cerrado', vencioEl: 'Venció el {fecha}',
        // Lo cerrado para corregir (RF-TAL-23): el estado, hasta cuándo no gasta, y quiénes siguen esperando.
        corrigiendo: 'Lo está corrigiendo', corrigiendoHasta: 'Publíquelo antes del {fecha} y no gasta.',
        sigueUno: '1 sigue esperando su respuesta', siguen: '{n} siguen esperando su respuesta', nadieEspera: 'Nadie espera su respuesta',
        corregirYPublicar: 'Corregir y publicar', publicarOtraVez: 'Publicar otra vez', yaNoLoPublico: 'Ya no lo voy a publicar',
        opcionesDe: 'Opciones de {aviso}',
        verPostulantes: 'Ver a quienes postulan', comoLoVen: 'Ver como lo ven', copiar: 'Copiar el enlace', renovar: 'Renovar {dias} días', cerrar: 'Cerrar el aviso',
        vacio: 'No hay avisos aquí.',
        vacioTodo: 'Aquí verá sus avisos. Publique el primero: elige el oficio, pone el sueldo y listo.',
        vistasConPlan: 'Cuántas personas vieron cada aviso viene con el plan {plan}. A quienes postulan los ve gratis.',
        verPlanes: 'Ver planes',
      },
      // Cerrar pregunta por qué (RF-TAL-23). Si ya terminó, a quien sigue sin respuesta le llega que el aviso se
      // cerró, sin el motivo. Si lo va a corregir, no le llega nada a nadie. Le interesa y Entrevista siguen en los dos.
      // Cerrar no se deshace: un mensaje que ya salió no se recoge. Si se equivocó, lo publica otra vez.
      cerrarAviso: {
        titulo: '¿Cerrar «{aviso}»?',
        tituloTerminar: '¿Ya no va a publicar «{aviso}»?',
        porQue: '¿Por qué lo cierra?',
        motivos: [{ clave: 'termino', texto: 'Ya encontré a alguien o ya no lo necesito' }, { clave: 'corregir', texto: 'Lo voy a corregir' }],
        nadieRecibe: 'Nadie recibe nada.',
        leeCorrigiendoUna: 'La persona que espera respuesta lee «El negocio está corrigiendo este aviso».',
        leeCorrigiendo: 'Las {n} personas que esperan respuesta leen «El negocio está corrigiendo este aviso».',
        hasta: 'Tiene hasta el {fecha} para publicarlo otra vez.',
        hastaVence: 'Tiene hasta el {fecha} para publicarlo otra vez, el día en que vence.',
        antes: 'Si lo publica antes, no gasta una publicación y sigue venciendo el {vence}.',
        antesVence: 'Si lo publica antes, no gasta una publicación.',
        aTiempo: 'Si no lo publica a tiempo, quienes esperan leen que el aviso se cerró.',
        sigueUna: 'La persona que le interesa sigue.', siguen: 'Las {n} personas que le interesan siguen.',
        puede: 'Puede conversar, invitar a una entrevista y responder como hasta hoy.',
        leeUna: 'Lo que leerá la persona que sigue sin respuesta', leen: 'Lo que leerán las {n} personas que siguen sin respuesta',
        leeCerro: '«El negocio cerró este aviso.» Con avisos parecidos para seguir buscando.',
        nadie: 'Nadie sigue sin respuesta: el cierre no le llega a nadie.',
        despues: 'El aviso deja de recibir postulaciones. Cerrar no se deshace: si lo necesita otra vez, lo publica de nuevo.',
        volver: 'Volver', si: 'Cerrar el aviso', siYAvisar: 'Cerrar y avisar', siCorregir: 'Cerrar para corregir',
        listo: 'Aviso cerrado.', listoAvisados: 'Aviso cerrado. Les avisamos a {n} {personas}.',
        listoCorregir: 'Lo cerró para corregir. Publíquelo antes del {fecha} y no gasta.',
      },
      // Lo que se corrige se publica dentro de su plazo sin gastar y conserva su vencimiento.
      corregir: {
        titulo: 'Corregir el aviso',
        bajada: 'Publíquelo antes del {fecha} y no gasta una publicación. Sigue venciendo el {vence}.',
        noGasta: 'Es una corrección: no gasta una publicación.',
        publicar: 'Publicar la corrección',
        listo: 'Su aviso está otra vez a la vista. No gastó una publicación y vence el {fecha}.',
      },
      // Publicar otra vez un aviso que terminó es renovarlo: gasta una publicación. Lo que se leía cerrado queda así.
      otraVez: {
        titulo: '¿Publicar otra vez «{aviso}»?',
        usa: 'Vuelve a la vista por {dias} días y usa una publicación de su plan.',
        cuesta: 'Vuelve a la vista por {dias} días y cuesta {precio}.',
        nota: 'Quienes ya leyeron que el aviso se cerró no vuelven a esperar. Si postularon sin respuesta, pueden postular otra vez.',
        si: 'Publicar otra vez',
        listo: 'Su aviso está otra vez a la vista por {dias} días.',
      },
      // El tablero de un aviso que ya no recibe postulaciones.
      tablero: {
        cerro: 'Cerró este aviso.', vencio: 'Este aviso venció el {fecha}.',
        siguen: 'Quienes le interesan siguen: puede conversar, invitar a una entrevista y responder.',
        corrigiendo: 'Lo está corrigiendo: publíquelo antes del {fecha} y no gasta. Nadie recibió nada.',
        abrir: 'Las postulaciones más recientes van primero. Abrir una postulación cuenta para el tope de hoy de su plan.',
      },
      // Responder después de Me interesa cancela la entrevista que todavía no ocurre, como si el negocio la cancelara.
      citaSeCancela: 'Su entrevista del {cuando} se cancela y cuenta como cancelada por usted.',
      invitacionSeCancela: 'Su invitación a una entrevista se cancela.',
      citaCancelada: 'Su entrevista quedó cancelada.',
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
  // Los plazos de la ley del trabajo, con su norma, con el mismo molde que sueldoMinimo (en el sistema
  // real, nucleo.parametro_legal con vigencia). Se separan de los plazos del producto
  // (proximoPaso.primeraSemana). Los marcados «porConfirmar» los revisa un abogado antes de salir
  // (arquitectura/talento/propuestas/talento-primer-dia-y-semana.md, «Lo legal pendiente»).
  leyDelTrabajo: {
    revisado: '6 de diciembre de 2026',
    periodoDePrueba: { meses: 3, diasPorMes: 30, norma: 'TUO DL 728, art. 10' },
    altaTRegistro: { dentroDeDias: 1, norma: 'DS 018-2007-TR, art. 4-A' },
    liquidacion: { horas: 48, norma: 'DS 001-97-TR, art. 3', porConfirmar: true }, // el pago de la CTS al cese; vacaciones y gratificación truncas tienen sus normas: lo confirma el abogado
    preavisoRenuncia: { dias: 30, diasParaResponderExoneracion: 3, norma: 'TUO DL 728, art. 18', porConfirmar: true },
    abandono: { masDeDiasSeguidos: 3, norma: 'TUO DL 728, art. 25', porConfirmar: true },
  },
  // Cuántas horas al día se toman para el mínimo de cada horario. «porMes» dice si un sueldo
  // mensual en ese horario se puede comparar con el mínimo; si no (por horas, fines de
  // semana), se compara el pago por hora o por día. «avisarBajoElMinimo»: a medio tiempo se
  // permite el proporcional, pero si son 4 horas o más al día SUNAFIL ha pedido el mínimo
  // completo. Lo confirma un abogado antes de salir (arquitectura/talento/propuestas/talento.md).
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
      // Las dos que suben de nivel (propuesta del 10-dic-2026, abajo en «pruebas»). Cada una dice qué
      // se comprobó y qué no: un sello que promete más de lo revisado hace confiar de más.
      sunat: { texto: 'Ficha RUC enviada desde SUNAT', explica: 'Quien publica entró a SUNAT con la clave de este negocio y nos envió su Ficha RUC firmada por SUNAT. No comprueba quién es esa persona.' },
      identidad: { texto: 'Firmó con DNI electrónico', explica: 'El titular o un representante del RUC firmó con su DNI electrónico que publica en nombre del negocio.' },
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
    // Las pruebas que suben de nivel, gratis para el negocio y para Coddvisor. Es una propuesta del
    // 10-dic-2026 que decide la fundadora (arquitectura/talento/propuestas/talento-verificacion-gratuita.md).
    // Los cuatro filtros prueban que los datos cuadran; estas prueban que quien publica tiene algo que
    // solo tiene el dueño. Ninguna pide la Clave SOL, foto del DNI ni selfie: ese es justo el guion de
    // los estafadores.
    pruebas: {
      // Con RUC: la Ficha RUC, que SUNAT firma. El dueño entra a SUNAT con su propia clave y la envía,
      // desde SUNAT, a una dirección de un solo uso. Coddvisor valida la firma de SUNAT, que sea
      // reciente y que sea del mismo RUC, y no guarda el PDF. Prueba que maneja el RUC en SUNAT; no
      // prueba quién es la persona (también la puede enviar su contador).
      // Opcional desde el 11-dic-2026: no hubo una Ficha real para comprobar su firma, y lo que pide de
      // seguridad quedó como no funcional (RNF-SEG-07). Del 10 al 11-dic-2026 fue obligatoria para todo
      // negocio con RUC, con un plazo de «diasDePlazo» desde que verificó; si vencía sin la Ficha, sus avisos
      // se pausaban. Con «obligatoria: true» vuelve ese plazo, por si se retoma la ronda R14.
      // «avisarDesdeDias»: desde cuántos días antes el aviso del plazo pasa a ser urgente.
      fichaRuc: {
        obligatoria: false,
        diasDePlazo: 30,
        // Qué habilita, decidido el 10-dic-2026: la insignia y que un cargo de apoyo quede verificado sin la
        // llamada del equipo (y, si es obligatoria, seguir publicando pasado el plazo). No cambia el orden de
        // la lista ni los cupos.
        liberaCargoDeApoyo: true,
        avisarDesdeDias: 7,
        dominio: 'verifica.coddvisor.com', // de ejemplo: la dirección real se decide al configurar el correo
        horasDeVigencia: 72,               // una Ficha más vieja no vale: podría ser de otro momento
        textos: {
          plazo: 'Envíe su Ficha RUC de SUNAT antes del {fecha}. Le {quedan}. Si no, sus avisos se pausan hasta que la envíe.',
          pausados: 'Sus avisos están pausados: pasó el plazo para enviar su Ficha RUC de SUNAT. Vuelven apenas la envíe, y toma unos 3 minutos.',
          noPublica: 'Para publicar, envíe primero su Ficha RUC en «Mi negocio». Toma unos 3 minutos.',
          pendiente: { t: 'Envíe su Ficha RUC de SUNAT', d: 'Es obligatoria. Le {quedan}, hasta el {fecha}.', b: 'Enviarla' },
          pendientePausa: { t: 'Sus avisos están pausados', d: 'Falta su Ficha RUC de SUNAT. Vuelven apenas la envíe.', b: 'Enviarla' },
          avisoPausado: 'Pausado',
        },
        pasos: [
          'Entre a SUNAT Operaciones en Línea con su RUC, su usuario y su clave. La clave la escribe usted, en la página de SUNAT.',
          'Busque «Reporte de ficha RUC» y elija enviarla por correo.',
          'Escriba la dirección de abajo. Sirve una sola vez y solo para su negocio.',
        ],
      },
      // La firma con el DNI electrónico (la tarjeta y su PIN) de una declaración corta con un código del
      // momento. Coddvisor valida la firma gratis, coteja que el DNI del certificado sea el que va dentro
      // del RUC 10 o el de un representante de la Ficha RUC, y lo descarta: guarda solo el resultado.
      firmaDnie: {
        herramientas: 'con ReFirma en una computadora con lector de tarjetas, o con una app de firma en un celular con NFC',
        declaracion: 'Declaro que publico avisos de trabajo en Coddvisor Talento en nombre de este negocio. Código: {codigo}.',
      },
      // Sin RUC el Estado no ofrece una prueba gratuita del negocio: el equipo aprueba cuando reúne
      // al menos «minimas» señales independientes. Ninguna sola prueba la identidad; juntas encarecen
      // el engaño. La foto y la videollamada no se guardan: queda solo la nota de quien revisó.
      // Decidido el 10-dic-2026: dos señales, y al menos «minimasDelEquipo» las hace una persona de Coddvisor
      // (la llamada o la videollamada). Las del dueño solas no alcanzan: un impostor junta su propio Yape y la
      // foto de cualquier local. Vale cuando se abra el camino sin RUC (al abrir, solo con RUC).
      senalesSinRuc: {
        minimas: 2,
        minimasDelEquipo: 1,
        montoPago: 1,                    // se devuelve el mismo día
        numeroDePago: '900 000 000',     // de ejemplo: el número real se decide al abrir la cuenta
        lista: [
          { clave: 'pago', texto: 'Un pago de S/ {monto} por Yape o Plin, con el código en el mensaje', ayuda: 'Desde una billetera a nombre del dueño. Se lo devolvemos el mismo día.', revisado: 'Pago de verificación desde una billetera a nombre del dueño' },
          { clave: 'foto', texto: 'Una foto del local tomada ahora, con el código escrito en un papel', ayuda: 'Se toma desde esta página, no desde la galería. La ve una persona del equipo y no se guarda.', revisado: 'Foto del local tomada en el momento, con el código del día' },
          { clave: 'llamada', texto: 'Una llamada de Coddvisor al teléfono que su negocio ya tenía publicado en Google Maps', ayuda: 'La hace una persona del equipo, si su negocio aparece en el mapa.', delEquipo: true, revisado: 'Llamada de Coddvisor al teléfono público del negocio' },
          { clave: 'video', texto: 'Una videollamada corta con usted en el local', ayuda: 'La hace una persona del equipo. No se graba.', delEquipo: true, revisado: 'Videollamada con el dueño en el local, sin grabar' },
        ],
      },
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
    diasParaCorregir: 10,         // un aviso cerrado para corregir se publica otra vez sin gastar hasta este plazo, nunca después de su vencimiento (RF-TAL-23)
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

  // El pie de cada página, el de la maqueta aprobada (prototipos/talento-rediseno). La frase dice
  // que Talento es parte de Coddvisor (marca/LEEME.md, regla 4), y «Coddvisor» lleva al sitio. Cada enlace tiene su nombre: Mi cuenta
  // usa el libro y la privacidad sin depender del orden. Los términos de Talento se suman cuando
  // existan (arquitectura/talento/propuestas/talento-terminos-privacidad-y-libro.md).
  pie: {
    frase: '{talento}, trabajo cerca de su casa. Una parte de {coddvisor}.',
    talento: 'Talento',
    paraNegocios: { texto: 'Para negocios', href: '#/entrar/empresa' },
    privacidad: { texto: 'Privacidad', href: 'https://www.coddvisor.com/privacidad/' },
    libro: { texto: 'Libro de reclamaciones', href: 'https://www.coddvisor.com/libro-de-reclamaciones/', icono: 'libro' },
    sitio: { texto: 'El sitio de Coddvisor', corto: 'Coddvisor', href: '#/sitio' },
  },

  // Una página que no existe: una dirección que no está en el servidor (404.html, que arma
  // empaquetar.py) o una ruta que no está dentro de Talento. No culpa a la persona: lo más
  // probable es un enlace que llegó cortado por WhatsApp o una letra de más. El diseño es el de
  // la maqueta (prototipos/talento-rediseno, la ruta #no-existe).
  noExiste: {
    titulo: 'Esta página no existe',
    texto: 'Puede que el enlace le haya llegado cortado o que a la dirección le sobre una letra. Los avisos siguen en su lugar.',
    verAvisos: 'Ver los avisos',
    nota: 'Si un negocio le mandó este enlace, pídale que se lo vuelva a enviar.',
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
    // Pedir foto del DNI, una selfie o la Clave SOL es el guion del robo de identidad (10-dic-2026).
    'foto de su dni', 'foto de tu dni', 'foto del dni', 'selfie', 'clave sol',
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
  // arquitectura/talento/propuestas/talento-valoracion.md). Preguntas cerradas sobre hechos; la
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
      // Con menos de 7 días no se dice «Sus 1 semanas»: se cuentan los días (paraLaPersonaDias, paraLaPersonaUnDia).
      { clave: 'fin_prueba', texto: 'Terminó en el periodo de prueba', paraLaPersona: 'Su trabajo en {negocio} terminó en el periodo de prueba. Sus {semanas} semanas en {oficio} quedan en su camino.',
        paraLaPersonaDias: 'Su trabajo en {negocio} terminó en el periodo de prueba. Sus {dias} días en {oficio} quedan en su camino.',
        paraLaPersonaUnDia: 'Su trabajo en {negocio} terminó en el periodo de prueba. Su día en {oficio} queda en su camino.' },
      { clave: 'renuncia', texto: 'La persona renunció' },
      { clave: 'otro', texto: 'Otro motivo' },
      // Primer día y semana (6-dic-2026). «no_empezo» solo antes de que la persona llegue, y no se ve en su
      // perfil. «acordado_distinto» solo lo elige la persona.
      { clave: 'no_empezo', texto: 'No llegó a empezar', paraLaPersona: 'El puesto en {negocio} no llegó a empezar. Esto no se ve en su perfil.', antesDeEmpezar: true, noSeVe: true },
      { clave: 'acordado_distinto', texto: 'Lo acordado cambió', soloPersona: true },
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
      espera: { titulo: 'Una persona espera su respuesta', texto: '{puesto}. Responda hasta el {fecha}.' },
      esperan: { titulo: '{n} personas esperan su respuesta', texto: '{puesto}. Responda hasta el {fecha}.' },
      escribio: { titulo: 'Una persona le escribió', texto: '{puesto}. Espera que le conteste.' },
      escribieron: { titulo: '{n} personas le escribieron', texto: '{puesto}. Esperan que les conteste.' },
      decidir: { titulo: 'Decida sobre {persona}', texto: 'Le dio ♥ para {puesto}. Cite, contrate o decida antes del {fecha}, o la postulación se cerrará.' },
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

  // Postular con criterio (arquitectura/talento/propuestas/talento-postular-con-criterio-y-sellos.md,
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
    // La entrevista que se cancela porque el negocio le respondió después de Me interesa (RF-TAL-12).
    citaCanceladaAlResponder: 'El negocio le respondió y la entrevista quedó cancelada. A usted no le cuenta.',
    otraOportunidad: 'Esta vez no, pero {empresa} quiere tenerle en cuenta para {puesto}. Si acepta, entra a su lista de reserva: cuando vuelva a publicar este puesto, le invita.',
    sinDecision: '{empresa} no llegó a decidir a tiempo sobre {puesto}. Cerramos la postulación para que no siga esperando. Gracias por su paciencia.',
    invitacionBase: 'Nos gustó su perfil. ¿Le interesa postular a este aviso?',
    alertaCanal: 'Ojo: esta conversación quiere pasar a otra aplicación o a un enlace. Hasta conocer el local y a la persona, siga por aquí. Si le piden plata o datos, no siga y repórtelo.',
    alertaEstafa: 'Ojo: un trabajo serio nunca le pide plata para postular o empezar. Si le piden pagar algo, repórtelo.',
  },
  // ---------- Su próximo paso, con pruebas (arquitectura/talento/propuestas/talento-su-proximo-paso.md, 5 y 6-dic-2026) ----------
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
      respondioTodas: 'Respondió a las {y} personas que postularon en {mes}.',
      respondioParte: 'Respondió a {x} de las {y} personas que postularon en {mes}.',
      respondeAl: 'Responde al {porcentaje}% de las postulaciones.',
      respondeAlDias: 'Responde al {porcentaje}% de las postulaciones, en {dias} en promedio.',
      sinCifra: 'Todavía no hay suficientes postulaciones para medirlo.',
      // 3. Lo que se lleva a casa
      // 4. Cómo trata a su gente
      datosPlanilla: 'Datos de su planilla en Coddvisor. El negocio no los puede editar.',
      // 5. Su día aquí
      // 6. Qué le piden (nunca «Le falta»: lo que ya tiene y el paso que sigue)
      // Si todavía no marcó ninguno, «Ya tiene 0 de 2» suena a lo que falta: se dice solo el paso.
      sinRequisitos: 'Este aviso no pide requisitos.',
      sinExperiencia: 'No hace falta experiencia: le enseñan.',
      yaLoTengo: 'Ya lo tengo',
      anotado: 'Anotado en su perfil.',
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
      // Cuando no se sabe el nombre del negocio.
      negocioGenerico: 'el negocio',
      cierres: {
        descartado: 'Esta vez no quedó en {negocio}',
        reserva: '★ Le tienen en cuenta',
        retirada: 'Usted la retiró',
        cerrada: 'El aviso se cerró',
        aviso_vencido: 'Terminó su plazo',
        sin_decision: '{negocio} no decidió a tiempo',
      },
      quedo: 'Usted quedó en {negocio}',
      estaVezNo: 'Esta vez no quedó',
      promesaTitulo: 'Toda postulación recibe respuesta',
      promesa: 'Si el negocio no responde a tiempo, se lo decimos y esa postulación no cuenta en su contra.',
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
      queSigue: 'Coordine lo que falte por aquí, en la conversación.',
      // Lo que se suma para «Lo que quedamos» (Primer día y semana, 6-dic-2026). Se llena solo desde el aviso y la libreta.
      tituloCorregir: 'Corregir el primer día de {persona}',
      explicaCorregir: 'Le llega a {persona} para que lo revise y confirme de nuevo.',
      direccion: 'Dónde',
      referencia: 'Referencia',
      horarioSemana: 'Su horario esta semana',
      horarioSemanaAyuda: 'Por ejemplo: de lunes a sábado, de 4:00 a 12:00.',
      sueldo: 'Sueldo',
      primerPago: 'Fecha del primer pago',
      acompana: '¿Quién le muestra cómo se trabaja la primera semana?',
      acompanaAyuda: 'Puede quedar vacío.',
      horarioDeLaJornada: '{jornada}, desde las {hora}',
    },
    // Mi camino: hacia dónde va la persona. Nunca sellos de persona: solo lo que confirmaron otros y sus hechos.
    camino: {
      ojo: 'Mi camino',
      hoy: 'Hoy',
      pocos: 'Todavía hay pocos casos para decirlo con datos.',
      sinHoy: 'Cuando cuente dónde trabajó antes, o trabaje por Talento, aquí verá hacia dónde puede ir.',
      sinHoyEnlace: 'Contar dónde trabajé',
      acerca: 'Lo que le acerca',
      cursosNota: 'De un catálogo revisado. Ningún negocio se los cobra.',
      probo: 'Lo que ya probó',
      trabajaAhora: 'Trabaja en {negocio} desde el {fecha}.',
      empieza: 'Empieza en {negocio} el {fecha}.',
      semanas: '{semanas} semanas en {oficio}, en {negocio}.',
      dias: '{dias} días en {oficio}, en {negocio}.',
      unDia: 'Un día en {oficio}, en {negocio}.',
      entrevistas: 'Entrevistas en Talento',
      soloUsted: 'Solo usted y los negocios a los que postula lo ven.',
      datos: 'Son suyos. Usted decide quién los ve.',
    },
    // ---------- Primer día y semana, Entrega 1 (arquitectura/talento/propuestas/talento-primer-dia-y-semana.md, 6-dic-2026) ----------
    // «El acuerdo de los dos»: lo acordado por escrito, la víspera, la mañana y la llegada, con reemplazo a
    // la mano. La llegada la marca el negocio; la persona tiene voz: marca «Ya llegué», y si el negocio no
    // responde en criterio.cita.horasParaDisputar, vale como llegó. Avisar tarde reusa las reglas de la cita
    // (horasParaCancelarSinCosto, emergenciasSinCosto, asistencia.pesoCancelarTarde). Solo la campana: sin
    // WhatsApp ni SMS. Son constantes de producto con nombre; los plazos de ley están en leyDelTrabajo.
    primeraSemana: {
      horasAntesVispera: 15,           // la víspera sale 15 horas antes del inicio...
      horasAntesManana: 2,             // ...y la mañana, 2 horas antes
      ventanaDeMensajes: { desde: '06:00', hasta: '21:00' }, // fuera de esto se adelanta al último momento permitido
      minutosDeGracia: 30,             // desde la hora más esto, la campana del negocio pregunta «¿Llegó?»
      minutosLlegoTarde: 10,           // una llegada marcada después de esto es «Llegó más tarde» (no cuenta como no llegar)
      minutosNoLlegoTarde: 120,        // desde la hora más esto se puede ofrecer el puesto a otra persona
      horasParaCorregirAcuerdo: 48,
      diasDeSeguimiento: [1, 3, 7],    // la Entrega 1 hace solo el día 1
      reemplazosSugeridos: 3,
      minimoPersonasSinNombre: 3,      // un «no es como hablamos» sin nombre cuenta en el sello desde 3 personas
      diasProteccionTrasAviso: 7,      // un cierre en prueba dentro de estos días tras un aviso con nombre queda en el espejo del negocio
      diasAvisoTresMeses: 7,           // Entrega 2: solo a la persona
      diasSinMarcaValeLlego: 30,       // si nadie marca nada, a los 30 días vale como llegó (talento-postular-con-criterio-y-sellos.md)
      contarPrimerDiaFuera: false,     // hasta la revisión legal (Ley 29733), el primer día no entra en la cifra que ven otros negocios
      diasHastaReemplazo: 1,           // el reemplazo empieza mañana, con el mismo primer día escrito
      // Listas cerradas: sin texto libre, sin salud ni sindicato. «sello» marca lo que, dicho sin nombre, cuenta
      // para el sello «Sueldo y horario cumplidos» desde minimoPersonasSinNombre personas.
      motivosNoCalza: [
        { clave: 'horario', texto: 'El horario', enFrase: 'el horario no es', sello: true },
        { clave: 'sueldo', texto: 'El sueldo', enFrase: 'el sueldo no es', sello: true },
        { clave: 'tareas', texto: 'Las tareas', enFrase: 'las tareas no son' },
        { clave: 'lugar_u_hora', texto: 'El lugar o la hora', enFrase: 'el lugar o la hora no es' },
      ],
      motivosNoPodreIr: [
        { clave: 'imprevisto', texto: 'Tengo un imprevisto' },
        { clave: 'otra_fecha', texto: 'Necesito otra fecha' },
        { clave: 'otro_trabajo', texto: 'Acepté otro trabajo' },
        { clave: 'prefiero_no_decirlo', texto: 'Prefiero no decirlo' },
      ],
      // Entrega 2: los motivos propios de la persona al irse en la primera semana.
      motivosDeCierreDeLaPersona: [
        { clave: 'no_acordado', texto: 'No era lo acordado' },
        { clave: 'otro_trabajo', texto: 'Encontré otro trabajo' },
        { clave: 'no_me_acomodo', texto: 'No me acomodó' },
        { clave: 'personal', texto: 'Un asunto personal' },
        { clave: 'prefiero_no_decirlo', texto: 'Prefiero no decirlo' },
      ],
      // El día 1, a la persona. «sueldoUHorario» marca lo que cuenta para el sello «Sueldo y horario cumplidos».
      respuestasDia1: [
        { clave: 'si', texto: 'Sí' },
        { clave: 'horario', texto: 'Cambió el horario', enFrase: 'cambió el horario', sueldoUHorario: true },
        { clave: 'sueldo', texto: 'Cambió el sueldo', enFrase: 'cambió el sueldo', sueldoUHorario: true },
        { clave: 'tareas', texto: 'Cambiaron las tareas', enFrase: 'cambiaron las tareas' },
      ],
      // El panel de prueba: los momentos del reloj, respecto del primer día del caso.
      momentos: [
        { clave: 'vispera', texto: 'Víspera, 18:00', diaAntes: 1, hora: '18:00' },
        { clave: 'manana', texto: 'La mañana, 07:00', diaAntes: 0, hora: '07:00' },
        { clave: 'inicio', texto: 'Hora de inicio' },
        { clave: 'gracia', texto: '30 minutos después' },
        { clave: 'tarde', texto: 'Tarde: ya se puede ofrecer el puesto' },
      ],
      casos: [
        { clave: 'q14', texto: 'q14: lo acordado, sin confirmar' },
        { clave: 'q15', texto: 'q15: la víspera, sin confirmar' },
        { clave: 'q16', texto: 'q16: marcó que llegó y el negocio confirma' },
        { clave: 'q17', texto: 'q17: no llegó y no avisó, con reemplazo' },
        { clave: 'q18', texto: 'q18: avisó con 2 días' },
        { clave: 'q19', texto: 'q19: no la recibieron' },
        { clave: 'q20', texto: 'q20: marcó que llegó y el negocio no responde' },
      ],
      textos: {
        // Lo que quedamos (al contratar, persona)
        acuerdoTitulo: 'Lo que quedamos con {negocio}',
        acuerdoDia: 'Su primer día es el {dia} a las {hora}, en {direccion}.',
        acuerdoDiaReferencia: 'Su primer día es el {dia} a las {hora}, en {direccion} ({referencia}).',
        acuerdoPregunte: 'Pregunte por {quien}.',
        acuerdoLleve: 'Lleve {llevar}.',
        acuerdoHorario: 'Su horario esta semana: {horarioSemana}.',
        acuerdoSueldo: 'Sueldo: {sueldo}, {comoPaga}.',
        acuerdoSueldoSolo: 'Sueldo: {sueldo}.',
        acuerdoPrimerPago: 'Su primer pago es el {primerPago}.',
        asiQuedamos: 'Así quedamos',
        noCalza: 'Algo no es como hablamos',
        noCalzaPregunta: '¿Qué no es como hablaron?',
        conNombre: 'Enviarlo con mi nombre, para que {negocio} lo corrija',
        sinNombre: 'Sin mi nombre',
        sinNombreExplica: 'Sin su nombre, {negocio} no lo ve. Si es el sueldo o el horario, cuenta para su sello cuando varias personas dicen lo mismo.',
        sinNombreSello: 'Sin su nombre, solo cuenta para el sello de {negocio} cuando varias personas dicen lo mismo.',
        sinNombreSolo: 'Sin su nombre, lo anotamos y {negocio} no lo ve.',
        enviar: 'Enviar',
        cancelar: 'Cancelar',
        acuerdoConfirmado: 'Usted confirmó lo que quedaron.',
        acuerdoEnviado: 'Se lo enviamos a {negocio}. Puede corregirlo hasta el {plazo}, antes de que empiece.',
        anotadoSinNombre: 'Lo anotamos sin su nombre. Cuenta para el sello de {negocio} solo cuando varias personas dicen lo mismo.',
        anotadoSinNombreSolo: 'Lo anotamos sin su nombre. {negocio} no lo ve.',
        acuerdoCorregido: '{negocio} corrigió lo que quedaron. Revíselo y confirme.',
        msjCorregido: '{negocio} cambió el primer día: {fecha}, a las {hora}. Revíselo y confirme.',
        // Lo que quedamos, como lo lee el negocio
        acuerdoNegocioDia: 'El primer día de {persona} es el {dia} a las {hora}, en {direccion}.',
        acuerdoNegocioDiaReferencia: 'El primer día de {persona} es el {dia} a las {hora}, en {direccion} ({referencia}).',
        acuerdoNegocioPregunte: 'Preguntará por {quien}.',
        acuerdoNegocioLleve: 'Llevará {llevar}.',
        acuerdoNegocioHorario: 'Horario de esta semana: {horarioSemana}.',
        acuerdoNegocioPrimerPago: 'Primer pago: {primerPago}.',
        cancelarPrimerDia: 'Ya no va a empezar',
        alNegocioNoCalza: '{persona} dice que {motivo} como hablaron. Corríjalo aquí antes del {fecha}.',
        alNegocioConfirmoAcuerdo: '{persona} confirmó lo que quedaron.',
        alNegocioEsperaAcuerdo: '{persona} todavía no confirma lo que quedaron.',
        corregir: 'Corregir lo acordado',
        // Víspera
        vispera: 'Mañana es su primer día en {negocio}, a las {hora}. Pregunte por {quien}. ¿Va?',
        confirmoQueVoy: 'Confirmo que voy',
        noPodreIr: 'No podré ir',
        yaConfirmo: 'Confirmó que va. {negocio} ya lo sabe.',
        alNegocioConfirmoVa: '{persona} confirmó que viene mañana a las {hora}.',
        alNegocioConfirmoVaHoy: '{persona} confirmó que viene hoy a las {hora}.',
        alNegocioConfirmoVaEl: '{persona} confirmó que va a su primer día, el {fecha} a las {hora}.',
        alNegocioSinConfirmar: '{persona} aún no confirma. Si lo necesita, {n} personas que usted guardó pueden empezar pronto.',
        alNegocioSinConfirmarUna: '{persona} aún no confirma. Si lo necesita, una persona que usted guardó puede empezar pronto.',
        alNegocioSinConfirmarNadie: '{persona} aún no confirma.',
        verQuienes: 'Ver quiénes',
        soloSiNoLlega: 'Podrá ofrecerle el puesto si {persona} no llega.',
        // La mañana
        manana: 'Hoy a las {hora} en {direccion}. Pregunte por {quien}.',
        mananaLleve: 'Lleve {llevar}.',
        acompana: 'Le va a mostrar cómo se trabaja esta semana: {acompana}.',
        // Llegada
        yaLlegue: 'Ya llegué',
        desdeLaHora: 'Desde las {hora} podrá marcar que llegó.',
        marcoPersona: 'Marcó que llegó a las {hora}. Si {negocio} no responde antes del {plazo}, queda como que llegó.',
        alNegocioMarco: '{persona} marcó que llegó el {fecha} a las {hora}. ¿Lo confirma?',
        msjAnotoLlego: '{negocio} anotó que llegó a su primer día.',
        msjAnotoNoLlego: '{negocio} anotó que no llegó a su primer día.',
        noEmpezo: 'El puesto no llegó a empezar.',
        preguntaLlego: '¿Llegó {persona}?',
        llegoSi: 'Sí, llegó',
        llegoTarde: 'Llegó más tarde',
        llegoNo: 'No llegó',
        cumplido: 'Primer día cumplido.',
        cumplidoTarde: 'Primer día cumplido. Llegó más tarde.',
        porSilencio: '{negocio} no respondió a tiempo: quedó como que llegó.',
        porSilencioNegocio: 'No respondió a tiempo: quedó como que {persona} llegó.',
        porPlazo: 'Nadie lo marcó en {dias} días: quedó como que llegó.',
        alta: 'Dé de alta a {persona} en planilla hoy.',
        darDeAlta: 'Dar de alta',
        altaHecha: 'Anotó el alta de {persona} en planilla.',
        // «No podré ir» (persona). {k}: los avisos sin costo que le quedan este año.
        noPodreTitulo: '¿Por qué no podrá ir?',
        noPodreNota: 'Elija una opción. {negocio} solo ve que usted avisó.',
        avisoConTiempo: 'Gracias por avisar con tiempo. No le cuenta. {negocio} puede proponerle otro día.',
        avisoEmergencia: 'Gracias por avisar. Esta vez no le cuenta: le quedan {k} avisos sin costo este año.',
        avisoTarde: 'Gracias por avisar. Cuenta como media vez que no fue, y se borra yendo a su próxima cita.',
        proponerFecha: 'Proponer otra fecha',
        dejarPuesto: 'Dejar el puesto',
        fechaPropuestaPersona: 'Propuso empezar el {fecha}. {negocio} le responde por aquí.',
        alNegocioNoPodra: '{persona} avisó que no podrá ir. Puede proponerle otro día u ofrecer el puesto a quien usted guardó.',
        proponerDia: 'Proponer otro día',
        fechaPropuesta: '{persona} propone empezar el {fecha}.',
        aceptarFecha: 'Aceptar esa fecha',
        fechaNueva: '¿Qué día empieza?',
        fechaPasada: 'Elija un día de mañana en adelante.',
        // No llegó
        noLlegoPersona: '{negocio} anotó que hoy no llegó. Si sí fue, toque «Yo sí fui» o «Llegué y no me recibieron» antes del {plazo}. Si fue un imprevisto, escríbale y quede en otro día. Esto se borra yendo a su próxima cita. Sus otras postulaciones siguen abiertas.',
        yoSiFui: 'Yo sí fui',
        distinto: 'Usted y {negocio} lo anotaron distinto.',
        distintoNota: 'No cuenta como falta en su cifra. Coddvisor no decide quién tiene razón.',
        alNegocioDistinto: '{persona} dice que sí llegó. Quedan las dos versiones: Coddvisor no decide quién tiene razón.',
        alNegocioNoLlego: 'Lo anotamos. Estas personas que usted guardó pueden empezar pronto:',
        sinReemplazos: 'Lo anotamos. Todavía no tiene personas guardadas para este puesto.',
        ofrecer: 'Ofrecerle el puesto',
        ofrecerDesde: 'Podrá ofrecer el puesto desde las {hora}: a veces la persona llega con retraso.',
        volverAPublicar: 'Volver a publicar',
        ofrecido: 'Le ofreció el puesto a {persona}. Empezaría el {fecha}, con el mismo primer día. Espera su respuesta.',
        ofertaAceptada: '{persona} aceptó el puesto. Empieza el {fecha}.',
        ofertaDeclinada: '{persona} no aceptó esta vez. Puede ofrecerlo a otra persona.',
        ofertaVencida: '{persona} no respondió a tiempo. Puede ofrecerlo a otra persona.',
        ofrecidoAOtra: '{negocio} ofreció el puesto a otra persona.',
        // La oferta, como la lee quien la recibe: acepta con un toque.
        ofertaTitulo: '{negocio} le ofrece el puesto',
        ofertaCuerpo: 'Es el puesto de {puesto}. Empezaría el {dia} a las {hora}. Pregunte por {quien}.',
        ofertaHasta: 'Puede responder hasta el {plazo}.',
        ofertaAcepto: 'Acepto el puesto',
        ofertaNo: 'Esta vez no',
        ofertaAceptadaPersona: 'Aceptó el puesto. Abajo está lo que quedaron.',
        ofertaDeclinadaPersona: 'Le avisamos que esta vez no. No le cuenta en contra.',
        msjOferta: '{negocio} le ofrece el puesto de {puesto}. Empezaría el {fecha} a las {hora}. Puede aceptarlo con un toque.',
        msjOfertaAceptada: '{persona} aceptó el puesto. Empieza el {fecha}.',
        origenes: { estrella: '★ Para la próxima', reserva: 'Su lista de reserva', migente: 'Mi gente de temporada' },
        // Caso inverso
        noRecibidaPersona: 'Lo anotamos. A usted no le cuenta. Le mostramos otros avisos de {oficio} cerca.',
        // Sin otros avisos del mismo oficio que mostrar, no se promete mostrarlos. El aviso flotante no sabe si los hay.
        noRecibidaSinAvisos: 'Lo anotamos. A usted no le cuenta. Puede buscar otros avisos de {oficio} en Avisos.',
        alNegocioNoRecibida: '{persona} dice que llegó y no le recibieron. Puede responder hasta el {plazo}. Cuenta para su sello «Cumple sus citas».',
        recibimosSi: 'Sí, le recibimos',
        alNegocioRecibioDistinto: 'Respondió que sí le recibió. Quedan las dos versiones: Coddvisor no decide quién tiene razón.',
        distintoRecibida: '{negocio} respondió que sí le recibió. Quedan las dos versiones: Coddvisor no decide quién tiene razón.',
        msjRecibimos: '{negocio} respondió que sí le recibió.',
        rotuloSeguimiento: 'Cómo fue su primer día',
        // El día 1 (persona). Por defecto va con su nombre; puede elegir «Sin mi nombre».
        dia1Pregunta: '¿Le recibieron como se acordó?',
        dia1ConNombre: '¿Se lo enviamos a {negocio} con su nombre, para que lo corrija?',
        dia1Envie: 'Sí, envíelo',
        dia1Gracias: 'Gracias. Lo anotamos.',
        dia1Enviado: 'Se lo enviamos a {negocio} con su nombre.',
        alNegocioCambio: '{persona} dice que {cambio}. Hable con {persona} para corregirlo.',
        // El espejo del negocio
        espejoCierres: 'Cerró {k} periodos de prueba poco después de que la persona avisara un cambio.',
        espejoCierresUno: 'Cerró un periodo de prueba poco después de que la persona avisara un cambio.',
        // La cifra propia de la persona (solo ella y el negocio que la contrató la ven)
        primerosDias: 'Sus primeros días',
        primerDiaCumplido: '{negocio}: llegó el {fecha}.',
        primerDiaNoLlego: '{negocio}: anotó que no llegó el {fecha}.',
        primerDiaDistinto: 'Usted y {negocio} lo anotaron distinto el {fecha}. No cuenta como falta.',
        primerDiaAvisoTarde: '{negocio}: avisó tarde que no podía ir. Cuenta como media vez.',
        cifraPropia: 'Contando entrevistas y primeros días, fue a {x} de sus últimas {n} citas.',
        soloUstedYNegocio: 'Solo usted y el negocio que le contrató ven su primer día. Los demás negocios ven solo sus entrevistas.',
      },
      // La campana: lo que es para hacer va primero. Sin enlaces en el correo (regla del 30-nov-2026).
      campana: {
        acuerdo: { titulo: 'Lo que quedamos con {empresa}', texto: 'Revise su primer día y confirme que así quedaron.' },
        corregido: { titulo: '{empresa} corrigió lo que quedaron', texto: 'Revíselo y confirme.' },
        vispera: { titulo: 'Mañana empieza en {empresa}', texto: '{vispera}' },
        manana: { titulo: 'Hoy es su primer día', texto: '{manana}' },
        noLlego: { titulo: '{empresa} anotó que no llegó', texto: 'Si sí fue, puede decirlo hasta el {fecha}.' },
        noCalza: { titulo: '{persona} dice que algo no es como hablaron', texto: 'Corríjalo antes del {fecha}.' },
        confirmoAcuerdo: { titulo: '{persona} confirmó lo que quedaron', texto: 'Su primer día es el {fecha}.' },
        sinConfirmar: { titulo: '{persona} aún no confirma', texto: '{cuando}' },
        sinConfirmarManana: 'El primer día de {persona} es mañana a las {hora}.',
        sinConfirmarHoy: 'El primer día de {persona} es hoy a las {hora}.',
        guardadasVarias: 'Tiene {n} personas guardadas por si lo necesita.',
        guardadasUna: 'Tiene una persona guardada por si la necesita.',
        oferta: { titulo: '{empresa} le ofrece el puesto', texto: 'Puede responder hasta el {fecha}.' },
        ofertaAceptada: { titulo: '{persona} aceptó el puesto', texto: 'Empieza el {fecha}.' },
        ofertaDeclinada: { titulo: '{persona} no aceptó el puesto', texto: 'Puede ofrecerlo a otra persona.' },
        confirmoVa: { titulo: '{persona} confirmó que viene', texto: 'Llega a las {hora}.' },
        noPodra: { titulo: '{persona} avisó que no podrá ir', texto: 'Puede proponerle otro día u ofrecer el puesto.' },
        llego: { titulo: '¿Llegó {persona}?', texto: 'Su primer día era hoy a las {hora}.' },
        marco: { titulo: '{persona} marcó que llegó', texto: 'Marcó las {hora}. ¿Lo confirma?' },
        alta: { titulo: 'Dé de alta a {persona} hoy', texto: 'Su primer día ya se cumplió.' },
        noRecibida: { titulo: '{persona} dice que no le recibieron', texto: 'Puede responder hasta el {fecha}.' },
        cambio: { titulo: '{persona} dice que algo cambió', texto: 'Lo dijo con su nombre para que lo corrija.' },
      },
    },
  },

  // El marco de cada página, el de la maqueta aprobada: la cabecera de una fila, la barra de abajo
  // del celular y el menú de la cuenta. «Avisos» son las publicaciones; lo que cambió en sus
  // postulaciones son «novedades» (la campana). La barra lleva nombres cortos y cuatro entradas como
  // máximo: «Postulaciones» mide 82 px y un quinto de un celular de 360 px da 72. Por eso «Mi perfil»
  // va solo en el menú de la cuenta (la maqueta lo tenía en los dos lugares). El negocio tiene la barra
  // de la maqueta desde la etapa 3a, sin «Mi gente» (llega en la etapa 4) ni «Más»: lo demás está en el
  // menú de la cuenta, como en el lado de quien busca trabajo.
  // El panel del equipo de Coddvisor (decidido por la fundadora el 10-dic-2026; la ronda R13). Las personas y
  // el tráfico son inventados; las demás cifras salen de los datos de ejemplo. En el producto, el tráfico sale
  // de un contador propio en la base de Talento (por día y por página, sin cookies ni direcciones). Desde la
  // ronda R44 (30-dic-2026), quien administra invita, cambia y quita a las personas desde el mismo panel.
  equipoCoddvisor: {
    // Quiénes están en el equipo (R44, RF-TAL-52), por la última vez que entraron; «hace» es en días. Los correos son
    // inventados. situacion: activo o sin_acceso. fijo: su lugar lo cambia solo un administrador del repositorio.
    personas: [
      { id: 'lucia', nombre: 'Lucía Paredes', correo: 'lucia.paredes.ejemplo@gmail.com', rol: 'administrador', situacion: 'activo', ultima: { hace: 0, hora: '9:12' }, desde: { hace: 21, hora: '11:40' }, invito: 'patricia' },
      { id: 'ines', nombre: 'Inés Caro', correo: 'ines.caro.ejemplo@gmail.com', rol: 'revisor', situacion: 'activo', ultima: { hace: 0, hora: '8:47' }, desde: { hace: 0, hora: '8:45' }, invito: 'lucia' },
      { id: 'patricia', nombre: 'Patricia Luna', correo: 'patricia.luna.ejemplo@gmail.com', rol: 'administrador', situacion: 'activo', fijo: true, ultima: { hace: 1, hora: '19:05' }, desde: { hace: 24, hora: '10:00' } },
      { id: 'diego', nombre: 'Diego Salas', correo: 'diego.salas.ejemplo@gmail.com', rol: 'revisor', situacion: 'activo', ultima: { hace: 1, hora: '18:20' }, desde: { hace: 18, hora: '16:10' }, invito: 'lucia' },
      { id: 'marta', nombre: 'Marta Ríos', correo: 'marta.rios.ejemplo@gmail.com', rol: 'lector', situacion: 'activo', ultima: { hace: 3, hora: '12:31' }, desde: { hace: 15, hora: '9:25' }, invito: 'lucia' },
      { id: 'tomas', nombre: 'Tomás Arce', correo: 'tomas.arce.ejemplo@gmail.com', rol: 'revisor', situacion: 'sin_acceso', ultima: { hace: 6, hora: '17:55' }, desde: { hace: 17, hora: '15:02' }, invito: 'patricia' },
      { id: 'nadia', nombre: 'Nadia Flores', correo: 'nadia.flores.ejemplo@gmail.com', rol: 'lector', situacion: 'activo', ultima: { hace: 8, hora: '10:14' }, desde: { hace: 14, hora: '18:33' }, invito: 'patricia' },
      { id: 'julio', nombre: 'Julio Peña', correo: 'julio.pena.ejemplo@gmail.com', rol: 'revisor', situacion: 'activo', ultima: { hace: 9, hora: '8:20' }, desde: { hace: 13, hora: '13:47' }, invito: 'lucia' },
    ],
    // Las invitaciones sin aceptar, de la que vence primero a la última. correoEstado: en_camino, enviado o no_salio.
    invitaciones: [
      { id: 'valeria', nombre: 'Valeria Cruz', correo: 'valeria.cruz.ejemplo@gmail.com', rol: 'lector', invito: 'patricia', hecha: { hace: 7, hora: '18:30' }, vence: { hace: 0, hora: '18:30' }, correoEstado: 'enviado' },
      { id: 'camila', nombre: 'Camila Soto', correo: 'camila.soto.ejemplo@gmail.com', rol: 'revisor', invito: 'lucia', hecha: { hace: 3, hora: '10:20' }, vence: { hace: -4, hora: '10:20' }, correoEstado: 'enviado' },
      { id: 'oscar', nombre: 'Óscar Medina', correo: 'oscar.medina.ejemplo@gmail.com', rol: 'administrador', invito: 'patricia', hecha: { hace: 1, hora: '19:01' }, vence: { hace: -6, hora: '19:01' }, correoEstado: 'no_salio' },
      { id: 'hugo', nombre: 'Hugo Ramos', correo: 'hugo.ramos.ejemplo@gmail.com', rol: 'revisor', invito: 'lucia', hecha: { hace: 0, hora: '9:15' }, vence: { hace: -7, hora: '9:15' }, correoEstado: 'en_camino' },
    ],
    // El historial, del cambio más nuevo al más viejo. Una invitación que venció, se canceló o se cerró no dice a quién.
    // La última fila muestra lo que queda a los 2 años: qué pasó y cuándo, sin nombres.
    cambios: [
      { que: 'invito', quien: 'lucia', a: 'hugo', rol: 'revisor', cuando: { hace: 0, hora: '9:15' } },
      { que: 'acepto', quien: 'ines', cuando: { hace: 0, hora: '8:45' } },
      { que: 'invito', quien: 'patricia', a: 'oscar', rol: 'administrador', cuando: { hace: 1, hora: '19:01' } },
      { que: 'cancelo', quien: 'patricia', cuando: { hace: 2, hora: '16:22' } },
      { que: 'invito', quien: 'lucia', a: 'ines', rol: 'revisor', cuando: { hace: 2, hora: '15:10' } },
      { que: 'nombre', quien: 'lucia', antes: 'Diego Sala', despues: 'Diego Salas', cuando: { hace: 3, hora: '11:08' } },
      { que: 'reenvio', quien: 'lucia', a: 'camila', cuando: { hace: 3, hora: '10:20' } },
      { que: 'quito', quien: 'patricia', a: 'tomas', cuando: { hace: 5, hora: '9:30' } },
      { que: 'rol', quien: 'lucia', a: 'diego', antes: 'lector', despues: 'revisor', cuando: { hace: 11, hora: '15:44' } },
      { que: 'invito', quien: null, a: null, rol: 'revisor', cuando: { hace: 760, hora: '12:05' } },
    ],
    // En Talento son datos: cuántos días vale una invitación y cuántas filas trae cada lista (10, 10 y 20). Aquí las
    // listas son más cortas, para que «Ver más» se vea con estos ejemplos.
    invitar: { dias: 7 },
    filas: { personas: 6, invitaciones: 3, cambios: 5 },
    cuentaDeAfuera: 'lucia.ejemplo@gmail.com', // con la que entra quien abre una invitación que es para otro correo
    // Qué ve cada rol, y a cuál del panel del sitio se parece, para quien viene de allá. En la web, el del Revisor nombra
    // solo lo que ya existe (los avisos, los reportes y los mensajes); aquí también Negocios y las Fichas RUC.
    roles: {
      lector: { nombre: 'Solo cifras', ve: ['cifras'], texto: 'Ve las cifras de Talento, sin nombres de personas ni de negocios.', enElSitio: 'Como «Integrante» en el panel del sitio.' },
      revisor: { nombre: 'Revisor', ve: ['cifras', 'negocios', 'cola'], texto: 'Ve las cifras y revisa los negocios, las Fichas RUC y la cola.', enElSitio: 'Como «Líder» en el panel del sitio.' },
      administrador: { nombre: 'Administrador', ve: ['cifras', 'negocios', 'cola', 'quienes'], texto: 'Hace lo mismo que un revisor. Además, suma y quita a personas del equipo y decide los reclamos de un RUC.', enElSitio: 'Como «Administrador» en el panel del sitio.' },
    },
    // Los textos de «Equipo de Coddvisor» y de la invitación: los mismos del catálogo de la web (R44).
    panel: {
      titulo: 'Equipo de Coddvisor',
      bajada: 'Quién puede entrar a este panel y qué puede hacer.',
      apagado: 'Invitar, cambiar un rol y devolver un acceso todavía no se pueden hacer desde aquí. Corregir un nombre y quitar un acceso, sí.',
      rol_todavia_no: 'Cambiar su rol todavía no se puede hacer desde aquí.',
      devolver_todavia_no: 'Devolverle el acceso todavía no se puede hacer desde aquí.',
      personas: 'Personas',
      rol: 'Rol',
      acceso: 'Acceso',
      ultima_vez: 'Última vez',
      entro: 'Entró: {cuando}',
      solo_usted: 'Por ahora solo está usted. Invite a alguien para que le ayude a revisar los avisos.',
      sin_acceso: 'Sin acceso',
      nombre: 'Nombre',
      nombre_ayuda: 'Con este nombre saldrá en el panel.',
      nombre_mal: 'Escriba solo el nombre, sin signos como @, : o /.',
      nombre_falta: 'Escriba el nombre de la persona.',
      revisar: 'Revisar la invitación',
      revise: 'Revise antes de enviar',
      hoy_sin_correo: 'Hoy no salen correos. Al terminar verá el enlace, para que se lo mande usted.',
      le_llegara_a: 'Le llegará a',
      correo_de_google: 'Correo de Google de la persona',
      correo_ayuda: 'Uno que use solo esa persona, no uno compartido: cada decisión queda con un nombre.',
      solo_con_google: 'Se entra solo con Google. Si este correo no abre una cuenta de Google, o no está escrito igual, la persona no podrá aceptar.',
      corregir: 'Corregir',
      codigo: 'Su código de la app',
      codigo_ayuda: 'Los seis números que usted ve ahora en su celular. Cada código sirve una sola vez.',
      codigo_corto: 'Escriba los seis números que muestra su app.',
      enviar: 'Enviar la invitación',
      lista: 'La invitación está lista',
      correo_en_camino: 'Va un correo en camino a {correo}. Si no le llega en unos minutos, mándele este enlace.',
      correo_no_salio: 'El correo no salió. La invitación vale igual: mándele usted este enlace.',
      una_sola_vez: 'Cópielo ahora: no se vuelve a mostrar. Si lo pierde, envíe la invitación otra vez.',
      para: 'Para',
      vale_hasta: 'Vale hasta',
      vale_hasta_una_vez: '{cuando}, una sola vez',
      ya_invitada: '{nombre} ya tiene una invitación sin aceptar, como {rol}.',
      ya_es: '{nombre} ya es del equipo, como {rol}.',
      tiene_invitacion: 'Ya tiene una invitación',
      es_del_equipo: 'Ya es del equipo',
      estuvo: 'Ya estuvo en el equipo',
      es_su_correo: 'Ese correo es el suyo. Usted ya es del equipo.',
      enviarla_otra_vez: 'Enviarla otra vez',
      enviar_otra_vez: 'Enviar otra vez',
      enlace_nuevo: 'Sale un correo con un enlace nuevo. El anterior deja de servir.',
      enlace_nuevo_sin_correo: 'Hoy no salen correos. Verá un enlace nuevo, para que se lo mande usted. El anterior deja de servir.',
      correo_no_salio_todavia: 'El correo no salió. Envíe la invitación otra vez y mándele el enlace por WhatsApp.',
      su_correo: 'Correo',
      quien_invito: 'Quién invitó',
      quien_y_cuando: '{quien}. {cuando}',
      como_va_el_correo: 'Cómo va el correo',
      mas_invitaciones: 'Ver más invitaciones',
      al_cancelar: 'Si la cancela, el enlace deja de servir y de aquí se borran el nombre y el correo de esta persona.',
      invitacion_cancelada: 'La invitación ya no vale, aunque el correo haya llegado.',
      acepto_antes: '{nombre} aceptó hace un momento, así que la invitación no se canceló. Así quedó.',
      corregir_su_nombre: 'Corregir su nombre',
      corregir_mi_nombre: 'Corregir mi nombre',
      corregir_nombre_de: 'Corregir el nombre de {nombre}',
      nombre_nuevo_ayuda: 'Así se verá en el panel. El anterior queda en el historial.',
      volver: 'Volver',
      guardar_nombre: 'Guardar el nombre',
      nombre_guardado: 'Listo. El nombre quedó guardado.',
      mismo_rol: 'Ya tiene ese rol. Elija otro o vuelva.',
      rol_de: 'Cambiar el rol de {nombre}',
      al_cambiar_de_rol: 'Si ya no va a administrar, las invitaciones que envió y nadie aceptó dejan de valer.',
      rol_de_hoy: 'Hoy su rol es «{rol}». El cambio vale desde lo próximo que abra.',
      rol_guardado: 'Listo. El rol de {nombre} ahora es {rol}.',
      cambio_a_la_vez: 'Esta persona cambió hace un momento. Lo que usted eligió no se guardó. Así quedó.',
      ultima_vez_que_entro: 'Última vez que entró',
      en_el_equipo_desde: 'En el equipo desde',
      desde_e_invito: '{fecha}. Invitó {quien}',
      es_usted: 'Este es usted. Su rol y su acceso los cambia otra persona que administra.',
      es_usted_fijo: 'Este es usted, y su lugar en el equipo es fijo. Su rol y su acceso no se cambian desde aquí.',
      es_fijo: 'Su lugar en el equipo es fijo: así siempre queda alguien que administre. No se cambia desde aquí.',
      quitar: 'Quitarle el acceso',
      quitar_titulo: '¿Quitarle el acceso a {nombre}?',
      quitar_texto: 'Sale del panel en este momento, aunque lo tenga abierto. Su cuenta de Talento sigue igual y lo que hizo queda anotado.',
      al_quitar: 'Las invitaciones que envió y nadie aceptó dejan de valer.',
      quitar_sin_devolver: 'Devolvérselo todavía no se puede hacer desde aquí.',
      devolver_texto: 'Vuelve con el rol que tenía, «{rol}». No necesita otra invitación.',
      devolver_a: 'Devolverle el acceso a {nombre}',
      quitado: '{nombre} ya no tiene acceso.',
      historial: 'Historial de cambios',
      historial_nota: 'Los nombres se guardan {anos} años. Después queda qué pasó y cuándo.',
      historial_vacio: 'Todavía no hay ningún cambio. Aquí queda quién invitó, cambió o quitó a cada persona.',
      que_paso: 'Qué pasó',
      quien: 'Quién',
      cuando: 'Cuándo',
      ya_no_se_guarda: 'Ya no se guarda',
      una_persona: 'una persona',
      mas_cambios: 'Ver más cambios',
      'int.invitar': 'Invitar a alguien',
      'int.persona': 'Persona',
      'int.mas': 'Ver más personas',
      'int.situacion.activa': 'Con acceso',
      'int.invitaciones': 'Invitaciones sin aceptar',
      'int.cancelar_invitacion': 'Cancelar la invitación',
      'int.cerrar': 'Cerrar',
      'int.correo_falta': 'Escriba un correo, por ejemplo nombre@gmail.com.',
      'int.rol': 'Qué podrá hacer',
      'int.enlace': 'Enlace de la invitación',
      'int.copiar': 'Copiar el enlace',
      'int.copiado': 'Enlace copiado',
      'int.whatsapp': 'Enviar por WhatsApp',
      'int.otra_invitacion': 'Invitar a otra persona',
      'int.cambiar_rol': 'Cambiar su rol',
      'int.guardar_rol': 'Guardar el rol',
      'int.reactivar': 'Devolverle el acceso',
      'int.reactivado': 'Listo. {nombre} tiene acceso otra vez.',
      'ent.boton': 'Continuar con Google',
      'eq.segundo_paso_texto': 'Escriba el código de seis números de su app de códigos. Cambia solo: use el que vea ahora.',
      'eq.codigo': 'Código',
      'eq.anotar_titulo': 'Prepare su app de códigos',
      'eq.anotar_texto': 'Primero, abra su app de códigos (por ejemplo, Google Authenticator). Si está en este celular, toque «Abrir mi app de códigos». Después, si la clave no entró sola, copie la clave y péguela. Si la app está en otro equipo, escriba allí la clave. Por último, escriba aquí el código que le muestre.',
      'eq.abrir_app': 'Abrir mi app de códigos',
      'eq.copiar_clave': 'Copiar la clave',
      'eq.clave_copiada': 'Clave copiada',
      'eq.anotar': 'Preparar mi app de códigos',
      'eq.clave': 'Clave para la app',
      'eq.codigo_no_vale': 'Ese código no corresponde o ya se usó. Espere el siguiente y escríbalo.',
      'int.invitacion_vence': 'Vence el {fecha}',
      'int.invitacion_vence_hoy': 'Vence hoy a las {hora}',
      'id.sin_red': 'No hay internet. Revise su conexión y vuelva a intentarlo.',
      'id.en_espera': 'Su app de códigos es nueva. Por seguridad, podrá dar accesos desde el {fecha} a las {hora}. Lo demás lo puede hacer como siempre.',
      'id.rol': 'Su rol',
      'id.vence': 'Vale hasta',
      'id.aceptar': 'Aceptar la invitación',
      'id.estuvo': 'Esa persona ya estuvo en el equipo. No hace falta invitarla: devuélvale el acceso.',
      'id.tope': 'Ya salieron todas las invitaciones de un día, contando las que se enviaron otra vez. Podrá enviar otra desde el {fecha} a las {hora}.',
      'correo.enviado': 'Correo enviado',
      'correo.en_camino': 'El correo va en camino',
      'correo.no_salio': 'El correo no salió',
      'cambio.invito': 'Invitó a {nombre} como {rol}',
      'cambio.reenvio': 'Envió otra vez la invitación de {nombre}',
      'cambio.cancelo': 'Canceló una invitación',
      'cambio.acepto': 'Aceptó su invitación',
      'cambio.sin_efecto': 'Una invitación quedó sin efecto: ya no vale',
      'cambio.nombre': 'Cambió un nombre: de {antes} a {despues}',
      'cambio.rol': 'Cambió el rol de {nombre}: de {antes} a {despues}',
      'cambio.quito': 'Le quitó el acceso a {nombre}',
      'cambio.devolvio': 'Le devolvió el acceso a {nombre}',
      'cambio.otro': 'Hubo un cambio en el equipo',
      'inv.titulo': 'Le invitan al equipo de Coddvisor',
      'inv.entrar_texto': 'Entre con la cuenta de Google del correo que recibió la invitación. Después volverá aquí.',
      'inv.le_invita': 'Le invita',
      'inv.primero_su_app': 'Primero, prepare su app de códigos',
      'inv.por_que_su_app': 'Es una segunda llave: un código que cambia solo en su celular. Lo muestra una app gratuita.',
      'inv.en_su_celular': 'Use su propio celular, no el de quien le ayuda.',
      'inv.lista': 'Ya es del equipo, {nombre}',
      'inv.puede_revisar': 'Ya puede entrar al panel y revisar los avisos.',
      'inv.puede_ver_cifras': 'Ya puede ver las cifras de Talento.',
      'inv.ir_a_las_cifras': 'Ver las cifras',
      'inv.ir_a_revisar': 'Ir a revisar los avisos',
      'inv.otra.titulo': 'Esta invitación es para otro correo',
      'inv.otra.entro_con': 'Entró con {correo}. Entre con la cuenta de Google del correo que recibió la invitación.',
      'inv.vencida.titulo': 'Esta invitación venció',
      'inv.vencida.texto': 'Pida otra a la persona que le invitó.',
      'inv.cancelada.titulo': 'Esta invitación se canceló',
      'inv.cancelada.texto': 'Ya no sirve para entrar. Si cree que es un error, hable con la persona que le invitó.',
      'inv.sin_efecto.titulo': 'Esta invitación ya no vale',
      'inv.sin_efecto.texto': 'Pida otra a quien administra el equipo de Coddvisor.',
      'inv.usada.titulo': 'Esta invitación ya se usó',
      'inv.usada.texto': 'Si la aceptó usted, entre al panel con la misma cuenta de Google. Si no fue usted, avísele a la persona que le invitó.',
      'inv.usada.sin_acceso': 'La aceptó con esta cuenta, y hoy no tiene acceso al panel. Hable con quien administra el equipo.',
      'inv.anterior.titulo': 'Este enlace ya no sirve',
      'inv.anterior.texto': 'Quizás le enviaron la invitación otra vez: abra el correo más nuevo. Si no lo encuentra, pida otra a la persona que le invitó.',
    },
    // Las cifras se miran por día, semana o mes (aclarado el 10-dic-2026). Las visitas son de ejemplo: el prototipo
    // no cuenta visitas. Por hora el día; por día la semana y el mes, la última es hoy. «dias»: cuántos días mira el
    // período, para contar las postulaciones de los datos.
    periodos: [
      { clave: 'dia', texto: 'Día', dias: 1, grafico: 'Visitas por hora', hoy: 'La última barra es esta hora', bajada: 'Hoy',
        visitas: [4, 2, 1, 1, 0, 3, 9, 18, 26, 31, 28, 24, 22, 19, 21, 25, 27, 30, 34, 29, 22, 15, 4, 2] },
      { clave: 'semana', texto: 'Semana', dias: 7, grafico: 'Visitas por día', hoy: 'La última barra es hoy', bajada: 'Los últimos 7 días, hasta hoy',
        visitas: [438, 476, 512, 534, 498, 421, 396] },
      { clave: 'mes', texto: 'Mes', dias: 30, grafico: 'Visitas por día', hoy: 'La última barra es hoy', bajada: 'Los últimos 30 días, hasta hoy',
        visitas: [301, 322, 318, 355, 340, 298, 276, 344, 362, 371, 390, 365, 330, 312, 380, 398, 412, 405, 431, 398, 455, 501, 467, 389, 352, 438, 476, 512, 534, 396] },
    ],
    registroAnios: 2, // cuánto guarda lo anotado el nombre de quien leyó o decidió (aclarado el 10-dic-2026)
    paginas: [{ t: 'Avisos', n: 2310 }, { t: 'Un aviso', n: 1874 }, { t: 'Portada', n: 1250 }, { t: 'Para negocios', n: 402 }, { t: 'Publicar un aviso', n: 188 }],
    origenes: [{ t: 'WhatsApp', n: 2140 }, { t: 'Directo', n: 1720 }, { t: 'El cartel de la puerta', n: 860 }, { t: 'Buscadores', n: 610 }, { t: 'Facebook', n: 520 }],
    dispositivos: [{ t: 'Celular', n: 84 }, { t: 'Computadora', n: 14 }, { t: 'Tableta', n: 2 }],
    // La lista cerrada para no aceptar una Ficha RUC: el negocio lee el motivo tal cual.
    motivosFicha: [
      { clave: 'no_es_de_sunat', texto: 'El documento no es una Ficha RUC enviada desde SUNAT.' },
      { clave: 'no_se_lee', texto: 'No se puede leer el documento.' },
      { clave: 'vieja', texto: 'La Ficha es de hace más de {horas} horas.' },
    ],
    textos: {
      soloEquipo: 'Esta página es solo para el equipo de Coddvisor.',
      soloEquipoPrueba: 'Para verla, elija una persona del equipo en «Ver como», abajo.',
      sinRol: 'Esta parte no está en su rol.',
      sinAcceso: 'Esta persona ya no tiene acceso al panel.',
      sinAccesoComo: 'Se lo quitaron en «Equipo de Coddvisor». Para seguir, elija a otra persona en «Ver como», arriba.',
      traficoDeEjemplo: 'De ejemplo: el prototipo no cuenta visitas. En Talento las cuenta un contador propio, solo en la web real, por día y por tipo de página, sin cookies ni direcciones.',
      masVisto: 'Por tipo de página: nunca un aviso ni un negocio.',
      registro: 'Se anota lo que nombra a un negocio o a una persona; mirar las cifras, no. El nombre se guarda {anios} años; después la anotación sigue, sin quién.',
      plazoParejo: 'La firma de SUNAT se revisa sola. Aquí llega solo la Ficha que no se pudo revisar así. El plazo es el mismo para todos: no se alarga.',
      // Desde el 11-dic-2026 la Ficha RUC es opcional (RNF-SEG-07): el panel no habla de plazos.
      revisaSola: 'La firma de SUNAT se revisa sola. Aquí llega solo la Ficha que no se pudo revisar así.',
      fichaOpcional: 'La Ficha RUC de SUNAT es opcional: da su insignia, y un cargo de apoyo que la envía queda verificado sin la llamada. No hay plazo ni avisos pausados.',
      fichasPorRevisar: 'Fichas que llegaron y esperan al equipo.',
      colaVacia: 'La cola está al día.',
      colaComo: 'Para ver un caso: entre como un negocio y envíe una Ficha que no se revisa sola, o como un negocio sin RUC y pida la revisión.',
      loHaceElEquipo: 'Lo resuelve una persona del equipo de Coddvisor. Para probarlo, elija al equipo en «Ver como», abajo.',
      fichaEnRevision: 'Llegó reenviada y su firma no se pudo revisar sola: una persona de Coddvisor la revisa, normalmente en el día. Mientras tanto, sus avisos siguen.',
      fichaNoAceptada: 'No aceptamos la Ficha que envió: {motivo} Envíela otra vez desde SUNAT, con los pasos de arriba.',
    },
  },
  marco: {
    inicio: 'Coddvisor Talento, inicio',
    // La misma frase de la web (talento.marco.linea_privada, en el catálogo de textos).
    lineaPrivada: 'Servicio privado de Coddvisor. No es del Estado.',
    menuPrincipal: 'Menú principal',
    barra: 'Secciones',
    cuenta: 'Su cuenta',
    entrar: { texto: 'Entrar', href: '#/entrar/postulante' },
    publicar: { texto: 'Publicar', href: '#/empresa/publicar' },
    salir: 'Salir',
    visita: {
      cabecera: [
        { texto: 'Avisos', href: '#/' },
        { texto: 'Para negocios', href: '#/entrar/empresa' },
      ],
      barra: [
        { texto: 'Avisos', href: '#/', icono: 'buscar' },
        { texto: 'Negocios', href: '#/entrar/empresa', icono: 'tienda' },
        { texto: 'Entrar', href: '#/entrar/postulante', icono: 'usuario' },
      ],
    },
    postulante: {
      cabecera: [
        { texto: 'Avisos', href: '#/' },
        { texto: 'Mis postulaciones', href: '#/mis-postulaciones' },
        { texto: 'Mi camino', href: '#/mi-camino' },
        { texto: 'Guardados', href: '#/guardados' },
      ],
      barra: [
        { texto: 'Avisos', href: '#/', icono: 'buscar' },
        { texto: 'Postulaciones', href: '#/mis-postulaciones', icono: 'enviar' },
        { texto: 'Mi camino', href: '#/mi-camino', icono: 'camino' },
        { texto: 'Guardados', href: '#/guardados', icono: 'corazon' },
      ],
      cuenta: [
        { texto: 'Mi perfil', href: '#/perfil', icono: 'usuario' },
        { texto: 'Mi cuenta', href: '#/configuracion', icono: 'ajustes' },
      ],
    },
    // El equipo de Coddvisor: cada enlace dice qué parte del rol pide.
    equipo: {
      cabecera: [
        { texto: 'Cifras', href: '#/equipo', parte: 'cifras' },
        { texto: 'Negocios', href: '#/equipo/negocios', parte: 'negocios' },
        { texto: 'La cola', href: '#/equipo/cola', parte: 'cola' },
        { texto: 'Equipo de Coddvisor', href: '#/equipo/personas', parte: 'quienes' },
      ],
      barra: [
        { texto: 'Cifras', href: '#/equipo', icono: 'grafico', parte: 'cifras' },
        { texto: 'Negocios', href: '#/equipo/negocios', icono: 'escudo', parte: 'negocios' },
        { texto: 'La cola', href: '#/equipo/cola', icono: 'bandeja', parte: 'cola' },
        { texto: 'Equipo de Coddvisor', href: '#/equipo/personas', icono: 'usuarios', parte: 'quienes' },
      ],
      cuenta: [],
    },
    empresa: {
      cabecera: [
        { texto: 'Inicio', href: '#/empresa' },
        { texto: 'Mis avisos', href: '#/empresa/avisos' },
        { texto: 'Postulantes', href: '#/empresa/postulantes' },
        { texto: 'Planes', href: '#/empresa/planes' },
      ],
      barra: [
        { texto: 'Inicio', href: '#/empresa', icono: 'casa' },
        { texto: 'Avisos', href: '#/empresa/avisos', icono: 'maletin' },
        { texto: 'Postulantes', href: '#/empresa/postulantes', icono: 'bandeja' },
      ],
      cuenta: [
        { texto: 'Mi negocio', href: '#/empresa/datos', icono: 'tienda' },
        { texto: 'Equipo', href: '#/empresa/equipo', icono: 'usuarios' },
        { texto: 'Planes', href: '#/empresa/planes', icono: 'moneda' },
        { texto: 'Mi cuenta', href: '#/configuracion', icono: 'ajustes' },
      ],
    },
  },
  novedades: {
    titulo: 'Novedades',
    bajada: 'Lo que cambió y lo que le toca hacer.',
    paraHacer: 'Por hacer',
    loDemas: 'Lo que cambió',
    alDia: 'Todo al día',
    nadaMas: 'Nada más por ahora.',
    nadaPendiente: 'No tiene nada pendiente ni novedades de los últimos {dias} días.',
    sinLeer: 'sin leer',
    comoAvisamos: 'Elija si también le avisamos por correo en {enlace}.',
    miCuenta: 'Mi cuenta',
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
    // Los atajos de arriba de la lista: cada uno pone en un filtro un valor. «Cerca de mi casa» pide un perfil con su distrito.
    atajos: [
      { clave: 'cerca', texto: 'Cerca de mi casa', icono: 'pin', filtro: 'cerca', valor: 10, conPerfil: true },
      { clave: 'sinexp', texto: 'Sin experiencia', icono: 'check', filtro: 'exp', valor: 'sin' },
      { clave: 'medio', texto: 'Medio tiempo', icono: 'reloj', filtro: 'jornadas', valor: 'Medio tiempo' },
      { clave: 'dia', texto: 'Pago por día', icono: 'moneda', filtro: 'periodos', valor: 'dia' },
    ],
    ordenar: 'Ordenar por', recientes: 'Más recientes',
    cuantos: '{n} avisos', cuantosUno: '1 aviso', para: ' para «{q}»', en: ' en {lugar}',
    vacio: 'No hay avisos con esos filtros.', vacioAyuda: 'Quite un filtro o busque en todo el país.',
  },

  // Lo que se le descuenta por ley. Es un parámetro legal con fecha, como sueldoMinimo (en el sistema real,
  // nucleo.parametro_legal). Las tasas son hipótesis que confirma un contador antes de salir (skill dinero-y-leyes).
  descuentosDeLey: {
    revisado: '6 de diciembre de 2026',
    pension: [
      { clave: 'onp', texto: 'Descuento de pensión (ONP)', corto: 'ONP', tasa: 0.13, norma: 'DL 19990' },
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
