// Lo que lee y decide el equipo de Coddvisor (RF-TAL-06): la cola, un caso y
// su resolución, y su app de códigos.
import { z } from "@hono/zod-openapi";
import { MensajeEnLaCola } from "./escribanos.ts";
import { CambioDeFichaEnLaCola } from "./ficha-del-negocio.ts";
import { ReportesDelCaso } from "./reporte.ts";
import { MOTIVOS_DE_ENTRADA } from "./valores.ts";

/**
 * Por qué entró un caso a la cola: los motivos de valores.ts.
 * Las respuestas lo dan como texto, para no romper a quien ya las lee.
 */
export const MotivoDeEntrada = z.enum(MOTIVOS_DE_ENTRADA);
export type MotivoDeEntrada = z.infer<typeof MotivoDeEntrada>;

export const CasoDeLaCola = z.object({
  id: z.uuid(),
  motivoDeEntrada: z.string(),
  puesto: z.string(),
  /** null si se borró la dirección del local (RF-TAL-16). */
  distrito: z.string().nullable(),
  entroEn: z.string(),
  /** Desde R5: cuántos reportes tiene un caso de reporte (0 en otro) y su motivo más grave. */
  reportes: z.number().int().min(0).optional(),
  motivoMasGrave: z.string().nullable().optional(),
});
export const Cola = z
  .object({
    casos: z.array(CasoDeLaCola),
    /** Desde R39: los mensajes a Coddvisor que esperan respuesta, el más antiguo primero (RF-TAL-47). */
    mensajes: z.array(MensajeEnLaCola).optional(),
    /** Desde R46: los negocios que cambiaron su nombre o su frase, el más antiguo primero (RF-TAL-54). */
    cambiosDeFicha: z.array(CambioDeFichaEnLaCola).optional(),
  })
  .openapi("ColaDelEquipo");
export type Cola = z.infer<typeof Cola>;

/** Una opción de sueldo del aviso, como la lee el equipo. */
const OpcionDelCaso = z.object({
  orden: z.number().int(),
  sueldo: z.string().nullable(),
  moneda: z.string(),
  unidad: z.string().nullable(),
  horasPorSemana: z.number().int().nullable(),
  /** Desde el 8-dic-2026. Vacío en lo guardado antes. */
  diasPorSemana: z.number().int().nullable(),
  personas: z.number().int().nullable(),
});

/**
 * Un texto del aviso que tocó un reporte (RF-TAL-17), tal como salió: el que
 * estaba a la vista al reportar (publicada) o el que aceptó quien postuló y
 * reportó, si es otro (aceptada). Nunca dice quién, cuántos ni cuándo.
 */
export const TextoReportado = z
  .object({
    papel: z.enum(["publicada", "aceptada"]),
    /** Si se lee igual que el aviso de hoy: el puesto, las tareas, el oficio y las opciones. */
    igualAlDeHoy: z.boolean(),
    puesto: z.string(),
    tareas: z.string(),
    oficio: z.string(),
    pideExperiencia: z.boolean(),
    opciones: z.array(OpcionDelCaso),
  })
  .openapi("TextoReportado");
export type TextoReportado = z.infer<typeof TextoReportado>;

export const Caso = z
  .object({
    id: z.uuid(),
    /**
     * pendiente, o cómo terminó, con la palabra de su motivo de entrada (R10,
     * decisión 12): un aviso que espera, aprobada, rechazada o
     * cerrada_por_el_negocio (el negocio lo cerró mientras esperaba); un
     * reporte, desestimada o retirada_por_el_equipo; cancelaciones, revisada.
     */
    situacion: z.enum([
      "pendiente",
      "aprobada",
      "rechazada",
      "cerrada_por_el_negocio",
      "desestimada",
      "retirada_por_el_equipo",
      "revisada",
    ]),
    motivoDeEntrada: z.string(),
    motivo: z.string().nullable(),
    entroEn: z.string(),
    negocio: z.string(),
    /** null si se borró la dirección del local (RF-TAL-16). */
    distrito: z.string().nullable(),
    puesto: z.string(),
    tareas: z.string(),
    oficio: z.string(),
    pideExperiencia: z.boolean(),
    /**
     * Un caso de cancelaciones: cuántas entrevistas ya aceptadas canceló el
     * negocio en la ventana del caso, y cuándo. null en otro caso.
     */
    cancelaciones: z
      .object({ veces: z.number().int().min(0), fechas: z.array(z.string()) })
      .nullable(),
    /** Desde R5, un caso de reporte: cuántos por motivo y cuándo, nunca quién. null en otro caso. */
    reportes: ReportesDelCaso.nullable().optional(),
    /**
     * Desde R34, un caso de reporte: cómo está el aviso hoy. corrigiendose, si
     * el negocio lo cerró para corregirlo o ya lo está cambiando; no_aprobado,
     * si no pasó la revisión; retirado, si lo retiró el equipo y no ha vuelto.
     * null en otro caso.
     */
    avisoHoy: z
      .enum([
        "a_la_vista",
        "pausado",
        "vencido",
        "cerrado",
        "corrigiendose",
        "esperando_al_equipo",
        "no_aprobado",
        "retirado",
      ])
      .nullable()
      .optional(),
    /**
     * Desde R34, un caso de reporte: los textos que se reportaron, los
     * publicados primero y el más nuevo antes. El puesto, las tareas y las
     * opciones del caso son los de hoy, que el negocio pudo cambiar después.
     * null en otro caso.
     */
    textos: z.array(TextoReportado).nullable().optional(),
    /**
     * Desde el 12-dic-2026, el caso del primer aviso de una persona jurídica: la
     * dirección de su local y si la marca del equipo sigue valiendo, para
     * verificarla (RF-TAL-14). null en otro caso, y siempre en una persona natural.
     */
    direccionDelLocal: z
      .object({
        /** El id del negocio y el del local: los pide la ruta que verifica. */
        negocio: z.uuid(),
        local: z.uuid(),
        /** Los dos, null si se borró la dirección del local (RF-TAL-16): ya no hay nada que revisar. */
        nombre: z.string().nullable(),
        direccion: z.string().nullable(),
        /** La huella de esta dirección: la ruta que verifica la pide, para marcar la que se vio. */
        huella: z.string().regex(/^[0-9a-f]{64}$/),
        verificada: z.boolean(),
        verificadaEn: z.string().nullable(),
      })
      .nullable()
      .optional(),
    /**
     * Desde R29, el caso del primer aviso de una empresa: su RUC y su razón
     * social, para compararlos con el nombre escrito (RF-TAL-06). Sin miradaEn,
     * la carga del padrón todavía no la miró y no se puede aprobar; con
     * miradaEn y sin razonSocial, la miró y no la pudo leer. null en otro caso,
     * y siempre en una persona natural.
     */
    empresa: z
      .object({
        identificadorTributario: z.string(),
        razonSocial: z.string().nullable(),
        miradaEn: z.string().nullable(),
      })
      .nullable()
      .optional(),
    /** Desde R46: la frase del negocio, que sale en el aviso (RF-TAL-54). null si no tiene. */
    frase: z.string().nullable().optional(),
    /**
     * Desde R46, el primer aviso de un negocio que ya guardó su ficha: la huella
     * del nombre y la frase que se leen aquí. Aprobar la devuelve.
     */
    huellaDeLaFicha: z.string().nullable().optional(),
    opciones: z.array(OpcionDelCaso),
  })
  .openapi("CasoDelEquipo");
export type Caso = z.infer<typeof Caso>;

/**
 * En un caso de reporte (RF-TAL-17), aprobar es desestimarlo (el aviso queda
 * como estaba) y rechazar es retirar el aviso, con un motivo del equipo.
 */
export const Resolver = z
  .discriminatedUnion("decision", [
    z.object({
      decision: z.literal("aprobar"),
      /** La que trajo el caso, si trajo una: se aprueban el nombre y la frase que se leyeron. */
      huellaDeLaFicha: z
        .string()
        .regex(/^[0-9a-f]{64}$/)
        .nullable()
        .optional(),
    }),
    z.object({
      decision: z.literal("rechazar"),
      motivo: z.string().regex(/^[a-z_]+$/),
    }),
  ])
  .openapi("ResolverCaso");
export type Resolver = z.infer<typeof Resolver>;

/** Cómo terminó el caso que se acaba de resolver, con la palabra de su motivo de entrada. */
export const Resuelto = z
  .object({
    id: z.uuid(),
    situacion: z.enum([
      "aprobada",
      "rechazada",
      "desestimada",
      "retirada_por_el_equipo",
      "revisada",
    ]),
  })
  .openapi("CasoResuelto");
export type Resuelto = z.infer<typeof Resuelto>;

/** El negocio y el local cuya dirección verifica o revoca el equipo. */
export const ConLocalDelNegocio = z.object({ negocio: z.uuid(), local: z.uuid() });

/**
 * El equipo verifica (true) o revoca (false) la dirección de un local, tal como
 * está hoy (RF-TAL-14, decisión del 12-dic-2026). Verificar lleva la huella de
 * la dirección que el equipo vio en el caso: si cambió, no se marca. Repetir
 * lo mismo no cambia nada.
 */
export const VerificarDireccion = z
  .object({
    verificada: z.boolean(),
    huella: z
      .string()
      .regex(/^[0-9a-f]{64}$/)
      .nullable()
      .optional(),
  })
  .openapi("VerificarDireccionDelLocal");
export type VerificarDireccion = z.infer<typeof VerificarDireccion>;

/** Cómo quedó la marca: cuándo se verificó o se revocó (null si nunca hubo una). */
export const DireccionMarcada = z
  .object({
    local: z.uuid(),
    verificada: z.boolean(),
    verificadaEn: z.string().nullable(),
  })
  .openapi("DireccionDelLocalMarcada");
export type DireccionMarcada = z.infer<typeof DireccionMarcada>;

// ---------------------------------------------------------------------------
// El panel del equipo (R13): las cifras, los negocios, quién lo ve y lo anotado.
// ---------------------------------------------------------------------------

/**
 * Cómo se miran las cifras (RF-TAL-24): dia es hoy, hora por hora; semana y
 * mes, los últimos 7 y 30 días hasta hoy, día por día. Hoy es el del país
 * donde opera Talento.
 */
export const Periodo = z.enum(["dia", "semana", "mes"]);
export type Periodo = z.infer<typeof Periodo>;
export const PedirCifras = z.object({ periodo: Periodo });

const Suma = z.object({ codigo: z.string(), visitas: z.number().int().min(0) });

/** Solo sumas: ninguna cifra nombra a una persona ni a un negocio. */
export const CifrasDeTalento = z
  .object({
    periodo: Periodo,
    serie: z.array(
      z.object({
        /** El día (AAAA-MM-DD) o la hora (AAAA-MM-DDTHH:00) del país. */
        inicio: z.string(),
        visitas: z.number().int().min(0),
        postulaciones: z.number().int().min(0),
        respondidasATiempo: z.number().int().min(0),
      }),
    ),
    /** Lo más visto, por tipo de página. */
    paginas: z.array(Suma),
    /** De dónde llegan. */
    origenes: z.array(Suma),
    /** Desde qué equipo. */
    equipos: z.array(Suma),
    negociosVerificados: z.number().int().min(0),
    avisosAbiertos: z.number().int().min(0),
    avisosPausados: z.number().int().min(0),
  })
  .openapi("CifrasDeTalento");
export type CifrasDeTalento = z.infer<typeof CifrasDeTalento>;

/**
 * Lo que llega en la dirección, tal cual. La ruta revisa primero que el rol vea
 * la parte y después el pedido, con PedirCifras, PedirNegocios o PedirAnotado:
 * a quien no la ve, un pedido mal hecho también responde 404 (R13, decisión 6).
 */
export const PedirCifrasSinRevisar = z.object({ periodo: z.string().optional() });
export const PaginaSinRevisar = z.object({
  cursor: z.string().optional(),
  limite: z.string().optional(),
});

/** Una página de una lista del panel: el cursor que devolvió la anterior y cuántas filas. */
const Limite = z.coerce.number().int().min(1).max(100).optional();
export const PedirNegocios = z.object({
  cursor: z
    .string()
    .regex(/^[01]\|[0-9a-f-]{36}$/)
    .optional(),
  limite: Limite,
});
export const PedirAnotado = z.object({ cursor: z.uuid().optional(), limite: Limite });

/** Cada negocio y lo que se sabe de su RUC (RF-TAL-04). Nunca el RUC, la razón social ni la dirección. */
export const NegociosDelEquipo = z
  .object({
    negocios: z.array(
      z.object({
        id: z.uuid(),
        nombre: z.string().nullable(),
        /** Cómo figura según la consulta más reciente: activo_y_habido, no_habido, de_baja o no_existe. */
        situacionDelRuc: z.string().nullable(),
        /** Desde qué día del país figura así (AAAA-MM-DD). */
        desde: z.string().nullable(),
        esperaRevision: z.boolean(),
      }),
    ),
    /** Para pedir la página siguiente; vacío al final. */
    cursor: z.string().nullable(),
  })
  .openapi("NegociosDelEquipo");
export type NegociosDelEquipo = z.infer<typeof NegociosDelEquipo>;

/** Quién tiene un rol vigente en Talento (RF-TAL-25). */
export const QuienesVenElPanel = z
  .object({
    personas: z.array(
      z.object({
        cuentaId: z.uuid(),
        /** Vacío si la persona se olvidó. */
        nombre: z.string().nullable(),
        /** El código del rol, del catálogo del equipo. */
        rol: z.string(),
        desde: z.string(),
        /** Su último segundo paso; vacío si nunca lo dio. */
        ultimaVez: z.string().nullable(),
      }),
    ),
  })
  .openapi("QuienesVenElPanel");
export type QuienesVenElPanel = z.infer<typeof QuienesVenElPanel>;

/** Lo que leyó y decidió el equipo, de lo más nuevo a lo más viejo (RF-TAL-25). */
export const LoAnotado = z
  .object({
    filas: z.array(
      z.object({
        id: z.uuid(),
        /** Quién, mientras la fila lo guarde (los años de talento.anios_con_nombre_en_lo_anotado); después, vacío. */
        cuentaId: z.uuid().nullable(),
        nombre: z.string().nullable(),
        /** cola, caso, negocios, decision, mensaje, mensaje_respondido, ficha o ficha_resuelta. */
        puerta: z.string(),
        revisionId: z.uuid().nullable(),
        /** Desde R39: el mensaje a Coddvisor que leyó o marcó. */
        mensajeId: z.uuid().nullable().optional(),
        /** Desde R46: el cambio de nombre o de frase que leyó o resolvió. */
        cambioDeFichaId: z.uuid().nullable().optional(),
        cuando: z.string(),
      }),
    ),
    cursor: z.uuid().nullable(),
  })
  .openapi("LoAnotado");
export type LoAnotado = z.infer<typeof LoAnotado>;
