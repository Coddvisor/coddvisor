// La regla del identificador tributario de cada país, conectada a identidad
// (R29, T1; plan de R29, decisión 1). identidad no sabe de países: el servidor
// le da, por código de país, la regla de su paquete. Hoy solo el Perú, con el
// RUC. Corre en el servidor, sin consultar a nadie.
import type { ReglasDeIdentificadorPorPais } from "@coddvisor/identidad/contratos";
import { IDENTIFICADOR_TRIBUTARIO } from "./paises.ts";

export function identificadoresPorPais(): ReglasDeIdentificadorPorPais {
  return { [IDENTIFICADOR_TRIBUTARIO.pais]: IDENTIFICADOR_TRIBUTARIO.regla };
}
