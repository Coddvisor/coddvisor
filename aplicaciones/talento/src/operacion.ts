// Una operación que escribe lleva su número (op_id): repetirla no la hace dos
// veces. El número se crea una vez por intento y se reusa hasta que el
// servidor responde. Cualquier respuesta, buena o mala, lo renueva; una falla
// de red no, porque el pedido pudo llegar y la respuesta perderse: el
// reintento lleva el mismo número y el servidor no lo hace otra vez.
//
// Vive en la memoria de la página, no en un componente: sobrevive a salir y
// volver a la pantalla, y a un cargador del enrutador que corre otra vez. Un
// intento es el mismo pedido: si la persona cambió lo que envía, es otro
// intento y lleva otro número (si el primero sí llegó, el servidor lo dice con
// la versión o con «ya postuló»; nunca devuelve en silencio lo de antes).
import { pedir, type Respuesta } from "./api.ts";

const pendientes = new Map<string, { readonly firma: string; readonly opId: string }>();

export async function operar<T>(
  /** Qué operación es y sobre qué («retirar:<id>»): una pendiente por clave. */
  clave: string,
  ruta: string,
  { metodo = "POST", cuerpo = {} }: { metodo?: "POST" | "PUT"; cuerpo?: Record<string, unknown> },
): Promise<Respuesta<T>> {
  const firma = JSON.stringify(cuerpo);
  const antes = pendientes.get(clave);
  const opId = antes?.firma === firma ? antes.opId : crypto.randomUUID();
  pendientes.set(clave, { firma, opId });
  const r = await pedir<T>(ruta, { metodo, cuerpo: { ...cuerpo, opId } });
  // Estado 0: el pedido ni salió o la respuesta no llegó. Se guarda para reintentar.
  if (r.estado !== 0) pendientes.delete(clave);
  return r;
}

/** Al salir u olvidar la cuenta: no queda nada de ella en la memoria de la página. */
export function olvidarOperaciones() {
  pendientes.clear();
}
