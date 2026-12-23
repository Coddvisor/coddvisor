// Los términos de Coddvisor Talento (RF-TAL-34, R21): qué versión rige, si quien
// está abierto ya la aceptó y aceptarla. Hay dos partes: la de quien busca
// trabajo, que acepta cada persona, y la del negocio, que acepta una vez quien
// publica por él. El texto no viaja aquí: es una página de Talento, y sale del
// catálogo de textos como un documento con versión.
import { z } from "@hono/zod-openapi";

/** De quién es cada parte de los términos. */
export const ParteDeLosTerminos = z.enum(["persona", "negocio"]);
export type ParteDeLosTerminos = z.infer<typeof ParteDeLosTerminos>;

/** Un país, en ISO 3166-1 de dos letras: los términos se llevan por país. */
const Pais = z.string().regex(/^[A-Z]{2}$/);
const VersionQueRige = z.object({
  numero: z.number().int(),
  /** Desde cuándo rige, en ISO 8601. */
  vigenteDesde: z.string(),
});

/** La versión que rige en una parte y un país, para los catálogos públicos. */
export const TerminosQueRigen = VersionQueRige.extend({
  parte: ParteDeLosTerminos,
  pais: Pais,
}).openapi("TerminosQueRigen");
export type TerminosQueRigen = z.infer<typeof TerminosQueRigen>;

export const PedirTerminos = z.object({ pais: Pais });

/**
 * Los términos de quien está abierto (la persona o el negocio): la versión que
 * rige, o null si ese país todavía no tiene, y si está al día. Está al día quien
 * aceptó una versión igual o posterior al último cambio de fondo que ya rige:
 * con una corrección de por medio, puede estarlo sin haber aceptado la que rige.
 * Sin una versión que rija, nadie está al día.
 */
export const EstadoDeLosTerminos = z
  .object({ vigente: VersionQueRige.nullable(), alDia: z.boolean() })
  .openapi("EstadoDeLosTerminos");
export type EstadoDeLosTerminos = z.infer<typeof EstadoDeLosTerminos>;

/** Aceptar la versión que la pantalla mostró: si ya no es la que rige, no se acepta. */
export const AceptarTerminos = z
  .object({ opId: z.uuid(), pais: Pais, numero: z.number().int().min(1) })
  .openapi("AceptarTerminos");
export type AceptarTerminos = z.infer<typeof AceptarTerminos>;

/** La aceptación: la misma si se acepta otra vez. No dice quién la dio por el negocio. */
export const TerminosAceptados = z
  .object({ id: z.uuid(), numero: z.number().int(), aceptadoEn: z.string() })
  .openapi("TerminosAceptados");
export type TerminosAceptados = z.infer<typeof TerminosAceptados>;
