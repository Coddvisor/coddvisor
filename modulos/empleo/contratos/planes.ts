// Los planes que ve el negocio (R55, RF-TAL-62): cuál es el suyo, hasta cuándo vale y cuánto trae cada uno. Lo que
// trae son derechos del plan (RF-PLA-02), nunca un precio: hoy no se puede contratar ninguno. Cuántas publicaciones
// usó no va aquí: es otra cuenta, la que deja publicar (RF-TAL-05).
import { z } from "@hono/zod-openapi";

export const PlanesDelNegocio = z
  .object({
    /** Del que menos publicaciones trae al que más. */
    planes: z.array(
      z.object({
        codigo: z.string(),
        /** La clave de su nombre en el catálogo de textos. */
        clave: z.string(),
        esElSuyo: z.boolean(),
        /** El que se tiene sin pedirlo: ese no se contrata. */
        esDeFabrica: z.boolean(),
        /** El último día que vale el suyo, AAAA-MM-DD, a la hora de sus locales. Vacío si no vence, y en los demás. */
        valeHasta: z.string().nullable(),
        /** En el orden en que se muestran. El que un plan no tiene no viene: nunca un cero inventado. */
        trae: z.array(z.object({ derecho: z.string(), cuanto: z.number().int().min(0) })),
      }),
    ),
  })
  .openapi("PlanesDelNegocio");
export type PlanesDelNegocio = z.infer<typeof PlanesDelNegocio>;
