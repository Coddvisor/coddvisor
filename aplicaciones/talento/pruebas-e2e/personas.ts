// Las personas inventadas de la prueba de punta a punta. Ninguna cuenta es de
// verdad: el Google es el falso de las pruebas de identidad. El servidor de la
// prueba les da el alta permitida al arrancar.
// El puerto lo elige la configuración de Playwright (un puerto libre, o el de
// TALENTO_E2E_PUERTO) y llega por la variable a cada proceso de la prueba.
export const PUERTO = Number(process.env.TALENTO_E2E_PUERTO ?? 4319);
export const ORIGEN = `http://localhost:${PUERTO}`;

export const PERSONAS = {
  // R47: entrar con el correo y un código (entrar-con-correo.e2e.ts). Cada caso, su correo: hay que esperar
  // un minuto entre dos códigos al mismo.
  codigoNace: { correo: "nace-con-un-codigo@example.com", nombre: "Rosa Quispe" },
  codigoDelAviso: { correo: "viene-de-un-aviso@example.com", nombre: "Rosa Quispe" },
  codigoCambiaDeLado: { correo: "cambia-de-lado@example.com", nombre: "Rosa Quispe" },
  codigoVuelve: { correo: "vuelve-a-su-codigo@example.com", nombre: "Rosa Quispe" },
  codigoSeEquivoca: { correo: "se-equivoca-de-codigo@example.com", nombre: "Rosa Quispe" },
  codigoPideOtro: { correo: "pide-otro-codigo@example.com", nombre: "Rosa Quispe" },
  codigoEnFacebook: { correo: "entra-desde-facebook@example.com", nombre: "Rosa Quispe" },
  codigoInvitado: { correo: "invitado-con-codigo@example.com", nombre: "Ayudante de Prueba" },
  codigoDuenaQueInvita: {
    correo: "duena-que-invita-con-codigo@example.com",
    nombre: "Dueña de Prueba",
  },
  codigoYGoogle: { correo: "con-codigo-y-con-google@example.com", nombre: "Rosa Quispe" },
  codigoDelEquipo: { correo: "del-equipo-con-codigo@example.com", nombre: "Equipo de Prueba" },
  // R51: el Inicio del negocio (inicio-del-negocio.e2e.ts). Cada caso abre su negocio.
  duenaDelInicio: { correo: "duena-del-inicio@example.com", nombre: "Rosa de Prueba" },
  duenaDelInicioRevisada: {
    correo: "duena-del-inicio-revisada@example.com",
    nombre: "Rosa de Prueba",
  },
  duenaDelInicioConFrenos: {
    correo: "duena-del-inicio-con-frenos@example.com",
    nombre: "Rosa de Prueba",
  },
  quienSoloPublica: { correo: "quien-solo-publica@example.com", nombre: "Rosa de Prueba" },
  duenaDelInicioConLetraGrande: {
    correo: "duena-del-inicio-con-letra-grande@example.com",
    nombre: "Rosa de Prueba",
  },
  duenaDelInicioAlDia: { correo: "duena-del-inicio-al-dia@example.com", nombre: "Rosa de Prueba" },
  duenaDelInicioSinRed: {
    correo: "duena-del-inicio-sin-red@example.com",
    nombre: "Rosa de Prueba",
  },
  // EX-20: quien abre la portada con su cuenta demorada (portada-sin-esperar.e2e.ts).
  portadaSinEsperar: {
    correo: "persona-con-la-portada-demorada@example.com",
    nombre: "Persona de Prueba",
  },
  // R17, T10: el CV guardado en el teléfono y olvidar la cuenta (cv-guardar.e2e.ts).
  personaDelCv: { correo: "persona-con-su-cv@example.com", nombre: "Persona de Prueba" },
  personaDelCvSinRed: { correo: "persona-del-cv-sin-red@example.com", nombre: "Persona de Prueba" },
  personaDelCvEnDosPestanas: {
    correo: "persona-del-cv-en-dos-pestanas@example.com",
    nombre: "Persona de Prueba",
  },
  personaDelCvDelEquipo: {
    correo: "persona-del-cv-del-equipo@example.com",
    nombre: "Persona de Prueba",
  },
  personaSinCv: { correo: "persona-sin-cv@example.com", nombre: "Persona de Prueba" },
  // R25: quien abre pantallas que bajan aparte (pantalla-al-abrirla.e2e.ts).
  pantallaAlAbrirla: {
    correo: "persona-que-abre-pantallas@example.com",
    nombre: "Persona de Prueba",
  },
  // R30, T4: postular sin cuenta vuelve al aviso (postular-al-volver.e2e.ts).
  postulaAlVolver: { correo: "postula-al-volver@example.com", nombre: "Persona de Prueba" },
  postulaSinPerfil: { correo: "postula-sin-perfil@example.com", nombre: "Persona de Prueba" },
  yaPostulo: { correo: "ya-postulo-al-aviso@example.com", nombre: "Persona de Prueba" },
  sesionVencidaAlEnviar: {
    correo: "sesion-vencida-al-enviar@example.com",
    nombre: "Persona de Prueba",
  },
  entraConOtraCosa: { correo: "entra-con-otra-cosa@example.com", nombre: "Persona de Prueba" },
  // R30, revisión: un enlace armado en otro sitio (enlace-de-otro-sitio.e2e.ts).
  equipoDelEnlace: { correo: "equipo-del-enlace-ajeno@example.com", nombre: "Equipo de Prueba" },
  personaDelEnlace: { correo: "persona-del-enlace@example.com", nombre: "Persona de Prueba" },
  // R12, T64 a T67: Publicar un aviso con el armado de la maqueta (publicar.e2e.ts). Cada caso abre su negocio.
  duenaPublicarPasos: { correo: "duena-de-los-pasos@example.com", nombre: "Dueña de Prueba" },
  duenaPublicarEnCelular: { correo: "duena-del-limite-360@example.com", nombre: "Dueña de Prueba" },
  duenaPublicarLectura: { correo: "duena-de-solo-lectura@example.com", nombre: "Dueña de Prueba" },
  duenaPublicarMensajes: { correo: "duena-de-los-mensajes@example.com", nombre: "Dueña de Prueba" },
  duenaPublicarMuestra: { correo: "duena-de-la-muestra@example.com", nombre: "Dueña de Prueba" },
  duenaPublicarMinimo: { correo: "duena-bajo-el-minimo@example.com", nombre: "Dueña de Prueba" },
  duenaPublicarPildoras: { correo: "duena-de-las-pildoras@example.com", nombre: "Dueña de Prueba" },
  duenaPublicarBajo: { correo: "duena-del-telefono-bajo@example.com", nombre: "Dueña de Prueba" },
  duenaPublicarRevisar: {
    correo: "duena-que-revisa-lo-escrito@example.com",
    nombre: "Dueña de Prueba",
  },
  duenaPublicarAncho: { correo: "duena-del-limite-1280@example.com", nombre: "Dueña de Prueba" },
  // R12, T78: Revisión de avisos (revision-de-avisos.e2e.ts): quien del equipo solo ve las cifras, quien no es
  // del equipo, y la dueña y quien revisa del caso que se decide.
  equipoSoloCifras: { correo: "equipo-de-solo-cifras@example.com", nombre: "Equipo de Prueba" },
  personaFueraDelEquipo: {
    correo: "persona-fuera-del-equipo@example.com",
    nombre: "Persona de Prueba",
  },
  duenaRevision: { correo: "duena-en-revision@example.com", nombre: "Dueña de Prueba" },
  equipoRevision: { correo: "equipo-de-la-revision@example.com", nombre: "Equipo de Prueba" },
  // RF-TAL-17 (R34): lo que se reportó, con el aviso ya cerrado.
  duenaQueCambia: { correo: "duena-que-cambia-el-aviso@example.com", nombre: "Dueña de Prueba" },
  equipoRetiraCerrado: { correo: "equipo-retira-cerrado@example.com", nombre: "Equipo de Prueba" },
  duenaQueCierra: { correo: "duena-que-cierra-el-aviso@example.com", nombre: "Dueña de Prueba" },
  equipoQueDesestima: { correo: "equipo-que-desestima@example.com", nombre: "Equipo de Prueba" },
  duenaTablaDeRevision: { correo: "duena-de-la-tabla@example.com", nombre: "Dueña de Prueba" },
  equipoTablaDeRevision: { correo: "equipo-de-la-tabla@example.com", nombre: "Equipo de Prueba" },
  // RF-TAL-06: quien del equipo pierde la clave antes del primer código, y quien además se bloquea.
  equipoSinSuClave: { correo: "equipo-sin-su-clave@example.com", nombre: "Equipo de Prueba" },
  equipoEnDosPestanas: { correo: "equipo-en-dos-pestanas@example.com", nombre: "Equipo de Prueba" },
  equipoBloqueado: { correo: "equipo-bloqueado@example.com", nombre: "Equipo de Prueba" },
  // RF-TAL-24: quien mira las cifras del panel.
  equipoQueMiraCifras: { correo: "equipo-que-mira-cifras@example.com", nombre: "Equipo de Prueba" },
  personaSinCifras: { correo: "persona-sin-cifras@example.com", nombre: "Persona de Prueba" },
  equipoDeCifrasSinCodigo: {
    correo: "equipo-de-cifras-sin-codigo@example.com",
    nombre: "Equipo de Prueba",
  },
  // RF-TAL-52: «Equipo de Coddvisor» (equipo-de-coddvisor.e2e.ts) y su invitación (invitacion-al-equipo.e2e.ts): una
  // persona que administra en cada prueba, para que el historial y los códigos de una no toquen a otra. A quien
  // invitan no está aquí: su cuenta nace con la invitación.
  administraConSuCodigo: { correo: "administra-con-su-codigo@example.com", nombre: "Marta Quispe" },
  administraDeMas: { correo: "administra-de-mas@example.com", nombre: "Rosa Quispe" },
  administraDeMasDos: { correo: "administra-de-mas-dos@example.com", nombre: "Luis Quispe" },
  administraConCorreo: { correo: "administra-con-correo@example.com", nombre: "Marta Quispe" },
  administraApagado: { correo: "administra-apagado@example.com", nombre: "Marta Quispe" },
  administraInvita: { correo: "administra-invita@example.com", nombre: "Marta Quispe" },
  administraAppNueva: { correo: "administra-app-nueva@example.com", nombre: "Marta Quispe" },
  administraSinRed: { correo: "administra-sin-red@example.com", nombre: "Marta Quispe" },
  administraYaEstan: { correo: "administra-ya-estan@example.com", nombre: "Marta Quispe" },
  administraTope: { correo: "administra-tope@example.com", nombre: "Marta Quispe" },
  administraEsperan: { correo: "administra-esperan@example.com", nombre: "Marta Quispe" },
  administraNombres: { correo: "administra-nombres@example.com", nombre: "Marta Quispe" },
  administraRoles: { correo: "administra-roles@example.com", nombre: "Marta Quispe" },
  administraALaVez: { correo: "administra-a-la-vez@example.com", nombre: "Marta Quispe" },
  administraAccesos: { correo: "administra-accesos@example.com", nombre: "Marta Quispe" },
  administraHistorial: { correo: "administra-historial@example.com", nombre: "Marta Quispe" },
  administraReintenta: { correo: "administra-reintenta@example.com", nombre: "Marta Quispe" },
  administraLlegaTarde: { correo: "administra-llega-tarde@example.com", nombre: "Marta Quispe" },
  administraQuita: { correo: "administra-quita@example.com", nombre: "Marta Quispe" },
  administraVeMas: { correo: "administra-ve-mas@example.com", nombre: "Marta Quispe" },
  administraVeLaBarra: { correo: "administra-ve-la-barra@example.com", nombre: "Marta Quispe" },
  administraVence: { correo: "administra-vence@example.com", nombre: "Marta Quispe" },
  administraListasLentas: {
    correo: "administra-listas-lentas@example.com",
    nombre: "Marta Quispe",
  },
  administraSinRedAlVer: {
    correo: "administra-sin-red-al-ver@example.com",
    nombre: "Marta Quispe",
  },
  administraAcepta: { correo: "administra-acepta@example.com", nombre: "Marta Quispe" },
  administraConApp: { correo: "administra-con-app@example.com", nombre: "Marta Quispe" },
  administraOtroCorreo: { correo: "administra-otro-correo@example.com", nombre: "Marta Quispe" },
  administraCerradas: { correo: "administra-cerradas@example.com", nombre: "Marta Quispe" },
  revisaSinEquipo: { correo: "revisa-sin-ver-el-equipo@example.com", nombre: "Diego Salas" },
  fueraDelEquipoNuevo: {
    correo: "fuera-del-equipo-nuevo@example.com",
    nombre: "Persona de Prueba",
  },
  otraCuentaQueFalla: { correo: "otra-cuenta-que-falla@example.com", nombre: "Persona de Prueba" },
  otraCuentaInvitada: { correo: "otra-cuenta-invitada@example.com", nombre: "Persona de Prueba" },
  // RF-TAL-06: quien del equipo revisa entrando solo con Google.
  equipoSoloConGoogle: { correo: "equipo-solo-con-google@example.com", nombre: "Equipo de Prueba" },
  // RF-TAL-02: la que abre su negocio, sale y vuelve a entrar.
  duenaQueVuelve: { correo: "duena-que-vuelve@example.com", nombre: "Dueña de Prueba" },
  recorrido: { correo: "duena-del-recorrido@example.com", nombre: "Dueña de Prueba" },
  caido: { correo: "persona-de-google-caido@example.com", nombre: "Persona de Prueba" },
  soporte: { correo: "persona-de-soporte@example.com", nombre: "Persona de Prueba" },
  paginas: { correo: "persona-de-las-paginas@example.com", nombre: "Persona de Prueba" },
  // R12, T83: la persona con su perfil listo que todavía no postuló; mide «Quiero postular» (herramientas/medir.ts).
  personaQueMide: { correo: "persona-que-mide@example.com", nombre: "Persona Mide" },
  // R36, T12: quien va de una página con portada a otra (portada.e2e.ts).
  portada: { correo: "persona-de-la-portada@example.com", nombre: "Persona de Prueba" },
  // R36, T12: quienes registran su negocio (registre-su-negocio.e2e.ts); dos usan el mismo RUC, a una se le
  // cae la conexión con el formulario abierto, a otra le vence la sesión, a otra se le pierde la respuesta y a
  // otra se le demora la base.
  registroConTeclado: { correo: "duena-con-teclado@example.com", nombre: "Dueña de Prueba" },
  registroPrimero: { correo: "duena-que-llego-primero@example.com", nombre: "Dueña de Prueba" },
  registroRepetido: { correo: "duena-del-ruc-repetido@example.com", nombre: "Dueña de Prueba" },
  registroOtraVez: { correo: "duena-que-abre-otra-vez@example.com", nombre: "Dueña de Prueba" },
  registroSesionVencida: { correo: "duena-sin-sesion@example.com", nombre: "Dueña de Prueba" },
  registroSinRespuesta: { correo: "duena-sin-respuesta@example.com", nombre: "Dueña de Prueba" },
  registroConDemora: { correo: "duena-con-la-base-lenta@example.com", nombre: "Dueña de Prueba" },
  registroEnElTelefono: { correo: "duena-en-el-telefono@example.com", nombre: "Dueña de Prueba" },
  registroVistaPrevia: { correo: "duena-de-la-vista@example.com", nombre: "Dueña de Prueba" },
  registroConVersionVieja: {
    correo: "duena-con-version-vieja@example.com",
    nombre: "Dueña de Prueba",
  },
  registroSinConexion: { correo: "duena-sin-conexion@example.com", nombre: "Dueña de Prueba" },
  registroMientrasBaja: { correo: "duena-mientras-baja@example.com", nombre: "Dueña de Prueba" },
  registroDelSegundo: { correo: "duena-de-dos-negocios@example.com", nombre: "Dueña de Prueba" },
  // La que sale a ver su señal y vuelve; la que lo dejó escrito en un navegador compartido y la que entró después; y
  // las que abren el registro en Safari y con una conexión que se corta a la mitad.
  registroAlVolver: {
    correo: "duena-que-vuelve-a-la-pestana@example.com",
    nombre: "Dueña de Prueba",
  },
  // La que, tras perder la respuesta, registra con otro RUC y vuelve a la pestaña con ese envío en camino.
  registroConOtroRuc: { correo: "duena-con-otro-ruc@example.com", nombre: "Dueña de Prueba" },
  registroQueSeQuedo: { correo: "duena-que-dejo-escrito@example.com", nombre: "Dueña de Prueba" },
  registroQueEntro: {
    correo: "duena-que-entro-despues@example.com",
    nombre: "Otra Dueña de Prueba",
  },
  // Lo mismo, y la primera vuelve sin tocar el botón.
  registroQueVolvio: { correo: "duena-que-volvio@example.com", nombre: "Dueña de Prueba" },
  registroQueLlego: {
    correo: "duena-que-llego-despues@example.com",
    nombre: "Otra Dueña de Prueba",
  },
  registroEnSafari: { correo: "duena-en-safari@example.com", nombre: "Dueña de Prueba" },
  registroAMedias: { correo: "duena-con-la-red-a-medias@example.com", nombre: "Dueña de Prueba" },
  // R12, T57: Mi perfil con el diseño de la maqueta.
  perfil: { correo: "persona-del-perfil@example.com", nombre: "Persona de Prueba" },
  estados: { correo: "persona-de-los-estados@example.com", nombre: "Persona de Prueba" },
  ilegible: { correo: "persona-de-negocio-ilegible@example.com", nombre: "Persona de Prueba" },
  sinRed: { correo: "persona-sin-red@example.com", nombre: "Persona de Prueba" },
  // RNF-DIS-03: la que abre su cuenta con la base lenta y lo intenta otra vez.
  baseLenta: { correo: "persona-de-la-base-lenta@example.com", nombre: "Persona de Prueba" },
  // R3: quien publica, quien del equipo lo aprueba y quien postula, en cada recorrido.
  duenaPostular: { correo: "duena-de-postular@example.com", nombre: "Dueña de Prueba" },
  equipoPostular: { correo: "equipo-de-postular@example.com", nombre: "Equipo de Prueba" },
  personaPostular: { correo: "persona-que-postula@example.com", nombre: "Persona de Prueba" },
  duenaResponder: { correo: "duena-que-responde@example.com", nombre: "Dueña de Prueba" },
  equipoResponder: { correo: "equipo-de-responder@example.com", nombre: "Equipo de Prueba" },
  personaResponder: { correo: "persona-respondida@example.com", nombre: "Persona de Prueba" },
  duenaRetirar: { correo: "duena-de-retirar@example.com", nombre: "Dueña de Prueba" },
  equipoRetirar: { correo: "equipo-de-retirar@example.com", nombre: "Equipo de Prueba" },
  personaRetirar: { correo: "persona-que-retira@example.com", nombre: "Persona de Prueba" },
  // R4: la entrevista, el celular y la conversación.
  duenaEntrevista: { correo: "duena-que-entrevista@example.com", nombre: "Dueña de Prueba" },
  equipoEntrevista: { correo: "equipo-de-entrevista@example.com", nombre: "Equipo de Prueba" },
  personaEntrevista: { correo: "persona-entrevistada@example.com", nombre: "Persona de Prueba" },
  // R30: la entrevista y el mensaje, en la fila de Mis postulaciones.
  duenaEnLaLista: { correo: "duena-en-la-lista@example.com", nombre: "Dueña de Prueba" },
  equipoEnLaLista: { correo: "equipo-en-la-lista@example.com", nombre: "Equipo de Prueba" },
  rosaEnLaLista: { correo: "rosa-en-la-lista@example.com", nombre: "Rosa Prueba" },
  // R5: el reporte de un aviso, desde la ficha y sin cuenta, y quien del equipo lo revisa.
  duenaReporte: { correo: "duena-reportada@example.com", nombre: "Dueña de Prueba" },
  equipoReporte: { correo: "equipo-de-reportes@example.com", nombre: "Equipo de Prueba" },
  // RF-TAL-31: la dirección de un aviso, desde la lista y desde la de antes.
  duenaEnlace: { correo: "duena-del-enlace@example.com", nombre: "Dueña de Prueba" },
  equipoEnlace: { correo: "equipo-del-enlace@example.com", nombre: "Equipo de Prueba" },
  // R6: la dueña que suma un local e invita, y la encargada de ese local.
  duenaEquipo: { correo: "duena-con-equipo@example.com", nombre: "Dueña de Prueba" },
  encargadaEquipo: { correo: "encargada-de-local@example.com", nombre: "Encargada de Prueba" },
  // RF-TAL-24: quien visita con su sesión abierta, y quien del equipo abre el panel, para el contador.
  visitaConSesion: { correo: "persona-que-visita@example.com", nombre: "Persona de Prueba" },
  equipoContador: { correo: "equipo-del-contador@example.com", nombre: "Equipo de Prueba" },
  // RF-TAL-03: la dueña que escribe su aviso en el editor, con horas y días.
  duenaEditor: { correo: "duena-del-editor@example.com", nombre: "Dueña de Prueba" },
  // RF-TAL-03: la dueña que guarda y publica mientras el editor espera.
  duenaEditorOcupado: { correo: "duena-del-editor-ocupado@example.com", nombre: "Dueña de Prueba" },
  // RF-TAL-04: la dueña cuyo aviso se pausa por el RUC, y quien del equipo aprueba su primero.
  duenaPausado: { correo: "duena-con-aviso-pausado@example.com", nombre: "Dueña de Prueba" },
  equipoPausado: { correo: "equipo-de-aviso-pausado@example.com", nombre: "Equipo de Prueba" },
  // R12: el escenario con todo lo que la web muestra (escenario.ts): un negocio, su aviso de 120 caracteres con
  // varias opciones, una postulación en cada situación, una entrevista aceptada y una conversación.
  duenaEscenario: { correo: "duena-del-escenario@example.com", nombre: "Dueña de Prueba" },
  equipoEscenario: { correo: "equipo-del-escenario@example.com", nombre: "Equipo de Prueba" },
  personaEnviada: {
    correo: "persona-con-postulacion-enviada@example.com",
    nombre: "Persona Enviada",
  },
  personaInteresa: { correo: "persona-que-le-interesa@example.com", nombre: "Persona Interesa" },
  personaProxima: { correo: "persona-para-la-proxima@example.com", nombre: "Persona Proxima" },
  personaNoSigue: { correo: "persona-que-no-sigue@example.com", nombre: "Persona No Sigue" },
  personaRetirada: {
    correo: "persona-que-retira-su-postulacion@example.com",
    nombre: "Persona Retirada",
  },
  // R12: el mismo escenario, otra vez, para Una postulación (una-postulacion.e2e.ts). Todas las pruebas comparten
  // una base, y una cuenta ya creada no vuelve a nacer con otro identificador de Google.
  duenaUnaPostulacion: {
    correo: "duena-de-una-postulacion@example.com",
    nombre: "Dueña de Prueba",
  },
  equipoUnaPostulacion: {
    correo: "equipo-de-una-postulacion@example.com",
    nombre: "Equipo de Prueba",
  },
  enviadaUnaPostulacion: {
    correo: "persona-enviada-de-una-postulacion@example.com",
    nombre: "Persona Enviada",
  },
  interesaUnaPostulacion: {
    correo: "persona-interesa-de-una-postulacion@example.com",
    nombre: "Persona Interesa",
  },
  proximaUnaPostulacion: {
    correo: "persona-proxima-de-una-postulacion@example.com",
    nombre: "Persona Proxima",
  },
  noSigueUnaPostulacion: {
    correo: "persona-no-sigue-de-una-postulacion@example.com",
    nombre: "Persona No Sigue",
  },
  retiradaUnaPostulacion: {
    correo: "persona-retirada-de-una-postulacion@example.com",
    nombre: "Persona Retirada",
  },
  // RF-TAL-09 y 14: la invitación que ya no se puede aceptar (una-postulacion-entrevista.e2e.ts).
  duenaInvitacion: { correo: "duena-de-invitacion@example.com", nombre: "Dueña de Prueba" },
  equipoInvitacion: { correo: "equipo-de-invitacion@example.com", nombre: "Equipo de Prueba" },
  enviadaInvitacion: {
    correo: "persona-enviada-de-invitacion@example.com",
    nombre: "Persona Enviada",
  },
  interesaInvitacion: {
    correo: "persona-interesa-de-invitacion@example.com",
    nombre: "Persona Interesa",
  },
  proximaInvitacion: {
    correo: "persona-proxima-de-invitacion@example.com",
    nombre: "Persona Proxima",
  },
  noSigueInvitacion: {
    correo: "persona-no-sigue-de-invitacion@example.com",
    nombre: "Persona No Sigue",
  },
  retiradaInvitacion: {
    correo: "persona-retirada-de-invitacion@example.com",
    nombre: "Persona Retirada",
  },
  // RF-TAL-03 y 04: el editor con la respuesta perdida, lo escrito al volver, el local del aviso y
  // las tareas por línea (editor-de-avisos.e2e.ts).
  duenaReintentos: { correo: "duena-que-reintenta@example.com", nombre: "Dueña de Prueba" },
  duenaPublicaSinRespuesta: {
    correo: "duena-que-publica-sin-respuesta@example.com",
    nombre: "Dueña de Prueba",
  },
  duenaBorrador: { correo: "duena-que-vuelve-al-editor@example.com", nombre: "Dueña de Prueba" },
  duenaDosLocales: { correo: "duena-de-dos-locales@example.com", nombre: "Dueña de Prueba" },
  duenaTareas: { correo: "duena-de-las-tareas@example.com", nombre: "Dueña de Prueba" },
  duenaOtraVez: { correo: "duena-que-publica-otra-vez@example.com", nombre: "Dueña de Prueba" },
  duenaVuelveAlNuevo: {
    correo: "duena-que-vuelve-al-nuevo@example.com",
    nombre: "Dueña de Prueba",
  },
  duenaSigueEscribiendo: {
    correo: "duena-que-sigue-escribiendo@example.com",
    nombre: "Dueña de Prueba",
  },
  duenaIntermediario: { correo: "duena-del-intermediario@example.com", nombre: "Dueña de Prueba" },
  duenaSaleDelEditor: {
    correo: "duena-que-sale-del-editor@example.com",
    nombre: "Dueña de Prueba",
  },
  // Revisión adversaria de la 592: otra cuenta entra en otra pestaña con el editor abierto.
  duenaDejaElEditor: { correo: "duena-que-deja-el-editor@example.com", nombre: "Dueña de Prueba" },
  duenoQueEntraDespues: {
    correo: "dueno-que-entra-despues@example.com",
    nombre: "Dueño de Prueba",
  },
  duenaRedLenta: { correo: "duena-de-la-red-lenta@example.com", nombre: "Dueña de Prueba" },
  // R28: el escenario otra vez, para el aviso retirado y el negocio bloqueado (y-se-corto-el-acceso.e2e.ts).
  duenaDelCorte: {
    correo: "duena-del-corte@example.com",
    nombre: "Dueña de Prueba",
  },
  equipoDelCorte: {
    correo: "equipo-del-corte@example.com",
    nombre: "Equipo de Prueba",
  },
  equipoQueRetira: {
    correo: "equipo-que-retira@example.com",
    nombre: "Equipo de Prueba",
  },
  enviadaDelCorte: {
    correo: "persona-enviada-del-corte@example.com",
    nombre: "Persona Enviada",
  },
  interesaDelCorte: {
    correo: "persona-interesa-del-corte@example.com",
    nombre: "Persona Interesa",
  },
  proximaDelCorte: {
    correo: "persona-proxima-del-corte@example.com",
    nombre: "Persona Proxima",
  },
  noSigueDelCorte: {
    correo: "persona-no-sigue-del-corte@example.com",
    nombre: "Persona No Sigue",
  },
  retiradaDelCorte: {
    correo: "persona-retirada-del-corte@example.com",
    nombre: "Persona Retirada",
  },
  // R12, S5: el escenario otra vez, para silenciar, retirar y el orden en el teléfono
  // (una-postulacion-al-retirar.e2e.ts).
  duenaConversacionYRetirar: {
    correo: "duena-de-conversacion-y-retirar@example.com",
    nombre: "Dueña de Prueba",
  },
  equipoConversacionYRetirar: {
    correo: "equipo-de-conversacion-y-retirar@example.com",
    nombre: "Equipo de Prueba",
  },
  enviadaConversacionYRetirar: {
    correo: "persona-enviada-de-conversacion-y-retirar@example.com",
    nombre: "Persona Enviada",
  },
  interesaConversacionYRetirar: {
    correo: "persona-interesa-de-conversacion-y-retirar@example.com",
    nombre: "Persona Interesa",
  },
  proximaConversacionYRetirar: {
    correo: "persona-proxima-de-conversacion-y-retirar@example.com",
    nombre: "Persona Proxima",
  },
  noSigueConversacionYRetirar: {
    correo: "persona-no-sigue-de-conversacion-y-retirar@example.com",
    nombre: "Persona No Sigue",
  },
  retiradaConversacionYRetirar: {
    correo: "persona-retirada-de-conversacion-y-retirar@example.com",
    nombre: "Persona Retirada",
  },
  // R12: el marco, con cada lado: quien busca trabajo, la dueña (que también puede buscar trabajo), la
  // encargada de un local y quien es del equipo de Coddvisor (marco.e2e.ts).
  personaMarco: { correo: "persona-del-marco@example.com", nombre: "Persona del Marco" },
  personaSinCuenta: {
    correo: "persona-sin-cuenta-del-marco@example.com",
    nombre: "Persona del Marco",
  },
  personaTeclado: { correo: "persona-del-teclado@example.com", nombre: "Persona del Marco" },
  letraGrandeMarco: {
    correo: "persona-con-letra-grande@example.com",
    nombre: "Persona del Marco",
  },
  duenaLetraGrande: { correo: "duena-con-letra-grande@example.com", nombre: "Dueña del Marco" },
  duenaMarco: { correo: "duena-del-marco@example.com", nombre: "Dueña del Marco" },
  duenaQueInvita: { correo: "duena-que-invita-en-el-marco@example.com", nombre: "Dueña del Marco" },
  duenaDosLados: { correo: "duena-con-los-dos-lados@example.com", nombre: "Dueña del Marco" },
  // R52: el lado de quien tiene un negocio (marco.e2e.ts).
  duenaDelLogo: { correo: "duena-del-logo@example.com", nombre: "Dueña del Marco" },
  personaConDuena: { correo: "persona-con-duena@example.com", nombre: "Persona del Marco" },
  duenaQueEntra: { correo: "duena-que-entra@example.com", nombre: "Dueña Que Entra" },
  duenaDeOtroMas: { correo: "duena-de-otro-mas@example.com", nombre: "Dueña del Marco" },
  duenaDesdeSuPerfil: { correo: "duena-desde-su-perfil@example.com", nombre: "Dueña del Marco" },
  encargadaMarco: { correo: "encargada-del-marco@example.com", nombre: "Encargada del Marco" },
  equipoMarco: { correo: "equipo-del-marco@example.com", nombre: "Equipo del Marco" },
  // Dos personas solo de marco-cuenta-cambiada.e2e.ts: entran con otra cuenta de Google en otra pestaña, así
  // que no pueden compartir correo con quien entra en otra prueba (sería «account_not_linked»).
  personaQueCambia: {
    correo: "persona-que-cambia-de-cuenta@example.com",
    nombre: "Ana Alvarez Soto",
  },
  duenaQueRelee: { correo: "duena-que-relee-quien-mira@example.com", nombre: "Beto Barrios Ruiz" },
  // R12, solicitud 6a: la dueña que mira Mis avisos (mis-avisos.e2e.ts).
  duenaMisAvisos: { correo: "duena-de-mis-avisos@example.com", nombre: "Dueña de Prueba" },
  // Mi perfil: quien guarda y vuelve, y quienes lo ven cambiar por otro lado.
  perfilVuelve: {
    correo: "persona-que-vuelve-a-su-perfil@example.com",
    nombre: "Persona de Prueba",
  },
  perfilCambiado: {
    correo: "persona-con-perfil-cambiado@example.com",
    nombre: "Persona de Prueba",
  },
  perfilDeOtraPestana: {
    correo: "persona-con-otra-pestana@example.com",
    nombre: "Persona de Prueba",
  },
  // Mi perfil en una computadora compartida: quien deja la pestaña abierta y quien entra después.
  perfilSinArmar: { correo: "persona-sin-perfil-aun@example.com", nombre: "Persona de Prueba" },
  perfilQueEntra: { correo: "persona-que-entra-despues@example.com", nombre: "Persona de Prueba" },
  perfilQueSeVa: { correo: "persona-que-deja-abierto@example.com", nombre: "Persona de Prueba" },
  perfilQueLlega: {
    correo: "persona-que-llega-despues@example.com",
    nombre: "Persona de Prueba",
  },
  perfilSinRespuesta: {
    correo: "persona-sin-respuesta@example.com",
    nombre: "Persona de Prueba",
  },
  // Revisión adversaria: otra cuenta entra mientras el guardado de la primera va y viene.
  perfilGuardaAlCambiar: {
    correo: "persona-que-guarda-al-cambiar@example.com",
    nombre: "Persona de Prueba",
  },
  perfilEntraMientras: {
    correo: "persona-que-entra-mientras-guarda@example.com",
    nombre: "Persona de Prueba",
  },
  // R12, solicitud 6b: el escenario otra vez, para Postulantes en la computadora (computadora.e2e.ts).
  duenaPostulantes: { correo: "duena-de-postulantes@example.com", nombre: "Dueña de Prueba" },
  equipoPostulantes: { correo: "equipo-de-postulantes@example.com", nombre: "Equipo de Prueba" },
  enviadaPostulantes: {
    correo: "persona-enviada-de-postulantes@example.com",
    nombre: "Persona Enviada",
  },
  interesaPostulantes: {
    correo: "persona-interesa-de-postulantes@example.com",
    nombre: "Persona Interesa",
  },
  proximaPostulantes: {
    correo: "persona-proxima-de-postulantes@example.com",
    nombre: "Persona Proxima",
  },
  noSiguePostulantes: {
    correo: "persona-no-sigue-de-postulantes@example.com",
    nombre: "Persona No Sigue",
  },
  retiradaPostulantes: {
    correo: "persona-retirada-de-postulantes@example.com",
    nombre: "Persona Retirada",
  },
  // EX-08: la que mira Mi cuenta en el teléfono y en la computadora (cuenta.e2e.ts).
  cuentaOrdenada: { correo: "persona-de-mi-cuenta@example.com", nombre: "Persona de Prueba" },
  // R39, RF-TAL-47: las que le escriben a Coddvisor, y quien del equipo responde (escribanos.e2e.ts).
  escribeUna: { correo: "persona-que-escribe@example.com", nombre: "Persona que Escribe" },
  escribeSinRed: { correo: "persona-que-escribe-sin-red@example.com", nombre: "Persona de Prueba" },
  escribeMucho: { correo: "persona-que-escribe-mucho@example.com", nombre: "Persona de Prueba" },
  escribeRaro: { correo: "persona-que-escribe-codigo@example.com", nombre: "Persona con Código" },
  escribeYEntraOtra: {
    correo: "persona-que-escribe-en-otra-pestana@example.com",
    nombre: "Persona Primera",
  },
  escribeLaOtra: { correo: "persona-de-la-otra-pestana@example.com", nombre: "Persona Segunda" },
  equipoResponde: { correo: "equipo-que-responde@example.com", nombre: "Equipo de Prueba" },
  // R39 y R50: a quien le escriben, y quien del equipo ve la cola solo con Google y abre el mensaje con su código.
  escribeAlEquipoSinCodigo: {
    correo: "persona-que-espera@example.com",
    nombre: "Persona que Espera",
  },
  equipoSinCodigo: { correo: "equipo-abre-con-codigo@example.com", nombre: "Equipo de Prueba" },
  // RF-TAL-16: la dueña que se olvida, pierde la respuesta y vuelve a pedirlo (cuenta.e2e.ts).
  duenaQueSeOlvida: { correo: "duena-que-se-olvida@example.com", nombre: "Dueña de Prueba" },
  quienConfirmaOlvidar: { correo: "quien-confirma-olvidar@example.com", nombre: "Ana de Prueba" },
  quienEntroDespues: { correo: "quien-entro-despues@example.com", nombre: "Beto de Prueba" },
  // R36: a quien una página se le cae y la vuelve a pedir (pagina-abierta.e2e.ts).
  paginaQueCae: { correo: "persona-de-cuenta-caida@example.com", nombre: "Persona de Prueba" },
  // R35, RF-TAL-43: las que eligen cómo se ve Talento (apariencia.e2e.ts). Cada caso entra con la suya.
  aparienciaElige: { correo: "persona-que-elige-oscuro@example.com", nombre: "Persona de Prueba" },
  aparienciaDispositivo: {
    correo: "persona-que-sigue-su-dispositivo@example.com",
    nombre: "Persona de Prueba",
  },
  aparienciaOlvida: {
    correo: "persona-que-elige-y-olvida@example.com",
    nombre: "Persona de Prueba",
  },
  aparienciaSinGuardar: {
    correo: "persona-que-no-puede-guardar@example.com",
    nombre: "Persona de Prueba",
  },
  aparienciaDosPestanas: {
    correo: "persona-con-dos-pestanas@example.com",
    nombre: "Persona de Prueba",
  },
  // R29, RF-TAL-02: la que escribe mal su RUC, lee el error junto al campo y lo corrige.
  rucMalEscrito: { correo: "duena-del-ruc-mal-escrito@example.com", nombre: "Dueña de Prueba" },
  // R29, RF-TAL-02: la que corrige su RUC desde Mi cuenta, antes de enviar su primer aviso.
  corrigeSuRuc: { correo: "duena-que-corrige-su-ruc@example.com", nombre: "Dueña de Prueba" },
  // R29, RF-TAL-02: la que ve el rótulo «Nombre de su negocio» al registrar.
  rotuloDelNegocio: { correo: "duena-del-rotulo@example.com", nombre: "Dueña de Prueba" },
  // R30, RF-TAL-08: la que toca Postular sin cuenta y vuelve al mismo aviso.
  duenaVolver: { correo: "duena-del-aviso-al-que-vuelve@example.com", nombre: "Dueña de Prueba" },
  equipoVolver: {
    correo: "equipo-del-aviso-al-que-vuelve@example.com",
    nombre: "Equipo de Prueba",
  },
  personaVolver: { correo: "persona-que-vuelve-al-aviso@example.com", nombre: "Persona de Prueba" },
  // R30, RF-TAL-01: la que entra desde un enlace con una dirección en lugar del aviso.
  enlaceMalo: { correo: "persona-del-enlace-malo@example.com", nombre: "Persona de Prueba" },
  // R29, RF-TAL-02: la que ya abrió los negocios de su tope.
  topeDeNegocios: { correo: "duena-con-tres-negocios@example.com", nombre: "Dueña de Prueba" },
  // R41, T17: el recorrido de Rosa en Postulantes (postulantes-recorrido.e2e.ts).
  duenaEtapas: { correo: "duena-de-las-etapas@example.com", nombre: "Dueña de Prueba" },
  equipoEtapas: { correo: "equipo-de-las-etapas@example.com", nombre: "Equipo de Prueba" },
  enviadaEtapas: { correo: "persona-enviada-de-las-etapas@example.com", nombre: "Persona Enviada" },
  interesaEtapas: {
    correo: "persona-interesa-de-las-etapas@example.com",
    nombre: "Persona Interesa",
  },
  proximaEtapas: { correo: "persona-proxima-de-las-etapas@example.com", nombre: "Persona Proxima" },
  noSigueEtapas: {
    correo: "persona-no-sigue-de-las-etapas@example.com",
    nombre: "Persona No Sigue",
  },
  retiradaEtapas: {
    correo: "persona-retirada-de-las-etapas@example.com",
    nombre: "Persona Retirada",
  },
  // RF-TAL-10: «Atrás» tras entrar otra cuenta en otra pestaña (atras-tras-cambiar-de-cuenta.e2e.ts).
  duenaAtras: { correo: "duena-de-atras@example.com", nombre: "Dueña de Prueba" },
  equipoAtras: { correo: "equipo-de-atras@example.com", nombre: "Equipo de Prueba" },
  enviadaAtras: { correo: "persona-enviada-de-atras@example.com", nombre: "Persona Enviada" },
  interesaAtras: { correo: "persona-interesa-de-atras@example.com", nombre: "Persona Interesa" },
  proximaAtras: { correo: "persona-proxima-de-atras@example.com", nombre: "Persona Proxima" },
  noSigueAtras: { correo: "persona-no-sigue-de-atras@example.com", nombre: "Persona No Sigue" },
  retiradaAtras: { correo: "persona-retirada-de-atras@example.com", nombre: "Persona Retirada" },
  // R40, RF-TAL-48, RF-TAL-03 y 05: las que arman su aviso con un puesto de la lista.
  duenaPuestoElegido: { correo: "duena-puesto-elegido@example.com", nombre: "Dueña de Prueba" },
  duenaPuestoTeclado: { correo: "duena-puesto-teclado@example.com", nombre: "Dueña de Prueba" },
  duenaPuestoSuyo: { correo: "duena-puesto-suyo@example.com", nombre: "Dueña de Prueba" },
  duenaPuestoEscrito: { correo: "duena-puesto-escrito@example.com", nombre: "Dueña de Prueba" },
  duenaPuestoCallada: { correo: "duena-puesto-callada@example.com", nombre: "Dueña de Prueba" },
  duenaPuestoSinLista: { correo: "duena-puesto-sin-lista@example.com", nombre: "Dueña de Prueba" },
  duenaPublicarBajoElMinimo: {
    correo: "duena-publicar-bajo-el-minimo@example.com",
    nombre: "Dueña de Prueba",
  },
  duenaPublicarSinCupo: {
    correo: "duena-publicar-sin-cupo@example.com",
    nombre: "Dueña de Prueba",
  },
  // R36, T10: el escenario otra vez, para el armado de las cinco pantallas (cinco-pantallas.e2e.ts).
  duenaCinco: { correo: "duena-de-las-cinco@example.com", nombre: "Dueña de Prueba" },
  equipoCinco: { correo: "equipo-de-las-cinco@example.com", nombre: "Equipo de Prueba" },
  enviadaCinco: { correo: "persona-enviada-de-las-cinco@example.com", nombre: "Persona Enviada" },
  interesaCinco: {
    correo: "persona-interesa-de-las-cinco@example.com",
    nombre: "Persona Interesa",
  },
  proximaCinco: { correo: "persona-proxima-de-las-cinco@example.com", nombre: "Persona Proxima" },
  noSigueCinco: { correo: "persona-no-sigue-de-las-cinco@example.com", nombre: "Persona No Sigue" },
  retiradaCinco: {
    correo: "persona-retirada-de-las-cinco@example.com",
    nombre: "Persona Retirada",
  },
  // R45: el recorrido de Carlos y Rosa con Mi perfil a toques (perfil-a-toques.e2e.ts).
  carlos: { correo: "carlos-del-perfil@example.com", nombre: "Carlos Prueba" },
  perfilDeAntes: { correo: "persona-con-perfil-de-antes@example.com", nombre: "Persona de Antes" },
  perfilSinListas: { correo: "persona-sin-las-listas@example.com", nombre: "Persona de Prueba" },
  perfilConTopes: { correo: "persona-con-los-topes@example.com", nombre: "Persona de Prueba" },
  perfilConDistritos: { correo: "persona-con-distritos@example.com", nombre: "Persona de Prueba" },
  perfilSinDistritos: { correo: "persona-sin-distritos@example.com", nombre: "Persona de Prueba" },
  perfilConListaLenta: {
    correo: "persona-con-lista-lenta@example.com",
    nombre: "Persona de Prueba",
  },
  perfilConListaMuda: { correo: "persona-con-lista-muda@example.com", nombre: "Persona de Prueba" },
  perfilConSieteOficios: {
    correo: "persona-con-siete-oficios@example.com",
    nombre: "Persona de Prueba",
  },
  perfilTardio: { correo: "persona-con-guardado-tardio@example.com", nombre: "Persona de Prueba" },
  perfilMientrasTanto: {
    correo: "persona-mientras-tanto@example.com",
    nombre: "Persona de Prueba",
  },
  perfilQueSigue: {
    correo: "persona-que-sigue-escribiendo@example.com",
    nombre: "Persona de Prueba",
  },
  perfilAMedias: {
    correo: "persona-con-trabajo-a-medias@example.com",
    nombre: "Persona de Prueba",
  },
  duenaRosa: { correo: "rosa-de-la-panaderia@example.com", nombre: "Rosa Prueba" },
  equipoRosa: { correo: "equipo-de-rosa@example.com", nombre: "Equipo de Prueba" },
  enviadaRosa: { correo: "persona-enviada-de-rosa@example.com", nombre: "Persona Enviada" },
  interesaRosa: { correo: "persona-interesa-de-rosa@example.com", nombre: "Persona Interesa" },
  proximaRosa: { correo: "persona-proxima-de-rosa@example.com", nombre: "Persona Proxima" },
  noSigueRosa: { correo: "persona-no-sigue-de-rosa@example.com", nombre: "Persona No Sigue" },
  retiradaRosa: { correo: "persona-retirada-de-rosa@example.com", nombre: "Persona Retirada" },
  // R46, RF-TAL-54: Mi negocio, su vista en el aviso y el cambio que lee el equipo.
  duenaMiNegocio: { correo: "duena-de-mi-negocio@example.com", nombre: "Dueña de Prueba" },
  equipoMiNegocio: { correo: "equipo-de-mi-negocio@example.com", nombre: "Equipo de Prueba" },
  duenaEnPersona: { correo: "duena-con-ruc-de-persona@example.com", nombre: "Rosa Quispe" },
  equipoEnPersona: { correo: "equipo-del-ruc-de-persona@example.com", nombre: "Equipo de Prueba" },
  duenaDosPestanas: { correo: "duena-de-dos-pestanas@example.com", nombre: "Dueña de Prueba" },
  duenaCorrigeEnMiNegocio: {
    correo: "duena-que-corrige-en-mi-negocio@example.com",
    nombre: "Dueña de Prueba",
  },
  duenaCaso: { correo: "duena-del-cambio-de-ficha@example.com", nombre: "Dueña de Prueba" },
  equipoCaso: { correo: "equipo-del-cambio-de-ficha@example.com", nombre: "Equipo de Prueba" },
  duenaFichaAlLimite: {
    correo: "duena-de-la-ficha-al-limite@example.com",
    nombre: "Dueña de Prueba",
  },
  fichaEscribeAlGuardar: {
    correo: "ficha-escribe-al-guardar@example.com",
    nombre: "Dueña de Prueba",
  },
  fichaEscribeAlCancelar: {
    correo: "ficha-escribe-al-cancelar@example.com",
    nombre: "Dueña de Prueba",
  },
  fichaCambiaDeCuenta: { correo: "ficha-cambia-de-cuenta@example.com", nombre: "Dueña de Prueba" },
  fichaCambiaDeCuentaDos: {
    correo: "ficha-cambia-de-cuenta-dos@example.com",
    nombre: "Dueña de Prueba",
  },
  fichaCambiaDeNegocio: {
    correo: "ficha-cambia-de-negocio@example.com",
    nombre: "Dueña de Prueba",
  },
  fichaVuelveAtras: { correo: "ficha-vuelve-atras@example.com", nombre: "Dueña de Prueba" },
  fichaVuelveAtrasDos: { correo: "ficha-vuelve-atras-dos@example.com", nombre: "Dueña de Prueba" },
  fichaCancelaAlGuardar: {
    correo: "ficha-cancela-al-guardar@example.com",
    nombre: "Dueña de Prueba",
  },
  fichaCancelaConAlgoEscrito: {
    correo: "ficha-cancela-con-algo-escrito@example.com",
    nombre: "Dueña de Prueba",
  },
  // R56, T11: la campana y Novedades de quien busca trabajo (novedades.e2e.ts).
  duenaNovedades: { correo: "duena-novedades@example.com", nombre: "Dueña de Prueba" },
  equipoNovedades: { correo: "equipo-novedades@example.com", nombre: "Equipo de Prueba" },
  enviadaNovedades: { correo: "enviada-novedades@example.com", nombre: "Persona de Prueba" },
  interesaNovedades: { correo: "interesa-novedades@example.com", nombre: "Persona de Prueba" },
  proximaNovedades: { correo: "proxima-novedades@example.com", nombre: "Persona de Prueba" },
  noSigueNovedades: { correo: "no-sigue-novedades@example.com", nombre: "Persona de Prueba" },
  retiradaNovedades: { correo: "retirada-novedades@example.com", nombre: "Persona de Prueba" },
  duenaComoLaMaqueta: { correo: "duena-como-la-maqueta@example.com", nombre: "Dueña de Prueba" },
  duenaConAvisoALaVista: {
    correo: "duena-con-aviso-a-la-vista@example.com",
    nombre: "Dueña de Prueba",
  },
  equipoConAvisoALaVista: {
    correo: "equipo-con-aviso-a-la-vista@example.com",
    nombre: "Equipo de Prueba",
  },
  vendedorConAvisoALaVista: {
    correo: "vendedor-con-aviso-a-la-vista@example.com",
    nombre: "Vendedor de Prueba",
  },
  fichaYaResuelta: { correo: "ficha-ya-resuelta@example.com", nombre: "Dueña de Prueba" },
} as const;
