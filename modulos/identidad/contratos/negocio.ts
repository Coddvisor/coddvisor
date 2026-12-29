// AbrirNegocio v1 (RF-TAL-02) y ElegirNegocio v1: lo que entra y sale al abrir
// un negocio y al elegir el negocio activo de la sesión.
import { z } from "@hono/zod-openapi";

const Texto = z.string().trim().min(1).max(200);

/** Una zona horaria IANA que el motor conoce. La base la revisa otra vez (CV038). */
const ZonaHoraria = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine((zona) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: zona });
      return true;
    } catch {
      return false;
    }
  });

export const AbrirNegocio = z
  .object({
    opId: z.uuid(),
    nombre: Texto,
    empresa: z.object({
      identificadorTributario: z.string().trim().min(1).max(40),
      paisCodigo: z.string().regex(/^[A-Z]{2}$/),
    }),
    local: z.object({
      nombre: Texto,
      direccion: Texto,
      /** El nombre de su distrito, como lo escribe el dueño («San Juan de Lurigancho»). */
      distrito: Texto,
      /** El código de la división territorial (el ubigeo). Llega con el selector del país, en R2. */
      divisionTerritorial: z.string().trim().min(1).max(40).optional(),
      /** La del país del negocio: la pantalla no la pregunta si el país tiene una sola. */
      zonaHoraria: ZonaHoraria,
    }),
  })
  .openapi("AbrirNegocio");
export type AbrirNegocio = z.infer<typeof AbrirNegocio>;

export const NegocioAbierto = z.object({ negocioId: z.uuid() }).openapi("NegocioAbierto");
export type NegocioAbierto = z.infer<typeof NegocioAbierto>;

export const ElegirNegocio = z.object({ negocioId: z.uuid() }).openapi("ElegirNegocio");
export type ElegirNegocio = z.infer<typeof ElegirNegocio>;

/** Lo que el negocio activo ve de sí mismo: su nombre, su empresa y sus locales. */
export const MiNegocio = z
  .object({
    id: z.uuid(),
    nombre: z.string(),
    empresa: z.object({
      /** Solo para quien administra todo el negocio; a los demás, null: el de una persona lleva su DNI (RF-TAL-04). */
      identificadorTributario: z.string().nullable(),
      paisCodigo: z.string(),
    }),
    locales: z.array(
      z.object({
        id: z.uuid(),
        nombre: z.string(),
        direccion: z.string(),
        distrito: z.string().nullable(),
      }),
    ),
  })
  .openapi("MiNegocio");
export type MiNegocio = z.infer<typeof MiNegocio>;
