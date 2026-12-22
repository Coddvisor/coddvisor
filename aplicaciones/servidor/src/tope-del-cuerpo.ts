// El tope del cuerpo de un pedido, uno solo para Talento (app.ts) y para el
// sistema (sistema.ts): cada uno le pasa su largo (LARGO_MAXIMO_DEL_CUERPO y
// LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA). Lo pidió la revisión de seguridad del
// 22-dic-2026: un pedido de muchos megas se leía entero antes de responder.
import { respuestaDeProblema } from "@coddvisor/identidad/servidor";
import type { MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";

/**
 * Ningún cuerpo se lee más allá de `largo` bytes, tampoco en las rutas de
 * Better Auth: con su largo declarado de más ni se empieza a leer, y sin él se
 * deja de leer apenas pasa. Lo que pasa sale 413 con la clave de «revise los
 * datos». Si quien pide corta el envío a mitad, es un error suyo y no del
 * servidor: alFallar responde 400, como a un cuerpo que no es JSON, sin
 * anotarlo entre las fallas. Va después del origen, que no lee el cuerpo.
 */
export function topeDelCuerpo(largo: number): MiddlewareHandler {
  const tope = bodyLimit({
    maxSize: largo,
    onError: () => respuestaDeProblema(413, "identidad.errores.datos_invalidos"),
  });
  return async (c, next) => {
    let siguio = false;
    try {
      return await tope(c, () => {
        siguio = true;
        return next();
      });
    } catch (falla) {
      // Lo que falla después de leer es de la ruta: sigue su camino.
      if (siguio) throw falla;
      throw new HTTPException(400, { cause: falla });
    }
  };
}
