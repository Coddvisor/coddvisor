// «Corregir mi RUC» (RF-TAL-02): la dueña principal lo corrige mientras el
// negocio no envió ningún aviso. La regla es de empleo, por eso la ruta vive
// aquí (R29, decisión 3).
import { z } from "@hono/zod-openapi";

export const CorregirIdentificador = z
  .object({
    opId: z.uuid(),
    /** El RUC que la persona tenía delante: si el negocio abierto ya no es ese, no se cambia nada. */
    visto: z.string().min(1).max(40),
    identificadorTributario: z.string().trim().min(1).max(40),
  })
  .openapi("CorregirIdentificador");
export type CorregirIdentificador = z.infer<typeof CorregirIdentificador>;

export const IdentificadorCorregido = z
  .object({ identificadorTributario: z.string() })
  .openapi("IdentificadorCorregido");
export type IdentificadorCorregido = z.infer<typeof IdentificadorCorregido>;

export const CorreccionDelIdentificador = z
  .object({ sePuedeCorregir: z.boolean() })
  .openapi("CorreccionDelIdentificador");
export type CorreccionDelIdentificador = z.infer<typeof CorreccionDelIdentificador>;
