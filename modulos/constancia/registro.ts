// Lo que constancia registra, en un solo lugar (skill modulo, «Lo que registra
// cada módulo»). Los ajustes, los permisos, los eventos y los streams llegan
// con las tareas que los usan (arquitectura/funciones/2026-12-10-semana-del-negocio/tareas.md).

export const registroDeConstancia = {
  modulo: "constancia",
  /** El espacio de nombres de sus textos en el catálogo (paquetes/textos). */
  textos: "constancia",
  /** Todavía no define permisos: llegan con las rutas (T17). */
  permisos: {},
  /** Todavía no publica eventos: llegan con la base (T14). */
  eventos: {},
  /** Todavía no baja nada al teléfono: llega con la sincronización (T21). */
  streams: {},
} as const;
