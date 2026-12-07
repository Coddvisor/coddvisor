// Un error como problem+json (RFC 9457) con la clave de su texto: la pantalla
// arma la frase desde el catálogo. Nunca el detalle interno, la pila ni el SQL.
import { z } from "@hono/zod-openapi";

export const Problema = z
  .object({
    type: z.string(),
    title: z.string(),
    status: z.number().int(),
    clave: z.string(),
  })
  .openapi("Problema");
export type Problema = z.infer<typeof Problema>;
