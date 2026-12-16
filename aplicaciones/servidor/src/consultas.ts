// La consulta del identificador tributario de cada país, conectada a la base
// (R9, T29; plan de R9, «Módulos»). empleo no sabe de países: el servidor le
// da, por código de país, la consulta de su paquete. Hoy solo el Perú, con el
// padrón de la SUNAT.
import type { ConsultasPorPais } from "@coddvisor/empleo/contratos";
import { PADRON } from "./paises.ts";

/** Una base que corre una transacción con los permisos de quien llama. */
export interface BaseQuePregunta {
  enTransaccion<T>(
    fn: (tx: {
      consultar<F>(sql: string, params?: readonly unknown[]): Promise<F[]>;
    }) => Promise<T>,
  ): Promise<T>;
}

/** Cada consulta va en su propia transacción corta, fuera de la de quien publica. */
export function consultasPorPais(base: BaseQuePregunta): ConsultasPorPais {
  return {
    [PADRON.pais]: PADRON.consulta((sql, params) =>
      base.enTransaccion((tx) => tx.consultar(sql, params)),
    ),
  };
}
