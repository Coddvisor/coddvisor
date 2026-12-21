// El último lugar donde el servidor atrapa un fallo (el onError de Hono), uno
// solo para Talento (app.ts) y para el sistema (sistema.ts). Lo que una ruta no
// traduce llega aquí: las rutas de los módulos traducen lo suyo (CVxxx) y
// lanzan el resto. Solo las visitas de empleo tragan todo error a propósito
// (responden 204 sin contar): una ruta que atrape todo por descuido nunca
// llegaría aquí.
import { respuestaDeProblema } from "@coddvisor/identidad/servidor";
import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";

export const alFallar: ErrorHandler = (e) => {
  // Un error de quien pide (un cuerpo que no es JSON, por ejemplo) es 400, no
  // un error del servidor: no cuenta en las alarmas de 5xx.
  if (e instanceof HTTPException && e.status >= 400 && e.status < 500)
    return respuestaDeProblema(400, "identidad.errores.datos_invalidos");
  return respuestaDeProblema(500, "identidad.errores.algo_fallo");
};
