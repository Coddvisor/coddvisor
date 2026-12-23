// Un correo que no sale a ninguna parte, para las pruebas de quien manda uno
// (`@coddvisor/correo/pruebas`). Se porta como Resend con la llave de
// idempotencia, que es lo que esas pruebas necesitan que sea cierto.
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
  /** Desde ahora falla con este motivo; con null vuelve a andar. */
  fallaCon(motivo: MotivoDeNoSalir | null): void;
}

export function correoFalso(): CorreoFalso {
  const enviados: CorreoPorEnviar[] = [];
  const porLlave = new Map<string, { readonly contenido: string; readonly envio: Envio }>();
  let falla: MotivoDeNoSalir | null = null;
  return {
    enviados,
    get encendido() {
      return falla !== "apagado";
    },
    fallaCon(motivo) {
      falla = motivo;
    },
    enviar(correo) {
      if (falla !== null) return Promise.resolve(noSalio(falla, falla !== "rechazado"));
      const contenido = JSON.stringify([correo.para, correo.asunto, correo.html, correo.texto]);
      const antes = porLlave.get(correo.llave);
      if (antes)
        return Promise.resolve(
          antes.contenido === contenido
            ? antes.envio
            : noSalio("fallo", false, "invalid_idempotent_request"),
        );
      const envio: Envio = { salio: true, id: `falso-${porLlave.size + 1}` };
      porLlave.set(correo.llave, { contenido, envio });
      enviados.push(correo);
      return Promise.resolve(envio);
    },
  };
}
