// El freno por IP de los reportes anónimos (RF-TAL-17, decisión D3): cuenta en
// la memoria del proceso cuántos reportes llegan de cada IP en la hora, sin
// guardarla ni anotarla nunca. La IP no se guarda ni como llave: se guarda su
// resumen con una sal que nace con el proceso y muere con él. Es un freno
// técnico, no una regla del negocio: su tope lo da el entorno. Cuenta por la
// misma clave que el freno del Worker (claveDelFreno, abajo): la IPv4 entera o
// la red /64 de una IPv6.
import { createHmac, randomBytes } from "node:crypto";

export interface FrenoPorIp {
  /** Si la IP puede reportar otra vez en esta hora. Cuenta el intento. */
  permitir(ip: string | null): boolean;
  /** Cuántas IP lleva en la memoria (nunca más que el techo). */
  llavesEnMemoria(): number;
}

const HORA = 3_600_000;
/** Más llaves que esto en memoria y se limpian las de horas pasadas. */
const LIMPIAR_DESDE = 10_000;
/** El techo duro de llaves en memoria: lo que sobra se va, de la más vieja a la más nueva. */
export const TECHO_DE_LLAVES = 100_000;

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
 * La clave con que el freno cuenta a quien pide: la IPv4 entera, o la red /64
 * de una IPv6. Una IPv4 escrita como IPv6 (::ffff:192.0.2.1) cuenta como la
 * IPv4. Lo que no se entiende se cuenta tal cual. Es la misma regla que
 * claveDelFreno del Worker (sistema/aplicaciones/repartidor/repartidor.ts), que
 * a la función le manda la IP entera: si cambia allí, cambia aquí.
 * herramientas/clave-del-freno.test.ts pasa la misma lista por las dos.
 */
export function claveDelFreno(ip: string): string {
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

export function crearFrenoPorIp(
  porHora: number,
  ahora: () => number = Date.now,
  techo: number = TECHO_DE_LLAVES,
): FrenoPorIp {
  const sal = randomBytes(32);
  const cuentas = new Map<string, { hora: number; veces: number }>();
  return {
    permitir(ip) {
      const hora = Math.floor(ahora() / HORA);
      const llave = createHmac("sha256", sal)
        .update(claveDelFreno(ip ?? ""))
        .digest("base64url");
      if (cuentas.size > Math.min(LIMPIAR_DESDE, techo))
        for (const [k, v] of cuentas) if (v.hora !== hora) cuentas.delete(k);
      const c = cuentas.get(llave);
      if (!c || c.hora !== hora) {
        // Con muchas IP distintas en la misma hora, la memoria no crece sin
        // fin: se olvida la llave más vieja (el Map guarda el orden de entrada).
        if (!c)
          while (cuentas.size >= techo) {
            const vieja = cuentas.keys().next().value;
            if (vieja === undefined) break;
            cuentas.delete(vieja);
          }
        cuentas.set(llave, { hora, veces: 1 });
        return true;
      }
      c.veces += 1;
      return c.veces <= porHora;
    },
    llavesEnMemoria: () => cuentas.size,
  };
}
