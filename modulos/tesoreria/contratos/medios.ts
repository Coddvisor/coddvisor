// Los medios de cobro del negocio activo (RF-CAJ-01): lo que entra y sale. Todo
// cambio manda su op_id y la versión de los medios que vio el dueño.
import { z } from "@hono/zod-openapi";

export const Destino = z.enum(["caja", "cuenta", "aplicativo"]).openapi("DestinoDelMedio");

export const MedioDeCobro = z
  .object({
    id: z.uuid(),
    nombre: z.string(),
    /** Dónde cae su dinero. */
    destino: Destino,
    orden: z.number().int(),
    prendido: z.boolean(),
    /** Verdadero: no se apaga, no se elimina ni cambia de destino. */
    siempreEsta: z.boolean(),
    daVuelto: z.boolean(),
  })
  .openapi("MedioDeCobro");
export type MedioDeCobro = z.infer<typeof MedioDeCobro>;

export const MediosDeCobro = z
  .object({
    /** La que se manda en el cambio siguiente. 0: el negocio todavía no tiene medios, y los recibe al elegirlo. */
    version: z.number().int(),
    /** En el orden en que salen al cobrar, con los apagados en su lugar. */
    medios: z.array(MedioDeCobro),
  })
  .openapi("MediosDeCobro");
export type MediosDeCobro = z.infer<typeof MediosDeCobro>;

/** El largo y lo que no se ve los revisa la base (CV120); aquí, un tope y el carácter nulo, que ella no guarda. */
const Nombre = z
  .string()
  .max(2000)
  .refine((n) => !n.includes("\0"));
/**
 * negocioId es el negocio que veía el dueño: si en otra pestaña eligió otro, el
 * cambio no cae en el equivocado (409). Todo negocio empieza en la versión 1, así
 * que la versión sola no lo evita.
 */
const Cambio = z.object({ opId: z.uuid(), negocioId: z.uuid(), version: z.int32().min(1) });

export const CambiarMedio = Cambio.openapi("CambiarMedio");
export const AgregarMedio = Cambio.extend({ nombre: Nombre, destino: Destino }).openapi(
  "AgregarMedio",
);
export const RenombrarMedio = Cambio.extend({ nombre: Nombre }).openapi("RenombrarMedio");
export const MoverMedio = Cambio.extend({ destino: Destino }).openapi("MoverMedio");
/** Todos los medios que no están eliminados, también los apagados, cada uno una vez. El tope solo evita un pedido desmedido. */
export const OrdenarMedios = Cambio.extend({
  medios: z.array(z.uuid()).min(1).max(10_000),
}).openapi("OrdenarMedios");

export const MedioAgregado = z
  .object({ id: z.uuid(), version: z.number().int() })
  .openapi("MedioAgregado");
export const MediosCambiados = z.object({ version: z.number().int() }).openapi("MediosCambiados");
