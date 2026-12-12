// Lo que el verificador necesita saber y no puede leer de la base.
// Cambiar algo aquí es cambiar una regla: va con su explicación en
// arquitectura/bases/02-base-de-datos.md y lo aprueba un administrador.

export const configuracion = {
  // Qué puede hacer cada rol de la aplicación según la clase de la tabla.
  // Nadie tiene DELETE ni TRUNCATE: en Coddvisor la aplicación no borra. Las
  // huellas vencidas las borra solo una migración de olvido (olvidar, abajo).
  // custodia: datos de un cliente que la aplicación solo lee y que escribe una
  // sola puerta (la membresía y sus roles). Por clase nadie escribe en ella.
  // comun: datos de todos, que no son de ningún negocio (la comunidad). La
  // aplicación solo los lee; los escriben las puertas firmadas de su módulo
  // (cambio de BD-05 del 27-nov-2026, etapa 1 de la comunidad).
  permisos: {
    coddvisor_app: {
      raiz: ['SELECT'],
      negocio: ['SELECT', 'INSERT', 'UPDATE'],
      libro: ['SELECT'],
      custodia: ['SELECT'],
      catalogo: ['SELECT'],
      control: [],
      comun: ['SELECT'],
    },
    coddvisor_libros: {
      raiz: ['SELECT'],
      negocio: ['SELECT'],
      libro: ['SELECT', 'INSERT'],
      custodia: ['SELECT'],
      catalogo: ['SELECT'],
      control: [],
      // Los libros son de los negocios: lo de la comunidad no les hace falta.
      comun: [],
    },
    // El portero no trabaja por clase: por clase no tiene nada. Lo suyo es la
    // lista cerrada de abajo.
    coddvisor_portero: { raiz: [], negocio: [], libro: [], custodia: [], catalogo: [], control: [], comun: [] },
    // El dueño de las puertas de identidad, igual: por clase nada, y su lista
    // cerrada abajo (cambio de BD-05 del 26-nov-2026, tramo 2a de identidad).
    coddvisor_identidad: { raiz: [], negocio: [], libro: [], custodia: [], catalogo: [], control: [], comun: [] },
    // El dueño de las puertas de la comunidad: por clase nada, y su lista cerrada
    // abajo (cambio de BD-05 del 27-nov-2026, etapa 1 de la comunidad).
    coddvisor_comunidad: { raiz: [], negocio: [], libro: [], custodia: [], catalogo: [], control: [], comun: [] },
  },

  // BD-16. Las únicas tablas que viven afuera de los negocios (clase control).
  // Cualquier otra tabla de control es una falta: entra a esta lista con su
  // porqué y lo aprueba un administrador (propuesta de identidad, decisión 14).
  tablasDeControl: [
    'control.acceso',
    'control.cuenta',
    'portero.llave',
    // No guarda filas: el portero la traba al abrir un negocio para saber que ya
    // abrió uno aunque se borre la tabla del contexto. Va afuera porque no es de
    // ningún negocio (tramo 2b de identidad, auditoría de seguridad).
    'portero.marca',
    // En qué celda vive cada negocio y con qué nombre se muestra al elegir a
    // cuál entrar, sin abrirlo (propuesta de identidad, decisión 14: «la lista
    // de en qué celda vive cada negocio»). Tramo 3 de identidad, parte 1.
    'control.negocio',
    // Las sesiones que la persona cerró al salir, que el servicio consulta en
    // cada pedido (propuesta de identidad, decisión 5: «una lista de sesiones
    // cerradas»). Es de la cuenta, no de un negocio. Tramo 3 de identidad, parte 2.
    'control.sesion_cerrada',
    // Los permisos de alta que anota el botón «Abra su negocio» y que lee el
    // gancho de Supabase Auth antes de crear una cuenta con Google (propuesta de
    // identidad, decisión 8 bis). Son de una persona que todavía no tiene cuenta
    // ni negocio. Barrera de altas, 26-nov-2026.
    'control.alta_permitida',
    // Las migraciones que el migrador aplicó a la base, con su huella (decisión
    // D24: las migraciones solo desde la revisión automática). Es de la base
    // entera, no de un negocio. Camino de las migraciones, 26-nov-2026.
    'control.migracion_aplicada',
    // Lo usado de cada cupo compartido (intentos fallidos, permisos de alta),
    // por la huella de su clave y por ventana de tiempo: la IP, el correo o la
    // sesión que se cuentan todavía no tienen negocio, o no se sabe de cuál son.
    // Va en la base porque es lo único que ven todas las copias de la función
    // (plan de despliegue, paso 22; decisión 8 bis). Cupos compartidos, 27-nov-2026.
    'control.cupo_usado',
    // Lo reservado de la comunidad (etapa 2, comunidad-etapa-2.md, sección 5). Son
    // de control porque la aplicación no las debe leer, y van afuera porque son de
    // la comunidad, no de un negocio. Ninguna apunta a lo que lee la aplicación (BD-03).
    // Una fila por cuenta que participa: el número al azar de sus marcas y cuántas
    // veces pidió que la olviden. Toda puerta que escribe por la cuenta la traba primero.
    'comunidad.participante',
    // Lo publicado sin firma: quién lo escribió, la huella de su llave, su caso y,
    // mientras espera su tanda, su texto. Si la aplicación lo leyera, un error o un
    // ataque al servicio sabría quién escribió.
    'comunidad.sin_firma',
    // Quién marcó «Me sirvió» en qué, por su número al azar, y cuántas marcas tiene
    // cada persona en cada hilo. Lo que cada persona marca dice qué problemas tiene
    // su negocio: la aplicación ve los totales, no las marcas.
    'comunidad.marca',
    'comunidad.marca_en_hilo',
    // El texto de lo que salió de circulación, guardado donde la aplicación no lo
    // lee: deja de verse y queda por si una autoridad lo pide (revisión de la #117).
    'comunidad.texto_retirado',
    // Lo reservado de cada perfil (la cuenta, el nombre, el rol, el negocio y sus
    // horas) y cuántos comparten cada descripción. Si la aplicación los leyera,
    // por xmin y por las horas uniría cada perfil con su descripción entera, la
    // que el mínimo de perfiles esconde (decisión g de la etapa 2, sección 21).
    'comunidad.perfil_reservado',
    'comunidad.conteo_reservado',
    // Lo que carga el equipo (cuarta solicitud de la etapa 2). Cada texto que el
    // equipo escribió para lo de ejemplo: si fuera común, un texto que sale de
    // circulación seguiría a la vista en sus ediciones, que no se borran. Y de cada
    // pregunta del sitio, el último cambio copiado y si el sitio la quitó: así una
    // lista vieja no pisa una corrección ni trae lo que el sitio archivó.
    'comunidad.edicion',
    'comunidad.copia_de_guia',
    // Cuándo corre la copia de las guías (quinta solicitud): de cada país, quién la
    // tomó y hasta qué marca ya se copió todo. La aplicación no la lee: la toma y
    // la termina por sus puertas.
    'comunidad.copia_de_las_guias',
    // Seguir y los avisos (etapa 3, comunidad-etapa-3.md, secciones 5, 6 y 11;
    // cambio de BD-16 aprobado con la propuesta el 29-nov-2026). Lo que sigue cada
    // persona, por el número de sus marcas: dice qué le preocupa de su negocio,
    // como sus marcas. Si la aplicación lo leyera, sabría quién sigue a quién.
    'comunidad.seguimiento',
    // Hasta dónde vio la autora lo suyo sin firma: une esa publicación con quien
    // la mira con su llave.
    'comunidad.visto_sin_firma',
    // Las pruebas del consentimiento del correo y cada correo del día, por el
    // número del correo de la persona: dicen qué días tuvo novedades y llevan a
    // su dirección.
    'comunidad.consentimiento_de_correo',
    'comunidad.correo_del_dia',
    // El armado de cada país y día, y lo que es del envío por cada servicio de
    // correo: ordenan el armado y las tomas, y la aplicación no tiene nada que
    // hacer con ellas.
    'comunidad.corrida_del_correo',
    'comunidad.envio_de_correo',
  ],

  // BD-16. La segunda lista de afuera: las tablas de clase comun, que son de
  // todos y no de un negocio (la comunidad). Toda tabla común figura aquí y vive
  // en su esquema; una que no figure es una falta. Entra con su porqué y lo
  // aprueba el fundador (comunidad-etapa-1.md, «Lo que la clase comun exige»).
  tablasComunes: [
    // Cada perfil, sin nada de quién es: su id, para que lo publicado lo cite con
    // clave foránea. Lo de la persona vive en comunidad.perfil_reservado.
    'comunidad.perfil',
    // Vacía desde la decisión g: los conteos viven en comunidad.conteo_reservado.
    // Queda porque una tabla registrada no se borra (BD-01).
    'comunidad.conteo_descripcion',
    // Las publicaciones y las respuestas, en un árbol por hilo. Son de quien las
    // escribe y se muestran a todos (etapa 2, comunidad-etapa-2.md, sección 5).
    'comunidad.aporte',
    // La respuesta que resolvió cada pregunta, elegida por quien preguntó.
    'comunidad.respuesta_elegida',
    // Las proyecciones que se leen al mostrar: lo que ordenan las tres vistas, y a
    // cuántas personas les sirvió cada aporte. Las rehace comunidad.reconstruir_hilos.
    'comunidad.hilo',
    'comunidad.conteo_de_aporte',
    // Lo que carga el equipo (etapa 2, cuarta solicitud): las guías de donde sale
    // cada respuesta de ejemplo, en orden y con su fecha. Se muestran a todos
    // («Sale de») y solo se anexan (decisión de la fundadora del 29-nov-2026).
    'comunidad.fuente',
  ],
  esquemaDeLoComun: 'comunidad',

  // BD-03. Lo único del plano de control que una tabla común puede citar con una
  // clave foránea: la cuenta de la persona. Así la comunidad no llega a las
  // llaves, al índice de accesos ni a la lista de negocios.
  controlQueCitaLoComun: ['control.cuenta'],

  // Lista cerrada, tabla por tabla, para un rol que no trabaja por clase. Si
  // un rol está aquí, esta lista manda: una tabla que no figura no le da nada.
  permisosPorTabla: {
    // Lee la llave para verificar firmas y, desde el tramo 2b de identidad, la
    // membresía, sus roles y sus permisos para comprobar quién entra. Solo lee, y
    // solo lo del negocio que acaba de abrir: la seguridad por fila vale para él
    // (cambio de BD-05 del 26-nov-2026, tramo 2b de identidad).
    coddvisor_portero: {
      'portero.llave': ['SELECT'],
      // Solo para trabarla en modo access share, que pide SELECT y nada más.
      'portero.marca': ['SELECT'],
      'identidad.membresia': ['SELECT'],
      'identidad.asignacion': ['SELECT'],
      'identidad.rol': ['SELECT'],
      'identidad.permiso_de_rol': ['SELECT'],
    },
    // Lo justo para sus puertas: registrar cuentas, fundar un negocio (la raíz
    // y sus membresías), escribir membresías y asignaciones, y copiar el estado
    // al índice. Lee los roles y sus permisos para comprobar el de quien actúa.
    // Desde el 26-nov-2026 (abrir un negocio, decisión 10 de identidad) crea y
    // lee también la primera empresa y el primer local de un negocio que abre, y
    // lee el país y sus regímenes. Nunca los edita. Ninguna otra tabla de negocio.
    coddvisor_identidad: {
      'nucleo.tenant': ['SELECT', 'INSERT'],
      'nucleo.empresa': ['SELECT', 'INSERT'],
      'nucleo.establecimiento': ['SELECT', 'INSERT'],
      'nucleo.pais': ['SELECT'],
      'nucleo.regimen_tributario': ['SELECT'],
      // Desde el 28-nov-2026 también la actualiza, solo para anotar que tiene su
      // app de códigos (identidad.anotar_segundo_paso). Un disparador
      // (identidad.revisar_cambio_de_cuenta) no le deja cambiar nada más de la
      // cuenta ni quitar esa anotación: el permiso se da por tabla. Desde el
      // 29-nov-2026 también anota la versión del aviso de privacidad
      // (identidad.anotar_aviso_de_privacidad), una sola vez y solo en la
      // transacción que creó la cuenta: lo cuida el mismo disparador.
      'control.cuenta': ['SELECT', 'INSERT', 'UPDATE'],
      'control.acceso': ['SELECT', 'INSERT', 'UPDATE'],
      // Fundar copia el nombre y la celda; listar los negocios los lee (tramo 3).
      'control.negocio': ['SELECT', 'INSERT'],
      // Salir anota la sesión; cada pedido la lee. Solo se anexa (tramo 3, parte 2).
      'control.sesion_cerrada': ['SELECT', 'INSERT'],
      'identidad.membresia': ['SELECT', 'INSERT', 'UPDATE'],
      'identidad.asignacion': ['SELECT', 'INSERT', 'UPDATE'],
      'identidad.rol': ['SELECT'],
      'identidad.permiso_de_rol': ['SELECT'],
      // Si el permiso es grave (identidad.permiso.es_grave), para identidad.exigir_permiso (28-nov-2026).
      'identidad.permiso': ['SELECT'],
      // El registro de entradas: solo anexa, por su puerta (tramo 2b).
      'identidad.entrada': ['SELECT', 'INSERT'],
      // El botón «Abra su negocio» anota un permiso de alta y el gancho de
      // Supabase Auth lo lee. Solo se anexa (barrera de altas, decisión 8 bis).
      'control.alta_permitida': ['SELECT', 'INSERT'],
      // Los cupos compartidos: la puerta lee los topes y suma lo usado en la
      // fila de cada ventana (cupos compartidos, 27-nov-2026).
      'identidad.tope_de_cupo': ['SELECT'],
      'control.cupo_usado': ['SELECT', 'INSERT', 'UPDATE'],
    },
    // Lo justo para las puertas de la comunidad: escribir el perfil y su
    // proyección, y leer los catálogos con que se cuenta (el rubro amplio, los
    // escalones y los ajustes). Ninguna tabla de un negocio y nada del plano de
    // control: de una cuenta solo sabe si está activa, por identidad.cuenta_activa
    // (cambio de BD-05 del 27-nov-2026, etapa 1 de la comunidad).
    coddvisor_comunidad: {
      // Desde la decisión g (cambio de BD-05 del 28-nov-2026): la fila común del
      // perfil nace y no se actualiza; la proyección vieja ya no se escribe; lo
      // reservado del perfil y sus conteos sí. Lee el país y los roles para
      // comprobar los códigos de un perfil, que antes comprobaban sus claves foráneas.
      'comunidad.perfil': ['SELECT', 'INSERT'],
      'comunidad.conteo_descripcion': ['SELECT'],
      'comunidad.perfil_reservado': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.conteo_reservado': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.rol': ['SELECT'],
      'nucleo.pais': ['SELECT'],
      'comunidad.rubro': ['SELECT'],
      'comunidad.escalon': ['SELECT'],
      'comunidad.ajuste': ['SELECT'],
      // Desde la etapa 2 (cambio de BD-05 del 28-nov-2026): escribe lo publicado,
      // sus proyecciones y lo reservado, y lee los espacios, las regiones y los
      // tamaños para comprobar lo que recibe, y la apertura de cada país.
      'comunidad.aporte': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.respuesta_elegida': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.hilo': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.conteo_de_aporte': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.participante': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.sin_firma': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.marca': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.marca_en_hilo': ['SELECT', 'INSERT', 'UPDATE'],
      // Solo se anexa: sacar de circulación guarda ahí el texto.
      'comunidad.texto_retirado': ['SELECT', 'INSERT'],
      'comunidad.espacio': ['SELECT'],
      'comunidad.region': ['SELECT'],
      'comunidad.tamano': ['SELECT'],
      'comunidad.apertura': ['SELECT'],
      'comunidad.busqueda_por_pais': ['SELECT'],
      // Lo que carga el equipo (cuarta solicitud de la etapa 2): lee el catálogo
      // de las guías y sus fechas para atar cada pregunta a su guía, y anexa las
      // ediciones y las fuentes, que nadie actualiza, y lleva la copia de cada
      // pregunta del sitio.
      'comunidad.guia': ['SELECT'],
      'comunidad.guia_verificada': ['SELECT'],
      'comunidad.edicion': ['SELECT', 'INSERT'],
      'comunidad.fuente': ['SELECT', 'INSERT'],
      'comunidad.copia_de_guia': ['SELECT', 'INSERT', 'UPDATE'],
      // Y la fila de cada país que dice cuándo corre la copia de las guías.
      'comunidad.copia_de_las_guias': ['SELECT', 'INSERT', 'UPDATE'],
      // Desde la etapa 3 (cambio de BD-05 aprobado con su propuesta, 29-nov-2026):
      // lo que sigue cada persona, lo visto de lo sin firma y el correo del día.
      // Las pruebas del consentimiento solo se anexan. Del plano de control fuera
      // de lo suyo sigue sin nada: de una cuenta, si está activa y, desde ahora,
      // su dirección, por identidad.correo_para_la_comunidad.
      'comunidad.seguimiento': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.visto_sin_firma': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.consentimiento_de_correo': ['SELECT', 'INSERT'],
      'comunidad.correo_del_dia': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.corrida_del_correo': ['SELECT', 'INSERT', 'UPDATE'],
      'comunidad.envio_de_correo': ['SELECT', 'INSERT', 'UPDATE'],
    },
  },

  // Quién puede ejecutar cada función que corre con los permisos de su dueño
  // (SECURITY DEFINER). Cada una es una puerta: se abre con nombre y apellido.
  puertas: {
    // Las puertas de la comunidad lo leen a través de los sellos y para comprobar
    // que no hay un negocio abierto (etapa 1 de la comunidad).
    'portero.contexto': ['coddvisor_app', 'coddvisor_libros', 'coddvisor_identidad', 'coddvisor_comunidad'],
    // Las formas del portero (tramo 2b de identidad). portero.abrir queda para
    // la caja sola; la persona entra por abrir_persona, que comprueba la membresía.
    'portero.abrir': ['coddvisor_app'],
    'portero.abrir_persona': ['coddvisor_app'],
    'portero.abrir_caja_con_vendedor': ['coddvisor_app'],
    // Solo sirve con una llave de uso «trabajos»: la del servicio no la firma.
    'portero.abrir_trabajo': ['coddvisor_app'],
    'portero.comprobar_firma': ['coddvisor_app'],
    'portero.comprobar_firma_de_trabajos': ['coddvisor_app'],
    // Las puertas de identidad abren ellas mismas, mientras escriben, el negocio
    // que fundan o cuya invitación se acepta, y le piden al portero que verifique
    // su firma.
    'portero.poner': ['coddvisor_identidad'],
    // Y lo vuelven a cerrar antes de terminar: nunca dejan un negocio abierto.
    'portero.quitar': ['coddvisor_identidad'],
    'portero.exigir_firma_de_identidad': ['coddvisor_identidad'],
    // El registro de entradas verifica con la llave del programa que anota: la de
    // los trabajos para las entradas automáticas, la del servicio para las demás.
    'portero.exigir_firma_de_identidad_con_llave': ['coddvisor_identidad'],
    // Las puertas de identidad: solo el servicio, cada una con su firma.
    'identidad.registrar_cuenta': ['coddvisor_app'],
    'identidad.leer_acceso': ['coddvisor_app'],
    'identidad.fundar_negocio': ['coddvisor_app'],
    'identidad.invitar': ['coddvisor_app'],
    'identidad.aceptar_invitacion': ['coddvisor_app'],
    'identidad.cambiar_estado': ['coddvisor_app'],
    'identidad.dar_asignacion': ['coddvisor_app'],
    'identidad.archivar_asignacion': ['coddvisor_app'],
    'identidad.registrar_entrada': ['coddvisor_app'],
    // Para entrar (tramo 3, parte 1): la cuenta de un pase y sus negocios.
    'identidad.leer_cuenta': ['coddvisor_app'],
    'identidad.listar_negocios': ['coddvisor_app'],
    // Salir de verdad (tramo 3, parte 2): anotar la sesión cerrada y leer la
    // cuenta con su sesión en cada pedido.
    'identidad.cerrar_sesion': ['coddvisor_app'],
    'identidad.leer_cuenta_de_sesion': ['coddvisor_app'],
    // Abrir un negocio con su primera empresa, su local y su rubro (26-nov-2026).
    'identidad.abrir_negocio': ['coddvisor_app'],
    // La barrera de altas (decisión 8 bis, 26-nov-2026): el servicio anota el
    // permiso, y el gancho lo ejecuta Supabase Auth con su propio rol, el único
    // de esta lista que no es de Coddvisor. Ese rol no recibe ninguna tabla.
    'identidad.permitir_alta': ['coddvisor_app'],
    // El mismo permiso, anotado por «Entrar a la comunidad», con su propia firma
    // (etapa 1 de la comunidad, 27-nov-2026).
    'identidad.permitir_alta_en_la_comunidad': ['coddvisor_app'],
    'ganchos.antes_de_crear_cuenta': ['supabase_auth_admin'],
    // Los cupos compartidos de intentos y de permisos de alta (27-nov-2026).
    'identidad.usar_cupos': ['coddvisor_app'],
    // El segundo paso para lo grave, fase 1 (28-nov-2026). El servicio anota que
    // la cuenta tiene su app; el portero pregunta solo eso de la cuenta; y las
    // puertas de identidad leen con qué nivel del pase se abrió el negocio.
    'identidad.anotar_segundo_paso': ['coddvisor_app'],
    // El aviso de privacidad del sistema (29-nov-2026): al crear la cuenta, el
    // servicio anota qué aviso se le mostró, en la misma transacción.
    'identidad.anotar_aviso_de_privacidad': ['coddvisor_app'],
    'identidad.cuenta_tiene_segundo_paso': ['coddvisor_portero'],
    'portero.nivel_del_pase': ['coddvisor_identidad'],
    // La única que anexa el rubro elegido. Es del rol de los libros y solo la
    // ejecuta la puerta que abre un negocio, dentro del negocio que abrió.
    'configuracion.anotar_rubro': ['coddvisor_identidad'],
    // Lo que la persona escribe al elegir un rubro que lo permite («Otro»): lo
    // anexa la única del libro, que solo ejecuta su puerta, y la puerta la llama
    // el servicio con su firma, después de abrir el negocio (28-nov-2026).
    'configuracion.anotar_detalle_del_rubro': ['coddvisor_identidad'],
    'identidad.detallar_rubro': ['coddvisor_app'],
    // La comunidad (etapa 1, 27-nov-2026). Sus puertas las ejecuta solo el
    // servicio, cada una con su firma, que verifica el portero solo para
    // propósitos «comunidad_». De una cuenta, la comunidad sabe solo si está activa.
    'portero.exigir_firma_de_comunidad': ['coddvisor_comunidad'],
    'identidad.cuenta_activa': ['coddvisor_comunidad'],
    'comunidad.crear_perfil': ['coddvisor_app'],
    'comunidad.cambiar_perfil': ['coddvisor_app'],
    'comunidad.archivar_perfil': ['coddvisor_app'],
    'comunidad.olvidar_perfil': ['coddvisor_app'],
    // La etapa 2 de la comunidad (28-nov-2026): publicar, responder, «Me sirvió»,
    // elegir, retirar, lo sin firma y su tanda, y el caso achicado. Solo el
    // servicio, cada una con su firma.
    'comunidad.publicar': ['coddvisor_app'],
    'comunidad.publicar_sin_firma': ['coddvisor_app'],
    'comunidad.responder': ['coddvisor_app'],
    'comunidad.responder_como_quien_pregunto': ['coddvisor_app'],
    'comunidad.marcar': ['coddvisor_app'],
    'comunidad.elegir': ['coddvisor_app'],
    'comunidad.elegir_sin_firma': ['coddvisor_app'],
    'comunidad.retirar': ['coddvisor_app'],
    'comunidad.retirar_sin_firma': ['coddvisor_app'],
    'comunidad.mis_sin_firma': ['coddvisor_app'],
    'comunidad.sacar_la_tanda': ['coddvisor_app'],
    'comunidad.caso_de': ['coddvisor_app'],
    // Cómo se presenta cada perfil, leído de lo reservado con la firma del servicio
    // (decisión g de la etapa 2).
    'comunidad.descripcion_de': ['coddvisor_app'],
    // El perfil vivo de la cuenta firmada, para «Mi perfil» y para firmar un cambio.
    'comunidad.perfil_de_la_cuenta': ['coddvisor_app'],
    // La copia de las preguntas de las guías (cuarta solicitud de la etapa 2):
    // copiar o poner al día una pregunta que el sitio publica, y quitar la que ya
    // no publica. Solo el servicio, cada una con su firma. La carga de las
    // preguntas de ejemplo no es una puerta: la ejecuta solo el rol de la
    // comunidad, que toma quien migra.
    'comunidad.recibir_de_guia': ['coddvisor_app'],
    'comunidad.quitar_de_guia': ['coddvisor_app'],
    'comunidad.tomar_la_copia_de_guias': ['coddvisor_app'],
    'comunidad.terminar_la_copia_de_guias': ['coddvisor_app'],
    'comunidad.tambien_de_guia': ['coddvisor_app'],
    // Una pregunta copiada cuyo cambio del sitio no entró espera fuera de
    // circulación, sin su texto, hasta que entre (revisión del aviso de
    // privacidad, #162). Solo el servicio, con su firma.
    'comunidad.apartar_de_guia': ['coddvisor_app'],
    // Seguir y los avisos (etapa 3, comunidad-etapa-3.md, sección 12). Solo el
    // servicio, cada una con su firma. Las de la llave (novedades_sin_firma y
    // ya_vi_lo_sin_firma) y las del correo del día van solas en su transacción.
    'comunidad.seguir': ['coddvisor_app'],
    'comunidad.ya_lo_vi': ['coddvisor_app'],
    'comunidad.mis_seguimientos': ['coddvisor_app'],
    'comunidad.lo_que_sigo': ['coddvisor_app'],
    'comunidad.mis_avisos': ['coddvisor_app'],
    'comunidad.novedades_sin_firma': ['coddvisor_app'],
    'comunidad.ya_vi_lo_sin_firma': ['coddvisor_app'],
    'comunidad.poner_correo': ['coddvisor_app'],
    // Cómo quedó la elección del correo, para «Avisos por correo».
    'comunidad.mi_correo': ['coddvisor_app'],
    'comunidad.apagar_correo_por_enlace': ['coddvisor_app'],
    'comunidad.armar_el_resumen': ['coddvisor_app'],
    'comunidad.tomar_correos': ['coddvisor_app'],
    'comunidad.anotar_correo': ['coddvisor_app'],
    'comunidad.casos_del_correo': ['coddvisor_app'],
    'comunidad.anotar_aviso': ['coddvisor_app'],
    // La dirección de una cuenta activa: solo para el rol de la comunidad, y la
    // llama solo comunidad.tomar_correos (correoDeLaComunidad, abajo).
    'identidad.correo_para_la_comunidad': ['coddvisor_comunidad'],
  },

  // BD-05. La dirección de correo de una persona y la comunidad (etapa 3,
  // comunidad-etapa-3.md, secciones 6 y 18). La comunidad no guarda ninguna
  // dirección: la da identidad, por una sola función, en el momento de mandar
  // los correos del día. Tres revisiones, con su prueba de la falta:
  //   - solo las funciones de soloDesde llaman a la función de identidad: otra
  //     puerta que la llamara le daría al servicio el correo de cualquier cuenta;
  //   - ninguna función del esquema arma SQL en texto (EXECUTE, o funciones de
  //     Postgres como query_to_xml que corren una consulta escrita en texto): así
  //     una llamada pasaría sin que la revisión de arriba la vea;
  //   - ninguna columna de texto del esquema habla de un correo por su nombre.
  // Una función nueva que la llame entra a soloDesde con su porqué, y lo aprueba
  // un administrador. Es una red: no ve una dirección guardada en una columna con
  // otro nombre, y eso lo mira quien revisa.
  correoDeLaComunidad: {
    funcion: 'identidad.correo_para_la_comunidad',
    soloDesde: ['comunidad.tomar_correos'],
    esquema: 'comunidad',
    // Con o sin la s del plural, en texto, listas de texto o JSON.
    palabrasDeUnCorreo: ['correo', 'e_?mail', 'mail'],
    // Lo que corre una consulta escrita en texto: la orden EXECUTE y las
    // funciones de Postgres que hacen lo mismo sin nombrarla.
    armanSqlEnTexto: ['execute', 'query_to_xml', 'query_to_xml_and_xmlschema', 'cursor_to_xml', 'table_to_xml',
      'table_to_xml_and_xmlschema', 'dblink', 'dblink_exec'],
  },

  // BD-05. Quién pregunta el permiso de quien actúa. Solo la entrada de abajo
  // llama a identidad.actor_tiene_permiso: además del permiso, exige los dos
  // pasos si es grave (identidad.permiso.es_grave). Una función que lo
  // preguntara por su cuenta, con los permisos de su dueño o sin ellos, se
  // saltaría lo grave sin que nada avise (decisión del fundador del 28-nov-2026,
  // fase 1). Hoy ninguna otra lo pregunta: las cuatro que lo hacían (invitar,
  // cambiar_estado, dar_asignacion y archivar_asignacion) son las que dan o
  // quitan roles y membresías, y pasaron a esta entrada. Ninguna vista lo
  // pregunta: una función que leyera la vista se saltaría lo grave sin nombrar
  // a actor_tiene_permiso (segunda revisión del 28-nov-2026).
  //
  // Tampoco se pregunta leyendo directo la tabla de donde sale el permiso: una
  // función que uniera identidad.asignacion con identidad.permiso_de_rol se
  // saltaría lo grave igual (revisión del 28-nov-2026). Ninguna función ni vista
  // nombra esa tabla, salvo estas, cada una con su porqué:
  //   - identidad.actor_tiene_permiso: es la que pregunta el permiso, y solo la
  //     llama identidad.exigir_permiso (la línea de arriba).
  //   - identidad.quedan_duenos: no pregunta por quien actúa, sino si al negocio
  //     le queda algún dueño después de un cambio. No da permiso para nada.
  //   - portero.abrir_persona: mira si un rol vigente del soporte le da
  //     identidad.soporte_puede_escribir, para dejarlo escribir o solo leer. El
  //     soporte entra siempre con aal2, así que no hay nada grave que saltarse.
  // Una función nueva que la lea entra a esta lista con su porqué, y lo aprueba
  // un administrador. Es una red: no ve un nombre armado con texto en un EXECUTE.
  preguntarElPermiso: {
    funcion: 'identidad.actor_tiene_permiso',
    soloDesde: ['identidad.exigir_permiso'],
    tabla: 'identidad.permiso_de_rol',
    leenLaTabla: ['identidad.actor_tiene_permiso', 'identidad.quedan_duenos', 'portero.abrir_persona'],
  },

  // Cómo entra el servicio a la base y de dónde sale el cliente activo.
  portero: {
    // Único rol que fija y lee el cliente activo. Nadie puede volverse él.
    rol: 'coddvisor_portero',
    // Roles con los que se conecta el servicio. Heredan de la aplicación, no
    // pueden cambiarse de rol y no son dueños de nada.
    entradas: ['coddvisor_entrada'],
    heredanDe: 'coddvisor_app',
    // De aquí leen las políticas y los sellos. El cuerpo de estas funciones es
    // el aislamiento: si cambia, cambia esta línea y lo aprueba un administrador.
    funciones: {
      'nucleo.tenant_actual': 'select (portero.contexto()).tenant_id',
      'nucleo.actor_actual': 'select (portero.contexto()).actor_id',
      'nucleo.dispositivo_actual': 'select (portero.contexto()).dispositivo_id',
    },
    // search_path de toda función que corre con los permisos de su dueño: el
    // esquema temporal va nombrado y al final, para que nada temporal se cuele.
    rutaDePuertas: 'search_path=pg_catalog, pg_temp',
  },

  // BD-04. La única política que admite una tabla de un cliente: la que pone
  // nucleo.preparar_tabla, para todos los roles y todas las órdenes, con este
  // filtro exacto tal como lo escribe Postgres (pg_get_expr). Cualquier otra
  // política, aunque nombre a nucleo.tenant_actual(), es una falta: basta una
  // permisiva como «nucleo.tenant_actual() is not null» para abrir todos los
  // negocios. Cambiar esto es cambiar la regla BD-04.
  aislamiento: {
    politica: 'aislamiento',
    filtroPorClase: {
      raiz: '(id = ( SELECT nucleo.tenant_actual() AS tenant_actual))',
      negocio: '(tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))',
      libro: '(tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))',
      custodia: '(tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))',
    },
  },

  // BD-18. La columna estado de toda tabla, como la pone nucleo.poner_estado:
  // text, obligatoria, empieza en activo y acepta solo estas palabras. Un libro
  // acepta solo activo. Una tabla con archivado_en no deja activa una fila
  // archivada. Las reglas van exactamente como las escribe Postgres
  // (pg_get_constraintdef). Cambiar esto es cambiar la regla BD-18.
  estadoDeLaFila: {
    columna: 'estado',
    valorPorDefecto: "'activo'::text",
    regla: "CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))",
    reglaDelLibro: "CHECK ((estado = 'activo'::text))",
    reglaDeLoArchivado: "CHECK (((archivado_en IS NULL) OR (estado <> 'activo'::text)))",
  },

  // Cómo se llama una columna según lo que guarda.
  nombres: {
    largoMaximo: 48,
    prefijosDeBooleano: ['es_', 'esta_', 'tiene_', 'permite_', 'requiere_', 'usa_', 'incluye_'],
    // Palabras en singular que terminan en "s".
    singularesConS: ['pais', 'mes', 'interes', 'analisis', 'crisis', 'dosis', 'bonus', 'estatus'],
  },

  // Columnas que casi siempre guardan datos de una persona. Si una tabla usa
  // uno de estos nombres, su comentario debe decir [personal] o [sensible],
  // o [no personal] cuando de verdad no lo es.
  nombresDeDatoPersonal: [
    'celular', 'telefono', 'correo', 'email', 'numero_documento', 'fecha_nacimiento',
    'direccion', 'domicilio', 'sueldo', 'remuneracion', 'nombres', 'apellidos',
    'apellido_paterno', 'apellido_materno', 'cuenta_bancaria', 'foto', 'firma',
  ],

  // Largo mínimo de un comentario para que explique algo.
  comentarioMinimo: 12,

  // Lenguajes admitidos para funciones.
  lenguajes: ['sql', 'plpgsql'],

  // Lo que puede hacer una migración que olvida a personas («-- olvidar:
  // motivo», BD-15, cambio del 11-dic-2026). Son listas cerradas: sumar algo
  // es cambiar la regla, con su porqué en 02-base-de-datos.md.
  olvidar: {
    // Las columnas [personal] que pueden quedar vacías al olvidar a quien las
    // dio. Una prueba exige que cada una esté marcada [personal].
    columnasQueSeVacian: [
      'nucleo.tenant.nombre', 'nucleo.empresa.nombre', 'nucleo.establecimiento.nombre', 'control.negocio.nombre',
      'control.cuenta.correo', 'control.cuenta.nombre', 'control.cuenta.proveedor_cuenta_id',
      'configuracion.detalle_del_rubro.texto',
    ],
    // Los libros donde se vacía una de esas columnas, con su candado apagado
    // mientras tanto (BD-10). Ni el registro de clases ni el de migraciones.
    librosQueSeVacian: ['configuracion.detalle_del_rubro'],
    candadoDelLibro: 'inmutable',
    // Cada fila es entera la huella de una persona, con vencimiento, y no
    // explica ningún número: se borran las vencidas (BD-18).
    tablasDeHuellas: ['control.cupo_usado', 'control.alta_permitida'],
    // Las cuentas de Supabase Auth y lo que guarda de ellas sin una clave que
    // borre en cascada. No son tablas de Coddvisor.
    tablasDeCuentasDelProveedor: ['auth.users', 'auth.audit_log_entries', 'auth.flow_state', 'auth.refresh_tokens'],
  },
};
