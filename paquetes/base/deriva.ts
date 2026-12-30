// La deriva entre las dos fotos (plan del paso 7, D7). Las dos bases nacen
// de lo mismo (lo despachado y lo común) y después cada una suma lo suyo. Lo
// que la lista de destinos marca común o de las cuentas, y las 9 tablas que
// esperan al paso 11, tiene que decir lo mismo en foto/ (la base pública) y en
// foto-gestion/ (la del ERP). Si no, alguien escribió algo de las dos bases en
// la carpeta de una sola, y la otra base real no lo va a recibir.
//
// Compara la foto, no las migraciones: es el resultado, y ya la revisa
// foto.test.ts contra las migraciones de cada base.
import {
  DESTINOS,
  type Dueno,
  duenoDe,
  duenoDeFuncion,
  ESPERAN_AL_PASO_11,
  ROLES as ROLES_DE_UNA_BASE,
} from "./destinos.ts";
import type { Foto } from "./foto.ts";

/**
 * La espera de la app de códigos (RF-NEG-15) vive solo en la base pública
 * (decisión 1 de «Estrenar el segundo paso»): en la del ERP todavía nadie
 * entra. El paso 12 la lleva allá, y con eso se quita de aquí.
 */
const NACIO_CON_LA_ESPERA =
  "nació en la base pública con la espera de la app de códigos (RF-NEG-15; decisión 1 de «Estrenar el segundo paso»); en la base del ERP todavía nadie entra";
const MIRA_LA_ESPERA =
  "mira la app de códigos que espera (RF-NEG-15), que vive solo en la base pública; la del ERP sigue con la versión de antes hasta el paso 12";
const LA_APP_QUE_ESPERA: Readonly<Record<string, string>> = {
  "control.prueba_de_quien_es": NACIO_CON_LA_ESPERA,
  "identidad.anotar_prueba": NACIO_CON_LA_ESPERA,
  "identidad.app_de": NACIO_CON_LA_ESPERA,
  "identidad.comprobar_mi_app": NACIO_CON_LA_ESPERA,
  "identidad.cuidar_la_app": NACIO_CON_LA_ESPERA,
  "identidad.cuidar_la_prueba": NACIO_CON_LA_ESPERA,
  "identidad.dio_con_una_app_que_sirve": NACIO_CON_LA_ESPERA,
  "identidad.empezar_la_espera": NACIO_CON_LA_ESPERA,
  "identidad.exigir_app_que_vale": NACIO_CON_LA_ESPERA,
  "identidad.invito_con_una_app_que_sirve": NACIO_CON_LA_ESPERA,
  "identidad.mi_app": NACIO_CON_LA_ESPERA,
  "identidad.no_fui_yo": NACIO_CON_LA_ESPERA,
  "identidad.poner_app_pendiente": NACIO_CON_LA_ESPERA,
  "identidad.preparar_mi_app": NACIO_CON_LA_ESPERA,
  "identidad.puede_dar_accesos": NACIO_CON_LA_ESPERA,
  "identidad.quitar_la_app": NACIO_CON_LA_ESPERA,
  "identidad.sellar_la_app": NACIO_CON_LA_ESPERA,
  "control.pedido_de_acceso":
    "decidir y responder un pedido leen ahí quién lo pidió y quién lo aceptó, para mirar su app (RF-NEG-15); solo cambian los permisos de lectura, y solo en la base pública",
  "control.segundo_paso": MIRA_LA_ESPERA,
  "identidad.aceptar_invitacion": MIRA_LA_ESPERA,
  "identidad.anotar_mi_segundo_paso": MIRA_LA_ESPERA,
  "identidad.codigo_equivocado": MIRA_LA_ESPERA,
  "identidad.dar_mi_segundo_paso": MIRA_LA_ESPERA,
  "identidad.decidir_pedido": MIRA_LA_ESPERA,
  "identidad.exigir_permiso": MIRA_LA_ESPERA,
  "identidad.mi_codigo_equivocado": MIRA_LA_ESPERA,
  "identidad.pedir_acceso": MIRA_LA_ESPERA,
  "identidad.responder_pedido": MIRA_LA_ESPERA,
  "identidad.ver_invitacion": MIRA_LA_ESPERA,
};

/**
 * Mover la lista del equipo desde el panel (R44 de Talento, RF-TAL-52): sus
 * puertas leen y escriben la invitación, el nombre, el historial y la bandeja,
 * que son tablas de las cuentas y viven solo en la base pública (regla 6 de 02).
 */
const MUEVE_LA_LISTA =
  "lee o escribe la invitación, el nombre o el historial del equipo, que viven solo en la base pública (R44 de Talento); en la del ERP nadie invita a nadie";
const LA_LISTA_DEL_EQUIPO: Readonly<Record<string, string>> = {
  "control.equipo_del_panel_coherente":
    "la función del disparador que ata un lugar a su invitación, que vive solo en la base pública. Su disparador en control.equipo_coddvisor tampoco cuenta: lo nombra",
  "identidad.trabar_invitaciones_de": MUEVE_LA_LISTA,
  "identidad.invitacion_aceptada_con_su_lugar": MUEVE_LA_LISTA,
  "identidad.lo_que_cuelga_de_la_invitacion": MUEVE_LA_LISTA,
  "identidad.recibir_un_lugar_cierra_la_invitacion": `${MUEVE_LA_LISTA}. Su disparador en control.equipo_coddvisor tampoco cuenta: lo nombra`,
  "identidad.revisar_quien_suma": MUEVE_LA_LISTA,
  "identidad.exigir_codigo_del_equipo": MUEVE_LA_LISTA,
  "identidad.enlace_al_equipo": MUEVE_LA_LISTA,
  "identidad.operacion_del_equipo_hecha": MUEVE_LA_LISTA,
  "identidad.anotar_operacion_del_equipo": MUEVE_LA_LISTA,
  "identidad.rol_del_equipo_vigente": MUEVE_LA_LISTA,
  "identidad.exigir_tope_de_invitaciones": MUEVE_LA_LISTA,
  "identidad.invitar_al_equipo": MUEVE_LA_LISTA,
  "identidad.invitacion_que_espera": MUEVE_LA_LISTA,
  "identidad.enviar_otra_vez_al_equipo": MUEVE_LA_LISTA,
  "identidad.cancelar_invitacion_al_equipo": MUEVE_LA_LISTA,
  "identidad.nombre_que_se_muestra": MUEVE_LA_LISTA,
  "identidad.poner_nombre_del_equipo": MUEVE_LA_LISTA,
  "identidad.invitacion_al_equipo_da_acceso": MUEVE_LA_LISTA,
  "identidad.ver_invitacion_al_equipo": MUEVE_LA_LISTA,
  "identidad.aceptar_invitacion_al_equipo": MUEVE_LA_LISTA,
  "identidad.nombre_del_equipo_en_limpio": MUEVE_LA_LISTA,
  "identidad.trabar_a_quien_se_mueve": MUEVE_LA_LISTA,
  "identidad.corregir_nombre_del_equipo": MUEVE_LA_LISTA,
  "identidad.ultima_vez_en_el_equipo": MUEVE_LA_LISTA,
  "identidad.vigentes_del_equipo": MUEVE_LA_LISTA,
  "identidad.nombres_del_equipo": MUEVE_LA_LISTA,
  "identidad.lugar_que_se_mueve": MUEVE_LA_LISTA,
  "identidad.exigir_lugar_abierto": MUEVE_LA_LISTA,
  "identidad.cambiar_rol_del_equipo": MUEVE_LA_LISTA,
  "identidad.quitar_del_equipo": MUEVE_LA_LISTA,
  "identidad.devolver_al_equipo": MUEVE_LA_LISTA,
  "identidad.filas_de_la_lista": MUEVE_LA_LISTA,
  "identidad.personas_del_equipo": MUEVE_LA_LISTA,
  "identidad.invitaciones_al_equipo": MUEVE_LA_LISTA,
  "identidad.historial_del_equipo": MUEVE_LA_LISTA,
  "identidad.cuidar_el_equipo": MUEVE_LA_LISTA,
  "identidad.cancelar_invitaciones_al_equipo": MUEVE_LA_LISTA,
  "identidad.cancelar_lo_que_mando": MUEVE_LA_LISTA,
  "identidad.vino_de_un_pedido": MUEVE_LA_LISTA,
  "identidad.lo_cerrado_no_revive": `${MUEVE_LA_LISTA}. Su disparador en control.alta_permitida tampoco cuenta: lo nombra`,
  "identidad.tomar_correo_al_equipo": MUEVE_LA_LISTA,
  "identidad.anotar_correo_al_equipo": MUEVE_LA_LISTA,
  "identidad.hay_correos_por_mandar": MUEVE_LA_LISTA,
  "identidad.numeros_del_equipo": MUEVE_LA_LISTA,
  "identidad.ya_hizo_en_el_equipo": MUEVE_LA_LISTA,
};

/**
 * La lista cerrada de la deriva: lo de las dos bases que puede decir distinto
 * en sus fotos, con su porqué. Una entrada más se suma aquí, con su porqué, en
 * la misma solicitud. Es a propósito el inventario de lo que el paso 12 tendrá
 * que resolver.
 */
export const DERIVA_PERMITIDA: Readonly<Record<string, string>> = {
  "nucleo.rol_de_puertas":
    "cada base tiene la suya (D5): la del ERP no conoce empleo. Que las dos coincidan en los esquemas que comparten lo exige pruebas/deriva.test.ts",
  // Las dos de 20270104090000_distritos_del_pais.sql (R20 T4, RF-TAL-32): se
  // unió a main antes del paso 7 y ya está en la base pública. Una migración
  // aceptada no se parte ni se edita, así que su tabla, su función y su
  // disparador viven solo en la base pública (D3).
  "nucleo.division_territorial":
    "el catálogo de distritos lo escribió una migración de Talento unida antes del paso 7 (D3); la base del ERP lo recibe cuando el paso 12 decida dónde viven las cuentas",
  "nucleo.distrito_de_la_lista":
    "la función del disparador de distritos llegó en la misma migración que su catálogo, y una migración aceptada no se parte (D3); va con su tabla. Su disparador en nucleo.establecimiento tampoco cuenta: lo nombra",
  "identidad.abrir_negocio":
    "cuenta los negocios de la cuenta contra una fila de identidad.regla, que es de las cuentas y vive en la base pública (regla 6 de 02); en la base del ERP nadie registra un negocio, y sigue con la versión sin tope",
  "control.correccion_del_identificador":
    "una tabla nueva de las cuentas nace en la base pública (regla 6 de 02); la base del ERP no corrige el identificador de nadie",
  "nucleo.anotar_razon_social":
    "la razón social del padrón la guarda la carga de Talento; en la base del ERP nadie la llama",
  "identidad.es_la_duena_principal":
    "la usa corregir el identificador, que solo existe en la base pública",
  "identidad.cambiar_identificador_tributario":
    "escribe en control.correccion_del_identificador, que solo existe en la base pública, y la llama Talento",
  // La ficha del negocio (R46 de Talento, RF-TAL-54).
  "identidad.cambiar_nombre_del_negocio":
    "la llama solo Talento, donde el nombre nuevo de un negocio espera al equipo; en la base del ERP nadie cambia el nombre todavía",
  // Corregir un local (R60 de Talento, RF-TAL-32).
  "identidad.agregar_local":
    "en Talento, un nombre repetido responde con su propio código (CV480); en la base del ERP nadie suma un local todavía, y su índice lo frena igual",
  "identidad.corregir_local_de":
    "la llama solo Talento, que antes mira las citas y los avisos del local; en la base del ERP nadie corrige un local todavía",
  // Entrar con el correo y un código (R47 de Talento): solo existe en Talento.
  "identidad.sumar_google":
    "le suma su Google a una cuenta que nació con un código, y así solo nace en Talento; en la base del ERP ninguna cuenta nace entrando",
  "identidad.es_correo_de_gmail":
    "la usan soltar_google y la vuelta de Google de Talento, donde se entra con un código; solo existe en la base pública",
  "identidad.soltar_google":
    "saca al Google que no asegura el correo cuando alguien entra con un código, y así se entra solo en Talento",
  "identidad.sesion_de_un_google_que_sigue":
    "la función del disparador que frena la sesión de un Google ya soltado: solo se suelta uno en Talento",
  "control.codigo_de_entrada":
    "una tabla nueva de las cuentas nace en la base pública (regla 6 de 02); el ERP tendrá sus propios códigos, con los de su contraseña",
  "identidad.codigo_solo_avanza":
    "la función del disparador de control.codigo_de_entrada, que solo existe en la base pública",
  "identidad.huella_del_correo":
    "puerta o ayuda de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.trabar_codigos_de":
    "puerta o ayuda de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.pedir_codigo":
    "puerta o ayuda de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.segundos_hasta":
    "puerta o ayuda de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.anotar_envio_del_codigo":
    "puerta o ayuda de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.comprobar_codigo":
    "puerta de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.resolver_codigo":
    "puerta de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.anotar_sesion_del_codigo":
    "puerta de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.olvidar_codigos_de":
    "puerta de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.limpiar_codigos":
    "puerta de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.contar_codigos":
    "puerta de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  "identidad.numeros_del_codigo":
    "los números de los códigos para entrar con el correo: sus reglas están solo en la base pública",
  "identidad.correo_en_limpio":
    "puerta o ayuda de los códigos para entrar con el correo, que viven solo en la base pública (control.codigo_de_entrada)",
  // Las tres de 20270119082500_entrada_sin_codigo.sql (R50 de Talento, RF-TAL-06).
  "control.entrada_sin_codigo":
    "qué partes del panel de Talento se abren sin el código de la app: una regla de Talento, y por ahora; en la base del ERP el código se pide siempre",
  "identidad.partes_de_la_entrada":
    "en la base pública lee control.entrada_sin_codigo; en la del ERP no devuelve ninguna parte",
  "identidad.mis_partes_sin_codigo":
    "en la base pública lee control.entrada_sin_codigo; en la del ERP no devuelve ninguna parte",
  // La de 20270119085800_la_sesion_de_la_app.sql (R16 de Talento, RF-TAL-28).
  "identidad.olvidar_cuenta":
    "en la base pública cierra siempre las sesiones de la app; llena tablas de las cuentas, así que solo se reemplaza ahí (regla 6 de 02). En la del ERP no nace ninguna sesión de la app, y sigue con la versión anterior",
  ...LA_APP_QUE_ESPERA,
  // Las de 20270122100000_las_tablas_del_equipo.sql (R44 T2, RF-TAL-52): el
  // equipo de Coddvisor se invita desde el panel de Talento, y en la base del
  // ERP nadie invita a nadie. Una tabla nueva de las cuentas nace en la pública
  // (regla 6 de 02), con las funciones de sus disparadores.
  "control.invitacion_al_equipo":
    "una tabla nueva de las cuentas nace en la base pública; al equipo se invita desde el panel de Talento",
  "control.invitacion_al_equipo_sigue_su_ciclo":
    "la función del disparador de control.invitacion_al_equipo, que solo existe en la base pública",
  "control.nombre_del_equipo":
    "una tabla nueva de las cuentas nace en la base pública; el nombre se muestra en el panel de Talento",
  "control.nombre_del_equipo_solo_se_cierra":
    "la función del disparador de control.nombre_del_equipo, que solo existe en la base pública",
  "control.cambio_del_equipo":
    "una tabla nueva de las cuentas nace en la base pública; es el historial del panel de Talento",
  "control.cambio_solo_vacia_la_persona":
    "la función del disparador de control.cambio_del_equipo, que solo existe en la base pública",
  "control.envio_de_correo":
    "una tabla nueva de las cuentas nace en la base pública; hoy solo manda la invitación al equipo de Talento",
  "control.envio_de_correo_sale_una_vez":
    "la función del disparador de control.envio_de_correo, que solo existe en la base pública",
  // Las puertas y las ayudas de esa lista (R44, T4 a T15), en 20270210….
  ...LA_LISTA_DEL_EQUIPO,
  // R21 de Talento, solicitud 3 (RF-TAL-16).
  "identidad.olvidar_local_de":
    "llena tablas de las cuentas (el local, su operación), que viven en la base pública (regla 6 de 02). La base del ERP tiene la forma del local olvidado, pero no lo olvida ella: recibe el olvido en la ficha, con el paso 12",
  "identidad.olvidar_locales":
    "la puerta de borrar la dirección, que llena las invitaciones y las operaciones de las cuentas; el ERP no la ofrece hasta el paso 12, y entonces la suma con su propia migración",
  "empleo.cita_antes_de_mover_el_local":
    "la función de un disparador del local que mira las citas de Talento: en la base del ERP no hay citas",
  "empleo.vaciar_lo_del_local":
    "la función de un disparador del local que vacía lo que Talento guardó de él: en la base del ERP no existe",
  "empleo.al_olvidar_un_local":
    "lo que Talento hace cuando un local se olvida: cierra avisos, cancela citas y lo anota en control.olvido. Su disparador en nucleo.establecimiento tampoco cuenta: lo nombra",
  // R21 de Talento, solicitud 4 (RF-TAL-16).
  "control.anotar_acceso_retirado":
    "anota en control.acceso_retirado, que es de Talento y solo existe en la base pública",
  "control.acceso_ya_retirado":
    "lee control.acceso_retirado, que es de Talento y solo existe en la base pública",
  "identidad.anotar_membresia_retirada":
    "la función del disparador de identidad.membresia que anota en control.acceso_retirado, que solo existe en la base pública. Su disparador tampoco cuenta: lo nombra",
  "identidad.anotar_rol_retirado":
    "la función del disparador de identidad.asignacion que anota en control.acceso_retirado, que solo existe en la base pública. Su disparador tampoco cuenta: lo nombra",
  "control.anotar_lugar_cerrado":
    "la función del disparador de control.equipo_coddvisor que anota en control.acceso_retirado, que solo existe en la base pública. Su disparador tampoco cuenta: lo nombra",
  "identidad.cerrar_lugar_del_equipo_de":
    "llena una tabla de las cuentas (el equipo de Coddvisor), que vive en la base pública (regla 6 de 02): vuelve a cerrar un lugar del equipo que una copia restaurada devolvió abierto",
  "identidad.quitar_acceso_de":
    "llena tablas de las cuentas (la membresía, sus roles y sus invitaciones), que viven en la base pública (regla 6 de 02): vuelve a quitar el acceso que una copia restaurada devolvió",
  "identidad.cancelar_invitacion_de":
    "llena tablas de las cuentas (la invitación y su alta), que viven en la base pública (regla 6 de 02)",
  "identidad.cancelar_invitacion":
    "en la base pública cancela con identidad.cancelar_invitacion_de; llena tablas de las cuentas, así que solo se reemplaza ahí (regla 6 de 02). Hace lo mismo que la versión anterior, que es la que sigue en la del ERP",
  "identidad.cancelar_invitaciones_pendientes":
    "llena tablas de las cuentas (la invitación y su alta), que viven en la base pública (regla 6 de 02): cancela las que una copia restaurada devolvió pendientes",
  "identidad.cerrar_todas_las_sesiones":
    "llena una tabla de las cuentas (la sesión), que vive en la base pública (regla 6 de 02): cierra las que una copia restaurada devolvió abiertas",
  // R53 de Talento (RF-TAL-60).
  "empleo.al_sumarse_a_un_negocio":
    "lo que Talento hace cuando una cuenta entra a trabajar en un negocio: frena o retira lo suyo de quien busca trabajo. Su disparador en identidad.membresia tampoco cuenta: lo nombra",
  "identidad.cambiar_situacion":
    "en la base pública suspende y da de baja con identidad.quitar_acceso_de; llena tablas de las cuentas, así que solo se reemplaza ahí (regla 6 de 02). Hace lo mismo que la versión anterior, que es la que sigue en la del ERP",
};

/**
 * Los roles que el retiro de Talento quita de la base del ERP, con sus
 * permisos. Antes de comparar se quitan de las dos fotos: su nombre, no la
 * línea, porque la foto junta varios roles en una línea.
 */
export const ROLES_QUE_EL_RETIRO_QUITA: Readonly<Record<string, string>> = {
  coddvisor_puertas_empleo:
    "es el rol de las puertas de Talento; el retiro lo quita con drop owned by, y con él sus permisos en nucleo, identidad, configuracion y control",
};

/** Lo que se compara: lo de las dos bases y lo de las cuentas, que hoy también está en las dos. */
const SE_COMPARA: readonly Dueno[] = ["comun", "cuentas"];

/** El archivo de los roles en la foto. */
const ROLES = "roles";

const INICIO_DE_TABLA = /^-- tabla ([a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*) \(/;
const INICIO_DE_OTRA = /^-- (vista|dominio|tipo) ([a-z_][a-z0-9_]*)\b/;
const INICIO_DE_ESQUEMA = /^-- esquema ([a-z_][a-z0-9_]*)\b/;
const DUENO_DE_FUNCION = /^-- dueño: [^;]*; la ejecutan: /;
const CREA_FUNCION =
  /^CREATE OR REPLACE (?:FUNCTION|PROCEDURE) ([a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*)\((.*)\)$/;

/**
 * Parte una foto en sus objetos: «esquema x», «tabla x.y», «funcion x.y(args)»,
 * «vista x.y», «dominio x.y» y «tipo x.y», cada uno con su texto. Una función
 * empieza en la línea de su comentario, la que va antes de «-- dueño:». El
 * archivo de los roles no entra: se compara aparte, línea por línea.
 */
export function unidadesDe(foto: Foto): Map<string, string> {
  const unidades = new Map<string, string>();
  for (const [esquema, texto] of foto) {
    if (esquema === ROLES) continue;
    const lineas = texto.split("\n");
    const inicios: { i: number; clave: string }[] = [];
    lineas.forEach((l, i) => {
      const tabla = INICIO_DE_TABLA.exec(l);
      const otra = INICIO_DE_OTRA.exec(l);
      const delEsquema = INICIO_DE_ESQUEMA.exec(l);
      const crea = DUENO_DE_FUNCION.test(l) ? CREA_FUNCION.exec(lineas[i + 1] ?? "") : null;
      if (tabla) inicios.push({ i, clave: `tabla ${tabla[1]}` });
      else if (otra) inicios.push({ i, clave: `${otra[1]} ${esquema}.${otra[2]}` });
      else if (delEsquema) inicios.push({ i, clave: `esquema ${delEsquema[1]}` });
      else if (crea) inicios.push({ i: i - 1, clave: `funcion ${crea[1]}(${crea[2]})` });
    });
    inicios.forEach(({ i, clave }, n) => {
      const fin = inicios[n + 1]?.i ?? lineas.length;
      unidades.set(clave, lineas.slice(i, fin).join("\n").trimEnd());
    });
  }
  return unidades;
}

/**
 * Los roles que no se comparan: los que el retiro quita y los de una sola
 * base (ROLES de destinos.ts). Cada base tiene los suyos, con sus permisos.
 */
const sinComparar = (deUnaBase: readonly string[]) => [
  ...new Set([...Object.keys(ROLES_QUE_EL_RETIRO_QUITA), ...deUnaBase]),
];

/**
 * Un texto de la foto sin los disparadores que ejecutan una función de la
 * lista cerrada: el disparador de una función permitida no hace derivar la
 * tabla donde vive, y lo demás de esa tabla se sigue comparando. Otra línea que
 * nombra esa función sí cuenta, y un nombre que solo empieza igual
 * (nucleo.distrito_de_la_lista_vieja) no es el de la lista.
 */
function sinLosDisparadoresPermitidos(texto: string): string {
  return texto
    .split("\n")
    .filter((linea) => {
      const llama =
        /^CREATE TRIGGER .* EXECUTE FUNCTION ([a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*)\(/.exec(linea);
      return !(llama?.[1] !== undefined && llama[1] in DERIVA_PERMITIDA);
    })
    .join("\n");
}

/** Un texto de la foto sin los roles que no se comparan (D7). */
function sinLosRolesDelRetiro(texto: string, roles: readonly string[]): string {
  const salida: string[] = [];
  for (const linea of texto.split("\n")) {
    // Una línea que da permisos solo a uno de ellos sale entera.
    if (
      roles.some(
        (r) =>
          linea.startsWith(`-- permisos de ${r}:`) ||
          linea.startsWith(`-- permisos de ${r} sobre `),
      )
    )
      continue;
    const esquema = /^(-- permisos del esquema: )(.*)$/.exec(linea);
    if (esquema) {
      const quedan = [...(esquema[2] ?? "").matchAll(/([a-z_][a-z0-9_]*): ([A-Z]+(?:, [A-Z]+)*)/g)]
        .filter((m) => !roles.includes(m[1] ?? ""))
        .map((m) => m[0]);
      salida.push(`${esquema[1]}${quedan.length > 0 ? quedan.join(", ") : "nadie"}`);
      continue;
    }
    const ejecutan = /^(-- dueño: [^;]*; la ejecutan: )(.*)$/.exec(linea);
    if (ejecutan) {
      const quedan = (ejecutan[2] ?? "").split(", ").filter((q) => !roles.includes(q));
      salida.push(`${ejecutan[1]}${quedan.length > 0 ? quedan.join(", ") : "solo su dueño"}`);
      continue;
    }
    salida.push(linea);
  }
  return salida.join("\n");
}

/** El archivo de los roles sin los que no se comparan: un bloque por rol, sin los que los nombran. */
function rolesSinLosDelRetiro(texto: string, roles: readonly string[]): string[] {
  return texto
    .split("\n")
    .filter((l) => l.trim() !== "" && !roles.some((r) => new RegExp(String.raw`\b${r}\b`).test(l)));
}

/** De quién es un objeto de la foto, según la lista de destinos. */
function duenoDeUnidad(clave: string): Dueno | undefined {
  const [tipo = "", nombre = ""] = clave.split(" ");
  if (tipo === "esquema") return DESTINOS[nombre]?.dueno;
  const [esquema = "", resto = ""] = nombre.split(".");
  if (tipo === "funcion") return duenoDeFuncion(esquema, resto.slice(0, resto.indexOf("(")));
  return duenoDe(esquema, resto);
}

const nombreDe = (clave: string) => (clave.split(" ")[1] ?? "").replace(/\(.*$/, "");

/**
 * Dónde se escribe lo que derivó. Las funciones de las cuentas y lo común van
 * en migraciones-comun/ (regla 6 de 02); una tabla, un esquema o un tipo de
 * las cuentas cambia solo en la base pública, con su línea en la lista
 * cerrada (D7); y las 9 que esperan al paso 11 se corrigen en lo común.
 */
function adondeVa(clave: string): string {
  if (ESPERAN_AL_PASO_11.includes(nombreDe(clave)))
    return "las 9 que esperan al paso 11 se corrigen en migraciones-comun/";
  if (!clave.startsWith("funcion ") && duenoDeUnidad(clave) === "cuentas")
    return "lo de las cuentas cambia solo en migraciones-talento-comunidad/ y suma su línea a DERIVA_PERMITIDA, con su porqué (D7)";
  return "lo de las dos bases va en migraciones-comun/";
}

/** Si el objeto se compara entre las dos fotos. */
function seCompara(clave: string): boolean {
  if (nombreDe(clave) in DERIVA_PERMITIDA) return false;
  const d = duenoDeUnidad(clave);
  return (
    (d !== undefined && SE_COMPARA.includes(d)) || ESPERAN_AL_PASO_11.includes(nombreDe(clave))
  );
}

/**
 * Lo que deriva entre la foto de la base pública y la del ERP, un renglón por
 * objeto. Vacío si lo de las dos bases dice lo mismo en las dos. `deUnaBase`
 * son los roles de una sola base; solo una prueba la cambia.
 */
export function derivaEntreLasFotos(
  publica: Foto,
  erp: Foto,
  deUnaBase: readonly string[] = Object.keys(ROLES_DE_UNA_BASE),
): string[] {
  const faltas: string[] = [];
  const roles = sinComparar(deUnaBase);
  const dePublica = unidadesDe(publica);
  const delErp = unidadesDe(erp);
  const claves = [...new Set([...dePublica.keys(), ...delErp.keys()])].filter(seCompara).sort();
  for (const clave of claves) {
    const p = dePublica.get(clave);
    const e = delErp.get(clave);
    if (e === undefined) {
      faltas.push(`${clave}: está en foto/ y falta en foto-gestion/; ${adondeVa(clave)}`);
    } else if (p === undefined) {
      faltas.push(`${clave}: está en foto-gestion/ y falta en foto/; ${adondeVa(clave)}`);
    } else {
      const lp = sinLosDisparadoresPermitidos(sinLosRolesDelRetiro(p, roles)).split("\n");
      const le = sinLosDisparadoresPermitidos(sinLosRolesDelRetiro(e, roles)).split("\n");
      let i = 0;
      while (i < lp.length && i < le.length && lp[i] === le[i]) i++;
      if (i < lp.length || i < le.length) {
        faltas.push(
          `${clave}: dice distinto en foto/ y en foto-gestion/ (línea ${i + 1}: «${lp[i] ?? ""}» y «${le[i] ?? ""}»); ${adondeVa(clave)}, o se suma a DERIVA_PERMITIDA con su porqué`,
        );
      }
    }
  }
  const rolesP = rolesSinLosDelRetiro(publica.get(ROLES) ?? "", roles);
  const rolesE = rolesSinLosDelRetiro(erp.get(ROLES) ?? "", roles);
  const sumarlo = "si el rol es de una sola base, súmelo a ROLES de destinos.ts con su dueño";
  for (const l of rolesP.filter((x) => !rolesE.includes(x)))
    faltas.push(`roles: «${l}» está en foto/ y falta en foto-gestion/; ${sumarlo}`);
  for (const l of rolesE.filter((x) => !rolesP.includes(x)))
    faltas.push(`roles: «${l}» está en foto-gestion/ y falta en foto/; ${sumarlo}`);
  return faltas;
}
