// Quién puede crear su cuenta (RF-TAL-01). Regla pura: sin reloj, sin red, sin
// base. La fecha llega como dato.

export interface Alta {
  readonly desde: Date;
  /** Hasta cuándo vale, sin incluirlo. null: sin fin. */
  readonly hasta: Date | null;
}

/** Hay un alta vigente a la fecha y el proveedor dice que el correo está verificado. */
export function puedeDarseDeAlta(e: {
  readonly correoVerificado: boolean;
  readonly altas: readonly Alta[];
  readonly ahora: Date;
}): boolean {
  if (!e.correoVerificado) return false;
  return e.altas.some((a) => a.desde <= e.ahora && (a.hasta === null || e.ahora < a.hasta));
}
