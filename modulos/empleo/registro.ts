// Lo que empleo registra, en un solo lugar (skill modulo, «Lo que registra
// cada módulo»). Los permisos los define identidad (modulos/identidad/registro.ts
// y la tabla identidad.permiso, con su gravedad) y los derechos del plan son
// filas de configuracion.derecho: aquí van solo los códigos por los que empleo
// pregunta, nunca su gravedad, que es de identidad. pruebas/registro.test.ts
// comprueba que cada uno exista en la base y que el servidor no pregunte por
// uno que este archivo no nombre.

export const registroDeEmpleo = {
  modulo: "empleo",
  /** El espacio de nombres de sus textos en el catálogo (paquetes/textos). */
  textos: "talento",
  /** Los permisos por los que pregunta, definidos en identidad. */
  permisos: ["talento.publicar_avisos", "talento.revisar_postulantes"],
  /** Los derechos del plan que lee: cuánto trae cada plan de cada cosa. */
  derechos: [
    "identidad.integrantes_por_negocio",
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
