// Lo que tesorería registra, en un solo lugar (skill modulo, «Lo que registra
// cada módulo»). Qué rol tiene cada permiso es un dato de la base
// (identidad.permiso_de_rol); aquí va su código.

export const registroDeTesoreria = {
  modulo: "tesoreria",
  /** El espacio de nombres de sus textos en el catálogo (paquetes/textos). */
  textos: "tesoreria",
  /** Los permisos que define, con su gravedad. Ver los medios no pide ninguno. */
  permisos: {
    "tesoreria.medios_de_cobro": { gravedad: "normal" },
  },
  /** Todavía no publica eventos. */
  eventos: {},
  /** Todavía no baja nada al teléfono. */
  streams: {},
} as const;
