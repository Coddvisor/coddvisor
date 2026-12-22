// El tope del cuerpo de un pedido, uno solo para Talento (app.ts) y para el
// sistema (sistema.ts): cada uno le pasa su largo (LARGO_MAXIMO_DEL_CUERPO y
// LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA). Lo pidió la revisión de seguridad del
// 22-dic-2026: un pedido de muchos megas se leía entero antes de responder.
import { respuestaDeProblema } from "@coddvisor/identidad/servidor";
import type { MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";

/**
 * Ningún cuerpo se lee más allá de `largo` bytes, tampoco en las rutas de
 * Better Auth: con su largo declarado de más ni se empieza a leer, y sin él se
 * deja de leer apenas pasa. Lo que pasa sale 413 con la clave de «revise los
 * datos». Va después del origen, que no lee el cuerpo.
 */
export function topeDelCuerpo(largo: number): MiddlewareHandler {
  return bodyLimit({
    maxSize: largo,
    onError: () => respuestaDeProblema(413, "identidad.errores.datos_invalidos"),
  });
}
