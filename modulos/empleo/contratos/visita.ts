// Una visita a Talento (RF-TAL-24, R13): la manda la web después de pintar la
// página. Nunca dice quién visita ni qué aviso: la página va por tipo, de
// empleo.tipo_de_pagina. De dónde llega lo decide el servidor con el catálogo
// (empleo.origen_de_visita), y el equipo, con el navegador del pedido.
import { z } from "@hono/zod-openapi";

export const AnotarVisita = z
  .object({
    /** El tipo de página, de empleo.tipo_de_pagina (avisos, aviso, portada…). Nunca qué aviso. */
    pagina: z
      .string()
      .regex(/^[a-z][a-z_]*$/)
      .max(64),
    /** La página de donde llegó (document.referrer), si la hay. Solo se mira su dominio. */
    referente: z.string().max(2048).nullable().optional(),
    /** La marca del enlace (como ?de=cartel), si la trae. */
    marca: z
      .string()
      .regex(/^[a-z][a-z0-9_]*$/)
      .max(64)
      .nullable()
      .optional(),
  })
  .openapi("AnotarVisita");
export type AnotarVisita = z.infer<typeof AnotarVisita>;
