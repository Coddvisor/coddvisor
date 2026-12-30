// El equipo de Coddvisor desde su panel, v1 (RF-TAL-52, RF-TAL-25; R44 de Talento): las
// personas, las invitaciones que esperan y el historial; invitar, enviar otra vez y
// cancelar; cambiar un nombre o un rol, quitar y devolver; y lo que ve y hace quien
// recibió la invitación. Un tipo de cambio o un rol nuevo llega sin cambiar el contrato:
// por eso no son listas cerradas.
import { z } from "@hono/zod-openapi";
import {
  correoCompleto,
  FORMA_DEL_CODIGO_DE_INVITACION,
  LARGO_DEL_CORREO,
  LARGO_DEL_NOMBRE,
} from "./valores.ts";

const Codigo = z.string().regex(/^[a-z][a-z_]*$/);
/** El código de la app: seis cifras. Uno nuevo, que no sirvió para entrar. */
const CodigoDeLaApp = z.string().regex(/^\d{6}$/);
/** Qué envío de la invitación se vio: si después cambió, no se toca. */
const Envio = z.number().int().min(1);
/**
 * El nombre con que se muestra a una persona, sin los signos de una dirección: sale en el
 * correo de la invitación. La base lo limpia y lo revisa otra vez.
 */
const Nombre = z
  .string()
  .trim()
  .min(1)
  .max(LARGO_DEL_NOMBRE)
  .regex(/^[^/\\:@<>]*$/);

export const PaginaDelEquipo = z.object({
  cursor: z.string().max(200).optional(),
  limite: z.coerce.number().int().min(1).max(100).optional(),
});

export const PersonaDelEquipo = z
  .object({
    /** Su último lugar en el equipo: es lo que se manda para cambiarla. Si ya no es ese, cambió. */
    lugarId: z.uuid(),
    /** El nombre que se vio, para corregirlo. Vacío si todavía se muestra el de su cuenta. */
    nombreId: z.uuid().nullable(),
    nombre: z.string(),
    correo: z.string(),
    rol: Codigo,
    tieneAcceso: z.boolean(),
    /** Desde cuándo tiene ese lugar: cambia con su rol. */
    desde: z.string(),
    /** Hasta cuándo lo tuvo. Vacío si sigue abierto, también con la cuenta suspendida. */
    hasta: z.string().nullable(),
    /** Desde cuándo está en el equipo, aunque su rol haya cambiado. */
    enElEquipoDesde: z.string(),
    /** Quién la invitó. Vacío si no entró por una invitación, o pasados los años de retención. */
    invito: z.string().nullable(),
    /** Falso si su cuenta está suspendida: no tiene acceso, y devolvérselo no sirve. */
    cuentaActiva: z.boolean(),
    /** Del piso del equipo: no se cambia ni se quita desde el panel. */
    esDelPiso: z.boolean(),
    /** Salió siendo del piso: tampoco se le devuelve el acceso ni se la invita desde el panel. */
    eraDelPiso: z.boolean(),
    /** Es quien mira: no se cambia el rol ni se quita a sí misma. */
    esUnoMismo: z.boolean(),
    ultimaVez: z.string().nullable(),
  })
  .openapi("PersonaDelEquipo");

export const PersonasDelEquipo = z
  .object({
    /** Primero quienes tienen acceso. */
    filas: z.array(PersonaDelEquipo),
    cursor: z.string().nullable(),
    /** Los roles que hoy se pueden dar, en su orden, con la clave de su nombre. */
    rolesQueSeDan: z.array(z.object({ codigo: Codigo, clave: z.string() })),
    /** Los números que dice la pantalla: son datos de la base. */
    numeros: z.object({
      /** Cuántos días vale una invitación. */
      diasDeLaInvitacion: z.number().int(),
      /** Cuántas salen por día, contando las que se envían otra vez. */
      invitacionesPorDia: z.number().int(),
      /** Cuántos años se nombra a quien salió y a quien hizo cada cambio. */
      anosConNombre: z.number().int(),
    }),
  })
  .openapi("PersonasDelEquipo");
export type PersonasDelEquipo = z.infer<typeof PersonasDelEquipo>;

export const InvitacionAlEquipoPendiente = z
  .object({
    id: z.uuid(),
    nombre: z.string(),
    correo: z.string(),
    rol: Codigo,
    /** Quién la mandó por última vez, y cuándo. */
    invita: z.string().nullable(),
    enviadaEn: z.string().nullable(),
    venceEn: z.string(),
    envio: Envio,
    /** Cómo va el correo de ese envío: pendiente, enviado o fallido. */
    correoSituacion: z.string().nullable(),
    /** Cuántas veces se intentó. Pendiente con una o más: no salió, y se intenta otra vez. */
    correoIntentos: z.number().int().min(0).nullable(),
  })
  .openapi("InvitacionAlEquipoPendiente");

export const InvitacionesAlEquipo = z
  .object({
    /** Las que esperan respuesta, la más nueva primero. */
    filas: z.array(InvitacionAlEquipoPendiente),
    cursor: z.string().nullable(),
    /** Falso si hoy no sale ningún correo: hay que mandar el enlace por otro medio. */
    correoEncendido: z.boolean(),
  })
  .openapi("InvitacionesAlEquipo");
export type InvitacionesAlEquipo = z.infer<typeof InvitacionesAlEquipo>;

export const CambioDelEquipo = z
  .object({
    id: z.uuid(),
    /** Qué pasó: invitacion_enviada, rol_cambiado, acceso_quitado… Otra función puede sumar el suyo. */
    tipo: z.string(),
    /** Por dónde: panel, flujo o base. Los dos últimos no dicen quién. */
    origen: z.string(),
    cuando: z.string(),
    /** Vacío si no lo hizo una persona, o pasados los años de retención. */
    quien: z.string().nullable(),
    /** Vacío si no fue sobre una persona, si no aceptó, o pasados los años de retención. */
    aQuien: z.string().nullable(),
    rolAntes: Codigo.nullable(),
    rolDespues: Codigo.nullable(),
    nombreAntes: z.string().nullable(),
    nombreDespues: z.string().nullable(),
    invitacion: z.object({ id: z.uuid(), rol: Codigo, situacion: z.string() }).nullable(),
  })
  .openapi("CambioDelEquipo");

export const HistorialDelEquipo = z
  .object({ filas: z.array(CambioDelEquipo), cursor: z.string().nullable() })
  .openapi("HistorialDelEquipo");
export type HistorialDelEquipo = z.infer<typeof HistorialDelEquipo>;

export const InvitarAlEquipo = z
  .object({
    opId: z.uuid(),
    /** Una sola dirección completa: con un signo de más, nadie podría aceptarla. */
    correo: z
      .string()
      .trim()
      .max(LARGO_DEL_CORREO)
      .refine((v) => correoCompleto(v) !== null),
    nombre: Nombre,
    rol: Codigo,
    codigo: CodigoDeLaApp,
  })
  .openapi("InvitarAlEquipo");
export type InvitarAlEquipo = z.infer<typeof InvitarAlEquipo>;

export const EnviarOtraVezAlEquipo = z
  .object({ opId: z.uuid(), envio: Envio, codigo: CodigoDeLaApp })
  .openapi("EnviarOtraVezAlEquipo");

export const CancelarInvitacionAlEquipo = z
  .object({ opId: z.uuid(), envio: Envio })
  .openapi("CancelarInvitacionAlEquipo");

export const InvitacionAlEquipoHecha = z
  .object({
    id: z.uuid(),
    envio: Envio,
    venceEn: z.string(),
    /**
     * El enlace para mandarlo por otro medio. Se ve aquí y nunca más: ninguna lista lo
     * trae. Vacío si se repite un pedido cuyo enlace ya no sirve.
     */
    enlace: z.string().nullable(),
    /** Falso si hoy no sale ningún correo: solo llega por el enlace. */
    correoEncendido: z.boolean(),
  })
  .openapi("InvitacionAlEquipoHecha");
export type InvitacionAlEquipoHecha = z.infer<typeof InvitacionAlEquipoHecha>;

export const CambiarNombreDelEquipo = z
  .object({ opId: z.uuid(), nombreId: z.uuid().nullable(), nombre: Nombre })
  .openapi("CambiarNombreDelEquipo");
/** El nombre que quedó. Vacío si se guardó sin cambiar el de su cuenta. */
export const NombreDelEquipo = z
  .object({ nombreId: z.uuid().nullable() })
  .openapi("NombreDelEquipo");

export const CambiarRolDelEquipo = z
  .object({ opId: z.uuid(), rol: Codigo, codigo: CodigoDeLaApp })
  .openapi("CambiarRolDelEquipo");
export const DevolverAlEquipo = z
  .object({ opId: z.uuid(), codigo: CodigoDeLaApp })
  .openapi("DevolverAlEquipo");
export const QuitarDelEquipo = z.object({ opId: z.uuid() }).openapi("QuitarDelEquipo");
/** El lugar que quedó abierto: con él se la cambia la próxima vez. */
export const LugarDelEquipo = z.object({ lugarId: z.uuid() }).openapi("LugarDelEquipo");

/** Lo que va después de «#» en el enlace: la invitación y su parte secreta. */
export const CodigoDeInvitacionAlEquipo = z
  .object({ codigo: z.string().regex(FORMA_DEL_CODIGO_DE_INVITACION) })
  .openapi("CodigoDeInvitacionAlEquipo");

export const InvitacionAlEquipoVista = z
  .object({
    /**
     * pendiente, aceptada, vencida, cancelada, sin_efecto (quien la mandó ya no puede
     * sumar gente, o ese rol ya no se da) o de_otro_correo (se entró con otra cuenta).
     */
    situacion: z.enum([
      "pendiente",
      "aceptada",
      "vencida",
      "cancelada",
      "sin_efecto",
      "de_otro_correo",
    ]),
    /** Verdadero si quien mira es la persona invitada: solo entonces llega lo que sigue. */
    esSuya: z.boolean(),
    rol: Codigo.nullable(),
    nombre: z.string().nullable(),
    invita: z.string().nullable(),
    venceEn: z.string().nullable(),
  })
  .openapi("InvitacionAlEquipoVista");
export type InvitacionAlEquipoVista = z.infer<typeof InvitacionAlEquipoVista>;
