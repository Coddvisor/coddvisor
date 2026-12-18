// Lo que solo usa el servidor para el enlace de un aviso (RF-TAL-31). Va aparte
// del contrato compartido: la web no lo lee, y así no suma peso a su JavaScript.
import { z } from "@hono/zod-openapi";

/**
 * Lo que la puerta pega en la página de un enlace (RF-TAL-31). De un aviso que
 * no está a la vista o no existe, lo mismo: sin camino y sin ningún dato suyo.
 */
export const CabeceraDelEnlace = z
  .object({ visible: z.boolean(), camino: z.string().nullable(), cabecera: z.string() })
  .openapi("CabeceraDelEnlace");
export type CabeceraDelEnlace = z.infer<typeof CabeceraDelEnlace>;

/** El identificador de un aviso publicado, o su dirección (RF-TAL-31). */
export const ConReferencia = z.object({ id: z.string().max(200) });
/** Lo mismo, con el nombre que usa la ruta de las cabeceras. */
export const Referencia = z.object({ referencia: z.string().max(200) });
