/**
 * La versión del aviso de privacidad del sistema que rige hoy
 * (app.coddvisor.com/privacidad/, arquitectura/propuestas/aviso-de-privacidad-del-sistema.md).
 *
 * El texto del aviso vive en el catálogo de textos (diseno/textos/es-PE.json,
 * las claves privacidad.*), y su versión, en privacidad.version. El servicio no
 * lee el catálogo: esta es su copia, y una prueba exige que digan lo mismo
 * (pruebas/aviso.test.ts). Así, cambiar el aviso cambia también este archivo,
 * y su despliegue lleva el servicio nuevo junto con la página nueva.
 *
 * Al crear una cuenta, el servicio la anota con esta versión
 * (identidad.anotar_aviso_de_privacidad, en abrir.ts).
 */
export const AVISO_DE_PRIVACIDAD = {
  /** El catálogo de este aviso: el idioma y el país de la página que lo muestra. */
  idioma: "es-PE",
  /** AAAA-MM-DD, con «.2», «.3» si el aviso cambia más de una vez el mismo día (la forma del sitio). */
  version: "2026-11-29",
} as const;
