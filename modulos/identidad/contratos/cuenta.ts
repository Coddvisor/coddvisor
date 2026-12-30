// CuentaActual v1: lo que GET /api/cuenta devuelve de la persona que entró.
import { z } from "@hono/zod-openapi";

export const CuentaActual = z
  .object({
    id: z.uuid(),
    nombre: z.string(),
    correo: z.string(),
    negocioActivo: z.uuid().nullable(),
    /**
     * Verdadero si quedó sin negocio activo y trabaja en alguno: le falta elegir
     * (R24). Solo lo manda la aplicación que entra sola al único negocio
     * (Talento). Si no llega, no se sabe: nunca quiere decir «no tiene negocio».
     */
    negocioPorElegir: z.boolean().optional(),
    /**
     * Si trabaja en algún negocio, también suspendida, y si ya rige que cada cuenta sea de
     * un solo lado (RF-TAL-60). Solo los manda Talento; si no llegan, no rige.
     */
    trabajaEnUnNegocio: z.boolean().optional(),
    unaCuentaPorLado: z.boolean().optional(),
    /**
     * Cómo entró en esta sesión, para que la pantalla lo diga: con Google, o con su
     * correo y un código (RF-TAL-55). Si no llega o es null, no se sabe.
     */
    entroCon: z.enum(["google", "codigo", "contrasena"]).nullable().optional(),
    /** Las partes del equipo de Coddvisor que tiene en este sistema: solo para saber qué menú ofrecer. */
    partesDelEquipo: z.array(z.string()),
  })
  .openapi("CuentaActual");
export type CuentaActual = z.infer<typeof CuentaActual>;
