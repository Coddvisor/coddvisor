// El país del negocio y sus zonas horarias, como datos: el país sale del
// catálogo que se sirve (es-PE) y sus zonas, de los datos de CLDR que trae el
// navegador. Nunca «si el país es Perú».
import { IDIOMA } from "@coddvisor/textos";

/** El código del país del catálogo que se sirve: «PE» para es-PE. */
export function paisDelCatalogo(idioma = IDIOMA): string {
  return new Intl.Locale(idioma).maximize().region ?? "";
}

interface LocaleConZonas {
  getTimeZones?: () => string[] | undefined;
  timeZones?: string[] | undefined;
}

/**
 * Las zonas horarias del país, de CLDR. Si el navegador no las sabe, la de
 * este equipo: el servidor y la base la revisan otra vez.
 */
export function zonasDelPais(pais = paisDelCatalogo()): readonly string[] {
  const l = new Intl.Locale(`und-${pais}`) as Intl.Locale & LocaleConZonas;
  const zonas = l.getTimeZones?.() ?? l.timeZones;
  if (zonas && zonas.length > 0) return zonas;
  return [Intl.DateTimeFormat().resolvedOptions().timeZone];
}

/** Las zonas del país para elegir, con la de este equipo elegida si es una de ellas. */
export function zonas() {
  const delPais = zonasDelPais();
  const propia = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return {
    elegida: delPais.includes(propia) ? propia : (delPais[0] ?? propia),
    opciones: delPais.map((z) => ({ valor: z, texto: z })),
  };
}
