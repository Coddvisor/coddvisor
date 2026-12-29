// Cómo se cuenta una conexión a internet (RF-TAL-17, RF-TAL-55). Quien tiene una
// red IPv6 tiene millones de direcciones dentro de ella: contarlas aparte dejaría
// esquivar cualquier tope cambiando de dirección en cada pedido.

/** Cuántas de las ocho partes de una IPv6 forman la red que se cuenta junta: 4 son la /64. */
const PARTES_DE_LA_RED_IPV6 = 4;
const PARTES_IPV6 = 8;
const PARTE_IPV6 = /^[0-9a-f]{1,4}$/;
const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function partesIpv4(texto: string): number[] | null {
  const m = IPV4.exec(texto);
  if (m === null) return null;
  const numeros = m.slice(1).map(Number);
  return numeros.every((n) => n <= 255) ? numeros : null;
}

/** Las ocho partes de una IPv6 (con «::» o con una IPv4 al final), o null si no lo es. */
function partesIpv6(texto: string): number[] | null {
  let ip = texto;
  const ultimo = ip.lastIndexOf(":");
  const cola = ip.slice(ultimo + 1);
  if (cola.includes(".")) {
    const v4 = partesIpv4(cola);
    if (v4 === null) return null;
    const [a = 0, b = 0, c = 0, d = 0] = v4;
    ip = `${ip.slice(0, ultimo + 1)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const mitades = ip.split("::");
  if (mitades.length > 2) return null;
  const partir = (s: string | undefined): string[] =>
    s === undefined || s === "" ? [] : s.split(":");
  const cabeza = partir(mitades[0]);
  const resto = partir(mitades[1]);
  const faltan = PARTES_IPV6 - cabeza.length - resto.length;
  if (mitades.length === 1 ? faltan !== 0 : faltan < 1) return null;
  const relleno = Array.from({ length: mitades.length === 1 ? 0 : faltan }, () => "0");
  const partes = [...cabeza, ...relleno, ...resto];
  if (!partes.every((p) => PARTE_IPV6.test(p))) return null;
  return partes.map((p) => Number.parseInt(p, 16));
}

/**
 * La clave con que se cuenta la conexión de quien pide: la IPv4 entera, o la red
 * /64 de una IPv6. La usan los frenos de empleo y los topes de los códigos para
 * entrar (RF-TAL-55). Una IPv4 escrita como IPv6 (::ffff:192.0.2.1) cuenta como la
 * IPv4. Lo que no se entiende se cuenta tal cual. Es la misma regla que
 * claveDelFreno del Worker (sistema/aplicaciones/repartidor/repartidor.ts), que
 * a la función le manda la IP entera: si cambia allí, cambia aquí.
 * herramientas/clave-del-freno.test.ts pasa la misma lista por las dos.
 */
export function claveDeLaConexion(ip: string): string {
  const limpia = ip.trim().toLowerCase();
  if (!limpia.includes(":")) return limpia;
  const partes = partesIpv6(limpia.split("%")[0] ?? "");
  if (partes === null) return limpia;
  const esIpv4 = partes.slice(0, 5).every((p) => p === 0) && partes[5] === 0xffff;
  if (esIpv4) {
    const [, , , , , , alto = 0, bajo = 0] = partes;
    return [alto >> 8, alto & 0xff, bajo >> 8, bajo & 0xff].join(".");
  }
  const red = partes.slice(0, PARTES_DE_LA_RED_IPV6).map((p) => p.toString(16).padStart(4, "0"));
  return `${red.join(":")}::/${String(PARTES_DE_LA_RED_IPV6 * 16)}`;
}
