// Escribirle a Coddvisor (RF-TAL-47): quien entró elige un asunto de la lista
// cerrada y escribe; el equipo que revisa lo lee, responde por correo, fuera de
// Talento, y lo marca. La lista de la cola no dice quién escribió ni qué: eso
// se ve solo al abrir el mensaje, y la lectura queda anotada.
import { z } from "@hono/zod-openapi";

export const EscribirACoddvisor = z
  .object({
    /** El número de la operación: repetirlo con lo mismo no guarda otro mensaje. */
    opId: z.uuid(),
    /** El país de Talento desde donde escribe: dice qué política y qué día le tocan. */
    pais: z.string().regex(/^[A-Z]{2}$/),
    /** El código del asunto, de Catalogos.escribanos: de asuntos o de asuntosAparte. */
    asunto: z.string().regex(/^[a-z][a-z_]*$/),
    /** Sin largo aquí: lo dice la política del país, y la respuesta dice cuánto falta o sobra. */
    texto: z.string(),
  })
  .openapi("EscribirACoddvisor");
export type EscribirACoddvisor = z.infer<typeof EscribirACoddvisor>;

export const MensajeRecibido = z.object({ recibido: z.literal(true) }).openapi("MensajeRecibido");
export type MensajeRecibido = z.infer<typeof MensajeRecibido>;

/** Lo que la pantalla necesita para dejar escribir: los asuntos y el largo de cada país. */
export const Escribanos = z.object({
  asuntos: z.array(z.object({ codigo: z.string(), clave: z.string() })),
  /**
   * Los que ofrece otra pantalla, como pedir otro plan (RF-TAL-62): no van en la lista de «Escríbanos». Puede
   * faltar: un servidor de antes no lo manda.
   */
  asuntosAparte: z.array(z.object({ codigo: z.string(), clave: z.string() })).optional(),
  /** El largo que rige hoy, en letras. Sin país, el de todo país que no tenga el suyo. */
  largos: z.array(
    z.object({
      pais: z.string().nullable(),
      minimo: z.number().int(),
      maximo: z.number().int(),
    }),
  ),
});
export type Escribanos = z.infer<typeof Escribanos>;

export const MensajeEnLaCola = z.object({
  id: z.uuid(),
  asunto: z.string(),
  enviadoEn: z.string(),
});
export type MensajeEnLaCola = z.infer<typeof MensajeEnLaCola>;

export const MensajeACoddvisor = z
  .object({
    id: z.uuid(),
    asunto: z.string(),
    /** Tal cual se escribió: la pantalla lo muestra como texto, nunca como código. */
    texto: z.string(),
    situacion: z.enum(["pendiente", "respondido"]),
    enviadoEn: z.string(),
    respondidoEn: z.string().nullable(),
    /** A quién se le responde. Vacíos si su cuenta ya no está activa. */
    nombre: z.string().nullable(),
    correo: z.string().nullable(),
    /** Los nombres de los negocios donde trabaja, si tiene. */
    negocios: z.array(z.string()),
  })
  .openapi("MensajeACoddvisor");
export type MensajeACoddvisor = z.infer<typeof MensajeACoddvisor>;

export const MensajeRespondido = z
  .object({ id: z.uuid(), situacion: z.literal("respondido") })
  .openapi("MensajeRespondido");
export type MensajeRespondido = z.infer<typeof MensajeRespondido>;
