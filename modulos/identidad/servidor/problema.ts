// Un error como problem+json (RFC 9457) con la clave de su texto. La pantalla
// arma la frase desde el catálogo; aquí nunca va el detalle interno.
import type { Problema } from "../contratos/problema.ts";

export function respuestaDeProblema(
  status: number,
  clave: string,
  detalle?: readonly string[],
): Response {
  const cuerpo: Problema = {
    type: "about:blank",
    title: clave,
    status,
    clave,
    ...(detalle ? { detalle: [...detalle] } : {}),
  };
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "content-type": "application/problem+json" },
  });
}
