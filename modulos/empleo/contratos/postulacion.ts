// Los contratos de las postulaciones (RF-TAL-08 a 16): el perfil de quien
// busca trabajo, postular, mis postulaciones y retirar, lo que el negocio ve,
// lee y responde, y olvidarme. Lo que el negocio ve nunca trae la cuenta, el
// celular ni la fecha de nacimiento de la persona.
import { z } from "@hono/zod-openapi";
import { Operacion, SituacionDelAviso } from "./aviso.ts";
import { EntrevistaDelNegocio, MiEntrevista, SituacionDeEntrevista } from "./entrevista.ts";
import { CELULAR, ETAPAS_DE_POSTULACION, LIMITES_DEL_PERFIL } from "./valores.ts";

const Codigo = z.string().regex(/^[a-z_]+$/);
/** El código de una opción de las listas de un país. */
const CodigoDeLista = z
  .string()
  .regex(/^[a-z][a-z0-9_]*$/)
  .max(LIMITES_DEL_PERFIL.codigo);
const CodigoDeDistrito = z.string().min(1).max(LIMITES_DEL_PERFIL.codigo);
const sinRepetir = (l: readonly string[]) => new Set(l).size === l.length;
/**
 * Una lista de códigos elegidos. El máximo de aquí es solo un freno al tamaño
 * del pedido: cuántos se pueden elegir lo dice la política, y lo revisa la base.
 */
const elegidos = (codigo: z.ZodString) =>
  z.array(codigo).max(LIMITES_DEL_PERFIL.porLista).refine(sinRepetir).nullable().optional();

/** Un trabajo anterior: qué hizo, en qué tipo de negocio y cuánto tiempo. Nunca el nombre del negocio. */
export const TrabajoAnterior = z
  .strictObject({ oficio: Codigo, negocio: CodigoDeLista, tiempo: CodigoDeLista })
  .openapi("TrabajoAnterior");
export type TrabajoAnterior = z.infer<typeof TrabajoAnterior>;
const Fecha = z.string();

/**
 * El perfil como lo arma la persona. Puede guardarse a medias; para postular
 * bastan cuatro datos. Lo que se elige de las listas (RF-TAL-53) es optativo y
 * sin valor de fábrica: lo que no llega queda como estaba, y lo vacío se quita.
 * Así una página abierta desde antes no borra lo que no conoce.
 */
export const PerfilParaGuardar = z
  .object({
    /** El número de la operación: repetirla no guarda dos veces. */
    opId: z.uuid(),
    /** La versión que se vio; vacía la primera vez. */
    version: z.number().int().min(1).nullable(),
    nombre: z.string().trim().max(LIMITES_DEL_PERFIL.nombre).nullable(),
    fechaNacimiento: z.iso.date().nullable(),
    distrito: z.string().trim().max(LIMITES_DEL_PERFIL.distrito).nullable(),
    /** Solo números, con un + al inicio si lo tiene; se entrega recién en R4. */
    celular: z.string().regex(CELULAR.forma).nullable(),
    presentacion: z.string().trim().max(LIMITES_DEL_PERFIL.presentacion).nullable(),
    /** Del catálogo, sin repetir. */
    oficios: z.array(Codigo).max(LIMITES_DEL_PERFIL.oficios).refine(sinRepetir),
    /** Lo que escribió antes de «Dónde trabajó antes»: se conserva hasta que lo quite. */
    experiencia: z.string().trim().max(LIMITES_DEL_PERFIL.experiencia).nullable(),
    /** De qué país son las listas de las que elige. */
    pais: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .optional(),
    /** El distrito de la lista: con él, su nombre sale de ella y no de `distrito`. */
    distritoCodigo: CodigoDeDistrito.nullable().optional(),
    estudios: CodigoDeLista.nullable().optional(),
    aniosDeExperiencia: CodigoDeLista.nullable().optional(),
    trabajosAnteriores: z
      .array(TrabajoAnterior)
      .max(LIMITES_DEL_PERFIL.trabajosAnteriores)
      .nullable()
      .optional(),
    horarios: elegidos(CodigoDeLista),
    jornadas: elegidos(CodigoDeLista),
    distritosDondePuede: elegidos(CodigoDeDistrito),
    sabeHacer: elegidos(CodigoDeLista),
    puedeEmpezarYa: z.boolean().optional(),
  })
  .openapi("PerfilParaGuardar");
export type PerfilParaGuardar = z.infer<typeof PerfilParaGuardar>;

export const Perfil = z
  .object({
    id: z.uuid(),
    nombre: z.string().nullable(),
    fechaNacimiento: z.string().nullable(),
    distrito: z.string().nullable(),
    celular: z.string().nullable(),
    presentacion: z.string().nullable(),
    oficios: z.array(z.string()),
    experiencia: z.string().nullable(),
    /** La versión de la fila: se devuelve al cambiarlo. */
    version: z.number().int(),
    // Lo que se elige (RF-TAL-53). El servidor siempre lo manda.
    pais: z.string().nullable().optional(),
    /** El código del distrito donde vive, o null si lo escribió a mano. */
    distritoCodigo: z.string().nullable().optional(),
    estudios: z.string().nullable().optional(),
    aniosDeExperiencia: z.string().nullable().optional(),
    trabajosAnteriores: z.array(TrabajoAnterior).optional(),
    horarios: z.array(z.string()).optional(),
    jornadas: z.array(z.string()).optional(),
    /** Con su nombre, para mostrarlos sin bajar la lista de distritos. */
    distritosDondePuede: z.array(z.object({ codigo: z.string(), nombre: z.string() })).optional(),
    sabeHacer: z.array(z.string()).optional(),
    /** Ya apagado si pasó su plazo. */
    puedeEmpezarYa: z.boolean().optional(),
    /** Lo que tiene marcado y ya no se ofrece, con su nombre: las listas de hoy no lo traen. */
    retiradas: z
      .array(z.object({ lista: z.string(), codigo: z.string(), nombre: z.string() }))
      .optional(),
  })
  .openapi("PerfilDePostulante");
export type Perfil = z.infer<typeof Perfil>;

export const MiPerfil = z.object({ perfil: Perfil.nullable() }).openapi("MiPerfil");
export type MiPerfil = z.infer<typeof MiPerfil>;

export const PerfilGuardado = z
  .object({ id: z.uuid(), version: z.number().int() })
  .openapi("PerfilGuardado");
export type PerfilGuardado = z.infer<typeof PerfilGuardado>;

/** Postular: a una opción, con la versión del aviso y la del consentimiento que la persona vio. */
export const Postular = z
  .object({
    opId: z.uuid(),
    opcionId: z.uuid(),
    numeroDeVersion: z.number().int().min(1),
    consentimiento: z.number().int().min(1),
  })
  .openapi("Postular");
export type Postular = z.infer<typeof Postular>;

export const Postulado = z.object({ id: z.uuid() }).openapi("Postulado");
export type Postulado = z.infer<typeof Postulado>;

export const SituacionDePostulacion = z.enum([
  "enviada",
  "me_interesa",
  "para_la_proxima",
  "esta_vez_no",
  "retirada",
  "olvidada",
  /** Desde R8 (RF-TAL-23): el aviso terminó sin que el negocio respondiera. */
  "aviso_cerrado",
  "aviso_vencido",
]);
export type SituacionDePostulacion = z.infer<typeof SituacionDePostulacion>;

/**
 * Lo que la persona envió: nunca el correo, el celular ni la fecha de
 * nacimiento. Vacía si la retiró. Lo elegido de las listas (RF-TAL-53) viaja con
 * su nombre, para que se lea igual aunque la lista cambie; lo que no llenó, y
 * todo en una copia de antes, no viene.
 */
export const Copia = z
  .object({
    nombre: z.string().nullable(),
    distrito: z.string().nullable(),
    oficios: z.array(z.string()),
    experiencia: z.string().nullable(),
    presentacion: z.string().nullable(),
    estudios: z.string().optional(),
    aniosDeExperiencia: z.string().optional(),
    /** El oficio va por su código, como los de `oficios`; lo demás, por su nombre. */
    trabajosAnteriores: z
      .array(z.object({ oficio: z.string(), negocio: z.string(), tiempo: z.string() }))
      .optional(),
    horarios: z.array(z.string()).optional(),
    jornadas: z.array(z.string()).optional(),
    distritosDondePuede: z.array(z.string()).optional(),
    sabeHacer: z.array(z.string()).optional(),
    /** Solo viene si podía cuando postuló: la copia no cambia y el tiempo pasa. */
    puedeEmpezarYa: z.literal(true).optional(),
  })
  .openapi("CopiaDeLaPostulacion");
export type Copia = z.infer<typeof Copia>;

/** Una postulación en la lista de la persona. */
export const MiPostulacionEnLista = z
  .object({
    id: z.uuid(),
    avisoId: z.uuid(),
    opcionId: z.uuid(),
    puesto: z.string(),
    distrito: z.string(),
    situacion: SituacionDePostulacion,
    motivo: z.string().nullable(),
    enviadaEn: Fecha,
    venceEn: Fecha,
    respondidaEn: Fecha.nullable(),
    ocupaCupo: z.boolean(),
    /**
     * Su entrevista por responder o aceptada, o null. Una cancelada, o una cuya
     * hora ya pasó, no viene (RF-TAL-09, R30). La completa, con la dirección, en
     * la postulación abierta.
     */
    entrevista: z
      .object({
        situacion: z.enum(["propuesta", "aceptada"]),
        iniciaEn: Fecha,
        /** El huso del local, para mostrar el día y la hora de allá. */
        zonaHoraria: z.string(),
      })
      .nullable(),
    /**
     * Quién escribió lo último en la conversación. null si no hay mensajes, si
     * ya no se conversa, si la silenció o si bloqueó al negocio.
     */
    ultimoMensajeDe: z.enum(["persona", "negocio"]).nullable(),
    /** Lo único que dice la fila, o null. El orden lo decide la base, igual para la web y la app. */
    loPrimero: z.enum(["responder_entrevista", "leer_mensaje", "ir_a_la_entrevista"]).nullable(),
  })
  .openapi("MiPostulacionEnLista");
export type MiPostulacionEnLista = z.infer<typeof MiPostulacionEnLista>;

/** El cupo de la persona (RF-TAL-15): cuántas puede tener esperando, cuántas ocupa y cuándo se libera la primera. */
export const Cupo = z
  .object({
    cupo: z.number().int(),
    ocupadas: z.number().int(),
    seLiberaEn: Fecha.nullable(),
  })
  .openapi("CupoDePostulaciones");
export type Cupo = z.infer<typeof Cupo>;

export const MisPostulaciones = z
  .object({
    postulaciones: z.array(MiPostulacionEnLista),
    /** El cursor de la página siguiente, o null si no hay más. */
    siguiente: z.uuid().nullable(),
    cupo: Cupo,
  })
  .openapi("MisPostulaciones");
export type MisPostulaciones = z.infer<typeof MisPostulaciones>;

/** Un paso de la línea de tiempo: una situación de la postulación o un paso de su entrevista. */
export const PasoDeLaLinea = z.enum([
  ...SituacionDePostulacion.options,
  "entrevista_propuesta",
  "entrevista_aceptada",
  "entrevista_realizada",
  "entrevista_cancelada",
]);
export type PasoDeLaLinea = z.infer<typeof PasoDeLaLinea>;

/**
 * Un paso de la línea de tiempo de la persona: las situaciones de su
 * postulación y los pasos de su entrevista (propuesta, aceptada, cancelada).
 */
export const EventoDePostulacion = z
  .object({
    hacia: PasoDeLaLinea,
    /**
     * coddvisor desde R5: el equipo retiró el aviso y canceló la entrevista.
     * aviso desde R8: el aviso se cerró o venció sin respuesta.
     */
    quien: z.enum(["persona", "negocio", "coddvisor", "aviso"]),
    motivo: z.string().nullable(),
    ocurridoEn: Fecha,
  })
  .openapi("EventoDePostulacion");
export type EventoDePostulacion = z.infer<typeof EventoDePostulacion>;

/** Una postulación de la persona, con su copia y su línea de tiempo. */
export const MiPostulacion = MiPostulacionEnLista.omit({
  ultimoMensajeDe: true,
  loPrimero: true,
})
  .extend({
    copia: Copia.nullable(),
    /**
     * Cómo se lee hoy (RF-TAL-23): la situación, o aviso_cerrado o aviso_vencido
     * si el aviso terminó sin respuesta. Es lo que se manda al retirarla.
     */
    situacionALaVista: z.string(),
    /** Si el catálogo de pasos deja retirarla desde su situación de hoy. */
    sePuedeRetirar: z.boolean(),
    eventos: z.array(EventoDePostulacion),
    /** Su última entrevista, o null; la dirección, solo aceptada y en el local (RF-TAL-11 y 14). */
    entrevista: MiEntrevista.nullable(),
    /** Las últimas veces que el negocio vio su celular (hasta 20), en orden; nunca quién lo vio. */
    celularVistoEn: z.array(Fecha),
    /** Cuántas veces lo vio en total. */
    celularVistoVeces: z.number().int().min(0),
    /** Si silenció las notificaciones de la conversación. */
    silenciada: z.boolean(),
    /** Si bloqueó al negocio del aviso. */
    negocioBloqueado: z.boolean(),
  })
  .openapi("MiPostulacion");
export type MiPostulacion = z.infer<typeof MiPostulacion>;

/**
 * Retirar desde lo que la persona vio (RF-TAL-23, R8): la situación en que se
 * le mostró la postulación. Si ya cambió, no se hace nada y se responde cómo
 * está. Nunca se retira a ciegas.
 */
export const PedidoDeRetirar = Operacion.extend({ desde: z.string().min(1) }).openapi(
  "PedidoDeRetirar",
);
export type PedidoDeRetirar = z.infer<typeof PedidoDeRetirar>;

/**
 * Cómo quedó: retirada; la situación de ahora, si ya no estaba como la vio;
 * o la de un aviso que terminó (cerrado o vencido), que se conserva al
 * quitarla de su lista.
 */
export const PostulacionRetirada = z
  .object({
    id: z.uuid(),
    situacion: SituacionDePostulacion,
  })
  .openapi("PostulacionRetirada");
export type PostulacionRetirada = z.infer<typeof PostulacionRetirada>;

/** Olvidarme: si la cuenta quedó olvidada y su sesión cerrada (una integrante de un negocio la conserva). */
export const Olvidada = z.object({ sesionCerrada: z.boolean() }).openapi("Olvidada");
export type Olvidada = z.infer<typeof Olvidada>;

// ---------------------------------------------------------------------------
// Lo que ve el negocio.
// ---------------------------------------------------------------------------

/** En qué etapa de Postulantes está (RF-TAL-49): una de las de valores.ts. */
export const EtapaDePostulacion = z.enum(ETAPAS_DE_POSTULACION);
export type EtapaDePostulacion = z.infer<typeof EtapaDePostulacion>;

/** Un toque que el negocio puede dar desde la situación de hoy, del catálogo de pasos. */
export const PasoDelNegocio = z
  .object({ toque: Codigo, requiereMotivo: z.boolean() })
  .openapi("PasoDelNegocio");
export type PasoDelNegocio = z.infer<typeof PasoDelNegocio>;

/**
 * Una postulación en la lista de un aviso: de la persona, solo el nombre, el
 * distrito y los años de experiencia, y solo si el negocio ya la abrió
 * (RF-TAL-10). Verla no gasta lecturas.
 */
export const PostulacionEnLista = z
  .object({
    id: z.uuid(),
    opcionId: z.uuid(),
    situacion: SituacionDePostulacion,
    motivo: z.string().nullable(),
    enviadaEn: Fecha,
    vistaPrimeraEn: Fecha.nullable(),
    respondidaEn: Fecha.nullable(),
    version: z.number().int(),
    /** La situación de su última entrevista, o null si no tiene. */
    entrevistaSituacion: SituacionDeEntrevista.nullable(),
    /** El día y la hora de su última entrevista. */
    entrevistaEn: Fecha.nullable(),
    /**
     * Si es de quien mira: la que postuló antes de sumarse al negocio. No la
     * puede leer ni tocar (403, talento.errores.postulacion_propia). Nunca dice
     * de quién es otra. El servidor siempre lo manda.
     */
    esSuya: z.boolean().optional(),
    /** Desde R41, en qué etapa está. El servidor siempre lo manda, como los dos que siguen. */
    etapa: EtapaDePostulacion.optional(),
    /** El nombre que envió, si el negocio ya la abrió; null si no, o si es de quien mira. */
    nombre: z.string().nullable().optional(),
    /** Si se puede responder desde la lista: ya se abrió, no es de quien mira y le queda un toque. */
    sePuedeResponder: z.boolean().optional(),
    /**
     * Desde el 30-dic-2026, los toques que le quedan, un botón cada uno: los mismos de su seguimiento. Un servidor
     * de antes no los manda, ni los dos que siguen.
     */
    pasos: z.array(PasoDelNegocio).optional(),
    /** El distrito que eligió de la lista de su país, con la regla de `nombre`. Uno escrito a mano va en la ficha. */
    distrito: z.string().nullable().optional(),
    /** Los años de experiencia que eligió de la lista, con la regla de `nombre`. Lo que escribió a mano va en la ficha. */
    experiencia: z.string().nullable().optional(),
  })
  .openapi("PostulacionEnLista");
export type PostulacionEnLista = z.infer<typeof PostulacionEnLista>;

export const PostulacionesDelAviso = z
  .object({
    postulaciones: z.array(PostulacionEnLista),
    /**
     * El cursor de la página que sigue, si esta vino llena: esa puede venir vacía.
     * En una etapa, si queda alguien lo dice cuantas (PostulacionesPorEtapa).
     */
    siguiente: z.uuid().nullable(),
  })
  .openapi("PostulacionesDelAviso");
export type PostulacionesDelAviso = z.infer<typeof PostulacionesDelAviso>;

/**
 * Las primeras de cada etapa y cuántas tiene (RF-TAL-49). Vienen siempre todas
 * las etapas, en su orden, también las que no tienen a nadie. Un servidor
 * anterior a R41 responde a este pedido con PostulacionesDelAviso, sin etapas.
 */
export const PostulacionesPorEtapa = z
  .object({
    etapas: z.array(
      z.object({
        etapa: EtapaDePostulacion,
        /** Cuántas tiene en total, no solo las que vienen aquí. */
        cuantas: z.number().int().min(0),
        postulaciones: z.array(PostulacionEnLista),
        /** El cursor de lo que sigue, que se pide con la etapa, o null si no hay más. */
        siguiente: z.uuid().nullable(),
      }),
    ),
  })
  .openapi("PostulacionesPorEtapa");
export type PostulacionesPorEtapa = z.infer<typeof PostulacionesPorEtapa>;

/**
 * Los avisos cuyos postulantes puede revisar la persona (RF-TAL-49), ya en
 * orden: el primero es a donde lleva «Postulantes» del menú, y todos llenan el
 * selector. Vacía si no revisa en ningún local o si ninguno se publicó todavía.
 */
export const AvisosConPostulantes = z
  .object({
    avisos: z.array(
      z.object({
        id: z.uuid(),
        establecimientoId: z.uuid(),
        puesto: z.string(),
        situacion: SituacionDelAviso,
        publicadoEn: Fecha,
        /** Cuántas esperan su primera respuesta: el mismo número de Mis avisos (RF-TAL-39). */
        esperanRespuesta: z.number().int().min(0),
      }),
    ),
  })
  .openapi("AvisosConPostulantes");
export type AvisosConPostulantes = z.infer<typeof AvisosConPostulantes>;

/** Un motivo de Esta vez no que respalda la versión del aviso que aceptó la persona, con la clave de su texto. */
export const MotivoDeRespuesta = z
  .object({ codigo: Codigo, clave: z.string() })
  .openapi("MotivoDeRespuesta");
export type MotivoDeRespuesta = z.infer<typeof MotivoDeRespuesta>;

/** Una postulación abierta por el negocio: gasta una lectura del día. */
export const PostulacionLeida = z
  .object({
    id: z.uuid(),
    avisoId: z.uuid(),
    opcionId: z.uuid(),
    situacion: SituacionDePostulacion,
    motivo: z.string().nullable(),
    copia: Copia.nullable(),
    cumpleLaEdad: z.boolean(),
    enviadaEn: Fecha,
    respondidaEn: Fecha.nullable(),
    /** La versión que se leyó: se devuelve al responder. */
    version: z.number().int(),
    /** Los toques que puede dar hoy, y si piden motivo. */
    pasos: z.array(PasoDelNegocio),
    /** Los motivos que respalda la versión del aviso que aceptó la persona. */
    motivos: z.array(MotivoDeRespuesta),
  })
  .openapi("PostulacionLeida");
export type PostulacionLeida = z.infer<typeof PostulacionLeida>;

/** Uno de los toques del negocio, del catálogo de pasos, con su motivo si el paso lo pide. */
export const Toque = z
  .object({
    opId: z.uuid(),
    toque: Codigo,
    motivo: Codigo.nullable(),
    version: z.number().int().min(1),
    /**
     * La entrevista que vio quien responde, con su versión, o null si no vio
     * ninguna: responder desde Me interesa la cancela, y si cambió no se responde
     * (RF-TAL-14). Quien no la manda dice que no vio ninguna.
     */
    entrevista: z
      .object({ id: z.uuid(), version: z.number().int().min(1) })
      .nullable()
      .default(null),
  })
  .openapi("Toque");
export type Toque = z.infer<typeof Toque>;

export const Respondida = z
  .object({ id: z.uuid(), situacion: SituacionDePostulacion })
  .openapi("PostulacionRespondida");
export type Respondida = z.infer<typeof Respondida>;

/** Un paso de la línea de tiempo, para el negocio: con la entrevista de cada paso de entrevista. */
export const EventoDelSeguimiento = EventoDePostulacion.extend({
  hacia: PasoDeLaLinea,
  entrevistaId: z.uuid().nullable(),
}).openapi("EventoDelSeguimiento");
export type EventoDelSeguimiento = z.infer<typeof EventoDelSeguimiento>;

/**
 * En qué va una postulación, para el negocio: sin datos personales y sin gastar
 * lecturas. Desde R41 (RF-TAL-49) dice además con qué se responde, para hacerlo
 * desde la lista: se manda su versión y la entrevista que trae.
 */
export const Seguimiento = z
  .object({
    id: z.uuid(),
    situacion: SituacionDePostulacion,
    motivo: z.string().nullable(),
    version: z.number().int(),
    /** Si el negocio ya la abrió: sin abrirla no se responde. El servidor siempre lo manda, como los dos que siguen. */
    abierta: z.boolean().optional(),
    /** Los toques que puede dar hoy; vacío si nadie la abrió o si no le queda ninguno. */
    pasos: z.array(PasoDelNegocio).optional(),
    /** Los motivos que respalda la versión del aviso que aceptó la persona; vacío como el anterior. */
    motivos: z.array(MotivoDeRespuesta).optional(),
    /**
     * Desde el 12-dic-2026 (RF-TAL-14): si la entrevista que se propondría es la
     * primera (todavía no hubo una realizada). La primera es por llamada.
     */
    primeraEntrevista: z.boolean(),
    /**
     * Si la que se propondría puede ser en el local, y por qué no: el negocio es
     * persona natural (o su RUC no está consultado) o el equipo todavía no
     * verificó la dirección del local. Nunca trae la dirección.
     */
    enLocal: z.object({
      permitido: z.boolean(),
      motivo: z.enum(["persona_natural", "direccion_sin_verificar"]).nullable(),
    }),
    /** La entrevista vigente (propuesta o aceptada), o null. */
    entrevista: EntrevistaDelNegocio.nullable(),
    eventos: z.array(EventoDelSeguimiento),
  })
  .openapi("SeguimientoDePostulacion");
export type Seguimiento = z.infer<typeof Seguimiento>;
