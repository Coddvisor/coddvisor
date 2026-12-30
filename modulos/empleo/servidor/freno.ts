// El freno por IP de los reportes anónimos (RF-TAL-17, decisión D3): cuenta en
// la memoria del proceso cuántos reportes llegan de cada IP en la hora, sin
// guardarla ni anotarla nunca. La IP no se guarda ni como llave: se guarda su
// resumen con una sal que nace con el proceso y muere con él. Es un freno
// técnico, no una regla del negocio: su tope lo da el entorno. Cuenta por la
// misma clave que el freno del Worker (claveDeLaConexion, de paquetes/nucleo): la
// IPv4 entera o la red /64 de una IPv6.
import { createHmac, randomBytes } from "node:crypto";
import { claveDeLaConexion } from "@coddvisor/nucleo";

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
        .update(claveDeLaConexion(ip ?? ""))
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
