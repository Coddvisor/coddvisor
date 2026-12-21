// El último lugar donde el servidor atrapa un fallo (el onError de Hono), uno
// solo para Talento (app.ts) y para el sistema (sistema.ts). Lo que una ruta no
// traduce llega aquí: las rutas de los módulos traducen lo suyo (CVxxx) y
// lanzan el resto, también los cinco fallos de la base que se repiten. Solo las
// visitas de empleo tragan todo error a propósito (responden 204 sin contar):
// una ruta que atrape todo por descuido nunca llegaría aquí y respondería 200
// con la base caída.
import { respuestaDeProblema, resumenDelFallo, seRepite } from "@coddvisor/identidad/servidor";
import type { Context, ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { matchedRoutes } from "hono/route";

/** La orden de no guardar la respuesta en el camino: un error nunca se guarda, tampoco el de una ruta pública. */
export const SIN_CACHE = "private, no-store";

/**
 * El comienzo de la línea que deja en el registro cada 5xx. Es estable para
 * contar las fallas por él: Better Auth deja otra línea propia al fallar la
 * sesión («[autenticación] error: …»), que no se cuenta dos veces si se
 * cuenta por este.
 */
export const PREFIJO_DEL_REGISTRO = "[servidor]";

export const alFallar: ErrorHandler = (e, c) => {
  const r = responder(e);
  if (r.status >= 500) {
    // El nombre y el código de cada causa, nunca el mensaje: en un error de la
    // base trae la consulta con sus datos (RF-TAL-16). La ruta va como patrón
    // (/api/talento/publico/avisos/:id), sin los valores del pedido.
    const linea = `${PREFIJO_DEL_REGISTRO} ${r.status} ${c.req.method} ${patronDeLaRuta(c)}: ${resumenDelFallo(e)}`;
    if (r.status === 503) console.warn(linea);
    else console.error(linea);
  }
  r.headers.set("cache-control", SIN_CACHE);
  return r;
};

/**
 * El patrón de la ruta pedida, aunque el fallo ocurra en un intermediario que
 * corre antes (exigirLaPestana lee la sesión en app.use("*")): c.req.routePath
 * diría «/*» y la línea no serviría para saber dónde. Los intermediarios se
 * registran para todo método (ALL); la ruta, para el suyo.
 */
function patronDeLaRuta(c: Context): string {
  const ruta = matchedRoutes(c).findLast((r) => r.method !== "ALL");
  return ruta?.path ?? c.req.routePath;
}

function responder(e: Error): Response {
  // Un error de quien pide (un cuerpo que no es JSON, por ejemplo) es 400, no
  // un error del servidor: no cuenta en las alarmas de 5xx.
  if (e instanceof HTTPException && e.status >= 400 && e.status < 500)
    return respuestaDeProblema(400, "identidad.errores.datos_invalidos");
  // La base no aplicó el paso que falló (se cruzó con otro, cortó la consulta o
  // no dio turno). Lo que el mismo pedido ya había confirmado antes queda
  // guardado, y repetirlo con el mismo op_id no lo duplica (RNF-DIS-03).
  if (seRepite(e)) return respuestaDeProblema(503, "identidad.errores.intente_de_nuevo");
  // Lo demás, también si no se sabe si se guardó (la conexión se cortó a
  // mitad): nunca se invita a repetir.
  return respuestaDeProblema(500, "identidad.errores.algo_fallo");
}
