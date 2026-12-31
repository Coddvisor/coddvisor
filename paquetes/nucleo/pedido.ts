// De qué página nació un pedido (RF-TAL-25). La cookie de la sesión viaja también cuando
// la persona llega por un enlace o un formulario de otra página, y algunas lecturas
// dejan huella: esas rutas no cuentan con la sesión en un pedido así.

/** Los valores de Sec-Fetch-Site de un pedido que nació en otra página: otro sitio, u otra dirección de Coddvisor. */
const DE_OTRA_PAGINA: ReadonlySet<string> = new Set(["cross-site", "same-site"]);

/**
 * Si el navegador dice que el pedido nació en otra página, con el valor de su encabezado
 * Sec-Fetch-Site. Sin el encabezado (un navegador viejo, la app del teléfono) responde
 * que no: ahí todo sigue como si fuera de la propia web.
 */
export const nacioEnOtraPagina = (secFetchSite: string | null | undefined): boolean =>
  DE_OTRA_PAGINA.has(secFetchSite ?? "");
