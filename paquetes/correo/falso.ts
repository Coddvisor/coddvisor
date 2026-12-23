// Un correo que no sale a ninguna parte, para las pruebas de quien manda uno
// (`@coddvisor/correo/pruebas`). Se porta como Resend con la llave de
// idempotencia, que es lo que esas pruebas necesitan que sea cierto.
import { llaveValida } from "./limites.ts";
import {
  type Correo,
  type CorreoPorEnviar,
  type Envio,
  type MotivoDeNoSalir,
  noSalio,
} from "./puerto.ts";

export interface CorreoFalso extends Correo {
  /** Los que salieron, en orden y sin los repetidos. */
  readonly enviados: readonly CorreoPorEnviar[];
  /**
   * Falla con este motivo las próximas `veces`, o siempre si no se dice; con null
   * vuelve a andar. Con `sin_respuesta` el correo sale igual y no se sabe: es el peor
   * caso, y así la prueba de quien estrena otra llave ve que mandó dos.
   */
  fallaCon(motivo: MotivoDeNoSalir | null, veces?: number): void;
}

export function correoFalso(): CorreoFalso {
  const enviados: CorreoPorEnviar[] = [];
  const porLlave = new Map<string, { readonly contenido: string; readonly envio: Envio }>();
  let falla: MotivoDeNoSalir | null = null;
  let quedan = 0;

  function mandar(correo: CorreoPorEnviar): Envio {
    const contenido = JSON.stringify([correo.para, correo.asunto, correo.html, correo.texto]);
    const antes = porLlave.get(correo.llave);
    if (antes)
      return antes.contenido === contenido
        ? antes.envio
        : noSalio("llave_usada", "invalid_idempotent_request");
    const envio: Envio = { salio: true, id: `falso-${porLlave.size + 1}` };
    porLlave.set(correo.llave, { contenido, envio });
    enviados.push(correo);
    return envio;
  }

  return {
    enviados,
    get encendido() {
      return falla !== "apagado" || quedan <= 0;
    },
    fallaCon(motivo, veces = Number.POSITIVE_INFINITY) {
      falla = motivo;
      quedan = motivo === null ? 0 : veces;
    },
    enviar(correo) {
      const ahora = quedan > 0 ? falla : null;
      if (ahora === "apagado") return Promise.resolve(noSalio("apagado"));
      if (!llaveValida(correo.llave)) return Promise.resolve(noSalio("rechazado"));
      if (ahora === null) return Promise.resolve(mandar(correo));
      quedan -= 1;
      if (ahora === "sin_respuesta") mandar(correo);
      return Promise.resolve(noSalio(ahora));
    },
  };
}
