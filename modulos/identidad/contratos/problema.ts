// Un error como problem+json (RFC 9457) con la clave de su texto: la pantalla
// arma la frase desde el catálogo. Nunca el detalle interno, la pila ni el SQL.
import { z } from "@hono/zod-openapi";

export const Problema = z
  .object({
    type: z.string(),
    title: z.string(),
    status: z.number().int(),
    clave: z.string(),
    /**
     * El dato que lleva la frase. En un error de un campo, el nombre de ese campo
     * en la pantalla (por ejemplo, «ruc»); en una app de códigos que espera, el
     * instante desde el que da accesos; en un código para entrar (RF-TAL-55), los
     * segundos que faltan para pedir otro, los intentos que quedan o los que hubo.
     */
    detalle: z.array(z.string()).optional(),
  })
  .openapi("Problema");
export type Problema = z.infer<typeof Problema>;
