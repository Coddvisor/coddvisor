// La puerta del servidor en el motor de Supabase (R9, decisión 2): solo
// atiende lo que reenvía el repartidor de Cloudflare. Es el mismo contrato que
// el servicio del sistema (sistema/aplicaciones/servicio/rutas/puerta.ts) y
// que el repartidor (sistema/aplicaciones/repartidor/configuracion.ts).
//
// La función tiene su propia dirección pública
// (https://<proyecto>.supabase.co/functions/v1/talento) y se puede llamar
// directo, con cualquier encabezado inventado. Sin esta puerta, alguien se
// saltaría el freno de los reportes poniendo otra IP en cada pedido. Por eso
// el repartidor agrega a cada pedido el secreto que comparte con la función y
// la IP de la persona. Sin el secreto, o con otro, 403 con su propia clave
// (sin_repartidor, como en el servicio del sistema), antes de abrir la base;
// la IP solo se cree cuando el secreto es el correcto, porque nada sin él
// llega a las rutas.
//
// En Node (las pruebas, el ensayo de la web) no hay repartidor delante: la
// puerta la pone solo el arranque del motor (edge/servir.ts).
import { createHash, timingSafeEqual } from "node:crypto";
import { respuestaDeProblema } from "@coddvisor/identidad/servidor";
import { SIN_CACHE } from "./al-fallar.ts";

/** Lo que el repartidor pone. Si cambia aquí, cambia en el repartidor en el mismo cambio. */
export const ENCABEZADOS_DEL_REPARTIDOR = {
  secreto: "x-coddvisor-repartidor",
  ip: "x-coddvisor-ip",
} as const;

const huella = (texto: string) => createHash("sha256").update(texto, "utf8").digest();

/**
 * Atiende solo lo que trae el secreto. Se comparan las huellas SHA-256 y sin
 * cortar en la primera diferencia: el «no» tarda lo mismo sin importar cuántas
 * letras acierta ni el largo de lo que se mandó.
 */
export function conPuerta(
  secreto: string,
  atender: (pedido: Request) => Promise<Response>,
  /** El encabezado que trae el secreto: el del repartidor, o el del reloj en la función trabajos. */
  encabezado: string = ENCABEZADOS_DEL_REPARTIDOR.secreto,
): (pedido: Request) => Promise<Response> {
  const esperada = huella(secreto);
  return async (pedido) => {
    const recibido = pedido.headers.get(encabezado);
    const iguales = timingSafeEqual(esperada, huella(recibido ?? ""));
    if (recibido === null || !iguales)
      return respuestaDeProblema(403, "identidad.errores.sin_repartidor");
    return await atender(pedido);
  };
}

/**
 * El secreto de las funciones que cierra Talento mientras se restaura una copia
 * de la base (RF-TAL-16; plan de R21, decisión 15). Lo pone el flujo de
 * restaurar y lo quita solo cuando comprobó que no queda nada por volver a
 * olvidar. Con cualquier valor está cerrado, también «false»; se abre
 * quitándolo.
 */
export const SECRETO_QUE_CIERRA = "TALENTO_CERRADO";

/**
 * Mientras Talento está cerrado, ningún pedido llega a las rutas ni a la base,
 * tampoco los del reloj a la función trabajos: 503 con el texto que lo dice.
 * Se pregunta en cada pedido, no al armar la app: una copia de la función que
 * ya estaba encendida también se cierra. Va detrás de la puerta que pide el
 * secreto: a quien llama directo se le sigue respondiendo 403, que es lo que
 * comprueba la publicación de la función.
 */
export function siNoEstaCerrado(
  leer: (nombre: string) => string | undefined,
  atender: (pedido: Request) => Promise<Response>,
): (pedido: Request) => Promise<Response> {
  return async (pedido) => {
    if (!leer(SECRETO_QUE_CIERRA)) return await atender(pedido);
    const r = respuestaDeProblema(503, "talento.errores.cerrado_por_ahora");
    r.headers.set("cache-control", SIN_CACHE);
    return r;
  };
}
