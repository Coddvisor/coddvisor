// Lo que lee y decide el equipo de Coddvisor (RF-TAL-06): la cola, un caso y
// su resolución, y su app de códigos.
import { z } from "@hono/zod-openapi";
import { ReportesDelCaso } from "./reporte.ts";

/**
 * Por qué entró un caso a la cola: el primer aviso del negocio, el negocio
 * que canceló demasiadas entrevistas aceptadas (decisión del 7-dic-2026) o
 * un aviso reportado (RF-TAL-17, desde R5), o un aviso que el equipo retiró
 * por un reporte y el negocio vuelve a publicar (aviso_retirado, desde R5).
 * Se decide como un primer aviso.
 * Las respuestas lo dan como texto, para no romper a quien ya las lee.
 */
export const MotivoDeEntrada = z.enum([
  "primer_aviso",
  "cancelaciones",
  "reporte",
  "aviso_retirado",
]);
export type MotivoDeEntrada = z.infer<typeof MotivoDeEntrada>;

/** La clave del texto de cada motivo de entrada. */
export const CLAVE_DEL_MOTIVO_DE_ENTRADA: Readonly<Record<MotivoDeEntrada, string>> = {
  primer_aviso: "talento.equipo.motivo_de_entrada.primer_aviso",
  cancelaciones: "talento.equipo.motivo_de_entrada.cancelaciones",
  reporte: "talento.equipo.motivo_de_entrada.reporte",
  aviso_retirado: "talento.equipo.motivo_de_entrada.aviso_retirado",
};

export const CasoDeLaCola = z.object({
  id: z.uuid(),
  motivoDeEntrada: z.string(),
  puesto: z.string(),
  distrito: z.string(),
  entroEn: z.string(),
  /** Desde R5: cuántos reportes tiene un caso de reporte (0 en otro) y su motivo más grave. */
  reportes: z.number().int().min(0).optional(),
  motivoMasGrave: z.string().nullable().optional(),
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
    /**
     * Un caso de cancelaciones: cuántas entrevistas ya aceptadas canceló el
     * negocio en la ventana del caso, y cuándo. null en otro caso.
     */
    cancelaciones: z
      .object({ veces: z.number().int().min(0), fechas: z.array(z.string()) })
      .nullable(),
    /** Desde R5, un caso de reporte: cuántos por motivo y cuándo, nunca quién. null en otro caso. */
    reportes: ReportesDelCaso.nullable().optional(),
    opciones: z.array(
      z.object({
        orden: z.number().int(),
        sueldo: z.string().nullable(),
        moneda: z.string(),
        unidad: z.string().nullable(),
        horasPorSemana: z.number().int().nullable(),
        /** Desde el 8-dic-2026. Vacío en lo guardado antes. */
        diasPorSemana: z.number().int().nullable(),
        personas: z.number().int().nullable(),
      }),
    ),
  })
  .openapi("CasoDelEquipo");
export type Caso = z.infer<typeof Caso>;

/**
 * En un caso de reporte (RF-TAL-17), aprobar es desestimarlo (el aviso sigue
 * a la vista) y rechazar es retirar el aviso, con un motivo del equipo.
 */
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
