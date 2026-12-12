// La sesión del sistema, vista desde la web (RF-NEG-13, RNF-SEG-01; plan de
// «Entrar con Google», decisiones 2, 3, 5 y 6): los negocios donde trabaja la
// persona, cuánto le queda a su sesión, las llaves de sus borradores y el aviso
// de que la usó.
import { z } from "@hono/zod-openapi";

export const NegocioDeLaCuenta = z
  .object({
    id: z.uuid(),
    nombre: z.string(),
    /** Los códigos de sus roles en ese negocio; la pantalla los dice con el catálogo de textos. */
    roles: z.array(z.string()),
  })
  .openapi("NegocioDeLaCuenta");
export type NegocioDeLaCuenta = z.infer<typeof NegocioDeLaCuenta>;

/** Los negocios con el sistema donde trabaja hoy, el último que usó primero. */
export const NegociosDeLaCuenta = z
  .object({ negocios: z.array(NegocioDeLaCuenta) })
  .openapi("NegociosDeLaCuenta");
export type NegociosDeLaCuenta = z.infer<typeof NegociosDeLaCuenta>;

/** Un día, como AAAA-MM-DD en UTC. */
export const DiaDeLaLlave = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const PlazoDeLaSesion = z
  .object({
    /** Cuándo se cierra la sesión si no hay otro uso. */
    venceEn: z.iso.datetime({ offset: true }),
    /** Cuántos minutos sin uso aguanta hoy: la web avisa el uso según esto. */
    minutosSinUso: z.number().int().positive(),
  })
  .openapi("PlazoDeLaSesion");
export type PlazoDeLaSesion = z.infer<typeof PlazoDeLaSesion>;

export const SesionActual = z
  .object({
    cuentaId: z.uuid(),
    negocioId: z.uuid(),
    venceEn: z.iso.datetime({ offset: true }),
    minutosSinUso: z.number().int().positive(),
    /**
     * Las llaves de los borradores de esta persona en este negocio, una por día
     * (decisión 6): la de hoy cifra lo nuevo; las de días anteriores abren lo
     * que quedó. Nunca la de un día que no llegó. Viven solo en memoria.
     */
    borradores: z.object({
      hoy: DiaDeLaLlave,
      llaves: z.record(DiaDeLaLlave, z.string()),
    }),
  })
  .openapi("SesionActual");
export type SesionActual = z.infer<typeof SesionActual>;

/** Lo que hizo la persona, y hace cuántos segundos (decisión 3). */
export const UsoDeLaSesion = z
  .object({
    haceSegundos: z
      .int32()
      .min(0)
      .max(24 * 60 * 60),
  })
  .openapi("UsoDeLaSesion");
export type UsoDeLaSesion = z.infer<typeof UsoDeLaSesion>;
