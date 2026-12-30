// La lista de distritos de un país (RF-TAL-32, R20): la web la pide una vez al
// abrir el formulario del local y busca en el teléfono. Es un dato del país, no
// del negocio: la misma lista para todos, sin sesión.
//
// Contrato:
//   Promete: los distritos activos de ese país, en el orden de su código. Un
//     país sin lista responde con la lista vacía, no con un error.
//   Asume: lo retirado (inactivo) o eliminado no se ofrece; los locales que ya
//     tienen un código retirado lo conservan sin pasar por esta lista.
import { z } from "@hono/zod-openapi";

/** El país de una lista pública, en ISO 3166-1 de dos letras. Es un dato del pedido: ninguna ruta lo fija. */
export const PaisDeLaLista = z.object({
  pais: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .openapi({ param: { name: "pais", in: "path" }, example: "PE" }),
});

export const Distrito = z
  .object({
    /** El código oficial del distrito en su país (el ubigeo en el Perú): es lo que guarda el local. */
    codigo: z.string(),
    /** El nombre del distrito solo: «Miraflores». Puede repetirse en otra provincia. */
    nombre: z.string(),
    /** Cómo se muestra y se guarda en el local: «Miraflores, Lima». */
    nombreALaVista: z.string(),
    /** Los nombres con que la gente conoce el lugar y que la búsqueda también entiende. */
    otrosNombres: z.array(z.string()),
  })
  .openapi("Distrito");
export type Distrito = z.infer<typeof Distrito>;

export const ListaDeDistritos = z
  .object({ pais: z.string(), distritos: z.array(Distrito) })
  .openapi("ListaDeDistritos");
export type ListaDeDistritos = z.infer<typeof ListaDeDistritos>;
