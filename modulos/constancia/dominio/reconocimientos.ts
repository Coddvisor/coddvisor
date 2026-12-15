// Quién ve los reconocimientos (RF-CST-07), la bandera que espera la revisión
// del abogado (RF-CST-09) y el grupo de comparación (RF-CST-08). Una sola regla
// para todas las pantallas.

export interface QuienVe {
  /** El ajuste del negocio: el dueño los apaga para todos. */
  readonly negocioLosMuestra: boolean;
  /** El ajuste de la persona: cada una los oculta para sí. */
  readonly personaLosOculta: boolean;
  /** Ya está la constancia de la revisión del abogado (RF-CST-09). */
  readonly revisionLegalHecha: boolean;
  /** El negocio está en el grupo de comparación: ve el resumen, no la semana. */
  readonly negocioEnGrupoDeComparacion: boolean;
}

/**
 * Si una persona ve la semana y los reconocimientos. Solo decide si se ven:
 * apagarlos no borra ni detiene la cuenta, y al prenderlos vuelven con su
 * historia.
 */
export function reconocimientosVisibles(q: QuienVe): boolean {
  return (
    q.revisionLegalHecha &&
    !q.negocioEnGrupoDeComparacion &&
    q.negocioLosMuestra &&
    !q.personaLosOculta
  );
}
