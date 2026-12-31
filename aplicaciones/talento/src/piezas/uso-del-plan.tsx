// Lo que usó de su plan, en una frase con «Ver planes» (RF-TAL-51, RF-TAL-62): en Mis avisos y en el Inicio del negocio.
import type { PublicacionesDelMes } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/negocio";
import { EnlaceEnFraseALaPagina } from "../enlaces.ts";
import { fechaEnPalabras, numero } from "../formato.ts";
import { RUTA_DE_LOS_PLANES } from "../planes-del-negocio.ts";

/** Un día del calendario, sin hora: se lee en UTC para que ninguna zona lo corra. */
export const elDia = (dia: string): string => fechaEnPalabras(`${dia}T12:00:00Z`, "UTC");

export function usoDelPlan(uso: PublicacionesDelMes): string {
  const datos = {
    plan: texto(uso.plan),
    usadas: numero(uso.usadas),
    total: numero(uso.delMes),
  };
  return uso.usadas >= uso.delMes
    ? texto("talento.avisos.uso_del_plan_completo", { ...datos, fecha: elDia(uso.vuelven) })
    : texto("talento.avisos.uso_del_plan", datos);
}

/** Va al final de una frase que dice algo de su plan. */
export const VerPlanes = () => (
  <EnlaceEnFraseALaPagina to={RUTA_DE_LOS_PLANES}>
    {texto("talento.planes.ver")}
  </EnlaceEnFraseALaPagina>
);
