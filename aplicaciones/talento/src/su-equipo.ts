// Lo que comparten la ruta de Su equipo (rutas/su-equipo.tsx) y su pantalla (rutas/integrantes.tsx), que baja aparte
// (RF-TAL-27).
import type { Integrantes, MiNegocio, MisPermisos } from "@coddvisor/identidad/contratos";

export interface EquipoCargado {
  readonly permisos: MisPermisos;
  readonly pagina: Integrantes;
  readonly negocio: MiNegocio;
}

const LIMITE = 50;
export const rutaDeLaLista = (cursor?: string) =>
  `/api/negocio/integrantes?limite=${LIMITE}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
