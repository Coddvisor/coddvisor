// Cuándo se pide el permiso para avisar (RF-CST-06). Nunca al instalar: después
// del primer cierre de caja del negocio o, si no lleva la caja (RF-CAJ-07), de
// su primera venta. Si la persona lo niega, se ofrece una sola vez más.

export interface EstadoDelPermiso {
  /** provisional: el que iPhone entrega en silencio, sin preguntar. */
  readonly permiso: "sin_preguntar" | "concedido" | "provisional" | "negado";
  readonly llevaCaja: boolean;
  readonly huboCierreDelNegocio: boolean;
  readonly huboVentaDelNegocio: boolean;
  /** Cuántas veces ya se ofreció después de negarlo. */
  readonly ofertasDespuesDeNegar: number;
}

export interface ReglasDelPermiso {
  readonly ofertasDespuesDeNegar: number;
}

export type QueHacerConElPermiso = "pedir" | "ofrecer_otra_vez" | "nada";

export function debePedirPermiso(
  e: EstadoDelPermiso,
  reglas: ReglasDelPermiso,
): QueHacerConElPermiso {
  const llegoElMomento = e.llevaCaja ? e.huboCierreDelNegocio : e.huboVentaDelNegocio;
  if (!llegoElMomento) return "nada";
  if (e.permiso === "sin_preguntar") return "pedir";
  if (e.permiso === "negado" && e.ofertasDespuesDeNegar < reglas.ofertasDespuesDeNegar) {
    return "ofrecer_otra_vez";
  }
  return "nada";
}
