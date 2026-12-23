// Un error como problem+json con la clave de su texto (RFC 9457). detalle dice
// qué falta o qué opción quedó bajo el mínimo, por su lugar, nunca el SQL. En
// postular con lo que cambió (talento.errores.postular_cambio), detalle trae
// lo vigente: [versión del aviso, versión del consentimiento]. En los términos
// (talento.errores.faltan_terminos y terminos_cambiaron), la versión que rige.
import { z } from "@hono/zod-openapi";

export const ProblemaDeEmpleo = z
  .object({
    type: z.string(),
    title: z.string(),
    status: z.number().int(),
    clave: z.string(),
    detalle: z.array(z.string()).optional(),
  })
  .openapi("ProblemaDeEmpleo");
export type ProblemaDeEmpleo = z.infer<typeof ProblemaDeEmpleo>;
