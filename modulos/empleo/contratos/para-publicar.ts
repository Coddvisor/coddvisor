// Lo que el negocio necesita saber antes de publicar (R40): cuántas publicaciones le
// quedan en el mes (RF-TAL-05), cuántos días se ve un aviso y con qué se compara un
// sueldo (RF-TAL-03). Es una ayuda para la pantalla: al publicar decide el servidor.
import { z } from "@hono/zod-openapi";

/** Los parámetros del mínimo de un país en una fecha, como texto exacto. */
const MinimoParaPublicar = z.object({
  monto: z.string(),
  moneda: z.string(),
  decimales: z.number().int(),
  /** Qué parte del mes es una semana: «7/30». */
  semana: z.string(),
  umbralHorasAlDia: z.number().int(),
  diasMinimos: z.number().int(),
  diasMaximos: z.number().int(),
  descansoPagado: z.number().int(),
  unidades: z.array(
    z.object({
      codigo: z.string(),
      creceCon: z.enum(["ninguna", "horas", "dias"]),
      fraccion: z.string(),
    }),
  ),
});

/**
 * Los locales donde la persona publica, juntos los de un mismo país y una misma fecha:
 * el mes y el mínimo son los del día del local.
 */
export const ParaPublicar = z
  .object({
    grupos: z.array(
      z.object({
        locales: z.array(z.uuid()),
        /** El día en esos locales, AAAA-MM-DD: dice de qué mes son las publicaciones. */
        fecha: z.string(),
        publicaciones: z.object({
          delMes: z.number().int(),
          usadas: z.number().int(),
          quedan: z.number().int(),
        }),
        diasPublicado: z.number().int(),
        /** Vacío si al país le falta algún parámetro: no se sabe, y no es que llegue. */
        minimo: MinimoParaPublicar.nullable(),
      }),
    ),
  })
  .openapi("ParaPublicar");
export type ParaPublicar = z.infer<typeof ParaPublicar>;

/**
 * Lo que dice Mis avisos del plan (RF-TAL-51): cuántas publicaciones usó el negocio este mes y cuántas trae. Si
 * sus locales están en meses distintos, el mes es el del que menos le queda: nunca promete una que no va a poder usar.
 */
export const PublicacionesDelMes = z
  .object({
    /** La clave del nombre del plan en el catálogo de textos. */
    plan: z.string(),
    /** Puede pasar de las que trae, si el plan bajó a mitad de mes. */
    usadas: z.number().int().min(0),
    delMes: z.number().int().min(0),
    /** El primer día del mes que sigue, AAAA-MM-DD: vuelve a tener las de su plan. */
    vuelven: z.string(),
  })
  .openapi("PublicacionesDelMes");
export type PublicacionesDelMes = z.infer<typeof PublicacionesDelMes>;
