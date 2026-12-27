// Lo que cuelga de un local del negocio, para decirlo antes de borrar su
// dirección (RF-TAL-16), quitarlo o corregirlo (RF-TAL-32, R20). Solo cuenta.
import { z } from "@hono/zod-openapi";

const Cuantos = z.number().int().min(0);

export const UsoDelLocal = z
  .object({
    /** Si el equipo de Coddvisor revisó su dirección y la marca sigue valiendo. */
    revisado: z.boolean(),
    /** En revisión, o publicados o pausados que todavía no vencen. */
    avisosAbiertos: Cuantos,
    /** Entrevistas en este local, propuestas o aceptadas, que no pasaron. Las de llamada no cuentan. */
    citasPendientes: Cuantos,
    /** Quienes esperan respuesta o están en Me interesa. */
    postulantesEnCurso: Cuantos,
  })
  .openapi("UsoDelLocal");
export type UsoDelLocal = z.infer<typeof UsoDelLocal>;
