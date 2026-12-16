// CuentaActual v1: lo que GET /api/cuenta devuelve de la persona que entró.
import { z } from "@hono/zod-openapi";

export const CuentaActual = z
  .object({
    id: z.uuid(),
    nombre: z.string(),
    correo: z.string(),
    negocioActivo: z.uuid().nullable(),
    /** Si es del equipo de Coddvisor en este sistema: solo para saber qué menú ofrecer. */
    esDelEquipo: z.boolean(),
  })
  .openapi("CuentaActual");
export type CuentaActual = z.infer<typeof CuentaActual>;
