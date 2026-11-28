/**
 * Los límites técnicos del módulo de la comunidad, con nombre
 * (03-nada-fijo-en-el-codigo.md). No dependen del país ni de nadie: son el
 * tope de lo que se pide a la base de una vez. Lo que sí depende de un país (las
 * esperas, los largos, el mínimo de perfiles) son ajustes de la base, con su
 * fecha (comunidad-etapa-2.md, sección 13).
 */
export const LIMITES_DE_LA_COMUNIDAD = {
  /** Cuántos hilos trae cada página de una lista y de la búsqueda (sección 13). */
  hilosPorPagina: 20,
  /**
   * Cuántas respuestas de un hilo se leen, como mucho: las del primer nivel
   * primero. Un hilo con más muestra estas y lo dice.
   */
  respuestasPorHilo: 200,
  /** Cuántos perfiles se describen de una vez: el tope de comunidad.descripcion_de (CV308). */
  perfilesPorLlamada: 100,
  /** Cuántas publicaciones sin firma se preguntan de una vez: el tope de comunidad.caso_de (CV320). */
  casosPorLlamada: 100,
  /** El texto más largo que se busca, en caracteres. */
  largoMaximoDeLaBusqueda: 100,
} as const;
