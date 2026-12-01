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
   * Cuántas respuestas del primer nivel de un hilo se leen, como mucho: la
   * elegida y las que sirvieron a más personas primero. Un hilo con más muestra
   * estas y lo dice. Con las de abajo, una página lleva como mucho 200
   * respuestas: lo que baja un celular (revisión de la #130).
   */
  respuestasDelPrimerNivel: 50,
  /** Cuántas respuestas a una respuesta se leen, como mucho, por orden de llegada, hasta que exista «Ver más». */
  respuestasPorRespuesta: 3,
  /** Cuántas publicaciones van, como mucho, en la lista de páginas para los buscadores: las más nuevas. */
  paginasEnElMapa: 5000,
  /** Cuántos perfiles se describen de una vez: el tope de comunidad.descripcion_de (CV308). */
  perfilesPorLlamada: 100,
  /** Cuántas publicaciones sin firma se preguntan de una vez: el tope de comunidad.caso_de (CV320). */
  casosPorLlamada: 100,
  /**
   * Cuánto se trae, en caracteres, del comienzo de la respuesta que muestra
   * cada tarjeta de una lista: la tarjeta enseña dos líneas, y el resto se lee
   * en el hilo. Con 20 hilos por página, unos 5 KB como mucho.
   */
  largoDeLaPrimeraRespuesta: 240,
  /** El texto más largo que se busca, en caracteres. */
  largoMaximoDeLaBusqueda: 100,
  /**
   * Cuánto espera, como mucho, cada cosa de la tanda por una fila que otra
   * transacción tiene tomada, en milisegundos. La tanda corre antes de una
   * página: si espera más, se deja para la próxima y la página sale igual.
   */
  esperaPorUnCandadoEnLaTandaMs: 2_000,
} as const;
