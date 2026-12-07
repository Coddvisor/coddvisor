// Lo que identidad registra, en un solo lugar (skill modulo, «Lo que registra
// cada módulo»). Los roles y sus permisos son datos de la base
// (identidad.rol, identidad.permiso, identidad.permiso_de_rol); aquí van sus
// códigos para que el código pregunte por el permiso, nunca por el rol.

export const registroDeIdentidad = {
  modulo: "identidad",
  /** El espacio de nombres de sus textos en el catálogo (paquetes/textos). */
  textos: "identidad",
  /** Los permisos que define, con su gravedad. */
  permisos: {
    "talento.publicar_avisos": { gravedad: "normal" },
    "talento.revisar_postulantes": { gravedad: "normal" },
  },
  /** No publica eventos todavía. */
  eventos: {},
  /** Nada de identidad baja al teléfono en la ola 5. */
  streams: {},
} as const;
