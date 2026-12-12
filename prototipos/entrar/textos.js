/* La entrada de la oficina: los textos de la maqueta, por clave.
   Mismo formato que paquetes/textos/catalogo/es-PE: una clave plana y su frase, con {datos} entre
   llaves. Al construir (función «Entrar a la oficina»), las claves «oficina.» van a oficina.json y
   las «identidad.» a identidad.json, el catálogo del módulo que responde esos errores; las que ya
   existen allí (identidad.errores.sin_red) se usan tal cual. Trato de usted, 25 palabras o menos,
   sin signos de admiración ni el punto medio.

   Los números que cambian (el largo de la clave, los minutos) son datos: llegan como {minimo} o
   {minutos}, nunca escritos en la frase. Una frase con un número que cuenta tiene su forma de uno
   (_one) y la de varios (_other); hoy paquetes/textos no las tiene y la función las suma. */
(function () {
  'use strict';

  var TEXTOS = {
    'oficina.marca': 'Coddvisor',

    'oficina.pestana.entrar': 'Entrar | Coddvisor',
    'oficina.pestana.correo': 'Entrar con su correo | Coddvisor',
    'oficina.pestana.codigo': 'Revise su correo | Coddvisor',
    'oficina.pestana.pedir': 'Pedir su acceso | Coddvisor',
    'oficina.pestana.invitacion': 'Su invitación | Coddvisor',
    'oficina.pestana.recuperar': 'Recuperar su clave | Coddvisor',
    'oficina.pestana.clave_nueva': 'Elegir su clave | Coddvisor',
    'oficina.pestana.listo': 'Ya entró | Coddvisor',

    'oficina.vitrina.frase': 'Sepa cuánto gana su negocio, cada día.',
    'oficina.tema.a_dia': 'Modo día',
    'oficina.tema.a_noche': 'Modo noche',

    'oficina.entrar.titulo': 'Entre a su negocio',
    'oficina.entrar.texto': 'Use la cuenta de Google de su negocio o su correo.',
    'oficina.entrar.con_google': 'Entrar con Google',
    'oficina.entrar.con_correo': 'Entrar con su correo',
    'oficina.entrar.o': 'o',
    'oficina.entrar.sin_cuenta': '¿Todavía no tiene cuenta?',
    'oficina.entrar.pedir_acceso': 'Pida su acceso',

    'oficina.correo.titulo': 'Entre con su correo',
    'oficina.correo.volver': 'Otras formas de entrar',
    'oficina.correo.campo': 'Correo',
    'oficina.clave.campo': 'Clave',
    'oficina.clave.mostrar': 'Mostrar',
    'oficina.clave.mostrar_largo': 'Mostrar la clave',
    'oficina.clave.mayusculas': 'Tiene activadas las mayúsculas.',
    'oficina.clave.olvido': '¿Olvidó su clave?',
    'oficina.correo.boton': 'Entrar',

    'oficina.codigo.titulo': 'Revise su correo',
    'oficina.codigo.texto_one': 'Le enviamos un código de 6 números a {correo}. Vence en {minutos} minuto.',
    'oficina.codigo.texto_other': 'Le enviamos un código de 6 números a {correo}. Vence en {minutos} minutos.',
    'oficina.codigo.campo': 'Código',
    'oficina.codigo.campo_ayuda': 'Puede pegarlo de una vez.',
    'oficina.codigo.boton': 'Confirmar',
    'oficina.codigo.reenviar': 'Enviar otro código',
    'oficina.codigo.espere_one': 'Podrá pedir otro en {segundos} segundo.',
    'oficina.codigo.espere_other': 'Podrá pedir otro en {segundos} segundos.',
    'oficina.codigo.reenviado': 'Le enviamos un código nuevo. El anterior ya no vale.',
    'oficina.codigo.otro_correo': 'Usar otro correo',
    'oficina.codigo.no_llega': 'Si no lo ve, revise la carpeta de correo no deseado.',

    'oficina.pedir.titulo': 'Pida su acceso',
    'oficina.pedir.texto': 'Coddvisor se usa por invitación. Cuéntenos de su negocio y le damos acceso.',
    'oficina.pedir.paso_1': 'Nos escribe y nos cuenta qué vende.',
    'oficina.pedir.paso_2': 'Le damos acceso y le llega una invitación a su correo.',
    'oficina.pedir.paso_3': 'Abre la invitación, crea su acceso y entra a su negocio.',
    'oficina.pedir.boton': 'Pedir mi acceso',
    'oficina.pedir.correo': 'Escribirnos por correo',
    'oficina.pedir.volver': 'Volver a entrar',

    'oficina.invitacion.titulo': 'Su acceso está listo',
    'oficina.invitacion.texto': 'Cree su acceso para {correo}. Con él entrará a su negocio.',
    'oficina.invitacion.con_google': 'Crear con Google',
    'oficina.invitacion.con_correo': 'Crear con su correo',
    'oficina.invitacion.mismo_correo': 'Use la cuenta de Google de ese mismo correo.',
    'oficina.invitacion.titulo_vencida': 'Esta invitación ya no vale',
    'oficina.invitacion.texto_vencida': 'Venció o ya se usó. Pídanos otra y se la enviamos a su correo.',

    'oficina.clave_nueva.titulo': 'Elija su clave',
    'oficina.clave_nueva.texto': 'La usará con su correo para entrar.',
    'oficina.clave_nueva.campo': 'Clave nueva',
    'oficina.clave_nueva.ayuda': 'Use {minimo} letras o más, contando los espacios. Una frase sirve, por ejemplo: mi tienda abre a las ocho.',
    'oficina.clave_nueva.faltan_one': 'Le falta {cuantas} letra.',
    'oficina.clave_nueva.faltan_other': 'Le faltan {cuantas} letras.',
    'oficina.clave_nueva.alcanza': 'Ya alcanza el largo.',
    'oficina.clave_nueva.crear': 'Crear mi acceso',
    'oficina.clave_nueva.guardar': 'Guardar la clave nueva',

    'oficina.recuperar.titulo': 'Recupere su clave',
    'oficina.recuperar.texto': 'Escriba su correo. Le enviaremos un código para elegir una clave nueva.',
    'oficina.recuperar.volver': 'Volver a entrar',
    'oficina.recuperar.enviar_codigo': 'Enviar el código',

    'oficina.listo.titulo': 'Ya entró',
    'oficina.listo.texto': 'Le llevamos a su negocio.',
    'oficina.listo.salir': 'Salir',

    'oficina.aviso.sin_red': 'No hay internet. Cuando vuelva, podrá entrar.',

    'oficina.pie.privacidad': 'Privacidad',
    'oficina.pie.ayuda': 'Ayuda',

    // Los errores de entrar: van a identidad.json, porque los responde ese módulo.
    'oficina.errores.correo_vacio': 'Escriba su correo.',
    'oficina.errores.correo_forma': 'Escriba el correo completo, por ejemplo: rosa@gmail.com',
    'oficina.errores.clave_vacia': 'Escriba su clave.',
    'oficina.errores.codigo_incompleto': 'El código tiene 6 números.',
    'oficina.errores.clave_corta': 'Su clave necesita {minimo} letras o más, contando los espacios.',
    'identidad.entrar.errores.sin_invitacion': 'Ese correo todavía no tiene acceso a Coddvisor. Pídalo y le enviamos una invitación.',
    'identidad.entrar.errores.no_corresponde': 'El correo o la clave no corresponden. Revíselos e inténtelo otra vez.',
    'identidad.entrar.errores.codigo_al_correo_no_vale': 'Ese código no corresponde o ya venció. Pida otro y escríbalo.',
    'identidad.entrar.errores.clave_filtrada': 'Esa clave apareció en una filtración de otra página. Por su seguridad, elija otra.',
    'identidad.entrar.errores.google_no_responde_con_correo': 'Google no respondió. Puede entrar con su correo, o intentarlo otra vez en un momento.',
    'identidad.entrar.errores.demasiados_intentos_one': 'Hubo varios intentos que no corresponden. Por seguridad, espere {minutos} minuto o recupere su clave.',
    'identidad.entrar.errores.demasiados_intentos_other': 'Hubo varios intentos que no corresponden. Por seguridad, espere {minutos} minutos o recupere su clave.',
    // Ya existe en identidad.json, con esta misma frase.
    'identidad.errores.sin_red': 'No hay internet. Revise su conexión y vuelva a intentarlo.'
  };

  var plural = new Intl.PluralRules('es-PE');

  /**
   * La frase de una clave, con sus {datos}. Una clave que no existe es una falla, no un texto.
   * Con `cuenta`, elige la forma de uno (_one) o de varios (_other) según ese número.
   */
  function texto(clave, datos, cuenta) {
    var final = clave;
    if (typeof cuenta === 'number') {
      final = clave + '_' + plural.select(cuenta);
      if (!Object.prototype.hasOwnProperty.call(TEXTOS, final)) final = clave + '_other';
    }
    if (!Object.prototype.hasOwnProperty.call(TEXTOS, final)) throw new Error('Falta el texto «' + final + '» en el catálogo.');
    return TEXTOS[final].replace(/\{(\w+)\}/g, function (_, nombre) {
      return datos && nombre in datos ? String(datos[nombre]) : '{' + nombre + '}';
    });
  }

  window.EntrarTextos = { catalogo: TEXTOS, texto: texto };
})();
