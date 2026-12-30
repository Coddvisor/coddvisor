// Las llaves del servidor vienen del entorno, nunca del repositorio
// (RNF-SEG-02). Si falta una o está mal, el servidor no arranca, y el error
// dice cuál es, nunca su valor.
import { z } from "zod";
import { ENCABEZADOS_DEL_REPARTIDOR } from "./puerta.ts";
import {
  ESPERA_POR_UNA_CONEXION_S,
  SEGUNDOS_DE_ESPERA_POR_UN_CANDADO,
  SEGUNDOS_POR_CONSULTA_POR_DEFECTO,
} from "./tiempos-de-la-base.ts";

const secreto = z.string().min(32);

/** Un origen: https, sin ruta. */
export const esOrigen = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && u.origin === v;
  } catch {
    return false;
  }
};

const vacioEsNada = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
/** Un texto que puede faltar. Vacío es lo mismo que no estar. */
const opcional = z.preprocess(vacioEsNada, z.string().optional());

/**
 * Lo que leen las dos funciones de Talento, la que atiende y la de los trabajos (en
 * Supabase los secretos son de todo el proyecto): la llave de Resend de las invitaciones
 * al equipo y la dirección de donde salen (RF-TAL-52). Las dos son opcionales: sin una,
 * ese correo está apagado y se invita con el enlace a la vista. No son las de los
 * códigos para entrar: cada correo tiene su propia cuenta y su propio subdominio.
 */
export const LO_DEL_CORREO_DEL_EQUIPO = {
  CORREO_DEL_EQUIPO_LLAVE: opcional,
  CORREO_DEL_EQUIPO_DIRECCION: opcional,
} as const;

/** El país donde opera Talento, en ISO 3166-1 de dos letras. Puede faltar. */
export const PAIS_DE_TALENTO = z.preprocess(
  vacioEsNada,
  z
    .string()
    .regex(/^[A-Z]{2}$/)
    .optional(),
);

const Esquema = z.object({
  /** El origen de Talento: https, sin ruta. */
  TALENTO_ORIGEN: z.string().url().refine(esOrigen),
  /** Otros orígenes desde donde se aceptan cambios, separados por comas. Opcional. */
  ORIGENES_DE_CONFIANZA: z.preprocess(
    (v) =>
      v === "" || v === undefined
        ? undefined
        : String(v)
            .split(",")
            .map((o) => o.trim())
            .filter((o) => o !== ""),
    z.array(z.string().refine(esOrigen)).optional(),
  ),
  AUTENTICACION_SECRETO: secreto,
  GOOGLE_CLIENTE_ID: z.string().min(1),
  GOOGLE_CLIENTE_SECRETO: z.string().min(1),
  PORTERO_LLAVE: secreto,
  /** Cifra los secretos de la app de códigos del equipo de Coddvisor. */
  SEGUNDO_PASO_LLAVE: secreto,
  /** La aplicación: un rol que solo puede tomar coddvisor_app. */
  BASE_DE_DATOS_URL: z.string().regex(/^postgres(ql)?:\/\//),
  /** Better Auth: un rol que hereda coddvisor_autenticacion y nada más. */
  BASE_DE_DATOS_URL_AUTENTICACION: z.string().regex(/^postgres(ql)?:\/\//),
  /**
   * La llave de Resend para los códigos con que se entra con el correo (RF-TAL-55) y de
   * quién llegan: «Coddvisor Talento <codigos@…>». Las dos son opcionales: sin una, el
   * correo está apagado, y la entrada queda solo con Google. Son el único interruptor.
   */
  CORREO_DE_CODIGOS_LLAVE: opcional,
  CORREO_DE_CODIGOS_REMITENTE: opcional,
  ...LO_DEL_CORREO_DEL_EQUIPO,
  /**
   * El freno técnico de los reportes de avisos sin cuenta: cuántos por IP y
   * por hora, contados en la memoria del proceso. La IP nunca se guarda.
   */
  REPORTES_POR_IP_POR_HORA: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(10_000).default(30),
  ),
  /**
   * El país donde opera Talento, en ISO 3166-1 de dos letras: el de sus
   * visitas, cuya zona dice el día y la hora del contador (RF-TAL-24). Sin él,
   * las visitas no se cuentan y la web se ve igual.
   */
  TALENTO_PAIS: PAIS_DE_TALENTO,
  /**
   * El freno técnico de las visitas: cuántas por IP y por hora se cuentan,
   * en la memoria del proceso. La IP nunca se guarda (RF-TAL-24). Las vistas
   * de los avisos llevan el mismo tope, contado aparte (RF-TAL-61).
   */
  VISITAS_POR_IP_POR_HORA: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(100_000).default(300),
  ),
  /**
   * El freno técnico de abrir invitaciones al equipo de Coddvisor (RF-TAL-52): cuántas
   * por IP y por hora, en la memoria del proceso. La IP nunca se guarda.
   */
  INVITACIONES_POR_IP_POR_HORA: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(10_000).default(60),
  ),
  /**
   * El encabezado del que se lee la IP de quien reporta: el que pone el
   * borde de confianza delante del servidor. Si el servidor queda detrás de
   * otro borde, se cambia aquí, no en el código. En el motor de Supabase no
   * se elige: es el del repartidor (EsquemaDelMotor).
   */
  CABECERA_DE_LA_IP: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z
      .string()
      .regex(/^[a-z0-9-]{1,64}$/)
      .default("cf-connecting-ip"),
  ),
  /**
   * Cuántas conexiones abre cada uno de los dos grupos de la base (la
   * aplicación y Better Auth) en cada copia del servidor. En el motor corren
   * muchas copias a la vez, y cada una cuenta contra el repartidor de
   * conexiones de Supabase: por eso pocas (R9, T6).
   */
  BASE_DE_DATOS_CONEXIONES: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(20).default(2),
  ),
  /**
   * Lo más que dura cada consulta de un pedido, en segundos (su
   * statement_timeout, puesto en cada transacción por conexion.ts). Pasado
   * el tope, la base la corta, deshace el pedido entero y la persona ve
   * «inténtelo de nuevo» (503). Más que la espera por un candado, para que un
   * candado tomado se lea como tal (55P03) y no como una consulta lenta;
   * menos que la espera por una conexión libre, para que el primero de la
   * fila reciba la conexión que suelta la consulta cortada antes de
   * rendirse. Solo el primero por cada conexión que se suelta, y solo si el
   * pedido que la tenía hacía una sola consulta lenta: los que siguen en la
   * fila pueden rendirse igual (QUEUE_TIMEOUT), y también responden 503
   * «inténtelo de nuevo». Por eso va de 4 a 9 s, y subirlo más pide mover
   * esas dos esperas (tiempos-de-la-base.ts), no solo el dato.
   *
   * Rige para los dos servidores, Talento y el sistema (EsquemaDelSistema),
   * porque comparten conexion.ts. Las rutas del sistema de hoy (identidad,
   * medios de cobro) leen y escriben pocas filas; un reporte que necesite más
   * de 9 s no cabe en un pedido y tendrá que correr aparte.
   */
  BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce
      .number()
      .int()
      .gt(SEGUNDOS_DE_ESPERA_POR_UN_CANDADO)
      .lt(ESPERA_POR_UNA_CONEXION_S)
      .default(SEGUNDOS_POR_CONSULTA_POR_DEFECTO),
  ),
  PUERTO: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(65535).default(8787),
  ),
});

/**
 * En el motor de Supabase (R9), además, el secreto que comparte con el
 * repartidor de Cloudflare, sin el que la puerta no deja pasar nada
 * (puerta.ts). Viaja en un encabezado: solo letras visibles de ASCII, sin
 * espacios. Pegado con un salto de línea al final, nunca llegaría igual, y la
 * puerta respondería 403 a todo, también al repartidor.
 *
 * La IP de quien reporta sale siempre del encabezado que pone el repartidor,
 * que es parte del contrato con él (puerta.ts), y no del entorno. La función
 * tiene su propia dirección pública: cf-connecting-ip ahí trae la IP del
 * repartidor, la misma para todos. Así, copiar el entorno de Node al motor no
 * deja a todos con un solo freno.
 */
const EsquemaDelMotor = Esquema.omit({ CABECERA_DE_LA_IP: true })
  .extend({ REPARTIDOR_SECRETO: secreto.regex(/^[!-~]+$/) })
  .transform((e) => ({ ...e, CABECERA_DE_LA_IP: ENCABEZADOS_DEL_REPARTIDOR.ip }));

/** Una lista de orígenes separados por comas. Opcional. */
const listaDeOrigenes = z.preprocess(
  (v) =>
    v === "" || v === undefined
      ? undefined
      : String(v)
          .split(",")
          .map((o) => o.trim())
          .filter((o) => o !== ""),
  z.array(z.string().refine(esOrigen)).optional(),
);

/**
 * El servidor del sistema (la gestión del negocio; plan de «Entrar con
 * Google», «Las llaves del servidor»). En Supabase las llaves son de todo el
 * proyecto, y Talento vive en el mismo: por eso las del sistema llevan nombre
 * propio. Comparte con Talento el cliente de Google, la llave del segundo paso
 * y las dos conexiones a la base: las cuentas y la base son las mismas.
 */
const EsquemaDelSistema = Esquema.pick({
  GOOGLE_CLIENTE_ID: true,
  GOOGLE_CLIENTE_SECRETO: true,
  SEGUNDO_PASO_LLAVE: true,
  BASE_DE_DATOS_URL: true,
  BASE_DE_DATOS_URL_AUTENTICACION: true,
  BASE_DE_DATOS_CONEXIONES: true,
  BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA: true,
  PUERTO: true,
}).extend({
  /** El origen del sistema: https, sin ruta. Solo de aquí se aceptan cambios. */
  GESTION_ORIGEN: z.string().url().refine(esOrigen),
  /** Otros orígenes desde donde el sistema acepta cambios, separados por comas. Opcional. */
  GESTION_ORIGENES_DE_CONFIANZA: listaDeOrigenes,
  /** Firma la cookie del sistema: con la de Talento, el valor de una cookie abriría la otra. */
  GESTION_AUTENTICACION_SECRETO: secreto,
  /** La llave del portero del sistema, anotada en la base como del sistema: así exige el acceso del negocio. */
  GESTION_PORTERO_LLAVE: secreto,
  /** De ella salen las llaves de los borradores de cada persona, en cada negocio y cada día. */
  GESTION_BORRADORES_SECRETO: secreto,
  /** A dónde lleva «Pedir acceso»: una dirección https o un correo (mailto:). No es secreta. */
  GESTION_PEDIR_ACCESO: z.string().refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" || (u.protocol === "mailto:" && u.pathname.includes("@"));
    } catch {
      return false;
    }
  }),
});

export type Entorno = z.infer<typeof Esquema>;
export type EntornoDelSistema = z.infer<typeof EsquemaDelSistema>;
export type EntornoDelMotor = z.infer<typeof EsquemaDelMotor>;

function leer<E extends z.ZodType>(
  esquema: E,
  env: Readonly<Record<string, string | undefined>>,
): z.infer<E> {
  const r = esquema.safeParse(env);
  if (r.success) return r.data;
  const llaves = [...new Set(r.error.issues.map((i) => String(i.path[0])))].sort();
  throw new Error(`El servidor no arranca: falta o está mal ${llaves.join(", ")}`);
}

export function leerEntorno(env: Readonly<Record<string, string | undefined>>): Entorno {
  return leer(Esquema, env);
}

export function leerEntornoDelSistema(
  env: Readonly<Record<string, string | undefined>>,
): EntornoDelSistema {
  return leer(EsquemaDelSistema, env);
}

export function leerEntornoDelMotor(
  env: Readonly<Record<string, string | undefined>>,
): EntornoDelMotor {
  return leer(EsquemaDelMotor, env);
}
