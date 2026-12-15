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
