// Lo que empleo registra, en un solo lugar (skill modulo, «Lo que registra
// cada módulo»). Los permisos los define identidad (identidad.permiso) y los
// derechos del plan son filas de configuracion.derecho: aquí van sus códigos,
// con el mismo formato que usa identidad, y pruebas/registro.test.ts los
// compara con la base para que este archivo no vuelva a decir otra cosa.

export const registroDeEmpleo = {
  modulo: "empleo",
  /** El espacio de nombres de sus textos en el catálogo (paquetes/textos). */
  textos: "talento",
  /** Los permisos que pide, definidos en identidad, con su gravedad. */
  permisos: {
    "talento.publicar_avisos": { gravedad: "normal" },
    "talento.revisar_postulantes": { gravedad: "normal" },
  },
  /** Los derechos del plan que lee: cuánto trae cada plan de cada cosa. */
  derechos: [
    "talento.dias_publicado",
    "talento.lecturas_al_dia",
    "talento.opciones_por_aviso",
    "talento.publicaciones_al_mes",
  ],
  /** No publica eventos todavía. */
  eventos: {},
  /** Nada de empleo baja al teléfono todavía. */
  streams: {},
} as const;
