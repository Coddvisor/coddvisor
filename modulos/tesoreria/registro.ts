// Lo que tesorería registra, en un solo lugar (skill modulo, «Lo que registra
// cada módulo»). Los permisos llegan con su tabla
// (arquitectura/funciones/2026-12-11-medios-de-cobro/tareas.md, T5).

export const registroDeTesoreria = {
  modulo: "tesoreria",
  /** El espacio de nombres de sus textos en el catálogo (paquetes/textos). */
  textos: "tesoreria",
  /** Todavía no define permisos: llegan con la base (T5). */
  permisos: {},
  /** Todavía no publica eventos. */
  eventos: {},
  /** Todavía no baja nada al teléfono. */
  streams: {},
} as const;
