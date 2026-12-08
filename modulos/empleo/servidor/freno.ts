// El freno por IP de los reportes anónimos (RF-TAL-17, decisión D3): cuenta en
// la memoria del proceso cuántos reportes llegan de cada IP en la hora, sin
// guardarla ni anotarla nunca. La IP no se guarda ni como llave: se guarda su
// resumen con una sal que nace con el proceso y muere con él. Es un freno
// técnico, no una regla del negocio: su tope lo da el entorno.
import { createHmac, randomBytes } from "node:crypto";

export interface FrenoPorIp {
  /** Si la IP puede reportar otra vez en esta hora. Cuenta el intento. */
  permitir(ip: string | null): boolean;
}

const HORA = 3_600_000;
/** Más llaves que esto en memoria y se limpian las de horas pasadas. */
const LIMPIAR_DESDE = 10_000;

export function crearFrenoPorIp(porHora: number, ahora: () => number = Date.now): FrenoPorIp {
  const sal = randomBytes(32);
  const cuentas = new Map<string, { hora: number; veces: number }>();
  return {
    permitir(ip) {
      const hora = Math.floor(ahora() / HORA);
      const llave = createHmac("sha256", sal)
        .update(ip ?? "")
        .digest("base64url");
      if (cuentas.size > LIMPIAR_DESDE)
        for (const [k, v] of cuentas) if (v.hora !== hora) cuentas.delete(k);
      const c = cuentas.get(llave);
      if (!c || c.hora !== hora) {
        cuentas.set(llave, { hora, veces: 1 });
        return true;
      }
      c.veces += 1;
      return c.veces <= porHora;
    },
  };
}
