// Un error como problem+json (RFC 9457) con la clave de su texto. La pantalla
// arma la frase desde el catálogo.
import { z } from "@hono/zod-openapi";

export const ProblemaDeTesoreria = z
  .object({ type: z.string(), title: z.string(), status: z.number().int(), clave: z.string() })
  .openapi("ProblemaDeTesoreria");
export type ProblemaDeTesoreria = z.infer<typeof ProblemaDeTesoreria>;
