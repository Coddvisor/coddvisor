// Los contratos de la conversación (RF-TAL-13): desde Me interesa escriben la
// persona y el negocio; se lee por cursor, en orden y sin búsqueda. Nunca dice
// qué integrante del negocio escribió.
import { z } from "@hono/zod-openapi";

/**
 * El largo de un mensaje, sin los espacios de los lados: el mismo del check de
 * empleo.mensaje. Lo usan el contrato y la pantalla.
 */
export const LARGO_DEL_MENSAJE = { minimo: 1, maximo: 1000 } as const;

/** Cuántos mensajes trae una página como máximo: el tope de la base. */
export const MENSAJES_POR_PAGINA = 50;

export const MensajeNuevo = z
  .object({
    /** El número de la operación: repetirla no escribe dos veces. */
    opId: z.uuid(),
    texto: z.string().trim().min(LARGO_DEL_MENSAJE.minimo).max(LARGO_DEL_MENSAJE.maximo),
  })
  .openapi("MensajeNuevo");
export type MensajeNuevo = z.infer<typeof MensajeNuevo>;

export const MensajeEscrito = z.object({ id: z.uuid() }).openapi("MensajeEscrito");
export type MensajeEscrito = z.infer<typeof MensajeEscrito>;

export const Mensaje = z
  .object({
    id: z.uuid(),
    /** Quién lo escribió: la persona o el negocio, nunca qué integrante. */
    quien: z.enum(["persona", "negocio"]),
    texto: z.string(),
    escritoEn: z.string(),
  })
  .openapi("Mensaje");
export type Mensaje = z.infer<typeof Mensaje>;

export const Conversacion = z
  .object({
    mensajes: z.array(Mensaje),
    /** El id del último mensaje si la página vino llena: se pide lo que sigue con despuesDe. */
    siguiente: z.uuid().nullable(),
  })
  .openapi("Conversacion");
export type Conversacion = z.infer<typeof Conversacion>;

/** Lo que se pide al leer la conversación: después de qué mensaje y cuántos. */
export const PaginaDeMensajes = z.object({
  despuesDe: z.uuid().optional(),
  limite: z.coerce.number().int().min(1).max(MENSAJES_POR_PAGINA).optional(),
});
