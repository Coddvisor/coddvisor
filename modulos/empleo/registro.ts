// Lo que empleo registra, en un solo lugar (skill modulo). Los permisos que
// usa los define identidad; los derechos del plan son filas de configuracion.
export const registroDeEmpleo = {
  modulo: "empleo",
  textos: "talento",
  /** Los permisos que pide, definidos en identidad. */
  permisos: ["talento.publicar_avisos"],
  /** Los derechos del plan que lee. */
  derechos: [
    "talento.publicaciones_al_mes",
    "talento.opciones_por_aviso",
    "talento.dias_publicado",
  ],
  eventos: {},
  streams: {},
} as const;
