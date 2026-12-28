// Las piezas del código con que se entra con el correo (RF-TAL-55; plan de R47,
// decisiones 1, 2 y 6). El código no se guarda en ninguna parte: se calcula del id de
// su fila con una llave que sale del secreto de la autenticación. La base recibe solo
// resúmenes, y el navegador que lo pidió, una cookie cifrada con el id y el correo.
//
// Cada uso tiene su propia llave: el resumen que guarda la base no dice nada del
// código ni de la cookie. Con otro secreto, nada de esto coincide: los códigos en
// camino dejan de servir y se piden otra vez.
import { createHmac } from "node:crypto";
import { claveDeLaConexion } from "@coddvisor/nucleo";
import { cifrar, descifrar } from "./segundo-paso.ts";

/** Cuánto recuerda el navegador que pidió un código: lo que vale el código, lo que se
 * espera el nombre y un margen para quien vuelve tarde y tiene que leer que venció. */
export const MINUTOS_DE_LA_COOKIE = 30;

/** Lo que recuerda el navegador que pidió un código. */
export interface CodigoPedido {
  readonly id: string;
  readonly correo: string;
  /** Desde cuándo se puede pedir otro, en milisegundos. */
  readonly otroDesde: number;
  /** Hasta cuándo se puede decir el nombre, si ya lo acertó y no tenía cuenta. */
  readonly nombreHasta?: number;
}

export interface PiezasDelCodigo {
  /** El código de una fila: el mismo id da siempre el mismo. */
  codigo(id: string, cifras: number): string;
  /** El resumen que guarda y compara la base, atado al id. */
  resumen(id: string, codigo: string): string;
  /** La huella de la conexión, con que la base cuenta su tope. Nunca la dirección. */
  huellaDeLaConexion(ip: string | null): string;
  /** El valor de la cookie: cifrado, y con su vencimiento adentro. */
  cerrar(pedido: CodigoPedido): string;
  /** Lo que dice la cookie, o null si no es de aquí, la cambiaron o venció. */
  abrir(valor: string | undefined): CodigoPedido | null;
}

export function piezasDelCodigo(secreto: string, ahora: () => number = Date.now): PiezasDelCodigo {
  const llave = (uso: string) =>
    createHmac("sha256", secreto).update(`identidad.codigo_de_entrada|${uso}`).digest();
  const [delCodigo, delResumen, deLaConexion] = [
    llave("codigo"),
    llave("resumen"),
    llave("conexion"),
  ];
  const deLaCookie = llave("cookie").toString("hex");
  const PARA = "cookie del código de entrada";
  return {
    codigo(id, cifras) {
      const numero = BigInt(`0x${createHmac("sha256", delCodigo).update(id).digest("hex")}`);
      return (numero % 10n ** BigInt(cifras)).toString().padStart(cifras, "0");
    },
    resumen: (id, codigo) =>
      createHmac("sha256", delResumen).update(`${id}|${codigo}`).digest("hex"),
    huellaDeLaConexion: (ip) =>
      createHmac("sha256", deLaConexion)
        .update(claveDeLaConexion(ip ?? ""))
        .digest("hex"),
    cerrar(pedido) {
      const vence = ahora() + MINUTOS_DE_LA_COOKIE * 60_000;
      const claro = new TextEncoder().encode(JSON.stringify({ ...pedido, vence }));
      return cifrar(claro, deLaCookie, PARA);
    },
    abrir(valor) {
      if (!valor) return null;
      try {
        const { vence, ...pedido } = JSON.parse(
          new TextDecoder().decode(descifrar(valor, deLaCookie, PARA)),
        ) as CodigoPedido & { vence: number };
        return ahora() < vence ? pedido : null;
      } catch {
        return null;
      }
    },
  };
}
