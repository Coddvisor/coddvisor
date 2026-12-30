// Las listas con que se arma el perfil a toques y la lista de requisitos de un
// país (RF-TAL-53 y RF-TAL-30, R45). Son datos del país, iguales para todos: se
// piden sin sesión y se guardan en el borde.
//
// Contrato:
//   Promete: solo lo activo, en el orden en que se muestra, con su nombre. Un
//     país sin listas responde sin opciones, no con un error.
//   Asume: lo que una persona ya tenía y Coddvisor retiró llega con su perfil
//     (retiradas), no por aquí.
import { z } from "@hono/zod-openapi";

/** De qué lista es una opción del perfil. */
export const ListaDelPerfil = z.enum([
  "estudios",
  "anios_de_experiencia",
  "tiempo",
  "tipo_de_negocio",
  "horario",
  "jornada",
]);
export type ListaDelPerfil = z.infer<typeof ListaDelPerfil>;

export const OpcionDelPerfil = z
  .object({ lista: ListaDelPerfil, codigo: z.string(), nombre: z.string() })
  .openapi("OpcionDelPerfil");
export type OpcionDelPerfil = z.infer<typeof OpcionDelPerfil>;

export const ListasDelPerfil = z
  .object({
    pais: z.string(),
    /** Cuánto se puede elegir hoy, y los días que dura «Puedo empezar ya». */
    topes: z.object({
      oficios: z.number().int(),
      trabajosAnteriores: z.number().int(),
      distritos: z.number().int(),
      diasDeEmpezarYa: z.number().int(),
    }),
    opciones: z.array(OpcionDelPerfil),
  })
  .openapi("ListasDelPerfil");
export type ListasDelPerfil = z.infer<typeof ListasDelPerfil>;

export const Requisito = z
  .object({
    codigo: z.string(),
    nombre: z.string(),
    /** Completa «Deja fuera a quien…», si el aviso lo pide como indispensable. */
    dejaFuera: z.string(),
    /** En qué grupos de un aviso puede ir. */
    grupos: z.array(z.enum(["indispensable", "suma", "ensena"])),
    /** En qué oficios sale. Vacía: en todos. */
    oficios: z.array(z.string()),
    /** Si una persona lo puede marcar en «Lo que sabe hacer»: no lo que solo se enseña en el local. */
    vaEnElPerfil: z.boolean(),
  })
  .openapi("Requisito");
export type Requisito = z.infer<typeof Requisito>;

export const ListaDeRequisitos = z
  .object({ pais: z.string(), requisitos: z.array(Requisito) })
  .openapi("ListaDeRequisitos");
export type ListaDeRequisitos = z.infer<typeof ListaDeRequisitos>;
