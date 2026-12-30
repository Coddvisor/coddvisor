// El verificador: recorre el catálogo de PostgreSQL y dice qué rompe las reglas
// de arquitectura/bases/02-base-de-datos.md. Lee el catálogo, no una lista
// escrita a mano: una tabla nueva queda revisada sin tocar este archivo. No
// confía en nucleo.preparar_tabla ni en el registro: mira el resultado real.
//
// Hoy revisa lo que la primera migración ya puede romper. Crece con cada regla
// que se vuelve posible romper (tbls y Squawk llegan con PostgreSQL en Docker).

import type { Base } from "./bases.ts";
import { duenoDe, duenoDeFuncion, existeEn } from "./destinos.ts";

/** Hace una consulta y devuelve sus filas. */
export type Consultar = <T>(sql: string) => Promise<T[]>;

/**
 * Los esquemas de proveedor (02-base-de-datos.md, «Esquemas de proveedor»,
 * pendiente de la aprobación de un administrador): el de una herramienta de
 * terceros cuyo SQL entra tal cual en una migración nuestra, con su versión
 * fija. Sus tablas no pasan por nucleo.preparar_tabla y el verificador no les
 * pide nuestras reglas; solo que ningún rol de la aplicación ni PUBLIC las
 * toque. Agregar uno es cambiar esta lista y 02 en la misma solicitud, con su
 * porqué, y lo aprueba un administrador. Un esquema que no figura aquí cumple
 * todas las reglas.
 */
export const ESQUEMAS_DE_PROVEEDOR: readonly string[] = [
  // pgmq, la cola de los trabajos en la base (20261226090000_pgmq.sql; plan
  // de R9 de Talento, decisión 4). Reemplazó a trabajos, el esquema de
  // pg-boss, que se quitó en 20261228090000_sin_pg_boss.sql (R9, T18 y T19).
  "pgmq",
];
const DE_PROVEEDOR = ESQUEMAS_DE_PROVEEDOR.map((e) => `'${e}'`).join(", ");

/**
 * Las extensiones de la base (02-base-de-datos.md, «Extensiones de la base»):
 * viven en el esquema extensions, como en Supabase, y lo que traen no es
 * nuestro, así que no lleva nuestras reglas. Una relación, función, tipo,
 * operador, clase de operadores o colación nuestra en ese esquema, que no
 * traiga una extensión de la lista, es una falta. Agregar una es cambiar esta lista y 02 en la misma
 * solicitud, con su porqué.
 */
export const EXTENSIONES_DE_LA_BASE: readonly string[] = [
  // Las exclusiones de vigencias: los tramos del plan de un negocio
  // (20261220090000_reglas_del_aviso_y_del_reporte.sql).
  "btree_gist",
];
const ESQUEMA_DE_EXTENSIONES = "extensions";
const DE_EXTENSION = EXTENSIONES_DE_LA_BASE.map((e) => `'${e}'`).join(", ") || "''";

/**
 * Los nombres de columna que casi siempre guardan datos de una persona
 * (BD-13). Una columna con uno de estos nombres dice en su comentario si lo
 * es: [personal] o [sensible], o [no personal] cuando de verdad no lo es. Sin
 * esa marca, el inventario de datos personales no la ve (RNF-PRI-06). Es la
 * lista de sistema/ (sistema/base-de-datos/verificador/configuracion.mjs,
 * nombresDeDatoPersonal): un nombre nuevo se suma en las dos. Un dato de una
 * persona con un nombre que no está aquí (el nombre de un local, una huella)
 * lo pide la pregunta de 06-antes-de-unir.md en la revisión.
 */
export const NOMBRES_DE_DATO_PERSONAL: readonly string[] = [
  "celular",
  "telefono",
  "correo",
  "email",
  "numero_documento",
  "fecha_nacimiento",
  "direccion",
  "domicilio",
  "sueldo",
  "remuneracion",
  "nombres",
  "apellidos",
  "apellido_paterno",
  "apellido_materno",
  "cuenta_bancaria",
  "foto",
  "firma",
];

/** Lo que hay en un esquema de proveedor, como lo lee el catálogo. */
export interface ObjetosDeProveedor {
  /**
   * Sus relaciones de toda clase (tablas, tablas particionadas, vistas,
   * vistas materializadas, tablas foráneas, secuencias y tipos compuestos),
   * por nombre. Sin los índices, que van con su tabla. Una tabla que hereda
   * de otra del esquema cuenta como cualquiera: pgmq no crea ninguna (hasta
   * R9, las particiones de pg-boss se saltaban, y la excepción dejaba pasar
   * toda herencia).
   */
  readonly relaciones: readonly string[];
  /** Sus funciones y procedimientos por firma: nombre(argumentos), como pg_get_function_identity_arguments. */
  readonly funciones: readonly string[];
  /** Los disparadores que no crea el propio PostgreSQL, como tabla.disparador. */
  readonly disparadores: readonly string[];
}

/**
 * Lo que crea, tal cual, la herramienta de cada esquema de proveedor.
 * Cualquier otra relación, otra firma de función o un disparador en ese
 * esquema es una falta: no pasa por nuestras reglas y nadie la revisa.
 * paquetes/base/pruebas/pgmq-sql.test.ts aplica el SQL de pgmq de su
 * versión fija y compara lo que queda (leerEsquemaDeProveedor) con esta
 * lista.
 */
export const OBJETOS_DE_PROVEEDOR: Readonly<Record<string, ObjetosDeProveedor>> = {
  // paquetes/base/pruebas/pgmq-sql.test.ts fija el SQL de pgmq 1.5.1 por su
  // huella. q_trabajos, su secuencia y a_trabajos los crea pgmq.create
  // ('trabajos'), en la misma migración: la cola y su archivo.
  pgmq: {
    relaciones: [
      "a_trabajos",
      "message_record",
      "meta",
      "metrics_result",
      "q_trabajos",
      "q_trabajos_msg_id_seq",
      "queue_record",
    ],
    funciones: [
      "_belongs_to_pgmq(table_name text)",
      "_ensure_pg_partman_installed()",
      "_extension_exists(extension_name text)",
      "_get_partition_col(partition_interval text)",
      "_get_pg_partman_major_version()",
      "_get_pg_partman_schema()",
      "archive(queue_name text, msg_id bigint)",
      "archive(queue_name text, msg_ids bigint[])",
      "convert_archive_partitioned(table_name text, partition_interval text, retention_interval text, leading_partition integer)",
      "create(queue_name text)",
      "create_non_partitioned(queue_name text)",
      "create_partitioned(queue_name text, partition_interval text, retention_interval text)",
      "create_unlogged(queue_name text)",
      "delete(queue_name text, msg_id bigint)",
      "delete(queue_name text, msg_ids bigint[])",
      "detach_archive(queue_name text)",
      "drop_queue(queue_name text)",
      "drop_queue(queue_name text, partitioned boolean)",
      "format_table_name(queue_name text, prefix text)",
      "list_queues()",
      "metrics(queue_name text)",
      "metrics_all()",
      "pop(queue_name text)",
      "purge_queue(queue_name text)",
      "read(queue_name text, vt integer, qty integer, conditional jsonb)",
      "read_with_poll(queue_name text, vt integer, qty integer, max_poll_seconds integer, poll_interval_ms integer, conditional jsonb)",
      "send(queue_name text, msg jsonb)",
      "send(queue_name text, msg jsonb, delay integer)",
      "send(queue_name text, msg jsonb, delay timestamp with time zone)",
      "send(queue_name text, msg jsonb, headers jsonb)",
      "send(queue_name text, msg jsonb, headers jsonb, delay integer)",
      "send(queue_name text, msg jsonb, headers jsonb, delay timestamp with time zone)",
      "send_batch(queue_name text, msgs jsonb[])",
      "send_batch(queue_name text, msgs jsonb[], delay integer)",
      "send_batch(queue_name text, msgs jsonb[], delay timestamp with time zone)",
      "send_batch(queue_name text, msgs jsonb[], headers jsonb[])",
      "send_batch(queue_name text, msgs jsonb[], headers jsonb[], delay integer)",
      "send_batch(queue_name text, msgs jsonb[], headers jsonb[], delay timestamp with time zone)",
      "set_vt(queue_name text, msg_id bigint, vt integer)",
      "validate_queue_name(queue_name text)",
    ],
    disparadores: [],
  },
};

/** Lee del catálogo lo que hay en un esquema (de proveedor), en orden. */
export async function leerEsquemaDeProveedor(
  consultar: Consultar,
  esquema: string,
): Promise<ObjetosDeProveedor> {
  if (!/^\w+$/.test(esquema)) throw new Error(`Esquema inválido: ${esquema}`);
  const nombres = async (sql: string) =>
    (await consultar<{ nombre: string }>(sql)).map((f) => f.nombre).sort();
  return {
    relaciones: await nombres(
      `select c.relname as nombre from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = '${esquema}' and c.relkind not in ('i', 'I')`,
    ),
    funciones: await nombres(
      `select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as nombre
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = '${esquema}'`,
    ),
    disparadores: await nombres(
      `select c.relname || '.' || t.tgname as nombre from pg_trigger t
         join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = '${esquema}' and not t.tgisinternal and t.tgparentid = 0`,
    ),
  };
}

/**
 * Las puertas que abren la puerta firmada sin negocio (BD-14; R11 de
 * Talento): ven lo de una persona en todos los negocios a la vez. Cada una
 * dice por qué no puede ser del negocio. Una puerta más que abre sin negocio
 * se agrega aquí, con su porqué, en la misma solicitud; un nombre que ya no
 * abre sin negocio se quita.
 */
export const APERTURAS_SIN_NEGOCIO: Readonly<Record<string, string>> = {
  "empleo.retirar_postulacion_de":
    "la persona retira su postulación a cualquier negocio: lee su postulación sin saber de qué negocio es, y después firma ese negocio para vaciarla",
  "empleo.olvidar_persona":
    "reconoce el mismo pedido de olvidar por su op_id y lo anota sin la cuenta (RF-TAL-16): la fila no es de nadie; la abre para esa consulta, que da un sí o un no, y para agregar esa fila",
  "empleo.olvidar_persona_de":
    "olvidar a una persona vacía lo suyo en todos los negocios a los que postuló",
  "empleo.operacion_de_persona_hecha":
    "reconoce el op_id de un pedido que ya se olvidó, cuya fila no tiene cuenta y no es de nadie (RF-TAL-16); la abre para una sola consulta, que da un sí o un no, nunca una fila",
  "empleo.volver_a_olvidar":
    "después de restaurar una copia de la base mira si a una persona de la lista todavía le queda algo en Talento, en cualquier negocio (RF-TAL-16, R21); solo devuelve cuántas fueron",
  "empleo.olvidos_pendientes":
    "después de restaurar una copia, mira si a alguna persona ya olvidada le queda algo; devuelve solo cuántas (RF-TAL-16)",
  "empleo.trabajo_anonimizar_vencidos":
    "el trabajo de cada noche vacía las postulaciones vencidas de todos los negocios",
  "empleo.trabajo_borrar_perfiles":
    "el trabajo que borra el perfil de la dueña de un negocio pasada su fecha (RF-TAL-60, R53); solo toca perfiles y guardados de perfil, y devuelve cuántos",
  "empleo.trabajo_negocios_por_revisar":
    "el trabajo que revisa el RUC busca, entre todos los negocios, los que tienen a alguien en Me interesa (R8 de Talento); solo devuelve ids de negocios, nunca una postulación ni una cuenta",
  "empleo.cifras_de_talento":
    "las cifras del equipo de Coddvisor cuentan las postulaciones de todos los negocios (RF-TAL-24, R13); solo devuelve sumas, nunca una fila, un nombre ni un id",
};

/**
 * Las funciones que piden una parte del panel del equipo que se abre sin el
 * código de la app, solo con la entrada (control.entrada_sin_codigo; R50 de
 * Talento, RF-TAL-25): «cola» y «cifras», o la que les pasen. Cada una dice por
 * qué puede. Lo que da accesos, cambia quién entra o muestra los datos de una
 * persona no va aquí: pide su propia parte, que nace pidiendo el código. Una
 * más se agrega con su porqué, en la misma solicitud; una que ya no pide una
 * parte así se quita.
 */
export const ABRE_SIN_EL_CODIGO: Readonly<Record<string, string>> = {
  "empleo.revisar_equipo": "la pregunta por la parte «cola», que usan las de abajo",
  "empleo.equipo_ve":
    "pregunta por la parte que le pasa el servidor antes de revisar el pedido; no lee ni cambia nada",
  "empleo.cifras_de_talento": "las cifras son solo sumas, sin ningún nombre ni id",
  "empleo.cola_del_equipo": "la lista de lo que espera revisión: el puesto y el distrito",
  "empleo.leer_caso": "un caso que se revisa, con su aviso y su empresa; anota la lectura",
  "empleo.resolver_revision": "aprobar o no un aviso es revisar (RF-TAL-06); anota quién",
  "empleo.verificar_direccion_del_local":
    "marcar la dirección de un local es parte de revisar (RF-TAL-14); anota quién",
  "empleo.negocios_del_equipo":
    "la lista de negocios, sin su RUC ni su dirección; anota la lectura",
  "empleo.cambios_de_ficha_del_equipo":
    "dice que un negocio cambió su nombre o su frase, no cuál ni qué escribió (RF-TAL-54)",
  "empleo.leer_cambio_de_ficha":
    "el nombre o la frase nuevos de un negocio, con su RUC si es de una empresa, como un caso; anota la lectura",
  "empleo.resolver_cambio_de_ficha":
    "aprobar o no un nombre o una frase es revisar (RF-TAL-06); anota quién",
  "empleo.mensajes_del_equipo":
    "dice que llegó un mensaje y su asunto, no quién escribió ni qué (RF-TAL-47)",
};

/** Las partes del panel que control.entrada_sin_codigo deja abrir sin el código. */
const PARTES_SIN_CODIGO: readonly string[] = ["cola", "cifras", "negocios"];

/**
 * Las que saben de la persona del equipo sin preguntar la parte, cada una con su
 * porqué: la firman o la leen, contestan la pregunta, o son de su propia cuenta.
 */
const SIN_PREGUNTAR_LA_PARTE: Readonly<Record<string, string>> = {
  "nucleo.equipo_actual": "lee la firma",
  "nucleo.equipo_sistema_actual": "lee la firma",
  "nucleo.partes_abiertas_del_equipo": "lee la firma",
  "nucleo.firmar_equipo": "firma",
  "nucleo.firmar_equipo_de": "firma",
  "nucleo.firmar_partes_del_equipo": "firma",
  "portero.abrir_equipo_de": "abre a la persona, antes de que haya una parte",
  "identidad.equipo_puede": "contesta la pregunta",
  "identidad.mis_partes_sin_codigo": "dice qué ofrecer a la propia cuenta; no abre nada",
  "identidad.responder_pedido": "la persona responde el pedido de acceso que es para ella",
  "identidad.segundo_paso_de_la_cuenta": "la app de códigos de la propia cuenta",
  "identidad.anotar_segundo_paso": "la app de códigos de la propia cuenta",
  "identidad.dar_segundo_paso": "la app de códigos de la propia cuenta",
  "identidad.codigo_equivocado": "la app de códigos de la propia cuenta",
  "identidad.exigir_codigo_del_equipo":
    "gasta el código de la propia app; la parte la pregunta la puerta que la llama",
  "identidad.operacion_del_equipo_hecha":
    "lee una operación ya hecha por la propia cuenta; la parte la pregunta la puerta que la llama",
  "identidad.anotar_operacion_del_equipo":
    "anota una operación de la propia cuenta; la parte la pregunta la puerta que la llama",
};

/** Las formas de saber que alguien es del equipo: la persona abierta, su firma, o si una cuenta lo es. */
const SABE_DEL_EQUIPO =
  /\bequipo_(?:sistema_)?actual\b|coddvisor\.equipo|\bes_del_equipo(?:_en)?\b|\bmis_partes_del_equipo\b/i;

/** Una función con su cuerpo, como lo guarda el catálogo. */
interface Cuerpo {
  readonly donde: string;
  readonly cuerpo: string;
}

/**
 * RF-TAL-25: quién mira a la persona del equipo sin preguntar la parte, y quién
 * pide una parte que se abre sin el código. Sigue las llamadas: una función que
 * llama a otra que pide la parte, también la pide. Para señalar mira el cuerpo
 * entero; para dar por hecha la pregunta, sin sus comentarios. No ve un nombre
 * armado en SQL dinámico, ni a quien lea la tabla control.equipo_coddvisor directo.
 */
function partesDelEquipo(funciones: readonly Cuerpo[]) {
  const sinComentarios = (c: string) =>
    c.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/--[^\n]*/g, " ");
  const llamaA = (nombre: string) => {
    const [esquema = "", funcion = ""] = nombre.split(".");
    return new RegExp(String.raw`\b${esquema}"?\s*\.\s*"?${funcion}"?\s*\(`, "i");
  };
  /** Las que cumplen, y las que llaman a una que cumple. */
  const conQuienesLlaman = (lista: readonly Cuerpo[], cumple: (cuerpo: string) => boolean) => {
    const son = new Set(lista.filter((f) => cumple(f.cuerpo)).map((f) => f.donde));
    for (let antes = -1; antes !== son.size; ) {
      antes = son.size;
      const llamadas = [...son].map(llamaA);
      for (const f of lista) if (llamadas.some((r) => r.test(f.cuerpo))) son.add(f.donde);
    }
    return son;
  };
  // Una pregunta por una parte con código dice su nombre entero, en un texto.
  const conCodigo = new RegExp(
    String.raw`equipo_puede"?\s*\(\s*'(?!(?:${PARTES_SIN_CODIGO.join("|")})')[a-z_]+'\s*(?:::\s*text\s*)?\)`,
    "gi",
  );
  const preguntan = conQuienesLlaman(
    funciones.map((f) => ({ ...f, cuerpo: sinComentarios(f.cuerpo) })),
    (c) => /\bequipo_puede\b/i.test(c),
  );
  return {
    sinPreguntar: funciones
      .filter(
        (f) =>
          SABE_DEL_EQUIPO.test(f.cuerpo) &&
          !Object.hasOwn(SIN_PREGUNTAR_LA_PARTE, f.donde) &&
          !preguntan.has(f.donde),
      )
      .map((f) => f.donde),
    abrenSinCodigo: conQuienesLlaman(funciones, (c) =>
      /\bequipo_puede\b/i.test(c.replace(conCodigo, " ")),
    ),
  };
}

/**
 * BD-03: una tabla de control no apunta a una común, a un catálogo, a una tabla
 * de custodia ni a una de persona. Una clave foránea traba la fila apuntada y
 * le deja una marca (su xmax) que la aplicación puede leer; lo que la tabla de
 * control necesita de allí lo comprueba la puerta que escribe. Cada excepción
 * dice por qué no delata nada. Una más se agrega aquí con su porqué, en la
 * misma solicitud; una clave que ya no existe se quita.
 */
export const CONTROL_QUE_APUNTA_FUERA: Readonly<Record<string, string>> = {
  "control.aviso_publicado_de.aviso_publicado_de_aviso_fkey":
    "la escribe el mismo negocio al publicar, que ya traba su propio aviso",
  "control.cancelacion_del_negocio.cancelacion_del_negocio_entrevista_fkey":
    "la misma transacción que cancela ya traba la entrevista",
  "control.postulacion_vista.postulacion_vista_postulacion_fkey":
    "la primera vista ya se muestra como vista_primera_en: la marca no dice nada nuevo",
};

// Los esquemas del propio PostgreSQL y los de proveedor. Los de Supabase
// (auth, storage y los demás) se suman aquí cuando las pruebas corran contra
// su imagen.
const PROPIO = (n: string) =>
  `${n}.nspname not in ('pg_catalog', 'information_schema', '${ESQUEMA_DE_EXTENSIONES}', ${DE_PROVEEDOR}) and ${n}.nspname not like 'pg\\_%'`;
/**
 * Tablas de control que solo se anexan: llevan los candados de un libro. El
 * registro de tablas también (D13 del paso 7): solo una migración que contrae
 * borra sus filas, las de lo que ella misma retira, apagando y volviendo a
 * encender su candado en la misma transacción. La lista de olvidados, desde R21
 * de Talento: si una fila se pudiera cambiar o borrar, restaurar una copia
 * devolvería a quien pidió que lo olvidaran (RF-TAL-16). Los accesos retirados,
 * por lo mismo: restaurar una copia devolvería un acceso ya quitado. Las
 * versiones de un caso, desde R34: si se pudieran cambiar, el equipo decidiría
 * sobre un texto que nadie reportó (RF-TAL-17).
 */
export const TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN = [
  "control.acceso_retirado",
  "control.migracion_aplicada",
  "control.olvido",
  "control.version_del_caso",
  "nucleo.tabla_registrada",
] as const;

const NOMBRE = `n.nspname || '.' || c.relname`;
/** El search_path de toda función nuestra, como lo guarda pg_proc.proconfig (BD-14). */
const SEARCH_PATH = "'search_path=pg_catalog, pg_temp'";

// Lo que cada clase da a cada rol (02, «Las siete clases»). Lo mismo que hace
// preparar_tabla, escrito aparte para no confiar en ella.
const PERMISOS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  raiz: { coddvisor_app: "SELECT", coddvisor_libros: "SELECT" },
  negocio: { coddvisor_app: "INSERT,SELECT,UPDATE", coddvisor_libros: "SELECT" },
  custodia: { coddvisor_app: "SELECT", coddvisor_libros: "SELECT" },
  comun: { coddvisor_app: "SELECT", coddvisor_libros: "" },
  libro: { coddvisor_app: "SELECT", coddvisor_libros: "INSERT,SELECT" },
  catalogo: { coddvisor_app: "SELECT", coddvisor_libros: "SELECT" },
  control: { coddvisor_app: "", coddvisor_libros: "" },
  persona: { coddvisor_app: "SELECT", coddvisor_libros: "" },
};
// La lista cerrada de las tablas de custodia que la aplicación y el rol de los
// libros no leen directo: guardan lo que sale solo por una puerta que pide su
// permiso (el correo de una invitación, el resumen de su token, la huella de
// lo pedido). Para agregar una se cambia la lista con su porqué en
// 02-base-de-datos.md («Lo que sale solo por una puerta»).
const CUSTODIA_SIN_LECTURA: readonly string[] = ["identidad.invitacion", "identidad.operacion"];
// La lista cerrada de las tablas de negocio que la aplicación solo lee: las
// escribe una puerta que pide su permiso, y una sentencia directa se lo
// saltaría. Es solo para dos tablas que ya existían: una tabla nueva así es de
// custodia (02-base-de-datos.md, BD-05, «Lo que cambia solo por una puerta»).
export const NEGOCIO_SOLO_POR_PUERTA: Readonly<Record<string, string>> = {
  "nucleo.empresa":
    "la empresa nace solo por identidad.abrir_negocio; editarla espera a su puerta, con identidad.administrar",
  "nucleo.establecimiento":
    "un local se suma solo por las puertas de identidad (agregar_local) y se vacía al borrar su dirección (olvidar_locales), que piden identidad.administrar; en la base de Talento se corrige por identidad.corregir_local_de, que solo ejecuta empleo.guardar_local",
};
// BD-16: la lista cerrada del plano de control. Una tabla de clase control que
// no figura aquí es una falta; para agregar una se cambia la lista con su
// porqué en 02-base-de-datos.md, y lo aprueba un administrador.
const TABLAS_DE_CONTROL: readonly string[] = [
  "control.acceso_retirado",
  "control.alta_de_negocio",
  "control.alta_permitida",
  "control.anotacion_del_equipo",
  "control.aviso_publicado_de",
  "control.cambio_de_ficha",
  "control.cambio_del_equipo",
  "control.cancelacion_del_negocio",
  "control.codigo_de_entrada",
  "control.correccion_del_identificador",
  "control.cuenta",
  "control.direccion_verificada",
  "control.entrada_por_dia",
  "control.entrada_sin_codigo",
  "control.envio_de_correo",
  "control.equipo_coddvisor",
  "control.intento_de_revisar_ruc",
  "control.invitacion_al_equipo",
  "control.lectura_del_equipo",
  "control.llave_del_portero",
  "control.membresia_de_cuenta",
  "control.mensaje_a_coddvisor",
  "control.migracion_aplicada",
  "control.nombre_del_equipo",
  "control.olvido",
  "control.operacion_del_equipo",
  "control.padron_bloque",
  "control.padron_carga",
  "control.parte_del_rol_del_equipo",
  "control.pedido_de_acceso",
  "control.postulacion_vista",
  "control.proveedor_cuenta",
  "control.prueba_de_quien_es",
  "control.reporte_contado_de_cuenta",
  "control.reporte_de_aviso",
  "control.reportes_del_dia",
  "control.revision_del_equipo",
  "control.rol_del_equipo",
  "control.secreto_del_portero",
  "control.segundo_paso",
  "control.segundo_paso_dado",
  "control.sesion",
  "control.sistema_del_equipo",
  "control.sistema_del_negocio",
  "control.verificacion",
  "control.verificacion_negocio",
  "control.version_del_caso",
  "control.visita_por_hora",
  // El registro de tablas del núcleo: tampoco es de un negocio.
  "nucleo.tabla_registrada",
];
const CON_NEGOCIO = "('raiz', 'negocio', 'libro', 'custodia')";

/**
 * RF-NEG-15: toda función que escribe quién entra a dónde (la membresía, su rol,
 * una invitación, un pedido, el equipo de Coddvisor, un alta o el sistema de un
 * negocio), y cómo cuida la app de códigos de quien da el acceso. Una función
 * que no está aquí es una falta: se suma con su revisión, en la misma solicitud.
 *
 * - «mira»: da un acceso. Su texto llama a una de LO_QUE_MIRA_LA_APP.
 * - «no da»: no le da un acceso a otra persona, y dice por qué.
 */
export const PUERTAS_QUE_DAN_ACCESO: Readonly<Record<string, "mira" | { readonly noDa: string }>> =
  {
    "identidad.invitar": "mira",
    "identidad.cambiar_rol": "mira",
    "identidad.cambiar_situacion": "mira",
    "identidad.aceptar_invitacion": "mira",
    "identidad.pedir_acceso": "mira",
    "identidad.decidir_pedido": "mira",
    "identidad.responder_pedido": "mira",
    "identidad.abrir_negocio": {
      noDa: "la persona abre su propio negocio: no le da acceso a otra",
    },
    "identidad.olvidar_locales": {
      noDa: "borrar la dirección de los locales cancela las invitaciones pendientes: quita (RF-TAL-16)",
    },
    "identidad.vencer_invitaciones": { noDa: "quita las vencidas" },
    "identidad.vaciar_invitaciones_vencidas": { noDa: "vacía el correo de las vencidas" },
    "identidad.olvidar_correo_de_invitacion": { noDa: "vacía el correo de una ya cerrada" },
    "identidad.olvidar_cuenta": { noDa: "olvidar a una persona cierra lo suyo" },
    "identidad.cerrar_lugar_del_equipo_de": {
      noDa: "cierra un lugar del equipo de Coddvisor, nunca lo abre ni lo alarga: quita (RF-TAL-16)",
    },
    "identidad.quitar_acceso_de": {
      noDa: "suspende, da de baja o deja sin rol a un integrante, y nunca le da más: quita (RF-TAL-16)",
    },
    "identidad.cancelar_invitacion_de": { noDa: "cancela una invitación pendiente: quita" },
    "control.rol_del_equipo_espera_decisiones": {
      noDa: "devuelve al destino los pedidos cuyo rol dejó de ofrecerse",
    },
    "identidad.invitar_al_equipo": "mira",
    "identidad.enviar_otra_vez_al_equipo": "mira",
    "identidad.cancelar_invitacion_al_equipo": {
      noDa: "quita: en una emergencia no se espera (RF-TAL-52)",
    },
    "identidad.aceptar_invitacion_al_equipo": "mira",
    "identidad.cambiar_rol_del_equipo": "mira",
    "identidad.devolver_al_equipo": "mira",
    "identidad.quitar_del_equipo": { noDa: "quita: en una emergencia no se espera (RF-TAL-52)" },
    "identidad.cuidar_el_equipo": { noDa: "vence y vacía las que pasaron su plazo (RF-TAL-52)" },
    "identidad.cancelar_invitaciones_al_equipo": {
      noDa: "cancela las que esperaban en una copia restaurada (RF-TAL-16)",
    },
    "identidad.cancelar_lo_que_mando": {
      noDa: "cancela las que mandó quien ya no puede sumar gente (RF-TAL-52)",
    },
    "identidad.lo_que_cuelga_de_la_invitacion": {
      noDa: "el alta sigue a su invitación al equipo; quien la escribe es la puerta que invita, y esa sí mira (RF-TAL-52)",
    },
    "identidad.recibir_un_lugar_cierra_la_invitacion": {
      noDa: "cierra la invitación al equipo de quien ya recibió su lugar (RF-TAL-52)",
    },
  };
/** Lo que revisa la app de códigos de quien da el acceso (o, al responder un pedido, la propia). */
const MIRA_LA_APP =
  /\bidentidad\.(exigir_app_que_vale|exigir_codigo_del_equipo|invito_con_una_app_que_sirve|app_de)\s*\(/;
/** Escribir en una de las tablas que dicen quién entra a dónde. */
const ESCRIBE_UN_ACCESO =
  /\b(insert\s+into|merge\s+into|update)\s+(only\s+)?(identidad\.(membresia|asignacion|invitacion)|control\.(equipo_coddvisor|pedido_de_acceso|alta_permitida|sistema_del_negocio|invitacion_al_equipo))\b/;
/** Una orden armada en el momento: no se puede leer qué escribe. */
const ORDEN_ARMADA = /\bexecute\s+(?!(on\s+)?(function|procedure)\b)/;

/** El texto de una función como lo lee esta revisión: sin comentarios ni comillas de nombres, en minúsculas. */
const sinAdornos = (texto: string): string =>
  texto
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ")
    .replaceAll('"', "")
    .toLowerCase();

/** El último argumento de cada llamada a identidad.exigir_permiso: si la operación da un acceso. */
function siDaAcceso(texto: string): string[] {
  const ultimos: string[] = [];
  for (const m of texto.matchAll(/\bidentidad\.exigir_permiso\s*\(/g)) {
    let hondo = 0;
    let desde = m.index + m[0].length;
    for (let i = desde; i < texto.length; i++) {
      const letra = texto[i];
      if (letra === "(") hondo++;
      else if (letra === "," && hondo === 0) desde = i + 1;
      else if (letra === ")" && hondo-- === 0) {
        ultimos.push(texto.slice(desde, i).trim());
        break;
      }
    }
  }
  return ultimos;
}

/** Si la función mira la app de quien da el acceso, ella misma o pidiendo el permiso de algo que lo da. */
const miraLaApp = (texto: string): boolean =>
  MIRA_LA_APP.test(texto) || siDaAcceso(texto).some((ultimo) => ultimo !== "false");

/** Las faltas a la lista cerrada de las puertas que dan acceso (RF-NEG-15), una por línea. */
export async function revisarPuertasQueDanAcceso(consultar: Consultar): Promise<string[]> {
  const funciones = (
    await consultar<{ funcion: string; esquema: string; texto: string }>(
      `select n.nspname || '.' || p.proname as funcion, n.nspname as esquema, pg_get_functiondef(p.oid) as texto
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where ${PROPIO("n")} and p.prokind in ('f', 'p')
        order by 1`,
    )
  ).map((f) => ({ ...f, texto: sinAdornos(f.texto) }));
  const escriben = funciones.filter((f) => ESCRIBE_UN_ACCESO.test(f.texto));
  const faltas: string[] = [];
  for (const { funcion, texto } of escriben) {
    const como = PUERTAS_QUE_DAN_ACCESO[funcion];
    if (como === undefined)
      faltas.push(
        `${funcion}: escribe quién entra a dónde y no está en PUERTAS_QUE_DAN_ACCESO del verificador (RF-NEG-15)`,
      );
    else if (como === "mira" && !miraLaApp(texto))
      faltas.push(
        `${funcion}: da un acceso y no mira la app de códigos de quien lo da (RF-NEG-15)`,
      );
  }
  for (const { funcion, esquema, texto } of funciones)
    if ((esquema === "identidad" || esquema === "control") && ORDEN_ARMADA.test(texto))
      faltas.push(
        `${funcion}: arma una orden en el momento, y no se puede revisar si da un acceso (RF-NEG-15)`,
      );
  // Si la función del permiso no está, las que dan acceso tampoco: lo dice su propia falta.
  const permiso = funciones.find((f) => f.funcion === "identidad.exigir_permiso");
  if (permiso && !permiso.texto.includes("identidad.exigir_app_que_vale("))
    faltas.push(
      "identidad.exigir_permiso: dejó de mirar la app de códigos, y con ella invitar, cambiar un rol y reactivar (RF-NEG-15)",
    );
  // Quien acepta mira su propia app; la de quien invitó, con esta otra (RF-TAL-52).
  const aceptar = funciones.find((f) => f.funcion === "identidad.aceptar_invitacion_al_equipo");
  if (aceptar && !aceptar.texto.includes("identidad.invitacion_al_equipo_da_acceso("))
    faltas.push(
      "identidad.aceptar_invitacion_al_equipo: dejó de mirar si quien la mandó todavía puede, con la app con que la mandó (RF-NEG-15)",
    );
  // Lo mismo la que gasta el código de quien suma al equipo (RF-TAL-52).
  const codigo = funciones.find((f) => f.funcion === "identidad.exigir_codigo_del_equipo");
  if (codigo && !codigo.texto.includes("identidad.exigir_app_que_vale("))
    faltas.push(
      "identidad.exigir_codigo_del_equipo: dejó de mirar la app de códigos, y con ella invitar al equipo, cambiar un rol y devolver el acceso (RF-NEG-15)",
    );
  const nombres = new Set(escriben.map((f) => f.funcion));
  for (const funcion of Object.keys(PUERTAS_QUE_DAN_ACCESO))
    if (!nombres.has(funcion))
      faltas.push(
        `${funcion}: está en PUERTAS_QUE_DAN_ACCESO del verificador y ya no escribe quién entra; se quita de la lista`,
      );
  return faltas;
}

/** «esquema.nombre…» → [esquema, nombre]. */
const partirNombre = (n: string): [string, string] => {
  const [esquema = "", nombre = ""] = n.split(".");
  return [esquema, nombre];
};
/** Una lista de textos como arreglo de SQL; vacía también sirve. */
const arreglo = (xs: readonly string[]) => `array[${xs.map((x) => `'${x}'`).join(", ")}]::text[]`;

/**
 * Cada falta en una línea: «dónde: qué regla rompe». Vacío si no hay ninguna.
 *
 * `base` es la base que se revisa (plan del paso 7, D8). Las listas cerradas
 * de este archivo (APERTURAS_SIN_NEGOCIO, CONTROL_QUE_APUNTA_FUERA y la del
 * plano de control) se exigen solo donde la lista de destinos dice que existe
 * lo que nombran: la base del ERP no tiene las puertas ni las tablas de
 * Talento. Las reglas son las mismas en las dos.
 */
export async function revisarCatalogo(consultar: Consultar, base: Base): Promise<string[]> {
  const faltas: string[] = [];
  const tablasDeControl = TABLAS_DE_CONTROL.filter((t) =>
    existeEn(base, duenoDe(...partirNombre(t))),
  );
  const aperturasDeLaBase = Object.keys(APERTURAS_SIN_NEGOCIO).filter((f) =>
    existeEn(base, duenoDeFuncion(...partirNombre(f))),
  );
  const clavesDeLaBase = new Set(
    Object.keys(CONTROL_QUE_APUNTA_FUERA).filter((k) =>
      existeEn(base, duenoDe(...partirNombre(k))),
    ),
  );
  const regla = async (sql: string, texto: string) => {
    for (const f of await consultar<{ donde: string }>(sql)) faltas.push(`${f.donde}: ${texto}`);
  };

  // BD-01: cada tabla vive en el esquema de su módulo y pasó por preparar_tabla.
  await regla(
    `select ${NOMBRE} as donde from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where c.relkind in ('r', 'p') and n.nspname = 'public'`,
    "vive en public; cada tabla va en el esquema de su módulo",
  );
  await regla(
    `select ${NOMBRE} as donde from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where c.relkind in ('r', 'p') and ${PROPIO("n")} and n.nspname <> 'public' and not c.relispartition
       and not exists (select 1 from nucleo.tabla_registrada t where t.esquema = n.nspname and t.tabla = c.relname)`,
    "no está registrada: toda tabla pasa por nucleo.preparar_tabla",
  );
  // Y al revés: una fila del registro sin su tabla. Una migración que contrae
  // y retira una tabla retira también su fila (D13 del paso 7); si no, el
  // registro afirma una tabla que no existe y preparar_tabla no deja volver a
  // usar su nombre (CV003).
  await regla(
    `select t.esquema || '.' || t.tabla as donde from nucleo.tabla_registrada t
     where not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                        where n.nspname = t.esquema and c.relname = t.tabla and c.relkind in ('r', 'p'))`,
    "está registrada y no existe: una migración que retira una tabla retira también su fila (BD-01)",
  );
  await regla(
    `select ${NOMBRE} as donde from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where (c.relkind = 'p' or c.relispartition) and ${PROPIO("n")}`,
    "es una tabla particionada o una partición, que todavía no tiene camino",
  );

  // BD-04 y BD-05: lo que preparar_tabla debió dejar, mirado en cada tabla registrada.
  const registradas = `from nucleo.tabla_registrada t
     join pg_namespace n on n.nspname = t.esquema
     join pg_class c on c.relnamespace = n.oid and c.relname = t.tabla`;
  await regla(
    `select ${NOMBRE} as donde ${registradas}
     where t.clase in ${CON_NEGOCIO} and not (c.relrowsecurity and c.relforcerowsecurity)`,
    "no tiene la seguridad por fila forzada",
  );
  await regla(
    `select ${NOMBRE} as donde ${registradas}
     where t.clase in ${CON_NEGOCIO} and not exists (select 1 from pg_policy p where p.polrelid = c.oid and p.polname = 'aislamiento')`,
    "no tiene su política de aislamiento",
  );
  await regla(
    `select ${NOMBRE} as donde ${registradas}
     join pg_policy p on p.polrelid = c.oid and p.polname = 'aislamiento'
     cross join lateral (select case when t.clase = 'raiz' then 'id' else 'tenant_id' end
                           || ' = ( SELECT nucleo.tenant_actual() AS tenant_actual))' as filtro) e
     where t.clase in ${CON_NEGOCIO}
       and not (p.polcmd = '*' and p.polpermissive and p.polroles = '{0}'
                and pg_get_expr(p.polqual, p.polrelid) = '(' || e.filtro
                and pg_get_expr(p.polwithcheck, p.polrelid) = '(' || e.filtro)`,
    "su política de aislamiento no es la de su clase",
  );
  // La clase persona (02, «La octava clase»; R11 de Talento). Lo de una
  // persona lo ve su cuenta, y solo sin ninguna puerta escrita (aislamiento,
  // para todos). Una puerta firmada lo deja ver solo al rol de las puertas de
  // su esquema: la sin negocio, todo (puerta_sin_negocio); la del negocio,
  // las filas de su negocio, solo en las tablas que guardan su negocio y con
  // una política por orden (puerta_del_negocio_lee, _anota y _cambia; cuáles
  // lleva cada tabla lo decide su migración). Ninguna otra política.
  const aislamientoDePersona =
    "((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))";
  const puertaSinNegocio = "( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)";
  const puertaDelNegocio =
    "(negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))";
  /** Una política de la tabla c con ese nombre, para todo, permisiva, para esos roles y con ese texto. */
  const politica = (nombre: string, roles: string, texto: string) =>
    `exists (select 1 from pg_policy p
       where p.polrelid = c.oid and p.polname = '${nombre}' and p.polcmd = '*' and p.polpermissive
         and p.polroles = ${roles} and pg_get_expr(p.polqual, p.polrelid) = '${texto}'
         and pg_get_expr(p.polwithcheck, p.polrelid) = '${texto}')`;
  const rolDePuertas = `array[(select r.oid from pg_roles r where r.rolname = nucleo.rol_de_puertas(n.nspname))]::oid[]`;
  await regla(
    `select ${NOMBRE} as donde ${registradas}
     where t.clase = 'persona'
       and not (c.relrowsecurity and c.relforcerowsecurity and ${politica("aislamiento", "'{0}'", aislamientoDePersona)})`,
    "no tiene la seguridad por fila forzada con la política de la clase persona",
  );
  await regla(
    `select ${NOMBRE} as donde ${registradas}
     where t.clase = 'persona' and nucleo.rol_de_puertas(n.nspname) is not null
       and not ${politica("puerta_sin_negocio", rolDePuertas, puertaSinNegocio)}`,
    "no tiene la política puerta_sin_negocio de la clase persona, solo para el rol de las puertas de su esquema",
  );
  // Leer filtra lo que ve (using), anotar lo que escribe (with check), y
  // cambiar, las dos cosas.
  await regla(
    `select ${NOMBRE} || ' (' || p.polname || ')' as donde ${registradas}
     join pg_policy p on p.polrelid = c.oid and p.polname like 'puerta\\_del\\_negocio%'
     where t.clase = 'persona'
       and not (p.polpermissive and p.polroles = ${rolDePuertas}
                and (p.polname::text, p.polcmd::text) in
                    (('puerta_del_negocio_lee', 'r'), ('puerta_del_negocio_anota', 'a'), ('puerta_del_negocio_cambia', 'w'))
                and pg_get_expr(p.polqual, p.polrelid) is not distinct from
                    (case when p.polcmd in ('r', 'w') then '${puertaDelNegocio}' end)
                and pg_get_expr(p.polwithcheck, p.polrelid) is not distinct from
                    (case when p.polcmd in ('a', 'w') then '${puertaDelNegocio}' end))`,
    "no es una política de la puerta del negocio de la clase persona: lee, anota o cambia, cada una para su orden, solo para el rol de las puertas de su esquema y con el negocio de la fila",
  );
  for (const f of await consultar<{ donde: string; otras: string }>(
    `select ${NOMBRE} as donde, string_agg(p.polname, ', ' order by p.polname) as otras
     from pg_policy p join pg_class c on c.oid = p.polrelid join pg_namespace n on n.oid = c.relnamespace
     left join nucleo.tabla_registrada t on t.esquema = n.nspname and t.tabla = c.relname
     where ${PROPIO("n")}
       and p.polname <> 'aislamiento'
       and not (t.clase = 'persona' and p.polname in ('puerta_sin_negocio', 'puerta_del_negocio_lee',
                                                       'puerta_del_negocio_anota', 'puerta_del_negocio_cambia'))
     group by 1`,
  )) {
    faltas.push(`${f.donde}: tiene políticas de más (${f.otras})`);
  }
  for (const f of await consultar<{ donde: string; clase: string; rol: string; tiene: string }>(
    `select ${NOMBRE} as donde, t.clase, r.rol,
            coalesce((select string_agg(x.privilege_type, ',' order by x.privilege_type)
                      from aclexplode(c.relacl) x
                      where x.grantee = (select oid from pg_roles where rolname = r.rol)), '') as tiene
     ${registradas} cross join (values ('coddvisor_app'), ('coddvisor_libros')) r(rol)`,
  )) {
    const soloPorPuerta =
      f.clase === "negocio" &&
      f.rol === "coddvisor_app" &&
      Object.hasOwn(NEGOCIO_SOLO_POR_PUERTA, f.donde);
    const debe =
      f.clase === "custodia" && CUSTODIA_SIN_LECTURA.includes(f.donde)
        ? ""
        : soloPorPuerta
          ? "SELECT"
          : (PERMISOS[f.clase]?.[f.rol] ?? "");
    if (f.tiene !== debe)
      faltas.push(
        `${f.donde}: ${f.rol} tiene ${f.tiene || "nada"} y ${soloPorPuerta ? "NEGOCIO_SOLO_POR_PUERTA" : "su clase"} le da ${debe || "nada"}`,
      );
  }
  // La lista cerrada sigue viva: cada tabla que nombra existe y es de negocio.
  const negocioVivas = new Set(
    (
      await consultar<{ donde: string }>(
        `select ${NOMBRE} as donde ${registradas} where t.clase = 'negocio'`,
      )
    ).map((f) => f.donde),
  );
  for (const tabla of Object.keys(NEGOCIO_SOLO_POR_PUERTA))
    if (!negocioVivas.has(tabla))
      faltas.push(
        `${tabla}: está en NEGOCIO_SOLO_POR_PUERTA y no es una tabla registrada de clase negocio; quítela de la lista`,
      );
  await regla(
    `select ${NOMBRE} as donde from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where c.relkind in ('r', 'p', 'v', 'm') and ${PROPIO("n")}
       and (exists (select 1 from aclexplode(c.relacl) x where x.grantee = 0)
         or exists (select 1 from pg_attribute a, aclexplode(a.attacl) x where a.attrelid = c.oid and x.grantee in
                    (0, (select oid from pg_roles where rolname = 'coddvisor_app'), (select oid from pg_roles where rolname = 'coddvisor_libros'))))`,
    "da permisos a PUBLIC o por columna",
  );
  // Nada se borra: un libro lleva sus candados, y lo de una persona no se
  // borra ni se vacía (al olvidarla se vacían sus datos, no la fila).
  for (const [disparador, clases] of [
    ["inmutable", "('libro')"],
    ["inmutable_al_vaciar", "('libro')"],
    ["sin_borrar", "('persona')"],
    ["sin_vaciar", "('persona')"],
  ] as const) {
    await regla(
      `select ${NOMBRE} as donde ${registradas}
       where t.clase in ${clases} and not exists (select 1 from pg_trigger g
         where g.tgrelid = c.oid and g.tgname = '${disparador}' and g.tgenabled = 'A')`,
      `le falta el candado ${disparador} siempre encendido`,
    );
  }
  // Lo de control que solo se anexa (el registro de las migraciones y el de
  // las tablas) lleva los mismos candados de un libro, siempre encendidos: si
  // no, bastaría quitar el disparador para editar la huella de una migración o
  // borrar la fila de una tabla que sigue.
  for (const disparador of ["inmutable", "inmutable_al_vaciar"]) {
    await regla(
      `select ${NOMBRE} as donde ${registradas}
       where t.esquema || '.' || t.tabla in (${TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN.map((x) => `'${x}'`).join(", ")})
         and not exists (select 1 from pg_trigger g
           where g.tgrelid = c.oid and g.tgname = '${disparador}' and g.tgenabled = 'A')`,
      `le falta el candado ${disparador} siempre encendido`,
    );
  }
  await regla(
    `select ${NOMBRE} as donde ${registradas}
     where t.clase in ('raiz', 'negocio', 'custodia', 'comun', 'persona') and not exists (select 1 from pg_trigger g
       where g.tgrelid = c.oid and g.tgname in ('sello', 'identidad') and g.tgenabled = 'O' having count(*) = 2)`,
    "le faltan los disparadores de sellos o de identidad",
  );
  await regla(
    `select ${NOMBRE} as donde ${registradas}
     where not exists (select 1 from pg_constraint k where k.conrelid = c.oid and k.conname = t.tabla || '_estado_valido')`,
    "no tiene su columna estado con su regla (BD-18)",
  );

  // BD-16: afuera de los negocios, solo las tablas de la lista cerrada.
  await regla(
    `select ${NOMBRE} as donde ${registradas}
     where t.clase = 'control' and ${NOMBRE} <> all (${arreglo(tablasDeControl)})`,
    "es de clase control y no figura en la lista cerrada del plano de control (BD-16)",
  );

  // BD-03: una clave entre tablas de negocios empieza por tenant_id.
  for (const f of await consultar<{ donde: string; hacia: string }>(
    `select ${NOMBRE} as donde, fn.nspname || '.' || fc.relname as hacia
     from pg_constraint k
     join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
     join pg_class fc on fc.oid = k.confrelid join pg_namespace fn on fn.oid = fc.relnamespace
     join nucleo.tabla_registrada t on t.esquema = n.nspname and t.tabla = c.relname
     join nucleo.tabla_registrada ft on ft.esquema = fn.nspname and ft.tabla = fc.relname
     where k.contype = 'f' and t.clase in ${CON_NEGOCIO} and ft.clase in ('negocio', 'libro', 'custodia')
       and (select a.attname from pg_attribute a where a.attrelid = k.conrelid and a.attnum = k.conkey[1]) <> 'tenant_id'`,
  )) {
    faltas.push(`${f.donde}: una clave hacia ${f.hacia} no empieza por tenant_id`);
  }

  // BD-03: una tabla de control no apunta a lo que lee la aplicación, salvo la lista cerrada.
  const SE_LEE = {
    comun: "una tabla común",
    catalogo: "un catálogo",
    custodia: "una tabla de custodia",
    persona: "una tabla de persona",
  } as const;
  const clavesDeControl = await consultar<{
    clave: string;
    donde: string;
    hacia: string;
    clase: string;
  }>(
    `select n.nspname || '.' || c.relname || '.' || k.conname as clave, ${NOMBRE} as donde,
            fn.nspname || '.' || fc.relname as hacia, ft.clase
     from pg_constraint k
     join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
     join pg_class fc on fc.oid = k.confrelid join pg_namespace fn on fn.oid = fc.relnamespace
     join nucleo.tabla_registrada t on t.esquema = n.nspname and t.tabla = c.relname
     join nucleo.tabla_registrada ft on ft.esquema = fn.nspname and ft.tabla = fc.relname
     where k.contype = 'f' and t.clase = 'control' and ft.clase in ('comun', 'catalogo', 'custodia', 'persona')`,
  );
  for (const f of clavesDeControl) {
    if (clavesDeLaBase.has(f.clave)) continue;
    faltas.push(
      `${f.donde}: es de control y apunta a ${f.hacia}, ${SE_LEE[f.clase as keyof typeof SE_LEE]}; lo que necesita de allí lo comprueba su puerta (BD-03)`,
    );
  }
  const vivas = new Set(clavesDeControl.map((f) => f.clave));
  for (const clave of clavesDeLaBase) {
    if (!vivas.has(clave)) {
      const [esquema = "", tabla = "", nombre = ""] = clave.split(".");
      faltas.push(
        `${esquema}.${tabla}.${nombre}: está en CONTROL_QUE_APUNTA_FUERA del verificador y la clave ya no existe; se quita de la lista`,
      );
    }
  }

  // BD-04: una vista no salta la seguridad por fila.
  await regla(
    `select ${NOMBRE} as donde from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where c.relkind = 'v' and ${PROPIO("n")} and not coalesce('security_invoker=true' = any (c.reloptions), false)`,
    "es una vista sin security_invoker",
  );
  await regla(
    `select ${NOMBRE} as donde from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where c.relkind = 'm' and ${PROPIO("n")}`,
    "es una vista materializada, que no tiene seguridad por fila",
  );

  // BD-07: ningún número con decimales vive fuera de un dominio del núcleo, ni
  // dentro de un arreglo, ni en un dominio propio sobre coma flotante.
  const conDecimales = `(with recursive b(oid) as (select a.atttypid union select coalesce(nullif(t.typbasetype, 0), nullif(t.typelem, 0))
                  from b join pg_type t on t.oid = b.oid join pg_namespace tn on tn.oid = t.typnamespace
                  where tn.nspname <> 'nucleo' and (t.typbasetype <> 0 or (t.typelem <> 0 and t.typlen = -1)))
                 select bool_or(b.oid in ('numeric'::regtype, 'real'::regtype, 'double precision'::regtype, 'money'::regtype)) from b)`;
  await regla(
    `select ${NOMBRE} || '.' || a.attname as donde
     from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p') and ${PROPIO("n")} and ${conDecimales}`,
    "es un número con decimales fuera de un dominio del núcleo",
  );
  // RNF-INT-03: un importe va en su columna, con su check y su clave hacia (codigo, decimales).
  await regla(
    `select tn.nspname || '.' || t.typname as donde from pg_type t join pg_namespace tn on tn.oid = t.typnamespace
     where ${PROPIO("tn")} and t.oid <> 'nucleo.importe'::regtype and t.typtype in ('d', 'c', 'b')
       and (t.typtype <> 'c' or exists (select 1 from pg_class r where r.oid = t.typrelid and r.relkind = 'c'))
       and not exists (select 1 from pg_type e where e.typarray = t.oid)
       and nucleo.contiene_importe(t.oid)`,
    "es un tipo armado sobre nucleo.importe; un importe va en su propia columna",
  );
  await regla(
    `select ${NOMBRE} || '.' || a.attname as donde
     from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p') and a.atttypid = 'nucleo.importe'::regtype
       and (not exists (select 1 from pg_constraint k where k.conrelid = c.oid and k.contype = 'c'
                         and k.conname = c.relname || '_' || a.attname || '_en_su_moneda'
                         and pg_get_constraintdef(k.oid) = 'CHECK (((' || quote_ident(a.attname) || ')::numeric = round((' || quote_ident(a.attname) || ')::numeric, (moneda_decimales)::integer)))')
         or not exists (select 1 from pg_constraint k where k.conrelid = c.oid and k.contype = 'f'
                         and k.confrelid = 'nucleo.moneda'::regclass and k.confupdtype = 'r' and k.confdeltype = 'r'
                         and pg_get_constraintdef(k.oid) like 'FOREIGN KEY (moneda_codigo, moneda_decimales) REFERENCES nucleo.moneda(codigo, decimales)%'))`,
    "es un importe sin su moneda: llame a nucleo.poner_moneda o pase la tabla por nucleo.preparar_tabla",
  );

  // BD-13: todo tiene comentario.
  await regla(
    `select 'esquema ' || n.nspname as donde from pg_namespace n
       where ${PROPIO("n")} and n.nspname <> 'public' and obj_description(n.oid, 'pg_namespace') is null
     union all
     select ${NOMBRE} from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where c.relkind in ('r', 'p', 'v', 'm') and ${PROPIO("n")} and obj_description(c.oid, 'pg_class') is null
     union all
     select ${NOMBRE} || '.' || a.attname from pg_attribute a
       join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
       where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p') and ${PROPIO("n")}
         and col_description(c.oid, a.attnum) is null
     union all
     select n.nspname || '.' || p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where ${PROPIO("n")} and obj_description(p.oid, 'pg_proc') is null
     union all
     select n.nspname || '.' || t.typname from pg_type t join pg_namespace n on n.oid = t.typnamespace
       where t.typtype = 'd' and ${PROPIO("n")} and obj_description(t.oid, 'pg_type') is null
     order by 1`,
    "no tiene comentario",
  );

  // BD-13: una columna cuyo nombre sugiere un dato de una persona dice en su
  // comentario si lo es (NOMBRES_DE_DATO_PERSONAL, RNF-PRI-06).
  await regla(
    `select ${NOMBRE} || '.' || a.attname as donde from pg_attribute a
     join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p') and ${PROPIO("n")}
       and a.attname = any (${arreglo(NOMBRES_DE_DATO_PERSONAL)})
       and coalesce(col_description(c.oid, a.attnum), '') !~ '^\\[(personal|sensible|no personal)\\]'
     order by 1`,
    "su nombre sugiere un dato de una persona: su comentario empieza con [personal] o [sensible], o con [no personal] si no lo es (BD-13)",
  );

  // BD-08: el nombre de una columna dice qué guarda. Se mira el tipo de base,
  // así un dominio sobre date o boolean también cuenta. Un instante puede
  // terminar en _desde o _hasta cuando abre o cierra un periodo.
  const columnas = (tipo: string) =>
    `select ${NOMBRE} || '.' || a.attname as donde from pg_attribute a
     join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     join pg_type t on t.oid = a.atttypid
     where a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p') and ${PROPIO("n")}
       and ${tipo}`;
  const tipoDeBase = "(case when t.typtype = 'd' then t.typbasetype else t.oid end)";
  await regla(
    columnas(
      `${tipoDeBase} = 'boolean'::regtype and a.attname !~ '^(es|esta|tiene|permite|requiere|usa|incluye)_'`,
    ),
    "es un sí o no y no empieza con es_, esta_, tiene_, permite_, requiere_, usa_ ni incluye_ (BD-08)",
  );
  await regla(
    columnas(
      `${tipoDeBase} = 'date'::regtype and a.attname !~ '^fecha_' and a.attname !~ '_(desde|hasta)$'`,
    ),
    "es una fecha y no empieza con fecha_ ni termina en _desde o _hasta (BD-08)",
  );
  await regla(
    columnas(`${tipoDeBase} = 'timestamptz'::regtype and a.attname !~ '_(en|desde|hasta)$'`),
    "es un instante y no termina en _en, ni en _desde o _hasta del periodo que abre o cierra (BD-08)",
  );
  await regla(
    columnas(`${tipoDeBase} = 'uuid'::regtype and a.attname <> 'id' and a.attname !~ '_(id|por)$'`),
    "es un identificador y no se llama id ni termina en _id o _por (BD-08)",
  );
  await regla(
    columnas(`${tipoDeBase} <> 'uuid'::regtype and a.attname ~ '_(id|por)$'`),
    "termina en _id o _por y no es un identificador (BD-08)",
  );

  // BD-17: una columna con datos de una persona no deja muestras en las estadísticas.
  await regla(
    `select ${NOMBRE} || '.' || a.attname as donde from pg_attribute a
     join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     where a.attnum > 0 and not a.attisdropped and ${PROPIO("n")}
       and col_description(c.oid, a.attnum) ~ '^\\[(personal|sensible)\\]' and coalesce(a.attstattarget, -1) <> 0`,
    "es [personal] y guarda estadísticas; lleva set statistics 0",
  );
  // Una expresión de un índice guarda las suyas aparte: el set statistics 0 de la columna no la cubre.
  await regla(
    `select n.nspname || '.' || i.relname as donde from pg_index x
     join pg_class i on i.oid = x.indexrelid join pg_class c on c.oid = x.indrelid
     join pg_namespace n on n.oid = c.relnamespace
     join pg_attribute a on a.attrelid = i.oid and x.indkey[a.attnum - 1] = 0
     where ${PROPIO("n")} and coalesce(a.attstattarget, -1) <> 0
       and exists (select 1 from pg_depend d
                   where d.classid = 'pg_class'::regclass and d.objid = i.oid and d.refobjid = c.oid and d.refobjsubid > 0
                     and col_description(c.oid, d.refobjsubid) ~ '^\\[(personal|sensible)\\]')`,
    "es un índice con una expresión sobre datos [personal] y guarda estadísticas; lleva alter index … alter column … set statistics 0",
  );

  // BD-05 y BD-14: toda función, sea puerta o no, fija search_path = pg_catalog,
  // pg_temp, y nadie la ejecuta sin permiso con nombre. Con el search_path vacío,
  // PostgreSQL buscaba los tipos primero en pg_temp: un tipo de la aplicación
  // reemplazaba al de una función que corría dentro de una puerta, con el
  // contexto que ella firmó (pruebas/tipos-temporales.test.ts). Se compara el
  // valor exacto: 'pg_catalog, pg_temp' entre comillas es un solo esquema con
  // ese nombre, que no existe, y pg_temp volvería a ir primero.
  await regla(
    `select n.nspname || '.' || p.proname as donde from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where ${PROPIO("n")} and not (${SEARCH_PATH} = any (coalesce(p.proconfig, '{}')))`,
    "no fija search_path = pg_catalog, pg_temp",
  );
  // BD-14: el search_path lo fija la declaración de la función, no su cuerpo:
  // un set_config('search_path', …) o un SET dentro de una puerta volvería a
  // buscar en pg_temp, y ni preparar_puerta ni la regla de arriba lo ven. Se
  // lee el cuerpo, también el de begin atomic; no ve un nombre armado en SQL
  // dinámico.
  await regla(
    `select n.nspname || '.' || p.proname as donde from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where ${PROPIO("n")}
       and (coalesce(p.prosrc, '') || ' ' || coalesce(pg_get_function_sqlbody(p.oid), ''))
           ~* '(set_config\\s*\\(\\s*''search_path''|\\mset\\s+(local\\s+|session\\s+)?search_path\\M)'
     order by 1`,
    "cambia el search_path en su cuerpo; lo fija solo su declaración",
  );
  // BD-05: la aplicación no crea nada en pg_temp. La migración
  // 20261223090000_nada_antes_que_pg_catalog.sql le quita TEMPORARY a PUBLIC.
  // Cuenta todo rol que actúa como uno de Coddvisor (él mismo o quien lo
  // hereda, como el rol con que entra el servicio, que no se llama así) y todo
  // rol que alguno de ellos puede tomar con SET ROLE. Solo el dueño de la base,
  // que migra, y un superusuario lo conservan.
  await regla(
    `with dueno as (select d.datdba as oid from pg_database d where d.datname = current_database())
     select t.rolname as donde from pg_roles t
     where not t.rolsuper and t.oid <> (select oid from dueno)
       and has_database_privilege(t.oid, current_database(), 'TEMPORARY')
       and exists (select 1 from pg_roles a
                   where not a.rolsuper and a.oid <> (select oid from dueno)
                     and (a.oid = t.oid or pg_has_role(a.oid, t.oid, 'SET'))
                     and exists (select 1 from pg_roles c
                                 where c.rolname like 'coddvisor\\_%' and pg_has_role(a.oid, c.oid, 'MEMBER')))
     order by 1`,
    "puede crear en pg_temp (TEMPORARY en la base); lo quita el dueño de la base, que es quien migra",
  );
  await regla(
    `select n.nspname || '.' || p.proname as donde from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where ${PROPIO("n")} and (p.proacl is null
       or exists (select 1 from aclexplode(p.proacl) x where x.grantee = 0 and x.privilege_type = 'EXECUTE'))`,
    "la puede ejecutar cualquiera (PUBLIC)",
  );
  // BD-14: una sola firma. Al cambiarla, la anterior se elimina en la misma migración.
  await regla(
    `select n.nspname || '.' || p.proname || ' (' || count(*) || ' firmas)' as donde
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where ${PROPIO("n")} group by n.nspname, p.proname having count(*) > 1 order by 1`,
    "tiene más de una firma; la anterior se elimina en la misma migración",
  );

  // BD-05: los roles de la aplicación no saltan la seguridad por fila, no entran
  // solos, no heredan de quien sí puede y no son dueños de nada.
  const DE_LA_APLICACION =
    "('coddvisor_app', 'coddvisor_libros', 'coddvisor_olvidos', 'coddvisor_padron', 'coddvisor_trabajos')";
  await regla(
    `select rolname as donde from pg_roles
     where rolname in ${DE_LA_APLICACION} and (rolsuper or rolbypassrls or rolcanlogin or rolcreaterole or rolcreatedb)`,
    "es un rol de la aplicación con permisos de más",
  );
  // Los roles de un solo flujo van solos y sin tablas: con el de la carga del
  // padrón solo se ejecutan las funciones de la carga (R9 de Talento), y con el
  // de los olvidos, las de exportar la lista y volver a olvidar (R21).
  for (const [rol, que] of [
    ["coddvisor_padron", "el rol de la carga del padrón"],
    ["coddvisor_olvidos", "el rol que vuelve a olvidar"],
  ] as const) {
    await regla(
      `select r.rolname || ' recibe el rol ' || g.rolname as donde from pg_auth_members a
         join pg_roles r on r.oid = a.member join pg_roles g on g.oid = a.roleid
       where r.rolname = '${rol}'
          or (g.rolname = '${rol}' and r.rolname in ${DE_LA_APLICACION})
       order by 1`,
      `${que} no se mezcla con los de la aplicación`,
    );
    await regla(
      `select '${rol} sobre ' || ${NOMBRE} as donde
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
         join pg_roles r on r.rolname = '${rol}'
       where ${PROPIO("n")} and c.relkind in ('r', 'p', 'v', 'm', 'f')
         and (has_table_privilege(r.oid, c.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
              or has_any_column_privilege(r.oid, c.oid, 'SELECT, INSERT, UPDATE, REFERENCES'))
       order by 1`,
      `${que} no tiene permisos sobre ninguna tabla`,
    );
  }
  for (const f of await consultar<{ donde: string; de: string }>(
    `with recursive h(rol, de) as (
       select m.member, m.roleid from pg_auth_members m
       where m.member in (select oid from pg_roles where rolname in ${DE_LA_APLICACION})
       union select h.rol, m.roleid from h join pg_auth_members m on m.member = h.de)
     select r.rolname as donde, d.rolname as de from h
     join pg_roles r on r.oid = h.rol join pg_roles d on d.oid = h.de
     where d.rolsuper or d.rolbypassrls or d.rolcreaterole or d.rolcreatedb`,
  )) {
    faltas.push(`${f.donde}: hereda de ${f.de}, que tiene permisos de más`);
  }
  await regla(
    `select dueño || ' es dueño de ' || objeto as donde from (
       select r.rolname as dueño, ${NOMBRE} as objeto from pg_class c join pg_namespace n on n.oid = c.relnamespace join pg_roles r on r.oid = c.relowner
       union all select r.rolname, n.nspname from pg_namespace n join pg_roles r on r.oid = n.nspowner
       union all select r.rolname, n.nspname || '.' || p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_roles r on r.oid = p.proowner
       union all select r.rolname, n.nspname || '.' || t.typname from pg_type t join pg_namespace n on n.oid = t.typnamespace join pg_roles r on r.oid = t.typowner
     ) x where dueño in ${DE_LA_APLICACION} order by 1`,
    "un rol de la aplicación no es dueño de nada",
  );

  // BD-14: cada puerta (security definer) tiene por dueño el rol de puertas
  // de su área, que nucleo.preparar_puerta le pone. PostgreSQL mira si la
  // puerta se salta la seguridad por fila contra su dueño: con un rol de
  // puertas, la seguridad por fila vale también detrás de la puerta, aunque
  // quien migra se la salte, como el «postgres» de Supabase. Por eso un rol de
  // puertas no se la salta (ni hereda de nadie), no entra, no crea, no es
  // dueño de tablas ni de esquemas, no se le da a la aplicación y no borra.
  const DE_PUERTAS = `like 'coddvisor\\_puertas\\_%'`;
  // El rol de su área sale de nucleo.rol_de_puertas, la misma que usa
  // preparar_puerta: el mapa de esquemas a roles vive en un solo lugar.
  for (const f of await consultar<{ donde: string; dueno: string; debe: string | null }>(
    `select n.nspname || '.' || p.proname as donde, r.rolname as dueno, nucleo.rol_de_puertas(n.nspname) as debe
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_roles r on r.oid = p.proowner
     where ${PROPIO("n")} and p.prosecdef and r.rolname is distinct from nucleo.rol_de_puertas(n.nspname)
     order by 1`,
  )) {
    faltas.push(
      f.debe === null
        ? `${f.donde}: es una puerta en un esquema sin rol de puertas; ese rol se crea antes, con nucleo.rol_de_puertas`
        : `${f.donde}: es una puerta y su dueño, ${f.dueno}, no es ${f.debe}, el rol de puertas de su esquema; se prepara con nucleo.preparar_puerta`,
    );
  }
  // BD-14 (R11 de Talento): abre la puerta sin negocio solo una puerta de la
  // lista. Se busca la palabra en el cuerpo de cada función, con o sin el
  // esquema: una función con nucleo en su search_path la llamaría sin él.
  // El cuerpo de una función begin atomic no está en prosrc, sino en
  // prosqlbody: se leen los dos. No ve un nombre armado en SQL dinámico.
  // Una puerta del negocio abre con nucleo.abrir_puerta, que ata la puerta a
  // su negocio.
  const abreSinNegocio = `(coalesce(p.prosrc, '') || ' ' || coalesce(pg_get_function_sqlbody(p.oid), ''))
    ~ '\\mabrir_puerta_sin_negocio\\M'`;
  const aperturas = arreglo(aperturasDeLaBase);
  await regla(
    `select n.nspname || '.' || p.proname as donde from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where ${PROPIO("n")} and ${abreSinNegocio} and n.nspname || '.' || p.proname <> all (${aperturas})
     order by 1`,
    "abre la puerta sin negocio y no está en APERTURAS_SIN_NEGOCIO del verificador; una puerta del negocio abre con nucleo.abrir_puerta",
  );
  await regla(
    `select x.nombre as donde from unnest(${aperturas}) as x(nombre)
     where not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                       where n.nspname || '.' || p.proname = x.nombre and ${abreSinNegocio})
     order by 1`,
    "está en APERTURAS_SIN_NEGOCIO del verificador y ya no abre la puerta sin negocio; se quita de la lista",
  );
  // RF-TAL-25 (R50 de Talento): una función del equipo pregunta su parte, y
  // solo las de la lista piden una que se abre sin el código de la app.
  const { sinPreguntar, abrenSinCodigo } = partesDelEquipo(
    await consultar<Cuerpo>(
      `select n.nspname || '.' || p.proname as donde,
              coalesce(p.prosrc, '') || ' ' || coalesce(pg_get_function_sqlbody(p.oid), '') as cuerpo
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace where ${PROPIO("n")} order by 1`,
    ),
  );
  for (const f of sinPreguntar)
    faltas.push(
      `${f}: mira a la persona del equipo y no pregunta qué parte del panel es; la pide con identidad.equipo_puede (RF-TAL-25)`,
    );
  for (const f of abrenSinCodigo)
    if (!Object.hasOwn(ABRE_SIN_EL_CODIGO, f))
      faltas.push(
        `${f}: pide una parte que se abre sin el código de la app y no está en ABRE_SIN_EL_CODIGO del verificador; una parte que da accesos o cambia quién entra pide la suya (RF-TAL-25)`,
      );
  for (const f of Object.keys(ABRE_SIN_EL_CODIGO))
    if (existeEn(base, duenoDeFuncion(...partirNombre(f))) && !abrenSinCodigo.has(f))
      faltas.push(
        `${f}: está en ABRE_SIN_EL_CODIGO del verificador y ya no pide una parte que se abre sin el código; se quita de la lista`,
      );
  await regla(
    `select rolname as donde from pg_roles where rolname ${DE_PUERTAS}
       and (rolsuper or rolbypassrls or rolcanlogin or rolcreaterole or rolcreatedb or rolreplication)
     order by 1`,
    "es un rol de puertas con permisos de más",
  );
  await regla(
    `select r.rolname || ' recibe el rol ' || g.rolname as donde from pg_auth_members a
       join pg_roles r on r.oid = a.member join pg_roles g on g.oid = a.roleid
     where r.rolname ${DE_PUERTAS} order by 1`,
    "un rol de puertas no hereda ni toma el rol de nadie",
  );
  await regla(
    `select r.rolname || ' es dueño de ' || x.objeto as donde from (
       select c.relowner as dueno, ${NOMBRE} as objeto from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
       union all select n.nspowner, n.nspname from pg_namespace n
     ) x join pg_roles r on r.oid = x.dueno where r.rolname ${DE_PUERTAS} order by 1`,
    "un rol de puertas no es dueño de tablas ni de esquemas",
  );
  await regla(
    `select r.rolname || ' puede crear en ' || n.nspname as donde from pg_roles r cross join pg_namespace n
       where r.rolname ${DE_PUERTAS} and ${PROPIO("n")} and has_schema_privilege(r.oid, n.oid, 'CREATE')
     union all
     select r.rolname || ' puede crear en la base ' || current_database() from pg_roles r
       where r.rolname ${DE_PUERTAS} and has_database_privilege(r.oid, current_database(), 'CREATE')
     order by 1`,
    "un rol de puertas no crea objetos",
  );
  // Quien recibe un rol de puertas puede actuar como dueño de sus puertas. Lo
  // recibe solo quien migra (el dueño del esquema nucleo), que lo necesita
  // para preparar puertas. Cualquier otro que llega a uno, de cualquier forma
  // (lo hereda, lo toma o lo administra, porque quien lo administra se lo da
  // a sí mismo) y por cualquier camino, se señala: los roles de la aplicación,
  // con qué entra el servidor y los de la plataforma.
  await regla(
    `with recursive h(rol, de) as (
       select r.oid, r.oid from pg_roles r
       union
       select h.rol, a.roleid from h join pg_auth_members a on a.member = h.de)
     select r.rolname || ' llega a ' || d.rolname as donde
     from h join pg_roles r on r.oid = h.rol join pg_roles d on d.oid = h.de
     where d.rolname ${DE_PUERTAS} and r.rolname not ${DE_PUERTAS} and not r.rolsuper
       and r.oid <> (select n.nspowner from pg_namespace n where n.nspname = 'nucleo')
     order by 1`,
    "solo quien migra recibe un rol de puertas: quien lo hereda, lo toma o lo administra actúa como dueño de sus puertas",
  );
  // Sobre una tabla, un rol de puertas solo lee, agrega y cambia: es una
  // lista de lo permitido, para que un permiso nuevo de PostgreSQL (MAINTAIN,
  // en la 17) no pase callado. Y no cambia lo que solo se anexa: un libro, o
  // una tabla con el disparador que rechaza todo cambio, sin condición.
  // Lo demás se lee en la foto del esquema (BD-15), tabla por tabla.
  await regla(
    `select x.donde || ': ' || r.rolname || ' tiene ' || x.permiso
            || case when x.permiso = 'UPDATE' then ' en una tabla que solo se anexa' else '' end as donde
     from (
       select c.oid, ${NOMBRE} as donde, a.grantee, a.privilege_type as permiso
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       cross join lateral aclexplode(c.relacl) a where ${PROPIO("n")}
       union all
       select c.oid, ${NOMBRE} || '.' || att.attname, a.grantee, a.privilege_type
       from pg_attribute att join pg_class c on c.oid = att.attrelid join pg_namespace n on n.oid = c.relnamespace
       cross join lateral aclexplode(att.attacl) a where ${PROPIO("n")} and att.attacl is not null
     ) x join pg_roles r on r.oid = x.grantee
     join pg_class c on c.oid = x.oid join pg_namespace n on n.oid = c.relnamespace
     left join nucleo.tabla_registrada t on t.esquema = n.nspname and t.tabla = c.relname
     where r.rolname ${DE_PUERTAS}
       and (x.permiso not in ('SELECT', 'INSERT', 'UPDATE')
            or (x.permiso = 'UPDATE'
                and (coalesce(t.clase = 'libro', false)
                     or exists (select 1 from pg_trigger g
                                where g.tgrelid = c.oid and g.tgqual is null
                                  and g.tgfoid = 'nucleo.rechazar_cambio_en_libro()'::regprocedure))))
     order by 1`,
    "un rol de puertas sobre una tabla solo lee, agrega y cambia, y lo que solo se anexa no lo cambia",
  );

  // Un esquema de proveedor lo usa solo coddvisor_trabajos: ni PUBLIC, ni los
  // roles de la aplicación, ni ningún otro rol que no sea el dueño. Ni el
  // esquema, ni sus tablas, ni sus funciones, ni sus tipos.
  const otroRol = (acl: string, dueño: string) =>
    `exists (select 1 from aclexplode(${acl}) x where x.grantee <> ${dueño}
               and x.grantee is distinct from (select oid from pg_roles where rolname = 'coddvisor_trabajos'))`;
  await regla(
    `select 'esquema ' || n.nspname as donde from pg_namespace n
       where n.nspname in (${DE_PROVEEDOR}) and ${otroRol("n.nspacl", "n.nspowner")}
     union all
     select ${NOMBRE} from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname in (${DE_PROVEEDOR}) and ${otroRol("c.relacl", "c.relowner")}
     union all
     select n.nspname || '.' || p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in (${DE_PROVEEDOR}) and (p.proacl is null or ${otroRol("p.proacl", "p.proowner")})
     union all
     select n.nspname || '.' || t.typname from pg_type t join pg_namespace n on n.oid = t.typnamespace
       where n.nspname in (${DE_PROVEEDOR}) and t.typacl is not null and ${otroRol("t.typacl", "t.typowner")}
     order by 1`,
    "es de un esquema de proveedor y se le da a un rol que no es coddvisor_trabajos",
  );
  // En un esquema de proveedor, solo lo que crea su herramienta: cada
  // relación de cualquier clase, cada firma de función y cada disparador.
  for (const [esquema, lista] of Object.entries(OBJETOS_DE_PROVEEDOR)) {
    const hay = await leerEsquemaDeProveedor(consultar, esquema);
    const relaciones = new Set(lista.relaciones);
    const funciones = new Set(lista.funciones);
    const disparadores = new Set(lista.disparadores);
    for (const r of hay.relaciones)
      if (!relaciones.has(r))
        faltas.push(`${esquema}.${r}: es de un esquema de proveedor y no la crea su herramienta`);
    for (const f of hay.funciones)
      if (!funciones.has(f))
        faltas.push(
          `${esquema}.${f}: es de un esquema de proveedor y su herramienta no crea esa función con esa firma`,
        );
    for (const d of hay.disparadores)
      if (!disparadores.has(d)) {
        const [tabla, disparador] = d.split(".");
        faltas.push(
          `${esquema}.${tabla}: el disparador ${disparador} es de un esquema de proveedor y no lo crea su herramienta`,
        );
      }
  }
  // coddvisor_trabajos no recibe el rol de otro, y nadie que herede o pueda
  // tomar coddvisor_trabajos hereda o toma además otro rol de la aplicación:
  // el esquema de proveedor queda solo para el proceso de los trabajos. La
  // pertenencia que PostgreSQL da a quien creó el rol (solo para
  // administrarlo, sin heredar ni tomarlo) no cuenta.
  await regla(
    `select 'coddvisor_trabajos recibe el rol ' || r.rolname as donde from pg_auth_members a
       join pg_roles r on r.oid = a.roleid
       where a.member = (select oid from pg_roles where rolname = 'coddvisor_trabajos')
     order by 1`,
    "coddvisor_trabajos no hereda ni toma el rol de nadie",
  );
  await regla(
    `with recursive h(rol, de) as (
       select r.oid, r.oid from pg_roles r
       union
       select h.rol, a.roleid from h join pg_auth_members a on a.member = h.de
         where a.inherit_option or a.set_option)
     select r.rolname || ' hereda o toma coddvisor_trabajos y ' ||
            string_agg(distinct d.rolname, ', ' order by d.rolname) filter (where d.rolname <> 'coddvisor_trabajos') as donde
     from h join pg_roles r on r.oid = h.rol join pg_roles d on d.oid = h.de
     where d.rolname like 'coddvisor\\_%'
     group by r.rolname
     having bool_or(d.rolname = 'coddvisor_trabajos') and count(distinct d.rolname) > 1
     order by 1`,
    "el rol de los trabajos no se junta con otro rol de la aplicación",
  );
  // Aun así, una función security definer fija search_path = pg_catalog, pg_temp (BD-05, BD-14)
  // y ninguna columna dice guardar datos de una persona.
  await regla(
    `select n.nspname || '.' || p.proname as donde from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in (${DE_PROVEEDOR}) and p.prosecdef
       and not (${SEARCH_PATH} = any (coalesce(p.proconfig, '{}')))`,
    "es de un esquema de proveedor, es security definer y no fija search_path = pg_catalog, pg_temp",
  );
  await regla(
    `select ${NOMBRE} || '.' || a.attname as donde from pg_attribute a
     join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     where a.attnum > 0 and not a.attisdropped and n.nspname in (${DE_PROVEEDOR})
       and col_description(c.oid, a.attnum) ~ '^\\[(personal|sensible)\\]'`,
    "es de un esquema de proveedor y dice guardar datos de una persona; ahí un trabajo lleva solo ids",
  );

  // El esquema extensions: nada nuestro que no traiga una extensión de la
  // lista, y ningún rol de la aplicación ni PUBLIC crea ahí. «Nuestro» es lo
  // que no es de un superusuario: en Supabase el esquema y sus funciones
  // propias (grant_pg_cron_access y las demás) son de supabase_admin, y
  // también trae uuid-ossp y pgcrypto; nada de eso es nuestro. Quien migra
  // (postgres en Supabase) no es superusuario, así que lo que cree aquí cuenta.
  const deLaLista = (catalogo: string, oid: string) =>
    `exists (select 1 from pg_depend d join pg_extension e on e.oid = d.refobjid
               where d.classid = '${catalogo}'::regclass and d.objid = ${oid} and d.deptype = 'e'
                 and e.extname in (${DE_EXTENSION}))`;
  const nuestro = (dueño: string) =>
    `not exists (select 1 from pg_roles r where r.oid = ${dueño} and r.rolsuper)`;
  const enExtensions = (
    catalogo: string,
    alias: string,
    esquema: string,
    nombre: string,
    dueño: string,
  ) =>
    `select n.nspname || '.' || ${alias}.${nombre} as donde from ${catalogo} ${alias}
       join pg_namespace n on n.oid = ${alias}.${esquema}
      where n.nspname = '${ESQUEMA_DE_EXTENSIONES}' and ${nuestro(`${alias}.${dueño}`)}
        and not ${deLaLista(catalogo, `${alias}.oid`)}`;
  await regla(
    `${enExtensions("pg_class", "c", "relnamespace", "relname", "relowner")} and c.relkind not in ('i', 'I', 't')
     union all ${enExtensions("pg_proc", "p", "pronamespace", "proname", "proowner")}
     union all ${enExtensions("pg_type", "t", "typnamespace", "typname", "typowner")}
       and t.typrelid = 0 and not (t.typcategory = 'A' and t.typelem <> 0)
     union all ${enExtensions("pg_operator", "o", "oprnamespace", "oprname", "oprowner")}
     union all ${enExtensions("pg_opclass", "oc", "opcnamespace", "opcname", "opcowner")}
     union all ${enExtensions("pg_opfamily", "of", "opfnamespace", "opfname", "opfowner")}
     union all ${enExtensions("pg_collation", "co", "collnamespace", "collname", "collowner")}
     order by 1`,
    "vive en extensions y no la trae una extensión de la lista",
  );
  await regla(
    `select 'esquema ' || n.nspname as donde from pg_namespace n
       where n.nspname = '${ESQUEMA_DE_EXTENSIONES}'
         and exists (select 1 from aclexplode(n.nspacl) x
                       where x.privilege_type = 'CREATE'
                         and (x.grantee = 0 or exists (select 1 from pg_roles r
                               where r.oid = x.grantee and r.rolname like 'coddvisor\\_%')))`,
    "deja crear a la aplicación, a un rol de puertas o a PUBLIC",
  );

  // La espera de la app de códigos vive solo en la base de Talento (RF-NEG-15,
  // decisión 1 de «Estrenar el segundo paso»); en la del ERP la sumará el paso 12.
  if (base === "talento-comunidad") faltas.push(...(await revisarPuertasQueDanAcceso(consultar)));

  return faltas;
}
