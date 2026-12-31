// De qué lado está una cuenta y qué le queda del otro (RF-TAL-60, R53): la de
// quien trabaja en un negocio no busca trabajo, y al revés.
//
// Contrato:
//   Promete: solo lo de quien pregunta. Nunca dice nada de otra persona de su
//     negocio ni del negocio que la invita.
//   Asume: mientras la regla no rija (rige en falso), la web se porta como antes.
import { z } from "@hono/zod-openapi";

export const MiLado = z
  .object({
    /** Si la regla de una cuenta para cada lado ya está encendida. */
    rige: z.boolean(),
    /** Si trabaja en algún negocio, activa o suspendida: esta cuenta no busca trabajo. */
    trabaja: z.boolean(),
    tienePerfil: z.boolean(),
    /** Las postulaciones que esperan algo: enviadas con su aviso abierto y en «Me interesa». */
    enCurso: z.number().int().min(0),
    /** Si puede registrar un negocio con esta cuenta. */
    puedeRegistrar: z.boolean(),
    /** Si falta que lea que su perfil se va a borrar. */
    porAvisar: z.boolean(),
    /** Cuándo se borra su perfil, si ya lo leyó. */
    seBorraEl: z.iso.datetime().nullable(),
  })
  .openapi("MiLado");
export type MiLado = z.infer<typeof MiLado>;

/** Leyó que su perfil se borra: la fecha queda fija. */
export const AvisoDeBorradoLeido = z
  .object({ seBorraEl: z.iso.datetime() })
  .openapi("AvisoDeBorradoLeido");
export type AvisoDeBorradoLeido = z.infer<typeof AvisoDeBorradoLeido>;

/** Lo que pasa con lo suyo si acepta la invitación de un negocio. */
export const AlAceptarInvitacion = z
  .object({
    /** Cuántas postulaciones a otros negocios se retiran. */
    retira: z.number().int().min(0),
    /** Cuántas entrevistas por venir se cancelan con ellas. */
    entrevistas: z.number().int().min(0),
    /** Si su perfil queda guardado, sin que nadie lo vea, hasta que deje ese trabajo. */
    guardaElPerfil: z.boolean(),
    /** La marca de lo que leyó: se manda al aceptar. Si algo cambió, hay que leerlo otra vez. */
    enterado: z.string(),
  })
  .openapi("AlAceptarInvitacion");
export type AlAceptarInvitacion = z.infer<typeof AlAceptarInvitacion>;
