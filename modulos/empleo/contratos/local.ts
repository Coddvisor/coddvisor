// Los locales del negocio en Mi negocio (RF-TAL-32, R60): lo que se lee y lo que se
// guarda. Y lo que cuelga de cada uno, para decirlo antes de borrar su dirección
// (RF-TAL-16), quitarlo o corregirlo: eso solo cuenta.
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

const Texto = z.string().max(200);

export const LocalDelNegocio = z
  .object({
    id: z.uuid(),
    /** Con qué versión se corrige: si cambió mientras tanto, no se pisa. */
    version: z.number().int().min(1),
    nombre: z.string(),
    direccion: z.string(),
    /** Con su provincia si salió de la lista; uno anterior a ella, como se escribió. */
    distrito: z.string().nullable(),
    /** El código de la lista, o null si es anterior a ella. */
    divisionTerritorial: z.string().nullable(),
  })
  .openapi("LocalDelNegocio");
export type LocalDelNegocio = z.infer<typeof LocalDelNegocio>;

export const LocalesDelNegocio = z
  .object({
    /** Si quien mira administra todo el negocio. */
    puedeCambiar: z.boolean(),
    /** Los activos, del más antiguo al más nuevo. */
    locales: z.array(LocalDelNegocio),
  })
  .openapi("LocalesDelNegocio");
export type LocalesDelNegocio = z.infer<typeof LocalesDelNegocio>;

/** El distrito elegido de la lista, o escrito mientras el país no tenga una. */
const DistritoElegido = z.union([
  z.object({ codigo: z.string().trim().min(1).max(40) }).strict(),
  z.object({ escrito: Texto }).strict(),
]);

const DatosDelLocal = { nombre: Texto, direccion: Texto };

/** Un local dentro de «Guardar cambios»: corregir uno (con su id y su versión) o sumar otro. */
export const GuardarLocal = z.union([
  z
    .object({
      /** Otro número que el de la ficha: son dos operaciones, y repetirlas no hace nada dos veces. */
      opId: z.uuid(),
      id: z.uuid(),
      version: z.number().int().min(1),
      ...DatosDelLocal,
      /** Solo si se cambió: sin él queda el que tenía. */
      distrito: DistritoElegido.optional(),
    })
    .strict(),
  z
    .object({
      opId: z.uuid(),
      ...DatosDelLocal,
      distrito: DistritoElegido,
      /** La base la revisa (CV038). */
      zonaHoraria: z.string().trim().min(1).max(64),
    })
    .strict(),
]);
export type GuardarLocal = z.infer<typeof GuardarLocal>;
