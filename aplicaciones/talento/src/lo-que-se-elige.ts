// Leer las listas con que se arma Mi perfil y los requisitos de un país (RF-TAL-53 y RF-TAL-30). Va aparte de lo
// que se hace con ellas (listas-del-perfil.ts), que baja con la pantalla: esto lo pide la ruta, a la vez (EX-20).
import type { ListaDeRequisitos, ListasDelPerfil, Requisito } from "@coddvisor/empleo/contratos";
import { pedir } from "./cliente.ts";

export interface ParaElegir {
  readonly listas: ListasDelPerfil;
  readonly requisitos: readonly Requisito[];
}

/** Las listas del país, o null si no bajaron: entonces se ven y se guardan los datos básicos. */
export async function paraElegir(pais: string): Promise<ParaElegir | null> {
  const [listas, requisitos] = await Promise.all([
    pedir<ListasDelPerfil>(`/api/talento/publico/paises/${pais}/perfil`),
    pedir<ListaDeRequisitos>(`/api/talento/publico/paises/${pais}/requisitos`),
  ]);
  if (!listas.ok || !requisitos.ok || listas.datos.opciones.length === 0) return null;
  return { listas: listas.datos, requisitos: requisitos.datos.requisitos };
}
