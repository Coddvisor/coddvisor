// Los módulos del negocio activo (RF-REG-03): cuáles tiene, cuáles están
// encendidos y cuáles se pueden apagar. De aquí sale el menú.
import { z } from "@hono/zod-openapi";

export const CodigoDeModulo = z
  .string()
  .max(60)
  .regex(/^[a-z][a-z_]*$/);

export const ModuloDelNegocio = z
  .object({
    codigo: CodigoDeModulo,
    /** La clave de su nombre en el catálogo de textos. */
    clave: z.string(),
    encendido: z.boolean(),
    /** Falso: siempre está encendido y la pantalla no ofrece el interruptor. */
    sePuedeApagar: z.boolean(),
    /** La que se manda al encenderlo o apagarlo. */
    version: z.number().int(),
  })
  .openapi("ModuloDelNegocio");
export type ModuloDelNegocio = z.infer<typeof ModuloDelNegocio>;

export const Modulos = z.object({ modulos: z.array(ModuloDelNegocio) }).openapi("Modulos");
export type Modulos = z.infer<typeof Modulos>;

/** Cómo debe quedar. La versión es la que vio el dueño; 0 si nunca se cambió. */
export const EncenderModulo = z
  .object({ opId: z.uuid(), version: z.number().int().min(0), encendido: z.boolean() })
  .openapi("EncenderModulo");
export type EncenderModulo = z.infer<typeof EncenderModulo>;

export const ModuloCambiado = z.object({ version: z.number().int() }).openapi("ModuloCambiado");
