// Lo que lee y decide el equipo de Coddvisor (RF-TAL-06): la cola, un caso y
// su resolución, y su app de códigos.
import { z } from "@hono/zod-openapi";

export const CasoDeLaCola = z.object({
  id: z.uuid(),
  motivoDeEntrada: z.string(),
  puesto: z.string(),
  distrito: z.string(),
  entroEn: z.string(),
});
export const Cola = z.object({ casos: z.array(CasoDeLaCola) }).openapi("ColaDelEquipo");
export type Cola = z.infer<typeof Cola>;

export const Caso = z
  .object({
    id: z.uuid(),
    /** retirada: el negocio cerró el aviso mientras esperaba. */
    situacion: z.enum(["pendiente", "aprobada", "rechazada", "retirada"]),
    motivoDeEntrada: z.string(),
    motivo: z.string().nullable(),
    entroEn: z.string(),
    negocio: z.string(),
    distrito: z.string(),
    puesto: z.string(),
    tareas: z.string(),
    oficio: z.string(),
    pideExperiencia: z.boolean(),
    opciones: z.array(
      z.object({
        orden: z.number().int(),
        sueldo: z.string().nullable(),
        moneda: z.string(),
        unidad: z.string().nullable(),
        horasPorSemana: z.number().int().nullable(),
        personas: z.number().int().nullable(),
      }),
    ),
  })
  .openapi("CasoDelEquipo");
export type Caso = z.infer<typeof Caso>;

export const Resolver = z
  .discriminatedUnion("decision", [
    z.object({ decision: z.literal("aprobar") }),
    z.object({
      decision: z.literal("rechazar"),
      motivo: z.string().regex(/^[a-z_]+$/),
    }),
  ])
  .openapi("ResolverCaso");
export type Resolver = z.infer<typeof Resolver>;

export const Resuelto = z
  .object({ id: z.uuid(), situacion: z.enum(["aprobada", "rechazada"]) })
  .openapi("CasoResuelto");
