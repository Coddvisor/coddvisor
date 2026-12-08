// Reportar un aviso (RF-TAL-17): cualquiera, con cuenta o sin ella, desde la
// ficha pública; la persona, desde su postulación aunque el aviso ya no esté a
// la vista. El motivo es de la lista cerrada (Catalogos.motivosDeReporte), sin
// texto libre. La respuesta nunca dice si se sumó a un caso.
import { z } from "@hono/zod-openapi";

export const ReportarAviso = z
  .object({
    /** El número de la operación: repetirlo con lo mismo no suma otro reporte. */
    opId: z.uuid(),
    /** El código del motivo, de Catalogos.motivosDeReporte. */
    motivo: z.string().regex(/^[a-z][a-z_]*$/),
  })
  .openapi("ReportarAviso");
export type ReportarAviso = z.infer<typeof ReportarAviso>;

export const ReporteRecibido = z.object({ recibido: z.literal(true) }).openapi("ReporteRecibido");
export type ReporteRecibido = z.infer<typeof ReporteRecibido>;

/** Lo que el equipo ve de los reportes de un caso: cuántos por motivo y cuándo. Nunca quién. */
export const ReportesDelCaso = z
  .object({
    /** Cuántos por motivo, el más grave primero. */
    motivos: z.array(z.object({ motivo: z.string(), veces: z.number().int().min(1) })),
    primeroEn: z.string().nullable(),
    ultimoEn: z.string().nullable(),
    /** Los que llegaron pasado el tope del día: solo se contaron. */
    deMas: z.number().int().min(0),
  })
  .openapi("ReportesDelCaso");
export type ReportesDelCaso = z.infer<typeof ReportesDelCaso>;
