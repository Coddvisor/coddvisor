/**
 * Las versiones publicadas del aviso de privacidad del sistema
 * (app.coddvisor.com/privacidad/, arquitectura/propuestas/aviso-de-privacidad-del-sistema.md).
 *
 * El texto del aviso vive en el catálogo de textos (diseno/textos/<idioma>.json,
 * las claves privacidad.*), y su versión, en privacidad.version. La página y el
 * servicio se publican por separado («Desplegar el repartidor» y «Desplegar el
 * servicio», cada uno con su aprobación). Por eso el servicio no anota la versión
 * que él cree vigente: anota la que dice la página que la mostró, si es una de
 * esta lista. Si la página es más nueva que el servicio, o no dice ninguna, la
 * cuenta queda sin versión, que es lo cierto: no se sabe qué aviso vio.
 *
 * Cada versión lleva la huella de lo que decía (las claves de la página, en su
 * orden, con su texto, y las notas cortas de las pantallas que piden datos). La
 * prueba pruebas/aviso.test.ts exige que la del catálogo esté aquí con la huella
 * de lo que dice hoy: si el aviso cambia, se sube privacidad.version y se agrega
 * aquí. Las de antes no se tocan: son lo que se le mostró a cada cuenta.
 */

/** «<idioma>/<AAAA-MM-DD>», con «.2», «.3» si el aviso cambió más de una vez ese día. */
export const AVISOS_PUBLICADOS: Readonly<Record<string, string>> = {
  "es-PE/2026-11-29": "cdbda2158a327e2d1df3c6f3c2135c9050f0b41b096a1bdb17c4ceb3f6b50bbc",
};

/** El aviso que dice la página, si es uno publicado; si no, null (la cuenta queda sin versión). */
export function avisoPublicado(traido: string | null | undefined): string | null {
  return typeof traido === "string" && Object.hasOwn(AVISOS_PUBLICADOS, traido) ? traido : null;
}
